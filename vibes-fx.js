/* vibes-fx.js: shared result effects for the Vibes quiz pages.
   Load after theme.js:  <script src="vibes-fx.js"></script>   (build-embed.py inlines it for the embeds)
   Everything respects prefers-reduced-motion and the site's theme tokens (--accent, --gold, --line, ...).

   VFX.bars(rows, opts)      animated horizontal bars. rows: [{label, value, min?, max?, text?, hi?}] -> element
   VFX.radar(rows, opts)     animated radar (spider) chart for 3 to 12 traits -> element (SVG inside a figure)
   VFX.table(rows, cap)      small visually hidden-free data table (for screen readers and print) -> element
   VFX.reveal(el)            staggers the children of el into view
   VFX.countUp(el, to, ms, decimals)
   VFX.burst()               short confetti burst (skipped with reduced motion)
   VFX.hero(big, small)      the big result headline block -> element
   VFX.source(html)          "Where this comes from" block (text, or {h, p} list) -> element
   VFX.forFun(text?)         "Just for fun, not science" note -> element
   VFX.care(text?)           kind "talk to a trusted adult or the school counselor" block -> element
   VFX.practice(text?)       "Practice, not an IQ test" note for brain games -> element
   VFX.three()               Promise -> THREE module or null (no WebGL, file missing, embed)
   VFX.glb(file)             Promise -> glTF from vendor/<file> (via vendor/GLTFLoader.js) or null
   VFX.sky(host, opts)       3D night sky along the zodiac (three.js), 2D canvas fallback. See sky() below. */
var VFX = (function () {
  'use strict';
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var css = [
    '.vfx-bars{display:grid;gap:12px;margin:14px 0 6px;text-align:left}',
    '.vfx-row .vfx-lab{display:flex;justify-content:space-between;gap:8px;font-size:.95rem;font-weight:600;color:var(--ink)}',
    '.vfx-row .vfx-lab b{color:var(--muted);font-variant-numeric:tabular-nums}',
    '.vfx-row.hi .vfx-lab b{color:var(--gold)}',
    '.vfx-track{height:14px;border-radius:999px;background:var(--field);border:1px solid var(--line);overflow:hidden;margin-top:5px}',
    '.vfx-fill{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,var(--accent),var(--accent-ink));transition:width .9s cubic-bezier(.2,.8,.2,1)}',
    '.vfx-row.hi .vfx-fill{background:linear-gradient(90deg,var(--accent),var(--gold))}',
    '.vfx-row .vfx-txt{color:var(--muted);font-size:.86rem;margin:4px 0 0}',
    '.vfx-radar{margin:10px auto 4px;max-width:420px}',
    '.vfx-radar svg{width:100%;height:auto;display:block;overflow:visible}',
    '.vfx-radar .ring{fill:none;stroke:var(--line);stroke-width:1}',
    '.vfx-radar .spoke{stroke:var(--line);stroke-width:1}',
    '.vfx-radar .area{fill:var(--accent);fill-opacity:.28;stroke:var(--accent-ink);stroke-width:2;stroke-linejoin:round}',
    '.vfx-radar .grow{transform-origin:200px 200px;transform:scale(.02);transition:transform 1s cubic-bezier(.2,.9,.25,1.15)}',
    '.vfx-radar .grow.on{transform:none}',
    '.vfx-radar .dot{fill:var(--gold);stroke:var(--card);stroke-width:2}',
    '.vfx-radar text{fill:var(--muted);font:600 13px Lexend,system-ui,sans-serif}',
    '.vfx-radar text.v{fill:var(--ink);font-weight:700}',
    '.vfx-radar figcaption{text-align:center;color:var(--muted);font-size:.85rem}',
    '.vfx-in{animation:vfxIn .5s cubic-bezier(.2,.8,.2,1) both}',
    '@keyframes vfxIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}',
    '.vfx-art{--accent:#6B4EFF;--accent-ink:#B8ABFF;--gold:#FFD36B;--ink:#F4F5FF;--card:#1C1F5A;--field:#0E1033;--line:#3A3F97;--ok:#4CC27E;--bad:#FF8A9A;float:right;width:min(250px,38%);margin:0 0 12px 22px;border-radius:18px;overflow:hidden;background:var(--field);border:1px solid var(--line)}.vfx-art svg{display:block;width:100%;height:auto;font-family:Lexend,system-ui,sans-serif;font-weight:700}.vfx-art~#app{clear:both}.vfx-art.off{display:none}@media print{.vfx-art{display:none}}',
    '.vfx-hero{text-align:center;margin:4px 0 10px}',
    '.vfx-hero .big{font:700 clamp(2.2rem,10vw,3.6rem)/1.08 Comfortaa,Lexend,sans-serif;color:var(--gold);margin:0;animation:vfxPop .7s cubic-bezier(.2,.9,.3,1.3) both}',
    '.vfx-hero h2,.vfx-note h2{letter-spacing:normal;text-wrap:wrap}',
    '.vfx-hero .small{color:var(--muted);margin:6px 0 0;font-size:1.02rem}',
    '@keyframes vfxPop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}',
    '.vfx-note{background:var(--field);border:1px dashed var(--line);border-radius:16px;padding:12px 16px;margin-top:12px;text-align:left;font-size:.93rem}',
    '.vfx-note h2{font-family:inherit;line-height:inherit;margin:0 0 4px;font-size:.98rem;color:var(--accent-ink)}',
    '.vfx-note p{margin:0 0 4px}.vfx-note p:last-child{margin:0}',
    '.vfx-note ul{margin:4px 0 0;padding-left:18px}',
    '.vfx-care{border-style:solid;border-color:var(--ok)}',
    '.vfx-care h3{color:var(--ok)}',
    '.vfx-sky{position:relative;width:100%;aspect-ratio:16/10;max-height:420px;border-radius:18px;overflow:hidden;background:radial-gradient(120% 90% at 50% 100%,#1b1f63 0%,#070823 60%,#03030f 100%);border:1px solid var(--line);touch-action:pan-y;cursor:grab;margin:12px 0}',
    '.vfx-sky canvas{display:block;width:100%;height:100%}',
    '.vfx-sky .cap{position:absolute;left:10px;bottom:8px;right:10px;color:#C5C8F2;font-size:.78rem;pointer-events:none;text-shadow:0 1px 3px #000}',
    '.vfx-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
    '.vfx-table{border-collapse:collapse;margin:8px auto;font-size:.9rem}',
    '.vfx-table th,.vfx-table td{border:1px solid var(--line);padding:4px 10px;text-align:left}',
    '@media (prefers-reduced-motion:reduce){.vfx-fill,.vfx-radar .grow{transition:none}.vfx-in,.vfx-hero .big{animation:none}}',
    '@media print{.vfx-sky{display:none}.vfx-fill{transition:none;print-color-adjust:exact;-webkit-print-color-adjust:exact}}'
  ].join('\n');
  function addCss() {
    if (document.getElementById('vfxCss')) return;
    var s = document.createElement('style'); s.id = 'vfxCss'; s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }
  addCss();
  // the start screen's picture steps aside once the quiz begins (any button inside the quiz itself)
  document.addEventListener('click', function (e) { var a = document.querySelector('.vfx-art'); if (a && e.target.closest && e.target.closest('#app button')) a.classList.add('off'); }, true); // capture: the quiz may remove its button before the click bubbles
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function cssVar(n, d) { try { var v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return v || d; } catch (e) { return d; } }
  function later(fn, ms) { if (reduce) fn(); else setTimeout(fn, ms || 30); }
  function norm(r) { var lo = r.min == null ? 0 : r.min, hi = r.max == null ? 100 : r.max; return Math.max(0, Math.min(1, (r.value - lo) / ((hi - lo) || 1))); }
  function fmt(r, o) { return r.show != null ? r.show : (o && o.fmt ? o.fmt(r) : (Math.round(r.value * 10) / 10) + (r.max != null && r.max !== 100 ? ' of ' + r.max : (r.max === 100 ? '%' : ''))); }

  function countUp(node, to, ms, dec) {
    dec = dec || 0;
    if (reduce || !isFinite(to)) { node.textContent = to.toFixed(dec); return; }
    var t0 = null; ms = ms || 900;
    function step(t) { if (t0 == null) t0 = t; var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); node.textContent = (to * e).toFixed(dec); if (k < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }

  function bars(rows, o) {
    o = o || {};
    var box = el('div', 'vfx-bars');
    if (o.label) box.setAttribute('aria-label', o.label);
    rows.forEach(function (r, i) {
      var row = el('div', 'vfx-row' + (r.hi ? ' hi' : ''));
      var lab = el('div', 'vfx-lab'); lab.appendChild(el('span', null, r.label)); lab.appendChild(el('b', null, fmt(r, o)));
      var tr = el('div', 'vfx-track'), f = el('span', 'vfx-fill');
      tr.setAttribute('role', 'img'); tr.setAttribute('aria-label', r.label + ': ' + fmt(r, o));
      f.style.transitionDelay = reduce ? '0s' : (i * 0.08) + 's';
      tr.appendChild(f); row.appendChild(lab); row.appendChild(tr);
      if (r.text) row.appendChild(el('p', 'vfx-txt', r.text));
      box.appendChild(row);
      var w = Math.round(norm(r) * 100);
      if (reduce) f.style.width = w + '%'; else requestAnimationFrame(function () { requestAnimationFrame(function () { f.style.width = Math.max(w, 2) + '%'; }); });
    });
    return box;
  }

  var NS = 'http://www.w3.org/2000/svg';
  function sv(tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); return e; }
  function radar(rows, o) {
    o = o || {};
    var n = rows.length, C = 200, R = 128, fig = el('figure', 'vfx-radar');
    fig.style.margin = '10px auto 4px';
    var svg = sv('svg', { viewBox: '0 0 400 400', role: 'img', 'aria-label': (o.label || 'Chart') + ': ' + rows.map(function (r) { return r.label + ' ' + fmt(r, o); }).join(', ') });
    function pt(i, k) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [C + Math.cos(a) * R * k, C + Math.sin(a) * R * k]; }
    [0.25, 0.5, 0.75, 1].forEach(function (k) { var p = []; for (var i = 0; i < n; i++) p.push(pt(i, k).join(',')); svg.appendChild(sv('polygon', { class: 'ring', points: p.join(' ') })); });
    for (var i = 0; i < n; i++) { var e = pt(i, 1); svg.appendChild(sv('line', { class: 'spoke', x1: C, y1: C, x2: e[0], y2: e[1] })); }
    var g = sv('g', { class: 'grow' });
    var pts = rows.map(function (r, i) { return pt(i, Math.max(0.04, norm(r))); });
    g.appendChild(sv('polygon', { class: 'area', points: pts.map(function (p) { return p.join(','); }).join(' ') }));
    pts.forEach(function (p, i) { var d = sv('circle', { class: 'dot', cx: p[0], cy: p[1], r: 6 }); var t = sv('title', {}); t.textContent = rows[i].label + ': ' + fmt(rows[i], o); d.appendChild(t); g.appendChild(d); });
    svg.appendChild(g);
    rows.forEach(function (r, i) {
      var p = pt(i, 1.2), anchor = Math.abs(p[0] - C) < 12 ? 'middle' : (p[0] > C ? 'start' : 'end');
      var words = String(r.short || r.label).split(' '), lines = [], cur = '';
      words.forEach(function (w) { if ((cur + ' ' + w).trim().length > 13 && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); lines.push(cur);
      var y0 = p[1] - (lines.length - 1) * 8 + (p[1] > C + 20 ? 8 : p[1] < C - 20 ? -6 : 4);
      lines.forEach(function (ln, j) { var t = sv('text', { x: p[0], y: y0 + j * 16, 'text-anchor': anchor }); t.textContent = ln; svg.appendChild(t); });
      var tv = sv('text', { class: 'v', x: p[0], y: y0 + lines.length * 16, 'text-anchor': anchor }); tv.textContent = fmt(r, o); svg.appendChild(tv);
    });
    fig.appendChild(svg);
    if (o.caption) fig.appendChild(el('figcaption', null, o.caption));
    if (reduce) g.classList.add('on'); else requestAnimationFrame(function () { requestAnimationFrame(function () { g.classList.add('on'); }); });
    return fig;
  }

  function table(rows, cap, o) {
    var t = el('table', 'vfx-table'); if (cap) { var c = el('caption', null, cap); t.appendChild(c); }
    rows.forEach(function (r) { var tr = el('tr'); tr.appendChild(el('th', null, r.label)); tr.appendChild(el('td', null, fmt(r, o))); t.appendChild(tr); });
    return t;
  }

  function reveal(box) {
    if (reduce || !box) return;
    Array.prototype.forEach.call(box.children, function (c, i) { c.classList.add('vfx-in'); c.style.animationDelay = Math.min(i * 0.07, 1.2) + 's'; });
  }

  function burst() {
    if (reduce) return;
    var cv = el('canvas'); cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999';
    document.body.appendChild(cv);
    var w = cv.width = innerWidth, h = cv.height = innerHeight, cx = cv.getContext('2d');
    var cols = [cssVar('--gold', '#FFD36B'), cssVar('--accent', '#6B4EFF'), cssVar('--accent-ink', '#B8ABFF'), cssVar('--ok', '#4CC27E'), '#FF8AD8'];
    var ps = []; for (var i = 0; i < 140; i++) { var a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9, v = 7 + Math.random() * 9; ps.push({ x: w / 2 + (Math.random() - 0.5) * 80, y: h * 0.62, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, s: 4 + Math.random() * 5, c: cols[i % cols.length], sp: (Math.random() - 0.5) * 0.4 }); }
    var t0 = performance.now();
    (function f(t) {
      var k = (t - t0) / 1600; cx.clearRect(0, 0, w, h);
      if (k >= 1) { cv.remove(); return; }
      cx.globalAlpha = 1 - k * k;
      ps.forEach(function (p) { p.vy += 0.32; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.sp; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); cx.restore(); });
      requestAnimationFrame(f);
    })(t0);
  }

  function hero(big, small) {
    var b = el('div', 'vfx-hero'); var h = el('h2', 'big', big); b.appendChild(h); if (small) b.appendChild(el('p', 'small', small)); return b;
  }
  function note(cls, h, body) {
    var b = el('div', 'vfx-note' + (cls ? ' ' + cls : '')); b.appendChild(el('h2', null, h));
    (Array.isArray(body) ? body : [body]).forEach(function (p) { if (p) b.appendChild(el('p', null, p)); });
    return b;
  }
  function source(body) { return note('vfx-src', 'Where this comes from', body); }
  function forFun(t) { return note('', 'Just for fun, not science', t || 'This is a fun tradition to explore, not a scientific test. It cannot predict your future or decide who you are. You do that.'); }
  function practice(t) { return note('', 'Practice, not an IQ test', t || 'This is a short practice game, not an IQ test or a school test. Scores change with sleep, practice, mood, and the device you use. Brains grow with practice.'); }
  function care(t) {
    var b = note('vfx-care', 'You are not alone', t || 'Everyone feels stressed or worried sometimes. If something here feels heavy, talk to a trusted adult, like a parent, a teacher, or the school counselor. They want to help.');
    return b;
  }

  /* three.js: one vendored copy (vendor/three.module.min.js, r170). Resolves null when WebGL is missing or no copy loads, so callers draw a 2D fallback.
     Students open the Vibes pages inside an about:blank / srcdoc frame (Tools menu pop-up, all-vibes embed), where a relative path cannot load.
     There (and if the local copy fails) it loads the same file from the public GitHub Pages copy of the site, which sends CORS "*". */
  var THREE_CDN = 'https://eclecticenigma.github.io/class-site-public/vendor/three.module.min.js';
  var threeP = null, threeBase = '';
  function webgl() { try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }
  function three() {
    if (threeP) return threeP;
    if (!webgl()) { threeP = Promise.resolve(null); return threeP; }
    var urls = [];
    if (/^https?:$/.test(location.protocol)) { try { urls.push(new URL('vendor/three.module.min.js', document.baseURI).href); } catch (e) {} }
    if (urls[0] !== THREE_CDN) urls.push(THREE_CDN);
    threeP = new Promise(function (res) {
      var t = setTimeout(function () { res(null); }, 15000);
      function next(i) {
        if (i >= urls.length) { clearTimeout(t); res(null); return; }
        try { import(urls[i]).then(function (m) { clearTimeout(t); threeBase = urls[i].replace(/[^\/]*$/, ''); res(m); }, function () { next(i + 1); }); } catch (e) { next(i + 1); }
      }
      next(0);
    });
    return threeP;
  }
  /* VFX.glb('horse.glb') -> Promise of a loaded glTF ({scene, animations}) or null.
     Loads vendor/GLTFLoader.js and the model from the same folder three.js came from (local vendor/ or the GitHub Pages copy),
     so the loader shares the page's one THREE module. Resolves null on any failure; callers keep a fallback. */
  function glb(file, ms) {
    return three().then(function (T) {
      if (!T || !threeBase) return null;
      return new Promise(function (res) {
        var t = setTimeout(function () { res(null); }, ms || 15000);
        import(threeBase + 'GLTFLoader.js').then(function (mod) { return new mod.GLTFLoader().loadAsync(threeBase + file); })
          .then(function (g) { clearTimeout(t); res(g); }, function () { clearTimeout(t); res(null); });
      });
    });
  }

  /* VFX.sky(host, opts): a night sky with the zodiac belt (the ecliptic) as the horizon line of the view.
     opts.marks: [{lon, lat?, label, color?, big?}]  points to light up (ecliptic longitude in degrees, 0 = start of Aries)
     opts.lines: paths to draw, each either [[lon, lat], ...] (thin gold line) or {pts: [[lon, lat], ...], color?, width?, opacity?}
                 (width 1 = thin; 2 to 4 = a bolder band, drawn as a tube in 3D and a thick stroke in 2D)
     opts.signs: 12 labels starting at 0° (default: the tropical signs) ; opts.offset: degrees to shift the sign ring (sidereal = -ayanamsa)
     opts.focus: longitude to turn toward (default: first mark) ; opts.caption: text under the sky
     The view never moves by itself: it rests on the focus, and students drag (or use the arrow keys) to look around.
     Frames are drawn only while something changes (fade-in, drag), never in a hidden tab. Returns {destroy()}. */
  var SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
  function lineOf(ln) { return Array.isArray(ln) ? { pts: ln, color: '#FFD36B', width: 1, opacity: 0.5 } : { pts: ln.pts || [], color: ln.color || '#FFD36B', width: ln.width || 1, opacity: ln.opacity == null ? (ln.width > 1 ? 0.9 : 0.5) : ln.opacity }; }
  function sky(host, o) {
    o = o || {};
    var marks = o.marks || [], signs = o.signs || SIGNS, off = o.offset || 0, lines = (o.lines || []).map(lineOf);
    var focus = o.focus != null ? o.focus : (marks[0] ? marks[0].lon : 0);
    var box = el('div', 'vfx-sky'); box.setAttribute('role', 'img');
    box.setAttribute('aria-label', o.alt || ('Night sky along the zodiac. ' + marks.map(function (m) { return m.label + ' at ' + Math.round(m.lon) + ' degrees'; }).join('. ')));
    host.appendChild(box);
    if (o.caption) box.appendChild(el('div', 'cap', o.caption));
    var state = { yaw: focus, pitch: 4, dead: false, drag: null }, redraw = function () {}, cleanup = [];
    function kill() { if (state.dead) return; state.dead = true; cleanup.forEach(function (f) { try { f(); } catch (e) {} }); }
    var api = { destroy: kill };
    var alive = setInterval(function () { if (!box.isConnected) kill(); }, 1500);  // pages rebuild their result card on retake: free the GPU then
    cleanup.push(function () { clearInterval(alive); });
    function onDown(e) { state.drag = { x: e.clientX, y: e.clientY, yaw: state.yaw, pitch: state.pitch }; box.style.cursor = 'grabbing'; try { box.setPointerCapture(e.pointerId); } catch (x) {} }
    function onMove(e) { if (!state.drag) return; var k = 120 / (box.clientWidth || 400); state.yaw = state.drag.yaw + (e.clientX - state.drag.x) * k; state.pitch = Math.max(-35, Math.min(35, state.drag.pitch + (e.clientY - state.drag.y) * k * 0.6)); redraw(); }
    function onUp() { state.drag = null; box.style.cursor = 'grab'; }
    box.addEventListener('pointerdown', onDown); box.addEventListener('pointermove', onMove); box.addEventListener('pointerup', onUp); box.addEventListener('pointercancel', onUp);
    box.tabIndex = 0;
    box.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [6, 0], ArrowRight: [-6, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key]; if (!d) return;
      state.yaw += d[0]; state.pitch = Math.max(-35, Math.min(35, state.pitch + d[1])); e.preventDefault(); redraw();
    });
    var gold = cssVar('--gold', '#FFD36B'), vio = '#B8ABFF';
    three().then(function (T) { if (state.dead) return; if (T) { try { sky3(T); return; } catch (e) { box.querySelectorAll('canvas').forEach(function (c) { c.remove(); }); } } sky2(); });

    function vec(T, lon, lat, r) { var l = lon * Math.PI / 180, b = (lat || 0) * Math.PI / 180; return new T.Vector3(-r * Math.cos(b) * Math.sin(l), r * Math.sin(b), -r * Math.cos(b) * Math.cos(l)); }
    function label(T, text, color, size) {
      var c = document.createElement('canvas'), s = 2, cx = c.getContext('2d'), fs = 26 * s;
      cx.font = '700 ' + fs + 'px Lexend, system-ui, sans-serif'; var w = Math.ceil(cx.measureText(text).width) + 24 * s;
      c.width = w; c.height = fs + 20 * s; cx = c.getContext('2d'); cx.font = '700 ' + fs + 'px Lexend, system-ui, sans-serif';
      cx.textBaseline = 'middle'; cx.shadowColor = '#000'; cx.shadowBlur = 8 * s; cx.fillStyle = color; cx.fillText(text, 12 * s, c.height / 2);
      var tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
      var sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      var h = size || 5; sp.scale.set(h * c.width / c.height, h, 1); return sp;
    }
    function glow(T, color) {
      var c = document.createElement('canvas'); c.width = c.height = 64; var cx = c.getContext('2d'), g = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, '#fff'); g.addColorStop(0.25, color); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = g; cx.fillRect(0, 0, 64, 64);
      var tex = new T.CanvasTexture(c); return new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    }
    function sky3(T) {
      var W = box.clientWidth || 600, H = box.clientHeight || 375;
      var ren = new T.WebGLRenderer({ antialias: true, alpha: true }); ren.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); ren.setSize(W, H, false);
      var cv = ren.domElement; cv.style.opacity = '0'; if (!reduce) cv.style.transition = 'opacity .7s ease-out';
      box.insertBefore(cv, box.firstChild);
      var scene = new T.Scene(), cam = new T.PerspectiveCamera(70, W / H, 0.1, 500);
      cam.rotation.order = 'YXZ';
      var R = rng(20261221), N = 2200, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
      for (var i = 0; i < N; i++) { var u = R() * 2 - 1, th = R() * Math.PI * 2, s = Math.sqrt(1 - u * u), rr = 150; pos[i * 3] = rr * s * Math.cos(th); pos[i * 3 + 1] = rr * u; pos[i * 3 + 2] = rr * s * Math.sin(th); var w = 0.55 + R() * 0.45, tint = R(); col[i * 3] = w * (tint > 0.85 ? 1 : 0.85); col[i * 3 + 1] = w * 0.9; col[i * 3 + 2] = w * (tint < 0.2 ? 0.75 : 1); }
      var gs = new T.BufferGeometry(); gs.setAttribute('position', new T.BufferAttribute(pos, 3)); gs.setAttribute('color', new T.BufferAttribute(col, 3));
      scene.add(new T.Points(gs, new T.PointsMaterial({ size: 0.9, vertexColors: true, sizeAttenuation: true, transparent: true, opacity: 0.95 })));
      var ring = []; for (var d = 0; d <= 360; d += 2) ring.push(vec(T, d, 0, 100));
      scene.add(new T.Line(new T.BufferGeometry().setFromPoints(ring), new T.LineBasicMaterial({ color: 0x8f86ff, transparent: true, opacity: 0.55 })));
      var tickM = new T.LineBasicMaterial({ color: 0x5a60c8, transparent: true, opacity: 0.7 });
      for (var k = 0; k < 12; k++) {
        var a = k * 30 + off;
        scene.add(new T.Line(new T.BufferGeometry().setFromPoints([vec(T, a, -6, 100), vec(T, a, 6, 100)]), tickM));
        var lb = label(T, signs[k], vio, 6.5); lb.position.copy(vec(T, a + 15, -10, 100)); scene.add(lb);
      }
      lines.forEach(function (ln) {
        var p3 = ln.pts.map(function (p) { return vec(T, p[0], p[1], 99); }); if (p3.length < 2) return;
        var m = new T.MeshBasicMaterial({ color: new T.Color(ln.color), transparent: true, opacity: ln.opacity, depthWrite: false });
        if (ln.width > 1) scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p3), Math.max(8, p3.length * 6), 0.12 * ln.width, 6), m));
        else { m.dispose(); scene.add(new T.Line(new T.BufferGeometry().setFromPoints(p3), new T.LineBasicMaterial({ color: new T.Color(ln.color), transparent: true, opacity: ln.opacity }))); }
      });
      var pops = [];
      marks.forEach(function (m, j) {
        var c = m.color || gold, g = glow(T, c), p = vec(T, m.lon, m.lat || 0, 98); g.position.copy(p); var sz = m.big ? 16 : 11; g.scale.set(sz, sz, 1); scene.add(g);
        var lb = label(T, m.label, c, 8); lb.position.copy(vec(T, m.lon, (m.lat || 0) + 9 + (j % 2) * 8, 98)); scene.add(lb);
        pops.push({ g: g, b: sz, lb: lb, op: 1, d: j * 0.18 });
      });
      function size() { var w = box.clientWidth, h = box.clientHeight; if (w && h && (w !== W || h !== H)) { W = w; H = h; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); redraw(); } }
      var ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(box); else window.addEventListener('resize', size);
      // marks glow in once after the sky fades up; nothing else moves on its own
      var intro = reduce ? -1 : 0, introT = 0, last = 0, raf = 0;
      function frame(t) {
        raf = 0; if (state.dead) return;
        if (document.hidden) { document.addEventListener('visibilitychange', function v() { document.removeEventListener('visibilitychange', v); redraw(); }); return; }
        var dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
        if (intro >= 0) {
          introT += dt;
          pops.forEach(function (p) { var k = Math.max(0, Math.min(1, (introT - 0.35 - p.d) / 0.8)), e = k === 0 ? 0 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2), sc = Math.max(0.001, p.b * e); p.g.scale.set(sc, sc, 1); p.lb.material.opacity = k; });
          if (introT > 0.35 + 0.8 + (pops.length - 1) * 0.18) intro = -1;
        }
        cam.rotation.y = state.yaw * Math.PI / 180; cam.rotation.x = state.pitch * Math.PI / 180;
        ren.render(scene, cam);
        if (intro >= 0 || state.drag) { raf = requestAnimationFrame(frame); } else last = 0;
      }
      redraw = function () { if (!raf && !state.dead) raf = requestAnimationFrame(frame); };
      // compile every shader and upload every texture before the sky becomes visible, so the first visible frame does not stutter
      if (!reduce) pops.forEach(function (p) { p.g.scale.set(0.001, 0.001, 1); p.lb.material.opacity = 0; });
      cam.rotation.y = state.yaw * Math.PI / 180; cam.rotation.x = state.pitch * Math.PI / 180;
      ren.compile(scene, cam); ren.render(scene, cam);
      requestAnimationFrame(function () { cv.style.opacity = '1'; redraw(); });
      cleanup.push(function () {
        if (raf) cancelAnimationFrame(raf);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', size);
        scene.traverse(function (c) { if (c.geometry) c.geometry.dispose(); var m = c.material; if (m) { if (m.map) m.map.dispose(); m.dispose(); } });
        ren.dispose(); ren.forceContextLoss(); cv.remove();
      });
    }
    function sky2() {
      var cv = el('canvas'); box.insertBefore(cv, box.firstChild);
      var R = rng(77), stars = []; for (var i = 0; i < 380; i++) stars.push([R() * 360, (R() - 0.5) * 90, 0.4 + R() * 1.3]);
      var raf = 0;
      function draw() {
        raf = 0; if (state.dead || !box.isConnected) return;
        var dpr = Math.min(1.5, window.devicePixelRatio || 1), W = box.clientWidth || 600, H = box.clientHeight || 375;
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
        var cx = cv.getContext('2d'); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
        var span = 140, mid = H * 0.55 + state.pitch * 3, ppd = W / span;
        function X(lon) { var d = ((state.yaw - lon) % 360 + 540) % 360 - 180; return W / 2 + d * ppd; }
        function Y(lat) { return mid - lat * ppd; }
        stars.forEach(function (s) { cx.fillStyle = 'rgba(230,232,255,' + (0.35 + s[2] / 3) + ')'; cx.beginPath(); cx.arc(X(s[0]), Y(s[1]), s[2], 0, 7); cx.fill(); });
        cx.strokeStyle = 'rgba(143,134,255,.6)'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(0, mid); cx.lineTo(W, mid); cx.stroke();
        cx.font = '600 12px Lexend, system-ui, sans-serif'; cx.textAlign = 'center';
        for (var k = 0; k < 12; k++) { var x = X(k * 30 + off); cx.strokeStyle = 'rgba(90,96,200,.8)'; cx.beginPath(); cx.moveTo(x, mid - 8); cx.lineTo(x, mid + 8); cx.stroke(); cx.fillStyle = vio; cx.fillText(signs[k], X(k * 30 + off + 15), mid + 22); }
        // opts.lines: break the stroke where a path wraps around the edge of the view
        lines.forEach(function (ln) {
          cx.save(); cx.globalAlpha = ln.opacity; cx.strokeStyle = ln.color; cx.lineWidth = ln.width > 1 ? 2 + ln.width * 1.5 : 1.5; cx.lineCap = cx.lineJoin = 'round'; cx.beginPath();
          var px = null; ln.pts.forEach(function (p) { var x = X(p[0]), y = Y(p[1]); if (px == null || Math.abs(x - px) > W / 2) cx.moveTo(x, y); else cx.lineTo(x, y); px = x; });
          cx.stroke(); cx.restore();
        });
        marks.forEach(function (m, j) { var x = X(m.lon), y = Y(m.lat || 0), r = m.big ? 9 : 6, g = cx.createRadialGradient(x, y, 0, x, y, r * 2.4); g.addColorStop(0, '#fff'); g.addColorStop(0.3, m.color || gold); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r * 2.4, 0, 7); cx.fill(); cx.fillStyle = m.color || gold; cx.font = '700 13px Lexend, system-ui, sans-serif'; cx.fillText(m.label, x, y - 14 - (j % 2) * 16); });
      }
      redraw = function () { if (!raf && !state.dead) raf = requestAnimationFrame(draw); };
      var ro = window.ResizeObserver ? new ResizeObserver(redraw) : null; if (ro) ro.observe(box); else window.addEventListener('resize', redraw);
      cleanup.push(function () { if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); else window.removeEventListener('resize', redraw); });
      redraw();
    }
    return api;
  }

  return { reduce: reduce, el: el, bars: bars, radar: radar, table: table, reveal: reveal, countUp: countUp, burst: burst, hero: hero, note: note, source: source, forFun: forFun, care: care, practice: practice, three: three, glb: glb, webgl: webgl, sky: sky, cssVar: cssVar, SIGNS: SIGNS };
})();
