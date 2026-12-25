// Number 4, "BI and analytics": the dashboard, then its back, then the platform underneath. The scroll turns the pages, the three tabs do it too.
// While the back is shown the scroll also walks the way of the rows, step by step, from the raw changes to the report.
import { $, animate, calm, clamp, el, mix, smooth } from "./kit.js";
import { dashboard } from "./dash.js";
import { arch } from "./arch.js";

const STOPS = [0.12, 0.52, 0.93]; // where each page stands still, counted on the way of the three pages alone
const IN = 0.257, OUT = 0.779; // between these two parts of the whole scroll the back stays, and its steps take turns
export const waySteps = 6;
// the whole scroll, as a place on the way of the three pages: the back takes most of the room, the turns keep their length
const pageAt = (q) => (q < IN ? (q / IN) * 0.44 : q < OUT ? 0.44 + ((q - IN) / (OUT - IN)) * 0.18 : 0.62 + ((q - OUT) / (1 - OUT)) * 0.38);
const whole = (p) => (p < 0.44 ? (p / 0.44) * IN : p < 0.62 ? IN + ((p - 0.44) / 0.18) * (OUT - IN) : OUT + ((p - 0.62) / 0.38) * (1 - OUT));
// which step of the back is on, and how far through it: none in front of the dashboard, the first while the page turns, the last while it shrinks
const stepAt = (q) => { if (pageAt(q) < 0.26) return [-1, 0]; if (q < IN) return [0, 0]; if (q >= OUT) return [waySteps - 1, 1]; const s = ((q - IN) / (OUT - IN)) * waySteps, k = Math.min(waySteps - 1, Math.floor(s)); return [k, s - k]; };
/** the place of a step of the back on the way through this part: its middle */
export const stepPlace = (i) => IN + ((i + 0.5) / waySteps) * (OUT - IN);
/** the place of a layer */
export const layerPlace = (k) => (k === 1 ? stepPlace(0) : whole(STOPS[k]));

/** mark(k, bars) tells the tabs which layer is on and how far each one is */
export function bi(D, tip, mark) {
  const area = $("#build-area"), frame = $("#frame"), plan = $("#plan"), note = $("#build-note"), rest = el("span", "", "Sample data. Change a filter or click a number.");
  const dash = dashboard(frame, D, tip), route = el("span"), A = arch(plan, route); let page = -1, run = null, idle = 0, turning = null, last = 0;
  const show = (k) => { if (k === page) return; page = k; note.replaceChildren([rest, dash.note, route][k]); plan.dataset.on = k === 2 ? "1" : "0"; if (k === 2) A.start(); };
  const at = (p) => { last = p; const turn = smooth(clamp((p - 0.26) / 0.18)), want = clamp((p - 0.62) / 0.2); dash.setX(1 - turn); run?.stop(); clearTimeout(idle); sink(want, p, turn);
    // whoever stops half way never looks at a half-shrunk page: it finishes by itself
    if (!calm && want > 0 && want < 1) idle = setTimeout(() => (run = animate(want, want > 0.4 ? 1 : 0, { duration: 0.6, ease: "easeInOut", onUpdate: (v) => sink(v, p, turn) })), 200);
  };
  const sink = (v, p, turn) => {
    const out = smooth(v); show(out > 0.6 ? 2 : turn > 0.5 ? 1 : 0); mark(page, [p / 0.35, (p - 0.35) / 0.34, (p - 0.69) / 0.24]);
    // the whole frame shrinks into the node "dbt and SQL" of the plan
    const h = A.home(), w = area.clientWidth, H = area.clientHeight, k = mix(1, 0.075, out); frame.style.transform = out ? `translate(${(h.x - 0.5) * w * out}px, ${(h.y - 0.5) * H * out}px) scale(${k})` : ""; frame.style.opacity = clamp((1 - out) * 5); frame.style.visibility = out >= 1 ? "hidden" : ""; frame.style.pointerEvents = out > 0.05 ? "none" : "";
    plan.style.opacity = clamp((out - 0.35) * 2.2); plan.style.visibility = out < 0.3 ? "hidden" : ""; plan.style.transform = `scale(${mix(1.05, 1, clamp((out - 0.3) / 0.7))})`; plan.style.pointerEvents = out > 0.95 ? "" : "none";
  };
  return {
    /** q: how far through this part the scroll is. soft: somebody clicked a tab, the pages turn by themselves instead of with the scroll */
    at(q, soft) {
      dash.free(); turning?.stop(); let p = pageAt(q); if (calm) p = STOPS.reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a));
      if (soft && !calm && Math.abs(p - last) > 0.1) turning = animate(last, p, { duration: 0.75, ease: "easeInOut", onUpdate: at }); else at(p);
      dash.step(...stepAt(q));
    },
  };
}
