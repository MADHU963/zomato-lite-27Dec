'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { send } from '@/lib/client';
import { STATUS, STEP_NOTE } from '@/lib/order-text';
import { dateTime, rupees, timeOnly } from '@/lib/time';
import { ORDER_STEPS, PAYMENT_METHODS, type Order, type OrderStep } from '@/lib/types';
import { Bill } from './Bill';
import { useCart } from './Cart';
import { Dialog } from './Dialog';
import { Icon, type IconName } from './Icon';
import { Photo } from './Photo';
import { ReorderButton } from './ReorderButton';
import { RouteMap } from './RouteMap';
import { VegMark } from './Veg';

const ICONS: Record<OrderStep, IconName> = { placed: 'orders', accepted: 'shop', preparing: 'pot', ready: 'bag', picked_up: 'bag', out_for_delivery: 'bike', delivered: 'home' };
const PAYMENT = { pending: 'Not paid yet', paid: 'Paid', failed: 'Payment failed', cancelled: 'Not charged', refunded: 'Refunded (simulated)' };

export function OrderView({ order, isNew }: { order: Order; isNew: boolean }) {
  const router = useRouter();
  const { toast } = useCart();
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const at = ORDER_STEPS.indexOf(order.status as OrderStep);
  const tracking = at >= 0;
  const arriving = order.status === 'out_for_delivery';
  const active = tracking && order.status !== 'delivered';

  const act = useCallback(
    async (action: 'advance' | 'cancel', done: string) => {
      setBusy(true);
      const result = await send(`/api/orders/${order.number}/${action}`, { from: order.status });
      setBusy(false);
      if (!result.ok) {
        toast(result.error);
        setAuto(false);
      } else toast(done);
      router.refresh();
    },
    [order.number, order.status, router, toast],
  );

  // Plays the simulation up to the door. The customer confirms the last step.
  useEffect(() => {
    if (!auto) return;
    if (!active || arriving) return setAuto(false);
    const timer = setTimeout(() => act('advance', STATUS[ORDER_STEPS[at + 1]!]), 3000);
    return () => clearTimeout(timer);
  }, [auto, active, arriving, at, act]);

  const expected = order.placedAt && new Date(new Date(order.placedAt).getTime() + order.etaMinutes * 60_000);
  const times = Object.fromEntries(order.events.map((e) => [e.status, e.at]));

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 sm:px-8 sm:pt-8">
      {isNew && order.status === 'placed' ? (
        <div className="mb-6 flex animate-rise items-center gap-4 rounded-2xl bg-veg-soft p-5">
          <img src="/brand/bitebee-mascot.svg" alt="" width={72} height={72} />
          <div>
            <h1 className="text-2xl font-semibold sm:text-3xl">Order confirmed!</h1>
            <p className="text-lg">
              {order.restaurant.name} has order <strong>{order.number}</strong>.
            </p>
          </div>
        </div>
      ) : (
        <>
          <h1 className="text-3xl font-semibold sm:text-4xl">{STATUS[order.status]}</h1>
          <p className="mt-1 mb-6 text-lg text-muted">Order {order.number}</p>
        </>
      )}

      <div className="grid items-start gap-6 md:grid-cols-[1fr_18rem] lg:grid-cols-[1fr_24rem]">
        <div className="grid gap-6">
          {order.status === 'payment_pending' && (
            <section className="panel">
              <p className="mb-4 text-lg">
                {order.paymentStatus === 'failed' ? 'Your last payment failed. ' : order.paymentStatus === 'cancelled' ? 'You cancelled the payment. ' : ''}
                The restaurant will see this order once it’s paid.
              </p>
              <Link href={`/orders/${order.number}/pay`} className="btn btn-primary">
                Complete payment
              </Link>
            </section>
          )}
          {order.status === 'cancelled' && (
            <section className="panel">
              <p className="text-lg">This order was cancelled{times.cancelled ? ` on ${dateTime.format(new Date(times.cancelled))}` : ''}. {order.paymentStatus === 'refunded' ? 'The simulated payment has been refunded.' : 'Nothing was charged.'}</p>
              <ReorderButton order={order} className="btn btn-primary mt-4" />
            </section>
          )}

          {order.status === 'delivered' && (
            <section className="panel flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">{order.reviewed ? 'Thanks for your review' : 'How was your BiteBee experience?'}</h2>
                <p className="text-muted">{order.reviewed ? 'It’s on the restaurant’s page with a verified order badge.' : 'Rate each dish you ordered.'}</p>
              </div>
              <div className="flex gap-3">
                <ReorderButton order={order} />
                <Link href={order.reviewed ? `/restaurant/${order.restaurant.id}#reviews` : `/orders/${order.number}/review`} className="btn btn-sm btn-primary">
                  {order.reviewed ? 'See reviews' : 'Write a review'}
                </Link>
              </div>
            </section>
          )}

          {tracking && (
            <section className="panel" aria-labelledby="progress">
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="progress" className="text-xl font-semibold">
                  Order progress
                </h2>
                {active && expected && <p className="font-semibold">Expected by {timeOnly.format(expected)}</p>}
              </div>
              <RouteMap step={order.status as OrderStep} restaurant={order.restaurant.name} home={order.addressLabel} />
              <ol>
                {ORDER_STEPS.map((step, i) => {
                  const done = i < at || order.status === 'delivered';
                  const now = i === at && !done;
                  return (
                    <li key={step} aria-current={now ? 'step' : undefined} className="relative flex gap-4 pb-5 last:pb-0">
                      {i < ORDER_STEPS.length - 1 && <span className={`absolute top-10 bottom-0 left-[19px] w-0.5 ${i < at ? 'bg-veg' : 'bg-line'}`} />}
                      <span className={`grid size-10 shrink-0 place-items-center rounded-full ${done ? 'bg-veg text-white' : now ? 'animate-pop bg-brand text-white' : 'bg-sand text-muted'}`}>
                        <Icon name={done ? 'check' : ICONS[step]} />
                      </span>
                      <span className={`pt-1.5 ${i > at ? 'text-muted' : ''}`}>
                        <span className="flex flex-wrap items-baseline gap-x-3">
                          <span className="font-semibold">{STATUS[step]}</span>
                          {times[step] && <span className="text-sm text-muted">{timeOnly.format(new Date(times[step]))}</span>}
                        </span>
                        {(now || (step === 'delivered' && done)) && <span className="block">{STEP_NOTE[step]}</span>}
                      </span>
                    </li>
                  );
                })}
              </ol>
              {active && (
                <div className="mt-6 rounded-xl border border-dashed border-blue bg-blue-soft p-4">
                  <p className="font-semibold text-blue">Delivery simulation</p>
                  <p className="mb-3 text-[0.9375rem]">There’s no real restaurant or rider, so you move this order along yourself.</p>
                  <div className="flex flex-wrap gap-3">
                    <button type="button" className="btn btn-sm btn-primary" disabled={busy || auto} onClick={() => act('advance', STATUS[ORDER_STEPS[at + 1]!])}>
                      {arriving ? 'Confirm I received it' : 'Simulate next step'}
                    </button>
                    {!arriving && (
                      <button type="button" className="btn btn-sm btn-outline gap-2" onClick={() => setAuto(!auto)}>
                        <Icon name={auto ? 'pause' : 'play'} className="size-4" />
                        {auto ? 'Pause' : 'Play it for me'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          {['payment_pending', 'placed', 'accepted'].includes(order.status) && (
            <button type="button" className="btn btn-sm btn-quiet justify-self-start" onClick={() => setConfirming(true)} disabled={busy}>
              Cancel this order
            </button>
          )}
        </div>

        <div className="grid gap-6">
          <section className="panel" aria-labelledby="items">
            <h2 id="items" className="text-xl font-semibold">
              <Link href={`/restaurant/${order.restaurant.id}`} className="roomy hover:underline">
                {order.restaurant.name}
              </Link>
            </h2>
            <ul className="mt-3 mb-3 grid gap-3 border-b border-line pb-4">
              {order.items.map((item, i) => (
                <li key={i} className="grid grid-cols-[3rem_1fr_auto] items-start gap-3">
                  <span className="relative size-12 overflow-hidden rounded-lg">
                    <Photo src={item.imageUrl} alt="" sizes="48px" />
                  </span>
                  <span>
                    <VegMark isVeg={item.isVeg} /> {item.quantity} × {item.name}
                    {item.optionLabels.length > 0 && <span className="block text-sm text-muted">{item.optionLabels.join(', ')}</span>}
                  </span>
                  <span className="tabular-nums">{rupees(item.unitPrice * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <Bill bill={order} code={order.couponCode} />
            <p className="mt-3 text-muted">
              {PAYMENT_METHODS[order.paymentMethod]} • {order.paymentMethod === 'cod' && order.paymentStatus === 'pending' ? `Pay ${rupees(order.total)} on delivery` : PAYMENT[order.paymentStatus]}
            </p>
          </section>
          <section className="panel" aria-labelledby="to">
            <h2 id="to" className="text-xl font-semibold">
              Delivering to {order.addressLabel}
            </h2>
            <p className="mt-2 break-words">
              {order.customerName}, {order.mobile}
              <br />
              {[order.addressLine, order.addressArea, order.addressCity].filter(Boolean).join(', ')} {order.addressPincode}
            </p>
            <p className="mt-2 text-muted">
              {order.distanceKm.toLocaleString('en-IN')} km from the restaurant
              {order.contactless && ' • Contactless delivery'}
            </p>
            {order.instructions && <p className="mt-2 break-words">“{order.instructions}”</p>}
          </section>
        </div>
      </div>

      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Cancel this order?"
        footer={
          <div className="flex gap-3">
            <button type="button" className="btn btn-sm btn-quiet flex-1" onClick={() => setConfirming(false)}>
              Keep order
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary flex-1"
              onClick={() => {
                setConfirming(false);
                act('cancel', 'Order cancelled');
              }}
            >
              Cancel order
            </button>
          </div>
        }
      >
        <p className="text-muted">You can cancel until the kitchen starts cooking. {order.paymentStatus === 'paid' ? 'The simulated payment will be refunded.' : 'Nothing will be charged.'}</p>
      </Dialog>
    </main>
  );
}
