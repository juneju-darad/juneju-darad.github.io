// The isometric platform in the hero, drawn once as static SVG. src/js/system.js moves the packets.
const C = Math.cos(Math.PI / 6);
const iso = (u) => (x, y, z = 0) => [(x - y) * C * u, (x + y) * 0.5 * u - z * u];
const r = (n) => Math.round(n * 10) / 10;

// Nodes zigzag to the right. On phones the scene scrolls sideways.
const U = 50;
const step = (i) => [Math.ceil(i / 2) * 3, -Math.floor(i / 2) * 3];

export function systemSvg(nodes, esc) {
  const u = U;
  const p = iso(u);
  const pts = (list) => list.map(([a, b]) => `${r(a)},${r(b)}`).join(" ");
  const box = (x, y, z, w, d, h, cls = "") => {
    const at = (a, b, c) => p(x + a, y + b, z + c);
    const a = w / 2, b = d / 2;
    return `<g class="box ${cls}"><polygon class="l" points="${pts([at(-a, b, 0), at(a, b, 0), at(a, b, h), at(-a, b, h)])}"/><polygon class="r" points="${pts([at(a, -b, 0), at(a, b, 0), at(a, b, h), at(a, -b, h)])}"/><polygon class="t" points="${pts([at(-a, -b, h), at(a, -b, h), at(a, b, h), at(-a, b, h)])}"/></g>`;
  };
  const drum = (x, y, z, rad, h, cls = "") => {
    const [cx, cy] = p(x, y, z), rx = rad * u * 1.22, ry = rx * 0.577, hh = h * u;
    return `<g class="box ${cls}"><path class="l" d="M${r(cx - rx)} ${r(cy - hh)}v${r(hh)}a${r(rx)} ${r(ry)} 0 0 0 ${r(rx * 2)} 0v${r(-hh)}z"/><path class="r" d="M${r(cx)} ${r(cy - hh)}v${r(hh + ry)}a${r(rx)} ${r(ry)} 0 0 0 ${r(rx)} ${r(-ry)}v${r(-hh)}z"/><ellipse class="t" cx="${r(cx)}" cy="${r(cy - hh)}" rx="${r(rx)}" ry="${r(ry)}"/></g>`;
  };
  const shapes = {
    sources: (x, y) => box(x - 0.45, y - 0.45, 0, 0.6, 0.6, 1.1) + box(x + 0.45, y - 0.4, 0, 0.6, 0.6, 0.45) + box(x - 0.4, y + 0.45, 0, 0.6, 0.6, 0.7) + box(x + 0.45, y + 0.45, 0, 0.6, 0.6, 0.25),
    kafka: (x, y) => [-0.55, 0, 0.55].map((o) => box(x, y + o, 0, 1.8, 0.36, 0.5)).join(""),
    lake: (x, y) => drum(x, y, 0, 0.95, 0.35),
    airflow: (x, y) => {
      const [cx, cy] = p(x, y, 0.82);
      const blade = [0, 90, 180, 270].map((a) => `<path d="M0 0q16-22 34-6q-8 14-34 6" transform="rotate(${a})"/>`).join("");
      return box(x, y, 0, 1.7, 1.7, 0.8) + `<g transform="translate(${r(cx)} ${r(cy)}) scale(1 .577)"><g class="fan">${blade}</g></g>`;
    },
    warehouse: (x, y) => [0, 0.5, 1, 1.5].map((z, i) => box(x, y, z, 1.75, 1.75, 0.4, i === 3 ? "top" : "")).join(""),
    vectors: (x, y) => [0, 0.62].flatMap((z) => [-0.6, 0, 0.6].flatMap((a) => [-0.6, 0, 0.6].map((b) => box(x + a, y + b, z, 0.38, 0.38, 0.38)))).join(""),
    agents: (x, y) => {
      const [cx, cy] = p(x, y, 1.25);
      return box(x, y, 0, 1.7, 1.7, 0.35) + `<g class="orb"><circle cx="${r(cx)}" cy="${r(cy)}" r="36"/><circle class="eye" cx="${r(cx - 11)}" cy="${r(cy - 3)}" r="4.5"/><circle class="eye" cx="${r(cx + 13)}" cy="${r(cy - 3)}" r="4.5"/></g>`;
    },
    api: (x, y) => {
      const led = [0.3, 0.75, 1.2].map((z) => { const [a, b] = p(x - 0.55, y + 0.72, z); return `<circle class="led" cx="${r(a)}" cy="${r(b)}" r="3.5"/>`; }).join("");
      return box(x, y, 0, 1.45, 1.45, 1.6) + led;
    },
    people: (x, y) => [[0.05, -0.1, 0.95], [0.6, -0.5, 0.85], [-0.45, 0.5, 1.1]].map(([a, b, s]) => {
      const [cx, cy] = p(x + a, y + b, 0);
      return `<g class="pawn" transform="translate(${r(cx)} ${r(cy)}) scale(${s})"><path d="M-15 0q0-40 15-40t15 40a15 7 0 0 1-30 0z"/><circle cy="-48" r="12"/></g>`;
    }).join(""),
  };
  const over = { sources: 112, lake: 72, warehouse: 160, agents: 122, people: 100 }; // label height above the top row
  const at = nodes.map((_, i) => step(i));
  const ground = at.map(([x, y]) => p(x, y));
  const belts = ground.slice(1).map((b, i) => `<path class="belt" d="M${r(ground[i][0])} ${r(ground[i][1])}L${r(b[0])} ${r(b[1])}"/>`).join("");
  const art = nodes.map((n, i) => {
    const [x, y] = at[i], [cx, cy] = ground[i];
    const label = `<text x="${r(cx)}" y="${r(i % 2 ? cy + 82 : cy - over[n.id])}" text-anchor="middle">${esc(n.name)}</text>`;
    const base = box(x, y, -0.1, 2.2, 2.2, 0.1, "plate");
    return `<g class="node d-${n.domain}" data-node="${i}">${base}${shapes[n.id](x, y)}${label}</g>`;
  });
  const xs = ground.map((g) => g[0]), ys = ground.map((g) => g[1]);
  const pad = [85, 185, 85, 95];
  const x0 = Math.min(...xs) - pad[0], y0 = Math.min(...ys) - pad[1];
  const w = Math.max(...xs) + pad[2] - x0, h = Math.max(...ys) + pad[3] - y0;
  return `<svg class="sys" viewBox="${r(x0)} ${r(y0)} ${r(w)} ${r(h)}" data-route="${ground.map((g) => g.map(r).join(",")).join(" ")}" aria-hidden="true">${belts}<g class="packets"></g>${[...art.filter((_, i) => !(i % 2)), ...art.filter((_, i) => i % 2)].join("")}</svg>`;
}
