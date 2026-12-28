import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { RestaurantView } from '@/components/RestaurantView';
import { getUser } from '@/lib/auth';
import { deliveryAreas, getCard, getCatalog, nearestOpen } from '@/lib/catalog';
import { listCoupons } from '@/lib/coupons';
import { db } from '@/lib/db';
import { getPlace } from '@/lib/place';
import { getRestaurantPage } from '@/lib/restaurants';
import { parseId } from '@/lib/validation';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

const load = cache(async (rawId: string) => {
  const id = parseId(rawId);
  return id ? getRestaurantPage(id) : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await load((await params).id);
  if (!page) return { title: 'Not found' };
  return { title: `${page.name} menu and reviews`, description: `Menu, offers, ratings and reviews for ${page.name}, ${page.area}.` };
}

export default async function RestaurantPage({ params }: Props) {
  const [page, user, place] = await Promise.all([load((await params).id), getUser(), getPlace()]);
  if (!page) notFound();
  const [card, saved] = await Promise.all([
    getCard(page.id, place),
    user ? db().query('select 1 from user_favourites where user_id = $1 and restaurant_id = $2', [user.id, page.id]) : [],
  ]);
  const outside = card?.status === 'outside' ? place : null;
  const [coupons, servedIn, near] = await Promise.all([card && !outside ? listCoupons(card.cityId) : [], outside ? deliveryAreas(page.id) : [], outside ? getCatalog(outside) : null]);
  const offers = coupons.filter((c) => (!c.restaurantId || c.restaurantId === page.id) && !c.unavailable).sort((a, b) => Number(b.restaurantId !== null) - Number(a.restaurantId !== null));
  return (
    <RestaurantView
      page={page}
      card={card}
      outside={outside}
      offers={offers}
      servedIn={servedIn}
      nearby={near ? nearestOpen(near.restaurants) : []}
      saved={saved.length > 0}
      signedIn={user !== null}
    />
  );
}
