import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Message } from '@/components/Message';
import { ReviewWizard } from '@/components/ReviewWizard';
import { requireUser } from '@/lib/auth';
import { getOrder } from '@/lib/orders';
import { getDishes } from '@/lib/restaurants';

export const metadata: Metadata = { title: 'Review your order' };

export default async function ReviewOrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const user = await requireUser(`/orders/${number}/review`);
  const order = await getOrder(user.id, number);
  if (!order) notFound();
  if (order.status !== 'delivered' || order.reviewed) {
    return (
      <Message title={order.reviewed ? 'You’ve reviewed this order' : 'Not delivered yet'} action={<Link href={`/orders/${number}`} className="btn btn-primary">View order</Link>}>
        {order.reviewed ? 'Each order gets one review. Thank you for yours.' : 'You can review this order once it arrives.'}
      </Message>
    );
  }
  const ordered = new Set(order.items.map((i) => i.dishId));
  const dishes = (await getDishes(order.restaurant.id)).filter((d) => ordered.has(d.id));
  return (
    <main className="mx-auto max-w-xl px-5 pt-8 pb-16">
      <ReviewWizard restaurant={order.restaurant} dishes={dishes} order={{ number, customerName: user.name }} />
    </main>
  );
}
