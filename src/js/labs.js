// ---------- lab: pipeline ----------
{
  const box = $(".dag"), lines = $(".lines", box), tasks = $$(".task", box), say = $("#dag-say"), go = $("#dag-run");
  const deps = tasks.map((t) => (t.dataset.deps ? t.dataset.deps.split(",").map(Number) : []));
  const draw = () => {
    const b = box.getBoundingClientRect();
    lines.setAttribute("viewBox", `0 0 ${b.width} ${b.height}`);
    const down = getComputedStyle(box).getPropertyValue("--down").trim() === "1";
    lines.replaceChildren(...tasks.flatMap((t, i) => deps[i].map((d) => {
      const p = tasks[d].getBoundingClientRect(), q = t.getBoundingClientRect();
      const [x1, y1, x2, y2] = down
        ? [p.left + p.width / 2, p.bottom, q.left + q.width / 2, q.top]
        : [p.right, p.top + p.height / 2, q.left, q.top + q.height / 2];
      const mx = (x1 + x2) / 2 - b.left, my = (y1 + y2) / 2 - b.top;
      const mid = down ? `C${x1 - b.left} ${my} ${x2 - b.left} ${my}` : `C${mx} ${y1 - b.top} ${mx} ${y2 - b.top}`;
      return svg("path", { d: `M${x1 - b.left} ${y1 - b.top}${mid} ${x2 - b.left} ${y2 - b.top}`, "data-from": d });
    })));
  };
  new ResizeObserver(draw).observe(box);

  const set = (i, state, label) => {
    tasks[i].dataset.state = state;
    $("span", tasks[i]).textContent = label;
    $$(`[data-from="${i}"]`, lines).forEach((l) => l.classList.toggle("done", state === "ok"));
  };
  const MODES = ["healthy", "flaky", "broken"];
  let run = 0;
  tasks.forEach((t, i) => t.addEventListener("click", () => {
    run++;
    tasks.forEach((x, k) => set(k, "", x.dataset.mode));
    t.dataset.mode = MODES[(MODES.indexOf(t.dataset.mode) + 1) % 3];
    set(i, "", t.dataset.mode);
    const name = $("b", t).textContent;
    say.textContent = { healthy: `${name} is healthy again.`, flaky: `${name} is flaky. It will fail once, then work.`, broken: `${name} is broken. It will fail every time.` }[t.dataset.mode];
  }));
  go.addEventListener("click", async () => {
    const me = ++run;
    const name = (i) => $("b", tasks[i]).textContent;
    tasks.forEach((_, i) => set(i, "wait", "waiting"));
    say.textContent = "Running…";
    const result = [];
    const work = async (i) => {
      const before = await Promise.all(deps[i].map((d) => result[d]));
      if (me !== run) return "stopped";
      if (before.some((r) => r !== "ok")) { set(i, "skip", "skipped"); return "skip"; }
      const mode = tasks[i].dataset.mode;
      for (let attempt = 1; attempt <= 3; attempt++) {
        set(i, "run", attempt === 1 ? "running" : `retry ${attempt - 1} of 2`);
        await wait(650 + (i % 3) * 120);
        if (me !== run) return "stopped";
        if (mode === "healthy" || (mode === "flaky" && attempt === 2)) { set(i, "ok", attempt === 1 ? "done" : "done on retry"); return "ok"; }
        set(i, "bad", "failed");
        await wait(350);
        if (me !== run) return "stopped";
      }
      return "bad";
    };
    tasks.forEach((_, i) => { result[i] = work(i); });
    const all = await Promise.all(result);
    if (me !== run) return;
    const bad = all.flatMap((r, i) => (r === "bad" ? [name(i)] : [])), skipped = all.filter((r) => r === "skip").length;
    const retried = tasks.some((t) => t.dataset.mode === "flaky");
    say.textContent = bad.length
      ? `${bad.join(" and ")} failed after 2 retries. ${skipped ? `${skipped} later task${skipped > 1 ? "s were" : " was"} skipped, so no bad data got through. ` : ""}On-call has been alerted.`
      : retried ? "It failed, retried and finished. Nobody had to wake up." : "All 7 tasks finished. The reports are fresh.";
  });
}

// ---------- lab: join ----------
{
  const homes = $$(".rows"), say = $("#join-say"), cost = $(".cost"), go = $("#join-run");
  const home = (k) => "ABC".includes(k) ? "ABC".indexOf(k) : "DEF".indexOf(k);
  const keys = [..."ABCDEFBCAFDEBFDCAE"];
  // Evenly: one after the other. By status: 12 orders are "shipped", 4 "open", 2 "returned".
  const place = { even: (i) => i % 3, key: (i) => home(keys[i]), skew: (i) => (i < 12 ? 0 : i < 16 ? 1 : 2) };
  const rows = keys.map((k) => {
    const el = document.createElement("i");
    el.textContent = k;
    return el;
  });
  let mode = "even", run = 0;
  const move = (list) => {
    const before = list.map(([el]) => el.getBoundingClientRect());
    list.forEach(([el, to]) => homes[to].append(el));
    if (!moving()) return;
    list.forEach(([el], i) => {
      const b = before[i], a = el.getBoundingClientRect();
      if (b.width) el.animate([{ transform: `translate(${b.left - a.left}px, ${b.top - a.top}px)` }, { transform: "none" }], { duration: 700, delay: i * 45, easing: "cubic-bezier(.4,0,.2,1)", fill: "backwards" });
    });
  };
  const lay = () => {
    run++;
    rows.forEach((el) => { el.className = ""; });
    move(rows.map((el, i) => [el, place[mode](i)]));
    cost.className = "cost";
  };
  lay();
  const intro = {
    even: "18 orders, spread evenly. Looks fair, but is it fast?",
    key: "Each order now sits next to its customer.",
    skew: "Most orders are “shipped”, so most land on one machine.",
  };
  $$('[name="dist"]').forEach((r) => r.addEventListener("change", () => { mode = r.value; lay(); say.textContent = intro[mode]; }));
  go.addEventListener("click", async () => {
    lay();
    const me = run;
    const far = rows.flatMap((el, i) => (place[mode](i) === home(keys[i]) ? [] : [[el, home(keys[i])]]));
    const busiest = Math.max(...homes.map((h) => h.children.length));
    const work = busiest + far.length;
    far.forEach(([el]) => el.classList.add("far"));
    say.textContent = "Joining…";
    await wait(700);
    if (me !== run) return;
    move(far);
    await wait(far.length ? 1400 : 300);
    if (me !== run) return;
    cost.className = "cost on";
    $("i", cost).style.width = `${(work / 25) * 100}%`;
    $("span", cost).textContent = `${work} units of work`;
    say.textContent = {
      even: `${far.length} of 18 orders had to travel (orange). ${work} units of work in this toy model.`,
      key: `Nothing had to travel. ${work} units of work: 3× less than splitting evenly.`,
      skew: `One machine held ${busiest} orders while the others waited, and ${far.length} still had to travel. ${work} units of work, the worst of the three.`,
    }[mode];
  });
}

// ---------- lab: ask my CV (word vectors with tf-idf weights and cosine similarity) ----------
{
  const STOP = new Set("a an and are at be by can did do does for from had has have he her his how i in is it its me my of on or she that the their they this to used was were what when where which who will with work worked working know you your any much many tell about ever use using experience experienced design build built good skills skill".split(" "));
  const stem = (w) => w.replace(/(ations?|ings?|ed|es|s)$/, (m, _, at) => (at > 2 ? "" : m));
  const words = (t) => (t.toLowerCase().match(/[a-z0-9+#./]+/g) || []).map((w) => w.replace(/[./]/g, "")).filter((w) => w && !STOP.has(w)).map(stem);
  const docs = data.notes.map((n) => words(`${n.text} ${n.words}`));
  const seen = {};
  docs.forEach((d) => new Set(d).forEach((w) => { seen[w] = (seen[w] || 0) + 1; }));
  const weigh = (list) => {
    const v = {};
    list.forEach((w) => { if (seen[w]) v[w] = (v[w] || 0) + Math.log(1 + docs.length / seen[w]); });
    return v;
  };
  const size = (v) => Math.hypot(...Object.values(v)) || 1;
  const vectors = docs.map((d) => weigh([...new Set(d)]));
  const sizes = vectors.map(size);

  const space = $(".space"), rays = $(".rays"), query = $(".query"), dots = $$(".dot"), reply = $("#reply"), input = $("#ask");
  const ask = (q) => {
    const list = words(q);
    const v = weigh(list), len = size(v);
    const best = vectors
      .map((d, i) => ({ i, score: Object.keys(v).reduce((s, w) => s + v[w] * (d[w] || 0), 0) / (len * sizes[i]) }))
      .sort((a, b) => b.score - a.score).slice(0, 3).filter((r) => r.score > 0.08);
    const unknown = list.filter((w) => !seen[w]).length;
    dots.forEach((d) => d.classList.remove("near"));
    rays.replaceChildren();
    space.classList.toggle("lost", !best.length);
    if (!best.length || unknown >= list.length / 2) {
      space.classList.add("lost");
      query.style.cssText = "left:50%;top:12%;opacity:1";
      reply.innerHTML = `<p class="say">That isn't in my notes, so I won't guess. <a href="${data.wa}">Ask me on WhatsApp</a>.</p>`;
      return;
    }
    const sum = best.reduce((s, r) => s + r.score, 0);
    const at = ["x", "y"].map((k) => best.reduce((s, r) => s + data.notes[r.i][k] * r.score, 0) / sum);
    at[1] -= 4;
    query.style.cssText = `left:${at[0]}%;top:${at[1]}%;opacity:1`;
    best.forEach((r) => {
      const n = data.notes[r.i];
      dots[r.i].classList.add("near");
      rays.append(svg("line", { x1: at[0], y1: at[1], x2: n.x, y2: n.y }));
    });
    reply.innerHTML = `<p class="say">${data.notes[best[0].i].html}</p><p>Closest notes out of ${docs.length}:</p><ol>${best.map((r) => `<li><i style="width:${Math.round(r.score * 100)}%"></i><b>${r.score.toFixed(2)}</b> ${data.notes[r.i].html}</li>`).join("")}</ol>`;
  };
  $("#ask-form").addEventListener("submit", (e) => { e.preventDefault(); if (input.value.trim()) ask(input.value); });
  $$("[data-q]").forEach((b) => b.addEventListener("click", () => { input.value = b.dataset.q; ask(b.dataset.q); }));
}

// ---------- lab: ask a database. Questions are tabs, answers are tab panels ----------
{
  const tabs = $$('[role="tab"]');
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
}

// ---------- lab: API ----------
{
  const tokens = $$(".bucket i"), codes = $(".codes"), say = $("#api-say");
  let left = 20;
  const show = () => tokens.forEach((t, i) => t.classList.toggle("gone", i >= left));
  $$("[data-send]").forEach((b) => b.addEventListener("click", () => {
    let ok = 0, no = 0;
    for (let i = 0; i < +b.dataset.send; i++) {
      const good = left > 0;
      if (good) { left--; ok++; } else no++;
      const code = document.createElement("span");
      code.className = good ? "ok" : "no";
      code.textContent = good ? 200 : 429;
      codes.prepend(code);
    }
    while (codes.children.length > 45) codes.lastChild.remove();
    show();
    say.textContent = no ? `${ok} got through, ${no} got a 429: too many requests. ${left} of 20 left.` : `${ok} got through. ${left} of 20 requests left.`;
  }));
  setInterval(() => { if (left < 20) { left++; show(); } }, 1200);

  const answer = "Station sold the most cups this week: 197. Harbour came second with 105, and Museum sold 71.".split(" ");
  const slow = $('[data-out="wait"]'), fast = $('[data-out="stream"]'), go = $("#race");
  let run = 0;
  go.addEventListener("click", async () => {
    const me = ++run;
    slow.textContent = "…";
    fast.textContent = "…";
    const step = 170;
    await wait(300);
    for (let i = 0; i < answer.length; i++) {
      if (me !== run) return;
      fast.textContent = answer.slice(0, i + 1).join(" ");
      await wait(step);
    }
    if (me !== run) return;
    slow.textContent = answer.join(" ");
  });
}
