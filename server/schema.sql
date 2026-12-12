CREATE DATABASE IF NOT EXISTS `bharati_advance`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE `bharati_advance`;

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(190) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  organisation VARCHAR(190) NOT NULL DEFAULT '',
  interest VARCHAR(120) NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  is_spam TINYINT(1) NOT NULL DEFAULT 0,
  spam_score INT NOT NULL DEFAULT 0,
  spam_reasons VARCHAR(500) NOT NULL DEFAULT '',
  spam_checked TINYINT(1) NOT NULL DEFAULT 0,
  INDEX idx_contact_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
