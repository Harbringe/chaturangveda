import { RowDataPacket } from 'mysql2/promise';
import { hashIp } from './client-ip';
import { getDb } from './db';

/** Failed admin logins, stored so the limit survives the app going to sleep. */
// Keep in step with migrations/004_login_attempts.sql.
const CREATE_TABLE = `
CREATE TABLE IF NOT EXISTS login_attempts (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  ip_hash     CHAR(64) NOT NULL,
  created_at  DATETIME NOT NULL,
  INDEX idx_ip_created (ip_hash, created_at)
)`;

let tableReady: Promise<unknown> | null = null;

async function ready() {
  const db = getDb();
  tableReady ??= db.query(CREATE_TABLE).catch((err) => {
    tableReady = null;
    throw err;
  });
  await tableReady;
  return db;
}

export async function recordFailure(ip: string): Promise<void> {
  const db = await ready();
  await db.query('INSERT INTO login_attempts (ip_hash, created_at) VALUES (?, UTC_TIMESTAMP())', [hashIp(ip)]);
}

/** Failed logins from this address in the last 15 minutes. */
export async function countRecentFailures(ip: string): Promise<number> {
  const db = await ready();
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS failures FROM login_attempts
     WHERE ip_hash = ? AND created_at > UTC_TIMESTAMP() - INTERVAL 15 MINUTE`,
    [hashIp(ip)]
  );
  return Number(rows[0]?.failures ?? 0);
}
