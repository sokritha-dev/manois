import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import hosting from './vercel.json' with { type: 'json' };

// `npm run preview` sends the same security headers as the real site, so the browser tests check them too.
const headers = Object.fromEntries(hosting.headers[0].headers.map((h) => [h.key, h.value]));

// `--mode single` packs everything into one HTML file that works without a server.
export default defineConfig(({ mode }) => ({
  base: './',
  // Vercel sets VERCEL while it builds.
  define: { __COUNT_VISITS__: JSON.stringify(mode !== 'single' && Boolean(process.env.VERCEL)) },
  preview: { headers },
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: { chunkSizeWarningLimit: 900, outDir: mode === 'single' ? 'dist-single' : 'dist', assetsInlineLimit: mode === 'single' ? 1e8 : 4096 },
}));
