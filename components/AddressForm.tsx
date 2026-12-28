'use client';

import { useId, useState } from 'react';
import { send } from '@/lib/client';
import { placeName } from '@/lib/places';
import type { Address, Place } from '@/lib/types';
import { Field } from './Field';
import { locate } from './locate';
import { useCities, type AddressDraft } from './place-context';

const LABELS = ['Home', 'Work', 'Other'];

/**
 * Adds an address, or edits `address`. With `onDraft` nothing is sent: the details go back to the caller, for someone not signed in.
 * Not a <form>, because it also sits inside the checkout form.
 */
export function AddressForm({ address, draft, near, onSaved, onDraft, onCancel, action = 'Save address' }: {
  address?: Address;
  draft?: AddressDraft | null;
  /** Where to start when adding. */
  near?: Place | null;
  onSaved?: (saved: Address) => void;
  onDraft?: (draft: AddressDraft) => void;
  onCancel?: () => void;
  action?: string;
}) {
  const id = useId();
  const { cities, failed, retry } = useCities();
  const from = address ? { ...address, localityId: address.place.localityId, pincode: address.place.pincode, contact: address.contact ?? '' } : draft;
  const [v, setV] = useState({
    label: from?.label ?? 'Home', line: from?.line ?? '', building: from?.building ?? '', landmark: from?.landmark ?? '', contact: from?.contact ?? '',
    localityId: from?.localityId ?? near?.localityId ?? 0, pincode: from?.pincode ?? near?.pincode ?? '',
  });
  const [cityId, setCityId] = useState(address?.place.cityId ?? near?.cityId ?? 0);
  const [custom, setCustom] = useState(from ? !LABELS.includes(from.label) : false);
  const start = address?.place ?? (draft ? null : near);
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(start?.exact ? { lat: start.lat, lng: start.lng } : null);
  const [isDefault, setIsDefault] = useState(address?.isDefault ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  const city = cities?.find((c) => (v.localityId ? c.localities.some((l) => l.id === v.localityId) : c.id === cityId));
  const set = (change: Partial<typeof v>) => {
    setV((old) => ({ ...old, ...change }));
    setErrors((old) => Object.fromEntries(Object.entries(old).filter(([key]) => !(key in change))));
  };
  const bind = (key: 'line' | 'building' | 'landmark' | 'contact' | 'pincode') => ({ value: v[key], error: errors[key], onChange: (e: { target: { value: string } }) => set({ [key]: e.target.value }) });

  async function useMine() {
    setFailure('');
    const found = await locate();
    if (typeof found === 'string') return setFailure(found);
    const result = await send<{ place: Place; covered: boolean }>('/api/locations/find', found);
    if (!result.ok || !result.data.covered) return setFailure(result.ok ? 'We don’t deliver to your current location yet. Choose a city and locality instead.' : result.error);
    const { place } = result.data;
    setCityId(place.cityId);
    set({ localityId: place.localityId, pincode: place.pincode });
    setHere(found);
  }
  async function save() {
    if (busy) return;
    const label = v.label.trim() || (custom ? '' : 'Home');
    if (onDraft) {
      const missing: Record<string, string> = {};
      if (v.line.trim().length < 5) missing.line = 'Enter your house or flat number and street.';
      if (!v.localityId) missing.localityId = 'Choose your city and locality.';
      if (!/^[1-9]\d{5}$/.test(v.pincode.trim())) missing.pincode = 'Enter the 6-digit PIN code.';
      setErrors(missing);
      if (Object.keys(missing).length) return;
      return onDraft({ ...v, label: label || 'Other', pincode: v.pincode.trim() });
    }
    setBusy(true);
    setFailure('');
    const result = await send<Address>(address ? `/api/addresses/${address.id}` : '/api/addresses', { ...v, ...here, label, isDefault }, address ? 'PUT' : 'POST');
    setBusy(false);
    if (result.ok) return onSaved?.(result.data);
    setErrors(result.fields);
    setFailure(Object.keys(result.fields).length ? 'Check the highlighted details.' : result.error);
  }

  const optional = <span className="font-normal text-muted">(optional)</span>;
  const select = (key: string, label: string, value: number, options: { id: number; name: string }[], onChange: (id: number) => void, error?: string) => (
    <div>
      <label htmlFor={`${id}-${key}`} className="mb-1.5 block font-medium">
        {label}
      </label>
      <select id={`${id}-${key}`} className="field" value={value} disabled={!options.length} onChange={(e) => onChange(Number(e.target.value))} aria-invalid={error ? true : undefined}>
        <option value={0} disabled>
          Choose
        </option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
      {error && <p className="mt-1.5 text-sm text-error">{error}</p>}
    </div>
  );

  return (
    <div className="grid gap-4 rounded-2xl bg-blue-soft p-4" role="group" aria-label={address ? `Edit ${address.label} address` : 'New address'}>
      <button type="button" className="link min-h-11 justify-self-start text-left" onClick={useMine}>
        Fill in from my current location
      </button>
      <Field label="House or flat number, and street" autoComplete="address-line1" maxLength={150} {...bind('line')} />
      <Field label={<>Building or apartment {optional}</>} autoComplete="address-line2" maxLength={60} {...bind('building')} />
      <div className="grid gap-4 sm:grid-cols-2">
        {select('city', 'City', city?.id ?? cityId, cities ?? [], (next) => {
          setCityId(next);
          setHere(null);
          set({ localityId: 0, pincode: '' });
        })}
        {select('locality', 'Locality', v.localityId, city?.localities ?? [], (next) => {
          setHere(null);
          set({ localityId: next, pincode: city?.localities.find((l) => l.id === next)?.pincode ?? '' });
        }, errors.localityId)}
        <Field label="State" value={city?.state ?? ''} readOnly tabIndex={-1} placeholder="Filled in from the city" />
        <Field label="PIN code" inputMode="numeric" autoComplete="postal-code" maxLength={7} {...bind('pincode')} />
      </div>
      {failed && (
        <p role="alert" className="text-error">
          We couldn’t load the list of cities.{' '}
          <button type="button" className="link min-h-11" onClick={retry}>
            Try again
          </button>
        </p>
      )}
      <Field label={<>Landmark {optional}</>} maxLength={60} placeholder="For example, near the metro station" {...bind('landmark')} />
      <Field label={<>Contact number {optional}</>} type="tel" inputMode="tel" autoComplete="tel-national" {...bind('contact')} />
      <fieldset>
        <legend className="mb-1.5 font-medium">Save as</legend>
        <div className="flex flex-wrap gap-2">
          {LABELS.map((l) => {
            const other = l === 'Other';
            return (
              <label key={l} className="chip relative">
                <input
                  type="radio"
                  name={`${id}-label`}
                  className="sr-only"
                  checked={other ? custom || v.label === 'Other' : !custom && v.label === l}
                  onChange={() => {
                    setCustom(other);
                    set({ label: l });
                  }}
                />
                {l}
              </label>
            );
          })}
        </div>
      </fieldset>
      {(custom || v.label === 'Other') && (
        <Field label="Name for this address" value={v.label === 'Other' ? '' : v.label} onChange={(e) => {
          setCustom(true);
          set({ label: e.target.value });
        }} maxLength={30} placeholder="For example, Parents’ home" error={errors.label} />
      )}
      {!onDraft && !address?.isDefault && (
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="size-5 accent-brand" />
          Make this my default address
        </label>
      )}
      <div role="alert">{failure && <p className="text-error">{failure}</p>}</div>
      <div className="flex gap-3">
        <button type="button" className="btn btn-sm btn-primary flex-1" onClick={save} disabled={busy}>
          {busy ? 'Saving…' : action}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-sm btn-quiet" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}

/** An address on two lines, as shown in lists. */
export function AddressText({ a }: { a: Address }) {
  return (
    <>
      {[a.line, a.building].filter(Boolean).join(', ')}
      <br />
      {placeName(a.place)}, {a.place.state} {a.place.pincode}
      {a.landmark && <span className="block text-muted">Near {a.landmark.replace(/^near\s+/i, '')}</span>}
    </>
  );
}
