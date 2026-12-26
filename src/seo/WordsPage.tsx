import { GLOSSARY } from '../content/glossary';
import { REAL_NAMES } from '../content/names';
import { CATALOG } from '../engine/catalog';
import type { Kind } from '../engine/types';
import { Brand, Logo } from '../ui/Logo';
import { GROUPS } from '../ui/Palette';
import { PartDrawing } from '../ui/PartArt';
import { GITHUB } from './site';

/** The address of one part on this page, such as #load-balancer. */
export const anchor = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const SHOWN = GROUPS.map(([title, kinds]) => [title, kinds.filter((k) => k !== 'users' && k !== 'attacker')] as const).filter(([, kinds]) => kinds.length);

const Part = ({ kind }: { kind: Kind }) => {
  const { label, what, use, careful, family } = CATALOG[kind];
  const real = REAL_NAMES[kind];
  return (
    <article id={anchor(label)} className={`family-${family}`}>
      <svg viewBox="-60 -72 120 120" aria-hidden="true"><PartDrawing kind={kind} /></svg>
      <div>
        <h3>{label}</h3>
        <p>{what}</p>
        <p><b>When to use it.</b> {use}</p>
        <p><b>Be careful.</b> {careful}</p>
        {real && <p className="also"><b>At work.</b> Also called {real.also}. Examples: {real.products.join(', ')}.</p>}
      </div>
    </article>
  );
};

/** A page of plain HTML, made when the site is built. It works without JavaScript. */
export function WordsPage() {
  return (
    <div className="words-page">
      <header><a className="brand" href="../"><Logo /><Brand /></a><a className="play" href="../">Play the game</a></header>
      <main>
        <h1>System design, in simple words</h1>
        <p className="lead">What is a load balancer? When do you need a cache, and when a queue? Here is every part of a modern system in easy English. In the game you connect these parts yourself, and see what happens when a crowd arrives.</p>
        <nav aria-label="On this page">{SHOWN.map(([title]) => <a key={title} href={`#${anchor(title)}`}>{title}</a>)}<a href="#words">Technical words</a></nav>
        {SHOWN.map(([title, kinds]) => (
          <section key={title} aria-labelledby={anchor(title)}>
            <h2 id={anchor(title)}>{title}</h2>
            <div className="part-list">{kinds.map((k) => <Part key={k} kind={k} />)}</div>
          </section>
        ))}
        <section aria-labelledby="words">
          <h2 id="words">Technical words</h2>
          <dl>{GLOSSARY.map(([word, means]) => <div key={word}><dt>{word}</dt><dd>{means}</dd></div>)}</dl>
        </section>
        <section className="now">
          <h2>Now break something.</h2>
          <p>Reading helps, but watching your own server drown helps more. Start with a pineapple stall. It is free, and you need no account.</p>
          <a className="play" href="../">Play the game</a>
        </section>
      </main>
      <footer><p><a href="../">Manois</a> is a free system design game. The <a href={GITHUB}>source code is on GitHub</a>.</p></footer>
    </div>
  );
}
