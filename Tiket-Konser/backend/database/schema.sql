CREATE DATABASE IF NOT EXISTS konser_ukk CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE konser_ukk;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(30) DEFAULT NULL,
  role ENUM('user','admin','super_admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS ticket_categories (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  description TEXT DEFAULT NULL,
  quota INT NOT NULL DEFAULT 0,
  price_adjustment DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS artists (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  genre VARCHAR(100) DEFAULT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS promos (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  code VARCHAR(50) NOT NULL UNIQUE,
  title VARCHAR(150) NOT NULL,
  description TEXT DEFAULT NULL,
  discount_percent INT NOT NULL DEFAULT 0,
  expires_at DATE DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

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
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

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
  INDEX idx_tickets_buyer_email (buyer_email),
  CONSTRAINT fk_tickets_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sales_settings (
  id INT PRIMARY KEY DEFAULT 1,
  is_sales_open TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_events_category ON events(category);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_event_id ON orders(event_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_promos_code ON promos(code);
CREATE INDEX idx_users_email ON users(email);

INSERT INTO events (title, description, event_date, venue_name, address_detail, city, province, postal_code, location, price, quota, category, organizer, image_url, status) VALUES
('Synchronize Festival 2026', 'Festival musik multi-genre terbesar di Indonesia yang menghadirkan ratusan musisi lintas generasi di 6 panggung ikonik.', '2026-10-03', 'Gambir Expo Kemayoran', 'Jl. Benyamin Sueb Arena PRJ Kemayoran, Pademangan Timur', 'Jakarta Pusat', 'DKI Jakarta', '10620', 'Gambir Expo Kemayoran, Jakarta Pusat', 450000.00, 120, 'Indie', 'Demajors x Dyandra', '/uploads/seed/synchronize-fest.jpg', 'available'),
('We The Fest (WTF) 2026', 'Festival musim panas paling bergengsi di Asia Tenggara dengan kurasi musisi pop internasional dan talenta terbaik tanah air.', '2026-08-21', 'GBK Sports Complex', 'Jl. Pintu Satu Senayan, Gelora, Tanah Abang', 'Jakarta Pusat', 'DKI Jakarta', '10270', 'GBK Sports Complex, Jakarta Pusat', 750000.00, 120, 'Pop', 'Ismaya Live', '/uploads/seed/wethefest.jpg', 'available'),
('Pestapora 2026', 'Tiga hari penuh euforia bersama puluhan penampil indie, pop, hingga band legendaris Indonesia.', '2026-09-18', 'JIExpo Kemayoran', 'Jl. H. Benyamin Sueb, Kemayoran, dekat Pintu 6A JIExpo', 'Jakarta Pusat', 'DKI Jakarta', '10620', 'JIExpo Kemayoran, Jakarta Pusat', 550000.00, 120, 'Indie', 'Boss Creator', '/uploads/seed/pestapora.jpg', 'available'),
('Djakarta Warehouse Project (DWP) 2026', 'Pengalaman musik elektronik kelas dunia dengan tata cahaya megah dan jajaran DJ papan atas global.', '2026-12-11', 'JIExpo Kemayoran Hall D2', 'Jl. Benyamin Sueb Kav. B1, Arena JIExpo Kemayoran', 'Jakarta Pusat', 'DKI Jakarta', '10620', 'JIExpo Kemayoran Hall D2, Jakarta Pusat', 950000.00, 100, 'EDM', 'Ismaya Live', '/uploads/seed/dwp-fest.jpg', 'available'),
('Westlife World Tour 2026', 'Bernostalgia bersama Westlife membawakan deretan lagu klasik sepanjang masa dalam aransemen orkestra stadion.', '2026-09-15', 'Stadion Utama Gelora Bung Karno', 'Jl. Pintu Satu Senayan No. 1, Gelora, Tanah Abang', 'Jakarta Pusat', 'DKI Jakarta', '10270', 'Stadion Utama Gelora Bung Karno, Jakarta Pusat', 750000.00, 100, 'Pop', 'PK Entertainment', '/uploads/seed/westlife.jpg', 'available'),
('Dewa 19 All Stars Stadium Tour', 'Penampilan spesial Dewa 19 bersama formasi vokalis ikonik dan bintang tamu rock legendaris.', '2026-12-22', 'Stadion Utama Gelora Bung Karno', 'Jl. Pintu Satu Senayan, Pintu Merah GBK', 'Jakarta Pusat', 'DKI Jakarta', '10270', 'Stadion Utama Gelora Bung Karno, Jakarta Pusat', 650000.00, 100, 'Rock', 'Otello Asia', '/uploads/seed/dewa19.jpg', 'available'),
('UNGU – Waktu yang Dinanti Final Chapter', 'Malam penuh emosi merayakan perjalanan 30 tahun karya musik UNGU dengan visual sinematik.', '2026-10-30', 'ICE BSD Hall 5-6', 'Jl. BSD Grand Boulevard Raya No. 1, Pagedangan', 'Kabupaten Tangerang', 'Banten', '15339', 'ICE BSD Hall 5-6, Kabupaten Tangerang', 550000.00, 100, 'Pop', 'TipTip', '/uploads/seed/ungu.jpg', 'available'),
('Noah – The Great Journey Live', 'Perjalanan musikal dari era awal hingga karya terbaru Noah dengan tata panggung spektakuler.', '2026-11-10', 'Edutorium UMS', 'Jl. Adi Sucipto No. 33, Karangasem, Laweyan', 'Surakarta', 'Jawa Tengah', '57145', 'Edutorium UMS, Surakarta', 500000.00, 100, 'Rock', 'Aloka Live', '/uploads/seed/noah.jpg', 'available'),
('Raisa Live in Concert Jakarta', 'Konser tunggal Raisa dengan sentuhan jazz dan orkestra kamar yang hangat dan intim.', '2026-12-12', 'Tennis Indoor Senayan', 'Jl. Pintu Satu Senayan, Kompleks GBK Pintu 7', 'Jakarta Pusat', 'DKI Jakarta', '10270', 'Tennis Indoor Senayan, Jakarta Pusat', 600000.00, 100, 'Jazz', 'JUNI Concert', '/uploads/seed/raisa.jpg', 'available');

INSERT INTO ticket_categories (name, description, quota, price_adjustment) VALUES
('VIP', 'Area depan panggung dengan fasilitas premium dan akses jalur prioritas.', 120, 250000.00),
('Festival', 'Area berdiri strategis di tengah arena dengan visual panggung penuh.', 500, 100000.00),
('Regular', 'Area tribun nyaman dengan tempat duduk bernomor.', 300, 0.00);

INSERT INTO artists (name, genre, status) VALUES
('Raisa', 'Jazz', 'active'),
('UNGU', 'Pop', 'active'),
('Westlife', 'Pop', 'active'),
('Noah', 'Rock', 'active'),
('Dewa 19', 'Rock', 'active'),
('Isyana Sarasvati', 'Indie', 'active');

INSERT INTO promos (code, title, description, discount_percent, expires_at, is_active) VALUES
('EARLYBIRD30', 'Early Bird Pass', 'Diskon 30% untuk pemesanan awal.', 30, '2026-12-31', 1),
('NEWUSER2026', 'Pengguna Baru', 'Bebas biaya layanan platform.', 0, NULL, 1);

INSERT INTO sales_settings (id, is_sales_open) VALUES (1, 1)
  ON DUPLICATE KEY UPDATE is_sales_open = VALUES(is_sales_open);
