import { listCoupons } from './coupons.ts';
import { db } from './db.ts';
import { NEAR_KM, PRICE_OK, type Filters, type Sort } from './filters.ts';
import { getCities } from './locations.ts';
import { matches } from './match.ts';
import { distanceKm, serves, toPlace, type ServiceArea } from './places.ts';
import { dishColumns } from './restaurants.ts';
import { hoursLabel, isOpenNow } from './time.ts';
import type { Coupon, DishHit, Place, RestaurantCard, RestaurantStatus } from './types.ts';

/** Riding time, about 4 minutes a kilometre. */
export const travelMinutes = (km: number) => Math.round(km * 4);

/** Expects `r` (restaurants). */
export const SERVICE_AREAS = `
  coalesce((select json_agg(json_build_object('localityId', z.locality_id, 'pincode', z.pincode, 'radiusKm', z.delivery_radius_km))
            from restaurant_service_areas z where z.restaurant_id = r.id and z.is_active), '[]') as areas`;

const RESTAURANTS = `
  select r.id, r.name, r.tagline, r.cuisine, r.area, r.address, r.hero_image_url as "coverUrl", r.logo_url as "logoUrl", r.veg_type as "vegType",
         r.is_demo as "isDemo", r.city_id as "cityId", t.name as "cityName", r.operating_status as operating, ${SERVICE_AREAS}, r.lat, r.lng, to_char(r.opens_at, 'HH24:MI') as opens, to_char(r.closes_at, 'HH24:MI') as closes,
         r.delivery_fee as "deliveryFee", r.min_order as "minOrder", r.prep_minutes as prep, r.price_for_two as "priceForTwo",
         to_char(r.joined_on, 'YYYY-MM-DD') as "joinedOn",
         s.average as "averageRating", s.total as "totalReviews",
         (select count(*)::int from orders o where o.restaurant_id = r.id and o.status not in ('payment_pending', 'cancelled')) as orders,
         coalesce((select array_agg(distinct d.category_slug) from dishes d where d.restaurant_id = r.id and d.active and d.category_slug is not null), '{}') as categories
  from restaurants r join cities t on t.id = r.city_id
  cross join lateral (
    select round(avg(v.overall_rating), 1)::float8 as average, count(*)::int as total
    from reviews v where v.restaurant_id = r.id and (r.is_demo or not v.is_sample)
  ) s
  where r.listed`;

type Row = Omit<RestaurantCard, 'distanceKm' | 'status' | 'etaMin' | 'etaMax' | 'isOpen' | 'hours' | 'opensAt' | 'offer'> & { operating: 'active' | 'closed_temporarily' | 'unavailable'; areas: ServiceArea[]; lat: number; lng: number; opens: string; closes: string; prep: number };

function toCard({ lat, lng, opens, closes, prep, operating, areas, ...r }: Row, place: Place | null, coupons: Coupon[]): RestaurantCard {
  const km = place && place.cityId === r.cityId ? distanceKm(place, { lat, lng }) : null;
  const eta = prep + travelMinutes(km ?? 2);
  const status: RestaurantStatus =
    place && !serves({ lat, lng, cityId: r.cityId, areas }, place) ? 'outside' : operating !== 'active' ? operating : isOpenNow(opens, closes) ? 'open' : 'closed';
  const usable = coupons.filter((c) => !c.unavailable);
  const offer = usable.find((c) => c.restaurantId === r.id) ?? (r.deliveryFee ? usable.find((c) => c.kind === 'free_delivery' && !c.restaurantId) : undefined) ?? usable.find((c) => !c.restaurantId && !c.firstOrderOnly);
  return {
    ...r,
    distanceKm: km,
    status,
    etaMin: eta,
    etaMax: eta + 5,
    isOpen: status === 'open',
    hours: hoursLabel(opens, closes),
    opensAt: opens,
    offer: offer ? { code: offer.code, title: offer.title } : null,
  };
}

/** Restaurants by id, wherever they are, as seen from the customer's location. Keeps the order asked for. */
export async function getCards(ids: number[], place: Place | null): Promise<RestaurantCard[]> {
  if (!ids.length) return [];
  const rows = (await db().query(`${RESTAURANTS} and r.id = any($1::int[])`, [ids])) as Row[];
  const cityIds = [...new Set(rows.map((r) => r.cityId))];
  const coupons = new Map(await Promise.all(cityIds.map(async (id) => [id, await listCoupons(id)] as const)));
  return rows.map((r) => toCard(r, place, coupons.get(r.cityId)!)).sort((x, y) => ids.indexOf(x.id) - ids.indexOf(y.id));
}
export const getCard = async (id: number, place: Place | null) => (await getCards([id], place))[0] ?? null;

const reachOf = async (id: number) =>
  (await db().query(`select r.name, r.lat, r.lng, r.city_id as "cityId", ${SERVICE_AREAS} from restaurants r where r.id = $1 and r.lat is not null`, [id]))[0] as (Parameters<typeof serves>[0] & { name: string }) | undefined;

/** The restaurant's name when it doesn't deliver to `place`, otherwise null. */
export async function outOfReach(id: number, place: Place): Promise<string | null> {
  const r = await reachOf(id);
  return r && !serves(r, place) ? r.name : null;
}

/** The localities a restaurant delivers to. */
export async function deliveryAreas(id: number): Promise<string[]> {
  const r = await reachOf(id);
  const city = (await getCities()).find((c) => c.id === r?.cityId);
  if (!r || !city) return [];
  return city.localities.filter((l) => serves(r, toPlace(city, l))).map((l) => l.name);
}

/** Restaurants whose name matches but that don't deliver to `place`, closest city first. */
export async function findOutside(query: string, place: Place): Promise<RestaurantCard[]> {
  const rows = await db().query('select id, name, city_id as "cityId" from restaurants where listed');
  const ids = rows.filter((r) => matches(query, r.name)).sort((a, b) => Number(b.cityId === place.cityId) - Number(a.cityId === place.cityId) || a.id - b.id).slice(0, 12).map((r) => r.id as number);
  return (await getCards(ids, place)).filter((r) => r.status === 'outside').slice(0, 3);
}

/** Every restaurant that delivers to `place`, with its dishes and the coupons that work there. Nothing else from the city is included. */
export async function getCatalog(place: Place) {
  const [[rows, dishes, categories], coupons] = await Promise.all([
    db().transaction((sql) => [
      sql.query(`${RESTAURANTS} and r.city_id = $1 order by r.id`, [place.cityId]),
      sql.query(
        `select ${dishColumns}, r.id as "restaurantId", r.name as "restaurantName",
                (select coalesce(sum(i.quantity), 0)::int from order_items i join orders o on o.id = i.order_id
                 where i.dish_id = d.id and o.status not in ('payment_pending', 'cancelled')) as orders
         from dishes d join restaurants r on r.id = d.restaurant_id left join menu_sections s on s.id = d.section_id
         where r.listed and r.city_id = $1 and d.active and d.price is not null order by d.id`,
        [place.cityId],
      ),
      sql.query('select slug, name, image_url as "imageUrl" from food_categories order by position'),
    ]),
    listCoupons(place.cityId),
  ]);
  const cards = (rows as Row[]).map((r) => toCard(r, place, coupons));
  const restaurants = cards.filter((r) => r.status !== 'outside');
  const open = new Map(restaurants.map((r) => [r.id, r.isOpen]));
  return {
    restaurants,
    dishes: (dishes as DishHit[]).filter((d) => open.has(d.restaurantId)).map((d) => ({ ...d, restaurantOpen: open.get(d.restaurantId)! })),
    categories: categories as { slug: string; name: string; imageUrl: string }[],
    coupons: coupons.filter((c) => !c.restaurantId || open.has(c.restaurantId)),
  };
}

type Catalog = Awaited<ReturnType<typeof getCatalog>>;

/** Three to suggest when someone's first choice doesn't deliver to them. */
export const nearestOpen = (list: RestaurantCard[]) => list.filter((r) => r.isOpen).sort((a, b) => a.distanceKm! - b.distanceKm!).slice(0, 3);

export const cuisinesOf = (r: Pick<RestaurantCard, 'cuisine'>) => r.cuisine.split(', ');

export function search({ restaurants, dishes, categories }: Pick<Catalog, 'restaurants' | 'dishes' | 'categories'>, f: Filters) {
  const dietOk = (d: DishHit) => (f.diet === 'veg' ? d.isVeg === true : f.diet === 'nonveg' ? d.isVeg === false : f.diet === 'vegan' ? d.isVegan : true);
  const categoryName = Object.fromEntries(categories.map((c) => [c.slug, c.name]));

  const eligible = restaurants.filter(
    (r) =>
      (!f.pureVeg || r.vegType === 'pure_veg') && (!f.rated || (r.averageRating ?? 0) >= 4) && (!f.offers || r.offer) &&
      (!f.fast || r.etaMax <= 30) && (!f.freeDelivery || r.deliveryFee === 0) && (!f.open || r.isOpen) &&
      (!f.cuisine || cuisinesOf(r).includes(f.cuisine)) && (!f.price || PRICE_OK[f.price]!(r.priceForTwo ?? 0)) && (!f.near || r.distanceKm! <= NEAR_KM),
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
    nearest: (a, b) => a.distanceKm! - b.distanceKm!,
    rating: (a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0),
    fastest: (a, b) => a.etaMin - b.etaMin,
    popular: (a, b) => b.orders - a.orders || b.totalReviews - a.totalReviews,
    newest: (a, b) => b.joinedOn.localeCompare(a.joinedOn),
    price: (a, b) => (a.priceForTwo ?? 0) - (b.priceForTwo ?? 0),
  };
  return { restaurants: found.sort((a, b) => Number(b.isOpen) - Number(a.isOpen) || by[f.sort](a, b) || a.distanceKm! - b.distanceKm!), dishes: foundDishes };
}
