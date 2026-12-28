import { createHmac } from 'node:crypto';
import { db } from './db.ts';

export const fail = (status: number, error: string, extra?: Record<string, unknown>) =>
  Response.json({ error, ...extra }, { status });

/** Turns an unexpected failure into a plain-English 500 and keeps the detail in the server log. */
export async function guard(handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    console.error(error);
    return fail(500, 'Something went wrong on our side. Please try again.');
  }
}

/** Allows `limit` requests per caller in each 10-minute window. The address itself is never stored. */
export async function overLimit(request: Request, action: string, limit: number) {
  const address = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local';
  const bucket = createHmac('sha256', process.env.DATABASE_URL ?? '').update(`${action}:${address.trim()}`).digest('hex');
  const sql = db();
  const [, rows] = await sql.transaction([
    sql.query("delete from rate_limits where window_start < now() - interval '1 day'"),
    sql.query(
      `insert into rate_limits (bucket, window_start, hits)
       values ($1, date_bin('10 minutes', now(), 'epoch'), 1)
       on conflict (bucket, window_start) do update set hits = rate_limits.hits + 1
       returning hits`,
      [bucket],
    ),
  ]);
  return (rows?.[0]?.hits ?? 0) > limit;
}

export const tooMany = () => fail(429, 'Too many requests from your connection. Please try again in a few minutes.');
