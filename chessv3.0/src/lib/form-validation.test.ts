import { describe, expect, it } from 'vitest';
import { HONEYPOT_FIELD, isBot, validateCoach, validateTrial } from './form-validation';

const trial = {
  parentName: 'Asha Rao', childName: 'Ravi', childAge: '8', email: 'asha@example.com',
  phone: '+919876543210', level: '', preferredTime: 'Evenings', message: '',
};
const coach = {
  name: "Sean O'Neil", countryCode: '+91', phone: '98765 43210', email: 'sean@example.com',
  experience: '3–5 years', rating: '', availability: '', message: 'Hi\nthere',
};

describe('validateTrial', () => {
  it('accepts a complete booking', () => {
    const r = validateTrial(trial);
    expect(r.errors).toEqual({});
    expect(r.data).toMatchObject({ childName: 'Ravi', childAge: '8', phone: '+919876543210' });
  });

  it('joins a separate country code to the phone number', () => {
    expect(validateTrial({ ...trial, countryCode: '+44', phone: '(7911) 123-456' }).data.phone).toBe('+447911123456');
  });

  it('does not add the country code twice', () => {
    expect(validateTrial({ ...trial, countryCode: '+91' }).data.phone).toBe('+919876543210');
  });

  it.each(['3', '21', '8.5', 'eight', '-8'])('rejects age %s', (childAge) => {
    expect(validateTrial({ ...trial, childAge }).errors.childAge).toBeTruthy();
  });

  it.each(['4', '20', 8])('accepts age %s', (childAge) => {
    expect(validateTrial({ ...trial, childAge }).errors.childAge).toBeUndefined();
  });

  it('reports every missing required field', () => {
    expect(Object.keys(validateTrial({}).errors).sort()).toEqual(['childAge', 'childName', 'email', 'parentName', 'phone']);
  });
});

describe('validateCoach', () => {
  it('accepts a complete application and keeps line breaks in the message', () => {
    const r = validateCoach(coach);
    expect(r.errors).toEqual({});
    expect(r.data).toMatchObject({ phone: '+919876543210', message: 'Hi\nthere' });
  });

  it('accepts names in other scripts', () => {
    expect(validateCoach({ ...coach, name: 'రవి కుమార్' }).errors).toEqual({});
  });

  it.each(['a@b', 'a b@c.com', 'x@evil.com,y@example.com', '<a@example.com>', '"a"@example.com', 'a..b@example.com', 'a@-x.com', 'a@example.com\r\nBcc: z@example.com'])(
    'rejects email %j', (email) => {
      expect(validateCoach({ ...coach, email }).errors.email).toBeTruthy();
    });

  it.each(['first.last+tag@mail.example.co.in', "o'neil@example.com"])('accepts email %s', (email) => {
    expect(validateCoach({ ...coach, email }).errors.email).toBeUndefined();
  });

  it.each(['12345', 'abcdefgh', '1234567890123456'])('rejects phone %s', (phone) => {
    expect(validateCoach({ ...coach, phone }).errors.phone).toBeTruthy();
  });

  it('flattens line breaks in the name, which goes into the email subject', () => {
    expect(validateCoach({ ...coach, name: 'Sean\r\nBcc: x' }).data.name).toBe('Sean Bcc: x');
  });

  it('rejects over-long values', () => {
    const { errors } = validateCoach({ ...coach, name: 'a'.repeat(101), message: 'a'.repeat(1001) });
    expect(Object.keys(errors).sort()).toEqual(['message', 'name']);
  });

  it.each([null, 'text', [], 5])('treats a non-object body %j as missing fields', (body) => {
    expect(validateCoach(body).errors.name).toBeTruthy();
  });

  it('treats non-string values as missing', () => {
    expect(validateCoach({ ...coach, name: { a: 1 } }).errors.name).toBeTruthy();
  });
});

describe('isBot', () => {
  it('flags a filled honeypot only', () => {
    expect(isBot({ [HONEYPOT_FIELD]: 'x' })).toBe(true);
    expect(isBot({ [HONEYPOT_FIELD]: '' })).toBe(false);
    expect(isBot({})).toBe(false);
    expect(isBot(null)).toBe(false);
  });
});
