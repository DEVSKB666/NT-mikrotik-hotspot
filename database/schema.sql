CREATE TABLE IF NOT EXISTS admins (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('owner','admin','viewer') NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY admins_email_unique (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS router_settings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL DEFAULT 'Main Router',
  host VARCHAR(255) NOT NULL,
  port SMALLINT UNSIGNED NOT NULL DEFAULT 8728,
  use_tls BOOLEAN NOT NULL DEFAULT FALSE,
  username VARCHAR(120) NOT NULL,
  encrypted_password TEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_seen_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vouchers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(80) NOT NULL,
  password VARCHAR(80) NOT NULL,
  profile VARCHAR(120) NOT NULL,
  time_limit VARCHAR(40) NULL,
  data_limit BIGINT UNSIGNED NULL,
  status ENUM('available','active','expired','disabled') NOT NULL DEFAULT 'available',
  used_by_mac VARCHAR(32) NULL,
  used_at DATETIME NULL,
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY vouchers_code_unique (code),
  KEY vouchers_status_index (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS wifi_settings (
  id TINYINT UNSIGNED NOT NULL DEFAULT 1,
  brand_name VARCHAR(120) NOT NULL DEFAULT 'N&T Free WiFi',
  registration_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  free_profile VARCHAR(120) NOT NULL DEFAULT 'free-wifi',
  free_limit_uptime VARCHAR(40) NOT NULL DEFAULT '2h',
  free_rate_limit VARCHAR(80) NOT NULL DEFAULT '5M/5M',
  free_session_timeout VARCHAR(40) NOT NULL DEFAULT '1h',
  free_shared_users SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  free_data_limit BIGINT UNSIGNED NULL,
  support_text VARCHAR(190) NOT NULL DEFAULT 'ติดต่อผู้ดูแลระบบ',
  terms_url VARCHAR(500) NULL,
  privacy_url VARCHAR(500) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT wifi_settings_singleton CHECK (id = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO wifi_settings (id) VALUES (1);

CREATE TABLE IF NOT EXISTS members (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  mac_address VARCHAR(32) NOT NULL,
  username VARCHAR(120) NOT NULL,
  profile VARCHAR(120) NOT NULL,
  status ENUM('active','disabled','expired') NOT NULL DEFAULT 'active',
  registered_ip VARCHAR(64) NULL,
  last_seen_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY members_mac_unique (mac_address),
  UNIQUE KEY members_username_unique (username),
  KEY members_phone_index (phone),
  KEY members_status_index (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id BIGINT UNSIGNED NULL,
  action VARCHAR(120) NOT NULL,
  resource VARCHAR(120) NOT NULL,
  detail JSON NULL,
  ip_address VARCHAR(64) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY audit_logs_created_index (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
