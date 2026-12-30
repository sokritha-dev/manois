import { useEffect, useRef, useState } from 'react';
import { FRIENDS } from '../content/friends';
import { DEFAULT_OWNER, type Owner } from '../content/owner';
import { OwnerArt } from '../ui/Owner';
import { AlbumSign, Scene, type SceneName } from './Scenes';
import { address } from './Shop';
import type { SiteProps } from './Site';
import './shop.css';
import './album.css';

interface Person { name: string; look: Owner; about: string }
const face = (look: Partial<Owner>): Owner => ({ ...DEFAULT_OWNER, ...look });
const PEOPLE = {
  sophea: { name: 'Sophea', about: 'Second year, biology. Likes cats, and sleeping cats even more.', look: face({ gender: 1, face: 1, hair: 3, skin: 2, clothes: 7, clothesColour: 1 }) },
  dara: { name: 'Dara', about: 'Plays football every Friday, also in the rain.', look: face({ gender: 0, face: 0, hair: 1, skin: 3, clothes: 1, clothesColour: 2 }) },
  maya: { name: 'Maya', about: 'Singer. On a train right now.', look: face({ gender: 1, face: 2, hair: 5, skin: 4, hairColour: 2, clothes: 3, clothesColour: 3, extra: 6, extraColour: 1 }) },
  tom: { name: 'Tom', about: 'Cooks, and takes a photo before he eats.', look: face({ gender: 0, face: 3, hair: 0, skin: 0, hairColour: 3, clothes: 4, clothesColour: 4, extra: 1 }) },
  lina: { name: 'Lina', about: 'Became an aunt this year.', look: face({ gender: 1, face: 5, hair: 6, skin: 1, hairColour: 5, clothes: 7, clothesColour: 0 }) },
  ken: { name: 'Ken', about: 'Studied with you in the first class.', look: face({ gender: 0, face: 7, hair: 5, skin: 1, clothes: 6, clothesColour: 1 }) },
  rosa: { name: 'Rosa', about: 'Sings in the bus.', look: face({ gender: 1, face: 3, hair: 4, skin: 5, clothes: 1, clothesColour: 4, extra: 6, extraColour: 1 }) },
} satisfies Record<string, Person>;
type Who = keyof typeof PEOPLE;

interface Post { id: string; who: Who; when: string; text: string; photo?: SceneName; likes: number; close: number }
const NEWS: Post[] = [
  { id: 'lunch', who: 'tom', when: 'just now', text: 'Lunch. I made it myself.', photo: 'lunch', likes: 3, close: 3 },
  { id: 'goal', who: 'dara', when: '20 minutes ago', text: 'We lost 7 to 1. But look at this one.', photo: 'football', likes: 18, close: 2 },
  { id: 'baby', who: 'lina', when: '2 hours ago', text: 'She is here! Everybody is well. We did not sleep.', photo: 'baby', likes: 214, close: 1 },
];
const ANSWERS = ['I am here! What is new?', 'Haha, yes.', 'Wait, my cat is on the keyboard.', 'See you on Friday then.'];
const HELLO: Record<string, string> = { English: 'What did you do today?', 'ខ្មែរ': 'ថ្ងៃនេះអ្នកធ្វើអ្វីខ្លះ?', 'Español': '¿Qué hiciste hoy?', '日本語': '今日は何をしましたか？' };

const Face = ({ who, size = 44 }: { who: Who; size?: number }) => <span className="fb-face" style={{ width: size, height: size }}><OwnerArt owner={PEOPLE[who].look} view="head" /></span>;

/** The website for friends. Each chapter adds one feature to it, and a message only arrives when the system behind it works. */
export function Album({ name, chapter, show, weather }: SiteProps) {
  const newest = FRIENDS[chapter].id;
  const has = (id: string) => FRIENDS.findIndex((c) => c.id === id) <= chapter;
  const mark = (id: string) => (show && id === newest ? ' new' : '');
  const page = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [draft, setDraft] = useState('');
  const [mine, setMine] = useState<string[]>([]);
  const [state, setState] = useState<'' | 'waiting' | 'lost'>('');
  const [liked, setLiked] = useState<string[]>([]);
  const [asked, setAsked] = useState<string[]>([]);
  const [chat, setChat] = useState<{ me: boolean; text: string }[]>([{ me: false, text: 'Hello! Are you there?' }]);
  const [language, setLanguage] = useState('English');
  const [best, setBest] = useState(true);
  const [safe, setSafe] = useState(false);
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
  const works = (then: (fine: boolean) => void) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => then(Math.random() < (weather?.orders ?? 1)), Math.min(3000, 250 + (weather?.p95 ?? 100)));
  };
  const write = () => {
    const text = draft.trim();
    if (!text) return;
    setState('waiting');
    works((fine) => {
      setState(fine ? '' : 'lost');
      if (fine) { setMine((all) => [text, ...all].slice(0, 3)); setDraft(''); }
    });
  };
  const say = () => {
    const turn = chat.filter((m) => m.me).length;
    setChat((all) => [...all, { me: true, text: ['Yes! I am here.', 'Did you see the photo of Lina?', 'Football on Friday?', 'Good night!'][turn % 4] }].slice(-5));
    works((fine) => setChat((all) => [...all, { me: false, text: fine ? ANSWERS[turn % ANSWERS.length] : 'Your message did not arrive.' }].slice(-5)));
  };
  const toggle = (id: string, set: typeof setLiked) => set((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]));

  const url = address(name);
  const down = weather !== undefined && weather.page < 0.4;
  const feed = has('friends-news');
  const ranked = has('what-first') && best ? [...NEWS].sort((a, b) => a.close - b.close) : NEWS;
  const writer = (
    <form className={`fb-write${mark('many-schools')}`} onSubmit={(e) => { e.preventDefault(); write(); }}>
      <label htmlFor={`write-${chapter}`}>{feed ? HELLO[language] : 'Write something on the page of Sophea'}</label>
      <div><input id={`write-${chapter}`} value={draft} maxLength={80} onChange={(e) => setDraft(e.target.value)} placeholder={feed ? 'I found my keys again' : 'See you in the library?'} /><button type="submit" disabled={state === 'waiting'}>{state === 'waiting' ? 'One moment' : 'Write it'}</button></div>
      {state === 'lost' && <p role="status">That did not work. Please try again.</p>}
    </form>
  );
  return (
    <div className="shop album">
      <div className="address"><span className="lights" aria-hidden="true"><i /><i /><i /></span><span className="url"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z" /></svg>{url}</span></div>
      <div className="page" ref={page} tabIndex={-1}>
        {down ? <div className="broken" role="alert"><b>This page is not working</b><p>{url} did not send an answer. Try again later.</p><code>Error 503</code></div> : <>
          <header>
            <a className="logo" href="#top" onClick={(e) => { e.preventDefault(); page.current?.scrollTo({ top: 0, behavior: 'smooth' }); }}><AlbumSign />{name}</a>
            {has('far-away') && <label className={`fb-speaks${mark('far-away')}`}><span className="hidden">Language</span><select value={language} onChange={(e) => setLanguage(e.target.value)}>{Object.keys(HELLO).map((x) => <option key={x}>{x}</option>)}</select></label>}
          </header>
          {has('open-door') && <section className={`fb-join${mark('open-door')}`}><p><b>Everybody may join.</b> You do not need to be a student. You only need to be 13 or older.</p></section>}
          {has('lost-name') && <section className={`fb-safe${mark('lost-name')}`}><p><b>There was a big storm in your city.</b> {safe ? 'Your friends know now that you are safe.' : 'Tell your friends that you are safe.'}</p><button type="button" aria-pressed={safe} onClick={() => setSafe(!safe)}>{safe ? 'You are safe' : 'I am safe'}</button></section>}
          <div className="fb-spread">
            <div className="fb-main">
              {!feed && (
                <section className={`fb-me${mark('one-school')}`}>
                  <Face who="sophea" size={112} />
                  <div><h2>{PEOPLE.sophea.name}</h2><p>{PEOPLE.sophea.about}</p><dl><div><dt>Friends</dt><dd>{has('many-schools') ? 148 : 31}</dd></div><div><dt>School</dt><dd>{has('many-schools') ? 'One of thirty' : 'The only one'}</dd></div></dl></div>
                </section>
              )}
              {!has('same-profiles') && <section className="fb-school"><h3>At your school</h3><ul>{(['dara', 'tom', 'lina', 'ken'] as const).map((who) => <li key={who}><Face who={who} size={58} />{PEOPLE[who].name}</li>)}</ul></section>}
              {has('many-schools') && writer}
              {mine.map((text, i) => <article key={`${text}${i}`} className="fb-note fb-mine"><p>{text}</p><small>You, just now</small></article>)}
              {has('many-schools') && !feed && <div className="fb-notes">
                <article className="fb-note"><p>Your cat walked over my homework. My professor liked it.</p><small>Dara, yesterday</small></article>
                <article className="fb-note"><p>Happy birthday! There is still some cake.</p><small>Tom, on Tuesday</small></article>
              </div>}
              {feed && (
                <section className={`fb-news${mark('friends-news')}`}>
                  <div className="fb-news-head"><h3>What is new</h3>
                    {has('what-first') && <div className={`fb-order${mark('what-first')}`} role="group" aria-label="Order"><button type="button" aria-pressed={best} onClick={() => setBest(true)}>Best friends first</button><button type="button" aria-pressed={!best} onClick={() => setBest(false)}>Newest first</button></div>}
                  </div>
                  {has('the-star') && (
                    <article className={`fb-post fb-star${mark('the-star')}`}>
                      <Face who="maya" />
                      <div><p className="fb-by"><b>Maya</b>{has('fake-people') && <span className={`fb-real${mark('fake-people')}`} title="This is really her"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 1l2.400 2 3.100-.3.7 3 2.600 1.700L17.600 10l1.200 2.900-2.600 1.700-.7 3-3.100-.3L10 19l-2.400-1.700-3.100.3-.7-3-2.600-1.700L2.400 10 1.200 7.400l2.600-1.700.7-3 3.100.3z" fill="#7a5bb0" /><path d="M6.200 10.200l2.600 2.500 5-5.200" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>Really her</span>}<small>{asked.includes('maya') ? '2,000,001' : '2,000,000'} followers</small></p><p>Good morning.</p>
                        <button type="button" className="quiet" aria-pressed={asked.includes('maya')} onClick={() => toggle('maya', setAsked)}>{asked.includes('maya') ? 'You follow her' : 'Follow'}</button></div>
                    </article>
                  )}
                  {ranked.map((p) => (
                    <article key={p.id} className="fb-post">
                      <Face who={p.who} />
                      <div><p className="fb-by"><b>{PEOPLE[p.who].name}</b><small>{p.when}</small></p><p>{p.text}</p>{p.photo && <Scene name={p.photo} />}
                        <button type="button" className="quiet" aria-pressed={liked.includes(p.id)} onClick={() => toggle(p.id, setLiked)}>{liked.includes(p.id) ? 'You like this' : 'I like this'}, {p.likes + (liked.includes(p.id) ? 1 : 0)}</button></div>
                    </article>
                  ))}
                </section>
              )}
              {has('first-photos') && <section className={`fb-photos${mark('first-photos')}`}><h3>{feed ? 'Your photos' : 'Photos of Sophea'}</h3><ul>{(['cake', 'sea', 'cat', 'football'] as const).map((x) => <li key={x}><Scene name={x} /></li>)}</ul></section>}
            </div>
            {has('same-profiles') && (
              <div className="fb-aside">
                {has('say-hello') && <section className={`fb-chat${mark('say-hello')}`}><h3><Face who="sophea" size={30} />Sophea <i>is here</i></h3><ul aria-live="polite">{chat.map((m, i) => <li key={i} className={m.me ? 'fb-me-said' : ''}>{m.text}</li>)}</ul><button type="button" onClick={say}>Answer her</button></section>}
                {has('photo-mountain') && <section className={`fb-memory${mark('photo-mountain')}`}><h3>Three years ago today</h3><Scene name="sea" /><p>You were at the sea with Dara. He forgot the towels.</p></section>}
                {has('friend-map') && <section className={`fb-maybe${mark('friend-map')}`}><h3>Do you know them?</h3><ul>{([['ken', 6], ['rosa', 3]] as const).map(([who, n]) => <li key={who}><Face who={who} size={38} /><span><b>{PEOPLE[who].name}</b><small>{n} of your friends do</small></span><button type="button" className="quiet" aria-pressed={asked.includes(who)} onClick={() => toggle(who, setAsked)}>{asked.includes(who) ? 'Asked' : 'Yes'}</button></li>)}</ul></section>}
                {has('all-at-once') && <section className={`fb-talk${mark('all-at-once')}`}><h3>Everybody is talking about</h3><ol><li>The football game yesterday</li><li>The big rain</li><li>A cat that opened a door</li></ol></section>}
                <section className={`fb-popular${mark('same-profiles')}`}><h3>Popular today</h3><ul>{(['sophea', 'dara', 'tom'] as const).map((who) => <li key={who}><Face who={who} size={38} /><span><b>{PEOPLE[who].name}</b><small>{PEOPLE[who].about}</small></span></li>)}</ul></section>
              </div>
            )}
          </div>
          <footer><b>{name}</b><p>An invented website from a game. The people on it are drawings.</p>{has('the-repair') && <p className={`works${mark('the-repair')}`}><i />{weather && weather.orders < 0.9 ? 'We have a problem, and we are working on it.' : 'Everything works.'}</p>}</footer>
        </>}
      </div>
    </div>
  );
}
