/* Inspection prep, "Try it yourself": the interactive mode on sample data, mounted inside the film's window.
   Same Auditor-role behaviour as the film: numbered findings with what the document says, what the rule requires, gap or not, and the source.
   Everything lives in memory; leaving and coming back starts over. */
window.IPApp = { mount(root, onBack) {
const D = window.IP;
const $ = (s, r = root) => r.querySelector(s);
const $$ = (s, r = root) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const wait = ms => new Promise(r => setTimeout(r, ms));
const AREA = Object.fromEntries(D.areas.map(([k, n, ic, run]) => [k, { n, ic, run }]));
const STATUS = { current: "Current", expired: "Expired", unsigned: "Unsigned", missing: "Missing", fixed: "Filed" };

root.innerHTML = `<div class="tw"><header class="top"><span class="wm"><span class="lg"><i class="ph ph-seal-check"></i></span>QMS<em>/ Inspection prep</em></span>
  <span class="flex"></span><span class="tag-demo">Sample data</span><span class="due mono"><i class="ph ph-clock-countdown"></i>Inspection Mar 8</span>
  <button class="btn" id="back"><i class="ph ph-arrow-left"></i>Back to the demo</button></header>
<div class="app"><nav class="side" aria-label="Inspection prep">
  <button data-v="overview"><i class="ph ph-squares-four"></i>Overview</button>
  <button data-v="folder"><i class="ph ph-folder-open"></i>Inspection folder</button>
  <button data-v="gap"><i class="ph ph-magnifying-glass"></i>Gap check</button>
  <button data-v="findings"><i class="ph ph-list-checks"></i>Findings<b class="cnt" id="fcnt" hidden></b></button>
  <button data-v="binder"><i class="ph ph-books"></i>Binder</button>
</nav><main class="main" id="main"></main></div><div class="toast" id="toast" role="status" aria-live="polite"></div></div>`;
const main = $("#main");

/* ---------- state ---------- */
const S = {
  view: "overview", sop: 0, phase: "", results: {}, findings: [],
  fArea: "all", fStatus: "open", dArea: "all", dStatus: "all", q: "", sheet: false,
};
const docs = Object.fromEntries(D.docs.map(([code, title, area, rev, status]) => [code, { code, title, area, rev, status }]));
const bad = d => d.status !== "current" && d.status !== "fixed";
const openOn = code => S.findings.find(f => f.open && f.doc === code);
function ready(area) {
  const list = Object.values(docs).filter(d => d.area === area);
  return [list.filter(d => !bad(d) && !openOn(d.code)).length, list.length];
}
const fid = f => "F-" + String(f.n).padStart(2, "0");
const pill = s => `<span class="pill st-${s}">${STATUS[s]}</span>`;
const openCount = () => S.findings.filter(f => f.open).length;

/* ---------- pieces ---------- */
const readiness = () => `<div class="panel"><div class="ph2"><b>Readiness per area</b><span>Documents on file with no open finding</span></div>
  ${D.areas.map(([k, n]) => { const [p, t] = ready(k); return `<div class="arr"><span>${esc(n)}</span><div class="bar"><i class="${p === t ? "full" : ""}" style="width:${p / t * 100}%"></i></div><b class="mono">${p} of ${t}</b></div>`; }).join("")}</div>`;
const head = (h, sub, right = "") => `<div class="vh"><div><h2>${h}</h2><p class="sub">${sub}</p></div>${right}</div>`;

/* ---------- views ---------- */
const V = {};
V.overview = () => {
  const all = Object.values(docs), n = s => all.filter(d => d.status === s).length;
  return `<div class="ov"><div>
    <p class="kick">Inspection notice</p><h1>The inspector arrives Monday.</h1>
    <div class="mail"><div class="mh"><i class="ph ph-envelope-simple"></i><b>Inspection notice</b><span class="mono">${D.notice.sent}</span></div>
      <div class="ms">${esc(D.notice.subj)}</div>
      <div class="mr"><span>Starts</span><b class="mono">${D.notice.start}</b></div>
      <div class="mr"><span>Scope</span><div class="chips">${D.notice.scope.map(s => `<span class="chip">${esc(s)}</span>`).join("")}</div></div></div>
    <div class="cd"><b>4</b><span>days to show that every record is complete, signed and on file.</span></div>
    <div class="acts"><button class="btn pri" data-go="gap"><i class="ph ph-magnifying-glass"></i>Run a gap check</button><button class="btn" data-go="folder">Open the folder</button></div>
  </div><div>
    <div class="stats">
      <button class="stat" data-go="folder" data-st="all"><b>${all.length}</b><span>documents</span></button>
      <button class="stat" data-go="folder" data-st="expired"><b class="c-amber">${n("expired")}</b><span>expired</span></button>
      <button class="stat" data-go="folder" data-st="unsigned"><b class="c-amber">${n("unsigned")}</b><span>unsigned</span></button>
      <button class="stat" data-go="folder" data-st="missing"><b class="c-red">${n("missing")}</b><span>missing</span></button>
      <button class="stat" data-go="findings"><b>${openCount()}</b><span>open findings</span></button>
    </div>${readiness()}</div></div>`;
};
V.folder = () => {
  const match = (d, s) => (S.dArea === "all" || d.area === S.dArea) && (s === "all" || d.status === s);
  const list = Object.values(docs).filter(d => match(d, S.dStatus) && (!S.q || (d.code + " " + d.title).toLowerCase().includes(S.q.toLowerCase())));
  const cnt = s => Object.values(docs).filter(d => match(d, s)).length;
  return head("Inspection folder", `${D.docs.length} documents in ${D.areas.length} areas. Priority files (SOPs, training, deviations, CAPA) are read first, then the rest in batches.`)
  + `<div class="tools"><label class="search"><i class="ph ph-magnifying-glass"></i><input id="q" type="search" placeholder="Search code or title" value="${esc(S.q)}" aria-label="Search documents"></label>
     <select id="darea" aria-label="Area"><option value="all">All areas</option>${D.areas.map(([k, n]) => `<option value="${k}"${S.dArea === k ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>
     <div class="sgm">${["all", "current", "expired", "unsigned", "missing"].map(s => `<button data-ds="${s}" class="${S.dStatus === s ? "on" : ""}">${s === "all" ? "All" : STATUS[s]} <span class="mono">${cnt(s)}</span></button>`).join("")}</div></div>
  <div class="tbl dt"><div class="tr th"><span>Code</span><span>Title</span><span>Area</span><span>Rev or date</span><span>Read in</span><span>Status</span></div>
  ${list.map(d => { const f = openOn(d.code); return `<div class="tr${bad(d) ? " warn" : ""}"><span class="mono code">${esc(d.code)}</span><span class="ttl">${esc(d.title)}${f ? ` <button class="fl mono" data-go="findings">${fid(f)}</button>` : ""}</span><span class="ar2">${esc(AREA[d.area].n)}</span><span class="mono dim">${esc(d.rev || "Not on file")}</span><span class="dim rd">${AREA[d.area].run === 1 ? "Run 1" : "Batches"}</span><span>${pill(d.status)}</span></div>`; }).join("") || `<div class="empty">No documents match.</div>`}</div>`;
};
const card = (c, i) => `<div class="fd${c.gap ? "" : " ok"}"><b class="no mono">${i + 1}</b>
  <div><span class="lbl">The document says</span><p>${esc(c.says)}</p></div>
  <div><span class="lbl">The rule requires</span><p class="rq">${esc(c.req)}</p></div>
  <div class="gp"><span class="pill ${c.gap ? "g-yes" : "g-no"}">${c.gap ? "Gap" : "No gap"}</span>${c.missing ? `<span class="pill g-miss">Missing document</span>` : ""}</div>
  <div class="src mono"><i class="ph ph-file-text"></i>${esc(c.src)}</div></div>`;
V.gap = () => {
  const sop = D.sops[S.sop], r = S.results[sop.code] || 0, busy = !!S.phase, mine = S.phase && S.phase.code === sop.code;
  const inScope = Object.values(docs).filter(d => sop.scope.includes(d.area)).length, gaps = sop.checks.filter(c => c.gap).length;
  const st = mine ? (S.phase.step === "read" ? `<span class="spin"></span>Reading ${inScope} documents in scope` : `<span class="spin"></span>Writing numbered findings`)
    : r ? `<i class="ph ph-check-circle c-green"></i>${sop.checks.length} checks · ${gaps} gaps, added to <button class="lnk" data-go="findings">Findings</button>` : `<span class="dim">Not run yet. ${inScope} documents in scope.</span>`;
  return head("Gap check", "Pick an SOP. The Auditor role checks the documents in its scope and writes numbered findings. A missing document is a finding too.")
  + `<div class="sops" role="radiogroup" aria-label="SOP to check against">${D.sops.map((s, i) => `<button role="radio" aria-checked="${i === S.sop}" class="sop${i === S.sop ? " on" : ""}" data-sop="${i}"${busy ? " disabled" : ""}>
      <span class="mono">${s.code}</span><b>${esc(s.title)}</b><span class="dim">${s.scope.map(a => AREA[a].n).join(", ")}</span></button>`).join("")}</div>
  <div class="qbar"><span class="role"><i class="ph ph-shield-check"></i>Auditor</span><span class="qt">${esc(sop.ask)}</span>
    <button class="btn pri" id="run"${busy ? " disabled" : ""}>${busy ? "Running" : r ? "Run again" : "Run gap check"}</button></div>
  <div class="gst">${st}</div>
  <div class="fl2" id="fl2">${sop.checks.slice(0, r).map(card).join("")}</div>`;
};
V.findings = () => {
  const match = (f, s) => (S.fArea === "all" || f.area === S.fArea) && (s === "all" || (s === "open") === f.open);
  const list = S.findings.filter(f => match(f, S.fStatus)), n = s => S.findings.filter(f => match(f, s)).length;
  return head("Findings", "Give each finding an owner and a due date. Close it when the fix is on file, and the readiness per area updates.")
  + `<div class="fg2"><div><div class="tools"><select id="farea" aria-label="Area"><option value="all">All areas</option>${D.areas.map(([k, nm]) => `<option value="${k}"${S.fArea === k ? " selected" : ""}>${esc(nm)}</option>`).join("")}</select>
    <div class="sgm">${[["open", "Open"], ["closed", "Closed"], ["all", "All"]].map(([k, t]) => `<button data-fs="${k}" class="${S.fStatus === k ? "on" : ""}">${t} <span class="mono">${n(k)}</span></button>`).join("")}</div></div>
  ${!S.findings.length ? `<div class="empty big"><i class="ph ph-magnifying-glass"></i><b>No findings yet.</b><span>Run a gap check against an SOP to find them.</span><button class="btn pri" data-go="gap">Run a gap check</button></div>`
  : `<div class="tbl ft2"><div class="tr th"><span>#</span><span>Finding</span><span>Owner</span><span>Due</span><span></span></div>
    ${list.map(f => `<div class="tr${f.open ? "" : " done"}" data-f="${f.n}"><span class="mono code">${fid(f)}</span>
      <span class="ttl"><span class="txt">${esc(f.says)}</span><span class="meta"><span class="mono">${esc(f.doc)}</span> · ${esc(AREA[f.area].n)} · <span class="mono">${esc(f.sop)}</span></span></span>
      <span class="c-own"><select class="own" aria-label="Owner for ${fid(f)}"${f.open ? "" : " disabled"}><option value="">Assign</option>${D.owners.map(o => `<option${f.owner === o ? " selected" : ""}>${o}</option>`).join("")}</select></span>
      <span class="c-due"><input class="due2 mono" type="date" aria-label="Due date for ${fid(f)}" min="${D.today}" max="2027-03-07" value="${f.due}"${f.open ? "" : " disabled"}></span>
      <span class="c-act"><button class="btn sm${f.open ? "" : " ghost"} tog">${f.open ? "Close" : "Reopen"}</button></span></div>`).join("") || `<div class="empty">No ${S.fStatus === "all" ? "" : S.fStatus + " "}findings here.</div>`}</div>`}
  </div>${readiness()}</div>`;
};
function sheet() {
  const open = S.findings.filter(f => f.open);
  return `<div class="sheet" id="sheet"><div class="shh"><div><b>Inspection binder index</b><span>Imaging reading center · FDA inspection, ${D.notice.start}</span></div><span class="mono dim">Sample data · ${D.today}</span></div>
  ${D.areas.map(([k, n], i) => { const [p, t] = ready(k); return `<div class="tab"><div class="tabh"><b>Tab ${i + 1} · ${esc(n)}</b><span class="mono">${p} of ${t} ready</span></div>
    ${Object.values(docs).filter(d => d.area === k).map(d => `<div class="ix"><span class="mono">${esc(d.code)}</span><span>${esc(d.title)}</span><span class="mono dim">${esc(d.rev || "")}</span><span class="${bad(d) ? "c-red" : "dim"}">${STATUS[d.status]}</span></div>`).join("")}</div>`; }).join("")}
  <div class="tab"><div class="tabh"><b>Appendix · Open findings</b><span class="mono">${open.length}</span></div>
    ${open.map(f => `<div class="ix ixf"><span class="mono">${fid(f)}</span><span>${esc(f.says)}</span><span>${esc(f.owner || "No owner")}</span><span class="mono">${f.due || "No date"}</span></div>`).join("") || `<div class="ix"><span></span><span class="dim">${S.findings.length ? "All findings closed." : "No gap check run yet."}</span></div>`}</div></div>`;
}
V.binder = () => head("Binder", "An index of the inspection folder by area, with every open finding, ready to print for the inspection room.",
  `<div class="acts">${S.sheet ? `<button class="btn" id="print"><i class="ph ph-printer"></i>Print</button><button class="btn ghost" id="shut">Close preview</button>` : `<button class="btn pri" id="exp"><i class="ph ph-export"></i>Export binder index</button>`}</div>`)
  + (S.sheet ? sheet() : `<div class="tabs">${D.areas.map(([k, n, ic], i) => { const [p, t] = ready(k); return `<div class="tcard"><i class="ph ph-${ic}"></i><span class="mono dim">Tab ${i + 1}</span><b>${esc(n)}</b><span class="dim">${t} documents · ${p} of ${t} ready</span></div>`; }).join("")}</div>`);

/* ---------- render ---------- */
function badge() { const c = $("#fcnt"), n = openCount(); c.hidden = !n; c.textContent = n; }
function render() {
  main.innerHTML = `<div class="pg v-${S.view}">${V[S.view]()}</div>`;
  $$(".side button").forEach(b => b.classList.toggle("on", b.dataset.v === S.view));
  badge();
}
function go(v) { S.view = v; render(); main.scrollTop = 0; }
let tt;
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("on"), 2400); }

async function runGap(fast) {
  if (S.phase) return;
  const sop = D.sops[S.sop];
  S.phase = { code: sop.code, step: "read" }; S.results[sop.code] = 0; render();
  await wait(fast ? 700 : 1100);
  S.phase.step = "write";
  if (S.view === "gap") render();
  for (let i = 0; i < sop.checks.length; i++) {
    const c = sop.checks[i];
    S.results[sop.code] = i + 1;
    if (c.gap && !S.findings.some(f => f.doc === c.doc && f.sop === sop.code))
      S.findings.push({ n: S.findings.length + 1, sop: sop.code, area: docs[c.doc].area, doc: c.doc, says: c.says, owner: "", due: "", open: true });
    if (S.view === "gap" && D.sops[S.sop] === sop) $("#fl2").insertAdjacentHTML("beforeend", card(c, i).replace('class="fd', 'class="in fd'));
    badge();
    await wait(fast ? 550 : 750);
  }
  S.phase = "";
  if (S.view === "gap") render();
}

/* ---------- events ---------- */
root.addEventListener("click", e => {
  if (e.target.closest("#back")) return onBack();
  const t = e.target.closest("button");
  if (!t) return;
  if (t.dataset.v) return go(t.dataset.v);
  if (t.dataset.go) { if (t.dataset.st) S.dStatus = t.dataset.st; return go(t.dataset.go); }
  if (t.dataset.sop) { S.sop = +t.dataset.sop; return render(); }
  if (t.dataset.ds) { S.dStatus = t.dataset.ds; return render(); }
  if (t.dataset.fs) { S.fStatus = t.dataset.fs; return render(); }
  if (t.id === "run") return runGap();
  if (t.id === "exp") { S.sheet = true; render(); return toast("Binder index ready to print"); }
  if (t.id === "shut") { S.sheet = false; return render(); }
  if (t.id === "print") return print();
  if (t.classList.contains("tog")) {
    const f = S.findings.find(x => x.n === +t.closest("[data-f]").dataset.f), d = docs[f.doc];
    if (f.open && !f.owner) { toast(`Assign an owner to ${fid(f)} first`); $(".own", t.closest(".tr")).focus(); return; }
    f.open = !f.open;
    if (!f.open && bad(d)) { d.was = d.status; d.status = "fixed"; } // closing files the missing or expired document
    if (f.open && d.was) { d.status = d.was; delete d.was; }
    render();
    toast(f.open ? `${fid(f)} reopened` : `${fid(f)} closed · readiness updated`);
  }
});
main.addEventListener("change", e => {
  const t = e.target, row = t.closest("[data-f]");
  if (t.id === "darea") { S.dArea = t.value; render(); }
  if (t.id === "farea") { S.fArea = t.value; render(); }
  if (row) { const f = S.findings.find(x => x.n === +row.dataset.f); if (t.classList.contains("own")) f.owner = t.value; if (t.classList.contains("due2")) f.due = t.value; }
});
main.addEventListener("input", e => {
  if (e.target.id !== "q") return;
  S.q = e.target.value; render();
  const q = $("#q"); q.focus(); q.setSelectionRange(S.q.length, S.q.length);
});
render();
} };
