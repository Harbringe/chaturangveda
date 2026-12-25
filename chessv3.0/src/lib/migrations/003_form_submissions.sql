-- Created automatically on first use by src/lib/submissions.ts.
CREATE TABLE IF NOT EXISTS form_submissions (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  type        VARCHAR(20) NOT NULL,
  name        VARCHAR(255) NOT NULL,
  email       VARCHAR(255) NOT NULL,
  phone       VARCHAR(50) NOT NULL,
  details     TEXT NOT NULL,
  ip_hash     CHAR(64) NOT NULL,
  emailed     TINYINT(1) NOT NULL DEFAULT 0,
  created_at  DATETIME NOT NULL,
  INDEX idx_created_at (created_at)
) CHARACTER SET utf8mb4;
