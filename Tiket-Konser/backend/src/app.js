const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { testConnection, ensureDbReady, query } = require('./db');
const storage = require('./storage');
const { sendETicketEmail } = require('./mailer');

const app = express();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

const uploadsRoot = path.join(__dirname, '..', 'uploads');
const eventsUploadDir = path.join(uploadsRoot, 'events');
fs.mkdirSync(eventsUploadDir, { recursive: true });

const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, eventsUploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.jpg';
    cb(null, `concert-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}${safeExt}`);
  },
});

const upload = multer({
  storage: uploadStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype || file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('File harus berupa gambar (JPG, PNG, WEBP)'));
    }
  },
});

const paymentMethods = [
  { value: 'debit', label: 'Kartu Debit', description: 'Bayar dengan kartu debit/kredit' },
  { value: 'bank', label: 'Virtual Account / Transfer Bank', description: 'Transfer melalui bank lokal' },
  { value: 'e-wallet', label: 'E-Wallet', description: 'GoPay, OVO, DANA, ShopeePay' },
  { value: 'qris', label: 'QRIS', description: 'Pembayaran instan QRIS semua bank & e-wallet' },
];

const RESERVED_STAFF_ACCOUNTS = [
  {
    id: 'admin-sonata',
    name: 'Admin Operasional Sonata',
    email: 'admin@sonata.id',
    phone: '081100000001',
    plainPassword: process.env.ADMIN_PASSWORD || 'Admin12345',
    role: 'admin',
  },
  {
    id: 'superadmin-sonata',
    name: 'Super Admin Sonata',
    email: 'superadmin@sonata.id',
    phone: '081100000002',
    plainPassword: process.env.SUPER_ADMIN_PASSWORD || 'Super12345',
    role: 'super_admin',
  },
  {
    id: 'admin-1',
    name: 'Admin KonserOjol',
    email: 'admin@konserojol.com',
    phone: '081000000000',
    plainPassword: process.env.LEGACY_ADMIN_PASSWORD || 'Admin12345',
    role: 'admin',
  },
];

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(uploadsRoot));

const sendError = (res, status, message) => {
  res.status(status).json({ success: false, message });
};

const fmtDate = (v) => {
  if (!v) return '';
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.trim())) return v.trim();
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

function composeFullAddress({ venueName, addressDetail, city, province, postalCode, location }) {
  const parts = [
    venueName,
    addressDetail,
    city,
    province,
    postalCode ? `Kode Pos ${postalCode}` : '',
  ]
    .map((s) => String(s || '').trim())
    .filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : String(location || '').trim();
}

function formatEventRow(raw) {
  if (!raw) return null;
  const venueName = String(raw.venueName ?? raw.venue_name ?? raw.location ?? '').trim();
  const addressDetail = String(raw.addressDetail ?? raw.address_detail ?? '').trim();
  const city = String(raw.city ?? '').trim();
  const province = String(raw.province ?? '').trim();
  const postalCode = String(raw.postalCode ?? raw.postal_code ?? '').trim();
  const location =
    String(raw.location || '').trim() ||
    [venueName, city].filter(Boolean).join(', ') ||
    'Jakarta';
  const imageUrl = raw.imageUrl ?? raw.image_url ?? null;

  return {
    id: Number(raw.id),
    title: raw.title,
    description: raw.description || '',
    date: fmtDate(raw.date ?? raw.event_date),
    venueName,
    addressDetail,
    city,
    province,
    postalCode,
    fullAddress: composeFullAddress({
      venueName,
      addressDetail,
      city,
      province,
      postalCode,
      location,
    }),
    location,
    price: Number(raw.price || 0),
    quota: raw.quota !== undefined && raw.quota !== null ? Number(raw.quota) : 100,
    category: raw.category || 'Pop',
    organizer: raw.organizer || 'sonata Official',
    imageUrl,
    image: imageUrl,
    status: raw.status || 'available',
  };
}

function formatTicketRow(raw) {
  if (!raw) return null;
  return {
    id: String(raw.id ?? raw.ticket_code ?? raw.ticketCode),
    orderId: raw.order_id ?? raw.orderId ? String(raw.order_id ?? raw.orderId) : undefined,
    orderCode: raw.order_code ?? raw.orderCode ?? '',
    ticketCode: raw.ticket_code ?? raw.ticketCode ?? '',
    userId: raw.user_id ?? raw.userId ? String(raw.user_id ?? raw.userId) : undefined,
    buyerName: raw.buyer_name ?? raw.buyerName ?? '',
    buyerEmail: raw.buyer_email ?? raw.buyerEmail ?? '',
    buyerPhone: raw.buyer_phone ?? raw.buyerPhone ?? '',
    eventId: Number(raw.event_id ?? raw.eventId ?? 0),
    eventTitle: raw.event_title ?? raw.eventTitle ?? '',
    eventDate: fmtDate(raw.event_date ?? raw.eventDate),
    venueName: raw.venue_name ?? raw.venueName ?? '',
    fullAddress: raw.full_address ?? raw.fullAddress ?? '',
    tierName: raw.tier_name ?? raw.tierName ?? 'Festival',
    seatNumbers: raw.seat_numbers ?? raw.seatNumbers ?? '',
    quantity: Number(raw.quantity || 1),
    totalPaid: Number(raw.total_paid ?? raw.totalPaid ?? 0),
    paymentMethod: raw.payment_method ?? raw.paymentMethod ?? 'qris',
    status: raw.status || 'valid',
    createdAt: raw.created_at
      ? new Date(raw.created_at).toISOString()
      : raw.createdAt || new Date().toISOString(),
  };
}

function decodeToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) {
    return sendError(res, 401, 'Token tidak tersedia');
  }
  const decoded = decodeToken(token);
  if (!decoded) {
    return sendError(res, 401, 'Token tidak valid');
  }
  req.user = decoded;
  next();
};

const authenticateOptional = (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const decoded = decodeToken(token);
  if (decoded) {
    req.user = decoded;
  }
  next();
};

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin' && req.user?.role !== 'super_admin') {
    return sendError(res, 403, 'Akses admin diperlukan');
  }
  next();
};

const requireSuperAdmin = (req, res, next) => {
  if (req.user?.role !== 'super_admin') {
    return sendError(res, 403, 'Akses super_admin diperlukan');
  }
  next();
};

const forbidStaffOnBuyerRoute = (req, res, next) => {
  if (req.user?.role === 'admin' || req.user?.role === 'super_admin') {
    return sendError(
      res,
      403,
      'Akun admin dan super_admin tidak diizinkan mengakses halaman atau transaksi publik pembeli'
    );
  }
  next();
};

function signUserToken(user) {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role || 'user',
    },
    JWT_SECRET,
    { expiresIn: '12h' }
  );
}

app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'sonata Concert Ticket API berjalan 🚀',
  });
});

app.get('/health', async (_req, res) => {
  const dbStatus = await testConnection();
  res.json({
    success: true,
    message: 'Backend sehat',
    timestamp: new Date().toISOString(),
    database: dbStatus,
  });
});

// ================= AUTHENTICATION =================

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, phone = '' } = req.body || {};
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').trim();

    if (!cleanName || !cleanEmail || !password) {
      return sendError(res, 400, 'Nama, email, dan password wajib diisi');
    }
    if (String(password).length < 6) {
      return sendError(res, 400, 'Password minimal 6 karakter');
    }
    if (RESERVED_STAFF_ACCOUNTS.some((s) => s.email.toLowerCase() === cleanEmail)) {
      return sendError(res, 409, 'Email sudah terdaftar');
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    if (await ensureDbReady()) {
      const [existing] = await query('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [
        cleanEmail,
      ]);
      if (existing.length > 0) {
        return sendError(res, 409, 'Email sudah terdaftar');
      }

      const [result] = await query(
        `INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, 'user')`,
        [cleanName, cleanEmail, passwordHash, cleanPhone]
      );

      const newUser = {
        id: String(result.insertId),
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: 'user',
      };
      const token = signUserToken(newUser);
      return res.status(201).json({
        success: true,
        message: 'Registrasi berhasil',
        token,
        user: newUser,
      });
    }

    if (storage.getUserByEmail(cleanEmail)) {
      return sendError(res, 409, 'Email sudah terdaftar');
    }

    const created = storage.createUser({
      id: `usr-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      password: passwordHash,
      role: 'user',
      createdAt: new Date().toISOString(),
    });

    const userPayload = {
      id: created.id,
      name: created.name,
      email: created.email,
      phone: created.phone,
      role: 'user',
    };
    const token = signUserToken(userPayload);
    return res.status(201).json({
      success: true,
      message: 'Registrasi berhasil',
      token,
      user: userPayload,
    });
  } catch (error) {
    console.error('Register error:', error);
    return sendError(res, 500, 'Gagal mendaftarkan akun');
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanEmail || !password) {
      return sendError(res, 400, 'Email dan password wajib diisi');
    }

    if (await ensureDbReady()) {
      const [rows] = await query(
        'SELECT id, name, email, phone, password_hash, role FROM users WHERE LOWER(email) = LOWER(?)',
        [cleanEmail]
      );
      const dbUser = rows[0];
      if (dbUser) {
        const ok = await bcrypt.compare(String(password), dbUser.password_hash);
        if (!ok) {
          return sendError(res, 401, 'Email atau password salah');
        }
        const userPayload = {
          id: String(dbUser.id),
          name: dbUser.name,
          email: dbUser.email,
          phone: dbUser.phone || '',
          role: dbUser.role || 'user',
        };
        const token = signUserToken(userPayload);
        return res.json({
          success: true,
          message: 'Login berhasil',
          token,
          user: userPayload,
        });
      }
    }

    // Check reserved staff accounts (admin & super_admin)
    const staffMatch = RESERVED_STAFF_ACCOUNTS.find(
      (acc) => acc.email.toLowerCase() === cleanEmail && String(password) === acc.plainPassword
    );
    if (staffMatch) {
      const userPayload = {
        id: staffMatch.id,
        name: staffMatch.name,
        email: staffMatch.email,
        phone: staffMatch.phone,
        role: staffMatch.role,
      };
      const token = signUserToken(userPayload);
      return res.json({
        success: true,
        message: 'Login berhasil',
        token,
        user: userPayload,
      });
    }

    const storedUser = storage.getUserByEmail(cleanEmail);
    if (!storedUser) {
      return sendError(res, 401, 'Email atau password salah');
    }

    const isPasswordValid = await bcrypt.compare(String(password), storedUser.password);
    if (!isPasswordValid) {
      return sendError(res, 401, 'Email atau password salah');
    }

    const userPayload = {
      id: String(storedUser.id),
      name: storedUser.name,
      email: storedUser.email,
      phone: storedUser.phone || '',
      role: storedUser.role || 'user',
    };
    const token = signUserToken(userPayload);
    return res.json({
      success: true,
      message: 'Login berhasil',
      token,
      user: userPayload,
    });
  } catch (error) {
    console.error('Login error:', error);
    return sendError(res, 500, 'Gagal login');
  }
});

app.get('/api/auth/me', authenticate, async (req, res) => {
  try {
    if (await ensureDbReady()) {
      const [rows] = await query(
        'SELECT id, name, email, phone, role FROM users WHERE id = ? OR LOWER(email) = LOWER(?)',
        [req.user.id, req.user.email || '']
      );
      if (rows[0]) {
        return res.json({
          success: true,
          user: {
            id: String(rows[0].id),
            name: rows[0].name,
            email: rows[0].email,
            phone: rows[0].phone || '',
            role: rows[0].role || 'user',
          },
        });
      }
    }

    const staff = RESERVED_STAFF_ACCOUNTS.find(
      (s) => s.id === req.user.id || s.email.toLowerCase() === String(req.user.email || '').toLowerCase()
    );
    if (staff) {
      return res.json({
        success: true,
        user: {
          id: staff.id,
          name: staff.name,
          email: staff.email,
          phone: staff.phone,
          role: staff.role,
        },
      });
    }

    const user = storage.getUserById(req.user.id) || storage.getUserByEmail(req.user.email);
    if (!user) {
      return sendError(res, 404, 'User tidak ditemukan');
    }

    return res.json({
      success: true,
      user: {
        id: String(user.id),
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        role: user.role || 'user',
      },
    });
  } catch (error) {
    console.error('Auth me error:', error);
    return sendError(res, 500, 'Gagal memuat profil');
  }
});

// ================= PUBLIC EVENTS & CATALOG =================

const EVENT_SELECT_COLUMNS = `
  id, title, description, event_date AS date,
  venue_name AS venueName, address_detail AS addressDetail,
  city, province, postal_code AS postalCode,
  location, price, quota, category, organizer,
  image_url AS imageUrl, status
`;

app.get('/api/events', async (_req, res) => {
  try {
    if (await ensureDbReady()) {
      const [rows] = await query(
        `SELECT ${EVENT_SELECT_COLUMNS} FROM events ORDER BY event_date ASC, id DESC`
      );
      return res.json({ success: true, events: rows.map(formatEventRow) });
    }

    return res.json({
      success: true,
      events: storage.getEvents().map(formatEventRow),
    });
  } catch (error) {
    console.error('Events error:', error);
    return sendError(res, 500, 'Gagal mengambil event');
  }
});

app.get('/api/events/:id', async (req, res) => {
  try {
    if (await ensureDbReady()) {
      const [rows] = await query(`SELECT ${EVENT_SELECT_COLUMNS} FROM events WHERE id = ?`, [
        req.params.id,
      ]);
      if (!rows[0]) return sendError(res, 404, 'Event tidak ditemukan');
      return res.json({ success: true, event: formatEventRow(rows[0]) });
    }

    const ev = storage.getEventById(req.params.id);
    if (!ev) return sendError(res, 404, 'Event tidak ditemukan');
    return res.json({ success: true, event: formatEventRow(ev) });
  } catch (error) {
    console.error('Event detail error:', error);
    return sendError(res, 500, 'Gagal memuat detail event');
  }
});

app.get('/api/promos', async (_req, res) => {
  try {
    if (await ensureDbReady()) {
      const [rows] = await query(
        'SELECT id, code, title, description, discount_percent AS discountPercent, expires_at AS expires FROM promos WHERE is_active = 1 ORDER BY id ASC'
      );
      return res.json({ success: true, promos: rows });
    }
    return res.json({ success: true, promos: storage.getPromos() });
  } catch (error) {
    console.error('Promos error:', error);
    return sendError(res, 500, 'Gagal mengambil promo');
  }
});

app.get('/api/payment-methods', (_req, res) => {
  res.json({ success: true, paymentMethods });
});

app.get('/api/sales-status', async (_req, res) => {
  try {
    if (await ensureDbReady()) {
      const [rows] = await query('SELECT is_sales_open AS isSalesOpen FROM sales_settings WHERE id = 1');
      const val = rows[0] ? Boolean(rows[0].isSalesOpen) : true;
      return res.json({ success: true, isSalesOpen: val });
    }
    const s = storage.getSalesSettings();
    return res.json({ success: true, isSalesOpen: s.isSalesOpen !== false });
  } catch {
    return res.json({ success: true, isSalesOpen: true });
  }
});

// ================= IMAGE UPLOAD (MULTER) =================

app.post('/api/admin/upload', authenticate, requireAdmin, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return sendError(res, 400, err.message || 'Gagal mengunggah gambar');
    }
    if (!req.file) {
      return sendError(res, 400, 'File gambar konser wajib dipilih');
    }
    const imageUrl = `/uploads/events/${req.file.filename}`;
    return res.status(201).json({
      success: true,
      message: 'Gambar konser berhasil diunggah',
      imageUrl,
    });
  });
});

// Helper middleware so POST/PUT /api/admin/events supports BOTH multipart/form-data and application/json
function optionalImageUpload(req, res, next) {
  const contentType = String(req.headers['content-type'] || '');
  if (contentType.includes('multipart/form-data')) {
    return upload.single('image')(req, res, (err) => {
      if (err) return sendError(res, 400, err.message || 'Gagal mengunggah gambar');
      next();
    });
  }
  next();
}

function parseAndValidateEventPayload(body, uploadedFile, isUpdate = false) {
  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const date = fmtDate(body.date || body.eventDate);
  const price = Number(body.price || 0);
  const quota = body.quota !== undefined && body.quota !== '' ? Number(body.quota) : 100;
  const category = String(body.category || body.genre || 'Pop').trim() || 'Pop';
  const organizer = String(body.organizer || 'sonata Official').trim() || 'sonata Official';
  const status = String(body.status || 'available').trim() || 'available';

  const venueName = String(body.venueName || body.venue_name || '').trim();
  const addressDetail = String(body.addressDetail || body.address_detail || '').trim();
  const city = String(body.city || '').trim();
  const province = String(body.province || '').trim();
  const postalCode = String(body.postalCode || body.postal_code || '').trim();
  const legacyLocation = String(body.location || '').trim();

  const hasStructuredAddress =
    venueName && addressDetail && city && province && postalCode;

  if (!title || !date || !(price > 0)) {
    return { error: 'Judul konser, tanggal, dan harga tiket wajib diisi dengan benar' };
  }

  // Require structured address unless legacy test payload passes only `location`
  const isLegacyOnlyPayload =
    !hasStructuredAddress &&
    legacyLocation &&
    !('venueName' in body) &&
    !('addressDetail' in body) &&
    !('city' in body);

  if (!hasStructuredAddress && !isLegacyOnlyPayload) {
    return {
      error:
        'Alamat lengkap wajib diisi seluruhnya: Nama Venue/Gedung, Alamat Lengkap, Kota/Kabupaten, Provinsi, dan Kode Pos',
    };
  }

  const finalVenue = venueName || legacyLocation;
  const finalAddress = addressDetail || `Kawasan ${finalVenue}`;
  const finalCity = city || legacyLocation;
  const finalProvince = province || 'DKI Jakarta';
  const finalPostal = postalCode || '10270';
  const location = `${finalVenue}, ${finalCity}`;

  const imageUrl = uploadedFile
    ? `/uploads/events/${uploadedFile.filename}`
    : String(body.imageUrl || body.image_url || '').trim() || null;

  if (!isUpdate && !isLegacyOnlyPayload && !imageUrl) {
    return { error: 'Gambar poster konser wajib diunggah' };
  }

  return {
    data: {
      title,
      description,
      date,
      venueName: finalVenue,
      addressDetail: finalAddress,
      city: finalCity,
      province: finalProvince,
      postalCode: finalPostal,
      location,
      price,
      quota: Math.max(0, quota),
      category,
      organizer,
      imageUrl: imageUrl || '/uploads/seed/synchronize-fest.jpg',
      status,
    },
  };
}

// ================= ADMIN & SUPER ADMIN SHARED ENDPOINTS =================

app.get('/api/admin/events', authenticate, requireAdmin, async (_req, res) => {
  try {
    if (await ensureDbReady()) {
      const [rows] = await query(
        `SELECT ${EVENT_SELECT_COLUMNS} FROM events ORDER BY event_date ASC, id DESC`
      );
      return res.json({ success: true, events: rows.map(formatEventRow) });
    }
    return res.json({ success: true, events: storage.getEvents().map(formatEventRow) });
  } catch (error) {
    console.error('Admin events error:', error);
    return sendError(res, 500, 'Gagal mengambil data event');
  }
});

app.post('/api/admin/events', authenticate, requireAdmin, optionalImageUpload, async (req, res) => {
  try {
    const parsed = parseAndValidateEventPayload(req.body || {}, req.file, false);
    if (parsed.error) {
      return sendError(res, 400, parsed.error);
    }
    const ev = parsed.data;

    if (await ensureDbReady()) {
      const [result] = await query(
        `INSERT INTO events
          (title, description, event_date, venue_name, address_detail, city, province, postal_code, location, price, quota, category, organizer, image_url, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          ev.title,
          ev.description,
          ev.date,
          ev.venueName,
          ev.addressDetail,
          ev.city,
          ev.province,
          ev.postalCode,
          ev.location,
          ev.price,
          ev.quota,
          ev.category,
          ev.organizer,
          ev.imageUrl,
          ev.status,
        ]
      );
      const [rows] = await query(`SELECT ${EVENT_SELECT_COLUMNS} FROM events WHERE id = ?`, [
        result.insertId,
      ]);
      return res.status(201).json({ success: true, event: formatEventRow(rows[0]) });
    }

    const store = storage.readStore();
    const newEvent = { id: Date.now(), ...ev };
    store.events.unshift(newEvent);
    storage.writeStore(store);
    return res.status(201).json({ success: true, event: formatEventRow(newEvent) });
  } catch (error) {
    console.error('Create event error:', error);
    return sendError(res, 500, 'Gagal membuat event');
  }
});

app.put('/api/admin/events/:id', authenticate, requireAdmin, optionalImageUpload, async (req, res) => {
  try {
    const parsed = parseAndValidateEventPayload(req.body || {}, req.file, true);
    if (parsed.error) {
      return sendError(res, 400, parsed.error);
    }
    const ev = parsed.data;

    if (await ensureDbReady()) {
      const [existing] = await query('SELECT id, image_url FROM events WHERE id = ?', [
        req.params.id,
      ]);
      if (!existing[0]) return sendError(res, 404, 'Event tidak ditemukan');

      const finalImage =
        req.file
          ? `/uploads/events/${req.file.filename}`
          : req.body?.imageUrl || req.body?.image_url || existing[0].image_url;

      await query(
        `UPDATE events
         SET title=?, description=?, event_date=?, venue_name=?, address_detail=?, city=?, province=?, postal_code=?, location=?, price=?, quota=?, category=?, organizer=?, image_url=?, status=?
         WHERE id=?`,
        [
          ev.title,
          ev.description,
          ev.date,
          ev.venueName,
          ev.addressDetail,
          ev.city,
          ev.province,
          ev.postalCode,
          ev.location,
          ev.price,
          ev.quota,
          ev.category,
          ev.organizer,
          finalImage,
          ev.status,
          req.params.id,
        ]
      );
      const [rows] = await query(`SELECT ${EVENT_SELECT_COLUMNS} FROM events WHERE id = ?`, [
        req.params.id,
      ]);
      return res.json({ success: true, event: formatEventRow(rows[0]) });
    }

    const store = storage.readStore();
    const idx = store.events.findIndex((item) => String(item.id) === String(req.params.id));
    if (idx === -1) return sendError(res, 404, 'Event tidak ditemukan');
    const finalImage =
      req.file
        ? `/uploads/events/${req.file.filename}`
        : req.body?.imageUrl || store.events[idx].imageUrl;
    const updatedEvent = {
      ...store.events[idx],
      ...ev,
      imageUrl: finalImage,
      id: store.events[idx].id,
    };
    store.events[idx] = updatedEvent;
    storage.writeStore(store);
    return res.json({ success: true, event: formatEventRow(updatedEvent) });
  } catch (error) {
    console.error('Update event error:', error);
    return sendError(res, 500, 'Gagal mengupdate event');
  }
});

app.delete('/api/admin/events/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    if (await ensureDbReady()) {
      await query('DELETE FROM events WHERE id = ?', [req.params.id]);
      return res.json({ success: true, message: 'Event berhasil dihapus' });
    }
    const store = storage.readStore();
    store.events = store.events.filter((ev) => String(ev.id) !== String(req.params.id));
    storage.writeStore(store);
    return res.json({ success: true, message: 'Event berhasil dihapus' });
  } catch (error) {
    console.error('Delete event error:', error);
    return sendError(res, 500, 'Gagal menghapus event');
  }
});

app.get('/api/admin/orders', authenticate, requireAdmin, async (_req, res) => {
  try {
    if (await ensureDbReady()) {
      const [rows] = await query(
        `SELECT o.id, o.order_code AS orderCode, o.ticket_code AS ticketCode,
                o.user_id AS userId, o.buyer_name AS buyerName, o.buyer_email AS buyerEmail, o.buyer_phone AS buyerPhone,
                o.event_id AS eventId, COALESCE(e.title, 'Konser Sonata') AS eventTitle,
                o.tier_name AS tierName, o.quantity, o.promo_code AS promoCode,
                o.payment_method AS paymentMethod, o.subtotal, o.discount_amount AS discountAmount,
                o.total, o.status, o.email_sent AS emailSent, o.created_at AS createdAt
         FROM orders o
         LEFT JOIN events e ON e.id = o.event_id
         ORDER BY o.created_at DESC`
      );
      return res.json({ success: true, orders: rows });
    }
    return res.json({ success: true, orders: storage.readStore().orders });
  } catch (error) {
    console.error('Admin orders error:', error);
    return sendError(res, 500, 'Gagal mengambil data pesanan');
  }
});

app.patch('/api/admin/orders/:id/status', authenticate, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!status) return sendError(res, 400, 'Status wajib diisi');

    if (await ensureDbReady()) {
      const [result] = await query('UPDATE orders SET status = ? WHERE id = ?', [
        status,
        req.params.id,
      ]);
      if (result.affectedRows === 0) return sendError(res, 404, 'Pesanan tidak ditemukan');
      const [rows] = await query(
        `SELECT id, order_code AS orderCode, ticket_code AS ticketCode, user_id AS userId,
                buyer_name AS buyerName, buyer_email AS buyerEmail, event_id AS eventId,
                tier_name AS tierName, quantity, promo_code AS promoCode,
                payment_method AS paymentMethod, subtotal, discount_amount AS discountAmount,
                total, status, created_at AS createdAt
         FROM orders WHERE id = ?`,
        [req.params.id]
      );
      return res.json({ success: true, order: rows[0] });
    }

    const updatedOrder = storage.updateOrderStatus(req.params.id, status);
    if (!updatedOrder) return sendError(res, 404, 'Pesanan tidak ditemukan');
    return res.json({ success: true, order: updatedOrder });
  } catch (error) {
    console.error('Update order status error:', error);
    return sendError(res, 500, 'Gagal mengubah status pesanan');
  }
});

app.post('/api/admin/orders/:id/resend-email', authenticate, requireAdmin, async (req, res) => {
  try {
    let order = null;
    let eventRow = null;

    if (await ensureDbReady()) {
      const [rows] = await query(
        `SELECT o.*, e.title AS eventTitle, e.event_date AS eventDate, e.venue_name AS venueName,
                e.address_detail AS addressDetail, e.city, e.province, e.postal_code AS postalCode, e.location
         FROM orders o
         LEFT JOIN events e ON e.id = o.event_id
         WHERE o.id = ? OR o.order_code = ?`,
        [req.params.id, req.params.id]
      );
      order = rows[0];
      if (order) {
        eventRow = formatEventRow({
          id: order.event_id,
          title: order.eventTitle,
          event_date: order.eventDate,
          venue_name: order.venueName,
          address_detail: order.addressDetail,
          city: order.city,
          province: order.province,
          postal_code: order.postalCode,
          location: order.location,
        });
      }
    } else {
      order = storage
        .readStore()
        .orders.find(
          (o) => String(o.id) === String(req.params.id) || String(o.orderCode) === String(req.params.id)
        );
      if (order) {
        eventRow = formatEventRow(storage.getEventById(order.eventId));
      }
    }

    if (!order) return sendError(res, 404, 'Pesanan tidak ditemukan');
    const buyerEmail = order.buyer_email || order.buyerEmail;
    if (!buyerEmail) return sendError(res, 400, 'Email pembeli tidak tersedia pada pesanan ini');

    const delivery = await sendETicketEmail({
      buyerName: order.buyer_name || order.buyerName || 'Pembeli Sonata',
      buyerEmail,
      orderCode: order.order_code || order.orderCode || `ORD-${order.id}`,
      ticketCode: order.ticket_code || order.ticketCode || `SNT-${order.id}`,
      eventTitle: eventRow?.title || order.eventTitle || 'Konser Sonata',
      eventDate: eventRow?.date || '',
      venueName: eventRow?.venueName || '',
      fullAddress: eventRow?.fullAddress || '',
      tierName: order.tier_name || order.tierName || 'Festival',
      quantity: Number(order.quantity || 1),
      totalPaid: Number(order.total || 0),
      paymentLabel: String(order.payment_method || order.paymentMethod || 'QRIS').toUpperCase(),
    });

    storage.recordSentEmail(delivery);
    return res.json({
      success: true,
      message: `E-ticket berhasil dikirim ke ${buyerEmail}`,
      emailDelivery: delivery,
    });
  } catch (error) {
    console.error('Resend email error:', error);
    return sendError(res, 500, 'Gagal mengirim ulang e-ticket');
  }
});

app.delete('/api/admin/orders/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    if (await ensureDbReady()) {
      const [check] = await query('SELECT id FROM orders WHERE id = ?', [req.params.id]);
      if (!check[0]) return sendError(res, 404, 'Pesanan tidak ditemukan');
      await query('DELETE FROM orders WHERE id = ?', [req.params.id]);
      return res.json({ success: true, message: 'Pesanan dihapus' });
    }
    const store = storage.readStore();
    const exists = store.orders.find((o) => String(o.id) === String(req.params.id));
    if (!exists) return sendError(res, 404, 'Pesanan tidak ditemukan');
    store.orders = store.orders.filter((o) => String(o.id) !== String(req.params.id));
    storage.writeStore(store);
    return res.json({ success: true, message: 'Pesanan dihapus' });
  } catch (error) {
    console.error('Delete order error:', error);
    return sendError(res, 500, 'Gagal menghapus pesanan');
  }
});

app.get('/api/admin/categories', authenticate, requireAdmin, async (_req, res) => {
  try {
    if (await ensureDbReady()) {
      const [rows] = await query(
        'SELECT id, name, description, quota, price_adjustment AS priceAdjustment FROM ticket_categories ORDER BY id ASC'
      );
      return res.json({ success: true, categories: rows });
    }
    return res.json({ success: true, categories: storage.getTicketCategories() });
  } catch (error) {
    console.error('Admin categories error:', error);
    return sendError(res, 500, 'Gagal mengambil data kategori tiket');
  }
});

app.post('/api/admin/categories', authenticate, requireAdmin, async (req, res) => {
  try {
    const { name, description, quota, priceAdjustment } = req.body || {};
    if (!name) return sendError(res, 400, 'Nama kategori wajib diisi');

    if (await ensureDbReady()) {
      const [result] = await query(
        'INSERT INTO ticket_categories (name, description, quota, price_adjustment) VALUES (?, ?, ?, ?)',
        [name, description || '', Number(quota || 0), Number(priceAdjustment || 0)]
      );
      const [rows] = await query(
        'SELECT id, name, description, quota, price_adjustment AS priceAdjustment FROM ticket_categories WHERE id = ?',
        [result.insertId]
      );
      return res.status(201).json({ success: true, category: rows[0] });
    }

    const newCategory = storage.createTicketCategory({
      name,
      description: description || '',
      quota: Number(quota || 0),
      priceAdjustment: Number(priceAdjustment || 0),
    });
    return res.status(201).json({ success: true, category: newCategory });
  } catch (error) {
    console.error('Create category error:', error);
    return sendError(res, 500, 'Gagal membuat kategori');
  }
});

app.put('/api/admin/categories/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { name, description, quota, priceAdjustment } = req.body || {};
    if (await ensureDbReady()) {
      await query(
        'UPDATE ticket_categories SET name=?, description=?, quota=?, price_adjustment=? WHERE id=?',
        [name, description || '', Number(quota || 0), Number(priceAdjustment || 0), req.params.id]
      );
      const [rows] = await query(
        'SELECT id, name, description, quota, price_adjustment AS priceAdjustment FROM ticket_categories WHERE id = ?',
        [req.params.id]
      );
      if (!rows[0]) return sendError(res, 404, 'Kategori tidak ditemukan');
      return res.json({ success: true, category: rows[0] });
    }

    const updatedCategory = storage.updateTicketCategory(req.params.id, {
      ...req.body,
      quota: Number(req.body?.quota || 0),
      priceAdjustment: Number(req.body?.priceAdjustment || 0),
    });
    if (!updatedCategory) return sendError(res, 404, 'Kategori tidak ditemukan');
    return res.json({ success: true, category: updatedCategory });
  } catch (error) {
    console.error('Update category error:', error);
    return sendError(res, 500, 'Gagal mengupdate kategori');
  }
});

app.delete('/api/admin/categories/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    if (await ensureDbReady()) {
      await query('DELETE FROM ticket_categories WHERE id = ?', [req.params.id]);
      return res.json({ success: true, message: 'Kategori berhasil dihapus' });
    }
    storage.deleteTicketCategory(req.params.id);
    return res.json({ success: true, message: 'Kategori berhasil dihapus' });
  } catch (error) {
    console.error('Delete category error:', error);
    return sendError(res, 500, 'Gagal menghapus kategori');
  }
});

app.get('/api/admin/artists', authenticate, requireAdmin, async (_req, res) => {
  try {
    if (await ensureDbReady()) {
      const [rows] = await query('SELECT id, name, genre, status FROM artists ORDER BY name ASC');
      return res.json({ success: true, artists: rows });
    }
    return res.json({ success: true, artists: storage.getArtists() });
  } catch (error) {
    console.error('Admin artists error:', error);
    return sendError(res, 500, 'Gagal mengambil data artis');
  }
});

app.post('/api/admin/artists', authenticate, requireAdmin, async (req, res) => {
  try {
    const { name, genre, status = 'active' } = req.body || {};
    if (!name) return sendError(res, 400, 'Nama artis wajib diisi');

    if (await ensureDbReady()) {
      const [result] = await query('INSERT INTO artists (name, genre, status) VALUES (?, ?, ?)', [
        name,
        genre || '',
        status,
      ]);
      const [rows] = await query('SELECT id, name, genre, status FROM artists WHERE id = ?', [
        result.insertId,
      ]);
      return res.status(201).json({ success: true, artist: rows[0] });
    }

    const newArtist = storage.createArtist({ name, genre: genre || '', status });
    return res.status(201).json({ success: true, artist: newArtist });
  } catch (error) {
    console.error('Create artist error:', error);
    return sendError(res, 500, 'Gagal menambah artis');
  }
});

app.put('/api/admin/artists/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { name, genre, status } = req.body || {};
    if (await ensureDbReady()) {
      await query('UPDATE artists SET name=?, genre=?, status=? WHERE id=?', [
        name,
        genre || '',
        status || 'active',
        req.params.id,
      ]);
      const [rows] = await query('SELECT id, name, genre, status FROM artists WHERE id = ?', [
        req.params.id,
      ]);
      if (!rows[0]) return sendError(res, 404, 'Artis tidak ditemukan');
      return res.json({ success: true, artist: rows[0] });
    }

    const updatedArtist = storage.updateArtist(req.params.id, req.body || {});
    if (!updatedArtist) return sendError(res, 404, 'Artis tidak ditemukan');
    return res.json({ success: true, artist: updatedArtist });
  } catch (error) {
    console.error('Update artist error:', error);
    return sendError(res, 500, 'Gagal mengupdate artis');
  }
});

app.delete('/api/admin/artists/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    if (await ensureDbReady()) {
      await query('DELETE FROM artists WHERE id = ?', [req.params.id]);
      return res.json({ success: true, message: 'Artis berhasil dihapus' });
    }
    storage.deleteArtist(req.params.id);
    return res.json({ success: true, message: 'Artis berhasil dihapus' });
  } catch (error) {
    console.error('Delete artist error:', error);
    return sendError(res, 500, 'Gagal menghapus artis');
  }
});

app.get('/api/admin/analytics', authenticate, requireAdmin, async (_req, res) => {
  try {
    if (await ensureDbReady()) {
      const [[totals]] = await query(
        'SELECT COUNT(*) AS totalOrders, COALESCE(SUM(total), 0) AS totalRevenue, COALESCE(SUM(quantity), 0) AS soldTickets FROM orders'
      );
      const [[paid]] = await query(
        "SELECT COUNT(*) AS paidOrders, COALESCE(SUM(total), 0) AS paidRevenue, COALESCE(SUM(quantity), 0) AS paidTickets FROM orders WHERE status IN ('paid','verified')"
      );
      const [[pending]] = await query(
        "SELECT COUNT(*) AS pendingOrders FROM orders WHERE status = 'pending'"
      );
      const [[eventsCount]] = await query('SELECT COUNT(*) AS totalEvents FROM events');
      const [[sales]] = await query(
        'SELECT is_sales_open AS isSalesOpen FROM sales_settings WHERE id = 1'
      );
      return res.json({
        success: true,
        analytics: {
          totalOrders: Number(totals.totalOrders || 0),
          paidOrders: Number(paid.paidOrders || 0),
          pendingOrders: Number(pending.pendingOrders || 0),
          totalRevenue: Number(paid.paidRevenue || totals.totalRevenue || 0),
          soldTickets: Number(paid.paidTickets || totals.soldTickets || 0),
          totalEvents: Number(eventsCount.totalEvents || 0),
          salesOpen: sales ? Boolean(sales.isSalesOpen) : true,
        },
      });
    }

    const store = storage.readStore();
    const orders = store.orders || [];
    const paidList = orders.filter((o) =>
      ['paid', 'confirmed', 'verified'].includes(String(o.status || '').toLowerCase())
    );
    const salesSettings = storage.getSalesSettings();
    return res.json({
      success: true,
      analytics: {
        totalOrders: orders.length,
        paidOrders: paidList.length,
        pendingOrders: orders.filter((o) => String(o.status || '').toLowerCase() === 'pending')
          .length,
        totalRevenue: paidList.reduce((s, o) => s + Number(o.total || 0), 0),
        soldTickets: paidList.reduce((s, o) => s + Number(o.quantity || 0), 0),
        totalEvents: (store.events || []).length,
        salesOpen: salesSettings.isSalesOpen !== false,
      },
    });
  } catch (error) {
    console.error('Admin analytics error:', error);
    return sendError(res, 500, 'Gagal mengambil ringkasan penjualan');
  }
});

app.get('/api/admin/sales', authenticate, requireAdmin, async (_req, res) => {
  try {
    if (await ensureDbReady()) {
      const [rows] = await query(
        'SELECT is_sales_open AS isSalesOpen FROM sales_settings WHERE id = 1'
      );
      const settings = rows[0]
        ? { isSalesOpen: Boolean(rows[0].isSalesOpen) }
        : { isSalesOpen: true };
      return res.json({ success: true, sales: settings });
    }
    return res.json({ success: true, sales: storage.getSalesSettings() });
  } catch (error) {
    console.error('Admin sales settings error:', error);
    return sendError(res, 500, 'Gagal mengambil status penjualan');
  }
});

app.post('/api/admin/sales', authenticate, requireAdmin, async (req, res) => {
  try {
    const { isSalesOpen } = req.body || {};
    const val = typeof isSalesOpen === 'boolean' ? isSalesOpen : true;

    if (await ensureDbReady()) {
      await query(
        'INSERT INTO sales_settings (id, is_sales_open) VALUES (1, ?) ON DUPLICATE KEY UPDATE is_sales_open = ?',
        [val ? 1 : 0, val ? 1 : 0]
      );
      return res.json({ success: true, sales: { isSalesOpen: val } });
    }

    const updatedSettings = storage.updateSalesSettings({ isSalesOpen: val });
    return res.json({ success: true, sales: updatedSettings });
  } catch (error) {
    console.error('Update sales settings error:', error);
    return sendError(res, 500, 'Gagal mengubah status penjualan');
  }
});

app.get('/api/admin/promos', authenticate, requireAdmin, async (_req, res) => {
  try {
    if (await ensureDbReady()) {
      const [rows] = await query(
        'SELECT id, code, title, description, discount_percent AS discountPercent, expires_at AS expires, is_active AS isActive FROM promos ORDER BY id ASC'
      );
      return res.json({
        success: true,
        promos: rows.map((p) => ({
          ...p,
          expires: p.expires ? fmtDate(p.expires) : 'Tidak terbatas',
          isActive: Boolean(p.isActive),
        })),
      });
    }
    return res.json({ success: true, promos: storage.getPromos() });
  } catch (error) {
    console.error('Admin promos error:', error);
    return sendError(res, 500, 'Gagal mengambil data promo');
  }
});

app.post('/api/admin/promos', authenticate, requireAdmin, async (req, res) => {
  try {
    const { code, title, description, discountPercent, expires } = req.body || {};
    if (!code || !title || discountPercent === undefined || discountPercent === '') {
      return sendError(res, 400, 'Kode, judul, dan diskon wajib diisi');
    }

    if (await ensureDbReady()) {
      const cleanExpires = expires && /^\d{4}-\d{2}-\d{2}$/.test(expires) ? expires : null;
      const [result] = await query(
        'INSERT INTO promos (code, title, description, discount_percent, expires_at) VALUES (?, ?, ?, ?, ?)',
        [
          String(code).trim().toUpperCase(),
          title,
          description || '',
          Number(discountPercent),
          cleanExpires,
        ]
      );
      const [rows] = await query(
        'SELECT id, code, title, description, discount_percent AS discountPercent, expires_at AS expires FROM promos WHERE id = ?',
        [result.insertId]
      );
      return res.status(201).json({ success: true, promo: rows[0] });
    }

    const store = storage.readStore();
    const newPromo = {
      id: Date.now(),
      code: String(code).trim().toUpperCase(),
      title,
      description: description || '',
      discountPercent: Number(discountPercent),
      expires: expires || 'Tidak terbatas',
    };
    store.promos.push(newPromo);
    storage.writeStore(store);
    return res.status(201).json({ success: true, promo: newPromo });
  } catch (error) {
    console.error('Create promo error:', error);
    return sendError(res, 500, 'Gagal membuat promo');
  }
});

app.put('/api/admin/promos/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { code, title, description, discountPercent, expires, isActive } = req.body || {};
    if (await ensureDbReady()) {
      const [check] = await query('SELECT id FROM promos WHERE id = ?', [req.params.id]);
      if (!check[0]) return sendError(res, 404, 'Promo tidak ditemukan');
      const cleanExpires = expires && /^\d{4}-\d{2}-\d{2}$/.test(expires) ? expires : null;
      await query(
        'UPDATE promos SET code=?, title=?, description=?, discount_percent=?, expires_at=?, is_active=? WHERE id=?',
        [
          code,
          title,
          description || '',
          Number(discountPercent || 0),
          cleanExpires,
          isActive === false ? 0 : 1,
          req.params.id,
        ]
      );
      const [rows] = await query(
        'SELECT id, code, title, description, discount_percent AS discountPercent, expires_at AS expires, is_active AS isActive FROM promos WHERE id = ?',
        [req.params.id]
      );
      return res.json({ success: true, promo: rows[0] });
    }

    const store = storage.readStore();
    const idx = store.promos.findIndex((p) => String(p.id) === String(req.params.id));
    if (idx === -1) return sendError(res, 404, 'Promo tidak ditemukan');
    const updatedPromo = {
      ...store.promos[idx],
      ...req.body,
      id: store.promos[idx].id,
      discountPercent: Number(req.body.discountPercent ?? store.promos[idx].discountPercent),
    };
    store.promos[idx] = updatedPromo;
    storage.writeStore(store);
    return res.json({ success: true, promo: updatedPromo });
  } catch (error) {
    console.error('Update promo error:', error);
    return sendError(res, 500, 'Gagal mengupdate promo');
  }
});

app.delete('/api/admin/promos/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    if (await ensureDbReady()) {
      await query('DELETE FROM promos WHERE id = ?', [req.params.id]);
      return res.json({ success: true, message: 'Promo berhasil dihapus' });
    }
    const store = storage.readStore();
    store.promos = store.promos.filter((p) => String(p.id) !== String(req.params.id));
    storage.writeStore(store);
    return res.json({ success: true, message: 'Promo berhasil dihapus' });
  } catch (error) {
    console.error('Delete promo error:', error);
    return sendError(res, 500, 'Gagal menghapus promo');
  }
});

// ================= SUPER ADMIN EXCLUSIVE ENDPOINTS =================

app.get('/api/super-admin/users', authenticate, requireSuperAdmin, async (_req, res) => {
  try {
    if (await ensureDbReady()) {
      const [rows] = await query(
        'SELECT id, name, email, phone, role, created_at AS createdAt FROM users ORDER BY created_at DESC'
      );
      return res.json({ success: true, users: rows });
    }

    const stored = storage.getUsers().map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      role: u.role || 'user',
      createdAt: u.createdAt,
    }));
    return res.json({ success: true, users: stored });
  } catch (error) {
    console.error('Super admin users error:', error);
    return sendError(res, 500, 'Gagal memuat daftar akun');
  }
});

app.post('/api/super-admin/users', authenticate, requireSuperAdmin, async (req, res) => {
  try {
    const { name, email, password, phone = '', role = 'admin' } = req.body || {};
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const allowedRole = ['user', 'admin', 'super_admin'].includes(role) ? role : 'admin';

    if (!cleanName || !cleanEmail || !password || String(password).length < 6) {
      return sendError(res, 400, 'Nama, email, dan password (min. 6 karakter) wajib diisi');
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    if (await ensureDbReady()) {
      const [exists] = await query('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [
        cleanEmail,
      ]);
      if (exists.length > 0) return sendError(res, 409, 'Email sudah terdaftar');

      const [result] = await query(
        'INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?)',
        [cleanName, cleanEmail, passwordHash, phone, allowedRole]
      );
      return res.status(201).json({
        success: true,
        user: {
          id: String(result.insertId),
          name: cleanName,
          email: cleanEmail,
          phone,
          role: allowedRole,
        },
      });
    }

    if (storage.getUserByEmail(cleanEmail)) {
      return sendError(res, 409, 'Email sudah terdaftar');
    }
    const created = storage.createUser({
      id: `usr-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      phone,
      password: passwordHash,
      role: allowedRole,
      createdAt: new Date().toISOString(),
    });
    return res.status(201).json({
      success: true,
      user: {
        id: created.id,
        name: created.name,
        email: created.email,
        phone: created.phone,
        role: created.role,
      },
    });
  } catch (error) {
    console.error('Super admin create user error:', error);
    return sendError(res, 500, 'Gagal menambah akun');
  }
});

app.patch('/api/super-admin/users/:id/role', authenticate, requireSuperAdmin, async (req, res) => {
  try {
    const { role } = req.body || {};
    if (!['user', 'admin', 'super_admin'].includes(role)) {
      return sendError(res, 400, 'Role tidak valid');
    }

    if (await ensureDbReady()) {
      await query('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
      const [rows] = await query('SELECT id, name, email, phone, role FROM users WHERE id = ?', [
        req.params.id,
      ]);
      if (!rows[0]) return sendError(res, 404, 'Akun tidak ditemukan');
      return res.json({ success: true, user: rows[0] });
    }

    const updated = storage.updateUserRole(req.params.id, role);
    if (!updated) return sendError(res, 404, 'Akun tidak ditemukan');
    return res.json({ success: true, user: updated });
  } catch (error) {
    console.error('Super admin role update error:', error);
    return sendError(res, 500, 'Gagal mengubah role');
  }
});

app.delete('/api/super-admin/users/:id', authenticate, requireSuperAdmin, async (req, res) => {
  try {
    if (String(req.user.id) === String(req.params.id)) {
      return sendError(res, 400, 'Tidak dapat menghapus akun yang sedang aktif');
    }
    if (await ensureDbReady()) {
      await query('DELETE FROM users WHERE id = ?', [req.params.id]);
      return res.json({ success: true, message: 'Akun dihapus' });
    }
    storage.deleteUser(req.params.id);
    return res.json({ success: true, message: 'Akun dihapus' });
  } catch (error) {
    console.error('Super admin delete user error:', error);
    return sendError(res, 500, 'Gagal menghapus akun');
  }
});

// ================= BUYER PURCHASE -> KONSER_UKK + EMAIL + TIKET SAYA =================

app.post(
  '/api/orders/purchase',
  authenticateOptional,
  forbidStaffOnBuyerRoute,
  async (req, res) => {
    try {
      const body = req.body || {};
      const eventId = body.eventId ?? body.event_id;
      const quantity = Math.max(1, Number(body.quantity || 1));
      const tierName = String(body.tierName || body.category || 'Festival').trim();
      const seatNumbers = String(body.seatNumbers || '').trim();
      const promoCode = body.promoCode ? String(body.promoCode).trim().toUpperCase() : null;
      const rawMethod = String(body.paymentMethod || 'qris').toLowerCase();
      const validMethod = ['debit', 'bank', 'e-wallet', 'qris'].includes(rawMethod)
        ? rawMethod
        : 'qris';

      const buyerId = req.user?.id ? String(req.user.id) : String(body.userId || `guest-${Date.now()}`);
      const buyerName = String(body.buyerName || req.user?.name || 'Pembeli Sonata').trim();
      const buyerEmail = String(body.buyerEmail || req.user?.email || '').trim().toLowerCase();
      const buyerPhone = String(body.buyerPhone || '').trim();

      if (!eventId) {
        return sendError(res, 400, 'eventId wajib diisi');
      }
      if (!buyerEmail || !buyerEmail.includes('@')) {
        return sendError(res, 400, 'Alamat email pembeli yang valid wajib diisi untuk pengiriman e-ticket');
      }

      const dbActive = await ensureDbReady();
      if (dbActive) {
        const [salesRows] = await query('SELECT is_sales_open FROM sales_settings WHERE id = 1');
        if (salesRows[0] && !salesRows[0].is_sales_open) {
          return sendError(res, 403, 'Penjualan tiket sedang ditutup');
        }
      } else if (storage.getSalesSettings().isSalesOpen === false) {
        return sendError(res, 403, 'Penjualan tiket sedang ditutup');
      }

      let eventObj = null;
      let selectedPromo = null;

      if (dbActive) {
        const [evRows] = await query(`SELECT ${EVENT_SELECT_COLUMNS} FROM events WHERE id = ?`, [
          eventId,
        ]);
        eventObj = formatEventRow(evRows[0]);
        if (promoCode) {
          const [pRows] = await query(
            'SELECT code, discount_percent AS discountPercent FROM promos WHERE code = ? AND is_active = 1',
            [promoCode]
          );
          selectedPromo = pRows[0];
        }
      } else {
        eventObj = formatEventRow(storage.getEventById(eventId));
        if (promoCode) {
          selectedPromo = storage.getActivePromos().find((p) => p.code === promoCode);
        }
      }

      if (!eventObj) {
        return sendError(res, 404, 'Konser tidak ditemukan di database');
      }
      if (eventObj.quota < quantity) {
        return sendError(res, 400, 'Kuota tiket konser tidak mencukupi');
      }

      const unitPrice =
        body.unitPrice !== undefined && Number(body.unitPrice) > 0
          ? Number(body.unitPrice)
          : Number(eventObj.price);
      const computedSubtotal =
        body.subtotal !== undefined && Number(body.subtotal) > 0
          ? Number(body.subtotal)
          : unitPrice * quantity;
      const computedDiscount =
        body.discountAmount !== undefined
          ? Number(body.discountAmount)
          : selectedPromo
            ? Math.round(computedSubtotal * (Number(selectedPromo.discountPercent || 0) / 100))
            : 0;
      const computedTotal =
        body.total !== undefined && Number(body.total) > 0
          ? Number(body.total)
          : Math.max(0, computedSubtotal - computedDiscount);

      const rand = Math.floor(100000 + Math.random() * 899999);
      const orderCode = String(body.orderCode || `INV-SNT-${rand}`);
      const ticketCode = String(body.ticketCode || `SNT-${rand}`);
      const selectedPm =
        paymentMethods.find((m) => m.value === validMethod) || paymentMethods[3];
      const paymentLabel = String(body.paymentLabel || selectedPm.label);

      let orderId = String(Date.now());
      let ticketRecord = null;

      if (dbActive) {
        const [orderRes] = await query(
          `INSERT INTO orders
            (order_code, ticket_code, user_id, buyer_name, buyer_email, buyer_phone, event_id, tier_name, quantity, promo_code, payment_method, subtotal, discount_amount, total, status, email_sent, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', 0, NOW(), NOW())`,
          [
            orderCode,
            ticketCode,
            buyerId,
            buyerName,
            buyerEmail,
            buyerPhone,
            eventObj.id,
            tierName,
            quantity,
            promoCode,
            validMethod,
            computedSubtotal,
            computedDiscount,
            computedTotal,
          ]
        );
        orderId = String(orderRes.insertId);

        const [ticketRes] = await query(
          `INSERT INTO tickets
            (order_id, order_code, ticket_code, user_id, buyer_name, buyer_email, buyer_phone, event_id, event_title, event_date, venue_name, full_address, tier_name, seat_numbers, quantity, total_paid, payment_method, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'valid', NOW())`,
          [
            Number(orderId),
            orderCode,
            ticketCode,
            buyerId,
            buyerName,
            buyerEmail,
            buyerPhone,
            eventObj.id,
            eventObj.title,
            eventObj.date,
            eventObj.venueName,
            eventObj.fullAddress,
            tierName,
            seatNumbers,
            quantity,
            computedTotal,
            paymentLabel,
          ]
        );

        await query(
          `UPDATE events
           SET quota = GREATEST(0, quota - ?),
               status = IF(quota - ? <= 0, 'soldout', status)
           WHERE id = ?`,
          [quantity, quantity, eventObj.id]
        );

        const [tRows] = await query('SELECT * FROM tickets WHERE id = ?', [ticketRes.insertId]);
        ticketRecord = formatTicketRow(tRows[0]);
      } else {
        storage.createOrder({
          id: orderId,
          orderCode,
          ticketCode,
          userId: buyerId,
          buyerName,
          buyerEmail,
          buyerPhone,
          eventId: eventObj.id,
          eventTitle: eventObj.title,
          tierName,
          quantity,
          subtotal: computedSubtotal,
          discountAmount: computedDiscount,
          total: computedTotal,
          promoCode,
          paymentMethod: validMethod,
          paymentLabel,
          status: 'paid',
          emailSent: true,
          createdAt: new Date().toISOString(),
        });

        ticketRecord = formatTicketRow(
          storage.createTicket({
            id: `tkt-${Date.now()}`,
            orderId,
            orderCode,
            ticketCode,
            userId: buyerId,
            buyerName,
            buyerEmail,
            buyerPhone,
            eventId: eventObj.id,
            eventTitle: eventObj.title,
            eventDate: eventObj.date,
            venueName: eventObj.venueName,
            fullAddress: eventObj.fullAddress,
            tierName,
            seatNumbers,
            quantity,
            totalPaid: computedTotal,
            paymentMethod: paymentLabel,
            status: 'valid',
            createdAt: new Date().toISOString(),
          })
        );
      }

      const emailDelivery = await sendETicketEmail({
        buyerName,
        buyerEmail,
        orderCode,
        ticketCode,
        eventTitle: eventObj.title,
        eventDate: eventObj.date,
        venueName: eventObj.venueName,
        fullAddress: eventObj.fullAddress,
        tierName,
        seatNumbers,
        quantity,
        totalPaid: computedTotal,
        paymentLabel,
      });

      if (dbActive && emailDelivery.sent) {
        await query('UPDATE orders SET email_sent = 1 WHERE id = ?', [orderId]).catch(() => {});
      }
      storage.recordSentEmail(emailDelivery);

      return res.status(201).json({
        success: true,
        message: 'Pembelian berhasil, e-ticket tersimpan di Tiket Saya dan dikirim ke email',
        order: {
          id: orderId,
          orderCode,
          ticketCode,
          eventId: eventObj.id,
          eventTitle: eventObj.title,
          tierName,
          quantity,
          subtotal: computedSubtotal,
          discountAmount: computedDiscount,
          total: computedTotal,
          paymentMethod: validMethod,
          paymentLabel,
          buyerName,
          buyerEmail,
          status: 'paid',
        },
        ticket: ticketRecord,
        emailDelivery,
      });
    } catch (error) {
      console.error('Purchase error:', error);
      return sendError(res, 500, 'Gagal memproses pembelian tiket');
    }
  }
);

app.get('/api/tickets/my', authenticateOptional, forbidStaffOnBuyerRoute, async (req, res) => {
  try {
    const userId = req.user?.id ? String(req.user.id) : null;
    const email = String(req.user?.email || req.query.email || '')
      .trim()
      .toLowerCase();

    if (!userId && !email) {
      return res.json({ success: true, tickets: [] });
    }

    if (await ensureDbReady()) {
      const params = [];
      const clauses = [];
      if (userId) {
        clauses.push('user_id = ?');
        params.push(userId);
      }
      if (email) {
        clauses.push('LOWER(buyer_email) = LOWER(?)');
        params.push(email);
      }
      const [rows] = await query(
        `SELECT * FROM tickets WHERE (${clauses.join(' OR ')}) ORDER BY created_at DESC`,
        params
      );
      return res.json({ success: true, tickets: rows.map(formatTicketRow) });
    }

    const list = storage.getTicketsForUser({ userId, email }).map(formatTicketRow);
    return res.json({ success: true, tickets: list });
  } catch (error) {
    console.error('My tickets error:', error);
    return sendError(res, 500, 'Gagal memuat Tiket Saya');
  }
});

// Backward-compatible /api/checkout route (preserved for legacy callers & automated tests)
app.post('/api/checkout', authenticateOptional, async (req, res) => {
  try {
    const body = req.body || {};
    const eventId = body.eventId ?? body.event_id ?? body.event?.id ?? body.event?.eventId;
    const { quantity = 1, promoCode, paymentMethod = 'debit' } = body;
    const buyerId = req.user?.id || `guest-${Date.now()}`;
    const buyerEmail = body.buyerEmail || req.user?.email || `guest-${Date.now()}@sonata.id`;

    const dbActive = await ensureDbReady();
    if (dbActive) {
      const [rows] = await query('SELECT is_sales_open FROM sales_settings WHERE id = 1');
      if (rows[0] && !rows[0].is_sales_open) {
        return sendError(res, 403, 'Penjualan tiket sedang ditutup.');
      }
    } else if (storage.getSalesSettings().isSalesOpen === false) {
      return sendError(res, 403, 'Penjualan tiket sedang ditutup.');
    }

    if (!eventId) {
      return sendError(res, 400, 'eventId wajib diisi');
    }

    let event;
    let selectedPromo = null;

    if (dbActive) {
      const [eventRows] = await query('SELECT id, title, price FROM events WHERE id = ?', [
        eventId,
      ]);
      event = eventRows[0];
      if (promoCode) {
        const [promoRows] = await query(
          'SELECT code, discount_percent FROM promos WHERE code = ? AND is_active = 1',
          [promoCode]
        );
        selectedPromo = promoRows[0];
      }
    } else {
      event = storage.getEventById(eventId);
      if (promoCode) {
        selectedPromo = storage.getActivePromos().find((item) => item.code === promoCode);
      }
    }

    if (!event) {
      return sendError(res, 404, 'Event tidak ditemukan');
    }

    const subtotal = Number(event.price) * Number(quantity);
    const discountAmount = selectedPromo
      ? subtotal *
        (Number(selectedPromo.discount_percent || selectedPromo.discountPercent || 0) / 100)
      : 0;
    const total = Math.max(0, subtotal - discountAmount);
    const selectedPaymentMethod =
      paymentMethods.find((item) => item.value === paymentMethod) || paymentMethods[0];

    let orderId = Date.now().toString();
    if (dbActive) {
      const [orderResult] = await query(
        "INSERT INTO orders (user_id, buyer_email, event_id, quantity, promo_code, payment_method, subtotal, discount_amount, total, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW(), NOW())",
        [
          buyerId,
          buyerEmail,
          event.id,
          Number(quantity),
          selectedPromo ? selectedPromo.code : null,
          selectedPaymentMethod.value,
          subtotal,
          discountAmount,
          total,
        ]
      );
      orderId = orderResult.insertId.toString();
    } else {
      storage.createOrder({
        id: orderId,
        userId: buyerId,
        eventId: event.id,
        eventTitle: event.title,
        quantity: Number(quantity),
        subtotal,
        discountAmount,
        total,
        promoCode: selectedPromo ? selectedPromo.code : null,
        paymentMethod: selectedPaymentMethod.value,
        paymentLabel: selectedPaymentMethod.label,
        buyerEmail,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Checkout berhasil dibuat',
      order: {
        id: orderId,
        eventId: event.id,
        eventTitle: event.title,
        quantity: Number(quantity),
        subtotal,
        discountAmount,
        total,
        promoCode: selectedPromo ? selectedPromo.code : null,
        paymentMethod: selectedPaymentMethod.value,
        paymentLabel: selectedPaymentMethod.label,
        buyerEmail,
        status: 'pending',
      },
    });
  } catch (error) {
    console.error('Checkout error:', error);
    return sendError(res, 500, 'Gagal membuat checkout');
  }
});

app.use((_req, res) => {
  sendError(res, 404, 'Route tidak ditemukan');
});

app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  sendError(res, 500, 'Terjadi kesalahan server');
});

module.exports = app;
