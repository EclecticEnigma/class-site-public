/* Teacher Tools key (tokenkey.js). Load it before labkit.js, rep-common.js, looks.js or site-nav.js, or any page that calls the backend.
   MMKey.jsonp(url, params, ms) → Promise of the backend reply, the same as the old JSONP helpers (errors carry busy / auth / net / key).
   Every page routes its backend calls through here (MMKey.on is always true). What changes is only WHEN the key is fetched:
   - NEED (SWITCH, ?sectest=1, or a key:1 reply seen earlier in this tab): the key is fetched once, at load, and every call waits for it,
     so no call goes out without a key and is refused first. The key is shared with same-origin windows and kept for this tab.
   - otherwise (TOKEN_ON off, SWITCH false): calls go out with no key and no key page loads, exactly as before. If the backend still
     answers key:1 (TOKEN_ON was turned on while this page was open), a key is fetched and the call is sent once more. */
(function () {
  'use strict';
  if (window.MMKey) return;
  var KEY_PAGE = 'https://script.google.com/a/macros/gdoe.net/s/AKfycbxFMNKW97PUYM0a6Wle1f2ODBtPpTvEH3FlNR_a8adfiN_IWmTWAFjS2CgRUwD8vdMS/exec';
  // SWITCH: false while TOKEN_ON is off. Set it to true in the publish that goes with TOKEN_ON = true (see SECURITY-JSONP.md, "Full switch").
  var SWITCH = false;
  var W = window, D = document, tk = '', pending = null, failAt = 0, SK = 'mmKey', NK = 'mmKeyNeed', MAXAGE = 12 * 3600e3;
  var TEST = /[?&]sectest=1(&|$)/.test((W.location || {}).search || ''); // ?sectest=1: every call carries sectest=1, so only this page is held to the key (TOKEN_ON can stay off)
  // sessionStorage: this origin and this tab only; gone when the tab closes. Private mode or blocked storage: no cache, one key per page.
  function ss(k, v) { try { var s = W.sessionStorage; if (v === undefined) return s.getItem(k); if (v === null) s.removeItem(k); else s.setItem(k, v); } catch (e) {} return null; }
  function keep(k) { tk = k; ss(SK, k ? JSON.stringify({ k: k, t: Date.now() }) : null); }
  // the cached key, at most 12 hours old (the server takes a key made today or yesterday, UTC), so it is never stale by date
  try { var c = JSON.parse(ss(SK) || 'null'); if (c && c.k && Date.now() - c.t >= 0 && Date.now() - c.t < MAXAGE) tk = String(c.k); else ss(SK, null); } catch (e) {}
  // a same-origin window that opened or holds this one (a Tools pop-up written by the Site embed, a page inside our own frame) lends the key it
  // already has (a Tools pop-up: tool frame > pop-up shell > its opener). The browser throws on any other origin, so only our own pages can be
  // read. Only the value is taken (that window may close).
  [function () { return W.parent !== W && W.parent; }, function () { return W.opener; }, function () { return W.parent !== W && W.parent.opener; }].forEach(function (f) {
    if (tk) return; try { var w = f(), k = w && w.MMKey && w.MMKey.cached && w.MMKey.cached(); if (k && typeof k === 'string') tk = k; } catch (e) {}
  });
  var NEED = SWITCH || TEST || ss(NK) === '1';
  // one hidden frame per request; the key page posts {mm:'key', n, tk} to this window, and only the nonce n we sent is accepted
  // use: 'myinfo' asks for the key even while TOKEN_ON is off (the My info password frame; the backend always wants the key for passwords)
  function getKey(use) {
    if (pending) return pending;
    if (!use && Date.now() - failAt < 60000) return Promise.reject(Object.assign(new Error('Please refresh this page.'), { key: true })); // a key page that just failed (signed out, blocked) is not asked again for a minute: no 20 s wait per call
    pending = new Promise(function (ok, no) {
      var n = Math.random().toString(36).slice(2) + Date.now().toString(36), fr = D.createElement('iframe'), to;
      function end(k) { clearTimeout(to); W.removeEventListener('message', got); fr.remove(); pending = null; if (k) { keep(k); ok(k); } else { failAt = Date.now(); no(Object.assign(new Error('Please refresh this page.'), { key: true })); } }
      function got(e) { var d = e.data; if (e.origin === 'https://script.google.com' || /\.googleusercontent\.com$/.test(e.origin)) { if (d && d.mm === 'key' && d.n === n) end(String(d.tk || '')); } } // the key page runs on Google's script host
      W.addEventListener('message', got);
      to = setTimeout(function () { end(''); }, 20000); // the key page takes about 9 s on a slow day; 10 s was too tight
      fr.style.cssText = 'display:none;width:0;height:0;border:0';
      fr.src = KEY_PAGE + '?action=key&n=' + n + (TEST ? '&sectest=1' : '') + (use === 'myinfo' ? '&use=myinfo' : '');
      (D.body || D.documentElement).appendChild(fr);
    });
    return pending;
  }
  // before the first call: wait for the key when it is needed (a failed key still lets the call go; the backend then says what is wrong)
  function ready() { return NEED && !tk ? getKey().then(null, function () {}) : Promise.resolve(); }
  if (NEED && !tk) ready(); // start now, while the page is still loading
  // one <script> request; the same error flags the old helpers used
  function once(url, params, ms, raw) {
    return new Promise(function (ok, no) {
      var cb = 'mk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), s = D.createElement('script'), to;
      W[cb] = function (r) { clearTimeout(to); delete W[cb]; s.remove(); (r && !r.key && (raw || r.ok)) ? ok(r) : no(Object.assign(new Error((r && r.error) || 'failed'), { busy: !!(r && r.busy), auth: !!(r && r.auth), key: !!(r && r.key) })); };
      s.onerror = function () { clearTimeout(to); delete W[cb]; s.remove(); no(Object.assign(new Error('offline or not signed in'), { net: true })); };
      to = setTimeout(function () { delete W[cb]; s.remove(); no(Object.assign(new Error('timed out'), { net: true })); }, ms || 20000);
      var q = Object.assign({}, params, { callback: cb }); if (tk) q.mk = tk; if (TEST) q.sectest = '1';
      s.src = url + '?' + new URLSearchParams(q).toString();
      D.head.appendChild(s);
    });
  }
  // a key:1 answer means "get a new key and try once more"; a second key:1 is returned to the page as an error (the page says: refresh; saves stay queued).
  // raw: resolve every reply (ok or not) like the page's old helper did; only key:1 and network errors reject.
  function jsonp(url, params, ms, raw) {
    var had;
    return ready().then(function () { had = tk; return once(url, params, ms, raw); }).catch(function (e) {
      if (!e.key) throw e;
      NEED = true; ss(NK, '1'); // later pages in this tab fetch the key first
      if (tk === had) keep(''); // stale (new day, other account); a parallel call may already have a newer one
      return (tk ? Promise.resolve(tk) : getKey()).then(function () { return once(url, params, ms, raw); }, function () { throw e; });
    });
  }
  // fields for a request this file cannot send (navigator.sendBeacon on page close): the key if there is one, and the test flag
  function params() { var o = {}; if (tk) o.mk = tk; if (TEST) o.sectest = '1'; return o; }
  // on: always true, so every page uses jsonp above. Without NEED it sends exactly what the old helpers sent.
  W.MMKey = { on: true, jsonp: jsonp, cached: function () { return tk; }, getKey: getKey, params: params, ready: ready };
})();
