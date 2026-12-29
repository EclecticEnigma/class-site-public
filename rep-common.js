/* Shared by grades.html and reports.html (teacher only): backend calls, a student/period picker, (the Character report HTML is MMStandards.charReportHtml, shared with the Hub).
   Needs standards-rubrics.js first. Add ?mock to the page address to test with made-up students (no server); ?mock=130 makes 130 of them.
   ?mock&asof=2027-02-01 shows the grades as they would be on that day (semester 2 rules from MMStandards.SEM2_START); real data always uses today.
   Backend actions used: classlabs (every student's lab totals, and s1 = semester 1 totals frozen at SEM2_START), stdresults (quiz/test level per standard), lwscores (pieces scored on the Lab Work page), charreport (NEW, see the owner's report: attendance, trips, pencils, citizenship marks). */
(function (root) {
  'use strict';
  var API = 'https://script.google.com/a/macros/gdoe.net/s/AKfycbxFMNKW97PUYM0a6Wle1f2ODBtPpTvEH3FlNR_a8adfiN_IWmTWAFjS2CgRUwD8vdMS/exec';
  var MOCK = /[?&]mock(\b|=)/.test(location.search);
  var NOW = MOCK && /[?&]asof=(\d{4}-\d\d-\d\d)/.test(location.search) ? Date.parse(RegExp.$1 + 'T12:00:00+10:00') : undefined;   // undefined = the real clock
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---- made-up data for ?mock ---- */
  function seed(n) { var s = n * 9301 + 49297; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  var FIRST = ['Ana', 'Ben', 'Cara', 'Dion', 'Ella', 'Finn', 'Gia', 'Hugo', 'Ivy', 'Jon', 'Kai', 'Lia', 'Mo', 'Nia', 'Ota', 'Pia', 'Quin', 'Rae'], LAST = ['Cruz', 'Santos', 'Reyes', 'Tenorio', 'Blas', 'Perez'];
  function mockData() {
    var rows = [], quiz = [], lw = [], labIds = Object.keys(MMStandards.LABS), chars = [], S2 = MMStandards.SEM2_MS;
    var N = Math.max(FIRST.length, +(/[?&]mock=(\d+)/.exec(location.search) || [])[1] || 0);
    for (var i = 0; i < N; i++) (function (f, i) {
      var r = seed(i + 3), per = 'Period ' + (2 + (i % 3) * 2), em = f.toLowerCase() + (i < FIRST.length ? '' : i) + '@student.test', labs = {}, name = f + ' ' + LAST[i % LAST.length] + (i < FIRST.length ? '' : ' ' + i);
      labIds.forEach(function (id) { if (r() < 0.45) { var k = MMStandards.LABS[id].kind; var st = Math.round(r() * 12), rs = Math.round(r() * st), rp = Math.round(r() * rs); labs[id] = { i: k === 'items' ? Math.round(r() * 80) : 0, s: st, p: rp, rs: rs, rp: rp }; } });
      labs.grammar = { i: Math.round(r() * 90) + 5, s: 3 }; labs.writing = { i: 0, s: Math.round(r() * 12) + 1 };
      /* semester 1 totals frozen at the start: about half of each lab was done before it (every fourth student did nothing since, so no snapshot) */
      var s1 = null; if (i % 4) { s1 = {}; Object.keys(labs).forEach(function (id) { var x = labs[id], h = {}; Object.keys(x).forEach(function (k) { h[k] = Math.floor((x[k] || 0) * 0.5); }); s1[id] = h; }); }
      if (s1 && i % 4 === 1) { labs.spell = { i: 30, s: 6, p: 4, rs: 5, rp: 4, x3: 3 }; s1.spell = { i: 10, s: 2, p: 1, rs: 2, rp: 1, x3: 0 }; }   // did Sentence dictation in semester 2
      rows.push(s1 ? { em: em, name: name, period: per, labs: labs, s1: s1 } : { em: em, name: name, period: per, labs: labs });
      if (i % 3 === 0) rows[rows.length - 1].ft = { grammar: [Math.round(r() * 40) + 10, 50], vocab: [Math.round(r() * 6), 7], math: [33, 40] };   // made-up first tries (teacher-only practice accuracy)
      if (i % 2) ['W.6.3', 'SL.6.1', 'L.6.1'].forEach(function (c, j) { lw.push({ em: em, t: S2 + (5 + j + i) * 86400000, lab: c === 'SL.6.1' ? 'discussion' : c === 'W.6.3' ? 'writing' : 'grammar', step: c === 'SL.6.1' ? 'Discussion reply to a classmate' : c === 'W.6.3' ? 'Writing: Narrative' : 'Write It: Pronouns', score: 1 + Math.floor(r() * 4), std: c }); });
      ['L.6.1', 'L.6.2', 'L.6.4', 'RL.6.1', 'W.6.3'].forEach(function (c, j) { if (r() < 0.7) { var n = 5, ok = Math.round(r() * 5), pct = Math.round(100 * ok / n); quiz.push({ who: em, name: name, period: per, quiz: 'q' + j, title: 'Unit ' + (j + 1) + ' ' + (j % 2 ? 'Test' : 'Quiz'), qn: j === 4 ? 8 : 12, lab: j % 2 ? 'test' : 'quiz', std: c, c: ok, n: n, pct: pct, level: pct >= 90 ? 4 : pct >= 75 ? 3 : pct >= 60 ? 2 : 1, t: new Date(S2 - (20 - j) * 86400000).toISOString() });
        if (r() < 0.6) { ok = Math.round(r() * 5); pct = Math.round(100 * ok / n); quiz.push({ who: em, name: name, period: per, quiz: 'q2' + j, title: 'Unit ' + (j + 6) + ' ' + (j % 2 ? 'Test' : 'Quiz'), qn: 12, lab: j % 2 ? 'test' : 'quiz', std: c, c: ok, n: n, pct: pct, level: ok === n ? 3.5 : pct >= 75 ? 3 : pct >= 60 ? 2 : 1, t: new Date(S2 + (3 + j) * 86400000).toISOString() }); } } });
      var att = [], marks = [], trips = [], pens = [], d = function (k) { return '2026-1' + (k % 2) + '-' + ('0' + (1 + k % 27)).slice(-2); };
      for (var k = 0; k < Math.round(r() * 3); k++) att.push({ k: d(k + i), p: per, st: r() < 0.5 ? 'Absent' : 'Tardy', tm: '8:05 AM' });
      for (k = 0; k < Math.round(r() * 8); k++) trips.push({ k: d(k + 2), p: per, type: 'Normal restroom', mins: 3 + Math.round(r() * 5) });
      for (k = 0; k < Math.round(r() * 4); k++) pens.push({ k: d(k + 5), p: per, back: r() < 0.7, late: false });
      for (k = 0; k < Math.round(r() * 12); k++) marks.push({ k: d(k + 3), n: 1, note: '' });
      chars.push({ em: em, name: name, periods: [per], since: '2026-10-05', att: att, trips: trips, pens: pens, marks: marks });
    })(FIRST[i % FIRST.length], i);
    /* a student with quiz and test results but no lab work (not in classlabs) */
    ['L.6.1', 'L.6.2', 'L.6.4'].forEach(function (c, j) { [0, 1].forEach(function (t) { quiz.push({ who: 'sol' + '@student.test', name: 'Sol Aguon', period: 'Period 2', quiz: 'qo' + j + t, title: 'Check ' + (j + 1) + (t ? ' Test' : ' Quiz'), qn: t ? 12 : 10, lab: t ? 'test' : 'quiz', std: c, c: 4, n: 5, pct: 80, level: 3 }); }); });
    chars.push({ em: 'sol' + '@student.test', name: 'Sol Aguon', periods: ['Period 2'], since: '2026-10-05', att: [], trips: [], pens: [], marks: [] });
    var gr = mockGoals(rows, quiz, lw, chars);
    return { goalsrep: gr, classlabs: { ok: true, rows: rows, start: MMStandards.SEM2_START }, stdresults: { ok: true, rows: quiz }, lwscores: { ok: true, rows: lw }, charreport: { ok: true, rows: chars, one: 20, two: 10 } };
  }
  /* made-up Goals Lab records for ?mock: "Sample Student" (three goals, one with no starting score) and "Long Record" (a year of lab sessions, to test page breaks) */
  function mockGoals(rows, quiz, lw, chars) {
    var S = 'sample' + '@student.test', L = 'long' + '@student.test', T = function (d) { return Date.parse(d + 'T12:00:00+10:00'); }, dd = function (k) { var x = new Date(Date.UTC(2026, 8, 1) + k * 864e5); return x.toISOString().slice(0, 10); };
    rows.push({ em: S, name: 'Sample Student', period: 'Period 2', labs: { grammar: { i: 9, s: 2, p: 0, rs: 2, rp: 0 }, proof: { i: 4, s: 1, p: 0, rs: 1, rp: 0 }, vocab: { i: 30, s: 5, p: 3, rs: 4, rp: 3 }, fluency: { i: 0, s: 4 } }, ft: { grammar: [31, 52], vocab: [40, 47], fluency: [3, 6] } });
    rows.push({ em: L, name: 'Long Record', period: 'Period 4', labs: { math: { i: 60, s: 8, p: 2, rs: 5, rp: 2 } } });
    [['L.6.1', 3, 5, 'q1', '2026-10-02'], ['L.6.2', 2, 5, 'q2', '2026-10-20'], ['L.6.1', 3, 5, 'q3', '2026-11-12'], ['L.6.4', 5, 5, 'q4', '2026-11-20']].forEach(function (x) {
      quiz.push({ who: S, name: 'Sample Student', period: 'Period 2', quiz: x[3], title: 'Unit ' + x[3].slice(1) + ' Quiz', qn: 12, lab: 'quiz', std: x[0], c: x[1], n: x[2], pct: Math.round(100 * x[1] / x[2]), level: x[1] === x[2] ? 4 : x[1] / x[2] >= 0.75 ? 3 : x[1] / x[2] >= 0.6 ? 2 : 1, t: T(x[4]) }); });
    lw.push({ em: S, t: T('2026-11-05'), lab: 'writing', step: 'Writing: Narrative', score: 2, std: 'W.6.3' }, { em: S, t: T('2026-12-03'), lab: 'writing', step: 'Writing: Narrative, second draft', score: 3, std: 'W.6.3' });
    chars.push({ em: S, name: 'Sample Student', periods: ['Period 2'], since: '2026-10-05', att: [], trips: [], pens: [], marks: [] }, { em: L, name: 'Long Record', periods: ['Period 4'], since: '2026-10-05', att: [], trips: [], pens: [], marks: [] });
    var tr = [], k;
    for (k = 0; k < 14; k++) tr.push({ id: 's' + k, g: 1, lab: k % 2 ? 'story-lab' : 'annotation', k: 'pct', r: 2 + (k % 4), t: 5, tr: 1, d: dd(10 + k * 7), min: 6 + k % 5 });
    for (k = 0; k < 6; k++) tr.push({ id: 'f' + k, g: 2, lab: 'fluency', k: 'read', wcpm: 88 + k * 4, e: 6 - (k % 3), title: 'Passage ' + (k + 1), tr: 1, d: dd(20 + k * 14), min: 4 });
    for (k = 0; k < 5; k++) tr.push({ id: 'b' + k, g: 3, lab: ['vocab', 'grammar', 'math'][k % 3], k: 'pct', r: 4, t: 6, tr: 0, po: 1, d: dd(30 + k * 12), min: 9 });
    var lt = []; for (k = 0; k < 140; k++) lt.push({ id: 'L' + k, g: 9, lab: ['math', 'fractions', 'money', 'time'][k % 4], k: 'pct', r: k % 6, t: 6, tr: 1, d: dd(k * 2), min: 5 + k % 7 });
    var sample = { em: S, nick: 'Sample', acc: [0, 4, 7, 13], accx: ['Seat near the door'], alog: { a0: ['2026-11-03', '2026-11-10', '2026-12-01'], a4: ['2026-12-08'] },
      rep: { help: { fluency: { home: 'Listen to Sample read aloud for 10 minutes after dinner.\nPraise smooth reading, not just speed.' } }, next: { 2: 'Add a second short timed read each week.' }, samples: [
        { t: T('2026-11-05'), lab: 'writing', step: 'Writing: Narrative', score: 2, text: 'The storm came fast. Me and my cousin ran to the house but the door was stuck so we hid under the porch until it stopped.' },
        { t: T('2026-12-03'), lab: 'writing', step: 'Writing: Narrative, second draft', score: 3, text: 'The storm came fast. My cousin and I ran for the house, but the door was stuck, so we hid under the porch until the rain stopped.' }] },
      goals: [
        { id: 1, a: 'reading', skill: 'cite the words from a grade 6 text that support an answer', base: 40, target: 80, unit: '%', crit: '80% accuracy in 4 of 5 trials', measure: 'teacher-made text questions', sup: 'graphic organizer, extra time', start: '2026-09-01', due: '2027-05-28', st: 'prog',
          text: 'By May 28, 2027, when given a graphic organizer and extra time, Sample will cite the words from a grade 6 text that support an answer, meeting the criterion of 80% accuracy in 4 of 5 trials as measured by teacher-made text questions. Baseline: 40 %. Target: 80 %.',
          entries: [{ d: '2026-09-15', score: 40, tr: '2 of 5', n: 'First check' }, { d: '2026-10-20', score: 60, tr: '3 of 5', n: '' }], checks: [], skip: ['s3'], skipWhy: { s3: 'The fire drill cut the session short.' } },
        { id: 2, a: 'fluency', skill: 'read a grade-level passage aloud accurately', base: 0, nobase: true, target: 110, unit: 'wcpm', crit: '110 wcpm with no more than 5 errors at 3 of 4 probes', measure: 'one-minute oral reading probe', sup: 'repeated reading', start: '2026-09-01', due: '2027-05-28', st: 'prog',
          text: 'By May 28, 2027, Sample will read a grade-level passage aloud at 110 words correct per minute with no more than 5 errors on 3 of 4 one-minute probes. The IEP gives no starting score.', entries: [], checks: [], skip: [] },
        { id: 3, a: 'behavior', skill: 'stay on task during independent work', base: 5, target: 15, unit: 'minutes', crit: '15 minutes with no more than 2 prompts, 3 of 5 times', measure: 'timed observation with prompts tally', sup: 'short breaks, checklist', start: '2026-10-01', due: '2027-05-28', st: 'not',
          entries: [{ d: '2026-11-04', score: 12, tr: 'Did it', qc: 1, ok: 1, min: 12, pr: 2 }, { d: '2026-12-02', score: 16, tr: 'Did it', qc: 1, ok: 1, min: 16, pr: 1 }], checks: [], skip: [] }] };
    var long = { em: L, nick: 'Long', acc: [], accx: [], alog: {}, rep: {}, goals: [{ id: 9, a: 'math', skill: 'solve grade-level computation problems accurately', base: 30, target: 80, unit: '%', crit: '80% accuracy in 4 of 5 trials', start: '2026-09-01', due: '2027-05-28', st: 'prog', entries: [], checks: [], skip: [] }] };
    return { ok: true, students: [sample, long], trials: { ['sample' + '@student.test']: tr, ['long' + '@student.test']: lt }, drop: { ['long' + '@student.test']: { 9: 12 } },
      my: { ['sample' + '@student.test']: { 1: [{ w: '2026-11-02', d: '2026-11-06', r: 1, n: 'The organizer helps me find the words.' }, { w: '2026-12-07', d: '2026-12-11', r: 2, n: 'I found the proof faster this time.' }] } }, ft: { ['sample' + '@student.test']: { grammar: [31, 52], vocab: [40, 47], fluency: [3, 6] } } };
  }
  var MD = null;

  function api(params) {
    if (MOCK) { MD = MD || mockData(); return new Promise(function (ok) { setTimeout(function () { ok(MD[params.action] || { ok: false, error: 'No mock for ' + params.action }); }, 80); }); }
    return new Promise(function (resolve, reject) {
      if (window.MMKey && MMKey.on) return MMKey.jsonp(API, params, params.action === 'reportpdf' ? 330000 : 30000, true).then(resolve, reject);
      var cb = 'cb' + Date.now() + Math.floor(Math.random() * 1e6), sc = document.createElement('script'), t = setTimeout(function () { clean(); reject(new Error('The server did not answer. Sign in to your school account, then reload.')); }, params.action === 'reportpdf' ? 330000 : 30000);   // a big PDF can take minutes (Apps Script stops at 6)
      function clean() { clearTimeout(t); try { delete window[cb]; } catch (e) { window[cb] = undefined; } sc.remove(); }
      window[cb] = function (d) { clean(); resolve(d); }; params.callback = cb;
      sc.src = API + '?' + new URLSearchParams(params).toString(); sc.onerror = function () { clean(); reject(new Error('Offline. Check your connection.')); };
      document.head.appendChild(sc);
    });
  }
  /* -> {rows, quiz: {email: [stdresults rows]}, lw: {email: [scored Lab Work pieces]}, quizErr, lwErr, now (undefined = the real clock; see ?asof)} */
  function loadLabs() {
    var soft = function (e) { return { ok: false, error: e.message }; };
    return Promise.all([api({ action: 'classlabs' }), api({ action: 'stdresults' }).catch(soft), api({ action: 'lwscores' }).catch(soft)]).then(function (r) {
      if (!r[0] || !r[0].ok) throw new Error((r[0] && r[0].error) || 'Could not read the Labs records.');
      var quiz = {}, qrows = r[1] && r[1].ok ? r[1].rows || [] : [];
      qrows.forEach(function (x) { (quiz[String(x.who).toLowerCase()] = quiz[String(x.who).toLowerCase()] || []).push(x); });
      var rows = MMStandards.withQuizOnly(r[0].rows, qrows).sort(function (a, b) { return pnum(a.period) - pnum(b.period) || String(a.name || a.em).localeCompare(String(b.name || b.em)); });
      var lw = {}; (r[2] && r[2].ok ? r[2].rows || [] : []).forEach(function (x) { (lw[String(x.em).toLowerCase()] = lw[String(x.em).toLowerCase()] || []).push(x); });
      if (r[0].start && r[0].start !== MMStandards.SEM2_START) console.warn('SEM2_START differs: server ' + r[0].start + ', page ' + MMStandards.SEM2_START);
      return { rows: rows, quiz: quiz, quizErr: r[1] && r[1].ok ? '' : (r[1] && r[1].error) || 'Quiz and test results did not load.', lw: lw, now: NOW,
        lwErr: r[2] && r[2].ok ? '' : MMStandards.sem2On(NOW) ? 'Scores from the Lab Work page did not load' + (r[2] && r[2].error ? ': ' + r[2].error : '') + '.' : '' };
    });
  }
  /* 🎯 First-try accuracy per lab (classlabs row.ft = {lab: [right, tried]}): for the Reports page SCREEN only (a panel outside the report frame). No report builder uses it. */
  function ftLine(x) { var r = +(x && x[0]) || 0, t = +(x && x[1]) || 0; return t < 10 ? 'Not enough yet (' + t + ' answer' + (t === 1 ? '' : 's') + ')' : 'First try: ' + Math.round(100 * r / t) + '% (' + r + ' of ' + t + ')'; }
  function ftHtml(ft) {
    var nm = function (id) { return (window.MMGoals && MMGoals.LABN[id] ? MMGoals.LABN[id][0] : (MMStandards.LABS[id] || {}).name) || id; };
    var ids = Object.keys(ft || {}).filter(function (k) { return ((ft[k] || [])[1] || 0) > 0; }).sort(function (a, b) { return nm(a).localeCompare(nm(b)); });
    return ids.length ? '<span class="ftl">' + ids.map(function (id) { return '<span class="pill ghost" style="min-height:0;padding:4px 10px;display:inline-block;margin:2px">' + esc(nm(id)) + ': ' + esc(ftLine(ft[id])) + '</span>'; }).join('') + '</span>' : '';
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

  /* shared look for the picker and the report viewer */
  var CSS = '.pkrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 8px}.pkn{margin-left:auto;font-weight:700;color:var(--muted)}.pknames{display:flex;flex-wrap:wrap;gap:6px;max-height:150px;overflow:auto}' +
    '.pkn1{display:inline-flex;gap:6px;align-items:center;background:var(--field);border:1px solid var(--line);border-radius:999px;padding:4px 12px;font-size:14px;cursor:pointer}.pkn1.on{border-color:var(--accent);background:var(--hover)}.pkn1 small{color:var(--muted)}' +
    '.pill{border:1px solid var(--line);background:var(--field);color:var(--ink);border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer;min-height:40px}.pill.on{background:var(--accent);border-color:var(--accent);color:#fff}.pill.ghost{background:none}';
  root.RepKit = { api: api, MOCK: MOCK, NOW: NOW, esc: esc, loadLabs: loadLabs, Picker: Picker, periodsOf: periodsOf, pnum: pnum, CSS: CSS, ftLine: ftLine, ftHtml: ftHtml };
})(window);
