'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { send } from '@/lib/client';
import { placeName, searchPlaces } from '@/lib/places';
import type { Address, City, Locality, Place } from '@/lib/types';
import { AddressForm } from './AddressForm';
import { useCart } from './Cart';
import { CityArt, MapArt } from './CityArt';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { locate } from './locate';
import { draftAddress, PlaceContext, useCities, usePlace, type Target } from './place-context';

const RECENT = 'bitebee-places';
interface Recent {
  id: number;
  name: string;
}
function readRecent(): Recent[] {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT) ?? '[]');
    return Array.isArray(list) ? list.filter((r) => Number.isInteger(r?.id) && typeof r?.name === 'string').slice(0, 4) : [];
  } catch {
    return [];
  }
}
interface Found {
  place: Place;
  km: number;
  covered: boolean;
}

/** Holds the delivery location, the pop-up that chooses it, and the warning shown before a cart is lost. */
export function LocationProvider({ place, signedIn, children }: { place: Place | null; signedIn: boolean; children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const cart = useCart();
  const [open, setOpen] = useState(false);
  const [conflict, setConflict] = useState<{ target: Target; goTo?: string; restaurant: string; place: string } | null>(null);
  const [failure, setFailure] = useState('');
  const { items, restaurantId, clear, toast } = cart;

  // Nothing can be listed without a location, so pages that need one ask straight away.
  const needed = !place && /^\/($|explore|offers|restaurant|cart)/.test(path);
  useEffect(() => {
    if (needed) setOpen(true);
  }, [needed]);

  /** Resolves to what went wrong, or null when it worked or is waiting for the customer to agree to lose their cart. */
  const choose = useCallback(
    async (target: Target, goTo?: string, clearCart = false) => {
      const result = await send<{ place: Place }>('/api/location', { ...target, ...(items.length && { cartRestaurantId: restaurantId }), clearCart });
      if (!result.ok) {
        const clash = result.data?.cartConflict as { restaurant: string; place: string } | undefined;
        if (!clash) return result.error;
        setConflict({ target, goTo, ...clash });
        return null;
      }
      if (clearCart) clear();
      const name = placeName(result.data.place);
      try {
        const id = result.data.place.localityId;
        localStorage.setItem(RECENT, JSON.stringify([{ id, name }, ...readRecent().filter((r) => r.id !== id)].slice(0, 4)));
      } catch {}
      setOpen(false);
      setConflict(null);
      toast(`Delivering to ${name}`);
      if (goTo) router.push(goTo);
      router.refresh();
      return null;
    },
    [items.length, restaurantId, clear, toast, router],
  );
  const api = useMemo(() => ({ place, openPicker: () => setOpen(true), choose: (target: Target, goTo?: string) => choose(target, goTo) }), [place, choose]);

  return (
    <PlaceContext.Provider value={api}>
      {children}
      <Dialog open={open} onClose={() => setOpen(false)} title="Where would you like your food delivered?" wide>
        <Picker signedIn={signedIn} />
      </Dialog>
      <Dialog
        open={conflict !== null}
        onClose={() => setConflict(null)}
        title="Change location and empty your cart?"
        footer={
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-sm btn-quiet flex-1 whitespace-nowrap" onClick={() => setConflict(null)}>
              Keep my cart
            </button>
            <button type="button" className="btn btn-sm btn-primary flex-1 whitespace-nowrap" onClick={async () => conflict && setFailure((await choose(conflict.target, conflict.goTo, true)) ?? '')}>
              Empty cart and change
            </button>
          </div>
        }
      >
        <p>
          Your cart is from <strong>{conflict?.restaurant}</strong>, which doesn’t deliver to <strong>{conflict?.place}</strong>.
        </p>
        <p className="mt-2 text-muted">Changing your location will empty it, so you can order from restaurants there.</p>
        <p role="alert" className="mt-2 text-error">{failure}</p>
      </Dialog>
    </PlaceContext.Provider>
  );
}

function Picker({ signedIn }: { signedIn: boolean }) {
  const { place, choose } = usePlace();
  const { cities, failed, retry } = useCities();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState<City | null>(null);
  const [found, setFound] = useState<Found | null>(null);
  const [manual, setManual] = useState(false);
  const [recent, setRecent] = useState<Recent[]>([]);
  const [saved, setSaved] = useState<Address[]>([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [remote, setRemote] = useState<{ q: string; place: Place | null; error: string } | null>(null);

  useEffect(() => {
    setRecent(readRecent());
    if (signedIn) fetch('/api/addresses').then((r) => (r.ok ? r.json() : [])).then(setSaved, () => {});
  }, [signedIn]);

  // Each step starts at its top, wherever the last one was scrolled to.
  const top = useRef<HTMLDivElement>(null);
  const step = found ? 'found' : manual ? 'manual' : city ? 'city' : 'start';
  useEffect(() => {
    top.current?.parentElement?.scrollTo(0, 0);
  }, [step]);

  const q = query.trim();
  const isPin = /^\d{3}\s?\d{3}$/.test(q);
  const results = useMemo(() => (cities ? searchPlaces(city ? [city] : cities, q, 30) : null), [cities, city, q]);
  // PIN codes, and places our own list doesn't know, are looked up on the server.
  const ask = !city && (isPin || (q.length >= 4 && !/^\d+$/.test(q) && results !== null && !results.localities.length && !results.cities.length));
  useEffect(() => {
    if (!ask) return;
    let live = true;
    const timer = setTimeout(async () => {
      const result = await send<Found>('/api/locations/find', { q });
      if (live) setRemote({ q, place: result.ok ? result.data.place : null, error: result.ok ? '' : result.error });
    }, 400);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [ask, q]);

  async function pick(target: Target) {
    if (busy) return;
    setBusy(true);
    setNote((await choose(target)) ?? '');
    setBusy(false);
  }
  async function useMine() {
    setBusy(true);
    setNote('');
    const mine = await locate();
    const result = typeof mine === 'string' ? null : await send<Found>('/api/locations/find', mine);
    setBusy(false);
    if (typeof mine === 'string') return setNote(mine);
    if (!result?.ok) return setNote(result?.error ?? '');
    if (result.data.covered) return setFound(result.data);
    setNote(`You’re about ${Math.round(result.data.km).toLocaleString('en-IN')} km from ${placeName(result.data.place)}, the closest place we deliver to. We’re not in your area yet, but you can look around another city.`);
  }

  const back = (onClick: () => void, label = 'Back') => (
    <button type="button" className="link mb-2 inline-flex min-h-11 items-center gap-1" onClick={onClick}>
      <Icon name="left" /> {label}
    </button>
  );
  const problem = <div role="status">{note && <p className="mt-3 rounded-xl bg-blue-soft px-4 py-3">{note}</p>}</div>;
  const localityButton = (c: City, l: Locality) => (
    <li key={l.id}>
      <button type="button" disabled={busy} onClick={() => pick({ localityId: l.id })} className="flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-brand-soft" aria-current={place?.localityId === l.id ? 'true' : undefined}>
        <Icon name="pin" className="size-5 text-pink-deep" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{l.name}</span>
          <span className="block text-sm text-muted">
            {c.name}, {c.state} {l.pincode}
          </span>
        </span>
        {place?.localityId === l.id && <Icon name="check" className="size-5 text-veg" />}
      </button>
    </li>
  );

  if (found) {
    const { place: p, km } = found;
    return (
      <div ref={top} className="text-center">
        <MapArt className="h-36" />
        <p className="mt-5 text-xl">
          We found you {km > 4 ? 'near' : 'in'} <strong>{placeName(p)}</strong>.
        </p>
        <p className="mt-1 mb-5 text-lg text-muted">Is this your location?</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary flex-1 whitespace-nowrap" disabled={busy} onClick={() => pick({ localityId: p.localityId, lat: p.lat, lng: p.lng })}>
            Confirm Location
          </button>
          <button type="button" className="btn btn-outline flex-1 whitespace-nowrap" onClick={() => setFound(null)}>
            Change Location
          </button>
        </div>
        {problem}
      </div>
    );
  }
  if (manual) {
    return (
      <div ref={top}>
        {back(() => setManual(false))}
        <AddressForm
          near={place}
          draft={signedIn ? null : draftAddress.read()}
          action="Deliver here"
          onSaved={signedIn ? (a) => pick({ addressId: a.id }) : undefined}
          onDraft={
            signedIn
              ? undefined
              : (draft) => {
                  draftAddress.write(draft);
                  pick({ localityId: draft.localityId, pincode: draft.pincode });
                }
          }
        />
        {!signedIn && <p className="mt-3 text-sm text-muted">We’ll keep this address on this device and fill it in at checkout.</p>}
        {problem}
      </div>
    );
  }

  const search = (
    <div className="relative">
      <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label={city ? `Search areas in ${city.name}` : 'Search for a city, area, landmark or PIN code'}
        placeholder={city ? `Search areas in ${city.name}` : 'Search city, area or PIN code'}
        autoComplete="off"
        maxLength={80}
        className="min-h-12 w-full rounded-full border border-field bg-card pr-4 pl-12 text-ellipsis placeholder:text-muted"
      />
    </div>
  );
  const missing = failed && (
    <p role="alert" className="mt-4">
      We couldn’t load the list of cities.{' '}
      <button type="button" className="link min-h-11" onClick={retry}>
        Try again
      </button>
    </p>
  );

  if (city) {
    const list = q.length < 2 ? city.localities : results!.localities.map((r) => r.locality);
    return (
      <div ref={top}>
        {back(() => {
          setCity(null);
          setQuery('');
        }, 'All cities')}
        <div className="mb-4 flex items-center gap-4 rounded-2xl bg-blue-soft px-4 py-3">
          <CityArt slug={city.slug} className="h-12 w-20 shrink-0" />
          <h3 className="text-xl font-semibold">Which part of {city.name}?</h3>
        </div>
        {search}
        <ul className="mt-2 grid sm:grid-cols-2">{list.map((l) => localityButton(city, l))}</ul>
        {!list.length && <p className="mt-4 text-muted">No area in {city.name} matches “{q}”.</p>}
        {problem}
      </div>
    );
  }

  const answer = remote?.q === q ? remote : null;
  return (
    <div ref={top}>
      <p className="-mt-1 mb-4 text-lg text-muted">Choose your location to discover delicious food around you.</p>
      <MapArt className="mb-4 h-24 sm:h-32 short:hidden" />
      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" className="btn btn-sm btn-primary gap-2" onClick={useMine} disabled={busy}>
          <Icon name="pin" />
          {busy ? 'One moment…' : 'Use my current location'}
        </button>
        <button type="button" className="btn btn-sm btn-outline gap-2" onClick={() => setManual(true)}>
          <Icon name="home" />
          Enter address manually
        </button>
      </div>
      {problem}
      <div className="mt-4">{search}</div>
      {missing}
      {q.length >= 2 ? (
        <div className="mt-3" aria-live="polite">
          {ask ? (
            answer?.place ? (
              <ul>
                <li>
                  <button type="button" disabled={busy} onClick={() => pick({ localityId: answer.place!.localityId, pincode: answer.place!.pincode })} className="flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-brand-soft">
                    <Icon name="pin" className="size-5 text-pink-deep" />
                    <span>
                      <span className="block font-semibold">{placeName(answer.place)}</span>
                      <span className="block text-sm text-muted">
                        {answer.place.state} {answer.place.pincode}
                      </span>
                    </span>
                  </button>
                </li>
              </ul>
            ) : (
              <p className="px-1 py-3">{answer ? `${answer.error} Try another area, or choose a city.` : 'Looking…'}</p>
            )
          ) : (
            <>
              <ul>{results?.cities.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => { setCity(c); setQuery(''); }} className="flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-brand-soft">
                    <CityArt slug={c.slug} className="h-8 w-12 shrink-0" />
                    <span className="flex-1">
                      <span className="block font-semibold">{c.name}</span>
                      <span className="block text-sm text-muted">{c.state}</span>
                    </span>
                    <Icon name="right" />
                  </button>
                </li>
              ))}</ul>
              <ul className="grid sm:grid-cols-2">{results?.localities.map((r) => localityButton(r.city, r.locality))}</ul>
              {results && !results.cities.length && !results.localities.length && <p className="px-1 py-3">Nothing matches “{q}” yet. Try a nearby area or its 6-digit PIN code.</p>}
            </>
          )}
        </div>
      ) : (
        <>
          {saved.length > 0 && (
            <section className="mt-5">
              <h3 className="mb-1 text-lg font-semibold">Saved addresses</h3>
              <ul className="grid sm:grid-cols-2">
                {saved.map((a) => (
                  <li key={a.id}>
                    <button type="button" disabled={busy} onClick={() => pick({ addressId: a.id })} className="flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-brand-soft">
                      <Icon name="home" className="size-5 text-blue" />
                      <span className="min-w-0">
                        <span className="block font-semibold">
                          {a.label} – {a.place.city}
                        </span>
                        <span className="block truncate text-sm text-muted">
                          {a.line}, {a.place.locality}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {recent.length > 0 && (
            <section className="mt-5">
              <h3 className="mb-2 text-lg font-semibold">Recent locations</h3>
              <div className="flex flex-wrap gap-2">
                {recent.map((r) => (
                  <button key={r.id} type="button" className="chip" disabled={busy} onClick={() => pick({ localityId: r.id })}>
                    <Icon name="clock" className="size-4 text-blue" />
                    {r.name}
                  </button>
                ))}
              </div>
            </section>
          )}
          <section className="mt-5">
            <h3 className="mb-2 text-lg font-semibold">Choose a city</h3>
            {!cities && !failed && <p className="text-muted">Loading cities…</p>}
            <ul className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3 sm:grid-cols-4">
              {cities?.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setCity(c)}
                    className={`flex size-full min-h-24 flex-col items-center justify-end gap-1 rounded-2xl border px-1 py-3 text-center transition-colors duration-150 hover:border-brand hover:bg-brand-soft ${place?.cityId === c.id ? 'border-brand bg-brand-soft' : 'border-line bg-card'}`}
                  >
                    <CityArt slug={c.slug} />
                    <span className="text-sm leading-tight font-semibold [overflow-wrap:anywhere]">{c.name}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted">These are the cities in this demo. Restaurants and their coordinates are samples.</p>
          </section>
        </>
      )}
    </div>
  );
}

export function LocationButton({ className = '' }: { className?: string }) {
  const { place, openPicker } = usePlace();
  return (
    <button type="button" onClick={openPicker} aria-label={place ? `Delivering to ${placeName(place)}. Change location` : 'Choose your delivery location'} className={`flex min-h-11 min-w-0 items-center gap-1 rounded-lg text-left hover:text-brand sm:gap-1.5 ${className}`} data-testid="location">
      <Icon name="pin" className="size-5 text-pink-deep" />
      <span className="min-w-0">
        <span className="block truncate text-xs leading-tight text-muted">
          {place && <span className="sm:hidden">{place.city}</span>}
          <span className={place ? 'max-sm:hidden' : ''}>Delivering to</span>
        </span>
        <span className="block truncate text-sm leading-tight font-semibold sm:text-base">
          {place ? (
            <>
              {place.locality}
              <span className="max-sm:hidden">, {place.city}</span>
            </>
          ) : (
            'Set location'
          )}
        </span>
      </span>
      <Icon name="down" className="size-4" />
    </button>
  );
}

export function ChangeLocation({ className = 'btn btn-outline', children = 'Change Location' }: { className?: string; children?: ReactNode }) {
  const { openPicker } = usePlace();
  return (
    <button type="button" className={className} onClick={openPicker}>
      {children}
    </button>
  );
}

/** One tap to deliver to a locality, for suggestions. */
export function PlaceChip({ localityId, children }: { localityId: number; children: ReactNode }) {
  const { choose } = usePlace();
  const { toast } = useCart();
  return (
    <button type="button" className="chip" onClick={async () => {
      const problem = await choose({ localityId });
      if (problem) toast(problem);
    }}>
      <Icon name="pin" className="size-4 text-pink-deep" />
      {children}
    </button>
  );
}

/** Stands in for a page that can't show anything until there is a location. */
export function NeedsLocation({ title = 'Good food starts with a location' }: { title?: string }) {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 text-center">
      <MapArt className="h-44" />
      <h1 className="mt-6 text-3xl font-semibold">{title}</h1>
      <p className="mt-2 mb-6 text-lg text-muted">Tell us where you are and we’ll show the restaurants that deliver there.</p>
      <ChangeLocation className="btn btn-primary">Choose your location</ChangeLocation>
    </main>
  );
}
