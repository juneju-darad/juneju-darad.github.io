const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const root = document.documentElement;
const data = JSON.parse($("#data").textContent);
const moving = () => root.dataset.motion === "on";
const wait = (ms) => new Promise((done) => setTimeout(done, moving() ? ms : Math.min(ms, 40)));
const svg = (tag, attrs) => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  return el;
};
const onScreen = new WeakMap();
const watcher = new IntersectionObserver((list) => { for (const e of list) onScreen.set(e.target, e.isIntersecting); });
const visible = (el) => onScreen.get(el) && !document.hidden;

// ---------- theme: follows the system until the visitor chooses ----------
const colour = $('meta[name="theme-color"]');
const paint = () => { colour.content = root.dataset.theme === "dark" ? "#0f1115" : "#eef0f3"; };
paint();
$("#theme").addEventListener("click", (e) => {
  const flip = () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.theme = root.dataset.theme; } catch { /* private mode: the choice lasts for this visit */ }
    paint();
  };
  if (!document.startViewTransition || !moving()) return flip();
  const box = e.currentTarget.getBoundingClientRect();
  root.style.setProperty("--tx", `${box.left + box.width / 2}px`);
  root.style.setProperty("--ty", `${box.top + box.height / 2}px`);
  document.startViewTransition(flip);
});

// ---------- motion ----------
const motion = $("#motion");
const showMotion = () => {
  motion.setAttribute("aria-pressed", !moving());
};
showMotion();
motion.addEventListener("click", () => { root.dataset.motion = moving() ? "off" : "on"; showMotion(); });

// ---------- clock, dock ----------
const clock = $("[data-clock]");
const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });
const tell = () => { clock.textContent = `${time.format(new Date())} in Bangladesh (UTC+6)`; };
tell();
clock.hidden = false;
setInterval(tell, 15000);

const dock = $$(".dock a").map((a) => [a, $(a.hash)]);
const spy = () => {
  const end = scrollY + innerHeight >= root.scrollHeight - 4;
  let now = dock[0];
  for (const d of dock) if (end || d[1].getBoundingClientRect().top < innerHeight * 0.45) now = d;
  for (const [a] of dock) a === now[0] ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
};
let due = false;
addEventListener("scroll", () => {
  if (due) return;
  due = true;
  requestAnimationFrame(() => { due = false; spy(); });
}, { passive: true });
spy();

// ---------- live counter ----------
const odo = $("[data-count]");
watcher.observe(odo);
const perMs = data.perDay / 86400000;
const count = () => { odo.textContent = Math.floor(performance.now() * perMs).toLocaleString("en-US"); };
count();
setInterval(() => { if (moving() && visible(odo)) count(); }, 90);

// ---------- experience ----------
for (const job of $$(".job")) {
  const button = $(".more", job), body = $(".body", job);
  const set = (open) => {
    job.classList.toggle("open", open);
    button.setAttribute("aria-expanded", open);
    body.inert = !open;
  };
  set(job.classList.contains("open"));
  button.addEventListener("click", () => set(!job.classList.contains("open")));
}
const flips = $$(".flips");
flips.forEach((f) => watcher.observe(f));
let turn = 0;
setInterval(() => {
  if (!moving()) return;
  const f = flips[turn++ % flips.length];
  if (visible(f) && !f.matches(":hover")) f.classList.toggle("turned");
}, 1300);

// ---------- contact: the sentence becomes the message ----------
const contact = $("#contact"), what = $("#what"), field = $("#field"), actions = $("#contact .actions");
const compose = () => {
  field.dataset.domain = field.selectedOptions[0]?.dataset.domain || "data";
  const line = `Hi Darad, I'm reaching out about ${what.value} in ${field.value}.`;
  $$("#contact [data-wa]").forEach((a) => { a.href = `${data.wa}?text=${encodeURIComponent(line)}`; });
  $$("#contact [data-mail]").forEach((a) => { a.href = `mailto:${data.mail}?subject=${encodeURIComponent(`About ${what.value} in ${field.value}`)}&body=${encodeURIComponent(line)}`; });
};
let fieldLocked = false, swapTimer = 0;
const cancelSwap = () => {
  if (swapTimer) { clearTimeout(swapTimer); swapTimer = 0; }
  field.classList.remove("swap");
};
const interacting = () =>
  field.matches(":hover, :focus") ||
  what.matches(":focus") ||
  actions.matches(":hover, :focus-within");
what.addEventListener("change", compose);
field.addEventListener("pointerenter", cancelSwap);
field.addEventListener("pointerdown", cancelSwap);
field.addEventListener("focus", cancelSwap);
field.addEventListener("change", () => { fieldLocked = true; cancelSwap(); compose(); });
motion.addEventListener("click", () => { if (!moving()) cancelSwap(); });
watcher.observe(contact);
setInterval(() => {
  if (fieldLocked || !moving() || !visible(contact) || interacting() || swapTimer) return;
  field.classList.add("swap");
  swapTimer = setTimeout(() => {
    swapTimer = 0;
    if (fieldLocked || !moving() || interacting()) { field.classList.remove("swap"); return; }
    field.selectedIndex = (field.selectedIndex + 1) % field.options.length;
    compose();
    requestAnimationFrame(() => field.classList.remove("swap"));
  }, 180);
}, 2600);
compose();
