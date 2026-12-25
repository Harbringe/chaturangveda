/** Validation shared by the public forms (browser) and their API routes (server). */

/** Hidden field that people never see but form-filling bots complete. */
export const HONEYPOT_FIELD = 'cv_extra_notes';

export const CHILD_AGE = { min: 4, max: 20 };

type Errors<T> = Partial<Record<keyof T, string>>;
interface Result<T> { data: T; errors: Errors<T> }

export interface TrialData {
  parentName: string; childName: string; childAge: string; email: string;
  phone: string; level: string; preferredTime: string; message: string;
}

export interface CoachData {
  name: string; email: string; phone: string; experience: string;
  rating: string; availability: string; message: string;
}

const MAX_NAME = 100;
const MAX_SHORT = 200;
const MAX_MESSAGE = 1000;

const EMAIL_RE =
  /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;

function toRecord(body: unknown): Record<string, unknown> {
  return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
}

function text(value: unknown): string {
  if (typeof value === 'number') return String(value);
  return typeof value === 'string' ? value.trim() : '';
}

/** Single-line text: these values end up in email subjects and headers. */
function line(value: unknown): string {
  return text(value).replace(/[\u0000-\u001f\u007f\s]+/g, ' ');
}

function joinPhone(countryCode: unknown, phone: unknown): string {
  const number = text(phone).replace(/[\s\-().]/g, '');
  return !number || number.startsWith('+') ? number : `${text(countryCode)}${number}`;
}

function phoneError(countryCode: unknown, phone: unknown): string | undefined {
  const local = text(phone).replace(/[\s\-().]/g, '');
  if (!local) return 'Please enter your phone number.';
  const validLocal = local.startsWith('+') || local.length >= 6;
  if (!validLocal || !/^\+?\d{6,15}$/.test(joinPhone(countryCode, phone))) return 'Enter a valid phone number.';
}

function emailError(email: string): string | undefined {
  if (!email) return 'Please enter your email address.';
  if (email.length > 254 || !EMAIL_RE.test(email)) return 'Enter a valid email address.';
}

function nameError(value: string, missing: string): string | undefined {
  if (!value) return missing;
  if (value.length > MAX_NAME) return `Please use ${MAX_NAME} characters or fewer.`;
}

function lengthError(value: string, max: number): string | undefined {
  if (value.length > max) return `Please use ${max} characters or fewer.`;
}

function onlyErrors<T>(checks: Errors<T>): Errors<T> {
  return Object.fromEntries(Object.entries(checks).filter(([, message]) => message)) as Errors<T>;
}

export function validateTrial(body: unknown): Result<TrialData> {
  const b = toRecord(body);
  const data: TrialData = {
    parentName: line(b.parentName),
    childName: line(b.childName),
    childAge: line(b.childAge),
    email: text(b.email),
    phone: joinPhone(b.countryCode, b.phone),
    level: line(b.level),
    preferredTime: line(b.preferredTime),
    message: text(b.message),
  };
  const age = Number(data.childAge);
  const ageOk = /^\d{1,2}$/.test(data.childAge) && age >= CHILD_AGE.min && age <= CHILD_AGE.max;

  return {
    data,
    errors: onlyErrors<TrialData>({
      parentName: nameError(data.parentName, 'Please enter your name.'),
      childName: nameError(data.childName, "Please enter your child's name."),
      childAge: !data.childAge
        ? "Please enter your child's age."
        : ageOk ? undefined : `Enter an age from ${CHILD_AGE.min} to ${CHILD_AGE.max}.`,
      email: emailError(data.email),
      phone: phoneError(b.countryCode, b.phone),
      level: lengthError(data.level, MAX_SHORT),
      preferredTime: lengthError(data.preferredTime, MAX_SHORT),
      message: lengthError(data.message, MAX_MESSAGE),
    }),
  };
}

export function validateCoach(body: unknown): Result<CoachData> {
  const b = toRecord(body);
  const data: CoachData = {
    name: line(b.name),
    email: text(b.email),
    phone: joinPhone(b.countryCode, b.phone),
    experience: line(b.experience),
    rating: line(b.rating),
    availability: line(b.availability),
    message: text(b.message),
  };

  return {
    data,
    errors: onlyErrors<CoachData>({
      name: nameError(data.name, 'Please enter your full name.'),
      email: emailError(data.email),
      phone: phoneError(b.countryCode, b.phone),
      experience: lengthError(data.experience, MAX_SHORT),
      rating: lengthError(data.rating, MAX_SHORT),
      availability: lengthError(data.availability, MAX_SHORT),
      message: lengthError(data.message, MAX_MESSAGE),
    }),
  };
}

export function isBot(body: unknown): boolean {
  return text(toRecord(body)[HONEYPOT_FIELD]) !== '';
}
