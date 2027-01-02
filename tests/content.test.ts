import { describe, expect, it } from 'vitest';
import { CATALOG, whyNotConnect } from '../src/engine/catalog';
import { checkDesign, diagnose } from '../src/engine/diagnose';
import { findLimit, measure, DEFAULT_LIMITS } from '../src/engine/loadtest';
import { Simulation } from '../src/engine/sim';
import type { Design } from '../src/engine/types';
import { CHALLENGES, isFree, judge, play, withFacts } from '../src/content/challenges';
import { TEMPLATES } from '../src/content/templates';
import { design } from './helpers';

function drain<T>(g: Generator<unknown, T>): T {
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}

/** Rebuilds a design link by link, so every link must be one a person could draw. */
function expectLinksAllowed(d: Design) {
  const partial: Design = { nodes: d.nodes, edges: [] };
  for (const e of d.edges) {
    expect(whyNotConnect(partial, e.from, e.to), `${e.from} > ${e.to}`).toBeNull();
    partial.edges.push(e);
  }
}

describe('templates', () => {
  for (const t of TEMPLATES) {
    it(`${t.name} is valid and runs well`, () => {
      const d = t.design();
      expectLinksAllowed(d);
      expect(checkDesign(d)).toEqual([]);
      const sim = new Simulation(d);
      sim.runUntil(40000);
      expect(sim.totals().successRate).toBeGreaterThan(t.id === 'ticket-sale' ? 0.7 : 0.99);
    });
  }
});

describe('challenges', () => {
  for (const c of CHALLENGES) {
    it(`${c.title}: the start fails and the solution passes`, () => {
      expectLinksAllowed(c.start());
      expectLinksAllowed(c.solution());
      expect(judge(c, play(c, c.start())).every((g) => g.passed)).toBe(false);
      for (const seed of [1, 2, 3]) {
        expect(judge(c, play(c, c.solution(), seed)).filter((g) => !g.passed)).toEqual([]);
      }
    }, 180000);

    it(`${c.title}: the solution only changes what people may change`, () => {
      const byId = new Map(c.start().nodes.map((n) => [n.id, n]));
      for (const n of c.solution().nodes) {
        const base = byId.get(n.id)?.cfg ?? { ...CATALOG[n.kind].defaults, ...c.facts[n.kind], ...c.own?.[n.id] };
        for (const [key, value] of Object.entries(n.cfg)) {
          if (value !== base[key]) expect(isFree(c, n.kind, key), `${n.id}.${key}`).toBe(true);
        }
      }
      expect(c.start().nodes.filter((n) => n.id === 'users')).toHaveLength(1);
      expect(c.story.length).toBeGreaterThan(50);
    });
  }

  it('cannot be passed by leaving out the database, or by changing the story', () => {
    const c = CHALLENGES.find((x) => x.id === 'bigger-server')!;
    const d = c.solution();
    const cheat = { nodes: d.nodes, edges: d.edges.filter((e) => e.to !== 'db') };
    // Only the page itself still works.
    expect(play(c, cheat).successRate).toBeLessThan(0.7);
    d.nodes[0].cfg.rps = 1;
    expect(withFacts(c, d).nodes[0].cfg.rps).toBe(200);
  });
});

describe('diagnosis', () => {
  const titles = (d: Design, seconds = 20, before?: (s: Simulation) => void) => {
    const sim = new Simulation(d);
    before?.(sim);
    sim.runUntil(seconds * 1000);
    return diagnose(d, sim.history).map((f) => f.title);
  };
  it('names the real bottleneck first', () => {
    const d = design({ u: ['users', { rps: 900, readPct: 100 }], s: ['server', { ms: 5 }], d: ['db', { slots: 10, readMs: 30 }] }, 'u>s', 's>d');
    expect(titles(d)[0]).toBe('Database is the bottleneck');
  });
  it('does not blame servers that only wait', () => {
    const d = design({ u: ['users', { rps: 300, readPct: 50 }], s: ['server', { crash: false }], x: ['external', { latency: 2000 }] }, 'u>s', 's>x');
    expect(titles(d)).toContain('App server is stuck waiting for Outside service');
  });
  it('spots copies without a load balancer, and unused parts', () => {
    const d = design({ u: ['users'], s: ['server', { copies: 3 }], q: ['queue'] }, 'u>s', 's>q');
    expect(checkDesign(d).map((f) => f.title)).toEqual(['Only one copy of App server gets traffic', 'No one takes jobs from Queue']);
  });
  it('never calls a failed challenge healthy', () => {
    for (const c of CHALLENGES) {
      const d = withFacts(c, c.start());
      const sim = new Simulation(d, { strict: { needsExternal: !!c.needsExternal } });
      sim.runUntil(60000);
      const found = diagnose(d, sim.history, { whole: true });
      if (sim.totals().successRate < 0.98) expect(found[0].level, c.title).toBe('bad');
    }
  }, 180000);
  it('says so when all is well', () => {
    expect(titles(TEMPLATES[0].design())).toEqual(['Everything is healthy']);
  });
});

describe('load test', () => {
  it('finds the limit that the slots predict', () => {
    // 20 slots at 40 ms each can do 500 a second.
    const d = design({ u: ['users', { readPct: 100 }], s: ['server', { slots: 20, ms: 40, crash: false }] }, 'u>s');
    const limit = drain(findLimit(d));
    expect(limit).toBeGreaterThan(420);
    expect(limit).toBeLessThan(530);
  }, 180000);
  it('does not change the design it measures', () => {
    const d = TEMPLATES[0].design();
    const before = structuredClone(d);
    drain(measure(d, 500, DEFAULT_LIMITS));
    expect(d).toEqual(before);
  });
  it('reports zero when nothing is connected', () => {
    expect(drain(findLimit(design({ u: ['users'], s: ['server'] })))).toBe(0);
  }, 180000);
});

describe('the company', () => {
  it('only grows, chapter by chapter', () => {
    for (let i = 1; i < CHALLENGES.length; i++) {
      const [a, b] = [CHALLENGES[i - 1], CHALLENGES[i]];
      expect(b.stage).toBeGreaterThanOrEqual(a.stage);
      expect(b.income).toBeGreaterThan(a.income);
      expect(b.customers).toBeGreaterThan(a.customers);
    }
    for (const c of CHALLENGES) expect(c.income, c.title).toBeGreaterThan(c.goals.cost);
  });
  it('sends attackers to the front door, even after it moves', () => {
    const c = CHALLENGES.find((x) => x.id === 'jealous-rival')!;
    const d = c.solution();
    d.edges = d.edges.filter((e) => e.from !== 'rival');
    expect(withFacts(c, d).edges).toContainEqual({ id: 'rival-name', from: 'rival', to: 'name' });
  });
});

describe('a small business pays small bills', () => {
  it('starts at about a dollar, and grows step by step', () => {
    const costs = CHALLENGES.slice(0, 4).map((c) => Math.ceil(play(c, c.solution()).averageCost));
    expect(costs[0]).toBeLessThanOrEqual(2);
    expect(costs[1]).toBeLessThan(40);
    for (let i = 1; i < costs.length; i++) expect(costs[i]).toBeGreaterThan(costs[i - 1]);
  });
  it('photos need a CDN, because hosting alone is too slow far away', () => {
    const c = CHALLENGES.find((x) => x.id === 'photos')!;
    const d = c.solution();
    d.nodes = d.nodes.filter((n) => n.id !== 'cdn');
    d.edges = [['users', 'name'], ['name', 'host'], ['name', 'lb'], ['lb', 'app'], ['app', 'db']].map(([from, to]) => ({ id: `${from}-${to}`, from, to }));
    expect(judge(c, play(c, d)).find((g) => g.key === 'p95')!.passed).toBe(false);
  });
  it('hosting serves pages but cannot take orders', () => {
    const d = design({ u: ['users', { rps: 100, staticPct: 60 }], h: ['storage'] }, 'u>h');
    const sim = new Simulation(d);
    sim.runUntil(20000);
    expect(sim.totals().successRate).toBeCloseTo(0.6, 1);
    expect(checkDesign(d).map((f) => f.title)).toEqual(['Nobody can take an order']);
  });
});

describe('the list of parts', () => {
  it('shows every kind of part once', async () => {
    const { GROUPS } = await import('../src/ui/Palette');
    const { KINDS } = await import('../src/engine/catalog');
    expect(GROUPS.flatMap(([, kinds]) => kinds).sort()).toEqual([...KINDS].sort());
  });
});

describe('nothing disappears between two chapters', () => {
  const kept = (d: Design) => d.nodes.filter((n) => n.kind !== 'attacker').map((n) => n.id);
  it('goes on with every part of the chapter before', () => {
    for (let i = 1; i < CHALLENGES.length; i++) {
      const [before, now] = [CHALLENGES[i - 1].solution(), CHALLENGES[i].start()];
      const lost = kept(before).filter((id) => !now.nodes.some((n) => n.id === id));
      expect(lost, CHALLENGES[i].id).toEqual([]);
    }
  });
  it('goes on with the parts that a player chose, whatever they are called', () => {
    const [before, now] = ['same-page', 'guessed-passwords'].map((id) => CHALLENGES.find((c) => c.id === id)!);
    const mine = before.solution();
    const cache = mine.nodes.find((n) => n.id === 'cache')!;
    cache.id = 'cache-x1';
    cache.name = 'My memory';
    for (const e of mine.edges) if (e.to === 'cache') e.to = 'cache-x1';
    mine.nodes.push({ ...structuredClone(cache), id: 'cache-x2', name: 'Second memory' });
    mine.edges.push({ id: 'app-cache-x2', from: 'app', to: 'cache-x2' });
    const next = now.start(mine);
    expect(next.nodes.map((n) => n.name)).toEqual(expect.arrayContaining(['My memory', 'Second memory', 'Password thief']));
    expect(judge(now, play(now, next)).every((g) => g.passed)).toBe(false);
  });
  it('needs at most one new component in every chapter', () => {
    for (const c of CHALLENGES) {
      const had = new Set(c.start().nodes.map((n) => n.id));
      expect(c.solution().nodes.filter((n) => !had.has(n.id)).map((n) => n.name).length, c.id).toBeLessThanOrEqual(1);
    }
  });
  it('puts no part of the answer on the floor', () => {
    // People, attackers and other companies come with the story. So do the teams and the sensors, which are the problem and not the answer.
    // The blockchain belongs to nobody, so the partners bring it, like the bank.
    const story = ['kitchen', 'drivers', 'books', 'sensors', 'goods'];
    for (let i = 0; i < CHALLENGES.length; i++) {
      const had = i ? CHALLENGES[i - 1].solution().nodes.map((n) => n.id) : [];
      const given = CHALLENGES[i].start().nodes.filter((n) => !had.includes(n.id) && !['users', 'attacker', 'external'].includes(n.kind) && !(n.id === 'chain' && CHALLENGES[i].id === 'club-card') && !story.includes(n.id));
      expect(given.map((n) => n.name), CHALLENGES[i].id).toEqual([]);
    }
  });
  it('leaves every part where it stood, with its name, its roads and its size', () => {
    const smaller: string[] = [];
    for (let i = 1; i < CHALLENGES.length; i++) {
      const c = CHALLENGES[i];
      const mine = CHALLENGES[i - 1].solution();
      // Somebody else puts the parts somewhere else.
      mine.nodes.forEach((n, k) => { n.x = (k % 6) * 330; n.y = Math.floor(k / 6) * 190; });
      const now = c.start(mine);
      const same = (n: { id: string }) => now.nodes.find((x) => x.id === n.id)!;
      for (const n of mine.nodes.filter((x) => x.kind !== 'attacker')) {
        const after = same(n);
        expect([after.x, after.y], `${c.id} ${n.id}`).toEqual([n.x, n.y]);
        expect(after.name, c.id).toBe(n.name);
        if (n.cfg.autoscale && !after.cfg.autoscale) smaller.push(`${c.id} ${n.id}.autoscale`);
        for (const key of ['copies', 'slots', 'replicas', 'size', 'maxCopies']) if (Number(after.cfg[key]) < Number(n.cfg[key])) smaller.push(`${c.id} ${n.id}.${key}`);
      }
      const attackers = mine.nodes.filter((n) => n.kind === 'attacker').map((n) => n.id);
      for (const e of mine.edges.filter((x) => !attackers.includes(x.from))) expect(now.edges.some((x) => x.from === same({ id: e.from }).id && x.to === same({ id: e.to }).id), `${c.id} ${e.id}`).toBe(true);
      expect(new Set(now.nodes.map((n) => `${n.x},${n.y}`)).size, c.id).toBe(now.nodes.length);
    }
    expect(smaller).toEqual([]);
  });
  it('lets the player find the way from the new name', () => {
    const c = CHALLENGES.find((x) => x.id === 'moving-day')!;
    const mine = c.solution();
    const sign = mine.nodes.find((n) => n.id === 'name')!;
    for (const e of mine.edges) { if (e.from === 'name') e.from = 'dns-x'; if (e.to === 'name') e.to = 'dns-x'; }
    sign.id = 'dns-x';
    expect(judge(c, play(c, mine)).filter((g) => !g.passed)).toEqual([]);
    // The old road works for 20 seconds, and then nobody uses it any more.
    const around = { nodes: mine.nodes, edges: [...mine.edges.filter((e) => e.from !== 'users'), { id: 'users-host', from: 'users', to: 'host' }] };
    expect(play(c, around).successRate).toBeLessThan(0.4);
    // The next chapters know it as the name of the shop.
    expect(CHALLENGES[CHALLENGES.indexOf(c) + 1].start(mine).nodes.some((n) => n.id === 'name')).toBe(true);
  });
  it('goes forward: customers only become fewer when the story says why', () => {
    CHALLENGES.forEach((c, i) => {
      const rps = Number(c.facts.users!.rps);
      const last = Number(CHALLENGES[i - 1]?.facts.users?.rps ?? 0);
      expect(!!c.calmer, c.id).toBe(rps < last);
      // After a rush of ten seconds or a sale, more people stay than came before it.
      if (rps < last) {
        const early = CHALLENGES.slice(0, i).filter((x) => x.facts.users!.pattern !== 'spike').map((x) => Number(x.facts.users!.rps));
        while (early.at(-1) === last) early.pop();
        expect(rps, c.id).toBeGreaterThanOrEqual(early.at(-1)!);
      }
      // The same code does not become slower again.
      if (i > 1) expect(Number(c.facts.server?.ms), c.id).toBeLessThanOrEqual(Number(CHALLENGES[i - 1].facts.server?.ms ?? 100));
    });
  });
  it('says what the story changed, but never the answer', async () => {
    const { changesOf } = await import('../src/content/changes');
    const get = (id: string) => changesOf(CHALLENGES.find((c) => c.id === id)!, null);
    expect(get('friend-in-trouble').added).toEqual(['Map service']);
    expect(get('same-page').sizes).toContain('App server: requests at once 35 (it was 25)');
    expect(get('machine-dies')).toMatchObject({ added: [], sizes: [], hidden: false, crowd: { now: 660, was: 500 } });
  });
  it('starts from our design when a part is missing that the story needs', () => {
    const c = CHALLENGES.find((x) => x.id === 'photos')!;
    expect(c.start({ nodes: [], edges: [] })).toEqual(c.start());
  });
});

describe('finding the answer is up to the player', () => {
  it.each(CHALLENGES.map((c) => [c.title, c] as const))('%s gives nothing away', async (_, c) => {
    const { featureOf } = await import('../src/content/site');
    const { CATALOG } = await import('../src/engine/catalog');
    const [start, solution] = [c.start(), c.solution()];
    // Nothing stands around that only waits to be connected.
    if (start.nodes.length > 1) for (const n of start.nodes.filter((x) => (x.kind !== 'attacker' || c.facts.attacker?.attack !== 'key'))) expect(start.edges.some((e) => e.from === n.id || e.to === n.id), n.name).toBe(true);
    const missing = solution.nodes.filter((n) => !start.nodes.some((x) => x.kind === n.kind));
    const said = [c.story, featureOf(c.id).why, featureOf(c.id).means, c.hints[0]].join(' ').toLowerCase();
    for (const n of missing) for (const name of [n.name, CATALOG[n.kind].label]) expect(said.includes(name.toLowerCase()), `${c.id} names ${name}`).toBe(false);
    expect(c.hints.length).toBeGreaterThan(1);
  });
});
