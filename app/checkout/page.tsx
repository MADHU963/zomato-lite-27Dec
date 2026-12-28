import type { Metadata } from 'next';
import { CheckoutView } from '@/components/CheckoutView';
import { listAddresses } from '@/lib/addresses';
import { requireUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Checkout' };

export default async function CheckoutPage() {
  const user = await requireUser('/checkout');
  return <CheckoutView user={user} saved={await listAddresses(user.id)} />;
}
