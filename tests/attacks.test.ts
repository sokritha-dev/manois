import { describe, expect, it } from 'vitest';
import { ATTACKS, DEFENCES, underAttack, type DefenceId } from '../src/content/attacks';
import { CHALLENGES } from '../src/content/challenges';
import { Simulation } from '../src/engine/sim';

function outcome(id: string, on: DefenceId[]) {
  const sim = new Simulation(underAttack(ATTACKS.find((a) => a.id === id)!, new Set(on)));
  sim.runUntil(20000);
  const late = sim.history.slice(-10);
  const ok = late.reduce((a, s) => a + s.okRps, 0);
  return { stolen: sim.allSecurity.accounts + sim.allSecurity.leaks, served: ok / late.reduce((a, s) => a + s.okRps + s.failedRps, 0) };
}

describe('the attacks on the front page', () => {
  const all = DEFENCES.map((d) => d.id);
  for (const a of ATTACKS) {
    it(`${a.name}: only one defence really stops it`, () => {
      const stops = (on: DefenceId[]) => { const r = outcome(a.id, on); return a.loss ? r.stolen <= (a.id === 'trick' ? 1 : 0) : r.served > 0.9; };
      const open = outcome(a.id, []);
      if (a.loss) expect(open.stolen).toBeGreaterThan(5); else expect(open.served).toBeLessThan(0.6);
      expect(stops([a.answer])).toBe(true);
      expect(stops(all.filter((d) => d !== a.answer))).toBe(false);
      expect(stops(all)).toBe(true);
      expect(outcome(a.id, all).served).toBeGreaterThan(0.9);
      if (a.partly) expect(outcome(a.id, ['firewall']).stolen).toBeLessThan(open.stolen * 0.85);
      expect(CHALLENGES.some((c) => c.id === a.chapter)).toBe(true);
    });
  }
  it('gives every defence its own attack', () => expect(new Set(ATTACKS.map((a) => a.answer)).size).toBe(DEFENCES.length));
});
