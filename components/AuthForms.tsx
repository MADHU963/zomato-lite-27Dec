'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import { checkRegistration, passwordError } from '@/lib/account';
import { send } from '@/lib/client';
import { Field, PasswordField } from './Field';
import { Icon } from './Icon';
import { OtpInput, toSent, type OtpReply, type SentOtp } from './Otp';
import { VerifyContact } from './VerifyContact';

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
    const result = await send<OtpReply>('/api/auth/otp', body);
    if (result.ok) {
      setSent(toSent(result.data));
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

/** The account is only created once the email address and the mobile number have each been verified with their own OTP. */
export function RegisterForm({ next = '/', initial, onDone }: { next?: string; /** Filled in already, at checkout. */ initial?: { email?: string; mobile?: string }; onDone?: () => void }) {
  const arrive = useArrive(next);
  const [v, setV] = useState({ name: '', email: initial?.email ?? '', mobile: initial?.mobile ?? '', password: '', confirm: '' });
  const [proof, setProof] = useState<{ email: string | null; mobile: string | null }>({ email: null, mobile: null });
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof v, value: string) => {
    setV((old) => ({ ...old, [key]: value }));
    setErrors((old) => ({ ...old, [key]: '' }));
  };
  const bind = (key: 'name' | 'password' | 'confirm') => ({ value: v[key], error: errors[key], onChange: (e: { target: { value: string } }) => set(key, e.target.value) });
  const contact = (kind: 'email' | 'mobile') => ({
    kind,
    purpose: 'register' as const,
    value: v[kind],
    error: errors[kind],
    onChange: (value: string) => set(kind, value),
    verified: proof[kind] !== null,
    onVerified: (value: string | null) => {
      setProof((old) => ({ ...old, [kind]: value }));
      setFailure('');
    },
  });
  const left = [proof.email === null && 'email address', proof.mobile === null && 'mobile number'].filter(Boolean).join(' and ');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setFailure('');
    const checked = checkRegistration(v);
    if ('errors' in checked) return setErrors(checked.errors);
    if (left) return setFailure(`Verify your ${left} first.`);
    setBusy(true);
    const result = await send('/api/auth/register', { ...v, emailProof: proof.email, mobileProof: proof.mobile });
    if (result.ok) return onDone ? onDone() : arrive();
    setBusy(false);
    // A proof lasts 30 minutes. Ask again for whichever ran out.
    const redo = (result.data?.unverified ?? []) as string[];
    if (redo.length) setProof((old) => ({ email: redo.includes('email') ? null : old.email, mobile: redo.includes('mobile') ? null : old.mobile }));
    setErrors(result.fields);
    setFailure(result.error);
  }

  const step = (n: number, title: string, done: boolean) => (
    <h2 className="flex items-center gap-2.5 text-lg font-semibold">
      <span className={`grid size-7 shrink-0 place-items-center rounded-full text-sm text-white ${done ? 'bg-veg' : 'bg-brand'}`}>{done ? <Icon name="check" className="size-4" /> : n}</span>
      {title}
    </h2>
  );
  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <Field label="Full name" autoComplete="name" {...bind('name')} />
      {step(1, 'Verify your email', proof.email !== null)}
      <VerifyContact {...contact('email')} />
      {step(2, 'Verify your mobile number', proof.mobile !== null)}
      <VerifyContact {...contact('mobile')} />
      {step(3, 'Choose a password', checkedPassword(v))}
      <PasswordField label="Password" autoComplete="new-password" guide {...bind('password')} />
      <PasswordField label="Confirm password" autoComplete="new-password" {...bind('confirm')} />
      <Problem>{failure}</Problem>
      <div>
        <button className="btn btn-primary w-full" disabled={busy || Boolean(left)}>
          {busy ? 'Creating your account…' : 'Create account'}
        </button>
        {left && <p className="mt-2 text-center text-sm text-muted">Verify your {left} to create your account.</p>}
      </div>
      {!onDone && (
        <p className="text-center">
          Already have an account?{' '}
          <Link href={`/login?next=${encodeURIComponent(next)}`} className="link inline-block min-h-11 content-center">
            Log in
          </Link>
        </p>
      )}
    </form>
  );
}
const checkedPassword = (v: { password: string; confirm: string }) => !passwordError(v.password) && v.password === v.confirm;

export function LoginForm({ next }: { next: string }) {
  const arrive = useArrive(next);
  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const { sent, setSent, otp, setOtp, request } = useOtp();

  const getCode = async () => {
    const result = await request({ purpose: 'login', contact: login });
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
    const result = mode === 'password' ? await send('/api/auth/login', { login, password }) : await send('/api/auth/otp-login', { contact: login, otp });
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
        <Field label="Email or mobile number" value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="username" autoCapitalize="none" />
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
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const { sent, otp, setOtp, request } = useOtp();

  const getCode = async () => {
    const result = await request({ purpose: 'reset', contact });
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
    const result = await send('/api/auth/reset', { contact, otp, password, confirm });
    if (result.ok) return arrive();
    setBusy(false);
    setErrors(result.fields);
    if (!Object.keys(result.fields).length) setFailure(result.error);
  }
  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      {!sent ? (
        <Field label="Email or mobile number" autoComplete="username" autoCapitalize="none" value={contact} onChange={(e) => setContact(e.target.value)} />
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
