import { beforeEach, describe, expect, it, vi } from 'vitest';

const query = vi.hoisted(() => vi.fn());
vi.mock('./db', () => ({ getDb: () => ({ query }) }));

const entry = { type: 'trial' as const, name: 'Asha', email: 'a@example.com', phone: '+91987', details: 'Child: Ravi', ip: '203.0.113.7' };
const sqlOf = (i: number) => String(query.mock.calls[i][0]);
const load = () => import('./submissions');

beforeEach(() => { vi.resetModules(); query.mockReset(); });

describe('submissions store', () => {
  it('creates the table once, then inserts with bound values', async () => {
    query.mockResolvedValue([{ insertId: 7 }]);
    const { saveSubmission } = await load();
    expect(await saveSubmission(entry)).toBe(7);
    await saveSubmission(entry);
    expect(sqlOf(0)).toMatch(/CREATE TABLE IF NOT EXISTS form_submissions/);
    expect(query.mock.calls.filter((c) => /CREATE TABLE/.test(c[0]))).toHaveLength(1);
    expect(sqlOf(1)).toMatch(/INSERT INTO form_submissions/);
    expect(sqlOf(1)).not.toContain('Asha');
    expect(query.mock.calls[1][1]).toContain('Asha');
  });

  it('never stores the raw IP address', async () => {
    query.mockResolvedValue([{ insertId: 1 }]);
    const { saveSubmission } = await load();
    await saveSubmission(entry);
    expect(JSON.stringify(query.mock.calls)).not.toContain('203.0.113.7');
  });

  it('retries creating the table after a failure', async () => {
    query.mockRejectedValueOnce(new Error('db down')).mockResolvedValue([{ insertId: 3 }]);
    const { saveSubmission } = await load();
    await expect(saveSubmission(entry)).rejects.toThrow('db down');
    expect(await saveSubmission(entry)).toBe(3);
  });

  it('counts recent submissions as numbers', async () => {
    query.mockResolvedValueOnce([{}]).mockResolvedValueOnce([[{ byIp: '2', byEmail: null }]]);
    const { countRecentSubmissions } = await load();
    expect(await countRecentSubmissions('203.0.113.7', 'a@example.com')).toEqual({ byIp: 2, byEmail: 0 });
  });

  it('lists newest first', async () => {
    query.mockResolvedValueOnce([{}]).mockResolvedValueOnce([[
      { id: 1, type: 'coach', name: 'S', email: 'e', phone: 'p', details: 'd', emailed: 1, created_at: '2026-12-25 09:00:00' },
    ]]);
    const { listSubmissions } = await load();
    expect(await listSubmissions()).toEqual([
      { id: 1, type: 'coach', name: 'S', email: 'e', phone: 'p', details: 'd', emailed: true, createdAt: '2026-12-25 09:00:00' },
    ]);
    expect(sqlOf(1)).toMatch(/ORDER BY id DESC/);
  });
});
