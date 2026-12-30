import { CHALLENGES, STAGES, type Challenge, type Stage, type TaleId } from './challenges';
import { FILM_STAGES, FILMS } from './films';
import { FRIEND_STAGES, FRIENDS } from './friends';
import { LETTER_STAGES, LETTERS } from './letters';
import { RIDE_STAGES, RIDES } from './rides';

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
      { now: 'Your market stall is now a small shop.', text: 'You began with one basket and one page. Now you have a real shop. It still works when many people come at once.' },
      { now: 'Your small shop is now a busy office.', text: 'Your shop has its own name. Its pages open fast, and it is hard for thieves to get in. Now you need a team and a bigger place.' },
      { now: 'Your busy office is now a city tower.', text: 'You solved a slow bank, a power cut and a broken new version. Many companies need years to learn this.' },
      { now: 'Your city tower is now a headquarters.', text: 'Your data is safe, attackers get nothing, and four teams know about every order.' },
      { now: 'Your headquarters is now a smart company.', text: 'The whole country ordered on the same day, and your system still worked. A flood did not stop you.' },
      { now: 'Your smart company is now part of an open network.', text: 'Your assistant answers millions of questions, knows your real prices, and keeps your secrets. When the AI company stopped, your assistant still worked.' },
      { now: 'You finished the whole story.', text: 'You started with one basket of pineapples. Now shops in many countries work with you, and they do not need to trust you. You know the reason for every part. That is system design.' },
    ],
  },
  netkon: {
    id: 'netkon', title: 'The film company', about: 'From films by post to 65 million people at the same moment. The company is invented, but its problems really happened at Netflix.', shop: 'NetKon', stages: FILM_STAGES, chapters: FILMS,
    finished: 'From a room full of discs to a button that knows what you like. Solve a chapter again with a smaller bill to raise your profit.',
    note: 'NetKon is an invented company. Its name is "net" and "kon", the Khmer word for film. The films on its website are real, and old enough to be free for everybody. This game is not connected to Netflix.',
    moves: [
      { now: 'You leave the post room.', text: 'You know who has every disc, and people can watch online. You also have a backup of your data. Now you move to the cloud, to computers that you rent.' },
      { now: 'Your films live in the cloud.', text: 'A monkey turned off your servers, the stars were slow, and a whole region stopped at Christmas. But people could still watch.' },
      { now: 'You are on every screen.', text: 'Each viewer has their own page, broken televisions cannot stop you, and new films are ready in every size. Now the whole world wants to watch.' },
      { now: 'You finished the film story.', text: 'You began with 925 discs in one room. Now the whole world can watch the same fight. You know the reason for every part, and which problem it solved.' },
    ],
  },
  friendbook: {
    id: 'friendbook', title: 'The website for friends', about: 'From one computer in a student room to nearly three thousand million people. The company is invented, but its problems really happened at Facebook.', shop: 'FriendBook', stages: FRIEND_STAGES, chapters: FRIENDS,
    finished: 'From one computer in a student room to half of the world. Solve a chapter again with a smaller bill to raise your profit.',
    note: 'FriendBook is an invented website, and it only exists in this game. The people on it are drawings, and nobody can join it. This game is not connected to Facebook or Meta.',
    moves: [
      { now: 'You leave the student room.', text: 'Your data is split, popular profiles open at once, and photos come from every city. Now you need a real house, because everybody wants to join.' },
      { now: 'Your house is now too small.', text: 'People read the news of all their friends on one page. They chat, and they look at billions of photos. Now a small mistake can stop everything.' },
      { now: 'You are as big as a city.', text: 'You stopped a storm that your own servers made. A star can write to millions, and people on the other side of the world do not wait. Now everybody trusts you.' },
      { now: 'You finished the story of FriendBook.', text: 'You began with one small computer. Now half of the world finds its friends with you. You know the reason for every part, and which problem it solved.' },
    ],
  },
  dopme: {
    id: 'dopme', title: 'The motorbike taxi app', about: 'From one uncle with a motorbike to rides in hundreds of cities. The company is invented, but its problems really happened at Uber and Grab.', shop: 'DopMe', stages: RIDE_STAGES, chapters: RIDES,
    finished: 'From one motorbike under a tree to the whole world. Solve a chapter again with a smaller bill to raise your profit.',
    note: 'DopMe is an invented app, and it only exists in this game. "Dop" is the Khmer word for a ride on the back of a motorbike. This game is not connected to Uber or Grab.',
    moves: [
      { now: 'You leave the market.', text: 'You know who drives whom, the motorbikes move on the map, and nobody gets the same driver twice. Now the whole city wants to ride.' },
      { now: 'The whole city rides with you.', text: 'The rain cannot stop you, nobody pays twice, and a slow bank is no problem any more. Now other cities are calling.' },
      { now: 'You are in hundreds of cities.', text: 'You split millions of rides, a dark building did not stop you, and New Year\'s Eve was boring. Now the biggest cities of the world want you too.' },
      { now: 'You finished the story of DopMe.', text: 'You began with one uncle and one button. Now people in many countries come home with you. You know the reason for every part, and which problem it solved.' },
    ],
  },
  letterbox: {
    id: 'letterbox', title: 'The app for messages', about: 'From one letter to your grandmother to three billion people. The company is invented, but its problems really happened at WhatsApp and Telegram.', shop: 'LetterBox', stages: LETTER_STAGES, chapters: LETTERS,
    finished: 'From one grandmother to all grandmothers of the world. Solve a chapter again with a smaller bill to raise your profit.',
    note: 'LetterBox is an invented app, and it only exists in this game. No letter leaves this page. This game is not connected to WhatsApp, Meta or Telegram.',
    moves: [
      { now: 'Your grandmother is online.', text: 'Letters wait for phones that are off, the other phone rings, and people find their friends. Now all your friends want to write.' },
      { now: 'All your friends write to you.', text: 'Every phone has an open line, no letter gets lost in a lift, and the answer never comes before the question. Now other countries begin to write.' },
      { now: 'You are in many countries.', text: 'Sixty uncles, a million silent lines, smoke in the waiting room, and a cable that somebody pulled. You are still there. Now the whole world writes.' },
      { now: 'You finished the story of LetterBox.', text: 'You began with one letter: "Eat more." Now three billion people write to each other, and nobody else can read it, not even you. You know the reason for every part, and which problem it solved.' },
    ],
  },
};

export const taleOf = (c: Challenge): Tale => TALES[c.tale];
/** Every chapter of every story. */
export const ALL = Object.values(TALES).flatMap((t) => t.chapters);
export const findChapter = (id: unknown): Challenge | undefined => ALL.find((c) => c.id === id);
/** The number of the picture for a stage. */
export const buildingOf = (tale: Tale, stage: number): number => tale.stages[stage].building ?? stage;
