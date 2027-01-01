/* Standards + rubrics for every Lab. Pure data and functions: no student data, no DOM needed (works in the browser as window.MMStandards and in Node as module.exports).
   Used by the Hub's Standards button (Source code/Standards.html is a copy of this file: re-copy after editing). A lab's own print sheet can use it later:  a script tag with src="standards-rubrics.js" (never write a closing script tag in this comment: it breaks the Hub include)
     MMStandards.standardsFor('vocab')        -> [{code, domain, can, skill, conf, local}]   what the lab gives evidence for ("I can" statements)
     MMStandards.rubricFor('L.6.4', 'vocab')  -> [{level:4, name:'Exceeds', text}, ... 1]      4-level rubric for one standard; text ends with the measurable bands for that lab
     MMStandards.rubricHtml('vocab')          -> printable HTML (standards, I can, 4 levels) for a lab's print sheet (classes: .sr-*; no styling shipped)
     MMStandards.keyHtml()                    -> the 4-level key as HTML
     MMStandards.scoreLab('vocab', stats)     -> {level, name, justification, byStd:[{code,level,justification}], evidence:[[label,value]...]} or level 0 when there is no evidence
     MMStandards.rollup([scoreLab results])   -> [{code, level, labs:[ids]}] one level per standard across all labs
     MMStandards.fromReport(reply, extras)    -> {labId: stats} built from the Teacher Tools backend's action=report reply (see below)
   stats (every field optional): { items: right answers recorded, steps: steps finished, perfect: steps with 3+ right answers and no Show me, rs: rated steps (3+ right answers), rp: rated steps with no Show me, days: school days with activity,
     acc: accuracy % (0-100) if known, tried: items attempted if known (acc is then computed when acc is missing and right is given), right,
     written: written answers/journals, wcpm, firstWcpm, grow, note, override:{ 'L.6.4': {level:3, note:'why'} } }
   WHAT THE LABS RECORD (backend ledger, per lab id): items = right answers only (wrong answers are not logged), steps, perfect (steps with 3+ right answers and no Show me; badges use it), quick, all (finished every step),
   rs/rp (rated steps = steps with 3+ right answers, and rated steps with no Show me; counted from 2026-12-22 on), plus an activity log (newest 100 events: item/step/lab/journal/answer with day).
   So accuracy is NOT on the server: the quality measure is the share of rated steps done without Show me (rp/rs), unless an accuracy is given. Fluency Lab also keeps WCPM + accuracy (flusum row, written by the student's own page: display only), Vocab keeps its own record (vrec).
   BANDS (same for every lab so the key is simple; written out for the printed key by bandsText):
     quality Q (from accuracy if known: 90+ = 4, 75-89 = 3, 60-74 = 2, below 60 = 1; else, with 3+ rated steps, from rp/rs: 60%+ = 4, 35-59% = 3, 15-34% = 2, below 15% = 1;
       else perfect/steps, which is only a lower bound of rp/rs (steps also counts unrated steps): it may give 4 when it reaches 60%, otherwise no quality number = at most 3)
     volume V (practice labs: right answers 40+ = 4, 20+ = 3, 8+ = 2, 1+ = 1; writing/thinking labs count steps + written answers: 8+ = 4, 5+ = 3, 2+ = 2, 1+ = 1;
       labLevels, which makes the real grades, gets no written answers from classlabs, so there it is steps only)
     No day count: the server keeps only the newest 100 events, so days would undercount busy students (removed 2026-12-20 when the report moved off the class curve).
     level = the lower of Q and V, so a few perfect answers cannot say "Exceeds". No activity = "No evidence yet" (level 0), never a low grade.
   stats.override sets one standard's level with a note in scoreLab; no page uses it yet. */
(function (root) {
  'use strict';
  var LEVELS = [
    { level: 4, name: 'Exceeds Standard', short: 'E' }, { level: 3, name: 'Proficient', short: 'P' },
    { level: 2, name: 'Approaching Proficiency', short: 'A' }, { level: 1, name: 'Needs Support', short: 'N' }
  ];
  /* GDOE tiered scale (IMS handbook, GDOE Grading Policy). Level 0 here = no grade yet: NG when there is no evidence, NE when there is some but fewer than MIN_EV pieces (see gradeStandards). */
  var LNAME = { 0: 'NG (no evidence)', 1: 'Needs Support', 2: 'Approaching Proficiency', 3: 'Proficient', 4: 'Exceeds Standard' };

  /* conf: 'high' = exact CCSS code and wording; checked 2026-12-28 against the CCSS text for ELA and most math (site-test/standards/report.md).
     4.NF.A.1, 4.NF.A.2, 5.NF.A.1, 5.NF.B.4 and 6.RP.A.3.b were not in that copy and still rest on memory; D2.Geo.2.6-8 wording is from C3 summaries, not the PDF;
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
    'W.6.1.d': ['Writing', 'keep a formal style in an argument', 'keeps a formal style from start to end and explains why it convinces readers', 'high'],
    'W.6.2': ['Writing', 'write an informative text that explains a topic with facts and details', 'uses precise vocabulary, transitions and a strong conclusion', 'high'],
    'W.6.2.e': ['Writing', 'keep a formal style when I explain a topic', 'keeps a formal style from start to end and fixes places where it slips', 'high'],
    'W.6.3': ['Writing', 'write a story with a clear sequence, details and a conclusion', 'uses dialogue, pacing and sensory details on purpose', 'high'],
    'W.6.4': ['Writing', 'write clearly so my organization and style fit the task and audience', 'adjusts style and organization for different tasks', 'high'],
    'W.6.5': ['Writing', 'plan, revise and edit my writing', 'revises for meaning, not only for mistakes', 'high'],
    'W.6.9': ['Writing', 'use evidence from a text to support my writing', 'explains the evidence instead of only quoting it', 'high'],
    'W.6.10': ['Writing', 'write regularly, in short sessions and over time', 'keeps writing regularly with growing detail and reflection', 'high'],
    'W.6.6': ['Writing', 'use technology to produce and publish writing, and type at least three pages in one sitting', 'types and publishes longer pieces with accuracy and speed', 'high'],
    'W.6.8': ['Writing', 'gather information from several sources, check how credible they are, and give credit', 'quotes or paraphrases without plagiarizing and lists sources', 'high'],
    'SL.6.1': ['Speaking and Listening', 'join class discussions, build on others\' ideas and share mine clearly', 'prepares evidence and shows understanding of other perspectives', 'high'],
    'L.6.1': ['Language', 'use grammar correctly (pronouns, shifts, vague pronouns, standard English)', 'fixes tricky grammar errors in new sentences', 'high'],
    'L.6.2': ['Language', 'use capitalization, punctuation and spelling correctly', 'catches and corrects subtle errors, including punctuation that sets off extra information', 'high'],
    'L.6.2.b': ['Language', 'spell grade-level words correctly', 'spells irregular and multi-part words correctly in my own writing', 'high'],
    'L.6.3': ['Language', 'vary my sentences and keep a consistent style and tone', 'chooses a sentence pattern to fit meaning and style', 'high'],
    'L.6.3.b': ['Language', 'keep my style and tone consistent', 'finds and fixes shifts in tone in my own writing', 'high'],
    'L.6.4': ['Language', 'figure out the meaning of unknown words and phrases', 'uses two or more methods and checks the meaning', 'high'],
    'L.6.4.a': ['Language', 'use context clues to figure out a word', 'explains which clue gave the meaning', 'high'],
    'L.6.4.b': ['Language', 'use Greek and Latin prefixes, suffixes and roots to figure out a word', 'figures out and explains meanings of new words built from parts', 'high'],
    'L.6.5.a': ['Language', 'explain figures of speech (such as personification) in context', 'explains why an author chose a figure of speech and what it adds', 'high'],
    'RL.6.5': ['Reading Literature', 'explain how a sentence, chapter or stanza fits into the structure of a story or poem', 'explains how a part develops the theme, setting or plot', 'high'],
    'RL.6.6': ['Reading Literature', 'explain how the narrator\'s or speaker\'s point of view shapes a story', 'compares how different points of view change what the reader learns', 'high'],
    '6.RP.A.3': ['Math: Ratios and Proportions', 'solve real-world ratio and rate problems with tables, tape diagrams and equations', 'chooses a strategy, solves multi-step problems and explains why it works', 'high'],
    '6.EE.B.7': ['Math: Expressions and Equations', 'solve one-step equations from real-world problems', 'writes the equation, solves it and checks the answer in the story', 'high'],
    '6.G.A.1': ['Math: Geometry', 'find the area of triangles and other polygons to solve problems', 'splits shapes into pieces and explains the area', 'high'],
    'L.6.5': ['Language', 'understand figurative language and word relationships', 'explains why an author chose a word or comparison', 'high'],
    'L.6.6': ['Language', 'learn and use grade-level academic and subject words', 'uses new words correctly in my own speaking and writing', 'high'],
    '3.OA.C.7': ['Math (grade 3 standard, carried forward)', 'multiply and divide basic facts quickly and accurately', 'stays accurate while speeding up', 'below'],
    '7.NS.A.1': ['Math (grade 7 preview)', 'add and subtract positive and negative numbers', 'explains the rule with a number line or a context', 'above'],
    '7.NS.A.2': ['Math (grade 7 preview)', 'multiply and divide positive and negative numbers', 'explains the sign rules', 'above'],
    '4.NF.A.1': ['Math (grade 4 standard, carried forward)', 'explain why fractions are equal and write equal fractions', 'explains with a model and a number rule', 'below'],
    '4.NF.A.2': ['Math (grade 4 standard, carried forward)', 'compare fractions and justify the comparison', 'compares with unlike denominators and explains why', 'below'],
    '5.NF.A.1': ['Math (grade 5 standard, carried forward)', 'add and subtract fractions and mixed numbers with unlike denominators', 'solves multi-step problems and checks for reasonableness', 'below'],
    '5.NF.B.4': ['Math (grade 5 standard, carried forward)', 'multiply a fraction or whole number by a fraction', 'explains the product with an area model', 'below'],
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
    'D2.Geo.2.6-8': ['Social Studies (C3 Framework, geography)', 'use maps to explain where places are, how they relate, and how they relate to their environment', 'explains relationships between places using map evidence', 'medium'],
    'LH.1': ['Learner habits (local outcome, not Common Core)', 'use study strategies that work and keep my own study tools', 'chooses and explains a strategy for each kind of task', 'local'],
    'LH.2': ['Learner habits (local outcome, not Common Core)', 'set a goal, check in on it and reflect on my growth', 'adjusts a plan from evidence of my progress', 'local']
  };
  Object.keys(S).forEach(function (k) {
    var a = S[k]; S[k] = { code: k, domain: a[0], can: 'I can ' + a[1] + '.', skill: a[1], ext: a[2], conf: a[3], local: a[3] === 'local' };
  });

  /* kind 'items' = right-answer practice lab; 'steps' = writing/thinking lab (steps + written answers are the volume) */
  var LABS = {
    vocab: { name: 'Vocab Lab', kind: 'items', std: ['L.6.4', 'L.6.4.a', 'L.6.6'] },   // 2026-12-31 audit: no figurative-language practice, so no L.6.5
    fluency: { name: 'Fluency Lab', kind: 'steps', std: ['RF.5.4', 'RL.6.10', 'RI.6.10', 'W.6.10'] },   // W.6.10: the Day 2 journal
    math: { name: 'Math Facts Lab', kind: 'items', std: ['3.OA.C.7', '7.NS.A.1', '7.NS.A.2'] },
    morph: { name: 'Morphology Lab', kind: 'items', std: ['L.6.4.b'] },   // 2026-12-31 audit: word parts are recognized, not spelled or used in sentences
    proof: { name: 'Proofreading Lab (Passage Proof)', kind: 'items', std: ['L.6.1', 'L.6.2.b', 'W.6.5'] },   // 2026-12-31 audit: commas here are mostly intro/series; spelling is the main L.6.2 skill
    grammar: { name: 'Grammar Lab', kind: 'items', std: ['L.6.1', 'L.6.2', 'L.6.3'] },
    writing: { name: 'Writing Lab', kind: 'steps', std: ['W.6.1', 'W.6.2', 'W.6.3', 'W.6.5', 'W.6.9'] },   // 2026-12-31 audit: no audience/purpose step, so no W.6.4
    annotation: { name: 'Annotation Lab', kind: 'steps', std: ['RL.6.1', 'RL.6.2', 'RI.6.1', 'RI.6.2', 'RI.6.4'] },   // 2026-12-31 audit: story passages ask for the lesson (RL.6.2); notes are not sustained writing (no W.6.10)
    spell: { name: 'Spelling Lab', kind: 'items', std: ['L.6.2.b'] },   // 2026-12-21 audit: spelling rules, not word-part meaning (L.6.4.b is Morphology Lab)
    fractions: { name: 'Fractions Lab', kind: 'items', std: ['4.NF.A.1', '4.NF.A.2', '5.NF.A.1', '5.NF.B.4', '6.NS.A.1'] },   // 2026-12-31 audit: no GCF/LCM practice, so no 6.NS.B.4
    money: { name: 'Money Lab', kind: 'items', std: ['2.MD.C.8', '6.NS.B.3', '6.RP.A.3.b', '6.RP.A.3.c', '4.MD.A.2'] },
    time: { name: 'Time Lab', kind: 'items', std: ['3.MD.A.1', '4.MD.A.2'] },
    measurement: { name: 'Measurement Lab', kind: 'items', std: ['3.MD.A.2', '5.MD.A.1', '6.RP.A.3.d', '4.MD.A.2'] },
    'map-lab': { name: 'Map Lab', kind: 'items', std: ['D2.Geo.2.6-8'] },   // 2026-12-31 audit: map facts, no text-plus-map reading, so no RI.6.7
    'story-lab': { name: 'Story Lab', kind: 'steps', std: ['RL.6.1', 'RL.6.3', 'RL.6.4', 'L.6.4.a'] },   // 2026-12-31 audit: 16 word-in-context checks (L.6.4.a)
    'study-lab': { name: 'Study Lab', kind: 'steps', std: ['LH.1'] },   // 2026-12-31 audit: typed one-word recall, not writing, so no W.6.10
    'goals-lab': { name: 'Goals Lab', kind: 'steps', std: ['LH.2'] },   // 2026-12-31 audit: one-sentence weekly check-in, not writing, so no W.6.10
    expressions: { name: 'Expressions Lab', kind: 'steps', std: ['L.6.5', 'L.6.5.a'] },   // 2026-12-21/31 audits: idioms out of context (no RL.6.4) and not unknown-word strategies (no L.6.4)
    wordplay: { name: 'Wordplay Lab', kind: 'steps', std: ['L.6.5'] },   // 2026-12-21 audit: homophones and puns only; most wordplay (anagrams, palindromes) is no grade-6 standard
    litdev: { name: 'Literary Devices Lab', kind: 'steps', std: ['RL.6.4', 'L.6.5.a', 'RL.6.5'] },   // 2026-12-21 audit: devices + structure; RL.6.2/6.3/6.6 only lightly practiced
    'works-cited': { name: 'Works Cited Lab', kind: 'items', std: ['W.6.8'] },   // 2026-12-31 audit: citation format is not L.6.2 punctuation or spelling
    'word-problems': { name: 'Word Problems Lab', kind: 'items', std: ['6.RP.A.3', '6.RP.A.3.b', '6.RP.A.3.c', '6.RP.A.3.d', '6.NS.A.1', '6.NS.B.3', '6.EE.B.7', '6.G.A.1'] },
    sentence: { name: 'Sentence Lab', kind: 'items', std: ['L.6.3', 'L.6.2', 'W.6.5'] },   // W.6.5: Combine sentences game; 2026-12-31 audit: no pronoun items, so no L.6.1
    revision: { name: 'Revision Lab', kind: 'steps', std: ['W.6.5', 'W.6.2.e', 'W.6.1.d', 'L.6.3.b'] },   // revising for meaning, formal style, steady tone
    typing: { name: 'Typing Lab', kind: 'steps', std: ['W.6.6'] },   // keyboarding, stamina and publishing; collaborating online is not practiced here
    discussion: { name: 'Discussion Lab', kind: 'steps', std: ['SL.6.1'] }   // typed notes and replies: written evidence of discussion moves, not of live speaking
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
    var u = kind === 'steps' ? (num(st.steps) || 0) + (num(st.written) || 0) : (num(st.items) || 0);
    var t = kind === 'steps' ? [8, 5, 2, 1] : [40, 20, 8, 1], lv = 0;
    for (var i = 0; i < 4; i++) if (u >= t[i]) { lv = 4 - i; break; }
    return { u: u, level: lv };
  }
  function qualOf(st) {
    var a = accOf(st);
    if (a != null) { a = Math.round(a); return { kind: 'acc', v: a, level: a >= 90 ? 4 : a >= 75 ? 3 : a >= 60 ? 2 : 1 }; } // level from the same rounded percent that is shown
    var band = function (r) { return r >= 60 ? 4 : r >= 35 ? 3 : r >= 15 ? 2 : 1; }, rs = num(st.rs) || 0, rp = num(st.rp), s = num(st.steps) || 0, p = num(st.perfect), r;
    if (rp != null && rs >= 3) { r = Math.round(100 * rp / rs); return { kind: 'rated', v: r, level: band(r) }; }
    /* older records: perfect/steps divides by every step, rated or not, so it is a lower bound. It may show Exceeds, never pull a level down. */
    if (p != null && s >= 3 && band(r = Math.round(100 * p / s)) === 4) return { kind: 'atleast', v: r, level: 4 };
    return { kind: 'none', v: null, level: 3 };
  }
  function bandsText(kind) {
    var vol = kind === 'steps' ? '8+ steps and written answers = Exceeds, 5+ = Proficient, 2+ = Approaching, 1 = Needs Support'
      : '40+ right answers = Exceeds, 20+ = Proficient, 8+ = Approaching, 1+ = Needs Support';
    return 'Evidence bands: accuracy 90%+ = Exceeds, 75-89% = Proficient, 60-74% = Approaching, under 60% = Needs Support (when accuracy is not recorded: the share of rated steps, steps with 3 or more right answers, done without Show me: 60%+, 35-59%, 15-34%, under 15%; with fewer than 3 rated steps, Proficient at most, unless older records already show 60%+). Amount of practice: ' + vol + '. The level is the lower of the two.';
  }
  function rubricFor(code, labId) {
    var s = S[code]; if (!s) return [];
    var L = LABS[resolve(labId || '')], b = bandsText(L ? L.kind : 'items');
    return [
      { level: 4, name: 'Exceeds', text: 'Shows this skill on their own and accurately, including harder and new items, and ' + s.ext + '. Top evidence band in both quality and amount.' },
      { level: 3, name: 'Proficient', text: 'Shows this skill accurately, with only a few errors, in the lab\'s regular work. Evidence in the Proficient band.' },
      { level: 2, name: 'Approaching', text: 'Shows this skill on familiar items, with several errors; needs hints or reminders. Evidence in the Approaching band.' },
      { level: 1, name: 'Needs Support', text: 'Is beginning to show this skill; frequent errors; needs support to start. Evidence in the Needs Support band.' }
    ].map(function (r) { r.bands = b; return r; });
  }
  function qualText(q) { return !q || q.kind === 'none' ? 'not recorded (Proficient at most)' : (q.kind === 'acc' ? pct(q.v) + ' accuracy' : (q.kind === 'atleast' && q.v < 100 ? 'at least ' : '') + pct(q.v) + ' of rated steps without Show me') + ': ' + LNAME[q.level]; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function confNote(c) {
    return c === 'below' ? ' (earlier-grade standard)' : c === 'above' ? ' (grade 7 preview)' : c === 'local' ? ' (local outcome, not Common Core)' : c === 'medium' ? ' (partial fit)' : '';
  }
  function keyHtml() {
    return '<table class="sr-key"><thead><tr><th>Level</th><th>What it means</th></tr></thead><tbody>' +
      '<tr><td><b>4 Exceeds</b></td><td>Shows the skill on their own, accurately, on harder and new items too, and explains or extends it.</td></tr>' +
      '<tr><td><b>3 Proficient</b></td><td>Shows the skill accurately with only a few errors in regular work. This is the goal.</td></tr>' +
      '<tr><td><b>2 Approaching</b></td><td>Shows the skill on familiar items with several errors; needs hints or reminders.</td></tr>' +
      '<tr><td><b>1 Needs Support</b></td><td>Is beginning to show the skill; frequent errors; needs support.</td></tr></tbody></table>' +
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
    if (num(st.perfect) != null) r.push(['Steps with 3+ right answers and no Show me', String(st.perfect)]);
    if (num(st.rs)) r.push(['Rated steps (3+ right answers, counted from Dec 22, 2026)', String(st.rs)], ['Rated steps without Show me', String(num(st.rp) || 0)]);
    if (num(st.written)) r.push(['Written answers or journals', String(st.written)]);
    if (num(st.days) != null) r.push(['School days with work', String(st.days)]);
    if (a != null) r.push(['Accuracy', pct(a)]);
    if (num(st.wcpm) != null) r.push(['Words correct per minute (latest)', String(Math.round(st.wcpm))]);
    if (num(st.grow) != null && st.grow) r.push(['Growth in WCPM since the first reading', (st.grow > 0 ? '+' : '') + Math.round(st.grow)]);
    return r;
  }
  function justify(labId, st, q, v, level) {
    var L = LABS[labId], parts = [], u = v.u, d = num(st.days);
    var unit = L.kind === 'steps' ? (num(st.written) != null ? 'steps and written answers' : 'steps') : 'right answers';   // labLevels gets no written answers
    if (!u && !(num(st.steps))) return 'No work from this lab is recorded yet, so there is no evidence to score.';
    if (q.kind === 'acc') parts.push('Scored ' + pct(q.v) + (num(st.tried) ? ' on ' + plural(num(st.tried), 'item') : '') + (d ? ' across ' + plural(d, 'school day') : ''));
    else parts.push('Recorded ' + plural(u, unit.replace(/s$/, '').replace(/ and written answer$/, ' or written answer')) + (d ? ' across ' + plural(d, 'school day') : ''));
    if (q.kind === 'acc') parts.push('with ' + plural(u, unit.replace(/s$/, '').replace(/ and written answer$/, ' or written answer')) + ' recorded');
    if (q.kind === 'rated') parts.push('and did ' + pct(q.v) + ' of ' + plural(num(st.rs), 'rated step') + ' without Show me (' + (num(st.rp) || 0) + ' of ' + num(st.rs) + '; a rated step has 3 or more right answers)');
    if (q.kind === 'atleast') parts.push('and did ' + (q.v < 100 ? 'at least ' : '') + pct(q.v) + ' of rated steps without Show me (' + num(st.perfect) + ' of ' + plural(num(st.steps), 'step') + ')');
    var s = parts.join(' ') + '. ';
    s += 'Quality band: ' + LNAME[q.level] + (q.kind === 'none' ? ' (no accuracy and fewer than 3 rated steps, so Exceeds is not scored from activity alone)' : '') + '. Amount of practice: ' + LNAME[v.level] + '. ';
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
  /* Teacher Tools backend: action=report (reply r) gives r.labs[id] = {xp, items, steps, perfect, quick, all, last, rs, rp}, r.events = newest 100 [{t, k, lab, n, d}].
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
      out[resolve(id)] = { items: x.items || 0, steps: x.steps || 0, perfect: x.perfect || 0, rs: x.rs || 0, rp: x.rp || 0, days: Object.keys(days[id] || {}).length || undefined, written: written[id] || 0, xp: x.xp || 0 };
    });
    if (ex.fluency) {
      var f = out.fluency = out.fluency || { items: 0, steps: 0, perfect: 0 };
      if (ex.fluency.last) f.wcpm = ex.fluency.last; if (ex.fluency.grow) f.grow = ex.fluency.grow;
      if (ex.fluency.acc) f.acc = ex.fluency.acc <= 1 ? ex.fluency.acc * 100 : ex.fluency.acc; // latest reading's accuracy
      f.written = Math.max(f.written || 0, ex.fluency.jn || 0);
    }
    return out;
  }

  /* ---------- PSST order (GDOE Language Arts grade 6 PSSTs, 2025) and standard-by-standard grades ---------- */
  var PSST = ['L.6.1', 'L.6.2', 'W.6.3', 'W.6.5', 'L.6.4', 'L.6.3', 'W.6.2', 'W.6.6', 'W.6.8', 'W.6.1', 'SL.6.1'];   // PSST 1..11, the order Mr. Miller teaches them
  var SHORT = { 'L.6.1': 'Grammar and usage', 'L.6.2': 'Punctuation and spelling', 'W.6.3': 'Narrative writing', 'W.6.5': 'Plan, revise, edit', 'L.6.4': 'Word meaning',
    'L.6.3': 'Sentence variety and style', 'W.6.2': 'Informative writing', 'W.6.6': 'Technology and keyboarding', 'W.6.8': 'Research and sources', 'W.6.1': 'Argument writing', 'SL.6.1': 'Class discussion' };
  var PAGE = { vocab: 'vocab-lab.html', fluency: 'fluency-lab.html', math: 'math-facts.html', morph: 'morph-lab.html', proof: 'passage-proof.html', grammar: 'grammar-lab.html', writing: 'writing-lab.html',
    annotation: 'annotation-lab.html', spell: 'spelling-lab.html', fractions: 'fractions-lab.html', money: 'money-lab.html', time: 'time-lab.html', measurement: 'measurement-lab.html',
    'map-lab': 'map-lab.html', 'story-lab': 'story-lab.html', 'study-lab': 'study-lab.html', 'goals-lab': 'goals-lab.html', expressions: 'expressions-lab.html', wordplay: 'wordplay-lab.html', litdev: 'literary-devices-lab.html', 'works-cited': 'works-cited-lab.html', 'word-problems': 'word-problems-lab.html', sentence: 'sentence-lab.html', quiz: 'quiz-lab.html', test: 'test-lab.html', discussion: 'discussion-lab.html', typing: 'typing-lab.html', revision: 'revision-lab.html' };
  function pageOf(id) { return PAGE[resolve(id)] || PAGE[id] || ''; }
  function parentOf(code) {   // L.6.4.b -> L.6.4 when that is a PSST; otherwise the code itself
    var i = code.lastIndexOf('.'), par = i > 0 ? code.slice(0, i) : code;
    return /\.[a-z]$/.test(code) && PSST.indexOf(par) >= 0 ? par : code;
  }
  /* the teacher's own standards = ELA (RL RI RF W L SL) of grades 6, 7 and 8; anything else (math, habits, geography, lower grades) is Extra Credit */
  function isOwn(code) { return /^(RL|RI|RF|W|L|SL)\.[678]\./.test(code); }
  function extraRank(code) { var m = /^([A-Za-z]+)\./.exec(code), d = m ? m[1] : ''; return /^(RL|RI|RF)$/.test(d) ? 1 : /^(L|W|SL)$/.test(d) ? 0 : d === 'LH' ? 2 : 3; }   // reading and other ELA first, habits, then math and the rest
  function levelOf(score) { score = Math.round(score * 10) / 10; return score >= 3.5 ? 4 : score >= 2.5 ? 3 : score >= 1.5 ? 2 : 1; }
  /* ---------- Semester 2 rules (Mr. Miller's decisions, 2026-12-28) ----------
     Work and grades from before SEM2_START keep the old rules and results. From SEM2_START on (Guam time):
     a quiz or test gives 3.5 at most (all right = 3.5, 75-99% = 3, 60-74% = 2, under 60% = 1); a lab by itself gives 2 at most (EXC2 parts: 3); a lab done as well as it can be never pulls a grade down;
     a piece Mr. Miller scores 1 to 4 on the Lab Work page counts twice, like a quiz (typed discussion replies count for SL.6.1 the same way); a grade of 4 needs at least one of those pieces scored 4;
     a game step with a score of 0 is level 1 evidence; LABS2_DROP links are removed; Math Facts gives no standard until the topic is saved; grade 2 to 5 standards show as prerequisites. */
  var SEM2_START = '2027-01-04';   // the ONE place to change the date on the pages. backend/Code.gs has the same name and value (the server freezes semester 1 lab totals then); tests/sem2-grading.test.js fails when the two differ.
  var SEM2_MS = Date.parse(SEM2_START + 'T00:00:00+10:00');   // midnight in Guam (UTC+10, no daylight saving)
  var LATE_S1 = true;   // Mr. Miller, 2026-12-31: a student with NO grade in a semester 1 standard (PSST 1-4) can still earn it in semester 2. A grade already given stays as it is. false = all four closed from SEM2_START
  function msOf(t) { if (t == null || t === '') return null; var m = typeof t === 'number' ? t : t instanceof Date ? t.getTime() : Date.parse(t); return isFinite(m) ? m : null; }
  function termOf(t) { var m = msOf(t); return m != null && m >= SEM2_MS ? 2 : 1; }   // no time (older rows) = semester 1
  function sem2On(now) { return termOf(now == null ? Date.now() : now) === 2; }
  var LAB_TOP2 = 2, MAX_Q2 = 3.5;
  var EXC2 = { spell: { code: 'L.6.2.b', step: 'Sentence dictation (typing words from sound)' }, vocab: { code: 'L.6.6', step: 'Compose (writing sentences with new words)' } };   // the server counts these steps as x3 (Code.gs X3_STEPS_)
  var LABS2_DROP = { vocab: ['L.6.5'], morph: ['L.6.2.b'], expressions: ['L.6.4'], fluency: ['RL.6.10'], 'study-lab': ['W.6.10'], 'goals-lab': ['W.6.10'], 'map-lab': ['RI.6.7'],
    writing: ['W.6.9'],   // the totals do not say which kind was written, so these come from pieces Mr. Miller scores (he picks the kind). W.6.9 needs a source text: only short response and literary analysis have one
    // 2027-01-01 (package W): each Write step now says its kind (writing-lab.html KIND_STD), so W.6.1, W.6.2 and W.6.3 are no longer dropped; W.6.9 still comes from pieces he scores
    /* 2027-01-01 audit (does the lab check the skill?): Story has a few word and character checks that most paths never meet, Annotation's word step only circles words, and 3 of Wordplay's 32 topics are figures of speech.
       Dropped here and not in LABS, so a semester 1 grade already given stays as it was. */
    'story-lab': ['L.6.4.a', 'RL.6.3', 'RL.6.4'], annotation: ['RI.6.4'], wordplay: ['L.6.5'] };
  var NO_STD2 = { math: 1, 'goals-lab': 1 };   // Math Facts: no standard until the topic is saved with the work. Goals Lab (My goals): personal goals, never graded
  var LABS2_ADD = { writing: ['W.6.10', 'L.6.1', 'L.6.2', 'L.6.3'] };   // Writing Lab: a paragraph written every day. L.6.1-3: the Edit step sends the ones the finished piece passes (writing-lab.html editCheck)
  var LABS2_NOSX = { writing: ['W.6.5', 'W.6.10'] };   // a lab page that sends no sx (an old cached Writing Lab page) gets only these in semester 2: not the kind, not the L codes, which need the steps to say them
  function std2(id) { return LABS2_NOSX[id] ? LABS2_NOSX[id].slice() : can2(id); }
  /* every standard a lab can give in semester 2 when its steps say what they practiced (shown in lab Settings; std2 is only the fallback for a page that does not say) */
  function can2(id) { var d = LABS2_DROP[id] || []; return LABS[id].std.filter(function (c) { return d.indexOf(c) < 0; }).concat(LABS2_ADD[id] || []); }
  function quizLevel2(c, n, pct) { var r = +n > 0 ? 100 * (+c || 0) / +n : +pct; return r >= 100 ? MAX_Q2 : r >= 75 ? 3 : r >= 60 ? 2 : 1; }   // from right/out of, so 99.6% is never rounded up to "all right"
  function lvName(l) { return LNAME[Math.floor(l)] || ''; }   // 3.5 is a Proficient piece
  function isPrereq(code) { return !!S[code] && S[code].conf === 'below'; }   // grade 2 to 5 standards
  /* the level of an average: never above the best grade in it, so 3.5s that are each a 3 never average to a 4 (with the old rules this changes nothing) */
  function avgLevel(gs) { var a = avgOf(gs), got = graded(gs); return a ? Math.min(levelOf(a), Math.max.apply(null, got.map(function (x) { return x.level; }))) : 0; }
  function stdTitle(code) { var s = S[code]; return SHORT[code] || (s ? s.skill.charAt(0).toUpperCase() + s.skill.slice(1) : code); }

  /* One student's level in each lab, from the fixed bands above (same rule as scoreLab: the lower of quality and amount; classmates do not change it).
     rows = backend action=classlabs rows [{em, name, period, labs:{id:{i, s, p, rs, rp, x3}}, s1:{same shape}}] (i = right answers, s = steps, p = steps with 3+ right answers and no Show me, rs = rated steps, rp = rated steps with no Show me,
     x3 = steps that prove level 3 by themselves (EXC2); sx = {code: steps} the standards each step practiced ('-' = none of the lab's), only for labs that send them; s1 = the same totals frozen at SEM2_START, missing when the student had no lab activity since then). Returns null when the student is not in rows.
     opts.term: none = whole-year totals (the old behaviour, the Hub copy); 1 = semester 1 (s1, or labs when there is no s1); 2 = semester 2 (labs minus s1, the semester 2 rules below).
     lo/hi = the class period's range, shown for context only. (Named curveLabs before 2026-12-20, when it curved against the class; the old name stays as an alias.) */
  function termLabs(x, term) {
    if (!term) return x.labs || {};
    if (term === 1) return x.s1 || x.labs || {};
    if (!x.s1) return {};   // no snapshot = no lab activity since SEM2_START (the server freezes the totals at the first activity after it)
    var o = {};
    Object.keys(x.labs || {}).forEach(function (l) {
      var a = x.labs[l] || {}, b = x.s1[l] || {}, d = {}, any = 0;
      ['i', 's', 'p', 'rs', 'rp', 'x3'].forEach(function (k) { if (a[k] != null) { d[k] = Math.max(0, (a[k] || 0) - (b[k] || 0)); any += d[k]; } });
      if (a.sx) Object.keys(a.sx).forEach(function (c) { var n = Math.max(0, (a.sx[c] || 0) - ((b.sx || {})[c] || 0)); if (n) (d.sx = d.sx || {})[c] = n; });   // standards practiced by this semester's steps
      if (any) o[l] = d;
    });
    return o;
  }
  /* semester 2: the lab's own codes (LABS std or LABS2_ADD) that this semester's steps said they practiced (sx > 0); null = the lab sent none, so std2 as before.
     The exact code is known, so LABS2_DROP is not needed here; a code from outside the lab's list gives nothing. */
  function stdDone(x, id) {
    var sx = {}, any = false, own = LABS[id].std.concat(LABS2_ADD[id] || []);
    Object.keys(x.labs || {}).forEach(function (l) { var o = resolve(l) === id && x.labs[l].sx; if (o) Object.keys(o).forEach(function (c) { if (o[c] > 0) { sx[c] = 1; any = true; } }); });
    return any ? own.filter(function (c, i) { return sx[c] && own.indexOf(c) === i; }) : null;
  }
  function labLevels(rows, em, name, opts) {
    var term = (opts && +opts.term) || 0, lc = function (x) { return String(x.em || '').toLowerCase(); }, key = String(em || '').toLowerCase();
    var me0 = (rows || []).filter(function (x) { return lc(x) === key; })[0]; if (!me0) return null;
    var view = function (x) { return { em: x.em, name: x.name, period: x.period, quizOnly: x.quizOnly, labs: termLabs(x, term) }; };
    var me = view(me0), peers = me0.period ? rows.filter(function (x) { return x.period === me0.period; }).map(view) : [me], labs = [];
    var sum = function (x, id, k) { var t = 0; Object.keys(x.labs || {}).forEach(function (l) { if (resolve(l) === id) t += (x.labs[l] || {})[k] || 0; }); return t; };
    Object.keys(LABS).forEach(function (id) {
      if (term === 2 && NO_STD2[id]) return;
      var L = LABS[id], k = L.kind === 'steps' ? 's' : 'i', mine = sum(me, id, k);
      var zero = term === 2 && L.kind === 'items' && !(mine > 0) && sum(me, id, 's') > 0;   // semester 2: game steps finished with a score of 0 are level 1 evidence
      if (!(mine > 0) && !zero) return;
      var st = { items: sum(me, id, 'i'), steps: sum(me, id, 's') }, p = me.labs && Object.keys(me.labs).some(function (l) { return resolve(l) === id && me.labs[l].p != null; });
      if (p) st.perfect = sum(me, id, 'p');
      if (me.labs && Object.keys(me.labs).some(function (l) { return resolve(l) === id && me.labs[l].rs != null; })) { st.rs = sum(me, id, 'rs'); st.rp = sum(me, id, 'rp'); }
      var r = scoreLab(id, st), all = peers.map(function (x) { return sum(x, id, k); }).filter(function (n) { return n > 0; }), lv = r.level, why = r.justification, ex = null, std = term === 2 ? stdDone(me, id) : L.std;
      if (term === 2) {
        if (zero) { lv = 1; why = 'Finished ' + plural(st.steps, 'step') + ' with a score of 0. A finished step still counts, as level 1.'; }
        else {
          if (EXC2[id] && sum(me, id, 'x3') > 0) { ex = {}; ex[EXC2[id].code] = Math.min(lv, 3); why += ' ' + EXC2[id].step + ' proves level 3 for ' + EXC2[id].code + ' by itself, so that standard can reach 3 from this lab.'; }
          if (lv > LAB_TOP2) why += ' Semester 2 rule: a lab by itself gives level ' + LAB_TOP2 + ' at most. A higher level needs a quiz, a test, or work Mr. Miller scores.';
          lv = Math.min(lv, LAB_TOP2);
        }
        if (std !== null) why += std.length ? ' Standards practiced in the steps: ' + std.join(', ') + '.' : ' The steps did not practice a standard this lab is graded on, so it is no evidence yet.';
        else std = std2(id);
      }
      labs.push({ id: id, name: L.name, unit: L.kind === 'steps' ? 'steps finished' : 'right answers', mine: zero ? st.steps : mine, steps: st.steps, perfect: st.perfect, lo: all.length ? Math.min.apply(null, all) : 0, hi: all.length ? Math.max.apply(null, all) : 0, n: all.length,
        q: r.q, v: r.v, lv: lv, why: why, term: term, top: term === 2 ? LAB_TOP2 : 0, ex: ex, std: std });
      if (zero) labs[labs.length - 1].unit = 'steps finished with a score of 0';
    });
    return { em: key, name: name || me0.name || me0.em, period: me0.period || '', quizOnly: !!me0.quizOnly, term: term, labs: labs, avg: labs.length ? Math.round(10 * labs.reduce(function (t, l) { return t + l.lv; }, 0) / labs.length) / 10 : 0 };
  }
  /* Grade for every standard, 1-4, from lab levels (weight 1 each) and quiz/test results (weight 2 each: they measure accuracy).
     curved = labLevels() result; quiz = action=stdresults rows [{who, title, lab:'quiz'|'test', std, pct, level, c, n, t, qn}] for this student.
     Returns [{code, psst (1-11 or 0), section:'psst'|'ela' (other grade 6-8 ELA standards)|'extra' (Extra Credit: not a grade 6-8 ELA standard), title, can, score, level, name, ev:[{kind:'lab'|'quiz'|'test', id, name, level, detail, sub, page}], skip:[{kind, name, qn}]}]:
     the 11 PSSTs first in PSST order (level 0 = no evidence yet), then every other standard that has evidence, under 'ela' or 'extra'.
     skip = quizzes and tests on this standard that do not count (under MIN_Q questions in all); they are kept out of ev, so they change no count, average or status. */
  var MIN_EV = 3;
  var MIN_Q = 10; /* teacher rule: a quiz or test counts only when the whole quiz has MIN_Q+ questions (qn = questions in the quiz, from stdresults; rows without qn count as before) */
  /* opts.term (from labLevels opts.term): 1 = only quizzes and tests handed in before SEM2_START, old rules; 2 = only those from SEM2_START on, plus opts.lw, with the semester 2 rules. None = every row, old rules (the Hub copy).
     opts.lw = scored Lab Work pieces for this student [{t, lab, step, score 1-4, std}] (backend action lwscores); they count only in term 2, weight 2 each. */
  /* W.6.6 in semester 2 (Mr. Miller, 2026-12-28): typed, published work counts, each piece as its own evidence. rows = lwscores rows with w66 (backend w66Rows_):
     piece = a whole Writing or Revision piece of W66_MIN+ words, talk = a week with a Discussion note and a reply to a classmate, sitting = one Typing Lab sitting (the best one counts).
     Practice stops at 2. A 3 needs three pages (W66_PAGES words) in one sitting, or a piece he scored. A 4 needs a piece he scored 4 (the semester 2 rule for every standard).
     A scored piece counts twice like any scored piece, at his score; practice pieces never pull a higher grade down (top 2, like a lab at its top level). Pasted text never reaches these rows. */
  var W66_MIN = 100, W66_PAGES = 750;
  function pagesOf(w) { var h = Math.round(w / 125) / 2; return h < 1 ? 'under a page' : h === 1 ? 'about 1 page' : 'about ' + h + ' pages'; }
  function w66Ev(rows) {
    var out = [], best = null, LN = function (l) { return (LABS[resolve(l)] || {}).name || l; };
    rows.forEach(function (r) {
      if (!r.w66 || termOf(r.t) !== 2) return; var w = +r.words || 0;
      if (r.w66 === 'sitting') { if (!best || w > best.w) best = { w: w, t: r.t }; return; }
      if (r.w66 === 'piece' && w < W66_MIN) return;   // short typed answers are not W.6.6 evidence
      var sc = +r.score, what = r.w66 === 'talk' ? 'Discussion note and a reply to a classmate' : LN(r.lab) + ' piece, typed and published';
      if (sc >= 1 && sc <= 4 && !(sc % 1)) out.push({ kind: 'scored', key: 'lw|' + r.t + '|' + r.lab + '|' + r.step, id: r.lab, name: LN(r.lab) + ' piece', level: sc, w: 2, detail: 'Scored ' + sc + ' by Mr. Miller: ' + r.step + ' (' + w + ' typed words)', page: 'lab-work.html' });
      else out.push({ kind: 'typed', key: 'w66|' + r.t + '|' + r.lab + '|' + r.step, id: r.lab, name: what, level: 2, top: 2, w: 1, detail: w + ' typed words: ' + r.step + '. Practice counts as 2; a piece Mr. Miller scores counts at his score.', page: 'lab-work.html' });
    });
    if (best) { var three = best.w >= W66_PAGES; out.push({ kind: 'typed', key: 'w66|sitting', id: 'typing', name: 'Typing Lab: best sitting', level: three ? 3 : 2, top: three ? 0 : 2, w: 1, words: best.w,
      detail: best.w + ' words in one sitting, ' + pagesOf(best.w) + (three ? '. Three pages in one sitting: level 3.' : '. Three pages (about ' + W66_PAGES + ' words) in one sitting makes this a 3.'), page: 'typing-lab.html' }); }
    return out;
  }
  function gradeStandards(curved, quiz, opts) {
    var by = {}, skip = {}, term = (opts && +opts.term) || 0, t2 = term === 2;
    var qlv = function (c, n, pct) { return t2 ? quizLevel2(c, n, pct) : pct >= 90 ? 4 : pct >= 75 ? 3 : pct >= 60 ? 2 : 1; };
    /* one lab, quiz or test = one piece of evidence per standard: when the same work hits several parts of a standard (L.6.4 and L.6.4.a), merge them into one piece instead of counting it twice */
    var add = function (code, e) {
      var k = parentOf(code), list = by[k] = by[k] || [], sub = code !== k ? code : '', same = list.filter(function (x) { return x.kind === e.kind && x.key === e.key; })[0];
      if (!same) { e.sub = sub; list.push(e); return; }
      if (sub && same.sub.split(', ').indexOf(sub) < 0) same.sub = same.sub ? same.sub + ', ' + sub : sub;
      if (e.n) { same.c += e.c; same.n += e.n; same.pct = Math.round(100 * same.c / same.n); same.level = qlv(same.c, same.n, same.pct); same.detail = same.c + ' of ' + same.n + ' right (' + same.pct + '%)'; }
    };
    ((curved && curved.labs) || []).forEach(function (l) { (l.std || LABS[l.id].std).forEach(function (c) { var x = l.ex && l.ex[c] != null; add(c, { kind: 'lab', key: l.id, id: l.id, name: l.name, level: x ? l.ex[c] : l.lv, top: t2 ? (x ? 3 : l.top || LAB_TOP2) : 0, w: 1, detail: l.mine + ' ' + l.unit, why: l.why, page: PAGE[l.id] || '' }); }); });
    (quiz || []).forEach(function (r) { if (!r.std || !(r.level >= 1)) return; if (term && termOf(r.t) !== term) return; var t = r.lab === 'test' ? 'test' : 'quiz';
      if (+r.qn > 0 && +r.qn < MIN_Q) { var sl = skip[parentOf(r.std)] = skip[parentOf(r.std)] || [], k = r.quiz || r.title || ''; if (!sl.some(function (x) { return x.key === k && x.kind === t; })) sl.push({ kind: t, key: k, name: r.title || (t === 'test' ? 'Test' : 'Quiz'), qn: +r.qn }); return; }
      add(r.std, { kind: t, key: r.quiz || r.title || '', id: r.quiz || '', name: r.title || (t === 'test' ? 'Test' : 'Quiz'), level: t2 ? qlv(r.c, r.n, r.pct) : r.level, w: 2, c: +r.c || 0, n: +r.n || 0, pct: r.pct, detail: r.c + ' of ' + r.n + ' right (' + r.pct + '%)', page: PAGE[t] }); });
    if (t2) (opts.lw || []).forEach(function (r) { var sc = +r.score; if (r.w66 || NO_STD2[resolve(r.lab)] || !(sc >= 1 && sc <= 4) || sc % 1 || !S[r.std] || termOf(r.t) !== 2) return;
      add(r.std, { kind: 'scored', key: 'lw|' + r.t + '|' + r.lab + '|' + r.step, id: r.lab, name: ((LABS[resolve(r.lab)] || {}).name || r.lab) + ' piece', level: sc, w: 2, detail: 'Scored ' + sc + ' by Mr. Miller: ' + r.step, page: 'lab-work.html' }); });
    if (t2) w66Ev(opts.lw || []).forEach(function (e) { add('W.6.6', e); });
    Object.keys((opts && opts.prior) || {}).forEach(function (code) {   // a missing semester 1 grade: its semester 1 pieces join the new ones at the level they had; the same lab or quiz in both semesters is still one piece, at its better level
      var list = by[code] = by[code] || [];
      opts.prior[code].forEach(function (e) {
        var i = list.findIndex(function (x) { return x.kind === e.kind && x.key === e.key; });
        if (i < 0) list.push(Object.assign({}, e)); else if (e.level > list[i].level) list[i] = Object.assign({}, e);
      });
    });
    var mk = function (code, i, sec) {
      var ev = by[code] || [], s = S[code] || { can: '' }, on = ev.slice();
      var wavg = function (a) { var w = a.reduce(function (t, e) { return t + e.w; }, 0); return w ? a.reduce(function (t, e) { return t + e.w * e.level; }, 0) / w : 0; };
      if (t2) for (;;) { /* a lab done as well as it can be (at its top level) never pulls the grade down: leave it out of the average while it is below the rest */
        var av = wavg(on), drop = on.filter(function (e) { return e.top && e.level >= e.top && e.level < av; });
        if (!drop.length || drop.length === on.length) break;
        drop.forEach(function (e) { e.off = 1; }); on = on.filter(function (e) { return !e.off; });
      }
      var tw = on.reduce(function (t, e) { return t + e.w; }, 0), sc = wavg(on), scored = ev.some(function (e) { return e.kind === 'scored' && e.level === 4; }), r1 = Math.round(sc * 10) / 10;
      var lv = ev.length >= MIN_EV ? levelOf(sc) : 0; /* teacher rule: no grade until a standard has MIN_EV pieces of evidence (labs, quizzes, tests; each counts as one piece) */
      if (t2 && lv === 4 && !scored) lv = 3;   /* semester 2: a 4 needs at least one piece Mr. Miller scored 4; without it 3.5 or more is still a 3 (12 perfect quizzes + a scored 3 = 3.45 is a 3) */
      var name = lv || !ev.length ? LNAME[lv] : 'NE (not enough evidence: ' + ev.length + ' of ' + MIN_EV + ')';
      if (t2 && lv && isPrereq(code)) name = lv >= 3 ? 'Prerequisite met' : 'Prerequisite not met yet';
      return { code: code, psst: i, section: sec, title: stdTitle(code), can: s.can, score: r1, raw: sc, wsum: on.reduce(function (t, e) { return t + e.w * e.level; }, 0), wt: tw, level: lv, name: name, ev: ev, skip: skip[code] || [],
        term: term, late: !!(opts && opts.prior && opts.prior[code]), cap4: t2 && !scored && r1 >= 3.5, prereq: t2 && isPrereq(code) };
    };
    var out = PSST.map(function (c, i) { return mk(c, i + 1, 'psst'); });
    Object.keys(by).filter(function (c) { return PSST.indexOf(c) < 0; }).sort(function (a, b) { return extraRank(a) - extraRank(b) || a.localeCompare(b, 'en', { numeric: true }); }).forEach(function (c) { out.push(mk(c, 0, isOwn(c) ? 'ela' : 'extra')); });
    return out;
  }
  /* Everything a grade page needs for one student, both semesters. rows = classlabs rows, quiz = this student's stdresults rows, lw = this student's scored Lab Work pieces, now = ms (tests; default the clock).
     Before SEM2_START: exactly the old grades (g = g1). From SEM2_START: a PSST 1-4 (semester 1) grade stays as it was at the start (g1: frozen totals, older quizzes, old rules);
     with LATE_S1, one with no grade then is graded from the work of both semesters with the semester 2 rules (late: true);
     everything else is graded from semester 2 work only with the new rules (g2). Returns null when the student is not in rows. */
  function yearGrades(rows, em, name, quiz, lw, now) {
    if (!sem2On(now)) { var d0 = labLevels(rows, em, name); if (!d0) return null; var g0 = gradeStandards(d0, quiz); return { on: false, d: d0, d1: d0, g1: g0, g: g0 }; }   // before the start: the old code path, untouched
    var d1 = labLevels(rows, em, name, { term: 1 }); if (!d1) return null;
    var g1 = gradeStandards(d1, quiz, { term: 1 });
    var d2 = labLevels(rows, em, name, { term: 2 }), g2 = gradeStandards(d2, quiz, { term: 2, lw: lw });
    var s1 = function (x) { return x.section === 'psst' && x.psst <= 4; };
    var prior = {}, late = {}; if (LATE_S1) g1.forEach(function (x) { if (s1(x) && !x.level) prior[x.code] = x.ev; });
    if (Object.keys(prior).length) gradeStandards(d2, quiz, { term: 2, lw: lw, prior: prior }).forEach(function (x) { if (x.late) late[x.code] = x; });
    return { on: true, d: d2, d1: d1, d2: d2, g1: g1, g2: g2, g: g1.filter(s1).map(function (x) { return late[x.code] || x; }).concat(g2.filter(function (x) { return !s1(x); })) };
  }
  /* Students with quiz or test results but no lab work: classlabs leaves them out, or sends a row with empty labs.
     rows = classlabs rows, quiz = stdresults rows (any students). Returns a copy of rows plus {em, name, period, labs:{}, quizOnly:true} for each student in quiz and not in rows
     (emails compared in lower case); a row with empty labs and quiz results gets quizOnly:true. Students with neither stay as they are. Used by the Hub, Grades, Reports and the Tracker. */
  var QUIZ_ONLY = 'No lab work yet: grades come from quizzes and tests only';
  function withQuizOnly(rows, quiz) {
    var lc = function (x) { return String(x || '').toLowerCase(); }, has = {}, seen = {}, out = [];
    (quiz || []).forEach(function (q) { var k = lc(q.who); if (k && !has[k]) has[k] = q; });
    (rows || []).forEach(function (r) {
      var k = lc(r.em); seen[k] = 1;
      if (!has[k] || Object.keys(r.labs || {}).length) { out.push(r); return; }
      var c = {}; Object.keys(r).forEach(function (f) { c[f] = r[f]; }); c.quizOnly = true; out.push(c);
    });
    Object.keys(has).forEach(function (k) { if (!seen[k]) out.push({ em: k, name: has[k].name || '', period: has[k].period || '', labs: {}, quizOnly: true }); });
    return out;
  }
  /* backend action=stdtries rows [{em, tries:{std:[{m,t,c,n,pct,level,g,k:'quiz'|'test'}]}}] -> stdresults-shaped rows (best try per standard per quiz/test kind), so gradeStandards counts them as evidence */
  function triesToRows(rows) {
    var out = [];
    (rows || []).forEach(function (r) { Object.keys(r.tries || {}).forEach(function (std) {
      var best = {}; (r.tries[std] || []).forEach(function (t) { var k = t.k === 'test' ? 'test' : 'quiz'; if (!best[k] || t.level > best[k].level || (t.level === best[k].level && t.pct > best[k].pct)) best[k] = t; });
      Object.keys(best).forEach(function (k) { var t = best[k]; out.push({ who: String(r.em).toLowerCase(), quiz: 'try-' + k, title: (k === 'test' ? 'Test Lab' : 'Quiz Lab') + ' standards try', lab: k, std: std, c: t.c, n: t.n, pct: t.pct, level: t.level, t: t.t }); });
    }); });
    return out;
  }
  var LVCOL = { 0: '#E5E7EB', 1: '#F8B4B4', 2: '#FCD9A0', 3: '#B7E4C7', 4: '#9CC5F5' };
  function reportCss() {
    return 'body{font-family:Arial,Helvetica,sans-serif;color:#1B2250;font-size:12px}h1{font-size:24px;margin:0 0 2px}h2{font-size:16px;margin:14px 0 4px;border-bottom:2px solid #1B2250;padding-bottom:2px}h3{font-size:13px;margin:10px 0 3px}' +
      'table{width:100%;border-collapse:collapse;margin:4px 0 8px}th,td{border:1px solid #C9CFE6;padding:4px 6px;text-align:left;vertical-align:top;font-size:11px}th{background:#EEF1FA}.lv{text-align:center;font-weight:bold;white-space:nowrap}.sm{font-size:10px;color:#555}' +
      '.rub td.on{background:#FFF3C4;font-weight:bold}.foot{margin-top:12px;font-size:10px;color:#555}.lab{page-break-inside:avoid;margin-top:8px}.hd{background:#1B2250;color:#fff;padding:10px 14px}.hd small{letter-spacing:.1em;text-transform:uppercase}.hd h1{color:#fff}' +
      /* keep the dark header and level colours when Chrome prints without background graphics; never split a table row across pages */
      '.hd,.lv{-webkit-print-color-adjust:exact;print-color-adjust:exact}tr{break-inside:avoid;page-break-inside:avoid}.prog td:first-child{width:26%;font-weight:bold}' +
      /* Character report (charReportHtml): summary table, note line, records in two columns on paper and wide screens */
      '.kv td:first-child{width:28%;font-weight:bold}.kv td.lv{width:12%}.nt{margin:8px 0 0;font-size:12px;font-weight:bold}.recs{display:grid;grid-template-columns:1fr;gap:0 12px}.recs>div{min-width:0}@media print,(min-width:640px){.recs{grid-template-columns:1fr 1fr}}';
  }
  /* When the page also loads standards-breakdown-data.js (window.MMBreakdown), the report adds a "Next step" column taken from the teacher's Standards Breakdown (the real 4-3-2-1 descriptor for the level above the student's). The Hub does not load it, so the Hub copy is unchanged. */
  var BDX = null;
  function bdCard(code) {
    var D = typeof window !== 'undefined' && window.MMBreakdown; if (!D) return null;
    if (!BDX) { BDX = {}; D.groups.forEach(function (g) { (g.psst ? g.psst.reduce(function (a, p) { return a.concat(p.cards); }, []) : g.cards).forEach(function (c) { if (c.whole || !BDX[c.code]) BDX[c.code] = c; }); }); }
    return BDX[code] || null;
  }
  function nextStep(g) {
    var c = bdCard(g.code); if (!c || !c.levels) return '';
    if (g.level >= 4) return 'Exceeding: ' + (c.levels[4] || '');
    return 'Next (' + (g.level + 1) + ' ' + LNAME[g.level + 1] + '): ' + (c.levels[g.level + 1] || '');
  }
  /* Evidence column = lab names only, each once, joined with semicolons (no numbers, no standard codes). Quizzes and tests show as Quiz Lab / Test Lab. */
  function evNames(ev) {
    var seen = {}, out = [];
    ev.forEach(function (e) { var n = e.kind === 'test' ? 'Test Lab' : e.kind === 'quiz' ? 'Quiz Lab' : e.name; if (!seen[n]) { seen[n] = 1; out.push(n); } });
    return out.join('; ');
  }
  function stdTable(rows, nextCol) {
    var nx = nextCol && rows.some(function (g) { return bdCard(g.code); });
    return '<table><thead><tr><th>PSST</th><th>Standard</th><th>What it means</th><th class="lv">Grade (1-4)</th><th>Level</th>' + (nx ? '<th>Next step</th>' : '') + '<th>Evidence</th></tr></thead><tbody>' + rows.map(function (g) {
      return '<tr><td class="lv">' + (g.psst || '') + '</td><td><b>' + esc(g.code) + '</b><br>' + esc(g.title) + '</td><td>' + esc(g.can) + '</td><td class="lv" style="background:' + LVCOL[g.level] + '">' + (g.level ? g.score.toFixed(1) : '-') + '</td><td>' + (g.level ? g.level + ' ' : '') + esc(g.name) + '</td>' + (nx ? '<td class="sm">' + esc(nextStep(g)) + '</td>' : '') + '<td class="sm">' + (g.ev.length ? esc(evNames(g.ev)) : 'none yet') + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  /* Whole standards report as simple self-contained HTML (tables only, so it also converts to PDF on the server). d = labLevels() result, quiz = stdresults rows for this student.
     Same HTML in the Hub and on the Reports page. opts.nextStep adds the "Next step" column (needs standards-breakdown-data.js); off by default so both places match. */
  function reportHtml(d, quiz, opts) {
    /* opts.sem 1 or 2: only that semester's PSSTs (1 = PSST 1-4, 2 = PSST 5-11, from the 6th grade PSST doc) and their average; other ELA and Extra Credit are left out. */
    var yr = opts && opts.year, g = yr ? yr.g : gradeStandards(d, quiz), nx = !!(opts && opts.nextStep), sem = (opts && +opts.sem) || 0, sems = sem ? [sem] : [1, 2], semOf = function (x) { return x.psst <= 4 ? 1 : 2; };
    var psst = g.filter(function (x) { return x.section === 'psst' && (!sem || semOf(x) === sem); }), ela = sem ? [] : g.filter(function (x) { return x.section === 'ela'; }), ex = sem ? [] : g.filter(function (x) { return x.section === 'extra'; }), sa = sem ? avgOf(psst) : 0;
    var SN = { 1: 'Semester 1 (PSST 1-4)', 2: 'Semester 2 (PSST 5-11)' }, inS = function (k) { return psst.filter(function (x) { return semOf(x) === k; }); };
    var status = function (x) { return x.level ? 'graded' : x.ev.length ? 'in progress (' + x.ev.length + ' of ' + MIN_EV + ')' : 'not started'; };
    var prog = '<h2>Semester progress</h2><table class="prog"><tbody>' + sems.map(function (k) {
      var a = inS(k), n = function (f) { return a.filter(f).length; };
      return '<tr><td>' + SN[k] + '<br><span class="sm">' + n(function (x) { return x.level; }) + ' graded, ' + n(function (x) { return !x.level && x.ev.length; }) + ' in progress, ' + n(function (x) { return !x.ev.length; }) + ' not started</span></td><td>' +
        a.map(function (x) { return x.psst + '. ' + esc(x.title) + ': <b>' + status(x) + '</b>'; }).join(' &middot; ') + '</td></tr>';
    }).join('') + '</tbody></table>';
    return '<div class="hd"><small>Mr. Miller\'s ELA &middot; Standards Report' + (sem ? ' &middot; Semester ' + sem : '') + '</small><h1>' + esc(d.name) + '</h1><div>' + esc(d.period || '') + (d.period ? ' &middot; ' : '') + (sem ? 'Semester ' + sem + ' average' + (sa ? ' ' + sa.toFixed(1) + ' of 4' : ': no evidence yet') : ((d.labs || []).length ? 'Average lab level ' + d.avg + ' of 4' : 'No lab work yet') + [1, 2].map(function (k) { var a = avgOf(g.filter(function (x) { return x.section === 'psst' && semOf(x) === k; })); return ' &middot; Semester ' + k + ' average ' + (a ? a.toFixed(1) : '-'); }).join('')) + '</div></div>' + ((d.labs || []).length ? '' : '<p class="nt">' + QUIZ_ONLY + '</p>') + prog +
      '<p class="sm">Priority standards (PSSTs) in the order they are taught. Grade is 1 to 4: lab levels count once, quiz and test results count twice' + (yr && yr.on ? ', and so does work Mr. Miller scored' : '') + '.</p>' +
      sems.map(function (k) { return '<h2>' + SN[k] + '</h2>' + stdTable(inS(k), nx); }).join('') +
      (ela.length ? '<h2>Other ELA standards</h2><p class="sm">Other grade 6, 7 and 8 English Language Arts standards the labs give evidence for.</p>' + stdTable(ela, nx) : '') +
      (ex.length ? '<h2>Extra Credit</h2><p class="sm">Standards outside the grade 6, 7 and 8 English Language Arts standards (math, study habits and others).</p>' + stdTable(ex, nx) : '') +
      '<div class="foot">' + (yr && yr.on ? esc(howText(true)) + ' Printed ' + new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + '.</div>' : 'How grades work: each lab gives a level from fixed bands, the same for every student. ' + esc(bandsText('items')) + ' Writing and thinking labs count steps finished instead (8+ = Exceeds, 5+ = Proficient, 2+ = Approaching, 1 = Needs Support). A standard gets a grade only once it has ' + MIN_EV + ' pieces of evidence (labs, quizzes and tests; each counts as one piece). A quiz or test counts only when it has at least ' + MIN_Q + ' questions in all; shorter ones are practice only. Its grade is the average of its lab levels (each counts once) and quiz or test levels (each counts twice); 3.5+ rounds to 4, 2.5+ to 3, 1.5+ to 2. Printed ' + new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + '.</div>');
  }
  /* "How grades work" in plain words for the pages (Grades, Reports, Tracker). on = yearGrades().on (semester 2 rules started). No em dashes. */
  function startText() { return new Date(SEM2_MS + 10 * 3600000).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' }); }
  function howText(on) {
    var s1 = 'Semester 1 (PSST 1 to 4): every lab gives a level from 1 to 4. A quiz or test gives 4 for 90% or more, 3 for 75% or more, 2 for 60% or more, and 1 below that. Labs count once. Quizzes and tests count twice. 3.5 or more is a 4.';
    var s2 = 'Semester 2 (from ' + startText() + '): a lab gives 2 at most (Spelling dictation and Vocab Compose can give 3). A quiz or test gives 3.5 for every question right, 3 for 75% to 99%, 2 for 60% to 74%, and 1 below 60%. Work Mr. Miller scores on the Lab Work page counts twice, like a quiz. Typed discussion replies count for SL.6.1. A 4 needs very steady level 3 work, with at least one piece that Mr. Miller scored a 4. A lab done as well as it can be never pulls a grade down. A game step with a score of 0 still counts, as level 1.';
    var all = 'A standard needs ' + MIN_EV + ' pieces of evidence before it gets a grade. A quiz or test counts only when it has ' + MIN_Q + ' or more questions. Your best try counts.';
    return on ? s2 + ' ' + s1.replace('Semester 1 (PSST 1 to 4)', LATE_S1 ? 'A semester 1 grade (PSST 1 to 4) stays the same. A student with no grade there can still earn it with new work. Semester 1 work uses the old rules' : 'Semester 1 grades (PSST 1 to 4) stay the same. They use the old rules') + ' ' + all : s1.replace('Semester 1 (PSST 1 to 4)', 'Right now') + ' ' + all + ' New rules start ' + startText() + '.';
  }
  /* Plain-words "how was this grade worked out" for one gradeStandards() row g, from the same numbers gradeStandards stored (wsum, wt), so it cannot disagree with the grade. */
  function explainHtml(g) {
    var sk = g.skip && g.skip.length ? '<p style="margin:8px 0 0"><b>Not counted:</b> ' + g.skip.map(function (e) { return esc(e.name) + ' (' + e.qn + ' question' + (e.qn === 1 ? '' : 's') + ')'; }).join('; ') + '. A quiz or test counts toward a grade only when it has at least ' + MIN_Q + ' questions in all. Shorter ones are practice only.</p>' : '';
    var th = 'style="border:1px solid #C9CFE6;padding:4px 6px;text-align:left;background:#EEF1FA"', td = 'style="border:1px solid #C9CFE6;padding:4px 6px;vertical-align:top"', h = '<div style="text-align:left;font-size:14px;line-height:1.45"><div style="font-weight:700;font-size:17px">' + esc(g.code) + ' ' + esc(g.title) + '</div>';
    if (!g.ev.length) return h + '<p><b>NG:</b> no evidence yet. A grade appears after the student does a lab, quiz or test for this standard.</p>' + sk + '</div>';
    var t2 = g.term === 2;
    h += '<p style="margin:6px 0">' + (t2 ? 'Semester 2 rules. Each piece of evidence has a level. A lab counts once and gives 2 at most. A quiz or test counts twice and gives 3.5 at most (3.5 means every question right). Work Mr. Miller scored counts twice and can be a 4. A grade of 4 needs at least one piece he scored a 4.' + (g.late ? ' This semester 1 standard had no grade yet, so work from both semesters counts. Semester 1 work keeps the level it had.' : '') : 'Each piece of evidence has a level from 1 to 4. Lab levels count once. Quiz and test levels count twice, because they measure accuracy.') + '</p><table style="width:100%;border-collapse:collapse;font-size:13px"><tr><th ' + th + '>Evidence</th><th ' + th + '>What was done</th><th ' + th + '>Level</th><th ' + th + '>Counts</th><th ' + th + '>Points</th></tr>' + g.ev.map(function (e) {
      return '<tr><td ' + td + '><b>' + esc(e.name) + '</b>' + (e.sub ? '<br>' + esc(e.sub) : '') + '</td><td ' + td + '>' + esc(e.detail) + (e.why ? '<br><span style="color:#555">' + esc(e.why) + '</span>' : '') + '</td><td ' + td + '>' + e.level + ' ' + esc(lvName(e.level)) + '</td><td ' + td + '>' + (e.off ? '0x<br><span style="color:#555">left out: this lab is done as well as a lab can be, so it does not pull the grade down</span>' : e.w + 'x') + '</td><td ' + td + '>' + (e.off ? 0 : e.w * e.level) + '</td></tr>'; }).join('') + '</table>';
    if (!g.level) return h + '<p style="margin:8px 0 0"><b>No grade yet.</b> A standard needs at least ' + MIN_EV + ' pieces of evidence before it gets a grade. This one has ' + g.ev.length + '. It needs ' + (MIN_EV - g.ev.length) + ' more.</p>' + sk + '</div>';
    return h + '<p style="margin:8px 0 0"><b>Math:</b> ' + g.ev.filter(function (e) { return !e.off; }).map(function (e) { return e.w + ' x ' + e.level; }).join(' + ') + ' = <b>' + g.wsum + '</b> points. Total weight = ' + g.wt + '. ' + g.wsum + ' / ' + g.wt + ' = <b>' + g.score.toFixed(1) + '</b>.</p>' +
      '<p style="margin:6px 0 0"><b>Level:</b> ' + (t2 ? '3.5 or more is 4 Exceeds, but only when Mr. Miller scored at least one piece a 4. Without that, 3.5 or more is still a 3. ' : '3.5 or more is 4 Exceeds, ') + '2.5 or more is 3 Proficient, 1.5 or more is 2 Approaching, below 1.5 is 1 Needs Support. ' + g.score.toFixed(1) + ' gives <b>' + g.level + ' ' + esc(g.name) + '</b>' + (g.cap4 ? ' (no piece scored 4 by Mr. Miller yet, so not a 4)' : '') + '.</p>' + sk + '</div>';
  }
  /* The Average cell: mean of the graded standards' grades (PSSTs and other ELA count; Extra Credit and standards with no grade yet do not). gs = gradeStandards() rows. */
  function graded(gs) { return gs.filter(function (x) { return x.level && x.section !== 'extra'; }); }   // Extra Credit (math, study habits, other subjects) is shown but never counts in the ELA average
  function avgOf(gs) { var got = graded(gs); return got.length ? Math.round(got.reduce(function (t, x) { return t + x.score; }, 0) / got.length * 10) / 10 : 0; } // rounded to 1 decimal: the shown number and its level (levelOf) agree
  function explainAvgHtml(gs) {
    var got = graded(gs), a = avgOf(gs);
    if (!got.length) return '<div style="text-align:left;font-size:14px"><b>Average</b><p>No evidence yet, so no average.</p></div>';
    return '<div style="text-align:left;font-size:14px;line-height:1.45"><div style="font-weight:700;font-size:17px">Average grade</div><p style="margin:6px 0">The average of every standard that has a grade. Standards without a grade yet (fewer than ' + MIN_EV + ' pieces of evidence) are left out, and so is Extra Credit.</p>' +
      '<p style="margin:6px 0">' + got.map(function (x) { return esc(x.code) + ' ' + x.score.toFixed(1); }).join(' + ') + ' = <b>' + got.reduce(function (t, x) { return t + x.score; }, 0).toFixed(1) + '</b>. Divided by ' + got.length + ' standards = <b>' + a.toFixed(1) + '</b> (' + avgLevel(gs) + ' ' + esc(LNAME[avgLevel(gs)]) + ').' + (avgLevel(gs) < levelOf(a) ? ' An average is never higher than the best grade in it.' : '') + '</p></div>';
  }
  /* ---------- Character & Citizenship report: one builder for the Hub and the Reports page ---------- */
  /* d = {name, periods, since, att:[{k,p,st,tm}], trips:[{k,p,type,mins}], pens:[{k,p,back,late}], marks:[{k,n,note}]} (Hub getCitizenship student, or backend charreport row).
     cfg = {one, two (marks that make grade 1 / 2), quarter (default true: only records since d.since, the semester start; the name is kept for the Hub)}.
     Returns plain HTML in the Standards report's look: style it with reportCss() (charCss is not needed). No emoji. */
  function charReportHtml(d, cfg) {
    cfg = cfg || {}; var one = cfg.one || 20, two = cfg.two || 10, q = cfg.quarter !== false && d.since, inQ = function (x) { return !q || x.k >= d.since; };
    var att = (d.att || []).filter(inQ), trips = (d.trips || []).filter(inQ), pens = (d.pens || []).filter(inQ), marks = (d.marks || []).filter(inQ);
    var ab = att.filter(function (x) { return x.st === 'Absent'; }), td = att.filter(function (x) { return x.st === 'Tardy'; }), main = function (x) { return /^(Normal|Emergency)/.test(x.type); }, rr = trips.filter(main), ot = trips.filter(function (x) { return !main(x); }), other = {};
    var mm = rr.filter(function (x) { return x.mins != null; }), avg = mm.length ? mm.reduce(function (s, x) { return s + x.mins; }, 0) / mm.length : 0, nb = pens.filter(function (x) { return !x.back; }).length, lt = pens.filter(function (x) { return x.late; }).length, pb = pens.length - nb;
    var mk = Math.max(0, marks.reduce(function (s, x) { return s + (x.n || 0); }, 0)), gr = mk >= one ? 1 : mk >= two ? 2 : 3, first = String(d.name || '').split(' ')[0], when = q ? 'this semester' : 'this school year';
    ot.forEach(function (x) { var k = String(x.type || '').replace(/\s*\(.*$/, ''); other[k] = (other[k] || 0) + 1; });
    var day = function (k) { var x = new Date(k + 'T12:00:00'); return isNaN(x) ? esc(k) : x.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };
    var dates = function (L, none) { return L.length ? L.map(function (x) { return day(x.k); }).join('; ') : none; };
    var row = function (what, n, det, bg) { return '<tr><td>' + what + '</td><td class="lv"' + (bg ? ' style="background:' + bg + '"' : '') + '>' + n + '</td><td>' + det + '</td></tr>'; };
    var tbl = function (title, L, heads, cells) { return '<h3>' + title + '</h3>' + (L.length ? '<table><thead><tr>' + heads.map(function (h) { return '<th' + (h.charAt(0) === '#' ? ' class="lv">' + h.slice(1) : '>' + h) + '</th>'; }).join('') + '</tr></thead><tbody>' + L.map(function (x) { return '<tr>' + cells(x).map(function (c, i) { return '<td' + (heads[i].charAt(0) === '#' ? ' class="lv"' : '') + '>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' : '<p class="sm">Nothing to show.</p>'); };
    var none = !(d.att || []).length && !(d.trips || []).length && !(d.pens || []).length && !(d.marks || []).length;   // no records at all: say so, never praise (F13)
    var notes = none ? ['No records yet'] : [ab.length ? ab.length + ' absence' + (ab.length > 1 ? 's' : '') + ' and ' + td.length + (td.length === 1 ? ' tardy' : ' tardies') : 'Perfect attendance' + (td.length ? ' with ' + td.length + (td.length === 1 ? ' tardy' : ' tardies') : ''), mk ? mk + ' citizenship mark' + (mk > 1 ? 's' : '') + ' ' + when : 'No citizenship marks'];
    if (nb) notes.push(nb + ' pencil' + (nb > 1 ? 's' : '') + ' not returned');
    return '<div class="hd"><small>Mr. Miller\'s ELA &middot; Character &amp; Citizenship Report</small><h1>' + esc(d.name) + '</h1><div>' + esc((d.periods || []).join(' · ')) + ((d.periods || []).length ? ' &middot; ' : '') + (q ? 'This semester, since ' + day(d.since) : 'Whole school year') + ' &middot; Character grade ' + gr + ' of 3</div></div>' +
      '<h2>Summary</h2><p class="sm">Everyone starts at grade 3. ' + two + ' or more citizenship marks make grade 2; ' + one + ' or more make grade 1. Fewer marks is better.</p>' +
      '<table class="kv"><thead><tr><th>What</th><th class="lv">Count</th><th>Details</th></tr></thead><tbody>' +
      row('Character grade', gr, none ? 'No records yet.' : gr === 3 ? 'Great! ' + esc(first) + ' is on track.' : gr === 2 ? 'A few marks. Time to turn it around.' : 'Many marks. Let\'s make a plan together.', LVCOL[gr === 3 ? 3 : gr === 2 ? 2 : 1]) +
      row('Citizenship marks', mk, mk >= one ? one + ' or more: grade 1' : mk + ' of ' + one + ' before grade 1 (grade 2 starts at ' + two + ')') +
      row('Absences', ab.length, dates(ab, none ? 'No records yet' : 'Here every day!')) + row('Tardies', td.length, dates(td, none ? 'No records yet' : 'Always on time!')) +
      row('Restroom trips', rr.length, mm.length ? 'average ' + avg.toFixed(1) + ' minutes' : 'no times recorded') +
      row('Pencils borrowed', pens.length, pb + ' returned &middot; ' + nb + ' not returned' + (lt ? ' &middot; ' + lt + ' late' : '')) +
      row('Other trips out', ot.length, Object.keys(other).length ? Object.keys(other).map(function (k) { return other[k] + ' ' + esc(k); }).join(' &middot; ') : 'none') + '</tbody></table>' +
      '<p class="nt">' + esc(first) + ': ' + esc(notes.join(' · ')) + '.</p><h2>Every record</h2><div class="recs"><div>' +
      tbl('Absences and tardies (' + att.length + ')', att, ['Date', 'Period', 'Record'], function (x) { return [day(x.k), esc(x.p), x.st === 'Tardy' ? 'Tardy' + (x.tm ? ' ' + esc(x.tm) : '') : 'Absent']; }) +
      tbl('Restroom and trips (' + trips.length + ')', trips, ['Date', 'Period', 'Trip', '#Minutes'], function (x) { return [day(x.k), esc(x.p), esc(String(x.type || '').replace(/\s*\(.*$/, '')), x.mins != null ? x.mins : '-']; }) + '</div><div>' +
      tbl('Pencils (' + pens.length + ')', pens, ['Date', 'Period', 'Returned?'], function (x) { return [day(x.k), esc(x.p), (x.back ? 'Returned' : 'Not returned') + (x.late ? ' &middot; late' : '')]; }) +
      tbl('Citizenship marks (' + marks.length + ' entr' + (marks.length === 1 ? 'y' : 'ies') + ', ' + mk + ' mark' + (mk === 1 ? '' : 's') + ')', marks, ['Date', '#Marks', 'Note'], function (x) { return [day(x.k), (x.n > 0 ? '+' : '') + x.n, esc(x.note || '')]; }) + '</div></div>' +
      '<div class="foot">How the character grade works: everyone starts at 3 each semester; ' + two + ' or more citizenship marks make it 2, ' + one + ' or more make it 1. ' + (q ? 'Records count from the start of the semester (' + day(d.since) + '). ' : 'Records count from the whole school year. ') + 'Printed ' + new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + '. Questions? Please talk with Mr. Miller.</div>';
  }
  /* Card styles for the Hub's points and marks prints (charReportHtml no longer uses them: it uses reportCss). scope '' = plain selectors (Hub print window); a scope like '.chr' = everything under it. */
  function charCss(scope) {
    var P = scope ? scope + ' ' : '';
    return (scope ? scope + '{max-width:820px;margin:0 auto;overflow:hidden;font:16px Lexend,"Segoe UI",Arial,sans-serif;color:#1B2250;-webkit-print-color-adjust:exact;print-color-adjust:exact}' : '') + ('~*{box-sizing:border-box}' +
      '~.hero{background:linear-gradient(135deg,#5B3FD1,#F06BAA);color:#fff;padding:24px 28px;text-align:center}~.hero small{letter-spacing:.14em;text-transform:uppercase;font-weight:700;opacity:.9}~.hero h1{margin:6px 0 2px;font-size:36px;color:#fff}~.hero p{margin:0;opacity:.95}' +
      '~.body{padding:22px 24px;display:flex;flex-direction:column;gap:16px}~.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}~.card{border-radius:18px;padding:14px 16px;text-align:center;border:2px solid #E3E7F7;break-inside:avoid}~.card h3{margin:0 0 6px;font-size:15px;text-transform:uppercase;letter-spacing:.06em;color:#5A63A0}~.big{font-size:44px;font-weight:800;line-height:1.05}~.card .lbl{font-weight:700;font-size:14px}~.card .sub{color:#6B73A8;font-size:12px;margin-top:2px}' +
      '~.g{background:#EAFBF3;border-color:#9BE3C0}~.r{background:#FFEDEE;border-color:#FFB3B8}~.y{background:#FFF7DC;border-color:#FFE28A}~.b{background:#EAF1FF;border-color:#A9C6FF}~.p{background:#F3EEFF;border-color:#CDBBFF}~.o{background:#FFF0E6;border-color:#FFC9A3}~.t{background:#E6FAF8;border-color:#9AE3DB}' +
      '~.stars{font-size:30px;letter-spacing:4px}~.stars .off{filter:grayscale(1);opacity:.25}~.bar2{height:16px;border-radius:99px;background:#E3E7F7;overflow:hidden;display:flex;margin:8px 0 4px}~.bar2 i{display:block;height:100%}~.meter{position:relative;height:18px;border-radius:99px;background:linear-gradient(90deg,#9BE3C0,#FFE28A,#FFB3B8);margin:12px 8px 24px}~.meter b{position:absolute;top:-6px;width:6px;height:30px;border-radius:3px;background:#1B2250;transform:translateX(-3px)}~.meter u{position:absolute;top:22px;font-size:11px;text-decoration:none;color:#5A63A0;transform:translateX(-50%);white-space:nowrap}' +
      '~.dots{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin-top:8px}~.dots i{width:14px;height:14px;border-radius:50%;display:block}~.chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}~.chip{border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600;background:#F3F5FC;border:1px solid #DDE2F5}~.chip.r{background:#FFEDEE;border-color:#FFB3B8}~.chip.y{background:#FFF7DC;border-color:#FFE28A}~.chip.g{background:#EAFBF3;border-color:#9BE3C0}~.chip.b{background:#EAF1FF;border-color:#A9C6FF}~.sec{text-align:center}~.sec h2{margin:0 0 8px;font-size:18px;border:0;padding:0}~.foot{text-align:center;color:#6B73A8;font-size:12px;padding:0 24px 18px}~.msg{font-size:15px;font-weight:600;text-align:center;line-height:1.5}').replace(/~/g, P);
  }
  var api = { MIN_EV: MIN_EV, MIN_Q: MIN_Q, QUIZ_ONLY: QUIZ_ONLY, withQuizOnly: withQuizOnly, LEVELS: LEVELS, LEVEL_NAME: LNAME, STANDARDS: S, LABS: LABS, standardsFor: standardsFor, rubricFor: rubricFor, rubricHtml: rubricHtml, keyHtml: keyHtml,
    PSST: PSST, SHORT: SHORT, PAGE: PAGE, pageOf: pageOf, parentOf: parentOf, levelOf: levelOf, stdTitle: stdTitle, labLevels: labLevels, curveLabs: labLevels, qualText: qualText, triesToRows: triesToRows, gradeStandards: gradeStandards, isOwn: isOwn, avgOf: avgOf, explainHtml: explainHtml, explainAvgHtml: explainAvgHtml, charReportHtml: charReportHtml, charCss: charCss, reportHtml: reportHtml, reportCss: reportCss, LVCOL: LVCOL, bdCard: bdCard, nextStep: nextStep,
    bandsText: bandsText, scoreLab: scoreLab,
    LATE_S1: LATE_S1, SEM2_START: SEM2_START, SEM2_MS: SEM2_MS, w66Ev: w66Ev, W66_PAGES: W66_PAGES, W66_MIN: W66_MIN, termOf: termOf, sem2On: sem2On, quizLevel2: quizLevel2, yearGrades: yearGrades, avgLevel: avgLevel, howText: howText, startText: startText, lvName: lvName, LAB_TOP2: LAB_TOP2, EXC2: EXC2, LABS2_DROP: LABS2_DROP, LABS2_ADD: LABS2_ADD, NO_STD2: NO_STD2, std2: std2, can2: can2, rollup: rollup, fromReport: fromReport, confNote: confNote, resolve: resolve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MMStandards = api;
})(typeof window !== 'undefined' ? window : globalThis);
