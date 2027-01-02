import { describe, expect, it } from 'vitest';
import { ALL } from '../src/content/tales';
import { chapterPath } from '../src/visits';

describe('chapter signals', () => {
  it('have an address of their own for each chapter', () => {
    const paths = ALL.map((c) => chapterPath(c, 'solved'));
    expect(new Set(paths).size).toBe(ALL.length);
    expect(paths).toContain('/play/pinego/07-photos/solved');
    // A new chapter does not move the addresses that are counted since 2026-12-31.
    for (const path of ['32-second-city', '32a-one-big-program', '32b-my-orders', '33-opening-night', '45-open-vault']) expect(paths).toContain(`/play/pinego/${path}/solved`);
    for (const p of paths) expect(p).toMatch(/^\/play\/[a-z]+\/\d\d[a-h]?-[a-z0-9-]+\/solved$/);
  });
});
