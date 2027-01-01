import { signal } from '../visits';
import { useEffect, useRef, useState } from 'react';
import { goalsOf, retell, type Challenge } from '../content/challenges';
import { buildingOf, taleOf } from '../content/tales';
import { reminder } from '../content/again';
import { noteOf } from '../content/notebook';
import { differences, rivalsOf, solutionOf, type Rival } from '../content/compare';
import { REAL_SITES } from '../content/today';
import { served } from '../content/explain';
import { carried, openChapter, solvedAnywhere, useStore } from '../state/store';
import { Building } from './Building';
import { money, ms } from './format';
import { Icon } from './icons';
import { Tip, useFindings } from './Inspector';
import { Minimise } from './Panels';
import { Plain, Words } from './Plain';

/** The card that explains a challenge, shows hints and gives the result. */
export function Mission() {
  const { challenge, outcome, running, sim } = useStore();
  useStore((s) => s.beat);
  if (!challenge) return null;
  return <Card key={challenge.id} {...{ challenge, outcome }} started={running || sim.now > 0} />;
}

type CardProps = Pick<ReturnType<typeof useStore.getState>, 'outcome'> & {
  challenge: NonNullable<ReturnType<typeof useStore.getState>['challenge']>;
  started: boolean;
};

function Card({ challenge: c, outcome, started }: CardProps) {
  const [hints, setHints] = useState(0);
  // Somebody who met the idea before is first asked to remember it. All other hints come after that.
  const [all] = useState(() => [reminder(c, solvedAnywhere()) ?? [], c.hints].flat());
  const tale = taleOf(c);
  const { stages } = tale;
  const index = tale.chapters.indexOf(c);
  const next = tale.chapters[index + 1];
  const grew = outcome?.passed && (!next || next.stage > c.stage);
  const home = grew ? Math.min(stages.length - 1, c.stage + 1) : c.stage;
  const top = useRef<HTMLElement>(null);
  useEffect(() => { if (outcome && top.current?.parentElement) top.current.parentElement.scrollTop = 0; }, [outcome]);
  const goals = goalsOf(c);
  const showSolution = () => {
    if (!useStore.getState().progress.solved.includes(c.id)) signal(c, 'solution');
    useStore.getState().open(solutionOf(c), c);
    useStore.getState().say('This is one solution. Run the test, then look at each part.');
  };
  return (
    <section ref={top} className="mission" aria-label="Chapter">
      <header>
        <Building stage={buildingOf(tale, home)} size={54} />
        <h2><b>{c.title}</b><small>Chapter {index + 1}, {c.year ?? stages[home].name.toLowerCase()}</small></h2>
        <Minimise panel="story" />
      </header>
      {!outcome && <button className="link story-back" onClick={() => useStore.getState().select(null)}>Read the story and the goals</button>}
      {!outcome && (
        <>
          <p><Plain>{c.story}</Plain></p>
          <ul className="goals">{goals.map((g) => <li key={g}><Icon name="target" size={15} />{g}</li>)}</ul>
          {!started && <p className="quiet">{index < 2 ? 'Click a part in the list to add it. To connect it, drag from a dot to the other part. Then press "Run the test".' : 'Change the design, then press "Run the test". If it fails, you will see why.'}</p>}
          {hints > 0 && <ol className="hints">{all.slice(0, hints).map((h) => <li key={h}>{c.hints.includes(h) ? <Plain>{h}</Plain> : h}</li>)}</ol>}
          <Words chapter={c} text={[c.story, ...all.slice(0, hints).filter((h) => c.hints.includes(h))].join(' ')} />
          <div className="row">
            {hints < all.length
              ? <button onClick={() => setHints(hints + 1)}>{hints ? `Next hint (${hints} of ${all.length})` : 'Give me a hint'}</button>
              : <button onClick={showSolution}>Show a solution</button>}
            <button className="link" onClick={() => useStore.getState().show('website')}>Visit the website</button>
            <button className="link" onClick={() => openChapter(c.id, 'fresh')}>Start over</button>
            {carried(c) && <button className="link" onClick={() => openChapter(c.id, 'ours')}>Use our design instead</button>}
          </div>
        </>
      )}
      {outcome && (
        <>
          <h3 className={outcome.passed ? 'won' : 'lost'}><Icon name={outcome.passed ? 'check' : 'cross'} />{outcome.passed ? 'The business grows' : 'Not there yet'}</h3>
          {outcome.guess && <p className={`guessed${outcome.guess.right ? ' right' : ''}`}><Icon name={outcome.guess.right ? 'check' : 'cross'} size={16} /><span>You guessed <b>{outcome.guess.name}</b>. {outcome.guess.right ? 'That was right.' : outcome.guess.was}</span></p>}
          <ul className="results">
            {outcome.results.map((r) => (
              <li key={r.key} className={r.passed ? 'pass' : 'miss'}><Icon name={r.passed ? 'check' : 'cross'} size={16} /><span>{retell(c, r.label)}</span><b>{r.actual}</b><small>{r.target}</small></li>
            ))}
          </ul>
          {!outcome.passed && <Why challenge={c} />}
          {outcome.passed ? (
            <>
              <p className="win">{c.win}</p>
              <dl className="books">
                <div><dt>Income a month</dt><dd>{money(c.income)}</dd></div>
                <div><dt>Servers</dt><dd>−{money(outcome.cost)}</dd></div>
                <div className="sum"><dt>Profit</dt><dd>{money(c.income - outcome.cost)}</dd></div>
              </dl>
              {grew && next && <p><b>You are moving:</b> {stages[home].name.toLowerCase()}. {stages[home].about}</p>}
              <p><b>What you learned.</b> <Plain>{c.lesson}</Plain></p>
              {noteOf(c.id) && <p className="kept"><Icon name="check" size={16} /><span>This is in your notebook now. <button className="link" onClick={() => useStore.getState().show('notebook')}>Open it</button></span></p>}
              {c.really && <Really company={REAL_SITES[tale.id]?.company} really={c.really} note={tale.note} />}
              <Compare challenge={c} cost={outcome.cost} />
            </>
          ) : null}
          <div className="row">
            {outcome.passed && next && <button className="primary" onClick={() => openChapter(next.id)}>Next: {next.title}</button>}
            {outcome.passed && !next && <button className="primary" onClick={() => useStore.getState().show(REAL_SITES[tale.id] ? 'today' : 'company')}>{REAL_SITES[tale.id] ? `Compare it with ${REAL_SITES[tale.id]!.company} today` : 'See your company'}</button>}
            {!outcome.passed && <button className="primary" onClick={() => useStore.setState({ outcome: null, peek: false })}>Change the design</button>}
          </div>
        </>
      )}
    </section>
  );
}

const GOAL_NAMES = { success: 'Failed requests', p95: 'Too slow', cost: 'Too expensive', jobsLeft: 'Jobs left undone', stolen: 'Stolen', wrong: 'Wrong answers', lost: 'Lost orders', unheard: 'Missed messages', double: 'Two rides at once', twice: 'Paid twice', mixed: 'Wrong order' };

/** The reason behind every goal that was missed, and which requests were hurt. */
function Why({ challenge }: { challenge: Challenge }) {
  const reasons = useFindings().filter((f) => f.level === 'bad' && f.goals?.length).slice(0, 4);
  const rows = served(useStore((s) => s.sim).history);
  const show = (id: string) => { useStore.getState().select(id); useStore.setState({ peek: false }); };
  return (
    <div className="reasons">
      <h4>Why</h4>
      <ol>
        {reasons.map((f) => (
          <li key={f.title}>
            <small>{f.goals!.map((g) => retell(challenge, GOAL_NAMES[g])).join(', ')}</small>
            <b>{f.title}</b>
            <p><Plain>{f.harm ? `${f.why} ${f.harm}` : f.why}</Plain></p>
            <Tip tries={f.tries} />
            {f.nodeId && <button className="link" onClick={() => show(f.nodeId!)}>Show this part</button>}
          </li>
        ))}
      </ol>
      {rows.some((r) => r.failed) && (
        <dl className="served" aria-label="What failed">
          {rows.map((r) => {
            const lost = r.failed / r.asked;
            return <div key={r.kind}><dt>{retell(challenge, r.label)}</dt><dd><span className="split"><i style={{ width: `${lost * 100}%` }} /></span>{lost ? `${Math.max(1, Math.round(lost * 100))}% failed` : 'All answered'}</dd></div>;
          })}
        </dl>
      )}
    </div>
  );
}

/** The true story behind a chapter, and where we read it. */
function Really({ really, note, company }: { really: NonNullable<Challenge['really']>; note?: string; company?: string }) {
  // A few cards are about another company than the rest of their story.
  const who = ['Grab', 'Telegram'].find((name) => company && really.text.includes(name) && !really.text.includes(company)) ?? company;
  return (
    <div className="really">
      <h4>What really happened{who && ` at ${who}`}</h4>
      <p>{really.text}</p>
      <ul>{really.links.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer">{l.title}</a></li>)}</ul>
      {note && <p className="quiet">{note}</p>}
    </div>
  );
}

/** Two other designs that also pass. There is hardly ever one right answer. */
function Compare({ challenge: c, cost }: { challenge: Challenge; cost: number }) {
  const { design, sim } = useStore.getState();
  const [open, setOpen] = useState<Rival['id'] | null>(null);
  const rivals = rivalsOf(c);
  if (rivals.length === 0) return null;
  const p95 = Math.round(sim.totals().p95);
  const [cheap, fast] = rivals;
  const best = { cost: Math.min(cost, ...rivals.map((r) => r.cost)), p95: Math.min(p95, ...rivals.map((r) => r.p95)) };
  const words = cost < cheap.cost ? 'Yours is cheaper than any design we know.'
    : fast && p95 < fast.p95 ? 'Yours is faster than any design we know.'
      : cost === cheap.cost ? 'Nobody we know does it for less.'
        : 'These pass too. Cheap or fast is a choice, and it depends on the business.';
  const borrow = (r: Rival) => {
    useStore.getState().edit((d) => { [d.nodes, d.edges] = [structuredClone(r.design.nodes), structuredClone(r.design.edges)]; });
    useStore.setState((s) => ({ fit: s.fit + 1 }));
    useStore.getState().say('Run the test to see how it does. Undo brings your own design back.');
  };
  return (
    <div className="compare">
      <h4>Other ways to do it</h4>
      <p>{words}</p>
      <table>
        <thead><tr><th>Design</th><th>A month</th><th>Slowest 5%</th></tr></thead>
        <tbody>
          <tr className="mine"><td>Yours</td><td className={cost === best.cost ? 'best' : ''}>{money(cost)}</td><td className={p95 === best.p95 ? 'best' : ''}>{ms(p95)}</td></tr>
          {rivals.map((r) => <tr key={r.id}><td>{r.name}</td><td className={r.cost === best.cost ? 'best' : ''}>{money(r.cost)}</td><td className={r.p95 === best.p95 ? 'best' : ''}>{ms(r.p95)}</td></tr>)}
        </tbody>
      </table>
      {rivals.map((r) => {
        const other = differences(c, design, r.design);
        if (other.length === 0) return <p key={r.id}><b>{r.name}:</b> the same as yours.</p>;
        return (
          <div key={r.id} className="rival">
            <button className="link" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? 'Hide' : 'How is the'} {r.id === 'cheap' ? 'cheapest' : 'fastest'} one{open === r.id ? '' : ' different?'}</button>
            {open === r.id && <><ul>{other.slice(0, 6).map((d) => <li key={d}>{d}</li>)}</ul><button onClick={() => borrow(r)}>Try this design</button></>}
          </div>
        );
      })}
    </div>
  );
}
