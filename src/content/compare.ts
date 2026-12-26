import { CATALOG } from '../engine/catalog';
import type { ConfigValue, Design, DesignNode, Kind } from '../engine/types';
import best from './best-designs.json';
import { isFree, type Challenge } from './challenges';

interface Kept { set: Record<string, Record<string, ConfigValue>>; without: string[]; cost: number; p95: number; success: number }
export interface Rival { id: 'cheap' | 'fast'; name: string; design: Design; cost: number; p95: number; success: number }

/** The solution that the story goes on with. */
export function solutionOf(c: Challenge): Design {
  return c.solution();
}

function rebuild(c: Challenge, kept: Kept): Design {
  const { nodes, edges } = solutionOf(c);
  const gone = new Set(kept.without);
  return {
    nodes: nodes.filter((n) => !gone.has(n.id)).map((n) => ({ ...n, cfg: { ...n.cfg, ...kept.set[n.id] } })),
    edges: edges.filter((e) => !gone.has(e.from) && !gone.has(e.to)),
  };
}

/** The cheapest and the fastest design we know. scripts/find-designs.ts found them, and the tests play them again. */
export function rivalsOf(c: Challenge): Rival[] {
  const kept = (best as unknown as Record<string, { cheap: Kept; fast: Kept } | undefined>)[c.id];
  if (!kept) return [];
  const make = (id: Rival['id'], name: string, k: Kept): Rival => ({ id, name, design: rebuild(c, k), cost: k.cost, p95: k.p95, success: k.success });
  const cheap = make('cheap', 'Cheapest we know', kept.cheap);
  // A design that is hardly faster has nothing new to teach.
  if (kept.fast.p95 > kept.cheap.p95 * 0.95) return [cheap];
  return [cheap, make('fast', 'Fastest we know', kept.fast)];
}

const show = (kind: Kind, key: string, v: ConfigValue): string => {
  const f = CATALOG[kind].fields.find((x) => x.key === key)!;
  if (f.type === 'choice') return f.options.find((o) => o.value === v)?.label ?? String(v);
  return `${Number(v).toLocaleString('en-US')}${f.type === 'number' && f.unit ? ` ${f.unit}` : ''}`;
};

/** What the other design does differently, in short sentences. */
export function differences(c: Challenge, mine: Design, other: Design): string[] {
  const out: string[] = [];
  const settings: string[] = [];
  const kinds = [...new Set([...other.nodes, ...mine.nodes].map((n) => n.kind))].filter((k) => k !== 'users' && k !== 'attacker');
  for (const kind of kinds) {
    const [a, b] = [mine, other].map((d) => d.nodes.filter((n) => n.kind === kind));
    const label = (n: DesignNode) => n.name;
    if (a.length === 0) out.push(`Uses ${b.map(label).join(' and ')}`);
    else if (b.length === 0) out.push(`Works without ${a.map(label).join(' and ')}`);
    else if (a.length !== b.length) out.push(`Has ${b.length} of ${CATALOG[kind].label}, and you have ${a.length}`);
    else {
      a.forEach((x, i) => {
        const y = b.find((n) => n.id === x.id) ?? b[i];
        for (const f of CATALOG[kind].fields) {
          if (!isFree(c, kind, f.key) || x.cfg[f.key] === y.cfg[f.key]) continue;
          if (f.when && y.cfg[f.when.key] !== f.when.is) continue;
          settings.push(f.type === 'toggle' ? `${y.name}: "${f.label}" is ${y.cfg[f.key] ? 'on' : 'off'}` : `${y.name}: ${f.label.toLowerCase()} ${show(kind, f.key, y.cfg[f.key])}, not ${show(kind, f.key, x.cfg[f.key])}`);
        }
      });
    }
  }
  return [...out, ...settings];
}
