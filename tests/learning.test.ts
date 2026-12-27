import { describe, expect, it } from 'vitest';
import { CHALLENGES, judge, play } from '../src/content/challenges';
import { ALL } from '../src/content/tales';
import { differences, rivalsOf, solutionOf } from '../src/content/compare';
import { REAL_NAMES } from '../src/content/names';
import { KINDS } from '../src/engine/catalog';
import type { Finding } from '../src/engine/diagnose';
import { checkGuess } from '../src/state/store';

describe('the designs to compare with', () => {
  for (const c of ALL) {
    it(`${c.title}: they pass, with the numbers on the card`, () => {
      const rivals = rivalsOf(c);
      expect(rivals.length).toBeGreaterThan(0);
      const own = play(c, c.solution());
      for (const r of rivals) {
        const t = play(c, r.design);
        expect(judge(c, t).filter((g) => !g.passed)).toEqual([]);
        expect(Math.ceil(t.averageCost)).toBe(r.cost);
        expect(Math.round(t.p95)).toBe(r.p95);
      }
      expect(rivals[0].cost).toBeLessThanOrEqual(Math.ceil(own.averageCost));
      if (rivals[1]) expect(rivals[1].p95).toBeLessThan(rivals[0].p95);
    });
  }
  it('says what is different, and nothing when nothing is', () => {
    for (const c of ALL) for (const r of rivalsOf(c)) expect(differences(c, r.design, r.design)).toEqual([]);
    const c = CHALLENGES.find((x) => x.id === 'moving-day')!;
    const mine = solutionOf(c);
    const other = structuredClone(mine);
    const removed = other.nodes.pop()!;
    expect(differences(c, mine, other).join()).toMatch(/Works without|Has \d/);
    expect(removed).toBeDefined();
  });
});

describe('the guess', () => {
  const c = CHALLENGES.find((x) => x.id === 'growing-line')!;
  const design = c.start();
  const db = design.nodes.find((n) => n.kind === 'db')!;
  const app = design.nodes.find((n) => n.kind === 'server')!;
  const found: Finding[] = [{ level: 'bad', title: 'x', why: '', tries: [], nodeId: db.id, goals: ['success'] }, { level: 'bad', title: 'y', why: '', tries: [], nodeId: app.id }];
  it('is right for a part that made a goal fail', () => {
    expect(checkGuess({ id: db.id, name: db.name }, false, found, design).right).toBe(true);
    expect(checkGuess({ id: app.id, name: app.name }, false, found, design)).toEqual({ name: app.name, right: false, was: `It was ${db.name}.` });
    expect(checkGuess({ id: null, name: 'Nothing' }, false, found, design).right).toBe(false);
  });
  it('is right for "nothing" when the design passes', () => {
    expect(checkGuess({ id: null, name: 'Nothing' }, true, [], design).right).toBe(true);
    expect(checkGuess({ id: db.id, name: db.name }, true, [], design).right).toBe(false);
  });
});

it('every part has the names that people use at work', () => {
  for (const k of KINDS.filter((x) => x !== 'users' && x !== 'attacker')) expect(REAL_NAMES[k]?.products.length, k).toBeGreaterThan(1);
});
