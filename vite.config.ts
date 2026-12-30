import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import hosting from './vercel.json' with { type: 'json' };

// `npm run preview` sends the same security headers as the real site, so the browser tests check them too.
const headers = Object.fromEntries(hosting.headers[0].headers.map((h) => [h.key, h.value]));

/** One file has no other files next to it, so the small first script goes inside. */
const bootInside = { name: 'boot-inside', transformIndexHtml: { order: 'pre' as const, handler: (html: string) => html.replace(/<script id="boot"[^>]*><\/script>/, () => `<script id="boot">${readFileSync('public/boot.js', 'utf8')}</script>`) } };

// `--mode single` packs everything into one HTML file that works without a server.
export default defineConfig(({ mode }) => ({
  base: './',
  // Vercel sets VERCEL while it builds.
  define: { __COUNT_VISITS__: JSON.stringify(mode !== 'single' && Boolean(process.env.VERCEL)) },
  preview: { headers },
  plugins: [react(), ...(mode === 'single' ? [bootInside, viteSingleFile()] : [])],
  build: { chunkSizeWarningLimit: 900, outDir: mode === 'single' ? 'dist-single' : 'dist', assetsInlineLimit: mode === 'single' ? 1e8 : 4096 },
}));
