import type { Place } from './types.ts';

// Approximate points in Ludhiana for the demo. They are not live or surveyed locations.
export const DEMO_AREAS: Place[] = [
  { label: 'Sarabha Nagar', lat: 30.893, lng: 75.82, source: 'demo' },
  { label: 'Model Town', lat: 30.887, lng: 75.843, source: 'demo' },
  { label: 'Civil Lines', lat: 30.911, lng: 75.838, source: 'demo' },
  { label: 'BRS Nagar', lat: 30.898, lng: 75.799, source: 'demo' },
  { label: 'Dugri', lat: 30.864, lng: 75.841, source: 'demo' },
  { label: 'Haibowal', lat: 30.918, lng: 75.811, source: 'demo' },
  { label: 'Clock Tower', lat: 30.913, lng: 75.853, source: 'demo' },
  { label: 'Jamalpur', lat: 30.901, lng: 75.92, source: 'demo' },
];

export const PLACE_COOKIE = 'bb_place';
/** Straight-line kilometres a restaurant delivers. */
export const DELIVERY_RADIUS_KM = 12;

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance, to 100 m. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

export function isPoint(lat: unknown, lng: unknown): boolean {
  return typeof lat === 'number' && typeof lng === 'number' && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

export function parsePlace(cookie: string | undefined): Place {
  try {
    const p = JSON.parse(cookie ?? '');
    if (isPoint(p.lat, p.lng) && typeof p.label === 'string' && p.label && (p.source === 'demo' || p.source === 'device')) {
      return { lat: p.lat, lng: p.lng, label: p.label.slice(0, 60), source: p.source };
    }
  } catch {}
  return DEMO_AREAS[0]!;
}
