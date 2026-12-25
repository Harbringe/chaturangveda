import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const attempts = vi.hoisted(() => ({ countRecentFailures: vi.fn(), recordFailure: vi.fn() }));
const session = vi.hoisted(() => ({ createAdminSession: vi.fn() }));
vi.mock('@/lib/login-attempts', () => attempts);
vi.mock('@/lib/session', () => session);

const login = async (password: unknown) => {
  const { POST } = await import('./route');
  return POST(new NextRequest('http://localhost/api/admin/login', {
    method: 'POST', headers: { 'x-forwarded-for': '203.0.113.7' }, body: JSON.stringify({ password }),
  }));
};

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('ADMIN_PASSWORD', 'correct-horse');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  attempts.countRecentFailures.mockReset().mockResolvedValue(0);
  attempts.recordFailure.mockReset().mockResolvedValue(undefined);
  session.createAdminSession.mockReset();
});

describe('admin login', () => {
  it('signs in with the right password without recording a failure', async () => {
    expect((await login('correct-horse')).status).toBe(200);
    expect(session.createAdminSession).toHaveBeenCalledOnce();
    expect(attempts.recordFailure).not.toHaveBeenCalled();
  });

  it.each(['wrong', undefined, 5])('refuses and records password %j', async (password) => {
    expect((await login(password)).status).toBe(401);
    expect(attempts.recordFailure).toHaveBeenCalledWith('203.0.113.7');
    expect(session.createAdminSession).not.toHaveBeenCalled();
  });

  it('stays blocked after a restart, even with the right password', async () => {
    attempts.countRecentFailures.mockResolvedValue(5);
    expect((await login('correct-horse')).status).toBe(429);
    expect(session.createAdminSession).not.toHaveBeenCalled();
  });

  it('still limits guesses when the database is down', async () => {
    attempts.countRecentFailures.mockRejectedValue(new Error('db down'));
    attempts.recordFailure.mockRejectedValue(new Error('db down'));
    for (let i = 0; i < 5; i++) expect((await login('wrong')).status).toBe(401);
    expect((await login('wrong')).status).toBe(429);
  });
});
