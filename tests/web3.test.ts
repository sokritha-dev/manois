import { describe, expect, it } from 'vitest';
import { CHALLENGES, judge, play } from '../src/content/challenges';
import { explain } from '../src/content/explain';
import { Company, recognise } from '../src/content/growth';
import { startRun } from '../src/content/challenges';
import { Simulation } from '../src/engine/sim';
import type { Config } from '../src/engine/types';
import { design } from './helpers';

const chapter = (id: string) => CHALLENGES.find((c) => c.id === id)!;
const missed = (id: string, change: (c: Company) => void) => {
  const c = chapter(id);
  const mine = new Company(c.start());
  change(mine);
  return judge(c, play(c, mine.design)).filter((g) => !g.passed).map((g) => g.key);
};
/** Everybody only sends cards, straight to the blockchain. */
const send = (rps: number, chain: Config, seconds = 60) => {
  const sim = new Simulation(design({ u: ['users', { rps, chainPct: 100, sendPct: 100, timeout: 30000 }], s: ['server', { slots: 200, copies: 1, depTimeout: 30000, twoStep: true }], w: ['wallet'], n: ['rpc', { limit: 2000 }], c: ['chain', chain] }, 'u>s', 'w>s', 's>n', 'n>c'));
  sim.runUntil(seconds * 1000);
  return sim;
};

describe('the blockchain', () => {
  it('writes a page every 12 seconds, or every 2 on a layer 2', () => {
    const [main, fast] = [send(5, { network: 'main' }), send(5, { network: 'layer2' })];
    expect(main.totals().p95).toBeGreaterThan(10000);
    expect(main.totals().p95).toBeLessThan(14000);
    expect(fast.totals().p95).toBeLessThan(2600);
  });
  it('takes a fee for every change, and not for look-ups', () => {
    const cost = send(5, { network: 'main' }).totals().averageCost;
    // 5 a second, 30 hours of 3,600 seconds, 30 cents each.
    expect(cost).toBeGreaterThan(5 * 108000 * 0.3 * 0.85);
    expect(cost).toBeLessThan(5 * 108000 * 0.3 * 1.15 + 5000);
  });
  it('never writes more than fits', () => {
    const sim = send(40, { network: 'main' });
    expect(sim.totals().ok).toBeLessThanOrEqual(15 * 60 + 15);
  });
});

describe('the web3 chapters', () => {
  it('need a way to the blockchain and a signature', () => {
    expect(missed('club-card', () => {})).toEqual(['success']);
    expect(missed('club-card', (c) => c.add('rpc', 'n').link('app>n', 'n>chain'))).toEqual([]);
    expect(missed('card-gift', (c) => c.add('wallet', 'w').link('w>app'))).toEqual([]);
    const c = chapter('card-gift');
    const mine = c.start();
    const sim = startRun(c, mine);
    sim.runUntil(60000);
    expect(explain(c, mine, sim.history, sim.totals(), ['success'])[0].title).toBe('Nobody can sign for a card on App server');
  });
  it('are not solved with more machines', () => {
    expect(missed('slow-pages', (c) => c.set('app', { copies: 12 }))).toEqual(['success']);
    expect(missed('network-fees', (c) => c.set('mint', { copies: 8 }))).toContain('cost');
    expect(missed('card-search', (c) => c.set('node', { limit: 500 }))).toEqual(['cost']);
  });
  it('need both locks on the vault', () => {
    expect(missed('open-vault', (c) => c.add('multisig', 'x').link('x>chain'))).toEqual(['stolen']);
    expect(missed('open-vault', (c) => c.set('chain', { audited: true }))).toEqual(['stolen']);
  });
  it('keep orders out of the queue for cards, and know both queues again', () => {
    const d = new Company(chapter('slow-pages').solution()).add('queue', 'cards').link('app>cards', 'cards>mint').cut('app>mint').design;
    for (const [old, now] of [['cards', 'q-1'], ['mint', 'w-1']]) {
      d.nodes.find((n) => n.id === old)!.id = now;
      for (const e of d.edges) { if (e.from === old) e.from = now; if (e.to === old) e.to = now; }
    }
    const known = recognise(d, ['users', 'app', 'db'])!;
    expect(known.nodes.some((n) => n.id === 'mint') && known.nodes.some((n) => n.id === 'cards') && known.nodes.some((n) => n.id === 'pay')).toBe(true);
  });
});
