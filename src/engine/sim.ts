import { BOX_FILMS, BUSY_SECONDS, CATALOG, CONNECTIONS, DOOR_GUARDS, FAR_MS, FEED_LOOKUPS, FEED_MS, FILM_PRICE, FIREWALL, FRIEND_LOOKUPS, FUNCTION_PRICE, GRAPH_MS, HOST_FILMS, nearMs, NEAR_LOOKUPS, PLACE_MS, INBOX_MS, LIGHT_LINES, FORWARDS, BELIEVES, MODELS, NETWORKS, OWN_MODEL, PACKED, REPAIR_SECONDS, STORE_SLOTS, TOOLS, cleanConfig, monthlyCost } from './catalog';
import { EventHeap } from './heap';
import { Histogram } from './histogram';
import { PopularKeys, Random } from './random';
import type {
  Attack, Cause, Config, Design, DesignNode, Failure, FailureReason, FaultAction, InstanceView, Kind, NodeStats, Outcome, RequestKind, Result,
  Security, Snapshot, Totals,
} from './types';

type Done = (result: Result) => void;

interface Request {
  kind: RequestKind;
  key: number;
  /** The address it comes from. Attackers have negative ones. */
  visitor: number;
  /** Some requests are more work than others. */
  work?: number;
  /** Opens the page with the reports. */
  report?: boolean;
  /** Opens the page with the last twenty orders. */
  history?: boolean;
  /** One server asks another one for the names of products. */
  names?: boolean;
  /** True for reports from machines. No team waits for those. */
  quiet?: boolean;
  /** Written by somebody with millions of followers. */
  star?: boolean;
  /** Comes from the other side of the world. */
  far?: boolean;
  /** Needs a driver, who can only do one ride at a time. */
  ride?: boolean;
  /** The bank already took the money for this one. */
  paid?: boolean;
  /** The other phone is off. */
  off?: boolean;
  /** It disappears on the way to the other phone, and nobody notices it. */
  drops?: boolean;
  /** Which chat it belongs to, when the order is important. */
  chat?: number;
  /** For a family group, so it has to be brought to every member. */
  group?: boolean;
  /** People want to send this one on. */
  rumour?: boolean;
  /** The payment has a number of its own, so the bank knows it when it comes again. */
  numbered?: boolean;
  attack?: Attack;
  /** Set when a server passed an attacker's text to the database as a command. */
  dangerous?: boolean;
  viaServer?: boolean;
  /** Questions only: the model got the facts, and the answer was not true. */
  grounded?: boolean;
  wrong?: boolean;
  /** Orders only: the teams that already got the message. */
  heard?: Set<string>;
}

/** One request being handled, or waiting to be handled, by one machine. */
interface Job {
  finished: boolean;
  running: boolean;
  arrived: number;
  done: Done;
  work: (job: Job) => void;
}

/** First-in first-out line with cheap removal from the front. */
class Line<T> {
  private items: T[] = [];
  private head = 0;

  get length(): number {
    return this.items.length - this.head;
  }

  push(item: T): void {
    this.items.push(item);
  }

  shift(): T | undefined {
    if (this.head >= this.items.length) return undefined;
    const item = this.items[this.head++];
    if (this.head > 1024 && this.head * 2 > this.items.length) {
      this.items = this.items.slice(this.head);
      this.head = 0;
    }
    return item;
  }

  first(): T | undefined {
    return this.items[this.head];
  }

  drain(): T[] {
    const rest = this.items.slice(this.head);
    this.items = [];
    this.head = 0;
    return rest;
  }
}

interface Machine {
  id: number;
  state: 'up' | 'booting' | 'down' | 'draining';
  downAt: number;
  busy: number;
  running: Set<Job>;
  line: Line<Job>;
  /** Busy slots multiplied by time, for utilization. */
  busyArea: number;
  areaSince: number;
  fullSince: number;
  /** True when a person or a test turned it off, so it does not restart by itself. */
  held: boolean;
  /** True when a mistake in one page stopped it. */
  tripped?: boolean;
}

interface QueuedJob {
  request: Request;
  since: number;
  tries: number;
}

interface Breaker {
  recent: boolean[];
  openUntil: number;
  trying: boolean;
}

interface Edge {
  id: string;
  from: Part;
  to: Part;
  count: number;
  failed: number;
  attacks: number;
}

interface Part {
  node: DesignNode;
  cfg: Config;
  machines: Machine[];
  outs: Edge[];
  ins: Part[];
  turn: number;
  slow: number;
  errorShare: number;
  // Traffic counted since the last snapshot.
  arrived: number;
  failed: number;
  blocked: number;
  stolen: number;
  latency: Histogram;
  hits: number;
  lookups: number;
  stale: number;
  // Kinds of memory. Each part only uses its own.
  primary: number;
  stored: Map<number, number>;
  written: Map<number, number>;
  tokens: number;
  tokensAt: number;
  visitors: Map<number, { tokens: number; at: number }>;
  /** DNS only: the address each visitor still remembers. */
  remembered: Map<string, { edge: Edge; until: number }>;
  queue: Line<QueuedJob>;
  dead: number;
  /** AI model only: questions since the last snapshot, and what they cost. */
  questions: number;
  spend: number;
  /** Cache only: remembered answers that were not true. */
  misled: Set<number>;
  /** Cache only: values that somebody is getting right now, and who waits for each. */
  asking: Map<number, Done[]>;
  /** Server only: how many values it tries to repair right now. */
  repairing: number;
  /** Event stream only: what each reader still has to read. */
  unread: Map<string, Line<QueuedJob>>;
  /** Function only: when each sleeping copy last worked. */
  warm: number[];
  /** Database only: orders saved since the last backup, and since the beginning. */
  fresh: number;
  saved: number;
  wipedUntil: number;
  /** Database only: the data is still there, but criminals locked it. */
  ransomed: boolean;
  copiedAt: number;
  /** Server only: a broken new version, and the share of requests that meet it. */
  bad: { share: number; until: number } | null;
  /** One page of the program has a mistake that stops all of it. */
  badPage: boolean;
  /** Nobody can repair this one. */
  gone: boolean;
  /** Can answer questions, or can work with data, itself or through what is behind it. */
  answers: boolean;
  /** Whether a request about a digital card can get to a blockchain from here. */
  chains: boolean;
  /** Whether a message can get to a waiting room from here. */
  boxes: boolean;
  /** Waiting room only: messages for phones that are still off. */
  kept: number;
  /** Blockchain only: when the next change can be written. */
  nextFree: number;
  stores: boolean;
  breakers: Map<string, Breaker>;
  quietSince: number;
  /** Customers who only know the name of the shop, and no address. */
  nameOnly?: boolean;
}

export interface SimOptions {
  seed?: number;
  /** Real services have a long slow tail (log-normal). Exponential is used to check against queueing theory. */
  serviceTimes?: 'logNormal' | 'exponential' | 'fixed';
  /** Used by challenges. Requests fail when the data they need has nowhere to come from. */
  strict?: { needsExternal: boolean; /** A server may keep orders in its own memory, for as long as it runs. */ memory?: boolean; /** How many teams have to hear about each order. */ teams?: number };
}

const HOP_MS = 1; // network time for one call, there and back
const REFUSED_MS = 1;
const SNAPSHOT_MS = 1000;
const HISTORY = 180;
const CRASH_AFTER_MS = 5000;
const RESTART_MS = 8000;
/** How many orders stand on the page "My orders", and the work for one name and for all of them in one answer. */
const OLD_ORDERS = 20;
const NAME_WORK = { one: 0.3, all: 0.5 };
/** A report has to add up many orders. */
const REPORT_WORK = 4;
const SCALE_DOWN_AFTER_MS = 4000;
const FAILOVER_MS = 5000;
const BREAKER_WINDOW = 20;
const BREAKER_OPEN_MS = 5000;
/** One in this many guessed passwords is right. */
const LUCKY_GUESS = 2000;
/** One in this many unencrypted requests shows a listener something useful. */
const OVERHEARD = 400;
/** How long a machine needs to start again after somebody pulled the plug. */
const PLUG_MS = 1500;
/** How long a machine is away after the chaos monkey found it. */
const MONKEY_MS = 12000;
/** A server gives a job to a worker, and gets a quick yes. */
const HAND_OVER_MS = 3;
/** How often a worker tries a job that it got straight from a server. */
const OWN_TRIES = 3;
/** One in this many trick questions makes a model say something it should not. */
const GULLIBLE = 10;
/** The share of trick questions that an AI guard stops. */
const GUARD = 0.995;
/** Questions and products share a cache, so their keys must not be the same. */
/** Out of a hundred stolen staff passwords, a few still get in: a tired colleague presses "yes" on the phone. */
const TIRED_YES = 0.03;
/** How long the node and the blockchain each need for a look-up, and how long a change may wait for its turn. */
const CHAIN_READ_MS = 60;
const CHAIN_PATIENCE_MS = 60000;
/** How often a thief also has a computer from inside the company. */
const STOLEN_LAPTOP = 0.005;
/** One in this many pages that a single job needs is worth stealing. */
const OWN_WORK = 30;
/** Criminals who found an open door come back this often. */
const RANSOM_AGAIN_MS = 20000;
/** Parts that run your code, and need the secret key. */
const HOLDS_KEY: DesignNode['kind'][] = ['server', 'worker', 'function'];
/** How long it takes to put a backup back, and to stop a bad release. */
const RESTORE_MS = 4000;
const ROLLBACK_MS = 6000;
/** A release goes on to everyone after this, unless something stops it. */
const ROLLOUT_MS = 10000;
/** How long a function copy stays ready after its last call. */
const WARM_MS = 15000;
/** Phones without an open line ask again this often. */
const ASK_AGAIN_S = 3;
/** How many drivers there are on the live map. */
const DRIVERS = 50;
const QUESTION_KEYS = 1e7;
const STORES: DesignNode['kind'][] = ['feed', 'graph', 'geo', 'inbox'];
/** How long a phone is off, until it comes back and gets its messages. */
const PHONE_OFF_MS = 15000;
/** A family group has this many times more work than one person. */
const GROUP_WORK = 12;
/** After this time, somebody sends a rumour on. There is an end to the number of people who can type. */
const GOSSIP_MS = 4000;
const GOSSIPS = 9000;
/** How often a phone looks for a connection before it is out of battery. */
const STUBBORN_TRIES = 12;
/** How many free drivers wait near the same place, and how long it takes to ask the next one. */
const FREE_DRIVERS = 30;
const NEXT_DRIVER_MS = 2;
/** What a higher price does: the share of people who do not ride now, and how many more rides the drivers take. */
const SURGE_WALKS = 0.25;
const SURGE_DRIVERS = 1.5;
const STORE_LINE = 400;
/** A server that repairs values by itself asks again after this time, for so many values at the same time. */
const REPAIR_AGAIN_MS = 60;
const REPAIRS = 2000;
const BRAINS: DesignNode['kind'][] = ['model', 'gpu', 'guard'];
/** How long DNS needs to notice that a place is down. */
const DNS_NOTICE_MS = 3000;
const noSecurity = (): Security => ({ attacks: 0, stopped: 0, accounts: 0, leaks: 0, mistakes: 0 });

export class Simulation {
  now = 0;
  history: Snapshot[] = [];

  private heap = new EventHeap();
  private random: Random;
  private keys = new Map<number, PopularKeys>();
  private parts = new Map<string, Part>();
  private order: Part[] = [];
  private nextMachine = 1;
  private times: NonNullable<SimOptions['serviceTimes']>;
  private strict: SimOptions['strict'];

  // Counted since the last snapshot.
  private failures = new Map<string, Failure>();
  private jobFailures = new Map<string, Failure>();
  private answered: Snapshot['answered'] = { static: 0, read: 0, write: 0, ask: 0, watch: 0, card: 0, send: 0, film: 0, feed: 0, friends: 0, near: 0, place: 0 };
  private lostOrders = 0;
  private expected = 0;
  private delivered = 0;
  private wrong = 0;
  private allAnswers = 0;
  private allWrong = 0;
  private ok = 0;
  private lost = 0;
  private offered = 0;
  private attempts = 0;
  private latency = new Histogram();
  private reasons: Partial<Record<FailureReason, number>> = {};
  private blame: Record<string, number> = {};

  private security = noSecurity();
  private visitor = 0;
  /** Drivers that somebody is giving a ride to right now. */
  private held = new Map<number, number>();
  private double = 0;
  private twice = 0;
  /** Messages that never arrived, by the reason. */
  private gone = { off: 0, dropped: 0, burned: 0 };
  private mixed = 0;
  /** For each chat: which messages are on their way, the newest one that arrived, and who waits for an older one. */
  private chats = new Map<number, { next: number; open: Set<number>; newest: number; waiting: Map<number, () => void> }>();
  private rumours = 0;
  /** From when each kind of attack is locked out. */
  private caught = new Map<Attack, number>();

  // Counted over the whole run.
  /** Everything that attackers did since the start. */
  readonly allSecurity = noSecurity();
  private allLatency = new Histogram();
  private allOk = 0;
  private allLost = 0;
  private costSum = 0;
  private snapshots = 0;

  constructor(design: Design, options: SimOptions = {}) {
    this.random = new Random(options.seed ?? 1);
    this.times = options.serviceTimes ?? 'logNormal';
    this.strict = options.strict;
    this.applyDesign(design);
    this.heap.push(SNAPSHOT_MS, () => this.tick());
  }

  // ---------------------------------------------------------------- running

  runUntil(t: number): void {
    while (this.heap.peekTime() <= t) this.step();
    this.now = t;
  }

  /** Runs until `t`, but stops early once `budgetMs` of real time is used. Returns false if it stopped early. */
  runWithin(t: number, budgetMs: number): boolean {
    const start = performance.now();
    let n = 0;
    while (this.heap.peekTime() <= t) {
      this.step();
      if ((++n & 511) === 0 && performance.now() - start > budgetMs) return false;
    }
    this.now = t;
    return true;
  }

  private step(): void {
    const event = this.heap.pop()!;
    this.now = event.t;
    event.run();
  }

  private after(ms: number, run: () => void): void {
    this.heap.push(this.now + ms, run);
  }

  private duration(mean: number, part: Part): number {
    const ms = mean * part.slow;
    if (this.times === 'fixed') return ms;
    return this.times === 'exponential' ? this.random.exponential(ms) : this.random.logNormal(ms);
  }

  // ---------------------------------------------------------------- changing the design while it runs

  applyDesign(design: Design): void {
    const next = new Map<string, Part>();
    for (const node of design.nodes) {
      const old = this.parts.get(node.id);
      const cfg = cleanConfig(node.kind, node.cfg);
      // Two things that only a story can set: how heavy the work is, and that nobody waits for it.
      if (node.kind === 'users') Object.assign(cfg, { work: Number(node.cfg.work ?? 1), quiet: node.cfg.quiet === true });
      const part = old ?? this.newPart(node, cfg);
      part.node = node;
      part.cfg = cfg;
      next.set(node.id, part);
    }
    const removed = [...this.parts.values()].filter((p) => !next.has(p.node.id));
    const isNew = design.nodes.filter((n) => !this.parts.has(n.id));
    this.parts = next;
    this.order = [...next.values()];
    for (const part of this.order) {
      part.ins = [];
    }
    for (const part of this.order) {
      const before = new Map(part.outs.map((e) => [e.id, e]));
      part.outs = design.edges
        .filter((e) => e.from === part.node.id && next.has(e.to))
        .map((e) => before.get(e.id) ?? { id: e.id, from: part, to: next.get(e.to)!, count: 0, failed: 0, attacks: 0 });
      for (const edge of part.outs) edge.to.ins.push(part);
    }
    for (const part of this.order) {
      part.answers = ['model', 'gpu'].includes(part.node.kind);
      part.chains = part.node.kind === 'chain';
      part.boxes = part.node.kind === 'inbox';
      part.stores = ['db', 'external', 'queue', 'storage', 'inbox'].includes(part.node.kind);
    }
    // What a part can reach travels back along the roads, one step in each round.
    for (let changed = true; changed;) {
      changed = false;
      for (const part of this.order) for (const { to } of part.outs) {
        if ((to.answers && !part.answers) || (to.stores && !part.stores) || (to.chains && !part.chains) || (to.boxes && !part.boxes)) changed = true;
        part.answers ||= to.answers;
        part.chains ||= to.chains;
        part.boxes ||= to.boxes;
        part.stores ||= to.stores;
      }
    }
    for (const part of this.order) this.fitMachines(part);
    for (const part of removed) for (const m of part.machines) this.stop(part, m, true);
    for (const node of isNew) if (node.kind === 'users' || node.kind === 'attacker') this.scheduleArrival(next.get(node.id)!);
    for (const part of this.order) {
      for (const m of part.machines) this.pump(part, m);
      if (part.node.kind === 'queue' || part.node.kind === 'stream') this.dispatch(part);
    }
  }

  private newPart(node: DesignNode, cfg: Config): Part {
    return {
      node, cfg, machines: [], outs: [], ins: [], turn: 0, slow: 1, errorShare: 0, arrived: 0, failed: 0, blocked: 0, stolen: 0,
      latency: new Histogram(), hits: 0, lookups: 0, stale: 0, primary: -1, stored: new Map(), written: new Map(),
      tokens: num(cfg, 'burst') || 0, tokensAt: this.now, queue: new Line(), dead: 0, questions: 0, spend: 0, misled: new Set(), asking: new Map(), repairing: 0, answers: false, chains: false, boxes: false, kept: 0, nextFree: 0, stores: false, unread: new Map(), warm: [], fresh: 0, saved: 0, wipedUntil: 0, ransomed: false, copiedAt: this.now, bad: null, badPage: false, gone: false, visitors: new Map(), remembered: new Map(), breakers: new Map(),
      quietSince: this.now,
    };
  }

  private newMachine(state: Machine['state']): Machine {
    return {
      id: this.nextMachine++, state, downAt: 0, busy: 0, running: new Set(), line: new Line(), busyArea: 0,
      areaSince: this.now, fullSince: -1, held: false,
    };
  }

  private wantedMachines(part: Part): number {
    if (part.node.kind === 'db') return 1 + num(part.cfg, 'replicas');
    if (part.node.kind === 'server' || part.node.kind === 'worker' || part.node.kind === 'gpu' || part.node.kind === 'live' || part.node.kind === 'box' || STORES.includes(part.node.kind)) return num(part.cfg, 'copies');
    return 1;
  }

  private fitMachines(part: Part): void {
    const wanted = this.wantedMachines(part);
    const active = part.machines.filter((m) => m.state !== 'draining');
    if (part.node.kind === 'server' && part.cfg.autoscale && active.length > 0) {
      // Autoscaling owns the count. The setting is only the smallest number.
      for (let i = active.length; i < wanted; i++) part.machines.push(this.newMachine('up'));
      return;
    }
    for (let i = active.length; i < wanted; i++) part.machines.push(this.newMachine('up'));
    for (let i = active.length - 1; i >= wanted; i--) {
      const removable = active.filter((m) => m.id !== part.primary);
      const m = removable[removable.length - 1];
      active.splice(active.indexOf(m), 1);
      this.stop(part, m, true);
      part.machines.splice(part.machines.indexOf(m), 1);
    }
    if (part.node.kind === 'db' && !part.machines.some((m) => m.id === part.primary)) {
      part.primary = part.machines[0].id;
    }
  }

  // ---------------------------------------------------------------- faults

  fault(nodeId: string, action: FaultAction): void {
    const part = this.parts.get(nodeId);
    if (!part) return;
    switch (action) {
      case 'kill':
        for (const m of part.machines) this.crash(part, m, true);
        break;
      case 'killOne': {
        const up = part.machines.filter((m) => m.state === 'up');
        const m = up.find((x) => x.id === part.primary) ?? up[0];
        if (m) this.crash(part, m, true);
        break;
      }
      case 'restore':
        part.gone = false;
        for (const m of part.machines) if (m.state === 'down') this.start(part, m);
        break;
      case 'destroy':
        part.gone = true;
        for (const m of part.machines) this.crash(part, m, true);
        break;
      case 'wipe': {
        // A replica repeats the mistake at once. Only an older copy helps.
        const saved = part.ins.some((x) => x.node.kind === 'backup' && x.machines[0].state === 'up');
        this.lostOrders += saved ? part.fresh : part.saved;
        part.fresh = part.saved = 0;
        part.wipedUntil = saved ? this.now + RESTORE_MS : Infinity;
        part.ransomed = false;
        break;
      }
      case 'badRelease': {
        const pipeline = part.ins.find((x) => x.node.kind === 'release');
        const share = pipeline ? num(pipeline.cfg, 'firstTo') / 100 : 1;
        // With very few customers, it takes longer to be sure that something is wrong.
        const until = pipeline?.cfg.rollback ? this.now + ROLLBACK_MS * (share < 0.05 ? 2 : 1) : Infinity;
        const bad = part.bad = { share, until };
        this.after(ROLLOUT_MS, () => { bad.share = 1; });
        break;
      }
      // Every server runs the same program, so the mistake is in all of them.
      case 'badPage': for (const p of this.order) p.badPage = p.node.kind === 'server'; break;
      case 'restart':
        // Whatever was only in the memory of the machine is gone.
        for (const m of part.machines) {
          this.crash(part, m, true);
          this.after(PLUG_MS, () => this.start(part, m));
        }
        this.lostOrders += part.saved;
        if (part.saved) part.wipedUntil = Infinity;
        part.saved = 0;
        break;
      case 'newName': part.nameOnly = true; break;
      case 'slow': part.slow = 8; break;
      case 'normalSpeed': part.slow = 1; break;
      case 'errors': part.errorShare = 0.5; break;
      case 'wrong': part.errorShare = 1; break;
      case 'noErrors': part.errorShare = 0; break;
    }
  }

  condition(nodeId: string): { slow: boolean; errors: boolean; down: number } {
    const part = this.parts.get(nodeId);
    if (!part) return { slow: false, errors: false, down: 0 };
    return {
      slow: part.slow > 1,
      errors: part.errorShare > 0,
      down: part.machines.filter((m) => m.state === 'down').length,
    };
  }

  private crash(part: Part, m: Machine, held: boolean): void {
    if (m.state === 'down') {
      m.held = m.held || held;
      return;
    }
    m.held = held;
    this.stop(part, m, false);
    if (part.node.kind === 'cache') part.stored.clear();
    if (part.node.kind === 'inbox' && part.kept > 0) {
      // Every message waits on one machine only. The twin has the same ones, and goes on.
      const burned = part.cfg.twin ? 0 : Math.ceil(part.kept / Math.max(1, part.machines.filter((x) => x.state === 'up').length + 1));
      part.kept -= burned;
      this.gone.burned += burned;
      this.lostOrders += burned;
    }
    if (part.node.kind === 'db' && part.primary === m.id && part.machines.length > 1) {
      this.after(FAILOVER_MS, () => {
        if (m.state !== 'down' || part.primary !== m.id) return;
        const next = part.machines.find((x) => x.state === 'up');
        if (next) part.primary = next.id;
      });
    }
    if (!held) this.after(RESTART_MS, () => { if (m.state === 'down' && !m.held) this.start(part, m); });
  }

  private start(part: Part, m: Machine): void {
    m.state = 'up';
    m.held = m.tripped = false;
    m.fullSince = -1;
    for (const source of part.ins) if (source.node.kind === 'queue' || source.node.kind === 'stream') this.dispatch(source);
  }

  /** Fails everything on a machine and turns it off. */
  private stop(part: Part, m: Machine, removed: boolean): void {
    this.track(m);
    m.state = 'down';
    m.downAt = this.now;
    const lost = [...m.running, ...m.line.drain()];
    m.running.clear();
    m.busy = 0;
    for (const job of lost) {
      if (job.finished) continue;
      job.finished = true;
      if (!removed) part.failed++;
      job.done(fail('crashed', part, whyDown(m)));
    }
  }

  // ---------------------------------------------------------------- machines with slots and a waiting line

  private slots(part: Part): number {
    return num(part.cfg, 'slots') || (STORES.includes(part.node.kind) ? STORE_SLOTS : Infinity);
  }

  private track(m: Machine): void {
    m.busyArea += m.busy * (this.now - m.areaSince);
    m.areaSince = this.now;
  }

  private serve(part: Part, m: Machine | undefined, done: Done, work: (job: Job) => void): void {
    part.arrived++;
    if (!m || m.state === 'down' || m.state === 'booting') {
      part.failed++;
      this.after(REFUSED_MS, () => done(fail('crashed', part, whyDown(m))));
      return;
    }
    const job: Job = { finished: false, running: false, arrived: this.now, done, work };
    if (m.busy < this.slots(part)) {
      this.begin(m, job);
    } else if (m.line.length < (STORES.includes(part.node.kind) ? STORE_LINE : num(part.cfg, 'line'))) {
      m.line.push(job);
    } else {
      part.failed++;
      this.after(REFUSED_MS, () => done(fail('overload', part, 'line-full')));
    }
  }

  private begin(m: Machine, job: Job): void {
    this.track(m);
    m.busy++;
    m.running.add(job);
    job.running = true;
    job.work(job);
  }

  private finish(part: Part, m: Machine, job: Job, result: Result): void {
    if (job.finished) return;
    job.finished = true;
    this.track(m);
    m.busy--;
    m.running.delete(job);
    part.latency.add(this.now - job.arrived);
    if (isFailure(result)) part.failed++;
    this.pump(part, m);
    job.done(result);
  }

  private pump(part: Part, m: Machine): void {
    if (m.state === 'down' || m.state === 'booting') return;
    const slots = this.slots(part);
    while (m.busy < slots && m.line.length) this.begin(m, m.line.shift()!);
  }

  // ---------------------------------------------------------------- calls between parts

  /** Sends a request along a connection. */
  private call(edge: Edge, request: Request, done: Done, machine?: Machine): void {
    edge.count++;
    if (request.attack) edge.attacks++;
    this.after(HOP_MS, () => this.receive(edge, request, (result) => {
      if (isFailure(result)) edge.failed++;
      done(result);
    }, machine));
  }

  private receive(edge: Edge, request: Request, done: Done, machine?: Machine): void {
    const part = edge.to;
    const kind = part.node.kind;
    // DNS only gives the address. The visitor behind it is still a stranger.
    const outsider = ['users', 'attacker', 'dns'].includes(edge.from.node.kind);
    if (kind === 'dns') return this.dnsReceive(part, request, done);
    if (outsider && part.cfg.private === true) return this.block(part, done, 'private-door');
    if (outsider && part.cfg.https === false && !this.helped(part, 'certs') && !request.attack && request.kind !== 'static' && request.kind !== 'film') this.overhear(part);
    if (kind === 'server') return this.serverReceive(part, request, done, machine);
    if (kind === 'db') return this.dbReceive(part, request, done);
    if (kind === 'gpu') return this.gpuReceive(part, request, done);
    if (STORES.includes(kind)) return this.storeReceive(part, request, done);
    if (kind === 'function') return this.functionReceive(part, request, done);

    part.arrived++;
    const box = kind === 'box' ? part.machines.find((m) => m.state === 'up') ?? part.machines[0] : part.machines[0];
    if (!box || box.state === 'down') {
      part.failed++;
      this.after(REFUSED_MS, () => done(fail('crashed', part, whyDown(box))));
      return;
    }
    if (part.errorShare > 0 && this.random.next() < part.errorShare) {
      part.failed++;
      this.after(REFUSED_MS, () => done(fail('error', part, 'broken')));
      return;
    }
    const start = this.now;
    const finish: Done = (result) => {
      part.latency.add(this.now - start);
      if (isFailure(result)) part.failed++;
      done(result);
    };
    switch (kind) {
      case 'cdn': return this.cdnReceive(part, request, finish);
      case 'waf':
      case 'shield':
      case 'captcha': return this.firewallReceive(part, request, finish);
      case 'gateway': return this.gatewayReceive(part, request, finish);
      case 'lb': return this.balance(part, request, finish);
      case 'cache': return this.cacheReceive(part, request, finish);
      case 'queue': return this.queueReceive(part, request, finish);
      case 'stream': return this.streamReceive(part, request, finish);
      case 'worker': return this.workerReceive(part, request, finish);
      case 'live': return this.liveReceive(part, request, finish);
      case 'box': return this.boxReceive(part, request, finish);
      case 'external': return this.externalReceive(part, request, finish);
      case 'chain': return this.chainReceive(part, request, finish);
      case 'rpc': return this.nodeReceive(part, request, finish);
      case 'indexer':
        if (!part.chains) return finish(fail('unreachable', part, 'nothing-behind'));
        this.after(this.duration(num(part.cfg, 'latency'), part), () => finish(good(part)));
        return;
      case 'nat':
        this.after(num(part.cfg, 'latency') * part.slow, () => this.forward(part, this.wayOut(part, request), request, finish));
        return;
      case 'model': return this.modelReceive(part, request, finish);
      case 'guard': return this.guardReceive(part, request, finish);
      case 'vector':
      case 'storage':
        if (request.kind === 'film' && !this.filmRoom(part, HOST_FILMS)) return finish(fail('overload', part, 'films-full'));
        if (request.kind === 'static' && num(part.cfg, 'disk') > 0 && !this.filmRoom(part, num(part.cfg, 'disk') * (part.cfg.packed ? PACKED : 1))) return finish(fail('overload', part, 'photos-full'));
        this.after(this.duration(num(part.cfg, 'latency'), part), () => finish(good(part)));
        return;
      default:
        return finish(fail('unreachable', part, 'nothing-behind'));
    }
  }

  /** Looks up where to go, unless the visitor still remembers. Requests then go there directly, not through DNS. */
  private dnsReceive(part: Part, request: Request, done: Done): void {
    part.arrived++;
    const finish: Done = (result) => {
      if (result.outcome === 'crashed' && result.at === part.node.id) part.failed++;
      done(result);
    };
    let choices = this.suited(this.entrances(part, request), request);
    if (part.cfg.routing === 'near') choices = this.nearest(choices, request);
    if (choices.length === 0) return finish(fail('unreachable', part, part.outs.length ? 'files-only' : 'nothing-behind'));
    const key = `${request.visitor}${request.kind === 'static' ? 'f' : request.kind === 'film' ? 'v' : ''}`;
    const known = part.remembered.get(key);
    if (known && known.until > this.now && choices.includes(known.edge)) return this.call(known.edge, request, finish);
    if (part.machines[0].state !== 'up') {
      this.after(REFUSED_MS, () => finish(fail('crashed', part, whyDown(part.machines[0]))));
      return;
    }
    // A wrong change makes the name disappear. Who still remembers the address notices nothing.
    if (part.bad && this.now < part.bad.until && this.random.next() < part.bad.share) {
      this.after(REFUSED_MS, () => { part.failed++; done(fail('error', part, 'bad-release')); });
      return;
    }
    const works = (edge: Edge) => this.opens(edge.to);
    const healthy = part.cfg.routing === 'simple' ? choices : choices.filter(works);
    const usable = healthy.length ? healthy : choices;
    const edge = part.cfg.routing === 'failover' ? usable[0] : usable[part.turn++ % usable.length];
    this.after(num(part.cfg, 'latency') * part.slow, () => {
      part.remembered.set(key, { edge, until: this.now + num(part.cfg, 'ttl') * 1000 });
      this.call(edge, request, finish);
    });
  }

  /** Photos come from a CDN that is everywhere. Everything else goes to the place on the same side of the world. */
  private nearest(choices: Edge[], request: Request): Edge[] {
    const files = request.kind === 'static' ? choices.filter((e) => ['cdn', 'storage'].includes(e.to.node.kind)) : [];
    if (files.length) return files;
    const side = choices.filter((e) => (e.to.cfg.place === 'far') === !!request.far);
    return side.length ? side : choices;
  }

  private cdnReceive(part: Part, request: Request, done: Done): void {
    const latency = this.duration(num(part.cfg, 'latency'), part);
    if (request.kind === 'film') {
      const room = num(part.cfg, 'room');
      if (room > 0 && !this.filmRoom(part, room)) return done(fail('overload', part, 'films-full'));
      part.questions++;
    }
    if (request.kind === 'static' || request.kind === 'film') {
      part.lookups++;
      if (this.random.next() * 100 < num(part.cfg, 'hitPct')) {
        part.hits++;
        this.after(latency, () => done(good(part)));
        return;
      }
    }
    const storage = part.outs.filter((e) => e.to.node.kind === 'storage');
    const servers = part.outs.filter((e) => e.to.node.kind !== 'storage');
    const choices = (request.kind === 'static' || request.kind === 'film') && storage.length ? storage : servers;
    this.after(latency / 2, () => this.forward(part, choices, request, done));
  }

  /** Films are so heavy that a part can only send so many pieces a second. */
  private filmRoom(part: Part, perSecond: number): boolean {
    return this.takeToken(part, perSecond, perSecond * 0.5);
  }

  /** The film comes from inside the internet company. A film that is not in the box comes from the part behind it. */
  private boxReceive(part: Part, request: Request, done: Done): void {
    const up = part.machines.filter((m) => m.state === 'up').length;
    if (!this.filmRoom(part, up * BOX_FILMS)) return done(fail('overload', part, 'films-full'));
    const latency = this.duration(num(part.cfg, 'latency'), part);
    part.lookups++;
    if (this.random.next() * 100 < num(part.cfg, 'hitPct')) {
      part.hits++;
      this.after(latency, () => done(good(part)));
      return;
    }
    this.after(latency / 2, () => this.forward(part, part.outs, request, done));
  }

  /** Whether an entrance leads anywhere. DNS tries the whole way to a server, and notices trouble a little late. */
  private opens(part: Part, seen = new Set<Part>()): boolean {
    if (seen.has(part)) return false;
    seen.add(part);
    if (!part.machines.some((m) => m.state === 'up' || (m.state === 'down' && this.now - m.downAt < DNS_NOTICE_MS))) return false;
    if (!['cdn', 'waf', 'shield', 'captcha', 'gateway', 'lb'].includes(part.node.kind)) return true;
    const ways = part.outs.filter((e) => e.to.node.kind !== 'storage');
    return ways.length === 0 || ways.some((e) => this.opens(e.to, seen));
  }

  private forward(part: Part, choices: Edge[], request: Request, done: Done): void {
    choices = this.suited(choices, request);
    if (choices.length === 0) return done(fail('unreachable', part, part.nameOnly ? 'old-address' : part.outs.length ? 'files-only' : part.node.kind === 'users' ? 'not-connected' : 'nothing-behind'));
    this.call(choices[part.turn++ % choices.length], request, done);
  }

  // ---------------------------------------------------------------- security

  private block(part: Part, done: Done, cause: Cause): void {
    part.blocked++;
    this.after(REFUSED_MS, () => done(fail('blocked', part, cause)));
  }

  private firewallReceive(part: Part, request: Request, done: Done): void {
    const kind = part.node.kind;
    const rules = kind === 'shield' || kind === 'captcha' ? DOOR_GUARDS[kind] : FIREWALL[String(part.cfg.strict)];
    if (this.random.next() < rules[request.attack ?? 'mistake']) return this.block(part, done, 'firewall');
    this.after(num(part.cfg, 'latency') * part.slow, () => this.forward(part, part.outs, request, done));
  }

  /** Each address gets its own small allowance, twice the limit at most. */
  private visitorAllowed(part: Part, visitor: number, limit: number): boolean {
    let v = part.visitors.get(visitor);
    if (!v) part.visitors.set(visitor, (v = { tokens: limit * 2, at: this.now }));
    v.tokens = Math.min(limit * 2, v.tokens + ((this.now - v.at) / 1000) * limit);
    v.at = this.now;
    if (v.tokens < 1) return false;
    v.tokens--;
    return true;
  }

  /** Somebody on the same network reads a request that was not encrypted. */
  private overhear(part: Part): void {
    const listening = this.order.some((p) => p.node.kind === 'attacker' && p.cfg.attack === 'listen' && this.now >= num(p.cfg, 'delay') * 1000);
    if (listening && this.random.int(OVERHEARD) === 0) this.steal(part, 'accounts');
  }

  /** Whether a tool that is switched on works on this part. */
  private helped(part: Part, kind: Kind): boolean {
    return part.ins.some((x) => x.node.kind === kind && x.machines[0].state === 'up');
  }

  /** The password is real, so only a second proof or the tunnel for the team can stop him. */
  private stopsInsider(part: Part, request: Request): boolean {
    if (request.attack !== 'insider') return false;
    if (this.helped(part, 'vpn') && this.random.next() >= STOLEN_LAPTOP) return true;
    // The phone of the real owner rings, and nearly always the answer is no.
    return (part.cfg.twoStep === true || this.helped(part, 'login')) && this.random.next() >= TIRED_YES;
  }

  private steal(part: Part, what: 'accounts' | 'leaks', attack?: Attack): void {
    // The first theft is what threat detection sees. A little later it is sure, and locks this kind of thief out.
    const eye = attack && !this.caught.has(attack) ? part.ins.find((x) => x.node.kind === 'detect' && x.machines[0].state === 'up') : undefined;
    if (eye) this.caught.set(attack!, this.now + num(eye.cfg, 'after') * 1000);
    part.stolen++;
    this.security[what]++;
    this.allSecurity[what]++;
  }

  private newAttack(part: Part): void {
    const cfg = part.cfg;
    if (this.now < num(cfg, 'delay') * 1000 || cfg.attack === 'listen' || cfg.attack === 'ransom') return;
    if (this.now >= (this.caught.get(cfg.attack as Attack) ?? Infinity)) {
      part.arrived++;
      part.blocked++;
      for (const x of [this.security, this.allSecurity]) {
        x.attacks++;
        x.stopped++;
      }
      return;
    }
    if (cfg.attack === 'key') return this.useKey(part);
    if (cfg.attack === 'drain') return this.drain(part);
    const request: Request = {
      kind: cfg.attack === 'trick' ? 'ask' : ['fake', 'ghost', 'spam'].includes(String(cfg.attack)) ? 'write' : 'read', attack: cfg.attack as Attack,
      // Attackers ask for everything, not only the popular items, so a cache helps less.
      key: this.random.int(100000), visitor: -1 - this.random.int(num(cfg, 'addresses')),
    };
    part.arrived++;
    this.forward(part, this.entrances(part, request), request, (result) => {
      const stopped = result.outcome === 'blocked' || result.outcome === 'limited';
      for (const s of [this.security, this.allSecurity]) {
        s.attacks++;
        if (stopped) s.stopped++;
      }
      if (stopped) part.blocked++;
    });
  }

  /** A thief with your key does not come to your door. He goes straight to whatever the key opens. */
  private useKey(thief: Part): void {
    const taken = num(thief.cfg, 'delay') * 1000;
    // The old key dies at the first change after the theft, but only if every part got the new one.
    const holders = this.order.filter((p) => HOLDS_KEY.includes(p.node.kind));
    const dead = holders.length > 0 && holders.every((p) => p.ins.some((x) => x.node.kind === 'vault' && x.machines[0].state === 'up' && x.copiedAt > taken));
    thief.arrived++;
    if (dead) thief.blocked++;
    else this.steal(this.order.find((p) => p.node.kind === 'db' && this.helped(p, 'detect')) ?? thief, 'leaks', 'key');
    for (const s of [this.security, this.allSecurity]) {
      s.attacks++;
      if (dead) s.stopped++;
    }
  }

  /** Empties the vault on the blockchain. Half of the tries use a stolen key, and half a mistake in the program. */
  private drain(thief: Part): void {
    thief.arrived++;
    for (const vault of this.order.filter((p) => p.node.kind === 'chain')) {
      const stopped = this.random.int(2) ? vault.cfg.audited === true : this.helped(vault, 'multisig');
      if (stopped) thief.blocked++;
      else this.steal(vault, 'leaks', 'drain');
      for (const s of [this.security, this.allSecurity]) {
        s.attacks++;
        if (stopped) s.stopped++;
      }
    }
  }

  /** Locks the data. Old copies only help if the criminals could not lock those too. */
  private ransom(thief: Part): void {
    const first = thief.turn === 0;
    if (this.now < num(thief.cfg, 'delay') * 1000 + thief.turn * RANSOM_AGAIN_MS) return;
    thief.turn++;
    for (const db of this.order) {
      if (db.node.kind !== 'db') continue;
      if (thief.outs.length && !thief.outs.some((x) => x.to === db)) continue;
      // They were inside for weeks before the first time. After that they need the open door again.
      if (!first && (db.cfg.private === true || !thief.outs.some((e) => e.to === db))) continue;
      const safe = db.ins.some((x) => x.node.kind === 'backup' && x.cfg.locked === true && x.machines[0].state === 'up');
      this.lostOrders += safe ? db.fresh : db.saved;
      db.fresh = db.saved = 0;
      db.ransomed = true;
      db.wipedUntil = safe ? this.now + RESTORE_MS : Infinity;
    }
  }

  private gatewayReceive(part: Part, request: Request, done: Done): void {
    const each = num(part.cfg, 'perVisitor');
    if (each > 0 && !this.visitorAllowed(part, request.visitor, each)) return this.block(part, done, 'visitor-limit');
    if (!this.takeToken(part, num(part.cfg, 'limit'), num(part.cfg, 'burst'))) {
      this.after(REFUSED_MS, () => done(fail('limited', part, 'limited')));
      return;
    }
    this.after(num(part.cfg, 'latency') * part.slow, () => this.forward(part, part.outs, request, done));
  }

  private takeToken(part: Part, perSecond: number, burst: number): boolean {
    part.tokens = Math.min(burst, part.tokens + ((this.now - part.tokensAt) / 1000) * perSecond);
    part.tokensAt = this.now;
    if (part.tokens < 1) return false;
    part.tokens--;
    return true;
  }

  private balance(part: Part, request: Request, done: Done): void {
    const notice = num(part.cfg, 'health') * 1000;
    const choices: { edge: Edge; machine?: Machine }[] = [];
    for (const edge of this.suited(part.outs, request)) {
      if (edge.to.node.kind !== 'server') {
        choices.push({ edge });
        continue;
      }
      for (const machine of edge.to.machines) {
        const known = machine.state === 'up' || (machine.state === 'down' && this.now - machine.downAt < notice);
        if (known) choices.push({ edge, machine });
      }
    }
    if (choices.length === 0) {
      const behind = this.suited(part.outs, request)[0]?.to;
      return done(behind ? fail('crashed', behind, whyDown(behind.machines.find((m) => m.state === 'down') ?? behind.machines[0])) : fail('unreachable', part, 'nothing-behind'));
    }
    let pick = choices[0];
    const algorithm = part.cfg.algorithm;
    if (algorithm === 'random') {
      pick = choices[this.random.int(choices.length)];
    } else if (algorithm === 'round') {
      pick = choices[part.turn++ % choices.length];
    } else {
      // Start at a different place each time, so equal machines share the work.
      const from = part.turn++ % choices.length;
      let best = Infinity;
      for (let i = 0; i < choices.length; i++) {
        const c = choices[(from + i) % choices.length];
        const load = c.machine ? (c.machine.busy + c.machine.line.length) / this.slots(c.edge.to) : 0;
        if (load < best) {
          best = load;
          pick = c;
        }
      }
    }
    this.call(pick.edge, request, done, pick.machine);
  }

  private cacheReceive(part: Part, request: Request, done: Done): void {
    part.lookups++;
    const until = part.stored.get(request.key);
    const hit = until !== undefined && until > this.now;
    if (until !== undefined) {
      part.stored.delete(request.key);
      if (hit) part.stored.set(request.key, until); // most recently used goes last
    }
    if (hit) part.hits++;
    this.after(num(part.cfg, 'latency') * part.slow, () => done({ outcome: 'ok', at: part.node.id, hit }));
  }

  private cacheStore(part: Part, key: number): void {
    if (part.machines[0]?.state !== 'up') return;
    const size = num(part.cfg, 'size');
    part.stored.delete(key);
    while (part.stored.size >= size) part.stored.delete(part.stored.keys().next().value!);
    part.stored.set(key, this.now + num(part.cfg, 'ttl') * 1000);
  }

  private externalReceive(part: Part, request: Request, done: Done): void {
    const limit = num(part.cfg, 'limit');
    if (limit > 0 && !this.takeToken(part, limit, Math.max(1, limit / 10))) {
      this.after(REFUSED_MS, () => done(fail('limited', part, 'service-limit')));
      return;
    }
    const bad = this.random.next() * 100 < num(part.cfg, 'errorPct');
    if (!bad && request.ride && !request.attack) {
      if (request.paid && !request.numbered) this.twice++;
      request.paid = true;
    }
    // The money is taken, but nobody hears about it.
    if (!bad && num(part.cfg, 'lostPct') > 0 && this.random.next() * 100 < num(part.cfg, 'lostPct')) return;
    this.after(this.duration(num(part.cfg, 'latency'), part), () => done(bad ? fail('error', part, 'service-error') : good(part)));
  }

  private dbReceive(part: Part, request: Request, done: Done): void {
    // Without a backup the tables are empty: new orders fit in, but nothing old can be found.
    if (this.now < part.wipedUntil && (part.wipedUntil < Infinity || part.ransomed || request.kind !== 'write')) {
      part.arrived++;
      part.failed++;
      this.after(REFUSED_MS, () => done(fail('error', part, part.ransomed ? 'held-for-ransom' : 'data-lost')));
      return;
    }
    const primary = part.machines.find((m) => m.id === part.primary);
    let machine = primary;
    if (request.kind !== 'write' && part.machines.length > 1) {
      const up = part.machines.filter((m) => m.state === 'up');
      machine = up.length ? up[part.turn++ % up.length] : primary;
    }
    const mean = num(part.cfg, request.kind === 'write' || request.kind === 'place' ? 'writeMs' : 'readMs') * (request.kind === 'feed' ? FEED_LOOKUPS : request.kind === 'friends' ? FRIEND_LOOKUPS : request.kind === 'near' ? NEAR_LOOKUPS : 1);
    this.serve(part, machine, done, (job) => {
      this.after(this.duration(mean, part), () => {
        if (job.finished) return;
        if (part.errorShare > 0 && this.random.next() < part.errorShare) {
          return this.finish(part, machine!, job, fail('error', part, 'broken'));
        }
        if (part.machines.length > 1) {
          if (request.kind === 'write') part.written.set(request.key, this.now);
          else if (machine!.id !== part.primary) {
            const written = part.written.get(request.key);
            if (written !== undefined && this.now - written < num(part.cfg, 'lag')) part.stale++;
          }
        }
        if (request.kind === 'write') {
          part.fresh++;
          part.saved++;
        }
        // Either the server let a command through, or the attacker reached the database directly.
        if (request.attack && (request.dangerous || !request.viaServer)) this.steal(part, 'leaks', request.attack);
        this.finish(part, machine!, job, good(part));
      });
    });
  }

  // ---------------------------------------------------------------- app servers

  private serverReceive(part: Part, request: Request, answer: Done, chosen?: Machine): void {
    const done = request.kind === 'write' && !request.attack ? this.carried(part, request, answer) : answer;
    // The question first has to travel to the other side of the world, and the answer back.
    if (request.far !== undefined && request.far !== (part.cfg.place === 'far')) {
      const here = { ...request, far: undefined };
      this.after(this.duration(FAR_MS, part), () => this.serverReceive(part, here, done, chosen));
      return;
    }
    // The phone of the real owner rings, and nearly always the answer is no.
    if (this.stopsInsider(part, request)) return this.block(part, done, 'firewall');
    // Without a load balancer, callers only know the first copy.
    const machine = chosen ?? part.machines[0];
    if (this.meetsBadRelease(part, done)) return;
    this.serve(part, machine, done, (job) => {
      this.after(this.duration(num(part.cfg, 'ms') * (request.work ?? 1), part), () => {
        if (job.finished) return;
        if (request.report && part.badPage) {
          // The page is a piece of the program, so the program stops with it, and with everybody who is in it.
          machine!.tripped = true;
          return this.crash(part, machine!, false);
        }
        if (part.errorShare > 0 && this.random.next() < part.errorShare) {
          return this.finish(part, machine!, job, fail('error', part, 'broken'));
        }
        if (request.attack) {
          request.viaServer = true;
          if (request.attack === 'inject' && !part.cfg.safeQueries) request.dangerous = true;
        }
        this.withDriver(part, request, job, (result) => {
          // A sealed letter is no use to somebody who opens it in your building.
          const ghost = (['ghost', 'spam'].includes(request.attack ?? '') || (request.attack === 'peek' && !part.cfg.sealed)) && result.outcome === 'ok';
          if (ghost) this.steal(part, 'leaks', request.attack);
          const guessed = request.attack === 'password' && result.outcome === 'ok' && !part.cfg.twoStep && !this.helped(part, 'login');
          if (guessed && this.random.int(LUCKY_GUESS) === 0) this.steal(part, 'accounts', request.attack);
          const inside = request.attack === 'insider' && result.outcome === 'ok';
          if (inside && (!part.cfg.leastAccess || this.random.int(OWN_WORK) === 0)) this.steal(part, 'leaks', request.attack);
          this.finish(part, machine!, job, result);
        });
      });
    });
  }

  /** What happens to a message after the server took it: it may be late, or never arrive at all. */
  private carried(part: Part, request: Request, done: Done): Done {
    const chat = request.chat === undefined ? undefined : this.chats.get(request.chat) ?? { next: 0, open: new Set<number>(), newest: -1, waiting: new Map<number, () => void>() };
    const number = chat ? chat.next++ : 0;
    if (chat) {
      this.chats.set(request.chat!, chat);
      chat.open.add(number);
    }
    return (result) => {
      const arrive = () => {
        if (result.outcome === 'ok') {
          if (request.off && !part.boxes) this.vanish('off');
          else if (request.off) this.keep();
          else if (request.drops && !part.cfg.ack) this.vanish('dropped');
          if (chat) {
            if (number < chat.newest) this.mixed++;
            chat.newest = Math.max(chat.newest, number);
          }
        }
        done(result);
        if (!chat) return;
        chat.open.delete(number);
        // Who waited for this one may go now, when nothing older is on its way.
        const oldest = Math.min(...chat.open);
        const next = chat.waiting.get(oldest);
        if (next) {
          chat.waiting.delete(oldest);
          next();
        }
      };
      if (chat && part.cfg.inOrder && Math.min(...chat.open) < number) chat.waiting.set(number, arrive);
      else arrive();
    };
  }

  private vanish(why: 'off' | 'dropped'): void {
    this.gone[why]++;
    this.lostOrders++;
  }

  /** The message waits until the phone is back. */
  private keep(): void {
    const box = this.order.find((p) => p.node.kind === 'inbox');
    if (!box) return;
    box.kept++;
    this.after(PHONE_OFF_MS, () => { box.kept = Math.max(0, box.kept - 1); });
  }

  /** Every ride needs a driver. Without a lock, two servers can choose the same one before the first has written it down. */
  private withDriver(part: Part, request: Request, job: Job, done: Done): void {
    if (part.cfg.payOnce) request.numbered = true;
    if (!request.ride) return this.serverCalls(part, request, job, done);
    const supply = num(part.cfg, 'supply');
    if (supply > 0) {
      const surge = part.cfg.surge === true;
      // With a higher price, some people walk, and more drivers leave their house.
      if (surge && this.random.next() < SURGE_WALKS) return done(good(part));
      if (!this.takeToken(part, supply * (surge ? SURGE_DRIVERS : 1), supply)) return done(fail('limited', part, 'no-driver'));
    }
    let driver = this.random.int(FREE_DRIVERS);
    let tries = 0;
    while (part.cfg.hold && this.held.has(driver) && tries < FREE_DRIVERS) {
      driver = (driver + 1) % FREE_DRIVERS;
      tries++;
    }
    if (this.held.has(driver) && !part.cfg.hold) this.double++;
    this.held.set(driver, (this.held.get(driver) ?? 0) + 1);
    this.after(tries * NEXT_DRIVER_MS, () => this.serverCalls(part, request, job, (result) => {
      const left = (this.held.get(driver) ?? 1) - 1;
      if (left > 0) this.held.set(driver, left);
      else this.held.delete(driver);
      done(result);
    }));
  }

  private meetsBadRelease(part: Part, done: Done): boolean {
    if (!part.bad || this.now >= part.bad.until || this.random.next() >= part.bad.share) return false;
    part.arrived++;
    part.failed++;
    this.after(REFUSED_MS, () => done(fail('error', part, 'bad-release')));
    return true;
  }

  /** There is always room for one more copy, but a new one has to start first. */
  private functionReceive(part: Part, request: Request, done: Done): void {
    if (this.stopsInsider(part, request)) return this.block(part, done, 'firewall');
    if (this.meetsBadRelease(part, done)) return;
    this.serve(part, part.machines[0], done, (job) => {
      while (part.warm.length && this.now - part.warm[0] > WARM_MS) part.warm.shift();
      const start = part.warm.pop() === undefined ? num(part.cfg, 'cold') : 0;
      part.questions++;
      this.after(start + this.duration(num(part.cfg, 'ms') * (request.work ?? 1), part), () => {
        if (job.finished) return;
        if (part.errorShare > 0 && this.random.next() < part.errorShare) return this.finish(part, part.machines[0], job, fail('error', part, 'broken'));
        if (request.attack) request.viaServer = true;
        this.serverCalls(part, request, job, (result) => {
          part.warm.push(this.now);
          if (request.attack === 'insider' && result.outcome === 'ok') this.steal(part, 'leaks', request.attack);
          this.finish(part, part.machines[0], job, result);
        });
      });
    });
  }

  /** Keeps a line open to each phone. It looks up the place of each driver once a second, for everyone together. */
  private liveReceive(part: Part, request: Request, done: Done): void {
    const room = part.machines.filter((m) => m.state === 'up').length * (part.cfg.light ? LIGHT_LINES : CONNECTIONS);
    if (request.visitor >= room) return done(fail('overload', part, 'connections-full'));
    const source = part.outs[0];
    if (!source) return done(fail('unreachable', part, 'no-news'));
    const driver = request.key % DRIVERS;
    const push = () => this.after(num(part.cfg, 'latency') * part.slow, () => done(good(part)));
    if ((part.stored.get(driver) ?? 0) > this.now) return push();
    part.stored.set(driver, this.now + 1000);
    this.call(source, request, (r) => (r.outcome === 'ok' ? push() : done(r)));
  }

  private serverCalls(part: Part, request: Request, job: Job, done: Done): void {
    const to = (kind: DesignNode['kind']) => part.outs.filter((e) => e.to.node.kind === kind);
    const steps: ((next: () => void) => void)[] = [];
    const must = (edge: Edge) => (next: () => void) =>
      this.dependency(part, edge, request, (r) => (r.outcome === 'ok' ? next() : done(r)));

    if (request.kind === 'static' || request.kind === 'film') {
      const storage = to('storage');
      if (storage.length) steps.push(must(storage[request.key % storage.length]));
    } else if (request.kind === 'ask') {
      return this.answer(part, request, done);
    } else if (request.kind === 'card' || request.kind === 'send') {
      return this.cards(part, request, done);
    } else {
      const missing = this.strict && this.missingParts(part, request);
      if (missing) return done(fail('unreachable', part, missing));
      // It remembers nothing from before the restart, so it cannot say anything about those orders.
      const inbox = to('inbox')[0];
      if (inbox && (request.kind === 'read' || request.kind === 'watch')) return this.dependency(part, inbox, request, done);
      const special = { feed: 'feed', friends: 'graph', near: 'geo', place: 'geo' }[request.kind as string] as Kind | undefined;
      const store = special && to(special)[0];
      if (store) return this.dependency(part, store, request, done);
      if (request.kind === 'read' && part.wipedUntil > this.now && !to('db').length) return done(fail('error', part, 'forgotten'));
      // It has all the products in its memory.
      if (request.names) return done(good(part));
      if (request.history && part.cfg.runs === 'all') steps.push((next) => this.names(part, (r) => (r.outcome === 'ok' ? next() : done(r))));
      for (const edge of part.outs) {
        if (edge.to.cfg.runs === 'products') continue;
        if (edge.to.node.kind === 'server' || edge.to.node.kind === 'lb' || edge.to.node.kind === 'gateway') {
          steps.push(must(edge));
        }
      }
      const dbs = to('db');
      const caches = to('cache');
      const db = dbs.length ? dbs[request.key % dbs.length] : undefined;
      const cache = caches.length ? caches[request.key % caches.length] : undefined;
      if (special) {
        // Every page is different, so a cache is no help. The database has to look in many places.
        if (db) steps.push(must(db));
      } else if (request.kind === 'read' || request.kind === 'watch') {
        steps.push((next) => {
          const oneAsks = cache?.to.cfg.oneAsks === true && !request.dangerous;
          const answered: Done = (r) => (r.outcome === 'ok' ? next() : done(r));
          const ask = () => {
            this.dependency(part, db!, request, (r) => {
              if (r.outcome === 'ok') {
                if (cache && !request.dangerous) this.cacheStore(cache.to, request.key);
              } else if (part.cfg.repair) this.repair(part, db!, cache, request);
              const others = oneAsks ? cache!.to.asking.get(request.key) ?? [] : [];
              if (oneAsks) cache!.to.asking.delete(request.key);
              answered(r);
              for (const other of others) other(r);
            });
          };
          const load = () => {
            if (!db) return next();
            const asking = oneAsks ? cache!.to.asking.get(request.key) : undefined;
            if (asking) return void asking.push(answered);
            if (oneAsks) cache!.to.asking.set(request.key, []);
            ask();
          };
          if (!cache || request.dangerous) return load();
          // A broken cache is not a failure. The database still has the data.
          this.dependency(part, cache, request, (r) => (r.outcome === 'ok' && r.hit ? next() : load()));
        });
      } else {
        for (const edge of [...to('external'), ...to('nat')]) steps.push(must(edge));
        // A list of cards to send is no place for orders.
        const queues = to('queue').filter((e) => !onlyCards(e.to));
        const hands = queues.length ? [] : to('worker').filter((e) => !onlySends(e.to));
        const streams = to('stream');
        const teams = this.strict?.teams;
        if (teams && !request.heard && !request.quiet) {
          request.heard = new Set();
          this.expected += teams;
        }
        // An order that teams have to hear about is saved first.
        if (db && !inbox && (teams || !(queues.length || hands.length))) steps.push(must(db));
        if (inbox && !queues.length && !hands.length) steps.push(must(inbox));
        for (const edge of hands) steps.push(must(edge));
        for (const edge of to('feed')) steps.push(must(edge));
        if (!db && !inbox && !queues.length && !hands.length && this.strict?.memory) part.saved++;
        if (queues.length) steps.push(must(queues[request.key % queues.length]));
        for (const edge of streams) steps.push(must(edge));
        if (cache) {
          steps.push((next) => {
            cache.to.stored.delete(request.key);
            next();
          });
        }
      }
    }
    const run = (i: number) => {
      if (job.finished) return;
      if (i === steps.length) return done(good(part));
      steps[i](() => run(i + 1));
    };
    run(0);
  }

  /** An order only knows the numbers of its products. The names are on the product server, or in a copy that hears about every change. */
  private names(part: Part, done: Done): void {
    const news = part.outs.filter((e) => e.to.node.kind === 'stream').map((e) => e.to);
    if (part.cfg.names === 'copy' && news.some((s) => s.ins.some((x) => x.cfg.runs === 'products'))) return done(good(part));
    const edges = part.outs.filter((e) => e.to.cfg.runs === 'products');
    if (!edges.length) return done(fail('unreachable', part, 'no-names'));
    const once = part.cfg.names === 'list';
    const ask = (left: number) => {
      const request: Request = { kind: 'read', key: 0, visitor: 0, names: true, work: once ? NAME_WORK.all : NAME_WORK.one };
      this.dependency(part, edges[part.turn++ % edges.length], request, (r) => (r.outcome !== 'ok' || left === 1 ? done(r) : ask(left - 1)));
    };
    ask(once ? 1 : OLD_ORDERS);
  }

  /** Asks again and again in the background, until the value is right. Only a circuit breaker can stop it. */
  private repair(part: Part, db: Edge, cache: Edge | undefined, request: Request): void {
    if (part.repairing >= REPAIRS) return;
    part.repairing++;
    const again = () => this.after(this.duration(REPAIR_AGAIN_MS, part), () => {
      this.dependency(part, db, request, (r) => {
        if (r.outcome !== 'ok' && r.outcome !== 'breaker' && part.cfg.repair) return again();
        if (r.outcome === 'ok' && cache) this.cacheStore(cache.to, request.key);
        part.repairing--;
      });
    });
    again();
  }

  /** Sends questions to the parts that can answer them, and everything else past the ones that only do that. */
  private suited(edges: Edge[], request: Request): Edge[] {
    if (edges.length < 2) return edges;
    const lines = edges.filter((e) => e.to.node.kind === 'live');
    if (lines.length) edges = request.kind === 'watch' ? lines : edges.filter((e) => !lines.includes(e));
    // The product server talks only to other servers. Visitors do not go there.
    const shops = edges.filter((e) => e.to.cfg.runs !== 'products');
    if (shops.length) edges = shops;
    const reports = edges.filter((e) => e.to.cfg.runs === 'reports');
    if (reports.length) {
      if (request.report) return reports;
      if (reports.length < edges.length) edges = edges.filter((e) => !reports.includes(e));
    }
    if (request.kind === 'card' || request.kind === 'send') {
      const ways = edges.filter((e) => e.to.chains);
      if (ways.length) return ways;
    }
    const fit = edges.filter((e) => (request.kind === 'ask' ? e.to.answers : !e.to.answers || e.to.stores));
    return fit.length ? fit : edges;
  }

  /** Behind a NAT gateway, questions go to a model and everything else to another service. */
  private wayOut(part: Part, request: Request): Edge[] {
    const right = part.outs.filter((e) => (e.to.node.kind === 'model') === (request.kind === 'ask'));
    return right.length ? right : part.outs;
  }

  // ---------------------------------------------------------------- the assistant

  /** Looks for a remembered answer, then for facts, and only then asks a model. */
  /** Looks up a card, or sends one. A look-up takes the quickest way, and sending can wait in a queue. */
  private cards(part: Part, request: Request, done: Done): void {
    const to = (kind: Kind) => part.outs.find((e) => e.to.node.kind === kind && e.to.chains);
    const service = part.outs.find((e) => ['server', 'lb', 'gateway'].includes(e.to.node.kind) && e.to.chains);
    if (service) return this.dependency(part, service, request, done);
    if (request.kind === 'send' && !this.helped(part, 'wallet')) return done(fail('unreachable', part, 'no-wallet'));
    const way = request.kind === 'send' ? to('queue') ?? to('worker') ?? to('rpc') : to('indexer') ?? to('rpc');
    if (!way) return done(fail('unreachable', part, 'no-chain'));
    this.dependency(part, way, request, done);
  }

  private nodeReceive(part: Part, request: Request, done: Done): void {
    const limit = num(part.cfg, 'limit');
    if (!this.takeToken(part, limit, limit)) {
      this.after(REFUSED_MS, () => done(fail('limited', part, 'service-limit')));
      return;
    }
    this.after(this.duration(CHAIN_READ_MS, part), () => this.forward(part, part.outs, request, done));
  }

  /** Changes wait until there is room, and then until the next page is written. */
  private chainReceive(part: Part, request: Request, done: Done): void {
    if (request.kind !== 'send') {
      this.after(this.duration(CHAIN_READ_MS, part), () => done(good(part)));
      return;
    }
    const { block, perSecond } = NETWORKS[String(part.cfg.network)];
    const turn = Math.max(this.now, part.nextFree) + 1000 / perSecond;
    if (turn - this.now > CHAIN_PATIENCE_MS) {
      this.after(REFUSED_MS, () => done(fail('overload', part, 'chain-full')));
      return;
    }
    part.nextFree = turn;
    part.questions++;
    this.after(Math.ceil(turn / block) * block - this.now, () => done(good(part)));
  }

  private answer(part: Part, request: Request, done: Done): void {
    const services = part.outs.filter((e) => ['server', 'lb', 'gateway'].includes(e.to.node.kind) && e.to.answers);
    if (services.length) return this.dependency(part, services[request.key % services.length], request, done);
    const brains = part.outs.filter((e) => BRAINS.includes(e.to.node.kind) || (e.to.node.kind === 'nat' && e.to.answers));
    if (brains.length === 0) return done(fail('unreachable', part, 'no-model'));
    const cache = request.attack ? undefined : part.outs.find((e) => e.to.node.kind === 'cache');
    const facts = part.outs.find((e) => e.to.node.kind === 'vector');
    const key = QUESTION_KEYS + request.key;
    const think = (grounded: boolean) => {
      request.grounded = grounded;
      this.askInTurn(brains, 0, (edge, next) => this.dependency(part, edge, request, next), (r) => {
        if (r.outcome === 'ok' && cache) {
          this.cacheStore(cache.to, key);
          if (request.wrong) cache.to.misled.add(key);
          else cache.to.misled.delete(key);
        }
        done(r);
      });
    };
    // Without the facts the model still answers. It just makes more of it up.
    const lookUp = () => (facts ? this.dependency(part, facts, request, (r) => think(r.outcome === 'ok')) : think(false));
    if (!cache) return lookUp();
    this.dependency(part, cache, { ...request, key }, (r) => {
      if (r.outcome !== 'ok' || !r.hit) return lookUp();
      request.wrong = cache.to.misled.has(key);
      done(good(part));
    });
  }

  /** Asks the first model, and the next one when that fails. */
  private askInTurn(brains: Edge[], i: number, ask: (edge: Edge, next: Done) => void, done: Done): void {
    ask(brains[i], (r) => {
      if (r.outcome === 'ok' || r.outcome === 'blocked' || i + 1 >= brains.length) done(r);
      else this.askInTurn(brains, i + 1, ask, done);
    });
  }

  private modelReceive(part: Part, request: Request, done: Done): void {
    const limit = num(part.cfg, 'limit');
    if (limit > 0 && !this.takeToken(part, limit, Math.max(1, limit / 5))) {
      this.after(REFUSED_MS, () => done(fail('limited', part, 'service-limit')));
      return;
    }
    const model = MODELS[String(part.cfg.size)];
    part.questions++;
    const bad = this.random.next() * 100 < num(part.cfg, 'errorPct');
    this.after(this.duration(model.ms, part), () => {
      if (bad) return done(fail('error', part, 'service-error'));
      this.write(part, request, model);
      done(good(part));
    });
  }

  private gpuReceive(part: Part, request: Request, done: Done): void {
    let machine: Machine | undefined;
    for (const m of part.machines) {
      if (m.state === 'up' && (!machine || m.busy + m.line.length < machine.busy + machine.line.length)) machine = m;
    }
    this.serve(part, machine ?? part.machines[0], done, (job) => {
      this.after(this.duration(num(part.cfg, 'ms'), part), () => {
        if (job.finished) return;
        this.write(part, request, OWN_MODEL);
        this.finish(part, machine!, job, good(part));
      });
    });
  }

  /** A feed store or a friend map. The machine with the least work takes the question. */
  private storeReceive(part: Part, request: Request, done: Done): void {
    let machine: Machine | undefined;
    for (const m of part.machines) if (m.state === 'up' && (!machine || m.busy + m.line.length < machine.busy + machine.line.length)) machine = m;
    const work = FEED_MS[part.cfg.how === 'pull' ? 'pull' : 'push'];
    const letter = part.cfg.how === 'one' ? INBOX_MS.star.one : INBOX_MS.star.each;
    const mean = part.node.kind === 'inbox' ? (request.kind !== 'write' ? INBOX_MS.read : request.star ? letter : INBOX_MS.write) : part.node.kind === 'geo' ? (request.kind === 'place' ? PLACE_MS : nearMs(String(part.cfg.cell), num(part.cfg, 'crowd'))) : part.node.kind === 'graph' ? GRAPH_MS : request.kind !== 'write' ? work.read : request.star ? work.star : work.write;
    this.serve(part, machine ?? part.machines[0], done, (job) => {
      this.after(this.duration(mean, part), () => this.finish(part, machine!, job, part.errorShare > 0 && this.random.next() < part.errorShare ? fail('error', part, 'broken') : good(part)));
    });
  }

  /** The model writes something. It may not be true, and a trick question may get out what it should keep to itself. */
  private write(part: Part, request: Request, model: { wrong: number; grounded: number }): void {
    if (request.attack === 'trick') {
      if (this.random.int(GULLIBLE) === 0) this.steal(part, 'leaks');
      return;
    }
    request.wrong = this.random.next() < (request.grounded ? model.grounded : model.wrong);
  }

  private guardReceive(part: Part, request: Request, done: Done): void {
    if (request.attack === 'trick' && this.random.next() < GUARD) return this.block(part, done, 'firewall');
    this.after(num(part.cfg, 'latency') * part.slow, () => {
      if (part.outs.length === 0) return done(fail('unreachable', part, 'nothing-behind'));
      this.askInTurn(part.outs, 0, (edge, next) => this.call(edge, request, next), done);
    });
  }

  /** What this part needs for a request, and does not have. */
  private missingParts(part: Part, request: Request): 'no-database' | 'no-outside' | null {
    const has = (...kinds: DesignNode['kind'][]) => part.outs.some((e) => kinds.includes(e.to.node.kind));
    if (part.node.kind === 'server' && part.outs.some((e) => ['server', 'lb', 'gateway'].includes(e.to.node.kind) && e.to.cfg.runs !== 'products')) return null; // the next service answers
    if (this.strict!.memory && part.node.kind === 'server') return null;
    if (request.kind === 'feed' && has('feed')) return null;
    if (request.kind === 'friends' && has('graph')) return null;
    if ((request.kind === 'near' || request.kind === 'place') && has('geo')) return null;
    if ((request.kind === 'read' || request.kind === 'watch') && has('inbox')) return null;
    if (['read', 'watch', 'feed', 'friends', 'near', 'place'].includes(request.kind)) return has('db') ? null : 'no-database';
    if (has('queue', ...(part.node.kind === 'worker' ? [] : ['worker' as const])) && !(this.strict!.teams && part.node.kind !== 'worker')) return null; // the worker is checked when it takes the job
    if (!has('db', 'inbox')) return 'no-database';
    const wayOut = has('external') || part.outs.some((e) => e.to.node.kind === 'nat' && e.to.outs.length > 0);
    return this.strict!.needsExternal && !wayOut ? 'no-outside' : null;
  }

  /** A call that gives up after a while, and can be stopped early by a circuit breaker. */
  private dependency(part: Part, edge: Edge, request: Request, done: Done): void {
    if (part.cfg.private === true && ['external', 'model'].includes(edge.to.node.kind)) {
      // A private machine has no way to the internet of its own.
      this.after(REFUSED_MS, () => done(fail('unreachable', part, 'no-way-out')));
      return;
    }
    const breaker = part.cfg.breaker ? this.breakerFor(part, edge) : undefined;
    if (breaker && this.now < breaker.openUntil) return done(fail('breaker', edge.to, 'breaker', part));
    if (breaker && breaker.openUntil > 0) {
      if (breaker.trying) return done(fail('breaker', edge.to, 'breaker', part));
      breaker.trying = true; // one request checks whether the part has recovered
    }
    let settled = false;
    const settle: Done = (result) => {
      if (settled) return;
      settled = true;
      // "Too many requests" is no sign that the node is broken.
      if (breaker) this.recordBreaker(breaker, result.outcome === 'ok' || (result.outcome === 'limited' && edge.to.node.kind === 'rpc'));
      done(result);
    };
    this.call(edge, request, settle);
    this.after(num(part.cfg, 'depTimeout'), () => {
      if (!settled) edge.failed++;
      settle(fail('timeout', edge.to, 'stopped-waiting', part));
    });
  }

  private breakerFor(part: Part, edge: Edge): Breaker {
    let b = part.breakers.get(edge.id);
    if (!b) part.breakers.set(edge.id, (b = { recent: [], openUntil: 0, trying: false }));
    return b;
  }

  private recordBreaker(b: Breaker, ok: boolean): void {
    if (b.trying) {
      b.trying = false;
      b.recent = [];
      b.openUntil = ok ? 0 : this.now + BREAKER_OPEN_MS;
      return;
    }
    if (b.openUntil > 0) return; // late answers do not count while it is open
    b.recent.push(ok);
    if (b.recent.length > BREAKER_WINDOW) b.recent.shift();
    if (b.recent.length === BREAKER_WINDOW && b.recent.filter((x) => !x).length >= BREAKER_WINDOW / 2) {
      b.openUntil = this.now + BREAKER_OPEN_MS;
      b.recent = [];
    }
  }

  // ---------------------------------------------------------------- queues and workers

  private queueReceive(part: Part, request: Request, done: Done): void {
    if (part.queue.length >= num(part.cfg, 'capacity')) {
      this.after(REFUSED_MS, () => done(fail('overload', part, 'queue-full')));
      return;
    }
    part.queue.push({ request, since: this.now, tries: 0 });
    this.after(num(part.cfg, 'latency') * part.slow, () => done(good(part)));
    this.dispatch(part);
  }

  /** Every reader gets every message, and reads at its own speed. */
  private streamReceive(part: Part, request: Request, done: Done): void {
    for (const edge of part.outs) if (!part.unread.has(edge.id)) part.unread.set(edge.id, new Line());
    if (part.outs.some((e) => part.unread.get(e.id)!.length >= num(part.cfg, 'capacity'))) {
      this.after(REFUSED_MS, () => done(fail('overload', part, 'queue-full')));
      return;
    }
    for (const edge of part.outs) part.unread.get(edge.id)!.push({ request, since: this.now, tries: 0 });
    this.after(num(part.cfg, 'latency') * part.slow, () => done(good(part)));
    this.dispatch(part);
  }

  /** A job straight from a server. The worker says yes at once, but only when somebody has a free hand. Nobody keeps a list. */
  private workerReceive(part: Part, request: Request, done: Done): void {
    const free = part.machines.reduce((a, m) => a + (m.state === 'up' ? this.slots(part) - m.busy : 0), 0);
    if (free <= part.queue.length) {
      this.after(REFUSED_MS, () => done(fail('overload', part, 'no-hands')));
      return;
    }
    part.queue.push({ request, since: this.now, tries: 0 });
    this.after(HAND_OVER_MS, () => done(good(part)));
    this.ownJobs(part);
  }

  private ownJobs(part: Part): void {
    if (part.queue.length) this.handOut(part, [{ to: part, count: 0, failed: 0, attacks: 0 } as unknown as Edge], part.queue);
  }

  private dispatch(source: Part): void {
    if (source.machines[0]?.state !== 'up') return;
    if (source.node.kind === 'stream') {
      for (const edge of source.outs) {
        const line = source.unread.get(edge.id);
        if (line) this.handOut(source, [edge], line);
      }
    } else if (source.node.kind === 'queue') this.handOut(source, source.outs, source.queue);
  }

  private handOut(source: Part, readers: Edge[], line: Line<QueuedJob>): void {
    while (line.length) {
      let found: { edge: Edge; machine: Machine } | undefined;
      let most = 0;
      for (const edge of readers) {
        for (const machine of edge.to.machines) {
          const free = machine.state === 'up' ? this.slots(edge.to) - machine.busy : 0;
          if (free > most) {
            most = free;
            found = { edge, machine };
          }
        }
      }
      if (!found) return;
      this.startJob(source, line, found.edge, found.machine, line.shift()!);
    }
  }

  private startJob(queue: Part, line: Line<QueuedJob>, edge: Edge, machine: Machine, item: QueuedJob): void {
    const worker = edge.to;
    edge.count++;
    item.tries++;
    const done: Done = (result) => {
      if (result.outcome !== 'ok') {
        edge.failed++;
        // A crash is not the job's fault, so it goes back without using up a try.
        if (result.outcome === 'crashed' && result.at === worker.node.id) item.tries--;
        count(this.jobFailures, result, item.request.kind);
        if (item.tries >= (queue === worker ? OWN_TRIES : num(queue.cfg, 'attempts'))) queue.dead++;
        else line.push(item);
      } else if (item.request.heard && !item.request.heard.has(worker.node.id)) {
        item.request.heard.add(worker.node.id);
        this.delivered++;
      }
      this.ownJobs(worker);
      for (const source of worker.ins) this.dispatch(source);
    };
    this.serve(worker, machine, done, (job) => {
      this.after(this.duration(num(worker.cfg, 'ms') * (item.request.group ? GROUP_WORK : 1), worker), () => {
        if (job.finished) return;
        const finish: Done = (r) => this.finish(worker, machine, job, r);
        const card = item.request.kind === 'send';
        // Two databases split the data, so each job is written to only one of them.
        const dbs = worker.outs.filter((e) => e.to.node.kind === 'db');
        const home = dbs[item.request.key % dbs.length];
        const ways = worker.outs.filter((e) => (e.to.node.kind === 'rpc') === card && (e.to.node.kind !== 'db' || e === home));
        if (card && ways.length === 0) return finish(fail('unreachable', worker, 'no-chain'));
        // A team that only listens needs nothing else.
        const missing = !card && this.strict && !this.strict.teams && this.missingParts(worker, item.request);
        if (missing) return finish(fail('unreachable', worker, missing));
        const run = (i: number) => {
          if (job.finished) return;
          if (i === ways.length) return finish(good(worker));
          const out = ways[i];
          if (out.to.node.kind === 'cache') {
            out.to.stored.delete(item.request.key);
            return run(i + 1);
          }
          this.dependency(worker, out, item.request, (r) => (r.outcome === 'ok' ? run(i + 1) : finish(r)));
        };
        run(0);
      });
    });
  }

  // ---------------------------------------------------------------- users

  /** Requests per second at this moment. */
  static rateAt(cfg: Config, t: number): number {
    const peak = Number(cfg.rps);
    const s = t / 1000;
    switch (cfg.pattern) {
      case 'ramp': return peak * Math.min(1, 0.1 + (0.9 * s) / 60);
      case 'spike': return s % 30 >= 12 && s % 30 < 22 ? peak : peak * 0.2;
      case 'wave': return peak * (0.55 - 0.45 * Math.cos((2 * Math.PI * s) / 60));
      case 'once': return s % 60 >= 35 && s % 60 < 45 ? peak : peak * 0.005;
      default: return peak;
    }
  }

  private scheduleArrival(part: Part): void {
    if (this.parts.get(part.node.id) !== part) return;
    const rate = Simulation.rateAt(part.cfg, this.now) + num(part.cfg, 'watchers') / ASK_AGAIN_S;
    const wait = this.random.exponential(1000 / rate);
    if (wait > 100) {
      // Look again soon, in case the traffic changes. This does not change the average.
      this.after(100, () => this.scheduleArrival(part));
      return;
    }
    this.after(wait, () => {
      if (part.machines[0].state === 'up') {
        if (part.node.kind === 'attacker') this.newAttack(part);
        else this.newUserRequest(part);
      }
      this.scheduleArrival(part);
    });
  }

  private pickKey(size: number): number {
    let keys = this.keys.get(size);
    if (!keys) this.keys.set(size, (keys = new PopularKeys(size)));
    return keys.pick(this.random);
  }

  /** Visitors get files straight from a file host when there is one. Everything else needs a part that runs code. */
  private entrances(part: Part, request: Request): Edge[] {
    if (part.nameOnly) return part.outs.filter((e) => e.to.node.kind === 'dns');
    const is = (kind: Kind) => (e: Edge) => e.to.node.kind === kind;
    const boxes = part.outs.filter(is('box'));
    if (request.kind === 'film' && boxes.some((e) => this.opens(e.to))) return boxes;
    const outs = boxes.length ? part.outs.filter((e) => !boxes.includes(e)) : part.outs;
    const hosts = outs.filter(is('storage'));
    if (hosts.length === 0) return outs;
    return request.kind === 'static' || request.kind === 'film' ? hosts : outs.filter((e) => !hosts.includes(e));
  }

  private newUserRequest(part: Part): void {
    const cfg = part.cfg;
    if (num(cfg, 'rumours') > 0 && this.random.next() * num(cfg, 'rps') < num(cfg, 'rumours')) return this.whisper(part, 0);
    const watching = num(cfg, 'watchers') / ASK_AGAIN_S;
    if (watching > 0 && this.random.next() * (watching + Simulation.rateAt(cfg, this.now)) < watching) {
      this.offered++;
      return this.attempt(part, { kind: 'watch', key: this.random.int(DRIVERS), visitor: this.random.int(num(cfg, 'phones') || num(cfg, 'watchers')) }, this.now, 0);
    }
    const isFilm = num(cfg, 'filmPct') > 0 && this.random.next() * 100 < num(cfg, 'filmPct');
    const isStatic = !isFilm && this.random.next() * 100 < num(cfg, 'staticPct');
    const isQuestion = !isFilm && !isStatic && num(cfg, 'askPct') > 0 && this.random.next() * 100 < num(cfg, 'askPct');
    const isCard = !isFilm && !isStatic && !isQuestion && num(cfg, 'chainPct') > 0 && this.random.next() * 100 < num(cfg, 'chainPct');
    const plain = !isFilm && !isStatic && !isQuestion && !isCard;
    const isFeed = plain && num(cfg, 'feedPct') > 0 && this.random.next() * 100 < num(cfg, 'feedPct');
    const isFriends = plain && !isFeed && num(cfg, 'friendsPct') > 0 && this.random.next() * 100 < num(cfg, 'friendsPct');
    const isPlace = plain && num(cfg, 'placePct') > 0 && this.random.next() * 100 < num(cfg, 'placePct');
    const isNear = plain && !isPlace && num(cfg, 'nearPct') > 0 && this.random.next() * 100 < num(cfg, 'nearPct');
    const kind: RequestKind = isPlace ? 'place' : isNear ? 'near' : isFilm ? 'film' : isStatic ? 'static' : isQuestion ? 'ask' : isCard ? (this.random.next() * 100 < num(cfg, 'sendPct') ? 'send' : 'card') : isFeed ? 'feed' : isFriends ? 'friends' : this.random.next() * 100 < num(cfg, 'readPct') ? 'read' : 'write';
    this.offered++;
    // Real people ask for something about once every ten seconds.
    const visitor = this.visitor++ % Math.max(1, Math.round(num(cfg, 'rps') * 10));
    const report = kind === 'read' && num(cfg, 'reportPct') > 0 && this.random.next() * 100 < num(cfg, 'reportPct');
    const star = kind === 'write' && num(cfg, 'starPct') > 0 && this.random.next() * 100 < num(cfg, 'starPct');
    const far = num(cfg, 'farPct') > 0 ? (visitor * 37) % 100 < num(cfg, 'farPct') : undefined;
    const share = (key: string) => kind === 'write' && num(cfg, key) > 0 && this.random.next() * 100 < num(cfg, key);
    const off = share('offPct');
    const letter = { off, drops: !off && share('dropPct'), group: share('groupPct'), chat: kind === 'write' && num(cfg, 'chats') > 0 ? this.random.int(num(cfg, 'chats')) : undefined };
    this.attempt(part, { ...letter, kind, key: this.pickKey(num(cfg, 'keys')), visitor, work: Number(cfg.work ?? 1) * (report ? REPORT_WORK : 1), report, history: kind === 'read' && !report && (visitor * 37) % 100 < num(cfg, 'historyPct'), quiet: cfg.quiet === true, star, far, ride: kind === 'write' && cfg.rides === true }, this.now, 0);
  }

  private attempt(part: Part, request: Request, started: number, tries: number): void {
    this.attempts++;
    part.arrived++;
    let settled = false;
    const settle: Done = (result) => {
      if (settled) return;
      settled = true;
      if (result.outcome === 'ok') {
        const ms = this.now - started;
        this.ok++;
        if (request.rumour) this.gossip(part);
        this.answered[request.kind]++;
        if (request.kind === 'ask') {
          this.allAnswers++;
          if (request.wrong) {
            this.wrong++;
            this.allWrong++;
          }
        }
        this.allOk++;
        this.latency.add(ms);
        this.allLatency.add(ms);
        part.latency.add(ms);
        return;
      }
      // A phone without a connection tries again, until it finds one. The time without a line does not count as waiting for an answer.
      if (part.cfg.stubborn && tries < STUBBORN_TRIES && result.outcome !== 'blocked' && result.outcome !== 'unreachable') {
        const wait = this.setting('calm') ? 500 * 2 ** Math.min(tries, 5) * (0.5 + this.random.next()) : 1000;
        this.after(wait, () => this.attempt(part, request, this.now, tries + 1));
        return;
      }
      if (tries < num(part.cfg, 'retries')) {
        const wait = part.cfg.backoff ? 250 * 2 ** tries * (0.5 + this.random.next()) : 5;
        this.after(wait, () => this.attempt(part, request, started, tries + 1));
        return;
      }
      if (result.outcome === 'blocked') {
        this.security.mistakes++;
        this.allSecurity.mistakes++;
      }
      this.lost++;
      this.allLost++;
      part.failed++;
      count(this.failures, result, request.kind);
      this.reasons[result.outcome] = (this.reasons[result.outcome] ?? 0) + 1;
      this.blame[result.at] = (this.blame[result.at] ?? 0) + 1;
    };
    this.forward(part, this.entrances(part, request), request, settle);
    this.after(num(part.cfg, 'timeout'), () => {
      const book = request.kind === 'send' ? this.order.find((p) => p.node.kind === 'chain') : undefined;
      settle(fail('timeout', book ?? this.slowest(part), 'gave-up'));
    });
  }

  /** A setting of the program that runs on the servers. All of them run the same one. */
  private setting(key: string): Config[string] | undefined {
    return this.order.find((p) => p.node.kind === 'server')?.cfg[key];
  }

  /** Somebody got a rumour. Some people send it on to everybody they can choose, and there it goes on. */
  private gossip(part: Part): void {
    let to = this.random.next() < BELIEVES ? FORWARDS[String(this.setting('forward') ?? 'all')] : 0;
    for (; to > 0 && this.rumours < GOSSIPS; to--) this.whisper(part, this.random.exponential(GOSSIP_MS));
  }

  private whisper(part: Part, wait: number): void {
    this.rumours++;
    this.after(wait, () => {
      this.rumours--;
      this.offered++;
      this.attempt(part, { kind: 'write', key: this.random.int(100000), visitor: this.visitor++ % 5000, rumour: true }, this.now, 0);
    });
  }

  /** When a user gives up, points at the busiest part, because that is where requests are stuck. */
  private slowest(from: Part): Part {
    let worst = from.outs[0]?.to ?? from;
    let most = -1;
    for (const part of this.order) {
      if (part.node.kind === 'worker' || part.node.kind === 'queue') continue;
      for (const m of part.machines) {
        const slots = this.slots(part);
        const load = slots === Infinity ? 0 : m.busy / slots + m.line.length / slots;
        // On a tie the later part wins: a full database makes the servers before it full too.
        if (load > 0.9 && (load >= most || part.node.kind === 'db')) {
          most = Math.max(load, most);
          worst = part;
        } else if (part.slow > 1 && slots === Infinity) {
          return part;
        }
      }
    }
    return worst;
  }

  // ---------------------------------------------------------------- once a second

  /** The people behind the tools: the one on duty who repairs things, and the one who makes copies. */
  private operate(): void {
    for (const thief of this.order) if (thief.node.kind === 'attacker' && thief.cfg.attack === 'ransom') this.ransom(thief);
    for (const tool of this.order) {
      if (!TOOLS.includes(tool.node.kind) || tool.machines[0].state !== 'up') continue;
      if (tool.node.kind === 'monitor') {
        const wait = (num(tool.cfg, 'alertAfter') + REPAIR_SECONDS) * 1000;
        for (const { to } of tool.outs) for (const m of to.machines) {
          if (m.state === 'down' && m.held && !to.gone && this.now - m.downAt >= wait) this.start(to, m);
        }
      } else if (tool.node.kind === 'backup' && this.now - tool.copiedAt >= num(tool.cfg, 'every') * 1000) {
        tool.copiedAt = this.now;
        for (const { to } of tool.outs) to.fresh = 0;
      } else if (tool.node.kind === 'monkey' && this.now - tool.copiedAt >= num(tool.cfg, 'every') * 1000) {
        tool.copiedAt = this.now;
        this.monkeyBusiness(tool);
      } else if (tool.node.kind === 'vault' && this.now - tool.copiedAt >= num(tool.cfg, 'every') * 1000) {
        tool.copiedAt = this.now;
      }
    }
  }

  /** The monkey picks one machine that works, and switches it off. The cloud puts a new one in its place a little later. */
  private monkeyBusiness(monkey: Part): void {
    const working = monkey.outs.flatMap(({ to }) => to.machines.filter((m) => m.state === 'up').map((m) => ({ to, m })));
    if (!working.length) return;
    const { to, m } = working[this.random.int(working.length)];
    monkey.arrived++;
    this.crash(to, m, true);
    this.after(MONKEY_MS, () => { if (m.state === 'down' && !to.gone) this.start(to, m); });
  }

  private tick(): void {
    this.operate();
    for (const part of this.order) {
      if (part.node.kind !== 'server') continue;
      for (const m of [...part.machines]) {
        if (m.state === 'draining' && m.busy === 0 && m.line.length === 0) {
          part.machines.splice(part.machines.indexOf(m), 1);
          continue;
        }
        const line = num(part.cfg, 'line');
        const full = m.state === 'up' && line > 0 && m.line.length >= line * 0.9;
        if (!full) m.fullSince = -1;
        else if (m.fullSince < 0) m.fullSince = this.now;
        else if (part.cfg.crash && this.now - m.fullSince >= CRASH_AFTER_MS) this.crash(part, m, false);
      }
    }
    this.snapshot();
    for (const part of this.order) if (part.node.kind === 'server') this.autoscale(part);
    this.after(SNAPSHOT_MS, () => this.tick());
  }

  private autoscale(part: Part): void {
    const active = part.machines.filter((m) => m.state !== 'draining');
    const least = num(part.cfg, 'copies');
    const remove = () => {
      const m = active.filter((x) => x.state === 'up').pop();
      if (m) m.state = 'draining';
    };
    if (!part.cfg.autoscale) {
      if (active.length > least) remove();
      return;
    }
    const last = this.history[this.history.length - 1]?.nodes[part.node.id];
    if (!last) return;
    const target = num(part.cfg, 'target') / 100;
    const most = Math.max(least, num(part.cfg, 'maxCopies'));
    const booting = active.some((m) => m.state === 'booting');
    if (last.utilization > target && !booting && active.length < most) {
      const up = Math.max(1, last.up);
      const add = Math.min(most - active.length, Math.max(1, Math.ceil(up * (last.utilization / target)) - up));
      for (let i = 0; i < add; i++) {
        const m = this.newMachine('booting');
        part.machines.push(m);
        this.after(num(part.cfg, 'boot') * 1000, () => { if (m.state === 'booting') this.start(part, m); });
      }
    }
    // Scale down only after a quiet stretch, and leave enough copies to stay below the target.
    const needed = Math.max(least, Math.ceil((last.up * last.utilization) / target));
    if (needed >= active.length || last.utilization > target * 0.8) {
      part.quietSince = this.now;
    } else if (this.now - part.quietSince >= SCALE_DOWN_AFTER_MS) {
      part.quietSince = this.now;
      const count = Math.ceil((active.length - needed) / 2);
      active.filter((m) => m.state === 'up').slice(-count).forEach((m) => { m.state = 'draining'; });
    }
  }

  private snapshot(): void {
    const seconds = SNAPSHOT_MS / 1000;
    const nodes: Record<string, NodeStats> = {};
    const edges: Snapshot['edges'] = {};
    for (const part of this.order) {
      nodes[part.node.id] = this.nodeStats(part, seconds);
      for (const edge of part.outs) {
        edges[edge.id] = { rps: edge.count / seconds, failed: edge.failed / seconds, attacks: edge.attacks / seconds };
        edge.count = 0;
        edge.attacks = 0;
        edge.failed = 0;
      }
    }
    const cost = this.cost();
    this.history.push({
      t: this.now, okRps: this.ok / seconds, failedRps: this.lost / seconds, offeredRps: this.offered / seconds,
      attemptRps: this.attempts / seconds, p50: this.latency.percentile(50), p95: this.latency.percentile(95),
      p99: this.latency.percentile(99), reasons: this.reasons, blame: this.blame,
      failures: [...this.failures.values()], jobFailures: [...this.jobFailures.values()], answered: this.answered, wrong: this.wrong, nodes, edges, cost, security: this.security,
    });
    if (this.history.length > HISTORY) this.history.shift();
    this.costSum += cost;
    this.snapshots++;
    this.ok = this.lost = this.offered = this.attempts = 0;
    this.latency.clear();
    this.security = noSecurity();
    this.reasons = {};
    this.blame = {};
    this.failures = new Map();
    this.jobFailures = new Map();
    this.answered = { static: 0, read: 0, write: 0, ask: 0, watch: 0, card: 0, send: 0, film: 0, feed: 0, friends: 0, near: 0, place: 0 };
    this.wrong = 0;
  }

  private nodeStats(part: Part, seconds: number): NodeStats {
    if (part.node.kind === 'function') part.spend = (part.questions / seconds) * BUSY_SECONDS * FUNCTION_PRICE;
    if (part.node.kind === 'cdn') part.spend = (part.questions / seconds) * BUSY_SECONDS * FILM_PRICE;
    if (part.node.kind === 'chain') part.spend = (part.questions / seconds) * BUSY_SECONDS * NETWORKS[String(part.cfg.network)].fee;
    if (part.node.kind === 'model') part.spend = (part.questions / seconds) * BUSY_SECONDS * MODELS[String(part.cfg.size)].price;
    part.questions = 0;
    const slots = this.slots(part);
    let area = 0;
    let capacity = 0;
    let waiting = part.queue.length;
    let oldest = part.queue.first()?.since ?? this.now;
    for (const edge of part.outs) {
      const line = part.unread.get(edge.id);
      waiting += line?.length ?? 0;
      oldest = Math.min(oldest, line?.first()?.since ?? this.now);
    }
    for (const m of part.machines) {
      this.track(m);
      if (m.state === 'up' || m.state === 'draining') {
        area += m.busyArea;
        capacity += slots * SNAPSHOT_MS;
      }
      m.busyArea = 0;
      waiting += m.line.length;
    }
    const stats: NodeStats = {
      rps: part.arrived / seconds,
      failed: part.failed / seconds,
      utilization: slots === Infinity || capacity === 0 ? 0 : Math.min(1, area / capacity),
      waiting,
      p50: part.latency.percentile(50),
      p95: part.latency.percentile(95),
      hitRatio: part.lookups ? part.hits / part.lookups : null,
      staleReads: part.stale / seconds,
      deadJobs: part.dead,
      blocked: part.blocked / seconds,
      stolen: part.stolen / seconds,
      oldestJobMs: this.now - oldest,
      up: part.machines.filter((m) => m.state === 'up').length,
      total: part.machines.length,
      spend: part.spend,
      crashed: part.machines.filter((m) => m.state === 'down' && !m.held && !m.tripped).length,
    };
    part.arrived = part.failed = part.blocked = part.stolen = part.hits = part.lookups = part.stale = 0;
    part.latency.clear();
    return stats;
  }

  // ---------------------------------------------------------------- reading the state

  cost(): number {
    let sum = 0;
    for (const p of this.order) sum += monthlyCost(p.node.kind, p.cfg, p.machines.length) + p.spend;
    return sum;
  }

  machines(nodeId: string): InstanceView[] {
    const part = this.parts.get(nodeId);
    if (!part) return [];
    return part.machines.map((m) => ({
      state: m.state, busy: m.busy, slots: this.slots(part), waiting: m.line.length,
      primary: part.node.kind === 'db' && m.id === part.primary,
    }));
  }

  /** How full a cache or queue is right now, from 0 to 1. */
  fill(nodeId: string): number {
    const part = this.parts.get(nodeId);
    if (!part) return 0;
    if (part.node.kind === 'cache') return Math.min(1, part.stored.size / num(part.cfg, 'size'));
    if (part.node.kind === 'queue') return Math.min(1, part.queue.length / num(part.cfg, 'capacity'));
    return 0;
  }

  totals(): Totals {
    const all = this.allOk + this.allLost;
    let backlog = 0;
    let deadJobs = 0;
    for (const part of this.order) {
      backlog += part.queue.length;
      for (const line of part.unread.values()) backlog += line.length;
      deadJobs += part.dead;
    }
    return {
      ok: this.allOk, failed: this.allLost, successRate: all ? this.allOk / all : 0, lost: this.lostOrders, unheard: this.expected ? Math.max(0, 1 - this.delivered / this.expected) : 0, wrong: this.allAnswers ? this.allWrong / this.allAnswers : 0,
      p50: this.allLatency.percentile(50), p95: this.allLatency.percentile(95), p99: this.allLatency.percentile(99),
      double: this.double, twice: this.twice, ...this.gone, mixed: this.mixed,
      averageCost: this.snapshots ? this.costSum / this.snapshots : this.cost(), backlog, deadJobs,
      security: { ...this.allSecurity },
    };
  }
}

/** A worker that only sends cards. */
const onlySends = (worker: Part): boolean => worker.chains && worker.outs.every((e) => e.to.node.kind === 'rpc');
/** A queue whose workers only send cards. */
function onlyCards(queue: Part): boolean {
  return queue.chains && queue.outs.every((w) => onlySends(w.to));
}
function num(cfg: Config, key: string): number {
  return Number(cfg[key] ?? 0);
}

/** Something that was stopped on purpose is not a fault of the parts. */
const isFailure = (r: Result): boolean => r.outcome !== 'ok' && r.outcome !== 'blocked';

function good(part: Part): Result {
  return { outcome: 'ok', at: part.node.id };
}

function fail(outcome: Outcome, part: Part, cause: Cause, from?: Part): Result {
  return { outcome, at: part.node.id, cause, from: from?.node.id };
}

function whyDown(m: Machine | undefined): Cause {
  return m?.state === 'booting' ? 'starting' : m?.held ? 'switched-off' : m?.tripped ? 'bad-page' : 'crashed';
}

function count(groups: Map<string, Failure>, { cause, at, from }: Result, kind: RequestKind): void {
  if (!cause) return;
  const key = `${cause} ${at} ${from ?? ''} ${kind}`;
  const group = groups.get(key);
  if (group) group.count++;
  else groups.set(key, { cause, at, from, kind, count: 1 });
}

export const partLabel = (node: DesignNode): string => node.name || CATALOG[node.kind].label;
