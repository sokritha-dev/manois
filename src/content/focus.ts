import type { Design } from '../engine/types';
import type { Challenge } from './challenges';

/** From this size on, a design is too big to look at all of it. */
export const BIG = 16;

/**
 * The parts that a chapter is about, when the design is big. It gives a region and not the answer:
 * what changes in this chapter, everything next to it, and the way from the users to it.
 */
export function focusOf(challenge: Challenge, design: Design): Set<string> | null {
  if (design.nodes.length < BIG) return null;
  const [start, end] = [challenge.start(), challenge.solution()];
  const here = new Set(design.nodes.map((n) => n.id));
  const old = new Map(start.nodes.map((n) => [n.id, JSON.stringify(n.cfg)]));
  const before = new Set((challenge.last?.solution() ?? start).nodes.map((n) => n.id));
  const line = (e: { from: string; to: string }) => `${e.from}>${e.to}`;
  const [had, has] = [new Set(start.edges.map(line)), new Set(end.edges.map(line))];
  const about = new Set<string>([
    ...end.nodes.filter((n) => old.get(n.id) !== JSON.stringify(n.cfg)).map((n) => n.id),
    ...end.edges.filter((e) => !had.has(line(e))).flatMap((e) => [e.from, e.to]),
    ...start.edges.filter((e) => !has.has(line(e))).flatMap((e) => [e.from, e.to]),
    ...(challenge.events ?? []).flatMap((e) => (e.id ? [e.id] : [])),
    // What came with this chapter, and what the player added.
    ...design.nodes.filter((n) => !before.has(n.id) || n.kind === 'attacker').map((n) => n.id),
  ].filter((id) => here.has(id)));
  if (about.size === 0) return null;
  // The way from the users to each of them.
  const from = new Map<string, string>();
  const line2 = design.nodes.filter((n) => n.kind === 'users').map((n) => n.id);
  const seen = new Set(line2);
  for (const id of line2) for (const e of design.edges) if (e.from === id && !seen.has(e.to)) { seen.add(e.to); from.set(e.to, id); line2.push(e.to); }
  const bright = new Set(about);
  for (const id of about) {
    for (const e of design.edges) if (e.from === id) bright.add(e.to);
    for (let at = from.get(id); at; at = from.get(at)) bright.add(at);
  }
  // When nearly everything is important, nothing is.
  return bright.size > design.nodes.length * 0.8 ? null : bright;
}
