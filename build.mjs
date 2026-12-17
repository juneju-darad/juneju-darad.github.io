// Builds dist/ from data.json. No dependencies: Node 24+ only.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { FONT } from "./src/font.mjs";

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

// What the board shows for each question: first column as label, first number as bar.
const answer = (x) => {
  if (x.blocked) return { k: "text", t: "No" };
  const rows = db.prepare(x.sql).all().map(Object.values);
  return { k: "result", rows: rows.map((r) => [r[0], r.find((v) => typeof v === "number")]) };
};
const demoTabs = data.demo.examples
  .map((x, i) => `<button type="button" role="tab" data-answer="${esc(JSON.stringify(answer(x)))}" id="q${i}" aria-controls="a${i}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ""}>${esc(x.question)}</button>`)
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
<p class="step"><span>tables found</span> ${x.uses.map(esc).join(", ")}</p>
<pre><code>${sql(x.sql)}</code></pre>
<p class="step"><span>safety check</span> ${x.blocked ? '<strong class="no">write query, stopped</strong>' : "read-only, passed"}</p>
${output}
</div>`;
  })
  .join("\n");
const demoData = data.demo.tables
  .map((t) => `<div><h4>${esc(t.name)}</h4>${table(t.columns.map((c) => c.split(" ")[0]), t.rows, `Sample table ${t.name}`)}</div>`)
  .join("\n");

// ---------- page ----------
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
const scene = (s) => `data-scene="${esc(JSON.stringify(s))}"`;
// Section titles are drawn with the board's own dot font; the real text stays for screen readers and search.
const dots = (text) => {
  const path = [...text.toUpperCase()].flatMap((c, n) => (FONT[c] || []).flatMap((bits, a) =>
    [0, 1, 2, 3, 4, 5, 6].filter((b) => (bits >> b) & 1).map((b) => `M${n * 6 + a} ${b}h0`))).join("");
  return `<span class="sr">${esc(text)}</span><svg aria-hidden="true" viewBox="-.5 -.5 ${text.length * 6} 7"><path d="${path}"/></svg>`;
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(site.title)}</title>
<meta name="description" content="${esc(site.description)}">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#031d1e">
<link rel="canonical" href="${site.url}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/json" href="/resume.json" title="Resume as JSON">
<meta property="og:type" content="profile">
<meta property="og:url" content="${site.url}">
<meta property="og:title" content="${esc(site.title)}">
<meta property="og:description" content="${esc(person.pitch)}">
<meta property="og:image" content="${site.url}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(`${person.name}, ${person.role}`)}">
<meta name="twitter:card" content="summary_large_image">
<style>${read("src/style.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/ ?([{};,>]) ?/g, "$1")}</style>
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>
<script src="/main.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="page">
<div id="board">
<div class="wall" aria-hidden="true"><canvas></canvas></div>
<nav aria-label="Main">
<a href="#experience">Experience</a>
<a href="#work">Work</a>
<a href="#demo">Demo</a>
<a href="#contact">Contact</a>
</nav>
</div>
<main id="main">
<section class="hero" id="top" ${scene({ k: "name", lines: [person.name.slice(0, 3), person.name.slice(4)] })}>
<div>
<h1>${esc(person.name)}</h1>
<p class="role">${esc(person.role)}</p>
</div>
<p class="pitch">${esc(person.pitch)}</p>
<p class="intro">${esc(person.intro)}</p>
<p class="actions"><a class="btn" href="/${site.cv}" download>Download CV (PDF)</a> <a href="#contact">Get in touch</a></p>
<p class="hint">The board follows what you read. Touch it to flip discs, drag to draw.</p>
</section>

<section id="impact" aria-labelledby="impact-h">
<h2 id="impact-h">${dots("Impact")}</h2>
<ul class="impact">
${each(data.impact, (m) => `<li class="spot" ${scene({ k: "metric", v: m.value, ...m.board })}>
<p><b>${esc(m.value)}</b> ${esc(m.label)}</p>
<small>${esc(m.where)}. ${esc(m.caption)}</small>
</li>`)}
</ul>
</section>

<section id="experience" aria-labelledby="exp-h">
<h2 id="exp-h">${dots("Experience")}</h2>
<ol class="time">
${each(data.experience, (r) => `<li class="spot" ${scene({ k: "role", from: r.start, to: r.end })}>
<div>
<h3>${esc(r.title)}</h3>
<p class="org">${esc(r.company)}, ${esc(r.where)}</p>
<p class="date">${span(r)}</p>
${r.summary ? `<p>${esc(r.summary)}</p>` : ""}
<ul>${r.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
</div>
</li>`)}
${each(data.education, (e) => `<li class="spot" ${scene({ k: "role", from: e.start, to: e.end })}>
<div>
<h3>${esc(e.degree)}</h3>
<p class="org">${esc(e.school)}</p>
<p class="date">${span(e)}</p>
<p>${esc(e.note)}</p>
</div>
</li>`)}
</ol>
</section>

<section id="work" aria-labelledby="work-h">
<h2 id="work-h">${dots("Work")}</h2>
<p class="lead">Three systems, described as concepts. The code belongs to the companies I built it for. Press a step to see it on the board.</p>
${each(data.work, (w) => `<article class="case spot" ${scene({ k: "flow", steps: w.flow })}>
<h3>${esc(w.name)}</h3>
<p class="org">${esc(w.where)}</p>
<ol class="flow" aria-label="Steps">${w.flow.map((s) => `<li><button type="button">${esc(s)}</button></li>`).join("")}</ol>
<dl>
<dt>Problem</dt><dd>${esc(w.problem)}</dd>
<dt>Approach</dt><dd>${esc(w.approach)}</dd>
<dt>Result</dt><dd>${esc(w.result)}</dd>
</dl>
<p class="tech">${w.tech.map(esc).join(", ")}</p>
</article>`)}
</section>

<section id="demo" aria-labelledby="demo-h">
<h2 id="demo-h">${dots("Ask the data")}</h2>
<p class="lead">${esc(data.demo.note)}</p>
<div class="play" ${scene(answer(data.demo.examples[0]))}>
<div role="tablist" aria-label="Questions" aria-orientation="vertical">
${demoTabs}
</div>
<div class="screen">
${demoPanels}
</div>
</div>
<details>
<summary>Show the sample tables</summary>
<div class="samples">
${demoData}
</div>
</details>
</section>

<section id="projects" aria-labelledby="proj-h" ${scene({ k: "text", t: "On GitHub" })}>
<h2 id="proj-h">${dots("Projects")}</h2>
<ul class="projects">
${each(data.projects, (p) => `<li data-say="${esc(p.tech[0])}">
<h3><a href="${esc(p.url)}">${esc(p.name)}</a></h3>
<p>${esc(p.text)}</p>
<p class="tech">${esc(p.kind)} project: ${p.tech.map(esc).join(", ")}</p>
</li>`)}
</ul>
<p class="lead">${esc(data.projectsNote)}</p>
</section>

<section id="skills" aria-labelledby="skills-h" ${scene({ k: "text", t: "Tools I use" })}>
<h2 id="skills-h">${dots("Skills")}</h2>
<dl class="skills">
${each(data.skills, (s) => `<dt>${esc(s.group)}</dt><dd><ul>${s.items.map((t) => `<li data-say="${esc(t)}">${esc(t)}</li>`).join("")}</ul></dd>`)}
</dl>
</section>

<section id="recommendation" aria-labelledby="rec-h" ${scene({ k: "text", t: "Does exactly that" })}>
<h2 id="rec-h">${dots("In their words")}</h2>
<figure>
<blockquote><p>“${esc(data.recommendation.quote)}”</p></blockquote>
<figcaption>${esc(data.recommendation.name)}, ${esc(data.recommendation.title)} (${esc(data.recommendation.via)})</figcaption>
</figure>
</section>

<section id="contact" aria-labelledby="contact-h" ${scene({ k: "text", t: "Say hi" })}>
<h2 id="contact-h">${dots("Contact")}</h2>
<div class="say" hidden>
<label for="say">Write on the board</label>
<input id="say" type="text" maxlength="40" autocomplete="off" placeholder="Hello from Berlin">
</div>
<p><a class="btn" id="send" href="mailto:${person.email}">Send it to me by email</a></p>
<p class="mail"><a href="mailto:${person.email}">${person.email}</a></p>
<ul class="links">
<li><a href="${person.linkedin}">LinkedIn</a></li>
<li><a href="${person.github}">GitHub</a></li>
<li><a href="/${site.cv}" download>CV (PDF)</a></li>
<li><a href="/resume.json">resume.json</a></li>
</ul>
</section>
</main>
<footer><p>${esc(person.name)}, ${esc(person.city)}, ${esc(person.country)}</p></footer>
</div>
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
    summary: `${person.intro} ${person.pitch}`,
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

## Impact
${each(data.impact, (m) => `- ${m.value} ${m.label} (${m.where})`)}

## Experience
${each(data.experience, (r) => `- ${when(r.start)} to ${when(r.end)}: ${r.title}, ${r.company}, ${r.where}. ${r.bullets.join(" ")}`)}

## Selected work
${each(data.work, (w) => `- ${w.name} (${w.where}). Problem: ${w.problem} Approach: ${w.approach} Result: ${w.result}`)}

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
write("main.js", read("src/font.mjs").replace("export ", "") + read("src/main.js"));
write("resume.json", JSON.stringify(resume, null, 2) + "\n");
write("llms.txt", llms);
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${site.url}sitemap.xml\n`);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site.url}</loc></url></urlset>\n`);
write("404.html", `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Page not found</title><style>body{background:#062b2c;color:#eaf4f0;font:1.1rem/1.6 system-ui,sans-serif;padding:15vh 8vw}a{color:#ff9fc6}</style><h1>Page not found</h1><p>There is only one page here. <a href="/">Go to the portfolio</a></p></html>\n`);
console.log(`Built dist/ (index.html ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
