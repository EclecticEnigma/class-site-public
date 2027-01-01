/* Goals Lab core: goal areas, practice labs, accommodations list, and the goal numbers (pure functions: no page, no account, no saved data).
   Shared by goals-lab.html and goals-report.js (the Goals report on reports.html and Goals Lab's Progress report), so both show the same numbers.
   trials = this goal's lab sessions (goaltrials rows for the goal), passed in by the caller.
   Honesty rules: g.nobase = the starting score is not given, so no percent and no baseline line; a goal is "met" only when g.st === 'met' (the teacher). */
var MMGoals = (function () {
  'use strict';
  var AREAS = {
    reading: { n: 'Reading comprehension', c: '#3b6fd8' }, fluency: { n: 'Fluency', c: '#7a4fd0' }, writing: { n: 'Written expression', c: '#1e9e5a' },
    vocab: { n: 'Vocabulary', c: '#d9730d' }, grammar: { n: 'Grammar and mechanics', c: '#c0263e' }, spelling: { n: 'Spelling', c: '#0f8fa0' },
    org: { n: 'Organization and study skills', c: '#8a6d00' }, advocacy: { n: 'Self-advocacy', c: '#c2488a' },
    math: { n: 'Math', c: '#b5560b' }, behavior: { n: 'Attention and behavior', c: '#4f6d7a' }, comm: { n: 'Communication', c: '#2f8f83' }
  };
  var areaOf = function (k) { return AREAS[k] || { n: 'Other', c: '#5b6475' }; };   // a goal from an area this page does not know still draws
  /* practice labs: lab id -> [name, file]. GLABS: each area's default labs (keep in step with GOAL_LABS_ in backend/Code.gs). Teacher-only labs, soccer and packet are not here. */
  var LABN = { annotation: ['Annotation Lab', 'annotation-lab'], 'story-lab': ['Story Lab', 'story-lab'], litdev: ['Literary Devices Lab', 'literary-devices-lab'], fluency: ['Fluency Lab', 'fluency-lab'],
    writing: ['Writing Lab', 'writing-lab'], revision: ['Revision Lab', 'revision-lab'], sentence: ['Sentence Lab', 'sentence-lab'], vocab: ['Vocab Lab', 'vocab-lab'], morph: ['Morphology Lab', 'morph-lab'],
    expressions: ['Expressions Lab', 'expressions-lab'], grammar: ['Grammar Lab', 'grammar-lab'], proof: ['Proofreading Lab', 'passage-proof'], spell: ['Spelling Lab', 'spelling-lab'],
    math: ['Math Facts Lab', 'math-facts'], 'word-problems': ['Word Problems Lab', 'word-problems-lab'], fractions: ['Fractions Lab', 'fractions-lab'], money: ['Money Lab', 'money-lab'],
    measurement: ['Measurement Lab', 'measurement-lab'], time: ['Time Lab', 'time-lab'], 'study-lab': ['Study Lab', 'study-lab'], typing: ['Typing Lab', 'typing-lab'],
    discussion: ['Discussion Lab', 'discussion-lab'], 'map-lab': ['Map Lab', 'map-lab'], 'works-cited': ['Works Cited Lab', 'works-cited-lab'], wordplay: ['Wordplay Lab', 'wordplay-lab'] };
  var EVERYDAY = ['vocab', 'fluency', 'grammar', 'writing', 'spell', 'math'];   // everyday class labs: practice for goals no lab measures
  var PRACTICE_ONLY = { behavior: 1, advocacy: 1, comm: 1 };   // lab sessions for these goals are practice (minutes, labs used), never trials: right answers do not measure them
  /* a math goal's default labs from its own words (F26): the first rule that matches picks one lab; no match = every math lab.
     Rules are checked in this order, so "fraction word problems" is Fractions Lab. Keep MATH_RULES_ in backend/Code.gs the same. */
  var MATH_RULES = [[/\bfractions?\b|\bdenominators?\b|\bnumerators?\b|\bmixed numbers?\b/i, 'fractions'], [/\bmoney\b|\bmake change\b|\bcoins?\b|\bdollars?\b/i, 'money'], [/\bword problems?\b/i, 'word-problems'], [/\belapsed time\b|\btell(ing)? time\b|\bclocks?\b/i, 'time'], [/\bmeasur(e|ing|ement)\b|\bunits? of length\b|\bconvert(ing)? units?\b/i, 'measurement'], [/\b(math )?facts?\b|\bmultiplication\b|\bmultiply(ing)?\b|\bdivision\b|\bdivid(e|ing)\b|\btimes tables?\b/i, 'math']];
  function defLabs(g) {
    var d = GLABS[g && g.a] || []; if (!g || g.a !== 'math') return d;
    var t = [g.skill, g.crit, g.measure].join(' '), hit = MATH_RULES.filter(function (r) { return r[0].test(t); })[0];
    return hit ? [hit[1]] : d;
  }
  var GLABS = { behavior: [], advocacy: [], reading: ['annotation', 'story-lab', 'litdev', 'fluency'], fluency: ['fluency'], writing: ['writing', 'revision', 'sentence'], vocab: ['vocab', 'morph', 'expressions'],
    grammar: ['grammar', 'proof', 'sentence'], spelling: ['spell', 'morph'], math: ['math', 'word-problems', 'fractions', 'money', 'measurement', 'time'], org: ['study-lab', 'typing'], comm: [] };   // behavior, advocacy, comm: no default labs; he can tick some
  /* who sees only Goals Lab (keep ACADEMIC in step with ACADEMIC_ in backend/Code.gs): Automatic = at least one goal in an academic area.
     s.labsee: 'auto' | 'goals' (Goals Lab only, never with no goals) | 'all'. Teacher view only: the student never sees why. */
  var ACADEMIC = ['reading', 'fluency', 'writing', 'vocab', 'grammar', 'spelling', 'math'];
  // labsOf(g): the labs a goal opens (the page's own rule: ticked, else defaults minus hidden labs)
  function onlyOf(s, labsOf) {
    var gs = (s && s.goals) || [], see = (s && s.labsee) || 'auto', ac = gs.filter(function (g) { return ACADEMIC.indexOf(String(g.a)) >= 0; })[0];
    var lo = labsOf || function (g) { return Array.isArray(g.labs) ? g.labs : defLabs(g); };
    if (!gs.length) return { only: false, why: 'All labs, because there are no goals' };
    if (!gs.some(function (g) { return lo(g).length; })) return { only: false, why: 'All labs, because no goal has a practice lab to open', none: true };
    if (see === 'all') return { only: false, why: 'All labs (your choice)' };
    if (see === 'goals') return { only: true, why: 'Goals Lab only (your choice)' };
    return ac ? { only: true, why: 'Goals Lab only, because there is a ' + areaOf(ac.a).n.toLowerCase() + ' goal' } : { only: false, why: 'All labs, because no goal is in an academic area' };
  }
  var STATUS = { not: 'Not started', prog: 'Progressing', met: 'Met' };
  var ACC = ['Extra time', 'Directions in small steps', 'Directions read aloud or repeated', 'Quiet or reduced-distraction setting', 'Short breaks', 'Preferential seating', 'Checklists or written steps', 'Graphic organizers', 'Word bank', 'Audio or read-aloud for texts', 'Speech-to-text or typing', 'Sentence starters', 'Chunked assignments', 'Check-ins with the teacher', 'Large print or color overlay', 'Preview of upcoming work', 'Copy of notes or a fill-in outline', 'Testing in a small group'];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  // "words per minute" on a typing goal is typing speed, never reading: only "words correct per minute" (wcpm) is reading fluency there
  function unitKind(g) { var u = String(g.unit || '').toLowerCase().trim(), m = /^of\s*(\d+)/.exec(u); return /%|percent/.test(u) ? { k: 'pct' } : m ? { k: 'of', n: +m[1] } : /wcpm|words correct/.test(u) || (/words per minute/.test(u) && !isTyping(g)) ? { k: 'wcpm' } : null; }
  /* 🌟 what fills a goal in by itself (2027-01-01): fillKind(g) = the one thing a lab would have to count for this goal, or null when no lab counts its unit.
     pct / of: first tries in a lab with right answers ("of N" only when N counts answers, never "of 5 days"); wcpm: Fluency Lab timed reads; racc: reading accuracy
     from those reads; twpm / tacc: Typing Lab runs (a typing goal opens Typing Lab and its unit or words say typing); words, sentences, paragraphs, pieces: finished
     pieces on the Lab Work page; rubric: only the scores the teacher gives there (out of 4); replies: Discussion Lab replies to classmates. Keep fillKind_ in backend/Code.gs the same. */
  var labsOfG = function (g) { return Array.isArray(g.labs) ? g.labs : defLabs(g); };
  var gWords = function (g) { return [g.unit, g.skill, g.crit, g.measure].join(' '); };
  function isTyping(g) { return labsOfG(g).indexOf('typing') >= 0 && /\btyp(e|es|ed|ing|ist)\b|keyboard/i.test(gWords(g)); }
  var readAcc = function (g) { return labsOfG(g).indexOf('fluency') >= 0 && (g.a === 'fluency' || /\boral reading\b|\bread(s|ing)? aloud\b|\bdecod/i.test(gWords(g))); };
  function fillKind(g) {
    var u = String(g.unit || '').toLowerCase().trim(), k = unitKind(g), w = gWords(g);
    if (isTyping(g) && !/correct|wcpm/.test(u) && /wpm|words? (per|a) minute/.test(u)) return 'twpm';
    if (k && k.k === 'pct') return isTyping(g) && /accura/i.test(w) ? 'tacc' : readAcc(g) ? 'racc' : 'pct';
    if (k && k.k === 'wcpm') return 'wcpm';
    if (/rubric/.test(u) || (k && k.k === 'of' && k.n === 4 && /\brubric\b|\bscores?\b/i.test([g.crit, g.measure].join(' ')))) return 'rubric';
    if (k && k.k === 'of') return /^of\s*\d+\s*(items?|questions?|problems?|answers?|tries|trials|words?|sentences?|facts?)?$/.test(u) ? 'of' : null;
    if (/\brepl(y|ies)\b/.test(u)) return 'replies';
    if (/\bper\b|\ba (day|week)\b|\bnew\b|vocab/.test(u)) return null;   // "words per week" (new words used) is not a word count
    return /\bparagraphs?\b/.test(u) ? 'paragraphs' : /\bsentences?\b/.test(u) ? 'sentences' : /\bpieces?\b|\bessays?\b|\bstories\b|\bwriting tasks?\b|\bdrafts?\b/.test(u) ? 'pieces' : /\bwords?\b/.test(u) ? 'words' : null;
  }
  var WHOLE = ['writing', 'revision', 'discussion', 'typing', 'grammar', 'works-cited'];   // labs whose finished pieces reach the Lab Work page (LW_WHOLE in backend/Code.gs)
  var ANSWERS = Object.keys(LABN).filter(function (x) { return x !== 'typing'; });   // labs with right answers: they send first tries
  var FILLS = { pct: ANSWERS, of: ANSWERS, wcpm: ['fluency'], racc: ['fluency'], twpm: ['typing'], tacc: ['typing'], words: WHOLE, sentences: WHOLE, paragraphs: WHOLE, pieces: WHOLE, rubric: WHOLE, replies: ['discussion'] };
  var names = function (L) { L = L.map(labName); return L.length > 2 ? L.slice(0, -1).join(', ') + ' or ' + L[L.length - 1] : L.join(' or '); };
  // the teacher's goal card: where results come from, or why nothing fills in and which unit would connect it. labs = the labs this goal opens (the page's rule).
  function fillFrom(g, labs) {
    labs = labs || labsOfG(g); var k = fillKind(g);
    if (PRACTICE_ONLY[g.a] && k !== 'replies') return 'Labs cannot measure this one. Use a quick check.';
    if (!labs.length) return 'No practice labs for this goal, so nothing fills in by itself.';
    if (!k) {
      var how = [];
      if (labs.some(function (L) { return ANSWERS.indexOf(L) >= 0 && L !== 'fluency'; })) how.push('a percent (%)');
      if (labs.indexOf('fluency') >= 0) how.push('words correct per minute');
      if (labs.indexOf('typing') >= 0) how.push('typing words per minute');
      if (labs.some(function (L) { return WHOLE.indexOf(L) >= 0 && L !== 'typing'; })) how.push('words, pieces or rubric points (1-4)');
      return 'Labs cannot fill in a goal counted in ' + (String(g.unit || '').trim() || 'no unit') + '. Count it in ' + how.join(' or ') + ' to connect it.';
    }
    var src = labs.filter(function (L) { return FILLS[k].indexOf(L) >= 0; });
    if (src.length) return 'Fills in from: ' + src.map(labName).join(', ') + (k === 'rubric' ? ' (your Lab Work scores)' : '');
    return 'Nothing fills this in yet. Add ' + names(FILLS[k].filter(function (L) { return LABN[L]; })) + ' to this goal\'s labs to connect it.';
  }
  var CNT = { words: [' word', ' words', ' in the longest piece that day'], sentences: [' sentence', ' sentences', ' in the longest piece that day'], paragraphs: [' paragraph', ' paragraphs', ' in the longest piece that day'],
    pieces: [' piece', ' pieces', ' of writing finished that day'], replies: [' reply', ' replies', ' to classmates that day'], twpm: [' typing word per minute', ' typing words per minute', ', best run that day'] };
  var cntText = function (t) { return t.u === 'rubric' ? 'Rubric score ' + t.v + ' of 4 (your score on Lab Work)' : t.u === 'tacc' ? t.v + '% typing accuracy, best run that day' : t.v + (CNT[t.u] || ['', ''])[t.v === 1 ? 0 : 1] + ((CNT[t.u] || [])[2] || ''); };
  // a trial in the goal's own unit, or null (kept as evidence only): percent goals use percent, "of N" goals convert, wcpm goals use timed reads
  // t.look: the server's check did not fit (Needs a look): never a trial until the teacher counts it (g.lookOk)
  var lookOff = function (g, t) { return !!t.look && (g.lookOk || []).indexOf(String(t.id)) < 0; };
  var LOOKW = { noev: 'no answers from this lab reached the server around that time (yet)', fast: 'very little time for that many answers' };
  function trialScore(g, t) {
    var u = unitKind(g), f = fillKind(g);
    if (t.k === 'cnt') return t.tr && t.u === f && !lookOff(g, t) && (!PRACTICE_ONLY[g.a] || f === 'replies') ? t.v : null;   // a count the labs keep: only in the goal's own unit
    if (t.day && f !== 'pct' && f !== 'of') return null;   // a regular lab day is right answers: only for a goal counted in right answers
    if (!u || !t.tr || t.po || PRACTICE_ONLY[g.a] || lookOff(g, t)) return null;
    if (t.k === 'pct' && t.t > 0) return u.k === 'pct' ? Math.round(t.r / t.t * 100) : u.k === 'of' ? Math.round(t.r / t.t * u.n * 10) / 10 : null;
    if (t.k === 'read' && u.k === 'pct') return f === 'racc' && t.wd > 0 ? Math.round((t.wd - t.e) / t.wd * 1000) / 10 : null;   // reading accuracy, from a read that kept its word count, only on a reading accuracy goal
    return t.k === 'read' && u.k === 'wcpm' ? t.wcpm : null;
  }
  var trialOn = function (g, t) { return (g.skip || []).indexOf(String(t.id)) < 0; };
  var labName = function (id) { return (LABN[id] || [id])[0]; };
  var trialSrc = function (t) { return t.auto ? 'from ' + labName(t.lab) : labName(t.lab); };   // t.auto: Fluency Lab filled it in by itself
  function trialText(t) { return t.k === 'cnt' ? cntText(t) : (t.k === 'read' ? t.wcpm + ' words correct per minute, ' + t.e + ' error' + (t.e === 1 ? '' : 's') + (t.title ? ', ' + t.title : '') : t.k === 'piece' ? t.p + ' piece' + (t.p === 1 ? '' : 's') + ' of writing, ' + t.w + ' words' : t.r + ' of ' + t.t + ' right (' + Math.round(t.r / t.t * 100) + '%)') + (t.min ? ', ' + t.min + ' min' : '') + (t.day ? ', all regular lab work that day' : ''); }
  function trialUse(g, t) { return !trialOn(g, t) ? 'Left out' : lookOff(g, t) ? 'Needs a look: ' + (LOOKW[t.look] || 'check it') + '. Not counted until you count it' : t.look ? 'Counted by you' : t.k === 'cnt' && trialScore(g, t) != null ? 'Counted' : t.po || PRACTICE_ONLY[g.a] ? 'Practice only (quick checks measure this goal)' : !t.tr ? 'Practice (under 5 answers)' : trialScore(g, t) == null ? 'Evidence only' : 'Counted'; }
  var minGoal = function (g) { return /min/i.test(g.unit || ''); };
  // higher is better unless the target is below the baseline; with no starting score, the goal's own words decide ("no more than", "fewer")
  function upOf(g) { return g.nobase ? !/\b(no more than|or fewer|fewer|at most|reduce|decrease|less than)\b/i.test(((g.crit || '') + ' ' + (g.skill || '')).replace(/\b(no more than|at most|up to|or fewer|with)\s+\d+\s+(errors?|prompts?|reminders?)\b|\d+\s+or fewer\s+(errors?|prompts?)/gi, '')) : g.target >= g.base; }   // "110 wcpm with no more than 5 errors" is still higher-is-better
  // manual entries plus the lab trials that fit the unit, oldest first. A quick check (qc) is in the chart only on a minutes goal with the timer used;
  // otherwise it is a did-it / not-yet trial for the criterion check (all: true). src = where the result came from.
  function series(g, trials, all) {
    return (g.entries || []).filter(function (e) { return all || !e.qc || (minGoal(g) && e.min); }).map(function (e) { return { d: e.d, score: e.score, qc: e.qc, ok: e.ok, min: e.min, pr: e.pr, src: e.qc ? 'Quick check' : 'Teacher check' }; })
      .concat((trials || []).filter(function (t) { return trialOn(g, t); }).map(function (t) { return { d: t.d, score: trialScore(g, t), e: t.k === 'read' ? t.e : null, lab: t.lab, src: trialSrc(t) }; }).filter(function (x) { return x.score != null; }))
      .sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
  }
  // a quick check without the timer on a minutes goal: kept as its own fact, never minutes (F1)
  var untimed = function (g, p) { return !!p.qc && minGoal(g) && !(p.min > 0); };
  function untimedText(g, trials) {
    var u = series(g, trials, true).filter(function (p) { return untimed(g, p); }); if (!u.length) return '';
    return 'Teacher check: did it ' + u.filter(function (p) { return p.ok; }).length + ' of ' + u.length + ' time' + (u.length === 1 ? '' : 's') + '. Not timed.';
  }
  function last(g, trials) { var e = series(g, trials); return e.length ? e[e.length - 1] : null; }
  // the criterion from the goal's target and criteria text, in words: "4 of the last 5 trials at 80% or higher". It only offers; he decides (never "met").
  function critCheck(g, trials) {
    var m = /(\d+)\s+(?:out\s+)?of\s+(?:the\s+)?(?:last\s+)?(\d+)\s+(?:trials|times|probes|passages|opportunities|sessions|days|tries|checks|discussions|paragraphs|pieces|writing tasks|tasks)/i.exec(g.crit || '');
    // no "N of M" in the goal: never a made-up 4 of 5 (F10); untimed quick checks never count toward minutes (F1)
    var need = m ? +m[1] : null, of = m ? Math.max(+m[2], 1) : null, all = series(g, trials, true).filter(function (p) { return !untimed(g, p); }), pts = of ? all.slice(-of) : all; if (!pts.length) return null;
    var up = upOf(g), maxE = (/no more than (\d+) errors?/i.exec(g.crit || '') || [])[1], u = unitKind(g), maxP = (/(?:at most|no more than|up to) (\d+) prompts?/i.exec(g.crit || '') || [])[1];
    var good = function (p) { return p.qc ? !!p.ok && (!minGoal(g) || p.min >= g.target) && (maxP == null || p.pr == null || p.pr <= +maxP) : (up ? p.score >= g.target : p.score <= g.target) && (maxE == null || p.e == null || p.e <= +maxE); };
    var hit = pts.filter(good).length;
    // in words a parent reads once: "0 of the last 4 timed reads at 110 or more words correct per minute with 5 or fewer errors", "4 of the last 5 results at 80% or higher"
    var more = up ? 'or more' : 'or fewer', hiLo = up ? 'or higher' : 'or lower', rd = u && u.k === 'wcpm';
    var at = u && u.k === 'pct' ? g.target + '% ' + hiLo : u && u.k === 'of' ? g.target + ' of ' + u.n + ' ' + hiLo : rd ? g.target + ' ' + more + ' words correct per minute' + (maxE != null ? ' with ' + maxE + ' or fewer errors' : '') : g.target + (g.unit ? ' ' + g.unit : '') + ' ' + (/min|minute|day|time|word|point|sentence|step|prompt|error|reminder|redirect|strateg/i.test(g.unit || '') ? more : hiLo);
    var noun = rd ? 'timed read' : 'result';
    if (!of) return { text: hit + ' of ' + pts.length + ' ' + noun + (pts.length === 1 ? '' : 's') + ' at ' + at + '. The goal does not say how many times', met: false, need: null, of: null, n: all.length };
    return { text: hit + ' of the last ' + pts.length + ' ' + noun + (pts.length === 1 ? '' : 's') + ' at ' + at, met: pts.length >= of && hit >= need, need: need, of: of, n: all.length };
  }
  // fewer results than the criterion looks at: say so instead of a check ("Not enough results yet (2 of 5)")
  function enoughText(g, trials) { var c = critCheck(g, trials); return c && c.of && c.n < c.of ? 'Not enough results yet (' + c.n + ' of ' + c.of + ')' : ''; }
  // progress toward the target in %, or null when the IEP gives no starting score (never a made-up one)
  var PCT_MIN = 3;   // progress toward the target needs at least 3 results
  function pct(g, trials) {
    if (g.nobase || series(g, trials).length < PCT_MIN) return null;
    var l = last(g, trials); var span = g.target - g.base;
    if (!span) return l.score >= g.target ? 100 : 0;
    return Math.max(0, Math.min(100, Math.round((l.score - g.base) / span * 100)));
  }
  function trend(g, trials) {
    var e = series(g, trials); if (e.length < 2) return 'Not enough entries yet';
    var a = e.slice(-3), d = (a[a.length - 1].score - a[0].score) * (upOf(g) ? 1 : -1), tol = Math.abs(g.nobase ? g.target : g.target - g.base) * 0.05;
    return d > tol ? 'Rising toward the target' : d < -tol ? 'Moving away from the target' : 'Holding steady';
  }
  // below the starting point says so (never "0%"); the percent is from the latest result (F5)
  function progText(g, trials) {
    var n = series(g, trials).length; if (g.nobase) return 'not given (no starting score in the IEP)'; if (n < PCT_MIN) return 'Not enough results yet (' + n + ' of ' + PCT_MIN + ')';
    var l = last(g, trials), u = g.unit ? ' ' + g.unit : '';
    if (g.target !== g.base && (upOf(g) ? l.score < g.base : l.score > g.base)) return 'Below the starting point (started at ' + g.base + u + ', now ' + l.score + u + ')';
    return pct(g, trials) + '% (based on the latest result)';
  }
  // the last 3 results in plain words, or '' with fewer than 3
  function trendText(g, trials) { if (series(g, trials).length < 3) return ''; var t = trend(g, trials); return t === 'Rising toward the target' ? 'The last 3 results went up, toward the target.' : t === 'Moving away from the target' ? 'The last 3 results went down, away from the target.' : 'The last 3 results stayed about the same.'; }
  // marked met, but the latest result is short of the target (shown to the teacher on screen, never printed)
  function metLow(g, trials) { var l = last(g, trials); return g.st === 'met' && !!l && (upOf(g) ? l.score < g.target : l.score > g.target); }
  // shown status: "Met" only when the teacher marked it; a goal with any result (entry, quick check, lab session) is at least Progressing, also for older saves
  function statusOf(g, trials) { return g.st === 'met' ? 'met' : g.st === 'prog' || (g.entries || []).length || (trials || []).length ? 'prog' : 'not'; }
  var baseText = function (g) { return g.nobase ? 'not given' : g.base + (g.unit ? ' ' + g.unit : ''); };
  // a small line chart: dashed line = target. No baseline in the scale when it is not given.
  function spark(g, trials, w, h, col) {
    var e = series(g, trials).slice(-12), sc = e.map(function (x) { return x.score; }), ref = g.nobase ? [g.target] : [g.base, g.target];
    var lo = Math.min.apply(null, ref.concat(sc)), hi = Math.max.apply(null, ref.concat(sc)), sp = hi - lo || 1, l = e[e.length - 1];
    var X = function (i) { return e.length < 2 ? w / 2 : 6 + i * (w - 12) / (e.length - 1); }, Y = function (v) { return h - 5 - (v - lo) / sp * (h - 10); };
    var pts = e.map(function (x, i) { return X(i).toFixed(1) + ',' + Y(x.score).toFixed(1); }).join(' ');
    return '<svg class="spark" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(e.length ? e.length + ' entries, latest ' + l.score : 'No entries yet') + '"><line x1="0" x2="' + w + '" y1="' + Y(g.target) + '" y2="' + Y(g.target) + '" stroke="' + col + '" stroke-dasharray="4 3" opacity=".55"/>' +
      (e.length > 1 ? '<polyline points="' + pts + '" fill="none" stroke="' + col + '" stroke-width="2"/>' : '') + e.map(function (x, i) { return '<circle cx="' + X(i) + '" cy="' + Y(x.score) + '" r="3" fill="' + col + '"/>'; }).join('') + '</svg>';
  }
  // the IEP gives no starting score: offered ticked in the goal builder when the goal's notes say so
  var saysNoBase = function (g) { return /\bno (starting score|baseline)\b|\bbaseline (is |was )?(not|never) (given|provided|stated|listed)\b|\bwithout a baseline\b|\bno starting point\b/i.test([g.narr, g.text, g.sup, g.note].join(' ')); };
  /* two tabs or two devices (F2): a three-way merge of Goals Lab saves. base = the copy both started from (null: unknown, then nothing counts as deleted),
     mine = this page, theirs = the newer account copy. Records are matched by key (students by account or id, goals by id and creation stamp, entries by
     their content, check-ins by week, objectives by text, plain values in lists by value). Added on either side: kept. Deleted on one side and unchanged
     on the other: deleted. Changed on both sides: merged inside; a plain value changed on both sides: mine wins. Nothing else is touched. */
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  function rkey(x) {
    if (x === null || typeof x !== 'object') return 'v:' + JSON.stringify(x);
    if (Array.isArray(x.goals)) return x.em ? 'e:' + x.em : 's:' + x.id + ':' + (x.c || '');   // a student
    if (x.id != null) return 'i:' + x.id + ':' + (x.c || '');   // a goal (c: when it was made, so two goals made apart never mix)
    if (x.w != null) return 'w:' + x.w;   // a weekly check-in
    if (x.t != null && 'done' in x) return 'o:' + x.t;   // an objective
    return 'j:' + JSON.stringify(x);   // an entry, a work sample: never edited, only added or deleted
  }
  function merge3(b, m, t) {
    if (same(m, t)) return m; if (b !== undefined && same(m, b)) return t; if (b !== undefined && same(t, b)) return m;
    if (Array.isArray(m) && Array.isArray(t)) {
      var B = {}, M = {}, T = {}, out = [], seen = {};
      // equal entries in one list (Did it tapped twice the same day) are told apart by how many came before, so every copy survives
      var keys = function (a, into) { var n = {}; return a.map(function (x) { var k = rkey(x); if (k.charAt(0) === 'j') { n[k] = (n[k] || 0) + 1; k += '#' + n[k]; } if (into) into[k] = x; return k; }); };
      keys(Array.isArray(b) ? b : [], B); var mk = keys(m, M), tk = keys(t, T);
      mk.concat(tk).forEach(function (k) {
        if (seen[k]) return; seen[k] = 1; var inB = k in B, inM = k in M, inT = k in T;
        if (inM && inT) out.push(merge3(inB ? B[k] : undefined, M[k], T[k]));
        else if (inM) { if (!(inB && same(B[k], M[k]))) out.push(M[k]); }   // only here: added here, or changed here after they deleted it (kept: never lose a record)
        else if (!(inB && same(B[k], T[k]))) out.push(T[k]);
      });
      return out;
    }
    if (m && t && typeof m === 'object' && typeof t === 'object' && !Array.isArray(m) && !Array.isArray(t)) {
      var bb = b && typeof b === 'object' && !Array.isArray(b) ? b : null, o = {};
      Object.keys(m).concat(Object.keys(t)).forEach(function (k) {
        if (k in o) return; var inB = !!bb && k in bb, inM = k in m, inT = k in t;
        if (inM && inT) o[k] = merge3(inB ? bb[k] : undefined, m[k], t[k]);
        else if (inM) { if (!(inB && same(bb[k], m[k]))) o[k] = m[k]; }
        else if (!(inB && same(bb[k], t[k]))) o[k] = t[k];
      });
      return o;
    }
    return m;
  }
  function mergeSave(base, mine, theirs) {
    if (!theirs || typeof theirs !== 'object') return mine; if (!mine || typeof mine !== 'object') return theirs;
    var o = merge3(base || undefined, mine, theirs);
    o.tab = mine.tab; o.sel = mine.sel; o.gsel = mine.gsel;   // what this page has open stays
    // ids made on two devices apart can match: the older record keeps the id, the other gets a new one
    var sid = Math.max(+mine.sid || 1, +theirs.sid || 1), gid = Math.max(+mine.gid || 1, +theirs.gid || 1), byC = function (a, b) { return String(a.c || '') < String(b.c || '') ? -1 : 1; };
    var stus = Array.isArray(o.students) ? o.students : [], ss = {}, gs = {};
    stus.slice().sort(byC).forEach(function (x) { if (ss[x.id]) x.id = sid++; ss[x.id] = 1; });
    var goals = []; stus.forEach(function (x) { (Array.isArray(x.goals) ? x.goals : []).forEach(function (g) { goals.push(g); }); });
    goals.sort(byC).forEach(function (g) { if (gs[g.id]) g.id = gid++; gs[g.id] = 1; sid = Math.max(sid, 1); gid = Math.max(gid, (+g.id || 0) + 1); });
    stus.forEach(function (x) { sid = Math.max(sid, (+x.id || 0) + 1); });
    o.sid = sid; o.gid = gid; return o;
  }
  /* Teacher Hub taps (backend collection 'hublog'), kept apart from his Goals Lab save so a save here never overwrites them. h = { e: [entry + id, g, gc, hn], a: { key: [dates] } }.
     hubEnts: this goal's Hub entries (goal id and stamp), each once, none already in g.entries. hubMerge: a copy of the student with them in, for the reports:
     entries by id (never twice), accommodation days as a set, a typed support ('x:') joins accx, and hn (his Hub note) left out so it never prints.
     Keep hubMerge_ in backend/Code.gs the same (goalsrep). */
  function hubEnts(g, h) {
    var have = {}; (g.entries || []).forEach(function (e) { if (e && e.id) have[e.id] = 1; });
    return ((h && h.e) || []).filter(function (x) { if (!x || +x.g !== +g.id || (x.gc && g.c && x.gc !== g.c) || have[x.id]) return false; have[x.id] = 1; return true; });
  }
  function hubMerge(s, h) {
    if (!h) return s;
    var o = JSON.parse(JSON.stringify(s)), by = function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; };
    o.goals = (o.goals || []).map(function (g) { g.entries = (g.entries || []).concat(hubEnts(g, h).map(function (x) { var e = JSON.parse(JSON.stringify(x)); delete e.hn; return e; })).sort(by); return g; });
    o.alog = o.alog || {}; o.accx = o.accx || [];
    Object.keys(h.a || {}).forEach(function (k) {
      var L = (o.alog[k] || []).concat(h.a[k] || []); o.alog[k] = L.filter(function (d, i) { return L.indexOf(d) === i; }).sort();
      if (k.indexOf('x:') === 0 && o.alog[k].length && o.accx.indexOf(k.slice(2)) < 0) o.accx.push(k.slice(2));
    });
    return o;
  }
  return { hubEnts: hubEnts, hubMerge: hubMerge, defLabs: defLabs, MATH_RULES: MATH_RULES, mergeSave: mergeSave, AREAS: AREAS, areaOf: areaOf, LABN: LABN, EVERYDAY: EVERYDAY, PRACTICE_ONLY: PRACTICE_ONLY, ACADEMIC: ACADEMIC, onlyOf: onlyOf, GLABS: GLABS, STATUS: STATUS, ACC: ACC, esc: esc,
    unitKind: unitKind, fillKind: fillKind, fillFrom: fillFrom, isTyping: isTyping, untimedText: untimedText, lookOff: lookOff, trialScore: trialScore, trialOn: trialOn, labName: labName, trialText: trialText, trialSrc: trialSrc, trialUse: trialUse, minGoal: minGoal, upOf: upOf,
    series: series, last: last, trendText: trendText, metLow: metLow, critCheck: critCheck, enoughText: enoughText, pct: pct, progText: progText, statusOf: statusOf, PCT_MIN: PCT_MIN, trend: trend, baseText: baseText, spark: spark, saysNoBase: saysNoBase };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = MMGoals;
