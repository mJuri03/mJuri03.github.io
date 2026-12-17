/* Collagen to Korean beauty market film: the regulatory strategy for a fish-collagen skin claim in Korea.
   Left: the dated project log. Right: each piece of the strategy as it was built.
   One clock drives everything (same player as the other strategy films): sleep() runs on virtual time, jumps rebuild and fast-forward. */
(() => {
const T = window.CG;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const stage = $("#stage"), chap = $(".chap"), html = document.documentElement;
// Home-page preview (iframe or ?preview): no chrome, no clicks.
if (/[?&]preview\b/.test(location.search) || window.self !== window.top) html.classList.add("pvw");
let MOB = false, W = 1280, H = 760, S = 1;
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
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
const MAXV = Math.max(...T.sales.map(s => s[1]));
const bar = ([l, a, n], cls) => `<div class="gr x"><span>${esc(l)}</span><div class="gt"><i class="${cls}" style="--a:${a / 30 * 100}%;--n:${n / 30 * 100}%"></i></div></div>`;
const docs = {
  market: `<div class="kick">Market search</div><h2>13 collagens already hold a skin claim in Korea</h2>
    <p class="sub">Each one was approved by MFDS for hydration and UV protection after a 12-week human trial. Doses run from 1 to 3.27 g a day.</p>
    <div class="vt"><div class="vh"><span>Company</span><span>Year</span><span>Dose a day</span><span>Subjects</span><span>Claim</span></div>${T.rivals.map(([c, y, d, n, cl]) => `<div class="vr x"><span>${esc(c)}</span><span>${y}</span><span>${esc(d)}</span><span>${esc(n || "n/a")}</span><span>${esc(cl)}</span></div>`).join("")}</div>
    <div class="mk"><div><div class="cap2">2022 production value</div>${T.sales.map(([c, v]) => `<div class="pv x"><span>${esc(c)}</span><i style="--w:${v / MAXV * 100}%"></i><b>$${(v / 12.92).toFixed(1)}M</b></div>`).join("")}<div class="cal x">The opening: 2.5 g of fish-skin collagen sits right among the leaders. The closest rival uses the same fish.</div></div>
    <div class="msz"><div class="x"><b>$88M</b><span>Korea collagen food market, 2022.</span><div class="gw" role="img" aria-label="Korea collagen food market: 2016 $17M, 2022 $88M"><div class="g2"><em>2016</em><i style="--w:19.5%"></i><u>$17M</u></div><div class="g2"><em>2022</em><i style="--w:100%"></i><u>$88M</u></div></div></div><div class="x"><b>$915M</b><span>Korea inner beauty market, 2023. ₩2 trillion expected by 2025.</span></div><small class="x">Sources: MFDS production data (KISTI, 2024); Shinhan Investment research (2024). ₩1,292 to $1.</small></div></div>`,
  shelf: `<div class="kick">Market search</div><h2>What sells on Korea's biggest online shelf</h2>
    <p class="sub">I wrote a Python scraper for Coupang's collagen search: 33 products, with price, rating and number of ratings.</p>
    <div class="vt"><div class="vh"><span>Product</span><span>Format</span><span>Price</span><span>Rating</span><span>Ratings</span></div>${T.shelf.map(([n, f, p, r, c]) => `<div class="vr x"><span>${esc(n)}</span><span>${esc(f)}</span><span>₩${p.toLocaleString()}</span><span>★ ${r.toFixed(1)}</span><span>${c.toLocaleString()}</span></div>`).join("")}</div>
    <div class="rc2"><div class="x"><b>33</b><span>products scraped</span></div><div class="x"><b>₩7,900 to ₩132,000</b><span>price range</span></div><div class="x"><b>₩29,900</b><span>middle price</span></div></div>`,
  path: `<div class="kick">Regulatory search</div><h2>A marketing test, or a registered claim?</h2>
    <div class="rts">${T.routes.map(r => `<div class="rt x${r.pick ? " pick" : ""}">${r.pick ? `<span class="pill p-adopt">Chosen</span>` : ""}<b>${esc(r.t)}</b><p>${esc(r.d)}</p><ul>${r.pts.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</div>
    <div class="cal x">The blocker: only a Korean manufacturer or importer can file, and the recognition belongs to them.</div>
    <div class="who">${T.who.map(([t, d, rec]) => `<div class="wo x${rec ? " pick" : ""}"><b>${esc(t)}</b><span>${esc(d)}</span></div>`).join("")}</div>`,
  trial: `<div class="kick">Protocol search</div><h2>12 weeks, 2.5 g a day, 100 women</h2>
    <p class="sub">I wrote the protocol in English and Korean, then grew it to what MFDS asks for.</p>
    <div class="tg"><div class="spec">${T.trial.map(([k, v, ic]) => `<div class="sp x"><span><i class="ph ph-${ic}"></i>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}</div>
    <div><div class="cap2">What gets measured</div><div class="eps">${T.endpoints.map(([e, i, ic]) => `<div class="ep x"><i class="ph ph-${ic}"></i><b>${esc(e)}</b><span>${esc(i)}</span></div>`).join("")}</div>
    <div class="cap2">Cell and animal markers</div><div class="chips">${T.markers.map(m => `<span class="chip x"><i class="ph ph-dna"></i>${esc(m)}</span>`).join("")}</div></div></div>`,
  road: `<div class="kick">Roadmap design</div><h2>From 2.5 years down to 9 to 12 months</h2>
    <p class="sub">Run the trial and the cell and animal work at the same time instead of one after another. MFDS review takes 120 days either way.</p>
    <div class="gant"><div class="gh"><b>Standard</b><span>About 2.5 years, in sequence</span></div>${T.standard.map(r => bar(r, "s")).join("")}
    <div class="gh"><b>Expedited</b><span>9 to 12 months, in parallel</span></div>${T.fast.map(r => bar(r, "f")).join("")}
    <div class="gax">${[0, 6, 12, 18, 24, 30].map(m => `<span style="--a:${m / 30 * 100}%">${m} mo</span>`).join("")}</div></div>`,
  docs: `<div class="kick">Regulatory search</div><h2>80+ documents, ${T.docs.length} sections</h2>
    <p class="sub">My bilingual MFDS submission list, so the factory and the CRO worked from one list.</p>
    <div class="dk"><div class="dl">${T.docs.map(([, t, it], si) => it.map((x, ii) => `<div class="li"><em>${si + 1}.${ii + 1}</em>${esc(x)}</div>`).join("")).join("")}</div>
    <div class="dc">${T.docs.map(([ic, t, it]) => `<div class="dcard"><i class="ph ph-${ic}"></i><b>${esc(t)}</b><span>${it.length} document${it.length > 1 ? "s" : ""}</span></div>`).join("")}</div></div>`,
};
// The real work, one photo set per screen: [file, caption]. Deck pages have client names, prices and partners blanked out.
const PH = {
  market: [[["prod-image1", "prod-image2", "prod-image6", "prod-image7"], "Products I benchmarked"]],
  shelf: [["scraper", "My Coupang scraper, Python"]],
  path: [["mfds-process", "My MFDS process slide, Jun 2024"]],
  docs: [["doc-list", "My submission document list"]],
  trial: [["protocol", "My protocol synopsis, Feb 2024"], ["study-design", "Study design for MFDS, Apr 2024"]],
  road: [["agenda-expedited", "Expedited agenda slide"], ["agenda-standard", "Standard agenda slide"]],
};
const fig = ([f, c]) => `<figure class="pf x">${Array.isArray(f) ? `<div class="pg">${f.map(x => `<img src="img/${x}.webp" alt="">`).join("")}</div>` : `<img src="img/${f}.webp" alt="">`}<figcaption>${esc(c)}</figcaption></figure>`;
const FILES = { shelf: "coupang_collagen_data.csv", market: "competitors.xlsx", path: "pathway-memo.docx", trial: "protocol_EN_KR.docx", road: "roadmap.pptx", docs: "document-checklist.docx" };
function build() {
  stage.innerHTML = `
  <header id="top"><span class="wm"><span class="fm"><i class="ph ph-fish"></i></span>Collagen strategy<em>Korea, 2024</em></span></header>
  <section class="lay" id="hero"><div class="ban">
    <p class="kk x">Problem statement</p>
    <div class="morph x"><i class="ph ph-fish mf"></i><i class="ph ph-arrow-right ma"></i><i class="ph ph-jar-label mj"></i></div>
    <h1 class="x">Fish collagen to beauty product.</h1>
    <p class="q x">What is the path?</p>
    <div class="pth">${[["factory", "Factory", "Fish skin, Vietnam"], ["drop", "Collagen peptide", "Hydrolyzed powder"], ["flask", "Proof", "Lab and human data"], ["seal-check", "MFDS claim", "Skin health"], ["shopping-bag", "Beauty shelf", "Korea"]].map(([i, t, d], n) => `${n ? `<i class="ph ph-arrow-right pa x"></i>` : ""}<div class="ps x${n > 1 ? " q2" : ""}"><i class="ph ph-${i}"></i><b>${t}</b><span>${d}</span></div>`).join("")}</div>
    <div class="yrs"><div class="yr x"><b>4 years</b><span>Standard path, one step after another</span></div><div class="yr hi x"><b>2 years</b><span>Expedited plan, steps in parallel</span></div></div>
  </div></section>
  <div class="lay" id="work">
    <div id="doc"><div class="dh"><i class="ph ph-file-text"></i><span class="fn"></span></div>
      <div class="db">${Object.entries(docs).map(([k, h]) => `<div class="dv" data-d="${k}"><div class="dg"><div class="dm">${h}</div><aside class="pfs">${PH[k].map(fig).join("")}</aside></div></div>`).join("")}</div></div>
  </div>
  <section class="lay" id="end"><div class="ban"><i class="ph ph-fish bigfish"></i>
    <h2 class="x">End-to-end consulting.</h2><p class="lede x">Market search, regulatory search, protocol and roadmap, from a fish collagen factory to Korea's beauty shelf.</p>
    <div class="rc x"><div><b>13</b><span>registered rivals mapped</span></div><div><b>33</b><span>Coupang products scraped</span></div><div><b>2</b><span>protocol languages</span></div><div><b>8</b><span>dossier parts</span></div></div>
    <div class="ebtns x"><button class="eb" id="replay2">Replay</button><a class="eb ghost" href="../../index.html#work">More projects</a></div>
  </div></section>`;
  $("#replay2").onclick = () => { setUser(false); play(0); };
}

/* ---------- helpers ---------- */
function showDoc(k) {
  $$(".dv").forEach(d => on(d, "on", d.dataset.d === k));
  $(".fn").textContent = FILES[k];
}
const reveal = async (els, ms) => { for (const e of els) { on(e); await sleep(ms); } };
async function step(k, c, ms) {
  showDoc(k);
  await sleep(400);
  await reveal($$(".x", $(`.dv[data-d="${k}"]`)), ms);
  await sleep(1600);
}

/* ---------- chapters ---------- */
async function chProblem() {
  const hero = $("#hero"), m = $(".morph", hero);
  on(hero);
  await sleep(300); on($(".kk", hero));
  await sleep(300); on(m);
  await sleep(600); on(m, "go"); // fish becomes a beauty product
  await sleep(1000); on($("h1", hero));
  await sleep(800); on($(".q", hero));
  await sleep(600); await reveal($$(".pth .x", hero), 220);
  await sleep(500); await reveal($$(".yr", hero), 600);
  await sleep(2000);
}
async function chMarket() { on($("#hero"), "out"); on($("#work")); await step("market", 1, 140); await step("shelf", 2, 200); }
async function chDocs() { // the full list first, then it folds into section cards
  showDoc("docs");
  const dv = $('.dv[data-d="docs"]');
  await sleep(300);
  await reveal($$(".kick, h2, .sub", dv).filter(e => e.classList.contains("x")), 0);
  await reveal($$(".li", dv), 45);
  await sleep(1200);
  on(dv, "cards");
  await sleep(400);
  await reveal($$(".dcard", dv), 120);
  await reveal($$(".pf", dv), 0);
  await sleep(1800);
}
const chReg = async () => { await step("path", 3, 240); await chDocs(); };
const chTrial = () => step("trial", 5, 150);
const chRoad = () => step("road", 6, 180);
async function chEnd() {
  on($("#work"), "out");
  await sleep(400);
  const end = $("#end");
  on(end);
  await reveal($$(".x", end), C.ff ? 0 : 320);
  await sleep(4200);
}

const CH = [
  { k: "Problem", d: 9400, run: chProblem },
  { k: "Market search", d: 10400, run: chMarket },
  { k: "Regulatory search", d: 12600, run: chReg },
  { k: "Protocol search", d: 5000, run: chTrial },
  { k: "Roadmap design", d: 5000, run: chRoad },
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
