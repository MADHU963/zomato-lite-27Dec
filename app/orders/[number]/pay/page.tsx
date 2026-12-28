import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PaymentView } from '@/components/PaymentView';
import { requireUser } from '@/lib/auth';
import { getOrder } from '@/lib/orders';

export const metadata: Metadata = { title: 'Payment' };

export default async function PayPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const user = await requireUser(`/orders/${number}/pay`);
  const order = await getOrder(user.id, number);
  if (!order) notFound();
  if (order.status !== 'payment_pending') redirect(`/orders/${number}`);
  return (
    <main className="mx-auto max-w-xl px-5 pt-8">
      <PaymentView number={number} total={order.total} initial={order.paymentMethod} last="choose" />
    </main>
  );
}
