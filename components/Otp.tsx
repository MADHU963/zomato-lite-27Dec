'use client';

import { useEffect, useState } from 'react';
import { Field } from './Field';

/** What the API answers when it issues a code. */
export interface OtpReply {
  /** The contact, mostly hidden. */
  to: string;
  /** Nothing was really sent: test mode. */
  test: boolean;
  testOtp?: string | null;
}
export interface SentOtp extends OtpReply {
  at: number;
}
export const toSent = (reply: OtpReply): SentOtp => ({ ...reply, at: Date.now() });

export function OtpInput({ sent, value, onChange, error, onResend, label = '6-digit OTP' }: { sent: SentOtp; value: string; onChange: (value: string) => void; error?: string; onResend: () => Promise<void>; label?: string }) {
  const [now, setNow] = useState(sent.at);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [sent]);
  const wait = Math.max(0, Math.ceil((sent.at + 30_000 - now) / 1000));

  return (
    <div className="grid gap-4">
      {!sent.test ? (
        <p role="status" className="rounded-xl bg-veg-soft px-4 py-3">
          Verification code sent to <strong>{sent.to}</strong>. It expires in 5 minutes.
        </p>
      ) : sent.testOtp ? (
        <div className="rounded-xl border border-dashed border-blue bg-blue-soft px-4 py-3">
          <p className="font-semibold text-blue">Test mode: OTP for {sent.to}</p>
          <p className="my-1 font-mono text-3xl font-bold tracking-[0.3em]" data-testid="test-otp">
            {sent.testOtp}
          </p>
          <p className="text-sm text-muted">This demo doesn’t send real emails or text messages yet. Type this code below. It works once and expires in 5 minutes.</p>
        </div>
      ) : (
        <div className="rounded-xl bg-blue-soft px-4 py-3">
          <p className="font-semibold">We can’t show a code here</p>
          <p className="mt-1 text-sm text-muted">
            This demo can’t send text messages or emails. To keep accounts safe, a test OTP only appears for an account that has already logged in on this browser. Use your password instead, or the browser you signed up on.
          </p>
        </div>
      )}
      <Field
        label={label}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        className="font-mono text-2xl tracking-[0.3em]"
        error={error}
      />
      <button
        type="button"
        className="link min-h-11 self-start text-left disabled:text-muted disabled:no-underline"
        disabled={wait > 0 || busy}
        onClick={async () => {
          setBusy(true);
          await onResend();
          setBusy(false);
        }}
      >
        {wait > 0 ? `Get a new OTP in ${wait} s` : busy ? 'Getting a new OTP…' : 'Get a new OTP'}
      </button>
    </div>
  );
}
