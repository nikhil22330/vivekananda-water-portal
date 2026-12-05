-- Swami Vivekanand Pani Vapar Sanstha (Vihamandwa / Hiradpuri)
-- Production MySQL 8.0+ Schema (UTF8MB4 for Marathi Devanagari Unicode)

CREATE DATABASE IF NOT EXISTS svpvs_water_portal
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE svpvs_water_portal;

-- 1. Admins Table
CREATE TABLE IF NOT EXISTS admins (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) NOT NULL UNIQUE,
  email VARCHAR(191) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'staff') NOT NULL DEFAULT 'staff',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Applications Table (Aadhaar & DOB encrypted at rest with AES-256-GCM)
CREATE TABLE IF NOT EXISTS applications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  application_number VARCHAR(40) NOT NULL UNIQUE,
  salutation ENUM('श्री.', 'सौ.', 'श्रीमती') NOT NULL DEFAULT 'श्री.',
  applicant_name VARCHAR(120) NOT NULL,
  village_address VARCHAR(200) NOT NULL,
  mobile VARCHAR(15) NOT NULL,
  member_number VARCHAR(40) NOT NULL DEFAULT '',
  distribution_number VARCHAR(40) NOT NULL,
  outlet_number VARCHAR(40) NOT NULL DEFAULT '',
  dob_encrypted VARBINARY(512) NOT NULL,
  aadhaar_encrypted VARBINARY(512) NOT NULL,
  aadhaar_masked VARCHAR(20) NOT NULL,
  application_date DATE NOT NULL,
  fixed_printed_date VARCHAR(20) NOT NULL DEFAULT '25/02/2020',
  season ENUM('खरीप', 'रब्बी', 'उन्हाळी') NOT NULL DEFAULT 'खरीप',
  season_year VARCHAR(30) NOT NULL DEFAULT '२०२५ / २०२६',
  member_status ENUM('असून', 'नसून') NOT NULL DEFAULT 'असून',
  total_demand_area VARCHAR(80) NOT NULL DEFAULT '',
  gat_numbers_summary VARCHAR(250) NOT NULL DEFAULT '',
  applicant_remarks TEXT NULL,
  office_remarks TEXT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  consent_accepted TINYINT(1) NOT NULL DEFAULT 1,
  reviewed_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_app_mobile (mobile),
  INDEX idx_app_status (status),
  INDEX idx_app_season (season),
  INDEX idx_app_date (application_date),
  CONSTRAINT fk_app_reviewer FOREIGN KEY (reviewed_by) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Application Land Records Table (Exact 12-column agriculture structure)
CREATE TABLE IF NOT EXISTS application_land_records (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  application_id BIGINT UNSIGNED NOT NULL,
  serial_no TINYINT UNSIGNED NOT NULL,
  water_source VARCHAR(120) NOT NULL DEFAULT '',
  gate_number VARCHAR(40) NOT NULL DEFAULT '',
  survey_gat_number VARCHAR(80) NOT NULL DEFAULT '',
  total_area_hectare VARCHAR(20) NOT NULL DEFAULT '',
  total_area_are VARCHAR(20) NOT NULL DEFAULT '',
  possession_area_hectare VARCHAR(20) NOT NULL DEFAULT '',
  possession_area_are VARCHAR(20) NOT NULL DEFAULT '',
  crop_name VARCHAR(80) NOT NULL DEFAULT '',
  demand_area_hectare VARCHAR(20) NOT NULL DEFAULT '',
  demand_area_are VARCHAR(20) NOT NULL DEFAULT '',
  remarks VARCHAR(160) NOT NULL DEFAULT '',
  INDEX idx_land_app (application_id),
  CONSTRAINT fk_land_application FOREIGN KEY (application_id)
    REFERENCES applications(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Application Receipts Table (Automatically mapped)
CREATE TABLE IF NOT EXISTS application_receipts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  application_id BIGINT UNSIGNED NOT NULL UNIQUE,
  application_number VARCHAR(40) NOT NULL UNIQUE,
  applicant_name VARCHAR(140) NOT NULL,
  distribution_number VARCHAR(40) NOT NULL,
  application_date DATE NOT NULL,
  season ENUM('खरीप', 'रब्बी', 'उन्हाळी') NOT NULL,
  season_year VARCHAR(30) NOT NULL,
  demand_area VARCHAR(80) NOT NULL DEFAULT '',
  gat_numbers VARCHAR(250) NOT NULL DEFAULT '',
  remarks TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_receipt_application FOREIGN KEY (application_id)
    REFERENCES applications(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Institution Settings Table
CREATE TABLE IF NOT EXISTS institution_settings (
  id TINYINT UNSIGNED PRIMARY KEY DEFAULT 1,
  fixed_printed_date VARCHAR(20) NOT NULL DEFAULT '25/02/2020',
  season_year VARCHAR(30) NOT NULL DEFAULT '२०२५ / २०२६',
  default_season ENUM('खरीप', 'रब्बी', 'उन्हाळी') NOT NULL DEFAULT 'खरीप',
  distribution_number VARCHAR(40) NOT NULL DEFAULT '11',
  registration_line VARCHAR(160) NOT NULL DEFAULT 'र. नं. जा. पा. वी / नानऊ / पावासं / 01 सन 20-20',
  whatsapp_number VARCHAR(15) NOT NULL DEFAULT '7588529180',
  application_prefix VARCHAR(12) NOT NULL DEFAULT 'SVPVS',
  retention_days INT UNSIGNED NOT NULL DEFAULT 365,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO institution_settings (id) VALUES (1);

-- 6. Rotation Schedule Table (Asia/Kolkata)
CREATE TABLE IF NOT EXISTS rotation_settings (
  id TINYINT UNSIGNED PRIMARY KEY DEFAULT 1,
  start_date DATE NULL,
  start_time TIME NULL,
  end_date DATE NULL,
  end_time TIME NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO rotation_settings (id) VALUES (1);

-- 7. Institution Videos Table
CREATE TABLE IF NOT EXISTS institution_videos (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(140) NOT NULL,
  description TEXT NOT NULL,
  video_url VARCHAR(255) NOT NULL,
  thumbnail_url VARCHAR(255) NOT NULL DEFAULT '',
  display_order INT UNSIGNED NOT NULL DEFAULT 1,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. WhatsApp Cloud API Delivery Logs
CREATE TABLE IF NOT EXISTS whatsapp_deliveries (
  id VARCHAR(64) PRIMARY KEY,
  application_number VARCHAR(40) NOT NULL,
  applicant_name VARCHAR(140) NOT NULL,
  recipient_number VARCHAR(20) NOT NULL,
  message_id VARCHAR(160) NOT NULL DEFAULT '',
  status ENUM('accepted', 'sent', 'delivered', 'read', 'failed') NOT NULL DEFAULT 'accepted',
  error_message VARCHAR(300) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_wa_msg_id (message_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
