import { describe, expect, it } from 'vitest';
import { IDEAS, reminder } from '../src/content/again';
import { ALL, findChapter } from '../src/content/tales';
import { CATALOG } from '../src/engine/catalog';

const at = (id: string) => findChapter(id)!;
const titled = (title: string) => ALL.find((c) => c.title === title)!;

describe('the reminder', () => {
  it('knows real chapters, and each one only once', () => {
    const all = IDEAS.flat();
    expect(new Set(all).size).toBe(all.length);
    for (const id of all) expect(at(id), id).toBeDefined();
    for (const idea of IDEAS) expect(idea.length).toBeGreaterThan(1);
  });
  it('comes only when the player solved the idea before', () => {
    const list = titled('The list that never ends');
    expect(reminder(list, [])).toBeNull();
    expect(reminder(list, [list.id, 'photos'])).toBeNull();
    expect(reminder(list, [titled('A sensor in every farm').id])).toBe('You had a problem like this before, in the story of PineGo, chapter 26, "A sensor in every farm". What helped there?');
    expect(reminder(titled('The machine that wanted to help'), ALL.map((c) => c.id))).not.toBeNull();
    expect(reminder(titled('The free Wi-Fi'), ALL.map((c) => c.id))).toBeNull();
  });
  it('takes the same story first, and never a later chapter of it', () => {
    const all = ALL.map((c) => c.id);
    expect(reminder(titled('The one-dollar sale'), all)).toContain('before, in chapter 10, "The copycat"');
    expect(reminder(titled('The copycat'), all)).toContain('story of NetKon');
  });
  it('does not name a part that helps', () => {
    const all = ALL.map((c) => c.id);
    for (const c of ALL) {
      const text = reminder(c, all)?.toLowerCase();
      if (!text) continue;
      const has = new Set(c.start().nodes.map((n) => n.kind));
      for (const n of c.solution().nodes) if (!has.has(n.kind)) expect(text, c.title).not.toMatch(new RegExp(`\\b${CATALOG[n.kind].label.toLowerCase()}\\b`));
    }
  });
});
