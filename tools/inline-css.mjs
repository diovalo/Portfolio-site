// Copies css/fonts.css and css/style.css into index.html, so the first paint needs no extra request.
// Run after editing either stylesheet (npm run build does it for you).
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const css = (read('css/fonts.css') + '\n' + read('css/style.css'))
  .replace(/\/\*[\s\S]*?\*\//g, '')          // comments
  .replace(/url\(\.\.\//g, 'url(')           // paths are now relative to index.html
  .replace(/\s*\n\s*/g, '\n').trim();
const html = read('index.html');
const a = html.indexOf('<!--css-->'), b = html.indexOf('<!--/css-->');
if (a < 0 || b < 0) throw new Error('index.html is missing the <!--css--> … <!--/css--> markers');
writeFileSync(new URL('index.html', root), html.slice(0, a) + '<!--css--><style>\n' + css + '\n</style>' + html.slice(b));
console.log('inlined', css.length, 'bytes of CSS into index.html');
