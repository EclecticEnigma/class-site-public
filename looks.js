/* 🎨 Mr. Miller's Look library: color themes, background patterns, animations, pictures, fonts.
   One file used everywhere:
   - every tool (theme.js adds the 🎨 button; choice saved per browser as "mmLook")
   - the class-site pages (build-nav-tools.py inlines it; the site look comes from the Teacher Hub)
   - the Teacher Hub and Name Picker (copied to Source code/Looks.html by build-nav-tools.py)
   MMLook.apply(look, {target:"tool"|"site", mode:"dark"|"light"}) paints the page.
   MMLook.menu(host, look, onChange, opts) draws the picker into host. */
(function () {
  'use strict';
  // ---------- color helpers ----------
  function rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function hex(c) { return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function mix(a, b, t) { var x = rgb(a), y = rgb(b); return hex(x.map(function (v, i) { return v + (y[i] - v) * t; })); }
  function lum(h) { return rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function toHsl(h) { var c = rgb(h).map(function (v) { return v / 255; }), mx = Math.max.apply(0, c), mn = Math.min.apply(0, c), l = (mx + mn) / 2, s = 0, hu = 0, d = mx - mn;
    if (d) { s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); hu = mx === c[0] ? (c[1] - c[2]) / d + (c[1] < c[2] ? 6 : 0) : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4; hu *= 60; }
    return [hu, s, l]; }
  function fromHsl(hu, s, l) { function f(n) { var k = (n + hu / 30) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); } return hex([f(0), f(8), f(4)]); }
  // darken (or lighten) until the color reaches ratio r against bg
  function reach(c, bg, r) { var h = toHsl(c), dir = lum(bg) > 0.4 ? -1 : 1, l = h[2]; for (var i = 0; i < 60 && contrast(fromHsl(h[0], h[1], l), bg) < r; i++) l = Math.max(0, Math.min(1, l + dir * 0.015)); return fromHsl(h[0], h[1], l); }
  function alpha(c, a) { var x = rgb(c); return 'rgba(' + x.join(',') + ',' + a + ')'; }

  // ---------- themes: [name, bg, card, line, accent, highlight] (dark); light versions are made from these ----------
  var THEMES = {
    space: ['Space', '#12143D', '#1C1F5A', '#3A3F97', '#6B4EFF', '#FFD36B'],
    ocean: ['Ocean', '#04223A', '#0B3554', '#1D5C85', '#0077B6', '#90E0EF'],
    deepsea: ['Deep sea', '#021526', '#06243D', '#12456B', '#008C9E', '#48F5C9'],
    forest: ['Forest', '#0F2418', '#183626', '#2D5E40', '#2E8B57', '#FFD166'],
    jungle: ['Jungle', '#0B2117', '#143322', '#2D6A4F', '#40916C', '#FFB703'],
    sunset: ['Sunset', '#2A0F2E', '#3F1640', '#7A2E6E', '#C9184A', '#FFD166'],
    volcano: ['Volcano', '#1E0B07', '#33140D', '#6E2A17', '#C2410C', '#FFBA08'],
    candy: ['Candy', '#3D1A2E', '#52223F', '#8C3E6B', '#D6336C', '#FFD6A5'],
    bubblegum: ['Bubblegum', '#2B1036', '#3D1A4D', '#7A3E99', '#C2259E', '#8EF6E4'],
    lavender: ['Lavender', '#1E1633', '#2C2148', '#54458A', '#7B5CE0', '#F6C6FF'],
    royal: ['Royal', '#0D0B33', '#18154D', '#332E8F', '#4B3BFF', '#FFC93C'],
    galaxy: ['Galaxy', '#0A0118', '#170530', '#3A1670', '#8E2DE2', '#5CE1E6'],
    aurora: ['Aurora', '#04161F', '#0A2633', '#155263', '#0F8B8D', '#CBFF8C'],
    arctic: ['Arctic', '#0B1C2C', '#132D45', '#2C5878', '#2F7FB5', '#E0FBFC'],
    winter: ['Winter', '#0E1A2B', '#172A42', '#33557D', '#3A7BD5', '#FFFFFF'],
    midnight: ['Midnight', '#0B0F19', '#151B2B', '#2A3550', '#2F6BEB', '#F2C94C'],
    neon: ['Neon', '#000000', '#0D0D12', '#2A2A3A', '#B5179E', '#39FF14'],
    retro: ['Retro', '#1F1A2E', '#2E2640', '#5A4A7A', '#D64545', '#FFE66D'],
    arcade: ['Arcade', '#0D0221', '#190535', '#3D1A78', '#E0115F', '#00F5D4'],
    coffee: ['Coffee', '#1C130E', '#2A1D15', '#5A4033', '#9C6644', '#F3D5B5'],
    desert: ['Desert', '#2A1B0E', '#3B2716', '#6E4D2C', '#B5702A', '#FFE8A3'],
    pumpkin: ['Pumpkin', '#24130A', '#361D10', '#6B3A1E', '#C25E00', '#FFD23F'],
    cherry: ['Cherry blossom', '#2A0E17', '#3D1522', '#7A2E44', '#D1345B', '#FFC2D1'],
    spring: ['Spring', '#142313', '#1E351D', '#3E6B3B', '#C2185B', '#C7F9CC'],
    mint: ['Mint', '#0C2420', '#133631', '#24655B', '#13856B', '#FFF3B0'],
    lime: ['Lime', '#121F0A', '#1C3010', '#3B5E22', '#4C8C1A', '#FFCA3A'],
    chalkboard: ['Chalkboard', '#1F3A2E', '#284A3B', '#3F6E58', '#2F7A57', '#F4F1DE'],
    guam: ['Guam', '#001A44', '#002A63', '#1F4A8A', '#C8102E', '#5FD3EA'],
    tropical: ['Tropical', '#06262B', '#0B3A40', '#1B6A73', '#E4572E', '#FFC857'],
    rainbow: ['Rainbow', '#1A1A2E', '#24243F', '#44446E', '#4D6BFF', '#FFD23F'],
    blackgold: ['Black & gold', '#000000', '#141414', '#333333', '#8A6A00', '#FFC72C'],
    slate: ['Slate', '#16191D', '#1F242A', '#3A434D', '#4F6F8F', '#E6C229'],
    mono: ['Mono', '#111111', '#1C1C1C', '#3A3A3A', '#555555', '#FFFFFF'],
    contrast: ['High contrast', '#000000', '#000000', '#FFFFFF', '#0000CC', '#FFD400'],
    // from the Name Picker wheel's color sets
    pastel: ['Pastel', '#2B2D42', '#383A55', '#5C5F85', '#9B5DE5', '#FFD6A5'],
    fire: ['Fire', '#1A0306', '#2E0A0E', '#6A040F', '#D00000', '#FFBA08'],
    ice: ['Ice', '#03045E', '#0A1170', '#1F3A9E', '#0096C7', '#CAF0F8'],
    berry: ['Berry', '#2B0510', '#3F0A1A', '#800F2F', '#C9184A', '#FFCCD5'],
    citrus: ['Citrus', '#1F2A0A', '#2C3A10', '#55701F', '#F77F00', '#FFD60A'],
    coral: ['Coral reef', '#072A33', '#0D3B47', '#1F6A78', '#FF6F61', '#CBF3F0'],
    beach: ['Beach day', '#062A35', '#0C3B49', '#1E6A7D', '#2EC4B6', '#F6E7CB'],
    autumn: ['Autumn', '#2B1408', '#3D1E0E', '#7F5539', '#D9480F', '#FCC419'],
    halloween: ['Spooky', '#0B0B0B', '#1A1A1A', '#3A2A4A', '#8A2BE2', '#FF7518'],
    holiday: ['Holiday', '#0B1F14', '#14301F', '#2D6A4F', '#C1121F', '#FFD166'],
    valentine: ['Valentine', '#2B0510', '#3D0A1A', '#7A1E3A', '#FF4D6D', '#FFF0F3'],
    earth: ['Earth', '#1C130E', '#2A1D15', '#556B2F', '#8A9A5B', '#FED8B1']
  };
  var CYAN = '#5FD3EA', PINK = '#F06BAA';

  // palette for a theme + mode → the token names every page uses
  function palette(key, mode) {
    var t = THEMES[key] || THEMES.space, bg = t[1], card = t[2], line = t[3], acc = t[4], hi = t[5], ink, muted, field;
    if (mode === 'light') {
      var hu = toHsl(acc)[0];
      bg = fromHsl(hu, 0.5, 0.965); card = '#FFFFFF'; field = '#FFFFFF'; line = fromHsl(hu, 0.35, 0.84);
      ink = fromHsl(hu, 0.45, 0.13); muted = reach(fromHsl(hu, 0.2, 0.4), card, 5);
      acc = reach(acc, '#FFFFFF', 4.6); hi = reach(hi, '#FFFFFF', 4.6);
      if (key === 'contrast') { bg = '#FFFFFF'; line = '#000000'; ink = '#000000'; muted = '#000000'; acc = '#0000CC'; hi = '#000000'; }
    } else {
      ink = key === 'contrast' ? '#FFFFFF' : mix('#FFFFFF', hi, 0.06); field = mix(bg, '#000000', 0.25);
      muted = key === 'contrast' ? '#FFFFFF' : reach(mix(ink, line, 0.35), card, 5.5);
      if (contrast(acc, '#FFFFFF') < 4.5) acc = reach(acc, '#FFFFFF', 4.5);
    }
    var accInk = mode === 'light' ? acc : reach(mix(acc, '#FFFFFF', 0.45), card, 5);
    return { bg: bg, card: card, field: field, line: line, accent: acc, accentInk: accInk, hi: hi, ink: ink, muted: muted,
      hover: mix(card, acc, mode === 'light' ? 0.08 : 0.22), hoverline: mix(line, acc, 0.5), glow: mix(bg, acc, mode === 'light' ? 0.1 : 0.3),
      ph: mix(muted, card, 0.3), onAccent: contrast(acc, '#FFFFFF') >= 4.5 ? '#FFFFFF' : '#111111', panel2: mix(card, line, 0.25) };
  }

  // ---------- background patterns (SVG tiles) ----------
  var SH = { // [name, size, svg body using {c} for the color]
    dots: ['Dots', 28, '<circle cx="14" cy="14" r="2.4" fill="{c}"/>'],
    polka: ['Polka dots', 48, '<circle cx="12" cy="12" r="6" fill="{c}"/><circle cx="36" cy="36" r="6" fill="{c}"/>'],
    grid: ['Grid', 40, '<path d="M40 0H0V40" fill="none" stroke="{c}" stroke-width="1.5"/>'],
    graph: ['Graph paper', 60, '<path d="M60 0H0V60" fill="none" stroke="{c}" stroke-width="2"/><path d="M20 0V60M40 0V60M0 20H60M0 40H60" stroke="{c}" stroke-width=".7"/>'],
    notebook: ['Notebook', 32, '<path d="M0 31H32" stroke="{c}" stroke-width="1.5"/>'],
    stripes: ['Stripes', 24, '<path d="M-6 6L6-6M-6 30L30-6M18 30L30 18" stroke="{c}" stroke-width="5"/>'],
    pinstripe: ['Pinstripe', 18, '<path d="M9 0V18" stroke="{c}" stroke-width="1.2"/>'],
    plaid: ['Plaid', 48, '<path d="M0 12H48M0 36H48" stroke="{c}" stroke-width="6" opacity=".6"/><path d="M12 0V48M36 0V48" stroke="{c}" stroke-width="6" opacity=".6"/><path d="M0 24H48M24 0V48" stroke="{c}" stroke-width="1.5"/>'],
    crosshatch: ['Crosshatch', 20, '<path d="M0 0L20 20M20 0L0 20" stroke="{c}" stroke-width="1.2"/>'],
    zigzag: ['Zigzag', 40, '<path d="M0 25L10 15L20 25L30 15L40 25" fill="none" stroke="{c}" stroke-width="3"/>'],
    chevron: ['Chevrons', 40, '<path d="M0 10L20 25L40 10M0 30L20 45L40 30" fill="none" stroke="{c}" stroke-width="3"/>'],
    waves: ['Waves', 60, '<path d="M0 20Q15 5 30 20T60 20M0 50Q15 35 30 50T60 50" fill="none" stroke="{c}" stroke-width="3"/>'],
    checks: ['Checks', 40, '<rect width="20" height="20" fill="{c}"/><rect x="20" y="20" width="20" height="20" fill="{c}"/>'],
    diamonds: ['Diamonds', 40, '<path d="M20 4L36 20L20 36L4 20Z" fill="none" stroke="{c}" stroke-width="2"/>'],
    triangles: ['Triangles', 40, '<path d="M20 6L34 32H6Z" fill="{c}"/>'],
    plus: ['Plus signs', 36, '<path d="M18 10V26M10 18H26" stroke="{c}" stroke-width="3" stroke-linecap="round"/>'],
    crosses: ['X marks', 36, '<path d="M12 12L24 24M24 12L12 24" stroke="{c}" stroke-width="3" stroke-linecap="round"/>'],
    rings: ['Rings', 44, '<circle cx="22" cy="22" r="11" fill="none" stroke="{c}" stroke-width="2.5"/>'],
    honeycomb: ['Honeycomb', 56, '<path d="M14 0L28 8V24L14 32L0 24V8ZM42 24L56 32V48L42 56L28 48V32Z" fill="none" stroke="{c}" stroke-width="2"/>'],
    bricks: ['Bricks', 48, '<path d="M0 0H48V24H0ZM24 24V48M0 24H48" fill="none" stroke="{c}" stroke-width="2"/>'],
    scales: ['Scales', 40, '<path d="M0 20A20 20 0 0 1 40 20M-20 40A20 20 0 0 1 20 40M20 40A20 20 0 0 1 60 40" fill="none" stroke="{c}" stroke-width="2"/>'],
    circuit: ['Circuit', 60, '<path d="M0 15H20V40H45V60M60 30H40V10" fill="none" stroke="{c}" stroke-width="2"/><circle cx="20" cy="15" r="3" fill="{c}"/><circle cx="40" cy="10" r="3" fill="{c}"/><circle cx="45" cy="40" r="3" fill="{c}"/>'],
    confetti: ['Confetti', 70, '<rect x="8" y="10" width="8" height="4" fill="{c}" transform="rotate(30 12 12)"/><rect x="40" y="18" width="8" height="4" fill="{c2}" transform="rotate(-40 44 20)"/><rect x="22" y="44" width="8" height="4" fill="{c3}" transform="rotate(60 26 46)"/><circle cx="56" cy="54" r="3" fill="{c2}"/><circle cx="12" cy="60" r="2.5" fill="{c3}"/>'],
    bubbles: ['Bubbles', 80, '<circle cx="20" cy="20" r="10" fill="none" stroke="{c}" stroke-width="2"/><circle cx="58" cy="44" r="6" fill="none" stroke="{c}" stroke-width="2"/><circle cx="30" cy="64" r="4" fill="none" stroke="{c}" stroke-width="2"/>'],
    terrazzo: ['Terrazzo', 80, '<path d="M10 12l8-4 3 7-7 3z" fill="{c}"/><path d="M50 20l9 2-3 7-8-3z" fill="{c2}"/><path d="M28 50l7-6 5 6-6 5z" fill="{c3}"/><path d="M62 60l6 1-1 6-6-2z" fill="{c}"/>'],
    topo: ['Topographic', 120, '<path d="M0 30C30 10 50 50 80 30S120 10 120 30M0 70C25 50 60 90 90 65S115 55 120 70M0 105C30 90 50 120 85 100S115 95 120 105" fill="none" stroke="{c}" stroke-width="1.6"/>']
  };
  var GLYPHS = { // [name, characters] drawn as text tiles
    stars: ['Stars', '★ ✦'], sparkles: ['Sparkles', '✨'], hearts: ['Hearts', '♥ ♡'], notes: ['Music', '♪ ♫'],
    snow: ['Snowflakes', '❄ ❅'], clouds: ['Clouds', '☁'], moons: ['Moons', '☾ ✧'], books: ['Books', '📚'], pencils: ['Pencils', '✏️'],
    planets: ['Planets', '🪐 ⭐'], rockets: ['Rockets', '🚀'], paws: ['Paws', '🐾'], leaves: ['Leaves', '🍃 🍂'], flowers: ['Flowers', '🌸 🌼'],
    shells: ['Shells', '🐚 🐠'], palms: ['Palm trees', '🌴 🌺'], sports: ['Sports', '⚽ 🏀'], apples: ['Apples', '🍎'], bulbs: ['Light bulbs', '💡'],
    abc: ['ABC', 'A B C'], math: ['Math', '+ − × ÷'], quest: ['Question marks', '? !'], dino: ['Dinosaurs', '🦕 🦖'], fruit: ['Fruit', '🍓 🍋']
  };
  var PATTERNS = { none: ['None'] };
  Object.keys(SH).forEach(function (k) { PATTERNS[k] = SH[k]; });
  Object.keys(GLYPHS).forEach(function (k) { PATTERNS[k] = GLYPHS[k]; });

  function svgUri(s) { return 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")'; }
  // one tile; c = pattern color, a = strength 0..1
  function patternBg(key, p, a) {
    if (!key || key === 'none') return '';
    var c = p.hi, c2 = p.accentInk, c3 = CYAN;
    var t = tile(key, c, c2, c3, a);
    return svgUri(t[0]) + ' 0 0/' + t[1] + 'px ' + t[1] + 'px';
  }
  // [svg text, size] for one pattern tile; also used by the Name Picker wheel
  function tile(key, c, c2, c3, a) {
    if (SH[key]) {
      var sz = SH[key][1], body = SH[key][2].replace(/\{c\}/g, c).replace(/\{c2\}/g, c2).replace(/\{c3\}/g, c3);
      return ['<svg xmlns="http://www.w3.org/2000/svg" width="' + sz + '" height="' + sz + '" opacity="' + a + '">' + body + '</svg>', sz];
    }
    var g = (GLYPHS[key] || ['', '★'])[1].split(' '), s2 = 96;
    var t = g.map(function (ch, i) { return '<text x="' + (i ? 66 : 18) + '" y="' + (i ? 76 : 34) + '" font-size="' + (i ? 20 : 24) + '" text-anchor="middle" fill="' + (i ? c2 : c) + '" font-family="Segoe UI Emoji,Apple Color Emoji,Noto Color Emoji,sans-serif">' + ch.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</text>'; }).join('');
    return ['<svg xmlns="http://www.w3.org/2000/svg" width="' + s2 + '" height="' + s2 + '" opacity="' + a + '">' + t + '</svg>', s2];
  }

  // ---------- animations ----------
  var FX = { none: 'None', twinkle: 'Twinkling stars', snow: 'Snow', bubbles: 'Bubbles', confetti: 'Confetti', fireflies: 'Fireflies', rain: 'Rain',
    leaves: 'Falling leaves', petals: 'Flower petals', hearts: 'Floating hearts', sparkles: 'Sparkles', shooting: 'Shooting stars', aurora: 'Aurora glow',
    drift: 'Moving pattern', balloons: 'Balloons', fish: 'Swimming fish' };
  var FX_CSS = '#mmFx{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}#mmFx i{position:absolute;display:block;font-style:normal;will-change:transform,opacity}' +
    '@keyframes mmTw{0%,100%{opacity:.15;transform:scale(.6)}50%{opacity:1;transform:scale(1)}}' +
    '@keyframes mmFall{from{transform:translate3d(0,-12vh,0) rotate(0)}to{transform:translate3d(var(--dx,0),112vh,0) rotate(var(--rot,0deg))}}' +
    '@keyframes mmRise{from{transform:translate3d(0,0,0);opacity:0}10%{opacity:1}to{transform:translate3d(var(--dx,0),-115vh,0);opacity:.2}}' +
    '@keyframes mmWander{0%{transform:translate(0,0);opacity:.2}25%{opacity:1}50%{transform:translate(var(--dx),var(--dy));opacity:.4}75%{opacity:1}100%{transform:translate(0,0);opacity:.2}}' +
    '@keyframes mmShoot{0%{transform:translate(0,0) rotate(-35deg);opacity:0}5%{opacity:1}20%{transform:translate(-60vw,40vh) rotate(-35deg);opacity:0}100%{opacity:0}}' +
    '@keyframes mmBlob{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(var(--dx),var(--dy)) scale(1.25)}}' +
    '@keyframes mmSwim{from{transform:translateX(-15vw) scaleX(-1)}to{transform:translateX(115vw) scaleX(-1)}}' +
    '@keyframes mmDrift{from{background-position:0 0}to{background-position:480px 240px}}';
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function buildFx(kind, p) {
    var box = document.getElementById('mmFx'); if (box) box.remove();
    if (!kind || kind === 'none' || kind === 'drift') return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    box = document.createElement('div'); box.id = 'mmFx'; box.setAttribute('aria-hidden', 'true');
    var html = '', n = { aurora: 4, shooting: 5, fish: 7, balloons: 10, rain: 60 }[kind] || 34, cols = [p.hi, p.accentInk, CYAN, PINK, '#7BE3A5'];
    for (var i = 0; i < n; i++) {
      var L = rnd(0, 100).toFixed(1) + 'vw', T = rnd(0, 100).toFixed(1) + 'vh', d = rnd(0, 12).toFixed(2), s, st;
      switch (kind) {
        case 'twinkle': s = rnd(2, 5); st = 'left:' + L + ';top:' + T + ';width:' + s + 'px;height:' + s + 'px;border-radius:50%;background:' + p.hi + ';box-shadow:0 0 6px ' + p.hi + ';animation:mmTw ' + rnd(2, 5).toFixed(1) + 's ' + d + 's infinite ease-in-out'; break;
        case 'snow': s = rnd(3, 8); st = 'left:' + L + ';top:0;width:' + s + 'px;height:' + s + 'px;border-radius:50%;background:#fff;opacity:.8;--dx:' + rnd(-8, 8).toFixed(1) + 'vw;animation:mmFall ' + rnd(9, 18).toFixed(1) + 's -' + d + 's infinite linear'; break;
        case 'rain': st = 'left:' + L + ';top:0;width:1.5px;height:' + rnd(14, 26).toFixed(0) + 'px;background:' + alpha(CYAN, 0.6) + ';animation:mmFall ' + rnd(0.7, 1.3).toFixed(2) + 's -' + rnd(0, 2).toFixed(2) + 's infinite linear'; break;
        case 'bubbles': s = rnd(8, 26); st = 'left:' + L + ';bottom:-30px;width:' + s + 'px;height:' + s + 'px;border-radius:50%;border:2px solid ' + alpha(CYAN, 0.6) + ';--dx:' + rnd(-6, 6).toFixed(1) + 'vw;animation:mmRise ' + rnd(10, 20).toFixed(1) + 's -' + d + 's infinite ease-in'; break;
        case 'balloons': s = rnd(26, 40); st = 'left:' + L + ';bottom:-60px;font-size:' + s + 'px;--dx:' + rnd(-5, 5).toFixed(1) + 'vw;animation:mmRise ' + rnd(14, 24).toFixed(1) + 's -' + rnd(0, 20).toFixed(1) + 's infinite linear'; html += '<i style="' + st + '">🎈</i>'; continue;
        case 'confetti': st = 'left:' + L + ';top:0;width:' + rnd(6, 10).toFixed(0) + 'px;height:' + rnd(3, 6).toFixed(0) + 'px;background:' + cols[i % 5] + ';--dx:' + rnd(-10, 10).toFixed(1) + 'vw;--rot:' + rnd(360, 1080).toFixed(0) + 'deg;animation:mmFall ' + rnd(7, 14).toFixed(1) + 's -' + d + 's infinite linear'; break;
        case 'fireflies': s = rnd(3, 6); st = 'left:' + L + ';top:' + T + ';width:' + s + 'px;height:' + s + 'px;border-radius:50%;background:#FFF59D;box-shadow:0 0 10px 3px rgba(255,245,157,.7);--dx:' + rnd(-12, 12).toFixed(1) + 'vw;--dy:' + rnd(-12, 12).toFixed(1) + 'vh;animation:mmWander ' + rnd(8, 16).toFixed(1) + 's -' + d + 's infinite ease-in-out'; break;
        case 'leaves': case 'petals': case 'hearts': case 'sparkles':
          var ch = { leaves: ['🍃', '🍂', '🍁'], petals: ['🌸', '💮', '🌼'], hearts: ['💜', '💛', '💙', '♥'], sparkles: ['✨', '✦', '⭐'] }[kind];
          var up = kind === 'hearts' || kind === 'sparkles';
          st = 'left:' + L + ';' + (up ? 'bottom:-40px' : 'top:0') + ';font-size:' + rnd(14, 28).toFixed(0) + 'px;--dx:' + rnd(-10, 10).toFixed(1) + 'vw;--rot:' + rnd(-360, 360).toFixed(0) + 'deg;opacity:.85;animation:' + (up ? 'mmRise' : 'mmFall') + ' ' + rnd(10, 20).toFixed(1) + 's -' + rnd(0, 20).toFixed(1) + 's infinite linear';
          html += '<i style="' + st + '">' + ch[i % ch.length] + '</i>'; continue;
        case 'shooting': st = 'left:' + rnd(40, 110).toFixed(0) + 'vw;top:' + rnd(-10, 40).toFixed(0) + 'vh;width:120px;height:2px;background:linear-gradient(90deg,#fff,transparent);animation:mmShoot ' + rnd(6, 12).toFixed(1) + 's ' + rnd(0, 10).toFixed(1) + 's infinite ease-out'; break;
        case 'aurora': s = rnd(35, 60); st = 'left:' + rnd(-10, 70).toFixed(0) + 'vw;top:' + rnd(-10, 60).toFixed(0) + 'vh;width:' + s + 'vw;height:' + s + 'vh;border-radius:50%;background:' + alpha(cols[i % 3], 0.22) + ';filter:blur(60px);--dx:' + rnd(-15, 15).toFixed(0) + 'vw;--dy:' + rnd(-10, 10).toFixed(0) + 'vh;animation:mmBlob ' + rnd(14, 24).toFixed(0) + 's infinite ease-in-out'; break;
        case 'fish': st = 'left:0;top:' + rnd(10, 90).toFixed(0) + 'vh;font-size:' + rnd(22, 36).toFixed(0) + 'px;animation:mmSwim ' + rnd(18, 34).toFixed(0) + 's -' + rnd(0, 30).toFixed(0) + 's infinite linear'; html += '<i style="' + st + '">' + ['🐠', '🐟', '🐡', '🐢'][i % 4] + '</i>'; continue;
      }
      html += '<i style="' + st + '"></i>';
    }
    box.innerHTML = html;
    (document.body || document.documentElement).appendChild(box);
  }

  // ---------- fonts / sizes / corners ----------
  var FONTS = { lexend: ['Lexend', 'Lexend'], comfortaa: ['Comfortaa', 'Comfortaa:wght@400;700'], fredoka: ['Fredoka', 'Fredoka:wght@400;600'],
    nunito: ['Nunito', 'Nunito:wght@400;700'], quicksand: ['Quicksand', 'Quicksand:wght@400;700'], poppins: ['Poppins', 'Poppins:wght@400;600'],
    baloo: ['Baloo 2', 'Baloo+2:wght@400;700'], atkinson: ['Atkinson Hyperlegible', 'Atkinson+Hyperlegible:wght@400;700'], andika: ['Andika', 'Andika:wght@400;700'],
    patrick: ['Patrick Hand', 'Patrick+Hand'], schoolbell: ['Schoolbell', 'Schoolbell'], chewy: ['Chewy', 'Chewy'], bubblegum: ['Bubblegum Sans', 'Bubblegum+Sans'],
    space: ['Space Grotesk', 'Space+Grotesk:wght@400;700'], merri: ['Merriweather', 'Merriweather:wght@400;700'], mono: ['JetBrains Mono', 'JetBrains+Mono:wght@400;700'],
    bangers: ['Bangers', 'Bangers'], pacifico: ['Pacifico', 'Pacifico'], luckiest: ['Luckiest Guy', 'Luckiest+Guy'], marker: ['Permanent Marker', 'Permanent+Marker'], press: ['Press Start 2P', 'Press+Start+2P'] };
  var SIZES = { s: ['Small', 0.92], m: ['Normal', 1], l: ['Large', 1.1], xl: ['Extra large', 1.25] };
  var CORNERS = { round: 'Round', soft: 'Soft', square: 'Square' };

  var DEFAULT = { theme: 'space', pat: 'none', patA: 0.14, fx: 'none', img: '', imgA: 0.35, stk: '', font: 'lexend', size: 'm', corner: 'round' };
  function norm(l) { var o = {}; l = l || {}; Object.keys(DEFAULT).forEach(function (k) { o[k] = l[k] == null ? DEFAULT[k] : l[k]; });
    if (!THEMES[o.theme]) o.theme = 'space'; if (!PATTERNS[o.pat]) o.pat = 'none'; if (!FX[o.fx]) o.fx = 'none'; if (!FONTS[o.font]) o.font = 'lexend'; if (!SIZES[o.size]) o.size = 'm'; if (!CORNERS[o.corner]) o.corner = 'round';
    o.patA = Math.max(0.04, Math.min(0.5, +o.patA || DEFAULT.patA)); o.imgA = Math.max(0.1, Math.min(1, +o.imgA || DEFAULT.imgA)); return o; }
  function isDefault(l) { l = norm(l); return Object.keys(DEFAULT).every(function (k) { return l[k] === DEFAULT[k]; }); }
  function cssUrl(u) { return 'url("' + String(u).replace(/["\\\n]/g, '') + '")'; }

  // ---------- paint ----------
  function apply(look, opts) {
    opts = opts || {}; look = norm(look);
    var mode = opts.mode || document.documentElement.getAttribute('data-mode') || 'dark', site = opts.target === 'site'; // site = the class-site/Hub token names
    var old = document.getElementById('mmLookCss'); if (old) old.remove();
    var bg = document.getElementById('mmBg'); if (bg) bg.remove();
    buildFx('none');
    var stk = document.getElementById('mmStk'); if (stk) stk.remove();
    if (isDefault(look)) return;
    var p = palette(look.theme, mode), css = '', R = ':root:root:root:root:root', lt = mode === 'light';
    if (look.theme !== 'space' || site) {
      css += R + '{color-scheme:' + (lt ? 'light' : 'dark') + ';--bg:' + p.bg + ';--card:' + (site ? p.panel2 : p.card) + ';--field:' + p.field + ';--ink:' + p.ink + ';--muted:' + p.muted +
        ';--accent:' + p.accent + ';--accent-ink:' + p.accentInk + ';--line:' + p.line + ';--gold:' + p.hi + ';--h1:' + (lt ? p.accentInk : p.hi) +
        ';--hover:' + p.hover + ';--hoverline:' + p.hoverline + ';--glow:' + p.glow + ';--ph:' + p.ph + ';--sel:' + p.hi + ';--panel:' + p.card + ';--violet:' + p.accent + '}' +
        'button.primary,button.go{color:' + p.onAccent + '}';
      if (look.theme === 'space' && site) css = ''; // the site already looks like Space (and has its own light mode where it has one)
    }
    var f = FONTS[look.font];
    if (look.font !== 'lexend') {
      if (!document.getElementById('mmFont-' + look.font)) { var lk = document.createElement('link'); lk.id = 'mmFont-' + look.font; lk.rel = 'stylesheet'; lk.href = 'https://fonts.googleapis.com/css2?family=' + f[1] + '&display=swap'; document.head.appendChild(lk); }
      css += 'body,button,input,select,textarea,h1,h2,h3{font-family:"' + f[0] + '",Lexend,sans-serif!important}';
    }
    if (look.size !== 'm') css += 'body{zoom:' + SIZES[look.size][1] + '}';
    if (look.corner !== 'round') { var r = look.corner === 'soft' ? 8 : 2; css += 'button:not(#mmMode):not(#mmLookBtn),.btn,input,select,textarea,.card,.panel,.tile{border-radius:' + r + 'px!important}'; }
    // background layer: glow, pattern, picture
    var layers = [], pb = patternBg(look.pat, p, look.patA);
    if (pb) layers.push(pb);
    if (look.img) { var tint = alpha(p.bg, (1 - look.imgA).toFixed(2)); layers.push('linear-gradient(' + tint + ',' + tint + ') 0 0/100% 100%', cssUrl(look.img) + ' center/cover no-repeat'); }
    layers.push('radial-gradient(1200px 500px at 50% -200px,' + p.glow + ' 0%,transparent 70%) 0 0/100% 100%');
    css += 'html{background:' + p.bg + '!important}body{background:transparent!important}' +
      '#mmBg{position:fixed;inset:0;z-index:-2;pointer-events:none;background:' + layers.join(',') + ';' + (look.fx === 'drift' && pb ? 'animation:mmDrift 40s linear infinite;' : '') + '}' + FX_CSS +
      '#mmStk{position:fixed;left:14px;bottom:14px;width:88px;height:88px;border-radius:50%;object-fit:cover;z-index:5;pointer-events:none;box-shadow:0 6px 20px rgba(0,0,0,.35);border:3px solid ' + p.hi + '}' +
      '@media print{#mmBg,#mmFx,#mmStk{display:none}}@media (prefers-reduced-motion:reduce){#mmBg{animation:none!important}}';
    var st = document.createElement('style'); st.id = 'mmLookCss'; st.textContent = css; document.head.appendChild(st);
    function addLayers() {
      var b = document.createElement('div'); b.id = 'mmBg'; b.setAttribute('aria-hidden', 'true'); document.body.insertBefore(b, document.body.firstChild);
      buildFx(look.fx, p);
      if (look.stk) { var im = document.createElement('img'); im.id = 'mmStk'; im.alt = ''; im.src = look.stk; document.body.appendChild(im); }
    }
    if (document.body) addLayers(); else document.addEventListener('DOMContentLoaded', addLayers, { once: true });
  }

  // ---------- pictures: shrink before saving ----------
  function shrink(file, max, square) {
    return new Promise(function (ok, bad) {
      var rd = new FileReader(); rd.onerror = bad;
      rd.onload = function () { var im = new Image(); im.onerror = function () { bad(new Error('Not a picture')); };
        im.onload = function () { var w = im.width, h = im.height, sx = 0, sy = 0, sw = w, sh = h;
          if (square) { var m = Math.min(w, h); sx = (w - m) / 2; sy = (h - m) / 2; sw = sh = m; w = h = Math.min(max, m); } else { var k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k); }
          var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, w, h);
          ok(c.toDataURL('image/jpeg', 0.82)); };
        im.src = rd.result; };
      rd.readAsDataURL(file);
    });
  }

  // ---------- the menu ----------
  var MENU_CSS = '.mml{font:15px/1.4 Lexend,Arial,sans-serif;color:var(--ink,#fff)}.mml h4{text-align:center;margin:16px 0 8px;font:700 12px Lexend,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--muted,#C5C8F2)}' +
    '.mml .g{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}.mml .g>.o{flex:0 0 100px}.mml .g.sm>.o{flex-basis:128px}' +
    '.mml .o{display:flex;flex-direction:column;align-items:center;gap:6px;min-height:44px;padding:8px 6px;border-radius:14px;border:1px solid var(--line,#3A3F97);background:var(--field,rgba(0,0,0,.2));color:var(--ink,#fff);font:600 12px Lexend,Arial,sans-serif;cursor:pointer;text-align:center}' +
    '.mml .o:hover{border-color:var(--accent,#6B4EFF)}.mml .o[aria-pressed=true]{border-color:var(--gold,#FFD36B);box-shadow:0 0 0 2px var(--gold,#FFD36B)}' +
    '.mml .sw{width:100%;height:44px;border-radius:9px;border:1px solid rgba(255,255,255,.25)}.mml .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center}' +
    '.mml .chip{min-height:40px;padding:6px 14px;border-radius:999px;border:1px solid var(--line,#3A3F97);background:var(--field,rgba(0,0,0,.2));color:var(--ink,#fff);font:600 14px Lexend,Arial,sans-serif;cursor:pointer}.mml .chip[aria-pressed=true]{background:var(--gold,#FFD36B);color:#12143D;border-color:var(--gold,#FFD36B)}' +
    '.mml label.rg{display:flex;align-items:center;justify-content:center;gap:10px;max-width:420px;margin:8px auto 0;font-size:14px;color:var(--muted,#C5C8F2)}.mml input[type=range]{flex:1;accent-color:var(--accent,#6B4EFF)}' +
    '.mml .pic{display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap}.mml .pic img{width:56px;height:56px;border-radius:12px;object-fit:cover;border:2px solid var(--gold,#FFD36B)}' +
    '.mml .top{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:4px}.mml .note{text-align:center;font-size:13px;color:var(--muted,#C5C8F2);margin:6px 0 0}' +
    '.mml .o:focus-visible,.mml .chip:focus-visible{outline:3px solid var(--gold,#FFD36B);outline-offset:2px}';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function menu(host, look, onChange, opts) {
    opts = opts || {}; look = norm(look);
    if (!document.getElementById('mmMenuCss')) { var s = document.createElement('style'); s.id = 'mmMenuCss'; s.textContent = MENU_CSS; document.head.appendChild(s); }
    var mode = function () { return document.documentElement.getAttribute('data-mode') || 'dark'; };
    function draw() {
      var p = palette(look.theme, mode()), h = '<div class="mml">';
      h += '<div class="top"><button type="button" class="chip" data-act="random">🎲 Surprise me</button><button type="button" class="chip" data-act="reset">↺ Reset to default</button></div>';
      if (opts.note) h += '<p class="note">' + esc(opts.note) + '</p>';
      h += '<h4>Color theme</h4><div class="g">' + Object.keys(THEMES).map(function (k) { var q = palette(k, mode());
        return '<button type="button" class="o" data-k="theme" data-v="' + k + '" aria-pressed="' + (look.theme === k) + '"><span class="sw" style="background:linear-gradient(135deg,' + q.bg + ' 0 40%,' + q.accent + ' 40% 70%,' + q.hi + ' 70%)"></span>' + esc(THEMES[k][0]) + '</button>'; }).join('') + '</div>';
      h += '<h4>Background pattern</h4><div class="g">' + Object.keys(PATTERNS).map(function (k) { var pb = ''; // swatch: tile shrunk to fit, quotes escaped for the style attribute
        if (k !== 'none') { var tl = tile(k, p.hi, p.accentInk, CYAN, 0.9), ts = Math.min(tl[1], 48); pb = svgUri(tl[0]).replace(/"/g, '&quot;') + ' 50% 50%/' + ts + 'px ' + ts + 'px'; }
        return '<button type="button" class="o" data-k="pat" data-v="' + k + '" aria-pressed="' + (look.pat === k) + '"><span class="sw" style="background:' + (pb ? pb + ',' : '') + p.bg + '"></span>' + esc(PATTERNS[k][0]) + '</button>'; }).join('') + '</div>';
      h += '<label class="rg">Pattern strength <input type="range" min="4" max="50" data-k="patA" value="' + Math.round(look.patA * 100) + '"></label>';
      h += '<h4>Animation</h4><div class="row">' + Object.keys(FX).map(function (k) { return '<button type="button" class="chip" data-k="fx" data-v="' + k + '" aria-pressed="' + (look.fx === k) + '">' + esc(FX[k]) + '</button>'; }).join('') + '</div>';
      h += '<p class="note">Animations stay off for anyone whose device asks for less motion.</p>';
      h += '<h4>Background picture</h4><div class="pic">' + (look.img ? '<img src="' + esc(look.img) + '" alt="Current background picture">' : '') +
        '<button type="button" class="chip" data-act="pick" data-v="img">🖼️ ' + (look.img ? 'Change' : 'Upload') + ' picture</button>' + (look.img ? '<button type="button" class="chip" data-act="clear" data-v="img">✕ Remove</button>' : '') + '</div>' +
        (look.img ? '<label class="rg">Picture strength <input type="range" min="10" max="100" data-k="imgA" value="' + Math.round(look.imgA * 100) + '"></label>' : '');
      h += '<h4>Sticker in the corner</h4><div class="pic">' + (look.stk ? '<img src="' + esc(look.stk) + '" alt="Current sticker">' : '') +
        '<button type="button" class="chip" data-act="pick" data-v="stk">⭐ ' + (look.stk ? 'Change' : 'Upload') + ' sticker</button>' + (look.stk ? '<button type="button" class="chip" data-act="clear" data-v="stk">✕ Remove</button>' : '') + '</div>';
      h += '<h4>Font</h4><div class="row">' + Object.keys(FONTS).map(function (k) { return '<button type="button" class="chip" data-k="font" data-v="' + k + '" aria-pressed="' + (look.font === k) + '" style="font-family:\'' + FONTS[k][0] + '\',Lexend,sans-serif">' + esc(FONTS[k][0]) + '</button>'; }).join('') + '</div>';
      h += '<h4>Text size</h4><div class="row">' + Object.keys(SIZES).map(function (k) { return '<button type="button" class="chip" data-k="size" data-v="' + k + '" aria-pressed="' + (look.size === k) + '">' + SIZES[k][0] + '</button>'; }).join('') + '</div>';
      h += '<h4>Corners</h4><div class="row">' + Object.keys(CORNERS).map(function (k) { return '<button type="button" class="chip" data-k="corner" data-v="' + k + '" aria-pressed="' + (look.corner === k) + '">' + CORNERS[k] + '</button>'; }).join('') + '</div>';
      h += '<input type="file" accept="image/*" hidden data-file></div>';
      host.innerHTML = h;
      // preview fonts in the font row
      if (!document.getElementById('mmFontPrev')) { var l = document.createElement('link'); l.id = 'mmFontPrev'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?' + Object.keys(FONTS).filter(function (x) { return x !== 'lexend'; }).map(function (x) { return 'family=' + FONTS[x][1]; }).join('&') + '&display=swap'; document.head.appendChild(l); }
    }
    function set(k, v) { look[k] = v; look = norm(look); onChange(look); var y = host.scrollTop; draw(); host.scrollTop = y; var b = host.querySelector('[data-k="' + k + '"][data-v="' + v + '"]'); if (b) b.focus(); }
    var picking = '';
    host.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !host.contains(b)) return;
      if (b.dataset.k) return set(b.dataset.k, b.dataset.v);
      var a = b.dataset.act;
      if (a === 'random') { var r = function (o) { var k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; }; look.theme = r(THEMES); look.pat = r(PATTERNS); look.fx = r(FX); onChange(look = norm(look)); draw(); }
      if (a === 'reset') { var keep = { img: '', stk: '' }; look = norm(keep); onChange(look); draw(); }
      if (a === 'clear') set(b.dataset.v, '');
      if (a === 'pick') { picking = b.dataset.v; host.querySelector('[data-file]').click(); }
    });
    host.addEventListener('input', function (e) { var t = e.target; if (t.type === 'range') { look[t.dataset.k] = t.value / 100; look = norm(look); onChange(look); } });
    host.addEventListener('change', function (e) {
      var t = e.target; if (!t.hasAttribute('data-file')) return; var f = t.files && t.files[0]; t.value = ''; if (!f) return;
      shrink(f, picking === 'stk' ? 240 : 1600, picking === 'stk').then(function (data) { return opts.upload ? opts.upload(data, picking) : data; })
        .then(function (url) { set(picking, url); }, function (err) { alert('Could not use that picture: ' + (err && err.message || err)); });
    });
    draw();
    return { redraw: draw, get: function () { return look; } };
  }

  // ---------- the class site's look: one row in the Teacher Tools sheet (collection "site", id "look") ----------
  // Everyone signed in to the school account can read it; only Mr. Miller's account can save it.
  var SITE_API = 'https://script.google.com/a/macros/gdoe.net/s/AKfycbxFMNKW97PUYM0a6Wle1f2ODBtPpTvEH3FlNR_a8adfiN_IWmTWAFjS2CgRUwD8vdMS/exec';
  function jsonp(params) {
    return new Promise(function (ok, bad) {
      if (window.MMKey && MMKey.on) return MMKey.jsonp(SITE_API, params, 15000, true).then(ok, bad);
      var cb = 'mmlk' + Date.now() + Math.floor(Math.random() * 1e6), s = document.createElement('script');
      var t = setTimeout(function () { done(); bad(new Error('timeout')); }, 15000);
      function done() { clearTimeout(t); try { delete window[cb]; } catch (e) { window[cb] = undefined; } s.remove(); }
      window[cb] = function (d) { done(); ok(d); };
      params.callback = cb; s.src = SITE_API + '?' + new URLSearchParams(params).toString();
      s.onerror = function () { done(); bad(new Error('Could not reach the class sheet.')); };
      (document.body || document.head).appendChild(s);
    });
  }
  function cached() { try { return JSON.parse(localStorage.getItem('mmSiteLook') || 'null'); } catch (e) { return null; } }
  // paint the cached site look now, then refresh it from the sheet; resolves with the look (or null)
  function siteLook(paint) {
    var c = cached(); if (paint !== false && c) apply(c, { target: 'site' });
    return jsonp({ action: 'list', collection: 'site' }).then(function (r) {
      if (!r || !r.ok) return c;
      var row = (r.rows || []).filter(function (x) { return x.id === 'look'; })[0], l = null;
      try { l = row ? JSON.parse(row.data) : null; } catch (e) {}
      try { if (l) localStorage.setItem('mmSiteLook', JSON.stringify(l)); else localStorage.removeItem('mmSiteLook'); } catch (e) {}
      if (paint !== false) apply(l, { target: 'site' });
      return l;
    }, function () { return c; });
  }
  function saveSiteLook(l) {
    l = norm(l);
    if (/^data:/.test(l.img) || /^data:/.test(l.stk)) return Promise.reject(new Error('Pictures for the whole site must be uploaded from the Hub.'));
    try { localStorage.setItem('mmSiteLook', JSON.stringify(l)); } catch (e) {}
    return jsonp({ action: 'save', collection: 'site', id: 'look', data: JSON.stringify(l) }).then(function (r) { if (!r || !r.ok) throw new Error(r && r.error || 'Not saved'); return r; });
  }

  // ---------- per-browser storage (tools) ----------
  function load(key) { try { return norm(JSON.parse(localStorage.getItem(key) || 'null')); } catch (e) { return norm(null); } }
  function save(key, look) { try { localStorage.setItem(key, JSON.stringify(norm(look))); return true; } catch (e) { return false; } }

  window.MMLook = { tile: tile, siteLook: siteLook, saveSiteLook: saveSiteLook, THEMES: THEMES, PATTERNS: PATTERNS, FX: FX, FONTS: FONTS, palette: palette, apply: apply, menu: menu, norm: norm, isDefault: isDefault, load: load, save: save, contrast: contrast };

  // self-checks: every theme keeps readable text in both modes
  Object.keys(THEMES).forEach(function (k) { ['dark', 'light'].forEach(function (m) { var p = palette(k, m);
    console.assert(contrast(p.ink, p.card) >= 7 && contrast(p.muted, p.card) >= 4.5 && contrast(p.onAccent, p.accent) >= 4.5, 'look contrast ' + k + ' ' + m); }); });
})();
