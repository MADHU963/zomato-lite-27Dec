import { parseAddress } from '@/lib/addresses';
import { guardUser } from '@/lib/api';
import { db } from '@/lib/db';
import { fail } from '@/lib/http';
import { parseId } from '@/lib/validation';

type Context = { params: Promise<{ id: string }> };

export const PUT = (request: Request, { params }: Context) =>
  guardUser(request, async (user, b) => {
    const id = parseId((await params).id);
    const parsed = parseAddress(b);
    if ('error' in parsed) return fail(400, parsed.error);
    const a = parsed.value;
    const rows = await db().query(
      'update user_addresses set label = $3, line = $4, area = $5, lat = $6, lng = $7, source = $8 where user_id = $1 and id = $2 returning id',
      [user.id, id, a.label, a.line, a.area, a.lat, a.lng, a.source],
    );
    return rows.length ? Response.json({ id, ...a }) : fail(404, 'We could not find that address.');
  });

export const DELETE = (request: Request, { params }: Context) =>
  guardUser(request, async (user) => {
    await db().query('delete from user_addresses where user_id = $1 and id = $2', [user.id, parseId((await params).id)]);
    return new Response(null, { status: 204 });
  });
