import { useMemo, type CSSProperties } from 'react';
import { labelOf } from '../content/challenges';
import { buildingOf, TALES } from '../content/tales';
import { REAL_SITES } from '../content/today';
import { milestoneOf } from '../content/milestones';
import { CATALOG } from '../engine/catalog';
import { openChapter, openLab, useStore } from '../state/store';
import { Building } from './Building';
import { count, money } from './format';
import { OwnerArt } from './Owner';
import { PartDrawing } from './PartArt';

const SLICES = ['M2 11A11 11 0 0 1 20 3Z', 'M2 13L21 3A12 12 0 0 1 23 9L4 19Z', 'M23 11A11 11 0 0 1 5 20Z'];

/** Slices of pineapple fall like confetti. The numbers only look random, so every party is the same. */
function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 34 }, (_, i) => {
        const r = (n: number) => ((i * n) % 101) / 100;
        return (
          <svg key={i} viewBox="0 0 24 24" className={`slice-${i % 4}`} style={{ left: `${r(37) * 100}%`, top: `${r(61) * 92}%`, width: 12 + r(23) * 13, '--turn': `${r(71) * 360}deg`, '--wait': `${r(47) * 1.1}s`, '--time': `${1.5 + r(83) * 1.6}s` } as CSSProperties}>
            <path d={SLICES[i % 3]} />
          </svg>
        );
      })}
    </div>
  );
}

/** The party when a stage of the company is complete. */
export function Party() {
  const stage = useStore((s) => s.party);
  const { name, owner, solved, profits, tale: id } = useStore((s) => s.progress);
  const tale = TALES[id];
  const m = useMemo(() => milestoneOf(stage, tale), [stage, tale]);
  const chapter = tale.chapters[m.last];
  const next = tale.chapters[m.last + 1];
  const done = tale.chapters.slice(0, m.last + 1).filter((c) => solved.includes(c.id)).length;
  const { show } = useStore.getState();
  return (
    <div className="party">
      <div className="party-scene">
        <Confetti />
        <div className="party-home"><Building stage={buildingOf(tale, m.home)} size={250} /><OwnerArt owner={owner} view="full" /></div>
      </div>
      <div className="party-text">
        <h2>Congratulations, {name}!</h2>
        <p className="party-now">{m.now}</p>
        <p>{m.text}</p>
        <dl className="figures-row">
          <div><dt>Customers</dt><dd>{count(chapter.customers)}</dd></div>
          <div><dt>Profit a month</dt><dd>{money(profits[chapter.id] ?? chapter.income - chapter.goals.cost)}</dd></div>
          <div><dt>Chapters</dt><dd>{done} of {tale.chapters.length}</dd></div>
        </dl>
        <h3>You now know how to use</h3>
        <ul className="party-parts">
          {m.parts.map((k) => <li key={k} className={`family-${CATALOG[k].family}`}><svg viewBox="-60 -72 120 120" width="44" height="44" aria-hidden="true"><PartDrawing kind={k} /></svg>{labelOf(k, chapter)}</li>)}
        </ul>
        <div className="row">
          {next
            ? <button className="primary big" data-first onClick={() => openChapter(next.id)}>Next: {next.title}</button>
            : REAL_SITES[id]
              ? <button className="primary big" data-first onClick={() => show('today')}>Compare it with {REAL_SITES[id]!.company} today</button>
              : <button className="primary big" data-first onClick={() => openLab()}>Open your workshop</button>}
          <button className="link" onClick={() => show(null)}>Stay here</button>
        </div>
      </div>
    </div>
  );
}
