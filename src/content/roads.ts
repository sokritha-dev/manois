import { TOOLS } from '../engine/catalog';
import type { Design, DesignNode } from '../engine/types';

/** Parts that choose a road for each request. */
const SPLITS = ['users', 'dns', 'cdn', 'waf', 'shield', 'captcha', 'gateway', 'lb'];

function reaches(design: Design, id: string, fits: (n: DesignNode) => boolean, seen: string[] = []): boolean {
  const n = design.nodes.find((x) => x.id === id);
  if (!n || seen.includes(id)) return false;
  return fits(n) || design.edges.some((e) => e.from === id && reaches(design, e.to, fits, [...seen, id]));
}

/**
 * What travels on a road, in words. Only where a part sends different things to different places,
 * because that is where people ask how it knows.
 */
export function roadLabels(design: Design): Record<string, string> {
  const labels: Record<string, string> = {};
  const users = design.nodes.filter((n) => n.kind === 'users');
  const some = (key: string) => users.some((n) => Number(n.cfg[key]) > 0);
  const byId = new Map(design.nodes.map((n) => [n.id, n]));
  // Pages and photos stop at a CDN that has its own files. Only what comes another way still carries them.
  const pages = new Set(users.filter((n) => Number(n.cfg.staticPct) > 0).map((n) => n.id));
  for (const id of pages) {
    const out = design.edges.filter((e) => e.from === id);
    const served = out.some((e) => byId.get(e.to)?.kind === 'storage');
    if (!served) for (const e of out) pages.add(e.to);
  }
  for (const from of design.nodes) {
    if (!SPLITS.includes(from.kind)) continue;
    const roads = design.edges.filter((e) => e.from === from.id).flatMap((edge) => {
      const to = design.nodes.find((n) => n.id === edge.to);
      if (!to) return [];
      const answers = reaches(design, to.id, (n) => n.kind === 'model' || n.kind === 'gpu');
      const stores = reaches(design, to.id, (n) => ['db', 'external', 'queue'].includes(n.kind));
      const what = to.kind === 'box' ? 'films' : to.kind === 'storage' ? 'files' : to.kind === 'live' ? 'live' : answers && !stores ? 'questions' : 'code';
      return [{ edge, what }];
    });
    const kinds = new Set(roads.map((r) => r.what));
    if (kinds.size < 2) continue;
    const rest = [pages.has(from.id) && !kinds.has('files') ? 'pages' : '', ...(some('filmPct') ? ['lists', 'sign-in'] : ['prices', 'orders']), some('askPct') && !kinds.has('questions') ? 'questions' : '', some('chainPct') ? 'cards' : ''].filter(Boolean).join(', ');
    for (const { edge, what } of roads) labels[edge.id] = { films: 'films', files: some('filmPct') && !kinds.has('films') ? 'pages, films' : 'pages, photos', live: 'live map', questions: 'questions', code: rest }[what]!;
  }
  return labels;
}

/** A road that a tool uses to work on another part. No request ever travels on it. */
export const isToolRoad = (design: Design, id: string): boolean => {
  const from = design.edges.find((e) => e.id === id)?.from;
  return TOOLS.includes(design.nodes.find((n) => n.id === from)?.kind ?? 'users');
};
