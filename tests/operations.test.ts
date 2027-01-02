import { describe, expect, it } from 'vitest';
import { applyEvents, CHALLENGES, isFree, judge, play, startRun, withFacts } from '../src/content/challenges';
import { explain, needsOf } from '../src/content/explain';
import { tidy } from '../src/content/layout';
import { isToolRoad, roadLabels } from '../src/content/roads';
import { whyNotConnect } from '../src/engine/catalog';
import { checkDesign } from '../src/engine/diagnose';
import { Simulation } from '../src/engine/sim';
import type { Design, FaultAction } from '../src/engine/types';
import { design } from './helpers';

const chapter = (id: string) => CHALLENGES.find((c) => c.id === id)!;
const node = (d: Design, id: string) => d.nodes.find((n) => n.id === id)!;
/** Runs a design, with one thing going wrong after ten seconds. */
const run = (d: Design, id?: string, action?: FaultAction, seconds = 40) => {
  const s = new Simulation(d);
  s.runUntil(10000);
  if (id && action) s.fault(id, action);
  s.runUntil(seconds * 1000);
  return s;
};
const attempt = (id: string, change: (d: Design) => void = () => {}, from: 'start' | 'solution' = 'solution') => {
  const c = chapter(id);
  const raw = c[from]();
  change(raw);
  const d = withFacts(c, raw);
  const sim = startRun(c, d);
  for (let s = 0; s < 60; s++) {
    applyEvents(c, d, sim, s, s + 1);
    sim.runUntil((s + 1) * 1000);
  }
  const missed = judge(c, sim.totals()).filter((r) => !r.passed).map((r) => r.key);
  return { missed, reasons: explain(c, d, sim.history, sim.totals(), missed) };
};
const shop = { u: ['users', { rps: 200, readPct: 50 }], s: ['server'], d: ['db', { replicas: 1 }] } as const;

describe('monitoring', () => {
  it('brings a stopped part back, as soon as the alarm and the repair allow', () => {
    const watched = (alertAfter: number) => run(design({ ...shop, m: ['monitor', { alertAfter }] } as never, 'u>s', 's>d', 'm>s'), 's', 'kill');
    const down = (s: Simulation) => s.history.filter((h) => h.nodes.s.up === 0).length;
    expect(down(watched(3))).toBeLessThanOrEqual(8);
    expect(down(watched(15))).toBeGreaterThanOrEqual(18);
    expect(down(run(design(shop as never, 'u>s', 's>d'), 's', 'kill'))).toBeGreaterThanOrEqual(29);
  });
  it('cannot repair what is destroyed, or what nobody connected', () => {
    const parts = { ...shop, m: ['monitor', { alertAfter: 2 }] } as never;
    expect(run(design(parts, 'u>s', 's>d', 'm>s'), 's', 'destroy').history.at(-1)!.nodes.s.up).toBe(0);
    expect(run(design(parts, 'u>s', 's>d', 'm>d'), 's', 'kill').history.at(-1)!.nodes.s.up).toBe(0);
  });
});

describe('backups', () => {
  it('bring the data back, without what came after the last copy', () => {
    const lost = (every: number) => run(design({ ...shop, b: ['backup', { every }] } as never, 'u>s', 's>d', 'b>d'), 'd', 'wipe').totals();
    const none = run(design(shop as never, 'u>s', 's>d'), 'd', 'wipe').totals();
    // About 100 orders a second for ten seconds. The replica does not help.
    expect(none.lost).toBeGreaterThan(850);
    expect(none.successRate).toBeLessThan(0.7);
    expect(lost(7).lost).toBeGreaterThan(200);
    expect(lost(7).lost).toBeLessThan(420);
    expect(lost(7).successRate).toBeGreaterThan(0.85);
  });
});

describe('releases', () => {
  it('hurt only a few when they start small and go back by themselves', () => {
    const ok = (cfg: object | null) => run(design({ ...shop, ...(cfg ? { r: ['release', cfg] } : {}) } as never, 'u>s', 's>d', ...(cfg ? ['r>s'] : [])), 's', 'badRelease').totals().successRate;
    expect(ok(null)).toBeLessThan(0.3);
    expect(ok({ firstTo: '10', rollback: false })).toBeLessThan(0.55);
    expect(ok({ firstTo: '100', rollback: true })).toBeCloseTo(0.85, 1);
    expect(ok({ firstTo: '10', rollback: true })).toBeGreaterThan(0.97);
  });
});

describe('an event stream', () => {
  it('gives each message to every reader, and a queue to only one', () => {
    const readers = (kind: 'queue' | 'stream') => {
      const s = run(design({ u: ['users', { rps: 100, readPct: 0 }], s: ['server'], q: [kind], a: ['worker', { slots: 20 }], b: ['worker', { slots: 20 }] } as never, 'u>s', 's>q', 'q>a', 'q>b')).history.slice(-20);
      return s.reduce((x, h) => x + h.nodes.a.rps + h.nodes.b.rps, 0) / s.length;
    };
    expect(readers('queue')).toBeGreaterThan(85);
    expect(readers('queue')).toBeLessThan(115);
    expect(readers('stream')).toBeGreaterThan(180);
  });
  it('lets a slow reader fall behind without holding up the others', () => {
    const s = run(design({ u: ['users', { rps: 100, readPct: 0 }], s: ['server'], q: ['stream'], a: ['worker', { slots: 20 }], b: ['worker', { slots: 1, ms: 200 }] } as never, 'u>s', 's>q', 'q>a', 'q>b'));
    expect(s.history.at(-1)!.nodes.a.rps).toBeGreaterThan(70);
    expect(s.history.at(-1)!.nodes.b.rps).toBeLessThan(12);
    expect(s.totals().backlog).toBeGreaterThan(2000);
    expect(s.totals().successRate).toBe(1);
  });
});

describe('a real-time server', () => {
  it('takes the questions away from the servers, until its lines are full', () => {
    const people = (watchers: number) => run(design({ u: ['users', { rps: 50, watchers }], s: ['server'], l: ['live'], d: ['db'] } as never, 'u>s', 'u>l', 's>d', 'l>d'), undefined, undefined, 20);
    const some = people(6000);
    expect(some.totals().successRate).toBeGreaterThan(0.995);
    expect(some.history.at(-1)!.nodes.l.rps).toBeGreaterThan(1800);
    // Fifty drivers, looked up once a second for everyone together.
    expect(some.history.at(-1)!.edges['l>d'].rps).toBeLessThan(60);
    expect(some.history.at(-1)!.nodes.s.rps).toBeLessThan(80);
    expect(people(20000).totals().successRate).toBeCloseTo(0.5, 1);
  });
});

describe('a serverless function', () => {
  it('never fills up, starts slowly, and costs nothing while it sleeps', () => {
    const calls = (rps: number) => run(design({ u: ['users', { rps, readPct: 100, timeout: 10000 }], f: ['function', { cold: 1000 }], d: ['db', { slots: 100 }] } as never, 'u>f', 'f>d'), undefined, undefined, 30);
    const quiet = calls(1);
    const busy = calls(2000);
    expect(busy.totals().successRate).toBe(1);
    expect(Math.max(...busy.history.slice(0, 3).map((h) => h.p95))).toBeGreaterThan(900);
    expect(busy.history.at(-1)!.p95).toBeLessThan(200);
    expect(quiet.totals().averageCost).toBeLessThan(502);
    // Two thousand calls a second cost more than the server that could do the same.
    expect(busy.totals().averageCost - 500).toBeGreaterThan(500);
  });
});

describe('the six chapters', () => {
  it('need every step of the solution', () => {
    // More hands for ten busy seconds cost more than a queue.
    expect(attempt('lunch-bell', (d) => { node(d, 'pay').cfg.copies = 4; node(d, 'pay').cfg.slots = 100; }, 'start').missed).toEqual(['cost']);
    expect(attempt('forgetful-server', () => {}, 'start').missed).toEqual(['success', 'lost']);
    expect(attempt('month-end', (d) => { node(d, 'app').cfg.copies = 9; }, 'start').missed).toEqual(['cost']);
    expect(attempt('in-the-dark', (d) => { node(d, 'eye').cfg.alertAfter = 30; }).missed).toEqual(['success']);
    expect(attempt('friday-release', (d) => { node(d, 'pipe').cfg.rollback = false; }).missed).toEqual(['success']);
    expect(attempt('friday-release', (d) => { node(d, 'pipe').cfg.firstTo = '100'; }).missed).toEqual(['success']);
    expect(attempt('wrong-button', (d) => { node(d, 'safe').cfg.every = 20; }).missed).toEqual(['lost']);
    expect(attempt('three-teams', () => {}, 'start').missed).toEqual(['unheard']);
    expect(attempt('live-driver', (d) => { node(d, 'live').cfg.copies = 1; }).missed).toEqual(['success']);
    expect(attempt('live-driver', (d) => { node(d, 'app').cfg.copies = 7; }, 'start').missed).toContain('cost');
  }, 180000);
  it('say what is really wrong', () => {
    const why = (id: string) => attempt(id, () => {}, 'start').reasons.slice(0, 2).map((f) => `${f.title} ${f.why} ${f.tries.join(' ')}`).join(' ');
    expect(why('month-end')).toContain('serverless function');
    expect(why('in-the-dark')).toContain('Let Monitoring watch it');
    expect(why('friday-release')).toContain('The new version is broken');
    expect(why('wrong-button')).toContain('The replica repeated the mistake');
    expect(why('three-teams')).toContain('a queue gives each order to only one team');
    expect(why('live-driver')).toContain('only ask if there is any news');
  }, 180000);
  it('do not let an alarm repair what the story takes away', () => {
    const add = (id: string, targets: string[]) => attempt(id, (d) => {
      d.nodes.push({ ...node(chapter('in-the-dark').solution(), 'eye'), id: 'eye', cfg: { alertAfter: 2 } });
      for (const to of targets) d.edges.push({ id: `eye-${to}`, from: 'eye', to });
    }, 'start').missed;
    expect(add('second-city', ['app', 'lb'])).toContain('success');
    expect(add('moving-day', ['app'])).toContain('success');
    expect(add('machine-dies', ['app'])).toContain('success');
    expect(add('database-dies', ['db'])).toContain('success');
  }, 180000);
});

describe('roads', () => {
  it('say what they carry, only where a part has to choose', () => {
    expect(roadLabels(chapter('growing-line').solution())).toEqual({ 'users-host': 'pages, photos', 'users-lb': 'prices, orders' });
    expect(roadLabels(chapter('live-driver').solution())).toMatchObject({ 'name-wall': 'pages, prices, orders', 'name-live': 'live map', 'cdn-host': 'pages, photos', 'cdn-gate': 'prices, orders' });
    expect(roadLabels(chapter('made-up-price').solution())).toMatchObject({ 'lb-chat': 'questions' });
    // The firewall has only one way to send things, so nobody has to ask.
    expect(Object.keys(roadLabels(chapter('second-city').solution())).some((id) => id.startsWith('wall-'))).toBe(false);
  });
  it('of tools carry nothing, and tools stay near their work', () => {
    const d = chapter('friday-release').solution();
    expect(isToolRoad(d, 'pipe-app')).toBe(true);
    expect(isToolRoad(d, 'lb-app')).toBe(false);
    const t = tidy(d);
    expect(node(t, 'pipe').x).toBeLessThan(node(t, 'app').x);
    expect(node(t, 'pipe').x).toBeGreaterThan(node(t, 'users').x);
    expect(whyNotConnect(d, 'app', 'pipe')).toContain('Start the connection there');
  });
});

describe('one big program', () => {
  const c = CHALLENGES.find((x) => x.id === 'one-big-program')!;
  const failed = (change: (d: Design) => void) => {
    const d = c.solution();
    change(d);
    return judge(c, play(c, d)).filter((g) => !g.passed).map((g) => g.key);
  };
  const part = (d: Design, id: string) => d.nodes.find((n) => n.id === id)!;
  it('needs a server that only does the reports, and everything that belongs to it', () => {
    expect(failed(() => {})).toEqual([]);
    expect(failed((d) => { part(d, 'reports').cfg.runs = 'all'; })).toContain('success');
    for (const road of ['lb-reports', 'reports-db']) expect(failed((d) => { d.edges = d.edges.filter((e) => e.id !== road); }), road).toContain('success');
  });
  it('is not solved by more copies of the same mistake', () => {
    expect(failed((d) => {
      d.nodes = d.nodes.filter((n) => n.id !== 'reports');
      d.edges = d.edges.filter((e) => e.from !== 'reports' && e.to !== 'reports');
      Object.assign(part(d, 'app').cfg, { copies: 12, maxCopies: 12 });
    })).toContain('success');
  });
  it('has nothing to say about the drawing when it is solved', () => {
    for (const x of CHALLENGES.slice(CHALLENGES.indexOf(c))) expect(checkDesign(x.solution(), needsOf(x)).filter((f) => f.nodeId === 'reports').map((f) => f.title), x.id).toEqual([]);
  });
  it('shows the setting only when the shop has reports', () => {
    const at = CHALLENGES.indexOf(c);
    CHALLENGES.forEach((x, i) => expect(isFree(x, 'server', 'runs'), x.id).toBe(i >= at));
  });
});

describe('my last twenty orders', () => {
  const c = CHALLENGES.find((x) => x.id === 'my-orders')!;
  const failed = (names: string, without: string[] = []) => {
    const d = c.solution();
    d.nodes.find((n) => n.id === 'app')!.cfg.names = names;
    d.edges = d.edges.filter((e) => !without.includes(e.id));
    return judge(c, play(c, d)).filter((g) => !g.passed).map((g) => g.key);
  };
  it('is slow with twenty questions, quick with one, and safe only with a copy', () => {
    expect(failed('each')).toEqual(['success', 'p95']);
    expect(failed('list')).toEqual(['success']);
    expect(failed('copy')).toEqual([]);
  });
  it('needs somebody who tells the copy about changes, and not the road to the product server', () => {
    expect(failed('copy', ['goods-news'])).toEqual(['success', 'p95']);
    expect(failed('copy', ['app-goods'])).toEqual([]);
  });
  it('does not let the product server take orders', () => {
    expect(failed('copy', ['app-db'])).toContain('success');
    const d = c.solution();
    d.edges = d.edges.filter((e) => e.id !== 'app-db');
    expect(checkDesign(d, needsOf(c)).map((f) => f.title)).toContain('App server has no database');
  });
  it('shows the setting only from this chapter on', () => {
    const at = CHALLENGES.indexOf(c);
    CHALLENGES.forEach((x, i) => expect(isFree(x, 'server', 'names'), x.id).toBe(i >= at));
  });
});
