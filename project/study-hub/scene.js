/* Study Hub autoplay film: one white app window on a graphite backdrop, a white headline per scene.
   Engine and player from the Client search film: sleep() runs on a virtual clock that only pause stops, a jump bumps the
   generation so old chapter chains never wake, and jumping to chapter N rebuilds the stage and runs the chapters before N
   instantly (.ff turns transitions off). Below 760px wide (or under 500px tall) the stage is 390x760 with its own layout (.mob).
   "Try it yourself" loads the interactive hub (app.html) inside the window. Sample data only. */
(() => {
const D = window.SH;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = $("#stage"), chap = $(".chap"), html = document.documentElement;
let MOB = false, W = 1280, H = 760, S = 1;
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const CURSOR = c => `<svg viewBox="0 0 22 22" aria-hidden="true"><path d="M4 3l13 7.2-5.6 1.3-2.6 5.3z" fill="${c}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
const ic = n => `<i class="ph ph-${n}" aria-hidden="true"></i>`;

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
const on = (el, cls = "on", v = true) => el && el.classList.toggle(cls, v);
async function type(el, text, ms = 22, chunk = 1) {
  if (C.ff) { el.textContent = text; return; }
  el.classList.add("caret");
  for (let i = 0; i <= text.length; i += chunk) { el.textContent = text.slice(0, i); await sleep(ms); }
  el.textContent = text;
  el.classList.remove("caret");
}
async function count(el, to, ms) {
  if (C.ff) { el.textContent = to; return; }
  const n = Math.max(1, Math.round(ms / 40));
  for (let i = 1; i <= n; i++) { el.textContent = Math.round(to * (1 - Math.pow(1 - i / n, 3))); await sleep(40); }
}
function pos(el) { // stage-local box
  const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  return { x: (r.left - s.left) / S, y: (r.top - s.top) / S, w: r.width / S, h: r.height / S };
}
async function moveCur(cur, x, y, ms = 900) {
  cur.style.transitionDuration = ms + "ms, 400ms";
  cur.style.transform = `translate(${x}px,${y}px)`;
  await sleep(ms);
}
async function click(cur) {
  on(cur, "down"); await sleep(130); on(cur, "down", false);
  if (C.ff) return;
  const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(cur.style.transform);
  if (!m) return;
  const r = document.createElement("i");
  r.className = "rip";
  r.style.left = (+m[1] + 4) + "px"; r.style.top = (+m[2] + 3) + "px";
  stage.appendChild(r);
  setTimeout(() => r.remove(), 700);
}
async function clickEl(el, dx = .5, dy = .5, ms = 800) {
  const cur = $("#cur"), p = pos(el);
  on(cur);
  await moveCur(cur, p.x + p.w * dx, p.y + p.h * dy - 3, ms);
  await click(cur);
}
const reveal = async (els, ms) => { for (const e of els) { on(e); await sleep(ms); } };

/* ---------- content (sample data, consistent with data.js) ---------- */
const PROJ = [
  { p: "A", what: "Corneal endothelium", prog: 4, over: 0, flags: 3, st: "watch", hp: 78 },
  { p: "B", what: "Retina OCT", prog: 1, over: 0, flags: 1, st: "bad", hp: 92 },
  { p: "C", what: "Fundus photography", prog: 1, over: 2, flags: 3, st: "watch", hp: 84 },
  { p: "D", what: "Corneal topography", prog: 5, over: 1, flags: 4, st: "watch", hp: 70 },
];
const ST = { bad: "Behind", watch: "Watch", ok: "On track" };
const ATT = [
  ["308-0021", "Month 3", "B", "Write to Site 308", "6 of 8 images on the file share", "bad"],
  ["214-0137", "Screening", "A", "Make the submission folder", "1 of 1 working day used", "warn"],
  ["412-0020", "Screening", "D", "Chase the site's reply", "Letter sent yesterday", ""],
  ["117-0042", "Screening", "A", "Download the upload", "1 of 1 working day used", "warn"],
];
const TODO = [
  ["308-0021", "Month 3", "B", "Write to the site", "File share has 6 of 8 images", "Draft letter"],
  ["412-0020", "Screening", "D", "Chase the site's reply", "Subject ID letter sent yesterday", ""],
  ["214-0137", "Screening", "A", "Make the submission folder", "Limit 1 working day, due today", "Mark done"],
  ["117-0042", "Screening", "A", "Download the upload", "Limit 1 working day, due today", "Mark done"],
  ["117-0063", "Screening", "D", "Download the upload", "Arrived this morning", "Mark done"],
];
const SRCS = [
  ["cloud-arrow-up", "Upload portal", "8 images", "Received Feb 26", "ok"],
  ["folder-simple", "File share", "6 images", "Right eye nasal and superior missing", "bad"],
  ["database", "Grading database", "Not loaded", "Waits for the full set", "no"],
  ["list-checks", "Task log", "Receive written", "By the coordinator, Feb 26", "ok"],
];
const LETTER = "Dear Site 308 team,\n\nSubject 308-0021, Month 3, visit of Feb 24, 2031. We received 8 images in the portal, but only 6 reached us intact. The right eye nasal and superior images are missing.\n\nPlease upload them again within 5 working days.\n\nR. Okafor, image coordinator";
const TRACE = [
  ["09:00:02", "portal.fetch", "Project B, Site 308", "12 uploads", ""],
  ["09:00:03", "sql.query", "grading database, read-only", "62 visits", ""],
  ["09:00:05", "fs.list", "share B/308-0021/Month 3", "6 files", ""],
  ["09:00:05", "check.compare", "portal 8 vs share 6", "FAIL, red flag", "bad"],
  ["09:00:06", "write.letter", "Missing images, Site 308", "waits for a human", "wait"],
  ["09:00:07", "thread.post", "What should be done today?", "posted", ""],
];

/* ---------- build ---------- */
const pills = n => `<span class="rdlg">${["R", "D", "L", "G"].map((l, i) => `<i class="s${l}${i < n ? " f" : ""}">${l}</i>`).join("")}</span>`;
function build() {
  stage.innerHTML = `
  <div class="cap"><h2 id="ch2"></h2><p id="csub"></p></div>
  <section class="win" id="win">
    <div class="wbar"><span class="wlogo">${ic("binoculars")}</span><b>Study Hub</b><span class="wcrumb" id="crumb"></span><span class="flex"></span><span class="wtag">Sample data</span><button class="wx" id="wback" tabindex="-1">${ic("arrow-left")}Back to the film</button></div>
    <div class="wbody">

      <div class="wv" data-v="dash">
        <div class="pcs">${PROJ.map(x => `<div class="pc x ${x.st}" data-p="${x.p}">
          <div class="pt"><b>Project ${x.p}</b><span class="hs">${ST[x.st]}</span></div>
          <span class="pw">${x.what}</span>
          <span class="hb"><i style="--w:${x.hp}%"></i></span>
          <div class="pn"><span><b data-to="${x.prog}">0</b>in progress</span><span><b data-to="${x.over}" class="${x.over ? "r" : ""}">0</b>overdue</span><span><b data-to="${x.flags}">0</b>flags</span></div>
        </div>`).join("")}</div>
        <div class="att"><h3 class="x">Needs attention</h3>${ATT.map(([id, v, p, t, why, k]) => `<div class="ar x ${k}"><span class="pj">${p}</span><b class="mono">${id}</b><span class="mut">${v}</span><span class="at">${t}</span><span class="aw">${why}</span></div>`).join("")}</div>
      </div>

      <div class="wv" data-v="thread">
        <aside class="tl">
          <h3>Threads</h3>
          <div class="ti new"><b>What should be done today?</b><span>Agent: 5 things, most urgent first</span></div>
          <div class="ti"><b>Site 308 missing images</b><span>T. Nguyen: the set on the share has 6</span></div>
          <div class="ti"><b>Project D escalations</b><span>R. Okafor: calling them this morning</span></div>
          <div class="ti"><b>Load queue</b><span>P. Mendes: two screenings wait on folders</span></div>
        </aside>
        <div class="tv">
          <div class="msgs">
            <div class="m me x"><span class="av">RO</span><div><div class="mh"><b>R. Okafor</b><span>09:01</span></div><p><span class="mc">@agent</span> what should be done today?</p></div></div>
            <div class="m ai x"><span class="av ag">${ic("sparkle")}</span><div class="mm"><div class="mh"><b>Agent</b><span>09:01</span></div>
              <div class="stp">${["read 4 projects, 62 visits, 14 flags", "checked 13 working-day clocks", "ranked urgent first, then longest waiting"].map(s => `<span class="x">${ic("check")}${s}</span>`).join("")}</div>
              <p class="x">5 things to do today, most urgent first:</p>
              <div class="todo">${TODO.map(([id, v, p, t, why, b], i) => `<div class="tr x"><span class="n">${i + 1}</span><span class="vl mono">${id} ${v}</span><span class="pj">${p}</span><span class="tt"><b>${t}</b><span>${why}</span></span>${b ? `<span class="btn ${b === "Mark done" ? "" : "pri"}">${b}</span>` : "<span></span>"}</div>`).join("")}</div>
            </div></div>
          </div>
          <div class="cmp"><span class="cin"><span class="chipm">@agent</span><span class="qt"></span></span><span class="send">${ic("paper-plane-right")}</span></div>
        </div>
      </div>

      <div class="wv" data-v="visit">
        <div class="vh"><div><b class="mono">308-0021</b><span>Month 3</span></div><p>Project B, Site 308, visit of Feb 24, 2031</p></div>
        <div class="steps">${["Receive", "Download", "Load", "Grade"].map((s, i) => `<div class="st${i ? "" : " f"}${i === 1 ? " nx" : ""}"><i class="s${s[0]}">${s[0]}</i>${s}</div>`).join("")}</div>
        <div class="srcs">${SRCS.map(([icn, n, val, det, k]) => `<div class="sr ${k}"><span class="si">${ic(icn)}</span><div><span class="sn">${n}</span><b>${val}</b><span class="sd">${det}</span></div><span class="ag"><span class="spin"></span><span class="agt">${{ ok: "Agrees", bad: "Disagrees", no: "Not yet" }[k]}</span></span></div>`).join("")}</div>
        <div class="flag">${ic("warning-circle")}<span><b>Major check failed.</b> The file share has 6 of the 8 images the portal lists.</span></div>
      </div>

      <div class="wv" data-v="letter">
        <div class="lt">
          <div class="lth"><span>To: Site 308 study coordinator</span><span>Re: Missing images, 308-0021 Month 3</span></div>
          <pre id="ltx"></pre>
          <div class="ltf"><span class="btn" id="bdraft">${ic("envelope-simple")}Draft site letter</span><span class="btn pri" id="bsend">${ic("paper-plane-tilt")}Mark letter sent</span><span class="hint">Nothing leaves until a person marks it sent.</span></div>
        </div>
        <div class="side">
          <div class="card ck x"><span class="cl">Pending site issue</span><b id="ckn">Not started</b><span class="hb"><i style="--w:4%"></i></span></div>
          <div class="card au"><span class="cl">Audit trail</span>
            <div class="arow new"><span class="mono">09:04</span><span>Letter sent, Site 308</span><span class="via">via @agent</span></div>
            <div class="arow"><span class="mono">08:40</span><span>214-0098 R to D</span><span></span></div>
            <div class="arow"><span class="mono">08:12</span><span>117-0042 received</span><span></span></div>
          </div>
          <div class="card cf x"><span class="av ag">${ic("sparkle")}</span><p>Letter sent to Site 308 for <span class="mono">308-0021</span>. The 5 working-day clock started.</p></div>
        </div>
      </div>

      <div class="wv" data-v="slip">
        <div class="pcs small">${PROJ.map(x => `<div class="pc ${x.st}" data-p="${x.p}"><div class="pt"><b>Project ${x.p}</b><span class="hs">${ST[x.st]}</span></div><span class="pw">${x.what}</span><span class="hb"><i style="--w:${x.hp}%"></i></span></div>`).join("")}</div>
        <div class="fix"><b class="mono">308-0021</b><span>Month 3</span><span class="pw2" id="fixp">${pills(1)}</span><span id="fixt">Waiting for the site</span></div>
        <div class="sum x"><div class="mh"><span class="av ag">${ic("sparkle")}</span><b>Weekly summary</b><span>Agent, Friday 17:00</span></div>
          ${[["A", "Graded 6. Two folders to make."], ["B", "Back on track. The re-upload closed the gap."], ["C", "Two site letters out, both inside 5 days."], ["D", "One escalation with the manager."]].map(([p, t]) => `<p class="x"><span class="pj">${p}</span>${t}</p>`).join("")}</div>
      </div>

      <div class="wv" data-v="back">
        <div class="map">
          <div class="col x"><h4>Sources</h4>${[["cloud-arrow-up", "Upload portal"], ["folder-simple", "File share, about 10 TB"], ["database", "Grading database"], ["list-checks", "Task log"]].map(([i, t]) => `<span class="nd">${ic(i)}${t}</span>`).join("")}</div>
          <span class="arw x">${ic("arrow-right")}</span>
          <div class="col x"><h4>Scheduler</h4><span class="nd big">${ic("clock-clockwise")}Every 5 to 10 min</span></div>
          <span class="arw x">${ic("arrow-right")}</span>
          <div class="col x"><h4>Agents</h4>${[["magnifying-glass", "Reader"], ["scales", "Checker"], ["pen-nib", "Writer"]].map(([i, t]) => `<span class="nd ag2">${ic(i)}${t}</span>`).join("")}</div>
          <span class="arw x">${ic("arrow-right")}</span>
          <div class="col x"><h4>Outputs</h4>${[["flag", "Flags"], ["envelope-simple", "Letters"], ["file-text", "Reports"], ["chats", "Threads"]].map(([i, t]) => `<span class="nd">${ic(i)}${t}</span>`).join("")}</div>
        </div>
        <div class="low">
          <div class="trace"><h4>Live trace</h4>${TRACE.map(([t, tool, arg, res, k]) => `<div class="tl2 ${k}"><span class="tm">${t}</span><b>${tool}</b><span class="ta">${arg}</span><span class="tres">${res}</span></div>`).join("")}</div>
          <div class="lanes"><h4>Threads in parallel</h4>${["A", "B", "C", "D"].map((p, i) => `<div class="lane"><span class="pj">${p}</span><span class="lt2"><i class="seg1" style="--d:${i * 6}%"></i><i class="seg2" style="--d:${30 + i * 4}%"></i><i class="seg3${p === "B" ? " bad" : ""}" style="--d:${56 + i * 3}%"></i></span></div>`).join("")}<div class="lgd"><span><i class="k1"></i>read</span><span><i class="k2"></i>check</span><span><i class="k3"></i>write</span></div></div>
        </div>
        <div class="guard x">${[["lock-simple", "Read-only database account"], ["hand", "A person approves before anything is sent"], ["clock-counter-clockwise", "Every step audit-logged"], ["cpu", "Local models only"]].map(([i, t]) => `<span>${ic(i)}${t}</span>`).join("")}</div>
      </div>

      <div class="wv" data-v="try"><iframe id="app" title="Study Hub, interactive" tabindex="-1"></iframe></div>
    </div>
  </section>
  <section id="end"><div class="inner">
    <h2 class="x">Problems caught before data reaches the sponsor.</h2>
    <div class="recap x"><div><b>4</b><span>sources checked per visit</span></div><div><b>5 to 10 min</b><span>to see a new upload</span></div><div><b>6</b><span>working-day limits</span></div><div><b>1 click</b><span>from flag to site letter</span></div></div>
    <div class="ebtns x"><button class="eb" id="replay2">Replay</button><button class="eb pri" id="try">Try it yourself</button><a class="eb ghost" href="../index.html">More projects</a></div>
  </div></section>
  <div class="cur" id="cur">${CURSOR("#18181B")}</div>`;
  $("#replay2").onclick = () => { setUser(false); play(0); };
  $("#try").onclick = tryIt;
  $("#wback").onclick = () => { stage.classList.remove("trying"); setUser(false); play(0); };
}

/* ---------- helpers ---------- */
const CAPS = [
  ["Four projects, one screen.", "Every visit, every site, one health bar per project."],
  ["Ask, don't dig.", "The agent reads all four projects and ranks today's work."],
  ["Four systems, checked against each other.", "Portal, file share, grading database and task log must agree."],
  ["One click from flag to letter.", "The draft is ready. A person sends it."],
  ["Nothing slips.", "The site re-uploads, the flag clears, the project goes green."],
  ["Behind the screen.", "A scheduler, three agents, and a trace of every step."],
];
async function setCap(i) {
  const h = $("#ch2"), p = $("#csub"), c = $(".cap");
  if (!C.ff) { on(c, "on", false); await sleep(260); }
  h.textContent = CAPS[i][0]; p.textContent = CAPS[i][1];
  on(c);
}
function view(v, crumb) {
  $$(".wv").forEach(x => on(x, "on", x.dataset.v === v));
  $("#crumb").textContent = crumb;
  on($("#win"));
}

/* ---------- chapters ---------- */
async function chDash() {
  await setCap(0);
  view("dash", "Dashboard");
  await sleep(300);
  const cards = $$('.wv[data-v="dash"] .pc');
  for (const c of cards) { on(c); $$("b[data-to]", c).forEach(b => count(b, +b.dataset.to, 700)); await sleep(140); }
  await sleep(500);
  on($('.wv[data-v="dash"] .pc[data-p="B"]'), "hl");
  await sleep(400);
  await reveal($$('.wv[data-v="dash"] .att .x'), 180);
  await sleep(2300);
}
async function chAsk() {
  await setCap(1);
  view("thread", "Threads");
  const w = $('.wv[data-v="thread"]'), qt = $(".qt", w);
  await sleep(400);
  on($(".cmp", w), "typing");
  await type(qt, "what should be done today?", 32, 2);
  await sleep(250);
  on($(".send", w), "down"); await sleep(140); on($(".send", w), "down", false);
  qt.textContent = ""; on($(".cmp", w), "typing", false);
  on($(".m.me", w)); on($(".ti.new", w));
  await sleep(450);
  on($(".m.ai", w));
  await reveal($$(".stp .x", w), 320);
  on($(".mm > p.x", w));
  await reveal($$(".todo .tr", w), 230);
  await sleep(1300);
}
async function chCheck() {
  await setCap(2);
  const link = $('.wv[data-v="thread"] .todo .tr .vl');
  if (!MOB) await clickEl(link, .3, .55, 700); else await sleep(400);
  on($("#cur"), "on", false);
  view("visit", "308-0021 Month 3");
  const w = $('.wv[data-v="visit"]');
  await sleep(500);
  $$(".sr", w).forEach(s => on(s, "run"));
  await sleep(500);
  for (const s of $$(".sr", w)) { on(s, "run", false); on(s, "done"); await sleep(380); }
  await sleep(250);
  on($(".flag", w));
  await sleep(1900);
}
async function chLetter() {
  await setCap(3);
  view("letter", "Site letter");
  const w = $('.wv[data-v="letter"]');
  await sleep(300);
  if (!MOB) await clickEl($("#bdraft"), .5, .5, 600);
  on($("#bdraft"), "pressed");
  await type($("#ltx"), LETTER, 8, 4);
  await sleep(300);
  if (!MOB) await clickEl($("#bsend"), .5, .5, 600);
  on($("#bsend"), "pressed"); $("#bsend").innerHTML = `${ic("check")}Sent`;
  on($("#cur"), "on", false);
  on($(".ck", w)); $("#ckn").textContent = "Day 0 of 5 working days";
  await sleep(350);
  on($(".arow.new", w));
  await sleep(450);
  on($(".cf", w));
  await sleep(1300);
}
async function chSlip() {
  await setCap(4);
  view("slip", "Dashboard");
  const w = $('.wv[data-v="slip"]'), b = $('.pc[data-p="B"]', w);
  on(b, "hl");
  await sleep(700);
  on($(".fix", w), "on");
  await sleep(500);
  $("#fixp").innerHTML = pills(2); $("#fixt").textContent = "Re-upload in. 8 of 8 images on the share.";
  on($(".fix", w), "good");
  await sleep(500);
  b.classList.remove("bad"); b.classList.add("ok"); $(".hs", b).textContent = ST.ok; $(".hb i", b).style.setProperty("--w", "100%");
  await sleep(700);
  on($(".sum", w));
  await reveal($$(".sum p.x", w), 260);
  await sleep(1400);
}
async function chBack() {
  await setCap(5);
  view("back", "Behind the screen");
  const w = $('.wv[data-v="back"]');
  await sleep(250);
  await reveal($$(".map .x", w), 150);
  on($(".low", w));
  for (const l of $$(".tl2", w)) { on(l); await sleep(330); }
  on($(".lanes", w), "run");
  await sleep(300);
  on($(".guard", w));
  await sleep(1500);
}
async function chEnd() {
  on($(".cap"), "on", false); on($("#win"), "out");
  await sleep(450);
  on($("#end"));
  await reveal($$("#end .x"), C.ff ? 0 : 280);
  await sleep(4200);
}
function tryIt() { // stop the film and open the interactive hub inside the window
  C.gen++; C.waiters = []; setUser(true);
  on($("#end"), "on", false); on($(".cap"), "on", false);
  stage.classList.add("trying");
  const f = $("#app");
  if (!f.src) f.src = "app.html#explore";
  view("try", "Try it yourself");
  on($("#win"), "out", false);
}

const CH = [
  { k: "Four projects", d: 5200, run: chDash },
  { k: "Ask, don't dig", d: 5400, run: chAsk },
  { k: "Four systems", d: 5000, run: chCheck },
  { k: "Flag to letter", d: 5400, run: chLetter },
  { k: "Nothing slips", d: 5000, run: chSlip },
  { k: "Behind the screen", d: 5000, run: chBack },
  { k: "End", d: 5600, run: chEnd },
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
  stage.classList.remove("trying");
  C.ff = true;
  build();
  for (let i = 0; i < (still ? from + 1 : from); i++) { setCh(i); await CH[i].run(); }
  if (still) { setCh(from); C.ff = false; return; }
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
addEventListener("resize", () => { if (layout() && C.gen && !stage.classList.contains("trying")) play(C.ch); });

function setUser(p) {
  C.user = p;
  chap.classList.toggle("is-paused", p);
  stage.classList.toggle("paused", p);
}
const jump = i => { setUser(false); play((i + CH.length) % CH.length); };
$(".segs").innerHTML = CH.map((c, i) => `<button class="seg" aria-label="Chapter ${i + 1}: ${c.k}"><span class="ln" data-i="${i}"><b></b></span><span class="lb"><span>${c.k}</span></span></button>`).join("");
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
  if (/try/.test(location.hash)) { play(CH.length - 1, true).then(tryIt); return; }
  const h = /chapter=(\d+)/.exec(location.hash);
  const n = h ? Math.min(CH.length, Math.max(1, +h[1])) - 1 : 0, still = /still/.test(location.hash);
  play(n, still);
  setUser(still);
};
addEventListener("hashchange", fromHash);
fromHash();
})();
