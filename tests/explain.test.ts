import { describe, expect, it } from 'vitest';
import { applyEvents, CHALLENGES, judge, startRun, withFacts, type Challenge } from '../src/content/challenges';
import { ALL, taleOf } from '../src/content/tales';
import { explain, needsOf, served } from '../src/content/explain';
import { checkDesign } from '../src/engine/diagnose';
import type { Design } from '../src/engine/types';

function test(challenge: Challenge, design: Design) {
  const sim = startRun(challenge, design);
  for (let s = 0; s < 60; s++) {
    applyEvents(challenge, design, sim, s, s + 1);
    sim.runUntil((s + 1) * 1000);
  }
  const missed = judge(challenge, sim.totals()).filter((r) => !r.passed).map((r) => r.key);
  return { sim, missed, reasons: explain(challenge, design, sim.history, sim.totals(), missed) };
}

const without = (d: Design, id: string): Design => ({ nodes: d.nodes.filter((n) => n.id !== id), edges: d.edges.filter((e) => e.from !== id && e.to !== id) });
const chapter = (id: string) => CHALLENGES.find((c) => c.id === id)!;

describe('the reason for a failure', () => {
  // Break every chapter in every way that one missing part can break it.
  it.each(ALL.map((c) => [c.title, c] as const))('%s: every missed goal has a reason, whatever is missing', (_, c) => {
    // The new parts, and some of the older ones. Over the chapters of a long story, every part gets its turn.
    const [had, turn] = [new Set(c.start().nodes.map((n) => n.id)), taleOf(c).chapters.indexOf(c) % 5];
    const solved = withFacts(c, c.solution());
    const broken = solved.nodes.filter((n) => n.kind !== 'users' && n.kind !== 'attacker').filter((n, i) => process.env.ALL || c.tale === 'netkon' || c.tale === 'friendbook' || !had.has(n.id) || i % 5 === turn).map((n) => ({ gone: n, design: withFacts(c, without(solved, n.id)) }));
    for (const { gone, design } of [{ gone: undefined, design: withFacts(c, c.start()) }, ...broken]) {
      const { missed, reasons } = test(c, design);
      for (const goal of missed) expect(reasons.some((f) => f.level === 'bad' && f.goals?.includes(goal)), `${c.id} without ${gone?.name}: ${goal}`).toBe(true);
      if (gone?.kind === 'db' && !c.memory && !design.nodes.some((n) => n.kind === 'db')) expect(reasons.slice(0, 2).some((f) => /ha(s|ve) no database$/.test(f.title)), c.id).toBe(true);
    }
  }, 400000);

  it('names the missing database, and says who was hurt', () => {
    const c = chapter('bigger-server');
    const design = without(withFacts(c, c.solution()), 'db');
    expect(checkDesign(design, needsOf(c)).map((f) => f.title)).toEqual(['App server has no database']);
    const { sim, reasons } = test(c, design);
    expect(reasons[0].title).toBe('App server has no database');
    expect(reasons[0].harm).toContain('every price lookup and every order. Pages and photos still worked.');
    expect(served(sim.history).map((s) => s.failed === s.asked)).toEqual([false, true, true]);
  });

  it('tells a machine that was switched off from one that had too much to do', () => {
    expect(test(chapter('machine-dies'), withFacts(chapter('machine-dies'), chapter('machine-dies').start())).reasons[0].why).toContain('switched off after 20 seconds');
    expect(test(chapter('moving-day'), withFacts(chapter('moving-day'), chapter('moving-day').start())).reasons[0].why).toContain('They know only your new name now');
    const line = test(chapter('growing-line'), withFacts(chapter('growing-line'), chapter('growing-line').start())).reasons[0];
    expect(line.title).toBe('App server gets more than it can handle');
    expect(line.why).toContain('at most 250');
  });

  it('follows the waiting to the part that causes it', () => {
    const c = chapter('same-page');
    expect(test(c, withFacts(c, c.start())).reasons[0].title).toBe('Database is the bottleneck');
  });

  it('blames what holds the slots, not simply the slowest service', () => {
    const c = chapter('back-door');
    const first = test(c, withFacts(c, c.start())).reasons[0];
    expect(first.title).toBe('App server gets more than it can handle');
    expect(first.why).toContain('of them are attacks');
    expect(first.tries[0]).toContain('private subnet');
    expect(test(chapter('friend-in-trouble'), withFacts(chapter('friend-in-trouble'), chapter('friend-in-trouble').start())).reasons[0].title).toBe('App server is stuck waiting for Map service');
  });

  it('notices servers that send pages a cheap host could send', () => {
    const c = chapter('growing-line');
    const design = without(withFacts(c, c.solution()), 'host');
    design.nodes.find((n) => n.id === 'app')!.cfg.copies = 6;
    const { missed, reasons } = test(c, design);
    expect(missed).toEqual(['cost']);
    expect(reasons[0].why).toContain('40% of the requests are only pages');
  });

  it('counts every failed request exactly once', () => {
    for (const c of CHALLENGES.slice(0, 6)) {
      const { sim } = test(c, withFacts(c, c.start()));
      const rows = served(sim.history);
      expect(rows.reduce((a, r) => a + r.failed, 0)).toBe(sim.totals().failed);
      expect(rows.reduce((a, r) => a + r.asked - r.failed, 0)).toBe(sim.totals().ok);
    }
  });
});
