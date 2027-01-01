import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { TEMPLATES } from '../content/templates';
import { CATALOG, KINDS } from '../engine/catalog';
import { DEFAULT_LIMITS, findLimit, type LoadPoint } from '../engine/loadtest';
import { openLab, useStore, type State } from '../state/store';
import { count, ms, share } from './format';
import { GLOSSARY as WORDS } from '../content/glossary';
import { REAL_NAMES } from '../content/names';
import { REAL_SITES } from '../content/today';
import { Guess } from './Guess';
import { Icon } from './icons';
import { Party } from './Milestone';
import { Notebook } from './Notebook';
import { PartArt } from './PartArt';
import { Company, Intro } from './Company';
import { Today } from './Today';
import { Website } from './Website';

function Dialog({ title, label, wide, children }: { title: string; label?: string; wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => useStore.getState().show(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    d?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true });
    if (d) d.scrollTop = 0;
  }, []);
  return (
    <dialog ref={ref} className={wide ? 'wide' : ''} aria-label={title || label} onClose={close} onClick={(e) => { if (e.target === ref.current) close(); }}>
      <div className="dialog">
        <header><h2>{title}</h2><button className="round" onClick={close} aria-label="Close"><Icon name="close" /></button></header>
        {children}
      </div>
    </dialog>
  );
}

/** Every panel gets a dialog of its own, so a new one opens at its top and with the right button chosen. */
export function Dialogs() {
  const panel = useStore((s) => s.panel);
  return <Fragment key={panel}><Panel name={panel} /></Fragment>;
}

function Panel({ name }: { name: State['panel'] }) {
  switch (name) {
    case 'intro': return <Dialog title="" label="Next chapter" wide><Intro /></Dialog>;
    case 'guess': return <Dialog title="What will go wrong first?" wide><Guess /></Dialog>;
    case 'party': return <Dialog title="" label="Congratulations" wide><Party /></Dialog>;
    case 'today': return <Dialog title={`Your design and ${REAL_SITES[useStore.getState().progress.tale]?.company} today`} wide><Today /></Dialog>;
    case 'website': return <Dialog title="Your website" wide><Website /></Dialog>;
    case 'notebook': return <Dialog title="My notebook" wide><Notebook /></Dialog>;
    case 'designs': return <Designs />;
    case 'company': return <Dialog title="Your company" wide><Company /></Dialog>;
    case 'loadtest': return <LoadTest />;
    case 'guide': return <Guide />;
    default: return null;
  }
}

/** Ready-made systems for the workshop. */
function Designs() {
  return (
    <Dialog title="Designs" wide>
      <div className="levels">
        {TEMPLATES.map((t) => (
          <button key={t.id} className="level" onClick={() => { openLab(t.design()); useStore.getState().say(`Try this: ${t.tryThis}`); }}>
            <span><b>{t.name}</b><small>{t.about}</small></span>
          </button>
        ))}
        <button className="level" onClick={() => openLab({ nodes: [], edges: [] })}><span><b>Empty floor</b><small>Build something from nothing.</small></span></button>
      </div>
    </Dialog>
  );
}

function LoadTest() {
  const design = useStore((s) => s.design);
  const [limits, setLimits] = useState(DEFAULT_LIMITS);
  const [points, setPoints] = useState<LoadPoint[]>([]);
  const [state, setState] = useState<'ready' | 'busy' | 'done'>('ready');
  const [limit, setLimit] = useState(0);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);

  const start = () => {
    let alive = true;
    stop.current = () => { alive = false; };
    setPoints([]);
    setState('busy');
    const work = findLimit(design, limits);
    const go = () => {
      if (!alive) return;
      const began = performance.now();
      while (performance.now() - began < 25) {
        const r = work.next();
        if (r.done) {
          setLimit(r.value);
          setState('done');
          return;
        }
        if (r.value) setPoints((p) => [...p, r.value as LoadPoint]);
      }
      setTimeout(go);
    };
    go();
  };
  const sorted = [...points].sort((a, b) => a.rps - b.rps);
  const longest = Math.max(limits.p95 * 1.6, 1);
  const first = sorted.find((p) => !p.passed);
  return (
    <Dialog title="Find the limit" wide>
      <p>Runs your design again and again with more traffic, until it no longer meets these goals. Your work is not touched.</p>
      <div className="row limits">
        <label>95% faster than <span className="number"><input id="limit-p95" inputMode="numeric" value={limits.p95} disabled={state === 'busy'} onChange={(e) => setLimits({ ...limits, p95: Math.min(30000, Number(e.target.value.replace(/\D/g, ''))) })} /><i>ms</i></span></label>
        <label>Success at least <select id="limit-success" value={limits.successRate} disabled={state === 'busy'} onChange={(e) => setLimits({ ...limits, successRate: Number(e.target.value) })}>{[0.9, 0.95, 0.99, 0.999].map((v) => <option key={v} value={v}>{v * 100}%</option>)}</select></label>
        <button className="primary" onClick={start} disabled={state === 'busy' || limits.p95 < 1}>{state === 'busy' ? 'Testing…' : points.length ? 'Test again' : 'Start'}</button>
      </div>
      {state === 'done' && (
        <p className="limit-result" role="status">
          {limit === 0 ? 'This design does not meet the goals even with very little traffic.'
            : limit >= 10000 ? <>It still works at <b>10,000 requests/s</b>, the most this test tries.</>
              : <>It handles about <b>{count(limit)} requests/s</b>. {first && (first.successRate < limits.successRate ? 'After that, requests start to fail.' : 'After that, answers become too slow.')}</>}
        </p>
      )}
      {sorted.length > 0 && (
        <table className="load">
          <thead><tr><th>Requests/s</th><th>95% faster than</th><th>Success</th></tr></thead>
          <tbody>
            {sorted.map((p) => (
              <tr key={p.rps} className={p.passed ? '' : 'miss'}>
                <td><Icon name={p.passed ? 'check' : 'cross'} size={15} /> {count(p.rps)}</td>
                <td><span className="bar"><i style={{ width: `${Math.min(100, (p.p95 / longest) * 100)}%` }} /></span>{p.p95 ? ms(p.p95) : 'no answers'}</td>
                <td>{share(p.successRate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Dialog>
  );
}


function Guide() {
  return (
    <Dialog title="Guide" wide>
      <h3>Words worth knowing</h3>
      <dl className="words">{WORDS.map(([w, t]) => <div key={w}><dt>{w}</dt><dd>{t}</dd></div>)}</dl>
      <h3>The parts</h3>
      <div className="parts-guide">
        {KINDS.map((k) => (
          <article key={k} className={`family-${CATALOG[k].family}`}>
            <PartArt kind={k} size={84} />
            <div><b>{CATALOG[k].label}</b><p>{CATALOG[k].what} {CATALOG[k].use}</p>{REAL_NAMES[k] && <p className="real"><b>At work:</b> {REAL_NAMES[k].products.join(', ')}</p>}</div>
          </article>
        ))}
      </div>
      <h3>How the simulation works</h3>
      <p>Every request is simulated on its own: it arrives at a random moment, takes a slot, waits in line, calls other parts, and may time out or be tried again. Nothing on screen is a formula or an estimate. The moving dots only show how much traffic flows.</p>
      <p><b>Networks.</b> DNS is drawn on the line to show where visitors ask for the way, but only their first request waits for it. After that they go straight to the address they remember. The network map is under View. It shows which parts are in your public and private subnet.</p>
      <p><b>Attacks.</b> Attack requests take real slots, just like users. A firewall stops a fixed share of each kind of attack and, when strict, a few real users. One in 2,000 guessed passwords is right. The attacks are simplified and contain nothing that works on a real system.</p>
      <p><b>Artificial intelligence.</b> No real model runs here. An answer takes about as long as one from a real model, costs money each time, and is wrong for a fixed share of questions. Facts from a vector database make mistakes rare. The bill counts one busy hour a day, for thirty days.</p>
      <p><b>Tools.</b> Monitoring, backups, release pipelines and the secret store work on other parts, so their lines are thin and carry no requests. Real alarms and repairs take minutes. Here they take seconds, so that a test fits into one.</p>
      <p>The engine is checked against queueing theory, but it is still a model. Networks are perfect, all prices are examples, and your real code will differ. Use it to understand how systems behave, not to choose exact server sizes.</p>
      <p><b>What each kind of request does.</b> Files go to the CDN or file storage. Reads look in the cache first, then the database. Writes go to the queue if there is one, otherwise straight to the database, and also call outside services. A server connected to two databases stores half of the items in each.</p>
      <h3>Keyboard</h3>
      <dl className="keys">
        {[['Space', 'Run or pause'], ['Delete', 'Remove what is selected'], ['Ctrl or Cmd + Z', 'Undo'], ['Ctrl or Cmd + Shift + Z', 'Redo'], ['Ctrl or Cmd + D', 'Copy the selected part'], ['Escape', 'Select nothing']].map(([k, t]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{t}</dd></div>)}
      </dl>
    </Dialog>
  );
}
