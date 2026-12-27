import { useMemo, useState } from 'react';
import type { Challenge } from '../content/challenges';
import { taleOf } from '../content/tales';
import { newWords, pieces } from '../content/words';

/** A text in which every technical word can be pressed to read what it means. */
export function Plain({ children }: { children: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const parts = useMemo(() => pieces(children), [children]);
  return parts.map((p, i) => typeof p === 'string' ? p : (
    <span key={i}>
      <button type="button" className="term" aria-expanded={open === p.term} onClick={() => setOpen(open === p.term ? null : p.term)}>{p.said}</button>
      {open === p.term && <span className="meaning"> ({p.means})</span>}
    </span>
  ));
}

/** The new words of a chapter. A word that two earlier chapters explained is not new any more. */
export function Words({ chapter, text }: { chapter: Challenge; text: string }) {
  const words = useMemo(() => {
    const { chapters } = taleOf(chapter);
    return newWords(text, chapters.slice(0, chapters.indexOf(chapter)).map((c) => [c.story, ...c.hints].join(' ')));
  }, [chapter, text]);
  if (words.length === 0) return null;
  return <dl className="new-words" aria-label="New words">{words.map((w) => <div key={w.term}><dt>{w.term}</dt><dd>{w.means}</dd></div>)}</dl>;
}
