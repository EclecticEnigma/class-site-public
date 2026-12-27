/* Teacher Tools key (tokenkey.js). Load it before labkit.js, rep-common.js, looks.js or site-nav.js, or any page that calls the backend.
   MMKey.jsonp(url, params, ms) → Promise of the backend reply, the same as the old JSONP helpers (errors carry busy / auth / net / key).
   The call goes out without a key. Only if the backend answers key:1 (TOKEN_ON is on, or the key went stale) does this get a fresh key from
   the key page in a hidden frame, and send the call once more. With TOKEN_ON off nothing here runs extra, so old behaviour is unchanged. */
(function () {
  'use strict';
  if (window.MMKey) return;
  var KEY_PAGE = 'https://script.google.com/a/macros/gdoe.net/s/AKfycbxFMNKW97PUYM0a6Wle1f2ODBtPpTvEH3FlNR_a8adfiN_IWmTWAFjS2CgRUwD8vdMS/exec';
  var D = document, tk = '', pending = null;
  var TEST = /[?&]sectest=1(&|$)/.test((window.location || {}).search || ''); // ?sectest=1: every call carries sectest=1, so only this page is held to the key (TOKEN_ON can stay off)
  // one hidden frame per request; the key page posts {mm:'key', n, tk} to this window, and only the nonce n we sent is accepted
  // use: 'myinfo' asks for the key even while TOKEN_ON is off (the My info password frame; the backend always wants the key for passwords)
  function getKey(use) {
    if (pending) return pending;
    pending = new Promise(function (ok, no) {
      var n = Math.random().toString(36).slice(2) + Date.now().toString(36), fr = D.createElement('iframe'), to;
      function end(k) { clearTimeout(to); window.removeEventListener('message', got); fr.remove(); pending = null; k ? ok(k) : no(Object.assign(new Error('Please refresh this page.'), { key: true })); }
      function got(e) { var d = e.data; if (d && d.mm === 'key' && d.n === n) { tk = String(d.tk || ''); end(tk); } }
      window.addEventListener('message', got);
      to = setTimeout(function () { end(''); }, 10000);
      fr.style.cssText = 'display:none;width:0;height:0;border:0';
      fr.src = KEY_PAGE + '?action=key&n=' + n + (TEST ? '&sectest=1' : '') + (use === 'myinfo' ? '&use=myinfo' : '');
      (D.body || D.documentElement).appendChild(fr);
    });
    return pending;
  }
  // one <script> request; the same error flags the old helpers used
  function once(url, params, ms, raw) {
    return new Promise(function (ok, no) {
      var cb = 'mk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), s = D.createElement('script'), to;
      window[cb] = function (r) { clearTimeout(to); delete window[cb]; s.remove(); (r && !r.key && (raw || r.ok)) ? ok(r) : no(Object.assign(new Error((r && r.error) || 'failed'), { busy: !!(r && r.busy), auth: !!(r && r.auth), key: !!(r && r.key) })); };
      s.onerror = function () { clearTimeout(to); delete window[cb]; s.remove(); no(Object.assign(new Error('offline or not signed in'), { net: true })); };
      to = setTimeout(function () { delete window[cb]; s.remove(); no(Object.assign(new Error('timed out'), { net: true })); }, ms || 20000);
      var q = Object.assign({}, params, { callback: cb }); if (tk) q.mk = tk; if (TEST) q.sectest = '1';
      s.src = url + '?' + new URLSearchParams(q).toString();
      D.head.appendChild(s);
    });
  }
  // a key:1 answer means "get a new key and try once more"; a second key:1 is returned to the page as an error.
  // raw: resolve every reply (ok or not) like the page's old helper did; only key:1 and network errors reject.
  function jsonp(url, params, ms, raw) {
    return once(url, params, ms, raw).catch(function (e) {
      if (!e.key) throw e;
      tk = '';
      return getKey().then(function () { return once(url, params, ms, raw); }, function () { throw e; });
    });
  }
  // on: pages route calls through MMKey only when this is true. Without ?sectest=1 every page uses its own old helper, unchanged.
  // shortcut: on = TEST only while TOKEN_ON is off; set on = true (and republish pages) BEFORE turning TOKEN_ON on.
  window.MMKey = { on: TEST, jsonp: jsonp, cached: function () { return tk; }, getKey: getKey };
})();
