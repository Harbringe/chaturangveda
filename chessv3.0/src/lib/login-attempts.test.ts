import { beforeEach, expect, it, vi } from 'vitest';

const query = vi.hoisted(() => vi.fn());
vi.mock('./db', () => ({ getDb: () => ({ query }) }));
beforeEach(() => { vi.resetModules(); query.mockReset(); });

it('records failures without the raw address and counts recent ones', async () => {
  query.mockResolvedValue([[{ failures: '3' }]]);
  const { countRecentFailures, recordFailure } = await import('./login-attempts');
  await recordFailure('203.0.113.7');
  expect(await countRecentFailures('203.0.113.7')).toBe(3);
  const sql = query.mock.calls.map((c) => c[0]).join('\n');
  expect(sql.match(/CREATE TABLE/g)).toHaveLength(1);
  expect(sql).toMatch(/INSERT INTO login_attempts/);
  expect(JSON.stringify(query.mock.calls)).not.toContain('203.0.113.7');
});
