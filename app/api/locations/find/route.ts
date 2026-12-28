import { fail, guardJson, overLimit, tooMany } from '@/lib/http';
import { geocode, placeAt, placeForPincode } from '@/lib/locations';
import { isPoint } from '@/lib/places';

/**
 * Turns shared coordinates, a PIN code or an address into the closest locality we deliver in.
 * Nothing is chosen or stored here: the customer confirms it first.
 */
export const POST = (request: Request) =>
  guardJson(request, async (b) => {
    if (await overLimit(request, 'locate', 60)) return tooMany();
    if (isPoint(b.lat, b.lng)) {
      const found = await placeAt(b.lat as number, b.lng as number);
      return found ? Response.json(found) : fail(404, 'We couldn’t match that location.');
    }
    const q = typeof b.q === 'string' ? b.q.trim().slice(0, 120) : '';
    if (q.length < 2) return fail(400, 'Type a city, locality or PIN code.');
    if (/^[1-9]\d{2}\s?\d{3}$/.test(q)) {
      const place = await placeForPincode(q.replace(/\s/g, ''));
      return place ? Response.json({ place, km: 0, covered: true }) : fail(404, `We don’t deliver to PIN code ${q} yet.`);
    }
    const found = await geocode(q);
    return found?.covered ? Response.json(found) : fail(404, 'We couldn’t find that place in the cities we deliver in.');
  });
