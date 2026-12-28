import { HomeView } from '@/components/HomeView';
import { NeedsLocation } from '@/components/Location';
import { NoRestaurants } from '@/components/NoRestaurants';
import { getUser } from '@/lib/auth';
import { getCatalog } from '@/lib/catalog';
import { getCities } from '@/lib/locations';
import { getPlace } from '@/lib/place';
import { greeting } from '@/lib/time';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [user, place] = await Promise.all([getUser(), getPlace()]);
  if (!place) return <NeedsLocation />;
  const [catalog, cities] = await Promise.all([getCatalog(place), getCities()]);
  if (!catalog.restaurants.length) return <NoRestaurants place={place} cities={cities} />;
  // Only what can be ordered now. In the small hours, when nothing is open, show the rest instead of an empty page.
  const anyOpen = catalog.restaurants.some((r) => r.isOpen);
  const popular = catalog.dishes
    .filter((d) => d.restaurantOpen || !anyOpen)
    .sort((a, b) => b.orders - a.orders || Number(b.isBestseller) - Number(a.isBestseller) || b.ratingCount - a.ratingCount || a.id - b.id);
  // Two dishes at most from one kitchen, so the row shows some variety.
  const seen = new Map<number, number>();
  const mostOrdered = popular
    .filter((d) => {
      const n = (seen.get(d.restaurantId) ?? 0) + 1;
      seen.set(d.restaurantId, n);
      return n <= 2;
    })
    .slice(0, 10);
  const { slug, cravings } = cities.find((c) => c.id === place.cityId)!;
  const offer = catalog.coupons.find((c) => c.cityId && !c.restaurantId && !c.unavailable);
  return (
    <HomeView
      user={user}
      place={place}
      hello={greeting()}
      city={{ slug, cravings }}
      anyOpen={anyOpen}
      restaurants={catalog.restaurants.filter((r) => r.isOpen || !anyOpen)}
      mostOrdered={mostOrdered}
      categories={catalog.categories}
      offer={offer ? { code: offer.code, title: offer.title } : null}
    />
  );
}
