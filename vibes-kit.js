/* Vibes: the 🎁 quizzes join the Labs' gamification (one shared lab "vibes", saved to the student's account).
   Each page calls Vibes.page({key, name, emoji, cat}) on load and Vibes.finish('short result') when results show.
   Points come from the server (LabKit.reward 'item': 5 points, +5 the first time, once per quiz per day, capped by the Labs rules).
   Badges (checked on the server): Vibes Starter (3 quizzes), Vibes Explorer (10), 25 Right-style Collector (25).
   Injected by build-qbank.py between the VIBES marker comments. */
var Vibes = (function () {
  'use strict';
  var cur = null, state = { done: {} }, N = window.VIBES_N || 0, started = false;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function page(o) {
    cur = o;
    if (started || !window.LabKit) return; started = true;
    try {
      LabKit.init({
        id: 'vibes', name: 'Vibes', emoji: '🎁',
        save: function () { return state; }, load: function (s) { if (s && s.done) state = s; },
        badges: [{ id: 'items3', e: '🎈', n: 'Vibes Starter', d: 'Finish 3 Vibes quizzes' }, { id: 'explorer', e: '🧭', n: 'Vibes Explorer', d: 'Finish 10 Vibes quizzes' }],
        onView: function () {}, tour: []
      });
    } catch (e) {}
  }
  function finish(res) {
    if (!cur) return;
    var first = !state.done[cur.key], d = state.done[cur.key] = { t: Date.now(), res: String(res || '').slice(0, 80), n: ((state.done[cur.key] || {}).n || 0) + 1, name: cur.name, e: cur.emoji };
    try { if (window.LabKit) { LabKit.reward('item', { it: cur.key, first: first ? 1 : 0 }); LabKit.badge('items3'); LabKit.badge('explorer'); if (Object.keys(state.done).length >= 25) LabKit.badge('items25'); LabKit.changed(); } } catch (e) {}
    passport(first);
  }
  function passport(first) {
    var n = Object.keys(state.done).length, box = document.getElementById('vibesPass');
    if (!box) { box = document.createElement('section'); box.id = 'vibesPass'; box.setAttribute('aria-label', 'Vibes passport'); box.style.cssText = 'margin:18px auto;max-width:720px;padding:14px 16px;border:1px dashed var(--line);border-radius:16px;background:var(--field);color:var(--ink);font:inherit'; (document.querySelector('main') || document.body).appendChild(box); }
    var stamps = Object.keys(state.done).map(function (k) { return '<span title="' + esc(state.done[k].name) + ': ' + esc(state.done[k].res) + '" style="display:inline-block;margin:2px 4px;font-size:1.4rem">' + esc(state.done[k].e || '🎁') + '</span>'; }).join('');
    box.innerHTML = '<b>🎁 Vibes passport</b> · ' + n + (N ? ' of ' + N : '') + ' quizzes finished' + (first ? ' <span style="color:var(--ok)">· new stamp! +points</span>' : '') + '<div>' + stamps + '</div><div class="muted" style="font-size:.85rem">Finish 3 for the Starter badge and 10 for the Explorer badge. Retaking a quiz another day earns points again.</div>';
  }
  return { page: page, finish: finish };
})();
