/* 🧪 LabKit: the shared parts of every Lab (Vocab, Fluency, Morphology, Math Facts, Proofreading, Quiz Arena and the rest).
   Linked by each lab as <script src="labkit.js"></script>; the build scripts inline it like theme.js.
   Load order: labkit.js, then stickers.js (<script src="stickers.js"></script>). labkit reads window.MMStickers only when it
   draws sticker spots or the Shop, so stickers.js can come right after labkit.js (or anywhere on the page).

   What it adds to the page (top, centered):
   - ⭐ points chip: level, total XP, 🔥 streak, a bar to the next level. Click → My progress (balance, badges, labs, leaderboard name).
   - 🛍️ Shop, next to the chip: points to spend. Tabs: 🔓 Unlocks, 🎨 Stickers (6 sticker spots on the lab, placed per lab), ✨ Extras
     (name color, lab pet, streak freeze). Every buy asks first and is checked on the server.
   - 🐾 lab pet at the top left, once the Lab pet extra is owned and an animal sticker is picked.
   - 🔊/🔇 sound switch, ⚙️ gear, 🧑‍🏫/🧑‍🎓 view switch (teacher only): as before.
   - A row of 6 sticker spots goes right after the lab's first h1 (or inside <div data-lk-stickers> if the lab has one).

   POINTS ARE SERVER-AUTHORITATIVE. This page sends EVENTS only (LabKit.reward, LabKit.showMe, LabKit.badge). The Teacher Tools
   backend (action=event) decides every point, level, streak and badge under rate limits and once-per-day rules, and writes them to the
   "Labs Ledger (Teacher Tools)" Sheet. The reply to each event carries the new totals, which this page shows.
   Events that fail to send (offline, not yet signed in) wait on this computer (localStorage "mmEvq") and go up when the account answers.

   Points table (the server's rules, Code.gs):
     correct item +5 (first try +5 more; a repeated item key in one day counts once) · step done +50 (once per step name per lab per day)
     · all steps of a lab +100 (once per lab per day, after a step that day) · first points each school day +25, +5 per streak day (max 10)
     · Show me takes 50 points from the balance (never below 0; lifetime points and level do not drop) · hints: 3 per school day.
     Limits: 20 items a minute, 80 items per lab per day, 300 items a day. Over a limit the event is logged and earns 0.
     Right answers pay XP for the first 40 per lab per day and not once the lab is finished that day; after that they still count as practice (sd.x lists those labs).

   Progress saves as before: on this computer right away, and to the school account a few seconds after each change.
   Opening a lab loads the newest copy from the account by itself. A lab with a tour waits, blurred, until the account says whether the tour was seen.

   Once a day per step: a step pays its points the first time each school day, however often it is redone (server rule, shown here too).
   LabKit.stepDone(name) / LabKit.labDone() say whether it already paid today; practice items (reward('item') without a repeated key) stay open.
   Packets: LabKit.packet() → Promise of the active packet or null ({id,title,msg,dates,items:[{k,id,title,url,done}]}); LabKit.packetDone(i) ticks a PDF/paper item.
   Live Labs: labs may call LabKit.setStep(name) when a step opens, LabKit.wrong() on a wrong answer (LabKit.miss does it already). LabKit.stepName(lab, name) = the name set in the Labs tool.
   🎯 Goal sessions (Goals Lab): LabKit.tally(ok[, key]) counts one answer, first try only; LabKit.tallyRead(wcpm, errors, title) one timed read. Posts only when the lab is
   open inside Goals Lab with ?goal=; every lab that judges answers also adds its first tries to a teacher-only total (ebatch ft); reward('item')/right()/miss()/wrong() count by themselves (see GT below). LabKit.miss(key, 1): a game miss that is not an answer.

   Lab API:
     LabKit.init({ id, name, emoji, save:()=>obj, load:(obj)=>void, settings:(el, view)=>void,
                   groups:'what changes by ability level' (short note beside the preview buttons; the buttons show in every lab that calls LabKit.group() at load),
                   groupSets:['AB','C','D'] or a function (one preview button for each really different version; default A, B, C, D),
                   onView:(v)=>void, badges:[{id,e,n,d}], tour:[steps] })
     LabKit.reward(kind, o)  kind 'item' ({first:true, it:'key'}: it = optional item key, counted once a day),
                             'step' ({name, perfect:true, secs:n, std:['L.6.1']}: std = the codes this step practiced, [] = none of the lab's, left out = the lab does not say), 'lab' (every step done),
                             'journal' or 'answer' ({text}: written work, kept for Mr. Miller, no points)
     LabKit.showMe()         asks the server to take 500 points, doubling each use (3 a day); returns -1 (and shows a message) when refused, so the lab must not reveal the answer; returns the amount expected
     LabKit.xp(n, why)       legacy: does nothing now (points come only from events)
     LabKit.badge(id)        asks the server for one of this lab's badges; the server checks the lab's counts and only then celebrates
     LabKit.hint()           → Promise {ok, left}. Ok false = no hints left today (show a note, not the hint).
     LabKit.hintsLeft()      last known hints left today (3 until the server answers)
     LabKit.owns(id)         true if this account owns it. id like 'unlock:wordgames', 'extra:pet', 'sticker:turtle' (bare names work too)
     LabKit.unlocked(id)     true if owned, or lifetime points reached the unlock threshold (unlock:wordgames at 300)
     LabKit.unlocks()        every owned id (array)
     LabKit.balance()        points to spend
     LabKit.openShop(tab)    open the Shop: 'unlocks' | 'stickers' | 'extras'
     LabKit.say(text, opts)  read aloud: a pre-made Kokoro clip if voice/index.json has one, else the best installed voice; stops other speech, returns a promise
     LabKit.focusFirst(el)   focus the first text/number box in a step or task (no scroll jump); returns the element or null
     LabKit.saveView()       snapshot of the page: window and scroll boxes, open <details>, <select> values, pressed tool buttons
     LabKit.restoreView(v)   put that snapshot back (use on a Back button, then focus is kept where it was)
     LabKit.changed()        this lab's save changed: auto-save soon
     Merge (optional, Goals Lab only): LabKit.init({ merge:(base, theirs)=>void }). Before each save the account copy is read; when another tab or device
       saved since this page last read or wrote it, merge(base, theirs) folds it into this page's data first (base: the copy both started from, or null).
       Labs without merge save exactly as before.
     Resume (optional): LabKit.init({ resumeGet:()=>null|{step,s}, resumeSet:(step,s)=>void|false, resumeCtx:()=>string }); see the Resume block below.
     LabKit.view()           "teacher" | "student"
     LabKit.isTeacher()      signed in as Mr. Miller (or the file opened from the Mac)
     LabKit.setTeacher(true) a lab that learns it from its own backend call can say so
     LabKit.sound()          true when sound effects are on (🔊 switch at the top)
     LabKit.levels(host, game, onPick), LabKit.gameLevel(game), LabKit.levelBest(game, score, opts)   the Level 1/2/3 row for a game; how-to above lvAll()
     LabKit.sub(label, fill) a gear button that opens fill(el) as its own menu (returns the button)
     LabKit.api(params)      JSONP call to the Teacher Tools backend (signed-in school account) → Promise of the reply
     LabKit.toast(text), LabKit.celebrate(text), LabKit.profile(), LabKit.openGear(), LabKit.openProgress()

   Class-site embed (unlock check, paste into any class page; no LabKit needed):
     <script>(function(){var u='https://script.google.com/a/macros/gdoe.net/s/AKfycbxFMNKW97PUYM0a6Wle1f2ODBtPpTvEH3FlNR_a8adfiN_IWmTWAFjS2CgRUwD8vdMS/exec',n='mmU'+Date.now();window[n]=function(r){delete window[n];window.MMUnlocks=(r&&r.ids)||[];document.dispatchEvent(new CustomEvent('mm-unlocks',{detail:window.MMUnlocks}));};var s=document.createElement('script');s.src=u+'?action=unlocks&collection=labs&callback='+n;document.head.appendChild(s);})();</script>
     Then: if (window.MMUnlocks && MMUnlocks.indexOf('unlock:wordgames') >= 0) { show the word games }   (or listen for 'mm-unlocks')
*/
/*TOUR*/
/* First-time tour: dims the page, rings one thing at a time, explains it in a card. Skip any time (Esc).
   MMTour.run(steps, {key, onDone, status}) · steps: [{t:'title', x:'text', el:'#css' or a function that returns the element (optional; missing = centered), arrow:true (a big arrow at the top left, pointing straight up at the first bookmarks-bar slot)}] */
window.MMTour = window.MMTour || (function () {
  var cur = null;
  function css() {
    if (document.getElementById('mmTourCss')) return;
    var st = document.createElement('style'); st.id = 'mmTourCss';
    st.textContent = '#mmTourRing{position:fixed;z-index:100000;border-radius:14px;box-shadow:0 0 0 4px var(--gold,#FFD36B);transition:all .25s ease;pointer-events:none}' +
      '.mmTourVeil{position:fixed;z-index:99999;background:rgba(8,10,30,.5);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);transition:all .25s ease}#mmTourRing.none{display:none}' +
      '#mmTourRing.none{left:50%!important;top:40%!important;width:0!important;height:0!important}' +
      '#mmTourCard .lk-popx{position:absolute;top:8px;right:8px;width:34px;height:34px;padding:0;border-radius:50%;border:1px solid var(--line,#3b3f8f);background:var(--field,#24286b);color:inherit;font:700 16px Lexend,sans-serif;cursor:pointer}#mmTourCard{position:fixed;z-index:100001;width:min(360px,calc(100vw - 32px));padding:16px 18px;border-radius:18px;background:var(--card,#1C1F5A);color:var(--ink,#fff);border:1px solid var(--line,#3b3f8f);box-shadow:0 14px 40px rgba(0,0,0,.5);font:400 15px/1.45 Lexend,system-ui,sans-serif}' +
      '#mmTourCard h3{margin:2px 0 6px;font:700 1.1rem Lexend,system-ui,sans-serif}#mmTourCard p{margin:0 0 10px}#mmTourCard .tn{color:var(--muted,#b8c0e0);font-size:.82rem}' +
      '#mmTourCard .tst{color:var(--muted,#b8c0e0);font-size:.82rem;margin:0 0 8px}#mmTourCard .tr{display:flex;gap:8px;align-items:center;justify-content:flex-end}' +
      '#mmTourCard .tr .sk{margin-right:auto;background:none;border:0;color:var(--muted,#b8c0e0);text-decoration:underline;padding:8px 4px;min-height:44px;cursor:pointer;font:inherit}' +
      '#mmTourCard .tb{min-height:44px;padding:8px 16px;border-radius:12px;border:1px solid var(--line,#3b3f8f);background:var(--field,#24286b);color:inherit;font:600 15px Lexend,system-ui,sans-serif;cursor:pointer}' +
      '#mmTourCard a.tb{display:inline-flex;align-items:center;text-decoration:none}#mmTourCard .tb.go{background:var(--accent,#7C6CF6);border-color:var(--accent,#7C6CF6);color:#fff}' +
      '#mmTourCard .dots{display:flex;gap:5px;margin:0 0 10px}#mmTourCard .dots i{width:7px;height:7px;border-radius:50%;background:var(--line,#3b3f8f)}#mmTourCard .dots i.on{background:var(--gold,#FFD36B)}' +
      '#mmTourArrow{position:fixed;z-index:100002;left:22px;top:10px;width:40px;height:60px;color:var(--gold,#FFD36B);filter:drop-shadow(0 2px 6px rgba(0,0,0,.6));pointer-events:none;animation:mmTA .8s ease-in-out infinite alternate}#mmTourArrow svg{display:block;width:100%;height:100%}@keyframes mmTA{to{transform:translateY(-8px)}}' +
      '@media (prefers-reduced-motion:reduce){#mmTourRing,.mmTourVeil{transition:none}#mmTourArrow{animation:none}}';
    document.head.appendChild(st);
  }
  function qs(el) { return !el ? null : typeof el === 'function' ? el() : document.querySelector(el); } // a step's target: a CSS selector or a function that finds it
  // bring el to the middle by scrolling only this document and its own scroll boxes (never the page the embed sits in)
  function inScroll(el) {
    for (var p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      var cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight) { var pr = p.getBoundingClientRect(), er = el.getBoundingClientRect(); p.scrollTop += er.top - pr.top - (p.clientHeight - er.height) / 2; }
    }
    var r = el.getBoundingClientRect();
    scrollBy(0, r.top - (innerHeight - Math.min(r.height, innerHeight)) / 2); // this window only
  }
  function seen(key) { try { return localStorage.getItem('mmTour.' + key) === '1'; } catch (e) { return false; } }
  function mark(key) { try { localStorage.setItem('mmTour.' + key, '1'); } catch (e) {} }
  function end(done) {
    if (!cur) return; var c = cur; cur = null;
    ['mmTourRing', 'mmTourCard', 'mmTourArrow'].forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); });
    c.veils.forEach(function (v) { v.remove(); }); c.unlock();
    document.removeEventListener('keydown', c.key, true); removeEventListener('resize', c.place); removeEventListener('scroll', c.place, true);
    if (c.o._tz) document.documentElement.style.zoom = c.o._tz;
    mark(c.o.key); if (c.o.onDone) try { c.o.onDone(done); } catch (e) {}
  }
  function run(steps, o) {
    o = o || {}; if (cur) end(false); css();
    var tz = document.documentElement.style.zoom; document.documentElement.style.zoom = ''; o._tz = tz; // the ring is placed in screen pixels: no page zoom while a tour runs
    steps = steps.filter(function (st) { var e = qs(st.el); return !st.el || (e && e.getClientRects().length); }); // skip hidden targets
    if (!steps.length) return;
    var ring = document.createElement('div'); ring.id = 'mmTourRing';
    var card = document.createElement('div'); card.id = 'mmTourCard'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'mmTourH');
    // everything but the ringed area is dimmed and blurred by 4 panels around it; the page cannot scroll while the tour is open
    var veils = [0, 1, 2, 3].map(function () { var v = document.createElement('div'); v.className = 'mmTourVeil'; document.body.appendChild(v); return v; });
    document.body.appendChild(ring); document.body.appendChild(card);
    var de = document.documentElement, ov = [de.style.overflow, document.body.style.overflow];
    de.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    var stop = function (e) { if (!card.contains(e.target)) e.preventDefault(); };
    addEventListener('wheel', stop, { passive: false }); addEventListener('touchmove', stop, { passive: false });
    var c = cur = { i: 0, o: o, status: '', veils: veils, unlock: function () { de.style.overflow = ov[0]; document.body.style.overflow = ov[1]; removeEventListener('wheel', stop); removeEventListener('touchmove', stop); } };
    var box = function (v, l, t, w, h) { v.style.left = l + 'px'; v.style.top = t + 'px'; v.style.width = Math.max(0, w) + 'px'; v.style.height = Math.max(0, h) + 'px'; };
    c.place = function () {
      var st = steps[c.i], el = qs(st.el), W = innerWidth, H = innerHeight, cw = card.offsetWidth, ch = card.offsetHeight;
      if (!el) { box(veils[0], 0, 0, W, H); veils.slice(1).forEach(function (v) { box(v, 0, 0, 0, 0); }); ring.className = 'none'; card.style.left = Math.round((W - cw) / 2) + 'px'; card.style.top = Math.round(Math.max(16, (H - ch) / 2)) + 'px'; return; }
      ring.className = ''; var r = el.getBoundingClientRect(), p = 6;
      ring.style.left = (r.left - p) + 'px'; ring.style.top = (r.top - p) + 'px'; ring.style.width = (r.width + 2 * p) + 'px'; ring.style.height = (r.height + 2 * p) + 'px';
      var L = Math.max(0, r.left - p), T = Math.max(0, r.top - p), R = Math.min(W, r.right + p), B = Math.min(H, r.bottom + p);
      box(veils[0], 0, 0, W, T); box(veils[1], 0, B, W, H - B); box(veils[2], 0, T, L, B - T); box(veils[3], R, T, W - R, B - T);
      var below = r.bottom + 14 + ch < H, top = below ? r.bottom + 14 : Math.max(16, r.top - 14 - ch);
      if (!below && r.top - 14 - ch < 16) top = Math.max(16, H - ch - 16);
      card.style.top = Math.round(top) + 'px'; card.style.left = Math.round(Math.max(16, Math.min(W - cw - 16, r.left + r.width / 2 - cw / 2))) + 'px';
    };
    c.draw = function () {
      var st = steps[c.i], last = c.i === steps.length - 1;
      card.innerHTML = '<button type="button" class="lk-popx" aria-label="Close the tour" title="Close">✕</button><div class="dots" aria-hidden="true">' + steps.map(function (_, j) { return '<i' + (j === c.i ? ' class="on"' : '') + '></i>'; }).join('') + '</div>' +
        '<span class="tn">' + (c.i + 1) + ' of ' + steps.length + '</span><h3 id="mmTourH">' + st.t + '</h3><p>' + st.x + '</p>' +
        (c.status ? '<p class="tst" aria-live="polite">' + c.status + '</p>' : '') +
        '<div class="tr"><button type="button" class="sk">' + (last ? '' : 'Skip tour') + '</button>' + (c.i ? '<button type="button" class="tb bk">Back</button>' : '') + (last && o.goHref ? '<a class="tb go" href="' + o.goHref + '" target="_top">' : '<button type="button" class="tb go">') + (last ? (o.doneText || 'Let’s go') : 'Next') + (last && o.goHref ? '</a>' : '</button>') + '</div>';
      card.querySelector('.sk').onclick = function () { end(false); }; card.querySelector('.lk-popx').onclick = function () { end(false); };
      if (!last) {} else card.querySelector('.sk').style.visibility = 'hidden';
      var bk = card.querySelector('.bk'); if (bk) bk.onclick = function () { c.i--; c.go(); };
      card.querySelector('.go').onclick = function () { if (!last) { c.i++; c.go(); } else if (o.goHref) { if (o.onGo) try { o.onGo(); } catch (e) {} setTimeout(function () { end(true); }, 0); } else end(true); }; // a link closes the tour after the browser has started following it
    };
    c.go = function () {
      var st = steps[c.i], el = qs(st.el);
      if (el) { var r = el.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 40) inScroll(el); }
      var ar = document.getElementById('mmTourArrow'); if (st.arrow && !ar) { ar = document.createElement('div'); ar.id = 'mmTourArrow'; ar.setAttribute('aria-hidden', 'true'); ar.innerHTML = '<svg viewBox="0 0 40 60"><path d="M20 2 38 24H27v34H13V24H2z" fill="currentColor"/></svg>'; document.body.appendChild(ar); } else if (!st.arrow && ar) ar.remove();
      c.draw(); c.place(); setTimeout(c.place, 260); var g = card.querySelector('.go'); if (g) g.focus({ preventScroll: true });
    };
    c.key = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); end(false); }
      else if (['PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp'].indexOf(e.key) >= 0 || (e.key === ' ' && !/BUTTON/.test((e.target || {}).tagName))) e.preventDefault();
      else if (e.key === 'ArrowRight') { e.preventDefault(); if (c.i < steps.length - 1) { c.i++; c.go(); } }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (c.i) { c.i--; c.go(); } }
      else if (e.key === 'Tab') { var f = card.querySelectorAll('button'), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    };
    document.addEventListener('keydown', c.key, true); addEventListener('resize', c.place); addEventListener('scroll', c.place, true);
    c.go();
  }
  // background work (model downloads) can report progress on the tour card
  function status(t) { if (!cur) return; cur.status = t; var p = document.querySelector('#mmTourCard .tst'); if (p) p.textContent = t; else { cur.draw(); cur.place(); } }
  return { run: run, seen: seen, mark: mark, end: end, status: status, active: function () { return !!cur; } };
})();
/*/TOUR*/
(function () {
  'use strict';
  var API = 'https://script.google.com/a/macros/gdoe.net/s/AKfycbxFMNKW97PUYM0a6Wle1f2ODBtPpTvEH3FlNR_a8adfiN_IWmTWAFjS2CgRUwD8vdMS/exec';
  var PK = 'mmLabs.v1', CHUNK = 3000, D = document, R = D.documentElement;
  var LABS = { vocab: '📚 Vocab Lab', fluency: '🌱 Fluency Lab', morph: '🧩 Morphology Lab', proof: '✍ Proofreading Lab', grammar: '🔤 Grammar Lab', writing: '🖋️ Writing Lab', revision: '🔁 Revision Lab', annotation: '🖍️ Annotation Lab', spell: '🔤 Spelling Lab', math: '➗ Math Facts Lab', fractions: '🍕 Fractions Lab', money: '💵 Money Lab', measurement: '📏 Measurement Lab', time: '🕒 Time Lab', 'map-lab': '🗺️ Map Lab', 'study-lab': '📚 Study Lab', 'goals-lab': '🌟 My goals', quiz: '🏅 Arena', test: '📝 Test Lab', coaching: '📋 Coaching Lab', packet: '📦 Packet Labs', 'story-lab': '📖 Story Lab', expressions: 'Expressions Lab', wordplay: 'Wordplay Lab', litdev: 'Literary Devices Lab', 'works-cited': 'Works Cited Lab', discussion: '📌 Discussion Lab', typing: '⌨️ Typing Lab', sentence: '🧱 Sentence Lab', 'word-problems': 'Word Problems Lab' };
  var GOAL = 150;                 // XP for today's goal (v2 scale)
  var XP_V = 2;                   // XP scale: v2 = every v1 total x5
  var PTS = { showMe: 500 }; // display only: the server counts every point
  var HINT_MAX = 3;
  var editedAt = 0, cfg = null, prof = null, me = '', teacher = location.protocol === 'file:' || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]teacher\b/.test(location.search)), cloud = 'off', lastSaved = 0, timer = null, ptimer = null, btimer = null, synced = false;
  var hints = HINT_MAX;           // hints left today; the server count replaces this once it answers

  /* ---------- small helpers ---------- */
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function el(tag, attrs, html) { var e = D.createElement(tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  function dnum(k) { var p = String(k).split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5; }
  function daysBetween(a, b) { return dnum(b) - dnum(a); }
  // One request = one <script> link. Student browsers on the same Apps Script web app share a small pool of simultaneous runs (about 30 for the whole
  // class), so: at most 3 requests at a time from this page, and a failed read or save tries again by itself (1.5 s, 3 s) before anyone sees an error.
  // Only calls that are safe to repeat retry (saves overwrite by id, events carry ids the server skips if it already counted them).
  var RETRY = /^(list|pkmine|me|unlocks|mygroup|hintleft|save|ebatch|board|boardlive|shop|badge|ping|report)$/, inflight = 0, waitQ = [], MAXC = 3;
  function slot() { return new Promise(function (go) { if (inflight < MAXC) { inflight++; go(); } else waitQ.push(go); }); }
  function freeSlot() { var n = waitQ.shift(); if (n) n(); else inflight--; }
  function jsonp(params, ms, once) {
    var max = !once && RETRY.test(params.action || '') ? 3 : 1;
    function go(n) {
      return slot().then(function () { return jsonp1(Object.assign({}, params), ms).then(function (r) { freeSlot(); return r; }, function (e) { freeSlot(); throw e; }); })
        .catch(function (e) {
          if (n + 1 >= max || e.auth || !(e.busy || e.net)) throw e;
          return new Promise(function (ok) { setTimeout(ok, 1500 * Math.pow(2, n) + Math.random() * 800); }).then(function () { return go(n + 1); });
        });
    }
    return go(0);
  }
  // e.net: the link never answered (offline, timed out, or Google sent a sign-in page instead of data); e.busy: server lock wait ran out; e.auth: server says nobody is signed in
  function jsonp1(params, ms) {
    return new Promise(function (ok, no) {
      if (!API) return no(new Error('not connected'));
      if (window.MMKey && MMKey.on) return MMKey.jsonp(API, params, ms).then(ok, no);
      var cb = 'lk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), s = D.createElement('script'), t;
      window[cb] = function (r) { clearTimeout(t); delete window[cb]; s.remove(); (r && r.ok) ? ok(r) : no(Object.assign(new Error((r && r.error) || 'failed'), { busy: !!(r && r.busy), auth: !!(r && r.auth) })); };
      params.callback = cb; s.src = API + '?' + new URLSearchParams(params).toString();
      s.onerror = function () { clearTimeout(t); delete window[cb]; s.remove(); no(Object.assign(new Error('offline or not signed in'), { net: true })); };
      t = setTimeout(function () { delete window[cb]; s.remove(); no(Object.assign(new Error('timed out'), { net: true })); }, ms || 20000);
      D.head.appendChild(s);
    });
  }
  // gzip + base64url so a lab's save fits in a few short requests; plain JSON where the browser can't compress
  function pack(obj) {
    var txt = JSON.stringify(obj);
    if (!('CompressionStream' in window)) return Promise.resolve('j' + txt);
    return new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer().then(function (b) {
      var u = new Uint8Array(b), s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
      return 'z' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    });
  }
  function unpack(s) {
    if (s.charAt(0) === 'j') return Promise.resolve(JSON.parse(s.slice(1)));
    var b = atob(s.slice(1).replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text().then(JSON.parse);
  }

  /* ---------- profile: XP, streak, badges, events (shared by every lab) ---------- */
  function blank() { return { xp: 0, days: {}, badges: {}, labs: {}, tours: {}, name: '', period: '', t: 0, ev: [] }; }
  // v1 (before the x5 rescale) → v2: every XP total x5, so levels and ranks stay exactly where they were
  function migrate(p) {
    if ((p.v || 1) >= XP_V) return p;
    p.xp = Math.round((p.xp || 0) * 5);
    Object.keys(p.days || {}).forEach(function (k) { p.days[k] = Math.round(p.days[k] * 5); });
    Object.keys(p.labs || {}).forEach(function (k) { if (p.labs[k]) p.labs[k].xp = Math.round((p.labs[k].xp || 0) * 5); });
    p.v = XP_V; return p;
  }
  function loadProf() {
    try { prof = migrate(Object.assign(blank(), JSON.parse(get(PK) || 'null') || {})); } catch (e) { prof = migrate(blank()); }
    // the page saved this account's profile when the student arrived (mmProfPre): tours seen and consent are known before the lab opens
    try { var pre = get('mmProfPre'); if (pre) { prof = mergeProf(prof, readProfRow(pre)); put(PK, JSON.stringify(prof)); put('mmProfPre', ''); } } catch (e) {}
  }
  function saveProf(cloudToo) { prof.t = Date.now(); prof.v = XP_V; put(PK, JSON.stringify(prof)); drawChip(); if (cloudToo !== false) queueProf(); }
  function level(xp) { return Math.floor(Math.sqrt((xp || 0) / 200)) + 1; }   // L2 at 200, L3 at 800, L5 at 3200, L10 at 16200
  function levelXP(L) { return 200 * (L - 1) * (L - 1); }
  var TITLES = ['Rookie', 'Rookie', 'Explorer', 'Apprentice', 'Scholar', 'Word Smith', 'Ace', 'Expert', 'Master', 'Champion', 'Legend'];
  function title(L) { return TITLES[Math.min(L, TITLES.length - 1)]; }
  function isSchoolDay(d) { var w = d.getDay(); return w > 0 && w < 6; }
  function key(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  // streak = school days in a row with XP (weekends don't break it; today counts once you earn some)
  function streak() { return (prof && prof.streak) || 0; } // server count: school days in a row with points (weekends skip, a streak freeze bridges one missed day)
  function todayXP() { return prof.days[today()] || 0; }
  function labCount() { return Object.keys(prof.labs).filter(function (k) { return prof.labs[k] && prof.labs[k].xp > 0; }).length; }
  function doneDays() { return Object.keys(prof.days).filter(function (k) { return prof.days[k] >= GOAL; }).length; }
  var CORE = [
    { id: 'first', e: '🌟', n: 'First Steps', d: 'Earn your first XP', ok: function () { return prof.xp > 0; } },
    { id: 'goal1', e: '🎯', n: 'Goal Getter', d: "Hit today's goal (" + GOAL + ' XP)', ok: function () { return todayXP() >= GOAL; } },
    { id: 'goal10', e: '🏹', n: 'Sharpshooter', d: 'Hit the daily goal on 10 days', ok: function () { return doneDays() >= 10; } },
    { id: 's3', e: '🔥', n: 'On Fire', d: '3-day streak', ok: function () { return streak() >= 3; } },
    { id: 's5', e: '📅', n: 'Full Week', d: '5-day streak', ok: function () { return streak() >= 5; } },
    { id: 's10', e: '⚡', n: 'Unstoppable', d: '10-day streak', ok: function () { return streak() >= 10; } },
    { id: 's20', e: '🌋', n: 'Volcano', d: '20-day streak', ok: function () { return streak() >= 20; } },
    { id: 'items100', e: '💯', n: 'Hundred Right', d: 'Get 100 right answers in all Labs', ok: function () { return (prof.items || 0) >= 100; } },
    { id: 'nohint', e: '🧠', n: 'No-Hint Week', d: 'Go 7 days without a hint', ok: function () { return !!prof.first && daysBetween(prof.first, today()) >= 7 && (!prof.hintDay || daysBetween(prof.hintDay, today()) >= 7); } },
    { id: 'comeback', e: '🦸', n: 'Comeback', d: 'Come back after 4+ days away', ok: function () { return !!prof.comeback; } },
    { id: 'x100', e: '🥉', n: 'Bronze', d: 'Earn 500 XP', ok: function () { return prof.xp >= 500; } },
    { id: 'x500', e: '🥈', n: 'Silver', d: 'Earn 2,500 XP', ok: function () { return prof.xp >= 2500; } },
    { id: 'x1000', e: '🥇', n: 'Gold', d: 'Earn 5,000 XP', ok: function () { return prof.xp >= 5000; } },
    { id: 'x2500', e: '💎', n: 'Diamond', d: 'Earn 12,500 XP', ok: function () { return prof.xp >= 12500; } },
    { id: 'x5000', e: '👑', n: 'Royalty', d: 'Earn 25,000 XP', ok: function () { return prof.xp >= 25000; } },
    { id: 'lv5', e: '🎓', n: 'Scholar', d: 'Reach level 5', ok: function () { return level(prof.xp) >= 5; } },
    { id: 'lv10', e: '🏛️', n: 'Champion', d: 'Reach level 10', ok: function () { return level(prof.xp) >= 10; } },
    { id: 'hop3', e: '🐸', n: 'Lab Hopper', d: 'Practice in 3 labs', ok: function () { return labCount() >= 3; } },
    { id: 'all5', e: '🧪', n: 'Mad Scientist', d: 'Practice in all 16 labs', ok: function () { return labCount() >= 16; } },
    { id: 'named', e: '🪪', n: 'On the Board', d: 'Pick your name for the leaderboard', ok: function () { return !!prof.name; } },
    // newer badges: each pays points when the server awards it (Code.gs BADGE_PTS has the same numbers)
    { id: 'goal3', e: '🎯', n: 'Triple Goal', d: 'Hit the daily goal on 3 days', pts: 25, ok: function () { return doneDays() >= 3; } },
    { id: 'goal25', e: '🏆', n: 'Goal Machine', d: 'Hit the daily goal on 25 days', pts: 100, ok: function () { return doneDays() >= 25; } },
    { id: 's30', e: '🚀', n: 'Month Streak', d: '30-day streak', pts: 200, ok: function () { return streak() >= 30; } },
    { id: 'items250', e: '🎓', n: '250 Right', d: 'Get 250 right answers in all Labs', pts: 50, ok: function () { return (prof.items || 0) >= 250; } },
    { id: 'items1000', e: '🧠', n: 'Thousand Right', d: 'Get 1,000 right answers in all Labs', pts: 200, ok: function () { return (prof.items || 0) >= 1000; } },
    { id: 'lv3', e: '🥳', n: 'Level 3', d: 'Reach level 3', pts: 20, ok: function () { return level(prof.xp) >= 3; } },
    { id: 'lv7', e: '🌟', n: 'Level 7', d: 'Reach level 7', pts: 100, ok: function () { return level(prof.xp) >= 7; } },
    { id: 'lv15', e: '🌈', n: 'Level 15', d: 'Reach level 15', pts: 300, ok: function () { return level(prof.xp) >= 15; } },
    { id: 'shopper', e: '🛍️', n: 'First Purchase', d: 'Buy something in the shop', pts: 10, ok: function () { return (prof.spent || 0) > 0; } },
    { id: 'steps25', e: '🪜', n: 'Step Stacker', d: 'Finish 25 steps in all Labs', pts: 50, ok: function () { return Object.keys(prof.labs || {}).reduce(function (n, k) { return n + ((prof.labs[k] || {}).steps || 0); }, 0) >= 25; } },
    { id: 'steps100', e: '🏔️', n: 'Step Master', d: 'Finish 100 steps in all Labs', pts: 150, ok: function () { return Object.keys(prof.labs || {}).reduce(function (n, k) { return n + ((prof.labs[k] || {}).steps || 0); }, 0) >= 100; } }
  ];
  // every lab gets these free (their id is the lab's name, e.g. vocab:first)
  var GEN = [
    { id: 'first', e: '👣', n: 'First Step', d: 'Finish your first step here' },
    { id: 'perfect', e: '💯', n: 'Clean Step', d: 'Finish a step with no misses' },
    { id: 'quick', e: '⚡', n: 'Quick Step', d: 'Finish a step in 2 minutes or less' },
    { id: 'items25', e: '🎯', n: '25 Right', d: 'Get 25 right in this lab' },
    { id: 'all', e: '🏁', n: 'All Steps', d: 'Finish every step in this lab' },
    { id: 'steps10', e: '🪜', n: 'Ten Steps', d: 'Finish 10 steps in this lab', pts: 25 },
    { id: 'items100', e: '💎', n: '100 Right Here', d: 'Get 100 right in this lab', pts: 40 },
    { id: 'perfect5', e: '✨', n: 'Five Clean Steps', d: 'Finish 5 steps with no misses', pts: 30 },
    { id: 'quick5', e: '🏎️', n: 'Five Quick Steps', d: 'Finish 5 steps in 2 minutes or less', pts: 30 }
  ];
  function labBadges() { return ((cfg && cfg.badges) || []).concat(GEN); }
  function allBadges() { return CORE.concat(labBadges().map(function (b) { return Object.assign({ lab: cfg.id }, b, { id: cfg.id + ':' + b.id }); })); }
  // a lab's badge (LabKit.badge): the server checks the lab's counts and keeps it. The celebration waits for its yes.
  function badge(id) {
    if (!cfg || !API || !consented()) return false;
    var full = cfg.id + ':' + id;
    if (prof.badges[full]) return false;
    jsonp({ action: 'badge', collection: 'labs', lab: cfg.id, ids: JSON.stringify([id]) }).then(function (r) {
      if (r.badges && r.badges[full] && !prof.badges[full]) { prof.badges[full] = r.badges[full]; put(PK, JSON.stringify(prof)); celebrateBadge(full); }
    }, function () {});
    return true;
  }
  function celebrateBadge(id) { var b = allBadges().filter(function (x) { return x.id === id; })[0]; celebrate(b ? b.e + ' Badge: ' + b.n + (b.pts ? ' · +' + b.pts + ' XP' : '') : '🎖️ New badge!', 'badge'); }
  function mergeBadges(map) { Object.keys(map || {}).forEach(function (k) { prof.badges[k] = prof.badges[k] ? Math.min(prof.badges[k], map[k]) : map[k]; }); put(PK, JSON.stringify(prof)); }
  /* ---------- points: the server counts them. Labs send EVENTS (what happened); each reply carries the new totals. ---------- */
  var QK = 'mmEvq', TK = '', T_START = Date.now();   // TK: this lab page's pacing ticket from the server (Code.gs ITEM_GAP)
  /* Events (right answers, steps, sentences) go through one queue that lives on this computer first:
     1. every event gets an id and is written to localStorage at once (nothing is lost if the page closes or the network drops);
     2. answers and sentences wait up to 2.5 s and travel together in ONE request (action=ebatch); a finished step, a lab, or Show me goes right away;
     3. the server counts an id only once, so a retry after a lost reply never pays twice; an event leaves the queue only when the server has answered;
     4. a failed send tries again after 2 s, 4 s, 8 s ... up to a minute, and when the page closes the rest goes out by sendBeacon. */
  var meBusy = false, evTimer = 0, evBusy = false, evFail = 0, noBatch = false, guess = {};
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function evList() {
    var l = []; try { l = JSON.parse(get(QK) || '[]'); } catch (e) {}
    return l.map(function (x) { return x && x.action === 'event' ? { i: uid(), k: x.kind, l: x.lab, it: x.it, f: x.first, s: x.step, x: x.ev, t0: Date.now() } : x; }).filter(function (x) { return x && x.k; }); // a queue saved by an older labkit is converted
  }
  function evSave(l) { put(QK, JSON.stringify(l.slice(-300))); }
  function wire(x) { var w = { i: x.i, k: x.k, l: x.l, a: Math.max(0, Date.now() - (x.t0 || Date.now())), t: TK }; if (x.it != null) w.it = x.it; if (x.f) w.f = 1; if (x.s != null) w.s = x.s; if (x.sd) w.sd = x.sd; if (x.x != null) w.x = x.x; return w; }
  function send(kind, extra, guess0) {
    if (labClosed) return;
    extra = extra || {};
    var q = { i: uid(), k: kind, l: cfg ? cfg.id : 'lab', t0: Date.now() };
    if (extra.it != null) q.it = extra.it; if (extra.first) q.f = 1; if (extra.step != null) q.s = extra.step; if (extra.sd) q.sd = extra.sd; if (extra.ev != null) q.x = extra.ev;
    if (guess0 != null) guess[q.i] = guess0;   // already shown on screen (not sent, not saved)
    evSave(evList().concat([q]));
    if (!API || !consented()) return Promise.resolve(null);
    if (kind !== 'item' && kind !== 'journal' || evList().length >= 10) evFlush(); else if (!evTimer) evTimer = setTimeout(evFlush, 2500);
    return Promise.resolve(null);
  }
  function flushEv() { evFlush(); }   // kept for older callers: sends what waited on this computer, in order
  function evFlush(beacon) {
    clearTimeout(evTimer); evTimer = 0;
    if (!API || !consented() || (evBusy && !beacon)) return;
    var l = evList(); if (!l.length) return;
    if (!TK && cfg && !beacon && !meBusy) { // no pacing ticket yet (the page just opened): get one first, or the server would not count these
      meBusy = true;
      jsonp({ action: 'me', collection: 'labs', lab: cfg.id }).then(function (r) { meBusy = false; cfgIn(r.cfg); focusIn(r); if (r.tk) TK = r.tk; if (r.snap) snapIn(r.snap); evFlush(); }, function (e) { meBusy = false; netFail(e); evRetry(e); });
      return;
    }
    var take = [], len = 0;
    for (var n = 0; n < l.length; n++) { var s = JSON.stringify(wire(l[n])).length + 3; if (take.length && (len + s > 2200 || take.length >= 25)) break; take.push(l[n]); len += s; }
    if (beacon) { // page closing: fire and forget; the queue keeps the events, ids stop a double count if the page comes back
      try { var fb = ftTake(); navigator.sendBeacon(API, new Blob([JSON.stringify(Object.assign({ action: 'ebatch', b: JSON.stringify(take.map(wire)) }, fb.length ? { ft: JSON.stringify(fb) } : {}, window.MMKey && MMKey.on && MMKey.params ? MMKey.params() : {}))], { type: 'text/plain' })); } catch (e) {}
      return;
    }
    if (noBatch) { // backend without ebatch (not deployed yet): the old way, one event at a time
      var o = take[0], q0 = { action: 'event', collection: 'labs', lab: o.l, kind: o.k, tk: TK }; if (o.it != null) q0.it = o.it; if (o.f) q0.first = 1; if (o.s != null) q0.step = o.s; if (o.sd) q0.sd = o.sd; if (o.x != null) q0.ev = o.x;
      evBusy = true;
      return jsonp(q0, 0, true).then(function (r) { evBusy = false; evDone([o]); applyReply(r, { kind: o.k, _g: guess[o.i] }, o.t0 < T_START); evMore(); }, function (e) { evBusy = false; if (/Bad event/.test(e.message)) evDone([o]); netFail(e, evFlush); evRetry(e); });
    }
    evBusy = true;
    var ftq = ftTake(), eb = { action: 'ebatch', collection: 'labs', b: JSON.stringify(take.map(wire)) }; if (ftq.length) eb.ft = JSON.stringify(ftq);   // first-try totals ride along (teacher only)
    jsonp(eb).then(function (r) {
      evBusy = false; evFail = 0; evDone(take); ftDone(ftq);
      var res = r.res || [];
      res.forEach(function (x, i) {
        var o = take[i]; if (!o || x.dup || x.bad) return;
        applyReply({ pts: x.pts, capped: x.capped, nb: x.nb, tk: i === res.length - 1 ? r.tk : '', snap: i === res.length - 1 ? r.snap : null }, { kind: o.k, _g: guess[o.i] }, o.t0 < T_START); delete guess[o.i];
      });
      if (r.tk) TK = r.tk;
      if (r.snap && !(res.length && !res[res.length - 1].dup && !res[res.length - 1].bad)) snapIn(r.snap);
      if (cloud === 'retry' || cloud === 'auth') { netOK(); }
      evMore();
    }, function (e) {
      evBusy = false;
      if (/Unknown action/.test(e.message)) { noBatch = true; return evMore(); }
      if (/^Bad event/.test(e.message)) { evDone(take); return evMore(); }   // cannot ever work: drop, do not loop
      netFail(e, evFlush); evRetry(e);
    });
  }
  function evDone(done) { var ids = {}; done.forEach(function (x) { ids[x.i] = 1; }); evSave(evList().filter(function (x) { return !ids[x.i]; })); }
  function evMore() { if (evList().length) setTimeout(evFlush, 300); }
  function evRetry(e) { evFail++; clearTimeout(evTimer); evTimer = setTimeout(evFlush, e && e.auth ? 30000 : Math.min(60000, 2000 * Math.pow(2, evFail - 1))); }
  // the reply is the truth: totals, badges won, and what was counted or not
  function applyReply(r, q, quiet) {
    if (!r || !prof) return;
    if (r.tk) TK = r.tk;
    var before = level(prof.xp), n = r.pts || 0, g = q._g;   // g: the points already shown the moment the answer was given
    if (r.snap) snapIn(r.snap);
    if (!quiet) {
      if (g != null) { // the page showed the win and the confetti at once; this only adds what the server added
        if (n > g) pop('+' + (n - g) + ' bonus XP');
        else if (n < g && n >= 0 && g > 0 && q.kind !== 'item') toast('Counted, but fewer points: ' + (r.capped || 'already earned today') + '.');
        else if (n < 0) pop('−' + (-n) + ' points · answer shown');
      } else {
        if (n > 0) pop('+' + n + ' XP');
        else if (n < 0) pop('−' + (-n) + ' points · answer shown');
        if (q.kind === 'item' && n > 0 && window.MMPet) MMPet.cheer(1);
        if (q.kind === 'step' && n > 0) { celebrate('✅ Step done! +' + n + ' XP'); rain(); if (window.MMPet) MMPet.cheer(2); }
        else if (q.kind === 'lab' && n > 0) { celebrate('🏁 Lab done! +' + n + ' XP', 'lab'); rain(); if (window.MMPet) MMPet.cheer(2); }
      }
      if (r.capped && (q.kind === 'step' || q.kind === 'lab') && !(g > 0)) toast('Practice counted, no points: ' + r.capped + '.');
    }
    (r.nb || []).forEach(function (id) { celebrateBadge(id); });
    var L1 = level(prof.xp);
    if (L1 > before) celebrate('⬆️ Level ' + L1 + '! You are now a ' + title(L1) + '.', 'level');
    drawChip();
  }
  // the server's totals into this page's copy (the copy is only for drawing; the server decides)
  function snapIn(s) {
    if (shopN > 0) s = Object.assign({}, s, { owned: prof.owned, place: prof.place, equip: prof.equip, spent: prof.spent, freeze: prof.freeze, balance: s.xp - (prof.spent || 0) });
    prof.xp = s.xp; prof.spent = s.spent; prof.balance = s.balance; prof.days = s.days || {}; prof.labs = s.labs || {}; prof.badges = s.badges || {};
    prof.owned = s.owned || []; prof.place = s.place || {}; prof.equip = s.equip || {}; prof.freeze = s.freeze || 0;
    prof.streak = s.streak || 0; prof.today = s.today || 0; prof.items = s.items || 0; prof.comeback = s.comeback || 0;
    if (s.hintDay) prof.hintDay = s.hintDay;
    if (s.sm) prof.sm = s.sm;
    if (s.name) { prof.name = s.name; prof.period = s.period || prof.period; }
    prof.bg = s.bg || ''; if (prof.bg !== 'ok') put('mmBgImg', ''); prof.pets = s.pets || {}; prof.pet = s.pet || ''; prof.lp = s.lp || {}; prof.hab = s.hab || {}; if (window.MMPet && !habT) Object.keys(prof.hab).forEach(function (l) { MMPet.setLayout(l, prof.hab[l]); }); prof.sd = s.sd || prof.sd || { s: {}, l: [] }; prof.riddle = s.riddle || ''; prof.ln = s.ln || ''; prof.lu = s.lu || '';
    put(PK, JSON.stringify(prof)); drawChip(); renderSlots(); renderPet(); applyBg(); petSync();
    try { window.dispatchEvent(new CustomEvent('mm-unlocks', { detail: prof.owned })); } catch (e) {}   // labs redraw locked games
  }
  function serverMe() {
    if (!API || !consented()) return;
    jsonp({ action: 'me', collection: 'labs', lab: cfg ? cfg.id : '' }).then(function (r) { if (r && r.goals) meGoalsOk(Object.assign({ me: r.me || '' }, r.goals)); cfgIn(r.cfg); focusIn(r); hbStart(); if (r.tk) TK = r.tk; if (r.snap) snapIn(r.snap); flushEv(); }, function () {});
    // Mr. Miller's Hub can open the secret games for a period: the server lists 'unlock:secret' while it is open
    jsonp({ action: 'unlocks', collection: 'labs' }).then(function (r) { tmpOwned = (r.ids || []).filter(function (x) { return !((prof.owned || []).indexOf(x) >= 0); }); try { window.dispatchEvent(new CustomEvent('mm-unlocks', { detail: unlocks() })); } catch (e) {} }, function () {});
    // the ability group (A-D) set by the pretest or by hand: each lab serves the matching version
    jsonp({ action: 'mygroup', collection: 'labs' }).then(function (r) { var g = r.group && r.group.g; groupMine = /^[A-D]$/.test(g) ? g : ''; try { window.dispatchEvent(new CustomEvent('mm-group', { detail: group() })); } catch (e) {} }, function () {});
  }
  // 🎯 auto practice: the server sends focus { labs: { lab id: standard }, next } only to a student Mr. Miller turned it on for. Each reply replaces it (none = off), so the class week comes back
  var focusMap = null;
  function focusIn(r) { var was = JSON.stringify(focusMap); focusMap = r && r.ok && r.focus && r.focus.labs ? r.focus : null; if (JSON.stringify(focusMap) !== was) try { window.dispatchEvent(new CustomEvent('mm-focus', { detail: focus() })); } catch (e) {} }
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__lkFocus = function (f) { focusIn({ ok: true, focus: f }); };   // browser tests on this computer only
  function focus() { return !teacher && focusMap && cfg && typeof focusMap.labs[cfg.id] === 'string' ? focusMap.labs[cfg.id] : ''; }   // this lab's standard, or ''
  var tmpOwned = [], groupMine = '', groupPrev = (function () { try { return sessionStorage.getItem('mmGroupPrev') || ''; } catch (e) { return ''; } })();
  // 'A'-'D'. Not placed yet = 'C' (on level). Mr. Miller can preview each version (teacher view only).
  function group() { return (teacher && groupPrev) || groupMine || 'C'; }
  var usesGroup = false; // true once the lab itself asks for the ability level: only then does the gear show the preview buttons
  function placed() { return !!groupMine; }
  // teacher preview only: ' · 👁 Level 1 words: a, b, c' for a lab's top line, so the change shows before a step is opened
  function groupSets() { var g = cfg && cfg.groupSets; return (typeof g === 'function' ? g() : g) || ['A', 'B', 'C', 'D']; }
  function setName(s) { var n = s.split('').map(function (g) { return 'ABCD'.indexOf(g) + 1; }); return n.length > 1 ? 'Levels ' + n.join(' and ') : 'Level ' + n[0]; }
  function groupPeek(words) { return teacher && groupPrev ? ' · 👁 ' + setName(groupSets().filter(function (s) { return s.indexOf(groupPrev) >= 0; })[0] || groupPrev) + ' words: ' + words.slice(0, 4).join(', ') : ''; }
  function setGroupPreview(g) { groupPrev = /^[A-D]$/.test(g) ? g : ''; try { sessionStorage.setItem('mmGroupPrev', groupPrev); } catch (e) {} try { window.dispatchEvent(new CustomEvent('mm-group', { detail: group() })); } catch (e) {} }
  // legacy: older labs add XP directly. Points come only from events now, so this does nothing.
  function xp() {}
  // a lab's finished work. The page answers at once (points, confetti, rain); the server's reply later corrects the totals.
  var OPT = (function () { try { var o = JSON.parse(get('mmOpt') || 'null'); if (o && o.d === today()) return o; } catch (e) {} return { d: today(), s: {}, i: {} }; })();
  function optSeen(bucket, k) { if (OPT[bucket][k]) return true; OPT[bucket][k] = 1; put('mmOpt', JSON.stringify(OPT)); return false; }
  // points shown now (the server may change them): moves the chip and the day's total, and cheers a level-up at once
  function optPts(n) {
    if (!prof || !n) return;
    var b4 = level(prof.xp); prof.xp += n; prof.days = prof.days || {}; prof.days[today()] = (prof.days[today()] || 0) + n; if (prof.balance != null) prof.balance += n; drawChip();
    if (level(prof.xp) > b4) setTimeout(function () { celebrate('⬆️ Level ' + level(prof.xp) + '! You are now a ' + title(level(prof.xp)) + '.', 'level'); if (window.MMPet && MMPet.levelUp) MMPet.levelUp(level(prof.xp)); }, 1400);
  }
  /* ---------- Labs editor settings (server 'me' reply), once-per-day steps, Packets, Live Labs heartbeat ---------- */
  var CFG = {}, DEF_PTS = { item: 5, first: 5, step: 50, lab: 100 };
  function P(k) { var v = CFG.pts && CFG.pts[k]; return v != null && isFinite(v) ? +v : DEF_PTS[k]; }
  // Labs editor: a lab Mr. Miller hid (cfg.labs.<id>.off = 1) shows a closed card to students and earns nothing. Teacher view stays open.
  var labClosed = false;
  function closeIfOff() {
    var o = cfg && CFG && CFG.labs && CFG.labs[cfg.id];
    if (labClosed || teacher || !o || !o.off || GT.g) return;   // GT.g: opened from a goal he ticked this lab for in Goals Lab
    labClosed = true;
    var b = document.body; b.innerHTML = '<main style="max-width:480px;margin:12vh auto;padding:24px;text-align:center;font:400 16px/1.5 Lexend,system-ui,sans-serif;color:var(--ink,#fff)"><h1 style="font-size:1.4rem;margin:0 0 8px">This lab is closed right now</h1><p style="color:var(--muted,#b8c0e0)">Your teacher will open it again soon.</p><p><a href="index.html" style="display:inline-flex;align-items:center;min-height:44px;padding:8px 18px;border-radius:12px;background:var(--accent,#7C6CF6);color:#fff;text-decoration:none">← Back to Tools</a></p></main>';
  }
  function cfgIn(c) {
    if (!c) return; CFG = c;
    closeIfOff();
    Object.keys(c.labs || {}).forEach(function (id) { var o = c.labs[id] || {}; if (o.name || o.emoji) { var old = (LABS[id] || '').split(' '); LABS[id] = (o.emoji || old[0] || '') + ' ' + (o.name || old.slice(1).join(' ')); } });
  }
  // a step's name as Mr. Miller renamed it in the Labs tool (labs may show this instead of their own text)
  function stepName(lab, name) { var m = CFG.steps || {}; return m[lab + '|' + name] || name; }
  function skey(n) { return String(n || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 60); }
  // true when this step already paid its points today (the server's list, so a cleared browser or another computer cannot farm it). Practice items stay open.
  function stepDone(name, lab) {
    lab = lab || (cfg && cfg.id) || ''; var k = skey(name), sd = prof && prof.sd, l = sd && sd.s && sd.s[lab];
    return !!((l && l.indexOf(k) >= 0) || (OPT.s[lab + '|' + String(name).slice(0, 60)]));
  }
  function labDone(lab) { lab = lab || (cfg && cfg.id) || ''; var sd = prof && prof.sd; return !!((sd && sd.l && sd.l.indexOf(lab) >= 0) || OPT.s[lab + '|lab']); }
  // true when this lab's right answers no longer pay XP today (server list sd.x; an older server without it says no)
  var xdTold = false;
  function itemsDone(lab) { lab = lab || (cfg && cfg.id) || ''; var sd = prof && prof.sd; return !!(sd && sd.x && sd.x.indexOf(lab) >= 0); }
  // right/wrong streak and the step in progress, for Mr. Miller's Live Labs
  var HB = { r: 0, w: 0, st: '', ns: 0, on: 0, lastIn: Date.now() };
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { D.addEventListener(ev, function () { HB.lastIn = Date.now(); }, true); });
  function hbRight() { HB.r++; HB.w = 0; }
  function hbWrong() { HB.w++; HB.r = 0; }
  /* 🎯 First-try counter, shared by every lab. It posts NOTHING to a parent unless this page is a goal session: opened with ?goal=<id> inside our own
     Goals Lab (a same-origin parent that sets window.MM_GOAL_HOST). Then every change goes to that parent by postMessage, to our own origin only.
     Auto: reward('item') and right() count a right answer, miss() and wrong() a wrong one. A wrong opens a retry: answers until the next right are the
     same question and do not count again. The same result twice within 300 ms is one answer (a lab that calls two of these for one answer).
     LabKit.tally(ok): count only (no points, no lockout). LabKit.tally(ok, key): key = the question; only the first answer per key counts, and from then on
     this page counts only keyed answers (the lab reports for itself). LabKit.tallyRead(wcpm, errors, title): one timed read.
     reward('journal'|'answer') and LabKit.work(): one piece of open work and its words (no right or wrong). Points, hints and Live Labs do not change. */
  var GT = (function () {
    var m = /[?&]goal=(\d{1,9})(&|$)/.exec(location.search), host = null;
    if (m && window.parent !== window) try { if (window.parent.MM_GOAL_HOST === 1 && window.parent.origin === window.origin) host = window.parent; } catch (e) {}   // another origin throws: never a host
    return { g: host ? +m[1] : 0, host: host, r: 0, t: 0, p: 0, w: 0, reads: [], open: false, keyed: false, seen: {}, pc: {}, lastOk: null, lastAt: 0 };
  })();
  function gtPost() { if (GT.g) try { GT.host.postMessage({ mm: 'goalTally', g: GT.g, lab: (cfg && cfg.id) || '', r: GT.r, t: GT.t, p: GT.p, w: GT.w, reads: GT.reads.slice(-20) }, window.origin); } catch (e) {} }
  function tally(ok, key) {
    if (!cfg || cfg.tally === 'pieces' || (!GT.g && !ftOn())) return;   // LabKit.init({ tally: 'pieces' }): a lab with no right or wrong answers (open writing) reports pieces only
    if (cfg.tally === 'keyed') GT.keyed = true;   // LabKit.init({ tally: 'keyed' }): the lab reports every answer with a key from the start; its games and other events never count
    ok = !!ok; var now = Date.now();
    if (key != null && key !== '') { GT.keyed = true; key = String(key).slice(0, 80); if (GT.seen[key]) return; GT.seen[key] = 1; return gtCount(ok); }
    if (GT.keyed) return;
    if (GT.lastOk === ok && now - GT.lastAt < 300) return;
    GT.lastOk = ok; GT.lastAt = now;
    if (!ok) { if (GT.open) return; GT.open = true; return gtCount(false); }
    if (GT.open) { GT.open = false; return; }   // the retry that got it right: already counted as wrong
    gtCount(true);
  }
  function gtCount(ok) { GT.t++; if (ok) GT.r++; ftAdd(ok); gtPost(); }
  /* 🎯 First-try accuracy for the teacher (every student, every lab that judges answers: init tally 'keyed' or 'auto'). The same first answers as above
     are added up per lab per day on this computer (localStorage mmFtq) and ride along with the next ebatch (param ft); never a request of its own.
     Each entry has an id, so a resend never counts twice (Code.gs ftAdd_). Teacher pages only read it; points, grades and the student's pages never do. */
  var FTQ = 'mmFtq';
  function ftOn() { return !!cfg && (cfg.tally === 'keyed' || cfg.tally === 'auto') && !teacher; }
  function ftList() { var l = []; try { l = JSON.parse(get(FTQ) || '[]'); } catch (e) {} return Array.isArray(l) ? l.filter(function (x) { return x && x.i && x.l; }) : []; }
  function ftAdd(ok) {
    if (!ftOn()) return;
    var l = ftList(), d = today(), x = l.filter(function (y) { return !y.s && y.l === cfg.id && y.d === d; })[0];
    if (!x) { x = { i: uid(), l: cfg.id, d: d, r: 0, t: 0, t0: Date.now() }; l.push(x); }
    if (x.t >= 200) return; x.t++; if (ok) x.r++;
    put(FTQ, JSON.stringify(l.slice(-30)));
  }
  function ftTake() {   // seal what is waiting (new answers start a new entry) and return up to 8 for this request
    var l = ftList(); if (!l.length) return [];
    l.forEach(function (x) { x.s = 1; }); put(FTQ, JSON.stringify(l));
    return l.slice(0, 8).map(function (x) { return { i: x.i, l: x.l, r: x.r, t: x.t, a: Math.max(0, Date.now() - (x.t0 || Date.now())) }; });
  }
  function ftDone(sent) { if (!sent.length) return; var ids = {}; sent.forEach(function (x) { ids[x.i] = 1; }); put(FTQ, JSON.stringify(ftList().filter(function (x) { return !ids[x.i]; }))); }
  // one saved piece = one piece. The same piece often arrives twice (reward 'answer' cut at 1,500 characters, Lab Work parts of 1,700), so it is known
  // by its first 600 characters and only its extra words are added. more: a later "(part 2 of 3)" of a piece already counted: words only.
  function tallyPiece(text, more) {
    if (!GT.g) return; text = String(text || '').trim(); if (text.length < 2) return;
    var k = (more ? '+' : '') + text.slice(0, 600), w = text.split(/\s+/).filter(function (x) { return /\w/.test(x); }).length, had = GT.pc[k];
    if (had != null) { if (w > had) { GT.w += w - had; GT.pc[k] = w; gtPost(); } return; }
    GT.pc[k] = w; if (!more) GT.p++; GT.w += w; gtPost();
  }
  function tallyRead(wcpm, err, title, words) {   // words: how many words were read (optional): reading accuracy goals need it
    if (!GT.g) return; wcpm = Math.round(+wcpm); err = Math.round(+err || 0); words = Math.round(+words || 0);
    if (!isFinite(wcpm) || wcpm < 0 || wcpm > 400 || err < 0 || err > 200) return;
    GT.reads.push({ wcpm: wcpm, e: err, wd: words > 0 && words <= 1500 ? words : 0, title: String(title || '').slice(0, 80) }); gtPost();
  }
  /* 🌟 LabKit.goalAuto(q): a normal lab result that may fill in this student's own goal by itself (Fluency Lab timed reads, Typing Lab runs).
     Sent only when the 'me' reply this page asks for anyway says the account has goals (show): a student without goals sends nothing, and the teacher never does.
     The server checks the goal, the numbers and the lab's own events; the student is never told. One retry with the same id (never saved twice). */
  function goalAuto(q) {
    if (teacher || !API) return;
    meGoalsP.then(function (r) {
      if (!r || !r.show || teacher) return;
      q = Object.assign({ action: 'goaltrial', auto: 1, cid: 'ga' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }, q);
      jsonp(q, 12000, true).catch(function () { return jsonp(q, 12000, true); }).catch(function () {});
    });
  }
  /* 🌟 Only Goals Lab: an account the server marks only:true (mygoals: the teacher linked at least one goal to it) practices through Goals Lab.
     A lab opened any other way goes to Goals Lab, unless Goals Lab frames it (a goal session) or it is in this account's active packet.
     The last answer is kept for this tab (mmOnly), so the lab does not flash first. No answer or any error: the lab opens as always. */
  var meGoalsOk, meGoalsP = new Promise(function (r) { meGoalsOk = r; });   // the goals answer inside the 'me' reply this page asks for anyway (F17)
  function goalsHref() { var b = D.baseURI || ''; return /^https?:/.test(b) ? new URL('goals-lab.html', b).href : 'https://eclecticenigma.github.io/class-site-public/goals-lab.html'; }
  function onlyGate() {
    if (!cfg || cfg.id === 'goals-lab' || cfg.id === 'packet' || GT.g || teacher || !API) return;
    var c = null, sent = false, asked = false; try { c = JSON.parse(sessionStorage.getItem('mmOnly') || 'null'); } catch (e) {}
    var age = c ? Date.now() - (+c.t || 0) : -1, fresh = !!c && age >= 0 && age < 6e5;   // asked within 10 minutes in this tab: no new request
    var other = function (m) { return !!(me && m && me !== m); };   // the saved answer was for another account
    // G: the account this page is signed in as, from whichever reply comes first (the account's copy, or 'me'); 6 s at most. A saved answer is
    // only acted on once the account is known, so on a shared computer another account's "Goals Lab only" never sends this one away.
    var known = Promise.race([pulled.then(function () { return me; }), meGoalsP.then(function (r) { return (r && r.me) || me; }), new Promise(function (ok) { setTimeout(function () { ok(me); }, 6000); })]);
    var go = function (m) {
      if (sent || teacher) return; sent = true;
      Promise.all([packet(false), known]).then(function (res) {
        var p = res[0], who = res[1] || me;
        if (teacher || (p && (p.items || []).some(function (x) { return x.k === 'lab' && x.id === cfg.id; }))) return;
        if (who && m && who !== m) { sent = false; return ask(); }
        location.replace(goalsHref());
      }, function () {});
    };
    var ask = function () {
      if (asked) return; asked = true;
      // the 'me' reply carries it; only an older server (or no 'me' within 6 s) costs a mygoals request
      Promise.race([meGoalsP, new Promise(function (ok) { setTimeout(function () { ok(null); }, 6000); })]).then(function (r) { return r || jsonp({ action: 'mygoals' }, 15000, true); }).then(function (r) { var on = !!(r && r.only && !r.teacher), m = String((r && r.me) || ''); try { sessionStorage.setItem('mmOnly', JSON.stringify({ on: on ? 1 : 0, g: r && r.show && !r.teacher ? 1 : 0, t: Date.now(), me: m })); } catch (e) {} if (on) go(m); }, function () {});
    };
    if (!fresh) return ask();
    if (c.on) go(c.me || '');
    pulled.then(function () { if (other(c.me)) ask(); });   // once this page knows the account: a saved answer for someone else is asked again
  }
  function heartbeat() {
    if (!API || teacher || !cfg || !cfg.id || !consented() || D.hidden) return;
    var idle = Math.round((Date.now() - HB.lastIn) / 1000); if (idle < 60) HB.on += 30;
    var q = { action: 'lkhb', collection: 'labs', lab: cfg.id, st: HB.st, r: HB.r, w: HB.w, idle: idle, on: HB.on, xt: (prof && prof.today) || 0, ns: HB.ns };
    if (MSG.ack.length) { q.ack = MSG.ack.join(','); MSG.sent = MSG.ack.slice(); }
    jsonp(q, 8000, true).then(function (r) { MSG.ack = MSG.ack.filter(function (i) { return MSG.sent.indexOf(i) < 0; }); MSG.sent = []; (r.msgs || []).forEach(showMsg); }, function () {});
  }
  /* Teacher pop-ups (Live Labs): a hint, bonus points or a message from Mr. Miller arrives in the heartbeat reply, shows in the same cream box as the save banner, stays until closed.
     The id goes into ack on the next heartbeat (the server then marks it seen for Mr. Miller); closing sends that heartbeat now. */
  var MSG = { shown: {}, ack: [], sent: [] };
  function showMsg(m) {
    if (!m || !m.id || MSG.shown[m.id] || !D.body) return; MSG.shown[m.id] = 1; MSG.ack.push(m.id);
    var box = D.getElementById('lkMsgs');
    if (!box) { box = el('div', { id: 'lkMsgs', role: 'region', 'aria-label': 'Message from your teacher' }); box.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:2147483001;display:grid;gap:8px;justify-items:center;pointer-events:none'; D.body.appendChild(box); }
    var ttl = m.k === 'points' ? '⭐ +' + (+m.n || 0) + ' points from Mr. Miller' : m.k === 'hint' ? '💡 A hint from Mr. Miller' : '💬 Message from Mr. Miller';
    var d = el('div', { role: 'alert' }); d.style.cssText = 'pointer-events:auto;width:min(560px,100%);background:#fff3cd;color:#3b2f00;border:2px solid #d4a017;border-radius:12px;padding:10px 12px;font:600 15px system-ui,sans-serif;display:flex;gap:8px;align-items:flex-start;box-shadow:0 4px 14px rgba(0,0,0,.25)';
    d.innerHTML = '<span style="flex:1;min-width:0;overflow-wrap:anywhere"><b>' + ttl + '</b>' + (m.x ? '<br>' + esc(m.x) : '') + '</span><button type="button" aria-label="Close this message" title="Close" style="min-height:36px;min-width:36px;padding:0;font-size:18px;border:0;background:transparent;color:#3b2f00;cursor:pointer">✕</button>';
    d.querySelector('button').onclick = function () { d.remove(); heartbeat(); };
    box.appendChild(d);
  }
  /* Lab Work record: every free-text answer (textarea, or a text box with 3+ characters) goes to the "Lab Work" tab of the Labs Ledger when the student leaves the box or presses Enter.
     One capture point for every lab: a document-level 'change' listener. Labs can also call LabKit.work(stepOrPrompt, text). reward('journal'|'answer') is captured too.
     Edits to a box that has not been sent yet replace the waiting text. The queue lives in localStorage until the server stores it (ids make a repeat harmless). */
  var LW = { q: [], seen: {}, keys: new WeakMap(), t: 0, busy: false };
  try { LW.q = JSON.parse(get('mmLW') || '[]').slice(-40); } catch (e) { LW.q = []; }
  function lwPrompt(e) {
    var t = e.getAttribute('aria-label') || '';
    if (!t && e.id) { var l = D.querySelector('label[for="' + e.id.replace(/"/g, '') + '"]'); if (l) t = l.textContent; }
    for (var n = e, up = 0; !t && n && n !== D.body && up < 5; n = n.parentElement, up++) for (var p = n.previousElementSibling, k = 0; !t && p && k < 3; p = p.previousElementSibling, k++) { var x = (p.textContent || '').replace(/\s+/g, ' ').trim(); if (x.length > 7 && x.length < 400 && !p.querySelector('textarea,input')) t = x; }
    t = (t || e.getAttribute('placeholder') || '').replace(/\s+/g, ' ').trim();
    return ((HB.st ? HB.st + ': ' : '') + t).slice(0, 120);
  }
  function lwAdd(step, text, key) {
    text = String(text || '').trim().slice(0, 1800); if (text.length < 2 || !API || teacher || !cfg || !cfg.id || !prof || !consented()) return;
    var sk = cfg.id + '|' + text; if (LW.seen[sk]) return; LW.seen[sk] = 1;
    var it = key && LW.q.filter(function (x) { return x.k === key && !x.busy; })[0];
    if (it) { it.x = text; it.s = String(step || '').slice(0, 120); }
    else LW.q.push({ i: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), k: key || '', l: cfg.id, s: String(step || '').slice(0, 120), x: text, t0: Date.now(), n: 0 });
    lwSave(); clearTimeout(LW.t); LW.t = setTimeout(lwFlush, 6000);
  }
  function lwSave() { put('mmLW', JSON.stringify(LW.q.slice(-40).map(function (x) { return { i: x.i, l: x.l, s: x.s, x: x.x, t0: x.t0, n: x.n }; }))); }
  function lwFlush() {
    if (LW.busy || !LW.q.length || !API || teacher || !prof || !consented()) return;
    var take = [], size = 0; for (var i = 0; i < LW.q.length && take.length < 12; i++) { var z = encodeURIComponent(LW.q[i].x).length + 300; if (take.length && size + z > 5500) break; take.push(LW.q[i]); size += z; }
    take.forEach(function (x) { x.busy = 1; }); LW.busy = true;
    jsonp({ action: 'lwork', collection: 'labs', b: JSON.stringify(take.map(function (x) { return { i: x.i, l: x.l, s: x.s, x: x.x, a: Date.now() - x.t0 }; })) }, 15000, true).then(function () {
      LW.q = LW.q.filter(function (x) { return take.indexOf(x) < 0; });
    }, function (e) { take.forEach(function (x) { x.busy = 0; x.n++; }); LW.q = LW.q.filter(function (x) { return x.n < 6 || e.auth; }); }).then(function () { LW.busy = false; lwSave(); if (LW.q.length) { clearTimeout(LW.t); LW.t = setTimeout(lwFlush, 20000); } });
  }
  D.addEventListener('change', function (ev) {
    var e = ev.target; if (!e || !e.tagName || e.disabled || e.closest('[id^="lk"],[class*="lk-"],[class^="lk"],dialog,#v-print,[data-nowork]')) return;
    var tag = e.tagName, ty = (e.type || '').toLowerCase();
    if (tag === 'INPUT' && ty && ty !== 'text') return; if (tag !== 'INPUT' && tag !== 'TEXTAREA') return;
    if (/search|filter|lookup|find|pin|passw|name$|email/i.test((e.id || '') + ' ' + (e.name || '') + ' ' + (e.getAttribute('aria-label') || ''))) return;
    var v = (e.value || '').trim(); if (tag === 'INPUT' && v.length < 3) return;
    var key = LW.keys.get(e); if (!key) LW.keys.set(e, key = 'e' + Math.random().toString(36).slice(2, 8));
    lwAdd(lwPrompt(e), v, key);
  }, true);
  setTimeout(lwFlush, 5000); addEventListener('visibilitychange', function () { if (document.hidden) lwFlush(); }); addEventListener('pagehide', lwFlush);
  var hbT = 0; function hbStart() { if (hbT) return; hbT = setInterval(heartbeat, 30000); setTimeout(heartbeat, 4000); }
  // Packets: the active packet of this account (or null). Cached 3 minutes in this tab. Home and Labs pages call LabKit.packet().
  function packet(force) {
    var c = null; try { c = JSON.parse(sessionStorage.getItem('mmPk') || 'null'); } catch (e) {}
    if (!force && c && Date.now() - c.t < 180000) return Promise.resolve(c.p);
    return jsonp({ action: 'pkmine', collection: 'labs' }).then(function (r) { var p = r.packet || null; try { sessionStorage.setItem('mmPk', JSON.stringify({ t: Date.now(), p: p })); } catch (e) {} try { window.dispatchEvent(new CustomEvent('mm-packet', { detail: p })); } catch (e) {} return p; }, function () { return c ? c.p : null; });
  }
  function packetDone(i) { return jsonp({ action: 'pkdone', collection: 'labs', i: i }).then(function (r) { try { sessionStorage.removeItem('mmPk'); } catch (e) {} return packet(true); }); }
  function reward(kind, o) {
    if (labClosed) return;
    o = o || {};
    if (kind === 'item') {
      tally(true);
      epoch++; fastN = 0;   // a right answer starts the guessing count again, also while it pays nothing
      if (Date.now() < noPay) { toast('Guessing fast does not earn points. Think, then pick.'); return; }   // anti-spam: no pay right after a lockout
      var a = { first: o.first ? 1 : 0 }; if (o.it != null) a.it = String(o.it).slice(0, 60);
      var xd = labDone() || itemsDone(), g = o.it != null && optSeen('i', a.it) || xd ? 0 : P('item') + (o.first ? P('first') : 0); hbRight();
      if (xd && !xdTold) { xdTold = true; toast('XP for this lab is done for today. Your practice still counts.'); }
      if (g) { pop('+' + g + ' XP'); optPts(g); } confetti('item'); if (window.MMPet) MMPet.cheer(1);
      send('item', a, g);
    } else if (kind === 'step') {
      if (Date.now() - spamAt < 15 * 60000) { spamAt = 0; celebrate('✅ Step done. No XP this time: too many quick guesses.', 'step'); return; }   // guessing is never paid, not even by finishing
      var nm = String(o.name || o.step || 'step').slice(0, 60), paid = stepDone(nm), gs = optSeen('s', (cfg ? cfg.id : '') + '|' + nm) || paid ? 0 : P('step'); HB.st = nm; HB.ns++;
      celebrate(gs ? '✅ Step done! +' + gs + ' XP' : '✅ Step done. No points: this step already paid today.', 'step'); rain(); if (window.MMPet) MMPet.cheer(2);
      if (gs) { pop('+' + gs + ' XP'); optPts(gs); }
      var stds = Array.isArray(o.std) ? (o.std.length ? o.std.join(',') : '-') : '';   // the standards this step practiced: '-' = none of the lab's; no std = the lab does not say
      send('step', { step: nm, sd: stds }, gs);   // 'perfect' and time are measured by the server
    } else if (kind === 'lab') {
      var gl = optSeen('s', (cfg ? cfg.id : '') + '|lab') || labDone() ? 0 : P('lab');
      celebrate('🏁 Lab done!' + (gl ? ' +' + gl + ' XP' : ''), 'lab'); rain(); if (window.MMPet) MMPet.cheer(2);
      if (gl) { pop('+' + gl + ' XP'); optPts(gl); }
      send('lab', null, gl);
    } else if (kind === 'journal' || kind === 'answer') { var t = String(o.text || o.ev || '').slice(0, 1500); if (t) { tallyPiece(t); send(kind, { ev: t }); lwAdd(o.step || o.prompt || kind, t); } }
  }
  /* Anti-spam (item 29). Clicking answers until one is right must not pay.
     - Multiple-choice boxes (.opts and any box marked data-guard): the 3rd quick click in a box (3 in 6 s) is stopped and the box locks for 4 s.
     - Other games (matching, builders) call LabKit.miss(key) on a wrong try and LabKit.locked(key) before accepting a click: from the 2nd miss in 25 s the game locks 3 s, then 5 s, then 8 s.
     - After any lockout, correct answers earn nothing for 20 s (reward('item') is dropped), so guessing never beats thinking. */
  var noPay = 0, spamAt = 0, MISS = {}, epoch = 0;   // spamAt: when guessing last got a lockout (a step finished soon after pays nothing)
  function locked(key) { var m = MISS[key], left = m ? Math.ceil((m.until - Date.now()) / 1000) : 0; if (left > 0) toast('⏳ Think first. Try again in ' + left + 's.'); return left > 0 ? left : 0; }
  function miss(key, noTally) {   // noTally: a game miss (a memory card that did not match), not an answer to a question
    hbWrong(); if (!noTally) tally(false); var now = Date.now(), m = MISS[key] = MISS[key] || { n: 0, t: 0, until: 0 };
    if (now - m.t > 25000) m.n = 0; m.n++; m.t = now;
    if (m.n >= 2) { m.until = now + [3000, 3000, 5000][Math.min(m.n - 2, 2)] + (m.n > 4 ? 3000 : 0); noPay = now + 20000; spamAt = now; toast('🤔 Slow down. Read first, then pick. No points for guessing.'); }
    return m.n;
  }
  function hit(key) { delete MISS[key]; }
  var GUARD_SEL = '.opts,[data-guard]', gst = new WeakMap(), lastA = 0, lastB = null, fastN = 0, keyHit = 0, gUntil = 0;   // lastA/lastB/fastN: pace across questions (3 answers in a row, each under 1.2 s after the last one and none of them right = guessing; a right answer starts the count again)
  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button') : null; if (!b || b.disabled || (keyHit && !e.isTrusted)) return;   // keyHit: a number key already counted this answer
    var box = b.closest(GUARD_SEL); if (!box || box.dataset.guard === 'off' || box.closest('#v-print,dialog,.lk-teacher')) return;
    guard(e, box);
  }, true);
  window.addEventListener('keydown', function (e) {   // number keys count like clicks, also in labs whose shortcut calls the answer code directly
    var t = e.target || {}; if (e.repeat || !/^[1-9]$/.test(e.key) || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable || D.querySelector('dialog[open], .lk-pop')) return;
    var box = Array.prototype.slice.call(D.querySelectorAll(GUARD_SEL)).filter(function (x) { return x.getClientRects().length && x.dataset.guard !== 'off' && !x.closest('[hidden],#v-print,dialog,.lk-teacher') && x.querySelectorAll('button:not([disabled])').length >= +e.key; })[0];
    if (box) { keyHit = 1; setTimeout(function () { keyHit = 0; }, 0); guard(e, box); }
  }, true);
  function guard(e, box) {
    var now = Date.now(), st = gst.get(box), sig = box.firstElementChild; if (!st || st.sig !== sig || st.ep !== epoch) gst.set(box, st = { t: [], until: st && st.sig === sig ? st.until : 0, sig: sig, ep: epoch });   // new question (new buttons, or a right answer) starts a fresh count
    var until = Math.max(st.until, gUntil);   // gUntil: a lockout also holds the next question's new buttons
    if (now < until) { e.preventDefault(); e.stopImmediatePropagation(); toast('⏳ Think first. Try again in ' + Math.ceil((until - now) / 1000) + 's.'); return; }
    if (!st.a) { st.a = 1; fastN = now - lastA < 1200 && lastB && (lastB === box || !lastB.isConnected) ? fastN + 1 : 0; lastA = now; lastB = box; }   // first answer on a new question (the last one was replaced)
    st.t = st.t.filter(function (x) { return now - x < 6000; }); st.t.push(now);
    if (st.t.length >= 3 || fastN >= 3) {   // this answer still goes through: if it is right (wrong, wrong, right), nothing locks
      var ep = epoch; st.t = []; fastN = 0;
      setTimeout(function () {
        if (epoch !== ep) return; var n2 = Date.now(); st.until = gUntil = n2 + 4000; noPay = n2 + 20000; spamAt = n2;
        toast('🤔 Slow down. Read each choice, then pick. Fast guessing earns no points.');
        box.classList.add('lk-locked'); setTimeout(function () { box.classList.remove('lk-locked'); }, 4000);
      }, 0);
    }
  }
  function balance() { return prof ? (prof.balance != null ? prof.balance : Math.max(0, (prof.xp || 0) - (prof.spent || 0))) : 0; }

  // Hints: 3 a school day for the whole account, counted on the server. Ok false = none left.
  // hint({ key, text }): the hint count only changes when a NEW hint is shown. Asking again for the same text under the same key is free.
  var lastHint = {};
  function hint(o) {
    var key = o && o.key != null ? String(o.key) : '', text = o && o.text != null ? String(o.text) : '';
    if (key && text && lastHint[key] === text) return Promise.resolve({ ok: true, left: hints, same: true });
    return jsonp({ action: 'hint', collection: 'labs' }).then(function (r) {
      hints = r.left; if (r.allowed) { prof.hintDay = today(); saveProf(); if (key && text) lastHint[key] = text; } drawChip();
      return { ok: !!r.allowed, left: hints };
    }, function () { // backend not updated yet: count on this computer
      var k = 'mmHint.' + today(), n = +(get(k) || 0), ok = n < HINT_MAX;
      if (ok) { put(k, String(n + 1)); prof.hintDay = today(); saveProf(); if (key && text) lastHint[key] = text; }
      hints = Math.max(0, HINT_MAX - n - (ok ? 1 : 0));
      return { ok: ok, left: hints, local: true };
    });
  }
  function refreshHints() { if (!API || !consented()) return; jsonp({ action: 'hintleft', collection: 'labs' }).then(function (r) { hints = r.left; drawChip(); }, function () {}); }
  // Show me: the server takes 50 points (never more than the balance). The page reveals the answer either way.
  function showMe() {
    if (!prof) return 0;
    var n = smUsed(), c = PTS.showMe * Math.pow(2, n);   // 500, then 1000, then 2000: doubles each use, 3 a day, never without the points
    if (n >= SM_MAX) { toast('No Show me left today (' + SM_MAX + ' a day). Try again tomorrow.'); return -1; }
    if (balance() < c) { toast('Show me costs ' + c + ' points and you have ' + balance() + '. Keep earning points.'); return -1; }
    prof.sm = { d: today(), n: n + 1 }; prof.balance = balance() - c; saveProf(); drawChip();
    send('showme');
    return c;
  }
  var SM_MAX = 3;
  function smUsed() { return prof && prof.sm && prof.sm.d === today() ? prof.sm.n : 0; }

  /* ---------- cloud: the student's school account ---------- */
  // cloud: 'ok' saved · 'saving' · 'retry' (a send failed, trying again by itself) · 'auth' (signed out: one click to sign in again) · 'err' · 'off'
  function setCloud(s, msg) {
    cloud = s; var e = D.getElementById('lkCloud'); if (e) e.innerHTML = cloudText(msg);
    var c = D.getElementById('lkChipCloud'); if (c) { c.textContent = s === 'ok' ? '☁' : s === 'saving' ? '…' : s === 'retry' ? '↻' : s === 'auth' || s === 'err' ? '⚠' : ''; c.title = { ok: 'Saved', saving: 'Saving…', retry: 'Not saved yet, trying again', auth: 'Sign in again to save', err: 'Not saved yet' }[s] || ''; }
    banner(s, msg);
  }
  // the bar that appears only when saving is not working: what happened, that nothing is lost, and the fix
  function banner(s, msg) {
    var b = D.getElementById('lkBanner');
    if (s !== 'auth' && s !== 'retry' && s !== 'err') { if (b) b.hidden = true; return; }
    if (Date.now() - (+get('mmBannerOff') || 0) < 600000) { if (b) b.hidden = true; return; }   // closed with the X (or swiped away): stays shut for 10 minutes
    if (!b) {
      b = el('div', { id: 'lkBanner', role: 'status' }); b.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:2147483000;background:#fff3cd;color:#3b2f00;border:2px solid #d4a017;border-radius:12px;padding:8px 12px;font:600 14px system-ui,sans-serif;display:flex;gap:8px;align-items:center;flex-wrap:wrap;box-shadow:0 4px 14px rgba(0,0,0,.25)';
      (D.body || R).appendChild(b);
    }
    var auth = s === 'auth';
    b.innerHTML = '<span style="flex:1;min-width:200px">' + (auth ? '🔑 You were signed out of your school account. <b>Your work is safe on this computer.</b>' : s === 'err' && msg ? '⚠ Not saved to your account yet. <b>Your work is safe on this computer.</b> Please ' + esc(msg) + '.' : '↻ Not saved to your account yet. <b>Your work is safe on this computer</b>; it keeps trying by itself.') + '</span>' +
      (auth ? '<button type="button" data-b="re" style="min-height:36px;padding:4px 12px">Sign in again</button><button type="button" data-b="tab" style="min-height:36px;padding:4px 12px">Open in its own tab</button>' : '<button type="button" data-b="now" style="min-height:36px;padding:4px 12px">Try now</button>') +
      '<button type="button" data-b="x" aria-label="Close this message" title="Close" style="min-height:36px;min-width:36px;padding:0;font-size:18px;border:0;background:transparent;color:#3b2f00;cursor:pointer">✕</button>';
    b.hidden = false; b.style.transform = ''; b.style.opacity = '';
    b.onclick = function (ev) { var k = ev.target && ev.target.dataset && ev.target.dataset.b; if (k === 're') reauth(); else if (k === 'tab') window.open(location.href, '_blank'); else if (k === 'now') retryNow(); else if (k === 'x') shut(); };
    function shut() { put('mmBannerOff', String(Date.now())); b.hidden = true; }
    var x0 = null;   // swipe sideways (or up) to close
    b.ontouchstart = function (ev) { var t = ev.touches[0]; x0 = [t.clientX, t.clientY]; };
    b.ontouchend = function (ev) { if (!x0) return; var t = ev.changedTouches[0], dx = t.clientX - x0[0], dy = t.clientY - x0[1]; x0 = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) || dy < -40) shut(); };
  }
  function cloudText(msg) {
    if (cloud === 'ok') return '☁ Saved to ' + (me ? '<b>' + esc(me) + '</b>' : 'your school account') + (lastSaved ? ' at ' + new Date(lastSaved).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '') + '. Sign in with the same account on any computer to keep going.';
    if (cloud === 'saving') return '☁ Saving…';
    if (cloud === 'retry') return '↻ Not saved to your account yet. Your work is safe on this computer, and it keeps trying by itself. <button type="button" data-b="now">Try now</button>';
    if (cloud === 'auth') return '🔑 You were signed out of your school account, so nothing can save right now. Your work is safe on this computer. <button type="button" data-b="re">Sign in again</button>';
    if (cloud === 'err') return '⚠ Not saved to your account yet' + (msg ? ' (' + esc(msg) + ')' : '') + '. Your work is safe on this computer. Make sure you are signed in to your <b>@students.gdoe.net</b> Google account, then press ☁ Save now.';
    return 'Saved on this computer. Sign in to your school Google account to save it to your account.';
  }
  // every failed send ends here (once per failure). Two misses in a row while online: ask the server if anybody is signed in (ping), which tells "slow" from "signed out".
  var failN = 0, probing = false, labRetryT = 0, labFail = 0;
  function netFail(e, again) {
    failN++;
    if (e && e.key) { setCloud('err', 'refresh this page'); return; }   // 🔑 the key was refused twice (tokenkey.js already fetched a new one): not a sign-out; the queue keeps everything
    if (e && e.auth) { setCloud('auth'); return; }
    if (failN >= 3) setCloud('retry');   // 3 misses in a row, not 2: a slow Google moment should not flash the bar
    if (failN >= 2 && !probing && navigator.onLine !== false) {
      probing = true;
      jsonp({ action: 'ping' }, 12000, true).then(function () { failN = 1; }, function (x) { if (x && (x.auth || x.net)) setCloud('auth'); }).then(function () { probing = false; });
    }
  }
  function netOK() { failN = 0; labFail = 0; if (cloud === 'retry' || cloud === 'auth' || cloud === 'err') { lastSaved = Date.now(); setCloud('ok'); } }
  D.addEventListener('click', function (ev) { var b = ev.target && ev.target.closest ? ev.target.closest('#lkCloud [data-b]') : null; if (b) { if (b.dataset.b === 're') reauth(); else retryNow(); } });
  function retryNow() { failN = 0; evFail = 0; evFlush(); if (cfg && cfg.save) pushLab(); else pushProf(); }
  // one click: a small window opens on the school sign-in; this page keeps its work, waits until the server says someone is signed in, then saves everything waiting
  function reauth() {
    var w = null; try { w = window.open(API + '?action=reauth', 'mmReauth', 'width=520,height=660'); } catch (e) {}
    if (!w) { toast('Allow pop-ups for this page, then press Sign in again. Or press Open in its own tab.'); return; }
    var n = 0, iv = setInterval(function () {
      if (++n > 120) { clearInterval(iv); return; }
      jsonp({ action: 'ping' }, 8000, true).then(function (r) {
        clearInterval(iv); try { w.close(); } catch (e) {}
        me = r.me || me; failN = 0; evFail = 0; setCloud('ok'); toast('✅ Signed in again. Saving your work…');
        evFlush(); if (cfg && cfg.save) pushLab(); else pushProf(); serverMe();
      }, function () {});
    }, 3000);
  }
  function mergeProf(a, b) { // keep the most of everything, so two labs open at once never erase each other
    var o = blank(); o.t = Math.max(a.t || 0, b.t || 0); o.v = XP_V;
    var newer = (a.t || 0) >= (b.t || 0) ? a : b; o.name = newer.name || a.name || b.name; o.consent = ((a.consent || {}).v || 0) >= ((b.consent || {}).v || 0) ? a.consent : b.consent; o.period = newer.period || a.period || b.period;
    o.items = Math.max(a.items || 0, b.items || 0); o.first = [a.first, b.first].filter(Boolean).sort()[0] || ''; o.last = [a.last, b.last].filter(Boolean).sort().pop() || '';
    o.hintDay = [a.hintDay, b.hintDay].filter(Boolean).sort().pop() || ''; o.comeback = a.comeback || b.comeback || 0;
    [a, b].forEach(function (p) {
      Object.keys(p.days || {}).forEach(function (k) { o.days[k] = Math.max(o.days[k] || 0, p.days[k]); });
      Object.keys(p.badges || {}).forEach(function (k) { o.badges[k] = o.badges[k] ? Math.min(o.badges[k], p.badges[k]) : p.badges[k]; });
      Object.keys(p.tours || {}).forEach(function (k) { o.tours[k] = 1; });
      Object.keys(p.labs || {}).forEach(function (k) { var x = o.labs[k] = o.labs[k] || { xp: 0 }, y = p.labs[k] || {}; if ((y.xp || 0) > x.xp) { x.xp = y.xp; } if (y.last && (!x.last || y.last > x.last)) x.last = y.last; if ((y.items || 0) > (x.items || 0)) x.items = y.items; if ((y.steps || 0) > (x.steps || 0)) x.steps = y.steps; });
    });
    var seen = {}; o.ev = (a.ev || []).concat(b.ev || []).filter(function (e) { var k = e.t + e.k; if (seen[k]) return false; seen[k] = 1; return true; }).sort(function (x, y) { return x.t - y.t; }).slice(-150);
    o.xp = Object.keys(o.labs).reduce(function (s, k) { return s + (o.labs[k].xp || 0); }, 0);
    o.xp = Math.max(o.xp, a.xp || 0, b.xp || 0);
    return o;
  }
  function boardInfo() { return { name: prof.name, period: prof.period, xp: prof.xp, level: level(prof.xp), streak: streak(), badges: Object.keys(prof.badges).length, week: Object.keys(prof.days).filter(function (k) { return (Date.now() - new Date(k + 'T12:00')) < 7 * 864e5; }).reduce(function (s, k) { return s + prof.days[k]; }, 0) }; }
  function queueProf() { clearTimeout(ptimer); ptimer = setTimeout(pushProf, 2500); }
  var profMergedAt = 0, profT = 0;
  function pushProf() {
    if (!API || !consented()) return Promise.resolve();
    // the account's copy is read and merged first (two computers never erase each other), but that read returns every row of the student, so only every 10 minutes
    // if that read fails or times out (a big account on a busy server), save anyway: before, every "Try now" repeated the same slow read and never reached the save
    var rd = Date.now() - profMergedAt > 600000 ? jsonp({ action: 'list', collection: 'labs' }).catch(function (e) { if (e && e.auth) throw e; return null; }) : Promise.resolve(null);
    return rd.then(function (r) {
      var row = r && (r.rows || []).filter(function (x) { return x.id === 'profile'; })[0];
      if (r) profMergedAt = Date.now();
      if (row) { try { prof = mergeProf(prof, readProfRow(row.data)); put(PK, JSON.stringify(prof)); } catch (e) {} }
      // the leaderboard reads xp, level, streak, badges (a count) and week straight from this row
      var bi = boardInfo(), o = { v: XP_V, xp: prof.xp, level: bi.level, streak: bi.streak, badges: bi.badges, week: bi.week, name: prof.name, period: prof.period, t: prof.t, labs: prof.labs, days: Object.assign({}, prof.days), badgeList: prof.badges, tours: prof.tours, consent: prof.consent, items: prof.items || 0, first: prof.first || '', last: prof.last || '', hintDay: prof.hintDay || '', comeback: prof.comeback || 0 }; // tours ride along so each tour shows once per account
      var txt = JSON.stringify(o);
      if (txt.length > 3500) { var k = Object.keys(o.days).sort(); while (txt.length > 3500 && k.length) { delete o.days[k.shift()]; txt = JSON.stringify(o); } }
      return jsonp({ action: 'save', collection: 'labs', id: 'profile', data: txt });
    }).then(function () { lastSaved = Date.now(); netOK(); setCloud('ok'); drawChip(); }, function (e) { profMergedAt = 0; netFail(e); clearTimeout(profT); profT = setTimeout(pushProf, Math.min(60000, 3000 * Math.pow(2, Math.min(labFail++, 5)))); });
  }
  function readProfRow(data) { var o = migrate(JSON.parse(data)); if (o.badgeList) o.badges = o.badgeList; delete o.badgeList; if (typeof o.badges !== 'object') o.badges = {}; return o; }
  function changed() { if (!cfg) return; editedAt = Date.now(); labDirty = true; put('mmLab.' + cfg.id, JSON.stringify({ t: Date.now(), d: cfg.save ? cfg.save() : null, r: RES })); clearTimeout(timer); timer = setTimeout(pushLab, 4000); }
  var labBusy = null, labAgain = false, sentParts = [], labDirty = false;
  /* merge labs only (cfg.merge): mBase = { t, d }, the account copy this page last read or wrote (t: its version: save time plus a random tag). Kept in this browser for the next visit. */
  var mBase = null;
  function mBaseGet() { if (mBase === null) { try { mBase = JSON.parse(get('mmLabBase.' + cfg.id) || 'null') || false; } catch (e) { mBase = false; } } return mBase || null; }
  function mBaseSet(t, d) { mBase = { t: t, d: d }; put('mmLabBase.' + cfg.id, JSON.stringify(mBase)); }
  function mergeIn(t, d) { var b = mBaseGet(); cfg.merge(b ? b.d : null, d); mBaseSet(t, d); sentParts = []; }
  // before a save: read the account copy; newer than this page's base (another tab or device saved) = merge it in first. A failed read stops the save (retried later), so an older copy never overwrites a newer one.
  function preMerge() {
    if (!cfg.merge) return Promise.resolve();
    return jsonp({ action: 'list', collection: 'labs' }).then(function (r) {
      var rows = {}; (r.rows || []).forEach(function (x) { rows[x.id] = x.data; });
      if (!rows[cfg.id]) return; var meta = JSON.parse(rows[cfg.id]), b = mBaseGet(); if (b && b.t === (meta.v || meta.t)) return;
      var s = ''; for (var i = 0; i < meta.n; i++) { if (rows[cfg.id + '~' + i] == null) throw new Error('The saved copy is missing a part'); s += rows[cfg.id + '~' + i]; }
      return unpack(s).then(function (o) { if (o.d != null) mergeIn(meta.v || meta.t, o.d); });
    });
  }
  function pushLab() {
    if (!cfg || !cfg.save || !API || !consented()) return Promise.resolve();
    if (labBusy) { labAgain = true; return labBusy; }   // one save at a time; the newest copy goes right after
    clearTimeout(labRetryT); setCloud('saving');
    var t0 = Date.now(), edited = editedAt, snap = null, ver = cfg.merge ? t0 + '.' + Math.random().toString(36).slice(2, 8) : '';
    labBusy = preMerge().then(function () { var d = cfg.save(); if (cfg.merge) snap = JSON.stringify(d); return pack({ t: t0, d: d, r: RES }); }).then(function (s) {
      var parts = []; for (var i = 0; i < s.length; i += CHUNK) parts.push(s.slice(i, i + CHUNK));
      var go = Promise.resolve();
      parts.forEach(function (p, i) { if (sentParts[i] === p) return; go = go.then(function () { return jsonp({ action: 'save', collection: 'labs', id: cfg.id + '~' + i, data: p }).then(function () { sentParts[i] = p; }); }); }); // a chunk the account already has is not sent again
      return go.then(function () { return jsonp({ action: 'save', collection: 'labs', id: cfg.id, data: JSON.stringify(ver ? { n: parts.length, t: t0, v: ver } : { n: parts.length, t: t0 }) }); });
    }).then(function () { if (snap) mBaseSet(ver, JSON.parse(snap)); lastSaved = Date.now(); labDirty = editedAt > edited; netOK(); return pushProf(); }, function (e) {
      labDirty = true; sentParts = []; netFail(e);
      labRetryT = setTimeout(pushLab, e && e.auth ? 30000 : Math.min(60000, 3000 * Math.pow(2, Math.min(labFail++, 5))));   // 3 s, 6 s, 12 s ... a minute
    }).then(function () { labBusy = null; if (labAgain) { labAgain = false; return pushLab(); } });
    return labBusy;
  }
  var pulledOk, pulled = new Promise(function (r) { pulledOk = r; });   // LabKit.pulled(): resolves once the account's copy was read and applied (never after a failed read)
  // start: newest of this browser's copy and the account's copy wins
  function pullAll(force) {
    if (!API) { setCloud('off'); return Promise.resolve(); }
    var asked = Date.now();
    return jsonp({ action: 'list', collection: 'labs' }).then(function (r) {
      if (r.teacher) setTeacher(true);
      if (r.me) me = r.me;
      var rows = {}; (r.rows || []).forEach(function (x) { rows[x.id] = x.data; });
      if (rows.profile) { try { prof = mergeProf(prof, readProfRow(rows.profile)); put(PK, JSON.stringify(prof)); } catch (e) {} }
      if (rows.badges) { try { mergeBadges(JSON.parse(rows.badges)); } catch (e) {} }
      setCloud('ok'); refreshHints(); serverMe();
      if (!cfg) return false;
      var local0 = null; try { local0 = JSON.parse(get('mmLab.' + cfg.id) || 'null'); } catch (e) {}
      if (!rows[cfg.id]) { if (local0 && local0.d != null && cfg.save) setTimeout(pushLab, 1500); return; }   // the account has nothing yet: send what is here
      var meta = JSON.parse(rows[cfg.id]), local = local0;
      if (!force && ((local && local.t >= meta.t) || editedAt > asked)) { if (local && local.t > meta.t + 1000 && cfg.save) setTimeout(pushLab, 1500); return; } // never overwrite work done on this computer since; and send it, the account is behind
      var s = ''; for (var i = 0; i < meta.n; i++) { if (rows[cfg.id + '~' + i] == null) return false; s += rows[cfg.id + '~' + i]; }   // false: a save with a missing part was not applied
      return unpack(s).then(function (o) {
        if (!force && editedAt > asked) return false;
        // a merge lab with work here the account does not have yet (offline, or not sent): merge, never replace
        var b = cfg.merge && mBaseGet(); if (b && !force && local && local.d != null && o.d != null && JSON.stringify(local.d) !== JSON.stringify(b.d)) { mergeIn(meta.v || meta.t, o.d); changed(); return; }
        put('mmLab.' + cfg.id, JSON.stringify(o)); if (cfg.load && o.d != null) cfg.load(o.d); if (cfg.merge && o.d != null) mBaseSet(meta.v || meta.t, o.d); RES = o.r || null; resTry(); if (force) toast('☁ Loaded from your account'); });
    }).then(function (ok) { if (ok !== false) pulledOk(true); }).catch(function (e) { failN = Math.max(failN, 1); netFail(e); });   // a failed first read counts double: the page just opened, so "no answer" most likely means signed out
  }


  /* ---------- Resume: close the tab mid-step, come back, land on the same step, item and answers ----------
     A lab opts in with three functions in LabKit.init:
       resumeGet()  -> null (nothing running) or {step:'practice', s:<small JSON-able state: item index, answers so far, scores, the questions>}
       resumeSet(step, s) -> restores that state and opens the step; return false to refuse (data not ready)
       resumeCtx()  -> optional string (week, word set, skill...). A saved step is dropped when it no longer matches (teacher changed the week or words).
     LabKit watches resumeGet() every 1.2 s and on tab hide, keeps one record per lab, and saves it inside the lab's own save (this computer right
     away; the school account a few seconds later). So it is per account + lab, with the computer's copy as the fallback when signed out.
     It ends when the lab's resumeGet() goes back to null (step done), after 3 days, on another student's account, or on a ctx change. */
  var RES = null, resApplied = false, resTimer = 0, RES_TTL = 3 * 864e5;
  function resCtx() { try { return cfg && cfg.resumeCtx ? String(cfg.resumeCtx() == null ? '' : cfg.resumeCtx()) : ''; } catch (e) { return ''; } }
  function resGet() { try { return cfg && cfg.resumeGet ? cfg.resumeGet() : null; } catch (e) { return null; } }
  function resTick() {
    if (!cfg || !cfg.resumeGet) return;
    var g = resGet(); if (!g && !resApplied) return;   // not restored yet: do not wipe the saved step
    if (g) resApplied = true;
    var cur = null;
    try { cur = g ? { step: String(g.step), s: g.s, ctx: resCtx() } : null; } catch (e) { return; }
    var a = cur ? JSON.stringify([cur.step, cur.s, cur.ctx]) : '', b = RES ? JSON.stringify([RES.step, RES.s, RES.ctx]) : '';
    if (a === b) return;
    if (cur) { cur.t = Date.now(); cur.me = me || ''; }
    RES = cur; changed();
  }
  function resTry() {   // after the local copy or the account copy arrived: put the student back where they were
    if (!RES || !cfg || !cfg.resumeSet) return false;
    if (Date.now() - RES.t > RES_TTL || (RES.me && me && RES.me !== me)) { RES = null; resApplied = true; changed(); return false; }
    var c = resCtx(); if (!c && RES.ctx) return false;   // the lab's data is not loaded yet: try again later
    if (c !== (RES.ctx || '')) { RES = null; resApplied = true; changed(); return false; }
    if (resGet()) { resApplied = true; return false; }   // the student already started something else
    var ok = false; try { ok = cfg.resumeSet(RES.step, JSON.parse(JSON.stringify(RES.s))) !== false; } catch (e) { ok = false; }
    if (ok) resApplied = true; else { RES = null; resApplied = true; changed(); }
    return ok;
  }
  function resStart() {
    if (!cfg || !cfg.resumeGet) return;
    setTimeout(resTry, 500); setTimeout(resTry, 2500);
    setTimeout(function () { resApplied = true; }, 8000);   // gave up waiting: from now on a quiet lab means "nothing in progress"
    clearInterval(resTimer); resTimer = setInterval(function () { if (!document.hidden) resTick(); }, 1200);
    addEventListener('visibilitychange', function () { if (document.hidden) { resTick(); if (labDirty) pushLab(); } });
    addEventListener('pagehide', function () { resTick(); });
  }

  /* ---------- autofocus and back-state helpers ---------- */
  // first text, number or search box in a step or task (never a checkbox, a button or a hidden field); no scroll jump
  function focusFirst(c) {
    if (!c || !c.querySelectorAll) return null;
    var ok = /^(text|number|search|tel|email|url)$/i, list = Array.prototype.slice.call(c.querySelectorAll('input, textarea')).filter(function (x) {
      return !x.disabled && !x.readOnly && (x.tagName === 'TEXTAREA' || !x.type || ok.test(x.type)) && x.getClientRects().length;
    });
    if (!list.length) return null;
    try { list[0].focus({ preventScroll: true }); } catch (e) { list[0].focus(); }
    return list[0];
  }
  // Keyboard for labs without their own: 1-9 picks that answer in the visible .opts group; Enter (with nothing focused) presses the main button on screen.
  // Tap-a-word tasks: arrow keys move between the word buttons (.tok, .wtap); Enter or Space taps (native). With nothing focused, an arrow lands on the first word.
  var toksOn = false;
  function toks() {
    if (toksOn) return; toksOn = true;
    D.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || !/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
      var t = e.target, tag = t && t.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || D.querySelector('dialog[open]')) return;
      var all = Array.prototype.slice.call(D.querySelectorAll('button.tok, button.wtap')).filter(function (b) { return !b.disabled && b.getClientRects().length; });
      if (!all.length) return;
      var i = all.indexOf(t), fwd = e.key === 'ArrowRight' || e.key === 'ArrowDown';
      if (i < 0 && t !== D.body) return;
      e.preventDefault(); var n = all[i < 0 ? 0 : Math.max(0, Math.min(all.length - 1, i + (fwd ? 1 : -1)))]; n.focus();
    });
  }
  var keysOn = false;
  function keys() {
    if (keysOn) return; keysOn = true; toks();
    var vis = function (b) { return !b.disabled && b.getClientRects().length && !b.closest('[hidden]'); };
    D.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      var t = e.target, tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      if (D.querySelector('dialog[open], .lk-pop')) return;
      var n = /^[1-9]$/.test(e.key) ? +e.key : 0;
      if (n) {
        var g = Array.prototype.slice.call(D.querySelectorAll('.opts')).filter(function (x) { return x.getClientRects().length && !x.closest('[hidden]'); })[0];
        var bs = g ? Array.prototype.slice.call(g.querySelectorAll('button')).filter(vis) : [];
        if (bs[n - 1]) { e.preventDefault(); bs[n - 1].click(); }
      } else if (e.key === 'Enter' && tag !== 'BUTTON' && tag !== 'A' && tag !== 'SUMMARY') {
        var p = Array.prototype.slice.call(D.querySelectorAll('main button.primary, #app button.primary, .view.on button.primary, button.primary')).filter(function (b) { return vis(b) && !b.closest('.lk-pop, header, nav'); })[0];
        if (p) { e.preventDefault(); p.click(); }
      }
    });
  }
  // a short path to an element that survives a re-render of the same page (ids where there are some)
  function pathOf(e) {
    var parts = [];
    for (; e && e.nodeType === 1 && e !== D.body && e !== R; e = e.parentElement) {
      if (e.id) { parts.unshift('#' + e.id); break; }
      var i = 1, s = e; while ((s = s.previousElementSibling)) if (s.tagName === e.tagName) i++;
      parts.unshift(e.tagName.toLowerCase() + ':nth-of-type(' + i + ')');
    }
    return parts.join('>');
  }
  function at(p) { try { return D.querySelector(p.charAt(0) === '#' ? p : 'body>' + p); } catch (e) { return null; } }
  // snapshot: window scroll, scroll boxes, every details (open or shut), every select's choice, every pressed tool button
  function saveView(root) {
    var v = { x: window.scrollX, y: window.scrollY, scroll: [], det: [], sel: [], on: [] }, base = root || D.body;
    base.querySelectorAll('*').forEach(function (e) {
      if (e.scrollTop > 0 || e.scrollLeft > 0) v.scroll.push([pathOf(e), e.scrollTop, e.scrollLeft]);
      if (e.tagName === 'DETAILS') v.det.push([pathOf(e), e.open]);
      if (e.tagName === 'SELECT') v.sel.push([pathOf(e), e.value]);
      if (e.tagName === 'BUTTON' && (e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-selected') === 'true')) v.on.push(pathOf(e));
    });
    return v;
  }
  // puts a snapshot back. Tool buttons that were pressed are pressed again (only buttons that are not pressed now).
  function restoreView(v, root) {
    if (!v) return; var base = root || D.body;
    (v.det || []).forEach(function (a) { var e = at(a[0]); if (e && e.tagName === 'DETAILS') e.open = !!a[1]; });
    (v.sel || []).forEach(function (a) { var e = at(a[0]); if (e && e.tagName === 'SELECT') e.value = a[1]; });
    (v.scroll || []).forEach(function (a) { var e = at(a[0]); if (e) { e.scrollTop = a[1]; e.scrollLeft = a[2]; } });
    (v.on || []).forEach(function (p) { var e = at(p); if (e && e.getAttribute('aria-pressed') !== 'true' && e.getAttribute('aria-selected') !== 'true' && base.contains(e)) e.click(); });
    window.scrollTo(v.x || 0, v.y || 0);
  }

  /* ---------- teacher / student view ---------- */
  function view() { return R.dataset.view || 'student'; }
  function setView(v) {
    R.dataset.view = v === 'teacher' && teacher ? 'teacher' : 'student';
    if (teacher) put('mmView', R.dataset.view);
    var b = D.getElementById('lkView'); if (b) { b.textContent = view() === 'teacher' ? '🧑‍🏫' : '🧑‍🎓'; b.title = (view() === 'teacher' ? 'Teacher view' : 'Student view (what students see)') + '. Click to switch.'; b.setAttribute('aria-pressed', String(view() === 'teacher')); }
    if (cfg && cfg.onView) try { cfg.onView(view()); } catch (e) {}
  }
  function setTeacher(on) { if (teacher === !!on) return; teacher = !!on; R.classList.toggle('lk-is-teacher', teacher); var b = D.getElementById('lkView'); if (b) b.hidden = !teacher; setView(get('mmView') || 'teacher'); }

  /* ---------- UI ---------- */
  var CSS = '' +
    '[data-view="student"] .lk-teacher{display:none!important}[data-view="teacher"] .lk-student{display:none!important}' +
    '.lk-top{position:fixed;top:6px;z-index:50;height:40px;min-height:0;padding:0 10px;border-radius:999px;background:var(--field,#24286b);border:1px solid var(--line);color:var(--ink);font:700 14px Lexend,Arial,sans-serif;box-shadow:none;cursor:pointer;display:flex;align-items:center;gap:6px}' +
    '.lk-top.ic{width:40px;padding:0;justify-content:center;font-size:18px}' +
    '#lkGear{right:12px}#lkView{right:58px}#lkBar{position:fixed;top:6px;left:50%;translate:-50% 0;z-index:50;display:flex;gap:6px;align-items:center}#lkBar .lk-top{position:static;translate:none}#lkChip{left:auto}' +
    /* sound, look and light/dark live in the Settings header, left of ✕ */
    'body>#mmMode,body>#mmLookBtn{display:none}.lkhx{display:flex;align-items:center;gap:8px;margin-left:auto}.lkhx>*{position:static!important;translate:none}.lkhx #mmMode{position:relative!important;top:auto!important;right:auto!important;left:auto!important;flex:none;margin:0!important}.lkhx #mmLookBtn,.lkhx #lkSound{top:auto;right:auto;margin:0;flex:none}' +
    '#lkSound[aria-checked="false"]{opacity:.7}' +
    '.lk-top,.lkd button{touch-action:manipulation}' +
    '.lksubb{display:flex;width:100%;align-items:center;justify-content:space-between;min-height:52px;text-align:left;font-weight:700}.lksubb::after{content:"›";font-size:22px;color:var(--muted)}' +
    '.lkback{margin:0 0 10px}' +
    '#lkChip .lv{background:var(--accent);color:#fff;border-radius:999px;padding:2px 8px;font-size:12px}' +
    '.lkmini{display:inline-block;width:44px;height:6px;border-radius:999px;background:rgb(255 255 255/.18);overflow:hidden;vertical-align:middle}.lkmini i{display:block;height:100%;background:var(--gold);border-radius:999px;transition:width .6s ease-out}' +
    '@media (max-width:560px){#lkChip .xpn,#lkChip .lkmini{display:none}}' +
    'dialog.lkd{width:min(620px,94vw);max-height:88vh;padding:0;border:1px solid var(--line);border-radius:22px;background:var(--card);color:var(--ink);box-shadow:0 20px 60px rgb(0 0 0/.45)}' +
    'dialog.lkd::backdrop{background:rgb(0 0 0/.5)}' +
    '.lkh{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 18px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--card);z-index:1}' +
    '.lkh b{font:700 19px Comfortaa,Lexend,sans-serif}.lkx{width:40px;height:40px;flex:none;min-height:0;padding:0;border-radius:50%}' +
    '.lkb{padding:14px 18px 20px;overflow:auto}.lkb h3{margin:16px 0 8px;font:700 13px Lexend,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:var(--muted)}.lkb h3:first-child{margin-top:2px}' +
    '.lkrow{display:flex;flex-wrap:wrap;gap:8px}.lkrow button{flex:1 1 150px}' +
    '.lknote{font-size:14px;color:var(--muted);margin:8px 0 0;line-height:1.45}' +
    '.lkstd{margin-top:14px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--field)}.lkstd h3{margin:0 0 4px;font-size:1rem}.lkstd ul{margin:4px 0 0;padding-left:18px;font-size:14px;line-height:1.5}.lkpsst{display:inline-block;padding:0 8px;border-radius:999px;background:var(--gold,#FFD36B);color:#241a00;font-size:12px;font-weight:700}.lkmuted{color:var(--muted)}' +
    '.lkbar{height:14px;border-radius:999px;background:var(--field,#24286b);overflow:hidden;border:1px solid var(--line)}.lkbar i{display:block;height:100%;background:linear-gradient(90deg,var(--accent),var(--gold));border-radius:999px;transition:width .6s ease-out}' +
    '.lkstats{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:10px 0}.lkstats div{flex:0 1 calc(33.33% - 6px);min-width:120px;background:var(--field,#24286b);border:1px solid var(--line);border-radius:14px;padding:10px;text-align:center}.lkstats b{display:block;font-size:24px}.lkstats span{font-size:13px;color:var(--muted)}' +
    '.lkbadges{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}.lkbadge{text-align:center;padding:10px 6px;border-radius:14px;border:1px solid var(--line);background:var(--field,#24286b);font-size:12px;line-height:1.25}.lkbadge i{display:block;font-style:normal;font-size:28px;margin-bottom:4px}.lkbadge.off{opacity:.38;filter:grayscale(1)}.lkpts{color:var(--gold);font-weight:700}' +
    '.lklabs div{display:flex;justify-content:space-between;padding:6px 2px;border-bottom:1px solid var(--line)}' +
    '#lkToast{position:fixed;left:50%;bottom:22px;translate:-50% 0;z-index:9999;background:var(--accent);color:#fff;font:700 16px Lexend,sans-serif;padding:12px 22px;border-radius:999px;box-shadow:0 10px 30px rgb(0 0 0/.35);opacity:0;pointer-events:none;transition:opacity .2s}#lkToast.on{opacity:1}@media(max-width:520px){#lkToast{font-size:14px;padding:8px 14px;bottom:12px;width:max-content;max-width:calc(100vw - 24px);border-radius:16px;text-align:center}}' +
    '.lkpop{position:fixed;right:150px;top:48px;z-index:9999;font:800 18px Lexend,sans-serif;color:var(--gold);text-shadow:0 2px 8px rgb(0 0 0/.5);pointer-events:none;animation:lkup 1.4s ease-out forwards}' +
    '@keyframes lkup{from{opacity:1;translate:0 0}to{opacity:0;translate:0 -40px}}' +
    '.lkconf{position:fixed;top:-30px;z-index:9998;font-size:26px;pointer-events:none;animation:lkfall 2.2s ease-in forwards}@keyframes lkfall{to{translate:0 110vh;rotate:540deg;opacity:.6}}' +
    '@media (prefers-reduced-motion:reduce){.lkpop,.lkconf{animation:none;display:none}.lkbar i,.lkmini i{transition:none}}' +
    '.lk-ttl{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}.lk-ttl>h1{margin:0}.lk-stk{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0}' +
    '.lk-slot{width:46px;height:46px;min-height:46px;padding:0;border-radius:14px;border:1.5px dashed var(--line);background:var(--field,#24286b);display:inline-grid;place-items:center;cursor:pointer;box-shadow:none;touch-action:manipulation;overflow:hidden;container-type:size}' +
    '.lk-slot.has{border-style:solid;border-color:transparent;background:transparent}.lk-slot .lk-empty{color:var(--muted);font:700 18px Lexend,sans-serif}' +
    '.lk-slot:nth-child(odd)>*{transform:rotate(-5deg)}.lk-slot:nth-child(even)>*{transform:rotate(4deg)}.lk-slot:hover>*{transform:scale(1.12)}' +
    '.lk-pet.hop{animation:lkhop .5s ease}@keyframes lkhop{30%{translate:0 -12px;rotate:-8deg}60%{translate:0 0;rotate:6deg}}' +
    '.lkrain{animation-duration:3.4s}' +
    'html.lk-has-bg body{background-image:linear-gradient(rgb(10 12 40/.5),rgb(10 12 40/.62)),var(--lk-bg)!important;background-size:cover!important;background-position:center!important;background-attachment:fixed!important}' +
    'html:fullscreen #lkBar,body.big #lkBar,body.bigscreen #lkBar,body.lk-class #lkBar{display:none!important}/* class screens: the Level and Shop pills would cover the content */' +
    '.lk-top[hidden]{display:none!important}html.lk-fit,html.lk-fit body{overflow:hidden!important}' +
    /* the steps page of every lab, tightened so the page + More practice fit one window (fitPage then shrinks only what is still left) */
    'html.lk-steps main{padding-top:48px!important;padding-bottom:6px!important}html.lk-steps .top{margin-bottom:0!important}html.lk-steps .top h1{font-size:1.6rem!important}' +
    'html.lk-steps .card.today,html.lk-steps #today.card,html.lk-steps section.card#today{padding:10px 16px!important;margin:4px 0!important}html.lk-steps .steps{gap:6px!important;margin-top:8px!important}' +
    'html.lk-steps .step{padding:6px 12px!important;gap:4px 12px!important}html.lk-steps .step .num{width:36px!important;height:36px!important}html.lk-steps .step button{min-height:44px!important;padding-top:4px!important;padding-bottom:4px!important}' +
    'html.lk-steps .bar{margin:4px 0 2px!important}html.lk-steps details.more{margin:6px 0 4px!important}html.lk-steps details.more>summary{min-height:44px!important;padding:4px 16px!important}' +
    'html.lk-steps .more-body{padding:8px 10px!important;margin-top:6px!important}html.lk-steps .moregrid{gap:6px!important}html.lk-steps .moregrid button{min-height:46px!important;padding-top:4px!important;padding-bottom:4px!important}' +
    'html.lk-steps .done-card,html.lk-steps .doneToday{margin-top:6px!important}' +
    /* a step that is not open yet: quiet, but every word still readable (no fading) */
    '.step.is-locked{background:transparent;border-style:dashed}.step.is-locked b,.step.is-locked .num,.step.is-locked .xp{color:var(--muted)}.step.is-locked button:disabled{opacity:1;background:transparent;border-color:transparent;color:var(--muted);box-shadow:none}' +
    /* the window has room to spare: bigger steps (fitRun adds lk-roomy only when the page still fits) */
    'html.lk-roomy .steps,html.lk-roomy ol.path{gap:12px!important;margin-top:12px!important}html.lk-roomy .step{padding:16px 22px!important;gap:4px 20px!important;grid-template-columns:56px minmax(0,1fr) auto}html.lk-roomy .step .num{width:54px!important;height:54px!important;font-size:1.5rem}' +
    'html.lk-roomy .step b{font-size:1.35rem!important}html.lk-roomy .step .muted{font-size:1.1rem!important}html.lk-roomy .step .xp{font-size:1rem!important}html.lk-roomy .step button{min-height:54px!important;min-width:140px;font-size:1.15rem}' +
    '.lk-gp button[aria-pressed="true"]{background:var(--accent,#7C6CF6);border-color:var(--accent,#7C6CF6);color:#fff}' +
    '.lk-lv{display:inline-flex;gap:6px}.lk-lv button{min-width:76px;min-height:44px;padding:2px 12px;border-radius:12px;font:700 14px/1.15 Lexend,Arial,sans-serif;display:inline-flex;flex-direction:column;align-items:center;justify-content:center}.lk-lv button[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:#fff}.lk-lv small{font-weight:500;font-size:12px}' +
    'details.more.lk-over{position:relative;overflow:visible!important;z-index:30}details.more.lk-over>.more-body{position:absolute;left:0;right:0;top:calc(100% + 6px);margin:0!important;overflow:auto;box-shadow:0 14px 40px rgb(0 0 0/.5)}details.more.lk-over.lk-up>.more-body{top:auto;bottom:calc(100% + 6px)}' +
    /* "← Tools" sits on the title's line, and on wide windows that line goes up beside the Level and Shop buttons: no empty strip above the title */
    '.lk-ttl>a.back{position:static!important;margin:0!important;min-height:44px}@media(max-width:700px){html.lk-tt body{padding-top:0!important}html.lk-tt body main{padding-top:60px!important}html.lk-tt .top{padding-top:0!important}}@media(min-width:701px){html.lk-tt body main{padding-top:48px!important}}' +
    '@media(min-width:1000px){html.lk-tt body main{padding-top:4px!important}html.lk-tt .lk-ttl{min-height:48px;max-width:calc(50vw - 160px)}html.lk-tt .lk-ttl h1{font-size:1.6rem!important}html.lk-tt .top>.lk-ttl+p{flex:1 0 100%}}' +
    '.lk-locked{opacity:.55;filter:grayscale(.5);transition:opacity .2s}.lk-locked button{cursor:not-allowed}' +
    'dialog>.lk-dx,.lk-popx{position:absolute;top:8px;right:8px;z-index:3;width:38px;height:38px;min-height:0;padding:0;border-radius:50%;display:grid;place-items:center;font:700 17px Lexend,Arial,sans-serif;line-height:1;cursor:pointer;background:var(--field,#24286b);color:var(--ink,#fff);border:1px solid var(--line,#3b3f8f);box-shadow:none}' +
    '.lk-pet{left:12px;width:44px;height:44px;padding:0;justify-content:center;container-type:size;overflow:hidden}' +
    '.lk-link{background:none;border:0;color:var(--accent-ink,var(--accent,#7C6CF6));font:700 inherit;text-decoration:underline;cursor:pointer;padding:6px 2px;min-height:44px}' +
    '#lkGearDlg{width:min(1180px,96vw)!important;max-width:96vw;height:min(88vh,860px);max-height:96vh;overflow:auto}#lkGearDlg .lkb{padding:20px 28px 28px}#lkGearDlg #lkLabSet>*{margin-top:14px;margin-bottom:14px}#lkGearDlg .lkrow{gap:12px 18px;margin:10px 0}#lkGearDlg h3{margin:22px 0 10px}#lkGearDlg #lkLabSet{display:flex;flex-direction:column;gap:12px}#lkGearDlg .lk-student,#lkGearDlg .lk-teacher{margin-top:14px}' +
    '#lkShopDlg{width:min(880px,96vw);max-width:96vw}#lkShopBody{display:flex;flex-direction:column}.shpane{padding:2px 2px 8px}' +
    '.shbal{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:0 0 4px}.shbal>div:first-child{background:var(--field,#24286b);border:1px solid var(--line);border-radius:16px;padding:6px 16px;text-align:center}' +
    '.shbal b{display:block;font:800 26px Lexend,sans-serif;color:var(--gold,#FFD36B)}.shbal>div>span{font-size:12px;color:var(--muted)}.shnext{flex:1 1 220px;font-size:14px}.shnext .lkbar{margin-top:6px}' +
    '.shtabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 10px}.shtab{min-height:44px;padding:6px 14px;border-radius:999px;border:1px solid var(--line);background:var(--field,#24286b);color:var(--ink);font:700 14px Lexend,sans-serif;cursor:pointer}' +
    '.shtab[aria-pressed="true"]{background:var(--accent,#7C6CF6);border-color:var(--accent,#7C6CF6);color:#fff}' +
    '.shrows{display:flex;flex-direction:column;gap:8px}.shr{display:flex;align-items:center;gap:12px;border:1px solid var(--line);border-radius:16px;padding:10px 12px;background:var(--field,#24286b)}' +
    '.shi{font-size:30px;width:44px;text-align:center;flex:none}.shm{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;font-size:14px}.shm b{font-size:15px}.sha{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:6px}' +
    '.shd{color:var(--muted);font-size:13px;line-height:1.35}.shok{color:#7de0a8;font-weight:700;white-space:nowrap}.shbar{margin-top:4px;max-width:260px}.shh{margin:12px 0 6px;font:700 16px Lexend,sans-serif}' +
    '.shgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px}' +
    '.sht{border:1px solid var(--line);border-top:4px solid var(--rc,#9fb0d8);border-radius:14px;padding:8px;background:var(--field,#24286b);display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center}.sht.own{box-shadow:inset 0 0 0 2px rgb(125 224 168/.35)}' +
    '.shart{width:64px;height:64px;container-type:size;display:grid;place-items:center}.shn{font:700 13px Lexend,sans-serif;line-height:1.2}.shrar{font-size:12px;color:var(--rc,var(--muted));font-weight:700}' +
    '.shbuy,.shyes,.shno{min-height:40px;padding:6px 12px;border-radius:12px;border:0;font:700 14px Lexend,sans-serif;cursor:pointer;background:var(--accent,#7C6CF6);color:#fff;white-space:nowrap}' +
    '.sht .shbuy,.sht .shconf{width:100%}.shbuy:disabled{opacity:.6;cursor:not-allowed;background:var(--line,#3b3f8f)}' +
    '.shneed{display:block;font:800 11px/1 Lexend,sans-serif;color:var(--gold,#FFD36B);white-space:nowrap;text-align:center;margin-bottom:3px}' +
    '.sht{position:relative}.sht .shneed{position:absolute;left:0;right:0;top:0;margin:0;padding:5px 4px;border-radius:10px 10px 0 0;background:rgb(255 211 107/.16)}.sht:has(.shneed){padding-top:26px}' +
    '.shno{background:transparent;color:inherit;border:2px solid var(--line)}.shyes{background:#2fbf71}' +
    '.shput{background:transparent;border:2px solid var(--accent,#7C6CF6);color:inherit}.shconf{display:flex;gap:6px}.shconf .shyes{flex:1}.shup{display:inline-flex;align-items:center}' +
    '.shchips{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px}.shchip{min-height:36px;padding:4px 12px;border-radius:999px;border:1px solid var(--line);background:transparent;color:inherit;font:700 13px Lexend,sans-serif;cursor:pointer}.shchip[aria-pressed="true"]{background:var(--ink,#fff);color:var(--bg,#14163f)}' +
    '.shspots{position:sticky;top:-2px;z-index:2;background:var(--card,#1c1f55);padding:6px 0 8px;margin-bottom:4px;border-bottom:1px solid var(--line)}' +
    '.shpick{display:grid;gap:4px}.shrar2{margin:8px 0 2px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;opacity:.8}.shpr{display:grid;grid-template-columns:repeat(var(--cols,7),minmax(0,1fr));gap:8px}.shpr.l{display:flex;justify-content:center;flex-wrap:wrap}.shpr.l .sht{width:calc((100% - 24px)/4);min-width:120px}' +
    '@media (max-width:640px){.shpr{grid-template-columns:repeat(3,minmax(0,1fr))}.shpr.l .sht{width:calc(50% - 4px)}}' +
    '.shriddle{display:block;margin-top:6px;padding:10px 12px;border-radius:12px;background:var(--field,rgba(255,255,255,.08));border:1.5px solid var(--gold,#FFD36B);font-size:14px;line-height:1.45}.shriddle b{display:block;margin-bottom:2px}' +
    '.shslots{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px}.shslot{width:52px;height:52px;min-height:52px;padding:2px;border-radius:14px;border:2px dashed var(--line);background:var(--field,#24286b);color:var(--muted);display:inline-grid;place-items:center;cursor:pointer;font:700 15px Lexend,sans-serif;container-type:size;overflow:hidden}' +
    '.shslot.on{border:2px solid var(--gold,#FFD36B);color:var(--ink)}.shclr{min-height:40px}' +
    '.shsws{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}.shsw{width:34px;height:34px;min-height:34px;border-radius:50%;border:2px solid transparent;padding:0;cursor:pointer}.shsw.on{border-color:#fff;box-shadow:0 0 0 2px var(--gold,#FFD36B)}' +
    '.shpet{width:50px;height:50px;min-height:50px;padding:3px;border-radius:12px;border:2px solid transparent;background:var(--card);cursor:pointer;container-type:size;color:inherit;font:700 12px Lexend,sans-serif}.shpet.on{border-color:var(--gold,#FFD36B)}' +
    '.shpetcard{display:flex;gap:14px;align-items:center;border:1px solid var(--line);border-radius:16px;padding:12px;background:var(--field,#24286b)}.shpetbig{width:96px;height:96px;object-fit:contain;flex:none;display:grid;place-items:center;filter:drop-shadow(0 4px 6px rgb(0 0 0/.35))}.shegg{animation:mmewob 3s ease-in-out infinite;transform-origin:50% 95%}' +
    '#shPetName{min-height:40px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:inherit;padding:6px 10px;font:600 14px Lexend,sans-serif;max-width:180px}.shroam{display:flex;gap:6px;align-items:center;margin-top:6px}.shroam input{width:20px;height:20px}' +
    '.shbgimg{width:120px;height:68px;object-fit:cover;border-radius:10px;flex:none}' +
    '@media (max-width:560px){.shl{display:none}.shr{flex-wrap:wrap}.sha{flex-direction:row;width:100%;justify-content:flex-end}}' +
    '@media (prefers-reduced-motion:reduce){.lk-slot>*{transform:none!important}.lk-pet.hop{animation:none}}' +
    /* phones under 400 wide: the Settings title gets its own line next to ✕, the sound/look/light buttons go on a second row */
    '@media (max-width:400px){.lkh{flex-wrap:wrap;padding:10px 12px;gap:6px 8px}.lkh b{flex:1 1 0;min-width:0;font-size:17px}.lkh .lkhx{order:2;flex:1 1 100%;margin-left:0;justify-content:flex-end}}' +
    /* touch screens: 44px targets for the top chips, pop-up close buttons and shop buttons (mouse computers keep 40px) */
    '@media (pointer:coarse){.lk-top{height:44px;min-width:44px}.lk-top.ic{width:44px}#lkView{right:62px}.lkx,dialog>.lk-dx,.lk-popx{width:44px;height:44px}.shbuy,.shyes,.shno,.shclr,.shchip,#shPetName{min-height:44px}.shsw{width:44px;height:44px;min-height:44px}}' +
    /* old Chrome (before 104 has no translate property, before 88 no aspect-ratio): same look by older means */
    '@supports not (translate:0){#lkBar,#lkToast{transform:translateX(-50%)}}' +
    '@supports not (aspect-ratio:1){.spinwrap::before{content:"";display:block;padding-top:100%}}' +
    '@media (max-width:640px){#lkToast{bottom:auto;top:max(10px,env(safe-area-inset-top));max-width:calc(100vw - 24px);font-size:15px}}' +   /* a phone: the toast sits at the top, never over the answer choices (F27) */
    '@media print{.lk-top,#lkToast{display:none!important}}';

  function topButtons() {
    D.head.appendChild(el('style', { id: 'lkCSS' }, CSS));
    // One spacing system for every lab (Vocab Lab is the blueprint): steps, cards, tabs and headings measure the same on every page so they cannot drift.
    if (!D.querySelector('svg.pitch')) D.head.appendChild(el('style', { id: 'lkSpace' },
      'html body main .card{padding:18px 20px;margin:10px 0}' +
      /* Chrome 87 and older drop any rule with :is(), so each :is() rule has a plain copy first (same values, lower or equal specificity: no change in new browsers) */
      'html body main .steps,html body main ol.path{list-style:none;padding:0;margin:14px 0 0;display:grid;gap:10px}' +
      'html body main .steps>.step,html body main ol.path>.step{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:12px;align-items:center;border-radius:18px;padding:12px 14px}' +
      'html body main :is(.steps,ol.path){list-style:none;padding:0;margin:14px 0 0;display:grid;gap:10px}' +
      'html body main :is(.steps,ol.path)>.step{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:12px;align-items:center;border-radius:18px;padding:12px 14px}' +
      'html body main .step .num{width:44px;height:44px;font:700 1.15rem Lexend,sans-serif}' +
      'html body main .step .stxt{gap:2px}html body main .step .stxt b{font-size:1.12rem}html body main .step .xp{font-size:.88rem}' +
      'html body main .step>button{min-width:118px}' +
      'html body main .tabs{gap:6px;padding:4px 2px 10px;margin-bottom:6px}' +
      'html body main h1{font-size:1.9rem}html body main h2{font-size:1.3rem;margin:0 0 10px}' +
      '@media (max-width:560px){html body main .steps>.step,html body main ol.path>.step{grid-template-columns:44px minmax(0,1fr)}html body main :is(.steps,ol.path)>.step{grid-template-columns:44px minmax(0,1fr)}html body main .step>button{grid-column:1/-1;width:100%}}'));
    var chip = el('button', { id: 'lkChip', class: 'lk-top', type: 'button', title: 'My progress: level, XP, streak, badges', 'aria-label': 'My progress' });
    chip.onclick = openProgress;
    var gear = el('button', { id: 'lkGear', class: 'lk-top ic', type: 'button', title: 'Settings: save, load, print, copy and more', 'aria-label': 'Settings' }, '⚙️');
    gear.onclick = openGear;
    var shopB = el('button', { id: 'lkShop', class: 'lk-top', type: 'button', title: 'Shop: spend your points on unlocks, stickers and extras', 'aria-label': 'Shop' }, '🛍️<span class="shl"> Shop</span>');
    shopB.onclick = function () { openShop(); };
    var pet = el('button', { id: 'lkPet', class: 'lk-top ic lk-pet', type: 'button', 'aria-label': 'Lab pet: open the shop', hidden: '' });
    pet.onclick = function () { openShop('rewards'); };
    D.body.appendChild(pet);
    var vw = el('button', { id: 'lkView', class: 'lk-top ic', type: 'button', 'aria-label': 'Teacher or student view' });
    vw.hidden = !teacher; vw.onclick = function () { setView(view() === 'teacher' ? 'student' : 'teacher'); };
    var snd = el('button', { id: 'lkSound', class: 'lk-top ic', type: 'button', role: 'switch' });
    snd.onclick = function () { put('mmSound', sound() ? 'off' : 'on'); drawSound(); try { if (!sound() && window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} window.dispatchEvent(new Event('lk-sound')); };
    var bar = el('div', { id: 'lkBar' }); bar.appendChild(chip); bar.appendChild(shopB); D.body.appendChild(bar); D.body.appendChild(vw); D.body.appendChild(gear); hdrBox = el('span', { class: 'lkhx' }); hdrBox.appendChild(snd); drawSound();
    D.body.appendChild(el('div', { id: 'lkToast', role: 'status', 'aria-live': 'polite' }));
    drawChip();
  }
  var hdrBox = null;
  // put 🔊 🎨 ☀/☾ in a dialog header, just left of its ✕ (theme.js adds 🎨 and ☀/☾ to the body)
  function hdrTools(d) {
    if (!hdrBox) return;
    ['mmLookBtn', 'mmMode'].forEach(function (id) { var x = D.getElementById(id); if (x) hdrBox.appendChild(x); });
    var h = d.querySelector('.lkh'); h.insertBefore(hdrBox, h.querySelector('.lkx')); drawSound();
  }
  function sound() { return get('mmSound') !== 'off'; }
  function drawSound() { var b = D.getElementById('lkSound'); if (!b) return; var on = sound(); b.textContent = on ? '🔊' : '🔇'; b.setAttribute('aria-checked', String(on)); b.setAttribute('aria-label', 'Sound effects'); b.title = on ? 'Sound is on. Click to mute.' : 'Sound is off. Click to turn it on.'; }
  function drawChip() {
    var c = D.getElementById('lkChip'); if (!c || !prof) return;
    var L = level(prof.xp), s = streak(), lo = levelXP(L), hi = levelXP(L + 1), pct = Math.max(0, Math.min(100, Math.round(100 * (prof.xp - lo) / (hi - lo))));
    c.innerHTML = '<span class="lv">Lv ' + L + '</span><span class="xpn">⭐ ' + prof.xp.toLocaleString() + '</span><span class="lkmini" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' + (s ? '<span>🔥 ' + s + '</span>' : '') + '<span id="lkChipCloud" aria-hidden="true">' + (cloud === 'ok' ? '☁' : cloud === 'err' ? '⚠' : '') + '</span>';
  }
  function dialog(id, titleText) {
    var d = D.getElementById(id);
    if (!d) {
      d = el('dialog', { id: id, class: 'lkd', 'aria-label': titleText }, '<div class="lkh"><b></b><button type="button" class="lkx" aria-label="Close">✕</button></div><div class="lkb"></div>');
      D.body.appendChild(d);
      d.querySelector('.lkx').onclick = function () { d.close(); };
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    }
    d.querySelector('.lkh b').textContent = titleText;
    return d;
  }
  var STD = {   // read-only, shown in Settings. Source of truth: standards-rubrics.js (LABS + STANDARDS); [code, PSST number or 0, "I can" text]. Keep in step when that file changes.
    'vocab': [["L.6.4", 5, "figure out the meaning of unknown words and phrases"], ["L.6.4.a", 5, "use context clues to figure out a word"], ["L.6.6", 0, "learn and use grade-level academic and subject words"]],
    'fluency': [["RF.5.4", 0, "read grade-level text accurately and smoothly so I understand it"], ["RL.6.10", 0, "read and understand stories at my grade level (grades 6-8 band)"], ["RI.6.10", 0, "read and understand articles at my grade level (grades 6-8 band)"], ["W.6.10", 0, "write regularly, in short sessions and over time"]],
    'math': [["3.OA.C.7", 0, "multiply and divide basic facts quickly and accurately"], ["7.NS.A.1", 0, "add and subtract positive and negative numbers"], ["7.NS.A.2", 0, "multiply and divide positive and negative numbers"]],
    'morph': [["L.6.4.b", 5, "use Greek and Latin prefixes, suffixes and roots to figure out a word"]],
    'proof': [["L.6.1", 1, "use grammar correctly (pronouns, shifts, vague pronouns, standard English)"], ["L.6.2.b", 2, "spell grade-level words correctly"], ["W.6.5", 4, "plan, revise and edit my writing"]],
    'grammar': [["L.6.1", 1, "use grammar correctly (pronouns, shifts, vague pronouns, standard English)"], ["L.6.2", 2, "use capitalization, punctuation and spelling correctly"], ["L.6.3", 6, "vary my sentences and keep a consistent style and tone"]],
    'writing': [["W.6.1", 10, "write an argument with a claim, reasons and evidence"], ["W.6.2", 7, "write an informative text that explains a topic with facts and details"], ["W.6.3", 3, "write a story with a clear sequence, details and a conclusion"], ["W.6.5", 4, "plan, revise and edit my writing"], ["W.6.9", 0, "use evidence from a text to support my writing"]],
    'annotation': [["RL.6.1", 0, "cite text evidence to support what a story says and what I infer"], ["RL.6.2", 0, "find the theme or central idea of a story and summarize it"], ["RI.6.1", 0, "cite text evidence to support what an article says and what I infer"], ["RI.6.2", 0, "find the central idea of an article and summarize it without my opinions"], ["RI.6.4", 0, "work out the meaning of words and phrases in an article, including technical words"]],
    'spell': [["L.6.2.b", 2, "spell grade-level words correctly"]],
    'fractions': [["4.NF.A.1", 0, "explain why fractions are equal and write equal fractions"], ["4.NF.A.2", 0, "compare fractions and justify the comparison"], ["5.NF.A.1", 0, "add and subtract fractions and mixed numbers with unlike denominators"], ["5.NF.B.4", 0, "multiply a fraction or whole number by a fraction"], ["6.NS.A.1", 0, "divide fractions by fractions and solve word problems with them"]],
    'money': [["2.MD.C.8", 0, "count coins and bills and solve money problems"], ["6.NS.B.3", 0, "add, subtract, multiply and divide multi-digit decimals fluently"], ["6.RP.A.3.b", 0, "solve unit rate problems, including unit pricing"], ["6.RP.A.3.c", 0, "find a percent of a quantity (discounts, tax, tips)"], ["4.MD.A.2", 0, "solve word problems about distance, time, volume, mass and money"]],
    'time': [["3.MD.A.1", 0, "tell time and work out how much time passes"], ["4.MD.A.2", 0, "solve word problems about distance, time, volume, mass and money"]],
    'measurement': [["3.MD.A.2", 0, "measure and estimate weight, mass and liquid volume"], ["5.MD.A.1", 0, "convert between units in the same measurement system"], ["6.RP.A.3.d", 0, "convert measurement units using ratios"], ["4.MD.A.2", 0, "solve word problems about distance, time, volume, mass and money"]],
    'map-lab': [["D2.Geo.2.6-8", 0, "use maps to explain where places are, how they relate, and how they relate to their environment"]],
    'story-lab': [["RL.6.1", 0, "cite text evidence to support what a story says and what I infer"], ["RL.6.3", 0, "describe how a story plot unfolds and how characters respond as it moves toward an ending"], ["RL.6.4", 0, "work out the meaning of words and phrases in a story, including figurative and connotative meanings"], ["L.6.4.a", 5, "use context clues to figure out a word"]],
    'study-lab': [["LH.1", 0, "use study strategies that work and keep my own study tools"]],
    'goals-lab': [["LH.2", 0, "set a goal, check in on it and reflect on my growth"]],
    'expressions': [["L.6.5", 0, "understand figurative language and word relationships"], ["L.6.5.a", 0, "explain figures of speech (such as personification) in context"]],
    'wordplay': [["L.6.5", 0, "understand figurative language and word relationships"]],
    'litdev': [["RL.6.4", 0, "work out the meaning of words and phrases in a story, including figurative and connotative meanings"], ["L.6.5.a", 0, "explain figures of speech (such as personification) in context"], ["RL.6.5", 0, "explain how a sentence, chapter or stanza fits into the structure of a story or poem"]],
    'works-cited': [["W.6.8", 9, "gather information from several sources, check how credible they are, and give credit"]],
    'word-problems': [["6.RP.A.3", 0, "solve real-world ratio and rate problems with tables, tape diagrams and equations"], ["6.RP.A.3.b", 0, "solve unit rate problems, including unit pricing"], ["6.RP.A.3.c", 0, "find a percent of a quantity (discounts, tax, tips)"], ["6.RP.A.3.d", 0, "convert measurement units using ratios"], ["6.NS.A.1", 0, "divide fractions by fractions and solve word problems with them"], ["6.NS.B.3", 0, "add, subtract, multiply and divide multi-digit decimals fluently"], ["6.EE.B.7", 0, "solve one-step equations from real-world problems"], ["6.G.A.1", 0, "find the area of triangles and other polygons to solve problems"]],
    'sentence': [["L.6.3", 6, "vary my sentences and keep a consistent style and tone"], ["L.6.2", 2, "use capitalization, punctuation and spelling correctly"], ["W.6.5", 4, "plan, revise and edit my writing"]],
    'revision': [["W.6.5", 4, "plan, revise and edit my writing"], ["W.6.2.e", 7, "keep a formal style when I explain a topic"], ["W.6.1.d", 10, "keep a formal style in an argument"], ["L.6.3.b", 6, "keep my style and tone consistent"]],
    'typing': [["W.6.6", 8, "use technology to produce and publish writing, and type at least three pages in one sitting"]],
    'discussion': [["SL.6.1", 11, "join class discussions, build on others' ideas and share mine clearly"]]
  };

  var STD2 = {   // from STD2_START (semester 2 rules: LABS2_DROP, LABS2_ADD, NO_STD2 in standards-rubrics.js); only labs whose list changes. Written by sync-standards.py
    'fluency': [["RF.5.4", 0, "read grade-level text accurately and smoothly so I understand it"], ["RI.6.10", 0, "read and understand articles at my grade level (grades 6-8 band)"], ["W.6.10", 0, "write regularly, in short sessions and over time"]],
    'writing': [["W.6.1", 10, "write an argument with a claim, reasons and evidence"], ["W.6.2", 7, "write an informative text that explains a topic with facts and details"], ["W.6.3", 3, "write a story with a clear sequence, details and a conclusion"], ["W.6.5", 4, "plan, revise and edit my writing"], ["W.6.10", 0, "write regularly, in short sessions and over time"], ["L.6.1", 1, "use grammar correctly (pronouns, shifts, vague pronouns, standard English)"], ["L.6.2", 2, "use capitalization, punctuation and spelling correctly"], ["L.6.3", 6, "vary my sentences and keep a consistent style and tone"]],
    'annotation': [["RL.6.1", 0, "cite text evidence to support what a story says and what I infer"], ["RL.6.2", 0, "find the theme or central idea of a story and summarize it"], ["RI.6.1", 0, "cite text evidence to support what an article says and what I infer"], ["RI.6.2", 0, "find the central idea of an article and summarize it without my opinions"]],
    'story-lab': [["RL.6.1", 0, "cite text evidence to support what a story says and what I infer"]],
    'goals-lab': [],
    'wordplay': []
  };
  var STD2_START = '2027-01-04';
  function stdHtml(id) {   // read-only list of the standards this lab covers; priority (PSST) ones first
    var t2 = Date.now() >= Date.parse(STD2_START + 'T00:00:00+10:00') && Object.prototype.hasOwnProperty.call(STD2, id), rows = t2 ? STD2[id] : STD[id];
    if (t2 && !rows.length) return '<section class="lkstd" aria-label="Standards this lab covers"><h3>📐 Standards this lab covers</h3><p class="lknote">This lab is for your own goals. It does not count toward grades.</p></section>';
    if (!rows || !rows.length) return '';
    var pri = rows.filter(function (r) { return r[1]; }), oth = rows.filter(function (r) { return !r[1]; });
    function li(r) { return '<li><b>' + esc(r[0]) + '</b>' + (r[1] ? ' <span class="lkpsst">PSST ' + r[1] + '</span>' : '') + ' <span class="lkmuted">I can ' + esc(r[2]) + '.</span></li>'; }
    return '<section class="lkstd" aria-label="Standards this lab covers"><h3>📐 Standards this lab covers</h3>' +
      (pri.length ? '<p class="lknote">Priority standards (PSST)</p><ul>' + pri.map(li).join('') + '</ul>' : '') +
      (oth.length ? '<p class="lknote">' + (pri.length ? 'Also practiced' : 'Practiced here') + '</p><ul>' + oth.map(li).join('') + '</ul>' : '') + '</section>';
  }
  function openGear() {
    var tv = view() === 'teacher', d = dialog('lkGearDlg', (tv ? 'Teacher settings' : 'Settings') + ' · ' + (cfg ? cfg.name : 'Lab')), b = d.querySelector('.lkb');
    hdrTools(d);
    b.innerHTML = '<div id="lkMain"><div class="lk-student" id="lkProgBtn"></div><div id="lkLabSet"></div></div><div id="lkSub" hidden></div>';
    b.querySelector('#lkProgBtn').appendChild(sub('☁ My progress: save and load', function (p) {
      p.innerHTML = '<div class="lkrow"><button type="button" data-a="save">☁ Save now</button><button type="button" data-a="load">☁ Load from my account</button></div>' +
        '<p class="lknote" id="lkCloud">' + cloudText() + '</p>' +
        '<p class="lknote">Your work saves by itself: on this computer right away, and to your school account a few seconds after each change. When you open a lab on any computer signed in to your school account, your newest progress loads by itself.</p>';
      p.querySelectorAll('[data-a]').forEach(function (x) { x.onclick = function () { act(x.dataset.a); }; });
    }));
    // the optional choices from the first-day agreement, changeable any time in every lab
    b.querySelector('#lkProgBtn').appendChild(sub('🔒 My choices: leaderboard and microphone', function (p) {
      var c = prof.consent || {};
      p.innerHTML = '<label class="lkrow"><input type="checkbox" id="lkChBoard"' + (c.board !== false ? ' checked' : '') + '> <span>Show my first name and last initial on the class leaderboard</span></label>' +
        '<label class="lkrow"><input type="checkbox" id="lkChMic"' + (c.mic ? ' checked' : '') + '> <span>🎤 Fluency Lab may use my microphone while I read aloud</span></label>' +
        '<p class="lknote">Changes save right away. Your points and stickers stay the same either way.</p>';
      p.querySelector('#lkChBoard').onchange = function () {
        prof.consent = Object.assign({}, prof.consent, { board: this.checked }); if (!this.checked) prof.name = '';
        saveProf(); toast(this.checked ? 'You are on the leaderboard' : 'You are off the leaderboard');
      };
      p.querySelector('#lkChMic').onchange = function () {
        var on = this.checked; prof.consent = Object.assign({}, prof.consent, { mic: on }); saveProf();
        if (on && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) navigator.mediaDevices.getUserMedia({ audio: true }).then(function (m) { m.getTracks().forEach(function (t) { t.stop(); }); }, function () {});
        toast(on ? '🎤 Microphone on' : 'Microphone off');
      };
    }));
    if (teacher && cfg && !cfg.groups && !usesGroup) b.querySelector('#lkMain').appendChild(el('p', { class: 'lk-teacher lknote', style: 'margin-top:10px' }, '👁 This lab has one version for every ability level, so there is nothing to preview. Game Levels 1 to 3 are picked on each game’s own screen.'));
    else if (teacher && cfg) { // teachers can look at any ability group's version of a lab that has one (kept for this browser tab only)
      var gp = el('div', { class: 'lk-teacher lkrow lk-gp', style: 'margin-top:10px;flex-wrap:wrap' });
      gp.innerHTML = '<b>👁 Preview ability level:</b> ' + [''].concat(groupSets()).map(function (s) { return '<button type="button" data-g="' + s.charAt(0) + '" aria-pressed="' + (groupPrev ? s.indexOf(groupPrev) >= 0 : !s) + '">' + (s ? setName(s) : 'My own') + '</button>'; }).join('') + '<p class="lknote" style="width:100%">' + (cfg.groups ? '<b>In this lab:</b> ' + esc(cfg.groups) : 'See “What ability levels change here” in this lab’s settings.') + ' If a step is open, go back to Steps and start it again. Students never see these buttons. Game Levels 1 to 3 are separate: pick them on each game’s own screen.</p>';
      gp.onclick = function (e) { var x = e.target.closest('[data-g]'); if (!x) return; setGroupPreview(x.dataset.g); gp.querySelectorAll('[data-g]').forEach(function (y) { y.setAttribute('aria-pressed', String(y === x)); }); toast(x.dataset.g ? '👁 Showing ' + x.textContent : '👁 Back to your own'); };
      b.querySelector('#lkMain').appendChild(gp);
    }
    if (cfg && cfg.tour) b.querySelector('#lkMain').appendChild(el('button', { type: 'button', id: 'lkTourBtn', style: 'margin-top:10px' }, 'Show the tour again')).onclick = function () { d.close(); resetStepTours(); labTour(true); };
    if (cfg && cfg.settings) { var s = b.querySelector('#lkLabSet'); try { cfg.settings(s, view()); } catch (e) { s.textContent = String(e); } }
    if (cfg && STD[cfg.id]) b.querySelector('#lkMain').insertAdjacentHTML('beforeend', stdHtml(cfg.id));
    if (!d.open) d.showModal();
  }
  // a button that swaps the gear to its own menu (← Back returns to the same spot, same choices)
  function sub(label, fill) {
    var btn = el('button', { type: 'button', class: 'lksubb' }); btn.textContent = label;
    btn.onclick = function () {
      var m = D.getElementById('lkMain'), p = D.getElementById('lkSub'), host = D.getElementById('lkGearDlg') || D.body; if (!m || !p) return;
      var snap = saveView(host);
      p.innerHTML = '<button type="button" class="lkback">← Back</button><h3>' + esc(label) + '</h3><div></div>';
      p.querySelector('.lkback').onclick = function () { p.hidden = true; p.innerHTML = ''; m.hidden = false; restoreView(snap, host); btn.focus({ preventScroll: true }); };
      m.hidden = true; p.hidden = false;
      try { fill(p.lastElementChild); } catch (e) { p.lastElementChild.textContent = String(e); }
      if (!focusFirst(p.lastElementChild)) p.querySelector('.lkback').focus({ preventScroll: true });
    };
    return btn;
  }
  function act(a) {
    if (a === 'save') { changed(); clearTimeout(timer); (cfg && cfg.save ? pushLab() : pushProf()).then(function () { if (cloud === 'ok') toast('☁ Saved to your account'); }); }
    if (a === 'load') pullAll(true);
  }
  function openProgress() {
    var d = dialog('lkProgDlg', '⭐ My progress'), b = d.querySelector('.lkb');
    var L = level(prof.xp), lo = levelXP(L), hi = levelXP(L + 1), pct = Math.round(100 * (prof.xp - lo) / (hi - lo)), tx = todayXP();
    var mine = allBadges(), earned = mine.filter(function (x) { return prof.badges[x.id]; }).length;
    b.innerHTML =
      '<h3>Level ' + L + ' · ' + title(L) + '</h3><div class="lkbar" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%"></i></div>' +
      '<p class="lknote">' + (hi - prof.xp) + ' XP to level ' + (L + 1) + '.</p>' +
      '<div class="lkstats"><div><b>⭐ ' + prof.xp.toLocaleString() + '</b><span>total XP</span></div><div><b>🛍️ ' + balance().toLocaleString() + '</b><span>points to spend</span></div><div><b>🎯 ' + Math.min(tx, GOAL) + '/' + GOAL + '</b><span>today\'s goal</span></div>' +
      '<div><b>🔥 ' + streak() + '</b><span>day streak</span></div><div><b>💡 ' + hints + '</b><span>hints left today</span></div></div>' +
      '<p class="lknote">Show me costs ' + PTS.showMe + ' points, then double each time (3 a day), and only if you have enough. <button type="button" class="lk-link" id="lkOpenShop">Open the shop</button></p>' +
      '<h3>Badge shelf · ' + earned + ' of ' + mine.length + '</h3><div class="lkbadges">' + mine.map(function (x) { var on = prof.badges[x.id]; return '<div class="lkbadge' + (on ? '' : ' off') + '" title="' + esc(x.d) + '"><i>' + x.e + '</i><b>' + esc(x.n) + '</b><br><span>' + esc(x.d) + '</span></div>'; }).join('') + '</div>' +
      '<p class="lknote">Badges from other labs show in those labs. Your XP, level and streak are shared by every lab.</p>' +
      '<h3>My labs</h3><div class="lklabs">' + Object.keys(LABS).filter(function (k) { return k !== 'goals-lab' || (prof.labs[k] && prof.labs[k].xp); }).map(function (k) { var x = prof.labs[k]; return '<div><span>' + LABS[k] + '</span><b>' + (x && x.xp ? '⭐ ' + x.xp.toLocaleString() : '—') + '</b></div>'; }).join('') + '</div>' +
      '<h3>Leaderboard name</h3><div id="lkName"><p class="lknote">' + (prof.name ? 'You are <b>' + esc(prof.name) + '</b> in <b>' + esc(prof.period) + '</b>. ' : '') + 'Loading your class list…</p></div>';
    if (!d.open) d.showModal();
    namePicker(b.querySelector('#lkName'));
    var so = b.querySelector('#lkOpenShop'); if (so) so.onclick = function () { d.close(); openShop('unlocks'); };
  }
  function namePicker(box) {
    if (prof.consent && prof.consent.board === false) { // they chose to stay off the board
      box.innerHTML = '<p class="lknote">You chose to stay off the class leaderboard.</p><div class="lkrow"><button type="button" id="lkOnBoard">Show me on the leaderboard</button></div>';
      box.querySelector('#lkOnBoard').onclick = function () { prof.consent.board = true; saveProf(); namePicker(box); }; return;
    }
    jsonp({ action: 'board', collection: 'labs' }).then(function (r) {
      var per = prof.period || r.order[0] || '';
      function draw() {
        var names = (r.periods[per] || []).map(function (x) { return x.name; }).filter(function (n, i, a) { return a.indexOf(n) === i; });
        box.innerHTML = '<p class="lknote">' + (prof.name ? 'You are <b>' + esc(prof.name) + '</b> in <b>' + esc(prof.period) + '</b>. Change it here if that is wrong.' : 'Pick your class period and your name so your XP shows on the class leaderboard.') + '</p>' +
          '<div class="lkrow"><select id="lkPer" aria-label="Class period">' + r.order.map(function (p) { return '<option' + (p === per ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select>' +
          '<select id="lkNm" aria-label="Your name"><option value="">Pick your name…</option>' + names.map(function (n) { return '<option' + (n === prof.name && per === prof.period ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select>' +
          '<button type="button" id="lkNmGo">Save my name</button></div>';
        box.querySelector('#lkPer').onchange = function () { per = this.value; draw(); };
        box.querySelector('#lkNmGo').onclick = function () {
          var n = box.querySelector('#lkNm').value; if (!n) return;
          prof.name = n; prof.period = per; saveProf(); clearTimeout(ptimer); pushProf().then(function () { toast('🪪 Saved: ' + n + ' · ' + per); draw(); });
        };
        var off = el('button', { type: 'button', class: 'lknote' }, 'Leave the leaderboard'); box.appendChild(off);
        off.onclick = function () { prof.consent = Object.assign({}, prof.consent, { board: false }); prof.name = ''; saveProf(); clearTimeout(ptimer); pushProf(); namePicker(box); };
      }
      draw();
    }).catch(function (e) { box.innerHTML = '<p class="lknote">The class list did not load (' + esc(e.message) + '). Sign in to your school Google account and try again.</p>'; });
  }
  function toast(t) { var e = D.getElementById('lkToast'); if (!e) return; e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(function () { e.classList.remove('on'); }, 2400); }
  function pop(t) { var e = el('div', { class: 'lkpop', 'aria-hidden': 'true' }); e.textContent = t; D.body.appendChild(e); setTimeout(function () { e.remove(); }, 1500); }
  /* ---------- 🎉 confetti engine: one canvas, real physics, themed (when a Look theme is picked) or random ---------- */
  var FX = { cv: null, cx: null, p: [], raf: 0, last: 0, W: 0, H: 0, dpr: 1 };
  var VIVID = [['#FF595E', '#FFCA3A', '#8AC926', '#1982C4', '#6A4C93'], ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#C77DFF'], ['#F72585', '#B5179E', '#7209B7', '#4361EE', '#4CC9F0'],
    ['#FFD700', '#FFC300', '#FFFFFF', '#FFB000', '#FFE680'], ['#00F5D4', '#F15BB5', '#FEE440', '#9B5DE5', '#00BBF9'], ['#FF9F1C', '#FFBF69', '#CBF3F0', '#2EC4B6', '#FFFFFF'], ['#EF476F', '#FFD166', '#06D6A0', '#118AB2', '#FFFFFF']];
  var EMO = { party: ['🎉', '🎊', '✨', '⭐', '🏅', '🎈', '🥳'], space: ['🚀', '🌟', '🪐', '☄️', '🛸', '🌠', '⭐'], ocean: ['🐠', '🐚', '🌊', '🐙', '🦀', '🐬', '🫧'], island: ['🌺', '🥥', '🐟', '🌴', '☀️', '🍍', '🐢'],
    jungle: ['🌴', '🦜', '🌿', '🍃', '🦋', '🐸', '🌱'], flower: ['🌸', '🌺', '🌼', '🌷', '🦋', '💮', '🌻'], candy: ['🍬', '🍭', '🍩', '🧁', '🍪', '🍓', '🍫'], fire: ['🔥', '⚡', '🌶️', '💥', '☄️'],
    autumn: ['🍂', '🍁', '🎃', '🌰', '🍎'], spooky: ['🎃', '👻', '🦇', '🕸️', '🕷️', '💀'], holiday: ['🎄', '🎁', '⭐', '❄️', '🔔'], snow: ['❄️', '⛄', '💎', '🧊', '✨'], love: ['💖', '💘', '🌹', '💝', '💕'],
    desert: ['🌵', '🐪', '☀️', '🦎', '🏜️'], cafe: ['☕', '🍪', '🥐', '🍩', '🧁'], citrus: ['🍊', '🍋', '🍉', '🍍', '🍒'], arcade: ['🕹️', '👾', '💥', '⚡', '🎮', '🏆'], school: ['✏️', '📚', '🍎', '⭐', '📝', '🎓'],
    gold: ['🏆', '👑', '💰', '⭐', '✨', '🥇'] };
  var THEME_EMO = { space: 'space', galaxy: 'space', midnight: 'space', aurora: 'space', royal: 'gold', blackgold: 'gold', ocean: 'ocean', deepsea: 'ocean', coral: 'ocean', beach: 'ocean', ice: 'snow', arctic: 'snow', winter: 'snow',
    tropical: 'island', guam: 'island', forest: 'jungle', jungle: 'jungle', lime: 'jungle', mint: 'jungle', earth: 'jungle', spring: 'flower', cherry: 'flower', lavender: 'flower', pastel: 'candy', candy: 'candy', bubblegum: 'candy',
    berry: 'candy', sunset: 'flower', volcano: 'fire', fire: 'fire', pumpkin: 'autumn', autumn: 'autumn', halloween: 'spooky', holiday: 'holiday', valentine: 'love', desert: 'desert', coffee: 'cafe', citrus: 'citrus',
    neon: 'arcade', arcade: 'arcade', retro: 'arcade', chalkboard: 'school' };
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pickOf(a) { return a[rnd(a.length)]; }
  function tint(h, k) { var n = parseInt(String(h).replace('#', ''), 16); if (isNaN(n)) return '#FFFFFF'; var r = n >> 16, g = (n >> 8) & 255, b = n & 255; return 'rgb(' + Math.round(r + (255 - r) * k) + ',' + Math.round(g + (255 - g) * k) + ',' + Math.round(b + (255 - b) * k) + ')'; }
  function lookTheme() { try { var o = JSON.parse(get('mmLook') || get('mmSiteLook') || 'null'); return (o && o.theme) || ''; } catch (e) { return ''; } }
  // a theme picked in the Look menu gives its own colors and emoji. No theme (or the plain default): a new random mix every time.
  function themeKit() {
    var t = lookTheme(), th = window.MMLook && MMLook.THEMES && MMLook.THEMES[t];
    if (t && t !== 'space' && th) return { pal: [th[4], th[5], '#FFFFFF', tint(th[4], .45), tint(th[5], .4), th[3]], emo: EMO[THEME_EMO[t] || 'party'] };
    var keys = Object.keys(EMO); return { pal: pickOf(VIVID), emo: EMO[pickOf(keys)].concat(EMO.party.slice(0, 3)) };
  }
  var emoC = {};
  function emoImg(e) { // each emoji drawn once into a small canvas, then stamped
    if (emoC[e]) return emoC[e];
    var c = D.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'); x.font = '48px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 32, 36);
    return (emoC[e] = c);
  }
  var pxFrames = null;
  function pxSprites() { // the pixel confetti and sparkles from pet-art.js (4 frames each)
    if (pxFrames) return pxFrames;
    pxFrames = [];
    if (window.MMPetArt && MMPetArt.draw) ['confetti', 'sparkle'].forEach(function (k) {
      for (var f = 0; f < 4; f++) try { var c = D.createElement('canvas'); c.width = c.height = 32; MMPetArt.draw(c.getContext('2d'), 'fx', k, null, 16, 32, 32, f * 220, false); pxFrames.push(c); } catch (e) {}
    });
    return pxFrames;
  }
  function fxCanvas() {
    if (FX.cv && FX.cv.isConnected) return FX.cv;
    var c = D.createElement('canvas'); c.id = 'lkFx'; c.setAttribute('aria-hidden', 'true'); c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:9998;pointer-events:none';
    D.body.appendChild(c); FX.cv = c; FX.cx = c.getContext('2d'); fxSize(); return c;
  }
  function fxSize() { if (!FX.cv) return; FX.dpr = Math.min(2, window.devicePixelRatio || 1); FX.W = innerWidth; FX.H = innerHeight; FX.cv.width = FX.W * FX.dpr; FX.cv.height = FX.H * FX.dpr; }
  addEventListener('resize', fxSize);
  function fxTick(now) {
    var dt = Math.min(.05, (now - FX.last) / 1000 || .016); FX.last = now;
    var cx = FX.cx, W = FX.W, H = FX.H; cx.setTransform(FX.dpr, 0, 0, FX.dpr, 0, 0); cx.clearRect(0, 0, W, H);
    FX.p = FX.p.filter(function (q) {
      if (q.delay > 0) { q.delay -= dt; return true; }
      q.age += dt; if (q.age > q.life || q.y > H + 60) return false;
      q.vx *= 1 - q.drag * dt; q.vy = Math.min(q.vy + q.g * dt, q.term); q.x += q.vx * dt + Math.sin(q.age * q.sw + q.ph) * q.sa * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
      var a = q.life - q.age < .6 ? Math.max(0, (q.life - q.age) / .6) : 1; if (a <= 0) return false;
      cx.save(); cx.globalAlpha = a; cx.translate(q.x, q.y); cx.rotate(q.rot);
      if (q.k === 'r') { cx.scale(1, Math.cos(q.age * q.fl + q.ph)); cx.fillStyle = q.c; cx.fillRect(-q.s, -q.s * .55, q.s * 2, q.s * 1.1); }
      else if (q.k === 'c') { cx.fillStyle = q.c; cx.beginPath(); cx.arc(0, 0, q.s * .6, 0, 6.3); cx.fill(); }
      else if (q.k === 's') { cx.strokeStyle = q.c; cx.lineWidth = 3; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(-q.s * 1.6, 0); cx.quadraticCurveTo(-q.s * .5, Math.sin(q.age * 9 + q.ph) * q.s, q.s * .5, 0); cx.quadraticCurveTo(q.s * 1.1, -Math.sin(q.age * 9 + q.ph) * q.s * .8, q.s * 1.6, 0); cx.stroke(); }
      else if (q.k === 't') { cx.fillStyle = q.c; cx.beginPath(); for (var i = 0; i < 10; i++) { var r = i % 2 ? q.s * .45 : q.s * 1.1, an = i * Math.PI / 5; cx.lineTo(Math.sin(an) * r, -Math.cos(an) * r); } cx.closePath(); cx.fill(); }
      else if (q.k === 'e') { var z = q.s * 2; cx.drawImage(emoImg(q.e), -z / 2, -z / 2, z, z); }
      else if (q.k === 'p') { var fr = pxSprites(), im = fr[(Math.floor(q.age * 8) + q.fi) % (fr.length || 1)]; if (im) { cx.imageSmoothingEnabled = false; cx.drawImage(im, -q.s * 1.2, -q.s * 1.2, q.s * 2.4, q.s * 2.4); } }
      cx.restore(); return true;
    });
    if (FX.p.length) FX.raf = requestAnimationFrame(fxTick); else { FX.raf = 0; if (FX.cv) { FX.cv.remove(); FX.cv = null; } }
  }
  function fxAdd(list) { FX.p = FX.p.concat(list).slice(-520); fxCanvas(); if (!FX.raf) { FX.last = performance.now(); FX.raf = requestAnimationFrame(fxTick); } }
  function piece(kit, x, y, vx, vy, delay, only) { // one confetti piece: a random shape in a theme color, or one of the theme's emoji
    var r = Math.random(), k = only || (r < .46 ? 'r' : r < .6 ? 'c' : r < .72 ? 's' : r < .82 ? 't' : r < .92 ? 'e' : 'p');
    if (k === 'p' && !pxSprites().length) k = 'r';
    return { k: k, x: x, y: y, vx: vx, vy: vy, g: 760 + Math.random() * 200, drag: 1.5 + Math.random(), term: 380 + Math.random() * 160, rot: Math.random() * 6, vr: (Math.random() - .5) * 12, fl: 6 + Math.random() * 8, ph: Math.random() * 6, sw: 2 + Math.random() * 3, sa: 30 + Math.random() * 60,
      s: k === 'e' ? 13 + Math.random() * 9 : 5 + Math.random() * 5, c: pickOf(kit.pal), e: pickOf(kit.emo), fi: rnd(4), age: 0, life: 2.6 + Math.random() * 1.6, delay: delay || 0 };
  }
  function cannon(kit, x, y, ang, n, spd, delay) { var out = []; for (var i = 0; i < n; i++) { var a = ang + (Math.random() - .5) * .9, v = spd * (.45 + Math.random() * .6); out.push(piece(kit, x, y, Math.cos(a) * v, Math.sin(a) * v, delay + Math.random() * .08)); } return out; }
  function shower(kit, n, delay, span) { var out = []; for (var i = 0; i < n; i++) out.push(piece(kit, Math.random() * innerWidth, -20 - Math.random() * 80, (Math.random() - .5) * 120, 80 + Math.random() * 140, delay + Math.random() * (span || 1))); return out; }
  // kind: 'item' (small pop), 'step', 'lab' (the big one), 'badge' / 'level'. Draws on the very next frame: nothing waits for the server.
  function confetti(kind) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var kit = themeKit(), W = innerWidth, H = innerHeight, v = Math.max(700, Math.min(1500, H * 1.45)), lite = (navigator.hardwareConcurrency || 4) <= 2, m = lite ? .55 : 1, L = [];
    if (kind === 'item') L = cannon(kit, W / 2, 46, Math.PI / 2, Math.round(26 * m), 520, 0).map(function (q) { q.g = 900; q.life = 1.6; return q; });
    else if (kind === 'lab') {
      L = cannon(kit, W * .03, H, -1.0, Math.round(90 * m), v, 0).concat(cannon(kit, W * .97, H, -Math.PI + 1.0, Math.round(90 * m), v, 0), cannon(kit, W * .5, H, -Math.PI / 2, Math.round(70 * m), v * 1.05, .25),
        cannon(kit, W * .1, H, -1.15, Math.round(60 * m), v * .9, .7), cannon(kit, W * .9, H, -Math.PI + 1.15, Math.round(60 * m), v * .9, .7), shower(kit, Math.round(110 * m), 0, 2.2));
    } else if (kind === 'badge' || kind === 'level') L = cannon(kit, W / 2, H * .5, -Math.PI / 2, Math.round(80 * m), v * .85, 0).concat(shower(kit, Math.round(50 * m), 0, 1.2));
    else L = cannon(kit, W * .04, H, -1.05, Math.round(62 * m), v, 0).concat(cannon(kit, W * .96, H, -Math.PI + 1.05, Math.round(62 * m), v, 0), shower(kit, Math.round(60 * m), .05, 1.4));
    fxAdd(L);
  }
  // 🎉 toast + confetti, right now. Labs call it for their own wins; kind is optional.
  function celebrate(t, kind) { toast(t); confetti(kind || 'step'); }
  // 🌧️ emoji rain: the chosen emoji falls from the top the moment a step or lab is done (not after the server answers)
  function rain() {
    var id = prof && prof.equip ? prof.equip['extra:rain'] : '', e = id && window.MMStickers ? MMStickers.emoji(bare(id)) : '';
    if (!e || !owns('extra:rain') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var out = [], n = (navigator.hardwareConcurrency || 4) <= 2 ? 45 : 90, kit = { pal: ['#fff'], emo: [e] };
    for (var i = 0; i < n; i++) { var q = piece(kit, Math.random() * innerWidth, -30 - Math.random() * 60, (Math.random() - .5) * 60, 220 + Math.random() * 160, Math.random() * 1.3, 'e'); q.s = 14 + Math.random() * 18; q.g = 120; q.term = 420 + Math.random() * 200; q.drag = .2; q.vr = (Math.random() - .5) * 3; q.life = 4; q.sa = 40 + Math.random() * 70; out.push(q); }
    fxAdd(out);
  }

  /* ---------- 🛍️ Shop, sticker spots, lab pet, emoji rain and lab background. The server checks every purchase, placement and pick. ---------- */
  var SLOTS = ['s1', 's2', 's3'];        // sticker spots on a lab (next to the lab's title). Code.gs SLOTS must match.
  var PAL = ['#FF6B6B', '#FFB020', '#3DDC97', '#4CC9F0', '#B388FF', '#FF8FD8']; // name colors (Code.gs PALETTE)
  var UNLOCK_AT = {'unlock:quote': 100, 'unlock:explore-1': 200, 'unlock:explore-2': 500, 'unlock:explore-3': 950, 'unlock:explore-4': 1450, 'unlock:explore-5': 2500, 'unlock:explore-6': 3300, 'unlock:explore-7': 4450, 'unlock:explore-8': 5400, 'unlock:typing': 300, 'unlock:wordgames-1': 400, 'unlock:wordgames-2': 750, 'unlock:wordgames-3': 2150, 'unlock:classgames': 600, 'unlock:dex': 650, 'unlock:looks': 850, 'unlock:dailygames-1': 1100, 'unlock:dailygames-2': 1650, 'unlock:dailygames-3': 2700, 'unlock:dailygames-4': 3550, 'unlock:poem': 1200, 'unlock:freetime-1': 1350, 'unlock:freetime-2': 1950, 'unlock:freetime-3': 3100, 'unlock:freetime-4': 4200, 'unlock:freetime-5': 4900, 'unlock:freetime-6': 5750, 'unlock:freetime-7': 6350, 'unlock:freetime-8': 6950, 'unlock:spotlight': 1800, 'unlock:personality': 2350, 'unlock:cube': 2900, 'unlock:spirit': 3700, 'unlock:lovelang': 3950, 'unlock:birthchart': 4700, 'unlock:tarot': 5150, 'unlock:lifenum': 5650, 'unlock:habits': 1550, 'unlock:mind': 1950, 'unlock:speedmem': 2650, 'unlock:puzzles': 3350, 'unlock:stars': 4300, 'unlock:oracle': 6250}; // mirrors Code.gs SHOP
  var UICON = { quote: '💬', explore: '🧭', typing: '⌨️', wordgames: '🔠', classgames: '🕹️', dex: '💡', looks: '🎨', dailygames: '🗓️', poem: '📜', freetime: '🎉', spotlight: '🌟', personality: '🧬', cube: '🧊', spirit: '🦊', lovelang: '💌', birthchart: '✨', tarot: '🔮', lifenum: '🔢', habits: '📋', mind: '🧭', speedmem: '⚡', puzzles: '🧩', stars: '🌌', oracle: '🔮', secret: '🕵️' };
  var XICON = { 'extra:name-color': '🖍️', 'extra:pet': '🐾', 'extra:rain': '🌧️', 'extra:bg': '🖼️', 'extra:mylink': '🔗', 'extra:streak-freeze': '🧊', 'extra:secret-hint': '🗝️' };
  var SH = { tab: 'unlocks', cat: '', afford: false, catalog: null, confirm: null, busy: '', slot: 's1', err: '', bgq: null };
  try { SH.catalog = JSON.parse(get('mmShopCat') || 'null'); } catch (e) {}   // last catalog: the shop opens at once, then refreshes
  function uic(id) { return UICON[String(id).slice(7).replace(/-\d+$/, '')] || ''; }
  function bare(id) { return String(id || '').replace(/^sticker:/, ''); }
  function stickerInfo(id) { if (id === 'custom:mine') return { name: 'My sticker', cat: 'x' }; return window.MMStickers ? MMStickers.info(bare(id)) : null; }
  function artOf(id) {
    if (id === 'custom:mine') return prof && prof.ln === 'ok' && prof.lu ? '<img src="' + esc(prof.lu) + '" alt="My sticker" referrerpolicy="no-referrer" loading="lazy" style="width:100%;height:100%;object-fit:contain">' : '';
    return window.MMStickers ? MMStickers.html(bare(id)) : '';
  }
  function fullId(id) {
    id = String(id); if (id === 'wordgames') id = 'wordgames-1';   // the Labs' word games open with the first part of Word Games
    if (id.indexOf(':') >= 0) return id;
    var have = (prof && prof.owned) || [];
    return ['unlock:', 'extra:', 'sticker:'].map(function (p) { return p + id; }).filter(function (x) { return have.indexOf(x) >= 0; })[0] || 'unlock:' + id;
  }
  function owns(id) { var f = fullId(id); return !!prof && ((prof.owned || []).indexOf(f) >= 0 || tmpOwned.indexOf(f) >= 0); }
  function unlocked(id) { var f = fullId(id); return teacher || owns(f) || (UNLOCK_AT[f] != null && !!prof && (prof.xp || 0) >= UNLOCK_AT[f]); }
  function unlocks() { return ((prof && prof.owned) || []).concat(tmpOwned); }
  function cat(kind) { return (SH.catalog || []).filter(function (x) { return x.kind === kind; }); }
  function openShop(tab) {
    if (tab) SH.tab = tab;
    var d = dialog('lkShopDlg', '🛍️ Shop'); hdrTools(d);
    if (!d.open) d.showModal();
    SH.err = ''; SH.confirm = null; drawShop(d);
    if (teacher) loadBgQueue(d);
    loadCat(d);
  }
  // catalog only (static, no lock, no sheet read on the server): the shop is already drawn from the cached copy and the local points
  function loadCat(d) {
    if (!API || !consented()) return;
    SH.err = ''; if (!SH.catalog) drawShop(d);
    jsonp({ action: 'shop', collection: 'labs', cat: 1 }, 8000).then(function (r) {
      SH.catalog = r.catalog || []; put('mmShopCat', JSON.stringify(SH.catalog)); SH.err = ''; if (d.open) drawShop(d);
    }, function (e) { SH.err = e.message; if (d.open) drawShop(d); });
  }
  // the next unlock still ahead: a goal on every shop tab
  function nextGoal(earned) {
    var n = cat('unlock').filter(function (it) { return !owns(it.id) && !it.buyOnly && !it.opt && earned < it.threshold; }).sort(function (a, b) { return a.threshold - b.threshold; })[0];
    if (!n) return '';
    var pct = Math.min(100, Math.round(100 * earned / n.threshold));
    return '<div class="shnext"><span>Next free unlock: <b>' + (uic(n.id) || '🔓') + ' ' + esc(n.name) + '</b> in ' + (n.threshold - earned).toLocaleString() + ' points</span><div class="lkbar shbar"><i style="width:' + pct + '%"></i></div></div>';
  }
  function drawShop(d) {
    var b = d.querySelector('.lkb'); if (!b || !prof) return;
    var bal = balance(), earned = prof.xp || 0, keep = b.scrollTop;
    var T = [['unlocks', '🔓 Unlocks'], ['pet', '🐾 Pet'], ['emoji', '😀 Emoji'], ['memes', '🎬 Memes'], ['rewards', '✨ Rewards'], ['mine', '🎒 Mine']];
    if (teacher) T.push(['approve', '✋ Pictures' + (SH.bgq && SH.bgq.length ? ' (' + SH.bgq.length + ')' : '')]);
    var tabs = T.map(function (t) { return '<button type="button" class="shtab" data-tab="' + t[0] + '" aria-pressed="' + (SH.tab === t[0]) + '">' + t[1] + '</button>'; }).join('');
    var body = !SH.catalog ? (SH.err ? '' : '<p class="lknote">Loading the shop…</p>') : SH.tab === 'unlocks' ? unlocksHtml(bal, earned) : SH.tab === 'emoji' ? stickersHtml(bal, false) :
      SH.tab === 'memes' ? stickersHtml(bal, true) : SH.tab === 'pet' ? petHtml(bal) : SH.tab === 'rewards' ? rewardsHtml(bal) : SH.tab === 'mine' ? mineHtml() : approveHtml();
    var err = SH.err && !SH.catalog ? '<p class="lknote">The shop did not load (' + esc(SH.err) + '). Sign in to your school Google account, then <button type="button" class="shbuy" data-retry="1">Try again</button></p>' : '';
    b.innerHTML = '<div id="lkShopBody"><div class="shbal"><div><b>' + bal.toLocaleString() + '</b><span>points</span></div>' + nextGoal(earned) + '</div>' +
      '<div class="shtabs" role="tablist" aria-label="Shop sections">' + tabs + '</div>' + err + '<div class="shpane">' + body + '</div></div>';
    b.scrollTop = keep;
    wireShop(b, d);
  }
  // one buy button. First press asks, second press buys. While the server works it says so.
  function buyBtn(key, name, price, bal) {
    if (SH.busy === key) return '<button type="button" class="shbuy" disabled>Getting it…</button>';
    if (SH.confirm === key) return '<div class="shconf"><button type="button" class="shyes" data-yes="' + esc(key) + '">Buy</button><button type="button" class="shno" data-no="1" aria-label="Cancel">✕</button></div>';
    if (bal < price) return '<span class="shneed">' + (price - bal) + ' XP more</span><button type="button" class="shbuy" disabled>' + price + ' pts</button>';   // the "more" text is a small banner (card top / row), never inside the button
    return '<button type="button" class="shbuy" data-buy="' + esc(key) + '">' + price + ' pts</button>';
  }
  function row(icon, name, desc, right, extra) {
    return '<div class="shr"><span class="shi" aria-hidden="true">' + icon + '</span><div class="shm"><b>' + esc(name) + '</b>' + (desc ? '<span class="shd">' + desc + '</span>' : '') + (extra || '') + '</div><div class="sha">' + right + '</div></div>';
  }
  // site unlocks: free once your lifetime points reach the number, or buy early. Sections that open a piece at a time are shown as a ladder.
  var SECT = { explore: ['🧭 Resources: Explore', 'the next 8 resources each time'], typing: ['⌨️ Games: Typing', 'the whole section in one buy'], wordgames: ['🔠 Games: Word Games', 'half of the section at a time (a third once it has 50 or more)'],
    dailygames: ['🗓️ Games: Daily Games', 'a third of the section at a time (a fourth once it has more than 60)'], freetime: ['🎉 Games: Free Time', 'one row of games at a time. Each row costs more than the last.'] };
  function unlockRow(it, bal, earned, label) {
    var have = owns(it.id), pct = it.threshold ? Math.min(100, Math.round(100 * earned / it.threshold)) : 0;
    var how = it.buyOnly ? ' · only for sale' : (have ? '' : ' · free at ' + it.threshold.toLocaleString() + ' total points');
    return row(uic(it.id) || '🔓', label || it.name, esc(it.desc) + how, have ? '<span class="shok">✓ Open</span>' : buyBtn(it.id, it.name, it.price, bal), have || it.buyOnly ? '' : '<div class="lkbar shbar"><i style="width:' + pct + '%"></i></div>');
  }
  function unlocksHtml(bal, earned) {
    var all = cat('unlock').filter(function (it) { return !it.opt || owns(it.id); }).sort(function (a, b) { return (a.buyOnly ? 1e9 : a.threshold) - (b.buyOnly ? 1e9 : b.threshold); }), out = '', shown = {};
    all.forEach(function (it) {
      if (it.part && SECT[it.part]) {
        // a ladder: show the next piece you do not have yet, and how many are open
        if (shown[it.part]) return; shown[it.part] = 1;
        var parts = all.filter(function (x) { return x.part === it.part; }).sort(function (a, b) { return a.n - b.n; }), got = parts.filter(function (x) { return owns(x.id); }).length, nx = parts.filter(function (x) { return !owns(x.id); })[0];
        if (!nx) { out += row(uic(it.id) || '🔓', SECT[it.part][0], 'Everything in this section is open.', '<span class="shok">✓ All open</span>'); return; }
        out += unlockRow(nx, bal, earned, SECT[it.part][0] + ' · part ' + nx.n + ' of ' + parts.length).replace('<span class="shd">', '<span class="shd">Opens ' + esc(SECT[it.part][1]) + '. ' + got + ' of ' + parts.length + ' open. ');
        return;
      }
      out += unlockRow(it, bal, earned);
    });
    return '<p class="lknote">Parts of the site open as your total points grow over the year. Can\'t wait? Buy one early. Some things you will only open if you keep working all year.</p><div class="shrows">' + out + '</div>';
  }
  function spotsBar() {
    var lab = cfg ? cfg.id : '', placed = (prof.place && prof.place[lab]) || {};
    if (!lab) return '';
    return '<div class="shspots"><span class="shd">This lab\'s spots. Pick one, then tap a sticker you own.</span><div class="shslots" role="group" aria-label="Sticker spots on this lab">' + SLOTS.map(function (s, i) {
      var id = placed[s];
      return '<button type="button" class="shslot' + (s === SH.slot ? ' on' : '') + '" data-slot="' + s + '" aria-pressed="' + (s === SH.slot) + '" aria-label="Spot ' + (i + 1) + (id ? ', has ' + esc((stickerInfo(id) || {}).name || 'a sticker') : ', empty') + '">' + (id ? artOf(id) : '<span class="lk-empty">' + (i + 1) + '</span>') + '</button>';
    }).join('') + (placed[SH.slot] ? '<button type="button" class="shno shclr" data-clear="1">Clear spot ' + (SLOTS.indexOf(SH.slot) + 1) + '</button>' : '') + '</div></div>';
  }
  function stickersHtml(bal, memes) {
    if (!window.MMStickers) return '<p class="lknote">The stickers are still loading. Try again in a moment.</p>';
    var cats = memes ? [] : Object.keys(MMStickers.cats).filter(function (k) { return k !== 'm'; });
    var chips = (memes ? '' : ['<button type="button" class="shchip" data-cat="" aria-pressed="' + !SH.cat + '">All</button>'].concat(cats.map(function (k) {
      return '<button type="button" class="shchip" data-cat="' + k + '" aria-pressed="' + (SH.cat === k) + '">' + esc(MMStickers.cats[k]) + '</button>';
    })).join('')) + '<button type="button" class="shchip" data-afford="1" aria-pressed="' + SH.afford + '">💰 I can buy</button>';
    var items = cat('sticker').filter(function (x) {
      var i = stickerInfo(x.id) || {}; if (memes !== (i.cat === 'm')) return false;
      if (!memes && SH.cat && i.cat !== SH.cat) return false;
      return !SH.afford || owns(x.id) || x.price <= bal;
    }).sort(function (a, b) { return a.price - b.price; });
    var grid = items.map(function (it) {
      var have = owns(it.id), i = stickerInfo(it.id) || {}, col = (MMStickers.rar[it.rarity] || {}).col || '#9fb0d8';
      var act = have ? '<button type="button" class="shbuy shput" data-place="' + esc(it.id) + '">Put on spot ' + (SLOTS.indexOf(SH.slot) + 1) + '</button>' : buyBtn(it.id, i.name, it.price, bal);
      return '<div class="sht' + (have ? ' own' : '') + '" style="--rc:' + col + '"><div class="shart">' + artOf(it.id) + '</div><span class="shn">' + esc(i.name || it.name) + '</span><span class="shrar">' + esc((MMStickers.rar[it.rarity] || {}).n || '') + (have ? ' · ✓ yours' : '') + '</span>' + act + '</div>';
    }).join('');
    return (cfg ? spotsBar() : '') + '<div class="shchips">' + chips + '</div>' + (memes ? '<p class="lknote">Animated meme stickers. Legendary ones cost the most.</p>' : '') +
      '<div class="shgrid">' + (grid || '<p class="lknote">Nothing here yet. Keep practicing!</p>') + '</div>';
  }
  function rewardsHtml(bal) {
    var eq = prof.equip || {}, out = '';
    cat('extra').forEach(function (it) {
      var have = owns(it.id), ic = XICON[it.id] || '✨', more = '';
      if (it.id === 'extra:name-color' && have) {
        more = '<div class="shsws">' + PAL.map(function (c, i) { return '<button type="button" class="shsw' + (eq[it.id] === i ? ' on' : '') + '" data-color="' + i + '" style="background:' + c + '" aria-label="Name color ' + (i + 1) + '" aria-pressed="' + (eq[it.id] === i) + '"></button>'; }).join('') + '</div>';
      } else if (it.id === 'extra:pet' && have) {
        var pets = (prof.owned || []).filter(function (x) { return (stickerInfo(x) || {}).cat === 'a'; });
        more = pets.length ? '<div class="shsws">' + pets.map(function (x) { return '<button type="button" class="shpet' + (x === eq[it.id] ? ' on' : '') + '" data-pet="' + esc(x) + '" aria-pressed="' + (x === eq[it.id]) + '" aria-label="' + esc((stickerInfo(x) || {}).name) + '">' + artOf(x) + '</button>'; }).join('') + '<button type="button" class="shpet" data-pet="">None</button></div>' : '<span class="shd">Buy an animal emoji first (😀 Emoji, Animals).</span>';
      } else if (it.id === 'extra:rain' && have) {
        var em = (prof.owned || []).filter(function (x) { var i = stickerInfo(x); return i && !i.gif; });
        more = em.length ? '<div class="shsws">' + em.map(function (x) { return '<button type="button" class="shpet' + (x === eq[it.id] ? ' on' : '') + '" data-rain="' + esc(x) + '" aria-pressed="' + (x === eq[it.id]) + '" aria-label="' + esc((stickerInfo(x) || {}).name) + '">' + artOf(x) + '</button>'; }).join('') + '</div><button type="button" class="lk-link" data-try="1">Try it now</button>' : '<span class="shd">Buy any emoji sticker, then pick it here.</span>';
      } else if (it.id === 'extra:bg' && have) {
        var st = prof.bg || '';
        more = '<span class="shd">' + (st === 'wait' ? '⏳ Waiting for Mr. Miller to OK your picture.' : st === 'ok' ? '✓ Your picture is OK\'d.' : st === 'no' ? 'Mr. Miller did not OK that picture. Try another.' : 'Pick a school-appropriate picture. Mr. Miller sees it before anyone else does.') + '</span>' +
          '<div class="lkrow"><label class="shbuy shup">📷 Upload a picture<input type="file" accept="image/*" data-bgfile="1" hidden></label>' +
          (st === 'ok' ? '<button type="button" class="shno" data-bgon="' + (eq[it.id] === 0 ? '1' : '0') + '">' + (eq[it.id] === 0 ? 'Show it' : 'Hide it') + '</button>' : '') + '</div>';
      } else if (it.id === 'extra:mylink' && have) {
        var ls = prof.ln || '';
        more = '<span class="shd">Paste a link to a picture or GIF (must start with https:// and end in .png, .jpg, .jpeg, .gif or .webp). Mr. Miller OKs it before it shows.</span>' +
          '<span class="shd"><b>' + (ls === 'wait' ? '⏳ Waiting for Mr. Miller' : ls === 'ok' ? '✓ Approved' : ls === 'no' ? 'Not approved, try another' : '') + '</b></span>' +
          (ls === 'ok' ? '<div class="shart">' + artOf('custom:mine') + '</div>' + (cfg ? '<button type="button" class="shbuy shput" data-place="custom:mine">Put on spot ' + (SLOTS.indexOf(SH.slot) + 1) + '</button>' : '') : '') +
          '<div class="lkrow"><input id="shLink" type="url" maxlength="300" placeholder="https://…" aria-label="Link to your picture or GIF"><button type="button" class="shbuy" data-lnsend="1">Send for approval</button></div>';
      }
      if (it.id === 'extra:secret-hint' && have) more = '<div class="shriddle"><b>🗝️ Your riddle</b><span>' + esc(prof.riddle || 'Loading your riddle… close and open the shop again.') + '</span></div>';
      var right = it.stack ? '<span class="shd">You have ' + (prof.freeze || 0) + '</span>' + buyBtn(it.id, it.name, it.price, bal) : have ? '<span class="shok">✓ Yours</span>' : buyBtn(it.id, it.name, it.price, bal);
      out += row(ic, it.name, esc(it.desc), right, more);
    });
    return '<div class="shrows">' + out + '</div>';
  }
  // 🐾 the lab pet: one pet per lab. Adopt an egg, name it, set its accessories out in this lab's habitat.
  var PET_ROWS = [['c', 7, 2], ['r', 7, 2], ['l', 4, 1]];   // picker: 2 rows of common, 2 rows of rare (the second row is the short one), 4 legendary centered
  function catPrice(id, dflt) { var c = (SH.catalog || []).filter(function (x) { return x.id === id; })[0]; return c ? +c.price : dflt; }
  function labPet() { var lp = (prof && prof.lp) || {}; return cfg && lp[cfg.id] && (prof.pets || {})[lp[cfg.id]] ? lp[cfg.id] : ''; }
  function petHtml(bal) {
    if (!window.MMPet) return '<p class="lknote">The pets are still loading. Try again in a moment.</p>';
    var mine = prof.pets || {}, ids = Object.keys(mine), lp = (prof && prof.lp) || {}, act = labPet(), x = act ? mine[act] : null, pd = act ? MMPet.info(act) : null, out = '';
    var free = owns('extra:pet') && !ids.length, labName = cfg ? (LABS[cfg.id] || 'this lab') : 'this lab';
    var elsewhere = function (k) { return Object.keys(lp).filter(function (l) { return lp[l] === k && (!cfg || l !== cfg.id); })[0]; };
    if (x && pd) {
      var pic = x.h ? '<span class="shpetbig">' + MMPet.thumb(act, 88) + '</span>' : '<img src="' + MMPet.egg() + '" alt="" class="shpetbig shegg" style="image-rendering:pixelated">';
      out += '<div class="shpetcard">' + pic + '<div class="shm"><b>' + esc(x.n || pd.name) + '</b><span class="shd">The pet of ' + esc(labName) + '. Each lab has its own pet and its own accessories.</span>' +
        (x.h ? '<span class="shd">' + esc(pd.does) + '. It lives in its habitat on the lab page, next to More practice. Tap it to say hi, or pick it up.</span>' :
          '<span class="shd">' + (x.p >= 1 ? '✨ Your egg is ready! Tap the egg in the pet habitat to hatch it.' : 'Egg ' + Math.round(x.p * 100) + '% ready. Eggs hatch after more points and a day.') + '</span><div class="lkbar shbar"><i style="width:' + Math.round(x.p * 100) + '%"></i></div>') +
        '<div class="lkrow"><input id="shPetName" maxlength="16" placeholder="Name your pet" value="' + esc(x.n || '') + '" aria-label="Pet name"><button type="button" class="shbuy" data-petname="' + esc(act) + '">Save name</button></div>' +
        '<button type="button" class="shno" data-petrelease="' + esc(act) + '">Send it home (empty this lab)</button></div></div>';
      out += '<h3 class="shh">Accessories for ' + esc(labName) + '</h3><p class="shd" style="margin:0 0 6px">Set them out in this lab, then drag them around the habitat. They are only here, not in other labs. They show next to More practice; inside a step only the pet stays.</p><div class="shgrid shaccs">' + MMPet.props.map(function (a) {
        var have = owns('acc:' + a.id), out1 = have && MMPet.propOn(a.id, null, cfg && cfg.id), price = catPrice('acc:' + a.id, a.price);
        return '<div class="sht' + (have ? ' own' : '') + '"><div class="shart">' + MMPet.propThumb(a.id, 48) + '</div><span class="shn">' + esc(a.name) + '</span>' +
          (have ? '<button type="button" class="shbuy shput" data-propon="' + a.id + ':' + (out1 ? 0 : 1) + '">' + (out1 ? 'Put away' : 'Set out here') + '</button>' : buyBtn('acc:' + a.id, a.name, price, bal)) + '</div>';
      }).join('') + '</div>';
      if (MMPet.habitats) {   // 🏞️ scenes: the animal's own home is free, the others are bought once and can be used in any lab
        var homeId = MMPet.homeId(act), curTh = MMPet.habitat(cfg && cfg.id) || homeId;
        out += '<h3 class="shh">Habitat for ' + esc(labName) + '</h3><p class="shd" style="margin:0 0 6px">' + esc(x.n || pd.name) + '\'s home is ' + esc(MMPet.home(act)) + '. Buy another scene to move it somewhere new.</p><div class="shgrid shhabs">' + MMPet.habitats.map(function (h) {
          var own = h.id === homeId || owns('acc:h' + h.id), here = h.id === curTh;
          return '<div class="sht' + (own ? ' own' : '') + '">' + MMPet.mini(h.id) + '<span class="shn">' + esc(h.name) + (h.id === homeId ? ' 🏠' : '') + '</span>' +
            (here ? '<span class="shok">✓ Here now</span>' : own ? '<button type="button" class="shbuy shput" data-habset="' + h.id + '">Use here</button>' : buyBtn('acc:h' + h.id, h.name, catPrice('acc:h' + h.id, 400), bal)) + '</div>';
        }).join('') + '</div>';
      }
      var sets = (SH.catalog || []).filter(function (c) { return c.kind === 'bundle'; });
      if (sets.length) {   // sets: the parts you do not have yet, 25% off (Code.gs works out the same price)
        out += '<h3 class="shh">Sets · save 25%</h3><div class="shrows">' + sets.map(function (b) {
          var need = (b.parts || []).filter(function (id) { return !owns(id); }), cost = Math.round(.75 * need.reduce(function (t, id) { return t + catPrice(id, 0); }, 0));
          var names = (b.parts || []).map(function (id) { var k = id.slice(4), pr = MMPet.prop(k), hb = /^h/.test(k) && MMPet.habitats.filter(function (h) { return 'h' + h.id === k; })[0]; return (owns(id) ? '✓ ' : '') + (pr ? pr.name : hb ? hb.name + ' scene' : k); }).join(' · ');
          var first = (b.parts || []).map(function (id) { return id.slice(4); }).filter(function (k) { return MMPet.prop(k); })[0];
          return row(first ? MMPet.propThumb(first, 32) : '🎁', b.name, esc(names), need.length ? buyBtn(b.id, b.name, cost, bal) : '<span class="shok">✓ Yours</span>');
        }).join('') + '</div>';
      }
    } else if (ids.length && cfg) {
      out += '<p class="lknote"><b>' + esc(labName) + ' has no pet yet.</b> Move one of your pets in, or adopt a new one below.</p>';
    } else out += '<p class="lknote">Adopt a lab pet! It starts as an egg in its habitat, next to More practice, and hatches as you earn points. Then it keeps you company, points out your next step and cheers you on. Each lab gets its own pet.' + (free ? ' <b>You already bought a Lab pet, so your first egg is free.</b>' : '') + '</p>';
    var freeIdle = ids.filter(function (k) { return k !== act; });
    if (freeIdle.length && cfg) out += '<h3 class="shh">Your other pets</h3><p class="shd" style="margin:0 0 6px">Tap one to move it into ' + esc(labName) + '. A pet lives in one lab at a time.</p><div class="shsws">' + freeIdle.map(function (k) { var q = MMPet.info(k) || {}, w = elsewhere(k); return '<button type="button" class="shpet" data-petact="' + esc(k) + '" aria-label="Move ' + esc(mine[k].n || q.name) + ' into this lab' + (w ? ' (now in ' + esc(LABS[w] || w) + ')' : '') + '" title="' + esc(mine[k].n || q.name) + (w ? ' (now in ' + esc(LABS[w] || w) + ')' : '') + '">' + (mine[k].h ? MMPet.thumb(k, 40) : '<img src="' + MMPet.egg() + '" alt="" style="width:100%;height:100%;object-fit:contain;image-rendering:pixelated">') + '</button>'; }).join('') + '</div>';
    var avail = MMPet.pets.filter(function (q) { return !mine[q.id]; }), rar = { c: 'Common', r: 'Rare', l: 'Legendary' };
    out += '<h3 class="shh">' + (ids.length ? 'Adopt another pet' : 'Pick your pet') + '</h3><div class="shpick">' + PET_ROWS.map(function (R) {
      var list = avail.filter(function (q) { return q.r === R[0]; });
      if (!list.length) return '';
      return '<h4 class="shrar2">' + rar[R[0]] + '</h4><div class="shpr ' + R[0] + '" style="--cols:' + R[1] + '">' + list.map(function (q) {
        var col = (window.MMStickers && MMStickers.rar[q.r === 'l' ? 'l' : q.r === 'r' ? 'r' : 'c'] || {}).col || '#9fb0d8', price = free ? 0 : catPrice('pet:' + q.id, q.price);
        return '<div class="sht" style="--rc:' + col + '"><div class="shart">' + MMPet.thumb(q.id, 64) + '</div><span class="shn">' + esc(q.name) + '</span><span class="shd" style="font-size:11px;line-height:1.25">' + esc(q.does) + (MMPet.home ? '<br>🏠 ' + esc(MMPet.home(q.id)) : '') + '</span>' +
          (price ? buyBtn('pet:' + q.id, q.name + ' egg', price, bal) : (SH.confirm === 'pet:' + q.id ? buyBtn('pet:' + q.id, q.name, 0, bal) : '<button type="button" class="shbuy" data-buy="pet:' + q.id + '">Free egg</button>')) + '</div>';
      }).join('') + '</div>';
    }).join('') + '</div>';
    return out;
  }
  function petAct(what, extra, d) {
    return jsonp(Object.assign({ action: 'pet', collection: 'labs', what: what }, extra || {})).then(function (r) { if (r.snap) snapIn(r.snap); if (d && d.open) drawShop(d); return r; }, function (e) { toast(e.message); });
  }
  // pets live only in the labs (not Quiz Lab or Test Lab), one pet per lab
  var NO_PET = ['quiz', 'test', 'arena', 'vibes', 'arcade', 'explorer'];   // every other lab that uses LabKit gets a habitat, whatever its key
  var habT = 0;   // accessory layout: saved on this device (pet.js) and, a moment later, to the account
  function habSave(l, h) { clearTimeout(habT); habT = setTimeout(function () { habT = 0; if (!API || !consented()) return; prof.hab = prof.hab || {}; prof.hab[l] = h; jsonp({ action: 'pet', collection: 'labs', what: 'hab', lab: l, hab: JSON.stringify(h) }).then(function () {}, function () {}); }, 1500); }
  function petSync() {
    if (!window.MMPet || !cfg || !prof) return;
    if (NO_PET.indexOf(cfg.id) >= 0) { MMPet.set(null); return; }
    if (!MMPet.onSave) MMPet.onSave = habSave;
    var sp = labPet(), x = sp ? prof.pets[sp] : null;
    var props = (prof.owned || []).filter(function (id) { return /^acc:/.test(id); }).map(function (id) { return id.slice(4); });
    var seat = !API || !consented() ? null : 1;   // before the account agrees nothing shows
    // friends: this student's hatched pets in other labs, who drop by to visit
    var friends = Object.keys(prof.pets || {}).filter(function (k) { return k !== sp && prof.pets[k].h; }).map(function (k) { var l = Object.keys(prof.lp || {}).filter(function (q) { return prof.lp[q] === k; })[0]; return { sp: k, n: prof.pets[k].n || '', lab: l ? (LABS[l] || '').replace(/^\S+\s/, '') : '' }; });
    MMPet.set(seat ? (x ? { lab: cfg.id, sp: sp, name: x.n, hatched: !!x.h, prog: x.p, props: props, xp: ((prof.labs || {})[cfg.id] || {}).xp || 0, friends: friends } : { lab: cfg.id, sp: '', props: [] }) : null, {
      onHatch: function (sp) { petAct('hatch', { sp: sp }); },
      onOpen: function () { openShop('pet'); }
    });
    if (fitOn) requestAnimationFrame(fitRun);
  }
  function mineHtml() {
    var own = (prof.owned || []).filter(function (x) { return /^sticker:/.test(x) && stickerInfo(x); });
    var open = (prof.owned || []).filter(function (x) { return /^(unlock|extra):/.test(x); }).map(function (x) { var it = (SH.catalog || []).filter(function (c) { return c.id === x; })[0]; return it ? (uic(x) || XICON[x] || '✓') + ' ' + esc(it.name) : ''; }).filter(String);
    if (prof.ln === 'ok' && prof.lu && owns('extra:mylink')) own.unshift('custom:mine');
    return (cfg ? spotsBar() : '') + '<h3 class="shh">Stickers (' + own.length + ')</h3>' + (own.length ? '<div class="shgrid">' + own.map(function (x) {
      return '<div class="sht own"><div class="shart">' + artOf(x) + '</div><span class="shn">' + esc((stickerInfo(x) || {}).name) + '</span>' + (cfg ? '<button type="button" class="shbuy shput" data-place="' + esc(x) + '">Put on spot ' + (SLOTS.indexOf(SH.slot) + 1) + '</button>' : '') + '</div>';
    }).join('') + '</div>' : '<p class="lknote">No stickers yet. Check 😀 Emoji and 🎬 Memes.</p>') +
      '<h3 class="shh">Unlocks and rewards</h3><p class="lknote">' + (open.join(' · ') || 'None yet.') + '</p>';
  }
  // ✋ teacher: pictures students uploaded for their lab background
  function loadBgQueue(d) { jsonp({ action: 'bgq', collection: 'labs' }).then(function (r) { SH.bgq = r.rows || []; drawShop(d); }, function () {}); }
  function approveHtml() {
    if (!SH.bgq) return '<p class="lknote">Loading…</p>';
    if (!SH.bgq.length) return '<p class="lknote">No pictures are waiting.</p>';
    return '<div class="shrows">' + SH.bgq.map(function (x) {
      var k = x.link ? 'data-lnk="1" ' : '';
      return '<div class="shr"><img class="shbgimg" src="' + esc(x.link || x.img) + '" referrerpolicy="no-referrer" alt="' + (x.link ? 'Own sticker link' : 'Picture') + ' from ' + esc(x.name || x.em) + '"><div class="shm"><b>' + esc(x.name || x.em) + '</b><span class="shd">' + esc(x.em) + '</span></div><div class="sha"><button type="button" class="shyes" ' + k + 'data-bgok="' + esc(x.em) + '">OK</button><button type="button" class="shno" ' + k + 'data-bgno="' + esc(x.em) + '">No</button></div></div>';
    }).join('') + '</div>';
  }
  function wireShop(b, d) {
    var on = function (sel, fn) { b.querySelectorAll(sel).forEach(function (x) { x.onclick = function (e) { fn(x, e); }; }); };
    on('[data-retry]', function () { loadCat(d); drawShop(d); });
    on('.shtab', function (x) { SH.tab = x.dataset.tab; SH.confirm = null; drawShop(d); });
    on('[data-buy]', function (x) { SH.confirm = x.dataset.buy; drawShop(d); var y = b.querySelector('.shyes'); if (y) y.focus(); });
    on('[data-yes]', function (x) { doBuy(x.dataset.yes, d); });
    on('[data-habset]', function (x) { var h = x.dataset.habset; MMPet.setHabitat(h === MMPet.homeId(labPet()) ? '' : h, cfg && cfg.id); drawShop(d); });
    on('[data-no]', function () { SH.confirm = null; drawShop(d); });
    on('[data-slot]', function (x) { SH.slot = x.dataset.slot; drawShop(d); });
    on('[data-place]', function (x) { placeSticker(x.dataset.place, d); });
    on('[data-clear]', function () { placeSticker('', d); });
    on('[data-cat]', function (x) { SH.cat = x.dataset.cat; drawShop(d); });
    on('[data-afford]', function () { SH.afford = !SH.afford; drawShop(d); });
    on('[data-color]', function (x) { equipIt('extra:name-color', +x.dataset.color, d); });
    on('[data-pet]', function (x) { equipIt('extra:pet', x.dataset.pet, d); });
    on('[data-rain]', function (x) { equipIt('extra:rain', x.dataset.rain, d, function () { rain(); }); });
    on('[data-try]', function () { rain(); });
    on('[data-bgon]', function (x) { equipIt('extra:bg', x.dataset.bgon, d, function () { applyBg(true); }); });
    on('[data-bgok]', function (x) { bgDecide(x.dataset.bgok, 1, d, x.dataset.lnk); });
    on('[data-bgno]', function (x) { bgDecide(x.dataset.bgno, 0, d, x.dataset.lnk); });
    on('[data-lnsend]', function () { var i = b.querySelector('#shLink'); sendLink(i ? i.value.trim() : '', d); });
    on('[data-petname]', function (x) { var i = b.querySelector('#shPetName'); petAct('name', { sp: x.dataset.petname, name: i ? i.value : '' }, d).then(function () { toast('🐾 Name saved'); }); });
    on('[data-petact]', function (x) { petAct('active', { sp: x.dataset.petact, lab: cfg ? cfg.id : '' }, d); });
    on('[data-petrelease]', function (x) { petAct('release', { sp: x.dataset.petrelease, lab: cfg ? cfg.id : '' }, d); });
    on('[data-propon]', function (x) { var q = x.dataset.propon.split(':'); MMPet.propOn(q[0], q[1] === '1', cfg && cfg.id); petSync(); drawShop(d); });
    var f = b.querySelector('[data-bgfile]'); if (f) f.onchange = function () { if (f.files[0]) uploadBg(f.files[0], d); };
  }
  // Shop taps are instant: the page changes right away and the server catches up in the background.
  // Taps go to the server one at a time, in order (a sticker is bought before it is placed). When the line is empty,
  // the server's answer is the truth; if something was refused, the page reloads this student's real state.
  // busy = the server did nothing, so trying again can never buy twice.
  function tap(params, n) {
    n = n || 0;
    return jsonp(params, 35000).catch(function (e) {
      if (!e.busy || n >= 5) throw e;
      return new Promise(function (r) { setTimeout(r, 1500 * (n + 1) + Math.random() * 1500); }).then(function () { return tap(params, n + 1); });
    });
  }
  var shopQ = Promise.resolve(), shopN = 0, shopResync = false;
  function shopSend(params, d) {
    shopN++;
    shopQ = shopQ.then(function () { return tap(params); }).then(function (r) {
      shopN--;
      if (!shopN && !shopResync) {
        if (r.snap) snapIn(r.snap);
        else if (r.place) { prof.place = r.place; put(PK, JSON.stringify(prof)); renderSlots(); }
        if (d && d.open) drawShop(d);
      }
    }, function (e) {
      shopN--; shopResync = true;
      toast(e.message === 'timed out' || /offline/.test(e.message) ? 'Could not reach the shop. Your points are safe; try again.' : e.message);
    }).then(function () {
      if (!shopN && shopResync) { shopResync = false; serverMe(); if (d && d.open) setTimeout(function () { drawShop(d); }, 2500); }
    });
  }
  function doBuy(id, d) {
    SH.confirm = null;
    var it = (SH.catalog || []).filter(function (x) { return x.id === id; })[0] || { name: id }, si = stickerInfo(id), nm = (si || {}).name || it.name;
    var price = +it.price || 0, parts = it.kind === 'bundle' ? (it.parts || []).filter(function (x) { return !owns(x); }) : null;
    if (parts) { if (!parts.length) { toast('You already have everything in ' + nm + '.'); drawShop(d); return; } price = Math.round(.75 * parts.reduce(function (t, x) { return t + catPrice(x, 0); }, 0)); }   // same as Code.gs buy_
    if (!it.stack && owns(id)) { toast('You already have ' + nm + '.'); drawShop(d); return; }
    if (balance() < price) { toast('Not enough points: ' + nm + ' costs ' + price + ' and you have ' + balance() + '.'); drawShop(d); return; }
    prof.spent = (prof.spent || 0) + price; prof.balance = balance() - price;
    if (it.stack) prof.freeze = (prof.freeze || 0) + 1; else prof.owned = (prof.owned || []).concat(parts || [id]);
    put(PK, JSON.stringify(prof)); drawChip();
    try { window.dispatchEvent(new CustomEvent('mm-unlocks', { detail: prof.owned })); } catch (e) {}
    celebrate('🎉 You got ' + nm + '!');
    shopSend({ action: 'buy', collection: 'labs', id: id, lab: cfg ? cfg.id : '' }, d);
    if (/^pet:/.test(id) && cfg) { prof.lp = Object.assign({}, prof.lp); if (!prof.lp[cfg.id]) prof.lp[cfg.id] = id.slice(4); prof.pets = Object.assign({}, prof.pets); }
    // a new sticker goes straight onto the chosen spot if that spot is empty
    var lab = cfg ? cfg.id : '';
    if (si && lab && !((prof.place || {})[lab] || {})[SH.slot]) placeSticker(id, d); else drawShop(d);
  }
  function placeSticker(id, d) {
    var lab = cfg ? cfg.id : '', slot = SH.slot;
    if (!lab) return;
    prof.place = prof.place || {};
    prof.place[lab] = Object.assign({}, prof.place[lab] || {}); if (id) prof.place[lab][slot] = id; else delete prof.place[lab][slot];
    put(PK, JSON.stringify(prof)); renderSlots();
    if (id) { var nx = SLOTS.filter(function (s) { return !prof.place[lab][s]; })[0]; if (nx) SH.slot = nx; }   // next empty spot is picked for the next sticker
    if (d) drawShop(d);
    shopSend({ action: 'place', collection: 'labs', lab: lab, slot: slot, id: id || '' }, d);
  }
  function equipIt(id, v, d, then) {
    prof.equip = Object.assign({}, prof.equip);
    if (v === '' || v == null) delete prof.equip[id]; else prof.equip[id] = (id === 'extra:name-color' || id === 'extra:bg') ? +v : v;
    put(PK, JSON.stringify(prof)); renderPet();
    if (d) drawShop(d); if (then) then();
    shopSend({ action: 'equip', collection: 'labs', id: id, v: v }, d);
  }
  // the sticker spots sit right beside the lab's title (the Fluency Lab layout), in every lab
  function renderSlots() {
    if (!cfg || !prof || !D.body) return;
    var box = D.getElementById('lkStk');
    if (!box) {
      box = el('div', { id: 'lkStk', class: 'lk-stk', role: 'group', 'aria-label': 'Stickers on this lab' });
      var anchor = D.querySelector('[data-lk-stickers]'), h = D.querySelector('main h1, h1');
      if (anchor) anchor.appendChild(box);
      else if (h) {
        var w = el('div', { class: 'lk-ttl' }), bk = D.querySelector('body>a.back'); h.parentNode.insertBefore(w, h); w.appendChild(h); w.appendChild(box);
        if (bk && h.closest('header.top') && !h.closest('.hrow')) { w.insertBefore(bk, h); R.classList.add('lk-tt'); }   // Map Lab (.hrow) lays out its own header
      }
      else D.body.insertBefore(box, D.body.firstChild);
    }
    var placed = (prof.place && prof.place[cfg.id]) || {};
    box.innerHTML = SLOTS.map(function (s, i) {
      var id = placed[s], nm = id ? ((stickerInfo(id) || {}).name || 'sticker') : '';
      return '<button type="button" class="lk-slot' + (id ? ' has' : '') + '" data-slot="' + s + '" aria-label="Sticker spot ' + (i + 1) + (id ? ': ' + esc(nm) : ': empty. Open the shop') + '">' +
        (id && (id === 'custom:mine' || window.MMStickers) ? artOf(id) : '<span class="lk-empty" aria-hidden="true">+</span>') + '</button>';
    }).join('');
    box.querySelectorAll('.lk-slot').forEach(function (x) { x.onclick = function () { SH.slot = x.dataset.slot; openShop(x.classList.contains('has') ? 'mine' : 'emoji'); }; });
  }
  function renderPet() {
    var b = D.getElementById('lkPet'); if (!b) return;
    var pet = prof && prof.equip ? prof.equip['extra:pet'] : '';
    b.hidden = true; return;   // the old corner pet: the walking lab pet (pet.js) replaced it
    b.hidden = false; b.innerHTML = artOf(pet); b.title = 'Your lab pet: ' + ((stickerInfo(pet) || {}).name || '');
  }
  function petHop() { var b = D.getElementById('lkPet'); if (!b || b.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return; b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); }
  // 🖼️ the lab background: shrunk to 480 px wide on this computer, sent in pieces, OK'd by Mr. Miller
  function uploadBg(file, d) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      URL.revokeObjectURL(url);
      var w = 480, h = Math.round(w * img.height / img.width); if (h > 480) { h = 480; w = Math.round(h * img.width / img.height); }
      var c = D.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
      var q = .7, data = c.toDataURL('image/jpeg', q); while (data.length > 85000 && q > .3) { q -= .1; data = c.toDataURL('image/jpeg', q); }
      var parts = []; for (var i = 0; i < data.length; i += 3000) parts.push(data.slice(i, i + 3000));
      var u = Math.random().toString(36).slice(2, 10); toast('Sending your picture…');
      parts.reduce(function (p, part, i) { return p.then(function () { return jsonp({ action: 'bgup', collection: 'labs', n: parts.length, i: i, u: u, d: part }); }); }, Promise.resolve())
        .then(function (r) { if (r && r.snap) snapIn(r.snap); toast('📨 Sent! Mr. Miller will look at it.'); drawShop(d); }, function (e) { toast(e.message); });
    };
    img.onerror = function () { toast('That file is not a picture.'); };
    img.src = url;
  }
  function bgDecide(em, yes, d, ln) { jsonp({ action: 'bgok', collection: 'labs', em: em, yes: yes, k: ln ? 'ln' : '' }).then(function () { SH.bgq = (SH.bgq || []).filter(function (x) { return x.em !== em || !x.link !== !ln; }); drawShop(d); }, function (e) { toast(e.message); }); }
  // 🔗 own sticker or GIF link: checked here for a friendly message, checked again (and trusted only) on the server
  function sendLink(u, d) {
    if (!/^https:\/\/[^\s"'<>`\\]{4,}$/.test(u) || u.length > 300 || !/\.(png|jpe?g|gif|webp)$/i.test(u)) { toast('The link must start with https:// and end in .png, .jpg, .jpeg, .gif or .webp'); return; }
    jsonp({ action: 'lnup', collection: 'labs', u: u }).then(function (r) { if (r.snap) snapIn(r.snap); toast('📨 Sent! Mr. Miller will look at it.'); if (d.open) drawShop(d); }, function (e) { toast(e.message); });
  }
  var bgShown = '';
  function applyBg(force) {
    var on = prof && prof.bg === 'ok' && owns('extra:bg') && (prof.equip || {})['extra:bg'] !== 0;
    if (!on) { R.style.removeProperty('--lk-bg'); R.classList.remove('lk-has-bg'); bgShown = ''; return; }
    var have = get('mmBgImg');
    if (have && !force) { show(have); return; }
    jsonp({ action: 'mybg', collection: 'labs' }).then(function (r) { if (r.img) { put('mmBgImg', r.img); show(r.img); } }, function () {});
    function show(src) { if (bgShown === src) return; bgShown = src; R.style.setProperty('--lk-bg', 'url("' + src + '")'); R.classList.add('lk-has-bg'); }
  }
  // the 🎨 Look menu is an unlock: until then its button opens the shop
  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('#mmLookBtn') : null;
    if (!b || !prof || unlocked('looks')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    toast('🔒 The Look menu unlocks at ' + UNLOCK_AT['unlock:looks'] + ' points'); openShop('unlocks');
  }, true);

  /* item 47-49: a lab screen fits the window. fitPage(true) shrinks the page just enough (never below 85%, so text stays readable), measured for
     the screen that is showing; fitPage(false) puts everything back. A screen that still does not fit at 85% scrolls: fix its layout. */
  var FIT_MIN = .85, fitOn = false, fitSig = '', fitKey = '', fitMax = 1, fitAt = 0;
  function fitShown(e) { return !!e && e.getClientRects().length > 0; }
  function fitView() {   // one name per screen: the open view and its title, without the counters
    var v = D.querySelector('.view.on'), t = Array.prototype.filter.call(D.querySelectorAll('.stitle'), fitShown)[0];
    return (v ? v.id : '') + '|' + (t ? t.textContent.replace(/\d+/g, '') : '');
  }
  function fitNow() { var m = D.querySelector('main') || D.body; return [fitOn, innerWidth, innerHeight, fitView(), m.offsetHeight, petWants()].join(); }
  function petWants() { return !!(window.MMPet && MMPet.wants && MMPet.wants()); }
  function fitRun() {
    if (fitNow() === fitSig) return;   // a clock tick or a new word of the same size: nothing to do
    if (!fitOn || innerWidth < 700) { R.style.zoom = ''; R.classList.remove('lk-fit', 'lk-steps', 'lk-roomy'); fitSig = fitNow(); fitTell(); return; }   // phones scroll instead: a 60% page makes the top buttons 22px and the text tiny
    var k = fitView(); if (k !== fitKey) { fitKey = k; fitAt = Date.now(); }
    if (D.readyState !== 'complete' || Date.now() - fitAt < 1500) fitMax = 1;   // after a screen has settled its size only goes down, so an answer box opening and closing does not make it jump
    var mo = Array.prototype.slice.call(D.querySelectorAll('details.more')), was = mo.map(function (m) { return m.open; }), hab = mo.some(fitShown) && petWants(), z;
    mo.forEach(function (m) { m.open = false; });   // More practice opens over the page (fitMore), so it never makes the page smaller
    R.classList.add('lk-steps'); R.classList.remove('lk-fit', 'lk-roomy');
    function fits() { return R.scrollHeight <= innerHeight + 1; }
    function shrink() { z = fitMax; R.style.zoom = z; while (!fits() && z > FIT_MIN) { z = Math.max(FIT_MIN, Math.round((z - .02) * 100) / 100); R.style.zoom = z; } return fits(); }
    R.classList.toggle('mm-hab', hab);   // the steps page keeps room for the pet; in steps and games the work comes first and pet.js shows the pet only if it still fits
    if (!shrink() && hab) { R.classList.remove('mm-hab'); shrink(); }
    if (z === 1 && Array.prototype.some.call(D.querySelectorAll('.step'), fitShown)) { R.classList.add('lk-roomy'); if (!fits()) R.classList.remove('lk-roomy'); }
    fitMax = z; if (fits()) R.classList.add('lk-fit');
    mo.forEach(function (m, i) { m.open = was[i]; }); fitMore(); fitSig = fitNow(); fitTell();
  }
  function fitTell() { try { window.dispatchEvent(new Event('lk-fit')); } catch (e) {} }   // pet.js lays its habitat out again
  // More practice opens in place when there is room, or else as a panel over the page, on the side of its button that has more space
  function fitMore() {
    D.querySelectorAll('details.more').forEach(function (m) {
      var b = m.querySelector('.more-body'); if (!b) return;
      m.classList.remove('lk-over', 'lk-up'); b.style.maxHeight = '';
      if (!fitOn || innerWidth < 700 || !m.open || !fitShown(m) || R.scrollHeight <= innerHeight + 1) return;
      var r = m.querySelector('summary').getBoundingClientRect(), up = r.top - 52 > innerHeight - r.bottom, z = parseFloat(R.style.zoom) || 1;
      m.classList.add('lk-over'); m.classList.toggle('lk-up', up);
      b.style.maxHeight = Math.floor(((up ? r.top - 52 : innerHeight - r.bottom) - 14) / z) + 'px';
    });
  }
  function shutMore(e) { D.querySelectorAll('details.more.lk-over[open]').forEach(function (m) { if (e.type === 'keydown') { m.open = false; m.querySelector('summary').focus(); } else if (!m.contains(e.target)) m.open = false; }); }
  D.addEventListener('pointerdown', shutMore, true);
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !D.querySelector('dialog[open]')) shutMore(e); });
  function fitPage(on) { fitOn = !!on; requestAnimationFrame(function () { requestAnimationFrame(fitRun); }); }
  addEventListener('resize', function () { fitMax = 1; if (fitOn) fitRun(); });
  D.addEventListener('toggle', function (e) { if (e.target.matches && e.target.matches('details.more')) fitMore(); }, true);
  D.addEventListener('DOMContentLoaded', function () {   // feedback that opens under a question, late fonts and pictures: fit again, but only when the height really changed
    var m = D.querySelector('main'); if (m && window.ResizeObserver) new ResizeObserver(function () { if (fitOn) requestAnimationFrame(fitRun); }).observe(m);
  });
  /* ---------- game levels: one Level 1 / 2 / 3 row for every lab game ----------
     How to add it to a game (worked example: gMatch in vocab-lab.html):
       1. Put an empty <div id="mLv"></div> on the game's start screen (or its first line), then LabKit.levels(div, 'match', function (lv) { restart the game }).
          The row draws itself, remembers the choice, shows the best score on each button, and calls you back with 1, 2 or 3 when the student picks another level.
       2. When a round starts, read LabKit.gameLevel('match'): 1, 2 or 3 (2 until the student picks). Level 2 must play exactly like the game did before levels.
          Level 1 is easier (fewer things, more time). Level 3 is harder and adds one new thing, said in plain words on the screen.
       3. When a round ends: var b = LabKit.levelBest('match', score, { unit: 's', low: true }); gives { best, isNew }. low: a smaller score is better (times). Leave out both for points.
          { level: 2 } saves for that level instead of the one being played.
     Keys are per lab, so two labs can both use 'match'. Saved on this computer only (localStorage mmLevels). */
  function lvAll() { try { return JSON.parse(get('mmLevels') || '{}') || {}; } catch (e) { return {}; } }
  function lvKey(k) { return (cfg ? cfg.id : '') + '.' + k; }
  function lvSet(k, f) { var a = lvAll(), g = a[lvKey(k)] = a[lvKey(k)] || {}; f(g); put('mmLevels', JSON.stringify(a)); }
  function gameLevel(k) { var l = +(lvAll()[lvKey(k)] || {}).l; return l >= 1 && l <= 3 ? l : 2; }
  function levelBest(k, n, o) {
    o = o || {}; var lv = o.level || gameLevel(k), r;
    lvSet(k, function (g) {
      g.b = g.b || {}; var was = g.b[lv], isNew = !was || (o.low ? n < was[0] : n > was[0]);
      if (isNew) g.b[lv] = [n, o.unit || '']; r = { best: g.b[lv][0], isNew: isNew };
    });
    return r;
  }
  function levels(host, k, onPick) {
    if (!host) return;
    var b = (lvAll()[lvKey(k)] || {}).b || {}, now = gameLevel(k);
    host.innerHTML = '<div class="lk-lv" role="group" aria-label="Game level">' + [1, 2, 3].map(function (l) { return '<button type="button" data-lv="' + l + '" aria-pressed="' + (l === now) + '">Level ' + l + (b[l] ? '<small>Best ' + esc(b[l][0] + b[l][1]) + '</small>' : '') + '</button>'; }).join('') + '</div>';
    host.onclick = function (e) {
      var x = e.target.closest('[data-lv]'); if (!x) return; e.stopPropagation(); var l = +x.dataset.lv; if (l === gameLevel(k)) return;
      lvSet(k, function (g) { g.l = l; }); levels(host, k, onPick); var f = host.querySelector('[aria-pressed="true"]'); if (f) f.focus(); if (onPick) onPick(l);
    };
  }
  // item 33: every pop-up window gets a ✕ at the top right, whatever the lab wrote (a lab's own ✕ is kept)
  function addX(d) {
    if (!d || d.querySelector(':scope>.lk-dx,.lkx,.vdx,[data-x]')) return;
    var b = el('button', { type: 'button', class: 'lk-dx', 'aria-label': 'Close this window', title: 'Close' }, '✕'); b.onclick = function () { d.close(); };
    d.insertBefore(b, d.firstChild);
  }
  if (window.HTMLDialogElement) ['showModal', 'show'].forEach(function (m) { var o = HTMLDialogElement.prototype[m]; HTMLDialogElement.prototype[m] = function () { var r = o.apply(this, arguments); try { addX(this); } catch (e) {} return r; }; });
  /* ---------- read aloud: LabKit.say(text, opts) ----------
     A pre-made Kokoro clip when voice/index.json lists one for this text (made by tools/make-voice.py from voice-lines/<lab>.json),
     otherwise the most natural voice installed on the device. Stops any speech in progress, returns a promise that settles when it ends.
     Clips come from this site's GitHub Pages copy, so they also load inside the Google Sites bundle. */
  var VOICE_BASE = /github\.io$/.test(location.hostname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'voice/' : 'https://eclecticenigma.github.io/class-site-public/voice/';
  var voiceIdx = null, voiceAudio = null, voiceDone = null;
  function voiceIndex() {
    if (!voiceIdx) voiceIdx = fetch(VOICE_BASE + 'index.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
    return voiceIdx;
  }
  function voiceClean(s) { return String(s || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{25B6}\u{25BC}]/gu, '').replace(/\s+/g, ' ').trim(); }
  function voiceHash(s) { var h = 0x811c9dc5; for (var c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); }   // FNV-1a, same as tools/make-voice.py
  function bestVoice() {
    var vs = (window.speechSynthesis && speechSynthesis.getVoices() || []).filter(function (v) { return /^en/i.test(v.lang); });
    function score(v) { var s = 0; if (/google us english/i.test(v.name)) s += 20; if (/natural|enhanced|premium/i.test(v.name)) s += 8; if (/google/i.test(v.name)) s += 5; if (/^en[-_]US$/i.test(v.lang)) s += 3; if (/samantha|ava|allison|aria|jenny|zira/i.test(v.name)) s += 2; if (!v.localService) s += 1; return s; }
    return vs.sort(function (a, b) { return score(b) - score(a); })[0] || null;
  }
  function sayStop() {
    if (voiceAudio) { try { voiceAudio.pause(); } catch (e) {} voiceAudio = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (voiceDone) { var d = voiceDone; voiceDone = null; d(); }
  }
  function say(text, opts) {
    opts = opts || {}; sayStop();
    var t = voiceClean(text); if (!t) return Promise.resolve();
    return new Promise(function (resolve) {
      var fin = function () { if (voiceDone === fin) voiceDone = null; resolve(); }; voiceDone = fin;
      function web() {
        if (!window.speechSynthesis) return fin();
        var u = new SpeechSynthesisUtterance(t), v = bestVoice(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
        u.rate = opts.rate || 0.95; u.onend = u.onerror = fin; speechSynthesis.speak(u);
      }
      voiceIndex().then(function (ix) {
        if (voiceDone !== fin) return;   // stopped or replaced while the index loaded
        var f = ix[voiceHash(t)]; if (!f) return web();
        var a = new Audio(VOICE_BASE + f); voiceAudio = a;
        a.onended = fin; a.onerror = function () { if (voiceAudio === a) { voiceAudio = null; web(); } };
        a.play().catch(function () { if (voiceAudio === a) { voiceAudio = null; web(); } });
      });
    });
  }
  /* ---------- start ---------- */
  loadProf();
  R.dataset.view = 'student';
  if (teacher) { R.classList.add('lk-is-teacher'); R.dataset.view = get('mmView') || 'teacher'; }
  function start() { topButtons(); setView(R.dataset.view); setCloud(cloud); renderPet(); }
  if (D.body) start(); else D.addEventListener('DOMContentLoaded', start);
  addEventListener('visibilitychange', function () {
    if (D.visibilityState === 'hidden') { if (timer) { clearTimeout(timer); pushLab(); } evFlush(true); }   // leaving the tab or closing the page: send what waits (beacon)
    else if (labDirty || evList().length) retryNow();
  });
  addEventListener('pagehide', function () { evFlush(true); });
  addEventListener('online', function () { if (cloud !== 'ok') retryNow(); });
  addEventListener('storage', function (e) { if (e.key === PK && e.newValue) { try { prof = mergeProf(prof, JSON.parse(e.newValue)); drawChip(); } catch (x) {} } });

  // a lab's first-time tour: once per lab per student (also remembered in the profile); cfg.onTour starts downloads while it runs
  function labTour(force) {
    if (!cfg || !cfg.tour) return; var k = 'lab.' + cfg.id;
    if (!force && ((prof.labs || {})[cfg.id] || {}).xp > 0 && !(prof.tours || {})[k]) { prof.tours = prof.tours || {}; prof.tours[k] = 1; MMTour.mark(k); saveProf(); } // XP here means the student has used this lab before: no tour
    if (!force && MMTour.seen(k) && !(prof.tours || {})[k]) { prof.tours[k] = 1; saveProf(); } // seen on this computer before tours were saved to the account
    if (!force && (MMTour.seen(k) || (prof.tours || {})[k])) { if (cfg.onTour) try { cfg.onTour(); } catch (e) {} return; }
    MMTour.run(typeof cfg.tour === 'function' ? cfg.tour() : cfg.tour, { key: k, onDone: function () { prof.tours = prof.tours || {}; prof.tours[k] = 1; saveProf(); } });
    if (cfg.onTour) try { cfg.onTour(); } catch (e) {}
  }
  // a step's or game's first-time tour: once per student per key; waits a moment so the view has drawn
  // "Show the tour again" also replays every step and game tour the next time it opens
  function resetStepTours() {
    var pre = 'lab.' + (cfg && cfg.id) + '.';
    try { Object.keys(localStorage).forEach(function (x) { if (x.indexOf('mmTour.' + pre) === 0) localStorage.removeItem(x); }); } catch (e) {}
    Object.keys(prof.tours || {}).forEach(function (x) { if (x.indexOf(pre) === 0) delete prof.tours[x]; }); saveProf();
  }
  function tourOnce(k, steps) {
    k = 'lab.' + (cfg && cfg.id) + '.' + k;
    if (MMTour.seen(k) || (prof.tours || {})[k]) return;
    var tries = 0;
    setTimeout(function go() { // another tour is open: wait for it to close (up to 2 minutes)
      if (MMTour.active() || !synced || !consented() || D.getElementById('lkAgree')) { if (++tries < 240) setTimeout(go, 500); return; }
      if (MMTour.seen(k) && !(prof.tours || {})[k]) { prof.tours[k] = 1; saveProf(); }
      if (MMTour.seen(k) || (prof.tours || {})[k]) return; MMTour.run(typeof steps === 'function' ? steps() : steps, { key: k, doneText: 'Got it', onDone: function () { prof.tours = prof.tours || {}; prof.tours[k] = 1; saveProf(); } });
    }, 400);
  }

  /* ---------- consent: once per account, before any lab works, the student agrees to how progress is saved ----------
     Raise CONSENT_V when the wording or what is saved changes: everyone is asked again. Nothing is saved to the account until they agree. */
  var CONSENT_V = 1;
  function consented() { return teacher || ((prof.consent || {}).v || 0) >= CONSENT_V; }
  function askConsent(done) {
    if (consented()) { done(); return; }
    var st = el('style'); st.textContent = '#lkAgree{position:fixed;inset:0;z-index:2147483000;background:rgba(10,12,40,.92);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;font-family:Lexend,Arial,sans-serif}' +
      '#lkAgree .bx{background:var(--card,#fff);color:var(--ink,#1c1f5a);max-width:620px;width:100%;border-radius:18px;padding:22px 22px 18px;box-shadow:0 20px 60px rgba(0,0,0,.5);max-height:calc(100vh - 32px);display:flex;flex-direction:column}' +
      '#lkAgree h2{margin:0 0 4px;font-size:22px}#lkAgree .sub{margin:0 0 10px;font-size:14px;opacity:.85}' +
      '#lkAgree .tos{flex:1 1 auto;min-height:140px;max-height:min(46vh,380px);overflow:auto;border:2px solid var(--line,#5b60b8);border-radius:12px;padding:12px 16px;background:var(--field,rgba(255,255,255,.06));font-size:14.5px;line-height:1.5}' +
      '#lkAgree .tos:focus-visible{outline:3px solid var(--gold,#FFD36B);outline-offset:2px}#lkAgree .tos h3{margin:14px 0 4px;font-size:15px}#lkAgree .tos h3:first-child{margin-top:0}#lkAgree .tos p{margin:4px 0}' +
      '#lkAgree .row{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-top:14px}#lkAgree button{min-height:46px;padding:10px 22px;border-radius:12px;border:0;font:700 16px Lexend,Arial,sans-serif;cursor:pointer}' +
      '#lkAgree .ok{background:#2e7d32;color:#fff}#lkAgree .ok:disabled{opacity:.45;cursor:not-allowed}#lkAgree .hint{font-size:13.5px;opacity:.9}#lkAgree small{display:block;opacity:.8;margin-top:10px;font-size:13px}';
    var w = el('div', { id: 'lkAgree', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lkAgreeH', 'aria-describedby': 'lkAgreeS' });
    // one set of terms for everyone: read to the bottom, then Accept. There is no opt-out; the Labs are part of class.
    w.innerHTML = '<div class="bx"><h2 id="lkAgreeH">Lab Terms of Use</h2><p class="sub" id="lkAgreeS">Please read all of this. Scroll to the bottom to turn on the Accept button.</p>' +
      '<div class="tos" id="lkTos" tabindex="0" role="region" aria-label="Terms of use. Scroll to the end.">' +
      '<h3>1. What these are</h3><p>The Labs (Vocab, Fluency, Morphology, Math Facts, Grammar and the others) are practice tools Mr. Miller uses in class. They give you points (XP), levels, streaks, badges, stickers and a lab pet for the work you do.</p>' +
      '<h3>2. What is saved</h3><p>Your XP, points you spend, streak, badges, answers, written sentences, lab progress, your stickers and your lab pet. Voice recordings in Fluency Lab are <b>never</b> saved to your account: they stay on this computer.</p>' +
      '<h3>3. Where it is saved</h3><p>In this browser and in your <b>school Google account</b> (@students.gdoe.net), so your work follows you to any school computer. Nothing is saved outside your school account.</p>' +
      '<h3>4. Who can see it</h3><p>You and Mr. Miller. He uses it for class: grades, support and helping you grow. It is never sold, shared with other companies or used for ads.</p>' +
      '<h3>5. The class Leaderboard</h3><p>Your first name and last initial, your level and your points show on the class Leaderboard so classmates can see who is working hard. Nobody else sees your email.</p>' +
      '<h3>6. Microphone (Fluency Lab only)</h3><p>When you read aloud in Fluency Lab the lab may use your microphone. Chrome checks your reading through Google\'s school speech service. Recordings stay on this computer. If you would rather not, you can mark your reading by tapping.</p>' +
      '<h3>7. Fair play</h3><p>Points come only from real work. The Labs check timing and effort. Trying to cheat or trick them (scripts, fast clicking, sharing answers) earns nothing and Mr. Miller will see it. Be kind in everything you write: it is part of your class record.</p>' +
      '<h3>8. Points and rewards</h3><p>Points are for class fun only. They have no money value and they cannot be traded or sold. Prices and rewards can change during the year. Your pet and stickers belong to the lab where you put them.</p>' +
      '<h3>9. Deleting your information</h3><p>Ask Mr. Miller any time and he will erase it. Parents and guardians can ask too.</p>' +
      '<h3>10. Changes</h3><p>If these terms change, you will be asked to read them again. You can find the Leaderboard and microphone switches later in ⚙️.</p>' +
      '<p><b>By pressing Accept I say that I have read these terms, that I agree to them, and that my school account may store my Lab work as described.</b></p></div>' +
      '<div class="row"><button class="ok" id="lkAOk" disabled>Accept</button><span class="hint" id="lkAHint" role="status">Scroll to the end of the terms to turn this on.</span></div>' +
      '<small>Questions? Ask Mr. Miller or a parent or guardian.</small></div>';
    var tos = w.querySelector('#lkTos'), ok = w.querySelector('#lkAOk'), hint = w.querySelector('#lkAHint');
    function atEnd() { if (tos.scrollTop + tos.clientHeight >= tos.scrollHeight - 6) { ok.disabled = false; hint.textContent = '✓ You reached the end. You can accept now.'; } }
    tos.addEventListener('scroll', atEnd); setTimeout(atEnd, 80);
    ok.onclick = function () {
      if (ok.disabled) return;
      prof.consent = { v: CONSENT_V, t: Date.now(), cloud: true, board: true, mic: true };
      saveProf(); w.remove(); st.remove();
      if (cfg) { changed(); petSync(); } done();
    };
    D.head.appendChild(st); D.body.appendChild(w); setTimeout(function () { tos.focus(); }, 50);
  }
  window.LabKit = {
    tourOnce: tourOnce,
    work: function (stepOrPrompt, text, opt) { var pt = /\(part (\d+) of \d+\)\s*$/.exec(String(stepOrPrompt || '')); if (!(opt && opt.count === false)) tallyPiece(text, !!pt && +pt[1] > 1); lwAdd(stepOrPrompt, text); },   // opt.count false: a note for his record, not a piece of writing (Typing Lab's sitting summary)
      // free text a lab wants in Mr. Miller's Lab Work record (typed boxes are captured by themselves)
    init: function (o) {
      cfg = o || {};
      closeIfOff(); onlyGate();
      if (GT.g) D.head.appendChild(el('style', {}, 'a.back{display:none!important}'));   // inside a goal session the lab's own "← Tools" link would leave it: Goals Lab's Back and Finish do that
      // local testing only (the site embeds bundle these three files): load them in order so the Shop, stickers and pet work from localhost
      if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !window.MMPet) ['stickers.js', 'pet-art.js', 'pet.js'].reduce(function (p, src) { return p.then(function () { return new Promise(function (ok) { var sc = D.createElement('script'); sc.src = src; sc.onload = sc.onerror = ok; D.head.appendChild(sc); }); }); }, Promise.resolve()).then(function () { renderSlots(); petSync(); });
      // the page already asked the account when the student arrived (mmProfOk, within 12 hours), or this tour is seen and consent is on record:
      // no waiting. A seen tour opens the lab at once; an unseen one starts right away (the tour dims the page itself). Sync runs in the background.
      var ok = +(get('mmProfOk') || 0), known = ok && Date.now() - ok < 432e5;
      var fast = known || (consented() && (!o || !o.tour || MMTour.seen('lab.' + o.id) || (prof.tours || {})['lab.' + o.id]));
      setTimeout(function () { renderSlots(); renderPet(); petSync(); }, 0);
      var local = null; try { local = JSON.parse(get('mmLab.' + cfg.id) || 'null'); } catch (e) {}
      RES = cfg.resumeGet && local && local.r || null;   // before load: the lab's own save() during load would otherwise overwrite it
      if (local && local.d != null && cfg.load) { try { cfg.load(local.d); } catch (e) {} }
      if (!prof.labs[cfg.id]) prof.labs[cfg.id] = { xp: 0 };
      resStart();
      // otherwise the page is usable at once, and the tour waits for this account's profile (or 6 s offline), so a tour seen on another computer stays seen
      if (fast) { synced = true; askConsent(function () { labTour(false); }); pullAll(false).catch(function () {}); return window.LabKit; }
      Promise.race([pullAll(false), new Promise(function (r) { setTimeout(r, 6000); })]).catch(function () {}).then(function () { synced = true; askConsent(function () { setTimeout(function () { labTour(false); }, 300); }); });
      return window.LabKit;
    },
    say: say, stopSay: sayStop,
    reward: reward, xp: xp, badge: badge, hint: hint, hintsLeft: function () { return hints; }, showMe: showMe,
    miss: miss, hit: hit, locked: locked, fitPage: fitPage, levels: levels, gameLevel: gameLevel, levelBest: levelBest, confetti: confetti, rain: rain, group: function () { usesGroup = true; return group(); }, placed: placed, groupPreview: function () { return groupPrev; }, focus: focus, setGroupPreview: setGroupPreview, groupPeek: groupPeek,
    stepDone: stepDone, labDone: labDone, stepName: stepName, packet: packet, packetDone: packetDone, wrong: function () { hbWrong(); tally(false); }, right: function () { hbRight(); tally(true); epoch++; fastN = 0; },   // a right answer a lab does not pay (a retry round): still starts the guessing count again
     labOff: function (id) { var o = CFG.labs && CFG.labs[id]; return !!(o && o.off); },   // a lab Mr. Miller hid in the Labs editor (Goals Lab leaves it out of a goal's default labs)
     tally: tally, tallyRead: tallyRead, tallyPiece: tallyPiece, goalAuto: goalAuto, goal: function () { return GT.g; },   // 🎯 first-try counter (see GT): silent unless a goal session is open
     setStep: function (n) { HB.st = String(n || '').slice(0, 50); },
    owns: owns, unlocked: unlocked, unlocks: unlocks, balance: balance, openShop: openShop,
    keys: keys, toks: toks, focusFirst: focusFirst, saveView: saveView, restoreView: restoreView,
    changed: changed, resume: { tick: resTick, active: function () { return RES; } }, view: view, isTeacher: function () { return teacher; }, setTeacher: setTeacher,
    toast: toast, celebrate: celebrate, profile: function () { return prof; }, level: level, streak: streak,
    openGear: openGear, openProgress: openProgress, tour: labTour, pulled: function () { return pulled; }, api: jsonp, consented: consented, askConsent: askConsent, saveNow: function () { return act('save'); }, sound: sound, sub: sub
  };
})();
