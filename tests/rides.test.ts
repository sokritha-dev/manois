import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyEvents, goalsOf, isFree, judge, play, retell, startRun, withFacts } from '../src/content/challenges';
import { explain } from '../src/content/explain';
import { UBER } from '../src/content/uber';
import { RIDES } from '../src/content/rides';
import { milestoneOf } from '../src/content/milestones';
import { mineFor } from '../src/content/netflix';
import { featureOf } from '../src/content/site';
import { ALL, TALES } from '../src/content/tales';
import { CATALOG, nearMs } from '../src/engine/catalog';
import { Simulation } from '../src/engine/sim';
import type { Config, Design } from '../src/engine/types';
import { design } from './helpers';

const node = (d: Design, id: string) => d.nodes.find((n) => n.id === id)!;
const chapter = (id: string) => RIDES.find((c) => c.id === id)!;
const run = (d: Design, seconds = 20, seed = 1) => {
  const sim = new Simulation(d, { seed });
  sim.runUntil(seconds * 1000);
  return sim;
};
const ok = (d: Design, seconds = 20) => run(d, seconds).totals().successRate;

describe('drivers on a map', () => {
  const town = { b: ['users', { rps: 400, placePct: 100, work: 0.05 }], u: ['users', { rps: 150, readPct: 80, nearPct: 60 }], s: ['server', { slots: 200 }], d: ['db'], g: ['geo'] } as const;
  it('are too much for a database, and easy for a map index', () => {
    expect(ok(design(town as never, 'b>s', 'u>s', 's>d'))).toBeLessThan(0.8);
    const sim = run(design(town as never, 'b>s', 'u>s', 's>d', 's>g'));
    expect(sim.totals().successRate).toBeGreaterThan(0.99);
    expect(sim.history.at(-1)!.answered.place).toBeGreaterThan(300);
  });
  it('need squares that fit: big ones in a town, small ones in a big city', () => {
    const best = (crowd: number) => (['city', 'area', 'street'] as const).map((c) => [nearMs(c, crowd), c] as const).sort((a, b) => a[0] - b[0])[0][1];
    expect(best(100)).toBe('area');
    expect(best(9000)).toBe('street');
    expect(CATALOG.geo.defaults.cell).toBe('area');
  });
});

describe('rides', () => {
  const town = (server: Config, bank: Config = {}, users: Config = {}) => design({ u: ['users', { rps: 300, readPct: 50, rides: true, retries: 2, ...users }], s: ['server', { slots: 200, depTimeout: 800, ...server }], d: ['db'], b: ['external', { latency: 100, errorPct: 0, ...bank }] }, 'u>s', 's>d', 's>b');
  it('get one driver each, but only with a lock', () => {
    expect(run(town({})).totals().double).toBeGreaterThan(20);
    expect(run(town({ hold: true })).totals()).toMatchObject({ double: 0 });
    expect(ok(town({ hold: true }))).toBeGreaterThan(0.99);
  });
  it('are paid twice when an answer gets lost, unless each payment has a number', () => {
    expect(run(town({}, { lostPct: 10 })).totals().twice).toBeGreaterThan(20);
    expect(run(town({ payOnce: true }, { lostPct: 10 })).totals().twice).toBe(0);
    expect(run(town({}, { lostPct: 0 })).totals().twice).toBe(0);
  });
  it('need enough drivers. A higher price brings more of them', () => {
    expect(ok(town({ supply: 100 }, {}, { retries: 0 }))).toBeLessThan(0.9);
    expect(ok(town({ supply: 100, surge: true }, {}, { retries: 0 }))).toBeGreaterThan(0.98);
  });
  it('are not counted where the story has no drivers', () => {
    expect(run(design({ u: ['users', { readPct: 20 }], s: ['server'], d: ['db'] }, 'u>s', 's>d')).totals()).toMatchObject({ double: 0, twice: 0 });
  });
});

describe('settings of the story', () => {
  it('stay out of the other stories', () => {
    for (const c of ALL.filter((x) => x.tale !== 'dopme')) for (const key of ['hold', 'surge', 'payOnce']) expect(isFree(c, 'server', key)).toBe(false);
  });
  it('show up only in the chapter that is about them', () => {
    const first = (kind: 'server' | 'geo', key: string) => RIDES.find((c) => isFree(c, kind, key))!.id;
    expect([first('server', 'hold'), first('server', 'surge'), first('server', 'payOnce'), first('geo', 'cell')]).toEqual(['same-driver', 'price-of-rain', 'paid-twice', 'too-many-dots']);
  });
});

describe('the story of DopMe', () => {
  it('keeps its styles away from the other websites', () => {
    const css = readFileSync('src/shop/taxi.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '').replace(/@(?:media|container)[^{]*\{/g, '');
    const loose = [...css.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(/,(?![^(]*\))/)).map((x) => x.trim()).filter((x) => x && !x.includes('.taxi'));
    expect(loose).toEqual([]);
  });
  it.each(RIDES.map((c) => [c.title, c] as const))('%s: fails at first, and our solution passes with different luck', (_, c) => {
    expect(judge(c, play(c, withFacts(c, c.start()))).every((g) => g.passed)).toBe(false);
    for (const seed of [1, 2, 3]) expect(judge(c, play(c, withFacts(c, c.solution()), seed)).filter((g) => !g.passed)).toEqual([]);
  });
  it('fails for the reason that the story tells', () => {
    const why = (id: string) => {
      const c = chapter(id);
      const d = withFacts(c, c.start());
      const sim = startRun(c, d);
      for (let s = 0; s < 60; s++) {
        applyEvents(c, d, sim, s, s + 1);
        sim.runUntil((s + 1) * 1000);
      }
      return explain(c, d, sim.history, sim.totals(), judge(c, sim.totals()).filter((g) => !g.passed).map((g) => g.key))[0].title;
    };
    expect(RIDES.map((c) => why(c.id))).toEqual([
      'Nobody can take a ride', 'App server forgot every ride', 'Database is the bottleneck', '74 drivers got two rides at once', 'App server gets more than it can handle', 'There are not enough drivers',
      '885 rides were paid twice', 'Payment helper has no free hand', 'Database is the bottleneck', 'Load balancer stopped working', 'App server gets more than it can handle', 'Map index gets more than it can handle',
      'Map index looks at too many drivers', 'You paid for 1,132 rides that never happened', 'App server has no AI model',
    ]);
  });
  it('needs at most one new component in every chapter, and keeps everything that was there', () => {
    RIDES.forEach((c, i) => {
      const had = c.start().nodes.map((n) => n.id);
      expect(c.solution().nodes.filter((n) => !had.includes(n.id)).length, c.id).toBeLessThanOrEqual(1);
      if (!i) return;
      expect(RIDES[i - 1].solution().nodes.filter((n) => n.kind !== 'attacker' && !had.includes(n.id)), c.id).toEqual([]);
      expect(Number(c.facts.users!.rps), c.id).toBeGreaterThanOrEqual(Number(RIDES[i - 1].facts.users!.rps));
      expect(c.customers, c.id).toBeGreaterThan(RIDES[i - 1].customers);
    });
  });
  it('gives nothing away before the first hint', () => {
    for (const c of RIDES) {
      const had = c.start().nodes.map((n) => n.kind);
      const said = [c.story, featureOf(c.id).why, featureOf(c.id).means, c.hints[0]].join(' ').toLowerCase();
      for (const n of c.solution().nodes.filter((x) => !had.includes(x.kind))) expect(said.includes(CATALOG[n.kind].label.toLowerCase()), `${c.id} names ${n.kind}`).toBe(false);
    }
  });
  it('cannot be solved by only buying more of the same', () => {
    const grown = (id: string, sizes: Record<string, Config>) => {
      const d = withFacts(chapter(id), chapter(id).start());
      for (const [part, cfg] of Object.entries(sizes)) Object.assign(node(d, part).cfg, cfg);
      return judge(chapter(id), play(chapter(id), d)).every((g) => g.passed);
    };
    expect(grown('same-driver', { app: { slots: 100 } })).toBe(false);
    expect(grown('price-of-rain', { app: { copies: 4 } })).toBe(false);
    expect(grown('slow-friday', { pay: { copies: 3 } })).toBe(false);
    expect(grown('are-you-there', { app: { copies: 5 } })).toBe(false);
    expect(grown('too-many-dots', { geo: { copies: 9 } })).toBe(false);
  });
  it('tells what really happened, with a source, and never says that the website is real', () => {
    for (const c of RIDES) {
      expect(c.year, c.id).toMatch(/^20\d\d$/);
      expect(c.really!.text.length, c.id).toBeGreaterThan(80);
      for (const l of c.really!.links) expect(l.url).toMatch(/^https:/);
      expect([c.title, c.story, c.win, c.lesson, ...c.hints].join(' '), c.id).not.toMatch(/uber|grab\b/i);
    }
    expect(RIDES.map((c) => Number(c.year))).toEqual([...RIDES.map((c) => Number(c.year))].sort((a, b) => a - b));
    expect(TALES.dopme.note).toContain('not connected to Uber');
  });
  it('uses its own words', () => {
    const c = chapter('press-the-button');
    expect(retell(c, 'price lookups, orders and customers')).toBe('price questions, rides and riders');
    for (const x of RIDES) expect(goalsOf(x).join(), x.id).not.toMatch(/order|customer/i);
  });
  it('goes on with what the player built, also when the parts have other names', () => {
    const mine = chapter('moving-dots').solution();
    node(mine, 'geo').name = 'My map';
    node(mine, 'geo').id = 'geo-x1';
    for (const e of mine.edges) if (e.to === 'geo') e.to = 'geo-x1';
    expect(chapter('same-driver').start(mine).nodes.map((n) => n.name)).toContain('My map');
  });
  it('ends with a page that has the real name of every job', () => {
    const last = RIDES[RIDES.length - 1].solution();
    for (const { job, kinds } of UBER.jobs) for (const k of kinds) expect(mineFor(last, k).length, job).toBeGreaterThan(0);
    for (const k of new Set(last.nodes.map((n) => n.kind).filter((x) => x !== 'users'))) expect(UBER.at[k], k).toBeDefined();
  });
  it('has a party for each stage, and an id of its own for each chapter', () => {
    TALES.dopme.stages.forEach((_, i) => expect(milestoneOf(i, TALES.dopme).text.length).toBeGreaterThan(40));
    expect(new Set(ALL.map((c) => c.id)).size).toBe(ALL.length);
  });
});
