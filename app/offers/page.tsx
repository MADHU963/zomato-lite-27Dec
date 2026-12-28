import type { Metadata } from 'next';
import { NeedsLocation } from '@/components/Location';
import { OffersView } from '@/components/OffersView';
import { getCatalog } from '@/lib/catalog';
import { getPlace } from '@/lib/place';

export const metadata: Metadata = { title: 'Offers and coupons' };
export const dynamic = 'force-dynamic';

export default async function Offers() {
  const place = await getPlace();
  if (!place) return <NeedsLocation title="Offers depend on where you are" />;
  const { coupons } = await getCatalog(place);
  return <OffersView place={place} coupons={coupons} />;
}
