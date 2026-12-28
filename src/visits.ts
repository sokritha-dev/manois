import { inject, pageview } from '@vercel/analytics';
import type { TaleId } from './content/challenges';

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
