/**
 * Runs after the build. Search engines and link previews should find text, not an empty page,
 * so this writes the front page and the words page into the HTML, with everything that belongs in the head.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { build } from 'vite';

const SITE = (process.env.SITE_URL ?? 'https://manois.dev').replace(/\/$/, '');
const TEMP = resolve('node_modules/.prerender');

await build({ logLevel: 'error', publicDir: false, ssr: { noExternal: true }, build: { ssr: 'src/seo/entry.tsx', outDir: TEMP, emptyOutDir: true, rollupOptions: { output: { entryFileNames: 'entry.mjs' } } } });
const { pages } = await import(pathToFileURL(`${TEMP}/entry.mjs`).href);
const shell = readFileSync('dist/index.html', 'utf8').replace(/\s*<meta name="claude:search"[^>]*>/, '').replace(/\s*<link rel="icon"[^>]*>/, '');
const attr = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const all = pages(SITE);
for (const page of all) {
  const url = `${SITE}/${page.path}`;
  const up = page.path ? '../' : './';
  const head = `
    <link rel="canonical" href="${url}" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="/favicon-96.png" type="image/png" sizes="96x96" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <meta name="theme-color" content="#ffd640" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Manois" />
    <meta property="og:title" content="${attr(page.title)}" />
    <meta property="og:description" content="${attr(page.about)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE}/og.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="A small web system with servers, a cache and a database that talk to each other" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${JSON.stringify(page.facts).replace(/</g, '\\u003c')}</script>
  `;
  let html = shell
    .replace(/<title>.*?<\/title>/, () => `<title>${attr(page.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${attr(page.about)}" />`)
    .replaceAll('"./assets/', `"${up}assets/`)
    .replace('</head>', () => `${head.trimStart()}</head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${page.body}</div>`);
  // The words page is only for reading. It needs the style, not the program.
  if (!page.app) html = html.replace('</head>', () => `<style>${readFileSync('src/seo/words.css', 'utf8').replace(/\/\*.*?\*\//gs, '')}</style></head>`).replace(/\s*<script id="boot"[^>]*><\/script>/, '').replace(/\s*<script type="module"[^>]*><\/script>/g, '').replace(/\s*<link rel="modulepreload"[^>]*>/g, '');
  // Without the program, this page needs its own line to be counted.
  if (!page.app && process.env.VERCEL) html = html.replace('</head>', () => '<script defer src="/_vercel/insights/script.js"></script></head>');
  if (!html.includes('rel="canonical"') || !html.includes(page.body)) throw new Error(`Could not write ${url}`);
  mkdirSync(`dist/${page.path}`, { recursive: true });
  writeFileSync(`dist/${page.path}index.html`, html);
  console.log(`${url}  ${Math.round(html.length / 1024)} kB`);
}
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map((p) => `  <url><loc>${SITE}/${p.path}</loc></url>`).join('\n')}\n</urlset>\n`);
rmSync(TEMP, { recursive: true, force: true });
