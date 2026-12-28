import type { Metadata } from 'next';
import { CartView } from '@/components/CartView';
import { listCoupons } from '@/lib/coupons';

export const metadata: Metadata = { title: 'Your cart' };
export const dynamic = 'force-dynamic';

export default async function CartPage() {
  return <CartView coupons={await listCoupons()} />;
}
