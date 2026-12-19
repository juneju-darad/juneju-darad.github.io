# juneju-darad.github.io

My portfolio: <https://juneju-darad.github.io/>

Plain HTML, CSS and JavaScript. No framework and no dependencies.

- `build.mjs` writes the page from `data.json`.
- `src/system.mjs` draws the platform in the hero, and `src/js/` holds the interactive parts (including the `#contact` switcher that cycles across data, AI, and backend engineering and updates the WhatsApp/Email links).
- `AGENTS.md` documents the repo architecture, invariants, and content rules for coding agents.
- The fonts are Funnel Display and Funnel Sans (SIL Open Font License).
- Company logos belong to their owners.

## Edit

All content is in `data.json`. The source is kept in a private repo and copied here by GitHub Actions, which then rebuilds and deploys the site. Changes made here are overwritten.

The CV is `static/MJ_Darad_CV.pdf`. Replace the file to update it.

## Build locally

Needs Node 24 or newer.

```bash
node build.mjs
```

The site is written to `dist/`: `index.html`, `resume.json`, `llms.txt`, the CV and the share image.
The SQL demo results are computed from the sample tables during the build, with Node's built-in SQLite.
