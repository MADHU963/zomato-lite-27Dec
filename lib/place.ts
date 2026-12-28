import { cookies } from 'next/headers';
import { cache } from 'react';
import { getUser } from './auth.ts';
import { db } from './db.ts';
import { findPlace, placeAt } from './locations.ts';
import { isPoint } from './places.ts';
import type { Place } from './types.ts';

export const PLACE_COOKIE = 'bb_place';

async function fromCookie(text: string | undefined): Promise<Place | null> {
  let p;
  try {
    p = JSON.parse(text ?? '');
  } catch {
    return null;
  }
  const point = isPoint(p?.lat, p?.lng) ? { lat: p.lat as number, lng: p.lng as number } : undefined;
  if (Number.isInteger(p?.l)) return findPlace(p.l, { ...point, pincode: /^\d{6}$/.test(p.p) ? p.p : undefined });
  // Chosen before there were cities.
  const near = point && (await placeAt(point.lat, point.lng));
  return near?.covered ? near.place : null;
}

/**
 * Where the customer wants delivery: what they chose on this browser, else what their account remembers, else their
 * default address. Null until they tell us; nothing is guessed.
 */
export const getPlace = cache(async (): Promise<Place | null> => {
  const chosen = await fromCookie((await cookies()).get(PLACE_COOKIE)?.value);
  if (chosen) return chosen;
  const user = await getUser();
  if (!user) return null;
  const [saved] = await db().query(
    `select place_locality_id as l, place_lat as lat, place_lng as lng, 0 as rank from users where id = $1 and place_locality_id is not null
     union all select locality_id, lat, lng, 1 from user_addresses where user_id = $1 and is_default and locality_id is not null
     order by rank limit 1`,
    [user.id],
  );
  return saved ? findPlace(saved.l, isPoint(saved.lat, saved.lng) ? { lat: saved.lat, lng: saved.lng } : undefined) : null;
});

/** Remembers the choice on this browser and, for someone signed in, on their account. */
export async function savePlace(place: Place) {
  const known = await findPlace(place.localityId);
  const point = place.exact ? { lat: place.lat, lng: place.lng } : {};
  (await cookies()).set(PLACE_COOKIE, JSON.stringify({ l: place.localityId, ...point, ...(place.pincode !== known?.pincode && { p: place.pincode }) }), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 180 * 86400,
  });
  const user = await getUser();
  if (user) await db().query('update users set place_locality_id = $2, place_lat = $3, place_lng = $4 where id = $1', [user.id, place.localityId, point.lat ?? null, point.lng ?? null]);
}
