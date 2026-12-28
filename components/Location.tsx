'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, type FormEvent } from 'react';
import { DEMO_AREAS, DELIVERY_RADIUS_KM, distanceKm, PLACE_COOKIE } from '@/lib/places';
import type { Place } from '@/lib/types';
import { Dialog } from './Dialog';
import { Icon } from './Icon';

/** Asks the browser for the customer's position. */
export function locate(): Promise<{ lat: number; lng: number } | string> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve('This browser can’t share your location. Choose an area instead.');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      (error) => resolve(error.code === error.PERMISSION_DENIED ? 'Location permission is off. That’s fine: enter your area instead.' : 'We couldn’t find your location. Enter your area instead.'),
      { timeout: 10_000, maximumAge: 300_000 },
    );
  });
}

export function LocationPicker({ place, className = '' }: { place: Place; className?: string }) {
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [far, setFar] = useState<Place | null>(null);

  function choose(next: Place) {
    document.cookie = `${PLACE_COOKIE}=${encodeURIComponent(JSON.stringify(next))}; path=/; max-age=31536000; samesite=lax`;
    setOpen(false);
    setNote(null);
    setFar(null);
    router.refresh();
  }

  async function useMine() {
    setBusy(true);
    setNote(null);
    const found = await locate();
    setBusy(false);
    if (typeof found === 'string') return setNote(found);
    const mine: Place = { ...found, label: 'My location', source: 'device' };
    const nearest = Math.min(...DEMO_AREAS.map((a) => distanceKm(a, found)));
    if (nearest <= DELIVERY_RADIUS_KM) return choose(mine);
    setFar(mine);
    setNote(`You’re about ${nearest.toLocaleString('en-IN')} km from our demo restaurants, which are all placed in Ludhiana. Choose an area below to try ordering.`);
  }

  function manual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const area = DEMO_AREAS.find((a) => a.label === form.get('area'));
    const line = String(form.get('line') ?? '').trim();
    if (area) choose({ ...area, label: line ? `${line}, ${area.label}`.slice(0, 60) : area.label });
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`flex min-h-11 min-w-0 items-center gap-1 rounded-lg text-left sm:gap-1.5 hover:text-brand ${className}`}>
        <Icon name="pin" className="size-5 text-pink-deep" />
        <span className="min-w-0">
          <span className="block text-xs leading-tight text-muted">Deliver to</span>
          <span className="block truncate text-sm leading-tight font-semibold sm:text-base">{place.label}</span>
        </span>
        <Icon name="down" className="size-4" />
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Where should we deliver?">
        <button type="button" className="btn btn-sm btn-outline w-full gap-2" onClick={useMine} disabled={busy}>
          <Icon name="pin" />
          {busy ? 'Finding you…' : 'Use my current location'}
        </button>
        <div aria-live="polite">
          {note && <p className="mt-3 rounded-xl bg-blue-soft px-4 py-3">{note}</p>}
          {far && (
            <button type="button" className="link mt-2 min-h-11" onClick={() => choose(far)}>
              Show real distances from my location anyway
            </button>
          )}
        </div>
        <form onSubmit={manual} className="mt-6 grid gap-4 border-t border-line pt-5">
          <p className="font-semibold">Or enter your delivery address</p>
          <div>
            <label htmlFor={`${id}-line`} className="mb-1.5 block font-medium">
              House and street <span className="font-normal text-muted">(optional)</span>
            </label>
            <input id={`${id}-line`} name="line" className="field" autoComplete="street-address" maxLength={40} />
          </div>
          <div>
            <label htmlFor={`${id}-area`} className="mb-1.5 block font-medium">
              Area
            </label>
            <select id={`${id}-area`} name="area" className="field" defaultValue={DEMO_AREAS.find((a) => place.label.endsWith(a.label))?.label ?? DEMO_AREAS[0]!.label}>
              {DEMO_AREAS.map((a) => (
                <option key={a.label}>{a.label}</option>
              ))}
            </select>
          </div>
          <button className="btn btn-primary">Deliver here</button>
          <p className="text-sm text-muted">Areas use approximate demo coordinates in Ludhiana. Distances are straight-line estimates calculated from them.</p>
        </form>
      </Dialog>
    </>
  );
}
