// Dhawal Kushwaha — portfolio HUD. Source file; bundled into js/app.js (see README).
import * as THREE from 'three';

THREE.ColorManagement.enabled = false;
const P = window.PORTFOLIO, A = window.ASSETS;
// Big assets load on demand. When the site is hosted they come as normal files (WebP/MP4, cached by the browser);
// when index.html is opened straight from disk, browsers refuse local files as 3D textures, so embedded copies are used.
const LOCAL = location.protocol === 'file:';
const ASSET_FILE = { faceBoot: 'assets/face_boot.webp', face: 'assets/face_scan.webp', hero: 'assets/hero_scan.webp', seat: 'assets/seat_scan.webp', sniper: 'assets/sniper_scan.webp', maskFrames0: 'assets/helmet_0.webp', maskFrames1: 'assets/helmet_1.webp', maskFrames2: 'assets/helmet_2.webp', maskFrames3: 'assets/helmet_3.webp' };
const loadScript = (src) => new Promise((res, rej) => { const t = document.createElement('script'); t.src = src; t.async = true; t.onload = res; t.onerror = rej; document.head.appendChild(t); });
const assetCache = {};
function asset(name) {
  if (!assetCache[name]) assetCache[name] = LOCAL ? loadScript(`js/assets/${name}.js`).then(() => window.ASSET_DATA[name]) : Promise.resolve(ASSET_FILE[name]);
  return assetCache[name];
}
const setSrc = (img, name) => asset(name).then((u) => { img.src = u; });
const later = [];   // asset loads that wait until the first frame is on screen
let laterRan = false;
const runLater = () => { laterRan = true; while (later.length) later.shift()(); };
const loadLater = (f) => (laterRan ? f() : later.push(f));
// the later frames' 3D is built in idle moments after the first paint (or at once, when the visitor moves on), so start-up stays short
const builds = [];
const deferBuild = (f) => builds.push(f);
// light mode for weak devices: the big point clouds draw every other row and column (¼ of the points) with points twice the size
const thinList = []; let thinK = 1;
const thinnable = (pts, cols) => { thinList.push([pts.geometry, cols]); if (thinK > 1) thinGeo(pts.geometry, cols); };
function thinGeo(g, cols) { const n = g.attributes.position.count, idx = []; for (let i = 0; i < n; i++) if (!((i % cols) & 1) && !(Math.floor(i / cols) & 1)) idx.push(i); g.setIndex(idx); }
function thinFace() { if (!faceGeo || !faceGeo.attributes.aA) return; const N = faceGeo.attributes.aA.count, idx = []; for (let k = 0; k < N; k += 2) idx.push(k); faceGeo.setIndex(idx); }
function goLite() { if (thinK > 1) return; thinK = 2; thinList.forEach(([g, c]) => thinGeo(g, c)); thinFace(); resize(); }
const flushBuilds = () => { while (builds.length) builds.shift()(); };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isNarrow = () => innerWidth < 860;

const ACC = new THREE.Color(0xb9ff39), PINK = new THREE.Color(0xff5c9d);

const STAGES = [
  { name: 'BOOT', sys: 'STANDBY' },
  { name: 'IDENTITY', sys: 'SUBJECT SCAN' },
  { name: 'PROJECTS', sys: 'WORKSTATION // HAND FOCUS' },
  { name: 'EXPERIENCE', sys: 'FULL BODY // FRONT' },
  { name: 'SKILLS', sys: 'LOW ANGLE // ARMED' },
  { name: 'CREDENTIALS', sys: 'CLOSE-UP // HELMET SEAL' },
  { name: 'CONTACT', sys: 'TARGET ACQUIRED // 803 M' },
];

/* ───────────────────────── DOM ───────────────────────── */
const panel = (cls, label, body, anchor) =>
  `<article class="panel ${cls}"${anchor ? ` data-anchor="${anchor}"` : ''}>
     <header class="panel__head"><span class="panel__label" data-text="${esc(label)}">${esc(label)}</span><i></i></header>
     <div class="panel__body">${body}</div></article>`;
const list = (items) => `<ul class="bul">${items.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`;

function buildDOM() {
  const c = P.contact;
  const s = [];
  s.push(`<div class="hero">
      <p class="hero__kick">//${esc(P.first)}_${esc(P.last)}//<br>${esc(P.role.toUpperCase())}<br>${esc(P.location.toUpperCase())}</p>
      <h1 class="hero__name glitch" data-text="${esc(P.first)}&#10;${esc(P.last)}."><span>${esc(P.first)}</span><span>${esc(P.last)}.</span></h1>
      <p class="hero__tag"><mark>${esc(P.tagline.toUpperCase().split(' · ')[0])} WITHOUT SHORTCUTS.</mark><br>${esc(P.tagline.toUpperCase().split(' · ').slice(1).join(' · '))}.</p>
      <button class="start" id="start"><span>&gt; START_</span><i></i></button>
      <p class="hint">&gt; then scroll, swipe or use ← → keys_</p></div>`);

  s.push(
    panel('p-a', '01 / PROFILE', `<h2>${esc(P.role)}</h2><p>${esc(P.summary)}</p>`, 'eyeL') +
    panel('p-b', '02 / METRICS', P.metrics.map((m) => `<div class="metric"><b>${esc(m.value)}</b><span>${esc(m.label)}</span></div>`).join(''), 'jawL') +
    panel('p-c', '03 / EDUCATION', P.education.map((e) => `<div class="row"><h3>${esc(e.title)}</h3><p>${esc(e.place)}</p><small>${esc(e.time)}</small></div>`).join(''), 'eyeR') +
    panel('p-d', '04 / STATUS', `<dl class="kv">${P.status.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`, 'jawR'));

  s.push(panel('p-detail', 'PROJECT FILE', `<div id="detail"></div>`) +
    `<div class="arc" id="arc"><svg class="arc__svg" id="arcsvg"></svg><span class="arc__hub"></span>
      ${P.projects.map((p, i) => `<button class="arc__item" data-i="${i}"><em>${String(i + 1).padStart(2, '0')}</em>${esc(p.name)}</button>`).join('')}</div>`);

  const anchors = ['shoulderR', 'shoulderL', 'kneeR', 'kneeL'];
  s.push(P.experience.map((e, i) => panel(`p-x${i}`, `${String(i + 1).padStart(2, '0')} / ${e.time.toUpperCase()}`,
    `<h3>${esc(e.role)}</h3><p class="org">${esc(e.org)}</p>${list(e.points)}`, anchors[i])).join(''));

  s.push(panel('p-skills', 'CAPABILITY MATRIX', P.skills.map(([g, items]) =>
    `<div class="skill"><h3>${esc(g)}</h3><div class="chips">${items.map((x) => `<span>${esc(x)}</span>`).join('')}</div></div>`).join('')));

  s.push(panel('p-cert', 'CERTIFICATIONS', P.certifications.map(([t, o]) => `<div class="row"><h3>${esc(t)}</h3><small>${esc(o)}</small></div>`).join('')) +
    panel('p-ach', 'ACHIEVEMENT', `<div class="metric metric--big"><b>500+</b><span>${esc(P.achievement)}</span></div>`));

  // contact frame: a green scope HUD. Every piece opens like a hologram: a dot, then a line, then the full panel
  const ico = {
    email: '<path d="M3 6h18v12H3zM3 7l9 6 9-6"/>',
    phone: '<path d="M6 3l4 1 1 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 1 1 4-2 2C11 20 4 13 4 5z"/>',
    linkedin: '<path d="M4 4h16v16H4z"/><path d="M8 10v6M8 7.5v.01M11.5 16v-6M11.5 12.5c0-1.6 1-2.5 2.3-2.5S16 11 16 12.5V16"/>',
    github: '<path d="M9 19c-4 1.3-4-2-6-2.5M15 21v-3.5a3 3 0 0 0-.8-2.3c2.7-.3 5.5-1.3 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.3 1.2a11.4 11.4 0 0 0-6 0C6.7 2.5 5.7 2.8 5.7 2.8a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.3 9.2c0 4.6 2.8 5.7 5.5 6a3 3 0 0 0-.8 2.3V21"/>' };
  const tile = (k, label, href, text, ext) => `<a class="sn-tile holo sn-panel" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ico[k]}</svg><span><small class="ty">${label}</small><span class="ty">${text}</span></span></a>`;
  s.push(`<div class="sn" aria-label="Contact">
    <svg class="sn-frame" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><path d="M14 70V24L30 10H300M700 10H970L986 24V300M986 700V976L970 990H600M400 990H30L14 976V700"/><path class="d" d="M14 330V660M986 340V650"/></svg>
    <div class="sn-left" id="snLeft"><div class="sn-stack">
      <div class="sn-info holo sn-panel"><h3><b class="ty">TARGET ACQUIRED</b> <i></i></h3>
      <div class="sn-info__row"><dl><dt class="ty">LAT</dt><dd class="ty">50.3569° N</dd><dt class="ty">LON</dt><dd class="ty">7.5890° E</dd><dt class="ty">DIST</dt><dd class="ty">803 M</dd><dt class="ty">ELEV</dt><dd class="ty">+24.6 M</dd></dl>
        <svg class="sn-globe" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36"/><ellipse cx="40" cy="40" rx="14" ry="36"/><ellipse cx="40" cy="40" rx="28" ry="36"/><path d="M4 40h72M8 24h64M8 56h64"/><path class="land" d="M28 18l10-4 8 6-4 8 6 6-6 10-10-2-4-8-6-2z"/><circle cx="41" cy="31" r="2.6" class="pin"/></svg></div>
      <p><span class="ty">FOCUS : </span><b class="ty">100%</b></p><span class="sn-bar"><i></i></span></div>
      <div class="sn-scan holo sn-panel"><p class="sn-scan__a"><span class="ty">SCANNING</span><em>...</em></p><p class="sn-scan__b">SCAN COMPLETE</p><span class="sn-bar sn-bar--scan"><i></i></span><p><span class="ty">THREAT LEVEL : </span><b class="ty">LOW</b></p>
      <div class="sn-wave" aria-hidden="true">${Array.from({ length: 34 }, (_, i) => `<i style="--h:${(18 + ((i * 41) % 78)).toFixed(0)}%;--t:${(i * 0.06).toFixed(2)}s"></i>`).join('')}</div></div>
    </div></div>
    <div class="sn-lock holo" id="snRet" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b>
      <div class="sn-call"><span class="sn-call__line"></span>
        <p class="sn-call__num"><span class="ty ty--fast">X 0412.88 Y 0087.31</span><br><span class="ty ty--fast">803M · BRG 041°</span></p>
        <p class="sn-call__main"><span class="ty ty--fast">TARGET ACQUIRED</span></p><p class="sn-call__sub"><span class="ty ty--fast">LOCK 100%</span></p></div></div>
    <div class="sn-gauge holo" aria-hidden="true">${'<i></i>'.repeat(10)}</div>
    <div class="sn-main">
      <div class="sn-col sn-col--bend">
        <div class="sn-wing holo sn-panel"><p><b></b><span class="ty">SECURE CHANNEL</span></p><p class="sn-wing__id">CH-06 // ENCRYPTED</p><span class="sn-bars">${'<i></i>'.repeat(14)}</span><p class="sn-wing__sig"><span class="ty">SIGNAL 98%</span></p></div>
        ${tile('email', 'EMAIL', `mailto:${esc(c.email)}`, esc(c.email))}
        ${tile('linkedin', 'LINKEDIN', esc(c.linkedin), 'dhawal-kushwaha ↗', true)}
        <div class="sn-foot holo sn-panel"><span class="ty">TRANSMISSION READY</span><i class="sn-dots"><b></b><b></b><b></b></i></div>
      </div>
      <div class="sn-col sn-col--flat">
        <div class="sn-head holo sn-panel"><p class="sn-tab"><span class="ty">CHANNEL OPEN // ${esc(P.location.toUpperCase())}</span></p>
          <h2 class="sn-title"><span class="ty">LET’S BUILD</span><span class="ty sn-title__b">SOMETHING</span></h2></div>
        ${tile('phone', 'PHONE', `tel:${esc(c.phone.replace(/\s/g, ''))}`, esc(c.phone))}
        ${tile('github', 'GITHUB', esc(c.github), `${esc(c.github.replace('https://', ''))} ↗`, true)}
        <div class="sn-replay holo sn-panel"><button class="sn-btn" id="restart"><span class="ty">REPLAY INTRO</span><i aria-hidden="true">▶</i></button></div>
      </div>
    </div>
  </div>`);

  const sec = (h, i) => `<section class="stage s${i}" data-s="${i}" aria-hidden="true">${h}</section>`;
  if ($('#stages .s0')) $('#stages').insertAdjacentHTML('beforeend', s.slice(1).map((h, i) => sec(h, i + 1)).join(''));   // the boot section is already in the HTML, so it paints before any script runs
  else $('#stages').innerHTML = s.map(sec).join('');
  $('#nav').innerHTML = STAGES.slice(1).map((st, i) => `<button data-go="${i + 1}">${st.name}</button>`).join('');
  $('#ticks').innerHTML = STAGES.map((_, i) => `<button data-go="${i}" aria-label="Go to ${STAGES[i].name}"></button>`).join('');
}

function showProject(i) {
  const p = P.projects[i];
  $$('.arc__item').forEach((b) => b.classList.toggle('on', +b.dataset.i === i));
  if (typeof drawMain === 'function') drawMain(i);
  const d = $('#detail');
  d.classList.remove('in');
  d.innerHTML = `<small class="idx">${String(i + 1).padStart(2, '0')} / ${String(P.projects.length).padStart(2, '0')}</small>
    <h2>${esc(p.name)}</h2><p class="stack">${esc(p.stack)}</p>${list(p.points)}
    <div class="links">${p.links.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join('')}</div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('in')));   // restart the reveal on the next frame instead of forcing a layout now
  if (typeof curve3 !== 'undefined' && curvesWanted) { clearTimeout(curve3.t); curve3.t = setTimeout(() => curve3.build(), curve3.items.length ? 90 : 0); }
}

/* ── curved project panel (frame three) ──
   The panel is laid on a cylinder centred on the subject: seen from him it wraps around him, seen from us it bulges
   outward and turns to face away from him. It is made of thin vertical slices of the real panel, each placed on the
   cylinder; links stay clickable because each slice clips its own copy. The original panel stays in the page,
   invisible, for screen readers and keyboard focus. */
/* ── curved glass tiles ──
   Each panel is photographed (rendered as an image of itself, with the page's own fonts and styles) and drawn as one
   smooth curved sheet in WebGL: a single surface, so there are no strips, seams or stepped edges. The real panel stays
   in the page on top, invisible, so its links stay clickable and its text stays readable to screen readers. The sheet
   bends around its own centre and turns partly away from the subject, so from the subject it wraps inward and from
   the viewer it bulges outward. */
const tileScene = new THREE.Scene(), tileCam = new THREE.PerspectiveCamera(50, 1, 10, 6000), TILE_P = 1500;
let svgCss = null;
function snapPanel(el, w, h) {   // panel → image, at a higher resolution than the screen so text stays crisp on the curve
  // the image is only as wide as the panel, so the page's phone-layout rules would kick in inside it: drop them
  const noMedia = (css) => { let out = '', i = 0; for (;;) { const m = css.indexOf('@media', i); if (m < 0) return out + css.slice(i); out += css.slice(i, m); let d = 0, k = css.indexOf('{', m); for (; k < css.length; k++) { if (css[k] === '{') d++; else if (css[k] === '}' && --d === 0) break; } i = k + 1; } };
  // the page's own stylesheet is already inline in index.html, so it is read from there (its @font-face rules point at files an image can't load)
  if (!svgCss) svgCss = window.TILE_FONT_CSS + noMedia([...document.querySelectorAll('head style')].map((el) => el.textContent).join('\n').replace(/@font-face\s*\{[^}]*\}/g, '')) + '*{animation:none!important;transition:none!important}.panel{position:relative!important;inset:auto!important;left:0!important;top:0!important;opacity:1!important;clip-path:none!important;transform:none!important;max-height:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important}.panel__body{overflow:visible!important}.stage{position:static!important;visibility:visible!important;display:block!important;padding:0!important;overflow:visible!important;color:#eceee8;font:400 15px/1.5 "Space Grotesk",system-ui,sans-serif;-webkit-font-smoothing:antialiased}';   // the page body's text styles, which the image has no body to inherit from
  const c = el.cloneNode(true); c.classList.remove('curved-src'); c.removeAttribute('data-anchor'); c.style.cssText = `width:${w}px;height:${h}px;background:linear-gradient(135deg,rgba(255,255,255,.06),rgba(255,255,255,.015) 40%,rgba(185,255,57,.03)),rgb(13,17,15)`;
  c.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
  const st = el.closest('.stage'), wrap = document.createElement('div'); wrap.className = st.className; wrap.classList.add('on'); wrap.appendChild(c);
  const html = new XMLSerializer().serializeToString(wrap), k = Math.min(3, (devicePixelRatio || 1) * 1.6);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * k)}" height="${Math.round(h * k)}" viewBox="0 0 ${w} ${h}"><foreignObject width="${w}" height="${h}"><style>${svgCss}</style>${html}</foreignObject></svg>`;
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => { const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k); const x = cv.getContext('2d'); x.drawImage(img, 0, 0, cv.width, cv.height);
      setTimeout(() => { x.clearRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height); res(cv); }, 450); }; img.onerror = rej; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
}
const tileMat = () => new THREE.ShaderMaterial({
  uniforms: { map: { value: null }, uOp: { value: 0 }, uL: { value: 0.55 } }, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: `attribute float aA; varying vec2 vUv; varying float vA; void main(){ vUv = uv; vA = aA; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`,
  fragmentShader: `uniform sampler2D map; uniform float uOp, uL; varying vec2 vUv; varying float vA;
    void main(){ vec4 t = texture2D(map, vUv);
      float lit = pow(max(0., cos(vA - uL)), 8.), dark = min(.3, abs(vA)*.9);            // light from the subject's side, darker where the sheet wraps away
      vec3 col = t.rgb*(1. - dark) + vec3(.88, 1., .8)*(.015 + .08*lit)*t.a;
      gl_FragColor = vec4(col, t.a*uOp); }`,
});
function makeCurve(stageN, sel, axis, turn) {
  const C = { on: false, items: [], gen: 0,
    build() {
      const st = $(`.s${stageN}`); if (!st) return;
      const srcs = $$(sel, st); this.on = !isNarrow() && !reduced; srcs.forEach((el) => el.classList.toggle('curved-src', this.on));
      if (!window.TILE_FONT_CSS) { loadScript('js/tile-fonts.js').then(() => this.build(), () => {}); return; }   // the embedded fonts the panel images need, fetched once
      const gen = ++this.gen, live = stage === stageN, old = this.items;
      if (!this.on) { old.forEach((it) => { tileScene.remove(it.g); it.g.children[0].material.map?.dispose?.(); }); this.items = []; return; }
      // all writes, then all reads, then restore: one layout pass for every panel instead of one each
      const prev = srcs.map((src) => src.style.cssText);
      srcs.forEach((src) => { src.style.cssText += ';transition:none;clip-path:none;max-height:none;opacity:1'; });
      const rects = srcs.map((src) => src.getBoundingClientRect());
      srcs.forEach((src, i) => { src.style.cssText = prev[i]; });
      const jobs = srcs.map((src, i) => snapPanel(src, rects[i].width, rects[i].height).then((cv) => ({ cv, r: rects[i] })));
      Promise.all(jobs).then((done) => {
        if (gen !== this.gen) return;
        old.forEach((it) => { it.target = 0; it.dying = true; });
        for (const { cv, r } of done) {
          const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 8;
          const geo = new THREE.PlaneGeometry(r.width, r.height, 64, 1), Rb = Math.max(520, r.width * 1.55), P = geo.attributes.position, A = new Float32Array(P.count);
          for (let i = 0; i < P.count; i++) { const v = P.getX(i), al = v / Rb; P.setXYZ(i, Rb * Math.sin(al), P.getY(i), Rb * (Math.cos(al) - 1)); A[i] = al; }
          geo.setAttribute('aA', new THREE.BufferAttribute(A, 1));
          const m = new THREE.Mesh(geo, tileMat()); m.material.uniforms.map.value = tex; m.renderOrder = 20;
          const g = new THREE.Group(); g.add(m); g.position.set(r.left + r.width / 2, -(r.top + r.height / 2), 0); tileScene.add(g);
          this.items.push({ g, m, r, op: 0, target: 1, delay: live && old.length ? 0 : 0.7 });
        }
        this.items = this.items.filter((it) => !old.includes(it)).concat(old);
      }).catch(() => { this.on = false; srcs.forEach((el) => el.classList.remove('curved-src')); });   // a browser that can't photograph HTML keeps the flat panels
    },
    update(dt) {
      if (!this.items.length) return;
      const here = stage === stageN, ax = here ? axis() : innerWidth / 2, tr = here ? turn() : 0, R = Math.max(900, innerWidth * 0.72);
      for (const it of this.items) {
        const want = here && !it.dying ? 1 : 0;
        if (want && it.delay > 0) { it.delay -= dt; } else it.op += (want - it.op) * (1 - Math.exp(-dt * (want ? 3.2 : 9)));
        if (!want && !here && !it.dying) it.delay = 0.7;
        it.m.material.uniforms.uOp.value = ease(clamp(it.op, 0, 1));
        it.g.visible = it.op > 0.003;
        const cx = it.r.left + it.r.width / 2, yaw = ((cx - ax) / R) * 0.55 + tr;
        it.g.rotation.y = yaw; it.g.position.y = -(it.r.top + it.r.height / 2) - (1 - it.op) * 14;
        it.m.material.uniforms.uL.value = 0.55 * Math.sign(ax - cx || 1) - yaw;
      }
      const gone = this.items.filter((it) => it.dying && it.op < 0.004);
      if (gone.length) { gone.forEach((it) => { tileScene.remove(it.g); it.m.material.uniforms.map.value.dispose(); it.m.geometry.dispose(); }); this.items = this.items.filter((it) => !gone.includes(it)); }
    },
  };
  return C;
}
const curve3 = makeCurve(2, '.p-detail', () => toScreen(seat.localToWorld(tmp.set(-0.05, 0, 0)))[0], () => -mouse.sx * 0.16 * cur.seat);
const curve2 = makeCurve(1, '.panel', () => toScreen(tmp.copy(HEAD))[0], () => -mouse.sx * 0.2);
const curve4 = makeCurve(3, '.panel', () => toScreen(tmp.set(0, 1.0, 0))[0], () => -mouse.sx * 0.2);
const curves = [curve2, curve3, curve4];
let curvesWanted = false, curveKey = '';
const wantCurves = () => { if (curvesWanted) return; curvesWanted = true; resize(); };

let arcR = 260;
function layoutArc() {
  const arc = $('#arc'), items = $$('.arc__item'), n = items.length;
  if (isNarrow()) { arc.classList.add('flat'); items.forEach((b) => (b.style.cssText = '')); return; }
  arc.classList.remove('flat');
  arcR = clamp(innerHeight * 0.3, 170, 300);
  const span = 0.98, pt = (r, t) => [r * Math.cos(t), r * Math.sin(t)];
  items.forEach((b, i) => {
    const t = -span + (2 * span * i) / (n - 1), [x, y] = pt(arcR, t);
    b.style.left = x + 'px'; b.style.top = y + 'px';
  });
  const r1 = arcR - 16, r2 = arcR - 34, a0 = -span - 0.12, a1 = span + 0.12;
  const arcPath = (r) => { const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1); return `M${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1}`; };
  const ticks = [...Array(41)].map((_, k) => { const t = a0 + ((a1 - a0) * k) / 40, [x0, y0] = pt(r1 - (k % 5 ? 4 : 9), t), [x1, y1] = pt(r1, t); return `M${x0} ${y0}L${x1} ${y1}`; }).join('');
  const S = arcR + 10;
  $('#arcsvg').setAttribute('viewBox', `${-S} ${-S} ${2 * S} ${2 * S}`);
  $('#arcsvg').style.cssText = `width:${2 * S}px;height:${2 * S}px;left:${-S}px;top:${-S}px`;
  $('#arcsvg').innerHTML = `<path d="${arcPath(r1)}" class="a1"/><path d="${ticks}" class="a2"/>
    <path id="arcText" d="${arcPath(r2)}" fill="none"/><circle r="${arcR * 0.42}" class="a3"/><circle r="${arcR * 0.3}" class="a4"/>
    <text class="at"><textPath href="#arcText" startOffset="50%" text-anchor="middle">PROJECTS  //  SELECT FILE</textPath></text>`;
}

function scramble(el) {
  const final = el.dataset.text || el.textContent, chars = '01<>/#_-=+';
  el.dataset.text = final;
  if (reduced) { el.textContent = final; return; }
  const t0 = performance.now(), dur = 520;
  (function tick(now) {
    const k = clamp((now - t0) / dur, 0, 1), n = Math.floor(final.length * k);
    el.textContent = final.slice(0, n) + [...final.slice(n)].map((ch) => (ch === ' ' ? ' ' : chars[(Math.random() * chars.length) | 0])).join('');
    if (k < 1) requestAnimationFrame(tick);
  })(t0);
}

/* ───────────────────────── 3D scene ───────────────────────── */
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setClearColor(0x0a0a0b, 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 900);
const U = { time: { value: 0 } };

// — hologram surface material (flat-shaded, rim-lit) —
const holoMat = (opacityUniform, tint = ACC, key = 0.075) => new THREE.ShaderMaterial({
  transparent: true,
  uniforms: { uTime: U.time, uOp: opacityUniform, uAcc: { value: tint }, uKey: { value: key } },
  vertexShader: `varying vec3 vP; varying vec3 vW;
    void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mv = viewMatrix*w; vP = mv.xyz; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform float uTime, uOp, uKey; uniform vec3 uAcc; varying vec3 vP; varying vec3 vW;
    void main(){ vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); vec3 v = normalize(-vP);
      float f = pow(1. - abs(dot(n, v)), 2.2);
      float scan = .5 + .5*sin(vW.y*110. - uTime*3.);
      float key = max(dot(n, normalize(vec3(.35,.8,.45))), 0.);
      vec3 col = vec3(.028,.032,.03) + vec3(uKey)*key + uAcc*(f*f*.42 + scan*.03);
      gl_FragColor = vec4(col, uOp); }`,
});
const figOp = { value: 0 }, deskOp = { value: 0 };
const floorGrid = new THREE.LineBasicMaterial({ color: 0xb9ff39, transparent: true, opacity: 0, depthWrite: false });
const figMat = holoMat(figOp), deskMat = holoMat(deskOp, ACC, 0.022), apronMat = holoMat(deskOp, ACC, 0.022);
apronMat.depthTest = false;
const figEdge = new THREE.LineBasicMaterial({ color: 0xdfe6dc, transparent: true, opacity: 0 });
const suitEdge = new THREE.LineBasicMaterial({ color: 0xb9ff39, transparent: true, opacity: 0 });
const apronEdge = new THREE.LineBasicMaterial({ color: 0xb9ff39, transparent: true, opacity: 0, depthTest: false });
const deskEdge = new THREE.LineBasicMaterial({ color: 0xb9ff39, transparent: true, opacity: 0 });
const emblemMat = new THREE.MeshBasicMaterial({ color: 0xb9ff39, transparent: true, opacity: 0, side: THREE.DoubleSide });

function part(geo, parent, mat = figMat, edge = figEdge, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 1), edge));
  m.position.set(x, y, z); parent.add(m); return m;
}
const limb = (r, len) => new THREE.CapsuleGeometry(r, len, 2, 6).translate(0, -len / 2, 0);
const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

// — figure —
const fig = new THREE.Group(); scene.add(fig);
const J = {}, suit = [];
(function buildFigure() {
  part(new THREE.BoxGeometry(0.3, 0.14, 0.19), fig, figMat, figEdge, 0, 0.02, 0);
  J.spine = joint(fig, 0, 0.06, 0);
  part(new THREE.CylinderGeometry(0.2, 0.145, 0.46, 8).scale(1, 1, 0.62), J.spine, figMat, figEdge, 0, 0.25, 0);
  part(new THREE.CylinderGeometry(0.045, 0.058, 0.09, 6), J.spine, figMat, figEdge, 0, 0.52, 0);
  J.head = joint(J.spine, 0, 0.56, 0);
  part(new THREE.IcosahedronGeometry(0.115, 1).scale(0.88, 1.12, 0.98), J.head, figMat, figEdge, 0, 0.12, 0.005);
  for (let i = 0; i < 11; i++) { // swept-back hair spikes
    const a = (i / 11) * Math.PI * 2, r = i % 2 ? 0.05 : 0.075;
    const s = part(new THREE.ConeGeometry(0.034, 0.13 + (i % 3) * 0.025, 4), J.head, figMat, figEdge, Math.sin(a) * r, 0.235, Math.cos(a) * r - 0.01);
    s.rotation.set(Math.cos(a) * 0.55 - 0.25, 0, -Math.sin(a) * 0.6);
  }
  for (const sx of [-1, 1]) {
    const k = sx < 0 ? 'R' : 'L';
    const sh = (J['sh' + k] = joint(J.spine, sx * 0.255, 0.43, 0));
    part(limb(0.05, 0.27), sh);
    const el = (J['el' + k] = joint(sh, 0, -0.29, 0));
    part(limb(0.042, 0.25), el);
    J['hand' + k] = part(new THREE.BoxGeometry(0.07, 0.095, 0.04), el, figMat, figEdge, 0, -0.32, 0);
    const hip = (J['hip' + k] = joint(fig, sx * 0.1, -0.05, 0));
    part(limb(0.07, 0.42), hip);
    const kn = (J['kn' + k] = joint(hip, 0, -0.44, 0));
    part(limb(0.055, 0.4), kn);
    part(new THREE.BoxGeometry(0.09, 0.06, 0.24), kn, figMat, figEdge, 0, -0.45, 0.07);
    // suit plates (assemble on the standing frame)
    const pad = part(new THREE.BoxGeometry(0.17, 0.06, 0.17), sh, figMat, suitEdge, sx * 0.02, 0.05, 0); pad.rotation.z = -sx * 0.25;
    suit.push(pad,
      part(new THREE.CylinderGeometry(0.058, 0.05, 0.17, 6), el, figMat, suitEdge, 0, -0.16, 0),
      part(new THREE.CylinderGeometry(0.072, 0.06, 0.27, 6), kn, figMat, suitEdge, 0, -0.2, 0),
      part(new THREE.CylinderGeometry(0.085, 0.075, 0.2, 6), hip, figMat, suitEdge, 0, -0.2, 0));
  }
  suit.push(part(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 8).scale(1, 1, 0.66), fig, figMat, suitEdge, 0, 0.07, 0));
  suit.push(part(new THREE.CylinderGeometry(0.215, 0.19, 0.2, 8).scale(1, 1, 0.66), J.spine, figMat, suitEdge, 0, 0.37, 0));
  // chest emblem: triangular mark echoing the logo silhouette
  const tri = new THREE.Shape(); tri.moveTo(0, 0.075); tri.quadraticCurveTo(0.06, 0.0, 0.075, -0.06); tri.quadraticCurveTo(0, -0.035, -0.075, -0.06); tri.quadraticCurveTo(-0.06, 0, 0, 0.075);
  const em = new THREE.Mesh(new THREE.ShapeGeometry(tri), emblemMat); em.position.set(0, 0.37, 0.145); J.spine.add(em); suit.push(em);
})();

// seated ↔ standing pose
function setPose(p) {
  const L = THREE.MathUtils.lerp;
  fig.position.y = L(0.5, 0.97, p);
  J.spine.rotation.x = L(0.1, 0, p);
  J.head.rotation.x = L(-0.06, 0, p);
  for (const sx of [-1, 1]) {
    const k = sx < 0 ? 'R' : 'L';
    J['sh' + k].rotation.set(L(-0.72, 0, p), 0, L(0, sx * 0.62, p));
    J['el' + k].rotation.set(L(-0.98, 0, p), 0, L(0, sx * 0.12, p));
    J['hip' + k].rotation.set(L(-1.5, 0, p), 0, L(0, sx * 0.07, p));
    J['kn' + k].rotation.set(L(1.5, 0, p), 0, 0);
  }
}
// drawn after the seated scan, so a fading mannequin can never punch dark holes into those particles
fig.traverse((o) => { o.renderOrder = 8; });
setPose(0); fig.updateMatrixWorld(true);
const HEAD = new THREE.Vector3(); J.head.localToWorld(HEAD.set(0, 0.12, 0.02));

// — workstation (polygon chair, desk, laptop): built further down, around the seated scan —
const desk = new THREE.Group();

// — floor: polar HUD grid —
const floor = new THREE.Group(); scene.add(floor);
const floorMat = new THREE.LineBasicMaterial({ color: 0xb9ff39, transparent: true, opacity: 0 });
const floorMat2 = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
const spin = [];
(function buildFloor() {
  const ring = (r, mat, dash = 0) => {
    const pts = []; const n = 128;
    for (let i = 0; i < n; i++) { if (dash && Math.floor(i / dash) % 2) continue; const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; pts.push(Math.cos(a) * r, 0, Math.sin(a) * r, Math.cos(b) * r, 0, Math.sin(b) * r); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const l = new THREE.LineSegments(g, mat); floor.add(l); return l;
  };
  ring(0.55, floorMat); spin.push([ring(0.8, floorMat, 6), 0.25]); ring(1.2, floorMat2); spin.push([ring(1.65, floorMat, 3), -0.12]); ring(2.3, floorMat2); spin.push([ring(3.1, floorMat2, 10), 0.05]);
  const pts = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.2832, r0 = i % 4 ? 1.2 : 0.8, r1 = i % 4 ? 1.3 : 2.3; pts.push(Math.cos(a) * r0, 0, Math.sin(a) * r0, Math.cos(a) * r1, 0, Math.sin(a) * r1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); floor.add(new THREE.LineSegments(g, floorMat2));
})();

// — head rings (identity frame) —
const rings = new THREE.Group(); rings.position.copy(HEAD); scene.add(rings);
const ringMat = new THREE.LineBasicMaterial({ color: 0xb9ff39, transparent: true, opacity: 0 });
const ringMat2 = new THREE.LineBasicMaterial({ color: 0xff5c9d, transparent: true, opacity: 0 });
// two orbit rings, each tilted in its own plane so they read as 3D hoops around the head, turning slowly
[[0.47, 6, ringMat, 0.1, 0.6, 0.32], [0.54, 0, ringMat2, -0.07, -0.5, -0.38]].forEach(([r, dash, mat, sp, tx, ty]) => {
  const pts = []; const n = 160;
  for (let i = 0; i < n; i++) { if (dash && Math.floor(i / dash) % 2) continue; if (!dash && (i % 80) > 46) continue; const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; pts.push(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(b) * r, Math.sin(b) * r, 0); }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832, r1 = r * (i % 6 ? 1.02 : 1.05); pts.push(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(a) * r1, Math.sin(a) * r1, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const hold = new THREE.Group(); hold.rotation.set(tx, ty, 0); rings.add(hold);
  const l = new THREE.LineSegments(g, mat); hold.add(l); spin.push([l, sp, 'z']);
});

// — dust —
(function dust() {
  const n = 500, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 9; pos[i * 3 + 1] = Math.random() * 4; pos[i * 3 + 2] = (Math.random() - 0.5) * 9; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9aa39a, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.45, depthWrite: false })));
})();

// — face scan: the photo as a depth-displaced particle cloud —
const FS = 0.66, GRID = 250;
const faceU = { uMapA: { value: null }, uMapB: { value: null }, uTime: U.time, uHolo: { value: 0 }, uMorph: { value: 0 }, uDepth: { value: 0.3 }, uAlpha: { value: 0 }, uDissolve: { value: 0 }, uGlitch: { value: 0 }, uScan: { value: -1 }, uPx: { value: 1 }, uAcc: { value: ACC }, uPink: { value: PINK } };
let faceGeo = null;
function buildPairs(imA, imB) {
  const read = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return { d: x.getImageData(0, 0, im.width, im.height).data, w: im.width, h: im.height }; };
  const a = read(imA), b = read(imB), G = GRID, LA = [], LB = [];
  const mask = (img, u, v) => img.d[(Math.min(img.h - 1, Math.floor((1 - v) * img.h)) * img.w + Math.min(img.w - 1, Math.floor(u * img.w))) * 4 + 2] > 127;
  for (let y = G - 1; y >= 0; y--) for (let x = 0; x < G; x++) { const u = (x + 0.5) / G, v = (y + 0.5) / G;   // top row first
    if (Math.abs(u - 0.5) < 0.34 && mask(a, u, v)) LA.push(u, v);
    if (Math.hypot(u - 0.5, v - 0.5) < 0.5 && mask(b, u, v)) LB.push(u, v); }
  const nA = LA.length / 2, nB = LB.length / 2, N = Math.max(nA, nB), aA = new Float32Array(N * 2), aB = new Float32Array(N * 2), aR = new Float32Array(N);
  for (let k = 0; k < N; k++) { const ia = Math.floor(k * nA / N), ib = Math.floor(k * nB / N); aA[k * 2] = LA[ia * 2]; aA[k * 2 + 1] = LA[ia * 2 + 1]; aB[k * 2] = LB[ib * 2]; aB[k * 2 + 1] = LB[ib * 2 + 1]; const q = Math.sin(k * 12.9898) * 43758.5453; aR[k] = q - Math.floor(q); }
  faceGeo.setAttribute('aA', new THREE.BufferAttribute(aA, 2)); faceGeo.setAttribute('aB', new THREE.BufferAttribute(aB, 2)); faceGeo.setAttribute('aR', new THREE.BufferAttribute(aR, 1));
  faceGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); faceGeo.setDrawRange(0, N);
  if (thinK > 1) thinFace();   // light mode: every other particle
}
// frame 1 → 2: the logo flies to its corner first; only once it has settled do the particles re-form, and the rest of frame 2 builds after
let morph = 0, holdUntil = 0;
const face = new THREE.Group(); face.position.copy(HEAD).add(new THREE.Vector3(-0.01, 0.045, -0.06)); scene.add(face);
(function buildFace() {
  // Each particle has a home in the boot portrait (aA) and a home in the face scan (aB). Both lists are ordered top-to-bottom,
  // so on START the portrait's particles fly across and re-form as the scan: hair to hair, face to face, shoulders to neck.
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2); g.setDrawRange(0, 0); faceGeo = g;
  const m = new THREE.ShaderMaterial({
    uniforms: faceU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 aA, aB; attribute float aR;
      uniform sampler2D uMapA, uMapB; uniform float uTime,uMorph,uDepth,uDissolve,uGlitch,uScan,uPx; varying float vL; varying float vS; varying float vR; varying float vC; varying float vE; varying float vF;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      void main(){ float r = aR; vR = r;
        float e = smoothstep(0., 1., clamp(uMorph*1.45 - r*.45, 0., 1.)); vE = e;      // each particle leaves at its own moment
        float fly = sin(3.14159*e); vF = fly;
        vec4 ta = texture2D(uMapA, aA), tb = texture2D(uMapB, aB);
        vL = mix(max(ta.r, .24), tb.r, e);
        // boot portrait: ragged torn sides, dissolving toward the bottom
        float bph = fract(uTime*.55), env = smoothstep(0., .04, bph)*smoothstep(.3, .18, bph);
        float gb = h(vec2(floor(aA.y*46.), floor(uTime*30.))), tear = step(.8, gb)*(h(vec2(floor(aA.y*46.), floor(uTime*30.) + 9.)) - .5)*env;
        float edge = tear + step(.86, h(vec2(floor(aA.y*46.), 9.)))*(h(vec2(floor(aA.y*46.), 4.)) - .5)*.35;
        float tri = smoothstep(.33, .3, abs(aA.x - .5) + edge*.07)*smoothstep(.0, .2, aA.y + (r - .5)*.1);
        vC = mix(tri, 1. - smoothstep(.37, .5, length(aB - .5)), e);
        vec3 pA = vec3((aA - .5)*${FS.toFixed(2)}, ta.g*uDepth*${(FS * 0.5).toFixed(3)}), pB = vec3((aB - .5)*${FS.toFixed(2)}, tb.g*uDepth*${(FS * 0.5).toFixed(3)});
        pA.x += (1. - e)*tear*.2;
        vec3 p = mix(pA, pB, e);
        // the flight: a curved arc out toward the camera, with a slight swirl about the head
        vec3 dir = normalize(vec3(h(aA*3.1) - .5, h(aA*7.3) - .5, .35 + h(aA*5.9)));
        p += dir*fly*(.05 + .13*r);
        float ang = fly*(r - .5)*1.1, ca = cos(ang), sa = sin(ang); p.xz = vec2(ca*p.x - sa*p.z, sa*p.x + ca*p.z);
        float yy = mix(aA.y, aB.y, e), band = step(.86, h(vec2(floor(yy*26.), floor(uTime*30.))));
        p.x += band*uGlitch*(h(vec2(floor(yy*26.), 3.)) - .5)*.16;
        vS = smoothstep(.035, 0., abs(aB.y - uScan))*e;
        p.z += vS*.012;
        vec3 dd = normalize(vec3(h(aB*3.1) - .5, h(aB*7.3) - .2, h(aB*5.9) - .5));
        p += dd*uDissolve*(.25 + r*.9) + vec3(0., uDissolve*uDissolve*.35, 0.);
        vec4 mv = modelViewMatrix*vec4(p, 1.);
        float ps = uPx*(.55 + vL*.9 + vS*.8)*mix(1., .8 + r*.5, e)*(1. + .35*fly)/-mv.z;
        vC *= min(1., ps*ps); gl_PointSize = max(ps, 1.);
        gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uAlpha,uDissolve,uTime; uniform vec3 uAcc; varying float vL; varying float vS; varying float vR; varying float vC; varying float vE; varying float vF;
      void main(){ if (vC < .01) discard; vec2 c = gl_PointCoord - .5; float d = length(c); if (d > .5) discard;
        float lum = pow(vL, 1.25);
        vec3 photo = vec3(.42, 1., .1)*pow(lum, 1.5)*2.4*(.55 + .45*step(.5, fract(gl_FragCoord.y/3.)));   // boot: green duotone with hard scanlines
        vec3 holo = mix(vec3(.04,.1,.06), mix(uAcc, vec3(1.), lum*lum), lum)*(1.45 + .35*sin(gl_FragCoord.y*1.6 + uTime*4.));
        vec3 col = mix(photo, holo, vE) + uAcc*vS*.9 + uAcc*vF*.35;   // particles glow a little brighter while in flight
        float a = vC*uAlpha*(1. - uDissolve)*smoothstep(.5, .15, d)*(.5 + lum*.6);
        gl_FragColor = vec4(col*a, 1.); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; face.add(pts);
  let left = 2;
  [['uMapA', 'faceBoot'], ['uMapB', 'face']].forEach(([k, name]) => {
    const img = new Image();
    img.onload = () => { const t = new THREE.Texture(img); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; faceU[k].value = t;
      if (--left === 0) { buildPairs(faceU.uMapA.value.image, faceU.uMapB.value.image); target.faceA = 1; document.body.classList.add('ready'); } };
    setSrc(img, name);
  });
})();

// — seated scan (projects frame): the side-view photo as a particle hologram, facing the frame's camera —
const SEAT_H = 1.78, SEAT_W = SEAT_H * A.seatAspect, SGX = 460, SGY = Math.round(SGX / A.seatAspect);
const seatU = { uMap: { value: null }, uTime: U.time, uA: { value: 0 }, uGlitch: { value: 0 }, uPx: { value: 1 }, uAcc: { value: ACC }, uPink: { value: PINK } };
const seat = new THREE.Group(); scene.add(seat);
const seatFig = new THREE.Group(); seat.add(seatFig);
seat.rotation.y = Math.atan2(-3, 1.05);
seat.position.set(0, SEAT_H / 2 - 0.085, 0).add(new THREE.Vector3(0.17, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), seat.rotation.y));
(function buildSeat() {
  const n = SGX * SGY, uv = new Float32Array(n * 2);
  for (let y = 0, i = 0; y < SGY; y++) for (let x = 0; x < SGX; x++, i++) { uv[i * 2] = (x + 0.5) / SGX; uv[i * 2 + 1] = (y + 0.5) / SGY; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const m = new THREE.ShaderMaterial({
    uniforms: seatU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform sampler2D uMap; uniform float uTime,uA,uGlitch,uPx; varying float vL; varying float vR; varying float vK; varying float vS; varying float vY; varying float vX;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec4 t = texture2D(uMap, uv); float r = h(uv*77.3); vR = r; vL = max(t.r, .2); vY = uv.y; vX = uv.x;
        vS = 0.;
        if (t.b < .5) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
        vec3 p = vec3((uv.x - .5)*${SEAT_W.toFixed(3)}, (uv.y - .5)*${SEAT_H.toFixed(3)}, t.g*.14);
        p.xy += (vec2(h(uv*13.1), h(uv*29.7)) - .5)*${(SEAT_W / SGX * 0.9).toFixed(5)};   // break the grid up so it never shows as a checker pattern
        // lower legs reach forward toward the camera (near foot more than far foot), so the shoes land on the floor in front of the chair
        p.z += (1. - smoothstep(-.75, -.3, p.y))*mix(.15, .05, smoothstep(.04, .12, p.x));
        float band = step(.88, h(vec2(floor(uv.y*40.), floor(uTime*18.))));
        p.x += band*uGlitch*(h(vec2(floor(uv.y*40.), 3.)) - .5)*.3;
        float k = smoothstep(0., 1., clamp(uA*1.5 - r*.5, 0., 1.)); vK = k;   // staggered assemble
        vec3 dir = normalize(vec3(h(uv*3.1) - .5, h(uv*7.3) - .35, h(uv*5.9) - .5));
        p += dir*(1. - k)*(.3 + r*.9);
        vec4 mv = modelViewMatrix*vec4(p, 1.);
        float ps = uPx*(.6 + vL*.8 + vS*.3)*(.8 + r*.5)/-mv.z; vK *= min(1., ps*ps); gl_PointSize = max(ps, 1.);
        gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uAcc,uPink; varying float vL; varying float vR; varying float vK; varying float vS; varying float vY; varying float vX;
      void main(){ float d = length(gl_PointCoord - .5); if (d > .5 || vK < .01) discard;
        float lum = pow(vL, 1.15);
        vec3 col = mix(vec3(.05,.12,.07), mix(uAcc, vec3(1.), lum*lum), lum)*(1.35 + .12*sin(gl_FragCoord.y*1.6 + uTime*4.));
        float lit = smoothstep(.36, .62, vX)*smoothstep(.2, .5, vY)*(.85 + .15*sin(uTime*1.7));   // light from the screens falls on face, chest and hands
        col = mix(col, vec3(.45, .85, 1.)*(.35 + lum*1.5), lit*.5);
        gl_FragColor = vec4(col*vK*smoothstep(.5, .15, d)*(.55 + lum*.9), 1.); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6; seatFig.add(pts); thinnable(pts, SGX);
  const img = new Image();
  img.onload = () => { const t = new THREE.Texture(img); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; seatU.uMap.value = t; };
  loadLater(() => setSrc(img, 'seat'));
})();

// polygon chair, desk and laptop in the scan's own space: x = photo right, y = up, z = toward the camera.
// They are real 3D, so they shift against the figure as the view moves, and hide what sits behind them.
const FLOOR = -(SEAT_H / 2 - 0.085);
deferBuild(function buildFurniture() {
  seat.add(desk);
  const box = (w, h, d, x, y, z, rz = 0) => { const m = part(new THREE.BoxGeometry(w, h, d), desk, deskMat, deskEdge, x, y, z); m.rotation.z = rz; return m; };
  const TOP = -0.162;                                                                // keyboard deck at his fingertips
  box(0.86, 0.025, 0.56, 0.35, TOP - 0.0125, 0.02);                                 // desk top, its near end at his belly
  for (const x of [0.37, 0.75]) for (const z of [-0.2, 0.24]) box(0.045, TOP - 0.025 - FLOOR, 0.045, x, (TOP - 0.025 + FLOOR) / 2, z);   // legs clear of his feet
  box(0.42, 0.012, 0.012, 0.56, FLOOR + 0.12, -0.2); box(0.42, 0.012, 0.012, 0.56, FLOOR + 0.12, 0.24);   // stretchers
  box(0.24, 0.012, 0.26, 0.1, TOP + 0.006, 0.0);                                   // laptop base, under his fingers
  box(0.008, 0.25, 0.26, 0.27, TOP + 0.108, 0.0, -0.62);                           // laptop screen
  // front panel on the camera side of the desk: drawn over his figure, so his lap and knees sit behind the desk
  { const ap = part(new THREE.BoxGeometry(0.86, 0.15, 0.02), desk, apronMat, apronEdge, 0.35, TOP - 0.025 - 0.075, 0.3); ap.renderOrder = 8; ap.children.forEach((c) => (c.renderOrder = 8)); }
  // floor grid and a soft glow where his shoes meet the ground, so his feet read as standing on the floor
  { const fg = []; for (let x = -0.7; x <= 1.21; x += 0.15) fg.push(x, FLOOR + 0.002, -0.45, x, FLOOR + 0.002, 0.6); for (let z = -0.45; z <= 0.61; z += 0.15) fg.push(-0.7, FLOOR + 0.002, z, 1.2, FLOOR + 0.002, z);
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(fg, 3)); desk.add(new THREE.LineSegments(gg, floorGrid)); }
  box(0.33, 0.06, 0.42, -0.215, -0.35, 0.02);                                      // chair seat
  box(0.05, 0.46, 0.38, -0.395, -0.06, 0.02, 0.08);                                 // back rest
  part(new THREE.CylinderGeometry(0.028, 0.028, 0.34, 6), desk, deskMat, deskEdge, -0.215, -0.56, 0.02);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3, sp = box(0.3, 0.03, 0.045, -0.215 + Math.cos(a) * 0.15, FLOOR + 0.07, 0.02 + Math.sin(a) * 0.15); sp.rotation.y = -a;
    part(new THREE.IcosahedronGeometry(0.03, 0), desk, deskMat, deskEdge, -0.215 + Math.cos(a) * 0.3, FLOOR + 0.03, 0.02 + Math.sin(a) * 0.3); }
});
{ const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(185,255,57,.75)'); g.addColorStop(0.45, 'rgba(185,255,57,.22)'); g.addColorStop(1, 'rgba(185,255,57,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }); seat.userData.contact = mat;
  for (const [x, z, w] of [[0.0, 0.13, 0.36], [0.2, 0.03, 0.34]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.13), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, FLOOR + 0.004, z); m.renderOrder = 4; seat.add(m); } }
{ const ang = -0.35, px = -0.215, pz = 0.02, c = Math.cos(ang), sn = Math.sin(ang);
  desk.rotation.y = ang; desk.position.set(px - (c * px + sn * pz), 0, pz - (-sn * px + c * pz)); }
seat.updateMatrixWorld(true);

// — floating holographic interface around the workstation: screens, dials and rings in the air, tied to the hands —
const holo = { panels: [], lines: new THREE.LineBasicMaterial({ color: 0x7fe3ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
  pink: new THREE.LineBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), spin: [], project: 0, chartT: 0 };
const HAND = new THREE.Vector3((A.seatHand[0] - 0.5) * SEAT_W, (A.seatHand[1] - 0.5) * SEAT_H + 0.01, 0.08);
function glowTex() {
  if (holo.glow) return holo.glow;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(110,215,255,.55)'); g.addColorStop(0.45, 'rgba(70,170,255,.16)'); g.addColorStop(1, 'rgba(40,120,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128); return (holo.glow = new THREE.CanvasTexture(cv));
}
const holoBg = (c, W, H) => {   // lit glass: brighter toward the top edge, fine scanlines
  c.clearRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(120,225,255,.2)'); g.addColorStop(0.35, 'rgba(90,190,255,.07)'); g.addColorStop(1, 'rgba(90,190,255,.12)');
  c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(160,235,255,.05)'; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1);
};
const HDX = HAND.x - 0.271, HDY = HAND.y - 0.009;   // offsets from the earlier pose
function holoPanel(w, h, x, y, z, ry, rx, cw, ch, base) { x += HDX; y += HDY;
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const tex = new THREE.CanvasTexture(cv); tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const g = new THREE.Group(); g.position.set(x, y, z); seat.add(g);
  // bend onto a cylinder centred on the subject: concave toward him, text still reading left-to-right from the camera
  const CX = -0.05, CZ = 0.35, th = Math.atan2(x - CX, z - CZ), sg = Math.cos(th) >= 0 ? 1 : -1;
  const rb = w / 1.2, ox = x - Math.sin(th) * rb, oz = z - Math.cos(th) * rb;   // bend radius set by the panel's width, axis on the line to the subject
  const bend = (px, py) => { const a = th + (px / rb) * sg; return [ox + rb * Math.sin(a) - x, py, oz + rb * Math.cos(a) - z]; };
  const bendGeo = (geo) => { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const v = bend(P.getX(i), P.getY(i)); P.setXYZ(i, v[0], v[1], v[2]); } P.needsUpdate = true; return geo; };
  const U3 = { map: { value: tex }, uOp: { value: 0 }, uTime: U.time, uTx: { value: new THREE.Vector2(1 / cw, 1 / ch) }, uAsp: { value: w / h } };
  const geo = bendGeo(new THREE.PlaneGeometry(w, h, 32, 1)); geo.computeVertexNormals();
  // glass sheet: content is softly haloed (no hard pixel edges), brightness falls off where the curve turns away,
  // edges catch light like curved glass, and the frame is a soft lit band rather than a 1px line
  const glass = new THREE.ShaderMaterial({ uniforms: U3, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position, 1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform float uOp, uTime, uAsp; uniform vec2 uTx; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        vec4 t = texture2D(map, vUv);
        vec4 halo = vec4(0.); for (int i = 0; i < 8; i++) { float a = float(i)*.785; halo += texture2D(map, vUv + vec2(cos(a), sin(a))*uTx*3.5); }
        halo /= 8.;
        float f = abs(dot(normalize(vN), normalize(vV)));                       // 1 where the glass faces us, lower where the curve turns away
        vec2 e = min(vUv, 1. - vUv)*vec2(uAsp, 1.);
        float frame = exp(-min(e.x, e.y)*55.)*.55 + exp(-min(e.x, e.y)*14.)*.12;
        float rim = pow(1. - f, 2.);
        vec3 tint = vec3(.45, .85, 1.);
        vec3 col = t.rgb*t.a*mix(.45, 1.05, f) + halo.rgb*halo.a*.55            // content, dimmer on the turned-away side, with a soft halo
                 + tint*(.035 + .12*rim)                                        // the sheet itself, catching light toward its curved edges
                 + tint*frame*mix(.6, 1.2, rim);                                // soft lit frame
        col *= .94 + .06*sin(vUv.y*180. - uTime*3.);                            // faint scanlines
        gl_FragColor = vec4(col*uOp, 1.); }` });
  const m = new THREE.Mesh(geo, glass); m.renderOrder = 6; g.add(m); m.material.opacity = 0;
  // a dim back plate a little behind it gives the sheet some thickness and parallax as the view swings
  { const bg = bendGeo(new THREE.PlaneGeometry(w * 1.03, h * 1.05, 32, 1)); const back = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: U3, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`,
      fragmentShader: `uniform float uOp, uAsp; varying vec2 vUv; void main(){ vec2 e = min(vUv, 1. - vUv)*vec2(uAsp, 1.); float fr = exp(-min(e.x, e.y)*40.); gl_FragColor = vec4(vec3(.4, .8, 1.)*(.025 + fr*.18)*uOp, 1.); }` }));
    const n = [CX - x, CZ - z], nl = Math.hypot(n[0], n[1]); back.position.set(-n[0] / nl * 0.03, -0.006, -n[1] / nl * 0.03); back.renderOrder = 5; g.add(back); }
  // corner ticks
  const c = [], t = Math.min(w, h) * 0.14;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) c.push(sx * (w / 2 + 0.012), sy * (h / 2 + 0.012), 0, sx * (w / 2 + 0.012 - t), sy * (h / 2 + 0.012), 0, sx * (w / 2 + 0.012), sy * (h / 2 + 0.012), 0, sx * (w / 2 + 0.012), sy * (h / 2 + 0.012 - t), 0);
  for (let i = 0; i < c.length; i += 3) { const v = bend(c[i], c[i + 1]); c[i] = v[0]; c[i + 1] = v[1]; c[i + 2] = v[2]; }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(c, 3)); const tick = new THREE.LineBasicMaterial({ color: 0x7fe3ff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }); g.add(new THREE.LineSegments(cg, tick));
  const gl = new THREE.Mesh(bendGeo(new THREE.PlaneGeometry(w * 1.9, h * 2.2, 24, 1)), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  gl.renderOrder = 4; g.add(gl);
  const pn = { g, m, gl, tex, cv, ctx: cv.getContext('2d'), y, base, ph: holo.panels.length * 1.7, w, h, corner: new THREE.Vector3(...bend(-w / 2, -h / 2)), tick };
  holo.panels.push(pn); return pn;
}
const MONO = '"JetBrains Mono", monospace', DISP = '"Unbounded", sans-serif';
const rnd = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const P_MAIN = holoPanel(0.42, 0.252, 0.4, 0.235, -0.04, -0.6, 0, 640, 384, 1.0);        // active project screen, close to the hands
const P_CHART = holoPanel(0.46, 0.27, 0.47, 0.73, -0.95, -0.3, 0.1, 384, 226, 0.5);      // live chart, far behind
const P_LIST = holoPanel(0.22, 0.44, 1.4, 0.34, -0.45, -0.85, 0, 200, 400, 0.6);         // scrolling feed, middle distance
const P_DIAL = holoPanel(0.2, 0.2, 0.86, 0.53, -0.3, -0.7, 0.08, 256, 256, 0.55);      // dial, up and to the right, clear of the project panel
function drawMain(i) {
  holo.project = i; const { ctx: c, cv, tex } = P_MAIN, pr = P.projects[i], W = cv.width, H = cv.height;
  holoBg(c, W, H);
  c.fillStyle = '#ff5c9d'; c.font = `500 20px ${MONO}`; c.fillText(`FILE ${String(i + 1).padStart(2, '0')} / ${String(P.projects.length).padStart(2, '0')}`, 28, 44);
  c.fillStyle = '#8fe9ff'; c.fillRect(W - 150, 30, 122, 4); c.fillRect(W - 90, 42, 62, 4);
  c.fillStyle = '#fff'; let fs = 40; do { c.font = `700 ${fs}px ${DISP}`; fs -= 2; } while (c.measureText(pr.name).width > W - 56 && fs > 16); c.fillText(pr.name, 28, 104);
  c.fillStyle = '#8fe9ff'; c.font = `400 17px ${MONO}`; let st = pr.stack; while (c.measureText(st).width > W - 56) st = st.slice(0, st.lastIndexOf('·')).trim(); c.fillText(st, 28, 138);
  c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(28, 158, W - 56, 2);
  for (let k = 0; k < 8; k++) { const ind = Math.floor(rnd(i * 13 + k) * 3) * 26, len = 90 + rnd(i * 7 + k * 3) * 300;
    c.fillStyle = k % 4 === 1 ? '#8fe9ff' : k % 5 === 3 ? '#ff5c9d' : 'rgba(255,255,255,.8)'; c.fillRect(28 + ind, 184 + k * 23, len, 7);
    if (rnd(i + k * 5) > 0.5) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(28 + ind + len + 12, 184 + k * 23, 40 + rnd(k + i) * 90, 7); } }
  tex.needsUpdate = true; P_MAIN.pulse = 1;
}
function drawChart(t) {
  const { ctx: c, cv, tex } = P_CHART, W = cv.width, H = cv.height; holoBg(c, W, H);
  c.fillStyle = '#8fe9ff'; c.font = `500 15px ${MONO}`; c.fillText('THROUGHPUT // LIVE', 18, 30);
  c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath();
  for (let k = 0; k < 14; k++) { const v = 0.5 + 0.3 * Math.sin(t * 1.3 + k * 0.7 + holo.project) + 0.18 * Math.sin(t * 2.9 + k * 1.9), x = 26 + k * 25, bh = v * (H - 80);
    c.fillStyle = k === 13 ? '#ff5c9d' : 'rgba(120,225,255,.75)'; c.fillRect(x, H - 22 - bh, 14, bh); const ly = H - 40 - (0.5 + 0.35 * Math.sin(t * 0.9 + k * 0.5)) * (H - 90); k ? c.lineTo(x + 7, ly) : c.moveTo(x + 7, ly); }
  c.stroke(); tex.needsUpdate = true;
}
// the floating project screen only repeated the project file panel, so it is taken out of the scene
seat.remove(P_MAIN.g); holo.panels.splice(holo.panels.indexOf(P_MAIN), 1);
deferBuild(function drawStatic() {
  let { ctx: c, cv, tex } = P_LIST; tex.wrapT = THREE.RepeatWrapping;
  for (let k = 0; k < 20; k++) { c.fillStyle = k % 5 === 2 ? '#ff5c9d' : k % 3 ? 'rgba(255,255,255,.75)' : '#8fe9ff'; c.fillRect(16, 6 + k * 20, 8, 8); c.fillRect(34, 7 + k * 20, 50 + rnd(k) * 110, 6); }
  tex.needsUpdate = true;
  ({ ctx: c, cv, tex } = P_DIAL); c.translate(128, 128); c.lineCap = 'butt';
  c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, 96, 0, 6.2832); c.stroke();
  c.strokeStyle = '#8fe9ff'; c.beginPath(); c.arc(0, 0, 96, -1.57, 2.7); c.stroke();
  c.strokeStyle = '#ff5c9d'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 74, 0.4, 3.9); c.stroke();
  for (let k = 0; k < 36; k++) { const a = (k / 36) * 6.2832; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(Math.cos(a) * 110, Math.sin(a) * 110); c.lineTo(Math.cos(a) * (k % 3 ? 116 : 124), Math.sin(a) * (k % 3 ? 116 : 124)); c.stroke(); }
  c.fillStyle = '#fff'; c.font = `700 40px ${DISP}`; c.textAlign = 'center'; c.fillText('500+', 0, 8); c.fillStyle = '#8fe9ff'; c.font = `500 14px ${MONO}`; c.fillText('SOLVED', 0, 32); tex.needsUpdate = true;
});
(function holoLines() {
  const circle = (r, dash, y, mat, sp) => { const pts = [], n = 96;
    for (let i = 0; i < n; i++) { if (dash && Math.floor(i / dash) % 2) continue; const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; pts.push(Math.cos(a) * r, 0, Math.sin(a) * r, Math.cos(b) * r, 0, Math.sin(b) * r); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const l = new THREE.LineSegments(g, mat); l.position.set(HAND.x, y, HAND.z); l.renderOrder = 6; seat.add(l); holo.spin.push([l, sp]); };
  circle(0.15, 4, HAND.y - 0.045, holo.lines, 0.9); circle(0.2, 0, HAND.y - 0.045, holo.lines, 0); circle(0.25, 12, HAND.y - 0.045, holo.pink, -0.4); circle(0.11, 2, HAND.y + 0.1, holo.lines, -1.4);
  // beams from the fingertips to the screens they drive
  const pts = [];
  for (const pn of [P_CHART, P_LIST]) { const c = pn.g.localToWorld(pn.corner.clone()); seat.worldToLocal(c); const tip = HAND.clone().add(new THREE.Vector3(0.03, 0.02, 0)); pts.push(tip.x, tip.y, tip.z, c.x, c.y, c.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const l = new THREE.LineSegments(g, holo.lines); l.renderOrder = 6; seat.add(l);
})();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => drawMain(holo.project));
// a wireframe globe close to the camera: large, soft and see-through, so the scene has a clear foreground layer
const globe = new THREE.Group(); globe.position.set(1.02 + HDX, -0.3 + HDY, 0.95); seat.add(globe);
(function buildGlobe() {
  const mat = new THREE.LineBasicMaterial({ color: 0x7fe3ff, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
  const core = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(0.2, 14, 9)), mat); core.renderOrder = 9; globe.add(core);
  const pts = []; for (const [r, tilt] of [[0.26, 0.35], [0.3, -0.6]]) for (let i = 0; i < 80; i++) { if (Math.floor(i / 5) % 2) continue; const a = (i / 80) * 6.2832, b = ((i + 1) / 80) * 6.2832;
    pts.push(Math.cos(a) * r, Math.sin(a) * r * Math.sin(tilt), Math.sin(a) * r * Math.cos(tilt), Math.cos(b) * r, Math.sin(b) * r * Math.sin(tilt), Math.sin(b) * r * Math.cos(tilt)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const orb = new THREE.LineSegments(g, mat); orb.renderOrder = 9; globe.add(orb);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
  gl.renderOrder = 8; globe.add(gl); globe.userData = { mat, core, orb, gl };
})();
function updateHolo(dt) {
  const a = cur.seat, t = U.time.value, on = a > 0.01;
  const la = ease(clamp((a - 0.55) / 0.45, 0, 1)); holo.lines.opacity = la * 0.75; holo.pink.opacity = la * 0.9;   // beams and rings come in after the screens
  { const u = globe.userData, k = clamp(a * 2 - 1, 0, 1); globe.visible = k > 0.01; u.mat.opacity = k * 0.3; u.gl.material.opacity = k * 0.4; u.core.rotation.y = t * 0.25; u.orb.rotation.y = -t * 0.4; globe.position.y = -0.3 + HDY + Math.sin(t * 0.6) * 0.015; }
  holo.spin.forEach(([o, sp]) => { o.rotation.y += dt * sp; o.visible = on; });
  if (on && (holo.chartT += dt) > 0.12) { holo.chartT = 0; drawChart(t); }
  P_LIST.tex.offset.y = (t * 0.07) % 1;
  holo.panels.forEach((p, i) => {
    p.pulse = Math.max(0, (p.pulse || 0) - dt * 2.5);
    const k = ease(clamp(a * 1.6 - 0.12 * i - 0.05, 0, 1));                                      // screens fade in softly, a beat apart
    p.m.material.opacity = k * (p.base + 0.5 * p.pulse) * (1 - 0.1 * k * Math.abs(Math.sin(t * 9 + p.ph) * Math.sin(t * 2.3 + p.ph))); if (p.m.material.uniforms) p.m.material.uniforms.uOp.value = p.m.material.opacity; if (p.tick) p.tick.opacity = k * 0.5;
    p.gl.material.opacity = k * (0.5 + 0.6 * p.pulse) * Math.min(1, p.base + 0.25) * (0.85 + 0.15 * Math.sin(t * 1.7 + p.ph));
    p.g.position.y = p.y + Math.sin(t * 0.8 + p.ph) * 0.012; p.g.scale.setScalar(0.94 + 0.06 * k + 0.04 * p.pulse); p.g.visible = k > 0.01;
  });
}

// — standing armoured figure (experience → contact frames): a volumetric point model.
//   The front render gives the surface; a thickness map inflates it into a front shell and a back shell,
//   so it is a real 3D shape that holds up from the side, low and overhead cameras. —
const HI = A.heroInfo, HERO_H = HI.height, HERO_W = HERO_H * HI.aspect, HGX = 250, HGY = Math.round(HGX / HI.aspect);
const heroU = { uMap: { value: null }, uTime: U.time, uA: { value: 0 }, uGlitch: { value: 0 }, uPx: { value: 1 }, uAcc: { value: ACC }, uCam: { value: new THREE.Vector3(0, 0, 1) } };
const hero = new THREE.Group(); scene.add(hero);
deferBuild(function buildHero() {
  const n = HGX * HGY, uv = new Float32Array(n * 4), side = new Float32Array(n * 2);
  for (let sd = 0, i = 0; sd < 2; sd++) for (let y = 0; y < HGY; y++) for (let x = 0; x < HGX; x++, i++) { uv[i * 2] = (x + 0.5) / HGX; uv[i * 2 + 1] = (y + 0.5) / HGY; side[i] = sd ? -1 : 1; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('side', new THREE.BufferAttribute(side, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: heroU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float side; uniform sampler2D uMap; uniform float uTime,uA,uGlitch,uPx; uniform vec3 uCam; varying float vL; varying float vK; varying float vF;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec4 t = texture2D(uMap, uv); float r = h(uv*77.3 + side);
        if (t.b < .5) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
        vec3 p = vec3((uv.x - .5)*${HERO_W.toFixed(3)}, uv.y*${HERO_H.toFixed(3)} - ${HI.pad.toFixed(3)}, side*t.g*${(HI.depth * 1.45).toFixed(3)});
        // surface normal of the inflated shell (flat in the middle, turning sideways toward the outline)
        float e = .004; float gx = texture2D(uMap, uv + vec2(e, 0.)).g - texture2D(uMap, uv - vec2(e, 0.)).g, gy = texture2D(uMap, uv + vec2(0., e)).g - texture2D(uMap, uv - vec2(0., e)).g;
        vec3 nrm = normalize(vec3(-gx*2.2, -gy*1.2, side*.22));
        float facing = dot(nrm, uCam);
        vF = smoothstep(-.25, .3, facing);                                 // the shell facing away from the camera goes dim
        vL = max(t.r*t.r*1.15, .1)*mix(.55, 1., step(0., side));                   // the back has no photo detail: keep it darker
        float band = step(.88, h(vec2(floor(uv.y*46.), floor(uTime*18.))));
        p.x += band*uGlitch*(h(vec2(floor(uv.y*46.), 3.)) - .5)*.3;
        float k = smoothstep(0., 1., clamp(uA*1.6 - (1. - uv.y)*.45 - r*.15, 0., 1.)); vK = k;   // builds from the head down
        vec3 dir = normalize(vec3(h(uv*3.1) - .5, h(uv*7.3) - .3, h(uv*5.9 + side) - .5));
        p += dir*(1. - k)*(.25 + r*.8);
        vec4 mv = modelViewMatrix*vec4(p, 1.);
        float ps = uPx*(.6 + vL*.8)*(.8 + r*.5)/-mv.z; vK *= min(1., ps*ps); gl_PointSize = max(ps, 1.);
        gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uAcc; varying float vL; varying float vK; varying float vF;
      void main(){ float d = length(gl_PointCoord - .5); float a = vK*mix(.07, 1., vF); if (d > .5 || a < .01) discard;
        float lum = pow(vL, 1.15);
        vec3 col = mix(vec3(.05,.12,.07), mix(uAcc, vec3(1.), lum*lum), lum)*(1.3 + .12*sin(gl_FragCoord.y*1.6 + uTime*4.));
        gl_FragColor = vec4(col*a*smoothstep(.5, .15, d)*(.28 + lum*.6), 1.); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 7; hero.add(pts); thinnable(pts, HGX);
  const img = new Image();
  img.onload = () => { const t = new THREE.Texture(img); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; heroU.uMap.value = t; };
  loadLater(() => setSrc(img, 'hero'));
});

// — skills frame: a dedicated render of the figure as a particle cut-out, turned to face that frame's camera —
const SI = A.sideInfo, SIDE_H = SI.height, SIDE_W = SIDE_H * SI.aspect, SDY = 540, SDX = Math.round(SDY * SI.aspect);
const sideU = { uMap: { value: null }, uTime: U.time, uA: { value: 0 }, uGlitch: { value: 0 }, uPx: { value: 1 }, uAcc: { value: ACC } };
const sideFig = new THREE.Group(); sideFig.rotation.y = Math.atan2(4.3, 0.9); scene.add(sideFig);

// — credentials frame: front close-up of the face while the helmet seals, played from the video as live particles —
const MG = 300, MGY = 349, MASK_S = 1.4;   // the clip is 512×596: the original square plus a strip below it for the boots
const maskU = { uMap: { value: null }, uMap2: { value: null }, uMix: { value: 0 }, uTime: U.time, uA: { value: 0 }, uGlitch: { value: 0 }, uPx: { value: 1 }, uAcc: { value: ACC }, uClip: { value: 10 } };
const maskFig = new THREE.Group(); maskFig.position.set(0, 1.3, 0); scene.add(maskFig);
// The helmet clip is shipped as four greyscale sheets of frames (47 each, 300×349) instead of a video: the site steps
// through them itself and blends neighbouring frames, so the seal plays smoothly at any frame rate and runs backwards for free.
const MF = 187, MF_PER = 47, MF_COLS = 8, MF_RATE = 76.8, MFS = MG * MGY;   // 48 fps footage shown 1.6× faster
const maskFrames = new Uint8Array(MF * MFS); let mfReady = 0;               // frames decoded so far, in order from the first
const mfTex = () => { const t = new THREE.DataTexture(new Uint8Array(MFS), MG, MGY, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.unpackAlignment = 1; return t; };
const mfA = mfTex(), mfB = mfTex(); mfA.userData.i = mfB.userData.i = -1;
function mfShow(pos) {   // pos is a fractional frame number: blend frame ⌊pos⌋ into the next one
  if (!mfReady) return;
  const top = mfReady - 1, i0 = Math.min(Math.floor(pos), top), i1 = Math.min(i0 + 1, top);
  for (const [t, i] of [[mfA, i0], [mfB, i1]]) if (t.userData.i !== i) { t.image.data.set(maskFrames.subarray(i * MFS, (i + 1) * MFS)); t.userData.i = i; t.needsUpdate = true; }
  maskU.uMap.value = mfA; maskU.uMap2.value = mfB; maskU.uMix.value = i1 > i0 ? clamp(pos - i0, 0, 1) : 0;
}
let helmetAsked = false;
const loadHelmet = () => {
  if (helmetAsked) return; helmetAsked = true;
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  const sheet = (a) => asset('maskFrames' + a).then((u) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; })).then((im) => {
    cv.width = im.width; cv.height = im.height; cx.drawImage(im, 0, 0); const d = cx.getImageData(0, 0, im.width, im.height).data, W = im.width;
    const n = Math.min(MF_PER, MF - a * MF_PER);
    for (let k = 0; k < n; k++) {
      const ox = (k % MF_COLS) * MG, oy = Math.floor(k / MF_COLS) * MGY, base = (a * MF_PER + k) * MFS;
      for (let y = 0; y < MGY; y++) { const src = ((oy + MGY - 1 - y) * W + ox) * 4, dst = base + y * MG; for (let x = 0; x < MG; x++) maskFrames[dst + x] = d[src + x * 4]; }   // bottom row first, as the texture expects
    }
    mfReady = a * MF_PER + n; mfA.userData.i = mfB.userData.i = -1;
  });
  [0, 1, 2, 3].reduce((p, a) => p.then(() => sheet(a)), Promise.resolve()).catch(() => {});
};
deferBuild(function buildMask() {
  const n = MG * MGY, uv = new Float32Array(n * 2);
  for (let y = 0, i = 0; y < MGY; y++) for (let x = 0; x < MG; x++, i++) { uv[i * 2] = (x + 0.5) / MG; uv[i * 2 + 1] = (y + 0.5) / MGY; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const m = new THREE.ShaderMaterial({
    uniforms: maskU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform sampler2D uMap, uMap2; uniform float uTime,uA,uGlitch,uPx,uClip,uMix; varying float vL; varying float vK;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      void main(){ float l = mix(texture2D(uMap, uv).r, texture2D(uMap2, uv).r, uMix); float r = h(uv*77.3);
        if (l < .045) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
        vL = l;
        vec2 q = vec2(uv.x - .5, uv.y*1.1641 - .6641);
        vec3 p = vec3(q*${MASK_S.toFixed(2)}, (.25 - dot(q, q))*.28 + l*.04);          // gentle dome so it is not a flat screen
        float band = step(.88, h(vec2(floor(uv.y*46.), floor(uTime*18.))));
        p.x += band*uGlitch*(h(vec2(floor(uv.y*46.), 3.)) - .5)*.3;
        float k = smoothstep(0., 1., clamp(uA*1.5 - r*.5, 0., 1.)); vK = k;
        vec3 dir = normalize(vec3(h(uv*3.1) - .5, h(uv*7.3) - .4, h(uv*5.9) - .5));
        p += dir*(1. - k)*(.25 + r*.8);
        vec4 mv = modelViewMatrix*vec4(p, 1.);
        float ps = uPx*(.65 + vL*.7)*(.85 + r*.4)/-mv.z; vK *= min(1., ps*ps*3.)*smoothstep(.045, .09, l)*(1. - smoothstep(uClip - .03, uClip, length(q*${MASK_S.toFixed(2)})));   // inside the scope, only what the lens shows
        gl_PointSize = max(ps, 1.);
        gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uAcc; varying float vL; varying float vK;
      void main(){ float d = length(gl_PointCoord - .5); if (d > .5 || vK < .01) discard;
        float lum = pow(vL, 1.2);
        vec3 col = mix(vec3(.05,.12,.07), mix(uAcc, vec3(1.), lum*lum), lum)*(1.3 + .12*sin(gl_FragCoord.y*1.6 + uTime*4.));
        gl_FragColor = vec4(col*vK*smoothstep(.5, .15, d)*(.22 + lum*.5), 1.); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 7; maskFig.add(pts); thinnable(pts, MG);
});
// Frame 4 rests on the opening pose; 4 → 5 plays forwards to the sealed helmet; 5 → 4 plays the same frames backwards,
// so the helmet opens and the camera pulls back out. Same particles and camera throughout: nothing is swapped or scattered.
let maskStage = -1, maskMode = 'idle', mPos = 0, mDelay = 0;
function setMask(n) {
  const prev = maskStage; maskStage = n;
  if (n === 5) {
    if (prev === 6) { mPos = MF - 1; maskMode = 'held'; }
    else if (prev === 4) { maskMode = 'fwd'; mDelay = 0; }                       // carries on from wherever a reverse had got to
    else { mPos = 0; maskMode = 'fwd'; mDelay = reduced ? 0 : 1.1; }
  } else if (n === 4) {
    if (prev === 5 && !reduced) maskMode = 'rev';
    else { mPos = 0; maskMode = 'idle'; }
  } else if (n === 6) { mPos = MF - 1; maskMode = 'held'; }                      // stays on the sealed helmet
  else maskMode = 'idle';
}
function tickMask(dt) {
  if (mDelay > 0) mDelay -= dt;
  else if (maskMode === 'fwd') { mPos = Math.min(mPos + dt * MF_RATE * (reduced ? 50 : 1), MF - 1, Math.max(mfReady - 1, 0)); if (mPos >= MF - 1) maskMode = 'held'; }   // waits for frames still loading instead of skipping
  else if (maskMode === 'rev') { mPos = Math.max(0, mPos - dt * MF_RATE); if (mPos <= 0) maskMode = 'idle'; }
  if (maskStage >= 3) mfShow(mPos);
}

// — contact frame: the city the camera flies back through, from his window to a rooftop far away —
const city = new THREE.Group(); scene.add(city);
const cityMat = new THREE.LineBasicMaterial({ color: 0xb9ff39, transparent: true, opacity: 0, depthWrite: false });
const cityMat2 = new THREE.LineBasicMaterial({ color: 0xdfe6dc, transparent: true, opacity: 0, depthWrite: false });
const cloudMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const FAR_Z = 300, AXIS_Y = 1.3, FOV_END = 13, SEQ_T = 5.2;
let seq = 0;   // 0 = frame five's close-up, 1 = the shooter's rooftop; the whole 5 ↔ 6 shot is driven by this one value, so going back is its exact reverse
const cityDet = new THREE.LineBasicMaterial({ color: 0xb9ff39, transparent: true, opacity: 0, depthWrite: false });   // fine facade and roof detail, dimmer than the outlines
const cityGlass = new THREE.MeshBasicMaterial({ color: 0xb9ff39, transparent: true, opacity: 0, depthWrite: false });
const cityFill = new THREE.MeshBasicMaterial({ color: 0x070908, side: THREE.DoubleSide, transparent: true, opacity: 0, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 8 });
const cityLights = new THREE.PointsMaterial({ color: 0xf2f0c4, size: 2.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false });
deferBuild(function buildCity() {
  const seg = (arr, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); const l = new THREE.LineSegments(g, mat); l.frustumCulled = false; city.add(l); };
  // a wall of window mullions with an opening on the line of sight
  const wall = (z, W, H, ow, oh, out) => {
    for (let x = -W / 2; x <= W / 2 + 0.01; x += 1) { const inside = Math.abs(x) < ow / 2; if (inside) out.push(x, AXIS_Y - H / 2, z, x, AXIS_Y - oh / 2, z, x, AXIS_Y + oh / 2, z, x, AXIS_Y + H / 2, z); else out.push(x, AXIS_Y - H / 2, z, x, AXIS_Y + H / 2, z); }
    for (let y = -H / 2; y <= H / 2 + 0.01; y += 1) { const inside = Math.abs(y) < oh / 2; if (inside) out.push(-W / 2, AXIS_Y + y, z, -ow / 2, AXIS_Y + y, z, ow / 2, AXIS_Y + y, z, W / 2, AXIS_Y + y, z); else out.push(-W / 2, AXIS_Y + y, z, W / 2, AXIS_Y + y, z); }
    out.push(-ow / 2, AXIS_Y - oh / 2, z, ow / 2, AXIS_Y - oh / 2, z, ow / 2, AXIS_Y - oh / 2, z, ow / 2, AXIS_Y + oh / 2, z, ow / 2, AXIS_Y + oh / 2, z, -ow / 2, AXIS_Y + oh / 2, z, -ow / 2, AXIS_Y + oh / 2, z, -ow / 2, AXIS_Y - oh / 2, z);
  };
  const walls = [], frames = [], tow = [], lights = []; let sd = 7;
  const rnd2 = () => { const x = Math.sin(sd++ * 91.7) * 43758.5453; return x - Math.floor(x); };
  const fill = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), cityFill); m.position.set(x, y, z); m.rotation.y = ry || 0; m.renderOrder = -5; city.add(m); };   // solid faces are drawn before the edge lines
  const holeWall = (z, x0, x1, y0, y1, ow, oh) => {   // a solid wall with the window opening left out
    fill(x1 - x0, y1 - (AXIS_Y + oh / 2), (x0 + x1) / 2, (y1 + AXIS_Y + oh / 2) / 2, z); fill(x1 - x0, (AXIS_Y - oh / 2) - y0, (x0 + x1) / 2, (y0 + AXIS_Y - oh / 2) / 2, z);
    fill(-ow / 2 - x0, oh, (x0 - ow / 2) / 2, AXIS_Y, z); fill(x1 - ow / 2, oh, (x1 + ow / 2) / 2, AXIS_Y, z);
  };
  const det = [], glass = [];
  const rect = (out, x, y, w, h, z) => out.push(x - w / 2, y - h / 2, z, x + w / 2, y - h / 2, z, x + w / 2, y - h / 2, z, x + w / 2, y + h / 2, z, x + w / 2, y + h / 2, z, x - w / 2, y + h / 2, z, x - w / 2, y + h / 2, z, x - w / 2, y - h / 2, z);
  const box = (out, x, y, z, w, h, d) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(x + sx * w / 2, y, z + sz * d / 2, x + sx * w / 2, y + h, z + sz * d / 2);
    for (const yy of [y, y + h]) out.push(x - w / 2, yy, z - d / 2, x + w / 2, yy, z - d / 2, x + w / 2, yy, z - d / 2, x + w / 2, yy, z + d / 2, x + w / 2, yy, z + d / 2, x - w / 2, yy, z + d / 2, x - w / 2, yy, z + d / 2, x - w / 2, yy, z - d / 2); };
  const facade = (x, z, w, d, y0, y1) => {   // window bays and floor lines on the faces that can be seen, plus rooftop clutter
    const zf = z + d / 2 + 0.04, bay = 1.8 + rnd2() * 1.4, floor = 2.6 + rnd2() * 1.2, top = y1 - 0.9, x0 = x - w / 2, x1 = x + w / 2, style = rnd2();
    for (let y = top; y > y0; y -= floor) { det.push(x0, y, zf, x1, y, zf); for (const xs of [x0 - 0.04, x1 + 0.04]) det.push(xs, y, z - d / 2, xs, y, z + d / 2); }
    if (style > 0.25) for (let gx = x0 + bay / 2; gx < x1; gx += bay) det.push(gx, y0, zf, gx, top, zf);
    if (style > 0.25) for (let gz = z - d / 2 + bay / 2; gz < z + d / 2; gz += bay) for (const xs of [x0 - 0.04, x1 + 0.04]) det.push(xs, y0, gz, xs, top, gz);
    if (style > 0.7) for (let gx = x0 + bay / 2; gx < x1; gx += bay * 3) { det.push(gx - 0.12, y0, zf, gx - 0.12, y1, zf, gx + 0.12, y0, zf, gx + 0.12, y1, zf); }   // pilasters
    // individual window panes on the nearer buildings, some of them lit
    if (z > -45) {
      const ph = floor * 0.52, pw = bay * 0.62, split = rnd2() > 0.5;
      for (let y = top; y - floor > y0; y -= floor) for (let gx = x0 + bay / 2; gx + bay / 2 <= x1 + 0.01; gx += bay) {
        const cx = style > 0.25 ? gx + bay / 2 : gx, cy = y - floor / 2; if (cx + pw / 2 > x1) continue;
        rect(det, cx, cy, pw, ph, zf); if (split) det.push(cx, cy - ph / 2, zf, cx, cy + ph / 2, zf);
        if (rnd2() > 0.9) glass.push(cx - pw / 2, cy - ph / 2, zf, cx + pw / 2, cy - ph / 2, zf, cx + pw / 2, cy + ph / 2, zf, cx - pw / 2, cy - ph / 2, zf, cx + pw / 2, cy + ph / 2, zf, cx - pw / 2, cy + ph / 2, zf);
      }
      if (rnd2() > 0.55) { const bx = x0 + bay * (1 + Math.floor(rnd2() * Math.max(1, w / bay - 3))) ; for (let y = top - floor; y - floor > y0 && y > top - floor * 14; y -= floor) box(det, bx + bay / 2, y - floor * 0.95, zf + 0.35, bay * 0.9, floor * 0.3, 0.7); }   // a column of balconies
      if (rnd2() > 0.6) { const fx = x1 - bay * 1.2; for (let y = top - floor, k = 0; y - floor > y0 && k < 12; y -= floor, k++) { det.push(fx - 0.7, y, zf + 0.25, fx + 0.7, y, zf + 0.25, fx + (k % 2 ? -0.7 : 0.7), y, zf + 0.25, fx + (k % 2 ? 0.7 : -0.7), y - floor, zf + 0.25); } }   // fire-escape zigzag
    }
    if (style > 0.5) for (let y = top; y > y0; y -= floor) det.push(x0, y - 0.35, zf, x1, y - 0.35, zf);   // spandrel bands
    // stepped crown and spire on the taller towers
    if (y1 > 14 && w > 9) { const cw = w * (0.45 + rnd2() * 0.25), cd = d * 0.6, ch = 4 + rnd2() * 9; box(tow, x, y1, z, cw, ch, cd);
      for (let y = y1 + 1.5; y < y1 + ch; y += 1.5) det.push(x - cw / 2, y, z + cd / 2, x + cw / 2, y, z + cd / 2);
      for (let gx = x - cw / 2 + 1; gx < x + cw / 2; gx += 1) det.push(gx, y1, z + cd / 2, gx, y1 + ch, z + cd / 2);
      if (rnd2() > 0.4) { const sh2 = 6 + rnd2() * 12; det.push(x, y1 + ch, z, x, y1 + ch + sh2, z, x - 0.6, y1 + ch, z, x, y1 + ch + sh2 * 0.5, z, x + 0.6, y1 + ch, z, x, y1 + ch + sh2 * 0.5, z); lights.push(x, y1 + ch + sh2, z); } }
    // rooftop: railing posts, water tank, billboard
    for (let gx = x0 + 0.6; gx < x1; gx += 1.2) det.push(gx, y1 + 0.45, z + d / 2 - 0.4, gx, y1 + 1.1, z + d / 2 - 0.4); det.push(x0 + 0.4, y1 + 1.1, z + d / 2 - 0.4, x1 - 0.4, y1 + 1.1, z + d / 2 - 0.4);
    if (rnd2() > 0.6) { const tx = x + (rnd2() - 0.5) * (w - 4), tz = z + (rnd2() - 0.5) * (d - 4), r = 0.9, h0 = y1 + 1.4, h1 = h0 + 1.8;
      for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283, b = ((k + 1) / 8) * 6.283, ca = Math.cos(a) * r, sa = Math.sin(a) * r, cb = Math.cos(b) * r, sb = Math.sin(b) * r;
        det.push(tx + ca, h0, tz + sa, tx + cb, h0, tz + sb, tx + ca, h1, tz + sa, tx + cb, h1, tz + sb, tx + ca, h0, tz + sa, tx + ca, h1, tz + sa, tx + ca, h1, tz + sa, tx, h1 + 0.8, tz); if (k % 2 === 0) det.push(tx + ca, y1, tz + sa, tx + ca, h0, tz + sa); } }
    if (rnd2() > 0.72 && w > 8) { const bw2 = 4 + rnd2() * 4, bh = 2 + rnd2() * 1.5, bx = x + (rnd2() - 0.5) * (w - bw2 - 1), bz = z + d / 2 - 0.8, by = y1 + 1.6;
      rect(det, bx, by + bh / 2, bw2, bh, bz); rect(det, bx, by + bh / 2, bw2 - 0.3, bh - 0.3, bz); for (const sx of [-1, 0, 1]) det.push(bx + sx * bw2 * 0.4, y1, bz, bx + sx * bw2 * 0.4, by, bz, bx + sx * bw2 * 0.4, by, bz, bx + sx * bw2 * 0.4 + 0.8, y1, bz - 1.4);
      glass.push(bx - bw2 / 2, by, bz, bx + bw2 / 2, by, bz, bx + bw2 / 2, by + bh, bz, bx - bw2 / 2, by, bz, bx + bw2 / 2, by + bh, bz, bx - bw2 / 2, by + bh, bz); }
    // roof: parapet, panel seams, plant boxes, antenna
    box(det, x, y1, z, w - 0.8, 0.45, d - 0.8);
    for (let gx = x0 + 3; gx < x1 - 1; gx += 3) det.push(gx, y1 + 0.03, z - d / 2 + 0.4, gx, y1 + 0.03, z + d / 2 - 0.4);
    for (let gz = z - d / 2 + 3; gz < z + d / 2 - 1; gz += 3) det.push(x0 + 0.4, y1 + 0.03, gz, x1 - 0.4, y1 + 0.03, gz);
    const nb = 1 + Math.floor(rnd2() * 3); for (let k = 0; k < nb; k++) { const bw = 1.2 + rnd2() * 2.4, bd = 1.2 + rnd2() * 2; box(det, x + (rnd2() - 0.5) * (w - bw - 2), y1, z + (rnd2() - 0.5) * (d - bd - 2), bw, 0.8 + rnd2() * 1.6, bd); }
    if (rnd2() > 0.55) { const ax = x + (rnd2() - 0.5) * w * 0.6, az = z + (rnd2() - 0.5) * d * 0.6, ah = 3 + rnd2() * 7; det.push(ax, y1, az, ax, y1 + ah, az, ax - 0.5, y1 + ah * 0.7, az, ax + 0.5, y1 + ah * 0.7, az); lights.push(ax, y1 + ah, az); }
  };
  const tower = (x, z, w, d, y0, y1, lit, step = 9, solid = true) => {
    if (solid) facade(x, z, w, d, Math.max(y0, y1 - 75), y1);
    if (solid) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, y1 - y0, d), cityFill); m.position.set(x, (y0 + y1) / 2, z); m.renderOrder = -5; city.add(m); }
    for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tow.push(x + cx * w / 2, y0, z + cz * d / 2, x + cx * w / 2, y1, z + cz * d / 2);
    for (let y = y1; y > y0; y -= step) tow.push(x - w / 2, y, z - d / 2, x + w / 2, y, z - d / 2, x + w / 2, y, z - d / 2, x + w / 2, y, z + d / 2, x + w / 2, y, z + d / 2, x - w / 2, y, z + d / 2, x - w / 2, y, z + d / 2, x - w / 2, y, z - d / 2);
    for (let k = 0; k < lit; k++) lights.push(x + (rnd2() - 0.5) * w * 0.9, y0 + rnd2() * (y1 - y0), z + d / 2 + 0.05);
  };
  // his building: a slim tower whose front face (z = WALL_Z) has a grid of windows; the target window is cut to fit him
  const BW = 9.6, BT = AXIS_Y + 4.6, BB = -60, BD = 12, WIN = 1.6, WALL_Z = 5;
  tower(0, WALL_Z - BD / 2, BW, BD, BB, BT, 0, 200, false);
  holeWall(WALL_Z, -BW / 2, BW / 2, BB, BT, WIN, WIN);
  fill(BW, BT - BB, 0, (BT + BB) / 2, WALL_Z - BD); fill(BD, BT - BB, -BW / 2, (BT + BB) / 2, WALL_Z - BD / 2, Math.PI / 2); fill(BD, BT - BB, BW / 2, (BT + BB) / 2, WALL_Z - BD / 2, Math.PI / 2);
  rect(walls, 0, AXIS_Y, WIN, WIN, WALL_Z); rect(walls, 0, AXIS_Y, WIN + 0.16, WIN + 0.16, WALL_Z);          // the target window's frame
  { const zf = WALL_Z + 0.03;   // his tower's facade: floor bands, pilasters, sills, cornice and a roof plant room
    for (let row = 1; row > -22; row--) { const y = AXIS_Y + row * 2.8 - 1.4; det.push(-BW / 2, y, zf, BW / 2, y, zf, -BW / 2, y + 0.18, zf, BW / 2, y + 0.18, zf);
      for (const xs of [-BW / 2 - 0.04, BW / 2 + 0.04]) det.push(xs, y, WALL_Z - BD, xs, y, WALL_Z); }
    for (const x of [-4.5, -1.5, 1.5, 4.5]) det.push(x - 0.1, BB, zf, x - 0.1, BT - 0.5, zf, x + 0.1, BB, zf, x + 0.1, BT - 0.5, zf);
    for (let gz = WALL_Z - BD + 1.5; gz < WALL_Z; gz += 1.5) for (const xs of [-BW / 2 - 0.04, BW / 2 + 0.04]) det.push(xs, BB, gz, xs, BT - 0.5, gz);
    det.push(-BW / 2, BT - 0.5, zf, BW / 2, BT - 0.5, zf); box(det, 0, BT, WALL_Z - BD / 2, BW + 0.5, 0.35, BD + 0.5); box(det, 1.5, BT + 0.35, WALL_Z - BD / 2, 3.4, 1.6, 4); det.push(-3, BT + 0.35, WALL_Z - 3, -3, BT + 6, WALL_Z - 3); lights.push(-3, BT + 6, WALL_Z - 3); }
  for (let row = 1; row > -22; row--) for (const col of [-1, 0, 1]) {                                          // neighbouring windows
    if (!row && !col) continue; const x = col * 3, y = AXIS_Y + row * 2.8, z = WALL_Z + 0.02;
    rect(frames, x, y, WIN, WIN, z); frames.push(x, y - WIN / 2, z, x, y + WIN / 2, z, x - WIN / 2, y, z, x + WIN / 2, y, z); det.push(x - WIN / 2 - 0.15, y - WIN / 2 - 0.12, z, x + WIN / 2 + 0.15, y - WIN / 2 - 0.12, z);
    if (rnd2() > 0.62) { const m = new THREE.Mesh(new THREE.PlaneGeometry(WIN, WIN), cityGlass); m.position.set(x, y, z); city.add(m); }   // a few are lit
  }
  for (let i = 0; i < 90; i++) {         // the skyline behind and around it
    const z = -150 + rnd2() * 150, w = 8 + rnd2() * 16, d = 8 + rnd2() * 14; let x = (rnd2() - 0.5) * 300;
    if (z > -30 && Math.abs(x) < 9 + w / 2) x = Math.sign(x || 1) * (9 + w / 2 + rnd2() * 40);   // keep the line of sight and his tower clear
    tower(x, z, w, d, -60, -18 + rnd2() * 70, 34);
  }
  // the blocks in between: six rows of buildings the camera flies back over, so the shooter ends up far across the city
  for (let r = 0; r < 6; r++) {
    const z = 38 + r * 41 + rnd2() * 10;
    tower((rnd2() - 0.5) * 6, z, 18 + rnd2() * 10, 13 + rnd2() * 8, -60, -4 - rnd2() * 6, 22);                       // under the line of sight: we look across its roof
    for (const sd of [-1, 1]) { const w = 10 + rnd2() * 10; tower(sd * (17 + w / 2 + rnd2() * 9), z + (rnd2() - 0.5) * 14, w, 10 + rnd2() * 10, -60, 3 + rnd2() * 30, 30); }
    for (const sd of [-1, 1]) { const w = 12 + rnd2() * 14; tower(sd * (42 + w / 2 + rnd2() * 30), z + (rnd2() - 0.5) * 20, w, 12 + rnd2() * 10, -60, -10 + rnd2() * 45, 30); }
  }
  seg(walls, cityMat); seg(frames, cityMat2); seg(tow, cityMat); seg(det, cityDet);
  { const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glass, 3)); const gm = new THREE.Mesh(gg, cityGlass); gm.frustumCulled = false; city.add(gm); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lights, 3));
  const lp = new THREE.Points(lg, cityLights); lp.frustumCulled = false; city.add(lp);
  // clouds, high and far behind the skyline
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  for (let i = 0; i < 9; i++) { const x = 30 + rnd2() * 68, y = 44 + rnd2() * 40, r = 18 + rnd2() * 22, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(210,235,215,.5)'); g.addColorStop(1, 'rgba(210,235,215,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
  cloudMat.map = new THREE.CanvasTexture(cv);
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(60 + rnd2() * 80, 22 + rnd2() * 22), cloudMat); m.position.set((rnd2() - 0.5) * 360, 45 + rnd2() * 50, -160 + rnd2() * 60); m.renderOrder = 1; city.add(m); }
});

// — the sniper's scope: a real object just in front of him, so it locks on at once and then shrinks away with him —
const SCOPE_RED = 0xff4658;
const scope3d = new THREE.Group(); scope3d.position.set(0, AXIS_Y, 1.35); scene.add(scope3d);
const scopeLine = new THREE.LineBasicMaterial({ color: SCOPE_RED, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
const scopeBezel = new THREE.MeshBasicMaterial({ color: 0x0c0e0d, transparent: true, opacity: 0, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
const scopeGlow = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
const scopeHud = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
(function buildScope() {
  const R = 0.98, pts = [];
  pts.push(-R, 0, 0, -0.12, 0, 0, 0.12, 0, 0, R, 0, 0, 0, -R, 0, 0, -0.12, 0, 0, 0.12, 0, 0, R, 0);
  for (let i = 0; i < 120; i++) { const a = (i / 120) * 6.2832, b = ((i + 1) / 120) * 6.2832; pts.push(Math.cos(a) * R, Math.sin(a) * R, 0, Math.cos(b) * R, Math.sin(b) * R, 0); if (i % 2 === 0) { const r0 = i % 10 ? R * 0.955 : R * 0.9; pts.push(Math.cos(a) * r0, Math.sin(a) * r0, 0, Math.cos(a) * R, Math.sin(a) * R, 0); } }
  for (let k = 1; k <= 6; k++) for (const sg of [-1, 1]) { const t = sg * k * 0.11, l = k % 2 ? 0.018 : 0.032; pts.push(t, -l, 0, t, l, 0, -l, t, 0, l, t, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const l = new THREE.LineSegments(g, scopeLine); l.renderOrder = 11; scope3d.add(l);
  const thick = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: SCOPE_RED, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
  const tv = []; for (const [x0, y0, x1, y1] of [[-R, -0.012, -0.55, 0.012], [0.55, -0.012, R, 0.012], [-0.012, -R, 0.012, -0.55]]) tv.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0);
  thick.geometry.setAttribute('position', new THREE.Float32BufferAttribute(tv, 3)); thick.renderOrder = 11; scope3d.add(thick); scope3d.userData.thick = thick.material;
  const bez = new THREE.Mesh(new THREE.RingGeometry(R, R * 1.2, 72), scopeBezel); bez.renderOrder = 10; scope3d.add(bez);
  for (const [x, y, w, h] of [[R * 1.22, 0, 0.1, 0.3], [0, R * 1.22, 0.3, 0.1]]) { const kn = new THREE.Mesh(new THREE.PlaneGeometry(w, h), scopeBezel); kn.position.set(x, y, 0); kn.renderOrder = 10; scope3d.add(kn); }   // adjustment turrets
  const rim = []; for (const r of [R * 1.2, R * 1.1]) for (let i = 0; i < 96; i++) { const a = (i / 96) * 6.2832, b = ((i + 1) / 96) * 6.2832; rim.push(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(b) * r, Math.sin(b) * r, 0); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rim, 3));
  const rl = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x59615a, transparent: true, opacity: 0, depthTest: false })); rl.renderOrder = 11; scope3d.add(rl); scope3d.userData.rim = rl.material;
  // read-outs
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'); c.fillStyle = '#ff4658'; c.strokeStyle = '#ff4658'; c.lineWidth = 2;
  c.font = '500 17px "JetBrains Mono", monospace'; c.fillText('DISTANCE', 96, 150); c.font = '500 12px "JetBrains Mono", monospace'; c.fillText('803 M', 96, 168); c.beginPath(); c.moveTo(96, 176); c.lineTo(150, 176); c.lineTo(176, 204); c.stroke();
  c.fillText('WIND 3.2', 356, 118); c.strokeRect(354, 142, 54, 12); c.fillRect(356, 144, 30, 8); c.fillText('LOCK', 372, 330); c.fillText('1.83%', 348, 300);
  c.beginPath(); c.moveTo(338, 318); c.lineTo(420, 318); c.lineTo(420, 306); c.stroke(); for (let k = 0; k < 6; k++) c.fillRect(104 + k * 9, 352, 5, 8 + (k % 3) * 4);
  scopeHud.map = new THREE.CanvasTexture(cv); const hud = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, 2 * R), scopeHud); hud.renderOrder = 11; scope3d.add(hud);
  // a red glint that keeps the scope readable when it is tiny and far away
  const gv = document.createElement('canvas'); gv.width = gv.height = 64; const gc = gv.getContext('2d'), gg = gc.createRadialGradient(32, 32, 0, 32, 32, 32); gg.addColorStop(0, 'rgba(255,225,225,1)'); gg.addColorStop(0.22, 'rgba(255,80,95,1)'); gg.addColorStop(0.5, 'rgba(255,60,80,.45)'); gg.addColorStop(1, 'rgba(255,60,80,0)'); gc.fillStyle = gg; gc.fillRect(0, 0, 64, 64);
  scopeGlow.map = new THREE.CanvasTexture(gv); const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7), scopeGlow); gl.renderOrder = 12; scope3d.add(gl);
})();
// — the shooter in the foreground of the last shot: a particle cut-out like the other figures, standing in the world
//   right in front of the final camera position, so it has depth against the city when the view moves —
const SN = A.sniperInfo, SNY = 720, SNX = Math.round(SNY * SN.aspect), SN_D = 3;
const snU = { uMap: { value: null }, uTime: U.time, uA: { value: 0 }, uPx: { value: 1 }, uAcc: { value: ACC } };
const sniper = new THREE.Group(), sniperPlane = new THREE.Group(); scene.add(sniper); sniper.add(sniperPlane);
deferBuild(function buildSniper() {
  const n = SNX * SNY, uv = new Float32Array(n * 2);
  for (let y = 0, i = 0; y < SNY; y++) for (let x = 0; x < SNX; x++, i++) { uv[i * 2] = (x + 0.5) / SNX; uv[i * 2 + 1] = (y + 0.5) / SNY; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const m = new THREE.ShaderMaterial({
    uniforms: snU, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: `uniform sampler2D uMap; uniform float uTime,uA,uPx; varying float vL; varying float vK;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec4 t = texture2D(uMap, uv); float r = h(uv*77.3);
        if (t.b < .5) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
        vL = t.r; float k = smoothstep(0., 1., uA); vK = k;
        vec3 p = vec3((uv.x - .5)*${SN.aspect.toFixed(4)}, uv.y - .5, 0.);      // flat unit-height plane: relief would smear fine parts like the scope, scaled by its group
        p.xy += (1. - k)*vec2(-.35, -.3);                                            // leans in from the corner
        vec4 mv = modelViewMatrix*vec4(p, 1.);
        gl_PointSize = max(uPx/-mv.z, 1.);
        gl_Position = projectionMatrix*mv; }`,
    // not additive: he is a dark shape in front of the city, with lit edges
    fragmentShader: `uniform float uTime; uniform vec3 uAcc; varying float vL; varying float vK;
      void main(){ float d = length(gl_PointCoord - .5); if (d > .5 || vK < .01) discard;
        float lum = pow(vL, 1.15);
        vec3 col = mix(vec3(.012,.018,.014), mix(uAcc*.8, vec3(1.), lum*lum), lum)*(1. + .08*sin(gl_FragCoord.y*1.6 + uTime*4.));
        gl_FragColor = vec4(col, vK); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 20; sniperPlane.add(pts); thinnable(pts, SNX);
  const img = new Image();
  img.onload = () => { const t = new THREE.Texture(img); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; snU.uMap.value = t; };
  loadLater(() => setSrc(img, 'sniper'));
});
let snK = 0;
function placeSniper(w, h, dpr) {   // bottom-left of the final view, whatever the window's shape
  const shot = SHOTS[6], sh = isNarrow() ? shot.narrow : shot.shift, fov = FOV_END;
  sniper.position.copy(shot.pos); sniper.lookAt(shot.look); sniper.rotateY(Math.PI);        // now -z points at the target, like a camera
  const hh = SN_D * Math.tan(fov * Math.PI / 360), hw = hh * w / h, frac = isNarrow() ? 0.5 : 0.8, H = 2 * hh * frac, W = H * SN.aspect;
  sniperPlane.scale.set(H, H, H);
  sniperPlane.position.set(-hw - sh[0] * 2 * hw + W / 2 - 0.02, -hh + sh[1] * 2 * hh + H / 2 - 0.02 * H, -SN_D);
  snU.uPx.value = (h * dpr) / SNY * frac * SN_D * 1.55 * thinK;
}
let fovK = 0, baseFov = 32, maskPxBase = 1;

// — identity frame: a helmet-style heads-up display wrapped around the face. Everything hangs off the face group at
//   different depths, so it swings and separates as the face turns with the mouse. —
const hud2 = new THREE.Group(); face.add(hud2);
const H2 = { ice: new THREE.LineBasicMaterial({ color: 0xa8ecff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }),
  red: new THREE.LineBasicMaterial({ color: 0xff5c6a, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }), panels: [], spin: [], draws: [] };
(function buildHud2() {
  const ICE = 'rgba(175,238,255,', RED = '#ff5c6a', MONO2 = '"JetBrains Mono", monospace', DISP2 = '"Unbounded", sans-serif';
  const anchor = (n, dz = 0.03) => { const a = A.anchors[n]; return new THREE.Vector3((a[0] - 0.5) * FS, (a[1] - 0.5) * FS, a[2] * FS * 0.5 + dz); };
  const lines = (pts, mat, parent = hud2) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const l = new THREE.LineSegments(g, mat); l.renderOrder = 9; parent.add(l); return l; };
  const arc = (out, r, a0, a1, n = 48, dash = 0) => { for (let i = 0; i < n; i++) { if (dash && Math.floor(i / dash) % 2) continue; const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; out.push(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(b) * r, Math.sin(b) * r, 0); } };
  // curved glass panels on a cylinder around the head
  const cyl = (r, t0, tl, y, h, cw, ch, base, draw, cz = -0.16) => {
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const tex = new THREE.CanvasTexture(cv); tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40, 1, true, t0, tl), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.set(0, y, cz); m.renderOrder = 9; hud2.add(m); const pn = { m, tex, base, ph: H2.panels.length * 1.9 }; H2.panels.push(pn);
    const paint = () => { const c = cv.getContext('2d'); c.clearRect(0, 0, cw, ch); draw(c, cw, ch); tex.needsUpdate = true; }; paint(); H2.draws.push(paint); return pn;
  };
  const glassBg = (c, W, H2h) => { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, ICE + '.02)'); g.addColorStop(0.5, ICE + '.1)'); g.addColorStop(1, ICE + '.02)'); c.fillStyle = g; c.fillRect(0, 0, W, H2h);
    c.fillStyle = ICE + '.05)'; for (let y = 0; y < H2h; y += 4) c.fillRect(0, y, W, 1); c.strokeStyle = ICE + '.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 2); c.lineTo(W, 2); c.moveTo(0, H2h - 2); c.lineTo(W, H2h - 2); c.stroke(); };
  // left: field record — counts that are not shown anywhere else on this frame
  cyl(0.42, -1.04, 0.62, 0.02, 0.36, 320, 446, 0.9, (c, W, H) => { glassBg(c, W, H);
    c.fillStyle = RED; c.font = `500 20px ${MONO2}`; c.fillText('FIELD RECORD', 18, 38); c.fillStyle = ICE + '.4)'; c.fillRect(18, 52, W - 36, 2);
    const rows = [[P.experience.filter((e) => e.org !== 'Across roles').length, 'INTERNSHIPS'], [P.projects.length, 'PROJECTS BUILT'], [P.certifications.length, 'CERTIFICATIONS']];
    rows.forEach(([n, label], i) => { const y = 124 + i * 118; c.fillStyle = ICE + '1)'; c.font = `700 58px ${DISP2}`; c.fillText(String(n).padStart(2, '0'), 16, y);
      for (let k = 0; k < 12; k++) { c.fillStyle = k < n ? (k === n - 1 ? RED : ICE + '.9)') : ICE + '.2)'; c.fillRect(18 + k * 24, y + 18, 18, 7); }
      c.fillStyle = ICE + '.75)'; c.font = `400 17px ${MONO2}`; c.fillText(label, 18, y + 50); }); }, -0.12);
  // right: capability stack — one row per skill group, bar length = how many tools are listed in it
  cyl(0.42, 0.42, 0.62, 0.02, 0.36, 320, 446, 0.9, (c, W, H) => { glassBg(c, W, H);
    c.fillStyle = RED; c.font = `500 20px ${MONO2}`; c.fillText('STACK', 18, 38); c.fillStyle = ICE + '.7)'; c.textAlign = 'right'; c.fillText(P.skills.reduce((n, g) => n + g[1].length, 0) + ' MOD', W - 18, 38); c.textAlign = 'left'; c.fillStyle = ICE + '.4)'; c.fillRect(18, 52, W - 36, 2);
    P.skills.slice(0, 8).forEach(([name, items], i) => { const y = 88 + i * 46; c.fillStyle = ICE + '.95)'; c.font = `500 19px ${MONO2}`; c.fillText(name.toUpperCase().slice(0, 16), 18, y); c.textAlign = 'right'; c.fillText(String(items.length).padStart(2, '0'), W - 18, y); c.textAlign = 'left';
      for (let k = 0; k < 8; k++) { c.fillStyle = k < items.length ? (k === items.length - 1 ? RED : ICE + '.9)') : ICE + '.18)'; c.fillRect(18 + k * 36, y + 9, 30, 8); } }); }, -0.12);
  // a scrolling ticker under the chin and a hex grid like a keypad
  const tick = cyl(0.44, -0.75, 1.5, -0.285, 0.036, 1024, 48, 0.9, (c, W, H) => { c.fillStyle = ICE + '.95)'; c.font = `700 26px ${DISP2}`; const t = `${P.tagline.toUpperCase()}  //  SYSTEMS ONLINE  //  `; const tw = c.measureText(t).width; c.save(); c.scale(W / 2 / tw, 1); c.fillText(t, 0, 34); c.fillText(t, tw, 34); c.restore(); }, -0.1);   // scaled so the loop joins without a seam
  tick.tex.wrapS = THREE.RepeatWrapping; tick.tex.repeat.x = 0.5; H2.ticker = tick.tex;
  { const cv = document.createElement('canvas'); cv.width = 384; cv.height = 128; const c = cv.getContext('2d'); let sd = 3; const rr = () => { const x = Math.sin(sd++ * 12.9898) * 43758.5453; return x - Math.floor(x); };
    for (let row = 0; row < 4; row++) for (let col = 0; col < 12; col++) { const x = 20 + col * 30 + (row % 2) * 15, y = 20 + row * 27, on = rr() > 0.62; c.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 13, y + Math.sin(a) * 13); } c.closePath();
      c.strokeStyle = on ? RED : ICE + '.6)'; c.lineWidth = 2; c.stroke(); if (on) { c.fillStyle = 'rgba(255,92,106,.35)'; c.fill(); c.beginPath(); c.arc(x, y, 4, 0, 6.3); c.fillStyle = RED; c.fill(); } }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.09), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.position.set(-0.15, -0.375, 0.2); m.rotation.set(-0.5, 0.25, 0.03); m.renderOrder = 9; hud2.add(m); H2.panels.push({ m, base: 0.8, ph: 5 }); }
  // eye-tracking reticle on one eye, a soft lock ring on the other
  const ret = new THREE.Group(); ret.position.copy(anchor('eyeR', 0.05)); hud2.add(ret); H2.ret = ret;
  { let a = []; arc(a, 0.05, 0, 6.2832, 48); arc(a, 0.062, 0.3, 2.2, 20); arc(a, 0.062, 3.4, 5.3, 20); lines(a, H2.ice, ret);
    a = []; arc(a, 0.074, 0, 6.2832, 72, 3); for (let k = 0; k < 4; k++) { const t = k * 1.5708 + 0.785; a.push(Math.cos(t) * 0.05, Math.sin(t) * 0.05, 0, Math.cos(t) * 0.035, Math.sin(t) * 0.035, 0); } H2.spin.push([lines(a, H2.ice, ret), 0.7]);
    a = []; arc(a, 0.088, -0.5, 0.9, 16); arc(a, 0.088, 2.6, 4.0, 16); for (let k = 0; k < 3; k++) { const t = k * 2.094; a.push(Math.cos(t) * 0.094, Math.sin(t) * 0.094, 0, Math.cos(t + 0.12) * 0.108, Math.sin(t + 0.12) * 0.108, 0, Math.cos(t + 0.12) * 0.108, Math.sin(t + 0.12) * 0.108, 0, Math.cos(t - 0.12) * 0.108, Math.sin(t - 0.12) * 0.108, 0, Math.cos(t - 0.12) * 0.108, Math.sin(t - 0.12) * 0.108, 0, Math.cos(t) * 0.094, Math.sin(t) * 0.094, 0); } H2.spin.push([lines(a, H2.red, ret), -0.45]);
    H2.gaze = lines([-0.012, 0, 0, 0.012, 0, 0, 0, -0.012, 0, 0, 0.012, 0], H2.red, ret);
    a = [0.09, 0.02, 0, 0.13, 0.07, 0, 0.13, 0.07, 0, 0.2, 0.07, 0]; lines(a, H2.ice, ret); }   // call-out leader toward the right panel
  { const lk = new THREE.Group(); lk.position.copy(anchor('eyeL', 0.05)); hud2.add(lk); const a = []; arc(a, 0.04, 0, 6.2832, 40); arc(a, 0.052, 0, 6.2832, 40, 2); H2.lock = lines(a, H2.ice, lk); }
  // tick ruler with a travelling marker, and bracket arcs hugging the head
  { const a = [0.4, -0.26, 0.02, 0.4, 0.26, 0.02]; for (let k = 0; k <= 26; k++) { const y = -0.26 + k * 0.02, l = k % 5 ? 0.012 : 0.028; a.push(0.4, y, 0.02, 0.4 + l, y, 0.02); } lines(a, H2.ice);
    H2.marker = lines([0.375, 0, 0.02, 0.4, 0, 0.02, 0.375, 0, 0.02, 0.365, 0.012, 0.02, 0.375, 0, 0.02, 0.365, -0.012, 0.02], H2.red);
    const b = []; arc(b, 0.31, 2.0, 2.9, 30); arc(b, 0.31, 0.25, 1.15, 30); arc(b, 0.325, 3.5, 4.3, 24, 2); arc(b, 0.325, 5.1, 5.9, 24, 2); const br = lines(b, H2.ice); br.position.set(0, 0.03, 0.12); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => H2.draws.forEach((f) => f()));
})();
function updateHud2(dt) {
  const a = cur.ring, t = U.time.value; hud2.visible = a > 0.01; if (!hud2.visible) return;
  const fl = 0.92 + 0.08 * Math.sin(t * 23) * Math.sin(t * 5.1); H2.ice.opacity = a * 0.85 * fl; H2.red.opacity = a * 0.95 * fl;
  H2.panels.forEach((p2, i) => { const k = clamp(a * 2.4 - 0.3 * i - 0.2, 0, 1); p2.m.material.opacity = k * p2.base * (0.88 + 0.12 * Math.sin(t * 7 + p2.ph) * Math.sin(t * 1.9 + p2.ph)); });
  H2.spin.forEach(([o, sp]) => (o.rotation.z += dt * sp));
  H2.ticker.offset.x = (t * 0.03) % 1;
  H2.gaze.position.set(mouse.sx * 0.02, -mouse.sy * 0.014, 0);                     // the reticle's cross follows where you point
  const near = 1 - clamp(Math.hypot(mouse.x - 0.07, mouse.y + 0.25) * 2.2, 0, 1);  // and tightens when the pointer is near the eye
  H2.ret.scale.setScalar(1.15 - 0.3 * near + 0.03 * Math.sin(t * 3)); H2.lock.scale.setScalar(1 + 0.12 * Math.sin(t * 2.6));
  H2.marker.position.y = Math.sin(t * 0.7) * 0.22 + mouse.sy * -0.03;
}

// ───────── hologram kit: curved live panels and line gadgets shared by the frames below ─────────
const HK = { live: [], acc: 0 };
const hkMat = (hex, o = 1) => { const m = new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }); m.userData.o = o; return m; };
const hkLines = (pts, mat, parent, dyn) => { const g = new THREE.BufferGeometry(), at = new THREE.Float32BufferAttribute(pts, 3); if (dyn) at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', at); const l = new THREE.LineSegments(g, mat); l.renderOrder = 9; l.frustumCulled = false; parent.add(l); return l; };
const hkArc = (out, r, a0, a1, n = 48, dash = 0, z = 0) => { for (let i = 0; i < n; i++) { if (dash && Math.floor(i / dash) % 2) continue; const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; out.push(Math.cos(a) * r, Math.sin(a) * r, z, Math.cos(b) * r, Math.sin(b) * r, z); } return out; };
const hkTicks = (out, r0, r1, n, every = 5, r2 = r1, z = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, rr = i % every ? r1 : r2; out.push(Math.cos(a) * r0, Math.sin(a) * r0, z, Math.cos(a) * rr, Math.sin(a) * rr, z); } return out; };
function hkSurface(parent, geo, o) {   // a canvas-textured surface; `live` ones are repainted about ten times a second while visible
  const cv = document.createElement('canvas'); cv.width = o.cw; cv.height = o.ch; const tex = new THREE.CanvasTexture(cv); tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.renderOrder = 9; parent.add(m);
  const c = cv.getContext('2d'), pn = { m, tex, base: o.base || 0.9, ph: (HK.live.length + 1) * 1.7, paint: (t) => { c.clearRect(0, 0, o.cw, o.ch); o.draw(c, o.cw, o.ch, t); tex.needsUpdate = true; } };
  pn.paint(0); if (o.live) HK.live.push(pn); else if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => pn.paint(0));
  return pn;
}
const hkPanel = (parent, o) => { const pn = hkSurface(parent, new THREE.CylinderGeometry(o.r, o.r, o.h, 32, 1, true, o.t0, o.tl), o); pn.m.position.set(o.cx || 0, o.y, o.cz || 0); return pn; };   // bent around a vertical axis
const hkGlass = (c, W, H, rgb, a = 0.1) => { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, `rgba(${rgb},.02)`); g.addColorStop(0.5, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},.02)`); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = `rgba(${rgb},.05)`; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1); c.strokeStyle = `rgba(${rgb},.75)`; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 2); c.lineTo(W * 0.7, 2); c.moveTo(W * 0.78, 2); c.lineTo(W, 2); c.moveTo(0, H - 2); c.lineTo(W * 0.25, H - 2); c.moveTo(W * 0.32, H - 2); c.lineTo(W, H - 2); c.stroke(); };
const hkShow = (M, k, t) => { const fl = 0.93 + 0.07 * Math.sin(t * 21) * Math.sin(t * 4.3); for (const key in M) { const v = M[key]; if (v && v.isLineBasicMaterial) v.opacity = k * v.userData.o * fl; }
  M.panels.forEach((p, i) => { const kk = clamp(k * 2.2 - 0.22 * i - 0.15, 0, 1); p.m.material.opacity = kk * p.base * (0.9 + 0.1 * Math.sin(t * 7 + p.ph) * Math.sin(t * 1.7 + p.ph)); }); };
const HMONO = '"JetBrains Mono", monospace', HDISP = '"Unbounded", sans-serif', ICE_RGB = '160,232,255', LIME_RGB = '185,255,57', AMB = '#ffb347', HRED = '#ff5c6a';
const nz = (i, t) => 0.5 + 0.5 * Math.sin(t * (0.9 + (i % 5) * 0.37) + i * 1.9) * Math.sin(t * 0.43 + i * 0.7);   // smooth pseudo-signal per channel

// ───────── experience frame: a radial dial behind the figure, a status wedge beside it and a globe hologram ─────────
const holo3 = new THREE.Group(); scene.add(holo3);
const M3 = { ice: hkMat(0x8fe4ff, 0.8), lime: hkMat(0xb9ff39, 0.9), amb: hkMat(0xffb347, 0.9), dim: hkMat(0x8fe4ff, 0.35), panels: [], spin: [] };
deferBuild(function buildHolo3() {
  const dial = new THREE.Group(); dial.position.set(0, 1.08, -0.5); holo3.add(dial); M3.dial = dial;
  const layer = (pts, mat, z, sp) => { const l = hkLines(pts, mat, dial); l.position.z = z; if (sp) M3.spin.push([l, sp, 'z']); return l; };
  layer(hkArc(hkArc([], 0.8, 0, 6.2832, 96), 0.785, 0, 6.2832, 96), M3.ice, 0, 0);
  layer(hkTicks([], 0.82, 0.845, 144, 6, 0.87), M3.ice, -0.08, 0.05);
  { const a = []; for (let k = 0; k < 12; k++) { const a0 = k * 0.5236 + 0.035, a1 = (k + 1) * 0.5236 - 0.035; hkArc(a, 0.68, a0, a1, 8); hkArc(a, 0.735, a0, a1, 8); for (const an of [a0, a1]) a.push(Math.cos(an) * 0.68, Math.sin(an) * 0.68, 0, Math.cos(an) * 0.735, Math.sin(an) * 0.735, 0); if (k % 3 === 0) hkArc(a, 0.708, a0, a1, 8); } layer(a, M3.ice, 0.08, -0.07); }
  layer(hkArc(hkArc([], 0.955, 0.25, 1.65, 34), 0.955, 3.4, 4.85, 34), M3.lime, 0.16, 0.11);
  layer(hkArc(hkArc([], 0.975, 1.95, 2.85, 22, 2), 0.975, 5.2, 5.9, 18, 2), M3.amb, 0.16, 0.11);
  layer(hkArc(hkTicks([], 0.56, 0.585, 60, 5, 0.6), 0.56, 0, 6.2832, 90), M3.dim, -0.16, -0.16);
  layer(hkArc(hkArc([], 0.46, 0.4, 2.4, 30, 3), 0.46, 3.6, 5.6, 30, 3), M3.lime, -0.22, 0.3);
  { const a = []; for (let k = 0; k < 4; k++) { const an = k * 1.5708 + 0.785; a.push(Math.cos(an) * 0.88, Math.sin(an) * 0.88, 0, Math.cos(an) * 1.06, Math.sin(an) * 1.06, 0, Math.cos(an + 0.05) * 1.06, Math.sin(an + 0.05) * 1.06, 0, Math.cos(an - 0.05) * 1.06, Math.sin(an - 0.05) * 1.06, 0); } layer(a, M3.ice, 0.02, 0); }
  // live radial level bars between the rings
  const bars = hkSurface(dial, new THREE.PlaneGeometry(2.3, 2.3), { cw: 512, ch: 512, base: 0.85, live: true, draw: (c, W, H, t) => { const u = W / 2.3; c.lineCap = 'butt';
    for (let i = 0; i < 96; i++) { const a = (i / 96) * 6.2832, v = nz(i, t), r0 = 0.875 * u, r1 = (0.875 + 0.02 + 0.1 * v) * u; c.strokeStyle = i % 12 === 0 ? AMB : i % 5 === 0 ? `rgba(${LIME_RGB},.95)` : `rgba(${ICE_RGB},${0.35 + 0.6 * v})`; c.lineWidth = 3;
      c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); c.lineTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1); c.stroke(); }
    const sw = (t * 0.6) % 6.2832, g = c.createConicGradient ? c.createConicGradient(sw, W / 2, H / 2) : null; if (g) { g.addColorStop(0, `rgba(${ICE_RGB},0)`); g.addColorStop(0.012, `rgba(${ICE_RGB},.24)`); g.addColorStop(0.13, `rgba(${ICE_RGB},0)`); g.addColorStop(0.985, `rgba(${ICE_RGB},0)`); g.addColorStop(1, `rgba(${ICE_RGB},0)`); c.fillStyle = g; c.beginPath(); c.arc(W / 2, H / 2, 0.67 * u, 0, 6.2832); c.arc(W / 2, H / 2, 0.47 * u, 0, 6.2832, true); c.fill('evenodd'); } } });
  bars.m.position.z = 0.04; M3.panels.push(bars);
  // status wedge on the left, bent around the figure
  M3.panels.push(hkPanel(holo3, { r: 0.98, t0: -1.2, tl: 0.6, y: 1.0, h: 0.5, cw: 300, ch: 256, live: true, draw: (c, W, H, t) => { hkGlass(c, W, H, ICE_RGB, 0.12);
    c.fillStyle = AMB; c.font = `500 15px ${HMONO}`; c.fillText('SUIT LINK', 14, 28); c.fillStyle = `rgba(${LIME_RGB},1)`; c.font = `700 24px ${HDISP}`; c.fillText('ONLINE', 14, 58);
    c.strokeStyle = `rgba(${ICE_RGB},.9)`; c.lineWidth = 2; const bx = 232, by = 30;   // a small body diagram whose segments light up in turn
    const seg = [[0, 0, 16, 16], [-10, 20, 36, 40], [-26, 22, 12, 44], [30, 22, 12, 44], [-8, 64, 14, 52], [10, 64, 14, 52]], hot = Math.floor(t * 1.5) % seg.length;
    seg.forEach(([x, y, w, h], i) => { c.strokeRect(bx + x, by + y, w, h); if (i === hot) { c.fillStyle = 'rgba(255,179,71,.75)'; c.fillRect(bx + x + 2, by + y + 2, w - 4, h - 4); } });
    ['PWR', 'SYNC', 'LINK', 'THRM', 'GYRO'].forEach((n, i) => { const y = 88 + i * 31, v = 0.55 + 0.45 * nz(i + 20, t); c.fillStyle = `rgba(${ICE_RGB},.9)`; c.font = `500 13px ${HMONO}`; c.fillText(n, 14, y); c.fillText(String(Math.round(v * 100)).padStart(3, '0'), 168, y);
      for (let k = 0; k < 14; k++) { c.fillStyle = k / 14 < v ? (k > 11 ? AMB : `rgba(${ICE_RGB},.9)`) : `rgba(${ICE_RGB},.18)`; c.fillRect(56 + k * 8, y - 9, 5, 10); } }); } }));
  // globe hologram on the right, projected up from a ring on the floor
  const gl = new THREE.Group(); gl.position.set(0.78, 0.98, 0.4); holo3.add(gl);
  const R = 0.17, sph = new THREE.Group(); gl.add(sph); M3.sph = sph;
  { const a = []; for (let i = 1; i < 6; i++) { const la = -1.5708 + i * 0.5236, rr = Math.cos(la) * R, y = Math.sin(la) * R; for (let k = 0; k < 40; k++) { const p = (k / 40) * 6.2832, q = ((k + 1) / 40) * 6.2832; a.push(Math.cos(p) * rr, y, Math.sin(p) * rr, Math.cos(q) * rr, y, Math.sin(q) * rr); } }
    for (let i = 0; i < 10; i++) { const lo = (i / 10) * 3.1416; for (let k = 0; k < 40; k++) { const p = (k / 40) * 6.2832, q = ((k + 1) / 40) * 6.2832; a.push(Math.cos(p) * R * Math.cos(lo), Math.sin(p) * R, Math.cos(p) * R * Math.sin(lo), Math.cos(q) * R * Math.cos(lo), Math.sin(q) * R, Math.cos(q) * R * Math.sin(lo)); } }
    hkLines(a, M3.dim, sph);
    const pin = (lat, lon, mat, len) => { const la = lat * 0.01745, lo = lon * 0.01745, x = Math.cos(la) * Math.sin(lo), y = Math.sin(la), z = Math.cos(la) * Math.cos(lo), b = []; b.push(x * R, y * R, z * R, x * (R + len), y * (R + len), z * (R + len)); for (let k = 0; k < 8; k++) { const p = (k / 8) * 6.2832, q = ((k + 1) / 8) * 6.2832, e = 0.012; b.push(x * (R + len) + Math.cos(p) * e, y * (R + len) + Math.sin(p) * e, z * (R + len), x * (R + len) + Math.cos(q) * e, y * (R + len) + Math.sin(q) * e, z * (R + len)); } hkLines(b, mat, sph); };
    pin(50.36, 7.59, M3.amb, 0.06); pin(28.6, 77.2, M3.lime, 0.04);   // Koblenz and Delhi, the two places on the CV
    const nodes = []; let sd = 5; const rr = () => { const x = Math.sin(sd++ * 78.233) * 43758.5453; return x - Math.floor(x); }; for (let i = 0; i < 26; i++) { const la = (rr() - 0.5) * 2.6, lo = rr() * 6.2832, x = Math.cos(la) * Math.sin(lo) * R, y = Math.sin(la) * R, z = Math.cos(la) * Math.cos(lo) * R, e = 0.006; nodes.push(x - e, y, z, x + e, y, z, x, y - e, z, x, y + e, z); } hkLines(nodes, M3.lime, sph); }
  for (const [r, tx, tz, sp, mat] of [[0.235, 1.2, 0.3, 0.9, M3.ice], [0.285, 1.35, -0.5, -0.6, M3.lime], [0.2, 0.5, 0.9, 1.3, M3.amb]]) { const hold = new THREE.Group(); hold.rotation.set(tx, 0, tz); gl.add(hold); const a = hkArc([], r, 0, 6.2832, 64, r > 0.25 ? 4 : 0); a.push(r - 0.012, 0, 0, r + 0.012, 0, 0, r, -0.012, 0, r, 0.012, 0); M3.spin.push([hkLines(a, mat, hold), sp, 'z']); }
  { const core = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(0.05, 0)), M3.amb); core.renderOrder = 9; gl.add(core); M3.spin.push([core, 1.6, 'y'], [core, 0.9, 'x']); }
  { const a = [], yb = -0.955; for (const r of [0.13, 0.17, 0.22]) for (let k = 0; k < 48; k++) { if (r > 0.2 && k % 4 > 1) continue; const p = (k / 48) * 6.2832, q = ((k + 1) / 48) * 6.2832; a.push(Math.cos(p) * r, yb, Math.sin(p) * r, Math.cos(q) * r, yb, Math.sin(q) * r); }
    for (let k = 0; k < 8; k++) { const p = (k / 8) * 6.2832; a.push(Math.cos(p) * 0.13, yb, Math.sin(p) * 0.13, Math.cos(p) * 0.09, -R - 0.03, Math.sin(p) * 0.09); } hkLines(a, M3.dim, gl); }
  M3.panels.push(hkPanel(holo3, { r: 0.98, t0: 0.62, tl: 0.46, y: 0.63, h: 0.15, cw: 300, ch: 96, live: true, draw: (c, W, H, t) => { hkGlass(c, W, H, ICE_RGB, 0.12); c.fillStyle = AMB; c.font = `500 14px ${HMONO}`; c.fillText('BASE // KOBLENZ', 12, 28); c.fillStyle = `rgba(${ICE_RGB},.95)`; c.font = `500 15px ${HMONO}`; c.fillText('50.36 N  07.59 E', 12, 52);
    const d = new Date(); c.fillStyle = `rgba(${LIME_RGB},1)`; c.fillText('UTC ' + d.toISOString().slice(11, 19), 12, 78); for (let k = 0; k < 10; k++) { c.fillStyle = `rgba(${ICE_RGB},${0.2 + 0.7 * nz(k + 40, t)})`; c.fillRect(190 + k * 10, 62, 6, 18); } } }));
});

// ───────── skills frame: tracking labels scattered over the figure, joined by a live network ─────────
const lab4 = new THREE.Group(); maskFig.add(lab4);
const M4 = { lime: hkMat(0xb9ff39, 0.9), red: hkMat(0xff5c6a, 0.75), ice: hkMat(0x8fe4ff, 0.7), panels: [], nodes: [], labels: [] };
deferBuild(function buildLab4() {
  const P4 = (px, py) => [(px / 512 - 0.5) * MASK_S, ((1 - py / 596) * 1.1641 - 0.6641) * MASK_S];
  const pts = { head: P4(246, 92), chest: P4(253, 182), muzzle: P4(152, 236), shL: P4(202, 150), shR: P4(306, 150), hand: P4(358, 292), hip: P4(255, 280), knL: P4(200, 372), knR: P4(315, 372), ftL: P4(140, 548), ftR: P4(352, 548) };
  const names = Object.keys(pts);
  names.forEach((n, i) => { const g = new THREE.Group(); g.position.set(pts[n][0], pts[n][1], 0.06); lab4.add(g); const big = n === 'head' || n === 'muzzle' || n === 'chest', r = big ? 0.03 : 0.018, a = hkArc([], r, 0, 6.2832, 20); a.push(-r * 1.5, 0, 0, -r * 0.5, 0, 0, r * 0.5, 0, 0, r * 1.5, 0, 0, 0, -r * 1.5, 0, 0, -r * 0.5, 0, 0, r * 0.5, 0, 0, r * 1.5, 0);
    hkLines(a, n === 'muzzle' ? M4.red : M4.lime, g); if (big) M4.nodes.spin = (M4.nodes.spin || []).concat([hkLines(hkArc([], r * 1.6, 0, 6.2832, 24, 3), M4.ice, g)]);
    M4.nodes.push({ g, bx: pts[n][0], by: pts[n][1], i }); });
  // corner brackets around the head and the weapon
  const bracket = (g, w, h, mat) => { const a = [], l = Math.min(w, h) * 0.28; for (const sx of [-1, 1]) for (const sy of [-1, 1]) a.push(sx * w / 2, sy * h / 2, 0, sx * (w / 2 - l), sy * h / 2, 0, sx * w / 2, sy * h / 2, 0, sx * w / 2, sy * (h / 2 - l), 0); hkLines(a, mat, g); };
  bracket(M4.nodes[0].g, 0.17, 0.2, M4.ice); bracket(M4.nodes[2].g, 0.26, 0.22, M4.red);
  // the network between tracked points: rebuilt every frame from the jittering node positions
  M4.edges = [[0, 1], [1, 3], [1, 4], [3, 2], [4, 5], [1, 6], [6, 7], [6, 8], [7, 9], [8, 10], [5, 6]]; M4.cross = [[2, 1], [2, 7], [0, 4], [5, 8], [3, 6], [9, 10]];
  M4.net = hkLines(new Array(M4.edges.length * 6).fill(0), M4.lime, lab4, true); M4.net2 = hkLines(new Array(M4.cross.length * 6).fill(0), M4.red, lab4, true);
  // scattered read-outs on a curved shell around the figure, each tied to its point
  const defs = [[0, -0.36, 0.6, 'HEAD TRK', 'LK'], [3, -0.5, 0.41, 'SHOULDER', 'N'], [2, -0.37, 0.22, 'MUZZLE', 'DEG'], [1, -0.5, 0.02, 'CORE', 'PCT'], [7, -0.38, -0.2, 'STANCE L', 'KG'], [9, -0.5, -0.48, 'GRIP L', 'N'], [5, 0.27, 0.16, 'HAND R', 'N'], [10, 0.28, -0.56, 'GRIP R', 'N']];
  const RC = 1.6, CZ = -1.36;
  defs.forEach(([ni, th, y, name, unit], i) => { const pn = hkPanel(lab4, { r: RC, cz: CZ, t0: th - 0.1, tl: 0.2, y, h: 0.086, cw: 224, ch: 60, live: true, base: 0.95, draw: (c, W, H, t) => { const rgb = ni === 2 ? '255,110,120' : LIME_RGB;
      c.fillStyle = `rgba(${rgb},.1)`; c.fillRect(0, 0, W, H); c.strokeStyle = `rgba(${rgb},.9)`; c.lineWidth = 2; c.beginPath(); c.moveTo(1, 14); c.lineTo(1, 1); c.lineTo(22, 1); c.moveTo(W - 1, H - 14); c.lineTo(W - 1, H - 1); c.lineTo(W - 22, H - 1); c.stroke();
      c.fillStyle = `rgba(${rgb},.85)`; c.font = `500 13px ${HMONO}`; c.fillText(name, 10, 20); c.fillStyle = '#fff'; c.font = `500 21px ${HMONO}`; c.fillText((40 + 200 * nz(i * 3 + 7, t * 2.2)).toFixed(2), 10, 48); c.fillStyle = `rgba(${rgb},.85)`; c.font = `500 12px ${HMONO}`; c.fillText(unit, 104, 48);
      for (let k = 0; k < 9; k++) { c.fillStyle = `rgba(${rgb},${0.2 + 0.75 * nz(i * 11 + k, t * 3)})`; c.fillRect(140 + k * 9, 30, 6, 20); } } });
    M4.panels.push(pn); const side = th < 0 ? 1 : -1, te = th + side * 0.1; M4.labels.push({ ni, x: Math.sin(te) * RC, y, z: CZ + Math.cos(te) * RC }); });
  M4.lead = hkLines(new Array(defs.length * 12).fill(0), M4.ice, lab4, true);
  M4.scan = hkLines([-0.36, 0, 0.05, -0.3, 0, 0.05, 0.28, 0, 0.05, 0.34, 0, 0.05, -0.36, 0, 0.05, -0.36, 0.02, 0.05, 0.34, 0, 0.05, 0.34, 0.02, 0.05], M4.ice, lab4);
});

// ───────── credentials frame: once the helmet has sealed, a detailed read-out builds up around it ─────────
const det5 = new THREE.Group(); maskFig.add(det5);
const M5 = { lime: hkMat(0xb9ff39, 0.85), dim: hkMat(0xb9ff39, 0.35), white: hkMat(0xe9ffe0, 0.8), amb: hkMat(0xffb347, 0.9), panels: [], spin: [] };
deferBuild(function buildDet5() {
  const halo = new THREE.Group(); halo.position.set(0, 0.06, -0.14); det5.add(halo);
  const layer = (pts, mat, z, sp) => { const l = hkLines(pts, mat, halo); l.position.z = z; if (sp) M5.spin.push([l, sp, 'z']); return l; };
  { const a = []; for (let k = 0; k < 16; k++) { const a0 = k * 0.3927 + 0.03, a1 = (k + 1) * 0.3927 - 0.03; hkArc(a, 0.62, a0, a1, 6); hkArc(a, 0.685, a0, a1, 6); for (const an of [a0, a1]) a.push(Math.cos(an) * 0.62, Math.sin(an) * 0.62, 0, Math.cos(an) * 0.685, Math.sin(an) * 0.685, 0); if (k % 2) hkArc(a, 0.652, a0 + 0.04, a1 - 0.04, 5); } layer(a, M5.lime, 0, 0.04); }
  layer(hkArc(hkTicks([], 0.7, 0.72, 180, 5, 0.745), 0.7, 0, 6.2832, 120), M5.dim, -0.07, -0.05);
  layer(hkArc(hkArc(hkArc([], 0.79, 0.2, 1.3, 26), 0.79, 2.3, 3.4, 26), 0.79, 4.4, 5.5, 26), M5.white, 0.07, 0.13);
  layer(hkArc(hkArc([], 0.81, 1.5, 2.1, 14, 2), 0.81, 3.6, 4.2, 14, 2), M5.amb, 0.07, 0.13);
  layer(hkArc([], 0.585, 0, 6.2832, 120, 2), M5.dim, -0.13, 0.22);
  layer(hkArc(hkArc([], 0.87, 0, 6.2832, 140, 5), 0.885, 0.6, 2.5, 40), M5.dim, 0.12, -0.03);
  const LM = `rgba(${LIME_RGB},`;
  const head = (c, W, title, tag) => { c.fillStyle = AMB; c.font = `500 15px ${HMONO}`; c.fillText(title, 16, 28); c.fillStyle = LM + '.7)'; c.textAlign = 'right'; c.fillText(tag, W - 16, 28); c.textAlign = 'left'; c.fillStyle = LM + '.4)'; c.fillRect(16, 38, W - 32, 2); };
  const RP = 1.12, CZP = -0.64, mk = (t0, y, draw) => { const pn = hkPanel(det5, { r: RP, cz: CZP, t0, tl: 0.66, y, h: 0.45, cw: 416, ch: 256, live: true, draw }); M5.panels.push(pn); return pn; };
  // left top: seal check with a helmet diagram
  mk(-1.1, 0.31, (c, W, H, t) => { hkGlass(c, W, H, LIME_RGB, 0.1); head(c, W, 'SEAL INTEGRITY', 'MK-1');
    c.save(); c.translate(92, 150); c.strokeStyle = LM + '.95)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-58, 10); c.quadraticCurveTo(-62, -70, 0, -78); c.quadraticCurveTo(62, -70, 58, 10); c.lineTo(46, 60); c.lineTo(20, 82); c.lineTo(-20, 82); c.lineTo(-46, 60); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(-48, -22); c.lineTo(48, -22); c.lineTo(40, 4); c.lineTo(10, 30); c.lineTo(-10, 30); c.lineTo(-40, 4); c.closePath(); c.fillStyle = `rgba(233,255,224,${0.35 + 0.25 * Math.sin(t * 3)})`; c.fill(); c.stroke();
    c.strokeRect(-22, 46, 44, 16); c.beginPath(); c.moveTo(-8, 46); c.lineTo(-8, 62); c.moveTo(8, 46); c.lineTo(8, 62); c.moveTo(-60, -6); c.lineTo(-72, -6); c.lineTo(-72, 26); c.lineTo(-56, 26); c.moveTo(60, -6); c.lineTo(72, -6); c.lineTo(72, 26); c.lineTo(56, 26); c.stroke();
    const hot = Math.floor(t * 1.2) % 5, dots = [[0, -60], [0, 2], [0, 54], [-66, 10], [66, 10]]; dots.forEach(([x, y], i) => { c.beginPath(); c.arc(x, y, i === hot ? 6 : 3, 0, 6.3); c.fillStyle = i === hot ? AMB : LM + '.9)'; c.fill(); }); c.restore();
    ['CROWN', 'VISOR', 'JAW', 'COMMS L', 'COMMS R'].forEach((n, i) => { const y = 70 + i * 36, act = i === Math.floor(t * 1.2) % 5; c.fillStyle = act ? AMB : LM + '.95)'; c.font = `500 14px ${HMONO}`; c.fillText(n, 196, y); c.textAlign = 'right'; c.fillStyle = '#eaffe0'; c.fillText('SEALED', W - 16, y); c.textAlign = 'left';
      for (let k = 0; k < 20; k++) { c.fillStyle = LM + (k / 20 < 0.9 + 0.1 * nz(i + 60, t) ? '.9)' : '.2)'); c.fillRect(196 + k * 10.2, y + 7, 7, 6); } }); });
  // left bottom: life-support traces
  mk(-1.1, -0.2, (c, W, H, t) => { hkGlass(c, W, H, LIME_RGB, 0.1); head(c, W, 'LIFE SUPPORT', 'LIVE');
    c.strokeStyle = LM + '.16)'; c.lineWidth = 1; for (let x = 16; x < W - 16; x += 24) { c.beginPath(); c.moveTo(x, 52); c.lineTo(x, 200); c.stroke(); } for (let y = 52; y <= 200; y += 37) { c.beginPath(); c.moveTo(16, y); c.lineTo(W - 16, y); c.stroke(); }
    const tr = (y0, amp, f, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let x = 16; x <= W - 16; x += 3) { const u = x * 0.035 + t * f, v = Math.sin(u) * 0.6 + Math.sin(u * 2.7 + 1) * 0.25 + Math.sin(u * 6.1) * 0.15, y = y0 + v * amp; x === 16 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); };
    tr(92, 26, 2.2, LM + '1)', 2.5); tr(150, 18, 1.3, '#eaffe0', 1.5); tr(178, 10, 3.4, AMB, 1.5);
    const sx = 16 + ((t * 70) % (W - 32)); c.fillStyle = LM + '.25)'; c.fillRect(sx, 52, 3, 148);
    [['O2', 96 + 3 * nz(1, t)], ['PRESS', 99 + nz(2, t)], ['TEMP', 21 + 2 * nz(3, t)]].forEach(([n, v], i) => { c.fillStyle = LM + '.8)'; c.font = `500 13px ${HMONO}`; c.fillText(n, 16 + i * 134, 228); c.fillStyle = '#eaffe0'; c.font = `500 18px ${HMONO}`; c.fillText(v.toFixed(1), 16 + i * 134 + 48, 230); }); });
  // right top: three gauges and channel bars
  mk(0.46, 0.31, (c, W, H, t) => { hkGlass(c, W, H, LIME_RGB, 0.1); head(c, W, 'SYSTEMS', '03 / 03');
    ['PWR', 'HUD', 'LINK'].forEach((n, i) => { const cx = 76 + i * 132, cy = 110, v = 0.6 + 0.4 * nz(i + 70, t); c.lineWidth = 9; c.strokeStyle = LM + '.18)'; c.beginPath(); c.arc(cx, cy, 44, 2.3, 7.1); c.stroke(); c.strokeStyle = i === 1 ? '#eaffe0' : LM + '1)'; c.beginPath(); c.arc(cx, cy, 44, 2.3, 2.3 + 4.8 * v); c.stroke();
      c.lineWidth = 2; c.strokeStyle = LM + '.6)'; c.beginPath(); c.arc(cx, cy, 54, 0, 6.3); c.stroke(); for (let k = 0; k < 24; k++) { const a = k * 0.2618 + t * (i - 1) * 0.3; c.beginPath(); c.moveTo(cx + Math.cos(a) * 54, cy + Math.sin(a) * 54); c.lineTo(cx + Math.cos(a) * (k % 4 ? 58 : 62), cy + Math.sin(a) * (k % 4 ? 58 : 62)); c.stroke(); }
      const na = 2.3 + 4.8 * v; c.strokeStyle = AMB; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(na) * 36, cy + Math.sin(na) * 36); c.stroke();
      c.fillStyle = '#eaffe0'; c.font = `700 20px ${HDISP}`; c.textAlign = 'center'; c.fillText(String(Math.round(v * 100)), cx, cy + 30); c.fillStyle = LM + '.85)'; c.font = `500 13px ${HMONO}`; c.fillText(n, cx, cy + 74); c.textAlign = 'left'; });
    for (let k = 0; k < 38; k++) { const v = nz(k + 80, t * 1.6); c.fillStyle = k % 9 === 0 ? AMB : LM + (0.3 + 0.65 * v) + ')'; c.fillRect(16 + k * 10.1, 244 - v * 34, 7, v * 34); } });
  // right bottom: spectrum and a scrolling log
  mk(0.46, -0.2, (c, W, H, t) => { hkGlass(c, W, H, LIME_RGB, 0.1); head(c, W, 'SIGNAL', 'CH 07');
    for (let k = 0; k < 30; k++) { const v = 0.15 + 0.85 * nz(k + 120, t * 2.4) * (0.4 + 0.6 * Math.sin(k * 0.21 + 0.4)); c.fillStyle = LM + '.2)'; c.fillRect(16 + k * 12.9, 52, 9, 80); c.fillStyle = k % 7 === 3 ? '#eaffe0' : LM + '.95)'; c.fillRect(16 + k * 12.9, 132 - v * 80, 9, v * 80); c.fillStyle = AMB; c.fillRect(16 + k * 12.9, 128 - v * 80 - 6, 9, 2); }
    c.save(); c.beginPath(); c.rect(16, 144, W - 32, 100); c.clip(); c.font = `400 13px ${HMONO}`; const off = (t * 18) % 20, base = Math.floor(t * 18 / 20);
    for (let r = 0; r < 7; r++) { const id = base + r, hx = (n) => ((Math.sin(id * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1; c.fillStyle = id % 5 === 0 ? AMB : LM + '.8)'; let s = (id % 4096).toString(16).toUpperCase().padStart(4, '0') + '  ';
      for (let k = 0; k < 9; k++) s += Math.floor(hx(k) * 255).toString(16).toUpperCase().padStart(2, '0') + ' '; c.fillText(s + (id % 5 === 0 ? ' SYNC' : ' OK'), 16, 162 + r * 20 - off); } c.restore(); });
  // call-outs from the helmet to the panels, with travelling pulses
  M5.calls = [[0.2, 0.13, 0.05, 0.47, 0.34, 0.2], [-0.37, 0.07, 0.0, -0.47, 0.3, 0.2], [0.12, -0.27, 0.06, 0.47, -0.2, 0.2], [-0.2, -0.3, 0.04, -0.47, -0.22, 0.2]];
  { const a = []; for (const [x0, y0, z0, x1, y1, z1] of M5.calls) { const mx = x0 + (x1 - x0) * 0.45; a.push(x0, y0, z0, mx, y1, z1, mx, y1, z1, x1, y1, z1); for (let k = 0; k < 10; k++) { const p = (k / 10) * 6.2832, q = ((k + 1) / 10) * 6.2832; a.push(x0 + Math.cos(p) * 0.014, y0 + Math.sin(p) * 0.014, z0, x0 + Math.cos(q) * 0.014, y0 + Math.sin(q) * 0.014, z0); } } hkLines(a, M5.white, det5); }
  M5.pulse = hkLines(new Array(M5.calls.length * 6).fill(0), M5.amb, det5, true);
});

let k3 = 0, k4 = 0, k5 = 0;
function updateHolos(dt) {
  const t = U.time.value, ap = (k, to, r) => k + (to - k) * (1 - Math.exp(-dt * r));
  k3 = cur.hero; k4 = ap(k4, stage === 4 && maskMode !== 'rev' && cur.mask > 0.9 ? 1 : 0, stage === 4 ? 2.2 : 10); k5 = ap(k5, stage === 5 && maskMode === 'held' && seq === 0 ? 1 : 0, stage === 5 ? 1.6 : 10);
  HK.acc += dt; if (HK.acc > 0.09) { HK.acc = 0; for (const p of HK.live) if (p.m.material.opacity > 0.02) p.paint(t); }
  // experience
  holo3.visible = k3 > 0.01;
  if (holo3.visible) { hkShow(M3, k3, t); M3.spin.forEach(([o, sp, ax]) => (o.rotation[ax] += dt * sp)); M3.sph.rotation.y += dt * 0.35;
    holo3.rotation.y = mouse.sx * 0.22; holo3.rotation.x = mouse.sy * 0.06; M3.dial.rotation.y = mouse.sx * 0.25; M3.dial.rotation.x = -mouse.sy * 0.2; }
  // skills
  lab4.visible = k4 > 0.01;
  if (lab4.visible) { hkShow(M4, k4, t);
    M4.nodes.forEach((n) => { n.g.position.x = n.bx + Math.sin(t * 2.3 + n.i * 1.7) * 0.006 + Math.sin(t * 7.1 + n.i) * 0.002; n.g.position.y = n.by + Math.cos(t * 1.9 + n.i * 2.3) * 0.006; n.g.position.z = 0.06 + 0.03 * Math.sin(t * 1.3 + n.i); });
    (M4.nodes.spin || []).forEach((l, i) => (l.rotation.z += dt * (i % 2 ? -1.2 : 0.9)));
    const fillNet = (line, list) => { const a = line.geometry.attributes.position.array; list.forEach(([i, j], k) => { const p = M4.nodes[i].g.position, q = M4.nodes[j].g.position; a.set([p.x, p.y, p.z, q.x, q.y, q.z], k * 6); }); line.geometry.attributes.position.needsUpdate = true; };
    fillNet(M4.net, M4.edges); fillNet(M4.net2, M4.cross);
    { const a = M4.lead.geometry.attributes.position.array; M4.labels.forEach((L, k) => { const p = M4.nodes[L.ni].g.position, mx = p.x + (L.x - p.x) * 0.55; a.set([p.x, p.y, p.z, mx, L.y, L.z * 0.6, mx, L.y, L.z * 0.6, L.x, L.y, L.z], k * 12); }); M4.lead.geometry.attributes.position.needsUpdate = true; }
    M4.scan.position.y = -0.78 + ((t * 0.22) % 1) * 1.45; }
  // credentials
  det5.visible = k5 > 0.01;
  if (det5.visible) { hkShow(M5, k5, t); M5.spin.forEach(([o, sp, ax]) => (o.rotation[ax] += dt * sp));
    const a = M5.pulse.geometry.attributes.position.array; M5.calls.forEach(([x0, y0, z0, x1, y1, z1], k) => { const u = (t * 0.6 + k * 0.27) % 1, mx = x0 + (x1 - x0) * 0.45, lerp3 = (v) => v < 0.5 ? [x0 + (mx - x0) * v * 2, y0 + (y1 - y0) * v * 2, z0 + (z1 - z0) * v * 2] : [mx + (x1 - mx) * (v - 0.5) * 2, y1, z1], p = lerp3(u), q = lerp3(Math.min(1, u + 0.08)); a.set([...p, ...q], k * 6); }); M5.pulse.geometry.attributes.position.needsUpdate = true; }
}

// — post pass: chromatic split, slice glitch, scanlines, vignette —
let rt = null;
const postU = { tD: { value: null }, uTime: U.time, uGlitch: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } };
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: postU, depthTest: false,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D tD; uniform float uTime,uGlitch; uniform vec2 uRes; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec2 uv = vUv; float t = floor(uTime*30.);
      float band = step(.72, h(vec2(floor(uv.y*14. + t), t)));
      uv.x += band*(h(vec2(floor(uv.y*14.), t)) - .5)*.22*uGlitch;
      float ca = .00025 + uGlitch*.02;
      vec3 c = vec3(texture2D(tD, uv + vec2(ca, 0.)).r, texture2D(tD, uv).g, texture2D(tD, uv - vec2(ca, 0.)).b);
      c += uGlitch*.25*vec3(h(vUv*uRes + t))*band;
      c *= .94 + .06*sin(vUv.y*uRes.y*1.6);
      vec2 q = vUv - .5; c *= 1. - dot(q, q)*.9;
      c += (h(vUv*uRes + uTime) - .5)*.025;
      gl_FragColor = vec4(c, 1.); }`,
})));

/* ───────────────────────── state & camera ───────────────────────── */
//              holo depth faceA diss ring fig desk pose suit floor seat hero side mask city   (one row per frame)
const TARGETS = [
  [0, 0.35, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0],
  [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 1, 0, 0, 0],
  [1, 1, 1, 1, 0, 0, 0, 1, 1, 0.5, 0, 0, 0, 1, 0],
  [1, 1, 1, 1, 0, 0, 0, 1, 1, 0.5, 0, 0, 0, 1, 0],
  [1, 1, 1, 1, 0, 0, 0, 1, 1, 0.5, 0, 0, 0, 1, 0],
];
const KEYS = ['holo', 'depth', 'faceA', 'diss', 'ring', 'fig', 'desk', 'pose', 'suit', 'floor', 'seat', 'hero', 'side', 'mask', 'city'];
const RATE = { holo: 3, depth: 2.2, faceA: 2, diss: 2.6, ring: 3, fig: 2.4, desk: 3, pose: 1.9, suit: 2.2, floor: 2, seat: 1.5, hero: 1.3, side: 1.3, mask: 1.6, city: 4 };
const cur = {}, target = {};
KEYS.forEach((k, i) => { cur[k] = TARGETS[0][i]; target[k] = TARGETS[0][i]; });
cur.faceA = 0; target.faceA = 0;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// pos, look, [shiftX, shiftY] of the subject on screen (fractions of the viewport)
const SHOTS = [
  { pos: V(0, HEAD.y + 0.02, 1.3), look: V(0, HEAD.y - 0.02, 0), shift: [0.2, 0.0], narrow: [0.08, -0.2], narrowPos: V(0, HEAD.y + 0.02, 1.95) },
  { pos: V(0.02, HEAD.y + 0.02, 1.95), look: V(0, HEAD.y - 0.01, 0), shift: [0, -0.015], narrow: [0, -0.24] },
  { pos: seat.localToWorld(V(0.06, 0.02, 2.62)), look: seat.localToWorld(V(0.06, -0.1, 0)), shift: [0.0, 0.0], narrow: [0, -0.2], narrowPos: seat.localToWorld(V(0.0, 0.0, 3.4)) },
  { pos: V(0, 1.02, 4.5), look: V(0, 0.96, 0), shift: [0, 0.0], narrow: [0, -0.2] },
  { pos: V(0, 1.32, 3.25), look: V(0, 1.3, 0), shift: [-0.17, -0.06], narrow: [0, -0.24], narrowPos: V(0, 1.32, 4.3) },   // same camera as the next frame: the video does the push-in
  { pos: V(0, 1.32, 3.25), look: V(0, 1.3, 0), shift: [-0.17, -0.06], narrow: [0, -0.24], narrowPos: V(0, 1.32, 4.3) },
  { pos: V(-4, AXIS_Y + 5, FAR_Z), look: V(0, AXIS_Y, 0), shift: [0.1, -0.2], narrow: [0, -0.24] },   // the shooter's rooftop
];
const cam = { pos: ((isNarrow() && SHOTS[0].narrowPos) || SHOTS[0].pos).clone(), look: SHOTS[0].look.clone(), from: null, t: 1, shift: [0, -0.11] };
let stage = 0, lockUntil = 0, glitch = 0, scanT = -1;
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };

function go(n, force) {
  n = clamp(n, 0, STAGES.length - 1);
  const now = performance.now();
  if (n === stage && !force) return;
  if (now < lockUntil && !force) return;
  lockUntil = now + (reduced ? 200 : 900);
  const prevStage = stage;
  stage = n;
  const T = TARGETS[n];
  KEYS.forEach((k, i) => (target[k] = T[i]));
  cam.from = { pos: cam.pos.clone(), look: cam.look.clone() }; cam.t = 0; cam.far = 0; cam.quick = n === 0 && prevStage === 1;
  if (n === 1 && prevStage === 0 && !reduced) { holdUntil = performance.now() + 780; cam.t = -780 / 1000; cam.quick = true; document.body.classList.add('reforming'); }
  if (prevStage === 6 && n !== 5) seq = 0;   // leaving the rooftop for any other frame is a cut, not a flight
  setMask(n); if (n >= 1) { flushBuilds(); wantCurves(); runLater(); warmShaders(); } if (n >= 3) loadHelmet();
  if (n === 6 || prevStage6) snType(n === 6); prevStage6 = n === 6;
  glitch = reduced || (n >= 1 && n <= 5 && prevStage >= 1 && prevStage <= 5) || n === 6 || prevStage === 6 ? 0 : 1;   // the middle frames change without a glitch if (n === 1 && prevStage !== 0) scanT = 0;
  document.body.dataset.stage = n;
  $$('.stage').forEach((el) => { const on = +el.dataset.s === n; el.classList.toggle('on', on); el.setAttribute('aria-hidden', !on); el.inert = !on; });
  $$('.stage.on .panel:not(.curve-slice) .panel__label').forEach(scramble);
  $$('#ticks button').forEach((b, i) => { b.classList.toggle('on', i === n); b.classList.toggle('done', i < n); });
  $$('#nav button').forEach((b) => b.classList.toggle('on', +b.dataset.go === n));
  $('#railnum').textContent = String(n).padStart(2, '0');
  const rn = $('#railname'); rn.dataset.text = STAGES[n].name; scramble(rn);
  const sl = $('#sysline'); sl.dataset.text = 'SYS // ' + STAGES[n].sys; scramble(sl);
  $('#next').textContent = n === STAGES.length - 1 ? 'RESTART ↺' : 'NEXT →';
}

function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.5) * quality.scale;
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  if (rt) rt.dispose();
  rt = new THREE.WebGLRenderTarget(w * dpr, h * dpr, { samples: quality.msaa ? 4 : 0, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  postU.tD.value = rt.texture; postU.uRes.value.set(w, h);
  tileCam.aspect = w / h; tileCam.fov = (2 * Math.atan(h / 2 / TILE_P) * 180) / Math.PI; tileCam.position.set(w / 2, -h / 2, TILE_P); tileCam.lookAt(w / 2, -h / 2, 0); tileCam.updateProjectionMatrix();
  camera.aspect = w / h; baseFov = w < h ? 44 : 32; camera.fov = baseFov; camera.updateProjectionMatrix();
  maskPxBase = (h * dpr) / MG * 3.5 * (w < h ? 0.7 : 1) * thinK;
  sideU.uPx.value = (h * dpr) / SDY * 4.3 * (w < h ? 0.7 : 1);
  heroU.uPx.value = (h * dpr) / HGY * 4.6 * (w < h ? 0.7 : 1) * thinK;
  placeSniper(w, h, dpr);
  seatU.uPx.value = (h * dpr) / SGY * 3.5 * (w < h ? 0.95 : 1) * thinK;
  faceU.uPx.value = (h * dpr) / GRID * 0.95 * (w < h ? 0.75 : 1) * (thinK > 1 ? 1.4 : 1);
  layoutArc();
  // the curved panels are pictures of the page, redrawn only when the window really changes size, and first drawn once the visitor engages
  const ck = innerWidth + 'x' + innerHeight;
  if (typeof curves !== 'undefined' && curvesWanted && $('.p-detail') && ck !== curveKey) { curveKey = ck; curves.forEach((c) => c.build()); }
}

/* ───────────────────────── leaders (panel → body anchors) ───────────────────────── */
const svg = $('#leaders'), tmp = new THREE.Vector3();
const anchorWorld = (name) => {
  switch (name) {
    case 'eyeL': case 'eyeR': case 'jawL': case 'jawR': { const a = A.anchors[name]; return face.localToWorld(tmp.set((a[0] - 0.5) * FS, (a[1] - 0.5) * FS, a[2] * cur.depth * FS * 0.5)); }
    case 'shoulderL': return tmp.set(0.27, 1.43, 0.08);
    case 'shoulderR': return tmp.set(-0.27, 1.43, 0.08);
    case 'kneeL': return tmp.set(0.14, 0.68, 0.08);
    case 'kneeR': return tmp.set(-0.14, 0.68, 0.08);
    default: return seat.localToWorld(tmp.set((A.seatHand[0] - 0.5) * SEAT_W, (A.seatHand[1] - 0.5) * SEAT_H, 0.1));
  }
};
const toScreen = (v) => { v.project(camera); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; };
let leaderEls = [], triKey = '';
const tri = { x: 0, y: 0, w: 0, h: 0, k: 0 }, logoEl = { box: null, tri: null, img: null };
function drawLeaders() {
  const els = isNarrow() || document.body.classList.contains('reforming') ? [] : $$('.stage.on [data-anchor]');
  while (leaderEls.length < els.length) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = '<path/><circle r="3.5"/><circle r="9" class="halo"/>'; svg.appendChild(g); leaderEls.push(g);
  }
  const rects = els.map((el) => el.getBoundingClientRect());   // read every box before writing anything, so the page lays out once per frame
  leaderEls.forEach((g, i) => {
    const el = els[i]; if (!el) { if (g.style.opacity !== '0') g.style.opacity = 0; return; }
    const r = rects[i], [ax, ay] = toScreen(anchorWorld(el.dataset.anchor));
    const left = r.left + r.width / 2 < ax, ex = left ? r.right : r.left, ey = r.top + 21, kx = ex + (left ? 1 : -1) * Math.min(46, Math.abs(ax - ex) * 0.4);
    g.firstChild.setAttribute('d', `M${ex} ${ey}L${kx} ${ey}L${ax} ${ay}`);
    g.children[1].setAttribute('cx', ax); g.children[1].setAttribute('cy', ay); g.children[2].setAttribute('cx', ax); g.children[2].setAttribute('cy', ay);
    g.style.opacity = cam.t >= 1 ? 1 : 0;
  });
}

/* ───────────────────────── contact HUD ───────────────────────── */
// the lock brackets sit on the lit window he is aiming at
const SN_TARGET = new THREE.Vector3(0, AXIS_Y, 5);   // centre of the target window (the city's front wall is at z = 5)
const snEl = {};
let snTypeT = [], prevStage6 = false;
function snType(on) {   // typewriter: characters appear one by one; the rest is kept as invisible text so nothing shifts
  snTypeT.forEach(clearTimeout); snTypeT = [];
  const els = $$('.s6 .ty');
  els.forEach((el) => { if (el.dataset.t == null) el.dataset.t = el.textContent; el.textContent = on && !reduced ? '' : el.dataset.t; if (on && !reduced) el.innerHTML = `<span class="ty__r">${esc(el.dataset.t)}</span>`; });
  if (!on || reduced) return;
  const base = 4600;   // matches --open in the stylesheet: panels start opening once the camera has pulled back
  const queue = new Map();   // within one panel, lines type one after another
  els.forEach((el) => {
    const panel = el.closest('.holo'), d = panel ? parseFloat(getComputedStyle(panel).getPropertyValue('--d')) || 0 : 0, txt = el.dataset.t;
    let i = 0; const fast = el.classList.contains('ty--fast'), stepT = fast ? 16 : Math.max(12, Math.min(38, 700 / txt.length)), after = queue.get(panel) || 0; queue.set(panel, after + txt.length * stepT * 0.6);
    const tick = () => { i++; el.innerHTML = esc(txt.slice(0, i)) + (i < txt.length ? `<span class="ty__c">▌</span><span class="ty__r">${esc(txt.slice(i))}</span>` : ''); if (i < txt.length) snTypeT.push(setTimeout(tick, stepT)); };
    snTypeT.push(setTimeout(tick, base + (d + 0.5) * 1000 + after));
  });
}
function snMaskImage() {   // his outline from the scan's mask channel, a little fattened to cover the particle size; plus a mirrored copy
  asset('sniper').then((u) => { const im = new Image(); im.onload = () => {
    const w = Math.round(im.width / 2), h = Math.round(im.height / 2), a = document.createElement('canvas'); a.width = w; a.height = h;
    const ac = a.getContext('2d'); ac.drawImage(im, 0, 0, w, h); const d = ac.getImageData(0, 0, w, h), px = d.data;
    for (let i = 0; i < px.length; i += 4) { const on = px[i + 2] > 127; px[i] = px[i + 1] = px[i + 2] = 255; px[i + 3] = on ? 255 : 0; }
    ac.putImageData(d, 0, 0);
    const out = (flip) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); if (flip) { x.translate(w, 0); x.scale(-1, 1); }
      for (const [dx, dy] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2], [2, -2], [-2, 2]]) x.drawImage(a, dx, dy); return c.toDataURL('image/png'); };
    snEl.mask = [out(false), out(true)]; snEl.mkey = '';
  }; im.src = u; }, () => {});
}
function snHud() {
  if (!snEl.ret) { snEl.ret = $('#snRet'); snEl.cut = $$('#snLeft'); if (!snEl.ret) return; snMaskImage(); }
  if (snEl.mask && !isNarrow()) {
    const A = SN.aspect / 2, [x0, y0] = toScreen(sniperPlane.localToWorld(tmp.set(-A, 0.5, 0))), [x1, y1] = toScreen(sniperPlane.localToWorld(tmp.set(A, -0.5, 0)));
    const flip = x1 < x0, L = Math.min(x0, x1), W = Math.abs(x1 - x0), H = y1 - y0;
    const key = [L, y0, W, H, innerWidth, innerHeight].map((v) => v.toFixed(0)).join();
    if (key !== snEl.mkey) {
      snEl.mkey = key;
      snEl.cut.forEach((el) => {
        el.style.maskImage = el.style.webkitMaskImage = `url(${snEl.mask[flip ? 1 : 0]}),linear-gradient(#000,#000)`;
        el.style.maskPosition = el.style.webkitMaskPosition = `${(L - el.offsetLeft).toFixed(1)}px ${(y0 - el.offsetTop).toFixed(1)}px,0 0`;
        el.style.maskSize = el.style.webkitMaskSize = `${W.toFixed(1)}px ${H.toFixed(1)}px,100% 100%`;
      });
    }
  }
  const [x, y] = toScreen(tmp.copy(SN_TARGET)), t = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  if (t !== snEl.t) { snEl.t = t; snEl.ret.style.transform = t; }
}

/* ───────────────────────── loop ───────────────────────── */
const clock = { t: performance.now(), getDelta() { const n = performance.now(), d = (n - this.t) / 1000; this.t = n; return d; } }; const look = new THREE.Vector3();
// adaptive quality: if frames keep running long (slow GPU or phone), render fewer pixels so the page stays responsive
// no GPU (software WebGL): start small and draw at a lower rate so the main thread stays free for input
const SOFT = (() => { try { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''); } catch (e) { return false; } })();
const quality = { scale: SOFT ? 0.35 : 1, msaa: !SOFT, acc: 0, n: 0, cool: 0, gap: SOFT ? 1 / 5 : 0, last: 0 };
const WEAK = SOFT || (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency || 8) <= 2;
if (WEAK) { thinK = 2; thinList.forEach(([g, c]) => thinGeo(g, c)); }   // the rest are thinned as they are built
function govern(raw) {
  if (document.hidden || raw > 1) return;
  quality.acc += raw; quality.n++;
  if (quality.acc < 0.75 && quality.n < 45) return;   // judge every ~¾ s, so a slow device is caught within a second or two
  const avg = quality.acc / quality.n; quality.acc = 0; quality.n = 0;
  if (quality.cool-- > 0) return;
  if (avg > 0.034 && !quality.msaa && quality.scale <= 0.5 && thinK === 1) { goLite(); quality.cool = 2; }
  else if (avg > 0.034 && (quality.msaa || quality.scale > 0.5)) { if (quality.msaa) quality.msaa = false; else quality.scale = Math.max(0.5, quality.scale - 0.25); resize(); quality.cool = 2; }
  else if (avg < 0.012 && quality.scale < 1 && !SOFT) { quality.scale = Math.min(1, quality.scale + 0.25); resize(); quality.cool = 4; }
}
let inputPending = false, pending = [], warmShaders = () => {}, lastInput = performance.now();
for (const ev of ['pointerdown', 'keydown', 'click']) addEventListener(ev, () => { inputPending = true; lastInput = performance.now(); }, { capture: true, passive: true });
for (const ev of ['pointermove', 'wheel', 'touchmove']) addEventListener(ev, () => { lastInput = performance.now(); }, { capture: true, passive: true });
function frame() {
  const rawDt = clock.getDelta(), dt = Math.min(rawDt, 0.05); U.time.value += dt; govern(rawDt);
  const holding = stage === 1 && performance.now() < holdUntil;
  { const mt = stage >= 1 && !holding ? 1 : 0, was = morph; morph = mt > morph ? Math.min(1, morph + dt / (reduced ? 0.01 : 1.0)) : Math.max(0, morph - dt / (reduced ? 0.01 : 0.85));
    if (stage === 1 && was < 0.97 && morph >= 0.97) { scanT = 0; document.body.classList.remove('reforming'); }
    if (stage !== 1 || reduced) document.body.classList.remove('reforming'); }
  if (holding || (stage === 1 && morph < 0.92)) { target.ring = 0; target.depth = TARGETS[0][1] + (1 - TARGETS[0][1]) * morph; target.holo = morph; }
  else if (stage === 1) { target.ring = 1; target.depth = 1; target.holo = 1; }
  KEYS.forEach((k) => (cur[k] += (target[k] - cur[k]) * (1 - Math.exp(-dt * (k === 'desk' && target.desk < cur.desk ? 8 : RATE[k]) * (reduced ? 6 : 1)))));   // furniture leaves quickly
  mouse.sx += (mouse.x - mouse.sx) * 0.06; mouse.sy += (mouse.y - mouse.sy) * 0.06;
  glitch *= Math.exp(-dt * 7);
  const idle = stage === 0 && !reduced ? Math.max(0, Math.sin(U.time.value * 0.7) - 0.985) * 30 : 0; // rare idle flicker

  // camera
  const shot = SHOTS[stage];
  if (cam.t < 1) {
    cam.t = Math.min(1, cam.t + dt / (reduced ? 0.01 : cam.quick ? 1.0 : cam.far > 0 ? 4.2 : cam.far < 0 ? 3 : 1.7)); let k = ease(Math.max(0, cam.t));
    // the long pull-back covers ~50× the distance, so it is paced by ratio: slow by the face, fast over the city
    if (cam.far > 0) k = (Math.pow(46, k) - 1) / 45; else if (cam.far < 0) k = 1 - (Math.pow(46, 1 - k) - 1) / 45;
    cam.pos.lerpVectors(cam.from.pos, (isNarrow() && shot.narrowPos) || shot.pos, k); cam.look.lerpVectors(cam.from.look, shot.look, k);
    if (stage >= 2 && cam.from.pos.z > 0 && shot.pos.z > 0) cam.pos.y += Math.sin(k * Math.PI) * 0.25; // slight arc
  }
  const sh = isNarrow() ? shot.narrow : shot.shift;
  if (cam.t >= 0) { cam.shift[0] += (sh[0] - cam.shift[0]) * (1 - Math.exp(-dt * 3)); cam.shift[1] += (sh[1] - cam.shift[1]) * (1 - Math.exp(-dt * 3)); }
  // frames five ↔ six: one shot, run forwards or backwards
  { const to = stage === 6 ? 1 : 0, st = dt / (reduced ? 0.01 : SEQ_T); seq = to > seq ? Math.min(1, seq + st) : Math.max(0, seq - st);
    const flying = seq > 0 && seq < 1; if (flying !== frame.flying) { frame.flying = flying; document.body.classList.toggle('flying', flying); } }
  if (seq > 0) {
    const nar = isNarrow(), s5 = SHOTS[5], s6 = SHOTS[6], e = ease(seq), k = (Math.pow(92, e) - 1) / 91, a5 = nar ? s5.narrow : s5.shift, a6 = nar ? s6.narrow : s6.shift;
    cam.pos.lerpVectors((nar && s5.narrowPos) || s5.pos, s6.pos, k); cam.look.lerpVectors(s5.look, s6.look, k); cam.t = 1;
    cam.shift[0] = a5[0] + (a6[0] - a5[0]) * e; cam.shift[1] = a5[1] + (a6[1] - a5[1]) * e;
  }
  camera.position.copy(cam.pos); camera.lookAt(cam.look);
  const d = cam.pos.distanceTo(cam.look);
  seatFig.rotation.y = mouse.sx * 0.16 * cur.seat;
  if (cur.seat > 0.01) { look.copy(cam.pos).sub(cam.look).applyAxisAngle(camera.up, mouse.sx * 0.16 * cur.seat); camera.position.copy(cam.look).add(look); camera.position.y -= mouse.sy * 0.12 * cur.seat; camera.lookAt(cam.look); }
  camera.near = seq > 0 ? clamp((cam.pos.z - 3) * 0.2, 0.05, 2) : 0.05;   // far shots need a tighter depth range, or distant edges vanish into their own walls
  fovK = seq; camera.fov = THREE.MathUtils.lerp(baseFov, FOV_END, ease(seq));   // a long lens by the end, so he stays readable from far away
  const sway = Math.sin(U.time.value * 0.9) * 0.00006 * seq;
  const dm = Math.min(d, 5) * (1 - 0.85 * seq);   // on the far rooftop the view only shifts a little, so the shooter stays in frame
  camera.translateX(mouse.sx * 0.05 * dm + sway * d); camera.translateY(-mouse.sy * 0.03 * dm + sway * 0.6 * d); camera.lookAt(look.copy(cam.look));
  camera.setViewOffset(innerWidth, innerHeight, -cam.shift[0] * innerWidth, -cam.shift[1] * innerHeight, innerWidth, innerHeight);
  camera.updateMatrixWorld();

  // face
  faceU.uMorph.value = morph; faceU.uHolo.value = ease(morph); faceU.uDepth.value = cur.depth; faceU.uAlpha.value = cur.faceA; faceU.uDissolve.value = cur.diss;
  faceU.uGlitch.value = glitch + idle;
  if (scanT >= 0) { scanT += dt / 0.9; faceU.uScan.value = 1.05 - scanT * 1.1; if (scanT > 1) { scanT = -1; faceU.uScan.value = -1; } }
  face.visible = cur.diss < 0.985;
  face.rotation.y = mouse.sx * 0.72 * cur.holo + Math.sin(U.time.value * 0.45) * 0.14 * cur.holo;
  face.rotation.x = mouse.sy * 0.22 * cur.holo;
  updateHud2(dt); updateHolos(dt);
  ringMat.opacity = cur.ring * 0.5; ringMat2.opacity = cur.ring * 0.55; rings.visible = cur.ring > 0.01;
  rings.rotation.y = face.rotation.y * 0.6;

  // the shooter
  snK = ease(clamp((seq - 0.84) / 0.16, 0, 1)); snU.uA.value = snK; sniper.visible = snK > 0.01;

  // helmet close-up
  tickMask(dt);
  maskU.uPx.value = maskPxBase * Math.tan(baseFov * Math.PI / 360) / Math.tan(camera.fov * Math.PI / 360);
  { const cK = clamp(seq / 0.05, 0, 1), far = clamp((camera.position.z - 8) / 40, 0, 1), sc = ease(clamp(seq / 0.1, 0, 1)), scl = (1.7 - 0.7 * sc) * 0.62;
    cityFill.opacity = cK; cityMat.opacity = cK * 0.6; cityMat2.opacity = cK * 0.45; cityDet.opacity = cK * 0.24; cityGlass.opacity = cK * 0.2; cloudMat.opacity = cK * 0.22; cityLights.opacity = cK * 0.85; city.visible = seq > 0;
    scope3d.visible = seq > 0; scope3d.scale.setScalar(scl); maskU.uClip.value = seq > 0 ? 0.98 * scl : 10;   // the scope is sized to him: helmet and shoulders, nothing spare
    const dot = clamp((camera.position.z - 70) / 150, 0, 1), fine = sc * (1 - 0.75 * dot);   // from far away the scope reads as one glowing dot inside the window
    scopeLine.opacity = fine * 0.95; scope3d.userData.thick.opacity = fine * 0.95; scopeBezel.opacity = sc * (1 - dot); scope3d.userData.rim.opacity = fine * 0.8; scopeHud.opacity = sc * (1 - far) * 0.9;
    scopeGlow.opacity = sc * far * (0.3 + 0.6 * dot) * (0.88 + 0.12 * Math.sin(U.time.value * 6)); }
  maskU.uA.value = cur.mask; maskU.uGlitch.value = glitch; maskFig.visible = cur.mask > 0.01;
  maskFig.rotation.y = mouse.sx * 0.3 * cur.mask * (1 - clamp(seq * 8, 0, 1)); maskFig.rotation.x = mouse.sy * 0.12 * cur.mask * (1 - clamp(seq * 8, 0, 1));

  // side-profile figure
  sideU.uA.value = cur.side; sideU.uGlitch.value = glitch; sideFig.visible = cur.side > 0.01;

  // standing figure
  heroU.uA.value = cur.hero; heroU.uGlitch.value = glitch; hero.visible = cur.hero > 0.01;
  heroU.uCam.value.copy(camera.position).sub(tmp.set(0, 0.95, 0)).normalize();

  // seated scan
  seatU.uA.value = cur.seat; seat.userData.contact.opacity = cur.seat * 0.55; seatU.uGlitch.value = glitch; seat.visible = cur.seat > 0.01;

  // figure, desk, floor
  setPose(ease(clamp(cur.pose, 0, 1)));
  figOp.value = cur.fig; figEdge.opacity = cur.fig * 0.5; fig.visible = cur.fig > 0.01;
  deskOp.value = cur.desk; floorGrid.opacity = cur.desk * 0.14; apronEdge.opacity = cur.desk * 0.55; deskEdge.opacity = cur.desk * (0.5 + 0.08 * Math.sin(U.time.value * 31) * Math.sin(U.time.value * 7.3)); desk.visible = cur.desk > 0.004; deskMat.depthWrite = cur.desk > 0.9;   // a fading desk must not hide what is behind it
  updateHolo(dt);
  suitEdge.opacity = cur.suit * cur.fig * 0.9; emblemMat.opacity = cur.suit * cur.fig * (0.75 + 0.25 * Math.sin(U.time.value * 2.4));
  suit.forEach((m, i) => { const s = clamp(cur.suit * 1.6 - (i / suit.length) * 0.6, 0, 1); m.scale.setScalar(0.001 + ease(s)); m.visible = s > 0.01; });
  { const fk = cur.floor * (1 - clamp(seq / 0.05, 0, 1)); floorMat.opacity = fk * 0.4; floorMat2.opacity = fk * 0.1; floor.visible = fk > 0.01; }
  spin.forEach(([o, sp, ax]) => (o.rotation[ax || 'y'] += dt * sp));

  // arc follows the hand
  if (stage === 2 && !isNarrow()) { const [hx, hy] = toScreen(anchorWorld('hand')); $('#arc').style.transform = `translate(${hx.toFixed(1)}px,${hy.toFixed(1)}px)`; }
  // triangle frame ↔ corner logo: one element, flown between the 3D triangle's on-screen box and the corner
  if (stage === 0) {   // the triangle's home on the boot frame: centred behind the head, a little wider than the face
    face.updateMatrixWorld();
    const [x0, y0] = toScreen(face.localToWorld(tmp.set(-FS / 2, FS / 2, 0))), [x1] = toScreen(face.localToWorld(tmp.set(FS / 2, -FS / 2, 0))), pw = x1 - x0;
    tri.w = tri.h = pw * 0.46; tri.x = x0 + pw * 0.49 - tri.w / 2; tri.y = y0 + pw * 0.7 - tri.h;
    const key = [x0, y0, pw].map((v) => v.toFixed(0)).join();
    if (key !== triKey) { triKey = key; const st = $('#logoWrap').style; st.setProperty('--fx', (x0 + pw * 0.49).toFixed(0) + 'px'); st.setProperty('--fy', (y0 + pw * 0.5).toFixed(0) + 'px'); st.setProperty('--frx', (pw * 0.178).toFixed(0) + 'px'); st.setProperty('--fry', (pw * 0.31).toFixed(0) + 'px'); }
  }
  {
    const to = stage === 0 && morph < 0.04 ? 0 : 1, sp = dt / (reduced ? 0.01 : 0.75);
    tri.k = to > tri.k ? Math.min(to, tri.k + sp) : Math.max(to, tri.k - sp);
    const k = ease(tri.k), L = THREE.MathUtils.lerp, pad = clamp(innerWidth * 0.026, 16, 40);
    if (!logoEl.box) { logoEl.box = $('#logo'); logoEl.tri = $('.logo__tri'); logoEl.img = $('#logo img'); }
    const w = L(tri.w, 44, k), h = L(tri.h, 44, k), x = L(tri.x, innerWidth - pad - 44, k), y = L(tri.y, 10, k);
    const lt = `translate(${(x + w / 2 - 50).toFixed(1)}px,${(y + h / 2 - 50).toFixed(1)}px) scale(${(w / 100).toFixed(4)},${(h / 100).toFixed(4)}) rotate(${(k * 360).toFixed(1)}deg)`;
    if (lt !== logoEl.lt) { logoEl.lt = lt; logoEl.box.style.transform = lt; }   // only touch the style when it moves
    const zi = tri.k > 0.5 ? '7' : '5'; if (logoEl.box.style.zIndex !== zi) logoEl.box.style.zIndex = zi;
    const f = clamp(tri.k / 0.5, 0, 1);
    logoEl.tri.style.opacity = (1 - f) * 0.9; logoEl.img.style.opacity = 1;
  }
  curves.forEach((c) => c.update(dt));
  drawLeaders();
  if (stage === 6) snHud();

  postU.uGlitch.value = glitch + idle * 0.4;
  // right after an input, let the browser paint the DOM change first (fast interaction-to-next-paint); the canvas keeps its last frame
  const now = performance.now();
  const calm = now - lastInput > 6000 && !SOFT ? 1000 / 31 : 0;
  if (inputPending || now - quality.last < Math.max(quality.gap * 1000, calm)) { inputPending = false; requestAnimationFrame(frame); return; }
  quality.last = now;
  renderer.setRenderTarget(rt); renderer.render(scene, camera);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
  renderer.autoClear = false; renderer.render(tileScene, tileCam); renderer.autoClear = true;
  if (SOFT) quality.last = performance.now();   // without a GPU the pause is counted from the end of the frame, so input always gets a turn
  requestAnimationFrame(frame);
}

/* ───────────────────────── input ───────────────────────── */
function canScroll(el, dy) {
  for (; el && el !== document.body; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(el).overflowY)) {
      if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
    }
  }
  return false;
}
const step = (d) => { if (stage === STAGES.length - 1 && d > 0) return; go(stage + d); };

function init() {
  if (LOCAL) loadScript('js/tile-fonts.js').then(() => { const st = document.createElement('style'); st.textContent = window.TILE_FONT_CSS; document.head.appendChild(st); }, () => {});   // from disk, browsers block font files
  buildDOM(); showProject(0); resize(); go(0, true); lockUntil = 0;
  { const idle = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 8 }), 50));
    const step = (d) => { let one = d.didTimeout; while (builds.length && (one || d.timeRemaining() > 6)) { builds.shift()(); one = false; } if (builds.length) idle(step, { timeout: 1500 }); else idle(runLater, { timeout: 1500 }); };
    idle(step, { timeout: 1500 }); }
  for (const ev of ['pointermove', 'pointerdown', 'keydown', 'touchstart']) addEventListener(ev, wantCurves, { once: true, passive: true });
  addEventListener('pointerdown', runLater, { once: true }); addEventListener('keydown', runLater, { once: true }); addEventListener('wheel', runLater, { once: true, passive: true });
  setTimeout(loadHelmet, 12000);
  addEventListener('resize', resize);
  addEventListener('pointermove', (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; });
  addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) < 12 || canScroll(e.target, e.deltaY)) return; step(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  let ty = null, tEl = null;
  addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; tEl = e.target; }, { passive: true });
  addEventListener('touchend', (e) => { if (ty === null) return; const dy = ty - e.changedTouches[0].clientY; ty = null; if (Math.abs(dy) > 60 && !canScroll(tEl, dy)) step(dy > 0 ? 1 : -1); }, { passive: true });
  addEventListener('keydown', (e) => {
    if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); step(1); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); }
    else if (e.key === 'Home') go(0);
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'start') go(1);
    else if (b.id === 'restart') go(0, true);
    else if (b.id === 'next') stage === STAGES.length - 1 ? go(0, true) : go(stage + 1);
    else if (b.id === 'prev') go(stage - 1);
    else if (b.dataset.go) go(+b.dataset.go, true);
    else if (b.dataset.i) showProject(+b.dataset.i);
  });
  $('#arc').addEventListener('pointerover', (e) => { const b = e.target.closest('.arc__item'); if (b && !isNarrow()) showProject(+b.dataset.i); });
  $('#arc').addEventListener('focusin', (e) => { const b = e.target.closest('.arc__item'); if (b) showProject(+b.dataset.i); });
  requestAnimationFrame(frame);
  // build the shaders of the later frames now, one object per idle slot, so switching frames never stalls on a shader compile
  pending = scene.children.slice(); const idle = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 8 }), 60));
  const warm = (d) => {
    while (pending.length && d.timeRemaining() > 4) {
      const o = pending.shift(), was = [];
      o.traverse((c) => { was.push([c, c.visible]); c.visible = true; });
      try { renderer.setRenderTarget(rt); renderer.compile(o, camera, scene); } catch (e) {}
      renderer.setRenderTarget(null); was.forEach(([c, v]) => { c.visible = v; });
    }
    if (pending.length) idle(warm, { timeout: 2000 });
  };
  warmShaders = () => { warmShaders = () => {}; idle(warm, { timeout: 2000 }); };   // starts once the visitor engages
}
init();
