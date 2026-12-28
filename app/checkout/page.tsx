import type { Metadata } from 'next';
import { CheckoutSignIn } from '@/components/CheckoutSignIn';
import { CheckoutView } from '@/components/CheckoutView';
import { listAddresses } from '@/lib/addresses';
import { getUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Checkout' };

export default async function CheckoutPage() {
  const user = await getUser();
  if (!user) return <CheckoutSignIn />;
  return <CheckoutView user={user} saved={await listAddresses(user.id)} />;
}
