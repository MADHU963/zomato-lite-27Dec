import { db } from './db.ts';
import type { ReviewInput } from './validation.ts';

type Result = { status: 201; reviewId: number } | { status: 400 | 401 | 404 | 409; error: string; field?: 'photos' };

async function findSubmission(submissionId: string | null, restaurantId: number) {
  if (!submissionId) return null;
  const rows = await db().query('select id from reviews where submission_id = $1 and restaurant_id = $2', [
    submissionId,
    restaurantId,
  ]);
  return (rows[0]?.id as number | undefined) ?? null;
}

/** `userId` is the signed-in customer, needed only to review an order. */
export async function saveReview(input: ReviewInput, userId: number | null = null): Promise<Result> {
  const sql = db();
  const { restaurantId, submissionId, dishes } = input;

  // A retry of a submit that already succeeded gets the original answer.
  const existing = await findSubmission(submissionId, restaurantId);
  if (existing) return { status: 201, reviewId: existing };

  // A verified review needs the customer's own delivered order, not reviewed yet, and only the dishes in it.
  let orderId: number | null = null;
  if (input.orderNumber) {
    if (!userId) return { status: 401, error: 'Log in to review this order.' };
    const [order] = await sql.query(
      `select o.id, o.status, exists (select 1 from reviews v where v.order_id = o.id) as reviewed,
              array(select i.dish_id from order_items i where i.order_id = o.id) as dishes
       from orders o where o.number = $1 and o.user_id = $2 and o.restaurant_id = $3`,
      [input.orderNumber, userId, restaurantId],
    );
    if (!order) return { status: 404, error: 'We could not find that order.' };
    if (order.status !== 'delivered') return { status: 409, error: 'You can review an order once it has been delivered.' };
    if (order.reviewed) return { status: 409, error: 'You have already reviewed this order.' };
    if (!dishes.every((d) => order.dishes.includes(d.dishId))) return { status: 404, error: 'One of those dishes was not in this order.' };
    orderId = order.id;
  }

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
       insert into reviews (restaurant_id, submission_id, customer_name, overall_rating, comment, would_recommend, would_order_again, order_id)
       values ($1, $2, $3, $4, $5, $6, $7, $10)
       on conflict do nothing
       returning id, restaurant_id
     ), ratings as (
       insert into review_dish_ratings (review_id, restaurant_id, dish_id, rating, taste, freshness, portion, packaging)
       select review.id, review.restaurant_id, d.dish_id, d.rating, d.taste, d.freshness, d.portion, d.packaging
       from review, jsonb_to_recordset($8::jsonb) as d(dish_id int, rating numeric, taste int, freshness int, portion int, packaging int)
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
      JSON.stringify(dishes.flatMap((d) => (d.rating ? [{ dish_id: d.dishId, rating: d.rating, ...d.aspects }] : []))),
      JSON.stringify(photos),
      orderId,
    ],
  );

  const reviewId = (saved[0]?.id as number | undefined) ?? (await findSubmission(submissionId, restaurantId));
  if (!reviewId && orderId) return { status: 409, error: 'You have already reviewed this order.' };
  if (!reviewId) throw new Error('Review was not saved');
  return { status: 201, reviewId };
}
