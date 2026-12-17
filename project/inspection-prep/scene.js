/* Inspection prep autoplay film: a design concept for a QMS module that gets an imaging reading center ready for an FDA inspection.
   Built on the document library agent's Auditor role: numbered findings, each with what the document says, what the rule requires, gap or not, and the source.
   Same engine and player as the Client search film: one virtual clock, jumps rebuild and fast-forward, #chapter=N&still freezes a scene.
   "Try it yourself" mounts the interactive mode (app.js) in a window over the film. */
(() => {
const D = window.IP;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = $("#stage"), chap = $(".chap"), html = document.documentElement;
// Home-page preview (iframe or ?preview): no chrome, no clicks.
if (/[?&]preview\b/.test(location.search) || window.self !== window.top) html.classList.add("pv");
let MOB = false, W = 1280, H = 760, S = 1;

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


let curSc = null;
/* ---------- data shaping ---------- */
const AR = Object.fromEntries(D.areas.map(([k, n, ic, run]) => [k, { k, n, ic, run }]));
const ORDER = ["sop", "trn", "dev", "iqc", "cal", "dcm"]; // priority areas first, then the batches
const DOCS = ORDER.map(k => D.docs.filter(d => d[2] === k));
const NDOCS = D.docs.length;
const BAD = s => s !== "current";
const nOf = s => D.docs.filter(d => d[4] === s).length;
const SOP = D.sops[0], CHECKS = [0, 2, 3].map(i => SOP.checks[i]);
const GAPS = D.sops.reduce((n, s) => n + s.checks.filter(c => c.gap).length, 0);
// Scene 5: [finding, short text, document, owner, due, closes in the film]
const FIX = [
  ["Trained on rev C, rev D is current", "TR-0412", "L. Moreau", "Mar 5", false],
  ["Trainer signature missing", "TR-0398", "L. Moreau", "Mar 4", true],
  ["No QC software training on file", "TR-0420", "S. Nakamura", "Mar 6", false],
  ["Entries written over, not initialed", "QC-PS-031", "D. Ferris", "Mar 5", false],
  ["Monitor calibration expired", "CAL-MON-04", "T. Abiodun", "Mar 4", true],
];
const ini = n => n.split(" ").map(w => w[0]).join("").replace(".", "");
const ICON = (n, c = "") => `<i class="ph ph-${n}${c ? " " + c : ""}"></i>`;
const TB = sec => `<div class="wt"><span class="lg">${ICON("seal-check")}</span><b>QMS</b><span>Inspection prep</span><em>${sec}</em></div>`;
const sc = (id, h, sub, win, cls = "") => `<section class="sc ${cls}" id="${id}"><div class="capt"><h2 class="rv">${h}</h2>${sub ? `<p class="rv">${sub}</p>` : ""}</div>${win}</section>`;

/* ---------- build ---------- */
function build() {
  curSc = null;
  const N = D.notice;
  stage.innerHTML =
  sc("s1", "The inspector arrives Monday.", "An FDA inspection notice reaches an imaging reading center.",
    `<div class="cd rv"><b><small>6 months</small>4 days</b><span>to get every record<br>complete, signed and on file.<br>It usually takes 6 months.</span></div>
    <div class="win w1">${TB("Inbox")}<div class="wb">
      <div class="nh"><span class="nic">${ICON("envelope-simple")}</span><div><b>Inspection notice</b><span class="mono">${N.sent}</span></div></div>
      <h3 class="nsub">${N.subj}</h3>
      <div class="nrow"><span>Starts</span><b class="mono">${N.start}</b></div>
      <div class="nrow top"><span>Scope</span><ul>${N.scope.map((s, i) => `<li class="ni">${ICON(["student", "image-square", "warning-circle", "wrench", "shield-check"][i])}${s}</li>`).join("")}</ul></div>
    </div></div>`, "split") +
  sc("s2", "Read the folder, most important first.", "SOPs, training, deviations and CAPA are read in the first run. The rest follow in batches.",
    `<div class="win">${TB("Inspection folder")}<div class="wb fold">
      <div class="areas">${ORDER.map((k, i) => `<div class="ar" data-i="${i}"><span class="aic">${ICON(AR[k].ic)}</span><b>${AR[k].n}</b><span class="run mono">${AR[k].run === 1 ? "Run 1" : "Batch " + (i - 1)}</span>
        <div class="waf">${DOCS[i].map(d => `<i data-s="${d[4]}"></i>`).join("")}</div><span class="fl"></span></div>`).join("")}</div>
      <div class="tally"><div class="big"><b class="mono" id="rd">0</b><span>of ${NDOCS} documents read</span></div>
        ${[["expired", "Expired"], ["unsigned", "Unsigned"], ["missing", "Missing"]].map(([s, t]) => `<div class="st st-${s}"><b class="mono">${nOf(s)}</b><span>${t}</span></div>`).join("")}</div>
    </div></div>`) +
  sc("s3", "Check it against the rules.", `The Auditor role reads the training records against ${SOP.code}.`,
    `<div class="win">${TB("Gap check")}<div class="wb gap">
      <div class="qb"><span class="role">${ICON("shield-check")}Auditor</span><span class="qt"></span><span class="go">Run</span></div>
      <div class="gs"><span class="spin"></span><span class="gst">Reading ${D.docs.filter(d => SOP.scope.includes(d[2])).length} documents in scope</span></div>
      ${CHECKS.map((c, i) => `<div class="fd${c.gap ? "" : " ok"}"><b class="no mono">${i + 1}</b>
        <div><span class="lbl">The document says</span><p>${c.says}</p></div>
        <div><span class="lbl">The rule requires</span><p class="rq">${c.req}</p></div>
        <span class="gp ${c.gap ? "g-yes" : "g-no"}">${c.gap ? "Gap" : "No gap"}</span>
        <div class="src mono">${ICON("file-text")}${c.src}</div></div>`).join("")}
    </div></div>`) +
  sc("s4", "Missing is a finding too.", "Records the SOPs require that are expired or unsigned get a number, like any other gap.",
    `<div class="win">${TB("Findings")}<div class="wb miss">
      <div class="mc"><div class="doc form"><span class="dt">${ICON("student")}Training record TR-0398</span><b>SOP-QA-007 rev D</b>
          <div class="sig"><span>Trainee</span><em>M. Osei</em></div><div class="sig blank"><span>Trainer</span><em></em></div>
          <span class="stamp">Unsigned</span></div>
        <div class="mt"><span class="fno mono">F-02</span><p>The trainee signed. The trainer line is blank.</p><p class="rq">SOP-QA-007 §5.4: trainer and trainee both sign the training record.</p><span class="src mono">${ICON("file-text")}TR-0398 p.2</span></div></div>
      <div class="mc"><div class="doc cert"><span class="dt">${ICON("certificate")}Calibration certificate</span><b>Reading monitor MON-04</b>
          <div class="dl"><span>Issued</span><span class="mono">Jan 15, 2026</span></div><div class="dl"><span>Valid until</span><span class="mono">Jan 15, 2027</span></div>
          <span class="stamp">Expired</span></div>
        <div class="mt"><span class="fno mono">F-05</span><p>No newer certificate is in the folder.</p><p class="rq">SOP-QA-012 §8.2: reading monitors are calibrated every year and the certificate is filed.</p><span class="src mono">${ICON("file-text")}CAL-MON-04 · EQ-LIST</span></div></div>
    </div></div>`) +
  sc("s5", "Owners, dates, done.", "Every finding gets an owner and a due date. Closing one moves its area closer to ready.",
    `<div class="win">${TB("Findings")}<div class="wb own">
      <div class="ft"><div class="fh"><span>#</span><span>Finding</span><span>Owner</span><span>Due</span><span>Status</span></div>
        ${FIX.map(([t, doc, o, due], i) => `<div class="fr" data-i="${i}"><b class="mono">F-0${i + 1}</b><span class="t"><span>${t}</span><em class="mono">${doc}</em></span>
          <span class="o"><i class="av">${ini(o)}</i>${o}</span><span class="d mono">${due}</span><span class="sp">Open</span></div>`).join("")}</div>
      <div class="rd"><b class="rh">Ready per area</b>${ORDER.map((k, i) => `<div class="ra" data-i="${i}"><span>${AR[k].n}</span><div class="waf">${DOCS[i].map(d => `<i data-d="${d[0]}"></i>`).join("")}</div><b class="mono rn"></b></div>`).join("")}</div>
    </div></div>`) +
  `<section class="sc" id="end"><div class="ein">
    <h2 class="rv">Find the gaps before <br>the inspector does.</h2>
    <div class="stats rv"><div><b>${NDOCS}</b><span>documents read, <br>most important first</span></div><div><b>${GAPS}</b><span>numbered findings, <br>each with its source</span></div><div><b>${nOf("expired") + nOf("unsigned") + nOf("missing")}</b><span>records expired, <br>unsigned or missing</span></div></div>
    <div class="ebtns rv"><button class="eb pri" id="replay2">Replay</button><a class="eb" href="../../index.html#work">More projects</a></div>
    <p class="note rv">A design concept on sample data. It builds on the Auditor role of a document library agent that already does formal gap analysis.</p>
  </div></section>`;
  $("#replay2").onclick = () => jump(0);
}

/* ---------- helpers ---------- */
async function show(id) {
  const el = $("#" + id);
  if (curSc && curSc !== el) { on(curSc, "out"); on(curSc, "on", false); }
  curSc = el; on(el, "out", false); on(el);
  await sleep(120);
  for (const r of $$(".capt .rv", el)) { on(r); await sleep(140); }
  on($(".win", el), "in");
  await sleep(350);
}
const reveal = async (els, ms) => { for (const e of els) { on(e); await sleep(ms); } };
function readiness(open) { // documents on file and free of open findings, per area
  $$("#s5 .ra").forEach(ra => {
    const sq = $$("i", ra); let ok = 0;
    sq.forEach(i => {
      const d = D.docs.find(x => x[0] === i.dataset.d), f = FIX.find(x => x[1] === d[0]);
      const good = f ? !open.has(f[1]) : !BAD(d[4]);
      on(i, "ok", good); if (good) ok++;
    });
    $(".rn", ra).textContent = `${ok} of ${sq.length}`;
  });
}

/* ---------- chapters ---------- */
async function chNotice() {
  await show("s1");
  await reveal($$("#s1 .nh, #s1 .nsub, #s1 .nrow"), 220);
  await reveal($$("#s1 .ni"), 120);
  await sleep(250); on($("#s1 .cd"));
  await sleep(2100);
}
async function chFolder() {
  await show("s2");
  const rows = $$("#s2 .ar"), rd = $("#rd");
  let n = 0;
  for (const r of rows) {
    on(r);
    for (const i of $$(".waf i", r)) { on(i, "r"); rd.textContent = ++n; await sleep(32); }
  }
  await sleep(250);
  for (const r of rows) {
    const bad = $$(".waf i", r).filter(i => BAD(i.dataset.s));
    bad.forEach(i => on(i, "bad"));
    if (bad.length) { $(".fl", r).textContent = bad.map(i => i.dataset.s).join(", "); on($(".fl", r)); }
  }
  await sleep(250);
  await reveal($$("#s2 .st"), 200);
  await sleep(1500);
}
async function chGap() {
  await show("s3");
  const s = $("#s3");
  on($(".qb", s));
  await type($(".qt", s), SOP.ask, 18, 2);
  on($(".go", s), "down"); await sleep(160); on($(".go", s), "down", false);
  on($(".gs", s)); await sleep(500);
  $(".gst", s).textContent = "Writing numbered findings";
  await reveal($$(".fd", s), 650);
  on($(".gs", s), "done"); $(".gst", s).textContent = `${CHECKS.length} checks, ${CHECKS.filter(c => c.gap).length} gaps, each with its source`;
  await sleep(1500);
}
async function chMiss() {
  await show("s4");
  for (const m of $$("#s4 .mc")) { on(m); await sleep(500); on($(".stamp", m)); on($(".doc", m), "flag"); await sleep(350); }
  await reveal($$("#s4 .mt"), 250);
  await sleep(1700);
}
async function chOwn() {
  await show("s5");
  const s = $("#s5"), open = new Set(FIX.map(f => f[1]));
  readiness(open);
  await reveal($$(".fr", s), 110);
  on($(".rd", s));
  for (const r of $$(".fr", s)) { on(r, "set"); await sleep(170); }
  await sleep(300);
  for (const [i, f] of FIX.entries()) {
    if (!f[4]) continue;
    const r = $(`.fr[data-i="${i}"]`, s);
    on(r, "closed"); $(".sp", r).textContent = "Closed";
    open.delete(f[1]); readiness(open);
    await sleep(600);
  }
  await sleep(1500);
}
async function chEnd() {
  await show("end");
  await reveal($$("#end .ein > .rv"), C.ff ? 0 : 260);
  await sleep(3400);
}

const CH = [
  { k: "Notice", d: 5000, run: chNotice },
  { k: "Read the folder", d: 5600, run: chFolder },
  { k: "Gap check", d: 5600, run: chGap },
  { k: "Missing pieces", d: 5000, run: chMiss },
  { k: "Owners and dates", d: 5400, run: chOwn },
  { k: "End", d: 5000, run: chEnd },
];

/* ---------- try it yourself: the interactive mode in the same window ---------- */
function openTry() {
  setUser(true);
  document.body.classList.add("trying");
  $("#try").hidden = false;
  window.IPApp.mount($("#trywin"), closeTry);
}
function closeTry() {
  $("#try").hidden = true;
  $("#trywin").innerHTML = "";
  document.body.classList.remove("trying");
  jump(CH.length - 1);
}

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
  const mob = innerWidth < 760 || innerHeight < 500 || (innerWidth < 1000 && innerHeight > innerWidth * 1.15); // portrait tablets get the phone layout: the desktop stage would shrink text to ~8px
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
