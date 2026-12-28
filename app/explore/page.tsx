import type { Metadata } from 'next';
import { ExploreView } from '@/components/ExploreView';
import { NeedsLocation } from '@/components/Location';
import { NoRestaurants } from '@/components/NoRestaurants';
import { cuisinesOf, deliveryAreas, findOutside, getCatalog, nearestOpen, search } from '@/lib/catalog';
import { parseFilters } from '@/lib/filters';
import { getCities } from '@/lib/locations';
import { getPlace } from '@/lib/place';

export const metadata: Metadata = { title: 'Explore restaurants and dishes' };
export const dynamic = 'force-dynamic';

const DISHES_SHOWN = 12;

export default async function Explore({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const place = await getPlace();
  if (!place) return <NeedsLocation />;
  const catalog = await getCatalog(place);
  if (!catalog.restaurants.length) return <NoRestaurants place={place} cities={await getCities()} />;
  const f = parseFilters(params);
  const { restaurants, dishes } = search(catalog, f);
  const outside = f.q ? await findOutside(f.q, place) : [];
  const missed = !restaurants.length && !dishes.length && outside[0];
  return (
    <ExploreView
      place={place}
      params={Object.fromEntries(Object.entries(params).flatMap(([k, v]) => (typeof v === 'string' && v ? [[k, v]] : [])))}
      filters={f}
      restaurants={restaurants}
      dishes={params.all === '1' ? dishes : dishes.slice(0, DISHES_SHOWN)}
      dishTotal={dishes.length}
      categories={catalog.categories}
      cuisines={[...new Set(catalog.restaurants.flatMap(cuisinesOf))].sort()}
      outside={outside}
      servedIn={missed ? await deliveryAreas(missed.id) : []}
      nearby={missed ? nearestOpen(catalog.restaurants) : []}
    />
  );
}
