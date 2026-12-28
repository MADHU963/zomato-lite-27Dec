'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { send } from '@/lib/client';
import { rupees } from '@/lib/time';
import { PAYMENT_METHODS, type PaymentMethod } from '@/lib/types';
import { Icon } from './Icon';
import { PaymentChoice } from './PaymentChoice';

type Screen = 'choose' | 'processing' | 'success' | 'failed' | 'cancelled';

export function PaymentView({ number, total, initial, last }: { number: string; total: number; initial: PaymentMethod; last: Screen }) {
  const router = useRouter();
  const [method, setMethod] = useState<PaymentMethod>(initial);
  const [willPass, setWillPass] = useState(true);
  const [screen, setScreen] = useState<Screen>(last);
  const [error, setError] = useState('');

  async function pay(outcome: 'success' | 'failure' | 'cancel', using = method) {
    setScreen('processing');
    setError('');
    // Long enough to read, like a real payment page.
    const [result] = await Promise.all([send(`/api/orders/${number}/pay`, { method: using, outcome }), new Promise((r) => setTimeout(r, outcome === 'cancel' ? 0 : 1200))]);
    if (!result.ok) {
      setError(result.error);
      setScreen('choose');
      if (result.status === 409) router.replace(`/orders/${number}`);
      return;
    }
    if (using === 'cod') return router.replace(`/orders/${number}?new=1`);
    setScreen(outcome === 'success' ? 'success' : outcome === 'failure' ? 'failed' : 'cancelled');
    if (outcome === 'success') setTimeout(() => router.replace(`/orders/${number}?new=1`), 1500);
  }

  const badge = <p className="mx-auto w-fit rounded-full bg-bee px-4 py-1 text-sm font-bold text-ink">Test payment: no money moves</p>;

  if (screen === 'processing') {
    return (
      <div className="panel py-14 text-center" role="status">
        {badge}
        <span className="mx-auto mt-8 block size-16 animate-spin rounded-full border-6 border-line border-t-brand" />
        <h1 className="mt-6 text-3xl font-semibold">Processing your payment</h1>
        <p className="mt-2 text-lg text-muted">Please keep this page open.</p>
      </div>
    );
  }
  if (screen === 'success') {
    return (
      <div className="panel py-14 text-center" role="status">
        {badge}
        <span className="mx-auto mt-8 grid size-20 animate-pop place-items-center rounded-full bg-veg text-white">
          <Icon name="check" className="size-10" />
        </span>
        <h1 className="mt-6 text-3xl font-semibold">Payment successful</h1>
        <p className="mt-2 mb-6 text-lg text-muted">
          {rupees(total)} paid by {PAYMENT_METHODS[method]}. Taking you to your order.
        </p>
        <Link href={`/orders/${number}?new=1`} replace className="btn btn-primary">
          See my order
        </Link>
      </div>
    );
  }
  if (screen === 'failed' || screen === 'cancelled') {
    return (
      <div className="panel py-10 text-center">
        {badge}
        <span className="mx-auto mt-8 grid size-20 place-items-center rounded-full bg-error text-white">
          <Icon name="close" className="size-10" />
        </span>
        <div role="alert">
          <h1 className="mt-6 text-3xl font-semibold">{screen === 'failed' ? 'Payment failed' : 'Payment cancelled'}</h1>
        </div>
        <p className="mt-2 mb-6 text-lg text-muted">Nothing was charged. Your order is saved, but the restaurant won’t see it until you pay.</p>
        <div className="mx-auto grid max-w-sm gap-3">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setWillPass(true);
              setScreen('choose');
            }}
          >
            Retry payment
          </button>
          <button type="button" className="btn btn-outline" onClick={() => pay('success', 'cod')}>
            Pay cash on delivery instead
          </button>
          <Link href={`/orders/${number}`} className="btn btn-quiet">
            View order
          </Link>
        </div>
      </div>
    );
  }
  return (
    <div className="panel">
      {badge}
      <h1 className="mt-5 text-center text-3xl font-semibold">Pay {rupees(total)}</h1>
      <p className="mb-6 text-center text-muted">Order {number}</p>
      <PaymentChoice value={method} onChange={setMethod} />
      {method !== 'cod' && (
        <fieldset className="mt-6 rounded-xl border border-dashed border-blue bg-blue-soft p-4">
          <legend className="px-1 font-semibold text-blue">Simulation: what should happen?</legend>
          {(
            [
              [true, 'The payment goes through'],
              [false, 'The payment fails'],
            ] as const
          ).map(([value, label]) => (
            <label key={label} className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="radio" name="outcome" checked={willPass === value} onChange={() => setWillPass(value)} className="size-5 accent-brand" />
              {label}
            </label>
          ))}
          <p className="mt-1 text-sm text-muted">A real checkout would open your bank or UPI app here. We never ask for card numbers, CVVs or UPI PINs.</p>
        </fieldset>
      )}
      <div role="alert">{error && <p className="mt-4 text-error">{error}</p>}</div>
      <button type="button" className="btn btn-primary mt-6 w-full" onClick={() => pay(willPass || method === 'cod' ? 'success' : 'failure')}>
        {method === 'cod' ? 'Place order' : `Pay Now • ${rupees(total)}`}
      </button>
      {method !== 'cod' && (
        <button type="button" className="btn btn-sm btn-quiet mt-1 w-full" onClick={() => pay('cancel')}>
          Cancel payment
        </button>
      )}
    </div>
  );
}
