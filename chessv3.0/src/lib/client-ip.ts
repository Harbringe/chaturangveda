import { createHmac } from 'crypto';
import { NextRequest } from 'next/server';

export function clientIp(req: NextRequest): string {
  // Earlier entries can be faked by the sender. If the host's CDN adds its own
  // address last, per-visitor limits become site-wide: check that ip_hash varies.
  const forwarded = req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim();
  return forwarded || req.headers.get('x-real-ip') || 'unknown';
}

/** Enough to spot repeat visitors without storing anyone's IP address. */
export function hashIp(ip: string): string {
  return createHmac('sha256', process.env.SESSION_SECRET ?? '').update(ip).digest('hex');
}
