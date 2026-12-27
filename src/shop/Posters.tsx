import gertie from '../assets/posters/gertie.webp';
import lostWorld from '../assets/posters/lost-world.webp';
import moon from '../assets/posters/moon.webp';
import phantom from '../assets/posters/phantom.webp';
import pirate from '../assets/posters/pirate.webp';
import thief from '../assets/posters/thief.webp';

export interface Film { id: string; title: string; /** The title on the poster, when it is in another language. */ original?: string; /** Says what the poster shows, so that picture and words belong together. */ about: string; year: number; stars: number; seen: number; picture?: string; /** The colour of the paper around the poster. */ paper: string }

/** Real films, with their real posters. All of them are so old that everybody may use them. The README says where each one comes from. */
export const FILM_LIST: Film[] = [
  { id: 'lost-world', title: 'The Lost World', about: 'A giant dinosaur walks into the city, and everybody runs.', year: 1925, stars: 5, seen: 62, picture: lostWorld, paper: '#0b1d4d' },
  { id: 'gertie', title: 'Gertie the Dinosaur', about: 'A huge, friendly dinosaur lifts a car full of people. She just wants to play.', year: 1914, stars: 4, seen: 18, picture: gertie, paper: '#24366b' },
  { id: 'thief', title: 'The Thief of Bagdad', about: 'A thief flies over Bagdad on a white horse with wings.', year: 1924, stars: 5, seen: 80, picture: thief, paper: '#1c3a47' },
  { id: 'moon', title: 'A Trip to the Moon', original: 'Le Voyage dans la Lune', about: 'A rocket lands in the eye of the moon. The moon is not happy.', year: 1902, stars: 5, seen: 35, picture: moon, paper: '#f4f4f2' },
  { id: 'pirate', title: 'The Black Pirate', about: 'A pirate, a princess, and a chest full of pearls.', year: 1926, stars: 4, seen: 0, picture: pirate, paper: '#17151a' },
  { id: 'phantom', title: 'The Phantom of the Opera', about: 'Under the opera house is dark water, and somebody in a red cape.', year: 1925, stars: 4, seen: 0, picture: phantom, paper: '#14142a' },
];
export const filmOf = (id: string): Film => FILM_LIST.find((f) => f.id === id)!;

/** A live show has no old poster, so this one is ours: two gloves in the lights of the ring. */
export const FIGHT: Film = { id: 'fight', title: 'The big fight', about: 'The old champion against the young star. Live, from the ring.', year: 2024, stars: 0, seen: 0, paper: '#2b1a16' };
const Glove = () => (
  <g stroke="none">
    <path d="M-17 16V-8C-17-24-5-32 8-28 20-24 23-12 19-2L15 16Z" fill="#d8432b" /><path d="M-17 6C-29 4-31-9-22-13-15-16-9-9-11-1L-13 9Z" fill="#b9361f" />
    <path d="M-4-22C4-25 12-22 14-15" fill="none" stroke="#ee6a52" strokeWidth="3" strokeLinecap="round" /><path d="M-18 16H16V31H-18Z" fill="#fbf4e4" /><path d="M-18 21H16" stroke="#d9c9a8" strokeWidth="2" />
  </g>
);
const Ring = () => (
  <svg className="poster" viewBox="0 0 120 170" role="img" aria-label="Poster: The big fight">
    <rect width="120" height="170" fill="#2b1a16" /><path d="M60 0 8 110H112Z" fill="#f3b02f" opacity="0.22" /><path d="M0 118H120M0 132H120M0 146H120" stroke="#fbf4e4" strokeWidth="3" /><path d="M10 108V170M110 108V170" stroke="#d8432b" strokeWidth="6" />
    <g transform="translate(34 84) rotate(38)"><Glove /></g><g transform="translate(86 84) scale(-1 1) rotate(38)"><Glove /></g>
    <text x="60" y="34" textAnchor="middle" fill="#f7d774" fontSize="17" fontWeight="800" stroke="none">LIVE</text>
  </svg>
);

export const Poster = ({ film }: { film: Film }) => !film.picture ? <Ring /> : <img className="poster" src={film.picture} alt={`Poster: ${film.title}`} loading="lazy" decoding="async" style={{ backgroundColor: film.paper }} />;

/** The sign of NetKon: the front of an old cinema, with a film running through it. */
export const Marquee = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 37V15H35V37Z" fill="#0e4a52" /><path d="M20 3 37 15H3Z" fill="#d8432b" /><path d="M3 15H37V21H3Z" fill="#f3b02f" />{[7, 13.500, 20, 26.500, 33].map((x) => <circle key={x} cx={x} cy="18" r="1.500" fill="#fff" />)}<path d="M15 25V34L24 29.500Z" fill="#fbf1d8" /></svg>
);
