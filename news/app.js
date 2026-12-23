// The Morning: reads what tools/fetch.mjs writes each morning (data/items.json, data/fda.json) plus feeds.json and profile.md
const TOPICS = {eye:"Eye trials", bio:"Biotech", fda:"FDA", img:"Imaging AI", agent:"LLMs and agents", co:"AI companies", learn:"Learn LLMs and ML", money:"Money", self:"Self and speaking"};
const get = (f, d) => fetch(f, {cache:"no-cache"}).then(r => r.ok ? (f.endsWith(".md") ? r.text() : r.json()) : d).catch(() => d);
const [DATA, FD, FEEDS, PROFILE] = await Promise.all([get("data/items.json", {days:{}}), get("data/fda.json", {items:[], upcoming:[], months:[], watch:[]}), get("feeds.json", {topics:{}, papers:[]}), get("profile.md", "")]);
const LATEST = Object.keys(DATA.days).sort().at(-1) || new Date().toISOString().slice(0,10);
// every item from the last 30 days, newest day first, so the inbox can show saves from earlier days
const ALL = [...new Map(Object.keys(DATA.days).sort().reverse().flatMap(k => DATA.days[k].map(s => [s.id, s]))).values()];

// notes and swipes live in data/state.json so every device and visitor sees them.
// Only a browser holding the GitHub token (Sync button) can write it; the newer copy wins on load.
const KEY = "morning.v1", TOKEN = "morning.gh", API = "https://api.github.com/repos/mJuri03/mJuri03.github.io/contents/news/data/state.json";
const SHARED = await get("data/state.json", {}), LOCAL = JSON.parse(localStorage.getItem(KEY) || "{}");
const S = Object.assign({d:{},notes:{},at:{},hist:[]}, (SHARED.ts || 0) > (LOCAL.ts || 0) ? {...SHARED, vm:LOCAL.vm} : LOCAL);
let pushT;
const push = () => {
  const t = localStorage.getItem(TOKEN); if (!t) return;
  clearTimeout(pushT); pushT = setTimeout(async () => {
    const h = {Authorization:`Bearer ${t}`, Accept:"application/vnd.github+json"};
    const {vm, ...body} = S;
    const sha = (await fetch(API, {headers:h, cache:"no-store"}).then(r => r.ok ? r.json() : {})).sha;
    const r = await fetch(API, {method:"PUT", headers:h, body:JSON.stringify({message:"The Morning: notes", sha,
      content:btoa(unescape(encodeURIComponent(JSON.stringify(body))))})}).catch(() => ({ok:false}));
    syncLabel(r.ok ? "Saved online" : "Sync failed, tap to fix");
  }, 4000);
};
for (const k in S.d) if (S.d[k] === "follow") S.d[k] = "read"; // Follow up merged into To read
const save = () => {S.ts = Date.now(); S.hist = S.hist.slice(-50); localStorage.setItem(KEY, JSON.stringify(S)); push()};
let vm = S.vm || "cards", showAll = false, tab = "all", filter = "read", view = "news", itopic = "all", selId = null;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const dkey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const TODAY = new Date(), TK = dkey(TODAY);
const pd = k => new Date(k + "T12:00");
const kick = s => `<div class="kick mono"><b>${TOPICS[s.t]}</b><span>${esc(s.src.split(" · ")[0])}</span>${s.kind==="Preprint"?`<span class="pp">Not peer reviewed</span>`:""}<span>${s.kind} · ${s.min} min</span></div>`;

$("#date").textContent = pd(LATEST).toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"});
document.querySelector(".rule").textContent = DATA.updated ? "Updated " + new Date(DATA.updated).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}) : "No edition yet";

// four tabs instead of nine; the finer topic still shows on each card
const GROUP = {eye:"eye", bio:"eye", fda:"eye", img:"ai", agent:"ai", co:"ai", learn:"ai", money:"money", self:"self"};
const GNAME = {eye:"Eye, biotech and FDA", ai:"AI", money:"Money", self:"Self and speaking"};
const GSHORT = {all:"All", eye:"Eye", ai:"AI", money:"Money", self:"Self"};
const GICON = {all:"ph-squares-four", eye:"ph-eye", ai:"ph-sparkle", money:"ph-coins", self:"ph-chat-circle-text"};
// the job ranks each day's items against profile.md and flags the top ones as picks
const PICKS = FEEDS.picks || 10;
const edition = () => DATA.days[LATEST] || [];
const todays = () => showAll ? edition() : edition().filter(s => s.pick);
const queue = () => todays().filter(s => !S.d[s.id] && (tab === "all" || GROUP[s.t] === tab));

function renderTabs(){
  const left = todays().filter(s => !S.d[s.id]);
  $("#tabs").innerHTML = [["all","All"],...Object.entries(GNAME)].map(([k,v]) =>
    `<button class="tab${k===tab?" on":""}" data-t="${k}"><i class="ph ${GICON[k]}"></i><b class="fl">${v}</b><b class="sh">${GSHORT[k]}</b><span>${left.filter(s=>k==="all"||GROUP[s.t]===k).length}</span></button>`).join("");
  const mins = left.reduce((a,s)=>a+s.min,0);
  const total = todays().length;
  $("#sub").textContent = !left.length ? "You're through today's picks."
    : (left.length === total ? `${total} ${showAll ? "stories" : "picks"} today.` : `${left.length} of ${total} left.`) + ` About ${mins} minutes.`;
  $("#nNews").textContent = left.length || "";
  const extra = edition().filter(s => !S.d[s.id]).length - left.length;
  $("#more").innerHTML = showAll ? `<button data-more="0">Back to top ${PICKS}</button>` : extra > 0 ? `${extra} more came in · <button data-more="1">Show them</button>` : "Swipe or use the arrow keys";
}

function renderDeck(){
  const q = queue().slice(0,4).reverse();
  $("#deck").innerHTML = q.length ? q.map((s,i) => `
    <article class="card" data-id="${s.id}" data-depth="${q.length-1-i}">
      <div class="media${s.img ? "" : " noimg"}">${s.img
        ? `<img src="${esc(s.img)}" alt="" draggable="false" referrerpolicy="no-referrer" onerror="this.parentElement.classList.add('noimg')"><div class="cover"><span class="mono">${TOPICS[s.t]} · ${s.kind}</span><b>${esc(s.term[0])}</b></div>${s.kind==="Video"?`<span class="play"><i class="ph ph-play"></i></span>`:""}`
        : `<div class="cover"><span class="mono">${TOPICS[s.t]} · ${s.kind}</span><b>${esc(s.term[0])}</b></div>`}</div>
      <div class="cb">
      ${kick(s)}
      <h2><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.h)}</a></h2>
      <p class="what">${esc(s.what)}</p>
      <button class="mebtn">Why does this matter to me? <i class="ph ph-arrow-right"></i></button>
      <p class="why">${esc(s.why)}</p>
      <div class="term"><span class="mono">Word to know</span><b>${esc(s.term[0])}</b><span>${esc(s.term[1])}</span></div>
      <a class="go" href="${esc(s.url)}" target="_blank" rel="noopener">Read full article<span>${esc(s.src.split(" · ")[0])}</span><i class="ph ph-arrow-up-right"></i></a>
      </div>
      <div class="me">
        <header class="mono">Why this matters to you<button class="meclose" aria-label="Close"><i class="ph ph-x"></i></button></header>
        <dl>
          <dt>Your goal</dt><dd class="goal">${esc(s.me.goal)}</dd>
          ${s.me.to.length ? `<dt>Links to</dt><dd class="chips">${s.me.to.map(x => `<span>${esc(x)}</span>`).join("")}</dd>` : ""}
          <dt>Try this</dt><dd>${esc(s.me.try)}</dd>
        </dl>
        <small>Based on your profile on the Interests tab.</small>
      </div>
      <div class="stamp"></div>
    </article>`).join("")
    : `<div class="empty"><b>All caught up.</b><span>Pick another topic, or come back tomorrow.</span></div>`;
  const top = $('#deck .card[data-depth="0"]');
  if (top) drag(top);
  renderTable();
}

const ST2 = {read:"To read", skip:"Skipped", done:"Read"};
function renderTable(){
  $("#deckview").classList.toggle("tmode", vm === "table");
  document.querySelectorAll("#seg button").forEach(b => b.classList.toggle("on", b.dataset.vm === vm));
  const rows = todays().filter(s => tab === "all" || GROUP[s.t] === tab);
  const done = rows.filter(s => S.d[s.id]).length;
  $("#vinfo").textContent = `${rows.length} stories · ${done} sorted`;
  $("#tbl").innerHTML = !rows.length ? `<div class="none">Nothing here today.</div>` : `<table>
    <thead><tr><th>Topic</th><th>Story</th><th>Source</th><th></th></tr></thead>
    <tbody>${rows.map(s => {const st = S.d[s.id]; return `<tr class="${st?"dec":""}" data-id="${s.id}">
      <td class="c-tp"><span class="tp"><i class="ph ${GICON[GROUP[s.t]]}"></i>${TOPICS[s.t]}</span></td>
      <td><b><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.h)}</a></b><small>${esc(s.what)}</small></td>
      <td class="c-src"><span class="src">${esc(s.src)}<span>${s.kind}${s.kind==="Preprint"?", not peer reviewed":""} · ${s.min} min</span></span></td>
      <td><div class="ra">${st ? `<span class="tg ${st}">${ST2[st]}</span><button data-r="undo" title="Undo"><i class="ph ph-arrow-counter-clockwise"></i></button>`
        : `<button data-r="done" title="Already read"><i class="ph ph-check"></i></button><button data-r="skip" title="Skip"><i class="ph ph-x"></i></button><button data-r="read" title="Save to To read"><i class="ph ph-tray"></i></button>`}</div></td>
    </tr>`}).join("")}</tbody></table>`;
}

const FOLDER = {all:"All", read:"To read", done:"Read"};
function renderInbox(){
  const counts = {read:0,done:0,all:0};
  Object.values(S.d).forEach(v => {counts.all++; if (v in counts) counts[v]++});
  $("#nInbox").textContent = counts.read || "";
  document.querySelectorAll("#side button[data-go]").forEach(b => {
    b.classList.toggle("on", b.dataset.go === view && (view !== "inbox" || b.dataset.f === filter));
    if (b.dataset.f) b.querySelector("span").textContent = counts[b.dataset.f] || "";
  });
  const inFolder = ALL.filter(s => filter === "all" ? S.d[s.id] : S.d[s.id] === filter);
  const used = Object.keys(TOPICS).filter(k => inFolder.some(s => s.t === k));
  const isP = s => !!s.q, match = s => itopic === "all" || (itopic === "papers" ? isP(s) : s.t === itopic);
  if (itopic !== "all" && itopic !== "papers" && !used.includes(itopic)) itopic = "all";
  $("#stopics").innerHTML = used.length < 2 ? "" : `<div class="sh mono">Topics</div>` + [["all","All topics"], ...used.map(k => [k, TOPICS[k]])].map(([k,v]) =>
    `<button data-tp="${k}" class="${k===itopic?"on":""}"><i class="dot"></i>${v}<span>${k==="all" ? inFolder.length : inFolder.filter(s=>s.t===k).length}</span></button>`).join("")
    + (inFolder.some(isP) ? `<div class="sh mono">Type</div><button data-tp="papers" class="${itopic==="papers"?"on":""}"><i class="ph ph-books"></i>Papers<span>${inFolder.filter(isP).length}</span></button>` : "");
  const list = inFolder.filter(match);
  if (!list.some(s => s.id === selId)) selId = list[0]?.id || null;
  $("#ititle").textContent = FOLDER[filter];
  $("#icount").textContent = list.length ? `${list.length} item${list.length>1?"s":""}` : "";
  $("#rows").innerHTML = list.length ? list.map(s => `
    <li><button class="irow${s.id===selId?" on":""}${filter==="done"?" done":""}" data-id="${s.id}">
      <span class="k mono">${TOPICS[s.t]} · ${esc(s.src)}</span>
      <b>${esc(s.h)}</b>
      <span class="m">${filter === "all" ? `<span class="tg ${S.d[s.id]}">${ST2[S.d[s.id]]}</span> ` : ""}${s.kind} · ${s.min} min${S.notes[s.id] ? ` <i class="ph ph-note-pencil" title="Has notes"></i>` : ""}</span>
    </button></li>`).join("")
    : `<li class="none">${{all:"Nothing sorted yet. Swipe a story on Today.",read:"Swipe right on a story or paper to save it here.",done:"Nothing read yet. Swipe left on a story you already read, or mark a saved one read."}[filter]}</li>`;
  const s = ALL.find(x => x.id === selId);
  $("#idetail").innerHTML = !s ? `<div class="none">Nothing selected.</div>` : `<div class="dwrap" data-id="${s.id}">
    <div class="tools">
      <button class="iback"><i class="ph ph-caret-left"></i>Back</button>
      <a class="pri" href="${esc(s.url)}" target="_blank" rel="noopener"><i class="ph ph-arrow-up-right"></i>Open source</a>
      ${S.d[s.id] !== "done" ? `<button data-m="done"><i class="ph ph-check"></i>Mark read</button>` : ""}${S.d[s.id] !== "read" ? `<button data-m="read"><i class="ph ph-tray"></i>Move to To read</button>` : ""}
      <button data-m="del"><i class="ph ph-trash"></i>Remove</button>
    </div>
    ${kick(s)}
    <h2>${esc(s.h)}</h2>
    <p class="what">${esc(s.what)}</p>
    <h3>Why this matters to you</h3><p class="why">${esc(s.why)}</p>
    <dl class="mebox"><dt>Your goal</dt><dd class="goal">${esc(s.me.goal)}</dd>
      ${s.me.to.length ? `<dt>Links to</dt><dd class="chips">${s.me.to.map(x => `<span>${esc(x)}</span>`).join("")}</dd>` : ""}
      <dt>Try this</dt><dd>${esc(s.me.try)}</dd></dl>
    <div class="term"><span class="mono">Word to know</span><b>${esc(s.term[0])}</b><span>${esc(s.term[1])}</span></div>
    <h3>Notes</h3>
    <textarea placeholder="Notes, questions, what to look up next">${esc(S.notes[s.id] || "")}</textarea>
    <span class="saved mono"></span>
  </div>`;
}

// calendar
const ST = {done:"Read", read:"To read", skip:"Skipped", new:"Not seen"};
const ORDER = ["done","read","skip","new"];
let cm = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1), sel = TK;
const dayItems = k => (DATA.days[k] || []).map(s => ({t:s.t, h:s.h, st:S.d[s.id]||"new", note:S.notes[s.id]||"", paper:!!s.q}));
const tally = items => {const c = {in:items.length,done:0,read:0,skip:0,new:0,notes:0}; items.forEach(i => {c[i.st]++; if (i.note) c.notes++}); return c};

function renderCal(){
  const y = cm.getFullYear(), m = cm.getMonth(), days = new Date(y, m+1, 0).getDate(), lead = (cm.getDay()+6)%7;
  $("#mname").textContent = cm.toLocaleDateString("en-US",{month:"long",year:"numeric"});
  const keys = Array.from({length:days}, (_,i) => dkey(new Date(y, m, i+1)));
  const month = tally(keys.flatMap(dayItems));
  let streak = 0; for (let d = new Date(TODAY); tally(dayItems(dkey(d))).done; d.setDate(d.getDate()-1)) streak++;
  $("#stats").innerHTML = [[month.in,"Came in","ph-tray-arrow-down"],[month.done,"Read","ph-check-circle ok"],[month.read,"Saved for later","ph-bookmark-simple acc"],[month.skip,"Skipped","ph-x"],[month.new,"Not seen","ph-eye-slash"],[streak,"Days in a row","ph-fire warn"]]
    .map(([n,l,ic]) => `<div><i class="ph ${ic}"></i><b>${n}</b><span>${l}</span></div>`).join("");
  const dows = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d => `<div class="dow mono">${d}</div>`).join("");
  const blanks = Array.from({length:lead}, () => `<div class="day off"></div>`).join("");
  $("#grid").innerHTML = dows + blanks + keys.map((k,i) => {
    if (k > TK) return `<div class="day fut"><span class="d"><span>${i+1}</span></span></div>`;
    const c = tally(dayItems(k));
    const bar = c.in ? ORDER.map(s => c[s] ? `<i style="width:${c[s]/c.in*100}%;background:var(--s-${s==="new"?"x":s},transparent)"></i>` : "").join("") : "";
    return `<button class="day${k===TK?" today":""}${k===sel?" sel":""}" data-k="${k}">
      <span class="d"><b>${i+1}</b><span>${c.in ? c.in+" in" : ""}</span></span>
      <span class="r"><b>${c.done}</b> read${c.notes ? ` · ${c.notes} note${c.notes>1?"s":""}` : ""}</span>
      <span class="sbar">${bar}</span></button>`;
  }).join("");
  const items = dayItems(sel), c = tally(items);
  const [yy,mm,dd] = sel.split("-").map(Number);
  $("#dlist").innerHTML = `<h3>${new Date(yy,mm-1,dd).toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}</h3>
    <p>${c.in ? ORDER.filter(s=>c[s]).map(s=>`${c[s]} ${ST[s].toLowerCase()}`).join(" · ") + ` of ${c.in} that came in` : "Nothing came in."}</p>
    <ul>${[...items].sort((a,b) => ORDER.indexOf(a.st)-ORDER.indexOf(b.st)).map(i => `
      <li><span class="tg ${i.st}">${ST[i.st]}</span>
        <div><b>${esc(i.h)}</b><span class="k">${TOPICS[i.t]}${i.paper ? " · Paper" : ""}</span>${i.note ? `<div class="nt">${esc(i.note)}</div>` : ""}</div>
        ${i.note ? `<i class="ph ph-note-pencil" title="Has notes"></i>` : "<span></span>"}</li>`).join("")}</ul>`;
}

// FDA data comes from fda.json: Exa-summarized FDA news, openFDA approvals, upcoming dates and the watchlist in feeds.json
const FTYPE = {approval:"Approval", crl:"Rejection", guidance:"Guidance", warning:"Warning letter", recall:"Recall", adcomm:"Advisory vote", policy:"Policy"};
const FPLURAL = {approval:"Approvals", crl:"Rejections", guidance:"Guidances", warning:"Warning letters", recall:"Recalls", adcomm:"Advisory votes"};
const FICON = {approval:"ph-check-circle ok", crl:"ph-x-circle warn", guidance:"ph-book-open acc", warning:"ph-warning warn", recall:"ph-arrow-u-up-left warn", adcomm:"ph-users-three acc"};
const FAREA = {eye:"Eye", bio:"Drugs and biotech", ai:"AI and digital", dev:"Devices"};
const daysTo = k => Math.round((pd(k) - pd(TK)) / 864e5);
let ftype = "all";
function renderFDA(){
  $("#fupd").textContent = FD.updated ? "Updated " + new Date(FD.updated).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}) : "";
  const recent = FD.items.filter(f => daysTo(f.date) >= -30);
  const c = {}, ac = {}; recent.forEach(f => {c[f.type] = (c[f.type]||0) + 1; ac[f.area] = (ac[f.area]||0) + 1});
  $("#fstats").innerHTML = Object.keys(FPLURAL).map(t => `<div><i class="ph ${FICON[t]}"></i><b>${c[t]||0}</b><span>${FPLURAL[t]}</span></div>`).join("");
  // plain-words analysis, counted from the data rather than written by hand
  const M = FD.months, cur = M.at(-1)?.n || 0, avg = M.length > 1 ? Math.round(M.slice(0,-1).reduce((a,m) => a+m.n, 0) / (M.length-1)) : 0;
  const top = Object.entries(ac).sort((a,b) => b[1]-a[1])[0];
  const latest = a => recent.find(f => f.area === a);
  const eye = latest("eye"), ai = latest("ai");
  $("#ftakes").innerHTML = [
    `<b>${recent.length} moves in 30 days.</b> ${c.approval||0} approvals, ${c.crl||0} rejections, ${c.warning||0} warning letters, ${c.guidance||0} guidances.${top ? ` Busiest area: ${FAREA[top[0]].toLowerCase()} (${top[1]}).` : ""}`,
    `<b>New drug approvals:</b> ${cur} so far this month, against a monthly average of ${avg}.`,
    eye ? `<b>Eye:</b> ${esc(eye.h)}` : `<b>Eye:</b> no eye moves in the last 30 days.`,
    ai ? `<b>AI and digital:</b> ${esc(ai.h)}` : `<b>AI and digital:</b> nothing new in the last 30 days.`
  ].map(x => `<li>${x}</li>`).join("");
  const max = Math.max(1, ...M.map(m => m.n));
  const names = M.map(m => pd(m.month + "-01").toLocaleDateString("en-US",{month:"short"}));
  $("#fchart").setAttribute("aria-label", "New brand-name drug and biologic approvals per month: " + M.map((m,i) => `${names[i]} ${m.n}`).join(", "));
  $("#fchart").innerHTML = M.map((m,i) => `<span class="b${i===M.length-1?" last":""}" title="${names[i]}: ${m.n} approvals${i===M.length-1?" so far":""}"><em style="bottom:calc(${m.n/max*100}% + 4px)">${m.n}</em><i style="height:${m.n/max*100}%"></i></span>`).join("");
  $("#faxis").innerHTML = names.map(n => `<span>${n[0]}</span>`).join("");
  $("#fsoon").innerHTML = FD.upcoming.length ? FD.upcoming.map(u => {const d = pd(u.date); return `<li><span class="dt">${d.toLocaleDateString("en-US",{month:"short"})}<b>${d.getDate()}</b></span><div><strong><a href="${esc(u.url)}" target="_blank" rel="noopener">${esc(u.what)}</a></strong><span>${FAREA[u.area]||""} · in ${daysTo(u.date)} days</span></div></li>`}).join("") : `<li class="none">No dates found this week.</li>`;
  $("#fwatch").innerHTML = FD.watch.map(w => `<div class="wc"><b>${esc(w.name)}</b><span>${esc(w.who)}</span>
    <div class="steps">${w.steps.map((_,i) => `<i class="${i<=w.at?"on":""}"></i>`).join("")}</div>
    <div class="slbl">${w.steps.map(x => `<span>${esc(x)}</span>`).join("")}</div><span class="nx">${esc(w.next)}</span></div>`).join("");
  const list = FD.items.filter(f => ftype === "all" || f.type === ftype || f.area === ftype);
  $("#fcount").textContent = list.length;
  $("#ffeed").innerHTML = list.map(f => `<li><button class="frow"><span class="dt">${pd(f.date).toLocaleDateString("en-US",{month:"short", day:"numeric"})}</span><span class="tg t-${f.type}">${FTYPE[f.type]}</span><b>${esc(f.h)}</b><span class="ar">${FAREA[f.area]}</span></button>
    <div class="fx"><p><span class="lbl">In plain words</span>${esc(f.plain)}</p>${f.me ? `<p><span class="lbl">For you</span>${esc(f.me)}</p>` : ""}<p><a class="src" href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.src)} <i class="ph ph-arrow-up-right"></i></a></p></div></li>`).join("");
  const all = {}, aall = {}; FD.items.forEach(f => {all[f.type] = (all[f.type]||0) + 1; aall[f.area] = (aall[f.area]||0) + 1});
  const btn = (k,v,n) => `<button data-ft="${k}" class="${k===ftype?"on":""}"><i class="dot"></i>${v}<span>${n}</span></button>`;
  $("#sfda").innerHTML = `<div class="sh mono">Type</div>` + btn("all","Everything",FD.items.length)
    + Object.keys(FTYPE).filter(t => all[t]).map(t => btn(t, FTYPE[t], all[t])).join("")
    + `<div class="sh mono">Area</div>` + Object.keys(FAREA).filter(a => aall[a]).map(a => btn(a, FAREA[a], aall[a])).join("");
}

function renderInts(){
  $("#bars").innerHTML = Object.entries(GNAME).map(([k,v]) => {
    const seen = ALL.filter(s => GROUP[s.t]===k && S.d[s.id]);
    const kept = seen.filter(s => S.d[s.id] !== "skip").length;
    const pct = seen.length ? Math.round(kept/seen.length*100) : 0;
    return `<li><span class="lbl">${v}</span><span class="bar"><i style="width:${pct}%"></i></span><span class="mono">${seen.length ? `${kept} of ${seen.length} kept` : "Not yet"}</span></li>`;
  }).join("");
  $("#srcs").innerHTML = Object.entries(FEEDS.topics).flatMap(([k,qs]) => qs.map(q => `<li><b>${TOPICS[k]}</b><span>${esc(q.q)}${q.domains ? ` · ${esc(q.domains.join(", "))}` : ""}</span></li>`)).join("");
  $("#qs").innerHTML = FEEDS.papers.map(p => `<li><b>${esc(p.name)}</b><span>${esc(p.q)}</span></li>`).join("");
}

const render = () => {renderTabs(); renderDeck(); renderInbox(); renderFDA(); renderCal(); renderInts()};

const STAMP = {read:["To read","#2f5bd3"], done:["Read","#15803d"], skip:["Skip","#9a9aa5"]};
function decide(a, card = $('#deck .card[data-depth="0"]')){
  if (!card) return;
  const out = {read:"translate(140%,0) rotate(14deg)", done:"translate(-140%,0) rotate(-14deg)", skip:"translate(0,-130%)"}[a];
  const st = card.querySelector(".stamp"); st.textContent = STAMP[a][0]; st.style.color = STAMP[a][1]; st.style.opacity = 1;
  card.classList.remove("drag"); card.style.transform = out; card.style.opacity = 0;
  S.d[card.dataset.id] = a; S.at[card.dataset.id] = TK; S.hist.push(card.dataset.id); save();
  setTimeout(render, 280);
}

function drag(card){
  let x0, y0, dx = 0, dy = 0, on = false;
  const st = card.querySelector(".stamp");
  card.onpointerdown = e => {if (e.target.closest(".mebtn,.me,a")) return; on = true; x0 = e.clientX; y0 = e.clientY; card.setPointerCapture(e.pointerId); card.classList.add("drag")};
  card.onpointermove = e => {
    if (!on) return;
    dx = e.clientX - x0; dy = e.clientY - y0;
    card.style.transform = `translate(${dx}px,${Math.min(dy,0)}px) rotate(${dx/22}deg)`;
    const a = dy < -60 && -dy > Math.abs(dx) ? "skip" : dx > 0 ? "read" : "done";
    st.textContent = STAMP[a][0]; st.style.color = STAMP[a][1];
    st.style.opacity = Math.min(Math.max(Math.abs(dx), -dy) / 110, 1);
  };
  card.onpointerup = card.onpointercancel = () => {
    if (!on) return; on = false;
    if (dy < -90 && -dy > Math.abs(dx)) return decide("skip", card);
    if (Math.abs(dx) > 110) return decide(dx > 0 ? "read" : "done", card);
    card.classList.remove("drag"); card.style.transform = ""; st.style.opacity = 0;
  };
}

document.querySelectorAll(".act[data-a]").forEach(b => b.onclick = () => decide(b.dataset.a));
$("#undo").onclick = $(".act.un").onclick = () => {const id = S.hist.pop(); if (id){delete S.d[id]; delete S.at[id]; save(); render()}};
addEventListener("keydown", e => {
  if (e.target.tagName === "TEXTAREA") return;
  if (view === "inbox" && (e.key === "ArrowDown" || e.key === "ArrowUp")){
    const ids = [...document.querySelectorAll(".irow")].map(b => b.dataset.id), i = ids.indexOf(selId) + (e.key === "ArrowDown" ? 1 : -1);
    if (ids[i]){e.preventDefault(); selId = ids[i]; renderInbox(); $(".irow.on")?.scrollIntoView({block:"nearest"})}
    return;
  }
  if (!$("#deckview").classList.contains("on")) return;
  const a = {ArrowRight:"read", ArrowLeft:"done", ArrowUp:"skip"}[e.key];
  if (a){e.preventDefault(); decide(a)}
});
$("#seg").onclick = e => {const b = e.target.closest("[data-vm]"); if (b){vm = S.vm = b.dataset.vm; save(); renderTable()}};
$("#tbl").onclick = e => {
  const b = e.target.closest("[data-r]"); if (!b) return;
  const id = b.closest("tr").dataset.id;
  if (b.dataset.r === "undo"){delete S.d[id]; delete S.at[id]} else {S.d[id] = b.dataset.r; S.at[id] = TK; S.hist.push(id)}
  save(); render();
};
$("#more").onclick = e => {const b = e.target.closest("[data-more]"); if (b){showAll = b.dataset.more === "1"; tab = "all"; render()}};
$("#tabs").onclick = e => {const b = e.target.closest(".tab"); if (b){tab = b.dataset.t; render()}};
function go(v){
  const deck = v === "news";
  view = v;
  document.body.classList.toggle("app", !deck);
  document.body.dataset.view = v;
  document.querySelectorAll(".secs button").forEach(x => x.classList.toggle("on", x.dataset.v === v || (x.hasAttribute("data-track") && ["fda","cal","ints"].includes(v))));
  document.querySelectorAll(".view").forEach(x => x.classList.toggle("on", x.dataset.v === (deck ? "deck" : v)));
  $("#inbox").classList.remove("showd");
  render();
}
document.querySelectorAll(".secs button").forEach(b => b.onclick = () => go(b.dataset.v));
$("#side").onclick = e => {
  const b = e.target.closest("button"); if (!b || b.id === "export" || b.id === "sync") return;
  if (b.dataset.tp){itopic = b.dataset.tp; selId = null; return renderInbox()}
  if (b.dataset.ft) return;
  if (b.dataset.f){filter = b.dataset.f; itopic = "all"; selId = null}
  go(b.dataset.go);
};
$("#ffeed").onclick = e => {const b = e.target.closest(".frow"); if (b) b.parentElement.classList.toggle("open")};
$("#sfda").onclick = e => {const b = e.target.closest("[data-ft]"); if (b){ftype = b.dataset.ft; renderFDA()}};
$("#rows").onclick = e => {const b = e.target.closest(".irow"); if (b){selId = b.dataset.id; $("#inbox").classList.add("showd"); renderInbox()}};
$("#idetail").onclick = e => {
  if (e.target.closest(".iback")) return $("#inbox").classList.remove("showd");
  const b = e.target.closest("button[data-m]"); if (!b) return;
  const id = b.closest(".dwrap").dataset.id;
  if (b.dataset.m === "del") delete S.d[id]; else S.d[id] = b.dataset.m;
  selId = null; $("#inbox").classList.remove("showd"); save(); render();
};
$("#idetail").oninput = e => {
  if (e.target.tagName !== "TEXTAREA") return;
  S.notes[e.target.closest(".dwrap").dataset.id] = e.target.value; save();
  $("#idetail .saved").textContent = "Saved " + new Date().toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});
  const row = $(`.irow[data-id="${selId}"] .m`);
  if (row && !row.querySelector("i") && e.target.value) row.insertAdjacentHTML("beforeend", ` <i class="ph ph-note-pencil" title="Has notes"></i>`);
};
const syncLabel = t => $("#sync").lastChild.textContent = t;
syncLabel(localStorage.getItem(TOKEN) ? "Notes are online" : "Save notes online");
$("#sync").onclick = () => {
  const t = prompt("Paste your GitHub token (fine-grained, Contents read and write on mJuri03.github.io). Leave empty to stop syncing.", "");
  if (t === null) return;
  t.trim() ? localStorage.setItem(TOKEN, t.trim()) : localStorage.removeItem(TOKEN);
  syncLabel(t.trim() ? "Saving..." : "Save notes online"); save();
};
$("#export").onclick = () => {
  const md = ["# The Morning: notes", ""].concat(ALL.filter(s => S.d[s.id] || S.notes[s.id]).map(s =>
    `## ${s.h}\n${TOPICS[s.t]} · ${s.src} · ${ST[S.d[s.id]||"new"]}\n\n${S.notes[s.id] || "(no notes)"}\n`)).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([md], {type:"text/markdown"}));
  a.download = `morning-notes-${TK}.md`; a.click();
};
$("#grid").onclick = e => {const b = e.target.closest(".day[data-k]"); if (b){sel = b.dataset.k; renderCal()}};
$("#prev").onclick = () => {cm = new Date(cm.getFullYear(), cm.getMonth()-1, 1); renderCal()};
$("#next").onclick = () => {cm = new Date(cm.getFullYear(), cm.getMonth()+1, 1); renderCal()};

$("#deck").onclick = e => {
  const c = e.target.closest(".card"); if (!c) return;
  if (e.target.closest(".mebtn")) c.classList.add("open");
  if (e.target.closest(".meclose")) c.classList.remove("open");
};
$("#profile").textContent = PROFILE;
render();
if (["inbox","fda","cal","ints"].includes(location.hash.slice(1))) go(location.hash.slice(1));
