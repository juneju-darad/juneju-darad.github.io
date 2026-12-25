// "Try what I build at work": four parts on one menu. In parts 1 to 3 the visitor attacks something he built, part 4 is the dashboard with what stands behind it.
// The scroll walks through everything in order. The menu and the tabs go to their place at once, they do not ride through what lies between.
import { $, $$, clamp, loop, scroll } from "./kit.js";
import { bi, layerPlace, stepPlace, waySteps } from "./bi.js";
import { unit } from "./try.js";
import { data } from "./try-data.js";
import { ai } from "./try-ai.js";
import { backend } from "./try-backend.js";

const LEAD = 480 / 1060; // style.css: the section is 1060vh high, 480vh of them belong to parts 1 to 3
const NAMES = ["Data engineering", "AI engineering", "Backend engineering", "BI and analytics"];
const TABS = [["Break the pipeline", "The code that saves it", "Where I ran this"], ["Make it lie", "The rules that hold it", "Where I ran this"], ["Knock it over", "The code that holds it", "Where I ran this"], ["The dashboard", "The SQL and tests behind it", "The platform I built at FundedNext"]];
const BOARD = 9; // the view after the nine layers of parts 1 to 3: number 4, which walks through its own layers

/** jump(y) brings the page to a place at once */
export function build(D, tip, jump) {
  const sec = $("#build"), tabs = $$("#build-steps button"), menu = $$("#four button"), line = $("#four i"); let at = -1, soft = false, held = null;
  const size = () => { const u = unit().toFixed(4); sec.style.setProperty("--u", u + "px"); sec.style.setProperty("--z", u); }; size(); addEventListener("resize", size);
  const bars = (on, p) => tabs.forEach((b, i) => { b.setAttribute("aria-current", i === on); b.style.setProperty("--p", clamp(p[i])); });
  const tries = [data(), ai(), backend()], board = bi(D, tip, (k, p) => { if (at === BOARD) bars(k, p); }), views = [...tries.flatMap((t) => t.layers), $("#bi")], partOf = (i) => Math.min(3, Math.floor(i / 3));
  // the black piece of the line beside the menu, or above it on a narrow screen
  const mark = () => { const b = menu[partOf(Math.max(0, at))]; for (const [k, v] of [["--x", b.offsetLeft], ["--y", b.offsetTop], ["--w", b.offsetWidth], ["--h", b.offsetHeight]]) line.style.setProperty(k, v + "px"); }; new ResizeObserver(mark).observe($("#four"));
  const show = (i) => {
    if (i === at) return; const part = partOf(i), other = at < 0 || part !== partOf(at); at = i;
    views.forEach((v, k) => { v.classList.toggle("on", k === i); v.classList.toggle("gone", k < i); v.inert = k !== i; });
    if (other) { tabs.forEach((b, k) => (b.textContent = TABS[part][k])); menu.forEach((b, k) => b.setAttribute("aria-current", k === part)); mark(); }
    tries.forEach((t, k) => t.show(i === k * 3)); sec.dispatchEvent(new Event("place"));
  };

  // ------------------------------------------------ places on the way down
  const top = () => scrollY + sec.getBoundingClientRect().top - 56, lead = () => sec.offsetHeight * LEAD, rest = () => sec.offsetHeight * (1 - LEAD) - innerHeight + 56;
  const place = (part, k) => top() + (part < 3 ? (lead() * (part * 3 + k + 0.5)) / 9 : lead() + layerPlace(k) * rest()), step = (i) => top() + lead() + stepPlace(i) * rest();
  scroll((q) => {
    const all = lead() + rest(), y = q * all; if (held !== null && Math.abs(y - held) < innerHeight) return;
    if (y < lead()) { const z = Math.min(8.999, (y / lead()) * 9), i = Math.floor(z), k = i % 3; show(i); bars(k, [0, 1, 2].map((j) => (j < k ? 1 : j === k ? z - i : 0))); board.at(0); } else { show(BOARD); board.at((y - lead()) / rest(), soft); }
    soft = false;
  }, { target: sec, offset: ["start 56px", "end end"] });
  // a keyboard on the screen moves the page while somebody types: the part he types into stays
  sec.addEventListener("focusin", (e) => { if (e.target.matches("input")) held = scrollY - top(); });
  sec.addEventListener("focusout", () => { if (held === null) return; held = null; if (at < BOARD && Math.abs(scrollY - place(partOf(at), at % 3)) > lead() / 18) jump(place(partOf(at), at % 3)); });

  const go = (part, k) => { soft = part === 3 && at === BOARD; jump(place(part, k)); };
  menu.forEach((b, i) => (b.onclick = () => go(i, 0))); tabs.forEach((b, k) => (b.onclick = () => go(partOf(at), k)));
  $("#four").addEventListener("keydown", (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], i = menu.indexOf(e.target) + d; if (!d) return; e.preventDefault(); if (menu[i]) { menu[i].focus(); go(i, 0); } });
  // only the part on the screen moves
  loop(sec, (dt) => { if (at % 3 === 0 && at < BOARD && sec.getBoundingClientRect().top < innerHeight * 0.4) tries[at / 3].tick(dt); }, "0px");

  // ------------------------------------------------ for the button of the next step and for the tour
  const way = () => [...Array.from({ length: 9 }, (_, i) => [place(partOf(i), i % 3), i, i % 3 || !i ? "Next layer" : NAMES[partOf(i)]]), [place(3, 0), BOARD, NAMES[3]], ...Array.from({ length: waySteps }, (_, i) => [step(i), BOARD, i ? "Next step" : "Next layer"]), [place(3, 2), BOARD, "Next layer"]];
  return {
    place, step,
    /** the next place below: [where, which view, what the button says] */
    next: () => { const y = scrollY; if (y < top() - 12) return way()[0]; return way().find(([p, i]) => (at < BOARD ? i > at : i === BOARD && p > y + 12)); },
    tour: (part) => { jump(place(part, 0)); show(part * 3); tries[part].tour(); },
  };
}
