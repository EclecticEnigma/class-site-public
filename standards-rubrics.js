/* Standards + rubrics for every Lab. Pure data and functions: no student data, no DOM needed (works in the browser as window.MMStandards and in Node as module.exports).
   Used by the Hub's Standards button (Source code/Standards.html is a copy of this file: re-copy after editing). A lab's own print sheet can use it later:  a script tag with src="standards-rubrics.js" (never write a closing script tag in this comment: it breaks the Hub include)
     MMStandards.standardsFor('vocab')        -> [{code, domain, can, skill, conf, local}]   what the lab gives evidence for ("I can" statements)
     MMStandards.rubricFor('L.6.4', 'vocab')  -> [{level:4, name:'Exceeds', text}, ... 1]      4-level rubric for one standard; text ends with the measurable bands for that lab
     MMStandards.rubricHtml('vocab')          -> printable HTML (standards, I can, 4 levels) for a lab's print sheet (classes: .sr-*; no styling shipped)
     MMStandards.keyHtml()                    -> the 4-level key as HTML
     MMStandards.scoreLab('vocab', stats)     -> {level, name, justification, byStd:[{code,level,justification}], evidence:[[label,value]...]} or level 0 when there is no evidence
     MMStandards.rollup([scoreLab results])   -> [{code, level, labs:[ids]}] one level per standard across all labs
     MMStandards.fromReport(reply, extras)    -> {labId: stats} built from the Teacher Tools backend's action=report reply (see below)
   stats (every field optional): { items: right answers recorded, steps: steps finished, perfect: steps done with no misses, days: school days with activity,
     acc: accuracy % (0-100) if known, tried: items attempted if known (acc is then computed when acc is missing and right is given), right,
     written: written answers/journals, wcpm, firstWcpm, grow, note, override:{ 'L.6.4': {level:3, note:'why'} } }
   WHAT THE LABS RECORD (backend ledger, per lab id): items = right answers only (wrong answers are not logged), steps, perfect (steps with no misses), quick, all (finished every step),
   plus an activity log (newest 100 events: item/step/lab/journal/answer with day). So accuracy is NOT on the server: the report uses the share of steps finished with no misses ("first-try steps") as the
   quality measure, unless Mr. Miller types or pastes an accuracy. Fluency Lab also keeps WCPM + accuracy (flusum row), Vocab keeps its own record (vrec).
   BANDS (same for every lab so the key is simple; written out for the printed key by bandsText):
     quality Q (from accuracy if known: 90+ = 4, 75-89 = 3, 60-74 = 2, below 60 = 1; else from first-try steps: 60%+ = 4, 35-59% = 3, 15-34% = 2, below 15% = 1; no quality number = at most 3)
     volume V (practice labs: right answers 40+ on 4+ days = 4, 20+ on 3+ days = 3, 8+ = 2, 1+ = 1; writing/thinking labs count steps + written answers: 8+ on 4+ days = 4, 5+ on 3+ days = 3, 2+ = 2, 1+ = 1)
     level = the lower of Q and V, so a few perfect answers cannot say "Exceeds". No activity = "No evidence yet" (level 0), never a low grade.
   The teacher can override any standard's level with a reason (stats.override), so the final grade is always his judgment, with the evidence beside it. */
(function (root) {
  'use strict';
  var LEVELS = [
    { level: 4, name: 'Exceeds', short: 'E' }, { level: 3, name: 'Meets', short: 'M' },
    { level: 2, name: 'Approaching', short: 'A' }, { level: 1, name: 'Beginning', short: 'B' }
  ];
  var LNAME = { 0: 'No evidence yet', 1: 'Beginning', 2: 'Approaching', 3: 'Meets', 4: 'Exceeds' };

  /* conf: 'high' = exact CCSS code and wording checked from memory of the published standard;
     'below' = real CCSS code from another grade (the lab practices a skill under grade 6, flagged in the printout);
     'above' = real code from grade 7 (preview); 'medium' = real code, but the fit to this lab is a judgment call; 'local' = NOT a Common Core code (Mr. Miller's own habit outcome). */
  var S = {
    'RL.6.1': ['Reading Literature', 'cite text evidence to support what a story says and what I infer', 'chooses the strongest evidence and explains how it supports the point', 'high'],
    'RL.6.2': ['Reading Literature', 'find the theme or central idea of a story and summarize it', 'explains how specific details build the theme', 'high'],
    'RL.6.3': ['Reading Literature', 'describe how a story plot unfolds and how characters respond as it moves toward an ending', 'explains how the choices a character makes change the plot', 'high'],
    'RL.6.4': ['Reading Literature', 'work out the meaning of words and phrases in a story, including figurative and connotative meanings', 'explains how word choice shapes tone or meaning', 'high'],
    'RL.6.10': ['Reading Literature', 'read and understand stories at my grade level (grades 6-8 band)', 'reads harder passages with the same understanding', 'high'],
    'RI.6.1': ['Reading Informational', 'cite text evidence to support what an article says and what I infer', 'chooses the strongest evidence and explains how it supports the point', 'high'],
    'RI.6.2': ['Reading Informational', 'find the central idea of an article and summarize it without my opinions', 'shows how key details develop the central idea', 'high'],
    'RI.6.4': ['Reading Informational', 'work out the meaning of words and phrases in an article, including technical words', 'explains how word choice shapes meaning', 'high'],
    'RI.6.7': ['Reading Informational', 'use information from maps, pictures, charts and words together', 'combines several sources to answer a new question', 'medium'],
    'RI.6.10': ['Reading Informational', 'read and understand articles at my grade level (grades 6-8 band)', 'reads harder passages with the same understanding', 'high'],
    'RF.5.4': ['Fluency (grade 5 standard, carried forward)', 'read grade-level text accurately and smoothly so I understand it', 'keeps accuracy and expression on harder text and grows in words correct per minute', 'below'],
    'W.6.1': ['Writing', 'write an argument with a claim, reasons and evidence', 'organizes reasons logically and answers a counter-claim', 'high'],
    'W.6.2': ['Writing', 'write an informative text that explains a topic with facts and details', 'uses precise vocabulary, transitions and a strong conclusion', 'high'],
    'W.6.3': ['Writing', 'write a story with a clear sequence, details and a conclusion', 'uses dialogue, pacing and sensory details on purpose', 'high'],
    'W.6.4': ['Writing', 'write clearly so my organization and style fit the task and audience', 'adjusts style and organization for different tasks', 'high'],
    'W.6.5': ['Writing', 'plan, revise and edit my writing', 'revises for meaning, not only for mistakes', 'high'],
    'W.6.9': ['Writing', 'use evidence from a text to support my writing', 'explains the evidence instead of only quoting it', 'high'],
    'W.6.10': ['Writing', 'write regularly, in short sessions and over time', 'keeps writing regularly with growing detail and reflection', 'high'],
    'L.6.1': ['Language', 'use grammar correctly (pronouns, shifts, vague pronouns, standard English)', 'fixes tricky grammar errors in new sentences', 'high'],
    'L.6.2': ['Language', 'use capitalization, punctuation and spelling correctly', 'catches and corrects subtle errors, including punctuation that sets off extra information', 'high'],
    'L.6.2.b': ['Language', 'spell grade-level words correctly', 'spells irregular and multi-part words correctly in my own writing', 'high'],
    'L.6.3': ['Language', 'vary my sentences and keep a consistent style and tone', 'chooses a sentence pattern to fit meaning and style', 'high'],
    'L.6.4': ['Language', 'figure out the meaning of unknown words and phrases', 'uses two or more methods and checks the meaning', 'high'],
    'L.6.4.a': ['Language', 'use context clues to figure out a word', 'explains which clue gave the meaning', 'high'],
    'L.6.4.b': ['Language', 'use Greek and Latin prefixes, suffixes and roots to figure out a word', 'figures out and explains meanings of new words built from parts', 'high'],
    'L.6.5': ['Language', 'understand figurative language and word relationships', 'explains why an author chose a word or comparison', 'high'],
    'L.6.6': ['Language', 'learn and use grade-level academic and subject words', 'uses new words correctly in my own speaking and writing', 'high'],
    '3.OA.C.7': ['Math (grade 3 standard, carried forward)', 'multiply and divide basic facts quickly and accurately', 'stays accurate while speeding up', 'below'],
    '7.NS.A.1': ['Math (grade 7 preview)', 'add and subtract positive and negative numbers', 'explains the rule with a number line or a context', 'above'],
    '7.NS.A.2': ['Math (grade 7 preview)', 'multiply and divide positive and negative numbers', 'explains the sign rules', 'above'],
    '4.NF.A.1': ['Math (grade 4 standard, carried forward)', 'explain why fractions are equal and write equal fractions', 'explains with a model and a number rule', 'below'],
    '4.NF.A.2': ['Math (grade 4 standard, carried forward)', 'compare fractions and justify the comparison', 'compares with unlike denominators and explains why', 'below'],
    '5.NF.A.1': ['Math (grade 5 standard, carried forward)', 'add and subtract fractions and mixed numbers with unlike denominators', 'solves multi-step problems and checks for reasonableness', 'below'],
    '5.NF.B.4': ['Math (grade 5 standard, carried forward)', 'multiply a fraction by a whole number or fraction', 'explains the product with an area model', 'below'],
    '6.NS.A.1': ['Math: Number System', 'divide fractions by fractions and solve word problems with them', 'writes and solves story problems and explains with a model', 'high'],
    '6.NS.B.3': ['Math: Number System', 'add, subtract, multiply and divide multi-digit decimals fluently', 'solves multi-step money problems and checks reasonableness', 'high'],
    '6.NS.B.4': ['Math: Number System', 'find the greatest common factor and least common multiple', 'uses them to simplify and to solve problems', 'high'],
    '6.RP.A.3.b': ['Math: Ratios and Proportions', 'solve unit rate problems, including unit pricing', 'compares deals and explains the better buy', 'high'],
    '6.RP.A.3.c': ['Math: Ratios and Proportions', 'find a percent of a quantity (discounts, tax, tips)', 'finds the whole from a part and a percent', 'high'],
    '6.RP.A.3.d': ['Math: Ratios and Proportions', 'convert measurement units using ratios', 'converts in multi-step problems and explains the ratio used', 'high'],
    '2.MD.C.8': ['Math (grade 2 standard, carried forward)', 'count coins and bills and solve money problems', 'makes change and plans purchases accurately', 'below'],
    '3.MD.A.1': ['Math (grade 3 standard, carried forward)', 'tell time and work out how much time passes', 'solves elapsed-time word problems with schedules', 'below'],
    '3.MD.A.2': ['Math (grade 3 standard, carried forward)', 'measure and estimate weight, mass and liquid volume', 'estimates close and chooses the right tool and unit', 'below'],
    '4.MD.A.2': ['Math (grade 4 standard, carried forward)', 'solve word problems about distance, time, volume, mass and money', 'solves multi-step problems and checks the answer', 'below'],
    '5.MD.A.1': ['Math (grade 5 standard, carried forward)', 'convert between units in the same measurement system', 'converts in multi-step problems', 'below'],
    'D2.Geo.2.6-8': ['Social Studies (C3 Framework, geography)', 'use maps to explain where places are and how they relate', 'explains relationships between places using map evidence', 'medium'],
    'LH.1': ['Learner habits (local outcome, not Common Core)', 'use study strategies that work and keep my own study tools', 'chooses and explains a strategy for each kind of task', 'local'],
    'LH.2': ['Learner habits (local outcome, not Common Core)', 'set a goal, check in on it and reflect on my growth', 'adjusts a plan from evidence of my progress', 'local']
  };
  Object.keys(S).forEach(function (k) {
    var a = S[k]; S[k] = { code: k, domain: a[0], can: 'I can ' + a[1] + '.', skill: a[1], ext: a[2], conf: a[3], local: a[3] === 'local' };
  });

  /* kind 'items' = right-answer practice lab; 'steps' = writing/thinking lab (steps + written answers are the volume) */
  var LABS = {
    vocab: { name: 'Vocab Lab', kind: 'items', std: ['L.6.4', 'L.6.4.a', 'L.6.5', 'L.6.6'] },
    fluency: { name: 'Fluency Lab', kind: 'steps', std: ['RF.5.4', 'RL.6.10', 'RI.6.10', 'W.6.10'] },
    math: { name: 'Math Facts Lab', kind: 'items', std: ['3.OA.C.7', '7.NS.A.1', '7.NS.A.2'] },
    morph: { name: 'Morphology Lab', kind: 'items', std: ['L.6.4.b', 'L.6.6', 'L.6.2.b'] },
    proof: { name: 'Proofreading Lab (Passage Proof)', kind: 'items', std: ['L.6.1', 'L.6.2', 'L.6.2.b', 'W.6.5'] },
    grammar: { name: 'Grammar Lab', kind: 'items', std: ['L.6.1', 'L.6.2', 'L.6.3'] },
    writing: { name: 'Writing Lab', kind: 'steps', std: ['W.6.1', 'W.6.2', 'W.6.3', 'W.6.4', 'W.6.5', 'W.6.9'] },
    annotation: { name: 'Annotation Lab', kind: 'steps', std: ['RL.6.1', 'RI.6.1', 'RI.6.2', 'RI.6.4', 'W.6.10'] },
    spell: { name: 'Spelling Lab', kind: 'items', std: ['L.6.2.b', 'L.6.4.b'] },
    fractions: { name: 'Fractions Lab', kind: 'items', std: ['4.NF.A.1', '4.NF.A.2', '5.NF.A.1', '5.NF.B.4', '6.NS.A.1', '6.NS.B.4'] },
    money: { name: 'Money Lab', kind: 'items', std: ['2.MD.C.8', '6.NS.B.3', '6.RP.A.3.b', '6.RP.A.3.c', '4.MD.A.2'] },
    time: { name: 'Time Lab', kind: 'items', std: ['3.MD.A.1', '4.MD.A.2'] },
    measurement: { name: 'Measurement Lab', kind: 'items', std: ['3.MD.A.2', '5.MD.A.1', '6.RP.A.3.d', '4.MD.A.2'] },
    'map-lab': { name: 'Map Lab', kind: 'items', std: ['RI.6.7', 'D2.Geo.2.6-8'] },
    'story-lab': { name: 'Story Lab', kind: 'steps', std: ['RL.6.1', 'RL.6.3', 'RL.6.4'] },
    'study-lab': { name: 'Study Lab', kind: 'steps', std: ['LH.1', 'W.6.10'] },
    'goals-lab': { name: 'Goals Lab', kind: 'steps', std: ['LH.2', 'W.6.10'] }
  };
  /* ledger ids used by the backend are the LabKit.init ids above; these aliases let a pasted report with older keys still match */
  var ALIAS = { spelling: 'spell', 'passage-proof': 'proof', 'math-facts': 'math', map: 'map-lab', study: 'study-lab', goals: 'goals-lab', frac: 'fractions' };

  function num(x) { x = Number(x); return isFinite(x) ? x : null; }
  function pct(x) { return Math.round(x) + '%'; }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function resolve(id) { return LABS[id] ? id : (ALIAS[id] || id); }
  function standardsFor(labId) { var L = LABS[resolve(labId)]; return L ? L.std.map(function (c) { return S[c]; }) : []; }
  function accOf(st) {
    var a = num(st.acc); if (a != null) return a;
    var r = num(st.right), t = num(st.tried); return r != null && t > 0 ? 100 * r / t : null;
  }
  function volOf(kind, st) {
    var u = kind === 'steps' ? (num(st.steps) || 0) + (num(st.written) || 0) : (num(st.items) || 0), d = num(st.days);
    var t = kind === 'steps' ? [[8, 4], [5, 3], [2, 0], [1, 0]] : [[40, 4], [20, 3], [8, 0], [1, 0]], lv = 0;
    for (var i = 0; i < 4; i++) if (u >= t[i][0] && (d == null || d >= t[i][1])) { lv = 4 - i; break; }
    return { u: u, level: lv };
  }
  function qualOf(st) {
    var a = accOf(st);
    if (a != null) return { kind: 'acc', v: a, level: a >= 90 ? 4 : a >= 75 ? 3 : a >= 60 ? 2 : 1 };
    var s = num(st.steps) || 0, p = num(st.perfect);
    if (p != null && s >= 3) { var r = 100 * p / s; return { kind: 'first', v: r, level: r >= 60 ? 4 : r >= 35 ? 3 : r >= 15 ? 2 : 1 }; }
    return { kind: 'none', v: null, level: 3 };
  }
  function bandsText(kind) {
    var vol = kind === 'steps' ? '8+ steps and written answers on 4+ days = Exceeds, 5+ on 3+ days = Meets, 2+ = Approaching, 1 = Beginning'
      : '40+ right answers on 4+ days = Exceeds, 20+ on 3+ days = Meets, 8+ = Approaching, 1+ = Beginning';
    return 'Evidence bands: accuracy 90%+ = Exceeds, 75-89% = Meets, 60-74% = Approaching, under 60% = Beginning (when accuracy is not recorded, steps finished with no misses: 60%+, 35-59%, 15-34%, under 15%). Amount of practice: ' + vol + '. The level is the lower of the two.';
  }
  function rubricFor(code, labId) {
    var s = S[code]; if (!s) return [];
    var L = LABS[resolve(labId || '')], b = bandsText(L ? L.kind : 'items');
    return [
      { level: 4, name: 'Exceeds', text: 'Shows this skill on their own and accurately, including harder and new items, and ' + s.ext + '. Top evidence band in both quality and amount.' },
      { level: 3, name: 'Meets', text: 'Shows this skill accurately, with only a few errors, in the lab\'s regular work. Evidence in the Meets band.' },
      { level: 2, name: 'Approaching', text: 'Shows this skill on familiar items, with several errors; needs hints or reminders. Evidence in the Approaching band.' },
      { level: 1, name: 'Beginning', text: 'Is beginning to show this skill; frequent errors; needs support to start. Evidence in the Beginning band.' }
    ].map(function (r) { r.bands = b; return r; });
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function confNote(c) {
    return c === 'below' ? ' (earlier-grade standard)' : c === 'above' ? ' (grade 7 preview)' : c === 'local' ? ' (local outcome, not Common Core)' : c === 'medium' ? ' (partial fit)' : '';
  }
  function keyHtml() {
    return '<table class="sr-key"><thead><tr><th>Level</th><th>What it means</th></tr></thead><tbody>' +
      '<tr><td><b>4 Exceeds</b></td><td>Shows the skill on their own, accurately, on harder and new items too, and explains or extends it.</td></tr>' +
      '<tr><td><b>3 Meets</b></td><td>Shows the skill accurately with only a few errors in regular work. This is the goal.</td></tr>' +
      '<tr><td><b>2 Approaching</b></td><td>Shows the skill on familiar items with several errors; needs hints or reminders.</td></tr>' +
      '<tr><td><b>1 Beginning</b></td><td>Is beginning to show the skill; frequent errors; needs support.</td></tr></tbody></table>' +
      '<p class="sr-bands">' + esc(bandsText('items')) + ' For writing and thinking labs, amount of practice counts steps and written answers (' + esc(bandsText('steps').split('Amount of practice: ')[1]) + ')</p>';
  }
  function rubricHtml(labId) {
    var L = LABS[resolve(labId)]; if (!L) return '';
    return '<section class="sr-rubric"><h3 class="sr-h">' + esc(L.name) + ': standards and rubric</h3>' + standardsFor(labId).map(function (s) {
      return '<div class="sr-std"><p><b>' + esc(s.code) + '</b>' + esc(confNote(s.conf)) + ' ' + esc(s.can) + '</p><ol class="sr-lv" reversed>' +
        rubricFor(s.code, labId).map(function (r) { return '<li value="' + r.level + '"><b>' + r.name + ':</b> ' + esc(r.text) + '</li>'; }).join('') + '</ol></div>';
    }).join('') + '<p class="sr-bands">' + esc(bandsText(L.kind)) + '</p></section>';
  }

  /* evidence rows for the printed table: [label, value] */
  function evidenceRows(kind, st) {
    var r = [], a = accOf(st);
    if (num(st.items) != null) r.push(['Right answers recorded', String(st.items)]);
    if (num(st.steps) != null) r.push(['Steps finished', String(st.steps)]);
    if (num(st.perfect) != null) r.push(['Steps with no misses (first try)', String(st.perfect)]);
    if (num(st.written)) r.push(['Written answers or journals', String(st.written)]);
    if (num(st.days) != null) r.push(['School days with work', String(st.days)]);
    if (a != null) r.push(['Accuracy', pct(a)]);
    if (num(st.wcpm) != null) r.push(['Words correct per minute (latest)', String(Math.round(st.wcpm))]);
    if (num(st.grow) != null && st.grow) r.push(['Growth in WCPM since the first reading', (st.grow > 0 ? '+' : '') + Math.round(st.grow)]);
    return r;
  }
  function justify(labId, st, q, v, level) {
    var L = LABS[labId], parts = [], u = v.u, d = num(st.days);
    var unit = L.kind === 'steps' ? 'steps and written answers' : 'right answers';
    if (!u && !(num(st.steps))) return 'No work from this lab is recorded yet, so there is no evidence to score.';
    if (q.kind === 'acc') parts.push('Scored ' + pct(q.v) + (num(st.tried) ? ' on ' + plural(num(st.tried), 'item') : '') + (d ? ' across ' + plural(d, 'school day') : ''));
    else parts.push('Recorded ' + plural(u, unit.replace(/s$/, '').replace(/ and written answer$/, ' or written answer')) + (d ? ' across ' + plural(d, 'school day') : ''));
    if (q.kind === 'acc') parts.push('with ' + plural(u, unit.replace(/s$/, '').replace(/ and written answer$/, ' or written answer')) + ' recorded');
    if (q.kind === 'first') parts.push('and finished ' + pct(q.v) + ' of ' + plural(num(st.steps), 'step') + ' with no misses (' + num(st.perfect) + ' first try)');
    var s = parts.join(' ') + '. ';
    s += 'Quality band: ' + LNAME[q.level] + (q.kind === 'none' ? ' (accuracy not recorded, so Exceeds is not scored from activity alone)' : '') + '. Amount of practice: ' + LNAME[v.level] + '. ';
    s += 'Level: ' + LNAME[level] + (level < Math.max(q.level, v.level) ? ' (the lower of the two).' : '.');
    return s;
  }
  function scoreLab(labId, stats) {
    labId = resolve(labId);
    var L = LABS[labId], st = stats || {};
    if (!L) return { lab: labId, level: 0, name: LNAME[0], justification: 'Unknown lab.', byStd: [], evidence: [] };
    var v = volOf(L.kind, st), q = qualOf(st), level = v.level ? Math.min(q.level, v.level) : 0;
    var text = justify(labId, st, q, v, level), ov = st.override || {};
    var by = L.std.map(function (code) {
      var o = ov[code], lv = level, j = text;
      if (o && num(o.level) >= 1 && o.level <= 4) { lv = Math.round(o.level); j = 'Teacher judgment: ' + LNAME[lv] + (o.note ? '. ' + o.note : '') + '. Lab evidence: ' + text; }
      return { code: code, level: lv, name: LNAME[lv], justification: j };
    });
    return { lab: labId, labName: L.name, kind: L.kind, level: level, name: LNAME[level], justification: text, byStd: by, evidence: evidenceRows(L.kind, st), q: q, v: v, note: st.note || '' };
  }
  function rollup(results) {
    var m = {};
    (results || []).forEach(function (r) { (r.byStd || []).forEach(function (s) { if (s.level > 0) (m[s.code] = m[s.code] || []).push({ lab: r.lab, level: s.level }); }); });
    return Object.keys(m).map(function (code) {
      var a = m[code], mean = a.reduce(function (t, x) { return t + x.level; }, 0) / a.length;
      return { code: code, level: Math.min(4, Math.max(1, Math.round(mean))), labs: a.map(function (x) { return x.lab; }) };
    });
  }
  /* Teacher Tools backend: action=report (reply r) gives r.labs[id] = {xp, items, steps, perfect, quick, all, last}, r.events = newest 100 [{t, k, lab, n, d}].
     extras (optional): { fluency: one row of action=flutrack for this student {reads,first,last,best,grow,acc,...}, vocab: action=vrec reply } */
  function fromReport(r, extras) {
    var out = {}, labs = (r && r.labs) || {}, ev = (r && r.events) || [], ex = extras || {}, DAY = 86400000;
    var days = {}, written = {};
    ev.forEach(function (e) {
      if (!e.lab) return;
      if (e.k === 'item' || e.k === 'step' || e.k === 'lab' || e.k === 'journal' || e.k === 'answer') { (days[e.lab] = days[e.lab] || {})[Math.floor((e.t + 10 * 3600000) / DAY)] = 1; } // Guam is UTC+10
      if (e.k === 'journal' || e.k === 'answer') written[e.lab] = (written[e.lab] || 0) + 1;
    });
    Object.keys(labs).forEach(function (id) {
      var x = labs[id] || {};
      out[resolve(id)] = { items: x.items || 0, steps: x.steps || 0, perfect: x.perfect || 0, days: Object.keys(days[id] || {}).length || undefined, written: written[id] || 0, xp: x.xp || 0 };
    });
    if (ex.fluency) {
      var f = out.fluency = out.fluency || { items: 0, steps: 0, perfect: 0 };
      if (ex.fluency.last) f.wcpm = ex.fluency.last; if (ex.fluency.grow) f.grow = ex.fluency.grow;
      if (ex.fluency.acc) f.acc = ex.fluency.acc <= 1 ? ex.fluency.acc * 100 : ex.fluency.acc; // latest reading's accuracy
      f.written = Math.max(f.written || 0, ex.fluency.jn || 0);
    }
    return out;
  }
  var api = { LEVELS: LEVELS, LEVEL_NAME: LNAME, STANDARDS: S, LABS: LABS, standardsFor: standardsFor, rubricFor: rubricFor, rubricHtml: rubricHtml, keyHtml: keyHtml,
    bandsText: bandsText, scoreLab: scoreLab, rollup: rollup, fromReport: fromReport, confNote: confNote, resolve: resolve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MMStandards = api;
})(typeof window !== 'undefined' ? window : globalThis);
