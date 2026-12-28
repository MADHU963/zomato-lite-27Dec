import { fail, guard } from '@/lib/http';
import { getReviews, restaurantExists, REVIEW_SORTS, type ReviewSort } from '@/lib/restaurants';
import { parseId } from '@/lib/validation';

/** ?page=2&sort=newest|oldest|highest|lowest&stars=5&photos=1&verified=1&comments=1 */
export const GET = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  guard(async () => {
    const id = parseId((await params).id);
    const query = new URL(request.url).searchParams;
    const page = parseId(query.get('page') ?? '1');
    const sort = query.get('sort') ?? 'newest';
    const stars = query.has('stars') ? Number(query.get('stars')) : null;
    if (!page || page > 100_000) return fail(400, 'page must be a whole number from 1.');
    if (!Object.hasOwn(REVIEW_SORTS, sort)) return fail(400, `sort must be one of: ${Object.keys(REVIEW_SORTS).join(', ')}.`);
    if (stars !== null && ![1, 2, 3, 4, 5].includes(stars)) return fail(400, 'stars must be from 1 to 5.');
    if (!id || !(await restaurantExists(id))) return fail(404, 'We could not find that restaurant.');
    const on = (name: string) => query.get(name) === '1';
    return Response.json(await getReviews(id, page, { sort: sort as ReviewSort, stars, photos: on('photos'), verified: on('verified'), comments: on('comments') }));
  });
