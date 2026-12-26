import { CHALLENGES } from '../content/challenges';
import type { Design } from '../engine/types';
import { cleanOwner, DEFAULT_OWNER, type Owner } from '../content/owner';
import { load, save } from './storage';

/** Everything that makes this company yours. */
export interface Progress {
  name: string;
  /** What the founder looks like. */
  owner: Owner;
  solved: string[];
  profits: Record<string, number>;
  /** The first guess in each chapter: right, wrong, or null when it was skipped. */
  guesses: Record<string, boolean | null>;
  /** The chapter that is open now. */
  chapter: string | null;
  /** True once someone asked to open every chapter. */
  unlocked: boolean;
}

export const DEFAULT_NAME = 'PineGo';
/** What the shop was called before. Whoever never chose a name gets the new one. */
const OLD_NAMES = ['mango & co', 'mango and co', 'mangogo', 'mango go', 'manois', 'pineapple'];
const known = (id: unknown): id is string => CHALLENGES.some((c) => c.id === id);

function clean(raw: Partial<Progress>): Progress {
  const solved = Array.isArray(raw.solved) ? [...new Set(raw.solved.filter(known))] : [];
  // The first chapter was added later. Whoever is past it does not have to go back.
  if (solved.includes('open-the-shop') && !solved.includes('static-page')) solved.unshift('static-page');
  const profits: Record<string, number> = {};
  for (const id of solved) {
    const value = (raw.profits as Record<string, unknown> | undefined)?.[id];
    const most = CHALLENGES.find((c) => c.id === id)!.income;
    if (typeof value === 'number' && Number.isFinite(value) && value <= most) profits[id] = value;
  }
  const guesses: Progress['guesses'] = {};
  for (const [id, g] of Object.entries(raw.guesses && typeof raw.guesses === 'object' ? raw.guesses : {})) if (known(id) && (typeof g === 'boolean' || g === null)) guesses[id] = g;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 24) : '';
  return { name: !name || OLD_NAMES.includes(name.toLowerCase()) ? DEFAULT_NAME : name, owner: cleanOwner(raw.owner), solved, profits, guesses, chapter: known(raw.chapter) ? raw.chapter : null, unlocked: raw.unlocked === true };
}

export function loadProgress(): Progress {
  return clean({
    name: load('name', DEFAULT_NAME), owner: load('owner', DEFAULT_OWNER), solved: load('solved', []), profits: load('profits', {}), guesses: load('guesses', {}),
    chapter: load('chapter', null), unlocked: load('unlocked', false),
  });
}

export function saveProgress(p: Partial<Progress>): void {
  for (const [key, value] of Object.entries(p)) save(key, value);
}

/** The work in a chapter. The number went up when every chapter began to go on with the design of the one before. */
const NEWER: Record<string, number> = { 'moving-day': 6, 'machine-dies': 7, 'opening-night': 7, 'mango-expert': 7 };
export const draftKey = (id: string) => `chapter:${id}:${NEWER[id] ?? 3}`;
/** The design that solved a chapter. The next chapter goes on with it. */
export const builtKey = (id: string) => `built:${id}`;
/** Which of the player's designs the work in a chapter began with. */
export const baseKey = (id: string) => `base:${id}`;

const START = 'MANOIS2.';
/** Older save codes still work, but the unfinished designs in them no longer fit the story. */
const OLD_STARTS = ['MANOIS1.', 'MANGO1.'];

/** Packs the company, and the work in every chapter, into one line of text. */
export function toSaveCode(p: Progress): string {
  const all = (key: (id: string) => string) => Object.fromEntries(CHALLENGES.map((c) => [c.id, load<Design | null>(key(c.id), null)]).filter(([, d]) => d));
  const bytes = new TextEncoder().encode(JSON.stringify({ ...p, drafts: all(draftKey), built: all(builtKey) }));
  let text = '';
  for (const b of bytes) text += String.fromCharCode(b);
  return START + btoa(text);
}

/** Reads a save code. Anything that does not belong in one is dropped. */
export function fromSaveCode(code: string): { progress: Progress; drafts: Record<string, unknown>; built: Record<string, unknown> } {
  const text = code.trim();
  const start = [START, ...OLD_STARTS].find((s) => text.startsWith(s));
  if (!start) throw new Error(`This is not a save code. It starts with ${START}`);
  try {
    const bytes = Uint8Array.from(atob(text.slice(start.length)), (c) => c.charCodeAt(0));
    const raw = JSON.parse(new TextDecoder().decode(bytes));
    const only = (designs: unknown) => Object.fromEntries(Object.entries(start === START ? designs ?? {} : {}).filter(([id]) => known(id)));
    return { progress: clean(raw), drafts: only(raw.drafts), built: only(raw.built) };
  } catch {
    throw new Error('This save code is damaged. Copy the whole line again.');
  }
}
