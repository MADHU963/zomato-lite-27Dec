import { after } from 'next/server';
import { db } from '@/lib/db';
import { fail, guard, overLimit, tooMany } from '@/lib/http';
import { BadImage, discardAbandonedPhotos, discardPhoto, storePhoto } from '@/lib/media';
import { isUuid, MAX_UPLOAD_BYTES, parseId } from '@/lib/validation';

const TOO_BIG = 'Photos can be up to 4 MB.';

export const POST = (request: Request) =>
  guard(async () => {
    if (Number(request.headers.get('content-length')) > MAX_UPLOAD_BYTES + 10_000) return fail(413, TOO_BIG);
    if (await overLimit(request, 'media', 60)) return tooMany();

    const form = await request.formData().catch(() => null);
    const file = form?.get('file');
    const dishId = parseId(String(form?.get('dishId') ?? ''));
    if (!(file instanceof File) || !file.size) return fail(400, 'Choose a photo to upload.');
    if (!dishId) return fail(400, 'Say which dish the photo is for.');
    if (file.size > MAX_UPLOAD_BYTES) return fail(413, TOO_BIG);

    const [dish] = await db().query('select restaurant_id from dishes where id = $1 and active', [dishId]);
    if (!dish) return fail(404, 'We could not find that dish.');

    try {
      const { id, url } = await storePhoto(Buffer.from(await file.arrayBuffer()), dishId, dish.restaurant_id);
      after(() => discardAbandonedPhotos().catch(console.error));
      return Response.json({ mediaRef: id, url }, { status: 201 });
    } catch (error) {
      if (error instanceof BadImage) return fail(400, error.message);
      throw error;
    }
  });

/** Removes a photo that has not been submitted yet: DELETE /api/review-media?ref=<mediaRef> */
export const DELETE = (request: Request) =>
  guard(async () => {
    const ref = new URL(request.url).searchParams.get('ref');
    if (!isUuid(ref)) return fail(400, 'ref must be a media reference.');
    await discardPhoto(ref);
    return new Response(null, { status: 204 });
  });
