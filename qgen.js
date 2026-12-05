/* QGen: builds questions from the labs' own lists (vocab words, word parts, grammar rules) and the pretest/posttest questions.
   Used by Quiz Lab, Test Lab and the Arcade. Pure functions: same seed = same quiz; a new seed = a new version.
   Question shape (editor form): { type: 'mc'|'multi'|'tf'|'short'|'write', t, choices?, k, why, src, skill?, std?, part?, lvl?, wb?, rubric?, frame? }
   k: mc index · tf true/false · multi [indexes] · short ['answers'] · write: none (teacher scores). */
var QGen = (function () {
  'use strict';
  var D = window.QDATA || { weeks: {}, tests: {}, skills: {}, skillOf: {} };
  var SCHOOL_WEEKS = ['2026-08-10', '2026-08-17', '2026-08-24', '2026-08-31', '2026-09-07', '2026-09-14', '2026-09-21', '2026-09-28', '2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25', '2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22', '2027-03-01', '2027-03-08', '2027-03-15', '2027-03-29', '2027-04-05', '2027-04-12', '2027-04-19', '2027-04-26', '2027-05-03', '2027-05-10', '2027-05-17', '2027-05-24'];
  var POSN = { 'adj.': 'adjective', 'v.': 'verb', 'n.': 'noun', 'adv.': 'adverb' };
  // the four ability groups / versions of every routine assignment (same letters as the Fluency Lab levels)
  var LEVELS = {
    A: { name: 'Foundations', n: 8, maxLvl: 2, choices: 3, bank: true, simple: true, read: true, time: 1.5, frames: true },
    B: { name: 'Building', n: 10, maxLvl: 3, choices: 4, bank: false, simple: true, read: true, time: 1.25, frames: true },
    C: { name: 'On level', n: 12, maxLvl: 3, choices: 4, bank: false, simple: false, read: false, time: 1, frames: false },
    D: { name: 'Extending', n: 14, maxLvl: 4, choices: 4, bank: false, simple: false, read: false, time: 1, frames: false, review: true, short: true }
  };
  var SRC = { vocab: 'Vocabulary', morph: 'Word study', gram: 'Grammar', write: 'Writing' };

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

  /* ---------- every question one week can make (the "bank") ---------- */
  function candidates(wk, opt) {
    opt = opt || {};
    var w = W(wk), out = [], r = rng(hash('wk' + wk + (opt.salt || '')));
    // vocabulary
    w.v.forEach(function (v) {
      var word = v[0], def = v[1], pos = v[2], sent = opt.simple && v[4] ? v[4] : v[3], same = VOC.filter(function (x) { return x.w !== word && x.pos === pos; });
      var wrongDefs = pickN(same.map(function (x) { return x.d; }), 3, r, [def]);
      out.push(mc('What does "' + word + '" mean?', def, wrongDefs, '"' + cap(word) + '" means ' + def + '.', { src: 'vocab', sub: 'def', lvl: 2, wk: wk, skill: 'ROOT' }, r));
      var re = new RegExp('\\b' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\w*', 'i'), m = sent.match(re);
      if (m) {
        var wk2 = w.v.filter(function (x) { return x[0] !== word && x[2] === pos; }).map(function (x) { return x[0]; });
        if (wk2.length < 3) wk2 = w.v.filter(function (x) { return x[0] !== word; }).map(function (x) { return x[0]; });
        out.push(mc('Which word best completes the sentence?\n' + sent.replace(re, '_____'), word, wk2, 'The sentence needs "' + word + '", which means ' + def + '.', { src: 'vocab', sub: 'cloze', lvl: 3, wk: wk, skill: 'ROOT', wbw: word }, r));
      }
      out.push(mc('Which word means "' + def + '"?', word, pickN(same.filter(function (x) { return x.wk === wk; }).concat(same).map(function (x) { return x.w; }), 3, r, [word]), '"' + cap(word) + '" means ' + def + '.', { src: 'vocab', sub: 'word', lvl: 2, wk: wk, skill: 'ROOT', wbw: word }, r));
      if (POSN[pos]) out.push(mc('In the sentence "' + sent + '", the word "' + word + '" is a(n)…', POSN[pos], ['noun', 'verb', 'adjective', 'adverb'], '"' + cap(word) + '" is ' + (pos === 'adj.' ? 'an adjective' : 'a ' + POSN[pos]) + '.', { src: 'vocab', sub: 'pos', lvl: 2, wk: wk, skill: 'POS' }, r));
      out.push({ type: 'short', t: 'Type the word that means "' + def + '".', k: [word], why: '"' + cap(word) + '" means ' + def + '.', src: 'vocab', sub: 'type', lvl: 4, wk: wk, skill: 'ROOT', wbw: word });
    });
    // word study (prefix / suffix / root of the week + words built from it)
    w.m.forEach(function (m) {
      var sh = m[0], mean = m[1], type = { p: 'prefix', s: 'suffix', b: 'root' }[m[2]] || 'word part';
      var others = MOR.filter(function (x) { return x.type === m[2] && x.mean !== mean; }).map(function (x) { return x.mean; });
      out.push(mc('What does the ' + type + ' "' + sh + '" mean?', mean, pickN(others, 3, r, [mean]), '"' + sh + '" means ' + mean + '.', { src: 'morph', sub: 'part', lvl: 1, wk: wk, skill: 'ROOT' }, r));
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
          var m = wr[1], lower = m.charAt(0).toLowerCase() + m.slice(1).replace(/[.!?]+$/, ''), ws = m.split(' '), frag = ws.slice(0, Math.max(2, Math.ceil(ws.length / 2))).join(' ').replace(/[.!?,]+$/, '') + '.';
          var other = []; w.g.forEach(function (rr) { rr.s.forEach(function (ss) { if (ss !== s && ss.w && ss.w[0] && ss.w[0][1] !== m) other.push(ss.w[0][1]); }); });
          out.push(mc('Which response best answers the prompt?\n"' + wr[0] + '"', m, [lower, frag, shuf(other, r)[0]], 'The best answer fits the prompt and uses a capital letter, a complete thought and end punctuation.', { src: 'write', sub: 'resp', lvl: 3, wk: wk, skill: skill, rule: rule.r }, r));
          out.push({ type: 'write', src: 'write', sub: 'task', lvl: 4, wk: wk, skill: skill, rule: rule.r, t: wr[0], why: 'Model answer: ' + m, model: m, frame: ws.slice(0, 3).join(' ') + ' …', rubric: 'sentence' });
        }
      });
    });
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
    if (mods.bank && (q.sub === 'cloze' || q.sub === 'type') && q.wbw && wkWords) q.wb = wkWords;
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
  function pairs(o) {
    o = o || {}; var weeks = o.weeks && o.weeks.length ? o.weeks : [curWeek()], srcs = o.src || ['vocab', 'morph', 'gram'], out = [], r = rng(o.seed || 7);
    weeks.forEach(function (wk) {
      var w = W(wk);
      if (srcs.indexOf('vocab') >= 0) w.v.forEach(function (v) {
        out.push({ q: 'This word means "' + v[1] + '".', a: v[0], src: 'vocab', kind: 'word', cat: 'Vocabulary', w: v[0], d: v[1], wk: wk });
        out.push({ q: 'What does "' + v[0] + '" mean?', a: v[1], src: 'vocab', kind: 'def', cat: 'Vocabulary', wk: wk });
        var re = new RegExp('\\b' + v[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\w*', 'i');
        if (re.test(v[3])) out.push({ q: v[3].replace(re, '_____'), a: v[0], src: 'vocab', kind: 'word', cat: 'Vocabulary', wk: wk, cloze: 1, w: v[0] });
      });
      if (srcs.indexOf('morph') >= 0) {
        w.m.forEach(function (m) { out.push({ q: 'What does the ' + ({ p: 'prefix', s: 'suffix', b: 'root' }[m[2]] || 'part') + ' "' + m[0] + '" mean?', a: m[1], src: 'morph', kind: 'def', cat: 'Word study', wk: wk, part: m[0] }); });
        w.mw.forEach(function (x) { out.push({ q: 'Which word means "' + x[1] + '"? (' + x[2].join(' + ') + ')', a: x[0], src: 'morph', kind: 'word', cat: 'Word study', wk: wk, w: x[0], d: x[1] }); });
      }
      if (srcs.indexOf('gram') >= 0) w.g.forEach(function (rule) {
        rule.s.forEach(function (s) {
          if (s.q && s.q[1]) out.push({ q: s.q[0], a: s.q[1][s.q[2]], wr: s.q[1].filter(function (_, i) { return i !== s.q[2]; }), src: 'gram', kind: 'q' + rule.r, cat: 'Grammar', wk: wk, rule: rule.r });
          if (s.ex) out.push({ q: 'Finish the rule "' + s.n + '": which sentence is correct?', a: s.ex, wr: [s.no], src: 'gram', kind: 'pair', cat: 'Grammar', wk: wk, rule: rule.r, sent: s.ex });
        });
      });
    });
    // wrong answers for multiple-choice games (Millionaire, Match Game): other answers from the same pool
    out.forEach(function (p) { if (!p.wr || p.wr.length < 3) { var o2 = out.filter(function (x) { return x.src === p.src && x.kind === p.kind && x.a !== p.a && x.a.length < 60; }).map(function (x) { return x.a; }); p.wr = uniq((p.wr || []).concat(shuf(o2, r))).slice(0, 3); } });
    return shuf(out, r);
  }

  return { LEVELS: LEVELS, SRC: SRC, data: D, weekCount: weekCount, curWeek: curWeek, week: W, candidates: candidates, build: build, defaultCounts: defaultCounts, testQs: testQs, placement: placement, standards: standards, byStd: byStd, rubric: rubric, RUBRIC_LV: RUBRIC_LV, pairs: pairs, rng: rng, hash: hash, shuf: shuf, esc: esc, skillOfRule: skillOfRule, SCHOOL_WEEKS: SCHOOL_WEEKS };
})();
