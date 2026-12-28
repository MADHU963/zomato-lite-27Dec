import { listAddresses, parseAddress } from '@/lib/addresses';
import { guardUser } from '@/lib/api';
import { db } from '@/lib/db';
import { fail } from '@/lib/http';

export const POST = (request: Request) =>
  guardUser(request, async (user, b) => {
    const parsed = parseAddress(b);
    if ('error' in parsed) return fail(400, parsed.error);
    if ((await listAddresses(user.id)).length >= 10) return fail(400, 'You can save up to 10 addresses. Remove one first.');
    const a = parsed.value;
    const [row] = await db().query(
      'insert into user_addresses (user_id, label, line, area, lat, lng, source) values ($1, $2, $3, $4, $5, $6, $7) returning id',
      [user.id, a.label, a.line, a.area, a.lat, a.lng, a.source],
    );
    return Response.json({ id: row!.id, ...a }, { status: 201 });
  });
