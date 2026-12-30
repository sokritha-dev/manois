import type { ReactNode } from 'react';

/** The sign of DopMe: a helmet, seen from the side, with the road in its glass. */
export const Helmet = () => (
  <svg viewBox="0 0 44 44" aria-hidden="true">
    <path d="M4 27C4 13 13 5 24 5c10 0 16 7 16 17v4H20l-3 9H10C6 35 4 32 4 27Z" fill="#ff7a1a" /><path d="M24 5c10 0 16 7 16 17v4H20l4-21Z" fill="#e85f05" />
    <path d="M20 17h20v7c0 4-3 7-7 7H17Z" fill="#14204d" /><path d="M23 28l4-8M30 28l2-8" stroke="#ffc23d" strokeWidth="1.800" strokeLinecap="round" />
    <path d="M10 35h9l2 4h-9q-2 0-2-2Z" fill="#14204d" />
  </svg>
);

/** One motorbike with its driver, from above, so that it can turn into every street. */
const Moto = ({ mine }: { mine?: boolean }) => (
  <g className={mine ? 'tx-moto tx-mine' : 'tx-moto'}><rect x="-3.500" y="-11" width="7" height="22" rx="3.500" fill="#14204d" /><path d="M-8-5H8" stroke="#14204d" strokeWidth="2.600" strokeLinecap="round" /><ellipse cy="1" rx="6.500" ry="5" fill={mine ? '#c4481a' : '#5a6fa8'} /><circle cy="0" r="4.600" fill={mine ? '#ff7a1a' : '#9db0dc'} /></g>
);

/** The streets that the motorbikes use. Each is a path from one side of the map to the other. */
const WAYS = ['M-20 70H420', 'M-20 150H420', 'M90-20V260', 'M200-20V260', 'M310-20V260', 'M-20 214L190 190 420 214'];

/** A small city that does not exist: a river, a market, a park, and streets with motorbikes. */
export function CityMap({ bikes, coming, rain, children }: { bikes: number; coming: boolean; rain: boolean; children?: ReactNode }) {
  return (
    <svg className="tx-map" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label={bikes ? `A map of the city with ${bikes} motorbikes` : 'A map of the city'}>
      <rect width="400" height="240" fill="#dfe6f2" />
      <path d="M356-10C330 40 372 90 344 140S352 210 330 250H410V-10Z" fill="#8fc4ea" />
      <rect x="104" y="84" width="82" height="52" rx="5" fill="#bfe0b4" /><g fill="#8cc07e"><circle cx="122" cy="102" r="7" /><circle cx="142" cy="118" r="8" /><circle cx="166" cy="100" r="9" /></g>
      <g fill="#cbd5e8"><rect x="14" y="14" width="62" height="42" rx="4" /><rect x="104" y="14" width="36" height="42" rx="4" /><rect x="148" y="14" width="38" height="42" rx="4" /><rect x="214" y="14" width="82" height="42" rx="4" /><rect x="14" y="84" width="62" height="24" rx="4" /><rect x="14" y="114" width="62" height="22" rx="4" /><rect x="214" y="84" width="40" height="52" rx="4" /><rect x="262" y="84" width="34" height="52" rx="4" /><rect x="14" y="164" width="62" height="34" rx="4" /><rect x="104" y="164" width="82" height="20" rx="4" /><rect x="214" y="164" width="82" height="26" rx="4" /></g>
      <g stroke="#ffffff" strokeWidth="11" fill="none">{WAYS.map((d) => <path key={d} d={d} />)}</g>
      <g transform="translate(232 98)"><rect width="46" height="24" rx="3" fill="#ffffff" /><path d="M0 0H46V8q-4 5-7.700 0-3.800 5-7.700 0-3.800 5-7.700 0-3.800 5-7.700 0-3.800 5-7.700 0Q3 13 0 8Z" fill="#e4572e" /></g>
      {Array.from({ length: bikes }, (_, i) => <g key={i} className="tx-ride" style={{ offsetPath: `path('${WAYS[i % WAYS.length]}')`, animationDuration: `${17 + ((i * 7) % 13)}s`, animationDelay: `${-((i * 5.3) % 17)}s` }}><Moto /></g>)}
      {coming && <g className="tx-coming" style={{ offsetPath: "path('M310-10V70H200V146')" }}><Moto mine /></g>}
      <g transform="translate(200 150)"><circle r="15" fill="#1d3fbf" opacity=".18" /><circle r="7.500" fill="#1d3fbf" stroke="#ffffff" strokeWidth="3" /></g>
      {rain && <g className="tx-rain" stroke="#4a6fb5" strokeWidth="1.600" strokeLinecap="round" opacity=".6">{Array.from({ length: 46 }, (_, i) => <path key={i} d={`M${(i * 53) % 410} ${(i * 37) % 240}l-3 10`} />)}</g>}
      {children}
    </svg>
  );
}
