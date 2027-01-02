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

/** Chapters that came after the counting began on 2026-12-31. They stand as 32a, 32b, so the others keep the address that is counted already. */
const LATER = ['one-big-program', 'my-orders'];

/** Such as /play/pinego/07-photos/solved. The number is for people who read the list. */
export const chapterPath = (c: Challenge, step: Step): string => {
  const until = taleOf(c).chapters.slice(0, taleOf(c).chapters.indexOf(c) + 1);
  const number = String(until.filter((x) => !LATER.includes(x.id)).length).padStart(2, '0');
  const letter = LATER.includes(c.id) ? 'abcdefgh'[until.length - 1 - until.findLastIndex((x) => !LATER.includes(x.id)) - 1] : '';
  return `/play/${c.tale}/${number}${letter}-${c.id}/${step}`;
};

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
