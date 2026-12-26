import { CHALLENGES, STAGES } from '../content/challenges';
import type { Progress } from './progress';

export interface Company {
  stage: number;
  customers: number;
  /** Income minus servers, each month. */
  profit: number;
  finished: boolean;
  /** The first chapter that is not solved yet. */
  next: number;
}

/** The chapter after the furthest one that is solved. Chapters that were skipped, or added later, come at the end. */
export function nextChapter(solved: string[]): number {
  let last = -1;
  CHALLENGES.forEach((c, i) => { if (solved.includes(c.id)) last = i; });
  return last + 1 < CHALLENGES.length ? last + 1 : CHALLENGES.findIndex((c) => !solved.includes(c.id));
}

/** The company is as big as the furthest chapter you have solved. */
export function companyFrom({ solved, profits }: Pick<Progress, 'solved' | 'profits'>): Company {
  let last = -1;
  CHALLENGES.forEach((c, i) => { if (solved.includes(c.id)) last = i; });
  const chapter = CHALLENGES[last];
  const next = nextChapter(solved);
  const stageDone = chapter && CHALLENGES[last + 1] && CHALLENGES[last + 1].stage > chapter.stage;
  return {
    stage: chapter ? Math.min(STAGES.length - 1, chapter.stage + (stageDone ? 1 : 0)) : 0,
    customers: chapter?.customers ?? 0,
    // Older saves have no profit, so fall back to spending the whole budget.
    profit: chapter ? profits[chapter.id] ?? chapter.income - chapter.goals.cost : 0,
    finished: next === -1,
    next: next === -1 ? CHALLENGES.length - 1 : next,
  };
}
