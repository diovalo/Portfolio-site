# Dhawal Kushwaha — portfolio

Open `index.html` in a browser. No server or install is needed.

## Change the text
All CV content is in `js/content.js`. Edit it and refresh the page.

## Files
- `index.html`, `css/style.css` — page and styling (colours are the variables at the top of the CSS)
- `js/content.js` — all text and links
- `assets/` — images (WebP), the logo, and the helmet-seal animation as four frame sheets (`helmet_0–3.webp`), loaded over the web when hosted
- `js/assets/` — the same images packed as scripts, used only when you open `index.html` straight from disk
- `fonts/` — the web fonts (WOFF2); `js/tile-fonts.js` is an embedded copy used to draw the curved panels
- `_headers`, `vercel.json` — cache rules for Netlify/Cloudflare Pages and Vercel
- `js/app.js` — the built 3D/animation code (generated, don't edit)
- `src/main.js` — source for `js/app.js`

## Change the 3D or animation
Edit `src/main.js`, then run `npm install` once and `npm run build`.
## Change the styling
`css/style.css` and `css/fonts.css` are the source, but the page uses a copy placed inside `index.html`
(so the first paint needs no extra download). After editing either one, run `npm run build`,
which rebuilds `js/app.js` and refreshes that copy (`tools/build.mjs`, `tools/inline-css.mjs`).

## Put it online
Upload this folder as-is to any static host (GitHub Pages, Netlify, Vercel).
The `src/`, `tools/`, `css/`, `package.json` and `README.md` files are not needed on the host.

## Speed (Core Web Vitals)
The hero is plain HTML, so it paints immediately; the 3D engine loads after that, and the later
frames' images and helmet frames load in the background or when you get near them. The later frames' 3D
is built in idle moments, and the curved panels are drawn once you start interacting. On slow devices
the 3D lowers its own resolution, and on very weak ones (or with no graphics chip) it draws a quarter
of the particles at twice the size. When you stop interacting for a few seconds it draws at 30 fps to
save battery. Nothing moves the layout (CLS 0).

## Controls
START, then scroll / swipe / arrow keys, the NEXT button, or the section names at the top.
