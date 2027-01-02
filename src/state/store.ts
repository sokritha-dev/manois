import { create } from 'zustand';
import { labelOf, CHALLENGES, CHALLENGE_SECONDS, type TaleId, applyEvents, canCarry, isFree, judge, startRun, withFacts, type Challenge, type GoalResult } from '../content/challenges';
import { explain } from '../content/explain';
import { makeNode, whyNotConnect, wayToConnect } from '../engine/catalog';
import type { Finding } from '../engine/diagnose';
import { Simulation } from '../engine/sim';
import type { ConfigValue, Design, FaultAction, Kind } from '../engine/types';
import { nearestSquare, tidy } from '../content/layout';
import { completes } from '../content/milestones';
import { findChapter, TALES } from '../content/tales';
import { nextChapter } from './company';
import { baseKey, builtKey, draftKey, loadProgress, saveProgress, TALE_IDS, type Progress } from './progress';
import { fromText, load, save } from './storage';
import { signal } from '../visits';

export type Panel = 'intro' | 'guess' | 'website' | 'company' | 'designs' | 'loadtest' | 'guide' | 'party' | 'today' | 'notebook' | null;
export type PanelName = 'parts' | 'story' | 'side' | 'numbers';
export type Panels = Record<PanelName, boolean>;
export interface Outcome {
  results: GoalResult[];
  passed: boolean;
  cost: number;
  guess?: GuessResult;
}
/** What the player thinks will go wrong first: a part, or null for "nothing". */
export interface Guess { id: string | null; name: string }
export interface GuessResult { name: string; right: boolean; was: string }

export interface State {
  design: Design;
  past: Design[];
  future: Design[];
  /** A part or a connection. */
  selected: string | null;
  sim: Simulation;
  running: boolean;
  speed: number;
  /** Goes up whenever there are new numbers to show. */
  beat: number;
  /** True when the computer cannot keep up with the chosen speed. */
  slowed: boolean;
  panel: Panel;
  /** The stage of the company that the party is for. */
  party: number;
  sheet: boolean;
  /** Which panels are open. Kept between visits. */
  panels: Panels;
  /** Shows a finished test even when the story panel is closed. */
  peek: boolean;
  /** Shows all parts of a big design the same, and not only those of the chapter. */
  everything: boolean;
  /** The private network on the floor. Null means each chapter decides. */
  network: boolean | null;
  message: string | null;
  challenge: Challenge | null;
  outcome: Outcome | null;
  guess: Guess | null;
  /** Whether the question before the first test of a chapter is asked. */
  asks: boolean;
  /** The background: black, yellow, or null to let the story decide. Then it is yellow, and black under attack. */
  dark: boolean | null;
  setDark: (dark: boolean) => void;
  progress: Progress;
  /** Goes up when the canvas should fit everything on screen. */
  fit: number;

  addNode: (kind: Kind, at?: { x: number; y: number }) => string | null;
  moveNodes: (moves: { id: string; x: number; y: number }[]) => void;
  setConfig: (id: string, key: string, value: ConfigValue, merge?: boolean) => void;
  rename: (id: string, name: string) => void;
  connect: (from: string, to: string) => boolean;
  /** The part that the player is connecting right now, and the side where it began. */
  linking: { id: string; out: boolean; drag: boolean } | null;
  startLinking: (id: string, out: boolean, drag?: boolean) => void;
  /** Connects to this part, in the way round that works. Null stops. */
  finishLinking: (to: string | null) => void;
  remove: (id: string) => void;
  duplicate: (id: string) => void;
  edit: (change: (d: Design) => void) => void;
  select: (id: string | null) => void;
  undo: () => void;
  redo: () => void;
  open: (design: Design, challenge?: Challenge | null) => void;
  toggleRun: () => void;
  restart: () => void;
  /** Answers the question, or skips it with undefined, and starts the test. */
  answer: (guess?: Guess) => void;
  setAsks: (on: boolean) => void;
  setSpeed: (n: number) => void;
  fault: (id: string, action: FaultAction) => void;
  show: (panel: Panel) => void;
  /** Congratulates the owner on a finished stage. */
  celebrate: (stage: number) => void;
  setSheet: (open: boolean) => void;
  say: (message: string | null) => void;
  /** Changes the company, and saves it at once. */
  keep: (change: Partial<Progress>) => void;
  arrange: () => void;
  togglePanel: (panel: PanelName, open: boolean) => void;
  setNetwork: (show: boolean) => void;
}

const HISTORY = 100;
const clone = (d: Design): Design => structuredClone(d);

let nextId = Date.now() % 1e6;
let lastMerge = '';
let messageTimer: ReturnType<typeof setTimeout> | undefined;

export const useStore = create<State>((set, get) => {
  /** Every change to the design goes through here, so undo, autosave and the running system stay in step. */
  const commit = (changedDesign: Design, mergeKey = '') => {
    const { design: before, past, sim, challenge } = get();
    const design = challenge ? withFacts(challenge, changedDesign) : changedDesign;
    const merged = mergeKey !== '' && mergeKey === lastMerge;
    lastMerge = mergeKey;
    set({
      design, future: [],
      past: merged ? past : [...past, before].slice(-HISTORY),
    });
    changed(design, sim, challenge);
  };
  const changed = (design: Design, sim: Simulation, challenge: Challenge | null) => {
    if (challenge) {
      // A test counts only for the design it started with.
      set({ sim: startRun(challenge, design), running: false, outcome: null, guess: null, peek: false, beat: get().beat + 1 });
      save(draftKey(challenge.id), design);
    } else {
      sim.applyDesign(design);
      save('lab', design);
    }
  };

  return {
    design: { nodes: [], edges: [] }, past: [], future: [], selected: null, sim: new Simulation({ nodes: [], edges: [] }),
    running: false, speed: 1, beat: 0, slowed: false, panel: null, party: 0, sheet: false, panels: firstPanels(), peek: false, everything: false, network: load<boolean | null>('network', null), message: null, linking: null, challenge: null, outcome: null, guess: null, asks: load('asks', true), dark: load<boolean | null>('dark', null),
    progress: loadProgress(), fit: 0,

    addNode: (kind, at) => {
      const { design, challenge } = get();
      if (challenge && (kind === 'users' || kind === 'attacker')) {
        get().say('In the story, users and attackers arrive by themselves.');
        return null;
      }
      if (design.nodes.length >= 60) {
        get().say('That is the limit of 60 parts.');
        return null;
      }
      const id = `${kind}-${(nextId++).toString(36)}`;
      const spot = nearestSquare(at ?? middle(design), design.nodes);
      const same = design.nodes.filter((n) => n.kind === kind).length;
      const facts = challenge?.facts[kind] ?? {};
      const label = labelOf(kind, challenge);
      const name = same ? `${label} ${same + 1}` : label;
      const next = clone(design);
      next.nodes.push(makeNode(kind, id, Math.round(spot.x), Math.round(spot.y), facts, name));
      if (kind === 'attacker') {
        // Attack the same front door that the users have.
        const users = design.nodes.filter((n) => n.kind === 'users').map((n) => n.id);
        const doors = new Set(design.edges.filter((e) => users.includes(e.from)).map((e) => e.to));
        for (const to of doors) next.edges.push({ id: `${id}-${to}`, from: id, to });
      }
      commit(next);
      set({ selected: id });
      return id;
    },

    moveNodes: (moves) => {
      const next = clone(get().design);
      let moved = false;
      for (const m of moves) {
        const n = next.nodes.find((x) => x.id === m.id);
        if (n && (n.x !== m.x || n.y !== m.y)) {
          n.x = m.x;
          n.y = m.y;
          moved = true;
        }
      }
      if (!moved) return;
      // Moving a part does not change how the system behaves, so a finished test stays valid.
      const { past, design, challenge } = get();
      lastMerge = '';
      set({ design: next, past: [...past, design].slice(-HISTORY), future: [] });
      save(challenge ? draftKey(challenge.id) : 'lab', next);
    },

    setConfig: (id, key, value, merge = true) => {
      const { design, challenge } = get();
      const node = design.nodes.find((n) => n.id === id);
      if (!node || node.cfg[key] === value) return;
      if (challenge && !isFree(challenge, node.kind, key)) return;
      const next = clone(design);
      next.nodes.find((n) => n.id === id)!.cfg[key] = value;
      commit(next, merge ? `${id}.${key}` : '');
    },

    rename: (id, name) => {
      const next = clone(get().design);
      const node = next.nodes.find((n) => n.id === id);
      if (!node) return;
      node.name = name.slice(0, 40);
      const { design, past, challenge } = get();
      const merged = lastMerge === `${id}.name`;
      lastMerge = `${id}.name`;
      set({ design: next, past: merged ? past : [...past, design].slice(-HISTORY), future: [] });
      save(challenge ? draftKey(challenge.id) : 'lab', next);
    },

    connect: (from, to) => {
      const problem = whyNotConnect(get().design, from, to);
      if (problem) {
        get().say(problem);
        return false;
      }
      const { challenge } = get();
      const { design } = get();
      if (challenge?.door && from === 'users' && design.nodes.find((n) => n.id === to)?.kind !== 'dns') {
        get().say('Your customers only know your name. Connect the DNS instead.');
        return false;
      }
      const next = clone(get().design);
      next.edges.push({ id: `${from}-${to}`, from, to });
      commit(next);
      return true;
    },

    startLinking: (id, out, drag = false) => set({ linking: { id, out, drag }, ...(drag ? {} : { selected: null, sheet: false }) }),
    finishLinking: (to) => {
      const { linking, design } = get();
      set({ linking: null });
      if (!linking || !to || to === linking.id) return;
      const way = wayToConnect(design, linking.id, to, linking.out);
      if ('why' in way) get().say(way.why);
      else get().connect(way.from, way.to);
    },

    remove: (id) => {
      const { design, challenge, selected } = get();
      const node = design.nodes.find((n) => n.id === id);
      if (challenge && node && (node.kind === 'users' || node.kind === 'external' || node.kind === 'attacker')) {
        get().say(`${node.name}: this part belongs to the story, so it stays.`);
        return;
      }
      const edge = design.edges.find((e) => e.id === id);
      if (challenge?.door && (id === challenge.door || (edge?.to === challenge.door && edge.from === 'users'))) {
        get().say('Your customers only know your name, so they always go there first.');
        return;
      }
      if (challenge && edge && design.nodes.some((n) => n.id === edge.from && n.kind === 'attacker')) {
        get().say('You cannot disconnect an attacker. You can only defend yourself.');
        return;
      }
      const next = clone(design);
      next.nodes = next.nodes.filter((n) => n.id !== id);
      next.edges = next.edges.filter((e) => e.id !== id && e.from !== id && e.to !== id);
      commit(next);
      if (selected === id) set({ selected: null });
    },

    duplicate: (id) => {
      const { design } = get();
      const node = design.nodes.find((n) => n.id === id);
      if (!node) return;
      const copy = get().addNode(node.kind, { x: node.x + 40, y: node.y + 120 });
      if (!copy) return;
      const next = clone(get().design);
      next.nodes.find((n) => n.id === copy)!.cfg = { ...node.cfg };
      for (const e of design.edges) {
        if (e.from === id) next.edges.push({ id: `${copy}-${e.to}`, from: copy, to: e.to });
        if (e.to === id) next.edges.push({ id: `${e.from}-${copy}`, from: e.from, to: copy });
      }
      set({ past: get().past.slice(0, -1), design });
      commit(next);
    },

    edit: (change) => {
      const next = clone(get().design);
      change(next);
      commit(next);
    },

    select: (id) => set({ selected: id, ...(id ? { sheet: true } : {}) }),

    undo: () => {
      const { past, future, design, sim, challenge } = get();
      const before = past[past.length - 1];
      if (!before) return;
      lastMerge = '';
      set({ design: before, past: past.slice(0, -1), future: [design, ...future] });
      changed(before, sim, challenge);
    },
    redo: () => {
      const { past, future, design, sim, challenge } = get();
      const after = future[0];
      if (!after) return;
      lastMerge = '';
      set({ design: after, past: [...past, design], future: future.slice(1) });
      changed(after, sim, challenge);
    },

    open: (design, challenge = null) => {
      lastMerge = '';
      const ready = challenge ? withFacts(challenge, design) : design;
      set({
        design: ready, past: [], future: [], selected: null, challenge, outcome: null, guess: null, panel: null, sheet: false, peek: false,
        sim: challenge ? startRun(challenge, ready) : new Simulation(ready), running: !challenge, beat: 0,
        speed: challenge ? 4 : 1, fit: get().fit + 1,
      });
      if (!challenge) save('lab', ready);
      get().keep({ chapter: challenge?.id ?? null });
    },

    toggleRun: () => {
      const { running, outcome, challenge, design, sim, guess, asks, progress } = get();
      if (challenge && asks && !running && !outcome && !guess && sim.now === 0 && progress.guesses[challenge.id] === undefined && design.nodes.length > 1) {
        set({ panel: 'guess' });
        return;
      }
      if (challenge && outcome) set({ sim: startRun(challenge, design), outcome: null, running: true, peek: false });
      else set({ running: !running });
    },
    restart: () => {
      const { challenge, design } = get();
      set({ sim: challenge ? startRun(challenge, design) : new Simulation(design), outcome: null, beat: get().beat + 1, running: !challenge });
    },
    answer: (guess) => {
      const { challenge, progress, keep } = get();
      if (!guess && challenge) keep({ guesses: { ...progress.guesses, [challenge.id]: null } });
      set({ guess: guess ?? null, panel: null, running: true });
    },
    setDark: (wanted) => {
      // Yellow on a normal day is what the story does anyway, so the light can still go out under attack.
      const dark = !wanted && !underAttack(get()) ? null : wanted;
      save('dark', dark);
      set({ dark });
    },
    setAsks: (asks) => {
      save('asks', asks);
      set({ asks });
    },
    setSpeed: (speed) => set({ speed }),

    fault: (id, action) => {
      if (get().challenge) return;
      get().sim.fault(id, action);
      set({ beat: get().beat + 1 });
    },

    show: (panel) => set({ panel }),
    celebrate: (party) => set({ panel: 'party', party }),
    setSheet: (sheet) => set({ sheet }),
    say: (message) => {
      clearTimeout(messageTimer);
      set({ message });
      if (message) messageTimer = setTimeout(() => set({ message: null }), 5000);
    },
    keep: (change) => {
      saveProgress(change, get().progress.tale);
      set({ progress: { ...get().progress, ...change } });
    },
    setNetwork: (network) => {
      save('network', network);
      set({ network });
    },
    togglePanel: (panel, open) => {
      const panels = { ...get().panels, [panel]: open };
      save('panels', panels);
      set({ panels, ...(panel === 'story' && !open ? { peek: false } : {}) });
    },
    arrange: () => {
      get().moveNodes(tidy(get().design).nodes);
      set({ fit: get().fit + 1 });
    },
  };
});

/** A small screen, upright or on its side. The style sheet uses the same numbers. */
export function onPhone(): boolean {
  return typeof innerWidth !== 'undefined' && (innerWidth <= 760 || (innerHeight <= 520 && innerWidth <= 1180));
}

/** On a phone the floor needs the room, so the story begins closed. The introduction has just told it. */
function firstPanels(): Panels {
  const all: Panels = { parts: true, story: !onPhone(), side: true, numbers: true };
  const saved = load<Partial<Panels>>('panels', {});
  for (const key of Object.keys(all) as PanelName[]) if (typeof saved?.[key] === 'boolean') all[key] = saved[key];
  return all;
}

function middle(design: Design): { x: number; y: number } {
  const n = Math.max(1, design.nodes.length);
  const sum = (key: 'x' | 'y') => design.nodes.reduce((a, p) => a + p[key], 0) / n;
  return { x: sum('x'), y: sum('y') };
}

/** In one chapter nobody collects any numbers, until a monitoring part watches something. */
export const isBlind = (s: State): boolean => !!s.challenge?.blind && !s.outcome
  && !s.design.edges.some((e) => s.design.nodes.some((n) => n.id === e.from && n.kind === 'monitor'));

const underAttack = (s: State): boolean => s.design.nodes.some((n) => n.kind === 'attacker');
/** Whether the background is black now. */
export const isDark = (s: State): boolean => s.dark ?? underAttack(s);

/** Whether the private network is drawn on the floor. */
export const showsNetwork = (s: State): boolean => s.network ?? (s.challenge?.network || (s.challenge?.tale === 'pinego' && CHALLENGES.indexOf(s.challenge) >= CHALLENGES.findIndex((c) => c.network)));

/** Moves the simulation forward together with the clock on the wall. */
export function startClock(): () => void {
  let frame = 0;
  let last = performance.now();
  let shown = 0;
  let target = 0;
  let current: Simulation | null = null;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const elapsed = Math.min(100, now - last);
    last = now;
    const s = useStore.getState();
    if (s.sim !== current) {
      current = s.sim;
      target = s.sim.now;
    }
    if (!s.running) return;
    target += elapsed * s.speed;
    const end = CHALLENGE_SECONDS * 1000;
    if (s.challenge) {
      target = Math.min(target, end);
      // Planned trouble happens at exact seconds, so go one second at a time.
      const from = Math.floor(s.sim.now / 1000);
      if (s.sim.now % 1000 === 0 && target > s.sim.now) {
        const key = from;
        if (!fired.has(s.sim)) fired.set(s.sim, -1);
        if (fired.get(s.sim)! < key) {
          fired.set(s.sim, key);
          const said = applyEvents(s.challenge, s.design, s.sim, from, from + 1);
          if (said.length) s.say(said.map((x) => (/[.?!]$/.test(x) ? x : `${x}.`)).join(' '));
        }
      }
      target = Math.min(target, (from + 1) * 1000);
    }
    const kept = s.sim.runWithin(target, 14);
    if (!kept) target = Math.max(s.sim.now, target - elapsed * s.speed);
    if (now - shown > 120) {
      shown = now;
      useStore.setState({ beat: s.beat + 1, slowed: !kept });
    }
    if (s.challenge && s.sim.now >= end) finish(s.challenge, s.sim);
  };
  frame = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(frame);
}

// Counts how many people begin a chapter. Somebody who solved it before does not begin again.
useStore.subscribe((s, before) => {
  if (s.running && !before.running && s.challenge && !s.progress.solved.includes(s.challenge.id)) signal(s.challenge, 'started');
});

const fired = new WeakMap<Simulation, number>();

function finish(challenge: Challenge, sim: Simulation): void {
  const results = judge(challenge, sim.totals());
  const passed = results.every((r) => r.passed);
  const { progress, keep, guess, design } = useStore.getState();
  const checked = guess ? checkGuess(guess, passed, explain(challenge, design, sim.history, sim.totals(), results.filter((r) => !r.passed).map((r) => r.key)), design) : undefined;
  if (checked && progress.guesses[challenge.id] === undefined) keep({ guesses: { ...progress.guesses, [challenge.id]: checked.right } });
  const cost = Math.ceil(sim.totals().averageCost);
  // The party comes once, when the last chapter of a stage is solved for the first time.
  const milestone = passed && !progress.solved.includes(challenge.id) ? completes(challenge.id) : null;
  if (passed) {
    if (!progress.solved.includes(challenge.id)) signal(challenge, 'solved');
    save(builtKey(challenge.id), design);
    const profit = challenge.income - cost;
    const best = Math.max(profit, progress.profits[challenge.id] ?? -Infinity);
    keep({
      solved: progress.solved.includes(challenge.id) ? progress.solved : [...progress.solved, challenge.id],
      profits: { ...progress.profits, [challenge.id]: best },
    });
  }
  useStore.setState((s) => ({ running: false, outcome: { results, passed, cost, guess: checked }, peek: true, beat: s.beat + 1 }));
  if (milestone !== null) useStore.getState().celebrate(milestone);
}

/** Compares the guess with the parts that made a goal fail. More than one answer can be right. */
export function checkGuess(guess: Guess, passed: boolean, findings: Finding[], design: Design): GuessResult {
  if (passed) return { name: guess.name, right: guess.id === null, was: 'Nothing went wrong.' };
  const causes = findings.filter((f) => f.level === 'bad' && f.goals?.length && f.nodeId);
  const first = causes[0];
  const name = design.nodes.find((n) => n.id === first?.nodeId)?.name;
  return { name: guess.name, right: causes.some((f) => f.nodeId === guess.id), was: name ? `It was ${name}.` : 'Something was missing.' };
}

function saved(key: string): Design | null {
  const raw = load<unknown>(key, null);
  try {
    return raw ? fromText(JSON.stringify(raw)).design : null;
  } catch {
    // A damaged design is no reason to lose the chapter.
    return null;
  }
}

/** What the player built in the chapter before, if the story can go on with it. */
export function carried(c: Challenge): Design | null {
  const before = c.last;
  const design = before ? saved(builtKey(before.id)) : null;
  return design && canCarry(design, c) ? design : null;
}

/** A short number for a design. It ignores where the parts stand. */
function stamp(d: Design | null): number {
  const text = d ? JSON.stringify([d.nodes.map((n) => [n.id, n.name, n.cfg]), d.edges.map((e) => e.id).sort()]) : '';
  let h = 7;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return h;
}

/** Whether the work in a chapter began with the design that the player has now. A newer design always wins. */
function fits(c: Challenge, draft: Design, mine: Design | null): boolean {
  const base = load<number | null>(baseKey(c.id), null);
  if (base !== null) return base === stamp(mine);
  // Work from before this was written down: it fits when no part of the design is missing.
  return !mine || c.start(mine).nodes.every((n) => n.kind === 'attacker' || draft.nodes.some((x) => x.id === n.id && x.name === n.name));
}

/** After a save code: all the work in it belongs together. */
export function matchWork(): void {
  for (const t of TALE_IDS) for (const c of TALES[t].chapters) save(baseKey(c.id), stamp(carried(c)));
}

/** Puts one story aside and takes another one. Nothing is lost. */
function choose(tale: TaleId): void {
  save('tale', tale);
  useStore.setState({ progress: loadProgress(tale) });
}

/** Goes on with a story, at the place where it was left. */
export function openTale(tale: TaleId): void {
  if (useStore.getState().progress.tale !== tale) choose(tale);
  resume();
}

/** Opens a chapter where it was left. A chapter without any work in it begins with its introduction. */
export function openChapter(id: string, how: 'continue' | 'fresh' | 'ours' = 'continue'): void {
  const challenge = findChapter(id);
  if (!challenge) return;
  if (useStore.getState().progress.tale !== challenge.tale) choose(challenge.tale);
  const mine = how === 'ours' ? null : carried(challenge);
  const old = saved(draftKey(id));
  const draft = how === 'continue' && old && fits(challenge, old, mine) ? old : null;
  useStore.getState().open(draft ? withFacts(challenge, draft) : challenge.start(mine), challenge);
  if (how !== 'ours') save(baseKey(id), stamp(mine));
  // Work from another day is not lost. One Undo brings it back.
  if (!draft && old && how === 'continue') useStore.setState({ past: [withFacts(challenge, old)] });
  if (!draft && how === 'continue') useStore.getState().show('intro');
}

/** The free workshop, which opens after the last chapter. */
export function openLab(design?: Design): void {
  let ready = design;
  try {
    ready ??= fromText(JSON.stringify(load<unknown>('lab', {}))).design;
  } catch {
    ready = CHALLENGES[CHALLENGES.length - 1].solution();
  }
  useStore.getState().open(ready);
}

/** The solved chapters of all stories together. */
export const solvedAnywhere = (): string[] => TALE_IDS.flatMap((tale) => (tale === useStore.getState().progress.tale ? useStore.getState().progress : loadProgress(tale)).solved);

export const isFinished = (p: Progress): boolean => TALES[p.tale].chapters.every((c) => p.solved.includes(c.id));

/** The chapter to continue with, or null when the whole story is done. */
export function currentChapter(p: Progress): Challenge | null {
  // Someone who solved a chapter and left comes back to the next one.
  if (p.chapter && !p.solved.includes(p.chapter)) return findChapter(p.chapter)!;
  return TALES[p.tale].chapters[nextChapter(p.solved, p.tale)] ?? null;
}

/** Brings the owner back to where they stopped. */
export function resume(): void {
  const chapter = currentChapter(useStore.getState().progress);
  if (chapter) openChapter(chapter.id);
  else openLab();
}
