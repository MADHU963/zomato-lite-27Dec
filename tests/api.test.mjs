// Runs against a live server (BASE_URL, default http://localhost:3000) that shares DATABASE_URL.
// Everything happens on temporary restaurants that are deleted at the end, so real ratings are untouched.
// Set TEST_PHOTOS=1 when the server has photo storage configured.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { neon } from '@neondatabase/serverless';
import sharp from 'sharp';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const sql = neon(process.env.DATABASE_URL);
// A fresh caller address per run, so repeated local runs do not hit the rate limit. Vercel overwrites this header.
const caller = `test-${randomUUID()}`;
let restaurant, other, dishA, dishB, otherDish;

const addRestaurant = async (name) =>
  (await sql.query("insert into restaurants (name, cuisine, area) values ($1, 'Test', 'Test') returning id", [name]))[0].id;
const addDish = async (id, name) =>
  (await sql.query('insert into dishes (restaurant_id, name) values ($1, $2) returning id', [id, name]))[0].id;

const post = async (body, address = caller) => {
  const response = await fetch(`${BASE}/api/reviews`, {
    method: 'POST',
    headers: { 'x-real-ip': address },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
};
const get = async (path) => {
  const response = await fetch(`${BASE}/api/restaurants/${path}`);
  return { status: response.status, body: await response.json() };
};
const review = (extra) => ({
  restaurantId: restaurant,
  customerName: 'Priya',
  overallRating: 5,
  wouldRecommend: true,
  wouldOrderAgain: 'yes',
  ...extra,
});
const upload = async (bytes, dishId, name = 'x.jpg') => {
  const form = new FormData();
  form.append('dishId', String(dishId));
  form.append('file', new File([bytes], name, { type: 'image/jpeg' }));
  const response = await fetch(`${BASE}/api/review-media`, { method: 'POST', headers: { 'x-real-ip': caller }, body: form });
  return { status: response.status, body: await response.json() };
};

before(async () => {
  restaurant = await addRestaurant('Temporary test restaurant');
  other = await addRestaurant('Temporary test restaurant 2');
  dishA = await addDish(restaurant, 'Dish A');
  dishB = await addDish(restaurant, 'Dish B');
  otherDish = await addDish(other, 'Elsewhere');
});
after(async () => {
  await sql.query('delete from restaurants where id = any($1::int[])', [[restaurant, other].filter(Boolean)]);
});

test('a restaurant without reviews has null and zero values, never 0.0', async () => {
  const { status, body } = await get(restaurant);
  assert.equal(status, 200);
  assert.equal(body.averageRating, null);
  assert.equal(body.totalReviews, 0);
  assert.deepEqual(body.ratingDistribution, { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  assert.equal(body.latestReview, null);
  assert.deepEqual(body.reviews, []);
});

test('unknown restaurants return 404', async () => {
  assert.equal((await get('2000000000')).status, 404);
  assert.equal((await get('abc')).status, 404);
  assert.equal((await post(review({ restaurantId: 2000000000 }))).status, 404);
});

test('invalid input returns 400 with a reason and saves nothing', async () => {
  for (const bad of ['{', review({ customerName: ' ' }), review({ overallRating: 9 }), review({ wouldOrderAgain: null })]) {
    const { status, body } = await post(bad);
    assert.equal(status, 400);
    assert.ok(body.error);
  }
  assert.equal((await get(restaurant)).body.totalReviews, 0);
});

test('a dish from another restaurant returns 404 and saves no partial review', async () => {
  const { status } = await post(review({ dishRatings: [{ dishId: dishA, rating: 5 }, { dishId: otherDish, rating: 5 }] }));
  assert.equal(status, 404);
  assert.equal((await get(restaurant)).body.totalReviews, 0);
});

test('an unknown photo reference returns 400 and saves nothing', async () => {
  const { status, body } = await post(review({ dishRatings: [{ dishId: dishA, rating: 5, photos: [randomUUID()] }] }));
  assert.equal(status, 400);
  assert.equal(body.field, 'photos');
  assert.equal((await get(restaurant)).body.totalReviews, 0);
});

test('saved reviews drive the average, count, distribution, dish averages and order', async () => {
  const comment = "Line one\n\nLine two; <b>'quoted'</b> -- ok";
  const first = await post(review({ overallRating: 5, comment, dishRatings: [{ dishId: dishA, rating: 1 }] }));
  assert.equal(first.status, 201);
  assert.equal(first.body.success, true);
  await post(review({ customerName: 'Aarav', overallRating: 4, dishRatings: [{ dishId: dishA, rating: 2 }], wouldRecommend: false }));
  const last = await post(review({ customerName: 'Meera', overallRating: 4, wouldOrderAgain: 'maybe' }));

  const { body } = await get(restaurant);
  assert.equal(body.averageRating, 4.3); // (5 + 4 + 4) / 3; dish ratings are not mixed in
  assert.equal(body.totalReviews, 3);
  assert.deepEqual(body.ratingDistribution, { 1: 0, 2: 0, 3: 0, 4: 2, 5: 1 });
  assert.deepEqual(body.reviews.map((r) => r.customerName), ['Meera', 'Aarav', 'Priya']);
  assert.equal(body.latestReview.id, last.body.reviewId);
  assert.equal(body.reviews[2].comment, comment);
  assert.equal(body.reviews[0].comment, null);
  const [a, b] = body.dishes;
  assert.deepEqual([a.averageRating, a.ratingCount], [1.5, 2]);
  assert.deepEqual([b.averageRating, b.ratingCount], [null, 0]);
});

test('sending the same submission several times saves it once', async () => {
  const before = (await get(restaurant)).body.totalReviews;
  const body = review({ submissionId: randomUUID(), dishRatings: [{ dishId: dishB, rating: 3 }] });
  const results = [...(await Promise.all([post(body), post(body), post(body)])), await post(body)];
  assert.deepEqual(results.map((r) => r.status), [201, 201, 201, 201]);
  assert.equal(new Set(results.map((r) => r.body.reviewId)).size, 1);
  assert.equal((await get(restaurant)).body.totalReviews, before + 1);
});

test('older reviews are paged', async () => {
  await sql.query(
    `insert into reviews (restaurant_id, customer_name, overall_rating, would_recommend, would_order_again, created_at)
     select $1, 'Guest ' || n, 3, true, 'no', now() - n * interval '1 day' from generate_series(1, 25) n`,
    [other],
  );
  const one = (await get(`${other}/reviews?page=1`)).body;
  const two = (await get(`${other}/reviews?page=2`)).body;
  assert.deepEqual([one.reviews.length, one.hasMore, two.reviews.length, two.hasMore], [20, true, 5, false]);
  assert.equal(two.reviews[0].customerName, 'Guest 21');
  assert.equal((await get(`${other}/reviews?page=0`)).status, 400);
});

test('one caller can send 20 reviews in 10 minutes, then gets 429', { skip: !BASE.includes('localhost') }, async () => {
  const send = () => post(review({ restaurantId: 2000000000 }), `${caller}-limit`);
  const statuses = (await Promise.all(Array.from({ length: 21 }, send))).map((r) => r.status);
  assert.equal(statuses.filter((s) => s === 404).length, 20);
  assert.equal(statuses.filter((s) => s === 429).length, 1);
});

test('files that are not images are refused', async () => {
  const { status, body } = await upload(Buffer.from('<svg onload="alert(1)"/>'), dishA);
  assert.equal(status, 400);
  assert.match(body.error, /JPEG, PNG or WebP/);
  assert.equal((await upload(Buffer.from('x'), 2000000000)).status, 404);
});

test('a photo is stored, attached to one review only, and served', { skip: !process.env.TEST_PHOTOS }, async () => {
  const image = await sharp({ create: { width: 2400, height: 1200, channels: 3, background: '#c62' } })
    .withExif({ IFD0: { Copyright: 'private-metadata' } })
    .jpeg()
    .toBuffer();
  const { status, body } = await upload(image, dishA);
  assert.equal(status, 201);
  const cleanUp = async () => {
    await sql.query('update review_media set review_id = null where id = $1', [body.mediaRef]);
    await fetch(`${BASE}/api/review-media?ref=${body.mediaRef}`, { method: 'DELETE' });
  };
  try {
    const file = Buffer.from(await (await fetch(body.url)).arrayBuffer());
    const meta = await sharp(file).metadata();
    assert.deepEqual([meta.format, meta.width, meta.exif], ['webp', 1600, undefined]);

    const wrongDish = await post(review({ dishRatings: [{ dishId: dishB, photos: [body.mediaRef] }] }));
    assert.equal(wrongDish.status, 400);
    const attached = await post(review({ dishRatings: [{ dishId: dishA, photos: [body.mediaRef] }] }));
    assert.equal(attached.status, 201);
    const again = await post(review({ dishRatings: [{ dishId: dishA, photos: [body.mediaRef] }] }));
    assert.equal(again.status, 400);

    // The public delete must not touch a photo that belongs to a review.
    await fetch(`${BASE}/api/review-media?ref=${body.mediaRef}`, { method: 'DELETE' });
    const latest = (await get(restaurant)).body.latestReview;
    assert.deepEqual(latest.photos.map((p) => p.url), [body.url]);
  } finally {
    await cleanUp();
  }
  assert.equal((await sql.query('select 1 from review_media where id = $1', [body.mediaRef])).length, 0);
});
