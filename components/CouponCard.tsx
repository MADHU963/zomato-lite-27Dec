'use client';

import { useRouter } from 'next/navigation';
import type { Coupon } from '@/lib/types';
import { dateOnly, rupees } from '@/lib/time';
import { useCart } from './Cart';

/** "Apply" keeps the code with the cart; the cart then checks every rule and says if one isn't met. */
export function CouponCard({ coupon: c, onApplied }: { coupon: Coupon; onApplied?: () => void }) {
  const cart = useCart();
  const router = useRouter();
  const applied = cart.coupon === c.code;
  const facts = [
    c.minOrder ? `Minimum order ${rupees(c.minOrder)}` : 'No minimum order',
    c.maxDiscount && `Maximum discount ${rupees(c.maxDiscount)}`,
    c.firstOrderOnly && 'First order only',
    c.weekendOnly && 'Saturday and Sunday only',
    c.restaurantName ? `Only at ${c.restaurantName}` : 'Every restaurant',
    c.cityName && `Only in ${c.cityName}`,
    c.customerLimit && `Up to ${c.customerLimit} ${c.customerLimit === 1 ? 'use' : 'uses'} for each customer`,
    `Valid until ${dateOnly.format(new Date(new Date(c.expiresAt).getTime() - 1000))}`,
  ].filter(Boolean);

  async function copy() {
    try {
      await navigator.clipboard.writeText(c.code);
      cart.toast(`${c.code} copied`);
    } catch {
      cart.toast(`Couldn’t copy. The code is ${c.code}`);
    }
  }
  function apply() {
    cart.setCoupon(c.code);
    if (onApplied) return onApplied();
    if (cart.count) return router.push('/cart');
    cart.toast(`${c.code} is ready. Add some food to use it.`);
    if (c.restaurantId) router.push(`/restaurant/${c.restaurantId}`);
  }

  return (
    <article id={c.code} className={`flex h-full flex-col rounded-2xl border border-dashed p-5 ${c.unavailable ? 'border-field bg-paper' : 'border-pink-deep bg-brand-soft'}`}>
      <h3 className="text-xl leading-snug font-semibold">{c.title}</h3>
      <p className="mt-2 self-start rounded-md bg-bee px-2.5 py-1 font-mono text-base font-bold tracking-wider">{c.code}</p>
      <ul className="mt-3 grid gap-0.5 text-[0.9375rem]">
        {facts.map((fact) => (
          <li key={String(fact)}>{fact}</li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-muted">{c.terms}</p>
      <div className="mt-auto pt-4">
        {c.unavailable ? (
          <p className="flex min-h-11 items-center font-semibold text-muted">{c.unavailable}</p>
        ) : (
          <div className="flex gap-2">
            <button type="button" className="btn btn-sm btn-outline flex-1 px-2" onClick={copy}>
              Copy code
            </button>
            <button type="button" className="btn btn-sm btn-primary flex-1 px-2" onClick={apply} aria-disabled={applied && !cart.count}>
              {applied ? (cart.count ? 'View in cart' : 'Ready to use') : 'Apply coupon'}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
