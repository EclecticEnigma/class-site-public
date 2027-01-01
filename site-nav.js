/* site-nav.js (Group E, 2026-11-29): nav bar, Labs page, Tools popup, rocket secret, pack-up clock, upcoming dates, Help page (My info + Codes).
   build-nav-tools.py appends this to every class-site page embed AFTER the page's own script, so these functions replace the page's own.
   Nothing private lives here: My info comes from the backend for the signed-in account only. */
var NV = { codes: {}, me: null, meAsked: 0, teach: null };
try { NV.codes = JSON.parse(localStorage.getItem("mmCodes") || "{}") || {}; } catch (e) { NV.codes = {}; }
function nvCall(q, cb) {
  var n = "mmNv" + Date.now() + Math.floor(Math.random() * 1e4), s = document.createElement("script"), done = false;
  var fin = function (d) { if (done) return; done = true; try { delete window[n]; } catch (e) { window[n] = undefined; } s.remove(); if (cb) cb(d); };
  if (window.MMKey && MMKey.on) { MMKey.jsonp(TOUR_API, Object.fromEntries(new URLSearchParams(q)), 9000, true).then(fin, function () { fin(null); }); return; } // 🔑 tokenkey.js: the key goes with it when needed
  window[n] = fin; s.onerror = function () { fin(null); }; setTimeout(function () { fin(null); }, 9000);
  s.src = TOUR_API + "?" + q + "&callback=" + n; document.head.appendChild(s);
}
function nvTeacher() { return !!(PUN && PUN.all); }

/* ---------- styles ---------- */
(function () {
  var st = document.createElement("style"); st.id = "nvcss";
  st.textContent =
    /* nav */
    ".snav .nvb{font-weight:600}" +
    ".snav{zoom:max(1,calc(.9/var(--z,1)))}@media (pointer:coarse){.snav{zoom:max(1,calc(1.12/var(--z,1)))}}" +   /* the page shrinks with the window (--z); keep the nav at least 90% size (112% on touch screens, so tabs are 40px tall); they wrap to more rows instead */
    ".snav a,.snav button{font-family:Lexend,Arial,sans-serif!important}" +
    /* phones: a tighter menu (fewer rows; tabs stay 44px tall with the touch zoom) with Desktop view in the same flow, and the day color + bell come before the search box,
       so the greeting, day color and bell fit the first screen of a 360x640 phone */
    "html body.phone .snav{zoom:1;padding:4px;margin:0 0 10px}html body.phone .snav a,html body.phone .snav button{min-height:44px;padding:6px 7px;margin:2px;font-size:15px}html body.phone .snav .snbr{display:none}html body.phone .snav .vw{margin:2px;font-size:14px}" +
    "html body.phone .wrap{display:flex;flex-direction:column}html body.phone .wrap>.top{display:contents}html body.phone .top>.tools{order:1}html body.phone #hero~*{order:2}" +
    "@media (max-width:560px){html body.phone #banner{height:120px}}html body.phone .hello{row-gap:2px}html body.phone #hero{margin-top:14px}html body.phone #hero .hero{gap:10px}html body.phone #hero .dayc{min-height:120px;padding:12px 14px}" +   /* a Look sets its font on buttons (Tools, Quizzes) but not links: pin the whole bar */
    /* popups (Tools, secret) */
    "#nvpop .nvsec{text-align:center;padding:18px 6px 6px}#nvpop .nvsec .big{font-size:60px;line-height:1;animation:nvbob 1.6s ease-in-out infinite}" +
    "@keyframes nvbob{50%{transform:translateY(-8px) rotate(-6deg)}}" +
    "#nvpop .nvsec h2{margin:10px 0 6px;text-align:center;font-size:30px;background:linear-gradient(90deg,#FFD36B,#F06BAA,#5FD3EA);-webkit-background-clip:text;background-clip:text;color:transparent}" +
    "#nvpop .nvsec p{margin:0 0 16px;color:#C5C8F2;font-size:16px}" +
    "#nvpop .nvgo{min-height:48px;padding:10px 28px;border-radius:14px;border:0;background:#7B61FF;color:#fff;font:700 17px Lexend,Arial,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(123,97,255,.5)}" +
    "#nvpop .nvsec i{position:absolute;color:#FFD36B;font-style:normal;animation:nvtw 1.8s ease-in-out infinite}@keyframes nvtw{50%{opacity:.2;transform:scale(.6)}}" +
    /* rocket */
    ".welcw{position:relative;display:flex}.welcw>.welc{flex:1}" +
    ".welc .ico[role=button]{cursor:pointer}" +
    ".rocket.nvhub{cursor:pointer}.rocket.nvhub:focus-visible{outline:3px solid var(--cyan);outline-offset:3px;border-radius:8px}" +
    "#today.nvdash{cursor:pointer;transition:background .15s,border-color .15s}#today.nvdash:hover,#today.nvdash:focus-visible{border-color:var(--cyan);background:color-mix(in srgb,var(--cyan) 16%,var(--panel))}#today.nvdash:focus-visible{outline:3px solid var(--cyan);outline-offset:2px}" +
    /* Labs page */
    "section[data-sec=Announcements]{display:flex;flex-direction:column}section[data-sec=Announcements]>h2,section[data-sec=Announcements]>.rule{order:-2}section[data-sec=Announcements]>.nvann{order:-1}.nvann .n a{color:var(--gold,#FFD36B);text-decoration:underline;overflow-wrap:anywhere}.labsub{text-align:center;color:var(--muted);margin:0 0 16px;font-size:15px}.labsecs{display:flex;flex-direction:column;gap:28px}@media (max-width:520px){.labsecs{gap:20px}}body.phone .labsecs{gap:20px}" +
    ".labgrid{display:flex;flex-wrap:wrap;justify-content:center;gap:16px}.labtile.labhid{opacity:.55;position:relative}.labhidtag{display:block;margin-top:4px;font:700 11px Lexend,Arial,sans-serif;font-style:normal;color:#ffd36b}" +
    /* one collapsible section per lab group (ELA, reading, math, extra credit, soccer), each with its own accent --sa that its tiles share; a section whose tiles a search hides goes too */
    "#out section.labsec{margin:0;padding:8px 12px;border-radius:24px;background:color-mix(in srgb,var(--sa) 9%,transparent);border:1px solid color-mix(in srgb,var(--sa) 35%,transparent)}.labsec>details[open]{padding-bottom:18px}" +
    ".labsec>details>summary{list-style:none;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px 14px;min-height:56px;padding:4px 8px;border-radius:16px;cursor:pointer}.labsec>details>summary::-webkit-details-marker{display:none}.labsec>details>summary:focus-visible{outline:3px solid var(--sa);outline-offset:2px}" +
    ".labsec>details>summary h2{margin:0;font:700 28px/1.2 Comfortaa,Lexend,sans-serif}.labchev{width:11px;height:11px;margin-top:-6px;border-right:3px solid var(--sa);border-bottom:3px solid var(--sa);rotate:45deg;transition:rotate .2s ease-out}.labsec>details[open]>summary .labchev{rotate:225deg;margin-top:6px}.labn{font:600 14px Lexend,Arial,sans-serif;color:var(--muted);padding:3px 10px;border-radius:999px;border:1px solid color-mix(in srgb,var(--sa) 50%,transparent)}" +
    ".labsec>details>p{text-align:center;color:var(--muted);margin:6px 0 18px;font-size:16px}#out section.labsec[style] .labtile{border-top-color:var(--sa)!important}.labsec:not(:has(.labtile:not([style*=none]))){display:none}@media (max-width:520px){#out section.labsec{padding-left:0;padding-right:0;border-width:1px 0;border-radius:0}}" +
    ".labtile{flex:0 1 436px;width:436px;max-width:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:stretch;gap:10px;text-align:left;padding:12px;border-radius:20px;background:var(--card);border:1px solid var(--line);border-top:6px solid var(--lc,#7B61FF);color:inherit;font:inherit;cursor:pointer;transition:translate .15s ease-out,box-shadow .15s ease-out}" +
    ".labmain{flex:0 1 888px;width:888px;flex-direction:row;gap:22px;padding:18px;border:2px solid var(--lc);border-top:8px solid var(--lc)!important;background:color-mix(in srgb,var(--lc) 13%,var(--card))}.labmain>.lwin,.labmain>.lmtx{flex:1 1 0;min-width:0}.lmtx{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:10px}.labtile.labmain .lmtx>b{font-size:clamp(28px,3.4vw,40px);line-height:1.1}.labtile.labmain small{font-size:16px;color:inherit}" +
    ".lmtag{font:700 13px Lexend,Arial,sans-serif;color:#12143D;background:var(--lc);padding:4px 12px;border-radius:999px}.lmk{display:flex;flex-wrap:wrap;gap:6px}.lmk i{font:600 13px Lexend,Arial,sans-serif;padding:4px 10px;border-radius:999px;border:1px solid color-mix(in srgb,var(--lc) 60%,transparent)}.lmgo{font:700 17px Lexend,Arial,sans-serif;color:#12143D;background:var(--lc);padding:11px 22px;border-radius:14px}@media (max-width:760px){.labmain{flex-direction:column;align-items:stretch}.labmain>.lwin,.labmain>.lmtx{flex:none}}" +
    "body.phone .labtile{flex-direction:column;align-items:stretch;width:100%}" +   // the phone rule for .card lays cards out sideways
    ".labtile:hover{translate:0 -3px;box-shadow:0 10px 24px rgba(0,0,0,.3)}.labtile:active{scale:.98}" +
    ".labtile b{font:700 20px Comfortaa,Lexend,sans-serif}.labtile small{color:var(--muted);font-size:14px;line-height:1.35}" +
    ".lwin{width:100%;align-self:stretch;height:200px;border-radius:12px;background:#0F1236;border:1px solid var(--line);overflow:hidden;display:flex;flex-direction:column}" +
        ".lwin .body{flex:1;padding:14px 18px;display:flex;flex-direction:column;justify-content:center;gap:9px;font-size:15px;position:relative}" +
    ".lwin .big{font:700 32px Comfortaa,Lexend,sans-serif;text-align:center;color:#fff}.lwin .opt{background:rgba(255,255,255,.1);border-radius:6px;padding:3px 8px;color:#dfe2ff}.lwin .opt.ok{background:rgba(61,220,151,.35);color:#fff}" +
    ".lwin .ln{height:6px;border-radius:3px;background:rgba(255,255,255,.18)}.lwin .ln.hl{background:#FFD36B;width:38%!important;animation:nvhl 2.4s ease-in-out infinite}@keyframes nvhl{50%{opacity:.5}}" +
    ".lwin .chips{display:flex;gap:5px;justify-content:center}.lwin .chip2{padding:8px 14px;border-radius:9px;font:700 18px Lexend,sans-serif;color:#12143D}" +
    ".lwin .pitch{position:absolute;inset:0;background:linear-gradient(#1f8f4e,#177a41)}.lwin .pitch u{position:absolute;width:9px;height:9px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px rgba(0,0,0,.25);text-decoration:none}" +
    ".lwin .pitch s{position:absolute;left:50%;top:0;bottom:0;border-left:2px solid rgba(255,255,255,.5)}.lwin .pitch .ball{background:#FFD36B;animation:nvball 3s ease-in-out infinite}@keyframes nvball{50%{transform:translate(40px,-14px)}}" +
    ".lwin .fl{display:flex;align-items:center;gap:12px}.lwin .tm{width:56px;height:56px;border-radius:50%;border:5px solid #86EBB4;border-right-color:rgba(255,255,255,.15);display:grid;place-items:center;font:700 15px Lexend,sans-serif;color:#fff;flex:none}.lwin .tm b{display:block}" +
    ".lwin .wd{display:flex;flex-wrap:wrap;gap:3px 6px;font-size:14px;color:#dfe2ff}.lwin .wd i{font-style:normal}.lwin .wd .on{background:#86EBB4;color:#0F1236;border-radius:4px;padding:0 3px;font-weight:700}.lwin .wd .miss{color:#FF8A8A;text-decoration:line-through}" +
    ".lwin .race{display:flex;align-items:center;gap:8px;font-size:13px;color:#dfe2ff}.lwin .race b{flex:none;width:22px;height:22px;border-radius:6px;display:grid;place-items:center;font:800 13px Lexend,sans-serif;color:#12143D}.lwin .race span{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.2)}.lwin .race em{font-style:normal;flex:none;width:62px}" +
    ".lwin .pas{font:14px/1.7 Georgia,serif;color:#e6e8ff}.lwin .pas mark{background:#FFE066;color:#12143D;padding:0 2px;border-radius:3px}.lwin .pas .ci{border:2px solid #FF8FB5;border-radius:50%;padding:0 5px}.lwin .pas u{text-decoration-color:#7FE0F2;text-decoration-thickness:2px}" +
    ".lwin .note{align-self:flex-end;background:#FFE066;color:#12143D;border-radius:8px 8px 2px 8px;padding:3px 8px;font:700 12px Lexend,sans-serif}" +
    ".lwin .bad{color:#FF8A8A;text-decoration:underline wavy #FF6B6B}.lwin .fix{color:#3DDC97;font-weight:700}" +
    "@media (prefers-reduced-motion:reduce){.labtile,.labchev,#nvpop *,.lwin *{animation:none!important;transition:none!important}}" +
    /* Help: My info + Codes */
    ".nvsecH{text-align:center}.nvmi{max-width:560px;margin:0 auto;display:flex;flex-direction:column;gap:8px}" +
    ".nvrow{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:8px 10px 8px 14px;text-align:left}" +
    ".nvrow .k{flex:0 0 130px;font-size:13px;color:var(--muted)}.nvrow .v{flex:1;min-width:0;font:600 16px Lexend,Arial,sans-serif;overflow-wrap:anywhere}" +
    ".nvrow button{flex:0 0 auto;min-height:36px;padding:6px 12px;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.08);color:#fff;font:600 13px Lexend,Arial,sans-serif;cursor:pointer}" +
    ".nvrow button:hover{background:rgba(255,255,255,.18)}.nvrow button.ok{background:#2e7d32;border-color:#2e7d32}" +
    ".nvrow .nvpwf{flex:1;min-width:0;height:44px;margin:-4px 0;border:0;background:transparent;color-scheme:normal}" +
    ".nvcg{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;text-align:center}" +
    ".nvc{position:relative;flex:0 1 250px;width:250px;max-width:100%;box-sizing:border-box;align-items:center;display:flex;flex-direction:column;gap:8px;background:var(--card);border:1px solid var(--line);border-top:6px solid var(--ac,#5FD3EA);border-radius:18px;padding:14px}" +
    ".nvc .hd{display:flex;flex-direction:column;align-items:center;gap:6px;text-decoration:none;color:inherit}.nvc .lg{width:44px;height:44px;border-radius:12px;background:#fff;object-fit:contain;padding:5px;flex:0 0 44px}" +
    ".nvc .lge{width:44px;height:44px;border-radius:12px;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font-size:24px;flex:0 0 44px}" +
    ".nvc .nm{font:700 16px Lexend,Arial,sans-serif;line-height:1.2}.nvc .sb{font-size:12px;color:var(--muted)}" +
    ".nvc .cd{align-self:stretch;justify-content:center;display:flex;align-items:center;gap:8px;background:rgba(0,0,0,.25);border-radius:10px;padding:6px 6px 6px 12px}.nvc .cd code{flex:1;text-align:center;font:700 17px ui-monospace,Menlo,monospace;letter-spacing:.04em;overflow-wrap:anywhere}" +
    ".nvc .cd button,.nvc .ed button,.nvbtn{min-height:34px;padding:5px 12px;border-radius:10px;border:1px solid var(--line);background:rgba(255,255,255,.08);color:#fff;font:600 13px Lexend,Arial,sans-serif;cursor:pointer}" +
    ".nvc .cd button.ok{background:#2e7d32;border-color:#2e7d32}.nvc .none{font-size:13px;color:var(--muted)}.nvc .todo{align-self:center;font-size:12px;font-weight:700;color:#12143D;background:#FFD36B;border-radius:999px;padding:2px 10px;align-self:flex-start}" +
    ".nvc .ed{align-self:stretch;display:flex;gap:6px;flex-wrap:wrap}.nvc .dx{position:absolute;top:8px;right:8px;width:28px;height:28px;border-radius:50%;border:1px solid var(--line);background:rgba(255,255,255,.08);color:#fff;font-size:13px;line-height:1;cursor:pointer;padding:0}.nvc .dx:hover{background:#c0392b;border-color:#c0392b}.nvc .ed input,.nvadd input{flex:1;min-width:0;font:inherit;padding:7px 10px;border-radius:10px;border:1px solid var(--line);background:var(--panel);color:#fff}" +
    ".nvtrack{margin:0 auto 4px;max-width:760px;text-align:left;font-size:14px;font-weight:700;color:var(--muted)}.nvadd{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:0 auto 14px;max-width:760px}" +
    /* upcoming dates */
    ".dbox.rng{flex-basis:98px}.dbox .d.rng{font-size:18px;white-space:nowrap}.dbox.rng .m{font-size:11px;letter-spacing:.5px;white-space:nowrap}.dbox.rng .w{white-space:nowrap}" +
    ".dates .dsub{grid-column:1/-1;margin:8px 0 0;font:700 13px Lexend,Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);text-align:left}" +
    /* pack-up clock: the whole window, never scrolls */
    "html.packup,body.packup{overflow:hidden!important;height:100%;overscroll-behavior:none}" +
    "body.packup .wrap{zoom:1!important;width:100%!important;max-width:none;padding:0!important;margin:0!important}" +
    "body.packup #hero{margin:0!important}" +
    "body.packup #hero>.hero.pk{position:fixed;inset:0;z-index:2147480000;margin:0!important;display:flex!important;align-items:center;justify-content:center;background:var(--bg,#12143D);overflow:hidden;padding:2vmin}" +
    "body.packup .hero.pk>.clock{width:100%;height:100%;max-height:100%;min-height:0!important;overflow:hidden;display:flex;flex-direction:column;justify-content:center;border-radius:0;border:0}" +
    "body.packup .hero.pk .clock .pkp{margin-top:2vh}body.packup .hero.pk .clock .pkl{gap:1vmin 1.6vmin;max-height:36vh;overflow:hidden;justify-content:center}" +
    "body.packup .hero.pk .clock .pkn span{padding:calc(.8vmin*var(--pks,1)) calc(2.2vmin*var(--pks,1));font-size:calc(clamp(13px,3vmin,30px)*var(--pks,1))}body.packup .hero.pk .clock .pkn b{font-size:calc(clamp(10px,1.8vmin,18px)*var(--pks,1))}" +
    ".pkx{position:absolute;top:14px;right:14px;z-index:3;width:52px;height:52px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(255,255,255,.12);color:#fff;font-size:24px;line-height:1;cursor:pointer}.pkx:hover{background:rgba(255,255,255,.28)}";
  document.head.appendChild(st);
})();

/* ---------- generic popup ---------- */
/* locked tools (points unlocks) are the site's own business; the button markup is shared (tools-menu.js) */
function nvLock(t, nm) { var k = PUNT[t[0]]; if (k && !pUn(k)) { var u = pUnOf(k); return '<button type="button" class="plk" onclick="pUnTap(this,\'' + k + '\')">🔒 ' + esc(nm) + '<small>' + Number(u[2]).toLocaleString() + ' points</small></button>'; } return ""; }
function nvItems(groups, plain) { return groups.map(function (gi) { return mmToolBtns(nvMenu(TOOL_MENU[gi][1]), plain, nvLock); }).join(""); }
function nvPick(k) { nvClose(); toolOpen(k); }

/* ---------- Tools popup (item 60): everyone sees the normal tools; Mr. Miller's account also sees his locked tools ---------- */
function nvTools() {
  toolsClose();
  var t = nvTeacher(), h = mmToolsHTML(TOOL_MENU[0][1], t ? TOOL_MENU[2][1] : null, nvLock);
  if (t) { try { localStorage.setItem("mmWasTeacher", "1"); } catch (e) { } }
  else { var was = false; try { was = !!localStorage.getItem("mmWasTeacher"); } catch (e) { } if (was) h += '<p class="nvhint">Don’t see your locked tools? Sign in to Chrome as jmiller@gdoe.net, then reload this page.</p>'; }
  h += '<div class="nvfoot nvctr"><a href="#" onclick="nvClose();siteTour(true);return false">Take the site tour</a></div>';
  nvOpen(h, "Tools");
}

/* ---------- rocket secret (item 61) ---------- */
function nvFound() { var f = false; try { f = !!localStorage.getItem("mmFound"); } catch (e) { } return !!(f || (PUN && PUN.found)); }
function nvRocket() {
  if (nvFound()) return nvSecret();
  var s = ""; for (var i = 0; i < 9; i++) s += '<i style="left:' + (6 + i * 11) + '%;top:' + (8 + (i * 37) % 70) + '%;animation-delay:' + (i * .2).toFixed(1) + 's">✦</i>';
  nvOpen('<div class="nvsec">' + s + '<div class="big">🚀</div><h2>You found a secret!</h2><p>Not many people spot the rocket. Something hidden is waiting for you.</p><button type="button" class="nvgo" onclick="nvFoundGo()">Continue</button></div>', "You found a secret");
}
function nvFoundGo() {
  try { localStorage.setItem("mmFound", "1"); } catch (e) { }
  if (PUN) PUN.found = true;
  try { localStorage.setItem("mmUnl", JSON.stringify(PUN || { ids: [], earned: 0, all: false, found: true })); } catch (e) { }
  nvCall("action=secretfound&collection=labs");   // remembered for this account
  nvSecret();
}
function nvSecret() {
  nvOpen('<h2>The secret</h2><p class="nvhint" style="margin:0 0 6px">All the quizzes and the escape room.</p><h3>Quizzes</h3><div class="nvg">' + nvItems([3], false) + '</div><h3>Escape room</h3><div class="nvg">' + nvItems([5], false) + '</div>', "The secret");
}
function welcomeHTML() {
  /* the welcome tab (rocket secret) is always the welcome; announcements live in the Announcements section */
  var x = { t: "Welcome to Mr. Miller's ELA!", n: "Check this site every day for homework, games and links. Bookmark it!", i: "🚀" }, inner = '<div class="ico" role="button" tabindex="0" aria-label="Rocket" onclick="event.preventDefault();event.stopPropagation();nvRocket()" onkeydown="if(event.key===\'Enter\'){event.preventDefault();event.stopPropagation();nvRocket()}">' + esc(x.i || "🚀") + '</div><div class="t">' + esc(x.t) + '</div>' + (x.n ? '<div class="n">' + esc(x.n) + '</div>' : '');
  var tile = x.u ? '<a class="welc" href="' + esc(x.u) + '" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">' + inner + '</a>' : '<div class="welc">' + inner + '</div>';
  return '<div class="welcw">' + tile + '</div>';
}

/* ---------- nav bar (items 59, 60, 61) ---------- */
SNAV = [["Home", "home", "Home"], ["Homework", "homework", "Homework"], ["Resources", "class-resources", "Resources"], ["Intervention", "intervention", "Intervention"], ["Labs", "labs", "Labs"], ["Games", "games", "Games"], ["Tools", "teacher-tools", "Tools"], ["Help", "help", "Help"], ["Quizzes", "", "🏅"]];
TITLES.Labs = "🧪 Labs";
TABS = [["Home", "🏠"], ["Homework", "📝"], ["Resources", "📚"], ["Intervention", "🧩"], ["Labs", "🧪"], ["Games", "🎮"], ["Help", "🛟"]];
if (HH_PAGES.indexOf("Labs") < 0) HH_PAGES.push("Labs");
function snavDraw() {
  var n = document.getElementById("snav"); if (!n) return;
  var canFlip = typeof HH_PAGES !== "undefined" && HH_PAGES.indexOf(PAGE) >= 0;
  n.innerHTML = SNAV.map(function (x) {
    var on = PAGE === x[0] || (PAGE === "Phone" && x[0] === "Home");
    if (x[0] === "Tools") return '<button type="button" class="nvb" id="tbtn" onclick="nvTools()" aria-haspopup="dialog">Tools</button>';
    if (x[0] === "Quizzes") return '<button class="ic" id="qbtn" onclick="toolsMenu(event,2)" onmouseenter="toolsHover(2)" title="Quizzes" aria-label="Quizzes" aria-haspopup="true" aria-expanded="false">🏅</button>';
    return '<a href="' + SITE_BASE + x[1] + '" target="_top" onclick="return snavGo(\'' + x[0] + '\')"' + (on ? ' class="on" aria-current="page"' : '') + '>' + x[2] + '</a>';
  }).join("") + (canFlip && (phone || isHandheld()) ? '<span class="snbr"></span><button class="vw" onclick="' + (phone ? 'hhOff()' : 'hhOn()') + '">' + (phone ? '💻&nbsp; Desktop view' : '📱&nbsp; Phone view') + '</button>' : '');
}

/* ---------- Labs page (item 59): a tile and a small window preview for each lab; no pets here ---------- */
/* [color, description]. The color is no longer used: each tile takes its section's accent (labsPageHTML). Kept so other branches' edits to these lines still apply. */
var LAB_INFO = {
  "soccer-iq": ["#3DDC97", "Soccer terms, formations, plays, offside and game decisions."],
  "vocab-lab": ["#7FE0F2", "This week’s words: cards, practice, writing and games."],
  "fluency-lab": ["#86EBB4", "Timed reading. Beat your words correct per minute."],
  "math-facts": ["#FFD36B", "Drills in any topic, with step-by-step breakdowns."],
  "morph-lab": ["#B9A6FF", "Build and break words with prefixes, suffixes and roots."],
  "passage-proof": ["#FFB385", "Find and fix the mistakes in a passage."],
  "grammar-lab": ["#8FB4FF", "This week’s rules: learn, spot, write."],
  "revision-lab": ["#C9A7FF", "Turn a weak draft into a strong one, and explain what you changed."],
  "writing-lab": ["#FF9EC4", "Plan, draft and fix your own writing, step by step."],
  "annotation-lab": ["#FFE066", "Mark up a passage: main idea, evidence and questions."],
  "spelling-lab": ["#9BE564", "This week’s spelling words: say, build and check them."],
  "fractions-lab": ["#FFA94D", "Compare, add and build fractions."],
  "money-lab": ["#5EDC9A", "Count coins, make change and solve money problems."],
  "time-lab": ["#6CC8FF", "Read clocks and work out elapsed time."],
  "measurement-lab": ["#C3A6FF", "Measure, convert and compare lengths, weights and more."],
  "map-lab": ["#4FD1C5", "Guam, Marianas, Oceania, USA and the world: find, name, play."],
  "story-lab": ["#F6A5C0", "Read a story, make a choice, and see where it leads."],
  "expressions-lab": ["#FF9F6B", "Idioms and sayings: what they really mean and when to use them."],
  "word-problems-lab": ["#6BD0A8", "Pick out the facts, choose the operation, solve and check."],
  "sentence-lab": ["#FFB86B", "Sentence types, combining, run-ons and extra info: build stronger sentences."],
  "wordplay-lab": ["#E58BF0", "Puns, anagrams, palindromes and other tricks with words."],
  "literary-devices-lab": ["#8BC0FF", "Spot metaphors, personification, irony and more in real lines."],
  "works-cited-lab": ["#D9C27A", "Check sources, use their facts and give credit."],
  "typing-lab": ["#7FD1AE", "Learn the keys, type faster, then write and publish up to three pages."],
  "discussion-lab": ["#E0A15E", "Our class corkboard: practice good talk, pin your note, answer a classmate."],
  "packet-lab": ["#F2C14E", "Your packet from Mr. Miller: labs, quizzes and tasks in one place."],
  "coaching-lab": ["#5BC0EB", "Practice planner, coach board, plays and tactics. Only you see this."]
};
function nvPrev(k) {
  var w = function (title, body) { return '<div class="lwin" aria-hidden="true"><div class="body">' + body + '</div></div>'; };
  var ln = function (wd, c) { return '<div class="ln ' + (c || "") + '" style="width:' + wd + '%"></div>'; };
  switch (k) {
    case "soccer-iq": return w("Soccer Labs", '<div class="pitch"><s></s><u style="left:18%;top:30%"></u><u style="left:30%;top:62%"></u><u style="left:62%;top:25%;background:#FF6B6B"></u><u style="left:74%;top:60%;background:#FF6B6B"></u><u class="ball" style="left:46%;top:46%"></u></div>');
    case "vocab-lab": return w("Vocab Lab", '<div class="big">ephemeral</div><div class="opt">lasting a short time</div><div class="opt ok">✓ short-lived</div>');
    case "fluency-lab": return w("Fluency Lab", '<div class="fl"><div class="tm"><b>0:42</b></div><div class="wd"><i>The</i><i>storm</i><i>rolled</i><i class="on">across</i><i>the</i><i class="miss">island</i><i>and</i><i>the</i><i>waves</i><i>grew</i></div></div><div style="text-align:right;color:#86EBB4;font-weight:700">128 WCPM</div>');
    case "math-facts": return w("Math Facts Lab", '<div class="big">7 × 8 = ?</div><div class="chips"><span class="chip2" style="background:#FFD36B">54</span><span class="chip2" style="background:#3DDC97">56</span><span class="chip2" style="background:#F79CC6">63</span></div>');
    case "morph-lab": return w("Morphology Lab", '<div class="chips"><span class="chip2" style="background:#B9A6FF">un</span><span class="chip2" style="background:#FFD36B">break</span><span class="chip2" style="background:#7FE0F2">able</span></div><div style="text-align:center;color:#C5C8F2">not able to be broken</div>');
    case "passage-proof": return w("Proofreading Lab", '<div>The dogs <span class="bad">runs</span> to the park.</div>' + ln(80) + '<div>→ <span class="fix">run</span></div>');
    case "grammar-lab": return w("Grammar Lab", '<div class="chips"><span class="chip2" style="background:#8FB4FF">The cat</span><span class="chip2" style="background:#FFD36B">sleeps</span></div><div style="text-align:center;color:#C5C8F2">subject · verb</div>');
    case "revision-lab": return w("Revision Lab", '<div class="pas"><s style="opacity:.6">It was a good day.</s></div><div class="pas"><mark>I held Mom\u2019s hand all the way home.</mark></div><div class="note">Before \u2192 After</div>');
    case "writing-lab": return w("Writing Lab", [["R", "Restate", "#FF9EC4", 90], ["A", "Answer", "#FFD36B", 70], ["C", "Cite", "#7FE0F2", 80], ["E", "Explain", "#86EBB4", 95]].map(function (r) { return '<div class="race"><b style="background:' + r[2] + '">' + r[0] + '</b><em>' + r[1] + '</em><span style="max-width:' + r[3] + '%"></span></div>'; }).join(""));
    case "annotation-lab": return w("Annotation Lab", '<div class="pas">The <span class="ci">reef</span> <mark>protects the shore</mark> from <u>big waves</u>, so people fish there.</div><div class="note">💡 main idea</div>');
    case "spelling-lab": return w("Spelling Lab", '<div class="big">nec·es·sar·y</div><div class="chips"><span class="chip2" style="background:#9BE564">say it</span><span class="chip2" style="background:#FFD36B">build it</span></div>');
    case "fractions-lab": {   /* two fraction bars, no emoji */
      var fb = function (n, d, c) { var h = ""; for (var q = 0; q < d; q++) h += '<i style="flex:1;border-radius:4px;background:' + (q < n ? c : "rgba(255,255,255,.14)") + '"></i>'; return '<div style="display:flex;gap:3px;height:30px;flex:1">' + h + '</div>'; };
      return w("Fractions Lab", '<div class="big">3/4 &gt; 2/3</div><div style="display:flex;align-items:center;gap:10px"><b style="width:30px;text-align:right">3/4</b>' + fb(3, 4, "#FFA94D") + '</div><div style="display:flex;align-items:center;gap:10px"><b style="width:30px;text-align:right">2/3</b>' + fb(2, 3, "#7FE0F2") + '</div>');
    }
    case "money-lab": return w("Money Lab", '<div class="big">$5.00 − $3.65</div><div class="chips"><span class="chip2" style="background:#FFD36B">$1.25</span><span class="chip2" style="background:#5EDC9A">$1.35 ✓</span></div>');
    case "time-lab": {   /* a clock face and the elapsed-time line */
      var tk = ""; for (var q = 0; q < 12; q++) { var a = q * Math.PI / 6; tk += '<line x1="' + (60 + 50 * Math.sin(a)).toFixed(1) + '" y1="' + (60 - 50 * Math.cos(a)).toFixed(1) + '" x2="' + (60 + 56 * Math.sin(a)).toFixed(1) + '" y2="' + (60 - 56 * Math.cos(a)).toFixed(1) + '" stroke="#C5C8F2" stroke-width="3" stroke-linecap="round"/>'; }
      var hh = 112.5 * Math.PI / 180;   /* 3:45 */
      return w("Time Lab", '<div style="display:flex;align-items:center;gap:18px;justify-content:center"><svg viewBox="0 0 120 120" width="150" height="150" style="flex:none"><circle cx="60" cy="60" r="58" fill="#1C1F5A" stroke="#6CC8FF" stroke-width="4"/>' + tk + '<line x1="60" y1="60" x2="' + (60 + 30 * Math.sin(hh)).toFixed(1) + '" y2="' + (60 - 30 * Math.cos(hh)).toFixed(1) + '" stroke="#FFD36B" stroke-width="6" stroke-linecap="round"/><line x1="60" y1="60" x2="14" y2="60" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="60" r="4" fill="#6CC8FF"/></svg>' +
        '<div style="flex:1;max-width:190px"><div style="display:flex;justify-content:space-between;font:700 18px Lexend,sans-serif"><span>3:45</span><span style="color:#6CC8FF">5:15</span></div><div style="position:relative;height:10px;margin:6px 0 8px;border-radius:5px;background:rgba(255,255,255,.18)"><i style="position:absolute;left:0;right:0;top:0;bottom:0;border-radius:5px;background:linear-gradient(90deg,#FFD36B,#6CC8FF)"></i></div><div style="text-align:center;font-weight:700;color:#C5C8F2">1 h 30 min later</div></div></div>');
    }
    case "measurement-lab": {   /* a ruler with a measured bar */
      var rt = ""; for (var q = 0; q <= 24; q++) rt += '<line x1="' + (8 + q * 14) + '" y1="0" x2="' + (8 + q * 14) + '" y2="' + (q % 4 ? 8 : 16) + '" stroke="#12143D" stroke-width="2"/>' + (q % 4 === 0 ? '<text x="' + (8 + q * 14) + '" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#12143D">' + (q / 4) + '</text>' : "");
      return w("Measurement Lab", '<div class="big">2 ft = 24 in</div><svg viewBox="0 0 352 70" style="width:100%;height:auto"><rect x="8" y="2" width="286" height="16" rx="4" fill="#C3A6FF"/><rect x="2" y="26" width="348" height="40" rx="6" fill="#FFD36B"/><g transform="translate(0,26)">' + rt + '</g></svg>');
    }
    case "map-lab": {   /* Guam in three sections, Inarajan lit, a question mark beside it */
      /* real village outlines from map-lab.html: North teal, Central blue, South green, Inarajan gold */
      return w("Map Lab", '<div style="display:flex;align-items:center;justify-content:center;gap:26px;height:100%"><svg viewBox="5 5 820 1015" style="height:100%;max-height:176px;width:auto" stroke="#0F1236" stroke-width="4" stroke-linejoin="round"><path d="M588 12L600 87L607 113L610 140L620 201L626 205L626 247L631 278L624 316L624 332L626 338L614 342L614 409L610 414L612 422L614 424L628 416L637 412L645 413L652 409L655 404L665 395L662 387L662 379L665 375L670 373L674 373L678 366L681 366L690 358L698 358L702 354L710 352L712 353L716 352L731 344L739 343L747 336L751 329L752 322L760 307L759 304L761 294L769 280L770 280L779 261L778 254L775 249L776 246L775 239L780 224L788 219L791 215L795 213L800 205L804 198L804 186L807 176L811 167L812 167L812 164L813 164L812 163L814 163L816 160L819 151L816 146L807 143L791 146L780 144L769 145L766 143L759 141L754 144L748 145L721 139L702 132L697 128L694 115L689 103L682 93L682 91L668 75L660 70L637 36L609 17L598 13L588 12Z" fill="#4FD1C5"/><path d="M466 282L471 289L482 339L496 378L492 385L493 393L503 387L505 392L528 391L528 395L549 393L561 396L572 392L577 393L581 391L614 391L614 342L626 338L624 332L624 316L631 278L626 247L626 205L620 201L610 140L607 113L600 87L588 12L577 19L569 27L556 55L533 85L529 118L531 122L531 130L533 134L532 137L533 140L532 143L533 150L535 153L534 157L532 159L532 166L527 178L520 186L518 194L521 197L519 201L516 203L513 202L513 204L505 210L501 215L503 217L500 217L498 219L496 224L497 227L489 238L487 246L483 249L479 250L479 252L476 255L474 254L472 256L474 258L474 261L471 273L465 281L466 282Z" fill="#4FD1C5"/><path d="M368 441L372 440L375 436L382 434L397 435L415 427L432 417L447 413L446 411L465 400L483 393L493 393L492 385L496 378L482 339L471 289L466 282L460 292L450 303L450 307L454 312L454 327L455 328L453 336L454 338L459 339L461 342L457 353L448 368L438 375L421 380L416 378L412 374L405 370L392 374L385 374L378 381L372 391L374 396L374 402L384 404L386 413L382 423L372 436L368 439L368 441Z" fill="#4FD1C5"/><path d="M408 484L414 488L415 491L423 495L423 498L429 500L431 494L437 495L438 493L443 493L444 495L446 496L449 495L516 496L519 490L524 486L524 428L528 391L505 392L503 387L493 393L483 393L465 400L446 411L447 413L432 417L415 427L397 435L398 452L411 473L411 478L408 484Z" fill="#4FD1C5"/><path d="M401 485L404 489L408 491L411 535L421 536L421 538L427 541L428 570L430 570L440 565L446 570L459 570L464 568L467 563L469 554L479 542L486 537L490 532L496 533L507 530L510 526L509 524L512 524L516 521L515 520L518 520L522 517L526 510L524 505L528 506L532 501L538 492L542 491L542 488L548 488L555 482L557 483L558 481L564 481L568 478L581 462L587 459L590 452L596 447L600 441L611 432L614 424L612 422L610 414L614 409L614 391L581 391L577 393L572 392L561 396L549 393L528 395L524 428L524 486L519 490L516 496L449 495L446 496L444 495L443 493L438 493L437 495L431 494L429 500L423 498L423 495L415 491L414 488L408 484L401 485Z" fill="#4FD1C5"/><path d="M275 442L276 444L283 444L281 449L284 449L285 452L286 449L298 449L301 451L315 452L319 456L319 459L330 463L332 470L336 470L337 473L346 479L353 474L353 472L349 466L350 459L346 453L348 447L357 446L368 441L368 439L354 444L338 444L338 446L336 436L330 434L329 437L319 436L319 438L322 439L322 445L310 445L299 441L282 443L281 440L276 436L275 438L276 441L275 442Z" fill="#7FE0F2"/><path d="M331 495L334 497L338 496L344 498L346 498L349 500L350 502L354 502L357 506L365 509L365 506L369 500L370 496L375 494L380 487L358 470L353 472L353 474L346 479L337 473L336 470L332 470L331 495Z" fill="#7FE0F2"/><path d="M303 498L331 495L332 470L330 463L319 459L319 456L315 452L301 451L298 449L286 449L285 452L284 450L286 453L291 455L306 467L308 475L305 482L300 483L299 485L300 486L298 486L299 492L303 498Z" fill="#7FE0F2"/><path d="M353 472L358 470L380 487L384 488L384 486L386 486L389 488L396 483L401 485L408 484L411 478L411 473L398 452L397 435L382 434L375 436L372 440L368 441L357 446L348 447L346 453L350 459L349 466L353 472Z" fill="#7FE0F2"/><path d="M223 460L225 463L223 468L223 471L226 478L229 483L227 487L224 489L233 548L234 550L246 538L255 535L256 536L266 529L271 530L273 529L275 531L275 526L282 532L283 534L286 535L286 537L290 537L290 534L292 534L293 538L297 536L295 541L297 542L299 545L301 545L302 548L304 547L304 550L307 548L309 549L311 546L313 548L316 547L320 548L320 537L322 527L310 525L317 520L299 492L298 486L300 486L299 485L300 483L305 482L308 475L306 467L291 455L286 453L284 449L281 449L283 444L276 444L275 442L262 446L260 448L247 455L232 454L227 450L227 448L225 447L223 449L223 460Z" fill="#7FE0F2"/><path d="M26 501L128 523L128 546L151 566L155 579L161 586L162 590L166 600L170 600L173 602L177 603L180 608L182 607L189 610L191 607L200 603L208 597L210 590L206 581L210 577L209 572L221 561L223 552L227 546L233 545L224 489L227 487L229 483L226 478L223 471L223 468L225 463L223 460L214 467L205 468L202 471L188 476L188 478L183 479L176 475L175 473L176 470L174 469L164 472L160 476L149 481L137 479L118 474L116 476L60 476L54 479L42 490L32 494L26 501Z" fill="#7FE0F2"/><path d="M303 498L317 520L310 525L322 527L320 537L320 550L324 551L329 547L330 550L334 548L334 546L337 547L336 545L339 544L340 546L342 544L343 547L348 548L351 551L352 557L355 556L355 558L356 555L360 559L359 563L362 562L361 567L362 569L364 569L364 570L366 569L372 570L370 574L372 574L373 576L375 575L375 577L377 575L381 578L382 578L382 576L384 578L386 577L385 580L389 579L390 578L390 582L392 583L393 581L392 586L394 586L399 584L401 579L405 580L407 582L412 575L428 570L427 541L421 538L421 536L411 535L408 491L404 489L401 485L396 483L389 488L386 486L384 486L384 488L380 487L375 494L370 496L369 500L365 506L365 509L357 506L354 502L350 502L349 500L346 498L344 498L338 496L334 497L331 495L303 498Z" fill="#7FE0F2"/><path d="M210 590L260 665L260 713L284 708L335 713L337 710L337 705L346 703L348 707L353 709L362 708L362 713L366 717L369 719L371 718L375 719L373 716L380 705L380 692L385 681L387 668L388 666L393 666L388 665L388 661L386 660L385 662L383 655L378 651L381 647L389 648L394 641L400 637L403 630L401 623L406 616L406 611L415 607L419 602L417 597L410 595L408 590L407 582L405 580L401 579L399 584L394 586L392 586L393 581L392 583L390 582L390 578L389 579L385 580L386 577L384 578L382 576L382 578L381 578L377 575L375 577L375 575L373 576L372 574L370 574L372 570L366 569L364 570L364 569L362 569L362 562L359 563L360 559L356 555L355 558L355 556L352 557L351 551L348 548L343 547L342 544L340 546L339 544L336 545L337 547L334 546L334 548L330 550L329 547L324 551L320 550L320 548L316 547L313 548L311 546L309 549L307 548L304 550L304 547L302 548L301 545L299 545L297 542L295 541L297 536L293 538L292 534L290 534L290 537L286 537L286 535L283 534L282 532L275 526L275 531L273 529L271 530L266 529L256 536L255 535L246 538L234 550L233 548L233 545L227 546L223 552L221 561L209 572L210 577L206 581L210 590Z" fill="#9BE564"/><path d="M119 632L124 634L127 640L130 640L131 648L130 651L134 654L134 655L131 655L126 657L128 660L128 662L133 679L172 716L190 730L212 752L216 753L223 749L223 738L234 737L236 739L240 737L242 738L247 736L250 738L256 736L258 740L260 739L260 665L210 590L208 597L200 603L191 607L189 610L182 607L180 608L177 603L173 602L170 600L166 600L162 590L161 586L155 579L151 566L128 546L128 523L26 501L12 518L13 521L12 523L16 528L19 536L26 543L48 551L56 558L61 560L62 568L65 575L64 583L70 590L74 592L78 590L81 591L84 595L81 598L84 600L88 598L95 598L101 600L106 603L114 615L115 623L113 624L118 627L117 630L119 632Z" fill="#9BE564"/><path d="M53 779L138 807L139 809L220 770L214 766L218 761L218 757L216 753L212 752L190 730L172 716L133 679L128 662L128 660L126 657L131 655L134 655L134 654L130 651L131 648L130 640L127 640L124 634L119 632L119 639L113 651L114 658L110 664L102 669L102 672L92 690L94 700L91 708L90 710L90 713L88 714L90 716L86 720L87 727L74 752L72 761L69 762L63 774L53 779Z" fill="#9BE564"/><path d="M139 809L147 818L177 881L199 869L224 876L227 871L226 869L232 867L232 865L237 861L236 860L242 857L242 856L253 864L255 861L259 860L261 861L260 858L269 854L274 854L275 852L273 848L276 849L276 843L281 839L283 830L288 829L286 825L295 824L296 820L299 819L297 814L302 812L305 812L309 815L313 814L314 812L316 813L317 810L325 813L328 809L324 807L324 805L322 805L323 801L320 802L320 801L322 799L326 798L329 793L333 791L335 792L336 790L334 789L336 789L336 787L341 790L346 794L349 793L350 786L353 784L355 785L354 787L374 791L375 787L378 785L380 779L378 777L380 775L377 770L379 766L378 756L380 752L378 745L378 727L375 719L371 718L369 719L362 713L362 708L353 709L348 707L346 703L337 705L337 710L335 713L284 708L260 713L260 739L258 740L256 736L250 738L247 736L242 738L240 737L236 739L234 737L223 738L223 749L216 753L218 757L218 761L214 766L220 770L139 809Z" fill="#9BE564"/><path d="M118 917L118 915L126 915L132 913L133 916L141 917L142 921L149 918L157 912L157 920L190 932L177 881L147 818L138 807L53 779L61 785L74 787L75 792L79 792L86 801L86 807L88 808L86 809L91 809L94 812L88 827L93 833L98 834L106 840L106 843L104 845L96 845L95 847L96 851L97 850L95 853L98 856L100 860L99 863L99 861L101 864L106 863L107 864L107 868L105 869L104 874L104 877L106 876L108 883L111 882L119 884L115 889L106 894L108 895L107 896L105 896L106 905L110 912L118 917Z" fill="#9BE564"/><path d="M253 1000L250 998L251 991L250 986L248 983L244 981L244 979L240 977L239 973L236 973L232 964L233 959L230 954L226 953L224 955L220 955L221 954L213 949L210 943L207 943L205 939L201 938L196 935L193 936L193 934L191 934L190 932L157 920L157 912L149 918L142 921L141 917L133 916L132 913L126 915L118 915L117 928L120 934L121 939L116 950L123 959L135 967L140 971L144 972L144 974L146 975L145 979L147 986L154 992L168 993L170 990L171 991L170 988L171 990L171 988L174 988L177 993L177 996L181 1000L192 1001L205 1009L222 1012L243 1007L249 1002L253 1000Z" fill="#9BE564"/><path d="M177 881L190 932L191 934L193 934L193 936L196 935L201 938L205 939L207 943L210 943L213 949L221 954L220 955L224 955L226 953L230 954L233 959L232 964L236 973L239 973L240 977L244 979L244 981L248 983L250 986L251 991L250 998L257 1004L256 1008L259 1010L261 1009L261 1011L266 1012L267 1010L265 1009L266 1008L269 1007L270 1011L272 1011L271 1005L278 1001L282 1000L280 999L282 996L286 997L286 994L291 984L294 980L297 981L296 977L298 971L305 970L306 972L308 967L311 966L309 961L299 962L298 958L309 957L315 952L319 950L321 951L320 950L323 949L325 950L328 947L328 942L324 941L320 937L322 932L324 932L331 938L334 939L335 941L337 941L350 929L348 925L346 925L346 922L348 921L350 924L352 924L358 919L359 912L356 908L359 902L368 896L373 890L375 887L374 885L380 872L377 844L381 831L380 820L381 811L377 805L377 797L374 794L374 791L354 787L355 785L353 784L350 786L349 793L346 794L341 790L336 787L336 789L334 789L336 790L335 792L333 791L329 793L326 798L322 799L320 801L320 802L323 801L322 805L324 805L324 807L328 809L325 813L317 810L316 813L314 812L313 814L309 815L305 812L302 812L297 814L299 819L296 820L295 824L286 825L288 829L283 830L281 839L276 843L276 849L273 848L275 852L274 854L269 854L260 858L261 861L259 860L255 861L253 864L242 856L242 857L236 860L237 861L232 865L232 867L226 869L227 871L224 876L199 869L177 881Z" fill="#FFD36B"><animate attributeName="opacity" values="1;.55;1" dur="2s" repeatCount="indefinite"/></path></svg><div style="font:800 96px/1 Comfortaa,Lexend,sans-serif;color:#FFD36B">?</div></div>');
    }
    case "story-lab": {   /* a passage, two choices, and the path branching to endings */
      var br = '<svg viewBox="0 0 150 110" style="width:150px;flex:none"><g fill="none" stroke="rgba(255,255,255,.3)" stroke-width="3" stroke-linecap="round"><path d="M10,55 L50,28 M10,55 L50,82 M50,28 L100,14 M50,28 L100,42 M50,82 L100,70 M50,82 L100,98"/></g><path d="M10,55 L50,82 L100,70" fill="none" stroke="#F6A5C0" stroke-width="4" stroke-linecap="round"/><circle cx="10" cy="55" r="7" fill="#fff"/><g fill="#C5C8F2"><circle cx="50" cy="28" r="6"/><circle cx="100" cy="14" r="5"/><circle cx="100" cy="42" r="5"/><circle cx="100" cy="98" r="5"/></g><g fill="#F6A5C0"><circle cx="50" cy="82" r="7"/><circle cx="100" cy="70" r="7"/></g><rect x="112" y="62" width="34" height="16" rx="8" fill="#F6A5C0"/></svg>';
      return w("Story Lab", '<div style="display:flex;align-items:center;gap:14px"><div style="flex:1;display:flex;flex-direction:column;gap:8px"><div class="pas">The old door creaked open…</div>' + ln(90) + ln(65) + '<div class="opt">Step inside</div><div class="opt ok">Call for help</div></div>' + br + '</div>');
    }
    case "expressions-lab": return w("Expressions Lab", '<div class="big">Break the ice</div><div class="opt">Literal: smash frozen water</div><div class="opt ok">Means: start a conversation</div>');
    case "word-problems-lab": return w("Word Problems Lab", '<div class="pas">Sam had <mark>12</mark> apples and gave away <mark>5</mark>. How many are left?</div><div class="chips"><span class="chip2" style="background:#6BD0A8">12 − 5 = 7</span></div>');
    case "sentence-lab": return w("Sentence Lab", '<div class="pas">The rain stopped<mark>, so</mark> we went outside.</div><div class="chips"><span class="chip2" style="background:#FFB86B">compound</span></div>');
    case "wordplay-lab": return w("Wordplay Lab", '<div class="chips">' + "LISTEN".split("").map(function (c) { return '<span class="chip2" style="background:#E58BF0;padding:8px 11px">' + c + '</span>'; }).join("") + '</div><div style="text-align:center;color:#C5C8F2">anagram → <b style="color:#fff">SILENT</b></div>');
    case "literary-devices-lab": return w("Literary Devices Lab", '<div class="pas">“The wind <mark>whispered</mark> through the trees.”</div><div class="chips"><span class="chip2" style="background:#8BC0FF;font-size:14px">personification</span></div>');
    case "works-cited-lab": return w("Works Cited Lab", '<div class="pas" style="text-indent:-16px;padding-left:16px">Lee, Harper. <i style="background:#D9C27A;color:#12143D;padding:0 3px;border-radius:3px">To Kill a Mockingbird.</i> HarperCollins, 2002.</div>' + ln(70) + '<div class="note">✓ hanging indent</div>');
    case "typing-lab": return w("Typing Lab", '<div class="pas">The key was <mark>cold</mark>▏</div>' + ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].map(function (r) { return '<div style="display:flex;gap:3px;justify-content:center">' + r.split("").map(function (k) { var on = k === "F" || k === "J"; return '<span style="width:19px;height:19px;border-radius:4px;display:grid;place-items:center;font:700 10px Lexend,sans-serif;background:' + (on ? "#7FD1AE;color:#12143D" : "#ffffff22;color:#e6e8ff") + '">' + k + '</span>'; }).join("") + '</div>'; }).join("") + '<div class="note">★★★ 97%</div>');
    case "discussion-lab": return w("Discussion Lab", '<div style="background:#c08f5c;border:4px solid #8a5a33;border-radius:8px;padding:12px;display:flex;gap:10px;justify-content:center">' + [["#fde68a", -3, "I think…"], ["#bfdbfe", 2, "I agree, and…"], ["#fbcfe8", -1, "I wonder…"]].map(function (n) { return '<span style="background:' + n[0] + ';color:#2b2416;padding:14px 8px;font-size:12px;font-weight:600;transform:rotate(' + n[1] + 'deg);box-shadow:0 4px 6px -2px rgba(40,20,0,.6)">' + n[2] + '</span>'; }).join("") + '</div>');
    case "packet-lab": return w("Packet Labs", [["Vocab Lab", "#7FE0F2", 100], ["Spelling Lab", "#9BE564", 60], ["Quiz", "#FFD36B", 0]].map(function (r) { return '<div class="race"><b style="background:' + r[1] + '"></b><em style="width:90px">' + r[0] + '</em><span style="max-width:100%;background:linear-gradient(90deg,' + r[1] + ' ' + r[2] + '%,rgba(255,255,255,.2) ' + r[2] + '%)"></span></div>'; }).join(""));
    case "coaching-lab": {   /* a clipboard with a play drawn on a tactics board */
      return w("Coaching Lab", '<div style="display:flex;align-items:center;justify-content:center;gap:18px"><svg viewBox="0 0 150 130" width="190" height="165" style="flex:none"><rect x="6" y="10" width="138" height="116" rx="12" fill="#B07A3A"/><rect x="16" y="22" width="118" height="96" rx="6" fill="#1f8f4e"/><rect x="48" y="2" width="54" height="16" rx="6" fill="#8D96B8" stroke="#12143D" stroke-width="2"/><g fill="none" stroke="#fff" stroke-width="1.5" opacity=".6"><rect x="22" y="28" width="106" height="84"/><line x1="75" y1="28" x2="75" y2="112"/><circle cx="75" cy="70" r="12"/></g><path d="M40,92 C58,60 80,60 104,44" fill="none" stroke="#FFD36B" stroke-width="3" stroke-dasharray="6 5" stroke-linecap="round"/><path d="M100,38 L110,42 L102,50 Z" fill="#FFD36B"/><circle cx="40" cy="92" r="7" fill="#2F6BFF" stroke="#fff" stroke-width="2"/><circle cx="62" cy="52" r="7" fill="#2F6BFF" stroke="#fff" stroke-width="2"/><circle cx="108" cy="78" r="7" fill="#E5484D" stroke="#fff" stroke-width="2"/><circle cx="92" cy="96" r="7" fill="#E5484D" stroke="#fff" stroke-width="2"/></svg><div style="display:flex;flex-direction:column;gap:7px;min-width:110px"><div class="opt ok">Warm-up · 10</div><div class="opt">Passing · 15</div><div class="opt">Scrimmage · 20</div></div></div>');
    }
  }
  return w("Lab", ln(80) + ln(60));
}
/* ---------- packets (backend: pkmine) ----------
   A student with an active packet sees ONE "Packet Labs" tile on the Labs page and a packet notice in Announcements; no packet = normal page. Cached 3 min per tab like LabKit.packet(). */
NV.pk = undefined;
try { var _pk = JSON.parse(sessionStorage.getItem("mmPk") || "null"); if (_pk && Date.now() - _pk.t < 18e4) NV.pk = _pk.p || null; } catch (e) { }
function nvLabsLoad() {
  if (NV.lcAsked || NV.lc) return; NV.lcAsked = 1;
  nvCall("action=me&collection=labs&lab=", function (d) {
    NV.lcAsked = 0; if (!d || !d.ok) return; NV.lc = (d.cfg && d.cfg.labs) || {}; NV.focus = d.focus && d.focus.next ? String(d.focus.next) : "";   /* 🎯 auto practice: only for a student Mr. Miller turned it on for */
    if (d.goals) nvGoalsApply({ ok: true, show: d.goals.show, only: d.goals.only, me: d.me }); else if (!NV.onlyFresh) nvGoalsAsk();   /* F17: the goals answer rides in this reply; an older server: ask */
    if (view === "Labs") render();
  });
}
/* 🌟 My goals: the server alone decides (mygoals: this account's key + the private Supports list) and answers only show yes/no.
   No key, no answer or any error: no tile. The teacher opens Goals Lab from his own menu. */
/* the answer is for the account in the reply: a saved answer from another account in this tab (shared computer) is replaced at once (F23) */
function nvGoalsApply(d) {
  var was = NV.only, wasG = NV.goals; NV.goals = d && d.ok && d.show && !d.teacher ? 1 : 0; NV.only = NV.goals && d.only ? 1 : 0; NV.onlyFresh = 1;
  try { sessionStorage.setItem("mmOnly", JSON.stringify({ on: NV.only, g: NV.goals, t: Date.now(), me: String((d && d.me) || "") })); } catch (e) { }
  if ((wasG !== NV.goals || was !== NV.only) && view === "Labs") render();
}
function nvGoalsAsk() { nvCall("action=mygoals", nvGoalsApply); }
function nvGoalsLoad() {
  if (NV.goalsAsked || nvTeacher()) return; NV.goalsAsked = 1;
  if (NV.onlyFresh) return;   /* asked within 10 minutes in this tab (mmOnly): no new request */
  if (view === "Labs") nvLabsLoad(); else nvGoalsAsk();   /* the Labs page asks 'me' anyway (the answer rides in it); other pages: one cached mygoals */
  setTimeout(function () { if (NV.only === undefined) { NV.only = 0; if (view === "Labs") render(); } }, 4000);   /* no answer: the Labs page shows as always */
}
/* 🌟 only Goals Lab: an account whose teacher linked goals to it (mygoals only:true) practices through Goals Lab alone. The last answer is kept for this tab
   (mmOnly, also read by labkit.js), so the full list never flashes first. Students without linked goals, and the teacher, see the site as always. */
try { var _on = JSON.parse(sessionStorage.getItem("mmOnly") || "null"), _age = _on ? Date.now() - (+_on.t || 0) : -1;
  if (_on && _age >= 0 && _age < 6e5) {
    /* fresh (10 minutes). A "no goals" answer is used as is. A goals answer is used only once a ping (no Sheet, no lock) says it is this account's (F23, shared computers) */
    if (!_on.on && !_on.g) { NV.only = 0; NV.goals = 0; NV.onlyFresh = 1; }
    else { NV.onlyFresh = 1; nvCall("action=ping", function (d) { if (d && d.me && d.me === _on.me) { NV.only = _on.on ? 1 : 0; NV.goals = _on.g ? 1 : 0; } else { NV.onlyFresh = 0; NV.goalsAsked = 0; try { sessionStorage.removeItem("mmOnly"); } catch (e) { } nvGoalsLoad(); } if (view === "Labs") render(); }); }
  }
} catch (e) { }
function nvOnly() { return NV.only === 1 && !nvTeacher(); }
function nvIsLab(k) { return k !== "goals-lab" && k !== "packet-lab" && (k === "study-lab" || ((TOOL_MENU[1] && TOOL_MENU[1][1]) || []).some(function (t) { return t[0] === k; })); }
/* a menu's items in only-goals mode: labs drop out; a Labs menu left empty shows My goals */
/* a student's menu also drops the labs closed to them (hidden for everyone, or turned off for them in the Labs editor), once this page knows (NV.lc from the 'me' reply).
   A student with goals whose Labs menu lost labs gets My goals at its top, so Goals Lab sits beside the labs left open. */
function nvMenu(items) {
  if (!nvOnly()) {
    if (nvTeacher() || !NV.lc) return items;
    var o = items.filter(function (t) { return !(nvIsLab(t[0]) && nvLabOff(t[0])); });
    return o.length < items.length && NV.goals === 1 && !o.some(function (t) { return t[0] === "goals-lab"; }) ? [["goals-lab", "🌟 My goals"]].concat(o) : o;
  }
  var r = items.filter(function (t) { return !nvIsLab(t[0]); }); return r.length || !items.length ? r : [["goals-lab", "🌟 My goals"]].concat(NV.pk ? [["packet-lab", "Packet Labs"]] : []); }
/* toolOpen (build-nav-tools.py) asks this first: in only-goals mode any other lab opens Goals Lab */
function nvGate(k) { return nvOnly() && nvIsLab(k) ? "goals-lab" : k; }
setTimeout(nvGoalsLoad, 300);
/* a Labs page key (vocab-lab) is the lab's LabKit id (vocab) in the 'me' reply's cfg.labs */
function nvLabId(k) { return { "passage-proof": "proof", "spelling-lab": "spell", "math-facts": "math", "literary-devices-lab": "litdev", "map-lab": "map-lab", "story-lab": "story-lab", "study-lab": "study-lab" }[k] || String(k).replace(/-lab$/, ""); }
function nvLabOff(id) { var o = NV.lc && NV.lc[nvLabId(id)]; return !!(o && o.off); }
function nvPkLoad(force) {
  if ((NV.pk !== undefined && !force) || NV.pkAsked) return; NV.pkAsked = 1;
  nvCall("action=pkmine&collection=labs", function (d) {
    NV.pkAsked = 0; var p = d && d.ok ? (d.packet || null) : null, ch = JSON.stringify(p) !== JSON.stringify(NV.pk) || NV.pk === undefined; NV.pk = p;
    try { sessionStorage.setItem("mmPk", JSON.stringify({ t: Date.now(), p: p })); } catch (e) { }
    if (ch && (view === "Home" || view === "Labs")) render();
  });
}
window.addEventListener("mm-packet", function () { try { sessionStorage.removeItem("mmPk"); } catch (e) { } NV.pk = undefined; nvPkLoad(); });
function nvPkCount() { var it = (NV.pk && NV.pk.items) || []; return [it.filter(function (x) { return x.done; }).length, it.length]; }
function labsPageHTML() {
  var labs = (TOOL_MENU[1] && TOOL_MENU[1][1]) || [];
  if (NV.pk && !nvTeacher()) labs = [["packet-lab", "Packet Labs"]];
  var tile = function (t, c) {
    var off = nvLabOff(t[0]);
    var i = LAB_INFO[t[0]] || ["", ""], nm = String(t[1]).replace(/^[^A-Za-z0-9]+/, "");
    return '<button type="button" class="labtile card' + (off ? ' labhid' : '') + '" style="--lc:' + c + '" data-s="' + esc((t[1] + " " + i[1]).toLowerCase()) + '" onclick="toolOpen(\'' + t[0] + '\')" aria-label="Open ' + esc(nm) + '">' + nvPrev(t[0]) + '<b>' + esc(t[1]) + '</b><small>' + esc(i[1]) + '</small>' + (off ? '<em class="labhidtag">Hidden from students</em>' : '') + '</button>';
  };
  /* [heading, one-line description, accent, lab ids]; ELA labs in the order their main PSST skill is taught. The packet-only view is one "My packet" section. */
  var SECS = NV.pk && !nvTeacher() ? [["📦 My packet", "The labs in your packet.", "#F2C14E", ["packet-lab"]]] : [
    ["✏️ ELA labs", "Writing is the main lab. The rest are in the order we learn them in class.", "#B9A6FF", ["writing-lab", "revision-lab", "grammar-lab", "passage-proof", "spelling-lab", "vocab-lab", "morph-lab", "expressions-lab", "sentence-lab", "typing-lab", "works-cited-lab", "discussion-lab"]],
    ["📖 Reading labs", "Read stories and passages, then show what you understood.", "#5FD3EA", ["fluency-lab", "annotation-lab", "story-lab", "literary-devices-lab"]],
    ["🔢 Math labs", "Practice math facts and the math you use every day.", "#FFD36B", ["math-facts", "fractions-lab", "money-lab", "measurement-lab", "time-lab", "word-problems-lab"]],
    ["⭐ Extra credit labs", "Bonus labs for when you want more.", "#F06BAA", ["map-lab", "wordplay-lab", "study-lab"]]];
  var used = {}; SECS.forEach(function (g) { g[3].forEach(function (k) { used[k] = 1; }); });
  var shown = function (t) { return nvTeacher() || !nvLabOff(t[0]); };
  var byId = function (k) { return labs.filter(function (t) { return t[0] === k && shown(t); }); };
  var tail = labs.filter(function (t) { return t[0] !== "soccer-iq" && !used[t[0]] && shown(t); }), soc = NV.pk && !nvTeacher() ? [] : byId("soccer-iq"), coach = nvTeacher() ? [].concat.apply([], TOOL_MENU.map(function (g) { return g[1]; })).filter(function (t) { return t[0] === "coaching-lab"; }) : [];   /* Soccer Labs is its own section, last; Coaching Lab joins it for the teacher */
  var groups = SECS.map(function (g) { return [g[0], g[1], g[2], g[3].reduce(function (a, k) { return a.concat(byId(k)); }, [])]; });
  var fk = NV.focus && !nvTeacher() && !NV.pk ? labs.filter(function (t) { return nvLabId(t[0]) === NV.focus && shown(t); })[0] : null;   /* 🎯 auto practice: one tile first, the lab to start with (nothing about why) */
  if (NV.goals === 1 && !nvTeacher() && !(NV.pk)) groups.unshift(["🌟 My goals", "Your own goals and weekly check-ins.", "#F2C14E", [["goals-lab", "🌟 My goals"]]]);
  if (fk) groups.unshift(["⭐ Start here", "Picked for you today.", "#F2C14E", [[fk[0], "Start here: " + String(fk[1]).replace(/^[^A-Za-z0-9]+/, "")]]]);
  groups.push(["🧪 More labs", "More labs to try.", "#B9A6FF", tail], ["⚽ Soccer labs", "Soccer terms, formations, plays and game decisions.", "#3DDC97", soc.length ? soc.concat(coach) : []]);
  if (!nvTeacher() && NV.only === undefined) return '<p class="labsub">Loading your labs…</p>';   /* first visit in this tab: wait for the answer (4 s at most) */
  if (nvOnly()) groups = [["🌟 My goals", "Your goals, and the labs you practice them in.", "#F2C14E", [["goals-lab", "🌟 My goals"]].concat(NV.pk ? [["packet-lab", "Packet Labs"]] : [])]];
  /* Writing Lab: the main lab, first in the ELA section and two spots wide */
  var mainTile = function (t, c) {
    var off = nvLabOff(t[0]), kinds = ["Story", "Informative", "Argument", "Short response"], about = "Stories, essays, arguments and short responses. Everything you learn in class comes together here.";
    return '<button type="button" class="labtile labmain card' + (off ? ' labhid' : '') + '" style="--lc:' + c + '" data-s="' + esc((t[1] + " main " + kinds.join(" ") + " " + about).toLowerCase()) + '" onclick="toolOpen(\'' + t[0] + '\')" aria-label="Open Writing Lab, the main lab">' + nvPrev(t[0]) +
      '<span class="lmtx"><em class="lmtag">Main lab</em><b>' + esc(t[1]) + '</b><small>' + about + '</small><span class="lmk">' + kinds.map(function (k) { return '<i>' + k + '</i>'; }).join("") + '</span><span class="lmgo">Start writing</span>' + (off ? '<em class="labhidtag">Hidden from students</em>' : '') + '</span></button>';
  };
  /* each group is a native details section; the h2 stays inside so filter() can match it */
  var grp = function (g) {
    var k = g[0].replace(/^[^A-Za-z0-9]+/, ""), n = g[3].length;
    return '<section class="ls labsec" data-sec="' + esc(k) + '" style="--sa:' + g[2] + '"><details' + (nvLabOpen(k) ? ' open' : '') + '><summary><h2>' + esc(g[0]) + '</h2><span class="labchev" aria-hidden="true"></span><span class="labn">' + n + (n === 1 ? ' lab' : ' labs') + '</span></summary><p>' + esc(g[1]) + '</p><div class="labgrid">' +
      g[3].map(function (t) { return t[0] === "writing-lab" ? mainTile(t, g[2]) : tile(t, g[2]); }).join("") + '</div></details></section>';
  };
  return '<p class="labsub">Pick a lab. It opens in its own window. Labs give you points, badges and a streak, and save to your school account.</p><div class="labsecs">' + groups.filter(function (g) { return g[3].length; }).map(grp).join("") + '</div>';
}

/* ---------- Help page: My info (item 46) + Codes ---------- */
function nvCopy(btn, txt) {
  var done = function () { var o = btn.textContent; btn.textContent = "Copied ✓"; btn.classList.add("ok"); setTimeout(function () { btn.textContent = o; btn.classList.remove("ok"); }, 1400); };
  try { navigator.clipboard.writeText(txt).then(done, function () { nvCopyOld(txt); done(); }); } catch (e) { nvCopyOld(txt); done(); }
}
function nvCopyOld(t) { var a = document.createElement("textarea"); a.value = t; a.style.position = "fixed"; a.style.opacity = "0"; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); } catch (e) { } a.remove(); }
function nvCopyBtn(el) { nvCopy(el, el.getAttribute("data-c")); }
function nvMyLoad() {
  if (NV.meAsked) return; NV.meAsked = 1;
  nvCall("action=myinfo", function (d) { if (d && d.ok && d.found) { NV.me = d; if (view === "Help") render(); } });
}
function nvMyInfoHTML() {
  var m = NV.me; if (!m) return "";
  /* passwords are never in this page: each password row is a small frame from our GitHub pages (myinfo-pw.html) that asks the backend for it,
     with this account's key, only when the student taps Show. The backend gives a password to nobody else (no key = no password). */
  var rows = [["School Gmail", m.gmail, 0], ["Gmail password", m.hasGmailPw && "gmail", 1], ["IXL email", m.ixlUser, 0], ["IXL password", m.hasIxlPw && "ixl", 1], ["Student ID", m.id, 0]].filter(function (r) { return r[1]; });
  if (!rows.length) return "";
  var cs = getComputedStyle(document.body), th = ["ink", "line", "muted"].map(function (n) { return n + "=" + encodeURIComponent((cs.getPropertyValue("--" + n) || "").trim()); }).join("&");
  return '<section class="ls nvsecH" data-sec="My info"><h2>🪪 My info</h2><div class="rule"></div><div class="nvmi">' + rows.map(function (r) {
    if (r[2]) return '<div class="nvrow"><span class="k">' + r[0] + '</span><iframe class="nvpwf" title="' + r[0] + '" src="' + NV_PWF + '?k=' + r[1] + '#' + th + '" referrerpolicy="origin"></iframe></div>';
    return '<div class="nvrow"><span class="k">' + r[0] + '</span><span class="v">' + esc(r[1]) + '</span><button type="button" data-c="' + esc(r[1]) + '" onclick="nvCopyBtn(this)">Copy</button></div>';
  }).join("") + '</div></section>';
}
var NV_PWF = "https://eclecticenigma.github.io/class-site-public/myinfo-pw.html";
var NV_BRAND = { "classroom.google.com": "Google Classroom", "student.freckle.com": "Freckle", "app.polymath.how": "Polymath", "readworks.org": "ReadWorks", "khanacademy.org": "Khan Academy", "quill.org": "Quill", "commonlit.org": "CommonLit", "read.orthosliteracy.com": "Orthos Literacy", "quindew.com": "Quindew", "readtheory.org": "ReadTheory", "newsela.com": "Newsela", "mackinvia.com": "MackinVIA", "dailygrammar.com": "Daily Grammar", "writeandimprove.com": "Write & Improve", "writetheworld.org": "Write the World", "oerproject.com": "OER Project", "docs.google.com": "Google Docs", "kamiapp.com": "Kami" };
function nvHost(u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } }
/* the sites that get a code tile: the tiles in Our Classes, Intervention Class, Extra Practice, Reading and Writing, plus any row typed into Class Site Links > Help > Codes */
function nvCodeSites() {
  var out = [], seen = {}, add = function (t, u, sub, from) { var k = String(t).toLowerCase(), uk = String(u || "").replace(/[?#].*$/, ""); if (seen[k] || (uk && seen[uk])) return; seen[k] = 1; if (uk) seen[uk] = 1; out.push({ title: t, url: u, sub: sub || "", from: from }); };
  var take = function (page, secs) { var P = LINKS && LINKS[page]; if (!P) return; P.order.forEach(function (s) { if (secs.indexOf(plain(s)) >= 0) P.groups[s].forEach(function (x) { if (x.u) add(x.t, x.u, "", s); }); }); };
  take("Resources", ["Our Classes"]); take("Intervention", ["Intervention Class", "Extra Practice"]); take("Resources", ["Reading", "Writing Help", "Writing"]);
  var H = LINKS && LINKS.Help; if (H) H.order.forEach(function (s) { if (/codes/i.test(plain(s))) H.groups[s].forEach(function (x) { add(x.t, x.u, "", s); }); });
  out.forEach(function (o) { var b = NV_BRAND[nvHost(o.url)]; o.brand = b || o.title; if (b && b !== o.title) o.sub = o.title.replace(new RegExp("\\s*" + b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*", "i"), " ").trim() || o.title; });
  return out;
}
function nvCodeOf(o) {
  var k = String(o.title).toLowerCase(), v = NV.codes[k], H = LINKS && LINKS.Help, sheet = "";
  if (H) H.order.forEach(function (s) { if (/codes/i.test(plain(s))) H.groups[s].forEach(function (x) { if (String(x.t).toLowerCase() === k) sheet = x.n || ""; }); });
  if (v != null && v !== sheet) return v; if (v != null && v === sheet) { delete NV.codes[k]; } return sheet;
}
function nvCodesHTML() {
  var sites = nvCodeSites(), t = nvTeacher(), made = 0, todo = [];
  if (!t) { sites = sites.filter(function (o) { return nvCodeOf(o); }); if (!sites.length) return ""; }   /* students: no codes entered, no Codes section; only the sites that have one */
  var tiles = sites.map(function (o, i) {
    var code = nvCodeOf(o); if (code) made++; else todo.push(o.brand + (o.sub ? " (" + o.sub + ")" : ""));
    var host = nvHost(o.url), logo = host ? '<img class="lg" src="https://www.google.com/s2/favicons?domain=' + encodeURIComponent(host) + '&sz=128" alt="" loading="lazy" onerror="this.outerHTML=\'<span class=&quot;lge&quot;>🔑</span>\'">' : '<span class="lge">🔑</span>';
    var body = code ? '<div class="cd"><code>' + esc(code) + '</code><button type="button" data-c="' + esc(code) + '" onclick="nvCopyBtn(this)">Copy</button></div>' : (t ? '<span class="todo">Needs a code</span>' : '<span class="none">Ask Mr. Miller for the class code.</span>');
    var dx = t && code ? '<button type="button" class="dx" onclick="nvCodeDel(' + i + ')" aria-label="Delete the code for ' + esc(o.brand) + '" title="Delete this code">✕</button>' : "";
    var ed = t ? '<div class="ed"><input type="text" id="nvcin' + i + '" value="' + esc(code) + '" placeholder="New code" aria-label="Code for ' + esc(o.brand) + '"><button type="button" onclick="nvCodeSave(' + i + ')">Save</button></div>' : "";
    return '<div class="nvc card" data-s="' + esc((o.brand + " " + o.sub + " code").toLowerCase()) + '" style="--ac:' + ACCENTS[i % ACCENTS.length] + '">' + dx + '<a class="hd" href="' + esc(o.url) + '" target="_blank" rel="noopener">' + logo + '<span><div class="nm">' + esc(o.brand) + '</div>' + (o.sub ? '<div class="sb">' + esc(o.sub) + '</div>' : '<div class="sb">Open the site ↗</div>') + '</span></a>' + body + ed + '</div>';
  }).join("");
  var tk = t ? '<div class="nvadd"><span class="nvtrack" style="margin:0;flex:0 0 auto">' + made + ' of ' + sites.length + '</span><input type="text" id="nvaname" placeholder="Site name" aria-label="Site name"><input type="text" id="nvaurl" placeholder="Website link (https://…)" aria-label="Website link"><input type="text" id="nvacode" placeholder="Class code" aria-label="Class code"><button type="button" class="nvbtn" onclick="nvCodeAdd()">＋ Add</button></div>' : "";
  return '<section class="ls nvsecH" data-sec="Codes"><h2>🔑 Codes</h2><div class="rule"></div>' + tk + (tiles ? '<div class="nvcg">' + tiles + '</div>' : '<div class="empty">No codes yet.</div>') + '<p class="muted" style="margin-top:10px;font-size:13px;color:var(--muted)">Class codes to join each site. Tap the name to open the site.</p></section>';
}
function nvCodeStore(o, code, url) {
  NV.codes[String(o.title).toLowerCase()] = code; try { localStorage.setItem("mmCodes", JSON.stringify(NV.codes)); } catch (e) { }
  nvCall("action=codeset&title=" + encodeURIComponent(o.title) + "&link=" + encodeURIComponent(url || o.url || "") + "&code=" + encodeURIComponent(code), function (d) { if (!d || !d.ok) alert((d && d.error) || "The code was kept on this computer, but it could not be saved to your Class Site Links. Sign in as jmiller@gdoe.net and try again."); });
  render();
}
function nvCodeDel(i) { var o = nvCodeSites()[i]; if (o) nvCodeStore(o, "", o.url); }
function nvCodeSave(i) { var o = nvCodeSites()[i], el = document.getElementById("nvcin" + i); if (o && el) nvCodeStore(o, el.value.trim(), o.url); }
function nvCodeAdd() {
  var n = document.getElementById("nvaname").value.trim(), u = document.getElementById("nvaurl").value.trim(), c = document.getElementById("nvacode").value.trim();
  if (!n) { document.getElementById("nvaname").focus(); return; } if (u && !/^https?:\/\//i.test(u)) u = "https://" + u;
  nvCodeStore({ title: n, url: u }, c, u);
}
/* text -> safe HTML: escaped first, then only http(s) addresses become links */
function nvLinkify(t) {
  return esc(t).replace(/https?:\/\/[^\s<]+/gi, function (m) {
    var tail = (m.match(/(?:&quot;|&gt;|[.,;:!?)\]])+$/) || [""])[0], u = m.slice(0, m.length - tail.length);
    return u.length > 8 ? '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + u + '</a>' + tail : m;
  });
}
/* Home > Announcements: every announcement (not just 2nd on), links clickable. CSS order puts the cards above the quote of the day. */
function nvAnnHTML(sec, items) {
  items = items.filter(function (x) { return !/^\s*welcome to mr\.? miller/i.test(x.t || ""); });   /* the welcome tile above already says this */
  if (NV.pk && !nvTeacher()) { var c = nvPkCount(); return '<section class="ls" data-sec="Announcements"><h2>' + esc(sec) + '</h2><div class="rule"></div><div class="grid nvann"><div class="card"><div class="ico">📦</div><div class="txtbox"><div class="t">Mr. Miller gave you a packet' + (NV.pk.title ? ': ' + esc(NV.pk.title) : '') + '</div><div class="n">' + c[0] + ' of ' + c[1] + ' done' + (NV.pk.msg ? '. ' + nvLinkify(NV.pk.msg) : '') + '</div></div><button type="button" class="nvbtn" onclick="toolOpen(\'packet-lab\')">Open my packet</button></div></div></section>'; }
  var cards = items.map(function (x) {
    var s = esc((x.t + " " + (x.n || "")).toLowerCase()), url = /^https?:\/\//i.test(x.u || "") ? x.u : "";
    if (url) return '<a class="card" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" data-s="' + s + '"><div class="ico">' + esc(x.i) + '</div><div class="txtbox"><div class="t">' + esc(x.t) + '</div>' + (x.n ? '<div class="n">' + esc(x.n) + '</div>' : '') + '</div><span class="go">Open ↗</span></a>';
    return '<div class="card" data-s="' + s + '"><div class="ico">' + esc(x.i) + '</div><div class="txtbox"><div class="t">' + nvLinkify(x.t) + '</div>' + (x.n ? '<div class="n">' + nvLinkify(x.n) + '</div>' : '') + '</div></div>';
  }).join("");
  return '<section class="ls" data-sec="Announcements"><h2>' + esc(sec) + '</h2><div class="rule"></div>' + (cards ? '<div class="grid nvann">' + cards + '</div>' : '') + '</section>';
}
var _nvSec = sectionsHTML;
sectionsHTML = function (p) {
  var h = _nvSec(p);
  if (p === "Resources") h = h.replace(/(data-sec="Writing Help"><h2>[^<]*?)Writing Help(<\/h2>)/, "$1Writing$2");
  if (p === "Home" || p === "Labs") nvPkLoad();
  if (p === "Labs") { nvLabsLoad(); nvGoalsLoad(); }
  if (p === "Home") { var P = LINKS && LINKS.Home, sec = "", items = []; if (P) P.order.forEach(function (s) { if (plain(s) === "Announcements") { sec = s; items = items.concat(P.groups[s]); } }); if (!sec) sec = "📣 Announcements"; if (sec) h = h.replace(/<section class="ls" data-sec="Announcements">(?:(?!<\/section>)[\s\S])*<\/section>/, function () { return nvAnnHTML(sec, items); }); }
  if (p === "Help") { nvMyLoad(); h = h.replace(/<section class="ls[^"]*" data-sec="Codes">(?:(?!<\/section>)[\s\S])*<\/section>/, ""); h = nvMyInfoHTML() + nvCodesHTML() + h; }   /* the Codes rows in Class Site Links draw as the tiles below, not as a plain section */
  return h;
};
/* Labs sections open and close. Each student's choice is kept in mmLabOpen (name -> 1/0); ELA, My packet and Start here start open. */
function nvLabOpen(k) { try { var o = JSON.parse(localStorage.getItem("mmLabOpen") || "{}"); if (o && o[k] != null) return o[k] == 1; } catch (e) { } return k === "ELA labs" || k === "My packet" || k === "Start here"; }
document.addEventListener("toggle", function (e) {   /* toggle does not bubble: listen in the capture phase */
  var d = e.target, s = d && d.parentNode, q = document.getElementById("q");
  if (!s || !s.classList || !s.classList.contains("labsec") || (q && q.value.trim())) return;   /* opening caused by a search is never saved */
  try { var o = JSON.parse(localStorage.getItem("mmLabOpen") || "{}") || {}; o[s.getAttribute("data-sec")] = d.open ? 1 : 0; localStorage.setItem("mmLabOpen", JSON.stringify(o)); } catch (e2) { }
}, true);
/* while the search box has text, every Labs section with a match opens; cleared, each goes back to its saved state */
function labsSync() {
  var q = document.getElementById("q"), on = q && q.value.trim();
  [].forEach.call(document.querySelectorAll("#out section.labsec>details"), function (d) { if (!on) d.open = nvLabOpen(d.parentNode.getAttribute("data-sec")); else if (d.querySelector(".labtile:not([style*=none])")) d.open = true; });
}
document.getElementById("q").addEventListener("input", labsSync);   /* added after the page's own filter listener, so it runs once the tiles are filtered */
var _nvRender = render;
render = function () {
  if (view === "Labs") { var o0 = view; /* the page's own render() has no Labs branch: paint it here */
    snavDraw(); document.getElementById("ptitle").textContent = "";
    document.getElementById("out").innerHTML = labsPageHTML(); lastHero = ""; try { filter(); labsSync(); fit(); } catch (e) { } return;
  }
  return _nvRender.apply(this, arguments);
};

/* ---------- pack-up clock (item 36): last 5 minutes of a class I teach, school days only, whole window, X to close ---------- */
function nvPlainPeriod(n) { var m = String(n).match(/(\d+)(st|nd|rd|th)/i); return m ? m[1] + m[2].toLowerCase() : ""; }
try { var _t = JSON.parse(localStorage.getItem("mmTeach") || "null"); if (_t && Date.now() - _t.t < 864e5) NV.teach = _t.p; } catch (e) { }
function nvTeachLoad() { if (NV.teach || NV.teachAsked) return; NV.teachAsked = 1; nvCall("action=periods", function (d) { if (d && d.ok && d.periods && d.periods.length) { NV.teach = d.periods; try { localStorage.setItem("mmTeach", JSON.stringify({ t: Date.now(), p: d.periods })); } catch (e) { } } }); }
window.__mmPeriods = function () {
  try {
    var g = guam(); if (typeof BELLS === "undefined" || !BELLS || !DAYS) return []; var c = colorOf(g.key); if (c !== "black" && c !== "gold") return [];
    var col = c === "black" ? "b" : "g";
    return BELLS.filter(function (b) { return b.type === "class"; }).map(function (b) { var n = b[col] || b.type; return { k: n, name: n, s: b.s, e: b.e }; })
      .filter(function (p) { return !NV.teach || NV.teach.indexOf(nvPlainPeriod(p.name)) >= 0; });   /* a prep (no roster) never counts; before the roster loads every class does */
  } catch (e) { return []; }
};
function nvPkKey(p) { return "mmPkX|" + guam().key + "|" + p.k; }
function pkState() { if (PAGE !== "Home" || phone) return null; return pkCore(); }
function pkCore() {
  nvTeachLoad();
  var g = guam(), m = g.h * 60 + g.m, ps = window.__mmPeriods ? window.__mmPeriods() : [];
  for (var i = 0; i < ps.length; i++) { var p = ps[i]; if (m >= p.e - 5 && m < p.e) { try { if (sessionStorage.getItem(nvPkKey(p))) return null; } catch (e) { } return p; } }
  return null;
}
function nvPkX() { var p = pkState(); if (p) try { sessionStorage.setItem(nvPkKey(p), "1"); } catch (e) { } PK.on = false; document.body.classList.remove("packup"); document.documentElement.classList.remove("packup"); MAXF = 40; lastHero = ""; try { tick(); } catch (e) { } }
function heroHTML() {
  var g = guam(), pk = pkState();
  if (!!pk !== PK.on) { PK.on = !!pk; document.body.classList.toggle("packup", PK.on); document.documentElement.classList.toggle("packup", PK.on); MAXF = PK.on ? Math.max(48, Math.min(150, Math.round(innerHeight * .2))) : 40; if (PK.on) window.scrollTo(0, 0); }
  pkPoll();
  if (PK.on) { var pn = (PK.feed && PK.feed.out || []).length, ps = pn <= 8 ? 1 : pn <= 16 ? .72 : pn <= 28 ? .52 : .38; return '<div class="hero pk" style="--pks:' + ps + '"><button type="button" class="pkx" onclick="nvPkX()" aria-label="Close the pack-up clock" title="Close">✕</button>' + ckPen(clockHTML(g)) + '</div>'; }
  return '<div class="hero">' + dayCardHTML(g) + ckPen(clockHTML(g)) + welcomeHTML() + '</div>';
}

/* ---------- pack-up alert on EVERY page and pop-out (2026-12-02) ----------
   Time-based, same rule as the Home clock, worked out on each device from the school schedule: no server call.
   Home (wide) already shows the full-window clock, so only the other pages and every window this page opened (tools, labs, games,
   pop-outs, all same-origin about:blank windows) get a dismissible full-window overlay. It removes itself when the period ends. */
NV.kids = [];
(function () { var wo = window.open; window.open = function () { var w = wo.apply(window, arguments); if (w) NV.kids.push(w); return w; }; })();
function nvPkFmt(m) { var h = Math.floor(m / 60), n = m % 60; return (h % 12 || 12) + ":" + ("0" + n).slice(-2) + (h < 12 ? " am" : " pm"); }
function nvPkEach(f) { f(document); NV.kids = NV.kids.filter(function (w) { try { return !w.closed; } catch (e) { return false; } }); NV.kids.forEach(function (w) { try { f(w.document); } catch (e) { } }); }
function nvPkClear() { NV.pkShown = 0; nvPkEach(function (d) { var o = d.getElementById("nvpk"); if (o) o.remove(); }); }
function nvPkDismiss(p) { try { sessionStorage.setItem(nvPkKey(p), "1"); } catch (e) { } nvPkClear(); }
function nvPkShow(d, p, ms) {
  if (d.getElementById("nvpk") || !(d.body || d.documentElement)) return;
  var o = d.createElement("div"), st = "font-family:Lexend,'Segoe UI',Arial,sans-serif;";
  o.id = "nvpk"; o.setAttribute("role", "alertdialog"); o.setAttribute("aria-label", "Time to pack up");
  o.style.cssText = "position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;background:rgba(10,12,40,.82);" + st;
  o.innerHTML = '<div style="' + st + 'background:#1C1F5A;color:#fff;border:3px solid #FFD36B;border-radius:24px;padding:clamp(18px,4vw,44px);width:min(760px,100%);max-height:100%;overflow:auto;text-align:center;box-sizing:border-box">' +
    '<div style="font-size:clamp(48px,14vmin,110px);line-height:1">🎒</div>' +
    '<div style="font-size:clamp(28px,7vmin,68px);font-weight:800;color:#FFD36B;margin:.2em 0">Time to pack up!</div>' +
    '<div style="font-size:clamp(16px,3.2vmin,28px);line-height:1.4">Save your work, clean up, and get ready. Class ends at ' + nvPkFmt(p.e) + '.</div>' +
    '<button type="button" style="' + st + 'margin-top:1em;min-height:44px;padding:8px 28px;border-radius:14px;border:0;background:#FFD36B;color:#12143D;font-weight:800;font-size:clamp(16px,3vmin,24px);cursor:pointer">OK</button></div>';
  o.querySelector("button").onclick = function () { try { nvPkDismiss(p); } catch (e) { } o.remove(); };
  (d.body || d.documentElement).appendChild(o);
  setTimeout(function () { if (o.parentNode) o.remove(); }, ms);   /* auto-expires with the period even if this page stops running */
}
function nvPkBeep() { try { var A = window.AudioContext || window.webkitAudioContext, c = new A(), t = c.currentTime; [660, 880].forEach(function (f, i) { var o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = .12; o.connect(g); g.connect(c.destination); o.start(t + i * .25); o.stop(t + i * .25 + .2); }); } catch (e) { } }   /* silent if the browser blocks audio before a click */
function nvPkWatch() {
  try {
    if (!NV.pkMore) { NV.pkMore = 1; try { if (!window.DAYS) mmOnce("days", DAY_CSV, function (t) { DAYS = daysFrom(t); }); if (!window.BELLS) mmOnce("bells", BELL_CSV, function (t) { BELLS = bellsFrom(t); }); } catch (e) { } }
    var p = pkCore();
    if (!p) { if (NV.pkShown) nvPkClear(); return; }
    if (PAGE === "Home" && !phone) { if (NV.pkShown) nvPkClear(); return; }   /* the full-window clock is the alert there */
    var g = guam(), ms = Math.max(1000, (p.e * 60 - (g.h * 3600 + g.m * 60 + (+g.s || 0))) * 1000);
    if (!NV.pkShown && NV.pkBeeped !== nvPkKey(p)) { NV.pkBeeped = nvPkKey(p); nvPkBeep(); }
    NV.pkShown = 1; nvPkEach(function (d) { nvPkShow(d, p, ms); });
  } catch (e) { }
}
setInterval(nvPkWatch, 3000); setTimeout(nvPkWatch, 1500);

/* live resize: re-fit on any width change (the Sites iframe does not always fire window resize), once per frame */
(function () {
  if (!window.ResizeObserver) return; var w0 = 0, raf = 0;
  new ResizeObserver(function () { var w = document.documentElement.clientWidth; if (w === w0) return; w0 = w; cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { try { fit(); } catch (e) { } }); }).observe(document.documentElement);
})();

/* ---------- upcoming dates (items 16, 17, 37) ---------- */
var NV_TEST = /(aims\s*web|dwa|district[\s-]*wide|wrat|smarter|sbac|ixl|no\s*red\s*ink)[^|]*(window|test|assess|diagnostic|benchmark)/i;
function nvBox(x, f) {
  if (key(x.s) === key(x.e)) return '<div class="dbox"><div class="m">' + f(x.s, { month: "short" }) + '</div><div class="d">' + x.s.getDate() + '</div><div class="w">' + f(x.s, { weekday: "short" }) + '</div></div>';
  var m1 = f(x.s, { month: "short" }).toUpperCase(), m2 = f(x.e, { month: "short" }).toUpperCase(), same = x.s.getMonth() === x.e.getMonth() && x.s.getFullYear() === x.e.getFullYear(), p2 = function (n) { return ("0" + n).slice(-2); };
  return '<div class="dbox rng"><div class="m">' + (same ? m1 : m1 + " – " + m2) + '</div><div class="d rng">' + p2(x.s.getDate()) + " – " + p2(x.e.getDate()) + '</div><div class="w">' + f(x.s, { weekday: "short" }) + " – " + f(x.e, { weekday: "short" }) + '</div></div>';
}
function nvSchedKey(x) { var m = String(x.t).match(/^IMS\s+(Boys\s+|Girls\s+)?(.+?)\s+Schedule$/i); return m ? ((m[1] || "").trim() + " " + m[2]).trim().toLowerCase() : ""; }
function datesHTML() {
  var t = today(), f = function (d, o) { return d.toLocaleDateString("en-US", o); };
  if (!DATES) return '<section id="datesec"><h2>📅 Upcoming Dates</h2><div class="rule"></div><div class="calnote">Loading dates…</div></section>';
  var all = DATES.map(function (x) { return NV_TEST.test(x.t) && !/^(IXL|NoRedInk) (skill|Quick)/i.test(x.t) ? Object.assign({}, x, { cat: "Testing" }) : x; });
  (MONTHLY || []).forEach(function (x) { if (x.due && x.t) all.push({ s: x.due, e: x.due, cat: /ixl/i.test(x.plat) ? "IXL" : "NoRedInk", t: (/ixl/i.test(x.plat) ? "IXL skill due: " : "NoRedInk Quick Write due: ") + x.t, n: x.note, u: x.u }); });
  /* one schedule per sport per Boys / Girls / Coed: if two arrive, the later row (most recent upload) is the one kept */
  var sc = {}; all.forEach(function (x, i) { if (x.cat === "Sports") { var k = nvSchedKey(x); if (k) sc[k] = i; } });
  all = all.filter(function (x, i) { if (x.cat !== "Sports") return true; var k = nvSchedKey(x); return !k || sc[k] === i; });
  all.sort(function (a, b) { return a.s - b.s; });
  var up = all.filter(function (x) { return x.e >= t; });
  var cats = ["All"]; up.forEach(function (x) { if (cats.indexOf(x.cat) < 0) cats.push(x.cat); });
  var tile = function (x) {
    var multi = key(x.s) !== key(x.e), days = Math.round((x.s - t) / 864e5), when = x.s <= t ? (multi ? "Happening now" : "Today!") : days === 1 ? "Tomorrow" : days <= 14 ? "In " + days + " days" : "";
    var inner = nvBox(x, f) + '<div class="dtx"><span class="cat" style="background:' + (CATS[x.cat] || "#C5C8F2") + '">' + esc(x.cat) + '</span>' + (when ? '<span class="when">' + when + '</span>' : '') + '<div class="t">' + esc(x.t) + '</div>' + (x.n ? '<div class="n">' + esc(x.n) + '</div>' : '') + '</div>';
    var st = ' style="--c:' + (CATS[x.cat] || "#C5C8F2") + '"';
    return x.u ? '<a class="dt" href="' + esc(x.u) + '" target="_blank" rel="noopener"' + st + '>' + inner + '</a>' : '<div class="dt"' + st + '>' + inner + '</div>';
  };
  var items;
  if (dateCat === "Sports") {
    var pool = up.filter(function (x) { return x.cat === "Sports"; }), sch = pool.filter(function (x) { return nvSchedKey(x); }), gm = pool.filter(function (x) { return !nvSchedKey(x); });
    items = (sch.length ? '<div class="dsub">Schedules</div>' + sch.map(tile).join("") : "") + (gm.length ? '<div class="dsub">Games</div>' + gm.slice(0, 20).map(tile).join("") : "");
  } else items = up.filter(function (x) { return dateCat === "All" || x.cat === dateCat; }).slice(0, dateCat === "All" ? 10 : 20).map(tile).join("");
  var fil = '<div class="dfil">' + cats.map(function (c) { return '<button class="' + (c === dateCat ? "on" : "") + '" onclick="pickCat(\'' + c.replace(/'/g, "\\'") + '\')">' + esc(c) + '</button>'; }).join("") + '</div>';
  return '<section id="datesec"><h2>📅 Upcoming Dates</h2><div class="rule"></div>' + fil + (items ? '<div class="dates">' + items + '</div>' : '<div class="empty">Nothing coming up right now.</div>') + '<div class="dmore"><a href="' + IMS_NEWS + '" target="_blank" rel="noopener">See all IMS school announcements ↗</a></div></section>';
}

/* ---------- the 🚀 beside the greeting opens the Teacher Hub and the date pill opens the Dashboard: only once the server has said, in THIS page load, that the account is Mr. Miller (nvTeacher).
   Until then the rocket is a plain picture (no link, no role, no tab stop) and the date is plain text. The Hub address is only built here, after that answer. ---------- */
(function () {
  var d = document.getElementById("today"), rk = document.getElementById("rocket");
  if ((!d && !rk) || typeof PAGE === "undefined" || PAGE === "Hub" || typeof toolOpen !== "function") return;
  var HUB = ["https://sites.google.com", "gdoe.net", "mrmillersela", "teacher-hub"];
  var hubUrl = function () { return HUB[0] + "/" + HUB.slice(1).join("/"); };
  var paint = function () {
    var t = nvTeacher();
    if (d) {
      d.classList.toggle("nvdash", t);
      if (t) { d.setAttribute("role", "button"); d.tabIndex = 0; d.title = "Open the Dashboard"; }
      else { d.removeAttribute("role"); d.removeAttribute("tabindex"); d.removeAttribute("title"); }
    }
    if (rk) {
      rk.classList.toggle("nvhub", t);
      if (t) { rk.setAttribute("role", "link"); rk.tabIndex = 0; rk.title = "Open the Teacher Hub"; rk.setAttribute("aria-label", "Open the Teacher Hub"); }
      else { rk.removeAttribute("role"); rk.removeAttribute("tabindex"); rk.removeAttribute("title"); rk.removeAttribute("aria-label"); }
    }
  };
  var go = function (e) { if (!nvTeacher()) return; e.preventDefault(); e.stopPropagation(); toolOpen("dashboard"); };
  var hub = function (e) { if (!nvTeacher()) return; e.preventDefault(); e.stopPropagation(); window.open(hubUrl(), "_blank", "noopener"); };
  if (d) { d.addEventListener("click", go); d.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") go(e); }); }
  if (rk) { rk.addEventListener("click", hub); rk.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") hub(e); }); }
  var r0 = render; render = function () { r0.apply(this, arguments); paint(); };   // the sign-in answer arrives later and redraws the page
  paint();
})();

/* ---------- the nav drew before this file ran: paint again with the new nav ---------- */
setTimeout(function () { try { render(); } catch (e) { } }, 0);
