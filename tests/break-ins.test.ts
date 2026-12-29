import { describe, expect, it } from 'vitest';
import { CHALLENGES, judge, play, startRun, withFacts } from '../src/content/challenges';
import { diagnose } from '../src/engine/diagnose';

import type { Design } from '../src/engine/types';

const chapter = (id: string) => CHALLENGES.find((c) => c.id === id)!;
/** Plays a changed solution, and says which goals it misses and what the player is told. */
function attempt(id: string, change: (d: Design) => void, seed = 1) {
  const c = chapter(id);
  const d = structuredClone(c.solution());
  change(d);
  const totals = play(c, d, seed);
  const missed = judge(c, totals).filter((g) => !g.passed).map((g) => g.key);
  const sim = startRun(c, d, seed);
  sim.runUntil(60000);
  const real = withFacts(c, d);
  const found = diagnose(real, sim.history, { goals: c.goals, reached: sim.totals(), missed, whole: true } as never);
  return { missed, stolen: totals.security.leaks, lost: totals.lost, told: found.map((f) => `${f.title}. ${f.why} ${f.tries.join(' ')}`).join('\n') };
}
const set = (kind: string, cfg: object) => (d: Design) => { for (const n of d.nodes) if (n.kind === kind) Object.assign(n.cfg, cfg); };

describe('the master key', () => {
  it('needs both a second step and small rights', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      expect(attempt('master-key', () => {}, seed).missed).toEqual([]);
      expect(attempt('master-key', set('server', { twoStep: false }), seed).missed).toEqual(['stolen']);
      expect(attempt('master-key', set('server', { leastAccess: false }), seed).missed).toEqual(['stolen']);
    }
  });
  it('gets no help from the firewall, and says why', () => {
    const c = chapter('master-key');
    const start = play(c, c.start());
    expect(start.security.leaks).toBeGreaterThan(30);
    const { told } = attempt('master-key', set('server', { leastAccess: false }));
    expect(told).toContain('presses yes on the phone');
    expect(told).toContain('Staff see only their own work');
    expect(told).not.toContain('Turn on "Two-step');
  });
});

describe('the key on GitHub', () => {
  const cut = (id: string) => (d: Design) => { d.edges = d.edges.filter((e) => e.to !== id || e.from !== 'keys'); };
  it('changes the key only when every part gets the new one', () => {
    expect(attempt('leaked-key', () => {}).stolen).toBeLessThan(100);
    const forgot = attempt('leaked-key', cut('pay'));
    expect(forgot.missed).toEqual(['stolen']);
    expect(forgot.stolen).toBeGreaterThan(600);
    expect(forgot.told).toContain('Payment worker still uses the old one');
    expect(attempt('leaked-key', cut('app')).told).toContain('App server still uses');
  });
  it('must change it often, but not too often', () => {
    const slow = attempt('leaked-key', set('vault', { every: 30 }));
    expect(slow.missed).toEqual(['stolen']);
    expect(slow.told).toContain('Change the key more often');
    expect(attempt('leaked-key', set('vault', { every: 2 })).missed).toEqual(['cost']);
  });
  it('is not stopped by a firewall', () => {
    const c = chapter('leaked-key');
    const d = c.start();
    d.nodes.push({ ...structuredClone(d.nodes[2]), id: 'wall', kind: 'waf', name: 'Firewall', cfg: { strict: 'high', latency: 2, https: true } });
    d.edges = [{ id: 'a', from: 'users', to: 'wall' }, { id: 'b', from: 'wall', to: 'lb' }, ...d.edges.filter((e) => e.from !== 'users')];
    expect(play(c, d).security.leaks).toBeGreaterThan(600);
  });
});

describe('the ransom note', () => {
  it('needs a locked copy and a closed door', () => {
    for (const seed of [1, 2, 3]) expect(attempt('ransom-note', () => {}, seed).missed).toEqual([]);
    const open = attempt('ransom-note', set('db', { private: false }));
    expect(open.missed).toEqual(['success', 'lost']);
    expect(open.told).toContain('come back through the same door');
    const loose = attempt('ransom-note', set('backup', { locked: false }));
    expect(loose.missed).toEqual(['success', 'lost']);
    expect(loose.told).toContain('They looked for your backups first');
    const none = attempt('ransom-note', (d) => { d.nodes = d.nodes.filter((n) => n.kind !== 'backup'); d.edges = d.edges.filter((e) => e.from !== 'safe'); });
    expect(none.missed).toEqual(['success', 'lost']);
    expect(none.told).toContain('Add a backup');
  });
  it('has a price for more copies, and for fewer', () => {
    expect(attempt('ransom-note', set('backup', { every: 2 })).missed).toEqual(['cost']);
    expect(attempt('ransom-note', set('backup', { every: 20 })).missed).toEqual(['lost']);
  });
});
