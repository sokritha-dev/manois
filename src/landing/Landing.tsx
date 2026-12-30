import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { CHALLENGES, STAGES, type Level, type TaleId } from '../content/challenges';
import { makeNode } from '../engine/catalog';
import type { Design } from '../engine/types';
import { taleOf, TALES } from '../content/tales';
import { Marquee } from '../shop/Posters';
import { AlbumSign } from '../shop/Scenes';
import { Helmet } from '../shop/City';
import { Postbox } from '../shop/Postbox';
import { Site } from '../shop/Site';
import { Shop } from '../shop/Shop';
import { companyFrom } from '../state/company';
import { DEFAULT_NAME, loadProgress, TALE_IDS, type Progress } from '../state/progress';
import { currentChapter, openTale, resume, useStore } from '../state/store';
import { Building } from '../ui/Building';
import { Brand, Logo } from '../ui/Logo';
import { OwnerArt, OwnerEditor } from '../ui/Owner';
import { count, money } from '../ui/format';
import { Scene, useLiveDesign } from './Scene';
import { feelingIn, moodOf, SMALL_TALK, useSteady, useTalk } from './talk';
import { Security } from './Security';
import './landing.css';

const go = () => {
  resume();
  location.hash = 'journey';
};

/** Opens one story, at the place where it was left. */
const goTo = (tale: TaleId) => {
  openTale(tale);
  location.hash = 'journey';
};
const placeIn = (p: Progress) => {
  const chapter = currentChapter(p);
  return chapter ? `chapter ${taleOf(chapter).chapters.indexOf(chapter) + 1}` : 'your business';
};

/** Every story has its own progress. All of them are shown, so that nobody thinks that opening one has deleted another. */
function OtherStories() {
  const now = useStore((s) => s.progress);
  const others = useMemo(() => TALE_IDS.filter((t) => t !== now.tale).map((t) => loadProgress(t)), [now.tale]);
  return others.map((p) => {
    const begun = p.solved.length > 0 || p.chapter !== null;
    if (!begun && p.tale !== 'pinego') return null;
    return <button key={p.tale} className="other-story" onClick={() => goTo(p.tale)}>{begun ? `Continue ${p.name}, ${placeIn(p)}` : 'Start with a pineapple stall'}</button>;
  });
}

/** The one way in. For someone who has been here before, it leads back to their company. */
function Start({ long }: { long?: boolean }) {
  const progress = useStore((s) => s.progress);
  const known = progress.solved.length > 0 || progress.name !== TALES[progress.tale].shop || progress.tale !== 'pinego';
  if (!known) return <button className="solid" onClick={go}>{long ? 'Start with a pineapple stall' : 'Start'}</button>;
  return <button className="solid" onClick={go}>{long ? `Continue ${progress.name}, ${placeIn(progress)}` : 'Continue'}</button>;
}

function WelcomeBack() {
  const progress = useStore((s) => s.progress);
  if (progress.solved.length === 0) return null;
  const company = companyFrom(progress);
  return <p className="back"><span className="portrait"><OwnerArt owner={progress.owner} /></span><span><b>{progress.name}</b> is open. {company.customers.toLocaleString('en-US')} customers, {money(company.profit)} profit a month.</span></p>;
}

function heroDesign(rps: number): Design {
  return {
    nodes: [
      makeNode('users', 'h-users', 0, 2, { rps, readPct: 92 }), makeNode('lb', 'h-lb', 1, 2),
      makeNode('server', 'h-app', 1, 1, { copies: 2 }, 'Servers'), makeNode('cache', 'h-cache', 1, 0, { size: 5000 }), makeNode('db', 'h-db', 2, 1),
    ],
    edges: [['h-users', 'h-lb'], ['h-lb', 'h-app'], ['h-app', 'h-cache'], ['h-app', 'h-db']].map(([from, to]) => ({ id: `${from}-${to}`, from, to })),
  };
}

function Hero() {
  const [slider, setSlider] = useState(690);
  const rps = Math.round(10000 ** (slider / 1000));
  const design = useMemo(() => heroDesign(rps), [rps]);
  const live = useLiveDesign(design);
  const recent = live.sim.history.slice(-3);
  const mood = useSteady(moodOf(recent));
  const says = useTalk(SMALL_TALK[mood], feelingIn(mood), live.seen);
  const ok = recent.reduce((a, s) => a + s.okRps, 0);
  const lost = recent.reduce((a, s) => a + s.failedRps, 0);
  const failing = ok + lost ? lost / (ok + lost) : 0;
  const last = recent[recent.length - 1];
  const words = failing > 0.9 ? 'It is down. Nobody gets an answer.'
    : failing > 0.02 ? `${Math.round(failing * 100)} of 100 people see an error.`
      : last && last.p95 > 250 ? 'Still up, but everyone is waiting.' : 'Everyone gets a quick answer.';
  return (
    <section className={`hero${failing > 0.9 ? ' cracked down' : failing > 0.02 ? ' cracked' : ''}`}>
      <h1><span className="w1">Break</span> <span className="w2">it</span> here, <span className="nw">not in production.</span></h1>
      <div className="hero-text">
        <p>Learn system design by playing. Start a small business, build the system behind its website, and keep it running while the whole country shows up.</p>
        <div className="go"><Start long /><OtherStories /></div>
        <WelcomeBack />
      </div>
      <Scene design={design} live={live} label="A small web system running live" view="-345 -48 560 380" says={says} />
      <div className="dare">
        <label htmlFor="crowd">How many people show up?</label>
        <input id="crowd" type="range" min={250} max={1000} value={slider} style={{ '--at': `${(slider - 250) / 7.5}%` } as CSSProperties} onChange={(e) => setSlider(Number(e.target.value))} aria-valuetext={`${rps} requests per second`} />
        <p><b>{count(rps)}</b> requests a second</p>
        <strong role="status">{words}</strong>
      </div>
    </section>
  );
}

const LEVELS: { title: string; level: Level; text: string }[] = [
  { title: 'New to this', level: 'Beginner', text: 'It starts with one page on a one-dollar host. You will know what a load balancer is, because your stall needed one.' },
  { title: 'Building things', level: 'Intermediate', text: 'Every chapter has a goal and a budget. What you do not spend on servers is your profit.' },
  { title: 'Seen it all', level: 'Advanced', text: 'Retry storms, failover, sharding, circuit breakers, AI and web3, on an engine checked against queueing theory.' },
];
const lastChapter = (stage: number) => CHALLENGES.findLastIndex((c) => c.stage === stage);

/** The company grows while you scroll: its website and its building stay in view, and change with each stage. */
function StoryScroll() {
  const [stage, setStage] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const watch = new IntersectionObserver((seen) => {
      for (const e of seen) if (e.isIntersecting) setStage(Number((e.target as HTMLElement).dataset.stage));
    }, { rootMargin: '-62% 0px -37% 0px' });
    for (const item of list.current?.children ?? []) watch.observe(item);
    return () => watch.disconnect();
  }, []);
  return (
    <div className="story-scroll">
      <div className="story-view">
        <div className="site-frame" aria-hidden="true" inert><div className="site-page"><Shop key={stage} name={DEFAULT_NAME} chapter={lastChapter(stage)} show={false} /></div></div>
        <div className="story-building" key={stage} aria-hidden="true"><Building stage={stage} /></div>
      </div>
      <ol ref={list}>
        {STAGES.map((s, i) => {
          const chapter = CHALLENGES[lastChapter(i)];
          return (
            <li key={s.name} data-stage={i} className={i === stage ? 'now' : ''}>
              <h3>{s.name}</h3>
              <p>{s.about}</p>
              <dl><div><dt>Customers</dt><dd>{count(chapter.customers)}</dd></div><div><dt>Sales a month</dt><dd>${count(chapter.income)}</dd></div></dl>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** One entry for each big site. A new story needs one more entry here, and its colours in landing.css. */
const BIG_SITES: { tale: TaleId; title: string; text: string; open: string; sign: ReactNode }[] = [
  {
    tale: 'netkon', title: 'NetKon, the film company', open: 'Open the cinema', sign: <Marquee />,
    text: 'You begin in 1998 with a room full of discs, and end in 2025 with films in many sizes, a front door for a thousand kinds of screens, and a button that knows what you like. Its problems happened at Netflix.',
  },
  {
    tale: 'friendbook', title: 'FriendBook, the website for friends', open: 'Open the student room', sign: <AlbumSign />,
    text: 'You begin in 2004 with one small computer in a student room. Then come the news of all friends, the chat, a mountain of photos, a star with two million followers, and the day when one wrong command makes you disappear. Its problems happened at Facebook.',
  },
  {
    tale: 'dopme', title: 'DopMe, the motorbike taxi app', open: 'Start the motorbike', sign: <Helmet />,
    text: 'You begin in 2010 with one uncle, one motorbike and one button. Then come the rain, two people for the same driver, a bank that is too slow, a dark building, New Year\'s Eve, and drivers who never move. Its problems happened at Uber and Grab.',
  },
  {
    tale: 'letterbox', title: 'LetterBox, the app for messages', open: 'Write the first letter', sign: <Postbox />,
    text: 'You begin in 2009 with one letter to your grandmother. Then come phones that are off, a letter that disappears in a lift, sixty uncles at midnight, a man who reads your letters, a rumour, and a prince with too much gold. Its problems happened at WhatsApp and Telegram.',
  },
];

/** One site at a time. The row of names changes it, and so does a swipe, because the sites lie next to each other in a row that scrolls. */
function BigSites() {
  const now = useStore((s) => s.progress);
  const track = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const saved = useMemo(() => BIG_SITES.map(({ tale }) => (now.tale === tale ? now : loadProgress(tale))), [now]);
  // Somebody who is in the middle of a story sees that one first.
  const [shown, setShown] = useState(() => Math.max(0, BIG_SITES.some((x) => x.tale === now.tale) ? BIG_SITES.findIndex((x) => x.tale === now.tale) : saved.findIndex((p) => p.solved.length > 0)));
  const first = useRef(shown);
  useLayoutEffect(() => {
    const row = track.current;
    if (!row) return;
    row.scrollTo({ left: first.current * row.clientWidth, behavior: 'instant' });
  }, []);
  // On a phone the row of names is longer than the screen.
  useEffect(() => {
    const row = tabs.current;
    const tab = row?.children[shown] as HTMLElement | undefined;
    if (row && tab) row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2 });
  }, [shown]);
  // A chosen site stays chosen until somebody moves the row with a finger or a wheel. When something stops the slide, the row still has to arrive.
  const target = useRef<number | null>(null);
  const settled = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(settled.current), []);
  const arrive = () => {
    clearTimeout(settled.current);
    settled.current = setTimeout(() => {
      const row = track.current;
      if (row && target.current !== null && Math.abs(row.scrollLeft - target.current * row.clientWidth) > 1) row.scrollTo({ left: target.current * row.clientWidth, behavior: 'instant' });
    }, 180);
  };
  const byHand = () => { target.current = null; };
  const choose = (i: number) => {
    const row = track.current;
    target.current = i;
    setShown(i);
    row?.scrollTo({ left: i * row.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    arrive();
  };
  const onScroll = () => {
    const row = track.current;
    if (!row?.clientWidth) return;
    if (target.current !== null) return arrive();
    setShown(Math.min(BIG_SITES.length - 1, Math.max(0, Math.round(row.scrollLeft / row.clientWidth))));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const last = BIG_SITES.length - 1;
    const to = { ArrowRight: shown === last ? 0 : shown + 1, ArrowLeft: shown === 0 ? last : shown - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    choose(to);
    (tabs.current?.children[to] as HTMLElement).focus({ preventScroll: true });
  };
  return (
    <section className="big-sites" id="big-sites">
      <div className="big-head">
        <h2>Build the sites you use every day.</h2>
        <p>How does a small website become a giant? Begin on its first day, and solve the problems that a real company had, year by year. After each chapter, you read what they really did. At the end, you see your design next to theirs, and how to build a small one yourself.</p>
        <p className="next-sites">More big sites are on the way.</p>
      </div>
      <div className="site-tabs" role="tablist" aria-label="Big sites" ref={tabs} onKeyDown={onKeyDown}>
        {BIG_SITES.map(({ tale, sign }, i) => (
          <button key={tale} id={`tab-${tale}`} type="button" role="tab" aria-selected={i === shown} aria-controls={`site-${tale}`} tabIndex={i === shown ? 0 : -1} className={`site-${tale}`} onClick={() => choose(i)}>
            {sign}<span><b>{TALES[tale].shop}</b><small>{saved[i].solved.length > 0 ? `${saved[i].solved.length} of ${TALES[tale].chapters.length} solved` : `${TALES[tale].chapters.length} chapters`}</small></span>
          </button>
        ))}
      </div>
      <div className="site-track" ref={track} onScroll={onScroll} onTouchStart={byHand} onWheel={(e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) byHand(); }}>
      {BIG_SITES.map(({ tale, title, text, open }, i) => {
        const { chapters, shop, note } = TALES[tale];
        const mine = saved[i];
        return (
          <article key={tale} id={`site-${tale}`} role="tabpanel" aria-labelledby={`tab-${tale}`} inert={i !== shown} className={`big-site site-${tale}`}>
            <div className="site-words">
              <h3>{title}</h3>
              <p>{text}</p>
              <button className="solid" onClick={() => goTo(tale)}>{mine.solved.length > 0 ? `Continue with ${placeIn(mine)}` : open}</button>
              <p className="small">{chapters.length} chapters. {note}</p>
            </div>
            <div className="site-frame" aria-hidden="true" inert><div className="site-page"><Site tale={tale} name={shop} chapter={chapters.length - 2} /></div></div>
            <ol className="years">{chapters.map((c) => <li key={c.id}><b>{c.year}</b>{c.title}</li>)}</ol>
          </article>
        );
      })}
      </div>
    </section>
  );
}

export function Landing() {
  useEffect(() => {
    if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
  return (
    <div className="landing">
      <header>
        <a className="brand" href="#home"><Logo /><Brand /></a>
        <nav aria-label="Main"><a href="#company">Story</a><a href="#security">Security</a><a href="#chapters">Chapters</a><a href="#big-sites">Big sites</a><Start /></nav>
      </header>
      <main>
        <Hero />
        <section className="growth" id="company">
          <OwnerEditor>
            <h2>Start with a basket of pineapples.</h2>
            <p>This is you, the owner. Pick your country, face, hair and clothes, and the same picture follows you into the playground.</p>
          </OwnerEditor>
          <p className="growth-next">Every chapter adds something to your website: photos, accounts, payments, a delivery map, an assistant that thinks for itself, and in the end a club card on a blockchain. Each one brings customers, and a new way to fail.</p>
          <StoryScroll />
        </section>
        <Security />
        <section className="chapters" id="chapters">
          <h2>{CHALLENGES.length} ways to fail.</h2>
          <div className="levels-band">
            {LEVELS.map(({ title, level, text }) => (
              <div key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
                <ol>{CHALLENGES.map((c, i) => c.level === level && <li key={c.id} value={i + 1}><span>{i + 1}</span>{c.title}</li>)}</ol>
              </div>
            ))}
          </div>
        </section>
        <BigSites />
      </main>
      <footer>
        <h2>What would break first in yours?</h2>
        <div className="last"><Start long /><p>Runs in your browser and remembers your progress. No account needed.{import.meta.env.MODE !== 'single' && <> <a href="./system-design-words/">All the words, explained simply</a></>}</p></div>
        <div className="street" aria-hidden="true">{STAGES.map((s, i) => <Building key={s.name} stage={i} />)}</div>
      </footer>
    </div>
  );
}
