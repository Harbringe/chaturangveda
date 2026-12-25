-- Created automatically on first use by src/lib/login-attempts.ts.
CREATE TABLE IF NOT EXISTS login_attempts (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  ip_hash     CHAR(64) NOT NULL,
  created_at  DATETIME NOT NULL,
  INDEX idx_ip_created (ip_hash, created_at)
);
