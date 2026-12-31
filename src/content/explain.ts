import { diagnose, type Finding, type GoalKey, type Needs } from '../engine/diagnose';
import type { Design, RequestKind, Snapshot, Totals } from '../engine/types';
import { isFree, retell, type Challenge } from './challenges';

/** What the story asks of every design: a place for data, and sometimes a service from outside. */
export function needsOf(challenge: Challenge): Needs {
  return { ownModel: challenge.tale !== 'pinego' && challenge.solution().nodes.some((n) => n.kind === 'gpu'), letters: challenge.tale === 'letterbox' && !challenge.memory, database: !challenge.memory, memory: challenge.memory, teams: challenge.teams, lease: isFree(challenge, 'cache', 'oneAsks'), outside: challenge.needsExternal ? challenge.start().nodes.find((n) => n.kind === 'external')?.name ?? 'the outside service' : undefined };
}

/** Explains a chapter while it runs, or the whole test once it is over. */
export function explain(challenge: Challenge, design: Design, history: Snapshot[], totals: Totals, missed?: GoalKey[]): Finding[] {
  const found = diagnose(design, history, {
    whole: missed !== undefined, needs: needsOf(challenge), goals: challenge.goals, missed,
    reached: { p95: totals.p95, cost: Math.ceil(totals.averageCost), ok: totals.ok, wrong: totals.wrong, lost: totals.lost, unheard: totals.unheard, double: totals.double, twice: totals.twice, off: totals.off, dropped: totals.dropped, burned: totals.burned, mixed: totals.mixed },
  });
  const say = (text: string) => retell(challenge, text);
  return challenge.says ? found.map((f) => ({ ...f, title: say(f.title), why: say(f.why), harm: f.harm && say(f.harm), tries: f.tries.map(say) })) : found;
}

export interface Served { kind: RequestKind; label: string; asked: number; failed: number }

const LABELS: Record<RequestKind, string> = { static: 'Pages and photos', read: 'Price lookups', write: 'Orders', ask: 'Questions', watch: 'Map updates', card: 'Card look-ups', send: 'Cards sent', film: 'Films', feed: 'News pages', friends: 'Friend suggestions', near: 'Who is near?', place: 'Places of drivers' };

/** How each kind of request did during the whole test. */
export function served(history: Snapshot[]): Served[] {
  return (['static', 'read', 'write', 'ask', 'watch', 'card', 'send', 'film', 'feed', 'friends', 'near', 'place'] as const).map((kind) => {
    const failed = history.reduce((a, s) => a + s.failures.reduce((b, f) => b + (f.kind === kind ? f.count : 0), 0), 0);
    return { kind, label: LABELS[kind], failed, asked: failed + history.reduce((a, s) => a + s.answered[kind], 0) };
  }).filter((x) => x.asked > 0);
}
