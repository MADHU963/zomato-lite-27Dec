'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

/**
 * A bar along the top while the next page is on its way.
 * Used instead of loading.tsx: with that, Next 15.5 drops router.refresh() on pages whose data streams in.
 */
export function NavProgress() {
  const here = `${usePathname()}?${useSearchParams()}`;
  const [from, setFrom] = useState<string | null>(null);
  const busy = from === here;

  useEffect(() => {
    const start = (url: string) => {
      const to = new URL(url, location.href);
      if (to.origin === location.origin && to.pathname + to.search !== location.pathname + location.search) setFrom(here);
    };
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
      if (link && !link.target && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) start(link.href);
    };
    const onSubmit = (e: SubmitEvent) => (e.target as HTMLFormElement).getAttribute('role') === 'search' && setFrom(here);
    document.addEventListener('click', onClick);
    document.addEventListener('submit', onSubmit);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('submit', onSubmit);
    };
  }, [here]);

  // Searching for the same thing again goes nowhere, so never leave the bar running.
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setFrom(null), 10_000);
    return () => clearTimeout(timer);
  }, [busy]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-1">
      {busy && (
        <>
          <span className="sr-only">Loading the next page…</span>
          <span className="block h-full origin-left animate-progress bg-gradient-to-r from-pink-deep via-bee to-sky" />
        </>
      )}
    </div>
  );
}
