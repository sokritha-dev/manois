import type { ReactNode } from 'react';

export interface Film { id: string; title: string; about: string; year: number; minutes: number; stars: number; seen: number }

/** Films that nobody ever made. */
export const FILM_LIST: Film[] = [
  { id: 'crab', title: 'The Crab and the Moon', about: 'A crab wants to go home. The moon has other plans.', year: 1996, minutes: 94, stars: 5, seen: 62 },
  { id: 'bus', title: 'Last Bus to Kampot', about: 'Nine strangers, one bus, no brakes.', year: 1994, minutes: 108, stars: 4, seen: 18 },
  { id: 'umbrella', title: 'Twelve Umbrellas', about: 'It has not rained for a year. Who is buying them all?', year: 1997, minutes: 117, stars: 4, seen: 80 },
  { id: 'kite', title: 'The Paper Kite', about: 'Two brothers, one string.', year: 1991, minutes: 88, stars: 5, seen: 35 },
  { id: 'drum', title: 'The Quiet Drummer', about: 'She won every contest. Nobody ever heard her.', year: 1995, minutes: 101, stars: 3, seen: 0 },
  { id: 'house', title: 'A House on Long Legs', about: 'Grandmother says the house walks at night.', year: 1998, minutes: 96, stars: 4, seen: 0 },
];

const umbrella = (x: number, y: number, r: number, a: string, b: string) => (
  <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
    <circle r={r} fill={a} />
    {[0, 60, 120, 180, 240, 300].map((t, i) => i % 2 === 0 && <path key={t} transform={`rotate(${t})`} d={`M0 0L${r} 0A${r} ${r} 0 0 1 ${r / 2} ${r * 0.866}Z`} fill={b} />)}
    <circle r={r * 0.13} fill="#2b1a16" />
  </g>
);

const ART: Record<string, ReactNode> = {
  crab: <>
    <rect width="120" height="170" fill="#0e4a52" /><circle cx="62" cy="62" r="42" fill="#f7d774" /><circle cx="50" cy="50" r="7" fill="#e8bf4e" /><circle cx="76" cy="72" r="10" fill="#e8bf4e" /><circle cx="70" cy="42" r="4" fill="#e8bf4e" />
    <path d="M0 122Q30 112 60 122T120 122V170H0Z" fill="#0a343b" />
    <g stroke="#d8432b" strokeWidth="5" strokeLinecap="round" fill="none"><path d="M38 122 24 132M40 128 28 141M82 122 96 132M80 128 92 141M42 112C28 108 24 98 26 88M78 112C92 108 96 98 94 88" /></g>
    <ellipse cx="60" cy="119" rx="24" ry="15" fill="#ee5a3a" /><path d="M26 92C16 86 18 74 27 74 24 80 28 82 32 78 36 86 32 92 26 92ZM94 92C104 86 102 74 93 74 96 80 92 82 88 78 84 86 88 92 94 92Z" fill="#ee5a3a" /><path d="M53 106V97M67 106V97" stroke="#ee5a3a" strokeWidth="3" /><circle cx="53" cy="95" r="4" fill="#fff" /><circle cx="67" cy="95" r="4" fill="#fff" /><circle cx="54" cy="94" r="2" /><circle cx="68" cy="94" r="2" />
  </>,
  bus: <>
    <rect width="120" height="170" fill="#f2a23a" /><circle cx="88" cy="46" r="24" fill="#fbe3a2" /><path d="M0 92 34 56 62 88 86 64 120 96V170H0Z" fill="#b9472b" /><path d="M0 116 40 92 120 118V170H0Z" fill="#7c2c23" />
    <g transform="rotate(12 56 122)"><rect x="16" y="98" width="82" height="36" rx="6" fill="#1b7a75" /><rect x="16" y="116" width="82" height="6" fill="#f7d774" />{[22, 38, 54, 70].map((x) => <rect key={x} x={x} y="103" width="12" height="10" rx="2" fill="#fbf1d8" />)}<rect x="87" y="103" width="11" height="13" rx="2" fill="#fbf1d8" /><circle cx="34" cy="136" r="8" fill="#231815" /><circle cx="80" cy="136" r="8" fill="#231815" /><circle cx="34" cy="136" r="3" fill="#c9b9a0" /><circle cx="80" cy="136" r="3" fill="#c9b9a0" /></g>
  </>,
  umbrella: <><rect width="120" height="170" fill="#e9dcc0" />{umbrella(30, 32, 24, '#d8432b', '#a92f1f')}{umbrella(88, 24, 20, '#1b7a75', '#12595a')}{umbrella(74, 74, 28, '#f3b02f', '#d58f14')}{umbrella(18, 92, 22, '#0e4a52', '#0a343b')}{umbrella(104, 122, 24, '#d8432b', '#a92f1f')}{umbrella(52, 132, 25, '#2f6f9f', '#235478')}<path d="M50 98c4 0 6 3 6 7l5 12-4 1-3-7v12h-8v-12l-3 7-4-1 5-12c0-4 2-7 6-7Z" fill="#2b1a16" /></>,
  kite: <>
    <rect width="120" height="170" fill="#8fc7d3" /><path d="M8 40C20 30 34 34 38 42 50 38 56 48 50 54H12C2 54 2 44 8 40Z" fill="#fff" opacity=".85" /><path d="M70 76C80 68 94 70 98 78 108 76 112 84 108 90H72C64 90 64 80 70 76Z" fill="#fff" opacity=".7" />
    <path d="M78 14 102 44 74 74 58 38Z" fill="#d8432b" /><path d="M78 14 74 74 102 44Z" fill="#f3b02f" /><path d="M58 38 102 44" stroke="#7c2c23" strokeWidth="2" /><path d="M74 74C62 92 86 98 70 112 58 122 60 128 46 138" fill="none" stroke="#2b1a16" strokeWidth="1.6" />
    <path d="M0 146Q50 128 120 146V170H0Z" fill="#4f7f45" /><g fill="#2b1a16"><circle cx="42" cy="124" r="5" /><path d="M36 150V134Q42 126 48 134V150ZM22 152v-11q5-7 10 0v11Z" /><circle cx="27" cy="133" r="4.500" /></g>
  </>,
  drum: <>
    <rect width="120" height="170" fill="#7c2c23" />{Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30} 60 78)`} d="M60 78 52-60H68Z" fill="#8f382b" />)}
    <path d="M26 70 34 122Q60 136 86 122L94 70Z" fill="#d8432b" /><path d="M30 92 90 92 86 122Q60 136 34 122Z" fill="#b9361f" /><path d="M29 74 40 118 48 78 60 124 72 78 80 118 91 74" fill="none" stroke="#f3b02f" strokeWidth="2.500" /><ellipse cx="60" cy="70" rx="35" ry="12" fill="#fbf1d8" stroke="#f3b02f" strokeWidth="4" />
    <g strokeLinecap="round"><path d="M22 28 52 64M98 28 68 64" stroke="#f7d774" strokeWidth="5" /></g><circle cx="52" cy="64" r="5" fill="#fff" /><circle cx="68" cy="64" r="5" fill="#fff" />
  </>,
  house: <>
    <rect width="120" height="170" fill="#28305a" />{[[14, 20], [40, 10], [96, 26], [108, 60], [20, 58], [72, 16]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.600" fill="#fff" />)}
    <path d="M0 140Q60 124 120 140V170H0Z" fill="#161b38" /><path d="M36 92 26 144M50 92 56 144M72 92 66 144M84 92 96 144" stroke="#8a5a34" strokeWidth="5" strokeLinecap="round" /><rect x="30" y="60" width="60" height="34" fill="#c98a4e" /><path d="M18 62 60 28 102 62Z" fill="#d8432b" /><path d="M60 28 102 62H60Z" fill="#a92f1f" /><path d="M56 30 60 14 64 30Z" fill="#f3b02f" />
    <rect x="40" y="70" width="14" height="14" fill="#f7d774" /><rect x="66" y="70" width="14" height="14" fill="#f7d774" /><path d="M47 70V84M73 70V84" stroke="#8a5a34" strokeWidth="2" /><circle cx="73" cy="77" r="3" fill="#2b1a16" />
  </>,
};

export const Poster = ({ film }: { film: Film }) => <svg className="poster" viewBox="0 0 120 170" role="img" aria-label={`Poster: ${film.title}`} preserveAspectRatio="xMidYMid slice">{ART[film.id]}</svg>;

/** The sign of RongKon: the front of an old cinema, with a film running through it. */
export const Marquee = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 37V15H35V37Z" fill="#0e4a52" /><path d="M20 3 37 15H3Z" fill="#d8432b" /><path d="M3 15H37V21H3Z" fill="#f3b02f" />{[7, 13.500, 20, 26.500, 33].map((x) => <circle key={x} cx={x} cy="18" r="1.500" fill="#fff" />)}<path d="M15 25V34L24 29.500Z" fill="#fbf1d8" /></svg>
);
