// What parts 1 to 3 share: three layers, four attacks, one sum that is right in every moment, and playing by itself until somebody touches it.
import { $, calm, clamp, el, motion, pic } from "./kit.js";

export const RED = "#e5402a", GREY = "#f1f1f1";
export const count = (v) => Math.round(v).toLocaleString("en-US");
/** the same dice every time, so that a still picture is always the same picture */
export const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** n whole numbers that add up to all */
export const split = (all, n) => Array.from({ length: n }, (_, i) => Math.floor(((i + 1) * all) / n) - Math.floor((i * all) / n));
/** points in a box that keep their distance */
export function spread(rnd, x0, x1, y0, y1, n, gap) {
  const p = []; for (let tries = 0; p.length < n && tries < n * 60; tries++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0); if (p.every(([a, b]) => (a - x) ** 2 + (b - y) ** 2 > gap * gap)) p.push([x, y]); }
  return p;
}
export const disc = (g, x, y, r) => { if (r > 0.05) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832); } };
/** the drawings were made for a window of 1440 x 860. A bigger window gets a bigger drawing, a smaller one never gets smaller words */
export const unit = () => (innerWidth > 1240 ? clamp(Math.min(innerWidth / 1440, innerHeight / 860), 1, 1.25) : 1);
export const narrow = matchMedia("(max-width:1000px)");

const icon = (inner) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 18 18"); s.setAttribute("aria-hidden", "true"); s.innerHTML = inner; return s; };
/** a line of code: the words that do the work are strong */
function strong(text, key) {
  const c = el("code"); let at = 0;
  for (const m of text.matchAll(key)) { c.append(text.slice(at, m.index), el("b", "", m[0])); at = m.index + m[0].length; }
  c.append(text.slice(at)); return c;
}
const FIRST = 1, NEXT = 8; // seconds: the first attack after the part has come into view, then one after the other

/**
 * One part. o.say = [grey half, black half], o.hits = [[key, words, icon]], o.motto = [two lines, small print], o.code = { say, rows, key }, o.ran = [[logo, name, number, words]],
 * o.need(size) = the height the drawing needs, o.lay(size) draws the scene for a new size, o.start(i) begins an attack, o.pose(i) shows it as a still picture, o.step(dt) moves it.
 */
export function part(id, o) {
  const root = $("#" + id), [play, code, ran] = ["t-play", "t-code", "t-ran"].map((c) => el("div", "layer " + c)); play.dataset.part = id.slice(4);
  const top = el("div", "t-top"), say = el("p", "t-say"), hits = el("div", "t-hits"), draw = el("div", "t-draw"), canvas = el("canvas"), told = el("div", "t-told"), sum = el("div", "t-sum");
  say.append(el("i", "", o.say[0] + " "), o.say[1]); hits.setAttribute("role", "group"); hits.setAttribute("aria-label", "Attacks"); told.setAttribute("role", "status"); told.setAttribute("aria-live", "off");
  const buttons = o.hits.map(([key, words, mark], i) => { const b = el("button", "", words); b.type = "button"; b.dataset.k = key; b.setAttribute("aria-pressed", "false"); b.prepend(icon(mark)); b.onclick = () => touch(i); return b; });
  hits.append(...buttons); top.append(say, hits); if (o.canvas !== false) draw.append(canvas); draw.append(told); play.append(top, draw, sum);

  // the sum: a = b, or a = b + c
  const cell = () => { const d = el("div", "t-n"), n = el("span"), p = el("p"); d.append(n, p); return { d, n, p, v: null, w: null }; }, A = cell(), B = cell(), C = cell(), more = el("div", "t-more"), why = el("p", "t-why");
  more.append(el("div")); more.firstChild.append(el("span", "t-eq", "+"), C.d); why.append(el("b", "", o.motto[0]), el("b", "", o.motto[1]), el("em", "", o.motto[2])); sum.append(A.d, el("span", "t-eq", "="), B.d, more, why); const small1 = el("em", "t-sample", o.motto[2]); // the small print stays when the motto has to leave
  const put = (c, v, words) => { if (c.v !== v) { const s = (c.n.textContent = count((c.v = v))); if (!calm) c.n.dataset.wide = s.replace(/\d/g, "0"); } if (c.w !== words) c.p.textContent = c.w = words; };
  const add = ([a, b, c], [la, lb, lc]) => { put(A, a, la); put(B, b, lb); if (c != null) put(C, c, lc); more.classList.toggle("on", c != null); };
  let last = ""; // what just happened, in words: one strong line and one or two quiet ones
  const tell = (lines) => { const key = lines.join("|"); if (key === last) return; last = key; const p = el("p"); p.append(el("b", "", lines[0]), ...lines.slice(1).map((l) => el("span", "", l + " "))); told.replaceChildren(p); };

  // the black side: four attacks, four lines of code
  {
    const head = el("p", "t-say"), rows = el("div", "t-rows"); head.append(o.code.say[0] + " ", el("i", "", o.code.say[1]));
    rows.append(...o.code.rows.map(([a, b, c]) => { const d = el("div"), p = el("p"); p.append(el("b", "", a), el("em", "", b)); d.append(p, strong(c, o.code.key), el("span", "t-ok")); return d; })); code.append(head, rows);
  }
  // where he ran it
  ran.append(...o.ran.map(([logo, name, n, words]) => { const d = el("div"), who = el("p", "t-who"); who.append(pic(logo, name || "ArqentisTech")); if (name) who.append(name); d.append(who, el("p", "t-big", n), el("p", "t-words", words)); return d; }));
  root.append(play, code, ran);

  // ------------------------------------------------ attacks
  const me = { calm, play, draw, canvas, g: canvas.getContext("2d"), told, sum, buttons, add, tell, layers: [play, code, ran], now: -1, heard: [told] };
  let auto = !calm, clock = 0, wait = FIRST, turn = 0, pace = 1, W = 0, H = 0, ready = false;
  const press = (i) => { me.now = i; buttons.forEach((b, k) => b.setAttribute("aria-pressed", k === i)); };
  /** begin attack i. Without movement it is shown as a still picture */
  me.hit = (i, ...more) => { if (!ready) return; pace = 1; press(i); if (calm || motion.still) o.pose(i, ...more); else o.start(i, ...more); };
  /** somebody touched it: from now on it does nothing by itself, and a screen reader says what happened */
  const theirs = () => { auto = false; for (const n of me.heard) n.setAttribute("aria-live", "polite"); }, touch = (me.touch = (i, ...more) => { theirs(); if (i != null) me.hit(i, ...more); });
  /** something else than one of the four attacks is on */
  me.free = () => { theirs(); press(-1); };
  /** the one-minute tour shows the first attack at once, a little faster */
  me.tour = () => { auto = !calm; clock = 0; wait = NEXT; turn = 1; me.hit(0); pace = 1.5; };
  me.show = (on) => { if (on && calm && me.now < 0) me.hit(0); };
  me.tick = (dt) => {
    if (motion.still || !ready) return;
    if (auto && (clock += dt) >= wait) { clock = 0; wait = NEXT; me.hit(turn++ % buttons.length); }
    o.step(dt * pace);
  };

  // ------------------------------------------------ size. With too little height first the motto leaves, then the grey half of the headline, never the buttons, the drawing or the sum.
  // On the lowest phones the quiet sentences under "You ..." leave as well.
  function fit() {
    if (!play.clientWidth) return; const small = narrow.matches, u = unit(); let size;
    for (const tight of small ? [0, 1, 2, 3] : [0, 1, 2]) {
      play.dataset.tight = tight; const beside = o.canvas === false || (!small && tight > 0); play.classList.toggle("beside", beside); (beside ? sum : draw).append(told); (small ? say : sum).append(small1); // what just happened stands in the drawing, or beside the sum
      size = { W: draw.clientWidth / u, H: draw.clientHeight / u, small, tight, u, beside }; if (size.H >= o.need(size)) break;
    }
    const w = draw.clientWidth, h = draw.clientHeight, same = w === W && h === H; W = w; H = h; if (same && ready) return;
    if (o.canvas !== false) { const k = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); me.g.setTransform(k * u, 0, 0, k * u, 0, 0); }
    ready = true; o.lay(size);
  }
  new ResizeObserver(fit).observe(play); document.fonts.ready.then(() => { W = 0; fit(); }); me.fit = fit;
  return me;
}
