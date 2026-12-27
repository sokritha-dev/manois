import type { Kind } from '../engine/types';
import { findChapter, taleOf, TALES, type Tale } from './tales';

export interface Milestone { stage: number; home: number; now: string; text: string; parts: Kind[]; last: number; id: string }

const lastOf = (tale: Tale, stage: number) => tale.chapters.findLastIndex((c) => c.stage === stage);
const kindsAt = (tale: Tale, chapter: number) => new Set(chapter < 0 ? [] : tale.chapters[chapter].solution().nodes.map((n) => n.kind));

/** The party after the last chapter of a stage. */
export function milestoneOf(stage: number, tale: Tale = TALES.pinego): Milestone {
  const last = lastOf(tale, stage);
  const before = new Set(Array.from({ length: stage }, (_, i) => [...kindsAt(tale, lastOf(tale, i))]).flat());
  const parts = [...kindsAt(tale, last)].filter((k) => !before.has(k) && !['users', 'attacker', 'external'].includes(k));
  return { stage, home: Math.min(tale.stages.length - 1, stage + 1), ...tale.moves[stage], parts, last, id: tale.chapters[last].id };
}

/** The stage that this chapter completes, or null when it is not the last one of a stage. */
export const completes = (id: string): number | null => {
  const c = findChapter(id);
  return c && taleOf(c).chapters[lastOf(taleOf(c), c.stage)] === c ? c.stage : null;
};
