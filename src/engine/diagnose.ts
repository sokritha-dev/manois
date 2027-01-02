import { BELIEVES, FORWARDS, LIGHT_LINES, nearMs, NEAR_LOOKUPS, FAR_MS, FEED_LOOKUPS, FRIEND_LOOKUPS, PACKED, STORE_SLOTS, BOX_FILMS, CONNECTIONS, HOST_FILMS, MODELS, NETWORKS, REPAIR_SECONDS, TOOLS, monthlyCost } from './catalog';
import type { Cause, Design, DesignNode, Failure, Kind, RequestKind, Snapshot } from './types';

export interface Finding {
  level: 'bad' | 'warn' | 'info' | 'good';
  title: string;
  why: string;
  tries: string[];
  nodeId?: string;
  /** What and where, so that the same problem is never named twice. */
  key?: string;
  /** Two or three words for the drawing. */
  short?: string;
  /** Which requests failed because of this, in one or two sentences. */
  harm?: string;
  /** The share of all requests that failed because of this, from 0 to 1. */
  share?: number;
  /** The goals that were missed because of this. */
  goals?: GoalKey[];
}

export type GoalKey = 'success' | 'p95' | 'cost' | 'jobsLeft' | 'stolen' | 'wrong' | 'lost' | 'unheard' | 'double' | 'twice' | 'mixed';

/** What the system must be able to do. Without this, a server may answer everything by itself. */
export interface Needs {
  /** There are so many questions that a rented AI model is too expensive. */
  ownModel?: boolean;
  /** Messages wait in a waiting room. A database is only for phone numbers. */
  letters?: boolean;
  database: boolean;
  /** A server may keep orders in its own memory. */
  memory?: boolean;
  /** The name of the outside service that every write has to reach. */
  outside?: string;
  /** How many teams have to hear about each order. */
  teams?: number;
  /** People can let only one server ask for a value that the cache does not have. */
  lease?: boolean;
}

export interface Options {
  /** Look back at the full run instead of the last few seconds. */
  whole?: boolean;
  needs?: Needs;
  /** The limits to judge by, and what was reached. */
  goals?: { p95: number; cost: number };
  reached?: { p95: number; cost: number; ok: number; wrong: number; lost: number; unheard: number; double?: number; twice?: number; off?: number; dropped?: number; burned?: number; mixed?: number };
  /** The goals that were missed. Each one gets a reason. */
  missed?: GoalKey[];
}

/** Whether questions can find their way from here to a model. */
function reachesModel(design: Design, id: string, seen: string[] = []): boolean {
  const n = design.nodes.find((x) => x.id === id);
  if (!n || seen.includes(id)) return false;
  return n.kind === 'model' || n.kind === 'gpu' || design.edges.some((e) => e.from === id && reachesModel(design, e.to, [...seen, id]));
}

/** Problems you can see in the drawing, before any traffic runs. */
const reachesChain = (design: Design, id: string): boolean => [...reachedFrom(design, [id])].some((x) => named(design, x)?.kind === 'chain');

/** Every part that requests from these parts can get to. */
function reachedFrom(design: Design, from: string[]): Set<string> {
  const seen = new Set(from);
  for (const id of seen) for (const e of design.edges) if (e.from === id) seen.add(e.to);
  return seen;
}

/** Parts that other companies run, out on the internet. */
const abroad = (n: DesignNode) => n.kind === 'external' || n.kind === 'model';

/** A server with only one job, such as the reports, never sees an order. */
const takesOrders = (n: DesignNode) => (n.cfg.runs ?? 'all') === 'all';
/** True when the product server tells this one about every change. */
const hearsNames = (design: Design, id: string) => design.edges.some((e) => e.from === id && named(design, e.to)?.kind === 'stream' && design.edges.some((x) => x.to === e.to && named(design, x.from)?.cfg.runs === 'products'));

export function checkDesign(design: Design, needs?: Needs): Finding[] {
  const found: Finding[] = [];
  const byId = new Map(design.nodes.map((n) => [n.id, n]));
  const outs = (n: DesignNode) => design.edges.filter((e) => e.from === n.id).map((e) => byId.get(e.to)!).filter(Boolean);
  const ins = (n: DesignNode) => design.edges.filter((e) => e.to === n.id).map((e) => byId.get(e.from)!).filter((x) => x && !TOOLS.includes(x.kind));
  const runsCode = (n: DesignNode) => n.kind === 'server' || n.kind === 'function';
  const has = (list: DesignNode[], kind: Kind) => list.some((n) => n.kind === kind);

  if (design.nodes.length === 0) return found;
  const users = design.nodes.filter((n) => n.kind === 'users');
  const onlyFiles = users.length > 0 && users.every((n) => Number(n.cfg.staticPct) >= 100);
  const database = design.nodes.find((n) => n.kind === 'db');
  const outside = design.nodes.find((n) => n.kind === 'external');
  const questions = users.some((n) => Number(n.cfg.askPct) > 0);
  const cards = users.some((n) => Number(n.cfg.chainPct) > 0);
  const gives = users.some((n) => Number(n.cfg.chainPct) > 0 && Number(n.cfg.sendPct) > 0);
  const node = design.nodes.find((n) => n.kind === 'rpc');
  const chain = design.nodes.find((n) => n.kind === 'chain');
  const brain = design.nodes.find((n) => n.kind === 'guard' && reachesModel(design, n.id)) ?? design.nodes.find((n) => n.kind === 'model' || n.kind === 'gpu');
  const called = design.nodes.filter((n) => runsCode(n) && ins(n).length > 0);
  // Reports from machines are no orders, so the parts that only get those need no teams and no assistant.
  const busy = reachedFrom(design, users.filter((n) => n.cfg.quiet !== true).map((n) => n.id));
  const talks = (n: DesignNode) => reachesModel(design, n.id);
  if (!design.nodes.some((n) => n.kind === 'users')) {
    found.push({ level: 'bad', title: 'Nobody is using this system', why: 'There are no users, so no requests arrive.', tries: ['Add Users and connect them to your first part.'] });
  }
  for (const n of design.nodes) {
    if (n.kind === 'users' && outs(n).length === 0) {
      found.push({ level: 'bad', key: `not-connected:${n.id}`, short: 'Not connected', nodeId: n.id, title: `${n.name} are not connected`, why: 'Their requests have nowhere to go.', tries: design.nodes.every((x) => x.kind === 'users' || x.kind === 'attacker')
        ? ['Add a part from the list first, then drag a line from the dot on the right side to it.']
        : ['Drag from the dot on its right side to the part they should reach first.'] });
    }
    if ((n.kind === 'users' || n.kind === 'dns') && !onlyFiles && outs(n).length > 0 && outs(n).every((o) => o.kind === 'storage')) {
      found.push({ level: 'bad', key: `files-only:${n.id}`, nodeId: n.id, title: 'Nobody can take an order', why: `${outs(n)[0].name} only hands out files. It cannot run code, look up a price or keep an order.`, tries: [`Connect ${n.name} to an app server as well.`] });
    }
    if (n.kind === 'attacker' && outs(n).length === 0 && !['key', 'drain'].includes(String(n.cfg.attack))) {
      found.push({ level: 'warn', nodeId: n.id, title: `${n.name} has no target`, why: 'The attack goes nowhere.', tries: ['Connect it to the part your users reach first.'] });
    }
    if (['lb', 'gateway', 'cdn', 'waf', 'shield', 'captcha', 'guard'].includes(n.kind) && !outs(n).some((o) => o.kind !== 'storage')) {
      found.push({ level: 'bad', key: `nothing-behind:${n.id}`, short: 'Nothing behind it', nodeId: n.id, title: `${n.name} ${plural(n.name, 'has', 'have')} nothing behind it`, why: outs(n).length ? `Only ${outs(n)[0].name} is behind it, and that cannot run code.` : 'It only passes requests on. Something behind it must answer them.', tries: [n.kind === 'guard' ? 'Connect it to an AI model.' : 'Connect it to an app server.'] });
    }
    if (n.kind === 'dns' && outs(n).length === 0) {
      found.push({ level: 'bad', key: `nothing-behind:${n.id}`, short: 'Points nowhere', nodeId: n.id, title: `${n.name} points nowhere`, why: 'People know your name, but the name has no address behind it.', tries: ['Connect it to the part that should receive your visitors.'] });
    }
    if (!needs?.outside && n.kind === 'nat' && outs(n).length === 0) {
      found.push({ level: 'warn', nodeId: n.id, title: `${n.name} leads nowhere`, why: 'It has no outside service behind it.', tries: ['Connect it to the outside service.'] });
    }
    if ((n.kind === 'server' || n.kind === 'worker') && n.cfg.private === true && outs(n).some(abroad)) {
      const target = outs(n).find(abroad)!;
      const nat = outs(n).find((o) => o.kind === 'nat');
      found.push({ level: 'bad', key: `no-way-out:${n.id}`, short: 'No way out', nodeId: n.id, title: `${n.name} cannot reach ${target.name}`, why: 'It is in a private subnet. A private subnet has no way to the internet.', tries: [nat ? `Connect ${nat.name} to ${target.name}.` : `Add a NAT gateway. Connect ${n.name} to it, and connect it to ${target.name}.`] });
    }
    if (takesOrders(n) && needs?.teams && runsCode(n) && busy.has(n.id) && !talks(n) && !has(outs(n), 'stream') && !has(outs(n), 'queue') && !outs(n).some((x) => x.kind === 'worker' && !has(outs(x), 'rpc'))) {
      found.push({ level: 'bad', key: `no-teams:${n.id}`, short: 'Tells nobody', nodeId: n.id, title: `${n.name} ${plural(n.name, 'tells', 'tell')} nobody about new orders`, why: 'The orders are saved, but no team hears about them.', tries: ['Add an event stream, and connect the teams to it.'] });
    }
    if (n.kind === 'live' && outs(n).length === 0) {
      found.push({ level: 'bad', key: `no-news:${n.id}`, short: 'No news', nodeId: n.id, title: `${n.name} ${plural(n.name, 'has', 'have')} nothing to tell`, why: 'The lines to the phones are open, but it does not know where the news is.', tries: [needs?.letters ? `Connect ${n.name} to the waiting room.` : database ? `Connect ${n.name} to ${database.name}.` : `Connect ${n.name} to a database.`] });
    }
    if (TOOLS.includes(n.kind) && outs(n).length === 0) {
      found.push({ level: 'warn', nodeId: n.id, title: `${n.name} ${plural(n.name, 'is', 'are')} not connected`, why: 'It works on other parts, but it does not know on which ones.', tries: [{ monitor: 'Connect it to the parts it should watch.', backup: 'Connect it to the database it should copy.', release: 'Connect it to the servers that get new versions.', vault: 'Connect it to every part that runs your code.', login: 'Connect it to every server that people sign in to.', vpn: 'Connect it to the servers where your staff work.', certs: 'Connect it to the first part that visitors reach.', detect: 'Connect it to your servers and databases.', wallet: 'Connect it to the servers that send cards.', multisig: 'Connect it to the blockchain.', monkey: 'Connect it to servers that have several copies.' }[n.kind as string]!] });
    }
    if (n.kind === 'stream' && !has(outs(n), 'worker')) {
      found.push({ level: 'bad', key: `no-worker:${n.id}`, short: 'No readers', nodeId: n.id, title: `Nobody reads ${n.name}`, why: 'Messages go in, and no one hears them.', tries: ['Connect a worker for each team that needs the news.'] });
    }
    if (n.kind === 'queue' && !has(outs(n), 'worker')) {
      found.push({ level: 'bad', key: `no-worker:${n.id}`, short: 'No worker', nodeId: n.id, title: `No one takes jobs from ${n.name}`, why: 'Jobs go in and never come out.', tries: ['Connect the queue to a worker.'] });
    }
    if (n.kind === 'worker' && ins(n).length === 0) {
      found.push({ level: 'warn', nodeId: n.id, title: `${n.name} has no jobs`, why: needs?.teams ? 'This team hears about nothing.' : 'Nobody gives it anything to do.', tries: [needs?.teams ? 'Connect the event stream to it.' : 'Connect a server or a queue to this worker.'] });
    }
    if (n.cfg.private === true && ins(n).some((i) => i.kind === 'users' || i.kind === 'dns')) {
      found.push({ level: 'bad', key: `private-door:${n.id}`, short: 'Closed to visitors', nodeId: n.id, title: `Visitors cannot get into ${n.name}`, why: 'It is in a private subnet, and nobody from the internet can enter that.', tries: ['Send visitors to a public part, such as a load balancer, and connect that to it.'] });
    }
    if (questions && runsCode(n) && called.includes(n) && busy.has(n.id) && !called.some((x) => reachesModel(design, x.id)) && !outs(n).some((o) => takesOrders(o) && ['server', 'lb', 'gateway', 'guard'].includes(o.kind))) {
      found.push({ level: 'bad', key: `no-model:${n.id}`, short: 'No AI model', nodeId: n.id, title: `${n.name} ${plural(n.name, 'has', 'have')} no AI model`, why: 'Customers ask questions, and nobody is there to answer them.', tries: [brain ? `Connect ${n.name} to ${brain.name}.` : needs?.ownModel ? `A rented AI model costs money for each question, and you have hundreds of them every second. Add your own AI server, and connect ${n.name} to it.` : `Add an AI model, and connect ${n.name} to it.`] });
    }
    if ((n.kind === 'rpc' || n.kind === 'indexer') && !reachesChain(design, n.id)) {
      const target = n.kind === 'rpc' ? chain : node;
      found.push({ level: 'bad', key: `nothing-behind:${n.id}`, short: 'Nothing behind it', nodeId: n.id, title: `${n.name} cannot reach a blockchain`, why: n.kind === 'rpc' ? 'It is a door, and there is nothing behind it.' : 'It has nothing to read and put in order.', tries: [target ? `Connect it to ${target.name}.` : n.kind === 'rpc' ? 'Add a blockchain, and connect it.' : 'Connect it to a blockchain node.'] });
    }
    if (cards && runsCode(n) && called.includes(n) && busy.has(n.id) && !talks(n) && !outs(n).some((o) => takesOrders(o) && ['server', 'lb', 'gateway'].includes(o.kind))) {
      const sends = outs(n).some((o) => ['rpc', 'queue', 'worker'].includes(o.kind) && reachesChain(design, o.id));
      const looks = outs(n).some((o) => ['rpc', 'indexer'].includes(o.kind) && reachesChain(design, o.id));
      // One server that knows the way is enough.
      const alone = !called.some((x) => x !== n && reachesChain(design, x.id));
      if ((alone || sends || looks) && !(sends && looks)) {
        found.push({
          level: 'bad', key: `no-chain:${n.id}`, short: 'No blockchain', nodeId: n.id, title: sends ? `${n.name} cannot look up a card` : looks ? `${n.name} cannot send a card` : `${n.name} cannot reach a blockchain`,
          why: sends ? 'It can send cards, but it has nobody to ask who owns one.' : looks ? 'An indexer only reads. A change has to go through a blockchain node.' : chain && has(outs(n), 'chain') ? `A server cannot talk to ${chain.name} directly. It speaks another language, and needs a door.` : 'The digital cards live on a blockchain, and there is no road to one.',
          tries: [chain && !node ? `Put a blockchain node between ${n.name} and ${chain.name}.` : node ? `Connect ${n.name} to ${node.name}.` : `Add a blockchain and a blockchain node. Connect ${n.name} to the node, and the node to the blockchain.`],
        });
      } else if (sends && gives && !design.edges.some((e) => e.to === n.id && byId.get(e.from)?.kind === 'wallet')) {
        found.push({ level: 'bad', key: `no-wallet:${n.id}`, short: 'No signature', nodeId: n.id, title: `Nobody can sign for a card on ${n.name}`, why: 'Only the owner can give a card away. But no part here can prove who the owner is.', tries: [`Add a wallet sign-in, and connect it to ${n.name}.`] });
      }
    }
    // A server that only talks to a model needs no database, as long as another server takes the orders.
    const chatOnly = runsCode(n) && reachesModel(design, n.id) && called.some((x) => x !== n && !reachesModel(design, x.id));
    if (needs && !chatOnly && !onlyFiles && (runsCode(n) || (n.kind === 'worker' && !needs.teams)) && ins(n).length > 0) {
      const next = outs(n);
      const passesOn = n.kind === 'server' && next.some((o) => takesOrders(o) && ['server', 'lb', 'gateway'].includes(o.kind));
      const later = runsCode(n) && (has(next, 'queue') || has(next, 'worker')) && !needs.teams;
      // Messages wait in a room of their own. A database is only for the phone numbers of everybody.
      const book = needs.letters && users.some((x) => Number(x.cfg.friendsPct) > 0);
      const room = design.nodes.find((x) => x.kind === 'inbox');
      if (needs.letters && !passesOn && !has(next, 'inbox') && !(later && !has(next, 'db'))) {
        found.push({ level: 'bad', key: `no-database:${n.id}`, short: 'No waiting room', nodeId: n.id, title: `${n.name} ${plural(n.name, 'has', 'have')} no place where messages can wait`, why: 'When a phone is not there, its messages have nowhere to wait.', tries: [room ? `Connect ${n.name} to ${room.name}.` : `Add a waiting room, and connect ${n.name} to it.`] });
      } else if (book && runsCode(n) && !passesOn && !has(next, 'db')) {
        found.push({ level: 'bad', key: `no-database:${n.id}`, short: 'No database', nodeId: n.id, title: `${n.name} ${plural(n.name, 'has', 'have')} no database`, why: 'People ask which of their friends are here. But no part keeps the phone numbers of everybody.', tries: [database ? `Connect ${n.name} to ${database.name}.` : `Add a database, and connect ${n.name} to it.`] });
      }
      if (needs.database && !needs.letters && !passesOn && !has(next, 'db')) {
        const why = n.kind === 'worker' ? 'It does the job, but it has nowhere to write the result down.'
          : later ? 'It can hand orders on, but it has nowhere to look up a price.'
            : 'There is nowhere to look up a price, and nowhere to keep an order.';
        found.push({ level: 'bad', key: `no-database:${n.id}`, short: 'No database', nodeId: n.id, title: `${n.name} ${plural(n.name, 'has', 'have')} no database`, why, tries: [database ? `Connect ${n.name} to ${database.name}.` : `Add a database, and connect ${n.name} to it.`] });
      }
      const wayOut = has(next, 'external') || next.some((o) => o.kind === 'nat' && has(outs(o), 'external'));
      if (needs.outside && takesOrders(n) && !passesOn && !later && !wayOut) {
        const name = outside?.name ?? needs.outside;
        const nat = next.find((o) => o.kind === 'nat');
        found.push({
          level: 'bad', key: `no-outside:${n.id}`, short: `No ${name}`, nodeId: n.id, title: `${n.name} ${plural(n.name, 'is', 'are')} not connected to ${name}`,
          why: nat ? `${nat.name} is the way out, but it does not lead to ${name}.` : `Every order needs ${name}, and there is no line to it.`,
          tries: [outside ? `Connect ${(nat ?? n).name} to ${name}.` : `Add ${name} from the parts list, and connect ${(nat ?? n).name} to it.`],
        });
      }
    }
    if (n.kind === 'server' && n.cfg.names === 'copy' && !hearsNames(design, n.id)) {
      const goods = design.nodes.find((x) => x.cfg.runs === 'products');
      found.push({ level: 'bad', key: `slow:names:${n.id}`, short: 'The copy is empty', nodeId: n.id, title: `The copy on ${n.name} stays empty`, why: 'Nobody tells it the names, so it still asks for each one.', tries: [`When a name changes, ${goods?.name ?? 'the product server'} should tell everybody who wants to know. You already have a part for news like this.`] });
    }
    if (n.kind === 'server') {
      const callers = ins(n);
      const many = Number(n.cfg.copies) > 1 || n.cfg.autoscale === true;
      if (many && callers.length > 0 && !has(callers, 'lb')) {
        found.push({ level: 'warn', nodeId: n.id, title: `Only one copy of ${n.name} gets traffic`, why: 'Without a load balancer, callers only know the address of the first copy. You pay for the others for nothing.', tries: ['Put a load balancer in front of it.'] });
      }
      if (!needs && has(outs(n), 'cache') && !has(outs(n), 'db') && !reachesModel(design, n.id)) {
        found.push({ level: 'warn', nodeId: n.id, title: `${n.name} has a cache but no database`, why: 'The cache only remembers answers from the database, so it stays empty.', tries: ['Connect the server to a database too.'] });
      }
    }
  }
  return found;
}

interface Context {
  /** Several teams must hear about each order. */
  teams?: boolean;
  lease?: boolean;
  /** The full run, or the last ten seconds. */
  recent: Snapshot[];
  whole: boolean;
  design: Design;
  last: Snapshot;
  avg: (pick: (s: Snapshot) => number) => number;
}

/** These come from the drawing, not from the traffic, so they have to be solved before anything else. */
const STRUCTURE: Cause[] = ['not-connected', 'files-only', 'nothing-behind', 'no-database', 'no-outside', 'no-model', 'no-news', 'no-way-out', 'private-door', 'no-chain', 'no-wallet'];
/** All of these mean that a part could not keep up. The question is why. */
const TOO_SLOW: Cause[] = ['crashed', 'starting', 'line-full', 'gave-up'];

const KINDS: RequestKind[] = ['static', 'read', 'write', 'ask', 'watch', 'card', 'send', 'film', 'feed', 'friends', 'near', 'place'];
const ONE: Record<RequestKind, string> = { static: 'page and photo', read: 'price lookup', write: 'order', ask: 'question to the assistant', watch: 'map update', card: 'card look-up', send: 'card on its way to somebody else', film: 'piece of film', feed: 'news page', friends: 'friend suggestion', near: 'search for a driver', place: 'place of a driver' };
const MANY: Record<RequestKind, string> = { static: 'pages and photos', read: 'price lookups', write: 'orders', ask: 'questions to the assistant', watch: 'map updates', card: 'card look-ups', send: 'cards sent to somebody else', film: 'pieces of film', feed: 'news pages', friends: 'friend suggestions', near: 'searches for a driver', place: 'places of drivers' };

const crowdOf = (design: Design): DesignNode | undefined => design.nodes.find((n) => n.kind === 'users');
const named = (design: Design, id: string | undefined): DesignNode | undefined => design.nodes.find((n) => n.id === id);
const listed = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0]);
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
/** Some parts have names like "Hilltop servers". */
const plural = (name: string, one: string, many: string) => (/[a-z]s$/.test(name) && !name.endsWith('ss') ? many : one);
const percent = (x: number) => (x > 0.99 && x < 1 ? 'over 99%' : `${Math.max(1, Math.round(x * 100))}%`);
const add = (map: Map<RequestKind, number>, kind: RequestKind, n: number) => map.set(kind, (map.get(kind) ?? 0) + n);

/** The value that one in eight seconds is above. Traffic often comes in waves, and the busy seconds are what hurts. */
function busy(history: Snapshot[], pick: (s: Snapshot) => number): number {
  const all = history.map(pick).sort((a, b) => a - b);
  return all[Math.floor(all.length * 0.88)] ?? 0;
}

/** Servers that also send the files that a cheap file host could send. Gives the share of requests that are only files. */
function filesOnServers(design: Design): number {
  const share = Number(design.nodes.find((n) => n.kind === 'users')?.cfg.staticPct ?? 0);
  return share >= 20 && !design.nodes.some((n) => n.kind === 'cdn' || n.kind === 'storage') ? share : 0;
}
const FILES_TRY = 'Let web hosting, file storage or a CDN send the pages and photos.';

/** A database that is busy with writing. Only another database helps then, not a copy of this one. */
function writesMost(design: Design, db: DesignNode): boolean {
  const reaches = (id: string, seen: string[] = []): boolean => id === db.id || (!seen.includes(id) && design.edges.some((e) => e.from === id && reaches(e.to, [...seen, id])));
  let [reads, writes] = [0, 0];
  for (const u of design.nodes.filter((x) => x.kind === 'users' && reaches(x.id))) {
    const asks = Number(u.cfg.rps) * (1 - Number(u.cfg.staticPct) / 100);
    const special = Math.min(1, ['feedPct', 'friendsPct', 'nearPct', 'placePct', 'askPct', 'filmPct'].reduce((a, k) => a + Number(u.cfg[k] ?? 0), 0) / 100);
    reads += asks * (1 - special) * (Number(u.cfg.readPct) / 100) * Number(db.cfg.readMs);
    writes += asks * (1 - special) * (1 - Number(u.cfg.readPct) / 100) * Number(db.cfg.writeMs);
  }
  return writes > reads * 1.5;
}

/** Why a part could not keep up. Follows the waiting to the part that causes it. */
function overloaded(n: DesignNode, ctx: Context, seen: string[] = []): Finding {
  const { design, recent } = ctx;
  const outs = design.edges.filter((e) => e.from === n.id).map((e) => named(design, e.to)).filter((x) => x !== undefined);
  const ins = design.edges.filter((e) => e.to === n.id && !TOOLS.includes(named(design, e.from)?.kind ?? 'users'));
  const crashed = recent.some((s) => (s.nodes[n.id]?.crashed ?? 0) > 0);
  const waiting = Math.max(0, ...recent.map((s) => s.nodes[n.id]?.waiting ?? 0));
  if (n.kind === 'server') {
    const shared = ins.some((e) => named(design, e.from)?.kind === 'lb');
    const copies = shared ? Math.max(1, ...recent.map((s) => s.nodes[n.id]?.total ?? 1)) : 1;
    const slots = Number(n.cfg.slots);
    const limit = (copies * slots * 1000) / Number(n.cfg.ms);
    const arrive = busy(recent, (s) => s.nodes[n.id]?.rps ?? 0);
    const attacks = busy(recent, (s) => ins.reduce((a, e) => a + (s.edges[e.id]?.attacks ?? 0), 0));
    // Slots that are full although the server is fast enough are held by requests that wait for something else.
    // A NAT gateway is only a door, so look at what stands behind it.
    const calls = design.edges.filter((e) => e.from === n.id).flatMap((e) => (named(design, e.to)?.kind === 'nat' ? design.edges.filter((x) => x.from === e.to) : [e]));
    const slowest = calls.map((e) => ({ x: named(design, e.to), road: e.id })).filter((c): c is { x: DesignNode; road: string } => c.x !== undefined).filter(({ x }) => ['db', 'external', 'server', 'model', 'gpu', 'guard', 'vector', 'rpc', 'feed', 'graph', 'geo', 'inbox'].includes(x.kind) && !seen.includes(x.id))
      .map(({ x, road }) => ({
        x, p95: Math.max(0, ...recent.map((s) => s.nodes[x.id]?.p95 ?? 0)),
        // Slots taken = calls a second multiplied by the time of one call. A rare slow call matters less than many waiting ones.
        held: recent.reduce((a, s) => a + (s.edges[road]?.rps ?? 0) * (s.nodes[x.id]?.p50 ?? 0), 0),
      }))
      .sort((a, b) => b.held - a.held)[0];
    const users = design.nodes.find((x) => x.kind === 'users');
    const asking = Number(users?.cfg.watchers ?? 0) / 3;
    const polls = asking > arrive * 0.3 && !design.nodes.some((x) => x.kind === 'live');
    // With more attacks than customers, or more phones that only ask for news, that is the reason, whatever the server waits for.
    if (attacks < arrive * 0.5 && !(polls && asking > arrive * 0.5) && arrive < limit && slowest && slowest.p95 > Number(n.cfg.ms)) {
      if (['model', 'guard'].includes(slowest.x.kind) || (slowest.x.kind === 'gpu' && !recent.some((s) => (s.nodes[slowest.x.id]?.waiting ?? 0) > 5))) {
        const alone = !outs.some((x) => x.kind === 'db');
        return {
          level: 'bad', key: `stuck:${n.id}`, short: 'Stuck waiting', nodeId: n.id, title: `${n.name} ${plural(n.name, 'is', 'are')} stuck waiting for ${slowest.x.name}`,
          why: `An answer takes seconds, and each one keeps one of the ${copies * slots} places on ${n.name} busy, until none are free${crashed ? ' and it crashes' : ''}.${alone ? '' : ' Orders and prices then have to wait behind the questions.'}`,
          tries: alone ? ['Let it handle more requests at once. Waiting is not much work.'] : [`Give the questions a server of their own, and connect only that one to ${slowest.x.name}.`, 'Let that server handle more requests at once.'],
        };
      }
      if (slowest.x.kind === 'rpc') {
        return {
          level: 'bad', key: `stuck:${n.id}`, short: 'Stuck waiting', nodeId: n.id, title: `${n.name} ${plural(n.name, 'is', 'are')} stuck waiting for the blockchain`,
          why: `A blockchain writes a new page only every few seconds. Each card that is sent keeps one of the ${copies * slots} places on ${n.name} busy until then${crashed ? ', and it crashes' : ''}.`,
          tries: ['Put the cards in a queue. A worker of its own can wait for the blockchain.'],
        };
      }
      // It already stops waiting early, so there are simply too many people.
      const speeds = recent.map((x) => x.nodes[slowest.x.id]?.p95 ?? 0).filter((x) => x > 0).sort((a, b) => a - b);
      const wasQuick = (speeds[Math.floor(speeds.length / 2)] ?? 0) > Number(slowest.x.cfg.latency) * 4;
      const careful = slowest.x.kind === 'external' && n.cfg.breaker === true;
      if (slowest.x.kind !== 'external') {
        const root = overloaded(slowest.x, ctx, [...seen, n.id]);
        return { ...root, why: `${root.why} ${n.name} ${plural(n.name, 'waits', 'wait')} too${crashed ? `, until ${plural(n.name, 'it crashes', 'they crash')}` : ''}.` };
      }
      if (!careful) return {
        level: 'bad', key: `stuck:${n.id}`, short: 'Stuck waiting', nodeId: n.id, title: `${n.name} ${plural(n.name, 'is', 'are')} stuck waiting for ${slowest.x.name}`,
        why: `${slowest.x.name} takes up to ${ms(slowest.p95)} to answer. During this time, each request uses one of the ${slots} places on ${n.name} busy, until none are free${crashed ? ' and it crashes' : ''}. More servers will not fix this.`,
        // A service that is slow today will be fast again, so do not wait for it. One that is always slow needs another way.
        tries: ((a, b) => (wasQuick ? [b, a] : [a, b]))('Move that work to a queue and a worker.', 'Shorten "Stops waiting after", or turn on the circuit breaker.'),
      };
    }
    const files = filesOnServers(design);
    // Short waves of people who try again: more machines cost too much, and a limit helps the most.
    const gate = design.nodes.find((x) => x.kind === 'gateway' && Number(x.cfg.limit) > limit) && design.nodes.some((x) => x.kind === 'users' && x.cfg.pattern === 'spike' && Number(x.cfg.retries) > 0 && x.cfg.backoff !== true) ? design.nodes.find((x) => x.kind === 'gateway') : undefined;
    const extra = [
      polls ? `Most of them are phones that only ask if there is any news.` : '',
      attacks > arrive * 0.2 ? `${fmt(attacks)} of them are attacks.` : '',
      files ? `${files}% of what people ask for is only pages and photos.` : '',
      !shared && Number(n.cfg.copies) > 1 ? 'Only the first copy gets traffic, because nothing shares it out.' : '',
      crashed ? 'The line grew until it crashed.' : '',
    ].filter(Boolean).join(' ');
    return {
      level: 'bad', key: `full:${n.id}`, short: crashed ? 'Overloaded' : undefined, nodeId: n.id, title: `${n.name} ${plural(n.name, 'gets', 'get')} more than ${plural(n.name, 'it', 'they')} can handle`,
      why: arrive >= limit
        ? `About ${fmt(arrive)} requests a second arrive, but it can finish at most ${fmt(limit)}${copies > 1 ? ` with ${copies} copies` : ''}. ${extra}`.trim()
        : `It was busy with as many requests as it can do at once, and up to ${fmt(waiting)} requests waited in line. ${extra}`.trim(),
      tries: [
        ...(attacks > arrive * 0.2 ? [ins.some((e) => named(design, e.from)?.kind === 'attacker') ? 'Close the direct way in: put it in a private subnet.' : design.nodes.some((x) => x.kind === 'attacker' && x.cfg.attack === 'fake') ? 'A program does this, and each time it has another address. Let every visitor show at the door that he is a person.' : 'Stop the attacks at the door, with a firewall or a limit per visitor.'] : []),
        ...(slots < 25 ? ['Rent a bigger machine, one that can do more requests at once.'] : []),
        ...(design.nodes.some((x) => x.kind === 'users' && x.cfg.pattern === 'once') ? ['For a short rush like this, use a serverless function. It has no limit of copies.'] : []),
        ...(files ? [FILES_TRY] : []),
        ...(polls ? ['Add a real-time server, so people get the news without asking.'] : []),
        ...(gate ? [`You cannot help everybody at once. Let ${gate.name} say no a little earlier: set its limit just below what ${n.name} can do.`] : []),
        shared ? 'Add copies, or let it add them automatically.' : 'Put a load balancer in front, and add copies.',
      ],
    };
  }
  if (n.kind === 'gpu') {
    const copies = Number(n.cfg.copies);
    const limit = (copies * Number(n.cfg.slots) * 1000) / Number(n.cfg.ms);
    return {
      level: 'bad', key: `full:${n.id}`, short: 'Overloaded', nodeId: n.id, title: `${n.name} ${plural(n.name, 'gets', 'get')} more than ${plural(n.name, 'it', 'they')} can handle`,
      why: `About ${fmt(busy(recent, (s) => s.nodes[n.id]?.rps ?? 0))} questions a second arrive, but ${copies === 1 ? 'one machine' : `${copies} machines`} can answer at most ${fmt(limit)}. Up to ${fmt(waiting)} wait in line.`,
      tries: ['Add machines, or let each one answer more questions at once.', 'Remember common answers in a cache.'],
    };
  }
  if (n.kind === 'geo') {
    const copies = Number(n.cfg.copies);
    const [cell, crowd] = [String(n.cfg.cell), Number(n.cfg.crowd)];
    const wrong = nearMs(cell, crowd) > 1.7 * Math.min(...['city', 'area', 'street'].map((c) => nearMs(c, crowd)));
    return {
      level: 'bad', key: `full:${n.id}`, short: 'Overloaded', nodeId: n.id, title: wrong ? `${n.name} looks at too many ${cell === 'street' ? 'squares' : 'drivers'}` : `${n.name} gets more than it can handle`,
      why: wrong ? (cell === 'street' ? `The squares are tiny. For each question, it must open very many of them. Up to ${fmt(waiting)} other requests wait in line.` : `There are about ${fmt(crowd)} drivers in each district now. For one question, it must look at ${cell === 'city' ? 'every driver of the city' : 'all of them'}, and only the nearest ones are interesting. Up to ${fmt(waiting)} other requests wait in line.`)
        : `It is busy with ${copies * STORE_SLOTS} things at once, which is all it can do. Up to ${fmt(waiting)} more wait in line.`,
      tries: wrong ? ['It should look at fewer things for each question. Look at its settings.'] : ['Add a machine.'],
    };
  }
  if (n.kind === 'inbox') {
    const copies = Number(n.cfg.copies);
    const channel = n.cfg.how !== 'one' && design.nodes.some((x) => x.kind === 'users' && Number(x.cfg.starPct) > 0);
    return {
      level: 'bad', key: `full:${n.id}`, short: 'Overloaded', nodeId: n.id, title: channel ? `${n.name} writes the same message millions of times` : `${n.name} gets more than it can handle`,
      why: channel ? `Some channels have two million readers. For each of their messages, it makes two million copies, one for each person. Up to ${fmt(waiting)} other messages wait behind them.` : `It is busy with ${copies * STORE_SLOTS} things at once, which is all it can do. Up to ${fmt(waiting)} more wait in line.`,
      tries: channel ? ['All of them read the same words. Look at the settings of this part.'] : ['Add a machine.'],
    };
  }
  if (n.kind === 'feed' || n.kind === 'graph') {
    const copies = Number(n.cfg.copies);
    const stars = n.kind === 'feed' && n.cfg.how === 'push' && design.nodes.some((x) => x.kind === 'users' && Number(x.cfg.starPct) > 0);
    return {
      level: 'bad', key: `full:${n.id}`, short: 'Overloaded', nodeId: n.id, title: stars ? `${n.name} is busy with the posts of stars` : `${n.name} gets more than it can handle`,
      why: stars ? `It writes each new post into the page of every follower. A star has millions of followers, so one post is seconds of work. Up to ${fmt(waiting)} other requests wait in line.`
        : `It is busy with ${copies * STORE_SLOTS} things at once, which is all it can do. Up to ${fmt(waiting)} more wait in line.`,
      tries: stars ? ['Do not write a post into every page. Look at the setting "When it makes the page".'] : ['Add a machine.'],
    };
  }
  if (n.kind === 'db') {
    const crowd = design.nodes.find((x) => x.kind === 'users');
    const arrive = busy(recent, (s) => s.nodes[n.id]?.rps ?? 0);
    const stormy = ins.map((e) => named(design, e.from)).find((x) => x?.kind === 'server' && x.cfg.repair === true && x.cfg.breaker !== true);
    if (stormy && arrive * Number(n.cfg.readMs) > Number(n.cfg.slots) * 3000) {
      return {
        level: 'bad', key: `full:${n.id}`, short: 'Too many questions', nodeId: n.id, title: `${stormy.name} ${plural(stormy.name, 'does', 'do')} not stop asking ${n.name}`,
        why: `${n.name} can answer about ${fmt((Number(n.cfg.slots) * 1000) / Number(n.cfg.readMs))} questions a second, but ${fmt(arrive)} arrive. Nearly all of them are the same servers that ask again and again. Each answer comes too late, so they ask once more.`,
        tries: [`Give ${n.name} a pause. ${stormy.name} should stop asking for some seconds when most answers fail.`],
      };
    }
    const open = ins.flatMap((e) => design.edges.filter((x) => x.from === e.from).map((x) => named(design, x.to))).find((x) => x?.kind === 'cache');
    if (ctx.lease && open && open.cfg.oneAsks !== true && recent.some((s, i) => i > 3 && (s.nodes[open.id]?.up === 0 || (s.nodes[open.id]?.hitRatio ?? 1) < 0.35))) {
      return {
        level: 'bad', key: `full:${n.id}`, short: 'Everybody asks', nodeId: n.id, title: `Everybody asks ${n.name} at the same moment`,
        why: `${open.name} was suddenly empty. So hundreds of requests asked ${n.name} for the same popular things at the same time.${waiting >= 1 ? ` Up to ${fmt(waiting)} waited in line.` : ''}`,
        tries: [`It is enough when one of them asks. Look at the settings of ${open.name}.`],
      };
    }
    const heavy = ([['feedPct', 'feed', `To make one news page, it must look up the posts of many friends. That is about ${FEED_LOOKUPS} times more work than a normal question.`, 'Keep the newest posts ready in a part that is made for this.'],
      ['nearPct', 'geo', `Every phone of a driver writes its place again and again. And to find a driver near you, it must look at all of them. That is about ${NEAR_LOOKUPS} times more work than a normal question.`, 'Keep the places in memory, in a part that is made for maps.'],
      ['friendsPct', 'graph', `To find the friends of your friends, it must go through long lists again and again. That is about ${FRIEND_LOOKUPS} times more work than a normal question.`, 'Keep the friendships in a part that is made for connections.']] as const)
      .find(([share, kind]) => Number(crowd?.cfg[share] ?? 0) > 0 && !ins.some((e) => design.edges.some((x) => x.from === e.from && named(design, x.to)?.kind === kind)));
    if (heavy) return { level: 'bad', key: `full:${n.id}`, nodeId: n.id, title: `${n.name} ${plural(n.name, 'is', 'are')} the bottleneck`, why: `${heavy[2]}${waiting >= 1 ? ` Up to ${fmt(waiting)} questions wait in line.` : ''}`, tries: [heavy[3]] };
    const direct = busy(recent, (s) => ins.reduce((a, e) => a + (named(design, e.from)?.kind === 'attacker' ? s.edges[e.id]?.rps ?? 0 : 0), 0));
    const writes = writesMost(design, n);
    const cached = ins.some((e) => design.edges.some((x) => x.from === e.from && named(design, x.to)?.kind === 'cache'));
    return {
      level: 'bad', key: `full:${n.id}`, nodeId: n.id, title: `${n.name} ${plural(n.name, 'is', 'are')} the bottleneck`,
      why: `Everything has to wait for it. It is busy with ${Number(n.cfg.slots)} things at once, which is all it can do${waiting >= 1 ? `, and up to ${fmt(waiting)} more wait in line` : ''}.${direct > 1 ? ` About ${fmt(direct)} a second come straight from an attacker.` : ''}`,
      tries: writes ? ['Nearly all of its work is writing. A cache or a copy does not help, because every copy must write everything too. Split the data: add one more database, and connect the same parts to both.'] : [...(direct > 1 ? ['Close the direct way in: put it in a private subnet.'] : []), ...(cached ? [] : ['Add a cache for data that is read often.']), 'Add read replicas if most queries are reads.', 'Give it more connections.', 'Split the data over two databases.'],
    };
  }
  const slow = Math.max(0, ...recent.map((s) => s.nodes[n.id]?.p95 ?? 0));
  return { level: 'bad', key: `slow:${n.id}`, nodeId: n.id, title: `${n.name} ${plural(n.name, 'is', 'are')} too slow`, why: slow ? `It takes up to ${ms(slow)} to answer.` : 'Its answers did not come in time.', tries: ['Find out what it waits for.', 'Ask it for less.'] };
}

/** Turns one kind of failure into its reason. */
function reasonFor(f: Failure, ctx: Context, drawn: Finding[]): Finding {
  const { design, whole } = ctx;
  const n = named(design, f.at);
  const key = `${f.cause}:${f.at}`;
  if (!n) return { level: 'bad', key, title: 'A part was removed', why: 'Requests were still on their way to it.', tries: ['Wait a moment, or run the test again.'] };
  if (STRUCTURE.includes(f.cause)) {
    const same = drawn.find((x) => x.key === key || (n.kind !== 'users' && n.kind !== 'dns' && x.key === `nothing-behind:${f.at}`));
    return same ?? { level: 'bad', key, nodeId: n.id, title: `${n.name} misses a connection`, why: 'A part that it needs was not connected.', tries: ['Look at the lines that leave it.'] };
  }
  const base = { level: 'bad' as const, key, nodeId: n.id };
  const caller = named(design, f.from)?.name ?? 'The part before it';
  if (n.kind === 'chain' && f.cause === 'gave-up') {
    const { block } = NETWORKS[String(n.cfg.network)];
    return { ...base, key: `slow:${n.id}`, title: `People do not wait for ${n.name}`, why: `It writes a new page only every ${block / 1000} seconds. Until then, somebody who sends a card must wait, and closes the app after ${ms(Number(design.nodes.find((x) => x.kind === 'users')?.cfg.timeout ?? 0))}.`, tries: ['Do not let people wait. Put the cards in a queue, and tell them "on its way".'] };
  }
  if (TOO_SLOW.includes(f.cause)) {
    const root = overloaded(n, ctx);
    return f.cause === 'gave-up' && root.key?.startsWith('slow:') ? { ...root, why: `${root.why} People give up before that.` } : root;
  }
  switch (f.cause) {
    case 'old-address': return { ...base, short: 'Old address', title: `${n.name} still use the old address`, why: 'It was switched off after 20 seconds. They know only your new name now. But no part tells them the address for it.', tries: [design.nodes.some((x) => x.kind === 'dns') ? `Connect ${n.name} to the DNS.` : `Add DNS, which is like a phone book for names. Connect ${n.name} to it.`] };
    case 'switched-off': {
      if (n.cfg.runs === 'products') {
        return { ...base, title: `"My orders" stops when ${n.name} stops`, why: 'The product team works on its server, and nobody can say for how long. Each page with old orders needs an answer from it, so none of them opens.', tries: ['The names of products change perhaps once a month. Does the page really have to ask for them each time?'] };
      }
      const monkey = design.nodes.find((x) => x.kind === 'monkey' && design.edges.some((e) => e.from === x.id && e.to === n.id));
      if (monkey) return { ...base, title: `${monkey.name} switches off ${n.name}`, why: `Every ${Number(monkey.cfg.every)} seconds it switches off one machine, and that machine is away for about 12 seconds. ${n.kind === 'server' ? `With only ${Number(n.cfg.copies)} ${Number(n.cfg.copies) === 1 ? 'copy' : 'copies'}, each one that is missing hurts many people.` : 'Nothing takes over its work.'}`, tries: [n.kind === 'server' ? 'Run more copies, so that one of them is not important.' : 'Give it a copy that can take over.', ...(n.kind === 'server' ? ['Let the load balancer check more often if a server is alive.'] : [])] };
      const shared = design.edges.some((e) => e.to === n.id && design.nodes.find((x) => x.id === e.from)?.kind === 'lb');
      const spare = { server: shared ? `Select ${n.name} and raise "Copies". Then another one is still on when one stops.` : 'Run more than one copy behind a load balancer.', db: `Select ${n.name}, and set "Read replicas" to 1. That is a copy that can take over.`, model: 'Connect a second model, or your own AI server. The server asks the next one when the first fails.' }[n.kind as string];
      const since = ctx.recent.find((s) => s.failures.some((x) => x.cause === f.cause && x.at === f.at));
      const sign = design.nodes.find((x) => x.kind === 'dns' && design.edges.some((e) => e.from === x.id && e.to === n.id) && design.edges.filter((e) => e.from === x.id).length === 1);
      const eye = design.nodes.find((x) => x.kind === 'monitor' && design.edges.some((e) => e.from === x.id && e.to === n.id));
      if (eye) {
        const wait = Number(eye.cfg.alertAfter);
        return { ...base, title: `${n.name} stopped working for too long`, why: `The alarm rang after ${wait} seconds, and the repair took ${REPAIR_SECONDS} more.`, tries: [wait > 5 ? 'Let the alarm ring sooner.' : 'Run a spare that takes over at once.'] };
      }
      // A second database looks like a copy, but it only takes a part of the data.
      const half = n.kind === 'db' && design.nodes.find((x) => x.kind === 'db' && x.id !== n.id && design.edges.some((a) => a.to === x.id && design.edges.some((b) => b.to === n.id && b.from === a.from)));
      const watch = ['dns', 'server', 'db', 'lb', 'gateway', 'worker'].includes(n.kind) ? ['Let Monitoring watch it, so that somebody repairs it.'] : [];
      const spares = n.kind === 'server' && Number(n.cfg.copies) > 1;
      const callers = n.kind === 'worker' ? design.nodes.filter((x) => x.kind === 'server' && design.edges.some((e) => e.from === x.id && e.to === n.id)) : [];
      return { ...base, title: `${n.name} stopped working`, why: `${whole && since ? `It was switched off after ${Math.max(0, Math.round(since.t / 1000) - 1)} seconds, and` : 'It is switched off, and'} ${sign ? `${sign.name} still sends everyone there` : 'nothing took over its work'}.${ctx.teams && callers.length ? ` And ${callers[0].name} waits for it.` : ''}${half ? ` ${half.name} cannot help, because it is not a copy. Two databases split the data: each one has a different part.` : ''}`, tries: n.kind === 'dns' && !sign ? watch : ctx.teams && callers.length ? ['Do not call each team directly. Write the news into one long list, an event stream, and let every team read it at its own speed.'] : [...(spares && !sign ? [] : [sign ? `Connect ${sign.name} to a place that works.` : spare ?? 'Give people a second way that does not need it.']), ...(sign ? [] : watch)] };
    }
    case 'stopped-waiting': {
      const from = named(design, f.from);
      if (n.kind === 'db' || n.kind === 'server') return overloaded(n, ctx);
      return { ...base, title: `${caller} stops waiting for ${n.name}`, why: `${n.name} needs up to ${ms(Math.max(0, ...ctx.recent.map((s) => s.nodes[n.id]?.p95 ?? 0)))}, but ${caller} gives up after ${ms(Number(from?.cfg.depTimeout ?? 0))}.`, tries: ['Move that work to a queue and a worker, so nobody has to wait.'] };
    }
    case 'queue-full': return { ...base, title: `${n.name} is full`, why: `It can hold ${fmt(Number(n.cfg.capacity))} jobs, and new ones are refused.`, tries: ['Add worker copies, so jobs leave faster.', 'Let it hold more jobs.'] };
    case 'no-hands': return { ...base, title: `${n.name} has no free hand`, why: `It can do ${fmt(Number(n.cfg.copies) * Number(n.cfg.slots))} jobs at once, and all of its hands are full. A server only asks once, so these orders are refused.`, tries: ['Let jobs wait somewhere when it is busy: put a queue between the server and the worker.', 'Give the worker more hands: more copies, or more jobs at once.'] };
    case 'forgotten': {
      const db = design.nodes.find((x) => x.kind === 'db');
      return { ...base, title: `${n.name} forgot every order`, why: 'It kept the orders only in its own memory. After the restart, the memory is empty, and all orders are gone.', tries: [db ? `Connect ${n.name} to ${db.name}.` : `Add a database, and connect ${n.name} to it.`] };
    }
    case 'data-lost': {
      const safe = design.nodes.find((x) => x.kind === 'backup' && design.edges.some((e) => e.from === x.id && e.to === n.id));
      if (safe) return { ...base, title: `${n.name} had to be restored`, why: `Somebody deleted the data. For 4 seconds nothing worked, until the copy from ${safe.name} was back.`, tries: ['This is normal. Nobody can restore a backup in no time.'] };
      return { ...base, title: `The data in ${n.name} is gone`, why: `Somebody deleted everything by mistake.${Number(n.cfg.replicas) > 0 ? ' The replica repeated the mistake at once.' : ''} There is no older copy to go back to.`, tries: [`Add a backup, and connect it to ${n.name}.`] };
    }
    case 'held-for-ransom': {
      const safe = design.nodes.find((x) => x.kind === 'backup' && design.edges.some((e) => e.from === x.id && e.to === n.id));
      if (!safe) return { ...base, title: `Criminals locked ${n.name}`, why: 'They want money for the key. And you have no older copy of your data.', tries: [`Add a backup, and connect it to ${n.name}.`] };
      if (!safe.cfg.locked) return { ...base, title: `Criminals locked ${safe.name} too`, why: `They looked for your backups first. ${safe.name} can be changed by anyone who is inside, so now it is as useless as ${n.name}.`, tries: [`Turn on "Locked copies" on ${safe.name}.`] };
      if (n.cfg.private !== true) return { ...base, title: `Criminals locked ${n.name}, again and again`, why: `You put the copy back each time, but ${n.name} is still open to the internet. They come back through the same door.`, tries: [`Turn on "Private subnet" on ${n.name}.`] };
      return { ...base, title: `${n.name} had to be restored`, why: `Criminals locked it. For 4 seconds nothing worked, until the copy from ${safe.name} was back.`, tries: ['This is normal. You paid them nothing.'] };
    }
    case 'no-names': {
      const goods = design.nodes.find((x) => x.cfg.runs === 'products');
      return { ...base, short: 'No names', title: `${n.name} does not know the names of the products`, why: 'An old order only has the numbers of its products. Without names, the page "My orders" cannot be shown.', tries: [goods ? `Connect ${n.name} to ${goods.name}, or find another way to get the names.` : 'Start over. The product server is part of the story.'] };
    }
    case 'bad-page': {
      const own = design.nodes.find((x) => x.kind === 'server' && x.cfg.runs === 'reports');
      if (own && own.id === n.id) return { ...base, title: `The report page still stops ${n.name}`, why: 'But only the people who open a report notice it. Orders do not run here.', tries: ['You can live with this until the team repairs the page.'] };
      return {
        ...base, title: `One page stops ${n.name}`, short: 'Stopped by a page',
        why: `Each time somebody opens a report, the whole program stops, and it needs 8 seconds to start again. All the orders that were in it are gone too.${own ? ` ${own.name} could do the reports, but nobody sends them there.` : ''}`,
        tries: [own ? `Everything that shares out visitors must know ${own.name}. Look at the lines that go to ${n.name}.` : 'More copies do not help, because every copy has the same mistake in it. Ask yourself why a report and an order have to be in the same program.'],
      };
    }
    case 'bad-release': {
      if (n.kind === 'dns') {
        const pipeline = design.nodes.find((x) => x.kind === 'release' && design.edges.some((e) => e.from === x.id && e.to === n.id));
        return {
          ...base, title: `${n.name} forgot your address`,
          why: !pipeline ? 'Somebody changed it, and the change was wrong. Everybody got the change at the same time. Your servers still work, but nobody can find them.' : pipeline.cfg.rollback ? 'The old version came back after some seconds, but too many people met the wrong one before that.' : 'Only a few people met the wrong change at first. But nothing stopped it, so after 10 seconds it went to everyone.',
          tries: !pipeline ? ['Try out each change on a few people first, and go back when it is wrong.'] : [...(Number(pipeline.cfg.firstTo) > 10 ? ['Let fewer people try a change first.'] : []), ...(pipeline.cfg.rollback ? [] : ['Turn on "Go back when it breaks".'])],
        };
      }
      const pipe = design.nodes.find((x) => x.kind === 'release' && design.edges.some((e) => e.from === x.id && e.to === n.id));
      const share = Number(pipe?.cfg.firstTo ?? 100);
      return {
        ...base, title: 'The new version is broken',
        why: !pipe ? `Everyone got it at the same time. And there is no fast way to go back to the old one.`
          : pipe.cfg.rollback ? `The old version came back after 6 seconds, but until then ${share === 100 ? 'everyone' : `${share}% of the customers`} met the broken one.`
            : `Only ${share}% of the customers met it at first. Nothing stopped it, so after 10 seconds everyone got it.`,
        tries: !pipe ? [`Add a release pipeline, and connect it to ${n.name}.`] : [...(share > 10 ? ['Let fewer customers try a new version first.'] : []), ...(pipe.cfg.rollback ? [] : ['Turn on "Go back when it breaks".'])],
      };
    }
    case 'no-driver': return { ...base, title: 'There are not enough drivers', why: `The drivers can begin about ${fmt(Number(n.cfg.supply))} rides a second, and more people want one. So the others get no ride, and they press the button again and again.`, tries: ['More servers do not help, because the drivers are missing. How could you bring more of them to the street?'] };
    case 'photos-full': return { ...base, title: `${n.name} cannot find so many photos`, why: `Each photo is a small file of its own. ${n.name} must look several times to find one, so it can find about ${fmt(Number(n.cfg.disk) * (n.cfg.packed ? PACKED : 1))} photos a second.`, tries: [n.cfg.packed ? 'Send fewer requests to it.' : 'Make it easier to find a photo. Look at the settings of this part.'] };
    case 'films-full': {
      const asked = busy(ctx.recent, (s) => s.nodes[n.id]?.rps ?? 0);
      const box = design.nodes.find((x) => x.kind === 'box');
      if (n.kind === 'box') return { ...base, title: `${n.name} ${plural(n.name, 'is', 'are')} full`, why: `People ask for up to ${fmt(asked)} pieces of film a second. ${Number(n.cfg.copies) === 1 ? 'One box sends' : `${Number(n.cfg.copies)} boxes send`} at most ${fmt(Number(n.cfg.copies) * BOX_FILMS)}.`, tries: ['Add more boxes.'] };
      if (n.kind === 'cdn') return { ...base, title: `${n.name} has no room for more films`, why: `The company behind it can send ${fmt(Number(n.cfg.room))} pieces of film a second for you. Your viewers ask for more.`, tries: [box ? `Let your visitors get the films from ${box.name}.` : 'Put the films closer to your viewers, on machines of your own.'] };
      return { ...base, title: `${n.name} cannot send so many films`, why: `A film is thousands of times bigger than a page. ${n.name} can send about ${HOST_FILMS} pieces of film a second, and then it is full.`, tries: ['Keep copies of the films in many cities, with a CDN.'] };
    }
    case 'connections-full': return { ...base, title: `${n.name} ${plural(n.name, 'has', 'have')} no free lines`, why: `${fmt(Number(crowdOf(design)?.cfg.phones) || Number(crowdOf(design)?.cfg.watchers ?? 0))} ${Number(crowdOf(design)?.cfg.phones) ? 'phones want an open line' : 'people are watching'}, and ${Number(n.cfg.copies) === 1 ? 'one machine keeps' : `${Number(n.cfg.copies)} machines keep`} ${fmt(Number(n.cfg.copies) * (n.cfg.light ? LIGHT_LINES : CONNECTIONS))} lines open.`, tries: [Number(crowdOf(design)?.cfg.phones) > 12 * CONNECTIONS && !n.cfg.light ? 'You cannot buy enough machines for this. One machine must keep more lines open. Look at its settings.' : 'Add a machine.'] };
    case 'limited': {
      const arrive = busy(ctx.recent, (s) => s.nodes[n.id]?.rps ?? 0);
      const attacks = busy(ctx.recent, (s) => design.edges.reduce((a, e) => a + (e.to === n.id ? s.edges[e.id]?.attacks ?? 0 : 0), 0));
      const flood = attacks > arrive * 0.5;
      return {
        ...base, title: `${n.name} refuses real customers`,
        why: `It lets ${fmt(Number(n.cfg.limit))} requests a second pass, and about ${fmt(arrive)} arrive.${flood ? ` About ${fmt(attacks)} of them are fake, and they push your customers out.` : ''}`,
        tries: [flood ? 'Stop the fake requests before they get here, with a firewall.' : 'Raise the limit if the parts behind it have room.', 'Use a limit per visitor, which stops only the greedy ones.'],
      };
    }
    case 'visitor-limit': return { ...base, title: `${n.name} refuses real customers`, why: `Its limit of ${Number(n.cfg.perVisitor)} requests a second per visitor is too low for normal people.`, tries: ['Raise the limit per visitor.'] };
    case 'firewall': return { ...base, title: `${n.name} stops real customers`, why: n.kind === 'captcha' ? 'A few real people cannot solve the test, and leave.' : 'Its rules are so strict that some normal requests look like attacks.', tries: [n.kind === 'captcha' ? 'Put it only in front of the part that takes sign-ins.' : 'Make it less strict, and fix the weak spot behind it.'] };
    case 'chain-full': return { ...base, title: `${n.name} has no room left`, why: `More cards are sent than the network can write, so they wait for more than a minute.`, tries: ['Choose a network with more room.'] };
    case 'service-limit': if (n.kind === 'rpc') return { ...base, title: `${n.name} refuses your requests`, why: `It answers ${fmt(Number(n.cfg.limit))} requests a second, and you send up to ${fmt(busy(ctx.recent, (s) => s.nodes[n.id]?.rps ?? 0))}.`, tries: ['Keep your own copy of the blockchain that is quick to search: an indexer.', 'Pay for more requests a second.'] };
      return { ...base, title: `${n.name} refuses your calls`, why: `It accepts ${fmt(Number(n.cfg.limit))} calls a second, and you send more.`, tries: ['Put a queue in front, and let a worker call it at a steady speed.'] };
    case 'service-error': return { ...base, title: `${n.name} answers with errors`, why: `It fails ${Number(n.cfg.errorPct)}% of the time, and you cannot fix it. You can only stop it from hurting you.`, tries: ['Move the calls to a queue, which can try again.', 'Turn on the circuit breaker.'] };
    case 'broken': return { ...base, title: `${n.name} answers with errors`, why: 'You told it to fail half of the time.', tries: ['Turn "Make it fail" off again.'] };
    case 'breaker': return { ...base, title: `${caller} stopped calling ${n.name}`, why: `Too many calls to ${n.name} failed, so the circuit breaker answers at once instead of waiting. This keeps ${caller} alive.`, tries: [`Find out what is wrong with ${n.name}.`, 'Move that work to a queue, which can try again later.'] };
    default: return { ...base, title: `${n.name} failed`, why: 'It could not answer.', tries: ['Look at its settings.'] };
  }
}

/** Who was hurt, in numbers: "39% of all requests failed: every price lookup and every order." */
function harm(lost: Map<RequestKind, number>, all: Map<RequestKind, number>, failed: Map<RequestKind, number>, whole: boolean): string {
  const total = KINDS.reduce((a, k) => a + (all.get(k) ?? 0), 0);
  const share = KINDS.reduce((a, k) => a + (lost.get(k) ?? 0), 0) / total;
  const every = KINDS.reduce((a, k) => a + (failed.get(k) ?? 0), 0) / total;
  if (share < every * 0.95) return `This alone made ${percent(share)} of all requests fail.`;
  if (share > 0.995) return whole ? 'Every request failed.' : 'Every request fails.';
  const hurt = KINDS.map((k) => ({ k, part: (lost.get(k) ?? 0) / Math.max(1, all.get(k) ?? 0) })).filter((x) => x.part >= 0.01);
  const even = hurt.length > 1 && hurt.length === KINDS.filter((k) => all.get(k)).length && Math.max(...hurt.map((x) => x.part)) - Math.min(...hurt.map((x) => x.part)) < 0.1;
  const fine = KINDS.filter((k) => all.get(k) && (failed.get(k) ?? 0) / all.get(k)! < 0.01).map((k) => MANY[k]);
  const who = even ? '' : `: ${listed(hurt.map((x) => (x.part > 0.95 ? `every ${ONE[x.k]}` : `${percent(x.part)} of ${MANY[x.k]}`)))}`;
  return `${capital(percent(share))} of all requests ${whole ? 'failed' : 'fail'}${who}.${fine.length ? ` ${capital(listed(fine))} still ${whole ? 'worked' : 'work'}.` : ''}`;
}

/** The reasons behind failed requests, counted one by one, largest first. */
function failureFindings(ctx: Context, drawn: Finding[]): Finding[] {
  const all = new Map<RequestKind, number>();
  const failed = new Map<RequestKind, number>();
  const groups = new Map<string, { finding: Finding; lost: Map<RequestKind, number>; count: number }>();
  const jobs = new Map<string, { finding: Finding; count: number }>();
  const merge = (list: (s: Snapshot) => Failure[]) => {
    const merged = new Map<string, Failure>();
    for (const s of ctx.recent) for (const f of list(s)) {
      const id = `${f.cause} ${f.at} ${f.from} ${f.kind}`;
      merged.set(id, { ...f, count: (merged.get(id)?.count ?? 0) + f.count });
    }
    return [...merged.values()].sort((a, b) => b.count - a.count);
  };
  for (const s of ctx.recent) for (const k of KINDS) add(all, k, s.answered[k]);
  let lost = 0;
  for (const f of merge((s) => s.failures)) {
    add(all, f.kind, f.count);
    add(failed, f.kind, f.count);
    lost += f.count;
    const finding = reasonFor(f, ctx, drawn);
    const group = groups.get(finding.key!) ?? { finding, lost: new Map(), count: 0 };
    add(group.lost, f.kind, f.count);
    group.count += f.count;
    groups.set(finding.key!, group);
  }
  for (const f of merge((s) => s.jobFailures)) {
    // A slow or failing service behind a worker is described by the queue itself.
    if (!STRUCTURE.includes(f.cause) && f.cause !== 'chain-full') continue;
    const finding = reasonFor(f, ctx, drawn);
    jobs.set(finding.key!, { finding, count: (jobs.get(finding.key!)?.count ?? 0) + f.count });
  }
  // A circuit breaker only opens because something behind it is wrong, so that is the reason to name.
  for (const [key, g] of groups) {
    if (!key.startsWith('breaker:')) continue;
    const real = [...groups.values()].find((x) => x !== g && x.finding.nodeId === g.finding.nodeId);
    if (!real) continue;
    for (const [kind, n] of g.lost) add(real.lost, kind, n);
    real.count += g.count;
    groups.delete(key);
  }
  const total = [...all.values()].reduce((a, b) => a + b, 0);
  const out = [...groups.values()].filter((g) => g.count > lost * 0.05 && g.count >= total * 0.003).map((g): Finding => ({
    ...g.finding, share: g.count / total, goals: ['success'], harm: harm(g.lost, all, failed, ctx.whole),
  }));
  for (const [key, job] of jobs) {
    if (!out.some((f) => f.key === key)) out.push({ ...job.finding, goals: ['jobsLeft'], why: `${job.finding.why} So the jobs from the queue fail.` });
  }
  return out;
}

/** Why the answers were slower than the goal, when nothing was full. */
function slowFinding(ctx: Context, goal: number, reached: number): Finding {
  const { design, recent } = ctx;
  const mean = (n: DesignNode, pick: (s: Snapshot['nodes'][string]) => number) => {
    const used = recent.map((s) => s.nodes[n.id]).filter((s) => s && s.rps > 0);
    return used.reduce((a, s) => a + pick(s), 0) / Math.max(1, used.length);
  };
  const own = design.nodes.filter((n) => !['users', 'attacker', 'worker', 'queue', 'stream', 'dns', ...TOOLS].includes(n.kind)).map((n) => {
    const behind = design.edges.filter((e) => e.from === n.id).map((e) => named(design, e.to)).filter((x) => x && x.kind !== 'queue');
    return { n, time: mean(n, (s) => s.p95) - Math.max(0, ...behind.map((x) => mean(x!, (s) => s.p95))) };
  }).sort((a, b) => b.time - a.time)[0];
  const start = `The slowest 5% of answers take ${ms(reached)} or more, and the goal is ${ms(goal)}.`;
  if (!own) return { level: 'bad', key: 'slow', title: 'Answers are too slow', why: start, tries: ['Look for the part with the longest response time.'], goals: ['p95'] };
  const crowd = design.nodes.find((n) => n.kind === 'users');
  const far = Number(crowd?.cfg.farPct ?? 0);
  if (far > 0 && ['server', 'lb', 'gateway', 'captcha', 'dns', 'cdn'].includes(own.n.kind) && reached > FAR_MS) {
    const second = design.nodes.find((n) => n.kind === 'server' && n.cfg.place === 'far');
    const sign = design.nodes.find((n) => n.kind === 'dns');
    return {
      level: 'bad', key: 'slow:far', short: 'Far away', nodeId: crowd!.id, title: 'People far away wait for the long way', goals: ['p95'],
      why: `${start} ${far}% of the people live on the other side of the world. Each question travels to you, and the answer travels back. This alone takes about ${FAR_MS} ms.`,
      tries: [!second ? 'Bring something that can answer them closer to these people.' : !design.edges.some((e) => e.from === sign?.id && e.to === second.id) ? `Connect ${sign?.name ?? 'your name'} to ${second.name}.` : sign?.cfg.routing !== 'near' ? `${sign!.name} sends people to any place. Choose "The nearest place" in its settings.` : `Look at what ${second.name} waits for.`],
    };
  }
  const line = mean(own.n, (s) => s.waiting) > 1;
  const files = own.n.kind === 'server' ? filesOnServers(design) : 0;
  return {
    level: 'bad', key: `slow:${own.n.id}`, short: 'Too slow', nodeId: own.n.id, title: `${own.n.name} ${plural(own.n.name, 'makes', 'make')} people wait`, goals: ['p95'],
    why: `${start} Most of that time is spent at ${own.n.name}: ${line ? 'requests wait in its line' : `it needs up to about ${ms(own.time)} for each one`}.${files ? ` ${files}% of what people ask for is only pages and photos, and those take its time too.` : ''}`,
    tries: files ? [FILES_TRY] : own.n.kind === 'external' ? ['Move that work to a queue and a worker, so nobody has to wait for it.'] : line ? ['Give it more room, or send it less.'] : ['Keep copies of its answers closer to people, in a cache or a CDN.'],
  };
}

function costFinding(ctx: Context, goal: number, reached: number): Finding {
  const { design, recent } = ctx;
  const parts = design.nodes.map((n) => {
    const seen = recent.map((s) => s.nodes[n.id]).filter(Boolean);
    const mean = (pick: (s: Snapshot['nodes'][string]) => number) => seen.reduce((a, s) => a + pick(s), 0) / Math.max(1, seen.length);
    return { n, cost: monthlyCost(n.kind, n.cfg, Math.max(1, mean((s) => s.total))) + mean((s) => s.spend), used: mean((s) => s.utilization), rps: mean((s) => s.rps), total: Math.round(mean((s) => s.total)) };
  }).sort((a, b) => b.cost - a.cost);
  const unused = parts.find((p) => p.cost > 0 && p.rps === 0 && p.n.kind !== 'attacker' && !TOOLS.includes(p.n.kind) && p.n.cfg.runs !== 'products' && !(p.n.kind === 'gpu' && design.nodes.some((n) => n.kind === 'model')) && p.cost > (reached - goal) * 0.5);
  const top = unused ?? parts[0];
  if (top.n.kind === 'model') {
    const size = String(top.n.cfg.size);
    const cached = design.edges.some((e) => e.to === top.n.id || named(design, e.to)?.kind === 'guard' ? design.edges.some((x) => x.from === e.from && named(design, x.to)?.kind === 'cache') : false);
    return {
      level: 'bad', key: 'cost', nodeId: top.n.id, title: `${top.n.name} costs too much`, goals: ['cost'],
      why: `You pay $${fmt(Math.ceil(reached))} a month, and the goal is $${fmt(goal)}. $${fmt(top.cost)} of that is for ${top.n.name}: about ${fmt(top.rps)} questions a second, at $${(MODELS[size].price * 1000).toFixed(2)} for every 1,000.`,
      tries: [...(cached ? [] : ['Remember common answers in a cache, so the same question is paid for once.']), ...(size === 'large' ? ['Use the small model, and give it the facts it needs.'] : []), 'With very many questions, your own AI server can be cheaper.'],
    };
  }
  if (top.n.kind === 'cdn' && top.cost > 100) {
    return {
      level: 'bad', key: 'cost', nodeId: top.n.id, title: `${top.n.name} costs too much`, goals: ['cost'],
      why: `You pay $${fmt(Math.ceil(reached))} a month, and the goal is $${fmt(goal)}. $${fmt(top.cost)} of that is for ${top.n.name}, because you pay another company for every piece of film.`,
      tries: ['Let machines of your own send the films. You pay for them once, and not for each film.'],
    };
  }
  if (top.n.kind === 'chain') {
    const { fee } = NETWORKS[String(top.n.cfg.network)];
    return {
      level: 'bad', key: 'cost', nodeId: top.n.id, title: `${top.n.name} costs too much`, goals: ['cost'],
      why: `You pay $${fmt(Math.ceil(reached))} a month, and the goal is $${fmt(goal)}. $${fmt(top.cost)} of that is fees: every card that is sent costs about $${fee} on this network.`,
      tries: ['Choose a cheaper network.', 'Write only what really has to be there.'],
    };
  }
  const machines = ['server', 'db', 'worker', 'gpu', 'feed', 'graph', 'geo', 'inbox'].includes(top.n.kind);
  const files = !unused && design.nodes.some((n) => n.kind === 'server') ? filesOnServers(design) : 0;
  return {
    level: 'bad', key: 'cost', nodeId: top.n.id, title: 'Your servers cost too much', goals: ['cost'],
    why: `They cost $${fmt(Math.ceil(reached))} a month, and the goal is $${fmt(goal)}. ${unused
      ? `You pay $${fmt(top.cost)} for ${top.n.name}, and nobody uses it.`
      : `${top.n.name} costs the most: $${fmt(top.cost)}${top.total > 1 ? ` for ${top.total} machines` : ''}${machines ? `, and it is ${top.used < 0.5 ? 'only ' : ''}${Math.round(top.used * 100)}% busy on average` : ''}.${files ? ` ${files}% of the requests are only pages and photos, which web hosting can send for about a dollar.` : ''}`}`,
    tries: unused ? [`Remove ${top.n.name}, or put it to work.`] : [...(design.nodes.some((n) => n.kind === 'users' && n.cfg.pattern === 'once') ? ['Work that comes once a month fits a serverless function. It costs nothing while it sleeps.'] : []), ...(files ? [FILES_TRY] : []), 'Use fewer or smaller machines where they are not busy.', ...(top.n.kind === 'server' ? ['Turn on "Add copies automatically", so quiet hours cost less.'] : [])],
  };
}

/** Why the assistant says things that are not true. */
function wrongFinding(ctx: Context, reached: number): Finding {
  const { design } = ctx;
  const talks = design.nodes.find((n) => n.kind === 'server' && design.edges.some((e) => e.from === n.id && ['model', 'gpu', 'guard'].includes(named(design, e.to)?.kind ?? '')));
  const model = design.nodes.find((n) => n.kind === 'model' || n.kind === 'gpu');
  const facts = design.edges.map((e) => (e.from === talks?.id ? named(design, e.to) : undefined)).find((n) => n?.kind === 'vector');
  const share = `${(reached * 100).toFixed(1)}% of the answers were wrong.`;
  if (!facts) {
    const loose = design.nodes.find((n) => n.kind === 'vector');
    return {
      level: 'bad', key: 'wrong', nodeId: talks?.id, title: 'The assistant makes things up', goals: ['wrong'],
      why: `${share} It answers from memory, because nobody shows it your prices and rules.`,
      tries: [loose ? `Connect ${talks?.name ?? 'the server'} to ${loose.name}.` : `Add a vector database with your own texts, and connect ${talks?.name ?? 'the server'} to it.`],
    };
  }
  return {
    level: 'bad', key: 'wrong', nodeId: model?.id, title: 'The assistant still makes mistakes', goals: ['wrong'],
    why: `${share} It gets the facts, but ${model?.kind === 'gpu' || model?.cfg.size === 'small' ? 'a small model misreads some of them' : 'some answers in the cache are old mistakes'}.`,
    tries: ['Use the large model for a better answer, at a higher price.'],
  };
}

/** Explains what is going wrong, most important first. */
export function diagnose(design: Design, history: Snapshot[], options: Options = {}): Finding[] {
  const { whole = false, needs, goals, reached, missed = [] } = options;
  const drawn = checkDesign(design, needs);
  if (history.length < 2) return drawn;
  const recent = history.slice(-5);
  const last = recent[recent.length - 1];
  const ctx: Context = { lease: needs?.lease, teams: Boolean(needs?.teams), recent: whole ? history : history.slice(-10), whole, design, last, avg: (pick) => recent.reduce((a, s) => a + pick(s), 0) / recent.length };
  const counted = failureFindings(ctx, drawn);
  const found = [...counted, ...drawn];
  for (const n of design.nodes) if (last.nodes[n.id]) found.push(...nodeFindings(n, ctx));

  const total = ctx.avg((s) => s.okRps + s.failedRps);
  const users = design.nodes.find((n) => n.kind === 'users');
  if (users && Number(users.cfg.retries) > 0 && ctx.avg((s) => s.attemptRps) > ctx.avg((s) => s.offeredRps) * 1.5) {
    found.push({
      level: 'bad', nodeId: users.id, title: 'Retries are making it worse',
      why: `Users ask ${fmt(ctx.avg((s) => s.offeredRps))} times a second, but failed requests come back as ${fmt(ctx.avg((s) => s.attemptRps))}. The extra traffic keeps the system down.`,
      tries: [users.cfg.backoff ? 'Allow fewer retries.' : 'Turn on "Wait between retries".', 'Add a gateway to refuse extra traffic early.'],
    });
  }

  // Every goal that was missed needs a reason.
  const because = (goal: GoalKey, test: (f: Finding) => boolean) => {
    const reason = found.find((f) => f.goals?.includes(goal)) ?? found.find((f) => f.level === 'bad' && test(f));
    if (reason && !reason.goals?.includes(goal)) reason.goals = [...(reason.goals ?? []), goal];
    return reason !== undefined;
  };
  const loaded = (f: Finding) => /^(full|stuck|slow):/.test(f.key ?? '');
  if (goals && reached) {
    const asks = design.nodes.find((n) => n.kind === 'server' && takesOrders(n) && n.cfg.names !== 'list' && !(n.cfg.names === 'copy' && hearsNames(design, n.id)) && design.edges.some((e) => e.from === n.id && named(design, e.to)?.cfg.runs === 'products'));
    if (missed.includes('p95') && asks && Number(users?.cfg.historyPct) >= 5 && !found.some((f) => f.key === `slow:names:${asks.id}`)) {
      found.push({
        level: 'bad', key: `slow:names:${asks.id}`, short: 'Asks 20 times', nodeId: asks.id, title: `${asks.name} asks 20 times for one page`, goals: ['p95'],
        why: 'The page "My orders" shows 20 orders. For each of them, it asks for the name of the product, and waits for the answer before it asks again. Each answer is quick, but 20 of them are slow.',
        tries: ['A faster server only helps a little. Ask fewer times. Look at the settings of the server that asks.'],
      });
    }
    if (missed.includes('p95') && !because('p95', (f) => (reached.ok ? loaded(f) : f.share !== undefined))) found.push(slowFinding(ctx, goals.p95, reached.p95));
    if (missed.includes('cost') || (!whole && reached.cost > goals.cost)) found.push({ ...costFinding(ctx, goals.cost, reached.cost), level: whole ? 'bad' : 'warn' });
  }
  const post = design.nodes.find((n) => n.kind === 'server');
  const letters = (reached?.off ?? 0) + (reached?.dropped ?? 0) + (reached?.burned ?? 0);
  if (users?.cfg.stubborn === true && post && post.cfg.calm !== true && missed.some((g) => g === 'success' || g === 'p95')) {
    found.push({
      level: 'bad', key: 'storm', share: 1, nodeId: post.id, short: 'Everybody comes back', title: 'All phones come back at the same moment', goals: (['success', 'p95'] as const).filter((g) => missed.includes(g)),
      why: `When the line is broken, every phone tries again each second. When the line works again, all of them are there at once: up to ${fmt(Math.max(0, ...ctx.recent.map((s) => s.attemptRps)))} requests a second. So ${post.name} breaks again, and the phones try again.`,
      tries: ['More servers only help a little. The phones should not all come at the same moment. Your program also runs on the phones, so look at its settings.'],
    });
  }
  if (users && Number(users.cfg.rumours) > 0 && post && missed.some((g) => g === 'success' || g === 'p95')) {
    const to = FORWARDS[String(post.cfg.forward)];
    if (to * BELIEVES > 1) {
      found.push({
        level: 'bad', key: 'rumour', share: 1, nodeId: post.id, short: 'Rumours', title: 'A rumour goes around, and it does not stop', goals: (['success', 'p95'] as const).filter((g) => missed.includes(g)),
        why: `About one person in seven sends it on, to ${to} chats. So one rumour becomes three, then nine, then twenty-seven. After some seconds, nearly all messages are the same rumour, and there is no room for the others.`,
        tries: ['More servers only bring the rumour to more people. When each message makes less than one new message, it stops by itself.'],
      });
    }
  }
  if (missed.includes('mixed') && reached) {
    found.push({
      level: 'bad', key: 'mixed', nodeId: post?.id, title: `${fmt(reached.mixed ?? 0)} messages came in the wrong order`, goals: ['mixed'],
      why: 'Each message goes to another server, and one of them is a little faster. So the second message overtakes the first one.',
      tries: [`Only messages of the same chat must wait for each other. Look at the settings of ${post?.name ?? 'the server'}.`],
    });
  }
  if (missed.includes('wrong') && reached) found.push(wrongFinding(ctx, reached.wrong));
  if (missed.includes('lost') && reached && letters > 0) {
    const room = design.nodes.find((n) => n.kind === 'inbox');
    const [off, dropped, burned] = [reached.off ?? 0, reached.dropped ?? 0, reached.burned ?? 0];
    if (off) found.push({ level: 'bad', key: 'lost', nodeId: post?.id, title: `${fmt(off)} messages never arrived`, goals: ['lost'], why: `The other phone was off. ${post?.name ?? 'The server'} had nowhere to keep the message, so it threw it away.`, tries: [room ? `Connect ${post?.name ?? 'the server'} to ${room.name}.` : 'The message must wait somewhere, until the other phone is back.'] });
    if (dropped) found.push({ level: 'bad', key: 'dropped', nodeId: post?.id, title: `${fmt(dropped)} messages disappeared on the way`, goals: ['lost'], why: `The line to the phone was broken, but ${post?.name ?? 'the server'} did not notice it. It sent the message, and thought that everything was fine.`, tries: [`How can ${post?.name ?? 'the server'} know that a message has arrived? Look at its settings.`] });
    if (burned) found.push({ level: 'bad', key: 'burned', nodeId: room?.id, title: `${fmt(burned)} waiting messages are gone for good`, goals: ['lost'], why: `One machine of ${room?.name ?? 'the waiting room'} stopped. Each message was only on one machine, so nobody else had it.`, tries: ['More machines do not help, because each message is still on only one of them. Look at the settings of this part.'] });
  } else if (missed.includes('lost') && reached && needs?.memory && !design.edges.some((e) => named(design, e.to)?.kind === 'db')) {
    const server = design.nodes.find((n) => n.kind === 'server');
    found.push({ level: 'bad', key: 'lost', nodeId: server?.id, title: `${fmt(reached.lost)} orders are gone for good`, goals: ['lost'], why: 'They were only in the memory of the server. When a machine stops, its memory is empty.', tries: ['Write each order down somewhere else. Add a database, and connect the server to it.'] });
  } else if (missed.includes('lost') && reached) {
    const db = design.nodes.find((n) => n.kind === 'db');
    const safe = design.nodes.find((n) => n.kind === 'backup' && design.edges.some((e) => e.from === n.id));
    const taken = design.nodes.some((n) => n.kind === 'attacker' && n.cfg.attack === 'ransom');
    found.push({
      level: 'bad', key: 'lost', nodeId: (safe ?? db)?.id, title: `${fmt(reached.lost)} orders are gone for good`, goals: ['lost'],
      why: safe && taken && !safe.cfg.locked ? `The criminals also locked the copies in ${safe.name}. So you have no good copy.` : safe ? `${safe.name} makes a copy every ${Number(safe.cfg.every)} seconds. Everything that was saved after the last one is lost.` : `${taken ? 'Criminals locked them' : 'Somebody deleted them'}, and there is no older copy.`,
      tries: [safe && taken && !safe.cfg.locked ? `Turn on "Locked copies" on ${safe.name}.` : safe && taken && db?.cfg.private !== true ? `They came back again and again. Turn on "Private subnet" on ${db?.name}.` : safe ? 'Make copies more often.' : `Add a backup, and connect it to ${db?.name ?? 'the database'}.`],
    });
  }
  const maker = design.nodes.find((n) => n.kind === 'server');
  if (missed.includes('double') && reached) {
    found.push({
      level: 'bad', key: 'double', nodeId: maker?.id, title: `${fmt(reached.double ?? 0)} drivers got two rides at once`, goals: ['double'],
      why: 'Two people press the button at the same moment. For both of them, the same driver looks free. Both rides are saved, but there is only one seat.',
      tries: [`Before it saves a ride, ${maker?.name ?? 'the server'} should make sure that nobody else can take this driver. Look at its settings.`],
    });
  }
  if (missed.includes('twice') && reached) {
    found.push({
      level: 'bad', key: 'twice', nodeId: maker?.id, title: `${fmt(reached.twice ?? 0)} rides were paid twice`, goals: ['twice'],
      why: 'The bank took the money, but its answer got lost on the way. So the phone asked again, and the bank took the money again. It did not know that this was the same ride.',
      tries: [`The bank must see that it is the same payment. Look at the settings of ${maker?.name ?? 'the server'}.`],
    });
  }
  if (missed.includes('unheard') && reached) {
    // Only the parts behind the main visitors. A list of other work, such as films to prepare, has nothing to do with the teams.
    const heard = new Set(design.nodes.filter((n) => n.kind === 'users').slice(0, 1).map((n) => n.id));
    for (let size = 0; size !== heard.size;) {
      size = heard.size;
      for (const e of design.edges) if (heard.has(e.from)) heard.add(e.to);
    }
    const queue = design.nodes.find((n) => n.kind === 'queue' && heard.has(n.id));
    const stream = design.nodes.find((n) => n.kind === 'stream');
    const called = design.nodes.filter((n) => n.kind === 'worker' && design.edges.some((e) => e.to === n.id && named(design, e.from)?.kind === 'server' && heard.has(e.from)));
    const deaf = design.nodes.filter((n) => n.kind === 'worker' && (heard.has(n.id) || !design.edges.some((e) => e.to === n.id)) && !design.edges.some((e) => e.to === n.id && named(design, e.from)?.kind === 'stream'));
    found.push({
      level: 'bad', key: 'unheard', nodeId: (queue ?? stream)?.id, title: 'Teams miss orders', goals: ['unheard'],
      why: `${Math.round(reached.unheard * 100)}% of the messages never reached the team that needed them. ${queue ? `${queue.name} is a queue, and a queue gives each order to only one team.` : stream && deaf.length ? `${listed(deaf.map((n) => n.name))} ${deaf.length > 1 ? 'are' : 'is'} not connected to ${stream.name}.` : called.length ? 'The server tells them one by one. When one of them stops, the message is lost.' : 'Nobody tells them about new orders.'}`,
      tries: [stream ? `Connect every team to ${stream.name}.` : 'Use an event stream. Every reader gets every message.', ...(queue ? [`Remove ${queue.name}.`] : [])],
    });
  }
  if (missed.includes('jobsLeft')) because('jobsLeft', (f) => ['queue', 'worker', 'stream'].includes(named(design, f.nodeId)?.kind ?? ''));
  if (missed.includes('stolen')) because('stolen', (f) => ['attacker', 'chain'].includes(named(design, f.nodeId)?.kind ?? ''));

  const rank = { bad: 0, warn: 1, info: 2, good: 3 };
  const structural = (f: Finding) => (STRUCTURE.some((c) => f.key?.startsWith(`${c}:`)) ? 0 : 1);
  // Theft is worse than a slow page. A slow database makes the servers in front of it look full.
  const depth = (f: Finding) => ({ attacker: 0, db: 1, external: 1 })[named(design, f.nodeId)?.kind as string] ?? 2;
  // When enough people got an answer, a few refused ones are not the first thing to repair.
  const minor = (f: Finding) => (whole && missed.length > 0 && !missed.includes('success') && !f.goals?.some((g) => missed.includes(g)) ? 1 : 0);
  found.sort((a, b) => rank[a.level] - rank[b.level] || minor(a) - minor(b) || (b.goals ? 1 : 0) - (a.goals ? 1 : 0) || structural(a) - structural(b) || (b.share ?? 0) - (a.share ?? 0) || depth(a) - depth(b));
  if (found.length === 0 && total > 0) {
    const busiest = design.nodes
      .filter((n) => ['server', 'db', 'worker', 'gpu'].includes(n.kind) && last.nodes[n.id])
      .map((n) => ({ n, u: ctx.avg((s) => s.nodes[n.id]?.utilization ?? 0) }))
      .sort((a, b) => b.u - a.u)[0];
    found.push({
      level: 'good', nodeId: busiest?.n.id, title: 'Everything is healthy',
      why: busiest ? `Every request gets a quick answer. ${busiest.n.name} works hardest and is ${Math.round(busiest.u * 100)}% busy.` : 'Every request gets a quick answer.',
      tries: [],
    });
  }
  // Several attackers can cause the same finding, and one that succeeds matters more than one that is stopped.
  const calm = 'The attack is under control';
  const robbed = found.some((f) => f.level === 'bad' && named(design, f.nodeId)?.kind === 'attacker');
  const same = (a: Finding, b: Finding) => a.title === b.title || (a.key !== undefined && a.key === b.key);
  return found.filter((f, i) => found.findIndex((x) => same(x, f)) === i && !(robbed && f.title === calm));
}

/** Where a leaked key still works, and why. */
function keyFindings(n: DesignNode, design: Design, leaks: number, rps: number, period: string): Finding[] {
  if (leaks === 0 && rps === 0) return [];
  const store = design.nodes.find((x) => x.kind === 'vault');
  const forgotten = design.nodes.filter((x) => ['server', 'worker', 'function'].includes(x.kind) && !design.edges.some((e) => e.to === x.id && named(design, e.from)?.kind === 'vault'));
  const eye = design.nodes.find((x) => x.kind === 'detect' && design.edges.some((e) => e.from === x.id && named(design, e.to)?.kind === 'db'));
  if (eye && leaks < Number(n.cfg.rps) * (Number(eye.cfg.after) + 2)) return [{ level: 'info', nodeId: n.id, title: 'The attack is under control', why: `The leaked key worked ${fmt(leaks)} times. Then ${eye.name} saw it, and locked the thief out.`, tries: ['The key itself still works. Change it, so that the next thief cannot use it.'] }];
  const base = { level: 'bad' as const, nodeId: n.id, title: 'Your secret key is being used' };
  const often = `It opened your data ${fmt(leaks)} times ${period}`;
  if (!store) return [{ ...base, why: `${often}. The key is in your code, and it never changes. So a thief can use it forever.`, tries: ['Keep the key out of your code, in a place that changes it.'] }];
  if (forgotten.length) return [{ ...base, why: `${often}. ${store.name} makes new keys, but ${listed(forgotten.map((x) => x.name))} still ${forgotten.length > 1 ? 'use' : 'uses'} the old one, so it could not be switched off.`, tries: [`Connect ${store.name} to ${listed(forgotten.map((x) => x.name))}.`] }];
  if (leaks > Number(n.cfg.rps) * 5) return [{ ...base, why: `${often}, until ${store.name} changed the key. It does that every ${Number(store.cfg.every)} seconds.`, tries: ['Change the key more often.'] }];
  return [{ level: 'info', nodeId: n.id, title: 'The attack is under control', why: leaks ? `The leaked key worked ${fmt(leaks)} times. Then ${store.name} changed it, and the old one opens nothing.` : 'The leaked key is an old one, and opens nothing.', tries: ['Try another kind of attack.'] }];
}

/** Somebody who signs in as one of your own people. */
function drainFindings(n: DesignNode, design: Design, leaks: number, rps: number, period: string): Finding[] {
  if (leaks === 0 && rps === 0) return [];
  const vault = design.nodes.find((x) => x.kind === 'chain');
  if (!vault) return [];
  const alone = !design.edges.some((e) => e.to === vault.id && named(design, e.from)?.kind === 'multisig');
  const unread = vault.cfg.audited !== true;
  if (!alone && !unread) return [{ level: 'info', nodeId: n.id, title: 'The attack is under control', why: 'One stolen key opens nothing, and the program has no hole that anybody found.', tries: ['Try another kind of attack.'] }];
  return [{
    level: 'bad', nodeId: vault.id, title: 'Somebody is emptying your vault',
    why: `He took something ${fmt(leaks)} times ${period}. ${[alone ? 'One key opens the vault, and he stole that key.' : '', unread ? 'Your program has a mistake, and he read it, because everybody can read it.' : ''].filter(Boolean).join(' ')} Nobody can turn back what is written on a blockchain.`,
    tries: [...(alone ? ['Add a shared key, and connect it to the blockchain.'] : []), ...(unread ? ['Turn on "Checked by strangers" on the blockchain.'] : [])],
  }];
}
function insiderFindings(n: DesignNode, design: Design, leaks: number, rps: number, period: string): Finding[] {
  if (leaks === 0 && rps === 0) return [];
  const within = reachedFrom(design, [n.id]);
  const servers = design.nodes.filter((x) => x.kind === 'server' && within.has(x.id));
  const open = [...servers.filter((x) => !x.cfg.twoStep), ...design.nodes.filter((x) => x.kind === 'function' && within.has(x.id))].some((x) => !design.edges.some((e) => e.to === x.id && ['login', 'vpn'].includes(named(design, e.from)?.kind ?? '')));
  const wide = servers.some((x) => !x.cfg.leastAccess);
  if (!open && !wide) return [{ level: 'info', nodeId: n.id, title: 'The attack is under control', why: leaks ? `The thief saw ${fmt(leaks)} page${leaks === 1 ? '' : 's'} ${period}. A few always get in, but one account no longer opens much.` : 'Almost every try ends at the second step.', tries: ['Try another kind of attack.'] }];
  return [{
    level: 'bad', nodeId: n.id, title: 'A thief works as one of your staff',
    why: `The password is real, so ${open ? 'the door opens' : 'sometimes a tired staff member presses yes on the phone, and then he gets in'}. ${wide ? 'Every account may open every order, so one password was enough' : 'One account shows him only a little, but he can try again and again'}: ${fmt(leaks)} pages ${period}.${design.nodes.some((x) => x.kind === 'waf') ? ' For the firewall he looks like an employee.' : ''}`,
    tries: [...(open ? ['Turn on "Two-step sign-in", or connect a sign-in service.'] : []), ...(wide ? ['Turn on "Staff see only their own work".'] : [])],
  }];
}

/** Names every road on which visitors still talk without HTTPS. One safe door does not help the people who use another one. */
function listening(n: DesignNode, design: Design): Finding {
  const find = (id: string) => design.nodes.find((x) => x.id === id);
  const certified = (id: string) => design.edges.some((e) => e.to === id && find(e.from)?.kind === 'certs');
  const roads = design.edges.map((e) => ({ from: find(e.from), to: find(e.to) }))
    .filter((r) => r.from && r.to && ['users', 'dns'].includes(r.from.kind) && r.to.cfg.https !== undefined);
  const open = roads.filter((r) => r.to!.cfg.https === false && !certified(r.to!.id));
  const safe = roads.find((r) => !open.includes(r));
  const road = open[0];
  if (!road || !safe) return { level: 'bad', nodeId: n.id, title: 'Somebody is listening', why: 'Visitors send their passwords without HTTPS. Everyone on the same Wi-Fi can read them.', tries: ['Turn on HTTPS on the first part that visitors reach, or connect a certificate manager to it.'] };
  return {
    level: 'bad', nodeId: n.id, title: 'One line is still not safe',
    why: `${safe.to!.name} uses HTTPS. But there is another line, from ${road.from!.name} to ${road.to!.name}, and ${road.to!.name} has no HTTPS. Visitors who use that line still send passwords that everybody can read.`,
    tries: [`Remove the line from ${road.from!.name} to ${road.to!.name}, if everybody can go through ${safe.to!.name}.`, `Or turn on HTTPS on ${road.to!.name} too.`],
  };
}

function nodeFindings(n: DesignNode, ctx: Context): Finding[] {
  const { design, last, avg, recent, whole } = ctx;
  const period = whole ? 'during the test' : 'in the last ten seconds';
  const out: Finding[] = [];
  const now = last.nodes[n.id];
  const of = (pick: (s: NonNullable<Snapshot['nodes'][string]>) => number) => avg((s) => (s.nodes[n.id] ? pick(s.nodes[n.id]) : 0));
  const used = of((s) => s.utilization);
  const has = (kind: Kind) => design.nodes.some((x) => x.kind === kind);
  const uses = design.edges.filter((e) => e.from === n.id).map((e) => design.nodes.find((x) => x.id === e.to)!);

  if (now.up === 0 && n.kind !== 'users') {
    // The mistake in the page has a tip of its own.
    if (recent.some((s) => s.failures.some((f) => f.cause === 'bad-page' && f.at === n.id))) return out;
    if (avg((s) => s.failedRps) < Math.max(1, avg((s) => s.offeredRps) * 0.01)) {
      out.push({ level: 'warn', nodeId: n.id, title: `${n.name} is down, but nobody notices`, why: 'The other parts do its work.', tries: ['Check that what is left can handle the busiest hour.'] });
      return out;
    }
    if (of((s) => s.rps) < 1) {
      out.push({ level: 'warn', key: `switched-off:${n.id}`, nodeId: n.id, title: `${n.name} stopped working`, why: 'It is switched off. No requests reach it at the moment.', tries: ['Solve what goes wrong before it first.'] });
      return out;
    }
    // A machine that crashed was overloaded. One that was switched off has another story.
    out.push(now.crashed ? overloaded(n, ctx) : { level: 'bad', key: `switched-off:${n.id}`, nodeId: n.id, title: `${n.name} stopped working`, why: 'It is switched off. Every request that needs it fails.', tries: [n.kind === 'server' ? 'Run more than one copy behind a load balancer.' : n.kind === 'db' ? 'Add a read replica that can take over.' : 'Plan for what should happen without it.'] });
    return out;
  }
  if (n.kind === 'attacker') {
    const sum = (pick: (s: Snapshot['security']) => number) => recent.reduce((a, s) => a + pick(s.security), 0);
    const attack = n.cfg.attack;
    if (attack === 'key') return keyFindings(n, design, sum((s) => s.leaks), now.rps, period);
    if (attack === 'drain') return drainFindings(n, design, sum((s) => s.leaks), now.rps, period);
    if (uses.length === 0 || attack === 'ransom') return out;
    if (attack === 'insider') return insiderFindings(n, design, sum((s) => s.leaks), now.rps, period);
    const guarded = has('waf');
    if (sum((s) => s.leaks) > 0) {
      if (attack === 'ghost') {
        out.push({ level: 'bad', key: 'ghosts', nodeId: n.id, title: `You paid for ${fmt(sum((s) => s.leaks))} rides that never happened`, why: `They use real phones and real accounts, but the motorbikes never move. Nobody looks at what they do ${period}.`, tries: [has('detect') ? 'Notice them faster. Look at "Acts after".' : 'Watch what people do. Something should notice when a driver does 90 rides without moving.'] });
        return out;
      }
      if (attack === 'peek') {
        out.push({ level: 'bad', key: 'peek', nodeId: n.id, title: `A stranger read ${fmt(sum((s) => s.leaks))} messages`, why: 'This person has a real key of your building. And in your building, every message is open, like a postcard.', tries: ['You can lock more doors. But it is better when there is nothing to read behind them, for nobody, not even for you.'] });
        return out;
      }
      if (attack === 'spam') {
        out.push({ level: 'bad', key: 'spam', nodeId: n.id, title: `${fmt(sum((s) => s.leaks))} people got a message from a criminal`, why: `You cannot read the messages, so you cannot see the lie in them. And nobody looks at how these phones behave ${period}.`, tries: [has('detect') ? 'Notice them faster. Look at "Acts after".' : 'Do not look at the words. Look at the behaviour: who writes to 500 strangers in one hour?'] });
        return out;
      }
      if (attack === 'trick') {
        out.push({ level: 'bad', nodeId: n.id, title: 'The assistant gives away secrets', why: `${sum((s) => s.leaks) === 1 ? 'Once' : `${fmt(sum((s) => s.leaks))} times`} ${period}, somebody tricked the model, and it gave away data of your customers.`, tries: [has('guard') ? 'Check that every road to a model goes through the AI guard.' : 'Put an AI guard between the server and the model.', 'A limit per visitor makes trying more expensive.'] });
        return out;
      }
      out.push({ level: 'bad', nodeId: n.id, title: 'Your data is being stolen', why: `The attacker read from your database ${fmt(sum((s) => s.leaks))} times ${period}.`, tries: ['Turn on "Safe database queries" on every server.', 'Keep the database in a private subnet.', ...(guarded ? ['A firewall alone always lets some through.'] : ['Add a firewall as a second layer.']), ...(has('detect') ? [] : ['Threat detection can lock the thief out after a while.'])] });
    }
    if (attack === 'password' && sum((s) => s.accounts) > 0) {
      out.push({ level: 'bad', nodeId: n.id, title: 'Accounts are being taken over', why: 'The attacker tries common passwords until one is right.', tries: ['Turn on "Two-step sign-in", or connect a sign-in service.', 'Add a gateway with a limit per visitor, or a robot check.'] });
    }
    if (attack === 'listen') {
      const stolen = sum((s) => s.accounts) > 0;
      out.push(stolen ? listening(n, design)
        : { level: 'info', nodeId: n.id, title: 'The attack is under control', why: 'The listener only hears encrypted noise.', tries: ['Try another kind of attack.'] });
      return out;
    }
    const through = sum((s) => s.attacks - s.stopped);
    if (attack === 'flood' && through > sum((s) => s.attacks) * 0.3 && through > 0) {
      out.push({ level: avg((s) => s.failedRps) > avg((s) => s.offeredRps) * 0.02 ? 'bad' : 'warn', nodeId: n.id, title: 'A flood is using up your system', why: `About ${fmt(through / recent.length)} attack requests a second get through and take slots from real users.`, tries: [guarded ? 'Make the firewall stricter, or add DDoS protection.' : 'Add DDoS protection or a firewall in front.', 'A limit per visitor helps when few addresses send a lot.'] });
    }
    if (out.length === 0 && now.rps > 0) {
      out.push({ level: 'info', nodeId: n.id, title: 'The attack is under control', why: `${Math.round((sum((s) => s.stopped) / Math.max(1, sum((s) => s.attacks))) * 100)}% of it is stopped, and nothing was stolen ${period}.`, tries: ['Try another kind of attack.'] });
    }
    return out;
  }
  if (n.kind === 'dns' && n.cfg.routing !== 'simple' && Number(n.cfg.ttl) > 30 && uses.length > 1 && uses.some((u) => u && last.nodes[u.id]?.up === 0)) {
    out.push({ level: 'bad', nodeId: n.id, title: 'Visitors still use the old address', why: `One place is down, but visitors remember its address for ${Number(n.cfg.ttl)} seconds.`, tries: ['Let visitors remember the address for a shorter time, such as 5 seconds.'] });
  }
  const down = now.total - now.up;
  if (down > 0 && (n.kind === 'server' || n.kind === 'db' || n.kind === 'worker' || n.kind === 'gpu')) {
    out.push({ level: 'warn', nodeId: n.id, title: `${n.name}: ${now.up} of ${now.total} running`, why: 'The rest are starting, stopping or down. The running ones carry their share too.', tries: ['Check that the remaining copies can handle all the traffic.'] });
  }
  if (n.kind === 'gpu' && used > 0.92 && now.waiting > 5) out.push(overloaded(n, ctx));
  if (n.kind === 'server' && used > 0.92 && now.waiting > 5) {
    out.push(overloaded(n, ctx));
  } else if (n.kind === 'server' && used > 0.8) {
    out.push({ level: 'warn', nodeId: n.id, title: `${n.name} is close to full`, why: `It is ${Math.round(used * 100)}% busy. Waiting time rises steeply above about 80%.`, tries: ['Add a copy before traffic grows.'] });
  }
  // Servers that crash give the database a short rest, so look at its busiest seconds, not the average.
  const peaks = recent.slice(-10).map((s) => s.nodes[n.id]).filter(Boolean).sort((a, b) => b.utilization - a.utilization).slice(0, 3);
  const dbUsed = Math.max(used, peaks.reduce((a, s) => a + s.utilization, 0) / Math.max(1, peaks.length));
  const dbWaiting = Math.max(0, ...peaks.map((s) => s.waiting));
  if (n.kind === 'db' && dbUsed > 0.8) {
    const full = dbUsed > 0.92 && dbWaiting > 5;
    const story = overloaded(n, ctx);
    out.push(full ? story : { ...story, level: 'warn', key: undefined, title: `${n.name} is close to full`, why: `Its connections are ${Math.round(dbUsed * 100)}% busy.` });
  }
  if (n.kind === 'cache' && now.hitRatio !== null && now.rps > 20 && of((s) => s.hitRatio ?? 0) < 0.4) {
    out.push({ level: 'warn', nodeId: n.id, title: `${n.name} rarely has the answer`, why: `Only ${Math.round((now.hitRatio ?? 0) * 100)}% of lookups find something. It may still be filling up, or be too small.`, tries: ['Give it more room.', 'Keep items for longer.'] });
  }
  if ((n.kind === 'queue' || n.kind === 'stream') && now.waiting > 50 && now.oldestJobMs > 3000) {
    out.push({ level: now.oldestJobMs > 15000 ? 'bad' : 'warn', nodeId: n.id, title: `${n.name} is falling behind`, why: `${fmt(now.waiting)} jobs are waiting, the oldest for ${ms(now.oldestJobMs)}. Users do not see it yet.`, tries: ['Add worker copies, or let each do more jobs at once.', 'Check whether the workers wait for something slow.'] });
  }
  if ((n.kind === 'queue' || n.kind === 'worker') && now.deadJobs > 0) {
    out.push({ level: 'warn', nodeId: n.id, title: `${fmt(now.deadJobs)} jobs gave up`, why: 'They failed too many times and were set aside. Someone has to look at them.', tries: ['Allow more tries per job.', 'Find out why the service behind the worker fails.'] });
  }
  if (n.kind === 'gateway' && of((s) => s.failed) > of((s) => s.rps) * 0.02 && avg((s) => s.reasons.limited ?? 0) > 0) {
    out.push({ level: 'warn', nodeId: n.id, title: `${n.name} is refusing traffic`, why: `About ${fmt(avg((s) => s.reasons.limited ?? 0))} requests a second are above its limit. This protects what is behind it.`, tries: ['Raise the limit if the parts behind it have room.'] });
  }
  if (n.kind === 'external' && of((s) => s.failed) > of((s) => s.rps) * 0.1 && now.rps > 0) {
    out.push({ level: 'warn', nodeId: n.id, title: `${n.name} is failing often`, why: 'You cannot fix it, only limit the damage.', tries: [has('queue') ? 'Let the queue try failed jobs again.' : 'Move the calls to a queue, which can try again.', 'Turn on the circuit breaker.'] });
  }
  if (n.kind === 'db' && of((s) => s.staleReads) > 1) {
    out.push({ level: 'info', nodeId: n.id, title: 'Some users see old data', why: `About ${fmt(of((s) => s.staleReads))} reads a second reach a replica before the latest change does.`, tries: ['Accept it where a short delay is fine.', 'Lower the replica delay.'] });
  }
  return out;
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const ms = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)} s` : `${Math.round(n)} ms`);

