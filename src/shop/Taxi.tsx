import { useEffect, useRef, useState } from 'react';
import { DEFAULT_OWNER, type Owner } from '../content/owner';
import { RIDES } from '../content/rides';
import { OwnerArt } from '../ui/Owner';
import { CityMap, Helmet } from './City';
import { address } from './Shop';
import type { SiteProps } from './Site';
import './shop.css';
import './taxi.css';

const VUTHY: Owner = { ...DEFAULT_OWNER, face: 1, hair: 0, skin: 3, clothes: 4, clothesColour: 2, extra: 4 };
type State = 'free' | 'looking' | 'coming' | 'none';
const CARS = [{ id: 'moto', name: 'Motorbike', seats: 'One person', price: 1 }, { id: 'tuk', name: 'Tuk-tuk', seats: 'Three people', price: 1.7 }, { id: 'car', name: 'Car', seats: 'Four people', price: 2.6 }] as const;
const money = (n: number) => `$${n.toFixed(2)}`;

const Vehicle = ({ id }: { id: (typeof CARS)[number]['id'] }) => (
  <svg viewBox="0 0 60 36" aria-hidden="true">
    {id === 'moto' && <><circle cx="14" cy="26" r="7.500" fill="#14204d" /><circle cx="46" cy="26" r="7.500" fill="#14204d" /><path d="M14 26L22 15H38L46 26H34L28 22H22Z" fill="#ff7a1a" /><path d="M10 14Q20 9 30 14L28 18H14Z" fill="#14204d" /><path d="M38 15L42 5H36" fill="none" stroke="#14204d" strokeWidth="2.600" strokeLinecap="round" /></>}
    {id === 'tuk' && <><path d="M6 6H40Q50 8 53 20V26H6Z" fill="#ff7a1a" /><path d="M10 10H24V19H10ZM28 10H39Q45 12 47 19H28Z" fill="#e8f1ff" /><circle cx="15" cy="27" r="5.500" fill="#14204d" /><circle cx="46" cy="27" r="5.500" fill="#14204d" /></>}
    {id === 'car' && <><path d="M4 20Q5 16 12 16L20 7H40L49 16Q57 17 57 22V27H4Z" fill="#ff7a1a" /><path d="M17 16L22 10H30V16ZM33 10H39L44 16H33Z" fill="#e8f1ff" /><circle cx="16" cy="27" r="5.500" fill="#14204d" /><circle cx="45" cy="27" r="5.500" fill="#14204d" /></>}
  </svg>
);

/** The app for motorbike taxis. Each chapter adds one feature to it, and a driver only comes when the system behind it works. */
export function Taxi({ name, chapter, show, weather }: SiteProps) {
  const newest = RIDES[chapter].id;
  const has = (id: string) => RIDES.findIndex((c) => c.id === id) <= chapter;
  const mark = (id: string) => (show && id === newest ? ' new' : '');
  const page = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [state, setState] = useState<State>('free');
  const [number, setNumber] = useState(4817);
  const [car, setCar] = useState(0);
  const [paid, setPaid] = useState(false);
  const [asked, setAsked] = useState(false);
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

  /** It works as often, and as fast, as the system behind the app. */
  const ride = () => {
    if (state === 'coming') {
      setState('free');
      setPaid(false);
      return;
    }
    clearTimeout(timer.current);
    setState('looking');
    setPaid(false);
    timer.current = setTimeout(() => {
      const fine = Math.random() < (weather?.orders ?? 1);
      setState(fine ? 'coming' : 'none');
      if (fine) setNumber((n) => n + 1);
    }, Math.min(3000, 400 + (weather?.p95 ?? 100)));
  };
  const url = address(name);
  const down = weather !== undefined && weather.page < 0.4;
  const rain = has('the-rain') && !has('midnight');
  const price = 1.1 * CARS[car].price * (has('price-of-rain') && rain ? 1.4 : 1);
  const words = {
    free: has('moving-dots') ? 'Four drivers are near you.' : 'We know a driver. He is somebody\'s uncle.',
    looking: 'We are looking for a driver.',
    coming: has('are-you-there') ? 'He is at the red light, two streets away.' : has('same-driver') ? 'Mister Vuthy is on his way to you.' : 'A driver is on his way to you.',
    none: 'That did not work. Please press again.',
  }[state];
  return (
    <div className="shop taxi">
      <div className="address"><span className="lights" aria-hidden="true"><i /><i /><i /></span><span className="url"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" /></svg>{url}</span></div>
      <div className="page" ref={page} tabIndex={-1}>
        {down ? <div className="broken" role="alert"><b>This page is not working</b><p>{url} did not send an answer. Try again later.</p><code>Error 503</code></div> : <>
          {has('midnight') && <section className={`tx-party${mark('midnight')}`}><p><b>Happy New Year!</b> Drink what you like. We drive.</p></section>}
          <header><a className="logo" href="#top" onClick={(e) => { e.preventDefault(); page.current?.scrollTo({ top: 0, behavior: 'smooth' }); }}><Helmet />{name}</a>{has('lights-out') && <span className={`tx-cities${mark('lights-out')}`}>In 60 cities</span>}</header>
          <section className="tx-top">
            <div className={`tx-mapbox${mark('moving-dots')}`}><CityMap bikes={has('moving-dots') ? (has('too-many-dots') ? 16 : 7) : 0} coming={state === 'coming'} rain={rain} /></div>
            <div className="tx-order">
              <h2>{has('how-long') ? 'Home at 17:42' : 'Where are you? We come.'}</h2>
              {has('how-long') && <p className={`tx-when${mark('how-long')}`}>We know this street. The school closes at five, so we go behind the market.</p>}
              {has('too-many-dots') && <div className={`tx-cars${mark('too-many-dots')}`} role="group" aria-label="What do you want to ride?">{CARS.map((c, i) => <button key={c.id} type="button" aria-pressed={car === i} onClick={() => setCar(i)}><Vehicle id={c.id} /><b>{c.name}</b><small>{c.seats}</small></button>)}</div>}
              {has('price-of-rain') && <p className={`tx-price${mark('price-of-rain')}`}><b>{money(price)}</b>{rain ? 'It rains, and few drivers are out. So it costs a little more now.' : 'This is the price. It does not change on the way.'}</p>}
              <button type="button" className={`tx-go${mark('press-the-button')}`} onClick={ride} disabled={state === 'looking'}>{state === 'looking' ? 'One moment' : state === 'coming' ? 'I am home. Thank you!' : 'Bring me home'}</button>
              <p role="status" className={`tx-says${mark('are-you-there')}`}>{words}</p>
            </div>
          </section>
          {state === 'coming' || mark('same-driver') || mark('lost-notebook') || mark('ghost-rides') || mark('paid-twice') || mark('slow-friday') ? (
            has('lost-notebook') && <section className="tx-ticket">
              {has('same-driver') && <div className={`tx-driver${mark('same-driver')}`}><span className="tx-face"><OwnerArt owner={VUTHY} view="head" /></span><span><b>Mister Vuthy</b><small>Blue shirt, orange helmet</small></span>{has('ghost-rides') && <em className={`tx-good${mark('ghost-rides')}`}>42 real rides this week</em>}</div>}
              <p className={`tx-number${mark('lost-notebook')}`}>Your ride has the number <b>{number}</b>. The driver will say it.</p>
              {has('slow-friday') ? <p className={`tx-pay${mark('slow-friday')}`}><b>Just get off and go.</b> We do the payment, and send you the paper later.</p> : has('paid-twice') && <p className={`tx-pay${mark('paid-twice')}`}><button type="button" onClick={() => setPaid(true)} disabled={paid}>{paid ? 'Paid, once' : `Pay ${money(price)}`}</button></p>}
            </section>
          ) : null}
          {has('the-rain') && !has('midnight') && <section className={`tx-coat${mark('the-rain')}`}><svg viewBox="0 0 60 60" width="60" height="60" aria-hidden="true"><path d="M30 5c8 0 12 6 12 13l10 31q-22 10-44 0L18 18c0-7 4-13 12-13Z" fill="#ffc23d" /><path d="M30 5c8 0 12 6 12 13l10 31q-11 5-22 5Z" fill="#eda71b" /><circle cx="30" cy="19" r="8" fill="#e9b48a" /><path d="M30 30V52" stroke="#14204d" strokeWidth="2" /></svg><div><h3>A raincoat for you</h3><p>Every driver has a second one with him. Please give it back. We have lost 212 of them.</p></div></section>}
          {has('every-trip') && <section className={`tx-list${mark('every-trip')}`}><h3>All my rides</h3><ul>{([['Today', 'The office', 'Home'], ['Sunday', 'Home', 'Grandmother'], ['Saturday', 'The river', 'Home, very late'], ['3 May 2012', 'The old market', 'Home']] as const).map(([day, from, to]) => <li key={day}><span>{day}</span><b>{from}<i aria-label="to"> → </i>{to}</b></li>)}</ul><button type="button" className="quiet" aria-pressed={asked} onClick={() => setAsked(!asked)}>{asked ? 'We found it. It is green.' : 'I lost my umbrella'}</button></section>}
          <footer><b>{name}</b><p>An invented app from a game. No driver will come, so please walk.</p></footer>
        </>}
      </div>
    </div>
  );
}
