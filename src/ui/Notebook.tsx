import { useEffect, useMemo, useState } from 'react';
import { CHALLENGES } from '../content/challenges';
import { alsoIn, NOTEBOOK } from '../content/notebook';
import { findChapter, taleOf } from '../content/tales';
import { openChapter, solvedAnywhere } from '../state/store';
import { openedNotebook } from '../visits';

/** Everything that the player learned, to look up again. Chapters that are not solved yet only show their place. */
export function Notebook() {
  const [solved] = useState(solvedAnywhere);
  const [text, setText] = useState('');
  useEffect(() => { openedNotebook(); }, []);
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const groups = useMemo(() => NOTEBOOK.map(({ title, notes }) => {
    const all = Object.entries(notes).map(([id, note]) => ({ note, chapter: findChapter(id)!, n: CHALLENGES.findIndex((c) => c.id === id) + 1 }));
    return { title, mine: all.filter((x) => solved.includes(x.chapter.id)), rest: all.filter((x) => !solved.includes(x.chapter.id)) };
  }), [solved]);
  const have = groups.reduce((sum, g) => sum + g.mine.length, 0);
  const found = groups.map((g) => ({ ...g, mine: g.mine.filter(({ note: n, chapter: c }) => {
    const all = [n.name, n.see, n.why, n.helped, c.title, c.lesson].join(' ').toLowerCase();
    return words.every((w) => all.includes(w));
  }) })).filter((g) => (words.length ? g.mine.length : true));
  return (
    <div className="notebook">
      <p>{have === 0 ? 'Your notebook is empty. Each chapter that you solve in the pineapple story puts one card in it.' : 'What you learned in the pineapple story. Look here when you see the same problem at work.'}</p>
      <div className="notebook-top">
        <p className="notebook-count"><span><b>{have} of {CHALLENGES.length}</b> cards</span><progress max={CHALLENGES.length} value={have} aria-label="Cards in your notebook" /></p>
        {have > 3 && <input type="search" value={text} onChange={(e) => setText(e.target.value)} aria-label="Find a card" placeholder="What do you see? For example: slow" />}
      </div>
      {words.length > 0 && found.length === 0 && <p role="status">None of your cards has these words.</p>}
      {found.map((g) => (
        <section key={g.title} aria-label={g.title}>
          <h3>{g.title}</h3>
          <div className="notes">
            {g.mine.map(({ note, chapter: c, n }) => {
              const also = alsoIn(c, solved);
              return (
                <article key={c.id} className="learned">
                  <h4>{note.name}</h4>
                  <dl><dt>You see</dt><dd>{note.see}</dd><dt>Why</dt><dd>{note.why}</dd><dt>What helped</dt><dd>{note.helped}</dd></dl>
                  <details><summary>Read the lesson</summary><p>{c.lesson}</p></details>
                  {also.length > 0 && <p className="quiet">You used it again in {also.map((x) => `${taleOf(x).shop}, "${x.title}"`).join(' and ')}.</p>}
                  <button className="link" onClick={() => openChapter(c.id)}>Play chapter {n} again: {c.title}</button>
                </article>
              );
            })}
            {words.length === 0 && g.rest.length > 0 && <ul className="note-places" aria-label="Not solved yet">{g.rest.map(({ n }) => <li key={n}>Chapter {n}</li>)}</ul>}
          </div>
        </section>
      ))}
    </div>
  );
}
