const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');

dotenv.config();

const dbName = process.env.DB_NAME || 'konser_ukk';

const baseConnectionConfig = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  charset: 'utf8mb4',
};

const dbConfig = {
  ...baseConnectionConfig,
  database: dbName,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 2500,
};

let pool = null;
let schemaInitialized = false;
let schemaInitPromise = null;
let lastFailureAt = 0;
const RETRY_COOLDOWN_MS = 5000;

function isDbConfigured() {
  if (process.env.NODE_ENV === 'test' && process.env.USE_TEST_MYSQL !== '1') {
    return false;
  }
  return Boolean(process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME);
}

async function getPool() {
  if (!isDbConfigured()) {
    return null;
  }
  if (!pool) {
    pool = mysql.createPool(dbConfig);
  }
  return pool;
}

const DEFAULT_SEED_EVENTS = [
  {
    title: 'Synchronize Festival 2026',
    description:
      'Festival musik multi-genre terbesar di Indonesia yang menghadirkan ratusan musisi lintas generasi di 6 panggung ikonik.',
    date: '2026-10-03',
    venueName: 'Gambir Expo Kemayoran',
    addressDetail: 'Jl. Benyamin Sueb Arena PRJ Kemayoran, Pademangan Timur',
    city: 'Jakarta Pusat',
    province: 'DKI Jakarta',
    postalCode: '10620',
    price: 450000,
    quota: 120,
    category: 'Indie',
    organizer: 'Demajors x Dyandra',
    imageUrl: '/uploads/seed/synchronize-fest.jpg',
    status: 'available',
  },
  {
    title: 'We The Fest (WTF) 2026',
    description:
      'Festival musim panas paling bergengsi di Asia Tenggara dengan kurasi musisi pop internasional dan talenta terbaik tanah air.',
    date: '2026-08-21',
    venueName: 'GBK Sports Complex',
    addressDetail: 'Jl. Pintu Satu Senayan, Gelora, Tanah Abang',
    city: 'Jakarta Pusat',
    province: 'DKI Jakarta',
    postalCode: '10270',
    price: 750000,
    quota: 120,
    category: 'Pop',
    organizer: 'Ismaya Live',
    imageUrl: '/uploads/seed/wethefest.jpg',
    status: 'available',
  },
  {
    title: 'Pestapora 2026',
    description:
      'Tiga hari penuh euforia bersama puluhan penampil indie, pop, hingga band legendaris Indonesia.',
    date: '2026-09-18',
    venueName: 'JIExpo Kemayoran',
    addressDetail: 'Jl. H. Benyamin Sueb, Kemayoran, dekat Pintu 6A JIExpo',
    city: 'Jakarta Pusat',
    province: 'DKI Jakarta',
    postalCode: '10620',
    price: 550000,
    quota: 120,
    category: 'Indie',
    organizer: 'Boss Creator',
    imageUrl: '/uploads/seed/pestapora.jpg',
    status: 'available',
  },
  {
    title: 'Djakarta Warehouse Project (DWP) 2026',
    description:
      'Pengalaman musik elektronik kelas dunia dengan tata cahaya megah dan jajaran DJ papan atas global.',
    date: '2026-12-11',
    venueName: 'JIExpo Kemayoran Hall D2',
    addressDetail: 'Jl. Benyamin Sueb Kav. B1, Arena JIExpo Kemayoran',
    city: 'Jakarta Pusat',
    province: 'DKI Jakarta',
    postalCode: '10620',
    price: 950000,
    quota: 100,
    category: 'EDM',
    organizer: 'Ismaya Live',
    imageUrl: '/uploads/seed/dwp-fest.jpg',
    status: 'available',
  },
  {
    title: 'Westlife World Tour 2026',
    description:
      'Bernostalgia bersama Westlife membawakan deretan lagu klasik sepanjang masa dalam aransemen orkestra stadion.',
    date: '2026-09-15',
    venueName: 'Stadion Utama Gelora Bung Karno',
    addressDetail: 'Jl. Pintu Satu Senayan No. 1, Gelora, Tanah Abang',
    city: 'Jakarta Pusat',
    province: 'DKI Jakarta',
    postalCode: '10270',
    price: 750000,
    quota: 100,
    category: 'Pop',
    organizer: 'PK Entertainment',
    imageUrl: '/uploads/seed/westlife.jpg',
    status: 'available',
  },
  {
    title: 'Dewa 19 All Stars Stadium Tour',
    description:
      'Penampilan spesial Dewa 19 bersama formasi vokalis ikonik dan bintang tamu rock legendaris.',
    date: '2026-12-22',
    venueName: 'Stadion Utama Gelora Bung Karno',
    addressDetail: 'Jl. Pintu Satu Senayan, Pintu Merah GBK',
    city: 'Jakarta Pusat',
    province: 'DKI Jakarta',
    postalCode: '10270',
    price: 650000,
    quota: 100,
    category: 'Rock',
    organizer: 'Otello Asia',
    imageUrl: '/uploads/seed/dewa19.jpg',
    status: 'available',
  },
  {
    title: 'UNGU – Waktu yang Dinanti Final Chapter',
    description:
      'Malam penuh emosi merayakan perjalanan 30 tahun karya musik UNGU dengan visual sinematik.',
    date: '2026-10-30',
    venueName: 'ICE BSD Hall 5-6',
    addressDetail: 'Jl. BSD Grand Boulevard Raya No. 1, Pagedangan',
    city: 'Kabupaten Tangerang',
    province: 'Banten',
    postalCode: '15339',
    price: 550000,
    quota: 100,
    category: 'Pop',
    organizer: 'TipTip',
    imageUrl: '/uploads/seed/ungu.jpg',
    status: 'available',
  },
  {
    title: 'Noah – The Great Journey Live',
    description:
      'Perjalanan musikal dari era awal hingga karya terbaru Noah dengan tata panggung spektakuler.',
    date: '2026-11-10',
    venueName: 'Edutorium UMS',
    addressDetail: 'Jl. Adi Sucipto No. 33, Karangasem, Laweyan',
    city: 'Surakarta',
    province: 'Jawa Tengah',
    postalCode: '57145',
    price: 500000,
    quota: 100,
    category: 'Rock',
    organizer: 'Aloka Live',
    imageUrl: '/uploads/seed/noah.jpg',
    status: 'available',
  },
  {
    title: 'Raisa Live in Concert Jakarta',
    description:
      'Konser tunggal Raisa dengan sentuhan jazz dan orkestra kamar yang hangat dan intim.',
    date: '2026-12-12',
    venueName: 'Tennis Indoor Senayan',
    addressDetail: 'Jl. Pintu Satu Senayan, Kompleks GBK Pintu 7',
    city: 'Jakarta Pusat',
    province: 'DKI Jakarta',
    postalCode: '10270',
    price: 600000,
    quota: 100,
    category: 'Jazz',
    organizer: 'JUNI Concert',
    imageUrl: '/uploads/seed/raisa.jpg',
    status: 'available',
  },
];

async function addColumnIfMissing(poolInstance, tableName, columnName, definitionSql) {
  const [cols] = await poolInstance.execute(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [dbName, tableName, columnName]
  );
  if (cols.length === 0) {
    await poolInstance.execute(`ALTER TABLE \`${tableName}\` ADD COLUMN ${definitionSql}`);
  }
}

async function initSchemaInternal() {
  const rootConn = await mysql.createConnection({
    ...baseConnectionConfig,
    connectTimeout: 2500,
  });
  try {
    await rootConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await rootConn.end();
  }

  const poolInstance = await getPool();

  await poolInstance.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      phone VARCHAR(30) DEFAULT NULL,
      role ENUM('user','admin','super_admin') NOT NULL DEFAULT 'user',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await poolInstance.execute(`
    ALTER TABLE users MODIFY COLUMN role ENUM('user','admin','super_admin') NOT NULL DEFAULT 'user'
  `);

  await poolInstance.execute(`
    CREATE TABLE IF NOT EXISTS events (
      id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      title VARCHAR(200) NOT NULL,
      description TEXT DEFAULT NULL,
      event_date DATE NOT NULL,
      venue_name VARCHAR(200) NOT NULL DEFAULT '',
      address_detail VARCHAR(255) NOT NULL DEFAULT '',
      city VARCHAR(100) NOT NULL DEFAULT '',
      province VARCHAR(100) NOT NULL DEFAULT '',
      postal_code VARCHAR(20) NOT NULL DEFAULT '',
      location VARCHAR(255) NOT NULL,
      price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      quota INT NOT NULL DEFAULT 100,
      category VARCHAR(100) NOT NULL DEFAULT 'Pop',
      organizer VARCHAR(150) DEFAULT NULL,
      image_url VARCHAR(500) DEFAULT NULL,
      status ENUM('available','soldout','cancelled') NOT NULL DEFAULT 'available',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await addColumnIfMissing(poolInstance, 'events', 'venue_name', `venue_name VARCHAR(200) NOT NULL DEFAULT '' AFTER event_date`);
  await addColumnIfMissing(poolInstance, 'events', 'address_detail', `address_detail VARCHAR(255) NOT NULL DEFAULT '' AFTER venue_name`);
  await addColumnIfMissing(poolInstance, 'events', 'city', `city VARCHAR(100) NOT NULL DEFAULT '' AFTER address_detail`);
  await addColumnIfMissing(poolInstance, 'events', 'province', `province VARCHAR(100) NOT NULL DEFAULT '' AFTER city`);
  await addColumnIfMissing(poolInstance, 'events', 'postal_code', `postal_code VARCHAR(20) NOT NULL DEFAULT '' AFTER province`);
  await addColumnIfMissing(poolInstance, 'events', 'image_url', `image_url VARCHAR(500) DEFAULT NULL AFTER organizer`);
  await addColumnIfMissing(poolInstance, 'events', 'quota', `quota INT NOT NULL DEFAULT 100 AFTER price`);

  await poolInstance.execute(`
    CREATE TABLE IF NOT EXISTS ticket_categories (
      id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(100) NOT NULL,
      description TEXT DEFAULT NULL,
      quota INT NOT NULL DEFAULT 0,
      price_adjustment DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await poolInstance.execute(`
    CREATE TABLE IF NOT EXISTS artists (
      id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(150) NOT NULL,
      genre VARCHAR(100) DEFAULT NULL,
      status ENUM('active','inactive') NOT NULL DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await poolInstance.execute(`
    CREATE TABLE IF NOT EXISTS promos (
      id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      code VARCHAR(50) NOT NULL UNIQUE,
      title VARCHAR(150) NOT NULL,
      description TEXT DEFAULT NULL,
      discount_percent INT NOT NULL DEFAULT 0,
      expires_at DATE DEFAULT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await poolInstance.execute(`
    CREATE TABLE IF NOT EXISTS orders (
      id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      order_code VARCHAR(60) DEFAULT NULL,
      ticket_code VARCHAR(60) DEFAULT NULL,
      user_id VARCHAR(50) NOT NULL,
      buyer_name VARCHAR(150) DEFAULT NULL,
      buyer_email VARCHAR(150) DEFAULT NULL,
      buyer_phone VARCHAR(30) DEFAULT NULL,
      event_id BIGINT UNSIGNED NOT NULL,
      tier_name VARCHAR(80) NOT NULL DEFAULT 'Festival',
      quantity INT NOT NULL DEFAULT 1,
      promo_code VARCHAR(50) DEFAULT NULL,
      payment_method ENUM('debit','bank','e-wallet','qris') NOT NULL DEFAULT 'qris',
      subtotal DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      discount_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      status ENUM('pending','paid','verified','cancelled') NOT NULL DEFAULT 'pending',
      email_sent TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await addColumnIfMissing(poolInstance, 'orders', 'order_code', `order_code VARCHAR(60) DEFAULT NULL AFTER id`);
  await addColumnIfMissing(poolInstance, 'orders', 'ticket_code', `ticket_code VARCHAR(60) DEFAULT NULL AFTER order_code`);
  await addColumnIfMissing(poolInstance, 'orders', 'tier_name', `tier_name VARCHAR(80) NOT NULL DEFAULT 'Festival' AFTER event_id`);
  await addColumnIfMissing(poolInstance, 'orders', 'buyer_name', `buyer_name VARCHAR(150) DEFAULT NULL AFTER user_id`);
  await addColumnIfMissing(poolInstance, 'orders', 'buyer_email', `buyer_email VARCHAR(150) DEFAULT NULL AFTER buyer_name`);
  await addColumnIfMissing(poolInstance, 'orders', 'buyer_phone', `buyer_phone VARCHAR(30) DEFAULT NULL AFTER buyer_email`);
  await addColumnIfMissing(poolInstance, 'orders', 'email_sent', `email_sent TINYINT(1) NOT NULL DEFAULT 0 AFTER status`);

  await poolInstance.execute(`
    CREATE TABLE IF NOT EXISTS tickets (
      id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      order_id BIGINT UNSIGNED DEFAULT NULL,
      order_code VARCHAR(60) NOT NULL,
      ticket_code VARCHAR(60) NOT NULL UNIQUE,
      user_id VARCHAR(60) DEFAULT NULL,
      buyer_name VARCHAR(150) NOT NULL,
      buyer_email VARCHAR(150) NOT NULL,
      buyer_phone VARCHAR(30) DEFAULT NULL,
      event_id BIGINT UNSIGNED NOT NULL,
      event_title VARCHAR(200) NOT NULL,
      event_date DATE DEFAULT NULL,
      venue_name VARCHAR(200) DEFAULT NULL,
      full_address TEXT DEFAULT NULL,
      tier_name VARCHAR(80) NOT NULL DEFAULT 'Festival',
      seat_numbers VARCHAR(150) DEFAULT NULL,
      quantity INT NOT NULL DEFAULT 1,
      total_paid DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      payment_method VARCHAR(50) NOT NULL DEFAULT 'qris',
      status ENUM('valid','cancelled') NOT NULL DEFAULT 'valid',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_tickets_user_id (user_id),
      INDEX idx_tickets_buyer_email (buyer_email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await poolInstance.execute(`
    CREATE TABLE IF NOT EXISTS sales_settings (
      id INT PRIMARY KEY DEFAULT 1,
      is_sales_open TINYINT(1) NOT NULL DEFAULT 1,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // Seed admin & super_admin accounts idempotently
  const adminHash = await bcrypt.hash('Admin12345', 10);
  const superHash = await bcrypt.hash('Super12345', 10);

  await poolInstance.execute(
    `INSERT INTO users (name, email, password_hash, phone, role)
     VALUES (?, ?, ?, ?, 'admin')
     ON DUPLICATE KEY UPDATE role = 'admin'`,
    ['Admin Operasional Sonata', 'admin@sonata.id', adminHash, '081100000001']
  );

  await poolInstance.execute(
    `INSERT INTO users (name, email, password_hash, phone, role)
     VALUES (?, ?, ?, ?, 'super_admin')
     ON DUPLICATE KEY UPDATE role = 'super_admin'`,
    ['Super Admin Sonata', 'superadmin@sonata.id', superHash, '081100000002']
  );

  await poolInstance.execute(
    `INSERT INTO users (name, email, password_hash, phone, role)
     VALUES (?, ?, ?, ?, 'admin')
     ON DUPLICATE KEY UPDATE role = 'admin'`,
    ['Admin KonserOjol', 'admin@konserojol.com', adminHash, '081000000000']
  );

  await poolInstance.execute(
    `INSERT INTO sales_settings (id, is_sales_open) VALUES (1, 1)
     ON DUPLICATE KEY UPDATE id = id`
  );

  const [[promoCount]] = await poolInstance.execute('SELECT COUNT(*) AS cnt FROM promos');
  if (Number(promoCount.cnt) === 0) {
    await poolInstance.execute(
      `INSERT INTO promos (code, title, description, discount_percent, expires_at, is_active) VALUES
       ('EARLYBIRD30', 'Early Bird Pass', 'Diskon 30% untuk pemesanan awal.', 30, '2026-12-31', 1),
       ('NEWUSER2026', 'Pengguna Baru', 'Bebas biaya layanan platform.', 0, NULL, 1)`
    );
  }

  const [[eventCount]] = await poolInstance.execute('SELECT COUNT(*) AS cnt FROM events');
  if (Number(eventCount.cnt) === 0) {
    for (const ev of DEFAULT_SEED_EVENTS) {
      await poolInstance.execute(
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
          `${ev.venueName}, ${ev.city}`,
          ev.price,
          ev.quota,
          ev.category,
          ev.organizer,
          ev.imageUrl,
          ev.status,
        ]
      );
    }
  } else {
    // Backfill legacy rows missing structured address or seed image
    for (const ev of DEFAULT_SEED_EVENTS) {
      await poolInstance.execute(
        `UPDATE events
         SET venue_name = IF(venue_name = '' OR venue_name IS NULL, ?, venue_name),
             address_detail = IF(address_detail = '' OR address_detail IS NULL, ?, address_detail),
             city = IF(city = '' OR city IS NULL, ?, city),
             province = IF(province = '' OR province IS NULL, ?, province),
             postal_code = IF(postal_code = '' OR postal_code IS NULL, ?, postal_code),
             image_url = IF(image_url IS NULL OR image_url = '', ?, image_url)
         WHERE LOWER(title) LIKE LOWER(?)`,
        [
          ev.venueName,
          ev.addressDetail,
          ev.city,
          ev.province,
          ev.postalCode,
          ev.imageUrl,
          `%${ev.title.split(' ')[0]}%`,
        ]
      );
    }
    await poolInstance.execute(
      `UPDATE events
       SET venue_name = IF(venue_name = '', location, venue_name),
           address_detail = IF(address_detail = '', CONCAT('Kawasan ', location), address_detail),
           city = IF(city = '', location, city),
           province = IF(province = '', 'DKI Jakarta', province),
           postal_code = IF(postal_code = '', '10270', postal_code)`
    );
  }

  schemaInitialized = true;
}

async function ensureDbReady() {
  if (!isDbConfigured()) return false;
  if (schemaInitialized) return true;
  if (Date.now() - lastFailureAt < RETRY_COOLDOWN_MS) return false;

  if (!schemaInitPromise) {
    schemaInitPromise = initSchemaInternal()
      .then(() => true)
      .catch((err) => {
        lastFailureAt = Date.now();
        if (process.env.NODE_ENV !== 'test') {
          console.warn('MySQL konser_ukk belum dapat dihubungi, memakai local store fallback:', err.message);
        }
        return false;
      })
      .finally(() => {
        schemaInitPromise = null;
      });
  }

  return schemaInitPromise;
}

async function query(sql, params = []) {
  const ready = await ensureDbReady();
  if (!ready) {
    throw new Error('Database konser_ukk belum aktif');
  }
  const poolInstance = await getPool();
  return poolInstance.execute(sql, params);
}

async function testConnection() {
  try {
    const ready = await ensureDbReady();
    if (!ready) {
      return { ok: false, message: 'Database konser_ukk tidak terjangkau' };
    }
    const poolInstance = await getPool();
    const [rows] = await poolInstance.execute('SELECT 1 AS ok');
    return { ok: true, message: 'Koneksi database konser_ukk berhasil', result: rows[0] };
  } catch (error) {
    return { ok: false, message: error.message };
  }
}

module.exports = {
  getPool,
  query,
  testConnection,
  isDbConfigured,
  ensureDbReady,
  DEFAULT_SEED_EVENTS,
};
