import { ImageSourcePropType } from 'react-native';

export type GenreType = 'Semua' | 'Pop' | 'Rock' | 'Indie' | 'EDM' | 'Jazz';

export const GENRE_OPTIONS: GenreType[] = ['Semua', 'Pop', 'Rock', 'Indie', 'EDM', 'Jazz'];

export type TicketTierKey = 'vip' | 'festival' | 'regular';

export interface TicketTier {
  key: TicketTierKey;
  name: 'VIP' | 'Festival Pass' | 'Regular';
  price: number;
  gate: string;
  zone: string;
  perks: string;
}

export interface Concert {
  id: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  genre: Exclude<GenreType, 'Semua'>;
  date: string; // YYYY-MM-DD
  time: string;
  openGate: string;
  venue: string;
  city: string;
  organizer: string;
  basePrice: number;
  initialQuota: number;
  image: ImageSourcePropType;
  artists: string[];
  description: string;
  featured: boolean;
  tiers: TicketTier[];
}

export interface ArtistItem {
  id: string;
  name: string;
  genre: Exclude<GenreType, 'Semua'>;
  image: ImageSourcePropType;
  concertId: string;
  tagline: string;
}

export interface PromoItem {
  id: 'early-bird' | 'new-user';
  title: string;
  badge: string;
  benefit: string;
  description: string;
  period: string;
}

export interface PaymentMethod {
  id: 'QRIS' | 'BCA' | 'Mandiri' | 'GoPay' | 'Visa';
  label: string;
  subtitle: string;
  tag?: string;
}

const buildTiers = (basePrice: number): TicketTier[] => [
  {
    key: 'vip',
    name: 'VIP',
    price: Math.round((basePrice * 1.8) / 10000) * 10000,
    gate: 'Gate A — Royal Access',
    zone: 'Front Row Lounge',
    perks: 'Barisan terdepan, akses VIP Lounge, & jalur masuk prioritas',
  },
  {
    key: 'festival',
    name: 'Festival Pass',
    price: Math.round((basePrice * 1.3) / 10000) * 10000,
    gate: 'Gate B — Main Arena',
    zone: 'Standing Pit Center',
    perks: 'Area berdiri strategis di tengah arena dengan visual panggung penuh',
  },
  {
    key: 'regular',
    name: 'Regular',
    price: basePrice,
    gate: 'Gate C — Tribune',
    zone: 'Tribune Seating',
    perks: 'Area tribun nyaman dengan akustik merata & sudut pandang luas',
  },
];

export const CONCERTS: Concert[] = [
  {
    id: '101',
    title: 'Synchronize Festival 2026',
    shortTitle: 'Synchronize Fest',
    subtitle: '3 Hari Perayaan Musik Lintas Generasi',
    genre: 'Indie',
    date: '2026-10-03',
    time: '15:00 WIB',
    openGate: '13:30 WIB',
    venue: 'Gambir Expo Kemayoran',
    city: 'Jakarta',
    organizer: 'Demajors x Dyandra',
    basePrice: 450000,
    initialQuota: 100,
    image: require('../../assets/images/events/synchronize-fest.jpg'),
    artists: ['Dewa 19', 'Noah', 'Isyana Sarasvati'],
    description:
      'Festival musik multi-genre terbesar di Indonesia yang menghadirkan ratusan musisi lintas generasi di 6 panggung ikonik di bawah langit malam Jakarta.',
    featured: true,
    tiers: buildTiers(450000),
  },
  {
    id: '102',
    title: 'We The Fest (WTF) 2026',
    shortTitle: 'We The Fest 2026',
    subtitle: 'A Summer Festival of Music, Arts & Fashion',
    genre: 'Pop',
    date: '2026-08-21',
    time: '16:00 WIB',
    openGate: '14:00 WIB',
    venue: 'GBK Sports Complex',
    city: 'Jakarta',
    organizer: 'Ismaya Live',
    basePrice: 750000,
    initialQuota: 100,
    image: require('../../assets/images/events/wethefest.jpg'),
    artists: ['Raisa', 'Isyana Sarasvati'],
    description:
      'Festival musim panas paling bergengsi di Asia Tenggara dengan kurasi musisi pop internasional dan talenta terbaik tanah air.',
    featured: true,
    tiers: buildTiers(750000),
  },
  {
    id: '103',
    title: 'Pestapora 2026',
    shortTitle: 'Pestapora 2026',
    subtitle: 'Pesta Musik Paling Meriah di Ibu Kota',
    genre: 'Indie',
    date: '2026-09-18',
    time: '15:30 WIB',
    openGate: '14:00 WIB',
    venue: 'JIExpo Kemayoran',
    city: 'Jakarta',
    organizer: 'Boss Creator',
    basePrice: 550000,
    initialQuota: 100,
    image: require('../../assets/images/events/pestapora.jpg'),
    artists: ['Noah', 'UNGU'],
    description:
      'Tiga hari penuh euforia bersama puluhan penampil indie, pop, hingga band legendaris Indonesia dalam satu kawasan festival penuh kejutan.',
    featured: true,
    tiers: buildTiers(550000),
  },
  {
    id: '104',
    title: 'Djakarta Warehouse Project (DWP) 2026',
    shortTitle: 'DWP 2026',
    subtitle: 'Asia’s Biggest Electronic Music Festival',
    genre: 'EDM',
    date: '2026-12-11',
    time: '18:00 WIB',
    openGate: '16:30 WIB',
    venue: 'JIExpo Kemayoran',
    city: 'Jakarta',
    organizer: 'Ismaya Live',
    basePrice: 950000,
    initialQuota: 100,
    image: require('../../assets/images/events/dwp-fest.jpg'),
    artists: ['Isyana Sarasvati'],
    description:
      'Pengalaman musik elektronik kelas dunia dengan tata cahaya megah, panggung Garuda Land ikonik, dan jajaran DJ papan atas global.',
    featured: true,
    tiers: buildTiers(950000),
  },
  {
    id: '2',
    title: 'Westlife World Tour 2026',
    shortTitle: 'Westlife World Tour',
    subtitle: 'The Hits & Symphony Night in Jakarta',
    genre: 'Pop',
    date: '2026-09-15',
    time: '20:00 WIB',
    openGate: '17:30 WIB',
    venue: 'GBK Stadium',
    city: 'Jakarta',
    organizer: 'PK Entertainment',
    basePrice: 750000,
    initialQuota: 100,
    image: require('../../assets/images/artists/westlife.jpg'),
    artists: ['Westlife'],
    description:
      'Bernostalgia bersama Westlife membawakan deretan lagu klasik sepanjang masa dalam balutan aransemen orkestra stadion yang intim dan megah.',
    featured: true,
    tiers: buildTiers(750000),
  },
  {
    id: '5',
    title: 'Dewa 19 All Stars Stadium Tour',
    shortTitle: 'Dewa 19 All Stars',
    subtitle: 'Konser Kolaborasi Rock Terbesar Tahun Ini',
    genre: 'Rock',
    date: '2026-12-22',
    time: '19:30 WIB',
    openGate: '17:00 WIB',
    venue: 'Gelora Bung Karno',
    city: 'Jakarta',
    organizer: 'Otello Asia',
    basePrice: 650000,
    initialQuota: 100,
    image: require('../../assets/images/artists/dewa19.jpg'),
    artists: ['Dewa 19'],
    description:
      'Penampilan spesial Dewa 19 bersama formasi vokalis ikonik dan bintang tamu rock legendaris di panggung stadion utama Gelora Bung Karno.',
    featured: true,
    tiers: buildTiers(650000),
  },
  {
    id: '1',
    title: 'UNGU – Waktu yang Dinanti Final Chapter',
    shortTitle: 'UNGU Final Chapter',
    subtitle: 'Perjalanan 30 Tahun Karya Musik UNGU',
    genre: 'Pop',
    date: '2026-10-30',
    time: '19:30 WIB',
    openGate: '17:30 WIB',
    venue: 'ICE BSD',
    city: 'Tangerang',
    organizer: 'TipTip',
    basePrice: 550000,
    initialQuota: 100,
    image: require('../../assets/images/artists/ungu.jpg'),
    artists: ['UNGU'],
    description:
      'Malam penuh emosi merayakan perjalanan musik UNGU dengan aransemen khusus, visual sinematik, dan lagu-lagu yang menemani generasi.',
    featured: true,
    tiers: buildTiers(550000),
  },
  {
    id: '6',
    title: 'Noah – The Great Journey Live',
    shortTitle: 'Noah Great Journey',
    subtitle: 'Konser Eksklusif Aransemen Intim & Megah',
    genre: 'Rock',
    date: '2026-11-10',
    time: '20:00 WIB',
    openGate: '18:00 WIB',
    venue: 'Edutorium UMS',
    city: 'Solo',
    organizer: 'Aloka Live',
    basePrice: 500000,
    initialQuota: 100,
    image: require('../../assets/images/artists/noah.jpg'),
    artists: ['Noah'],
    description:
      'Sebuah perjalanan musikal dari era awal hingga karya terbaru Noah, dikemas dengan produksi suara dan tata panggung spektakuler di Solo.',
    featured: true,
    tiers: buildTiers(500000),
  },
  {
    id: '7',
    title: 'Raisa Live in Concert Jakarta',
    shortTitle: 'Raisa Live Jakarta',
    subtitle: 'An Evening of Soul, Jazz & Romance',
    genre: 'Jazz',
    date: '2026-12-12',
    time: '19:30 WIB',
    openGate: '17:30 WIB',
    venue: 'Tennis Indoor Senayan',
    city: 'Jakarta',
    organizer: 'JUNI Concert',
    basePrice: 600000,
    initialQuota: 100,
    image: require('../../assets/images/artists/raisa.jpg'),
    artists: ['Raisa'],
    description:
      'Konser tunggal Raisa dengan sentuhan jazz dan orkestra kamar yang hangat, menghadirkan pengalaman akustik yang dekat dan tak terlupakan.',
    featured: true,
    tiers: buildTiers(600000),
  },
];

export const ARTISTS: ArtistItem[] = [
  {
    id: 'dewa19',
    name: 'Dewa 19',
    genre: 'Rock',
    image: require('../../assets/images/artists/dewa19.jpg'),
    concertId: '5',
    tagline: 'All Stars Stadium Tour',
  },
  {
    id: 'raisa',
    name: 'Raisa',
    genre: 'Jazz',
    image: require('../../assets/images/artists/raisa.jpg'),
    concertId: '7',
    tagline: 'Live in Concert Jakarta',
  },
  {
    id: 'noah',
    name: 'Noah',
    genre: 'Rock',
    image: require('../../assets/images/artists/noah.jpg'),
    concertId: '6',
    tagline: 'The Great Journey',
  },
  {
    id: 'westlife',
    name: 'Westlife',
    genre: 'Pop',
    image: require('../../assets/images/artists/westlife.jpg'),
    concertId: '2',
    tagline: 'World Tour 2026',
  },
  {
    id: 'ungu',
    name: 'UNGU',
    genre: 'Pop',
    image: require('../../assets/images/artists/ungu.jpg'),
    concertId: '1',
    tagline: 'Final Chapter Live',
  },
  {
    id: 'isyana',
    name: 'Isyana',
    genre: 'Indie',
    image: require('../../assets/images/artists/isyana.jpg'),
    concertId: '101',
    tagline: 'Synchronize & WTF',
  },
];

export const PROMOS: PromoItem[] = [
  {
    id: 'early-bird',
    title: 'Early Bird Pass',
    badge: 'EKSKLUSIF',
    benefit: 'Diskon 30%',
    description: 'Potongan langsung 30% untuk semua kategori tiket tanpa perlu kode promo.',
    period: 'Berlaku untuk pembelian lebih awal',
  },
  {
    id: 'new-user',
    title: 'Pengguna Baru',
    badge: 'WELCOME',
    benefit: 'Bebas Biaya Admin',
    description: 'Biaya layanan platform 5% otomatis digratiskan saat checkout.',
    period: 'Aktif otomatis setelah diklaim',
  },
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  { id: 'QRIS', label: 'QRIS Instan', subtitle: 'Scan via e-wallet & mobile banking', tag: 'Tercepat' },
  { id: 'BCA', label: 'BCA Virtual Account', subtitle: 'Verifikasi otomatis dalam hitungan detik' },
  { id: 'Mandiri', label: 'Mandiri Virtual Account', subtitle: 'Livin’ by Mandiri & ATM' },
  { id: 'GoPay', label: 'GoPay', subtitle: 'Bayar langsung dari saldo GoPay' },
  { id: 'Visa', label: 'Kartu Kredit / Debit Visa', subtitle: 'Cicilan 0% & proteksi 3DS' },
];
