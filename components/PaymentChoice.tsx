import { PAYMENT_METHODS, type PaymentMethod } from '@/lib/types';

const NOTES: Record<PaymentMethod, string> = {
  upi: 'Simulated UPI app',
  credit_card: 'Simulated card payment',
  debit_card: 'Simulated card payment',
  net_banking: 'Simulated bank page',
  cod: 'Pay when it arrives',
};

export function PaymentChoice({ value, onChange }: { value: PaymentMethod; onChange: (method: PaymentMethod) => void }) {
  return (
    <fieldset>
      <legend className="sr-only">Payment method</legend>
      <div className="grid gap-2 sm:max-md:grid-cols-2 lg:grid-cols-2">
        {(Object.entries(PAYMENT_METHODS) as [PaymentMethod, string][]).map(([key, label]) => (
          <label key={key} className="relative flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-line px-4 py-2 hover:border-brand has-checked:border-brand has-checked:bg-brand-soft">
            <input type="radio" name="payment" checked={value === key} onChange={() => onChange(key)} className="size-5 accent-brand" />
            <span>
              <span className="block font-semibold">{label}</span>
              <span className="block text-sm text-muted">{NOTES[key]}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
