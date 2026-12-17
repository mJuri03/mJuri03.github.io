/* Retailer trend search film: the research run as it actually happened, in a Target-like store style.
   Left: the agent's run log (one session, no team). Right: each real file as it is written.
   One clock drives everything (see the market search film): sleep() runs on virtual time, jumps rebuild and fast-forward. */
(() => {
const T = window.TG;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = $("#stage"), chap = $(".chap"), html = document.documentElement;
// Home-page preview (iframe or ?preview): no chrome, no clicks.
if (/[?&]preview\b/.test(location.search) || window.self !== window.top) html.classList.add("pvw");
let MOB = false, W = 1280, H = 760, S = 1;
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const fig = ([f, c], cls) => `<figure class="${cls} x"><img src="img/${f}.webp" alt="${esc(c)}"><figcaption>${esc(c)}</figcaption></figure>`;
const gt = q => "https://trends.google.com/trends/explore?date=today%205-y&geo=US&q=" + encodeURIComponent(q).replace(/%2C/g, ",");
const pct = v => (v > 0 ? "+" : "−") + Math.abs(v) + "%";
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
const MAXA = Math.max(...T.trends.map(t => Math.abs(t[1] || 0)));
const MAXS = Math.max(...T.sales.map(s => Math.abs(s[1])));
const docs = {
  trends: `<div class="kick">Bash · data/trends.py</div><h2>Google Trends, US, 5 years</h2>
    <p class="sub">Each term on its own. YoY compares the last 13 weeks with the same 13 weeks of 2025. Interest, not sales.</p>
    <div class="bars">${T.trends.map(([t, v, r]) => `<div class="br x${v == null ? " err" : ""}"><span class="bt">${esc(t)}</span>
      <span class="bx">${v == null ? "" : `<i class="${v < 0 ? "neg" : "pos"}" style="--w:${Math.abs(v) / MAXA * 50}%"></i>`}</span>
      <b>${v == null ? "429" : pct(v)}</b><span class="br2">${v == null ? esc(r) : "yearly index " + esc(r)}</span></div>`).join("")}</div>`,
  research: `<div class="kick">3 agents, in parallel</div><h2>Three ways to read the market</h2>
    <p class="sub">Each agent used its own method and wrote its own file.</p>
    <div class="ags">${T.agents.map(a => `<div class="ag x"><div class="ah"><span class="spin"></span><i class="ph ph-check-circle ok"></i>${esc(a.name)}</div>
      <p class="mt">${esc(a.method)}</p><div class="sc"><b data-to="${a.src}">0</b><span>sources</span></div>
      <ul>${a.find.map(f => `<li class="x">${esc(f)}</li>`).join("")}</ul><div class="af">${esc(a.file)}</div></div>`).join("")}</div>`,
};
// The report, built once per language. Sections stack into one page the film scrolls through.
const SECS = [["summary", "Summary", "요약"], ["why", "Why it fell", "하락 이유"], ["buyer", "The buyer", "바이어"], ["pitch", "The pitch", "피치"], ["risks", "Risks", "리스크"]];
function report(ko) {
  const t = (en, kr) => esc(ko ? kr : en), K = T.ko;
  const sec = {
    summary: `<div class="kick">${t("Report · US and Korea", "리포트 · 미국과 한국")}</div><h2>${t("Boys' fashion, ages 6 to 16", "남아 패션, 6~16세")}</h2>
      <p class="sub">${t("Google Trends plus the three research agents, combined.", "구글 트렌드와 리서치 에이전트 3개의 결과를 종합.")}</p>
      <div class="sum">${(ko ? T.summaryKo : T.summary).map(([b, x]) => `<div class="x"><b>${esc(b)}</b> ${esc(x)}</div>`).join("")}</div>
      <div class="vt"><div class="vh"><span>${t("Trend", "트렌드")}</span><span>${t("Search signal", "검색 신호")}</span><span>${t("Source", "출처")}</span></div>${T.verdicts.map(([n, s, q, src, u], i) => {
        const [nk, sk] = T.verdictsKo[i];
        return `<div class="vr x"><span>${t(n, nk)}</span>${q ? `<a class="sg" href="${gt(q)}" target="_blank" rel="noopener">${t(s, sk)}<i class="ph ph-arrow-up-right"></i></a>` : `<span>${t(s, sk)}</span>`}${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(src)}<i class="ph ph-arrow-up-right"></i></a>` : `<span class="nos">${esc(src)}</span>`}</div>`;
      }).join("")}</div>`,
    why: `<div class="kick">${t("Why it fell", "하락 이유")}</div><h2>${t("Target is losing shoppers, and winning some back", "타깃은 고객을 잃고 있지만, 일부를 되찾고 있다")}</h2>
      <div class="wy"><div>
        <div class="big x"><b>−5%</b><span>${t("Target apparel in 2025, to $15.74B (Glossy)", "2025년 타깃 의류 매출, 157.4억 달러 (Glossy)")}</span></div>
        <div class="cap2">${t("Comparable sales, change on the year before", "동일 매장 매출, 전년 대비 변화")}</div>
        <div class="cols">${T.sales.map(([l, v], i) => `<div class="cl x"><div class="cb"><i class="${v < 0 ? "neg" : "pos"}" style="--h:${Math.abs(v) / MAXS * 46}%"></i></div><b>${pct(v)}</b><span>${t(l, K.sales[i])}</span></div>`).join("")}</div>
        ${fig(T.photos.why, "wph")}
      </div><div>
        <div class="tlx">${(ko ? K.timeline : T.timeline).map(([d, x]) => `<div class="ti x"><em>${esc(d)}</em><span>${esc(x)}</span></div>`).join("")}</div>
        <div class="cal x">${t("What it means for the pitch: sales are growing again, and men's and kids' clothing leads it. Target needs winners.", "피치에 주는 의미: 매출이 다시 늘고 있고, 남성복과 아동복이 성장을 이끈다. 타깃에는 히트 상품이 필요하다.")}</div>
      </div></div>`,
    buyer: `<div class="kick">${t("Know the buyer", "바이어 이해")}</div><h2>${t("What Target's boys' team wants", "타깃 남아 팀이 원하는 것")}</h2>
      <div class="wt"><div class="wh2"><span>${t("In Target's words or data", "타깃의 말 또는 데이터")}</span><span>${t("What to bring", "가져갈 것")}</span></div>${(ko ? K.wants : T.wants).map(([q, b]) => `<div class="wr x"><span>${esc(q)}</span><span>${esc(b)}</span></div>`).join("")}</div>
      <div class="bb"><div class="bph">${T.photos.buyer.map(p => fig(p, "bp")).join("")}</div><div><div class="cap2">${t("Who already fills the aisle", "이미 매대를 채운 브랜드")}</div>${T.rivals.map(([n, d], i) => `<div class="rvl x"><b>${esc(n)}</b><span>${t(d, K.rivals[i])}</span></div>`).join("")}</div>
        <div><div class="cap2">${t("Prices to beat", "이겨야 할 가격")}</div><div class="chips">${(ko ? K.prices : T.prices).map(([n, p]) => `<span class="chip x">${esc(n)} <b>${esc(p)}</b></span>`).join("")}</div>
        <p class="note x">${t("Apparel takes 27 weeks to reach stores. A new supplier should plan on 9 to 12 months.", "의류가 매장에 들어가기까지 27주. 신규 공급업체는 9~12개월을 잡아야 한다.")}</p></div></div>`,
    pitch: `<div class="kick">${t("The pitch", "피치")}</div><div class="bld x"><b>Big Like Dad</b><span>${t("Five boys' pieces for ages 3 to 8. Three also come in men's sizes.", "3~8세 남아 아이템 다섯 가지. 그중 세 가지는 남성 사이즈로도 나온다.")}</span></div>
      <div class="tiles">${T.pieces.map((p, i) => { const [nk, pk, wk] = K.pieces[i]; return `<div class="tile x"><div class="im"><img src="img/${p.img}.webp" alt="${esc(p.n)}. ${esc(p.cr)}">${p.dad ? `<span class="dad">${t("Also in men's", "남성 사이즈도")}</span>` : ""}</div><span class="crd">${esc(p.cr)}</span>
        <span class="pr">${t(p.p, pk)}</span><b>${t(p.n, nk)}</b><span class="wy2">${t(p.why, wk)}</span></div>`; }).join("")}</div>
      <p class="ql x">"${t(T.line, K.line)}"</p>
      <div class="pf">${(ko ? K.proof : T.proof).map(([a, b]) => `<span class="chip x"><b>${esc(a)}</b> ${esc(b)}</span>`).join("")}${(ko ? K.when : T.when).map(([a, b]) => `<span class="chip x when"><b>${esc(a)}</b> ${esc(b)}</span>`).join("")}</div>`,
    risks: `<div class="kick">${t("Before the meeting", "미팅 전에")}</div><h2>${t("Pitch risks", "피치 리스크")}</h2>
      <div class="cal x">${t("New insight: the biggest risk is price, not politics. Target already sells boys' tees for about $5.", "새로운 인사이트: 가장 큰 리스크는 정치가 아니라 가격이다. 타깃은 이미 남아 티셔츠를 약 5달러에 판다.")}</div>
      <div class="rks">${T.risks.map(([r, d, s], i) => { const k = ko ? K.risks[i] : [r, d, s]; return `<div class="rk x"><b>${esc(k[0])}</b><span>${esc(k[1])}</span><span class="pill s-${s.split(" ")[0].toLowerCase()}">${esc(k[2])}</span></div>`; }).join("")}</div>`,
  };
  return `<nav class="toc"><div class="toch">${t("Contents", "목차")}</div>${SECS.map(([k, en, kr], i) => `<span data-s="${k}"><b>${i + 1}</b>${t(en, kr)}</span>`).join("")}</nav>
    <div class="rw"><div class="sv">${SECS.map(([k]) => `<section class="ss" data-s="${k}">${sec[k]}</section>`).join("")}</div></div>`;
}
function build() {
  stage.innerHTML = `
  <header id="top"><span class="wm">Boys' pitch<em>research run</em></span>
    <div class="sbar"><span class="stx"><span class="phd">What can we help you find?</span></span><i class="ph ph-magnifying-glass"></i></div>
  </header>
  <section class="lay" id="hero"><div class="ban">
    <p class="kk x">Problem statement</p>
    <h1 class="x"><span class="hl e">Why is Target<br>losing shoppers?</span><span class="hl k">타깃은 왜<br>고객을 잃고 있을까?</span></h1>
    <p class="lede x"><span class="hl e">Its apparel sales fell 5% in 2025, to $15.74 billion.</span><span class="hl k">2025년 의류 매출이 5% 줄어 157.4억 달러가 됐다.</span></p>
    <div class="bq x"><span class="bqt"></span><span class="go"><i class="ph ph-magnifying-glass"></i></span></div>
    ${fig(T.photos.hero, "hph")}
  </div></section>
  <div class="lay" id="work">
    <div id="log"><div class="lh"><b>Agent run</b><span class="st"><span class="spin"></span><span class="stt">Working</span></span></div><div class="lb"></div></div>
    <div id="doc"><div class="dh"><i class="ph ph-file-text"></i><span class="fn"></span><span class="flex"></span><span class="lang"><b class="en on">EN</b><b class="ko">한국어</b></span></div>
      <div class="db">${["trends", "research"].map(k => `<div class="dv" data-d="${k}">${docs[k]}</div>`).join("")}
        <div class="dv rep" data-d="en">${report(false)}</div><div class="dv rep" data-d="ko">${report(true)}</div></div></div>
  </div>
  <section class="lay" id="end"><div class="ban">
    <h2 class="x">From a falling number<br>to a pitch.</h2>
    <div class="rc x"><div><b>${T.trends.length - 1}</b><span>US search terms</span></div><div><b>${T.agents.length}</b><span>research agents</span></div><div><b>74</b><span>sources cited</span></div><div><b>${T.files.length}</b><span>files written</span></div></div>
    <div class="ebtns x"><button class="eb" id="replay2">Replay</button><a class="eb ghost" href="../../index.html#work">More projects</a></div>
  </div></section>`;
  $("#replay2").onclick = () => { setUser(false); play(0); };
}

/* ---------- helpers ---------- */
function showDoc(k, file) {
  $$(".dv").forEach(d => on(d, "on", d.dataset.d === k));
  $(".fn").textContent = file;
  on($(".lang"), "on", k === "en" || k === "ko");
  $$(".lang b").forEach(b => on(b, "on", b.classList.contains(k)));
}
// Scroll one report to a section and light its entry in the contents panel.
function goSec(lang, k) {
  const dv = $(`.dv[data-d="${lang}"]`), sec = $(`.ss[data-s="${k}"]`, dv);
  $(".sv", dv).style.transform = `translateY(${-sec.offsetTop}px)`;
  $$(".toc span", dv).forEach(s => on(s, "on", s.dataset.s === k));
  return sec;
}
async function log(tool, text, keep = false, cls = "") {
  const el = document.createElement("div");
  el.className = "lg " + cls;
  el.innerHTML = `<span class="tb t-${tool.toLowerCase()}">${tool}</span><span class="lt"></span><span class="lk"><span class="spin"></span><i class="ph ph-check"></i></span>`;
  $(".lb").append(el);
  void el.offsetWidth; on(el);
  await type($(".lt", el), text, 10, 2);
  if (!keep) { await sleep(180); on(el, "done"); }
  return el;
}
function out(text) {
  const el = document.createElement("div");
  el.className = "lo"; el.textContent = text;
  $(".lb").append(el); void el.offsetWidth; on(el);
}
const reveal = async (els, ms) => { for (const e of els) { on(e); await sleep(ms); } };

/* ---------- chapters ---------- */
async function chProblem() {
  const hero = $("#hero"), [kk, h1, lede, bq, ph] = $$(".x", hero);
  on(hero);
  await sleep(300); on(kk);
  await sleep(300); on(h1);
  await sleep(500); on(ph);
  await sleep(500); on(lede);
  // the headline swaps between English and Korean every second while the hero is up
  // English only in the home preview: a 1 s language swap reads as flicker there
  if (!C.ff && window.self === window.top) (async g => { while (g === C.gen && !hero.classList.contains("out")) { await hold(1000); on(hero, "ko", !hero.classList.contains("ko")); } })(C.gen);
  await sleep(700); on(bq); on(bq, "focus");
  await sleep(400);
  const t = $(".bqt");
  t.classList.add("caret");
  if (C.ff) t.textContent = T.brief;
  else for (let i = 0; i < T.brief.length;) { i = Math.min(T.brief.length, i + (i < 6 ? 1 : 3)); t.textContent = T.brief.slice(0, i); await sleep(i < 6 ? 60 : 14); }
  t.classList.remove("caret"); on(bq, "focus", false);
  await sleep(350);
  const go = $(".go", bq); on(go, "down"); await sleep(160); on(go, "down", false);
  $(".stx").textContent = "Boys' clothes for Target: trends, why it is losing, what its buyer wants";
  await sleep(500);
}

async function chTrends() {
  on($("#hero"), "out"); on($("#work"));
  showDoc("trends", "data/trends.json");
  await sleep(500);
  const run = await log("Bash", "python data/trends.py --geo US --years 5", true);
  for (const r of $$('.dv[data-d="trends"] .br')) {
    on(r); await sleep(120);
    if (r.classList.contains("err")) out("boys cargo pants: Google returned 429, skipped");
  }
  out("15 of 16 US terms pulled, plus Korean terms");
  on(run, "done");
  await log("Write", "data/trends.json · 25 terms");
  await sleep(900);
}

async function chResearch() {
  showDoc("research", "3 research agents");
  await sleep(300);
  const cards = $$(".ag"), runs = [];
  for (let i = 0; i < T.agents.length; i++) { runs.push(await log("Agent", T.agents[i].name, true)); on(cards[i]); }
  await all(...cards.map((c, i) => async () => {
    await count($(".sc b", c), T.agents[i].src, 1400);
    await reveal($$("li", c), 260);
    on(c, "done"); on(runs[i], "done");
  }));
  await log("Write", "01, 02 and 03 · three .md files");
  await sleep(700);
}

// What the agent ran before writing each section (from the real run).
const RUNS = {
  summary: [["Read", "01 to 03 and data/trends.json"]],
  why: [["WebSearch", "Target comparable sales 2025 2026"], ["WebSearch", "Target boycott DEI rollback sales impact"]],
  buyer: [["WebFetch", "corporate.target.com · Cat & Jack at 10"], ["WebSearch", "Cat & Jack boys jeans price, Pacsun Kids"]],
  pitch: [["WebSearch", "Roller Rabbit Target family pajamas sold out"], ["WebSearch", "youth polo add-on order size"]],
  risks: [["WebSearch", "CPSC drawstrings children's upper outerwear"], ["Edit", "Fixed: hood drawstrings are banned in sizes 2T to 12, not 2T to 16", "fix"]],
};
async function chEng() {
  showDoc("en", "boys-fashion-report.html");
  for (const [k] of SECS) {
    const sec = goSec("en", k);
    for (const [tool, text, cls] of RUNS[k]) await log(tool, text, false, cls);
    await reveal($$(".x", sec), 90);
    await sleep(1100);
  }
  await log("Write", "boys-fashion-report.html · English");
  await sleep(500);
}

async function chKor() {
  showDoc("ko", "boys-fashion-report_ko.html");
  await log("Read", "boys-fashion-report.html");
  $$('.dv[data-d="ko"] .x').forEach(e => on(e)); // already translated: show it whole, just scroll
  for (const [k] of SECS) { goSec("ko", k); await sleep(1000); }
  await log("Write", "boys-fashion-report_ko.html · 한국어");
  on($(".st"), "done"); $(".stt").textContent = `Done · ${T.files.length} files`;
  await sleep(900);
}

async function chEnd() {
  on($("#work"), "out");
  await sleep(400);
  const end = $("#end");
  on(end);
  await reveal($$(".x", end), C.ff ? 0 : 320);
  await sleep(4200);
}

const CH = [
  { k: "Problem", d: 6200, run: chProblem },
  { k: "Trends", d: 5200, run: chTrends },
  { k: "Research", d: 5200, run: chResearch },
  { k: "Report · ENG", d: 22000, run: chEng },
  { k: "Report · KOR", d: 7600, run: chKor },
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
    // full-bleed: on screens wider than 1280:760 the stage widens to the screen's shape (capped) instead of leaving side bands
    W = Math.round(Math.min(1680, Math.max(1280, H * (v.width - 48) / (v.height - 8))));
    stage.style.width = W + "px";
    S = Math.min((v.width - 48) / W, (v.height - 8) / H);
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
