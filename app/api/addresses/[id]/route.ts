import { listAddresses, parseAddress, saveAddress, setDefaultAddress } from '@/lib/addresses';
import { guardUser } from '@/lib/api';
import { db } from '@/lib/db';
import { fail } from '@/lib/http';
import { parseId } from '@/lib/validation';

type Context = { params: Promise<{ id: string }> };
const missing = () => fail(404, 'We could not find that address.');

export const PUT = (request: Request, { params }: Context) =>
  guardUser(request, async (user, b) => {
    const id = parseId((await params).id);
    const parsed = await parseAddress(b);
    if ('fields' in parsed) return fail(400, Object.values(parsed.fields)[0]!, parsed);
    const saved = id && (await saveAddress(user.id, parsed.value, id));
    return saved ? Response.json(saved) : missing();
  });

/** Makes it the default address. */
export const PATCH = (request: Request, { params }: Context) =>
  guardUser(request, async (user) => {
    const id = parseId((await params).id);
    if (!id || !(await listAddresses(user.id)).some((a) => a.id === id)) return missing();
    await setDefaultAddress(user.id, id, true);
    return Response.json({ success: true });
  });

export const DELETE = (request: Request, { params }: Context) =>
  guardUser(request, async (user) => {
    const [gone] = await db().query('delete from user_addresses where user_id = $1 and id = $2 returning is_default', [user.id, parseId((await params).id)]);
    const [next] = gone?.is_default ? await listAddresses(user.id) : [];
    if (next) await setDefaultAddress(user.id, next.id, true);
    return new Response(null, { status: 204 });
  });
