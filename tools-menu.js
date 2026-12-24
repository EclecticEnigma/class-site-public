/* tools-menu.js: the Tools popup shared by the class site and the Teacher Hub.
   build-nav-tools.py puts this text in front of site-nav.js (every site embed) and into the Hub's ToolsList.html, so the popup is drawn by ONE piece of code.
   Host pages define nvPick(key) (open a tool) and esc(). Edit the look or the markup here, then run build-nav-tools.py. */
var MM_BACK = null;
(function () {
  var st = document.createElement("style"); st.id = "mmpopcss";
  st.textContent =
    "#nvpop{position:fixed;inset:0;z-index:2147482500;background:rgba(10,12,40,.82);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Lexend,Arial,sans-serif;animation:nvfade .16s ease-out}" +
    "@keyframes nvfade{from{opacity:0}to{opacity:1}}@keyframes nvpop{from{opacity:0;transform:translateY(8px) scale(.97)}to{opacity:1;transform:none}}" +
    "#nvpop .nvb2{position:relative;background:#1C1F5A;color:#fff;border:2px solid var(--line,#3A3F97);border-radius:22px;padding:28px 28px 26px;width:min(680px,100%);max-height:calc(100vh - 32px);overflow:auto;animation:nvpop .2s cubic-bezier(.2,.8,.2,1)}" +
    "#nvpop h2{margin:0 36px 14px 0;font:700 24px Comfortaa,Lexend,Arial,sans-serif;color:#FFD36B;display:block;text-align:left}" +
    "#nvpop h3{margin:24px 0 12px;font:700 12px Lexend,Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:#FFD36B}" +
    "#nvpop .nvx{position:absolute;top:12px;right:12px;width:40px;height:40px;border-radius:50%;border:1px solid var(--line);background:rgba(255,255,255,.08);color:#fff;font-size:18px;cursor:pointer}" +
    "#nvpop .nvx:hover{background:rgba(255,255,255,.18)}" +
    "#nvpop .nvg{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}" +
    "#nvpop .nvg button{min-height:54px;text-align:left;padding:12px 18px;border-radius:14px;border:1px solid var(--line);background:rgba(255,255,255,.06);color:#fff;font:600 15px Lexend,Arial,sans-serif;cursor:pointer;transition:background .15s ease-out,border-color .15s ease-out,transform .12s ease-out}" +
    "#nvpop .nvg button:hover,#nvpop .nvg button:focus-visible{background:rgba(255,255,255,.14);border-color:#FFD36B;outline:none}#nvpop .nvg button:active{transform:scale(.98)}" +
    "#nvpop .nvctr{display:flex;flex-wrap:wrap;justify-content:center}#nvpop .nvctr button{flex:0 1 calc(33.333% - 8px);min-width:170px;text-align:center}#nvpop .nvctr.nvh,#nvpop h2.nvctr,#nvpop h3.nvctr{text-align:center;margin-right:0}#nvpop .nvfoot.nvctr{justify-content:center}" +
    "#nvpop .nvg button.plk{opacity:.6}#nvpop .nvg button small{display:block;font-size:11px;opacity:.85;font-weight:400}" +
    "#nvpop .nvhint{margin:20px 0 0;font-size:13px;color:#C5C8F2}#nvpop .nvfoot{display:flex;gap:20px;flex-wrap:wrap;margin-top:24px;padding-top:16px;border-top:1px solid var(--line);font-size:13px}#nvpop .nvfoot a{color:#C5C8F2}";
  document.head.appendChild(st);
})();
function nvPlain(t) { return String(t || "").replace(/^[^A-Za-z0-9]+/, "").trim(); }
function nvClose() { var p = document.getElementById("nvpop"); if (p) { p.remove(); try { if (MM_BACK) MM_BACK.focus(); } catch (e) { } } }
function nvOpen(inner, label) {
  nvClose(); MM_BACK = document.activeElement;
  var p = document.createElement("div"); p.id = "nvpop"; p.setAttribute("role", "dialog"); p.setAttribute("aria-modal", "true"); p.setAttribute("aria-label", label || "Menu");
  p.innerHTML = '<div class="nvb2"><button class="nvx" type="button" aria-label="Close" onclick="nvClose()">✕</button>' + inner + '</div>';
  p.addEventListener("click", function (e) { if (e.target === p) nvClose(); });
  document.body.appendChild(p); var f = p.querySelector(".nvg button,.nvgo"); if (f) f.focus(); return p;
}
document.addEventListener("keydown", function (e) { if (e.key === "Escape") nvClose(); });
/* one row of tool buttons. items = [[key,name],...]; plain strips the leading emoji; lock(item) may return a replacement button (the site's locked tools) */
function mmToolBtns(items, plain, lock) {
  return items.filter(function (t) { return !(typeof phone !== "undefined" && phone && (t[0] === "@pencil" || t[0] === "@wheel")); }).map(function (t) {
    var nm = plain ? nvPlain(t[1]) : t[1], l = lock && lock(t, nm);
    return l || '<button type="button" onclick="nvPick(\'' + t[0] + '\')">' + esc(nm) + '</button>';
  }).join("");
}
/* the Tools popup body: "Tools" heading + grid, then (when mine is given) "Mr. Miller only" + grid */
function mmToolsHTML(tools, mine, lock) {
  var h = '<h2 class="nvctr">Tools</h2><div class="nvg nvctr">' + mmToolBtns(tools, true, lock) + '</div>';
  if (mine) h += '<h3 class="nvctr">Mr. Miller only</h3><div class="nvg nvctr">' + mmToolBtns(mine, true, lock) + '</div>';
  return h;
}
