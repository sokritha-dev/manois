import '@fontsource-variable/onest';
import '@xyflow/react/dist/base.css';
import { lazy, StrictMode, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { Landing } from './landing/Landing';
import { resume, useStore } from './state/store';
import { visit } from './visits';
import { DRAWING, Loader, type LoaderStage } from './ui/Loader';

// The front page does not wait for the playground.
const load = () => import('./ui/App');
const App = lazy(() => load().then((m) => ({ default: m.App })));

/** Old links said #playground. */
const isJourney = () => location.hash === '#journey' || location.hash === '#playground';

/** The front page and the journey are two views of one page. The address decides which one shows. */
/** Nothing is opened or saved until someone starts, so a visit to the front page leaves no trace. */
function enter() {
  const { design, challenge } = useStore.getState();
  if (!challenge && design.nodes.length === 0) resume();
}
if (isJourney()) enter();

/** The playground is built when the word is written, because that work would make the drawing jump. The word stays a moment, and then the page opens. */
const TIMES = { boot: DRAWING.written - DRAWING.covered + 30, in: DRAWING.written + 30, hold: 220, out: DRAWING.opens };

/** Set in index.html, before anything shows: a refresh, or a direct way into the playground. */
const booting = document.documentElement.classList.contains('booting');
if (booting && isJourney()) void load();

function Ready({ then }: { then: () => void }) {
  useEffect(then, [then]);
  return null;
}

function Root() {
  const [playing, setPlaying] = useState(isJourney());
  /** Where the way into the playground is. Null: there, or never left. */
  const [stage, setStage] = useState<Exclude<LoaderStage, 'wait'> | null>(booting ? 'boot' : null);
  const [ready, setReady] = useState(!isJourney());
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    let was = isJourney();
    const read = () => {
      const now = isJourney();
      if (now === was) return;
      was = now;
      if (now) {
        void load();
        enter();
      }
      setReady(false);
      setSeen(false);
      setStage(now ? 'in' : null);
      setPlaying(now);
    };
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);
  useEffect(() => {
    const next = { boot: () => setStage('hold'), in: () => setStage('hold'), hold: () => setSeen(true), out: () => setStage(null) };
    if (!stage) return;
    // Without movement there is nothing to wait for.
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(next[stage], still ? 300 : TIMES[stage]);
    return () => clearTimeout(timer);
  }, [stage]);
  // The page opens when the word was seen and the playground is there.
  useEffect(() => {
    if (stage === 'hold' && ready && seen) setStage('out');
  }, [stage, ready, seen]);
  /** The front page stays until the word is written over it. */
  const inside = playing && stage !== 'in' && stage !== 'boot';
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('playing', inside);
    if (inside) scrollTo(0, 0);
  }, [inside]);
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('arriving', stage !== null);
    document.documentElement.classList.remove('booting');
  }, [stage]);
  const tale = useStore((s) => s.progress.tale);
  useEffect(() => visit(playing ? tale : null), [playing, tale]);
  const [arrived] = useState(() => () => setReady(true));
  return (
    <>
      {inside ? <Suspense fallback={stage ? null : <Loader stage="wait" />}><App /><Ready then={arrived} /></Suspense> : playing && stage === 'boot' ? null : <Landing />}
      {stage && <Loader stage={stage} />}
    </>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>);
