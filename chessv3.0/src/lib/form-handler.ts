import { NextRequest, NextResponse } from 'next/server';
import { clientIp } from './client-ip';
import { sendFormEmail } from './mailer';
import { isBot } from './form-validation';
import { countRecentSubmissions, markEmailed, saveSubmission, NewSubmission } from './submissions';

// Per hour. The IP limit is generous because a CDN, school or mobile network
// can put many genuine visitors behind one address.
export const MAX_PER_IP = 20;
export const MAX_PER_EMAIL = 5;

interface PreparedForm {
  errors: Partial<Record<string, string>>;
  submission: Omit<NewSubmission, 'ip' | 'details'>;
  email: Parameters<typeof sendFormEmail>[0];
}

/** Runs `task`, logging a failure instead of throwing. */
async function attempt<T>(label: string, task: () => Promise<T>): Promise<{ ok: boolean; value?: T }> {
  try {
    return { ok: true, value: await task() };
  } catch (err) {
    console.error(`${label}:`, err);
    return { ok: false };
  }
}

/** Validates, spam-checks, saves and emails a public form submission. */
export async function handleForm(req: NextRequest, prepare: (body: unknown) => PreparedForm) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  // Look successful so the bot doesn't try another way in.
  if (isBot(body)) return NextResponse.json({ ok: true });

  const { errors, submission, email } = prepare(body);
  if (Object.keys(errors).length) {
    return NextResponse.json({ error: 'Please check the highlighted fields.', fields: errors }, { status: 400 });
  }

  const ip = clientIp(req);
  const recent = await attempt('Form rate limit error', () => countRecentSubmissions(ip, submission.email));
  if (recent.value && (recent.value.byIp >= MAX_PER_IP || recent.value.byEmail >= MAX_PER_EMAIL)) {
    return NextResponse.json(
      { error: 'We have already received several submissions from you. Please message us on WhatsApp instead.' },
      { status: 429 }
    );
  }

  // The saved copy and the email back each other up: one is enough.
  const saved = await attempt('Form save error', () =>
    saveSubmission({ ...submission, details: email.details, ip })
  );
  const sent = await attempt('Form email error', () => sendFormEmail(email));

  if (!saved.ok && !sent.ok) {
    return NextResponse.json({ error: 'Failed to send your details.' }, { status: 500 });
  }
  if (sent.ok && saved.value !== undefined) {
    const id = saved.value;
    await attempt('Form status error', () => markEmailed(id));
  }
  return NextResponse.json({ ok: true });
}
