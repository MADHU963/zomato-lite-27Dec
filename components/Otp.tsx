'use client';

import { useEffect, useState } from 'react';
import { Field } from './Field';

/** What the server said about the last code. `code` is null when it won't be shown on this browser. */
export interface SentOtp {
  code: string | null;
  at: number;
}

export function OtpInput({ sent, value, onChange, error, onResend }: { sent: SentOtp; value: string; onChange: (value: string) => void; error?: string; onResend: () => Promise<void> }) {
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
      {sent.code ? (
        <div className="rounded-xl border border-dashed border-blue bg-blue-soft px-4 py-3">
          <p className="font-semibold text-blue">Demo mode: test OTP</p>
          <p className="my-1 font-mono text-3xl font-bold tracking-[0.3em]" data-testid="test-otp">
            {sent.code}
          </p>
          <p className="text-sm text-muted">No text message or email is sent. Type this code below. It works once and expires in 5 minutes.</p>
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
        label="6-digit OTP"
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
