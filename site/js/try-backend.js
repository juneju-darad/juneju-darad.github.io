// 3. Backend engineering: 10,000 people use one API. The visitor sends them all at once, hammers it alone, switches a server off or tries other accounts.
// Every number comes from the small model M. In the crowd one dot is 25 people, so 400 dots are 10,000.
import { calm, clamp, el, mix, motion, pic, smooth } from "./kit.js";
import { GREY, RED, count, dice, disc, part, split } from "./try.js";

const HITS = [["rush", "Send all at once", '<path d="M3 5h8M3 9h12M3 13h8M12 6l3 3-3 3"/>'], ["hammer", "Hammer it alone", '<path d="M4 4h7v4H4zM8 8v7M11 5l4 1.500"/>'], ["off", "Switch a server off", '<path d="M9 3v6M5.500 5.500a5.200 5.200 0 1 0 7 0"/>'], ["steal", "Open other accounts", '<path d="M2 9s2.600-4.500 7-4.500S16 9 16 9s-2.600 4.500-7 4.500S2 9 2 9z"/><circle cx="9" cy="9" r="1.800"/>']];
const RUSH = 0, HAMMER = 1, OFF = 2, STEAL = 3, AFTER = 4;
const SAY = [["You sent 10,000 people at once.", "Two more copies start by themselves.", "The last person waits 0.9 seconds."], ["You hammer it 500 times.", "You get 20 answers a minute.", "The other 9,999 notice nothing."], ["You switched a server off.", "The door sends everybody", "to the other two. No error."], ["You tried 300 other accounts.", "Every answer first checks", "whose data it is. None opened."], ["Everybody has an answer.", "The two extra copies leave again.", "That took one second."]];
const CODE = {
  say: ["4 attacks.", "0 people without an answer."], key: /\b(minReplicas|maxReplicas|averageUtilization|limit|server|max_fails|fail_timeout|if|raise)\b/g,
  rows: [["10,000 at once", "5 copies instead of 3", "minReplicas: 3   maxReplicas: 12   averageUtilization: 70"], ["One person, 500 times", "20 a minute", '@limiter.limit("20/minute")'], ["Server off", "the others took over", "server api-2:8000 max_fails=1 fail_timeout=10s;"], ["Other people's data", "300 doors shut", "if account.owner != user.id: raise HTTPException(403)"]],
};
const RAN = [["arqentis.png", "", "99.9%+", "uptime for three services. They send the first words at once, so the wait feels half as long."], ["markopolo-mark.png", "Markopolo.ai", "Hundreds", "of clients called my Django API to see what people say about their brand."], ["fundednext-mark.png", "FundedNext", "Millions", "of events a day, passed on in seconds instead of minutes."]];
const PEOPLE = 10000, DOTS = 400, EACH = PEOPLE / DOTS, KNOCKS = 500, ALLOWED = 20, TRIES = 300;
const EXTRA = [0, 4], BASE = [1, 2, 3]; // five places for copies: the two outer ones are only there in the rush

const bezier = (a, b, c, d, q) => { const u = 1 - q; return [0, 1].map((k) => u ** 3 * a[k] + 3 * u * u * q * b[k] + 3 * u * q * q * c[k] + q ** 3 * d[k]); };
const eased = (q) => q * q * (3 - 2 * q);

/** where everything stands, beside each other or from top to bottom */
function plan({ W, H, small, tight }) {
  const P = { W, H, small }, r = dice(11);
  if (!small) {
    const p = Math.min(13, W / 88.5, tight ? (H - 145) / 19 : (H - 187) / 19), need = tight ? 0 : 70 + 19 * p + 117, y0 = (tight ? 61 : 70) + (tight ? 0 : clamp((H - need) * 0.3, 0, 26)), k = (19 * p + 12) / 232.4, cy = y0 + 9.5 * p, fx = 6 + 19 * p + 17.6 * k, under = W - fx - 153 < 540, rest = W - fx - (under ? 57 : W < 940 ? 159 : 153), q = rest / 630, R = Math.min(38, 38 * k + 6), dx = fx + 148 * q, sx = dx + 156 * q, sw = clamp(156 * q, 136, 200), rx = fx + rest, bus = mix(sx + sw, rx, 0.376), foot = y0 + 19 * p + 6, store = clamp(33 * k, 22, 33), half = (19 * p + 12) / 2;
    Object.assign(P, { crowd: (i) => [6 + (i % 20) * p, y0 + Math.floor(i / 20) * p], r: p * 0.353, me: 12 * 20 + 13, door: [dx, cy], R, dot: 3.9, red: 4.3, few: false,
      funnel: (u, v) => { const e = eased(u), h = mix(half, 34 * k, e) - 9; return [mix(fx + 6, dx - R - 8, u), cy + v * h]; }, long: dx - R - fx,
      funnelShape: (g) => { g.beginPath(); g.moveTo(fx, cy - half); g.bezierCurveTo(fx + 56 * q, cy - half, fx + 62 * q, cy - 34 * k, dx, cy - 34 * k); g.lineTo(dx, cy + 34 * k); g.bezierCurveTo(fx + 62 * q, cy + 34 * k, fx + 56 * q, cy + half, fx, cy + half); g.closePath(); g.fill(); },
      box: (i, five) => { const h3 = 60 * k, h5 = 36 * k, y3 = cy + (i - 2) * 86 * k, y5 = cy + (i - 2) * 48 * k; return EXTRA.includes(i) ? { x: sx, y: y5 - h5 / 2, w: sw, h: h5 } : { x: sx, y: mix(y3 - h3 / 2, y5 - h5 / 2, five), w: sw, h: mix(h3, h5, five) }; },
      thick: (five) => mix(34, 24, five) * k, way: (b) => { const y = b.y + b.h / 2; return [[dx + 20, cy], [dx + 96 * q, cy], [sx - 84 * q, y], [sx + 4, y]]; }, side: (v) => [0, v], logo: (five) => [mix(32, 22, five), mix(32, 21, five) * Math.min(1, k + 0.1)], slots: [[62, Math.floor((sw - 76) / 11) + 1, 3, 11, 11.5 * Math.min(1, k)], [46, Math.floor((sw - 58) / 11) + 1, 2, 11, 11.5 * Math.min(1, k)]],
      out: (b) => [[b.x + b.w + 6, b.y + b.h / 2], [bus, b.y + b.h / 2]], bus: (g, boxes, th) => { const ys = boxes.map((b) => b.y + b.h / 2); g.fillStyle = GREY; g.beginPath(); g.roundRect(bus - 17, Math.min(...ys) - th / 2, 34, Math.max(...ys) - Math.min(...ys) + th, 12); g.fill(); g.lineWidth = 34 * k; g.beginPath(); for (const d of [-64, 64]) { g.moveTo(bus, cy + d * k); g.lineTo(rx, cy + d * k); } g.stroke(); },
      stores: [[rx, cy - 64 * k], [rx, cy + 64 * k]], storeR: store, toStore: (j) => [[bus + 18, cy + (j ? 64 : -64) * k], [rx - store, cy + (j ? 64 : -64) * k]],
      names: { crowd: [0, y0 - 61.7, "left"], door: [dx, y0 - 61.7, "mid"], copies: [sx + sw / 2, y0 - 61.7, "mid"], stores: [0, 1].map((j) => (under ? [rx, cy + (j ? 64 : -64) * k + store + 3, "mid"] : [rx + 46, cy + (j ? 64 : -64) * k - 18.7, "left"])) }, told: [0, foot + 44 - 22.9],
      bins: { [HAMMER]: { x: dx - 79, y: foot + 12, w: 158, h: Math.min(110, H - foot - 15), pipe: [dx - 24, cy + 20, 48, foot + 18 - cy - 20] }, [STEAL]: { x: sx + sw / 2 - 79, y: foot + 26, w: 158, h: Math.min(98, H - foot - 29), pipe: [sx + sw / 2 - 24, foot - 8, 48, 40] } }, tag: (b) => [b.x + b.w + 16, b.y + b.h - 42.8] });
    P.fallFrom = { [HAMMER]: (v) => [dx + v * 15, cy + 10], [STEAL]: (v) => [sx + sw / 2 + v * 15, foot - 4] };
  } else {
    // from top to bottom: the crowd, the door, the copies, what they remember
    const phone = W < 560, words = phone ? (tight > 2 ? 30 : 74) : tight > 2 ? 42 : 96, room = H - words, low = room < 215, cols = low ? 80 : 50, rows = DOTS / cols, p = Math.min((W - 6) / cols, room * 0.029), x0 = (W - (cols - 1) * p) / 2, y0 = low ? 21 : 24, cb = y0 + (rows - 1) * p + p * 0.8, f = (room - cb) / 173, R = clamp(15.5 * f, 11, 32), dy = cb + 40 * f, top = cb + 75 * f, ch = 32 * f, foot = top + ch, sr = clamp(14.5 * f, 11, 30), sy = room - sr - 1, dx = W / 2, g3 = phone ? 9 : 16, w3 = Math.min(190, (W - 2 * g3) / 3), g5 = phone ? 6 : 10, w5 = (3 * w3 + 2 * g3 - 4 * g5) / 5, half = (cols * p + 4) / 2, neck = R * 1.05, aside = w3 + g3 + (W < 340 ? 12 : 0), xs = [dx - aside, dx + aside], free = xs[1] + sr + 118 < W;
    Object.assign(P, { crowd: (i) => [x0 + (i % cols) * p, y0 + Math.floor(i / cols) * p], r: p * 0.36, me: Math.floor(rows * 0.6) * cols + Math.round(cols * 0.62), door: [dx, dy], R, dot: phone ? 2.7 : 3.7, red: phone ? 2.8 : 4, few: phone,
      funnel: (u, v) => { const e = eased(Math.min(1, u * 1.15)), h = mix(half, neck, e) - 6; return [dx + v * h, mix(cb + 3, dy - R - 3, u)]; }, long: Math.max(24, dy - R - cb),
      funnelShape: (g) => { const d = dy - cb; g.beginPath(); g.moveTo(dx - half, cb); g.bezierCurveTo(dx - half, cb + d * 0.5, dx - neck, cb + d * 0.3, dx - neck, dy); g.lineTo(dx + neck, dy); g.bezierCurveTo(dx + neck, cb + d * 0.3, dx + half, cb + d * 0.5, dx + half, cb); g.closePath(); g.fill(); },
      box: (i, five) => { const x3 = dx + (i - 2) * (w3 + g3), x5 = dx + (i - 2) * (w5 + g5), w = EXTRA.includes(i) ? w5 : mix(w3, w5, five), x = EXTRA.includes(i) ? x5 : mix(x3, x5, five); return { x: x - w / 2, y: top, w, h: ch }; },
      thick: (five) => mix(phone ? 17 : 28, phone ? 13 : 22, five), way: (b) => { const x = b.x + b.w / 2, d = top - dy; return [[dx, dy + R * 0.5], [dx, dy + d * 0.8], [x, top - d * 0.55], [x, top + 3]]; }, side: (v) => [v, 0], logo: (five) => (phone ? [mix(18, 14, five), mix(20, 16, five)] : [mix(32, 22, five), mix(32, 22, five)]), slots: phone ? [[36, Math.max(3, Math.floor((w3 - 46) / 10) + 1), 2, 10, Math.min(10.5, ch / 2.6)], [28, Math.max(2, Math.floor((w5 - 34) / 9) + 1), 2, 9, Math.min(10.5, ch / 2.6)]] : [[62, Math.floor((w3 - 76) / 11) + 1, 3, 11, 11.5], [46, Math.floor((w5 - 58) / 11) + 1, 3, 11, 11.5]],
      out: null, bus: (g, boxes, th) => { g.lineWidth = th; g.beginPath(); [boxes[1], boxes[3]].forEach((b, j) => { if (!b) return; const x = b.x + b.w / 2; g.moveTo(x, foot - 4); g.bezierCurveTo(x, foot + (sy - foot) * 0.5, xs[j], foot + (sy - foot) * 0.4, xs[j], sy); }); g.stroke(); },
      stores: xs.map((x) => [x, sy]), storeR: sr, toStore: (j, b) => { const x = b.x + b.w / 2; return [[x, foot], [x, foot + (sy - foot) * 0.5], [xs[j], foot + (sy - foot) * 0.4], [xs[j], sy - sr]]; },
      names: { crowd: [0, -1, "line"], door: [dx - R - 9, dy, "side"], copies: [dx, foot + (low ? 1 : 4) * Math.min(1.5, f), "mid"], stores: [[xs[0] + sr + 8, sy, "next"], free ? [xs[1] + sr + 8, sy, "next"] : [xs[1] - sr - 1, sy, "side"]] }, told: [0, room + 9], low,
      bins: { [HAMMER]: { x: dx + R + (phone ? 24 : 34), y: dy - 14 * f, w: phone ? W - dx - R - 24 : 130, h: 28 * f, pipe: [dx, dy - 6, R + 40, 12] }, [STEAL]: { x: dx - (phone ? 88 : 65), y: foot + 9, w: phone ? 176 : 130, h: Math.max(18, room - foot - (phone ? 2 * sr + 12 : 20)), pipe: [dx - 9, foot - 4, 18, 18] } }, tag: (b, i) => (phone || (i === HAMMER && b.x + b.w + 156 > W) ? null : i === HAMMER ? [b.x + b.w + 12, b.y + b.h / 2 - 19] : [b.x + b.w + 12, b.y + 4]) });
    P.fallFrom = { [HAMMER]: (v) => [dx + R, dy + v * 4], [STEAL]: (v, b) => [dx + v * 6, b.y + b.h - 2] };
  }
  // the bins: loose heaps
  P.heaps = {}; for (const i of [HAMMER, STEAL]) { const b = P.bins[i], n = P.few ? 40 : 60, d = P.red, heap = []; for (let row = 0, y = b.y + b.h - d * 2.8; heap.length < n && y > b.y + d * 1.4; row++, y -= d * 2.233) { const line = []; for (let x = b.x + d * 3.2 + (row % 2) * d * 1.16; x < b.x + b.w - d * 2.1; x += d * 2.535) if (r() > row * 0.085) line.push([x + (r() - 0.5) * d * 0.55, y + (r() - 0.5) * d * 0.5]); heap.push(...line.sort(() => r() - 0.5)); } while (heap.length < n) heap.push([b.x + d * 3 + r() * (b.w - d * 6), b.y + b.h - d * 2.8 - r() * Math.max(0, b.h - d * 5)]); P.heaps[i] = heap; }
  return P;
}

export function backend() {
  const M = { answered: PEOPLE, sent: 0, passed: 0, refused: 0 }; // people of the crowd, and what one single visitor sends
  const NONE = -1; // no server is switched off
  let P = null, mode = -1, t = 0, five = 0, fiveTo = 0, leaves = false, off = -1, bin = 0, kind = HAMMER, red = [], due = 0, gone = 0, blink = 0, turn = 0, parts = []; const flows = { f: [], b: [[], [], [], [], []], o: [[], [], [], [], []], s: [[], []] }, lit = Array.from({ length: 5 }, () => Array.from({ length: 60 }, Math.random));
  const me = part("try-backend", { say: ["10,000 people use one API.", "Go on, knock it over."], hits: HITS, motto: ["Nobody forgotten.", "Nobody sneaks in.", "Sample data"], code: CODE, ran: RAN, need: ({ small, W, tight }) => (small ? (W < 560 ? 250 : 340) : tight ? 262 : 384), lay, start, pose, step });
  me.canvas.setAttribute("role", "img"); me.canvas.setAttribute("aria-label", "A crowd of dots goes through one door, nginx, to three copies of an API that use Redis and PostgreSQL.");

  // ------------------------------------------------ words, logos and the copies over the drawing
  const over = el("div", "t-over"), at = (n, x, y) => { n.style.left = x + "px"; n.style.top = y + "px"; }, words = (a, b) => { const p = el("p", "t-name"), s = el("b", "", a), e = el("em", "", b); p.append(s, e); return { p, b: s }; };
  const crowd = words("10,000 people", "one dot is 25 of them"), door = words("The door", "nginx"), copies = words("Three copies of the API", "FastAPI in Docker"), stores = [words("Remembers", "Redis"), words("Keeps the data", "PostgreSQL")], spot = (f) => { const d = el("span", "t-spot"); d.append(pic(f)); return d; }, spots = ["nginx.svg", "redis.svg", "postgresql.svg"].map(spot), tag = el("p", "t-tag"), tagB = el("b"), tagE = el("em"); tag.append(tagB, tagE); tag.dataset.side = "left"; copies.p.classList.add("t-copies");
  const servers = [0, 1, 2, 3, 4].map((i) => { const b = el("button", "t-srv"), say = el("span"); b.type = "button"; b.append(pic("fastapi.svg"), say); if (BASE.includes(i)) b.onclick = () => me.touch(OFF, i); else b.tabIndex = -1; return { b, say, img: b.firstChild }; });
  over.append(crowd.p, door.p, copies.p, ...stores.map((s) => s.p), ...spots, ...servers.map((s) => s.b), tag); me.draw.insertBefore(over, me.told);
  const put = (n, v) => { if (n.textContent !== v) n.textContent = v; }, people = () => Math.min(PEOPLE, Math.round(M.answered / EACH) * EACH);
  function show() {
    if (mode === HAMMER) me.add([M.sent, M.passed, M.refused], ["requests from you", "answered", "told to wait"]); else if (mode === STEAL) me.add([M.sent, M.passed, M.refused], ["accounts you tried", "opened", "stayed shut"]); else { const done = people(); me.add([PEOPLE, done, done < PEOPLE ? PEOPLE - done : null], ["people ask", "have an answer", "next in line"]); }
    put(copies.b, five > 0.5 && !leaves ? "Five copies of the API" : "Three copies of the API"); const name = P && P.tag(P.bins[kind], kind); if (name) at(tag, ...name); tag.classList.toggle("on", !!name && (mode === HAMMER || mode === STEAL) && M.refused > 0); if (mode === HAMMER) { put(tagB, `${count(M.refused)} requests`); put(tagE, "told to wait a minute"); } if (mode === STEAL) { put(tagB, `${count(M.refused)} tries`); put(tagE, "not your data"); }
    over.classList.toggle("stealing", mode === STEAL && P?.small);
  }
  /** the copies stand where the drawing has them */
  function seat() {
    const e = smooth(five); servers.forEach(({ b, say, img }, i) => { const o = P.box(i, e), extra = EXTRA.includes(i), down = off === i, there = !extra || five > 0.35, [lx, size] = P.logo(extra ? 1 : e); b.style.transform = `translate(${o.x}px,${o.y}px)`; b.style.width = o.w + "px"; b.style.height = o.h + "px"; img.style.left = lx + "px"; img.style.width = img.style.height = size + "px"; img.style.display = (extra && (leaves || five < 0.35 || (P.few && !P.low))) || (down && P.few) ? "none" : ""; say.style.left = (P.few ? (down ? 14 : lx + size / 2 + 5) : down ? lx + 26 : lx + 20) + "px"; b.className = "t-srv" + (down ? " off" : extra && leaves ? " leaves" : "") + (extra || down ? "" : " can"); say.style.width = P.few && extra ? o.w - 8 + "px" : ""; if (P.few && extra) say.style.left = "4px"; put(say, !there ? "" : down ? "switched off" : extra ? (P.few && P.low ? "" : leaves ? "leaves again" : "just started") : ""); say.style.whiteSpace = P.few && extra ? "normal" : ""; b.tabIndex = extra ? -1 : 0; b.setAttribute("aria-label", extra ? "Extra copy of the API" : down ? `Server ${i} is switched off` : `Switch server ${i} off`); b.style.visibility = there ? "" : "hidden"; });
  }
  function lay(size) {
    P = plan(size); const n = P.names, set = (w, [x, y, side]) => { at(w.p, x, y); w.p.dataset.side = side; }; over.classList.toggle("small", P.small); set(crowd, n.crowd); set(door, n.door); set(copies, n.copies); stores.forEach((s, j) => set(s, n.stores[j])); [P.door, ...P.stores].forEach(([x, y], j) => { at(spots[j], x, y); spots[j].style.setProperty("--r", (j ? P.storeR : P.R) + "px"); });
    over.classList.toggle("brief", !!P.low); if (!size.beside) at(me.told, P.told[0] * size.u, P.told[1] * size.u); else me.told.removeAttribute("style"); me.told.style.maxWidth = ""; for (const k of ["f"]) flows[k] = []; flows.b = flows.b.map(() => []); flows.o = flows.o.map(() => []); flows.s = [[], []]; const now = me.now, i = off; clear(); fillFlows(); if (now >= 0) me.hit(now, Math.max(0, i)); else { show(); seat(); paint(); }
  }

  // ------------------------------------------------ what runs
  const many = () => { const k = P.few ? 0.55 : 1, busy = mode === RUSH && t < 4.1 && five > 0; return { f: Math.round((mode === RUSH ? 92 : mode === AFTER ? 16 : mode === OFF && off > 0 ? 40 : 34) * k), b: (i) => (off === i || (EXTRA.includes(i) && (five < 0.8 || leaves)) ? 0 : Math.round((busy || (off > 0 && mode === OFF) ? 13 : mode === AFTER ? 5 : 8) * (P.few ? 0.45 : 1))), o: (i) => (off === i || (EXTRA.includes(i) && (five < 0.8 || leaves)) ? 0 : busy ? 5 : 4), s: P.few ? [3, 3] : [6, 4], v: busy ? 1.7 : 1 }; };
  /** a dot at q, across the way where the others are farthest. In the thin pipes they take turns left and right */
  let side = 1; const apart = (list, q, wide) => { if (!wide) return (side = -side) * (0.55 + Math.random() * 0.45); let best = 0, far = -1; for (let i = 0; i < 9; i++) { const u = Math.random() * 2 - 1, d = list.reduce((m, o) => Math.min(m, ((o.q - q) * P.long) ** 2 + ((o.u - u) * wide) ** 2), 1e9); if (d > far) { far = d; best = u; } } return best; };
  const particle = (list, q, wide) => ({ q, v: wide ? 0.97 + Math.random() * 0.06 : 1, u: apart(list, q, wide), r: 1 }), wideOf = (list) => (list === flows.f ? 62 : 0);
  /** the middle of the widest gap */
  const hole = (list) => { const q = list.filter((d) => !d.out).map((d) => d.q).sort((a, b) => a - b); if (!q.length) return Math.random(); let at0 = 0, best = -1; q.forEach((v, i) => { const next = i + 1 < q.length ? q[i + 1] : q[0] + 1; if (next - v > best) { best = next - v; at0 = v + best / 2; } }); return at0 % 1; };
  /** n dots on a way. New ones come in at its beginning, one after the other; when many are missing they appear in the gaps */
  function settle(list, n, first) { const wide = wideOf(list), phase = Math.random(); if (first) { for (let i = 0, k = list.length; i < n - k; i++) list.push(particle(list, wide ? (i * 0.618034) % 1 : ((i + phase) / n) % 1, wide)); return; } let alive = 0; for (const d of list) if (!d.out) alive++; while (alive < n * 0.55) { list.push({ ...particle(list, hole(list), wide), r: 0 }); alive++; } }
  const fillFlows = () => { const m = many(); settle(flows.f, m.f, true); flows.b.forEach((l, i) => settle(l, m.b(i), true)); flows.o.forEach((l, i) => settle(l, m.o(i), true)); flows.s.forEach((l, j) => settle(l, m.s[j], true)); };
  const run = (list, dt, speed, n) => { list.due = (list.due || 0) + dt * speed * n; for (const d of list) { d.q += dt * speed * d.v; if (d.out) d.r = Math.max(0, d.r - dt * 5); else d.r = Math.min(1, d.r + dt * 5); } const on = list.filter((d) => d.q < 1 && !(d.out && d.r <= 0)); on.due = list.due; while (on.due >= 1) { on.due--; on.push(particle(on.filter((o) => o.q < 0.4), on.due * 0.02, wideOf(list))); } return on; };
  const clear = () => { mode = -1; M.answered = PEOPLE; M.sent = M.passed = M.refused = 0; five = fiveTo = bin = due = gone = 0; off = NONE; leaves = false; red = []; };
  function start(i, which = 0) {
    // what still runs of the attack before ends neatly: everybody has an answer, every server is on, the bin empties
    M.answered = PEOPLE; M.sent = M.passed = M.refused = 0; off = NONE; fiveTo = 0; leaves = five > 0.4; for (const d of red) if (d.st !== "leave") d.st = "leave"; due = gone = 0; mode = i; t = 0; me.tell(SAY[i]);
    if (i === RUSH) { M.answered = 0; fiveTo = 0; leaves = false; } if (i === HAMMER || i === STEAL) { kind = i; bin = 0; parts = split(i === HAMMER ? KNOCKS - ALLOWED : TRIES, P.heaps[i].length); } if (i === OFF) { off = which || BASE[(1 + turn++) % 3]; flows.b[off].forEach((d) => (d.out = 1)); flows.o[off].forEach((d) => (d.out = 1)); }
    show(); seat();
  }
  const line = (d) => { const a = P.crowd(P.me), [x, y] = P.door, v = P.small ? [x, y - P.R] : [x - P.R - 4, y + 6], w = Math.hypot(v[0] - a[0], v[1] - a[1]) || 1, q = d.q; return [mix(a[0], v[0], q) - ((v[1] - a[1]) / w) * d.u * d.wide, mix(a[1], v[1], q) + ((v[0] - a[0]) / w) * d.u * d.wide]; };
  const fall = (d, from, j) => { const list = P.heaps[mode], to = list[j % list.length]; Object.assign(d, { st: "fall", q: 0, from, to }); d.T = 0.4 + Math.hypot(to[0] - from[0], to[1] - from[1]) / 520; };
  function step(dt) {
    t += dt; const m = many(), V = m.v * 118; if (mode === RUSH) { if (t > 0.55) fiveTo = 1; M.answered = PEOPLE * smooth(clamp((t - 0.45) / 3.7)) ** 0.92; if (t >= 4.2) { mode = AFTER; M.answered = PEOPLE; leaves = true; me.tell(SAY[AFTER]); t = 0; } } else if (mode === AFTER) { M.answered = PEOPLE; if (t > 2.1) fiveTo = 0; } else { M.answered = PEOPLE; if (mode === OFF && t > 4.8) off = NONE; }
    five = five < fiveTo ? Math.min(fiveTo, five + dt / 0.5) : Math.max(fiveTo, five - dt / 0.5); if (five === 0) leaves = false;
    settle(flows.f, m.f); const f = run(flows.f, dt, V / P.long, m.f); flows.f = f; flows.b.forEach((l, i) => settle(l, m.b(i))); flows.b = flows.b.map((l, i) => run(l, dt, V / 170, m.b(i))); if (P.out) { flows.o.forEach((l, i) => settle(l, m.o(i))); flows.o = flows.o.map((l, i) => run(l, dt, V / 80, m.o(i))); } flows.s.forEach((l, j) => settle(l, m.s[j])); flows.s = flows.s.map((l, j) => run(l, dt, V / 84, m.s[j]));
    blink += dt; if (blink > 0.09) { blink = 0; lit.forEach((l) => { for (let j = 0; j < 4; j++) l[Math.floor(Math.random() * l.length)] = Math.random(); }); }
    // one single visitor: 500 requests of his own, or 300 tries at other accounts
    if (mode === HAMMER || mode === STEAL) {
      const pass = mode === HAMMER ? 4 : 0, n = P.heaps[mode].length + pass, each = (no) => (no < pass ? ALLOWED / pass : parts[no - pass]), time = mode === HAMMER ? 3.3 : 2.7; bin = Math.min(1, bin + dt / 0.25); due += (dt * n) / time; while (due >= 1 && gone < n) { due--; red.push({ st: "line", q: 0, u: Math.random() * 2 - 1, wide: mode === HAMMER ? (P.few ? 2.2 : 4.5) : 0.6, n: each(gone), no: gone++ }); }
      const a = P.crowd(P.me), long = Math.hypot(P.door[0] - a[0], P.door[1] - a[1]);
      for (const d of red) {
        if (d.st === "line") { d.q += (dt * 330) / Math.max(90, long); if (d.q >= 1) { if (d.no >= pass && mode === HAMMER) { M.sent += d.n; M.refused += d.n; fall(d, P.fallFrom[HAMMER](d.u), d.no - pass); } else { if (mode === HAMMER) { M.sent += d.n; M.passed += d.n; } Object.assign(d, { st: "branch", q: 0, to: mode === STEAL ? 2 : 1 + (d.no % 3) }); } } }
        else if (d.st === "branch") { d.q += (dt * 300) / (P.small ? 60 : 170); if (d.q >= 1) { if (mode === STEAL) { M.sent += d.n; M.refused += d.n; fall(d, P.fallFrom[STEAL](d.u, P.box(2, smooth(five))), d.no); } else d.st = "over"; } }
      }
    }
    for (const d of red) if (d.st === "fall") { d.q += dt / d.T; if (d.q >= 1) d.st = "lie"; } else if (d.st === "leave") { d.r = (d.r ?? 1) - dt * 5; if (d.r <= 0) d.st = "over"; } red = red.filter((d) => d.st !== "over"); if (mode !== HAMMER && mode !== STEAL) bin = Math.max(0, bin - dt / 0.25);
    show(); seat(); paint();
  }
  /** the picture of an attack without movement, with the numbers of the drawings */
  let later = 0;
  function pose(i, which = 0) {
    clear(); clearTimeout(later); const r = dice(7); mode = i; me.tell(SAY[i]); t = 1;
    if (i === RUSH) { M.answered = 8850; five = fiveTo = 1; later = setTimeout(() => { if (me.now === RUSH && mode === RUSH && (calm || motion.still)) { me.now = RUSH; pose(AFTER); } }, 2600); } if (i === AFTER) { five = fiveTo = 1; leaves = true; } if (i === OFF) off = which || 2;
    if (i === HAMMER || i === STEAL) { kind = i; bin = 1; const all = i === HAMMER ? KNOCKS : TRIES; M.sent = all; M.passed = i === HAMMER ? ALLOWED : 0; M.refused = all - M.passed; const n = i === HAMMER ? 22 : 13; for (let j = 0; j < n; j++) red.push({ st: "line", q: (j + 1.4) / (n + 1), u: r() * 2 - 1, wide: i === HAMMER ? (P.few ? 2.2 : 4.5) : 0, n: 0, no: 0 }); if (i === STEAL) for (let j = 0; j < 5; j++) red.push({ st: "branch", q: 0.36 + j * 0.13, u: 0, n: 0, no: 0, to: 2 }); P.heaps[i].forEach((to) => red.push({ st: "lie", to })); for (let j = 0; j < (i === HAMMER ? 8 : 2); j++) { const d = { u: r() * 2 - 1 }; fall(d, P.fallFrom[i](d.u, P.box(2, 0)), 40 + j); d.q = Math.sqrt(0.04 + j * (i === HAMMER ? 0.09 : 0.16)); red.push(d); } gone = 1e9; }
    flows.f = []; flows.b = flows.b.map(() => []); flows.o = flows.o.map(() => []); flows.s = [[], []]; fillFlows(); show(); seat(); paint();
  }

  // ------------------------------------------------ painting
  function paint() {
    const g = me.g, e = smooth(five), th = P.thick(e), boxes = [0, 1, 2, 3, 4].map((i) => ((EXTRA.includes(i) ? five > 0.35 : true) ? P.box(i, e) : null)), here = boxes.filter(Boolean); g.clearRect(-20, -20, P.W + 40, P.H + 40); g.fillStyle = g.strokeStyle = GREY; P.funnelShape(g);
    const reach = (b) => P.way(b); g.lineWidth = th; for (const b of here) { const w = reach(b); g.beginPath(); g.moveTo(...w[0]); g.bezierCurveTo(...w[1], ...w[2], ...w[3]); g.stroke(); if (P.out) { const o = P.out(b); g.beginPath(); g.moveTo(b.x + b.w - 4, o[0][1]); g.lineTo(...o[1]); g.stroke(); } } P.bus(g, P.out ? here : boxes, P.out ? th : P.thick(0));
    if (bin > 0) { const b = P.bins[kind], [x, y, w, h] = b.pipe, q = smooth(bin); g.globalAlpha = q; g.fillStyle = GREY; g.fillRect(x, y, w, h); g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, Math.min(15, b.h / 2.4)); g.fill(); g.globalAlpha = 1; }
    // the crowd: black has an answer, a ring is next in line
    const done = Math.round(people() / EACH), one = mode === HAMMER || mode === STEAL; g.fillStyle = "#000"; g.beginPath(); for (let i = 0; i < done; i++) if (!(one && i === P.me)) disc(g, ...P.crowd(i), P.r); g.fill(); if (done < DOTS) { g.strokeStyle = "#9a9a9a"; g.lineWidth = P.r * 0.366; g.beginPath(); for (let i = done; i < DOTS; i++) disc(g, ...P.crowd(i), P.r * 0.854); g.stroke(); }
    const [ax, ay] = P.crowd(P.me), [bx, by] = P.door, near = (x, y) => one && Math.abs((by - ay) * x - (bx - ax) * y + bx * ay - by * ax) / Math.hypot(by - ay, bx - ax) < (P.few ? 8 : 13);
    g.fillStyle = "#000"; g.beginPath(); for (const d of flows.f) { const [x, y] = P.funnel(d.q, d.u); if (!near(x, y)) disc(g, x, y, P.dot * 1.08 * d.r * clamp(d.q * 22)); }
    boxes.forEach((b, i) => { if (!b) return; const w = P.way(b); for (const d of flows.b[i]) { const [x, y] = bezier(...w, P.small ? d.q : mix(0.14, 1, d.q)), s = P.side(d.u * Math.max(2, th / 2 - P.dot - 5)); disc(g, x + s[0], y + s[1], P.dot * d.r * (P.small ? clamp(d.q * 5) : clamp((d.q - 0.1) * 12))); } if (P.out) { const [a, z] = P.out(b); for (const d of flows.o[i]) disc(g, mix(a[0], z[0], d.q), a[1] + d.u * 5.5, P.dot * d.r); } });
    [0, 1].forEach((j) => { if (P.out) { const [a, z] = P.toStore(j); for (const d of flows.s[j]) disc(g, mix(a[0], z[0], d.q), a[1] + d.u * 6.5, P.dot * d.r); } else { const b = boxes[j ? 3 : 1], w = P.toStore(j, b); if (off !== (j ? 3 : 1)) for (const d of flows.s[j]) { const [x, y] = bezier(...w, d.q); disc(g, x + d.u * 4, y, P.dot * d.r); } } }); g.fill();
    g.fillStyle = RED; g.beginPath(); if (one) disc(g, ax, ay, P.few ? P.r * 1.9 : 7.5);
    for (const d of red) { let x, y; if (d.st === "line") [x, y] = line(d); else if (d.st === "branch") { [x, y] = bezier(...P.way(boxes[d.to] || P.box(d.to, e)), d.q); const s = P.side(d.u * 4); x += s[0]; y += s[1]; } else if (d.st === "fall") { const q = Math.min(1, d.q), side = P.small && kind === HAMMER; y = side ? mix(d.from[1], d.to[1], clamp((q - 0.35) / 0.65) ** 2) : mix(d.from[1], d.to[1], q * q); const mouth = P.bins[kind].y - 4; x = mix(d.from[0], d.to[0], side ? smooth(q) : smooth(clamp((y - mouth) / Math.max(8, d.to[1] - mouth)))); } else if (d.to) [x, y] = Array.isArray(d.to) ? d.to : [NaN, NaN]; else [x, y] = line(d); if (x === x) disc(g, x, y, P.red * (d.r ?? 1)); } g.fill();
    // the copies of the API, over everything that runs behind them
    boxes.forEach((b, i) => {
      if (!b) return; const extra = EXTRA.includes(i), down = off === i, a = extra ? clamp((five - 0.35) / 0.4) : 1, left = extra && leaves; g.globalAlpha = a; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, Math.min(mix(15, 11, e), b.h / 2.6)); g.fillStyle = extra && !leaves ? "#000" : "#fff"; g.fill(); g.lineWidth = 1.7; g.strokeStyle = down ? RED : left ? "#b9b9b9" : "#000"; if (down || left) g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]);
      if (!extra && !down) for (const five5 of [0, 1]) { const show = five5 ? clamp(e * 2 - 1) : clamp(1 - e * 2); if (!show) continue; const [x0, cols, rows, dx, dy] = P.slots[five5], load = mode === RUSH ? 1.1 : mode === AFTER ? 0.34 : mode === OFF && off > 0 ? 0.85 : 0.62; for (const on of [0, 1]) { g.globalAlpha = show; g.fillStyle = on ? "#000" : "#dedede"; g.beginPath(); for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (lit[i][y * cols + x] < load === !!on) disc(g, b.x + x0 + x * dx, b.y + b.h / 2 + (y - (rows - 1) / 2) * dy, P.few ? 3 : 3.7); g.fill(); } }
      g.globalAlpha = 1;
    });
  }
  return me;
}
