// Builds js/app.js from src/main.js, then copies the CSS into index.html.   Run: npm run build
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
await build({
  entryPoints: [root + 'src/main.js'], outfile: root + 'js/app.js',
  bundle: true, minify: true, format: 'iife', target: 'es2020', loader: { '.css': 'text' },
  legalComments: 'none', logLevel: 'warning',
});
await import('./inline-css.mjs');
