import { useMemo } from 'react';
import { AT_NETFLIX, BUILD_IT, JOBS, LEFT_OUT, mineFor } from '../content/netflix';
import { TALES } from '../content/tales';
import { CATALOG } from '../engine/catalog';
import type { Design } from '../engine/types';
import { builtKey } from '../state/progress';
import { load } from '../state/storage';
import { PartArt } from './PartArt';

/** The end of the film story: what the player built, next to what Netflix has now, and how to begin a small one. */
export function Today() {
  const { chapters, note } = TALES.netkon;
  const { design, own } = useMemo(() => {
    const last = chapters[chapters.length - 1];
    const built = load<Design | null>(builtKey(last.id), null);
    return { design: built ?? last.solution(), own: built !== null };
  }, [chapters]);
  return (
    <div className="today">
      <p>{own ? 'You began with a room full of discs. This is what you have now, and what Netflix uses for the same job.' : 'This is our design from the last chapter, and what Netflix uses for the same job. Solve the last chapter, and yours will be here.'}</p>
      <div className="pair heads" aria-hidden="true"><span /><b>{own ? 'You' : 'Our design'}</b><b>Netflix</b></div>
      <ol className="jobs">
        {JOBS.map(({ job, kinds, simpler }) => (
          <li key={job}>
            <h3>{job}</h3>
            {kinds.map((k) => {
              const mine = mineFor(design, k);
              return (
                <div key={k} className={`pair family-${CATALOG[k].family}`}>
                  <PartArt kind={k} size={58} />
                  <p className={mine.length ? '' : 'none'}>{mine.length ? mine.join(', ') : `No ${CATALOG[k].label.toLowerCase()}`}</p>
                  <p>{AT_NETFLIX[k]!.name}</p>
                </div>
              );
            })}
            <p className="simpler"><b>Simpler in the game.</b> {simpler}</p>
          </li>
        ))}
      </ol>
      <section>
        <h3>What the game leaves out</h3>
        <dl>{LEFT_OUT.map(([what, why]) => <div key={what}><dt>{what}</dt><dd>{why}</dd></div>)}</dl>
      </section>
      <section>
        <h3>Build a small one yourself</h3>
        <ol className="steps">{BUILD_IT.map(([what, how]) => <li key={what}><b>{what}.</b> {how}</li>)}</ol>
        <p>Stop here. This is enough for your first few thousand viewers. Add the other parts when your own numbers show that you need them, the way you did in the story.</p>
      </section>
      <p className="quiet">From what Netflix and its engineers have told in public. They change things all the time, so some of it may be different today. {note}</p>
    </div>
  );
}
