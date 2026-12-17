const fs = require('fs');
const path = require('path');
const { DEFAULT_SEED_EVENTS } = require('./db');

const storageDir = path.join(__dirname, '..', 'data');
const storageFile = path.join(storageDir, 'store.json');

function getStorageFilePath() {
  if (process.env.NODE_ENV === 'test') {
    return path.join(storageDir, 'store.test.json');
  }
  return storageFile;
}

function buildSeed() {
  return {
    users: [
      {
        id: 'admin-sonata',
        name: 'Admin Operasional Sonata',
        email: 'admin@sonata.id',
        phone: '081100000001',
        password: '$2b$10$C1AtUepxGJYBdbF2OGVX5uJkXDwYeype2dXMjtwaFzhfvdJzM6Ela',
        role: 'admin',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'admin-1',
        name: 'Admin KonserOjol',
        email: 'admin@konserojol.com',
        phone: '081000000000',
        password: '$2b$10$C1AtUepxGJYBdbF2OGVX5uJkXDwYeype2dXMjtwaFzhfvdJzM6Ela',
        role: 'admin',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    events: DEFAULT_SEED_EVENTS.map((ev, idx) => ({
      id: idx + 1,
      title: ev.title,
      description: ev.description,
      date: ev.date,
      venueName: ev.venueName,
      addressDetail: ev.addressDetail,
      city: ev.city,
      province: ev.province,
      postalCode: ev.postalCode,
      location: `${ev.venueName}, ${ev.city}`,
      price: ev.price,
      quota: ev.quota,
      category: ev.category,
      organizer: ev.organizer,
      imageUrl: ev.imageUrl,
      status: ev.status,
    })),
    promos: [
      {
        id: 1,
        code: 'EARLYBIRD30',
        title: 'Early Bird Pass',
        description: 'Diskon 30% untuk pemesanan awal',
        discountPercent: 30,
        expires: '2026-12-31',
      },
      {
        id: 2,
        code: 'NEWUSER2026',
        title: 'Pengguna Baru',
        description: 'Bebas biaya admin untuk pengguna baru',
        discountPercent: 0,
        expires: 'Tidak terbatas',
      },
    ],
    orders: [],
    tickets: [],
    sentEmails: [],
    ticketCategories: [
      {
        id: 1,
        name: 'VIP',
        description: 'Area depan panggung dengan fasilitas premium',
        quota: 120,
        priceAdjustment: 250000,
      },
      {
        id: 2,
        name: 'Festival',
        description: 'Area berdiri strategis di tengah arena',
        quota: 500,
        priceAdjustment: 100000,
      },
      {
        id: 3,
        name: 'Regular',
        description: 'Area tribun utama',
        quota: 300,
        priceAdjustment: 0,
      },
    ],
    artists: [
      { id: 1, name: 'Raisa', genre: 'Jazz', status: 'active' },
      { id: 2, name: 'UNGU', genre: 'Pop', status: 'active' },
      { id: 3, name: 'Westlife', genre: 'Pop', status: 'active' },
      { id: 4, name: 'Noah', genre: 'Rock', status: 'active' },
      { id: 5, name: 'Dewa 19', genre: 'Rock', status: 'active' },
      { id: 6, name: 'Isyana Sarasvati', genre: 'Indie', status: 'active' },
    ],
    salesSettings: {
      isSalesOpen: true,
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  };
}

function ensureStorageFile() {
  const targetFile = getStorageFilePath();
  if (!fs.existsSync(storageDir)) {
    fs.mkdirSync(storageDir, { recursive: true });
  }
  if (!fs.existsSync(targetFile)) {
    fs.writeFileSync(targetFile, JSON.stringify(buildSeed(), null, 2));
  }
}

function normalizeStoredEvents(rawEvents) {
  if (!Array.isArray(rawEvents) || rawEvents.length === 0) {
    return buildSeed().events;
  }
  return rawEvents.map((ev) => {
    const matchedSeed = DEFAULT_SEED_EVENTS.find(
      (s) => s.title.toLowerCase() === String(ev.title || '').toLowerCase()
    );
    const venueName = ev.venueName || matchedSeed?.venueName || ev.location || 'Venue Konser';
    const city = ev.city || matchedSeed?.city || ev.location || 'Jakarta';
    const addressDetail =
      ev.addressDetail || matchedSeed?.addressDetail || `Kawasan ${venueName}`;
    const province = ev.province || matchedSeed?.province || 'DKI Jakarta';
    const postalCode = ev.postalCode || matchedSeed?.postalCode || '10270';
    const imageUrl = ev.imageUrl || ev.image_url || matchedSeed?.imageUrl || '/uploads/seed/synchronize-fest.jpg';
    return {
      ...ev,
      venueName,
      addressDetail,
      city,
      province,
      postalCode,
      location: ev.location || `${venueName}, ${city}`,
      imageUrl,
      quota: ev.quota !== undefined ? Number(ev.quota) : 100,
    };
  });
}

function readStore() {
  ensureStorageFile();
  const content = fs.readFileSync(getStorageFilePath(), 'utf8');
  try {
    const parsed = JSON.parse(content);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      events: normalizeStoredEvents(parsed.events),
      promos: Array.isArray(parsed.promos) ? parsed.promos : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      sentEmails: Array.isArray(parsed.sentEmails) ? parsed.sentEmails : [],
      ticketCategories: Array.isArray(parsed.ticketCategories) ? parsed.ticketCategories : [],
      artists: Array.isArray(parsed.artists) ? parsed.artists : [],
      salesSettings:
        parsed.salesSettings && typeof parsed.salesSettings === 'object'
          ? parsed.salesSettings
          : { isSalesOpen: true },
    };
  } catch {
    return buildSeed();
  }
}

function writeStore(store) {
  ensureStorageFile();
  fs.writeFileSync(getStorageFilePath(), JSON.stringify(store, null, 2));
}

function getEvents() {
  return readStore().events;
}

function getEventById(eventId) {
  return getEvents().find((event) => String(event.id) === String(eventId));
}

function getPromos() {
  return readStore().promos;
}

function getActivePromos() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return getPromos().filter((p) => {
    if (!p.expires || p.expires === 'Tidak terbatas') return true;
    const exp = new Date(p.expires);
    return !isNaN(exp) ? exp >= today : true;
  });
}

function getTicketCategories() {
  return readStore().ticketCategories;
}

function createTicketCategory(category) {
  const store = readStore();
  const newCategory = { id: Date.now(), ...category };
  store.ticketCategories.push(newCategory);
  writeStore(store);
  return newCategory;
}

function updateTicketCategory(categoryId, updates) {
  const store = readStore();
  const idx = store.ticketCategories.findIndex((c) => c.id === Number(categoryId));
  if (idx === -1) return null;
  store.ticketCategories[idx] = {
    ...store.ticketCategories[idx],
    ...updates,
    id: Number(categoryId),
  };
  writeStore(store);
  return store.ticketCategories[idx];
}

function deleteTicketCategory(categoryId) {
  const store = readStore();
  store.ticketCategories = store.ticketCategories.filter((c) => c.id !== Number(categoryId));
  writeStore(store);
  return store.ticketCategories;
}

function getArtists() {
  return readStore().artists;
}

function createArtist(artist) {
  const store = readStore();
  const newArtist = { id: Date.now(), ...artist };
  store.artists.push(newArtist);
  writeStore(store);
  return newArtist;
}

function updateArtist(artistId, updates) {
  const store = readStore();
  const idx = store.artists.findIndex((a) => a.id === Number(artistId));
  if (idx === -1) return null;
  store.artists[idx] = { ...store.artists[idx], ...updates, id: Number(artistId) };
  writeStore(store);
  return store.artists[idx];
}

function deleteArtist(artistId) {
  const store = readStore();
  store.artists = store.artists.filter((a) => a.id !== Number(artistId));
  writeStore(store);
  return store.artists;
}

function getSalesSettings() {
  return readStore().salesSettings || { isSalesOpen: true };
}

function updateSalesSettings(updates) {
  const store = readStore();
  const nextSettings = {
    ...getSalesSettings(),
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  store.salesSettings = nextSettings;
  writeStore(store);
  return nextSettings;
}

function getUsers() {
  return readStore().users;
}

function getUserByEmail(email) {
  return readStore().users.find(
    (user) => user.email.toLowerCase() === String(email || '').trim().toLowerCase()
  );
}

function getUserById(userId) {
  return readStore().users.find((user) => String(user.id) === String(userId));
}

function createUser(user) {
  const store = readStore();
  store.users.push(user);
  writeStore(store);
  return user;
}

function updateUserRole(userId, role) {
  const store = readStore();
  const idx = store.users.findIndex((u) => String(u.id) === String(userId));
  if (idx === -1) return null;
  store.users[idx] = { ...store.users[idx], role };
  writeStore(store);
  return store.users[idx];
}

function deleteUser(userId) {
  const store = readStore();
  const before = store.users.length;
  store.users = store.users.filter((u) => String(u.id) !== String(userId));
  writeStore(store);
  return store.users.length < before;
}

function createOrder(order) {
  const store = readStore();
  store.orders.unshift(order);
  writeStore(store);
  return order;
}

function updateOrderStatus(orderId, status) {
  const store = readStore();
  const idx = store.orders.findIndex((order) => String(order.id) === String(orderId));
  if (idx === -1) return null;
  store.orders[idx].status = status;
  store.orders[idx].updatedAt = new Date().toISOString();
  writeStore(store);
  return store.orders[idx];
}

function createTicket(ticket) {
  const store = readStore();
  store.tickets.unshift(ticket);
  const evIdx = store.events.findIndex((e) => String(e.id) === String(ticket.eventId));
  if (evIdx !== -1) {
    const nextQuota = Math.max(0, Number(store.events[evIdx].quota ?? 100) - Number(ticket.quantity || 1));
    store.events[evIdx].quota = nextQuota;
    if (nextQuota === 0) store.events[evIdx].status = 'soldout';
  }
  writeStore(store);
  return ticket;
}

function getTicketsForUser({ userId, email }) {
  const tickets = readStore().tickets;
  const normEmail = String(email || '').trim().toLowerCase();
  return tickets.filter(
    (t) =>
      (userId && String(t.userId) === String(userId)) ||
      (normEmail && String(t.buyerEmail || '').trim().toLowerCase() === normEmail)
  );
}

function recordSentEmail(entry) {
  const store = readStore();
  store.sentEmails.unshift(entry);
  if (store.sentEmails.length > 200) {
    store.sentEmails = store.sentEmails.slice(0, 200);
  }
  writeStore(store);
  return entry;
}

module.exports = {
  buildSeed,
  ensureStorageFile,
  readStore,
  writeStore,
  getEvents,
  getEventById,
  getPromos,
  getActivePromos,
  getTicketCategories,
  createTicketCategory,
  updateTicketCategory,
  deleteTicketCategory,
  getArtists,
  createArtist,
  updateArtist,
  deleteArtist,
  getSalesSettings,
  updateSalesSettings,
  getUsers,
  getUserByEmail,
  getUserById,
  createUser,
  updateUserRole,
  deleteUser,
  createOrder,
  updateOrderStatus,
  createTicket,
  getTicketsForUser,
  recordSentEmail,
};
