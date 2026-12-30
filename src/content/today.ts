import type { Kind } from '../engine/types';
import type { TaleId } from './challenges';
import { FACEBOOK } from './facebook';
import { NETFLIX } from './netflix';
import { UBER } from './uber';
import { WHATSAPP } from './whatsapp';

/** The real company behind a story: what it uses for each part, and how to begin a small one. */
export interface RealSite {
  company: string;
  at: Partial<Record<Kind, { name: string; text: string; yours: string }>>;
  jobs: { job: string; kinds: Kind[]; simpler: string }[];
  leftOut: [string, string][];
  buildIt: [string, string][];
  began: string;
  enough: string;
}

/** A new big site needs one more entry here. */
export const REAL_SITES: Partial<Record<TaleId, RealSite>> = { netkon: NETFLIX, friendbook: FACEBOOK, dopme: UBER, letterbox: WHATSAPP };
