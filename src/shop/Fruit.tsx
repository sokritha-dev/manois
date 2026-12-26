/** Fruit drawn with light, shade and soft focus, so product pictures look like photographs. */
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export type FruitKind = 'pineapple' | 'young' | 'dragon' | 'longan' | 'pomelo' | 'coconut' | 'lunch' | 'cut';

/** Shared colours. Drawn once for each shop page. */
export function FruitPaint() {
  const stops = (...list: [number, string, number?][]) => list.map(([o, c, a]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a ?? 1} />);
  const round = (id: string, ...list: [number, string, number?][]) => <radialGradient id={id} cx="0.36" cy="0.28" r="0.82">{stops(...list)}</radialGradient>;
  return (
    <svg width="0" height="0" className="paint" aria-hidden="true">
      <defs>
        {round('f-ripe', [0, '#ffe88f'], [0.3, '#ffc940'], [0.68, '#f79a1c'], [1, '#bd5412'])}
        {round('f-raw', [0, '#d9ec92'], [0.35, '#9cc64a'], [0.72, '#5f9431'], [1, '#2f5a1d'])}
        {round('f-pink', [0, '#ff9cc0'], [0.4, '#ec3f82'], [0.8, '#b81a5c'], [1, '#7c0f3f'])}
        {round('f-tan', [0, '#f0d6a4'], [0.45, '#cf9f5e'], [0.85, '#94652f'], [1, '#64401b'])}
        {round('f-lime', [0, '#f8f3a4'], [0.4, '#dcd957'], [0.78, '#a3ac33'], [1, '#646e1d'])}
        {round('f-coco', [0, '#c4e08a'], [0.45, '#79ab42'], [0.85, '#437327'], [1, '#274917'])}
        <radialGradient id="f-blush" cx="0.72" cy="0.38" r="0.5">{stops([0, '#e5402a', 0.75], [0.6, '#ea5a2c', 0.3], [1, '#ea5a2c', 0])}</radialGradient>
        <linearGradient id="f-leaf" x1="0" y1="0" x2="1" y2="1">{stops([0, '#8ccf56'], [1, '#2e6b22'])}</linearGradient>
        <linearGradient id="f-flesh" x1="0" y1="0" x2="0" y2="1">{stops([0, '#ffd94f'], [1, '#f8a51d'])}</linearGradient>
        <linearGradient id="f-wood" x1="0" y1="0" x2="0" y2="1">{stops([0, '#b98a58'], [1, '#7a5130'])}</linearGradient>
        <linearGradient id="f-wall" x1="0" y1="0" x2="1" y2="1">{stops([0, '#fdf4d9'], [1, '#e9d9ae'])}</linearGradient>
        <linearGradient id="f-garden" x1="0" y1="0" x2="1" y2="1">{stops([0, '#dcebae'], [0.5, '#88b45e'], [1, '#3c6e3b'])}</linearGradient>
        <filter id="f-soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3.2" /></filter>
        <filter id="f-far" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="11" /></filter>
        <clipPath id="f-body"><ellipse cx="58" cy="67" rx="27" ry="33" /></clipPath>
        <linearGradient id="f-crown" x1="0" y1="1" x2="0" y2="0">{stops([0, '#1f5a2a'], [1, '#7cc15a'])}</linearGradient>
        <radialGradient id="f-shade" cx="0.34" cy="0.3" r="0.8">{stops([0, '#ffffff', 0.3], [0.45, '#ffffff', 0], [1, '#4a1d02', 0.6])}</radialGradient>
      </defs>
    </svg>
  );
}

const Shadow = ({ y = 97, w = 42 }) => <ellipse cx="62" cy={y} rx={w} ry="6.5" fill="#3a2208" opacity="0.38" filter="url(#f-soft)" />;
const Leaf = ({ x = 0, y = 0, turn = 0 }) => <g transform={`translate(${x} ${y}) rotate(${turn})`}><path d="M0 0C8-15 26-20 42-13C32 1 15 7 0 0Z" fill="url(#f-leaf)" /><path d="M2 0C14-7 27-11 40-12.500" fill="none" stroke="#d9efb0" strokeWidth="1" opacity="0.7" /></g>;

/** Rows of eyes, set like bricks and squeezed towards the sides, so the fruit looks round. */
const EYES = range(9).flatMap((row) => range(8).map((i) => {
  const across = (i - 3.5 + (row % 2 ? 0.5 : 0)) / 3.6;
  return { x: 58 + 27 * Math.sin((Math.max(-1, Math.min(1, across)) * Math.PI) / 2), y: 36 + row * 7.8, w: Math.max(1.2, 5.6 * Math.cos((across * Math.PI) / 2.2)) };
}));
const LEAVES: [number, number][] = [[-64, 24], [64, 24], [-44, 32], [44, 32], [-26, 38], [26, 38], [-10, 43], [12, 42], [0, 34], [-34, 22], [34, 22], [-15, 25], [16, 25]];

function Whole({ young = false }) {
  return (
    <g>
      {LEAVES.map(([turn, long]) => <path key={turn} transform={`translate(58 38) rotate(${turn})`} d={`M-5 2C-6 ${-long * 0.5} -3 ${-long * 0.8} 0 ${-long}C3 ${-long * 0.8} 6 ${-long * 0.5} 5 2Z`} fill="url(#f-crown)" stroke="#1b4a22" strokeWidth="0.7" />)}
      <ellipse cx="58" cy="67" rx="27" ry="33" fill={young ? '#6d9436' : '#c9720f'} />
      <g clipPath="url(#f-body)">
        {EYES.map(({ x, y, w }, i) => <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}><path d={`M0-5.4L${w}0 0 5.4 ${-w}0Z`} fill={young ? '#a9c95a' : '#fbb526'} /><path d={`M0-3L${w * 0.5}.6 0 2.6 ${-w * 0.5}.6Z`} fill={young ? '#54782b' : '#a8540c'} opacity="0.75" /></g>)}
        <rect x="28" y="30" width="60" height="74" fill="url(#f-shade)" />
      </g>
    </g>
  );
}

/** Two round slices, cut across the fruit. */
const Slices = () => (
  <g>
    {[[40, 58], [78, 66]].map(([x, y]) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        <ellipse cy="4" rx="33" ry="30" fill="#a8540c" /><ellipse rx="33" ry="30" fill="#e89a1c" /><ellipse rx="30" ry="27" fill="url(#f-flesh)" />
        {range(18).map((i) => <path key={i} transform={`rotate(${i * 20}) scale(1 0.92)`} d="M0-11V-26" stroke="#dd8b10" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />)}
        <ellipse rx="8.5" ry="7.5" fill="#fff0a8" /><path d="M-20-14C-12-22 2-24 12-20" fill="none" stroke="#fff6c4" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      </g>
    ))}
  </g>
);

function Shape({ kind }: { kind: FruitKind }) {
  switch (kind) {
    case 'pineapple': return <><Shadow w={34} /><Whole /></>;
    case 'young': return <><Shadow w={34} /><Whole young /></>;
    case 'cut': return <><Shadow y={92} w={48} /><Slices /></>;
    case 'dragon': return (
      <>
        <Shadow />
        <ellipse cx="50" cy="60" rx="31" ry="37" fill="url(#f-pink)" />
        {[[50, 22, 0], [32, 34, -28], [68, 34, 28], [24, 56, -48], [50, 44, 4], [76, 56, 48], [36, 66, -20], [64, 68, 22]].map(([x, y, r]) => (
          <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${r})`}><path d="M-8 10C-8-2-3-11 0-17C3-11 8-2 8 10Z" fill="#df3a7a" /><path d="M-4-4C-3-10-1-14 0-17C1-14 3-10 4-4Z" fill="#a8cc55" /></g>
        ))}
        <ellipse cx="38" cy="44" rx="6" ry="13" transform="rotate(18 38 44)" fill="#ffffff" opacity="0.4" filter="url(#f-soft)" />
        <circle cx="86" cy="72" r="24" fill="#c92367" /><circle cx="85" cy="71" r="20.5" fill="#fbf8f6" />
        {Array.from({ length: 46 }, (_, i) => { const a = i * 2.4; const d = Math.sqrt(i) * 2.75; return <ellipse key={i} cx={85 + Math.cos(a) * d} cy={71 + Math.sin(a) * d} rx="0.9" ry="1.2" fill="#2a2326" />; })}
      </>
    );
    case 'longan': return (
      <>
        <Shadow w={48} />
        <path d="M60 4C58 26 50 40 36 54M59 22C68 36 80 44 88 54M58 30C58 46 60 56 60 66" fill="none" stroke="#6b4a22" strokeWidth="2.6" strokeLinecap="round" />
        {[[34, 56, 14], [60, 52, 14], [87, 58, 14], [46, 74, 15], [74, 76, 15], [26, 78, 13], [60, 88, 13], [94, 82, 12]].map(([x, y, r]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r={r} fill="url(#f-tan)" /><circle cx={x - r * 0.35} cy={y - r * 0.4} r={r * 0.24} fill="#ffffff" opacity="0.55" /></g>)}
        <Leaf x={60} y={8} turn={8} />
      </>
    );
    case 'pomelo': return (
      <>
        <Shadow w={50} />
        <path d="M46 14C72 12 84 38 82 60C80 86 62 97 45 97C26 97 9 84 9 60C9 36 24 15 46 14Z" fill="url(#f-lime)" />
        <ellipse cx="33" cy="38" rx="12" ry="7" transform="rotate(-40 33 38)" fill="#ffffff" opacity="0.5" filter="url(#f-soft)" />
        <circle cx="84" cy="72" r="26" fill="#cfd050" /><circle cx="84" cy="72" r="23.500" fill="#fffbe6" />
        {Array.from({ length: 10 }, (_, i) => <path key={i} d="M84 70C80 62 79 56 80.500 52C83 50.500 85 50.500 87.500 52C89 56 88 62 84 70Z" fill="#f4a39a" transform={`rotate(${i * 36} 84 72)`} />)}
      </>
    );
    case 'coconut': return (
      <>
        <Shadow w={44} />
        <path d="M60 18C88 18 103 38 101 62C99 86 82 98 60 98C38 98 21 86 19 62C17 38 32 18 60 18Z" fill="url(#f-coco)" />
        <ellipse cx="60" cy="27" rx="27" ry="10" fill="#f2ead2" /><ellipse cx="60" cy="27" rx="17" ry="6" fill="#fffdf6" /><ellipse cx="60" cy="28" rx="12" ry="3.800" fill="#dfe9e2" />
        <path d="M62 28 74-6 88-9" fill="none" stroke="#e5484d" strokeWidth="4.500" strokeLinecap="round" /><path d="M62 28 74-6 88-9" fill="none" stroke="#ffffff" strokeWidth="4.500" strokeDasharray="4 6" />
        <ellipse cx="38" cy="56" rx="7" ry="16" transform="rotate(12 38 56)" fill="#ffffff" opacity="0.35" filter="url(#f-soft)" />
      </>
    );
    case 'lunch': return (
      <>
        <Shadow w={54} />
        <path d="M8 42H112L104 92C103 96 100 98 96 98H24C20 98 17 96 16 92Z" fill="#c99a63" /><path d="M60 42H112L104 92C103 96 100 98 96 98H60Z" fill="#a97a45" />
        <path d="M4 34H116V43H4Z" fill="#e0b780" />
        <path d="M10 34C14 18 30 12 44 16C54 10 60 16 60 34Z" fill="#fbf8ee" />
        {[[70, 22], [84, 18], [98, 24], [76, 32], [92, 33], [106, 32], [64, 32]].map(([x, y]) => <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(12)`}><rect x="-7" y="-7" width="14" height="13" rx="2.500" fill="url(#f-flesh)" /><path d="M-5-5H5" stroke="#fff2b0" strokeWidth="2" strokeLinecap="round" /></g>)}
        {[[24, 22], [34, 18], [44, 24], [30, 28], [50, 28]].map(([x, y]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx="1.300" ry="0.800" fill="#3b3226" />)}
        <Leaf x={52} y={24} turn={-20} />
      </>
    );
  }
}

const WALLS = ['#f6ecd2', '#dfead0', '#f8dfe2', '#e6e2f2', '#fbe5c8'];

/** A product photograph: soft wall, table, and one fruit in the light. */
export function Photo({ kind, wall = 0, label }: { kind: FruitKind; wall?: number; label: string }) {
  return (
    <svg viewBox="0 0 160 130" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} className="photograph">
      <rect width="160" height="130" fill={WALLS[wall % WALLS.length]} />
      <ellipse cx="38" cy="18" rx="70" ry="46" fill="#ffffff" opacity="0.6" filter="url(#f-far)" />
      <rect y="92" width="160" height="38" fill="#000000" opacity="0.07" />
      <g transform="translate(20 12)"><Shape kind={kind} /></g>
    </svg>
  );
}

/** The big picture at the top of the page: a basket on a wooden table, with the garden out of focus. */
export function Basket() {
  const at = (x: number, y: number, size: number, turn: number, young = false) => <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}><Whole young={young} /></g>;
  return (
    <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" className="photograph" role="img" aria-label="A basket of ripe pineapples on a wooden table">
      <rect width="640" height="400" fill="url(#f-garden)" />
      <g filter="url(#f-far)">
        {[[70, 60, 70, '#cfe39a'], [190, 30, 60, '#5d944b'], [330, 80, 80, '#a9cf74'], [470, 40, 70, '#4d8544'], [600, 90, 80, '#8fbd62'], [120, 170, 60, '#467a40'], [540, 190, 70, '#3a6a38'], [400, 150, 34, '#fff6c9']].map(([x, y, r, c]) => <circle key={`${x}`} cx={x} cy={y} r={r} fill={c as string} />)}
      </g>
      <rect y="292" width="640" height="108" fill="url(#f-wood)" />
      {[306, 330, 362].map((y) => <path key={y} d={`M0 ${y}C160 ${y - 5} 320 ${y + 6} 640 ${y - 2}`} stroke="#5d3b1f" strokeWidth="1.600" opacity="0.4" fill="none" />)}
      <ellipse cx="350" cy="350" rx="220" ry="22" fill="#2c1706" opacity="0.5" filter="url(#f-soft)" />
      {[at(150, 84, 1.6, -9), at(232, 58, 1.7, -3), at(316, 56, 1.7, 3), at(402, 72, 1.6, 10), at(194, 98, 1.6, -4, true), at(276, 92, 1.7, 2), at(362, 100, 1.6, 5)]}
      <path d="M176 236H556L522 340C519 349 512 354 502 354H232C222 354 215 349 212 340Z" fill="#b57a3d" />
      <g fill="none" stroke="#7a4b1f" strokeWidth="7" opacity="0.55">{range(9).map((i) => <path key={i} d={`M${196 + i * 42} 240 ${222 + i * 34} 352`} />)}{[262, 290, 318].map((y) => <path key={y} d={`M${184 + (y - 240) * 0.32} ${y}H${548 - (y - 240) * 0.32}`} />)}</g>
      <rect x="164" y="226" width="404" height="20" rx="10" fill="#d59a57" />
      <path d="M166 232H566" stroke="#f3c78c" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      <g transform="translate(34 262) scale(1.15)"><Slices /></g>
    </svg>
  );
}
