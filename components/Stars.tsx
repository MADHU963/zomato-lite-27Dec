const PATH = 'M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7-6.3-3.4-6.3 3.4 1.3-7L1.8 9.2l7.1-.9z';

export function StarShape({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d={PATH} fill="currentColor" strokeLinejoin="round" />
    </svg>
  );
}

/** Read-only stars. Fractions are drawn, so 4.2 fills four stars and a fifth of the last. */
export function Stars({ value, size = 'size-5' }: { value: number; size?: string }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className="inline-flex gap-0.5">
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i)) * 100;
        return (
          <span key={i} className={`relative ${size}`}>
            <StarShape className="absolute inset-0 text-star-empty" />
            <span className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - fill}% 0 0)` }}>
              <StarShape className="text-star" />
            </span>
          </span>
        );
      })}
    </span>
  );
}
