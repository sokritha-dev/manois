import { Box, onLeft, onRight, range } from './PartArt';

/** The company's home, from a market stall to a headquarters. */
export function Building({ stage, size = 150 }: { stage: number; size?: number }) {
  return (
    <svg className="art building" width={size} height={size} viewBox={stage === 5 || stage === 6 ? '-72 -142 144 192' : '-80 -112 160 166'} aria-hidden="true">
      <polygon className="lot" points="0,-46 78,-1 0,44 -78,-1" />
      {STAGES[stage]}
    </svg>
  );
}

const windows = (cols: number, rows: number, gapX = 10, gapY = 12) => range(cols * rows).map((i) => (
  <rect key={i} className={(i * 7) % 5 < 3 ? 'lamp' : 'slot'} x={6 + (i % cols) * gapX} y={8 + Math.floor(i / cols) * gapY} width={6} height={7.5} rx={1} />
));

function Awning({ x, y, z, w }: { x: number; y: number; z: number; w: number }) {
  const n = 6;
  return (
    <g transform={onLeft(x, y, z)} className="awning">
      {range(n).map((i) => <path key={i} className={i % 2 ? 'white' : ''} d={`M${(i * w) / n} 0H${((i + 1) * w) / n}V13A${w / n / 2} 4 0 0 1 ${(i * w) / n} 13Z`} />)}
    </g>
  );
}

const pineapple = (x: number, y: number, k: number) => <g key={k} transform={`translate(${x} ${y})`}><path className="leaf" d="M0-4L-5-9-1.5-8.5 0-13 1.5-8.5 5-9Z" /><ellipse className="fruit" rx={4.4} ry={5.6} /></g>;

const Tree = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}><rect className="trunk" x={-2} y={-8} width={4} height={10} /><circle className="leaf" cy={-17} r={11} /><path className="leaf-shade" d="M3-27.6A11 11 0 0 1 3-6.400A17 17 0 0 0 3-27.600Z" /></g>
);

const STAGES = [
  <g key="stall" className="b-stall">
    <Box x={-30} y={-24} w={5} d={5} h={52} tone="wood" />
    <Box x={26} y={-24} w={5} d={5} h={52} tone="wood" />
    <Box x={-32} y={-8} w={64} d={30} h={20} tone="wood" />
    {[[-20, -14], [-9, -8], [2, -2], [-10, -18], [1, -12], [12, -7], [-3, -21], [10, -17]].map(([x, y], i) => pineapple(x, y, i))}
    <Box x={-36} y={-28} z={52} w={72} d={36} h={5} tone="red" />
    <Awning x={-36} y={8} z={53} w={72} />
  </g>,
  <g key="shop" className="b-shop">
    <Box x={-34} y={-30} w={68} d={56} h={46} tone="cream">
      <rect className="door" x={8} y={16} width={15} height={30} rx={1} /><rect className="lamp" x={30} y={18} width={30} height={16} rx={1} />
    </Box>
    <Box x={-38} y={-34} z={46} w={76} d={64} h={7} tone="red" />
    <Awning x={-34} y={29} z={43} w={68} />
    {[[-2, 24], [8, 30], [18, 24]].map(([x, y], i) => pineapple(x + 10, y - 6, i))}
    <Tree x={-52} y={4} />
  </g>,
  <g key="office" className="b-office">
    <Box x={-36} y={-30} w={72} d={58} h={62} tone="blue">{windows(6, 3, 11, 14)}<rect className="door" x={29} y={48} width={14} height={14} /></Box>
    <g transform={onRight(36, 28, 62)}>{windows(5, 3, 11, 14)}</g>
    <Box x={-30} y={-24} z={62} w={26} d={22} h={10} tone="cream" />
    <Tree x={-58} y={2} /><Tree x={56} y={6} />
  </g>,
  <g key="tower" className="b-tower">
    <Box x={-40} y={-30} w={80} d={62} h={16} tone="cream"><rect className="door" x={33} y={3} width={14} height={13} /></Box>
    <Box x={-27} y={-25} z={16} w={54} d={48} h={84} tone="violet">{windows(5, 6, 9.6, 13)}</Box>
    <g transform={onRight(27, 23, 100)}>{windows(4, 6, 11, 13)}</g>
    <Tree x={-60} y={4} />
  </g>,
  <g key="hq" className="b-hq">
    <Box x={-44} y={-40} w={34} d={40} h={98} tone="blue">{windows(3, 7, 10, 13)}</Box>
    <g transform={onRight(-10, 0, 98)}>{windows(3, 7, 12, 13)}</g>
    <Box x={8} y={-40} w={34} d={40} h={78} tone="violet">{windows(3, 6, 10, 12)}</Box>
    <g transform={onRight(42, 0, 78)}>{windows(3, 6, 12, 12)}</g>
    <Box x={-42} y={2} w={82} d={34} h={22} tone="cream"><rect className="door" x={33} y={6} width={16} height={16} />{[8, 58].map((x) => <rect key={x} className="lamp" x={x} y={7} width={18} height={8} rx={1} />)}</Box>
    <Tree x={-62} y={8} /><Tree x={62} y={8} />
  </g>,
  <g key="lab" className="b-lab">
    <Box x={-46} y={-44} w={30} d={34} h={84} tone="blue">{windows(3, 6, 9, 12)}</Box>
    <g transform={onRight(-16, -10, 84)}>{windows(3, 6, 10, 12)}</g>
    <path className="dish-shade" d="M-6-126V-110H-1V-126Z" /><path className="dish" d="M-22-140A22 22 0 0 0 14-116Z" /><circle className="fruit" cx={-8} cy={-136} r={3.6} />
    <Box x={-8} y={-44} w={52} d={46} h={34} tone="lime">{windows(4, 2, 11.5, 13)}</Box>
    <g transform={onRight(44, 2, 34)}>{windows(4, 2, 11, 13)}</g>
    <path className="dome" d="M8-56A26 26 0 0 1 60-56A26 14 0 0 1 8-56Z" /><path className="dome-shade" d="M34-82A26 26 0 0 1 60-56A26 14 0 0 1 34-42Q46-60 34-82Z" />
    <Box x={-44} y={6} w={86} d={32} h={20} tone="cream"><rect className="door" x={35} y={5} width={16} height={15} />{[8, 60].map((x) => <rect key={x} className="lamp" x={x} y={6} width={18} height={8} rx={1} />)}</Box>
    <Tree x={-64} y={8} /><Tree x={64} y={8} />
  </g>,
  <g key="net" className="b-net">
    <Box x={-46} y={-44} w={30} d={34} h={72} tone="blue">{windows(3, 5, 9, 12)}</Box>
    <g transform={onRight(-16, -10, 72)}>{windows(3, 5, 10, 12)}</g>
    <Box x={14} y={-44} w={30} d={34} h={56} tone="violet">{windows(3, 4, 9, 12)}</Box>
    <g transform={onRight(44, -10, 56)}>{windows(3, 4, 10, 12)}</g>
    <path className="links" d="M-34-106 0-126 34-106 0-86Z" />
    {[[-18, -18], [-17.5, 21.5], [21.5, -17.5], [22, 22]].map(([x, y], i) => <Box key={i} x={x - 8} y={y - 8} z={100} w={16} d={16} h={16} tone={i % 3 ? 'gold' : 'cream'} />)}
    <Box x={-44} y={6} w={86} d={32} h={20} tone="cream"><rect className="door" x={35} y={5} width={16} height={15} />{[8, 60].map((x) => <rect key={x} className="lamp" x={x} y={6} width={18} height={8} rx={1} />)}</Box>
    <Tree x={-64} y={8} /><Tree x={64} y={8} />
  </g>,
  <g key="cinema" className="b-cinema">
    <Box x={-36} y={-32} w={72} d={60} h={56} tone="cream"><rect className="door" x={27} y={32} width={18} height={24} rx={1} />{[6, 50].map((x) => <g key={x}><rect className="frame" x={x} y={22} width={16} height={24} rx={1} /><circle className="fruit" cx={x + 8} cy={31} r={4.5} /></g>)}</Box>
    <Box x={-40} y={20} z={34} w={80} d={18} h={9} tone="gold">{range(9).map((i) => <circle key={i} className="bulb" cx={6 + i * 8.5} cy={4.500} r={2} />)}</Box>
    <Box x={-36} y={24} z={43} w={72} d={6} h={26} tone="red"><path className="reel" d="M29 5V21L45 13Z" /></Box>
    <Tree x={-60} y={6} /><Tree x={58} y={6} />
  </g>,
  <g key="dorm" className="b-dorm">
    <Box x={-40} y={-28} w={80} d={54} h={64} tone="brick">{range(12).map((i) => <rect key={i} className={i === 6 ? 'lamp' : 'pane'} x={7 + (i % 4) * 18.500} y={8 + Math.floor(i / 4) * 17} width={11} height={11} rx={1} />)}<rect className="door" x={33} y={48} width={14} height={16} rx={1} /></Box>
    <g transform={onRight(40, 26, 64)}>{range(9).map((i) => <rect key={i} className="pane" x={6 + (i % 3) * 16.500} y={8 + Math.floor(i / 3) * 17} width={10} height={11} rx={1} />)}</g>
    <Box x={-44} y={-32} z={64} w={88} d={62} h={6} tone="cream" />
    <Tree x={-64} y={6} /><Tree x={62} y={4} />
  </g>,
  <g key="stand" className="b-stand">
    <Tree x={-46} y={-14} />
    <Box x={-30} y={-26} w={4} d={4} h={50} tone="wood" /><Box x={28} y={-26} w={4} d={4} h={50} tone="wood" />
    <Box x={-30} y={-20} w={60} d={16} h={14} tone="wood" />
    <Box x={-36} y={-32} z={50} w={74} d={40} h={5} tone="blue" /><Awning x={-36} y={8} z={51} w={74} />
    {[[-22, 24], [14, 40]].map(([x, y]) => (
      <g key={x} transform={`translate(${x} ${y})`} className="moto"><circle className="tyre" cx={-13} r={8} /><circle className="tyre" cx={15} r={8} /><circle className="hub" cx={-13} r={3} /><circle className="hub" cx={15} r={3} /><path className="frame" d="M-13 0L-7-9H8L15 0H4L0-3H-6Z" /><path className="seat" d="M-15-10Q-6-14 4-10L2-7H-12Z" /><path className="bar" d="M8-9L11-19H6" /></g>
    ))}
  </g>,
  <g key="cottage" className="b-cottage">
    <Tree x={-52} y={-6} />
    <Box x={-34} y={-32} w={56} d={50} h={36} tone="cream"><rect className="door" x={20} y={12} width={15} height={24} rx={1} />{[4, 40].map((x) => <rect key={x} className="lamp" x={x} y={10} width={11} height={12} rx={1} />)}</Box>
    <Box x={-40} y={-38} z={36} w={68} d={62} h={7} tone="brick" /><Box x={-31} y={-29} z={43} w={50} d={44} h={7} tone="brick" /><Box x={-20} y={-18} z={50} w={28} d={22} h={6} tone="brick" />
    <Box x={34} y={18} w={4} d={4} h={18} tone="wood" /><Box x={27} y={12} z={18} w={18} d={15} h={14} tone="red"><rect className="mouth-slot" x={3} y={4} width={12} height={2.600} rx={1} /></Box>
  </g>,
];