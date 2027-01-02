import { makeNode, TOOLS, whyNotConnect } from '../engine/catalog';
import type { Config, Design, DesignNode, Kind } from '../engine/types';
import { COLUMN, nearestSquare, tidy } from './layout';

/** The main customers. Every other group of users belongs to one story, and only sends a little traffic afterwards. */
export const MAIN_USERS = 'users';
export const QUIET: Record<string, Config> = {
  clerks: { rps: 5, readPct: 98, staticPct: 0, pattern: 'steady', timeout: 10000, retries: 0, askPct: 0, watchers: 0, work: 6, quiet: true },
  studios: { rps: 20, readPct: 0, staticPct: 0, pattern: 'steady', timeout: 3000, retries: 0, askPct: 0, watchers: 0, quiet: true },
  bikes: { rps: 100, placePct: 100, readPct: 0, staticPct: 0, pattern: 'steady', timeout: 3000, retries: 0, askPct: 0, watchers: 0, work: 0.05, quiet: true },
  farms: { rps: 20, readPct: 5, staticPct: 0, pattern: 'steady', timeout: 3000, retries: 0, askPct: 0, watchers: 0, quiet: true },
};

/** Changes a design the way a person would, but in words. Anything that is not there is skipped. */
export class Company {
  constructor(public design: Design) {}
  get(id: string): DesignNode | undefined {
    return this.design.nodes.find((n) => n.id === id);
  }
  add(kind: Kind, id: string, name?: string, cfg: Config = {}): this {
    if (!this.get(id)) this.design.nodes.push(makeNode(kind, id, 0, 0, cfg, name));
    return this;
  }
  /** link('app>db', 'app>cache') */
  link(...roads: string[]): this {
    for (const r of roads) {
      const [from, to] = r.split('>');
      if (this.get(from) && this.get(to) && !whyNotConnect(this.design, from, to)) this.design.edges.push({ id: `${from}-${to}`, from, to });
    }
    return this;
  }
  cut(...roads: string[]): this {
    this.design.edges = this.design.edges.filter((e) => !roads.includes(`${e.from}>${e.to}`));
    return this;
  }
  /** Puts a part on every road that leads to another one. */
  before(target: string, id: string): this {
    for (const e of this.design.edges.filter((x) => x.to === target && x.from !== id && !TOOLS.includes(this.get(x.from)!.kind) && this.get(x.from)!.kind !== 'attacker')) {
      this.cut(`${e.from}>${e.to}`).link(`${e.from}>${id}`);
    }
    return this.link(`${id}>${target}`);
  }
  set(id: string, cfg: Config): this {
    Object.assign(this.get(id)?.cfg ?? {}, cfg);
    return this;
  }
  all(kind: Kind, cfg: Config): this {
    for (const n of this.design.nodes) if (n.kind === kind) Object.assign(n.cfg, cfg);
    return this;
  }
  /** HTTPS on or off, on every part that could be a front door. */
  secure(https: boolean): this {
    for (const kind of ['cdn', 'waf', 'shield', 'captcha', 'gateway', 'lb', 'server', 'function'] as Kind[]) this.all(kind, { https });
    return this;
  }
  drop(...ids: string[]): this {
    this.design = { nodes: this.design.nodes.filter((n) => !ids.includes(n.id)), edges: this.design.edges.filter((e) => !ids.includes(e.from) && !ids.includes(e.to)) };
    return this;
  }
  /** Gives a part the id by which the story knows it. */
  call(node: DesignNode | undefined, id: string): this {
    if (!node || node.id === id || this.get(id)) return this;
    for (const e of this.design.edges) {
      if (e.from === node.id) e.from = id;
      if (e.to === node.id) e.to = id;
      e.id = `${e.from}-${e.to}`;
    }
    node.id = id;
    return this;
  }
}

/**
 * Finds out which part of somebody's own design does which job, so that the next chapter can talk about it.
 * Returns null when a part is missing that the story cannot do without.
 */
export function recognise(design: Design, needed: string[]): Design | null {
  const c = new Company(structuredClone(design));
  const { nodes } = c.design;
  const goes = (from: string | undefined, to: string | undefined) => c.design.edges.some((e) => e.from === from && e.to === to);
  const free = (kind: Kind, test: (n: DesignNode) => boolean = () => true) => nodes.find((n) => n.kind === kind && !KNOWN.has(n.id) && test(n));
  const leadsTo = (n: DesignNode, ...kinds: Kind[]) => nodes.some((x) => kinds.includes(x.kind) && goes(n.id, x.id));
  c.call(free('server', (n) => n.cfg.runs === 'products'), 'goods');
  c.call(free('server', (n) => n.cfg.runs === 'reports'), 'reports');
  c.call(free('server', (n) => leadsTo(n, 'model', 'guard', 'gpu')), 'chat');
  c.call(free('server', (n) => leadsTo(n, 'db')) ?? free('server'), 'app');
  c.call(free('server', (n) => leadsTo(n, 'db')), 'app2');
  c.call(free('db', (n) => goes('app', n.id)) ?? free('db'), 'db');
  for (const id of ['db2', 'db3', 'db4']) c.call(free('db'), id);
  c.call(free('lb', (n) => goes(n.id, 'app')) ?? free('lb'), 'lb');
  c.call(free('lb'), 'lb2');
  c.call(free('cache', (n) => goes('chat', n.id)), 'memory');
  const sendsCards = (id: string) => c.design.edges.some((e) => e.from === id && nodes.find((x) => x.id === e.to)?.kind === 'rpc');
  c.call(free('worker', (n) => sendsCards(n.id)), 'mint');
  c.call(free('queue', (n) => goes(n.id, 'mint')), 'cards');
  c.call(free('worker'), 'pay');
  const single: [Kind, string][] = [['dns', 'name'], ['storage', 'host'], ['cdn', 'cdn'], ['cache', 'cache'], ['gateway', 'gate'], ['queue', 'orders'], ['function', 'fn'], ['monitor', 'eye'], ['release', 'pipe'], ['backup', 'safe'], ['waf', 'wall'], ['shield', 'shield'], ['captcha', 'captcha'], ['login', 'login'], ['vpn', 'vpn'], ['certs', 'certs'], ['detect', 'detect'], ['chain', 'chain'], ['rpc', 'node'], ['indexer', 'index'], ['wallet', 'wallet'], ['multisig', 'multisig'], ['vault', 'keys'], ['stream', 'news'], ['live', 'live'], ['nat', 'nat'], ['model', 'model'], ['vector', 'facts'], ['guard', 'guard'], ['gpu', 'gpu'], ['box', 'box'], ['monkey', 'monkey'], ['feed', 'feed'], ['graph', 'graph'], ['geo', 'geo'], ['inbox', 'room']];
  for (const [kind, id] of single) c.call(free(kind), id);
  return needed.every((id) => c.get(id)) ? c.design : null;
}
const KNOWN = new Set(['app', 'app2', 'chat', 'reports', 'goods', 'sensors', 'db', 'db2', 'db3', 'db4', 'lb', 'lb2', 'memory', 'cache', 'pay', 'kitchen', 'drivers', 'books', 'host', 'cdn', 'gate', 'shield', 'captcha', 'login', 'vpn', 'certs', 'detect', 'chain', 'node', 'index', 'wallet', 'multisig', 'cards', 'mint', 'orders', 'fn', 'eye', 'pipe', 'safe', 'wall', 'keys', 'news', 'live', 'nat', 'model', 'facts', 'guard', 'gpu', 'name', 'box', 'monkey', 'stars', 'intake', 'cutter', 'charts', 'picture', 'taste', 'feed', 'graph', 'geo', 'bank', 'prices', 'receipts', 'safety', 'room', 'bell', 'post', 'photos']);

/** What is still there the next morning: everything you built, without the attackers. */
export function overnight(design: Design): Company {
  const d = structuredClone(design);
  return new Company(d).drop(...d.nodes.filter((n) => n.kind === 'attacker').map((n) => n.id));
}

/** Every part at its place in the line. */
export const inOrder = (c: Company): Design => tidy(c.design);

/** Nothing that somebody built gets smaller overnight. It may get bigger, when more people come. */
export function keepSizes(before: Design, after: Design): Design {
  for (const n of after.nodes) {
    const was = before.nodes.find((x) => x.id === n.id)?.cfg;
    if (!was || n.kind === 'attacker' || n.kind === 'users') continue;
    for (const key of ['copies', 'slots', 'replicas', 'size', 'limit', 'burst', 'autoscale', 'maxCopies']) {
      const [a, b] = [was[key], n.cfg[key]];
      if (typeof a === 'string' || a === undefined) continue;
      if (Number(a) > Number(b)) n.cfg[key] = a;
    }
  }
  return after;
}

/** Everything stays where it stood. Only new parts look for a free square, next to the part they work with. */
export function settle(before: Design, after: Design): Design {
  const old = new Set(before.nodes.map((n) => n.id));
  const placed = after.nodes.filter((n) => old.has(n.id));
  for (const n of after.nodes) {
    if (placed.includes(n)) continue;
    const to = placed.find((x) => after.edges.some((e) => e.from === n.id && e.to === x.id));
    const from = placed.find((x) => after.edges.some((e) => e.to === n.id && e.from === x.id));
    const people = placed.find((x) => x.id === MAIN_USERS);
    const near = to ? { x: to.x - COLUMN, y: to.y } : from ? { x: from.x + COLUMN, y: from.y } : { x: people?.x ?? 0, y: (people?.y ?? 0) + 200 };
    Object.assign(n, nearestSquare(near, placed));
    placed.push(n);
  }
  return after;
}
