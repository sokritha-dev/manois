import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyEvents, goalsOf, judge, play, startRun, withFacts } from '../src/content/challenges';
import { explain } from '../src/content/explain';
import { FILMS } from '../src/content/films';
import { AT_NETFLIX, JOBS, mineFor } from '../src/content/netflix';
import { milestoneOf } from '../src/content/milestones';
import { roadLabels } from '../src/content/roads';
import { featureOf } from '../src/content/site';
import { ALL, TALES } from '../src/content/tales';
import { CATALOG } from '../src/engine/catalog';
import { Simulation } from '../src/engine/sim';
import type { Config, Design, Kind } from '../src/engine/types';
import { design } from './helpers';

const node = (d: Design, id: string) => d.nodes.find((n) => n.id === id)!;
const chapter = (id: string) => FILMS.find((c) => c.id === id)!;
const run = (d: Design, seconds = 30, seed = 1) => {
  const sim = new Simulation(d, { seed });
  sim.runUntil(seconds * 1000);
  return sim;
};

describe('films', () => {
  const watch = (rps: number): [Kind, Config] => ['users', { rps, filmPct: 100 }];
  it('are too heavy for a normal file host', () => {
    expect(run(design({ u: watch(40), h: ['storage'] }, 'u>h')).totals().successRate).toBeGreaterThan(0.98);
    expect(run(design({ u: watch(300), h: ['storage'] }, 'u>h')).totals().successRate).toBeLessThan(0.3);
  });
  it('cost money for each piece on a CDN, and nothing on a box', () => {
    const cdn = run(design({ u: watch(500), c: ['cdn'], h: ['storage'] }, 'u>c', 'c>h')).totals();
    const box = run(design({ u: watch(500), b: ['box'], h: ['storage'] }, 'u>b', 'b>h')).totals();
    expect(cdn.averageCost).toBeGreaterThan(900);
    expect(box.averageCost).toBeLessThan(260);
    expect(box.successRate).toBeGreaterThan(0.98);
  });
  it('fill a box, and more boxes send more', () => {
    const served = (copies: number) => run(design({ u: watch(5000), b: ['box', { copies }], h: ['storage'] }, 'u>b', 'b>h'), 15).totals().successRate;
    expect(served(1)).toBeCloseTo(0.4, 1);
    expect(served(3)).toBeGreaterThan(0.95);
  });
  it('only go to the box. Everything else goes past it', () => {
    const d = design({ u: ['users', { rps: 100, filmPct: 50, staticPct: 0 }], b: ['box'], s: ['server'], h: ['storage'], d: ['db'] }, 'u>b', 'u>s', 'b>h', 's>d');
    const sim = run(d);
    expect(sim.totals().successRate).toBeGreaterThan(0.99);
    expect(sim.history.at(-1)!.nodes.b.rps + sim.history.at(-1)!.nodes.s.rps).toBeGreaterThan(70);
    expect(roadLabels(d)['u>b']).toBe('films');
  });
});

describe('the chaos monkey', () => {
  it('switches off machines, one after the other, and they come back', () => {
    const sim = run(design({ u: ['users'], l: ['lb'], s: ['server', { copies: 6 }], m: ['monkey', { every: 5 }] }, 'u>l', 'l>s', 'm>s'), 60);
    const up = sim.history.map((s) => s.nodes.s.up);
    expect(Math.min(...up)).toBeGreaterThanOrEqual(3);
    expect(Math.max(...up.slice(20))).toBeLessThan(6);
  });
  it('leaves a design without one exactly as it was', () => {
    const d = () => design({ u: ['users', { rps: 300 }], s: ['server'], d: ['db'] }, 'u>s', 's>d');
    expect(run(d()).totals()).toEqual(run(d()).totals());
  });
});

describe('the film story', () => {
  it('keeps its styles away from the pineapple website', () => {
    const css = readFileSync('src/shop/cinema.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '').replace(/@(?:media|container)[^{]*\{/g, '');
    const loose = [...css.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(/,(?![^(]*\))/)).map((x) => x.trim()).filter((x) => x && !x.includes('.cinema'));
    expect(loose).toEqual([]);
  });
  it.each(FILMS.map((c) => [c.title, c] as const))('%s: fails at first, and our solution passes with different luck', (_, c) => {
    expect(judge(c, play(c, withFacts(c, c.start()))).every((g) => g.passed)).toBe(false);
    for (const seed of [1, 2, 3, 4]) expect(judge(c, play(c, withFacts(c, c.solution()), seed)).filter((g) => !g.passed)).toEqual([]);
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
    expect(FILMS.map((c) => why(c.id))).toEqual([
      'App server has no database', 'Web hosting cannot send so many films', 'The data in Database is gone', 'App server gets more than it can handle', 'Chaos monkey switches off App server', 'Database is the bottleneck',
      'CDN has no room for more films', 'App server is stuck waiting for Star service', 'Load balancer stopped working', 'Database is the bottleneck', 'App server gets more than it can handle', 'Your name (DNS) stopped working',
      'Cutting machine has no free hand', 'Picture team stopped working', 'Video box is full', 'App server has no AI model',
    ]);
  });
  it('needs at most one new component in every chapter, and keeps everything that was there', () => {
    FILMS.forEach((c, i) => {
      const had = c.start().nodes.map((n) => n.id);
      expect(c.solution().nodes.filter((n) => !had.includes(n.id)).length, c.id).toBeLessThanOrEqual(1);
      if (i) expect(FILMS[i - 1].solution().nodes.filter((n) => n.kind !== 'attacker' && !had.includes(n.id)), c.id).toEqual([]);
      const rps = Number(c.facts.users!.rps);
      if (i) expect(rps, c.id).toBeGreaterThanOrEqual(Number(FILMS[i - 1].facts.users!.rps));
    });
  });
  it('goes on with what the player built', () => {
    const mine = chapter('next-door').solution();
    node(mine, 'box').name = 'My box';
    node(mine, 'box').id = 'box-x1';
    for (const e of mine.edges) { if (e.to === 'box') e.to = 'box-x1'; if (e.from === 'box') e.from = 'box-x1'; }
    expect(chapter('sick-star').start(mine).nodes.map((n) => n.name)).toEqual(expect.arrayContaining(['My box', 'Star service', 'Chaos monkey']));
  });
  it('gives nothing away before the first hint', () => {
    for (const c of FILMS) {
      const had = c.start().nodes.map((n) => n.kind);
      const said = [c.story, featureOf(c.id).why, featureOf(c.id).means, c.hints[0]].join(' ').toLowerCase();
      for (const n of c.solution().nodes.filter((x) => !had.includes(x.kind))) expect(said.includes(CATALOG[n.kind].label.toLowerCase()), `${c.id} names ${n.kind}`).toBe(false);
    }
  });
  it('tells what really happened, with a source, and never says that the company is real', () => {
    for (const c of FILMS) {
      expect(c.year, c.id).toMatch(/^(19|20)\d\d$/);
      expect(c.really!.text.length, c.id).toBeGreaterThan(80);
      for (const l of c.really!.links) expect(l.url).toMatch(/^https:/);
      expect([c.title, c.story, c.win, ...c.hints].join(' '), c.id).not.toMatch(/netflix/i);
    }
    expect(FILMS.map((c) => Number(c.year))).toEqual([...FILMS.map((c) => Number(c.year))].sort((a, b) => a - b));
    expect(TALES.netkon.note).toContain('not connected to Netflix');
  });
  it('cannot be solved by only buying more of the same', () => {
    const grown = (id: string, sizes: Record<string, Config>) => {
      const d = withFacts(chapter(id), chapter(id).start());
      for (const [part, cfg] of Object.entries(sizes)) Object.assign(node(d, part).cfg, cfg);
      return judge(chapter(id), play(chapter(id), d)).every((g) => g.passed);
    };
    expect(grown('the-long-list', { db: { replicas: 2 } })).toBe(false);
    expect(grown('same-front-page', { db: { replicas: 2 }, db2: { replicas: 1 } })).toBe(false);
    expect(grown('mad-television', { app: { copies: 12 } })).toBe(false);
    expect(grown('one-film-many-sizes', { cutter: { copies: 3 } })).toBe(false);
  });
  it('blames the call to a sleeping team, and not the list of films to cut', () => {
    const c = chapter('every-press');
    const d = withFacts(c, c.start());
    const sim = startRun(c, d);
    for (let s = 0; s < 60; s++) {
      applyEvents(c, d, sim, s, s + 1);
      sim.runUntil((s + 1) * 1000);
    }
    const all = explain(c, d, sim.history, sim.totals(), ['success', 'unheard']);
    expect(all.find((f) => f.goals?.includes('unheard'))!.why).toContain('one by one');
    expect(all.some((f) => f.title.includes('nobody'))).toBe(false);
  });
  it('ends with a page that has the real name of every job', () => {
    const last = FILMS[FILMS.length - 1].solution();
    for (const { job, kinds } of JOBS) for (const k of kinds) expect(mineFor(last, k).length, job).toBeGreaterThan(0);
    const used = new Set(last.nodes.map((n) => n.kind).filter((k) => k !== 'users'));
    for (const k of used) expect(AT_NETFLIX[k], k).toBeDefined();
  });
  it('uses its own words', () => {
    expect(goalsOf(chapter('three-dark-days')).join()).toContain('orders are lost');
    expect(chapter('the-monkey').says).toBeDefined();
  });
  it('has a party for each stage, and an id of its own for each chapter', () => {
    TALES.netkon.stages.forEach((_, i) => expect(milestoneOf(i, TALES.netkon).text.length).toBeGreaterThan(40));
    expect(milestoneOf(1, TALES.netkon).parts).toEqual(expect.arrayContaining(['box', 'monkey', 'lb']));
    expect(new Set(ALL.map((c) => c.id)).size).toBe(ALL.length);
  });
});
