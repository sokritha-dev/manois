import { describe, expect, it } from 'vitest';
import { CHALLENGES } from '../src/content/challenges';
import { alsoIn, NOTEBOOK } from '../src/content/notebook';
import { ALL, findChapter } from '../src/content/tales';

describe('the notebook', () => {
  const ids = NOTEBOOK.flatMap((g) => Object.keys(g.notes));
  it('has one card for each chapter of the pineapple story', () => {
    expect([...ids].sort()).toEqual(CHALLENGES.map((c) => c.id).sort());
  });
  it('keeps every card short, and every name once', () => {
    const notes = NOTEBOOK.flatMap((g) => Object.values(g.notes));
    expect(new Set(notes.map((n) => n.name)).size).toBe(notes.length);
    for (const n of notes) for (const t of [n.see, n.why, n.helped]) expect(t.length, t).toBeLessThan(95);
  });
  it('tells where else the same idea helped, but only in solved chapters of other stories', () => {
    const shard = findChapter('too-many-writes')!;
    expect(alsoIn(shard, ['too-many-writes'])).toEqual([]);
    expect(alsoIn(shard, ALL.map((c) => c.id)).map((c) => c.tale)).toEqual(['netkon', 'friendbook', 'dopme']);
    expect(alsoIn(findChapter('same-page')!, ALL.map((c) => c.id)).every((c) => c.tale !== 'pinego')).toBe(true);
  });
});
