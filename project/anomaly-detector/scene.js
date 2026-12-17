/* Anomaly grading autoplay film. Same engine and player as the Client search film (market-search/scene.js).
   One clock drives everything: sleep() resolves against virtual time that only the pause button stops, and a jump bumps
   the generation so any old chapter chain never wakes up again. Jumping to chapter N rebuilds the stage and runs the
   chapters before N instantly (sleeps resolve at once, CSS transitions off via .ff), so every state comes from one code path.
   The stage is a working replica of the grading tool: swipe, arrow keys, buttons, grid cells and sliders all drive one state.
   Touching the tool stops the film and leaves the visitor in control until a chapter or Replay is chosen.
   Images: real specular microscopy (img/CREDITS.md). Masks: dark-blob thresholds made for this demo. Patients, visits, notes: sample data. */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const PV = document.documentElement.classList.contains("pv");
const stage = $("#stage"), chap = $(".chap"), html = document.documentElement;
let MOB = false, W = 1280, H = 800, S = 1;

/* ---------- clock ---------- */
const C = { now: 0, last: performance.now(), user: false, gen: 0, waiters: [], ff: false, ch: 0, chT: 0, free: false };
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
  if (!C.free) {
    const d = CH[C.ch].d, p = Math.min(1, (C.now - C.chT) / d);
    $$(`.ln[data-i="${C.ch}"] b`).forEach(b => b.style.transform = `scaleX(${p})`);
  }
  setTimeout(tick, 16);
}
const sleep = ms => C.ff ? Promise.resolve() : new Promise(res => C.waiters.push({ due: C.now + ms / (C.sp || 1), res }));
const on = (el, cls = "on", v = true) => el && el.classList.toggle(cls, v);
async function tween(fn, from, to, ms) { // drive a slider-like value on the virtual clock
  if (C.ff) { fn(to); return; }
  const n = Math.max(1, Math.round(ms / 40));
  for (let i = 1; i <= n; i++) { const k = i / n, e = 1 - Math.pow(1 - k, 3); fn(from + (to - from) * e); await sleep(40); }
}

/* ---------- data ---------- */
// m / r: cells, ECD (cells/mm²), CV %, HEX % printed beside each row of Figure 4 in the source paper (its method, and the manual gold standard).
// w / h: native pixel size (never shown larger). g / a: guttae % and anomaly % of this demo's threshold masks. Patients and visits are invented; the images come from different eyes.
const IMG = [
  { f: "healthy", p: 0, v: 0, fig: "Wikimedia Commons", w: 468, h: 189, g: 0, a: 0 },
  { f: "f4a", p: 0, v: 1, fig: "Fig. 4a", w: 333, h: 171, g: 5.0, a: 0, m: [258, 2520, 31.0, 61.2], r: [262, 2488, 30.3, 64.4] },
  { f: "f4d", p: 0, v: 2, fig: "Fig. 4d", w: 333, h: 171, g: 8.4, a: 0, m: [113, 1613, 31.6, 58.4], r: [120, 1552, 38.7, 60.8] },
  { f: "f4b", p: 0, v: 3, fig: "Fig. 4b", w: 333, h: 172, g: 10.2, a: 0, m: [213, 2296, 22.4, 60.6], r: [219, 2276, 22.7, 65.8] },
  { f: "f4c", p: 0, v: 4, fig: "Fig. 4c", w: 333, h: 171, g: 0, a: 65.1, m: [92, 2050, 32.4, 48.9], r: [107, 2105, 31.0, 45.9], note: "Out of focus over the top and left. Region excluded." },
  { f: "f4e", p: 1, v: 0, fig: "Fig. 4e", w: 333, h: 171, g: 7.9, a: 0, m: [70, 1237, 25.5, 55.7], r: [75, 1242, 23.4, 66.7] },
  { f: "f3a", p: 1, v: 1, fig: "Fig. 3a", w: 425, h: 193, g: 0.5, a: 0 },
  { f: "f4f", p: 1, v: 2, fig: "Fig. 4f", w: 333, h: 171, g: 11.4, a: 0, m: [82, 1560, 29.9, 65.9], r: [86, 1544, 32.4, 70.9] },
  { f: "f4g", p: 1, v: 3, fig: "Fig. 4g", w: 333, h: 171, g: 0.8, a: 0, m: [25, 559, 26.9, 56.0], r: [29, 550, 28.4, 51.7] },
  { f: "f4h", p: 1, v: 4, fig: "Fig. 4h", w: 333, h: 171, g: 7.1, a: 0, m: [8, 1451, 19.3, 62.5], r: [13, 1536, 19.2, 53.9] },
];
const PTS = ["001-001-R", "001-002-L", "001-003-R", "002-001-L"];
const VIS = ["Eye bank", "1M", "12M", "3Y", "Unsched."], VAB = ["EB", "1M", "12M", "3Y", "U"];
const SRC = f => f === "healthy" ? "P. Gain, Wikimedia Commons, CC BY-SA 3.0" : "Vigueras-Guillén et al. 2022, CC BY 4.0";
const fileOf = d => `STUDY-A_${PTS[d.p]}_${VAB[d.v]}.png`;
const at = (p, v) => IMG.findIndex(d => d.p === p && d.v === v);
const DEF = { b: 1, c: 1, gm: 1, ov: 80 };
const n1 = x => x == null ? "-" : x.toFixed(1);
const fmt = x => x.toLocaleString("en-US");
const EXT = 'target="_blank" rel="noopener"';
// scene 1 progression: [image index, label], ordered by the source paper's guttae grade
const PROG = [[1, "Grade 3 · few guttae"], [2, "Grade 4"], [5, "Grade 5"], [7, "Grade 5"], [9, "Grade 6"], [8, "Grade 6 · cells mostly lost"]];

/* ---------- state + render ---------- */
let st;
function reset() {
  st = { i: 1, ...DEF, ov: 0, grid: false, tab: "Anomaly", loaded: 0, det: false, nums: false, tool: 0, reader: new Set(), hist: [] };
}
function apply() { // cheap visual state: filters, overlay, slider readouts
  const v = $(".viewer");
  v.style.setProperty("--f", `url(#gm) brightness(${st.b.toFixed(2)}) contrast(${st.c.toFixed(2)})`);
  v.style.setProperty("--ov", (st.ov / 100).toFixed(2));
  $$("#gm feFuncR, #gm feFuncG, #gm feFuncB").forEach(n => n.setAttribute("exponent", (1 / st.gm).toFixed(3)));
  const pm = x => (x >= 1 ? "+" : "") + Math.round((x - 1) * 100);
  for (const [k, id, f] of [["b", "sB", pm], ["c", "sC", pm], ["gm", "sG", x => x.toFixed(2)], ["ov", "sO", x => Math.round(x) + "%"]]) {
    const el = $("#" + id);
    el.querySelector("input").value = st[k];
    el.querySelector("em").textContent = f(st[k]);
  }
}
function cells(s) { const mean = 1e6 / s[1]; return [s[0], fmt(s[1]), n1(s[2]), n1(s[3]), Math.round(mean), Math.round(mean * s[2] / 100)]; }
function rowImg(d, kind) { // Model detector row, plus a Reader A row once a visitor confirms a frame
  const k = IMG.indexOf(d), s = kind === "m" ? d.m : d.r, show = kind === "m" ? st.det : st.reader.has(k);
  const v = show && s ? cells(s) : Array(6).fill("-");
  return `<tr class="k${kind}${show ? " lit" : ""}"><td class="xs">${VAB[d.v]}</td><td class="xs">${kind === "m" ? "Auto" : "Frame (EC saved)"}</td><td class="xs">${PTS[d.p]}</td><td>${kind === "m" ? "Model detector" : "Reader A"}</td>
    <td>${v[0]}</td><td>${v[1]}</td><td>${v[2]}</td><td>${v[3]}</td><td class="xs">${v[4]}</td><td class="xs">${v[5]}</td>
    <td class="xs">${show ? `<span class="g">${n1(d.g)}</span>` : "-"}</td><td>${show ? `<span class="a">${n1(d.a)}</span>` : "-"}</td></tr>`;
}
function render() {
  const d = IMG[st.i], has = st.loaded > st.i;
  $(".track").style.transform = `translateX(${-100 * st.i}%)`;
  $$(".slide").forEach((s, k) => { on(s, "cur", k === st.i); on(s, "in", k < st.loaded); });
  on($(".viewer"), "empty", !st.loaded);
  on($(".viewer"), "det", st.det);
  $(".ch h3").textContent = st.loaded ? `${VIS[d.v]} · ${PTS[d.p]}` : "No images yet";
  $(".ch .ct").textContent = `${st.loaded ? st.i + 1 : 0} / ${st.loaded}`;
  $(".capb").innerHTML = !has ? `Waiting for images<br>&nbsp;<br>&nbsp;` : `<b>${fileOf(d)}</b>   source ${d.fig}<br>` +
    (st.det && d.m ? `EC ${d.m[1]}  CV ${Math.round(d.m[2])}  HEX ${Math.round(d.m[3])}  n ${d.m[0]}` : st.det ? `EC -  CV -  HEX -  n -   (no published count for this image)` : `EC -  CV -  HEX -  n -`) +
    `<br>${st.det ? `<span class="g">Guttae ${n1(d.g)} %</span>   <span class="a">Anomaly ${n1(d.a)} %</span>   ` : ""}Image: ${SRC(d.f)}`;
  $$(".pgrid .c[data-i]").forEach(c => { const k = +c.dataset.i; on(c, "in", k < st.loaded); on(c, "cur", k === st.i && st.loaded > 0); on(c, "saved", st.reader.has(k)); });
  on($(".pgrid"), "on", st.nums);
  $$(".th").forEach((t, v) => { const k = at(d.p, v); t.dataset.i = k; on(t, "cur", k === st.i && has); const ok = k >= 0 && k < st.loaded;
    t.innerHTML = ok ? `<img src="img/${IMG[k].f}.jpg" alt="">` : ""; on(t, "e", !ok); });
  $(".thr .tl").textContent = PTS[d.p];
  $("tbody").innerHTML = rowImg(d, "m") + (st.reader.has(st.i) ? rowImg(d, "r") : "");
  $(".proj .sel span").textContent = `${st.loaded} img · ${st.reader.size} reviewed`;
  $(".hist").innerHTML = st.hist.length ? st.hist.slice(-3).reverse().map(h => `<div>${h}</div>`).join("") : `<div>No runs yet</div>`;
  $(".ec").innerHTML = st.det && d.m ? `<span>ECD</span><b>${fmt(d.m[1])} /mm²</b><span>CV</span><b>${n1(d.m[2])} %</b><span>HEX</span><b>${n1(d.m[3])} %</b><span>Cells counted</span><b>${d.m[0]}</b>` : `<span>No count for this image.</span><b></b>`;
  $(".notes").textContent = d.note || "No note on this image.";
  $$(".tabs button").forEach(b => on(b, "on", b.textContent === st.tab));
  $$(".tp").forEach(p => on(p, "on", p.dataset.t === st.tab));
  $$(".rail span").forEach((r, k) => on(r, "on", k === st.tool));
  on($(".viewer"), "gridon", st.grid); on($(".tg"), "on", st.grid);
  apply();
}
function go(i) { st.i = Math.max(0, Math.min(Math.max(0, st.loaded - 1), i)); render(); }

/* ---------- stage ---------- */
const CAPS = [
  ["Healthy cells vs anomaly cells.", "The corneal endothelium is one layer of cells. In Fuchs dystrophy, guttae grow on it and cells are lost, grade by grade."],
  ["Fed into the software.", "Each visit's specular image lands in the project, filed by patient, eye and visit."],
  ["Auto detection.", "The model detector masks guttae, certain guttae and anomalies, then counts the cells that are left."],
  ["Model masks. The reader decides.", "Real specular images from a published dataset. Swipe the image to browse them."],
];
const ICON = {
  hand: '<path d="M6 8V3.5a1 1 0 0 1 2 0V7M8 6.5V2.8a1 1 0 0 1 2 0V7M10 7V3.8a1 1 0 0 1 2 0v5.4c0 2.6-1.6 4.3-4 4.3-1.8 0-2.8-.9-3.7-2.4L3 8.6a1 1 0 0 1 1.7-1L6 9"/>',
  zoom: '<circle cx="7" cy="7" r="4.2"/><path d="M10.2 10.2L14 14M5 7h4M7 5v4"/>',
  brush: '<path d="M13.5 2.5L7 9M7 9c-1.6-.4-3 .6-3 2.2 0 1.2-.8 1.8-2 2.3 2.8.6 5.6-.2 5.6-2.6"/>',
  fill: '<path d="M3 8l5-5 5 5-5 5z"/><path d="M13.5 10.5s1 1.4 1 2.1a1 1 0 0 1-2 0c0-.7 1-2.1 1-2.1z"/>',
  erase: '<path d="M6 13.5h7M3.5 10l6-6.5 4 4-6 6.5H5.5z"/><path d="M6.5 6.8l4 4"/>',
};
const SVG = p => `<svg viewBox="0 0 16 16">${p}</svg>`;
function build() {
  reset();
  const h = IMG[0];
  stage.innerHTML = `
  <div class="cap"><h1></h1><p></p></div>
  <div class="endb"><div class="eb"><button class="ebtn" id="again">Replay</button><a class="ebtn gh" href="../../index.html#work">More projects</a></div>
    </div>
  <div class="cmp" aria-hidden="true">
    <figure class="card c1"><div class="ph" style="aspect-ratio:${h.w}/${h.h}"><img src="img/${h.f}.jpg" alt="" style="max-width:${h.w}px"></div><figcaption><b>Healthy</b>Regular hexagons, about 2,500 cells/mm² in a typical adult eye.</figcaption></figure>
    <div class="prog"><div class="tiles">${PROG.map(([k, l]) => { const d = IMG[k];
      return `<figure class="card tile"><div class="ph"><img src="img/${d.f}.jpg" alt="" style="max-width:${d.w}px"></div><figcaption><b>${l}</b>${fmt(d.m[1])} cells/mm²</figcaption></figure>`; }).join("")}</div>
      <div class="more"><i></i><span>More guttae, fewer cells</span></div></div>
  </div>
  <div class="gapp" role="application" aria-label="Anomaly grading tool replica">
    <div class="tb"><b>Anomaly grading</b><span>results_STUDY-A</span><span class="fx"></span><span>sample data</span></div>
    <div class="body">
      <div class="pane left">
        <h4>Projects</h4>
        <div class="proj"><div class="sel"><b>results_STUDY-A</b><span></span></div><div><b>results_STUDY-B</b><span>0 img · 0 reviewed</span></div></div>
        <div class="filt">Filter patients</div>
        <div class="pgrid">
          <span class="h">Patient / eye</span>${VAB.map(v => `<span class="h">${v}</span>`).join("")}
          ${PTS.map((p, pi) => `<span class="pt">${p}</span>` + VIS.map((_, vi) => { const k = at(pi, vi);
            return k < 0 ? `<span class="c e">-</span>` : `<span class="c" data-i="${k}" style="background-image:url(img/${IMG[k].f}.jpg)"><i class="g">${Math.round(IMG[k].g)}</i><i class="a">${Math.round(IMG[k].a)}</i></span>`; }).join("")).join("")}
        </div>
      </div>
      <div class="pane rail" aria-hidden="true">${["hand", "zoom", "brush", "fill", "erase"].map(k => `<span>${SVG(ICON[k])}</span>`).join("")}</div>
      <div class="pane center">
        <div class="ch"><h3></h3><span class="fx"></span><span class="ct"></span>
          <button class="nb" id="prev" aria-label="Previous image">${SVG('<path d="M10 3L5 8l5 5" stroke="currentColor" stroke-width="1.6" fill="none"/>')}</button>
          <button class="nb" id="next" aria-label="Next image">${SVG('<path d="M6 3l5 5-5 5" stroke="currentColor" stroke-width="1.6" fill="none"/>')}</button></div>
        <div class="viewer" tabindex="0" aria-label="Specular microscopy image. Swipe or use arrow keys to change image.">
          <div class="track">${IMG.map(d => `<div class="slide"><div class="zm" style="width:min(${1.5 * d.w}px,100cqw,${(d.w / d.h).toFixed(4)} * 100cqh);aspect-ratio:${d.w}/${d.h}"><img class="px" src="img/${d.f}.jpg" alt="Specular microscopy image of corneal endothelium" draggable="false"><img class="mk" src="img/${d.f}_m.png" alt="" draggable="false"></div></div>`).join("")}</div>
          <div class="gridov"></div><span class="none">Drop specular images here</span>
        </div>
        <div class="capb"></div>
        <div class="thr"><span class="tl"></span>${VIS.map(() => `<span class="th"></span>`).join("")}<span class="fx"></span><span class="tg" role="switch">Grid<i></i></span></div>
      </div>
      <div class="pane right">
        <div class="tabs">${["EC", "Anomaly", "Notes"].map(t => `<button>${t}</button>`).join("")}</div>
        <div class="tp" data-t="EC"><h4>Endothelial cells</h4><div class="ec"></div><p class="nt">Model detector counts for this image.</p></div>
        <div class="tp" data-t="Anomaly">
          <div class="arow"><h4>Adjust</h4><span class="fx"></span><button class="sb" id="auto">Auto</button><button class="sb" id="rst">Reset</button></div>
          ${[["sB", "Brightness", .5, 1.5, .01], ["sC", "Contrast", .5, 1.5, .01], ["sG", "Gamma", .5, 2, .01], ["sO", "Overlay", 0, 100, 1]].map(([id, l, a, b, s]) => `<label class="sl" id="${id}"><span>${l}</span><input type="range" min="${a}" max="${b}" step="${s}"><em></em></label>`).join("")}
          <p class="nt">Display only: the anomaly detector's results are not changed.</p>
          <div class="arow"><button class="bb rr" id="rerun">Rerun</button><button class="bb cf" id="conf">Confirm</button></div>
          <h4>Anomaly mask</h4>
          <div class="lg"><div><i style="background:var(--gut)"></i>Guttae</div><div><i style="background:var(--ano)"></i>Anomaly</div><div><i style="background:var(--cer)"></i>Certain guttae</div></div>
          <h4>History</h4><div class="hist"></div>
        </div>
        <div class="tp" data-t="Notes"><h4>Note 1</h4><p class="nt notes"></p></div>
      </div>
      <div class="pane results">
        <div class="rh"><h4>Results</h4><span class="fx"></span><button class="sb" id="csv">Export CSV</button></div>
        <table><thead><tr><th class="xs">Image</th><th class="xs">Frame</th><th class="xs">Group</th><th>Method</th><th>N</th><th>CD</th><th>CV %</th><th>HEX %</th><th class="xs">Mean µm²</th><th class="xs">SD µm²</th><th class="xs">Guttae %</th><th>Anom. %</th></tr></thead><tbody></tbody></table>
      </div>
    </div>
  </div>
  <i class="ptr" aria-hidden="true"></i>
  <p class="credit">Images: Vigueras-Guillén et al., Scientific Reports 2022, <a href="https://doi.org/10.1038/s41598-022-18180-1" ${EXT}>CC BY 4.0</a>; healthy image by P. Gain, Wikimedia Commons, CC BY-SA 3.0. Cell counts are the paper's. Patients, visits, masks and notes are sample data.</p>`;
  wire();
  render();
  fitMob();
}

/* ---------- interaction: touching the tool stops the film, the visitor keeps control ---------- */
function takeOver() {
  if (C.free || PV) return;
  C.free = true; C.gen++; C.waiters = [];
  stage.classList.remove("ff");
  html.classList.add("free");
  Object.assign(st, { loaded: IMG.length, det: true, nums: true });
  if (!st.ov) st.ov = DEF.ov;
  on($(".cmp"), "gone"); on($(".gapp"), "in"); on($(".ptr"), "on", false);
  $$(".ln b").forEach(b => b.style.transform = "");
}
const stamp = () => `09:${String(12 + st.hist.length * 3).padStart(2, "0")}`;
function wire() {
  const user = fn => e => { takeOver(); fn(e); render(); };
  $("#again").onclick = () => jump(0);
  $("#prev").onclick = user(() => go(st.i - 1));
  $("#next").onclick = user(() => go(st.i + 1));
  $$(".pgrid .c[data-i]").forEach(c => c.onclick = user(() => go(+c.dataset.i)));
  $$(".th").forEach(t => t.onclick = user(() => { if (+t.dataset.i >= 0) go(+t.dataset.i); }));
  $(".tg").onclick = user(() => { st.grid = !st.grid; });
  $$(".tabs button").forEach(b => b.onclick = user(() => { st.tab = b.textContent; }));
  for (const [id, k] of Object.entries({ sB: "b", sC: "c", sG: "gm", sO: "ov" })) $(`#${id} input`).oninput = e => { takeOver(); st[k] = +e.target.value; apply(); };
  $("#auto").onclick = user(() => Object.assign(st, { b: 1.12, c: 1.3, gm: .9 }));
  $("#rst").onclick = user(() => Object.assign(st, { b: 1, c: 1, gm: 1, ov: DEF.ov }));
  $("#rerun").onclick = user(() => { st.hist.push(`${stamp()}  Model detector rerun, ${PTS[IMG[st.i].p]} ${VAB[IMG[st.i].v]}`); });
  $("#conf").onclick = user(() => confirmFrame());
  $("#csv").onclick = user(() => {});
  $$(".rail span").forEach((r, k) => r.onclick = user(() => { st.tool = k; }));
  // swipe: pointer drag, sideways wheel, arrow keys
  const v = $(".viewer"), tr = $(".track");
  let x0 = null, dx = 0;
  v.addEventListener("pointerdown", e => { if (PV) return; takeOver(); render(); x0 = e.clientX; dx = 0; v.setPointerCapture(e.pointerId); on(v, "drag"); tr.style.transition = "none"; });
  v.addEventListener("pointermove", e => { if (x0 == null) return; dx = (e.clientX - x0) / S; tr.style.transform = `translateX(calc(${-100 * st.i}% + ${dx}px))`; });
  const end = () => { if (x0 == null) return; x0 = null; on(v, "drag", false); tr.style.transition = ""; const w = v.clientWidth;
    go(st.i + (dx < -w * .12 ? 1 : dx > w * .12 ? -1 : 0)); };
  v.addEventListener("pointerup", end); v.addEventListener("pointercancel", end);
  let acc = 0, lock = 0;
  v.addEventListener("wheel", e => { if (PV || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); takeOver();
    acc += e.deltaX; const t = performance.now(); if (t < lock) return;
    if (Math.abs(acc) > 40) { go(st.i + Math.sign(acc)); acc = 0; lock = t + 450; } }, { passive: false });
}
addEventListener("keydown", e => {
  if (PV || e.target.closest && e.target.closest("input")) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); takeOver(); go(st.i + (e.key === "ArrowRight" ? 1 : -1)); }
  else if (e.key === " " && e.target === document.body) { e.preventDefault(); $("#pp").click(); }
});
function confirmFrame() {
  const d = IMG[st.i];
  if (!d.r) { st.hist.push(`${stamp()}  Reader A: no count to confirm`); return; }
  st.reader.add(st.i);
  st.hist.push(`${stamp()}  Reader A saved frame ${PTS[d.p]} ${VAB[d.v]}`);
}

/* ---------- chapters ---------- */
async function caption(i) {
  const c = $(".cap");
  if (!C.ff && c.querySelector("h1").textContent) { on(c, "out"); await sleep(380); }
  c.querySelector("h1").textContent = CAPS[i][0];
  c.querySelector("p").textContent = CAPS[i][1];
  on(c, "out", false);
}
async function press(el, ms = 260) { on(el, "press"); await sleep(ms); on(el, "press", false); }
async function chCompare() {
  await caption(0);
  on($(".cmp"), "on");
  void stage.offsetWidth; if (!C.ff) stage.classList.remove("ff");
  await sleep(500);
  for (const t of $$(".tile")) { on(t); await sleep(420); }
  on($(".more"));
  await sleep(1900);
}
async function chLoad() {
  await caption(1);
  on($(".cmp"), "fly");
  await sleep(500);
  on($(".gapp"), "in");
  await sleep(500);
  on($(".cmp"), "gone");
  for (let k = 1; k <= IMG.length; k++) { st.loaded = k; st.i = 1; render(); await sleep(260); }
  await sleep(1300);
}
async function chDetect() {
  await caption(2);
  await press($("#rerun"), 220);
  st.det = true; st.nums = true; st.hist.push("09:12  Model detector run on 10 images"); render();
  await tween(x => { st.ov = x; apply(); }, 0, 80, 1600);
  await sleep(400);
  // the cursor clicks through every image: patient 001-001-R's visits, then 001-002-L's (phone: the Next button, the grid sits below)
  const ptr = $(".ptr");
  on(ptr);
  for (const k of [...IMG.keys(), 3]) {
    const el = MOB ? $("#next") : $(`.pgrid .c[data-i="${k}"]`);
    pointAt(ptr, el); await sleep(220);
    on(el, "press"); go(k); await sleep(280); on(el, "press", false);
  }
  on(ptr, "on", false);
  await sleep(900);
}
function pointAt(ptr, el) { // place the cursor over an element, in unscaled stage coordinates
  const a = el.getBoundingClientRect(), b = stage.getBoundingClientRect();
  ptr.style.left = ((a.left + a.width * .6 - b.left) / S) + "px";
  ptr.style.top = ((a.top + a.height * .65 - b.top) / S) + "px";
}
async function chEnd() {
  await caption(3);
  await sleep(300);
  on($(".endb"));
  await sleep(4400);
}
const CH = [
  { k: "Healthy vs anomaly", d: 5000, run: chCompare },
  { k: "Into the software", d: 5000, run: chLoad },
  { k: "Auto detection", d: 9300, run: chDetect },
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
  C.waiters = []; C.free = false; html.classList.remove("free");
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
  on($(".endb"), "on", false); on($(".cap"), "out");
  await sleep(700);
  if (g === C.gen) play(0);
}

function fitMob() { // phone: the stage grows to hold the stacked panels
  if (!MOB) return;
  const app = $(".gapp");
  H = app.offsetTop + app.offsetHeight + 230;
  stage.style.height = H + "px";
  $(".view").style.setProperty("--vh", Math.ceil(H * S) + "px");
}
function layout() {
  const mob = !PV && (innerWidth < 760 || innerHeight < 500 || (innerWidth < 1000 && innerHeight > innerWidth * 1.15)); // portrait tablets get the phone layout
  const changed = mob !== MOB;
  MOB = mob; W = MOB ? 390 : 1280; H = 800;
  html.classList.toggle("mob", MOB); document.body.classList.toggle("mob", MOB);
  stage.style.width = W + "px"; stage.style.height = H + "px";
  if (MOB) {
    S = Math.min(innerWidth / W, 1.3);
    stage.style.transform = `translateX(-50%) scale(${S})`;
    if ($(".gapp")) fitMob();
  } else {
    const v = $(".view").getBoundingClientRect();
    S = Math.min((v.width - 24) / W, (v.height - 8) / H);
    stage.style.transform = `translate(-50%,-50%) scale(${S})`;
  }
  return changed;
}
addEventListener("resize", () => { if (layout() && C.gen && !C.free) play(C.ch); });

function setUser(p) {
  C.user = p;
  chap.classList.toggle("is-paused", p);
  stage.classList.toggle("paused", p);
}
const jump = i => { setUser(false); play((i + CH.length) % CH.length); };
$(".segs").innerHTML = CH.map((c, i) => `<button class="seg" aria-label="Chapter ${i + 1}: ${c.k}"><span class="ln" data-i="${i}"><b></b></span><span class="lb">${c.k}</span></button>`).join("");
$(".mdots").innerHTML = CH.map((_, i) => `<span class="ln" data-i="${i}"><b></b></span>`).join("");
$$(".seg").forEach((s, i) => s.onclick = () => jump(i));
$("#pp").onclick = () => C.free ? jump(C.ch) : setUser(!C.user);
$("#rp").onclick = () => jump(0);
$("#pv").onclick = () => jump(C.ch - 1);
$("#nx").onclick = () => jump(C.ch + 1);

layout();
tick();
const fromHash = async () => {
  const h = /chapter=(\d+)/.exec(location.hash);
  const n = h ? Math.min(CH.length, Math.max(1, +h[1])) - 1 : 0, still = /still/.test(location.hash);
  const done = play(n, still);
  if (still) await done;
  setUser(still);
  const sw = /swipe=(\d+)/.exec(location.hash); // test hook: a visitor's swiped state
  if (sw && still) { takeOver(); go(+sw[1]); }
};
addEventListener("hashchange", fromHash);
// start once Geist and the first images are in, so the first frame is final; give up after 2.5 s
const fontsIn = document.fonts ? Promise.all(["500 42px Geist", "400 16px Geist", "400 11px Geist Mono"].map(f => document.fonts.load(f))).then(() => document.fonts.ready) : Promise.resolve();
const imgIn = Promise.all([0, 1, 2].map(k => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = `img/${IMG[k].f}.jpg`; })));
Promise.race([Promise.all([fontsIn, imgIn]), new Promise(r => setTimeout(r, 2500))]).then(fromHash);
})();
