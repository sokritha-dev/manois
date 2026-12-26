import { useMemo, useState } from 'react';
import { CHALLENGES, goalsOf, STAGES, type Challenge } from '../content/challenges';
import { milestoneOf } from '../content/milestones';
import { changesOf } from '../content/changes';
import { featureOf } from '../content/site';
import { Shop } from '../shop/Shop';
import { companyFrom } from '../state/company';
import { builtKey, DEFAULT_NAME, draftKey, fromSaveCode, toSaveCode } from '../state/progress';
import { save } from '../state/storage';
import { carried, isFinished, matchWork, openChapter, openLab, resume, useStore } from '../state/store';
import { Building } from './Building';
import { money } from './format';
import { Icon } from './icons';
import { OwnerArt, OwnerEditor } from './Owner';
import { Plain, Words } from './Plain';

/** Opens every chapter: the problem to solve, the goals, and the new feature on the website that caused it. */
export function Intro() {
  const chapter = useStore((s) => s.challenge);
  const name = useStore((s) => s.progress.name);
  const { keep, show } = useStore.getState();
  const [typed, setTyped] = useState(name === DEFAULT_NAME ? '' : name);
  if (!chapter) return null;
  const index = CHALLENGES.indexOf(chapter);
  const feature = featureOf(chapter.id);
  const shown = index === 0 ? typed.trim() || DEFAULT_NAME : name;
  const go = () => {
    if (index === 0) keep({ name: shown });
    // The introduction has been read, so a reload goes straight back to work.
    save(draftKey(chapter.id), useStore.getState().design);
    show(null);
  };
  return (
    <div className="intro">
      <div className="stage-site">
        <Shop name={shown} chapter={index} show />
        <p><b>New on your site: {feature.name.toLowerCase()}</b>{feature.why} {feature.means}</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); go(); }}>
        <p className="when"><Building stage={chapter.stage} size={58} />Chapter {index + 1} of {CHALLENGES.length}, {STAGES[chapter.stage].name.toLowerCase()}</p>
        <h2>{chapter.title}</h2>
        <p className="tale"><Plain>{chapter.story}</Plain></p>
        <Words chapter={chapter} text={`${chapter.story} ${feature.means}`} />
        {index > 0 && <Overnight chapter={chapter} />}
        <div className="job"><b>Your job</b><ul className="goals">{goalsOf(chapter).map((g) => <li key={g}><Icon name="target" size={16} />{g}</li>)}</ul></div>
        {index === 0 && (
          <label className="your-name">What is your business called?
            <input id="company-name" data-first value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={DEFAULT_NAME} maxLength={24} autoComplete="off" />
          </label>
        )}
        <div className="go-bar"><button className="primary big" data-first={index > 0 || undefined}>{index === 0 ? 'Open for business' : 'Go to work'}</button></div>
      </form>
    </div>
  );
}

/** What is still there from the last chapter, and what the story changed. */
function Overnight({ chapter }: { chapter: Challenge }) {
  const older = useStore((s) => s.past.length > 0);
  const { mine, changes } = useMemo(() => {
    const design = carried(chapter);
    return { mine: design, changes: changesOf(chapter, design) };
  }, [chapter]);
  const last = CHALLENGES[CHALLENGES.indexOf(chapter) - 1];
  return (
    <div className="overnight">
      {mine
        ? <p className="kept"><Icon name="check" size={16} />Everything you built is still here.</p>
        : <p><b>These parts are from our design, not yours.</b> We have no design of yours from "{last.title}". <button type="button" className="link" onClick={() => openChapter(last.id)}>Solve it now</button>, and yours will be here instead.</p>}
      {(changes.crowd || changes.added.length > 0 || changes.sizes.length > 0 || changes.hidden) && (
        <ul>
          {changes.crowd && <li><b>{changes.crowd.now > changes.crowd.was ? 'More customers today:' : 'Fewer customers today:'}</b> {changes.crowd.now.toLocaleString('en-US')} requests a second (it was {changes.crowd.was.toLocaleString('en-US')}).{changes.crowd.why ? ` ${changes.crowd.why}` : ''}</li>}
          {changes.added.length > 0 && <li><b>New today:</b> {changes.added.join(', ')}</li>}
          {changes.sizes.map((x) => <li key={x}><b>Another size today:</b> {x}</li>)}
          {changes.hidden && <li>The story also changed a setting. Can you find it?</li>}
        </ul>
      )}
      {older && <p>You have older work in this chapter. Press Undo to bring it back.</p>}
    </div>
  );
}

/** The map of the company: six stages, each with its building and chapters. */
export function Company() {
  const progress = useStore((s) => s.progress);
  const open = useStore((s) => s.challenge);
  const { keep } = useStore.getState();
  const [dressing, setDressing] = useState(false);
  const { solved, profits, unlocked, name } = progress;
  const company = companyFrom(progress);
  const next = CHALLENGES[company.next];
  const guesses = Object.values(progress.guesses).filter((g) => g !== null);
  const finished = isFinished(progress);
  const current = open && !solved.includes(open.id) ? open : next;
  return (
    <div className="story">
      <div className="company">
        <div className="headquarters"><Building stage={company.stage} size={190} /><span className="portrait"><OwnerArt owner={progress.owner} /></span></div>
        <div>
          <h3>{name}</h3>
          <p>{finished ? 'From one basket of pineapples to the whole country. Solve a chapter again with a smaller bill to raise your profit.' : STAGES[company.stage].about}</p>
          <dl className="figures-row">
            <div><dt>Customers</dt><dd>{company.customers.toLocaleString('en-US')}</dd></div>
            <div><dt>Profit a month</dt><dd>{money(company.profit)}</dd></div>
            {guesses.length > 0 && <div><dt>Right guesses</dt><dd>{guesses.filter(Boolean).length} of {guesses.length}</dd></div>}
            <div><dt>Chapters</dt><dd>{solved.length} of {CHALLENGES.length}</dd></div>
          </dl>
          {finished
            ? <button className="primary" onClick={() => openLab()}>Open your workshop</button>
            : <button className="primary" onClick={() => openChapter(current.id)}>Continue: {current.title}</button>}
          {!finished && solved.includes('opening-night') && <button onClick={() => openLab()}>Open your workshop</button>}
          <button className="change-look" aria-expanded={dressing} onClick={() => setDressing(!dressing)}>{dressing ? 'Done' : 'Change your look'}</button>
        </div>
      </div>
      {dressing && <OwnerEditor />}
      <ol className="stages">
        {STAGES.map((stage, i) => (
          <li key={stage.name} className={i <= company.stage ? 'reached' : ''}>
            <Building stage={i} size={104} />
            <div>
              <h3>{stage.name}</h3>
              {solved.includes(milestoneOf(i).id) && <button className="link" onClick={() => useStore.getState().celebrate(i)}>See the celebration</button>}
              <div className="levels">
                {CHALLENGES.map((c, n) => {
                  if (c.stage !== i) return null;
                  const done = solved.includes(c.id);
                  const closed = !done && !unlocked && n > company.next;
                  return (
                    <button key={c.id} disabled={closed} className={`level${done ? ' solved' : ''}${c === current && !finished ? ' next' : ''}`} onClick={() => openChapter(c.id)}>
                      <span className="num">{done ? <Icon name="check" size={17} /> : n + 1}</span>
                      <span><b>{c.title}</b><small>{done ? `${profits[c.id] === undefined ? 'Solved' : `Profit ${money(profits[c.id])} a month`}` : closed ? 'Not yet' : `New: ${featureOf(c.id).name.toLowerCase()}`}</small></span>
                    </button>
                  );
                })}
              </div>
            </div>
          </li>
        ))}
      </ol>
      {!unlocked && !finished && <p className="quiet">Already an experienced developer? <button className="link" onClick={() => keep({ unlocked: true })}>Open every chapter</button></p>}
      <Saving />
    </div>
  );
}

function Saving() {
  const progress = useStore((s) => s.progress);
  const { say, keep } = useStore.getState();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [sure, setSure] = useState(false);
  const mine = toSaveCode(progress);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(mine);
      say('Save code copied. Keep it somewhere safe.');
    } catch {
      document.querySelector<HTMLInputElement>('#save-code')?.select();
      say('Your browser blocked copying. The code is selected, so press Ctrl+C or Cmd+C.');
    }
  };
  const read = () => {
    try {
      const { progress: next, drafts, built } = fromSaveCode(code);
      for (const c of CHALLENGES) {
        save(draftKey(c.id), drafts[c.id] ?? null);
        save(builtKey(c.id), built[c.id] ?? null);
      }
      matchWork();
      keep(next);
      resume();
      say(`Welcome back to ${next.name}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This save code could not be read.');
    }
  };
  const restart = () => {
    for (const c of CHALLENGES) {
      save(draftKey(c.id), null);
      save(`challenge:${c.id}`, null);
    }
    keep({ name: DEFAULT_NAME, solved: [], profits: {}, guesses: {}, chapter: null, unlocked: false });
    resume();
  };
  return (
    <section className="saving">
      <h3>Your progress</h3>
      <p>Everything is saved in this browser as you go. To use another device, or to be safe, copy your save code.</p>
      <div className="row">
        <input id="save-code" readOnly value={mine} aria-label="Your save code" onFocus={(e) => e.target.select()} />
        <button onClick={copy}><Icon name="copy" size={16} />Copy</button>
      </div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); read(); }}>
        <input id="load-code" value={code} placeholder="Paste a save code" aria-label="A save code to open" onChange={(e) => { setCode(e.target.value); setError(''); }} />
        <button disabled={!code.trim()}>Open</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {sure
        ? <div className="row"><span>This deletes your company from this browser.</span><button className="danger" onClick={restart}>Delete it</button><button onClick={() => setSure(false)}>Keep it</button></div>
        : <button className="link" onClick={() => setSure(true)}>Start a new company</button>}
    </section>
  );
}
