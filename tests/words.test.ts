import { expect, it } from 'vitest';
import { FIGHT_TALK, moodOf, SMALL_TALK, type Conversation } from '../src/landing/talk';
import { ATTACKS, DEFENCES, underAttack } from '../src/content/attacks';
import { newWords, pieces, wordsIn } from '../src/content/words';
import { Simulation } from '../src/engine/sim';
import { design } from './helpers';

it('explains each technical word once, and leaves the text as it was', () => {
  const text = 'The load balancer asks the server. Another Server waits for the load balancer.';
  expect(wordsIn(text).map((w) => w.term)).toEqual(['Load balancer', 'Server']);
  expect(pieces(text).map((p) => (typeof p === 'string' ? p : p.said)).join('')).toBe(text);
  expect(wordsIn('Observers are not servers-to-be.')).toEqual([]);
});

it('stops explaining a word after two chapters', () => {
  expect(newWords('A cache.', ['A cache.'])).toHaveLength(1);
  expect(newWords('A cache.', ['A cache.', 'Another cache.'])).toHaveLength(0);
});

it('lets the parts on the front page talk about what is really happening', () => {
  const mood = (rps: number) => {
    const sim = new Simulation(design({ 'h-users': ['users', { rps, readPct: 92 }], 'h-lb': ['lb'], 'h-app': ['server', { copies: 2 }], 'h-cache': ['cache', { size: 5000 }], 'h-db': ['db'] }, 'h-users>h-lb', 'h-lb>h-app', 'h-app>h-cache', 'h-app>h-db'));
    sim.runUntil(8000);
    return moodOf(sim.history.slice(-3));
  };
  expect(moodOf([])).toBe('quiet');
  expect(mood(100)).toBe('quiet');
  expect(mood(10000)).toMatch(/full|down/);
});

it('has real conversations: two voices, short lines, no joke twice', () => {
  const all: Conversation[] = [...Object.values(SMALL_TALK).flat(), ...Object.values(FIGHT_TALK).flatMap((t) => [...t.open, ...t.stopped])];
  for (const c of all) {
    expect(new Set(c.map(([who]) => who)).size).toBeGreaterThan(1);
    for (const [, text] of c) expect(text.length).toBeLessThan(50);
  }
  expect(new Set(all.map((c) => c.map(([, text]) => text).join())).size).toBe(all.length);
});

it('lets only parts speak that are there, and never gives the answer away', () => {
  for (const a of ATTACKS) {
    const { open, stopped } = FIGHT_TALK[a.id];
    const ids = (on: string[]) => underAttack(a, new Set(on) as never).nodes.map((n) => n.id);
    for (const [who, text] of open.flat()) {
      expect(ids([])).toContain(who);
      for (const d of DEFENCES) expect(text.toLowerCase()).not.toContain(d.name.toLowerCase());
      expect(text).not.toMatch(/phone|code|private|guard|firewall|lock/i);
    }
    for (const [who] of stopped.flat()) expect(ids([a.answer])).toContain(who);
  }
});
