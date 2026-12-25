import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const store = vi.hoisted(() => ({
  countRecentSubmissions: vi.fn(),
  saveSubmission: vi.fn(),
  markEmailed: vi.fn(),
}));
const mail = vi.hoisted(() => ({ sendFormEmail: vi.fn() }));
vi.mock('@/lib/submissions', () => store);
vi.mock('@/lib/mailer', () => mail);

import { POST as postCoach } from '@/app/api/coach-apply/route';
import { POST as postTrial } from '@/app/api/contact/route';
import { HONEYPOT_FIELD } from './form-validation';
import { MAX_PER_EMAIL, MAX_PER_IP } from './form-handler';

const coach = { name: 'Sean', countryCode: '+91', phone: '9876543210', email: 'sean@example.com', experience: '1–2 years' };
const trial = { parentName: 'Asha', childName: 'Ravi', childAge: '8', countryCode: '+91', phone: '9876543210', email: 'asha@example.com' };

const request = (body: unknown) =>
  new NextRequest('http://localhost/api/form', {
    method: 'POST',
    headers: { 'x-forwarded-for': '203.0.113.7' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  store.countRecentSubmissions.mockReset().mockResolvedValue({ byIp: 0, byEmail: 0 });
  store.saveSubmission.mockReset().mockResolvedValue(42);
  store.markEmailed.mockReset().mockResolvedValue(undefined);
  mail.sendFormEmail.mockReset().mockResolvedValue(undefined);
});

describe('coach application', () => {
  it('saves a copy, emails the owner and records that the email went out', async () => {
    const res = await postCoach(request(coach));
    expect(res.status).toBe(200);
    expect(store.saveSubmission).toHaveBeenCalledWith(expect.objectContaining({
      type: 'coach', name: 'Sean', email: 'sean@example.com', phone: '+919876543210',
    }));
    expect(mail.sendFormEmail).toHaveBeenCalledWith(expect.objectContaining({
      subject: 'New Coach Application - Sean',
      replyTo: { name: 'Sean', address: 'sean@example.com' },
    }));
    expect(store.markEmailed).toHaveBeenCalledWith(42);
  });

  it('still succeeds when the email fails but the copy was saved', async () => {
    mail.sendFormEmail.mockRejectedValue(new Error('smtp down'));
    expect((await postCoach(request(coach))).status).toBe(200);
    expect(store.markEmailed).not.toHaveBeenCalled();
  });

  it('still emails when the database is down', async () => {
    store.countRecentSubmissions.mockRejectedValue(new Error('db down'));
    store.saveSubmission.mockRejectedValue(new Error('db down'));
    expect((await postCoach(request(coach))).status).toBe(200);
    expect(mail.sendFormEmail).toHaveBeenCalledOnce();
  });

  it('reports failure when neither the copy nor the email worked', async () => {
    store.saveSubmission.mockRejectedValue(new Error('db down'));
    mail.sendFormEmail.mockRejectedValue(new Error('smtp down'));
    expect((await postCoach(request(coach))).status).toBe(500);
  });

  it('returns field errors for invalid input without saving or emailing', async () => {
    const res = await postCoach(request({ ...coach, email: 'nope' }));
    expect(res.status).toBe(400);
    expect((await res.json()).fields.email).toBeTruthy();
    expect(store.saveSubmission).not.toHaveBeenCalled();
    expect(mail.sendFormEmail).not.toHaveBeenCalled();
  });

  it('rejects malformed JSON', async () => {
    expect((await postCoach(request('{oops'))).status).toBe(400);
  });

  it('pretends to accept bots but drops the submission', async () => {
    const res = await postCoach(request({ ...coach, [HONEYPOT_FIELD]: 'buy now' }));
    expect(res.status).toBe(200);
    expect(store.saveSubmission).not.toHaveBeenCalled();
    expect(mail.sendFormEmail).not.toHaveBeenCalled();
  });

  it.each([
    ['address', { byIp: MAX_PER_IP, byEmail: 0 }],
    ['email', { byIp: 0, byEmail: MAX_PER_EMAIL }],
  ])('blocks too many submissions from one %s', async (_label, counts) => {
    store.countRecentSubmissions.mockResolvedValue(counts);
    const res = await postCoach(request(coach));
    expect(res.status).toBe(429);
    expect((await res.json()).error).toMatch(/WhatsApp/);
    expect(mail.sendFormEmail).not.toHaveBeenCalled();
  });
});

describe('free trial booking', () => {
  it('saves and emails the booking', async () => {
    const res = await postTrial(request(trial));
    expect(res.status).toBe(200);
    expect(store.saveSubmission).toHaveBeenCalledWith(expect.objectContaining({ type: 'trial', name: 'Asha' }));
    const { subject, details } = mail.sendFormEmail.mock.calls[0][0];
    expect(subject).toBe('New Free Trial Booking - Ravi (Age 8)');
    expect(details).toContain('WhatsApp: +919876543210');
  });

  it('rejects an out-of-range age', async () => {
    expect((await postTrial(request({ ...trial, childAge: '45' }))).status).toBe(400);
  });
});
