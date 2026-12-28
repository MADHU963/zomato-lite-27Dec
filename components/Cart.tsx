'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { send } from '@/lib/client';
import type { CartItem, Quote } from '@/lib/types';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { usePlace } from './place-context';

interface CartState {
  restaurantId: number | null;
  restaurantName: string;
  items: CartItem[];
  coupon: string | null;
}
type Options = Record<string, string[]>;
interface Shop {
  id: number;
  name: string;
}

const EMPTY: CartState = { restaurantId: null, restaurantName: '', items: [], coupon: null };
const KEY = 'bitebee-cart';
const itemKey = (dishId: number, options: Options) =>
  [dishId, ...Object.entries(options).filter(([, v]) => v.length).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${[...v].sort().join('+')}`)].join('|');

const isCart = (c: unknown): c is CartState => typeof c === 'object' && c !== null && Array.isArray((c as CartState).items);

interface CartApi extends CartState {
  /** False until the saved cart has been read. */
  ready: boolean;
  count: number;
  quantityOf: (dishId: number) => number;
  add: (shop: Shop, items: { dishId: number; quantity: number; options: Options }[], message: string) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeOne: (dishId: number) => void;
  drop: (keys: string[]) => void;
  setCoupon: (code: string | null) => void;
  clear: () => void;
  toast: (message: string) => void;
}
const Context = createContext<CartApi | null>(null);
export function useCart() {
  const cart = useContext(Context);
  if (!cart) throw new Error('useCart needs CartProvider');
  return cart;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartState>(EMPTY);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState<{ text: string; id: number } | null>(null);
  const [swap, setSwap] = useState<(() => void) | null>(null);

  useEffect(() => {
    const read = () => {
      try {
        const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
        setCart(isCart(saved) ? saved : EMPTY);
      } catch {}
    };
    read();
    setReady(true);
    // Another tab changed the cart.
    const onStorage = (e: StorageEvent) => e.key === KEY && read();
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(cart));
    } catch {}
  }, [cart, ready]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 3500);
    return () => clearTimeout(timer);
  }, [message]);

  const toast = useCallback((text: string) => setMessage({ text, id: Date.now() }), []);

  const api = useMemo<CartApi>(() => {
    const keep = (items: CartItem[], c: CartState): CartState => (items.length ? { ...c, items } : EMPTY);
    return {
      ...cart,
      ready,
      count: cart.items.reduce((n, i) => n + i.quantity, 0),
      quantityOf: (dishId) => cart.items.reduce((n, i) => (i.dishId === dishId ? n + i.quantity : n), 0),
      add(shop, added, text) {
        const apply = (fresh: boolean) => {
          setCart((c) => {
            const items = fresh ? [] : c.items.map((i) => ({ ...i }));
            for (const a of added) {
              const key = itemKey(a.dishId, a.options);
              const same = items.find((i) => i.key === key);
              if (same) same.quantity = Math.min(20, same.quantity + a.quantity);
              else items.push({ ...a, key });
            }
            return { restaurantId: shop.id, restaurantName: shop.name, items, coupon: fresh ? null : c.coupon };
          });
          toast(text);
        };
        // One restaurant per order. Ask before throwing away what is there.
        if (cart.items.length && cart.restaurantId !== shop.id) setSwap(() => () => apply(true));
        else apply(false);
      },
      setQuantity: (key, quantity) =>
        setCart((c) => keep(quantity < 1 ? c.items.filter((i) => i.key !== key) : c.items.map((i) => (i.key === key ? { ...i, quantity: Math.min(20, quantity) } : i)), c)),
      removeOne: (dishId) =>
        setCart((c) => {
          const last = c.items.findLast((i) => i.dishId === dishId);
          if (!last) return c;
          return keep(last.quantity > 1 ? c.items.map((i) => (i === last ? { ...i, quantity: i.quantity - 1 } : i)) : c.items.filter((i) => i !== last), c);
        }),
      drop: (keys) => setCart((c) => keep(c.items.filter((i) => !keys.includes(i.key)), c)),
      setCoupon: (coupon) => setCart((c) => ({ ...c, coupon })),
      clear: () => setCart(EMPTY),
      toast,
    };
  }, [cart, ready, toast]);

  return (
    <Context.Provider value={api}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 lg:bottom-8">
        {message && (
          <p key={message.id} className="flex animate-rise items-center gap-2 rounded-xl bg-ink px-4 py-3 font-medium text-white shadow-lift">
            <Icon name="check" className="size-5 text-bee" />
            {message.text}
          </p>
        )}
      </div>
      <Dialog
        open={swap !== null}
        onClose={() => setSwap(null)}
        title="Start a new cart?"
        footer={
          <div className="flex gap-3">
            <button type="button" className="btn btn-sm btn-quiet flex-1" onClick={() => setSwap(null)}>
              Keep my cart
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary flex-1"
              onClick={() => {
                swap?.();
                setSwap(null);
              }}
            >
              Start new cart
            </button>
          </div>
        }
      >
        <p className="text-muted">
          Your cart has dishes from {cart.restaurantName}. Each order comes from one restaurant, so adding this will empty it first.
        </p>
      </Dialog>
    </Context.Provider>
  );
}

/** Keeps the server's price for the current cart up to date, including when the delivery location changes. Bump `version` to price again after something the cart can't see has changed. */
export function useQuote(addressId?: number | null, version = 0) {
  const cart = useCart();
  const [state, setState] = useState<{ quote: Quote | null; error: string | null; loading: boolean }>({ quote: null, error: null, loading: true });
  const latest = useRef(0);
  const [attempt, setAttempt] = useState(0);
  const { ready, items, restaurantId, coupon } = cart;
  const { drop, toast } = cart;
  const { place } = usePlace();
  const where = place && `${place.localityId} ${place.lat} ${place.lng}`;

  useEffect(() => {
    if (!ready) return;
    const turn = ++latest.current;
    if (!items.length) return setState({ quote: null, error: null, loading: false });
    setState((s) => ({ ...s, loading: true }));
    const timer = setTimeout(async () => {
      const result = await send<Quote>('/api/quote', { restaurantId, items, couponCode: coupon, addressId });
      if (turn !== latest.current) return;
      if (!result.ok) return setState((s) => ({ ...s, error: result.error, loading: false }));
      setState({ quote: result.data, error: null, loading: false });
      if (result.data.dropped.length) {
        drop(result.data.dropped);
        toast('A dish is no longer on the menu, so we removed it.');
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [ready, items, restaurantId, coupon, addressId, where, version, attempt, drop, toast]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}
