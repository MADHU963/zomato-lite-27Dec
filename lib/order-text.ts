import type { OrderStatus, OrderStep } from './types.ts';

export const STATUS: Record<OrderStatus, string> = {
  payment_pending: 'Waiting for payment',
  placed: 'Order placed',
  accepted: 'Accepted by the restaurant',
  preparing: 'Being prepared',
  ready: 'Ready for pickup',
  picked_up: 'Picked up',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const STEP_NOTE: Record<OrderStep, string> = {
  placed: 'We’ve sent your order to the restaurant.',
  accepted: 'The restaurant has confirmed your order.',
  preparing: 'Your food is being cooked.',
  ready: 'Packed and waiting for a delivery partner.',
  picked_up: 'A simulated delivery partner has your order.',
  out_for_delivery: 'On the way to you.',
  delivered: 'Enjoy your meal!',
};

export const isActive = (status: OrderStatus) => status !== 'delivered' && status !== 'cancelled';
