// Daily job for The Morning: asks Exa for news, papers and FDA moves, rewritten in plain words
// for the reader in profile.md, and counts FDA approvals from openFDA. Writes news/data/*.json.
// Run: EXA_API_KEY=... node news/tools/fetch.mjs   (Node 20+, no packages)
import {readFile, writeFile, mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";

const ROOT = new URL("..", import.meta.url).pathname;
const KEY = process.env.EXA_API_KEY;
if (!KEY) throw new Error("EXA_API_KEY is not set");

const cfg = JSON.parse(await readFile(ROOT + "feeds.json", "utf8"));
const profile = await readFile(ROOT + "profile.md", "utf8");
const readJson = async (f, d) => {try {return JSON.parse(await readFile(ROOT + "data/" + f, "utf8"))} catch {return d}};
const store = await readJson("items.json", {days: {}});
const fdaStore = await readJson("fda.json", {items: []});

const dayKey = (d = new Date()) => d.toLocaleDateString("en-CA", {timeZone: "America/New_York"});
const TODAY = dayKey();
const ago = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const idOf = url => createHash("sha1").update(url).digest("hex").slice(0, 10);
const host = url => new URL(url).hostname.replace(/^www\./, "");
const seen = new Set(Object.values(store.days).flat().map(i => i.url));
let spent = 0;

async function exa(body) {
  if (cfg.skipDomains?.length && !body.includeDomains) body.excludeDomains = cfg.skipDomains;
  for (let tries = 0; ; tries++) {
    const r = await fetch("https://api.exa.ai/search", {method: "POST", headers: {"x-api-key": KEY, "content-type": "application/json"}, body: JSON.stringify(body)});
    if (r.ok) {const j = await r.json(); spent += j.costDollars?.total || 0; return j.results || []}
    if (tries < 2 && (r.status === 429 || r.status >= 500)) {await new Promise(ok => setTimeout(ok, 3000 * (tries + 1))); continue}
    console.error("exa", r.status, (await r.text()).slice(0, 200), body.query);
    return [];
  }
}
const parse = s => {try {return JSON.parse(s)} catch {return null}};
// ponytail: runs n at a time; a real queue only if the query list grows past ~50
async function pool(jobs, n = 4) {
  const out = []; let i = 0;
  await Promise.all(Array.from({length: n}, async () => {while (i < jobs.length) {const k = i++; out[k] = await jobs[k]()}}));
  return out;
}

const READER = `Reader profile:\n${profile}\nWrite for this reader in plain, friendly words. No jargon; if a technical word is needed, explain it.`;
const itemSchema = {type: "object", required: ["hook", "what", "why", "term", "term_def", "goal", "links", "try", "score", "minutes"], properties: {
  hook: {type: "string", description: "Headline in plain words, at most 12 words, that makes this reader curious. Not clickbait, must be true to the source."},
  what: {type: "string", description: "What it says or what happened, 2 short sentences."},
  why: {type: "string", description: "One sentence: why this reader in particular would care."},
  term: {type: "string", description: "One word or phrase from the piece worth learning."},
  term_def: {type: "string", description: "That term explained in one plain sentence."},
  goal: {type: "string", enum: cfg.goals, description: "The reader goal this serves most."},
  links: {type: "array", items: {type: "string", enum: cfg.projects}, description: "Reader projects this relates to. Empty if none clearly do."},
  try: {type: "string", description: "One small, concrete thing the reader could do in under 30 minutes because of this."},
  score: {type: "integer", description: "1-10: how useful and new this is for this reader. 1 if the page is not a real article, video or paper (a homepage, list of links, ad, or paywall stub)."},
  minutes: {type: "integer", description: "Estimated minutes to read or watch the original."}
}};

function toItem(r, t, extra = {}) {
  const s = parse(r.summary);
  if (!s || !s.hook || s.score < 4) return null;
  const h = host(r.url);
  const kind = extra.kind || (h.includes("youtube.") ? "Video" : /arxiv|biorxiv|medrxiv|ssrn|preprints/.test(h) ? "Preprint" : "Article");
  return {id: idOf(r.url), t, url: r.url, src: h,
    img: r.image || null, date: (r.publishedDate || "").slice(0, 10), kind, min: Math.max(1, s.minutes || 4),
    h: s.hook, what: s.what, why: s.why, term: [s.term, s.term_def], me: {goal: s.goal, to: s.links || [], try: s.try}, score: s.score, ...extra};
}

// ---- news and papers
const jobs = [];
for (const [t, qs] of Object.entries(cfg.topics)) for (const q of qs) jobs.push(async () => (await exa({
  query: q.q, type: "auto", numResults: cfg.perQuery, ...(q.category && {category: q.category}), ...(q.domains && {includeDomains: q.domains}),
  startPublishedDate: ago(q.days || 3), contents: {summary: {query: READER, schema: itemSchema}}
})).map(r => seen.has(r.url) ? null : toItem(r, t)));
for (const p of cfg.papers) jobs.push(async () => (await exa({
  query: p.q, type: "auto", numResults: 3, category: "research paper", startPublishedDate: ago(cfg.paperDays),
  contents: {summary: {query: READER + " This is a research paper: 'what' says what they did and found.", schema: itemSchema}}
})).map(r => seen.has(r.url) ? null : toItem(r, p.t, {q: p.name, kind: /arxiv|biorxiv|medrxiv/.test(r.url) ? "Preprint" : "Paper"})));

const fresh = [...new Map((await pool(jobs)).flat().filter(Boolean).map(i => [i.id, i])).values()];
// keep today's earlier run if the job runs twice, then rank: best score first, at most 3 picks per front-page group
const GROUP = {eye: "eye", bio: "eye", fda: "eye", img: "ai", agent: "ai", co: "ai", learn: "ai", money: "money", self: "self"};
const all = [...new Map([...(store.days[TODAY] || []), ...fresh].map(i => [i.id, i])).values()].sort((a, b) => b.score - a.score);
// the best learning piece always makes the picks, and AI gets 4 slots (the other groups 3)
const lesson = all.findIndex(i => i.t === "learn"); if (lesson > 0) all.unshift(...all.splice(lesson, 1));
const per = {}, picks = [], rest = [];
for (const i of all) (picks.length < cfg.picks && (per[GROUP[i.t]] = (per[GROUP[i.t]] || 0) + 1) <= (GROUP[i.t] === "ai" ? 4 : 3) ? picks : rest).push(i);
// the rest of the day keeps at most 4 per topic, so one busy topic can't push the others out
const kept = {}, more = rest.filter(i => (kept[i.t] = (kept[i.t] || 0) + 1) <= 4);
store.days[TODAY] = [...picks, ...more].slice(0, cfg.keepPerDay).map((i, n) => ({...i, pick: n < picks.length}));
for (const d of Object.keys(store.days)) if (d < ago(30)) delete store.days[d];
store.updated = new Date().toISOString();

// ---- FDA
const FTYPES = ["approval", "crl", "guidance", "warning", "recall", "adcomm", "policy", "other"];
const fdaSchema = {type: "object", required: ["type", "area", "hook", "plain", "me", "score"], properties: {
  type: {type: "string", enum: FTYPES, description: "approval, crl (complete response letter or rejection), guidance (draft or final), warning (warning letter), recall, adcomm (advisory committee meeting or vote), policy (rules, leadership, priorities), other"},
  area: {type: "string", enum: ["eye", "bio", "ai", "dev"], description: "eye = ophthalmology; ai = AI, software or digital health; dev = medical devices; bio = other drugs and biologics"},
  hook: {type: "string", description: "What the FDA did, in plain words, at most 14 words."},
  plain: {type: "string", description: "What it means, 1-2 plain sentences."},
  me: {type: "string", description: "One sentence on why it matters to this reader, or what to watch."},
  score: {type: "integer", description: "1-10 how notable this FDA move is. 1 if the page is not about a specific FDA action."}
}};
const fdaNew = (await pool(cfg.fda.queries.map(q => () => exa({
  query: q.q, type: "auto", numResults: 6, ...(q.category && {category: q.category}), ...(q.domains && {includeDomains: q.domains}),
  startPublishedDate: ago(q.days), contents: {summary: {query: READER + " Describe the FDA action.", schema: fdaSchema}}
})))).flat().map(r => {const s = parse(r.summary); return s && s.score >= 4 && s.type !== "other" && {id: idOf(r.url), url: r.url, src: host(r.url), date: (r.publishedDate || TODAY).slice(0, 10), type: s.type, area: s.area, h: s.hook, plain: s.plain, me: s.me}}).filter(Boolean);

const upSchema = {type: "object", required: ["event", "date", "area"], properties: {
  event: {type: "string", description: "The upcoming FDA event in plain words, e.g. 'Decision on X for Y'. Empty if none."},
  drug: {type: "string", description: "The drug or product name, lowercase, no dosage."},
  date: {type: "string", description: "Date of the event as YYYY-MM-DD, or empty if no exact date is given."},
  area: {type: "string", enum: ["eye", "bio", "ai", "dev"]}
}};
const upcoming = (await exa({query: cfg.fda.upcoming.q, type: "auto", numResults: 10, category: cfg.fda.upcoming.category, startPublishedDate: ago(cfg.fda.upcoming.days),
  contents: {summary: {query: "Find the next FDA decision date or advisory committee date named in this page.", schema: upSchema}}}))
  .map(r => {const s = parse(r.summary); return s && s.event && /^\d{4}-\d{2}-\d{2}$/.test(s.date) && s.date >= TODAY && {what: s.event, drug: (s.drug || s.event).toLowerCase(), date: s.date, area: s.area, url: r.url}})
  .filter(Boolean).filter((u, i, a) => a.findIndex(x => x.drug === u.drug) === i).sort((a, b) => a.date < b.date ? -1 : 1).slice(0, 6);

// openFDA: first approvals of brand-name drugs and biologics (NDA, BLA) per month, last 12 months
// ponytail: one request per month, capped at 1000 records; fine while a month has far fewer matches
const months = [], approvals = [];
for (let k = 11; k >= 0; k--) {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - k);
  const ym = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}`;
  const url = `https://api.fda.gov/drug/drugsfda.json?search=submissions.submission_type:ORIG+AND+submissions.submission_status:AP+AND+submissions.submission_status_date:[${ym}01+TO+${ym}31]&limit=1000`;
  const j = await fetch(url).then(r => r.ok ? r.json() : {results: []}).catch(() => ({results: []}));
  const hits = (j.results || []).filter(r => /^(NDA|BLA)/.test(r.application_number) && r.submissions.some(s => s.submission_type === "ORIG" && s.submission_status === "AP" && (s.submission_status_date || "").startsWith(ym)));
  months.push({month: `${ym.slice(0, 4)}-${ym.slice(4)}`, n: hits.length});
  if (k <= 1) for (const r of hits) {
    const o = r.openfda || {}, p = (r.products || [])[0] || {};
    const s = r.submissions.find(s => s.submission_type === "ORIG" && s.submission_status === "AP" && s.submission_status_date.startsWith(ym));
    const date = `${s.submission_status_date.slice(0, 4)}-${s.submission_status_date.slice(4, 6)}-${s.submission_status_date.slice(6, 8)}`;
    const name = (o.brand_name || [p.brand_name || ""])[0], generic = (o.generic_name || [p.active_ingredients?.[0]?.name || ""])[0];
    if (!name) continue;
    const eye = (o.route || [p.route || ""]).join(" ").toUpperCase().includes("OPHTHALMIC");
    approvals.push({id: "ofda-" + r.application_number, url: `https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=${r.application_number.replace(/\D/g, "")}`,
      src: "openFDA", date, type: "approval", area: eye ? "eye" : "bio", h: `${name} approved${generic ? ` (${generic.toLowerCase()})` : ""}`,
      plain: `First FDA approval for this ${r.application_number.startsWith("BLA") ? "biologic" : "brand-name drug"}. Maker: ${r.sponsor_name}.`, me: eye ? "An eye approval: follow-up studies may need image reading." : ""});
  }
}

const fdaItems = [...new Map([...fdaStore.items, ...approvals, ...fdaNew].map(i => [i.id, i])).values()]
  .filter(i => i.date >= ago(60)).sort((a, b) => a.date < b.date ? 1 : -1);
const fda = {updated: store.updated, items: fdaItems, upcoming, months, watch: cfg.watch};

await mkdir(ROOT + "data", {recursive: true});
await writeFile(ROOT + "data/items.json", JSON.stringify(store));
await writeFile(ROOT + "data/fda.json", JSON.stringify(fda));
console.log(`${TODAY}: ${fresh.length} new items (${picks.length} picks), ${fdaNew.length} FDA news, ${approvals.length} approvals, ${upcoming.length} upcoming. Exa cost $${spent.toFixed(3)}`);
