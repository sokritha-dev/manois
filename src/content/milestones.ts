import type { Kind } from '../engine/types';
import { CHALLENGES, STAGES } from './challenges';

/** What people say when the business moves up. One for each stage that is finished. */
const WORDS: { now: string; text: string }[] = [
  { now: 'Your market stall is now a small shop.', text: 'You began with one basket and one page. Now you have a real shop, and it stays open even when a food blogger sends everyone at once.' },
  { now: 'Your small shop is now a busy office.', text: 'Your shop has its own name, its pages open fast, and thieves cannot get in so easily. It is time for a team and a bigger place.' },
  { now: 'Your busy office is now a city tower.', text: 'You survived slow banks, a power cut and a broken release on a Friday. Most companies need years to learn that.' },
  { now: 'Your city tower is now a headquarters.', text: 'Your data is safe, attackers go home with nothing, and four teams hear about every order.' },
  { now: 'Your headquarters is now a smart company.', text: 'The whole country ordered on the same day, and your system stayed open. Even a flood could not stop you.' },
  { now: 'Your smart company is now part of an open network.', text: 'Your assistant answers millions of questions, knows your real prices, and keeps your secrets. When the AI company went offline, yours did not.' },
  { now: 'You finished the whole story.', text: 'You started with one basket of pineapples. Now shops in many countries work with you, and nobody has to trust you for it. You can say why every part is there. That is system design.' },
];

export interface Milestone { stage: number; home: number; now: string; text: string; parts: Kind[]; last: number; id: string }

const lastOf = (stage: number) => CHALLENGES.findLastIndex((c) => c.stage === stage);
const kindsAt = (chapter: number) => new Set(chapter < 0 ? [] : CHALLENGES[chapter].solution().nodes.map((n) => n.kind));

export function milestoneOf(stage: number): Milestone {
  const last = lastOf(stage);
  const before = new Set(Array.from({ length: stage }, (_, i) => [...kindsAt(lastOf(i))]).flat());
  const parts = [...kindsAt(last)].filter((k) => !before.has(k) && !['users', 'attacker', 'external'].includes(k));
  return { stage, home: Math.min(STAGES.length - 1, stage + 1), ...WORDS[stage], parts, last, id: CHALLENGES[last].id };
}

/** The stage that this chapter completes, or null when it is not the last one of a stage. */
export const completes = (id: string): number | null => {
  const i = CHALLENGES.findIndex((c) => c.id === id);
  return i >= 0 && lastOf(CHALLENGES[i].stage) === i ? CHALLENGES[i].stage : null;
};
