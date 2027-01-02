import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  (page as Page & { errors: string[] }).errors = errors;
  // Most tests go straight to the test run. One of them answers the question first.
  await page.addInitScript(() => { if (localStorage.getItem('system-playground:asks') === null) localStorage.setItem('system-playground:asks', 'false'); });
  await page.goto('/#home');
});
test.afterEach(({ page }) => {
  expect((page as Page & { errors: string[] }).errors).toEqual([]);
});

const part = (page: Page, name: string) => page.locator('.react-flow__node').filter({ has: page.locator('.plaque strong', { hasText: name }) });
/** Puts a company in the browser before the page opens. It has solved everything before this chapter, or the whole story. */
const company = async (page: Page, now: string | null, more: Record<string, unknown> = {}) => {
  await page.evaluate(([n, extra, ids]) => {
    localStorage.setItem('system-playground:solved', JSON.stringify((ids as string[]).slice(0, n as number)));
    for (const [k, v] of Object.entries(extra as object)) localStorage.setItem(`system-playground:${k}`, JSON.stringify(v));
  }, [now ? IDS.indexOf(now) : IDS.length, more, IDS] as const);
  await page.goto('/?again#journey');
  await page.locator('.app').waitFor();
  await page.locator('.loader').waitFor({ state: 'detached' });
};
const IDS = ['static-page', 'open-the-shop', 'forgetful-server', 'bigger-server', 'growing-line', 'moving-day', 'photos', 'same-page', 'guessed-passwords', 'price-copier', 'cafe-wifi', 'slow-checkout', 'lunch-bell', 'day-and-night', 'month-end', 'machine-dies', 'in-the-dark', 'dangerous-search', 'friday-release', 'database-dies', 'wrong-button', 'master-key', 'leaked-key', 'friend-in-trouble', 'jealous-rival', 'too-many-writes', 'three-teams', 'flash-sale', 'live-driver', 'back-door', 'ransom-note', 'second-city', 'one-big-program', 'my-orders', 'opening-night', 'mango-expert', 'slow-thinker', 'made-up-price', 'first-ai-bill', 'trick-question', 'own-brain', 'club-card', 'card-gift', 'slow-pages', 'network-fees', 'card-search', 'open-vault'];
const workshop = async (page: Page, design = 'First web app') => {
  await company(page, null);
  await page.getByRole('button', { name: 'Designs' }).click();
  await page.locator('.level', { hasText: design }).click();
  await page.waitForTimeout(400);
};
const add = async (page: Page, name: string) => {
  await page.locator('.palette button', { hasText: name }).first().click();
  await page.getByRole('button', { name: 'Tidy up' }).click();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
};
const link = async (page: Page, from: string, to: string) => {
  const a = (await part(page, from).locator('.react-flow__handle-right').boundingBox())!;
  const b = (await part(page, to).locator('.react-flow__handle-left').boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, a.y + 30, { steps: 5 });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 5 });
  await page.mouse.up();
};

test('begins with a pineapple stall, and remembers everything @phone', async ({ page, isMobile }) => {
  await expect(page.getByRole('button', { name: /playground/i })).toHaveCount(0);
  await page.getByRole('button', { name: 'Start with a pineapple stall' }).first().click();
  await expect(page.locator('.intro .shop')).toContainText('every day from 6 to 11');
  await expect(page.locator('.intro .shop')).not.toContainText('Basket');
  await page.locator('#company-name').fill('Svay Srok');
  await expect(page.locator('.address')).toContainText('freepages.example/~svaysrok');
  await page.getByRole('button', { name: 'Open for business' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('.figures')).toContainText('$0a month, goal $5');
  if (isMobile) return;

  // Only the customers are there. The rest is up to the player.
  await expect(page.locator('.react-flow__node')).toHaveCount(1);
  await add(page, 'Web hosting');
  // One page needs no server, so it costs about a dollar.
  await expect(page.locator('.figures')).toContainText('$1a month, goal $5');
  await link(page, 'Customers', 'Web hosting');
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.getByText('The business grows')).toBeVisible({ timeout: 30000 });
  await page.getByRole('button', { name: 'Next: The first order' }).click();
  // The story and the goals come first, then what is new on the website.
  await expect(page.locator('.intro form h2')).toHaveText('The first order');
  await expect(page.locator('.intro .job')).toContainText('Servers cost at most');
  await expect(page.locator('.intro')).toContainText('New on your site: order button');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await page.waitForTimeout(400);
  // One new component is enough in every chapter.
  await add(page, 'App server');
  await page.reload();
  // The unfinished work is still there, and the introduction does not come back.
  await expect(page.locator('.react-flow__node')).toHaveCount(3);
  await expect(page.locator('.intro')).toHaveCount(0);
  await link(page, 'Customers', 'App server');
  await expect(page.locator('.react-flow__edge')).toHaveCount(2);
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.getByText('The business grows')).toBeVisible({ timeout: 30000 });

  await page.goto('/#home');
  await expect(page.locator('.back')).toContainText('Svay Srok is open. 120 customers');
  await page.getByRole('button', { name: 'Continue Svay Srok, chapter 3' }).first().click();
  await expect(page.locator('.intro')).toContainText('order numbers');
});

test('the owner you make on the front page is your picture in the playground @phone', async ({ page }) => {
  await page.goto('/#home');
  const pick = async (tab: string, option: string) => {
    await page.locator('.look-tabs').getByRole('button', { name: tab }).click();
    await page.locator('.look-options').getByRole('button', { name: option, exact: true }).click();
  };
  await page.locator('.look-gender').getByRole('button', { name: 'Woman', exact: true }).click();
  await pick('Hair', 'Bun');
  await pick('Clothes', 'Krama');
  await pick('Extras', 'Glasses');
  await page.locator('.look-tabs').getByRole('button', { name: 'Country' }).click();
  await page.locator('#find-country').fill('japan');
  await page.locator('.look-flags button').click();
  await expect(page.locator('.look-hello')).toContainText('こんにちは!');
  const drawn = () => page.locator('.portrait .owner-art').first().innerHTML().then((h) => h.replace(/\b(checks|face)\w+/g, ''));
  await page.getByRole('button', { name: 'Start with a pineapple stall' }).first().click();
  await expect(page.locator('.growth .shop .logo')).toHaveText('PineGo');
  await page.getByRole('button', { name: 'Open for business' }).click();
  const before = await drawn();
  await page.reload();
  expect(await drawn()).toBe(before);
  await page.locator('.owner').click();
  await page.getByRole('button', { name: 'Change your look' }).click();
  await pick('Hair', 'Curly');
  expect(await drawn()).not.toBe(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('the word for pineapple opens the playground, also when the internet is slow @phone', async ({ page }) => {
  // The playground needs two seconds to arrive, so the word waits for it.
  await page.route(/assets\/App.*\.js/, async (route) => {
    await new Promise((done) => setTimeout(done, 2000));
    await route.continue();
  });
  await page.goto('/');
  const loader = page.locator('.loader');
  await page.getByRole('button', { name: 'Start with a pineapple stall' }).first().click();
  await expect(loader).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(loader).toBeVisible();
  await expect(page.locator('.intro')).toBeVisible({ timeout: 8000 });
  await expect(loader).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/arriving/);
  // Somebody who goes back while the word is there gets the front page.
  await page.goBack();
  await expect(page.locator('.hero')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();
  await expect(loader).toBeVisible();
  await page.goBack();
  await expect(loader).toHaveCount(0);
  await expect(page.locator('.hero')).toBeVisible();
  await expect(page.locator('html')).not.toHaveClass(/arriving|playing/);
});

test('the film company is a story of its own @phone', async ({ page, isMobile }) => {
  await company(page, 'photos', { name: 'Svay Srok' });
  await page.goto('/?again#big-sites');
  if (!isMobile) await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Big sites' })).toHaveAttribute('href', '#big-sites');
  await expect(page.locator('.big-sites .next-sites')).toBeInViewport();
  await expect(page.locator('.big-site.site-netkon')).toContainText('not connected to Netflix');
  await page.getByRole('button', { name: 'Open the cinema' }).click();
  await expect(page.locator('.intro')).toContainText('Chapter 1 of 16');
  await expect(page.locator('.intro .cinema')).toContainText('NetKon');
  await page.locator('#company-name').fill('Kon Thmey');
  await page.getByRole('button', { name: 'Open for business' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (!isMobile) {
    await page.waitForTimeout(400);
    await add(page, 'Database');
    await link(page, 'App server', 'Database');
    await page.getByRole('button', { name: '8×' }).click();
    await page.getByRole('button', { name: 'Run the test' }).click();
    await expect(page.getByText('The business grows')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('.really')).toContainText('14 April 1998');
    await expect(page.locator('.really a').first()).toHaveAttribute('href', /wikipedia/);
    await page.getByRole('button', { name: 'Next: Press play' }).click();
    await expect(page.locator('.intro .year')).toHaveText('2007');
    await page.getByRole('button', { name: 'Go to work' }).click();
  }
  // The pineapple stall waits at the same place, with its own name.
  await page.locator('.owner').click();
  await page.getByRole('group', { name: 'Stories' }).getByRole('button', { name: /pineapple stall/ }).click();
  await expect(page.locator('.owner')).toHaveAttribute('aria-label', 'Your company, Svay Srok');
  await page.keyboard.press('Escape');
  await page.locator('.owner').click();
  await expect(page.getByRole('group', { name: 'Stories' }).getByRole('button', { name: /film company/ })).toContainText(isMobile ? '16 chapters' : '1 of 16 chapters');
});

test('the price list has one line for each fruit @phone', async ({ page }) => {
  await company(page, 'open-the-shop');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Website', exact: true }).first().click();
  const rows = page.locator('dialog .prices .product');
  await expect(rows).toHaveCount(2);
  for (const row of await rows.all()) {
    const name = (await row.locator('h4').boundingBox())!;
    const price = (await row.locator('strong').boundingBox())!;
    expect(name.x + name.width).toBeLessThanOrEqual(price.x);
  }
  expect((await rows.nth(1).boundingBox())!.y).toBeGreaterThan((await rows.nth(0).boundingBox())!.y);
});

test('opening the film story does not hide the pineapple story @phone', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem('system-playground:solved', '["static-page","open-the-shop","forgetful-server"]');
    localStorage.setItem('system-playground:name', '"Svay Srok"');
  });
  await page.goto('/?again#big-sites');
  await page.getByRole('button', { name: 'Open the cinema' }).click();
  await page.locator('.app').waitFor();
  await page.goto('/?back#home');
  await expect(page.getByRole('button', { name: 'Continue NetKon, chapter 1' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Continue Svay Srok, chapter 4' }).click();
  await page.locator('.app').waitFor();
  await expect(page.locator('.owner')).toContainText('Svay Srok');
  expect(await page.evaluate(() => localStorage.getItem('system-playground:solved'))).toBe('["static-page","open-the-shop","forgetful-server"]');
});

test('the big poster and the words next to it are always about the same film', async ({ page }) => {
  await page.goto('/#journey');
  await page.evaluate(() => {
    localStorage.setItem('system-playground:tale', '"netkon"');
    localStorage.setItem('system-playground:netkon:solved', '["film-by-post"]');
  });
  await page.goto('/?again#journey');
  const site = page.locator('.intro .cinema');
  await expect(site.locator('.shelf li')).toHaveCount(6);
  for (const title of ['The Lost World', 'Gertie the Dinosaur', 'The Thief of Bagdad', 'A Trip to the Moon', 'The Black Pirate', 'The Phantom of the Opera']) {
    const card = site.locator('.shelf li', { hasText: title });
    await card.getByRole('button', { name: `Watch ${title}` }).click();
    await expect(site.locator('.screen img')).toHaveAttribute('alt', `Poster: ${title}`);
    await expect(site.locator('.about-film')).toContainText(title);
    await expect(site.locator('.about-film')).toContainText(await card.locator('small').last().innerText());
  }
});

test('the end of the film story puts the design next to the real one @phone', async ({ page }) => {
  await page.goto('/#journey');
  await page.evaluate((solved) => {
    localStorage.setItem('system-playground:tale', '"netkon"');
    localStorage.setItem('system-playground:netkon:solved', JSON.stringify(solved));
  }, ['film-by-post', 'press-play', 'three-dark-days', 'many-small', 'the-monkey', 'the-long-list', 'next-door', 'sick-star', 'christmas-eve', 'same-front-page', 'mad-television', 'which-part', 'one-film-many-sizes', 'every-press', 'the-big-fight', 'what-tonight']);
  await page.goto('/?again#journey');
  await page.locator('.app').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.owner').click();
  await page.getByRole('button', { name: 'Your design and Netflix today' }).click();
  await expect(page.locator('.jobs li')).toHaveCount(9);
  await expect(page.locator('.today')).toContainText('EVCache');
  await expect(page.locator('.today')).toContainText('Build a small one yourself');
  expect(await page.evaluate(() => { const d = document.querySelector('dialog')!; return d.scrollWidth <= d.clientWidth; })).toBe(true);
});

const FRIEND_IDS = ['one-school', 'many-schools', 'same-profiles', 'first-photos', 'friends-news', 'open-door', 'say-hello', 'photo-mountain', 'the-repair', 'the-star', 'friend-map', 'all-at-once', 'far-away', 'fake-people', 'what-first', 'lost-name'];
async function friends(page: Page, solved: number) {
  await page.goto('/#journey');
  await page.evaluate((ids) => {
    localStorage.setItem('system-playground:tale', '"friendbook"');
    localStorage.setItem('system-playground:friendbook:solved', JSON.stringify(ids));
  }, FRIEND_IDS.slice(0, solved));
  await page.goto(`/?friends${solved}#journey`);
  await page.locator('.app').waitFor();
}

test('the front page opens the story of FriendBook, and keeps it apart from the others @phone', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'FriendBook' }).click();
  await page.getByRole('button', { name: 'Open the student room' }).click();
  await expect(page.locator('.intro')).toContainText('One small computer');
  await expect(page.locator('.intro .album')).toContainText('FriendBook');
  expect(await page.evaluate(() => localStorage.getItem('system-playground:tale'))).toBe('"friendbook"');
});

test('the big sites change with a click, with the keyboard and with a swipe @phone', async ({ page }) => {
  await page.goto('/#big-sites');
  const tab = (name: string) => page.getByRole('tab', { name });
  await expect(tab('NetKon')).toHaveAttribute('aria-selected', 'true');
  await tab('FriendBook').click();
  await expect(tab('FriendBook')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.site-track .site-friendbook')).toBeInViewport({ ratio: 0.2 });
  await expect(page.locator('.site-track .site-netkon')).not.toBeInViewport();
  await page.keyboard.press('ArrowLeft');
  await expect(tab('NetKon')).toHaveAttribute('aria-selected', 'true');
  await expect(tab('NetKon')).toBeFocused();
  await page.locator('.site-track').evaluate((row) => {
    row.dispatchEvent(new WheelEvent('wheel', { deltaX: 100, bubbles: true }));
    row.scrollTo({ left: row.clientWidth, behavior: 'instant' });
  });
  await expect(tab('FriendBook')).toHaveAttribute('aria-selected', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // Somebody in the middle of a story sees that one first.
  await page.evaluate(() => { localStorage.setItem('system-playground:tale', '"friendbook"'); localStorage.setItem('system-playground:friendbook:solved', '["one-school"]'); });
  await page.goto('/?again#big-sites');
  await expect(tab('FriendBook')).toHaveAttribute('aria-selected', 'true');
  await expect(tab('FriendBook')).toContainText('1 of 16 solved');
});

test('the website for friends works: write, like, follow, chat and change the order', async ({ page }) => {
  await friends(page, 15);
  const site = page.locator('.intro .album');
  await site.locator('input').fill('I found my keys');
  await site.getByRole('button', { name: 'Write it' }).click();
  await expect(site.locator('.fb-mine')).toContainText('I found my keys');
  await expect(site.locator('.fb-post').nth(1)).toContainText('Lina');
  await site.getByRole('button', { name: 'Newest first' }).click();
  await expect(site.locator('.fb-post').nth(1)).toContainText('Tom');
  await site.getByRole('button', { name: 'Follow' }).click();
  await expect(site).toContainText('2,000,001');
  await site.getByRole('button', { name: 'Answer her' }).click();
  await expect(site.locator('.fb-chat li')).toHaveCount(3);
  await site.getByRole('button', { name: 'I am safe' }).click();
  await expect(site.locator('.fb-safe')).toContainText('Your friends know now');
});

test('a setting of the friend story can be found and solves its chapter', async ({ page }) => {
  await friends(page, 7);
  await page.keyboard.press('Escape');
  await page.locator('.react-flow__node', { hasText: 'Photos' }).click();
  await page.getByLabel('Pack small files together').check();
  await expect(page.getByLabel('Pack small files together')).toBeChecked();
  await expect(page.locator('.inspector')).toContainText('At Facebook: Haystack');
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.locator('.really h4')).toHaveText('What really happened at Facebook', { timeout: 40_000 });
});

test('the end of the friend story puts the design next to the real one @phone', async ({ page }) => {
  await friends(page, 16);
  await page.keyboard.press('Escape');
  await page.locator('.owner').click();
  await page.getByRole('button', { name: 'Your design and Facebook today' }).click();
  await expect(page.locator('.jobs li')).toHaveCount(9);
  await expect(page.locator('.today')).toContainText('Haystack');
  await expect(page.locator('.today')).toContainText('not connected to Facebook');
  expect(await page.evaluate(() => { const d = document.querySelector('dialog')!; return d.scrollWidth <= d.clientWidth; })).toBe(true);
});

const RIDE_IDS = ['press-the-button', 'lost-notebook', 'moving-dots', 'same-driver', 'the-rain', 'price-of-rain', 'paid-twice', 'slow-friday', 'every-trip', 'lights-out', 'are-you-there', 'midnight', 'too-many-dots', 'ghost-rides', 'how-long'];
async function rides(page: Page, solved: number) {
  await page.goto('/#journey');
  await page.evaluate((ids) => {
    localStorage.setItem('system-playground:tale', '"dopme"');
    localStorage.setItem('system-playground:dopme:solved', JSON.stringify(ids));
  }, RIDE_IDS.slice(0, solved));
  await page.goto(`/?rides${solved}#journey`);
  await page.locator('.app').waitFor();
}

test('the front page opens the story of DopMe, and keeps it apart from the others @phone', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'DopMe' }).click();
  await expect(page.locator('.site-track .site-dopme')).toBeInViewport({ ratio: 0.2 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Start the motorbike' }).click();
  await expect(page.locator('.intro .taxi')).toContainText('DopMe');
  expect(await page.evaluate(() => localStorage.getItem('system-playground:tale'))).toBe('"dopme"');
});

test('the motorbike taxi app works: ask for a ride, see the driver, pay once, find the umbrella', async ({ page }) => {
  await rides(page, 6);
  const site = page.locator('.intro .taxi');
  await site.getByRole('button', { name: 'Bring me home' }).click();
  await expect(site.getByRole('status')).toContainText('Mister Vuthy is on his way');
  await site.getByRole('button', { name: /^Pay \$/ }).click();
  await expect(site.getByRole('button', { name: 'Paid, once' })).toBeDisabled();
  await rides(page, 14);
  await site.getByRole('button', { name: /^Tuk-tuk/ }).click();
  await expect(site.locator('.tx-price')).toContainText('$1.87');
  await site.getByRole('button', { name: 'I lost my umbrella' }).click();
  await expect(site.getByRole('button', { name: 'We found it. It is green.' })).toBeVisible();
});

test('a setting of the taxi story can be found and solves its chapter', async ({ page }) => {
  await rides(page, 3);
  await page.keyboard.press('Escape');
  await page.locator('.react-flow__node', { hasText: 'App server' }).click();
  await page.getByLabel('Hold the driver first').check();
  await expect(page.locator('.inspector')).toContainText('At Uber:');
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.locator('.really h4')).toHaveText('What really happened at Uber', { timeout: 30_000 });
});

test('the end of the taxi story puts the design next to the real one @phone', async ({ page }) => {
  await rides(page, 15);
  await page.keyboard.press('Escape');
  await page.locator('.owner').click();
  await page.getByRole('button', { name: 'Your design and Uber today' }).click();
  await expect(page.locator('.today')).toContainText('not connected to Uber');
  expect(await page.evaluate(() => { const d = document.querySelector('dialog')!; return d.scrollWidth <= d.clientWidth; })).toBe(true);
});

const LETTER_IDS = ['first-letter', 'phone-was-off', 'ring-ring', 'who-is-here', 'anything-new', 'in-the-lift', 'wrong-order', 'baby-photo', 'sixty-uncles', 'million-lines', 'burning-room', 'all-come-back', 'big-channel', 'nobody-reads', 'the-rumour', 'the-prince'];
async function letters(page: Page, solved: number) {
  await page.goto('/#journey');
  await page.evaluate((ids) => {
    localStorage.setItem('system-playground:tale', '"letterbox"');
    localStorage.setItem('system-playground:letterbox:solved', JSON.stringify(ids));
  }, LETTER_IDS.slice(0, solved));
  await page.goto(`/?letters${solved}#journey`);
  await page.locator('.app').waitFor();
}

test('the front page opens the story of LetterBox, and keeps it apart from the others @phone', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'LetterBox' }).click();
  await expect(page.locator('.site-track .site-letterbox')).toBeInViewport({ ratio: 0.2 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Write the first letter' }).click();
  await expect(page.locator('.intro .letters')).toContainText('Grandmother');
  expect(await page.evaluate(() => localStorage.getItem('system-playground:tale'))).toBe('"letterbox"');
});

test('the app for messages works: write, get an answer, see the photos, block the prince', async ({ page }) => {
  await letters(page, 15);
  const site = page.locator('.intro .letters');
  await site.getByRole('button', { name: 'Block the prince' }).click();
  await expect(site.locator('.lt-rooms')).not.toContainText('Prince');
  await site.getByLabel('Your letter').fill('I ate two times');
  await site.getByRole('button', { name: 'Send', exact: true }).click();
  const mine = site.locator('.lt-mine', { hasText: 'I ate two times' });
  await expect(mine).toContainText('Her phone has it');
  await expect(mine.locator('xpath=following-sibling::li')).toHaveCount(1);
  await site.getByRole('button', { name: 'See all 40 photos' }).click();
  await expect(site.locator('.lt-photo')).toContainText('Photo 2 of 40');
  await site.getByRole('button', { name: /All my uncles/ }).click();
  await expect(site.locator('.lt-list li')).toHaveCount(4);
});

test('settings of the message story can be found and solve its chapters', async ({ page }) => {
  await letters(page, 5);
  await page.keyboard.press('Escape');
  await page.locator('.react-flow__node', { hasText: 'App server' }).click();
  await page.getByLabel('Wait until the phone says "I have it"').check();
  await expect(page.locator('.inspector')).toContainText('At WhatsApp:');
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.locator('.really h4')).toHaveText('What really happened at WhatsApp', { timeout: 40_000 });
});

test('the end of the message story puts the design next to the real one @phone', async ({ page }) => {
  await letters(page, 16);
  await page.keyboard.press('Escape');
  await page.locator('.owner').click();
  await page.getByRole('button', { name: 'Your design and WhatsApp today' }).click();
  await expect(page.locator('.jobs li')).toHaveCount(9);
  await expect(page.locator('.today')).toContainText('not connected to WhatsApp');
  expect(await page.evaluate(() => { const d = document.querySelector('dialog')!; return d.scrollWidth <= d.clientWidth; })).toBe(true);
});

test('the video box and the monkey are only in the film story', async ({ page }) => {
  await company(page, 'photos');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await expect(page.locator('.palette button', { hasText: 'CDN' })).toHaveCount(1);
  await expect(page.locator('.palette button', { hasText: 'Video box' })).toHaveCount(0);
  await expect(page.locator('.palette button', { hasText: 'Chaos monkey' })).toHaveCount(0);
});

test('a save code brings the company to another browser', async ({ page, browser }) => {
  await company(page, 'cafe-wifi', { name: 'Svay Srok', profits: { 'price-copier': 6835 } });
  await page.keyboard.press('Escape');
  await page.locator('.owner').click();
  const code = await page.locator('#save-code').inputValue();
  const other = await (await browser.newContext()).newPage();
  await other.goto(new URL('/#journey', page.url()).href);
  await other.locator('.app').waitFor();
  await other.keyboard.press('Escape');
  await other.locator('.owner').click();
  await other.locator('#load-code').fill('nonsense');
  await other.locator('.saving form button').click();
  await expect(other.locator('.error')).toBeVisible();
  await other.locator('#load-code').fill(code);
  await other.locator('.saving form button').click();
  await expect(other.locator('.owner')).toContainText('Svay Srok$6,835 a month');
  await other.context().close();
});

test('chapters open one after another, unless you ask for all of them', async ({ page }) => {
  await company(page, 'moving-day');
  await page.keyboard.press('Escape');
  await page.locator('.owner').click();
  await expect(page.getByRole('button', { name: /The jealous rival/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Open every chapter' }).click();
  await page.getByRole('button', { name: /The jealous rival/ }).click();
  await expect(page.locator('.intro')).toContainText('lowest price promise');
  // The page scrolls to its newest feature by itself.
  await expect(page.locator('.shop .new')).toBeInViewport();
  await expect(page.locator('html')).toHaveClass(/night/);
});

test('the workshop opens after the last chapter', async ({ page }) => {
  await workshop(page, 'Online shop');
  await expect(part(page, 'Shoppers')).toBeVisible();
  await expect(page.locator('.figures')).toContainText(/Traffic\d{3}/, { timeout: 8000 });
});

test('refuses a connection that makes no sense, and says why', async ({ page }) => {
  await workshop(page);
  await link(page, 'Users', 'Database');
  await expect(page.locator('.toast')).toContainText('Put an app server in between');
  await expect(page.locator('.react-flow__edge')).toHaveCount(2);
});

test('adds, edits, copies, removes, undoes and tidies up', async ({ page }) => {
  await workshop(page);
  await page.locator('.palette button', { hasText: 'Remembers recent' }).click();
  await expect(page.locator('.react-flow__node')).toHaveCount(4);
  await part(page, 'App server').click();
  await page.locator('#connect-to').selectOption({ label: 'Cache' });
  await expect(page.locator('.react-flow__edge')).toHaveCount(3);
  await page.locator('#set-copies').fill('99');
  await page.locator('#set-copies').press('Enter');
  await expect(page.locator('#set-copies')).toHaveValue('12');
  await page.locator('#part-name').fill('Kitchen');
  await expect(part(page, 'Kitchen')).toBeVisible();
  await page.getByRole('button', { name: 'Copy', exact: true }).click();
  await expect(page.locator('.react-flow__node')).toHaveCount(5);
  await page.locator('.dock').click();
  await page.keyboard.press('Delete');
  await expect(page.locator('.react-flow__node')).toHaveCount(4);
  await page.keyboard.press('Control+z');
  await expect(page.locator('.react-flow__node')).toHaveCount(5);
  await page.keyboard.press('Control+Shift+z');
  await expect(page.locator('.react-flow__node')).toHaveCount(4);
  await page.getByRole('button', { name: 'Tidy up' }).click();
  await page.reload();
  await expect(part(page, 'Kitchen')).toBeVisible();
});

test('drags a part from the list, and parts snap to the floor', async ({ page }) => {
  await workshop(page);
  await page.locator('.palette button', { hasText: 'Holds work' }).dragTo(page.locator('.canvas'), { targetPosition: { x: 330, y: 110 } });
  await expect(page.locator('.react-flow__node')).toHaveCount(4);
  const node = part(page, 'Queue');
  const before = (await node.boundingBox())!;
  await page.mouse.move(before.x + 80, before.y + 60);
  await page.mouse.down();
  await page.mouse.move(before.x + 330, before.y + 70, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await node.boundingBox())!.x - before.x).toBeGreaterThan(100);
  const where = await page.evaluate(() => JSON.parse(localStorage.getItem('system-playground:lab')!).nodes.map((n: { x: number }) => n.x % 165));
  expect(where.every((x: number) => x === 0)).toBe(true);
});

test('breaking a part shows up, and repairing it helps', async ({ page }) => {
  await workshop(page, 'Online shop');
  await part(page, 'Shop server').click();
  await page.getByRole('button', { name: 'Turn all off' }).click();
  await expect(page.locator('.inspector .badge')).toHaveText('Down', { timeout: 8000 });
  await page.getByRole('button', { name: 'Repair it' }).click();
  await expect(page.locator('.inspector .badge')).not.toHaveText('Down', { timeout: 8000 });
});

test('finds the limit of a design', async ({ page }) => {
  await workshop(page);
  await page.getByRole('button', { name: 'Find the limit' }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.locator('.limit-result')).toContainText('It handles about', { timeout: 40000 });
});

test('settings open over the floor on a phone @phone', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await company(page, 'growing-line');
  await page.getByRole('button', { name: 'Go to work' }).tap();
  await page.waitForTimeout(500);
  await part(page, 'Database').tap();
  await expect(page.locator('.side.open .inspector')).toBeVisible();
  await page.locator('.sheet-close').tap();
  await expect(page.locator('.side.open')).toHaveCount(0);
});

test('the front page shows a live system @phone', async ({ page }) => {
  await page.locator('#crowd').fill('1000');
  await expect(page.locator('.dare strong')).toHaveText(/people see an error|It is down/, { timeout: 15000 });
  await expect(page.locator('.hero .says').filter({ hasText: /so hot|need a break/ })).toBeVisible({ timeout: 15000 });
  await page.locator('#crowd').fill('400');
  await expect(page.locator('.hero .says').filter({ hasText: 'You are the machine.' })).toBeVisible({ timeout: 40000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('on the front page, each attack needs its own defence @phone', async ({ page }) => {
  await page.goto('/?again#security');
  const number = async () => Number((await page.locator('.served b').innerText()).replace(/[%,]/g, ''));
  const wall = page.locator('.security');
  await expect.poll(number, { timeout: 15000 }).toBeLessThan(60);
  await page.locator('#defence-https').check();
  await expect(page.locator('.attack-verdict')).toContainText('does not stop this attack');
  await page.locator('#defence-firewall').check();
  await expect.poll(number, { timeout: 15000 }).toBeGreaterThan(90);
  await expect(wall).toHaveClass(/safe/);

  await page.locator('.attacks button', { hasText: 'SQL injection' }).click();
  await expect(wall).not.toHaveClass(/safe/);
  await expect(page.locator('.served')).toContainText('your data was read');
  await page.locator('#defence-safeQueries').check();
  await page.waitForTimeout(2500);
  expect(await number()).toBe(0);
  await expect(page.locator('.attack-verdict')).toContainText('chapter 18');
  for (const id of ['twoStep', 'private', 'guard']) await page.locator(`#defence-${id}`).check();
  await expect(page.locator('.security-head')).toContainText('All six are stopped');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('an attacker finds the front door, and safe queries stop a data thief', async ({ page }) => {
  await workshop(page);
  await part(page, 'App server').click();
  await page.locator('#set-safeQueries').uncheck();
  await page.locator('.palette button', { hasText: 'Attacker' }).click();
  await expect(page.locator('.react-flow__edge')).toHaveCount(3);
  await page.locator('#set-attack').selectOption('inject');
  await expect(page.locator('.verdict')).toContainText('Your data is being stolen', { timeout: 10000 });
  await part(page, 'App server').click();
  await page.locator('#set-safeQueries').check();
  await page.keyboard.press('Escape');
  await expect(page.locator('.verdict')).not.toContainText('Your data is being stolen', { timeout: 20000 });
});

test('in the story, an attacker cannot simply be removed', async ({ page }) => {
  await company(page, 'guessed-passwords');
  await expect(page.locator('.intro')).toContainText('customer accounts');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await part(page, 'Password thief').click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('belongs to the story');
  await expect(part(page, 'Password thief')).toBeVisible();
});

test('sends security headers', async ({ request }) => {
  const headers = (await request.get('/')).headers();
  expect(headers['content-security-policy']).toContain("script-src 'self'");
  expect(headers['x-content-type-options']).toBe('nosniff');
});

test('the website can be used, and shows what the system does to customers', async ({ page }) => {
  await company(page, 'dangerous-search');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await page.getByRole('button', { name: 'Website', exact: true }).click();
  const shop = page.locator('.visit .shop');
  await shop.getByLabel('Search the shop').fill('dragon');
  await expect(shop.locator('.product')).toHaveCount(1);
  await shop.getByRole('button', { name: 'Add Dragon fruit' }).click();
  await shop.getByRole('button', { name: /Basket/ }).click();
  await shop.getByRole('button', { name: 'Pay $1.60' }).click();
  await expect(shop.getByText('Thank you!')).toBeVisible();
  await page.keyboard.press('Escape');

  // In the food blogger chapter the page is on web hosting, so it stays up while the server loses orders.
  await page.goto('/?reset#home');
  await page.evaluate(() => localStorage.clear());
  await company(page, 'growing-line');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await page.getByRole('button', { name: 'Website', exact: true }).click();
  await expect(page.locator('.visit > p')).toContainText(/the page loads, but \d+ of 100 orders fail/, { timeout: 20000 });
  await expect(shop.locator('.broken')).toHaveCount(0);

  // Without web hosting there is no page at all.
  await page.goto('/?reset#home');
  await page.evaluate(() => localStorage.clear());
  await company(page, 'static-page');
  await page.getByRole('button', { name: 'Open for business' }).click();
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await page.getByRole('button', { name: 'Website', exact: true }).click();
  await expect(shop.locator('.broken')).toBeVisible({ timeout: 20000 });
});

test('every chapter points at its new feature on the website', async ({ page }) => {
  test.setTimeout(300000);
  for (const id of IDS) {
    await page.goto('/?reset#home');
    await page.evaluate(() => localStorage.clear());
    await company(page, id);
    await expect(page.locator('.shop .new'), id).toHaveCount(1);
    await expect(page.locator('.shop .new'), id).toBeInViewport({ ratio: 0.3 });
  }
});

test('every panel can be hidden and brought back, and stays that way', async ({ page }) => {
  await company(page, 'growing-line');
  await page.getByRole('button', { name: 'Go to work' }).click();
  const width = async () => (await page.locator('.canvas').boundingBox())!.width;
  const before = await width();
  await page.getByRole('button', { name: 'Hide parts' }).click();
  await page.getByRole('button', { name: 'Hide story and goals' }).click();
  await page.getByRole('button', { name: 'Hide problems' }).click();
  await page.getByRole('button', { name: 'Make the numbers smaller' }).click();
  expect(await width()).toBeGreaterThan(before + 400);
  await expect(page.locator('.charts')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.palette')).toHaveCount(0);
  await expect(page.locator('.mission')).toHaveCount(0);

  // Settings and results still appear when they are needed.
  await part(page, 'App server').click();
  await expect(page.locator('.inspector')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.side')).toBeHidden();
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.getByText('Not there yet')).toBeVisible({ timeout: 30000 });

  await page.getByRole('button', { name: 'Show parts' }).click();
  await expect(page.locator('.palette')).toBeVisible();
  await page.getByRole('button', { name: 'View', exact: true }).click();
  await page.locator('#view-numbers').check();
  await expect(page.locator('.charts')).toBeVisible();
});

test('says clearly what is happening, next to the goals', async ({ page }) => {
  await company(page, 'growing-line');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await expect(page.locator('.verdict h2')).toHaveText('Ready to test');
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.locator('.verdict.bad')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.figures .missed').first()).toContainText('goal 99%');
});

test('on a phone the floor stays free, and the story is one tap away @phone', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await company(page, 'growing-line');
  await page.getByRole('button', { name: 'Go to work' }).tap();
  await expect(page.locator('.mission')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show story and goals' }).tap();
  await expect(page.locator('.mission')).toBeVisible();
  await page.getByRole('button', { name: 'Hide story and goals' }).tap();
  await expect(page.locator('.mission')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('moves the private servers behind the wall, on the network map', async ({ page }) => {
  await company(page, 'back-door');
  await expect(page.locator('.intro')).toContainText('partner portal');
  await page.getByRole('button', { name: 'Go to work' }).click();
  const open = await page.locator('.network-map polygon.public').count();
  const closed = await page.locator('.network-map polygon.private').count();
  await part(page, 'App server').click();
  await page.locator('#set-private').check();
  await expect(page.locator('.network-map polygon.private')).toHaveCount(closed + 1);
  await expect(page.locator('.network-map polygon.public')).toHaveCount(open - 1);
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.locator('.verdict')).toContainText('App server cannot reach Map service', { timeout: 15000 });
  await page.getByRole('button', { name: 'View', exact: true }).click();
  await page.locator('#view-network').uncheck();
  await expect(page.locator('.network-map')).toHaveCount(0);
});

test('customers always start from the name of the shop', async ({ page }) => {
  await company(page, 'photos');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await part(page, 'Your name (DNS)').click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('only know your name');
  await expect(part(page, 'Your name (DNS)')).toBeVisible();
});

test('says exactly why a chapter fails when the database is gone', async ({ page }) => {
  await company(page, 'bigger-server');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await part(page, 'Database').click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  // Nothing is said before the test.
  await expect(part(page, 'App server')).toContainText('Not started');
  await expect(page.locator('.verdict h2')).toHaveText('Ready to test');
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(part(page, 'App server')).toContainText('No database');
  await expect(page.locator('.verdict h2')).toHaveText('App server has no database', { timeout: 10000 });
  await expect(page.locator('.reasons')).toContainText('nowhere to look up a price, and nowhere to keep an order', { timeout: 40000 });
  await expect(page.locator('.served')).toContainText('100% failed');
  // The reason is always there. What to do about it is only told on request.
  await expect(page.locator('.reasons')).not.toContainText('Add a database');
  await page.locator('.reasons').getByRole('button', { name: 'Give me a tip' }).first().click();
  await expect(page.locator('.reasons')).toContainText('Add a database');
});

test('the list of parts uses the names from the story', async ({ page }) => {
  await company(page, 'open-the-shop');
  await page.getByRole('button', { name: 'Go to work' }).click();
  const hosting = page.locator('.palette button', { hasText: 'Web hosting' });
  await expect(hosting).toBeInViewport({ ratio: 1 });
  await part(page, 'Web hosting').click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(part(page, 'Web hosting')).toHaveCount(0);
  await hosting.click();
  await expect(part(page, 'Web hosting')).toHaveCount(1);
});

test('dots follow their road when a part moves after the test', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await company(page, 'growing-line');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.locator('.mission')).toContainText('Not there yet', { timeout: 40000 });
  // The largest distance between a dot and the road it belongs to.
  const astray = () => page.evaluate(() => Math.max(...[...document.querySelectorAll('.react-flow__edge')].flatMap((edge) => {
    const road = edge.querySelector<SVGPathElement>('path[stroke="none"]')!;
    const points = Array.from({ length: 400 }, (_, i) => road.getPointAtLength((i / 399) * road.getTotalLength()));
    return [...edge.querySelectorAll<SVGCircleElement>('.dots circle')].filter((c) => c.style.display !== 'none')
      .map((c) => Math.min(...points.map((p) => Math.hypot(p.x - Number(c.getAttribute('cx')), p.y - Number(c.getAttribute('cy'))))));
  })));
  expect(await astray()).toBeLessThan(3);
  const node = part(page, 'Web hosting');
  await expect(page.locator('.dots circle:visible').first()).toBeVisible();
  const before = (await node.boundingBox())!;
  await page.mouse.move(before.x + before.width / 2, before.y + 50);
  await page.mouse.down();
  await page.mouse.move(before.x + 330, before.y + 40, { steps: 6 });
  // While it is dragged, and after it is dropped.
  await expect.poll(astray).toBeLessThan(3);
  await page.mouse.up();
  await page.waitForTimeout(300);
  expect(Math.abs((await node.boundingBox())!.x - before.x)).toBeGreaterThan(40);
  expect(await astray()).toBeLessThan(3);
});

test('a part on top of a selected road can still be clicked', async ({ page }) => {
  await company(page, 'growing-line');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await page.locator('.palette button', { hasText: 'Load balancer' }).click();
  await part(page, 'Customers').click();
  await part(page, 'Load balancer').click({ timeout: 3000 });
  await expect(page.locator('#part-name')).toHaveValue('Load balancer');
});

test('the assistant on the website answers, speaks Khmer and takes a spoken order', async ({ page }) => {
  await company(page, 'own-brain');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await page.getByRole('button', { name: 'Website', exact: true }).click();
  const talk = page.locator('.talk');
  await page.locator('.expert input').fill('How much is it?');
  await page.locator('.expert').getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(talk).toContainText('$1.20 a kilo');
  await expect(talk).toContainText('Price list, this morning');
  await page.getByRole('button', { name: 'Say your order' }).click();
  await expect(talk).toContainText('Two kilos of honey pineapple are in your basket');
  await expect(page.locator('.basket em')).toHaveText('2');
  await page.getByRole('button', { name: 'ខ្មែរ' }).click();
  await expect(page.locator('.expert h3')).toHaveText('សួរអ្នកជំនាញម្នាស់');
});

test('the assistant needs a model, and on a bad day a server of its own', async ({ page }) => {
  await company(page, 'mango-expert');
  await expect(page.locator('.intro')).toContainText('pineapple expert');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await page.locator('#find-part').fill('answers questions');
  await expect(page.locator('.palette button', { hasText: 'AI model' })).toBeInViewport({ ratio: 1 });
  await add(page, 'AI model');
  await part(page, 'NAT gateway').click();
  await page.locator('#connect-to').selectOption({ label: 'AI model' });
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.getByText('The business grows')).toBeVisible({ timeout: 40000 });
  await page.getByRole('button', { name: 'Next: The slow thinker' }).click();
  await page.getByRole('button', { name: 'Go to work' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.locator('.reasons')).toContainText('App server is stuck waiting for AI model', { timeout: 40000 });
  await page.locator('.reasons').getByRole('button', { name: 'Give me a tip' }).first().click();
  await expect(page.locator('.reasons')).toContainText('Give the questions a server of their own');
});

test('a finished company keeps its workshop when new chapters arrive', async ({ page }) => {
  await company(page, 'mango-expert');
  await page.keyboard.press('Escape');
  await page.locator('.owner').click();
  await expect(page.getByRole('button', { name: 'Continue: Ask the pineapple expert' })).toBeVisible();
  await page.getByRole('button', { name: 'Open your workshop' }).click();
  await expect(page.getByRole('button', { name: 'Designs' })).toBeVisible();
});

test('without monitoring there is nothing to see', async ({ page }) => {
  await company(page, 'in-the-dark');
  await expect(page.locator('.intro')).toContainText('shop status');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await expect(page.locator('.verdict h2')).toHaveText('You are working in the dark');
  await expect(page.locator('.figures')).toContainText('nobody knows');
  await expect(part(page, 'App server')).toContainText('No numbers');
  await page.locator('.palette button', { hasText: 'Monitoring' }).click();
  await page.locator('#connect-to').selectOption({ label: 'App server' });
  await expect(page.locator('.figures')).toContainText('goal 80%');
  await page.locator('input[type=range]#set-alertAfter, #set-alertAfter').first().fill('3');
  await page.keyboard.press('Tab');
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.getByText('The business grows')).toBeVisible({ timeout: 40000 });
});

test('what you built stays, from chapter to chapter @phone', async ({ page, isMobile }) => {
  await company(page, 'bigger-server', { asks: false });
  // Nobody played chapter 2 in this browser, and the game says so.
  await expect(page.locator('.intro')).toContainText('These parts are from our design, not yours');
  // The words that are new get a small explanation.
  await expect(page.locator('.intro .new-words')).toContainText('one question from a phone');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await expect(page.locator('.react-flow__node')).toHaveCount(4);
  await part(page, 'App server').click();
  await page.locator('#part-name').fill('Kitchen computer');
  await page.locator('#set-slots').fill('25');
  await page.locator('#set-slots').press('Enter');
  if (isMobile) await page.locator('.sheet-close').tap();
  else await page.keyboard.press('Escape');
  if (!isMobile) await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.getByText('The business grows')).toBeVisible({ timeout: 30000 });
  await page.getByRole('button', { name: 'Next: The food blogger' }).click();
  await page.getByRole('button', { name: 'Go to work' }).click();
  await expect(part(page, 'Kitchen computer')).toHaveCount(1);

  // Going back and building something else changes the next chapter too, even when it was open before.
  if (isMobile) return;
  await page.locator('.owner').click();
  await page.getByRole('button', { name: /Is it ready yet/ }).click();
  await part(page, 'Kitchen computer').click();
  await page.locator('#part-name').fill('Blue computer');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await page.getByRole('button', { name: 'Next: The food blogger' }).click({ timeout: 30000 });
  await expect(page.locator('.intro')).toContainText('Everything you built is still here');
  await expect(page.locator('.intro')).toContainText('older work in this chapter');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await expect(part(page, 'Blue computer')).toHaveCount(1);
  await page.keyboard.press('Control+z');
  await expect(part(page, 'Kitchen computer')).toHaveCount(1);
});

test('every milestone can be celebrated again @phone', async ({ page }) => {
  await company(page, 'moving-day', { name: 'Svay Srok' });
  await page.keyboard.press('Escape');
  await page.locator('.owner').click();
  // Only the stage that is finished has a party.
  await expect(page.getByRole('button', { name: 'See the celebration' })).toHaveCount(1);
  await page.getByRole('button', { name: 'See the celebration' }).click();
  await expect(page.getByRole('heading', { name: 'Congratulations, Svay Srok!' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Next: A name that people remember' }).click();
  await expect(page.locator('.party')).toHaveCount(0);
});

test('the chapter about the name begins with the design of the day before, and the player finds the rest', async ({ page }) => {
  await company(page, 'moving-day');
  await page.getByRole('button', { name: 'Go to work' }).click();
  // The same four roads, the same parts, and nothing new.
  await expect(page.locator('.react-flow__node')).toHaveCount(5);
  await expect(page.locator('.react-flow__edge')).toHaveCount(4);
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.locator('.reasons')).toContainText('Customers still use the old address', { timeout: 40000 });
  await page.getByRole('button', { name: 'Change the design' }).click();
  await page.locator('.palette button').filter({ hasText: /^DNS/ }).click();
  await page.keyboard.press('Escape');
  await part(page, 'Customers').click();
  await page.locator('#connect-to').selectOption({ label: 'DNS' });
  await expect(page.locator('.react-flow__edge')).toHaveCount(5);
  // Only the name is missing. The server is the same one as before.
  for (const to of ['Web hosting', 'Load balancer']) {
    await part(page, 'DNS').click();
    await page.locator('#connect-to').selectOption({ label: to });
  }
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Run the test|Test again/ }).click();
  await expect(page.getByText('The business grows')).toBeVisible({ timeout: 40000 });
});

test('there are many security parts, and one of them stops the listener', async ({ page }) => {
  await company(page, 'cafe-wifi');
  await page.getByRole('button', { name: 'Go to work' }).click();
  const security = page.locator('.palette section', { has: page.getByRole('heading', { name: 'Security', exact: true }) });
  await expect(security.getByRole('button')).toHaveCount(8);
  await security.getByRole('button', { name: /Certificate manager/ }).click();
  await page.locator('#connect-to').selectOption({ label: 'CDN' });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.locator('.results')).toBeVisible({ timeout: 40000 });
  await expect(page.locator('.results .miss')).toHaveCount(0);
});

test('a server reaches the blockchain through a node', async ({ page }) => {
  await company(page, 'club-card');
  await expect(page.locator('.intro')).toContainText('club card');
  await expect(page.locator('.intro .overnight')).toContainText('New today: Blockchain');
  await page.getByRole('button', { name: 'Go to work' }).click();
  const web3 = page.locator('.palette section', { has: page.getByRole('heading', { name: 'Web3', exact: true }) });
  await expect(web3.getByRole('button')).toHaveCount(5);
  await web3.getByRole('button', { name: /Blockchain node/ }).click();
  await page.locator('#connect-to').selectOption({ label: 'Blockchain' });
  await page.keyboard.press('Escape');
  await part(page, 'App server').click();
  await page.locator('#connect-to').selectOption({ label: 'Blockchain node' });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.locator('.results')).toBeVisible({ timeout: 80000 });
  await expect(page.locator('.results .miss')).toHaveCount(0);
});

test('a technical word explains itself', async ({ page }) => {
  await company(page, 'photos');
  await page.getByRole('button', { name: 'Go to work' }).click();
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /hint/ }).click();
  const word = page.locator('.hints .term', { hasText: 'CDN' }).first();
  await word.click();
  await expect(page.locator('.hints .meaning')).toContainText('keeps copies of your files');
  await word.click();
  await expect(page.locator('.hints .meaning')).toHaveCount(0);
});

test('roads say what they carry', async ({ page }) => {
  await company(page, 'growing-line');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await expect(page.locator('.carries', { hasText: 'pages, photos' })).toBeVisible();
  await expect(page.locator('.carries', { hasText: 'prices, orders' })).toBeVisible();
});

test('the secret store has to reach every part, and then the leaked key is dead', async ({ page }) => {
  await company(page, 'leaked-key');
  await expect(page.locator('.intro')).toContainText('deal for other websites');
  await expect(page.locator('.shop .widget.new')).toBeVisible();
  await page.getByRole('button', { name: 'Go to work' }).click();
  await page.waitForTimeout(400);
  await add(page, 'Secret store');
  const give = async (to: string) => {
    await part(page, 'Secret store').click();
    await page.locator('#connect-to').selectOption({ label: to });
  };
  await give('App server');
  await give('Invoice function');
  await page.locator('#set-every').fill('5');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.locator('.verdict')).toContainText('Your secret key is being used', { timeout: 30000 });
  await expect(page.getByText('Not there yet')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('.aside')).toContainText('Payment worker still uses the old one');
  await page.getByRole('button', { name: 'Change the design' }).click();
  await give('Payment worker');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Run the test|Test again/ }).click();
  await expect(page.getByText('The business grows')).toBeVisible({ timeout: 30000 });
});

test('locked copies and a closed door beat the ransom', async ({ page }) => {
  await company(page, 'ransom-note');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await part(page, 'Backup').click();
  await page.locator('#set-locked').check();
  await part(page, 'Database').first().click();
  await page.locator('#set-private').check();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.getByText('The business grows')).toBeVisible({ timeout: 30000 });
});

test('guesses first, then compares with other designs', async ({ page }) => {
  await company(page, 'growing-line', { asks: true });
  await page.getByRole('button', { name: 'Go to work' }).click();
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.getByRole('heading', { name: 'What will go wrong first?' })).toBeVisible();
  await page.locator('.guess-options button', { hasText: 'App server' }).click();
  await expect(page.locator('.guessed.right')).toContainText('That was right', { timeout: 30000 });
  // The question comes once in each chapter.
  await page.getByRole('button', { name: 'Test again' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('Not there yet')).toBeVisible({ timeout: 30000 });
  for (let i = 0; i < 9 && !(await page.getByRole('button', { name: 'Show a solution' }).count()); i++) {
    const change = page.getByRole('button', { name: 'Change the design' });
    if (await change.count()) await change.click();
    await page.getByRole('button', { name: /hint/ }).click();
  }
  await page.getByRole('button', { name: 'Show a solution' }).click();
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  // The food blogger is the last chapter of the market stall, so there is a party first.
  await expect(page.locator('.party')).toContainText('Your market stall is now a small shop', { timeout: 30000 });
  await expect(page.locator('.party')).toContainText('Load balancer');
  await page.getByRole('button', { name: 'Stay here' }).click();
  await expect(page.locator('.compare')).toContainText('Cheapest we know');
  await page.locator('.owner').click();
  await expect(page.locator('.figures-row')).toContainText('1 of 1');
});

test('a part can be found by the name of a product', async ({ page }) => {
  await company(page, 'same-page');
  await page.getByRole('button', { name: 'Go to work' }).click();
  await page.locator('#find-part').fill('redis');
  await expect(page.locator('.palette button:has(.part-art), .palette section button')).toHaveCount(1);
  await expect(page.locator('.palette section')).toContainText('Such as Redis');
  await page.locator('.palette section button').click();
  await expect(page.locator('.at-work')).toContainText('Memcached');
});

test('on a phone every part, the guide and the load test are within reach @phone', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await company(page, 'growing-line');
  await page.getByRole('button', { name: 'Go to work' }).tap();
  await page.getByRole('button', { name: 'All parts' }).tap();
  await page.getByPlaceholder('Find a part').fill('redis');
  await page.locator('.palette.open section button').filter({ hasText: 'Cache' }).tap();
  await expect(page.locator('.palette.open')).toHaveCount(0);
  await expect(part(page, 'Cache')).toBeVisible();
  if (await page.locator('.side.open').count()) await page.locator('.sheet-close').tap();
  await page.getByRole('button', { name: 'View', exact: true }).tap();
  const menu = await page.locator('.view-menu').boundingBox();
  expect(menu!.x).toBeGreaterThanOrEqual(0);
  expect(menu!.x + menu!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.locator('.view-menu').getByRole('button', { name: 'Guide' }).tap();
  await expect(page.locator('dialog[open]')).toBeVisible();
});

test('a phone on its side keeps room for the floor @phone', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.setViewportSize({ width: 844, height: 390 });
  await company(page, 'growing-line');
  await page.getByRole('button', { name: 'Go to work' }).tap();
  for (const [width, height] of [[667, 375], [844, 390], [932, 430]]) {
    await page.setViewportSize({ width, height });
    const floor = await page.locator('main').boundingBox();
    expect(floor!.height).toBeGreaterThan(height * 0.8);
    expect(floor!.width).toBeGreaterThan(width * 0.5);
    await expect(page.getByRole('button', { name: 'Run the test' })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('search engines find text, a title and a picture without running anything', async ({ request }) => {
  for (const [path, words] of [['/', ['Break', 'The food blogger', 'Then someone attacks']], ['/system-design-words/', ['Load balancer', 'When to use it', 'Cascading failure']]] as const) {
    const html = await (await request.get(path)).text();
    for (const w of words) expect(html).toContain(w);
    expect(html.match(/<h1/g)).toHaveLength(1);
    const title = html.match(/<title>(.*?)<\/title>/)![1];
    const about = html.match(/<meta name="description" content="(.*?)"/)![1];
    expect(title.length).toBeLessThan(65);
    expect(about.length).toBeGreaterThan(70);
    expect(about.length).toBeLessThan(170);
    expect(html).toContain(`<link rel="canonical" href="https://manois.dev${path}"`);
    expect(JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1])['@graph'].length).toBeGreaterThan(1);
  }
  expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap: https://manois.dev/sitemap.xml');
  expect(await (await request.get('/sitemap.xml')).text()).toContain('system-design-words/');
  for (const file of ['/og.png', '/favicon.svg', '/apple-touch-icon.png', '/site.webmanifest']) expect((await request.get(file)).ok(), file).toBe(true);
});

test('the page with all words reads well on a phone, and leads to the game @phone', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/system-design-words/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('System design, in simple words');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'Play the game' }).first().click();
  await expect(page.locator('.hero h1')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the background can be yellow or black, and stays that way @phone', async ({ page, isMobile }) => {
  await company(page, 'growing-line');
  await page.getByRole('button', { name: 'Go to work' }).click();
  const html = page.locator('html');
  const flip = async (to: 'Black' | 'Yellow') => {
    if (!isMobile) return page.getByRole('button', { name: `${to} background` }).click();
    await page.getByRole('button', { name: 'View', exact: true }).tap();
    await page.locator('#view-dark').setChecked(to === 'Black');
    await page.getByRole('button', { name: 'View', exact: true }).tap();
  };
  await expect(html).not.toHaveClass(/night/);
  await flip('Black');
  await expect(html).toHaveClass(/night/);
  await page.reload();
  await expect(html).toHaveClass(/night/);
  // The front page keeps its own colours.
  await page.goto('/?home');
  await expect(html).not.toHaveClass(/night/);
  await company(page, 'growing-line');
  await flip('Yellow');
  await expect(html).not.toHaveClass(/night/);
  // Under attack the light still goes out, and the player can turn it on again.
  await page.goto('/?home');
  await company(page, 'guessed-passwords', { chapter: 'guessed-passwords' });
  await page.getByRole('button', { name: 'Go to work' }).click();
  await expect(html).toHaveClass(/night/);
  await flip('Yellow');
  await expect(html).not.toHaveClass(/night/);
});

test('selecting a part brings out its own roads', async ({ page }) => {
  await company(page, 'cafe-wifi');
  await page.keyboard.press('Escape');
  await expect(page.locator('.react-flow__edge.joined')).toHaveCount(0);
  await page.locator('.react-flow__node[data-id="cdn"] .part').click();
  // Name to CDN, CDN to the hosting, and CDN to the gateway.
  await expect(page.locator('.react-flow__edge.joined')).toHaveCount(3);
  for (const id of ['name', 'cdn', 'host', 'gate']) await expect(page.locator(`.react-flow__node[data-id="${id}"]`)).not.toHaveClass(/apart/);
  await expect(page.locator('.react-flow__node[data-id="db"]')).toHaveClass(/apart/);
  // The cross to disconnect a part is a whole cross, not a few dots.
  await expect(page.locator('ul.links svg path').first()).toHaveCSS('stroke-dasharray', 'none');
  await page.locator('.react-flow__pane').click({ position: { x: 40, y: 60 } });
  await expect(page.locator('.react-flow__edge.joined, .apart.react-flow__edge')).toHaveCount(0);
});

test('parts can be connected from any dot, to any place on the other part, or with two clicks', async ({ page }) => {
  await company(page, 'database-dies');
  await page.keyboard.press('Escape');
  const node = (id: string) => page.locator(`.react-flow__node[data-id="${id}"]`);
  const edge = page.locator('.react-flow__edge[data-id="app-db"]');
  const cut = async () => {
    await node('app').locator('.part').click();
    await page.getByRole('button', { name: 'Disconnect Database' }).click();
    await page.locator('.react-flow__pane').click({ position: { x: 40, y: 60 } });
    await expect(edge).toHaveCount(0);
  };
  // A database only answers. A line that begins there still becomes a line from the server.
  await cut();
  const a = (await node('db').locator('.react-flow__handle-left').boundingBox())!;
  const b = (await node('app').locator('.plaque').boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + 60, b.y + 40, { steps: 6 });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });
  await expect(node('app')).toHaveClass(/can-join/);
  await expect(node('users')).toHaveClass(/apart/);
  await page.mouse.up();
  await expect(edge).toHaveCount(1);
  // Two clicks do the same.
  await cut();
  await node('db').locator('.part').click();
  await page.getByRole('button', { name: 'Connect', exact: true }).click();
  await expect(page.locator('.join-help')).toContainText('connect with Database');
  await node('app').locator('.part').click();
  await expect(edge).toHaveCount(1);
  await expect(page.locator('.join-help')).toHaveCount(0);
  // The colours of the zones are one click away.
  await page.getByRole('button', { name: 'Zones', exact: true }).click();
  await expect(page.locator('.network-map')).toContainText('Private zone');
  await expect(page.locator('.network-map polygon.public').first()).toBeVisible();
});

test('a refresh shows the word for pineapple first, on both pages @phone', async ({ page }) => {
  const loader = page.locator('.loader');
  await expect(page.locator('.hero')).toBeVisible();
  await expect(loader).toHaveCount(0);
  await page.reload();
  await expect(loader).toBeVisible();
  await expect(loader).toHaveCount(0);
  await expect(page.locator('.hero')).toBeVisible();
  await company(page, 'photos');
  await page.reload();
  await expect(loader).toBeVisible();
  await expect(page.locator('.hero')).toHaveCount(0);
  await expect(loader).toHaveCount(0);
  await expect(page.locator('.intro')).toBeVisible();
  await expect(page.locator('html')).not.toHaveClass(/arriving|booting/);
});

test('the part with the name you typed comes first in the list', async ({ page }) => {
  await company(page, null);
  for (const [text, name] of [['DNS', 'DNS'], ['Worker', 'Worker'], ['cache', 'Cache'], ['Database', 'Database'], ['server', 'App server']]) {
    await page.getByLabel('Find a part').fill(text);
    await expect(page.locator('.palette li button, .palette .part-button, nav.palette button').filter({ hasText: new RegExp(name) }).first()).toBeVisible();
    const names = await page.locator('nav.palette button').allInnerTexts();
    expect(names.map((x) => x.split('\n')[0]).filter((x) => x && x !== 'All parts')[0]).toBe(name);
  }
});

test('the settings of a part get most of the side, and the story comes back with one click', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await company(page, 'growing-line');
  await page.keyboard.press('Escape');
  await part(page, 'App server').first().click();
  await expect(page.locator('.inspector')).toBeVisible();
  expect(await page.locator('.side').evaluate((e) => e.clientHeight)).toBeGreaterThan(400);
  await page.getByRole('button', { name: 'Read the story and the goals' }).click();
  await expect(page.locator('.inspector')).toHaveCount(0);
  await expect(page.locator('.mission')).toContainText('requests succeed');
});

test('a big design shows the parts of the chapter brighter than the others', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await company(page, 'open-vault');
  await page.keyboard.press('Escape');
  await expect(page.locator('.react-flow__node.pale').first()).toBeAttached();
  await expect(page.locator('.react-flow__node:not(.pale)').first()).toBeAttached();
  // The button for the whole screen shows the pale ones too.
  await page.getByRole('button', { name: 'Fit everything on screen' }).click();
  await page.waitForTimeout(500);
  const floor = (await page.locator('.canvas').boundingBox())!;
  for (const box of await page.locator('.react-flow__node').evaluateAll((all) => all.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))) {
    expect(box.x + box.width / 2).toBeGreaterThan(floor.x);
    expect(box.x + box.width / 2).toBeLessThan(floor.x + floor.width);
  }
});

test('the address of the shop fits on a phone @phone', async ({ page }) => {
  await company(page, 'moving-day');
  const url = page.locator('.shop .url').first();
  await expect(url).toBeVisible();
  expect(await url.evaluate((e) => [...e.children].concat(e).every((x) => x.scrollWidth <= x.clientWidth + 1 || getComputedStyle(x).display === 'inline'))).toBe(true);
});

test('somebody who met an idea before is first asked to remember it @phone', async ({ page }) => {
  const hint = async () => {
    const closed = page.getByRole('button', { name: 'Show story and goals' });
    if (await closed.count()) await closed.click();
    await page.getByRole('button', { name: 'Give me a hint' }).click();
    return page.locator('.hints li').first();
  };
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('system-playground:netkon:solved', JSON.stringify(['film-by-post'])));
  await company(page, 'photos');
  await page.keyboard.press('Escape');
  await expect(await hint()).toContainText('Look at the line to your web hosting');
  // The daily deal and the front page of NetKon have the same answer.
  await page.goto('/?other');
  await page.evaluate(() => localStorage.setItem('system-playground:netkon:solved', JSON.stringify(['same-front-page'])));
  await company(page, 'same-page');
  await page.keyboard.press('Escape');
  await expect(await hint()).toContainText('You had a problem like this before, in the story of NetKon, chapter 10, "The front page". What helped there?');
  await page.getByRole('button', { name: 'Next hint (1 of 4)' }).click();
  await expect(page.locator('.hints li')).toHaveCount(2);
});

test('the notebook keeps what was learned, and gives nothing else away @phone', async ({ page, isMobile }) => {
  await company(page, 'guessed-passwords');
  await page.keyboard.press('Escape');
  const open = async () => {
    if (isMobile) await page.getByRole('button', { name: 'View', exact: true }).click();
    await page.getByRole('button', { name: 'Notebook', exact: true }).filter({ visible: true }).click();
  };
  await open();
  const book = page.getByRole('dialog', { name: 'My notebook' });
  await expect(book.locator('.learned')).toHaveCount(8);
  await expect(book.locator('.note-places li')).toHaveCount(39);
  await expect(book).toContainText('8 of 47');
  await expect(book).not.toContainText('Two-step');
  expect(await book.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  await book.getByLabel('Find a card').fill('database same');
  await expect(book.locator('.learned')).toHaveCount(1);
  await expect(book.locator('.learned h4')).toHaveText('Caching');
  await book.getByRole('button', { name: 'Play chapter 8 again: The daily deal' }).click();
  await expect(book).toHaveCount(0);
  await expect(page.locator('.mission, .closed-panels, [role=dialog], dialog').first()).toBeVisible();
});

test('the switch of a big design shows all parts, or only those of the chapter @phone', async ({ page, isMobile }) => {
  await company(page, 'open-vault');
  await page.keyboard.press('Escape');
  const pale = page.locator('.react-flow__node.pale');
  await expect(pale.first()).toBeAttached();
  if (isMobile) await page.getByRole('button', { name: 'View', exact: true }).tap();
  else await page.setViewportSize({ width: 1440, height: 900 });
  const hint = page.locator('.chapter-hint').filter({ visible: true });
  if (!isMobile) { await expect(hint).toHaveCount(0); await page.getByRole('switch', { name: 'Only this chapter' }).hover(); }
  await expect(hint).toContainText('the thing to fix is usually near the bright parts');
  await page.getByRole('switch', { name: 'Only this chapter' }).click();
  await expect(pale).toHaveCount(0);
  await page.getByRole('switch', { name: 'Only this chapter' }).click();
  await expect(pale.first()).toBeAttached();
});

test('a small design has no switch for the chapter', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await company(page, 'photos');
  await page.keyboard.press('Escape');
  await expect(page.locator('.react-flow__node').first()).toBeVisible();
  await expect(page.locator('.chapter-switch')).toHaveCount(0);
});

test('a mistake in one page does not stop the orders when it runs alone', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { CHALLENGES } = await import('../src/content/challenges');
  const c = CHALLENGES.find((x) => x.id === 'one-big-program')!;
  // Everything is there. Only the new server still runs the whole shop.
  const almost = c.solution();
  almost.nodes.find((n) => n.id === 'reports')!.cfg.runs = 'all';
  await company(page, 'one-big-program', { 'chapter:one-big-program:3': almost, asks: false });
  await page.keyboard.press('Escape');
  await part(page, 'Report server').click();
  await page.getByLabel('What runs here').selectOption({ label: 'Only the reports' });
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.getByText('Farmers wait until tomorrow for their numbers.').first()).toBeVisible({ timeout: 90000 });
  await page.screenshot({ path: 'test-results/one-big-program.png' });
});

test('a page with twenty orders keeps the names itself', async ({ page }) => {
  test.setTimeout(150000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await company(page, 'my-orders', { asks: false });
  await expect(page.locator('.intro .overnight')).toContainText('Product server');
  await page.screenshot({ path: 'test-results/my-orders-story.png' });
  await page.getByRole('button', { name: 'Go to work' }).click();
  await part(page, 'App server').click();
  await page.getByLabel('Names for the page "My orders"').selectOption({ label: 'Keep a copy of the names here' });
  await page.keyboard.press('Escape');
  await part(page, 'Product server').click();
  await page.locator('#connect-to').selectOption({ label: 'Order news' });
  await page.screenshot({ path: 'test-results/my-orders-work.png' });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '8×' }).click();
  await page.getByRole('button', { name: 'Run the test' }).click();
  await expect(page.getByText('nobody knows that the product team had a bad day').first()).toBeVisible({ timeout: 90000 });
  await page.screenshot({ path: 'test-results/my-orders-win.png' });
});
