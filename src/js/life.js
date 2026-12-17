// ---------- travel ----------
{
  const atlas = $(".atlas"), note = $("#trip-note"), buttons = $$("[data-trip]");
  const notes = JSON.parse(atlas.dataset.notes);
  const show = (i) => {
    $$("[data-c]", atlas).forEach((el) => el.classList.toggle("on", el.dataset.c === String(i)));
    buttons.forEach((b) => b.setAttribute("aria-pressed", b.dataset.trip === String(i)));
    note.textContent = notes[i];
  };
  buttons.forEach((b) => b.addEventListener("click", () => show(+b.dataset.trip)));
  show(0);
}

// ---------- penalties: the keeper counts where you shoot after each kind of shot ----------
{
  const ball = $(".ball"), keeper = $(".keeper"), score = $("#score"), bars = $$(".guess i");
  const after = [0, 1, 2, 3].map(() => [1, 1, 1]); // row 3 is "no shot yet"
  const X = [62, 150, 238], Y = [52, 112];
  let last = 3, goals = 0, saves = 0, busy = false;
  const odds = () => {
    const overall = [0, 1, 2].map((c) => after.reduce((s, r) => s + r[c] - 1, 0));
    const mix = after[last].map((n, c) => n * 2 + overall[c]);
    const all = mix.reduce((a, b) => a + b);
    return mix.map((n) => n / all);
  };
  const tell = () => odds().forEach((p, i) => { bars[i].style.height = `${Math.round(p * 100)}%`; });
  const put = (el, x, y, r = 0) => { el.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg)`; };
  const reset = () => { put(ball, 0, 0); put(keeper, 150, 104); };
  reset();
  tell();
  $$("[data-zone]").forEach((b) => b.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    const col = b.dataset.zone % 3, row = Math.floor(b.dataset.zone / 3);
    const p = odds(), top = Math.max(...p);
    const picks = [0, 1, 2].filter((c) => p[c] === top);
    const dive = picks[Math.floor(Math.random() * picks.length)];
    put(ball, X[col] - 150, Y[row] - 160);
    put(keeper, X[dive], dive === 1 ? 90 : 96, (dive - 1) * 58);
    after[last][col]++;
    last = col;
    const saved = dive === col;
    saved ? saves++ : goals++;
    await wait(420);
    score.textContent = `${saved ? "Saved!" : "Goal!"} You ${goals}, keeper ${saves}`;
    tell();
    await wait(800);
    reset();
    await wait(250);
    busy = false;
  }));
}
