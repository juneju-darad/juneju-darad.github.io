const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $$ = (q) => [...document.querySelectorAll(q)];

// ---------- the board: 64 columns of flip discs, as many rows as fit ----------
const canvas = document.querySelector("#board canvas");
const ctx = canvas.getContext("2d");
const COLS = 64;
const FLIP = 210; // ms for one disc
const css = getComputedStyle(document.documentElement);
const [LIT, DARK, BACK] = ["--lit", "--disc", "--board"].map((v) => css.getPropertyValue(v).trim());
let rows = 0, pitch = 1, offY = 0;
let target, shown, began, due, hold, grid;
const live = new Set();
let running = false;

function disc(i, squash, lit) {
  const x = (i % COLS) * pitch, y = offY + Math.floor(i / COLS) * pitch;
  ctx.fillStyle = BACK;
  ctx.fillRect(x, y, pitch, pitch);
  ctx.fillStyle = lit ? LIT : DARK;
  ctx.beginPath();
  const r = pitch * (lit ? 0.43 : 0.36);
  ctx.ellipse(x + pitch / 2, y + pitch / 2, Math.max(r * squash, 0.3), r, Math.PI / 4, 0, 7);
  ctx.fill();
}
function tick(now) {
  for (const i of live) {
    if (began[i]) {
      const p = (now - began[i]) / FLIP;
      if (p < 1) { disc(i, Math.abs(Math.cos(p * Math.PI)), p < 0.5 ? shown[i] : !shown[i]); continue; }
      shown[i] ^= 1;
      began[i] = 0;
      disc(i, 1, shown[i]);
    }
    const held = hold[i] > now;
    if (shown[i] === (target[i] ^ held)) { if (!held) live.delete(i); } else if (now >= due[i]) began[i] = now;
  }
  running = live.size > 0;
  if (running) requestAnimationFrame(tick);
}
function wake() {
  if (!running && live.size) { running = true; requestAnimationFrame(tick); }
}

// drawing helpers for scenes
const px = (x, y) => { if (x >= 0 && x < COLS && y >= 0 && y < rows) grid[y * COLS + x] = 1; };
const rect = (x, y, w, h, hollow) => {
  for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) if (!hollow || !a || !b || a === w - 1 || b === h - 1) px(x + a, y + b);
};
const widthOf = (s, sx) => s.length * 6 * sx - sx;
const write = (s, x, y, sx = 1, sy = sx) => {
  [...s.toUpperCase()].forEach((c, n) => (FONT[c] || []).forEach((bits, a) => {
    for (let b = 0; b < 8; b++) if (bits >> b & 1) rect(x + (n * 6 + a) * sx, y + b * sy, sx, sy);
  }));
};
const mid = (h) => Math.max(0, Math.round((rows - h) / 2));
const wrap = (s, max) => {
  const out = [];
  for (let w of s.trim().split(/\s+/)) {
    while (w.length > max) { out.push(w.slice(0, max)); w = w.slice(max); }
    const last = out.length - 1;
    if (last >= 0 && (out[last] + " " + w).length <= max) out[last] += " " + w; else out.push(w);
  }
  return out;
};

const scenes = {
  name({ lines }) {
    const sy = Math.max(1, Math.min(4, Math.floor((rows - 6) / 14)));
    const top = mid(sy * 14 + 4);
    lines.forEach((l, i) => write(l, 2, top + i * (sy * 7 + 4), 2, sy));
  },
  text({ t }) {
    let max = 5, sx = 2, lines = wrap(t, max);
    if (lines.length * 17 > rows || t.split(/\s+/).some((w) => w.length > 5)) { max = 10; sx = 1; lines = wrap(t, max); }
    const sy = sx === 1 && lines.length * 17 <= rows ? 2 : sx;
    const step = 7 * sy + 3;
    lines = lines.slice(0, Math.floor((rows + 3) / step));
    const top = mid(lines.length * step - 3);
    lines.forEach((l, i) => write(l, 2, top + i * step, sx, sy));
  },
  metric({ v, count, gap = 1, perRow = Math.floor(60 / gap), bars, gone }) {
    const sy = rows > 55 ? 3 : 2;
    const h = count ? Math.ceil(count / perRow) * gap : bars ? 15 : 14;
    const top = mid(sy * 7 + 5 + h);
    const y = top + sy * 7 + 5;
    write(v, 2, top, 2, sy);
    for (let i = 0; i < (count || 0); i++) px(2 + (i % perRow) * gap, y + Math.floor(i / perRow) * gap);
    (bars || []).forEach((b, i) => rect(2, y + i * 9, b, 6));
    if (gone) for (let i = 0; i < 100; i++) {
      const size = i < 100 - gone ? 2 : 1;
      rect(2 + (i % 20) * 3, y + Math.floor(i / 20) * 3, size, size);
    }
  },
  role({ from, to }) {
    const sy = rows > 55 ? 3 : 2;
    const top = mid(sy * 14 + 3 + 7);
    write(from.slice(0, 4), 2, top, 2, sy);
    write(to ? to.slice(0, 4) : "Now", 2, top + sy * 7 + 3, 2, sy);
    const at = (d) => { const [y, m = 1] = d.split("-"); return 2 + Math.round(((y - 2016) * 12 + +m - 1) / 132 * 59); };
    const y = top + sy * 14 + 7;
    for (let x = 2; x < 62; x += 2) px(x, y + 1);
    const a = at(from), b = to ? at(to) : 61;
    rect(a, y, Math.max(2, b - a), 3);
  },
  flow({ steps, i = 0 }) {
    const lines = wrap(steps[i].replace("-", " "), 10);
    const sy = rows > 55 ? 3 : 2;
    const top = mid(sy * 14 + 3 + 16);
    lines.forEach((l, n) => write(l, 2, top + n * (sy * 7 + 3), 1, sy));
    const y = top + sy * 14 + 8;
    steps.forEach((_, n) => {
      rect(2 + n * 13, y, 8, 8, n > i);
      if (n) rect(-3 + n * 13, y + 3, 5, 2, n > i);
    });
  },
  result({ rows: data }) {
    if (data.length === 1) {
      const top = mid(26);
      write(data[0][0], 2, top, 1);
      return write(String(data[0][1]), 2, top + 12, 2);
    }
    const most = Math.max(...data.map((r) => r[1]));
    const step = Math.min(18, Math.floor((rows + 2) / data.length));
    const top = mid(data.length * step - 2);
    data.forEach(([label, n], i) => {
      write(label, 2, top + i * step, 1);
      rect(2, top + i * step + 8, Math.round(n / most * 60), step - 10);
    });
  },
};

let current = null;
function show(scene, from) {
  current = scene;
  grid = new Uint8Array(COLS * rows);
  scenes[scene.k](scene);
  const now = performance.now();
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] === target[i] && !hold[i]) continue;
    const x = i % COLS, y = Math.floor(i / COLS);
    due[i] = now + (from === "scatter" ? Math.random() * 1100 : (x + y * 0.5) * 4 + Math.random() * 60);
    hold[i] = 0;
    target[i] = grid[i];
    if (calm) { shown[i] = target[i]; disc(i, 1, shown[i]); } else live.add(i);
  }
  wake();
}
function size() {
  const box = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = box.width * dpr;
  canvas.height = box.height * dpr;
  pitch = canvas.width / COLS;
  rows = Math.floor(canvas.height / pitch);
  offY = (canvas.height - pitch * rows) / 2;
  const n = COLS * rows;
  live.clear();
  target = new Uint8Array(n); shown = new Uint8Array(n);
  began = new Float64Array(n); due = new Float64Array(n); hold = new Float64Array(n);
  ctx.fillStyle = BACK;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}
function paint() {
  grid = new Uint8Array(COLS * rows);
  scenes[current.k](current);
  for (let i = 0; i < grid.length; i++) disc(i, 1, shown[i] = target[i] = grid[i]);
}

// ---------- pointer: passing over flips discs for a moment, dragging draws ----------
let pen = null;
function touch(e, keep) {
  const box = canvas.getBoundingClientRect();
  const scale = canvas.width / box.width;
  const cx = (e.clientX - box.left) * scale / pitch, cy = ((e.clientY - box.top) * scale - offY) / pitch;
  const r = keep ? 1.1 : 3.2, now = performance.now();
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    if (x < 0 || y < 0 || x >= COLS || y >= rows || Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > r) continue;
    const i = y * COLS + x;
    if (keep) { target[i] = 1; hold[i] = 0; if (calm) disc(i, 1, shown[i] = 1); }
    else hold[i] = now + 350 + Math.random() * 500;
    due[i] = 0;
    if (!calm) live.add(i);
  }
  wake();
}
canvas.addEventListener("pointerdown", (e) => {
  pen = e.pointerId;
  if (e.pointerType === "mouse") { canvas.setPointerCapture(pen); touch(e, true); } else if (!calm) touch(e);
});
canvas.addEventListener("pointermove", (e) => { if (pen === e.pointerId) touch(e, true); else if (!calm) touch(e); });
for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => { pen = null; });

// ---------- scrolling decides what the board shows ----------
const sceneOf = (el) => JSON.parse(el.dataset.scene);
let active = null, timer = 0;
function activate(el, from) {
  if (el === active) return;
  active?.classList.remove("on");
  active = el;
  el.classList.add("on");
  clearInterval(timer);
  const scene = sceneOf(el);
  if (scene.k === "flow") return play(el, scene);
  show(scene, from);
}
function step(el, scene, i) {
  el.querySelectorAll(".flow button").forEach((b, n) => b.toggleAttribute("data-on", n <= i));
  show({ ...scene, i });
}
function play(el, scene) {
  let i = 0;
  step(el, scene, calm ? scene.steps.length - 1 : 0);
  if (!calm) timer = setInterval(() => { step(el, scene, ++i); if (i === scene.steps.length - 1) clearInterval(timer); }, 900);
}
$$(".case").forEach((el) => el.querySelectorAll(".flow button").forEach((b, i) => b.addEventListener("click", () => {
  activate(el);
  clearInterval(timer);
  step(el, sceneOf(el), i);
})));
$$("[data-say]").forEach((el) => {
  el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show({ k: "text", t: el.dataset.say }); });
});

const navLinks = $$("#board nav a");
const spots = $$("[data-scene]");
const split = matchMedia("(min-width: 48rem), (min-width: 36rem) and (max-height: 32rem)"); // same as in style.css
const line = () => innerHeight * (split.matches ? 0.45 : 0.66);
function follow(from) {
  const y = line();
  const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  let best = spots[0];
  for (const s of spots) if (bottom || s.getBoundingClientRect().top <= y) best = s;
  activate(best, from);
  const id = best.closest("section").id;
  navLinks.forEach((a) => (a.hash === `#${id}` ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
}
let queued = false;
addEventListener("scroll", () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; follow(); });
}, { passive: true });

// ---------- demo: questions are tabs; the answer also appears on the board ----------
const demo = document.querySelector(".play");
const tabs = $$('[role="tab"]');
const select = (tab) => {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute("aria-selected", on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
  }
  demo.dataset.scene = tab.dataset.answer;
  if (active === demo) show(sceneOf(demo)); else activate(demo);
};
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => select(tab));
  tab.addEventListener("keydown", (e) => {
    const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: -1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = tabs.at(to % tabs.length);
    next.focus();
    select(next);
  });
});

// ---------- contact: your words on the board, then in an email ----------
const field = document.querySelector("#say");
const send = document.querySelector("#send");
const mail = send.href;
field.closest(".say").hidden = false;
field.addEventListener("input", () => {
  const t = field.value.trim();
  show({ k: "text", t: t || "Say hi" });
  send.href = t ? `${mail}?subject=${encodeURIComponent(t)}` : mail;
});

let width = 0, height = 0;
new ResizeObserver(() => {
  const box = canvas.parentElement.getBoundingClientRect();
  if (box.width === width && box.height === height) return;
  const first = !width;
  [width, height] = [box.width, box.height];
  size();
  if (first) {
    for (let i = 0; i < shown.length; i++) { disc(i, 1, shown[i] = target[i] = calm ? 0 : +(Math.random() < 0.4)); }
    follow("scatter");
  } else paint();
}).observe(canvas.parentElement);
