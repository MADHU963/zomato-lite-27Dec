const P = '#F48FB1', D = '#E85D91', B = '#75B9F2', K = '#3478C9', Y = '#FFD45C', G = '#238B57', W = '#fff';
type Shape = [path: string, fill: string];

// Small landmark drawings on a 64 × 40 grid. The ground line is y = 38.
const ART: Record<string, Shape[]> = {
  gateway: [['M12 38V16h40v22h-9V28a4 4 0 0 0-8 0v10h-6V28a4 4 0 0 0-8 0v10Z', Y], ['M10 13h44v4H10Z', D], ['M14 13V8l3-4 3 4v5ZM44 13V8l3-4 3 4v5Z', P], ['M25 13a7 7 0 0 1 14 0Z', K]],
  arch: [['M18 38V10h28v28h-8V22a6 6 0 0 0-12 0v16Z', Y], ['M15 7h34v4H15ZM21 3h22v4H21Z', D]],
  bridge: [['M2 30h60v4H2Z', K], ['M14 38V8h5v30ZM45 38V8h5v30Z', D], ['M2 28 16 9l16 12L48 9l14 19h-5L48 15 32 26 16 15 7 28Z', B]],
  dome: [['M8 38V22h48v16Z', B], ['M23 22a9 9 0 0 1 18 0ZM30.500 13V6h3v7Z', D], ['M12 26h4v12h-4ZM20 26h4v12h-4ZM40 26h4v12h-4ZM48 26h4v12h-4Z', W], ['M28 28h8v10h-8Z', K]],
  gopuram: [['M14 38 20 10h24l6 28Z', P], ['M19 6h26v4H19ZM22 3h20v3H22Z', Y], ['M18 18h28v2.500H18ZM16.500 25h31v2.500h-31Z', D], ['M28 30h8v8h-8Z', K]],
  fort: [['M6 38V18h4v-4h4v4h4v-4h4v4h20v-4h4v4h4v-4h4v4h4v20Z', Y], ['M25 38V28a7 7 0 0 1 14 0v10Z', D], ['M12 24h4v6h-4ZM48 24h4v6h-4Z', K]],
  charminar: [['M16 38V20h32v18h-7V32a9 9 0 0 0-18 0v6Z', Y], ['M12 38V12h5v26ZM47 38V12h5v26Z', B], ['M11 12a3.500 5 0 0 1 7 0ZM46 12a3.500 5 0 0 1 7 0Z', D], ['M22 20v-5h20v5Z', P]],
  towers: [['M8 38V16h12v22Z', B], ['M23 38V6h14v32Z', K], ['M40 38V12h14v26Z', P], ['M26 11h3v3h-3ZM31 11h3v3h-3ZM26 18h3v3h-3ZM31 18h3v3h-3ZM26 25h3v3h-3ZM31 25h3v3h-3ZM43 17h8v2h-8ZM43 23h8v2h-8ZM43 29h8v2h-8ZM11 21h6v2h-6ZM11 27h6v2h-6Z', W]],
  church: [['M16 38V20l16-9 16 9v18Z', W], ['M16 20l16-9 16 9h-4l-12-6-12 6Z', K], ['M12 38V16h7v22ZM45 38V16h7v22Z', B], ['M12 16l3.500-7 3.500 7ZM45 16l3.500-7 3.500 7Z', D], ['M28 38v-9a4 4 0 0 1 8 0v9ZM31 3h2v8h-2ZM29 5h6v2h-6Z', D]],
  palm: [['M4 34c8-4 14 3 22 0s14 3 22 0 8 0 12 0v4H4Z', B], ['M30 36c0-10 1-15 4-22l3 1c-3 7-4 12-4 21Z', '#B9793B'], ['M35 14c-6-6-13-5-17 0 6-1 11 0 17 0Zm0 0c-7 0-11 4-11 10 3-5 6-7 11-10Zm0 0c1-7 8-10 14-7-5 1-9 3-14 7Zm0 0c7-2 13 1 14 8-4-4-8-6-14-8Z', G]],
  palace: [['M6 38V24h52v14Z', P], ['M22 24v-8h20v8Z', Y], ['M25 16a7 7 0 0 1 14 0ZM8 24a5 5 0 0 1 10 0ZM46 24a5 5 0 0 1 10 0Z', D], ['M11 30h4v8h-4ZM21 30h4v8h-4ZM39 30h4v8h-4ZM49 30h4v8h-4Z', W], ['M29 28h6v10h-6Z', K]],
  kite: [['M34 4 50 18 34 32 20 18Z', D], ['M34 4 50 18H20Z', Y], ['M33 32c-2 5-10 0-13 6h3c2-3 9 0 12-5Z', K], ['M8 12l5 4-5 5-4-5Z', B]],
  diamond: [['M20 8h24l10 11-22 19L10 19Z', B], ['M20 8 10 19h12l10-11 10 11h12L44 8Z', '#CFE6FC'], ['M22 19h20L32 38Z', K]],
  clock: [['M23 38V14h18v24Z', Y], ['M21 14l11-10 11 10Z', D], ['M32 25a5.500 5.500 0 1 0 0-11 5.500 5.500 0 0 0 0 11Z', W], ['M31 16.500h2v3.500h3v1.500h-5Z', K], ['M28 38v-7a4 4 0 0 1 8 0v7Z', K], ['M8 38V26h12v12ZM44 38V26h12v12Z', P]],
  boat: [['M4 32c8-3 14 3 22 0s14 3 22 0 8 0 12 0v6H4Z', B], ['M10 24h44c-2 6-6 9-10 9H20c-5 0-8-3-10-9Z', '#B9793B'], ['M20 24a12 9 0 0 1 24 0Z', Y], ['M30 24v-5h5v5Z', K]],
  lighthouse: [['M26 38l3-24h7l3 24Z', W], ['M27.700 24h9.600l.7 6H27ZM29 14h7l.4 4h-7.800Z', D], ['M29 8h7v6h-7Z', Y], ['M28 8l4.500-5L37 8Z', K], ['M4 35c8-3 14 3 22 0s14 3 22 0 8 0 12 0v3H4Z', B]],
  umbrella: [['M31 14h2.500v24H31Z', '#B9793B'], ['M12 20a20 15 0 0 1 40 0Z', D], ['M22 20a10 15 0 0 1 20 0Z', Y], ['M30 3h4v3h-4Z', K], ['M12 20h40v2.500H12Z', K]],
  tree: [['M30 38V24h4v14Z', '#B9793B'], ['M32 4a12 12 0 0 1 11 16 8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8A12 12 0 0 1 32 4Z', G], ['M8 38V30h12v8ZM44 38V28h12v10Z', B], ['M8 30l6-5 6 5ZM44 28l6-5 6 5Z', D]],
};
const BY_CITY: Record<string, string> = {
  ludhiana: 'clock', mumbai: 'gateway', delhi: 'arch', kolkata: 'bridge', bengaluru: 'dome', chennai: 'gopuram', pune: 'fort', hyderabad: 'charminar', lucknow: 'palace', gurugram: 'towers',
  noida: 'towers', panaji: 'church', margao: 'palm', indore: 'palace', ahmedabad: 'kite', surat: 'diamond', vadodara: 'palace', rajkot: 'clock', gandhinagar: 'tree', kochi: 'boat',
  thiruvananthapuram: 'gopuram', kozhikode: 'lighthouse', thrissur: 'umbrella',
};

/** A drawing for a city. New cities get a plain skyline until someone draws them one. */
export function CityArt({ slug, className = 'h-10 w-16' }: { slug: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 40" className={className} aria-hidden="true">
      {ART[BY_CITY[slug] ?? 'towers']!.map(([d, fill]) => (
        <path key={d} d={d} fill={fill} stroke="#293447" strokeWidth="1.200" strokeLinejoin="round" />
      ))}
      <path d="M1 38.500h62" stroke="#293447" strokeWidth="1.500" strokeLinecap="round" />
    </svg>
  );
}

/** A made-up map with a delivery pin and the BiteBee bee. */
export function MapArt({ className = 'h-32' }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-blue-soft ${className}`} aria-hidden="true">
      <svg viewBox="0 0 480 150" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 size-full">
        <rect width="480" height="150" fill="#EEF7FF" />
        <path d="M-10 122c70-30 120 14 200-6s150-44 310-22v70H-10Z" fill="#CFE6FC" />
        <g fill="#FFF1F6" stroke="#F9C9DA" strokeWidth="1.500">
          <rect x="18" y="14" width="74" height="42" rx="8" />
          <rect x="112" y="10" width="58" height="50" rx="8" />
          <rect x="318" y="12" width="66" height="36" rx="8" />
          <rect x="402" y="18" width="62" height="44" rx="8" />
        </g>
        <rect x="190" y="12" width="104" height="44" rx="12" fill="#D9F0E2" />
        <g fill="none" strokeLinecap="round">
          <path d="M-10 78h140c40 0 60-12 110-12h250M102-10v88M304-10v76M392-10v170M180 66v100" stroke="#fff" strokeWidth="13" />
          <path d="M52 78h78c40 0 60-12 110-12" stroke="#E85D91" strokeWidth="4" strokeDasharray="2 10" />
        </g>
        <circle cx="52" cy="78" r="8" fill="#3478C9" stroke="#fff" strokeWidth="3" />
        <path d="M240 68s-22-18-22-36a22 22 0 0 1 44 0c0 18-22 36-22 36Z" fill="#E85D91" stroke="#293447" strokeWidth="3" />
        <circle cx="240" cy="32" r="9" fill="#fff" />
      </svg>
      <img src="/brand/bitebee-mascot.svg" alt="" width={84} height={95} className="absolute right-[14%] bottom-1 h-[78%] w-auto" />
    </div>
  );
}
