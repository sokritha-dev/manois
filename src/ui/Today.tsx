import { useMemo } from 'react';
import { mineFor } from '../content/netflix';
import { REAL_SITES } from '../content/today';
import { TALES } from '../content/tales';
import { CATALOG } from '../engine/catalog';
import type { Design } from '../engine/types';
import { builtKey } from '../state/progress';
import { load } from '../state/storage';
import { useStore } from '../state/store';
import { PartArt } from './PartArt';

/** The end of a big site: what the player built, next to what the real company has now, and how to begin a small one. */
export function Today() {
  const tale = useStore((s) => s.progress.tale);
  const { chapters, note } = TALES[tale];
  const real = REAL_SITES[tale];
  const { design, own } = useMemo(() => {
    const last = chapters[chapters.length - 1];
    const built = load<Design | null>(builtKey(last.id), null);
    return { design: built ?? last.solution(), own: built !== null };
  }, [chapters]);
  if (!real) return null;
  const { company } = real;
  return (
    <div className="today">
      <p>{own ? `${real.began} This is what you have now, and what ${company} uses for the same job.` : `This is our design from the last chapter, and what ${company} uses for the same job. Solve the last chapter, and yours will be here.`}</p>
      <div className="pair heads" aria-hidden="true"><span /><b>{own ? 'You' : 'Our design'}</b><b>{company}</b></div>
      <ol className="jobs">
        {real.jobs.map(({ job, kinds, simpler }) => (
          <li key={job}>
            <h3>{job}</h3>
            {kinds.map((k) => {
              const mine = mineFor(design, k);
              return (
                <div key={k} className={`pair family-${CATALOG[k].family}`}>
                  <PartArt kind={k} size={58} />
                  <p className={mine.length ? '' : 'none'}>{mine.length ? mine.join(', ') : `No ${CATALOG[k].label.toLowerCase()}`}</p>
                  <p>{real.at[k]!.name}</p>
                </div>
              );
            })}
            <p className="simpler"><b>Simpler in the game.</b> {simpler}</p>
          </li>
        ))}
      </ol>
      <section>
        <h3>What the game leaves out</h3>
        <dl>{real.leftOut.map(([what, why]) => <div key={what}><dt>{what}</dt><dd>{why}</dd></div>)}</dl>
      </section>
      <section>
        <h3>Build a small one yourself</h3>
        <ol className="steps">{real.buildIt.map(([what, how]) => <li key={what}><b>{what}.</b> {how}</li>)}</ol>
        <p>{real.enough}</p>
      </section>
      <p className="quiet">From what {company} and its engineers have told in public. They change things all the time, so some of it may be different today. {note}</p>
    </div>
  );
}
