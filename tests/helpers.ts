import { makeNode } from '../src/engine/catalog';
import type { Config, Design, Kind } from '../src/engine/types';

/** design({ u: ['users', { rps: 10 }], s: ['server'] }, 'u>s') */
export function design(parts: Record<string, [Kind, Config?]>, ...links: string[]): Design {
  return {
    nodes: Object.entries(parts).map(([id, [kind, cfg]], i) => makeNode(kind, id, i * 200, 0, cfg)),
    edges: links.map((l) => {
      const [from, to] = l.split('>');
      return { id: l, from, to };
    }),
  };
}

/** Chance of waiting in an M/M/c queue (Erlang C). */
export function erlangC(servers: number, load: number): number {
  let term = 1;
  let sum = 1;
  for (let k = 1; k < servers; k++) {
    term *= load / k;
    sum += term;
  }
  const last = (term * load) / servers / (1 - load / servers);
  return last / (sum + last);
}
