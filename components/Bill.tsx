import type { ReactNode } from 'react';
import { rupees } from '@/lib/time';

interface Amounts {
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  taxes: number;
  discount: number;
  total: number;
}

export function Bill({ bill, code }: { bill: Amounts; code?: string | null }) {
  const row = (label: string, value: ReactNode, tone = '') => (
    <div className={`flex justify-between gap-4 py-1 ${tone}`}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
  return (
    <dl>
      {row('Subtotal', rupees(bill.subtotal))}
      {row('Delivery fee', bill.deliveryFee ? rupees(bill.deliveryFee) : 'Free')}
      {row('Platform fee', rupees(bill.platformFee))}
      {row('Taxes (5%)', rupees(bill.taxes))}
      {bill.discount > 0 && row(`Discount${code ? ` (${code})` : ''}`, `−${rupees(bill.discount)}`, 'font-semibold text-veg')}
      <div className="mt-2 flex justify-between gap-4 border-t border-line pt-3 text-xl font-semibold">
        <dt>Total</dt>
        <dd className="tabular-nums" data-testid="total">
          {rupees(bill.total)}
        </dd>
      </div>
    </dl>
  );
}
