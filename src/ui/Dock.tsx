import { useState } from 'react';
import { CHALLENGE_SECONDS } from '../content/challenges';
import { isBlind, useStore } from '../state/store';
import { Chart } from './Chart';
import { retell } from '../content/challenges';
import { count, money, ms, share } from './format';
import { Icon } from './icons';
import { useFindings } from './Inspector';

const WINDOW = 90;

/** Play, pause, speed and the main traffic control. Floats over the canvas. */
export function Transport() {
  const { running, speed, slowed, challenge, outcome, sim, design } = useStore();
  const { toggleRun, restart, setSpeed, setConfig } = useStore.getState();
  useStore((s) => s.beat);
  const users = design.nodes.filter((n) => n.kind === 'users');
  const main = users[0];
  const rps = Number(main?.cfg.rps ?? 0);
  const label = challenge ? (running ? 'Pause' : outcome ? 'Test again' : sim.now > 0 ? 'Continue' : 'Run the test') : running ? 'Pause' : 'Run';
  return (
    <div className="transport">
      <button className="primary run" onClick={toggleRun}><Icon name={running ? 'pause' : 'play'} />{label}</button>
      <button className="round" onClick={restart} aria-label="Start again from zero" title="Start again from zero"><Icon name="restart" /></button>
      <div className="speeds" role="group" aria-label="Speed">
        {[1, 2, 4, 8].map((n) => <button key={n} aria-pressed={speed === n} onClick={() => setSpeed(n)}>{n}×</button>)}
      </div>
      {challenge ? (
        <div className="progress" role="progressbar" aria-valuenow={Math.round(sim.now / 1000)} aria-valuemax={CHALLENGE_SECONDS}>
          <i style={{ width: `${(sim.now / 10 / CHALLENGE_SECONDS)}%` }} /><span>{Math.floor(sim.now / 1000)} of {CHALLENGE_SECONDS} s</span>
        </div>
      ) : main && (
        <label className="traffic">
          <span>{main.name} <b>{count(rps)}/s</b></span>
          <input
            id="traffic" type="range" min={0} max={1000} value={Math.round((Math.log(rps) / Math.log(10000)) * 1000)}
            onChange={(e) => setConfig(main.id, 'rps', Math.round(10000 ** (Number(e.target.value) / 1000)))} aria-valuetext={`${rps} requests per second`}
          />
        </label>
      )}
      {slowed && running && <span className="slowed" title="There is too much to calculate at this speed. The results stay exact, they just take longer.">Slowed down</span>}
    </div>
  );
}

/** One clear sentence about the system, large enough to read at a glance. */
function Verdict() {
  const findings = useFindings();
  const { challenge, outcome, running, sim, design } = useStore();
  const { select, setSheet } = useStore.getState();
  const first = findings[0];
  const started = sim.history.length > 1;
  let level = first?.level ?? 'info';
  let title = first?.title ?? 'Ready';
  let why = first?.why ?? '';
  if (design.nodes.length === 0) [level, title, why] = ['info', 'An empty floor', 'Add some parts to begin.'];
  else if (outcome?.passed) [level, title, why] = ['good', 'Your design works', 'It met every goal. You can go on, or make it cheaper.'];
  else if (!first) [level, title, why] = running || started ? ['info', 'Traffic is arriving', 'The first numbers appear in a moment.'] : ['info', 'Ready to test', challenge ? 'Press "Run the test" to send one minute of traffic.' : 'Press "Run" to send traffic.'];
  const more = findings.filter((f) => f.level === 'bad' || f.level === 'warn').length - 1;
  const show = () => {
    if (first?.nodeId) select(first.nodeId);
    else setSheet(true);
  };
  return (
    <div className={`verdict ${level}`}>
      <span className="sign"><Icon name={level === 'good' ? 'check' : level === 'info' ? 'info' : 'warn'} size={26} /></span>
      <div role="status">
        <h2>{title}</h2>
        <p>{why}</p>
        {first && !outcome?.passed && (level === 'bad' || level === 'warn') && <button className="link" onClick={show}>{more > 0 ? `Show me, and ${more} more` : 'Show me'}</button>}
      </div>
    </div>
  );
}

interface FigureProps {
  label: string;
  value: string;
  note: string;
  /** Undefined while there is nothing to judge. */
  good?: boolean;
}

function Figure({ label, value, note, good }: FigureProps) {
  return (
    <div className={good === undefined ? '' : good ? 'met' : 'missed'}>
      <dt>{label}</dt>
      <dd>{value}</dd>
      <dd className="note-line">{good !== undefined && <Icon name={good ? 'check' : 'cross'} size={14} />}{note}</dd>
    </div>
  );
}

function Figures() {
  const { sim, challenge } = useStore();
  const goals = challenge?.goals;
  const recent = sim.history.slice(-5);
  const sum = (pick: (s: (typeof recent)[number]) => number) => recent.reduce((a, s) => a + pick(s), 0);
  const last = recent[recent.length - 1];
  const totals = sim.totals();
  const ok = sum((s) => s.okRps);
  const all = ok + sum((s) => s.failedRps);
  // In a chapter the whole test counts, so show the same numbers that decide it. Otherwise show the last seconds.
  const success = goals ? (totals.ok + totals.failed ? totals.successRate : null) : all ? ok / all : null;
  const speed = goals ? (totals.ok ? totals.p95 : null) : last?.okRps ? last.p95 : null;
  const cost = goals && last ? Math.ceil(totals.averageCost) : sim.cost();
  const blind = useStore(isBlind);
  if (blind) return <dl className="figures">{['Success', 'Speed', 'Cost', 'Traffic'].map((label) => <Figure key={label} label={label} value="?" note="nobody knows" />)}</dl>;
  const attacks = sum((s) => s.security.attacks);
  const taken = totals.security.accounts + totals.security.leaks;
  return (
    <dl className="figures">
      <Figure label="Success" value={success === null ? '–' : share(success)} note={goals ? `goal ${Math.round(goals.success * 1000) / 10}%` : 'of requests answered'} good={goals && success !== null ? success >= goals.success : undefined} />
      <Figure label="Speed" value={speed === null ? '–' : ms(speed)} note={goals ? `goal under ${ms(goals.p95)}` : '95 of 100 are faster'} good={goals && speed !== null ? speed < goals.p95 : undefined} />
      <Figure label="Cost" value={cost >= 10000 ? `$${Math.round(cost / 1000)}k` : money(cost)} note={goals ? (goals.cost >= 1000 ? `goal $${goals.cost / 1000}k` : `a month, goal ${money(goals.cost)}`) : 'a month'} good={goals ? cost <= goals.cost : undefined} />
      {attacks > 0 || taken > 0 || goals?.stolen !== undefined
        ? <Figure label="Stolen" value={count(taken)} note={attacks ? `${Math.floor((sum((s) => s.security.stopped) / attacks) * 100)}% of attacks stopped` : 'accounts and data'} good={goals?.stolen === undefined && taken === 0 ? undefined : taken <= (goals?.stolen ?? 0)} />
        : goals?.lost !== undefined
          ? <Figure label={retell(challenge!, 'Lost orders')} value={sim.now ? count(totals.lost) : '–'} note={`goal at most ${goals.lost}`} good={sim.now ? totals.lost <= goals.lost : undefined} />
        : goals?.unheard !== undefined
          ? <Figure label="Missed messages" value={sim.now ? `${(totals.unheard * 100).toFixed(1)}%` : '–'} note={`goal at most ${goals.unheard * 100}%`} good={sim.now ? totals.unheard <= goals.unheard : undefined} />
        : goals?.double !== undefined
          ? <Figure label="Two rides at once" value={sim.now ? count(totals.double) : '–'} note="goal: none" good={sim.now ? totals.double <= goals.double : undefined} />
        : goals?.twice !== undefined
          ? <Figure label="Paid twice" value={sim.now ? count(totals.twice) : '–'} note="goal: none" good={sim.now ? totals.twice <= goals.twice : undefined} />
        : goals?.mixed !== undefined
          ? <Figure label="Wrong order" value={sim.now ? count(totals.mixed) : '–'} note="goal: none" good={sim.now ? totals.mixed <= goals.mixed : undefined} />
        : goals?.wrong !== undefined
          ? <Figure label="Wrong answers" value={totals.wrong ? `${(totals.wrong * 100).toFixed(1)}%` : sim.now ? '0%' : '–'} note={`goal at most ${goals.wrong * 100}%`} good={sim.now ? totals.wrong <= goals.wrong : undefined} />
        : <Figure label="Traffic" value={last ? count(last.offeredRps) : '–'} note="requests a second" />}
    </dl>
  );
}

export function Dock() {
  const sim = useStore((s) => s.sim);
  const inChapter = useStore((s) => s.challenge !== null);
  useStore((s) => s.beat);
  const [table, setTable] = useState(false);
  const open = useStore((s) => s.panels.numbers);
  const { togglePanel } = useStore.getState();
  const span = inChapter ? CHALLENGE_SECONDS : WINDOW;
  const h = sim.history.slice(-span);
  const blind = useStore(isBlind);
  const labels = h.map((s) => `${Math.round(s.t / 1000)} s`);
  return (
    <section className="dock" aria-label="What is happening">
      <Verdict />
      <Figures />
      {!open ? null : blind ? <p className="charts no-numbers">No numbers yet. Nobody is watching the system.</p> : table ? (
        <div className="numbers">
          <table>
            <thead><tr><th>Time</th><th>Answered/s</th><th>Failed/s</th><th>Typical</th><th>Slow ones</th></tr></thead>
            <tbody>{h.slice(-60).reverse().map((s) => <tr key={s.t}><td>{Math.round(s.t / 1000)} s</td><td>{count(s.okRps)}</td><td>{count(s.failedRps)}</td><td>{s.okRps ? ms(s.p50) : '–'}</td><td>{s.okRps ? ms(s.p95) : '–'}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div className="charts">
          <Chart title="Requests" labels={labels} slots={span} format={count} series={[
            { name: 'answered', color: 'var(--blue)', values: h.map((s) => s.okRps), area: true },
            { name: 'failed', color: 'var(--red)', values: h.map((s) => s.failedRps) },
          ]} />
          <Chart title="Waiting" labels={labels} slots={span} format={ms} series={[
            { name: 'typical', color: 'var(--blue)', values: h.map((s) => (s.okRps ? s.p50 : null)) },
            { name: 'slow ones', color: 'var(--orange)', values: h.map((s) => (s.okRps ? s.p95 : null)), area: true },
          ]} />
        </div>
      )}
      <div className="dock-tools">
        <button className="round" onClick={() => togglePanel('numbers', !open)} aria-label={open ? 'Make the numbers smaller' : 'Show all numbers'} title={open ? 'Make smaller' : 'Show all'}><Icon name={open ? 'minus' : 'plus'} size={17} /></button>
        {open && <button className="round table-button" onClick={() => setTable(!table)} aria-label={table ? 'Show charts' : 'Show as table'} title={table ? 'Show charts' : 'Show as table'}><Icon name={table ? 'chart' : 'table'} size={17} /></button>}
      </div>
    </section>
  );
}
