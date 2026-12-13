/* Shared by grades.html and reports.html (teacher only): backend calls, a student/period picker, and the Character report HTML.
   Needs standards-rubrics.js first. Add ?mock to the page address to test with made-up students (no server).
   Backend actions used: classlabs (every student's lab totals), stdresults (quiz/test level per standard), charreport (NEW, see the owner's report: attendance, trips, pencils, citizenship marks). */
(function (root) {
  'use strict';
  var API = 'https://script.google.com/a/macros/gdoe.net/s/AKfycbxFMNKW97PUYM0a6Wle1f2ODBtPpTvEH3FlNR_a8adfiN_IWmTWAFjS2CgRUwD8vdMS/exec';
  var MOCK = /[?&]mock(\b|=)/.test(location.search);
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---- made-up data for ?mock ---- */
  function seed(n) { var s = n * 9301 + 49297; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  var FIRST = ['Ana', 'Ben', 'Cara', 'Dion', 'Ella', 'Finn', 'Gia', 'Hugo', 'Ivy', 'Jon', 'Kai', 'Lia', 'Mo', 'Nia', 'Ota', 'Pia', 'Quin', 'Rae'], LAST = ['Cruz', 'Santos', 'Reyes', 'Tenorio', 'Blas', 'Perez'];
  function mockData() {
    var rows = [], quiz = [], labIds = Object.keys(MMStandards.LABS), chars = [];
    FIRST.forEach(function (f, i) {
      var r = seed(i + 3), per = 'Period ' + (2 + (i % 3) * 2), em = f.toLowerCase() + '@student.test', labs = {}, name = f + ' ' + LAST[i % LAST.length];
      labIds.forEach(function (id) { if (r() < 0.45) { var k = MMStandards.LABS[id].kind; labs[id] = { i: k === 'items' ? Math.round(r() * 80) : 0, s: Math.round(r() * 12) }; } });
      labs.grammar = { i: Math.round(r() * 90) + 5, s: 3 }; labs.writing = { i: 0, s: Math.round(r() * 12) + 1 };
      rows.push({ em: em, name: name, period: per, labs: labs });
      ['L.6.1', 'L.6.2', 'L.6.4', 'RL.6.1', 'W.6.3'].forEach(function (c, j) { if (r() < 0.7) { var n = 5, ok = Math.round(r() * 5), pct = Math.round(100 * ok / n); quiz.push({ who: em, name: name, period: per, quiz: 'q' + j, title: 'Unit ' + (j + 1) + ' ' + (j % 2 ? 'Test' : 'Quiz'), lab: j % 2 ? 'test' : 'quiz', std: c, c: ok, n: n, pct: pct, level: pct >= 90 ? 4 : pct >= 75 ? 3 : pct >= 60 ? 2 : 1 }); } });
      var att = [], marks = [], trips = [], pens = [], d = function (k) { return '2026-1' + (k % 2) + '-' + ('0' + (1 + k % 27)).slice(-2); };
      for (var k = 0; k < Math.round(r() * 3); k++) att.push({ k: d(k + i), p: per, st: r() < 0.5 ? 'Absent' : 'Tardy', tm: '8:05 AM' });
      for (k = 0; k < Math.round(r() * 8); k++) trips.push({ k: d(k + 2), p: per, type: 'Normal restroom', mins: 3 + Math.round(r() * 5) });
      for (k = 0; k < Math.round(r() * 4); k++) pens.push({ k: d(k + 5), p: per, back: r() < 0.7, late: false });
      for (k = 0; k < Math.round(r() * 12); k++) marks.push({ k: d(k + 3), n: 1, note: '' });
      chars.push({ em: em, name: name, periods: [per], since: '2026-10-05', att: att, trips: trips, pens: pens, marks: marks });
    });
    return { classlabs: { ok: true, rows: rows }, stdresults: { ok: true, rows: quiz }, stdtries: { ok: true, rows: [{ em: FIRST[0].toLowerCase() + '@student.test', tries: { 'L.6.1': [{ m: 'm1', c: 4, n: 5, pct: 80, level: 3, g: 'C', k: 'quiz' }, { m: 'm2', c: 5, n: 5, pct: 100, level: 4, g: 'C', k: 'test' }] } }] }, charreport: { ok: true, rows: chars, one: 20, two: 10 } };
  }
  var MD = null;

  function api(params) {
    if (MOCK) { MD = MD || mockData(); return new Promise(function (ok) { setTimeout(function () { ok(MD[params.action] || { ok: false, error: 'No mock for ' + params.action }); }, 80); }); }
    return new Promise(function (resolve, reject) {
      var cb = 'cb' + Date.now() + Math.floor(Math.random() * 1e6), sc = document.createElement('script'), t = setTimeout(function () { clean(); reject(new Error('The server did not answer. Sign in to your school account, then reload.')); }, 30000);
      function clean() { clearTimeout(t); try { delete window[cb]; } catch (e) { window[cb] = undefined; } sc.remove(); }
      window[cb] = function (d) { clean(); resolve(d); }; params.callback = cb;
      sc.src = API + '?' + new URLSearchParams(params).toString(); sc.onerror = function () { clean(); reject(new Error('Offline. Check your connection.')); };
      document.head.appendChild(sc);
    });
  }
  /* -> {rows, quiz: {email: [stdresults rows]}, quizErr} */
  function loadLabs() {
    return Promise.all([api({ action: 'classlabs' }), api({ action: 'stdresults' }).catch(function (e) { return { ok: false, error: e.message }; }), api({ action: 'stdtries' }).catch(function () { return { ok: false }; })]).then(function (r) {
      if (!r[0] || !r[0].ok) throw new Error((r[0] && r[0].error) || 'Could not read the Labs records.');
      var quiz = {}, extra = r[2] && r[2].ok ? MMStandards.triesToRows(r[2].rows) : []; extra.forEach(function (x) { (quiz[x.who] = quiz[x.who] || []).push(x); });
      if (r[1] && r[1].ok) (r[1].rows || []).forEach(function (x) { (quiz[String(x.who).toLowerCase()] = quiz[String(x.who).toLowerCase()] || []).push(x); });
      var rows = (r[0].rows || []).slice().sort(function (a, b) { return pnum(a.period) - pnum(b.period) || String(a.name || a.em).localeCompare(String(b.name || b.em)); });
      return { rows: rows, quiz: quiz, quizErr: r[1] && r[1].ok ? '' : (r[1] && r[1].error) || 'Quiz and test results did not load.' };
    });
  }
  function pnum(p) { return parseInt(String(p).replace(/\D+/g, ''), 10) || 99; }
  function periodsOf(rows) { var o = {}; rows.forEach(function (r) { if (r.period) o[r.period] = 1; }); return Object.keys(o).sort(function (a, b) { return pnum(a) - pnum(b) || (a < b ? -1 : 1); }); }

  /* ---- picker: periods (several), a quick All, a name search, tick names ---- */
  function Picker(el, rows, onChange, simple) {
    var P = periodsOf(rows), selP = {}, selS = {}, q = '';
    function members() { return rows.filter(function (r) { return selP[r.period] || selS[r.em]; }); }
    function draw() {
      var shown = rows.filter(function (r) { return (!Object.keys(selP).length || selP[r.period] || selS[r.em]) && (!q || String(r.name || r.em).toLowerCase().indexOf(q) >= 0); });
      var allOn = P.length && P.every(function (p) { return selP[p]; });
      el.innerHTML = '<div class="pkrow"><button class="pill' + (allOn ? ' on' : '') + '" data-all="1">All students</button>' + P.map(function (p) { return '<button class="pill' + (selP[p] ? ' on' : '') + '" data-p="' + esc(p) + '">' + esc(p) + '</button>'; }).join('') +
        '<button class="pill ghost" data-clear="1">Clear</button><span class="pkn" id="pkn"></span></div>' +
        (simple ? '' : '<div class="pkrow"><input id="pkq" type="search" placeholder="Find a student…" value="' + esc(q) + '" autocomplete="off"><span class="sub">Tick names to add one or a few students.</span></div>') +
        (simple ? '' : '<div class="pknames">' + (shown.length ? shown.map(function (r) { var on = selP[r.period] || selS[r.em]; return '<label class="pkn1' + (on ? ' on' : '') + '"><input type="checkbox" data-em="' + esc(r.em) + '"' + (on ? ' checked' : '') + (selP[r.period] ? ' disabled' : '') + '> ' + esc(r.name || r.em) + ' <small>' + esc(r.period) + '</small></label>'; }).join('') : '<span class="sub">No student found.</span>') + '</div>');
      var n = members().length; el.querySelector('#pkn').textContent = n + ' student' + (n === 1 ? '' : 's') + ' selected';
      el.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { var p = b.dataset.p; if (selP[p]) delete selP[p]; else selP[p] = 1; draw(); onChange(members()); }; });
      el.querySelector('[data-all]').onclick = function () { if (allOn) selP = {}; else P.forEach(function (p) { selP[p] = 1; }); selS = {}; draw(); onChange(members()); };
      el.querySelector('[data-clear]').onclick = function () { selP = {}; selS = {}; q = ''; draw(); onChange([]); };
      el.querySelectorAll('[data-em]').forEach(function (c) { c.onchange = function () { if (c.checked) selS[c.dataset.em] = 1; else delete selS[c.dataset.em]; draw(); onChange(members()); }; });
      var qi = el.querySelector('#pkq'); if (qi) qi.oninput = function () { q = qi.value.trim().toLowerCase(); var pos = qi.selectionStart; draw(); var n2 = el.querySelector('#pkq'); n2.focus(); n2.setSelectionRange(pos, pos); };
    }
    draw();
    return { members: members, select: function (ems) { selS = {}; ems.forEach(function (e) { selS[e] = 1; }); draw(); onChange(members()); } };
  }

  /* ---- Character report (same facts as the Hub's Citizenship report; simple tables so it prints and converts to PDF) ---- */
  function charHtml(d, cfg) {
    cfg = cfg || {}; var one = cfg.one || 20, two = cfg.two || 10, q = cfg.quarter !== false && d.since, inQ = function (x) { return !q || x.k >= d.since; };
    var att = (d.att || []).filter(inQ), trips = (d.trips || []).filter(inQ), pens = (d.pens || []).filter(inQ), marks = (d.marks || []).filter(inQ);
    var ab = att.filter(function (x) { return x.st === 'Absent'; }), td = att.filter(function (x) { return x.st === 'Tardy'; }), main = function (x) { return /^(Normal|Emergency)/.test(x.type); };
    var rr = trips.filter(main), ot = trips.filter(function (x) { return !main(x); }), mm = rr.filter(function (x) { return x.mins != null; }), avg = mm.length ? mm.reduce(function (s, x) { return s + x.mins; }, 0) / mm.length : 0;
    var nb = pens.filter(function (x) { return !x.back; }).length, mk = Math.max(0, marks.reduce(function (s, x) { return s + (x.n || 0); }, 0)), gr = mk >= one ? 1 : mk >= two ? 2 : 3, first = String(d.name || '').split(' ')[0];
    var day = function (k) { var x = new Date(k + 'T12:00:00'); return isNaN(x) ? esc(k) : x.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };
    var list = function (L, f) { return L.length ? '<table><tbody>' + L.map(function (x) { return '<tr><td>' + f(x) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="sm">Nothing to show.</p>'; };
    var cols = { 3: '#B7E4C7', 2: '#FCD9A0', 1: '#F8B4B4' };
    return '<div class="hd"><small>Mr. Miller\'s ELA &middot; Character &amp; Citizenship Report</small><h1>' + esc(d.name) + '</h1><div>' + esc((d.periods || []).join(' · ')) + ((d.periods || []).length ? ' &middot; ' : '') + (q ? 'This quarter, since ' + day(d.since) : 'Whole school year') + '</div></div>' +
      '<h2>Summary</h2><table><thead><tr><th>Character grade</th><th>Citizenship marks</th><th>Absences</th><th>Tardies</th><th>Restroom trips</th><th>Pencils borrowed</th><th>Other trips out</th></tr></thead><tbody><tr>' +
      '<td class="lv" style="background:' + cols[gr] + '">' + gr + ' of 3</td><td class="lv">' + mk + '</td><td class="lv">' + ab.length + '</td><td class="lv">' + td.length + '</td><td class="lv">' + rr.length + (mm.length ? '<br><span class="sm">avg ' + avg.toFixed(1) + ' min</span>' : '') + '</td><td class="lv">' + pens.length + (nb ? '<br><span class="sm">' + nb + ' not returned</span>' : '') + '</td><td class="lv">' + ot.length + '</td></tr></tbody></table>' +
      '<p class="sm">Everyone starts at grade 3. ' + two + ' marks = grade 2, ' + one + ' marks = grade 1. Fewer marks is better. ' + esc(first) + ': ' + (gr === 3 ? 'on track.' : gr === 2 ? 'a few marks, time to turn it around.' : 'many marks, let\'s make a plan together.') + '</p>' +
      '<h2>Absences and tardies (' + att.length + ')</h2>' + list(att, function (x) { return day(x.k) + ' &middot; ' + esc(x.p) + ' &middot; ' + (x.st === 'Tardy' ? 'Tardy' + (x.tm ? ' ' + esc(x.tm) : '') : 'Absent'); }) +
      '<h2>Restroom and other trips (' + trips.length + ')</h2>' + list(trips, function (x) { return day(x.k) + ' &middot; ' + esc(x.p) + ' &middot; ' + esc(String(x.type || '').replace(/\s*\(.*$/, '')) + (x.mins != null ? ' &middot; ' + x.mins + ' min' : ''); }) +
      '<h2>Pencils (' + pens.length + ')</h2>' + list(pens, function (x) { return day(x.k) + ' &middot; ' + esc(x.p) + ' &middot; ' + (x.back ? 'returned' : 'NOT returned') + (x.late ? ' (late)' : ''); }) +
      '<h2>Citizenship marks (' + mk + ')</h2>' + list(marks, function (x) { return day(x.k) + ' &middot; ' + (x.n > 0 ? '+' : '') + x.n + (x.note ? ' &middot; ' + esc(x.note) : ''); }) +
      '<div class="foot">Printed ' + new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + '.</div>';
  }
  /* shared look for the picker and the report viewer */
  var CSS = '.pkrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 8px}.pkn{margin-left:auto;font-weight:700;color:var(--muted)}.pknames{display:flex;flex-wrap:wrap;gap:6px;max-height:150px;overflow:auto}' +
    '.pkn1{display:inline-flex;gap:6px;align-items:center;background:var(--field);border:1px solid var(--line);border-radius:999px;padding:4px 12px;font-size:14px;cursor:pointer}.pkn1.on{border-color:var(--accent);background:var(--hover)}.pkn1 small{color:var(--muted)}' +
    '.pill{border:1px solid var(--line);background:var(--field);color:var(--ink);border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer;min-height:40px}.pill.on{background:var(--accent);border-color:var(--accent);color:#fff}.pill.ghost{background:none}';
  root.RepKit = { api: api, MOCK: MOCK, esc: esc, loadLabs: loadLabs, Picker: Picker, charHtml: charHtml, periodsOf: periodsOf, pnum: pnum, CSS: CSS };
})(window);
