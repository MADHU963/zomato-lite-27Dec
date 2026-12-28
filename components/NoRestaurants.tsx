import { distanceKm } from '@/lib/places';
import type { City, Place } from '@/lib/types';
import { ChangeLocation, PlaceChip } from './Location';

/** Nothing delivers to the chosen place: offer the closest areas in the same city instead. */
export function NoRestaurants({ place, cities }: { place: Place; cities: City[] }) {
  const nearby = (cities.find((c) => c.id === place.cityId)?.localities ?? [])
    .filter((l) => l.id !== place.localityId)
    .sort((a, b) => distanceKm(a, place) - distanceKm(b, place))
    .slice(0, 4);
  return (
    <main className="mx-auto max-w-xl px-5 py-14 text-center">
      <img src="/brand/bitebee-mascot.svg" alt="" width={112} height={112} className="mx-auto mb-5" />
      <h1 className="text-3xl font-semibold">We couldn’t find restaurants delivering to this location yet.</h1>
      <p className="mt-3 mb-4 text-lg text-muted">
        Nothing delivers to {place.locality} at the moment. Try an area close by:
      </p>
      <div className="mb-6 flex flex-wrap justify-center gap-2">
        {nearby.map((l) => (
          <PlaceChip key={l.id} localityId={l.id}>
            {l.name}
          </PlaceChip>
        ))}
      </div>
      <ChangeLocation className="btn btn-primary" />
    </main>
  );
}
