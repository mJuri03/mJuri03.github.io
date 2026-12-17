/* Cell anomalies autoplay film. Same engine and player as the Client search film (market-search/scene.js).
   One clock drives everything: sleep() resolves against virtual time that only the pause button stops, and a jump bumps
   the generation so any old chapter chain never wakes up again. Jumping to chapter N rebuilds the stage and runs the
   chapters before N instantly (sleeps resolve at once, CSS transitions off via .ff), so every state comes from one code path.
   Below 760px wide (or under 500px tall) the stage is 390x760 with its own layout (.mob) instead of a shrunken desktop.
   The cell image is a seeded jittered Voronoi mosaic drawn on canvas; all numbers are the demo case's sample data. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PV = document.documentElement.classList.contains("pv");
const stage = $("#stage"), chap = $(".chap"), html = document.documentElement;
let MOB = false, W = 1280, H = 760, S = 1;

/* ---------- clock ---------- */
const C = { now: 0, last: performance.now(), user: false, gen: 0, waiters: [], ff: false, ch: 0, chT: 0 };
async function tick() {
  const t = performance.now(), dt = Math.min(t - C.last, 1500);
  C.last = t;
  if (!C.user) {
    const target = C.now + dt;
    for (let guard = 0; guard < 500; guard++) {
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
const fmt = n => n.toLocaleString("en-US");
async function count(el, to, ms) {
  if (C.ff) { el.textContent = fmt(to); return; }
  const n = Math.max(1, Math.round(ms / 40));
  for (let i = 1; i <= n; i++) { el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - i / n, 3)))); await sleep(40); }
}

/* ---------- the demo case (from the original Cell anomalies page) ---------- */
const CASE = { cells: 252, frame: "400 x 300 µm", meanArea: 426, density: 2368 };
// the 7 flags, in the model's confidence order; t: big = enlarged cell, odd = irregular shape
const FLAGS = [
  { t: "big", a: 1345, r: 3.16, s: 5, d: "acc" },
  { t: "big", a: 1218, r: 2.86, s: 8, d: "acc" },
  { t: "big", a: 1201, r: 2.82, s: 6, d: "acc" },
  { t: "odd", a: 208, r: .49, s: 4, d: "acc" },
  { t: "big", a: 924, r: 2.17, s: 7, d: "acc" },
  { t: "odd", a: 363, r: .85, s: 7, d: "rej", why: "Border artifact" },
  { t: "odd", a: 296, r: .70, s: 5, d: "acc" },
];

/* ---------- procedural specular image: jittered Voronoi ---------- */
const FW = 640, FH = 480, R = 2, PXU = 1.6; // display px, raster scale, display px per µm (640 px = 400 µm)
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mosaic() {
  const r = rng(11), d = Math.sqrt(CASE.meanArea / .866) * PXU, h = d * .866;
  let S = [];
  for (let y = -50, row = 0; y < FH + 50; y += h, row++)
    for (let x = -50 + (row % 2) * d / 2; x < FW + 50; x += d) S.push([x + (r() - .5) * d * .5, y + (r() - .5) * d * .5]);
  let k = 0; // an enlarged-cell cluster: drop two of every three seeds near it
  S = S.filter(([x, y]) => Math.hypot(x - 194, y - 282) > 80 || k++ % 3 === 0);
  const odd = [];
  for (const [ox, oy] of [[484, 57], [530, 212], [526, 125]]) { // split a cell into two odd ones
    let n = S[0]; for (const s of S) if (Math.hypot(s[0] - ox, s[1] - oy) < Math.hypot(n[0] - ox, n[1] - oy)) n = s;
    odd.push(S.length); S.push([n[0] + d * .4, n[1] + d * .12]);
  }
  const N = S.length, w = FW * R, hh = FH * R, G = d * R, gw = Math.ceil(w / G) + 1, gh = Math.ceil(hh / G) + 1;
  const B = Array.from({ length: gw * gh }, () => []);
  S.forEach(([x, y], i) => { const bx = Math.floor(x * R / G), by = Math.floor(y * R / G); if (bx >= 0 && by >= 0 && bx < gw && by < gh) B[by * gw + bx].push(i); else { B[Math.min(gh - 1, Math.max(0, by)) * gw + Math.min(gw - 1, Math.max(0, bx))].push(i); } });
  const L = new Int32Array(w * hh), E = new Float32Array(w * hh);
  const cnt = new Float64Array(N), sx = new Float64Array(N), sy = new Float64Array(N), edge = new Uint8Array(N), adj = Array.from({ length: N }, () => new Set());
  const SX = S.map(s => s[0] * R), SY = S.map(s => s[1] * R);
  for (let y = 0; y < hh; y++) {
    const by = Math.floor(y / G);
    for (let x = 0; x < w; x++) {
      const bx = Math.floor(x / G);
      let d1 = 1e12, d2 = 1e12, l1 = 0, l2 = 0;
      for (let j = by - 2; j <= by + 2; j++) { if (j < 0 || j >= gh) continue;
        for (let i = bx - 2; i <= bx + 2; i++) { if (i < 0 || i >= gw) continue;
          for (const s of B[j * gw + i]) { const dx = SX[s] - x, dy = SY[s] - y, q = dx * dx + dy * dy;
            if (q < d1) { d2 = d1; l2 = l1; d1 = q; l1 = s; } else if (q < d2) { d2 = q; l2 = s; } } } }
      const p = y * w + x, e = Math.sqrt(d2) - Math.sqrt(d1);
      L[p] = l1; E[p] = e; cnt[l1]++; sx[l1] += x; sy[l1] += y;
      if (x === 0 || y === 0 || x === w - 1 || y === hh - 1) edge[l1] = 1;
      if (e < 1.5) { adj[l1].add(l2); adj[l2].add(l1); }
    }
  }
  const cells = [];
  for (let i = 0; i < N; i++) if (cnt[i] && !edge[i]) cells.push({ i, x: sx[i] / cnt[i] / R, y: sy[i] / cnt[i] / R, a: cnt[i] / (R * R * PXU * PXU), s: adj[i].size });
  const mean = cells.reduce((m, c) => m + c.a, 0) / cells.length;
  // base image: grey cells, dark borders, uneven light, grain
  const base = document.createElement("canvas"); base.width = w; base.height = hh;
  const trace = document.createElement("canvas"); trace.width = w; trace.height = hh;
  const tint = document.createElement("canvas"); tint.width = w; tint.height = hh;
  const bi = base.getContext("2d").createImageData(w, hh), ti = trace.getContext("2d").createImageData(w, hh), ni = tint.getContext("2d").createImageData(w, hh);
  const tone = Array.from({ length: N }, () => 158 + r() * 34), A = new Float32Array(N).fill(1); // edge cells read as average
  cells.forEach(c => A[c.i] = c.a / mean);
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x, l = L[p], e = E[p], u = x / w, v = y / hh;
    const t = Math.min(1, Math.max(0, (e - 1) / 7)), sm = t * t * (3 - 2 * t);
    const ill = 1.05 - .55 * ((u - .42) ** 2 * 1.6 + (v - .5) ** 2) - .12 * Math.max(0, u + v * .4 - 1.05);
    const body = tone[l] * (.9 + .1 * Math.min(1, e / 34));
    let g = (46 * (1 - sm) + body * sm) * ill + (r() - .5) * 26;
    g = Math.max(10, Math.min(235, g));
    bi.data[p * 4] = g; bi.data[p * 4 + 1] = g; bi.data[p * 4 + 2] = g * .985; bi.data[p * 4 + 3] = 255;
    if (e < 4.6) { ti.data[p * 4] = 92; ti.data[p * 4 + 1] = 196; ti.data[p * 4 + 2] = 182; ti.data[p * 4 + 3] = 255 * Math.min(1, (4.6 - e) / 1.8); }
    if (A[l] && e > 2.2) { const k2 = Math.min(1, Math.max(0, (A[l] - .55) / 2)); ni.data[p * 4] = 40 + 20 * (1 - k2); ni.data[p * 4 + 1] = 170 - 40 * k2; ni.data[p * 4 + 2] = 160 - 40 * k2; ni.data[p * 4 + 3] = 40 + 170 * k2; }
  }
  base.getContext("2d").putImageData(bi, 0, 0);
  trace.getContext("2d").putImageData(ti, 0, 0);
  tint.getContext("2d").putImageData(ni, 0, 0);
  // the flagged cells: the four largest, and the three cells made by the extra seeds
  const big = [...cells].sort((a, b) => b.a - a.a).slice(0, 4);
  const odds = odd.map(i => cells.find(c => c.i === i)).filter(Boolean);
  const order = [big[0], big[1], big[2], odds[0], big[3], odds[1], odds[2]];
  // a mask per flagged cell: its own outline (and a light fill if enlarged), cropped to its box
  order.forEach((c, k) => {
    let x0 = w, y0 = hh, x1 = 0, y1 = 0;
    for (let p = 0; p < L.length; p++) if (L[p] === c.i) { const x = p % w, y = (p - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const m = document.createElement("canvas"); m.width = x1 - x0 + 1; m.height = y1 - y0 + 1;
    const g = m.getContext("2d"), id = g.createImageData(m.width, m.height), fill = FLAGS[k].t === "big" ? 70 : 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const p = y * w + x; if (L[p] !== c.i) continue;
      const q = ((y - y0) * m.width + (x - x0)) * 4, e = E[p];
      id.data[q] = 31; id.data[q + 1] = 122; id.data[q + 2] = 116; id.data[q + 3] = e < 7 ? 255 : e < 9 ? 255 - (e - 7) / 2 * (255 - fill) : fill;
    }
    g.putImageData(id, 0, 0);
    Object.assign(c, { m, url: m.toDataURL(), bx: x0 / R, by: y0 / R, bw: m.width / R, bh: m.height / R });
  });
  return { base, trace, tint, cells, mean, pick: order };
}
const MZ = mosaic();

/* ---------- stage ---------- */
const CAPS = [
  ["One image holds hundreds of cells.", "A reader checks each corneal cell image by eye, looking for cells that are too large or oddly shaped."],
  ["First, trace every cell border.", `The model outlines ${CASE.cells} cells in a ${CASE.frame} frame.`],
  ["Then measure each cell.", `Each traced cell gets an area and a number of sides. Mean area ${CASE.meanArea} µm².`],
  ["Flag the cells that look wrong.", "Too large for its neighbors, or an odd shape. Only scores above the 0.60 cutoff become flags."],
  ["The expert makes the call.", "Accept or reject each flag. A border artifact is rejected, not counted."],
  ["An expert reviews 7 cells, not 252.", "The model traces, measures and flags. A person signs off on every mark."],
];
const LOUPE = [[150, 120], [360, 90], [470, 260], [250, 380], [520, 400], [90, 300]];
function hist() {
  const bins = 24, lo = 100, step = 50, n = new Array(bins).fill(0);
  MZ.cells.forEach(c => n[Math.min(bins - 1, Math.max(0, Math.floor((c.a - lo) / step)))]++);
  const mx = Math.max(...n), bw = 470 / bins, x0 = 0, top = 30, hgt = 120;
  const bars = n.map((v, i) => {
    const a = lo + (i + .5) * step, k = Math.min(1, Math.max(0, (a / MZ.mean - .55) / 2)), bh = Math.max(2, v / mx * hgt);
    return `<rect class="${a >= 900 ? "tail" : ""}" x="${(x0 + i * bw + 2).toFixed(1)}" y="${(top + hgt - bh).toFixed(1)}" width="${(bw - 4).toFixed(1)}" height="${bh.toFixed(1)}" fill="rgba(31,122,116,${(.22 + .78 * k).toFixed(2)})" style="transition-delay:${i * 60}ms"/>`;
  }).join("");
  const mxX = (CASE.meanArea - lo) / step * bw;
  return `<svg viewBox="0 0 470 182" aria-hidden="true">${bars}<line class="ax" x1="0" x2="470" y1="${top + hgt + .5}" y2="${top + hgt + .5}"/>
    <line class="mn" x1="${mxX}" x2="${mxX}" y1="6" y2="${top + hgt}"/><text class="mnt" x="${mxX + 8}" y="16">${CASE.meanArea} µm² mean</text>
    <text x="0" y="${top + hgt + 26}">Smaller cells</text><text x="470" y="${top + hgt + 26}" text-anchor="end">Larger cells</text></svg>`;
}
function build() {
  stage.innerHTML = `
    <div class="cap"><h1></h1><p></p></div>
    <div class="frame" aria-hidden="true"><div class="zoom">
      <canvas id="base" width="${FW * R}" height="${FH * R}"></canvas>
      <canvas id="trace" width="${FW * R}" height="${FH * R}"></canvas>
      <canvas id="tint" width="${FW * R}" height="${FH * R}"></canvas>
      ${MZ.pick.map((c, i) => `<div class="fl ${FLAGS[i].t}" style="left:${c.bx}px;top:${c.by}px;width:${c.bw}px;height:${c.bh}px"><i style="-webkit-mask-image:url(${c.url});mask-image:url(${c.url})"></i></div>`).join("")}
      <svg id="ov" viewBox="0 0 ${FW} ${FH}"><g class="lp"><circle r="44"/></g></svg></div>
      <div class="scale"><span>50 µm</span><i></i></div>
    </div>
    <div class="blk rv" id="b1"><div class="big">0</div><span>cells in this one image, each checked by eye</span></div>
    <div class="blk rv" id="b2"><div class="big">0.106 mm²</div><span>of corneal surface traced, cell by cell</span></div>
    <div class="blk rv" id="hist">${hist()}</div>
    <div class="blk rv" id="b4"><div class="big">0</div><span>cells flagged for review</span>
      <div class="legend"><div><svg viewBox="0 0 26 26"><path d="M13 2.5l9.1 5.25v10.5L13 23.5l-9.1-5.25V7.75z"/></svg><b>4</b> too large</div><div class="odd"><svg viewBox="0 0 26 26"><path d="M13 2.5l9.1 5.25v10.5L13 23.5l-9.1-5.25V7.75z"/></svg><b>3</b> odd shape</div></div></div>
    <div class="blk rv" id="b5"><div class="card"><canvas width="300" height="300"></canvas><div><h3></h3><div class="dt"></div>
      <div class="btns"><span class="btn2 ok">Accept</span><span class="btn2 no">Reject</span></div></div></div>
      <div class="tally"><div><b id="ta">0</b>accepted</div><div><b id="tr">0</b>rejected</div></div></div>
    <div class="blk rv" id="b6"><div class="stats">
      <div><b>${CASE.cells}</b><span>cells traced<br>in one image</span></div>
      <div><b>7</b><span>flags for<br>the expert</span></div>
      <div><b>${fmt(CASE.density)}</b><span>cells per mm²,<br>measured</span></div></div>
      <div class="ebtns"><button class="ebtn" id="again">Replay</button><a class="ebtn gh" href="../../index.html">More projects</a></div>
      <p class="note">Sample data. The cell image is drawn in code.</p></div>`;
  for (const id of ["base", "trace", "tint"]) $("#" + id).getContext("2d").drawImage(MZ[id], 0, 0);
  $("#again").onclick = () => jump(0);
}
async function caption(i) {
  const c = $(".cap");
  if (!C.ff && c.querySelector("h1").textContent) { on(c, "out"); await sleep(380); }
  c.querySelector("h1").textContent = CAPS[i][0];
  c.querySelector("p").textContent = CAPS[i][1];
  on(c, "out", false);
}
const flags = () => $$(".zoom .fl");

/* ---------- chapters ---------- */
async function chProblem() {
  await caption(0);
  on($("#b1"));
  const lp = $("#ov .lp");
  lp.style.transform = `translate(${LOUPE[0][0]}px,${LOUPE[0][1]}px)`;
  void stage.offsetWidth; if (!C.ff) stage.classList.remove("ff");
  if (PV) $("#b1 .big").textContent = CASE.cells; else count($("#b1 .big"), CASE.cells, 1800); // a gallery preview opens on a settled frame
  await sleep(300);
  on(lp);
  for (const [x, y] of LOUPE.slice(1)) { await sleep(720); lp.style.transform = `translate(${x}px,${y}px)`; }
  await sleep(650);
}
async function chTrace() {
  on($("#ov .lp"), "on", false);
  on($("#b1"), "on", false);
  await caption(1);
  on($("#trace"));
  await sleep(250);
  on($("#b2"));
  await sleep(4300);
}
async function chMeasure() {
  on($("#b2"), "on", false);
  await caption(2);
  on($("#trace"), "dim");
  on($("#tint"));
  await sleep(300);
  on($("#hist"));
  await sleep(4200);
}
async function chFlag() {
  await caption(3);
  on($("#tint"), "off");
  on($("#hist"), "hi");
  await sleep(900);
  on($("#hist"), "on", false);
  await sleep(300);
  on($("#b4"));
  const big = $("#b4 .big");
  for (const [i, f] of flags().entries()) { await sleep(300); on(f); big.textContent = i + 1; }
  await sleep(1500);
}
function crop(i) { // the flagged cell, centred, with its outline
  const c = MZ.pick[i], x = $("#b5 canvas").getContext("2d"), rr = Math.max(c.bw, c.bh) * .9, cx = c.bx + c.bw / 2, cy = c.by + c.bh / 2, k = 300 / (rr * 2);
  x.clearRect(0, 0, 300, 300);
  x.drawImage(MZ.base, (cx - rr) * R, (cy - rr) * R, rr * 2 * R, rr * 2 * R, 0, 0, 300, 300);
  x.drawImage(c.m, (c.bx - cx + rr) * k, (c.by - cy + rr) * k, c.bw * k, c.bh * k);
}
async function chConfirm() {
  on($("#b4"), "on", false);
  await caption(4);
  on($("#b5"));
  let ac = 0, rj = 0;
  const h3 = $("#b5 h3"), dt = $("#b5 .dt"), ok = $("#b5 .ok"), no = $("#b5 .no");
  for (const [i, f] of FLAGS.entries()) {
    const el = flags()[i];
    on(el, "cur"); crop(i);
    h3.textContent = f.t === "big" ? "Enlarged cell" : "Irregular shape";
    dt.textContent = f.t === "big" ? `${fmt(f.a)} µm², ${f.r.toFixed(1)}x mean` : `${f.s} sides, ${fmt(f.a)} µm²`;
    await sleep(380);
    const b = f.d === "acc" ? ok : no;
    on(b, "press");
    if (f.why) dt.textContent = f.why;
    await sleep(240);
    on(b, "press", false); on(el, "cur", false); on(el, f.d);
    if (f.d === "acc") $("#ta").textContent = ++ac; else $("#tr").textContent = ++rj;
    await sleep(f.why ? 260 : 40);
  }
  await sleep(500);
}
async function chEnd() {
  on($("#b5"), "on", false);
  on($("#trace"), "dim", false);
  await caption(5);
  await sleep(200);
  on($("#b6"));
  await sleep(4300);
}

const CH = [
  { k: "Problem", d: 5000, run: chProblem },
  { k: "Trace", d: 5000, run: chTrace },
  { k: "Measure", d: 5000, run: chMeasure },
  { k: "Flag", d: 5000, run: chFlag },
  { k: "Confirm", d: 5000, run: chConfirm },
  { k: "End", d: 5000, run: chEnd },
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
  if (still) { setCh(from); html.classList.add("ready"); return; }
  C.ff = false;
  void stage.offsetWidth;
  if (from) stage.classList.remove("ff"); // chapter 1 lifts .ff itself once its first frame is set
  html.classList.add("ready");
  for (let i = from; i < CH.length; i++) {
    if (g !== C.gen) return;
    setCh(i);
    await CH[i].run();
  }
  if (g !== C.gen) return;
  on($("#b6"), "on", false); on($(".cap"), "out");
  await sleep(700);
  if (g === C.gen) play(0);
}

function layout() {
  const mob = !PV && (innerWidth < 760 || innerHeight < 500);
  const changed = mob !== MOB;
  MOB = mob; W = MOB ? 390 : 1280; H = 760;
  html.classList.toggle("mob", MOB); document.body.classList.toggle("mob", MOB);
  stage.style.width = W + "px"; stage.style.height = H + "px";
  if (MOB) {
    S = Math.min(innerWidth / W, 1.3, Math.max((innerHeight - 108) / H, .92));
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
$(".segs").innerHTML = CH.map((c, i) => `<button class="seg" aria-label="Chapter ${i + 1}: ${c.k}"><span class="ln" data-i="${i}"><b></b></span><span class="lb">${c.k}</span></button>`).join("");
$(".mdots").innerHTML = CH.map((_, i) => `<span class="ln" data-i="${i}"><b></b></span>`).join("");
$$(".seg").forEach((s, i) => s.onclick = () => jump(i));
$("#pp").onclick = () => setUser(!C.user);
$("#rp").onclick = () => jump(0);
$("#pv").onclick = () => jump(C.ch - 1);
$("#nx").onclick = () => jump(C.ch + 1);
addEventListener("keydown", e => { if (!PV && e.key === " " && e.target === document.body) { e.preventDefault(); $("#pp").click(); } });

layout();
tick();
const fromHash = () => {
  const h = /chapter=(\d+)/.exec(location.hash);
  const n = h ? Math.min(CH.length, Math.max(1, +h[1])) - 1 : 0, still = !PV && /still/.test(location.hash);
  play(n, still);
  setUser(still);
};
addEventListener("hashchange", fromHash);
// start once Geist is in, so the first frame is final (no blank text, no reflow); give up after 2.5 s
const fontsIn = document.fonts ? Promise.all(["500 52px Geist", "400 18px Geist", "400 15px Geist Mono"].map(f => document.fonts.load(f))).then(() => document.fonts.ready) : Promise.resolve();
Promise.race([fontsIn, new Promise(r => setTimeout(r, 2500))]).then(fromHash);
})();
