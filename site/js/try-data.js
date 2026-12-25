// 1. Data engineering: orders run from an app into a data warehouse. The visitor sends them twice, sends them late, changes a column or crashes the load.
// Every number comes from the small model M. A dot carries n orders, and they are counted in the moment it arrives, on both sides of the sum at once.
import { clamp, el, mix, pic, smooth, sv } from "./kit.js";
import { GREY, RED, count, dice, disc, part, split, spread } from "./try.js";

const HITS = [["twice", "Send it twice", '<circle cx="6" cy="9" r="4"/><circle cx="12" cy="9" r="4"/>'], ["late", "Send it late", '<circle cx="9" cy="9" r="7"/><path d="M9 5v4l3 2"/>'], ["column", "Change a column", '<path d="M3 3h12v12H3zM9 3v12"/>'], ["crash", "Crash the load", '<path d="M4 4l10 10M14 4 4 14"/>']];
const TWICE = 0, LATE = 1, COLUMN = 2, CRASH = 3;
const SAY = [["You sent 500 orders twice.", "Every order has its own number.", "The load keeps one and throws the copy out."], ["You sent 300 orders three days late.", "They go to the day they belong to,", "and only that day is counted again."], ["You turned the price into text.", "The table never sees these orders.", "They wait outside and the team gets a message."], ["You crashed the load.", "Nothing is lost. The orders wait in the data lake", "and the load tries again by itself."]];
const SPOTS = [["The app", "MySQL", "mysql.svg"], ["Reads every change", "AWS DMS", "dms.svg"], ["Keeps a copy", "Amazon S3", "s3.svg"], ["Loads and checks", "Airflow", "airflow.svg"]];
const CODE = {
  say: ["4 attacks.", "0 wrong numbers."], key: /\b(qualify|over|partition by|order by|desc|delete from|where|in|select|from|as|if|not|retries|retry_delay|on_failure_callback)\b/g,
  rows: [["Sent twice", "500 copies out", "select * from new_orders as o qualify row_number() over (partition by order_id order by changed_at desc) = 1"], ["Sent late", "Wednesday counted again", "delete from orders_per_day where day in (select day from new_orders)"], ["Column changed", "214 orders waited", 'if new.dtypes["price"] != "float64": park(new); tell_the_team(new)'], ["Load crashed", "back after 2 tries", 'PythonOperator(task_id="load_orders", python_callable=load_orders, retries=3, retry_delay=timedelta(seconds=40), on_failure_callback=tell_the_team)']],
};
const RAN = [["robi.png", "Robi Axiata", "50 billion", "records a day, 4.5 to 5 terabytes. When a load broke, I kept the data coming."], ["fundednext-mark.png", "FundedNext", "120+", "jobs in one Airflow. Seven old servers gone, 60% less time to find a mistake."], ["arqentis.png", "", "30+", "jobs. Data that came once a day now comes almost every hour."]];
const START = 48210, COPIES = 500, LATER = 300, BROKEN = 214, STUCK = 400, SECONDS = 40;
const DAYS = [["Wed", 21], ["Thu", 24], ["Fri", 30], ["Sat", 18]], RINGS = 6, PER = 50; // in the table one dot is 50 orders
const ORDER = 0, COPY = 1, RING = 2, SQUARE = 3;

/** where everything stands. s is how far an order has come on its way, u its place across the tube, from -1 to 1 */
function plan({ W, H, small, tight }) {
  const P = { W, H, small }, r = dice(7); let G;
  if (!small) {
    const R = 38, th = 84, cy = H < 407 ? clamp(118 - (407 - H) * 0.6, 92, 118) : 118 + Math.min(24, (H - 407) * 0.2), tw = clamp(W * 0.2444, 212, 330), tx = W - tw, x0 = R + 8, x3 = tx - clamp(W * 0.1558, 118, 240), X = [0, 1, 2, 3].map((k) => x0 + (k * (x3 - x0)) / 3), tall = Math.min(196 + Math.max(0, H - 407) * 0.4, H - (cy - 43) - 99), by = cy + th / 2, y = by + 48, h = Math.min(250, H - y - 4);
    G = { R, dot: 4.3, lane: 32, step: 13.6, S: X.map((x) => x - x0), L: tx + 6 - x0, at: (s, u) => [x0 + s, cy + u * 32], spots: X.map((x) => [x, cy]), table: { x: tx, y: cy - 43, w: tw, h: tall, r: 18, head: 0 }, few: false, wide: 3,
      tube: (g) => { g.beginPath(); g.arc(x0, cy, th / 2, Math.PI / 2, -Math.PI / 2); g.lineTo(tx + 20, cy - th / 2); g.lineTo(tx + 20, cy + th / 2); g.closePath(); g.fill(); },
      bin: { x: x3 - 98, y, w: 196, h }, pipe: (q) => [x3 - 30, cy + 20, 60, mix(22, y - cy + 6, q), 0], door: (u) => [x3 + u * 20, cy + 14], gate: null,
      labels: X.map((x, k) => [k ? x : x - R, cy - th / 2 - 32 - 15.7, k ? "mid" : "left"]), home: [tx + 4, cy - th / 2 - 48], told: [0, by + 48 - 22.9], tag: [x3 - 98 - 16, y + h - 43.8, "right"], again: [x3, by + 34 - 15], note: [W - Math.max(tw, 246), cy - 42 + tall + 16, Math.max(tw, 246)] };
    G.free = [[G.S[0] + R + 9, G.S[1] - R - 9], [G.S[1] + R + 9, G.S[2] - R - 9], [G.S[2] + R + 9, G.S[3] - R - 9]];
  } else {
    // from top to bottom: the tube in the middle, the stations and their names on its left, what is thrown out or waits on its right
    const phone = W < 560, below = W < 640, words = below ? (tight > 2 ? 30 : phone ? 74 : 94) : 0, room = H - words, slim = W < 340, th = clamp(W * 0.15, slim ? 46 : 50, 84), lane = th / 2 - 8, tall = clamp(room * 0.3, 58, 150), ty = room - tall, pitch = (ty - 9) / 3.76, R = clamp(pitch * 0.38, pitch < 24 ? 9 : 13, 30), dot = clamp(th / 20, 2.7, 4.2), names = slim ? 141 : phone ? 146 : 160, cx = Math.max(names + 2 * R + th / 2, W * 0.42), y0 = R + 3, y3 = y0 + pitch * 3, Y = [0, 1, 2, 3].map((k) => y0 + k * pitch), bx = cx + th / 2 + 18, bh = clamp(ty * 0.33, 40, 124), byy = ty - 10 - bh, bw = Math.min(W - bx, 300), nw = clamp(W - bx + 15, 126, 134);
    G = { R, dot, lane, step: dot * 3.1, S: Y.map((y) => y - y0), L: ty + 5 - y0, at: (s, u) => [cx + u * lane, y0 + s], spots: Y.map((y) => [cx - th / 2 - R + 9, y]), table: { x: 0, y: ty, w: W, h: tall, r: 14, head: 26 }, few: phone, wide: 0,
      tube: (g) => { g.beginPath(); g.arc(cx, y0 - 3 + th / 2 - R, th / 2, Math.PI, 0); g.lineTo(cx + th / 2, ty + 12); g.lineTo(cx - th / 2, ty + 12); g.closePath(); g.fill(); },
      bin: { x: bx, y: byy, w: bw, h: bh }, pipe: (q) => [cx + th / 2 - 6, Math.min(y3 - 10, byy + bh - 24), mix(6, 32, q), 20, 0], door: (u) => [cx + th / 2 - 4, y3 + u * 6], gate: [cx - th / 2, y3 + R * 0.5, th],
      labels: Y.map((y) => [cx - th / 2 - 2 * R + 1, y, "side"]), brief: pitch < 31, home: [14, ty + 5], told: below ? [0, room + 8] : [bx + 4, 0], tag: slim ? [W, byy - 41, "right"] : [bx + (phone ? 0 : 4), byy - 41, "left"], again: [bx - 4, ty - 5], note: phone ? [W - nw + (slim ? 10 : 0), Math.max(-6, byy - 114), nw] : [bx - 6, Math.max(below ? -6 : 100, byy - 130), Math.min(W - bx + 6, 250)] };
    G.free = [[4, G.S[1] - 4], [G.S[1] + 2, G.S[2] - 4], [G.S[2] + 2, G.S[3] + R * 0.5 - 6]];
  }
  Object.assign(P, G);
  const k = (P.dot / 4.3) ** 2 / (2 * P.lane), T = P.table, st = P.step, s3 = P.S[3];
  P.pairs = P.few ? 50 : 100; P.rings = P.few ? 30 : 60; P.squares = P.few ? 27 : 54; // how many dots an attack has
  P.close = 320 * k; P.dense = 198 * k; P.calm = 560 * k; // how far one dot is behind the other: in pairs, among others, on a normal day
  P.V = Math.max(s3, P.pairs * P.close, P.rings * 3 * P.dense) / 3.7;
  // the table: every order at its place, or the days beside each other
  const cols = Math.floor((T.w - (small ? 24 : 34)) / st), rows = Math.max(2, Math.floor((T.h - T.head - (small ? 14 : 34)) / st)), gx = T.x + (T.w - (cols - 1) * st) / 2, gy = T.y + T.head + (small ? 10 : 25); P.cols = cols; P.rows = rows; P.grid = (i, up = 0) => [gx + (i % cols) * st, gy + (Math.floor(i / cols) - up) * st];
  const span = (T.w - (small ? 20 : 34)) / 4, across = P.wide || Math.max(3, Math.floor((span - 12) / st)), foot = T.y + T.h - (small ? 26 : 37), high = Math.floor((foot - T.y - T.head + 4) / st), most = Math.max(...DAYS.map((d) => Math.ceil(d[1] / across)), Math.ceil(DAYS[0][1] / across) + Math.ceil(RINGS / across)), squeeze = Math.min(1, high / most);
  P.day = (d, j) => [(small ? T.x + 14 : gx - 4 + 5) + d * span + (j % across) * st, foot - Math.floor(j / across) * st]; P.held = DAYS.map((d) => Math.max(across, Math.round((d[1] * squeeze) / across) * across)); P.dayName = (d) => [P.day(d, 1)[0], T.y + T.h - (small ? 20 : 24.7)];
  // the bin: a loose heap of copies, or the broken orders in rows
  const b = P.bin, dx = P.dot * 2.535, dy = P.dot * 2.233, heap = []; for (let row = 0, y = b.y + b.h - P.dot * 2.6; heap.length < P.pairs && y > b.y + P.dot * 2; row++, y -= dy) { const line = []; for (let x = b.x + P.dot * 3 + (row % 2) * dx * 0.46; x < b.x + b.w - P.dot * 2.2; x += dx) if (r() > row * (P.few ? 0.03 : 0.085)) line.push([x + (r() - 0.5) * P.dot * 0.55, y + (r() - 0.5) * P.dot * 0.5]); heap.push(...line.sort(() => r() - 0.5)); }
  while (heap.length < P.pairs) heap.push([b.x + P.dot * 3 + r() * (b.w - P.dot * 6), b.y + b.h - P.dot * 3 - r() * b.h * 0.5]); P.heap = heap;
  const sx = P.dot * 3.53, sy = P.dot * 3.4, n = Math.min(P.squares, Math.floor((b.w - P.dot * 5) / sx)); const lift = Math.min(sy, (b.h - P.dot * 6.5) / Math.max(1, Math.ceil(P.squares / n) - 1)); P.stack = Array.from({ length: P.squares }, (_, i) => [b.x + b.w / 2 - ((n - 1) * sx) / 2 + (i % n) * sx, b.y + b.h - P.dot * 4.2 - Math.floor(i / n) * lift]);
  // where the orders wait when the load has crashed: close together before the load, looser behind it
  const wait = [], gaps = [13, 10, 9.2].map((x) => (x * P.dot) / 4.3); [2, 1, 0].forEach((k) => { const [a, z] = P.free[k], c = Math.round(((z - a) * 2 * P.lane) / (gaps[k] ** 2 * 1.16)); wait.push(...spread(r, a, z, -P.lane, P.lane, c, gaps[k]).map(([s, y]) => ({ s, u: y / P.lane })).sort((x, y) => y.s - x.s)); }); P.wait = wait;
  return P;
}

export function data() {
  const M = { sent: START, loaded: START, waiting: 0, copies: 0, late: 0 };
  const land = (n) => { M.sent += n; M.loaded += n; }, park = (n) => { M.sent += n; M.waiting += n; }, free = (n) => { M.waiting -= n; M.loaded += n; };
  let P = null, dots = [], mode = -1, t = 0, gap = 0, bin = 0, binTo = 0, days = 0, daysTo = 0, up = 0, first = 0, base = 156, down = false, fixed = 0, noted = 0, back = 0;
  const me = part("try-data", { say: ["Orders run from an app into a data warehouse.", "Go on, break it."], hits: HITS, motto: ["Nothing lost.", "Nothing twice.", "Sample data"], code: CODE, ran: RAN, need: ({ small, W, tight }) => (small ? (W < 560 ? 240 : 330) : tight ? 250 : 372), lay, start, pose, step });
  me.canvas.setAttribute("role", "img"); me.canvas.setAttribute("aria-label", "Orders run as dots from the app through AWS DMS, Amazon S3 and Airflow into one table in Amazon Redshift.");

  // ------------------------------------------------ words and logos over the drawing
  const over = el("div", "t-over"), at = (n, x, y) => { n.style.left = x + "px"; n.style.top = y + "px"; }, words = (cls, a, b) => { const p = el("p", cls), s = el("b", "", a), e = el("em", "", b); p.append(s, e); return { p, b: s, em: e }; };
  const spots = SPOTS.map(([, , logo]) => { const d = el("span", "t-spot"); d.append(pic(logo)); return d; }), names = SPOTS.map(([a, b]) => words("t-name", a, b)), home = words("t-name t-home", "One clean table", "Amazon Redshift"), tag = words("t-tag", "", ""), again = words("t-again", "", "without anybody"), dayNames = DAYS.map(([d], i) => el("span", i ? "t-day" : "t-day late", d)), note = el("div", "t-note");
  home.p.prepend(pic("redshift.svg")); const arc = sv("svg", { viewBox: "-50 -50 100 100", class: "t-ring" }), track = sv("circle", { r: 47.5, class: "track" }), hand = sv("circle", { r: 47.5, class: "hand", pathLength: 100, transform: "rotate(-90)" }); arc.append(track, hand); spots[3].append(arc);
  const bubble = sv("svg", { "aria-hidden": "true" }), shape = sv("path"); bubble.append(shape); note.append(bubble, pic("airflow.svg"), el("b", "", "To the data team"), el("span", "", `Price is text now. ${BROKEN} wait.`)); over.append(...spots, ...names.map((n) => n.p), home.p, tag.p, again.p, ...dayNames, note); me.draw.insertBefore(over, me.told);
  const show = () => {
    const wait = M.waiting > 0; me.add([M.sent, M.loaded, wait ? M.waiting : null], ["orders in the app", "in the warehouse", mode === CRASH ? "on the way" : "waiting"]);
    const put = (n, v) => { if (n.textContent !== v) n.textContent = v; };
    put(home.b, mode === LATE && M.late ? `Wednesday grew by ${count(M.late)}` : "One clean table"); if (mode === TWICE) { put(tag.b, `${count(M.copies)} copies`); put(tag.em, "thrown out"); } if (mode === COLUMN) { put(tag.b, `${count(M.waiting)} orders`); put(tag.em, "wait outside"); }
    tag.p.classList.toggle("on", (mode === TWICE && M.copies > 0) || (mode === COLUMN && M.waiting > 0)); note.classList.toggle("on", noted > 0); over.classList.toggle("noted", noted > 0); again.p.classList.toggle("on", down); arc.classList.toggle("on", down);
    if (down) { const q = clamp(1 - back); const left = Math.ceil(q * SECONDS); put(again.b, `Second try in ${left} second${left === 1 ? "" : "s"}`); hand.setAttribute("stroke-dasharray", `${(q * 100).toFixed(1)} 100`); } dayNames.forEach((n) => (n.style.opacity = clamp(days * 2 - 1)));
  };

  function lay(size) {
    P = plan(size); const small = P.small; over.classList.toggle("small", small); over.classList.toggle("brief", !!P.brief); over.classList.toggle("close", small && P.note[1] + 70 > P.tag[1]); // no room for the message and the words over the bin
    tag.p.hidden = P.tag[1] < -6; again.p.style.width = small && P.W < 560 ? P.W - P.again[0] + 8 + "px" : "";
    P.spots.forEach(([x, y], k) => { at(spots[k], x, y); spots[k].style.setProperty("--r", P.R + "px"); }); P.labels.forEach(([x, y, side], k) => { at(names[k].p, x, y); names[k].p.dataset.side = side; }); at(home.p, ...P.home); at(tag.p, P.tag[0], P.tag[1]); tag.p.dataset.side = P.tag[2]; at(again.p, ...P.again); if (!size.beside) at(me.told, P.told[0] * size.u, P.told[1] * size.u); else me.told.removeAttribute("style"); me.told.style.maxWidth = small && P.W >= 560 ? P.W - P.told[0] + "px" : "";
    const [nx, ny, nw] = P.note, nh = 64; at(note, nx, ny); note.style.width = nw + "px"; note.style.height = nh + "px"; bubble.setAttribute("viewBox", `0 0 ${nw} ${nh + 14}`); bubble.setAttribute("width", nw); bubble.setAttribute("height", nh + 14); shape.setAttribute("d", `M14.8 .8h${nw - 29.6}a14 14 0 0 1 14 14v${nh - 29.6}a14 14 0 0 1 -14 14h${-(nw - 61.6)}l-14 13v-13h-18a14 14 0 0 1 -14 -14v${-(nh - 29.6)}a14 14 0 0 1 14 -14z`); dayNames.forEach((n, d) => at(n, ...P.dayName(d)));
    base = P.cols * P.rows - 9; first = up = 0; const now = me.now; clear(); fill(); if (now >= 0) me.hit(now); else { show(); paint(); }
  }

  // ------------------------------------------------ the dots
  // a new dot takes the place across the tube that is farthest from the last ones: loose, but no two on each other
  const past = [], place1 = (s) => { let best = 0, far = -1; for (let i = 0; i < 7; i++) { const u = Math.random() * 2 - 1, d = past.reduce((m, [a, b]) => Math.min(m, (a - s) ** 2 + ((b - u) * P.lane) ** 2), 1e9); if (d > far) { far = d; best = u; } } past.push([s, best]); if (past.length > 9) past.shift(); return best; };
  const make = (s, k = ORDER, n = 1, more) => ({ s, u: more?.u ?? place1(s), k, n, st: "run", v: 1, grown: 1, q: 0, a: Math.random() * 0.87 - 0.44, ...more });
  /** a normal day in the whole tube */
  const fill = (from = 0) => { for (let s = from; s < P.L; s += P.calm * (0.7 + Math.random() * 0.6)) dots.push(make(s)); gap = P.calm; };
  const clear = () => { dots = []; M.sent = M.loaded + (M.waiting = 0); M.copies = M.late = 0; mode = -1; bin = binTo = days = daysTo = noted = fixed = back = 0; down = false; };
  const drop = (d, j) => { const list = d.k === COPY ? P.heap : P.stack, [x, y] = P.door(d.u * 0.8); Object.assign(d, { st: "fall", q: 0, grown: 1, wait: 0, from: [x, y], to: list[j % list.length], j }); d.T = 0.42 + Math.hypot(d.to[0] - x, d.to[1] - y) / 620; };
  let fallen = 0, sentHome = 0;
  /** a whole attack starts at once: it runs through the tube as a wave, from the app to the load */
  function wave(list, apart) { const n = list.length, s3 = P.S[3]; for (const d of dots) if (d.st === "run" && d.s < s3) Object.assign(d, { st: "leave", wait: (d.s / s3) * 0.4 }); const long = n * apart, spots = spread(Math.random, 0, long, -P.lane, P.lane, n, Math.sqrt((long * 2 * P.lane) / n) * 0.78); while (spots.length < n) spots.push([Math.random() * long, (Math.random() * 2 - 1) * P.lane]); spots.sort((a, b) => a[0] - b[0]);
    list.forEach((m, i) => { const s = s3 - 2 - spots[i][0], more = { grown: 0, wait: Math.max(0, s / s3) * 0.4, u: spots[i][1] / P.lane, ...m }; dots.push(make(s, m.k, m.n, more)); if (m.twin) dots.push(make(s, COPY, m.n, { ...more, k: COPY })); }); gap = Math.max(0, n * apart - s3) + P.calm; }
  /** what still runs of the attack before ends neatly: nothing stays unsaid, nothing stays outside */
  function finish() {
    if (M.waiting) free(M.waiting); for (const d of dots) { if (d.st === "lie" || d.st === "fall" || d.st === "rise" || (d.st === "run" && d.k === COPY)) Object.assign(d, { st: "leave", wait: 0, n: 0 }); else if (d.st === "wait" || d.st === "queue") { if (d.st === "wait") d.n = 0; Object.assign(d, { st: "run", v: 2.6 }); } else if (d.k === SQUARE || d.k === RING) d.k = d.st === "home" ? d.k : ORDER; if (d.owed) d.n = d.owed = 0; }
    down = false; fallen = sentHome = 0; noted = fixed = back = 0; M.copies = M.late = 0; binTo = daysTo = 0;
  }
  function start(i) {
    finish(); mode = i; t = 0; me.tell(SAY[i]);
    if (i === TWICE) { binTo = 1; wave(split(COPIES, P.pairs).map((n) => ({ k: ORDER, n, twin: 1 })), P.close); }
    if (i === LATE) { daysTo = 1; const n = split(LATER, P.rings); wave(Array.from({ length: P.rings * 3 }, (_, j) => (j % 3 ? { k: ORDER, n: 1 } : { k: RING, n: n[j / 3] })), P.dense); }
    if (i === COLUMN) { binTo = 1; const n = split(BROKEN, P.squares); wave(Array.from({ length: P.squares * 3 }, (_, j) => (j % 3 ? { k: ORDER, n: 1 } : { k: SQUARE, n: n[j / 3] })), P.dense); }
    if (i === CRASH) { down = true; const n = split(STUCK, P.wait.length), run = dots.filter((d) => d.st === "run" && d.k === ORDER && d.s < P.S[3]).sort((a, b) => b.s - a.s); P.wait.forEach((slot, j) => { const d = run[j] || make(-((j - run.length + 1) * P.calm) / 3); if (!run[j]) dots.push(d); Object.assign(d, { st: "queue", slot, n: n[j], v: 1 }); }); for (const d of run.slice(P.wait.length)) d.st = "leave"; }
    show();
  }
  const fade = (dt, v, to, s) => (v < to ? Math.min(to, v + dt / s) : Math.max(to, v - dt / s));
  function step(dt) {
    t += dt; bin = fade(dt, bin, binTo, 0.3); days = fade(dt, days, daysTo, 0.7); if (noted) noted += dt;
    if (!down) { gap -= P.V * dt; while (gap <= 0) { dots.push(make(-gap)); gap += P.calm * (0.7 + Math.random() * 0.6); } }
    if (down) { const all = M.waiting >= STUCK; back = clamp((t - 0.35) / 3.7); if (back >= 1 && all) { down = false; let j = 0; for (const d of dots) if (d.st === "wait") Object.assign(d, { st: "go", wait: j++ * 0.009, owed: 1 }); gap = P.calm; } }
    if (mode === COLUMN && !fixed && fallen === P.squares && M.waiting === BROKEN) { fixed = t + 1.7; noted = 0.001; }
    for (const d of dots) {
      if (d.wait > 0 && d.st !== "leave" && d.st !== "go") d.wait -= dt; else if (d.grown < 1 && d.st !== "leave") d.grown = Math.min(1, d.grown + dt / 0.2);
      if (d.st === "run") {
        d.s += P.V * d.v * dt;
        if ((d.k === COPY || d.k === SQUARE) && d.s >= P.S[3]) drop(d, fallen++); else if (d.k === RING && d.s >= P.L - 6) { const [x, y] = P.at(d.s, d.u); Object.assign(d, { st: "home", q: 0, from: [x, y], to: P.day(0, P.held[0] + Math.min(RINGS - 1, Math.floor(((sentHome++ + 0.5) / P.rings) * RINGS))) }); } else if (d.s >= P.L) { d.st = "over"; if (d.owed) free(d.n); else if (d.n) land(d.n); }
      } else if (d.st === "fall") { d.q += dt / d.T; if (d.q >= 1) { d.st = "lie"; d.q = 0; if (d.k === COPY) M.copies += d.n; else park(d.n); } } else if (d.st === "home") { d.q += dt / 0.42; if (d.q >= 1) { d.st = "over"; land(d.n); M.late += d.n; } } else if (d.st === "leave") { d.wait -= dt; if (d.wait <= 0) { d.grown -= dt / 0.22; if (d.grown <= 0) d.st = "over"; } if (d.s !== undefined && !d.to) d.s += P.V * dt; } else if (d.st === "queue") {
        d.s = Math.min(d.slot.s, d.s + P.V * 2.7 * dt); d.u += (d.slot.u - d.u) * Math.min(1, dt * 6); if (d.s >= d.slot.s) { d.st = "wait"; park(d.n); }
      } else if (d.st === "wait") d.u += (d.slot.u - d.u) * Math.min(1, dt * 8); else if (d.st === "go") { d.wait -= dt; if (d.wait <= 0) Object.assign(d, { st: "run", v: 2.6 }); } else if (d.st === "lie" && fixed && t > fixed && d.k === SQUARE) {
        // somebody has fixed the price: the squares become orders again and run in
        d.q = Math.min(1, d.q + dt / 0.4); if (d.q >= 1 && t > fixed + 0.5 + (P.squares - d.j) * (0.9 / P.squares)) Object.assign(d, { st: "rise", q: 0, back: d.to });
      } else if (d.st === "rise") { d.q += dt / 0.55; if (d.q >= 1) Object.assign(d, { st: "run", k: ORDER, s: P.S[3], v: 1.9, owed: 1, to: null }); }
    }
    if (mode === COLUMN && fixed && M.waiting === 0) { binTo = 0; noted = 0; } dots = dots.filter((d) => d.st !== "over"); show(); paint();
  }
  /** the picture of an attack without movement: its moment with the most on it, with the numbers of the drawings */
  function pose(i) {
    clear(); fallen = sentHome = 0; mode = i; M.sent = M.loaded = START; first = up = 0; me.tell(SAY[i]); const s3 = P.S[3], after = (n) => { for (let j = 0; j < n; j++) dots.push(make(s3 + P.R + 9 + ((j + 0.5) / n) * (P.L - 2 - s3 - P.R - 9))); }, still = { grown: 1, wait: 0, n: 0 };
    if (i === TWICE) { bin = binTo = 1; wave(split(COPIES, P.pairs).map((n) => ({ k: ORDER, n: 0, twin: 1 })), s3 / P.pairs); after(22); P.heap.forEach((to, j) => dots.push(make(0, COPY, 0, { st: "lie", to, j }))); for (let j = 0; j < 9; j++) { const d = make(0, COPY, 0); drop(d, 90 + j); d.q = Math.sqrt(0.03 + j * 0.062); dots.push(d); } M.copies = COPIES; fallen = P.pairs; }
    if (i === LATE) { days = daysTo = 1; wave(Array.from({ length: P.rings * 3 }, (_, j) => ({ k: j % 3 ? ORDER : RING, n: 0 })), s3 / P.rings / 3); after(22); dots.slice(-22).forEach((d, j) => { if (j % 3 === 0) d.k = RING; d.n = 0; }); land(LATER); M.late = LATER; }
    if (i === COLUMN) { bin = binTo = 1; wave(Array.from({ length: P.squares * 3 }, (_, j) => ({ k: j % 3 ? ORDER : SQUARE, n: 0 })), s3 / P.squares / 3); after(20); const n = split(BROKEN, P.squares); P.stack.forEach((to, j) => dots.push(make(0, SQUARE, n[j], { st: "lie", to, j }))); for (let j = 0; j < 4; j++) { const d = make(0, SQUARE, 0); drop(d, P.squares - 1 - j); d.q = Math.sqrt(0.04 + j * 0.13); dots.push(d); } park(BROKEN); noted = 1; fixed = 1e9; }
    if (i === CRASH) { down = true; const n = split(STUCK, P.wait.length); P.wait.forEach((slot, j) => dots.push(make(slot.s, ORDER, n[j], { st: "wait", slot, u: slot.u }))); park(STUCK); back = 0.36; base = P.cols * P.rows - 9 - Math.round(P.cols * P.rows * 0.26); } else base = P.cols * P.rows - 9;
    for (const d of dots) if (d.st !== "leave") Object.assign(d, still, { n: d.st === "wait" || d.st === "lie" ? d.n : 0 }); dots = dots.filter((d) => d.st !== "leave"); show(); if (down) { again.b.textContent = `Second try in ${SECONDS} seconds`; hand.setAttribute("stroke-dasharray", "64 100"); } paint();
  }

  // ------------------------------------------------ painting
  // what falls goes straight down through the pipe, then to its place in the bin
  const place = (d) => { if (d.st === "fall") { const [x, y] = d.from, [a, b] = d.to, q = Math.min(1, d.q); if (P.small) return [mix(x, a, smooth(q)), mix(y, b, clamp((q - 0.3) / 0.7) ** 2)]; const down = mix(y, b, q * q), mouth = P.bin.y - 4; return [mix(x, a, smooth(clamp((down - mouth) / Math.max(8, b - mouth)))), down]; } if (d.st === "rise") { const [x, y] = P.door(0), [a, b] = d.back, q = smooth(d.q); return P.small ? [mix(a, x, q), mix(b, y, Math.min(1, q * 1.5))] : [mix(a, x, Math.min(1, q * 1.6)), mix(b, y, q)]; } if (d.st === "home") { const q = smooth(Math.min(1, d.q)); return [mix(d.from[0], d.to[0], q), mix(d.from[1], d.to[1], q)]; } if (d.st === "lie" || (d.st === "leave" && d.to)) return d.to; const [x, y] = P.at(d.s, d.u); return d.twin && d.k === COPY ? [x + P.dot * 1.5, y + P.dot * 0.8] : [x, y]; };
  function paint() {
    const g = me.g, T = P.table, b = P.bin, shapes = [[], [], [], []]; g.clearRect(-20, -20, P.W + 40, P.H + 40); g.fillStyle = GREY; P.tube(g); g.beginPath(); g.roundRect(T.x, T.y, T.w, T.h, T.r); g.fill();
    if (bin > 0) { const q = smooth(bin), [x, y, w, h] = P.pipe(q); g.fillRect(x, y, w, h); g.globalAlpha = q; g.beginPath(); g.roundRect(b.x, b.y + (P.small ? 0 : (1 - q) * -14), b.w, b.h, P.small ? 12 : 16); g.fill(); g.globalAlpha = 1; }
    for (const d of dots) { if (d.wait > 0 && d.st !== "leave" && d.st !== "go") continue; const [x, y] = place(d); let r = P.dot * clamp(d.grown); if (d.st === "run" || d.st === "leave") { if (d.s < 0) continue; if (!d.to) r *= clamp((P.L - d.s) / 14); } if (r > 0.1) shapes[d.k].push([x, y, r, d]); }
    g.fillStyle = RED; g.beginPath(); for (const [x, y, r] of shapes[COPY]) disc(g, x, y, r); g.fill(); g.fillStyle = "#000"; g.beginPath(); for (const [x, y, r] of shapes[ORDER]) disc(g, x, y, r); g.fill();
    for (const [x, y, r, d] of shapes[SQUARE]) { const m = d.st === "rise" ? 1 : d.st === "lie" ? smooth(d.q) : 0, w = mix(r * 2.093, r * 2, m), turn = (d.st === "run" || d.st === "fall" || d.st === "lie" || d.st === "leave" ? d.a : 0) * (1 - m); g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = m > 0.5 ? "#000" : RED; g.beginPath(); g.roundRect(-w / 2, -w / 2, w, w, (m * w) / 2); g.fill(); g.restore(); }
    // the table: one dot more for every 50 orders. When it is full, the oldest rows leave at the top
    const all = base + (M.loaded - START) / PER, cap = P.cols * P.rows, q = smooth(days); while (all - first * P.cols > cap) first += 2; up += (first - up) * 0.12; if (Math.abs(first - up) < 0.01) up = first; g.beginPath();
    const total = P.held.reduce((a, v) => a + v, 0), from = Math.max(0, Math.floor(up) * P.cols), n = Math.ceil(all), k = days ? Math.min(total, n - from) : 0; let d = 0, j = 0;
    for (let i = from; i < n; i++) { const [x, y] = P.grid(i, up), row = Math.floor(i / P.cols) - up; let r = P.dot * clamp(all - i) * clamp(row + 1); if (days && i - from < k) { const [a, c] = P.day(d, j); disc(g, mix(x, a, q), mix(y, c, q), P.dot * mix(clamp(all - i), 1, q)); if (++j >= P.held[d]) { d++; j = 0; } } else disc(g, x, y, r * (1 - q)); } g.fill();
    // late orders: rings, in the tube and on their day
    if (mode === LATE) for (let i = 0; i < RINGS; i++) { const [x, y] = P.day(0, P.held[0] + i), r = P.dot * clamp((M.late * RINGS) / LATER - i); if (r > 0.2) shapes[RING].push([x, y, r]); }
    g.beginPath(); for (const [x, y, r] of shapes[RING]) disc(g, x, y, r * 0.93); g.fillStyle = "#fff"; g.fill(); g.lineWidth = P.dot * 0.4; g.strokeStyle = "#000"; g.stroke();
    if (down && P.gate) { g.fillStyle = RED; g.fillRect(P.gate[0], P.gate[1], P.gate[2], 4); }
  }
  return me;
}
