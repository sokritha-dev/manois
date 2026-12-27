import { CHALLENGES, STAGES, type Challenge, type Stage, type TaleId } from './challenges';
import { FILM_STAGES, FILMS } from './films';

/** Everything that belongs to one story of the game. */
export interface Tale {
  id: TaleId;
  title: string;
  about: string;
  /** What the company is called, until the player chooses another name. */
  shop: string;
  stages: Stage[];
  chapters: Challenge[];
  /** What people say when the company moves up. One for each stage that is finished. */
  moves: { now: string; text: string }[];
  finished: string;
  /** Shown wherever a real company is named. */
  note?: string;
}

export const TALES: Record<TaleId, Tale> = {
  pinego: {
    id: 'pinego', title: 'The pineapple stall', about: 'From one basket of pineapples to the whole country.', shop: 'PineGo', stages: STAGES, chapters: CHALLENGES,
    finished: 'From one basket of pineapples to the whole country. Solve a chapter again with a smaller bill to raise your profit.',
    moves: [
      { now: 'Your market stall is now a small shop.', text: 'You began with one basket and one page. Now you have a real shop, and it stays open even when a food blogger sends everyone at once.' },
      { now: 'Your small shop is now a busy office.', text: 'Your shop has its own name, its pages open fast, and thieves cannot get in so easily. It is time for a team and a bigger place.' },
      { now: 'Your busy office is now a city tower.', text: 'You survived slow banks, a power cut and a broken release on a Friday. Most companies need years to learn that.' },
      { now: 'Your city tower is now a headquarters.', text: 'Your data is safe, attackers go home with nothing, and four teams hear about every order.' },
      { now: 'Your headquarters is now a smart company.', text: 'The whole country ordered on the same day, and your system stayed open. Even a flood could not stop you.' },
      { now: 'Your smart company is now part of an open network.', text: 'Your assistant answers millions of questions, knows your real prices, and keeps your secrets. When the AI company went offline, yours did not.' },
      { now: 'You finished the whole story.', text: 'You started with one basket of pineapples. Now shops in many countries work with you, and nobody has to trust you for it. You can say why every part is there. That is system design.' },
    ],
  },
  netkon: {
    id: 'netkon', title: 'The film company', about: 'From films by post to 65 million people at the same moment. The company is invented, but its problems really happened at Netflix.', shop: 'NetKon', stages: FILM_STAGES, chapters: FILMS,
    finished: 'From a room full of discs to a button that knows what you like. Solve a chapter again with a smaller bill to raise your profit.',
    note: 'NetKon is an invented company. Its name is "net" and "kon", the Khmer word for film. The films on its website are real, and old enough to be free for everybody. This game is not connected to Netflix.',
    moves: [
      { now: 'You leave the post room.', text: 'You know who has every disc, people can press play, and three dark days cannot happen to you again. Now you move to rented computers in the cloud.' },
      { now: 'Your films live in the cloud.', text: 'A monkey pulled your plugs, the stars were slow, and a whole region went dark at Christmas. People kept watching.' },
      { now: 'You are on every screen.', text: 'Each viewer has a page of their own, a mad television could not stop you, and new films are ready in every size. Now the rest of the world wants to watch too.' },
      { now: 'You finished the film story.', text: 'You began with 925 discs in one room. Now the whole world watches the same fight, and asks you what to see tomorrow. You can say why every part is there, and which bad day it comes from.' },
    ],
  },
};

export const taleOf = (c: Challenge): Tale => TALES[c.tale];
/** Every chapter of every story. */
export const ALL = Object.values(TALES).flatMap((t) => t.chapters);
export const findChapter = (id: unknown): Challenge | undefined => ALL.find((c) => c.id === id);
/** The number of the picture for a stage. */
export const buildingOf = (tale: Tale, stage: number): number => tale.stages[stage].building ?? stage;
