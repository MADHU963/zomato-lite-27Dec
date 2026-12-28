'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import type { Coupon } from '@/lib/types';
import { placeName } from '@/lib/places';
import { rupees } from '@/lib/time';
import { Bill } from './Bill';
import { useCart, useQuote } from './Cart';
import { CouponCard } from './CouponCard';
import { Dialog } from './Dialog';
import { ChangeLocation } from './Location';
import { Message } from './Message';
import { usePlace } from './place-context';
import { Photo } from './Photo';
import { Quantity } from './Quantity';
import { VegMark } from './Veg';

export function CartView({ coupons }: { coupons: Coupon[] }) {
  const cart = useCart();
  const { place } = usePlace();
  const { quote, error, loading, retry } = useQuote();
  const [code, setCode] = useState('');
  const [browsing, setBrowsing] = useState(false);

  if (cart.ready && !cart.items.length) {
    return (
      <Message
        title="Your cart is hungry"
        action={
          <Link href="/explore" className="btn btn-primary">
            Find something tasty
          </Link>
        }
      >
        Add a dish and it will wait for you here.
      </Message>
    );
  }
  if (!quote) {
    return (
      <Message title={error ? 'We couldn’t price your cart' : 'Getting your cart…'} action={error ? <button type="button" className="btn btn-primary" onClick={retry}>Try again</button> : null}>
        {error ?? 'Checking the latest prices.'}
      </Message>
    );
  }

  const usable = coupons.filter((c) => !c.unavailable && (!c.restaurantId || c.restaurantId === cart.restaurantId));
  const apply = (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim()) return;
    cart.setCoupon(code.trim().toUpperCase());
    setCode('');
  };
  const blocked = quote.problem;

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 sm:px-8 sm:pt-8">
      <h1 className="text-3xl font-semibold sm:text-4xl">Your cart</h1>
      <p className="mt-1 text-lg text-muted">
        From{' '}
        <Link href={`/restaurant/${quote.restaurant.id}`} className="link roomy">
          {quote.restaurant.name}
        </Link>
        {place && (
          <>
            {' '}
            to <strong className="text-ink">{placeName(place)}</strong> <ChangeLocation className="link min-h-11 px-1">Change</ChangeLocation>
          </>
        )}
      </p>
      <div className="mt-6 grid items-start gap-6 md:grid-cols-[1fr_18rem] lg:grid-cols-[1fr_23rem]">
        <ul className="panel divide-y divide-line py-1 sm:py-2">
          {quote.lines.map((line) => {
            // Shown from the cart, so a tap is felt before the new price arrives.
            const quantity = cart.items.find((i) => i.key === line.key)?.quantity ?? 0;
            if (!quantity) return null;
            return (
              <li key={line.key} className="grid grid-cols-[4.5rem_1fr] gap-4 py-4 sm:max-md:grid-cols-[6rem_1fr] lg:grid-cols-[6rem_1fr]">
                <div className="relative aspect-square overflow-hidden rounded-xl">
                  <Photo src={line.imageUrl} alt="" sizes="96px" />
                </div>
                <div className="min-w-0">
                  <VegMark isVeg={line.isVeg} />
                  <h2 className="font-sans text-lg leading-snug font-semibold">{line.name}</h2>
                  {line.optionLabels.length > 0 && <p className="text-[0.9375rem] text-muted">{line.optionLabels.join(', ')}</p>}
                  <p className="text-[0.9375rem] text-muted">
                    {rupees(line.basePrice)}
                    {line.optionsPrice > 0 && ` + ${rupees(line.optionsPrice)} extras`} each
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <Quantity value={quantity} label={line.name} onLess={() => cart.setQuantity(line.key, quantity - 1)} onMore={() => cart.setQuantity(line.key, quantity + 1)} />
                    <button type="button" className="link min-h-11" onClick={() => cart.setQuantity(line.key, 0)} aria-label={`Remove ${line.name}`}>
                      Remove
                    </button>
                    <span className="ml-auto text-lg font-semibold tabular-nums">{rupees((line.basePrice + line.optionsPrice) * quantity)}</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="grid gap-6 md:sticky md:top-24 short:static">
          <section className="panel" aria-labelledby="coupon">
            <h2 id="coupon" className="mb-3 text-xl font-semibold">
              Coupon
            </h2>
            {quote.coupon ? (
              <div className={`flex items-start justify-between gap-3 rounded-xl px-4 py-3 ${quote.coupon.applied ? 'bg-veg-soft' : 'bg-brand-soft'}`}>
                <p role="status">
                  <strong>{quote.coupon.code}</strong> {quote.coupon.applied ? 'applied.' : 'can’t be used yet.'}
                  <br />
                  {quote.coupon.message}
                </p>
                <button type="button" className="link min-h-11" onClick={() => cart.setCoupon(null)} aria-label={`Remove coupon ${quote.coupon.code}`}>
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={apply} className="flex gap-2">
                <input value={code} onChange={(e) => setCode(e.target.value)} aria-label="Coupon code" placeholder="Coupon code" autoCapitalize="characters" autoComplete="off" maxLength={30} className="field min-w-0 py-2 uppercase placeholder:normal-case" />
                <button className="btn btn-sm btn-outline">Apply</button>
              </form>
            )}
            <button type="button" className="link mt-1 min-h-11" onClick={() => setBrowsing(true)}>
              See available coupons
            </button>
          </section>

          <section className="panel" aria-labelledby="bill" aria-busy={loading}>
            <h2 id="bill" className="mb-2 text-xl font-semibold">
              Bill
            </h2>
            <div className={`transition-opacity duration-150 ${loading ? 'opacity-50' : ''}`}>
              <Bill bill={quote} code={quote.coupon?.code} />
            </div>
            <div role="status">{blocked && <p className="mt-4 rounded-xl bg-blue-soft px-4 py-3">{blocked}</p>}</div>
            {quote.wrongPlace && (
              <div className="mt-3 grid gap-2">
                <ChangeLocation className="btn btn-sm btn-outline" />
                <Link href="/explore" className="btn btn-sm btn-quiet">
                  Explore nearby restaurants
                </Link>
              </div>
            )}
            {error && (
              <p role="alert" className="mt-4 text-error">
                {error}{' '}
                <button type="button" className="link min-h-11" onClick={retry}>
                  Try again
                </button>
              </p>
            )}
            <div className="mt-5 grid gap-2">
              {blocked || loading || error || (quote.coupon && !quote.coupon.applied && !/^Log in/.test(quote.coupon.message)) ? (
                <button type="button" className="btn btn-primary" disabled>
                  {loading ? 'Updating…' : quote.coupon && !quote.coupon.applied && !blocked ? 'Remove the coupon to continue' : 'Proceed to Checkout'}
                </button>
              ) : (
                <Link href="/checkout" className="btn btn-primary">
                  Proceed to Checkout
                </Link>
              )}
              <Link href={`/restaurant/${quote.restaurant.id}#menu`} className="btn btn-sm btn-quiet">
                Continue Shopping
              </Link>
            </div>
          </section>
        </div>
      </div>
      <Dialog open={browsing} onClose={() => setBrowsing(false)} title="Available coupons">
        <ul className="grid gap-4">
          {usable.map((c) => (
            <li key={c.code}>
              <CouponCard coupon={c} onApplied={() => setBrowsing(false)} />
            </li>
          ))}
        </ul>
      </Dialog>
    </main>
  );
}
