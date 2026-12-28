import { getUser } from '@/lib/auth';
import { fail, guard, overLimit, tooMany } from '@/lib/http';
import { saveReview } from '@/lib/reviews';
import { parseReview } from '@/lib/validation';

export const POST = (request: Request) =>
  guard(async () => {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return fail(400, 'Send the review as valid JSON.');
    }
    const parsed = parseReview(body);
    if (!parsed.ok) return fail(400, parsed.error);
    if (await overLimit(request, 'review', 20)) return tooMany();

    const result = await saveReview(parsed.value, parsed.value.orderNumber ? ((await getUser())?.id ?? null) : null);
    if (result.status !== 201) return fail(result.status, result.error, result.field && { field: result.field });
    return Response.json({ success: true, reviewId: result.reviewId }, { status: 201 });
  });
