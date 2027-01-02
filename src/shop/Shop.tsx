import { Pineapple } from './Pineapple';
import '@fontsource-variable/gabarito';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CHALLENGES } from '../content/challenges';
import { Assistant } from './Assistant';
import { Basket, FruitPaint, Photo, type FruitKind } from './Fruit';
import './shop.css';

/** How the website feels to customers right now. It comes from the running system. */
export interface Weather {
  /** 0 to 1: how often the page itself loads. */
  page: number;
  /** 0 to 1: how often an order goes through. */
  orders: number;
  /** True when the page is slow to load. */
  slow: boolean;
  p95: number;
  /** 0 to 1: how often the assistant answers, and how often it is wrong. */
  answered?: number;
  wrong?: number;
  /** How long an answer from the assistant takes. */
  thinking?: number;
}

interface Product {
  id: string;
  name: string;
  from: string;
  price: number;
  unit: string;
  kind: FruitKind;
  ripe: number;
}

const FRUIT: Product[] = [
  { id: 'sweet', name: 'Honey pineapple', from: 'Sweet and juicy', price: 1.2, unit: 'kg', kind: 'pineapple', ripe: 92 },
  { id: 'green', name: 'Young pineapple', from: 'Sour, with chilli salt', price: 0.9, unit: 'kg', kind: 'young', ripe: 30 },
];
const MORE: Product[] = [
  { id: 'dragon', name: 'Dragon fruit', from: 'White flesh, mild', price: 1.6, unit: 'kg', kind: 'dragon', ripe: 78 },
  { id: 'longan', name: 'Longan', from: 'On the branch', price: 2.4, unit: 'kg', kind: 'longan', ripe: 85 },
  { id: 'pomelo', name: 'Pomelo', from: 'Pink inside', price: 1.8, unit: 'each', kind: 'pomelo', ripe: 70 },
  { id: 'coconut', name: 'Young coconut', from: 'Cold, with a straw', price: 0.75, unit: 'each', kind: 'coconut', ripe: 64 },
];
const LUNCH: Product[] = [
  { id: 'box', name: 'Pineapple lunch box', from: 'Cut pineapple, sticky rice, sesame', price: 2, unit: 'box', kind: 'lunch', ripe: 0 },
  { id: 'cut', name: 'Cut pineapple', from: 'Ready to eat', price: 1.25, unit: 'cup', kind: 'cut', ripe: 0 },
];
const EVERYTHING = [...FRUIT, ...MORE, ...LUNCH];
const PROVINCES = ['Banteay Meanchey', 'Battambang', 'Kampong Cham', 'Kampong Chhnang', 'Kampong Speu', 'Kampong Thom', 'Kampot', 'Kandal', 'Kep', 'Koh Kong', 'Kratie', 'Mondulkiri', 'Oddar Meanchey', 'Pailin', 'Phnom Penh', 'Preah Sihanouk', 'Preah Vihear', 'Prey Veng', 'Pursat', 'Ratanakiri', 'Siem Reap', 'Stung Treng', 'Svay Rieng', 'Takeo', 'Tbong Khmum'];
const REVIEWS: [string, number, string][] = [['Sreymom', 5, 'Sweeter than the ones from my own garden.'], ['Vichea', 4, 'Good fruit. The driver sings.'], ['Chenda', 5, 'My children now ask for pineapple before sweets.']];
const dollars = (n: number) => `$${n.toFixed(2)}`;

const Mark = () => <svg viewBox="0 0 40 40" aria-hidden="true"><Pineapple /></svg>;
const Glyph = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

/** The website of the business. Each chapter adds one feature to it, and everything on it can be used. */
export function Shop({ name, chapter, show, weather }: { name: string; chapter: number; /** Point out the newest feature. */ show?: boolean; weather?: Weather }) {
  const newest = CHALLENGES[chapter].id;
  const has = (id: string) => CHALLENGES.findIndex((c) => c.id === id) <= chapter;
  const mark = (id: string) => (show && id === newest ? ' new' : '');
  const page = useRef<HTMLDivElement>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [drawer, setDrawer] = useState(false);
  const [placed, setPlaced] = useState<'no' | 'waiting' | 'yes' | 'failed'>('no');
  const [query, setQuery] = useState('');
  const [signedIn, setSignedIn] = useState(false);
  const [note, setNote] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    // Wait until the page has a size. A window that is still opening has none.
    const wait = setTimeout(() => {
      const box = page.current;
      const block = show ? box?.querySelector<HTMLElement>('.new') : null;
      if (!box || !block || block.closest('header')) return;
      const top = block.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
      // The header stays on top of the page, so the middle is the middle of what is left below it.
      const covered = box.querySelector('header')?.offsetHeight ?? 0;
      const free = box.clientHeight - covered;
      box.scrollTop = top - covered - (free - Math.min(block.offsetHeight, free)) / 2;
    }, 80);
    return () => clearTimeout(wait);
  }, [show, newest]);

  const say = (text: string) => {
    clearTimeout(timer.current);
    setNote(text);
    timer.current = setTimeout(() => setNote(''), 2500);
  };
  const add = (p: Product) => {
    setCart((c) => ({ ...c, [p.id]: (c[p.id] ?? 0) + 1 }));
    setPlaced('no');
    say(`${p.name} is in your basket`);
  };
  const lines = EVERYTHING.filter((p) => cart[p.id]).map((p) => ({ p, n: cart[p.id] }));
  const items = lines.reduce((a, l) => a + l.n, 0);
  const total = lines.reduce((a, l) => a + l.n * l.p.price, 0);
  const order = (e: FormEvent) => {
    e.preventDefault();
    setPlaced('waiting');
    // An order takes as long, and fails as often, as the system behind the website makes it.
    timer.current = setTimeout(() => {
      const fine = Math.random() < (weather?.orders ?? 1);
      setPlaced(fine ? 'yes' : 'failed');
      if (fine) setCart({});
    }, Math.min(3000, 250 + (weather?.p95 ?? 100)));
  };
  // Before the business has a name of its own, the page lives at a free host.
  const oldUrl = `freepages.example/~${address(name).replace('.example', '')}`;
  const url = has('moving-day') ? address(name) : oldUrl;
  const text = query.trim().toLowerCase();
  const shelf = (has('dangerous-search') ? [...FRUIT, ...MORE] : FRUIT).filter((p) => p.name.toLowerCase().includes(text));
  const down = weather !== undefined && weather.page < 0.4;
  const slow = weather !== undefined && weather.slow;

  const card = (p: Product, i: number) => (
    <li key={p.id} className="product">
      {has('photos') && <Photo kind={p.kind} wall={i} label={p.name} />}
      <h4>{p.name}</h4>
      <p>{p.from}</p>
      {has('too-many-writes') && p.ripe > 0 && <span className={`ripe${i === 0 ? mark('too-many-writes') : ''}`} title="Measured on the tree this morning"><i><b style={{ width: `${100 - p.ripe}%` }} /></i>{p.ripe}% ripe</span>}
      <div><strong>{dollars(p.price)}<small> / {p.unit}</small></strong>{has('open-the-shop') && <button type="button" onClick={() => add(p)} aria-label={`Add ${p.name}`}>Add</button>}</div>
    </li>
  );
  const link = (label: string, to: string) => <a href={`#${to}`} onClick={(e) => { e.preventDefault(); page.current?.querySelector(`[data-part=${to}]`)?.scrollIntoView({ behavior: 'smooth' }); }}>{label}</a>;
  const perk = (id: string, icon: string, title: string, line: ReactNode) => has(id) && <li className={mark(id).trim()}><Glyph d={icon} /><span><b>{title}</b>{line}</span></li>;

  return (
    <div className={`shop${has('photos') ? ' pictures' : ' plain'}${slow ? ' slow' : ''}`}>
      <FruitPaint />
      <div className="address">
        <span className="lights" aria-hidden="true"><i /><i /><i /></span>
        <span className={`url${mark('moving-day')}${mark('cafe-wifi')}`}>
          {has('cafe-wifi') ? <Glyph d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" /> : <em className="unsafe"><Glyph d="M12 3 22 20H2zM12 10v4M12 17v.2" />Not secure</em>}
          {show && CHALLENGES[chapter]?.id === 'moving-day' && <s>{oldUrl}</s>}{url}
        </span>
      </div>
      {slow && !down && <span className="loading" role="status"><span className="unseen">Loading slowly</span></span>}
      <div className="page" ref={page} tabIndex={-1}>
        {down ? (
          <div className="broken" role="alert"><b>This page is not working</b><p>{url} did not send an answer. Try again later.</p><code>Error 503</code></div>
        ) : (
          <>
            {has('flash-sale') && <div className={`sale${mark('flash-sale')}`}><b>Pineapples for $1</b> while the advert is on. <Countdown /></div>}
            <header>
              <a className="logo" href="#top" onClick={(e) => { e.preventDefault(); page.current?.scrollTo({ top: 0, behavior: 'smooth' }); }}><Mark />{name}</a>
              {has('photos') && <nav aria-label="Shop">{link('Fruit', 'fruit')}{has('day-and-night') && link('Lunch', 'lunch')}{has('friend-in-trouble') && link('Track order', 'track')}{has('mango-expert') && link('Expert', 'expert')}</nav>}
              {has('dangerous-search') && <label className={`search${mark('dangerous-search')}`}><Glyph d="M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13M15.500 15.500 20 20" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search 200 kinds of fruit" aria-label="Search the shop" /></label>}
              <div className="actions">
                {has('second-city') && <label className={`province${mark('second-city')}`}><Glyph d="M12 21c5-6 7-9 7-12a7 7 0 1 0-14 0c0 3 2 6 7 12M12 11.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5" /><select id="province" aria-label="Deliver to" defaultValue="Phnom Penh">{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select></label>}
                {has('guessed-passwords') && <button type="button" className={`quiet${mark('guessed-passwords')}`} onClick={() => setSignedIn(!signedIn)}><Glyph d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.500 20c1-4 4-6 7.500-6s6.500 2 7.500 6" />{signedIn ? 'Hello, Dara' : 'Sign in'}</button>}
                {has('open-the-shop') && <button type="button" className={`basket${mark('open-the-shop')}`} onClick={() => setDrawer(true)}><Glyph d="M4 9h16l-1.500 11h-13zM8 9l3-5M16 9l-3-5" />Basket{items > 0 && <em>{items}</em>}</button>}
              </div>
            </header>

            <section className={`hero-shop${mark('static-page')}`}>
              <div>
                <h2>{has('photos') ? 'Pineapples that were in the field this morning' : 'Fresh pineapples, every morning'}</h2>
                <p>{has('machine-dies') ? 'Picked at sunrise, at your door before dinner.' : 'At the old market, next to the flower lady. Open every day from 6 to 11.'}</p>
                <div className="buttons">
                  {has('open-the-shop') && <button type="button" onClick={() => add(FRUIT[0])}>Order a kilo</button>}
                  {has('growing-line') && <button type="button" className={`second${mark('growing-line')}`} onClick={() => say('Link copied. Send it to a friend.')}><Glyph d="M18 8a3 3 0 1 0-3-3M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6M8.600 10.700l7-4M8.600 13.300l7 4" />Share</button>}
                </div>
                {has('forgetful-server') && <p className={`order-number${mark('forgetful-server')}`}>Every order gets a number. Yours will be <b>No. 128</b>.</p>}
                {has('bigger-server') && <OrderCheck mark={mark('bigger-server')} />}
                {has('jealous-rival') && <p className={`promise${mark('jealous-rival')}`}><Glyph d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM8.500 12l2.500 2.500 4.500-5" />The lowest price in town. Find it cheaper and we pay the difference.</p>}
              </div>
              {has('photos') && <div className={`big-picture${mark('photos')}`}><Basket /></div>}
            </section>

            {has('mango-expert') && !text && (
              <Assistant has={has} mark={mark} answered={weather?.answered ?? 1} wrong={weather?.wrong ?? 0} delay={weather?.thinking ?? 900} onOrder={() => { add(FRUIT[0]); add(FRUIT[0]); }} />
            )}

            {has('opening-night') && (
              <section className={`gift${mark('opening-night')}`}>
                <svg viewBox="0 0 120 90" aria-hidden="true"><path d="M14 38H106V84H14Z" fill="#c0392b" /><path d="M8 26H112V40H8Z" fill="#e0523f" /><path d="M52 26H68V84H52Z" fill="#ffd34d" /><path d="M60 26C44 2 22 8 30 20C34 26 48 27 60 26C76 2 98 8 90 20C86 26 72 27 60 26Z" fill="none" stroke="#ffd34d" strokeWidth="6" /></svg>
                <div><h3>Send a New Year gift</h3><p>A box of the best fruit, with your card, to any province.</p></div>
                <button type="button" onClick={() => say('Gift box added to your basket')}>Choose a box</button>
              </section>
            )}

            {(has('machine-dies') || has('slow-checkout') || has('database-dies')) && (
              <ul className="perks">
                {perk('machine-dies', 'M3 6h11v11H3zM14 10h4l3 4v3h-7M7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4M17.500 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4', 'Delivered today', 'Order before noon')}
                {perk('slow-checkout', 'M3 6h18v12H3zM3 10h18M7 15h4', 'Pay your way', 'Bank, card or QR')}
                {perk('database-dies', 'M12 3l2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.9z', '7 points', '3 more for a free pineapple')}
              </ul>
            )}

            {has('same-page') && !text && (
              <section className={`deal${mark('same-page')}`}>
                <Photo kind="young" wall={1} label="Young pineapple" />
                <div><h3>Deal of the day</h3><p>3 kg of young pineapple with chilli salt</p><span><strong>$2.10</strong> <s>$2.70</s></span></div>
                <button type="button" onClick={() => add(FRUIT[1])}>Add the deal</button>
              </section>
            )}

            {has('ransom-note') && !text && (
              <section className={`weekly${mark('ransom-note')}`}>
                <Mark />
                <div><h3>A box every Monday</h3><p>Three kilos of what is best that week. Pay for three months, get one week free.</p></div>
                <button type="button" onClick={() => say('Your first box comes on Monday')}>Start my box</button>
              </section>
            )}

            <section data-part="fruit" className="shelf">
              <h3>{has('photos') ? 'Fresh today' : 'Prices today'}</h3>
              <ul className={has('photos') ? 'grid' : 'prices'}>{shelf.map(card)}</ul>
              {has('price-copier') && shelf.length > 0 && <p className={`compared${mark('price-copier')}`}><Glyph d="M4 12l5 5L20 6" />The best price in town, says fruit-prices.example</p>}
              {shelf.length === 0 && <p>Nothing called "{query.trim()}" today. Try pineapple or longan.</p>}
            </section>

            {has('day-and-night') && !text && <section data-part="lunch" className={`shelf${mark('day-and-night')}`}><h3>Lunch at the office</h3><ul className="grid">{LUNCH.map((p, i) => card(p, i + 3))}</ul></section>}

            {has('lunch-bell') && !text && (
              <section className={`weekly${mark('lunch-bell')}`}>
                <Mark />
                <div><h3>Order for the whole office</h3><p>One order, one delivery, before the lunch bell rings.</p></div>
                <button type="button" onClick={() => { for (let i = 0; i < 5; i++) add(FRUIT[0]); }}>Add 5 boxes</button>
              </section>
            )}

            {has('friday-release') && !text && (
              <section className={`reviews${mark('friday-release')}`}>
                <h3>What customers say</h3>
                <ul>{REVIEWS.map(([who, stars, words]) => <li key={who}><span role="img" aria-label={`${stars} of 5 stars`}>{'★'.repeat(stars)}<i>{'★'.repeat(5 - stars)}</i></span><p>{words}</p><b>{who}</b></li>)}</ul>
              </section>
            )}

            {has('wrong-button') && !text && (
              <section className={`history${mark('wrong-button')}`}>
                <h3>Your last orders</h3>
                <ul>{[['18 December', '2 kg honey pineapple', 0], ['11 December', '3 kg young pineapple', 1]].map(([day, what, i]) => <li key={day}><span><b>{what}</b>{day}</span><button type="button" onClick={() => add(FRUIT[i as number])}>Order again</button></li>)}</ul>
                {has('master-key') && <p className={`change${mark('master-key')}`}><span><b>Forgot something?</b>We can still change your order until it is packed.</span><button type="button" onClick={() => say('Our team will call you in a minute')}>Change my order</button></p>}
              </section>
            )}

            {has('friend-in-trouble') && !text && (
              <section data-part="track" className={`track${mark('friend-in-trouble')}`}>
                <div className="map"><CityMap />{has('live-driver') && <span className={`on-air${mark('live-driver')}`}>Live</span>}</div>
                <div><h3>Sophea is on the way</h3><p>Order 1284, two bags. Arrives in about 9 minutes.</p><ol><li>Picked</li><li>Packed</li><li>On the road</li><li>At your door</li></ol>{has('three-teams') && <label className={`updates${mark('three-teams')}`}><input type="checkbox" defaultChecked onChange={(e) => say(e.target.checked ? 'We will write to you at each step' : 'No more messages')} />Send me each step on Telegram</label>}</div>
              </section>
            )}

            {has('database-dies') && !text && <section className="stamps"><h3>Every tenth kilo is free</h3><p aria-label="7 of 10 points">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < 7 ? 'on' : ''}><Mark /></i>)}</p></section>}

            {has('club-card') && !text && (
              <section className={`club${mark('club-card')}`}>
                <div className="club-card"><Mark /><b>{name} Club</b><span>No. 004 217</span><small>Owner: Dara</small></div>
                <div>
                  <h3>One card, five countries</h3>
                  <p>It is yours, and nobody can take it away. Not even we can.</p>
                  {has('card-gift') && <p className={`club-line${mark('card-gift')}`}><b>Signed by you:</b> only your phone can give this card away.</p>}
                  {has('slow-pages') && <button type="button" className={mark('slow-pages').trim()} onClick={() => say('On its way. Your sister has it in about 12 seconds.')}>Give it to a friend</button>}
                  {has('network-fees') && <p className={`club-line${mark('network-fees')}`}><b>In every box:</b> a new card to collect.</p>}
                </div>
                {has('card-search') && <ul className={`partners${mark('card-search')}`} aria-label="Partner shops">{['Bakery Lotus', 'Hotel Riverside', 'Cafe Moon', 'and 4,000 more'].map((x) => <li key={x}>{x}</li>)}</ul>}
                {has('open-vault') && <div className={`schools${mark('open-vault')}`}><b>Fruit for schools</b><p>Members collected $48,200. Everybody can see where it goes.</p><i><b /></i></div>}
              </section>
            )}

            {has('leaked-key') && !text && (
              <section className={`widget${mark('leaked-key')}`}>
                <div><h3>Show our deal on your website</h3><p>Copy one line. The price changes by itself every morning.</p></div>
                <code>{`<script src="https://${address(name)}/deal.js"></script>`}</code>
                <button type="button" className="quiet" onClick={() => say('Copied. Paste it into your page.')}>Copy the line</button>
              </section>
            )}

            <footer>
              <div><b>{name}</b><p>The old market, stall 12. Every day from 6 to 11.</p></div>
              {has('machine-dies') && <div><b>Help</b><p>Delivery and returns</p><p>Talk to us</p>{has('my-orders') && <p className={mark('my-orders').trim()}>My orders</p>}</div>}
              {has('month-end') && <div className={mark('month-end').trim()}><b>Offices</b><p>One invoice a month</p><button type="button" className="quiet" onClick={() => say('Your invoice for December is ready')}>Open my invoice</button></div>}
              {has('in-the-dark') && <div className={`light${mark('in-the-dark')}`}><b>Shop status</b><p><i />Everything works</p></div>}
              {has('back-door') && <div className={mark('back-door').trim()}><b>Partners</b><p>Farmer sign-in</p><p>Driver sign-in</p>{has('one-big-program') && <p className={mark('one-big-program').trim()}>Sales for farmers</p>}</div>}
            </footer>
          </>
        )}
      </div>

      {drawer && !down && (
        <div className="drawer" role="region" aria-label="Your basket">
          <header><h3>Your basket</h3><button type="button" className="quiet" onClick={() => setDrawer(false)}>Close</button></header>
          {placed === 'yes' ? <div className="done" role="status"><Mark /><b>Thank you!</b><p>{has('machine-dies') ? 'Your order is on its way this afternoon.' : 'Your order is waiting at the stall.'}</p></div> : lines.length === 0 ? <p>Nothing here yet.</p> : (
            <form onSubmit={order}>
              <ul>{lines.map(({ p, n }) => <li key={p.id}><span>{p.name}<small>{n} × {dollars(p.price)}</small></span><b>{dollars(n * p.price)}</b><button type="button" className="quiet" aria-label={`Remove one ${p.name}`} onClick={() => setCart((c) => ({ ...c, [p.id]: c[p.id] - 1 }))}>−</button></li>)}</ul>
              {has('slow-checkout') && <fieldset><legend>Pay with</legend>{['Bank', 'Card', 'QR'].map((w, i) => <label key={w}><input type="radio" name="pay" defaultChecked={i === 0} />{w}</label>)}</fieldset>}
              <p className="total"><span>Total</span><b>{dollars(total)}</b></p>
              {placed === 'failed' && <p className="oops" role="alert">Something went wrong and your order did not go through.</p>}
              <button disabled={placed === 'waiting'}>{placed === 'waiting' ? 'Sending…' : placed === 'failed' ? 'Try again' : has('slow-checkout') ? `Pay ${dollars(total)}` : 'Place the order'}</button>
            </form>
          )}
        </div>
      )}
      {note && <p className="note" role="status">{note}</p>}
    </div>
  );
}

/** Turns a business name into a web address. Names without Latin letters get a general one. */
export function address(name: string): string {
  const word = name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '');
  return `${word || 'my-pineapple-shop'}.example`;
}

/** Customers look here again and again until their fruit is packed. */
function OrderCheck({ mark }: { mark: string }) {
  const [asked, setAsked] = useState(0);
  const answer = ['Order 27 is on the list.', 'Order 27: we are washing the fruit.', 'Order 27 is ready. Come and get it!'][Math.min(asked, 3) - 1];
  return (
    <p className={`order-check${mark}`}>
      <span role="status">{answer ?? 'Did you order something?'}</span>
      <button type="button" className="quiet" onClick={() => setAsked(asked + 1)}>{asked ? 'Ask again' : 'Is it ready yet?'}</button>
    </p>
  );
}

function Countdown() {
  const [left, setLeft] = useState(30);
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => (s > 0 ? s - 1 : 30)), 1000);
    return () => clearInterval(t);
  }, []);
  return <span className="count">0:{String(left).padStart(2, '0')}</span>;
}

function CityMap() {
  return (
    <svg viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="city">
      <rect width="400" height="230" fill="#eef0ea" />
      <path d="M-10 190C70 160 100 220 190 196S330 150 420 176V240H-10Z" fill="#b9dcec" />
      <path d="M40 20H120V76H40ZM262 96H330V140H262Z" fill="#cfe6bd" />
      <g fill="#dfe0da">{[[140, 20, 44, 34], [196, 20, 52, 34], [262, 20, 60, 56], [336, 20, 44, 34], [40, 96, 40, 44], [94, 96, 50, 44], [160, 74, 40, 66], [214, 74, 34, 66], [344, 74, 40, 66]].map(([x, y, w, h]) => <rect key={`${x}${y}`} x={x} y={y} width={w} height={h} rx="4" />)}</g>
      <g fill="none" stroke="#ffffff" strokeWidth="12" strokeLinecap="round"><path d="M-10 86H420M-10 152H420M130 0V160M254 0V160M30 0V160M334 0V160" /></g>
      <path d="M30 40V86H130V152H254V86H352" fill="none" stroke="#2f7d3b" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="30" cy="38" r="9" fill="#ffb21f" stroke="#fff" strokeWidth="4" />
      <path d="M352 86C338 66 342 52 352 50C362 52 366 66 352 86Z" fill="#dc4a3d" stroke="#fff" strokeWidth="3" />
      <g className="driver"><circle r="13" fill="#2f7d3b" stroke="#fff" strokeWidth="4" /><path d="M-5-3H2V4H-5ZM2-1H5L7 2V4H2Z" fill="#fff" /></g>
    </svg>
  );
}
