/* Study Hub demo: four imaging projects on one dashboard, an @agent in threads, and a 5-scene story mode.
   Each visit is checked against four sources (upload portal, file share, grading database, task log).
   Steps R receive, D download, L load, G grade. Flags: red major or overdue, yellow minor, purple grading database disagrees.
   Sample data only (data.js). */
(() => {
const D = window.SH;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const strip = h => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&quot;/g, '"').trim();
const MS = 864e5, MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const day = s => Date.parse(s + "T00:00:00Z");
const iso = t => new Date(t).toISOString().slice(0, 10);
const fmt = t => { const d = new Date(typeof t === "string" ? day(t) : t); return `${MON[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`; };
const TODAY = day(D.today);
const hhmm = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
function wd(from) { // working days after `from`, up to today
  let n = 0;
  for (let t = day(from) + MS; t <= TODAY; t += MS) { const w = new Date(t).getUTCDay(); if (w && w < 6) n++; }
  return n;
}
const PS = Object.keys(D.projects);
const STEPS = [["R", "Receive"], ["D", "Download"], ["L", "Load"], ["G", "Grade"]];
const SRC = [["portal", "Upload portal", "cloud-arrow-up"], ["share", "File share", "folder-simple"], ["db", "Grading database", "database"], ["log", "Task log", "list-checks"]];
const ROLE = ["Coordinator", "Image tech", "Loader", "Grader"];
const WINDOW = 14; // calendar days a visit may run past its due date before it counts as overdue
const TASK = {
  "Visit not received": "Ask the site for the visit",
  "Upload not downloaded": "Download the upload",
  "Downloaded, no submission folder": "Make the submission folder",
  "Completed upload not loaded": "Load into the grading database",
  "Loaded, waiting for grading": "Grade the visit",
  "Pending site issue": "Chase the site's reply",
  "Site letter to send": "Write to the site",
  "Loaded, portal not set Completed": "Set the portal to Completed",
};
const MENTION = ["agent", D.me, ...D.people];
const SUGG = ["@agent what should be done today?", "@agent why is Project B behind?", "@agent draft letters for missing images", "@agent summarize this week"];

/* ---------- clock for animations: story mode can fast-forward or cancel ---------- */
let gen = 0, FF = false;
const STOP = { stop: 1 };
const z = ms => FF ? Promise.resolve() : new Promise((r, j) => { const g = gen; setTimeout(() => g === gen ? r() : j(STOP), ms); });
const quiet = p => p.catch(e => { if (e !== STOP) throw e; });

/* ---------- state ---------- */
let S = { view: "dash" }, mid = 0, tid = 0;
function init() {
  const vs = [];
  for (const [proj, id, site, status, scr, done] of D.subjects) {
    D.visits.forEach(([name, off], vi) => {
      const due = day(scr) + off * MS, o = D.over[id + "|" + vi] || {};
      const v = { proj, id, site, status, vi, name, due, key: id + "|" + vi, urgent: !!o.urgent, since: o.since, pending: o.pending, shareN: o.share,
        flags: (o.flags || []).map(([kind, src, text, letter]) => ({ kind, src, text, letter })) };
      if (status === "Screen only" && vi) v.state = "none";
      else if (due > TODAY) v.state = "future";
      else {
        v.done = done[vi] ?? 0;
        v.state = v.done ? "in" : TODAY - due > WINDOW * MS ? "overdue" : "expected";
        v.date = v.done ? due : null;
      }
      vs.push(v);
    });
  }
  const threads = D.threads.map(([title, ms]) => ({ id: ++tid, title, msgs: ms.map(([who, t, text]) => ({ id: ++mid, who, t, html: mention(text), mine: who === D.me })) }));
  S = { vs, audit: D.audit.map(a => [...a]).sort((a, b) => b[0].localeCompare(a[0])), view: "dash", proj: "", open: null, from: null, f: { q: "", site: "", status: "", od: false }, role: 0, qk: "",
    letter: null, threads, tid: threads[0].id, acted: new Set(), gw: Object.fromEntries(PS.map(p => [p, D.projects[p].gw])) };
}
const V = k => S.vs.find(v => v.key === k);
const TH = id => S.threads.find(t => t.id === id);
const due = v => v.state === "in" || v.state === "overdue" || v.state === "expected";
const inScope = v => !S.proj || v.proj === S.proj;

// what the visit waits on now, and how long it has waited
function clock(v) {
  if (v.state === "overdue") {
    const cal = Math.round((TODAY - v.due) / MS);
    return { rule: "Visit not received", lim: null, used: wd(iso(v.due)), cal, over: true, late: true, mgr: cal > 30, role: 0 };
  }
  if (v.state !== "in" || v.done >= 4) return null;
  const since = v.since || iso(v.date + 2 * v.done * MS);
  const used = wd(since), cal = Math.round((TODAY - day(since)) / MS);
  const red = v.flags.find(f => f.kind === "red");
  let rule, lim = null, role = v.done, now = false;
  if (v.pending) { rule = "Pending site issue"; lim = 5; role = 0; }
  else if (red && red.text.startsWith("Loaded")) { rule = "Loaded, portal not set Completed"; role = 0; now = true; }
  else if (red) { rule = "Site letter to send"; role = 0; }
  else if (v.done === 1) { rule = "Upload not downloaded"; lim = 1; }
  else if (v.done === 2 && v.flags.some(f => f.src === "share")) { rule = "Downloaded, no submission folder"; lim = 1; role = 1; }
  else if (v.done === 2) { rule = "Completed upload not loaded"; lim = 3; }
  else rule = "Loaded, waiting for grading";
  return { rule, lim, used, cal, since, now, over: now || (lim !== null && used > lim), late: used > 3, mgr: cal > 30, role };
}
function flags(v) {
  const c = clock(v), out = [...v.flags];
  if (c && v.state === "overdue") out.unshift({ kind: "red", src: "portal", text: `${c.cal} calendar days past due. No upload in the portal.`, letter: "Missing images" });
  else if (c && c.over && !c.now) out.unshift({ kind: "red", src: "log", text: `Over the ${c.lim} working-day limit: ${c.rule.toLowerCase()}.` });
  if (c && c.mgr) out.push({ kind: "red", src: "log", text: "Over 30 calendar days. Escalated to the manager." });
  return out;
}
const worst = fs => ["red", "purple", "yellow"].find(k => fs.some(f => f.kind === k)) || "";
const reason = c => (c.rule === "Visit not received" ? `${c.cal} d overdue` : c.now ? "flagged at once" : c.lim !== null ? `${c.used} wd used, limit ${c.lim}` : `${c.used} wd waiting`) + (c.mgr ? ", escalated to the manager" : "");
const byRank = (a, b) => b.v.urgent - a.v.urgent || b.c.used - a.c.used; // urgent first, then the longest waiting
const items = p => S.vs.filter(v => !p || v.proj === p).map(v => ({ v, c: clock(v) })).filter(x => x.c).sort(byRank);

function metrics(p) {
  const vs = S.vs.filter(v => v.proj === p && due(v)), m = { n: vs.length, prog: 0, over: 0, red: 0, yellow: 0, purple: 0 };
  for (const v of vs) {
    const c = clock(v), fs = flags(v);
    if (v.state === "in" && v.done < 4) m.prog++;
    if (c && c.over) m.over++;
    for (const k of ["red", "yellow", "purple"]) if (fs.some(f => f.kind === k)) m[k]++;
  }
  return m;
}
function health(p) {
  const vs = S.vs.filter(v => v.proj === p && (v.state === "in" || v.state === "overdue"));
  const bad = vs.filter(v => { const c = clock(v); return !v.pending && (v.state === "overdue" || (c && c.over) || v.flags.some(f => f.kind === "red")); });
  const watch = vs.filter(v => !bad.includes(v) && (v.pending || v.flags.length));
  const st = bad.length ? "red" : watch.length ? "amber" : "green";
  return { st, label: { red: "Behind", amber: "Watch", green: "On track" }[st], pct: Math.round((vs.length - bad.length - watch.length) / vs.length * 100), bad, watch };
}

/* ---------- bits ---------- */
const pills = (n, big = "") => `<span class="rdlg${big}">${STEPS.map(([l], i) => `<i class="s${l}${i < n ? " f" : ""}">${l}</i>`).join("")}</span>`;
const badges = fs => ["yellow", "purple"].filter(k => fs.some(f => f.kind === k)).map(k => `<em class="bd ${k}" title="${k === "yellow" ? "A record to put right" : "Grading database disagrees"}"></em>`).join("");
const chip = (t, c = "") => `<span class="chip ${c}">${t}</span>`;
const ptag = p => `<span class="pj">${p}</span>`;
function clockBar(c) {
  if (!c) return "";
  if (c.rule === "Visit not received") return `<span class="clk"><span class="cb"><i style="--w:100%" class="r"></i></span><span class="mono r">${c.cal} d overdue</span></span>`;
  if (c.now) return `<span class="clk"><span class="cb"><i style="--w:100%" class="r"></i></span><span class="mono r">flagged at once</span></span>`;
  if (c.lim === null) return `<span class="clk"><span class="cb"><i style="--w:0%"></i></span><span class="mono">${c.used} wd waiting</span></span>`;
  const w = Math.min(100, c.used / c.lim * 100);
  return `<span class="clk"><span class="cb"><i style="--w:${Math.max(w, 6)}%" class="${c.over ? "r" : c.used === c.lim ? "a" : ""}"></i></span><span class="mono${c.over ? " r" : ""}">${c.used} wd · limit ${c.lim}</span></span>`;
}
const scope = () => `<div class="scope">${["", ...PS].map(p => `<button class="sp${S.proj === p ? " on" : ""}" data-proj="${p}">${p ? D.projects[p].name : "All projects"}</button>`).join("")}</div>`;
const workRow = ({ v, c }, proj) => `<button class="wi${c.over ? " over" : ""}${S.open === v.key ? " open" : ""}" data-k="${v.key}">
  <span class="wt">${v.urgent ? chip("Urgent", "u") : ""}${proj ? ptag(v.proj) : ""}<b class="mono">${v.id}</b><span>${v.name}</span><span class="mut">Site ${v.site}</span></span>
  <span class="wd"><b>${TASK[c.rule]}</b><span>${c.rule}</span></span>
  <span class="wp">${pills(v.done || 0)}${badges(flags(v))}</span>
  ${clockBar(c)}
  <span class="wc">${c.mgr ? chip("Manager", "m") : c.late ? chip("Late", "r") : ""}</span></button>`;

/* ---------- views ---------- */
function vDash() {
  const n = S.vs.filter(due).length;
  const att = items().filter(({ v, c }) => v.urgent || c.over || flags(v).length).slice(0, 8);
  return `<div class="vh"><h1>Dashboard</h1><span class="sub">${PS.length} projects · ${n} visits due · today ${fmt(TODAY)}</span></div>
    <div class="pcs">${PS.map(p => {
      const P = D.projects[p], h = health(p), m = metrics(p);
      return `<button class="pc ${h.st}" data-p="${p}"><span class="pt"><b>${P.name}</b><span class="hs ${h.st}">${h.label}</span></span>
        <span class="pw2">${P.what}</span><span class="ps">${P.sites} · ${m.n} visits</span>
        <span class="hb" title="${h.pct}% of open visits on track"><i style="--w:${Math.max(h.pct, 4)}%"></i></span>
        <span class="pm2"><span><b>${m.prog}</b>in progress</span><span><b class="${m.over ? "r" : ""}">${m.over}</b>overdue</span><span><b>${S.gw[p]}</b>graded this week</span></span>
        <span class="pf">${["red", "yellow", "purple"].map(k => `<span title="${k} flags"><i class="lg-d ${k[0]}"></i>${m[k]}</span>`).join("")}<span class="mut">flags</span></span></button>`;
    }).join("")}</div>
    <div class="vh h2"><h2>Needs attention</h2><span class="sub">All projects, urgent first</span></div>
    <div class="wl">${att.map(x => workRow(x, true)).join("")}</div>`;
}
function vTracker() {
  const subs = D.subjects.filter(s => !S.proj || s[0] === S.proj);
  const sites = [...new Set(subs.map(s => s[2]))].sort(), sts = [...new Set(subs.map(s => s[3]))];
  const head = D.visits.map(([n], vi) => {
    const col = S.vs.filter(v => v.vi === vi && inScope(v)), g = col.filter(v => v.done === 4).length, od = col.filter(v => v.state === "overdue").length;
    return `<th><b>${n}</b><span>${g} graded${od ? ` · <em class="r">${od} overdue</em>` : ""}</span></th>`;
  }).join("");
  return `<div class="vh"><h1>Visit tracker</h1><span class="sub">${subs.length} subjects</span><span class="flex"></span>
    <span class="key">${pills(4)}<span>done</span><span class="rdlg"><i class="sR"></i></span><span>not yet</span></span></div>${scope()}
    <div class="filters">
      <input class="field" id="fq" placeholder="Subject ID" value="${esc(S.f.q)}" aria-label="Subject ID">
      <select class="field" id="fsite" aria-label="Site"><option value="">All sites</option>${sites.map(s => `<option${S.f.site === s ? " selected" : ""}>${s}</option>`).join("")}</select>
      <select class="field" id="fst" aria-label="Status"><option value="">Any status</option>${sts.map(s => `<option${S.f.status === s ? " selected" : ""}>${s}</option>`).join("")}</select>
      <label class="chk"><input type="checkbox" id="fod"${S.f.od ? " checked" : ""}>Overdue only</label>
      <span class="flex"></span><span class="cnt" id="tcnt"></span>
    </div>
    <div class="tw"><table class="tt"><thead><tr><th>Subject</th>${S.proj ? "" : "<th>Project</th>"}<th>Site</th><th>Status</th>${head}</tr></thead><tbody id="tb"></tbody></table></div>`;
}
function rows() {
  const f = S.f, all = D.subjects.filter(s => !S.proj || s[0] === S.proj), subs = all.filter(([, id, site, st]) => {
    if (f.q && !id.includes(f.q.trim())) return false;
    if (f.site && site !== f.site) return false;
    if (f.status && st !== f.status) return false;
    if (f.od && !S.vs.some(v => v.id === id && (clock(v) || {}).over)) return false;
    return true;
  });
  $("#tcnt").textContent = `${subs.length} of ${all.length} shown`;
  $("#tb").innerHTML = subs.map(([p, id, site, st]) => `<tr><td class="mono sid">${id}</td>${S.proj ? "" : `<td>${ptag(p)}</td>`}<td class="mono">${site}</td><td><span class="dot ${st.replace(" ", "")}"></span>${st}</td>${S.vs.filter(v => v.id === id).map(cell).join("")}</tr>`).join("")
    || `<tr><td colspan="8" class="empty">No subjects match these filters.</td></tr>`;
}
function cell(v) {
  const on = S.open === v.key ? " open" : "";
  if (v.state === "none") return `<td class="vc"><span class="na">-</span></td>`;
  if (v.state === "future") return `<td class="vc"><span class="fut"><i class="ring"></i><span class="mono">${fmt(v.due)}</span></span></td>`;
  if (v.state === "expected") return `<td class="vc"><button class="cell exp${on}" data-k="${v.key}"><i class="ring"></i><span>expected</span><span class="mono dt">due ${fmt(v.due)}</span></button></td>`;
  const fs = flags(v), w = worst(fs);
  if (v.state === "overdue") return `<td class="vc"><button class="cell od${on}" data-k="${v.key}"><b>${clock(v).cal} d overdue</b><span class="mono">due ${fmt(v.due)}</span></button></td>`;
  return `<td class="vc"><button class="cell${w === "red" ? " red" : ""}${on}" data-k="${v.key}"><span class="pw">${pills(v.done)}${badges(fs)}</span><span class="mono dt">${fmt(v.date)}</span></button></td>`;
}
function vWork() {
  const all = S.vs.filter(inScope).map(v => ({ v, c: clock(v) })).filter(x => x.c);
  const mine = all.filter(x => x.c.role === S.role).sort(byRank);
  return `<div class="vh"><h1>My work</h1><span class="sub">Urgent first, then the longest waiting</span></div>${scope()}
    <div class="seg" role="tablist">${ROLE.map((r, i) => `<button class="sg${i === S.role ? " on" : ""}" data-role="${i}">${r}<b>${all.filter(x => x.c.role === i).length}</b></button>`).join("")}</div>
    <div class="wl">${mine.map(x => workRow(x, !S.proj)).join("") || `<p class="empty">Nothing waiting for this role.</p>`}</div>
    <p class="note"><i class="ph ph-info"></i>Limits in working days: upload not downloaded 1, download in progress 2, completed upload not loaded 3, no submission folder 1, pending site issue 5 per notice. Loaded but portal not Completed is flagged at once. Late after 3 working days. Over 30 calendar days goes to the manager.</p>`;
}
function vQC() {
  const all = S.vs.filter(v => inScope(v) && (v.state === "in" || v.state === "overdue")).map(v => ({ v, fs: flags(v) })).filter(x => x.fs.length);
  const ks = [["", "All"], ["red", "Red"], ["yellow", "Yellow"], ["purple", "Purple"]];
  const has = (x, k) => !k || x.fs.some(f => f.kind === k);
  const rank = { red: 0, purple: 1, yellow: 2 };
  const list = all.filter(x => has(x, S.qk)).sort((a, b) => rank[worst(a.fs)] - rank[worst(b.fs)]);
  const sn = k => SRC.find(s => s[0] === k);
  return `<div class="vh"><h1>QC flags</h1><span class="sub">Visits where a check failed, across the 4 sources</span></div>${scope()}
    <div class="seg">${ks.map(([k, n]) => `<button class="sg${S.qk === k ? " on" : ""}" data-qk="${k}">${k ? `<i class="lg-d ${k[0]}"></i>` : ""}${n}<b>${all.filter(x => has(x, k)).length}</b></button>`).join("")}</div>
    <div class="ql">${list.map(({ v, fs }) => `<button class="qi${S.open === v.key ? " open" : ""}" data-k="${v.key}">
      <span class="qv">${S.proj ? "" : ptag(v.proj)}<b class="mono">${v.id}</b><span>${v.name}</span><span class="mut">Site ${v.site}</span></span>
      <span class="qfs">${fs.map(f => `<span class="qf"><i class="lg-d ${f.kind[0]}"></i><span>${esc(f.text)}</span><span class="src"><i class="ph ph-${sn(f.src)[2]}"></i>${sn(f.src)[1]}</span></span>`).join("")}</span>
      <span class="wp">${pills(v.done || 0)}${badges(fs)}</span></button>`).join("") || `<p class="empty">No flags here.</p>`}</div>`;
}
function vAudit() {
  return `<div class="vh"><h1>Audit trail</h1><span class="sub">Every step move and site letter, with who and when</span></div>
    <div class="tw"><table class="at"><thead><tr><th>When</th><th>Who</th><th>Visit</th><th>Change</th><th>Note</th></tr></thead><tbody>
    ${S.audit.map(a => `<tr class="${a.fresh ? "fresh" : ""}"><td class="mono">${a[0]}</td><td>${a[1]}</td><td><b class="mono">${a[2]}</b> ${a[3]}</td><td><span class="mv mono">${a[4]}</span></td><td class="mut">${esc(a[5]).replace("via @agent", '<span class="mc">via @agent</span>')}</td></tr>`).join("")}
    </tbody></table></div>`;
}

/* ---------- visit drawer ---------- */
function srcRow(v, [k, name, ic], fs) {
  const n = v.done || 0, f = fs.find(x => x.src === k && (k !== "log" || x.kind !== "red" || !x.text.startsWith("Over")));
  const val = {
    portal: n ? (n >= 3 ? "Completed · 8 images" : "Received · 8 images") : v.state === "overdue" ? "No upload yet" : "Nothing yet",
    share: n >= 2 ? "Study folder · 8 images" : v.shareN ? `Temp folder · ${v.shareN} images` : "Not downloaded",
    db: n >= 3 ? `Loaded · 8 images · ${fmt(v.date)}` : "Not loaded",
    log: n ? `${n} of 4 steps written · last ${STEPS[n - 1][0]}` : "No steps written",
  }[k];
  const live = { portal: n >= 1, share: n >= 2 || !!v.shareN, db: n >= 3, log: n >= 1 }[k];
  const st = f ? `<span class="agr ${f.kind}">Disagrees</span>` : live ? `<span class="agr ok"><i class="ph ph-check"></i>Agrees</span>` : `<span class="agr no">Not yet</span>`;
  return `<div class="sr${f ? " " + f.kind : ""}"><i class="ph ph-${ic} si"></i><div><b>${name}</b><span>${val}</span>${f ? `<em>${esc(f.text)}</em>` : ""}</div>${st}</div>`;
}
function drawer() {
  const p = $("#drawer"), v = S.open && V(S.open);
  document.body.classList.toggle("dr", !!v);
  if (!v) { p.hidden = true; return; }
  p.hidden = false;
  const fs = flags(v), c = clock(v), n = v.done || 0;
  const lt = S.letter && S.letter.k === v.key ? S.letter : null;
  const def = (fs.find(f => f.letter) || {}).letter || "Missing images";
  p.innerHTML = `<div class="ph-h"><div>${ptag(v.proj)}<b class="mono">${v.id}</b><span>${v.name}</span></div><button class="x" id="pclose" aria-label="Close"><i class="ph ph-x"></i></button></div>
    <div class="pm"><span>${D.projects[v.proj].name}</span><span>Site <b class="mono">${v.site}</b></span><span>${v.status}</span><span>${v.date ? `Visit <b class="mono">${fmt(v.date)}</b>` : `Due <b class="mono">${fmt(v.due)}</b>`}</span></div>
    ${S.from ? `<p class="via"><span class="mc">@agent</span>Opened from a thread. Actions here are logged via @agent.</p>` : ""}
    <div class="steps">${STEPS.map(([l, nm], i) => `<div class="st${i < n ? " f" : ""}${i === n && n < 4 && v.state !== "future" ? " cur" : ""}"><i class="s${l}">${l}</i><span>${nm}</span></div>`).join("")}</div>
    ${c ? `<div class="pc2${c.over ? " over" : ""}"><i class="ph ph-timer"></i><div><b>${c.rule}</b><span>${c.now ? "Flagged at once" : c.lim !== null ? `${c.used} working day${c.used === 1 ? "" : "s"} used, limit ${c.lim}` : c.rule === "Visit not received" ? `${c.cal} calendar days past due` : `${c.used} working days waiting`}${c.mgr ? " · escalated to the manager" : ""}</span></div></div>` : ""}
    <h3>Why it is flagged</h3>
    ${fs.length ? `<ul class="why">${fs.map(f => `<li><i class="lg-d ${f.kind[0]}"></i>${esc(f.text)}</li>`).join("")}</ul>` : `<p class="clear"><i class="ph ph-check-circle"></i>All 4 sources agree. Nothing to fix.</p>`}
    <h3>The 4 sources</h3>
    <div class="srcs">${SRC.map(s => srcRow(v, s, fs)).join("")}</div>
    <div class="acts">
      <select class="field" id="ltype" aria-label="Letter type">${Object.keys(D.letters).map(t => `<option${(lt ? lt.type : def) === t ? " selected" : ""}>${t}</option>`).join("")}</select>
      <button class="btn ghost" id="dl"><i class="ph ph-envelope-simple"></i>Draft site letter</button>
      <button class="btn pr" id="done"${n >= 4 || v.state === "future" ? " disabled" : ""}><i class="ph ph-check"></i>${n >= 4 ? "All steps done" : `Mark ${STEPS[n][1].toLowerCase()} done`}</button>
    </div>
    ${lt ? `<div class="letter"><div class="lh"><span>To: Site ${v.site} study coordinator</span><span>Re: ${lt.type} · <span class="mono">${v.id}</span> ${v.name}</span></div><pre>${esc(lt.text)}</pre>
      <div class="lf">${lt.sent ? `<span class="sent"><i class="ph ph-check"></i>Sent and written to the audit trail</span>` : `<button class="btn pr sm" id="lsend"><i class="ph ph-paper-plane-tilt"></i>Mark letter sent</button>`}</div></div>` : ""}`;
}
function letterText(v, type) {
  const f = flags(v).find(x => x.letter === type);
  let body = D.letters[type].replace("{note}", f ? f.text.replace(/^Upload has [^.]+\. |^File share has [^.]+\. The portal lists \d+\. /, "") : "");
  if (type === "Missing images" && v.state === "overdue") body = `We have no upload for this visit, due ${fmt(v.due)}. Please upload the images to the portal.`;
  return `Dear Site ${v.site} team,\n\nSubject ${v.id}, ${v.name}${v.date ? `, visit of ${fmt(v.date)}` : ""}.\n\n${body}\n\nPlease reply within 5 working days.\n\n${D.me}\nImage coordinator, ${D.projects[v.proj].name}`;
}

/* ---------- actions ---------- */
function log(v, change, note, who = D.me) { const a = [`${D.today} ${hhmm()}`, who, v.id, v.name, change, note]; a.fresh = true; S.audit.forEach(x => x.fresh = false); S.audit.unshift(a); }
let toastT;
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 2600); }
const via = th => th ? " via @agent" : "";
function markDone(v, th) {
  const n = v.done || 0;
  if (n >= 4) return;
  v.done = n + 1; v.state = "in"; v.since = D.today; v.pending = null;
  if (!v.date) v.date = TODAY;
  if (n === 3) S.gw[v.proj]++;
  const ch = `${n ? STEPS[n - 1][0] : "none"} → ${STEPS[n][0]}`;
  log(v, ch, `${STEPS[n][1]} marked done in the hub${via(th)}`);
  toast(`${v.id} ${v.name}: ${ch}. Written to the audit trail.`);
  render();
  if (th) quiet(post(th, [], [`<p>Done: ${vlink(v)} moved ${ch}. Written to the audit trail as ${D.me} via @agent.</p>`]));
}
function sendLetter(v, type, th) {
  v.pending = D.today; v.since = D.today;
  log(v, "Site letter", `${type} letter sent to Site ${v.site}${via(th)}`);
  toast("Letter sent. Pending site issue: 5 working days.");
  render();
  if (th) quiet(post(th, [], [`<p>Letter sent to Site ${v.site} for ${vlink(v)}. The pending site issue clock started: 5 working days. Written to the audit trail via @agent.</p>`]));
}
function reupload(v) { // the site sends the missing images: the download completes and the share flag clears
  v.flags = v.flags.filter(f => f.src !== "share"); v.shareN = null; v.pending = null;
  v.done = Math.max(v.done, 2); v.since = D.today;
  log(v, "R → D", "Re-upload received. 8 of 8 images on the file share", "Hub");
  toast(`Site ${v.site} re-uploaded. ${v.id} now has 8 of 8 images.`);
  render();
}

/* ---------- agent ---------- */
const vlink = v => `<button class="vl" data-k="${v.key}">${v.id} ${v.name}</button>`;
const abtn = (act, v, label, icon, type = "") => `<button class="btn sm ${act === "done" ? "pr" : "ghost"}" data-act="${act}" data-k="${v.key}" data-n="${v.done || 0}"${type ? ` data-type="${type}"` : ""}><i class="ph ph-${icon}"></i>${label}</button>`;
function acts(v) {
  const f = flags(v).find(x => x.letter && !v.pending), c = clock(v);
  let h = "";
  if (f) h += abtn("letter", v, "Draft site letter", "envelope-simple");
  if (v.state === "in" && v.done < 4 && !f && !(c && (c.now || c.rule === "Pending site issue"))) h += abtn("done", v, `Mark ${STEPS[v.done][1].toLowerCase()} done`, "check");
  return h ? `<div class="aa">${h}</div>` : "";
}
function stats(p) { const vs = S.vs.filter(v => due(v) && (!p || v.proj === p)); return { n: vs.length, f: vs.reduce((a, v) => a + flags(v).length, 0) }; }
const readStep = p => { const s = stats(p); return `read ${p ? "Project " + p : PS.length + " projects"} · ${s.n} visits · ${s.f} flag${s.f === 1 ? "" : "s"}`; };
const askChips = qs => `<div class="aa">${qs.map(q => `<button class="sugc" data-ask="${esc(q)}">${esc(q)}</button>`).join("")}</div>`;

function aToday(p) {
  const it = items(p), top = it.slice(0, 5);
  return { steps: [readStep(p), `checked ${it.length} open working-day clocks`, "ranked urgent first, then longest waiting"],
    blocks: [`<p>${top.length} things to do today${p ? " in Project " + p : ""}, most urgent first:</p>`,
      ...top.map(({ v, c }, i) => `<div class="ai"><span class="n">${i + 1}</span><div><p>${vlink(v)} ${ptag(v.proj)} <b>${TASK[c.rule]}.</b> <span class="mut">${c.rule}, ${reason(c)}.</span></p>${acts(v)}</div></div>`),
      it.length > 5 ? `<p class="mut">${it.length - 5} more are waiting in My work.</p>` : ""].filter(Boolean) };
}
function aWhy(p) {
  p = p || PS.slice().sort((a, b) => health(b).bad.length - health(a).bad.length || S.gw[a] - S.gw[b])[0];
  const h = health(p), others = PS.filter(x => x !== p), avg = Math.round(others.reduce((a, x) => a + S.gw[x], 0) / others.length);
  const steps = [readStep(p), `compared with the other ${others.length} projects`];
  if (h.st === "green") return { steps, blocks: [`<p><b>Project ${p}</b> is on track. Every open visit agrees across the 4 sources and no clock is over its limit. It graded ${S.gw[p]} visits this week.</p>`] };
  return { steps, blocks: [
    `<p><b>Project ${p}</b> is ${{ red: "behind", amber: "on watch" }[h.st]}. ${[h.bad.length && `${h.bad.length} visit${h.bad.length === 1 ? " needs" : "s need"} action`, h.watch.length && `${h.watch.length} ${h.watch.length === 1 ? "is" : "are"} on watch`].filter(Boolean).join(" and ")}. It graded ${S.gw[p]} visits this week, against ${avg} on average in the other projects.</p>`,
    ...h.bad.map(v => { const c = clock(v), f = flags(v)[0]; return `<div class="ai"><span class="n">!</span><div><p>${vlink(v)} ${f ? esc(f.text) : ""} ${c ? `<span class="mut">${reason(c)}.</span>` : ""}</p>${acts(v)}</div></div>`; }),
    h.bad.length ? `<p>Clear ${h.bad.length === 1 ? "this one" : "these"} and Project ${p} is back on track.</p>` : `<p>Nothing blocks it. The open site letters are what keeps it on watch.</p>`] };
}
function aLetters(p) {
  const vs = S.vs.filter(v => (!p || v.proj === p) && !v.pending && flags(v).some(f => f.letter === "Missing images"));
  return { steps: [readStep(p), `found ${vs.length} visits missing images`, "filled the Missing images letter for each"],
    blocks: [`<p>${vs.length} visits are missing images. I drafted a letter for each. Check it, then mark it sent.</p>`,
      ...vs.map((v, i) => `<div class="ai"><span class="n">${i + 1}</span><div><p>${vlink(v)} ${ptag(v.proj)} Site ${v.site}</p><details class="lt"><summary>Letter to Site ${v.site}</summary><pre>${esc(letterText(v, "Missing images"))}</pre></details><div class="aa">${abtn("sent", v, "Mark letter sent", "paper-plane-tilt", "Missing images")}</div></div></div>`)] };
}
function aWeek(p) {
  const ps = p ? [p] : PS, moves = S.audit.filter(a => a[0] >= D.weekStart).length;
  return { steps: [readStep(p), `read ${S.audit.length} audit trail rows`],
    blocks: [`<p>Week of ${fmt(D.weekStart).replace(", 2031", "")} to ${fmt(TODAY)}:</p>`,
      ...ps.map(x => { const m = metrics(x), h = health(x); return `<div class="ai"><span class="n">${x}</span><div><p><b>${D.projects[x].name}</b> <span class="hs ${h.st}">${h.label}</span> Graded ${S.gw[x]}, ${m.prog} in progress, ${m.over} over a limit. Flags: ${m.red} red, ${m.yellow} yellow, ${m.purple} purple.</p></div></div>`; }),
      `<p class="mut">Audit trail: ${moves} step moves and letters this week.</p>`] };
}
function aFind(q, p) {
  const ids = q.match(/\d{3}-\d{4}/g) || [], site = (q.match(/\b(117|214|308|412)\b/) || [])[1];
  const kind = /purple|database|date/.test(q) ? "purple" : /yellow|folder|record/.test(q) ? "yellow" : /red|major|overdue|late|manager|escalat/.test(q) ? "red" : "";
  if (!p && !site && !ids.length && !kind) return { steps: [readStep()], blocks: [`<p>I can answer about projects, sites, subjects and flags. Try one of these:</p>`, askChips(SUGG)] };
  let vs = S.vs.filter(v => due(v) && (!p || v.proj === p) && (!site || v.site === site) && (!ids.length || ids.includes(v.id)));
  if (!ids.length) vs = vs.filter(v => kind ? flags(v).some(f => f.kind === kind) : flags(v).length || clock(v));
  const what = [p && "Project " + p, site && "Site " + site, ids.join(", "), kind && kind + " flags"].filter(Boolean).join(", ");
  return { steps: [readStep(p), `matched ${what}`],
    blocks: [`<p>${vs.length ? `${vs.length} visit${vs.length === 1 ? "" : "s"} for ${what}${vs.length > 6 ? ". The first 6:" : ":"}` : `Nothing open for ${what}. All 4 sources agree.`}</p>`,
      ...vs.slice(0, 6).map(v => { const fs = flags(v), c = clock(v); return `<div class="ai"><span class="n">${v.proj}</span><div><p>${vlink(v)} Site ${v.site} ${pills(v.done || 0)} ${fs.length ? fs.map(f => `<span class="fl"><i class="lg-d ${f.kind[0]}"></i>${esc(f.text)}</span>`).join(" ") : c ? `<span class="mut">${c.rule}, ${reason(c)}.</span>` : `<span class="mut">All 4 sources agree.</span>`}</p>${acts(v)}</div></div>`; })] };
}
function answer(text) {
  const q = text.toLowerCase().replace(/@agent/g, " ");
  const p = ((q.match(/project\s+([abcd])\b/) || [])[1] || "").toUpperCase();
  if (/today|should be done|to do|todo|priorit|next/.test(q)) return aToday(p);
  if (/why|behind|slow|stuck/.test(q)) return aWhy(p);
  if (/letter|missing images/.test(q)) return aLetters(p);
  if (/summar|week|status|overview|how are/.test(q)) return aWeek(p);
  return aFind(q, p);
}

function mention(text) {
  return esc(text).replace(new RegExp("@(" + MENTION.map(m => m.replace(".", "\\.")).join("|") + ")", "g"), '<span class="mc">@$1</span>');
}
function msgHTML(m) {
  const who = m.agent ? "Agent" : m.who, ini = who.replace(/[^A-Z]/g, "").slice(0, 2);
  const body = m.blocks ? m.blocks.join("") : m.html;
  return `<div class="m${m.agent ? " ai-m" : ""}" data-m="${m.id}"><div class="mh">${m.agent ? `<span class="av ag"><i class="ph ph-sparkle"></i></span>` : `<span class="av${m.mine ? " me2" : ""}">${ini}</span>`}<b>${esc(who)}</b><span class="mt">${m.t}</span></div>
    ${m.steps && m.steps.length ? `<div class="stp">${m.steps.map(s => `<span><i class="ph ph-check"></i>${esc(s)}</span>`).join("")}</div>` : ""}
    ${m.live && !body ? `<div class="dots"><i></i><i></i><i></i></div>` : ""}<div class="mb">${body}</div></div>`;
}
function fixActs(root) {
  $$("[data-act]", root).forEach(b => {
    if (!S.acted.has(`${b.dataset.act}|${b.dataset.k}|${b.dataset.n}`)) return;
    b.disabled = true; b.innerHTML = `<i class="ph ph-check"></i>Done`;
  });
}
function renderAgent() {
  const th = TH(S.tid);
  if (!$("#sugg").innerHTML) $("#sugg").innerHTML = SUGG.map(q => `<button class="sugc" data-ask="${esc(q)}">${esc(q)}</button>`).join("");
  $("#thl").innerHTML = S.threads.map(t => { const l = t.msgs[t.msgs.length - 1]; return `<button class="thi${t.id === S.tid ? " on" : ""}" data-th="${t.id}"><span class="tt2"><b>${esc(t.title)}</b><span class="mt">${l ? l.t : ""}</span></span><span class="sn2">${l ? esc((l.agent ? "Agent: " : l.who + ": ") + strip(l.blocks ? l.blocks.join(" ") : l.html)) : "No messages yet"}</span></button>`; }).join("");
  $("#tht").textContent = th.title;
  $("#msgs").innerHTML = th.msgs.map(msgHTML).join("") || `<p class="empty2">Start the thread. Type <span class="mc">@agent</span> and a question, or pick one below.</p>`;
  fixActs($("#msgs"));
  $("#msgs").scrollTop = 1e6;
}
function upd(m) {
  if (!TH(S.tid).msgs.includes(m)) return;
  const el = $(`[data-m="${m.id}"]`);
  if (!el) return;
  el.outerHTML = msgHTML(m);
  fixActs($(`[data-m="${m.id}"]`));
  $("#msgs").scrollTop = 1e6;
}
async function post(thId, steps, blocks) { // the agent writes into a thread: steps first, then the answer streamed block by block
  const th = TH(thId), m = { id: ++mid, agent: true, t: hhmm(), steps: [], blocks: [], live: true };
  th.msgs.push(m); if (thId === S.tid) renderAgent(); else renderAgent();
  try {
    await z(400);
    for (const s of steps) { m.steps.push(s); upd(m); await z(420); }
    for (const b of blocks) {
      const plain = strip(b), i0 = m.blocks.push("") - 1;
      for (let i = 0; i < plain.length; i += 5) { m.blocks[i0] = `<p class="typing">${esc(plain.slice(0, i))}</p>`; upd(m); await z(14); }
      m.blocks[i0] = b; upd(m);
    }
  } finally { // stopped mid-way (story jump): finish the message at once
    m.steps = steps; m.blocks = blocks; m.live = false; upd(m); renderAgent();
  }
}
function send(text, thId = S.tid) {
  text = text.trim();
  if (!text) return Promise.resolve();
  const th = TH(thId);
  th.msgs.push({ id: ++mid, who: D.me, mine: true, t: hhmm(), html: mention(text) });
  if (th.title === "New thread") { const t = text.replace(/@agent/gi, "").trim(); th.title = (t[0] || "").toUpperCase() + t.slice(1, 40) + (t.length > 40 ? "..." : ""); }
  renderAgent();
  if (!/@agent\b/i.test(text)) return Promise.resolve();
  const r = answer(text);
  return post(thId, r.steps, r.blocks);
}
function newThread(title = "New thread") { const t = { id: ++tid, title, msgs: [] }; S.threads.unshift(t); S.tid = t.id; renderAgent(); return t; }
function pop() { // @mention autocomplete
  const inp = $("#msg"), m = /@([\w. ]{0,14})$/.exec(inp.value.slice(0, inp.selectionStart)), box = $("#mpop");
  const opts = m ? MENTION.filter(x => x.toLowerCase().startsWith(m[1].toLowerCase())) : [];
  box.hidden = !opts.length;
  box.innerHTML = opts.map((x, i) => `<button class="mo${i ? "" : " on"}" data-men="${esc(x)}">${x === "agent" ? `<span class="av ag"><i class="ph ph-sparkle"></i></span><b>@agent</b><span class="mut">answers from the hub's data</span>` : `<span class="av">${x.replace(/[^A-Z]/g, "")}</span><b>@${esc(x)}</b><span class="mut">mention only</span>`}</button>`).join("");
}
function pick(name) {
  const inp = $("#msg"), pos = inp.selectionStart, before = inp.value.slice(0, pos).replace(/@([\w. ]{0,14})$/, "@" + name + " ");
  inp.value = before + inp.value.slice(pos); inp.focus(); inp.selectionStart = inp.selectionEnd = before.length;
  $("#mpop").hidden = true;
}

/* ---------- render + events ---------- */
const VIEWS = { dash: vDash, work: vWork, tracker: vTracker, qc: vQC, audit: vAudit };
function render() {
  $("#main").innerHTML = VIEWS[S.view]();
  if (S.view === "tracker") rows();
  $$(".tab").forEach(t => t.classList.toggle("on", t.dataset.v === S.view));
  const b = { work: S.vs.filter(v => (clock(v) || {}).role === 0).length, qc: S.vs.filter(v => due(v) && flags(v).length).length, audit: S.audit.length };
  $$(".tab").forEach(t => { t.querySelector("b").textContent = b[t.dataset.v] || ""; });
  drawer();
  renderAgent();
}
function go(v) { S.view = v; render(); $("#main").scrollTop = 0; }
const sheet = on => document.body.classList.toggle("ag", on);

document.addEventListener("click", e => {
  if (e.isTrusted && S.story && !e.target.closest("#story")) exitStory();
  const t = e.target.closest("button");
  if (!t) return;
  const v0 = t.dataset.k && V(t.dataset.k);
  if (t.dataset.act) {
    const th = S.tid;
    S.acted.add(`${t.dataset.act}|${t.dataset.k}|${t.dataset.n}`); fixActs($("#msgs"));
    if (t.dataset.act === "done") return markDone(v0, th);
    if (t.dataset.act === "sent") return sendLetter(v0, t.dataset.type, th);
    if (t.dataset.act === "letter") {
      const type = (flags(v0).find(f => f.letter) || {}).letter || "Missing images";
      return quiet(post(th, [`used the ${type} template`], [`<p>Draft for ${vlink(v0)}, to Site ${v0.site}:</p>`,
        `<div class="lt"><pre>${esc(letterText(v0, type))}</pre><div class="aa">${abtn("sent", v0, "Mark letter sent", "paper-plane-tilt", type)}</div></div>`]));
    }
  }
  if (t.dataset.ask) { return quiet(send(t.dataset.ask)); }
  if (t.dataset.men) return pick(t.dataset.men);
  if (t.dataset.th) { S.tid = +t.dataset.th; return renderAgent(); }
  if (t.classList.contains("tab")) { if (t.dataset.v === "dash") S.proj = ""; return go(t.dataset.v); }
  if (t.dataset.p) { S.proj = t.dataset.p; return go("tracker"); }
  if (t.dataset.proj !== undefined) { S.proj = t.dataset.proj; S.f.site = ""; return render(); }
  if (v0) { S.open = v0.key; S.from = t.closest("#agent") ? S.tid : null; if (S.from) sheet(false); return render(); }
  if (t.dataset.role) { S.role = +t.dataset.role; return render(); }
  if (t.dataset.qk !== undefined) { S.qk = t.dataset.qk; return render(); }
  if (t.id === "newth") { newThread(); return $("#msg").focus(); }
  if (t.id === "sendm") { const i = $("#msg"), x = i.value; i.value = ""; $("#mpop").hidden = true; return quiet(send(x)); }
  if (t.id === "fab") return sheet(true);
  if (t.id === "agclose") return sheet(false);
  const v = S.open && V(S.open);
  if (t.id === "pclose") { S.open = null; S.from = null; return render(); }
  if (!v) return;
  if (t.id === "dl") { const type = $("#ltype").value; S.letter = { k: v.key, type, text: letterText(v, type) }; drawer(); $(".letter").scrollIntoView({ block: "nearest" }); }
  if (t.id === "lsend") { S.letter.sent = true; sendLetter(v, S.letter.type, S.from); }
  if (t.id === "done") markDone(v, S.from);
});
document.addEventListener("input", e => {
  const id = e.target.id, f = S.f;
  if (id === "msg") return pop();
  if (id === "fq") f.q = e.target.value;
  else if (id === "fsite") f.site = e.target.value;
  else if (id === "fst") f.status = e.target.value;
  else if (id === "fod") f.od = e.target.checked;
  else return;
  rows();
});
document.addEventListener("keydown", e => {
  if (e.target.id === "msg") {
    const box = $("#mpop");
    if (e.key === "Enter" && !box.hidden) { e.preventDefault(); return pick(box.querySelector(".mo").dataset.men); }
    if (e.key === "Enter") { e.preventDefault(); return $("#sendm").click(); }
    if (e.key === "Escape") return box.hidden = true;
  }
  if (e.key === "Escape" && S.open) { S.open = null; render(); }
});

/* ---------- story mode: 5 scenes that drive the real UI ---------- */
const LOOP = window.self !== window.top || /[?&]preview/.test(location.search);
const KEY = "308-0021|1";
async function tap(el) { if (!el) return; if (!FF) { el.classList.add("tap"); await z(500); el.classList.remove("tap"); } el.click(); }
async function typeIn(text) { const i = $("#msg"); i.value = ""; for (let k = 1; k <= text.length; k++) { i.value = text.slice(0, k); if (!FF && k <= 7) pop(); await z(42); } $("#mpop").hidden = true; }
const hl = (sel, on = true) => { const el = $(sel); if (el) el.classList.toggle("hl", on); };
const narrow = () => innerWidth < 760;
const SC = [
  { t: "Four projects, one screen.", run: async () => {
    S.open = null; S.from = null; S.proj = ""; sheet(false); go("dash");
    await z(700); hl('.pc[data-p="B"]'); await z(3600);
  } },
  { t: "Ask, don't dig.", run: async () => {
    if (narrow()) sheet(true);
    newThread(); await z(500);
    await typeIn("@agent what should be done today?"); await z(300);
    $("#msg").value = ""; await send("@agent what should be done today?"); await z(1600);
  } },
  { t: "Four systems, checked against each other.", run: async () => {
    await tap($(`#msgs .vl[data-k="${KEY}"]`)); await z(700);
    hl("#drawer .srcs"); await z(3800);
  } },
  { t: "One click from flag to letter.", run: async () => {
    hl("#drawer .srcs", false);
    $("#ltype").value = "Missing images"; await tap($("#dl")); await z(1800);
    await tap($("#lsend")); await z(1600);
    S.open = null; S.from = null; go("audit"); if (narrow()) sheet(true); await z(3000);
  } },
  { t: "Nothing slips.", run: async () => {
    sheet(false); go("dash"); hl('.pc[data-p="B"]'); await z(900);
    reupload(V(KEY)); hl('.pc[data-p="B"]'); await z(1800);
    if (narrow()) sheet(true);
    const th = newThread("Weekly summary"), r = aWeek();
    await post(th.id, r.steps, r.blocks); await z(2600);
  } },
];
function storyBar() {
  const el = $("#story"), i = S.scene;
  el.classList.toggle("off", !S.story);
  el.innerHTML = S.story
    ? `<span class="sn">${i + 1}/${SC.length}</span><b class="sc">${SC[i].t}</b><span class="sd">${SC.map((_, j) => `<button class="${j === i ? "on" : j < i ? "past" : ""}" data-sc="${j}" aria-label="Scene ${j + 1}"></button>`).join("")}</span>
       <button class="sb" id="sback" aria-label="Back"${i ? "" : " disabled"}><i class="ph ph-caret-left"></i></button><button class="sb" id="snext" aria-label="Next"><i class="ph ph-caret-right"></i></button><button class="se" id="sexit">Explore freely</button>`
    : `<button class="se" id="sreplay"><i class="ph ph-play"></i>Replay story</button>`;
}
async function story(from = 0, still = false) {
  const g = ++gen;
  FF = true;
  init(); S.story = true; S.scene = from; render();
  try {
    for (let i = 0; i < from; i++) { S.scene = i; await SC[i].run(); }
    for (let i = from; i < SC.length; i++) {
      S.scene = i; storyBar(); FF = still;
      await SC[i].run();
      FF = false;
      if (still) return;
      $$(".hl").forEach(x => x.classList.remove("hl"));
    }
    if (g !== gen) return;
    if (LOOP) return story(0);
    exitStory();
  } catch (e) { if (e !== STOP) throw e; } finally { if (g === gen) FF = false; }
}
function exitStory() { gen++; FF = false; S.story = false; $$(".hl").forEach(x => x.classList.remove("hl")); storyBar(); }
$("#story").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  e.stopPropagation();
  if (b.dataset.sc) story(+b.dataset.sc);
  if (b.id === "sback") story(Math.max(0, S.scene - 1));
  if (b.id === "snext") S.scene + 1 < SC.length ? story(S.scene + 1) : exitStory();
  if (b.id === "sexit") exitStory();
  if (b.id === "sreplay") story(0);
});

document.body.insertAdjacentHTML("beforeend", `<div id="toast" role="status"></div>`);
const h = new URLSearchParams(location.hash.slice(1));
if (h.has("explore")) { init(); render(); storyBar(); if (window.self !== window.top) document.body.classList.add("embed"); }
else story(h.has("scene") ? Math.min(SC.length, Math.max(1, +h.get("scene"))) - 1 : 0, h.has("still"));
})();
