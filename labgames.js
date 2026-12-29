/* 🎮 LabGames: five question games any lab can add to its games grid, built from that lab's own items.
   Linked after labkit.js: <script src="labgames.js"></script> (sync-public copies every .js, like wordplay-data.js).
   Uses LabKit's shared parts: LabKit.levels / gameLevel / levelBest (the Level 1/2/3 row), LabKit.hit / miss (no points for guessing),
   LabKit.tourOnce (first-time tip), LabKit.unlocked('wordgames') (the 300-point lock, checked by the lab's own grid).
   Games pay no points (the server decides points; games are practice), like the other lab games.

   Games (key: Level 1 / Level 2 / Level 3):
     pairs  🧠 Memory pairs   4 pairs face up / 6 pairs face down / 8 pairs face down. Score = tries (fewer is better). Needs src.pairs().
     drop   💧 Answer drop    3 choices, slow / 4 choices / 5 choices, faster. Three misses end it. Score = right answers. Needs short answers.
     speed  ⚡ Speed round    90 s, 3 choices / 60 s, 4 choices / 60 s, and sometimes the answer is missing: pick "None of these".
     sort   ⚖️ True or false  6 cards, the right answer shown after a miss / 10 cards / 10 cards, and 3 wrong sorts end the round.
     climb  🪜 Climb          wrong = down 1 step, 3 choices / wrong = down 2 steps / wrong = back to the bottom. Score = questions to the top (fewer is better).
   Typed mode (src.typed): speed and climb show a word or line to type instead of choices (Typing Lab).

   API
     LabGames.info(k)                 → { n:name with emoji, r:one-line rule, lv:[Level 1 note, Level 3 note], unit, low }
     LabGames.pv(k, sample)           → preview HTML for the tile (sample = {q, a, w:[wrong], no:true = True or false card that is false} from the lab's own content; true content only)
     LabGames.best(labId, k)          → 'Best 7 on Level 2' or ''
     LabGames.play(k, host, src)      draws and runs the game inside host. src = {
         lab: 'lab id (same as LabKit.init id)', mc: (gameKey) => [{ q, a, w:[wrong answers; fewer than needed borrows other items' answers], not:[answers never to borrow], why }], pairs: () => [{ l, r }] (short both sides),
         typed: false | () => ['word or line', ...], own: true = use only each item's own wrong answers (items with 2 or 3 choices; no borrowing), qLabel: 'small label above a question' (optional), sortAsk: 'Is this answer right?' (optional),
         back: () => void (the lab's "← Games"), done: (k, score) => void (optional: the lab counts plays) }
     LabGames.stop()                  stops timers and keys (call it from the lab's stopGames)
   Every game: Level row first, Play again + ← Games at the end, wrong answers say why, real buttons (44px), works by touch at 320px wide. */
window.LabGames = (function () {
  var D = document, timers = [], keyFn = null, raf = 0;
  var INFO = {
    pairs: { n: '🧠 Memory pairs', r: 'Flip two cards to find a question and its answer', lv: ['4 pairs, and the cards stay face up.', '8 pairs, face down.'], unit: ' tries', low: true },
    drop: { n: '💧 Answer drop', r: 'Tap the right answer before the bubbles reach the floor', lv: ['3 choices, falling slowly.', '5 choices, and they fall faster.'], unit: '' },
    speed: { n: '⚡ Speed round', r: 'Answer as many as you can in 60 seconds', lv: ['90 seconds, and only 3 choices.', 'Sometimes the right answer is missing. Then pick “None of these”.'], unit: '' },
    sort: { n: '⚖️ True or false', r: 'Is the answer on the card true or false? Sort each card', lv: ['6 cards, and a miss shows the right answer.', 'Three wrong sorts end the round.'], unit: '' },
    climb: { n: '🪜 Climb', r: 'Each right answer is one step up. Reach the top in as few questions as you can', lv: ['3 choices, and a miss costs only 1 step.', 'A miss sends you back to the bottom.'], unit: ' questions', low: true }
  };
  var TINFO = { // typed versions (Typing Lab)
    speed: { n: '⚡ Speed words', r: 'Type each word right. As many as you can in 60 seconds', lv: ['90 seconds, and short words.', 'Whole lines instead of single words.'], unit: ' words' },
    climb: { n: '🪜 Type climb', r: 'Type each word to climb a step. A typo slides you down', lv: ['A typo costs only 1 step.', 'A typo sends you back to the bottom.'], unit: ' words', low: true }
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var shuf = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var uniq = function (a) { var s = {}; return a.filter(function (x) { x = String(x); if (s[x]) return false; s[x] = 1; return true; }); };
  var reduce = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var beep = function () { try { if (window.LabKit && LabKit.sound && !LabKit.sound()) return; var A = window.AudioContext || window.webkitAudioContext; if (!A) return; var c = beep.c = beep.c || new A(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 180; g.gain.value = .05; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .15); } catch (e) {} };
  var paused = function () { return D.hidden || (window.MMTour && MMTour.active && MMTour.active()); };
  // ALIAS: a second key for a game when the lab already uses the plain key for its own game (Revision Lab's Tone sort is 'sort')
  var ALIAS = { tf: 'sort' }, base = function (k) { return ALIAS[k] || k; };
  function info(k, typed) { k = base(k); return (typed && TINFO[k]) || INFO[k]; }

  function css() {
    if (D.getElementById('lgCss')) return;
    var s = D.createElement('style'); s.id = 'lgCss';
    s.textContent = [
      '.lg{max-width:900px;margin:0 auto}.lg .lgtop{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}.lg .lgnote{color:var(--muted);font-size:.9rem;flex:1 1 200px}',
      '.lg .lghd{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:10px;font-weight:700}',
      '.lg .lgchip{display:inline-flex;align-items:center;gap:4px;padding:4px 12px;border-radius:999px;border:1px solid var(--line);background:var(--field);font-weight:700}',
      '.lg .lgq{font-size:1.25rem;font-weight:700;line-height:1.4;margin:6px 0 12px;overflow-wrap:anywhere}.lg .lgql{color:var(--muted);font-size:.85rem;font-weight:600;margin:0}',
      '.lg .lgopts{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))}',
      '.lg .lgopts button,.lg .lgbin button{min-height:52px;text-align:left;border-radius:14px;padding:10px 14px;font-size:1.05rem;line-height:1.35;overflow-wrap:anywhere}',
      '.lg .lgopts button b{display:inline-grid;place-items:center;width:24px;height:24px;margin-right:8px;border-radius:7px;border:1px solid var(--line);font-size:.8rem}',
      '.lg .ok{border-color:var(--ok)!important;background:color-mix(in srgb,var(--ok) 24%,var(--card))!important}.lg .no{border-color:var(--bad)!important;background:color-mix(in srgb,var(--bad) 24%,var(--card))!important}',
      '.lg .lgfb{min-height:1.5em;margin-top:10px;font-weight:600}.lg .lgfb.good{color:var(--ok)}.lg .lgfb.bad{color:var(--bad)}',
      '.lg .lgbar{height:8px;border-radius:99px;background:var(--field);border:1px solid var(--line);overflow:hidden;margin:4px 0 10px}.lg .lgbar i{display:block;height:100%;background:var(--accent);transition:width .3s}',
      '.lg .lgend{text-align:center;padding:10px 0}.lg .lgend .lgbig{font-size:2.4rem;font-weight:800;margin:6px 0}.lg .lgrow{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:12px}',
      '.lg .lgrow button{min-height:44px}',
      '.lggrid{--gcols:3;display:flex;flex-wrap:wrap;justify-content:center;gap:12px}.lggrid .gtile{flex:0 0 calc((100% - (var(--gcols) - 1) * 12px) / var(--gcols));display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:12px;min-height:0;text-align:left;border-radius:18px;font-size:1.05rem;box-sizing:border-box}',
      '.lggrid .gtile>b{text-align:center}.lggrid .gtile small{font-weight:400;color:var(--muted);font-size:.88rem;line-height:1.35}.lggrid .gtile em{font-style:normal;font-size:.8rem;color:var(--gold)}',
      '@media(max-width:900px){.lggrid .gtile{flex-basis:calc((100% - 12px) / 2)}}@media(max-width:560px){.lggrid .gtile{flex-basis:100%}}',
      '.lggrid .gpv{position:relative;height:92px;border-radius:12px;background:var(--field,#24286b);border:1px solid var(--line);overflow:hidden;font:700 13px Lexend,sans-serif;color:var(--ink);box-sizing:border-box}',
      '.lg .lgname{margin:0 0 8px;font-size:1.15rem;text-align:center}',
      /* memory pairs */
      '.lg .lgmem{display:grid;gap:8px;grid-template-columns:repeat(4,1fr)}@media(max-width:560px){.lg .lgmem{grid-template-columns:repeat(2,1fr)}}',
      '.lg .lgmem button{min-height:72px;padding:6px;border-radius:12px;font-size:.95rem;line-height:1.25;overflow-wrap:anywhere;text-align:center}',
      '.lg .lgmem button.down{color:transparent;background:var(--accent);border-color:var(--accent)}.lg .lgmem button.down::after{content:"?";color:#fff;font-size:1.4rem}',
      '.lg .lgmem button.sel{outline:3px solid var(--gold);outline-offset:1px}.lg .lgmem button.got{opacity:.55;border-color:var(--ok);background:color-mix(in srgb,var(--ok) 20%,var(--card))}',
      '.lg .lgmem button.qs{font-weight:700}.lg .lgmem button.as{font-weight:500;font-style:italic}',
      /* answer drop */
      '.lg .lgsky{position:relative;height:min(46vh,320px);min-height:220px;border-radius:14px;border:1px solid var(--line);background:var(--field);overflow:hidden;display:grid;gap:6px;padding:6px}',
      '.lg .lgsky .lane{position:relative}.lg .lgsky .floor{position:absolute;left:0;right:0;bottom:0;height:6px;background:var(--bad);opacity:.6}',
      '.lg .lgsky button{position:absolute;left:0;right:0;top:0;min-height:48px;padding:6px 4px;border-radius:22px;font-size:.95rem;line-height:1.2;overflow-wrap:anywhere;text-align:center;will-change:transform}',
      '.lg .lgsky .tbar{position:absolute;left:0;bottom:0;height:6px;background:var(--gold)}',
      /* climb */
      '.lg .lgladder{display:flex;gap:3px;margin:4px 0 12px}.lg .lgladder i{flex:1;height:14px;border-radius:4px;background:var(--field);border:1px solid var(--line)}.lg .lgladder i.on{background:var(--ok);border-color:var(--ok)}',
      /* sort */
      '.lg .lgcard{padding:14px 16px;border-radius:14px;border:1px solid var(--line);background:var(--field);margin:6px 0 12px}.lg .lgcard .ans{display:block;margin-top:8px;font-size:1.15rem;font-weight:800;color:var(--accent-ink,var(--accent))}',
      '.lg .lgbin{display:grid;grid-template-columns:1fr 1fr;gap:10px}.lg .lgbin button{text-align:center;font-weight:700}',
      /* typed */
      '.lg .lgtype{width:100%;min-height:52px;font-size:1.3rem;padding:8px 12px;border-radius:12px;box-sizing:border-box}.lg .lgword{font:700 1.6rem/1.4 ui-monospace,Menlo,monospace;overflow-wrap:anywhere}',
      '.lg .lgword .y{color:var(--ok)}.lg .lgword .n{color:var(--bad);text-decoration:underline}',
      /* tile previews (92px, CSS only) */
      '.gpv.pv-lgpairs{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;padding:8px}.pv-lgpairs b{display:grid;place-items:center;border-radius:7px;background:var(--accent);color:#fff;font-size:11px;overflow:hidden;text-align:center;padding:1px}',
      '.pv-lgpairs b.f{background:var(--card);color:var(--ink);border:1px solid var(--line);animation:lgFlip 4s infinite}.pv-lgpairs b.f2{animation-delay:.5s}@keyframes lgFlip{0%,20%{background:var(--accent);color:transparent}30%,100%{background:var(--card)}}',
      '.gpv.pv-lgdrop{display:flex;flex-direction:column;padding:4px 6px;gap:3px}.pv-lgdrop .pq{font-size:11px;text-align:center}.pv-lgdrop .ln{flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:5px;position:relative}',
      '.pv-lgdrop .ln span{align-self:start;justify-self:center;max-width:100%;padding:2px 7px;border-radius:12px;background:var(--card);border:1px solid var(--line);font-size:11px;white-space:nowrap;overflow:hidden;animation:lgFall 3.6s linear infinite;transform:translateY(26px)}',
      '.pv-lgdrop .ln span.r{animation-name:lgFallR;border-color:var(--ok);background:color-mix(in srgb,var(--ok) 25%,var(--card))}@keyframes lgFall{0%{transform:translateY(0)}100%{transform:translateY(44px)}}@keyframes lgFallR{0%{transform:translateY(0);background:var(--card)}55%{transform:translateY(26px);background:var(--card)}60%,100%{transform:translateY(26px)}}',
      '.gpv.pv-lgspeed{display:flex;flex-direction:column;gap:3px;padding:3px 8px;font-size:11px;line-height:1.2}.pv-lgspeed>div{flex:none}.pv-lgspeed .hd{display:flex;justify-content:space-between;color:var(--muted)}.pv-lgspeed .pq{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.pv-lgspeed .o{display:grid;grid-template-columns:1fr 1fr;gap:4px}.pv-lgspeed .o span{padding:2px 6px;border-radius:7px;border:1px solid var(--line);background:var(--card);white-space:nowrap;overflow:hidden}.pv-lgspeed .o span.r{animation:lgOk 3s infinite}',
      '@keyframes lgOk{0%,40%{background:var(--card);border-color:var(--line)}50%,100%{background:color-mix(in srgb,var(--ok) 28%,var(--card));border-color:var(--ok)}}',
      '.gpv.pv-lgsort{display:flex;flex-direction:column;gap:5px;padding:6px 8px;font-size:11px}.pv-lgsort .cd{padding:4px 8px;border-radius:8px;background:var(--card);border:1px solid var(--line);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:lgSort 3.5s infinite}',
      '.pv-lgsort .bn{display:grid;grid-template-columns:1fr 1fr;gap:6px}.pv-lgsort .bn span{text-align:center;padding:3px;border-radius:8px;border:1px solid var(--line)}.pv-lgsort .bn span.r{animation:lgOk 3.5s infinite}',
      '@keyframes lgSort{0%,45%{transform:none;opacity:1}60%{transform:translate(' + '-22%,30px) scale(.6);opacity:0}61%,100%{transform:none;opacity:1}}',
      '.gpv.pv-lgclimb{display:flex;flex-direction:column;gap:5px;padding:6px 8px;font-size:11px}.pv-lgclimb .lad{display:flex;gap:2px}.gpv[class*="pv-lg"] .lad i{position:static;display:block;padding:0;flex:1;height:9px;border-radius:3px;background:var(--card);border:1px solid var(--line)}',
      '.gpv[class*="pv-lg"] .lad i.on{background:var(--ok);border-color:var(--ok)}.gpv[class*="pv-lg"] .lad i.nx{animation:lgStep 3s infinite}@keyframes lgStep{0%,55%{background:var(--card)}65%,100%{background:var(--ok);border-color:var(--ok)}}',
      '.pv-lgclimb .pq{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px}.pv-lgclimb .o{display:grid;grid-template-columns:repeat(auto-fit,minmax(60px,1fr));gap:4px}.pv-lgclimb .o span{padding:2px 5px;border-radius:7px;border:1px solid var(--line);background:var(--card);font-size:10px;line-height:1.2;max-height:40px;overflow:hidden}.pv-lgclimb .o span.r{animation:lgOk 3s infinite}',
      '.pv-lgtype .lad{display:flex;gap:2px;width:80%;margin:0 auto}.pv-lgtype .hd{display:flex;justify-content:space-between;width:80%;margin:0 auto;font-size:11px;font-weight:700}.pv-lgtype .bar{width:80%;margin:0 auto;height:5px;border-radius:3px;background:var(--line);overflow:hidden}.pv-lgtype .bar b{display:block;height:100%;background:var(--accent);animation:lgClk 3s linear infinite}@keyframes lgClk{0%{width:70%}100%{width:55%}}' +
      '.pv-lgtype .tw{font:700 15px ui-monospace,Menlo,monospace;text-align:center}.pv-lgtype .tb{margin:0 auto;width:80%;height:20px;border-radius:6px;border:1px solid var(--line);background:var(--card);font:600 12px ui-monospace,Menlo,monospace;padding:2px 6px;overflow:hidden;white-space:nowrap}',
      '.pv-lgtype .tb s{text-decoration:none;display:inline-block;overflow:hidden;vertical-align:top;white-space:nowrap;animation:lgTy 3s steps(6) infinite}@keyframes lgTy{0%{width:0}70%,100%{width:6ch}}',
      '.gpv.lgoff *{animation-play-state:paused!important}' +
    '@media (prefers-reduced-motion:reduce){.lg .lgbar i{transition:none}.gpv[class*="pv-lg"] *{animation:none!important}}'
    ].join('\n');
    D.head.appendChild(s);
  }

  function stop() { timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); timers = []; if (keyFn) D.removeEventListener('keydown', keyFn); keyFn = null; if (raf) cancelAnimationFrame(raf); raf = 0; }
  function later(f, ms) { timers.push(setTimeout(f, ms)); }
  function onKey(f) { if (keyFn) D.removeEventListener('keydown', keyFn); keyFn = function (e) { if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; f(e); }; D.addEventListener('keydown', keyFn); }

  function lvBest(lab, k) { try { var a = JSON.parse(localStorage.getItem('mmLevels') || '{}')[lab + '.' + k] || {}, l = +a.l || 2, b = (a.b || {})[l]; return b && (+b[0] || (INFO[base(k)] || {}).low) ? 'Best ' + b[0] + (b[1] || '') + ' on Level ' + l : ''; } catch (e) { return ''; } }

  // A question set: n questions with c choices (the right one included once, no repeats). Items without enough wrong answers borrow from other items' answers.
  function mcSet(src, c, n, k) {
    var all = (src.mc(k) || []).filter(function (x) { return x && x.q != null && x.a != null; }), out = [];
    if (!all.length) return out;
    var answers = uniq(all.map(function (x) { return x.a; })), list = shuf(all);
    for (var i = 0; out.length < n && i < n * 4; i++) {
      var x = list[i % list.length], w = uniq(shuf((x.w || []).filter(function (y) { return String(y) !== String(x.a); }))); // the item's own wrong answers come first
      // borrowed answers from other items: never one that matches this answer or its "not" list, ignoring case and an end mark
      var nm = function (y) { return String(y).toLowerCase().replace(/[.!?]$/, ''); }, bad = [x.a].concat(x.not || []).map(nm);
      if (!src.own && w.length < c - 1) w = uniq(w.concat(shuf(answers.filter(function (y) { return bad.indexOf(nm(y)) < 0 && (x.w || []).indexOf(y) < 0; }))));
      var cc = src.own ? Math.min(c, w.length + 1) : c; // src.own: only the item's own choices (some items have 2 or 3)
      if (!w.length || w.length < cc - 1) continue;
      out.push({ q: x.q, a: String(x.a), why: x.why || '', ch: shuf([String(x.a)].concat(w.slice(0, cc - 1).map(String))), wr: w.map(String) });
    }
    return out;
  }
  function top(k, src, host, again) {
    var I = info(k, src.typed), lv = LabKit.gameLevel(k);
    return '<h2 class="lgname">' + esc(I.n) + '</h2><div class="lgtop"><div class="lgLv"></div>' + (lv === 2 ? '' : '<span class="lgnote"><b>Level ' + lv + ':</b> ' + esc(I.lv[lv === 1 ? 0 : 1]) + '</span>') + '</div>';
  }
  function wire(k, host, again) { LabKit.levels(host.querySelector('.lgLv'), k, function () { stop(); again(); }); }
  function end(k, src, host, again, score, line) {
    stop(); var I = info(k, src.typed), b = LabKit.levelBest(k, score, { unit: I.unit, low: !!I.low }) || {};
    if (src.done) try { src.done(k, score); } catch (e) {}
    host.innerHTML = '<div class="lg"><div class="card">' + top(k, src) + '<div class="lgend"><div class="lgbig">' + esc(score + (I.unit || '')) + '</div><p class="muted">' + line + (b.isNew ? ' <b>New best!</b>' : b.best != null ? ' Best on this level: ' + esc(b.best + (I.unit || '')) + '.' : '') + '</p>'
      + '<div class="lgrow"><button type="button" class="primary lgAgain">Play again</button><button type="button" class="lgBack">← Games</button></div></div></div></div>';
    wire(k, host, again); host.querySelector('.lgAgain').onclick = again; host.querySelector('.lgBack').onclick = function () { stop(); src.back(); };
    host.querySelector('.lgAgain').focus({ preventScroll: true });
  }
  function noItems(k, src, host) { host.innerHTML = '<div class="lg"><div class="card"><h2>' + esc(info(k, src.typed).n) + '</h2><p>There are not enough items for this game yet. Try another game.</p><div class="lgrow"><button type="button" class="lgBack">← Games</button></div></div></div>'; host.querySelector('.lgBack').onclick = src.back; }
  function optsHtml(ch) { return '<div class="lgopts" data-rove>' + ch.map(function (o, i) { return '<button type="button" data-o="' + esc(o) + '"><b>' + (i + 1) + '</b>' + esc(o) + '</button>'; }).join('') + '</div>'; }
  function why(x) { return 'The answer is “' + x.a + '”.' + (x.why ? ' ' + x.why : ''); }

  /* ---------- 🧠 Memory pairs ---------- */
  function gPairs(src, host, again, key) {
    var k = key || 'pairs', lv = LabKit.gameLevel(k), n = [4, 6, 8][lv - 1], ps = uniq((src.pairs ? src.pairs() : []).map(function (p) { return JSON.stringify([String(p.l), String(p.r)]); })).map(JSON.parse);
    // one answer per pair: two pairs with the same answer could both be right
    var seenR = {}; ps = shuf(ps).filter(function (p) { if (seenR[p[1]] || seenR[p[0]]) return false; seenR[p[1]] = seenR[p[0]] = 1; return true; }).slice(0, n);
    if (ps.length < 3) return noItems(k, src, host);
    var cards = shuf(ps.reduce(function (a, p, i) { return a.concat([{ t: p[0], i: i, s: 'qs' }, { t: p[1], i: i, s: 'as' }]); }, [])), sel = null, got = 0, tries = 0, busy = false;
    host.innerHTML = '<div class="lg"><div class="card">' + top(k, src) + '<div class="lghd"><span>' + esc(INFO.pairs.n) + (ps.length < n ? ' · this set makes ' + ps.length + ' pairs' : '') + '</span><span class="lgchip lgT">Tries 0</span></div>'
      + '<p class="lgql">' + (lv === 1 ? 'Tap a card, then the card that goes with it.' : 'Flip two cards. Keep the pair if they go together.') + '</p><div class="lgmem" data-rove>'
      + cards.map(function (c, j) { return '<button type="button" data-j="' + j + '" class="' + c.s + (lv === 1 ? '' : ' down') + '" aria-label="' + (lv === 1 ? esc(c.t) : 'Card ' + (j + 1) + ', face down') + '">' + esc(c.t) + '</button>'; }).join('') + '</div><div class="lgfb" aria-live="polite"></div></div></div>';
    wire(k, host, again);
    var fb = host.querySelector('.lgfb'), show = function (b, up) { b.classList.toggle('down', !up && lv > 1); b.setAttribute('aria-label', up || lv === 1 ? cards[+b.dataset.j].t : 'Card ' + (+b.dataset.j + 1) + ', face down'); };
    host.querySelector('.lgmem').onclick = function (e) {
      var b = e.target.closest('button'); if (!b || busy || b.classList.contains('got') || b === sel) return;
      if (LabKit.locked && LabKit.locked(k)) return;
      show(b, true);
      if (!sel) { sel = b; b.classList.add('sel'); return; }
      tries++; host.querySelector('.lgT').textContent = 'Tries ' + tries;
      var a = cards[+sel.dataset.j], c = cards[+b.dataset.j], s0 = sel; sel = null; s0.classList.remove('sel');
      if (a.i === c.i && a !== c) { LabKit.hit(k); [s0, b].forEach(function (z) { z.classList.add('got'); z.disabled = true; }); fb.className = 'lgfb good'; fb.textContent = 'A pair: ' + ps[a.i][0] + ' → ' + ps[a.i][1];
        if (++got === ps.length) later(function () { end(k, src, host, again, tries, 'You found all ' + ps.length + ' pairs in ' + tries + ' tries.'); }, 700); }
      else { beep(); LabKit.miss(k, 1); fb.className = 'lgfb bad'; fb.textContent = 'Not a pair. Remember where they are.'; busy = true; later(function () { busy = false; show(s0, false); show(b, false); }, lv === 1 ? 300 : 900); }
    };
  }

  /* ---------- 💧 Answer drop ---------- */
  function gDrop(src, host, again, key) {
    var k = key || 'drop', lv = LabKit.gameLevel(k), c = [3, 4, 5][lv - 1], fall = [11, 8, 6][lv - 1] * 1000, set = mcSet(src, c, 40, k), i = 0, score = 0, lives = 3, t0 = 0, held = 0, busy = false;
    if (set.length < 3) return noItems(k, src, host);
    var ask = function () {
      if (lives <= 0 || i >= set.length) return end(k, src, host, again, score, 'You caught ' + score + ' right answer' + (score === 1 ? '' : 's') + '.');
      var x = set[i]; busy = false;
      host.innerHTML = '<div class="lg"><div class="card">' + top(k, src) + '<div class="lghd"><span class="lgchip">⭐ ' + score + '</span><span class="lgchip">' + '❤️'.repeat(lives) + '🤍'.repeat(3 - lives) + '</span></div>'
        + (src.qLabel ? '<p class="lgql">' + esc(src.qLabel) + '</p>' : '') + '<div class="lgq">' + esc(x.q) + '</div>'
        + '<div class="lgsky" style="grid-template-columns:repeat(' + c + ',1fr)">' + x.ch.map(function (o, j) { return '<div class="lane"><button type="button" data-o="' + esc(o) + '" aria-label="' + (j + 1) + ': ' + esc(o) + '">' + esc(o) + '</button></div>'; }).join('') + '<div class="floor"></div>' + (reduce() ? '<div class="tbar"></div>' : '') + '</div><div class="lgfb" aria-live="polite"></div></div></div>';
      wire(k, host, again);
      var sky = host.querySelector('.lgsky'), bs = [].slice.call(sky.querySelectorAll('button')), fb = host.querySelector('.lgfb'), tb = sky.querySelector('.tbar');
      var choose = function (b) {
        if (busy || !b) return; if (LabKit.locked && LabKit.locked(k)) return; busy = true; if (raf) cancelAnimationFrame(raf); raf = 0;
        var ok = b.dataset.o === x.a;
        bs.forEach(function (z) { if (z.dataset.o === x.a) z.classList.add('ok'); }); if (!ok) { b.classList.add('no'); beep(); LabKit.miss(k, 1); lives--; } else { LabKit.hit(k); score++; }
        fb.className = 'lgfb ' + (ok ? 'good' : 'bad'); fb.textContent = ok ? 'Yes! ' + (x.why || '') : why(x);
        i++; later(ask, ok ? 700 : 2200);
      };
      sky.onclick = function (e) { choose(e.target.closest('button')); };
      onKey(function (e) { var n = +e.key; if (n >= 1 && n <= c) choose(bs[n - 1]); });
      t0 = performance.now(); held = 0; var last = t0;
      var step = function (now) {
        if (busy) return; if (paused()) held += now - last; last = now;
        var p = Math.min(1, (now - t0 - held) / fall), H = sky.clientHeight - 60;
        if (tb) tb.style.width = (100 - p * 100) + '%'; else bs.forEach(function (b) { b.style.transform = 'translateY(' + Math.round(p * H) + 'px)'; });
        if (p >= 1) { busy = true; lives--; beep(); bs.forEach(function (z) { if (z.dataset.o === x.a) z.classList.add('ok'); }); fb.className = 'lgfb bad'; fb.textContent = 'Too slow. ' + why(x); i++; later(ask, 2200); return; }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    ask();
  }

  /* ---------- ⚡ Speed round (choices or typed) ---------- */
  function gSpeed(src, host, again, key) {
    var k = key || 'speed', lv = LabKit.gameLevel(k), secs = lv === 1 ? 90 : 60, T = secs, score = 0, tried = 0, i = 0, busy = false, NONE = 'None of these';
    if (src.typed) return typedRun(k, src, host, again, { secs: secs, lines: lv === 3 });
    var set = mcSet(src, lv === 1 ? 3 : 4, 80, k); if (set.length < 3) return noItems(k, src, host);
    if (lv === 3) set = set.map(function (x) { return x.wr.length < 2 ? x : Math.random() < .3 ? { q: x.q, a: NONE, why: 'The right answer, “' + x.a + '”, was not there. ' + (x.why || ''), ch: shuf(x.wr.slice(0, 3)).concat(NONE) } : { q: x.q, a: x.a, why: x.why, ch: shuf([x.a].concat(x.wr.slice(0, 2))).concat(NONE) }; });
    var draw = function () {
      var x = set[i % set.length]; busy = false;
      host.innerHTML = '<div class="lg"><div class="card">' + top(k, src) + '<div class="lghd"><span class="lgchip">⭐ ' + score + '</span><span class="lgchip lgClk">⏱ ' + secs + 's</span></div><div class="lgbar"><i class="lgClkB" style="width:' + (secs / T * 100) + '%"></i></div>'
        + (src.qLabel ? '<p class="lgql">' + esc(src.qLabel) + '</p>' : '') + '<div class="lgq">' + esc(x.q) + '</div>' + optsHtml(x.ch) + '<div class="lgfb" aria-live="polite"></div></div></div>';
      wire(k, host, again);
      var bs = [].slice.call(host.querySelectorAll('.lgopts button')), fb = host.querySelector('.lgfb');
      var choose = function (b) {
        if (busy || !b) return; if (LabKit.locked && LabKit.locked(k)) return; busy = true; tried++;
        var ok = b.dataset.o === x.a; bs.forEach(function (z) { if (z.dataset.o === x.a) z.classList.add('ok'); });
        if (ok) { score++; LabKit.hit(k); } else { b.classList.add('no'); beep(); LabKit.miss(k, 1); }
        fb.className = 'lgfb ' + (ok ? 'good' : 'bad'); fb.textContent = ok ? 'Yes!' : why(x); i++; later(draw, ok ? 450 : 1800);
      };
      host.querySelector('.lgopts').onclick = function (e) { choose(e.target.closest('button')); };
      onKey(function (e) { var n = +e.key; if (n >= 1 && n <= bs.length) choose(bs[n - 1]); });
    };
    timers.push(setInterval(function () { if (paused()) return; secs--; var c = host.querySelector('.lgClk'), cb = host.querySelector('.lgClkB'); if (c) c.textContent = '⏱ ' + secs + 's'; if (cb) cb.style.width = (secs / T * 100) + '%'; if (secs <= 0) end(k, src, host, again, score, 'Time! ' + score + ' right out of ' + tried + ' tried.'); }, 1000));
    draw();
  }

  /* ---------- ⚖️ Right or wrong ---------- */
  function gSort(src, host, again, key) {
    var k = key || 'sort', lv = LabKit.gameLevel(k), n = lv === 1 ? 6 : 10, set = mcSet(src, 2, n, k), i = 0, score = 0, wrong = 0, busy = false;
    if (set.length < 3) return noItems(k, src, host);
    // about half the cards show the right answer, the rest one of that item's wrong answers
    var cards = set.map(function (x, j) { var r = j % 2 === 0; return { x: x, show: r ? x.a : x.wr[0], r: r }; }); cards = shuf(cards);
    var draw = function () {
      if (i >= cards.length || (lv === 3 && wrong >= 3)) return end(k, src, host, again, score, score + ' of ' + i + ' cards sorted right.' + (lv === 3 && wrong >= 3 ? ' Three wrong sorts end the round.' : ''));
      var c = cards[i]; busy = false;
      host.innerHTML = '<div class="lg"><div class="card">' + top(k, src) + '<div class="lghd"><span class="lgchip">Card ' + (i + 1) + ' of ' + cards.length + '</span><span class="lgchip">⭐ ' + score + (lv === 3 ? ' · ' + '❤️'.repeat(3 - wrong) + '🤍'.repeat(wrong) : '') + '</span></div>'
        + '<div class="lgcard">' + (src.qLabel ? '<p class="lgql">' + esc(src.qLabel) + '</p>' : '') + '<div>' + esc(c.x.q) + '</div><span class="ans">' + esc(c.show) + '</span></div>'
        + '<p class="lgql">' + esc(src.sortAsk || 'Is this answer true or false?') + '</p><div class="lgbin" data-rove><button type="button" data-r="1">✅ True</button><button type="button" data-r="0">❌ False</button></div><div class="lgfb" aria-live="polite"></div></div></div>';
      wire(k, host, again);
      var fb = host.querySelector('.lgfb');
      var choose = function (b) {
        if (busy || !b) return; if (LabKit.locked && LabKit.locked(k)) return; busy = true;
        var ok = (b.dataset.r === '1') === c.r; b.classList.add(ok ? 'ok' : 'no');
        if (ok) { score++; LabKit.hit(k); } else { wrong++; beep(); LabKit.miss(k, 1); }
        fb.className = 'lgfb ' + (ok ? 'good' : 'bad');
        fb.textContent = (ok ? 'Yes. ' : 'Not this time. ') + (c.r ? '“' + c.show + '” is true.' : '“' + c.show + '” is false. ' + (ok && lv > 1 ? '' : 'The right answer is “' + c.x.a + '”.')) + (c.x.why && (!ok || lv === 1) ? ' ' + c.x.why : '');
        i++; later(draw, ok ? 900 : 2300);
      };
      host.querySelector('.lgbin').onclick = function (e) { choose(e.target.closest('button')); };
      onKey(function (e) { if (e.key === '1' || e.key === 'ArrowLeft') choose(host.querySelector('[data-r="1"]')); if (e.key === '2' || e.key === 'ArrowRight') choose(host.querySelector('[data-r="0"]')); });
    };
    draw();
  }

  /* ---------- 🪜 Climb (choices or typed) ---------- */
  var STEPS = 8, MAXQ = 40;
  function ladder(at) { var h = ''; for (var s = 1; s <= STEPS; s++) h += '<i class="' + (s <= at ? 'on' : '') + '"></i>'; return '<div class="lgladder" role="img" aria-label="Step ' + at + ' of ' + STEPS + '">' + h + '</div>'; }
  function gClimb(src, host, again, key) {
    var k = key || 'climb', lv = LabKit.gameLevel(k), drop = [1, 2, STEPS][lv - 1], at = 0, n = 0, i = 0, busy = false;
    if (src.typed) return typedRun(k, src, host, again, { climb: drop });
    var set = mcSet(src, lv === 1 ? 3 : 4, MAXQ, k); if (set.length < 3) return noItems(k, src, host);
    var draw = function () {
      if (at >= STEPS) return end(k, src, host, again, n, 'You reached the top in ' + n + ' questions.');
      if (n >= MAXQ) return end(k, src, host, again, n, 'Out of questions on step ' + at + '. Try again: read each one carefully.');
      var x = set[i % set.length]; busy = false;
      host.innerHTML = '<div class="lg"><div class="card">' + top(k, src) + '<div class="lghd"><span class="lgchip">🪜 Step ' + at + ' of ' + STEPS + '</span><span class="lgchip">Question ' + (n + 1) + '</span></div>' + ladder(at)
        + (src.qLabel ? '<p class="lgql">' + esc(src.qLabel) + '</p>' : '') + '<div class="lgq">' + esc(x.q) + '</div>' + optsHtml(x.ch) + '<div class="lgfb" aria-live="polite"></div></div></div>';
      wire(k, host, again);
      var bs = [].slice.call(host.querySelectorAll('.lgopts button')), fb = host.querySelector('.lgfb');
      var choose = function (b) {
        if (busy || !b) return; if (LabKit.locked && LabKit.locked(k)) return; busy = true; n++;
        var ok = b.dataset.o === x.a; bs.forEach(function (z) { if (z.dataset.o === x.a) z.classList.add('ok'); });
        if (ok) { at++; LabKit.hit(k); } else { b.classList.add('no'); beep(); LabKit.miss(k, 1); at = Math.max(0, at - drop); }
        fb.className = 'lgfb ' + (ok ? 'good' : 'bad'); fb.textContent = ok ? 'Up one step!' : 'Down ' + (lv === 3 ? 'to the bottom' : drop + ' step' + (drop > 1 ? 's' : '')) + '. ' + why(x);
        i++; later(draw, ok ? 500 : 2000);
      };
      host.querySelector('.lgopts').onclick = function (e) { choose(e.target.closest('button')); };
      onKey(function (e) { var m = +e.key; if (m >= 1 && m <= bs.length) choose(bs[m - 1]); });
    };
    draw();
  }

  /* ---------- typed rounds (Typing Lab): o.secs = timed (speed), o.climb = steps lost on a typo ---------- */
  function typedRun(k, src, host, again, o) {
    var lv = LabKit.gameLevel(k), all = (src.typed() || []).filter(Boolean), list;
    if (o.lines) list = shuf(all.filter(function (s) { return / /.test(s); }));
    else list = shuf(all.filter(function (s) { return !/ /.test(s) && (lv !== 1 || k !== 'speed' || s.length <= 5); }));
    if (list.length < 3) return noItems(k, src, host);
    var i = 0, score = 0, at = 0, n = 0, secs = o.secs || 0, T = secs;
    var draw = function () {
      if (o.climb && at >= STEPS) return end(k, src, host, again, n, 'You reached the top in ' + n + ' words.');
      if (o.climb && n >= MAXQ) return end(k, src, host, again, n, 'Out of words on step ' + at + '. Slow down and type each letter right.');
      var w = list[i % list.length];
      host.innerHTML = '<div class="lg"><div class="card">' + top(k, src) + '<div class="lghd">' + (o.climb ? '<span class="lgchip">🪜 Step ' + at + ' of ' + STEPS + '</span>' : '<span class="lgchip">⭐ ' + score + '</span><span class="lgchip lgClk">⏱ ' + secs + 's</span>') + '</div>'
        + (o.climb ? ladder(at) : '<div class="lgbar"><i class="lgClkB" style="width:' + (secs / T * 100) + '%"></i></div>')
        + '<p class="lgql">Type this, then press Enter or Space' + (/ /.test(w) ? ' at the end' : '') + ':</p><div class="lgword" aria-live="polite">' + esc(w) + '</div>'
        + '<input class="lgtype" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Type the ' + (/ /.test(w) ? 'line' : 'word') + ' here"><div class="lgfb" aria-live="polite"></div></div></div>';
      wire(k, host, again);
      var inp = host.querySelector('.lgtype'), shown = host.querySelector('.lgword'), fb = host.querySelector('.lgfb');
      inp.focus({ preventScroll: true });
      inp.onpaste = function (e) { e.preventDefault(); fb.className = 'lgfb bad'; fb.textContent = 'Type it. Pasting does not count.'; };
      inp.oninput = function () { var v = inp.value, h = ''; for (var j = 0; j < w.length; j++) h += j < v.length ? '<span class="' + (v[j] === w[j] ? 'y' : 'n') + '">' + esc(w[j]) + '</span>' : esc(w[j]); shown.innerHTML = h; if (v === w && !/ /.test(w)) submit(); };
      var submit = function () {
        var v = inp.value.trim(); if (!v) return; var ok = v === w; n++;
        if (ok) { score++; at++; LabKit.hit(k); } else { beep(); LabKit.miss(k, 1); if (o.climb) at = Math.max(0, at - o.climb); }
        fb.className = 'lgfb ' + (ok ? 'good' : 'bad'); fb.textContent = ok ? 'Yes!' : 'Not quite: “' + v + '”. It was “' + w + '”.' + (o.climb ? ' Down ' + (o.climb >= STEPS ? 'to the bottom.' : o.climb + ' step' + (o.climb > 1 ? 's.' : '.')) : '');
        i++; inp.disabled = true; later(draw, ok ? 300 : 1600);
      };
      inp.onkeydown = function (e) { if (e.key === 'Enter' || (e.key === ' ' && !/ /.test(w))) { e.preventDefault(); submit(); } };
    };
    if (secs) timers.push(setInterval(function () { if (paused()) return; secs--; var c = host.querySelector('.lgClk'), cb = host.querySelector('.lgClkB'); if (c) c.textContent = '⏱ ' + secs + 's'; if (cb) cb.style.width = (secs / T * 100) + '%'; if (secs <= 0) end(k, src, host, again, score, 'Time! ' + score + ' typed right out of ' + n + '.'); }, 1000));
    draw();
  }

  var RUN = { pairs: gPairs, drop: gDrop, speed: gSpeed, sort: gSort, climb: gClimb };
  function play(k, host, src) {
    css(); stop(); API._src = src; var run = RUN[base(k)]; if (!run || !host) return;
    var again = function () { stop(); run(src, host, again, k); try { host.scrollIntoView({ block: 'nearest' }); } catch (e) {} };
    run(src, host, again, k);
    var I = info(k, src.typed); LabKit.tourOnce('game.' + k, [{ t: I.n, x: I.r + '. Levels 1, 2 and 3 are at the top.' }]);
  }
  /* tile preview from the lab's own sample (one real turn, CSS only) */
  function pv(k, s, typed) { watchStart(); return pvClean(pv0(base(k), s, typed)); }
  /* a preview off screen stops moving (the tile HTML goes into the page right after pv() returns, so look for new tiles then) */
  var pvIO = window.IntersectionObserver ? new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('lgoff', !e.isIntersecting); }); }) : null;
  var pvMO = null, pvRaf = 0;   // labs often build preview HTML before the grid is drawn: watch for tiles as they arrive
  function watchStart() { if (pvMO || !pvIO || !window.MutationObserver) return; pvMO = new MutationObserver(function () { if (!pvRaf) pvRaf = requestAnimationFrame(function () { pvRaf = 0; watchPv(); }); }); pvMO.observe(D.documentElement, { childList: true, subtree: true }); }
  function watchPv() { if (pvIO) D.querySelectorAll('.gpv[class*="pv-lg"]:not([data-lgw])').forEach(function (el) { el.setAttribute('data-lgw', ''); pvIO.observe(el); }); }
  function pv0(k, s, typed) {
    css(); s = s || {}; var q = esc(s.q || ''), a = esc(s.a || ''), w = [0, 1, 2].map(function (i) { return esc((s.w || [])[i] || ''); });
    if (typed) return '<div class="gpv pv-lgtype" aria-hidden="true" style="display:flex;flex-direction:column;justify-content:center;gap:6px">' + (k === 'climb' ? '<div class="lad"><i class="on"></i><i class="on"></i><i class="nx"></i><i></i><i></i><i></i><i></i><i></i></div>' : '<div class="hd"><span>⭐ 6</span><span>⏱ 38s</span></div><div class="bar"><b></b></div>') + '<div class="tw">' + a + '</div><div class="tb"><s>' + a + '</s></div></div>';
    if (k === 'pairs') { var p = s.p || [[s.q, s.a]]; return '<div class="gpv pv-lgpairs" aria-hidden="true"><b class="f">' + esc(p[0][0]) + '</b><b></b><b class="f f2">' + esc(p[0][1]) + '</b><b></b><b></b><b></b><b></b><b></b></div>'; }
    if (k === 'drop') return '<div class="gpv pv-lgdrop" aria-hidden="true"><div class="pq">' + q + '</div><div class="ln"><span>' + w[0] + '</span><span class="r">' + a + '</span><span>' + w[1] + '</span></div></div>';
    if (k === 'speed') return '<div class="gpv pv-lgspeed" aria-hidden="true"><div class="hd"><span>⭐ 4</span><span>⏱ 41s</span></div><div class="pq">' + q + '</div><div class="o"><span>' + w[0] + '</span><span class="r">' + a + '</span><span>' + w[1] + '</span><span>' + (w[2] || '') + '</span></div></div>';
    if (k === 'sort') return '<div class="gpv pv-lgsort" aria-hidden="true"><div class="cd">' + q + ' <b>' + a + '</b></div><div class="bn"><span' + (s.no ? '' : ' class="r"') + '>✅ True</span><span' + (s.no ? ' class="r"' : '') + '>❌ False</span></div></div>';
    if (k === 'climb') return '<div class="gpv pv-lgclimb" aria-hidden="true"><div class="lad"><i class="on"></i><i class="on"></i><i class="on"></i><i class="nx"></i><i></i><i></i><i></i><i></i></div><div class="pq">' + q + '</div><div class="o"><span>' + w[0] + '</span><span class="r">' + a + '</span><span>' + w[1] + '</span></div></div>';
    return '';
  }
  function pvClean(h) { return h.replace(/<span><\/span>/g, ''); } // a sample with fewer wrong answers shows fewer choices
  /* A whole games grid for a lab that has none: tiles with previews, the 300-point lock (teachers see all), and play on click.
     o = { keys:[...], sample:(k) => {q,a,w,p}, gcols } ; src as for play(). Back from a game redraws the grid. */
  function grid(host, src, o) {
    css(); stop(); API._src = src; // test hook: the last grid's item source
    var open = LabKit.isTeacher() || LabKit.unlocked('wordgames');
    var inGame = Object.assign({}, src, { back: function () { grid(host, src, o); if (src.back) src.back(); } });
    host.innerHTML = '<div class="ggrid lggrid" style="--gcols:' + (o.gcols || 3) + '" data-rove>' + o.keys.map(function (k) {
      var I = info(k, src.typed), name = I.n.replace(/^\S+\s/, ''), b = lvBest(src.lab, k);
      return open ? '<button type="button" class="gtile" data-g="' + k + '"><b>' + esc(I.n) + '</b>' + pv(k, o.sample(k), src.typed) + '<small>' + esc(I.r) + '</small>' + (b ? '<em>' + esc(b) + '</em>' : '') + '</button>'
        : '<button type="button" class="gtile" data-lock="1"><b>🔒 ' + esc(name) + '</b>' + pv(k, o.sample(k), src.typed) + '<small>Unlocks at 300 points, or buy it in the 🛍️ Shop</small></button>';
    }).join('') + (o.extra || []).map(function (x, i) { var b = lvBest(src.lab, x.k); return '<button type="button" class="gtile" data-x="' + i + '"><b>' + esc(x.n) + '</b>' + x.pv + '<small>' + esc(x.r) + '</small>' + (b ? '<em>' + esc(b) + '</em>' : '') + '</button>'; }).join('') + '</div>'; // extra: the lab's own games, always open
    host.querySelector('.ggrid').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.x) return o.extra[+b.dataset.x].go(); if (b.dataset.lock) return LabKit.openShop('unlocks'); if (o.onPlay) o.onPlay(b.dataset.g); play(b.dataset.g, host, inGame); };
  }
  var API = { info: info, pv: pv, best: lvBest, play: play, grid: grid, stop: stop, _mcSet: mcSet, KEYS: ['pairs', 'drop', 'speed', 'sort', 'climb'] };
  return API;
})();
