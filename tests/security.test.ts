import { describe, expect, it } from 'vitest';
import { CHALLENGES, judge, play } from '../src/content/challenges';
import { Company } from '../src/content/growth';
import { Simulation } from '../src/engine/sim';
import type { Config, Design } from '../src/engine/types';
import { design } from './helpers';

const run = (d: Design, seconds = 40) => {
  const sim = new Simulation(d);
  sim.runUntil(seconds * 1000);
  return sim.totals();
};
const shop = (attack: Config, server: Config = {}, ...guards: ('waf' | 'gate')[]) => {
  const path = [...guards, 's'];
  const links = path.slice(1).map((to, i) => `${path[i]}>${to}`);
  return design({
    u: ['users', { rps: 200, readPct: 100 }], x: ['attacker', attack],
    ...(guards.includes('waf') ? { waf: ['waf', {}] as ['waf', Config] } : {}),
    ...(guards.includes('gate') ? { gate: ['gateway', { limit: 20000, burst: 5000, perVisitor: 2 }] as ['gateway', Config] } : {}),
    s: ['server', server], d: ['db'],
  }, `u>${path[0]}`, `x>${path[0]}`, ...links, 's>d');
};

describe('attacks', () => {
  it('a flood hurts real users, and a firewall protects them', () => {
    const flood = { attack: 'flood', rps: 4000 };
    expect(run(shop(flood)).successRate).toBeLessThan(0.6);
    expect(run(shop(flood, {}, 'waf')).successRate).toBeGreaterThan(0.99);
  });

  it('a limit per visitor stops few addresses, but not many', () => {
    const few = run(shop({ attack: 'flood', rps: 1000, addresses: 20 }, {}, 'gate'));
    const many = run(shop({ attack: 'flood', rps: 1000, addresses: 10000 }, {}, 'gate'));
    expect(few.security.stopped / few.security.attacks).toBeGreaterThan(0.9);
    expect(many.security.stopped / many.security.attacks).toBeLessThan(0.05);
    expect(few.security.mistakes).toBe(0);
  });

  it('guessed passwords take accounts, unless sign-in has two steps', () => {
    const guess = { attack: 'password', rps: 1000 };
    expect(run(shop(guess)).security.accounts).toBeGreaterThan(5);
    expect(run(shop(guess, { twoStep: true })).security.accounts).toBe(0);
  });

  it('unsafe queries leak data. A firewall only reduces it, safe queries end it', () => {
    const inject = { attack: 'inject', rps: 100 };
    const open = run(shop(inject, { safeQueries: false })).security.leaks;
    const guarded = run(shop(inject, { safeQueries: false }, 'waf')).security.leaks;
    expect(open).toBeGreaterThan(3500);
    expect(guarded).toBeGreaterThan(0);
    expect(guarded).toBeLessThan(open * 0.15);
    expect(run(shop(inject, { safeQueries: true })).security.leaks).toBe(0);
  });

  it('a database open to the internet is copied, a private one is not', () => {
    const make = (isPrivate: boolean) => design({ u: ['users'], x: ['attacker', { rps: 50 }], s: ['server'], d: ['db', { private: isPrivate }] }, 'u>s', 's>d', 'x>d');
    expect(run(make(false)).security.leaks).toBeGreaterThan(1500);
    expect(run(make(true)).security.leaks).toBe(0);
  });

  it('a private server refuses visitors but accepts its own load balancer', () => {
    const d = design({ u: ['users', { rps: 100 }], x: ['attacker', { rps: 500 }], l: ['lb'], s: ['server', { private: true }] }, 'u>l', 'l>s', 'x>s');
    const t = run(d);
    expect(t.successRate).toBe(1);
    expect(t.security.stopped).toBe(t.security.attacks);
  });

  it('a strict firewall also stops some real users, and says so', () => {
    const d = shop({ rps: 10 }, {}, 'waf');
    d.nodes.find((n) => n.id === 'waf')!.cfg.strict = 'high';
    const t = run(d);
    expect(t.security.mistakes / (t.ok + t.failed)).toBeCloseTo(0.03, 1);
  });

  it('never counts attacks as users', () => {
    const sim = new Simulation(shop({ rps: 1000, delay: 10 }));
    sim.runUntil(20000);
    expect(sim.history[5].security.attacks).toBe(0);
    expect(sim.history.at(-1)!.security.attacks).toBeGreaterThan(500);
    expect(sim.history.at(-1)!.offeredRps).toBeLessThan(280);
  });
});

it('explains several attackers once, and never calls a theft under control', async () => {
  const { diagnose } = await import('../src/engine/diagnose');
  const d = design({ u: ['users'], a: ['attacker', { rps: 50 }], b: ['attacker', { rps: 50 }], c: ['attacker', { attack: 'inject', rps: 50 }], s: ['server', { safeQueries: false }], d: ['db'] }, 'u>s', 'a>s', 'b>s', 'c>s', 's>d');
  const sim = new Simulation(d);
  sim.runUntil(15000);
  const titles = diagnose(d, sim.history).map((f) => f.title);
  expect(new Set(titles).size).toBe(titles.length);
  expect(titles).toContain('Your data is being stolen');
  expect(titles).not.toContain('The attack is under control');
});

describe('the other security parts', () => {
  const chapter = (id: string) => CHALLENGES.find((c) => c.id === id)!;
  /** Which goals are missed when the start of a chapter gets these parts. */
  const missed = (id: string, change: (c: Company) => void) => {
    const c = chapter(id);
    const mine = new Company(c.start());
    change(mine);
    return judge(c, play(c, mine.design)).filter((g) => !g.passed).map((g) => g.key);
  };
  it('DDoS protection stops a flood, and nothing else', () => {
    expect(missed('jealous-rival', (c) => c.add('shield', 'x').before('cdn', 'x'))).toEqual([]);
    expect(missed('back-door', (c) => c.add('shield', 'x').before('cdn', 'x'))).toContain('stolen');
  });
  it('a robot check keeps guessing programs out, but a real person gets through', () => {
    expect(missed('guessed-passwords', (c) => c.add('captcha', 'x').before('lb', 'x').set('app', { twoStep: true }))).toEqual([]);
    expect(missed('guessed-passwords', (c) => c.add('captcha', 'x').before('lb', 'x'))).toEqual(['stolen']);
    expect(missed('master-key', (c) => c.add('captcha', 'x').before('cdn', 'x'))).toContain('stolen');
  });
  it('a sign-in service gives every connected server a second step', () => {
    expect(missed('guessed-passwords', (c) => c.add('captcha', 'x').before('lb', 'x').add('login', 'y').link('y>app'))).toEqual([]);
    expect(missed('guessed-passwords', (c) => c.add('captcha', 'x').before('lb', 'x').add('login', 'y'))).toEqual(['stolen']);
  });
  it('a VPN closes the staff pages, and does not help against a leaked key', () => {
    expect(missed('master-key', (c) => c.add('vpn', 'x').link('x>app'))).toEqual([]);
    expect(missed('leaked-key', (c) => c.add('vpn', 'x').link('x>app'))).toEqual(['stolen']);
  });
  it('a certificate manager helps only at the first door', () => {
    expect(missed('cafe-wifi', (c) => c.add('certs', 'x').link('x>cdn'))).toEqual([]);
    expect(missed('cafe-wifi', (c) => c.add('certs', 'x').link('x>lb'))).toEqual(['stolen']);
  });
  it('threat detection makes the damage small, but never zero', () => {
    const thief = (parts: object, ...links: string[]) => run(design({ u: ['users', { rps: 50 }], x: ['attacker', { attack: 'inject', rps: 50 }], s: ['server', { safeQueries: false }], d: ['db'], ...parts } as never, 'u>s', 'x>s', 's>d', ...links)).security.leaks;
    const free = thief({});
    const slow = thief({ e: ['detect', { after: 20 }] }, 'e>d');
    const fast = thief({ e: ['detect', { after: 5 }] }, 'e>d');
    expect(free).toBeGreaterThan(1500);
    expect(slow).toBeLessThan(free * 0.6);
    expect(fast).toBeLessThan(slow * 0.4);
    expect(fast).toBeGreaterThan(50);
  });
});
