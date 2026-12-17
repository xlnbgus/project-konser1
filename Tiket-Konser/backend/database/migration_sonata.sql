-- Skrip Migrasi Database konser_ukk untuk Sonata v2
-- Jalankan pada MySQL jika tabel lama sudah terlanjur dibuat:

USE konser_ukk;

-- 1. Tambah dukungan role super_admin pada tabel users
ALTER TABLE users
  MODIFY COLUMN role ENUM('user','admin','super_admin') NOT NULL DEFAULT 'user';

-- 2. Tambah kolom alamat lengkap terstruktur, upload gambar, dan kuota pada tabel events
ALTER TABLE events
  ADD COLUMN IF NOT EXISTS venue_name VARCHAR(200) NOT NULL DEFAULT '' AFTER event_date,
  ADD COLUMN IF NOT EXISTS address_detail VARCHAR(255) NOT NULL DEFAULT '' AFTER venue_name,
  ADD COLUMN IF NOT EXISTS city VARCHAR(100) NOT NULL DEFAULT '' AFTER address_detail,
  ADD COLUMN IF NOT EXISTS province VARCHAR(100) NOT NULL DEFAULT '' AFTER city,
  ADD COLUMN IF NOT EXISTS postal_code VARCHAR(20) NOT NULL DEFAULT '' AFTER province,
  ADD COLUMN IF NOT EXISTS image_url VARCHAR(500) DEFAULT NULL AFTER organizer,
  ADD COLUMN IF NOT EXISTS quota INT NOT NULL DEFAULT 100 AFTER price;

-- 3. Tambah metadata pemesan & kode booking pada tabel orders
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS order_code VARCHAR(60) DEFAULT NULL AFTER id,
  ADD COLUMN IF NOT EXISTS ticket_code VARCHAR(60) DEFAULT NULL AFTER order_code,
  ADD COLUMN IF NOT EXISTS tier_name VARCHAR(80) NOT NULL DEFAULT 'Festival' AFTER event_id,
  ADD COLUMN IF NOT EXISTS buyer_name VARCHAR(150) DEFAULT NULL AFTER user_id,
  ADD COLUMN IF NOT EXISTS buyer_email VARCHAR(150) DEFAULT NULL AFTER buyer_name,
  ADD COLUMN IF NOT EXISTS buyer_phone VARCHAR(30) DEFAULT NULL AFTER buyer_email,
  ADD COLUMN IF NOT EXISTS email_sent TINYINT(1) NOT NULL DEFAULT 0 AFTER status;

-- 4. Tabel tickets untuk halaman "Tiket Saya" (Web & Mobile)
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
