/**
 * Looks for the cheapest and the fastest design of every chapter, starting from the solution.
 * Every try is played in the simulation, three times with different random numbers.
 * Run it again after changing a chapter: npm run find-designs
 */
import { writeFileSync } from 'node:fs';
import { isFree, judge, play, withFacts, type Challenge } from '../src/content/challenges';
import { ALL } from '../src/content/tales';
import { CATALOG, monthlyCost } from '../src/engine/catalog';
import type { ConfigValue, Design } from '../src/engine/types';

const SEEDS = [1, 2, 3];
const MONEY = ['copies', 'maxCopies', 'autoscale', 'slots', 'replicas', 'size', 'every', 'strict', 'locked'];
interface Score { cost: number; p95: number; success: number }

function score(c: Challenge, d: Design): Score | null {
  const all: Score[] = [];
  for (const seed of SEEDS) {
    const t = play(c, d, seed);
    if (!judge(c, t).every((r) => r.passed)) return null;
    all.push({ cost: Math.ceil(t.averageCost), p95: t.p95, success: t.successRate });
  }
  // The first run is the one that players see.
  return { ...all[0], p95: Math.round(all[0].p95) };
}

const bill = (d: Design) => d.nodes.reduce((a, n) => a + monthlyCost(n.kind, n.cfg, Number(n.cfg.copies ?? 1)), 0);

/** Every small change that costs or saves money. What the company already had stays: a shop without its backup is cheap, but no example. */
function* changes(c: Challenge, d: Design): Generator<Design> {
  const had = new Set(c.start().nodes.map((n) => n.id));
  for (const n of d.nodes) {
    if (!['users', 'attacker', 'external'].includes(n.kind) && !had.has(n.id)) {
      yield { nodes: d.nodes.filter((x) => x !== n), edges: d.edges.filter((e) => e.from !== n.id && e.to !== n.id) };
    }
    for (const f of CATALOG[n.kind].fields) {
      if (!MONEY.includes(f.key) || !isFree(c, n.kind, f.key)) continue;
      const now = n.cfg[f.key];
      let options: ConfigValue[] = [];
      if (f.type === 'toggle') options = [!now];
      else if (f.type === 'choice') options = f.options.map((o) => o.value);
      else {
        const v = Number(now);
        const raw = v < 12 ? [v - 1, v + 1, v - 2, v + 2] : [v * 0.5, v * 0.75, v * 0.9, v * 1.25, v * 1.6, v * 2.5];
        options = raw.map((x) => Math.min(f.max, Math.max(f.min, Math.round(x / f.step) * f.step)));
      }
      for (const value of new Set(options)) if (value !== now) yield { edges: d.edges, nodes: d.nodes.map((x) => (x === n ? { ...n, cfg: { ...n.cfg, [f.key]: value } } : x)) };
    }
  }
}

function search(c: Challenge, better: (a: Score, b: Score) => boolean, worth: (d: Design, now: Design) => boolean): { design: Design; score: Score } {
  let design = withFacts(c, c.solution());
  let best = score(c, design)!;
  const until = Date.now() + 40000;
  for (let again = true; again && Date.now() < until;) {
    again = false;
    for (const next of changes(c, design)) {
      if (Date.now() > until) break;
      if (!worth(next, design)) continue;
      const s = score(c, next);
      if (s && better(s, best)) {
        [design, best, again] = [next, s, true];
        break;
      }
    }
  }
  return { design, score: best };
}

/** Only what is different from the solution is kept. */
function patch(c: Challenge, d: Design) {
  const base = withFacts(c, c.solution());
  const set: Record<string, Record<string, ConfigValue>> = {};
  for (const n of d.nodes) {
    const before = base.nodes.find((x) => x.id === n.id)!;
    for (const [key, value] of Object.entries(n.cfg)) if (before.cfg[key] !== value) (set[n.id] ??= {})[key] = value;
  }
  return { set, without: base.nodes.filter((n) => !d.nodes.some((x) => x.id === n.id)).map((n) => n.id) };
}

const [part, parts, file] = [Number(process.argv[2] ?? 0), Number(process.argv[3] ?? 1), process.argv[4] ?? 'src/content/best-designs.json'];
/** Some chapters only, such as photos,flash-sale. */
const only = process.argv[5]?.split(',');
const out: Record<string, unknown> = {};
ALL.forEach((c, i) => {
  if (only ? !only.includes(c.id) : i % parts !== part) return;
  const cheap = search(c, (a, b) => a.cost < b.cost, (next, now) => bill(next) < bill(now) || next.nodes.some((n) => n.cfg.autoscale === true));
  const fast = search(c, (a, b) => a.p95 < b.p95 * 0.96, (next) => bill(next) <= c.goals.cost * 1.5);
  out[c.id] = { cheap: { ...patch(c, cheap.design), ...cheap.score }, fast: { ...patch(c, fast.design), ...fast.score } };
  writeFileSync(file, `${JSON.stringify(out, null, 1)}\n`);
  console.log(c.id, 'goal', c.goals.cost, c.goals.p95, 'cheap', cheap.score.cost, cheap.score.p95, 'fast', fast.score.cost, fast.score.p95);
});
