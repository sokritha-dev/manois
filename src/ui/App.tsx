import { ReactFlowProvider } from '@xyflow/react';
import { useEffect } from 'react';
import { isDark, startClock, useStore } from '../state/store';
import { Canvas } from './Canvas';
import { Dialogs } from './Dialogs';
import { Dock, Transport } from './Dock';
import { Icon } from './icons';
import { SidePanel } from './Inspector';
import { Mission } from './Mission';
import { Palette } from './Palette';
import { ChapterSwitch, ClosedPanels, ViewMenu } from './Panels';
import { Brand, Logo } from './Logo';
import { OwnerArt } from './Owner';
import { money } from './format';
import { companyFrom } from '../state/company';

function useKeyboard() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useStore.getState();
      const t = e.target as HTMLElement;
      if (s.panel || t.closest('input:not([type=range]), textarea, select')) return;
      const command = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (command && key === 'z') (e.shiftKey ? s.redo : s.undo)();
      else if (command && key === 'y') s.redo();
      else if (command && key === 'd' && s.selected) s.duplicate(s.selected);
      else if ((key === 'delete' || key === 'backspace') && s.selected) s.remove(s.selected);
      else if (key === 'escape') s.select(null);
      else if (key === ' ' && !t.closest('button, [role=button]')) s.toggleRun();
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
}

function TopBar() {
  const canUndo = useStore((s) => s.past.length > 0);
  const canRedo = useStore((s) => s.future.length > 0);
  const progress = useStore((s) => s.progress);
  const workshop = useStore((s) => s.challenge === null);
  const company = companyFrom(progress);
  const dark = useStore(isDark);
  const { undo, redo, show, setSheet, select, setDark } = useStore.getState();
  return (
    <header className="top">
      <h1><a href="#home" aria-label="Manois, front page"><Logo size={34} /><Brand /></a></h1>
      <nav aria-label="Main">
        {workshop && <button onClick={() => show('designs')}>Designs</button>}
        {!workshop && <button onClick={() => show('website')}>Website</button>}
        <button className="top-more" onClick={() => show('loadtest')}>Find the limit</button>
        <button className="top-more" onClick={() => show('notebook')}>Notebook</button>
        <button className="top-more" onClick={() => show('guide')}>Guide</button>
      </nav>
      <ChapterSwitch at="top" />
      <div className="tools">
        <ViewMenu />
        <button className="round light-switch" onClick={() => setDark(!dark)} aria-label={dark ? 'Yellow background' : 'Black background'} title={dark ? 'Yellow background' : 'Black background'}><Icon name={dark ? 'sun' : 'moon'} /></button>
        <button className="owner" onClick={() => show('company')} aria-label={`Your company, ${progress.name}`}><span className="portrait"><OwnerArt owner={progress.owner} /></span><span><b>{progress.name}</b><small>{company.profit ? `${money(company.profit)} a month` : 'Just opened'}</small></span></button>
        <button className="round" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo"><Icon name="undo" /></button>
        <button className="round" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo"><Icon name="redo" /></button>
        <button className="round sheet-open" onClick={() => { select(null); setSheet(true); }} aria-label="Show problems" title="Show problems"><Icon name="info" /></button>
      </div>
    </header>
  );
}

export function App() {
  const message = useStore((s) => s.message);
  // Under attack, the light goes out, unless the player chose a background.
  const night = useStore(isDark);
  useEffect(() => {
    document.documentElement.classList.toggle('night', night);
    return () => document.documentElement.classList.remove('night');
  }, [night]);
  const panels = useStore((s) => s.panels);
  const peek = useStore((s) => s.peek);
  const chapter = useStore((s) => s.challenge !== null);
  const chosen = useStore((s) => s.design.nodes.some((n) => n.id === s.selected));
  const story = chapter && (panels.story || peek);
  // Choosing a part always shows its settings, even when tips are closed.
  const side = panels.side || chosen;
  const off = [!panels.parts && 'parts-off', !story && 'story-off', !side && 'side-off', !panels.numbers && 'numbers-off'].filter(Boolean).join(' ');
  useKeyboard();
  useEffect(startClock, []);
  return (
    <ReactFlowProvider>
      <div className={`app ${off}`}>
        <TopBar />
        {panels.parts && <Palette />}
        <main>
          <Canvas />
          <ClosedPanels />
          <Transport />
          {message && <p className="toast" role="status">{message}</p>}
        </main>
        <div className="aside">
          {story && <div className="float"><Mission /></div>}
          <SidePanel />
        </div>
        <Dock />
      </div>
      <Dialogs />
    </ReactFlowProvider>
  );
}
