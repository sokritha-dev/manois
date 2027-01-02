import type { TaleId } from '../content/challenges';
import { findChapter, TALES } from '../content/tales';
import type { Design } from '../engine/types';
import { cleanOwner, DEFAULT_OWNER, type Owner } from '../content/owner';
import { load, save } from './storage';

/** Everything that makes this company yours. */
export interface Progress {
  /** The story that it belongs to. */
  tale: TaleId;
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

export const DEFAULT_NAME = TALES.pinego.shop;
export const TALE_IDS = Object.keys(TALES) as TaleId[];
/** What the shop was called before. Whoever never chose a name gets the new one. */
const OLD_NAMES = ['mango & co', 'mango and co', 'mangogo', 'mango go', 'manois', 'pineapple'];
const known = (id: unknown): id is string => findChapter(id) !== undefined;

/** Chapters that were added later, each with the older one that follows it. */
const ADDED: [added: string, next: string][] = [['forgetful-server', 'bigger-server'], ['price-copier', 'cafe-wifi'], ['lunch-bell', 'day-and-night'], ['my-orders', 'opening-night'], ['one-big-program', 'my-orders'], ['slow-thinker', 'made-up-price'], ['card-gift', 'slow-pages']];

function clean(raw: Partial<Progress>, tale: TaleId): Progress {
  const known = (id: unknown): id is string => findChapter(id)?.tale === tale;
  const solved = Array.isArray(raw.solved) ? [...new Set(raw.solved.filter(known))] : [];
  // The first chapter was added later. Whoever is past it does not have to go back.
  if (solved.includes('open-the-shop') && !solved.includes('static-page')) solved.unshift('static-page');
  // Some long chapters became two short ones. Whoever is past them does not have to go back.
  for (const [added, next] of ADDED) if (solved.includes(next) && !solved.includes(added)) solved.splice(solved.indexOf(next), 0, added);
  const profits: Record<string, number> = {};
  for (const id of solved) {
    const value = (raw.profits as Record<string, unknown> | undefined)?.[id];
    const most = findChapter(id)!.income;
    if (typeof value === 'number' && Number.isFinite(value) && value <= most) profits[id] = value;
  }
  const guesses: Progress['guesses'] = {};
  for (const [id, g] of Object.entries(raw.guesses && typeof raw.guesses === 'object' ? raw.guesses : {})) if (known(id) && (typeof g === 'boolean' || g === null)) guesses[id] = g;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 24) : '';
  return { tale, name: !name || (tale === 'pinego' && OLD_NAMES.includes(name.toLowerCase())) ? TALES[tale].shop : name, owner: cleanOwner(raw.owner), solved, profits, guesses, chapter: known(raw.chapter) ? raw.chapter : null, unlocked: raw.unlocked === true };
}

/** The first story keeps the names that it had when it was the only one. The person who plays is the same in every story. */
const place = (tale: TaleId, key: string) => (tale === 'pinego' || key === 'owner' || key === 'tale' ? key : `${tale}:${key}`);
const lastTale = (): TaleId => {
  const id = load<TaleId>('tale', 'pinego');
  return TALE_IDS.includes(id) ? id : 'pinego';
};

export function loadProgress(tale: TaleId = lastTale()): Progress {
  const get = <T>(key: string, fallback: T) => load(place(tale, key), fallback);
  return clean({
    name: get('name', TALES[tale].shop), owner: get('owner', DEFAULT_OWNER), solved: get('solved', []), profits: get('profits', {}), guesses: get('guesses', {}),
    chapter: get('chapter', null), unlocked: get('unlocked', false),
  }, tale);
}

export function saveProgress(p: Partial<Progress>, tale: TaleId = p.tale ?? 'pinego'): void {
  for (const [key, value] of Object.entries(p)) save(place(tale, key), value);
}

/** The work in a chapter. The number went up when every chapter began to go on with the design of the one before. */
const NEWER: Record<string, number> = { 'moving-day': 6, 'machine-dies': 7, 'opening-night': 7, 'mango-expert': 8, 'open-the-shop': 8, 'guessed-passwords': 8, 'slow-checkout': 8, 'too-many-writes': 8, 'back-door': 8, 'second-city': 8, 'club-card': 8, 'slow-pages': 8 };
export const draftKey = (id: string) => `chapter:${id}:${NEWER[id] ?? 3}`;
/** The design that solved a chapter. The next chapter goes on with it. */
export const builtKey = (id: string) => `built:${id}`;
/** Which of the player's designs the work in a chapter began with. */
export const baseKey = (id: string) => `base:${id}`;

const START = 'MANOIS2.';
/** Older save codes still work, but the unfinished designs in them no longer fit the story. */
const OLD_STARTS = ['MANOIS1.', 'MANGO1.'];

/** Packs every story, and the work in every chapter, into one line of text. The first story stands where it always did. */
export function toSaveCode(p: Progress): string {
  const chapters = TALE_IDS.flatMap((t) => TALES[t].chapters);
  const all = (key: (id: string) => string) => Object.fromEntries(chapters.map((c) => [c.id, load<Design | null>(key(c.id), null)]).filter(([, d]) => d));
  const of = (tale: TaleId) => (tale === p.tale ? p : loadProgress(tale));
  const others = Object.fromEntries(TALE_IDS.filter((t) => t !== 'pinego').map(of).filter((x) => x.solved.length || x.chapter).map((x) => [x.tale, x]));
  const bytes = new TextEncoder().encode(JSON.stringify({ ...of('pinego'), tale: p.tale, others, drafts: all(draftKey), built: all(builtKey) }));
  let text = '';
  for (const b of bytes) text += String.fromCharCode(b);
  return START + btoa(text);
}

export interface Saved { progress: Progress; stories: Progress[]; drafts: Record<string, unknown>; built: Record<string, unknown> }

/** Reads a save code. Anything that does not belong in one is dropped. `progress` is the story that was open. */
export function fromSaveCode(code: string): Saved {
  const text = code.trim();
  const start = [START, ...OLD_STARTS].find((s) => text.startsWith(s));
  if (!start) throw new Error(`This is not a save code. It starts with ${START}`);
  try {
    const bytes = Uint8Array.from(atob(text.slice(start.length)), (c) => c.charCodeAt(0));
    const raw = JSON.parse(new TextDecoder().decode(bytes));
    const only = (designs: unknown) => Object.fromEntries(Object.entries(start === START ? designs ?? {} : {}).filter(([id]) => known(id)));
    // A code from the time before a story was written says nothing about it, so that story stays as it is.
    const stories = TALE_IDS.filter((t) => t === 'pinego' || raw.others?.[t]).map((t) => clean(t === 'pinego' ? raw : { owner: raw.owner, ...raw.others?.[t] }, t));
    return { progress: stories.find((x) => x.tale === raw.tale) ?? stories[0], stories, drafts: only(raw.drafts), built: only(raw.built) };
  } catch {
    throw new Error('This save code is damaged. Copy the whole line again.');
  }
}
