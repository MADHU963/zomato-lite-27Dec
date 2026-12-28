'use client';

import { useState } from 'react';
import { cleanEmail, cleanMobile } from '@/lib/account';
import { send } from '@/lib/client';
import { Field } from './Field';
import { Icon } from './Icon';
import { OtpInput, toSent, type OtpReply, type SentOtp } from './Otp';

const TEXT = {
  email: { label: 'Email', button: 'Send Email OTP', check: 'Verify email', done: 'Email verified', bad: 'Enter an email address like name@example.com.' },
  mobile: { label: 'Mobile number', button: 'Send Mobile OTP', check: 'Verify mobile number', done: 'Mobile number verified', bad: 'Enter a 10-digit Indian mobile number.' },
};

/** One email address or mobile number and the OTP that proves it. Not a <form>, since it sits inside one. */
export function VerifyContact({ kind, purpose, value, onChange, verified, onVerified, error }: {
  kind: 'email' | 'mobile';
  purpose: 'register' | 'contact';
  value: string;
  onChange: (value: string) => void;
  verified: boolean;
  /** With the proof to register with, or null after "Change". */
  onVerified: (proof: string | null) => void;
  error?: string;
}) {
  const text = TEXT[kind];
  const [sent, setSent] = useState<SentOtp | null>(null);
  const [otp, setOtp] = useState('');
  const [wrong, setWrong] = useState('');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  async function getCode() {
    if (busy) return;
    if (!(kind === 'email' ? cleanEmail(value) : cleanMobile(value))) return setFailure(text.bad);
    setBusy(true);
    const result = await send<OtpReply>('/api/auth/otp', { purpose, contact: value });
    setBusy(false);
    setFailure(result.ok ? '' : result.error);
    if (!result.ok) return;
    setSent(toSent(result.data));
    setOtp('');
    setWrong('');
  }
  async function check() {
    if (busy) return;
    setBusy(true);
    const result = await send<{ proof?: string }>('/api/auth/verify', { purpose, contact: value, otp });
    setBusy(false);
    if (!result.ok) return setWrong(result.error);
    setSent(null);
    setOtp('');
    onVerified(result.data.proof ?? '');
  }

  if (verified) {
    return (
      <div className="flex flex-wrap items-center gap-x-3 rounded-xl bg-veg-soft px-4 py-2" role="status">
        <Icon name="check" className="size-5 text-veg" />
        <p className="min-w-0 flex-1 py-1">
          <span className="block font-semibold text-veg">{text.done}</span>
          <span className="block break-words">{kind === 'mobile' ? `+91 ${cleanMobile(value) ?? value}` : value}</span>
        </p>
        <button type="button" className="link min-h-11" onClick={() => onVerified(null)} aria-label={`Change ${text.label.toLowerCase()}`}>
          Change
        </button>
      </div>
    );
  }
  return (
    <div className="grid gap-3">
      <Field
        label={text.label}
        type={kind === 'email' ? 'email' : 'tel'}
        inputMode={kind === 'email' ? 'email' : 'tel'}
        autoComplete={kind === 'email' ? 'email' : 'tel-national'}
        start={kind === 'mobile' ? '+91' : undefined}
        value={value}
        error={failure || error}
        onChange={(e) => {
          onChange(e.target.value);
          setSent(null);
          setFailure('');
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          getCode();
        }}
      />
      {!sent ? (
        <button type="button" className="btn btn-sm btn-outline justify-self-start" onClick={getCode} disabled={busy}>
          {busy ? 'Sending…' : text.button}
        </button>
      ) : (
        <div className="grid gap-3 rounded-2xl border border-line p-4" onKeyDown={(e) => {
          if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement)) return;
          e.preventDefault();
          check();
        }}>
          <OtpInput sent={sent} value={otp} onChange={(next) => { setOtp(next); setWrong(''); }} error={wrong} onResend={getCode} label={kind === 'email' ? '6-digit email OTP' : '6-digit mobile OTP'} />
          <button type="button" className="btn btn-sm btn-primary" onClick={check} disabled={busy}>
            {busy ? 'Checking…' : text.check}
          </button>
        </div>
      )}
    </div>
  );
}
