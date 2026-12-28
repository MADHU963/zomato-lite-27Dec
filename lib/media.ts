import { randomUUID } from 'node:crypto';
import { del, put } from '@vercel/blob';
import sharp from 'sharp';
import { db } from './db.ts';

const ACCEPTED = new Set(['jpeg', 'png', 'webp']);

export class BadImage extends Error {}

/**
 * Re-encodes the upload. This proves it really is an image, whatever its name or
 * declared type says, and strips metadata such as the GPS position.
 */
async function toWebp(input: Buffer) {
  try {
    const image = sharp(input, { limitInputPixels: 50_000_000 });
    const { format } = await image.metadata();
    if (!format || !ACCEPTED.has(format)) throw new BadImage();
    return await image
      .rotate()
      .resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    throw new BadImage('That file is not a JPEG, PNG or WebP photo we can read.');
  }
}

export async function storePhoto(input: Buffer, dishId: number, restaurantId: number) {
  const photo = await toWebp(input);
  const id = randomUUID();
  const { url } = await put(`reviews/${id}.webp`, photo, { access: 'public', contentType: 'image/webp' });
  try {
    await db().query(
      `insert into review_media (id, dish_id, restaurant_id, media_url, media_type) values ($1, $2, $3, $4, 'image/webp')`,
      [id, dishId, restaurantId, url],
    );
  } catch (error) {
    await del(url).catch(() => {});
    throw error;
  }
  return { id, url };
}

/** Deletes a photo its uploader removed. Photos already attached to a review are left alone. */
export async function discardPhoto(id: string) {
  const rows = await db().query('delete from review_media where id = $1 and review_id is null returning media_url', [id]);
  if (rows[0]) await del(rows[0].media_url);
}

/** Clears up photos from reviews that were started but never submitted. */
export async function discardAbandonedPhotos() {
  const rows = await db().query(
    `delete from review_media
     where id in (
       select id from review_media where review_id is null and created_at < now() - interval '24 hours' limit 20
     ) and review_id is null
     returning media_url`,
  );
  if (rows.length) await del(rows.map((r) => r.media_url as string));
}
