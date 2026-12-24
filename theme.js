/* Light/dark switch + 🎨 Look menu for every tool. Linked by each tool; the build scripts inline it.
   Light/dark is saved in this browser ("mmMode"). The look (theme, pattern, animation, pictures, font) is
   this browser's own choice ("mmLook") or else the class site's look ("mmSiteLook", set by the site pages).
   The look library is looks.js: the builds inline it; opened as a plain file, this loads it next to the tool. */
(function () {
  var K = 'mmMode', r = document.documentElement, b = null, m = null;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  m = get(K);
  r.dataset.mode = m === 'light' ? 'light' : 'dark';
  function look() { var s = get('mmLook') || get('mmSiteLook'); try { return window.MMLook.norm(JSON.parse(s || 'null')); } catch (e) { return window.MMLook.norm(null); } }
  function paint() { if (window.MMLook) window.MMLook.apply(look(), { target: 'tool', mode: r.dataset.mode }); }
  if (window.MMLook) paint();
  else { var sc = document.createElement('script'); sc.src = 'looks.js'; sc.onload = paint; document.head.appendChild(sc); }

  function sync() { if (b) { b.setAttribute('aria-checked', String(r.dataset.mode === 'dark')); b.title = r.dataset.mode === 'dark' ? 'Dark mode. Click for light.' : 'Light mode. Click for dark.'; } }
  var dlg = null, ui = null;
  // the Look menu is a points unlock (Code.gs SHOP unlock:looks, 3600). Labs use LabKit's own check; other tools read what the site and Labs saved.
  function lookOpen() {
    if (location.protocol === 'file:' || get('mmView')) return true;
    try {
      var u = JSON.parse(get('mmUnl') || 'null'); if (u && (u.all || (u.ids || []).indexOf('unlock:looks') >= 0 || (u.earned || 0) >= 3600)) return true;
      var p = JSON.parse(get('mmLabs.v1') || 'null'); if (p && ((p.owned || []).indexOf('unlock:looks') >= 0 || (p.xp || 0) >= 3600)) return true;
    } catch (e) {}
    return false;
  }
  function openLook() {
    if (!window.MMLook) return;
    if (window.LabKit && window.LabKit.unlocked ? !window.LabKit.unlocked('looks') : !lookOpen()) {
      if (window.LabKit) return;   // LabKit opens the shop instead
      var n = document.getElementById('mmLookLock') || document.createElement('div');
      n.id = 'mmLookLock'; n.setAttribute('role', 'status');
      n.style.cssText = 'position:fixed;left:50%;bottom:22px;translate:-50% 0;z-index:9999;background:#7C6CF6;color:#fff;font:700 15px Lexend,sans-serif;padding:12px 20px;border-radius:999px;box-shadow:0 10px 30px rgb(0 0 0/.35)';
      n.textContent = '🔒 The Look menu unlocks at 3,600 points. Earn points in the 🧪 Labs or buy it in the 🛍️ Shop.';
      document.body.appendChild(n); clearTimeout(n._t); n._t = setTimeout(function () { n.remove(); }, 3500);
      return;
    }
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'mmLookDlg'; dlg.setAttribute('aria-label', 'Look');
      dlg.innerHTML = '<div class="mmlh"><b>🎨 Look</b><button type="button" class="mmlx" aria-label="Close">✕</button></div><div class="mmlb"></div>';
      document.body.appendChild(dlg);
      dlg.querySelector('.mmlx').addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); }); // click outside the panel
    }
    ui = window.MMLook.menu(dlg.querySelector('.mmlb'), look(), function (l) {
      try { if (window.MMLook.isDefault(l)) localStorage.removeItem('mmLook'); else localStorage.setItem('mmLook', JSON.stringify(l)); } catch (e) {}
      paint();
    }, { target: 'tool', note: 'Saved on this computer for every tool. Reset goes back to the class look.' });
    dlg.showModal();
  }
  function add() {
    if (window.MM_FOLLOW_LOOK || r.hasAttribute('data-follow-look')) return; // Tools follow the site look: no 🎨 or ☀/☾ of their own
    var lb = document.createElement('button');
    lb.id = 'mmLookBtn'; lb.type = 'button'; lb.textContent = '🎨'; lb.title = 'Look: colors, patterns, animations, pictures'; lb.setAttribute('aria-label', 'Change the look');
    lb.addEventListener('click', openLook);
    b = document.createElement('button');
    b.id = 'mmMode'; b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-label', 'Dark mode');
    b.innerHTML = '<span aria-hidden="true"></span>';
    b.addEventListener('click', function () {
      r.dataset.mode = r.dataset.mode === 'dark' ? 'light' : 'dark'; sync(); paint();
      try { localStorage.setItem(K, r.dataset.mode); } catch (e) {}
      if (ui && dlg && dlg.open) ui.redraw();
    });
    document.body.appendChild(lb); document.body.appendChild(b); sync();
  }
  // another tool, the launcher or a site page changed it: follow along
  addEventListener('storage', function (e) {
    if (e.key === K && (e.newValue === 'light' || e.newValue === 'dark')) { r.dataset.mode = e.newValue; sync(); paint(); }
    if (e.key === 'mmLook' || e.key === 'mmSiteLook') paint();
  });
  // a Dashboard tile: no 🎨 or ☀/☾ while the Dashboard presents, back in edit mode
  addEventListener('message', function (e) { if (e.source === parent && e.data && typeof e.data.mmPresent === 'boolean') r.classList.toggle('mm-present', e.data.mmPresent); });
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
