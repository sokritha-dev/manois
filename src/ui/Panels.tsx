import { useMemo, useEffect, useRef, useState } from 'react';
import { focusOf } from '../content/focus';
import { isDark, showsNetwork, useStore, type PanelName } from '../state/store';
import { Icon } from './icons';

const NAMES: Record<PanelName, string> = { parts: 'Parts', story: 'Story and goals', side: 'Problems', numbers: 'Numbers' };
const ALL = Object.keys(NAMES) as PanelName[];

/** The small button in the corner of every panel. */
export function Minimise({ panel }: { panel: PanelName }) {
  return (
    <button className="round minimise" onClick={() => useStore.getState().togglePanel(panel, false)} aria-label={`Hide ${NAMES[panel].toLowerCase()}`} title="Hide">
      <Icon name="minus" size={17} />
    </button>
  );
}

/** Closed panels wait here, on top of the floor, until someone wants them back. */
export function ClosedPanels() {
  const panels = useStore((s) => s.panels);
  const showing = useStore((s) => s.peek);
  const chapter = useStore((s) => s.challenge !== null);
  const closed = ALL.filter((p) => !panels[p] && p !== 'numbers' && !(p === 'story' && (showing || !chapter)));
  if (closed.length === 0) return null;
  return (
    <div className="closed-panels">
      {closed.map((p) => <button key={p} className={p === 'side' ? 'only-wide' : ''} onClick={() => useStore.getState().togglePanel(p, true)} aria-label={`Show ${NAMES[p].toLowerCase()}`}><Icon name="plus" size={15} />{NAMES[p]}</button>)}
    </div>
  );
}

/**
 * Only in a big design: the parts of the chapter are bright, or all parts look the same. It stands in the top bar,
 * and in the View menu when the top bar has no room. The text says what the next click does.
 */
export function ChapterSwitch({ at }: { at: 'top' | 'menu' }) {
  const challenge = useStore((s) => s.challenge);
  const design = useStore((s) => s.design);
  const on = useStore((s) => !s.everything);
  const big = useMemo(() => challenge !== null && focusOf(challenge, design) !== null, [challenge, design]);
  if (!big) return null;
  return (
    <div className={`chapter-switch at-${at}`}>
      <label>{on ? 'Show all parts' : 'Show only this chapter'}<input id={`chapter-${at}`} type="checkbox" role="switch" checked={on} aria-describedby={`chapter-${at}-hint`} onChange={(e) => useStore.setState({ everything: !e.target.checked })} /></label>
      <p id={`chapter-${at}-hint`} className="chapter-hint">{on ? 'The bright parts matter in this chapter.' : 'All parts look the same now. Switch it on, and the parts of this chapter are bright.'} <b>A small hint:</b> the thing to fix is usually near the bright parts.</p>
    </div>
  );
}

/** One place to open and close everything. */
export function ViewMenu() {
  const panels = useStore((s) => s.panels);
  const chapter = useStore((s) => s.challenge !== null);
  const network = useStore(showsNetwork);
  const asks = useStore((s) => s.asks);
  const dark = useStore(isDark);
  const { togglePanel, setNetwork, setAsks, setDark, show, arrange } = useStore.getState();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('pointerdown', away, true);
    addEventListener('keydown', escape);
    return () => {
      removeEventListener('pointerdown', away, true);
      removeEventListener('keydown', escape);
    };
  }, [open]);
  const go = (act: () => void) => { setOpen(false); act(); };
  const shown = ALL.filter((p) => chapter || p !== 'story');
  const some = shown.some((p) => panels[p]);
  return (
    <div className="view" ref={box}>
      <button onClick={() => setOpen(!open)} aria-expanded={open}><span className="wide-icon"><Icon name="panel" size={17} /></span><span className="phone-only"><Icon name="menu" size={22} /></span>View</button>
      {open && (
        <div className="view-menu" role="group" aria-label="Panels">
          <button className="phone-only nav-copy" onClick={() => go(() => show('loadtest'))}>Find the limit</button>
          <button className="phone-only nav-copy" onClick={() => go(() => show('notebook'))}>Notebook</button>
          <button className="phone-only nav-copy" onClick={() => go(() => show('guide'))}>Guide</button>
          <button className="phone-only tidy-item" onClick={() => go(arrange)}>Tidy up</button>
          {shown.map((p) => <label key={p} className={p === 'side' ? 'only-wide' : ''}>{NAMES[p]}<input id={`view-${p}`} type="checkbox" role="switch" checked={panels[p]} onChange={(e) => togglePanel(p, e.target.checked)} /></label>)}
          <ChapterSwitch at="menu" />
          <label className="apart">Public and private zones (VPC)<input id="view-network" type="checkbox" role="switch" checked={network} onChange={(e) => setNetwork(e.target.checked)} /></label>
          <label>Black background<input id="view-dark" type="checkbox" role="switch" checked={dark} onChange={(e) => setDark(e.target.checked)} /></label>
          <label>Guess before a test<input id="view-guess" type="checkbox" role="switch" checked={asks} onChange={(e) => setAsks(e.target.checked)} /></label>
          <button onClick={() => shown.forEach((p) => togglePanel(p, !some))}>{some ? 'Show only the floor' : 'Show everything'}</button>
        </div>
      )}
    </div>
  );
}
