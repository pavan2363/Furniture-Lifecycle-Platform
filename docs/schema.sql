-- ============================================================================
-- REHOME PROJECT - PRODUCTION-READY MYSQL RELATIONAL DATABASE SCHEMA (DDL)
-- Database Architecture: MySQL 8.0+ / MariaDB
-- Features: AUTO_INCREMENT / UUID PKs, Foreign Keys, Indexes, Unique Constraints,
--           Timestamps, Email Audit Logs, Hashed OTPs, and Soft Delete Support
-- ============================================================================

CREATE DATABASE IF NOT EXISTS rehome_db;
USE rehome_db;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. USERS TABLE
DROP TABLE IF EXISTS users;
CREATE TABLE users (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(120) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('CUSTOMER', 'NGO', 'RECYCLER', 'DISPOSAL_PARTNER', 'ADMIN') NOT NULL DEFAULT 'CUSTOMER',
  phone VARCHAR(30) NULL,
  street VARCHAR(255) NULL,
  city VARCHAR(100) NULL,
  state VARCHAR(100) NULL,
  zip_code VARCHAR(20) NULL,
  country VARCHAR(50) DEFAULT 'India',
  avatar_url VARCHAR(500) DEFAULT 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=250&q=80',
  is_verified TINYINT(1) DEFAULT 0,
  is_suspended TINYINT(1) DEFAULT 0,
  verification_token VARCHAR(255) NULL,
  verification_token_expires DATETIME NULL,
  reset_password_token VARCHAR(255) NULL,
  reset_password_expires DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  INDEX idx_users_email (email),
  INDEX idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. PARTNERS TABLE
DROP TABLE IF EXISTS partners;
CREATE TABLE partners (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) UNIQUE NOT NULL,
  partner_type ENUM('NGO', 'RECYCLER', 'DISPOSAL_PARTNER') NOT NULL,
  organization_name VARCHAR(150) NOT NULL,
  registration_number VARCHAR(100) NOT NULL,
  tax_exemption_no VARCHAR(100) NULL,
  verification_status ENUM('PENDING', 'VERIFIED', 'REJECTED') DEFAULT 'PENDING',
  verification_notes TEXT NULL,
  service_radius_km INT DEFAULT 25,
  accepted_categories TEXT NULL,
  documents_json JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_partners_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_partners_status (verification_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. FURNITURE TABLE
DROP TABLE IF EXISTS furniture;
CREATE TABLE furniture (
  id VARCHAR(36) PRIMARY KEY,
  owner_id VARCHAR(36) NOT NULL,
  title VARCHAR(120) NOT NULL,
  category ENUM('Chairs & Seating', 'Tables & Desks', 'Sofas & Couches', 'Beds & Mattresses', 'Storage & Cabinets', 'Outdoor', 'Decor & Others') NOT NULL,
  description TEXT NOT NULL,
  condition_state ENUM('LIKE_NEW', 'GOOD', 'FAIR', 'DAMAGED_FOR_PARTS') NOT NULL,
  age_years INT DEFAULT 1,
  action_type ENUM('SELL', 'DONATE', 'RECYCLE', 'DISPOSE') NOT NULL,
  price DECIMAL(10, 2) NULL,
  status ENUM('AVAILABLE', 'RESERVED', 'COMPLETED', 'CANCELLED') DEFAULT 'AVAILABLE',
  material_type VARCHAR(50) DEFAULT 'mixed',
  requires_special_handling TINYINT(1) DEFAULT 0,
  hazard_category VARCHAR(100) NULL,
  latitude DECIMAL(10, 6) DEFAULT 12.9716,
  longitude DECIMAL(10, 6) DEFAULT 77.5946,
  address VARCHAR(255) NOT NULL,
  images_json JSON NOT NULL,
  est_weight_kg INT DEFAULT 15,
  co2_saved_estimate INT DEFAULT 30,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  CONSTRAINT fk_furniture_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_furniture_action_status (action_type, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. PURCHASE_REQUESTS TABLE
DROP TABLE IF EXISTS purchase_requests;
CREATE TABLE purchase_requests (
  id VARCHAR(36) PRIMARY KEY,
  furniture_id VARCHAR(36) NOT NULL,
  requester_id VARCHAR(36) NOT NULL,
  offered_price DECIMAL(10, 2) NULL,
  message TEXT NULL,
  status ENUM('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED') DEFAULT 'PENDING',
  payment_status ENUM('NOT_REQUIRED', 'ESCROW_HOLD', 'PAID_ON_PICKUP', 'RELEASED_TO_SELLER', 'REFUNDED') DEFAULT 'NOT_REQUIRED',
  payment_details_json JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  CONSTRAINT fk_pr_furniture FOREIGN KEY (furniture_id) REFERENCES furniture(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pr_requester FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. PICKUP_SCHEDULES TABLE
DROP TABLE IF EXISTS pickup_schedules;
CREATE TABLE pickup_schedules (
  id VARCHAR(36) PRIMARY KEY,
  furniture_id VARCHAR(36) NOT NULL,
  requester_id VARCHAR(36) NOT NULL,
  partner_id VARCHAR(36) NULL,
  pickup_date DATE NOT NULL,
  time_slot ENUM('MORNING_9_12', 'AFTERNOON_12_3', 'EVENING_3_6') NOT NULL,
  status ENUM('SCHEDULED', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED') DEFAULT 'SCHEDULED',
  manifest_url VARCHAR(500) NULL,
  tax_receipt_url VARCHAR(500) NULL,
  notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ps_furniture FOREIGN KEY (furniture_id) REFERENCES furniture(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ps_requester FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ps_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. NOTIFICATIONS TABLE
DROP TABLE IF EXISTS notifications;
CREATE TABLE notifications (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) DEFAULT 'SYSTEM',
  is_read TINYINT(1) DEFAULT 0,
  link VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. REVIEWS TABLE
DROP TABLE IF EXISTS reviews;
CREATE TABLE reviews (
  id VARCHAR(36) PRIMARY KEY,
  target_user_id VARCHAR(36) NOT NULL,
  reviewer_id VARCHAR(36) NOT NULL,
  furniture_id VARCHAR(36) NULL,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_rev_target FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_rev_reviewer FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_rev_furniture FOREIGN KEY (furniture_id) REFERENCES furniture(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. CONVERSATIONS TABLE
DROP TABLE IF EXISTS conversations;
CREATE TABLE conversations (
  id VARCHAR(36) PRIMARY KEY,
  furniture_id VARCHAR(36) NULL,
  last_message TEXT NULL,
  last_message_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_conv_furniture FOREIGN KEY (furniture_id) REFERENCES furniture(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. CONVERSATION_PARTICIPANTS TABLE
DROP TABLE IF EXISTS conversation_participants;
CREATE TABLE conversation_participants (
  conversation_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  PRIMARY KEY (conversation_id, user_id),
  CONSTRAINT fk_cp_conversation FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_cp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. MESSAGES TABLE
DROP TABLE IF EXISTS messages;
CREATE TABLE messages (
  id VARCHAR(36) PRIMARY KEY,
  conversation_id VARCHAR(36) NOT NULL,
  sender_id VARCHAR(36) NOT NULL,
  text TEXT NOT NULL,
  is_read TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_msg_conversation FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_msg_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. EMAIL_VERIFICATIONS TABLE
DROP TABLE IF EXISTS email_verifications;
CREATE TABLE email_verifications (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  attempts INT DEFAULT 0,
  is_used TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ev_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. PASSWORD_RESET_TOKENS TABLE
DROP TABLE IF EXISTS password_reset_tokens;
CREATE TABLE password_reset_tokens (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  token_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  is_used TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_prt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. EMAIL_LOGS TABLE
DROP TABLE IF EXISTS email_logs;
CREATE TABLE email_logs (
  id VARCHAR(36) PRIMARY KEY,
  recipient VARCHAR(255) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  template VARCHAR(100) NOT NULL,
  status ENUM('SENT', 'FAILED') NOT NULL DEFAULT 'SENT',
  provider VARCHAR(50) DEFAULT 'SMTP',
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  error_message TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
