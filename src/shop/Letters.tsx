import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LETTERS } from '../content/letters';
import { DEFAULT_OWNER, type Owner } from '../content/owner';
import { OwnerArt } from '../ui/Owner';
import { Baby, Postbox } from './Postbox';
import { address } from './Shop';
import type { SiteProps } from './Site';
import './shop.css';
import './letters.css';

const face = (look: Partial<Owner>): Owner => ({ ...DEFAULT_OWNER, ...look });
const FACES = {
  grandmother: face({ gender: 1, face: 1, skin: 3, hair: 4, hairColour: 4, clothes: 7, clothesColour: 3, extra: 1 }),
  uncle: face({ face: 1, skin: 3, hair: 0, clothes: 2, extra: 4 }), cousin: face({ gender: 1, face: 6, skin: 2, hair: 3, clothes: 1, clothesColour: 4 }),
  rain: face({ face: 3, skin: 4, hair: 7, clothes: 4, extra: 5, hairColour: 4 }), prince: face({ face: 2, skin: 1, hair: 1, hairColour: 3, clothes: 5, clothesColour: 5, extra: 2 }),
};
type Room = 'grandmother' | 'uncles' | 'rain' | 'prince';
/** 'way' = on its way, 'kept' = the server has it, 'there' = the phone has it. */
interface Letter { text: ReactNode; mine?: boolean; state?: 'way' | 'kept' | 'there' | 'failed'; from?: string }
const ANSWERS = ['Did you eat?', 'I cannot find the letter A.', 'Who is this?', 'Eat more.', 'Your letter was too short.'];

const Ticks = ({ state, two }: { state: Letter['state']; two: boolean }) => {
  const words = { way: 'On its way', kept: 'Waits for her phone', there: 'Her phone has it', failed: 'Not sent' }[state ?? 'way'];
  return (
    <small className={`lt-ticks ${state}`}>
      {two && state !== 'failed' && state !== 'way' && <svg viewBox="0 0 26 14" aria-hidden="true"><path d="M2 7.500 6 11.500 14 2.500" />{state === 'there' && <path d="M11 10l1.500 1.500 9-9" />}</svg>}{words}
    </small>
  );
};

/** The app for messages. Each chapter adds one feature to it, and a letter only arrives when the system behind it works. */
export function Letters({ name, chapter, show, weather }: SiteProps) {
  const newest = LETTERS[chapter].id;
  const has = (id: string) => LETTERS.findIndex((c) => c.id === id) <= chapter;
  const mark = (id: string) => (show && id === newest ? ' new' : '');
  const page = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // The newest feature is what people should see first.
  const [room, setRoom] = useState<Room>(newest === 'sixty-uncles' ? 'uncles' : newest === 'big-channel' ? 'rain' : newest === 'the-prince' ? 'prince' : 'grandmother');
  const [text, setText] = useState('');
  const [mine, setMine] = useState<Letter[]>([]);
  const [writes, setWrites] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [photo, setPhoto] = useState(0);
  const [sentOn, setSentOn] = useState(false);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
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

  const later = (ms: number, run: () => void) => { timers.current.push(setTimeout(run, ms)); };
  /** It works as often, and as fast, as the system behind the app. */
  const send = () => {
    const words = text.trim();
    if (!words) return;
    const at = mine.length;
    const state = (to: Letter['state']) => setMine((all) => all.map((l, i) => (i === at ? { ...l, state: to } : l)));
    setMine((all) => [...all, { text: words, mine: true, state: 'way' }]);
    setText('');
    later(Math.min(3000, 300 + (weather?.p95 ?? 100)), () => {
      if (Math.random() >= (weather?.orders ?? 1)) return state('failed');
      state('kept');
      later(900, () => { state('there'); setWrites(true); });
      later(2300, () => {
        setWrites(false);
        setMine((all) => [...all, { text: ANSWERS[at % ANSWERS.length] }]);
      });
    });
  };
  const url = address(name);
  const down = weather !== undefined && weather.page < 0.4;
  const rooms: { id: Room; title: string; last: string; look: Owner; on: boolean; sign?: string }[] = [
    { id: 'grandmother', title: 'Grandmother', last: writes && has('anything-new') ? 'is writing' : 'Eat more.', look: FACES.grandmother, on: true },
    { id: 'uncles', title: 'All my uncles', last: 'Uncle Sok: Happy New Year!', look: FACES.uncle, on: has('sixty-uncles'), sign: '60' },
    { id: 'rain', title: 'Will it rain?', last: 'No rain today.', look: FACES.rain, on: has('big-channel'), sign: '2 million' },
    { id: 'prince', title: 'Prince Alexander', last: 'Hello dear, I am a prince.', look: FACES.prince, on: has('the-prince') && !blocked },
  ];
  const open = rooms.find((r) => r.id === room && r.on) ?? rooms[0];
  const bubble = (l: Letter, key: string, extra?: ReactNode, cls = '') => <li key={key} className={(l.mine ? 'lt-mine' : 'lt-hers') + cls}>{l.from && <b className="lt-from">{l.from}</b>}{l.text}{l.mine && <Ticks state={l.state} two={has('in-the-lift')} />}{extra}</li>;
  return (
    <div className="shop letters">
      <div className="address"><span className="lights" aria-hidden="true"><i /><i /><i /></span><span className="url"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" /></svg>{url}</span></div>
      <div className="page" ref={page} tabIndex={-1}>
        {down ? <div className="broken" role="alert"><b>This page is not working</b><p>{url} did not send an answer. Try again later.</p><code>Error 503</code></div> : <>
          <header><a className="logo" href="#top" onClick={(e) => { e.preventDefault(); page.current?.scrollTo({ top: 0, behavior: 'smooth' }); }}><Postbox />{name}</a>{has('all-come-back') && <span className={`lt-line${mark('all-come-back')}`}><i aria-hidden="true" />You are connected</span>}</header>
          <div className="lt-app">
            {has('who-is-here') && <nav className="lt-rooms" aria-label="Your chats">
              {rooms.filter((r) => r.on).map((r) => (
                <button key={r.id} type="button" aria-pressed={open.id === r.id} onClick={() => setRoom(r.id)}>
                  <span className="lt-face"><OwnerArt owner={r.look} view="head" /></span><span className="lt-who"><b>{r.title}</b><small>{r.last}</small></span>{r.sign && <em>{r.sign}</em>}
                </button>
              ))}
              <p className={`lt-here${mark('who-is-here')}`}><b>11 of your friends are here.</b> We found them in your phone book, after you said yes.</p>
            </nav>}
            <section className="lt-chat" aria-label={open.title}>
              <div className="lt-top">
                <span className="lt-face"><OwnerArt owner={open.look} view="head" /></span>
                <span className="lt-who"><h2>{open.title}</h2>{open.id === 'grandmother' && has('anything-new') && <small className={`lt-now${mark('anything-new')}`} role="status">{writes ? 'She is writing, with one finger' : 'She is here now'}</small>}{open.id === 'uncles' && <small>60 people, 41 of them are uncles</small>}{open.id === 'rain' && <small>2,000,000 people read this</small>}{open.id === 'prince' && <small>Not in your phone book</small>}</span>
                {has('ring-ring') && <button type="button" className={`quiet lt-bell${mark('ring-ring')}`} aria-pressed={quiet} onClick={() => setQuiet(!quiet)}>{quiet ? 'It does not ring' : 'It rings'}</button>}
              </div>
              {open.id === 'grandmother' && has('nobody-reads') && <p className={`lt-lock${mark('nobody-reads')}`}><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinejoin="round" /></svg>Only you and your grandmother can read this. We cannot.</p>}
              <ul className="lt-list" aria-live="polite">
                {open.id === 'grandmother' && <>
                  {bubble({ text: 'Did you eat?' }, 'a')}
                  {has('phone-was-off') && bubble({ text: 'I am coming tomorrow!', mine: true, state: newest === 'phone-was-off' ? 'kept' : 'there' }, 'b', null, mark('phone-was-off'))}
                  {has('wrong-order') && bubble({ text: <><q>Rice or noodles?</q>Both.</>, }, 'c', null, ` lt-answer${mark('wrong-order')}`)}
                  {has('baby-photo') && <li className={`lt-hers lt-photo${mark('baby-photo')}`}><b className="lt-from">From your cousin</b><Baby turn={photo} /><button type="button" className="quiet" onClick={() => setPhoto(photo + 1)}>{photo ? `Photo ${(photo % 40) + 1} of 40. It sleeps.` : 'See all 40 photos'}</button></li>}
                  {has('the-rumour') && <li className={`lt-hers lt-sent-on${mark('the-rumour')}`}><b className="lt-from">Sent on many times</b>Tomorrow, the sun will not rise!<button type="button" className="quiet" disabled={sentOn} onClick={() => setSentOn(true)}>{sentOn ? 'Sent to one chat. That is enough.' : 'Send on to one chat'}</button></li>}
                  {mine.map((l, i) => bubble(l, `m${i}`, l.state === 'failed' ? <small>Please write it again.</small> : null))}
                </>}
                {open.id === 'uncles' && <>{bubble({ from: 'Uncle Sok', text: 'Happy New Year!' }, 'u1', null, mark('sixty-uncles'))}{bubble({ from: 'Uncle Dara', text: 'Happy New Year!' }, 'u2')}{bubble({ from: 'Uncle Vibol', text: 'Who are you all?' }, 'u3')}{bubble({ from: 'Uncle Sok', text: 'Happy New Year!' }, 'u4')}</>}
                {open.id === 'rain' && <>{bubble({ from: 'Monday', text: 'Rain at four o\'clock.' }, 'r1')}{bubble({ from: 'Tuesday', text: 'Rain. Take the big umbrella.' }, 'r2')}{bubble({ from: 'Today', text: 'No rain today.' }, 'r3', null, mark('big-channel'))}</>}
                {open.id === 'prince' && <>{bubble({ text: 'Hello dear, I am a prince. I have 40 million dollars in gold. I only need $200 for the taxi.' }, 'p1')}<li className={`lt-warn${mark('the-prince')}`}><b>You do not know this person.</b> He wrote to 500 people today. Do not send money.<button type="button" onClick={() => { setBlocked(true); setRoom('grandmother'); }}>Block the prince</button></li></>}
              </ul>
              {open.id === 'grandmother' ? (
                <form className={`lt-write${mark('first-letter')}`} onSubmit={(e) => { e.preventDefault(); send(); }}>
                  <label className="hidden" htmlFor="lt-text">Your letter</label><input id="lt-text" value={text} maxLength={140} placeholder="Write a letter" onChange={(e) => setText(e.target.value)} /><button type="submit">Send</button>
                </form>
              ) : <p className="lt-only">{open.id === 'rain' ? 'Only the old man can write here.' : open.id === 'uncles' ? 'You can only read. There are enough uncles.' : 'You did not answer him. Good.'}</p>}
            </section>
          </div>
          {has('burning-room') && <section className={`lt-safe${mark('burning-room')}`}><h3>Your letters wait for 30 days</h3><p>Each one lies in two places, until the other phone has it. Then we throw it away.</p></section>}
          {has('million-lines') && <section className={`lt-old${mark('million-lines')}`}><svg viewBox="0 0 40 64" width="40" height="64" aria-hidden="true"><rect x="4" y="2" width="32" height="60" rx="8" fill="#5b3a2e" /><rect x="9" y="9" width="22" height="18" rx="2" fill="#cfe0a8" /><path d="M12 14h12M12 19h8" stroke="#4d5e2a" strokeWidth="2" /><g fill="#f3dcc0">{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <rect key={i} x={9 + (i % 3) * 8} y={33 + Math.floor(i / 3) * 8} width="6" height="5" rx="1.500" />)}</g></svg><div><h3>Also on your old phone</h3><p>It has buttons, and its battery lives for a week. {name} works on it, day and night.</p></div></section>}
          <footer><b>{name}</b><p>An invented app from a game. Your letters stay on this page. Please call your real grandmother.</p></footer>
        </>}
      </div>
    </div>
  );
}
