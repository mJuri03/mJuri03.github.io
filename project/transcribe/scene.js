/* Meeting agents film: Cue, a see-through Mac overlay floating over a video call, in five short scenes.
   Same engine as the search engine film: one clock drives everything; sleep() resolves against virtual time that only the
   pause button stops, a jump bumps the generation and rebuilds the stage, and #chapter=N&still fast-forwards to the end of
   scene N. Below 760px wide (or under 500px tall) the stage is 390x760 with its own layout (.mob).
   Every person, document and number in the call is made up for the demo. The menu copies the real app's labels. */
(() => {
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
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
const sleep = ms => C.ff ? Promise.resolve() : new Promise(res => C.waiters.push({ due: C.now + ms, res }));
const on = (el, cls = "on", v = true) => el && el.classList.toggle(cls, v);
async function type(el, text, ms = 22) {
  if (C.ff) { el.textContent = text; return; }
  el.classList.add("caret");
  const ch = [...text];
  for (let i = 0; i <= ch.length; i++) { el.textContent = ch.slice(0, i).join(""); await sleep(ms); }
  el.classList.remove("caret");
}

/* ---------- content (all made up) ---------- */
const CAPS = [
  ["Beyond the language barrier.", "Cue listens to both sides of the call and translates as people speak."],
  ["Ask without leaving the call.", "After a short pause, Claude jumps in with the answer from your own files, sources cited."],
  ["Pull what you need.", "Type to Cue mid-call. It searches the folder of documents you gave it, on this Mac."],
  ["Notes write themselves.", "When the call ends, Cue turns the transcript into a note in both languages."],
  ["Behind the screen.", "Two audio lanes, speech recognition on the Mac, then translation, a pause, search and the note."],
];
// Call tiles: [id, name, place, initials, hue, muted]
const PEOPLE = [
  ["han", "Dr. Han", "Seoul", "DH", 24, false],
  ["seo", "Jiwoo Seo", "Seoul", "JS", 200, true],
  ["sam", "Sam Ortiz", "Boston", "SO", 150, true],
  ["me", "Alex Kim (You)", "", "AK", 262, false],
];
const WHO = { han: ["Dr. Han", "THEM"], seo: ["Jiwoo Seo", "THEM"], sam: ["Sam Ortiz", "THEM"], me: ["Alex Kim", "ME"] };
// Utterances: [who, said, translation, said in Korean]
const U1 = [
  ["han", "지난주 판독 결과부터 간단히 공유드릴게요.", "Let me start with a quick update on last week's reads.", 1],
  ["han", "판독자 간 일치율이 92%까지 올라왔습니다.", "Agreement between readers is up to 92%.", 1],
  ["me", "Great, that's a big jump.", "좋네요, 많이 올랐네요.", 0],
];
const UQ = ["seo", "지난달 일탈 건은 어떻게 진행되고 있나요? CAPA는 종결됐나요?", "Where are we on last month's deviation? Is the CAPA closed?", 1];
const FOLDER = "Daily logs";
const KB = {
  ans: "CAPA-0142 closed Nov 28. Root cause: grader training gap. Retraining done for 4 readers.",
  src: [["CAPA-0142 Closure Report.pdf", "p. 3"], ["Deviation DV-0917.pdf", "p. 1"], ["Reader Training Log Q4.xlsx", "sheet 2"]],
  ko: "CAPA-0142는 11월 28일에 종결됐습니다. 근본 원인은 판독자 교육 미흡이었고, 판독자 4명의 재교육을 완료했습니다.",
  en: "CAPA-0142 closed on Nov 28. The root cause was a gap in grader training, and 4 readers have been retrained.",
};
const US = ["sam", "Before we wrap up, can someone pull the last audit findings for image QC?", "마무리하기 전에, 이미지 QC 관련 지난 감사 지적 사항을 누가 확인해 주실 수 있을까요?", 0];
const ASK = "@cue last audit findings for image QC";
const AUD = [
  ["2 image sets were graded before the calibration check was signed.", 1],
  ["One site still used QC checklist v3 instead of v4.", 1],
  ["5 re-grade log entries had no reviewer initials.", 2],
];
const AUDSRC = [["Internal Audit IA-26-03.pdf", "p. 6, 8"], ["Image QC Re-grade Log.xlsx", "sheet 2"]];
// The note: [English, Korean] per item; actions carry [owner EN, owner KO, date EN, date KO]
const NOTE = {
  t: ["Weekly reading review", "주간 판독 검토 회의"],
  meta: "Dec 15, 2026 · 32 min",
  att: ["Dr. Han", "Jiwoo Seo", "Sam Ortiz", "Alex Kim"],
  h: [["Decisions", "결정 사항"], ["Action items", "실행 항목"], ["Open questions", "미결 사항"]],
  dec: [["Keep the 92% reader agreement target for Q1.", "1분기에도 판독자 간 일치율 목표를 92%로 유지한다."],
    ["Use QC checklist v4 at every site from Jan 5.", "1월 5일부터 모든 사이트에서 QC 체크리스트 v4를 사용한다."]],
  act: [["Retire checklist v3 at Site 2", "사이트 2에서 체크리스트 v3 사용 중단", "Sam Ortiz", "Sam Ortiz", "Dec 20", "12월 20일"],
    ["Add reviewer initials to 5 re-grade entries", "재판독 기록 5건에 검토자 이니셜 추가", "Jiwoo Seo", "서지우", "Dec 18", "12월 18일"],
    ["Send the CAPA-0142 summary to the team", "팀에 CAPA-0142 요약 공유", "Alex Kim", "Alex Kim", "Dec 16", "12월 16일"]],
  open: [["Do the 4 retrained readers need a second calibration set?", "재교육받은 판독자 4명에게 추가 보정 세트가 필요한가?"]],
};
// Cue's menu, labels as in the real app: [section, [[label, key]]]; key marks the items the film clicks
const MENU = [
  ["Files Claude looks in", [[`Change folder\u2026 (${FOLDER})`], ["Re-read folder"]]],
  ["Meeting", [["Summary + action items", "sum"], ["Copy transcript"], ["Open meeting folder"], ["Clear chat"]]],
  ["View", [["Language", ">"], ["How often Claude jumps in", ">"], ["Translate English \u21c4 한국어", "tr"], ["Hide meeting chat (AI box only)"], ["Answer after a pause of", ">"], ["Text size", ">"], ["See-through", ">"]]],
];
// Behind the screen: [icon, title, fact]
const FLOW = [
  ["waveform", "On-device speech", "Apple SpeechAnalyzer, in Swift. One lane each for ME and THEM"],
  ["translate", "Translation", "English \u21c4 한국어, line by line, when ticked in View"],
  ["hourglass-medium", "Jump in after a pause", "How often Claude jumps in, and the pause it waits"],
  ["folder-open", "Files Claude looks in", `A local folder of your docs (${FOLDER}), indexed on this Mac`],
  ["note", "Summary + action items", "Claude writes summary, decisions, action items"],
];
// [time, op, detail, node: -1 inputs, 0.. FLOW]
const TRACE = [
  ["00:00.0", "mic.lane", "ME, Alex Kim", -1],
  ["00:00.0", "system.lane", "THEM, 3 people", -1],
  ["00:00.6", "speech.final", "on this Mac · ko-KR · \u201cCAPA는 종결됐나요?\u201d", 0],
  ["00:00.7", "translate", "ko to en · \u201cIs the CAPA closed?\u201d", 1],
  ["00:02.7", "jump.in", "question for you · 2 s pause · often", 2],
  ["00:03.1", "files.search", `${FOLDER} · 4,212 docs · 3 hits · 0.4 s`, 3],
  ["call end", "summary", "identifiers redacted · 1 transcript, 1 note", 4],
];

/* ---------- build ---------- */
const tile = ([id, name, place, ini, hue, muted]) => `<div class="tile" data-p="${id}" style="--h:${hue}">
  <span class="av">${ini}</span><span class="bars"><i></i><i></i><i></i></span>
  <span class="nm">${muted ? '<i class="ph-fill ph-microphone-slash mu"></i>' : ""}${name}${place ? `<em>${place}</em>` : ""}</span></div>`;
const noteCol = k => `<div class="ncol" lang="${k ? "ko" : "en"}">
  <h4 class="ns">${NOTE.h[0][k]}</h4><ul class="ns">${NOTE.dec.map(d => `<li>${d[k]}</li>`).join("")}</ul>
  <h4 class="ns">${NOTE.h[1][k]}</h4><ul class="ns act">${NOTE.act.map(a => `<li><i class="ph ph-square"></i><span>${a[k]}</span><em>${a[2 + k]} · ${a[4 + k]}</em></li>`).join("")}</ul>
  <h4 class="ns">${NOTE.h[2][k]}</h4><ul class="ns">${NOTE.open.map(d => `<li>${d[k]}</li>`).join("")}</ul></div>`;
const menu = () => `<div class="menu" id="menu">${MENU.map(([h, items], i) => `${i ? "<hr>" : ""}<p class="mh">${h}</p>${items.map(([l, k]) =>
  `<div class="mi"${k && k !== ">" ? ` data-k="${k}"` : ""}><i class="ck ph ph-check"></i><span>${esc(l)}</span>${k === ">" ? '<i class="ph ph-caret-right sub"></i>' : ""}</div>`).join("")}`).join("")}
  <hr><p class="mf">Show / hide anywhere: <kbd>&#8963;&#8997;C</kbd></p></div>`;
function build() {
  stage.className = "";
  stage.innerHTML = `
  ${CAPS.map(([h, p], i) => `<div class="cp" data-i="${i}"><h2>${h}</h2><p>${p}</p></div>`).join("")}
  <div class="call" id="call">
    <div class="ct"><span class="tl"><i></i><i></i><i></i></span><b>Meeting</b><span class="tm"><i class="ph-fill ph-shield-check"></i>32:04</span></div>
    <div class="grid">${PEOPLE.map(tile).join("")}</div>
    <div class="cb">
      <span class="cbt"><i class="ph ph-microphone"></i><em>Mute</em></span>
      <span class="cbt"><i class="ph ph-video-camera"></i><em>Stop video</em></span>
      <span class="cbt"><i class="ph ph-screencast"></i><em>Share</em></span>
      <span class="cbt"><i class="ph ph-users"></i><em>Participants</em><b>4</b></span>
      <span class="cbt"><i class="ph ph-chat-circle"></i><em>Chat</em></span>
      <span class="leave">Leave</span>
    </div>
    <div class="ended"><i class="ph ph-phone-x"></i><b>You left the meeting</b><span>32 min · the transcript stays with Cue</span></div>
  </div>
  <div class="cue" id="cue">
    <div class="qt"><span class="tl"><i></i><i></i><i></i></span><b><span class="mk"><i class="ph-fill ph-waveform"></i></span>Cue</b><span class="lv"><i></i><span>Listening</span></span><span class="mb"><i class="ph ph-dots-three-circle"></i></span></div>
    <div class="qv live on">
      <div class="lang"><span>English</span><i class="ph ph-arrows-left-right"></i><span>한국어</span><em>ME + THEM</em></div>
      <div class="stream"><p class="idle"><i class="ph ph-waveform"></i>Listening to both lanes</p></div>
      <div class="qin"><i class="ph ph-sparkle"></i><span class="iq"></span><kbd>&#8963;&#8997;C</kbd></div>
    </div>
    <div class="qv note">
      <div class="nwrite"><i class="ph ph-pen-nib"></i><span>Summary + action items from 32 min of transcript</span><b class="nbar"></b></div>
      <div class="nh"><div><h3>${NOTE.t[0]}</h3><p lang="ko">${NOTE.t[1]}</p></div>
        <div class="nmeta"><span>${NOTE.meta}</span><span class="att">${NOTE.att.map(a => `<em>${a}</em>`).join("")}</span></div></div>
      <div class="ntabs"><span class="t0">English</span><span class="t1">한국어</span></div>
      <div class="ncols">${noteCol(0)}${noteCol(1)}</div>
      <div class="saved"><i class="ph-fill ph-check-circle"></i>Saved to your knowledge base<span>${FOLDER} · transcript kept on this Mac</span></div>
    </div>
  </div>
  ${menu()}
  <div class="cur" id="cur"><svg viewBox="0 0 24 24"><path d="M5 3l14 8.2-6.3 1.4 3.7 7-2.6 1.3-3.6-7L5 18.5z" fill="#fff" stroke="#000" stroke-width="1.3" stroke-linejoin="round"/></svg></div>
  <div class="win" id="win">
    <div class="wt"><span class="tl"><i></i><i></i><i></i></span><b><span class="mk"><i class="ph-fill ph-waveform"></i></span>Cue</b><span class="crumb">How it works</span><span class="loc"><i class="ph ph-lock-simple"></i>Local by default</span></div>
    <div class="wb">
      <div class="flow">
        <div class="fin"><div class="fn src" data-n="-1"><b><i class="ph ph-microphone"></i>Mic</b><span>ME, your voice</span></div>
          <div class="fn src" data-n="-1"><b><i class="ph ph-speaker-high"></i>System audio</b><span>THEM, the call</span></div></div>
        ${FLOW.map(([ic, t, f], i) => `<i class="ph ph-arrow-right fa"></i><div class="fn" data-n="${i}"><b><i class="ph ph-${ic}"></i>${t}</b><span>${f}</span></div>`).join("")}
      </div>
      <div class="lower">
        <ul class="facts">
          <li><i class="ph ph-waveform"></i><span><b>Two audio lanes.</b> Mic is ME, system audio is THEM.</span></li>
          <li><i class="ph ph-cpu"></i><span><b>Speech stays on the Mac.</b> No audio goes to a cloud speech service.</span></li>
          <li><i class="ph ph-hourglass-medium"></i><span><b>Waits for a pause.</b> You set how often Claude jumps in.</span></li>
          <li><i class="ph ph-file-text"></i><span><b>One transcript per call,</b> saved locally, identifiers redacted.</span></li>
        </ul>
        <ol class="trace">${TRACE.map(([t, op, d, n]) => `<li data-n="${n}"><span class="tt">${t}</span><code>${op}</code><span>${esc(d)}</span></li>`).join("")}</ol>
      </div>
    </div>
  </div>
  <section id="end">
    <h2>Every meeting, understood and on file.</h2>
    <p>Cue listens, translates, answers from your own files and writes the note. Local by default.</p>
    <div class="recap"><div><b>2</b><span>audio lanes</span></div><div><b>0</b><span>cloud speech</span></div><div><b>2</b><span>languages live</span></div><div><b>1</b><span>note per call</span></div></div>
    <div class="ebtns"><button class="eb pri" id="replay2" type="button">Replay</button><a class="eb" href="../../index.html#work">More projects</a></div>
  </section>`;
  $("#replay2").onclick = () => { setUser(false); play(0); };
}

/* ---------- helpers ---------- */
const cap = i => $$(".cp").forEach(c => on(c, "on", +c.dataset.i === i));
const speak = p => $$(".tile").forEach(t => on(t, "spk", t.dataset.p === p));
function add(markup) { // append to Cue's stream; the stream is bottom-aligned, so older lines slide up and out
  const s = $(".stream");
  s.insertAdjacentHTML("beforeend", markup);
  const el = s.lastElementChild;
  void el.offsetWidth; on(el);
  return el;
}
async function say([p, said, tr, ko], q = false) {
  speak(p);
  const [name, lane] = WHO[p];
  const el = add(`<div class="ut ${lane === "ME" ? "me" : ""}"><div class="who"><b>${name}</b><span class="lane">${lane}</span>${q ? '<span class="qd"><i class="ph-fill ph-question"></i>Question for you</span>' : ""}</div><p class="sd" lang="${ko ? "ko" : "en"}"></p><p class="tr" lang="${ko ? "en" : "ko"}">${esc(tr)}</p></div>`);
  await type($(".sd", el), said, ko ? 48 : 26);
  await sleep(160); on(el, "tx");
  if (q) { await sleep(380); on(el, "q"); }
  await sleep(360);
}
async function point(el, ms = 600) { // glide the cursor to the middle of el (stage pixels, so it survives the scaling)
  const c = $("#cur"), r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
  c.style.transitionDuration = ms + "ms";
  c.style.transform = `translate(${(r.left + r.width / 2 - s.left) / S - 4}px,${(r.top + r.height / 2 - s.top) / S - 3}px)`;
  on(c);
  await sleep(ms + 80);
}
async function pick(k, after) { // open Cue's menu, hover down to the item, click it, close
  const m = $("#menu"), it = $(`.mi[data-k="${k}"]`);
  await point($(".mb"));
  on($(".mb"), "press"); on(m); await sleep(380);
  await point(it, 520); on(it, "hov"); await sleep(260);
  after(it); await sleep(380);
  on(m, "on", false); on($(".mb"), "press", false); on(it, "hov", false);
  on($("#cur"), "on", false);
}

/* ---------- chapters ---------- */
async function chHook() {
  cap(0);
  on($("#call"));
  await sleep(250); on($("#cue"));
  await sleep(450);
  await pick("tr", it => { on(it, "chk"); on($(".lang")); });
  await sleep(200);
  on($(".idle"), "gone");
  for (const u of U1) await say(u);
  speak(null);
  await sleep(1200);
}
async function chAsk() {
  cap(1);
  await sleep(400);
  await say(UQ, true);
  speak(null);
  const ps = add(`<div class="pause"><i class="ph ph-hourglass-medium"></i><span>Answering after a 2 s pause</span><b></b></div>`);
  await sleep(1300); on(ps, "done");
  const card = add(`<div class="kb"><div class="kh"><i class="ph ph-sparkle"></i>Claude jumped in<span><i class="ph ph-folder-simple"></i>From your knowledge base · ${FOLDER}</span></div>
    <p class="ka">${KB.ans}</p>
    <ol class="ks">${KB.src.map(([d, pg], i) => `<li><b>${i + 1}</b><span>${d}</span><em>${pg}</em></li>`).join("")}</ol>
    <div class="sr"><span>Suggested reply</span><p lang="ko">${KB.ko}</p><p class="en">${KB.en}</p></div></div>`);
  await sleep(400);
  for (const li of $$(".ks li", card)) { on(li); await sleep(220); }
  await sleep(250); on($(".sr", card));
  await sleep(400); speak("me");
  await sleep(1700);
  speak(null);
}
async function chPull() {
  cap(2);
  await sleep(400);
  await say(US);
  speak(null);
  const inp = $(".qin"), iq = $(".iq");
  on(inp, "focus");
  await type(iq, ASK, 34);
  iq.innerHTML = `<mark>@cue</mark>${esc(ASK.slice(4))}`;
  await sleep(300);
  iq.textContent = ""; on(inp, "focus", false);
  add(`<div class="ask"><span><mark>@cue</mark>${esc(ASK.slice(4))}</span></div>`);
  await sleep(300);
  const tr = add(`<div class="trc"><i class="ph ph-magnifying-glass"></i><span>searching ${FOLDER}</span></div>`);
  await sleep(700);
  $("span", tr).textContent = "searched 4,212 docs · 0.4 s · on this Mac";
  on(tr, "ok");
  const card = add(`<div class="kb au"><div class="kh"><i class="ph ph-clipboard-text"></i>Last audit · image QC<span><i class="ph ph-folder-simple"></i>${FOLDER}</span></div>
    <ul class="kl">${AUD.map(([t, n]) => `<li><span>${t}</span><b>${n}</b></li>`).join("")}</ul>
    <ol class="ks">${AUDSRC.map(([d, pg], i) => `<li class="on"><b>${i + 1}</b><span>${d}</span><em>${pg}</em></li>`).join("")}</ol></div>`);
  await sleep(300);
  for (const li of $$(".kl li", card)) { on(li); await sleep(320); }
  await sleep(1700);
}
async function chNote() {
  cap(3);
  await sleep(300);
  await point($(".leave"), 650);
  on($(".leave"), "press");
  await sleep(350);
  speak(null); on($("#call"), "over");
  $(".lv span").textContent = "Call ended";
  on($(".lv"), "idle");
  await sleep(500);
  await pick("sum", () => {});
  on(stage, "notes");
  on($(".qv.live"), "on", false); on($(".qv.note"));
  const nt = $(".qv.note");
  await sleep(250);
  on($(".nwrite", nt));
  await sleep(1000);
  on(nt, "done");
  await sleep(200);
  for (const el of $$(".nh, .ntabs, .ncols", nt)) { on(el, "in"); await sleep(140); }
  for (const el of $$(".ns", nt)) { on(el, "in"); await sleep(100); }
  await sleep(200); on($(".saved", nt), "in");
  if (MOB) { await sleep(900); on(nt, "ko"); }
  await sleep(1400);
}
async function chFlow() {
  cap(4);
  on($("#cue"), "on", false); on($("#call"), "on", false);
  await sleep(300);
  on(stage, "flowing"); on($("#win"));
  await sleep(500);
  const lit = n => $$(".fn").forEach(f => on(f, "lit", +f.dataset.n === n));
  for (const li of $$(".trace li")) {
    const n = +li.dataset.n;
    on(li); lit(n);
    $$(`.fn[data-n="${n}"]`).forEach(f => on(f, "seen"));
    await sleep(620);
  }
  lit(99);
  await sleep(300); $$(".facts li").forEach(li => on(li));
  await sleep(1500);
}
async function chEnd() {
  cap(-1); on($("#win"), "on", false);
  await sleep(150);
  on($("#end"));
  for (const el of $$("#end h2, #end p, #end .recap, #end .ebtns")) { await sleep(C.ff ? 0 : 160); on(el, "in"); }
  await sleep(3800);
}

const CH = [
  { k: "Beyond language", d: 9000, run: chHook },
  { k: "Ask", d: 7200, run: chAsk },
  { k: "Pull", d: 6900, run: chPull },
  { k: "Notes", d: 7800, run: chNote },
  { k: "Behind the screen", d: 7000, run: chFlow },
  { k: "End", d: 4600, run: chEnd },
];

/* ---------- player ---------- */
function setCh(i) {
  C.ch = i; C.chT = C.now;
  $$(".seg").forEach((s, j) => { s.classList.toggle("is-cur", j === i); s.classList.toggle("done", j < i); });
  $$(".ln").forEach(l => { const j = +l.dataset.i; on(l, "done", j < i); if (j !== i) l.querySelector("b").style.transform = ""; });
  $(".mlab span").textContent = `${String(i + 1).padStart(2, "0")} / ${CH.length}  ${CH[i].k}`;
}
async function play(from, still = false) {
  const g = ++C.gen;
  C.waiters = [];
  C.ff = true;
  build();
  stage.classList.add("ff");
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
  if (g === C.gen) play(0); // straight back in: the call fades up over the end screen, no empty frame
}

function layout() {
  const mob = innerWidth < 760 || innerHeight < 500 || (innerWidth < 1000 && innerHeight > innerWidth * 1.15);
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
