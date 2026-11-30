export const GENRE_OPTIONS = ['Pop', 'Rock', 'Indie', 'EDM', 'Jazz']

export const INITIAL_EVENTS = [
  { id: 101, title: 'Synchronize Festival 2026', genre: 'Indie', date: '2026-10-03', venue: 'Gambir Expo Kemayoran, Jakarta', quota: 100, price: 450000, organizer: 'Demajors x Dyandra' },
  { id: 102, title: 'We The Fest (WTF) 2026', genre: 'Pop', date: '2026-08-21', venue: 'GBK Sports Complex, Jakarta', quota: 100, price: 750000, organizer: 'Ismaya Live' },
  { id: 103, title: 'Pestapora 2026', genre: 'Indie', date: '2026-09-18', venue: 'JIExpo Kemayoran, Jakarta', quota: 100, price: 550000, organizer: 'Boss Creator' },
  { id: 104, title: 'Djakarta Warehouse Project (DWP) 2026', genre: 'EDM', date: '2026-12-11', venue: 'JIExpo Kemayoran, Jakarta', quota: 100, price: 950000, organizer: 'Ismaya Live' },
  { id: 1, title: 'UNGU – Waktu yang Dinanti Final Chapter', genre: 'Pop', date: '2026-10-30', venue: 'ICE BSD, Tangerang', quota: 100, price: 550000, organizer: 'TipTip' },
  { id: 2, title: 'Westlife World Tour 2026', genre: 'Pop', date: '2026-09-15', venue: 'GBK Stadium, Jakarta', quota: 100, price: 750000, organizer: 'PK Entertainment' },
  { id: 5, title: 'Dewa 19 All Stars Stadium Tour', genre: 'Rock', date: '2026-12-22', venue: 'Gelora Bung Karno, Jakarta', quota: 100, price: 650000, organizer: 'Otello Asia' },
  { id: 6, title: 'Noah – The Great Journey Live', genre: 'Rock', date: '2026-11-10', venue: 'Edutorium UMS, Solo', quota: 100, price: 500000, organizer: 'Aloka Live' },
  { id: 7, title: 'Raisa Live in Concert Jakarta', genre: 'Jazz', date: '2026-12-12', venue: 'Tennis Indoor Senayan, Jakarta', quota: 100, price: 600000, organizer: 'JUNI Concert' },
]

export const INITIAL_PROMOS = [
  { id: 1, title: 'Early Bird Pass', benefit: 'Diskon 30%', period: '1 Jul – 31 Agt 2026', claims: 0, active: true },
  { id: 2, title: 'Pengguna Baru', benefit: 'Bebas Biaya Admin', period: 'Tidak terbatas', claims: 0, active: true },
]

export const INITIAL_TICKETS = []

export const INITIAL_ORDERS = []

export const INITIAL_ACCOUNTS = [
  { id: 1, name: 'Nabilah Putri', email: 'superadmin@sonata.id', role: 'Super Admin', org: 'sonata HQ', active: true },
  { id: 2, name: 'Raka Mahendra', email: 'admin@sonata.id', role: 'Admin', org: 'Operasional sonata', active: true },
  { id: 3, name: 'Sarah Kusuma', email: 'sarah@ismayalive.com', role: 'Promotor', org: 'Ismaya Live', active: true },
  { id: 4, name: 'Andi Wijaya', email: 'andi@pk-ent.com', role: 'Promotor', org: 'PK Entertainment', active: true },
]

export const INITIAL_PAYOUTS = []

export const INITIAL_GLOBAL_SETTINGS = {
  heroTitle: 'Synchronize Festival 2026',
  heroSubtitle: 'Perayaan musik Indonesia terbesar selama 3 hari penuh di bawah langit malam Jakarta.',
  adminFeePercent: 5,
  promoters: ['Ismaya Live', 'PK Entertainment', 'Demajors', 'Boss Creator', 'Dyandra Global', 'Otello Asia', 'Aloka Live'],
  paymentMethods: {
    QRIS: true,
    BCA: true,
    Mandiri: true,
    GoPay: true,
    Visa: true,
  },
}

export const INITIAL_AUDIT_LOGS = []
