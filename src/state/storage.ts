import { CATALOG, KINDS, cleanConfig, whyNotConnect } from '../engine/catalog';
import type { Design, DesignNode, Kind } from '../engine/types';

const PREFIX = 'system-playground:';

/** Browser storage can be full, blocked or missing, so every use is guarded. */
export function load<T>(key: string, fallback: T): T {
  try {
    const text = localStorage.getItem(PREFIX + key);
    return text ? (JSON.parse(text) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // The app still works, it just will not remember.
  }
}

/** Reads a saved design. Bad parts and impossible connections are dropped, never trusted. */
export function fromText(text: string): { design: Design; dropped: number } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('This is not a design. Copy the whole text, from the first { to the last }.');
  }
  const { nodes, edges } = (raw ?? {}) as { nodes?: unknown; edges?: unknown };
  if (!Array.isArray(nodes) || !Array.isArray(edges)) throw new Error('This text has no parts in it.');
  const design: Design = { nodes: [], edges: [] };
  const ids = new Set<string>();
  for (const n of nodes.slice(0, 100) as Partial<DesignNode>[]) {
    const known = n && typeof n.id === 'string' && KINDS.includes(n.kind as Kind) && !ids.has(n.id);
    if (!known || !Number.isFinite(n.x) || !Number.isFinite(n.y)) continue;
    const kind = n.kind as Kind;
    ids.add(n.id!);
    design.nodes.push({
      id: n.id!, kind, x: n.x!, y: n.y!, cfg: cleanConfig(kind, n.cfg && typeof n.cfg === 'object' ? n.cfg : {}),
      name: typeof n.name === 'string' && n.name.trim() ? n.name.slice(0, 40) : CATALOG[kind].label,
    });
  }
  if (design.nodes.length === 0) throw new Error('This text has no parts in it.');
  for (const e of edges.slice(0, 500) as { from?: unknown; to?: unknown }[]) {
    if (!e || typeof e.from !== 'string' || typeof e.to !== 'string') continue;
    if (whyNotConnect(design, e.from, e.to) === null) design.edges.push({ id: `${e.from}-${e.to}`, from: e.from, to: e.to });
  }
  return { design, dropped: nodes.length - design.nodes.length + (edges.length - design.edges.length) };
}
