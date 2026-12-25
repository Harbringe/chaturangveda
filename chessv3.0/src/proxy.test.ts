import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { SignJWT } from 'jose';

const token = (secret: string) =>
  new SignJWT({ isAdmin: true, expiresAt: '2099-01-01' }).setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h').sign(new TextEncoder().encode(secret));
const visit = async (jwt: string) => {
  const { default: proxy } = await import('./proxy');
  return proxy(new NextRequest('http://localhost/admin', { headers: { cookie: `cv-admin-session=${jwt}` } }));
};

beforeEach(() => vi.resetModules());

describe('admin guard', () => {
  it('lets a valid session through', async () => {
    vi.stubEnv('SESSION_SECRET', 'test-secret-test-secret-test-secret');
    expect((await visit(await token('test-secret-test-secret-test-secret'))).status).toBe(200);
  });

  it('refuses the key published in the source when SESSION_SECRET is missing', async () => {
    vi.stubEnv('SESSION_SECRET', undefined);
    const res = await visit(await token('fallback-dev-secret-32-chars-min!!'));
    expect(res.headers.get('location')).toContain('/admin/login');
  });
});
