/* Goals report for IEP meetings (teacher only). ONE builder, used by reports.html (Report: Goals / All three) and by Goals Lab's Progress report.
   Needs goals-core.js (MMGoals) and standards-rubrics.js (MMStandards; standards-breakdown-data.js too for "what a 3 looks like").
   MMGoalsReport.build(o) -> HTML for one student (one <section class="rpt grpt">), in the Standards report's look (MMStandards.reportCss() + css()).
     o = { s: the student from Goals Lab's save {nick, em, goals, acc, accx, alog, rep}, name, period, today 'yyyy-mm-dd', len 'sum' | 'full',
           from, to (dates covered; default: the earliest goal start to today), trials: this student's goaltrials rows, drop: {goalId: older sessions not stored},
           my: {goalId: [weekly check-ins the student wrote]}, y: MMStandards.yearGrades(...) (null = no record),
           quiz: this student's stdresults rows, lw: this student's scored Lab Work rows (lwscores) }
   Honesty: the class standards part reads y.g, the same rows the Standards report prints (never a second grade). A starting score the IEP does not give
   shows as "not given". "Met" only when the teacher marked the goal met. Accommodations show only the days he logged as given.
   Loaded only by teacher pages (reports.html, and Goals Lab in the teacher's Progress report): never by a student page. */
var MMGoalsReport = (function () {
  'use strict';
  var G = MMGoals, esc = G.esc, TEACHER = 'Mr. Miller';
  var RATE = ['Just starting', 'Getting there', 'Growing strong', 'I met it'];   // the student's own words in the weekly check-in (goals-lab.html RATE)
  /* How to help: 1 to 3 simple things per goal area, at school and at home. He can change them in Goals Lab before printing (saved in rep.help). */
  /* Ideas to try: 1 to 3 per goal area, at school and at home. Each starts with a verb: an idea, never a claim that it is done. He can change them in Goals Lab (rep.help). */
  var HELP = {
    reading: { school: ['Reread a short passage and answer a check question after each part.', 'Point to the words in the text that prove an answer.'], home: ['Read together for 15 minutes a day and ask, "How do you know?"', 'Ask for the main idea of something you read together.'] },
    fluency: { school: ['Reread the same short passage aloud a few times.'], home: ['Listen to your child read aloud for 10 minutes a day.', 'Take turns reading pages of a book.'] },
    writing: { school: ['Plan with a graphic organizer before writing.', 'Check a short list before turning work in.'], home: ['Ask your child to write a short note or list each day.', 'Ask, "What is your main point? What details prove it?"'] },
    vocab: { school: ['Use the words around a new word to work out what it means.'], home: ['Talk about one new word a day and use it in a sentence together.'] },
    grammar: { school: ['Check each sentence for a capital letter and an end mark.'], home: ['Ask your child to read their writing aloud and fix what sounds wrong.'] },
    spelling: { school: ['Practice word patterns in Spelling Lab.'], home: ['Practice 5 words a night: look, say, cover, write, check.'] },
    org: { school: ['Write each assignment in a planner or checklist.'], home: ['Look at the planner together each night.', 'Keep one place at home for school papers.'] },
    advocacy: { school: ['Practice asking for help in a short, calm sentence.'], home: ['Practice what to say, like "Can you explain that again?"'] },
    math: { school: ['Practice in the math labs, then check the work.'], home: ['Practice math facts for 10 minutes a day.', 'Use money, time and measuring in everyday jobs.'] },
    behavior: { school: ['Use a calm-down plan, then go back to work.', 'Take a short break to reset.'], home: ['Keep a short homework routine with breaks.', 'Praise your child for getting back on track.'] },
    comm: { school: ['Share an idea in a small group before the whole class.'], home: ['Ask open questions at dinner and wait for a full answer.'] },
    other: { school: ['Practice this goal with the teacher each week.'], home: ['Ask your child what they are working on and praise the effort.'] }
  };
  var day = function (d) { if (!d) return ''; var x = new Date(String(d).slice(0, 10) + 'T12:00:00'); return isNaN(x) ? esc(d) : x.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
  var ymd = function (t) { var x = new Date(t); return isNaN(x) ? '' : x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); };
  var inR = function (d, r) { d = String(d || '').slice(0, 10); return !!d && d >= r.from && d <= r.to; };
  var lines = function (t, dflt) { var a = String(t == null ? '' : t).split('\n').map(function (x) { return x.trim(); }).filter(Boolean); return (a.length ? a : dflt || []).slice(0, 3); };
  // a short id for one student's page (never the email): the server refuses a QR PDF of a Goals report holding more than one
  function who(em) { var h = 5381, s = String(em || ''); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  // a PDF file name: first name and last initial at most
  function shortName(n) { var w = String(n || '').replace(/[^A-Za-z' -]/g, '').trim().split(/\s+/).filter(Boolean); return w.length ? w[0].slice(0, 20) + (w.length > 1 ? ' ' + w[w.length - 1].charAt(0).toUpperCase() + '.' : '') : 'Student'; }
  function range(o) {
    var s = o.s || {}, starts = (s.goals || []).map(function (g) { return g.start; }).filter(Boolean).sort(), rep = s.rep || {};
    var to = o.to || rep.to || o.today, from = o.from || rep.from || starts[0] || to;
    if (o.today && to > o.today) to = o.today;   // never past today (the pages refuse such a date; an older save is held to today)
    return from > to ? { from: to, to: from } : { from: from, to: to };
  }
  // dates covered he typed: refused with a plain message when the end is after today or the start is after the end (F9); '' = fine
  function badRange(from, to, today) {
    if (to && today && to > today) return 'The end date is after today. Pick today or an earlier day.';
    if (from && to && from > to) return 'The start date is after the end date. Pick a start on or before the end.';
    if (from && !to && today && from > today) return 'The start date is after today. Pick today or an earlier day.';
    return '';
  }
  function css() {
    return '.grpt{font-size:12px;overflow-wrap:break-word}.grpt .gbox{overflow-wrap:anywhere}.ghd{border-top:6px solid #000;border-bottom:2px solid #000;padding:6px 0 8px;margin-bottom:6px}.ghd small{letter-spacing:.1em;text-transform:uppercase;font-weight:bold}.ghd h1{margin:2px 0}' +
      '.grpt table{page-break-inside:auto}.grpt tr,.grpt li,.keep{page-break-inside:avoid;break-inside:avoid}.grpt thead{display:table-header-group}.grpt h2,.grpt h3{page-break-after:avoid;break-after:avoid}' +
      '.gbox{border:1px solid #000;padding:5px 8px;margin:5px 0}.gbox p{margin:2px 0}.gq{font-style:italic}.lines{border-bottom:1px solid #000;height:20px}.sigs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px 20px;margin-top:6px}.sigs div{border-top:1px solid #000;padding-top:2px;font-size:11px;margin-top:16px}' +
      '@media screen and (max-width:640px){.grpt table,.grpt tbody,.grpt tr,.grpt td{display:block;width:auto!important}.grpt thead{display:none}.grpt tr{border-top:1px solid #999;padding:3px 0}.grpt td{border:0!important;padding:1px 4px}.grpt td[data-l]:before{content:attr(data-l) ": ";font-weight:bold}.grpt .spark{float:none}}' +   /* a phone preview: each row stacks with its labels, so no column is cut (F18); print is unchanged */
      '.grpt td,.grpt th{padding:3px 5px}.grpt h2{margin:8px 0 3px}.gpage{page-break-before:always;break-before:page}.grpt .spark{display:block;float:right;margin:2px 0 2px 10px}.gbox:after{content:\"\";display:block;clear:both}.ev{margin:0;padding-left:18px}.ev li{margin:1px 0}.nog{font:14px Arial;padding:14px 0}';
  }
  // the goal and its lab sessions, cut to the dates covered
  function cutGoal(g, trials, r) {
    var g2 = {}; Object.keys(g).forEach(function (k) { g2[k] = g[k]; });
    g2.entries = (g.entries || []).filter(function (e) { return inR(e.d, r); });
    return { g: g2, t: (trials || []).filter(function (t) { return +t.g === +g.id && inR(t.d, r) && !G.lookOff(g, t); }) };   // a result that needs a look is never printed unless he counted it
  }
  var unitOf = function (g) { return g.unit ? ' ' + g.unit : ''; };
  // the first time in a goal: "words correct per minute" in full, then "wcpm"
  var unitLong = function (g) { var u = G.unitKind(g); return u && u.k === 'wcpm' ? ' words correct per minute' : unitOf(g); };
  function resText(g, x) { return x.qc ? (x.ok ? 'Did it' : 'Not yet') + (x.min ? ', ' + x.min + ' min' : G.minGoal(g) ? ', not timed' : '') + (x.pr != null && x.pr !== '' ? ', ' + x.pr + ' prompt' + (+x.pr === 1 ? '' : 's') : '') : x.score + unitOf(g) + (x.e != null ? ', ' + x.e + ' error' + (x.e === 1 ? '' : 's') : ''); }
  function shortGoal(g) { var k = String(g.skill || '').trim().replace(/[.\s]+$/, ''); return k ? k.charAt(0).toUpperCase() + k.slice(1) : G.areaOf(g.a).n; }
  function nowText(g, t) { var l = G.last(g, t); return l ? l.score + unitOf(g) + ' (' + day(l.d) + ')' : 'No results yet'; }
  function checkText(g, t) { var u = G.untimedText(g, t), c = G.enoughText(g, t) || (G.critCheck(g, t) || {}).text || (u ? 'No timed results yet' : 'No results yet'); return c + (u ? '. ' + u : ''); }
  // "Met" only when the teacher marked it (with the day he did, when known); any result makes "Not started" Progressing
  function statusText(g, t) { var k = G.statusOf(g, t); return k === 'met' ? 'Met, marked by the teacher' + (g.metOn ? ' on ' + day(g.metOn) : '') : G.STATUS[k]; }
  function labCount(t) { var by = {}; t.forEach(function (x) { by[x.lab] = (by[x.lab] || 0) + 1; }); return Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).map(function (l) { return [l, by[l]]; }); }
  /* defaults say only what the record shows. Only his own typed text may say that something helps. */
  function helpingDefault(g, t) {
    var sup = String(g.sup || '').trim(), labs = labCount(t).slice(0, 2).map(function (x) { return G.labName(x[0]) + ' (' + x[1] + ' session' + (x[1] === 1 ? '' : 's') + ')'; });
    return (sup ? 'Supports named in the goal: ' + sup + '.' : 'No supports named in the goal.') + ' ' + (labs.length ? 'Practice so far: ' + labs.join(' and ') + '.' : 'No lab practice in these dates.');
  }
  /* the automatic "Practice idea" (only his own text is a "Next step"): no time promise, none for a met goal, never a lab for behavior, self-advocacy or communication */
  function nextDefault(g, t) {
    if (g.st === 'met') return '';
    var top = labCount(t)[0], labs = Array.isArray(g.labs) ? g.labs : G.defLabs(g), idea = (HELP[g.a] || HELP.other).school[0];
    if (G.PRACTICE_ONLY[g.a]) return idea;
    return top ? 'Keep practicing in ' + G.labName(top[0]) + '.' : labs.length ? 'Practice in ' + G.labName(labs[0]) + '.' : idea;
  }
  /* on screen for the teacher only, never printed: a goal marked met while the latest result is short of the target */
  function warnings(s, trials, o) {
    var r = range(Object.assign({ s: s }, o || {}));
    return (s.goals || []).map(function (g) { var c = cutGoal(g, trials, r); return G.metLow(c.g, c.t) ? G.areaOf(g.a).n + ': marked met, but the latest result (' + G.last(c.g, c.t).score + unitOf(g) + ') is short of the target (' + g.target + unitOf(g) + ').' + (String(g.metWhy || '').trim() ? ' Your reason prints.' : ' Write why in Goals Lab; it prints when you do.') : ''; }).filter(Boolean);
  }
  /* d. class standards below 3: the rows the Standards report prints (y.g), with the dated pieces of work they came from */
  function bd3(code) { var c = typeof MMStandards !== 'undefined' && MMStandards.bdCard ? MMStandards.bdCard(code) : null; return c && c.levels ? c.levels[3] || '' : ''; }
  function evDate(e, quiz) {
    if (e.kind === 'scored') { var t = +String(e.key).split('|')[1]; return t ? day(ymd(t)) : ''; }
    if (e.kind === 'quiz' || e.kind === 'test') { var q = (quiz || []).filter(function (r) { return (r.quiz || r.title || '') === e.key && r.t; }).map(function (r) { return +r.t || Date.parse(r.t); }).sort(); return q.length ? day(ymd(q[q.length - 1])) : ''; }
    return '';
  }
  function evText(e, quiz) {
    var d = evDate(e, quiz), lv = e.level + ' ' + MMStandards.lvName(e.level);
    if (e.kind === 'lab') return esc(e.name) + ' practice so far (' + esc(e.detail) + '): level ' + e.level + (e.off ? ', left out of the average' : '');
    return (d ? d + ', ' : '') + esc(e.kind === 'scored' || /quiz|test/i.test(e.name) ? e.name : e.name + (e.kind === 'test' ? ' (test)' : ' (quiz)')) + ': ' + esc(e.detail) + ', level ' + e.level;
  }
  function nextThing(x) {
    var ev = x.ev.filter(function (e) { return !e.off; }), low = ev.slice().sort(function (a, b) { return a.level - b.level; })[0];
    if (x.term === 2) return 'Show it on a quiz or test (75% or more is a 3), or in a piece of writing Mr. Miller scores.';
    if (!low) return 'Do a lab, quiz or test for this standard.';
    // a retake is never promised: the report does not know whether one is open (F8)
    return low.kind === 'lab' ? 'More practice in ' + low.name + ': finish steps with 3 or more right answers and no Show me.' : low.kind === 'scored' ? 'Revise the ' + low.name + ' with Mr. Miller\'s notes.' : 'Practice this skill; ask about a retake of ' + low.name + '.';
  }
  function stdPart(o) {
    var y = o.y;
    if (!y) return '<h2>Class standards</h2><p>No class standards record found for this student.</p>';
    var ela = y.g.filter(function (x) { return x.section !== 'extra'; }), got = ela.filter(function (x) { return x.level >= 1; }), low = got.filter(function (x) { return x.level < 3; });
    var ne = ela.filter(function (x) { return !(x.level >= 1) && x.ev && x.ev.length; }).length, neT = ne ? ' ' + ne + ' standard' + (ne === 1 ? ' does' : 's do') + ' not have enough evidence yet.' : '';
    var head = '<h2>Class standards</h2><p class="sm">Levels are the same as on the Standards report (1 to 4; 3 is the goal for every standard). How a level is worked out: a standard needs 3 pieces of work (labs, quizzes, tests) first; its level is the average of their levels, and quizzes, tests and work the teacher scores count twice. Only standards below 3 are listed.</p>';
    if (!got.length) return head + '<p>No standards have been graded yet.' + neT + '</p>';
    if (!low.length) return head + '<p>Every graded standard (' + got.length + ') is at level 3 or higher.' + neT + '</p>';
    return low.map(function (x, i) {   // the heading stays with the first box
      var three = bd3(x.code);
      return (i ? '' : '<div class="keep">' + head) + '<div class="gbox keep"><p><b>' + esc(x.code) + ' ' + esc(x.title) + ':</b> level ' + x.level + ' ' + esc(x.name) + ' (' + x.score.toFixed(1) + ' of 4)</p>' +
        '<p><b>Work it came from:</b> ' + x.ev.map(function (e) { return evText(e, o.quiz); }).join('; ') + '.</p>' +
        '<p><b>What a 3 looks like:</b> ' + esc(three || x.can || 'See the Standards report.') + '</p><p><b>One thing to do next:</b> ' + esc(nextThing(x)) + '</p></div>' + (i ? '' : '</div>');
    }).join('');
  }
  /* e. accommodations on file, with the days he logged them as given (s.alog: { key: ['yyyy-mm-dd', ...] }, key 'a<index>' or 'x:<text>') */
  function accRows(s) { return (s.acc || []).map(function (i) { return { k: 'a' + i, n: G.ACC[i] }; }).filter(function (x) { return x.n; }).concat((s.accx || []).map(function (t) { return { k: 'x:' + t, n: t }; })); }
  function accPart(s, r) {
    var L = s.alog || {}, rows = accRows(s);
    return '<h2>Accommodations</h2>' + (rows.length ? '<table><thead><tr><th>Accommodation on file</th><th>Logged as given</th></tr></thead><tbody>' + rows.map(function (x) {
      var A = (L[x.k] || []).slice().sort(), d = A.filter(function (v) { return inR(v, r); });
      return '<tr><td>' + esc(x.n) + '</td><td data-l="Logged as given">' + (d.length ? 'On ' + d.length + ' day' + (d.length === 1 ? '' : 's') + ' (last: ' + day(d[d.length - 1]) + ')' : A.length ? 'None logged in these dates (last logged ' + day(A[A.length - 1]) + ')' : 'On file. No dates logged yet.') + '</td></tr>';
    }).join('') + '</tbody></table><p class="sm">This table counts only the days the teacher wrote down. No date does not mean it was not given, and it does not prove it was.</p>' : '<p>No accommodations on file in Goals Lab.</p>');
  }
  function helpPart(s, goals) {
    var rep = s.rep || {}, areas = []; goals.forEach(function (g) { if (areas.indexOf(g.a) < 0) areas.push(g.a); });
    return '<h2>How to help</h2><table><thead><tr><th>Goal area</th><th>Ideas to try at school</th><th>Ideas to try at home</th></tr></thead><tbody>' + areas.map(function (a) {
      var h = (rep.help || {})[a] || {}, d = HELP[a] || HELP.other, li = function (L) { return '<ul class="ev">' + L.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'; };
      return '<tr><td><b>' + esc(G.areaOf(a).n) + '</b></td><td data-l="At school">' + li(lines(h.school, d.school)) + '</td><td data-l="At home">' + li(lines(h.home, d.home)) + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  /* one goal: a box that stays on one page (Summary); Full evidence adds its records after the box, where a long table may run onto the next page */
  function goalPart(o, g, t, r, full) {
    var rep = o.s.rep || {}, all = G.series(g, t, true), last5 = all.slice(-5).reverse(), A = G.areaOf(g.a), mine = String((rep.helping || {})[g.id] || '').trim(), nx = String((rep.next || {})[g.id] || '').trim();
    var h = '<div class="gbox keep"><h3>' + esc(A.n) + ': ' + esc(shortGoal(g)) + '</h3><p class="gq"><b>IEP goal:</b> ' + esc(g.text || ('The student will ' + String(g.skill || '').trim() + '. Criterion: ' + (g.crit || 'not written') + '.')) + '</p>' +
      G.spark(g, t, 220, 32, '#000') + '<p class="sm">Dashed line: target (' + esc(g.target + unitLong(g)) + '). Starting point: ' + esc(G.baseText(g)) + '. Progress toward the target: ' + esc(G.progText(g, t)) + '. ' + esc(G.trendText(g, t)) + ' Teacher\'s status: ' + esc(statusText(g, t)) + '.</p>' +
      '<p><b>' + (last5.length === 1 ? 'Last result' : 'Last ' + (last5.length || '') + ' results') + ':</b> ' + (last5.length ? last5.map(function (x) { return day(x.d) + ', ' + esc(x.src) + ': ' + esc(resText(g, x)); }).join(' &middot; ') : 'none in these dates yet.') + '</p>' +
      (g.st === 'met' && String(g.metWhy || '').trim() ? '<p><b>Why it is marked met:</b> ' + esc(String(g.metWhy).trim()) + '</p>' : '') +
      (String(g.narr || '').trim() ? '<p><b>Progress note:</b> ' + esc(String(g.narr).trim()) + '</p>' : '') +
      (mine ? '<p><b>What is helping:</b> ' + esc(mine) + '</p>' : '<p><b>Supports and practice:</b> ' + esc(helpingDefault(g, t)) + '</p>') +
      (nx ? '<p><b>Next step:</b> ' + esc(nx) + '</p>' : nextDefault(g, t) ? '<p><b>Practice idea:</b> ' + esc(nextDefault(g, t)) + '</p>' : '') + '</div>';
    if (!full) return h;
    var why = g.skipWhy || {}, rows = (g.entries || []).map(function (e) { return { d: e.d, src: e.qc ? 'Quick check' : 'Teacher check', res: resText(g, { qc: e.qc, ok: e.ok, min: e.min, pr: e.pr, score: e.score }) + (e.n ? '. Note: ' + e.n : ''), use: 'Counted', why: '' }; })
      .concat(t.map(function (x) { var on = G.trialOn(g, x); return { d: x.d, src: G.labName(x.lab), res: G.trialText(x), use: G.trialUse(g, x), why: on ? '' : (why[x.id] || 'Left out by the teacher. No reason written.') }; }))
      .sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    var min = t.reduce(function (s2, x) { return s2 + (+x.min || 0); }, 0), drop = +((o.drop || {})[g.id]) || 0, ck = ((o.my || {})[g.id] || []).filter(function (c) { return inR(c.d, r); });
    return h + '<h3>Every record: ' + esc(A.n) + '</h3><p class="sm">Lab practice: ' + t.length + ' session' + (t.length === 1 ? '' : 's') + ', ' + Math.round(min) + ' minute' + (Math.round(min) === 1 ? '' : 's') + ' in all.' + (drop ? ' ' + drop + ' older lab session' + (drop === 1 ? ' is' : 's are') + ' no longer stored and not listed.' : '') + '</p>' +
      '<table><thead><tr><th>Date</th><th>Source</th><th>Result</th><th>Counted?</th><th>Reason if left out</th></tr></thead><tbody>' + (rows.length ? rows.map(function (x) { return '<tr><td>' + day(x.d) + '</td><td data-l="Source">' + esc(x.src) + '</td><td data-l="Result">' + esc(x.res) + '</td><td data-l="Counted?">' + esc(x.use) + '</td><td' + (x.why ? ' data-l="Reason"' : '') + '>' + esc(x.why) + '</td></tr>'; }).join('') : '<tr><td colspan="5">No records in these dates.</td></tr>') + '</tbody></table>' +
      '<h3>Weekly check-ins the student wrote</h3>' + (ck.length ? '<table><thead><tr><th>Date</th><th>How it is going</th><th>In their words</th></tr></thead><tbody>' + ck.map(function (c) { return '<tr><td>' + day(c.d) + '</td><td>' + esc(RATE[c.r] || '') + '</td><td>' + esc(c.n || '') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p>None in these dates.</p>');
  }
  function build(o) {
    var s = o.s || {}, goals = s.goals || [], r = range(o), full = o.len === 'full', name = o.name || s.nick || 'Student', rep = s.rep || {};
    var head = '<div class="ghd"><small>' + TEACHER + '\'s ELA &middot; Goals Report &middot; ' + (full ? 'Full evidence' : 'Summary') + '</small><h1>' + esc(name) + '</h1><div>' + (o.period ? esc(o.period) + ' &middot; ' : '') + 'Teacher: ' + TEACHER + ' &middot; Printed ' + day(o.today) + ' &middot; Dates covered: ' + day(r.from) + ' to ' + day(r.to) + '</div></div>';
    if (!goals.length) return '<section class="rpt grpt" data-who="' + who(s.em || name) + '">' + head + '<p class="nog">' + esc(name) + ': No goals on file.</p></section>';
    var cut = goals.map(function (g) { return cutGoal(g, o.trials, r); });
    var glance = '<h2>Goals at a glance</h2><table><thead><tr><th>Goal</th><th>Starting point</th><th>Last result</th><th>Target</th><th>Results compared with the goal</th><th>Teacher\'s status</th></tr></thead><tbody>' + cut.map(function (c) {
      var g = c.g; return '<tr><td><b>' + esc(G.areaOf(g.a).n) + ':</b> ' + esc(shortGoal(g)) + '</td><td data-l="Starting point">' + esc(G.baseText(g)) + '</td><td data-l="Last result">' + esc(nowText(g, c.t)) + '</td><td data-l="Target">' + esc(g.target + unitLong(g)) + '</td><td data-l="Results compared with the goal">' + esc(checkText(g, c.t)) + '</td><td data-l="Teacher&#39;s status">' + esc(statusText(g, c.t)) + '</td></tr>';
    }).join('') + '</tbody></table><p class="sm">Results compared with the goal counts results only; only the teacher marks a goal as met. Teacher check: a score the teacher wrote down. Quick check: the teacher watched in class and noted "did it" or "not yet". Lab practice (Annotation Lab, Fluency Lab and others): practice the student did in a class lab.</p>';
    var each = '<h2>Each goal</h2>' + cut.map(function (c) { return goalPart(o, c.g, c.t, r, full); }).join('');
    var notes = '<div class="keep"><h2>Meeting notes</h2>' + (rep.notes ? '<p>' + esc(rep.notes) + '</p>' : '') + [1, 2].map(function () { return '<div class="lines"></div>'; }).join('') +
      '<div class="sigs"><div>Parent or guardian and date</div><div>Teacher and date</div><div>Case manager and date</div></div><p class="sm">Signing shows you received this report. It does not mean you agree with it.</p></div>';
    var more = '';
    if (full) {
      var lw = (o.lw || []).filter(function (x) { return +x.score >= 1 && inR(ymd(x.t), r); }).sort(function (a, b) { return a.t - b.t; }), sm = (rep.samples || []).slice(0, 5);
      more = '<div class="gpage"></div><h2>Full evidence</h2>' +   // first-try accuracy is for his screen only: never printed
        '<h2>Scored pieces of writing</h2>' + (lw.length ? '<table><thead><tr><th>Date</th><th>Lab</th><th>Piece</th><th>Standard</th><th>Score (1-4)</th></tr></thead><tbody>' + lw.map(function (x) { return '<tr><td>' + day(ymd(x.t)) + '</td><td>' + esc(G.labName(x.lab)) + '</td><td>' + esc(x.step) + '</td><td>' + esc(x.std || '') + '</td><td>' + esc(x.score) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p>None in these dates.</p>') +
        '<h2>Work samples</h2>' + (sm.length ? sm.map(function (x) { return '<div class="gbox keep"><p><b>' + day(ymd(x.t)) + ', ' + esc(G.labName(x.lab)) + ':</b> ' + esc(x.step || '') + (x.score ? ' (scored ' + esc(x.score) + ')' : '') + '</p><p>' + esc(x.text || '') + '</p></div>'; }).join('') : '<p>No work samples picked.</p>');
    }
    return '<section class="rpt grpt" data-who="' + who(s.em || name) + '">' + head + glance + each + stdPart(o) + accPart(s, r) + helpPart(s, goals) + more + notes + '</section>';
  }
  return { badRange: badRange, warnings: warnings, build: build, css: css, range: range, who: who, shortName: shortName, HELP: HELP, accRows: accRows, helpingDefault: helpingDefault, nextDefault: nextDefault };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = MMGoalsReport;
