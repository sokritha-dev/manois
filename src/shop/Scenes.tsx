import type { ReactNode } from 'react';

/** The photos on the website for friends. They are drawings, so they show nobody who exists. */
const SCENES: Record<string, { alt: string; art: ReactNode }> = {
  cake: {
    alt: 'A birthday cake with three candles',
    art: <><rect width="160" height="110" fill="#ffd9c7" /><path d="M0 78h160v32H0z" fill="#e79a7c" /><path d="M10 8q20 18 40 0t40 0 40 0 40 0" fill="none" stroke="#fff" strokeWidth="2" />{[18, 52, 90, 128].map((x, i) => <path key={x} d={`M${x} 13l8 13 7-13z`} fill={['#7a5bb0', '#f2b632', '#3f9d86', '#e4572e'][i]} />)}<ellipse cx="80" cy="88" rx="46" ry="8" fill="#fff" /><rect x="46" y="54" width="68" height="32" rx="6" fill="#fff6ee" /><path d="M46 60q0-8 8-8h52q8 0 8 8v6q-6 8-11 0-6 8-12 0-6 8-11 0-6 8-12 0-6 8-11 0-6 8-11 0z" fill="#e4572e" />{[62, 80, 98].map((x) => <g key={x}><rect x={x - 2} y="36" width="4" height="17" fill="#7a5bb0" /><path d={`M${x} 25q5 6 0 11-5-5 0-11z`} fill="#ffb21f" /></g>)}</>,
  },
  sea: {
    alt: 'The sea in the evening, with a small boat',
    art: <><rect width="160" height="110" fill="#ffc27a" /><circle cx="112" cy="50" r="17" fill="#fff0c9" /><rect y="56" width="160" height="34" fill="#3f7f9d" /><path d="M94 60h36M100 66h24M105 72h14" stroke="#ffe3ab" strokeWidth="2.500" strokeLinecap="round" /><path d="M0 90q40-10 80 0t80-2v22H0z" fill="#f0d6a4" /><path d="M34 64h34l-7 9H41z" fill="#3b2a55" /><path d="M50 62V36l17 24z" fill="#fff" /></>,
  },
  football: {
    alt: 'A football in front of a goal',
    art: <><rect width="160" height="110" fill="#a9dcf0" /><path d="M0 58h160v52H0z" fill="#5aa85a" /><path d="M0 74h160M0 94h160" stroke="#4f974f" strokeWidth="9" /><path d="M38 66V24h84v42" fill="none" stroke="#fff" strokeWidth="4" /><path d="M50 24v42M62 24v42M74 24v42M86 24v42M98 24v42M110 24v42M38 38h84M38 52h84" stroke="#fff" strokeWidth=".8" /><circle cx="66" cy="86" r="11" fill="#fff" /><path d="M66 80l5.500 4-2 6.500h-7l-2-6.500zM56 82l3-5M76 82l-3-5M59 95l3-4M73 95l-3-4" fill="#26202a" stroke="#26202a" strokeWidth="1.600" /></>,
  },
  cat: {
    alt: 'A cat that sleeps on a laptop',
    art: <><rect width="160" height="110" fill="#d9e8df" /><path d="M0 84h160v26H0z" fill="#b98a5e" /><path d="M96 80l16-44h38l-14 44z" fill="#59616e" /><path d="M101 76l13-36h31l-12 36z" fill="#bfe3f2" /><path d="M30 80h92l6 8H26z" fill="#8a93a1" /><path d="M28 80c-4-26 16-36 38-34 24 2 36 14 32 34z" fill="#f0a04b" /><path d="M46 48q4 8 2 14M60 46q4 8 2 14M74 49q3 7 1 13" stroke="#c9742a" strokeWidth="4" strokeLinecap="round" fill="none" /><circle cx="36" cy="66" r="15" fill="#f0a04b" /><path d="M23 60l-1-14 11 6zM41 51l10-7 1 14z" fill="#f0a04b" /><path d="M28 66q3 3 6 0M40 66q3 3 6 0" stroke="#26202a" strokeWidth="1.800" fill="none" strokeLinecap="round" /><path d="M35 71h4l-2 2.500z" fill="#d9512c" /></>,
  },
  baby: {
    alt: 'A baby in a yellow blanket',
    art: <><rect width="160" height="110" fill="#e6defa" /><path d="M20 110c0-34 26-52 60-52s60 18 60 52z" fill="#ffd35c" /><path d="M48 110c4-30 14-44 32-44s28 14 32 44" fill="none" stroke="#e8b22f" strokeWidth="4" /><circle cx="80" cy="50" r="26" fill="#e9b48a" /><path d="M54 46a26 26 0 0 1 52 0q-26-14-52 0z" fill="#ffd35c" /><path d="M66 54q4 4 8 0M86 54q4 4 8 0" stroke="#26202a" strokeWidth="2" fill="none" strokeLinecap="round" /><path d="M75 63q5 5 10 0" stroke="#a3452c" strokeWidth="2.400" fill="none" strokeLinecap="round" /><circle cx="64" cy="60" r="4" fill="#ef8f76" opacity=".6" /><circle cx="96" cy="60" r="4" fill="#ef8f76" opacity=".6" /></>,
  },
  lunch: {
    alt: 'A plate with rice, an egg and vegetables',
    art: <><rect width="160" height="110" fill="#c9553d" /><path d="M0 0h20v110H0zM40 0h20v110H40zM80 0h20v110H80zM120 0h20v110h-20z" fill="#fff" opacity=".12" /><circle cx="78" cy="56" r="42" fill="#fff" /><circle cx="78" cy="56" r="34" fill="#f3f0ea" /><path d="M54 52q8-20 26-17 10 2 10 13-2 17-18 18-16 0-18-14z" fill="#fff" stroke="#e2dccf" strokeWidth="1.500" /><circle cx="93" cy="62" r="14" fill="#fff" stroke="#e8e2d6" /><circle cx="93" cy="61" r="6.500" fill="#ffb21f" /><path d="M60 74q10 10 24 8" stroke="#3f9d4f" strokeWidth="7" strokeLinecap="round" fill="none" /><circle cx="66" cy="74" r="4" fill="#e4572e" /><path d="M132 20v72M140 20v72" stroke="#5a3a22" strokeWidth="3.500" strokeLinecap="round" /></>,
  },
};
export type SceneName = 'cake' | 'sea' | 'football' | 'cat' | 'baby' | 'lunch';

export const Scene = ({ name }: { name: SceneName }) => <svg className="scene-photo" viewBox="0 0 160 110" preserveAspectRatio="xMidYMid slice" role="img" aria-label={SCENES[name].alt}>{SCENES[name].art}</svg>;

/** The sign of FriendBook: an open album, and two friends who look at each other from its pages. */
export const AlbumSign = () => (
  <svg viewBox="0 0 44 44" aria-hidden="true">
    <path d="M22 11C17 7 9 6.500 3 8.500V35c6-2 14-1.500 19 2.500 5-4 13-4.500 19-2.500V8.500C35 6.500 27 7 22 11Z" fill="#ff8f6b" />
    <path d="M22 11c5-4 13-4.500 19-2.500V35c-6-2-14-1.500-19 2.500Z" fill="#ffd35c" />
    <circle cx="13" cy="18" r="4.200" fill="#3b2a55" /><path d="M6 31c0-5 3-7.500 7-7.500s7 2.500 7 7.500q-7-2.500-14 0Z" fill="#3b2a55" />
    <circle cx="31" cy="18" r="4.200" fill="#3b2a55" /><path d="M24 31c0-5 3-7.500 7-7.500s7 2.500 7 7.500q-7-2.500-14 0Z" fill="#3b2a55" />
  </svg>
);
