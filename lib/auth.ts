import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { db } from './db.ts';
import { secretHash } from './http.ts';
import type { User } from './types.ts';

const SESSION = 'bb_session';
const DEVICE = 'bb_device';
const DAY = 86400;
const USER = 'u.id, u.name, u.email, u.mobile, u.password_hash is not null as "hasPassword", u.preferred_payment as "preferredPayment"';

const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
const cookie = (maxAge: number) => ({ httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge });

export const hashPassword = (password: string) => bcrypt.hash(password, 11);

export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION)?.value;
  if (!token) return null;
  const rows = await db().query(
    `select ${USER} from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()`,
    [tokenHash(token)],
  );
  return (rows[0] as User) ?? null;
});

/** For private pages. Comes back to `path` after signing in. */
export async function requireUser(path: string): Promise<User> {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(path)}`);
  return user;
}

/** Signs this browser in, and remembers it as one of the customer's own devices. */
export async function startSession(userId: number) {
  const jar = await cookies();
  const session = randomBytes(32).toString('base64url');
  const device = jar.get(DEVICE)?.value ?? randomBytes(32).toString('base64url');
  await db().transaction((sql) => [
    sql.query('delete from sessions where user_id = $1 and expires_at < now()', [userId]),
    sql.query(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '30 days')`, [tokenHash(session), userId]),
    sql.query('insert into trusted_devices (token_hash, user_id) values ($1, $2) on conflict do nothing', [tokenHash(device), userId]),
  ]);
  jar.set(SESSION, session, cookie(30 * DAY));
  jar.set(DEVICE, device, cookie(365 * DAY));
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION)?.value;
  if (token) await db().query('delete from sessions where token_hash = $1', [tokenHash(token)]);
  jar.delete(SESSION);
}

export async function sessionTokenHash() {
  return tokenHash((await cookies()).get(SESSION)?.value ?? '');
}

async function isTrustedDevice(userId: number) {
  const device = (await cookies()).get(DEVICE)?.value;
  if (!device) return false;
  return (await db().query('select 1 from trusted_devices where token_hash = $1 and user_id = $2', [tokenHash(device), userId])).length > 0;
}

// A real hash of nothing in particular, so an unknown login takes as long as a wrong password.
const DUMMY = bcrypt.hashSync(randomUUID(), 11);

export async function checkPassword(login: { email: string | null; mobile: string | null }, password: string) {
  const rows = await db().query('select id, password_hash from users where lower(email) = $1 or mobile = $2', [login.email, login.mobile]);
  const matches = await bcrypt.compare(password, rows[0]?.password_hash ?? DUMMY);
  return matches && rows[0] ? (rows[0].id as number) : null;
}

/** By mobile number or lower-case email. */
export async function findUser(contact: string): Promise<number | null> {
  return (await db().query('select id from users where mobile = $1 or lower(email) = $1', [contact]))[0]?.id ?? null;
}

// --- one-time codes ----------------------------------------------------------

export type OtpPurpose = 'register' | 'login' | 'reset';
export const OTP_WAIT_SECONDS = 30;

/**
 * No SMS or email provider is connected, so codes are shown on screen, labelled as test OTPs, instead of being sent.
 * `show` is for callers who have already checked that showing it gives nothing away.
 */
export async function issueOtp(contact: string, purpose: OtpPurpose, show = purpose === 'register'): Promise<{ wait: number } | { testOtp: string | null }> {
  const sql = db();
  const [recent] = await sql.query(
    `select ceil(extract(epoch from created_at + make_interval(secs => $3) - now()))::int as wait
     from otp_codes where mobile = $1 and purpose = $2 order by created_at desc limit 1`,
    [contact, purpose, OTP_WAIT_SECONDS],
  );
  if (recent && recent.wait > 0) return { wait: recent.wait };

  const id = randomUUID();
  const code = String(randomInt(1_000_000)).padStart(6, '0');
  await sql.transaction([
    sql.query(`delete from otp_codes where created_at < now() - interval '1 day' or (mobile = $1 and purpose = $2)`, [contact, purpose]),
    sql.query(`insert into otp_codes (id, mobile, purpose, code_hash, expires_at) values ($1, $2, $3, $4, now() + interval '5 minutes')`, [
      id,
      contact,
      purpose,
      secretHash(`otp:${id}:${code}`),
    ]),
  ]);
  if (show) return { testOtp: code };

  // Showing a sign-in or reset code to anyone who types a number would hand over the account.
  // It is only shown on a browser where that customer has signed in before.
  const user = await findUser(contact);
  return { testOtp: user && (await isTrustedDevice(user)) ? code : null };
}

/** True once per code. Wrong guesses are counted before comparing, so five is the most anyone gets. */
export async function useOtp(contact: string, purpose: OtpPurpose, code: unknown): Promise<string | null> {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return 'Enter the 6-digit OTP.';
  const sql = db();
  const [otp] = await sql.query(
    `update otp_codes set attempts = attempts + 1
     where id = (select id from otp_codes where mobile = $1 and purpose = $2 order by created_at desc limit 1)
       and used_at is null and expires_at > now() and attempts < 5
     returning id, code_hash`,
    [contact, purpose],
  );
  if (!otp) return 'That OTP has expired or been tried too many times. Request a new one.';
  if (otp.code_hash !== secretHash(`otp:${otp.id}:${code}`)) return 'That OTP isn’t right. Check it and try again.';
  const used = await sql.query('update otp_codes set used_at = now() where id = $1 and used_at is null returning id', [otp.id]);
  return used.length ? null : 'That OTP has already been used. Request a new one.';
}

export async function takenFields(email: string, mobile: string) {
  const [row] = await db().query(
    'select exists (select 1 from users where lower(email) = $1) as email, exists (select 1 from users where mobile = $2) as mobile',
    [email, mobile],
  );
  const errors: Record<string, string> = {};
  if (row?.email) errors.email = 'An account already uses this email. Log in instead.';
  if (row?.mobile) errors.mobile = 'An account already uses this mobile number. Log in instead.';
  return Object.keys(errors).length ? errors : null;
}

export async function createUser(r: { name: string; email: string | null; mobile: string | null; password: string | null }): Promise<number | null> {
  const rows = await db().query(
    `insert into users (name, email, mobile, password_hash, mobile_verified_at) values ($1, $2, $3, $4, case when $3::text is not null then now() end)
     on conflict do nothing returning id`,
    [r.name, r.email, r.mobile, r.password && (await hashPassword(r.password))],
  );
  return (rows[0]?.id as number) ?? null;
}
