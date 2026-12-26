import { describe, expect, it } from 'vitest';
import { checkDesign } from '../src/engine/diagnose';
import { Simulation } from '../src/engine/sim';
import type { Config } from '../src/engine/types';
import { design } from './helpers';

describe('DNS', () => {
  const two = (dns: Config) => design({ u: ['users', { rps: 200, readPct: 100 }], n: ['dns', dns], a: ['server'], b: ['server'] }, 'u>n', 'n>a', 'n>b');
  const flood = (dns: Config) => {
    const sim = new Simulation(two(dns));
    sim.runUntil(20000);
    sim.fault('a', 'kill');
    sim.runUntil(60000);
    return sim;
  };

  it('uses the main place, and moves to the spare when it goes down', () => {
    const sim = new Simulation(two({ routing: 'failover', ttl: 5 }));
    sim.runUntil(15000);
    expect(sim.history.at(-1)!.nodes.b.rps).toBe(0);
    sim.fault('a', 'kill');
    sim.runUntil(40000);
    expect(sim.history.at(-1)!.failedRps).toBe(0);
    expect(sim.history.at(-1)!.nodes.b.rps).toBeGreaterThan(150);
  });

  it('moves people only as fast as they forget the old address', () => {
    const quick = flood({ routing: 'failover', ttl: 5 }).totals().successRate;
    const slow = flood({ routing: 'failover', ttl: 300 }).totals().successRate;
    expect(quick).toBeGreaterThan(0.9);
    expect(slow).toBeLessThan(0.5);
  });

  it('keeps sending people to a dead place when it only takes turns', () => {
    expect(flood({ routing: 'simple', ttl: 5 }).history.at(-1)!.failedRps).toBeGreaterThan(60);
  });

  it('only makes the first request wait, and can be down for a while unnoticed', () => {
    const sim = new Simulation(design({ u: ['users', { rps: 200, readPct: 100 }], n: ['dns', { ttl: 600, latency: 100 }], a: ['server', { ms: 5 }] }, 'u>n', 'n>a'), { serviceTimes: 'fixed' });
    sim.runUntil(5000);
    expect(sim.history.at(-1)!.p50).toBeGreaterThan(95);
    sim.runUntil(30000);
    expect(sim.history.at(-1)!.p95).toBeLessThan(20);
    sim.fault('n', 'kill');
    sim.runUntil(40000);
    expect(sim.history.at(-1)!.failedRps).toBe(0);
  });

  it('sends pages to the host and orders to the server', () => {
    const sim = new Simulation(design({ u: ['users', { rps: 200, staticPct: 50 }], n: ['dns'], h: ['storage'], a: ['server'] }, 'u>n', 'n>h', 'n>a'));
    sim.runUntil(20000);
    expect(sim.totals().failed).toBe(0);
    expect(sim.history.at(-1)!.nodes.h.rps).toBeGreaterThan(70);
  });
});

describe('private subnets', () => {
  const shop = (cfg: Config, ...links: string[]) => design({ u: ['users', { rps: 100, readPct: 50 }], l: ['lb'], s: ['server', cfg], n: ['nat'], x: ['external', { errorPct: 0 }] }, 'u>l', 'l>s', ...links);
  const rate = (d: ReturnType<typeof shop>) => {
    const sim = new Simulation(d);
    sim.runUntil(20000);
    return sim.totals().successRate;
  };
  it('have no road to the internet without a NAT gateway', () => {
    const closed = shop({ private: true }, 's>x', 'n>x');
    expect(rate(closed)).toBeCloseTo(0.5, 1);
    expect(checkDesign(closed)[0].title).toBe('App server cannot reach Outside service');
    expect(rate(shop({ private: true }, 's>n', 'n>x'))).toBe(1);
    expect(rate(shop({ private: false }, 's>x', 'n>x'))).toBe(1);
  });
  it('refuse strangers, also when DNS gives them the address', () => {
    const d = design({ u: ['users', { rps: 100 }], n: ['dns'], s: ['server', { private: true }] }, 'u>n', 'n>s');
    expect(rate(d)).toBe(0);
  });
});

describe('HTTPS', () => {
  const stolen = (gate: boolean, app: boolean) => {
    const sim = new Simulation(design({ u: ['users', { rps: 300 }], n: ['dns'], x: ['attacker', { attack: 'listen' }], g: ['gateway', { https: gate }], s: ['server', { https: app }] }, 'u>n', 'n>g', 'x>g', 'g>s'));
    sim.runUntil(40000);
    return sim.totals().security.accounts;
  };
  it('matters at the front door, because that is where visitors talk to you', () => {
    expect(stolen(false, true)).toBeGreaterThan(10);
    expect(stolen(true, false)).toBe(0);
  });
});
