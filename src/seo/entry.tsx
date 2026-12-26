import '@fontsource-variable/onest';
import '../styles.css';
import { renderToString } from 'react-dom/server';
import { Landing } from '../landing/Landing';
import { HOME, homeFacts, WORDS, WORDS_PATH, wordsFacts } from './site';
import { WordsPage } from './WordsPage';

/** Every page with a text of its own. The build script writes them as plain HTML. */
export const pages = (site: string) => [
  // The empty anchor lets the style sheet hide the front page when the address already says #journey.
  { path: '', ...HOME, facts: homeFacts(site), body: `<i id="journey"></i>${renderToString(<Landing />)}`, app: true },
  { path: WORDS_PATH, ...WORDS, facts: wordsFacts(site), body: renderToString(<WordsPage />), app: false },
];
