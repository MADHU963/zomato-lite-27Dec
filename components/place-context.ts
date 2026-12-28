'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { City, Place } from '@/lib/types';

/** What to deliver to: a locality, with the customer's own position or PIN code if they gave one, or a saved address. */
export type Target = { localityId: number; lat?: number; lng?: number; pincode?: string } | { addressId: number };

export const PlaceContext = createContext<{ place: Place | null; openPicker: () => void; choose: (target: Target, goTo?: string) => Promise<string | null> } | null>(null);

export function usePlace() {
  const api = useContext(PlaceContext);
  if (!api) throw new Error('usePlace needs LocationProvider');
  return api;
}

let loading: Promise<City[]> | null = null;
function loadCities() {
  loading ??= fetch('/api/locations')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('locations'))))
    .then((d) => d.cities as City[]);
  loading.catch(() => (loading = null));
  return loading;
}

/** Every city and locality, fetched once when something first needs it. */
export function useCities(needed = true) {
  const [cities, setCities] = useState<City[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!needed) return;
    let live = true;
    setFailed(false);
    loadCities().then((c) => live && setCities(c), () => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [needed, attempt]);
  return { cities, failed, retry: () => setAttempt((n) => n + 1) };
}

/** An address typed before signing in, kept on this device to fill in the form at checkout. */
export interface AddressDraft {
  label: string;
  line: string;
  building: string;
  landmark: string;
  contact: string;
  localityId: number;
  pincode: string;
}
const DRAFT = 'bitebee-address';
export const draftAddress = {
  read(): AddressDraft | null {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT) ?? 'null');
      return d && Number.isInteger(d.localityId) && typeof d.line === 'string' ? d : null;
    } catch {
      return null;
    }
  },
  write(draft: AddressDraft | null) {
    try {
      if (draft) localStorage.setItem(DRAFT, JSON.stringify(draft));
      else localStorage.removeItem(DRAFT);
    } catch {}
  },
};
