import { describe, expect, it } from 'vitest';
import { applyEvents, judge, play, startRun, withFacts } from '../src/content/challenges';
import { explain } from '../src/content/explain';
import { BIG, focusOf } from '../src/content/focus';
import { routes, tidy } from '../src/content/layout';
import { ALL } from '../src/content/tales';
import { CATALOG } from '../src/engine/catalog';
import { Simulation } from '../src/engine/sim';
import type { Design } from '../src/engine/types';
import { design } from './helpers';

const chapter = (id: string) => ALL.find((c) => c.id === id)!;
const titled = (title: string) => ALL.find((c) => c.title === title)!;
/** The first tip that a player gets, who changes nothing and runs the test. */
const firstTip = (title: string) => {
  const c = titled(title);
  const d = withFacts(c, c.start());
  const sim = startRun(c, d);
  for (let s = 0; s < 60; s++) {
    applyEvents(c, d, sim, s, s + 1);
    sim.runUntil((s + 1) * 1000);
  }
  const missed = judge(c, sim.totals()).filter((r) => !r.passed).map((r) => r.key);
  return explain(c, d, sim.history, sim.totals(), missed)[0].tries[0];
};

describe('the first tip leads the right way', () => {
  it.each([
    ['A sensor in every farm', /one more database/], ['The list that never ends', /one more database/], ['Thirty schools', /one more database/], ['Every ride, forever', /one more database/],
    ['What should I watch?', /your own AI server/], ['What do I see first?', /your own AI server/], ['When will I be home?', /your own AI server/],
    ['Ask the pineapple expert', /Add an AI model/], ['Everybody wants to know', /event stream/], ['The one-dollar sale', /set its limit/],
    ['A partner in trouble', /Stops waiting after/], ['The slow stars', /Stops waiting after/], ['The slow checkout', /queue and a worker/],
    ['People who do not exist', /that he is a person/], ['The price of a stamp', /cheaper network/], ['Which one is it?', /Monitoring/], ["New Year's Day", /Add copies/],
  ])('%s', (title, tip) => { expect(firstTip(title)).toMatch(tip); }, 120000);
});

describe('two databases', () => {
  it('share the work of a helper, and do not both write everything', () => {
    const d = design({ u: ['users', { rps: 200, readPct: 0, staticPct: 0 }], s: ['server', { slots: 200 }], w: ['worker', { slots: 200 }], a: ['db'], b: ['db'] } as never, 'u>s', 's>w', 'w>a', 'w>b', 's>a', 's>b');
    const sim = new Simulation(d, { seed: 1 });
    sim.runUntil(20000);
    const jobs = (to: string) => { const id = d.edges.find((e) => e.from === 'w' && e.to === to)!.id; return sim.history.reduce((sum, s) => sum + s.edges[id].rps, 0) / sim.history.length; };
    expect(jobs('a') + jobs('b')).toBeGreaterThan(150);
    expect(jobs('a') + jobs('b')).toBeLessThan(250);
    expect(Math.min(jobs('a'), jobs('b'))).toBeGreaterThan(50);
  });
  it('are needed for all the rides: a cache or copies are not enough', () => {
    const c = chapter('every-trip');
    const cached = c.start();
    cached.nodes.push({ id: 'k', kind: 'cache', name: 'Cache', x: 0, y: 0, cfg: { ...CATALOG.cache.defaults } });
    cached.edges.push({ id: 'k1', from: 'app', to: 'k' });
    const copied = c.start();
    copied.nodes.find((n) => n.id === 'db')!.cfg.replicas = 2;
    for (const d of [cached, copied]) expect(judge(c, play(c, withFacts(c, d))).every((g) => g.passed)).toBe(false);
  }, 120000);
});

describe('roads', () => {
  it('never run under a part that they do not belong to', () => {
    for (const c of ALL) {
      for (const [name, d] of [['start', c.start()], ['ours', c.solution()], ['tidy', tidy(c.solution())]] as [string, Design][]) {
        const all = routes(d);
        for (const e of d.edges) {
          const r = all.get(e.id);
          expect(r, `${c.title} ${name}: ${e.from} to ${e.to}`).toBeDefined();
          const points = r!.d.slice(1).split('L').map((p) => p.split(' ').map(Number));
          for (const n of d.nodes.filter((x) => x.id !== e.from && x.id !== e.to)) {
            for (let i = 1; i < points.length; i++) {
              const [[ax, ay], [bx, by]] = [points[i - 1], points[i]];
              const t = Math.max(0, Math.min(1, ((n.x - ax) * (bx - ax) + (n.y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
              expect(Math.hypot(ax + t * (bx - ax) - n.x, ay + t * (by - ay) - n.y), `${c.title} ${name}: ${e.from} to ${e.to} runs under ${n.name}`).toBeGreaterThan(20);
            }
          }
        }
      }
    }
  }, 120000);
});

describe('the parts of a chapter', () => {
  it('stay bright in a big design, together with everything that our solution changes', () => {
    let big = 0;
    for (const c of ALL) {
      const d = c.start();
      const focus = focusOf(c, d);
      if (d.nodes.length < BIG) { expect(focus).toBeNull(); continue; }
      if (!focus) continue;
      big++;
      const ours = c.solution();
      const changed = d.nodes.filter((n) => JSON.stringify(ours.nodes.find((x) => x.id === n.id)?.cfg) !== JSON.stringify(n.cfg));
      for (const n of changed) expect(focus.has(n.id), `${c.title}: ${n.name}`).toBe(true);
      expect(focus.size).toBeLessThan(d.nodes.length);
    }
    expect(big).toBeGreaterThan(20);
  });
});
