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

export interface Route { d: string; x: number; y: number; end: { x: number; y: number }; from: { x: number; y: number }; to: { x: number; y: number } }

/** Half steps on the floor, along its two directions. Even numbers are squares, and odd ones are the lanes between them. */
const cell = (n: { x: number; y: number }): [number, number] => {
  const [across, down] = [n.x / COLUMN, n.y / (ROW / 2)];
  return [Math.round(across + down), Math.round(across - down)];
};
const spot = ([u, v]: [number, number]) => ({ x: ((u + v) / 2) * COLUMN, y: ((u - v) / 2) * (ROW / 2) });
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/**
 * A road for each connection. It never runs under a third part, because that looks as if the part were connected.
 * It prefers few corners, and it does not hide in the road of two other parts.
 */
export function routes(design: Design): Map<string, Route> {
  const at = new Map(design.nodes.map((n) => [n.id, cell(n)]));
  const key = (u: number, v: number) => u * 4096 + v;
  const taken = new Set([...at.values()].map(([u, v]) => key(u, v)));
  const us = [...at.values()].map((c) => c[0]);
  const vs = [...at.values()].map((c) => c[1]);
  const [u0, u1, v0, v1] = [Math.min(...us) - 2, Math.max(...us) + 2, Math.min(...vs) - 2, Math.max(...vs) + 2];
  // A road that leaves the picture is hard to follow.
  const across = [...at.values()].map(([u, v]) => u + v);
  const down = [...at.values()].map(([u, v]) => u - v);
  const [left, right, top, bottom] = [Math.min(...across), Math.max(...across), Math.min(...down), Math.max(...down)];
  const outside = (u: number, v: number) => (u + v < left || u + v > right ? 3 : 0) + (u - v < top || u - v > bottom + 1 ? 1 : 0);
  const used = new Map<number, Set<string>>();
  const far = (e: { from: string; to: string }) => { const [a, b] = [at.get(e.from)!, at.get(e.to)!]; return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); };
  const words: { x: number; y: number }[] = [];
  const found = new Map<string, Route>();
  for (const e of design.edges.filter((x) => at.has(x.from) && at.has(x.to)).sort((a, b) => far(a) - far(b) || (a.id < b.id ? -1 : 1))) {
    const [a, b] = [at.get(e.from)!, at.get(e.to)!];
    const width = v1 - v0 + 1;
    const index = (u: number, v: number, way: number) => ((u - u0) * width + (v - v0)) * 4 + way;
    const cost = new Float64Array((u1 - u0 + 1) * width * 4).fill(Infinity);
    const before = new Int32Array(cost.length).fill(-1);
    // The nearest places are looked at first, in buckets of a tenth of a step.
    const buckets: number[][] = [];
    const push = (i: number, c: number, from: number) => {
      if (c >= cost[i]) return;
      cost[i] = c;
      before[i] = from;
      (buckets[Math.round(c * 10)] ??= []).push(i);
    };
    for (let w = 0; w < 4; w++) push(index(a[0], a[1], w), 0, -1);
    let goal = -1;
    for (let c = 0; c < buckets.length && goal < 0; c++) {
      for (let j = 0; j < (buckets[c]?.length ?? 0); j++) {
        const i = buckets[c][j];
        if (Math.round(cost[i] * 10) !== c) continue;
        const way = i % 4;
        const v = v0 + (((i - way) / 4) % width);
        const u = u0 + Math.floor((i - way) / 4 / width);
        if (u === b[0] && v === b[1]) { goal = i; break; }
        for (let w = 0; w < 4; w++) {
          const [nu, nv] = [u + WAYS[w][0], v + WAYS[w][1]];
          if (nu < u0 || nu > u1 || nv < v0 || nv > v1) continue;
          const there = nu === b[0] && nv === b[1];
          if (!there && taken.has(key(nu, nv))) continue;
          const others = used.get(key(u + nu, v + nv));
          const shared = others && !others.has(e.from) && !others.has(e.to) ? 0.6 : 0;
          push(index(nu, nv, w), cost[i] + 1 + (w === way || cost[i] === 0 ? 0 : 1.2) + shared + outside(nu, nv) + (nu % 2 !== 0 && nv % 2 !== 0 ? 0.1 : 0), i);
        }
      }
    }
    if (goal < 0) continue;
    const cells: [number, number][] = [];
    for (let i = goal; i >= 0; i = before[i]) cells.unshift([u0 + Math.floor((i - (i % 4)) / 4 / width), v0 + (((i - (i % 4)) / 4) % width)]);
    cells.slice(1).forEach((c, i) => {
      const middle = key(c[0] + cells[i][0], c[1] + cells[i][1]);
      used.set(middle, (used.get(middle) ?? new Set()).add(e.from).add(e.to));
    });
    const corners = cells.filter((c, i) => i === 0 || i === cells.length - 1 || cells[i - 1][0] + cells[i + 1][0] !== 2 * c[0] || cells[i - 1][1] + cells[i + 1][1] !== 2 * c[1]).map(spot);
    // The words on the road need a place where they cover no part, and no other words. They stand near the end, because many roads begin at the same part.
    const steps = cells.map(spot).flatMap((c, i, all) => (i ? [{ x: (all[i - 1].x + c.x) / 2, y: (all[i - 1].y + c.y) / 2 }, c] : [])).slice(0, -1);
    const room = (w: { x: number; y: number }) => Math.min(1, ...design.nodes.map((n) => Math.max(Math.abs(w.x - n.x) / 110, Math.abs(w.y - n.y + 10) / 100)), ...words.map((o) => Math.max(Math.abs(w.x - o.x) / 110, Math.abs(w.y - o.y) / 45)));
    const best = (near: number) => steps.map((w, i) => ({ w, score: room(w) - Math.abs(i - near) * 0.03 })).sort((x, y) => y.score - x.score)[0].w;
    const end = best(steps.length - 2);
    words.push(end);
    found.set(e.id, { d: `M${corners.map((p) => `${p.x} ${p.y}`).join('L')}`, ...best((steps.length - 1) / 2), end, from: corners[0], to: corners[corners.length - 1] });
  }
  return found;
}
