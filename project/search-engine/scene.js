/* Search engine demo: search as you type, preview, and the search agent, over an invented index (data.js).
   The real system indexes 11.4M files; this page runs the same ideas on a few hundred made-up ones. */
(() => {
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const wait = ms => new Promise(r => setTimeout(r, ms));
const q = $("#q"), res = $("#res"), pane = $("#pane"), ans = $("#ans"), status = $("#status"), more = $("#more");
const html = document.documentElement;

/* ---------- index: the files plus every folder above them ---------- */
const ROWS = FILES.map(([share, folder, name, ext, date, size]) => ({ share, folder, name, ext, date, size }));
const dirs = new Map();
for (const f of ROWS) {
  const parts = f.folder.split("/");
  for (let i = 1; i <= parts.length; i++) {
    const p = parts.slice(0, i).join("/"), k = f.share + "|" + p;
    const d = dirs.get(k) || { share: f.share, folder: parts.slice(0, i - 1).join("/"), name: parts[i - 1], ext: "dir", date: "", size: 0, n: 0 };
    d.n++; d.size += f.size; if (f.date > d.date) d.date = f.date;
    dirs.set(k, d);
  }
}
ROWS.push(...dirs.values());
ROWS.forEach(r => { r.path = r.folder ? r.folder + "/" + r.name : r.name; r.hay = (r.share + " " + r.path).toLowerCase(); r.low = r.name.toLowerCase(); });
const byPath = p => ROWS.find(r => r.path === p);

/* ---------- search ---------- */
// Words must all match, in the name or the folder path. Also: "exact phrase" ext:pdf type:dir after:2024 before:2025-06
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

/* ---------- results ---------- */
const IC = { pdf: "file-pdf", docx: "file-doc", xlsx: "file-xls", pptx: "file-ppt", msg: "envelope-simple", jpg: "file-image", tif: "file-image", dat: "file", zip: "file-zip", dir: "folder" };
const KIND = { pdf: "PDF", docx: "Word", xlsx: "Excel", pptx: "PowerPoint", msg: "Email", jpg: "Image", tif: "Image", dat: "Instrument export", zip: "Archive", dir: "Folder" };
const size = n => n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + " KB" : n < 1e9 ? (n / 1e6).toFixed(1) + " MB" : (n / 1e9).toFixed(2) + " GB";
const hl = (t, words) => { let s = esc(t); for (const w of words) if (w.length > 1) s = s.replace(new RegExp("(" + esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); return s; };
let list = [], words = [], shown = 0, sel = -1, cur = null;
const PAGE = 30;
function run(alt) {
  const s = (typeof alt === "string" ? alt : q.value).trim(), t0 = performance.now();
  const empty = !s && !$("#fType").value && !$("#fYear").value;
  ({ rows: list, words } = search(s, $("#fType").value, $("#fYear").value));
  if (empty) list = list.filter(r => r.ext !== "dir");
  const ms = performance.now() - t0;
  status.innerHTML = empty ? `Newest files · <b>${FILES.length}</b> in the sample index`
    : `<b>${list.length.toLocaleString("en-US")}</b> match${list.length === 1 ? "" : "es"}${typeof alt === "string" ? ` for <b>${esc(s)}</b>` : ""} · ${ms < 1 ? ms.toFixed(2) : ms.toFixed(1)} ms`;
  shown = 0; sel = -1; res.innerHTML = "";
  if (!list.length) res.innerHTML = `<li class="none"><i class="ph ph-magnifying-glass"></i><b>Nothing found.</b><span>Every word has to appear in the name or the folder path. Try fewer words.</span></li>`;
  page();
}
function page() {
  const part = list.slice(shown, shown + PAGE);
  res.insertAdjacentHTML("beforeend", part.map((r, i) => `<li class="r${cur === r ? " on" : ""}" data-i="${shown + i}" tabindex="-1">
    <i class="ph ph-${IC[r.ext]} fi ${r.ext}"></i>
    <div class="rn"><b>${hl(r.name, words)}</b><span class="mono">${esc(r.share)} › ${hl(r.folder || "/", words)}</span></div>
    <span class="rm mono">${r.ext === "dir" ? r.n + " files" : size(r.size)} · ${r.date}</span>
    <button class="cp" type="button" aria-label="Copy path"><i class="ph ph-copy"></i><span>Copy</span></button></li>`).join(""));
  shown += part.length;
  more.hidden = shown >= list.length;
}
res.addEventListener("click", e => {
  const li = e.target.closest(".r"); if (!li) return;
  const r = list[+li.dataset.i];
  if (e.target.closest(".cp")) return copy(r);
  open(r); sel = +li.dataset.i;
});
more.onclick = page;
function mark(i) {
  sel = Math.max(0, Math.min(i, shown - 1));
  const li = res.querySelector(`.r[data-i="${sel}"]`);
  res.querySelectorAll(".r.kb").forEach(x => x.classList.remove("kb"));
  if (li) { li.classList.add("kb"); li.scrollIntoView({ block: "nearest" }); }
}

/* ---------- copy ---------- */
let tt;
function copy(r) {
  const p = r.share + "/" + r.path;
  (navigator.clipboard ? navigator.clipboard.writeText(p) : Promise.reject()).catch(() => {
    const t = document.createElement("textarea"); t.value = p; document.body.appendChild(t); t.select();
    try { document.execCommand("copy"); } catch (_) {} t.remove();
  });
  const el = $("#toast"); el.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("on"), 1400);
}

/* ---------- preview: invented extracted text ---------- */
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
function techTable(r, n, cols, row) {
  return `| ${cols.join(" | ")} |\n|${cols.map(() => "---").join("|")}|\n` + Array.from({ length: n }, (_, i) => "| " + row(i).join(" | ") + " |").join("\n");
}
function extract(r) {
  const n = r.name, y = r.date.slice(0, 4);
  const m = /^SOP-([A-Z]+-\d+) (.+?) v(\d+)( SIGNED| DRAFT)?\./.exec(n);
  if (/^SOP-.* Training Slides/.test(n)) {
    const c = /^SOP-([A-Z]+-\d+)/.exec(n)[1];
    return ["Built-in text", `# Training: SOP-${c}\n\n## Slide 1. Why this SOP exists\nIt sets out ${PURPOSE[c]}.\n\n## Slide 2. What changed in this version\n- Clearer roles\n- Updated form references\n\n## Slide 3. Quiz\nFive questions. Pass mark 80%.`];
  }
  if (m) {
    const [, c, t, v, k] = m, sig = k === " SIGNED", dr = k === " DRAFT";
    return [sig ? "Local vision model" : "Built-in text", `# SOP-${c} ${t}\n\nVersion ${v} · ${dr ? "DRAFT, not approved" : "Effective " + r.date}\n\n## 1. Purpose\nThis SOP describes ${PURPOSE[c]}.\n\n## 2. Scope\nAll staff who work on image sets, from intake to the locked result.\n\n## 3. Responsibilities\n- QA lead: approves this SOP and checks it is followed\n- Team lead: trains staff on each new version\n- Staff: follow the current approved version only\n\n## 4. Approval\n` +
      (dr ? "Pending. Not signed." : `| Role | Signed |\n|---|---|\n| QA lead | ${r.date} |\n| Team lead | ${r.date} |` + (sig ? "\n\nSignatures and the APPROVED stamp were read from the scan." : ""))];
  }
  if (/^FRM-/.test(n)) {
    const scan = /scan/.test(n);
    return [scan ? "Local vision model" : "Built-in text", `# ${n.replace(/\.\w+$/, "")}\n\n| Field | ${scan ? "Entry" : "Instructions"} |\n|---|---|\n| Study | ${scan ? "Study-" + pick(n, ["A", "C", "E"]) : "Study letter"} |\n| Set number | ${scan ? "Set 0" + (hash(n) % 900 + 100) : "Four digits"} |\n| Checked by | ${scan ? "Tech-0" + (hash(n) % 9 + 1) : "Tech ID"} |\n| Date | ${scan ? r.date : "YYYY-MM-DD"} |\n| All steps done | ${scan ? "Yes" : "Tick each step"} |` + (scan ? "\n\nHandwriting read from the scan." : "")];
  }
  if (/Training Log/.test(n)) return [r.ext === "pdf" ? "Built-in text" : "Built-in text", `# Grader Training Log ${n.match(/\d{4}/)[0]}\n\n` + techTable(r, 5, ["Tech", "Module", "Date", "Result"], i => ["Tech-0" + ((hash(n) + i * 3) % 9 + 1), pick(n + i, ["SOP-GRD-014", "Second read", "Image intake", "Grading quiz"]), `${n.match(/\d{4}/)[0]}-${String(i * 2 + 1).padStart(2, "0")}-1${i}`, pick(n + i, ["Passed", "Passed", "Passed", "Retake booked"], 3)])];
  if (/Calibration Certificate/.test(n)) return [+y < 2024 ? "Tesseract OCR" : "Built-in text", `# Calibration Certificate\n\nInstrument: ${n.split(" ")[0]}\nDate of calibration: ${r.date}\nResult: Within limits\nNext due: ${+y + 1}${r.date.slice(4)}\n\nCertificate issued by the service provider.` + (+y < 2024 ? "\n\nOld scan, no text layer: read with Tesseract OCR." : "")];
  if (/Service Log/.test(n)) return ["Built-in text", `# ${n.replace(".xlsx", "")}\n\n` + techTable(r, 4, ["Date", "Work", "By"], i => [`2026-0${i * 2 + 1}-1${i}`, pick(n + i, ["Lamp check", "Cleaning", "Software update", "Focus test"]), "Service provider"])];
  if (/Grade Sheet/.test(n)) return ["Built-in text", `# ${n.replace(".xlsx", "")}\n\n` + techTable(r, 5, ["Set", "Grader 1", "Grader 2", "Agree"], i => ["Set 0" + (hash(n + i) % 900 + 100), "Grade " + (hash(n + i) % 4 + 1), "Grade " + (hash(n + i + "x") % 4 + 1), hash(n + i) % 4 === hash(n + i + "x") % 4 ? "Yes" : "To adjudicate"])];
  if (/Second Grader Review|Adjudication/.test(n)) return ["Built-in text", `# ${n.replace(/\.\w+$/, "")}\n\nSets checked: ${hash(n) % 40 + 20}\nAgreement: ${hash(n) % 8 + 90}%\n\n## Findings\n- Two sets sent to adjudication\n- No change to the grading rules needed`];
  if (/Grading Plan|Imaging Manual|Data Transfer Plan/.test(n)) return ["Built-in text", `# ${n.replace(/\.\w+$/, "")}\n\n## 1. Scope\nWhat this study sends, how often and in what format.\n\n## 2. Steps\n- Sets arrive through the upload portal\n- Intake checks them against FRM-IMG-030\n- Grading follows SOP-GRD-014`];
  if (r.ext === "msg") return ["Built-in text", `From: Study coordinator\nTo: Image intake\nSubject: ${n.replace(".msg", "")}\nSent: ${r.date}\n\nHello, one set failed to upload twice. Can you check whether it arrived before we send it again?\n\nThanks`];
  if (/^Audit|Document Request/.test(n)) return ["Built-in text", `# ${r.folder.split("/").pop()}: ${n.replace(/( SIGNED)?\.\w+$/, "")}\n\n## Areas\n- Document control\n- Training records\n- Image grading\n\n## Open items\n- Signed copies of current SOPs\n- Training logs for the last two years`];
  if (/^DEV-|^CAPA-/.test(n)) return ["Built-in text", `# ${n.replace(".pdf", "")}\n\nOpened: ${r.date}\nStatus: Closed\n\n## What happened\n${n.replace(/^\S+ /, "").replace(/\.\w+$/, "").replace("Response", "Corrective action plan")}.\n\n## Action\nRetrained the team and updated the checklist.`];
  if (/Minutes|Agenda/.test(n)) return ["Built-in text", `# ${n.replace(".docx", "")}\n\n## Attendees\nQA lead, team leads\n\n## Items\n1. Open deviations\n2. SOP reviews due\n3. Audit prep`];
  if (/Document List|Copy Register/.test(n)) return ["Built-in text", `# ${n.replace(".xlsx", "")}\n\n` + techTable(r, 4, ["Code", "Title", "Version", "Status"], i => [["SOP-GRD-014", "SOP-IMG-007", "SOP-DOC-002", "SOP-CAL-011"][i], ["Image Grading", "Image Intake", "Document Control", "Instrument Calibration"][i], "v" + [6, 5, 9, 6][i], "Approved"])];
  if (/Training Record|Grading Certificate/.test(n)) return ["Built-in text", `# ${n.replace(".pdf", "")}\n\nCompleted: ${r.date}\nModules: SOP-GRD-014, second read, grading quiz\nResult: Certified`];
  if (r.ext === "pptx") return ["Built-in text", `# New grader onboarding\n\n## Slide 1. Your first week\n## Slide 2. The SOPs you need\n## Slide 3. Who to ask`];
  return ["Built-in text", `# ${n.replace(/\.\w+$/, "")}\n\n${pick(n, ["Contents listed by section.", "Summary page and appendix.", "Quick reference, one page."])}`];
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
    if (/^(- |\d\. )/.test(l)) { if (tb) flush(); (ul = ul || []).push(`<li>${esc(l.replace(/^(- |\d\. )/, ""))}</li>`); continue; }
    flush();
    if (!l) continue;
    out.push(l.startsWith("## ") ? `<h4>${esc(l.slice(3))}</h4>` : l.startsWith("# ") ? `<h3>${esc(l.slice(2))}</h3>` : `<p>${esc(l)}</p>`);
  }
  flush();
  return out.join("");
}
function empty() {
  pane.classList.remove("open");
  pane.innerHTML = `<div class="pe"><i class="ph ph-file-text"></i><b>Pick a result</b><span>Its path, details and the text the parser pulled out of it show here.</span></div>`;
}
function open(r) {
  cur = r;
  res.querySelectorAll(".r").forEach(li => li.classList.toggle("on", list[+li.dataset.i] === r));
  const txt = !["jpg", "tif", "dat", "zip", "dir"].includes(r.ext);
  const [route, body] = txt ? extract(r) : [];
  pane.innerHTML = `<div class="phh"><i class="ph ph-${IC[r.ext]} fi ${r.ext}"></i><b>${esc(r.name)}</b><button class="x" type="button" aria-label="Close preview"><i class="ph ph-x"></i></button></div>
    <div class="pth mono">${esc(r.share)}/${esc(r.path)}</div>
    <div class="pa"><button class="pill cp2" type="button"><i class="ph ph-copy"></i>Copy path</button>${r.folder ? `<button class="pill up" type="button"><i class="ph ph-folder-open"></i>Open folder</button>` : ""}</div>
    <dl class="meta"><dt>Kind</dt><dd>${KIND[r.ext]}</dd><dt>Modified</dt><dd class="mono">${r.date}</dd><dt>Size</dt><dd class="mono">${size(r.size)}${r.ext === "dir" ? " in " + r.n + " files" : ""}</dd>
      <dt>Indexed in</dt><dd><span class="tag">A · name and path</span>${txt ? `<span class="tag">B · full text</span>` : ""}</dd></dl>
    ${txt ? `<div class="xt"><div class="xh"><span>Extracted text</span><span class="route${route === "Built-in text" ? "" : " hot"}"><i class="ph ph-${route === "Built-in text" ? "text-t" : route === "Tesseract OCR" ? "scan" : "eye"}"></i>${route}</span></div><div class="xb">${md(body)}</div></div>`
      : `<div class="nt">${r.ext === "jpg" || r.ext === "tif" ? `<div class="thumb"><i class="ph ph-image"></i></div>` : ""}<p>${r.ext === "dir" ? "A folder. Search finds it by name like any file." : "No text to read. Layer A still finds it by name, folder, date and type."}</p></div>`}`;
  pane.querySelector(".cp2").onclick = () => copy(r);
  pane.querySelector(".x").onclick = () => { cur = null; empty(); res.querySelectorAll(".r.on").forEach(li => li.classList.remove("on")); };
  const up = pane.querySelector(".up");
  if (up) up.onclick = () => { q.value = `"${r.folder}"`; $("#fType").value = ""; $("#fYear").value = ""; run(); };
  pane.classList.add("open");
  pane.scrollTop = 0;
}

/* ---------- Ask AI ---------- */
const STOP = new Set("a an and any are as at be by can do does find for from have how i in is it its me many of on or show that the their there these this to was what where which who why with you newest latest".split(" "));
let gen = 0;
const tool = (t, a) => {
  if (t === "search_files") { const n = search(a).rows.length; return n ? `${n} hit${n === 1 ? "" : "s"}` : "no hits"; }
  const kids = ROWS.filter(r => r.folder === a && r.ext !== "dir");
  if (t === "list_folder") return `${kids.length} item${kids.length === 1 ? "" : "s"}`;
  const nw = kids.reduce((m, r) => r.date > m ? r.date : m, "");
  return `${kids.length} file${kids.length === 1 ? "" : "s"}, newest ${nw}`;
};
async function ask(text) {
  text = (text || q.value).trim();
  if (!text) { q.focus(); return; }
  const g = ++gen, fast = html.classList.contains("pv");
  const norm = s => s.toLowerCase().replace(/[^a-z0-9- ]/g, "").trim();
  let P = ASK.find(a => norm(a.q) === norm(text));
  if (!P) { // free question: rank files by how many of its words they contain, then show the best
    const kw = norm(text).split(/\s+/).filter(w => w.length > 1 && !STOP.has(w)).map(w => w.length > 4 ? w.replace(/s$/, "") : w);
    const top = ROWS.filter(r => r.ext !== "dir").map(r => [kw.filter(w => r.hay.includes(w)), r]).filter(x => x[0].length)
      .sort((a, b) => b[0].length - a[0].length || (b[1].date > a[1].date ? 1 : -1)).slice(0, 3);
    const best = top.length ? top[0][0].join(" ") : "";
    P = { steps: [["search_files", kw.join(" ")], ...(best && best !== kw.join(" ") ? [["search_files", best]] : [])],
      lead: top.length ? "This demo has written answers for the four sample questions. For your words, these files rank highest." : "Nothing in the sample index matches those words. Try one of the sample questions.",
      cards: top.map(([, r]) => [IC[r.ext], "ok", r.name, r.date, r.path]) };
  }
  clearTimeout(deb);
  const hit = P.steps.filter(([t, a]) => t === "search_files" && search(a).rows.length).pop();
  run((hit || P.steps[0])[1]);
  ans.hidden = false;
  ans.innerHTML = `<div class="ah"><span><i class="ph ph-sparkle"></i>AI answer</span><em class="mono">local model</em><button class="x" type="button" aria-label="Close answer"><i class="ph ph-x"></i></button></div>
    <p class="aq">${esc(text)}</p><ul class="stp"></ul><div class="lead"></div><div class="aw"></div>`;
  ans.querySelector(".x").onclick = () => { gen++; ans.hidden = true; };
  const stp = ans.querySelector(".stp");
  for (const [t, a] of P.steps) {
    stp.insertAdjacentHTML("beforeend", `<li class="sp"><span class="spin"></span><code>${t}("${esc(a)}")</code><em></em></li>`);
    await wait(fast ? 300 : 650); if (g !== gen) return;
    const li = stp.lastElementChild; li.classList.add("done"); li.querySelector("em").textContent = tool(t, a);
  }
  const lead = ans.querySelector(".lead"), ws = P.lead.split(" ");
  for (let i = 1; i <= ws.length; i++) { lead.textContent = ws.slice(0, i).join(" "); await wait(28); if (g !== gen) return; }
  const aw = ans.querySelector(".aw");
  for (const [ic, tone, t, d, p] of P.cards) {
    const r = p && byPath(p);
    aw.insertAdjacentHTML("beforeend", `<div class="ac ${tone}"><i class="ph ph-${ic}"></i><div><b>${esc(t)}</b><span>${esc(d)}</span>${r ? `<button class="lk mono" type="button" data-p="${esc(p)}">${esc(r.share)}/${esc(p)}</button>` : ""}</div></div>`);
    await wait(fast ? 120 : 260); if (g !== gen) return;
  }
}
ans.addEventListener("click", e => { const b = e.target.closest(".lk"); if (b) open(byPath(b.dataset.p)); });

/* ---------- about ---------- */
const A = ABOUT;
$("#vAbout").innerHTML = `<div class="ab">
  <p class="kick">About this demo</p>
  <h1>Where's the signed copy?</h1>
  <p class="sub">Before an audit, a QA lead needs the newest approved SOP and the copy with real signatures. They sit somewhere in 11.4 million files. This engine finds them in milliseconds, and its agent says which one is current.</p>
  <div class="note"><i class="ph ph-info"></i>This page runs on ${FILES.length} invented files. The numbers below come from the real system.</div>
  <div class="stats">${A.scale.map(([b, s]) => `<div class="sc"><b>${b}</b><span>${s}</span></div>`).join("")}</div>
  <h2>Three layers, each where it pays</h2>
  <div class="lys">${A.layers.map(([k, t, d]) => `<div class="ly"><span class="lk2">${k}</span><div><b>${t}</b><span>${d}</span></div></div>`).join("")}</div>
  <div class="two">
    <div><h2>Parsing</h2><ol class="rt">${A.routes.map(r => `<li>${r}</li>`).join("")}</ol><div class="big"><b>96%</b><span>word F1 on an 82-file ground truth</span></div></div>
    <div><h2>Speed</h2><div class="big"><b>56 ms</b><span>median search over 11.4M rows</span></div><div class="big"><b>3.2 GB</b><span>name index, built in 137 s</span></div></div>
  </div>
  <h2>Tested on 150 questions</h2>
  <div class="stats t3">${A.test.map(([k, v, d]) => `<div class="sc"><span class="k">${k}</span><b>${v}</b><span>${d}</span></div>`).join("")}</div>
  <div class="loc"><i class="ph ph-lock-key"></i><div><b>Local models only. Nothing leaves the building.</b><span>Search, parsing, embeddings and the agent all run on our own machines. No cloud models.</span></div></div>
</div>`;
function view(v) {
  $("#vSearch").classList.toggle("on", v === "search");
  $("#vAbout").classList.toggle("on", v === "about");
  document.querySelectorAll(".side [data-view]").forEach(b => b.classList.toggle("on", b.dataset.view === v));
  $("#crumb").textContent = v === "about" ? "About" : "Search";
  $("#aboutBtn").classList.toggle("on", v === "about");
  if (v === "search") q.focus({ preventScroll: true });
}
document.querySelectorAll(".side [data-view]").forEach(b => b.onclick = () => view(b.dataset.view));
$("#aboutBtn").onclick = () => view($("#vAbout").classList.contains("on") ? "search" : "about");

/* ---------- wiring ---------- */
const TRY = ["grad", "SOP-GRD-014", "signed ext:pdf after:2025", "training log", "calibration", "type:dir audit"];
$("#qChips").innerHTML = TRY.map(t => `<button class="chip mono" type="button">${esc(t)}</button>`).join("");
$("#aChips").innerHTML = ASK.map(a => `<button class="chip" type="button">${esc(a.q)}</button>`).join("");
$("#qChips").onclick = e => { const b = e.target.closest(".chip"); if (b) { q.value = b.textContent; run(); q.focus(); } };
$("#aChips").onclick = e => { const b = e.target.closest(".chip"); if (b) { q.value = b.textContent; ask(b.textContent); } };
let deb;
q.addEventListener("input", () => { clearTimeout(deb); deb = setTimeout(run, 60); });
$("#fType").onchange = $("#fYear").onchange = run;
$("#askBtn").onclick = () => ask();
q.addEventListener("keydown", e => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ask(); }
  else if (e.key === "ArrowDown") { e.preventDefault(); mark(sel + 1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); mark(sel - 1); }
  else if (e.key === "Enter" && sel >= 0) { e.preventDefault(); open(list[sel]); }
});
addEventListener("keydown", e => {
  if (e.key === "/" && document.activeElement !== q) { e.preventDefault(); view("search"); q.focus(); }
  if (e.key === "Escape" && pane.classList.contains("open") && innerWidth < 760) pane.querySelector(".x").click();
});

empty();
run();

/* ---------- preview loop for iframes on the home page ---------- */
const PREVIEW = /[?&]preview\b/.test(location.search) || window.self !== window.top;
if (PREVIEW) {
  html.classList.add("pv");
  (async function loop() {
    for (;;) {
      q.value = ""; cur = null; empty(); ans.hidden = true; run();
      await wait(900);
      for (const ch of "grading signed") { q.value += ch; run(); await wait(110); }
      await wait(700);
      open(byPath("QA/SOPs/Approved/SOP-GRD-014/SOP-GRD-014 Image Grading v6 SIGNED.pdf"));
      await wait(5200);
    }
  })();
} else { // shareable state: ?q=words  ?ask=1..4  ?open=1 (first result)  ?about
  const u = new URLSearchParams(location.search);
  if (u.has("q")) { q.value = u.get("q"); run(); }
  if (u.has("open") && list.length) open(list[0]);
  const n = +u.get("ask");
  if (ASK[n - 1]) { q.value = ASK[n - 1].q; ask(ASK[n - 1].q); }
  if (u.has("about")) view("about"); else q.focus({ preventScroll: true });
}
})();
