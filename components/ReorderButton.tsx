'use client';

import { useRouter } from 'next/navigation';
import type { Order } from '@/lib/types';
import { useCart } from './Cart';

export function ReorderButton({ order, className = 'btn btn-sm btn-outline' }: { order: Order; className?: string }) {
  const cart = useCart();
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        cart.add(order.restaurant, order.items.map((i) => ({ dishId: i.dishId, quantity: i.quantity, options: i.options })), 'Added to your cart at today’s prices');
        router.push('/cart');
      }}
    >
      Reorder
    </button>
  );
}
