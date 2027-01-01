import { inject, pageview } from '@vercel/analytics';
import type { Challenge, TaleId } from './content/challenges';
import { taleOf } from './content/tales';
import { load, save } from './state/storage';

/** Set by vite.config.ts. True only in a build on Vercel, so a copy on another host, the tests and the one-file version count nobody. */
declare const __COUNT_VISITS__: boolean;

let last = '';

/** The front page and the stories share one address, so each gets a name of its own here. Null: the front page. Nothing about what a player builds is sent. */
export function visit(tale: TaleId | null): void {
  if (!__COUNT_VISITS__) return;
  const path = tale ? `/play/${tale}` : '/';
  if (path === last) return;
  // Vercel may give the counter an address of its own while it builds.
  if (!last) inject({ disableAutoTrack: true }, import.meta.env.VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG as string | undefined);
  last = path;
  pageview({ path });
}

/** Tested a design for the first time, solved the chapter, or looked at our solution. */
export type Step = 'started' | 'solved' | 'solution';

/** Such as /play/pinego/07-photos/solved. The number is for people who read the list, and the name stays when chapters move. */
export const chapterPath = (c: Challenge, step: Step): string =>
  `/play/${c.tale}/${String(taleOf(c).chapters.indexOf(c) + 1).padStart(2, '0')}-${c.id}/${step}`;

/** Tells which chapters are too hard. Each step is told only once in a browser. Gives the address, or null when it was told before. */
export const signal = (c: Challenge, step: Step): string | null => once(chapterPath(c, step));
/** Somebody looked into the notebook. Tells if it is useful. */
export const openedNotebook = (): string | null => once('/notebook');

function once(path: string): string | null {
  const told = load<string[]>('told', []);
  if (told.includes(path)) return null;
  save('told', [...told, path]);
  if (__COUNT_VISITS__ && last) pageview({ path });
  return path;
}
