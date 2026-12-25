import { afterEach, describe, expect, it, vi } from 'vitest';
import nodemailer from 'nodemailer';
import { sendFormEmail } from './mailer';

const form = {
  subject: 'New Coach Application - Sean', details: 'Full Name: Sean',
  replyTo: { name: 'Sean', address: 'sean@example.com' }, templateParams: {},
};
const fetchMock = vi.fn();

function stubSmtp() {
  vi.stubEnv('SMTP_HOST', 'smtp.example.com');
  vi.stubEnv('SMTP_USER', 'site@example.com');
  vi.stubEnv('SMTP_PASS', 'x');
  vi.stubEnv('OWNER_EMAIL', 'owner@example.com');
  vi.stubEnv('EMAILJS_SERVICE_ID', 's');
  vi.stubEnv('EMAILJS_TEMPLATE_ID', 't');
  vi.stubEnv('EMAILJS_PUBLIC_KEY', 'p');
  vi.stubGlobal('fetch', fetchMock.mockReset().mockResolvedValue({ ok: true }));
}
afterEach(() => vi.unstubAllGlobals());

describe('sendFormEmail', () => {
  it('builds a message to the owner that replies to the applicant', async () => {
    stubSmtp();
    // Real nodemailer message building; only the network is replaced.
    const transport = nodemailer.createTransport({ streamTransport: true, buffer: true });
    const send = vi.spyOn(transport, 'sendMail');
    vi.spyOn(nodemailer, 'createTransport').mockReturnValue(transport as never);

    await sendFormEmail(form);
    const info = (await send.mock.results[0].value) as { envelope: unknown; message: Buffer };
    expect(info.envelope).toEqual({ from: 'site@example.com', to: ['owner@example.com'] });
    expect(info.message.toString()).toMatch(/Reply-To: "?Sean"? <sean@example\.com>/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('falls back to EmailJS when SMTP fails', async () => {
    stubSmtp();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(nodemailer, 'createTransport').mockReturnValue({ sendMail: () => Promise.reject(new Error('auth')) } as never);
    await sendFormEmail(form);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
