const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Impact numbers count up once, when they scroll into view. Screen readers get the final value.
if (!calm && "IntersectionObserver" in window) {
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      seen.unobserve(target);
      const text = target.textContent;
      const [digits] = text.match(/[\d.]+/);
      const places = (digits.split(".")[1] || "").length;
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min((now - start) / 900, 1);
        const value = (digits * (1 - (1 - t) ** 3)).toFixed(places);
        target.textContent = t < 1 ? text.replace(digits, value) : text;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, { threshold: 0.6 });
  document.querySelectorAll("[data-count]").forEach((el) => seen.observe(el));
}

// Demo: questions are tabs, answers are tab panels. Arrow keys, Home and End move between them.
const tabs = [...document.querySelectorAll('[role="tab"]')];
const select = (tab) => {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute("aria-selected", on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
  }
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
