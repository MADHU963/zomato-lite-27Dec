import { Categories } from '@/components/Categories';
import { DishTile } from '@/components/DishTile';
import { Promos } from '@/components/Promos';
import { RestaurantCard } from '@/components/RestaurantCard';
import { SearchBox } from '@/components/SearchBox';
import { Shelf } from '@/components/Shelf';
import { VegSwitch } from '@/components/VegSwitch';
import { getUser } from '@/lib/auth';
import { getCatalog } from '@/lib/catalog';
import { getPlace } from '@/lib/place';
import { greeting } from '@/lib/time';
import type { RestaurantCard as Card } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [user, place] = await Promise.all([getUser(), getPlace()]);
  const { restaurants, dishes, categories } = await getCatalog(place);
  const hello = greeting();
  const top = (list: Card[], by: (a: Card, b: Card) => number) => [...list].sort((a, b) => Number(b.isOpen) - Number(a.isOpen) || by(a, b)).slice(0, 8);
  const cards = (list: Card[]) => list.map((r) => <RestaurantCard key={r.id} r={r} />);
  const near = (a: Card, b: Card) => a.distanceKm - b.distanceKm;
  const popular = [...dishes].sort((a, b) => b.orders - a.orders || Number(b.isBestseller) - Number(a.isBestseller) || b.ratingCount - a.ratingCount || a.id - b.id);
  // Two dishes at most from one kitchen, so the row shows some variety.
  const seen = new Map<number, number>();
  const mostOrdered = popular.filter((d) => {
    const n = (seen.get(d.restaurantId) ?? 0) + 1;
    seen.set(d.restaurantId, n);
    return n <= 2;
  }).slice(0, 10);

  return (
    <main className="bg-gradient-to-b from-sand to-paper to-[42rem]">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 pt-6 *:min-w-0 sm:px-8 sm:pt-8">
        <div className="md:flex md:items-end md:justify-between md:gap-8">
          <div>
            <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">
              {user ? `${hello.slice(0, -1)}, ${user.name.split(' ')[0]}${hello.slice(-1)}` : hello} <span className="text-brand">What are you craving today?</span>
            </h1>
            <p className="mt-1 text-lg text-muted">Discover delicious food around you.</p>
          </div>
          <div className="mt-4 flex gap-3">
            <SearchBox className="min-w-0 flex-1 md:hidden" />
            <VegSwitch on={false} href="/explore?diet=veg" />
          </div>
        </div>
        <Promos />
        <section aria-labelledby="categories">
          <h2 id="categories" className="marked mb-3 text-2xl font-semibold">
            What’s on your mind?
          </h2>
          <Categories categories={categories} />
        </section>
        <Shelf title="Restaurants near you" note={`Distances from ${place.label}`} href="/explore?sort=nearest" width="shelf-card">{cards(top(restaurants, near))}</Shelf>
        <Shelf title="Most ordered dishes" href="/explore?sort=popular" width="shelf-dish">
          {mostOrdered.map((d) => (
            <DishTile key={d.id} dish={d} shop={{ id: d.restaurantId, name: d.restaurantName }} open={d.restaurantOpen} showShop />
          ))}
        </Shelf>
        <Shelf title="Popular restaurants" href="/explore?sort=popular" width="shelf-card">{cards(top(restaurants, (a, b) => b.orders - a.orders || b.totalReviews - a.totalReviews || near(a, b)))}</Shelf>
        <Shelf title="Highest-rated restaurants" href="/explore?sort=rating" width="shelf-card">{cards(top(restaurants, (a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0)))}</Shelf>
        <Shelf title="Pure vegetarian" note="Kitchens that serve only vegetarian food" href="/explore?pureVeg=1" width="shelf-card">{cards(top(restaurants.filter((r) => r.vegType === 'pure_veg'), near))}</Shelf>
        <Shelf title="Best offers near you" href="/explore?offers=1" width="shelf-card">{cards(top(restaurants.filter((r) => r.offer), near))}</Shelf>
        <Shelf title="Fast delivery" note="With you in about 30 minutes or less" href="/explore?fast=1" width="shelf-card">{cards(top(restaurants.filter((r) => r.etaMax <= 30), (a, b) => a.etaMin - b.etaMin))}</Shelf>
        <Shelf title="Newly added restaurants" href="/explore?sort=newest" width="shelf-card">{cards(top(restaurants, (a, b) => b.joinedOn.localeCompare(a.joinedOn)))}</Shelf>
      </div>
    </main>
  );
}
