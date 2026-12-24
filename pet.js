/* 🐾 Lab pet v3: a calm pixel-art companion that lives in its HABITAT.
   The habitat is a little yard at the very bottom of the steps page, and of other screens when they have room for it (on phones: only the
   steps page). No pet yet: only a small round button in the corner. It is fixed to the bottom edge of the window, with matching padding under the page (html.mm-hab), so labkit.fitPage counts it and nothing overlaps. Accessories show there too. No pet on the class screen,
   and no pet outside the lab pages.
   The pet walks slowly, stops to look around, plays with its accessories, points at the next step, cheers when the student gets it right,
   can be picked up and clicked, and goes to sleep (on its couch or bed if it has one) after a minute without any activity.
   One pet per lab: labkit.js hands this file the pet for the lab it is on. Accessories can be dragged around inside the habitat.
   Art: pet-art.js (built by build-pet-art.js from CC0 packs; nothing loads from outside servers).
   labkit.js drives it: MMPet.set(state, opts), MMPet.cheer(1 | 2), MMPet.say(text).
   The server decides what a student owns and when the egg may hatch (Code.gs: PETS, ACCS, hatch). */
(function () {
  'use strict';
  var D = document, W = window, ART = W.MMPetArt;
  if (!ART) { W.MMPet = null; return; }
  var PRICE = { c: 400, r: 700, l: 1200 };   // shop prices (Code.gs PET_PRICE is the one that counts)
  var GO = { walk: 'Walks', hop: 'Hops', crawl: 'Crawls', fly: 'Flutters', swim: 'Swims', float: 'Floats' };
  var CAN = { c: 'climbs', k: 'walks on ceilings', d: 'digs', s: 'swims', b: 'charges', t: 'grabs words with its tongue', h: 'hangs upside down', w: 'spins webs', p: 'perches', g: 'ground-pounds', v: 'vanishes', f: 'flutters' };
  var PETS = Object.keys(ART.sp).map(function (id) {
    var s = ART.sp[id];
    return { id: id, name: s.name, r: s.r, price: PRICE[s.r], go: s.go,
      does: [GO[s.go]].concat(s.can.split('').map(function (c) { return CAN[c]; }).filter(Boolean)).join(', '), home: id };
  });
  var PROPS = Object.keys(ART.props).map(function (id) { var p = ART.props[id]; return { id: id, name: p.name, price: p.p, use: p.use }; });
  var PBY = {}, RBY = {}; PETS.forEach(function (p) { PBY[p.id] = p; }); PROPS.forEach(function (p) { RBY[p.id] = p; });
  var RM = function () { return W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- pictures ---------- */
  /* ---------- pictures ---------- */
  var IMG = {};
  function img(k) { if (!IMG[k]) { IMG[k] = new Image(); IMG[k].src = ART.img[k]; } return IMG[k]; }
  // one animation frame: { im, sx, sy, sw, sh } (strip frames, frame lists, or a Kenney tile)
  function frameOf(a, i) {
    if (Array.isArray(a.s)) { var im = img(a.s[i % a.s.length]); return { im: im, sx: 0, sy: 0, sw: im.naturalWidth, sh: im.naturalHeight }; }
    var m = img(a.s), fw = a.w || m.naturalWidth, n = Math.max(1, Math.round(m.naturalWidth / fw));
    return { im: m, sx: (i % n) * fw, sy: 0, sw: fw, sh: m.naturalHeight };
  }
  function nFrames(a) { if (Array.isArray(a.s)) return a.s.length; var m = img(a.s); return a.w && m.naturalWidth ? Math.max(1, Math.round(m.naturalWidth / a.w)) : 1; }
  function tileFrame(n) { return { im: img(ART.tiles), sx: (n % 20) * 18, sy: Math.floor(n / 20) * 18, sw: 18, sh: 18 }; }
  // props drawn here in pixels (couch, pet bed, ball) and the egg
  var DRAWN = {};
  function pix(w, h, fn) { var c = D.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); fn(function (col, X, Y, ww, hh) { x.fillStyle = col; x.fillRect(X, Y, ww || 1, hh || 1); }); var i = new Image(); i.src = c.toDataURL(); i._w = w; i._h = h; return i; }
  function drawn(k) {
    if (DRAWN[k]) return DRAWN[k];
    if (k === 'couch') DRAWN[k] = pix(22, 13, function (r) { r('#6a3fb3', 3, 0, 16, 6); r('#8b5cf6', 4, 1, 14, 4); r('#6a3fb3', 0, 4, 4, 6); r('#6a3fb3', 18, 4, 4, 6); r('#a78bfa', 1, 5, 2, 2); r('#a78bfa', 19, 5, 2, 2); r('#7c4fd0', 3, 6, 16, 4); r('#c4b5fd', 4, 6, 7, 1); r('#c4b5fd', 11, 6, 7, 1); r('#4c2a8a', 0, 10, 22, 1); r('#3b2a1a', 1, 11, 2, 2); r('#3b2a1a', 19, 11, 2, 2); });
    else if (k === 'bed') DRAWN[k] = pix(20, 8, function (r) { r('#e2557a', 1, 2, 18, 5); r('#e2557a', 0, 3, 20, 3); r('#ff8fab', 3, 3, 14, 2); r('#ffd6e0', 4, 3, 12, 1); r('#b83b5e', 1, 7, 18, 1); });
    else if (k === 'ball') DRAWN[k] = pix(10, 10, function (r) { var C = ['#ff4d6d', '#ffd166', '#06d6a0', '#118ab2']; for (var y = 0; y < 10; y++) for (var x = 0; x < 10; x++) { var dx = x - 4.5, dy = y - 4.5; if (dx * dx + dy * dy <= 21) r(dx * dx + dy * dy < 3 ? '#fff' : C[Math.floor((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 2)) % 4], x, y); } r('#ffffffaa', 3, 2, 2, 1); });
    else if (k === 'pond') DRAWN[k] = pix(30, 9, function (r) { for (var y = 0; y < 9; y++) for (var x = 0; x < 30; x++) { var dx = (x - 14.5) / 15, dy = (y - 2) / 7; if (y >= 2 && dx * dx + dy * dy <= 1) r(dx * dx + dy * dy > .7 ? '#3f8f3a' : y < 4 ? '#7fd3ff' : '#2f8fd8', x, y); } r('#4aa3ff', 3, 2, 24, 1); r('#d6f3ff', 7, 3, 4, 1); r('#d6f3ff', 17, 4, 5, 1); r('#5fbf4a', 1, 1, 3, 2); r('#5fbf4a', 26, 1, 3, 2); });
    else if (k === 'egg') DRAWN[k] = pix(14, 17, function (r) { for (var y = 0; y < 17; y++) for (var x = 0; x < 14; x++) { var dx = (x - 6.5) / 6.6, dy = (y - 9) / (y < 9 ? 8.6 : 7.6); var d = dx * dx + dy * dy; if (d <= 1) r(d > .78 ? '#c8a46a' : (dx < -.25 && dy < -.1) ? '#fff8e6' : '#f4e3bf', x, y); } [[4, 5], [9, 8], [5, 11], [8, 3], [10, 12]].forEach(function (p) { r('#9cc5a1', p[0], p[1], 2, 1); }); });
    else if (k === 'cloud') DRAWN[k] = pix(22, 9, function (r) { for (var y = 0; y < 9; y++) for (var x = 0; x < 22; x++) { var a = Math.pow((x - 6) / 6, 2) + Math.pow((y - 5) / 4, 2), b = Math.pow((x - 13) / 7, 2) + Math.pow((y - 4) / 4.5, 2), c = Math.pow((x - 18) / 4, 2) + Math.pow((y - 6) / 3, 2); if (a <= 1 || b <= 1 || c <= 1) r(y > 6 ? '#cfe3f7' : '#ffffff', x, y); } r('#eaf4ff', 9, 1, 6, 1); });
    else if (k === 'chest') DRAWN[k] = pix(16, 12, function (r) { r('#6b3e1f', 0, 3, 16, 9); r('#a0612f', 1, 4, 14, 7); r('#7a4524', 0, 0, 16, 4); r('#b8743a', 1, 1, 14, 2); r('#ffd36b', 0, 4, 16, 1); r('#ffd36b', 2, 0, 1, 12); r('#ffd36b', 13, 0, 1, 12); r('#ffd36b', 7, 3, 2, 4); r('#8a5a10', 7, 5, 2, 1); r('#4a2a12', 0, 11, 16, 1); });
    else if (k === 'seaweed') DRAWN[k] = pix(12, 22, function (r) { [[3, '#2f9e5a', 0], [7, '#46c06f', 2], [10, '#24804a', 5]].forEach(function (q) { for (var y = q[2]; y < 22; y++) r(q[1], Math.round(q[0] + Math.sin((y + q[0]) / 3) * 1.5), y, 2, 1); }); });
    else if (k === 'coral') DRAWN[k] = pix(14, 13, function (r) { var C = '#ff6f91', L = '#ffb3c6'; r(C, 6, 2, 2, 9); r(C, 2, 4, 2, 6); r(C, 10, 3, 2, 7); r(C, 2, 8, 5, 2); r(C, 8, 7, 4, 2); r(L, 6, 1, 2, 1); r(L, 2, 3, 2, 1); r(L, 10, 2, 2, 1); r('#e0507a', 7, 3, 1, 8); r('#8a8fa8', 1, 11, 12, 2); r('#b3b8cc', 3, 11, 5, 1); });
    else if (k === 'castle') DRAWN[k] = pix(18, 15, function (r) { var S = '#e8c98a', D2 = '#c9a462'; r(S, 0, 4, 5, 11); r(S, 13, 4, 5, 11); r(S, 4, 7, 10, 8); [0, 2, 4, 13, 15, 17].forEach(function (x) { r(S, x, 2, 1, 2); }); [5, 8, 11].forEach(function (x) { r(S, x, 5, 2, 2); }); r(D2, 0, 14, 18, 1); r(D2, 4, 7, 1, 8); r(D2, 13, 7, 1, 8); r('#8a6a3a', 7, 10, 4, 5); r('#6b4a2b', 8, 0, 1, 7); r('#ff4d6d', 9, 0, 3, 2); r('#8a6a3a', 2, 7, 1, 2); r('#8a6a3a', 15, 7, 1, 2); });
    else if (k === 'tomb') DRAWN[k] = pix(12, 15, function (r) { r('#7d8597', 3, 0, 6, 1); r('#7d8597', 1, 1, 10, 13); r('#9aa3b5', 2, 1, 8, 12); r('#5c6373', 5, 3, 2, 7); r('#5c6373', 3, 5, 6, 2); r('#b7bfcf', 3, 2, 2, 1); r('#4a7d3a', 0, 13, 12, 2); r('#6fbf4a', 1, 13, 2, 1); r('#6fbf4a', 8, 13, 3, 1); });
    else if (k === 'pumpkin') DRAWN[k] = pix(14, 13, function (r) { r('#e8761c', 1, 4, 12, 8); r('#e8761c', 2, 3, 10, 10); r('#ff9a3c', 3, 4, 2, 7); r('#c95e10', 6, 3, 1, 10); r('#c95e10', 9, 3, 1, 10); r('#4a7d3a', 6, 0, 2, 3); r('#ffe066', 3, 6, 2, 2); r('#ffe066', 9, 6, 2, 2); r('#ffe066', 4, 9, 6, 1); r('#ffe066', 5, 10, 1, 1); r('#ffe066', 8, 10, 1, 1); r('#a84a08', 2, 12, 10, 1); });
    return DRAWN[k];
  }


  /* ---------- habitats: the scene behind the pet changes with the animal ---------- */
  // sea (fish), sky (birds, in the mountains), haunted (ghosts, slimes, bats, spiders), pond, forest, canyon (rocks, rhino), farm, meadow (everyone else)
  var HOME = { fish: 'sea', bluebird: 'sky', eagle: 'sky', fatbird: 'sky', sparrow: 'sky', ghost: 'haunted', wisp: 'haunted', fireskull: 'haunted', slime: 'haunted', bubblegum: 'haunted', bat: 'haunted', spider: 'haunted',
    frog: 'pond', duck: 'pond', turtle: 'pond', gator: 'pond', snail: 'pond', slug: 'pond', fox: 'forest', squirrel: 'forest', opossum: 'forest', chameleon: 'forest', stump: 'forest', mushroom: 'forest', beetle: 'forest', ant: 'forest', bee: 'forest',
    rhino: 'canyon', pebble: 'canyon', boulder: 'canyon', chicken: 'farm', pig: 'farm', bunny: 'farm', cat: 'farm', radish: 'farm', plant: 'farm', grasshopper: 'farm' };
  var HOME_NAME = { sea: 'Under the sea', sky: 'Up in the mountains', haunted: 'A haunted house', pond: 'The pond', forest: 'The forest', canyon: 'The canyon', farm: 'The farm', meadow: 'The meadow' };
  function homeOf(id) { return HOME[id] || 'meadow'; }
  function svg(body) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 60" width="240" height="60">' + body + '</svg>') + '")'; }
  function pines(c, y0, n, h) { var o = ''; for (var i = 0; i < n; i++) { var x = i * 240 / n + (i % 2) * 9, t = h - (i % 3) * 6; o += '<path d="M' + x + ' ' + (60 - t) + 'L' + (x - 9) + ' ' + (y0 - t * .35) + 'H' + (x - 4) + 'L' + (x - 12) + ' 60H' + (x + 12) + 'L' + (x + 4) + ' ' + (y0 - t * .35) + 'H' + (x + 9) + 'Z" fill="' + c + '"/>'; } return o; }
  var SKY_CLOUDS = 'radial-gradient(ellipse 22px 7px at 30px 18px,#fff 85%,transparent),radial-gradient(ellipse 14px 6px at 44px 14px,#fff 85%,transparent),radial-gradient(ellipse 18px 6px at 150px 30px,#ffffffcc 85%,transparent)';
  var TH = {
    meadow: { sky: 'linear-gradient(#9fd8ff,#e2f5ff)', sil: svg('<path d="M0 60V34Q40 16 80 30T160 28T240 34V60Z" fill="#a6dc84"/><path d="M0 60V44Q60 30 120 44T240 42V60Z" fill="#7cc45a"/>' + [20, 55, 95, 140, 175, 215].map(function (x, i) { return '<circle cx="' + x + '" cy="' + (50 + i % 2 * 4) + '" r="2" fill="' + ['#ff6f91', '#ffd36b', '#fff'][i % 3] + '"/>'; }).join('')), amb: SKY_CLOUDS, an: 'mmdrift 40s linear infinite' },
    sea: { sky: 'linear-gradient(100deg,transparent 30%,#ffffff12 34%,transparent 40%,transparent 60%,#ffffff10 64%,transparent 70%),linear-gradient(#2a86cf,#0c3d72)', sil: svg('<path d="M0 60V52Q20 44 40 52Q70 45 90 54Q130 46 160 53Q200 44 240 52V60Z" fill="#0a2d52"/>' + [[18, 22], [62, 30], [120, 18], [168, 26], [214, 20]].map(function (q) { return '<path d="M' + q[0] + ' 60Q' + (q[0] - 6) + ' ' + (60 - q[1] * .4) + ' ' + q[0] + ' ' + (60 - q[1] * .7) + 'T' + q[0] + ' ' + (60 - q[1] * 1.4) + '" stroke="#2f9e5a" stroke-width="3" fill="none"/>'; }).join('') + '<path d="M92 60V50M92 54L86 46M92 52L98 44" stroke="#ff6f91" stroke-width="3"/>'), amb: 'radial-gradient(circle at 20px 80px,#ffffffaa 1.5px,transparent 2.5px),radial-gradient(circle at 70px 50px,#ffffff88 2px,transparent 3px),radial-gradient(circle at 100px 20px,#ffffff77 1.5px,transparent 2.5px)', size: '120px 92px', an: 'mmrise 6s linear infinite',
      floor: '#f2dca6,#e6c886,#d4b06a,#a8844a' },
    sky: { sky: 'linear-gradient(#5fb2f0,#c4e8ff)', sil: svg('<path d="M0 60V40L30 18L50 32L80 6L110 30L130 20L160 38L190 10L220 30L240 22V60Z" fill="#9ab3d1"/><path d="M80 6L72 14L77 13L80 16L84 13L88 14ZM190 10L182 18L187 17L190 20L194 17L198 18Z" fill="#fff"/><path d="M0 60V48L40 34L70 46L110 36L150 50L190 38L240 48V60Z" fill="#6f8f7a"/>'), amb: SKY_CLOUDS, an: 'mmdrift 30s linear infinite',
      floor: '#c8d0c8,#9aa39a,#7f887f,#5f665f' },
    haunted: { sky: 'radial-gradient(circle at 86% 26%,#fff6c8 7px,#fff6c855 10px,transparent 15px),linear-gradient(#140c2e,#3a2160)', sil: svg('<path d="M0 60V50Q60 40 120 50T240 50V60Z" fill="#24163f"/>' + [80, 104, 222].map(function (x) { return '<path d="M' + x + ' 60V49Q' + (x + 5) + ' 43 ' + (x + 10) + ' 49V60Z" fill="#4a3f66"/>'; }).join('')), mark: svg('<path d="M155 60V30H150L175 12L200 30H195V60ZM185 60V18H183L190 6L197 18H195V60Z" fill="#1a1030"/><rect x="162" y="38" width="6" height="6" fill="#ffd36b"/><rect x="179" y="38" width="5" height="6" fill="#ffd36b"/><rect x="188" y="23" width="4" height="5" fill="#ffd36b"/><rect x="170" y="48" width="7" height="12" fill="#0b0618"/><path d="M40 60V36M40 44L30 34M40 40L50 30M30 34L26 36M50 30L55 32" stroke="#1a1030" stroke-width="3" fill="none"/>'), amb: 'radial-gradient(circle at 20px 12px,#fff 1px,transparent 1.5px),radial-gradient(circle at 75px 30px,#fff 1px,transparent 1.5px),radial-gradient(circle at 130px 8px,#fff 1px,transparent 1.5px),radial-gradient(circle at 60px 62px,#d9ff6b 1.5px,transparent 3px)', size: '180px 92px', an: 'mmtw 3s ease-in-out infinite',
      floor: '#5c4a7a,#3b2a4a,#2e2040,#1a1030' },
    pond: { sky: 'linear-gradient(#a8e0ff,#e4f7ff)', sil: svg('<path d="M0 60V46Q50 36 100 46T240 44V60Z" fill="#9ed37e"/>' + [12, 26, 34, 88, 150, 160, 205, 222].map(function (x, i) { var t = 24 + i % 3 * 6; return '<path d="M' + x + ' 60V' + (60 - t) + '" stroke="#4a8f3a" stroke-width="2"/>' + (i % 2 ? '<rect x="' + (x - 2) + '" y="' + (60 - t - 2) + '" width="4" height="8" rx="2" fill="#7a4a2a"/>' : ''); }).join('')),
      floor: '#8fd26a,#4aa3ff,#2f8fd8,#1d6fb0' },
    forest: { sky: 'linear-gradient(#9fd6c8,#e4f6e8)', sil: svg(pines('#5f9e78', 44, 9, 40) + pines('#2f6e4a', 52, 7, 30)), amb: 'radial-gradient(circle at 30px 40px,#fff59a 1.5px,transparent 3px),radial-gradient(circle at 110px 60px,#fff59a 1.5px,transparent 3px)', size: '160px 92px', an: 'mmtw 4s ease-in-out infinite',
      floor: '#8fd26a,#4a8f3a,#3d7a30,#6b4a2b' },
    canyon: { sky: 'linear-gradient(#ffb36b,#ffe2b8)', sil: svg('<path d="M0 60V26H12L16 22H54L60 32H78V60ZM150 60V30H160L166 18H206L212 28H240V60Z" fill="#e08a52"/><path d="M0 60V46H40L46 40H90L100 50H140V60ZM180 60V44L200 42L210 48H240V60Z" fill="#b8613a"/><path d="M120 60V40M120 48H114V43M120 46H126V41" stroke="#3f8a4a" stroke-width="4" fill="none" stroke-linecap="round"/>'),
      floor: '#f0b070,#d9894a,#c47438,#8a4a20' },
    farm: { sky: 'linear-gradient(#a8dcff,#e8f7ff)', sil: svg('<path d="M0 60V44Q60 32 120 44T240 42V60Z" fill="#9ed37e"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<rect x="' + (i * 18 + 4) + '" y="44" width="3" height="16" fill="#c89a62"/>'; }).join('') + '<rect x="0" y="47" width="140" height="2" fill="#c89a62"/><rect x="0" y="53" width="140" height="2" fill="#c89a62"/>'), mark: svg('<path d="M165 60V28L185 12L205 28V60Z" fill="#c0392b"/><path d="M160 30L185 9L210 30" stroke="#7a2418" stroke-width="4" fill="none"/><rect x="178" y="42" width="14" height="18" fill="#f4e3bf"/><path d="M178 42L192 60M192 42L178 60" stroke="#c0392b" stroke-width="2"/>'), amb: SKY_CLOUDS, an: 'mmdrift 45s linear infinite' }
  };
  function themeCss() {
    return Object.keys(TH).map(function (k) {
      var t = TH[k], sel = '.mmhab[data-th=' + k + '] ', f = t.floor ? t.floor.split(',') : null;
      return sel + '.mmhab-bg{background:' + t.sky + '}' + sel + '.mmhab-bg::before{background-image:' + (t.mark ? t.mark + ',' : '') + t.sil + (t.mark ? ';background-repeat:no-repeat,repeat-x;background-position:62% 100%,0 100%' : '') + '}' +
        (t.amb ? sel + '.mmhab-bg::after{background:' + t.amb + ';background-size:' + (t.size || '240px 92px') + ';animation:' + t.an + '}' : '') +
        (f ? sel + '.mmhab-floor{border-top-color:' + f[0] + ';background:repeating-linear-gradient(90deg,' + f[1] + ' 0 4px,' + f[2] + ' 4px 8px);box-shadow:0 2px 0 ' + f[3] + '}' : '');
    }).join('');
  }

  /* ---------- look ---------- */
  var HH = 92;            // habitat height (px). The space above "More practice" is reserved to this height.
  var CSS = '.mmhab{position:absolute;z-index:6;height:' + HH + 'px;pointer-events:none;user-select:none;-webkit-user-select:none}' +
    '.mmhab.bottom{position:fixed;left:50%;bottom:0;translate:-50% 0;width:min(1100px,calc(100% - 32px))}' +
    'html.mm-hab{padding-bottom:' + (HH + 4) + 'px!important}' +   /* room under the page, so the fixed habitat never covers content and fitPage counts it */
    '.mmhab.off{display:none}' +
    '.mmhab-floor{position:absolute;left:0;right:0;bottom:0;height:7px;border-top:2px solid #8fd26a;background:repeating-linear-gradient(90deg,#5fb34a 0 4px,#4a9a3a 4px 8px);box-shadow:0 2px 0 #6b4a2b;border-radius:2px;opacity:.9}' +
    '@media(max-width:700px){body{padding-bottom:64px}}' +   // phones: the last answers can scroll up above the fixed pet button
    /* no pet yet: only a round button in the corner */
    '.mmhab.bottom.empty{left:12px;bottom:12px;translate:none;width:44px;height:44px}.mmhab.empty>:not(.mmhab-pick){display:none!important}' +
    '.mmhab-pick{position:absolute;inset:0;pointer-events:auto;cursor:pointer;border:1.5px dashed var(--line,#5b60b8);background:var(--field,#24286b);color:var(--ink,#fff);border-radius:50%;font:20px/1 system-ui,sans-serif;padding:0;min-width:0;min-height:0}' +
    '.mmpet{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;will-change:transform}' +
    '.mmpet canvas{position:absolute;pointer-events:auto;cursor:grab;touch-action:none;image-rendering:pixelated;filter:drop-shadow(0 2px 1px rgb(0 0 0/.35))}' +
    '.mmpet.drag canvas{cursor:grabbing}.mmpet.ghosty canvas{opacity:.75}' +
    '.mmpfx{position:absolute;pointer-events:none;image-rendering:pixelated;font:700 16px system-ui,sans-serif;animation:mmpfx 1.1s ease-out forwards;z-index:4}' +
    '@keyframes mmpfx{from{opacity:1;translate:0 0}to{opacity:0;translate:var(--dx,0) var(--dy,-60px)}}' +
    '.mmprop{position:absolute;left:0;top:0;pointer-events:auto;cursor:grab;touch-action:none;image-rendering:pixelated;will-change:transform}.mmprop.drag{cursor:grabbing;z-index:5;filter:drop-shadow(0 6px 4px rgb(0 0 0/.35))}' +
    '.mmprop-name{position:absolute;left:50%;top:-14px;translate:-50% 0;font:800 10px Lexend,system-ui,sans-serif;color:#fff;text-shadow:0 1px 2px #000,0 0 2px #000;white-space:nowrap;pointer-events:none}' +
    '.mm-point{outline:3px solid var(--gold,#FFD36B)!important;outline-offset:3px;animation:mmpoint 1s ease-in-out 3}@keyframes mmpoint{50%{outline-offset:8px;outline-color:transparent}}' +
    /* the egg */
    '.mmegg{position:absolute;left:18px;bottom:6px;width:44px;height:54px;cursor:pointer;z-index:5;border:0;padding:0;background:none;min-height:0;box-shadow:none;pointer-events:auto;transform-origin:50% 95%}' +
    '.mmegg img{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;filter:drop-shadow(0 3px 2px rgb(0 0 0/.4))}' +
    '.mmegg svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}' +
    '.mmegg.w1{animation:mmewob 5s ease-in-out infinite}.mmegg.w2{animation:mmewob 3s ease-in-out infinite}.mmegg.w3{animation:mmewob 1.6s ease-in-out infinite}' +
    '@keyframes mmewob{0%,82%,100%{rotate:0}86%{rotate:-9deg}90%{rotate:8deg}94%{rotate:-5deg}97%{rotate:3deg}}' +
    '.mmegg.ready{animation:mmewob 1s ease-in-out infinite}.mmegg.ready img{filter:drop-shadow(0 0 8px #ffd36b) drop-shadow(0 3px 2px rgb(0 0 0/.4))}' +
    '.mmegg-tag{position:absolute;left:calc(100% + 6px);top:50%;translate:0 -50%;white-space:nowrap;font:800 12px Lexend,system-ui,sans-serif;color:var(--gold,#FFD36B);text-shadow:0 1px 4px rgb(0 0 0/.6);pointer-events:none}' +
    '.mmegg-bar{position:absolute;left:10%;right:10%;bottom:-9px;height:4px;border-radius:9px;background:rgb(255 255 255/.18);overflow:hidden}.mmegg-bar i{display:block;height:100%;background:linear-gradient(90deg,#7c6cf6,#ffd36b)}' +
    '.mmegg.shake{animation:mmeshake .09s linear infinite}@keyframes mmeshake{0%{translate:-2px 0;rotate:-6deg}50%{translate:2px 0;rotate:6deg}100%{translate:-2px 0;rotate:-6deg}}' +
    '.mmhatch-top{position:fixed;z-index:2147483001;pointer-events:none;image-rendering:pixelated;animation:mmetop 1.1s cubic-bezier(.2,.7,.3,1) forwards}@keyframes mmetop{to{translate:var(--dx,30px) -110px;rotate:220deg;opacity:0}}' +
    '.mmhatch-bot{position:fixed;z-index:2147483001;pointer-events:none;image-rendering:pixelated;animation:mmebot 1.4s ease-in forwards}@keyframes mmebot{60%{opacity:1}to{opacity:0;translate:0 6px}}' +
    '.mmthumb{display:inline-block;image-rendering:pixelated;background-repeat:no-repeat;animation:mmthumb var(--t,1s) steps(var(--n,1)) infinite}@keyframes mmthumb{to{background-position-x:var(--x1,0)}}' +
    /* the little controls (ball, read aloud, voice, personality) and the personality picker */
    '.mmctl{position:absolute;right:2px;top:0;display:flex;gap:3px;pointer-events:auto;z-index:8;opacity:.6;transition:opacity .15s}.mmctl:hover,.mmctl:focus-within{opacity:1}' +
    '.mmctl button{width:30px;height:30px;min-width:0;min-height:0;padding:0;border-radius:9px;border:1px solid var(--line,#5b60b8);background:var(--field,#24286b);color:var(--ink,#fff);font-size:15px;line-height:1;cursor:pointer;box-shadow:none}' +
    '.mmpers{position:absolute;right:2px;top:34px;width:230px;max-width:calc(100vw - 24px);z-index:9;pointer-events:auto;background:var(--card,#1c1f55);color:var(--ink,#fff);border:1px solid var(--line,#5b60b8);border-radius:14px;padding:6px;box-shadow:0 10px 30px rgb(0 0 0/.45);display:grid;gap:4px}' +
    '.mmpers button{display:flex;gap:8px;align-items:center;text-align:left;min-height:40px;padding:5px 8px;border-radius:10px;border:2px solid transparent;background:transparent;color:inherit;font:600 12px/1.25 Lexend,system-ui,sans-serif;cursor:pointer}.mmpers button b{display:block;font-size:13px}' +
    '.mmpers button[aria-pressed="true"]{border-color:var(--accent,#7C6CF6);background:var(--field,#24286b)}.mmpers .e{font-size:20px}' +
    '.mmball{position:absolute;left:0;top:0;width:20px;height:20px;image-rendering:pixelated;pointer-events:none;z-index:4;will-change:transform}' +
    /* the scene behind the pet (see TH): sky, a silhouette strip along the floor, and a drifting layer (clouds, bubbles, stars) */
    '.mmhab-bg{position:absolute;inset:0;border-radius:16px 16px 0 0;overflow:hidden;pointer-events:none;-webkit-mask-image:linear-gradient(to top,#000 72%,transparent);mask-image:linear-gradient(to top,#000 72%,transparent)}' +
    '.mmhab-bg::before{content:"";position:absolute;left:0;right:0;bottom:6px;height:60px;background-repeat:repeat-x;background-position:0 100%;background-size:240px 60px}' +
    '.mmhab-bg::after{content:"";position:absolute;inset:0 0 -92px -240px;background-repeat:repeat;will-change:transform}' +   // one tile bigger than the strip: it slides (transform), so nothing repaints
    '.mmhab.still .mmhab-bg::after,.mmhab.still .mmhab-wx::before,.mmhab.still .mmhab-wx::after{animation-play-state:paused!important}' +   // steps and games: the weather holds still
    '@keyframes mmdrift{to{transform:translateX(240px)}}@keyframes mmrise{to{transform:translateY(-92px)}}@keyframes mmtw{50%{opacity:.3}}' +
    themeCss() +
    '.mmhab.mmmini{position:relative;display:block;width:100%;height:64px;z-index:auto;border-radius:12px;overflow:hidden}.mmhab.mmmini .mmhab-bg{border-radius:0;-webkit-mask-image:none;mask-image:none}' +
    '.mmstat{position:absolute;left:4px;top:2px;display:flex;align-items:center;gap:4px;z-index:8;pointer-events:auto;cursor:default;font:700 11px/1 Lexend,system-ui,sans-serif;color:#fff;background:rgb(0 0 0/.35);border-radius:999px;padding:3px 8px;opacity:.8}' +
    '.mmstat i{display:block;width:40px;height:5px;border-radius:9px;background:rgb(255 255 255/.25);overflow:hidden}.mmstat i b{display:block;height:100%;background:linear-gradient(90deg,#ff6f91,#ffd36b)}' +
    '.mmweb{position:absolute;left:0;top:0;width:1px;background:rgb(255 255 255/.7);pointer-events:none;z-index:3}' +
    '.mmvis{position:absolute;left:0;top:0;image-rendering:pixelated;pointer-events:auto;filter:drop-shadow(0 2px 1px rgb(0 0 0/.3));z-index:3}' +
    '.mmhab-wx{position:absolute;inset:0;border-radius:16px 16px 0 0;overflow:hidden;pointer-events:none;z-index:2}.mmhab-wx::before,.mmhab-wx::after{content:"";position:absolute;inset:-92px 0 0 -60px;background-repeat:repeat;will-change:transform}' +
    '.mmhab[data-wx=snow] .mmhab-wx::before{background-image:radial-gradient(circle at 20px 10px,#fff 1.4px,transparent 2px),radial-gradient(circle at 80px 40px,#fff 1.6px,transparent 2.2px),radial-gradient(circle at 120px 70px,#fff 1.2px,transparent 1.8px);background-size:140px 92px;animation:mmfall 8s linear infinite}' +
    '.mmhab[data-wx=snow] .mmhab-wx::after{background-image:radial-gradient(circle at 40px 30px,#ffffffcc 1px,transparent 1.5px),radial-gradient(circle at 70px 80px,#ffffffcc 1px,transparent 1.5px);background-size:90px 92px;animation:mmfall 13s linear infinite}' +
    '.mmhab[data-wx=snow] .mmhab-floor{border-top:3px solid #f4f8ff}' +
    '.mmhab[data-wx=rain] .mmhab-wx::before{background-image:radial-gradient(1px 6px at 20px 10px,#d6ecffcc 60%,transparent),radial-gradient(1px 6px at 55px 50px,#d6ecffcc 60%,transparent),radial-gradient(1px 5px at 90px 30px,#d6ecffaa 60%,transparent);background-size:110px 92px;transform:skewX(-10deg);animation:mmrain .8s linear infinite}' +
    '.mmhab[data-wx=rain] .mmhab-bg{filter:brightness(.82) saturate(.8)}' +
    '.mmhab[data-wx=leaves] .mmhab-wx::before{background-image:radial-gradient(3px 2px at 20px 10px,#e8761c 80%,transparent),radial-gradient(3px 2px at 90px 50px,#c0392b 80%,transparent),radial-gradient(3px 2px at 140px 20px,#ffb347 80%,transparent);background-size:180px 92px;animation:mmleaf 11s linear infinite}' +
    '.mmhab[data-wx=petals] .mmhab-wx::before{background-image:radial-gradient(3px 2px at 30px 20px,#ffc2d6 80%,transparent),radial-gradient(3px 2px at 110px 60px,#fff0f5 80%,transparent);background-size:160px 92px;animation:mmleaf 12s linear infinite}' +
    '.mmhab.night .mmhab-bg{filter:brightness(.6) saturate(.85)}' +
    '@keyframes mmfall{to{transform:translateY(92px)}}@keyframes mmrain{to{transform:skewX(-10deg) translateY(92px)}}@keyframes mmleaf{to{transform:translate(60px,92px)}}' +
    '@media (prefers-reduced-motion:reduce){.mmegg,.mmthumb,.mm-point,.mmhab-bg::after,.mmhab-wx::before,.mmhab-wx::after{animation:none!important}}';

  /* ---------- state ---------- */
  var st = null, opt = {}, lab = '', hab = null, floorEl = null, pickBtn = null, pet = null, cv = null, cx = null, bub = null, egg = null, raf = 0, last = 0;
  var sp = null, spd = null, H = 48, K = 1;       // the animal, its art, height on screen, pixel scale
  var props = [], mode = 'off', box = { w: 300 }, lastLay = 0, lastSay = 0, lastPoint = 0, greeted = false, hidden = false;
  // P: the pet. x = centre across the habitat, alt = height above the floor; mode: idle walk rest air cheer; face: 1 right, -1 left
  var P = { x: 120, alt: 0, vy: 0, face: 1, mode: 'idle', until: 0, anim: 'idle', fi: 0, ft: 0, tx: 0, on: null, then: null, flip: 0, hop: 0, up: 0, web: 0, perch: 0, vt: 0, vthen: null, hthen: null, lowG: 0, pound: 0, stage: -1 };
  var webEl = null, statEl = null, wxEl = null, vis = null, nextVisit = 0;
  var lastInput = Date.now(), dragging = false, G = 900;
  var T = null, ball = null, ctl = null, pop = null, streak = 0, lastRight = 0, lastNudge = 0, lastReact = 0, lastField = null;
  var IDLE_MS = 60000;      // a minute without any activity: time for a nap

  function css() { if (D.getElementById('mmPetCss')) return; Object.keys(ART.img).forEach(img); var s = D.createElement('style'); s.id = 'mmPetCss'; s.textContent = CSS; D.head.appendChild(s); }
  function has(c) { return spd && spd.can.indexOf(c) >= 0; }
  function flyer() { return spd && (spd.go === 'fly' || spd.go === 'float' || spd.go === 'swim'); }
  function speed() { var g = spd ? spd.go : 'walk'; return (g === 'crawl' ? 14 : g === 'hop' ? 28 : g === 'fly' ? 36 : g === 'float' || g === 'swim' ? 28 : 32) * ((spd && spd.speed) || 1) * (P.rush === 2 ? 2.4 : P.rush ? 4.5 : 1) * (mood() === 'sad' ? .6 : 1); }
  function Wh() { return Math.max(60, box.w); }

  /* ---------- where the habitat goes ---------- */
  // The More practice button (details#more) has free space to its right on every lab. The habitat fills that space and
  // stays on the button's line however the page grows. No button on screen (inside a step or an activity): bottom of the page.
  function suppressed() {
    var pj = D.getElementById('proj');
    return !!(D.body.classList.contains('bigscreen') || (pj && pj.classList.contains('on')) || D.fullscreenElement || D.documentElement.classList.contains('mm-class-screen'));
  }
  function zf() { return parseFloat(D.documentElement.style.zoom) || 1; }   // labkit.fitPage zoom: getBoundingClientRect is zoomed, CSS px are not
  function moreEl() { var m = D.getElementById('more'); return m && m.isConnected ? m : null; }
  function atHome() { if (lab === 'map-lab') return false; var m = moreEl() || D.querySelector('details.more'); return !!m && m.getClientRects().length > 0; }   // More practice is only on the steps page (Map Lab shows it all the time)
  function typing() { var a = D.activeElement; return !!a && (a.isContentEditable || /^(TEXTAREA|SELECT)$/.test(a.tagName) || (a.tagName === 'INPUT' && !/^(checkbox|radio|range|button)$/.test(a.type))); }
  // is there free space at the bottom of the window? The habitat (or the corner button) never sits on top of a lab's buttons.
  var tight = '';   // the page that had no room, so it is not measured again until it changes
  function room() {
    var R = D.documentElement, m = D.querySelector('main') || D.body, sig = [m.offsetHeight, innerWidth, innerHeight, R.style.zoom, st.sp].join();
    if (sig === tight) return false;
    var ok;
    if (st.sp) { R.classList.add('mm-hab'); ok = R.scrollHeight <= innerHeight + 1; }
    else ok = m.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(m).paddingBottom) || 0) * zf() <= innerHeight - 60;
    tight = ok ? '' : sig; return ok;
  }
  function layout(force) {
    var now = performance.now(); if (!force && now - lastLay < 200) return; lastLay = now;
    if (!hab) return;
    var home = atHome(), off = !st || suppressed() || (innerWidth <= 700 && (!home || typing()));   // phones: the pet stays on the steps page
    if (!off && innerWidth > 700) off = !room();
    hab.classList.toggle('off', off); hab.classList.toggle('still', !home); D.documentElement.classList.toggle('mm-hab', !off && !!st.sp);
    if (off) return;
    // always the very bottom of the page, last in the document flow (labkit.fitPage counts its height, so pages still fit one screen)
    var m = moreEl(); if (m) m.classList.remove('mm-hab-host');
    if (hab.parentNode !== D.body || !hab.classList.contains('bottom')) D.body.appendChild(hab);
    hab.classList.add('bottom'); hab.style.cssText = st.sp ? '' : 'width:' + 44 / zf() + 'px;height:' + 44 / zf() + 'px';
    box.w = (hab.getBoundingClientRect().width / zf()) || 300;
    if (mode !== 'bottom') { mode = 'bottom'; showProps(true); }
    if (D.body.lastElementChild !== hab) D.body.appendChild(hab);   // keep it last on the page
  }
  function showProps(on) { props.forEach(function (p) { if (p.el) p.el.style.display = on ? '' : 'none'; }); }

  /* ---------- the egg (lives in the habitat) ---------- */
  function cracks(p) {
    var paths = ['M24 12 L21 18 L26 22 L22 28', 'M27 28 L32 32 L29 37 L35 41', 'M17 34 L12 38 L16 43 L11 48', 'M30 16 L35 20 L33 25 L38 28 L36 33', 'M15 20 L19 25 L14 29'];
    var n = Math.min(paths.length, Math.floor(p * 5.2));
    return '<svg viewBox="0 0 48 58" aria-hidden="true">' + paths.slice(0, n).map(function (d) { return '<path d="' + d + '" fill="none" stroke="#4a2f14" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter"/>'; }).join('') + '</svg>';
  }
  function drawEgg() {
    if (!st || !st.sp || st.hatched || !hab) { if (egg) { egg.remove(); egg = null; } return; }
    if (!egg) {
      egg = D.createElement('button'); egg.type = 'button'; egg.className = 'mmegg';
      egg.onclick = function () { lastInput = Date.now(); if (st && st.prog >= 1 && opt.onHatch) opt.onHatch(st.sp); else if (opt.onOpen) opt.onOpen(); };
      hab.appendChild(egg);
    }
    var p = clamp(st.prog || 0, 0, 1), ready = p >= 1, pd = PBY[st.sp] || {};
    egg.className = 'mmegg ' + (ready ? 'ready' : p > .66 ? 'w3' : p > .33 ? 'w2' : 'w1');
    egg.setAttribute('aria-label', ready ? 'Your egg is ready. Tap to hatch it!' : 'Your ' + (pd.name || 'pet') + ' egg is ' + Math.round(p * 100) + '% ready');
    egg.title = ready ? 'Tap to hatch!' : 'Hatching: ' + Math.round(p * 100) + '%. Keep earning points. Eggs need points and a day.';
    egg.innerHTML = '<img src="' + drawn('egg').src + '" alt="">' + cracks(p) + (ready ? '<span class="mmegg-tag">Tap to hatch! ✨</span>' : '<span class="mmegg-bar"><i style="width:' + Math.round(p * 100) + '%"></i></span>');
  }
  function hatchAnim(done) {
    if (!egg) { done(); return; }
    egg.classList.add('shake');
    setTimeout(function () {
      var r = egg.getBoundingClientRect(), src = drawn('egg').src;
      [['mmhatch-top', 'polygon(0 0,100% 0,100% 46%,82% 52%,66% 42%,50% 54%,34% 43%,18% 53%,0 45%)'], ['mmhatch-bot', 'polygon(0 45%,18% 53%,34% 43%,50% 54%,66% 42%,82% 52%,100% 46%,100% 100%,0 100%)']].forEach(function (k, i) {
        var im = D.createElement('img'); im.src = src; im.className = k[0]; im.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;clip-path:' + k[1] + ';--dx:' + (i ? 0 : 40) + 'px';
        D.body.appendChild(im); setTimeout(function () { im.remove(); }, 1500);
      });
      egg.remove(); egg = null;
      done(r);
    }, RM() ? 0 : 1100);
  }

  /* ---------- drawing the pet ---------- */
  function A(name) { var a = spd.a; return a[name] || (name === 'run' && a.move) || (name === 'fall' && (a.jump || a.idle)) || (name === 'jump' && (a.fall || a.idle)) || (name === 'crouch' && a.idle) || a.move || a.idle; }
  function setAnim(name, restart) { if (P.anim !== name || restart) { P.anim = name; P.fi = 0; P.ft = 0; } }
  function drawFrame(dt) {
    if (!cv || !spd) return;
    var a = A(P.anim), fps = a.fps * (P.mode === 'rest' ? .3 : .8), n = nFrames(a);
    if (!RM()) { P.ft += dt; if (P.ft > 1 / fps) { P.ft = 0; P.fi++; if (!a.loop && P.fi >= n) P.fi = n - 1; } }
    var f = frameOf(a, a.loop ? P.fi % n : Math.min(P.fi, n - 1));
    if (!f.im.complete || !f.sw) return;
    var w = Math.round(f.sw * K), h = Math.round(f.sh * K), dpr = Math.min(2, W.devicePixelRatio || 1);
    if (cv.width !== w * dpr || cv.height !== h * dpr) { cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; cx = cv.getContext('2d'); }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.imageSmoothingEnabled = false; cx.clearRect(0, 0, w, h);
    cx.drawImage(f.im, f.sx, f.sy, f.sw, f.sh, 0, 0, w, h);
    var ax = spd.ax || .5, mirror = spd.f !== 0 && P.face !== spd.f;
    cv.style.left = (-(mirror ? 1 - ax : ax) * w) + 'px'; cv.style.top = (-h) + 'px'; cv.style.transform = mirror ? 'scaleX(-1)' : '';
    if (bub) bub.style.bottom = (h + 8) + 'px';
  }
  function place() {
    if (!pet) return;
    var fy = HH - 4;   // the floor line inside the habitat
    pet.style.transform = 'translate(' + P.x.toFixed(1) + 'px,' + (fy - P.alt).toFixed(1) + 'px) rotate(' + (P.flip || 0) + 'deg)' + (P.up ? ' scaleY(-1)' : '');
    if (webEl) { var top = P.alt + H * .8; webEl.style.display = P.web ? '' : 'none'; webEl.style.transform = 'translate(' + P.x.toFixed(1) + 'px,0)'; webEl.style.height = Math.max(0, fy - top) + 'px'; }
  }
  // stop any climb, hang, web, perch or dig in progress (before a drag, a cheer, a walk to the page)
  function resetPose() { if (P.up) P.alt = HH - 4 - H; P.up = 0; P.web = 0; P.perch = 0; P.vthen = null; P.hthen = null; P.lowG = 0; P.pound = 0; if (P.alt < 0) P.alt = 0; }
  // the pet never talks (teacher's rule): no speech bubbles, no audio. Kept as an empty function so old callers still work.
  function say() {}
  // a little effect: an animation from the art (dust, confetti, poof, sparkle, coin) or an emoji. x/y are habitat coordinates.
  function fx(what, x, y, dx, dy, k) {
    if (RM() || !hab) return;
    var e;
    if (ART.fx[what]) {
      var a = ART.fx[what], n = nFrames(a), f = frameOf(a, 0), s = k || 2;
      e = D.createElement('span'); e.className = 'mmpfx';
      e.style.cssText = 'width:' + f.sw * s + 'px;height:' + f.sh * s + 'px;background:url(' + f.im.src + ') 0 0/' + (f.im.naturalWidth * s) + 'px ' + (f.sh * s) + 'px no-repeat;left:' + (x - f.sw * s / 2) + 'px;top:' + (y - f.sh * s / 2) + 'px';
      if (n > 1) { var i = 0, iv = setInterval(function () { i++; if (i >= n) { clearInterval(iv); return; } e.style.backgroundPosition = (-i * f.sw * s) + 'px 0'; }, 1000 / a.fps); }
    } else { e = D.createElement('span'); e.className = 'mmpfx'; e.textContent = what; e.style.left = (x - 8) + 'px'; e.style.top = (y - 10) + 'px'; }
    e.style.setProperty('--dx', (dx || 0) + 'px'); e.style.setProperty('--dy', (dy == null ? -50 : dy) + 'px');
    hab.appendChild(e); setTimeout(function () { e.remove(); }, 1200);
  }
  function petY() { return HH - 4 - P.alt; }

  /* ---------- accessories: set out in the habitat, drag them where you like ---------- */
  function posKey() { return 'mmPetHab.' + lab; }
  function savedPos() { try { return JSON.parse(get(posKey()) || '{}'); } catch (e) { return {}; } }
  function offKey() { return 'mmPetPropsOff.' + lab; }
  function propsOff() { try { return JSON.parse(get(offKey()) || '[]'); } catch (e) { return []; } }
  function propSize(p) {
    var d = p.def;
    if (d.draw) { var im = drawn(d.draw); return [im._w * 3, im._h * 3]; }
    if (d.k != null) return d.use === 'ladder' || d.kb != null ? [36, 72] : [36, 36];
    var f = frameOf(d.a.idle, 0); return [Math.min(80, f.sw * 2), Math.min(70, f.sh * 2)];
  }
  function mkProp(p) {
    var s = propSize(p); p.w = s[0]; p.h = Math.min(s[1], HH - 12);
    p.el = D.createElement('div'); p.el.className = 'mmprop';
    p.cv = D.createElement('canvas'); p.cv.width = p.w; p.cv.height = s[1]; p.cv.style.width = p.w + 'px'; p.cv.style.height = s[1] + 'px'; p.el.appendChild(p.cv);
    if (p.def.use === 'sign') { p.lab = D.createElement('span'); p.lab.className = 'mmprop-name'; p.el.appendChild(p.lab); }
    p.el.title = p.def.name + ' · drag me to move me';
    p.fi = 0; p.ft = 0; p.ex = p.def.use === 'food' ? -Math.round(p.h * .3) : 0;   // fruit art has empty space under it
    if (!p.free && (p.def.use === 'ledge' || p.def.use === 'coin')) p.alt = 44;
    hab.appendChild(p.el); wireProp(p);
    
  }
  function syncProps() {
    var want = ((st && st.props) || []).filter(function (id) { return ART.props[id] && propsOff().indexOf(id) < 0; });
    props = props.filter(function (p) { if (want.indexOf(p.id) < 0) { if (p.el) p.el.remove(); if (P.on === p) P.on = null; return false; } return true; });
    var sv = savedPos(), n0 = props.length;
    want.forEach(function (pid, i) {
      if (props.some(function (p) { return p.id === pid; })) return;
      var p = { id: pid, def: ART.props[pid] }; p.def.name = p.def.name || pid;
      var s = sv[pid]; p.fx = s ? s[0] : (i + .5) / Math.max(want.length, 1) * .8 + .15; p.alt = s ? s[1] : 0; p.free = !!s;
      props.push(p);
    });
    if (hab) props.forEach(function (p) { if (!p.el) mkProp(p); });
  }
  function saved(l) { if (W.MMPet && typeof W.MMPet.onSave === 'function') W.MMPet.onSave(l, W.MMPet.layout(l)); }
  function savePos() { var o = savedPos(); props.forEach(function (p) { o[p.id] = [+p.fx.toFixed(3), Math.round(p.alt)]; }); put(posKey(), JSON.stringify(o)); saved(lab); }
  function propX(p) { return clamp(p.fx * Wh(), p.w / 2 + 2, Wh() - p.w / 2 - 2); }
  function drawProps(dt, now) {
    props.forEach(function (p) {
      if (!p.el) return;
      if (p.lab) p.lab.textContent = (st && st.name) || (PBY[st && st.sp] || {}).name || '';
      if (p.gone && now > p.gone) { p.gone = 0; fx('sparkle', propX(p), HH - 20, 0, -10, 1.5); }
      if (p.roll) {   // a kicked ball rolls and slows down
        p.fx += p.roll * dt / Wh(); p.roll *= Math.pow(.25, dt); p.spin = (p.spin || 0) + p.roll * dt * 4;
        if (p.fx * Wh() < p.w / 2 + 4 || p.fx * Wh() > Wh() - p.w / 2 - 4) p.roll *= -.6;
        if (Math.abs(p.roll) < 6) { p.roll = 0; p.spin = 0; savePos(); }
      }
      var x = propX(p), y = HH - 4 - p.alt - (p.ex || 0);
      p.el.style.transform = 'translate(' + (x - p.w / 2).toFixed(1) + 'px,' + (y - p.cv.height + (p.bob || 0)).toFixed(1) + 'px)' + (p.roll ? ' rotate(' + (p.spin || 0) + 'deg)' : '');
      p.el.style.visibility = p.gone ? 'hidden' : '';
      if (p.bob) p.bob *= .8;
      var c = p.cv.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, p.cv.width, p.cv.height);
      var d = p.def;
      if (d.draw) { var im = drawn(d.draw); if (im.complete) c.drawImage(im, 0, 0, p.cv.width, p.cv.height); }
      else if (d.k != null) {
        if (d.use === 'ladder') { var f3 = tileFrame(71); if (f3.im.complete) { c.drawImage(f3.im, f3.sx, f3.sy, 18, 18, 0, 0, 36, 36); c.drawImage(f3.im, f3.sx, f3.sy, 18, 18, 0, 36, 36, 36); } }
        else if (d.kb != null) { var t1 = tileFrame(d.k), t2 = tileFrame(d.kb); if (t1.im.complete) { c.drawImage(t1.im, t1.sx, t1.sy, 18, 18, 0, 0, 36, 36); c.drawImage(t2.im, t2.sx, t2.sy, 18, 18, 0, 36, 36, 36); } }
        else { var tn = d.k2 != null && Math.floor(now / 500) % 2 ? d.k2 : d.k, f4 = tileFrame(tn); if (f4.im.complete) c.drawImage(f4.im, f4.sx, f4.sy, 18, 18, 0, 0, 36, 36); }
      } else {
        var an = p.play && d.a.go ? d.a.go : d.a.idle, nn = nFrames(an);
        p.ft += dt; if (p.ft > 1 / an.fps) { p.ft = 0; p.fi++; if (p.play && p.fi >= nn) { p.play = false; p.fi = 0; } }
        var f5 = frameOf(an, p.fi % nn); if (f5.im.complete) c.drawImage(f5.im, f5.sx, f5.sy, f5.sw, f5.sh, 0, 0, p.cv.width, p.cv.height);
      }
    });
  }
  function wireProp(p) {
    var ox = 0, oy = 0;
    p.el.addEventListener('pointerdown', function (e) {
      e.preventDefault(); p.el.setPointerCapture(e.pointerId); p.drag = true; p.moved = false; lastInput = Date.now(); p.el.classList.add('drag'); p.roll = 0;
      var r = hab.getBoundingClientRect(); ox = (e.clientX - r.left) / zf() - propX(p); oy = (HH - 4 - (e.clientY - r.top) / zf()) - p.alt;
      if (P.on === p) { P.on = null; P.mode = 'air'; P.vy = 0; }
    });
    p.el.addEventListener('pointermove', function (e) {
      if (!p.drag) return;
      var r = hab.getBoundingClientRect(), x = (e.clientX - r.left) / zf() - ox, a = (HH - 4 - (e.clientY - r.top) / zf()) - oy;
      p.fx = clamp(x, p.w / 2 + 2, Wh() - p.w / 2 - 2) / Wh(); p.alt = clamp(a, 0, HH - 8 - p.h); p.free = true; p.moved = true;
      if (pet && Math.abs(propX(p) - P.x) < 26 && P.mode !== 'trip') react();   // dragged over the pet
    });
    function up() { if (!p.drag) return; p.drag = false; p.el.classList.remove('drag'); if (p.alt < 14) p.alt = 0; savePos(); fx('dust', propX(p), HH - 6, 0, -8, 1); if (!p.moved) poke(p); }
    p.el.addEventListener('pointerup', up); p.el.addEventListener('pointercancel', up);
  }
  // tapping an accessory: the pet goes over and uses it
  function poke(p) {
    if (!pet || dragging || P.mode === 'air' || P.mode === 'cheer') return;
    if (P.mode === 'trip') T.ph = 'back';
    if (P.mode === 'rest') wake(false);
    P.then = null; visit(p);
  }
  function surfaceAlt(p) { var u = p.def.use; if (P.perch && P.on === p) return Math.min(p.cv.height, HH - 4 - H * .7 - p.alt); return u === 'rest' ? Math.round(p.cv.height * .5) : u === 'bounce' ? Math.round(p.cv.height * .75) : u === 'ledge' ? p.cv.height : 0; }


  /* ---------- happiness: a heart meter per lab. Practice, food, play and pats fill it; it drains slowly (about 20 a day). Kept on this device and in the account's habitat layout. ---------- */
  function joyRaw(l) { try { var o = JSON.parse(get('mmPetJoy.' + (l || lab)) || 'null'); return Array.isArray(o) ? o : null; } catch (e) { return null; } }
  function joy() { var o = joyRaw() || [70, Date.now()]; return clamp(o[0] - (Date.now() - o[1]) / 3600000 * .8, 0, 100); }
  var joySaveT = 0;
  function addJoy(n) { if (!lab) return; put('mmPetJoy.' + lab, JSON.stringify([Math.round(clamp(joy() + n, 0, 100) * 10) / 10, Date.now()])); paintStat(); clearTimeout(joySaveT); joySaveT = setTimeout(function () { saved(lab); }, 4000); }
  function mood() { var j = joy(); return j < 30 ? 'sad' : j > 70 ? 'happy' : 'ok'; }
  // growth: stars for this lab's XP. Each star makes the pet a little bigger; 2 stars adds a flip trick, 3 stars a sparkle trail.
  var STAGES = [300, 1500, 5000];
  function stageOf(xp) { var n = 0; STAGES.forEach(function (v) { if ((xp || 0) >= v) n++; }); return n; }
  function paintStat() {
    if (!hab) return;
    if (!statEl) { statEl = D.createElement('div'); statEl.className = 'mmstat'; hab.appendChild(statEl); }
    statEl.style.display = pet ? '' : 'none'; if (!pet) return;
    var j = Math.round(joy()), m = mood(), n = Math.max(0, P.stage), nx = STAGES[n];
    statEl.innerHTML = '<span aria-hidden="true">' + (m === 'sad' ? '💔' : m === 'happy' ? '💖' : '❤️') + '</span><i><b style="width:' + j + '%"></b></i>' + (n ? '<span aria-hidden="true">' + '⭐'.repeat(n) + '</span>' : '');
    statEl.title = 'Happiness ' + j + '%. Practice, snacks, the ball and pats make your pet happy.' + (nx ? ' Next star at ' + nx.toLocaleString() + ' XP in this lab.' : ' All 3 stars!');
    statEl.setAttribute('aria-label', statEl.title);
  }
  // seasons (by the date), a rainy day now and then, and evening light (by the clock). Under the sea has no weather.
  function weather() {
    var d = new Date(), m = d.getMonth() + 1, h = d.getHours(), seed = ((d.getFullYear() * 372 + m * 31 + d.getDate()) * 9301 + 49297) % 233280 / 233280;
    var season = m === 12 || m <= 2 ? 'snow' : m >= 9 && m <= 11 ? 'leaves' : m >= 3 && m <= 5 ? 'petals' : '';
    return { wx: season !== 'snow' && seed < .25 ? 'rain' : season, night: h >= 17 || h < 7 };
  }
  // the scene: the one picked in the shop for this lab, or the animal's own home
  function thOf() { var c = get('mmPetTh.' + lab); return TH[c] ? c : homeOf(st && st.sp); }
  function paintScene() {
    if (!hab) return;
    var th = thOf(), w = weather();
    hab.setAttribute('data-th', th); hab.setAttribute('data-wx', th === 'sea' ? '' : w.wx); hab.classList.toggle('night', w.night && th !== 'haunted' && th !== 'sea');
  }
  /* ---------- visitors: the student's pets from other labs drop by now and then, say hi and walk on ---------- */
  function visitorTick(dt, now) {
    if (!vis) {
      var fr = (st && st.friends) || [];
      if (!nextVisit) nextVisit = now + rnd(45000, 90000);
      if (now > nextVisit && fr.length && !RM() && P.mode !== 'trip') startVisit();
      return;
    }
    var v = vis, d = v.d, sp0 = (d.go === 'crawl' ? 16 : 34) * (d.speed || 1);
    if (v.ph === 'in') { var tx = clamp(P.x - v.dir * 44, 20, Wh() - 20); if (Math.abs(tx - v.x) < sp0 * dt + 1 || (v.dir > 0 ? v.x > tx : v.x < tx)) { v.ph = 'meet'; v.until = now + 3200; v.anim = 'idle'; fx('💛', v.x, HH - 4 - v.h - 4, 0, -30, 1); if (P.mode === 'idle' || P.mode === 'walk') { P.face = -v.dir; P.vy = 200; P.bounces = 0; setMode('air'); setAnim('jump', true); fx('💛', P.x, petY() - H, 0, -30, 1); } addJoy(3); } else v.x += v.dir * sp0 * dt; }
    else if (v.ph === 'meet') { v.alt = Math.abs(Math.sin((now - v.until) / 180)) * 10; if (now > v.until) { v.ph = 'out'; v.anim = 'move'; v.alt = 0; } }
    else { v.x += v.dir * sp0 * 1.2 * dt; if (v.x < -60 || v.x > Wh() + 60) { v.el.remove(); vis = null; return; } }
    var a = d.a[v.anim] || d.a.move || d.a.idle, n = nFrames(a); v.ft += dt; if (v.ft > 1 / a.fps) { v.ft = 0; v.fi++; }
    var f = frameOf(a, v.fi % n); if (!f.im.complete || !f.sw) return;
    var k = v.h / f.sh, w = Math.round(f.sw * k), h = Math.round(v.h), c = v.el, fly = d.go === 'fly' || d.go === 'float' || d.go === 'swim';
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    var x2 = c.getContext('2d'); x2.imageSmoothingEnabled = false; x2.clearRect(0, 0, w, h); x2.drawImage(f.im, f.sx, f.sy, f.sw, f.sh, 0, 0, w, h);
    var mir = d.f !== 0 && (v.ph === 'meet' ? -v.dir : v.dir) !== d.f, al = (v.alt || 0) + (fly ? 18 + Math.sin(now / 400) * 4 : 0);
    c.style.transform = 'translate(' + (v.x - w / 2).toFixed(1) + 'px,' + (HH - 4 - h - al).toFixed(1) + 'px)' + (mir ? ' scaleX(-1)' : '');
  }
  function startVisit(f) {
    var fr = (st && st.friends) || []; f = f || pick(fr); if (!f || !ART.sp[f.sp] || !hab) return false;
    nextVisit = performance.now() + rnd(180000, 360000);
    var el = D.createElement('canvas'); el.className = 'mmvis'; el.title = (f.n || ART.sp[f.sp].name) + ' is visiting from ' + (f.lab || 'another lab') + '!'; hab.appendChild(el);
    var dir = Math.random() < .5 ? 1 : -1;
    vis = { d: ART.sp[f.sp], el: el, dir: dir, x: dir > 0 ? -40 : Wh() + 40, ph: 'in', anim: 'move', fi: 0, ft: 0, alt: 0, h: clamp(ART.sp[f.sp].h * 1.1, 28, 50) };
    return true;
  }

  /* ---------- moving: slow walks, long looks around ---------- */
  function setMode(m, ms) { P.mode = m; P.until = performance.now() + (ms || 0); }
  function walkTo(x, then) {
    x = clamp(x, 14, Wh() - 14);
    if (RM() || Math.abs(x - P.x) < 4) { P.x = x; if (then) then(); else setMode('idle', rnd(2500, 6000)); return; }
    P.tx = x; P.then = then || null; P.face = x > P.x ? 1 : -1; setMode('walk'); setAnim('move', true);
  }
  function groundAlt() { return P.on && P.on.el ? P.on.alt + surfaceAlt(P.on) : 0; }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (!hab || !st) { cancelAnimationFrame(raf); raf = 0; return; }
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (D.hidden) return;
    layout(false);
    if (hab.classList.contains('off')) return;
    if (!pet) return;
    hidden = false;
    drawProps(dt, now); drawBall(dt);
    var idleFor = Date.now() - lastInput;
    if (dragging) { drawFrame(dt); place(); return; }
    var m = P.mode, ga = flyer() && m !== 'rest' ? 0 : groundAlt();
    if (m === 'walk') {
      var d = P.tx - P.x, v = speed() * dt;
      if (Math.abs(d) <= v) { P.x = P.tx; var th = P.then; P.then = null; setMode('idle', rnd(1200, 3500)); setAnim(spd.a.idle ? 'idle' : 'move'); if (th) th(); }
      else { P.x += Math.sign(d) * v; P.face = d > 0 ? 1 : -1; }
      var wob = spd.go === 'hop' ? Math.abs(Math.sin(now / 260)) * 7 : 0;
      P.alt += ((P.up ? HH - 4 : flyer() ? 16 + Math.sin(now / 500) * 5 : groundAlt() + wob) - P.alt) * Math.min(1, dt * (wob ? 20 : 4));
    } else if (m === 'air' || m === 'cheer') {
      P.vy -= G * (P.lowG ? .3 : 1) * dt; P.alt += P.vy * dt;
      var fl = groundAlt();
      if (P.alt <= fl && P.vy < 0) {
        P.alt = fl;
        if (P.bounces > 0) { P.bounces--; P.vy = 300; if (P.on) { P.on.bob = 4; P.on.play = true; } fx('dust', P.x, petY(), 0, -6, 1.2); }
        else { P.vy = 0; P.lowG = 0; setMode('idle', rnd(1500, 3500)); setAnim('idle'); if (P.pound) { P.pound = 0; setAnim(spd.a.ground ? 'ground' : 'idle', true); for (var q = 0; q < 4; q++) fx('dust', P.x + rnd(-20, 20), petY(), rnd(-30, 30), -10, 1.6); props.forEach(function (o) { o.bob = -7; }); if (ball && ball.ph === 'rest') { ball.vy = 220; ball.vx = rnd(-60, 60); ball.ph = 'fly'; } } }
      }
      if ((P.mode === 'air' || P.mode === 'cheer') && P.anim !== 'jump' && P.anim !== 'fall') setAnim(P.vy > 0 ? 'jump' : 'fall');   // not after landing: it would freeze on the fall pose
    } else if (m === 'vert') {   // straight up or down: climbing, digging, a web thread
      var dv = P.vt - P.alt, sv = 46 * dt;
      if (Math.abs(dv) <= sv) { P.alt = P.vt; var vf = P.vthen; P.vthen = null; setMode('idle', 1200); if (vf) vf(); }
      else P.alt += Math.sign(dv) * sv;
    } else if (m === 'hold') {   // staying put up there (hanging, perched, on a ladder top) until the time is up
      if (now > P.until) { var hf = P.hthen; P.hthen = null; if (hf) hf(); else drop(); }
    } else if (m === 'trip') {
      tripStep(dt, now);
    } else if (m === 'rest') {
      var tgt = P.on && P.on.el ? P.on.alt + surfaceAlt(P.on) : 0;
      P.alt += (tgt - P.alt) * Math.min(1, dt * 6);
      if (!P.perch && Math.random() < dt * .3) fx('💤', P.x + 10, petY() - H, 8, -34);
      if (P.until && now > P.until && idleFor < IDLE_MS) wake(false);
    } else {   // idle: look around, then decide
      P.alt += ((flyer() ? 8 + Math.sin(now / 700) * 5 : ga) - P.alt) * Math.min(1, dt * 4);
      if (now > P.until) decide(now, idleFor);
    }
    var cm = P.mode;   // (the mode may have just changed above)
    var pn = PR(); if (cm === 'idle' && idleFor > pn.nudge && Date.now() - lastNudge > pn.nudge * 1.4) { lastNudge = Date.now(); nudge(); }
    if (idleFor > IDLE_MS && cm !== 'rest' && cm !== 'air' && cm !== 'cheer' && cm !== 'trip' && cm !== 'vert' && cm !== 'hold' && !(cm === 'walk' && P.then && P.then.__sleep)) nap();
    if (P.flip && !RM()) { P.flip = Math.max(0, P.flip - dt * 560); }
    visitorTick(dt, now);
    if (!RM() && P.stage >= 3 && cm === 'walk' && Math.random() < dt * 1.5) fx('sparkle', P.x - P.face * 10, petY() - H * .3, 0, -6, .8);
    if (!RM() && mood() === 'sad' && cm === 'idle' && Math.random() < dt * .08) fx('💧', P.x + 8, petY() - H, 4, -20, 1);
    drawFrame(dt); place();
  }
  function decide(now, idleFor) {
    var pr = PR(), r = Math.random();
    if (idleFor > IDLE_MS) { nap(); return; }
    if (ball && ball.ph === 'rest') { fetchBall(); return; }
    if (Date.now() - lastSay > 30000 / pr.talk && r < Math.min(.8, .45 * pr.talk)) { talk(); setMode('idle', rnd(2500, 4500)); return; }
    if (!RM() && Math.random() < pr.roam * .1) { var tg = pick(targets()); if (tg) { say(pick(pr.look), 2600); trip(tg); return; } }
    if (!RM() && r < (mood() === 'sad' ? .05 : mood() === 'happy' ? .3 : .18)) { special(); return; }
    if (r < .8 * pr.walk) { var vis = visible(); if (vis.length && Math.random() < .55) { visit(pick(vis)); return; } walkTo(rnd(30, Wh() - 30)); return; }
    P.on = null; setAnim(spd.a.crouch && Math.random() < .3 ? 'crouch' : 'idle'); setMode('idle', rnd(1500, 3500));
  }
  /* ---------- abilities: what the shop card says each animal can do (ART.sp[..].can) ----------
     c climb (ladders, trees, the habitat's sides), k walk on the ceiling, h hang upside down, d dig (and pop up somewhere else),
     w drop on a web thread, p perch on top of things, g ground-pound, s swim in the pond, f flutter, plus the art's own tricks. */
  function go(x, then) { P.rush = 2; walkTo(x, function () { P.rush = 0; if (then) then(); }); }   // a brisk walk to where the trick happens
  function vert(alt, then) { P.vt = alt; P.vthen = then || null; setMode('vert'); }
  function hold(ms, then) { P.hthen = then || null; setMode('hold', ms); }
  function drop() { if (P.up) { P.up = 0; P.alt = HH - 4 - H; } P.on = null; P.perch = 0; P.web = 0; P.vy = 0; P.bounces = 0; setMode('air'); setAnim('fall'); }
  function topAlt() { return HH - 4 - H; }
  function upTop(then) {   // walkers and crawlers climb the habitat's side; flyers just rise
    if (flyer()) { setAnim('move'); vert(topAlt(), then); return; }
    var edge = P.x < Wh() / 2 ? 14 : Wh() - 14;
    go(edge, function () { P.face = edge < 20 ? -1 : 1; setAnim(spd.a.climb ? 'climb' : 'move', true); vert(topAlt(), then); });
  }
  function flipUp() { P.up = 1; P.alt = HH - 4; }
  function hang() { upTop(function () { flipUp(); setAnim(spd.a.cin ? 'cin' : 'idle', true); setTimeout(function () { if (P.mode === 'hold' && P.up) setAnim(spd.a.hang ? 'hang' : 'idle'); }, 700); hold(rnd(5000, 9000), function () { if (spd.a.cout) setAnim('cout', true); setTimeout(drop, spd.a.cout ? 500 : 0); hold(9999); }); }); }
  function ceiling() { upTop(function () { flipUp(); go(rnd(30, Wh() - 30), function () { setAnim('idle'); hold(rnd(1200, 2500)); }); }); }
  function climbProp(p) { go(propX(p), function () { setAnim(spd.a.climb ? 'climb' : 'move', true); P.on = p; P.perch = 1; vert(Math.min(p.alt + p.cv.height, HH - 4 - H * .7), function () { setAnim('idle'); hold(rnd(2500, 4500), function () { P.vy = 200; P.on = null; P.perch = 0; setMode('air'); setAnim('jump', true); }); }); }); }
  function perch(p) { go(propX(p), function () { setAnim('move'); P.on = p; P.perch = 1; vert(Math.min(p.alt + p.cv.height, HH - 4 - H * .7), function () { setAnim(spd.a.crouch ? 'crouch' : 'idle'); hold(rnd(4000, 7000)); }); }); }
  function dig(p) {
    go(p ? propX(p) : rnd(30, Wh() - 30), function () {
      setAnim(spd.a.crouch ? 'crouch' : 'idle', true); fx('dust', P.x, petY(), -10, -10, 1.4); fx('dust', P.x, petY(), 10, -10, 1.4);
      vert(-H - 8, function () {   // under the floor (off the bottom of the window), then up somewhere else
        P.x = rnd(30, Wh() - 30); fx('dust', P.x, HH - 6, 0, -12, 1.6); if (Math.random() < .35) fx('coin', P.x, HH - 20, 0, -40, 2);
        vert(0, function () { P.vy = 200; setMode('air'); setAnim('jump', true); });
      });
    });
  }
  function web() { P.web = 1; setAnim('move'); vert(topAlt(), function () { hold(1200, function () { setAnim('move'); vert(rnd(12, 30), function () { hold(1500, function () { vert(0, function () { P.web = 0; setMode('idle', 1500); setAnim('idle'); }); }); }); }); }); }
  function pound() { setAnim('move'); vert(topAlt(), function () { hold(500, function () { P.pound = 1; P.vy = -520; setMode('air'); setAnim('fall'); }); }); }
  function swimIn(p) { go(propX(p), function () { setAnim('idle'); P.alt = -8; fx('💦', P.x, HH - 10, 0, -24, 1); hold(rnd(3500, 6000), function () { fx('💦', P.x, HH - 10, 0, -24, 1); P.vy = 260; setMode('air'); setAnim('jump', true); }); }); }
  function flutter() { P.lowG = 1; P.vy = 260; P.bounces = 0; setMode('air'); setAnim('jump', true); fx('🪶', P.x, petY() - H, rnd(-20, 20), -30, 1); }
  function special() {
    var a = spd.a, x = Wh(), L = [], vp = visible(), by = function (re) { return vp.filter(function (p) { return re.test(p.def.use); }); };
    var tall = vp.filter(function (p) { return p.def.use !== 'ledge' && p.def.use !== 'food' && p.def.use !== 'ball' && p.cv.height > 24; });
    if (a.tongue) L.push(function () { setAnim('tongue', true); setMode('idle', 1400); });
    if (a.vanish && a.appear) L.push(function () { setAnim('vanish', true); setMode('idle', 900); setTimeout(function () { if (!pet) return; P.x = rnd(30, x - 30); fx('poof', P.x, petY() - H * .4, 0, -6, 1); setAnim('appear', true); }, 900); });
    if (a.hide) L.push(function () { setAnim('hide', true); setMode('idle', 2200); setTimeout(function () { if (pet && P.anim === 'hide') setAnim(a.unhide ? 'unhide' : 'idle', true); }, 1800); });
    if (a.bonk) L.push(function () { P.rush = 1; var to = P.x < x / 2 ? x - 20 : 20; walkTo(to, function () { P.rush = 0; setAnim('bonk', true); fx('dust', P.x, petY(), 0, -8, 1.2); setMode('idle', 1600); }); });
    if (has('h') && (flyer() || has('c'))) L.push(hang);
    if (has('k') && has('c')) L.push(ceiling);
    if (has('c') && by(/ladder|tree/).length) L.push(function () { climbProp(pick(by(/ladder|tree/))); });
    if (has('d')) L.push(function () { dig(pick(by(/dirt/))); });
    if (has('w')) L.push(web);
    if (has('p') && tall.length) L.push(function () { perch(pick(tall)); });
    if (has('g')) L.push(pound);
    if (has('s') && by(/pond/).length) L.push(function () { swimIn(pick(by(/pond/))); });
    if (has('f')) L.push(flutter);
    if (P.stage >= 2 || !L.length) L.push(flyer() ? function () { P.flip = 360 * P.face; setMode('idle', 1200); } : function () { P.vy = 230; P.bounces = 1; setMode('air'); setAnim('jump', true); });
    pick(L)();
  }
  function visible() { return mode === 'bottom' ? props.filter(function (p) { return p.el && !p.gone && p !== P.on; }) : []; }
  function nap() {
    var beds = visible().filter(function (p) { return p.def.use === 'rest'; }), b = pick(beds);
    if (b) { var go = function () { sleepOn(b); }; go.__sleep = 1; walkTo(propX(b), go); return; }
    sleepOn(null);
  }
  function sleepOn(b) { P.on = b || null; P.then = null; setMode('rest', 0); setAnim(spd.a.crouch ? 'crouch' : 'idle'); P.until = 0; }
  function wake(byUser) {
    P.on = null; setMode('idle', 1200); setAnim('idle');
    if (byUser) { say(pick(PR().wake), 2800); fx('sparkle', P.x, petY() - H * .6, 0, -20, 1.2); }
    P.alt = flyer() ? P.alt : groundAlt();
  }
  function visit(p) {
    var u = p.def.use;
    if ((u === 'ladder' || u === 'tree') && has('c')) return climbProp(p);
    if (u === 'dirt' && has('d')) return dig(p);
    if (u === 'pond' && has('s')) return swimIn(p);
    if (has('p') && u !== 'ledge' && u !== 'food' && u !== 'ball' && p.cv.height > 24 && Math.random() < .7) return perch(p);
    var x = propX(p) + (u === 'rest' || u === 'bounce' ? 0 : (p.w / 2 + 16) * (Math.random() < .5 ? -1 : 1));
    walkTo(x, function () {
      P.face = propX(p) > P.x ? 1 : -1;
      if (u === 'rest') { P.on = p; P.x = propX(p); setMode('rest', rnd(9000, 15000)); setAnim(spd.a.crouch ? 'crouch' : 'idle'); say(pick(['Ahh, comfy.', 'Nice spot.', '*sits*']), 2400); return; }
      if (u === 'bounce') { P.on = p; P.x = propX(p); P.alt = surfaceAlt(p); P.vy = 260; P.bounces = 2; setMode('cheer'); setAnim('jump', true); say(pick(['Boing!', 'Wheee!']), 1800); return; }
      if (u === 'ball') { p.roll = P.face * rnd(70, 110); setAnim(spd.a.hit ? 'hit' : 'idle', true); setMode('idle', 1800); say(pick(['Kick!', 'Catch!']), 1600); fx('dust', propX(p), HH - 6, -P.face * 6, -8, 1.2); return; }
      if (u === 'food') { setMode('idle', 1800); setAnim(spd.a.crouch ? 'crouch' : 'idle'); say(pick(['Nom nom!', 'Yummy!', 'Snack time!']), 1800); setTimeout(function () { fx('sparkle', propX(p), HH - p.h, 0, -10, 1.5); p.gone = performance.now() + 150000; addJoy(15); fx('💖', P.x, petY() - H, 0, -30, 1); }, 900); return; }
      if (u === 'coin') { P.vy = 340; P.bounces = 0; setMode('air'); setAnim('jump', true); setTimeout(function () { p.bob = -8; fx('coin', propX(p), HH - p.h - 8, 0, -40, 2); say(pick(['Ding!', 'A gem!', '+1!']), 1500); }, 300); return; }
      if (u === 'chest') { p.bob = -5; setAnim(spd.a.crouch ? 'crouch' : 'idle'); setMode('idle', 2200); fx('coin', propX(p), HH - p.h - 6, -10, -40, 2); fx('sparkle', propX(p), HH - p.h, 0, -16, 1.5); addJoy(3); return; }
      if (u === 'wind') { fx('sparkle', propX(p), HH - p.h - 4, 0, -16, 1.2); say('Whoosh!', 1500); setMode('idle', 2000); return; }
      var L = { gem: 'Shiny!', flag: 'Go team!', sign: 'That\'s my name!', tree: 'Nice tree.', crate: 'What\'s in the box?', ladder: 'I\'ll climb that later.', dirt: 'Digging weather.', pond: 'Splashy!', ledge: 'A little stage!', mushroom: 'Boing?' };
      if (L[u] && Math.random() < .7) say(L[u], 2000);
      setAnim(spd.a.crouch && Math.random() < .4 ? 'crouch' : 'idle'); setMode('idle', rnd(2500, 5000));
    });
  }

  /* ---------- talking: little things to say, and pointing to the next step ---------- */
  /* ---------- personalities: how often the pet talks, walks and visits the page, and what it says ----------
     talk = chatter (x), walk = wandering (x), roam = how often it visits things on the page (x), trip = chance a "next step" point becomes a walk to the button,
     nudge = ms of no activity before it prompts you, jump = size of its cheers, flip = does it flip on big wins, e = its emoji.
     Lines: fun (now and then), c1 (right answer), st (streak), c2 (step or lab done), lv (level-up), nd (idle nudge), hi (clicked), over (touched), wake, look (visiting), ball / fetch / got. */
  var PERS = {
    relaxed: { n: 'Relaxed', e: '💙', d: 'Quiet and calm. Talks rarely, naps and wanders.', talk: .7, walk: .8, roam: .25, trip: .15, nudge: 50000, jump: .8, flip: 0,
      fun: ['No rush. Take your time.', 'Deep breath. Then one more try.', 'Slow and steady works.', 'I\'m right here with you.', 'Mistakes help brains grow. 🧠', 'Nice and easy.'],
      c1: ['Nice.', 'Good one.', 'Mm, yes.', 'That\'s it.'], st: ['A nice steady streak.', 'You\'re in a good flow.'], c2: ['Step done. Nice work.', 'Well done. Breathe out.', 'That was calm and good.'],
      lv: ['Level up. Quietly proud of you.', 'A new level. Well earned.'], nd: ['Whenever you\'re ready.', 'No rush. Want to start the next step?', 'Take a breath, then give it a go.'],
      hi: ['Hello. 💛', 'Hi there.', 'Mm, hi friend.'], over: ['Oh, hello.', '*blink*', 'Hm?'], wake: ['Oh, you\'re back.', '*yawn* Hi.'], look: ['What\'s this?', 'Let me see.'],
      ball: ['Oh, a ball.', 'Ooh, a ball.'], fetch: ['I\'ll get it.', 'Got it.'], got: ['Here you go.', '*drops it*'] },
    upbeat: { n: 'Upbeat', e: '✨', d: 'Cheerful and chatty. Big cheers, big jumps.', talk: 1.4, walk: 1.2, roam: .5, trip: .4, nudge: 35000, jump: 1.25, flip: 1,
      fun: ['You\'re doing GREAT! 🌟', 'Let\'s gooo!', 'Ooh, I love this one!', 'Every try counts!', 'Brain power! 🧠', 'Today is a good day to learn!'],
      c1: ['Yes!!', 'Woohoo!', 'Boom! 💥', 'Nailed it!', 'Awesome!'], st: ['A STREAK! 🔥 Keep going!', 'Unstoppable! 🔥'], c2: ['STEP DONE! 🎉', 'You crushed it!!', 'Amazing! Dance time!'],
      lv: ['LEVEL UP!!! 🚀', 'You leveled up! Party time! 🎊'], nd: ['Psst! Ready for the next one?', 'Let\'s keep going, you\'re awesome!', 'Come on, let\'s do this! 🎉'],
      hi: ['Hi hi hi! 💛', 'Hehe, hi friend! 👋', 'Woo, you clicked me!'], over: ['Ooh!', 'Hehe!', 'Wheee!'], wake: ['Yay, you\'re back!', 'Woo! Let\'s go!'], look: ['Ooh, look at this!', 'Over here!'],
      ball: ['BALL! 🎾', 'Throw it! Throw it!'], fetch: ['I got it, I got it!', 'Fetch time!'], got: ['Ta-da! 🎾', 'Got it! Again?'] },
    curious: { n: 'Curious', e: '💡', d: 'Wonders about things. Visits what is on the page.', talk: 1, walk: 1.2, roam: 1.4, trip: .6, nudge: 40000, jump: 1, flip: 0,
      fun: ['I wonder what happens next…', 'Hmm, why does that work?', 'Did you spot a pattern?', 'What if you tried another way?', 'Ooh, interesting.', 'What do you notice?'],
      c1: ['Ooh, how did you figure that out?', 'Interesting! Yes!', 'Oh! That\'s right!', 'Neat!'], st: ['Hmm, you keep getting these. Why?', 'A pattern: you\'re on a roll!'], c2: ['Step done! What did you learn?', 'You did it! What was tricky?'],
      lv: ['A new level! What\'s up there?', 'Level up! I wonder what\'s next.'], nd: ['I wonder what\'s next. Want to look?', 'Shall we peek at the next step?', 'What\'s over here? Let\'s find out.'],
      hi: ['Ooh, hello!', 'What are you up to?', 'Hm? Oh, hi!'], over: ['What\'s that?', 'Ooh?', 'Hm?'], wake: ['Oh! What did I miss?', 'Back already? What\'s new?'], look: ['Ooh, what\'s this?', 'Let me look at this…', 'Interesting…'],
      ball: ['A ball! Where will it go?', 'Ooh, a ball!'], fetch: ['Let me check!', 'Over there!'], got: ['Found it!', 'Here! What next?'] },
    strict: { n: 'Strict', e: '✔️', d: 'Serious and on task. Nudges you to keep working.', talk: .8, walk: .6, roam: .4, trip: .5, nudge: 22000, jump: .7, flip: 0,
      fun: ['Focus. Next question.', 'Read it carefully.', 'Check your work.', 'Eyes on the page.', 'Neat work counts.', 'Quality over speed.'],
      c1: ['Correct.', 'Good.', 'Right.', 'Acceptable. Keep going.'], st: ['Consistent. Keep it up.', 'Several in a row. Good discipline.'], c2: ['Step complete. Next.', 'Good. On to the next one.', 'Well done. Stay sharp.'],
      lv: ['Level up. Earned it. Keep working.', 'Higher level. Higher standard.'], nd: ['Time to work. Next step.', 'Let\'s get moving.', 'The next step is waiting.', 'Focus up. Start the next step.'],
      hi: ['Yes? Back to work.', 'I\'m watching. 👀', 'Hello. Ready?'], over: ['Yes?', 'Hm.', 'Careful.'], wake: ['Good. Back to work.', 'Break\'s over.'], look: ['Look here.', 'Pay attention to this.'],
      ball: ['A short break. Short.', 'One throw.'], fetch: ['On it.', 'Fetching.'], got: ['Done. Back to work.', 'Retrieved.'] },
    coach: { n: 'Coach', e: '🏆', d: 'A team coach. Pumps you up and keeps score.', talk: 1.2, walk: 1, roam: .6, trip: .5, nudge: 30000, jump: 1.3, flip: 1,
      fun: ['Dig deep!', 'Every rep counts!', 'Push through, champ!', 'Warm up, then go hard!', 'Eyes on the prize! 🏆', 'Teamwork makes it work!'],
      c1: ['That\'s the way!', 'Good rep!', 'Strong!', 'Let\'s go, champ!'], st: ['Hat trick! Keep that streak alive! 🔥', 'You\'re on fire, champ!'], c2: ['Step won! 🏆', 'Championship effort!', 'That\'s how winners work!'],
      lv: ['LEVEL UP! New season, new goals! 🏆', 'Promoted! Keep training!'], nd: ['Get in the game! Next step!', 'Time to hit the next play!', 'Let\'s run the next drill!'],
      hi: ['Hey, champ!', 'Ready to train?', 'Coach is here! 💪'], over: ['Hey!', 'Ha!', 'What\'s up, champ?'], wake: ['Back in the game!', 'Rest day over!'], look: ['Check out this play!', 'Look at this!'],
      ball: ['Pass it here! ⚽', 'Nice throw!'], fetch: ['Go long!', 'I got this!'], got: ['Great pass!', 'Back in the game!'] }
  };
  var PERS_ORDER = ['relaxed', 'upbeat', 'curious', 'strict', 'coach'];
  function persId() { var v = get('mmPetPers.' + lab); return PERS[v] ? v : 'relaxed'; }
  function PR() { return PERS[persId()]; }
  /* ---------- walking to things on the page, and pointing ---------- */
  function visibleEl(e) { var r = e.getBoundingClientRect(); return r.width > 20 && r.height > 10 && r.top > 40 && r.bottom < innerHeight - 10 && r.left >= 0 && r.right <= innerWidth && !(hab && hab.contains(e)); }
  function targets() {
    var out = [], hr = hab ? hab.getBoundingClientRect() : null;
    ['.step.is-now', '#more > summary', '.q', '.bookwork', 'textarea', 'input[type=text]', '.card h2', '#todayH', '.stagebar'].forEach(function (sel) {
      Array.prototype.slice.call(D.querySelectorAll(sel), 0, 4).forEach(function (e) { if (visibleEl(e) && hr) { var r = e.getBoundingClientRect(); if (Math.hypot(r.left - hr.left, r.top - hr.top) < 650) out.push(e); } });
    });
    return out;
  }
  // glow the element, and (go) walk the pet out of its habitat to stand on top of it for a few seconds, then home
  function pointAt(el, go) {
    if (!el || !hab) return;
    if (!RM()) { el.classList.add('mm-point'); setTimeout(function () { el.classList.remove('mm-point'); }, 3200); }
    if (go) trip(el);
  }
  function trip(el) {
    if (!pet || RM() || !hab || hab.classList.contains('off') || P.mode === 'trip' || P.mode === 'air' || P.mode === 'cheer' || dragging || !visibleEl(el)) return;
    if (P.mode === 'rest') wake(false);
    resetPose(); T = { el: el, ph: 'go', until: 0, hx: clamp(P.x, 14, Wh() - 14) }; P.on = null; P.then = null; P.rush = 0; setMode('trip'); setAnim('move', true);
  }
  function tripGoal() {
    if (!T) return null;
    if (T.ph === 'back') return { x: T.hx, alt: 0 };
    var r = T.el.getBoundingClientRect(), hr = hab.getBoundingClientRect(), z = zf();
    if (!T.el.isConnected || !r.width || r.bottom < 0 || r.top > innerHeight) return null;
    return { x: (r.left + r.width / 2 - hr.left) / z, alt: (HH - 4) - (r.top - hr.top) / z };
  }
  function tripStep(dt, now) {
    var g = tripGoal();
    if (!g) { if (T && T.ph !== 'back') { if (T) T.ph = 'back'; g = tripGoal(); } if (!g) return endTrip(); }
    var dx = g.x - P.x, dy = g.alt - P.alt, d = Math.hypot(dx, dy), v = 150 * dt;
    if (d <= v + 1) {
      P.x = g.x; P.alt = g.alt;
      if (T.ph === 'back') return endTrip();
      if (T.ph === 'go') { T.ph = 'stay'; T.until = now + 3400; P.face = 1; setAnim('idle'); fx('sparkle', P.x, petY() - H, 0, -20, 1.2); }
    } else { P.x += dx / d * v; P.alt += dy / d * v; P.face = dx >= 0 ? 1 : -1; setAnim('move'); }
    if (T.ph === 'stay') { setAnim('idle'); if (now > T.until) { T.ph = 'back'; setAnim('move'); } }
  }
  function endTrip() { T = null; P.alt = Math.max(0, P.alt); P.vy = 0; P.bounces = 0; setMode('air'); setAnim('fall'); if (!RM()) P.alt = Math.min(P.alt, HH - 14); }
  // the idle prompt: "next step", with a glow, and sometimes a walk over to its button
  function nudge() {
    var n = nextStep();
    say(pick(PR().nd) + (n ? ' ' + n.name + ' 👆' : ''), 4600);
    if (n) pointAt(n.btn || n.el, Math.random() < PR().trip + .15); lastPoint = Date.now();
  }
  // pet reacts to a touch (the pointer passes over it, or an accessory is dragged onto it)
  function react() {
    var t = Date.now(); if (t - lastReact < 6000 || !pet || dragging || P.mode === 'rest' || P.mode === 'trip' || P.mode === 'air' || P.mode === 'cheer') return;
    lastReact = t; lastInput = t; say(pick(PR().over), 1800); fx(PR().e, P.x, petY() - H, 6, -36, 1);
    if (!RM() && !P.on) { P.vy = 130 * PR().jump; P.bounces = 0; setMode('air'); setAnim('jump', true); }
  }

  /* ---------- the ball: the student puts it out, the pet fetches it and brings it back ---------- */
  function throwBall() {
    if (!hab || !pet || ball || hab.classList.contains('off')) return;
    lastInput = Date.now(); if (P.mode === 'rest') wake(false); if (P.mode === 'trip') T.ph = 'back';
    var el = D.createElement('canvas'); el.width = el.height = 20; el.className = 'mmball'; hab.appendChild(el);
    var im = drawn('ball'), draw = function () { var c = el.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, 20, 20); c.drawImage(im, 0, 0, 20, 20); };
    if (im.complete) draw(); else im.addEventListener('load', draw);
    var dir = P.x > Wh() * .6 ? -1 : P.x < Wh() * .4 ? 1 : (Math.random() < .5 ? -1 : 1);
    ball = { el: el, x: clamp(P.x + dir * 20, 12, Wh() - 12), alt: 28, vx: dir * rnd(110, 190), vy: rnd(200, 290), ph: 'fly', home: P.x, spin: 0 };
    P.face = dir; say(pick(PR().ball), 1800);
    if (RM()) { ball.x = clamp(P.x + dir * rnd(70, 110), 12, Wh() - 12); ball.alt = 0; ball.vx = ball.vy = 0; ball.ph = 'rest'; P.until = 0; }
  }
  function drawBall(dt) {
    if (!ball) return;
    var b = ball;
    if (b.ph === 'fly') {
      b.vy -= G * dt; b.x += b.vx * dt; b.alt += b.vy * dt; b.spin += b.vx * dt * 4;
      if (b.x < 10 || b.x > Wh() - 10) { b.vx *= -.7; b.x = clamp(b.x, 10, Wh() - 10); }
      if (b.alt <= 0) { b.alt = 0; if (Math.abs(b.vy) < 70) { b.vy = 0; b.ph = 'rest'; if (P.mode === 'rest') wake(false); if (P.mode !== 'trip') P.until = 0; } else { b.vy *= -.5; b.vx *= .7; } }
    }
    var carried = b.ph === 'carried', bx = carried ? P.x + P.face * 9 : b.x, by = carried ? P.alt + H * .5 : b.alt;
    b.el.style.transform = 'translate(' + (bx - 10).toFixed(1) + 'px,' + (HH - 4 - by - 20).toFixed(1) + 'px) rotate(' + (b.spin || 0).toFixed(0) + 'deg)';
  }
  function dropBall() { if (ball && ball.ph === 'carried') { ball.ph = 'rest'; ball.x = clamp(P.x, 12, Wh() - 12); ball.alt = 0; } P.rush = 0; }
  function fetchBall() {
    var b = ball; if (!b || b.ph !== 'rest' || P.mode === 'walk') return;
    P.rush = 1; P.on = null; say(pick(PR().fetch), 1500);
    walkTo(b.x, function () {
      if (ball !== b) { P.rush = 0; return; }
      b.ph = 'carried'; var home = Math.abs(b.home - P.x) < 50 ? clamp(P.x + (b.home < P.x ? -70 : 70), 20, Wh() - 20) : b.home;
      walkTo(home, function () {
        P.rush = 0; if (ball !== b) return;
        b.ph = 'rest'; b.x = clamp(P.x + P.face * 14, 12, Wh() - 12); b.alt = 0; b.spin = 0;
        say(pick(PR().got), 1800); addJoy(4); fx('sparkle', b.x, HH - 14, 0, -16, 1.2); P.vy = 200 * PR().jump; P.bounces = 0; setMode('cheer'); setAnim('jump', true);
        setTimeout(function () { if (ball === b) { fx('dust', b.x, HH - 8, 0, -8, 1); b.el.remove(); ball = null; } }, 2600);
      });
    });
  }
  function clearBall() { if (ball) { ball.el.remove(); ball = null; } P.rush = 0; }

  /* ---------- the little control strip (ball, read aloud, voice, personality) ---------- */
  function ctlBtn(k, ico, title) { return '<button type="button" data-k="' + k + '" title="' + title + '" aria-label="' + title + '">' + ico + '</button>'; }
  function paintCtl() {
    if (!ctl) return;
    var pe = ctl.querySelector('[data-k=pers]'); if (pe) pe.title = pe.ariaLabel = 'Personality: ' + PR().n + '. Tap to change.';
    ctl.style.display = pet ? '' : 'none';
  }
  function closePers() { if (pop) { pop.remove(); pop = null; } }
  function openPers() {
    if (pop) return closePers();
    pop = D.createElement('div'); pop.className = 'mmpers'; pop.setAttribute('role', 'group'); pop.setAttribute('aria-label', 'Pick a personality');
    var cur = persId();
    pop.innerHTML = PERS_ORDER.map(function (k) { var q = PERS[k]; return '<button type="button" data-p="' + k + '" aria-pressed="' + (k === cur) + '"><span class="e" aria-hidden="true">' + q.e + '</span><span><b>' + q.n + '</b>' + q.d + '</span></button>'; }).join('');
    pop.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-p]'); if (!b) return;
      put('mmPetPers.' + lab, b.getAttribute('data-p')); saved(lab); closePers(); paintCtl(); lastInput = Date.now();
      say(pick(PR().hi), 2600); fx(PR().e, P.x, petY() - H, 0, -40, 1);
    });
    hab.appendChild(pop); var pr0 = pop.getBoundingClientRect(); if (pr0.bottom > innerHeight - 8) { pop.style.top = 'auto'; pop.style.bottom = 'calc(100% + 2px)'; }
    var b0 = pop.querySelector('[aria-pressed=true]'); if (b0) b0.focus();
  }
  D.addEventListener('pointerdown', function (e) { if (pop && !pop.contains(e.target) && !(ctl && ctl.contains(e.target))) closePers(); }, true);
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop) { closePers(); var b = ctl && ctl.querySelector('[data-k=pers]'); if (b) b.focus(); } });
  function buildCtl() {
    ctl = D.createElement('div'); ctl.className = 'mmctl'; ctl.style.display = 'none';
    ctl.innerHTML = ctlBtn('ball', '🎾', 'Throw the ball for your pet') + ctlBtn('pers', '🎭', '');
    ctl.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-k]'); if (!b) return; var k = b.getAttribute('data-k'); lastInput = Date.now();
      if (k === 'ball') throwBall();
      else if (k === 'pers') openPers();
    });
    hab.appendChild(ctl);
  }

  /* ---------- talking ---------- */
  function talk() {
    if (Date.now() - lastPoint > PR().nudge * 1.2 && pointNext(true)) return;
    say(pick(PR().fun), 3400);
  }
  // the step the lab says is next: say so, and give its button a glow
  function nextStep() {
    var s = D.querySelector('.step.is-now'); if (!s || s.offsetParent === null) return null;
    var b = s.querySelector('button:not([disabled])'), t = s.querySelector('h3,h4,b,strong,.t');
    return { btn: b, name: t ? t.textContent.trim() : 'your next step' };
  }
  function pointNext(quiet) {
    var n = nextStep(); if (!n) return false;
    lastPoint = Date.now();
    say('Next up: ' + n.name + ' 👆', 4200);
    pointAt(n.btn, Math.random() < PR().trip);
    return true;
  }

  /* ---------- making the pet ---------- */
  function ensureHab() {
    if (hab) return;
    hab = D.createElement('div'); hab.className = 'mmhab off'; hab.id = 'mmHabitat'; hab.setAttribute('role', 'group'); hab.setAttribute('aria-label', 'Your pet');
    var bg = D.createElement('div'); bg.className = 'mmhab-bg'; bg.setAttribute('aria-hidden', 'true'); hab.appendChild(bg);
    wxEl = D.createElement('div'); wxEl.className = 'mmhab-wx'; wxEl.setAttribute('aria-hidden', 'true'); hab.appendChild(wxEl);
    webEl = D.createElement('div'); webEl.className = 'mmweb'; webEl.style.display = 'none'; hab.appendChild(webEl);
    floorEl = D.createElement('div'); floorEl.className = 'mmhab-floor'; floorEl.setAttribute('aria-hidden', 'true'); hab.appendChild(floorEl); buildCtl();
  }
  function drawPickHint() {
    var need = st && !st.sp && opt.onOpen;
    if (need && !pickBtn) { pickBtn = D.createElement('button'); pickBtn.type = 'button'; pickBtn.className = 'mmhab-pick'; pickBtn.textContent = '🐾'; pickBtn.title = 'Pick a pet for this lab'; pickBtn.setAttribute('aria-label', 'Pick a pet for this lab'); pickBtn.onclick = function () { opt.onOpen(); }; hab.appendChild(pickBtn); }
    if (!need && pickBtn) { pickBtn.remove(); pickBtn = null; }
    hab.classList.toggle('empty', !!need);
  }
  function drawPet() {
    var pd = st && st.sp && PBY[st.sp];
    if (!st || !st.hatched || !pd) { if (vis) { vis.el.remove(); vis = null; } if (statEl) statEl.style.display = 'none'; clearBall(); closePers(); T = null; if (pet) { pet.remove(); pet = null; cv = null; bub = null; } paintCtl(); props.forEach(function (p) { if (p.el) p.el.remove(); p.el = null; }); props = []; return; }
    var changed = !spd || sp !== st.sp;
    sp = st.sp; spd = ART.sp[sp];
    var stg = stageOf(st.xp); if (stg !== P.stage) { if (P.stage >= 0 && stg > P.stage && pet) setTimeout(function () { fx('confetti', P.x, petY() - H, 0, -50, 2); fx('⭐', P.x, petY() - H, 0, -40, 1.4); }, 400); P.stage = stg; changed = true; }
    var f0 = frameOf(spd.a.idle, 0); H = Math.round(clamp(Math.round(spd.h * 1.25), 36, 58) * (1 + .08 * stg));
    if (changed) K = H / (f0.sh || spd.h);
    if (!pet) {
      pet = D.createElement('div'); pet.className = 'mmpet' + (spd.go === 'float' ? ' ghosty' : '');
      cv = D.createElement('canvas'); pet.appendChild(cv); hab.appendChild(pet); wireDrag();
      P.x = Wh() * .45; P.alt = 0; P.on = null; setMode('idle', 1500); setAnim('idle');
    } else if (changed) { pet.className = 'mmpet' + (spd.go === 'float' ? ' ghosty' : ''); resetPose(); P.on = null; setMode('idle', 800); setAnim('idle'); }
    var im = f0.im; if (!im.complete) im.onload = function () { var f = frameOf(spd.a.idle, 0); K = H / (f.sh || spd.h); };
    paintStat();
    cv.title = (st.name || pd.name) + ' · drag me, or tap to say hi';
    syncProps(); paintCtl();
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function wireDrag() {
    var sx = 0, sy = 0, moved = false;
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault(); cv.setPointerCapture(e.pointerId); dragging = true; moved = false; sx = e.clientX; sy = e.clientY; lastInput = Date.now();
      resetPose(); if (T) { T = null; P.x = clamp(P.x, 14, Wh() - 14); P.alt = clamp(P.alt, 0, HH - 14); } dropBall();
      P.on = null; pet.classList.add('drag'); setAnim(spd.a.hit ? 'hit' : 'idle', true); if (P.mode === 'rest') P.mode = 'air';
    });
    cv.addEventListener('pointermove', function (e) {
      if (!dragging) return; if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 6) moved = true;
      var r = hab.getBoundingClientRect(); P.x = clamp((e.clientX - r.left) / zf(), 14, Wh() - 14); P.alt = clamp((HH - 4) - (e.clientY - r.top) / zf() + H / 2, 0, HH - 14); P.vy = 0;
    });
    function up() {
      if (!dragging) return; dragging = false; pet.classList.remove('drag'); P.vy = 0; P.bounces = 0; setMode('air'); setAnim('fall');
      if (!moved) hi();
    }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !dragging && !(e.buttons)) react(); });
  }
  function hi() {
    lastInput = Date.now(); var pd = PBY[st.sp] || {};
    if (P.mode === 'trip') { T.ph = 'back'; }
    say(Math.random() < .25 ? 'I\'m ' + (st.name || pd.name) + '!' : pick(PR().hi), 2600);
    addJoy(1); if (P.mode === 'hold' || P.mode === 'vert') resetPose();
    if (!P.on && P.mode !== 'air' && P.mode !== 'trip') { P.vy = 190 * PR().jump; P.bounces = 0; setMode('air'); setAnim('jump', true); }
    fx(PR().e, P.x, petY() - H, 8, -40);
    if (Math.random() < .4) setTimeout(function () { pointNext(); }, 2800);
  }
  // 1 = a right answer, 2 = a step or lab done. Right answers in a row (within 2.5 minutes) get a streak cheer at 3, then every 5.
  function cheer(n) {
    lastInput = Date.now();
    if (!pet || hidden || !hab || hab.classList.contains('off')) return;
    if (P.mode === 'rest') wake(false);
    var pr = PR(), big = n >= 2, now = Date.now(), strk = false;
    if (!big) { streak = now - lastRight < 150000 ? streak + 1 : 1; lastRight = now; strk = streak === 3 || (streak > 3 && streak % 5 === 0); }
    say(pick(big ? pr.c2 : strk ? pr.st : pr.c1), 2400);
    if (P.mode === 'trip') { T.ph = 'back'; fx(pr.e, P.x, petY() - H, 0, -40); return; }
    addJoy(big ? 8 : 2); resetPose(); P.on = null; P.vy = (big ? 330 : strk ? 290 : 230) * pr.jump; P.bounces = 0; setMode('cheer'); setAnim('jump', true);
    if ((big || strk) && pr.flip && !RM()) P.flip = 360 * P.face;
    for (var i = 0; i < (big ? 7 : strk ? 5 : 3); i++) fx(big ? 'confetti' : pr.e, P.x + rnd(-24, 24), petY() - H * .8, rnd(-50, 50), -60, big ? 2 : 1);
    if (big) setTimeout(function () { pointNext(); }, 3400);
  }
  function levelUp(L) {
    lastInput = Date.now();
    if (!pet || !hab || hab.classList.contains('off')) return;
    if (P.mode === 'rest') wake(false);
    var pr = PR(); say(pick(pr.lv) + (L ? ' (Level ' + L + ')' : ''), 4200);
    if (P.mode === 'trip') { T.ph = 'back'; return; }
    addJoy(10); resetPose(); P.on = null; P.vy = 340 * pr.jump; P.bounces = 1; setMode('cheer'); setAnim('jump', true); if (!RM()) P.flip = 360 * P.face;
    for (var i = 0; i < 8; i++) fx('confetti', P.x + rnd(-30, 30), petY() - H * .8, rnd(-60, 60), -64, 2);
  }
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'pointermove'].forEach(function (k) {
    D.addEventListener(k, function () { var was = Date.now() - lastInput > IDLE_MS; lastInput = Date.now(); if (pet && P.mode === 'rest' && !dragging && (was || k !== 'pointermove')) wake(true); }, { capture: true, passive: true });
  });
  addEventListener('resize', function () { layout(true); });
  setInterval(function () { if (st) { paintScene(); paintStat(); } }, 600000);   // the evening light and the heart meter catch up every 10 minutes
  addEventListener('lk-fit', function () { layout(true); });
  D.addEventListener('toggle', function () { setTimeout(function () { layout(true); }, 0); }, true);
  D.addEventListener('visibilitychange', function () { if (!D.hidden) lastInput = Date.now(); });

  // a small animated picture of a pet or a prop for the Shop (CSS steps animation, no script)
  var STRIP = {};
  function stripOf(a) {   // frame lists joined into one strip, so the CSS steps animation can play them
    var key = a.s.join(','); if (STRIP[key]) return STRIP[key];
    var ims = a.s.map(img); if (!ims.every(function (m) { return m.complete && m.naturalWidth; })) return null;
    var w = 0, h = 0; ims.forEach(function (m) { w = Math.max(w, m.naturalWidth); h = Math.max(h, m.naturalHeight); });
    var c = D.createElement('canvas'); c.width = w * ims.length; c.height = h; var x = c.getContext('2d');
    ims.forEach(function (m, i) { x.drawImage(m, i * w + Math.floor((w - m.naturalWidth) / 2), h - m.naturalHeight); });
    var im = new Image(); im.src = c.toDataURL();
    return (STRIP[key] = { s: im, w: w, h: h, n: ims.length });
  }
  function thumb(a, size, tile) {
    if (a && Array.isArray(a.s) && a.s.length > 1) {
      var S = stripOf(a);
      if (S) { var kk = Math.max(.5, Math.floor(size / Math.max(S.w, S.h) * 2) / 2); return '<span class="mmthumb" style="width:' + S.w * kk + 'px;height:' + S.h * kk + 'px;background-image:url(' + S.s.src + ');background-size:' + S.n * S.w * kk + 'px ' + S.h * kk + 'px;--n:' + S.n + ';--x1:' + (-S.n * S.w * kk) + 'px;--t:' + (S.n / a.fps).toFixed(2) + 's"></span>'; }
    }
    var f = tile != null ? tileFrame(tile) : frameOf(a, 0), n = tile != null ? 1 : Math.max(1, Math.round(f.im.naturalWidth / (f.sw || 1))) || 1;
    var src = f.im.src, fw = f.sw || 32, fh = f.sh || 32, k = Math.max(1, Math.floor(size / Math.max(fw, fh) * 2) / 2);
    if (tile != null) return '<span class="mmthumb" style="width:' + fw * k + 'px;height:' + fh * k + 'px;background-image:url(' + src + ');background-size:' + 360 * k + 'px ' + 162 * k + 'px;background-position:' + (-f.sx * k) + 'px ' + (-f.sy * k) + 'px;animation:none"></span>';
    var strip = !Array.isArray(a.s);
    if (!strip || n < 2) return '<span class="mmthumb" style="width:' + fw * k + 'px;height:' + fh * k + 'px;background-image:url(' + src + ');background-size:' + (strip ? f.im.naturalWidth * k : fw * k) + 'px ' + fh * k + 'px;animation:none"></span>';
    return '<span class="mmthumb" style="width:' + fw * k + 'px;height:' + fh * k + 'px;background-image:url(' + src + ');background-size:' + n * fw * k + 'px ' + fh * k + 'px;--n:' + n + ';--x1:' + (-n * fw * k) + 'px;--t:' + (n / a.fps).toFixed(2) + 's"></span>';
  }

  W.MMPet = {
    pets: PETS, props: PROPS, home: function (id) { return HOME_NAME[homeOf(id)]; }, homeId: homeOf,
    habitats: Object.keys(TH).map(function (k) { return { id: k, name: HOME_NAME[k] }; }),
    habitat: function (l) { var c = get('mmPetTh.' + (l || lab)); return TH[c] ? c : ''; },
    setHabitat: function (th, l) { put('mmPetTh.' + (l || lab), TH[th] ? th : ''); if (!l || l === lab) paintScene(); saved(l || lab); },
    // a little picture of a scene for the shop
    mini: function (th) { css(); return '<div class="mmhab mmmini" data-th="' + (TH[th] ? th : 'meadow') + '" aria-hidden="true"><div class="mmhab-bg"></div><div class="mmhab-floor"></div></div>'; },
    joy: function () { return Math.round(joy()); }, addJoy: function (n) { addJoy(n); }, visit: function () { return startVisit(); }, special: function () { if (pet) special(); },
    info: function (id) { return PBY[String(id || '').replace(/^pet:/, '')] || null; },
    prop: function (id) { return RBY[String(id || '').replace(/^acc:/, '')] || null; },
    acc: function (id) { return RBY[String(id || '').replace(/^acc:/, '')] || null; },
    egg: function () { return drawn('egg').src; },
    thumb: function (id, size) { var s = ART.sp[id]; css(); return s ? thumb(s.a.move || s.a.idle, size || 56) : ''; },
    propThumb: function (id, size) {
      var p = ART.props[id]; if (!p) return ''; css();
      if (p.draw) { var im = drawn(p.draw), k = Math.max(1, Math.floor((size || 48) / Math.max(im._w, im._h))); return '<img src="' + im.src + '" alt="" style="image-rendering:pixelated;width:' + im._w * k + 'px">'; }
      if (p.k != null) return thumb(null, size || 48, p.k);
      return thumb(p.a.idle, size || 48);
    },
    // is this accessory set out in this lab? (on = true / false sets it; each lab keeps its own choice)
    layout: function (l) { var o = {}, f = [], q; try { o = JSON.parse(get('mmPetHab.' + l) || '{}'); } catch (e) {} try { f = JSON.parse(get('mmPetPropsOff.' + l) || '[]'); } catch (e) {} return { pos: o, off: f, pers: get('mmPetPers.' + l) || '', th: get('mmPetTh.' + l) || '', j: joyRaw(l) || undefined }; },
    setLayout: function (l, h) { if (!h) return; put('mmPetHab.' + l, JSON.stringify(h.pos || {})); put('mmPetPropsOff.' + l, JSON.stringify(h.off || [])); if (h.pers && PERS[h.pers]) put('mmPetPers.' + l, h.pers); if (h.th != null) put('mmPetTh.' + l, TH[h.th] ? h.th : '');
      var mj = joyRaw(l); if (Array.isArray(h.j) && (!mj || h.j[1] > mj[1])) put('mmPetJoy.' + l, JSON.stringify(h.j));
      paintCtl(); if (l === lab) { paintScene(); paintStat(); } },
    propOn: function (id, on, labId) {
      var key = 'mmPetPropsOff.' + (labId || lab), off = []; try { off = JSON.parse(get(key) || '[]'); } catch (e) {}
      if (on != null) { off = off.filter(function (x) { return x !== id; }); if (!on) off.push(id); put(key, JSON.stringify(off)); syncProps();  saved(labId || lab); }
      return off.indexOf(id) < 0;
    },
    resetHabitat: function (labId) { put('mmPetHab.' + (labId || lab), '{}'); props.forEach(function (p) { p.free = false; }); props.forEach(function (p, i) { p.fx = (i + .5) / props.length * .8 + .15; p.alt = 0; }); },
    // state: { lab, sp, name, hatched, prog (0..1), props: [ids] } or null; sp '' = this lab has no pet yet. opts: { onHatch(sp), onOpen() }
    set: function (state, o) {
      opt = o || opt; css(); ensureHab();
      var wasEgg = st && st.sp && !st.hatched, sameSp = st && state && st.sp === state.sp;
      if (state && state.lab) lab = state.lab;
      st = state;
      paintScene();
      if (!st) { if (hab) hab.classList.add('off'); if (egg) { egg.remove(); egg = null; } if (pet) { pet.remove(); pet = null; cv = null; } return; }
      if (st.hatched && wasEgg && sameSp && egg) {
        layout(true);
        hatchAnim(function (r) {
          drawPet(); drawPickHint();
          if (r && pet) { P.x = Wh() * .2; P.alt = 20; P.vy = 260; P.bounces = 0; setMode('cheer'); setAnim('jump', true); fx('confetti', P.x, HH - 40, -30, -60, 2); fx('confetti', P.x, HH - 40, 30, -60, 2); }
          setTimeout(function () { say('Hi! I\'m ' + (st.name || (PBY[st.sp] || {}).name) + '! 💛', 3600); }, 700);
        });
        return;
      }
      drawEgg(); drawPet(); drawPickHint(); layout(true);
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
      if (pet && !greeted) { greeted = true; setTimeout(function () { if (!pointNext()) say('Hi! 👋', 2600); else lastSay = Date.now(); }, 1800); }
    },
    cheer: cheer, levelUp: levelUp, throwBall: throwBall, personalities: PERS_ORDER, personality: persId, say: function (t) { say(t); }, hi: function () { if (pet) hi(); }, point: function () { return pointNext(); },
    wants: function () { return !!(st && st.sp) && !suppressed(); },   // labkit.fitPage keeps room for the pet on the steps page
    roam: function () { return !RM(); },
    idleFor: function (ms) { lastInput = Date.now() - ms; },   // for testing: pretend the student has been away this long
    debug: function () { return { P: P, mode: mode, lab: lab, box: box, props: props.map(function (p) { return { id: p.id, fx: p.fx, alt: p.alt }; }), hab: hab && hab.getBoundingClientRect(), off: hab && hab.classList.contains('off') }; },
    server: function () { return { pets: PETS.map(function (p) { return p.id + ':' + p.r + ':' + p.name; }).join(','), accs: PROPS.map(function (a) { return a.id + ':prop:' + a.price + ':' + a.name; }).join(',') }; }
  };
})();
