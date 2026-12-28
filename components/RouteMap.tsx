import { ORDER_STEPS, type OrderStep } from '@/lib/types';

const ROUTE = 'M56 138 L112 138 Q124 138 124 126 L124 92 Q124 80 136 80 L236 80 Q248 80 248 68 L248 56 Q248 44 260 44 L344 44';
const PROGRESS: Partial<Record<OrderStep, number>> = { picked_up: 0.18, out_for_delivery: 0.62, delivered: 1 };

function Pin({ x, y, d }: { x: number; y: number; d: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0C-9-12-16-18-16-28a16 16 0 0 1 32 0C16-18 9-12 0 0Z" className="fill-brand" />
      <path d={d} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" transform="translate(-9 -37) scale(.75)" />
    </g>
  );
}

/** A drawing of the trip, not a real map: nobody is really riding. The bee moves with the order's status. */
export function RouteMap({ step, restaurant, home }: { step: OrderStep; restaurant: string; home: string }) {
  const progress = PROGRESS[step] ?? 0;
  return (
    <figure className="mb-6">
      <svg viewBox="0 -18 400 190" className="w-full rounded-2xl bg-blue-soft" role="img" aria-label={`Illustrated route from ${restaurant} to ${home}. Step ${ORDER_STEPS.indexOf(step) + 1} of ${ORDER_STEPS.length}.`}>
        <g stroke="#fff" strokeWidth="9" fill="none">
          <path d="M-5 138H405M-5 80H405M-5 44H405M124-25V181M248-25V181M56-25V181M344-25V181M-5 6H405M186-25V181M300 80V181" />
        </g>
        <rect x="136" y="92" width="40" height="36" rx="6" className="fill-veg-soft" />
        <rect x="258" y="90" width="34" height="38" rx="6" className="fill-veg-soft" />
        <path d={ROUTE} fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-sky/50" strokeDasharray="1 9" />
        <path d={ROUTE} fill="none" strokeWidth="5" pathLength="1" strokeDasharray="1 1" strokeDashoffset={1 - progress} className="stroke-blue transition-[stroke-dashoffset] duration-1000 ease-out" strokeOpacity={progress ? 1 : 0} />
        <Pin x={56} y={134} d="M7 3v7a3 3 0 0 0 6 0V3M10 13v8M17 21V3c-2 1-3 4-3 8h3" />
        <Pin x={344} y={40} d="M3 11.500 12 4l9 7.500M5.500 10v9.500h13V10" />
        <g className="transition-[offset-distance] duration-1000 ease-out" style={{ offsetPath: `path("${ROUTE}")`, offsetDistance: `${progress * 100}%`, offsetRotate: '0deg' }}>
          <circle r="19" fill="#fff" className="stroke-bee" strokeWidth="3" />
          <image href="/brand/bitebee-mascot.svg" x="-14" y="-14" width="28" height="28" />
        </g>
      </svg>
      <figcaption className="mt-2 text-sm text-muted">Illustration of the simulated delivery, not a live map.</figcaption>
    </figure>
  );
}
