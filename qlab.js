/* QLab: the shared app behind ⚔️ Quiz Lab (kind 'quiz') and 📝 Test Lab (kind 'test').
   Students: list, take, score, ability group. Teacher: generator (week / standards / pre-post), leveled and scaffolded versions,
   bank, rubric, answer key, print, shuffle, publish, results, ability groups, CSV.
   Standards: every question carries a Common Core code (std); each attempt is scored per standard and turned into the 4-3-2-1 rubric level (accuracy 90/75/60, same as standards-rubrics.js).
   Teacher tabs: Standards presets (one click per standard), Standards results, Settings (collection stdcfg: active standards, how often, sizes).
   Server: Code.gs quiz_ (qlist qget qcheck qsubmit qdue qmine qscore mygroup) + stdresults. ?mock keeps everything in this browser for testing. */
var QLab = (function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = QGen.esc, LV = QGen.LEVELS, KIND = 'quiz';
  var MOCK = /[?&]mock\b/.test(location.search), STUDENT = /[?&]student\b/.test(location.search);
  var quizzes = [], mine = {}, cur = null, at = 0, ans = [], checked = [], t0 = 0, sid = '', tick = null, edit = null, prefs = { last: '' }, myGroup = null;
  var asT = null; /* teacher or not when the list last loaded: live, the backend says 'teacher' after the page has loaded */
  var keys = {}, results = [], groups = {}, roster = [], gen = null, resQ = null, cfg = null, allQ = [], stdRows = null;
  var GNAME = { A: 'Foundations', B: 'Building', C: 'On level', D: 'Extending' }, GNUM = { A: 1, B: 2, C: 3, D: 4 }; /* A-D stay the saved keys; students and teacher see 1-4 */

  /* ---------- ability level: same rule as the printed pretest scanner (levels.py) ---------- */
  function strandOf(std) { var m = /^(RL|RI|L|W)\.\d+\.(\d+)/.exec(std || ''); return m ? (m[1] === 'L' ? 'L' + m[2] : m[1]) : ''; }
  function strandLevel(rs) { // rs: [[part, correct]]
    var by = { A: [], B: [], C: [], D: [] }; rs.forEach(function (x) { by[x[0]].push(x[1]); });
    var present = 'ABCD'.split('').filter(function (p) { return by[p].length; }); if (!present.length) return null;
    var ok = {}, some = {}; present.forEach(function (p) { ok[p] = by[p].filter(Boolean).length / by[p].length >= 2 / 3 - 1e-9; some[p] = by[p].some(Boolean); });
    var top = 0; present.forEach(function (p) { if (ok[p]) top = Math.max(top, 'ABCD'.indexOf(p) + 1); });
    if (top === 4) {
      var all = rs.every(function (x) { return x[1]; }), tot = rs.filter(function (x) { return x[1]; }).length / rs.length;
      if (all && by.D.length >= 2) return 4; if (by.D.every(Boolean) && tot >= 0.9) return 3.5; return 3;
    }
    var base = [1, 1, 1.5, 2][top], nxt = 'ABCD'.charAt(top); if (top >= 1 && some[nxt]) base += 0.5; return base;
  }
  function groupOf(qs, right) {
    var by = {}; qs.forEach(function (q, i) { var s = strandOf(q.std); if (s && q.part) (by[s] = by[s] || []).push([q.part, !!right[i]]); });
    var lv = {}, hasD = {}, sum = 0, n = 0, any = Object.keys(by).some(function (s) { return by[s].some(function (x) { return x[0] === 'D'; }); });
    Object.keys(by).forEach(function (s) { var l = strandLevel(by[s]); if (l == null) return; lv[s] = l; hasD[s] = by[s].some(function (x) { return x[0] === 'D'; }); });
    Object.keys(lv).forEach(function (s) { if (hasD[s] || !any) { sum += lv[s]; n++; } }); // strands with no grade-level (Part D) question are shown but not counted: they cannot reach a high level
    if (!n) return null; var avg = sum / n;
    return { g: avg < 1.75 ? 'A' : avg < 2.75 ? 'B' : avg < 3.5 ? 'C' : 'D', level: Math.round(avg * 100) / 100, by: lv };
  }

  /* ---------- backend (or ?mock: a fake one in this browser) ---------- */
  var mdb = function () { try { return JSON.parse(localStorage.getItem('quizMock2') || 'null') || { q: {}, k: {}, r: {}, g: {}, a: {}, c: {} }; } catch (e) { return { q: {}, k: {}, r: {}, g: {}, a: {}, c: {} }; } };
  var norm = function (x) { return String(x == null ? '' : x).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); };
  function okAns(q, k, a) {
    if (!k || q.type === 'write') return null;
    if (a == null || a === '') return false; // blank or timed out: unanswered = wrong (Number(null) is 0, which would match key 0 = A)
    if (q.type === 'short') return k.k.some(function (x) { return norm(x) !== '' && norm(x) === norm(a); }); // a blank key entry never matches
    if (q.type === 'multi') return (a || []).map(Number).sort().join() === k.k.map(Number).sort().join();
    if (q.type === 'tf') return String(a) === String(k.k);
    return Number(a) === Number(k.k);
  }
  /* tries: quiz 3, test (Test Lab, or mode test) 2, placement 1; the highest score counts and a lower retake never lowers anything */
  var QUIZ_TRIES = 3, TEST_TRIES = 2;
  function maxTries(q) { return q.kind === 'placement' ? 1 : q.lab === 'test' || q.mode === 'test' ? TEST_TRIES : QUIZ_TRIES; } // same rule as quizMax_ in backend/Code.gs
  function keepTry(prev, rec, qs, sid) { // mock only: same as quizKeep_ in backend/Code.gs (higher score/total wins, a tie keeps the earlier; each standard at its best; writing never lost)
    var won = !prev || rec.score / Math.max(1, rec.total) > prev.score / Math.max(1, prev.total), k = Object.assign({}, won ? rec : prev, { tries: rec.tries, sid: sid });
    if (!prev) return { rec: k, won: true };
    var by = {}; (prev.stds && prev.stds.length ? prev.stds : QGen.scoreStds(qs, prev.right || [])).concat(rec.stds || []).forEach(function (x) { if (!by[x.std] || x.pct > by[x.std].pct) by[x.std] = x; });
    k.stds = Object.keys(by).sort().map(function (c) { return by[c]; });
    k.ans = (k.ans || []).slice(); k.ws = (prev.ws || []).slice(); k.wold = (prev.wold || []).slice();
    qs.forEach(function (q, i) {
      if (q.type !== 'write') return;
      var a = String(rec.ans[i] || ''), o = String((prev.ans || [])[i] || ''), s = k.ws[i] == null ? null : k.ws[i], w = k.wold[i];
      if (!a.trim() || a.trim() === o.trim()) { k.ans[i] = o; return; }
      k.ans[i] = a; k.ws[i] = null;
      if (o.trim()) k.wold[i] = (Array.isArray(w) ? w : w ? [w] : []).concat([{ a: o, s: s }]);
    });
    return { rec: k, won: won };
  }
  function wolds(r, i) { var w = (r.wold || [])[i]; return Array.isArray(w) ? w : w ? [w] : []; } // earlier writing for question i: [{ a, s }]
  /* the deal (same code as quizDeal_ in backend/Code.gs; tests/fresh-tries.test.js checks they match): one pool item for each of the quiz's n questions.
     A single question: an unused item with the same slot. A passage block: a whole passage whose items have the same slots, else the quiz's own block.
     Least recently seen first (seen = { item id: time }, never seen = 0), ties at random (rnd). */
  function dealPool(pl, n, seen, rnd) {
    var it = pl.it, used = {}, out = [], pi = function (j) { return typeof it[j][0].passage === 'number' ? it[j][0].passage : -1; };
    var age = function (js) { return Math.max.apply(null, js.map(function (j) { return seen[it[j][3]] || 0; })); }, sig = function (js) { return js.map(function (j) { return it[j][2]; }).sort().join('\n'); };
    var best = function (c) { return c.map(function (js) { return [js, age(js), rnd()]; }).sort(function (a, b) { return a[1] - b[1] || a[2] - b[2]; })[0]; };
    for (var i = 0; i < n;) {
      var p = pi(i), c = [], js = [];
      if (p < 0) { it.forEach(function (x, j) { if (pi(j) < 0 && x[2] === it[i][2] && !used[j]) c.push([j]); }); js = c.length ? best(c)[0] : [i]; i++; }
      else {
        var len = 0, by = {}; while (i + len < n && pi(i + len) === p) len++;
        var mine = []; for (var m = i; m < i + len; m++) mine.push(m);
        it.forEach(function (x, j) { if (pi(j) >= 0 && !used[j]) (by[pi(j)] = by[pi(j)] || []).push(j); });
        Object.keys(by).forEach(function (k) { if (sig(by[k]) === sig(mine)) c.push(by[k]); });
        js = c.length ? best(c)[0] : mine; i += len;
      }
      js.forEach(function (j) { used[j] = 1; out.push(j); });
    }
    return out;
  }
  function poolQ(pl, j) { var q = JSON.parse(JSON.stringify(pl.it[j][0])); if (typeof q.passage === 'number') q.passage = pl.ps[q.passage]; return q; }
  function poolOk(pl, quiz, key) { // the pool still matches the quiz as published (an edit after publishing keeps the quiz fixed)
    var n = (quiz.qs || []).length; return !!(pl && pl.it && pl.it.length > n && JSON.stringify(pl.it.slice(0, n).map(function (_, j) { return poolQ(pl, j); })) === JSON.stringify(quiz.qs) && JSON.stringify(pl.it.slice(0, n).map(function (x) { return x[1]; })) === JSON.stringify(key));
  }
  function mock(p) {
    var db = mdb(), put = function () { localStorage.setItem('quizMock2', JSON.stringify(db)); }, r = { ok: true }, col = p.collection, me = 'me';
    var meta = function (id) { var q = JSON.parse(db.q[id]); return { id: id, title: q.title, mode: q.mode, status: q.status, due: q.due, time: q.time, n: q.qs.length, lab: q.lab, kind: q.kind, level: q.level, periods: q.periods, read: q.read, grade: q.grade, base: q.base }; };
    var myg = db.g[me] ? JSON.parse(db.g[me]).g : '', vis = function (q) { return !q.level || q.level === (myg || 'C') || LabKit.isTeacher(); };
    var mdeal = function (qq, make) { // ?mock: the server's deal (Code.gs quizDealt_), students only
      db.p = db.p || {}; db.d = db.d || {}; db.s = db.s || {}; if (LabKit.isTeacher() || !db.p[p.quiz]) return null;
      var pl = JSON.parse(db.p[p.quiz]); if (!poolOk(pl, qq, JSON.parse(db.k[p.quiz]))) return null;
      var was2 = db.r[p.quiz + '|' + me] && JSON.parse(db.r[p.quiz + '|' + me]), used2 = was2 ? was2.tries || 1 : 0, d = db.d[p.quiz + '|' + me] && JSON.parse(db.d[p.quiz + '|' + me]);
      if (d && !(d.ids && d.qi.length === qq.qs.length && d.ids.join('\n') === d.qi.map(function (j) { return (pl.it[j] || [])[3]; }).join('\n'))) d = null; // rebuilt since this deal
      if (!(d && (d.n === used2 + 1 || (!make && d.n === used2)))) {
        if (!make) return null;
        var seen = JSON.parse(db.s[me] || '{}'), now = Date.now(); d = { n: used2 + 1, qi: dealPool(pl, qq.qs.length, seen, Math.random), t: now }; d.ids = d.qi.map(function (j) { return pl.it[j][3]; });
        d.qi.forEach(function (j) { seen[pl.it[j][3]] = now; }); db.s[me] = JSON.stringify(seen); db.d[p.quiz + '|' + me] = JSON.stringify(d); put();
      }
      return { qi: d.qi, qs: d.qi.map(function (j) { return poolQ(pl, j); }), key: d.qi.map(function (j) { return pl.it[j][1]; }) };
    };
    if (p.action === 'qbank') return LabKit.isTeacher() ? Promise.resolve({ ok: true, bank: QGen.mockBank() }) : Promise.reject(new Error('Teacher account only.')); // made-up bank, never the real one
    if (p.action === 'list' && col === 'quizzes') r.rows = Object.keys(db.q).map(function (id) { return { id: id, data: db.q[id] }; });
    else if (p.action === 'list' && col === 'quizkeys') r.rows = Object.keys(db.k).map(function (id) { return { id: id, data: db.k[id] }; });
    else if (p.action === 'list' && col === 'quizres') r.rows = Object.keys(db.r).map(function (id) { return { id: id, data: db.r[id] }; });
    else if (p.action === 'list' && col === 'agroup') r.rows = Object.keys(db.g).map(function (id) { return { id: id, data: db.g[id] }; });
    else if (p.action === 'list' && col === 'arcade') r.rows = Object.keys(db.a).map(function (id) { return { id: id, data: db.a[id] }; });
    else if (p.action === 'list' && col === 'stdcfg') r.rows = Object.keys(db.c || {}).map(function (id) { return { id: id, data: db.c[id] }; });
    else if (p.action === 'list' && col === 'labs') r.rows = Object.keys(db.l || {}).map(function (id) { return { id: id, data: db.l[id] }; });
    else if (p.action === 'list') r.rows = [];
    else if (p.action === 'save') { db.c = db.c || {}; db.l = db.l || {}; db.p = db.p || {}; var tgt = { quizzes: db.q, quizkeys: db.k, quizpool: db.p, agroup: db.g, arcade: db.a, stdcfg: db.c, labs: db.l }[col]; if (tgt) { tgt[p.id] = p.data; put(); } }
    else if (p.action === 'del') { if (col === 'arcade') delete db.a[p.id]; else { delete db.q[p.id]; delete db.k[p.id]; } put(); }
    else if (p.action === 'qlist') r.quizzes = Object.keys(db.q).filter(function (id) { return vis(JSON.parse(db.q[id])); }).map(meta);
    else if (p.action === 'qget') { var qq = JSON.parse(db.q[p.quiz]), was = db.r[p.quiz + '|' + me] && JSON.parse(db.r[p.quiz + '|' + me]); if (was && !LabKit.isTeacher() && (was.tries || 1) >= maxTries(qq)) return Promise.reject(new Error('You have used all your tries. Your highest score counts.')); r.quiz = Object.assign({ id: p.quiz }, qq); var dl = mdeal(qq, true); if (dl) { r.quiz.qs = dl.qs; r.quiz.dealt = true; } }
    else if (p.action === 'mygroup') r.group = db.g[me] ? JSON.parse(db.g[me]) : null;
    else if (p.action === 'qmine') { r.done = {}; Object.keys(db.r).forEach(function (id) { r.done[id.split('|')[0]] = JSON.parse(db.r[id]); }); }
    else if (p.action === 'qdue') r.tests = Object.keys(db.q).filter(function (id) { var q = JSON.parse(db.q[id]); return q.mode === 'test' && q.status !== 'closed' && !db.r[id + '|' + me] && vis(q); }).map(meta);
    else if (p.action === 'stdresults') {
      r.rows = []; Object.keys(db.r).forEach(function (id) { var i = id.lastIndexOf('|'), qid = id.slice(0, i), em = id.slice(i + 1), q = db.q[qid] && JSON.parse(db.q[qid]), rec = JSON.parse(db.r[id]); if (!q || q.kind === 'placement') return;
        (rec.stds && rec.stds.length ? rec.stds : QGen.scoreStds(q.qs, rec.right || [])).forEach(function (x) { r.rows.push({ who: em, name: em === 'me' ? 'Test Student' : '', period: '', quiz: qid, title: q.title, lab: q.lab, mode: q.mode, t: rec.t, qn: q.qs.length, std: x.std, c: x.c, n: x.n, pct: x.pct, level: x.level }); }); });
    }
    else if (p.action === 'drive') r.order = ['1st', '2nd', '3rd', '4th', '5th'];
    else if (p.action === 'qscore') { var id = p.quiz + '|' + p.who, rec = JSON.parse(db.r[id]); rec.ws = JSON.parse(p.ws); db.r[id] = JSON.stringify(rec); put(); }
    else {
      var q = JSON.parse(db.q[p.quiz]), k = JSON.parse(db.k[p.quiz]), dl = mdeal(q, false); if (dl) { q = Object.assign({}, q, { qs: dl.qs }); k = dl.key; }
      if (p.action === 'qcheck') { var i = +p.q; r.right = okAns(q.qs[i], k[i], JSON.parse(p.a)); r.k = k[i].k; r.why = k[i].why; }
      else {
        var a = JSON.parse(p.ans), right = q.qs.map(function (x, i) { return okAns(x, k[i], a[i]); }), gradable = right.filter(function (x) { return x !== null; });
        var prev = db.r[p.quiz + '|' + me] && JSON.parse(db.r[p.quiz + '|' + me]), T = LabKit.isTeacher(), max = maxTries(q), sid2 = String(p.sid || ''), used = prev ? prev.tries || 1 : 0;
        var rec2 = { stds: q.kind === 'placement' ? [] : QGen.scoreStds(q.qs, right), score: gradable.filter(Boolean).length, total: gradable.length, right: right, ans: a, secs: +p.secs, t: new Date().toISOString(), tries: used + 1 }; if (dl) rec2.qi = dl.qi;
        var now = { score: rec2.score, total: rec2.total, right: right, stds: rec2.stds };
        var out = function (kp, nw, already) { var left = T ? max : Math.max(0, max - (kp.tries || 1)); r.score = kp.score; r.total = kp.total; r.right = kp.right; r.already = already; r.stds = kp.stds && kp.stds.length ? kp.stds : q.kind === 'placement' ? [] : QGen.scoreStds(q.qs, kp.right || []); r.tries = kp.tries || 1; r.max = max; r.left = left; r.now = nw; r.key = q.mode !== 'test' || (q.showKey && (!left || T)) ? k : null; return Promise.resolve(r); };
        if (!T && prev && sid2 && prev.sid === sid2) return out(prev, prev.last || { score: prev.score, total: prev.total, right: prev.right, stds: prev.stds }, false); // same try sent again: count nothing, show that try's saved result (never a grade of the answers sent now)
        if (!T && used >= max) return out(prev, null, true); // no tries left: save nothing
        var kk = keepTry(prev, rec2, q.qs, sid2), keep = kk.rec; keep.last = now;
        db.r[p.quiz + '|' + me] = JSON.stringify(keep);
        if (q.kind === 'placement' && kk.won) { var g = groupOf(q.qs, right); if (g) { g.src = p.quiz; g.t = rec2.t; db.g[me] = JSON.stringify(g); r.group = g; } }
        put(); return out(keep, now, false); // score/total/right/stds = the saved highest try; now = this try
      }
    }
    return Promise.resolve(r);
  }
  function api(p) { return MOCK ? mock(p) : LabKit.api(p); }

  /* ---------- shell ---------- */
  var CSS = '[hidden]{display:none!important}main{max-width:none;margin:-4px auto 0;padding:0 16px 48px}h1{margin:0 0 6px;font-size:1.6rem}h2{font-size:1.3rem;margin:0 0 10px}h2:focus{outline:none}.card{padding:18px 20px;margin:12px 0;border-radius:18px}a.back{display:inline-block;margin:12px 16px;color:var(--accent-ink)}.xl{display:flex;flex-wrap:wrap;gap:8px 16px;margin:0 0 6px}.xl a{color:var(--accent-ink);font-weight:600}.row{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;margin:8px 0}.small{font-size:.9rem}' +
    '.steps{list-style:none;margin:12px 0;padding:0}.step{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;background:var(--field);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:10px 0}.stepNum{width:38px;height:38px;flex:0 0 38px;display:grid;place-items:center;border-radius:50%;background:var(--accent);color:#fff;font-weight:700}.step.done .stepNum{background:var(--ok)}.stepBody{flex:1 1 220px;min-width:0}.test .stepNum{background:#d9822b}' +
    '.bar{height:10px;background:var(--field);border:1px solid var(--line);border-radius:99px;overflow:hidden;margin:8px 0 14px}.bar i{display:block;height:100%;background:var(--accent);width:0;transition:width .3s}.qtext{font-size:1.25rem;line-height:1.45;margin:6px 0 14px;white-space:pre-wrap}.passage{white-space:pre-wrap;line-height:1.5;padding:12px 14px;margin:6px 0 10px;background:var(--field);border:1px solid var(--line);border-radius:14px;max-height:45vh;overflow:auto;overflow-wrap:anywhere}.choices{display:grid;gap:10px}.choices button{text-align:left;min-height:52px;padding:12px 16px;font-size:1.05rem;border-radius:14px}.choices button.pick{outline:3px solid var(--accent)}.choices button.right{background:var(--ok);color:#fff;border-color:var(--ok)}.choices button.wrong{background:#c0392b;color:#fff;border-color:#c0392b}' +
    'input[type=text],input[type=date],input[type=number],textarea,select{font:inherit;padding:10px 12px;background:var(--field);color:var(--ink);border:1px solid var(--line);border-radius:12px;box-sizing:border-box;max-width:100%}input.wide,textarea{width:100%}.fb{margin:14px 0;padding:12px 14px;border-radius:14px;border:1px solid var(--line);font-size:1.05rem}.fb.ok{border-color:var(--ok)}.fb.no{border-color:#c0392b}.big{font:700 2.4rem Comfortaa,Lexend,sans-serif;margin:6px 0}' +
    '.qed{border:1px solid var(--line);border-radius:14px;padding:12px;margin:10px 0;background:var(--field)}.qed .ch{display:flex;gap:8px;align-items:center;margin:6px 0}.qed .ch input[type=text]{flex:1}table{width:100%;border-collapse:collapse;font-size:.95rem}th,td{text-align:left;padding:8px 6px;border-bottom:1px solid var(--line);vertical-align:top}.tbl{overflow-x:auto}.ia{display:grid;grid-template-columns:auto 1fr auto;gap:6px 10px;align-items:center}.timer{font-weight:700;font-variant-numeric:tabular-nums}' +
    '.pill{display:inline-block;padding:2px 10px;border-radius:99px;font-size:.8rem;font-weight:700;background:var(--field);border:1px solid var(--line)}.pill.t{background:#d9822b;color:#fff;border-color:#d9822b}.pill.g{background:var(--accent);color:#fff;border-color:var(--accent)}' +
    '.tabs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.tabs button{border-radius:99px;padding:8px 16px}.tabs button[aria-selected=true]{background:var(--accent);color:#fff;border-color:var(--accent)}.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px 14px}.grid2 label{display:flex;flex-direction:column;gap:3px;font-size:.9rem}.chips{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px}.chip{padding:6px 12px;border-radius:99px;background:var(--field);border:1px solid var(--line);font-size:.95rem}' +
    '.acts{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;min-width:0}.acts button{white-space:nowrap}@media(max-width:760px){.tests thead{display:none}.tests tr,.tests td{display:block}.tests td{border:0;padding:3px 0}.tests tr{border-bottom:1px solid var(--line);padding:10px 0}.tests td[data-l]{display:inline-block;margin-right:14px}.tests td[data-l]::before{content:attr(data-l);margin-right:4px;color:var(--muted)}.tests .acts{justify-content:flex-start;margin-top:6px}}.tbl{overflow-x:auto;max-width:100%}' +
    '.tag{font-size:.75rem;padding:1px 8px;border-radius:99px;background:var(--field);border:1px solid var(--line);color:var(--muted)}.bank{max-height:420px;overflow:auto;border:1px solid var(--line);border-radius:12px}.bank label{display:flex;gap:10px;padding:8px 10px;border-bottom:1px solid var(--line);align-items:flex-start}.mod{display:flex;gap:14px;flex-wrap:wrap;margin:6px 0}' +
    '.lvl{display:inline-block;min-width:2.2em;text-align:center;padding:2px 8px;border-radius:99px;font-weight:700;font-size:.85rem;color:#fff}.lvl.l4{background:#3a7bd5}.lvl.l3{background:#2e7d32}.lvl.l2{background:#d9822b}.lvl.l1{background:#c0392b}.lvl.l0{background:var(--field);color:var(--muted);border:1px solid var(--line)}.sc{border:1px solid var(--line);border-radius:14px;padding:10px 14px;margin:8px 0;background:var(--field)}.sc p{margin:4px 0}' +
    '.spg{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:8px}.spc{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--field);cursor:pointer}.spc.sel{outline:3px solid var(--accent)}.spc.fin{opacity:.75}.spc input{margin-top:4px;width:20px;height:20px}.dots .dot{display:inline-block;min-width:1.6em;text-align:center;margin-right:4px;border-radius:99px;border:1px solid var(--line);font-weight:700;font-size:.8rem}.dots .dot.on{background:var(--accent);color:#fff;border-color:var(--accent)}' +
    '#printArea{display:none}@media print{body>*:not(#printArea){display:none!important}#printArea{display:block!important;color:#000;background:#fff;font:12pt/1.45 Georgia,serif;padding:0}#printArea .pg{page-break-after:always;padding:0}#printArea .pg:last-child{page-break-after:auto}#printArea h1{font-size:18pt;margin:0 0 4px}#printArea .hd{display:flex;justify-content:space-between;border-bottom:2px solid #000;margin-bottom:10px;padding-bottom:4px}#printArea .q{margin:0 0 12px;break-inside:avoid}#printArea .ln{border-bottom:1px solid #000;height:24px}#printArea table{width:100%;border-collapse:collapse}#printArea th,#printArea td{border:1px solid #000;padding:4px 6px;font-size:10pt}#printArea .k{font-weight:700;text-decoration:underline}#printArea .wb{border:1px solid #000;padding:6px;margin:8px 0}}' +
    '.choices button:disabled{opacity:.75}.choices button.right:disabled,.choices button.wrong:disabled{opacity:1}.choices button.right::before{content:"✓ "}.choices button.wrong::before{content:"✗ "}.choices button.right{background:#1e7f4a;border-color:#1e7f4a}summary{cursor:pointer;min-height:44px;display:flex;align-items:center}#review ol{margin:4px 0 12px}' +
    '.sent{font-size:1.3rem;line-height:1.6;margin:4px 0 12px;overflow-wrap:anywhere}.tapS button{min-height:44px;min-width:44px;padding:2px 6px;margin:2px 0;font:inherit;border-radius:10px;border:2px solid transparent;background:transparent;box-shadow:none}.tapS button:hover{border-color:var(--line)}.tapS button.pick{background:var(--accent);border-color:var(--accent);color:#fff}.tapS button.right{background:#1e7f4a;border-color:#1e7f4a;color:#fff}.tapS button.wrong{background:#c0392b;border-color:#c0392b;color:#fff}.tapS button:disabled{opacity:1}' +
    '.plc{line-height:2.5}.plc .ck{white-space:nowrap}.plc .gap{position:relative;display:inline-block;vertical-align:-.12em;min-height:0;min-width:.85em;height:1.1em;line-height:1.1em;padding:0;margin:0 2px;border:0;border-radius:6px;background:color-mix(in srgb,var(--accent) 16%,transparent);color:var(--accent-ink);font:inherit;font-weight:800;box-shadow:none}.plc .gap::after{content:"";position:absolute;inset:-12px -13px}.plc .gap.on{background:transparent;min-width:0;margin:0;z-index:1}.plc .gap.close{padding-right:.3em}.plc .gap.open{padding-left:.3em}.plc .gap:disabled{opacity:1}.plc .gap.right{color:var(--ok);text-decoration:underline 3px}.plc .gap.wrong{color:#c0392b;text-decoration:line-through 3px}' +
    '.tray{gap:10px}.chipb{min-width:52px;min-height:48px;font-size:1.15rem;touch-action:none;user-select:none;-webkit-user-select:none}.chipb.mark{font-size:1.5rem;font-weight:800}.chipb.pick{background:var(--accent);border-color:var(--accent);color:#fff}.chipb.right{background:#1e7f4a;border-color:#1e7f4a;color:#fff}.chipb.wrong{background:#c0392b;border-color:#c0392b;color:#fff}.chipb:disabled{opacity:.75}.chipb.right:disabled,.chipb.wrong:disabled{opacity:1}' +
    '.slot{display:inline-block;min-width:5em;min-height:44px;margin:2px 4px;padding:2px 10px;border:0;border-bottom:3px solid var(--accent);border-radius:8px 8px 0 0;background:var(--field);color:var(--ink);font:inherit;font-weight:800;box-shadow:none;vertical-align:baseline}.slot:disabled{opacity:1}.slot.over,.plc .gap.over,.plc .gap:hover{background:color-mix(in srgb,var(--accent) 35%,transparent)}.slot.over,.plc .gap.over{outline:3px solid var(--accent)}.ghost{position:fixed;z-index:1000;pointer-events:none;transform:translate(-50%,-60%);box-shadow:0 6px 18px rgb(0 0 0/.3)}.dragging{opacity:.4}@media(prefers-reduced-motion:reduce){.chipb,.slot,.plc .gap,.tapS button{transition:none}}';

  function buildShell() {
    var test = KIND === 'test';
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    document.title = test ? '📝 Test Lab' : '⚔️ Quiz Lab';
    var m = document.createElement('div');
    m.innerHTML = '<a class="back" href="index.html">← Tools</a><main>' +
      '<h1>' + (test ? '📝 Test Lab' : '⚔️ Quiz Lab') + '</h1><p class="muted">' + (test ? 'Build and assign tests, by standard or by week. Students see only the tests you assign them. Leveled and scaffolded versions, writing tasks with rubrics. A student can take each test 2 times, and the highest score counts.' : 'Build and assign quizzes, by standard or by week. Students see only the quizzes you assign them. Leveled and scaffolded versions. A student can take a quiz 3 times and a test 2 times, and the highest score counts.') + '</p>' +
      '<div class="xl"><a href="assignment-tracker.html">📋 Progress tracker</a><a href="leaderboard.html">Leaderboard</a></div>' +
      '<section class="card" id="home" aria-labelledby="hHome"><h2 id="hHome" tabindex="-1">Assigned to you</h2><div id="grp"></div><div id="mystd"></div><p class="muted" id="status" aria-live="polite">Loading…</p><ol class="steps" id="list"></ol></section>' +
      '<section class="card" id="take" hidden aria-labelledby="hTake"><div class="row" style="justify-content:space-between"><h2 id="hTake" tabindex="-1"></h2><span class="timer" id="clock"></span></div><div class="muted small" id="tnote"></div><div class="bar" aria-hidden="true"><i id="prog"></i></div><div class="muted small" id="qnum"></div><div class="passage" id="qpass" hidden></div><div class="qtext" id="qtext"></div><div class="row" id="qtools"></div><div id="qans"></div><div id="fb" aria-live="polite"></div><div class="row"><button type="button" id="prev">← Back</button><button type="button" class="primary" id="next">Next →</button><button type="button" id="quit">Leave</button></div></section>' +
      '<section class="card" id="done" hidden aria-labelledby="hDone"><h2 id="hDone" tabindex="-1">Done!</h2><div class="big" id="score"></div><p id="scoreNote"></p><p id="best"></p><div id="gnote"></div><div id="stdnote"></div><div id="review"></div><div class="row"><button type="button" class="primary" id="back2">Back to my list</button></div></section>' +
      '<section class="card lk-teacher" id="teach" aria-labelledby="hTeach"><h2 id="hTeach">🧑‍🏫 Teacher tools</h2><div class="tabs" role="tablist" id="tabs"></div><div id="pane"></div></section>' +
      '<section class="card lk-teacher" id="edit" hidden aria-labelledby="hEdit"><h2 id="hEdit" tabindex="-1">Edit</h2><div id="editBody"></div></section>' +
      '<section class="card lk-teacher" id="res" hidden aria-labelledby="hRes"><h2 id="hRes" tabindex="-1">Results</h2><div id="resBody"></div><div class="row"><button type="button" id="csv">⬇ CSV</button><button type="button" id="resBack">← Back</button></div></section>' +
      '</main><div id="printArea"></div>';
    while (m.firstChild) document.body.appendChild(m.firstChild);
  }

  /* ---------- standards: names, rubric text, level chips ---------- */
  var SD = function () { return (window.MMStandards && MMStandards.STANDARDS) || {}; };
  var SNAME = { 0: 'No evidence yet', 1: 'Just starting', 2: 'Getting there', 3: 'Proficient', 3.5: 'Proficient, every question right', 4: 'Exceeds' }; // student words; the teacher screens keep LNAME
  var LNAME = { 0: 'No evidence yet', 1: 'Needs Support', 2: 'Approaching Proficiency', 3: 'Proficient', 3.5: 'Proficient (every question right)', 4: 'Exceeds Standard' };   // 3.5 = the most a quiz or test gives from semester 2 on (MMStandards.quizLevel2)
  var SEM2 = function () { return !!(window.MMStandards && MMStandards.sem2On && MMStandards.sem2On()); };
  function stdCan(code) { var s = SD()[code]; return s ? s.can : ''; }
  function lvl(l) { return '<span class="lvl l' + Math.floor(l || 0) + '">' + (l || '–') + '</span>'; }
  function rubricText(code, level) { // the rubric sentence for this level, from standards-rubrics.js (bands text removed: a quiz is scored on accuracy alone)
    var r = window.MMStandards ? MMStandards.rubricFor(code).filter(function (x) { return x.level === Math.floor(level); })[0] : null;
    return r ? r.text.replace(/, in the lab's regular work/, '').replace(/ (Top evidence band|Evidence in the \w+ band)[^.]*\./, '').replace(/ and $/, '') : ({ 4: 'Shows the skill accurately, on harder items too.', 3: 'Shows the skill accurately with only a few errors.', 2: 'Shows the skill on familiar items with several errors.', 1: 'Is beginning to show the skill. Needs support.' })[level];
  }
  function slvl(x) { return x.n < 3 ? 'First look' : x.level + ' · ' + SNAME[x.level]; } // fewer than 3 questions is too few to name a level
  function stdCards(stds) { // for the student: each standard, strongest first, and what the level means
    if (!stds || !stds.length) return '';
    return '<details class="sc"><summary><b>🎯 Your standards</b></summary><p class="muted small">' + (SEM2() ? 'Levels: 3.5 every question right (the most a quiz can give), 3 Proficient (75 to 99%), 2 Getting there (60 to 74%), 1 Just starting (under 60%). A 4 needs a piece of writing Mr. Miller scores a 4.' : 'Levels: 4 Exceeds (90%+), 3 Proficient (75–89%), 2 Getting there (60–74%), 1 Just starting (under 60%).') + '</p>' + stds.slice().sort(function (x, y) { return y.pct - x.pct; }).map(function (x) {
      return '<div class="sc"><p><span class="chip">' + slvl(x) + '</span> <b>' + esc(x.std) + '</b> <span class="muted small">' + x.c + ' of ' + x.n + ' right' + (x.n < 3 ? ' · only ' + x.n + ' question' + (x.n > 1 ? 's' : '') + ' so far' : '') + '</span></p>' + (stdCan(x.std) ? '<p class="small">' + esc(stdCan(x.std)) + '</p>' : '') + (x.n < 3 ? '' : '<p class="small">' + esc(x.level === 1 ? 'You are beginning to show this skill. More practice will help it grow.' : rubricText(x.std, x.level)) + '</p>') + '</div>';
    }).join('') + '</details>';
  }
  function wentWell(stds, n) { // the first thing a student reads: the strongest standard of this try, then one next step
    var L = (stds || []).slice().sort(function (x, y) { return y.pct - x.pct || y.n - x.n; }), top = L[0], low = L.slice().sort(function (x, y) { return (y.n - y.c) - (x.n - x.c); })[0]; // low = the most misses, so one missed question does not outrank five
    var name = function (x) { return '<b>' + esc(x.std) + '</b>' + (stdCan(x.std) ? ': ' + esc(stdCan(x.std)) : ''); };
    var good = top && top.c ? '<div class="fb ok"><b>⭐ Your strongest skill</b><div>' + name(top) + ' <span class="muted small">(' + top.c + ' of ' + top.n + ' right)</span></div></div>' : '';
    var next = low && low.c < low.n ? '<div class="fb"><b>👉 Next step</b><div>Practice ' + name(low) + '</div></div>' : !L.length && n.score < n.total ? '<div class="fb"><b>👉 Next step</b><div>Read the questions under “Try these again.”</div></div>' : '';
    return good + next;
  }
  function latestByStd(rows) { // newest saved result per standard (rows from stdresults)
    var by = {}; rows.forEach(function (r) { var o = by[r.std]; if (!o || String(r.t) > String(o.t)) by[r.std] = r; }); return by;
  }
  function drawMyStd() {
    api({ action: 'stdresults' }).then(function (r) {
      var by = latestByStd(r.rows || []), ks = Object.keys(by).sort();
      $('mystd').innerHTML = ks.length ? '<p><b>🎯 My standards</b> ' + ks.map(function (k) { return '<span class="chip" title="' + esc(stdCan(k)) + '">' + esc(k) + ' · ' + slvl(by[k]) + '</span>'; }).join(' ') + '</p>' : '';
    }, function () {});
  }

  /* teacher picker: each standard (e.g. L.6.1) with its substandards (L.6.1a...) under it; ticking the standard ticks all of its substandards */
  function stdTree(S, g) {
    var by = {}, order = [];
    S.forEach(function (x) { var m = /^(.*\d)([a-z])$/.exec(x.std), par = m ? m[1] : x.std; if (!by[par]) { by[par] = []; order.push(par); } by[par].push(x); });
    return order.map(function (par) {
      var kids = by[par], whole = kids.filter(function (k) { return k.std === par; })[0], subs = kids.filter(function (k) { return k.std !== par; });
      var one = function (k, sub) { return '<label class="' + (sub ? 'sub' : '') + '" style="' + (sub ? 'margin-left:22px' : '') + '"><input type="checkbox" data-s="' + esc(k.std) + '"' + (g.stds.indexOf(k.std) >= 0 ? ' checked' : '') + '> <b>' + esc(sub ? k.std.replace(/^(.*\d)([a-z])$/, '$1.$2') : k.std) + '</b> <span class="tag">' + esc(QGen.data.skills[k.skill] || k.skill) + '</span> <span class="muted small">' + k.n + ' questions · grades ' + Object.keys(k.grades).join(', ') + '</span></label>'; };
      if (!subs.length) return one(kids[0], false);
      return '<div class="stdgrp"><label><input type="checkbox" data-par="' + esc(par) + '"> <b>All of ' + esc(par) + '</b> <span class="muted small">' + subs.length + ' substandard' + (subs.length > 1 ? 's' : '') + '</span></label>' + (whole ? one(whole, true) : '') + subs.map(function (k) { return one(k, true); }).join('') + '</div>';
    }).join('');
  }
  /* ---------- student ---------- */
  function mine_lab(q) { return KIND === 'test' ? q.lab === 'test' : q.lab !== 'test'; }
  function load() {
    var isT = LabKit.isTeacher(); asT = isT; var fresh = false;
    if (isT && !roster.length) api({ action: 'drive', collection: 'roster' }).then(function (r) { roster = r.order || []; }, function () {});
    var listP = api({ action: isT ? 'list' : 'qlist', collection: 'quizzes' }), tp = isT ? fetchT() : Promise.resolve(null); // everything starts at once
    var setQ = function (r0) { quizzes = isT ? r0.rows.map(function (x) { var q = JSON.parse(x.data); q.id = x.id; q.n = (q.qs || []).length; return q; }) : r0.quizzes; allQ = quizzes; quizzes = quizzes.filter(mine_lab); };
    if (isT) { try { localStorage.removeItem(TKEY()); } catch (e) {} } // older pages kept answer keys and results here; now they stay in memory only
    $('status').textContent = 'Loading…';
    return Promise.all([listP, api({ action: 'qmine' }).catch(function () { return { done: {} }; }), isT ? Promise.resolve({}) : api({ action: 'mygroup' }).catch(function () { return {}; }), tp]).then(function (r) {
      mine = r[1].done || {}; myGroup = r[2].group || null;
      setQ(r[0]); if (isT) applyT(r[3]);
      drawList(); if (isT) drawTeacher(); else drawMyStd();
    }, function (e) { $('status').textContent = '⚠ Could not load (' + e.message + '). Make sure you are signed in to your @students.gdoe.net account.'; });
  }
  function open_() { var isT = LabKit.isTeacher(); return quizzes.filter(function (q) { return q.status !== 'closed' && (!isT || !STUDENT || true); }); }
  function drawList() {
    var test = KIND === 'test';
    var tests = open_().filter(function (q) { return q.mode === 'test'; }), prac = open_().filter(function (q) { return q.mode !== 'test'; });
    var todo = tests.filter(function (q) { return !mine[q.id]; });
    $('grp').innerHTML = myGroup && !LabKit.isTeacher() ? '<p><span class="pill g">Your level: ' + GNUM[myGroup.g] + ' · ' + esc(GNAME[myGroup.g] || '') + '</span> <span class="muted small">Your routine assignments match this level.</span></p>' : '';
    $('status').textContent = todo.length ? '📝 You have ' + todo.length + ' ' + (test ? 'assessment' : 'test') + (todo.length > 1 ? 's' : '') + ' to finish. Start with the first one. You can take each test up to 2 times, and your highest score counts.' : prac.length ? (test ? 'Pick a check-in. You can take each one up to 2 times, and your highest score counts.' : 'Pick a practice quiz. You can take each one up to 3 times, and your highest score counts.') : 'Nothing assigned right now. Mr. Miller will assign your next one.';
    var n = 0;
    $('list').innerHTML = tests.concat(prac).map(function (q) {
      var d = mine[q.id], isTest = q.mode === 'test', did = !!d, place = q.kind === 'placement', mx = maxTries(q), used = did ? d.tries || 1 : 0;
      return '<li class="step' + (did ? ' done' : '') + (isTest ? ' test' : '') + '"><span class="stepNum" aria-hidden="true">' + (did ? '✓' : ++n) + '</span><div class="stepBody"><b>' + esc(q.title) + '</b> ' +
        (isTest ? '<span class="pill t">' + (test ? 'Test' : 'Test') + '</span>' : '<span class="pill">' + (test ? 'Check-in' : 'Practice') + '</span>') + (q.level ? ' <span class="pill g">' + esc(q.level) + '</span>' : '') +
        '<div class="muted small">' + q.n + ' questions' + (q.time ? ' · ' + q.time + ' min' : '') + (q.due ? ' · due ' + esc(q.due) : '') + (did ? ' · ' + (place ? 'handed in: ' + d.score + '/' + d.total : 'best: ' + d.score + '/' + d.total + ' · ' + used + ' of ' + mx + ' tries used' + (used >= mx ? ' · No tries left' : '')) : '') + '</div></div>' +
        (did && (place || used >= mx) ? '' : '<button type="button" class="' + (did ? '' : 'primary') + '" data-q="' + esc(q.id) + '">' + (did ? 'Try again' : 'Start') + '</button>') + '</li>';
    }).join('');
    $('list').querySelectorAll('button[data-q]').forEach(function (b) { b.onclick = function () { start(b.getAttribute('data-q')); }; });
    var want = null; try { want = localStorage.getItem('mmQuizOpen'); localStorage.removeItem('mmQuizOpen'); } catch (e) {}
    if (want && quizzes.some(function (q) { return q.id === want; }) && !mine[want] && !LabKit.isTeacher()) start(want);
  }
  function show(id) { ['home', 'take', 'done', 'teach', 'edit', 'res'].forEach(function (s) { $(s).hidden = s !== id && !(id === 'home' && s === 'teach' && LabKit.isTeacher()); }); var h = $(id).querySelector('h2'); if (h) h.focus(); }
  /* every try gets its own order of questions and choices (answers stay by original index). Pure: rnd() gives [0,1), last = the previous try's { qo, co } or null.
     qo = question order (position -> original index); co[i] = choice order of original question i, or null (not shuffled).
     Kept together: questions with the same passage (q.passage, or the same text before the first blank line) and a question that points to the one above.
     A question that names another by number ("question 2") keeps the whole order fixed. True/False never moves, nor do the words and gaps of a tap or place question; "All/None of the above" stays last; choices that name letters are not shuffled.
     A retake differs from the last try: another question order with another first question, and each question with 3+ choices gets another choice order. */
  var ALLNONE = /^\s*(all|none|both|neither)\s+of\s+(the\s+above|these|those|them|the\s+(choices|answers|options))\b/i, LETTERS = /\b(?:[Cc]hoices?|[Oo]ptions?|[Aa]nswers?)\s+[A-F]\b|\b[A-F]\s*(?:,|and|or|&)\s*[A-F]\b/, QNUM = /\S\s+(?:questions?|items?)\s+#?\d+\b/i, QPREV = /\b(question|item|passage|story|text) above\b|\b(previous|last|preceding) (question|item)\b/i;
  function orderFor(qs, last, rnd) {
    var n = qs.length, blocks = [], fixed = qs.some(function (q) { return QNUM.test(q.t || ''); });
    var lead = function (q) { return q.passage || (/\n\s*\n/.test(q.t || '') ? q.t.split(/\n\s*\n/)[0] : ''); };
    qs.forEach(function (q, i) { var L = lead(q); if (i && ((L && L === lead(qs[i - 1])) || QPREV.test(q.t || ''))) blocks[blocks.length - 1].push(i); else blocks.push([i]); });
    var mix = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
    var same = function (a, b) { return !!b && a.join() === b.join(); }, lq = last && last.qo && last.qo.length === n ? last.qo : null, qo, t = 0;
    do { qo = [].concat.apply([], fixed ? blocks : mix(blocks)); } while (!fixed && blocks.length > 1 && lq && (same(qo, lq) || qo[0] === lq[0]) && ++t < 200);
    var co = qs.map(function (q, i) {
      var ch = q.type !== 'tf' && q.ui !== 'tap' && q.ui !== 'place' && q.choices; if (!ch || ch.length < 2 || /^true\|false$/i.test(ch.join('|')) || ch.some(function (c) { return LETTERS.test(String(c)); })) return null;
      var move = [], stay = [], lc = last && last.co && last.co[i] && last.co[i].length === ch.length ? last.co[i] : null, o, k = 0;
      ch.forEach(function (c, j) { (ALLNONE.test(String(c)) ? stay : move).push(j); });
      do { o = mix(move).concat(stay); } while (lc && ch.length >= 3 && move.length >= 2 && same(o, lc) && ++k < 100);
      return o;
    });
    return { qo: qo, co: co };
  }
  function rnd() { try { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; } catch (e) { return Math.random(); } } // real randomness per attempt, so students side by side get different orders
  function ordKey(q) { return tryKey(q).replace('qlabTry_', 'qlabOrd_'); } // the last order this student saw for this quiz
  function start(id) {
    api({ action: 'qget', quiz: id }).then(function (r) {
      cur = r.quiz; cur.id = id; at = 0; ans = cur.qs.map(function () { return null; }); checked = []; t0 = Date.now();
      sid = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); cur.used = mine[id] ? mine[id].tries || 1 : 0; // sid: one id per attempt, so a Hand in sent again after a lost reply is not counted twice
      var mixed = cur.shuffle !== false && cur.kind !== 'placement', last = null, o; // placement tests keep their fixed order (easier to harder)
      if (mixed) { try { last = JSON.parse(localStorage.getItem(ordKey(cur)) || 'null'); } catch (e) {} }
      o = mixed ? orderFor(cur.qs, last, rnd) : { qo: cur.qs.map(function (_, i) { return i; }), co: cur.qs.map(function () { return null; }) }; cur.qo = o.qo; cur.order = o.co;
      var sv = null; if (canKeep(cur)) { try { sv = JSON.parse(localStorage.getItem(tryKey(cur)) || 'null'); } catch (e) {} }
      if (sv && sv.h === QGen.hash(JSON.stringify(cur.qs)) && sv.ans && sv.ans.length === cur.qs.length) { ans = sv.ans; checked = sv.checked || []; cur.order = sv.order || cur.order; cur.qo = sv.qo && sv.qo.length === cur.qs.length ? sv.qo : cur.qo; at = Math.min(+sv.at || 0, cur.qs.length - 1); sid = sv.sid || sid; t0 = sv.t0 && Date.now() - sv.t0 < 216e5 ? sv.t0 : t0; LabKit.toast('Picking up where you left off.'); sv = 1; }
      else if (mixed) { try { localStorage.setItem(ordKey(cur), JSON.stringify(o)); } catch (e) {} }
      $('tnote').textContent = cur.dealt && cur.used && sv !== 1 ? 'New questions this time.' : mixed && cur.used && sv !== 1 ? 'Same questions, new order.' : '';
      $('hTake').textContent = cur.title; show('take'); draw();
      clearInterval(tick); if (cur.time) tick = setInterval(clock, 1000); clock();
    }, function (e) { LabKit.toast('⚠ ' + e.message); });
  }
  /* an open practice attempt is kept in this browser (the right answer shows after each question, so a reload must not give a clean restart). Key: quiz id + student name, so a shared computer never shows another student's work */
  function tryKey(q) { var pr = LabKit.profile() || {}; return 'qlabTry_' + q.id + '_' + (pr.name || '') + (pr.period ? '_' + pr.period : ''); }
  function canKeep(q) { return !LabKit.isTeacher() && (q.mode !== 'test' || !!(LabKit.profile() || {}).name); } // a test is never kept without a name: the next student on a shared iPad would see its answers. The clock (start) runs on for 6 hours, the same as the server's; after that the answers stay and the clock starts again, so a test opened yesterday is not handed in at once
  function saveTry() { if (!cur || !canKeep(cur)) return; try { localStorage.setItem(tryKey(cur), JSON.stringify({ h: QGen.hash(JSON.stringify(cur.qs)), ans: ans, checked: checked, order: cur.order, qo: cur.qo, at: at, sid: sid, t0: t0 })); } catch (e) {} }
  function clearTry(q) { try { localStorage.removeItem(tryKey(q)); } catch (e) {} }
  function clock() {
    if (!cur || !cur.time) { $('clock').textContent = ''; return; }
    var left = cur.time * 60 - Math.floor((Date.now() - t0) / 1000);
    $('clock').textContent = '⏱ ' + Math.max(0, Math.floor(left / 60)) + ':' + ('0' + Math.max(0, left % 60)).slice(-2);
    if (left <= 0) { clearInterval(tick); LabKit.toast('⏱ Time is up. Handing it in.'); handIn(); }
  }
  function say(t) { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t.replace(/_____/g, 'blank')); u.rate = .9; speechSynthesis.speak(u); } catch (e) {} }
  function draw() {
    var qi = cur.qo[at], q = cur.qs[qi], test = cur.mode === 'test', ord = cur.order[qi]; // at = position on screen, qi = original question (answers are kept by qi)
    $('prog').style.width = Math.round(100 * at / cur.qs.length) + '%';
    $('qnum').textContent = 'Question ' + (at + 1) + ' of ' + cur.qs.length + (q.ui === 'place' ? '' : q.type === 'multi' ? ' · pick all that apply' : q.type === 'write' ? ' · writing task' : '');
    $('qpass').hidden = !q.passage; $('qpass').textContent = q.passage || ''; // a passage question shows its passage above it
    $('qtext').textContent = q.t; $('fb').innerHTML = '';
    $('qtools').innerHTML = (q.say ? '<button type="button" class="primary" id="play" aria-label="Listen. Press again to hear it again">▶ Listen</button>' + (window.speechSynthesis ? '' : '<span>“' + esc(q.say) + '”</span>') : '') + (cur.read ? '<button type="button" id="rd" aria-label="Read the question aloud">🔊 Read to me</button>' : ''); // listen: replay as often as needed; no voice on this device = show the words
    if ($('play')) $('play').onclick = function () { LabKit.say(q.say); };
    if ($('rd')) $('rd').onclick = function () { say((q.passage ? q.passage + '. ' : '') + q.t + '. ' + (q.ui === 'tap' || q.ui === 'place' ? q.s : q.ui === 'blank' ? q.s.replace(/_{2,}/, 'blank') + '. ' : '') + (q.choices && q.type !== 'tf' && q.ui !== 'tap' && q.ui !== 'place' ? (ord || q.choices.map(function (_, i) { return i; })).map(function (j, i) { return 'Choice ' + 'ABCDEF'.charAt(i) + ': ' + q.choices[j]; }).join('. ') : '')); };
    var a = ans[qi], lock = !test && checked[qi];
    if (q.ui === 'tap' || q.ui === 'place' || q.ui === 'blank') drawUi(q, qi, a, lock, ord);
    else if (q.type === 'short' || q.type === 'write') {
      var bank = q.wb && q.wb.length ? '<div class="small muted">Word bank:</div><div class="chips">' + q.wb.map(function (w) { return '<span class="chip">' + esc(w) + '</span>'; }).join('') + '</div>' : '';
      $('qans').innerHTML = bank + (q.type === 'write' ? '<textarea class="wide" id="sa" rows="6" maxlength="1500" aria-label="Your writing" placeholder="Write here"></textarea><div class="muted small" id="wc"></div>' : '<input type="text" class="wide" id="sa" maxlength="200" autocomplete="off" aria-label="Your answer" placeholder="Type your answer">');
      $('sa').value = a || ''; $('sa').disabled = !!lock;
      var wc = function () { if ($('wc')) $('wc').textContent = ($('sa').value.trim() ? $('sa').value.trim().split(/\s+/).length : 0) + ' words'; }; wc();
      $('sa').oninput = function () { ans[qi] = $('sa').value; wc(); saveTry(); };
      if (q.type === 'short') $('sa').onkeydown = function (e) { if (e.key === 'Enter') $('next').click(); };
      if (!lock) $('sa').focus();
    } else {
      var ch = q.type === 'tf' ? ['True', 'False'] : q.choices, idx = q.type === 'tf' ? [0, 1] : (ord || ch.map(function (_, i) { return i; }));
      $('qans').innerHTML = '<div class="choices" role="group">' + idx.map(function (i) {
        var val = q.type === 'tf' ? String(i === 0) : i, on = q.type === 'multi' ? (a || []).indexOf(i) >= 0 : String(a) === String(val);
        return '<button type="button" data-v="' + esc(val) + '" aria-pressed="' + on + '" class="' + (on ? 'pick' : '') + '">' + esc(ch[i]) + '</button>';
      }).join('') + '</div>';
      $('qans').querySelectorAll('button').forEach(function (b) {
        b.disabled = !!lock;
        b.onclick = function () {
          var v = b.getAttribute('data-v');
          if (q.type === 'multi') { var s = (ans[qi] || []).slice(), i = s.indexOf(+v); if (i >= 0) s.splice(i, 1); else s.push(+v); ans[qi] = s; }
          else ans[qi] = q.type === 'tf' ? v === 'true' : +v;
          draw();
        };
      });
    }
    if (fsel) { var f = $('qans').querySelector(fsel); fsel = null; if (f && !f.disabled) f.focus(); } // keyboard: stay on the control just used
    if (lock) feedback(checked[qi]);
    $('prev').hidden = at === 0;
    $('next').textContent = !test && !checked[qi] ? 'Check' : at === cur.qs.length - 1 ? (test ? 'Hand in' : 'Finish') : 'Next →';
    saveTry();
  }
  /* sentence questions (q.ui): tap a word · place marks in the gaps (drag, tap a mark then a gap, or keyboard) · fill the blank (tap or drag a choice). Answers stay choice indexes, as the server grades them */
  var pm = null, pmQ = -1, fsel = null; // pm: the tray mark picked for question pmQ; fsel: the control to focus after a redraw
  function drawUi(q, qi, a, lock, ord) {
    var w = q.s.split(' '), box = $('qans'), redo = function (sel) { fsel = sel; draw(); };
    if (q.ui === 'tap') {
      var on = function (i) { return q.type === 'multi' ? (a || []).indexOf(i) >= 0 : a === i; };
      box.innerHTML = '<div class="sent tapS" role="group" aria-label="The sentence. Tap a word">' + w.map(function (x, i) { return '<button type="button" data-v="' + i + '" aria-pressed="' + on(i) + '" class="' + (on(i) ? 'pick' : '') + '">' + esc(x) + '</button>'; }).join(' ') + '</div>';
      wire(box, 'button[data-v]', function (b) { var i = +b.dataset.v; if (q.type === 'multi') { var s = (ans[qi] || []).slice(), j = s.indexOf(i); if (j >= 0) s.splice(j, 1); else s.push(i); ans[qi] = s; } else ans[qi] = ans[qi] === i ? null : i; redo('[data-v="' + i + '"]'); });
    } else if (q.ui === 'blank') {
      var idx = ord || q.choices.map(function (_, i) { return i; }), parts = q.s.split(/_{2,}/), has = a != null && a !== '';
      box.innerHTML = '<div class="sent">' + esc(parts[0]) + '<button type="button" class="slot" data-slot aria-label="' + (has ? 'Blank: ' + esc(q.choices[a]) + '. Press to empty it' : 'Blank, empty') + '">' + (has ? esc(q.choices[a]) : '') + '</button>' + esc(parts.slice(1).join('____')) + '</div><p class="muted small">Tap a choice or drag it into the blank.</p><div class="chips tray" role="group" aria-label="Choices">' +
        idx.map(function (i) { var p = has && +a === i; return '<button type="button" class="chipb' + (q.choices[i].length < 3 ? ' mark' : '') + (p ? ' pick' : '') + '" data-v="' + i + '" aria-pressed="' + p + '">' + esc(q.choices[i]) + '</button>'; }).join('') + '</div>';
      box.querySelectorAll('button[data-v]').forEach(function (b) { var i = +b.dataset.v; b.onclick = function () { if (b._drag) return; ans[qi] = ans[qi] === i ? null : i; redo('[data-v="' + i + '"]'); }; dragify(b, '[data-slot]', function (t) { if (t) { ans[qi] = i; redo('[data-slot]'); } }); });
      box.querySelector('[data-slot]').onclick = function () { if (ans[qi] != null) { ans[qi] = null; redo('[data-slot]'); } };
    } else { // place
      var M = q.marks.length, at2 = {}, nq = 0, ck = []; (a || []).forEach(function (c) { at2[Math.floor(c / M)] = c % M; });
      if (pmQ !== qi) { pmQ = qi; pm = M === 1 ? 0 : null; }
      for (var g = 0; g <= w.length; g++) { // chunks keep each word with the marks stuck to it, so a line never starts with a comma
        var m = at2[g], mk = m == null ? null : q.marks[m], side = mk == null ? '' : QGen.markSide(mk, mk === '"' ? nq++ : 0), where = QGen.gapName(w, g);
        var btn = '<button type="button" class="gap' + (mk == null ? '' : ' on ' + side) + '" data-g="' + g + '"' + (mk == null ? '' : ' data-c="' + (g * M + m) + '"') + ' aria-label="' + esc(mk == null ? where : QGen.markName(mk) + ' ' + where + '. Press to take it out') + '">' + (mk == null ? '' : esc(mk)) + '</button>';
        if (!ck.length || (mk == null && g < w.length) || side === 'open') ck.push(btn); else ck[ck.length - 1] += btn;
        if (g < w.length) { if (side === 'close') ck.push(''); ck[ck.length - 1] += '<span class="w">' + esc(w[g]) + '</span>'; }
      }
      box.innerHTML = '<div class="sent plc" role="group" aria-label="The sentence, with a gap button between the words">' + ck.map(function (c) { return '<span class="ck">' + c + '</span>'; }).join('\u200b') + '</div><p class="muted small">' + (M === 1 ? 'Tap a gap to put the ' + esc(QGen.markName(q.marks[0])) + ' there, or drag it in.' : 'Pick a mark, then tap a gap. Or drag a mark into the sentence.') + ' Tap a mark in the sentence to take it out.</p>' +
        '<div class="chips tray" role="group" aria-label="Marks">' + q.marks.map(function (mk, i) { return '<button type="button" class="chipb mark' + (pm === i ? ' pick' : '') + '" data-m="' + i + '" aria-pressed="' + (pm === i) + '" aria-label="' + esc(QGen.markName(mk)) + '">' + esc(mk) + '</button>'; }).join('') + '</div>';
      var put = function (g2, m2) { var s = (ans[qi] || []).filter(function (c) { return Math.floor(c / M) !== g2; }); if (m2 != null) s.push(g2 * M + m2); ans[qi] = s.sort(function (x, y) { return x - y; }); };
      box.querySelectorAll('button[data-m]').forEach(function (b) { var i = +b.dataset.m; b.onclick = function () { if (b._drag) return; pm = pm === i && M > 1 ? null : i; redo('[data-m="' + i + '"]'); }; dragify(b, '[data-g]', function (t) { if (t) { pm = i; put(+t.dataset.g, i); redo('[data-g="' + t.dataset.g + '"]'); } }); });
      wire(box, 'button[data-g]', function (b) { var g2 = +b.dataset.g; if (at2[g2] != null) put(g2, null); else if (pm != null) put(g2, pm); else { LabKit.toast('Pick a mark first.'); return; } redo('[data-g="' + g2 + '"]'); });
    }
    box.querySelectorAll('button').forEach(function (b) { b.disabled = !!lock; });
  }
  function dragify(b, sel, drop) { // drag a chip onto a target with mouse, pen or touch; a press that does not move stays a click. drop(target or null)
    b.onpointerdown = function (e) {
      if (e.button || b.disabled) return;
      var x0 = e.clientX, y0 = e.clientY, gh = null, over = null, last = e, raf = 0, at = function (ev) { var t = document.elementFromPoint(ev.clientX, ev.clientY); return t && t.closest(sel); };
      var edge = function () { var y = last.clientY, d = y < 60 ? -12 : y > innerHeight - 60 ? 12 : 0; if (d) { scrollBy(0, d); hover(last); } raf = requestAnimationFrame(edge); }; // near the top or bottom edge: scroll, so a gap off screen can be reached
      var hover = function (ev) { var t = at(ev); if (t !== over) { if (over) over.classList.remove('over'); over = t; if (t) t.classList.add('over'); } };
      var mv = function (ev) {
        last = ev;
        if (!gh) { if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 8) return; gh = b.cloneNode(true); gh.classList.add('ghost'); gh.removeAttribute('data-v'); gh.removeAttribute('data-m'); gh.setAttribute('aria-hidden', 'true'); document.body.appendChild(gh); b.classList.add('dragging'); raf = requestAnimationFrame(edge); }
        gh.style.left = ev.clientX + 'px'; gh.style.top = ev.clientY + 'px'; hover(ev);
      };
      var end = function (ev) {
        ['pointermove', 'pointerup', 'pointercancel'].forEach(function (n, j) { b.removeEventListener(n, j ? end : mv); });
        cancelAnimationFrame(raf); if (!gh) return; gh.remove(); b.classList.remove('dragging'); if (over) over.classList.remove('over');
        b._drag = true; setTimeout(function () { b._drag = false; }, 0); drop(ev.type === 'pointerup' ? at(ev) : null);
      };
      try { b.setPointerCapture(e.pointerId); } catch (x) {}
      b.addEventListener('pointermove', mv); b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
    };
  }
  function qLine(x) { return x.t.split('\n')[0] + (x.s ? ' “' + x.s + '”' : ''); } // a question in one line for lists (a sentence question shows its sentence)
  function keyText(q, k) { if (!k || k.k == null) return ''; if (q.ui === 'place') return QGen.placeText(q.s, q.marks, k.k.map(function (c) { return [c % q.marks.length, Math.floor(c / q.marks.length)]; })); if (q.ui === 'blank') return q.s.replace(/_{2,}/, q.choices[k.k]); if (q.type === 'short') return k.k.join(' / '); if (q.type === 'tf') return k.k ? 'True' : 'False'; if (q.type === 'multi') return k.k.map(function (i) { return q.choices[i]; }).join(', '); return q.choices[k.k]; }
  function feedback(r) {
    var q = cur.qs[cur.qo[at]], key = r.k;
    if (q.type === 'write') { $('fb').innerHTML = '<div class="fb ok">✍️ Saved. Compare your writing with the model.<div class="small" style="margin-top:6px">' + esc(r.why || '') + '</div></div>'; return; }
    var txt = keyText(q, { k: key });
    if (q.ui === 'place') $('qans').querySelectorAll('button[data-c]').forEach(function (b) { b.classList.add((key || []).indexOf(+b.dataset.c) >= 0 ? 'right' : 'wrong'); });
    if (q.type !== 'short') $('qans').querySelectorAll('button[data-v]').forEach(function (b) {
      var v = b.getAttribute('data-v'), isKey = q.type === 'multi' ? (key || []).indexOf(+v) >= 0 : q.type === 'tf' ? String(key) === v : +v === +key;
      if (isKey) b.classList.add('right'); else if (b.classList.contains('pick')) b.classList.add('wrong');
    });
    $('fb').innerHTML = '<div class="fb ' + (r.right ? 'ok' : 'no') + '">' + (r.right ? '✅ Right!' : '❌ Not quite. Answer: <b>' + esc(txt) + '</b>') + (r.why ? '<div class="small" style="margin-top:6px">' + esc(r.why) + '</div>' : '') + (q.say ? '<div class="small" style="margin-top:6px">You heard: “' + esc(q.say) + '”</div>' : '') + '</div>';
  }
  function blank(a) { return a == null || a === '' || (Array.isArray(a) && !a.length); }
  function bindTake() {
    $('next').onclick = function () {
      var test = cur.mode === 'test', qi = cur.qo[at];
      if (!test && !checked[qi]) {
        if (blank(ans[qi])) { LabKit.toast('Pick or type an answer first.'); return; }
        $('next').disabled = true;
        api({ action: 'qcheck', quiz: cur.id, q: qi, a: JSON.stringify(ans[qi]) }).then(function (r) {
          if (r.a !== undefined) ans[qi] = r.a; checked[qi] = r; if (r.right) LabKit.xp(5, 'right answer'); if (LabKit.sound()) beep(r.right); draw();
        }, function (e) { LabKit.toast('⚠ ' + e.message); }).then(function () { $('next').disabled = false; });
        return;
      }
      if (at < cur.qs.length - 1) { at++; draw(); return; }
      if (test) { var lf, skip = ans.filter(blank).length; if (!confirm((skip ? skip + ' question' + (skip > 1 ? 's are' : ' is') + ' blank. ' : '') + 'Hand in your test? ' + (cur.kind === 'placement' ? 'You get one try.' : (lf = maxTries(cur) - cur.used - 1) > 0 ? 'You can take it ' + lf + ' more time' + (lf > 1 ? 's' : '') + ', and your highest score counts.' : 'This is your last try.'))) return; }
      handIn();
    };
    $('prev').onclick = function () { if (at > 0) { at--; draw(); } };
    $('quit').onclick = function () { if (cur.mode === 'test' && !confirm(cur.used ? 'Leave the test? These answers are not handed in. It will not pop up again, and your highest score stays.' : 'Leave the test? Your answers are not handed in, and it will pop up again.')) return; clearInterval(tick); cur = null; show('home'); };
    addEventListener('beforeunload', function (e) { if (cur && cur.mode === 'test' && !$('take').hidden && !LabKit.isTeacher()) { e.preventDefault(); e.returnValue = ''; } }); // an open test: the browser asks before a reload, Back or closing the tab (the answers and clock are kept either way)
    $('back2').onclick = function () { show('home'); load(); };
  }
  function beep(ok) { try { var c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = ok ? 880 : 220; g.gain.value = .08; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .15); } catch (e) {} }
  function handIn() {
    clearInterval(tick); $('next').disabled = true;
    var q = cur, aj = JSON.stringify(ans);
    if (aj.length > 60000) { LabKit.toast('⚠ Your answers are too long to send. Make the longest answer shorter and hand in again.'); $('next').disabled = false; return; } // same limit as qsubmit in Code.gs
    api({ action: 'qsubmit', quiz: q.id, ans: aj, secs: Math.round((Date.now() - t0) / 1000), sid: sid }).then(function (r) {
      mine[q.id] = r; clearTry(q); show('done');
      var n = r.now || r, pct = Math.round(100 * n.score / Math.max(1, n.total)), hasW = q.qs.some(function (x) { return x.type === 'write'; }), place = q.kind === 'placement', first = (r.tries || 1) === 1; // n = this try; r.score/total/stds = the highest try, the one that counts
      $('score').textContent = n.score ? 'You got ' + n.score + ' right!' : 'You finished!';
      $('scoreNote').textContent = (n.total ? n.score + ' of ' + n.total + ' (' + pct + '%). ' : '') + (r.already ? (place ? 'You already handed this test in, so your first score counts.' : 'You have used all your tries. Your highest score counts.') : (hasW ? '✍️ Your writing is saved for Mr. Miller to score. ' : '') + (place ? 'Thank you! This shows where to start, not a grade.' : pct >= 90 ? '🌟 Excellent work!' : pct >= 70 ? '👍 Nice job. Look over the ones you missed.' : 'You finished it. Now you know what to practice.'));
      $('best').textContent = place || r.already || r.left == null ? '' : (!first && (r.score !== n.score || r.total !== n.total) ? 'Your highest score is ' + r.score + '/' + r.total + ' (' + Math.round(100 * r.score / Math.max(1, r.total)) + '%). That is the one that counts. ' : '') + (r.left ? 'You have ' + r.left + ' more tr' + (r.left > 1 ? 'ies' : 'y') + ' left.' : 'That was your last try.');
      $('stdnote').innerHTML = place ? '' : wentWell(n.stds || r.stds, n) + stdCards(r.stds);
      $('gnote').innerHTML = r.group ? '<div class="fb ok"><b>Your level: ' + GNUM[r.group.g] + ' · ' + esc(GNAME[r.group.g]) + '</b><div class="small">Your routine assignments and writing prompts will now match this level. Mr. Miller can change it any time.</div></div>' : '';
      if (!r.already) { if (q.mode !== 'test' || first) LabKit.xp((q.mode === 'test' ? 20 : 10) + (q.mode === 'test' ? 2 * n.score : 0), q.mode === 'test' ? 'test handed in' : 'quiz finished'); if (pct === 100) LabKit.badge('perfect'); if (q.mode === 'test' && first) LabKit.badge('test1'); } // a test pays XP on its first hand-in only
      prefs.last = q.id; LabKit.changed();
      var rev = function (v, head) { // one list per result: right first, then the ones to try again
        var L = q.qo.filter(function (i) { return n.right[i] === v; });
        return L.length ? '<h3>' + head + ' (' + L.length + ')</h3><ol class="small">' + L.map(function (i) { var x = q.qs[i]; return '<li value="' + (q.qo.indexOf(i) + 1) + '">' + esc(qLine(x)) + (r.key && v === false ? ' <span class="muted">(answer: ' + esc(keyText(x, r.key[i])) + ')</span>' : '') + '</li>'; }).join('') + '</ol>' : '';
      };
      $('review').innerHTML = n.right && !place ? rev(true, '✅ What you got right') + rev(null, '✍️ Writing saved') + rev(false, '🔁 Try these again') : '';
      if (pct >= 90 && q.kind !== 'placement') LabKit.celebrate('🏅 ' + pct + '%!');
    }, function (e) { LabKit.toast('⚠ Not handed in: ' + e.message + '. Try again.'); }).then(function () { $('next').disabled = false; });
  }

  /* ---------- teacher: tabs ---------- */
  var TAB = 'std';
  function tabsFor() { return KIND === 'test' ? [['std', '🎯 Assign by standard'], ['make', '🛠 Build a test'], ['bank', '🏦 Question bank'], ['list', '📋 My tests'], ['stdres', '📈 Standards results'], ['groups', '📊 Results & groups'], ['cfg', '⚙ Settings']] : [['std', '🎯 Assign by standard'], ['make', '📚 Make a quiz'], ['prepost', '🧪 Pre & post tests'], ['bank', '🏦 Week bank'], ['list', '📋 My quizzes'], ['stdres', '📈 Standards results'], ['groups', '📊 Results & groups'], ['cfg', '⚙ Settings']]; }
  function drawTeacher() {
    $('tabs').innerHTML = tabsFor().map(function (t) { return '<button type="button" role="tab" aria-selected="' + (TAB === t[0]) + '" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('');
    $('tabs').querySelectorAll('button').forEach(function (b) { b.onclick = function () { TAB = b.getAttribute('data-t'); drawTeacher(); }; });
    if (!tReady) { $('pane').innerHTML = '<p class="muted">Loading…</p>'; return; }
    if (BANK_TABS[TAB] && !QGen.bankReady()) { needBank(); return; }
    ({ std: paneStd, make: paneMake, prepost: panePrepost, bank: paneBank, list: paneList, stdres: paneStdRes, groups: paneGroups, cfg: paneCfg })[TAB]();
  }
  /* tabs that build from the pretests, posttests or standards bank: the bank comes from the server (teacher only) the first time one opens, kept in memory only */
  var BANK_TABS = { std: 1, make: 1, prepost: 1, cfg: 1 };
  function needBank() {
    var tab = TAB; $('pane').innerHTML = '<p class="muted" role="status">Loading the question bank…</p>';
    QGen.loadBank(api).then(function () { if (TAB === tab) drawTeacher(); }, function (e) {
      if (TAB !== tab) return;
      $('pane').innerHTML = '<div class="fb no" role="alert"><p>The question bank did not load, so nothing was built. (' + esc(e.message) + ')</p><button type="button" class="primary" id="bankRetry">Try again</button></div>';
      $('bankRetry').onclick = needBank;
    });
  }
  /* teacher data: all four lists are fetched at once with the quiz list and kept in memory (not in the browser: they hold answer keys), tabs reuse it */
  var tReady = false, TKEY = function () { return 'qlabT3_' + KIND; };
  function fetchT() { return Promise.all([api({ action: 'list', collection: 'quizkeys' }), api({ action: 'list', collection: 'quizres' }), api({ action: 'list', collection: 'agroup' }).catch(function () { return { rows: [] }; }), api({ action: 'list', collection: 'stdcfg' }).catch(function () { return { rows: [] }; })]); }
  function applyT(r) {
    cfg = defCfg(); try { var row = (r[3].rows || []).filter(function (x) { return x.id === 'cfg'; })[0]; if (row) { var c0 = JSON.parse(row.data); cfg = Object.assign(cfg, c0, { sizes: liftSizes(Object.assign(cfg.sizes, c0.sizes || {})), per: c0.per || {} }); } } catch (e) {}
    keys = {}; r[0].rows.forEach(function (x) { keys[x.id] = JSON.parse(x.data); });
    results = r[1].rows.map(function (x) { var i = x.id.lastIndexOf('|'), o = JSON.parse(x.data); o.quiz = x.id.slice(0, i); o.who = x.id.slice(i + 1); return o; });
    groups = {}; r[2].rows.forEach(function (x) { try { groups[x.id] = JSON.parse(x.data); } catch (e) {} });
    tReady = true;
  }
  function wire(root, sel, fn) { root.querySelectorAll(sel).forEach(function (b) { b.onclick = function (ev) { fn(b, ev); }; }); }
  function optList(n, sel) { var h = ''; for (var i = 1; i <= n; i++) h += '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>Week ' + i + '</option>'; return h; }


  /* ---------- standards: presets, results, settings ---------- */
  var FREQ = [['none', 'Not scheduled', 0], ['weekly', 'Every week', 7], ['biweekly', 'Every 2 weeks', 14], ['triweekly', 'Every 3 weeks', 21], ['monthly', 'Every 4 weeks', 28], ['6wk', 'Every 6 weeks', 42], ['9wk', 'Every 9 weeks (a quarter)', 63]];
  function freqDays(k) { var f = FREQ.filter(function (x) { return x[0] === k; })[0]; return f ? f[2] : 0; }
  /* a quiz or test counts toward standard grades only with MIN_Q+ questions in all (MMStandards.gradeStandards); shorter ones stay practice */
  var MIN_Q = (window.MMStandards && window.MMStandards.MIN_Q) || 10, SHORT_Q = 'Under ' + MIN_Q + ' questions: practice only, does not count toward grades.';
  function defCfg() { return { v: 1, sizes: { quiz: MIN_Q, test: 20 }, scope: 'todate', per: {} }; }
  function liftSizes(z) { z.quiz = Math.max(MIN_Q, +z.quiz || MIN_Q); z.test = Math.max(MIN_Q, +z.test || 20); return z; } // saved sizes under MIN_Q (the old default quiz was 8) go up to MIN_Q
  function periodList() { return roster.length ? roster : ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th']; }
  function rowCfg(p) { var d = (cfg.per || {})['*'] || {}, o = (cfg.per || {})[p]; return Object.assign({ std: [], quiz: 'none', test: 'none' }, d, o || {}); }
  var DOM = { RL: 'Reading Literature', RI: 'Reading Informational Text', RF: 'Reading Foundations', W: 'Writing', SL: 'Speaking & Listening', L: 'Language' };
  function gradeOf(c) { var m = /^[A-Z]+\.(\d)\./.exec(c) || /^(\d)\./.exec(c); return m ? +m[1] : 0; }
  /* the grade being taught: Mr. Miller's choice (6, 7, 8 or 0 = all), saved with this lab's preferences; decides which standards the pickers list */
  function tGrade() { return prefs.tgrade == null ? 6 : +prefs.tgrade; }
  function gradeSel(id) { return '<label class="small">Grade I teach <select id="' + id + '">' + [[6, 'Grade 6'], [7, 'Grade 7'], [8, 'Grade 8'], [0, 'All grades (3 to 8)']].map(function (o) { return '<option value="' + o[0] + '"' + (tGrade() === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'; }
  function bindGrade(id, redraw) { $(id).onchange = function () { prefs.tgrade = +$(id).value; LabKit.changed(); redraw(); }; }
  function stdList() { // every standard: those in standards-rubrics.js plus every pretest-bank standard (grades 3 to 8), substandards folded into the parent code
    var S = SD(), L = (window.MMStandards && MMStandards.LABS) || {}, seen = {}, out = [];
    Object.keys(S).forEach(function (c) { seen[c] = 1; out.push({ code: c, d: S[c], g: gradeOf(c), labs: Object.keys(L).filter(function (id) { return L[id].std.indexOf(c) >= 0; }).map(function (id) { return L[id].name; }), ok: QGen.hasSource(c) }); });
    QGen.standards().forEach(function (x) { var c = QGen.stdNorm(x.std); if (seen[c]) return; seen[c] = 1; out.push({ code: c, d: { domain: DOM[c.split('.')[0]] || 'Other', can: QGen.data.skills[x.skill] || '' }, g: gradeOf(c), labs: [], ok: QGen.hasSource(c) }); });
    return out.sort(function (a, b) { return a.code < b.code ? -1 : 1; });
  }
  function weeksTo() { var o = [], n = cfg.scope === 'all' ? QGen.weekCount() : QGen.curWeek(); for (var i = 1; i <= n; i++) o.push(i); return o; }
  var TOPIC = { 'L.6.1': 'Grammar', 'L.6.2': 'Punctuation and capitals', 'L.6.2.a': 'Commas, parentheses and dashes', 'L.6.2.b': 'Spelling', 'L.6.3': 'Sentence style', 'L.6.4': 'Word meaning', 'L.6.4.a': 'Context clues', 'L.6.4.b': 'Word parts', 'L.6.5': 'Figurative language', 'L.6.6': 'Academic vocabulary', 'W.6.1': 'Argument writing', 'W.6.3': 'Narrative writing', '3.OA.C.7': 'Math facts', '7.NS.A.1': 'Add and subtract integers', '7.NS.A.2': 'Multiply and divide integers', '4.NF.A.1': 'Equal fractions', '4.NF.A.2': 'Comparing fractions', '5.NF.A.1': 'Adding fractions', '5.NF.B.4': 'Multiplying fractions', '6.NS.A.1': 'Dividing fractions', '6.NS.B.3': 'Decimals', '6.NS.B.4': 'GCF and LCM', '6.RP.A.3.b': 'Unit rates', '6.RP.A.3.c': 'Percents', '6.RP.A.3.d': 'Unit conversion', '2.MD.C.8': 'Money', '3.MD.A.1': 'Elapsed time', '3.MD.A.2': 'Measuring', '4.MD.A.2': 'Measurement problems', '5.MD.A.1': 'Converting units' };
  function stdShort(c) { return c + (TOPIC[c] ? ' ' + TOPIC[c] : ''); }
  /* build one quiz or test on one or more standards from the labs' own content (kind 'quiz' = quick, practice with feedback; 'test' = longer, 2 tries, highest score counts) */
  /* level mix: how many questions at each level (1 to 4). 'leveled' = a few at 2, most at 3, 1 or 2 at 4 */
  var MIX = { n: 0, mix: 'any', c: [0, 2, 5, 1] };
  function mixCounts(n, o) {
    if (o.mix === 'custom') return (o.c || [0, 0, 0, 0]).map(function (x) { return Math.max(0, +x || 0); });
    if (o.mix !== 'leveled') return null;
    var l4 = n >= 10 ? 2 : n >= 5 ? 1 : 0, l2 = Math.round(n * 0.3); return [0, l2, n - l2 - l4, l4];
  }
  function byMix(pool, want) { // pool: questions with lvl 1-4; want: [n1,n2,n3,n4] -> picks, easiest first; a level that runs short is filled from the nearest level
    var used = [], take = function (L) { for (var i = 0; i < pool.length; i++) if (used.indexOf(i) < 0 && (pool[i].lvl || 2) === L) { used.push(i); return pool[i]; } return null; }, out = [], short = 0;
    want.forEach(function (k, i) { for (var j = 0; j < k; j++) { var L = i + 1, q = take(L); [L + 1, L - 1, L + 2, L - 2, L + 3, L - 3].forEach(function (x) { if (!q && x >= 1 && x <= 4) q = take(x); }); if (q) { if ((q.lvl || 2) !== L) short++; out.push(q); } else short++; } });
    out.sort(function (a, b) { return (a.lvl || 2) - (b.lvl || 2); }); out.short = short; return out;
  }
  function stdBuild(codes, kind, o) {
    o = o || {}; var test = kind === 'test', want = null, n = Math.max(3, +o.n || Math.max(MIN_Q, +(cfg.sizes[test ? 'test' : 'quiz']) || (test ? 20 : MIN_Q))), seed = +o.seed || Math.floor(Math.random() * 1e6) + 1, wk = weeksTo(), qs = [];
    if ((want = mixCounts(n, o))) n = Math.max(1, want.reduce(function (a, b) { return a + b; }, 0));
    var per = codes.length > 1 ? Math.max(2, Math.round(n / codes.length)) : n, get = want ? Math.max(40, per * 8) : per, short = 0;
    codes.forEach(function (c, ci) {
      var pool = QGen.forStd(c, { seed: seed, weeks: wk, n: get, test: test }); if (pool.length < get && cfg.scope !== 'all') pool = QGen.forStd(c, { seed: seed, n: get, test: test });
      if (!want) { qs = qs.concat(pool.slice(0, per)); return; }
      var k = codes.length, w = want.map(function (x, i) { return Math.floor(x / k) + ((ci + i) % k < x % k ? 1 : 0); }); // split each level's count across the standards; the totals stay exact
      var got = byMix(pool, w); short += got.short; qs = qs.concat(got);
    });
    if (want) qs.sort(function (a, b) { return (a.lvl || 2) - (b.lvl || 2); });
    qs = keepPassages(qs);
    var name = codes.length === 1 ? stdShort(codes[0]) : codes.length + ' standards: ' + codes.join(', ').slice(0, 40);
    return { title: name.trim() + (test ? ' test' : ' quiz') + (o.mix === 'leveled' ? ' (leveled)' : ''), mode: test ? 'test' : 'practice', status: 'open', due: '', time: test ? Math.max(10, qs.length) : 0, shuffle: true, showKey: false, periods: o.period ? [o.period] : [], lab: KIND, kind: 'standard', level: '', read: false, rubric: null, weeks: wk, seed: seed, qs: qs, made: today_(), short: short, preset: { codes: codes, kind: kind, n: o.n || 0, mix: o.mix || 'any', c: o.c || null } };
  }
  function keepPassages(qs) { // questions on one passage sit together where the first one is, in passage order (pn), so orderFor keeps them as one block
    var out = [], done = {};
    qs.forEach(function (q) { if (!q.passage) { out.push(q); return; } if (done[q.passage]) return; done[q.passage] = 1; out = out.concat(qs.filter(function (x) { return x.passage === q.passage; }).sort(function (a, b) { return (a.pn || 0) - (b.pn || 0); })); });
    return out;
  }
  /* a standard's bench comes from the server only when something builds from it: run fn once the standards a quiz uses are loaded (at once when it uses none) */
  function stdCodes(e) { var c = ((e && e.preset && e.preset.codes) || []).slice(); ((e && e.qs) || []).forEach(function (q) { if (q.bid && q.std && c.indexOf(q.std) < 0) c.push(q.std); }); return c; }
  function withStd(codes, fn) {
    if (!codes.length) return fn();
    LabKit.toast('Loading questions…');
    QGen.loadStd(api, codes).then(fn, function (er) { LabKit.toast('⚠ The questions did not load, so nothing changed. (' + er.message + ')'); });
  }
  function stdGo(codes, kind, o) { withStd(codes, function () { stdGo0(codes, kind, o); }); }
  function stdGo0(codes, kind, o) {
    var e = stdBuild(codes, kind, o); if (!e.qs.length) { e.defStd = codes[0]; e.title = codes[0] + (kind === 'test' ? ' test' : ' quiz'); var b0 = blankQ('mc'); b0.std = codes[0]; e.qs.push(b0); LabKit.toast('No ready questions for ' + codes[0] + '. Write your own: each one is tagged with the standard.'); openEdit(e); return; }
    if (e.short) LabKit.toast('Not enough questions at some levels: ' + e.short + ' came from the nearest level.'); delete e.short;
    if (o && o.publish) { saveEdit(e).then(function () { LabKit.toast('✅ Published ' + e.title + ' (' + e.qs.length + ' questions)' + (e.qs.length < MIN_Q ? '. ' + SHORT_Q : '')); load(); }, function (er) { LabKit.toast('⚠ ' + er.message); }); } else openEdit(e);
  }
  /* what is due: from cfg (how often, per class) and the "made" date of the standards quizzes already published for that class */
  function lastMade(period, kind) { // newest made date + per-standard last-used date for standards quizzes of this kind and class
    var mode = kind === 'test' ? 'test' : 'practice', last = '', byStd = {};
    allQ.forEach(function (q) {
      if (q.kind !== 'standard' || (q.mode === 'test') !== (mode === 'test') || !q.made) return;
      if ((q.periods || []).length && q.periods.indexOf(period) < 0) return;
      if (q.made > last) last = q.made;
      (q.qs || []).forEach(function (x) { var c = QGen.stdNorm(x.std); if (c && (!byStd[c] || q.made > byStd[c])) byStd[c] = q.made; });
    });
    return { last: last, byStd: byStd };
  }
  function dueList() {
    var out = [], today = today_();
    periodList().forEach(function (p) {
      var c = rowCfg(p); ['quiz', 'test'].forEach(function (kind) {
        var days = freqDays(c[kind]), act = (c.std || []).filter(QGen.hasSource); if (!days || !act.length) return;
        var lm = lastMade(p, kind), next = '', t0 = lm.last ? new Date(lm.last + 'T12:00:00') : null; if (t0) { t0.setDate(t0.getDate() + days); next = t0.toLocaleDateString('en-CA'); }
        var std = act.slice().sort(function (a, b) { return String(lm.byStd[a] || '') < String(lm.byStd[b] || '') ? -1 : String(lm.byStd[a] || '') > String(lm.byStd[b] || '') ? 1 : 0; })[0];
        out.push({ period: p, kind: kind, std: std, last: lm.last, next: next, due: !next || next <= today, label: FREQ.filter(function (f) { return f[0] === c[kind]; })[0][1] });
      });
    });
    return out;
  }
  function dueHtml() {
    var d = dueList(); if (!d.length) return '<p class="muted small">No schedule yet. Open ⚙ Settings to choose which standards each class works on and how often they get a quiz or test.</p>';
    return '<div class="tbl"><table><thead><tr><th>Class</th><th>What</th><th>How often</th><th>Last made</th><th>Next standard</th><th></th></tr></thead><tbody>' + d.map(function (x) {
      return '<tr><td>' + esc(x.period) + '</td><td>' + (x.kind === 'test' ? 'Test' : 'Quiz') + '</td><td>' + esc(x.label) + '</td><td>' + (x.last ? esc(x.last) : 'never') + '</td><td><b>' + esc(x.std) + '</b></td><td>' + (x.due ? '<span class="pill t">Due now</span> ' : '<span class="muted small">next ' + esc(x.next) + '</span> ') + '<button type="button" class="' + (x.due ? 'primary' : '') + '" data-due="' + esc(x.period) + '|' + x.kind + '|' + esc(x.std) + '">Make it</button></td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function paneStd() {
    var L0 = stdList(), have = {}; L0.forEach(function (s) { have[s.code] = 1; });
    Object.keys(QGen.data.std || {}).forEach(function (c) { var b = QGen.data.std[c]; if (QGen.hasBench(c) && !have[c]) L0.push({ code: c, d: { domain: b.domain, can: b.can }, g: gradeOf(c), labs: [], ok: true }); }); // e.g. L.6.2.a: its own row here only (stdList folds it into L.6.2); results still count under L.6.2 (stdNorm)
    var all = L0.sort(function (a, b) { return a.code < b.code ? -1 : 1; }).filter(function (s) { return !tGrade() || s.g === tGrade(); }), doms = {}, sz = cfg.sizes, per = periodList();
    all.forEach(function (s) { var dn = s.d.domain.replace(/\s*\(.*\)$/, '').replace(/^Math:.*/, 'Math').replace(/^Reading Informational$/, 'Reading Informational Text').replace(/^Speaking and/, 'Speaking &'), k = (s.g ? 'Grade ' + s.g + ' · ' : '') + dn; (doms[k] = doms[k] || []).push(s); });
    var h = '<div class="row">' + gradeSel('tGr') + '</div><p class="muted small">Pick a standard (reading, writing, language and math) and assign a ' + (KIND === 'test' ? 'check or test' : 'quiz or test') + ', built from the content in your labs (vocabulary and word parts by week, grammar rules, the pretest and posttest items, and number problems for the math labs). Every question is tagged with its standard, and each student gets a level for it: <b>4 Exceeds (90%+) · 3 Proficient (75–89%) · 2 Approaching (60–74%) · 1 Needs Support (under 60%)</b>, with the rubric sentence for that level.</p>' +
      '<div class="row"><label class="small">For class <select id="sPer"><option value="">All classes</option>' + per.map(function (p) { return '<option>' + esc(p) + '</option>'; }).join('') + '</select></label><label class="small"><input type="checkbox" id="sPub"> Publish right away (skip the editor)</label></div>' +
      '<div class="row"><label class="small">Questions <input type="number" id="mN" min="3" max="60" style="width:70px" placeholder="' + sz.quiz + ' / ' + sz.test + '" value="' + (MIX.n || '') + '"></label><label class="small">Levels <select id="mMix"><option value="any"' + (MIX.mix === 'any' ? ' selected' : '') + '>Any level</option><option value="leveled"' + (MIX.mix === 'leveled' ? ' selected' : '') + '>Leveled: some at 2, most at 3, 1 or 2 at 4</option><option value="custom"' + (MIX.mix === 'custom' ? ' selected' : '') + '>Choose how many at each level</option></select></label><span id="mC"' + (MIX.mix === 'custom' ? '' : ' hidden') + '>' + [1, 2, 3, 4].map(function (L) { return '<label class="small">Level ' + L + ' <input type="number" min="0" max="40" style="width:56px" data-ml="' + (L - 1) + '" value="' + MIX.c[L - 1] + '"></label>'; }).join(' ') + '</span><span class="muted small" id="mNote"></span><span class="muted small">Quick quiz: ' + sz.quiz + ' questions · Test: ' + sz.test + ' questions · content ' + (cfg.scope === 'all' ? 'from the whole year' : 'up to this week') + ' (change in ⚙ Settings)</span></div>' +
      '<h3>⏰ Schedule</h3>' + dueHtml() + '<h3>Standards</h3><div class="row"><button type="button" class="primary" id="sMulti">Build one quiz from the checked standards</button><button type="button" id="sMultiT">…or one test</button></div>';
    Object.keys(doms).sort(function (a, b) { return (a.charAt(0) === 'G' ? a : 'Z' + a) < (b.charAt(0) === 'G' ? b : 'Z' + b) ? -1 : 1; }).forEach(function (d) {
      h += '<details open><summary><b>' + esc(d) + '</b></summary><div class="tbl"><table><tbody>' + doms[d].map(function (s) {
        var nb = ((QGen.data.std || {})[s.code] || {}).nb, n = nb || (s.ok && !QGen.mathStds().some(function (m) { return m === s.code; }) ? QGen.forStd(s.code, { n: 1, weeks: weeksTo() }).length : 0); // nb: bench size, before its questions are fetched
        return '<tr><td><input type="checkbox" data-sc="' + esc(s.code) + '"' + '' + ' aria-label="Choose ' + esc(s.code) + '"></td><td><b>' + esc(stdShort(s.code)) + '</b><div class="muted small">' + esc(s.d.can) + '</div><div class="muted small">' + (s.labs.length ? esc(s.labs.join(', ')) : '') + (s.ok ? (n ? ' · ' + n + ' questions ready' : ' · questions made fresh each time') : ' · no ready questions: opens a blank ' + (KIND === 'test' ? 'test' : 'quiz') + ' tagged with this standard for you to write') + '</div></td><td>' +
          '<div class="row" style="margin:0"><button type="button" data-sg="' + esc(s.code) + '" data-k="quiz">Quiz</button><button type="button" data-sg="' + esc(s.code) + '" data-k="test">Test</button></div>' + '</td></tr>';
      }).join('') + '</tbody></table></div></details>';
    });
    $('pane').innerHTML = h; bindGrade('tGr', paneStd);
    var mixNote = function () { var c = mixCounts(+MIX.n || sz.quiz, MIX); $('mNote').textContent = MIX.mix === 'custom' ? '= ' + MIX.c.reduce(function (a, b) { return a + (+b || 0); }, 0) + ' questions, easiest first' : c ? 'e.g. ' + (+MIX.n || sz.quiz) + ' questions: ' + c.map(function (x, i) { return x ? x + ' at level ' + (i + 1) : ''; }).filter(String).join(', ') : ''; $('mN').disabled = MIX.mix === 'custom'; };
    $('mN').oninput = function () { MIX.n = +$('mN').value || 0; mixNote(); };
    $('mMix').onchange = function () { MIX.mix = $('mMix').value; $('mC').hidden = MIX.mix !== 'custom'; mixNote(); };
    $('pane').querySelectorAll('[data-ml]').forEach(function (i) { i.oninput = function () { MIX.c[+i.dataset.ml] = +i.value || 0; mixNote(); }; });
    mixNote();
    var opt = function () { return { period: $('sPer').value, publish: $('sPub').checked, n: MIX.n, mix: MIX.mix, c: MIX.c.slice() }; };
    wire($('pane'), 'button[data-sg]', function (b) { stdGo([b.dataset.sg], b.dataset.k, opt()); });
    wire($('pane'), 'button[data-due]', function (b) { var f = b.dataset.due.split('|'); stdGo([f[2]], f[1], Object.assign(opt(), { period: f[0] })); });
    var multi = function (k) { var c = [].slice.call($('pane').querySelectorAll('input[data-sc]:checked')).map(function (i) { return i.dataset.sc; }); if (!c.length) { LabKit.toast('Check some standards first.'); return; } stdGo(c, k, opt()); };
    $('sMulti').onclick = function () { multi('quiz'); }; $('sMultiT').onclick = function () { multi('test'); };
  }

  /* --- results by standard (teacher): the stdresults action = one row per student x quiz x standard --- */
  function paneStdRes() {
    $('pane').innerHTML = '<p class="muted">Loading…</p>';
    api({ action: 'stdresults' }).then(function (r) {
      stdRows = r.rows || [];
      var pers = {}; stdRows.forEach(function (x) { if (x.period) pers[x.period] = 1; });
      $('pane').innerHTML = '<p class="muted small">Each student\'s newest result for each standard (the highest try, with each standard at its best try). Levels: 4 Exceeds, 3 Proficient, 2 Approaching, 1 Needs Support. Every attempt is also saved in the Standards tab of your "Labs Ledger (Teacher Tools)" sheet. Marked "practice only": ' + SHORT_Q + '</p><div class="row"><label class="small">Class <select id="rPer"><option value="">All</option>' + Object.keys(pers).sort().map(function (p) { return '<option>' + esc(p) + '</option>'; }).join('') + '</select></label><button type="button" id="rCsv">⬇ CSV (all rows)</button></div><div id="rOut"></div>';
      $('rPer').onchange = drawStdRes; $('rCsv').onclick = function () { dl('standards results.csv', [['Student', 'Class', 'Quiz or test', 'Lab', 'Type', 'Handed in', 'Standard', 'Right', 'Out of', 'Percent', 'Level']].concat(stdRows.map(function (x) { return [x.name || who(x.who), x.period, x.title, x.lab, x.mode, x.t, x.std, x.c, x.n, x.pct, x.level]; }))); };
      drawStdRes();
    }, function (e) { $('pane').innerHTML = '<p>⚠ ' + esc(e.message) + '</p>'; });
  }
  /* Semester of a standard: PSST 1-4 = Semester 1, PSST 5-11 = Semester 2 (a part like L.6.1.a goes with its PSST), anything else = Other. Results are listed in PSST order. */
  var SEM_NAME = { 1: 'Semester 1 (PSST 1-4)', 2: 'Semester 2 (PSST 5-11)', 3: 'Other standards' };
  function psstAt(c) { var M = window.MMStandards; return M ? M.PSST.indexOf(M.parentOf(c)) : -1; }
  function stdSem(c) { var i = psstAt(c); return i < 0 ? 3 : i < 4 ? 1 : 2; }
  function stdOrder(a, b) { var ia = psstAt(a), ib = psstAt(b); return stdSem(a) - stdSem(b) || ia - ib || (a < b ? -1 : a > b ? 1 : 0); }
  function drawStdRes() {
    var per = $('rPer').value, rows = stdRows.filter(function (x) { return !per || x.period === per; }), stds = {}, people = {};
    rows.forEach(function (x) { stds[x.std] = 1; var o = people[x.who] = people[x.who] || { name: x.name || who(x.who), by: {} }; if (!o.by[x.std] || String(x.t) > String(o.by[x.std].t)) o.by[x.std] = x; });
    var sk = Object.keys(stds).sort(stdOrder), pk = Object.keys(people).sort(function (a, b) { return people[a].name < people[b].name ? -1 : 1; });
    if (!sk.length) { $('rOut').innerHTML = '<p class="muted">No standards results yet. They appear when students hand in a quiz or test made from the Standards presets (or any quiz whose questions carry a standard).</p>'; return; }
    var h = '<h3>By standard</h3><div class="tbl"><table><thead><tr><th>Standard</th><th>Students</th><th>4</th><th>3</th><th>2</th><th>1</th><th>Proficient or better</th></tr></thead><tbody>' + sk.map(function (c, i) {
      var top = !i || stdSem(sk[i - 1]) !== stdSem(c) ? '<tr><th colspan="7">' + SEM_NAME[stdSem(c)] + '</th></tr>' : '';
      var ls = pk.filter(function (k) { return people[k].by[c]; }).map(function (k) { return people[k].by[c].level; }), cnt = function (l) { return ls.filter(function (x) { return x === l; }).length; };
      return top + '<tr><td><b>' + esc(c) + '</b><div class="muted small">' + esc(stdCan(c)) + '</div></td><td>' + ls.length + '</td><td>' + cnt(4) + '</td><td>' + cnt(3) + '</td><td>' + cnt(2) + '</td><td>' + cnt(1) + '</td><td>' + Math.round(100 * (cnt(4) + cnt(3)) / ls.length) + '%</td></tr>';
    }).join('') + '</tbody></table></div><h3>By student</h3><div class="tbl"><table><thead><tr><th></th>' + [1, 2, 3].map(function (s) { var n = sk.filter(function (c) { return stdSem(c) === s; }).length; return n ? '<th colspan="' + n + '">' + SEM_NAME[s] + '</th>' : ''; }).join('') + '</tr><tr><th>Student</th>' + sk.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + pk.map(function (k) {
      return '<tr><td>' + esc(people[k].name) + '</td>' + sk.map(function (c) { var x = people[k].by[c]; return '<td>' + (x ? lvl(x.level) + ' <span class="muted small">' + x.pct + '%</span>' + (+x.qn > 0 && +x.qn < MIN_Q ? ' <span class="muted small" title="' + SHORT_Q + '">practice only</span>' : '') : '') + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table></div>';
    $('rOut').innerHTML = h;
  }

  /* --- settings (kept in the shared "stdcfg" collection, row cfg: your spreadsheet; students can read it, only you can save) --- */
  function paneCfg() {
    var all = stdList().filter(function (s) { return s.ok; }), rows = ['*'].concat(periodList());
    var h = '<p class="muted small">Choose, for each class, which standards you are working on and how often it gets a quiz or a test. The Standards presets tab then shows what is due and builds it in one click. Saved to your Teacher Tools spreadsheet.</p>' +
      '<div class="grid2"><label>Quick quiz size<input type="number" id="cQ" min="' + MIN_Q + '" max="20" value="' + cfg.sizes.quiz + '"></label><label>Test size<input type="number" id="cT" min="' + MIN_Q + '" max="60" value="' + cfg.sizes.test + '"></label><label>Question content from<select id="cS"><option value="todate"' + (cfg.scope === 'todate' ? ' selected' : '') + '>Weeks taught so far (to week ' + QGen.curWeek() + ')</option><option value="all"' + (cfg.scope === 'all' ? ' selected' : '') + '>The whole year</option></select></label></div>' +
      '<div class="tbl"><table><thead><tr><th>Class</th><th>Quiz</th><th>Test</th><th>Active standards</th></tr></thead><tbody>' + rows.map(function (p) {
        var c = rowCfg(p), fo = function (sel) { return FREQ.map(function (f) { return '<option value="' + f[0] + '"' + (f[0] === sel ? ' selected' : '') + '>' + f[1] + '</option>'; }).join(''); };
        var own = p === '*' || !!(cfg.per || {})[p];
        return '<tr data-p="' + esc(p) + '"><td><b>' + (p === '*' ? 'All classes (default)' : esc(p)) + '</b>' + (p === '*' ? '' : '<br><label class="small"><input type="checkbox" data-def' + (own ? '' : ' checked') + '> same as default</label>') + '</td><td><select data-f="quiz">' + fo(c.quiz) + '</select></td><td><select data-f="test">' + fo(c.test) + '</select></td><td><details><summary>' + (c.std || []).length + ' chosen</summary><div class="bank">' + all.map(function (s) { return '<label><input type="checkbox" data-s="' + esc(s.code) + '"' + ((c.std || []).indexOf(s.code) >= 0 ? ' checked' : '') + '> <span><b>' + esc(s.code) + '</b> <span class="muted small">' + esc(s.d.can) + '</span></span></label>'; }).join('') + '</div></details></td></tr>';
      }).join('') + '</tbody></table></div><p class="muted small">A class with its own row uses it; a class not listed uses the default row. Standards without a question bank are left out of this list.</p><div class="row"><button type="button" class="primary" id="cSave">💾 Save settings</button><span class="muted small" id="cMsg" aria-live="polite"></span></div>';
    $('pane').innerHTML = h;
    var lockRows = function () { $('pane').querySelectorAll('tr[data-p]').forEach(function (tr) { var d = tr.querySelector('input[data-def]'); if (d) tr.querySelectorAll('select,input[data-s]').forEach(function (i) { i.disabled = d.checked; }); }); };
    $('pane').querySelectorAll('input[data-def]').forEach(function (i) { i.onchange = lockRows; }); lockRows();
    $('cSave').onclick = function () {
      var c = { v: 1, sizes: { quiz: Math.max(MIN_Q, Math.min(20, +$('cQ').value || MIN_Q)), test: Math.max(MIN_Q, Math.min(60, +$('cT').value || 20)) }, scope: $('cS').value, per: {} };
      $('pane').querySelectorAll('tr[data-p]').forEach(function (tr) { c.per[tr.dataset.p] = { quiz: tr.querySelector('[data-f=quiz]').value, test: tr.querySelector('[data-f=test]').value, std: [].slice.call(tr.querySelectorAll('input[data-s]:checked')).map(function (i) { return i.dataset.s; }) }; });
      $('pane').querySelectorAll('tr[data-p] input[data-def]:checked').forEach(function (i) { delete c.per[i.closest('tr').dataset.p]; }); // "same as default": the class has no row of its own, so a later change to the default reaches it
      $('cMsg').textContent = 'Saving…';
      api({ action: 'save', collection: 'stdcfg', id: 'cfg', data: JSON.stringify(c) }).then(function () { cfg = c; $('cMsg').textContent = '✅ Saved'; LabKit.toast('💾 Settings saved'); }, function (e) { $('cMsg').textContent = '⚠ ' + e.message; });
    };
  }

  /* --- make: generator (week) or blueprint (standards) --- */
  function G() { return gen = gen || { wk: QGen.curWeek(), wk2: 0, n: 12, counts: null, level: '', all4: false, mods: {}, mode: KIND === 'test' ? 'test' : 'practice', fm: 'summative', time: 10, seed: 0, src: { vocab: 1, morph: 1, gram: 1, write: 1 }, writeTask: KIND === 'test', stds: [], grade: 0, per: 3 }; }
  function paneMake() {
    var g = G(), test = KIND === 'test', L = LV[g.level] || null, nn = g.nSet || !L ? g.n : L.n, c = g.counts || QGen.defaultCounts(nn);
    var h = '<p class="muted small">' + (test ? 'Pick a week or standards, a level, and any scaffolds. Generate, then change anything before you save.' : 'Pick a week, choose a level and scaffolds, press Generate. 🔀 Shuffle makes a brand new version from the same week.') + '</p><div class="grid2">';
    h += '<label>' + (test ? 'Content from' : 'Week') + '<select id="gWk">' + optList(40, g.wk) + '</select></label>';
    h += '<label>Through week (optional)<select id="gWk2"><option value="0">just this week</option>' + optList(40, g.wk2) + '</select></label>';
    h += '<label>Questions<input type="number" id="gN" min="3" max="40" value="' + nn + '"></label>';
    h += '<label>Level / version<select id="gLv"><option value="">Everyone (standard)</option>' + 'ABCD'.split('').map(function (k) { return '<option value="' + k + '"' + (g.level === k ? ' selected' : '') + '>' + GNUM[k] + ' · ' + LV[k].name + '</option>'; }).join('') + '</select></label>';
    h += '<label>Type<select id="gMode"><option value="practice"' + (g.mode === 'practice' ? ' selected' : '') + '>' + (test ? 'Formative: check-in with feedback, 2 tries' : 'Practice quiz (feedback each question, 3 tries)') + '</option><option value="test"' + (g.mode === 'test' ? ' selected' : '') + '>' + (test ? 'Summative: 2 tries, key hidden' : 'Test (2 tries, pops up)') + '</option></select></label>';
    h += '<label>Minutes (0 = none)<input type="number" id="gTime" min="0" max="180" value="' + g.time + '"></label></div>';
    h += '<div class="mod"><b class="small">Mix:</b>' + ['vocab', 'morph', 'gram', 'write'].map(function (s) { return '<label class="small">' + QGen.SRC[s] + ' <input type="number" min="0" max="20" style="width:64px" data-c="' + s + '" value="' + (c[s] || 0) + '"></label>'; }).join('') + '<label class="small"><input type="checkbox" id="gWT"' + (g.writeTask ? ' checked' : '') + '> Writing tasks (teacher scores)</label></div>';
    h += '<div class="mod"><b class="small">Scaffolds:</b>' + [['fewer', 'Fewer choices (3)'], ['bank', 'Word bank'], ['simple', 'Simpler sentences'], ['read', 'Read-aloud button'], ['frames', 'Sentence starters'], ['time', '+50% time']].map(function (m) { var on = g.mods[m[0]] != null ? g.mods[m[0]] : L && ({ fewer: L.choices === 3, bank: L.bank, simple: L.simple, read: L.read, frames: L.frames, time: L.time > 1 }[m[0]]); return '<label class="small"><input type="checkbox" data-m="' + m[0] + '"' + (on ? ' checked' : '') + '> ' + m[1] + '</label>'; }).join('') + '</div>';
    {
      var S = QGen.standards().filter(function (x) { return !tGrade() || gradeOf(x.std) === tGrade(); });
      h += '<details open><summary><b>Build from standards</b> (' + S.length + ' standards and substandards from the pretest bank; tick a whole standard or just the substandards you want; leave empty to build from the week)</summary><div class="row">' + gradeSel('tGr') + '<label class="small">Questions from the grade <select id="gGr">' + [[0, 'any'], [6, '6'], [7, '7'], [8, '8']].map(function (o) { return '<option value="' + o[0] + '"' + (g.grade === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select> test</label><label class="small">Questions per standard <input type="number" id="gPer" min="1" max="8" value="' + g.per + '" style="width:64px"></label></div><div class="bank" id="stdBank">' +
        stdTree(S, g) + '</div></details>';
    }
    h += '<div class="row"><button type="button" class="primary" id="gGo">⚡ Generate</button><button type="button" id="gAll">Make all four levels</button></div>';
    $('pane').innerHTML = h;
    var read = function () {
      g.wk = +$('gWk').value; g.wk2 = +$('gWk2').value; if (g.nSet) g.n = +$('gN').value || 12; g.level = $('gLv').value; g.mode = $('gMode').value; g.time = +$('gTime').value || 0; g.writeTask = $('gWT').checked;
      var cc = {}; $('pane').querySelectorAll('[data-c]').forEach(function (i) { cc[i.dataset.c] = +i.value || 0; }); g.counts = g.countsSet ? cc : null;
      g.mods = {}; $('pane').querySelectorAll('[data-m]').forEach(function (i) { g.mods[i.dataset.m] = i.checked; });
      if ($('gGr')) { g.grade = +$('gGr').value; g.per = +$('gPer').value || 3; g.stds = [].slice.call($('stdBank').querySelectorAll('input[data-s]:checked')).map(function (i) { return i.dataset.s; }); }
    };
    $('pane').querySelectorAll('[data-c]').forEach(function (i) { i.onchange = function () { g.countsSet = true; }; });
    $('pane').querySelectorAll('.stdgrp').forEach(function (grp) { var par = grp.querySelector('input[data-par]'), kids = [].slice.call(grp.querySelectorAll('input[data-s]')); var sync = function () { par.checked = kids.every(function (k) { return k.checked; }); }; sync(); par.onchange = function () { kids.forEach(function (k) { k.checked = par.checked; }); }; kids.forEach(function (k) { k.addEventListener('change', sync); }); });
    bindGrade('tGr', function () { read(); paneMake(); });
    $('gN').onchange = function () { g.nSet = true; g.n = +$('gN').value || 12; g.counts = null; g.countsSet = false; read(); paneMake(); };
    $('gLv').onchange = function () { read(); g.mods = {}; paneMake(); };
    $('gGo').onclick = function () { read(); g.seed = 0; make(); };
    $('gAll').onclick = function () { read(); makeAll(); };
  }
  function weeksOf(g) { var o = []; for (var i = g.wk; i <= Math.max(g.wk, g.wk2 || g.wk); i++) o.push(i); return o; }
  function mods2(g) { var m = {}; if (g.mods.fewer) m.choices = 3; ['bank', 'simple', 'read', 'frames'].forEach(function (k) { if (g.mods[k]) m[k] = true; }); if (g.mods.time) m.time = 1.5; return m; }
  function draft(g, level, seed) {
    var d;
    if (g.stds && g.stds.length) { // standards blueprint: g.per questions for each chosen standard
      var qs = []; g.stds.forEach(function (s) { var pool = QGen.byStd([s], { seed: seed, grade: g.grade || 0, extra: true }).filter(function (q) { return q.type !== 'write'; }), seen = {}, got = 0; pool.forEach(function (q) { if (got < g.per && !seen[q.t]) { seen[q.t] = 1; qs.push(JSON.parse(JSON.stringify(Object.assign({}, q, { std: s })))); got++; } }); });
      d = { title: 'Standards check: ' + g.stds.join(', ').slice(0, 60), seed: seed, qs: qs, mods: mods2(g) };
      if (g.writeTask) { var w = QGen.build({ weeks: weeksOf(g), seed: seed, src: ['write'], counts: { write: 1 }, writeOnly: 'task' }); d.qs = d.qs.concat(w.qs); }
    } else {
      var n = g.nSet || !level ? g.n : LV[level].n, c = g.counts ? Object.assign({}, g.counts) : QGen.defaultCounts(n);
      if (!g.writeTask) { c.gram = (c.gram || 0) + (c.write || 0); c.write = 0; } else if (!c.write) { c.write = 1; c.gram = Math.max(0, (c.gram || 0) - 1); }
      d = QGen.build({ weeks: weeksOf(g), n: n, counts: c, level: level, seed: seed, mods: mods2(g), time: g.time, writeTasks: g.writeTask, title: g.title || (KIND === 'test' ? 'Week ' + (weeksOf(g).length > 1 ? g.wk + '–' + g.wk2 : g.wk) + (g.mode === 'test' ? ' test' : ' check-in') : undefined) });
      if (!g.writeTask) d.qs = d.qs.filter(function (q) { return q.type !== 'write'; });
    }
    return d;
  }
  function toEdit(g, d, level) {
    var test = KIND === 'test', mods = d.mods || {};
    return { title: d.title, mode: g.mode, status: 'open', due: '', time: g.time ? Math.round(g.time * (mods.time || 1)) : 0, shuffle: true, showKey: g.mode === 'test' && test ? false : false, periods: [], lab: test ? 'test' : 'quiz', kind: d.qs.some(function (q) { return q.type === 'write'; }) ? 'writing' : (g.stds && g.stds.length ? 'standard' : 'weekly'), level: level || '', read: !!mods.read, rubric: d.qs.some(function (q) { return q.type === 'write'; }) ? QGen.rubric({ focus: 'this week\'s skill' }) : null, weeks: weeksOf(g), seed: d.seed, qs: d.qs, gen: JSON.parse(JSON.stringify(g)) };
  }
  function make() { var g = G(); g.seed = g.seed || Math.floor(Math.random() * 1e6) + 1; var d = draft(g, g.level, g.seed); if (!d.qs.length) { LabKit.toast('Nothing matched. Try a different week or standard.'); return; } openEdit(toEdit(g, d, g.level)); }
  function makeAll() {
    var g = G(), seed = Math.floor(Math.random() * 1e6) + 1, base = 'v' + Date.now().toString(36), n = 0;
    if (!confirm('Publish four leveled versions (1 Foundations, 2 Building, 3 On level, 4 Extending) of this week\'s ' + (KIND === 'test' ? 'test' : 'quiz') + '? Each student sees only the version that matches their ability group.')) return;
    var chain = Promise.resolve();
    'ABCD'.split('').forEach(function (L) { chain = chain.then(function () { var d = draft(g, L, seed), e = toEdit(g, d, L); e.base = base; e.id = base + '-' + L; return saveEdit(e); }).then(function () { n++; }); });
    chain.then(function () { LabKit.toast('✅ Published 4 versions'); TAB = 'list'; load(); }, function (e) { LabKit.toast('⚠ ' + e.message); });
  }

  /* --- pre & post tests --- */
  function panePrepost() {
    var h = '<p class="muted small">The pretests and posttests from the printed set (45 questions each, with the standard on every question and Parts 1–4 (printed A–D) from three grades back up to grade level). Publishing one makes it a one-try test. When a student hands in a pretest or posttest, the site works out their <b>ability group</b> (level 1–4) with the same leveling rule as your scanner and saves it to their account. You can change any group by hand under Results &amp; groups.</p><div class="tbl"><table><thead><tr><th>Test</th><th>Version</th><th></th></tr></thead><tbody>';
    ['pre', 'post'].forEach(function (k) { [6, 7, 8].forEach(function (gr) {
      h += '<tr><td><b>' + esc(QGen.data.tests[k + gr].t) + '</b></td><td><select data-v="' + k + gr + '"><option>1</option><option>2</option><option>3</option></select></td><td><div class="row" style="margin:0"><button type="button" data-a="pv" data-k="' + k + gr + '">Preview / edit</button><button type="button" data-a="pp" data-k="' + k + gr + '" class="primary">Publish</button></div></td></tr>';
    }); });
    h += '</tbody></table></div><p class="muted small">Versions 2 and 3 reshuffle the questions inside each part and the answer choices, like the printed versions.</p><div id="ppMsg" class="muted small" aria-live="polite"></div>';
    $('pane').innerHTML = h;
    wire($('pane'), 'button[data-a]', function (b) {
      var key = b.dataset.k, v = +$('pane').querySelector('select[data-v="' + key + '"]').value, p = QGen.placement(key, v);
      var e = { title: p.title, mode: 'test', status: 'open', due: '', time: 0, shuffle: false, showKey: false, periods: [], lab: 'quiz', kind: 'placement', level: '', grade: p.grade, read: false, rubric: null, qs: p.qs };
      if (b.dataset.a === 'pv') openEdit(e); else saveEdit(e).then(function () { $('ppMsg').textContent = '✅ Published ' + p.title; load(); }, function (er) { $('ppMsg').textContent = '⚠ ' + er.message; });
    });
  }

  /* --- bank --- */
  function paneBank() {
    var g = G();
    var h = '<p class="muted small">Every question this week can make. Check the ones you want, then add them to a new quiz.</p><div class="row"><label class="small">Week <select id="bWk">' + optList(40, g.wk) + '</select></label><label class="small">Part <select id="bSrc"><option value="">all</option><option value="vocab">Vocabulary</option><option value="morph">Word study</option><option value="gram">Grammar</option><option value="write">Writing</option></select></label><button type="button" id="bAll">Select all</button><button type="button" class="primary" id="bAdd">Make a quiz from checked</button></div><div class="bank" id="bList"></div>';
    $('pane').innerHTML = h;
    var list = [];
    function draw2() {
      var wk = +$('bWk').value, src = $('bSrc').value; list = QGen.candidates(wk).filter(function (q) { return !src || q.src === src; });
      $('bList').innerHTML = list.map(function (q, i) { return '<label><input type="checkbox" data-i="' + i + '"> <span><span class="tag">' + esc(QGen.SRC[q.src]) + '</span> <span class="tag">' + q.type + '</span><br>' + esc(q.t.split('\n')[0]) + '<div class="muted small">' + esc(bankAns(q)) + '</div></span></label>'; }).join('') || '<p class="muted" style="padding:10px">Nothing here.</p>';
    }
    $('bWk').onchange = $('bSrc').onchange = function () { g.wk = +$('bWk').value; draw2(); };
    $('bAll').onclick = function () { $('bList').querySelectorAll('input').forEach(function (i) { i.checked = true; }); };
    $('bAdd').onclick = function () {
      var sel = [].slice.call($('bList').querySelectorAll('input:checked')).map(function (i) { return JSON.parse(JSON.stringify(list[+i.dataset.i])); }); if (!sel.length) { LabKit.toast('Check some questions first.'); return; }
      openEdit({ title: 'Week ' + $('bWk').value + ' custom ' + (KIND === 'test' ? 'check' : 'quiz'), mode: 'practice', status: 'open', due: '', time: 0, shuffle: true, showKey: false, periods: [], lab: KIND === 'test' ? 'test' : 'quiz', kind: 'weekly', level: '', read: false, rubric: null, qs: sel });
    };
    draw2();
  }
  function bankAns(q) { if (q.type === 'short') return 'Answer: ' + q.k.join(' / '); if (q.type === 'tf') return 'Answer: ' + (q.k ? 'True' : 'False'); if (q.type === 'write') return 'Writing task. ' + (q.why || ''); return 'Answer: ' + q.choices[q.k]; }

  /* --- list --- */
  function paneList() {
    var test = KIND === 'test';
    var h = '<div class="row"><button type="button" class="primary" id="newQ">＋ New ' + (test ? 'test' : 'quiz') + '</button><button type="button" id="reload">↻ Refresh</button>' + (!test ? '<button type="button" id="pubWeeks">📚 Publish many weeks…</button>' : '') + '</div><p class="muted small">Answer keys are kept in your account only. A <b>Test</b> pops up on every page of the class site until the student hands it in.</p>';
    h += quizzes.length ? '<div class="tbl"><table class="tests"><thead><tr><th>Name</th><th>Type</th><th>Status</th><th>Done</th><th>Avg</th><th></th></tr></thead><tbody>' + quizzes.map(function (q) {
      var rs = results.filter(function (x) { return x.quiz === q.id; }), sc = rs.filter(function (x) { return x.total > 0; }) /* writing-only (teacher-scored): no data, not 0% */, avg = sc.length ? Math.round(100 * sc.reduce(function (s, x) { return s + x.score / Math.max(1, x.total); }, 0) / sc.length) + '%' : '–';
      return '<tr><td><b>' + esc(q.title) + '</b><div class="muted small">' + q.n + ' Qs' + (q.n < MIN_Q && q.kind !== 'placement' ? ' · <b>' + SHORT_Q + '</b>' : '') + (q.level ? ' · version ' + (GNUM[q.level] || esc(q.level)) : '') + (q.kind === 'placement' ? ' · placement' : '') + (q.due ? ' · due ' + esc(q.due) : '') + ((q.periods || []).length ? ' · ' + esc(q.periods.join(', ')) : '') + '</div></td><td>' + (q.mode === 'test' ? '<span class="pill t">' + (test ? 'Summative' : 'Test') + '</span>' : (test ? 'Formative' : 'Practice')) + '</td><td>' + (q.status === 'closed' ? '<span class="pill">Not live</span>' : '<span class="pill g">● Live</span>') + '</td><td data-l="Done">' + rs.length + '</td><td data-l="Avg">' + avg + '</td>' +
        '<td><div class="acts"><button type="button" data-a="tog" data-q="' + esc(q.id) + '"' + (q.status === 'closed' ? ' class="primary"' : '') + '>' + (q.status === 'closed' ? '▶ Start ' : '■ Stop ') + (test ? 'test' : 'quiz') + '</button><button type="button" data-a="res" data-q="' + esc(q.id) + '">Results</button><button type="button" data-a="ed" data-q="' + esc(q.id) + '">Edit</button><button type="button" data-a="dup" data-q="' + esc(q.id) + '">Copy</button><button type="button" data-a="prt" data-q="' + esc(q.id) + '">🖨</button><button type="button" data-a="del" data-q="' + esc(q.id) + '" aria-label="Delete ' + esc(q.title) + '">🗑</button></div></td></tr>';
    }).join('') + '</tbody></table></div>' : '<p class="muted">Nothing yet. Use ' + (test ? '🛠 Build a test' : '📚 Make a quiz') + '.</p>';
    $('pane').innerHTML = h;
    $('newQ').onclick = function () { openEdit(null); }; $('reload').onclick = load;
    if ($('pubWeeks')) $('pubWeeks').onclick = pubWeeks;
    wire($('pane'), 'button[data-a]', function (b) { tAct(b.dataset.a, b.dataset.q); });
  }
  /* weekly quiz ids: the grammar weeks were put in a new order in Dec 2026, so old wkN quizzes (wk5, wk5-A) hold old lessons and keep their results.
     New ones get their own ids (wk5o2, wk5o2-A) and never overwrite an old wkN quiz. */
  function weekId(wk) { return 'wk' + wk + 'o2'; }
  function pubWeeks() {
    var a = +prompt('Publish practice quizzes from week… (1–40)', QGen.curWeek()); if (!a) return; var b = +prompt('…through week', a); if (!b || b < a) return;
    var lev = confirm('Make four leveled versions (levels 1–4) of each week? OK = four versions, Cancel = one version for everyone.');
    if (!confirm('Publish ' + (b - a + 1) + ' week' + (b > a ? 's' : '') + ' of quizzes' + (lev ? ' (4 versions each)' : '') + '? They open right away.')) return;
    var chain = Promise.resolve(), n = 0;
    for (var wk = a; wk <= b; wk++) (function (wk) {
      var seed = QGen.hash('pub' + wk) % 100000 + 1, g = { wk: wk, wk2: 0, n: 12, counts: null, level: '', mods: {}, mode: 'practice', time: 10, writeTask: false, stds: [], per: 3 };
      (lev ? 'ABCD'.split('') : ['']).forEach(function (L) { chain = chain.then(function () { var d = draft(g, L, seed), e = toEdit(g, d, L); e.base = weekId(wk); e.id = e.base + (L ? '-' + L : ''); e.title = 'Week ' + wk + ' quiz' + (L ? ' · ' + L + ' ' + LV[L].name : ''); $('pane').insertAdjacentHTML('beforeend', ''); return saveEdit(e); }).then(function () { n++; }); });
    })(wk);
    chain.then(function () { LabKit.toast('✅ Published ' + n + ' quizzes'); load(); }, function (e) { LabKit.toast('⚠ ' + e.message); });
  }
  function tAct(a, id) {
    var q = quizzes.filter(function (x) { return x.id === id; })[0];
    if (a === 'ed') openEdit(q, keys[id]);
    else if (a === 'dup') { var c = JSON.parse(JSON.stringify(q)); delete c.id; c.title += ' (copy)'; c.status = 'closed'; openEdit(c, keys[id]); }
    else if (a === 'del') { if (!confirm('Delete "' + q.title + '"? Students will not see it any more. Results stay in the sheet.')) return; Promise.all([api({ action: 'del', collection: 'quizzes', id: id }), api({ action: 'del', collection: 'quizkeys', id: id })]).then(load); }
    else if (a === 'res') showRes(q);
    else if (a === 'prt') { var e = normEdit(q, keys[id]); printMenu(e); }
    else if (a === 'tog') withStd(stdCodes(q), function () { var e2 = normEdit(q, keys[id]), was = q.status; e2.status = was === 'closed' ? 'open' : 'closed'; q.status = e2.status; paneList(); saveEdit(e2).then(function () { LabKit.toast(e2.status === 'open' ? '● Live: students can see it' : 'Stopped: not live'); load(); }, function (er) { q.status = was; paneList(); LabKit.toast('⚠ ' + er.message); }); });
  }

  /* ---------- editor ---------- */
  function blankQ(type) { return type === 'mc' ? { type: type, t: '', choices: ['', '', '', ''], k: 0, why: '' } : type === 'multi' ? { type: type, t: '', choices: ['', '', '', ''], k: [], why: '' } : type === 'tf' ? { type: type, t: '', k: true, why: '' } : type === 'write' ? { type: type, t: '', k: null, why: '' } : { type: type, t: '', k: [''], why: '' }; }
  function normEdit(q, key) {
    return { id: q.id, title: q.title, mode: q.mode, status: q.status || 'open', due: q.due || '', time: q.time || 0, shuffle: q.shuffle !== false, showKey: !!q.showKey, periods: (q.periods || []).slice(), lab: q.lab || (KIND === 'test' ? 'test' : 'quiz'), kind: q.kind || 'weekly', level: q.level || '', read: !!q.read, rubric: q.rubric || null, base: q.base, grade: q.grade, made: q.made,
      qs: q.qs.map(function (x, i) { var o = Object.assign({}, x, { choices: x.choices && x.choices.slice() }); var kk = key && key[i]; o.k = kk ? JSON.parse(JSON.stringify(kk.k)) : (x.type === 'multi' ? [] : x.type === 'short' ? [''] : x.type === 'tf' ? true : x.type === 'write' ? null : 0); o.why = kk ? kk.why || '' : (x.why || ''); if (kk && kk.rule) o.rule = kk.rule; return o; }) };
  }
  var editSeq = 0; // only the newest openEdit opens: a slow bench fetch never replaces an editor opened after it
  function openEdit(q, key) { var me = ++editSeq; withStd(stdCodes(q), function () { if (me === editSeq) openEdit0(q, key); }); }
  function openEdit0(q, key) {
    edit = q ? (q.qs && q.qs[0] && q.qs[0].k !== undefined && !key ? Object.assign({ status: 'open', due: '', time: 0, shuffle: true, showKey: false, periods: [] }, q) : normEdit(q, key)) : { title: '', mode: 'practice', status: 'open', due: '', time: 0, shuffle: true, showKey: false, periods: [], lab: KIND === 'test' ? 'test' : 'quiz', kind: 'weekly', level: '', read: false, rubric: null, qs: [blankQ('mc')] };
    if (!edit.periods) edit.periods = [];
    drawEdit(); show('edit'); $('teach').hidden = true;
  }
  function drawEdit() {
    var test = KIND === 'test', e = edit;
    var h = '<div class="row"><input type="text" class="wide" id="eTitle" aria-label="Title" placeholder="Title" value="' + esc(e.title) + '"></div>' +
      '<div class="grid2"><label>Type<select id="eMode"><option value="practice"' + (e.mode === 'practice' ? ' selected' : '') + '>' + (test ? 'Formative (feedback, 2 tries)' : 'Practice (feedback each question, 3 tries)') + '</option><option value="test"' + (e.mode === 'test' ? ' selected' : '') + '>' + (test ? 'Summative (2 tries)' : 'Test (2 tries, pops up)') + '</option></select></label>' +
      '<label>Status<select id="eStatus"><option value="open"' + (e.status !== 'closed' ? ' selected' : '') + '>Live (students can see it)</option><option value="closed"' + (e.status === 'closed' ? ' selected' : '') + '>Not live</option></select></label>' +
      '<label>Due<input type="date" id="eDue" value="' + esc(e.due) + '"></label><label>Minutes (0 = none)<input type="number" id="eTime" min="0" max="180" value="' + (e.time || 0) + '"></label>' +
      '<label>Version for<select id="eLevel"><option value="">Everyone</option>' + 'ABCD'.split('').map(function (k) { return '<option value="' + k + '"' + (e.level === k ? ' selected' : '') + '>Level ' + GNUM[k] + ' · ' + LV[k].name + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="mod"><label class="small"><input type="checkbox" id="eShuffle"' + (e.shuffle ? ' checked' : '') + '> Shuffle questions and choices (each student and each try)</label><label class="small"><input type="checkbox" id="eKey"' + (e.showKey ? ' checked' : '') + '> Show answers after a test (after the last try)</label><label class="small"><input type="checkbox" id="eRead"' + (e.read ? ' checked' : '') + '> 🔊 Read-aloud button</label><label class="small"><input type="checkbox" id="eRub"' + (e.rubric ? ' checked' : '') + '> Include rubric</label></div>' +
      '<div class="row" id="ePer"><span class="muted">Periods (none checked = everyone):</span></div><p class="small" id="eShort" hidden><b>' + SHORT_Q + '</b></p><div id="eQs"></div>' +
      '<div class="row"><button type="button" id="addMc">＋ Multiple choice</button><button type="button" id="addMulti">＋ Pick all</button><button type="button" id="addTf">＋ True / false</button><button type="button" id="addShort">＋ Short answer</button><button type="button" id="addWrite">＋ Writing task</button></div>' +
      '<details><summary>Paste questions</summary><p class="muted small">One per line. <code>Question | *right | wrong | wrong</code> · <code>Question | true</code> · <code>Question = answer; other spelling</code> · add <code>// why</code> at the end.</p><textarea id="paste" rows="5" aria-label="Paste questions"></textarea><div class="row"><button type="button" id="doPaste">Add these</button></div></details>' +
      '<div class="row"><button type="button" class="primary" id="save">💾 Publish</button><button type="button" id="shuf">🔀 Shuffle (new version)</button><button type="button" id="prt">🖨 Print / key / rubric</button><button type="button" id="cancel">Cancel</button><span class="muted small" id="eMsg" aria-live="polite"></span></div>';
    $('editBody').innerHTML = h; drawPeriods(); drawQs(); bindEdit();
  }
  function drawPeriods() {
    var box = $('ePer'); var list = roster.length ? roster : ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th'];
    list.forEach(function (p) { var l = document.createElement('label'); l.innerHTML = '<input type="checkbox" value="' + esc(p) + '"' + (edit.periods.indexOf(p) >= 0 ? ' checked' : '') + '> ' + esc(p); box.appendChild(l); });
  }
  function drawQs() {
    var sh = $('eShort'); if (sh) sh.hidden = edit.qs.length >= MIN_Q;
    var TN = { mc: 'Multiple choice', multi: 'Pick all that apply', tf: 'True / false', short: 'Short answer', write: 'Writing task' }, UIN = { tap: 'Tap the word', place: 'Put in the marks', blank: 'Fill the blank' };
    $('eQs').innerHTML = edit.qs.map(function (q, i) {
      var h = '<div class="qed" data-i="' + i + '"><div class="row" style="margin:0 0 6px"><b>' + (i + 1) + '.</b> <span class="muted small">' + (UIN[q.ui] || (q.say ? 'Listen and pick' : TN[q.type])) + '</span>' + (q.src ? ' <span class="tag">' + esc(QGen.SRC[q.src] || q.src) + '</span>' : '') + (q.std ? ' <span class="tag">' + esc(q.std) + '</span>' : '') + (q.lvl ? ' <span class="tag">Level ' + q.lvl + '</span>' : '') + '<span style="flex:1"></span>' +
        (q.src && q.src !== 'pre' && q.src !== 'post' ? '<button type="button" data-x="re" aria-label="Swap for another question">🔁</button>' : '') + '<button type="button" data-x="up" aria-label="Move up">↑</button><button type="button" data-x="down" aria-label="Move down">↓</button><button type="button" data-x="rm" aria-label="Remove question">🗑</button></div>' +
        (q.passage && (!i || edit.qs[i - 1].passage !== q.passage) ? '<div class="passage small"><b>Passage</b> <span class="muted">(shown above each of its questions)</span>\n' + esc(q.passage) + '</div>' : '') +
        '<textarea rows="2" data-f="t" placeholder="' + (q.type === 'write' ? 'Writing prompt' : 'Question') + '" aria-label="Question ' + (i + 1) + '">' + esc(q.t) + '</textarea>';
      if (q.ui === 'tap' || q.ui === 'place') h += '<div class="small" style="margin:6px 0">' + (q.ui === 'tap' ? 'Sentence: ' + esc(q.s) + '<br>' : 'Marks: ' + q.marks.map(esc).join(' ') + '<br>') + '<b>Answer:</b> ' + esc(keyText(q, { k: q.k })) + ' <span class="muted">(sentence and answer are view only here)</span></div>'; // full editing of the words and gaps is not built
      else if (q.type === 'mc' || q.type === 'multi') h += (q.ui === 'blank' ? '<div class="small" style="margin:6px 0">Sentence: ' + esc(q.s) + ' <span class="muted">(view only)</span></div>' : '') + (q.say ? '<div class="small" style="margin:6px 0">Read aloud: “' + esc(q.say) + '” <span class="muted">(view only)</span></div>' : '') + q.choices.map(function (c, j) { var on = q.type === 'multi' ? q.k.indexOf(j) >= 0 : q.k === j; return '<div class="ch"><input type="' + (q.type === 'multi' ? 'checkbox' : 'radio') + '" name="k' + i + '" data-k="' + j + '"' + (on ? ' checked' : '') + ' aria-label="Right answer"><input type="text" data-c="' + j + '" value="' + esc(c) + '" placeholder="Choice ' + (j + 1) + '"></div>'; }).join('') + '<button type="button" data-x="addc" class="small">＋ choice</button>';
      else if (q.type === 'tf') h += '<div class="row"><label><input type="radio" name="k' + i + '" data-tf="true"' + (q.k ? ' checked' : '') + '> True</label><label><input type="radio" name="k' + i + '" data-tf="false"' + (!q.k ? ' checked' : '') + '> False</label></div>';
      else if (q.type === 'short') h += '<input type="text" class="wide" data-f="short" value="' + esc((q.k || []).join('; ')) + '" placeholder="Accepted answers, separated by ;">' + (q.wb ? '<input type="text" class="wide" data-f="wb" value="' + esc(q.wb.join(', ')) + '" placeholder="Word bank" style="margin-top:6px">' : '');
      else h += '<input type="text" class="wide" data-f="frame" value="' + esc(q.frame || '') + '" placeholder="Sentence starter (optional)">';
      return h + '<input type="text" class="wide" data-f="why" value="' + esc(q.why) + '" placeholder="' + (q.type === 'write' ? 'Model answer (shown to you and after a practice try)' : 'Why (shown after answering, optional)') + '" style="margin-top:6px"></div>';
    }).join('');
    $('eQs').querySelectorAll('.qed').forEach(function (box) {
      var i = +box.getAttribute('data-i'), q = edit.qs[i];
      box.oninput = box.onchange = function (ev) {
        var t = ev.target;
        if (t.dataset.f === 't') q.t = t.value; else if (t.dataset.f === 'why') q.why = t.value; else if (t.dataset.f === 'frame') q.frame = t.value;
        else if (t.dataset.f === 'wb') q.wb = t.value.split(',').map(function (s) { return s.trim(); }).filter(String);
        else if (t.dataset.f === 'short') q.k = t.value.split(';').map(function (s) { return s.trim(); }).filter(String);
        else if (t.dataset.c != null) q.choices[+t.dataset.c] = t.value;
        else if (t.dataset.tf) q.k = t.dataset.tf === 'true';
        else if (t.dataset.k != null) { var j = +t.dataset.k; if (q.type === 'multi') { q.k = q.k.filter(function (x) { return x !== j; }); if (t.checked) q.k.push(j); } else q.k = j; }
      };
      wire(box, 'button[data-x]', function (b) {
        var x = b.dataset.x;
        if (x === 'rm') edit.qs.splice(i, 1); else if (x === 'addc') q.choices.push('');
        else if (x === 're') { var nq = q.bid ? QGen.benchSwap(q.std, q.bid, edit.qs.map(function (y) { return y.bid; })) : swapQ(q); if (nq) { nq.std = q.std || nq.std; edit.qs[i] = nq; if (q.bid && nq.passage) benchSortPass(nq.passage, q.std); } else LabKit.toast('No other question like that.'); }
        else { var j = x === 'up' ? i - 1 : i + 1; if (j < 0 || j >= edit.qs.length) return; edit.qs[i] = edit.qs[j]; edit.qs[j] = q; }
        drawQs();
      });
    });
  }
  function benchSortPass(pass, code) { // after a swap a passage's bench questions go back into bench order, in the places they already hold
    var B = QGen.data.std[code].bench.map(function (x) { return x.id; }), at = [], g = [];
    edit.qs.forEach(function (x, j) { if (x.passage === pass) { at.push(j); g.push(x); } });
    g.sort(function (a, b) { return B.indexOf(a.bid) - B.indexOf(b.bid); }); at.forEach(function (j, n) { edit.qs[j] = g[n]; });
  }
  function swapQ(q) { // another question of the same part and kind from the same week(s)
    var wk = (q.rule && QGen.weekOfRule(q.rule)) || q.wk || (edit.weeks && edit.weeks[0]) || QGen.curWeek(), have = edit.qs.map(function (x) { return x.t; });
    var pool = QGen.candidates(wk, { salt: String(Math.floor(Math.random() * 99)) }).filter(function (c) { return c.src === q.src && c.sub === q.sub && have.indexOf(c.t) < 0; });
    if (!pool.length) pool = QGen.candidates(wk).filter(function (c) { return c.src === q.src && have.indexOf(c.t) < 0; });
    return pool.length ? JSON.parse(JSON.stringify(pool[Math.floor(Math.random() * pool.length)])) : null;
  }
  function parsePaste(txt) {
    return txt.split(/\n+/).map(function (l) { return l.trim(); }).filter(String).map(function (l) {
      var why = ''; var w = l.indexOf('//'); if (w > 0) { why = l.slice(w + 2).trim(); l = l.slice(0, w).trim(); }
      if (l.indexOf('|') < 0 && l.indexOf('=') > 0) { var p = l.split('='); return { type: 'short', t: p[0].trim(), k: p.slice(1).join('=').split(';').map(function (s) { return s.trim(); }).filter(String), why: why }; }
      var parts = l.split('|').map(function (s) { return s.trim(); }), t = parts.shift();
      if (parts.length === 1 && /^(true|false|t|f)$/i.test(parts[0])) return { type: 'tf', t: t, k: /^t/i.test(parts[0]), why: why };
      var k = [], ch = parts.map(function (c, j) { if (c.charAt(0) === '*') { k.push(j); return c.slice(1).trim(); } return c; });
      return k.length > 1 ? { type: 'multi', t: t, choices: ch, k: k, why: why } : { type: 'mc', t: t, choices: ch, k: k[0] || 0, why: why };
    });
  }
  function readEdit() {
    edit.title = $('eTitle').value.trim(); edit.mode = $('eMode').value; edit.status = $('eStatus').value; edit.due = $('eDue').value; edit.time = Math.max(0, +$('eTime').value || 0); edit.level = $('eLevel').value; edit.shuffle = $('eShuffle').checked; edit.showKey = $('eKey').checked; edit.read = $('eRead').checked;
    edit.rubric = $('eRub').checked ? (edit.rubric || QGen.rubric({ focus: 'the writing skill' })) : null;
    edit.periods = [].slice.call($('ePer').querySelectorAll('input:checked')).map(function (x) { return x.value; });
  }
  function bindEdit() {
    ['Mc', 'Multi', 'Tf', 'Short', 'Write'].forEach(function (n) { $('add' + n).onclick = function () { var nq = blankQ(n.toLowerCase()); if (edit.defStd) nq.std = edit.defStd; edit.qs.push(nq); drawQs(); $('eQs').lastElementChild.querySelector('textarea').focus(); }; });
    $('doPaste').onclick = function () { var add = parsePaste($('paste').value); if (!add.length) return; edit.qs = edit.qs.filter(function (q) { return q.t; }).concat(add.map(function (a) { if (edit.defStd) a.std = edit.defStd; return a; })); $('paste').value = ''; drawQs(); LabKit.toast('Added ' + add.length + ' question' + (add.length > 1 ? 's' : '')); };
    $('cancel').onclick = function () { show('home'); };
    $('save').onclick = function () {
      readEdit(); var bad = validate(edit); if (bad) { $('eMsg').textContent = '⚠ ' + bad; return; }
      $('eMsg').textContent = 'Saving…';
      saveEdit(edit).then(function () { LabKit.toast('💾 Saved'); TAB = 'list'; show('home'); load(); }, function (er) { $('eMsg').textContent = '⚠ ' + er.message; });
    };
    $('shuf').onclick = function () {
      readEdit(); var g = edit.gen || G();
      if (edit.preset) { if (!confirm('Make a brand new version with different questions?')) return; var pe = stdBuild(edit.preset.codes, edit.preset.kind, { period: edit.periods[0] || '', n: edit.preset.n, mix: edit.preset.mix, c: edit.preset.c }); delete pe.short; pe.id = edit.id; pe.title = edit.title; pe.status = edit.status; pe.due = edit.due; pe.periods = edit.periods; openEdit(pe); return; }
      if (edit.kind === 'placement') { LabKit.toast('Open the Pre & post tests tab and choose Version 2 or 3.'); return; }
      if (!confirm('Make a brand new version? Questions you changed by hand will be replaced.')) return;
      var seed = Math.floor(Math.random() * 1e6) + 1, d = draft(g, edit.level || g.level, seed), keep = { id: edit.id, title: edit.title, status: edit.status, due: edit.due, periods: edit.periods };
      var e = toEdit(g, d, edit.level || g.level); Object.keys(keep).forEach(function (k) { if (keep[k] != null && keep[k] !== '') e[k] = keep[k]; }); e.mode = edit.mode; openEdit(e);
    };
    $('prt').onclick = function () { readEdit(); printMenu(edit); };
  }
  function validate(e) {
    var bad = !e.title ? 'Give it a title.' : !e.qs.length ? 'Add a question.' : '';
    e.qs.forEach(function (q, i) {
      if (bad) return;
      if (q.choices) q.choices = q.choices.map(function (c) { return c.trim(); });
      if (!q.t.trim()) bad = 'Question ' + (i + 1) + ' is empty.';
      else if (q.choices && q.choices.filter(String).length < 2) bad = 'Question ' + (i + 1) + ' needs at least 2 choices.';
      else if (q.type === 'mc' && !q.choices[q.k]) bad = 'Question ' + (i + 1) + ': mark the right choice.';
      else if (q.type === 'multi' && !q.k.length) bad = 'Question ' + (i + 1) + ': check the right choices.';
      else if (q.type === 'short' && !(q.k || []).some(function (x) { return String(x).trim(); })) bad = 'Question ' + (i + 1) + ': type an accepted answer.';
    });
    return bad;
  }
  function today_() { return new Date().toLocaleDateString('en-CA'); } // yyyy-mm-dd, used to see when each standards quiz was last made
  var CAP = 28000; // one Sheets cell holds 50,000 characters; keep well under
  function saveEdit(e) {
    var bad = validate(e); if (bad) return Promise.reject(new Error(bad));
    var qs = JSON.parse(JSON.stringify(e.qs));
    qs.forEach(function (q) { if (!q.choices) return; var map = [], kept = []; q.choices.forEach(function (c, j) { if (c) { map[j] = kept.length; kept.push(c); } }); q.choices = kept; q.k = q.type === 'multi' ? q.k.map(function (j) { return map[j]; }).filter(function (x) { return x != null; }) : map[q.k]; });
    var id = e.id || 'q' + Date.now().toString(36) + Math.floor(Math.random() * 99);
    var pub = { title: e.title, mode: e.mode, status: e.status, due: e.due, time: e.time, shuffle: e.shuffle, showKey: e.showKey, periods: e.periods, lab: e.lab, kind: e.kind, level: e.level || '', read: !!e.read, rubric: e.rubric || null, base: e.base || '', grade: e.grade || 0, made: e.made || today_(),
      qs: qs.map(pubQ) };
    if (!pub.level) delete pub.level;
    var key = qs.map(keyQ);
    var a = JSON.stringify(pub), b = JSON.stringify(key), pl = poolFor(e, qs);
    if (a.length > CAP || b.length > CAP) return Promise.reject(new Error('Too long to save (' + a.length + ' characters, max about ' + CAP + '). Split it into two.'));
    return (pl ? api({ action: 'save', collection: 'quizpool', id: id, data: pl }) : Promise.resolve()).then(function () { return api({ action: 'save', collection: 'quizkeys', id: id, data: b }); }).then(function () { return api({ action: 'save', collection: 'quizzes', id: id, data: a }); });
  }
  function pubQ(q) { var o = { type: q.type, t: q.t.trim() }; if (q.choices) o.choices = q.choices; ['src', 'std', 'part', 'skill', 'wb', 'frame', 'passage', 'ui', 's', 'marks', 'say', 'bid'].forEach(function (f) { if (q[f]) o[f] = q[f]; }); return o; }
  function keyQ(q) { var o = { k: q.type === 'write' ? null : q.k, why: (q.why || '').trim() }; if (q.rule) o.rule = q.rule; return o; } // rule (grammar lesson name) stays in the teacher-only key: it can hint the answer
  /* ---------- fresh questions every try ----------
     A quiz made by a builder (weekly quiz, standards quiz or test) also saves a teacher-only pool (collection quizpool, same id): its own questions first, then more
     from the same builder with other seeds. pool = { ps: [passage texts], it: [[question as published (passage = index into ps), key, slot, id]] }.
     slot = source | standard | level: the server (Code.gs quizDeal_) deals each student try the same number per slot as the quiz, questions this student has not
     seen first, then the least recently seen; a passage comes whole. A quiz edited after publishing no longer matches its pool and stays fixed. */
  function slotOf(q, i) { return q.src && q.type !== 'write' ? [q.src, QGen.stdNorm(q.std) || '', q.lvl || 0].join('|') : '#' + i; } // a hand-made question or a writing task: its own slot, never swapped
  function poolFor(e, qs) {
    var more = e.preset ? function (s) { return stdBuild(e.preset.codes, e.preset.kind, Object.assign({}, e.preset, { seed: s })).qs; } : e.gen ? function (s) { return draft(e.gen, e.level, s).qs; } : null;
    if (!more || e.kind === 'placement') return null;
    var ps = [], it = [], ids = {}, size = 0, add = function (q, slot, cap) { // cap: an extra question that would push the pool past POOLCAP is left out
      var o = pubQ(q), id = QGen.hash(JSON.stringify([o.t, o.s || '', o.choices || [], o.passage || ''])).toString(36), x, txt = o.passage, pi = -1, len = 0;
      if (ids[id]) return false;
      if (txt) { pi = ps.indexOf(txt); if (pi < 0) len = txt.length; o.passage = pi < 0 ? ps.length : pi; }
      x = [o, keyQ(q), slot, id]; len += JSON.stringify(x).length;
      if (cap && size + len > POOLCAP) return false;
      ids[id] = 1; if (txt && pi < 0) ps.push(txt); size += len; it.push(x); return true;
    };
    qs.forEach(function (q, i) { add(q, slotOf(q, i)); });
    var n = it.length, slots = {}; it.forEach(function (x) { slots[x[2]] = 1; });
    for (var s = 1, dry = 0; s <= 24 && dry < 4 && size < POOLCAP; s++) { // stop after 4 builds in a row bring nothing new
      var got = 0; (more((+e.seed || 1) * 31 + s) || []).forEach(function (q) { var sl = slotOf(q, -1); if (size < POOLCAP && slots[sl] && add(q, sl, true)) got++; });
      dry = got ? 0 : dry + 1;
    }
    return it.length > n ? JSON.stringify({ ps: ps, it: it }) : null;
  }
  var POOLCAP = 30000; // under one Sheets cell (50,000 characters)

  /* ---------- print: student copy, answer key, rubric ---------- */
  function printMenu(e) {
    var o = prompt('Print which?\n1 = student copy\n2 = answer key\n3 = rubric\n4 = student copy + key + rubric', '4'); if (!o) return;
    printDoc(e, { 1: ['s'], 2: ['k'], 3: ['r'], 4: ['s', 'k', 'r'] }[o.trim()] || ['s', 'k', 'r']);
  }
  function printDoc(e, parts) {
    var hd = function (t) { return '<div class="hd"><div><h1>' + esc(e.title) + '</h1><div>' + t + '</div></div><div>Name: ____________________ &nbsp; Period: ____ &nbsp; Date: ________</div></div>'; };
    var L = e.level ? ' · Version ' + e.level + ' ' + LV[e.level].name : '', hasW = e.qs.some(function (q) { return q.type === 'write'; });
    var qh = function (key) {
      return e.qs.map(function (q, i) {
        var t = q.ui ? q.t.replace(/\b(Tap|Click)\b/g, 'Circle').replace(/\b(tap|click)\b/g, 'circle').replace(/\bDrag\b/g, 'Write').replace(/\bdrag\b/g, 'write') : q.t, big = '<div style="margin:6px 0 6px 22px;font-size:14pt;line-height:2.2">';
        var h = (q.passage && (!i || e.qs[i - 1].passage !== q.passage) ? '<div class="q wb">' + esc(q.passage).replace(/\n/g, '<br>') + '</div>' : '') + '<div class="q"><b>' + (i + 1) + '.</b> ' + esc(t).replace(/\n/g, '<br>');
        if (q.ui === 'tap') h += big + q.s.split(' ').map(function (x, j) { return key && (q.type === 'multi' ? q.k.indexOf(j) >= 0 : q.k === j) ? '<span class="k">' + esc(x) + '</span>' : esc(x); }).join(' ') + '</div>';
        else if (q.ui === 'place') h += key ? big + '<span class="k">' + esc(keyText(q, { k: q.k })) + '</span> ✔</div>' : big + q.s.split(' ').map(esc).join(' &nbsp;&nbsp;&nbsp; ') + '</div><div style="margin-left:22px">Marks to add: ' + q.marks.map(function (m) { return '<b>' + esc(m) + '</b>'; }).join(' &nbsp; ') + '</div>';
        else if (q.ui === 'blank' || q.say) h += (q.ui === 'blank' ? big + esc(q.s).replace(/_{2,}/, '__________') + '</div>' : '<div style="margin-left:22px">' + (key ? '<i>Read aloud: “' + esc(q.say) + '”</i>' : '🔊 Listen as your teacher reads the sentence.') + '</div>') + q.choices.map(function (c, j) { var isK = q.k === j; return '<div style="margin:2px 0 2px 22px">' + (key && isK ? '<span class="k">' : '') + '<b>' + 'ABCDEF'.charAt(j) + '</b>) ' + esc(c) + (key && isK ? '</span> ✔' : '') + '</div>'; }).join('');
        else if (q.type === 'mc' || q.type === 'multi') h += q.choices.map(function (c, j) { var isK = q.type === 'multi' ? q.k.indexOf(j) >= 0 : q.k === j; return '<div style="margin:2px 0 2px 22px">' + (key && isK ? '<span class="k">' : '') + '<b>' + 'ABCDEF'.charAt(j) + '</b>) ' + esc(c) + (key && isK ? '</span> ✔' : '') + '</div>'; }).join('');
        else if (q.type === 'tf') h += '<div style="margin-left:22px">' + (key ? '<span class="k">' + (q.k ? 'True' : 'False') + '</span> ✔' : 'True &nbsp; False') + '</div>';
        else if (q.type === 'short') h += (q.wb && !key ? '<div class="wb">Word bank: ' + q.wb.map(esc).join(' · ') + '</div>' : '') + (key ? '<div style="margin-left:22px"><span class="k">' + esc((q.k || []).join(' / ')) + '</span> ✔</div>' : '<div class="ln"></div>');
        else h += (q.frame && !key ? '<div style="margin-left:22px"><i>Sentence starter: ' + esc(q.frame) + '</i></div>' : '') + (key ? '<div style="margin-left:22px"><i>Model: ' + esc(q.why || '') + '</i><br>Score with the rubric (0–4).</div>' : '<div class="ln"></div><div class="ln"></div><div class="ln"></div><div class="ln"></div><div class="ln"></div>');
        if (key && q.why && q.type !== 'write') h += '<div style="margin-left:22px;font-size:10pt"><i>Why: ' + esc(q.why) + '</i></div>';
        return h + '</div>';
      }).join('');
    };
    var out = '';
    if (parts.indexOf('s') >= 0) out += '<div class="pg">' + hd('Student copy' + L + (e.time ? ' · ' + e.time + ' minutes' : '')) + qh(false) + '</div>';
    if (parts.indexOf('k') >= 0) out += '<div class="pg">' + hd('ANSWER KEY' + L) + qh(true) + '</div>';
    if (parts.indexOf('r') >= 0) {
      var rub = e.rubric || QGen.rubric({ focus: 'the writing skill' });
      out += '<div class="pg">' + hd('Rubric' + L) + (hasW || e.rubric ? '<table><tr><th>Criterion</th>' + QGen.RUBRIC_LV.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr>' + rub.map(function (c) { return '<tr><td><b>' + esc(c.n) + '</b></td>' + c.d.map(function (d) { return '<td>' + esc(d) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table><p>Score ____ / 16</p>' : '') +
        '<h3>Scoring guide (multiple choice and short answer)</h3><table><tr><th>Score</th><th>Level</th><th>Next step</th></tr><tr><td>90–100%</td><td>Exceeds</td><td>Extend with the level 4 version or a writing task.</td></tr><tr><td>75–89%</td><td>Proficient</td><td>Keep going; reteach the missed questions.</td></tr><tr><td>60–74%</td><td>Approaching</td><td>Small-group reteach, then retake.</td></tr><tr><td>Below 60%</td><td>Not yet</td><td>Use the level 1 or 2 version and scaffolds.</td></tr></table></div>';
    }
    $('printArea').innerHTML = out; setTimeout(function () { window.print(); }, 60);
  }

  /* ---------- results and ability groups ---------- */
  function who(e) { return String(e).split('@')[0].replace(/[._]/g, ' '); }
  function showRes(q) {
    resQ = q; var full = quizzes.filter(function (x) { return x.id === q.id; })[0] || q, rs = results.filter(function (x) { return x.quiz === q.id; }).sort(function (a, b) { return who(a.who) < who(b.who) ? -1 : 1; }), key = keys[q.id] || [];
    $('hRes').textContent = 'Results: ' + q.title;
    var ia = full.qs.map(function (x, i) { var n = rs.filter(function (r) { return r.right && r.right[i]; }).length; return rs.length ? Math.round(100 * n / rs.length) : 0; });
    var wq = []; full.qs.forEach(function (x, i) { if (x.type === 'write') wq.push(i); });
    var h = (rs.length ? '<div class="tbl"><table><thead><tr><th>Student</th><th>Score</th><th>%</th><th>Time</th><th>Tries</th><th>Handed in</th></tr></thead><tbody>' + rs.map(function (r) {
      return '<tr><td>' + esc(who(r.who)) + '</td><td>' + r.score + '/' + r.total + '</td><td>' + Math.round(100 * r.score / Math.max(1, r.total)) + '%</td><td>' + Math.floor(r.secs / 60) + 'm ' + (r.secs % 60) + 's' + (r.late ? ' <b title="Handed in after the time limit">⏰ ' + r.late + ' min late</b>' : '') + '</td><td>' + (r.tries || 1) + '</td><td>' + esc(new Date(r.t).toLocaleString()) + '</td></tr>';
    }).join('') + '</tbody></table></div>' : '<p class="muted">Nobody has handed this in yet.</p>') +
      '<h3>Question by question</h3><p class="muted small">Low bars show what to reteach.' + (rs.some(function (r) { return r.qi; }) ? ' Each try gets its own questions, so each bar is one place in the quiz (same standard and level), not one question.' : '') + '</p><div class="ia">' + full.qs.map(function (x, i) { return x.type === 'write' ? '' : '<span>' + (i + 1) + '.</span><div class="bar" style="margin:0" title="' + esc(qLine(x)) + '"><i style="width:' + ia[i] + '%;background:' + (ia[i] < 60 ? '#c0392b' : 'var(--ok)') + '"></i></div><span>' + ia[i] + '%</span>'; }).join('') + '</div>';
    if (wq.length && rs.length) {
      h += '<h3>✍️ Writing to score</h3><p class="muted small">Score each response 0–4 using the rubric. Scores save to the student\'s result.</p>';
      wq.forEach(function (i) { h += '<h4>Q' + (i + 1) + ': ' + esc(full.qs[i].t.split('\n')[0]) + '</h4>' + rs.map(function (r) { var s = (r.ws || [])[i]; return '<div class="qed"><b>' + esc(who(r.who)) + '</b><div style="white-space:pre-wrap;margin:6px 0">' + esc((r.ans || [])[i] || '(blank)') + '</div>' + (wolds(r, i).length ? wolds(r, i).map(function (w) { return '<div class="small muted">Earlier try (score: ' + (w.s == null ? 'not scored' : w.s) + ')</div><div class="muted" style="white-space:pre-wrap;margin:6px 0">' + esc(w.a) + '</div>'; }).join('') + '<div class="small">The higher score counts.</div>' : '') + '<label class="small">Score 0–4 <input type="number" min="0" max="4" style="width:70px" data-w="' + i + '" data-who="' + esc(r.who) + '" value="' + (s == null ? '' : s) + '"></label></div>'; }).join(''); });
      h += '<div class="row"><button type="button" class="primary" id="wSave">💾 Save writing scores</button><span id="wMsg" class="muted small"></span></div>';
    }
    $('resBody').innerHTML = h; show('res'); $('teach').hidden = true;
    if ($('wSave')) $('wSave').onclick = function () {
      var by = {}; $('resBody').querySelectorAll('input[data-w]').forEach(function (i) { if (i.value === '') return; (by[i.dataset.who] = by[i.dataset.who] || {})[i.dataset.w] = Math.max(0, Math.min(4, +i.value)); });
      var chain = Promise.resolve(); Object.keys(by).forEach(function (w) { var rec = results.filter(function (x) { return x.quiz === q.id && x.who === w; })[0], ws = (rec && rec.ws) || []; Object.keys(by[w]).forEach(function (i) { ws[+i] = by[w][i]; }); if (rec) rec.ws = ws; chain = chain.then(function () { return api({ action: 'qscore', quiz: q.id, who: w, ws: JSON.stringify(ws) }); }); });
      chain.then(function () { $('wMsg').textContent = '✅ Saved'; }, function (e) { $('wMsg').textContent = '⚠ ' + e.message; });
    };
  }
  function paneGroups() {
    var h = '<h3>Ability groups</h3><p class="muted small">Set by each student\'s latest pretest or posttest (same leveling as the printed scanner: a part is mastered at 2 of 3 right in a strand; levels: 1 under 1.75 · 2 1.75–2.7 · 3 2.75–3.4 · 4 3.5 and up). Change any group by hand; a hand-set group stays until you change it. Students see only the assignment version for their group.</p>';
    var ids = Object.keys(groups).sort();
    h += ids.length ? '<div class="tbl"><table><thead><tr><th>Student</th><th>Group</th><th>Level</th><th>From</th><th>Strand levels</th></tr></thead><tbody>' + ids.map(function (id) { var g = groups[id]; return '<tr><td>' + esc(who(id)) + '</td><td><select data-who="' + esc(id) + '">' + 'ABCD'.split('').map(function (k) { return '<option value="' + k + '"' + (g.g === k ? ' selected' : '') + '>' + GNUM[k] + ' · ' + GNAME[k] + '</option>'; }).join('') + '</select>' + (g.manual ? ' <span class="tag">hand-set</span>' : '') + '</td><td>' + (g.level || '') + '</td><td class="small">' + esc(g.src || '') + '</td><td class="small">' + esc(Object.keys(g.by || {}).map(function (s) { return s + ' ' + g.by[s]; }).join(' · ')) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted">No groups yet. They appear after students hand in a pretest or posttest (Pre &amp; post tests tab).</p>';
    h += '<div class="row"><button type="button" id="gCsv">⬇ Groups CSV</button></div><h3>Results by quiz</h3>' + (quizzes.length ? '<ul>' + quizzes.map(function (q) { var n = results.filter(function (x) { return x.quiz === q.id; }).length; return '<li><button type="button" data-q="' + esc(q.id) + '">' + esc(q.title) + '</button> <span class="muted small">' + n + ' handed in</span></li>'; }).join('') + '</ul>' : '<p class="muted">Nothing yet.</p>');
    $('pane').innerHTML = h;
    wire($('pane'), 'button[data-q]', function (b) { showRes(quizzes.filter(function (x) { return x.id === b.dataset.q; })[0]); });
    $('pane').querySelectorAll('select[data-who]').forEach(function (s) { s.onchange = function () { var id = s.dataset.who, g = groups[id]; g.g = s.value; g.manual = true; api({ action: 'save', collection: 'agroup', id: id, data: JSON.stringify(g) }).then(function () { LabKit.toast('Group saved: ' + who(id) + ' → ' + s.value); }, function (e) { LabKit.toast('⚠ ' + e.message); }); }; });
    if ($('gCsv')) $('gCsv').onclick = function () { dl('ability groups.csv', [['Student', 'Group', 'Level', 'Hand-set', 'From']].concat(ids.map(function (id) { var g = groups[id]; return [who(id), GNUM[g.g], g.level || '', g.manual ? 'yes' : '', g.src || '']; }))); };
  }
  function dl(name, rows) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n')], { type: 'text/csv' })); a.download = name; a.click(); }
  function bindRes() {
    $('resBack').onclick = function () { show('home'); drawTeacher(); };
    $('csv').onclick = function () {
      var rs = results.filter(function (x) { return x.quiz === resQ.id; }), full = quizzes.filter(function (x) { return x.id === resQ.id; })[0] || resQ;
      dl(resQ.title.replace(/[^\w ]+/g, '') + ' results.csv', [['Student', 'Score', 'Total', 'Percent', 'Seconds', 'Tries', 'Handed in'].concat(full.qs.map(function (_, i) { return 'Q' + (i + 1); }))].concat(rs.map(function (r) { return [who(r.who), r.score, r.total, Math.round(100 * r.score / Math.max(1, r.total)), r.secs, r.tries || 1, r.t].concat((r.right || []).map(function (x, i) { var s = [(r.ws || [])[i]].concat(wolds(r, i).map(function (w) { return w.s; })).filter(function (v) { return v != null; }); s = s.length ? Math.max.apply(null, s) : ''; return x === null ? 'W' + s : x ? 1 : 0; })); })));
    };
  }

  /* ---------- start ---------- */
  function start0(opt) {
    KIND = opt.kind || 'quiz'; buildShell(); bindTake(); bindRes();
    var id = KIND === 'test' ? 'test' : 'quiz';
    LabKit.init({
      id: id, name: KIND === 'test' ? 'Test Lab' : 'Quiz Lab', emoji: KIND === 'test' ? '📝' : '⚔️',
      save: function () { return prefs; }, load: function (o) { prefs = Object.assign(prefs, o || {}); },
      badges: [{ id: 'perfect', e: '💯', n: 'Perfect Score', d: 'Get 100% on a quiz or test' }, { id: 'test1', e: '📝', n: 'Test Taker', d: 'Hand in your first test' }],
      onView: function () { if (LabKit.isTeacher() !== asT) { show('home'); load(); return; } if (!$('edit').hidden || !$('res').hidden) return; show('home'); },
      tour: [{ el: '#home', t: 'Your list', x: 'Tests from Mr. Miller come first. Practice quizzes come after. You can take a quiz up to 3 times, and your highest score counts.' }, { t: 'Tests', x: 'A test pops up on the class site every time you visit until you hand it in. You can take a test up to 2 times, and your highest score counts, so take your time.' }]
    });
    if (MOCK && /teacher/.test(location.search)) LabKit.setTeacher(true);
    load();
  }
  return { start: start0, groupOf: groupOf, strandLevel: strandLevel, orderFor: orderFor, _api: api, _stdBuild: function (codes, kind, o, c) { cfg = c || cfg || defCfg(); return stdBuild(codes, kind, o); }, _saveEdit: saveEdit, _dealPool: dealPool, _weekEdit: function (g, L, seed) { return toEdit(g, draft(g, L, seed), L); }, _poolOk: poolOk, _poolQ: poolQ }; // _stdBuild, _saveEdit: for tests/std-bank.test.js; _dealPool etc.: tests/fresh-tries.test.js
})();
