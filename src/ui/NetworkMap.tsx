import { COLUMN, ROW } from '../content/layout';
import type { Design, DesignNode, Kind } from '../engine/types';

/** Parts that run on your own machines. Everything else belongs to someone else, or stands in front of your network. */
const INSIDE: Kind[] = ['gateway', 'lb', 'server', 'cache', 'db', 'queue', 'worker', 'nat', 'gpu', 'vector', 'guard', 'function', 'stream', 'live'];
const ALWAYS_PRIVATE: Kind[] = ['cache', 'queue', 'stream', 'gpu', 'vector', 'guard'];

export const subnetOf = (n: DesignNode): 'public' | 'private' | null =>
  !INSIDE.includes(n.kind) ? null : ALWAYS_PRIVATE.includes(n.kind) || n.cfg.private === true ? 'private' : 'public';

const W = COLUMN;
const H = ROW / 2;
/** The four sides of a floor square, with the step to the neighbour behind each. */
const SIDES = [
  { from: [0, -H], to: [W, 0], dx: W, dy: -H }, { from: [W, 0], to: [0, H], dx: W, dy: H },
  { from: [0, H], to: [-W, 0], dx: -W, dy: H }, { from: [-W, 0], to: [0, -H], dx: -W, dy: -H },
];

/** Paints your private network (VPC) on the floor: the public subnet, the private subnet and the border around both. */
export function NetworkMap({ design }: { design: Design }) {
  const squares = design.nodes.flatMap((n) => {
    const subnet = subnetOf(n);
    return subnet ? [{ id: n.id, x: n.x + 80, y: n.y + 76, subnet }] : [];
  });
  if (squares.length === 0) return null;
  const at = (x: number, y: number) => squares.find((s) => Math.abs(s.x - x) < 4 && Math.abs(s.y - y) < 4);
  const label = (subnet: 'public' | 'private') => {
    const all = squares.filter((s) => s.subnet === subnet);
    // Prefer a square with nothing on its upper left, because that is where the words go.
    const busy = (s: (typeof all)[number]) => (design.nodes.some((n) => Math.abs(n.x + 80 - (s.x - W)) < 4 && Math.abs(n.y + 76 - (s.y - H)) < 4) ? 1 : 0);
    return all.sort((a, b) => busy(a) - busy(b) || a.y - b.y || a.x - b.x)[0];
  };
  const left = Math.min(...squares.map((s) => s.x)) - W - 40;
  const top = Math.min(...squares.map((s) => s.y)) - H - 60;
  const right = Math.max(...squares.map((s) => s.x)) + W + 40;
  const bottom = Math.max(...squares.map((s) => s.y)) + H + 40;
  return (
    <svg className="network-map" style={{ left, top }} width={right - left} height={bottom - top} viewBox={`${left} ${top} ${right - left} ${bottom - top}`} role="img" aria-label="Your private network">
      {squares.map((s) => <polygon key={s.id} className={s.subnet} points={`${s.x},${s.y - H} ${s.x + W},${s.y} ${s.x},${s.y + H} ${s.x - W},${s.y}`} />)}
      {squares.flatMap((s) => SIDES.map((side, i) => {
        const next = at(s.x + side.dx, s.y + side.dy);
        if (next && next.subnet === s.subnet) return null;
        return <line key={`${s.id}${i}`} className={next ? 'between' : `border ${s.subnet}`} x1={s.x + side.from[0]} y1={s.y + side.from[1]} x2={s.x + side.to[0]} y2={s.y + side.to[1]} />;
      }))}
      {(['public', 'private'] as const).map((subnet) => {
        const s = label(subnet);
        // The words lie along the upper right side of the square.
        return s && <text key={subnet} className={subnet} transform={`translate(${s.x - W + 26} ${s.y - 22}) rotate(${(-Math.atan2(H, W) * 180) / Math.PI})`}>{subnet === 'public' ? 'Public zone' : 'Private zone'}</text>;
      })}
    </svg>
  );
}

/** Says what the colours on the floor mean. */
export function ZoneKey() {
  return (
    <ul className="zone-key" aria-label="What the colours mean">
      <li><i className="public" /><span><b>Public zone</b> The internet can reach it</span></li>
      <li><i className="private" /><span><b>Private zone</b> Only your own parts can reach it</span></li>
      <li><i /><span><b>No colour</b> Outside your network (VPC)</span></li>
    </ul>
  );
}
