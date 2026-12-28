import { matches } from './match.ts';
import type { City, Locality, Place } from './types.ts';

// Rules about places that the browser and the server share. The list of cities itself comes from the database.

/** A shared location this far from every locality we know is outside the areas we deliver in. */
export const REACH_KM = 10;

const rad = (deg: number) => (deg * Math.PI) / 180;
interface Point {
  lat: number;
  lng: number;
}

/** Straight-line distance, to 100 m. */
export function distanceKm(a: Point, b: Point) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

export function isPoint(lat: unknown, lng: unknown): boolean {
  return typeof lat === 'number' && typeof lng === 'number' && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

export const placeName = (p: Pick<Place, 'locality' | 'city'>) => `${p.locality}, ${p.city}`;

export interface ServiceArea {
  localityId: number | null;
  pincode: string | null;
  radiusKm: number | null;
}

/** The one rule for whether a restaurant delivers somewhere. Listings, prices and orders all ask it. */
export const serves = (r: Point & { cityId: number; areas: ServiceArea[] }, place: Place) =>
  r.cityId === place.cityId &&
  r.areas.some((a) => a.localityId === place.localityId || (a.pincode !== null && a.pincode === place.pincode) || (a.radiusKm !== null && distanceKm(r, place) <= a.radiusKm));

export function toPlace(city: City, l: Locality, exact?: { lat?: number; lng?: number; pincode?: string }): Place {
  const pinned = exact?.lat !== undefined && exact.lng !== undefined;
  return {
    cityId: city.id, city: city.name, state: city.state, localityId: l.id, locality: l.name, pincode: exact?.pincode ?? l.pincode,
    lat: pinned ? exact.lat! : l.lat, lng: pinned ? exact.lng! : l.lng, exact: pinned,
  };
}

export function nearestLocality(cities: City[], point: Point) {
  let best: { city: City; locality: Locality; km: number } | null = null;
  for (const city of cities) {
    for (const locality of city.localities) {
      const km = distanceKm(point, locality);
      if (!best || km < best.km) best = { city, locality, km };
    }
  }
  return best;
}

/** Finds cities and localities by name, former name, landmark, state or PIN code, best first. */
export function searchPlaces(cities: City[], query: string, limit = 12) {
  const q = query.trim();
  if (q.length < 2) return { cities: [], localities: [] };
  const localities = cities.flatMap((city) =>
    city.localities.flatMap((locality) => {
      const where = [city.name, city.otherNames, city.state];
      if (!matches(q, locality.name, locality.landmarks, locality.pincode, ...where)) return [];
      const own = matches(q.split(/[\s,]+/)[0]!, locality.name);
      const score = matches(q, ...where) ? 3 : own ? 0 : matches(q, locality.name, ...where) ? 1 : 2;
      return [{ city, locality, score }];
    }),
  );
  return {
    cities: cities.filter((c) => matches(q, c.name, c.otherNames, c.state)),
    localities: localities.sort((a, b) => a.score - b.score).slice(0, limit),
  };
}
