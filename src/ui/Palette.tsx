import { useState } from 'react';
import { labelOf, type TaleId } from '../content/challenges';
import { REAL_NAMES } from '../content/names';
import { CATALOG } from '../engine/catalog';
import type { Kind } from '../engine/types';
import { useStore } from '../state/store';
import { Icon } from './icons';
import { Minimise } from './Panels';
import { PartArt } from './PartArt';

/** The parts that every website starts with come first. */
export const GROUPS: [string, Kind[]][] = [
  ['Basics', ['storage', 'server', 'db']],
  ['Traffic', ['users', 'lb', 'cdn', 'gateway', 'box']],
  ['Security', ['waf', 'shield', 'captcha', 'login', 'vpn', 'certs', 'vault', 'detect', 'attacker']],
  ['Speed', ['cache', 'function', 'live', 'feed', 'graph', 'geo', 'inbox']],
  ['Work and news', ['queue', 'stream', 'worker']],
  ['Keeping it alive', ['monitor', 'backup', 'release', 'monkey']],
  ['AI', ['model', 'vector', 'guard', 'gpu']],
  ['Web3', ['chain', 'rpc', 'indexer', 'wallet', 'multisig']],
  ['Network', ['dns', 'nat']],
  ['Not yours', ['external']],
];

/** Parts that belong to one story. The workshop has them too. */
const ONLY_IN: Partial<Record<Kind, TaleId>> = { box: 'netkon', monkey: 'netkon', feed: 'friendbook', graph: 'friendbook', geo: 'dopme', inbox: 'letterbox' };

export function Palette() {
  const challenge = useStore((s) => s.challenge);
  const [text, setText] = useState('');
  // On a phone the parts are one line. This opens all of them, with the search.
  const [all, setAll] = useState(false);
  const close = () => { setAll(false); setText(''); };
  const looks = text.trim().toLowerCase();
  // The words in the description count too, so "photos" finds the parts that can send photos.
  const has = (t: string) => looks.split(/\s+/).every((word) => t.toLowerCase().includes(word.replace(/s$/, '')));
  // People who know Redis or Kafka find the part by that name.
  const product = (k: Kind) => (looks.length > 1 ? REAL_NAMES[k]?.products.find(has) : undefined);
  const fits = (k: Kind) => !looks || [labelOf(k, challenge), CATALOG[k].short, CATALOG[k].what, REAL_NAMES[k]?.also ?? ''].some(has) || !!product(k);
  /** The part with this name comes first, then parts with the word in their name, then those that only talk about it. */
  const rank = (k: Kind) => {
    const name = labelOf(k, challenge).toLowerCase();
    const word = looks.replace(/s$/, '');
    if (name === looks || name === word) return 0;
    if (product(k)?.toLowerCase().includes(word)) return 1;
    if (name.split(/[^a-z0-9]+/).includes(word)) return 2;
    if (name.startsWith(word)) return 3;
    return has(name) ? 3.5 : [REAL_NAMES[k]?.also ?? ''].some(has) ? 4 : has(CATALOG[k].short) ? 5 : 6;
  };
  const inGroups = GROUPS.map(([title, kinds]) => [title, kinds.filter((k) => fits(k) && !(challenge && (k === 'users' || k === 'attacker')) && !(challenge && ONLY_IN[k] && ONLY_IN[k] !== challenge.tale))] as const).filter(([, kinds]) => kinds.length);
  const groups = looks ? (inGroups.length ? [['Found', inGroups.flatMap(([, kinds]) => kinds).sort((a, b) => rank(a) - rank(b))] as const] : []) : inGroups;
  return (<>
    {all && <button className="palette-shade" onClick={close} aria-label="Close the list of parts" tabIndex={-1} />}
    <nav className={`palette${all ? ' open' : ''}`} aria-label="Parts" onKeyDown={(e) => { if (all && e.key === 'Escape') close(); }}>
      <header><h2>Parts</h2>{all ? <button className="round minimise" onClick={close} aria-label="Close"><Icon name="cross" size={20} /></button> : <Minimise panel="parts" />}</header>
      <button className="all-parts" onClick={() => setAll(true)}><Icon name="search" size={24} /><b>All parts</b></button>
      <input id="find-part" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Find a part" aria-label="Find a part" />
      {groups.length === 0 && <p className="quiet">No part does that. Try another word.</p>}
      {groups.map(([title, kinds]) => (
        <section key={title}>
          <h2>{title}</h2>
          {kinds.map((k) => (
            <button
              key={k} draggable className={`family-${CATALOG[k].family}`} title={CATALOG[k].what}
              onDragStart={(e) => { e.dataTransfer.setData('application/part', k); e.dataTransfer.effectAllowed = 'copy'; }}
              onClick={() => { useStore.getState().addNode(k); if (all) close(); }}
            >
              <PartArt kind={k} size={52} />
              <span><b>{labelOf(k, challenge)}</b><small>{product(k) ? `Such as ${product(k)}` : CATALOG[k].short}</small></span>
            </button>
          ))}
        </section>
      ))}
    </nav>
  </>);
}
