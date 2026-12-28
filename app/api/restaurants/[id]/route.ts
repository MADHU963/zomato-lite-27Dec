import { fail, guard } from '@/lib/http';
import { getRestaurantPage } from '@/lib/restaurants';
import { parseId } from '@/lib/validation';

export const GET = (_: Request, { params }: { params: Promise<{ id: string }> }) =>
  guard(async () => {
    const id = parseId((await params).id);
    const page = id && (await getRestaurantPage(id));
    return page ? Response.json(page) : fail(404, 'We could not find that restaurant.');
  });
