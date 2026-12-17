/* The search app on the invented index (data.js): search, preview with extracted text, and the search agent.
   The film (scene.js) uses its search() and extract() for every scene, and mounts the full app for "Try it yourself". */
(() => {
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- index: the files plus every folder above them ---------- */
const ROWS = FILES.map(([share, folder, name, ext, date, size]) => ({ share, folder, name, ext, date, size }));
const dirs = new Map();
for (const f of ROWS) {
  const parts = f.folder.split("/");
  for (let i = 1; i <= parts.length; i++) {
    const k = f.share + "|" + parts.slice(0, i).join("/");
    const d = dirs.get(k) || { share: f.share, folder: parts.slice(0, i - 1).join("/"), name: parts[i - 1], ext: "dir", date: "", size: 0, n: 0 };
    d.n++; d.size += f.size; if (f.date > d.date) d.date = f.date;
    dirs.set(k, d);
  }
}
ROWS.push(...dirs.values());
ROWS.forEach(r => { r.path = r.folder ? r.folder + "/" + r.name : r.name; r.hay = (r.share + " " + r.path).toLowerCase(); r.low = r.name.toLowerCase(); });
const byPath = p => ROWS.find(r => r.path === p);

/* ---------- search: every word must appear in the name or the folder path ---------- */
// Also: "exact phrase" ext:pdf type:dir after:2024 before:2025-06
function parse(s) {
  const o = { words: [], ext: null, dir: null, after: "", before: "" };
  for (const m of s.matchAll(/(\w+):(\S+)|"([^"]+)"|(\S+)/g)) {
    const [, k, v, ph, w] = m;
    if (k === "ext") o.ext = v.toLowerCase().split(",");
    else if (k === "type") o.dir = v === "dir" || v === "folder";
    else if (k === "after") o.after = v;
    else if (k === "before") o.before = v;
    else o.words.push((ph || w || m[0]).toLowerCase());
  }
  return o;
}
function search(s, type = "", year = "") {
  const o = parse(s);
  if (type === "dir") o.dir = true; else if (type) o.ext = type.split(",");
  const out = [];
  for (const r of ROWS) {
    if (o.dir === true && r.ext !== "dir") continue;
    if (o.dir === false && r.ext === "dir") continue;
    if (o.ext && !o.ext.includes(r.ext)) continue;
    if (o.after && r.date < o.after) continue;
    if (o.before && r.date >= o.before) continue;
    if (year === "old" ? r.date >= "2024" : year && !r.date.startsWith(year)) continue;
    let sc = 0, ok = true;
    for (const w of o.words) {
      if (!r.hay.includes(w)) { ok = false; break; }
      const i = r.low.indexOf(w);
      sc += i === 0 ? 3 : i > 0 && /[\s\-_.]/.test(r.low[i - 1]) ? 2.5 : i > 0 ? 1.5 : .5;
    }
    if (ok) out.push([r.ext === "dir" && o.dir !== true ? sc - .6 * o.words.length : sc, r]); // files first; folders still show
  }
  out.sort((a, b) => b[0] - a[0] || (b[1].date > a[1].date ? 1 : -1));
  return { rows: out.map(x => x[1]), words: o.words };
}

const IC = { pdf: "file-pdf", docx: "file-doc", xlsx: "file-xls", pptx: "file-ppt", msg: "envelope-simple", jpg: "file-image", tif: "file-image", dat: "file", zip: "file-zip", dir: "folder" };
const KIND = { pdf: "PDF", docx: "Word", xlsx: "Excel", pptx: "PowerPoint", msg: "Email", jpg: "Image", tif: "Image", dat: "Instrument export", zip: "Archive", dir: "Folder" };
const size = n => n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + " KB" : n < 1e9 ? (n / 1e6).toFixed(1) + " MB" : (n / 1e9).toFixed(2) + " GB";
const hl = (t, words) => { let s = esc(t); for (const w of words) if (w.length > 1) s = s.replace(new RegExp("(" + esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); return s; };

/* ---------- invented extracted text ---------- */
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const pick = (s, a, k = 0) => a[(hash(s) >>> k) % a.length];
const PURPOSE = {
  "GRD-014": "how graders score each image and how a second grader checks the result",
  "IMG-007": "how image sets are received, logged and checked before grading",
  "DOC-002": "how controlled documents are written, reviewed, approved and retired",
  "TRN-005": "how training is planned, signed off and kept on file",
  "CAL-011": "how instruments are calibrated, labelled and taken out of use when overdue",
  "DEV-003": "how a deviation is recorded, assessed and closed",
  "ARC-009": "how finished study files move to the archive and how they are found again",
  "QC-012": "how a second reader checks a sample of graded sets",
};
const table = (n, cols, row) => `| ${cols.join(" | ")} |\n|${cols.map(() => "---").join("|")}|\n` + Array.from({ length: n }, (_, i) => "| " + row(i).join(" | ") + " |").join("\n");
const BUILT = "Built-in text", VISION = "Local vision model", OCR = "Tesseract OCR";
function extract(r) {
  const n = r.name, y = r.date.slice(0, 4), base = n.replace(/\.\w+$/, "");
  const m = /^SOP-([A-Z]+-\d+) (.+?) v(\d+)( SIGNED| DRAFT)?\./.exec(n);
  if (/^SOP-.* Training Slides/.test(n)) {
    const c = /^SOP-([A-Z]+-\d+)/.exec(n)[1];
    return [BUILT, `# Training: SOP-${c}\n## Slide 1. Why this SOP exists\nIt sets out ${PURPOSE[c]}.\n## Slide 2. What changed\n- Clearer roles\n- Updated form references\n## Slide 3. Quiz\nFive questions. Pass mark 80%.`];
  }
  if (m) {
    const [, c, t, v, k] = m, sig = k === " SIGNED", dr = k === " DRAFT";
    return [sig ? VISION : BUILT, `# SOP-${c} ${t}\nVersion ${v}. ${dr ? "Draft, not approved." : "Effective " + r.date + "."}\n## 1. Purpose\nThis SOP describes ${PURPOSE[c]}.\n## 2. Scope\nAll staff who work on image sets, from intake to the locked result.\n## 3. Approval\n` +
      (dr ? "Pending. Not signed." : table(2, ["Role", "Signed"], i => [["QA lead", "Team lead"][i], r.date]) + (sig ? "\nSignatures and the APPROVED stamp read from the scan." : ""))];
  }
  if (/^FRM-/.test(n)) {
    const scan = /scan/.test(n);
    return [scan ? VISION : BUILT, `# ${base}\n` + table(4, ["Field", scan ? "Entry" : "Instructions"], i => [["Set number", "Checked by", "Date", "All steps done"][i],
      scan ? ["Set 0" + (hash(n) % 900 + 100), "Tech-0" + (hash(n) % 9 + 1), r.date, "Yes"][i] : ["Four digits", "Tech ID", "YYYY-MM-DD", "Tick each step"][i]]) + (scan ? "\nHandwriting read from the scan." : "")];
  }
  if (/Training Log/.test(n)) { const yr = n.match(/\d{4}/)[0];
    return [BUILT, `# Grader Training Log ${yr}\n` + table(4, ["Tech", "Module", "Date", "Result"], i => ["Tech-0" + ((hash(n) + i * 3) % 9 + 1), pick(n + i, ["SOP-GRD-014", "Second read", "Image intake", "Grading quiz"]), `${yr}-${String(i * 3 + 1).padStart(2, "0")}-1${i}`, "Passed"])]; }
  if (/Calibration Certificate/.test(n)) return [+y < 2024 ? OCR : BUILT, `# Calibration Certificate\nInstrument: ${n.split(" ")[0]}\nCalibrated: ${r.date}\nResult: Within limits\nNext due: ${+y + 1}${r.date.slice(4)}`];
  if (/Service Log/.test(n)) return [BUILT, `# ${base}\n` + table(3, ["Date", "Work"], i => [`2026-0${i * 2 + 1}-1${i}`, pick(n + i, ["Lamp check", "Cleaning", "Software update", "Focus test"])])];
  if (/Grade Sheet/.test(n)) return [BUILT, `# ${base}\n` + table(4, ["Set", "Grader 1", "Grader 2"], i => ["Set 0" + (hash(n + i) % 900 + 100), "Grade " + (hash(n + i) % 4 + 1), "Grade " + (hash(n + i + "x") % 4 + 1)])];
  if (/Second Grader Review|Adjudication/.test(n)) return [BUILT, `# ${base}\nSets checked: ${hash(n) % 40 + 20}\nAgreement: ${hash(n) % 8 + 90}%\n## Findings\n- Two sets sent to adjudication\n- No change to the grading rules`];
  if (/Grading Plan|Imaging Manual|Data Transfer Plan/.test(n)) return [BUILT, `# ${base}\n## Scope\nWhat this study sends, how often and in what format.\n## Steps\n- Sets arrive through the upload portal\n- Intake checks them against FRM-IMG-030\n- Grading follows SOP-GRD-014`];
  if (r.ext === "msg") return [BUILT, `From: Study coordinator\nTo: Image intake\nSubject: ${base}\nSent: ${r.date}\nOne set failed to upload twice. Can you check whether it arrived before we send it again?`];
  if (/^Audit|Document Request/.test(n)) return [BUILT, `# ${r.folder.split("/").pop()}\n## Areas\n- Document control\n- Training records\n- Image grading\n## Open items\n- Signed copies of current SOPs\n- Training logs for the last two years`];
  if (/^DEV-|^CAPA-/.test(n)) return [BUILT, `# ${base}\nOpened: ${r.date}\nStatus: Closed\n## Action\nRetrained the team and updated the checklist.`];
  if (/Minutes|Agenda/.test(n)) return [BUILT, `# ${base}\n## Items\n- Open deviations\n- SOP reviews due\n- Audit prep`];
  if (/Document List|Copy Register/.test(n)) return [BUILT, `# ${base}\n` + table(4, ["Code", "Version", "Status"], i => [["SOP-GRD-014", "SOP-IMG-007", "SOP-DOC-002", "SOP-CAL-011"][i], "v" + [6, 5, 9, 6][i], "Approved"])];
  if (/Training Record|Grading Certificate/.test(n)) return [BUILT, `# ${base}\nCompleted: ${r.date}\nModules: SOP-GRD-014, second read, grading quiz\nResult: Certified`];
  return [BUILT, `# ${base}\n${pick(n, ["Contents listed by section.", "Summary page and appendix.", "Quick reference, one page."])}`];
}
function md(s) { // tiny Markdown: headings, lists, tables, paragraphs
  const out = []; let tb = null, ul = null;
  const flush = () => {
    if (tb) { const rows = tb.filter(l => !/^\|-/.test(l)).map(l => l.slice(1, -1).split("|").map(c => esc(c.trim())));
      out.push(`<table><tr>${rows[0].map(c => `<th>${c}</th>`).join("")}</tr>${rows.slice(1).map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`); }
    if (ul) out.push(`<ul>${ul.join("")}</ul>`);
    tb = ul = null;
  };
  for (const l of s.split("\n")) {
    if (l.startsWith("|")) { if (ul) flush(); (tb = tb || []).push(l); continue; }
    if (l.startsWith("- ")) { if (tb) flush(); (ul = ul || []).push(`<li>${esc(l.slice(2))}</li>`); continue; }
    flush();
    if (l) out.push(l.startsWith("## ") ? `<h4>${esc(l.slice(3))}</h4>` : l.startsWith("# ") ? `<h3>${esc(l.slice(2))}</h3>` : `<p>${esc(l)}</p>`);
  }
  flush();
  return out.join("");
}
const ROUTE_IC = { [BUILT]: "text-t", [VISION]: "eye", [OCR]: "scan" };
const ROUTE_TX = { [BUILT]: "Built-in text layer", [VISION]: "Read by the local vision model", [OCR]: "Read by Tesseract OCR" };
// One preview pane, shared by the film and the app.
function pane(r, close = false) {
  const txt = !["jpg", "tif", "dat", "zip", "dir"].includes(r.ext);
  const [route, body] = txt ? extract(r) : [];
  return `<div class="pv-h"><i class="ph ph-${IC[r.ext]} fi ${r.ext}"></i><b>${esc(r.name)}</b>${close ? `<button class="x" type="button" aria-label="Close preview"><i class="ph ph-x"></i></button>` : ""}</div>
    <p class="pv-p mono">${esc(r.share)}/${esc(r.path)}</p>
    <p class="pv-m">${KIND[r.ext]}, ${size(r.size)}, modified <span class="mono">${r.date}</span></p>
    ${txt ? `<p class="route${route === BUILT ? "" : " hot"}"><i class="ph ph-${ROUTE_IC[route]}"></i>${ROUTE_TX[route]}</p><div class="xb">${md(body)}</div>`
      : `<p class="pv-n">${r.ext === "dir" ? "A folder. Search finds it by name like any file." : "No text to read. It is still found by name, folder, date and type."}</p>`}`;
}

/* ---------- agent tools, run for real on the sample index ---------- */
function tool(t, a) {
  if (t === "search_files") { const n = search(a).rows.length; return n ? `${n} hit${n === 1 ? "" : "s"}` : "no hits"; }
  const kids = ROWS.filter(r => r.folder === a && r.ext !== "dir");
  if (t === "list_folder") return `${kids.length} item${kids.length === 1 ? "" : "s"}`;
  return `${kids.length} file${kids.length === 1 ? "" : "s"}, newest ${kids.reduce((m, r) => r.date > m ? r.date : m, "")}`;
}
const STOP = new Set("a an and any are as at be by can do does find for from have how i in is it its me many of on or show that the their there these this to was what where which who why with you newest latest".split(" "));
const norm = s => s.toLowerCase().replace(/[^a-z0-9- ]/g, "").trim();
function plan(text) {
  const P = ASK.find(a => norm(a.q) === norm(text));
  if (P) return P;
  const kw = norm(text).split(/\s+/).filter(w => w.length > 1 && !STOP.has(w)).map(w => w.length > 4 ? w.replace(/s$/, "") : w);
  const top = ROWS.filter(r => r.ext !== "dir").map(r => [kw.filter(w => r.hay.includes(w)), r]).filter(x => x[0].length)
    .sort((a, b) => b[0].length - a[0].length || (b[1].date > a[1].date ? 1 : -1)).slice(0, 3);
  const best = top.length ? top[0][0].join(" ") : "";
  return { steps: [["search_files", kw.join(" ")], ...(best && best !== kw.join(" ") ? [["search_files", best]] : [])],
    lead: top.length ? "The four sample questions have written answers. For your words, these files rank highest." : "Nothing in the sample index matches those words. Try a sample question.",
    cards: top.map(([, r]) => [IC[r.ext], "ok", r.name, r.date, r.path]) };
}
const card = ([ic, tone, t, d, p]) => { const r = p && byPath(p);
  return `<div class="ac ${tone}"><i class="ph ph-${ic}"></i><div><b>${esc(t)}</b><span>${esc(d)}</span>${r ? `<button class="lk mono" type="button" data-p="${esc(p)}">${esc(p)}</button>` : ""}</div></div>`; };
const step = ([t, a]) => `<li class="sp"><span class="spin"></span><code>${t}("${esc(a)}")</code><em></em></li>`;

/* ---------- the interactive app ---------- */
function mount(root) {
  root.innerHTML = `<div class="app">
    <div class="sbox"><label class="sin"><i class="ph ph-magnifying-glass"></i><input id="aq" type="search" autocomplete="off" spellcheck="false" placeholder="Search names and folders, or ask a question" aria-label="Search file and folder names, or type a question and press Ctrl+Enter"></label>
      <button class="ask" id="aAsk" type="button"><i class="ph ph-sparkle"></i>Ask AI</button></div>
    <div class="flt"><select id="aType" aria-label="Type"><option value="">All types</option><option value="pdf">PDF</option><option value="docx">Word</option><option value="xlsx">Excel</option><option value="msg">Email</option><option value="jpg,tif">Images</option><option value="dir">Folders</option></select>
      <select id="aYear" aria-label="Year modified"><option value="">Any year</option><option value="2026">2026</option><option value="2025">2025</option><option value="2024">2024</option><option value="old">2023 and older</option></select>
      <span class="st" id="aSt" aria-live="polite"></span></div>
    <div class="sugg" id="aSug">${ASK.map(a => `<button class="chip" type="button">${esc(a.q)}</button>`).join("")}</div>
    <div class="body"><div class="left"><section class="ans" id="aAns" hidden aria-live="polite"></section><ol class="res" id="aRes"></ol></div><aside class="pane" id="aPane"></aside></div>
  </div>`;
  const $ = s => root.querySelector(s), q = $("#aq"), res = $("#aRes"), pn = $("#aPane"), ans = $("#aAns");
  let list = [], words = [], cur = null, gen = 0, deb;
  const empty = () => { pn.classList.remove("open"); pn.innerHTML = `<div class="pe"><i class="ph ph-file-text"></i><span>Pick a result to see its text.</span></div>`; };
  function run(alt) {
    const s = (typeof alt === "string" ? alt : q.value).trim(), blank = !s && !$("#aType").value && !$("#aYear").value;
    ({ rows: list, words } = search(s, $("#aType").value, $("#aYear").value));
    if (blank) list = list.filter(r => r.ext !== "dir");
    $("#aSt").textContent = blank ? `Newest of ${FILES.length} sample files` : `${list.length} match${list.length === 1 ? "" : "es"}`;
    res.innerHTML = list.length ? list.slice(0, 40).map((r, i) => `<li class="r${cur === r ? " on" : ""}" data-i="${i}"><i class="ph ph-${IC[r.ext]} fi ${r.ext}"></i><div class="rn"><b>${hl(r.name, words)}</b><span class="mono">${hl(r.folder || r.share, words)}</span></div><span class="rd mono">${r.date}</span></li>`).join("")
      : `<li class="none">Nothing found. Every word has to appear in the name or the folder path.</li>`;
  }
  function open(r) {
    cur = r;
    res.querySelectorAll(".r").forEach(li => li.classList.toggle("on", list[+li.dataset.i] === r));
    pn.innerHTML = pane(r, true); pn.classList.add("open"); pn.scrollTop = 0;
    pn.querySelector(".x").onclick = () => { cur = null; empty(); res.querySelectorAll(".r.on").forEach(li => li.classList.remove("on")); };
  }
  async function ask(text) {
    text = (text || q.value).trim(); if (!text) { q.focus(); return; }
    const g = ++gen, P = plan(text); clearTimeout(deb);
    const hit = P.steps.filter(([t, a]) => t === "search_files" && search(a).rows.length).pop();
    run((hit || P.steps[0])[1]);
    ans.hidden = false;
    ans.innerHTML = `<div class="ah"><i class="ph ph-sparkle"></i><b>${esc(text)}</b><button class="x" type="button" aria-label="Close answer"><i class="ph ph-x"></i></button></div><ul class="stp"></ul><p class="lead"></p><div class="aw"></div>`;
    ans.querySelector(".x").onclick = () => { gen++; ans.hidden = true; };
    const stp = ans.querySelector(".stp");
    for (const s of P.steps) {
      stp.insertAdjacentHTML("beforeend", step(s)); await wait(600); if (g !== gen) return;
      const li = stp.lastElementChild; li.classList.add("done"); li.querySelector("em").textContent = tool(...s);
    }
    ans.querySelector(".lead").textContent = P.lead;
    for (const c of P.cards) { ans.querySelector(".aw").insertAdjacentHTML("beforeend", card(c)); await wait(220); if (g !== gen) return; }
  }
  res.onclick = e => { const li = e.target.closest(".r"); if (li) open(list[+li.dataset.i]); };
  ans.onclick = e => { const b = e.target.closest(".lk"); if (b) open(byPath(b.dataset.p)); };
  $("#aSug").onclick = e => { const b = e.target.closest(".chip"); if (b) { q.value = b.textContent; ask(b.textContent); } };
  q.oninput = () => { clearTimeout(deb); deb = setTimeout(run, 60); };
  q.onkeydown = e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ask(); } else if (e.key === "Enter" && list[0]) open(list[0]); };
  $("#aType").onchange = $("#aYear").onchange = run;
  $("#aAsk").onclick = () => ask();
  empty(); run(); q.focus({ preventScroll: true });
}

window.SEApp = { ROWS, byPath, search, extract, md, pane, tool, card, step, hl, IC, esc, mount };
})();
