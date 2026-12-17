/* Project management autoplay film: one white app window on a graphite backdrop, a white headline per scene.
   Engine and player from the Client search film: sleep() runs on a virtual clock that only pause stops, a jump bumps the
   generation so old chapter chains never wake, and jumping to chapter N rebuilds the stage and runs the chapters before N
   instantly (.ff turns transitions off). Below 760px wide (or under 500px tall) the stage is 390x760 with its own layout (.mob).
   Trial facts (phase, sites, patients) are public registry data with sponsors hidden; everything operational is invented. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = $("#stage"), chap = $(".chap"), html = document.documentElement;
// Home-page preview (iframe or ?preview): no chrome, no clicks.
if (/[?&]preview\b/.test(location.search) || window.self !== window.top) html.classList.add("pv");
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

/* ---------- content: public trial facts (data.js) plus invented operations data ---------- */
const TR = window.TRIALS, FL = window.FLAGS;
const RED = 10, WATCH = [3, 8, 14, 21, 29, 33];
const health = n => n === RED ? ["bad", 61] : WATCH.includes(n) ? ["watch", 70 + n % 9] : ["ok", 86 + n * 7 % 14];
const RANK = { bad: 0, watch: 1, ok: 2 };
const ACTIVE = TR.map(t => [...t, ...health(t[0])]).sort((a, b) => RANK[a[7]] - RANK[b[7]] || a[0] - b[0]);
const fmt = n => n.toLocaleString("en-US");
const tno = n => "Trial " + String(n).padStart(2, "0");
const sum = (a, i) => a.reduce((s, t) => s + t[i], 0);
// Team threads in #QC: [initials, name, colour, time, flag index in FLAGS, message]
const TEAM = [
  ["MK", "Mina K.", "#8A8F99", "08:52", 1, "Downloading this one now."],
  ["DP", "Dev P.", "#6E737D", "08:57", 2, "EDC still shows it open. Pinging the site."],
  ["SL", "Sara L.", "#9EA3AC", "09:01", 0, "@agent how do we resolve this?"],
];
const STEPS = [
  ["Ask the CGM vendor to resend days 9 and 10", "Draft letter"],
  ["Hold the Load step until 8 of 8 arrive", ""],
];
const LETTER = "Hello,\n\nFor Trial 10, subject 308-0021, Week 12, the upload portal lists 8 CGM files from the device sync, but only 6 reached us. The files for days 9 and 10 are missing.\n\nPlease resend them through the upload portal within 5 working days.\n\nR. Okafor, data coordinator";
const SYS = [["clipboard-text", "EDC"], ["flask", "Lab portal"], ["device-mobile", "ePRO app"], ["cloud-arrow-up", "CGM uploads"],
  ["image", "Imaging upload"], ["list-checks", "Task log"], ["shuffle", "IWRS"], ["first-aid", "Safety database"],
  ["archive", "eTMF"], ["kanban", "CTMS"], ["envelope-simple", "Email inbox"], ["globe", "Site portals"],
  ["lock-key", "Sponsor SFTP"], ["plugs", "Vendor APIs"], ["package", "Lab kit tracking"], ["truck", "Courier tracking"],
  ["tag", "Medical coding"], ["question", "Query tracker"], ["calendar-blank", "Visit calendar"], ["folder-simple", "File share"]];
const TRACE = [
  ["09:00:01", "change.detect", "20 systems", "3 changed", ""],
  ["09:00:02", "sql.query", "EDC, read-only", "12 rows", ""],
  ["09:00:03", "portal.fetch", "CGM upload, Trial 10", "6 files", ""],
  ["09:00:04", "check.compare", "portal 8 vs received 6", "FAIL, flag", "bad"],
  ["09:00:05", "thread.post", "#QC, Trial 10", "posted", ""],
  ["09:00:06", "write.letter", "CGM vendor", "waits for a human", "wait"],
];

/* ---------- build ---------- */
const track = a => `<span class="trk">${["R", "D", "L", "G"].map((l, i) => `<i class="${["", "f", "p"][a[i]]}">${l}</i>`).join("")}</span>`;
const av = (ini, col) => `<span class="av" style="background:${col}">${ini}</span>`;
const rx = e => `<span class="rx">${e}</span>`;
const BYS = {}; ACTIVE.forEach(t => (BYS[t[1]] = BYS[t[1]] || []).push(t));
const flagsOf = ts => FL.filter(f => ts.some(t => t[0] === f[0])).length;
function card(ts, label, mark, extra = "") { // one client card: trials, a mini health bar per trial, flags
  const k = { bad: 0, watch: 0, ok: 0 }; ts.forEach(t => k[t[7]]++);
  const nf = flagsOf(ts);
  return `<div class="cc${extra}"><div class="cch"><span class="mk">${mark}</span><div><b>${label}</b><span>${ts.length} trial${ts.length > 1 ? "s" : ""}</span></div><span class="fbg${extra === " s2" ? " r" : ""}">${ic("flag")}${nf}</span></div>
    <div class="bars">${ts.map((t, i) => `<i class="${t[7]}" style="--h:${Math.round(Math.max(30, (t[8] - 50) * 2))}%;--i:${i}"></i>`).join("")}</div>
    <div class="cst"><span><b>${fmt(sum(ts, 4))}</b>sites</span><span><b>${fmt(sum(ts, 5))}</b>patients</span></div>
    <p class="cln">${[k.bad ? `<em>${k.bad} blocked</em>` : "", k.watch ? `${k.watch} at risk` : "", `${k.ok} on track`].filter(Boolean).join(" · ")}</p></div>`;
}
const NS = Object.keys(BYS).length, REST = Object.keys(BYS).filter(n => n > 7).flatMap(n => BYS[n]);
const CARDS = [1, 2, 3, 4, 5, 6, 7].map(n => card(BYS[n], `Sponsor ${n}`, `S${n}`, n === 2 ? " s2" : "")).join("") + card(REST, `${NS - 7} more clients`, `+${NS - 7}`, " more");
const mini = f => `<div class="mf${f[0] === RED && f[1] === "308-0021" ? " red" : ""}"><div><b>${tno(f[0])}</b><span class="mono">${f[1]} · ${f[2]}</span></div>${track(f[5])}<span class="pb">${f[6]}</span></div>`;
function build() {
  stage.innerHTML = `
  <div class="cap"><h2 id="ch2"></h2><p id="csub"></p></div>
  <section class="win" id="win">
    <div class="wbar"><span class="wlogo">${ic("binoculars")}</span><b>Project management</b><span class="wcrumb" id="crumb"></span><span class="flex"></span><span class="wtag">Public trial facts, sponsors hidden. Visits and flags are sample data.</span></div>
    <div class="wbody">

      <div class="wv" data-v="hub">
        <div class="hubl">
          <div class="dh"><b class="dt">40 trials</b><span class="tg"><span class="sg on">Active <b class="mono">40</b></span><span class="sg">Inactive <b class="mono">8</b></span></span><span class="flex"></span>
            <span class="kp"><b data-to="${sum(ACTIVE, 4)}">${fmt(sum(ACTIVE, 4))}</b>sites</span><span class="kp"><b data-to="${sum(ACTIVE, 5)}">${fmt(sum(ACTIVE, 5))}</b>patients</span><span class="kp r"><b data-to="${FL.length}">${FL.length}</b>open flags</span></div>
          <div class="cards">${CARDS}</div>
        </div>
        <aside class="tp">
          <div class="tps">${ic("magnifying-glass")}<span>Search threads</span></div>
          <div class="tch"><span class="on">#QC</span><span>#Sites</span><span>#Data</span><span class="flex"></span><span class="pres">${TEAM.map(([i, , c]) => av(i, c)).join("")}<em>3 people here</em></span></div>
          <div class="tpb"><div class="thd">
            ${TEAM.slice(0, 2).map(([ini, nm, col, t, fi, msg], k) => `<div class="tc sm">${av(ini, col)}<div><div class="mh"><b>${nm}</b><span>${t}</span><span class="qc"><b>${tno(FL[fi][0])}</b>${FL[fi][6]}</span></div><div class="ml"><p>${msg}</p><div class="rxs">${[["👀", "✅"], ["✅"]][k].map(rx).join("")}</div></div></div></div>`).join("")}
            <div class="tc fls"><div class="mh"><b>Flags from Sponsor 2</b><span>3 open</span></div>${[0, 9, 4].map(i => mini(FL[i])).join("")}</div>
            <div class="tc sm act">${av("SL", TEAM[2][2])}<div><div class="mh"><b>Sara L.</b><span>${TEAM[2][3]}</span><span class="qc"><b>${tno(FL[0][0])}</b>${FL[0][1]} · ${FL[0][6]}</span></div><p><span class="mc">@agent</span> how do we resolve this?</p>
              <div class="m ai"><span class="av ag">${ic("sparkle")}</span><div class="mm"><div class="mh"><b>Agent</b><span>09:01</span><span>checked 4 systems, ranked by risk</span></div><ol class="todo">${STEPS.map(([st, bt], j) => `<li class="tr"><span class="n">${j + 1}</span><b>${st}</b>${bt ? `<span class="btn pri">${bt}</span>` : "<span></span>"}</li>`).join("")}</ol></div></div>
              <div class="rxs">${["🙌", "👀", "✅"].map(rx).join("")}</div></div></div>
          </div></div>
          <div class="tcm"><div class="tci"><span class="tph">Reply in #QC</span><span class="flex"></span><span class="typ"><span class="dots"><i></i><i></i><i></i></span>Mina K. is typing</span></div><div class="tct">${ic("text-aa")}${ic("smiley")}${ic("paperclip")}<span class="flex"></span><span class="post">Post</span></div></div>
        </aside>
      </div>

      <div class="wv" data-v="letter">
        <div class="lt">
          <div class="lth"><span>To: CGM device vendor, support</span><span>Re: Missing CGM files, Trial 10, 308-0021 Week 12</span></div>
          <pre id="ltx"></pre>
          <div class="ltf"><span class="btn" id="bdraft">${ic("envelope-simple")}Draft vendor letter</span><span class="btn pri" id="bsend">${ic("paper-plane-tilt")}Mark letter sent</span><span class="hint">Nothing leaves until a person marks it sent.</span></div>
          <span class="stamp">${ic("check-circle")}Filed</span>
        </div>
        <div class="rec"><h4>Records · Trial 10</h4>
          ${[["Correspondence", 4, " tgt"], ["Site letters", 2, ""], ["Data transfers", 7, ""], ["Deviations", 1, ""]].map(([n, c, k]) => `<div class="fo${k}">${ic("folder-simple")}<span>${n}</span><b class="mono">${c}</b></div>`).join("")}
          <div class="toast">${ic("check-circle")}<span>Filed to the system · Trial 10 · 09:06</span></div>
        </div>
        <div class="fly">${ic("file-text")}Vendor letter</div>
      </div>

      <div class="wv" data-v="back">
        <div class="net">
          <div class="sys"><h4>20 connected systems</h4><div class="sg4">${SYS.map(([i, t]) => `<span class="nd">${ic(i)}${t}</span>`).join("")}</div></div>
          <span class="arw">${ic("arrow-right")}</span>
          <div class="cn"><h4>Connector layer</h4><span class="nd big">${ic("clock-clockwise")}One scheduler, every 5 to 10 min</span><span class="nd big">${ic("git-diff")}Reads only what changed</span><span class="nd big">${ic("stack")}Cached and batched</span></div>
          <span class="arw">${ic("arrow-right")}</span>
          <div class="ag1"><h4>One agent</h4><span class="nd ag2 big">${ic("sparkle")}Agent</span><span class="p60"><b>60%+</b>less manual workflow</span><span class="outs">${ic("flag")}Flags ${ic("chats")}Threads ${ic("envelope-simple")}Letters</span></div>
        </div>
        <div class="low">
          <div class="eff"><h4>Calls a day <span>sample numbers</span></h4>
            <div class="bar"><span>Each person polls every system</span><i class="b1"></i><b class="mono">57,600</b><em>10 people x 20 systems x every 5 min</em></div>
            <div class="bar"><span>One scheduler for everyone</span><i class="b2"></i><b class="mono">2,880</b><em>20 systems x every 10 min, reads only changes</em></div>
          </div>
          <div class="trace"><h4>Live trace</h4>${TRACE.map(([t, tool, arg, res, k]) => `<div class="tl2 ${k}"><span class="tm">${t}</span><b>${tool}</b><span class="ta">${arg}</span><span class="tres">${res}</span></div>`).join("")}</div>
        </div>
        <div class="guard">${[["lock-simple", "Read-only accounts"], ["hand", "A person approves anything sent"], ["clock-counter-clockwise", "Every step audit-logged"], ["cpu", "Local models only"]].map(([i, t]) => `<span>${ic(i)}${t}</span>`).join("")}</div>
      </div>
    </div>
  </section>
  <section id="end"><div class="inner">
    <h2 class="h3l"><span class="x">All in one.</span><span class="x">Reduce workflow.</span><span class="x">Provide the same quality.</span></h2>
    <div class="recap x"><div><b>40+</b><span>projects on one screen</span></div><div><b>20</b><span>systems connected</span></div><div><b>60%+</b><span>less workflow</span></div><div><b>1 click</b><span>from flag to vendor letter</span></div></div>
    <div class="ebtns x"><button class="eb pri" id="replay2">Replay</button><a class="eb ghost" href="../../index.html#work">More projects</a></div>
    <p class="note x">Public trial facts, sponsors hidden. Visits, flags and people are sample data.</p>
  </div></section>
  <div class="cur" id="cur">${CURSOR("#18181B")}</div>`;
  $("#replay2").onclick = () => { setUser(false); play(0); };
}

/* ---------- helpers ---------- */
const CAPS = [
  ["How do we organize 40+ projects?", "One screen. Every visit, every site, one health bar per trial."],
  ["Work it out together.", "Flags become threads. The team and the agent resolve them in one place."],
  ["One click from flag to vendor letter.", "The agent drafts it. A person sends it."],
  ["All in one system.", "20 separate systems, one agent. Workflow cut by 60%+."],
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
  view("hub", "Portfolio");
  const w = $('.wv[data-v="hub"]');
  $$(".kp b", w).forEach(b => count(b, +b.dataset.to, 900).then(() => b.textContent = fmt(+b.dataset.to)));
  await sleep(150);
  await reveal($$(".cc", w), 70);
  await sleep(700);
  const s2 = $(".cc.s2", w);
  on(s2, "hl");
  if (!MOB) await clickEl(s2, .5, .45, 800); else await sleep(500);
  await sleep(2400);
}
function follow(w, el) { // scroll the thread panel so el sits at the bottom
  const box = $(".tpb", w), thd = $(".thd", w);
  const off = el.offsetTop + el.offsetHeight - box.clientHeight + 12;
  thd.style.transform = `translateY(${-Math.max(0, off)}px)`;
}
async function chThreads() {
  await setCap(1);
  view("hub", "Portfolio and threads");
  const w = $('.wv[data-v="hub"]');
  on($("#cur"), "on", false);
  on(w, "split");
  await sleep(500);
  const [t1, t2, fls, t3] = $$(".tc", w);
  on(t1); await sleep(300); on($(".rx", t1)); await sleep(250);
  on(t2); await sleep(300); on($(".rx", t2)); on($$(".rx", t1)[1]); await sleep(300);
  on(fls); follow(w, fls);
  await reveal($$(".mf", fls), 160);
  await sleep(250);
  on(t3); follow(w, t3); on($(".typ", w));
  await sleep(450);
  on($(".m.ai", t3)); follow(w, t3);
  for (const li of $$(".tr", t3)) { on(li); await sleep(220); }
  await reveal($$(".rx", t3), 220);
  await sleep(1300);
}
async function chLetter() {
  await setCap(2);
  view("letter", "Vendor letter");
  const w = $('.wv[data-v="letter"]');
  await sleep(300);
  if (!MOB) await clickEl($("#bdraft"), .5, .5, 600);
  on($("#bdraft"), "pressed");
  await type($("#ltx"), LETTER, 8, 6);
  await sleep(200);
  if (!MOB) await clickEl($("#bsend"), .5, .5, 500);
  on($("#bsend"), "pressed"); $("#bsend").innerHTML = `${ic("check")}Sent`;
  on($("#cur"), "on", false);
  await sleep(250);
  // the sent letter folds into a document chip and flies into the Correspondence folder
  const fly = $(".fly", w), lt = pos($(".lt", w)), tg = pos($(".fo.tgt", w)), wp = pos(w);
  fly.style.transform = `translate(${lt.x - wp.x + lt.w / 2 - 70}px,${lt.y - wp.y + lt.h / 2 - 18}px)`;
  on(fly); on($(".lt", w), "fold");
  await sleep(450);
  fly.style.transform = `translate(${tg.x - wp.x + tg.w / 2 - 70}px,${tg.y - wp.y + tg.h / 2 - 18}px) scale(.6)`;
  await sleep(750);
  on(fly, "gone"); on($(".fo.tgt", w), "bump"); $(".fo.tgt b", w).textContent = 5;
  on($(".lt", w), "fold", false); on($(".lt", w), "filed");
  await sleep(200);
  on($(".toast", w));
  await sleep(1500);
}
async function chBack() {
  await setCap(3);
  view("back", "Behind the screen");
  const w = $('.wv[data-v="back"]');
  await sleep(200);
  const nds = $$(".sg4 .nd", w);
  for (let i = 0; i < nds.length; i += 4) { nds.slice(i, i + 4).forEach(n => on(n)); await sleep(90); }
  on($(".net", w), "run");
  await sleep(500);
  on($(".eff", w));
  for (const l of $$(".tl2", w)) { on(l); await sleep(260); }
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

const CH = [
  { k: "40+ projects", d: 5200, run: chDash },
  { k: "Threads", d: 6600, run: chThreads },
  { k: "Flag to letter", d: 5600, run: chLetter },
  { k: "All in one system", d: 5400, run: chBack },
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
addEventListener("resize", () => { if (layout() && C.gen) play(C.ch); });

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
  const h = /chapter=(\d+)/.exec(location.hash);
  const n = h ? Math.min(CH.length, Math.max(1, +h[1])) - 1 : 0, still = /still/.test(location.hash);
  play(n, still);
  setUser(still);
};
addEventListener("hashchange", fromHash);
fromHash();
})();
