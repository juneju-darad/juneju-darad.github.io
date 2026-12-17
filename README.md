# juneju-darad.github.io

My portfolio: <https://juneju-darad.github.io/>

Plain HTML, CSS and JavaScript. No framework and no dependencies.

The display is a wall of flip discs drawn on a canvas (`src/main.js`). It follows the section being read,
using the `data-scene` attributes that `build.mjs` writes into the page.

## Edit

All content is in `data.json`. Change it, push to `main`, and GitHub Actions rebuilds and deploys the site.

The CV is `static/MJ_Darad_CV.pdf`. Replace the file to update it.

## Build locally

Needs Node 24 or newer.

```bash
node build.mjs
```

The site is written to `dist/`: `index.html`, `resume.json`, `llms.txt`, the CV and the share image.
The SQL demo results are computed from the sample tables during the build, with Node's built-in SQLite.
