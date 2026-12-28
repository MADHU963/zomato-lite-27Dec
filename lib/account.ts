// Shared by the forms (instant feedback) and the API (the check that counts).
import { cleanName, nameError } from './validation.ts';

export const PASSWORD_RULES: [string, (p: string) => boolean][] = [
  ['8 or more characters', (p) => p.length >= 8],
  ['An uppercase letter', (p) => /[A-Z]/.test(p)],
  ['A lowercase letter', (p) => /[a-z]/.test(p)],
  ['A number', (p) => /[0-9]/.test(p)],
  ['A symbol', (p) => /[^A-Za-z0-9\s]/.test(p)],
];

export function passwordError(password: unknown): string | null {
  if (typeof password !== 'string' || !password) return 'Enter a password.';
  const missing = PASSWORD_RULES.filter(([, ok]) => !ok(password)).map(([label]) => label.toLowerCase());
  if (missing.length) return `Your password still needs: ${missing.join(', ')}.`;
  // bcrypt ignores everything past 72 bytes, so refuse rather than silently shorten.
  if (new TextEncoder().encode(password).length > 72) return 'Keep your password to 72 characters or fewer.';
  return null;
}

export function passwordStrength(password: string): 'Weak' | 'Medium' | 'Strong' {
  const met = PASSWORD_RULES.filter(([, ok]) => ok(password)).length;
  if (met < 4) return 'Weak';
  return met === 5 && password.length >= 11 ? 'Strong' : 'Medium';
}

/** Accepts 98765 43210, 098765…, +91 98765… and returns the 10 digits. */
export function cleanMobile(value: unknown): string | null {
  const digits = typeof value === 'string' ? value.replace(/[\s()-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, '') : '';
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export function cleanEmail(value: unknown): string | null {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : null;
}

/** Whichever of the two someone typed, in the form it is stored. */
export const cleanContact = (value: unknown) => cleanMobile(value) ?? cleanEmail(value);

/** m***@gmail.com or ******1234, for saying where a code went. */
export function maskContact(contact: string) {
  const at = contact.indexOf('@');
  return at > 0 ? `${contact[0]}***${contact.slice(at)}` : `******${contact.slice(-4)}`;
}

export interface Registration {
  name: string;
  email: string;
  mobile: string;
  password: string;
}

export function checkRegistration(b: Record<string, unknown>): { errors: Record<string, string> } | { value: Registration } {
  const errors: Record<string, string> = {};
  const badName = nameError(typeof b.name === 'string' ? b.name : '');
  const email = cleanEmail(b.email);
  const mobile = cleanMobile(b.mobile);
  const badPassword = passwordError(b.password);
  if (badName) errors.name = badName;
  if (!email) errors.email = 'Enter an email address like name@example.com.';
  if (!mobile) errors.mobile = 'Enter a 10-digit Indian mobile number.';
  if (badPassword) errors.password = badPassword;
  if (b.confirm !== b.password) errors.confirm = 'The two passwords don’t match.';
  if (Object.keys(errors).length || !email || !mobile) return { errors };
  return { value: { name: cleanName(b.name as string), email, mobile, password: b.password as string } };
}
