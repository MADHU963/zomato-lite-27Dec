import type { Metadata } from 'next';
import { CheckoutSignIn } from '@/components/CheckoutSignIn';
import { CheckoutView } from '@/components/CheckoutView';
import { listAddresses } from '@/lib/addresses';
import { getUser } from '@/lib/auth';
import { getPlace } from '@/lib/place';

export const metadata: Metadata = { title: 'Checkout' };

export default async function CheckoutPage() {
  const user = await getUser();
  if (!user) return <CheckoutSignIn />;
  const [saved, place] = await Promise.all([listAddresses(user.id), getPlace()]);
  return <CheckoutView user={user} saved={saved} place={place} />;
}
