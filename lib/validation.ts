// Shared by the form (instant feedback) and the API (the check that counts).
import { ASPECTS, type Aspect, type OrderAgain } from './types.ts';

export const NAME_MIN = 2;
export const NAME_MAX = 50;
export const COMMENT_MAX = 1000;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const RATING_LABELS = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'] as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string => typeof value === 'string' && UUID.test(value);

export const isOrderNumber = (value: unknown): value is string => typeof value === 'string' && /^BB-\d{4}-\d{6,}$/.test(value);

const length = (text: string) => [...text].length;

export function cleanName(value: string) {
  return value.replace(/[\p{Cc}\s]+/gu, ' ').trim();
}

export function nameError(value: string): string | null {
  const name = cleanName(value);
  if (!name) return 'Enter your name.';
  if (length(name) < NAME_MIN) return `Your name needs at least ${NAME_MIN} characters.`;
  if (length(name) > NAME_MAX) return `Keep your name to ${NAME_MAX} characters or fewer.`;
  return null;
}

/** Keeps line breaks, drops other control characters. */
export function cleanComment(value: string) {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[^\P{Cc}\n\t]/gu, '')
    .trim();
}

const isRating = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;

const isId = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 2147483647;

export function parseId(value: string): number | null {
  const id = /^\d{1,10}$/.test(value) ? Number(value) : NaN;
  return isId(id) ? id : null;
}

export interface ReviewInput {
  restaurantId: number;
  submissionId: string | null;
  customerName: string;
  overallRating: number;
  comment: string | null;
  /** Set for a verified review of a delivered order. */
  orderNumber: string | null;
  dishes: { dishId: number; rating: number | null; aspects: Partial<Record<Aspect, number>>; photo: string | null }[];
  wouldRecommend: boolean;
  wouldOrderAgain: OrderAgain;
}

type Parsed = { ok: true; value: ReviewInput } | { ok: false; error: string };

export function parseReview(body: unknown): Parsed {
  const fail = (error: string): Parsed => ({ ok: false, error });
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return fail('Send the review as a JSON object.');
  const b = body as Record<string, unknown>;

  if (!isId(b.restaurantId)) return fail('restaurantId must be a whole number.');
  if (b.submissionId != null && !isUuid(b.submissionId)) return fail('submissionId must be a UUID.');

  if (b.orderNumber != null && !isOrderNumber(b.orderNumber)) return fail('orderNumber must look like BB-2026-000123.');

  if (typeof b.customerName !== 'string') return fail('Enter your name.');
  const badName = nameError(b.customerName);
  if (badName) return fail(badName);

  if (!isRating(b.overallRating)) return fail('Rate your food from 1 to 5 stars.');

  if (b.comment != null && typeof b.comment !== 'string') return fail('The written review must be text.');
  const comment = cleanComment(b.comment ?? '');
  if (length(comment) > COMMENT_MAX) return fail(`Keep your review to ${COMMENT_MAX} characters or fewer.`);

  const rawDishes = b.dishRatings ?? [];
  if (!Array.isArray(rawDishes) || rawDishes.length > 200) return fail('dishRatings must be a list.');
  const dishes: ReviewInput['dishes'] = [];
  const seen = new Set<number>();
  for (const raw of rawDishes) {
    const d = (raw ?? {}) as Record<string, unknown>;
    if (!isId(d.dishId)) return fail('Each dish rating needs a dishId.');
    if (seen.has(d.dishId)) return fail('Each dish can be rated once per review.');
    seen.add(d.dishId);
    if (d.rating != null && !isRating(d.rating)) return fail('Dish ratings must be from 1 to 5 stars.');
    const photos = d.photos ?? [];
    if (!Array.isArray(photos) || !photos.every(isUuid)) return fail('Dish photos must be references returned by the upload.');
    if (photos.length > 1) return fail('Add one photo per dish.');
    const aspects: Partial<Record<Aspect, number>> = {};
    for (const aspect of ASPECTS) {
      const value = (d.aspects as Record<string, unknown> | undefined)?.[aspect];
      if (value == null) continue;
      if (!isRating(value)) return fail('Dish ratings must be from 1 to 5 stars.');
      aspects[aspect] = value;
    }
    const given = Object.values(aspects);
    // The dish's own rating is the average of what was rated about it.
    const rating = given.length ? Math.round((given.reduce((a, n) => a + n, 0) / given.length) * 10) / 10 : ((d.rating as number | null) ?? null);
    if (rating == null && photos.length === 0) return fail('Each dish entry needs a rating or a photo.');
    dishes.push({ dishId: d.dishId, rating, aspects, photo: photos[0] ?? null });
  }

  if (typeof b.wouldRecommend !== 'boolean') return fail('Say whether you would recommend the restaurant.');
  if (b.wouldOrderAgain !== 'yes' && b.wouldOrderAgain !== 'maybe' && b.wouldOrderAgain !== 'no') {
    return fail('Say whether you would order again: yes, maybe or no.');
  }

  return {
    ok: true,
    value: {
      restaurantId: b.restaurantId,
      submissionId: b.submissionId ?? null,
      orderNumber: b.orderNumber ?? null,
      customerName: cleanName(b.customerName),
      overallRating: b.overallRating,
      comment: comment || null,
      dishes,
      wouldRecommend: b.wouldRecommend,
      wouldOrderAgain: b.wouldOrderAgain,
    },
  };
}
