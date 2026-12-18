// Builds dist/ from data.json. No dependencies: Node 24+ only.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { systemSvg } from "./src/system.mjs";

const root = new URL("./", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const write = (p, text) => writeFileSync(new URL(`dist/${p}`, root), text);
const data = JSON.parse(read("data.json"));
const { site, person } = data;

const esc = (v) =>
  String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const each = (list, fn) => list.map(fn).join("\n");
const short = (url) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const when = (d) => {
  if (!d) return "Present";
  const [y, m] = d.split("-");
  return m ? `${MONTHS[m - 1]} ${y}` : y;
};
const time = (d) => (d ? `<time datetime="${d}">${when(d)}</time>` : "Present");
const span = (r) => `${time(r.start)} – ${time(r.end)}`;

// ---------- demo: run the sample SQL for real, so the shown results are always right ----------
const db = new DatabaseSync(":memory:");
for (const t of data.demo.tables) {
  db.exec(`CREATE TABLE ${t.name} (${t.columns.join(", ")})`);
  const insert = db.prepare(`INSERT INTO ${t.name} VALUES (${t.columns.map(() => "?").join(", ")})`);
  for (const row of t.rows) insert.run(...row);
}
const table = (head, rows, caption) => `<div class="scroll" tabindex="0" role="region" aria-label="${esc(caption)}"><table>
<caption class="sr">${esc(caption)}</caption>
<thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
<tbody>${rows.map((r) => `<tr>${r.map((v) => `<td${typeof v === "number" ? ' class="n"' : ""}>${v === null ? "–" : esc(v)}</td>`).join("")}</tr>`).join("")}</tbody>
</table></div>`;
const KEYWORDS =
  /\b(SELECT|FROM|JOIN|ON|GROUP BY|ORDER BY|PARTITION BY|LIMIT|DESC|AS|WITH|WHERE|OVER|SUM|MIN|LAG|RANK|DELETE)\b/g;
const sql = (text) =>
  text.split("\n").map((l, i) => `<span class="ln" style="--i:${i}">${esc(l).replace(KEYWORDS, "<b>$1</b>")}\n</span>`).join("");

const demoTabs = data.demo.examples
  .map((x, i) => `<button type="button" role="tab" id="q${i}" aria-controls="a${i}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ""}>${esc(x.question)}</button>`)
  .join("\n");
const demoPanels = data.demo.examples
  .map((x, i) => {
    let output;
    if (x.blocked) {
      if (/^\s*(SELECT|WITH)\b/i.test(x.sql)) throw new Error(`Blocked example is read-only: ${x.question}`);
      output = `<p class="blocked">${esc(x.blocked)}</p>`;
    } else {
      const rows = db.prepare(x.sql).all();
      if (!rows.length) throw new Error(`No rows for: ${x.question}`);
      output = table(Object.keys(rows[0]), rows.map((r) => Object.values(r)), `Result: ${x.question}`);
    }
    return `<div role="tabpanel" id="a${i}" aria-labelledby="q${i}"${i ? " hidden" : ""}>
<ol class="steps"><li>Tables found: <b>${x.uses.map(esc).join(", ")}</b></li><li>SQL written</li><li>Safety check: <b>${x.blocked ? "write query, stopped" : "read-only, passed"}</b></li></ol>
<pre><code>${sql(x.sql)}</code></pre>
${output}
</div>`;
  })
  .join("\n");
const demoData = data.demo.tables
  .map((t) => `<div><h4>${esc(t.name)}</h4>${table(t.columns.map((c) => c.split(" ")[0]), t.rows, `Sample table ${t.name}`)}</div>`)
  .join("\n");

// ---------- helpers ----------
// Company names in running text become links to the company, as on the CV.
const aliases = { ArqentisTech: "ArqentisTech", FundedNext: "FundedNext", Robi: "Robi Axiata Limited", "Markopolo.ai": "Markopolo.ai", ADA: "ADA" };
const link = (text) =>
  esc(text).replace(/\b(ArqentisTech|FundedNext|Robi|Markopolo\.ai|ADA)(?![\w])/g, (m) => `<a href="${data.companies[aliases[m]].url}">${m}</a>`);
const company = (name, label = name) => `<a href="${data.companies[name].url}">${esc(label)}</a>`;
const logo = (name) => {
  const { logos, url } = data.companies[name];
  const face = (l, i) => `<span class="face${i ? " back" : ""}${l.fit ? " full" : ""}" style="background:${l.bg}"><img src="/logos/${l.src}.webp" alt="${esc(l.alt)}" width="${l.w}" height="${l.h}" loading="lazy"></span>`;
  return `<a class="logo${logos.length > 1 ? " flips" : ""}" href="${url}"><span class="card">${logos.map(face).join("")}</span></a>`;
};
const icon = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  home: icon('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'),
  work: icon('<path d="M3 8h18v12H3zM8 8V4h8v4M3 13h18"/>'),
  labs: icon('<path d="M9 3h6M10 3v6L4 20h16L14 9V3M7.5 14h9"/>'),
  industries: icon('<path d="M3 21V10l6 4v-4l6 4V4h6v17z"/>'),
  ai: icon('<path d="M12 3l2 6.5L21 12l-7 2.5L12 21l-2-6.5L3 12l7-2.5z"/>'),
  life: icon('<path d="M3 13l18-8-6 16-3-7z"/>'),
  contact: icon('<path d="M3 5h18v14H3zM3 6l9 7 9-7"/>'),
  sun: icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'),
  moon: icon('<path d="M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10z"/>'),
  pause: icon('<path d="M8 5v14M16 5v14"/>'),
  play: icon('<path d="M7 4l13 8-13 8z"/>'),
  down: icon('<path d="M12 4v12M6 11l6 6 6-6M5 21h14"/>'),
  plus: icon('<path d="M12 5v14M5 12h14"/>'),
  whatsapp: '<svg class="wa" viewBox="0 0 16 16" aria-hidden="true"><path fill="#25d366" d="M8 .5a7.5 7.5 0 0 0-6.45 11.33L.5 15.5l3.77-1.02A7.5 7.5 0 1 0 8 .5z"/><path fill="#fff" d="M5.6 4.3c-.17-.38-.35-.39-.51-.4h-.44a.84.84 0 0 0-.61.29c-.21.23-.8.78-.8 1.9s.82 2.2.93 2.36c.12.15 1.58 2.53 3.9 3.44 1.93.76 2.32.61 2.74.57.42-.04 1.35-.55 1.54-1.08.19-.53.19-.99.13-1.08-.06-.1-.21-.15-.44-.27-.23-.11-1.35-.67-1.56-.74-.21-.08-.36-.12-.51.11-.15.23-.59.74-.72.89-.13.15-.27.17-.5.06-.23-.12-.97-.36-1.84-1.14-.68-.61-1.14-1.36-1.27-1.59-.13-.23-.01-.35.1-.47.1-.1.23-.27.34-.4.11-.13.15-.23.23-.38.08-.15.04-.29-.02-.4-.06-.12-.5-1.25-.7-1.7z"/></svg>',
};
const wa = `https://wa.me/${person.phone}`;
const roleHtml = esc(person.role)
  .replace(/\bAI\b/, '<span class="c-ai">AI</span>')
  .replace(/\bData\b/, '<span class="c-data">Data</span>');
const contactButtons = () => `<p class="actions">
<a class="btn solid" data-wa href="${wa}">${I.whatsapp}Message me</a>
<a class="btn" data-mail href="mailto:${person.email}">${I.contact}Email</a>
<a class="btn" href="/${site.cv}" download>${I.down}Download CV</a>
</p>`;

// Notes for "Ask my CV": placed on the map by topic, a little spiral around each topic's centre.
const topics = { data: [23, 30], telecom: [20, 74], ai: [75, 28], backend: [78, 72], lead: [49, 50], about: [50, 88] };
const topicNames = { data: "Data", telecom: "Telecom", ai: "AI", backend: "Backend", lead: "Leading", about: "About me" };
const seen = {};
const notes = data.ask.chunks.map(([topic, text, words]) => {
  const n = (seen[topic] = (seen[topic] || 0) + 1);
  const a = n * 2.4, d = 4 + 3.1 * Math.sqrt(n);
  const [cx, cy] = topics[topic];
  return { topic, text, words, html: link(text), x: +(cx + Math.cos(a) * d).toFixed(1), y: +(cy + Math.sin(a) * d * 0.8).toFixed(1) };
});
const noteMap = `<svg class="map" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g class="rays"></g></svg>
${notes.map((n, i) => `<i class="dot t-${n.topic}" data-n="${i}" style="left:${n.x}%;top:${n.y}%"></i>`).join("")}
${Object.entries(topics).map(([t, [x, y]]) => `<span class="topic" style="left:${x}%;top:${y - 15}%">${topicNames[t]}</span>`).join("")}<i class="query"></i>`;

// Travel map: plain longitude and latitude, stretched to the panel.
const { travel } = data;
const geo = (lon, lat) => [((lon - 81) / 29.5) * 100, ((30.5 - lat) / 24.5) * 100].map((n) => +n.toFixed(1));
const home = geo(travel.home.lon, travel.home.lat);
const trips = travel.countries.map((c, i) => ({ ...c, i, spots: c.places.map(([name, lon, lat, side]) => ({ name, side, at: geo(lon, lat) })) }));

const tasks = [["extract_events", 1, 1], ["extract_billing", 1, 3], ["load_to_s3", 2, 2, [0, 1]], ["check_quality", 3, 1, [2]], ["build_tables", 3, 3, [2]], ["load_redshift", 4, 2, [3, 4]], ["refresh_reports", 5, 2, [5]]];

const dock = [["top", "Home", "home"], ["experience", "Experience", "work"], ["labs", "Labs", "labs"], ["industries", "Industries", "industries"], ["ai", "AI", "ai"], ["life", "Life", "life"], ["contact", "Contact", "contact"]];
const lab = (id, domain, title, text, stage, real) => `<article class="lab ${domain}" id="${id}" aria-labelledby="${id}-h">
<header><h3 id="${id}-h">${title}</h3><p>${text}</p></header>
<div class="stage">${stage}</div>
<p class="real"><b>For real:</b> ${real}</p>
</article>`;

const boot = `(function(d,s){try{s=localStorage.theme}catch(e){}d.dataset.theme=s||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");d.dataset.motion=matchMedia("(prefers-reduced-motion: reduce)").matches?"off":"on";d.classList.add("js")})(document.documentElement)`;
const bootHash = createHash("sha256").update(boot).digest("base64");

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  mainEntity: {
    "@type": "Person",
    name: person.name,
    alternateName: person.alias,
    jobTitle: person.role,
    description: site.description,
    url: site.url,
    email: `mailto:${person.email}`,
    address: { "@type": "PostalAddress", addressLocality: person.city, addressCountry: person.countryCode },
    sameAs: [person.linkedin, person.github],
    alumniOf: { "@type": "CollegeOrUniversity", name: data.education[0].school.split(",")[0] },
    knowsAbout: data.skills.flatMap((s) => s.items),
  },
};
const json = (v) => JSON.stringify(v).replace(/</g, "\\u003c");

const html = `<!doctype html>
<html lang="en" data-theme="light" data-motion="on">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(site.title)}</title>
<meta name="description" content="${esc(site.description)}">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'self' 'sha256-${bootHash}'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#eef0f3">
<link rel="canonical" href="${site.url}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/funnel-display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/funnel-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="alternate" type="application/json" href="/resume.json" title="Resume as JSON">
<meta property="og:type" content="profile">
<meta property="og:url" content="${site.url}">
<meta property="og:title" content="${esc(site.title)}">
<meta property="og:description" content="${esc(site.description)}">
<meta property="og:image" content="${site.url}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(`${person.name}, ${person.role}`)}">
<meta name="twitter:card" content="summary_large_image">
<script>${boot}</script>
<style>${read("src/style.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/ ?([{};,>]) ?/g, "$1")}</style>
<script type="application/ld+json">${json(jsonLd)}</script>
<script type="application/json" id="data">${json({ nodes: data.system.nodes.map(({ name, domain, text, fact }) => ({ name, domain, text, fact: link(fact) })), perDay: data.rate.perDay, notes, aiStages: data.ai.stages, wa, mail: person.email })}</script>
<script src="/main.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top wrap">
<p class="clock"><span data-clock hidden></span></p>
<div class="tools">
<button type="button" id="motion" aria-pressed="false" aria-label="Pause motion">${I.pause}${I.play}</button>
<button type="button" id="theme" aria-label="Switch between light and dark theme">${I.sun}${I.moon}</button>
</div>
</header>
<nav class="dock" aria-label="Sections">
${each(dock, ([id, name, ic]) => `<a href="#${id}">${I[ic]}<span>${name}</span></a>`)}
</nav>
<main id="main">
<section class="hero" id="top">
<div class="wrap intro">
<p class="eyebrow"><span class="live-dot" aria-hidden="true"></span>${esc(person.status)}</p>
<h1><span class="hi">I'm</span> ${esc(person.name)}.<span class="role">${roleHtml}.</span></h1>
<div>
<p>${esc(person.bio)}</p>
${contactButtons()}
</div>
</div>
<div class="scene" tabindex="0" role="region" aria-label="Diagram of a data and AI platform, from sources to people">
${systemSvg(data.system.nodes, esc)}
</div>
<div class="wrap console">
<div class="nodes" role="group" aria-label="Parts of the platform">
${each(data.system.nodes, (n, i) => `<button type="button" class="d-${n.domain}" data-pick="${i}" aria-pressed="${i === 4}">${esc(n.name)}</button>`)}
</div>
<div class="about" id="about">
<h2>${esc(data.system.nodes[4].name)}</h2>
<p>${esc(data.system.nodes[4].text)}</p>
<p class="fact">${link(data.system.nodes[4].fact)}</p>
</div>
<div class="drive">
<p class="status" role="status">This is a working sketch of the platforms I build. Press something.</p>
<div>
<button type="button" class="btn d-data" data-run="events">Send events</button>
<button type="button" class="btn d-ai" data-run="ask">Ask a question</button>
<button type="button" class="btn d-backend" data-run="spike">Spike the traffic</button>
</div>
</div>
</div>
</section>

<section class="wrap" id="experience" aria-labelledby="exp-h">
<h2 id="exp-h">Where I've worked</h2>
<ol class="jobs">
${each(data.experience, (r, i) => `<li class="job${i ? "" : " open"}">
${logo(r.company)}
<div class="what">
<h3>${esc(r.title)}</h3>
<p>${company(r.company)}, ${esc(r.where)}</p>
</div>
<p class="line">${esc(r.line)}</p>
<p class="date">${span(r)}</p>
<button type="button" class="more" aria-expanded="${!i}" aria-controls="job${i}" aria-label="Details of ${esc(r.title)} at ${esc(r.company)}">${I.plus}</button>
<div class="body" id="job${i}"><div>
${r.summary ? `<p>${esc(r.summary)}</p>` : ""}
<ul>${r.bullets.map((b) => `<li>${link(b)}</li>`).join("")}</ul>
</div></div>
</li>`)}
</ol>
${each(data.education, (e) => `<p class="edu"><b>${esc(e.degree)}</b>, ${esc(e.school)}, ${span(e)}. ${esc(e.note)}.</p>`)}
</section>

<section class="rate" aria-labelledby="rate-h">
<div class="wrap">
<h2 id="rate-h">What 50 billion records a day feels like</h2>
<p class="odo" aria-hidden="true" data-count>0</p>
<p>records would have gone through since you opened this page. That was the daily pace of one flow I looked after at ${company(data.rate.where, "Robi")}: about 578,000 every second.</p>
<ul class="numbers">
${each(data.numbers, (n) => `<li><b>${esc(n.value)}</b> ${esc(n.label)} ${company(n.where, n.short)}</li>`)}
</ul>
</div>
</section>

<section class="wrap" id="labs" aria-labelledby="labs-h">
<h2 id="labs-h">Try what I build</h2>
<p class="lead">Five small working copies of systems from my jobs. They run in your browser, so go ahead and break them.</p>

${lab("lab-dag", "data", "Break a pipeline", "Press a task to make it flaky, press again to break it. Then run the pipeline and see what Airflow does about it.",
`<div class="dag"><svg class="lines" aria-hidden="true"></svg>
${each(tasks, ([n, c, r, deps = []], i) => `<button type="button" class="task" data-task="${i}" data-deps="${deps.join(",")}" data-mode="healthy" style="--c:${c};--r:${r}"><b>${n}</b><span>healthy</span></button>`)}
</div>
<div class="bar"><button type="button" class="btn solid" id="dag-run">Run the pipeline</button><p role="status" id="dag-say">Every task is healthy. Try breaking one first.</p></div>`,
link("at FundedNext I ran 120+ of these. Moving them to one scheduler cut debugging time by ~60%."))}

${lab("lab-join", "data", "Fix a slow join", "A warehouse splits each table across machines. Choose how to split the orders, then join them to customers. Every row on the wrong machine has to travel.",
`<div class="join">
<fieldset><legend>Split orders</legend>
<label><input type="radio" name="dist" value="even" checked> evenly</label>
<label><input type="radio" name="dist" value="key"> by customer</label>
<label><input type="radio" name="dist" value="skew"> by status</label>
</fieldset>
<div class="machines">
${[["A", "D"], ["B", "E"], ["C", "F"]].map((k, i) => `<div class="machine"><h4>Machine ${i + 1}</h4><p>Customers ${k.join(" and ")}</p><div class="rows" data-m="${i}"></div></div>`).join("")}
</div>
</div>
<div class="bar"><button type="button" class="btn solid" id="join-run">Run the join</button><p role="status" id="join-say">18 orders, spread evenly. Looks fair, but is it fast?</p></div>
<div class="cost" aria-hidden="true"><i></i><span></span></div>`,
link("at FundedNext, distribution keys were part of the Redshift move that made analytics 3× faster."))}

${lab("lab-ask", "ai", "Ask my CV", "This is retrieval, the first half of RAG. Your question is compared with 24 notes about me, and the closest ones answer. If nothing is close, it says so.",
`<div class="ask">
<form id="ask-form"><label for="ask">Your question</label><div><input id="ask" type="text" maxlength="90" autocomplete="off" placeholder="Has he worked with Redshift?"><button class="btn solid" type="submit">Ask</button></div></form>
<div class="chips">${data.ask.suggestions.map((q) => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>
<div class="space" aria-hidden="true">${noteMap}</div>
<div class="reply" role="status" id="reply"><p class="say">Pick a question, or write your own.</p></div>
</div>`,
"in production I add an embedding model and a language model. Retrieval with Qdrant answers in under 200 ms. This page uses plain word matching, so nothing you type leaves your browser.")}

${lab("lab-sql", "ai", "Ask a database", esc(data.demo.note),
`<div class="play">
<div role="tablist" aria-label="Questions" aria-orientation="vertical">
${demoTabs}
</div>
<div class="screen">
${demoPanels}
</div>
</div>
<details><summary>Show the two tables</summary><div class="samples">${demoData}</div></details>`,
link("TableTalk, which I built at FundedNext, did this for 30+ people in 5 departments, with access rules per department."))}

${lab("lab-api", "backend", "Overload an API", "The service allows a burst of 20 requests and refills over time. Send too many and it protects itself. Then see why I stream answers.",
`<div class="api">
<div class="limit">
<h4>Rate limit</h4>
<div class="bucket" aria-hidden="true">${"<i></i>".repeat(20)}</div>
<p><button type="button" class="btn solid" data-send="1">Send 1</button> <button type="button" class="btn solid" data-send="15">Send 15</button></p>
<div class="codes" aria-hidden="true"></div>
<p role="status" id="api-say">20 of 20 requests left.</p>
</div>
<div class="race">
<h4>Same answer, two ways</h4>
<div class="lane"><p class="how">Wait for all of it</p><p class="out" data-out="wait"></p></div>
<div class="lane"><p class="how">Stream it</p><p class="out" data-out="stream"></p></div>
<p><button type="button" class="btn solid" id="race">Ask both</button></p>
</div>
</div>`,
"my FastAPI services allow 20 requests a minute, and streaming cut the perceived wait by ~50%. The refill here is sped up.")}
</section>

<section class="wrap" id="industries" aria-labelledby="ind-h">
<h2 id="ind-h">Same job, four different problems</h2>
<ul class="industries">
${each(data.industries, (x) => `<li>
<h3>${esc(x.name)}</h3>
<p class="hard">${esc(x.hard)}</p>
<p>${esc(x.text)}</p>
<p class="learned"><b>What it taught me:</b> ${esc(x.learned)}</p>
<p class="at">${x.where.map((w) => company(w)).join(" and ")}</p>
</li>`)}
</ul>
</section>

<section class="wrap" id="ai" aria-labelledby="ai-h">
<h2 id="ai-h">How I work with AI</h2>
<p class="lead">I build AI systems, and I also build with them every day. Step through a cycle to see who owns what and which tools plug in.</p>
<div class="ai-deck" data-stage="1" style="--p:25%;--ai-share:35%">
<div class="ai-head">
<p class="ai-badge"><span class="live-dot" aria-hidden="true"></span>Human-in-the-loop workflow</p>
<button type="button" class="ai-play" id="ai-play" aria-pressed="false">${I.play}<span>Run a cycle</span></button>
</div>
<div class="ai-rail" role="group" aria-label="Engineering workflow stages">
<span class="ai-track" aria-hidden="true"><i></i></span>
${each(data.ai.stages, (s, i) => `<button type="button" class="ai-step" data-ai-step="${i}" aria-pressed="${i === 1}">
<span class="ai-num">0${i + 1}</span>
<b>${esc(s.name)}</b>
<span class="ai-ratio">${s.me}/${100 - s.me}</span>
</button>`)}
</div>
<div class="ai-console">
<div class="ai-main">
<div class="ai-metric">
<h3 id="ai-stage-name">${esc(data.ai.stages[1].name)}</h3>
<p class="ai-pct" aria-live="polite"><span class="m">Me <b id="ai-me">${data.ai.stages[1].me}%</b></span><span class="a">AI <b id="ai-ai">${100 - data.ai.stages[1].me}%</b></span></p>
</div>
<div class="ai-segs" id="ai-segs" aria-hidden="true">${Array.from({ length: 20 }, (_, k) => `<i class="${k < Math.round(data.ai.stages[1].me / 5) ? "m" : "a"}"></i>`).join("")}</div>
<p class="ai-copy" id="ai-stage-text">${esc(data.ai.stages[1].text)}</p>
<div class="ai-roles">
<div class="ai-role me"><span>Me</span><p id="ai-me-role">${esc(data.ai.stages[1].meRole)}</p></div>
<div class="ai-role bot"><span>AI</span><p id="ai-ai-role">${esc(data.ai.stages[1].aiRole)}</p></div>
</div>
</div>
<div class="ai-trace" aria-label="Stage execution trace">
<div class="ai-trace-head"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span id="ai-trace-label">stage_02 · plan.trace</span></div>
<ol class="ai-log" id="ai-log">
${data.ai.stages[1].trace.map(([tag, msg], idx) => `<li style="--i:${idx}"><b class="tag t-${tag.toLowerCase()}">${esc(tag)}</b><span>${esc(msg)}</span></li>`).join("")}
</ol>
</div>
</div>
<div class="ai-tools-head">
<span>Connected stack</span>
<span class="ai-tools-hint" id="ai-tools-hint">Active in Plan · click a tool to inspect</span>
</div>
<div class="ai-tools" role="group" aria-label="AI tools">
${each(data.ai.tools, (t) => `<button type="button" class="ai-tool${data.ai.stages[1].tools.includes(t.id) ? " on" : ""}" data-ai-tool="${esc(t.id)}" aria-pressed="false">
<span class="ai-tool-top"><b>${esc(t.name)}</b><span class="ai-chip">${esc(t.tag)}</span></span>
<span class="ai-tool-use">${esc(t.use)}</span>
</button>`)}
</div>
</div>
</section>

<section class="wrap" id="builds" aria-labelledby="builds-h">
<h2 id="builds-h">What I build on my own time</h2>
<ul class="builds">
${each(data.builds, (b) => `<li class="${b.tag}"><h3>${esc(b.name)}</h3><p>${esc(b.text)}</p><p class="tech">${b.tech.map(esc).join(", ")}</p></li>`)}
</ul>
<h3 class="sub">Older public code</h3>
<ul class="repos">
${each(data.projects, (p) => `<li><a href="${esc(p.url)}">${esc(p.name)}</a><span>${esc(p.text)}</span></li>`)}
</ul>
<h3 class="sub">Tools I reach for</h3>
<dl class="kit">
${each(data.skills, (s) => `<div><dt>${esc(s.group)}</dt><dd>${s.items.map(esc).join(", ")}</dd></div>`)}
</dl>
</section>

<section class="wrap" id="life" aria-labelledby="life-h">
<h2 id="life-h">Away from the keyboard</h2>
<div class="life">
<article class="trips">
<header><h3>Places I've been</h3><div class="chips">${trips.map((c) => `<button type="button" data-trip="${c.i}" aria-pressed="${!c.i}">${esc(c.name)}</button>`).join("")}</div></header>
<div class="atlas" aria-hidden="true" data-notes="${esc(JSON.stringify(trips.map((c) => c.note)))}">
<svg viewBox="0 0 100 100" preserveAspectRatio="none">${trips.map((c) => c.spots.map(({ at: [x, y] }) => `<path data-c="${c.i}" d="M${home.join(" ")}Q${((home[0] + x) / 2 + (y - home[1]) * 0.18).toFixed(1)} ${((home[1] + y) / 2 - (x - home[0]) * 0.18).toFixed(1)} ${x} ${y}"/>`).join("")).join("")}</svg>
<span class="pin home" style="left:${home[0]}%;top:${home[1]}%"><b>Dhaka</b></span>
${trips.map((c) => c.spots.map((s) => `<span class="pin ${s.side}" data-c="${c.i}" style="left:${s.at[0]}%;top:${s.at[1]}%"><b>${esc(s.name)}</b></span>`).join("")).join("")}
</div>
<p class="note" role="status" id="trip-note">${esc(trips[0].note)}</p>
</article>
<article class="football">
<header><h3>Beat my keeper</h3><p>It's a tiny model that learns your habits. Pick a corner.</p></header>
<div class="goal">
<svg viewBox="0 0 300 170" aria-hidden="true"><path class="net" d="M20 160V20H280V160M20 48H280M20 76H280M20 104H280M20 132H280M52 20V160M84 20V160M116 20V160M150 20V160M184 20V160M216 20V160M248 20V160"/><path class="post" d="M18 162V18H282V162"/><g class="keeper"><path d="M-9 52l3-26h12l3 26M-24-2L0 8 24-2"/><path class="shirt" d="M-11 4h22v24h-22z"/><circle cy="-7" r="8"/></g><circle class="ball" cx="150" cy="160" r="8"/></svg>
<div class="zones">${["top left", "top centre", "top right", "bottom left", "bottom centre", "bottom right"].map((z, i) => `<button type="button" data-zone="${i}" aria-label="Shoot ${z}"></button>`).join("")}</div>
</div>
<p class="score" role="status" id="score">You 0, keeper 0</p>
<div class="guess" aria-hidden="true"><span>Where it expects you next</span><div><i></i><i></i><i></i></div></div>
<p class="note">${esc(data.football)}</p>
</article>
</div>
</section>

<section class="contact" id="contact" aria-labelledby="contact-h">
<div class="wrap">
<h2 id="contact-h">Let's talk</h2>
<p class="sentence"><label class="sr" for="what">Reason</label>I'm reaching out about <select id="what"><option>a full-time role</option><option>a contract</option><option>a project</option><option>a quick question</option></select> in <span class="field-wrap"><span class="field" id="field" data-domain="data">data engineering</span>.</span></p>
${contactButtons()}
<p>${esc(person.availability)}</p>
<ul class="links">
<li><a href="${person.linkedin}">LinkedIn</a></li>
<li><a href="${person.github}">GitHub</a></li>
<li><a href="mailto:${person.email}">${person.email}</a></li>
<li><a href="/resume.json">resume.json</a></li>
</ul>
</div>
</section>
</main>
</body>
</html>
`;

// ---------- resume.json (jsonresume.org schema) ----------
const resume = {
  $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
  basics: {
    name: person.name,
    label: person.role,
    email: person.email,
    url: site.url,
    summary: person.intro,
    location: { city: person.city, countryCode: person.countryCode },
    profiles: [
      { network: "LinkedIn", username: "juneju-darad", url: person.linkedin },
      { network: "GitHub", username: "juneju-darad", url: person.github },
    ],
  },
  work: data.experience.map((r) => ({
    name: r.company,
    position: r.title,
    location: r.where,
    startDate: r.start,
    ...(r.end && { endDate: r.end }),
    ...(r.summary && { summary: r.summary }),
    highlights: r.bullets,
  })),
  education: data.education.map((e) => ({
    institution: e.school,
    area: "Computer Science and Engineering",
    studyType: "Bachelor",
    startDate: e.start,
    endDate: e.end,
    score: "3.77/4.00",
  })),
  skills: data.skills.map((s) => ({ name: s.group, keywords: s.items })),
  projects: data.projects.map((p) => ({ name: p.name, description: p.text, keywords: p.tech, url: p.url })),
};

// ---------- llms.txt (llmstxt.org) ----------
const llms = `# ${person.name}

> ${person.role} in ${person.city}, ${person.country}. ${person.intro}

Contact: ${person.email}

## Numbers
${each(data.numbers, (n) => `- ${n.value} ${n.label} ${n.short}`)}
- 50B records a day in one flow at Robi

## Experience
${each(data.experience, (r) => `- ${when(r.start)} to ${when(r.end)}: ${r.title}, ${r.company}, ${r.where}. ${r.bullets.join(" ")}`)}

## Selected work
${each(data.work, (w) => `- ${w.name} (${w.where}). Problem: ${w.problem} Approach: ${w.approach} Result: ${w.result}`)}

## Industries
${each(data.industries, (x) => `- ${x.name} (${x.where.join(", ")}): ${x.text}`)}

## Skills
${each(data.skills, (s) => `- ${s.group}: ${s.items.join(", ")}`)}

## Links
- [Resume as JSON](${site.url}resume.json)
- [CV as PDF](${site.url}${site.cv})
- [LinkedIn](${person.linkedin})
- [GitHub](${person.github})
${each(data.projects, (p) => `- [${p.name}](${p.url}): ${p.text}`)}
`;

rmSync(new URL("dist", root), { recursive: true, force: true });
mkdirSync(new URL("dist", root));
cpSync(new URL("static", root), new URL("dist", root), { recursive: true });
write("index.html", html.replace(/\n\s*\n/g, "\n"));
const parts = ["core", "system", "labs", "ai", "life"].map((f) => read(`src/js/${f}.js`)).join("\n");
write("main.js", `(() => {\n${parts}})();\n`);
write("resume.json", JSON.stringify(resume, null, 2) + "\n");
write("llms.txt", llms);
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${site.url}sitemap.xml\n`);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site.url}</loc></url></urlset>\n`);
write("404.html", `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Page not found</title><style>body{background:#eef0f3;color:#0f1115;font:1.1rem/1.6 system-ui,sans-serif;padding:15vh 8vw}a{color:#2346e6}</style><h1>Page not found</h1><p>There is only one page here. <a href="/">Go to the portfolio</a></p></html>\n`);
console.log(`Built dist/ (index.html ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
