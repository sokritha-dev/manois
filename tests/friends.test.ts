import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyEvents, goalsOf, isFree, judge, play, retell, startRun, withFacts } from '../src/content/challenges';
import { explain } from '../src/content/explain';
import { FACEBOOK } from '../src/content/facebook';
import { FRIENDS } from '../src/content/friends';
import { milestoneOf } from '../src/content/milestones';
import { mineFor } from '../src/content/netflix';
import { featureOf } from '../src/content/site';
import { ALL, TALES } from '../src/content/tales';
import { CATALOG } from '../src/engine/catalog';
import { Simulation } from '../src/engine/sim';
import type { Config, Design } from '../src/engine/types';
import { design } from './helpers';

const node = (d: Design, id: string) => d.nodes.find((n) => n.id === id)!;
const chapter = (id: string) => FRIENDS.find((c) => c.id === id)!;
const run = (d: Design, seconds = 20, seed = 1) => {
  const sim = new Simulation(d, { seed });
  sim.runUntil(seconds * 1000);
  return sim;
};
const ok = (d: Design, seconds = 20) => run(d, seconds).totals().successRate;

describe('a page with news from all friends', () => {
  const news = (extra: Config = {}): Config => ({ rps: 300, feedPct: 60, ...extra });
  it('is too much work for a database, and easy for a feed store', () => {
    expect(ok(design({ u: ['users', news()], s: ['server', { slots: 200 }], d: ['db'] }, 'u>s', 's>d'))).toBeLessThan(0.9);
    const sim = run(design({ u: ['users', news()], s: ['server', { slots: 200 }], d: ['db'], f: ['feed'] }, 'u>s', 's>d', 's>f'));
    expect(sim.totals().successRate).toBeGreaterThan(0.99);
    expect(sim.history.at(-1)!.answered.feed).toBeGreaterThan(100);
  });
  it('is ready early until a star writes. Then it is better to collect it late', () => {
    const star = (how: string) => ok(design({ u: ['users', news({ starPct: 10, readPct: 60 })], s: ['server', { slots: 200, depTimeout: 1000 }], d: ['db'], f: ['feed', { how }] }, 'u>s', 's>d', 's>f'));
    expect(star('push')).toBeLessThan(0.8);
    expect(star('pull')).toBeGreaterThan(0.99);
  });
});

describe('friends of friends', () => {
  it('need a store that knows lines between people', () => {
    const parts = { u: ['users', { rps: 200, friendsPct: 50 }], s: ['server', { slots: 200 }], d: ['db'], g: ['graph'] } as const;
    expect(ok(design(parts as never, 'u>s', 's>d'))).toBeLessThan(0.8);
    expect(ok(design(parts as never, 'u>s', 's>d', 's>g'))).toBeGreaterThan(0.99);
  });
});

describe('settings of the story', () => {
  it('packs small photos, so that a file host finds more of them', () => {
    const found = (packed: boolean) => ok(design({ u: ['users', { rps: 600, staticPct: 100 }], h: ['storage', { disk: 200, packed }] }, 'u>h'));
    expect(found(false)).toBeLessThan(0.45);
    expect(found(true)).toBeGreaterThan(0.98);
  });
  it('lets one ask for a missing value, and gives the answer to everybody who waits', () => {
    const asks = (oneAsks: boolean) => {
      const sim = run(design({ u: ['users', { rps: 400, readPct: 100, keys: 100 }], s: ['server', { slots: 200 }], d: ['db', { readMs: 200 }], c: ['cache', { oneAsks }] }, 'u>s', 's>d', 's>c'), 10);
      return { ok: sim.totals().successRate, asked: sim.history.reduce((a, s) => a + s.nodes.d.rps, 0) };
    };
    expect(asks(true).ok).toBe(1);
    expect(asks(true).asked).toBeLessThanOrEqual(100);
    expect(asks(false).asked).toBeGreaterThan(asks(true).asked * 2);
  });
  it('sends people to the place on their side of the world', () => {
    const world = (routing: string) => run(design({ u: ['users', { rps: 200, farPct: 50 }], n: ['dns', { routing }], a: ['server'], b: ['server', { place: 'far' }], d: ['db'] }, 'u>n', 'n>a', 'n>b', 'a>d', 'b>d')).totals();
    expect(world('near').p95).toBeLessThan(200);
    expect(world('share').p95).toBeGreaterThan(250);
  });
  it('never comes back when servers repair without a pause, even after the mistake is gone', () => {
    const storm = (breaker: boolean) => {
      const d = design({ u: ['users', { rps: 600, readPct: 95 }], s: ['server', { slots: 200, depTimeout: 300, repair: true, breaker }], c: ['cache'], d: ['db', { slots: 10, readMs: 14 }] }, 'u>s', 's>c', 's>d');
      const sim = new Simulation(d, { seed: 1 });
      sim.runUntil(10000);
      sim.fault('c', 'restart');
      sim.fault('d', 'wrong');
      sim.runUntil(15000);
      sim.fault('d', 'noErrors');
      sim.runUntil(40000);
      const late = sim.history.slice(-5);
      return late.reduce((a, s) => a + s.okRps, 0) / late.reduce((a, s) => a + s.okRps + s.failedRps, 0);
    };
    expect(storm(false)).toBeLessThan(0.5);
    expect(storm(true)).toBeGreaterThan(0.98);
  });
  it('stay out of the other stories', () => {
    for (const c of ALL.filter((x) => x.tale !== 'friendbook')) for (const [kind, key] of [['cache', 'oneAsks'], ['server', 'repair'], ['server', 'place'], ['storage', 'packed']] as const) expect(isFree(c, kind, key)).toBe(false);
  });
  it('show up only in the chapter that is about them', () => {
    const first = (kind: 'cache' | 'server' | 'storage' | 'feed', key: string) => FRIENDS.find((c) => isFree(c, kind, key))!.id;
    expect([first('storage', 'packed'), first('server', 'repair'), first('feed', 'how'), first('cache', 'oneAsks'), first('server', 'place')]).toEqual(['photo-mountain', 'the-repair', 'the-star', 'all-at-once', 'far-away']);
  });
});

describe('the story of FriendBook', () => {
  it('keeps its styles away from the other websites', () => {
    const css = readFileSync('src/shop/album.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@(?:media|container)[^{]*\{/g, '');
    const loose = [...css.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(/,(?![^(]*\))/)).map((x) => x.trim()).filter((x) => x && !x.includes('.album'));
    expect(loose).toEqual([]);
  });
  it.each(FRIENDS.map((c) => [c.title, c] as const))('%s: fails at first, and our solution passes with different luck', (_, c) => {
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
    expect(FRIENDS.map((c) => why(c.id))).toEqual([
      'App server gets more than it can handle', 'Database is the bottleneck', 'Database is the bottleneck', 'Photos make people wait', 'Database is the bottleneck', 'App server gets more than it can handle',
      'App server gets more than it can handle', 'Photos cannot find so many photos', 'App server does not stop asking Database', 'Feed store is busy with the posts of stars', 'Database is the bottleneck', 'Everybody asks Database at the same moment',
      'People far away wait for the long way', 'App server gets more than it can handle', 'Far servers have no AI model', 'Your name (DNS) forgot your address',
    ]);
  });
  it('needs at most one new component in every chapter, and keeps everything that was there', () => {
    FRIENDS.forEach((c, i) => {
      const had = c.start().nodes.map((n) => n.id);
      expect(c.solution().nodes.filter((n) => !had.includes(n.id)).length, c.id).toBeLessThanOrEqual(1);
      if (!i) return;
      expect(FRIENDS[i - 1].solution().nodes.filter((n) => n.kind !== 'attacker' && !had.includes(n.id)), c.id).toEqual([]);
      expect(Number(c.facts.users!.rps), c.id).toBeGreaterThanOrEqual(Number(FRIENDS[i - 1].facts.users!.rps));
      expect(c.customers, c.id).toBeGreaterThan(FRIENDS[i - 1].customers);
    });
  });
  it('gives nothing away before the first hint', () => {
    for (const c of FRIENDS) {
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
    expect(grown('say-hello', { app: { copies: 6 } })).toBe(false);
    expect(grown('the-repair', { app: { copies: 6 } })).toBe(false);
    expect(grown('the-star', { feed: { copies: 4 } })).toBe(false);
    expect(grown('all-at-once', { app: { copies: 6 } })).toBe(false);
    expect(grown('far-away', { app: { copies: 6 } })).toBe(false);
  });
  it('tells what really happened, with a source, and never says that the website is real', () => {
    for (const c of FRIENDS) {
      expect(c.year, c.id).toMatch(/^20\d\d$/);
      expect(c.really!.text.length, c.id).toBeGreaterThan(80);
      for (const l of c.really!.links) expect(l.url).toMatch(/^https:/);
      expect([c.title, c.story, c.win, c.lesson, ...c.hints].join(' '), c.id).not.toMatch(/facebook|meta\b/i);
    }
    expect(FRIENDS.map((c) => Number(c.year))).toEqual([...FRIENDS.map((c) => Number(c.year))].sort((a, b) => a - b));
    expect(TALES.friendbook.note).toContain('not connected to Facebook');
  });
  it('uses its own words', () => {
    const c = chapter('one-school');
    expect(retell(c, 'price lookups, orders and customers')).toBe('profile look-ups, posts and people');
    for (const x of FRIENDS) expect(goalsOf(x).join(), x.id).not.toMatch(/order|customer/i);
  });
  it('goes on with what the player built, also when the parts have other names', () => {
    const mine = chapter('friends-news').solution();
    node(mine, 'feed').name = 'My news';
    node(mine, 'feed').id = 'feed-x1';
    for (const e of mine.edges) if (e.to === 'feed') e.to = 'feed-x1';
    expect(chapter('open-door').start(mine).nodes.map((n) => n.name)).toContain('My news');
  });
  it('ends with a page that has the real name of every job', () => {
    const last = FRIENDS[FRIENDS.length - 1].solution();
    for (const { job, kinds } of FACEBOOK.jobs) for (const k of kinds) expect(mineFor(last, k).length, job).toBeGreaterThan(0);
    for (const k of new Set(last.nodes.map((n) => n.kind).filter((x) => x !== 'users'))) expect(FACEBOOK.at[k], k).toBeDefined();
  });
  it('has a party for each stage, and an id of its own for each chapter', () => {
    TALES.friendbook.stages.forEach((_, i) => expect(milestoneOf(i, TALES.friendbook).text.length).toBeGreaterThan(40));
    expect(new Set(ALL.map((c) => c.id)).size).toBe(ALL.length);
  });
});
