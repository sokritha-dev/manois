import { Simulation } from './sim';
import type { Design } from './types';

export interface LoadPoint {
  rps: number;
  p95: number;
  successRate: number;
  passed: boolean;
}

export interface LoadLimits {
  p95: number;
  successRate: number;
}

export const DEFAULT_LIMITS: LoadLimits = { p95: 500, successRate: 0.99 };
const WARM_UP_S = 8;
const MEASURE_S = 8;

/** Runs the design at one steady traffic level and measures it after a warm-up. */
export function* measure(design: Design, rps: number, limits: LoadLimits): Generator<void, LoadPoint> {
  const copy = structuredClone(design);
  const sources = copy.nodes.filter((n) => n.kind === 'users');
  const now = sources.reduce((a, n) => a + Number(n.cfg.rps), 0) || 1;
  for (const n of sources) {
    n.cfg.rps = Math.max(1, (Number(n.cfg.rps) / now) * rps);
    n.cfg.pattern = 'steady';
  }
  const sim = new Simulation(copy, { seed: 11 });
  const end = WARM_UP_S + MEASURE_S;
  for (let s = 0.25; s <= end; s += 0.25) {
    sim.runUntil(s * 1000);
    yield;
  }
  const h = sim.history.slice(WARM_UP_S);
  const ok = h.reduce((a, s) => a + s.okRps, 0);
  const lost = h.reduce((a, s) => a + s.failedRps, 0);
  const p95 = h.map((s) => s.p95).sort((a, b) => a - b)[Math.floor(h.length / 2)];
  const successRate = ok + lost ? ok / (ok + lost) : 0;
  return { rps, p95, successRate, passed: successRate >= limits.successRate && p95 <= limits.p95 && ok > 0 };
}

/** Doubles the traffic until the design fails, then narrows down the highest level that still passes. */
export function* findLimit(design: Design, limits = DEFAULT_LIMITS): Generator<LoadPoint | void, number> {
  let good = 0;
  let bad = Infinity;
  let rps = 25;
  for (let i = 0; i < 16; i++) {
    const point = yield* measure(design, rps, limits);
    yield point;
    if (point.passed) good = rps;
    else bad = rps;
    if (good >= 10000) break;
    if (bad === Infinity) rps = Math.min(10000, rps * 2);
    else {
      if (bad / Math.max(good, 1) < 1.08 || (good === 0 && bad <= 5)) break;
      rps = Math.round(good ? Math.sqrt(good * bad) : bad / 3);
      if (rps === good || rps === bad) break;
    }
  }
  return good;
}
