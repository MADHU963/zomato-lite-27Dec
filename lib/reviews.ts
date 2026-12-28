import { db } from './db.ts';
import type { ReviewInput } from './validation.ts';

type Result = { status: 201; reviewId: number } | { status: 400 | 404; error: string; field?: 'photos' };

async function findSubmission(submissionId: string | null, restaurantId: number) {
  if (!submissionId) return null;
  const rows = await db().query('select id from reviews where submission_id = $1 and restaurant_id = $2', [
    submissionId,
    restaurantId,
  ]);
  return (rows[0]?.id as number | undefined) ?? null;
}

export async function saveReview(input: ReviewInput): Promise<Result> {
  const sql = db();
  const { restaurantId, submissionId, dishes } = input;

  // A retry of a submit that already succeeded gets the original answer.
  const existing = await findSubmission(submissionId, restaurantId);
  if (existing) return { status: 201, reviewId: existing };

  const photos = dishes.flatMap((d) => (d.photo ? [{ id: d.photo, dish_id: d.dishId }] : []));
  const [restaurant, known, usable] = await sql.transaction([
    sql.query('select 1 from restaurants where id = $1', [restaurantId]),
    sql.query('select id from dishes where restaurant_id = $1 and active and id = any($2::int[])', [
      restaurantId,
      dishes.map((d) => d.dishId),
    ]),
    sql.query(
      `select m.id from review_media m
       join jsonb_to_recordset($2::jsonb) as p(id uuid, dish_id int) on p.id = m.id and p.dish_id = m.dish_id
       where m.restaurant_id = $1 and m.review_id is null`,
      [restaurantId, JSON.stringify(photos)],
    ),
  ]);
  if (!restaurant?.length) return { status: 404, error: 'We could not find that restaurant.' };
  if (known?.length !== dishes.length) return { status: 404, error: 'One of those dishes is not on this menu.' };
  if (usable?.length !== photos.length) {
    const raced = await findSubmission(submissionId, restaurantId);
    if (raced) return { status: 201, reviewId: raced };
    return { status: 400, field: 'photos', error: 'A photo is no longer available. Add it again or submit without it.' };
  }

  // One statement, so the review, its dish ratings and its photos are saved together or not at all.
  const saved = await sql.query(
    `with review as (
       insert into reviews (restaurant_id, submission_id, customer_name, overall_rating, comment, would_recommend, would_order_again)
       values ($1, $2, $3, $4, $5, $6, $7)
       on conflict (submission_id) do nothing
       returning id, restaurant_id
     ), ratings as (
       insert into review_dish_ratings (review_id, restaurant_id, dish_id, rating)
       select review.id, review.restaurant_id, d.dish_id, d.rating
       from review, jsonb_to_recordset($8::jsonb) as d(dish_id int, rating int)
     ), media as (
       update review_media m set review_id = review.id
       from review, jsonb_to_recordset($9::jsonb) as p(id uuid, dish_id int)
       where m.id = p.id and m.dish_id = p.dish_id and m.restaurant_id = review.restaurant_id and m.review_id is null
     )
     select id from review`,
    [
      restaurantId,
      submissionId,
      input.customerName,
      input.overallRating,
      input.comment,
      input.wouldRecommend,
      input.wouldOrderAgain,
      JSON.stringify(dishes.flatMap((d) => (d.rating ? [{ dish_id: d.dishId, rating: d.rating }] : []))),
      JSON.stringify(photos),
    ],
  );

  const reviewId = (saved[0]?.id as number | undefined) ?? (await findSubmission(submissionId, restaurantId));
  if (!reviewId) throw new Error('Review was not saved');
  return { status: 201, reviewId };
}
