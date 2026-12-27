import type { TaleId } from '../content/challenges';
import { TALES } from '../content/tales';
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
export function nextChapter(solved: string[], tale: TaleId = 'pinego'): number {
  const { chapters } = TALES[tale];
  let last = -1;
  chapters.forEach((c, i) => { if (solved.includes(c.id)) last = i; });
  return last + 1 < chapters.length ? last + 1 : chapters.findIndex((c) => !solved.includes(c.id));
}

/** The company is as big as the furthest chapter you have solved. */
export function companyFrom({ solved, profits, tale = 'pinego' }: Pick<Progress, 'solved' | 'profits'> & { tale?: TaleId }): Company {
  const { chapters, stages } = TALES[tale];
  let last = -1;
  chapters.forEach((c, i) => { if (solved.includes(c.id)) last = i; });
  const chapter = chapters[last];
  const next = nextChapter(solved, tale);
  const stageDone = chapter && chapters[last + 1] && chapters[last + 1].stage > chapter.stage;
  return {
    stage: chapter ? Math.min(stages.length - 1, chapter.stage + (stageDone ? 1 : 0)) : 0,
    customers: chapter?.customers ?? 0,
    // Older saves have no profit, so fall back to spending the whole budget.
    profit: chapter ? profits[chapter.id] ?? chapter.income - chapter.goals.cost : 0,
    finished: next === -1,
    next: next === -1 ? chapters.length - 1 : next,
  };
}
