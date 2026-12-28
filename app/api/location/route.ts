import { getAddress } from '@/lib/addresses';
import { getUser } from '@/lib/auth';
import { outOfReach } from '@/lib/catalog';
import { fail, guardJson } from '@/lib/http';
import { findPlace, placeForPincode } from '@/lib/locations';
import { savePlace } from '@/lib/place';
import { distanceKm, isPoint, placeName, REACH_KM } from '@/lib/places';
import type { Place } from '@/lib/types';

async function chosen(b: Record<string, unknown>): Promise<Place | null> {
  if (b.addressId !== undefined) {
    const user = await getUser();
    return user && Number.isInteger(b.addressId) ? ((await getAddress(user.id, b.addressId as number))?.place ?? null) : null;
  }
  const locality = await findPlace(b.localityId);
  if (!locality) return null;
  const pin = typeof b.pincode === 'string' && b.pincode !== locality.pincode ? await placeForPincode(b.pincode) : null;
  const pincode = pin?.cityId === locality.cityId ? pin.pincode : locality.pincode;
  const point = { lat: b.lat as number, lng: b.lng as number };
  return isPoint(b.lat, b.lng) && distanceKm(point, locality) <= REACH_KM ? { ...locality, ...point, pincode, exact: true } : { ...locality, pincode };
}

/**
 * Sets where food should go, from a locality or a saved address. When the restaurant in the cart doesn't deliver there,
 * nothing changes until the request comes back with `clearCart`, so the customer always agrees to losing their cart.
 */
export const POST = (request: Request) =>
  guardJson(request, async (b) => {
    const place = await chosen(b);
    if (!place) return fail(400, 'Choose a locality from the list.');
    if (Number.isInteger(b.cartRestaurantId) && b.clearCart !== true) {
      const restaurant = await outOfReach(b.cartRestaurantId as number, place);
      if (restaurant) {
        return Response.json({ error: `${restaurant} doesn’t deliver to ${placeName(place)}.`, cartConflict: { restaurant, place: placeName(place) } }, { status: 409 });
      }
    }
    await savePlace(place);
    return Response.json({ place });
  });
