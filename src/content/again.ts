import type { Challenge } from './challenges';
import { findChapter, taleOf } from './tales';

/** Chapters that the same idea solves. The note in docs/research/2027-01-01-repeated-ideas.md tells how the list was made. */
export const IDEAS: string[][] = [
  // Split the data over two databases
  ['too-many-writes', 'the-long-list', 'many-schools', 'every-trip'],
  // Load balancer and more copies
  ['growing-line', 'many-small', 'open-door', 'the-rain'],
  // Keep a line open (real-time server)
  ['live-driver', 'say-hello', 'are-you-there', 'anything-new'],
  // Your own AI server
  ['own-brain', 'what-tonight', 'what-first', 'how-long'],
  // A second building
  ['second-city', 'christmas-eve', 'far-away', 'lights-out'],
  // A queue for slow work
  ['lunch-bell', 'one-film-many-sizes', 'slow-friday', 'sixty-uncles'],
  // Save it in a database
  ['forgetful-server', 'film-by-post', 'lost-notebook', 'who-is-here'],
  // Cache
  ['same-page', 'first-ai-bill', 'same-front-page', 'same-profiles'],
  // CDN
  ['photos', 'press-play', 'first-photos'],
  // The first server
  ['open-the-shop', 'press-the-button', 'first-letter'],
  // Stop waiting (circuit breaker)
  ['friend-in-trouble', 'sick-star', 'the-repair'],
  // Limit at the gateway
  ['price-copier', 'flash-sale', 'mad-television'],
  // Find the full part, and make it bigger
  ['opening-night', 'the-big-fight', 'midnight'],
  // A bigger machine
  ['bigger-server', 'one-school'],
  // Spare copies
  ['machine-dies', 'the-monkey'],
  // File storage
  ['static-page', 'baby-photo'],
  // A worker for slow jobs
  ['slow-checkout', 'slow-pages'],
  // Monitoring
  ['in-the-dark', 'which-part'],
  // Careful releases
  ['friday-release', 'lost-name'],
  // Backup
  ['wrong-button', 'three-dark-days'],
  // Event stream
  ['three-teams', 'every-press'],
  // A server of its own for one job
  ['one-big-program', 'slow-thinker'],
  // Watch for strange behaviour
  ['ghost-rides', 'the-prince'],
];

/**
 * The first hint for somebody who solved a chapter with the same idea before, in any story. It asks them to remember,
 * and it never says what the idea is. Null when the idea is new for this player.
 */
export function reminder(challenge: Challenge, solved: string[]): string | null {
  const before = (IDEAS.find((i) => i.includes(challenge.id)) ?? []).filter((id) => id !== challenge.id && solved.includes(id)).map((id) => findChapter(id)!);
  const here = taleOf(challenge).chapters;
  // A chapter of the same story is easier to remember. Somebody who plays again is not sent to a later one.
  const last = before.filter((c) => c.tale === challenge.tale && here.indexOf(c) < here.indexOf(challenge)).pop() ?? before.find((c) => c.tale !== challenge.tale);
  if (!last) return null;
  const tale = taleOf(last);
  const where = last.tale === challenge.tale ? 'in' : `in the story of ${tale.shop},`;
  return `You had a problem like this before, ${where} chapter ${tale.chapters.indexOf(last) + 1}, "${last.title}". What helped there?`;
}
