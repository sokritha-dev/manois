import { useMemo, useRef, useState } from 'react';
import { ATTACKS, DEFENCES, notesFor, underAttack, type AttackStory, type DefenceId } from '../content/attacks';
import { CHALLENGES } from '../content/challenges';
import { count } from '../ui/format';
import { Icon } from '../ui/icons';
import { Scene, useLiveDesign } from './Scene';
import { FIGHT_TALK, useTalk, type Feeling } from './talk';

const voice = (who: string): Feeling => (who === 'a-bad' ? 'off' : 'calm');

/** Six attacks and six defences. Which one stops which is up to the visitor to find out. */
export function Security() {
  const [chosen, setChosen] = useState(0);
  const [on, setOn] = useState<ReadonlySet<DefenceId>>(new Set());
  const [last, setLast] = useState<DefenceId | null>(null);
  const attack = ATTACKS[chosen];
  const stopped = ATTACKS.filter((a) => on.has(a.answer)).length;
  const safe = on.has(attack.answer);
  const toggle = (id: DefenceId) => {
    const next = new Set(on);
    if (!next.delete(id)) next.add(id);
    setOn(next);
    setLast(next.has(id) ? id : null);
  };
  const chapter = CHALLENGES.findIndex((c) => c.id === attack.chapter);
  const tried = DEFENCES.find((d) => d.id === last);
  return (
    <section className={`security${safe ? ' safe' : ''}`} id="security">
      <div className="security-head">
        <h2>Then someone attacks.</h2>
        <p>Pick an attack, then find the defence that stops it. <b>{stopped === ATTACKS.length ? 'All six are stopped. No single defence could do that.' : `${stopped} of ${ATTACKS.length} stopped.`}</b></p>
      </div>
      <div className="attacks" role="group" aria-label="Attacks">
        {ATTACKS.map((a, i) => (
          <button type="button" key={a.id} aria-pressed={i === chosen} className={on.has(a.answer) ? 'stopped' : ''} onClick={() => { setChosen(i); setLast(null); }}>
            <i aria-hidden="true">{on.has(a.answer) && <Icon name="check" size={15} />}</i>{a.name}{on.has(a.answer) && <span className="unseen">, stopped</span>}
          </button>
        ))}
      </div>
      <div className="defence">
        <p className="attack-story">{attack.story}</p>
        <div className="shields" role="group" aria-label="Defences">
          {DEFENCES.map((d) => (
            <label key={d.id} className={on.has(d.id) ? 'on' : ''}>
              <span><b>{d.name}</b><small>{d.about}</small></span>
              <input type="checkbox" role="switch" id={`defence-${d.id}`} checked={on.has(d.id)} onChange={() => toggle(d.id)} aria-label={d.name} />
            </label>
          ))}
        </div>
        <p className="attack-verdict" role="status">
          {safe ? <>{attack.lesson} <span>In the game this is chapter {chapter + 1}: {CHALLENGES[chapter].title}.</span></>
            : !tried ? 'Turn on a defence and watch the attack.'
              : tried.id === 'firewall' && attack.partly ? 'The firewall catches some of it, but the rest gets through. Something else has to close the hole.'
                : `${tried.name} is good to have, but it does not stop this attack.`}
        </p>
      </div>
      <Battle key={attack.id} attack={attack} on={on} />
    </section>
  );
}

/** One attack, running live. It starts fresh for every attack, so the numbers belong to this one. */
function Battle({ attack, on }: { attack: AttackStory; on: ReadonlySet<DefenceId> }) {
  const design = useMemo(() => underAttack(attack, on), [attack, on]);
  const live = useLiveDesign(design);
  const stolen = live.sim.allSecurity.accounts + live.sim.allSecurity.leaks;
  // Count again from zero whenever a defence changes, so its effect is easy to see.
  const from = useRef({ on, stolen: 0, changed: false, at: -Infinity });
  if (from.current.on !== on) from.current = { on, stolen, changed: true, at: live.sim.now };
  // Requests that were already inside when the defence went on still finish. They do not count against it.
  if (live.sim.now - from.current.at < 500) from.current.stolen = stolen;
  const recent = live.sim.history.slice(-2);
  const ok = recent.reduce((a, s) => a + s.okRps, 0);
  const all = recent.reduce((a, s) => a + s.okRps + s.failedRps, 0);
  const safe = on.has(attack.answer);
  const says = useTalk(FIGHT_TALK[attack.id][safe ? 'stopped' : 'open'], voice, live.seen);
  return (
    <div className="battle">
      <Scene design={design} live={live} says={says} notes={notesFor(attack, on)} label={`${attack.name}, running live`} view={attack.id === 'trick' ? '-240 -92 720 440' : '-240 -72 610 420'} />
      <p className="served"><b>{attack.loss
        ? count(stolen - from.current.stolen)
        : `${all ? Math.round((ok / all) * 100) : 100}%`}</b> <span>{attack.loss ? <>{attack.loss}{!from.current.changed ? ' so far' : safe ? ' since you stopped it' : ' since your last change'}</> : 'of customers are served'}</span></p>
    </div>
  );
}
