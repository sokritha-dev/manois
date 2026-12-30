import type { ReactNode } from 'react';
import type { InstanceView, Kind } from '../engine/types';

/** What the drawing needs to know about the live state of a part. */
export interface ArtState {
  machines: InstanceView[];
  /** 0 to 1: how full a cache is. */
  fill: number;
  waiting: number;
  active: boolean;
}

const IDLE: ArtState = { machines: [], fill: 0, waiting: 0, active: false };
const C = Math.cos(Math.PI / 6);
const S = 0.5;

const px = (x: number, y: number) => (x - y) * C;
const py = (x: number, y: number, z: number) => (x + y) * S - z;
const pt = (x: number, y: number, z: number) => `${px(x, y).toFixed(1)},${py(x, y, z).toFixed(1)}`;

/** Places flat drawing on the top of something: x runs to the lower right, y to the lower left. */
export const onTop = (x: number, y: number, z: number) => `matrix(${C} ${S} ${-C} ${S} ${px(x, y)} ${py(x, y, z)})`;
/** The side that faces the lower left. x runs right, y runs down from the top edge. */
export const onLeft = (x: number, y: number, z: number) => `matrix(${C} ${S} 0 1 ${px(x, y)} ${py(x, y, z)})`;
/** The side that faces the lower right. */
export const onRight = (x: number, y: number, z: number) => `matrix(${C} ${-S} 0 1 ${px(x, y)} ${py(x, y, z)})`;

interface BoxProps {
  x: number; y: number; z?: number; w: number; d: number; h: number;
  tone?: string;
  ghost?: boolean;
  children?: ReactNode;
}

/** A solid block, lit from the upper left. Children are drawn on its left side. */
export function Box({ x, y, z = 0, w, d, h, tone = 'part', ghost, children }: BoxProps) {
  const t = z + h;
  return (
    <g className={`box tone-${tone}${ghost ? ' ghost' : ''}`}>
      <polygon className="top" points={[pt(x, y, t), pt(x + w, y, t), pt(x + w, y + d, t), pt(x, y + d, t)].join(' ')} />
      <polygon className="left" points={[pt(x, y + d, t), pt(x + w, y + d, t), pt(x + w, y + d, z), pt(x, y + d, z)].join(' ')} />
      <polygon className="right" points={[pt(x + w, y + d, t), pt(x + w, y, t), pt(x + w, y, z), pt(x + w, y + d, z)].join(' ')} />
      {children && <g transform={onLeft(x, y + d, t)}>{children}</g>}
    </g>
  );
}

function Cylinder({ x, y, z = 0, r, h, tone = 'part', dead }: { x: number; y: number; z?: number; r: number; h: number; tone?: string; dead?: boolean }) {
  const cx = px(x, y);
  const top = py(x, y, z + h);
  const bottom = py(x, y, z);
  const rx = r * 1.22;
  const ry = r * 0.7;
  return (
    <g className={`box tone-${dead ? 'dead' : tone}`}>
      <path className="left" d={`M${cx - rx} ${top}V${bottom}A${rx} ${ry} 0 0 0 ${cx} ${bottom + ry}V${top + ry}Z`} />
      <path className="right" d={`M${cx + rx} ${top}V${bottom}A${rx} ${ry} 0 0 1 ${cx} ${bottom + ry}V${top + ry}Z`} />
      <ellipse className="top" cx={cx} cy={top} rx={rx} ry={ry} />
    </g>
  );
}

export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const load = (m?: InstanceView) => (m && m.slots ? Math.min(1, m.busy / m.slots) : 0);

function Rack({ x, y, m }: { x: number; y: number; m?: InstanceView }) {
  const down = m?.state === 'down';
  const lit = Math.round(load(m) * 6);
  const hot = load(m) > 0.95;
  return (
    <Box x={x} y={y} w={22} d={26} h={56} tone={down ? 'dead' : 'part'} ghost={m?.state === 'booting'}>
      {range(6).map((i) => (
        <g key={i}>
          <rect className="slot" x={3} y={5 + i * 8.2} width={16} height={5.6} rx={1.2} />
          {!down && 6 - i <= lit && <rect className={hot ? 'lamp hot' : 'lamp'} x={4.4} y={6.4 + i * 8.2} width={13.2} height={2.8} rx={1} />}
        </g>
      ))}
    </Box>
  );
}

const DRAWINGS: Record<Kind, (s: ArtState) => ReactNode> = {
  server: ({ machines }) => {
    const shown = machines.length ? machines.slice(0, 3) : [undefined];
    const start = -(shown.length * 26) / 2;
    return shown.map((m, i) => <Rack key={i} x={start + i * 26 + 2} y={-13} m={m} />);
  },

  db: ({ machines }) => {
    const main = machines.find((m) => m.primary) ?? machines[0];
    const others = machines.filter((m) => m !== main).slice(0, 2);
    const discs = (x: number, y: number, r: number, h: number, m?: InstanceView) => {
      const lit = Math.ceil(load(m) * 3 - 0.15);
      return range(3).map((i) => (
        <Cylinder key={i} x={x} y={y} z={i * (h + 2.5)} r={r} h={h} dead={m?.state === 'down'} tone={i < lit ? (load(m) > 0.95 ? 'hot' : 'lit') : 'part'} />
      ));
    };
    return (
      <>
        {others.map((m, i) => <g key={i}>{discs(i ? 16 : -26, i ? -38 : -20, 13, 9, m)}</g>)}
        {discs(others.length ? 14 : 0, others.length ? 12 : 0, 25, 14, main)}
      </>
    );
  },

  cache: ({ machines, fill }) => {
    const down = machines[0]?.state === 'down';
    const lit = Math.ceil(fill * 16);
    return (
      <>
        <Box x={-32} y={-32} w={64} d={64} h={16} tone={down ? 'dead' : 'part'}>
          {range(6).map((i) => <rect key={i} className="pin" x={5 + i * 10} y={9} width={4.5} height={7} />)}
        </Box>
        <g transform={onTop(-32, -32, 16)}>
          {range(16).map((i) => (
            <rect key={i} className={!down && i < lit ? 'cell on' : 'cell'} x={7 + (i % 4) * 13} y={7 + Math.floor(i / 4) * 13} width={11} height={11} rx={2} />
          ))}
        </g>
      </>
    );
  },

  queue: ({ machines, waiting }) => {
    const items = waiting <= 0 ? 0 : Math.min(5, 1 + Math.floor(Math.log10(waiting + 1) * 1.4));
    return (
      <>
        <Box x={-46} y={-14} w={92} d={28} h={10} tone={machines[0]?.state === 'down' ? 'dead' : 'part'}>
          {range(6).map((i) => <circle key={i} className="slot" cx={9 + i * 15} cy={5} r={3} />)}
        </Box>
        <g transform={onTop(-46, -14, 10)}><rect className="belt" x={3} y={4} width={86} height={20} rx={3} /></g>
        {range(items).map((i) => <Box key={i} x={-42 + i * 17} y={-8} z={10} w={13} d={15} h={13} tone={items >= 5 ? 'hot' : 'item'} />)}
      </>
    );
  },

  worker: ({ machines, active }) => {
    const shown = machines.length ? machines.slice(0, 2) : [undefined];
    return shown.map((m, i) => {
      const x = shown.length === 1 ? -22 : -44 + i * 46;
      const down = m?.state === 'down';
      return (
        <g key={i}>
          <Box x={x} y={-22} w={42} d={42} h={26} tone={down ? 'dead' : 'part'}>
            <rect className="slot" x={6} y={9} width={30} height={7} rx={2} />
            {!down && load(m) > 0 && <rect className={load(m) > 0.95 ? 'lamp hot' : 'lamp'} x={7.5} y={10.5} width={27 * load(m)} height={4} rx={1.5} />}
          </Box>
          <g transform={onTop(x + 21, -1, 26)}>
            <g className={active && !down && load(m) > 0 ? 'gear turning' : 'gear'}>
              {range(8).map((k) => <rect key={k} x={-3.2} y={-16} width={6.4} height={8} rx={1.4} transform={`rotate(${k * 45})`} />)}
              <circle r={11.5} />
              <circle className="hole" r={4.6} />
            </g>
          </g>
        </g>
      );
    });
  },

  lb: ({ machines }) => (
    <>
      <Box x={-33} y={-33} w={66} d={66} h={20} tone={machines[0]?.state === 'down' ? 'dead' : 'part'}>
        {range(4).map((i) => <rect key={i} className="slot" x={7 + i * 14} y={7} width={9} height={6} rx={1.5} />)}
      </Box>
      <g transform={onTop(-33, -33, 20)} className="mark">
        <path d="M10 33H26M26 33C38 33 34 13 52 13M26 33H52M26 33C38 33 34 53 52 53" />
        <path d="M46 7.5 53 13 46 18.5M46 27.5 53 33 46 38.5M46 47.5 53 53 46 58.5" />
      </g>
    </>
  ),

  function: ({ active }) => (
    <>
      <Box x={-32} y={-32} w={64} d={64} h={8} />
      {[[-26, -26], [2, -26], [-26, 2], [2, 2]].map(([x, y], i) => <Box key={i} x={x} y={y} z={8} w={24} d={24} h={i === 0 ? 30 : 22} ghost={!active && i > 0} tone={i === 0 ? 'lit' : 'part'} />)}
      <path className="bolt" transform={`translate(${px(-14, -14)} ${py(-14, -14, 62)})`} d="M4-15-9 3H-1L-4 16 9-3H1Z" />
    </>
  ),

  stream: ({ machines, active }) => {
    const tone = machines[0]?.state === 'down' ? 'dead' : 'part';
    return (
      <>
        <Box x={-38} y={-20} w={76} d={40} h={12} tone={tone} />
        <g transform={onTop(-38, -20, 12)}><path className="lanes" d="M3 10H73M3 20H73M3 30H73" /></g>
        {[[-30, -16], [-8, -16], [14, -16], [-24, -4], [2, -4], [22, -4], [-32, 8], [-6, 8], [18, 8]].map(([x, y], i) => <Box key={i} x={x} y={y} z={12} w={11} d={7} h={active || i % 2 ? 8 : 5} tone="item" />)}
      </>
    );
  },

  live: ({ machines, active }) => {
    const down = machines[0]?.state === 'down';
    return (
      <>
        <Box x={-28} y={-28} w={56} d={56} h={18} tone={down ? 'dead' : 'part'}>{range(5).map((i) => <rect key={i} className={active && !down ? 'lamp' : 'slot'} x={6 + i * 10} y={6} width={6} height={5} rx={1} />)}</Box>
        <g className={active && !down ? 'mast on' : 'mast'}>
          <path className="pole" d="M-3-72H3L7-18H-7Z" /><circle cy={-76} r={6} />
          <path className="waves" d="M-14-88A18 18 0 0 0-14-64M14-88A18 18 0 0 1 14-64M-23-96A30 30 0 0 0-23-56M23-96A30 30 0 0 1 23-56" />
        </g>
      </>
    );
  },

  monitor: ({ active }) => (
    <>
      <Box x={-12} y={-10} w={24} d={20} h={14} />
      <Box x={-34} y={-7} z={14} w={68} d={14} h={46}>
        <rect className="screen" x={5} y={5} width={58} height={36} rx={4} />
        <path className={active ? 'pulse on' : 'pulse'} d="M9 25H22L27 13 34 35 39 21 42 25H59" />
      </Box>
    </>
  ),

  backup: () => (
    <>
      <Box x={-30} y={-28} w={60} d={56} h={54}>
        <rect className="slot" x={6} y={6} width={48} height={42} rx={4} />
        <circle className="dial" cx={30} cy={27} r={13} /><path className="spokes" d="M30 16V38M19 27H41M22 19 38 35M38 19 22 35" />
      </Box>
      {[0, 1].map((i) => <Box key={i} x={-22 + i * 5} y={-20 + i * 5} z={54 + i * 7} w={36} d={32} h={5} tone="paper" />)}
    </>
  ),

  shield: ({ machines, active }) => {
    const down = machines[0]?.state === 'down';
    return (
      <>
        <Box x={-32} y={-28} w={64} d={56} h={9} tone={down ? 'dead' : 'part'} />
        <Box x={-11} y={-10} z={9} w={22} d={20} h={26} tone={down ? 'dead' : 'item'} />
        <g className={`dome${active && !down ? ' on' : ''}`}><path d="M-52-9C-52-74 52-74 52-9C40 14-40 14-52-9Z" /><path className="ribs" d="M-52-9C-40 14 40 14 52-9M0-57V8M-30-46C-38-30-36-8-26 3M30-46C38-30 36-8 26 3" /></g>
      </>
    );
  },

  captcha: ({ machines }) => {
    const down = machines[0]?.state === 'down';
    return (
      <>
        <Box x={-14} y={-10} w={28} d={20} h={10} tone={down ? 'dead' : 'part'} />
        <Box x={-36} y={-6} z={10} w={72} d={12} h={46} tone={down ? 'dead' : 'part'}>
          <rect className="card" x={5} y={6} width={62} height={34} rx={4} /><rect className="tick-box" x={11} y={14} width={18} height={18} rx={3} />
          {!down && <path className="tick-ok" d="M14 23 19 28 28 15" />}<path className="card-lines" d="M36 18H60M36 28H52" />
        </Box>
      </>
    );
  },

  login: ({ machines }) => (
    <>
      <Box x={-26} y={-20} w={52} d={40} h={8} tone="item" />
      <Box x={-18} y={-6} z={8} w={36} d={11} h={66} tone={machines[0]?.state === 'down' ? 'dead' : 'part'}>
        <rect className="card" x={4} y={6} width={28} height={50} rx={3} /><path className="lock-ring" d="M12 28V23a6 6 0 0 1 12 0V28" /><rect className="lock-body" x={9} y={27} width={18} height={15} rx={2.5} /><circle className="card" cx={18} cy={34} r={2.6} />
      </Box>
    </>
  ),

  vpn: ({ machines }) => {
    const tone = machines[0]?.state === 'down' ? 'dead' : 'part';
    return (
      <>
        <Box x={-32} y={-26} w={64} d={52} h={46} tone={tone}><path className="tunnel" d="M12 46V27a20 20 0 0 1 40 0V46Z" /><path className="tunnel-light" d="M24 46V32a8 8 0 0 1 16 0V46Z" /></Box>
        <Box x={-32} y={-26} z={46} w={64} d={52} h={6} tone="item" />
      </>
    );
  },

  certs: ({ machines }) => (
    <>
      <Box x={-24} y={-14} w={48} d={28} h={10} tone="item" />
      <Box x={-33} y={-5} z={10} w={66} d={9} h={50} tone={machines[0]?.state === 'down' ? 'dead' : 'part'}>
        <rect className="card" x={5} y={5} width={56} height={40} rx={2} /><path className="card-lines" d="M13 14H53M13 22H45M13 30H31" /><path className="ribbon" d="M42 36 39 48 46 44 53 48 50 36Z" /><circle className="seal" cx={46} cy={33} r={8} />
      </Box>
    </>
  ),

  detect: ({ machines, active }) => {
    const tone = machines[0]?.state === 'down' ? 'dead' : 'part';
    return (
      <>
        <Box x={-20} y={-18} w={40} d={36} h={8} tone="item" />
        <Box x={-4} y={-4} z={8} w={8} d={8} h={40} tone="item" />
        <Box x={-30} y={-13} z={46} w={60} d={26} h={26} tone={tone}>
          <circle className="lens" cx={18} cy={13} r={9.5} /><circle className="lens-light" cx={15.500} cy={10.500} r={3} /><circle className={active ? 'alarm on' : 'alarm'} cx={48} cy={9} r={3.4} />
        </Box>
      </>
    );
  },

  chain: ({ active }) => (
    <>
      {[[-34, 14, 0], [-10, -9, 12], [14, -32, 24]].map(([x, y, z], i) => (
        <g key={i}><Box x={x} y={y} z={z} w={22} d={22} h={24} tone={i === 1 ? 'item' : 'part'}><path className="page" d="M5 8H17M5 13H17M5 18H12" /></Box>
          {i < 2 && <path className={`links${active ? ' on' : ''}`} d={i ? 'M12-34 34-46' : 'M-12-10 8-24'} />}</g>
      ))}
    </>
  ),

  rpc: ({ machines, active }) => {
    const tone = machines[0]?.state === 'down' ? 'dead' : 'part';
    return (
      <>
        <Box x={-28} y={-24} w={56} d={48} h={30} tone={tone}><rect className="slot" x={6} y={8} width={26} height={14} rx={2} /><circle className={active ? 'lamp' : 'slot'} cx={44} cy={15} r={4} /></Box>
        <Box x={-13} y={-12} z={30} w={26} d={24} h={22} tone="item"><path className="page" d="M6 7H20M6 12H20M6 17H14" /></Box>
      </>
    );
  },

  indexer: ({ machines }) => {
    const tone = machines[0]?.state === 'down' ? 'dead' : 'part';
    return (
      <>
        <Box x={-30} y={-22} w={60} d={44} h={10} tone={tone} />
        {range(4).map((i) => <Box key={i} x={-28 + i * 14.5} y={-18} z={10} w={12} d={36} h={42 - (i % 2) * 8} tone={i === 2 ? 'item' : i === 0 ? 'paper' : tone}><rect className="slot" x={3} y={6} width={6} height={12} rx={1} /></Box>)}
      </>
    );
  },

  wallet: ({ machines }) => (
    <>
      <Box x={-28} y={-15} w={10} d={26} z={6} h={44} tone="paper" />
      <Box x={-32} y={-12} w={64} d={26} h={42} tone={machines[0]?.state === 'down' ? 'dead' : 'part'}>
        <path className="card-lines" d="M4 8H60" /><rect className="card" x={36} y={15} width={28} height={15} rx={4} /><circle className="lock-body" cx={44} cy={22.500} r={3.4} />
      </Box>
      <Box x={-20} y={-6} z={42} w={36} d={6} h={9} tone="item" />
    </>
  ),

  multisig: ({ machines }) => (
    <>
      <Box x={-34} y={-22} w={68} d={44} h={44} tone={machines[0]?.state === 'down' ? 'dead' : 'part'}>
        {[12, 34, 56].map((x) => <g key={x}><circle className="card" cx={x} cy={19} r={8} /><circle className="lock-body" cx={x} cy={17} r={2.6} /><path className="lock-body" d={`M${x - 1.500} 18H${x + 1.500}L${x + 2.600} 25H${x - 2.600}Z`} /></g>)}
      </Box>
      <Box x={-34} y={-22} z={44} w={68} d={44} h={7} tone="item" />
    </>
  ),

  vault: () => (
    <>
      <Box x={-32} y={-26} w={64} d={52} h={12} tone="item" />
      <Box x={-26} y={-20} z={12} w={52} d={40} h={52}>
        <rect className="slot" x={5} y={5} width={42} height={42} rx={4} />
        <circle className="dial" cx={18} cy={26} r={8} /><path className="spokes" d="M26 26H42M36 26V33M41 26V31" />
      </Box>
      <Box x={-18} y={-13} z={64} w={36} d={26} h={7} tone="lit" />
    </>
  ),

  release: () => (
    <>
      <Box x={-34} y={-14} w={22} d={28} h={14} />
      <Box x={-11} y={-14} w={22} d={28} h={30} />
      <Box x={12} y={-14} w={22} d={28} h={48} />
      <Box x={-28} y={-4} z={14} w={9} d={9} h={8} tone="item" />
      {[[-8, -9], [2, -9], [-8, 2], [2, 2]].map(([x, y], i) => <Box key={i} x={x} y={y} z={30} w={8} d={8} h={8} tone="item" />)}
      <Box x={14} y={-12} z={48} w={18} d={24} h={16} tone="lit" />
    </>
  ),

  model: ({ machines, active }) => {
    const down = machines[0]?.state === 'down';
    return (
      <>
        <Box x={-30} y={-26} w={60} d={52} h={40} tone={down ? 'dead' : 'part'}>
          <rect className="screen" x={7} y={7} width={46} height={24} rx={5} />
          {down ? <path className="mouth" d="M18 15 24 21M24 15 18 21M36 15 42 21M42 15 36 21" /> : <><circle className="eye" cx={20} cy={17} r={3.4} /><circle className="eye" cx={40} cy={17} r={3.4} /><path className="mouth" d="M24 23Q30 27 36 23" /></>}
        </Box>
        <g className={`bubble${active && !down ? ' on' : ''}`} transform="translate(14 -74)">
          <path d="M-26-17H26A8 8 0 0 1 34-9V9A8 8 0 0 1 26 17H-2L-14 29V17H-26A8 8 0 0 1-34 9V-9A8 8 0 0 1-26-17Z" />
          <path className="words" d={down ? 'M-8 0H8' : 'M-22-7H20M-22 1H24M-22 9H4'} />
        </g>
      </>
    );
  },

  gpu: ({ machines }) => {
    const shown = machines.length ? machines.slice(0, 2) : [undefined];
    return shown.map((m, i) => {
      const down = m?.state === 'down';
      return (
        <Box key={i} x={-34} y={-24} z={i * 30} w={68} d={48} h={27} tone={down ? 'dead' : 'part'}>
          {range(3).map((f) => (
            <g key={f} transform={`translate(${12 + f * 22} 13.500)`} className={!down && load(m) > f / 3 ? 'fan on' : 'fan'}>
              <circle r={9.500} /><path d="M0-7A7 7 0 0 1 5 1L0 0ZM6 4A7 7 0 0 1-3 6L0 0ZM-6 3.500A7 7 0 0 1-4-6L0 0Z" />
            </g>
          ))}
        </Box>
      );
    });
  },

  vector: ({ machines, active }) => {
    const down = machines[0]?.state === 'down';
    const near = [[14, 16], [22, 11], [25, 21]];
    const far = [[46, 12], [53, 20], [12, 44], [20, 52], [48, 47], [55, 40], [40, 54], [34, 34]];
    return (
      <>
        <Box x={-33} y={-33} w={66} d={66} h={14} tone={down ? 'dead' : 'part'} />
        <g transform={onTop(-33, -33, 14)} className={`stars${active && !down ? ' on' : ''}`}>
          <rect x={4} y={4} width={58} height={58} rx={5} />
          <path d="M14 16 22 11 25 21ZM46 12 53 20M12 44 20 52M48 47 55 40M48 47 40 54" />
          {far.map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={3.2} />)}
          {near.map(([x, y]) => <circle key={`${x}${y}`} className="found" cx={x} cy={y} r={4} />)}
          <circle className="lens" cx={20} cy={16} r={13} />
        </g>
      </>
    );
  },

  guard: ({ machines, active }) => {
    const tone = machines[0]?.state === 'down' ? 'dead' : 'part';
    return (
      <>
        <Box x={-32} y={-12} w={14} d={24} h={52} tone={tone} />
        <Box x={18} y={-12} w={14} d={24} h={52} tone={tone} />
        <Box x={-34} y={-14} z={52} w={68} d={28} h={20} tone={tone}>
          <g transform="translate(34 10)" className={active ? 'watch on' : 'watch'}><path d="M-17 0Q0-13 17 0Q0 13-17 0Z" /><circle r={5} /></g>
        </Box>
      </>
    );
  },

  dns: ({ machines }) => {
    const down = machines[0]?.state === 'down';
    const board = (y: number, w: number, turn: 1 | -1, name: string) => (
      <g transform={`translate(0 ${y})`} className={name}>
        <path d={turn === 1 ? `M-10-9H${w}L${w + 12} 0 ${w} 9H-10Z` : `M10-9H${-w}L${-w - 12} 0 ${-w} 9H10Z`} />
        <path className="ink" d={turn === 1 ? `M-2-2H${w - 6}M-2 3.500H${w - 18}` : `M2-2H${-w + 6}M2 3.500H${-w + 18}`} />
      </g>
    );
    return (
      <>
        <Box x={-17} y={-17} w={34} d={34} h={8} tone={down ? 'dead' : 'part'} />
        <g className={`signpost${down ? ' off' : ''}`}><rect className="pole" x={-4} y={-70} width={8} height={66} rx={2} /><rect className="pole-shade" x={0} y={-70} width={4} height={66} />{board(-58, 38, 1, 'one')}{board(-37, 34, -1, 'two')}{board(-16, 28, 1, 'three')}</g>
      </>
    );
  },

  nat: ({ machines, active }) => (
    <>
      <Box x={-32} y={-30} w={64} d={60} h={44} tone={machines[0]?.state === 'down' ? 'dead' : 'part'}>
        <path className="slot" d="M12 44V22A12 12 0 0 1 36 22V44Z" /><rect className={active ? 'lamp' : 'slot'} x={45} y={10} width={12} height={6} rx={2} />
      </Box>
      <g transform={onRight(32, 30, 44)} className="way-out"><rect x={9} y={9} width={42} height={27} rx={4} /><path d="M16 22.500H41M33 14.500 42 22.500 33 30.500" /></g>
    </>
  ),

  gateway: ({ machines, active }) => {
    const tone = machines[0]?.state === 'down' ? 'dead' : 'part';
    return (
      <>
        <Box x={-30} y={-40} w={60} d={80} h={5} tone={tone} />
        <Box x={-9} y={-36} z={5} w={18} d={16} h={44} tone={tone} />
        <g transform={onRight(4, 24, 38)} className={active ? 'arm up' : 'arm'}>
          <rect x={0} y={-3.5} width={46} height={8} rx={2} />
          {range(3).map((i) => <rect key={i} className="stripe" x={6 + i * 14} y={-3.5} width={7} height={8} />)}
        </g>
        <Box x={-9} y={20} z={5} w={18} d={16} h={44} tone={tone}>
          <circle className={active ? 'lamp' : 'slot'} cx={9} cy={11} r={4} />
        </Box>
      </>
    );
  },

  cdn: ({ machines }) => {
    const down = machines[0]?.state === 'down';
    return (
      <>
        <Cylinder x={0} y={0} r={20} h={7} dead={down} />
        <g className={`box tone-${down ? 'dead' : 'part'}`} transform="translate(0 -44)">
          <circle className="right" r={33} />
          <path className="left" d="M0-33A33 33 0 1 0 0 33A44 44 0 0 1 0-33Z" />
          <ellipse className="top" cx={-11} cy={-13} rx={11} ry={8} transform="rotate(-35 -11 -13)" />
          <g className="lines"><ellipse rx={14} ry={33} /><path d="M-33 0H33M-28.5-16.5H28.5M-28.5 16.5H28.5" /></g>
          {[[-20, 8], [6, -18], [18, 12]].map(([x, y]) => <circle key={x} className="spot" cx={x} cy={y} r={4.4} />)}
        </g>
      </>
    );
  },

  box: ({ machines, active }) => {
    const boxes = machines.length || 1;
    return range(Math.min(3, boxes)).map((i) => {
      const down = machines[i]?.state === 'down';
      const z = i * 25;
      return (
        <Box key={i} x={-34} y={-24} z={z} w={68} d={48} h={23} tone={down ? 'dead' : 'part'}>
          <rect className="slot" x={5} y={5} width={36} height={13} rx={2} />
          {range(4).map((k) => <rect key={k} className={down ? 'slot' : 'lamp'} x={7.5 + k * 8.4} y={7.5} width={6} height={8} rx={1} />)}
          <path className={active && !down ? 'play on' : 'play'} d="M50 5.500V17.500L60.500 11.500Z" />
        </Box>
      );
    });
  },

  feed: ({ machines, active }) => {
    const down = machines.length > 0 && machines.every((m) => m.state === 'down');
    const lit = Math.round(load(machines[0]) * 3);
    return (
      <>
        <Box x={-34} y={-30} w={68} d={60} h={16} tone={down ? 'dead' : 'part'}>{range(Math.min(6, machines.length || 1)).map((i) => <rect key={i} className={active && !down ? 'lamp' : 'slot'} x={6 + i * 10} y={5} width={7} height={6} rx={1} />)}</Box>
        {range(3).map((i) => (
          <Box key={i} x={-28 + i * 4} y={-22 + i * 16} z={16} w={48} d={3} h={44 - i * 6} tone="paper">
            <circle className={!down && i < lit ? 'post-face on' : 'post-face'} cx={8} cy={8} r={4} />
            <path className="card-lines" d="M16 8H40M5 18H42M5 25H32" />
          </Box>
        ))}
      </>
    );
  },

  inbox: ({ machines, active }) => {
    const down = machines.length > 0 && machines.every((m) => m.state === 'down');
    const tone = down ? 'dead' : 'part';
    const holes = (n: number) => range(n * 3).map((i) => {
      const [x, y] = [5 + (i % n) * 14.500, 6 + Math.floor(i / n) * 17];
      return <g key={i}><rect className="slot" x={x} y={y} width={12} height={13} rx={1.500} />{(i * 5) % 7 < 4 && !down && <g className={active && i === 4 ? 'letter on' : 'letter'}><rect x={x + 1.500} y={y + 5} width={9} height={7} rx={0.800} /><path d={`M${x + 1.500} ${y + 5.500}l4.500 3.600 4.500-3.600`} /></g>}</g>;
    });
    return (
      <>
        <Box x={-34} y={-22} w={68} d={44} h={62} tone={tone}>{holes(4)}</Box>
        <g transform={onRight(34, 22, 62)}>{holes(3)}</g>
      </>
    );
  },

  geo: ({ machines, active }) => {
    const down = machines.length > 0 && machines.every((m) => m.state === 'down');
    return (
      <>
        <Box x={-36} y={-36} w={72} d={72} h={12} tone={down ? 'dead' : 'part'} />
        <g transform={onTop(-36, -36, 12)} className={`squares${active && !down ? ' on' : ''}`}>
          <rect x={4} y={4} width={64} height={64} rx={4} /><rect className="here" x={25.300} y={25.300} width={21.300} height={21.300} />
          <path d="M25.300 4V68M46.600 4V68M4 25.300H68M4 46.600H68" />
          {[[13, 14], [58, 12], [40, 40], [31, 32], [60, 56], [14, 58]].map(([x, y], i) => <circle key={i} className={i === 2 || i === 3 ? 'close' : ''} cx={x} cy={y} r={3.600} />)}
        </g>
        <path className="pin-drop" d="M0-50C-9-50-14-43-14-36C-14-26 0-12 0-12S14-26 14-36C14-43 9-50 0-50Z" /><circle className="pin-eye" cy={-36} r={5} />
      </>
    );
  },

  graph: ({ machines, active }) => {
    const down = machines.length > 0 && machines.every((m) => m.state === 'down');
    const people = [[14, 14], [38, 9], [58, 24], [28, 34], [52, 48], [12, 52], [34, 58]];
    return (
      <>
        <Box x={-35} y={-35} w={70} d={70} h={14} tone={down ? 'dead' : 'part'} />
        <g transform={onTop(-35, -35, 14)} className={`friends${active && !down ? ' on' : ''}`}>
          <rect x={3} y={3} width={64} height={64} rx={6} />
          <path d="M14 14 38 9 58 24 28 34ZM28 34 52 48 34 58 12 52ZM58 24 52 48" />
          {people.map(([x, y], i) => <circle key={i} className={i === 3 ? 'me' : ''} cx={x} cy={y} r={i === 3 ? 6 : 4.6} />)}
        </g>
      </>
    );
  },

  monkey: ({ active }) => (
    <>
      <Box x={-30} y={-30} w={60} d={60} h={8} tone="part" />
      <g transform="translate(0 -12)" className="monkey">
        <path className="tail" d="M16 14C38 18 40-8 30-14C24-17 20-9 26-7" />
        <path className="fur" d="M-19 18C-20-6-12-14 0-14S20-6 19 18A19 8 0 0 1-19 18Z" />
        <path className="fur-shade" d="M4-13.700C14-11 20-4 19 18A19 8 0 0 1 4 25.800Z" />
        <ellipse className="skin" cx={-1} cy={10} rx={9} ry={10} />
        <circle className="fur" cx={-20} cy={-27} r={7.5} /><circle className="skin" cx={-20} cy={-27} r={4} />
        <circle className="fur-shade" cx={20} cy={-27} r={7.5} /><circle className="skin" cx={20} cy={-27} r={4} />
        <circle className="fur" cy={-29} r={19} /><path className="fur-shade" d="M4-47.600A19 19 0 0 1 4-10.400A27 27 0 0 0 4-47.600Z" />
        <path className="skin" d="M0-33C-4-41-14-38-13-29C-13-26-12-25-10-23C-12-14-5-12 0-12S12-14 10-23C12-25 13-26 13-29C14-38 4-41 0-33Z" />
        <circle className="eye" cx={-6} cy={-29} r={2.3} /><circle className="eye" cx={6} cy={-29} r={2.3} /><path className="grin" d="M-6-19Q0-13.500 6-19" />
        <g className={active ? 'plug pulled' : 'plug'}><path className="cord" d="M-18 6C-30 4-34-4-33-12" /><rect x={-39} y={-24} width={12} height={12} rx={2.5} /><path className="pins" d="M-36-24V-30M-30-24V-30" /></g>
      </g>
    </>
  ),

  storage: ({ machines }) => {
    const tone = machines[0]?.state === 'down' ? 'dead' : 'part';
    return (
      <>
        <Box x={-32} y={-26} w={64} d={6} h={34} tone={tone} />
        {range(3).map((i) => (
          <Box key={i} x={-26 + i * 4} y={-16 + i * 12} w={46} d={3} h={48 - i * 5} tone="paper">
            <circle className="sun" cx={35} cy={10} r={4} />
            <path className="hill" d="M4 25 16 11 24 19 30 14 42 25Z" />
          </Box>
        ))}
        <Box x={-32} y={20} w={64} d={6} h={24} tone={tone}><rect className="slot" x={20} y={8} width={24} height={7} rx={2} /></Box>
      </>
    );
  },

  external: ({ machines }) => {
    const down = machines[0]?.state === 'down';
    const tone = down ? 'dead' : 'part';
    const windows = (cols: number, rows: number) => range(cols * rows).map((i) => (
      <rect key={i} className={!down && i % 3 !== 1 ? 'lamp' : 'slot'} x={5 + (i % cols) * 9} y={7 + Math.floor(i / cols) * 11} width={5.5} height={6.5} rx={1} />
    ));
    return (
      <>
        <Box x={-32} y={-26} w={32} d={34} h={72} tone={tone}>{windows(3, 5)}</Box>
        <Box x={2} y={-22} w={32} d={42} h={42} tone={tone}>{windows(3, 3)}</Box>
      </>
    );
  },

  waf: ({ machines, active }) => {
    const tone = machines[0]?.state === 'down' ? 'dead' : 'part';
    const wall = (w: number) => (
      <g>{range(5).map((row) => range(3).map((i) => (
        <rect key={`${row}${i}`} className="brick" x={2 + i * (w / 3) - (row % 2) * 5 + (row % 2 && i === 0 ? 5 : 0)} y={3 + row * 9.6} width={w / 3 - 3 - (row % 2 && i === 0 ? 5 : 0)} height={7.2} rx={1} />
      )))}</g>
    );
    return (
      <>
        <Box x={-34} y={-10} w={68} d={20} h={52} tone={tone}>{wall(68)}</Box>
        <g transform={`${onLeft(-34, 10, 52)} translate(34 27)`} className={active ? 'shield on' : 'shield'}>
          <path d="M0-20 16-14V0C16 11 9 17 0 21C-9 17-16 11-16 0V-14Z" />
          <path className="tick" d="M-7 0-2 6 8-6" />
        </g>
      </>
    );
  },

  attacker: ({ active }) => (
    <>
      <Box x={-34} y={6} w={68} d={26} h={16} tone="part" />
      <g transform="translate(6 -8)" className="hood">
        <path className="left" d="M-24 22C-26-4-20-22-14-32C-10-46 10-46 14-32C20-22 26-4 24 22C10 30-10 30-24 22Z" />
        <path className="right" d="M2-42C10-42 13-37 14-32C20-22 26-4 24 22C17 26 10 28 2 28Z" />
        <path className="face" d="M-10-27C-9-37 9-37 10-27C11-15 5-9 0-9C-5-9-11-15-10-27Z" />
        <path className={active ? 'eyes on' : 'eyes'} d="M-6.5-25 -1.500-22.500M6.500-25 1.500-22.500" />
      </g>
      <g transform={onLeft(-20, 24, 34)}><rect className="laptop" width={40} height={24} rx={2} /><circle className={active ? 'lamp hot' : 'slot'} cx={20} cy={12} r={4} /></g>
    </>
  ),

  users: () => {
    const person = (x: number, y: number, k: number) => (
      <g key={k} transform={`translate(${px(x, y)} ${py(x, y, 0)})`} className={`person p${k}`}>
        <path className="body" d="M-14 2C-14-24-8-30 0-30S14-24 14 2A14 7 0 0 1-14 2Z" />
        <path className="shade" d="M3-29.6C10-28 14-21 14 2A14 7 0 0 1 3 8.8Z" />
        <circle className="head" cy={-40} r={11.5} />
        <path className="shade" d="M3-51A11.5 11.5 0 0 1 3-29A17 17 0 0 0 3-51Z" />
      </g>
    );
    return <>{person(-12, -26, 0)}{person(24, -14, 1)}{person(-10, 16, 2)}</>;
  },
};

/** Not every flood comes from a thief. This one comes from televisions with a mistake in them. */
const MadTelevision = ({ active }: { active: boolean }) => (
  <>
    <Box x={-12} y={-10} w={24} d={20} h={5} tone="part" />
    <Box x={-40} y={-5} z={8} w={80} d={10} h={50} tone="part" />
    <g transform={onLeft(-36, 5, 54)}>
      <rect className="laptop" width={72} height={42} rx={3} />
      <path className={active ? 'eyes on' : 'eyes'} d="M18 12 30 18M54 12 42 18" strokeWidth="4" />
      <path className={active ? 'eyes on' : 'eyes'} d="M22 32 29 27 36 32 43 27 50 32" fill="none" strokeWidth="4" />
    </g>
  </>
);

/** Only the drawing, centred on 0,0, to place inside another SVG. */
export const PartDrawing = ({ kind, state = IDLE }: { kind: Kind; state?: ArtState }) => <g className={`art-${kind}`}>{DRAWINGS[kind](state)}</g>;

export function PartArt({ kind, id, state = IDLE, size = 150 }: { kind: Kind; id?: string; state?: ArtState; size?: number }) {
  return (
    <svg className={`art art-${kind}`} width={size} height={size * 0.8} viewBox="-75 -76 150 120" aria-hidden="true">
      <polygon className="plate" points={`${pt(-46, -46, -1)} ${pt(46, -46, -1)} ${pt(46, 46, -1)} ${pt(-46, 46, -1)}`} />
      {id === 'tvs' ? <MadTelevision active={state.active} /> : DRAWINGS[kind](state)}
    </svg>
  );
}
