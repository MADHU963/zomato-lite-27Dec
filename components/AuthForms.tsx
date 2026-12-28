'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import { checkRegistration, passwordError } from '@/lib/account';
import { send } from '@/lib/client';
import { Field, PasswordField } from './Field';
import { OtpInput, type SentOtp } from './Otp';

type Errors = Record<string, string>;

function Problem({ children }: { children: ReactNode }) {
  return (
    <div role="alert">
      {children && <p className="rounded-xl border border-error px-4 py-3 text-error">{children}</p>}
    </div>
  );
}

/** Asks for a code and keeps what came back. */
function useOtp() {
  const [sent, setSent] = useState<SentOtp | null>(null);
  const [otp, setOtp] = useState('');
  async function request(body: Record<string, unknown>) {
    const result = await send<{ testOtp: string | null }>('/api/auth/otp', body);
    if (result.ok) {
      setSent({ code: result.data.testOtp, at: Date.now() });
      setOtp('');
    }
    return result;
  }
  return { sent, setSent, otp, setOtp, request };
}

/** Signs in on this page's behalf: a full refresh so every part of the app sees the account. */
function useArrive(next: string) {
  const router = useRouter();
  return () => {
    router.replace(next);
    router.refresh();
  };
}

export function RegisterForm({ next }: { next: string }) {
  const arrive = useArrive(next);
  const [v, setV] = useState({ name: '', email: '', mobile: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const { sent, setSent, otp, setOtp, request } = useOtp();
  const bind = (key: keyof typeof v) => ({
    value: v[key],
    error: errors[key],
    onChange: (e: { target: { value: string } }) => {
      setV({ ...v, [key]: e.target.value });
      setErrors({ ...errors, [key]: '' });
    },
  });

  async function getCode() {
    const result = await request({ purpose: 'register', ...v });
    if (result.ok) return setFailure('');
    if (Object.keys(result.fields).length) {
      setErrors(result.fields);
      setSent(null);
    }
    setFailure(result.error);
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setFailure('');
    if (!sent) {
      const checked = checkRegistration(v);
      if ('errors' in checked) return setErrors(checked.errors);
      setBusy(true);
      await getCode();
      return setBusy(false);
    }
    setBusy(true);
    const result = await send('/api/auth/register', { ...v, otp });
    if (result.ok) return arrive();
    setBusy(false);
    setErrors(result.fields);
    if (!result.fields.otp) setFailure(result.error);
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      {!sent ? (
        <>
          <Field label="Full name" autoComplete="name" {...bind('name')} />
          <Field label="Email" type="email" autoComplete="email" {...bind('email')} />
          <Field label="Mobile number" type="tel" autoComplete="tel-national" inputMode="tel" help="We’ll check it with an OTP." {...bind('mobile')} />
          <PasswordField label="Password" autoComplete="new-password" guide {...bind('password')} />
          <PasswordField label="Confirm password" autoComplete="new-password" {...bind('confirm')} />
        </>
      ) : (
        <>
          <p className="text-lg">
            Verify <strong>{v.mobile}</strong>.{' '}
            <button type="button" className="link min-h-11" onClick={() => setSent(null)}>
              Change details
            </button>
          </p>
          <OtpInput sent={sent} value={otp} onChange={setOtp} error={errors.otp} onResend={getCode} />
        </>
      )}
      <Problem>{failure}</Problem>
      <button className="btn btn-primary" disabled={busy}>
        {!sent ? (busy ? 'Checking…' : 'Get OTP') : busy ? 'Creating your account…' : 'Verify and create account'}
      </button>
      <p className="text-center">
        Already have an account?{' '}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="link inline-block min-h-11 content-center">
          Log in
        </Link>
      </p>
    </form>
  );
}

export function LoginForm({ next }: { next: string }) {
  const arrive = useArrive(next);
  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const { sent, setSent, otp, setOtp, request } = useOtp();

  const getCode = async () => {
    const result = await request({ purpose: 'login', mobile: login });
    setFailure(result.ok ? '' : result.error);
  };
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFailure('');
    if (mode === 'otp' && !sent) {
      await getCode();
      return setBusy(false);
    }
    const result = mode === 'password' ? await send('/api/auth/login', { login, password }) : await send('/api/auth/otp-login', { mobile: login, otp });
    if (result.ok) return arrive();
    setBusy(false);
    setFailure(result.error);
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="How to log in">
        {(['password', 'otp'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            className={`chip justify-center ${mode === m ? 'chip-on' : ''}`}
            onClick={() => {
              setMode(m);
              setSent(null);
              setFailure('');
            }}
          >
            {m === 'password' ? 'Password' : 'OTP'}
          </button>
        ))}
      </div>
      {!(mode === 'otp' && sent) && (
        <Field label={mode === 'password' ? 'Email or mobile number' : 'Mobile number'} value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="username" autoCapitalize="none" type={mode === 'otp' ? 'tel' : 'text'} />
      )}
      {mode === 'password' && (
        <div>
          <PasswordField label="Password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          <Link href="/forgot-password" className="link inline-block min-h-11 content-center">
            Forgot password?
          </Link>
        </div>
      )}
      {mode === 'otp' && sent && <OtpInput sent={sent} value={otp} onChange={setOtp} onResend={getCode} />}
      <Problem>{failure}</Problem>
      <button className="btn btn-primary" disabled={busy}>
        {busy ? 'One moment…' : mode === 'otp' && !sent ? 'Get OTP' : 'Log in'}
      </button>
      <p className="text-center">
        New to BiteBee?{' '}
        <Link href={`/register?next=${encodeURIComponent(next)}`} className="link inline-block min-h-11 content-center">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function ResetForm() {
  const arrive = useArrive('/profile');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const { sent, otp, setOtp, request } = useOtp();

  const getCode = async () => {
    const result = await request({ purpose: 'reset', mobile });
    setFailure(result.ok ? '' : result.error);
  };
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setFailure('');
    setErrors({});
    if (sent) {
      const weak = passwordError(password);
      if (weak) return setErrors({ password: weak });
      if (password !== confirm) return setErrors({ confirm: 'The two passwords don’t match.' });
    }
    setBusy(true);
    if (!sent) {
      await getCode();
      return setBusy(false);
    }
    const result = await send('/api/auth/reset', { mobile, otp, password, confirm });
    if (result.ok) return arrive();
    setBusy(false);
    setErrors(result.fields);
    if (!Object.keys(result.fields).length) setFailure(result.error);
  }
  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      {!sent ? (
        <Field label="Mobile number" type="tel" autoComplete="tel-national" value={mobile} onChange={(e) => setMobile(e.target.value)} />
      ) : (
        <>
          <OtpInput sent={sent} value={otp} onChange={setOtp} error={errors.otp} onResend={getCode} />
          <PasswordField label="New password" autoComplete="new-password" guide value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
          <PasswordField label="Confirm new password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
        </>
      )}
      <Problem>{failure}</Problem>
      <button className="btn btn-primary" disabled={busy}>
        {busy ? 'One moment…' : sent ? 'Set new password' : 'Get OTP'}
      </button>
      <Link href="/login" className="link min-h-11 content-center text-center">
        Back to log in
      </Link>
    </form>
  );
}
