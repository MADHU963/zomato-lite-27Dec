'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { send } from '@/lib/client';
import { useCart, useQuote } from './Cart';
import { Field, PasswordField } from './Field';
import { Icon } from './Icon';
import { Message } from './Message';
import { CHECKOUT_GRID, OrderSummary } from './OrderSummary';
import { OtpInput, type SentOtp } from './Otp';

/** The first step of checkout for anyone not signed in. New customers get an account; existing ones are signed in. */
export function CheckoutSignIn() {
  const cart = useCart();
  const router = useRouter();
  const { quote, error, loading, retry } = useQuote();
  const [method, setMethod] = useState<'mobile' | 'email'>('mobile');
  const [v, setV] = useState({ mobile: '', email: '', password: '', name: '', otp: '' });
  const [sent, setSent] = useState<(SentOtp & { isNew: boolean }) | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  if (cart.ready && !cart.items.length) {
    return (
      <Message title="Nothing to check out" action={<Link href="/explore" className="btn btn-primary">Find something tasty</Link>}>
        Your cart is empty.
      </Message>
    );
  }
  const set = (key: keyof typeof v, value: string) => {
    setV((old) => ({ ...old, [key]: value }));
    setErrors((old) => ({ ...old, [key]: '' }));
  };
  const bind = (key: 'mobile' | 'email' | 'password' | 'name') => ({ value: v[key], error: errors[key], onChange: (e: { target: { value: string } }) => set(key, e.target.value) });
  const details = method === 'email' ? { method, email: v.email, password: v.password } : { method, mobile: v.mobile };
  const choose = (next: typeof method) => {
    setMethod(next);
    setSent(null);
    setErrors({});
    setFailure('');
  };
  const refused = (result: { error: string; fields: Record<string, string> }) => {
    setErrors(result.fields);
    setFailure(Object.keys(result.fields).length ? '' : result.error);
  };

  async function getCode() {
    const result = await send<{ testOtp: string | null; isNew: boolean }>('/api/auth/checkout', details);
    if (!result.ok) return refused(result);
    setSent({ code: result.data.testOtp, at: Date.now(), isNew: result.data.isNew });
    setErrors({});
    setFailure('');
    set('otp', '');
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFailure('');
    if (sent) {
      const result = await send('/api/auth/checkout', { ...details, name: v.name, otp: v.otp });
      // Stay busy: the page is about to come back with the next steps.
      if (result.ok) return router.refresh();
      refused(result);
    } else {
      await getCode();
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto max-w-6xl px-5 pt-6 sm:px-8 sm:pt-8">
      <h1 className="mb-6 text-3xl font-semibold sm:text-4xl">Checkout</h1>
      <div className={CHECKOUT_GRID}>
        <div className="grid gap-6">
          <section className="panel" aria-labelledby="you">
            <h2 id="you" className="text-xl font-semibold">
              Your details
            </h2>
            <p className="mt-1 mb-5 text-muted">So we can confirm your order. If you’re new, this also creates your account.</p>
            <form onSubmit={submit} noValidate className="grid max-w-lg gap-5">
              {!sent ? (
                <>
                  <div className="grid grid-cols-2 gap-2" role="group" aria-label="Continue with">
                    {(['mobile', 'email'] as const).map((m) => (
                      <button key={m} type="button" aria-pressed={method === m} className={`chip justify-center ${method === m ? 'chip-on' : ''}`} onClick={() => choose(m)}>
                        {m === 'mobile' ? 'Phone number' : 'Email'}
                      </button>
                    ))}
                  </div>
                  {method === 'mobile' ? (
                    <Field key="mobile" label="Phone number" type="tel" inputMode="tel" autoComplete="tel-national" help="We’ll check it with an OTP (one-time password)." {...bind('mobile')} />
                  ) : (
                    <>
                      <Field key="email" label="Email" type="email" autoComplete="email" {...bind('email')} />
                      <div>
                        <PasswordField label="Password" autoComplete="current-password" guide {...bind('password')} />
                        <p className="mt-3 text-sm text-muted">
                          New here? Choose one now. Already have an account? Use your usual password.{' '}
                          <Link href="/forgot-password" className="link inline-block min-h-11 content-center">
                            Forgot password?
                          </Link>
                        </p>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  <p className="text-lg break-words">
                    Verify <strong>{method === 'email' ? v.email : v.mobile}</strong>.{' '}
                    <button type="button" className="link min-h-11" onClick={() => choose(method)}>
                      Change
                    </button>
                  </p>
                  {sent.isNew && <Field label="Full name" autoComplete="name" {...bind('name')} />}
                  <OtpInput sent={sent} value={v.otp} onChange={(otp) => set('otp', otp)} error={errors.otp} onResend={getCode} />
                  {!sent.code && (
                    <button type="button" className="btn btn-sm btn-outline justify-self-start" onClick={() => choose('email')}>
                      Use email and password
                    </button>
                  )}
                </>
              )}
              <div role="alert">{failure && <p className="rounded-xl border border-error px-4 py-3 text-error">{failure}</p>}</div>
              <button className="btn btn-primary" disabled={busy}>
                {busy ? 'One moment…' : sent ? 'Verify and continue' : 'Get OTP'}
              </button>
            </form>
          </section>
          <ul className="grid gap-3" aria-label="Next steps">
            {([['pin', 'Delivery address'], ['bag', 'Payment method']] as const).map(([icon, label]) => (
              <li key={label} className="flex min-h-14 items-center gap-3 rounded-2xl border border-dashed border-line px-5 text-muted">
                <Icon name={icon} />
                <span>
                  <span className="font-semibold">{label}</span>, after you verify your details
                </span>
              </li>
            ))}
          </ul>
        </div>
        <OrderSummary quote={quote} error={error} loading={loading}>
          {quote?.coupon && !quote.coupon.applied && <p className="mt-4 rounded-xl bg-blue-soft px-4 py-3">{quote.coupon.code}: {quote.coupon.message}</p>}
          {error && (
            <button type="button" className="link min-h-11" onClick={retry}>
              Try again
            </button>
          )}
          <Link href="/cart" className="btn btn-sm btn-quiet mt-4 w-full">
            Back to cart
          </Link>
        </OrderSummary>
      </div>
    </main>
  );
}
