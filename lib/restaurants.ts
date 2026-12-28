import { db } from './db.ts';
import type { Dish, RestaurantPage, Review } from './types.ts';

export const REVIEWS_PER_PAGE = 20;

/** Expects `d` (dishes) and `s` (menu_sections, left joined). */
export const dishColumns = `
  d.id, d.name, d.description, d.image_url as "imageUrl", d.image_note as "imageNote",
  (select round(avg(x.rating), 1)::float8 from review_dish_ratings x join reviews v on v.id = x.review_id join restaurants r on r.id = v.restaurant_id
   where x.dish_id = d.id and (r.is_demo or not v.is_sample)) as "averageRating",
  (select count(*)::int from review_dish_ratings x join reviews v on v.id = x.review_id join restaurants r on r.id = v.restaurant_id
   where x.dish_id = d.id and (r.is_demo or not v.is_sample)) as "ratingCount",
  d.price, d.is_veg as "isVeg", d.is_vegan as "isVegan", d.is_bestseller as "isBestseller", d.is_recommended as "isRecommended",
  s.name as section, d.category_slug as category, d.options`;

const DISHES = `
  select ${dishColumns}
  from dishes d left join menu_sections s on s.id = d.section_id
  where d.restaurant_id = $1 and d.active
  order by s.position nulls last, d.id`;

export const REVIEW_SORTS = { newest: 'Newest first', oldest: 'Oldest first', highest: 'Highest rated', lowest: 'Lowest rated' } as const;
export type ReviewSort = keyof typeof REVIEW_SORTS;
export interface ReviewQuery {
  sort?: ReviewSort;
  stars?: number | null;
  photos?: boolean;
  verified?: boolean;
  comments?: boolean;
}

const ORDER: Record<ReviewSort, string> = {
  newest: 'r.created_at desc, r.id desc',
  oldest: 'r.created_at, r.id',
  highest: 'r.overall_rating desc, r.created_at desc, r.id desc',
  lowest: 'r.overall_rating, r.created_at desc, r.id desc',
};

const reviewsSql = (sort: ReviewSort) => `
  select count(*) over ()::int as matching,
         r.id,
         r.customer_name as "customerName",
         r.overall_rating as "overallRating",
         r.comment,
         to_char(r.created_at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "createdAt",
         r.is_sample as "isSample",
         r.order_id is not null as "isVerified",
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
    and ($4::int is null or r.overall_rating = $4)
    and (not $5::boolean or exists (select 1 from review_media m where m.review_id = r.id and m.moderation_status = 'published'))
    and (not $6::boolean or r.order_id is not null)
    and (not $7::boolean or r.comment is not null)
  order by ${ORDER[sort]}
  limit $2 offset $3`;

// One more than a page, to know whether another page follows.
const reviewParams = (id: number, page: number, q: ReviewQuery = {}) => [
  id, REVIEWS_PER_PAGE + 1, (page - 1) * REVIEWS_PER_PAGE, q.stars ?? null, q.photos ?? false, q.verified ?? false, q.comments ?? false,
];

function toPage(rows: Record<string, unknown>[]) {
  const total = (rows[0]?.matching as number) ?? 0;
  const reviews = rows.slice(0, REVIEWS_PER_PAGE).map(({ matching: _, ...review }) => review as unknown as Review);
  return { reviews, hasMore: rows.length > REVIEWS_PER_PAGE, total };
}

// Labelled samples count towards a rating only at the fictional demo restaurants.
const COUNTED = 'v.restaurant_id = $1 and (not v.is_sample or (select is_demo from restaurants where id = $1))';

export async function getRestaurantPage(id: number): Promise<RestaurantPage | null> {
  const sql = db();
  const [restaurants, dishes, summary, distribution, reviews] = await sql.transaction(
    [
      sql.query('select id, name, cuisine, area, hero_image_url, hero_image_note from restaurants where id = $1', [id]),
      sql.query(DISHES, [id]),
      sql.query(
        `select round(avg(v.overall_rating), 1)::float8 as average, count(*)::int as total, count(*) filter (where v.is_sample)::int as samples
         from reviews v where ${COUNTED}`,
        [id],
      ),
      sql.query(
        `select v.overall_rating as stars, count(*)::int as n from reviews v where ${COUNTED} group by v.overall_rating`,
        [id],
      ),
      sql.query(reviewsSql('newest'), reviewParams(id, 1)),
    ],
    { readOnly: true, isolationLevel: 'RepeatableRead' },
  );

  const restaurant = restaurants?.[0];
  if (!restaurant) return null;

  const first = toPage(reviews ?? []);
  const latest = first.reviews.find((r) => !r.isSample) ?? null;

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
    latestReview: latest,
    reviews: first.reviews,
    hasMoreReviews: first.hasMore,
    writtenReviews: first.total,
    sampleReviews: summary?.[0]?.samples ?? 0,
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

export async function getReviews(id: number, page: number, query: ReviewQuery = {}) {
  return toPage(await db().query(reviewsSql(query.sort ?? 'newest'), reviewParams(id, page, query)));
}
