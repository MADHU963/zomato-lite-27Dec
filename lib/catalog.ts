import { listCoupons } from './coupons.ts';
import { db } from './db.ts';
import { matches } from './match.ts';
import { DELIVERY_RADIUS_KM, distanceKm } from './places.ts';
import { dishColumns } from './restaurants.ts';
import { hoursLabel, isOpenNow } from './time.ts';
import type { Coupon, DishHit, Place, RestaurantCard } from './types.ts';

/** Riding time, about 4 minutes a kilometre. */
export const travelMinutes = (km: number) => Math.round(km * 4);

const RESTAURANTS = `
  select r.id, r.name, r.tagline, r.cuisine, r.area, r.address, r.hero_image_url as "coverUrl", r.logo_url as "logoUrl", r.veg_type as "vegType",
         r.is_demo as "isDemo", r.lat, r.lng, to_char(r.opens_at, 'HH24:MI') as opens, to_char(r.closes_at, 'HH24:MI') as closes,
         r.delivery_fee as "deliveryFee", r.min_order as "minOrder", r.prep_minutes as prep, r.price_for_two as "priceForTwo",
         to_char(r.joined_on, 'YYYY-MM-DD') as "joinedOn",
         s.average as "averageRating", s.total as "totalReviews",
         (select count(*)::int from orders o where o.restaurant_id = r.id and o.status not in ('payment_pending', 'cancelled')) as orders,
         coalesce((select array_agg(distinct d.category_slug) from dishes d where d.restaurant_id = r.id and d.active and d.category_slug is not null), '{}') as categories
  from restaurants r
  cross join lateral (
    select round(avg(v.overall_rating), 1)::float8 as average, count(*)::int as total
    from reviews v where v.restaurant_id = r.id and (r.is_demo or not v.is_sample)
  ) s
  where r.listed`;

type Row = Omit<RestaurantCard, 'distanceKm' | 'tooFar' | 'etaMin' | 'etaMax' | 'isOpen' | 'hours' | 'offer'> & { lat: number; lng: number; opens: string; closes: string; prep: number };

function toCard({ lat, lng, opens, closes, prep, ...r }: Row, place: Place, coupons: Coupon[]): RestaurantCard {
  const km = distanceKm(place, { lat, lng });
  const eta = prep + travelMinutes(km);
  const usable = coupons.filter((c) => !c.unavailable);
  const offer = usable.find((c) => c.restaurantId === r.id) ?? (r.deliveryFee ? usable.find((c) => c.kind === 'free_delivery') : undefined) ?? usable.find((c) => !c.restaurantId && !c.firstOrderOnly);
  return {
    ...r,
    distanceKm: km,
    tooFar: km > DELIVERY_RADIUS_KM,
    etaMin: eta,
    etaMax: eta + 5,
    isOpen: isOpenNow(opens, closes),
    hours: hoursLabel(opens, closes),
    offer: offer ? { code: offer.code, title: offer.title } : null,
  };
}

export async function getCard(id: number, place: Place): Promise<RestaurantCard | null> {
  const [rows, coupons] = await Promise.all([db().query(`${RESTAURANTS} and r.id = $1`, [id]), listCoupons()]);
  return rows[0] ? toCard(rows[0] as Row, place, coupons) : null;
}

export async function getCatalog(place: Place) {
  const [[restaurants, dishes, categories], coupons] = await Promise.all([
    db().transaction((sql) => [
      sql.query(`${RESTAURANTS} order by r.id`),
      sql.query(
        `select ${dishColumns}, r.id as "restaurantId", r.name as "restaurantName", to_char(r.opens_at, 'HH24:MI') as opens, to_char(r.closes_at, 'HH24:MI') as closes,
                (select coalesce(sum(i.quantity), 0)::int from order_items i join orders o on o.id = i.order_id
                 where i.dish_id = d.id and o.status not in ('payment_pending', 'cancelled')) as orders
         from dishes d join restaurants r on r.id = d.restaurant_id left join menu_sections s on s.id = d.section_id
         where r.listed and d.active and d.price is not null order by d.id`,
      ),
      sql.query('select slug, name, image_url as "imageUrl" from food_categories order by position'),
    ]),
    listCoupons(),
  ]);
  return {
    restaurants: (restaurants as Row[]).map((r) => toCard(r, place, coupons)),
    dishes: (dishes as (DishHit & { opens: string; closes: string })[]).map(({ opens, closes, ...d }) => ({ ...d, restaurantOpen: isOpenNow(opens, closes) })) as DishHit[],
    categories: categories as { slug: string; name: string; imageUrl: string }[],
    coupons,
  };
}

export const SORTS = { nearest: 'Nearest', rating: 'Highest rated', fastest: 'Fastest delivery', popular: 'Most popular', newest: 'Newly added', price: 'Price: low to high' } as const;
export type Sort = keyof typeof SORTS;

export interface Filters {
  q: string;
  category: string;
  pureVeg: boolean;
  /** Food preference: veg, nonveg or vegan. */
  diet: string;
  rated: boolean;
  offers: boolean;
  fast: boolean;
  freeDelivery: boolean;
  open: boolean;
  sort: Sort;
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
export function parseFilters(p: Record<string, string | string[] | undefined>): Filters {
  const sort = first(p.sort);
  const category = first(p.category);
  return {
    q: first(p.q).trim().slice(0, 60),
    category: category === 'pure-veg' ? '' : category,
    pureVeg: first(p.pureVeg) === '1' || category === 'pure-veg',
    diet: ['veg', 'nonveg', 'vegan'].includes(first(p.diet)) ? first(p.diet) : '',
    rated: first(p.rated) === '1',
    offers: first(p.offers) === '1',
    fast: first(p.fast) === '1',
    freeDelivery: first(p.freeDelivery) === '1',
    open: first(p.open) === '1',
    sort: sort in SORTS ? (sort as Sort) : 'nearest',
  };
}

export function search({ restaurants, dishes, categories }: Awaited<ReturnType<typeof getCatalog>>, f: Filters) {
  const dietOk = (d: DishHit) => (f.diet === 'veg' ? d.isVeg === true : f.diet === 'nonveg' ? d.isVeg === false : f.diet === 'vegan' ? d.isVegan : true);
  const categoryName = Object.fromEntries(categories.map((c) => [c.slug, c.name]));

  const eligible = restaurants.filter(
    (r) =>
      (!f.pureVeg || r.vegType === 'pure_veg') && (!f.rated || (r.averageRating ?? 0) >= 4) && (!f.offers || r.offer) &&
      (!f.fast || r.etaMax <= 30) && (!f.freeDelivery || r.deliveryFee === 0) && (!f.open || r.isOpen),
  );
  const ids = new Set(eligible.map((r) => r.id));
  const foundDishes = dishes.filter(
    (d) => ids.has(d.restaurantId) && dietOk(d) && (!f.category || d.category === f.category) && (!f.q || matches(f.q, d.name, d.description, d.category && categoryName[d.category])),
  );
  const withDish = new Set(foundDishes.map((d) => d.restaurantId));
  const found = eligible.filter((r) =>
    // A name or cuisine match counts, but the restaurant must still serve something that fits the other filters.
    f.q ? withDish.has(r.id) || (matches(f.q, r.name, r.cuisine, r.area) && (!(f.category || f.diet) || dishes.some((d) => d.restaurantId === r.id && dietOk(d) && (!f.category || d.category === f.category))))
      : !(f.category || f.diet) || withDish.has(r.id),
  );
  const by: Record<Sort, (a: RestaurantCard, b: RestaurantCard) => number> = {
    nearest: (a, b) => a.distanceKm - b.distanceKm,
    rating: (a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0),
    fastest: (a, b) => a.etaMin - b.etaMin,
    popular: (a, b) => b.orders - a.orders || b.totalReviews - a.totalReviews,
    newest: (a, b) => b.joinedOn.localeCompare(a.joinedOn),
    price: (a, b) => (a.priceForTwo ?? 0) - (b.priceForTwo ?? 0),
  };
  return { restaurants: found.sort((a, b) => Number(b.isOpen) - Number(a.isOpen) || by[f.sort](a, b) || a.distanceKm - b.distanceKm), dishes: foundDishes };
}
