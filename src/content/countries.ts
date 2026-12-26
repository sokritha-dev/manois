import * as FLAGS from 'country-flag-icons/string/3x2';
import cambodia from './cambodia.svg?raw';

/** Two letters for each country, as in ISO 3166. An empty text means: no flag. */
export type Country = string;
/** Most flags come from a library that keeps them simple. The flag of Cambodia is the full one, unchanged, from Wikimedia Commons (public domain). */
const DRAWN: Record<string, string> = { ...(FLAGS as unknown as Record<string, string>), KH: cambodia };
const names = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });

export const COUNTRIES: { code: Country; name: string }[] = Object.keys(DRAWN)
  .filter((code) => /^[A-Z]{2}$/.test(code) && names.of(code))
  .map((code) => ({ code, name: names.of(code)! }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));
const NAME_OF = new Map(COUNTRIES.map((c) => [c.code, c.name]));

export const isCountry = (code: unknown): code is Country => typeof code === 'string' && NAME_OF.has(code);
export const countryName = (code: Country): string => NAME_OF.get(code) ?? '';

const pictures = new Map<Country, string>();
/** The flag as a picture. */
export function flagOf(code: Country): string {
  if (!pictures.has(code)) pictures.set(code, `data:image/svg+xml,${encodeURIComponent(DRAWN[code])}`);
  return pictures.get(code)!;
}

/** Teams that are known for other colours than the ones that come first in their flag. */
const TEAM: Record<Country, [string, string]> = {
  AR: ['#75aadb', '#ffffff'], AU: ['#ffcd00', '#00843d'], BR: ['#ffdf00', '#009739'], DE: ['#ffffff', '#17171b'], GB: ['#ffffff', '#c8102e'], ID: ['#d7141a', '#ffffff'], IN: ['#1f6fd6', '#ff9933'],
  IT: ['#1b5fc1', '#ffffff'], JP: ['#1b2f8a', '#ffffff'], KH: ['#032ea1', '#e00025'], KR: ['#e4002b', '#1c3f94'], NL: ['#f36c21', '#ffffff'], NZ: ['#17171b', '#ffffff'], US: ['#ffffff', '#b22234'],
};
const light = (hex: string) => [1, 3, 5].reduce((a, i, k) => a + parseInt(hex.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][k], 0) > 165;

/** The colours of the national team shirt: the cloth, the edges, and the number on it. */
export function teamColours(code: Country): { cloth: string; edge: string; ink: string } {
  const found = [...(DRAWN[code] ?? '').matchAll(/fill="(#[0-9a-f]{3,6})"/gi)].map((m) => m[1].toLowerCase()).map((h) => (h.length === 4 ? `#${[...h.slice(1)].map((x) => x + x).join('')}` : h));
  const colours = [...new Set(found)];
  const bright = colours.filter((c) => c !== '#ffffff');
  const cloth = TEAM[code]?.[0] ?? bright[0] ?? '#2b8a4b';
  const edge = TEAM[code]?.[1] ?? bright[1] ?? '#ffffff';
  return { cloth, edge, ink: light(cloth) ? '#17171b' : '#ffffff' };
}

const HELLO: [string, string][] = [
  ['សួស្តី!', 'KH'], ['Xin chào!', 'VN'], ['สวัสดี!', 'TH'], ['ສະບາຍດີ!', 'LA'], ['မင်္ဂလာပါ!', 'MM'], ['Halo!', 'ID'], ['Hai!', 'MY BN'], ['Kumusta!', 'PH'],
  ['こんにちは!', 'JP'], ['안녕하세요!', 'KR KP'], ['你好!', 'CN TW'], ['你好!', 'HK MO'], ['नमस्ते!', 'IN NP'], ['হ্যালো!', 'BD'], ['ආයුබෝවන්!', 'LK'], ['السلام عليكم!', 'PK'], ['Сайн байна уу!', 'MN'],
  ['¡Hola!', 'ES MX AR CO CL PE VE EC GT CU BO DO HN PY SV NI CR PA UY PR GQ'], ['Olá!', 'PT BR AO MZ CV GW ST'], ['Bonjour !', 'FR BE LU MC SN CI ML BF NE TG BJ GA CG CD GN TD CF GP MQ RE GF PF NC'], ['Hallo!', 'DE LI NL SR'], ['Grüezi!', 'CH'], ['Servus!', 'AT'], ['Ciao!', 'IT SM VA'],
  ['Hej!', 'SE DK'], ['Hei!', 'NO FI'], ['Halló!', 'IS'], ['Cześć!', 'PL'], ['Ahoj!', 'CZ SK'], ['Szia!', 'HU'], ['Salut!', 'RO MD'], ['Здравей!', 'BG'], ['Привіт!', 'UA'], ['Привет!', 'RU'], ['Прывітанне!', 'BY'], ['Γεια σου!', 'GR CY'], ['Merhaba!', 'TR'],
  ['Zdravo!', 'RS BA ME'], ['Bok!', 'HR'], ['Živjo!', 'SI'], ['Здраво!', 'MK'], ['Përshëndetje!', 'AL XK'], ['Tere!', 'EE'], ['Sveiki!', 'LV'], ['Labas!', 'LT'], ['გამარჯობა!', 'GE'], ['Բարև!', 'AM'], ['Salam!', 'AZ TM'], ['Сәлем!', 'KZ'], ['Салам!', 'KG'], ['Salom!', 'UZ'], ['Салом!', 'TJ'],
  ['مرحبا!', 'SA AE QA KW BH OM YE JO LB SY IQ PS EG LY TN DZ MA SD MR'], ['سلام!', 'IR AF'], ['שלום!', 'IL'], ['Jambo!', 'KE TZ'], ['ሰላም!', 'ET ER'], ['Salaan!', 'SO DJ'], ['Muraho!', 'RW'], ['Salama!', 'MG'], ['Dia duit!', 'IE'], ['Kia ora!', 'NZ'], ['Bula!', 'FJ'], ['Talofa!', 'WS AS'], ['Mālō e lelei!', 'TO'], ['G’day!', 'AU'], ['Ħelow!', 'MT'],
];
const HELLO_IN = new Map(HELLO.flatMap(([word, codes]) => codes.split(' ').map((c) => [c, word] as const)));
/** Hello in a language of the country. Countries without an own word here say it in English. */
export const helloIn = (code: Country): string => HELLO_IN.get(code) ?? 'Hello!';
