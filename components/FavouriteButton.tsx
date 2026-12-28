'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { send } from '@/lib/client';
import { useCart } from './Cart';
import { Icon } from './Icon';

export function FavouriteButton({ restaurantId, name, initial, signedIn }: { restaurantId: number; name: string; initial: boolean; signedIn: boolean }) {
  const { toast } = useCart();
  const router = useRouter();
  const path = usePathname();
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (!signedIn) return router.push(`/login?next=${encodeURIComponent(path)}`);
    setBusy(true);
    const result = await send('/api/favourites', { restaurantId, saved: !saved });
    setBusy(false);
    if (!result.ok) return toast(result.error);
    setSaved(!saved);
    toast(saved ? `${name} removed from favourites` : `${name} saved to favourites`);
  }
  return (
    <button type="button" onClick={toggle} disabled={busy} aria-pressed={saved} className="btn btn-sm btn-outline gap-2">
      <Icon name="heart" filled={saved} />
      {saved ? 'Saved' : 'Save'}
    </button>
  );
}
