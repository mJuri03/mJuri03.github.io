/* Search engine film: "Where's the signed copy?" in four short scenes.
   Same engine as the client search film: one clock drives everything; sleep() resolves against virtual time that only the
   pause button stops, a jump bumps the generation and rebuilds the stage, and #chapter=N&still fast-forwards to the end of
   scene N. Below 760px wide (or under 500px tall, or a portrait tablet) the stage is 390x760 with its own layout (.mob).
   Every file name, server and number in the window is made up for the demo. */
(() => {
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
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

/* ---------- build ---------- */
const CAPS = [
  ["Where's the signed copy?", "The audit is on Friday. The newest approved SOP is somewhere in here."],
  ["Ask in plain words.", "The answer comes back with the matching words marked and every file cited."],
  ["Behind the screen.", "A lead agent splits the question. One sub-agent per server searches its SQL index and its vector index at once."],
];
// Behind the screen: the crawl pipeline, with generic names. [icon, title, fact]
const PIPE = [
  ["hard-drives", "Shares", "Server A, B, C. 40 TB in all"],
  ["thermometer", "Hot and cold zones", "Unused files go cold. 40 TB down to 4 TB hot"],
  ["clock", "Nightly crawl", "02:00. Only changed folders are re-read"],
  ["database", "Snapshot", "Path, name, type, size, date per file"],
  ["text-aa", "SQL index", "Names and codes. 56 ms median"],
  ["graph", "Vector index", "Text in chunks. Scans read by a local vision model"],
  ["robot", "Agents", "Lead agent, one sub-agent per server"],
];
// Ask AI: a lead agent and one sub-agent per server, on the sample data.
const PLAN = ["Find SOP-GRD-014 on every server", "Keep approved versions and signed copies", "Flag anything newer that is not approved"];
const LANES = [
  { srv: "Server A", gb: 182, ms: 2600, steps: [["sql.query", 'names MATCH "SOP-GRD-014"', "7 rows"], ["vector.search", '"approved, signed copy"', "12 chunks"]], chips: [[1, "v6 SIGNED.pdf", "p. 1"], [2, "v6.docx", "p. 4"]] },
  { srv: "Server B", gb: 240, ms: 3200, steps: [["sql.query", 'path LIKE "QA/SOPs/%"', "3 rows"], ["vector.search", '"approved, signed copy"', "4 chunks"]], chips: [[3, "v7 DRAFT.docx", "p. 1"]] },
  { srv: "Server C", gb: 96, ms: 1500, steps: [["sql.query", 'names MATCH "SOP-GRD-014"', "0 rows"], ["vector.search", '"approved, signed copy"', "0 above 0.7"]], chips: [] },
];
const CITE = { 1: 0, 2: 0, 3: 1 }; // citation number -> lane
const ANS = [
  ["signature", "ok", "Signed copy", "Scanned PDF with both signatures", "QA/SOPs/Approved/SOP-GRD-014/SOP-GRD-014 Image Grading v6 SIGNED.pdf", 1],
  ["warning", "warn", "Newer draft, not approved", "Do not hand this one to the auditor", "QA/SOPs/Drafts/SOP-GRD-014 Image Grading v7 DRAFT.docx", 3],
];
// Ask view results: [icon, tone, title with <mark>, snippet with <mark>, path, cite, badge]
const RES = [
  ["signature", "ok", "<mark>SOP-GRD-014</mark> Image Grading v6 <mark>SIGNED</mark>.pdf", "\u2026version 6, <mark>approved</mark> by QA on Mar 3. <mark>Signed</mark> by the QA lead and the lab director\u2026", "Server A \u00b7 QA/SOPs/Approved/SOP-GRD-014/", 1, "Approved"],
  ["file-doc", "ok", "<mark>SOP-GRD-014</mark> Image Grading v6.docx", "\u2026source file for the <mark>approved</mark> version 6, page 4: grading steps and sign-off table\u2026", "Server A \u00b7 QA/SOPs/Approved/SOP-GRD-014/", 2, "Source"],
  ["warning", "warn", "<mark>SOP-GRD-014</mark> Image Grading v7 DRAFT.docx", "\u2026draft for review, not <mark>approved</mark>. No <mark>signatures</mark> yet\u2026", "Server B \u00b7 QA/SOPs/Drafts/", 3, "Not approved"],
];
const Q = "Newest approved SOP-GRD-014 and its signed copy?";
const LEAD = "Version 6 is the newest approved version. A newer draft exists but has no approval yet.";
function build() {
  stage.classList.remove("wide");
  stage.innerHTML = `
  ${CAPS.map(([h, p], i) => `<div class="cp" data-i="${i}"><h2>${h}</h2><p>${p}</p></div>`).join("")}
  <div class="big">
    <div class="bn"><b data-to="11.4" data-d="1" data-u="M">0</b><span>files</span></div>
    <div class="bn"><b data-to="4" data-d="0" data-u=" TB">0</b><span>hot, of 40 TB of documents, scans and images</span></div>
    <div class="bn"><b data-to="3" data-d="0" data-u="">0</b><span>shared drives</span></div>
  </div>
  <div class="win" id="win">
    <div class="wt"><span class="lg"><i class="ph ph-magnifying-glass"></i></span><b>QMS</b><span class="crumb">Search</span></div>
    <div class="wb">
      <div class="v" data-v="ask">
        <div class="sin ask"><i class="ph ph-sparkle"></i><span class="q"></span><span class="go">Ask AI</span></div>
        <div class="res"><p class="lead">${LEAD}</p>
          ${RES.map(([ic, tone, ti, sn, p, n, bd]) => `<div class="rr ${tone}"><i class="ph ph-${ic}"></i><div><div class="rt"><b>${ti}</b><em class="bd">${bd}</em><span class="cite">${n}</span></div><p class="sn">${sn}</p><span class="lk mono">${esc(p)}</span></div></div>`).join("")}
          <p class="rn">3 files of 518 GB searched across 3 servers. Local models only.</p></div>
      </div>
      <div class="v" data-v="flow">
        <div class="pipe">${PIPE.map(([ic, ti, f], i) => `${i ? '<i class="ph ph-arrow-right pa"></i>' : ""}<div class="pn"><b><i class="ph ph-${ic}"></i>${ti}</b><span>${f}</span></div>`).join("")}</div>
        <div class="ag">
          <div class="lc"><h4><i class="ph ph-robot"></i>Lead agent<em class="ls">plan</em></h4>
            <ol class="plan">${PLAN.map(t => `<li>${t}</li>`).join("")}</ol>
            <p class="srch">Sources</p><ul class="srcs"></ul></div>
          <div class="lanes"><div class="lh"><b>Sub-agents</b><span><em class="tot">0</em> GB across 3 servers</span></div>
            ${LANES.map((l, i) => `<div class="lane" data-i="${i}"><div class="lt"><b>Sub-agent ${i + 1} · ${l.srv}</b><span><em class="gb">0</em> GB</span></div><div class="bar"></div><ul>${l.steps.map(([t, a, r]) => `<li><code>${t}(${esc(a)})</code><span>${r}</span></li>`).join("")}</ul></div>`).join("")}</div>
          <p class="mg">Merged, ranked, cited.</p>
        </div>
      </div>
    </div>
  </div>
  <section id="end">
    <h2>The signed copy, in seconds.</h2>
    <p>A search engine and agent over 11.4 million files, on local models only.</p>
    <div class="recap"><div><b>56 ms</b><span>median search</span></div><div><b>96%</b><span>word F1 on scans</span></div><div><b>0</b><span>files sent outside</span></div></div>
    <div class="ebtns"><button class="eb pri" id="replay2" type="button">Replay</button><a class="eb" href="../../index.html#work">More projects</a></div>
  </section>`;
  $("#replay2").onclick = () => { setUser(false); play(0); };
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
/* ---------- chapters ---------- */
async function chProblem() {
  cap(0);
  await sleep(700);
  const bn = $$(".bn");
  on($(".big"));
  await all(...bn.map((b, i) => async () => { await sleep(i * 220); on(b); await countTo($("b", b), 1500); }));
  await sleep(2100);
}
async function chAsk() {
  on($(".big"), "on", false); on($("#win"), "on", false);
  on(stage, "wide"); cap(1);
  const v = $('.v[data-v="ask"]'), q = $(".q", v);
  view("ask");
  await sleep(250); on($("#win"));
  await sleep(250);
  on($(".sin", v), "focus");
  await type(q, Q, 20);
  await sleep(200);
  on($(".go", v)); await sleep(500);
  on($(".lead", v)); await sleep(350);
  for (const r of $$(".rr", v)) { on(r); await sleep(320); }
  await sleep(300); on(v, "hl"); on($(".rn", v));
  await sleep(2400);
}
async function chFlow() {
  on($("#win"), "on", false);
  await sleep(350);
  on(stage, "wide"); cap(2); view("flow");
  await sleep(50); on($("#win"));
  const v = $('.v[data-v="flow"]'), ls = $(".ls", v), tot = $(".tot", v);
  await sleep(200);
  for (const n of $$(".pn", v)) { on(n); await sleep(260); }
  for (const li of $$(".plan li", v)) { on(li); await sleep(160); }
  ls.textContent = "3 running";
  const lane = async (l, i) => { // each server in parallel; they finish at different times
    const el = $(`.lane[data-i="${i}"]`, v), steps = $$("li", el), gb = $(".gb", el);
    on(el); $(".bar", el).style.transitionDuration = l.ms + "ms"; on($(".bar", el), "run");
    await all(() => count(gb, l.gb, l.ms), async () => { for (const s of steps) { await sleep(l.ms / (steps.length + 1)); on(s); } });
    on(el, "done");
    for (const [n, f, pg] of l.chips) { $(".srcs", v).insertAdjacentHTML("beforeend", `<li style="order:${n}"><b>${n}</b>${f} <span>${pg}</span></li>`); await sleep(200); }
  };
  await all(() => count(tot, LANES.reduce((a, l) => a + l.gb, 0), Math.max(...LANES.map(l => l.ms))), ...LANES.map((l, i) => () => lane(l, i)));
  ls.textContent = "merged"; on($(".mg", v));
  await sleep(1400);
}
async function chEnd() {
  cap(-1); on($("#win"), "on", false);
  await sleep(150);
  const end = $("#end");
  on(end);
  for (const el of $$("#end h2, #end p, #end .recap, #end .ebtns")) { await sleep(C.ff ? 0 : 160); on(el, "in"); }
  on(stage, "wide", false); // after the window has faded, so it does not jump
  await sleep(3800);
}

const CH = [
  { k: "The question", d: 5000, run: chProblem },
  { k: "Ask AI", d: 6000, run: chAsk },
  { k: "Behind the screen", d: 8800, run: chFlow },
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
  const mob = innerWidth < 760 || innerHeight < 500 || (!html.classList.contains("pv") && innerWidth < 900 && innerHeight > innerWidth * 1.15); // portrait tablets get the phone layout, scaled up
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
