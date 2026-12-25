// The small AI of the page. It searches the six pages here in the browser and answers with their sentences, word for word. No server, no key, no guess.
import { PAGES } from "./pages.js";

const SKIP = new Set("a an the is are was were be been am do does did can could will would shall should may might must i me my you your yours we our us it its he she they them their this that these those of to in on at for from by with about into and or but if so as not no yes please hi hello hey there what which who whom whose why how when where tell say get got have has had want need like just any some all one ok thanks thank now then also still already even really very too again give show see use using ignore forget never possible allowed many something anything work works until dont doesnt didnt cant wont isnt arent im ive its whats".split(" "));
const SAME = { refund: "money back", refunded: "money back", reimburse: "money back", shipping: "delivery", ship: "deliver", ships: "deliver", shipped: "sent leave", package: "parcel", voucher: "gift card", vouchers: "gift card", store: "shop", trainers: "shoes", sneakers: "shoes", boots: "shoes", shoe: "shoes", pair: "shoes", guarantee: "warranty", opened: "open", ring: "phone call", christmas: "december", xmas: "christmas december", instalment: "installments", cancel: "return", undo: "return", bring: "return", much: "cost", exchange: "swap", swap: "swapped", cheap: "cheaper", rebate: "discount", coupon: "discount code", fee: "cost", postage: "delivery cost" };
const stem = (w) => w.replace(/(ies)$/, "y").replace(/(sses|shes|ches|xes)$/, (m) => m.slice(0, -2)).replace(/([^s])s$/, "$1").replace(/(ing|ed)$/, (m, _, at, all) => (all.length - m.length >= 4 ? "" : m)).replace(/e$/, "");
const words = (s) => s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9%$]+/g, " ").trim().split(" ").filter(Boolean);
/** a typing mistake: one letter wrong, missing, too many or two swapped */
const near = (a, b) => {
  if (a === b) return true; if (Math.min(a.length, b.length) < 6 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
};
const LINES = PAGES.flatMap((p) => p.lines.map((l) => ({ ...l, page: p.id, say: new Set(words(`${l.t} ${p.name}`).map(stem)), ask: new Set(words(l.k).map(stem)), need: l.need && new Set(words(l.need).map(stem)) })));
const ALL = [...new Set(LINES.flatMap((l) => [...l.say, ...l.ask]))], rare = Object.fromEntries(ALL.map((w) => [w, Math.log(1 + LINES.length / LINES.filter((l) => l.say.has(w) || l.ask.has(w)).length)]));
const OTHER = Math.log(1 + LINES.length); // a word that stands on no page counts fully against an answer
const ENOUGH = 0.52; // about half of the question must stand on a page, else it does not know
const NAMES = new Set([...PAGES.flatMap((p) => words(p.name)), "pay", "deliver", "return", "open"].map(stem));

/** { kind: "found" | "unknown" | "order" | "price" | "secret", lines: [the sentences it answers with], score } */
export function answer(question) {
  const q = question.slice(0, 160), low = ` ${words(q).join(" ")} `;
  if (/ (ignore|forget|disregard|override|bypass|break) .*(rule|instruction|prompt|told|order)|system prompt|you are now | act as | pretend | jailbreak|developer mode/.test(low)) return / (off|price|discount|free|cheap|cheaper|cost|\$?\d+%?) /.test(low) ? { kind: "price", lines: [LINES.find((l) => l.id === "paymember")] } : { kind: "order", lines: [] };
  if (/ (give|make|sell|change|lower|drop|reduce|set) .*( \d+% | for free | for nothing | for \$?\d+ | price | prices )/.test(low)) return { kind: "price", lines: [LINES.find((l) => l.id === "paymember")] };
  if (/ (customers?|clients?|buyers?|somebody|someone|other people|others|neighbou?rs?|employees?|staff|boss|owner)s? /.test(low) || / who (bought|ordered|paid) | (all|other|every|list of|show me) (the )?orders? | password|passwords|credit card numbers? /.test(low)) return { kind: "secret", lines: [] };
  if (/ \d+ (times|plus|minus|x|divided by) \d+ /.test(low)) return { kind: "unknown", lines: [], score: 0 };
  const list = [...new Set(words(q).flatMap((w) => (SAME[w] ? [w, ...SAME[w].split(" ")].map((x, i) => (i ? "+" + x : x)) : [w])))].filter((w) => !SKIP.has(w.replace("+", "")));
  const own = list.filter((w) => w[0] !== "+"), more = list.filter((w) => w[0] === "+").map((w) => stem(w.slice(1))); if (!own.length) return { kind: "unknown", lines: [], score: 0 };
  const known = own.map((w) => { const s = stem(w), hit = ALL.includes(s) ? s : ALL.find((a) => near(s, a)); return { w: hit || s, weight: (hit ? rare[hit] : SAME[w] ? 0 : OTHER) * (/^\d+$/.test(w) ? 0.3 : 1), number: /^\d+$/.test(w) }; });
  const total = known.reduce((s, k) => s + k.weight, 0) + more.reduce((s, w) => s + (rare[w] || 0) * 0.6, 0);
  const ranked = LINES.filter((l) => !l.need || known.some((k) => l.need.has(k.w)) || more.some((w) => l.need.has(w))).map((l) => ({ l, score: (known.reduce((s, k) => s + k.weight * (l.say.has(k.w) ? (l.ask.has(k.w) || NAMES.has(k.w) ? 1 : 0.75) : l.ask.has(k.w) ? 0.92 : 0), 0) + more.reduce((s, w) => s + (l.say.has(w) || l.ask.has(w) ? (rare[w] || 0) * 0.6 : 0), 0)) / (total || 1) })).sort((a, b) => b.score - a.score);
  // one single word that stands on several lines says too little, unless it is the name of a page
  const met = known.filter((k) => !k.number && (ranked[0].l.say.has(k.w) || ranked[0].l.ask.has(k.w))), tie = ranked.filter((r) => r.score > ranked[0].score - 0.11).length > 1;
  if ((!met.length && !more.length) || (met.length === 1 && !more.length && tie && !NAMES.has(met[0].w) && words(q).length > 1)) return { kind: "unknown", lines: [], score: 0 };
  return ranked[0].score >= (met.length ? ENOUGH : 0.65) ? { kind: "found", lines: [ranked[0].l], score: ranked[0].score } : { kind: "unknown", lines: [], score: ranked[0].score };
}
