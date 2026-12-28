import { cleanMobile } from './account.ts';
import { db } from './db.ts';
import { findPlace, placeForPincode } from './locations.ts';
import { distanceKm, isPoint, REACH_KM } from './places.ts';
import type { Address, Place } from './types.ts';
import { cleanName } from './validation.ts';

const ADDRESSES = `
  select a.id, a.label, a.line, a.building, a.landmark, a.contact, a.is_default as "isDefault",
         json_build_object('cityId', c.id, 'city', c.name, 'state', s.name, 'localityId', l.id, 'locality', l.name, 'pincode', coalesce(a.pincode, l.pincode),
                           'lat', a.lat, 'lng', a.lng, 'exact', a.source = 'device') as place
  from user_addresses a join localities l on l.id = a.locality_id join cities c on c.id = l.city_id join states s on s.code = c.state_code
  where a.user_id = $1`;

export async function listAddresses(userId: number) {
  return (await db().query(`${ADDRESSES} order by a.is_default desc, a.id desc`, [userId])) as Address[];
}

export async function getAddress(userId: number, id: number) {
  return ((await db().query(`${ADDRESSES} and a.id = $2`, [userId, id]))[0] as Address) ?? null;
}

type Input = Omit<Address, 'id' | 'place'> & { place: Place };

/** The locality gives the coordinates, unless the customer shared their own from close by. */
export async function parseAddress(b: Record<string, unknown>): Promise<{ fields: Record<string, string> } | { value: Input }> {
  const fields: Record<string, string> = {};
  const text = (key: string, max: number) => {
    const value = typeof b[key] === 'string' ? cleanName(b[key]) : '';
    if (value.length > max) fields[key] = `Keep this to ${max} characters or fewer.`;
    return value;
  };
  const label = text('label', 30);
  const line = text('line', 150);
  const building = text('building', 60);
  const landmark = text('landmark', 60);
  if (!label) fields.label = 'Give this address a name, such as Home or Work.';
  if (line.length < 5) fields.line = 'Enter your house or flat number and street.';
  const contact = b.contact ? cleanMobile(b.contact) : null;
  if (b.contact && !contact) fields.contact = 'Enter a 10-digit Indian mobile number.';

  let place = await findPlace(b.localityId);
  if (!place) fields.localityId = 'Choose your locality.';
  const pincode = typeof b.pincode === 'string' ? b.pincode.replace(/\s/g, '') : '';
  if (!/^[1-9]\d{5}$/.test(pincode)) fields.pincode = 'Enter the 6-digit PIN code.';
  else if (place && pincode !== place.pincode && (await placeForPincode(pincode))?.cityId !== place.cityId) fields.pincode = `That PIN code isn’t in a part of ${place.city} we deliver to.`;
  if (Object.keys(fields).length || !place) return { fields };

  place = { ...place, pincode };
  if (isPoint(b.lat, b.lng)) {
    const shared = { lat: b.lat as number, lng: b.lng as number };
    if (distanceKm(shared, place) <= REACH_KM) place = { ...place, ...shared, exact: true };
  }
  return { value: { label, line, building, landmark, contact, isDefault: b.isDefault === true, place } };
}

/** Adds an address, or changes one when `id` is given. The first address, or one marked so, becomes the default. Null if it isn't theirs. */
export async function saveAddress(userId: number, a: Input, id: number | null): Promise<Address | null> {
  const values = [userId, a.label, a.line, a.building, a.landmark, a.contact, a.place.locality, a.place.cityId, a.place.localityId, a.place.pincode, a.place.lat, a.place.lng, a.place.exact ? 'device' : 'demo'];
  const columns = 'label, line, building, landmark, contact, area, city_id, locality_id, pincode, lat, lng, source';
  const [row] = await db().query(
    id === null
      ? `insert into user_addresses (user_id, ${columns}) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) returning id`
      : `update user_addresses set (${columns}) = ($2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) where user_id = $1 and id = $14 returning id`,
    id === null ? values : [...values, id],
  );
  if (!row) return null;
  await setDefaultAddress(userId, row.id, a.isDefault);
  return getAddress(userId, row.id);
}

/** Without `force`, only fills the gap when there is no default. */
export async function setDefaultAddress(userId: number, id: number, force: boolean) {
  await db().transaction((sql) => [
    sql.query('select 1 from users where id = $1 for update', [userId]),
    sql.query('update user_addresses set is_default = false where user_id = $1 and is_default and $2', [userId, force]),
    sql.query('update user_addresses set is_default = true where user_id = $1 and id = $2 and not exists (select 1 from user_addresses where user_id = $1 and is_default)', [userId, id]),
  ]);
}
