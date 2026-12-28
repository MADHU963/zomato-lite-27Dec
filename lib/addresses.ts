import { db } from './db.ts';
import { DEMO_AREAS, isPoint } from './places.ts';
import type { Address } from './types.ts';
import { cleanName } from './validation.ts';

const COLUMNS = 'id, label, line, area, lat, lng, source';

export async function listAddresses(userId: number) {
  return (await db().query(`select ${COLUMNS} from user_addresses where user_id = $1 order by id desc`, [userId])) as Address[];
}

export async function getAddress(userId: number, id: number) {
  return ((await db().query(`select ${COLUMNS} from user_addresses where user_id = $1 and id = $2`, [userId, id]))[0] as Address) ?? null;
}

/** The area gives the coordinates, unless the browser shared the customer's own. */
export function parseAddress(b: Record<string, unknown>): { error: string } | { value: Omit<Address, 'id'> } {
  const line = typeof b.line === 'string' ? cleanName(b.line) : '';
  if (b.label !== 'Home' && b.label !== 'Work' && b.label !== 'Other') return { error: 'Choose Home, Work or Other.' };
  if (line.length < 5 || line.length > 200) return { error: 'Enter your house number and street (5 to 200 characters).' };
  if (b.source === 'device') {
    if (!isPoint(b.lat, b.lng)) return { error: 'We couldn’t read your location. Choose an area instead.' };
    return { value: { label: b.label, line, area: 'My location', lat: b.lat as number, lng: b.lng as number, source: 'device' } };
  }
  const area = DEMO_AREAS.find((a) => a.label === b.area);
  if (!area) return { error: 'Choose your area.' };
  return { value: { label: b.label, line, area: area.label, lat: area.lat, lng: area.lng, source: 'demo' } };
}
