import { describe, expect, it } from 'vitest';
import { CHALLENGES, judge, play, withFacts } from '../src/content/challenges';
import { featureOf } from '../src/content/site';
import { whyNotConnect } from '../src/engine/catalog';
import { checkDesign, diagnose } from '../src/engine/diagnose';
import { Simulation } from '../src/engine/sim';
import type { Design } from '../src/engine/types';
import { companyFrom } from '../src/state/company';
import { design } from './helpers';

const run = (d: Design, seconds = 40) => { const s = new Simulation(d); s.runUntil(seconds * 1000); return s; };
const asks = { rps: 40, askPct: 100, timeout: 20000 };
const chat = { slots: 200, depTimeout: 20000 };
const chapter = (id: string) => CHALLENGES.find((c) => c.id === id)!;
const edit = (id: string, change: (d: Design) => void, from: 'start' | 'solution' = 'solution') => {
  const c = chapter(id);
  const d = c[from]();
  change(d);
  return judge(c, play(c, withFacts(c, d))).filter((r) => !r.passed).map((r) => r.key);
};
const join = (d: Design, from: string, to: string) => d.edges.push({ id: `${from}-${to}`, from, to });
const node = (d: Design, id: string) => d.nodes.find((n) => n.id === id)!;

describe('the assistant', () => {
  it('cannot answer without a model', () => {
    const d = design({ u: ['users', { rps: 100, askPct: 30 }], s: ['server'], d: ['db'] }, 'u>s', 's>d');
    const sim = run(d);
    expect(sim.totals().successRate).toBeCloseTo(0.7, 1);
    expect(checkDesign(d).map((f) => f.title)).toContain('App server has no AI model');
    expect(diagnose(d, sim.history)[0].harm).toContain('every question to the assistant');
  });

  it('makes fewer mistakes when it gets the facts', () => {
    const plain = run(design({ u: ['users', asks], s: ['server', chat], m: ['model'] }, 'u>s', 's>m'));
    const facts = run(design({ u: ['users', asks], s: ['server', chat], m: ['model'], v: ['vector'] }, 'u>s', 's>m', 's>v'));
    expect(plain.totals().wrong).toBeGreaterThan(0.08);
    expect(plain.totals().wrong).toBeLessThan(0.16);
    expect(facts.totals().wrong).toBeLessThan(0.015);
  });

  it('pays for each question, and pays once for the same one', () => {
    const cost = (d: Design) => run(d).totals().averageCost;
    const users = { ...asks, keys: 1000 };
    const large = cost(design({ u: ['users', users], s: ['server', chat], m: ['model'] }, 'u>s', 's>m'));
    // 40 questions a second, in 30 busy hours, at 1.2 cents each.
    expect(large).toBeGreaterThan(40 * 108000 * 0.012 * 0.9);
    expect(large).toBeLessThan(40 * 108000 * 0.012 * 1.1 + 200);
    expect(cost(design({ u: ['users', users], s: ['server', chat], m: ['model', { size: 'small' }] }, 'u>s', 's>m'))).toBeLessThan(large / 10);
    expect(cost(design({ u: ['users', users], s: ['server', chat], m: ['model'], c: ['cache', { ttl: 600 }] }, 'u>s', 's>m', 's>c'))).toBeLessThan(large / 2);
  });

  it('asks the next model when the first one fails', () => {
    const d = design({ u: ['users', asks], s: ['server', chat], m: ['model'], g: ['gpu', { copies: 4 }] }, 'u>s', 's>m', 's>g');
    const sim = new Simulation(d);
    sim.runUntil(10000);
    sim.fault('m', 'kill');
    sim.runUntil(30000);
    expect(sim.totals().successRate).toBeGreaterThan(0.95);
    expect(sim.history.at(-1)!.nodes.g.rps).toBeGreaterThan(20);
    expect(diagnose(d, sim.history).some((f) => f.level === 'bad')).toBe(false);
  });

  it('is sent only questions when another server takes the orders', () => {
    const d = design({ u: ['users', { rps: 200, askPct: 20, timeout: 20000 }], l: ['lb'], a: ['server'], c: ['server', chat], d: ['db'], m: ['model'] }, 'u>l', 'l>a', 'l>c', 'a>d', 'c>m');
    const last = run(d).history.at(-1)!;
    expect(last.edges['c>m'].rps).toBeGreaterThan(20);
    expect(last.nodes.c.rps / last.nodes.a.rps).toBeCloseTo(0.25, 0);
    expect(run(d).totals().successRate).toBeGreaterThan(0.99);
  });

  it('is protected by a guard, almost always', () => {
    const parts = { u: ['users', { rps: 20, askPct: 50, timeout: 20000 }], x: ['attacker', { attack: 'trick', rps: 40 }], s: ['server', chat], d: ['db'], m: ['model', { size: 'small' }] } as const;
    const open = run(design({ ...parts } as never, 'u>s', 'x>s', 's>d', 's>m')).totals().security;
    const closed = run(design({ ...parts, g: ['guard'] } as never, 'u>s', 'x>s', 's>d', 's>g', 'g>m')).totals().security;
    expect(open.leaks).toBeGreaterThan(80);
    expect(closed.leaks).toBeLessThan(6);
    expect(closed.mistakes).toBe(0);
  });

  it('can only be reached through a server', () => {
    const d = design({ u: ['users'], m: ['model'], q: ['queue'], g: ['guard'], s: ['server'] });
    expect(whyNotConnect(d, 'u', 'm')).toContain('Put an app server in between');
    expect(whyNotConnect(d, 'q', 'm')).not.toBeNull();
    expect(whyNotConnect(d, 's', 'g')).toBeNull();
    expect(whyNotConnect(d, 'g', 'm')).toBeNull();
  });

  it('changes nothing for designs without questions', () => {
    const d = design({ u: ['users', { rps: 300 }], s: ['server'], d: ['db'] }, 'u>s', 's>d');
    expect(run(d).totals().wrong).toBe(0);
    expect(run(d).history.at(-1)!.answered.ask).toBe(0);
  });
});

describe('the chapters about AI', () => {
  it('fail in the way the story says, and need every step of the solution', () => {
    // Questions and orders on the same server.
    expect(edit('mango-expert', (d) => join(d, 'app', 'model'), 'start')).toContain('success');
    expect(edit('made-up-price', () => {}, 'start')).toEqual(['wrong']);
    // The small model alone is not cheap enough, and neither is the cache.
    expect(edit('first-ai-bill', (d) => { node(d, 'model').cfg.size = 'large'; })).toEqual(['cost']);
    expect(edit('first-ai-bill', (d) => { node(d, 'model').cfg.size = 'small'; }, 'start')).toEqual(['cost']);
    expect(edit('trick-question', () => {}, 'start')).toEqual(['stolen']);
    expect(edit('own-brain', () => {}, 'start')).toEqual(['success']);
    expect(edit('own-brain', (d) => { node(d, 'gpu').cfg.copies = 1; })).toContain('success');
  }, 60000);

  it('wait for companies that had already finished', () => {
    const solved = CHALLENGES.filter((c) => c.stage < 5).map((c) => c.id);
    const company = companyFrom({ solved, profits: {} });
    expect(company.finished).toBe(false);
    expect(company.stage).toBe(5);
    expect(CHALLENGES[company.next].id).toBe('mango-expert');
    expect(featureOf('mango-expert').name).toBe('Pineapple expert');
  });
});
