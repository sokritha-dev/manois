import { TOOLS } from '../engine/catalog';
import type { Design } from '../engine/types';

/**
 * Parts stand on an isometric floor. Columns run from left to right, and every second column is half a row lower,
 * so parts next to each other are joined by a straight road.
 */
export const COLUMN = 165;
export const ROW = 190;

export const place = (column: number, row: number) => {
  const c = Math.round(column);
  return { x: c * COLUMN, y: Math.round(row) * ROW + (Math.abs(c) % 2) * (ROW / 2) };
};

/** The nearest free square on the floor. */
export function nearestSquare(at: { x: number; y: number }, taken: { x: number; y: number }[]): { x: number; y: number } {
  const c0 = Math.round(at.x / COLUMN);
  const r0 = Math.round(at.y / ROW);
  let best = place(c0, r0);
  let bestDistance = Infinity;
  for (let c = c0 - 4; c <= c0 + 4; c++) {
    for (let r = r0 - 4; r <= r0 + 4; r++) {
      const p = place(c, r);
      const distance = Math.hypot(p.x - at.x, p.y - at.y);
      if (distance < bestDistance && !taken.some((t) => Math.hypot(t.x - p.x, t.y - p.y) < 60)) {
        best = p;
        bestDistance = distance;
      }
    }
  }
  return best;
}

/** Puts every part in order: the further from the users, the further to the right. */
export function tidy(design: Design): Design {
  const column = new Map(design.nodes.map((n) => [n.id, 0]));
  for (let pass = 0; pass < design.nodes.length; pass++) {
    let moved = false;
    for (const e of design.edges) {
      const next = (column.get(e.from) ?? 0) + 1;
      if (next > (column.get(e.to) ?? 0)) {
        column.set(e.to, next);
        moved = true;
      }
    }
    if (!moved) break;
  }
  // Tools have no place in the line. They stand above or below the first part they work on.
  for (const n of design.nodes) {
    if (!TOOLS.includes(n.kind)) continue;
    const work = design.edges.filter((e) => e.from === n.id).map((e) => column.get(e.to) ?? 0);
    if (work.length) column.set(n.id, Math.max(0, Math.min(...work) - 1));
  }
  const spots = new Map<string, { x: number; y: number }>();
  const columns = [...new Set(column.values())].sort((a, b) => a - b);
  for (const c of columns) {
    // Keep the order people chose from top to bottom.
    const members = design.nodes.filter((n) => column.get(n.id) === c).sort((a, b) => a.y - b.y);
    const first = -Math.floor((members.length - 1) / 2);
    members.forEach((n, i) => spots.set(n.id, place(c, first + i)));
  }
  return { edges: design.edges, nodes: design.nodes.map((n) => ({ ...n, ...spots.get(n.id)! })) };
}

/** The road between two parts: along one side of the floor's squares, then along the other. */
export function road(ax: number, ay: number, bx: number, by: number): { d: string; x: number; y: number; end: { x: number; y: number } } {
  const across = (bx - ax) / COLUMN;
  const down = (by - ay) / (ROW / 2);
  const first = (across + down) / 2;
  const cx = ax + first * COLUMN;
  const cy = ay + (first * ROW) / 2;
  const second = Math.abs(across - down) / 2;
  const long = Math.abs(first) >= second ? [ax, ay] : [bx, by];
  // Roads from the same part often begin together, so words about one of them belong near its end.
  const [sx, sy] = second > 0.1 ? [cx, cy] : [ax, ay];
  const end = { x: sx + (bx - sx) * 0.5, y: sy + (by - sy) * 0.5 };
  return { end, d: `M${ax} ${ay}L${cx} ${cy}L${bx} ${by}`, x: (long[0] + cx) / 2, y: (long[1] + cy) / 2 };
}
