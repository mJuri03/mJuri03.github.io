/* Planner x Agent film: six short scenes over an HTML replica of the planner.
   Same engine as the client search film: one clock drives everything; sleep() resolves against virtual time that only the
   pause button stops, a jump bumps the generation and rebuilds the stage, and #chapter=N&still fast-forwards to the end of
   scene N. Below 760px wide (or under 500px tall) the stage is 390x760 with its own layout (.mob): the app's panels stack
   and the camera only pans down. Every entry, note and number in the planner is made up for the demo. */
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
const on = (el, cls = "on", v = true) => el && el.classList.toggle(cls, v);
async function type(el, text, ms = 22, chunk = 1) {
  if (C.ff) { el.textContent = text; return; }
  el.classList.add("caret");
  for (let i = 0; i <= text.length; i += chunk) { el.textContent = text.slice(0, i); await sleep(ms); }
  el.textContent = text;
  el.classList.remove("caret");
}
async function count(el, to, ms, fmt = String) {
  if (C.ff) { el.textContent = fmt(to); return; }
  const n = Math.max(1, Math.round(ms / 40));
  for (let i = 1; i <= n; i++) { el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - i / n, 3)))); await sleep(40); }
}
function pos(el) { // stage-local box
  const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  return { x: (r.left - s.left) / S, y: (r.top - s.top) / S, w: r.width / S, h: r.height / S };
}
const CURSOR = c => `<svg viewBox="0 0 22 22" aria-hidden="true"><path d="M4 3l13 7.2-5.6 1.3-2.6 5.3z" fill="${c}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
async function moveCur(cur, x, y, ms = 900) {
  cur.style.transitionDuration = ms + "ms, 400ms";
  cur.style.transform = `translate(${x}px,${y}px)`;
  await sleep(ms);
}
function placeCur(cur, x, y) { cur.style.transitionDuration = "0ms"; cur.style.transform = `translate(${x}px,${y}px)`; void cur.offsetWidth; }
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
async function clickEl(el, ms = 800) {
  const cur = $("#cur"), p = pos(el);
  on(cur);
  await moveCur(cur, p.x + p.w * .45, p.y + p.h * .5 - 3, ms);
  await click(cur);
}
async function press(btn) { on(btn, "down"); await sleep(140); on(btn, "down", false); }

/* ---------- data (all invented) ---------- */
const CAT = { // key: [full name, short tag, colour var]
  spr: ["Spiritual", "SPR"], int: ["Intellectual", "INT"], phy: ["Physical", "PHY"], rel: ["Relational", "REL"],
  slp: ["Sleep", "SLP"], ext: ["External: work and errands", "EXT"], wst: ["Wasted", "WST"],
};
const ORDER = ["spr", "int", "phy", "rel", "slp", "ext", "wst"];
const WEEK = { spr: [8, 7], int: [11, 14], phy: [9, 10], rel: [28, 28], slp: [49, 56], ext: [56, 50], wst: [7, 3] }; // last week, logged vs planned: both add up to 168h
const BIG = ["slp", "ext", "wst"]; // the three biggest gaps
const sqc = k => `<i class="sqc" style="--c:var(--${k})"></i>`;
const name = k => CAT[k][0];
// hour: [plan cat, plan, logged cat, logged]; 22 and 23 are still ahead at 9 PM
const DAY = [];
for (let h = 0; h <= 6; h++) DAY.push(["slp", "Sleep", "slp", "Sleep"]);
DAY.push(["phy", "Gym", "phy", "Gym"], ["ext", "Commute", "ext", "Commute"],
  ["ext", "Audit prep", "ext", "Search fix"], ["ext", "Audit prep", "ext", "Audit list"], ["int", "Stats course", "int", "Class notes"],
  ["rel", "Team lunch", "rel", "Team lunch"], ["ext", "SOP review", "ext", "Flag review"], ["int", "Reading", "int", "Trial paper"],
  ["ext", "Email", "ext", "Prep review"], ["ext", "Errands", "ext", "Vendor email"],
  ["int", "Write notes", "wst", "Scrolling"], ["int", "Course video", "wst", "Videos"],
  ["rel", "Family dinner", "rel", "Family dinner"], ["rel", "Call a friend", "rel", "Trip plan"], ["int", "Reading", "int", "Reading"],
  ["spr", "Journal", null, ""], ["slp", "Sleep", null, ""]);
const DIFF = [17, 18];
const FILL = DAY.map((d, h) => d[2] ? h : -1).filter(h => h >= 0);
const ROUT = [["Morning walk", 16], ["Read 20 pages", 12], ["No phone after 10 PM", 6]]; // name, days ticked so far
const GRID = [["MON", 14, [["phy", "Gym"], ["ext", "Audit prep"]]], ["TUE", 15, [["ext", "SOP review"], ["ext", "Call 10:00"]]],
  ["WED", 16, [["int", "Stats course"], ["rel", "Family dinner"]]], ["THU", 17, [["ext", "Errands"]]],
  ["FRI", 18, [["ext", "Send agenda"]]], ["SAT", 19, [["phy", "Hike"], ["rel", "Brunch"]]], ["SUN", 20, [["spr", "Quiet time"], ["rel", "Call home"]]]];
const Q0 = "@miri plan my week like last week";
const Q1 = "@miri log my day from my Claude chats";
const Q2 = "@miri run make a checklist for next week's vendor audit";
const mention = t => esc(t).replace(/@miri( run)?/g, m => `<span class="mn">${m}</span>`);
const CAPS = [
  ["Claude plans my week.", "@miri plan my week like last week. Every hour gets one of seven categories."],
  ["Claude logs what I did.", "Miri reads my Claude chats and fills each hour, next to the plan."],
  ["Then it reports where my time went.", "Last week, planned vs logged per category, and what to change."],
  ["It asks before it acts.", "@miri run shows the plan first. Nothing runs on the Mac until I tap Run."],
];

/* ---------- build ---------- */
function build() {
  const hh = h => String(h).padStart(2, "0");
  const row = h => { const [pc, pt, ac, at] = DAY[h]; return `<div class="tr${DIFF.includes(h) ? " df" : ""}" data-h="${h}"><span class="hh">${hh(h)}</span>
    <span class="cc p" style="--c:var(--${pc})"><i></i><span>${name(pc)}</span></span><span class="tx p">${pt}</span>
    ${ac ? `<span class="cc a" style="--c:var(--${ac})"><i></i><span>${name(ac)}</span></span><span class="tx a">${at}</span>` : "<span></span><span></span>"}
    ${ac ? '<i class="ph ph-bird src a" title="Logged from Claude chats"></i>' : "<span></span>"}</div>`; };
  const cal = [];
  for (const d of ["M", "T", "W", "T", "F", "S", "S"]) cal.push(`<b>${d}</b>`);
  cal.push('<span class="o">30</span>');
  for (let d = 1; d <= 31; d++) cal.push(`<span class="${d === 16 ? "td" : d >= 14 && d <= 19 ? "wk" : ""}">${d}</span>`);
  for (let d = 1; d <= 3; d++) cal.push(`<span class="o">${d}</span>`);
  stage.innerHTML = `
  ${CAPS.map(([h, p], i) => `<div class="capt${i ? "" : " on"}" data-c="${i}"><h1>${mention(h)}</h1><p>${mention(p)}</p></div>`).join("")}
  <div class="win" id="win">
    <div class="cv" id="cv">
      <nav class="rail"><b><i class="ph ph-sun"></i></b><b>N</b><b>M</b><b>W</b><b class="on">W|D</b><b>D</b></nav>
      <div class="mh fz"><div class="t"><h2>December</h2><i class="ph ph-caret-left ar"></i><i class="ph ph-caret-right ar"></i></div><p>Wednesday 16 · 15 days left</p></div>
      <div class="tb fz" id="tb"><span class="clk"><i class="ph ph-caret-left"></i>9 PM<i class="ph ph-caret-right"></i></span>
        <div class="nowin" id="nowin"><span class="nowt"></span><span class="ph-t">What are you doing now?</span></div></div>
      <aside class="lc">
        <div class="pn fz"><div class="cal">${cal.join("")}</div></div>
        <div class="pn fz" id="rts"><div class="pnh"><span class="lbl">Routines</span></div>
          ${ROUT.map(([n, a]) => `<div class="rt"><div class="rn"><span>${n}</span><em>${a}/31</em></div><div class="bx">${Array.from({ length: 31 }, (_, d) => `<i class="${d < a ? "on" : ""}${d === 15 ? " tdb" : ""}"></i>`).join("")}</div></div>`).join("")}
          <div class="addr">+ Add routine</div></div>
      </aside>
      <section class="mc">
        <div class="pn ws fz" id="ws"><div class="pnh"><span class="lbl">Last week</span><span class="rng">12-06 → 12-12</span><span class="sp"></span></div>
          <div class="wr wh"><span></span><span>Category</span><span>Logged vs plan</span><span class="hr">Hours</span><span class="gap">Gap</span></div>
          ${ORDER.map(k => { const [a, p] = WEEK[k], m = Math.max(a, p); return `<div class="wr${BIG.includes(k) ? " big" : ""}" data-k="${k}">${sqc(k)}<span class="wn">${name(k)}</span>
            <span class="br" style="--c:var(--${k});--a:${a / m * 100}%;--p:${p / m * 100}%"><i class="ac"></i><i class="tk"></i></span>
            <span class="hr" data-a="${a}" data-p="${p}">0/${p}h</span><span class="gap" data-g="${a - p}">0h</span></div>`; }).join("")}
          <div class="ins">Hours logged / planned. Gap = logged minus planned.</div></div>
        <div class="pn wg fz" id="wg"><div class="vt"><span>THOUGHTS THIS WEEK</span></div><div class="wgd">
          ${GRID.map(([d, n, evs]) => `<div class="${n === 16 ? "td" : ""}"><h5>${d}<b>${n}</b></h5>${evs.map(([k, t]) => `<span class="ev gv" style="--c:var(--${k})">${t}</span>`).join("")}${n === 18 ? `<span class="ev nw" id="newev" style="--c:var(--ext)">Audit checklist</span>` : ""}</div>`).join("")}
        </div></div>
      </section>
      <section class="dp"><div class="pn fz" id="dp">
        <div class="dph"><h3>December 16</h3><span class="dw">WEDNESDAY</span><span class="tdp">Today</span></div>
        <div class="sec"><div class="lbl">Events</div><div class="it"><span class="tm">10:00</span><span>Team call</span></div><div class="in">Add event... (e.g. Dentist 4pm)</div></div>
        <div class="sec"><div class="lbl">To-do</div><div class="it dn"><span class="ck on"><i class="ph ph-check"></i></span><span>Print audit binder</span></div>
          <div class="it"><span class="ck"></span><span>Reply to the vendor</span></div><div class="in">Add to-do...</div></div>
        <div class="sec" id="tp"><div class="tph"><span class="lbl">Time + Plan</span><span class="sp"></span><span class="nt" id="nt"><i class="ph ph-warning-circle"></i>2 hours not as planned</span><span class="nt cl" id="ntc"><i class="ph ph-bird"></i><span><b>0</b>h from Claude chats</span></span></div>
          <div class="lgd">${ORDER.map(k => `<span>${sqc(k)}${name(k)}</span>`).join("")}</div>
          <div class="tbl"><div class="tr thd"><span></span><span class="cc">CAT</span><span>PLAN</span><span class="cc">CAT</span><span>ACHIEVED</span><span></span></div>
            <div class="gp"><span class="gl">NIGHT</span><div>${[0, 1, 2, 3, 4, 5, 6].map(row).join("")}</div></div>
            <div class="gp"><span class="gl">DAY</span><div>${DAY.slice(7).map((_, i) => row(i + 7)).join("")}</div></div></div></div>
      </div></section>
    </div>
    <div class="qtab"><span>QUICK NOTES</span></div>
    <div class="notes" id="notes">
      <div class="nh"><b>Quick notes</b><span class="ch">#general</span><span class="sp"></span><i class="ph ph-x"></i></div>
      <div class="thr">
        <div class="nm on"><div class="who"><span class="av">J</span>Me<time>8:40 PM</time></div><div class="bd">Pick up dry cleaning tomorrow #errands</div></div>
        <div class="nm" id="n0"><div class="who"><span class="av">J</span>Me<time>Sun 8:12 PM</time></div><div class="bd">${mention(Q0)}</div></div>
        <div class="nm mi" id="n0r"><div class="who"><span class="av"><i class="ph ph-bird"></i></span>Miri<span class="via">Claude on my Mac</span></div>
          <div class="bd">Copied last week's pattern. 7 categories, 168 hours planned.
            <div class="meta"><i class="ph ph-info"></i>Change any hour; nothing else moves.</div></div></div>
        <div class="nm" id="n1"><div class="who"><span class="av">J</span>Me<time>Wed 9:02 PM</time></div><div class="bd">${mention(Q1)}</div></div>
        <div class="nm mi" id="n2"><div class="who"><span class="av"><i class="ph ph-bird"></i></span>Miri<span class="via">Claude on my Mac</span></div>
          <div class="bd">Read today's 9 chats. Logged 22 hours, 00 to 21.
            <div class="meta"><i class="ph ph-info"></i>2 hours differ from the plan: 5 PM and 6 PM.</div></div></div>
        <div class="nm mi" id="nfb"><div class="who"><span class="av"><i class="ph ph-bird"></i></span>Miri<span class="via">Claude on my Mac</span></div>
          <div class="bd"><b>Weekly feedback, 12-06 → 12-12</b><ul class="fb">
            <li data-t="Sleep is 7h short; 3 nights ended after 1 AM."></li>
            <li data-t="Work ran over by 6h, mostly Tue and Thu evenings."></li>
            <li data-t="Wasted time clusters after 10 PM; Read 20 pages slipped on those nights."></li></ul>
            <div class="nx"><b>Next week:</b> <span data-t="Move the stats course to 7 AM; it never slips in the morning."></span></div></div></div>
        <div class="nm" id="n3"><div class="who"><span class="av">J</span>Me<time>9:04 PM</time></div><div class="bd">${mention(Q2)}</div></div>
        <div class="nm mi" id="n4"><div class="who"><span class="av"><i class="ph ph-bird"></i></span>Miri<span class="via">Claude on my Mac</span></div>
          <div class="bd"><span class="plab" id="plab"><i class="ph ph-hand-palm"></i>Plan, nothing run yet</span>
            <div>I'll do this on your Mac:</div>
            <ol class="stp"><li><span class="n"><em>1</em><i class="ph ph-check"></i></span>Read last month's audit notes.</li>
              <li><span class="n"><em>2</em><i class="ph ph-check"></i></span>Create <code>audit-checklist.md</code> with 12 items.</li>
              <li><span class="n"><em>3</em><i class="ph ph-check"></i></span>Add a to-do for Friday 18.</li></ol>
            <div class="acts" id="acts"><button class="btn pri" id="run" tabindex="-1"><i class="ph ph-play"></i>Run on Mac</button><button class="btn" tabindex="-1">Cancel</button></div>
            <div class="done-l" id="donel">Done. <code>audit-checklist.md</code> is in Projects, and Friday has the to-do.</div></div></div>
        <div class="typ" id="typ"><span class="av" style="background:var(--acc)"><i class="ph ph-bird"></i></span><span class="tw">Miri is reading today's Claude sessions</span><span class="dots"><i></i><i></i><i></i></span></div>
      </div>
      <div class="nf"><span class="lv"></span>Main Mac online. Backup Mac answers if the main one is down.</div>
    </div>
    <div class="qbar" id="qbar"><div class="qtx" id="qtx"><span class="ph-t">Quick note... Enter to post · /commands · #channel · @miri</span></div>
      <i class="ph ph-image ic"></i><i class="ph ph-pencil-simple ic"></i><button class="post" id="post" tabindex="-1">Post</button></div>
    <div class="bird" id="bird" aria-hidden="true"><i class="ph ph-bird"></i></div>
    <div class="toast" id="toast"><i class="ph ph-check-circle"></i>To-do added for Friday 18</div>
  </div>
  <section id="end">
    <div class="mk rv"><i class="ph ph-bird"></i></div>
    <h2 class="rv">Plan by category. Check it honestly.</h2>
    <div class="stats rv"><div><b>7</b><span>categories tracked</span></div><div><b>1 tap</b><span>to approve a run</span></div>
      <div><b>2</b><span>Macs, main and backup</span></div><div><b>0</b><span>pushes or deletes allowed</span></div></div>
    <div class="ebtns rv"><button class="ebtn pri" id="replay2"><i class="ph ph-arrow-counter-clockwise"></i>Replay</button><a class="ebtn gh" href="../../index.html#work">More projects<i class="ph ph-arrow-right"></i></a></div>
  </section>
  <div class="cur" id="cur">${CURSOR("#2A2722")}</div>`;
  $("#replay2").onclick = () => { setUser(false); play(0); };
  camScene(0); // a stable first frame: the camera already sits where scene 1 looks
}

/* ---------- camera ---------- */
function off(el) { // canvas-local top-left of an element
  const r = el.getBoundingClientRect(), c = $("#cv").getBoundingClientRect();
  return { x: (r.left - c.left) / S, y: (r.top - c.top) / S };
}
function cam(x, y) {
  const cv = $("#cv"), win = $("#win");
  const mx = Math.max(0, cv.offsetWidth - win.clientWidth), my = Math.max(0, cv.offsetHeight - win.clientHeight);
  x = MOB ? 0 : Math.min(mx, Math.max(0, x)); y = Math.min(my, Math.max(0, y));
  cv.style.transform = `translate(${-x}px,${-y}px)`;
}
function camScene(i) {
  const tp = off($("#tp")).y;
  if (i === 0) cam(466, tp - 6);                                   // the day's TIME + PLAN
  if (i === 3) cam(300, MOB ? off($("#ws")).y - 10 : 0);            // the week strip, left of the notes panel
  if (i === 4) cam(0, off($("#wg")).y - (MOB ? 10 : 200));         // the week grid with Friday
}
const camTable = (dy = 0) => cam(466, off($("#tp")).y - 6 + dy);
function focus(...els) {
  const cv = $("#cv");
  on(cv, "dim", els.length > 0);
  $$(".fz", cv).forEach(e => on(e, "focus", els.includes(e)));
}
const cap = i => $$(".capt").forEach(c => on(c, "on", +c.dataset.c === i));
const rows = () => $$(".tbl .tr[data-h]");
const rowH = h => $(`.tr[data-h="${h}"]`);

/* ---------- chapters ---------- */
async function postNote(text) {
  const q = $("#qtx");
  on($("#qbar"));
  q.innerHTML = '<span class="t"></span>';
  await type($(".t", q), text, 22, 3);
  q.innerHTML = mention(text);
  await sleep(150);
  await press($("#post"));
  q.innerHTML = '<span class="ph-t">Quick note... Enter to post · /commands · #channel · @miri</span>';
  on($("#qbar"), "on", false);
}
async function thinking(text, ms) {
  $("#typ .tw").textContent = text;
  on($("#bird")); on($("#typ"));
  await sleep(ms);
  on($("#typ"), "on", false); on($("#bird"), "on", false);
}

async function chPlan() {
  cap(0); camScene(0); focus($("#dp"), $("#wg"));
  await sleep(300);
  await postNote(Q0);
  on($("#notes"));
  await sleep(300);
  on($("#n0"));
  await sleep(200);
  await thinking("Miri is copying last week's pattern", 700);
  on($("#n0r"));
  await sleep(1000);
  on($("#notes"), "on", false);
  await sleep(350);
  const evs = $$(".ev.gv");
  const grid = async () => { for (const e of evs) { on(e); await sleep(140); } };
  const plan = async () => { for (const r of rows()) { on(r, "pl"); await sleep(95); } };
  await Promise.all([grid(), plan()]);
  await sleep(1100);
}

async function chLog() {
  cap(1); camTable(); focus($("#dp"));
  await sleep(300);
  await postNote(Q1);
  on($("#notes"));
  await sleep(300);
  on($("#n1"));
  await sleep(200);
  await thinking("Miri is reading today's Claude chats", 700);
  on($("#n2"));
  await sleep(1000);
  on($("#notes"), "on", false);
  await sleep(350);
  on($("#ntc"));
  const n = $("#ntc b");
  for (const [i, h] of FILL.entries()) { const r = rowH(h); on(r, "ac"); if (DIFF.includes(h)) on(r, "flash"); n.textContent = i + 1; await sleep(85); }
  await sleep(200);
  DIFF.forEach(h => on(rowH(h), "mk"));
  on($("#nt"));
  await sleep(1400);
}

async function chFeedback() {
  cap(2); camScene(3); focus($("#ws"));
  await sleep(600);
  const bars = async () => { for (const b of $$(".wr:not(.wh) .br")) { on(b); await sleep(80); } };
  const hrs = $$(".wr:not(.wh) .hr"), gaps = $$(".wr:not(.wh) .gap");
  const sg = v => v > 0 ? `+${v}h` : v < 0 ? `-${-v}h` : "0h"; // ASCII minus on purpose: no dashes on the page
  await Promise.all([bars(), ...hrs.map(h => count(h, +h.dataset.a, 900, v => `${v}/${h.dataset.p}h`))]);
  await Promise.all(gaps.map(g => count(g, +g.dataset.g, 500, sg)));
  $$(".wr.big").forEach(w => on(w, "hl"));
  await sleep(300);
  on($("#notes"));
  await sleep(300);
  await thinking("Miri is writing your weekly feedback", 500);
  on($("#nfb"));
  for (const el of $$("#nfb [data-t]")) await type(el, el.dataset.t, 14, 3);
  await sleep(1300);
}

async function chRun() {
  cap(3); focus();
  await sleep(300);
  await postNote(Q2);
  on($("#notes"));
  on($("#n3"));
  await sleep(250);
  await thinking("Miri is asking Claude on the Mac", 700);
  on($("#n4"));
  await sleep(1300);
  if (!C.ff) { const p = pos($("#win")); placeCur($("#cur"), p.x + p.w * .55, p.y + p.h * .8); }
  await clickEl($("#run"), 700);
  await press($("#run"));
  on($("#cur"), "on", false);
  on($("#acts"), "gone");
  $("#plab").innerHTML = '<i class="ph ph-desktop"></i>Running on main Mac';
  for (const li of $$("#n4 .stp li")) { await sleep(260); on(li, "ok"); }
  await sleep(200);
  $("#plab").innerHTML = '<i class="ph ph-check"></i>Ran on main Mac';
  on($("#donel"));
  await sleep(1100);
  on($("#notes"), "on", false);
  camScene(4); focus($("#wg"));
  await sleep(700);
  on($("#newev")); on($("#toast"));
  await sleep(1300);
}

async function chEnd() {
  on($("#toast"), "on", false); on($("#cur"), "on", false);
  cap(-1);
  on($("#win"), "hide"); on($("#end")); // the end card rises while the app fades: no empty frame between them
  for (const el of $$("#end .rv")) { on(el, "shw"); await sleep(150); }
  await sleep(4000);
}

const CH = [
  { k: "Plan", d: 6800, run: chPlan },
  { k: "Log", d: 6600, run: chLog },
  { k: "Report", d: 6600, run: chFeedback },
  { k: "Run", d: 7000, run: chRun },
  { k: "End", d: 5300, run: chEnd },
];

/* ---------- player ---------- */
function setCh(i) {
  C.ch = i; C.chT = C.now; C.sp = CH[i].sp || 1;
  $$(".seg").forEach((s, j) => { s.classList.toggle("is-cur", j === i); s.classList.toggle("done", j < i); });
  $$(".ln").forEach(l => { const j = +l.dataset.i; on(l, "done", j < i); if (j !== i) l.querySelector("b").style.transform = ""; });
  $(".mlab span").textContent = `${String(i + 1).padStart(2, "0")} / ${CH.length}  ${CH[i].k}`;
}
async function play(from, still = false, loop = false) {
  const g = ++C.gen;
  C.waiters = [];
  stage.classList.add("ff");
  C.ff = true;
  build();
  if (loop) { on($("#end")); $$("#end .rv").forEach(e => on(e, "shw")); on($("#win"), "hide"); cap(-1); }
  for (let i = 0; i < (still ? from + 1 : from); i++) { setCh(i); await CH[i].run(); }
  if (still) { setCh(from); return; }
  C.ff = false;
  void stage.offsetWidth;
  stage.classList.remove("ff");
  if (loop) { // the end card leaves first, then scene 1 fades in over it: never an empty frame, never two layers of text at full strength
    const w = $("#win"), c0 = $(".capt");
    w.style.transitionDelay = c0.style.transitionDelay = ".15s";
    on($("#end"), "on", false); on(w, "hide", false); cap(0);
    setTimeout(() => { w.style.transitionDelay = c0.style.transitionDelay = ""; }, 1200);
  } // the end card crossfades into scene 1, never an empty frame
  for (let i = from; i < CH.length; i++) {
    if (g !== C.gen) return;
    setCh(i);
    await CH[i].run();
  }
  if (g === C.gen) play(0, false, true);
}

function layout() {
  const mob = innerWidth < 760 || innerHeight < 500 || (innerWidth < 1000 && innerHeight > innerWidth * 1.15); // portrait tablets get the phone layout: the desktop stage would shrink text to ~8px
  const changed = mob !== MOB;
  MOB = mob; W = MOB ? 390 : 1280; H = 760;
  html.classList.toggle("mob", MOB); document.body.classList.toggle("mob", MOB);
  stage.style.width = W + "px"; stage.style.height = H + "px";
  if (MOB) {
    S = Math.min(innerWidth / W, 1.3, Math.max((innerHeight - 108) / H, .92)); // fit the phone height, but never shrink text below ~92%
    if (html.classList.contains("pv")) S = Math.min(innerWidth / W, innerHeight / H);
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
