import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyEvents, goalsOf, isFree, judge, play, retell, startRun, withFacts } from '../src/content/challenges';
import { explain } from '../src/content/explain';
import { WHATSAPP } from '../src/content/whatsapp';
import { LETTERS } from '../src/content/letters';
import { milestoneOf } from '../src/content/milestones';
import { mineFor } from '../src/content/netflix';
import { featureOf } from '../src/content/site';
import { ALL, TALES } from '../src/content/tales';
import { CATALOG } from '../src/engine/catalog';
import { Simulation } from '../src/engine/sim';
import type { Config, Design } from '../src/engine/types';
import { design } from './helpers';

const node = (d: Design, id: string) => d.nodes.find((n) => n.id === id)!;
const chapter = (id: string) => LETTERS.find((c) => c.id === id)!;
const run = (d: Design, seconds = 20, seed = 1) => {
  const sim = new Simulation(d, { seed });
  sim.runUntil(seconds * 1000);
  return sim;
};
const ok = (d: Design, seconds = 20) => run(d, seconds).totals().successRate;

const chat = (users: Config, server: Config = {}, room: Config | null = {}, live: Config | null = null) => design({
  u: ['users', { rps: 200, readPct: 40, ...users }], s: ['server', { slots: 100, ...server }], ...(room ? { r: ['inbox', room] } : { d: ['db'] }), ...(live ? { l: ['live', live] } : {}),
} as never, 'u>s', room ? 's>r' : 's>d', ...(live ? ['u>l', 'l>r'] : []));

describe('messages', () => {
  it('get lost when the other phone is off, unless they can wait somewhere', () => {
    expect(run(chat({ offPct: 20 }, {}, null)).totals().off).toBeGreaterThan(100);
    expect(run(chat({ offPct: 20 })).totals()).toMatchObject({ off: 0, lost: 0 });
  });
  it('disappear on a broken line, unless the phone says that it has them', () => {
    expect(run(chat({ dropPct: 10 })).totals().dropped).toBeGreaterThan(50);
    expect(run(chat({ dropPct: 10 }, { ack: true })).totals()).toMatchObject({ dropped: 0, lost: 0 });
  });
  it('overtake each other, but not when each chat has a line of its own', () => {
    expect(run(chat({ chats: 20 })).totals().mixed).toBeGreaterThan(50);
    const calm = run(chat({ chats: 20 }, { inOrder: true })).totals();
    expect(calm.mixed).toBe(0);
    expect(calm.successRate).toBeGreaterThan(0.99);
    expect(calm.ok).toBeGreaterThan(3000);
  });
  it('burn together with the machine that kept them, unless it has a twin', () => {
    const burn = (room: Config) => {
      const sim = run(chat({ offPct: 50 }, {}, { copies: 2, ...room }), 18);
      sim.fault('r', 'killOne');
      sim.runUntil(25000);
      return sim.totals().burned;
    };
    expect(burn({})).toBeGreaterThan(100);
    expect(burn({ copies: 6 })).toBeGreaterThan(20);
    expect(burn({ twin: true })).toBe(0);
  });
  it('for a big channel need one copy, not two million', () => {
    expect(ok(chat({ starPct: 5 }))).toBeLessThan(0.9);
    expect(ok(chat({ starPct: 5 }, {}, { how: 'one' }))).toBeGreaterThan(0.99);
  });
});

describe('phones', () => {
  it('fit on one machine when their lines are very small', () => {
    const full = (live: Config) => ok(chat({ rps: 50, watchers: 3000, phones: 60000 }, {}, {}, live));
    expect(full({ copies: 1 })).toBeLessThan(0.5);
    expect(full({ copies: 1, light: true })).toBeGreaterThan(0.99);
  });
  it('come back slowly after a break when they wait before they try again', () => {
    const after = (calm: boolean) => {
      const sim = run(chat({ rps: 400, stubborn: true }, { slots: 50, calm }), 5);
      sim.fault('s', 'kill');
      sim.runUntil(17000);
      sim.fault('s', 'restore');
      sim.runUntil(40000);
      return Math.max(...sim.history.slice(12).map((x) => x.attemptRps));
    };
    expect(after(true)).toBeLessThan(after(false) / 2);
  });
});

describe('rumours', () => {
  const all = (forward: string) => run(chat({ rps: 100, rumours: 5 }, { slots: 200, forward }), 40).totals();
  it('explode without a limit, and die alone with a small one', () => {
    const [free, five, one] = ['all', 'five', 'one'].map(all);
    expect(free.ok + free.failed).toBeGreaterThan(3 * (one.ok + one.failed));
    expect(five.successRate).toBeGreaterThan(0.99);
    expect(one.ok).toBeLessThan(five.ok);
  });
});

describe('people who want to read or to cheat', () => {
  const guest = (attack: string, server: Config, detect = false) => run(design({ u: ['users', { rps: 50 }], a: ['attacker', { attack, rps: 20, delay: 0 }], s: ['server', server], r: ['inbox'], ...(detect ? { t: ['detect', { after: 3 }] } : {}) } as never, 'u>s', 'a>s', 's>r', ...(detect ? ['t>s'] : [])), 30).totals().security.leaks;
  it('find nothing when only the two phones have the key', () => {
    expect(guest('peek', {})).toBeGreaterThan(200);
    expect(guest('peek', { sealed: true })).toBe(0);
  });
  it('are found by what they do, also when nobody can read their messages', () => {
    expect(guest('spam', { sealed: true })).toBeGreaterThan(200);
    expect(guest('spam', { sealed: true }, true)).toBeLessThan(120);
  });
});

describe('settings of the story', () => {
  const keys = [['server', 'ack'], ['server', 'inOrder'], ['live', 'light'], ['inbox', 'twin'], ['server', 'calm'], ['inbox', 'how'], ['server', 'sealed'], ['server', 'forward']] as const;
  it('stay out of the other stories', () => {
    for (const c of ALL.filter((x) => x.tale !== 'letterbox')) for (const [kind, key] of keys) expect(isFree(c, kind, key)).toBe(false);
  });
  it('show up only in the chapter that is about them', () => {
    expect(keys.map(([kind, key]) => LETTERS.find((c) => isFree(c, kind, key))!.id)).toEqual(['in-the-lift', 'wrong-order', 'million-lines', 'burning-room', 'all-come-back', 'big-channel', 'nobody-reads', 'the-rumour']);
  });
});

describe('the story of LetterBox', () => {
  it('keeps its styles away from the other websites', () => {
    const css = readFileSync('src/shop/letters.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '').replace(/@(?:media|container)[^{]*\{/g, '');
    const loose = [...css.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(/,(?![^(]*\))/)).map((x) => x.trim()).filter((x) => x && !x.includes('.letters'));
    expect(loose).toEqual([]);
  });
  it.each(LETTERS.map((c) => [c.title, c] as const))('%s: fails at first, and our solution passes with different luck', (_, c) => {
    expect(judge(c, play(c, withFacts(c, c.start()))).every((g) => g.passed)).toBe(false);
    for (const seed of [1, 2, 3]) expect(judge(c, play(c, withFacts(c, c.solution()), seed)).filter((g) => !g.passed)).toEqual([]);
  });
  it('fails for the reason that the story tells', () => {
    const why = (id: string) => {
      const c = chapter(id);
      const d = withFacts(c, c.start());
      const sim = startRun(c, d);
      for (let s = 0; s < 60; s++) {
        applyEvents(c, d, sim, s, s + 1);
        sim.runUntil((s + 1) * 1000);
      }
      return explain(c, d, sim.history, sim.totals(), judge(c, sim.totals()).filter((g) => !g.passed).map((g) => g.key))[0].title;
    };
    expect(LETTERS.map((c) => why(c.id))).toEqual([
      'Your name (DNS) points nowhere', '218 messages never arrived', 'App server is not connected to the outside service', 'App server has no database', 'App server gets more than it can handle', '299 messages disappeared on the way',
      '3,313 messages came in the wrong order', 'App server gets more than it can handle', 'Postman has no free hand', 'Real-time server has no free lines', '748 waiting messages are gone for good', 'All phones come back at the same moment',
      'Waiting room writes the same message millions of times', 'A stranger read 220 messages', 'A rumour goes around, and it does not stop', '1,667 people got a message from a criminal',
    ]);
  });
  it('needs at most one new component in every chapter, and keeps everything that was there', () => {
    LETTERS.forEach((c, i) => {
      const had = c.start().nodes.map((n) => n.id);
      expect(c.solution().nodes.filter((n) => !had.includes(n.id)).length, c.id).toBeLessThanOrEqual(1);
      if (!i) return;
      expect(LETTERS[i - 1].solution().nodes.filter((n) => n.kind !== 'attacker' && !had.includes(n.id)), c.id).toEqual([]);
      expect(Number(c.facts.users!.rps), c.id).toBeGreaterThanOrEqual(Number(LETTERS[i - 1].facts.users!.rps));
      expect(c.customers, c.id).toBeGreaterThan(LETTERS[i - 1].customers);
    });
  });
  it('gives nothing away before the first hint', () => {
    for (const c of LETTERS) {
      const had = c.start().nodes.map((n) => n.kind);
      const said = [c.story, featureOf(c.id).why, featureOf(c.id).means, c.hints[0]].join(' ').toLowerCase();
      for (const n of c.solution().nodes.filter((x) => !had.includes(x.kind))) expect(said.includes(CATALOG[n.kind].label.toLowerCase()), `${c.id} names ${n.kind}`).toBe(false);
    }
  });
  it('cannot be solved by only buying more of the same', () => {
    const grown = (id: string, sizes: Record<string, Config>) => {
      const d = withFacts(chapter(id), chapter(id).start());
      for (const [part, cfg] of Object.entries(sizes)) Object.assign(node(d, part).cfg, cfg);
      return judge(chapter(id), play(chapter(id), d)).every((g) => g.passed);
    };
    expect(grown('anything-new', { app: { slots: 200 } })).toBe(false);
    expect(grown('baby-photo', { app: { copies: 5 } })).toBe(false);
    expect(grown('sixty-uncles', { post: { copies: 3 } })).toBe(false);
    expect(grown('million-lines', { live: { copies: 12 } })).toBe(false);
    expect(grown('burning-room', { room: { copies: 4 } })).toBe(false);
    expect(grown('all-come-back', { app: { copies: 5 } })).toBe(false);
    expect(grown('big-channel', { room: { copies: 3 } })).toBe(false);
    expect(grown('the-rumour', { app: { copies: 6 } })).toBe(false);
  });
  it('tells what really happened, with a source, and never says that the website is real', () => {
    for (const c of LETTERS) {
      expect(c.year, c.id).toMatch(/^20\d\d$/);
      expect(c.really!.text.length, c.id).toBeGreaterThan(80);
      for (const l of c.really!.links) expect(l.url).toMatch(/^https:/);
      expect([c.title, c.story, c.win, c.lesson, ...c.hints].join(' '), c.id).not.toMatch(/whatsapp|telegram|facebook/i);
    }
    expect(LETTERS.map((c) => Number(c.year))).toEqual([...LETTERS.map((c) => Number(c.year))].sort((a, b) => a - b));
    expect(TALES.letterbox.note).toContain('not connected to WhatsApp');
  });
  it('uses its own words', () => {
    const c = chapter('first-letter');
    expect(retell(c, 'price lookups, orders and customers')).toBe('looks for new messages, messages and people');
    expect(retell(c, '3 orders came in the wrong order')).toBe('3 messages came in the wrong order');
    for (const x of LETTERS) expect(goalsOf(x).join(), x.id).not.toMatch(/(?<!its )order|customer/i);
  });
  it('goes on with what the player built, also when the parts have other names', () => {
    const mine = chapter('phone-was-off').solution();
    node(mine, 'room').name = 'My room';
    node(mine, 'room').id = 'inbox-x1';
    for (const e of mine.edges) if (e.to === 'room') e.to = 'inbox-x1';
    expect(chapter('ring-ring').start(mine).nodes.map((n) => n.name)).toContain('My room');
  });
  it('ends with a page that has the real name of every job', () => {
    const last = LETTERS[LETTERS.length - 1].solution();
    for (const { job, kinds } of WHATSAPP.jobs) for (const k of kinds) expect(mineFor(last, k).length, job).toBeGreaterThan(0);
    for (const k of new Set(last.nodes.map((n) => n.kind).filter((x) => x !== 'users' && x !== 'attacker'))) expect(WHATSAPP.at[k], k).toBeDefined();
  });
  it('has a party for each stage, and an id of its own for each chapter', () => {
    TALES.letterbox.stages.forEach((_, i) => expect(milestoneOf(i, TALES.letterbox).text.length).toBeGreaterThan(40));
    expect(new Set(ALL.map((c) => c.id)).size).toBe(ALL.length);
  });
});
