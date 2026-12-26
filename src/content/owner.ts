import { isCountry, type Country } from './countries';

/** The look of the owner. Every choice is a position in one of these lists, so a look is a few small numbers. */
export const LOOKS = {
  gender: ['Man', 'Woman'],
  face: ['Friendly', 'Laughing', 'Wink', 'Peaceful', 'Focused', 'Freckles', 'Up all night', 'Surprised'],
  skin: ['#fbdcc4', '#f1c39b', '#dea271', '#bd7d4e', '#8f5a38', '#5f3b28'],
  hair: ['Short', 'Swept', 'Bob', 'Long', 'Bun', 'Curly', 'Headscarf', 'Shaved'],
  hairColour: ['#26202a', '#5b3626', '#a8482b', '#e2ad4b', '#b9bcc4', '#1d8f8a'],
  clothes: ['Apron', 'T-shirt', 'Krama', 'Hoodie', 'Shirt and tie', 'Suit', 'Dungarees', 'Blouse', 'Team shirt'],
  clothesColour: ['#2b8a4b', '#e5533d', '#2f6fde', '#7b5fd9', '#ec86ae', '#34343e'],
  extra: ['Nothing', 'Glasses', 'Sunglasses', 'Straw hat', 'Moustache', 'Beard', 'Earrings', 'Headset'],
  extraColour: ['#2a2a32', '#f4b81f', '#e5533d', '#2f6fde', '#2b8a4b', '#ffffff'],
} as const;

export type Trait = keyof typeof LOOKS;
/** The country is chosen on its own. It never changes the face, the skin or the hair. */
export type Owner = Record<Trait, number> & { country: Country };
export const TRAITS = Object.keys(LOOKS) as Trait[];
export const DEFAULT_OWNER: Owner = { gender: 0, face: 0, skin: 2, hair: 1, hairColour: 0, clothes: 0, clothesColour: 0, extra: 0, extraColour: 0, country: 'KH' };

/** Keeps what belongs in a look, and fills in the rest. */
export function cleanOwner(raw: unknown): Owner {
  const given = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const owner = { ...DEFAULT_OWNER };
  for (const t of TRAITS) if (Number.isInteger(given[t]) && LOOKS[t][given[t] as number] !== undefined) owner[t] = given[t] as number;
  if (given.country === '' || isCountry(given.country)) owner.country = given.country;
  // Earrings were always gold before extras had a colour.
  if (given.extraColour === undefined && LOOKS.extra[owner.extra] === 'Earrings') owner.extraColour = 1;
  return owner;
}

/** What "Surprise me" leaves out for each gender. By hand, everything can still be picked. */
const NOT_FOR: Record<(typeof LOOKS.gender)[number], string[]> = {
  Man: ['Bob', 'Long', 'Bun', 'Headscarf', 'Blouse', 'Earrings'],
  Woman: ['Short', 'Swept', 'Shaved', 'Shirt and tie', 'Moustache', 'Beard'],
};

/** A new look that fits the gender, with other hair than before. The gender stays. */
export function surprise(before: Owner, random: () => number = Math.random): Owner {
  const owner = { ...before };
  const left = NOT_FOR[LOOKS.gender[before.gender]];
  for (const t of TRAITS) {
    if (t === 'gender') continue;
    const fits = LOOKS[t].map((_, i) => i).filter((i) => !left.includes(LOOKS[t][i]) && !(t === 'hair' && i === before.hair));
    owner[t] = fits[Math.floor(random() * fits.length)];
  }
  return owner;
}
