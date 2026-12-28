'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { send } from '@/lib/client';
import type { Address, PaymentMethod, User } from '@/lib/types';
import { AddressForm } from './AddressForm';
import { useCart } from './Cart';
import { Field, PasswordField } from './Field';
import { PaymentChoice } from './PaymentChoice';

export function DetailsForm({ user }: { user: User }) {
  const router = useRouter();
  const { toast } = useCart();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  async function save(event: FormEvent) {
    event.preventDefault();
    const result = await send('/api/me', { name, email }, 'PATCH');
    setErrors(result.ok ? {} : result.fields);
    toast(result.ok ? 'Details saved' : result.error);
    if (result.ok) router.refresh();
  }
  return (
    <form onSubmit={save} noValidate className="grid gap-4">
      <Field label="Full name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" error={errors.name} />
      <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" error={errors.email} />
      <p>
        <span className="block font-medium">Mobile number</span>
        {user.mobile ? <>{user.mobile} <span className="text-muted">(checked with a test OTP)</span></> : <span className="text-muted">Not added. You can give a number for each delivery at checkout.</span>}
      </p>
      <button className="btn btn-sm btn-primary justify-self-start">Save details</button>
    </form>
  );
}

export function AddressBook({ saved }: { saved: Address[] }) {
  const { toast } = useCart();
  const [list, setList] = useState(saved);
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  async function remove(a: Address) {
    const result = await send(`/api/addresses/${a.id}`, undefined, 'DELETE');
    if (!result.ok) return toast(result.error);
    setList(list.filter((x) => x.id !== a.id));
    toast(`${a.label} address removed`);
  }
  const done = (next: Address) => {
    setList(editing === 'new' ? [next, ...list] : list.map((x) => (x.id === next.id ? next : x)));
    setEditing(null);
    toast('Address saved');
  };
  return (
    <div className="grid gap-3">
      {!list.length && editing !== 'new' && <p className="text-muted">No saved addresses yet.</p>}
      {list.map((a) =>
        editing !== 'new' && editing?.id === a.id ? (
          <AddressForm key={a.id} address={a} onSaved={done} onCancel={() => setEditing(null)} />
        ) : (
          <div key={a.id} className="flex flex-wrap items-center justify-between gap-x-4 rounded-xl border border-line px-4 py-3">
            <p className="min-w-0 break-words">
              <strong>{a.label}</strong>
              <br />
              {a.line}, {a.area}
            </p>
            <div className="flex gap-4">
              <button type="button" className="link min-h-11" onClick={() => setEditing(a)} aria-label={`Edit ${a.label} address`}>
                Edit
              </button>
              <button type="button" className="link min-h-11" onClick={() => remove(a)} aria-label={`Remove ${a.label} address`}>
                Remove
              </button>
            </div>
          </div>
        ),
      )}
      {editing === 'new' ? (
        <AddressForm onSaved={done} onCancel={() => setEditing(null)} />
      ) : (
        <button type="button" className="btn btn-sm btn-outline justify-self-start" onClick={() => setEditing('new')}>
          Add an address
        </button>
      )}
    </div>
  );
}

export function PaymentPreference({ initial }: { initial: PaymentMethod | null }) {
  const { toast } = useCart();
  const [method, setMethod] = useState<PaymentMethod>(initial ?? 'upi');
  return (
    <PaymentChoice
      value={method}
      onChange={async (next) => {
        const before = method;
        setMethod(next);
        const result = await send('/api/me', { preferredPayment: next }, 'PATCH');
        if (!result.ok) setMethod(before);
        toast(result.ok ? 'Payment preference saved' : result.error);
      }}
    />
  );
}

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const router = useRouter();
  const { toast } = useCart();
  const blank = { current: '', password: '', confirm: '' };
  const [v, setV] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const bind = (key: keyof typeof v) => ({ value: v[key], error: errors[key], onChange: (e: { target: { value: string } }) => setV({ ...v, [key]: e.target.value }) });
  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const result = await send('/api/me/password', v);
    setBusy(false);
    setErrors(result.ok ? {} : result.fields);
    if (result.ok) {
      setV(blank);
      router.refresh();
    }
    toast(result.ok ? 'Password saved. Other devices are logged out.' : result.error);
  }
  return (
    <form onSubmit={save} noValidate className="grid gap-4">
      {hasPassword ? <PasswordField label="Current password" autoComplete="current-password" {...bind('current')} /> : <p className="text-muted">You log in with an OTP. Add a password to log in on other devices too.</p>}
      <PasswordField label="New password" autoComplete="new-password" guide {...bind('password')} />
      <PasswordField label="Confirm new password" autoComplete="new-password" {...bind('confirm')} />
      <button className="btn btn-sm btn-primary justify-self-start" disabled={busy}>
        {busy ? 'Saving…' : hasPassword ? 'Change password' : 'Set password'}
      </button>
    </form>
  );
}

export function LogoutButton() {
  const router = useRouter();
  const { toast } = useCart();
  return (
    <button
      type="button"
      className="btn btn-sm btn-outline"
      onClick={async () => {
        const result = await send('/api/auth/logout');
        if (!result.ok) return toast(result.error);
        router.replace('/');
        router.refresh();
        toast('You’re logged out');
      }}
    >
      Log out
    </button>
  );
}
