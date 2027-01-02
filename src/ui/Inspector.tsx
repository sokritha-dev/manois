import { useState } from 'react';
import { isFree } from '../content/challenges';
import { REAL_NAMES } from '../content/names';
import { REAL_SITES } from '../content/today';
import { explain } from '../content/explain';
import { CATALOG, monthlyCost, whyNotConnect, type Field } from '../engine/catalog';
import { diagnose, type Finding } from '../engine/diagnose';
import type { ConfigValue, DesignNode, FaultAction } from '../engine/types';
import { isBlind, useStore } from '../state/store';
import { count, money, ms } from './format';
import { Icon } from './icons';
import { Minimise } from './Panels';
import { PartArt } from './PartArt';
import { HEALTH_TEXT, health } from './status';

export function SidePanel() {
  const { design, selected, sheet } = useStore();
  const node = design.nodes.find((n) => n.id === selected);
  return (
    <aside className={`side${sheet ? ' open' : ''}`} aria-label={node ? 'Settings' : 'Advice'}>
      <button className="round sheet-close" onClick={() => { useStore.getState().setSheet(false); }} aria-label="Close"><Icon name="close" /></button>
      {node ? <Inspector key={node.id} node={node} /> : <Advice />}
    </aside>
  );
}

const DARK: Finding = {
  level: 'warn', title: 'You are working in the dark', why: 'Nothing collects any numbers here. You only know what customers tell you, and they are not calling yet.',
  tries: ['Open "Website" during the test, to see what customers see.', 'Add Monitoring, and connect it to the app server.'],
};

export function useFindings(): Finding[] {
  const design = useStore((s) => s.design);
  const sim = useStore((s) => s.sim);
  useStore((s) => s.beat);
  const challenge = useStore((s) => s.challenge);
  const outcome = useStore((s) => s.outcome);
  const blind = useStore(isBlind);
  if (blind) return [DARK];
  // Before the first test, nothing has gone wrong yet, so nothing is given away.
  if (challenge && sim.history.length < 2) return [];
  if (!challenge) return diagnose(design, sim.history);
  return explain(challenge, design, sim.history, sim.totals(), outcome?.results.filter((r) => !r.passed).map((r) => r.key));
}

const FINDING_ICON = { bad: 'warn', warn: 'info', info: 'info', good: 'check' } as const;

export function Advice() {
  const findings = useFindings();
  const problems = findings.filter((f) => f.level !== 'good');
  const started = useStore((s) => s.sim.history.length > 1);
  return (
    <div className="advice">
      <header><h2>Problems</h2><Minimise panel="side" /></header>
      {problems.length === 0 && <p className="quiet">{started ? 'No problems at the moment.' : 'Run the test. What goes wrong will show up here.'}</p>}
      {problems.slice(0, 6).map((f) => <FindingCard key={f.title} finding={f} />)}
      <p className="quiet">Select a part to change its settings.</p>
    </div>
  );
}

/** What could help. It stays closed until somebody asks, because people remember what they find out themselves. */
export function Tip({ tries }: { tries: string[] }) {
  const [open, setOpen] = useState(false);
  if (tries.length === 0) return null;
  return open ? <ul>{tries.map((t) => <li key={t}>{t}</li>)}</ul> : <button className="link tip" onClick={() => setOpen(true)}>Give me a tip</button>;
}

function FindingCard({ finding: f }: { finding: Finding }) {
  return (
    <article className={`finding ${f.level}`}>
      <h3><Icon name={FINDING_ICON[f.level]} size={17} />{f.title}</h3>
      <p>{f.why}{f.harm && ` ${f.harm}`}</p>
      <Tip tries={f.tries} />
      {f.nodeId && <button className="link" onClick={() => useStore.getState().select(f.nodeId!)}>Show this part</button>}
    </article>
  );
}

const FAULTS: [FaultAction, string, string][] = [
  ['killOne', 'Turn one off', 'One machine stops'],
  ['kill', 'Turn all off', 'Every copy stops'],
  ['slow', 'Make it slow', '8 times slower'],
  ['errors', 'Make it fail', 'Half of the answers are errors'],
];

function Inspector({ node }: { node: DesignNode }) {
  const { sim, challenge, design } = useStore();
  useStore((s) => s.beat);
  const { setConfig, rename, remove, duplicate, connect, fault, select, startLinking } = useStore.getState();
  const [all, setAll] = useState(false);
  const part = CATALOG[node.kind];
  const blind = useStore(isBlind);
  const stats = blind ? undefined : sim.history[sim.history.length - 1]?.nodes[node.id];
  const state = health(node, stats);
  const real = challenge && REAL_SITES[challenge.tale];
  const there = real?.at[node.kind];
  const machines = blind ? [] : sim.machines(node.id);
  const trouble = sim.condition(node.id);
  const findings = useFindings().filter((f) => f.nodeId === node.id && f.level !== 'info' && f.level !== 'good');
  // A setting that belongs to another story, or to a later chapter, only confuses people.
  const fields = part.fields.filter((f) => (!f.when || node.cfg[f.when.key] === f.when.is) && !(f.special && challenge && !isFree(challenge, node.kind, f.key) && node.cfg[f.key] === part.defaults[f.key]));
  const shown = fields.filter((f) => all || !f.advanced);
  const cost = monthlyCost(node.kind, node.cfg, Math.max(1, machines.length));
  const targets = design.nodes.filter((n) => whyNotConnect(design, node.id, n.id) === null);

  return (
    <div className={`inspector family-${part.family}`}>
      <header>
        <PartArt kind={node.kind} id={node.id} size={74} state={{ machines, fill: sim.fill(node.id), waiting: stats?.waiting ?? 0, active: false }} />
        <div>
          <label className="name"><span className="hidden">Name</span><input id="part-name" value={node.name} maxLength={40} onChange={(e) => rename(node.id, e.target.value)} /></label>
          <p><span className={`badge is-${state}`}>{HEALTH_TEXT[state]}</span> {cost > 0 && <span>{money(cost)} a month</span>}</p>
        </div>
      </header>

      {stats && (
        <dl className="facts">
          <div><dt>Requests</dt><dd>{count(stats.rps)}/s</dd></div>
          {node.kind !== 'attacker' && <div><dt>Failed</dt><dd>{count(stats.failed)}/s</dd></div>}
          {stats.blocked > 0 && <div><dt>Stopped</dt><dd>{count(stats.blocked)}/s</dd></div>}
          {stats.rps > 0 && node.kind !== 'attacker' && node.kind !== 'cache' && node.kind !== 'queue' && <div><dt>95% faster than</dt><dd>{ms(stats.p95)}</dd></div>}
          {['server', 'db', 'worker', 'queue'].includes(node.kind) && <div><dt>Waiting</dt><dd>{count(stats.waiting)}</dd></div>}
          {stats.oldestJobMs > 0 && <div><dt>Oldest job</dt><dd>{ms(stats.oldestJobMs)}</dd></div>}
        </dl>
      )}
      {machines.length > 1 && (
        <ul className="machines" aria-label="Machines">
          {machines.map((m, i) => (
            <li key={i} className={`${m.state}${m.busy >= m.slots ? ' full' : ''}`}>
              <span>{node.kind === 'db' ? (m.primary ? 'Main' : `Replica ${i}`) : `Copy ${i + 1}`}</span>
              <span className="meter"><i style={{ width: `${m.state === 'up' ? (m.busy / m.slots) * 100 : 0}%` }} /></span>
              <em>{m.state === 'up' ? `${m.busy}/${m.slots}` : m.state === 'booting' ? 'starting' : m.state === 'draining' ? 'stopping' : 'down'}</em>
            </li>
          ))}
        </ul>
      )}
      {findings.map((f) => <FindingCard key={f.title} finding={{ ...f, nodeId: undefined }} />)}

      {shown.length > 0 && (
        <section>
          <h3>Settings</h3>
          {shown.map((f) => (
            <FieldRow key={f.key} id={`set-${f.key}`} field={challenge && f.type === 'choice' ? { ...f, options: f.options.filter((o) => !o.special || challenge.tale === 'friendbook' || o.value === node.cfg[f.key]) } : f} value={node.cfg[f.key]} locked={!!challenge && !isFree(challenge, node.kind, f.key)} onChange={(v) => setConfig(node.id, f.key, v)} />
          ))}
          {fields.some((f) => f.advanced) && <button className="link" onClick={() => setAll(!all)}>{all ? 'Show fewer settings' : 'Show all settings'}</button>}
        </section>
      )}

      {!challenge && node.kind !== 'users' && node.kind !== 'attacker' && (
        <section>
          <h3>Break it</h3>
          <div className="faults">
            {FAULTS.filter(([a]) => a !== 'killOne' || machines.length > 1).filter(([a]) => !(a === 'errors' && (node.kind === 'worker'))).map(([action, label, about]) => {
              const on = action === 'slow' ? trouble.slow : action === 'errors' ? trouble.errors : false;
              const undo: FaultAction = action === 'slow' ? 'normalSpeed' : 'noErrors';
              return <button key={action} title={about} aria-pressed={on} onClick={() => fault(node.id, on ? undo : action)}>{label}</button>;
            })}
          </div>
          {(trouble.down > 0 || trouble.slow || trouble.errors) && (
            <button className="primary wide" onClick={() => { fault(node.id, 'restore'); fault(node.id, 'normalSpeed'); fault(node.id, 'noErrors'); }}>Repair it</button>
          )}
        </section>
      )}

      {part.sendsTo.length > 0 && (
        <section>
          <h3>Sends requests to</h3>
          <ul className="links">
            {design.edges.filter((e) => e.from === node.id).map((e) => (
              <li key={e.id}><span>{design.nodes.find((n) => n.id === e.to)?.name}</span><button className="round" onClick={() => remove(e.id)} aria-label={`Disconnect ${design.nodes.find((n) => n.id === e.to)?.name}`}><Icon name="close" size={14} /></button></li>
            ))}
          </ul>
          {targets.length > 0 && (
            <select id="connect-to" value="" aria-label="Connect to" onChange={(e) => { if (e.target.value) connect(node.id, e.target.value); }}>
              <option value="">Connect to…</option>
              {targets.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
            </select>
          )}
        </section>
      )}

      <button className="join-more" onClick={() => startLinking(node.id, part.sendsTo.length > 0)}><Icon name="plus" size={15} />Connect to another part</button>

      <section className="about">
        <h3>About this part</h3>
        <p>{part.what}</p>
        {REAL_NAMES[node.kind] && (
          <div className="at-work">
            <p><b>At work.</b> Also called {REAL_NAMES[node.kind]!.also}. For example:</p>
            <ul>{REAL_NAMES[node.kind]!.products.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        )}
        {real && there && (
          <div className="at-netflix">
            <p><b>At {real.company}: {there.name}.</b> {there.text}</p>
            <p><b>In your own project.</b> {there.yours}</p>
          </div>
        )}
        <p><b>When to use it.</b> {part.use}</p>
        <p><b>Be careful.</b> {part.careful}</p>
      </section>

      <footer>
        {!(challenge && (node.kind === 'users' || node.kind === 'attacker')) && <button onClick={() => duplicate(node.id)}><Icon name="copy" size={16} />Copy</button>}
        <button className="danger" onClick={() => remove(node.id)}><Icon name="trash" size={16} />Remove</button>
        <button onClick={() => select(null)}>Back to advice</button>
      </footer>
    </div>
  );
}

const toSlider = (f: Extract<Field, { type: 'number' }>, v: number) => {
  if (!f.log) return v;
  const low = Math.log(Math.max(f.min, 1));
  return Math.round(((Math.log(Math.max(v, 1)) - low) / (Math.log(f.max) - low)) * 1000);
};
const fromSlider = (f: Extract<Field, { type: 'number' }>, v: number) => {
  if (!f.log) return v;
  const low = Math.log(Math.max(f.min, 1));
  const raw = Math.exp(low + (v / 1000) * (Math.log(f.max) - low));
  // Two leading digits are precise enough for a slider. Type a number for an exact value.
  const step = 10 ** Math.max(0, Math.floor(Math.log10(raw)) - 1);
  return v <= 0 ? f.min : v >= 1000 ? f.max : Math.max(f.min, Math.min(f.max, Math.round(raw / step) * step));
};

function FieldRow({ id, field: f, value, locked, onChange }: { id: string; field: Field; value: ConfigValue; locked: boolean; onChange: (v: ConfigValue) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const help = <small id={`${id}-help`}>{f.help}{locked && ' Fixed in this challenge.'}</small>;
  if (f.type === 'toggle') {
    return (
      <div className="field toggle">
        <label htmlFor={id}>{f.label}</label>
        <input id={id} type="checkbox" role="switch" checked={value === true} disabled={locked} aria-describedby={`${id}-help`} onChange={(e) => onChange(e.target.checked)} />
        {help}
      </div>
    );
  }
  if (f.type === 'choice') {
    return (
      <div className="field">
        <label htmlFor={id}>{f.label}</label>
        <select id={id} value={String(value)} disabled={locked} aria-describedby={`${id}-help`} onChange={(e) => onChange(e.target.value)}>
          {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        {help}
      </div>
    );
  }
  const n = Number(value);
  const finish = () => {
    if (draft === null) return;
    const typed = Number(draft);
    if (draft.trim() !== '' && Number.isFinite(typed)) onChange(Math.min(f.max, Math.max(f.min, Math.round(typed / f.step) * f.step)));
    setDraft(null);
  };
  return (
    <div className="field">
      <label htmlFor={id}>{f.label}</label>
      <span className="number">
        <input id={id} inputMode="numeric" value={draft ?? String(n)} disabled={locked} aria-describedby={`${id}-help`} onChange={(e) => setDraft(e.target.value)} onBlur={finish} onKeyDown={(e) => e.key === 'Enter' && finish()} />
        {f.unit && <i>{f.unit}</i>}
      </span>
      {!locked && <input type="range" aria-label={f.label} min={f.log ? 0 : f.min} max={f.log ? 1000 : f.max} step={f.log ? 1 : f.step} value={toSlider(f, n)} onChange={(e) => onChange(fromSlider(f, Number(e.target.value)))} />}
      {help}
    </div>
  );
}
