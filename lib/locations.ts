import { db } from './db.ts';
import { nearestLocality, REACH_KM, toPlace } from './places.ts';
import type { City, Place } from './types.ts';

let loaded: { at: number; cities: Promise<City[]> } | undefined;

/** Every supported city with its localities. Kept in memory for five minutes, since it rarely changes. */
export function getCities(): Promise<City[]> {
  if (!loaded || Date.now() - loaded.at > 300_000) {
    const cities = db().query(
      `select c.id, c.slug, c.name, s.name as state, c.other_names as "otherNames", c.cravings,
              (select count(*)::int from restaurants r where r.city_id = c.id and r.listed) as restaurants,
              (select json_agg(json_build_object('id', l.id, 'name', l.name, 'pincode', l.pincode, 'landmarks', l.landmarks, 'lat', l.lat, 'lng', l.lng) order by l.name)
               from localities l where l.city_id = c.id) as localities
       from cities c join states s on s.code = c.state_code where c.is_supported order by c.name`,
    ).then((rows) => rows as City[]);
    loaded = { at: Date.now(), cities };
    // Don't keep a failure.
    cities.catch(() => (loaded = undefined));
  }
  return loaded.cities;
}

export async function findPlace(localityId: unknown, exact?: { lat?: number; lng?: number; pincode?: string }): Promise<Place | null> {
  for (const city of await getCities()) {
    const locality = city.localities.find((l) => l.id === localityId);
    if (locality) return toPlace(city, locality, exact);
  }
  return null;
}

/** The locality closest to a shared location. `km` is how far away it is. */
export async function placeAt(lat: number, lng: number) {
  const best = nearestLocality(await getCities(), { lat, lng });
  if (!best) return null;
  return { place: toPlace(best.city, best.locality, { lat, lng }), km: best.km, covered: best.km <= REACH_KM };
}

export async function placeForPincode(code: string): Promise<Place | null> {
  const [row] = await db().query('select locality_id, lat, lng from pincodes where code = $1', [code]);
  return row ? findPlace(row.locality_id, { lat: row.lat, lng: row.lng, pincode: code }) : null;
}

/**
 * Looks up free text with Google's geocoder when a key is configured, for addresses our own list doesn't know.
 * Without a key the app still works from its own localities, landmarks and PIN codes.
 */
export async function geocode(text: string) {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return null;
  const url = `https://maps.googleapis.com/maps/api/geocode/json?${new URLSearchParams({ address: text, components: 'country:IN', key })}`;
  const data = await fetch(url, { signal: AbortSignal.timeout(5000) }).then((r) => r.json()).catch(() => null);
  const point = data?.results?.[0]?.geometry?.location;
  return point ? placeAt(point.lat, point.lng) : null;
}
