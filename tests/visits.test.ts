import { describe, expect, it } from 'vitest';
import { ALL } from '../src/content/tales';
import { chapterPath } from '../src/visits';

describe('chapter signals', () => {
  it('have an address of their own for each chapter', () => {
    const paths = ALL.map((c) => chapterPath(c, 'solved'));
    expect(new Set(paths).size).toBe(ALL.length);
    expect(paths).toContain('/play/pinego/07-photos/solved');
    for (const p of paths) expect(p).toMatch(/^\/play\/[a-z]+\/\d\d-[a-z0-9-]+\/solved$/);
  });
});
