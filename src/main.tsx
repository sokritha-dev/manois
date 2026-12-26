import '@fontsource-variable/onest';
import '@xyflow/react/dist/base.css';
import { lazy, StrictMode, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { Landing } from './landing/Landing';
import { resume, useStore } from './state/store';

// The front page does not wait for the playground.
const App = lazy(() => import('./ui/App').then((m) => ({ default: m.App })));

/** Old links said #playground. */
const isJourney = () => location.hash === '#journey' || location.hash === '#playground';

/** The front page and the journey are two views of one page. The address decides which one shows. */
/** Nothing is opened or saved until someone starts, so a visit to the front page leaves no trace. */
function enter() {
  const { design, challenge } = useStore.getState();
  if (!challenge && design.nodes.length === 0) resume();
}
if (isJourney()) enter();

function Root() {
  const [playing, setPlaying] = useState(isJourney());
  useEffect(() => {
    const read = () => {
      if (isJourney()) enter();
      setPlaying(isJourney());
    };
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('playing', playing);
    if (playing) scrollTo(0, 0);
  }, [playing]);
  return playing ? <Suspense><App /></Suspense> : <Landing />;
}

createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>);
