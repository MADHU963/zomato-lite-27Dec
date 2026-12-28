import { db } from './db.ts';
import type { Dish, RestaurantPage, Review } from './types.ts';

export const REVIEWS_PER_PAGE = 20;

const DISHES = `
  select d.id, d.name, d.description,
         d.image_url as "imageUrl", d.image_note as "imageNote",
         round(avg(r.rating), 1)::float8 as "averageRating",
         count(r.rating)::int as "ratingCount"
  from dishes d
  left join review_dish_ratings r on r.dish_id = d.id
  where d.restaurant_id = $1 and d.active
  group by d.id
  order by d.id`;

const REVIEWS = `
  select r.id,
         r.customer_name as "customerName",
         r.overall_rating as "overallRating",
         r.comment,
         to_char(r.created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "createdAt",
         coalesce((
           select json_agg(json_build_object('dishId', d.id, 'dishName', d.name, 'rating', x.rating) order by d.id)
           from review_dish_ratings x join dishes d on d.id = x.dish_id
           where x.review_id = r.id
         ), '[]') as "dishRatings",
         coalesce((
           select json_agg(json_build_object('id', m.id, 'url', m.media_url, 'dishName', d.name) order by d.id)
           from review_media m join dishes d on d.id = m.dish_id
           where m.review_id = r.id and m.moderation_status = 'published'
         ), '[]') as photos
  from reviews r
  where r.restaurant_id = $1
  order by r.created_at desc, r.id desc
  limit $2 offset $3`;

export async function getRestaurantPage(id: number): Promise<RestaurantPage | null> {
  const sql = db();
  const [restaurants, dishes, summary, distribution, reviews] = await sql.transaction(
    [
      sql.query('select id, name, cuisine, area, hero_image_url, hero_image_note from restaurants where id = $1', [id]),
      sql.query(DISHES, [id]),
      sql.query(
        'select round(avg(overall_rating), 1)::float8 as average, count(*)::int as total from reviews where restaurant_id = $1',
        [id],
      ),
      sql.query(
        'select overall_rating as stars, count(*)::int as n from reviews where restaurant_id = $1 group by overall_rating',
        [id],
      ),
      sql.query(REVIEWS, [id, REVIEWS_PER_PAGE, 0]),
    ],
    { readOnly: true, isolationLevel: 'RepeatableRead' },
  );

  const restaurant = restaurants?.[0];
  if (!restaurant) return null;

  const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const row of distribution ?? []) ratingDistribution[row.stars as 1] = row.n;

  return {
    id: restaurant.id,
    name: restaurant.name,
    cuisine: restaurant.cuisine,
    area: restaurant.area,
    heroImage: restaurant.hero_image_url,
    heroImageNote: restaurant.hero_image_note,
    dishes: dishes as Dish[],
    averageRating: summary?.[0]?.average ?? null,
    totalReviews: summary?.[0]?.total ?? 0,
    ratingDistribution,
    latestReview: (reviews?.[0] as Review) ?? null,
    reviews: reviews as Review[],
  };
}

export async function restaurantExists(id: number) {
  return (await db().query('select 1 from restaurants where id = $1', [id])).length > 0;
}

export async function getDishes(id: number) {
  return (await db().query(DISHES, [id])) as Dish[];
}

/** What the review form needs. */
export async function getReviewForm(id: number) {
  const sql = db();
  const [restaurants, dishes] = await sql.transaction([
    sql.query('select id, name from restaurants where id = $1', [id]),
    sql.query(DISHES, [id]),
  ]);
  const restaurant = restaurants?.[0] as { id: number; name: string } | undefined;
  return restaurant ? { restaurant, dishes: dishes as Dish[] } : null;
}

export async function getReviews(id: number, page: number) {
  const rows = (await db().query(REVIEWS, [id, REVIEWS_PER_PAGE + 1, (page - 1) * REVIEWS_PER_PAGE])) as Review[];
  return { reviews: rows.slice(0, REVIEWS_PER_PAGE), hasMore: rows.length > REVIEWS_PER_PAGE };
}
