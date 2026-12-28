import { listAddresses, parseAddress, saveAddress } from '@/lib/addresses';
import { guardUser } from '@/lib/api';
import { getUser } from '@/lib/auth';
import { fail, guard } from '@/lib/http';

export const GET = () =>
  guard(async () => {
    const user = await getUser();
    return user ? Response.json(await listAddresses(user.id)) : fail(401, 'Log in to continue.');
  });

export const POST = (request: Request) =>
  guardUser(request, async (user, b) => {
    const parsed = await parseAddress(b);
    if ('fields' in parsed) return fail(400, Object.values(parsed.fields)[0]!, parsed);
    if ((await listAddresses(user.id)).length >= 10) return fail(400, 'You can save up to 10 addresses. Remove one first.');
    return Response.json(await saveAddress(user.id, parsed.value, null), { status: 201 });
  });
