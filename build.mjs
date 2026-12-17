// Builds dist/ from data.json. No dependencies: Node 24+ only.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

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
const flow = (steps) =>
  `<ol class="flow" aria-label="How it flows">${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`;
const tech = (items) => `<p class="tech">${items.map(esc).join(", ")}</p>`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(site.title)}</title>
<meta name="description" content="${esc(site.description)}">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0a0d12">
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
<header class="bar">
<nav aria-label="Main" class="wrap">
<a class="brand" href="#top" aria-label="Back to top"><span aria-hidden="true">&gt;_</span></a>
<a href="#experience">Experience</a>
<a href="#work">Work</a>
<a href="#demo">Demo</a>
<a href="#contact">Contact</a>
</nav>
</header>
<main id="main">
<section class="hero" id="top">
<div class="wrap">
<h1>${esc(person.name)}</h1>
<p class="role">${esc(person.role)}</p>
<p class="pitch">${esc(person.pitch)}</p>
<p class="intro">${esc(person.intro)}</p>
<p class="actions"><a class="btn main" href="/${site.cv}" download>Download CV (PDF)</a> <a class="btn" href="mailto:${person.email}">Email me</a></p>
<div class="pipe">
<div class="track" aria-hidden="true"><i></i></div>
<ol aria-label="What I build, from raw data to answers">
${each(data.pipeline, (p, i) => `<li style="--i:${i}"><b>${esc(p.name)}</b> <span>${esc(p.note)}</span></li>`)}
</ol>
</div>
</div>
</section>

<section class="wrap" aria-labelledby="impact-h">
<h2 id="impact-h">Impact</h2>
<ul class="impact">
${each(data.impact, (m) => `<li><span class="num"><span class="sr">${esc(m.value)}</span><span aria-hidden="true" data-count>${esc(m.value)}</span></span> <span class="what">${esc(m.label)}</span> <span class="src">${esc(m.where)}</span></li>`)}
</ul>
</section>

<section class="wrap" id="experience" aria-labelledby="exp-h">
<h2 id="exp-h">Experience</h2>
<ol class="time">
${each(data.experience, (r) => `<li${r.end ? "" : ' class="now"'}>
<p class="date">${span(r)}</p>
<div>
<h3>${esc(r.title)}</h3>
<p class="org">${esc(r.company)}, ${esc(r.where)}</p>
${r.summary ? `<p>${esc(r.summary)}</p>` : ""}
<ul>${r.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
</div>
</li>`)}
${each(data.education, (e) => `<li>
<p class="date">${span(e)}</p>
<div>
<h3>${esc(e.degree)}</h3>
<p class="org">${esc(e.school)}</p>
<p>${esc(e.note)}</p>
</div>
</li>`)}
</ol>
</section>

<section class="wrap" id="work" aria-labelledby="work-h">
<h2 id="work-h">Selected work</h2>
<p class="lead">Described as concepts. The code belongs to the companies I built it for.</p>
${each(data.work, (w) => `<article class="case">
<header>
<h3>${esc(w.name)}</h3>
<p class="org">${esc(w.where)}</p>
${tech(w.tech)}
</header>
<div>
${flow(w.flow)}
<dl>
<dt>Problem</dt><dd>${esc(w.problem)}</dd>
<dt>Approach</dt><dd>${esc(w.approach)}</dd>
<dt>Result</dt><dd>${esc(w.result)}</dd>
</dl>
</div>
</article>`)}
</section>

<section class="wrap" id="demo" aria-labelledby="demo-h">
<h2 id="demo-h">Ask a database in plain language</h2>
<p class="lead"><strong>Demo.</strong> ${esc(data.demo.note.replace(/^Demo with fake data\. /, "The data is fake. "))}</p>
<div class="play">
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

<section class="wrap" id="projects" aria-labelledby="proj-h">
<h2 id="proj-h">Public projects</h2>
<ul class="projects">
${each(data.projects, (p) => `<li>
<h3><a href="${esc(p.url)}">${esc(p.name)}</a></h3>
<p>${esc(p.text)}</p>
<p class="tech">${esc(p.kind)} project: ${p.tech.map(esc).join(", ")}</p>
</li>`)}
</ul>
<p class="lead after">${esc(data.projectsNote)}</p>
</section>

<section class="wrap" id="skills" aria-labelledby="skills-h">
<h2 id="skills-h">Skills</h2>
<dl class="skills">
${each(data.skills, (s) => `<div><dt>${esc(s.group)}</dt><dd>${s.items.map(esc).join(", ")}</dd></div>`)}
</dl>
</section>

<section class="wrap" aria-labelledby="rec-h">
<h2 id="rec-h">Recommendation</h2>
<figure>
<blockquote><p>“${esc(data.recommendation.quote)}”</p></blockquote>
<figcaption>${esc(data.recommendation.name)}, ${esc(data.recommendation.title)} (${esc(data.recommendation.via)})</figcaption>
</figure>
</section>

<section class="wrap contact" id="contact" aria-labelledby="contact-h">
<h2 id="contact-h">Contact</h2>
<p class="mail"><a href="mailto:${person.email}">${person.email.replace("@", "<wbr>@")}</a></p>
<ul class="links">
<li><a href="${person.linkedin}">LinkedIn</a></li>
<li><a href="${person.github}">GitHub</a></li>
<li><a href="/${site.cv}" download>CV (PDF)</a></li>
<li><a href="/resume.json">resume.json</a></li>
</ul>
</section>
</main>
<footer class="wrap"><p>${esc(person.name)}, ${esc(person.city)}, ${esc(person.country)}</p></footer>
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
write("main.js", read("src/main.js"));
write("resume.json", JSON.stringify(resume, null, 2) + "\n");
write("llms.txt", llms);
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${site.url}sitemap.xml\n`);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site.url}</loc></url></urlset>\n`);
write("404.html", `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Page not found</title><style>body{background:#0a0d12;color:#e6ebf2;font:1.1rem/1.6 system-ui,sans-serif;padding:15vh 8vw}a{color:#ffb547}</style><h1>Page not found</h1><p>There is only one page here. <a href="/">Go to the portfolio</a></p></html>\n`);
console.log(`Built dist/ (index.html ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
