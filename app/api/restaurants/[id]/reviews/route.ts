import { fail, guard } from '@/lib/http';
import { getReviews, restaurantExists } from '@/lib/restaurants';
import { parseId } from '@/lib/validation';

export const GET = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  guard(async () => {
    const id = parseId((await params).id);
    const page = parseId(new URL(request.url).searchParams.get('page') ?? '1');
    if (!page || page > 100_000) return fail(400, 'page must be a whole number from 1.');
    if (!id || !(await restaurantExists(id))) return fail(404, 'We could not find that restaurant.');
    return Response.json(await getReviews(id, page));
  });
