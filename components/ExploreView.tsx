'use client';

import Link from 'next/link';
import { NEAR_KM, PRICES, SORTS, type Filters } from '@/lib/filters';
import { placeName } from '@/lib/places';
import type { DishHit, Place, RestaurantCard as Card } from '@/lib/types';
import { Categories } from './Categories';
import { DishTile } from './DishTile';
import { FilterSelect } from './FilterSelect';
import { Icon } from './Icon';
import { ChangeLocation } from './Location';
import { RestaurantCard } from './RestaurantCard';
import { SearchBox } from './SearchBox';
import { Unavailable, type Nearby } from './Unavailable';
import { VegSwitch } from './VegSwitch';

/** A client component for the reasons given in HomeView. */
export function ExploreView({ place, params, filters: f, restaurants, dishes, dishTotal, categories, cuisines, outside, servedIn, nearby }: {
  place: Place;
  /** The page address as it is now. */
  params: Record<string, string>;
  filters: Filters;
  restaurants: Card[];
  dishes: (DishHit & { restaurantOpen: boolean })[];
  dishTotal: number;
  categories: { slug: string; name: string; imageUrl: string }[];
  cuisines: string[];
  /** Matches by name that don't deliver here. */
  outside: Card[];
  servedIn: string[];
  nearby: Nearby[];
}) {
  /** The current address with one filter switched on or off. */
  const toggle = (key: string, value: string, on: boolean) => {
    const next = new URLSearchParams(params);
    if (on) next.delete(key);
    else next.set(key, value);
    if (key === 'pureVeg' && next.get('category') === 'pure-veg') next.delete('category');
    if (key !== 'all') next.delete('all');
    return `/explore?${next}`;
  };
  const taking = restaurants.filter((r) => r.isOpen);
  const resting = restaurants.filter((r) => !r.isOpen);
  const nothing = !restaurants.length && !dishTotal;
  const category = categories.find((c) => c.slug === f.category);
  const cards = (list: Card[]) => (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((r) => (
        <li key={r.id}>
          <RestaurantCard r={r} />
        </li>
      ))}
    </ul>
  );
  const chips: [string, string, string, boolean][] = [
    [`Near me (${NEAR_KM} km)`, 'near', '1', f.near],
    ['Pure Veg', 'pureVeg', '1', f.pureVeg],
    ['Non-veg food', 'diet', 'nonveg', f.diet === 'nonveg'],
    ['Vegan', 'diet', 'vegan', f.diet === 'vegan'],
    ['Rated 4.0+', 'rated', '1', f.rated],
    ['Open now', 'open', '1', f.open],
    ['Under 30 min', 'fast', '1', f.fast],
    ['Free delivery', 'freeDelivery', '1', f.freeDelivery],
    ['Offers', 'offers', '1', f.offers],
  ];
  const anyFilter = Boolean(f.q || f.category || f.diet || f.cuisine || f.price || chips.some(([, , , on]) => on));
  const showDishes = Boolean(f.q || f.category || f.diet) && dishTotal > 0;
  const title = f.q ? `Results for “${f.q}”` : (category?.name ?? (f.pureVeg ? 'Pure vegetarian restaurants' : 'Explore'));

  return (
    <main className="mx-auto max-w-7xl px-5 pt-6 *:min-w-0 sm:px-8 sm:pt-8">
      <div className="md:flex md:items-end md:justify-between md:gap-8">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold break-words sm:text-4xl">{title}</h1>
          <p className="mt-1 text-lg text-muted" role="status">
            {restaurants.length} {restaurants.length === 1 ? 'restaurant' : 'restaurants'}
            {showDishes && ` and ${dishTotal} ${dishTotal === 1 ? 'dish' : 'dishes'}`} delivering to {placeName(place)}
          </p>
        </div>
        <div className="mt-4 flex shrink-0 gap-3">
          <SearchBox query={f.q} className="min-w-0 flex-1 md:hidden" />
          <VegSwitch on={f.diet === 'veg'} href={toggle('diet', 'veg', f.diet === 'veg')} />
        </div>
      </div>
      <div className="mt-6">
        <Categories categories={categories} active={f.pureVeg && !f.category ? 'pure-veg' : f.category} />
      </div>
      <div className="shelf mt-2 gap-2 pb-4 md:flex-wrap" role="group" aria-label="Filters">
        {chips.map(([label, key, value, on]) => (
          <Link key={label} href={toggle(key, value, on)} scroll={false} aria-current={on ? 'true' : undefined} className={`chip ${on ? 'chip-on' : ''}`}>
            {on && <Icon name="check" className="size-4" />}
            {label}
          </Link>
        ))}
      </div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:gap-3">
          <FilterSelect label="Sort by" name="sort" options={SORTS} value={f.sort} />
          <FilterSelect label="Cuisine" name="cuisine" any="Any cuisine" options={Object.fromEntries(cuisines.map((c) => [c, c]))} value={f.cuisine} />
          <FilterSelect label="Price for two" name="price" any="Any price" options={PRICES} value={f.price} />
        </div>
        {anyFilter && (
          <Link href="/explore" className="link flex min-h-11 items-center">
            Clear all filters
          </Link>
        )}
      </div>

      {nothing && (
        <div className="panel mx-auto max-w-xl py-10 text-center">
          <img src="/brand/bitebee-mascot.svg" alt="" width={96} height={96} className="mx-auto" />
          <h2 className="mt-4 text-2xl font-semibold">
            {outside[0] ? `${outside[0].name} doesn’t deliver to ${place.locality}` : f.q ? 'We couldn’t find this restaurant on BiteBee yet.' : 'Nothing matches those filters'}
          </h2>
          <p className="mt-2 mb-6 text-lg text-muted">
            {outside[0] ? 'We have other delicious restaurants available near you.' : f.q ? `No restaurant or dish near ${place.locality} matches “${f.q}”. Check the spelling, or try a dish like biryani or dosa.` : 'Remove a filter, or choose a different location.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/explore" className="btn btn-primary">
              Explore nearby restaurants
            </Link>
            <ChangeLocation />
          </div>
        </div>
      )}
      {nothing && outside[0] && <Unavailable key={`${outside[0].id} ${place.localityId}`} restaurant={outside[0]} place={place} servedIn={servedIn} nearby={nearby} />}
      {taking.length > 0 && (
        <section aria-label="Restaurants">
          <h2 className="mb-4 text-2xl font-semibold">Taking orders now</h2>
          {cards(taking)}
        </section>
      )}
      {resting.length > 0 && (
        <section aria-label="Not taking orders" className="mt-12 first:mt-0">
          <h2 className="mb-1 text-2xl font-semibold">Not taking orders right now</h2>
          <p className="mb-4 text-muted">They deliver to {place.locality}, but not at the moment.</p>
          {cards(resting)}
        </section>
      )}
      {showDishes && (
        <section aria-label="Dishes" className="mt-12">
          <h2 className="mb-4 text-2xl font-semibold">Dishes</h2>
          <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {dishes.map((d) => (
              <li key={d.id}>
                <DishTile dish={d} shop={{ id: d.restaurantId, name: d.restaurantName }} open={d.restaurantOpen} showShop row />
              </li>
            ))}
          </ul>
          {dishes.length < dishTotal && (
            <Link href={toggle('all', '1', false)} scroll={false} className="btn btn-outline mt-6 w-full">
              Show all {dishTotal} dishes
            </Link>
          )}
        </section>
      )}
      {outside.length > 0 && (
        <section aria-label="Outside your delivery area" className="mt-12">
          <h2 className="mb-1 text-2xl font-semibold">Not delivering to you yet</h2>
          <p className="mb-4 text-muted">These match “{f.q}”, but don’t deliver to {placeName(place)}.</p>
          {cards(outside)}
        </section>
      )}
    </main>
  );
}
