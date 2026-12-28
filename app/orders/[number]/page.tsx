import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OrderView } from '@/components/OrderView';
import { requireUser } from '@/lib/auth';
import { getOrder } from '@/lib/orders';

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ new?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Order ${(await params).number}` };
}

export default async function OrderPage({ params, searchParams }: Props) {
  const { number } = await params;
  const user = await requireUser(`/orders/${number}`);
  const order = await getOrder(user.id, number);
  if (!order) notFound();
  return <OrderView order={order} isNew={(await searchParams).new === '1'} />;
}
