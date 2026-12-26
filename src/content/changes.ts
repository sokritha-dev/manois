import { CATALOG } from '../engine/catalog';
import type { Design } from '../engine/types';
import { before, CHALLENGES, isFree, type Challenge } from './challenges';

const SIZES = ['copies', 'slots', 'replicas', 'limit', 'size'];

export interface Changes {
  /** Parts that the story brings today. They are the problem, never the answer. */
  added: string[];
  /** Machines that run in another size today. */
  sizes: string[];
  /** How many requests the customers send now and in the last chapter, when that is different. */
  crowd?: { now: number; was: number; why?: string };
  /** True when the story also touched something that the player should find alone. */
  hidden: boolean;
}

/** What the story changed overnight, compared with the design somebody finished the last chapter with. */
export function changesOf(c: Challenge, mine: Design | null): Changes {
  const old = before(c, mine);
  const [now, start, solved] = [c.start(mine), c.start(), c.solution()];
  const cfg = (d: Design, id: string) => d.nodes.find((n) => n.id === id)?.cfg;
  const out: Changes = { added: [], sizes: [], hidden: false };
  const [people, earlier] = [c, CHALLENGES[CHALLENGES.indexOf(c) - 1]].map((x) => Number(x?.facts.users?.rps ?? 0));
  if (people !== earlier) out.crowd = { now: people, was: earlier, why: c.calmer };
  for (const n of now.nodes) {
    const was = cfg(old, n.id);
    if (!was) {
      if (n.id !== 'users') out.added.push(n.name);
      continue;
    }
    if (['users', 'attacker', 'external'].includes(n.kind)) continue;
    for (const f of CATALOG[n.kind].fields) {
      if (was[f.key] === n.cfg[f.key] || !isFree(c, n.kind, f.key)) continue;
      const partOfAnswer = cfg(start, n.id)?.[f.key] !== cfg(solved, n.id)?.[f.key];
      if (partOfAnswer) out.hidden = true;
      else if (SIZES.includes(f.key)) out.sizes.push(`${n.name}: ${f.label.toLowerCase()} ${Number(n.cfg[f.key]).toLocaleString('en-US')} (it was ${Number(was[f.key]).toLocaleString('en-US')})`);
    }
  }
  return out;
}
