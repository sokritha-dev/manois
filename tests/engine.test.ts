import { describe, expect, it } from 'vitest';
import { cleanConfig, whyNotConnect } from '../src/engine/catalog';
import { Histogram } from '../src/engine/histogram';
import { EventHeap } from '../src/engine/heap';
import { PopularKeys, Random } from '../src/engine/random';
import { Simulation } from '../src/engine/sim';
import type { Design, Snapshot } from '../src/engine/types';
import { design, erlangC } from './helpers';

const run = (d: Design, seconds: number, options = {}) => {
  const sim = new Simulation(d, options);
  sim.runUntil(seconds * 1000);
  return sim;
};
const mean = (sim: Simulation, pick: (s: Snapshot) => number, skip = 0) => {
  const h = sim.history.slice(skip);
  return h.reduce((a, s) => a + pick(s), 0) / h.length;
};
const calm = { timeout: 30000, readPct: 100, staticPct: 0 };

describe('building blocks', () => {
  it('runs events in time order, then in the order they were added', () => {
    const heap = new EventHeap();
    const random = new Random(3);
    const times = Array.from({ length: 2000 }, () => random.int(50));
    const out: [number, number][] = [];
    times.forEach((t, i) => heap.push(t, () => out.push([t, i])));
    while (heap.size) heap.pop()!.run();
    expect(out).toEqual(times.map((t, i): [number, number] => [t, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]));
  });

  it('gives percentiles within 3%', () => {
    const h = new Histogram();
    for (let i = 1; i <= 10000; i++) h.add(i);
    for (const p of [50, 95, 99]) expect(Math.abs(h.percentile(p) / (p * 100) - 1)).toBeLessThan(0.03);
  });

  it('draws service times with the right average', () => {
    const r = new Random(5);
    let a = 0;
    let b = 0;
    for (let i = 0; i < 200000; i++) {
      a += r.logNormal(20);
      b += r.exponential(20);
    }
    expect(a / 200000).toBeCloseTo(20, 0);
    expect(b / 200000).toBeCloseTo(20, 0);
  });

  it('makes a few items much more popular than the rest', () => {
    const keys = new PopularKeys(10000);
    const r = new Random(1);
    let top = 0;
    for (let i = 0; i < 50000; i++) if (keys.pick(r) < 100) top++;
    const harmonic = (n: number) => Array.from({ length: n }, (_, i) => 1 / (i + 1)).reduce((x, y) => x + y);
    expect(top / 50000).toBeCloseTo(harmonic(100) / harmonic(10000), 1);
  });
});

describe('against queueing theory', () => {
  // M/M/c: waiting time = C(c, load) / (c / service - arrival rate)
  for (const [slots, busy] of [[5, 0.6], [5, 0.85], [20, 0.9], [50, 0.8]] as const) {
    it(`${slots} slots at ${busy * 100}% busy matches Erlang C`, () => {
      const service = 50;
      const rate = (slots * busy) / service; // per ms
      const d = design({ u: ['users', { ...calm, rps: rate * 1000 }], s: ['server', { slots, ms: service, line: 5000 }] }, 'u>s');
      let total = 0;
      let n = 0;
      let util = 0;
      const runs = 4;
      for (let seed = 1; seed <= runs; seed++) {
        const sim = run(d, slots === 5 ? 1000 : 400, { seed, serviceTimes: 'exponential' });
        util += mean(sim, (s) => s.nodes.s.utilization) / runs;
        // Little's law: average number inside = arrival rate x average time inside.
        for (const s of sim.history.slice(5)) {
          total += s.nodes.s.utilization * slots + s.nodes.s.waiting;
          n++;
        }
      }
      const wait = erlangC(slots, slots * busy) / (slots / service - rate);
      const expectedInside = rate * (service + wait);
      expect(Math.abs(util - busy)).toBeLessThan(0.02);
      expect(Math.abs(total / n / expectedInside - 1)).toBeLessThan(0.1);
    }, 180000);
  }

  it('cannot do more work than its slots allow', () => {
    const d = design({ u: ['users', { ...calm, rps: 1000 }], s: ['server', { slots: 10, ms: 50, crash: false }] }, 'u>s');
    expect(mean(run(d, 60), (s) => s.okRps, 10)).toBeCloseTo(200, -1);
  });

  it('counts every request once', () => {
    const d = design({ u: ['users', { rps: 300, timeout: 2000 }], s: ['server', { slots: 5, ms: 40 }] }, 'u>s');
    const sim = new Simulation(d);
    sim.runUntil(60000);
    const offered = sim.history.reduce((a, s) => a + s.offeredRps, 0);
    const finished = sim.totals().ok + sim.totals().failed;
    expect(offered - finished).toBeGreaterThanOrEqual(0);
    expect(offered - finished).toBeLessThanOrEqual(300 * 2.1); // only those still in flight
  });
});

describe('parts', () => {
  it('gives the same result for the same seed', () => {
    const d = design({ u: ['users'], s: ['server'], d: ['db'] }, 'u>s', 's>d');
    expect(run(d, 20, { seed: 7 }).history).toEqual(run(d, 20, { seed: 7 }).history);
    expect(run(d, 20, { seed: 7 }).totals()).not.toEqual(run(d, 20, { seed: 8 }).totals());
  });

  it('only uses the first copy when there is no load balancer', () => {
    const servers = { copies: 4, slots: 10, ms: 50, crash: false };
    const alone = run(design({ u: ['users', { ...calm, rps: 600 }], s: ['server', servers] }, 'u>s'), 30);
    const shared = run(design({ u: ['users', { ...calm, rps: 600 }], l: ['lb'], s: ['server', servers] }, 'u>l', 'l>s'), 30);
    expect(mean(alone, (s) => s.okRps, 10)).toBeLessThan(210);
    expect(mean(shared, (s) => s.okRps, 10)).toBeGreaterThan(570);
  });

  it('takes read load off the database with a cache', () => {
    const with_ = run(design({ u: ['users', { ...calm, rps: 500 }], s: ['server'], c: ['cache'], d: ['db'] }, 'u>s', 's>c', 's>d'), 60);
    const last = with_.history.at(-1)!;
    expect(last.nodes.c.hitRatio!).toBeGreaterThan(0.6);
    expect(last.nodes.d.rps).toBeLessThan(last.nodes.c.rps * 0.4);
  });

  it('keeps answering from the database when the cache dies', () => {
    const sim = new Simulation(design({ u: ['users', { ...calm, rps: 200 }], s: ['server'], c: ['cache'], d: ['db'] }, 'u>s', 's>c', 's>d'));
    sim.runUntil(10000);
    sim.fault('c', 'kill');
    sim.runUntil(20000);
    expect(sim.totals().failed).toBe(0);
    expect(sim.history.at(-1)!.nodes.d.rps).toBeGreaterThan(180);
  });

  it('serves files from the CDN and sends the rest onwards', () => {
    const sim = run(design({ u: ['users', { rps: 1000, staticPct: 80, readPct: 100 }], c: ['cdn', { hitPct: 90 }], o: ['storage'], s: ['server'] }, 'u>c', 'c>o', 'c>s'), 30);
    expect(mean(sim, (s) => s.nodes.s.rps)).toBeCloseTo(200, -2);
    expect(mean(sim, (s) => s.nodes.o.rps)).toBeCloseTo(80, -1);
    expect(sim.totals().failed).toBe(0);
  });

  it('refuses traffic above the gateway limit', () => {
    const sim = run(design({ u: ['users', { rps: 500 }], g: ['gateway', { limit: 200, burst: 10 }], s: ['server'] }, 'u>g', 'g>s'), 30);
    expect(mean(sim, (s) => s.okRps, 2)).toBeCloseTo(200, -1);
    expect(sim.history.at(-1)!.reasons.limited).toBeGreaterThan(200);
  });

  it('answers fast when slow work goes to a queue, and the work still gets done', () => {
    const users = { rps: 50, readPct: 0, staticPct: 0 };
    const direct = run(design({ u: ['users', users], s: ['server'], x: ['external', { latency: 800, errorPct: 0 }] }, 'u>s', 's>x'), 40);
    const queued = run(design({ u: ['users', users], s: ['server'], q: ['queue'], w: ['worker', { slots: 60 }], x: ['external', { latency: 800, errorPct: 0 }] }, 'u>s', 's>q', 'q>w', 'w>x'), 40);
    expect(direct.totals().p50).toBeGreaterThan(600);
    expect(queued.totals().p95).toBeLessThan(100);
    expect(queued.totals().backlog).toBeLessThan(20);
    expect(mean(queued, (s) => s.nodes.x.rps, 5)).toBeCloseTo(50, -1);
  });

  it('puts jobs aside after too many failures', () => {
    const sim = run(design({ u: ['users', { rps: 20, readPct: 0 }], s: ['server'], q: ['queue', { attempts: 2 }], w: ['worker'], x: ['external', { errorPct: 100, latency: 10 }] }, 'u>s', 's>q', 'q>w', 'w>x'), 20);
    expect(sim.totals().failed).toBe(0);
    expect(sim.totals().deadJobs).toBeGreaterThan(300);
  });

  it('stops sending to a dead server after the health check', () => {
    const sim = new Simulation(design({ u: ['users', { ...calm, rps: 200 }], l: ['lb', { health: 2, algorithm: 'round' }], s: ['server', { copies: 3 }] }, 'u>l', 'l>s'));
    sim.runUntil(5000);
    sim.fault('s', 'killOne');
    sim.runUntil(7000);
    expect(sim.totals().failed).toBeGreaterThan(50);
    sim.runUntil(7100);
    const before = sim.totals().failed;
    sim.runUntil(20000);
    expect(sim.totals().failed).toBe(before);
    expect(sim.machines('s').filter((m) => m.state === 'down')).toHaveLength(1);
  });

  it('starts copies when busy and removes them when quiet', () => {
    const d = design({ u: ['users', { ...calm, rps: 900 }], l: ['lb'], s: ['server', { slots: 10, ms: 30, autoscale: true, maxCopies: 6 }] }, 'u>l', 'l>s');
    const sim = new Simulation(d);
    sim.runUntil(40000);
    expect(sim.machines('s').length).toBeGreaterThanOrEqual(4);
    d.nodes[0].cfg.rps = 50;
    sim.applyDesign(structuredClone(d));
    sim.runUntil(140000);
    expect(sim.machines('s').length).toBeLessThanOrEqual(2);
  });

  it('crashes when the line stays full, then restarts', () => {
    const sim = new Simulation(design({ u: ['users', { ...calm, rps: 500 }], s: ['server', { slots: 5, ms: 100, line: 20 }] }, 'u>s'));
    const seen = new Set<string>();
    for (let t = 1; t < 40; t++) {
      sim.runUntil(t * 1000);
      seen.add(sim.machines('s')[0].state);
    }
    expect(seen).toEqual(new Set(['up', 'down']));
  });

  it('fails fast with a circuit breaker, so reads keep working', () => {
    const make = (breaker: boolean) => design({ u: ['users', { rps: 300, readPct: 70 }], s: ['server', { breaker, slots: 50, depTimeout: 1000 }], x: ['external', { latency: 200 }], d: ['db'] }, 'u>s', 's>x', 's>d');
    const share = [false, true].map((b) => {
      const sim = new Simulation(make(b));
      sim.fault('x', 'slow');
      sim.runUntil(60000);
      return sim.totals().successRate;
    });
    expect(share[1]).toBeGreaterThan(share[0] + 0.1);
  });

  it('moves writes to a replica when the main database dies', () => {
    const sim = new Simulation(design({ u: ['users', { rps: 100, readPct: 0 }], s: ['server'], d: ['db', { replicas: 1 }] }, 'u>s', 's>d'));
    sim.runUntil(5000);
    sim.fault('d', 'killOne');
    sim.runUntil(9000);
    expect(sim.history.at(-1)!.okRps).toBe(0);
    sim.runUntil(15000);
    expect(sim.history.at(-1)!.okRps).toBeGreaterThan(70);
    expect(sim.machines('d').filter((m) => m.primary && m.state === 'up')).toHaveLength(1);
  });

  it('shares reads between replicas but not writes', () => {
    const sim = run(design({ u: ['users', { ...calm, rps: 1500, readPct: 100 }], s: ['server', { slots: 200, ms: 5 }], d: ['db', { replicas: 2, slots: 10, readMs: 15 }] }, 'u>s', 's>d'), 20);
    expect(mean(sim, (s) => s.okRps, 5)).toBeGreaterThan(1350);
  });

  it('makes an overload worse when users retry at once', () => {
    const make = (retries: number) => design({ u: ['users', { rps: 280, retries, backoff: false, timeout: 1000, readPct: 100 }], s: ['server', { slots: 10, ms: 40, crash: false }] }, 'u>s');
    expect(mean(run(make(3), 40), (s) => s.attemptRps, 10)).toBeGreaterThan(mean(run(make(0), 40), (s) => s.attemptRps, 10) * 1.5);
  });

  it('keeps running while parts are added and removed', () => {
    const d = design({ u: ['users', { ...calm, rps: 100 }], s: ['server'], d: ['db'] }, 'u>s', 's>d');
    const sim = new Simulation(d);
    sim.runUntil(5000);
    sim.applyDesign({ nodes: d.nodes.filter((n) => n.id !== 'd'), edges: [d.edges[0]] });
    sim.runUntil(10000);
    sim.applyDesign(d);
    sim.runUntil(15000);
    expect(sim.history.at(-1)!.okRps).toBeGreaterThan(70);
    sim.applyDesign({ nodes: [], edges: [] });
    sim.runUntil(20000);
    expect(sim.history.at(-1)!.okRps).toBe(0);
  });

  it('is fast enough for heavy traffic', () => {
    const d = design({ u: ['users', { rps: 5000 }], l: ['lb'], s: ['server', { copies: 8 }], c: ['cache'], d: ['db', { slots: 100 }] }, 'u>l', 'l>s', 's>c', 's>d');
    const start = performance.now();
    run(d, 10);
    expect(performance.now() - start).toBeLessThan(5000);
  });
});

describe('design rules', () => {
  const d = design({ u: ['users'], s: ['server'], t: ['server'], d: ['db'], q: ['queue'], w: ['worker'] }, 'u>s', 's>t');
  it('explains why two parts cannot be connected', () => {
    expect(whyNotConnect(d, 's', 'd')).toBeNull();
    expect(whyNotConnect(d, 'u', 'd')).toMatch(/app server in between/);
    expect(whyNotConnect(d, 't', 's')).toMatch(/circle/);
    expect(whyNotConnect(d, 's', 't')).toMatch(/already/);
    // A server may hand slow work to a worker itself. The queue comes in a later chapter.
    expect(whyNotConnect(d, 's', 'w')).toBeNull();
    expect(whyNotConnect(d, 'd', 's')).toMatch(/only answers/);
  });
  it('repairs settings that are missing or out of range', () => {
    expect(cleanConfig('server', { copies: 9999, slots: Number.NaN, ms: 'x', autoscale: 'yes' })).toMatchObject({ copies: 12, slots: 50, ms: 20, autoscale: false });
  });
});
