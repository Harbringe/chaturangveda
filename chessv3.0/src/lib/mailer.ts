import nodemailer from 'nodemailer';
import { sendEmailJs } from '@/lib/emailjs';

/**
 * SMTP transport, or null when SMTP_USER / SMTP_PASS are not set.
 * Set SMTP_HOST for a normal mailbox (e.g. smtp.hostinger.com); without it,
 * the credentials are treated as a Gmail address + app password.
 */
export function createMailTransport() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return null;

  const auth = { user, pass };
  // Fail fast so a visitor isn't left waiting on nodemailer's 2-minute default.
  const timeouts = { connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 10000 };

  const host = process.env.SMTP_HOST;
  if (!host) return nodemailer.createTransport({ service: 'gmail', auth, ...timeouts });

  const port = Number(process.env.SMTP_PORT) || 465;
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth,
    ...timeouts,
  });
}

interface FormEmail {
  subject: string;
  /** Plain-text body. */
  details: string;
  /** The person who filled in the form; replies go to them. */
  replyTo: { name: string; address: string };
  /** Extra variables used by the EmailJS template. */
  templateParams: Record<string, string>;
}

/** Notifies the owner of a form submission: SMTP first, EmailJS as the backup. */
export async function sendFormEmail({ subject, details, replyTo, templateParams }: FormEmail) {
  const transport = createMailTransport();

  if (transport) {
    try {
      await transport.sendMail({
        from: { name: 'Chaturangveda Website', address: process.env.SMTP_USER! },
        to: process.env.OWNER_EMAIL || process.env.SMTP_USER,
        replyTo,
        subject,
        text: details,
      });
      return;
    } catch (err) {
      console.error('SMTP error, trying EmailJS:', err);
    }
  }

  await sendEmailJs({ ...templateParams, subject, details });
}
