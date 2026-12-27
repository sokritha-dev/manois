import { useEffect, useRef, useState } from 'react';
import { FILMS } from '../content/films';
import { FILM_LIST, Marquee, Poster, type Film } from './Posters';
import { address } from './Shop';
import type { SiteProps } from './Site';
import './shop.css';
import './cinema.css';

const Play = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M7 4.500V19.500L20 12Z" /></svg>;
type Shown = { film: Film; state: 'waiting' | 'plays' | 'stuck' | 'sent' | 'lost' };

/** The website of the film company. Each chapter adds one feature to it, and a film only plays when the system behind it can send one. */
export function Cinema({ name, chapter, show, weather }: SiteProps) {
  const newest = FILMS[chapter].id;
  const has = (id: string) => FILMS.findIndex((c) => c.id === id) <= chapter;
  const mark = (id: string) => (show && id === newest ? ' new' : '');
  const page = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const [asked, setAsked] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    const wait = setTimeout(() => {
      const box = page.current;
      const block = show ? box?.querySelector<HTMLElement>('.new') : null;
      if (!box || !block || block.closest('header')) return;
      const head = box.querySelector('header')?.offsetHeight ?? 0;
      const free = box.clientHeight - head;
      box.scrollTop = block.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - head - (free - Math.min(block.offsetHeight, free)) / 2;
    }, 80);
    return () => clearTimeout(wait);
  }, [show, newest]);

  /** It works as often, and as fast, as the system behind the website. */
  const start = (film: Film, how: 'disc' | 'play') => {
    clearTimeout(timer.current);
    setShown({ film, state: 'waiting' });
    timer.current = setTimeout(() => {
      const fine = Math.random() < (weather?.orders ?? 1);
      setShown({ film, state: how === 'play' ? (fine ? 'plays' : 'stuck') : fine ? 'sent' : 'lost' });
    }, Math.min(3000, 300 + (weather?.p95 ?? 100)));
  };
  const online = has('press-play');
  const url = address(name);
  const down = weather !== undefined && weather.page < 0.4;
  const words = shown && { waiting: 'One moment', plays: `You are watching "${shown.film.title}".`, stuck: 'The picture stopped. We are trying again.', sent: `"${shown.film.title}" is on its way to you.`, lost: 'That did not work. We could not write it down.' }[shown.state];
  const card = (f: Film, i: number) => (
    <li key={f.id}>
      <button type="button" className="film" onClick={() => start(f, online ? 'play' : 'disc')} aria-label={online ? `Watch ${f.title}` : `Send me ${f.title}`}><Poster film={f} /><span className="over">{online ? <Play /> : 'Send it'}</span>{has('next-door') && i < 4 && <em className={`sharp${i === 0 ? mark('next-door') : ''}`}>HD</em>}</button>
      <b>{f.title}</b><small>{f.year}, {f.minutes} minutes</small>
      {has('sick-star') && <span className={`stars${i === 0 ? mark('sick-star') : ''}`} aria-label={`${f.stars} of 5 stars`}>{'★'.repeat(f.stars)}<i>{'★'.repeat(5 - f.stars)}</i></span>}
    </li>
  );
  const hero = FILM_LIST[0];
  return (
    <div className="shop cinema">
      <div className="address"><span className="lights" aria-hidden="true"><i /><i /><i /></span><span className="url"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" /></svg>{url}</span></div>
      <div className="page" ref={page} tabIndex={-1}>
        {down ? <div className="broken" role="alert"><b>This page is not working</b><p>{url} did not send an answer. Try again later.</p><code>Error 503</code></div> : <>
          {has('the-big-fight') && <div className={`live-bar${mark('the-big-fight')}`}><b>Live</b> The old champion against the young star. Tonight, everywhere.<button type="button" onClick={() => start({ ...hero, title: 'The big fight' }, 'play')}>Watch the fight</button></div>}
          <header><a className="logo" href="#top" onClick={(e) => { e.preventDefault(); page.current?.scrollTo({ top: 0, behavior: 'smooth' }); }}><Marquee />{name}</a>{has('the-monkey') && <span className={`always${mark('the-monkey')}`}><i />Open for 412 days without a break</span>}</header>
          <section className="tonight">
            <div className={`screen${shown?.state === 'plays' ? ' plays' : ''}`}><Poster film={shown?.film ?? hero} /></div>
            <div>
              <h2>{online ? 'Tonight, on your own sofa' : 'The cinema that comes by post'}</h2>
              <p>{online ? hero.about : '925 films on disc. Choose one, and the postman brings it to your door.'}</p>
              <div className="buttons">
                {online && <button type="button" className={mark('press-play').trim()} onClick={() => start(hero, 'play')}><Play />Watch now</button>}
                <button type="button" className={`second${mark('film-by-post')}`} onClick={() => start(hero, 'disc')}>Send me the disc</button>
              </div>
              {words && <p role="status" className="says-so">{words}</p>}
            </div>
          </section>
          {has('three-dark-days') && !has('next-door') && <section className={`parcel${mark('three-dark-days')}`}><h3>Where is my disc?</h3><p>{asked ? '"Last Bus to Kampot" left our house this morning. The postman says hello.' : 'See where your film is, from our shelf to your door.'}</p><button type="button" onClick={() => setAsked(true)}>Find it</button></section>}
          {has('christmas-eve') && <section className={`holiday${mark('christmas-eve')}`}><h3>Films for the whole family</h3><p>Everybody is home tonight. Here is something that grandmother and the children both like.</p><button type="button" onClick={() => start(FILM_LIST[5], 'play')}><Play />A House on Long Legs</button></section>}
          {has('many-small') && <section className={`shelf${mark('many-small')}`}><h3>Go on watching</h3><ul className="again">{FILM_LIST.filter((f) => f.seen).map((f) => <li key={f.id}><button type="button" className="film" onClick={() => start(f, 'play')} aria-label={`Go on with ${f.title}`}><Poster film={f} /><span className="over"><Play /></span></button><span className="seen"><i style={{ width: `${f.seen}%` }} /></span><b>{f.title}</b></li>)}</ul></section>}
          <section className="shelf"><h3>{online ? 'Everybody is watching' : 'New on the shelf'}</h3><ul>{FILM_LIST.map(card)}</ul></section>
          <footer><b>{name}</b><p>A cinema that never closes.</p></footer>
        </>}
      </div>
    </div>
  );
}
