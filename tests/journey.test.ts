import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeNode } from '../src/engine/catalog';
import { applyEvents, CHALLENGES, judge, startRun, withFacts } from '../src/content/challenges';
import { explain } from '../src/content/explain';
import { FILMS } from '../src/content/films';
import { nearestSquare, place, road, tidy } from '../src/content/layout';
import { COUNTRIES, flagOf, helloIn, teamColours } from '../src/content/countries';
import { cleanOwner, DEFAULT_OWNER, LOOKS, surprise, TRAITS } from '../src/content/owner';
import { featureNames, featureOf } from '../src/content/site';

const memory = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => memory.set(k, v),
});
const { loadProgress, saveProgress, toSaveCode, fromSaveCode, draftKey, DEFAULT_NAME } = await import('../src/state/progress');
const { save } = await import('../src/state/storage');
const { companyFrom } = await import('../src/state/company');

beforeEach(() => memory.clear());

describe('progress', () => {
  it('starts with a new company and remembers what changes', () => {
    expect(loadProgress()).toEqual({ tale: 'pinego', name: DEFAULT_NAME, owner: DEFAULT_OWNER, solved: [], profits: {}, guesses: {}, chapter: null, unlocked: false });
    saveProgress({ name: 'ស្វាយស្រុក', solved: ['photos'], profits: { photos: 2420 }, chapter: 'same-page' });
    expect(loadProgress()).toMatchObject({ name: 'ស្វាយស្រុក', solved: ['photos'], profits: { photos: 2420 }, chapter: 'same-page' });
  });

  it('keeps the progress people made before the journey existed', () => {
    memory.set('system-playground:solved', '["open-the-shop","growing-line"]');
    const company = companyFrom(loadProgress());
    expect(company.next).toBe(5);
    expect(company.stage).toBe(1);
    expect(company.profit).toBeGreaterThan(0);
  });

  it('gives a shop that never had its own name the new one', () => {
    for (const old of ['Mango & Co', 'MangoGo', 'Manois', 'pineapple']) {
      save('name', old);
      expect(loadProgress().name).toBe('PineGo');
    }
    save('name', 'Mango Queen');
    expect(loadProgress().name).toBe('Mango Queen');
  });

  it('moves a whole company with a save code, including unfinished work and Khmer names', () => {
    saveProgress({ name: 'ស្វាយស្រុក', solved: ['static-page', 'open-the-shop'], profits: { 'open-the-shop': 260 }, chapter: 'growing-line' });
    const draft = CHALLENGES.find((c) => c.id === 'growing-line')!.solution();
    save(draftKey('growing-line'), draft);
    const code = toSaveCode(loadProgress());
    expect(code).toMatch(/^MANOIS2\./);
    memory.clear();
    const { progress, drafts } = fromSaveCode(`  ${code}\n`);
    expect(progress.name).toBe('ស្វាយស្រុក');
    expect(progress.solved).toEqual(['static-page', 'open-the-shop']);
    expect(drafts['growing-line']).toEqual(JSON.parse(JSON.stringify(draft)));
  });

  it('does not send anybody back to the chapters that were added later', () => {
    saveProgress({ solved: ['static-page', 'open-the-shop', 'bigger-server', 'growing-line', 'moving-day', 'photos', 'same-page', 'guessed-passwords', 'cafe-wifi'] });
    const { solved } = loadProgress();
    expect(solved).toContain('forgetful-server');
    expect(solved).toContain('price-copier');
    expect(CHALLENGES[companyFrom(loadProgress()).next].id).toBe('slow-checkout');
    // Somebody who only did the first two chapters gets the new one next.
    memory.clear();
    saveProgress({ solved: ['static-page', 'open-the-shop'] });
    expect(CHALLENGES[companyFrom(loadProgress()).next].id).toBe('forgetful-server');
  });

  it('keeps every story apart, and puts all of them into one save code', () => {
    saveProgress({ name: 'Svay Srok', solved: ['static-page', 'open-the-shop'] });
    saveProgress({ solved: ['film-by-post'], chapter: 'press-play' }, 'netkon');
    save(draftKey('press-play'), FILMS[1].solution());
    save('tale', 'netkon');
    const p = loadProgress();
    expect(p).toMatchObject({ tale: 'netkon', name: 'NetKon', solved: ['film-by-post'] });
    expect(FILMS[companyFrom(p).next].id).toBe('press-play');
    const code = toSaveCode(p);
    memory.clear();
    const { progress, stories, drafts } = fromSaveCode(code);
    expect(progress).toMatchObject({ tale: 'netkon', solved: ['film-by-post'], chapter: 'press-play' });
    expect(stories.map((x) => [x.tale, x.name, x.solved.length])).toEqual([['pinego', 'Svay Srok', 2], ['netkon', 'NetKon', 1]]);
    expect(Object.keys(drafts)).toEqual(['press-play']);
    // A chapter of one story means nothing in the other one.
    saveProgress({ solved: ['press-play', 'photos'] });
    expect(loadProgress('pinego').solved).toEqual(['photos']);
  });

  it('keeps the look of the owner, in the browser and in a save code', () => {
    const owner = { face: 2, skin: 4, hair: 6, hairColour: 5, clothes: 2, clothesColour: 1, extra: 1, extraColour: 3, gender: 1, country: 'JP' };
    saveProgress({ owner });
    const code = toSaveCode(loadProgress());
    memory.clear();
    expect(fromSaveCode(code).progress.owner).toEqual(owner);
    expect(cleanOwner({ face: 99, hair: 'long', skin: 1.5, extra: -1, country: 'Atlantis' })).toEqual(DEFAULT_OWNER);
    for (const r of [0, 0.5, 0.999]) {
      const next = surprise(owner, () => r);
      expect(cleanOwner(next)).toEqual(next);
      expect(next.hair).not.toBe(owner.hair);
      expect(next.country).toBe('JP');
      expect(TRAITS.every((t) => LOOKS[t][next[t]] !== undefined)).toBe(true);
    }
  });

  it('has every country, with a flag, a hello and a team shirt that can be read', () => {
    expect(COUNTRIES.length).toBeGreaterThan(230);
    expect(COUNTRIES.find((c) => c.code === 'KH')!.name).toBe('Cambodia');
    expect(helloIn('KH')).toBe('សួស្តី!');
    expect(helloIn('US')).toBe('Hello!');
    for (const { code } of COUNTRIES) {
      expect(flagOf(code)).toMatch(/^data:image\/svg/);
      const { cloth, ink, edge } = teamColours(code);
      for (const c of [cloth, ink, edge]) expect(c).toMatch(/^#[0-9a-f]{6}$/);
      expect(edge).not.toBe(cloth);
    }
    expect(cleanOwner({ country: '' }).country).toBe('');
    expect(cleanOwner({ face: 1 }).country).toBe('KH');
  });

  it('surprises with a look that fits the gender', () => {
    const seen = [new Set<string>(), new Set<string>()];
    for (const gender of [0, 1]) {
      let owner = { ...DEFAULT_OWNER, gender };
      for (let i = 0; i < 2000; i++) {
        const next = surprise(owner);
        expect(next.gender).toBe(gender);
        expect(next.hair).not.toBe(owner.hair);
        owner = next;
        for (const t of ['hair', 'clothes', 'extra'] as const) seen[gender].add(LOOKS[t][owner[t]]);
      }
    }
    for (const item of ['Long', 'Bun', 'Bob', 'Headscarf', 'Blouse', 'Earrings']) expect([seen[0].has(item), seen[1].has(item)]).toEqual([false, true]);
    for (const item of ['Beard', 'Moustache', 'Shaved', 'Shirt and tie']) expect([seen[0].has(item), seen[1].has(item)]).toEqual([true, false]);
  });

  it('gives the new shop name only to people who never chose one', () => {
    saveProgress({ name: 'Mango & Co' });
    expect(loadProgress().name).toBe(DEFAULT_NAME);
    saveProgress({ name: 'Manois' });
    expect(loadProgress().name).toBe(DEFAULT_NAME);
    saveProgress({ name: 'Svay Srok' });
    expect(loadProgress().name).toBe('Svay Srok');
  });

  it('refuses damaged codes and ignores impossible values', () => {
    expect(() => fromSaveCode('hello')).toThrow(/not a save code/);
    expect(() => fromSaveCode('MANGO1.%%%')).toThrow(/damaged/);
    const odd = `MANGO1.${btoa(JSON.stringify({ name: 7, solved: ['photos', 'photos', 'nope'], profits: { photos: 1e12 }, chapter: 'nope', drafts: { nope: {} } }))}`;
    expect(fromSaveCode(odd)).toMatchObject({ progress: { tale: 'pinego', name: DEFAULT_NAME, owner: DEFAULT_OWNER, solved: ['photos'], profits: {}, guesses: {}, chapter: null, unlocked: false }, drafts: {}, built: {} });
  });
});

describe('the website', () => {
  it('gets one new feature in every chapter', () => {
    expect(new Set(featureNames()).size).toBe(CHALLENGES.length);
    for (const c of CHALLENGES) expect(featureOf(c.id).means.length).toBeGreaterThan(20);
  });
});

describe('the floor', () => {
  it('gives every part in every chapter its own square', () => {
    for (const c of CHALLENGES) {
      for (const d of [c.start(), c.solution(), tidy(c.solution())]) {
        expect(new Set(d.nodes.map((n) => `${n.x},${n.y}`)).size, c.title).toBe(d.nodes.length);
        for (const n of d.nodes) expect(nearestSquare(n, [])).toEqual({ x: n.x, y: n.y });
      }
    }
  });
  it('drops a part on the nearest free square', () => {
    expect(nearestSquare({ x: 10, y: 12 }, [])).toEqual(place(0, 0));
    expect(nearestSquare({ x: 10, y: 12 }, [place(0, 0)])).not.toEqual(place(0, 0));
  });
  it('builds roads that begin and end at the parts', () => {
    const r = road(0, 0, 330, 0);
    expect(r.d).toBe('M0 0L165 95L330 0');
  });
});

describe('milestones', () => {
  it('celebrate each stage once, with parts that are new', async () => {
    const { completes, milestoneOf } = await import('../src/content/milestones');
    const stages = CHALLENGES.map((c) => completes(c.id)).filter((x) => x !== null);
    expect(stages).toEqual([0, 1, 2, 3, 4, 5, 6]);
    const parts = stages.flatMap((s) => milestoneOf(s).parts);
    expect(new Set(parts).size).toBe(parts.length);
    for (const s of stages) expect(milestoneOf(s).parts.length, `stage ${s}`).toBeGreaterThan(0);
  });
});

describe('the day the database died', () => {
  it('explains that a second database is not a copy', () => {
    const c = CHALLENGES.find((x) => x.id === 'database-dies')!;
    const base = c.start();
    const design = withFacts(c, { nodes: [...base.nodes, makeNode('db', 'db2', 0, 0, {}, 'My copy')], edges: [...base.edges, { id: 'x', from: 'app', to: 'db2' }] });
    const sim = startRun(c, design, 1);
    for (let s = 0; s < 60; s++) { applyEvents(c, design, sim, s, s + 1); sim.runUntil((s + 1) * 1000); }
    const told = explain(c, design, sim.history, sim.totals(), ['success'])[0];
    expect(told.why).toContain('My copy cannot help, because it is not a copy');
    expect(told.tries[0]).toContain('set "Read replicas" to 1');
  });
});

describe('the free Wi-Fi', () => {
  it('names the old road when only the CDN has HTTPS', () => {
    const c = CHALLENGES.find((x) => x.id === 'cafe-wifi')!;
    const base = c.solution();
    const design = withFacts(c, { ...base, edges: [...base.edges, { id: 'old', from: 'name', to: 'lb' }] });
    const sim = startRun(c, design, 1);
    sim.runUntil(60_000);
    expect(judge(c, sim.totals()).filter((g) => !g.passed).map((g) => g.key)).toEqual(['stolen']);
    const told = explain(c, design, sim.history, sim.totals(), ['stolen'])[0];
    const name = (id: string) => design.nodes.find((n) => n.id === id)!.name;
    expect(told.title).toBe('One line is still not safe');
    expect(told.why).toContain(`from ${name('name')} to ${name('lb')}`);
  });
});
