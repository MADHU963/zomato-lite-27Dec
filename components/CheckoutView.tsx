'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { send } from '@/lib/client';
import { rupees } from '@/lib/time';
import type { Address, PaymentMethod, Place, User } from '@/lib/types';
import { AddressForm, AddressText } from './AddressForm';
import { useCart, useQuote } from './Cart';
import { Field } from './Field';
import { Icon } from './Icon';
import { Message } from './Message';
import { CHECKOUT_GRID, OrderSummary } from './OrderSummary';
import { PaymentChoice } from './PaymentChoice';
import { draftAddress, usePlace } from './place-context';
import { VerifyNudge } from './VerifyNudge';

/** Starts from an address in the location being browsed. With none, asks for the full address there. */
export function CheckoutView({ user, saved, place: browsing }: { user: User; saved: Address[]; place: Place | null }) {
  const { choose } = usePlace();
  const start = browsing ? saved.find((a) => a.place.localityId === browsing.localityId) : saved[0];
  const cart = useCart();
  const router = useRouter();
  const [addresses, setAddresses] = useState(saved);
  const [addressId, setAddressId] = useState<number | null>(start?.id ?? null);
  const [editing, setEditing] = useState<Address | 'new' | null>(start ? null : 'new');
  // Typed into the location pop-up before signing in. Read after mounting, since only the browser has it.
  const [draft, setDraft] = useState<{ value: ReturnType<typeof draftAddress.read> } | null>(null);
  useEffect(() => setDraft({ value: draftAddress.read() }), []);
  const [name, setName] = useState(user.name);
  const [mobile, setMobile] = useState(user.mobile ?? '');
  const [instructions, setInstructions] = useState('');
  const [contactless, setContactless] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>(user.preferredPayment ?? 'upi');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState('');
  const [placing, setPlacing] = useState(false);
  // One key per checkout, so tapping twice or retrying after a dropped connection makes one order.
  const clientKey = useRef<string | null>(null);
  // Changes when an address is edited, so the distance is priced again.
  const [edits, setEdits] = useState(0);
  const { quote, error, loading, retry } = useQuote(addressId, edits);

  if (cart.ready && !cart.items.length && !placing) {
    return (
      <Message title="Nothing to check out" action={<Link href="/explore" className="btn btn-primary">Find something tasty</Link>}>
        Your cart is empty.
      </Message>
    );
  }
  const couponProblem = quote?.coupon && !quote.coupon.applied ? `${quote.coupon.code}: ${quote.coupon.message}` : null;

  async function place(event: FormEvent) {
    event.preventDefault();
    if (placing || !quote || loading) return;
    if (!addressId) return setFailure('Add a delivery address first.');
    if (editing) return setFailure('Save or cancel the address you are editing first.');
    setPlacing(true);
    setFailure('');
    setErrors({});
    clientKey.current ??= crypto.randomUUID();
    const result = await send<{ number: string; next: string }>('/api/orders', {
      clientKey: clientKey.current, restaurantId: cart.restaurantId, items: cart.items, couponCode: cart.coupon, addressId,
      customerName: name, mobile, instructions, contactless, method, expectedTotal: quote.total,
    });
    if (result.ok) {
      cart.clear();
      return router.replace(result.data.next === 'pay' ? `/orders/${result.data.number}/pay` : `/orders/${result.data.number}?new=1`);
    }
    setPlacing(false);
    // The server refused, so nothing was made with this key. After a lost connection keep it.
    if (result.status) clientKey.current = null;
    setErrors(result.fields);
    setFailure(result.error);
    if (result.status === 409) retry();
  }

  const heading = 'mb-4 text-xl font-semibold';
  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 sm:px-8 sm:pt-8">
      <h1 className="mb-6 text-3xl font-semibold sm:text-4xl">Checkout</h1>
      <form onSubmit={place} noValidate className={CHECKOUT_GRID}>
        <div className="grid gap-6">
          <section className="panel" aria-labelledby="where">
            <h2 id="where" className={heading}>
              Delivery address
            </h2>
            <div className="grid gap-3">
              {addresses.map((a) =>
                editing !== 'new' && editing?.id === a.id ? (
                  <AddressForm
                    key={a.id}
                    address={a}
                    onCancel={() => setEditing(null)}
                    onSaved={(next) => {
                      setAddresses(addresses.map((x) => (x.id === next.id ? next : x)));
                      setAddressId(next.id);
                      setEdits(edits + 1);
                      setEditing(null);
                    }}
                  />
                ) : (
                  <div key={a.id} className="flex items-start gap-2 rounded-xl border border-line pr-2 has-checked:border-brand has-checked:bg-brand-soft">
                    <label className="flex flex-1 cursor-pointer items-start gap-3 p-4">
                      <input type="radio" name="address" checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-1 size-5 accent-brand" />
                      <span className="min-w-0">
                        <span className="block font-semibold">{a.label}</span>
                        <span className="block break-words">
                          <AddressText a={a} />
                        </span>
                      </span>
                    </label>
                    <button type="button" className="link mt-2 min-h-11 px-2" onClick={() => setEditing(a)} aria-label={`Edit ${a.label} address`}>
                      Edit
                    </button>
                  </div>
                ),
              )}
              {editing === 'new' && draft ? (
                <AddressForm
                  near={browsing}
                  draft={draft.value?.localityId === browsing?.localityId ? draft.value : null}
                  onCancel={addresses.length ? () => setEditing(null) : undefined}
                  onSaved={(next) => {
                    setAddresses([next, ...addresses]);
                    setAddressId(next.id);
                    setEditing(null);
                    setFailure('');
                    draftAddress.write(null);
                    setDraft({ value: null });
                  }}
                />
              ) : (
                <button type="button" className="btn btn-sm btn-outline justify-self-start" onClick={() => setEditing('new')}>
                  Add another address
                </button>
              )}
            </div>
          </section>

          <section className="panel" aria-labelledby="who">
            <h2 id="who" className={heading}>
              Your details
            </h2>
            <p className="-mt-3 mb-4 flex items-center gap-1.5 break-words text-veg">
              <Icon name="check" className="size-4" />
              Verified: {[user.mobileVerified && user.mobile, user.emailVerified && user.email].filter(Boolean).join(' and ')}
            </p>
            <div className="mb-4">
              <VerifyNudge user={user} />
            </div>
            <div className="grid gap-4 sm:max-md:grid-cols-2 lg:grid-cols-2">
              <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" error={errors.customerName} />
              <Field label="Mobile number" type="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} autoComplete="tel-national" error={errors.mobile} />
              <div className="sm:max-md:col-span-2 lg:col-span-2">
                <Field label={<>Delivery instructions <span className="font-normal text-muted">(optional)</span></>} value={instructions} onChange={(e) => setInstructions(e.target.value)} maxLength={200} placeholder="For example, ring the second bell" />
              </div>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 sm:max-md:col-span-2 lg:col-span-2">
                <input type="checkbox" checked={contactless} onChange={(e) => setContactless(e.target.checked)} className="size-5 accent-brand" />
                Contactless delivery: leave it at my door
              </label>
            </div>
          </section>

          <section className="panel" aria-labelledby="how">
            <h2 id="how" className={heading}>
              Payment method
            </h2>
            <PaymentChoice value={method} onChange={setMethod} />
            <p className="mt-3 text-sm text-muted">Payments here are a simulation. No money moves, and we never ask for card numbers, CVVs or UPI PINs.</p>
          </section>
        </div>

        <OrderSummary quote={quote} error={error} loading={loading}>
          <div role="alert">
            {(failure || quote?.problem || couponProblem) && <p className="mt-4 rounded-xl border border-error px-4 py-3 text-error">{failure || quote?.problem || couponProblem}</p>}
          </div>
          {couponProblem && (
            <button type="button" className="link min-h-11" onClick={() => cart.setCoupon(null)}>
              Remove the coupon
            </button>
          )}
          {error && (
            <button type="button" className="link min-h-11" onClick={retry}>
              Try again
            </button>
          )}
          {quote?.wrongPlace && addressId && (
            <button type="button" className="btn btn-sm btn-outline mt-3 w-full" onClick={async () => setFailure((await choose({ addressId }, '/explore')) ?? '')}>
              Find restaurants near this address
            </button>
          )}
          <button className="btn btn-primary mt-4 w-full" disabled={placing || loading || !quote || Boolean(quote.problem || couponProblem)}>
            {placing ? 'Placing your order…' : quote ? (method === 'cod' ? `Place order • ${rupees(quote.total)}` : `Continue to pay ${rupees(quote.total)}`) : 'Place order'}
          </button>
          <Link href="/cart" className="btn btn-sm btn-quiet mt-1 w-full">
            Back to cart
          </Link>
        </OrderSummary>
      </form>
    </main>
  );
}
