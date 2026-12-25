import { NextRequest, NextResponse } from 'next/server';
import { clientIp } from '@/lib/client-ip';
import { countRecentFailures, recordFailure } from '@/lib/login-attempts';
import { createAdminSession } from '@/lib/session';

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

// Backup for when the database is unreachable; forgotten when the app restarts.
const memory = new Map<string, number[]>();

function memoryFailures(ip: string): number[] {
  return (memory.get(ip) ?? []).filter((time) => time > Date.now() - WINDOW_MS);
}

async function failuresFrom(ip: string): Promise<number> {
  const local = memoryFailures(ip).length;
  try {
    return Math.max(local, await countRecentFailures(ip));
  } catch (err) {
    console.error('Login limit error:', err);
    return local;
  }
}

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  if ((await failuresFrom(ip)) >= MAX_FAILURES) {
    return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
  }

  const { password } = await req.json();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
  }

  if (password !== adminPassword) {
    memory.set(ip, [...memoryFailures(ip), Date.now()]);
    await recordFailure(ip).catch((err) => console.error('Login limit error:', err));
    return NextResponse.json({ error: 'Incorrect password.' }, { status: 401 });
  }

  await createAdminSession();
  return NextResponse.json({ ok: true });
}
