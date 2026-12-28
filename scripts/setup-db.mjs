// Creates the tables and loads the demo catalogue. Safe to run repeatedly: it adds what is missing and
// refreshes the demo restaurants, menus and coupons. It never touches accounts, orders or customers' reviews.
import { readFile } from 'node:fs/promises';
import { neon } from '@neondatabase/serverless';
import { categories, coupons, restaurants, tasteBite } from '../db/demo-data.mjs';

if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in .env first.');
const sql = neon(process.env.DATABASE_URL);

const statements = [];
for (const file of ['schema.sql', 'seed.sql']) {
  const text = await readFile(new URL(`../db/${file}`, import.meta.url), 'utf8');
  statements.push(...text.replace(/^\s*--.*$/gm, '').split(/;\s*$/m).map((s) => s.trim()).filter(Boolean));
}
await sql.transaction(statements.map((s) => sql.query(s)));

const SECTIONS = ['Starters', 'Main Course', 'Rice and Biryani', 'Breads', 'Desserts', 'Beverages'];
const all = [
  { ...tasteBite, name: 'TasteBite', demo: false, logo: '/logos/tastebite.webp', cover: '/images/hero-wraps.jpg' },
  ...restaurants.map((r) => ({ ...r, demo: true, logo: `/logos/${r.slug}.svg`, cover: `/images/food/cover-${r.slug}.webp` })),
];

const dishRows = [];
const sampleRows = [];
for (const r of all) {
  const ids = {};
  const list = Array.isArray(r.dishes)
    ? r.dishes.map(([slug, ...rest], i) => [(ids[slug] = r.id * 100 + i + 1), ...rest, `/images/food/${slug}.webp`])
    : Object.entries(r.dishes).map(([id, d]) => [(ids[id] = Number(id)), ...d]);
  for (const [id, name, description, price, diet, section, category, options, flags, image] of list) {
    dishRows.push({
      id, restaurant_id: r.id, name, description, price, section, category_slug: category, options, image_url: image,
      is_veg: diet !== 'n', is_vegan: diet === 'vg', is_bestseller: flags.includes('b'), is_recommended: flags.includes('r'),
    });
  }
  r.reviews.forEach(([name, stars, comment, dishes], i) => {
    sampleRows.push({
      restaurant_id: r.id, name, stars, comment, recommend: stars > 3, again: stars > 4 ? 'yes' : stars > 3 ? 'yes' : 'maybe',
      // Spread over the weeks before launch, so they sort below what customers write.
      created_at: new Date(Date.UTC(2026, 11, 26, 8 + (r.id % 9)) - i * 41 * 3600_000).toISOString(),
      dishes: Object.entries(dishes).map(([key, rating]) => ({ dish_id: ids[key], rating })),
    });
  });
}

const json = JSON.stringify;
await sql.transaction([
  sql.query(
    `insert into food_categories (slug, name, image_url, position)
     select * from jsonb_to_recordset($1::jsonb) as c(slug text, name text, image_url text, position int)
     on conflict (slug) do update set name = excluded.name, image_url = excluded.image_url, position = excluded.position`,
    [json(categories.map(([slug, name], position) => ({ slug, name, position, image_url: `/images/food/cat-${slug}.webp` })))],
  ),
  sql.query(
    `insert into restaurants (id, name, cuisine, area, hero_image_url, listed, is_demo, tagline, logo_url, address, veg_type, lat, lng,
                              opens_at, closes_at, delivery_fee, min_order, prep_minutes, price_for_two, joined_on)
     select id, name, cuisine, area, cover, true, demo, tagline, logo, address, veg, lat, lng, opens, closes, fee, min, prep, "forTwo", joined
     from jsonb_to_recordset($1::jsonb) as r(id int, name text, cuisine text, area text, cover text, demo boolean, tagline text, logo text,
       address text, veg text, lat float8, lng float8, opens time, closes time, fee int, min int, prep int, "forTwo" int, joined date)
     on conflict (id) do update set
       cuisine = excluded.cuisine, area = excluded.area, hero_image_url = excluded.hero_image_url, listed = true, is_demo = excluded.is_demo,
       tagline = excluded.tagline, logo_url = excluded.logo_url, address = excluded.address, veg_type = excluded.veg_type, lat = excluded.lat,
       lng = excluded.lng, opens_at = excluded.opens_at, closes_at = excluded.closes_at, delivery_fee = excluded.delivery_fee,
       min_order = excluded.min_order, prep_minutes = excluded.prep_minutes, price_for_two = excluded.price_for_two, joined_on = excluded.joined_on`,
    [json(all.map(({ dishes, reviews, ...r }) => r))],
  ),
  sql.query(
    `insert into menu_sections (restaurant_id, name, position)
     select distinct d.restaurant_id, d.section, array_position($2::text[], d.section)
     from jsonb_to_recordset($1::jsonb) as d(restaurant_id int, section text)
     on conflict (restaurant_id, name) do update set position = excluded.position`,
    [json(dishRows), SECTIONS],
  ),
  sql.query(
    `insert into dishes (id, restaurant_id, name, description, image_url, price, category_slug, options, is_veg, is_vegan, is_bestseller, is_recommended, section_id)
     select d.id, d.restaurant_id, d.name, d.description, d.image_url, d.price, d.category_slug, d.options, d.is_veg, d.is_vegan, d.is_bestseller, d.is_recommended, s.id
     from jsonb_to_recordset($1::jsonb) as d(id int, restaurant_id int, name text, description text, image_url text, price int, section text,
       category_slug text, options jsonb, is_veg boolean, is_vegan boolean, is_bestseller boolean, is_recommended boolean)
     join menu_sections s on s.restaurant_id = d.restaurant_id and s.name = d.section
     on conflict (id) do update set
       description = excluded.description, image_url = excluded.image_url, price = excluded.price, category_slug = excluded.category_slug, options = excluded.options,
       is_veg = excluded.is_veg, is_vegan = excluded.is_vegan, is_bestseller = excluded.is_bestseller, is_recommended = excluded.is_recommended,
       section_id = excluded.section_id`,
    [json(dishRows)],
  ),
  // Samples are loaded once per restaurant.
  sql.query(
    `with input as (
       select row_number() over () as n, r.* from jsonb_to_recordset($1::jsonb)
         as r(restaurant_id int, name text, stars int, comment text, recommend boolean, again text, created_at timestamptz, dishes jsonb)
       where not exists (select 1 from reviews x where x.restaurant_id = r.restaurant_id and x.is_sample)
     ), saved as (
       insert into reviews (restaurant_id, customer_name, overall_rating, comment, would_recommend, would_order_again, created_at, is_sample)
       select restaurant_id, name, stars, comment, recommend, again, created_at, true from input
       returning id, restaurant_id, customer_name
     )
     insert into review_dish_ratings (review_id, restaurant_id, dish_id, rating)
     select s.id, s.restaurant_id, d.dish_id, d.rating
     from saved s join input i on i.restaurant_id = s.restaurant_id and i.name = s.customer_name,
          jsonb_to_recordset(i.dishes) as d(dish_id int, rating int)`,
    [json(sampleRows)],
  ),
  sql.query(
    `insert into restaurant_coupons (code, title, kind, value, min_order, max_discount, restaurant_id, first_order_only, weekend_only, terms, starts_at, expires_at)
     select code, title, kind, value, min, max, restaurant, coalesce(first, false), coalesce(weekend, false), terms,
            '2026-10-01 00:00+05:30', (until + 1)::timestamp at time zone 'Asia/Kolkata'
     from jsonb_to_recordset($1::jsonb) as c(code text, title text, kind text, value int, min int, max int, restaurant int, first boolean, weekend boolean, terms text, until date)
     on conflict (code) do update set title = excluded.title, kind = excluded.kind, value = excluded.value, min_order = excluded.min_order,
       max_discount = excluded.max_discount, restaurant_id = excluded.restaurant_id, first_order_only = excluded.first_order_only,
       weekend_only = excluded.weekend_only, terms = excluded.terms, expires_at = excluded.expires_at`,
    [json(coupons)],
  ),
  sql.query(`select setval(pg_get_serial_sequence('restaurants', 'id'), greatest((select max(id) from restaurants), 1000))`),
  sql.query(`select setval(pg_get_serial_sequence('dishes', 'id'), greatest((select max(id) from dishes), 100000))`),
]);
console.log(`Database ready: ${all.length} restaurants, ${dishRows.length} dishes, ${sampleRows.length} labelled sample reviews, ${coupons.length} coupons.`);
