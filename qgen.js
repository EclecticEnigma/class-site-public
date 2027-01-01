/* QGen: builds questions from the labs' own lists (vocab words, word parts, grammar rules) and the pretest/posttest questions.
   Used by Quiz Lab, Test Lab and the Arcade. Pure functions: same seed = same quiz; a new seed = a new version.
   Question shape (editor form): { type: 'mc'|'multi'|'tf'|'short'|'write', t, choices?, k, why, src, skill?, std?, part?, lvl?, wb?, rubric?, frame? }
   k: mc index · tf true/false · multi [indexes] · short ['answers'] · write: none (teacher scores). */
var QGen = (function () {
  'use strict';
  var D = window.QDATA || { weeks: {}, tests: {}, skills: {}, skillOf: {} };
  D.tests = D.tests || {}; D.std = D.std || {}; // filled by loadBank() for the teacher only (the public data file has no pretests, posttests or standards bank)
  var SCHOOL_WEEKS = ['2026-08-10', '2026-08-17', '2026-08-24', '2026-08-31', '2026-09-07', '2026-09-14', '2026-09-21', '2026-09-28', '2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25', '2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22', '2027-03-01', '2027-03-08', '2027-03-15', '2027-03-29', '2027-04-05', '2027-04-12', '2027-04-19', '2027-04-26', '2027-05-03', '2027-05-10', '2027-05-17', '2027-05-24'];
  var POSN = { 'adj.': 'adjective', 'v.': 'verb', 'n.': 'noun', 'adv.': 'adverb' };
  // the four ability groups / versions of every routine assignment (same letters as the Fluency Lab levels)
  var LEVELS = {
    A: { name: 'Foundations', n: 8, maxLvl: 2, choices: 3, bank: true, simple: true, read: true, time: 1.5, frames: true },
    B: { name: 'Building', n: 10, maxLvl: 3, choices: 4, bank: false, simple: true, read: true, time: 1.25, frames: true },
    C: { name: 'On level', n: 12, maxLvl: 3, choices: 4, bank: false, simple: false, read: false, time: 1, frames: false },
    D: { name: 'Extending', n: 14, maxLvl: 4, choices: 4, bank: false, simple: false, read: false, time: 1, frames: false, review: true, short: true }
  };
  var SRC = { vocab: 'Vocabulary', morph: 'Word study', gram: 'Grammar', write: 'Writing', std: 'Standards bank' };

  /* ---------- helpers ---------- */
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function shuf(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pickN(pool, n, r, not) { return shuf(pool.filter(function (x) { return not.indexOf(x) < 0; }), r).slice(0, n); }
  function uniq(a) { var o = [], s = {}; a.forEach(function (x) { if (!s[x]) { s[x] = 1; o.push(x); } }); return o; }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function weekCount() { return 40; }
  function curWeek(d) {
    var t = (d || new Date()).toLocaleDateString('en-CA'), n = 1;
    for (var i = 0; i < SCHOOL_WEEKS.length; i++) if (SCHOOL_WEEKS[i] <= t) n = i + 1;
    return Math.min(n, weekCount());
  }
  function W(n) { return D.weeks[n] || { v: [], m: [], mw: [], g: [] }; }
  function weekOfRule(name) { for (var n = 1; n <= weekCount(); n++) if (W(n).g.some(function (g) { return g.r === name; })) return n; return 0; }
  function allWeeks() { var o = []; for (var i = 1; i <= weekCount(); i++) o.push(i); return o; }

  // grammar rule name -> skill key (same keys as the pretest "I can" skills)
  function skillOfRule(n) {
    if (/Common and Proper|Action Verbs|Adjectives|Adverbs|Prepositions|Conjunctions|Interjections/.test(n)) return 'POS';
    if (/Pronoun|Possessive|Plural|Who vs/.test(n)) return 'PRON';
    if (/Capitaliz|Titles: Quotation/.test(n) && !/Quotation Marks/.test(n)) return 'CAPS';
    if (/Verb|Tense|Voice|Mood|Gerund|Participle|Infinitive|Agreement/.test(n)) return 'VERB';
    if (/Comma|Quotation|Dialogue|Apostrophe|Colon|Hyphen|Parenthes|Dash|Ellipses|End Punctuation|Numbers/.test(n)) return 'PUNC';
    if (/Their|Your|Affect|Then\/Than|Good vs|Double Neg/.test(n)) return 'WORD';
    if (/Wordiness|Formal|Precise|Transitions|Editing/.test(n)) return 'STYLE';
    return 'SENT';
  }

  // words whose sentence other list words also fit -> the only wrong answers they may get (from ONLY in vocab-lab.html)
  var ONLY = D.only || {};
  // words that would also be right, or mean nearly the same (enormous / immense): never offered together (from FITS in vocab-lab.html, main list)
  var FITS = D.fits || {};
  function clash(a, b) { return (FITS[a] || []).indexOf(b) >= 0 || (FITS[b] || []).indexOf(a) >= 0; }
  function okPair(a, b) { return !clash(a, b) && (!ONLY[a] || ONLY[a].indexOf(b) >= 0) && (!ONLY[b] || ONLY[b].indexOf(a) >= 0); } // can b be a wrong answer for a?

  /* ---------- global pools (for distractors) ---------- */
  var VOC = [], MOR = [], MWS = [];
  allWeeks().forEach(function (n) {
    W(n).v.forEach(function (v) { VOC.push({ w: v[0], d: v[1], pos: v[2], s: v[3], s2: v[4], wk: n }); });
    W(n).m.forEach(function (m) { MOR.push({ sh: m[0], mean: m[1], type: m[2], wk: n }); });
    W(n).mw.forEach(function (m) { MWS.push({ w: m[0], mean: m[1], parts: m[2], wk: n }); });
  });

  function opts(correct, wrongs, n, r) { // n choices, correct placed at a seeded spot
    var ch = shuf(wrongs.filter(function (w) { return w && w !== correct; }), r).slice(0, n - 1);
    var k = Math.floor(r() * (ch.length + 1)); ch.splice(k, 0, correct);
    return { choices: ch, k: k };
  }
  function mc(t, correct, wrongs, why, ex, r) {
    var o = opts(correct, uniq(wrongs), 4, r);
    return Object.assign({ type: 'mc', t: t, choices: o.choices, k: o.k, why: why || '' }, ex);
  }

  /* "Which response best answers the prompt?" (grammar writing prompts): only the model answer may fit.
     The cut-off wrong choice ends on a word a sentence cannot end on (the, and, of ...), or is a because/if/when clause alone, so it is never a full sentence.
     If no such cut exists it keeps no end mark. Hand-checked Dec 2026: every prompt read against every other model answer of its week. */
  var RESP_END = /^(the|a|an|my|our|your|their|its|and|or|but|because|if|of|whose|than|very|for|with|at|who|which)$/i, RESP_SUB = /^(because|if|when|although|after|before|since|while|unless|until)$/i;
  function cutResp(m) {
    if (RESP_CUT[m]) return RESP_CUT[m];
    var ws = m.split(' '), L = Math.max(2, Math.ceil(ws.length / 2)), c = m.indexOf(', '), bare = function (x) { return (x || '').replace(/[^A-Za-z']/g, ''); };
    if (RESP_SUB.test(bare(ws[0])) && c > 0) return m.slice(0, c) + '.';
    for (var d = 0; d < ws.length; d++) for (var j = 0; j < 2; j++) {
      var k = j ? L + d : L - d, last = bare(ws[k - 1]);
      if (k >= 2 && k < ws.length && (RESP_END.test(last) || (last === 'so' && /,$/.test(ws[k - 2])))) return ws.slice(0, k).join(' ').replace(/[,;:]+$/, '') + '.';
    }
    return ws.slice(0, L).join(' ').replace(/[.!?,;:]+$/, ''); // not reached with today's lists (tests/resp-one-answer.test.js): no end mark, so never a finished sentence
  }
  // hand-checked fragments for model answers with no safe cut: no verb, no subject, or an open quote
  var RESP_CUT = {
    'Many cities have big parks.': 'Many cities with big parks.',
    'We played games after dinner.': 'Played games after dinner.',
    'The green marker is mine.': 'The green marker.',
    'It\'s cold outside today.': 'Cold outside today.',
    'Jake taught himself to juggle.': 'Taught himself to juggle.',
    'The principal herself handed out awards.': 'The principal herself.',
    'Who likes playing soccer after school?': 'Playing soccer after school.',
    'Each student packed his lunch.': 'Packed his lunch.',
    'The twins play soccer every Saturday.': 'The twins playing soccer every Saturday.',
    'Wow, that goal was amazing!': 'Wow, that goal.',
    'The pool (heated in winter) is open all year.': 'The pool (heated in winter).',
    'We hiked to Talofofo Falls last weekend.': 'Hiked to Talofofo Falls last weekend.',
    'Dad smiled. "Are you ready?" asked Mia.': 'Dad smiled. "Are you.',
    'The shop was closed; we went home.': 'The shop was closed; we.',
    'We will eat dinner soon.': 'Will eat dinner soon.',
    'My dad usually makes soup on Sundays.': 'Usually makes soup on Sundays.',
    'The milk smells bad after three days.': 'The milk after three days.',
    'Our family moved to Guam in 2015.': 'Moved to Guam in 2015.',
    'Mom said, \u201cDinner is ready.\u201d Then we ate.': 'Mom said, \u201cDinner is.',
    'Dad\'s guitar sounds great tonight.': 'Dad\'s guitar.',
    'The players\' jerseys were muddy after practice.': 'The players\' muddy jerseys.',
    'The poster reads \u201cBees ... make honey.\u201d Read it carefully.': 'The poster reads \u201cBees.',
    'Ben whispered, \u201cWell ... I guess we can go.\u201d Then he smiled.': 'Ben whispered, \u201cWell.',
    'The well-known chef cooked dinner tonight.': 'The well-known chef.',
    'I enjoy reading mysteries before bed.': 'Reading mysteries before bed.',
    'I want to learn how to draw cartoons.': 'To learn how to draw cartoons.',
    'The puppy, covered in mud, ran home.': 'The puppy, covered in mud.',
    'I feel calm when I swim.': 'When I swim.'
  };
  // other model answers of the same week that ALSO answer this prompt: never the off-topic wrong choice
  var RESP_FITS = {
    'Yesterday was cool and windy.': ['Because it was raining hard, we stayed inside.'],
    'The tiny brown crab ran across the sand.': ['The kids in Room 12 cheered for the team.'],
    'The kids in Room 12 cheered for the team.': ['The tiny brown crab ran across the sand.'],
    'The rabbit jumped over the log.': ['Lani smelled the fresh bread.', 'Maya is writing a story.', 'We will visit the aquarium on Friday.', 'Did you feed the fish this morning?'],
    'The cat slept under the old table.': ['He scored two goals in the game.', 'Dad and I went fishing at the lake.'],
    'The twins play soccer every Saturday.': ['Maya and Leo are the team captains.', 'Either Mia or the twins are bringing snacks.'],
    'Hooray, the bus is finally here!': ['Wow, that goal was amazing!'],
    'Maya lives in Yigo (a village on Guam).': ['The pool (heated in winter) is open all year.'],
    'The pool (heated in winter) is open all year.': ['Maya lives in Yigo (a village on Guam).'],
    'Yesterday I visited my cousin in Dededo.': ['Yesterday, Sam cleaned his room and washed the dishes.'],
    'Every day my dad makes coffee for us.': ['Every day after school, I walk home with my sister.'],
    'Every day after school, I walk home with my sister.': ['Every day my dad makes coffee for us.'],
    'Dad said, "Let\'s eat soon," and he smiled.': ['Nora asked, "Is it snowing?" and we looked outside.', 'Ava said, "I finished my homework," and smiled.', 'Dad smiled. "Are you ready?" asked Mia.'],
    'Nora asked, "Is it snowing?" and we looked outside.': ['Dad smiled. "Are you ready?" asked Mia.'],
    'Ava said, "I finished my homework," and smiled.': ['Dad said, "Let\'s eat soon," and he smiled.'],
    'We packed sandwiches and juice for the trip.': ['Mia swims and dances after school.', 'The sun rose early, and the birds began to sing.'],
    'The rain stopped, and the kids ran outside.': ['We cleaned the yard, and then we ate lunch.'],
    'The tiny lizard hid under a green leaf.': ['A red kite flew over the beach.', 'Mount Everest is the tallest mountain on Earth.'],
    'The beach was calm after the storm.': ['My bike is faster than my brother\'s bike.', 'My drawing is better than my brother\'s.'],
    'A red kite flew over the beach.': ['The tiny lizard hid under a green leaf.'],
    'My bike is faster than my brother\'s bike.': ['My drawing is better than my brother\'s.'],
    'The puppy slept under the big table.': ['The baby laughed at the bubbles.'],
    'The baby laughed at the bubbles.': ['The puppy slept under the big table.', 'Because it rained, we stayed inside.', 'If it snows tomorrow, we will build a fort.'],
    'I studied for hours; I felt ready for the test.': ['I forgot my umbrella; therefore, I got soaked.'],
    'They\'re going to the beach soon.': ['They\'re washing the car after lunch.'],
    'They\'re washing the car after lunch.': ['They\'re going to the beach soon.'],
    'Bring your water bottle to the game.': ['My dog is bigger than your cat.', 'Please don\'t lose your library card.'],
    'We biked to the store after school.': ['Bring your water bottle to the game.'],
    'We sang the song "Happy Birthday" at lunch.': ['We sang \u201cRain and Sunshine\u201d at the show.'],
    'Dad\'s guitar sounds great tonight.': ['The boss\'s office has a new desk.'],
    'The birds sang in the morning.': ['The birds sang in the trees.'],
    'The birds sang in the trees.': ['The birds sang in the morning.'],
    'The well-known chef cooked dinner tonight.': ['We need twenty-five chairs for the party.'],
    'Dad cooked pancakes for breakfast.': ['Grandpa gave my cousin a new bike.'],
    'The puppy, covered in mud, ran home.': ['The singing bird landed on our fence.', 'The painted door looked bright and new.', 'Walking to school, I saw a rainbow.']
  };
  // the model answer does not do what its prompt asks, so no choice is right: left out until the teacher rewrites the prompt (the writing task stays)
  var RESP_SKIP = {
    'Our class read the novel Holes in May.': 1 // prompt: italics or underlined, which plain choices cannot show
  };

  /* ---------- every question one week can make (the "bank") ---------- */
  function candidates(wk, opt) {
    opt = opt || {};
    var w = W(wk), out = [], r = rng(hash('wk' + wk + (opt.salt || '')));
    // vocabulary
    w.v.forEach(function (v) {
      var word = v[0], def = v[1], pos = v[2], sent = opt.simple && v[4] ? v[4] : v[3], same = VOC.filter(function (x) { return x.w !== word && x.pos === pos && okPair(word, x.w); });
      var wrongDefs = pickN(same.map(function (x) { return x.d; }), 6, r, [def]); // 6, so repeats still leave 3
      out.push(mc('What does "' + word + '" mean?', def, wrongDefs, '"' + cap(word) + '" means ' + def + '.', { src: 'vocab', sub: 'def', lvl: 2, wk: wk, skill: 'ROOT' }, r));
      var re = new RegExp('\\b' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\w*', 'i'), m = sent.match(re);
      if (m) {
        var wk2 = ONLY[word] || w.v.filter(function (x) { return x[0] !== word && x[2] === pos && okPair(word, x[0]); }).map(function (x) { return x[0]; });
        if (wk2.length < 3) wk2 = w.v.filter(function (x) { return x[0] !== word && okPair(word, x[0]); }).map(function (x) { return x[0]; });
        out.push(mc('Which word best completes the sentence?\n' + sent.replace(re, '_____'), word, wk2, 'The sentence needs "' + word + '", which means ' + def + '.', { src: 'vocab', sub: 'cloze', lvl: 3, wk: wk, skill: 'ROOT', wbw: word }, r));
      }
      out.push(mc('Which word means "' + def + '"?', word, pickN(same.filter(function (x) { return x.wk === wk; }).concat(same).map(function (x) { return x.w; }), 6, r, [word]), '"' + cap(word) + '" means ' + def + '.', { src: 'vocab', sub: 'word', lvl: 2, wk: wk, skill: 'ROOT', wbw: word }, r));
      if (POSN[pos]) out.push(mc('In the sentence "' + sent + '", the word "' + word + '" is a(n)…', POSN[pos], ['noun', 'verb', 'adjective', 'adverb'], '"' + cap(word) + '" is ' + (pos === 'adj.' ? 'an adjective' : 'a ' + POSN[pos]) + '.', { src: 'vocab', sub: 'pos', lvl: 2, wk: wk, skill: 'POS' }, r));
      out.push({ type: 'short', t: 'Type the word that means "' + def + '".', k: [word], why: '"' + cap(word) + '" means ' + def + '.', src: 'vocab', sub: 'type', lvl: 4, wk: wk, skill: 'ROOT', wbw: word });
    });
    // word study (prefix / suffix / root of the week + words built from it)
    w.m.forEach(function (m) {
      var sh = m[0], mean = m[1], type = { p: 'prefix', s: 'suffix', b: 'root' }[m[2]] || 'word part';
      var others = MOR.filter(function (x) { return x.type === m[2] && x.mean !== mean; }).map(function (x) { return x.mean; });
      var kin = /\bplace\b/.test(mean) ? function (x) { return !/\bplace\b/.test(x); } : function () { return true; }; // -ium, -ary, -ory all name a place: never a wrong choice for each other (filtered after the shuffle so the seeded order of later questions stays the same)
      out.push(mc('What does the ' + type + ' "' + sh + '" mean?', mean, pickN(others, 99, r, [mean]).filter(kin).slice(0, 3), '"' + sh + '" means ' + mean + '.', { src: 'morph', sub: 'part', lvl: 1, wk: wk, skill: 'ROOT' }, r));
    });
    w.mw.forEach(function (x) {
      var word = x[0], mean = x[1], parts = x[2];
      var poolW = MWS.filter(function (y) { return y.w !== word; });
      out.push(mc('Which word means "' + mean + '"?', word, pickN(poolW.filter(function (y) { return y.wk === wk; }).concat(poolW).map(function (y) { return y.w; }), 3, r, [word]), '"' + cap(word) + '" = ' + parts.join(' + ') + ', so it means ' + mean + '.', { src: 'morph', sub: 'word', lvl: 2, wk: wk, skill: 'ROOT', wbw: word }, r));
      var bad = [];
      for (var i = 0; i < 6 && bad.length < 3; i++) { var o = pickN(MOR.map(function (y) { return y.sh; }), 1, r, parts)[0], p2 = parts.slice(); p2[Math.floor(r() * p2.length)] = o; var s = p2.join(' + '); if (s !== parts.join(' + ') && bad.indexOf(s) < 0) bad.push(s); }
      if (bad.length >= 2) out.push(mc('Which word parts build "' + word + '"?', parts.join(' + '), bad, '"' + cap(word) + '" = ' + parts.join(' + ') + ' (' + mean + ').', { src: 'morph', sub: 'build', lvl: 3, wk: wk, skill: 'ROOT' }, r));
    });
    // grammar: this week's rules
    w.g.forEach(function (rule) {
      var skill = skillOfRule(rule.r);
      rule.s.forEach(function (s) {
        var base = { src: 'gram', wk: wk, skill: skill, rule: rule.r };
        if (s.q && s.q[1]) {
          var o = s.q[1].slice(), k = s.q[2];
          out.push(Object.assign({ type: 'mc', t: s.q[0], choices: o, k: k, why: s.q[3] || '', sub: 'q', lvl: 2 }, base));
        }
        if (s.ex && s.no) {
          var two = shuf([s.ex, s.no], r);
          out.push(Object.assign({ type: 'mc', t: 'Which sentence is correct? (' + s.n + ')', choices: two, k: two.indexOf(s.ex), why: s.e || '', sub: 'pair', lvl: 1 }, base));
        }
        (s.sp || []).forEach(function (p) {
          out.push(Object.assign({ type: 'tf', t: 'True or false: this sentence is correct for "' + s.n + '".\n' + p[0], k: p[1] !== 0, why: p[2] || '', sub: 'spot', lvl: 1 }, base));
        });
        var wr = (s.w || [])[0];
        if (wr) {
          var m = wr[1], lower = m.charAt(0).toLowerCase() + m.slice(1).replace(/[.!?]+$/, ''), ws = m.split(' '), frag = cutResp(m);
          var other = []; w.g.forEach(function (rr) { rr.s.forEach(function (ss) { if (ss !== s && ss.w && ss.w[0] && ss.w[0][1] !== m) other.push(ss.w[0][1]); }); });
          var off = shuf(other, r).filter(function (o) { return (RESP_FITS[m] || []).indexOf(o) < 0; })[0] || m.replace(/[.!?]+$/, ''); // same r() calls as before, so the rest of the week's quiz stays the same
          var rq = mc('Which response best answers the prompt?\n"' + wr[0] + '"', m, [lower, frag, off], 'The best answer fits the prompt and uses a capital letter, a complete thought and end punctuation.', { src: 'write', sub: 'resp', lvl: 3, wk: wk, skill: skill, rule: rule.r }, r);
          if (!RESP_SKIP[m]) out.push(rq);
          out.push({ type: 'write', src: 'write', sub: 'task', lvl: 4, wk: wk, skill: skill, rule: rule.r, t: wr[0], why: 'Model answer: ' + m, model: m, frame: ws.slice(0, 3).join(' ') + ' …', rubric: 'sentence' });
        }
      });
    });
    out.forEach(function (q) { if (!q.std) q.std = stdOfCand(q); });
    return out;
  }

  /* ---------- standards: which Common Core standard (from standards-rubrics.js) each lab question gives evidence for ---------- */
  var SKILL_STD = { POS: 'L.6.1', PRON: 'L.6.1', VERB: 'L.6.1', SENT: 'L.6.1', PUNC: 'L.6.2', CAPS: 'L.6.2', WORD: 'L.6.2.b', STYLE: 'L.6.3' };
  function stdOfCand(q) { // the one standard a question is scored under
    if (q.src === 'vocab') return q.sub === 'cloze' ? 'L.6.4.a' : q.sub === 'pos' ? 'L.6.1' : 'L.6.6';
    if (q.src === 'morph') return 'L.6.4.b';
    return SKILL_STD[q.skill] || '';
  }
  function stdsOf(q) { var p = stdNorm(q.std) || stdOfCand(q), a = [p]; if (q.src === 'vocab' && q.sub !== 'pos' && p !== 'L.6.4') a.push('L.6.4'); if (q.src === 'morph') a.push('L.6.4'); return a; }
  var STD_SUB = ['L.6.2.b', 'L.6.4.a', 'L.6.4.b', 'L.6.5.a']; // same list as the backend (stdNorm_ in Code.gs): pretest codes like L.6.4b become L.6.4.b, L.6.1a becomes L.6.1
  function stdNorm(s) {
    s = String(s || '').trim(); var m = /^([A-Z]+\.\d+\.\d+)\.?([a-z])?$/.exec(s); if (!m) return s;
    var sub = m[1] + '.' + (m[2] || ''); return m[2] && STD_SUB.indexOf(sub) >= 0 ? sub : m[1];
  }
  function stdLevel(pct) { return pct >= 90 ? 4 : pct >= 75 ? 3 : pct >= 60 ? 2 : 1; } // same bands as MMStandards (accuracy 90 / 75 / 60)
  function scoreStds(qs, right) { // -> [{std, c: right, n: graded, pct, level}] ; writing tasks (right null) are not counted
    var by = {}; qs.forEach(function (q, i) { var c = stdNorm(q.std); if (!c || right[i] == null) return; var o = by[c] = by[c] || { std: c, c: 0, n: 0 }; o.n++; if (right[i] === true) o.c++; });
    return Object.keys(by).sort().map(function (c) { var o = by[c]; o.pct = Math.round(100 * o.c / o.n); o.level = stdLevel(o.pct); return o; });
  }

  /* ---------- number items for the math labs (same skills as Math Facts, Fractions, Money, Time, Measurement Lab; made fresh from the seed) ---------- */
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function ri(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
  function fr(n, d) { var g = gcd(Math.abs(n), d) || 1; n /= g; d /= g; return d === 1 ? String(n) : n + '/' + d; }
  function num(x) { return String(Math.round(x * 1000) / 1000); }
  function pickWrong(ans, cands, fmt) { // 3 different wrong choices (formatted strings), padded with near misses
    var w = [], a = fmt(ans); cands.concat([ans + 1, ans - 1, ans + 10, ans * 2, ans + 2, ans - 2, ans + 5]).forEach(function (x) { var f = fmt(x); if (f !== a && w.indexOf(f) < 0 && w.length < 3 && !(ans > 0 && x <= 0)) w.push(f); });
    return w;
  }
  function money(x) { return '$' + (Math.round(x * 100) / 100).toFixed(2).replace(/\.00$/, ''); }
  function numQ(t, ans, cands, why, fmt) { fmt = fmt || num; return { t: t, a: fmt(ans), w: pickWrong(ans, cands, fmt), why: why }; }
  var CONV = [['meters', 'centimeters', 100], ['kilometers', 'meters', 1000], ['kilograms', 'grams', 1000], ['liters', 'milliliters', 1000], ['feet', 'inches', 12], ['yards', 'feet', 3], ['gallons', 'quarts', 4], ['quarts', 'cups', 4], ['pounds', 'ounces', 16], ['hours', 'minutes', 60]];
  var UNITS = [['a paper clip', 'mass', 'grams'], ['a bag of rice', 'mass', 'kilograms'], ['a spoonful of medicine', 'liquid volume', 'milliliters'], ['a bathtub of water', 'liquid volume', 'liters'], ['a pencil', 'length', 'centimeters'], ['a football field', 'length', 'meters'], ['a bike ride to school', 'length', 'kilometers'], ['a feather', 'mass', 'grams'], ['a grape', 'mass', 'grams'], ['a watermelon', 'mass', 'kilograms'], ['a dog', 'mass', 'kilograms'], ['a coin', 'mass', 'grams'], ['a student backpack', 'mass', 'kilograms'], ['a juice box', 'liquid volume', 'milliliters'], ['a fish tank', 'liquid volume', 'liters'], ['a teaspoon of vanilla', 'liquid volume', 'milliliters'], ['a large water jug', 'liquid volume', 'liters'], ['a bucket of water', 'liquid volume', 'liters'], ['a hallway', 'length', 'meters'], ['a crayon', 'length', 'centimeters'], ['the road from Hagåtña to Tumon', 'length', 'kilometers'], ['a classroom door', 'length', 'meters'], ['a bean seed', 'length', 'centimeters'], ['a bowl of soup', 'liquid volume', 'milliliters']];
  var NAMES = ['Kai', 'Lena', 'Joaquin', 'Mika', 'Ana', 'Tano', 'Sina', 'Jun', 'Marta', 'Leo'];
  function nm(r) { return NAMES[ri(r, 0, NAMES.length - 1)]; }
  function pick(r, a) { return a[ri(r, 0, a.length - 1)]; }
  function sing(s) { return s.replace(/s$/, ''); }
  function sq(u) { return function (x) { return num(x) + ' ' + u; }; }
  var SZ = [['centimeters', 'square centimeters'], ['meters', 'square meters'], ['feet', 'square feet'], ['inches', 'square inches']];
  var RATES = [['A printer prints', 'pages', 'minutes'], ['A bike rider travels', 'miles', 'hours'], ['A baker makes', 'rolls', 'hours'], ['A hose fills a tank with', 'gallons', 'minutes'], ['A typist types', 'words', 'minutes'], ['A truck uses', 'gallons of gas', 'hours'], ['A farm stand sells', 'mangoes', 'hours']];
  function rpA3(r) { // 6.RP.A.3: ratio tables, equivalent ratios, unit rates
    var k = ri(r, 0, 5), a, b, m, j, u, c, w, p;
    if (k === 0) { c = pick(r, [['cups of rice', 'cups of water'], ['red beads', 'blue beads'], ['scoops of mix', 'cups of juice'], ['mango trees', 'banana trees']]); a = ri(r, 2, 6); b = ri(r, 2, 9); m = ri(r, 2, 4); j = ri(r, m + 1, m + 5); return numQ('A ratio table shows ' + a + ' ' + c[0] + ' with ' + b + ' ' + c[1] + ', and ' + (a * m) + ' ' + c[0] + ' with ' + (b * m) + ' ' + c[1] + '. How many ' + c[1] + ' go with ' + (a * j) + ' ' + c[0] + '?', b * j, [b + (a * j - a), a * j + b, b * (j - 1), b * j + a], 'Each row is ' + a + ' : ' + b + ' times the same number. ' + (a * j) + ' is ' + a + ' × ' + j + ', so ' + c[1] + ' = ' + b + ' × ' + j + ' = ' + (b * j) + '.'); }
    if (k === 1) { a = ri(r, 2, 9); b = ri(r, 2, 9); if (a === b) b += 1; m = ri(r, 2, 5); return { t: 'Which ratio is equivalent to ' + a + ' : ' + b + '?', a: (a * m) + ' : ' + (b * m), w: [(a + m) + ' : ' + (b + m), (a * m) + ' : ' + b, a + ' : ' + (b * m), b + ' : ' + a], why: 'Multiply both numbers by ' + m + ': ' + a + ' : ' + b + ' = ' + (a * m) + ' : ' + (b * m) + '. Adding the same number to both does not keep the ratio.' }; }
    if (k === 2) { c = pick(r, RATES); u = ri(r, 3, 15); m = ri(r, 2, 9); return numQ(c[0] + ' ' + (u * m) + ' ' + c[1] + ' in ' + m + ' ' + c[2] + '. What is the unit rate in ' + c[1] + ' per ' + sing(c[2]) + '?', u, [m, u * m - m, u + m, u * 2], (u * m) + ' ÷ ' + m + ' = ' + u + ', so ' + u + ' ' + c[1] + ' per ' + sing(c[2]) + '.', function (x) { return num(x) + ' ' + c[1] + ' per ' + sing(c[2]); }); }
    if (k === 3) { c = pick(r, RATES); u = ri(r, 3, 15); m = ri(r, 2, 6); j = ri(r, m + 1, m + 6); return numQ(c[0] + ' ' + (u * m) + ' ' + c[1] + ' in ' + m + ' ' + c[2] + ' at a steady rate. At this rate, how many ' + c[1] + ' in ' + j + ' ' + c[2] + '?', u * j, [u * m + (j - m), u + j, u * m * j, u * (j - 1)], 'Unit rate: ' + (u * m) + ' ÷ ' + m + ' = ' + u + ' per ' + sing(c[2]) + '. Then ' + u + ' × ' + j + ' = ' + (u * j) + '.', function (x) { return num(x) + ' ' + c[1]; }); }
    if (k === 4) { c = pick(r, ['notebooks', 'juice boxes', 'pencil packs', 'rice balls']); var n1 = ri(r, 2, 6), n2 = n1 + ri(r, 1, 4), p1 = ri(r, 2, 6), p2 = ri(r, 2, 6); if (p1 === p2) p2 += 1; var A = n1 + ' ' + c + ' for $' + (n1 * p1), B = n2 + ' ' + c + ' for $' + (n2 * p2); return { t: 'Which is the better buy (the lower price for one)? ' + A + ' or ' + B + '?', a: p1 < p2 ? A : B, w: [p1 < p2 ? B : A, 'They cost the same for one', 'You cannot tell'], why: A + ' is $' + p1 + ' each. ' + B + ' is $' + p2 + ' each. The lower price for one is the better buy.' }; }
    a = ri(r, 1, 7); b = ri(r, 1, 8); if (a === b || gcd(a, b) > 1) { a = 2; b = 3 + ri(r, 0, 2) * 2; } m = ri(r, 2, 6); w = pick(r, [['girls', 'boys'], ['dogs', 'cats'], ['red cars', 'blue cars']]); p = r() < .5;
    return { t: 'A group has ' + (a * m) + ' ' + w[0] + ' and ' + (b * m) + ' ' + w[1] + '. What is the ratio of ' + (p ? w[1] + ' to ' + w[0] : w[0] + ' to ' + w[1]) + ' in simplest form?', a: p ? b + ' : ' + a : a + ' : ' + b, w: [p ? a + ' : ' + b : b + ' : ' + a, p ? (b * m) + ' : ' + (a * m) : (a * m) + ' : ' + (b * m), p ? b + ' : ' + (a + b) : a + ' : ' + (a + b)], why: (a * m) + ' : ' + (b * m) + ' simplifies by dividing both by ' + m + ' to ' + a + ' : ' + b + '. Say the quantities in the order the question asks.' };
  }
  function eeB7(r) { // 6.EE.B.7: x + p = q and px = q from a story (nonnegative numbers)
    var k = ri(r, 0, 3), who = nm(r), p = ri(r, 2, 12), x = ri(r, 2, 12), q, c, e;
    if (k === 0) { q = x + p; c = pick(r, [[who + ' had some stickers. After getting ' + p + ' more, ' + who + ' has ' + q + ' stickers. How many stickers did ' + who + ' have at first?', ' stickers'], ['A box weighs some pounds. A ' + p + '-pound toy is put in, and the box now weighs ' + q + ' pounds. How many pounds did the empty box weigh?', ' pounds'], ['A palm tree grew ' + p + ' feet this year and is now ' + q + ' feet tall. How tall was it before it grew?', ' feet'], [who + ' saved some money, then earned $' + p + ' and now has $' + q + '. How much money did ' + who + ' save before?', '']]); return numQ(c[0], x, [q + p, p, q, q * p], 'Let x be the starting amount. x + ' + p + ' = ' + q + ', so x = ' + q + ' − ' + p + ' = ' + x + '.', function (v) { return (c[1] ? num(v) + c[1] : '$' + num(v)); }); }
    if (k === 1) { q = x * p; c = pick(r, [['Each ticket costs $' + p + '. ' + who + ' spent $' + q + ' on tickets. How many tickets did ' + who + ' buy?', ' tickets'], ['A pack holds ' + p + ' pencils. There are ' + q + ' pencils in all. How many packs are there?', ' packs'], ['Each row has ' + p + ' seats. The room has ' + q + ' seats. How many rows are there?', ' rows'], [who + ' runs ' + p + ' miles each day. ' + who + ' ran ' + q + ' miles in all. How many days did ' + who + ' run?', ' days']]); return numQ(c[0], x, [q - p, q * p, p, x + 1], 'Let x be the number. ' + p + 'x = ' + q + ', so x = ' + q + ' ÷ ' + p + ' = ' + x + '.', function (v) { return num(v) + c[1]; }); }
    if (k === 2) { q = x + p; e = r() < .5; if (e) { q = x * p; } return { t: e ? 'Each bag holds ' + p + ' mangoes. ' + who + ' has ' + q + ' mangoes in all. Let x be the number of bags. Which equation fits the story?' : who + ' had x marbles. A friend gave ' + p + ' more, and now ' + who + ' has ' + q + ' marbles. Which equation fits the story?', a: e ? p + 'x = ' + q : 'x + ' + p + ' = ' + q, w: e ? ['x + ' + p + ' = ' + q, q + 'x = ' + p, 'x − ' + p + ' = ' + q] : [p + 'x = ' + q, 'x − ' + p + ' = ' + q, 'x + ' + q + ' = ' + p], why: e ? 'x bags with ' + p + ' mangoes each is ' + p + ' × x = ' + q + '.' : 'Start with x, add ' + p + ', and the total is ' + q + ': x + ' + p + ' = ' + q + '.' }; }
    e = r() < .5; q = e ? x * p : x + p; return numQ('Which value of x makes ' + (e ? p + 'x = ' + q : 'x + ' + p + ' = ' + q) + ' true?', x, e ? [q - p, q * p, p, x + 1] : [q + p, p, q, x - 1], e ? p + ' × ' + x + ' = ' + q + ', so x = ' + x + '.' : x + ' + ' + p + ' = ' + q + ', so x = ' + x + '.', function (v) { return 'x = ' + num(v); });
  }
  function geoA1(r) { // 6.G.A.1: area of triangles, parallelograms, trapezoids and shapes made of rectangles
    var k = ri(r, 0, 7), z = pick(r, SZ), f = sq(z[1]), b = ri(r, 2, 9) * 2, h = ri(r, 3, 12), a, s, w1, h1, w2, h2;
    if (k === 0) return numQ('A right triangle has legs of ' + b + ' ' + z[0] + ' and ' + h + ' ' + z[0] + '. What is its area?', b * h / 2, [b * h, b + h, (b + h) / 2, b * h / 4], 'The legs are the base and the height: ' + b + ' × ' + h + ' ÷ 2 = ' + (b * h / 2) + ' ' + z[1] + '.', f);
    if (k === 1) { s = h + ri(r, 1, 4); return numQ('A triangle has a base of ' + b + ' ' + z[0] + ' and a height of ' + h + ' ' + z[0] + '. Its slanted side is ' + s + ' ' + z[0] + ' long. What is its area?', b * h / 2, [b * h, b * s / 2, b * s, b + h + s], 'Use the base and the height (not the slanted side): ' + b + ' × ' + h + ' ÷ 2 = ' + (b * h / 2) + ' ' + z[1] + '.', f); }
    if (k === 2) { s = h + ri(r, 1, 4); return numQ('A parallelogram has a base of ' + b + ' ' + z[0] + ', a height of ' + h + ' ' + z[0] + ' and a slanted side of ' + s + ' ' + z[0] + '. What is its area?', b * h, [b * s, b * h / 2, 2 * (b + s), b + h], 'Area = base × height = ' + b + ' × ' + h + ' = ' + (b * h) + ' ' + z[1] + '. The slanted side is not the height.', f); }
    if (k === 3) { a = ri(r, 3, 9); w1 = a + ri(r, 2, 8); h1 = ri(r, 2, 6) * 2; return numQ('A trapezoid has parallel sides of ' + a + ' ' + z[0] + ' and ' + w1 + ' ' + z[0] + ' and a height of ' + h1 + ' ' + z[0] + '. What is its area?', (a + w1) * h1 / 2, [(a + w1) * h1, a * w1, a * h1, (a + w1) / 2 + h1], 'Area = (' + a + ' + ' + w1 + ') × ' + h1 + ' ÷ 2 = ' + ((a + w1) * h1 / 2) + ' ' + z[1] + '.', f); }
    if (k === 4) { w1 = ri(r, 4, 12); h1 = ri(r, 3, 8); w2 = ri(r, 2, 6); h2 = ri(r, 2, 6); return numQ('An L-shaped garden is made of two rectangles. One is ' + w1 + ' ' + z[0] + ' by ' + h1 + ' ' + z[0] + ' and the other is ' + w2 + ' ' + z[0] + ' by ' + h2 + ' ' + z[0] + '. What is the total area?', w1 * h1 + w2 * h2, [(w1 + w2) * (h1 + h2), w1 * h1, 2 * (w1 + h1 + w2 + h2), w1 * h1 + w2 + h2], 'Add the two rectangles: ' + w1 + ' × ' + h1 + ' = ' + (w1 * h1) + ' and ' + w2 + ' × ' + h2 + ' = ' + (w2 * h2) + '. Total ' + (w1 * h1 + w2 * h2) + ' ' + z[1] + '.', f); }
    if (k === 5) { w1 = ri(r, 8, 15); h1 = ri(r, 6, 10); w2 = ri(r, 2, 5); h2 = ri(r, 2, 4); return numQ('A rectangular poster is ' + w1 + ' ' + z[0] + ' by ' + h1 + ' ' + z[0] + '. A rectangle ' + w2 + ' ' + z[0] + ' by ' + h2 + ' ' + z[0] + ' is cut out of one corner. What area is left?', w1 * h1 - w2 * h2, [w1 * h1, w1 * h1 + w2 * h2, w1 * h1 - w2 - h2, w2 * h2], 'Big rectangle ' + (w1 * h1) + ' minus the cut-out ' + (w2 * h2) + ' = ' + (w1 * h1 - w2 * h2) + ' ' + z[1] + '.', f); }
    if (k === 6) return numQ('A triangle has an area of ' + (b * h / 2) + ' ' + z[1] + ' and a base of ' + b + ' ' + z[0] + '. What is its height?', h, [b * h / 2 / b, b * h / 2 - b, b * h, h + 2], 'Area = base × height ÷ 2, so height = 2 × ' + (b * h / 2) + ' ÷ ' + b + ' = ' + h + ' ' + z[0] + '.', function (x) { return num(x) + ' ' + z[0]; });
    a = ri(r, 3, 9); s = ri(r, 2, 8); return numQ('A parallelogram has an area of ' + (a * s) + ' ' + z[1] + ' and a base of ' + a + ' ' + z[0] + '. What is its height?', s, [a * s - a, a * s * a, a + s, s * 2], 'Area = base × height, so height = ' + (a * s) + ' ÷ ' + a + ' = ' + s + ' ' + z[0] + '.', function (x) { return num(x) + ' ' + z[0]; });
  }
  var REASON = [['a pencil', '18 centimeters', ['18 meters', '18 kilometers', '180 meters']], ['a classroom door', '2 meters', ['2 centimeters', '2 kilometers', '20 meters']], ['the walk to the next village', '3 kilometers', ['3 meters', '3 centimeters', '30 meters']], ['a mug of hot chocolate', '250 milliliters', ['250 liters', '25 liters', '2 liters']], ['a bathtub of water', '150 liters', ['150 milliliters', '15 milliliters', '1 milliliter']], ['a grape', '5 grams', ['5 kilograms', '50 kilograms', '500 kilograms']], ['a bag of sugar', '2 kilograms', ['2 grams', '20 grams', '200 kilograms']], ['a bowling ball', '6 kilograms', ['6 grams', '60 grams', '600 kilograms']], ['a kitchen sink full of water', '10 liters', ['10 milliliters', '1 milliliter', '1000 liters']], ['a spoonful of cough medicine', '5 milliliters', ['5 liters', '50 liters', '500 liters']], ['a classroom whiteboard', '3 meters', ['3 centimeters', '3 kilometers', '30 meters']], ['a school bus ride across the island', '40 kilometers', ['40 meters', '40 centimeters', '4 centimeters']]];

  var MATH = {
    '3.OA.C.7': function (r) { var a = ri(r, 2, 9), b = ri(r, 2, 9), p = a * b; return r() < .5 ? numQ('What is ' + a + ' × ' + b + '?', p, [p + a, p - b, (a + 1) * b, a * (b - 1)], a + ' × ' + b + ' = ' + p + '.') : numQ('What is ' + p + ' ÷ ' + a + '?', b, [b + 1, b - 1, a, p - a], p + ' ÷ ' + a + ' = ' + b + ' because ' + a + ' × ' + b + ' = ' + p + '.'); },
    '7.NS.A.1': function (r) { var a = ri(r, -12, 12), b = ri(r, 1, 12), op = r() < .5; var v = op ? a + b : a - b, t = op ? a + ' + ' + (b) : a + ' − ' + b; return numQ('What is ' + t.replace(/\+ -/, '+ −') + '?', v, [-v, a + b + (op ? 0 : 2 * b), Math.abs(a) - b, v + 2], t + ' = ' + v + '. Use a number line: move right to add, left to subtract.', function (x) { return String(x).replace('-', '−'); }); },
    '7.NS.A.2': function (r) { var a = ri(r, -9, 9) || 3, b = ri(r, 2, 9) * (r() < .5 ? -1 : 1), mul = r() < .6, p = a * b; if (!mul) { return numQ('What is ' + p + ' ÷ ' + a + '?'.replace('-', '−'), b, [-b, b + 1, p - a, a], 'Same signs make a positive answer; different signs make a negative one.', function (x) { return String(x).replace('-', '−'); }); } return numQ('What is ' + (a < 0 ? '(' + a + ')' : a) + ' × ' + (b < 0 ? '(' + b + ')' : b) + '?', p, [-p, a + b, p + a, p - b], 'Same signs make a positive product; different signs make a negative one.', function (x) { return String(x).replace('-', '−'); }); },
    '4.NF.A.1': function (r) { var d = ri(r, 2, 10), n = ri(r, 1, d - 1), k = ri(r, 2, 5), t = ri(r, 0, 4), who = nm(r), f = function (x) { return String(x); }, e = (n * k) + '/' + (d * k); if (t === 1) return numQ(n + '/' + d + ' = ? / ' + (d * k) + '. What number goes in the place of the ?', n * k, [n + k, n, d * k, n * k + 1], 'The bottom was multiplied by ' + k + ' (' + d + ' × ' + k + ' = ' + (d * k) + '), so multiply the top by ' + k + ' too: ' + n + ' × ' + k + ' = ' + (n * k) + '.'); if (t === 2) { var g = gcd(n, d); if (g > 1) { n /= g; d /= g; } e = (n * k) + '/' + (d * k); return numQ('Which fraction is equal to ' + e + '?', n + '/' + d, [(n * k - k) + '/' + (d * k - k), n + '/' + (d * k), (n * k) + '/' + d].filter(function (x) { return x !== n + '/' + d; }), 'Divide the top and bottom by ' + k + ': ' + e + ' = ' + n + '/' + d + '.', f); } if (t === 3) return { t: 'Which fraction is NOT equal to ' + n + '/' + d + '?', a: (n + k) + '/' + (d + k), w: [(n * 2) + '/' + (d * 2), (n * 3) + '/' + (d * 3), (n * k) + '/' + (d * k)].filter(function (x, i, a) { return a.indexOf(x) === i; }).concat([(n * 4) + '/' + (d * 4), (n * 5) + '/' + (d * 5)]).slice(0, 3), why: 'Equal fractions come from multiplying the top and bottom by the same number. Adding ' + k + ' to both does not keep it equal.' }; if (t === 4) return numQ(who + ' ate ' + n + '/' + d + ' of a pizza cut into ' + d + ' equal slices. Then every slice was cut into ' + k + ' smaller pieces. What fraction of the pizza did ' + who + ' eat, counted in the small pieces?', (n * k) + '/' + (d * k), [(n + k) + '/' + (d + k), (n * k) + '/' + d, n + '/' + (d * k)], 'Each slice is now ' + k + ' pieces: ' + n + '/' + d + ' = ' + e + '.', f); return numQ('Which fraction is equal to ' + n + '/' + d + '?', e, [(n + k) + '/' + (d + k), (n * k) + '/' + d, n + '/' + (d * k)], 'Multiply the top and bottom by ' + k + ': ' + n + '/' + d + ' = ' + e + '.', f); },
    '4.NF.A.2': function (r) { var d1 = ri(r, 3, 9), d2 = ri(r, 3, 9), n1 = ri(r, 1, d1 - 1), n2 = ri(r, 1, d2 - 1); if (d1 === d2 || n1 * d2 === n2 * d1) { d2 = d1 + 1; n2 = ri(r, 1, d2 - 1); if (n1 * d2 === n2 * d1) n2 = n2 === 1 ? 2 : n2 - 1; } var big = n1 * d2 > n2 * d1 ? n1 + '/' + d1 : n2 + '/' + d2; return { t: 'Which fraction is greater: ' + n1 + '/' + d1 + ' or ' + n2 + '/' + d2 + '?', a: big, w: [n1 * d2 > n2 * d1 ? n2 + '/' + d2 : n1 + '/' + d1, 'They are equal', 'You cannot tell'], why: 'Use common denominators: ' + n1 + '/' + d1 + ' = ' + (n1 * d2) + '/' + (d1 * d2) + ' and ' + n2 + '/' + d2 + ' = ' + (n2 * d1) + '/' + (d1 * d2) + '.' }; },
    '5.NF.A.1': function (r) { var d1 = ri(r, 2, 6), d2 = ri(r, 2, 6); if (d1 === d2) d2 = d1 + 1; var n1 = ri(r, 1, d1 - 1), n2 = ri(r, 1, d2 - 1), top = n1 * d2 + n2 * d1, bot = d1 * d2; return { t: 'What is ' + n1 + '/' + d1 + ' + ' + n2 + '/' + d2 + '? (simplest form)', a: fr(top, bot), w: [fr(n1 + n2, d1 + d2), fr(n1 + n2, d1 * d2), fr(top + 1, bot)].filter(function (x, i, a) { return x !== fr(top, bot) && a.indexOf(x) === i; }).concat(['1']).slice(0, 3), why: 'Use the common denominator ' + bot + ': ' + (n1 * d2) + '/' + bot + ' + ' + (n2 * d1) + '/' + bot + ' = ' + fr(top, bot) + '.' }; },
    '5.NF.B.4': function (r) { var d = ri(r, 2, 6), n = ri(r, 1, d - 1), w = ri(r, 2, 9) * d / gcd(d, 1); w = d * ri(r, 1, 4); return { t: 'What is ' + n + '/' + d + ' × ' + w + '?', a: fr(n * w, d), w: [fr(n + w, d), String(n * w), fr(n * w, d * d)].filter(function (x) { return x !== fr(n * w, d); }).concat([String(w / d)]).slice(0, 3), why: n + '/' + d + ' of ' + w + ': ' + w + ' ÷ ' + d + ' = ' + (w / d) + ', then × ' + n + ' = ' + fr(n * w, d) + '.' }; },
    '6.NS.A.1': function (r) { var d = ri(r, 2, 8), n = ri(r, 1, d - 1), d2 = ri(r, 2, 6), n2 = 1, top = n * d2, bot = d * n2; return { t: 'What is ' + n + '/' + d + ' ÷ ' + n2 + '/' + d2 + '?', a: fr(top, bot), w: [fr(n * n2, d * d2), fr(d * n2, n * d2), fr(n + d2, d + n2)].filter(function (x) { return x !== fr(top, bot); }).concat(['1']).slice(0, 3), why: 'Keep, change, flip: ' + n + '/' + d + ' × ' + d2 + '/' + n2 + ' = ' + fr(top, bot) + '.' }; },
    '6.NS.B.3': function (r) { var t = ri(r, 0, 2), a = ri(r, 11, 99) / 10, b = ri(r, 11, 99) / 10; if (t === 0) return numQ('What is ' + a + ' + ' + b + '?', Math.round((a + b) * 10) / 10, [a + b + 1, a + b - 1, a + b + .1, (a + b) / 10]); if (t === 1) { var c = ri(r, 2, 9) / 10; return numQ('What is ' + a + ' × ' + c + '?', Math.round(a * c * 100) / 100, [a * c * 10, a * c / 10, a + c, a * c + .1]); } var q = ri(r, 2, 9), d = ri(r, 2, 9) / 10, p = Math.round(q * d * 100) / 100; return numQ('What is ' + p + ' ÷ ' + d + '?', q, [q * 10, q / 10, q + 1, p / 10]); },
    '6.NS.B.4': function (r) { var a = ri(r, 2, 9) * ri(r, 2, 4), b = ri(r, 2, 9) * ri(r, 2, 4); if (a === b) b += 6; var g = gcd(a, b), l = a * b / g, isG = r() < .5; return isG ? numQ('What is the greatest common factor (GCF) of ' + a + ' and ' + b + '?', g, [a * b / g, g * 2, 1, Math.min(a, b)], 'The biggest number that divides both ' + a + ' and ' + b + ' is ' + g + '.') : numQ('What is the least common multiple (LCM) of ' + a + ' and ' + b + '?', l, [a * b, g, a + b, l * 2], 'The smallest number both ' + a + ' and ' + b + ' go into is ' + l + '.'); },
    '6.RP.A.3.b': function (r) { var q = ri(r, 4, 24), up = ri(r, 2, 9) * 5 / 10, cost = Math.round(q * up * 100) / 100, r2 = Math.round(cost / q * 100) / 100; return numQ('A ' + q + '-ounce box costs $' + cost.toFixed(2) + '. What is the price per ounce?', r2, [q / cost, cost - q, r2 * 10, r2 + .5], '$' + cost.toFixed(2) + ' ÷ ' + q + ' ounces = $' + r2.toFixed(2) + ' per ounce.', function (x) { return '$' + (Math.round(x * 100) / 100).toFixed(2); }); },
    '6.RP.A.3.c': function (r) { var p = ri(r, 1, 9) * 5, w = ri(r, 2, 16) * 10, v = w * p / 100; return r() < .5 ? numQ('What is ' + p + '% of ' + w + '?', v, [w - v, v * 10, p + w, v / 10], p + '% of ' + w + ' = ' + p + '/100 × ' + w + ' = ' + v + '.') : numQ('A $' + w + ' shirt is ' + p + '% off. What is the sale price?', w - v, [v, w + v, w - p, w - v / 10], 'Discount: $' + v + '. Sale price: $' + w + ' − $' + v + ' = $' + (w - v) + '.', money); },
    '6.RP.A.3.d': function (r) { var c = CONV[ri(r, 0, 6)], n = ri(r, 2, 9), v = n * c[2]; return numQ('How many ' + c[1] + ' are in ' + n + ' ' + c[0] + '?', v, [n / c[2], v * 10, v / 10, n + c[2]], '1 ' + c[0].replace(/s$/, '') + ' = ' + c[2] + ' ' + c[1] + ', so ' + n + ' × ' + c[2] + ' = ' + v + '.'); },
    '5.MD.A.1': function (r) { var c = CONV[ri(r, 4, 9)], n = ri(r, 2, 8), v = n * c[2]; return numQ('How many ' + c[1] + ' are in ' + n + ' ' + c[0] + '?', v, [v / 2, n + c[2], v * 2, n * (c[2] - 1)], '1 ' + c[0].replace(/s$/, '') + ' = ' + c[2] + ' ' + c[1] + ', so ' + n + ' × ' + c[2] + ' = ' + v + '.'); },
    '2.MD.C.8': function (r) { var q = ri(r, 1, 3), d = ri(r, 1, 3), n = ri(r, 0, 2), p = ri(r, 1, 4), v = q * 25 + d * 10 + n * 5 + p; return numQ('You have ' + q + ' quarter' + (q > 1 ? 's' : '') + ', ' + d + ' dime' + (d > 1 ? 's' : '') + (n ? ', ' + n + ' nickel' + (n > 1 ? 's' : '') : '') + ' and ' + p + ' penn' + (p > 1 ? 'ies' : 'y') + '. How much money is that?', v, [v + 5, v - 10, v + 15, q * 25 + d * 10 + p], 'Quarters ' + (q * 25) + '¢ + dimes ' + (d * 10) + '¢' + (n ? ' + nickels ' + (n * 5) + '¢' : '') + ' + pennies ' + p + '¢ = ' + v + '¢.', function (x) { return x + '¢'; }); },
    '3.MD.A.1': function (r) { var h = ri(r, 1, 11), m = ri(r, 0, 11) * 5, add = ri(r, 25, 140), end = h * 60 + m + add, fmt = function (t) { var hh = Math.floor(t / 60) % 12 || 12, mm = t % 60; return hh + ':' + (mm < 10 ? '0' : '') + mm; }; return numQ('An activity starts at ' + fmt(h * 60 + m) + ' and ends at ' + fmt(end) + '. How many minutes does it last?', add, [add + 10, add - 5, add + 60, add - 10], 'Count from ' + fmt(h * 60 + m) + ' to ' + fmt(end) + ': ' + add + ' minutes.', function (x) { return x + ' minutes'; }); },
    '3.MD.A.2': function (r) { var t = ri(r, 0, 2), u, c, a, b, who = nm(r), pool;
      if (t === 1) { u = pick(r, REASON); return { t: 'Which is the most reasonable measure for ' + u[0] + '?', a: u[1], w: u[2], why: u[1] + ' is a sensible size for ' + u[0] + '. The other choices have the wrong unit or are far too big or too small.' }; }
      if (t === 2) { c = pick(r, [['liters', 'pours', 'tank'], ['milliliters', 'pours', 'cup'], ['kilograms', 'packs', 'box'], ['grams', 'adds', 'bowl']]); a = ri(r, 12, 90); b = ri(r, 3, 9); if (r() < .5) return numQ(who + ' ' + c[1] + ' ' + a + ' ' + c[0] + ' into a ' + c[2] + ', then ' + b + ' more ' + c[0] + '. How many ' + c[0] + ' are in the ' + c[2] + ' now?', a + b, [a - b, a * b, a + b + 10, b], a + ' + ' + b + ' = ' + (a + b) + ' ' + c[0] + '.', function (x) { return num(x) + ' ' + c[0]; }); var n = ri(r, 2, 9); return numQ('Each container holds ' + b + ' ' + c[0] + '. How many ' + c[0] + ' do ' + n + ' containers hold?', b * n, [b + n, b * n + b, b * n - n, b * n * 10], b + ' × ' + n + ' = ' + (b * n) + ' ' + c[0] + '.', function (x) { return num(x) + ' ' + c[0]; }); }
      u = UNITS[ri(r, 0, UNITS.length - 1)]; pool = { mass: ['grams', 'kilograms', 'milliliters', 'meters'], 'liquid volume': ['milliliters', 'liters', 'grams', 'kilometers'], length: ['centimeters', 'meters', 'kilometers', 'grams'] }[u[1]]; return { t: 'Which unit is best for measuring the ' + u[1] + ' of ' + u[0] + '?', a: u[2], w: pool.filter(function (x) { return x !== u[2]; }).slice(0, 3), why: u[0].replace(/^a /, 'A ').replace(/^the /, 'The ') + ' is best measured in ' + u[2] + '.' }; },
    '4.MD.A.2': function (r) { var s = ri(r, 3, 12) * 5, h = ri(r, 2, 6), d = s * h; return numQ('A bus travels ' + d + ' km at a steady ' + s + ' km per hour. How many hours does the trip take?', h, [h + 1, h - 1, d - s, s / h], d + ' ÷ ' + s + ' = ' + h + ' hours.', function (x) { return x + (x === 1 ? ' hour' : ' hours'); }); },
    '6.RP.A.3': rpA3,
    '6.EE.B.7': eeB7,
    '6.G.A.1': geoA1
  };
  function mathItems(std, n, seed) { // up to n different questions for one math standard
    var g = MATH[std]; if (!g) return []; var r = rng(seed || 1), out = [], seen = {}, guard = 0;
    while (out.length < n && guard++ < n * 6) {
      var x = g(r); if (!x || seen[x.t] || x.w.length < 3) continue; seen[x.t] = 1;
      var o = opts(x.a, x.w, 4, r); if (o.choices.length < 4 || uniq(o.choices).length < 4) continue;
      x.t = x.t.replace(/(^|[ (])-(\d)/g, '$1−$2'); out.push({ type: 'mc', t: x.t, choices: o.choices, k: o.k, why: x.why || '', src: 'math', sub: 'gen', lvl: 2, std: std });
    }
    return out;
  }
  function hasSource(std) { // can this standard be built from the labs' own content?
    if (MATH[std]) return true;
    var any = false; Object.keys(D.tests).forEach(function (k) { if (D.tests[k].qs.some(function (q) { return stdNorm(q.std) === std; })) any = true; });
    return any || ['L.6.1', 'L.6.2', 'L.6.2.b', 'L.6.3', 'L.6.4', 'L.6.4.a', 'L.6.4.b', 'L.6.6'].indexOf(std) >= 0 || !!(D.std || {})[std];
  }
  /* the standards bank (D.std) as Quiz Lab questions: only mc, tf and short with exact answers, the types the server grades (match, sort and keyword items stay in the Arcade).
     Items are dealt in turn to the front and the back, so a quiz (taken from the front) and a test (from the back) share as few questions as the pool allows.
     Passage questions carry the title and passage in q.passage and their place in the passage in q.pn. */
  function stdBankQs(code) {
    var b = (D.std || {})[code], front = [], back = [], n = 0; if (!b) return [];
    ['m1', 'm2', 'm3'].forEach(function (m) {
      (m === 'm3' ? (b.m3 ? b.m3.items : []) : (b[m] || [])).forEach(function (it, i) {
        var ty = it.ty || 'mc'; if (['mc', 'tf', 'short'].indexOf(ty) < 0 || it.kw || (ty === 'short' && !(it.k && it.k.length))) return;
        var q = { type: ty, t: it.t, k: ty === 'short' ? it.k.slice() : ty === 'tf' ? !!it.k : it.k, why: it.why || '', std: code, lvl: it.lv, src: 'std', sub: m };
        if (ty === 'mc') q.choices = it.c.slice();
        if (m === 'm3') { q.passage = (b.m3.title ? b.m3.title + '\n' : '') + b.m3.passage; q.pn = i; }
        (n++ % 2 ? back : front).push(q);
      });
    });
    return front.concat(back.reverse());
  }
  /* ---------- the bench (qstd-src/<code>.json "bench" + "benchPass", format in qstd-src/SCHEMA.md): Quiz Lab and Test Lab only, the Arcade keeps m1 to m3 ----------
     Each item becomes a type the server already grades (quizRight_) plus display hints (ui, s, marks, say) that carry no answer:
     tap = mc (or multi) whose choices are the words of s · place = multi whose choices are every (gap, mark) pair, gap first: choice g * marks.length + m
     blank = mc on the sentence s with one ____ · listen = mc + say. q.set ('q' quiz half, 't' test half) and q.bid (item id) let 🔁 swap find a match. */
  var MARKN = { ',': 'comma', '(': 'opening parenthesis', ')': 'closing parenthesis', '—': 'dash', '–': 'dash', '-': 'hyphen', '.': 'period', '?': 'question mark', '!': 'exclamation point', ';': 'semicolon', ':': 'colon', '"': 'quotation mark', '“': 'opening quotation mark', '”': 'closing quotation mark', "'": 'apostrophe', '’': 'apostrophe' };
  function markName(m) { return MARKN[m] || m; }
  function gapName(w, g) { return g ? 'after ' + w[g - 1] : 'before ' + w[0]; } // w = s.split(' ')
  function markSide(m, nq) { return /^[([{“‘]$/.test(m) || (m === '"' && nq % 2 === 0) ? 'open' : /^[—–\-'’]$/.test(m) ? 'join' : 'close'; } // open sticks to the next word, join to both, close to the one before; nq = straight quotes before this one
  function placeText(s, marks, pairs) { // the sentence with marks put in the gaps: pairs [[mark index, gap]]
    var w = s.split(' '), at = {}, out = '', nq = 0; pairs.forEach(function (p) { at[p[1]] = marks[p[0]]; });
    for (var g = 0; g <= w.length; g++) {
      var m = at[g], sp = g && g < w.length ? ' ' : '', side = m == null ? '' : markSide(m, m === '"' ? nq++ : 0);
      out += m == null ? sp : side === 'join' ? m : side === 'open' ? sp + m : m + sp;
      if (g < w.length) out += w[g];
    }
    return out;
  }
  function benchQ(code, it, i) {
    var b = D.std[code], ty = it.ty || 'mc', q = { type: ty, t: it.t, why: it.why || '', std: code, lvl: it.lv, src: 'std', sub: 'bench', set: it.set, bid: it.id }, kk = function (k) { return Array.isArray(k) ? k.slice() : k; };
    if (it.ui === 'tap') { q.type = ty === 'multi' ? 'multi' : 'mc'; q.ui = 'tap'; q.s = it.s; q.choices = it.s.split(' '); q.k = kk(it.k); }
    else if (it.ui === 'place') {
      var M = it.marks.length, n = it.s.split(' ').length; q.type = 'multi'; q.ui = 'place'; q.s = it.s; q.marks = it.marks.slice(); q.choices = [];
      for (var g = 0; g <= n; g++) it.marks.forEach(function (m) { q.choices.push(m + ' ' + g); }); // short labels: every screen shows the sentence instead
      q.k = it.k.map(function (p) { return p[1] * M + p[0]; });
    } else {
      if (ty === 'tf') q.k = !!it.k; else if (ty === 'short') q.k = it.k.slice(); else { q.choices = it.c.slice(); q.k = kk(it.k); }
      if (it.ui === 'blank') { q.ui = 'blank'; q.s = it.s; }
      if (it.say) q.say = it.say;
    }
    var p = it.pass && (b.benchPass || {})[it.pass]; if (p) { q.passage = (p.title ? p.title + '\n' : '') + p.passage; q.pn = i; }
    return q;
  }
  function hasBench(code) { var b = (D.std || {})[code]; return !!(b && ((b.bench && b.bench.length) || b.nb)); } // nb: the bench is on the server, loadStd() fetches it
  function benchIn(code) { var b = (D.std || {})[code]; return !!(b && b.bench && b.bench.length); }
  function spread(a, key) { var by = {}, ks = [], out = []; a.forEach(function (x) { var k = key(x); if (!by[k]) { by[k] = []; ks.push(k); } by[k].push(x); }); for (var i = 0; out.length < a.length; i++) ks.forEach(function (k) { if (by[k][i]) out.push(by[k][i]); }); return out; } // round robin over the keys, in first-seen order
  /* a standard with a bench builds from it ONLY: a quiz from set q, a test from set t. The seed picks o.n of them: levels and kinds taken in turn, a passage's questions as one block in order
     (a block too big for what is left waits until the singles run out). Then the rest of that set, then the other set, so a build that asks for more than the set holds takes the other set last. */
  function benchPool(code, o) {
    if (!benchIn(code)) return []; // not fetched yet: callers run loadStd() first
    var r = rng((o.seed || 1) + hash(code + ' bench')), all = D.std[code].bench.map(function (it, i) { return benchQ(code, it, i); }), n = o.n || 10, mine = o.test ? 't' : 'q';
    var deal = function (set) {
      var units = [], pass = {}, singles = [];
      all.forEach(function (q) { if (q.set !== set) return; if (!q.passage) singles.push(q); else if (pass[q.passage]) pass[q.passage].push(q); else units.push(pass[q.passage] = [q]); });
      var line = spread(spread(shuf(singles, r), function (q) { return q.ui || q.type; }), function (q) { return q.lvl; }).map(function (q) { return [q]; });
      units.forEach(function (u) { line.splice(Math.floor(r() * (line.length + 1)), 0, u); });
      return line;
    };
    var line = deal(mine), out = [], wait = [], need = n;
    line.forEach(function (u) { if (u.length <= need) { out = out.concat(u); need -= u.length; } else wait.push(u); });
    wait.forEach(function (u) { out = out.concat(u); }); // a short set: the cut falls inside a block, so the block still sits together and in order
    deal(mine === 'q' ? 't' : 'q').forEach(function (u) { out = out.concat(u); });
    return out;
  }
  function benchSwap(code, bid, used) { // 🔁: an unused question of the same set, same level first; a passage question only for another of its passage, a single only for a single
    var B = benchIn(code) ? D.std[code].bench : [], me = B.filter(function (x) { return x.id === bid; })[0]; if (!me) return null;
    var c = B.filter(function (x) { return x.set === me.set && (x.pass || '') === (me.pass || '') && used.indexOf(x.id) < 0; }), same = c.filter(function (x) { return x.lv === me.lv; }), L = same.length ? same : c;
    if (!L.length) return null; var it = L[Math.floor(Math.random() * L.length)]; return benchQ(code, it, B.indexOf(it));
  }
  /* every question the labs can make for ONE standard: week lists (vocab, word parts, grammar rules), grade-6 pretest/posttest items, and generated math items.
     o: { seed, weeks: [..] (default every week), n } -> shuffled list, no repeated question text, each tagged std */
  var WKC = {};
  function forStd(std, o) {
    o = o || {}; if (hasBench(std)) return benchPool(std, o);
    var seed = o.seed || 1, r = rng(seed + hash(std)), pool = [], seen = {}, wks = o.weeks && o.weeks.length ? o.weeks : allWeeks();
    wks.forEach(function (n) { (WKC[n] = WKC[n] || candidates(n)).forEach(function (q) { if (q.type !== 'write' && stdsOf(q).indexOf(std) >= 0) pool.push(q); }); });
    var lab = shuf(pool, r);
    var tests = []; Object.keys(D.tests).forEach(function (k) { testQs(k, 1).forEach(function (q) { if (stdNorm(q.std) === std) tests.push(q); }); });
    var m = MATH[std] ? mathItems(std, Math.max(o.n || 10, 12) * 2, seed) : [];
    var all = m.length ? m.concat(shuf(tests, r)) : lab.concat(shuf(tests, r));
    // lab content first, but mix the pretest items in so a test is not only word lists
    if (!m.length && tests.length) { var k = Math.max(1, Math.round((o.n || 10) / 4)); all = lab.slice(0, Math.max(0, (o.n || 10) - k)).concat(shuf(tests, r).slice(0, k), lab.slice(Math.max(0, (o.n || 10) - k))); }
    var out = []; all.forEach(function (q) { if (seen[q.t]) return; seen[q.t] = 1; out.push(Object.assign({}, JSON.parse(JSON.stringify(q)), { std: std })); });
    // standards bank: the whole pool when the labs have nothing, a top-up when they have fewer than o.n; o.test takes it from the other end.
    // The part that fills o.n comes first, in bank order (m1, m2, then the passage questions in passage order), so it can be sliced off as one quiz.
    var need = (o.n || 10) - out.length;
    if (need > 0) {
      var bk = stdBankQs(std).filter(function (q) { return !seen[q.t]; }), inOrder = function (a) { return a.sort(function (x, y) { return x.sub < y.sub ? -1 : x.sub > y.sub ? 1 : (x.pn || 0) - (y.pn || 0); }); };
      if (o.test) bk.reverse();
      out = out.concat(inOrder(bk.slice(0, need)), inOrder(bk.slice(need)));
    }
    return out;
  }

  /* ---------- turn a bank into one quiz ---------- */
  function applyMods(q, mods, r, wkWords) {
    q = JSON.parse(JSON.stringify(q));
    if (q.choices && mods.choices && q.choices.length > mods.choices && q.type === 'mc') { // drop wrong choices until the right count is left
      var keep = [], wrong = [];
      q.choices.forEach(function (c, i) { if (i === q.k) keep.push(i); else wrong.push(i); });
      var pick = shuf(wrong, r).slice(0, mods.choices - 1), idx = keep.concat(pick).sort(function (a, b) { return a - b; });
      q.k = idx.indexOf(q.k); q.choices = idx.map(function (i) { return q.choices[i]; });
    }
    if (mods.bank && (q.sub === 'cloze' || q.sub === 'type') && q.wbw && wkWords) q.wb = wkWords.filter(function (x) { return !clash(q.wbw, x); });
    if (mods.frames && q.type === 'write') q.t = q.t + '\nSentence starter: ' + q.frame;
    return q;
  }
  function defaultCounts(n, review) {
    var v = Math.round(n * 0.33), m = Math.round(n * 0.22), wr = n >= 10 ? 1 : 0, g = n - v - m - wr;
    return { vocab: v, morph: m, gram: g, write: wr };
  }
  function build(o) {
    o = o || {};
    var lv = o.level && LEVELS[o.level] ? LEVELS[o.level] : null, seed = o.seed || Math.floor(Math.random() * 1e6) + 1, r = rng(seed);
    var weeks = o.weeks && o.weeks.length ? o.weeks : [curWeek()], n = o.n || (lv ? lv.n : 12);
    var mods = Object.assign({}, lv ? { choices: lv.choices, bank: lv.bank, simple: lv.simple, read: lv.read, time: lv.time, frames: lv.frames } : {}, o.mods || {});
    var counts = o.counts || defaultCounts(n), srcs = o.src || ['vocab', 'morph', 'gram', 'write'];
    var chosen = [], seen = {};
    srcs.forEach(function (src) {
      var want = counts[src] != null ? counts[src] : 0; if (!want) return;
      var pool = [];
      weeks.forEach(function (wk) { candidates(wk, { simple: mods.simple, salt: String(seed % 3) }).forEach(function (q) { if (q.src === src && q.type !== (o.noWrite ? 'write' : '#') && (!lv || q.lvl <= lv.maxLvl || (lv.short && q.type === 'short') || (src === 'write' && q.type === 'write'))) pool.push(q); }); });
      if (o.writeTasks === false) pool = pool.filter(function (q) { return q.type !== 'write'; });
      if (src === 'write' && o.writeOnly === 'task') pool = pool.filter(function (q) { return q.type === 'write'; });
      // spread across the question kinds: shuffle, then take round-robin by sub-kind
      var by = {}; shuf(pool, r).forEach(function (q) { (by[q.sub] = by[q.sub] || []).push(q); });
      var subs = shuf(Object.keys(by), r), got = 0, guard = 0;
      while (got < want && guard++ < 400) {
        var any = false;
        for (var i = 0; i < subs.length && got < want; i++) { var q = by[subs[i]].shift(); if (!q) continue; any = true; var key = q.t; if (seen[key]) continue; seen[key] = 1; chosen.push(q); got++; }
        if (!any) break;
      }
    });
    var wk0 = weeks[0], words = uniq(W(wk0).v.map(function (v) { return v[0]; }).concat(W(wk0).mw.map(function (x) { return x[0]; }))), r2 = rng(seed + 11);
    var qs = chosen.map(function (q) { return applyMods(q, mods, r2, shuf(words, r2)); });
    // D: also a short-answer version of one vocabulary question and one spiral review item from the week before
    var title = (o.title || ('Week ' + (weeks.length > 1 ? weeks[0] + '–' + weeks[weeks.length - 1] : wk0) + ' quiz')) + (lv ? ' · ' + o.level + ' ' + lv.name : '');
    return { title: title, seed: seed, weeks: weeks, level: o.level || '', mods: mods, time: Math.round((o.time != null ? o.time : 10) * (mods.time || 1)), qs: qs };
  }

  /* ---------- pretests and posttests (with standards) ---------- */
  function testQs(key, version) { // version 1 = original order; 2 and 3 shuffle inside each part, like the printed versions
    var t = D.tests[key]; if (!t) return null;
    var r = rng(hash(key) + (version || 1) * 7919), parts = { A: [], B: [], C: [], D: [] };
    t.qs.forEach(function (q) { parts[q.part].push(q); });
    var list = [];
    'ABCD'.split('').forEach(function (p) { list = list.concat(version > 1 ? shuf(parts[p], r) : parts[p]); });
    return list.map(function (q) {
      var ch = q.ch.slice(), k = q.k;
      if (version > 1) { var idx = shuf(ch.map(function (_, i) { return i; }), r); ch = idx.map(function (i) { return q.ch[i]; }); k = idx.indexOf(q.k); }
      return { type: 'mc', t: q.t, choices: ch, k: k, why: '', src: key.slice(0, 3) === 'pre' ? 'pre' : 'post', std: q.std, part: q.part, skill: q.skill, strand: q.strand, lvl: 'ABCD'.indexOf(q.part) + 1 };
    });
  }
  function placement(key, version) {
    var t = D.tests[key]; if (!t) return null;
    return { title: t.t + (version > 1 ? ' · Version ' + version : ''), kind: 'placement', grade: t.grade, mode: 'test', time: 0, qs: testQs(key, version || 1), seed: version || 1 };
  }

  /* ---------- standards bank (Test Lab) ---------- */
  function standards() {
    var m = {};
    Object.keys(D.tests).forEach(function (k) { D.tests[k].qs.forEach(function (q) { var s = m[q.std] = m[q.std] || { std: q.std, skill: q.skill, strand: q.strand, n: 0, grades: {} }; s.n++; s.grades[D.tests[k].grade] = 1; }); });
    return Object.keys(m).sort().map(function (k) { return m[k]; });
  }
  function byStd(stds, o) {
    o = o || {}; var r = rng(o.seed || 1), pool = [];
    Object.keys(D.tests).forEach(function (k) {
      if (o.grade && D.tests[k].grade !== o.grade) return;
      testQs(k, 1).forEach(function (q) { if (stds.indexOf(q.std) >= 0) pool.push(q); });
    });
    var skills = uniq(stds.map(function (s) { return D.skillOf[s]; }));
    if (o.extra !== false) allWeeks().forEach(function (n) { candidates(n).forEach(function (q) { if (q.type !== 'write' && skills.indexOf(q.skill) >= 0 && q.src === 'gram') { q.extra = true; pool.push(q); } }); });
    if (o.level) pool = pool.filter(function (q) { return !q.part || 'ABCD'.indexOf(q.part) + 1 <= Math.max(1, 'ABCD'.indexOf(o.level) + 1 + (o.grade ? 0 : 0)) + 1; });
    return shuf(pool, r);
  }

  /* ---------- rubric ---------- */
  var RUBRIC_LV = ['Beginning (1)', 'Developing (2)', 'Proficient (3)', 'Excellent (4)'];
  function rubric(o) {
    o = o || {}; var focus = o.focus || 'the week\'s grammar rule', ev = o.kind === 'argument';
    return [
      { n: 'Answers the prompt', d: ['Little connection to the prompt.', 'Partly answers the prompt; some parts are off topic.', 'Clearly answers the prompt.', 'Answers every part of the prompt with a fresh, thoughtful idea.'] },
      { n: ev ? 'Evidence and reasons' : 'Details', d: ['No details or evidence.', 'One weak detail.', 'Two or more relevant details' + (ev ? ' from the text' : '') + '.', 'Specific, well-chosen details that explain the idea.'] },
      { n: 'Organization', d: ['Hard to follow.', 'Some order; missing a start or an ending.', 'Clear start, middle and end.', 'Strong start, smooth transitions, satisfying ending.'] },
      { n: 'Conventions (' + focus + ')', d: ['Many errors make it hard to read.', 'Several errors; the skill is used once or twice.', 'Few errors; the skill is used correctly.', 'Nearly error-free; the skill is used correctly and on purpose.'] }
    ];
  }

  /* ---------- Arcade pool: question + answer pairs for any game ---------- */
  // lv = difficulty: 1 definitions and word parts, 2 "which word means", 3 fill-in sentences and grammar
  function shareWord(a, b) { var w = function (s) { return String(s).toLowerCase().match(/[a-z]{3,}/g) || []; }, B = w(b); return w(a).some(function (x) { return ['the', 'and', 'with', 'that', 'from', 'for'].indexOf(x) < 0 && B.indexOf(x) >= 0; }); }
  function closeness(p, x) { // same part of speech first, then a shared start or ending, then length
    var a = p.a.toLowerCase(), b = x.a.toLowerCase(), i = 0, j = 0;
    while (i < 4 && i < a.length && a[i] === b[i]) i++;
    while (j < 4 && j < a.length && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    return (p.ps && p.ps === x.ps ? 4 : 0) + i + j - Math.abs(a.length - b.length) / 4;
  }
  function pairs(o) {
    o = o || {}; var weeks = o.weeks && o.weeks.length ? o.weeks : [curWeek()], srcs = o.src || ['vocab', 'morph', 'gram'], out = [], r = rng(o.seed || 7);
    weeks.forEach(function (wk) {
      var w = W(wk);
      if (srcs.indexOf('vocab') >= 0) w.v.forEach(function (v) {
        out.push({ q: 'This word means "' + v[1] + '".', a: v[0], src: 'vocab', kind: 'word', cat: 'Vocabulary', w: v[0], d: v[1], wk: wk, lv: 2, ps: v[2] });
        out.push({ q: 'What does "' + v[0] + '" mean?', a: v[1], src: 'vocab', kind: 'def', cat: 'Vocabulary', vw: v[0], wk: wk, lv: 1, ps: v[2] }); // vw: the word this meaning belongs to
        var re = new RegExp('\\b' + v[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\w*', 'i');
        if (re.test(v[3])) out.push({ q: v[3].replace(re, '_____'), a: v[0], src: 'vocab', kind: 'word', cat: 'Vocabulary', wk: wk, cloze: 1, w: v[0], lv: 3, ps: v[2] });
      });
      if (srcs.indexOf('morph') >= 0) {
        w.m.forEach(function (m) { out.push({ q: 'What does the ' + ({ p: 'prefix', s: 'suffix', b: 'root' }[m[2]] || 'part') + ' "' + m[0] + '" mean?', a: m[1], src: 'morph', kind: 'def', cat: 'Word study', wk: wk, part: m[0], lv: 1 }); });
        w.mw.forEach(function (x) { out.push({ q: 'Which word means "' + x[1] + '"? (' + x[2].join(' + ') + ')', a: x[0], src: 'morph', kind: 'word', cat: 'Word study', wk: wk, w: x[0], d: x[1], lv: 2 }); });
      }
      if (srcs.indexOf('gram') >= 0) w.g.forEach(function (rule) {
        rule.s.forEach(function (s) {
          if (s.q && s.q[1]) out.push({ q: s.q[0], a: s.q[1][s.q[2]], wr: s.q[1].filter(function (_, i) { return i !== s.q[2]; }), src: 'gram', kind: 'q' + rule.r, cat: 'Grammar', wk: wk, rule: rule.r, lv: 3 });
          if (s.ex) out.push({ q: 'Finish the rule "' + s.n + '": which sentence is correct?', a: s.ex, wr: [s.no], src: 'gram', kind: 'pair', cat: 'Grammar', wk: wk, rule: rule.r, sent: s.ex, lv: 3 });
        });
      });
    });
    out.forEach(function (p) { if (p.src === 'vocab' && ONLY[p.w]) p.wr = shuf(ONLY[p.w], r).slice(0, 3); });
    // wrong answers for multiple-choice games (Millionaire, Match Game): other answers from the same pool
    out.forEach(function (p) { if (!p.wr || p.wr.length < 3) { var o2 = out.filter(function (x) { return x.src === p.src && x.kind === p.kind && x.a !== p.a && x.a.length < 60 && okPair(p.w, x.w) && !clash(p.vw, x.vw); }).map(function (x) { return x.a; }); p.wr = uniq((p.wr || []).concat(shuf(o2, r))).slice(0, 3); } });
    // the closest wrong answers, for Millionaire on Hard; a definition that shares a word with the right one could also be right, so it is left out
    out.forEach(function (p) {
      if (p.kind !== 'word' && p.kind !== 'def') return;
      if (p.src === 'vocab' && ONLY[p.w]) { p.wrh = p.wr; return; }
      var near = out.filter(function (x) { return x.src === p.src && x.kind === p.kind && x.a !== p.a && x.a.length < 60 && okPair(p.w, x.w) && !clash(p.vw, x.vw) && !(p.kind === 'def' && shareWord(x.a, p.a)); });
      p.wrh = uniq(near.sort(function (a, b) { return closeness(p, b) - closeness(p, a); }).map(function (x) { return x.a; })).slice(0, 3);
    });
    return shuf(out, r);
  }

  /* ---------- standards bank (D.std, from qstd-src/*.json): 3 modes per standard = 3 tries, each a different way to show mastery ---------- */
  var STD_MODES = [{ id: 'm1', name: 'Pick the answer', d: 'multiple choice and true/false' }, { id: 'm2', name: 'Sort, match & fix', d: 'sort, match and type short answers' }, { id: 'm3', name: 'Use it in a passage', d: 'read a short text and answer questions about it' }];
  var STD_TARGET = { A: 1.4, B: 2.2, C: 3, D: 3.7 }; // ability group -> the item difficulty (lv 1-4) to aim for
  function stdList() { var s = D.std || {}; return Object.keys(s).sort(function (a, b) { return s[a].psst - s[b].psst || (a < b ? -1 : 1); }).map(function (c) { return { code: c, name: s[c].name, domain: s[c].domain, can: s[c].can, psst: s[c].psst }; }); }
  function stdPick(code, mode, group, n, seed) { // -> n graded-ready items for one standard in one mode, aimed at the ability group; same seed = same try
    var b = (D.std || {})[code]; if (!b) return []; var r = rng(hash(code + mode + seed)), g = LEVELS[group] ? group : 'C', tgt = STD_TARGET[g];
    var pool = mode === 'm3' ? (b.m3 ? b.m3.items : []) : (b[mode] || []);
    var pick = pool.map(function (it) { return { it: it, s: Math.abs(it.lv - tgt) + r() * 0.9 }; }).sort(function (a, b2) { return a.s - b2.s; }).slice(0, n).map(function (x) { return x.it; });
    pick.sort(function (a, b2) { return pool.indexOf(a) - pool.indexOf(b2); }); // passage questions keep their order
    return pick.map(function (it) {
      var o = { std: code, ty: it.ty || 'mc', t: it.t, why: it.why || '', lv: it.lv, mode: mode };
      if (mode === 'm3') { o.passage = b.m3.passage; o.ptitle = b.m3.title || ''; }
      if (o.ty === 'mc') { var ch = it.c.map(function (c, i) { return { c: c, ok: i === it.k }; }), keep = LEVELS[g].choices;
        if (keep < 4) { var wrong = shuf(ch.filter(function (x) { return !x.ok; }), r).slice(0, keep - 1); ch = ch.filter(function (x) { return x.ok || wrong.indexOf(x) >= 0; }); }
        ch = shuf(ch, r); o.c = ch.map(function (x) { return x.c; }); o.k = ch.map(function (x) { return x.ok; }).indexOf(true); }
      else if (o.ty === 'tf') o.k = !!it.k;
      else if (o.ty === 'short') { o.k = it.k || null; o.kw = it.kw || null; if (g === 'A' && it.k && it.k.length) o.hint = it.k[0].charAt(0) + '…'; }
      else if (o.ty === 'match') { o.rows = it.rows.map(function (x) { return x[0]; }); o.right = it.rows.map(function (x) { return x[1]; }); o.opts = shuf(it.rows.map(function (x) { return x[1]; }).concat(it.x || []), r); }
      else if (o.ty === 'sort') { o.cats = it.cats; o.rows = it.rows.map(function (x) { return x[0]; }); o.k = it.rows.map(function (x) { return x[1]; }); }
      return o;
    });
  }
  function stdNormTxt(x) { return String(x == null ? '' : x).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function stdGrade(q, a) { // -> 0..1 (match and sort give partial credit per row)
    if (a == null || a === '') return 0;
    if (q.ty === 'mc') return Number(a) === q.k ? 1 : 0;
    if (q.ty === 'tf') return a === q.k ? 1 : 0;
    if (q.ty === 'short') { var x = stdNormTxt(a); if (q.kw) return q.kw.every(function (g) { return g.some(function (w) { return (' ' + x + ' ').indexOf(' ' + stdNormTxt(w) + ' ') >= 0 || x.indexOf(stdNormTxt(w)) >= 0; }); }) ? 1 : 0; return (q.k || []).some(function (k) { return stdNormTxt(k) === x; }) ? 1 : 0; }
    if (q.ty === 'match') return q.right.filter(function (r, i) { return a[i] === r; }).length / q.right.length;
    if (q.ty === 'sort') return q.k.filter(function (k, i) { return a[i] === k; }).length / q.k.length;
    return 0;
  }
  function stdKeyText(q) { if (q.ty === 'mc') return q.c[q.k]; if (q.ty === 'tf') return q.k ? 'True' : 'False'; if (q.ty === 'short') return q.kw ? '' : (q.k || [])[0]; if (q.ty === 'match') return q.rows.map(function (r, i) { return r + ' → ' + q.right[i]; }).join('; '); if (q.ty === 'sort') return q.rows.map(function (r, i) { return r + ' → ' + q.cats[q.k[i]]; }).join('; '); return ''; }
  function stdScore(qs, scores) { // -> [{std, c, n, pct, level}] c = points (rounded to 1 decimal)
    var by = {}; qs.forEach(function (q, i) { var o = by[q.std] = by[q.std] || { std: q.std, c: 0, n: 0 }; o.n++; o.c += scores[i] || 0; });
    return Object.keys(by).map(function (c) { var o = by[c]; o.pct = Math.round(100 * o.c / o.n); o.c = Math.round(o.c * 10) / 10; o.level = stdLevel(o.pct); return o; });
  }

  /* ---------- the private bank: pretests, posttests and the standards bank (answers inside) ----------
     Kept on the server (backend/QBank.html, Code.gs action=qbank: Mr. Miller only), loaded when a teacher screen needs it.
     Kept in memory only: never in localStorage or any other browser storage. api: the page's backend call (LabKit.api or its ?mock). */
  var bankP = null;
  function bankReady() { return !!D.bankOk; }
  function loadBank(api) {
    if (D.bankOk) return Promise.resolve(true);
    if (!bankP) bankP = Promise.resolve().then(function () { return api({ action: 'qbank', v: 2 }); }).then(function (r) {
      var b = r && r.bank;
      if (!r || !r.ok || !b || !b.tests || !b.std || !Object.keys(b.tests).length) throw new Error((r && r.error) || 'The question bank came back empty.');
      D.tests = b.tests; D.std = b.std; D.bankOk = true; return true;
    }).catch(function (e) { bankP = null; throw e; });
    return bankP;
  }
  /* one standard's bench at a time (the bank holds only its size, nb, until then): codes = standards about to be built from. Kept in memory only, like the bank. */
  var stdP = {};
  function loadStd(api, codes) {
    return loadBank(api).then(function () {
      return Promise.all((codes || []).filter(function (c) { return hasBench(c) && !benchIn(c); }).map(function (c) {
        if (!stdP[c]) stdP[c] = Promise.resolve().then(function () { return api({ action: 'qstd', code: c }); }).then(function (r) {
          if (!r || !r.ok || !r.bench || !r.bench.length) throw new Error((r && r.error) || 'The questions for ' + c + ' did not load.');
          D.std[c].bench = r.bench; D.std[c].benchPass = r.benchPass || {}; return true;
        }).catch(function (e) { delete stdP[c]; throw e; });
        return stdP[c];
      }));
    });
  }
  /* ?mock and tests: a small made-up bank in the same shape (6 tests with 4 questions, 2 standards). Not real questions. */
  function mockBank() {
    var tests = {}, std = {}, P = 'ABCD';
    ['pre', 'post'].forEach(function (k) { [6, 7, 8].forEach(function (g) {
      tests[k + g] = { t: g + 'th Grade ELA ' + (k === 'pre' ? 'Pretest' : 'Posttest') + ' (sample)', grade: g, kind: k, qs: P.split('').map(function (part, i) {
        var sd = i < 2 ? 'L.5.1a' : 'L.3.1d'; return { t: 'Sample ' + k + 'test question ' + (i + 1) + ' for grade ' + g + ': pick the word that names a thing.', ch: ['run', 'table', 'quickly', 'blue'], k: 1, std: sd, part: part, skill: i < 2 ? 'POS' : 'VERB', strand: 'L1' };
      }) };
    }); });
    ['W.6.5', 'SL.6.1'].forEach(function (c, n) {
      var it = function (i, ty) { return ty === 'tf' ? { ty: 'tf', t: 'Sample ' + c + ' true or false item ' + i + ': practice data only.', k: true, lv: 1 + i % 4, why: 'Sample reason.' } : ty === 'short' ? { ty: 'short', t: 'Sample ' + c + ' short answer item ' + i + ': type the word sample.', k: ['sample'], lv: 1 + i % 4, why: 'Sample reason.' } : { t: 'Sample ' + c + ' multiple choice item ' + i + ': which choice is the sample answer?', c: ['sample answer', 'other one', 'another one', 'last one'], k: 0, lv: 1 + i % 4, why: 'Sample reason.' }; };
      var m1 = [], m2 = []; for (var i = 1; i <= 8; i++) { m1.push(it(i, i % 3 ? 'mc' : 'tf')); m2.push(it(i, 'short')); }
      std[c] = { code: c, name: 'Sample standard ' + c, domain: n ? 'Speaking and Listening' : 'Writing', can: 'I can practice with sample data.', psst: 20 + n, m1: m1, m2: m2,
        m3: { title: 'Sample passage', passage: 'This is a made-up passage for testing. It has two short sentences.', items: [it(1, 'mc'), it(2, 'tf'), it(3, 'mc'), it(4, 'mc')] } };
    });
    return { tests: tests, std: std };
  }

  return { bankReady: bankReady, loadBank: loadBank, loadStd: loadStd, mockBank: mockBank, LEVELS: LEVELS, SRC: SRC, data: D, weekCount: weekCount, curWeek: curWeek, week: W, weekOfRule: weekOfRule, candidates: candidates, build: build, defaultCounts: defaultCounts, testQs: testQs, placement: placement, standards: standards, byStd: byStd, rubric: rubric, RUBRIC_LV: RUBRIC_LV, pairs: pairs, rng: rng, hash: hash, shuf: shuf, esc: esc, skillOfRule: skillOfRule, SCHOOL_WEEKS: SCHOOL_WEEKS, stdNorm: stdNorm, stdLevel: stdLevel, scoreStds: scoreStds, forStd: forStd, hasSource: hasSource, hasBench: hasBench, benchQ: benchQ, benchSwap: benchSwap, placeText: placeText, markName: markName, markSide: markSide, gapName: gapName, STD_MODES: STD_MODES, stdList: stdList, stdPick: stdPick, stdGrade: stdGrade, stdScore: stdScore, stdKeyText: stdKeyText, mathStds: function () { return Object.keys(MATH); } };
})();
