/* Market search autoplay film.
   One clock drives everything: sleep() resolves against virtual time that only the pause button stops, and a jump bumps
   the generation so any old chapter chain never wakes up again. Jumping to chapter N rebuilds the stage and runs the
   chapters before N instantly (sleeps resolve at once, CSS transitions off via .ff), so every state comes from one code path.
   Below 760px wide (or under 500px tall, or a portrait tablet) the stage is 390x760 with its own layout (.mob) instead of a shrunken desktop. */
(() => {
const M = window.MS, WSET = M.webset, K = M.case, E = M.email;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = $("#stage"), chap = $(".chap"), html = document.documentElement;
// Home-page preview (iframe or ?preview): no chrome, no clicks.
if (/[?&]preview\b/.test(location.search) || window.self !== window.top) html.classList.add("pvw");
let MOB = false, W = 1280, H = 760, S = 1;
addEventListener("error", e => { document.title = "ERR " + e.message; });
addEventListener("unhandledrejection", e => { document.title = "ERR " + ((e.reason && e.reason.message) || e.reason); });

/* ---------- icons ---------- */
const P = {
  web: '<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c2.3 2 2.3 10 0 12M8 2C5.7 4 5.7 12 8 14"/>',
  news: '<rect x="2.5" y="3" width="11" height="10"/><path d="M5 6h6M5 8.5h6M5 11h3.5"/>',
  co: '<path d="M3 14V2.5h6V14M9 6.5h4V14M1.5 14h13M5 5h2M5 7.5h2M5 10h2"/>',
  res: '<path d="M6 2h4M7 2v4.2L3 13.5h10L9 6.2V2M4.8 10.5h6.4"/>',
  ppl: '<circle cx="8" cy="5.5" r="2.6"/><path d="M3 14c.5-3 2.4-4.6 5-4.6s4.5 1.6 5 4.6"/>',
  arr: '<path d="M3 8h10M9 4l4 4-4 4"/>',
  ok: '<path d="M3.5 8.5l3 3 6-7"/>',
  x: '<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>',
  doc: '<path d="M4 1.5h5.5L12.5 4.5V14.5H4z"/><path d="M9.5 1.5v3h3M6 8h4.5M6 10.5h4.5"/>',
  env: '<rect x="1.5" y="1.5" width="23" height="15"/><path d="M1.5 2l11.5 8.5L24.5 2"/>',
  srt: '<path d="M5 3v10M2.5 10.5L5 13l2.5-2.5M10 4h4M10 7h3M10 10h2"/>',
  re: '<path d="M2.5 8a5.5 5.5 0 1 0 1.7-4"/><path d="M2.5 2v3h3"/>',
  chev: '<path d="M4 6l4 4 4-4"/>',
  srch: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>',
  filt: '<path d="M2 3h12l-4.5 5.5V13l-3-1.5V8.5z"/>',
  bot: '<rect x="3" y="5" width="10" height="8"/><path d="M8 2.5V5M6 8.5v1.5M10 8.5v1.5"/>',
};
const ic = (k, vb = "0 0 16 16") => `<svg class="ico" viewBox="${vb}" aria-hidden="true">${P[k]}</svg>`;
const CURSOR = c => `<svg viewBox="0 0 22 22" aria-hidden="true"><path d="M4 3l13 7.2-5.6 1.3-2.6 5.3z" fill="${c}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const ini = n => n.split(" ").map(w => w[0]).join("").slice(0, 2);
const TEAM = Object.fromEntries(M.team.map(t => [t.n, t.c]));

/* ---------- clock ---------- */
const C = { now: 0, last: performance.now(), user: false, gen: 0, waiters: [], ff: false, ch: 0, chT: 0 };
async function tick() {
  const t = performance.now(), dt = Math.min(t - C.last, 1500); // throttled background tabs still advance in real time
  C.last = t;
  if (!C.user) {
    const target = C.now + dt;
    for (let guard = 0; guard < 500; guard++) { // resolve in due order, letting each chain schedule its next sleep
      let w = null;
      for (const x of C.waiters) if (x.due <= target && (!w || x.due < w.due)) w = x;
      if (!w) break;
      C.now = Math.max(C.now, w.due);
      C.waiters.splice(C.waiters.indexOf(w), 1);
      w.res();
      for (let k = 0; k < 12; k++) await null;
    }
    C.now = Math.max(C.now, target);
  }
  const d = CH[C.ch].d, p = Math.min(1, (C.now - C.chT) / d);
  $$(`.ln[data-i="${C.ch}"] b`).forEach(b => b.style.transform = `scaleX(${p})`);
  setTimeout(tick, 16);
}
const sleep = ms => C.ff ? Promise.resolve() : new Promise(res => C.waiters.push({ due: C.now + ms / (C.sp || 1), res }));
const hold = ms => sleep(ms * (C.sp || 1)); // real ms, whatever the chapter speed
const all = (...fs) => Promise.all(fs.map(f => f()));
const on = (el, cls = "on", v = true) => el && el.classList.toggle(cls, v);
async function type(el, text, ms = 22, chunk = 1) {
  if (C.ff) { el.textContent = text; return; }
  el.classList.add("caret");
  for (let i = 0; i <= text.length; i += chunk) { el.textContent = text.slice(0, i); await sleep(ms); }
  el.textContent = text;
  el.classList.remove("caret");
}
async function count(el, to, ms) {
  if (C.ff) { el.textContent = to.toLocaleString("en-US"); return; }
  const n = Math.max(1, Math.round(ms / 40));
  for (let i = 1; i <= n; i++) { el.textContent = Math.round(to * (1 - Math.pow(1 - i / n, 3))).toLocaleString("en-US"); await sleep(40); }
}
function pos(el) { // stage-local box
  const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  return { x: (r.left - s.left) / S, y: (r.top - s.top) / S, w: r.width / S, h: r.height / S };
}
const temp = (el, ms) => { stage.appendChild(el); setTimeout(() => el.remove(), ms); };
function anim(el, frames, ms) { if (!C.ff && !RM && el.animate) el.animate(frames, { duration: ms, easing: "cubic-bezier(.16,1,.3,1)", fill: "forwards" }); }
async function moveCur(cur, x, y, ms = 900) {
  cur.style.transitionDuration = ms + "ms, 400ms";
  cur.style.transform = `translate(${x}px,${y}px)`;
  await sleep(ms);
}
function placeCur(cur, x, y) { cur.style.transitionDuration = "0ms"; cur.style.transform = `translate(${x}px,${y}px)`; void cur.offsetWidth; }
async function click(cur, host = stage) {
  on(cur, "down"); await sleep(130); on(cur, "down", false);
  if (C.ff) return;
  const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(cur.style.transform);
  if (!m) return;
  const r = document.createElement("i");
  r.className = "rip";
  r.style.left = (+m[1] + 4) + "px"; r.style.top = (+m[2] + 3) + "px";
  host.appendChild(r);
  setTimeout(() => r.remove(), 700);
}
async function clickEl(el, dx = .5, dy = .5, ms = 900) {
  const cur = $("#cur"), p = pos(el);
  on(cur);
  await moveCur(cur, p.x + p.w * dx, p.y + p.h * dy - 3, ms);
  await click(cur);
}

/* ---------- data shaping ---------- */
const LEADS = M.leads;
const CRIT_SHORT = ["Sponsor runs its own trial", "Endpoint graded from images", "Phase 2, 3 or pivotal in 2026 to 2027", "No reading center named"];
const named = p => /named$/i.test(p) && !/unnamed|not named|none/i.test(p);
const early = ph => /Phase 1/.test(ph);
const SHEET = ["Kodiak Sciences", "Annexon", "Opus Genetics", "Ocugen", "ReGenTree", "Stealth BioTherapeutics", "EyePoint Pharmaceuticals", "GenEditBio", "Avisi Technologies", "Breye Therapeutics"];
const ROWS = SHEET.map(n => LEADS.find(l => l.co === n)).map(l => ({ l, crit: [1, 1, early(l.phase) ? 0 : 1, named(l.partner) ? 0 : 1],
  why: named(l.partner) ? "central reader already named" : "Phase 1/2, too early" }));
ROWS.forEach(r => r.pass = r.crit.every(Boolean));
const PASS = ROWS.filter(r => r.pass).sort((a, b) => b.l.fit - a.l.fit);
const MORE = 83; // rows logged past the 10 shown
const WID = [136, 150, 74, 132, 76, 140, 140, 94, 150, 70];
const COLS = [...WSET.columns, "Criteria"].map((n, i) => [n, WID[i]]);
const MOBCOL = { 0: 112, 4: 72, 7: 76, 9: 72 }; // phone: Company, Phase, Fit, Criteria
const RH = 25;
const mh = i => MOBCOL[i] ? "" : " mh-c";
const quiet = p => /^none|unnamed|unspecified|not named/i.test(p);
const cellHTML = (l, c) => [
  `<span class="co">${esc(l.co)}</span>`,
  `<span>${esc(l.program)}</span>`,
  `<span class="ar ${l.area}">${l.area}</span>`,
  `<span>${esc(l.ind)}</span>`,
  `<span>${esc(l.phase)}</span>`,
  `<span>${esc(l.endpoint)}</span>`,
  `<span class="${quiet(l.partner) ? "mut" : ""}">${esc(l.partner)}</span>`,
  l.fit == null ? `<span class="mut">n/a</span>` : `<span class="fitc" style="--v:${l.fit / 100}"><span class="tr"><b></b></span><em>${l.fit}</em></span>`,
  `<span><i class="sd ${/recruit|active|enrolled/i.test(l.status) ? "" : "w"}"></i>${esc(l.status)}</span>`,
  `<span class="cq"><i></i><i></i><i></i><i></i></span>`,
][c];
const cellText = (l, c) => [l.co, l.program, l.area, l.ind, l.phase, l.endpoint, l.partner, l.fit == null ? "n/a" : String(l.fit), l.status, "Checking 4 criteria"][c];
const byCo = n => LEADS.find(l => l.co === n);
const SRC = [
  ["C", "clinicaltrials.gov", "ARCHER II: ANX007 in geographic atrophy"],
  ["C", "clinicaltrials.gov", "ALTO: tabirafusp tedromer in DME"],
  ["O", "ocugen.com", "OCU410 ArMaDa3 first patients dosed"],
  ["C", "clinicaltrials.gov", "ReNEW: elamipretide in dry AMD"],
  ["E", "eyepointpharma.com", "DURAVYU COMO trial fully enrolled"],
  ["C", "clinicaltrials.gov", "Capellion: TP-06 in persistent epithelial defect"],
  ["A", "atsenatx.com", "LIGHTHOUSE Phase 3 first patient dosed"],
  ["F", "fiercebiotech.com", "Breye Therapeutics closes Series A"],
  ["C", "clinicaltrials.gov", "GALAXY: ONL1204 in geographic atrophy"],
  ["C", "clinicaltrials.gov", "SAPPHIRE: VisiPlate glaucoma shunt"],
];
const LOG = [
  ["Planning 5 searches from the Webset criteria", ""],
  ...M.searches.map((q, i) => [`Searching Exa: <q>${esc(q)}</q>`, [31, 27, 18, 22, 40][i] + " results"]),
  [`Reading ${M.stats.trials} trial records`, ""],
  ["Checking reading centers named in registries", ""],
  [`${ROWS.length} candidates for the sheet`, ""],
];
const BOARD = [ // [company, column, cursor index]
  ["Annexon", 1, 0], ["Ocugen", 1, 1], ["Kodiak Sciences", 1, 2],
  ["Stealth BioTherapeutics", 2, 0], ["EyePoint Pharmaceuticals", 2, 1],
  ["Breye Therapeutics", 3, 2], ["Avisi Technologies", 3, 0],
];
function BG() { // board geometry, board-local px
  if (!MOB) {
    const cols = [0, 1, 2, 3].map(i => ({ x: 16 + i * 210, y: 80, w: 198, h: 604 }));
    return { cols, cw: 176, ch: 62, slot: (c, k) => ({ x: cols[c].x + 11, y: cols[c].y + 53 + k * 70 }), start: i => [840, 260 + i * 90] };
  }
  const cols = [{ x: 10, y: 66, w: 168, h: 524 }, { x: 188, y: 66, w: 172, h: 200 }, { x: 188, y: 276, w: 172, h: 150 }, { x: 188, y: 436, w: 172, h: 150 }];
  return { cols, cw: 152, ch: 44, slot: (c, k) => ({ x: cols[c].x + 8, y: cols[c].y + 44 + k * 50 }), start: i => [330, 200 + i * 110] };
}
const FOLLOW = ["Annexon", "Ocugen", "Kodiak Sciences"];
const PRIYA = M.people.findIndex(p => p.name === E.to);
const MAILS = [{ to: E.to, cc: E.cc, co: E.co, subj: E.subject, body: E.body.join("\n\n"), cites: E.cites },
  { to: "Marcus Ellery", co: "Ocugen", subj: "Central GA grading for ArMaDa3" },
  { to: "Hana Okafor", co: "Kodiak Sciences", subj: "OCT reading for ALTO" }];
const THREAD = [...M.thread.slice(0, 6), { who: "Dev", bot: true, t: "Priya moved from OCT grading to imaging lead. Good fit for an EZ pitch." }, ...M.thread.slice(6)];
const AGENTS = [["Dev", "News, papers, people and drafts"]];
const mention = t => esc(t).replace(/@([\w-]+)/g, '<span class="mn">@$1</span>');

/* ---------- build ---------- */
function build() {
  const tabs = [["web", "Full Web"], ["news", "News"], ["co", "Companies"], ["res", "Research"], ["ppl", "People"]];
  const cols = COLS.map(c => c[1] + "px").join(" ");
  const colsm = COLS.map((c, i) => MOBCOL[i] ? MOBCOL[i] + "px" : null).filter(Boolean).join(" ");
  const a = LEADS[0], bg = BG();
  stage.innerHTML = `
  <div class="lay" id="w1">
    <section class="lay" id="hero">
      <div class="h-copy"><p class="h-sub rv">Expand your business</p><h1 class="rv">Find the trials<br>that need you.</h1></div>
      <div class="q rv">
        <div class="qtabs">${tabs.map(([k, t]) => `<span class="qtab" data-k="${k}">${ic(k)}${t}</span>`).join("")}</div>
        <div class="qbox">
          <div class="qtxt"><span class="ph">Describe who you are looking for...</span></div>
          <div class="qfoot"><span class="cap"><span><b>Agent</b> Claude</span><span><b>Search</b> Exa</span><span><b>Scope</b> 2026 to 2027</span></span>
            <button class="go" tabindex="-1" aria-label="Run search">${ic("arr")}</button></div>
        </div>
      </div>
    </section>
    <div class="wpanel" id="wsp">
      <div class="wsh"><div class="flex"><div class="cap">Webset</div><h4>${esc(WSET.title)}</h4></div></div>
      <div class="wsb">
        <div class="wrow"><span class="k">Search</span><p>${esc(WSET.search)}</p></div>
        <div class="wrow"><span class="k">Each row is</span><span><span class="sel">${esc(WSET.rowIs)}${ic("chev")}</span></span></div>
        <div class="wrow"><span class="k">Find</span><span class="fnd"><b>${WSET.find.first}</b> first, then <b>${WSET.find.then}</b> every ${esc(WSET.find.every)}</span><span class="sofar">${WSET.find.soFar} so far</span></div>
        <div class="wrow"><span class="k">Must match <em class="mm">0 / ${WSET.criteria.length}</em></span>
          <div class="cards">${WSET.criteria.map((c, i) => `<div class="crc"><i class="cn">${i + 1}</i><span>${esc(c)}</span><span class="ck"><span class="spin"></span><span class="okb">${ic("ok")}</span></span></div>`).join("")}</div></div>
        <div class="wrow"><span class="k">Columns</span><p class="cols">${WSET.columns.map(esc).join(" &middot; ")}</p></div>
      </div>
      <div class="wsf"><span class="note">${esc(WSET.note)}</span><span class="flex"></span><button class="wbtn" tabindex="-1">Restart</button><button class="wbtn pri" tabindex="-1">Save</button></div>
    </div>
    <div class="wpanel" id="ws">
      <div class="wh"><span class="ttl">${esc(WSET.title)}</span><span class="sub">Webset &middot; Halden BD</span><span class="flex"></span>
        <span class="stt"><span class="spin"></span><svg class="ico ok" viewBox="0 0 16 16">${P.ok}</svg><span class="sl">Claude is searching</span></span></div>
      <div class="wb">
        <div class="log"><div class="cap">Agent log</div>${LOG.map(([t, n]) => `<div class="ll"><span class="mk"><span class="spin"></span><svg class="ico ok" viewBox="0 0 16 16">${P.ok}</svg></span><span class="tx" data-t="${esc(t)}"></span><span class="n">${n}</span></div>`).join("")}</div>
        <div class="feed">
          <div class="nums">
            <div class="num"><b data-to="${M.stats.pages}">0</b><span class="cap">Pages read</span></div>
            <div class="num"><b data-to="${M.stats.trials}">0</b><span class="cap">Trial records</span></div>
            <div class="num"><b data-to="${M.stats.companies}">0</b><span class="cap">Companies</span></div>
            <div class="num hi"><b data-to="${ROWS.length}">0</b><span class="cap">Candidates</span></div>
          </div>
          <div class="srcs"><div class="cap"><span>Sources</span><span>Registries and press</span></div>
            <div class="sgrid">${SRC.map(([f, d, t]) => `<div class="src"><span class="fv">${f}</span><span class="st"><b>${esc(t)}</b><span>${d}</span></span></div>`).join("")}</div></div>
        </div>
        <div class="sheet" style="--cols:${cols};--colsm:${colsm}">
          <div class="sbar"><span class="nbox">A1</span><span class="fx"><i>fx</i><span class="fxv"></span></span>
            <span class="fcnt"></span><span class="chip rec">${ic("res")}<b class="recn">0</b>&nbsp;searches</span><span class="chip srt">${ic("srt")}Fit</span></div>
          <div class="gwrap">
            <div class="ghd"><span></span>${COLS.map((c, i) => `<span class="${mh(i)}">${"ABCDEFGHIJ"[i]}</span>`).join("")}</div>
            <div class="ghr"><span>1</span>${COLS.map((c, i) => `<span class="${mh(i)}">${esc(c[0])}</span>`).join("")}</div>
            <div class="rnums">${ROWS.map((_, i) => `<span style="top:${i * RH}px">${i + 2}</span>`).join("")}</div>
            <div class="grows">${ROWS.map((r, i) => `<div class="gr" data-i="${i}">${COLS.map((_, c) => `<span class="gc${mh(c)}">${cellHTML(r.l, c)}</span>`).join("")}</div>`).join("")}<i class="selc"></i></div>
            <div class="pop"></div>
          </div>
          <div class="stabs"><span class="stab on">Leads <em class="lc">${ROWS.length}</em></span></div>
        </div>
      </div>
    </div>
  </div>
  <div class="lay slide" id="wc">
    <div class="wpanel" id="cpage">
      <div class="cph">
        <div class="cpl">
          <div class="cpt"><span class="ar ${K.tag}">${esc(K.tag)}</span><span class="cap rcase">Real case: public news and papers, found with Exa on 2026-12-16</span></div>
          <h3>${esc(K.co)}</h3>
          <div class="csub"><span class="s0">${esc(a.program)} &middot; ${esc(a.ind)}</span><span class="s1">${esc(K.sub)}</span></div>
        </div>
        <div class="fitbig"><b>${a.fit}</b><span>FIT</span></div>
        <button class="deepb" tabindex="-1">${ic("srch")}Deep search<span>${ic("arr")}</span></button>
      </div>
      <div class="abar"><span class="mk"><span class="spin"></span><svg class="ico ok" viewBox="0 0 16 16">${P.ok}</svg></span><span class="tx">Profile from the Webset row</span><span class="n"></span></div>
      <div class="ctabs"><span class="ctab on" data-t="ov">Overview</span><span class="ctab">Contacts <em>2</em></span><span class="ctab nw" data-t="news">News <em>${K.news.length}</em></span><span class="ctab nw" data-t="lit">Literature <em>${K.lit.length}</em></span></div>
      <div class="cbody">
        <div class="pane on" data-p="ov"><div class="ov">
          <div>
            <div class="facts">
              <div><span>Phase</span><b>${esc(a.phase)}</b></div><div><span>Patients (n)</span><b>${a.n ?? "Not posted"}</b></div>
              <div><span>Status</span><b>${esc(a.status)}</b></div><div><span>Imaging endpoint</span><b>${esc(a.endpoint)}</b></div>
            </div>
            <div class="why"><div class="cap">Why it fits</div>${a.why.map(w => `<div class="wi"><i>${ic("ok")}</i>${esc(w)}</div>`).join("")}</div>
          </div>
          <div>
            <div class="cap">Trial timeline</div>
            <div class="tl2"><span class="base"></span><span class="prog"></span>
              <span class="tn hit first" style="left:0"><i></i>Registered</span><span class="tn hit" style="left:33%"><i></i>Enrolling</span>
              <span class="tn now" style="left:55%"><i></i>Today</span><span class="tn last" style="left:100%"><i></i>Completes Jul 2027</span></div>
            <div class="cites"><div class="cap">Sources</div><span class="chip">${ic("doc")}ClinicalTrials.gov</span><span class="chip">${ic("news")}Company press release</span></div>
          </div>
        </div></div>
        <div class="pane" data-p="news"><div class="nl">${K.news.map(n => `<div class="ni"><div class="mt">${n.d} &middot; ${esc(n.src)}</div><b>${esc(n.t)}</b><p>${esc(n.s)}</p></div>`).join("")}</div></div>
        <div class="pane" data-p="lit"><div class="lt">
          <div class="pl">${K.lit.map(p => `<div class="pp"><div class="pm"><span class="yr">${p.y}</span><span class="vn">${esc(p.venue)}</span></div><h5>${esc(p.t)}</h5><div class="au">${esc(p.a)}</div><p>${esc(p.s)}</p></div>`).join("")}</div>
          <div class="angle"><div class="cap">What this means</div>${K.angle.map((t, i) => `<div><i>0${i + 1}</i><span>${esc(t)}</span></div>`).join("")}</div>
        </div></div>
      </div>
    </div>
  </div>
  <div class="lay slide" id="w2">
    <div class="wpanel" id="board">
      <div class="bh"><h4>Outreach board</h4><span class="sub">${PASS.length} leads &middot; top 7 shown</span><span class="flex"></span>
        <div class="team">${M.team.map(t => `<span class="av" style="background:${t.c}">${t.n}</span>`).join("")}</div></div>
      ${[["New leads", "#8B8BA3"], ["Follow up", "#1616E4"], ["Watch", "#C9860F"], ["Skip", "#CFCFDD"]].map(([t, c], i) => { const k = bg.cols[i];
        return `<div class="bcol" style="left:${k.x}px;top:${k.y}px;width:${k.w}px;height:${k.h}px"><h5><i style="background:${c}"></i>${t}<em>${i ? 0 : BOARD.length}</em></h5>${i ? `<div class="hint">Drop here</div>` : ""}</div>`; }).join("")}
      ${BOARD.map(([n], k) => { const l = byCo(n), s = bg.slot(0, k); return `<div class="card" style="width:${bg.cw}px;height:${bg.ch}px;transform:translate(${s.x}px,${s.y}px)">
        <div class="c1"><b>${esc(l.co)}</b><em>${l.fit}</em></div><div class="c2"><span class="ar ${l.area}">${l.area}</span><span class="pg">${esc(l.program)}</span></div></div>`; }).join("")}
      ${M.team.map((t, i) => `<div class="cur bc" style="transform:translate(${bg.start(i)[0]}px,${bg.start(i)[1]}px)">${CURSOR(t.c)}<span class="tagx" style="background:${t.c}">${t.n}</span></div>`).join("")}
      <div class="shade"></div>
      <div class="ppl">
        <div class="cap">People search &nbsp;/&nbsp; Follow up</div>
        <h4>Who to write to</h4>
        ${[`Searching Exa People: ${FOLLOW.join(", ")}`, "Matching roles to clinical operations and imaging", "Pulling work history", "Pulling recent activity"].map((t, i) =>
          `<div class="ll l${i + 1}"><span class="mk"><span class="spin"></span><svg class="ico ok" viewBox="0 0 16 16">${P.ok}</svg></span><span class="tx" data-t="${esc(t)}"></span></div>`).join("")}
        ${M.people.map((p, i) => `<div class="pc">
          <div class="pt"><span class="pa">${ini(p.name)}</span>
            <div class="pn"><b>${esc(p.name)}</b><span class="rl">${esc(p.role)}</span><span class="pm"><span class="co">${esc(p.co)}</span><span class="chip">${ic("doc")}${esc(p.src)}</span></span></div>
            <span class="vf"><span class="spin"></span><span class="okb">${ic("ok")}</span><span class="vt">Checking</span></span></div>
          <div class="p1"><b>Ex ${esc(p.hist[1] ? p.hist[1][1] : p.hist[0][1])} &middot; ${p.hist.length} roles</b><span>${esc(p.recent[0][0])}: ${esc(p.recent[0][1])}</span></div>
          ${i === PRIYA ? `<div class="px">
            <div><div class="cap">Experience</div><div class="xp">${p.hist.map(h => `<div class="xi"><b>${esc(h[0])}</b><div>${esc(h[1])}<em>${esc(h[2])}</em></div></div>`).join("")}</div></div>
            <div><div class="cap">Recent</div>${p.recent.map(r => `<div class="ri"><em>${esc(r[0])}</em><span>${esc(r[1])}</span></div>`).join("")}</div></div>`
          : ""}
        </div>`).join("")}
      </div>
    </div>
  </div>
  <div class="lay slide" id="w3">
    <div class="wpanel" id="mail">
      <div class="mh"><h4>Outreach drafts</h4><span class="sub">Written from the deep search</span><span class="flex"></span>
        <span class="sent"><b>0</b><span class="lbl">sent</span></span><button class="appr" tabindex="-1">Approve<span>${ic("arr")}</span></button></div>
      <div class="mlist">${MAILS.map((m, i) => `<div class="mi${i ? "" : " on"}"><span class="pa">${ini(m.to)}</span><div><b>${esc(m.to)}</b><div class="s1">${esc(m.co)} &middot; ${esc(m.subj)}</div>
        <div class="s2"><span class="spin"></span><span class="st2">Waiting</span></div></div></div>`).join("")}</div>
      <div class="comp2">
        <div class="mf"><span class="k">From</span>Halden Eye Imaging Lab</div>
        <div class="mf"><span class="k">To</span><span class="rc mto"></span><span class="rc mcc"></span></div>
        <div class="mf"><span class="k">Subject</span><b class="msub"></b></div>
        <div class="mbody"></div>
        <div class="mcites"><span class="cap">Cited</span><span class="chip">${ic("news")}${esc(E.cites[0])}</span><span class="chip">${ic("doc")}${esc(E.cites[1])}</span></div>
      </div>
    </div>
  </div>
  <div class="lay slide" id="thr">
    <div class="wpanel" id="thread">
      <div class="thh"><span class="hs">#</span><b>annexon-archer</b><span class="flex"></span><div class="team">${M.team.map(t => `<span class="av" style="background:${t.c}">${t.n}</span>`).join("")}</div></div>
      <div class="thm">${THREAD.map((m, i) => `<div class="msg${m.bot ? " bot" : ""}"><span class="mav" style="${m.bot ? "" : `background:${TEAM[m.who]}`}">${m.bot ? ic("bot") : m.who}</span>
        <div class="mbd"><div class="mhd">${esc(m.who)}${m.bot ? "<em>agent</em>" : ""}<span>2:${String(10 + i * 3).padStart(2, "0")} PM</span></div><p>${mention(m.t)}</p></div></div>`).join("")}
        <div class="typ"><span class="mav"></span><span class="dots"><i></i><i></i><i></i></span><span class="tw"></span></div></div>
      <div class="thc">
        <div class="ac"><div class="cap">Agents</div>${AGENTS.map(([n, d], i) => `<div class="aci${i ? "" : " on"}"><b>@${n}</b><span>${d}</span></div>`).join("")}</div>
        <div class="cbox"><span class="ctx ph">Message #annexon-archer</span><span class="snd">${ic("arr")}</span></div>
      </div>
    </div>
  </div>
  <section class="lay" id="end"><div class="inner">
    <div class="flow"><span class="fs">Search</span><i class="fa"></i><span class="fs">Qualify</span><i class="fa"></i><span class="fs">Reach out</span></div>
    <h2>Collaborate with your agents.</h2>
    <div class="recap"><div><b>${M.stats.pages.toLocaleString("en-US")}</b><span>Pages read</span></div><div><b>${PASS.length}</b><span>Leads matched</span></div><div><b>${M.people.length}</b><span>Contacts found</span></div><div><b>1</b><span>Email sent</span></div></div>
    <div class="ebtns"><button class="ebtn" id="replay2">Replay<span>${ic("re")}</span></button><a class="ebtn ghost2" href="../../index.html#work">More projects<span>${ic("arr")}</span></a></div>
  </div></section>
  <div class="cur" id="cur">${CURSOR("#0C0C24")}</div>
  <div class="toast"><i>${ic("ok")}</i>Follow-ups scheduled for next Tuesday</div>`;
  $("#replay2").onclick = () => { setUser(false); play(0); };
}

/* ---------- thread helpers ---------- */
function showTyp(i) {
  const m = THREAD[i], t = $(".typ"), av = $(".mav", t);
  t.classList.toggle("bot", !!m.bot);
  av.style.background = m.bot ? "" : TEAM[m.who];
  av.innerHTML = m.bot ? ic("bot") : m.who;
  $(".tw", t).textContent = `${m.who} is typing`;
  on(t);
}
async function post(i, typing = 900) {
  if (typing && !C.ff) { showTyp(i); await sleep(typing); }
  on($(".typ"), "on", false);
  const m = $$(".thm .msg")[i];
  on(m);
  anim(m, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], 500);
}
const setTab = t => { $$(".ctab[data-t]").forEach(x => on(x, "on", x.dataset.t === t)); $$(".pane").forEach(x => on(x, "on", x.dataset.p === t)); };

/* ---------- chapters ---------- */
async function chAsk() {
  const hero = $("#hero");
  on(hero);
  // headline drops in, the search box rises under it, the box takes focus, then the question types itself
  const [sub, h1, q] = $$(".rv", hero);
  await sleep(300); on(sub);
  await sleep(350); on(h1);
  await sleep(650); on(q);
  await sleep(1000);
  const qb = $(".qbox"), qt = $(".qtxt");
  on(qb, "focus");
  qt.innerHTML = '<span class="caret"></span>';
  await sleep(550);
  const t = qt.firstChild, txt = M.query;
  if (C.ff) t.textContent = txt;
  else for (let i = 0; i < txt.length;) { i = Math.min(txt.length, i + (i < 8 ? 1 : 4)); t.textContent = txt.slice(0, i); await sleep(i < 8 ? 55 : 12); }
  t.classList.remove("caret"); on(qb, "focus", false);
  await sleep(400);
  const go = $(".go");
  on(go, "down"); await sleep(160); on(go, "down", false); on(go, "pulse");
  await sleep(500);
}

async function chWebset() {
  on($("#hero"), "docked");
  await sleep(450);
  for (const k of ["co", "res"]) { on($(`.qtab[data-k=${k}]`)); await sleep(160); }
  $$(".qtab:not(.on)").forEach(t => on(t, "dim"));
  on($("#wsp"));
  await sleep(700);
  const mm = $(".mm"), cards = $$(".crc"), n = cards.length;
  cards.forEach(c => on(c, "run")); await sleep(450);
  cards.forEach(c => on(c, "done")); mm.textContent = `${n} / ${n}`;
  await sleep(300);
  const save = $(".wbtn.pri");
  await clickEl(save);
  on(save, "down"); await sleep(140); on(save, "down", false);
  await sleep(250);
  on($("#cur"), "on", false);
  await sleep(500);
}

const visCols = () => COLS.map((c, i) => [i, MOB ? MOBCOL[i] : c[1]]).filter(([, w]) => w);
async function chSheet() {
  on($("#wsp"), "gone");
  const ws = $("#ws"), st = $(".stt");
  on(ws, "ws-sheet"); on(ws);
  on(st, "done", false); $(".sl", st).textContent = "Filling the sheet";
  on(ws, "ws-sheet");
  await sleep(500);
  const rows = $$(".gr"), nums = $$(".rnums span"), sel = $(".selc"), nb = $(".nbox"), fx = $(".fxv"), pop = $(".pop"), gw = $(".gwrap");
  const vc = visCols(), xo = {};
  vc.reduce((x, [i, w]) => (xo[i] = [x, w], x + w), 0);
  let popTok = 0;
  const showPop = (r, k) => {
    const n = r.crit.filter(Boolean).length, tok = ++popTok;
    pop.innerHTML = `<b class="${r.pass ? "" : "bad"}">${n} / 4 match${r.pass ? "" : ": " + esc(r.why)}</b>` +
      r.crit.map((v, j) => `<div class="${v ? "y" : "n"}"><i>${ic(v ? "ok" : "x")}</i>${CRIT_SHORT[j]}</div>`).join("");
    const top = 52 + (k + 1) * RH + 2, room = gw.clientHeight || 488;
    pop.style.top = (top + 130 > room ? top - RH - 132 : top) + "px";
    on(pop);
    if (!C.ff) sleep(1100).then(() => { if (tok === popTok) on(pop, "on", false); });
  };
  const recn = $(".recn");
  // all 10 rows fill together, one column at a time, while the search count climbs
  $(".sl", st).textContent = "Running 100 Exa searches";
  const all10 = ROWS.map((_, k) => k), NC = COLS.length - 1;
  all10.forEach(k => { rows[k].style.top = k * RH + "px"; on(rows[k], "in"); on(nums[k]); });
  on(sel); sel.style.height = ROWS.length * RH + 1 + "px";
  for (let c = 0; c < NC; c++) {
    if (xo[c]) { sel.style.width = xo[c][1] + 1 + "px"; sel.style.transform = `translate(${xo[c][0] - 1}px,-1px)`; }
    nb.textContent = "ABCDEFGHIJ"[c] + "2:" + (ROWS.length + 1);
    fx.textContent = COLS[c][0];
    recn.textContent = Math.round((c + 1) / NC * 90);
    all10.forEach(k => { const cell = $$(".gc", rows[k])[c]; if (!C.ff && !RM) cell.classList.add("sh"); on(cell, "f"); });
    if (xo[c]) await sleep(150);
  }
  // match: criteria tick on every row together
  if (xo[NC]) { sel.style.width = xo[NC][1] + 1 + "px"; sel.style.transform = `translate(${xo[NC][0] - 1}px,-1px)`; }
  nb.textContent = "J2:" + (ROWS.length + 1); fx.textContent = "Checking 4 criteria";
  all10.forEach(k => on($$(".gc", rows[k])[NC], "f"));
  for (let j = 0; j < 4; j++) {
    all10.forEach(k => { const r = ROWS[k], bx = $$(".cq i", $$(".gc", rows[k])[NC])[j]; bx.className = r.crit[j] ? "y" : "n"; bx.innerHTML = ic(r.crit[j] ? "ok" : "x"); });
    await sleep(160);
  }
  all10.forEach(k => { if (!ROWS[k].pass) on(rows[k], "bad"); });
  recn.textContent = 100;
  const bad = all10.find(k => !ROWS[k].pass);
  showPop(ROWS[bad], bad);
  await hold(500);
  await sleep(1300);
  // then stream the long tail: 83 more rows scroll past and are logged to the list
  on(sel, "on", false); on(pop, "on", false);
  const gr2 = $(".grows"), rn = $(".rnums"), lc = $(".lc"), N0 = ROWS.length;
  const tail = Array.from({ length: MORE }, (_, k) => {
    const [co, program, area, ind, phase, endpoint, partner, fit, status] = M.more[k % M.more.length];
    return { co, program, area, ind, phase, endpoint, partner, fit, status };
  });
  const vis = gw.clientHeight - 52;
  fx.textContent = `Logging ${MORE} more to the list`;
  const step = C.ff ? MORE : 3;
  for (let k = 0; k < MORE; k += step) {
    let html = "", nh = "";
    for (let j = k; j < Math.min(k + step, MORE); j++) {
      const l = tail[j], top = (N0 + j) * RH;
      const cr = [!/CRO/.test(l.status), l.endpoint !== "n/a", /Phase 2|Phase 3|Pivotal/.test(l.phase), l.partner === "None named"];
      html += `<div class="gr in x${cr.every(Boolean) ? "" : " bad"}" style="top:${top}px">${COLS.map((_, c) => `<span class="gc${mh(c)} f">${c === COLS.length - 1 ? `<span class="cq">${cr.map(y => `<i class="${y ? "y" : "n"}">${ic(y ? "ok" : "x")}</i>`).join("")}</span>` : cellHTML(l, c)}</span>`).join("")}</div>`;
      nh += `<span class="on x" style="top:${top}px">${N0 + j + 2}</span>`;
    }
    gr2.insertAdjacentHTML("beforeend", html); rn.insertAdjacentHTML("beforeend", nh);
    const off = Math.max(0, (N0 + Math.min(k + step, MORE)) * RH - vis);
    gr2.style.transform = rn.style.transform = `translateY(${-off}px)`;
    lc.textContent = N0 + Math.min(k + step, MORE);
    nb.textContent = "A" + (N0 + Math.min(k + step, MORE) + 1);
    if (!C.ff) await sleep(45);
  }
  await sleep(C.ff ? 0 : 500);
  gr2.style.transform = rn.style.transform = "";
  await sleep(C.ff ? 0 : 700);
  on(sel, "on", false);
  await sleep(900);
  on(pop, "on", false); popTok++;
  on($("#cur"), "on", false);
  nb.textContent = "A1"; fx.textContent = `${ROWS.length + MORE} companies listed`;
  on(st, "done"); $(".sl", st).textContent = `${ROWS.length + MORE} companies found`;
  await sleep(600);
}

async function chProfile() {
  const row = $$(".gr")[ROWS.indexOf(PASS[0])];
  if (!C.ff) placeCur($("#cur"), W - 200, H - 60);
  await clickEl($(".gc", row), .4, .5, 1000);
  on(row, "pick");
  await sleep(300);
  on($("#cur"), "on", false);
  await hold(500);
  on($("#w1"), "away"); on($("#wc")); on($("#thr"));
  await sleep(1100);
  for (const w of $$(".wi")) { on(w); await sleep(260); }
  on($(".tl2"));
  await post(0, 900);
  await sleep(500);
  // JM asks the agent: the composer shows the @De autocomplete once
  const cb = $(".cbox"), ctx = $(".ctx"), ac = $(".ac");
  on(ctx, "ph", false);
  await type(ctx, "@De", 90);
  on(ac);
  await sleep(1100);
  on(ac, "on", false);
  const msg = THREAD[1].t;
  await type(ctx, msg, 30, 4);
  on(cb, "ready");
  await sleep(350);
  ctx.textContent = "Message #annexon-archer"; on(ctx, "ph"); on(cb, "ready", false);
  await post(1, 0);
  await sleep(900);
}

async function chDeep() {
  const cp = $("#cpage"), ab = $(".abar"), tx = $(".tx", ab), deep = $(".deepb");
  if (!C.ff) placeCur($("#cur"), MOB ? 200 : 520, MOB ? 400 : 520);
  await clickEl(deep, .45, .5, 500);
  on(deep, "down"); await sleep(70); on(deep, "down", false);
  on($("#cur"), "on", false);
  on(ab, "done");
  tx.textContent = `${K.news.length} news items · ${K.lit.length} papers · found with Exa`;
  on(cp, "cpage-deep");
  await sleep(125);
  setTab("news");
  await all(
    async () => { await sleep(150); for (const n of $$(".ni")) { on(n); await sleep(165); } },
    () => post(2, 1100),
  );
  await sleep(650);
  await clickEl($('.ctab[data-t="lit"]'), .5, .5, 400);
  on($("#cur"), "on", false);
  setTab("lit");
  await all(
    async () => { await sleep(150); for (const p of $$(".pp")) { on(p); await sleep(210); } },
    () => post(3, 950),
  );
  await sleep(250);
  on($(".lt"), "ang");
  on($(".angle"));
  await sleep(1300);
}

async function chBoard() {
  on($("#wc"), "away");
  on($("#w2"));
  await sleep(900); await hold(500);
  for (const a of $$("#board .av")) { on(a); await sleep(150); }
  const board = $("#board"), bg = BG(), curs = $$(".bc", board), cards = $$(".card", board), heads = $$(".bcol h5 em", board), colsEl = $$(".bcol", board);
  curs.forEach(c => on(c));
  const filled = [0, 0, 0, 0];
  let left = BOARD.length;
  const drag = async (k) => {
    const [, col, who] = BOARD[k], card = cards[k], cur = curs[who];
    const s = bg.slot(0, k), t = bg.slot(col, filled[col]++);
    await moveCur(cur, s.x + bg.cw * .6, s.y + bg.ch * .4, 700);
    await click(cur, board);
    on(card, "drag");
    card.style.transform = `translate(${t.x}px,${t.y}px) rotate(1.2deg)`;
    await moveCur(cur, t.x + bg.cw * .6, t.y + bg.ch * .4, 950);
    card.style.transform = `translate(${t.x}px,${t.y}px)`;
    on(card, "drag", false);
    if (col === 1) on(card, "fu");
    on(colsEl[col], "got");
    heads[col].textContent = filled[col];
    heads[0].textContent = --left;
  };
  const steps = [];
  for (let k = 0; k < BOARD.length; k++) { steps.push(drag(k)); await sleep(560); if (k === 2) steps.push(post(4, 900)); }
  await Promise.all(steps);
  curs.forEach(c => on(c, "on", false));
  await sleep(200);
  await sleep(600);
  await post(5, 1100);
  await sleep(1200);
}

async function chPeople() {
  const board = $("#board"), lls = $$(".ppl .ll", board), pcs = $$(".pc", board);
  $$(".card.fu", board).forEach(c => on(c, "glow"));
  await sleep(400);
  on($(".shade", board)); on($(".ppl", board));
  await sleep(700);
  const logLine = async ll => { on(ll); const t = $(".tx", ll); await type(t, t.dataset.t, 14, 3); await sleep(200); on(ll, "done"); };
  await logLine(lls[0]); await logLine(lls[1]);
  for (const pc of pcs) { on(pc); await sleep(260); }
  for (const pc of pcs) { const v = $(".vf", pc); on(v); $(".vt", v).textContent = "Verified"; await sleep(200); }
  await logLine(lls[2]);
  for (const p of $$(".p1", board)) { on(p); await sleep(220); }
  const pr = pcs[PRIYA];
  if (!C.ff) placeCur($("#cur"), MOB ? 300 : 1100, MOB ? 600 : 650);
  await hold(300);
  await clickEl($(".pt", pr), .35, .5, 800 * C.sp);
  await hold(300);
  on($("#cur"), "on", false);
  on(pr, "open");
  await sleep(400);
  for (const x of $$(".xi", pr)) { if (!RM) on(x, "sh"); on(x); await sleep(260); }
  await logLine(lls[3]);
  for (const x of $$(".ri", pr)) { if (!RM) on(x, "sh"); on(x); await sleep(300); }
  await post(6, 1000);
  await sleep(1500);
}

async function chEmail() {
  on($("#w2"), "away");
  on($("#w3"));
  await sleep(500);
  const items = $$(".mi"), mto = $(".mto"), mcc = $(".mcc"), msub = $(".msub"), mb = $(".mbody"), cites = $(".mcites");
  // the example email slides in; the other two keep drafting in the list
  items.forEach((x, j) => { if (j) { on(x, "drafting"); $(".st2", x).textContent = "Drafting"; } });
  const m = MAILS[0], it = items[0];
  on(it, "drafting"); $(".st2", it).textContent = "Drafting";
  mto.textContent = `${m.to} · ${m.co}`;
  mcc.textContent = m.cc ? `Cc ${m.cc}` : "";
  on(cites, "on", false);
  msub.innerHTML = `<span class="sdn">${esc(m.subj)}</span>`;
  mb.innerHTML = m.body.split("\n\n").map(t => `<p class="sdn">${esc(t)}</p>`).join("");
  for (const el of [...$$(".sdn", msub), ...$$(".sdn", mb)]) { await sleep(C.ff ? 0 : 160); on(el); }
  on(it, "drafting", false); on(it, "ready"); $(".st2", it).textContent = "Ready";
  on(cites);
  await post(7, 0);
  for (const c of $$(".chip", cites)) { await sleep(C.ff ? 0 : 200); on(c, "hl"); }
  await sleep(C.ff ? 0 : 700);
  const ap = $(".appr");
  if (!C.ff) placeCur($("#cur"), MOB ? 250 : 700, MOB ? 500 : 600);
  await clickEl(ap);
  on(ap, "down"); await sleep(140); on(ap, "down", false);
  ap.firstChild.textContent = "Approved";
  on(ap, "done");
  const sent = $(".sent b");
  on(it, "ready", false); on(it, "sentok"); $(".st2", it).textContent = "Sent";
  sent.textContent = 1;
  await sleep(300);
  on($("#cur"), "on", false);
  await sleep(400);
  on($(".toast"));
  await sleep(1200);
}

async function chEnd() {
  on($(".toast"), "on", false);
  on($("#w3"), "out"); on($("#thr"), "out");
  await sleep(500);
  on($("#end"));
  for (const el of $$("#end .fs, #end .fa")) { await sleep(C.ff ? 0 : 260); on(el); }
  await hold(500);
  for (const el of $$("#end h2, #end .recap, #end .ebtns")) { await sleep(C.ff ? 0 : 280); on(el, "in"); }
  await sleep(3900);
}

const CH = [
  { k: "Ask", d: 4700, sp: 1, run: chAsk },
  { k: "Webset", d: 4100, sp: 1, run: chWebset },
  { k: "Sheet", d: 5000, sp: 1.72, run: chSheet },
  { k: "Profile", d: 5000, sp: 1.79, run: chProfile },
  { k: "Deep search", d: 4500, sp: 1.26, run: chDeep },
  { k: "Board", d: 5000, sp: 2.13, run: chBoard },
  { k: "People", d: 5600, sp: 2.34, run: chPeople },
  { k: "Email", d: 4500, sp: 1.25, run: chEmail },
  { k: "End", d: 5000, sp: 1.65, run: chEnd },
];

/* ---------- player ---------- */
function setCh(i) {
  C.ch = i; C.chT = C.now; C.sp = CH[i].sp || 1;
  $$(".seg").forEach((s, j) => { s.classList.toggle("is-cur", j === i); s.classList.toggle("done", j < i); });
  $$(".ln").forEach(l => { const j = +l.dataset.i; on(l, "done", j < i); if (j !== i) l.querySelector("b").style.transform = ""; });
  $(".mlab span").textContent = `${String(i + 1).padStart(2, "0")} / ${CH.length}  ${CH[i].k}`;
}
async function play(from, still = false) {
  const g = ++C.gen;
  C.waiters = [];
  stage.classList.add("ff");
  C.ff = true;
  build();
  for (let i = 0; i < (still ? from + 1 : from); i++) { setCh(i); await CH[i].run(); }
  if (still) { setCh(from); return; }
  C.ff = false;
  void stage.offsetWidth;
  stage.classList.remove("ff");
  for (let i = from; i < CH.length; i++) {
    if (g !== C.gen) return;
    setCh(i);
    await CH[i].run();
  }
  if (g !== C.gen) return;
  on($("#end"), "on", false);
  await sleep(900);
  if (g === C.gen) play(0);
}

function layout() {
  const mob = innerWidth < 760 || innerHeight < 500 || (!html.classList.contains("pvw") && innerWidth < 900 && innerHeight > innerWidth * 1.15); // portrait tablets get the phone layout, scaled up
  const changed = mob !== MOB;
  MOB = mob; W = MOB ? 390 : 1280; H = 760;
  html.classList.toggle("mob", MOB); document.body.classList.toggle("mob", MOB);
  stage.style.width = W + "px"; stage.style.height = H + "px";
  if (MOB) {
    S = Math.min(innerWidth / W, 1.3, Math.max((innerHeight - 108) / H, .92)); // fit the phone height, but never shrink text below ~92%
    $(".view").style.setProperty("--vh", Math.ceil(H * S) + "px");
    stage.style.transform = `translateX(-50%) scale(${S})`;
  } else {
    const v = $(".view").getBoundingClientRect();
    S = Math.min((v.width - 24) / W, (v.height - 8) / H);
    stage.style.transform = `translate(-50%,-50%) scale(${S})`;
  }
  return changed;
}
addEventListener("resize", () => { if (layout() && C.gen) play(C.ch); });

function setUser(p) {
  C.user = p;
  chap.classList.toggle("is-paused", p);
  stage.classList.toggle("paused", p);
}
const jump = i => { setUser(false); play((i + CH.length) % CH.length); };
$(".segs").innerHTML = CH.map((c, i) => `<button class="seg" aria-label="Chapter ${i + 1}: ${c.k}"><span class="ln" data-i="${i}"><b></b></span><span class="lb"><i></i><span>${c.k}</span></span></button>`).join("");
$(".mdots").innerHTML = CH.map((_, i) => `<span class="ln" data-i="${i}"><b></b></span>`).join("");
$$(".seg").forEach((s, i) => s.onclick = () => jump(i));
$("#pp").onclick = () => setUser(!C.user);
$("#rp").onclick = () => jump(0);
$("#pv").onclick = () => jump(C.ch - 1);
$("#nx").onclick = () => jump(C.ch + 1);
addEventListener("keydown", e => { if (e.key === " " && e.target === document.body) { e.preventDefault(); $("#pp").click(); } });

/* ---------- background: biotech line art ---------- */
function helix() {
  let a = "", b = "", r = "";
  for (let y = 0; y <= 100; y += 2) {
    const s = 20 * Math.sin(y / 100 * Math.PI * 4);
    a += (y ? "L" : "M") + (50 + s).toFixed(1) + " " + y; b += (y ? "L" : "M") + (50 - s).toFixed(1) + " " + y;
  }
  for (let y = 4; y < 100; y += 6) { const s = 20 * Math.sin(y / 100 * Math.PI * 4); r += `M${(50 + s).toFixed(1)} ${y}L${(50 - s).toFixed(1)} ${y}`; }
  return `<path class="hx" d="${a}"/><path class="hx" d="${b}"/><path class="rg" d="${r}"/>`;
}
function hexes() {
  const hx = (cx, cy) => "M" + [0, 1, 2, 3, 4, 5].map(k => { const t = Math.PI / 6 + k * Math.PI / 3; return `${(cx + 15 * Math.cos(t)).toFixed(1)} ${(cy + 15 * Math.sin(t)).toFixed(1)}`; }).join("L") + "Z";
  return `<path d="${hx(38, 50)}"/><path d="${hx(64, 50)}"/><path d="M38 35V20M64 65v15M77 42.5l13-7.5M25 57.5l-13 7.5"/>` +
    `<circle class="dot" cx="38" cy="18" r="2.4"/><circle class="dot" cx="64" cy="82" r="2.4"/><circle cx="92" cy="34" r="3"/><circle cx="10" cy="66" r="3"/><path class="rg" d="M33 41l-5 9 5 9M69 41l5 9-5 9"/>`;
}
const OCT = [0, 1, 2, 3, 4].map(i => { const y = 30 + i * 9, d = 14 - i * 2.4; return `<path${i % 2 ? ' class="rg"' : ""} d="M4 ${y}C28 ${y} 36 ${y} 44 ${y + d}C50 ${y + d * 1.25} 56 ${y + d} 60 ${y + d * .4}C66 ${y} 76 ${y} 96 ${y}"/>`; }).join("");
const ART = {
  helix: helix(),
  vial: '<path d="M30 10h16M33 10v62a5 5 0 0 0 10 0V10M56 18h16M59 18v54a5 5 0 0 0 10 0V18M22 58h56"/><path class="rg" d="M33 44h10M59 50h10"/><circle cx="38" cy="58" r="1.8"/><circle cx="64" cy="62" r="1.3"/><circle cx="38" cy="66" r="1"/>',
  eye: '<path d="M6 50Q50 14 94 50Q50 86 6 50Z"/><circle cx="50" cy="50" r="17"/><circle cx="50" cy="50" r="7"/><circle class="dot" cx="55" cy="45" r="2.2"/><path class="rg" d="M50 33v-6M38 36l-3-5M62 36l3-5"/>',
  oct: OCT,
  mol: hexes(),
  ppl: '<circle cx="31" cy="40" r="7"/><circle cx="69" cy="40" r="7"/><circle cx="50" cy="33" r="9"/><path d="M18 72c0-12 6-19 13-19 4 0 7 2 9 5M82 72c0-12-6-19-13-19-4 0-7 2-9 5M34 78c0-15 7-23 16-23s16 8 16 23"/>',
  pill: '<g transform="rotate(-35 50 50)"><rect x="18" y="38" width="64" height="24" rx="12"/><path d="M50 38v24"/><path class="rg" d="M26 46h14"/></g>',
};
const BGS = [ // [art, x%, y%, size, opacity, ring, spin s (0 = still), rx, rz]
  ["helix", 6, 10, 150, .34, 0, 0, 55, -30], ["eye", 78, 6, 170, .36, 1, 160, 52, -20], ["mol", 30, 68, 120, .26, 0, 140, 50, -40],
  ["vial", 88, 60, 110, .24, 1, 0, 50, -35], ["ppl", 56, 76, 130, .28, 1, 0, 48, -25], ["oct", 18, 40, 150, .22, 0, 0, 58, -38],
  ["pill", 64, 30, 80, .18, 0, 90, 55, -45], ["helix", 92, 28, 90, .16, 0, 0, 55, -20], ["mol", 3, 78, 90, .18, 1, 120, 52, -30],
  ["eye", 44, 4, 80, .15, 0, 0, 55, -40], ["vial", 34, 22, 70, .14, 0, 0, 50, -30], ["oct", 72, 86, 120, .2, 0, 0, 58, -28],
];
$(".bg").innerHTML = BGS.map(([k, x, y, s, o, ring, t, rx, rz], i) =>
  `<span class="bgm${t ? "" : " still"}" style="--x:${x}%;--y:${y}%;--s:${s}px;--o:${o};--t:${t}s;--rx:${rx}deg;--rz:${rz}deg;--d:${38 + (i * 7) % 24}s;--dl:-${i * 4}s"><span class="tilt">${ring ? '<i class="ring"></i>' : ""}<svg viewBox="0 0 100 100">${ART[k]}</svg></span></span>`).join("");

layout();
tick();
const fromHash = () => {
  const h = /chapter=(\d+)/.exec(location.hash);
  const n = h ? Math.min(CH.length, Math.max(1, +h[1])) - 1 : 0, still = /still/.test(location.hash);
  play(n, still);
  setUser(still);
};
addEventListener("hashchange", fromHash);
fromHash();
})();
