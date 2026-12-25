import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { hashIp } from './client-ip';
import { getDb } from './db';

/**
 * Copies of form submissions, shown at /admin/submissions.
 * Kept in their own table: site_content is readable through the public
 * /api/content/[key] route, and these rows hold families' contact details.
 */
// Keep in step with migrations/003_form_submissions.sql.
const CREATE_TABLE = `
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
) CHARACTER SET utf8mb4`;

export type SubmissionType = 'trial' | 'coach';

export interface NewSubmission {
  type: SubmissionType;
  name: string;
  email: string;
  phone: string;
  details: string;
  ip: string;
}

export interface Submission extends Omit<NewSubmission, 'ip'> {
  id: number;
  emailed: boolean;
  /** UTC, as "YYYY-MM-DD HH:MM:SS". */
  createdAt: string;
}

let tableReady: Promise<unknown> | null = null;

async function ready() {
  const db = getDb();
  tableReady ??= db.query(CREATE_TABLE).catch((err) => {
    tableReady = null; // try again on the next submission
    throw err;
  });
  await tableReady;
  return db;
}

export async function saveSubmission(s: NewSubmission): Promise<number> {
  const db = await ready();
  const [result] = await db.query<ResultSetHeader>(
    `INSERT INTO form_submissions (type, name, email, phone, details, ip_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
    [s.type, s.name, s.email, s.phone, s.details, hashIp(s.ip)]
  );
  return result.insertId;
}

export async function markEmailed(id: number): Promise<void> {
  const db = await ready();
  await db.query('UPDATE form_submissions SET emailed = 1 WHERE id = ?', [id]);
}

/** How many submissions this visitor and this email address made in the last hour. */
export async function countRecentSubmissions(ip: string, email: string) {
  const db = await ready();
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT SUM(ip_hash = ?) AS byIp, SUM(email = ?) AS byEmail
     FROM form_submissions WHERE created_at > UTC_TIMESTAMP() - INTERVAL 1 HOUR`,
    [hashIp(ip), email]
  );
  return { byIp: Number(rows[0]?.byIp ?? 0), byEmail: Number(rows[0]?.byEmail ?? 0) };
}

export async function listSubmissions(limit = 200): Promise<Submission[]> {
  const db = await ready();
  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT id, type, name, email, phone, details, emailed, created_at
     FROM form_submissions ORDER BY id DESC LIMIT ?`,
    [limit]
  );
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    name: r.name,
    email: r.email,
    phone: r.phone,
    details: r.details,
    emailed: Boolean(r.emailed),
    createdAt: String(r.created_at),
  }));
}
