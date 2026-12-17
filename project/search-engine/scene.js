/* Search engine film: "Where's the signed copy?" in six short scenes.
   Same engine as the client search film: one clock drives everything; sleep() resolves against virtual time that only the
   pause button stops, a jump bumps the generation and rebuilds the stage, and #chapter=N&still fast-forwards to the end of
   scene N. Below 760px wide (or under 500px tall) the stage is 390x760 with its own layout (.mob).
   The window's content comes from app.js on the invented index in data.js; "Try it yourself" mounts the full app there. */
(() => {
const A = window.SEApp;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = $("#stage"), chap = $(".chap"), html = document.documentElement;
let MOB = false, W = 1280, H = 760, S = 1;
// Home-page preview (iframe or ?preview): loop on its own, no chrome, no clicks.
if (/[?&]preview\b/.test(location.search) || window.self !== window.top) html.classList.add("pv");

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

/* ---------- build ---------- */
const CAPS = [
  ["Where's the signed copy?", "The audit is on Friday. The newest approved SOP is somewhere in here."],
  ["Type, and it's there.", "Results on every keystroke. 56 ms median over 11.4M files."],
  ["Even the scans have text.", "Every page is read by a local vision model."],
  ["Ask in plain words.", "A local agent searches, checks the folders, then answers with paths."],
  ["Tested, not guessed.", "150 questions with known answers, run on the real index."],
  ["Behind the screen.", "Every night, three shares become one index. Names and metadata only, on our own machines."],
];
// The real pipeline, with generic names. [node key, icon, title, facts]
const FLOW = [
  [["shares", "hard-drives", "Shares", ["Share A, B and C", "11.4M files, about 10 TB"]]],
  [["crawl", "clock", "Nightly crawl", ["02:00 every night", "A folder is re-listed only if it changed, or anything in it changed in 30 days", "Full re-list every 7 days"]]],
  [["snap", "database", "Snapshot", ["Per file: path, name, type, size, modified", "One SQLite listing per folder"]]],
  [["index", "text-aa", "Name index", ["SQLite FTS5, built new, then swapped in", "A name match ranks 10x a folder match", "56 ms median over 11.4M"]],
   ["text", "file-text", "Text extraction", ["PDF page by page. Empty, garbled or scanned pages go to the local vision model, retry once, then Tesseract", "Office and email via markitdown, 8 workers", "96% word F1 on 82 checked files"]]],
  [["agent", "robot", "Agent", ["Local model only, cloud models refused", "search_files, list_folder, folder_stats", "Sees names and metadata, not contents"]]],
];
// [time, event, detail, node it lights up]
const TRACE = [
  ["02:00:00", "crawl.walk", "Share A, 412,880 folders", "crawl"],
  ["02:47:31", "snapshot.write", "9,206 changed folders", "snap"],
  ["03:10:12", "index.swap", "names.db, 11.4M rows", "index"],
  ["03:26:48", "vision.read", "page 3, scanned", "text"],
  ["09:14:05", "agent.search_files", "\"SOP-GRD-014\", 7 hits", "agent"],
];
const QUERY = "SOP grading", Q0 = ASK[0];
const SIGNED = A.byPath("QA/SOPs/Approved/SOP-GRD-014/SOP-GRD-014 Image Grading v6 SIGNED.pdf");
const row = (r, words) => `<li class="r"><i class="ph ph-${A.IC[r.ext]} fi ${r.ext}"></i><div class="rn"><b>${A.hl(r.name, words)}</b><span class="mono">${A.esc(r.folder)}</span></div><span class="rd mono">${r.date}</span></li>`;
function build() {
  const hits = A.search(QUERY);
  stage.innerHTML = `
  ${CAPS.map(([h, p], i) => `<div class="cp" data-i="${i}"><h2>${h}</h2><p>${p}</p></div>`).join("")}
  <div class="big">
    <div class="bn"><b data-to="11.4" data-d="1" data-u="M">0</b><span>files</span></div>
    <div class="bn"><b data-to="10" data-d="0" data-u=" TB">0</b><span>of documents, scans and images</span></div>
    <div class="bn"><b data-to="3" data-d="0" data-u="">0</b><span>shared drives</span></div>
  </div>
  <div class="win" id="win">
    <div class="wt"><span class="lg"><i class="ph ph-magnifying-glass"></i></span><b>QMS</b><span class="crumb">Search</span><button class="back2" id="back2" type="button"><i class="ph ph-arrow-counter-clockwise"></i>Replay demo</button></div>
    <div class="wb">
      <div class="v" data-v="type">
        <div class="sin"><i class="ph ph-magnifying-glass"></i><span class="q"></span></div>
        <p class="st"></p>
        <ol class="res"></ol>
      </div>
      <div class="v" data-v="open">
        <ol class="res slim">${hits.rows.slice(0, 4).map(r => row(r, hits.words).replace('<li class="r"', `<li class="r${r === SIGNED ? " pick" : ""}"`)).join("")}</ol>
        <aside class="pane">${A.pane(SIGNED)}</aside>
      </div>
      <div class="v" data-v="ask">
        <div class="sin ask"><i class="ph ph-sparkle"></i><span class="q"></span><span class="go">Ask AI</span></div>
        <ul class="stp">${Q0.steps.map(A.step).join("")}</ul>
        <p class="lead">${A.esc(Q0.lead)}</p>
        <div class="aw">${Q0.cards.slice(1).map(A.card).join("")}</div>
      </div>
      <div class="v" data-v="test">
        <div class="tests">${ABOUT.test.map(([k, v, d]) => { const [a, b] = v.split("/"); return `<div class="tr"><b><em data-n="${a}">0</em>/${b}</b><div><strong>${k}</strong><span>${d}</span></div></div>`; }).join("")}</div>
        <p class="loc"><i class="ph ph-lock-key"></i><span><b>Local models only.</b> Search, parsing and the agent run on our own machines. Nothing leaves the building.</span></p>
      </div>
      <div class="v" data-v="flow">
        <div class="flow">${FLOW.map((col, i) => `${i ? '<i class="ph ph-arrow-right fa"></i>' : ""}<div class="fcol">${col.map(([k, ic, t, facts]) => `<div class="fn" data-k="${k}"><b><i class="ph ph-${ic}"></i>${t}</b><ul>${facts.map(f => `<li>${f}</li>`).join("")}</ul></div>`).join("")}</div>`).join("")}</div>
        <ol class="trace">${TRACE.map(([t, ev, d]) => `<li><span class="mono tt">${t}</span><code>${ev}</code><span>${d}</span></li>`).join("")}</ol>
        <p class="next">Next: search inside documents, re-read changed files, a read_file tool.</p>
      </div>
      <div class="v" data-v="try" id="try"></div>
    </div>
  </div>
  <section id="end">
    <h2>The signed copy, in seconds.</h2>
    <p>A search engine and agent over 11.4 million files, on local models only.</p>
    <div class="recap"><div><b>56 ms</b><span>median search</span></div><div><b>96%</b><span>word F1 on scans</span></div><div><b>0</b><span>files sent outside</span></div></div>
    <div class="ebtns"><button class="eb" id="replay2" type="button">Replay</button><button class="eb pri" id="try2" type="button">Try it yourself</button><a class="eb" href="../index.html">More projects</a></div>
  </section>`;
  $("#replay2").onclick = () => { setUser(false); play(0); };
  $("#back2").onclick = () => { setUser(false); play(0); };
  $("#try2").onclick = () => {
    setUser(true);
    on(stage, "wide", false);
    on(stage, "trying");
    view("try");
    A.mount($("#try"));
  };
}

/* ---------- helpers ---------- */
const cap = i => $$(".cp").forEach(c => on(c, "on", +c.dataset.i === i));
const view = k => $$(".v").forEach(v => on(v, "on", v.dataset.v === k));
async function countTo(el, ms) {
  const to = +el.dataset.to, d = +el.dataset.d, u = el.dataset.u, f = x => x.toFixed(d) + u;
  if (C.ff || RM) { el.textContent = f(to); return; }
  const n = Math.max(1, Math.round(ms / 40));
  for (let i = 1; i <= n; i++) { el.textContent = f(to * (1 - Math.pow(1 - i / n, 3))); await sleep(40); }
}
function results(v, s) {
  const { rows, words } = A.search(s);
  $(".st", v).textContent = `${rows.length.toLocaleString("en-US")} match${rows.length === 1 ? "" : "es"}`;
  $(".res", v).innerHTML = rows.slice(0, 6).map(r => row(r, words)).join("");
}

/* ---------- chapters ---------- */
async function chProblem() {
  cap(0);
  await sleep(700);
  const bn = $$(".bn");
  on($(".big"));
  await all(...bn.map((b, i) => async () => { await sleep(i * 220); on(b); await countTo($("b", b), 1500); }));
  await sleep(2100);
}
async function chType() {
  on($(".big"), "on", false); cap(1);
  const v = $('.v[data-v="type"]'), q = $(".q", v);
  view("type"); on($("#win"));
  await sleep(500);
  on($(".sin", v), "focus");
  q.classList.add("caret");
  for (const part of ["SOP", " grading"]) {
    for (const ch of part) { q.textContent += ch; await sleep(75); }
    results(v, q.textContent);
    await sleep(380);
  }
  await sleep(2100);
  q.classList.remove("caret");
}
async function chOpen() {
  cap(2);
  const v = $('.v[data-v="open"]');
  view("open");
  await sleep(450);
  on($(".r.pick", v)); // the highlight lands on v6 SIGNED
  await sleep(500);
  on($(".pane", v));
  await sleep(600);
  on($(".route", v), "pulse");
  await sleep(2900);
}
async function chAsk() {
  cap(3);
  const v = $('.v[data-v="ask"]'), q = $(".q", v);
  view("ask");
  await sleep(350);
  on($(".sin", v), "focus");
  await type(q, Q0.q, 22);
  await sleep(250);
  on($(".go", v));
  for (const li of $$(".sp", v)) {
    on(li); await sleep(450);
    on(li, "done"); $("em", li).textContent = A.tool(...Q0.steps[$$(".sp", v).indexOf(li)]);
  }
  await sleep(200);
  on($(".lead", v));
  await sleep(300);
  for (const c of $$(".ac", v)) { on(c, "on"); await sleep(320); }
  await sleep(1700);
}
async function chTest() {
  cap(4);
  const v = $('.v[data-v="test"]');
  view("test");
  await sleep(350);
  await all(...$$(".tr", v).map((t, i) => async () => { await sleep(i * 260); on(t); await count($("em", t), +$("em", t).dataset.n, 800); }));
  await sleep(400); on($(".loc", v));
  await sleep(2400);
}
async function chFlow() {
  on($("#win"), "on", false);
  await sleep(350);
  on(stage, "wide"); cap(5); view("flow");
  await sleep(50); on($("#win"));
  const v = $('.v[data-v="flow"]'), fn = k => $(`.fn[data-k="${k}"]`, v);
  await sleep(400);
  on(fn("shares"), "lit");
  for (const [i, li] of $$(".trace li", v).entries()) {
    $$(".fn.lit", v).forEach(n => on(n, "lit", false));
    on(fn(TRACE[i][3]), "lit"); on(li);
    await sleep(720);
  }
  await sleep(250); on($(".next", v));
  await sleep(1300);
}
async function chEnd() {
  cap(-1); on($("#win"), "on", false); on(stage, "wide", false);
  await sleep(500);
  const end = $("#end");
  on(end);
  for (const el of $$("#end h2, #end p, #end .recap, #end .ebtns")) { await sleep(C.ff ? 0 : 260); on(el, "in"); }
  await sleep(3800);
}

const CH = [
  { k: "The question", d: 5000, run: chProblem },
  { k: "Search", d: 5300, run: chType },
  { k: "Scans", d: 5000, run: chOpen },
  { k: "Ask AI", d: 6000, run: chAsk },
  { k: "Tested", d: 5000, run: chTest },
  { k: "Behind the screen", d: 6200, run: chFlow },
  { k: "End", d: 5200, run: chEnd },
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
  const mob = innerWidth < 760 || innerHeight < 500;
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
