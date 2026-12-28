'use client';

import { useId, useState } from 'react';
import { DEMO_AREAS } from '@/lib/places';
import { send } from '@/lib/client';
import type { Address } from '@/lib/types';
import { Field } from './Field';
import { locate } from './Location';

/** Adds an address, or edits `address`. Not a <form>, because it also sits inside the checkout form. */
export function AddressForm({ address, onSaved, onCancel }: { address?: Address; onSaved: (saved: Address) => void; onCancel?: () => void }) {
  const id = useId();
  const [label, setLabel] = useState(address?.label ?? 'Home');
  const [line, setLine] = useState(address?.line ?? '');
  const [area, setArea] = useState(address?.source === 'demo' ? address.area : DEMO_AREAS[0]!.label);
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(address?.source === 'device' ? address : null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save() {
    if (busy) return;
    setBusy(true);
    setError('');
    const body = { label, line, area, ...(here ? { source: 'device', lat: here.lat, lng: here.lng } : {}) };
    const result = await send<Address>(address ? `/api/addresses/${address.id}` : '/api/addresses', body, address ? 'PUT' : 'POST');
    setBusy(false);
    if (result.ok) onSaved(result.data);
    else setError(result.error);
  }
  return (
    <div className="grid gap-4 rounded-2xl bg-blue-soft p-4">
      <fieldset>
        <legend className="mb-1.5 font-medium">Save as</legend>
        <div className="flex gap-2">
          {(['Home', 'Work', 'Other'] as const).map((l) => (
            <label key={l} className="chip relative">
              <input type="radio" name={`${id}-label`} className="sr-only" checked={label === l} onChange={() => setLabel(l)} />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="House number and street" value={line} onChange={(e) => setLine(e.target.value)} maxLength={200} autoComplete="street-address" error={error} onKeyDown={(e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        save();
      }} />
      {here ? (
        <p>
          Using your current location.{' '}
          <button type="button" className="link min-h-11" onClick={() => setHere(null)}>
            Choose an area instead
          </button>
        </p>
      ) : (
        <div>
          <label htmlFor={`${id}-area`} className="mb-1.5 block font-medium">
            Area
          </label>
          <select id={`${id}-area`} className="field" value={area} onChange={(e) => setArea(e.target.value)}>
            {DEMO_AREAS.map((a) => (
              <option key={a.label}>{a.label}</option>
            ))}
          </select>
          <p className="mt-1.5 text-sm text-muted">
            Demo areas in Ludhiana, with approximate coordinates.{' '}
            <button
              type="button"
              className="link min-h-11"
              onClick={async () => {
                const found = await locate();
                if (typeof found === 'string') setError(found);
                else setHere(found);
              }}
            >
              Use my current location
            </button>
          </p>
        </div>
      )}
      <div className="flex gap-3">
        <button type="button" className="btn btn-sm btn-primary flex-1" onClick={save} disabled={busy}>
          {busy ? 'Saving…' : 'Save address'}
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
