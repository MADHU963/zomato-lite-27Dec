import { fail, guard } from '@/lib/http';
import { getDishes, restaurantExists } from '@/lib/restaurants';
import { parseId } from '@/lib/validation';

export const GET = (_: Request, { params }: { params: Promise<{ id: string }> }) =>
  guard(async () => {
    const id = parseId((await params).id);
    if (!id || !(await restaurantExists(id))) return fail(404, 'We could not find that restaurant.');
    return Response.json({ dishes: await getDishes(id) });
  });
