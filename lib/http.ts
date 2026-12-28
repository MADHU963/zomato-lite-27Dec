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

/** As guard, for requests that act for a signed-in customer: refuses other websites and reads the JSON body. */
export const guardJson = (request: Request, handler: (body: Record<string, unknown>) => Promise<Response>) =>
  guard(async () => {
    const origin = request.headers.get('origin');
    if (origin && URL.parse(origin)?.host !== request.headers.get('host')) return fail(403, 'That request came from another site.');
    let body: unknown = {};
    if (request.method !== 'DELETE') {
      try {
        body = await request.json();
      } catch {
        return fail(400, 'Send the request as valid JSON.');
      }
    }
    if (typeof body !== 'object' || body === null || Array.isArray(body)) return fail(400, 'Send the request as a JSON object.');
    return handler(body as Record<string, unknown>);
  });

export const secretHash = (text: string) => createHmac('sha256', process.env.DATABASE_URL ?? '').update(text).digest('hex');

/** Counts one use of `key` and says whether it has passed `limit` in this 10-minute window. Only a hash of the key is stored. */
export async function overLimitFor(key: string, limit: number) {
  const sql = db();
  const [, rows] = await sql.transaction([
    sql.query("delete from rate_limits where window_start < now() - interval '1 day'"),
    sql.query(
      `insert into rate_limits (bucket, window_start, hits)
       values ($1, date_bin('10 minutes', now(), 'epoch'), 1)
       on conflict (bucket, window_start) do update set hits = rate_limits.hits + 1
       returning hits`,
      [secretHash(key)],
    ),
  ]);
  return (rows?.[0]?.hits ?? 0) > limit;
}

/** Allows `limit` requests per caller in each 10-minute window. */
export function overLimit(request: Request, action: string, limit: number) {
  const address = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local';
  return overLimitFor(`${action}:${address.trim()}`, limit);
}

export const tooMany = () => fail(429, 'Too many requests from your connection. Please try again in a few minutes.');
