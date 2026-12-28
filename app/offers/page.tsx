import type { Metadata } from 'next';
import { CouponCard } from '@/components/CouponCard';
import { listCoupons } from '@/lib/coupons';
import type { Coupon } from '@/lib/types';

export const metadata: Metadata = { title: 'Offers and coupons' };
export const dynamic = 'force-dynamic';

export default async function Offers() {
  const coupons = await listCoupons();
  const ended = (c: Coupon) => new Date(c.expiresAt) <= new Date();
  const live = coupons.filter((c) => !ended(c));
  const groups: [string, Coupon[]][] = [
    ['Your first order', live.filter((c) => c.firstOrderOnly)],
    ['Every restaurant', live.filter((c) => !c.firstOrderOnly && !c.restaurantId)],
    ['Restaurant offers', live.filter((c) => c.restaurantId)],
    ['Recently ended', coupons.filter(ended)],
  ];
  return (
    <main className="mx-auto max-w-7xl px-5 pt-6 sm:px-8 sm:pt-8">
      <h1 className="text-3xl font-semibold sm:text-4xl">Offers</h1>
      <p className="mt-1 max-w-prose text-lg text-muted">Apply a coupon here or in your cart. One coupon can be used per order, and your cart checks it before you pay.</p>
      <div className="mt-8 grid gap-10">
        {groups
          .filter(([, list]) => list.length)
          .map(([title, list]) => (
            <section key={title} aria-label={title}>
              <h2 className="mb-4 text-2xl font-semibold">{title}</h2>
              <ul className="grid gap-5 *:scroll-mt-24 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((c) => (
                  <li key={c.code}>
                    <CouponCard coupon={c} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
    </main>
  );
}
