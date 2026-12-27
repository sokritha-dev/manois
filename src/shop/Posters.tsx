import gertie from '../assets/posters/gertie.webp';
import lostWorld from '../assets/posters/lost-world.webp';
import moon from '../assets/posters/moon.webp';
import phantom from '../assets/posters/phantom.webp';
import pirate from '../assets/posters/pirate.webp';
import thief from '../assets/posters/thief.webp';

export interface Film { id: string; title: string; about: string; year: number; stars: number; seen: number; picture: string; /** The colour of the paper around the poster. */ paper: string }

/** Real films, with their real posters. All of them are so old that everybody may use them. The README says where each one comes from. */
export const FILM_LIST: Film[] = [
  { id: 'lost-world', title: 'The Lost World', about: 'High on a mountain, dinosaurs are still alive. Then one of them comes to London.', year: 1925, stars: 5, seen: 62, picture: lostWorld, paper: '#0b1d4d' },
  { id: 'gertie', title: 'Gertie the Dinosaur', about: 'A dinosaur that listens to the man who drew her. Most of the time.', year: 1914, stars: 4, seen: 18, picture: gertie, paper: '#24366b' },
  { id: 'thief', title: 'The Thief of Bagdad', about: 'A thief, a princess, and a horse that can fly.', year: 1924, stars: 5, seen: 80, picture: thief, paper: '#1c3a47' },
  { id: 'moon', title: 'A Trip to the Moon', about: 'Six men fly to the moon in a big shell. The moon does not like it.', year: 1902, stars: 5, seen: 35, picture: moon, paper: '#f4f4f2' },
  { id: 'pirate', title: 'The Black Pirate', about: 'A man joins the pirates, to find the ones who killed his father.', year: 1926, stars: 4, seen: 0, picture: pirate, paper: '#17151a' },
  { id: 'phantom', title: 'The Phantom of the Opera', about: 'Somebody lives under the opera house, and he loves a singer.', year: 1925, stars: 4, seen: 0, picture: phantom, paper: '#14142a' },
];
export const filmOf = (id: string): Film => FILM_LIST.find((f) => f.id === id)!;

export const Poster = ({ film }: { film: Film }) => <img className="poster" src={film.picture} alt={`Poster: ${film.title}`} loading="lazy" decoding="async" style={{ backgroundColor: film.paper }} />;

/** The sign of NetKon: the front of an old cinema, with a film running through it. */
export const Marquee = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 37V15H35V37Z" fill="#0e4a52" /><path d="M20 3 37 15H3Z" fill="#d8432b" /><path d="M3 15H37V21H3Z" fill="#f3b02f" />{[7, 13.500, 20, 26.500, 33].map((x) => <circle key={x} cx={x} cy="18" r="1.500" fill="#fff" />)}<path d="M15 25V34L24 29.500Z" fill="#fbf1d8" /></svg>
);
