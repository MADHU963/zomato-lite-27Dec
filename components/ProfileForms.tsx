'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { send } from '@/lib/client';
import type { Address, PaymentMethod, User } from '@/lib/types';
import { AddressForm, AddressText } from './AddressForm';
import { useCart } from './Cart';
import { Field, PasswordField } from './Field';
import { Icon } from './Icon';
import { PaymentChoice } from './PaymentChoice';
import { usePlace } from './place-context';
import { VerifyContact } from './VerifyContact';

export function DetailsForm({ user }: { user: User }) {
  const router = useRouter();
  const { toast } = useCart();
  const [name, setName] = useState(user.name);
  const [errors, setErrors] = useState<Record<string, string>>({});
  async function save(event: FormEvent) {
    event.preventDefault();
    const result = await send('/api/me', { name }, 'PATCH');
    setErrors(result.ok ? {} : result.fields);
    toast(result.ok ? 'Details saved' : result.error);
    if (result.ok) router.refresh();
  }
  return (
    <div className="grid gap-5">
      <form onSubmit={save} noValidate className="grid gap-4">
        <Field label="Full name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" error={errors.name} />
        <button className="btn btn-sm btn-primary justify-self-start">Save name</button>
      </form>
      <Contact kind="email" value={user.email} verified={user.emailVerified} />
      <Contact kind="mobile" value={user.mobile} verified={user.mobileVerified} />
    </div>
  );
}

/** Shows an email or mobile number and whether it is verified. A new one is only saved once its OTP has been entered. */
function Contact({ kind, value, verified }: { kind: 'email' | 'mobile'; value: string | null; verified: boolean }) {
  const router = useRouter();
  const { toast } = useCart();
  const [draft, setDraft] = useState<string | null>(null);
  const label = kind === 'email' ? 'Email' : 'Mobile number';
  return (
    <div className="border-t border-line pt-4">
      {draft === null ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <p className="min-w-0">
            <span className="block font-medium">{label}</span>
            {value && <span className="block break-words">{kind === 'mobile' ? `+91 ${value}` : value}</span>}
            {value && verified ? (
              <span className="flex items-center gap-1 text-sm font-semibold text-veg">
                <Icon name="check" className="size-4" />
                {label} verified
              </span>
            ) : (
              <span className="block text-sm font-semibold text-error">{value ? 'Not verified yet' : 'Not added yet'}</span>
            )}
          </p>
          <button type="button" className={value && !verified ? 'btn btn-sm btn-primary' : 'link min-h-11'} onClick={() => setDraft(verified ? '' : (value ?? ''))} aria-label={`${!value ? 'Add' : verified ? 'Change' : 'Verify'} ${label.toLowerCase()}`}>
            {!value ? 'Add' : verified ? 'Change' : 'Verify now'}
          </button>
        </div>
      ) : (
        <div className="grid gap-2">
          <VerifyContact
            kind={kind}
            purpose="contact"
            value={draft}
            onChange={setDraft}
            verified={false}
            onVerified={() => {
              setDraft(null);
              toast(`${label} verified`);
              router.refresh();
            }}
          />
          <button type="button" className="link min-h-11 justify-self-start" onClick={() => setDraft(null)}>
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

export function AddressBook({ saved }: { saved: Address[] }) {
  const { toast } = useCart();
  const { place, choose } = usePlace();
  const [list, setList] = useState(saved);
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  /** The default can move when one is saved or removed, so read the list again. */
  async function reload(message: string) {
    const fresh = await fetch('/api/addresses').then((r) => (r.ok ? r.json() : null), () => null);
    if (fresh) setList(fresh);
    setEditing(null);
    toast(message);
  }
  async function change(a: Address, method: 'DELETE' | 'PATCH', message: string) {
    const result = await send(`/api/addresses/${a.id}`, undefined, method);
    if (!result.ok) return toast(result.error);
    await reload(message);
  }
  return (
    <div className="grid gap-3">
      {!list.length && editing !== 'new' && <p className="text-muted">No saved addresses yet.</p>}
      {list.map((a) =>
        editing !== 'new' && editing?.id === a.id ? (
          <AddressForm key={a.id} address={a} onSaved={() => reload('Address saved')} onCancel={() => setEditing(null)} />
        ) : (
          <div key={a.id} className="rounded-xl border border-line px-4 py-3" data-testid="address">
            <p className="flex flex-wrap items-center gap-2">
              <strong>
                {a.label} – {a.place.city}
              </strong>
              {a.isDefault && <span className="rounded-md bg-blue-soft px-2 py-0.5 text-xs font-semibold text-blue">Default</span>}
              {place?.localityId === a.place.localityId && <span className="rounded-md bg-veg-soft px-2 py-0.5 text-xs font-semibold text-veg">Delivering here</span>}
            </p>
            <p className="mt-1 break-words">
              <AddressText a={a} />
              {a.contact && <span className="block text-muted">Contact: {a.contact}</span>}
            </p>
            <div className="flex flex-wrap gap-x-5">
              {place?.localityId !== a.place.localityId && (
                <button
                  type="button"
                  className="link min-h-11"
                  aria-label={`Deliver to ${a.label}`}
                  onClick={async () => {
                    const problem = await choose({ addressId: a.id });
                    if (problem) toast(problem);
                  }}
                >
                  Deliver here
                </button>
              )}
              {!a.isDefault && (
                <button type="button" className="link min-h-11" aria-label={`Make ${a.label} the default`} onClick={() => change(a, 'PATCH', `${a.label} is now your default address`)}>
                  Make default
                </button>
              )}
              <button type="button" className="link min-h-11" onClick={() => setEditing(a)} aria-label={`Edit ${a.label} address`}>
                Edit
              </button>
              <button type="button" className="link min-h-11" onClick={() => change(a, 'DELETE', `${a.label} address removed`)} aria-label={`Remove ${a.label} address`}>
                Remove
              </button>
            </div>
          </div>
        ),
      )}
      {editing === 'new' ? (
        <AddressForm near={place} onSaved={() => reload('Address saved')} onCancel={() => setEditing(null)} />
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
