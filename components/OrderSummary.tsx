import type { ReactNode } from 'react';
import { rupees } from '@/lib/time';
import type { Quote } from '@/lib/types';
import { Bill } from './Bill';

export function OrderSummary({ quote, error, loading, children }: { quote: Quote | null; error: string | null; loading: boolean; children: ReactNode }) {
  return (
    <section className="panel md:sticky md:top-24 short:static" aria-labelledby="summary" aria-busy={loading}>
      <h2 id="summary" className="text-xl font-semibold">
        Order summary
      </h2>
      {quote ? (
        <>
          <p className="mb-3 text-muted">
            {quote.restaurant.name}
            {quote.etaMinutes !== null && ` • about ${quote.etaMinutes} min, ${quote.distanceKm!.toLocaleString('en-IN')} km (estimated)`}
          </p>
          <ul className="mb-3 grid gap-2 border-b border-line pb-3">
            {quote.lines.map((l) => (
              <li key={l.key} className="flex justify-between gap-4">
                <span className="min-w-0">
                  {l.quantity} × {l.name}
                  {l.optionLabels.length > 0 && <span className="block text-sm text-muted">{l.optionLabels.join(', ')}</span>}
                </span>
                <span className="tabular-nums">{rupees(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <Bill bill={quote} code={quote.coupon?.code} />
        </>
      ) : (
        <p className="py-6 text-muted">{error ?? 'Working out your total…'}</p>
      )}
      {children}
    </section>
  );
}

export const CHECKOUT_GRID = 'grid items-start gap-6 md:grid-cols-[1fr_18rem] lg:grid-cols-[1fr_23rem]';
