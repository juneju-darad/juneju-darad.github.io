// ---------- the platform in the hero ----------
{
  const scene = $(".scene"), art = $(".sys"), layer = $(".packets", art), status = $(".drive .status");
  const route = art.dataset.route.split(" ").map((p) => p.split(",").map(Number));
  const nodes = $$(".node", art).sort((a, b) => a.dataset.node - b.dataset.node), picks = $$("[data-pick]"), about = $("#about");
  const SPEED = 0.21; // units per ms
  watcher.observe(scene);

  const pick = (i, move) => {
    nodes.forEach((n, k) => n.classList.toggle("on", k === i));
    picks.forEach((b, k) => b.setAttribute("aria-pressed", k === i));
    const n = data.nodes[i];
    $("h2", about).textContent = n.name;
    $("p", about).textContent = n.text;
    $(".fact", about).innerHTML = n.fact;
    about.className = `about d-${n.domain}`;
    if (move && scene.scrollWidth > scene.clientWidth) {
      const box = nodes[i].getBoundingClientRect(), view = scene.getBoundingClientRect();
      scene.scrollBy({ left: box.left + box.width / 2 - view.left - view.width / 2, behavior: moving() ? "smooth" : "instant" });
    }
  };
  picks.forEach((b, i) => b.addEventListener("click", () => pick(i, true)));
  nodes.forEach((n, i) => n.addEventListener("click", () => pick(i)));
  pick(4);

  const packets = new Set();
  let last = 0, looping = false;
  function loop(now) {
    const dt = Math.min(now - last, 50);
    last = now;
    for (const p of packets) {
      if ((p.delay -= dt) > 0) continue;
      const [ax, ay] = route[p.path[p.leg]], [bx, by] = route[p.path[p.leg + 1]];
      p.t += (dt * SPEED) / Math.hypot(bx - ax, by - ay);
      if (p.t >= 1) {
        p.t = 0;
        p.leg++;
        hit(p.path[p.leg]);
        p.reach?.(p.leg);
        if (p.leg >= p.path.length - 1) { p.el.remove(); packets.delete(p); p.done?.(); continue; }
      }
      const [cx, cy] = route[p.path[p.leg]], [dx, dy] = route[p.path[p.leg + 1]];
      p.el.setAttribute("transform", `translate(${cx + (dx - cx) * p.t} ${cy + (dy - cy) * p.t})`);
      if (!p.el.parentNode) layer.append(p.el);
    }
    looping = packets.size > 0 && moving() && visible(scene);
    if (looping) requestAnimationFrame(loop);
  }
  const wake = () => { if (!looping && packets.size) { looping = true; last = performance.now(); requestAnimationFrame(loop); } };
  const hit = (i) => {
    const n = nodes[i];
    n.classList.add("hit");
    setTimeout(() => n.classList.remove("hit"), 220);
  };
  const send = (path, kind, more = {}) => {
    const el = svg("g", { class: `pk ${kind}` });
    el.innerHTML = '<polygon class="l" points="-11,-6 0,0 0,12 -11,6"/><polygon class="r" points="11,-6 0,0 0,12 11,6"/><polygon class="t" points="0,-12 11,-6 0,0 -11,-6"/>';
    packets.add({ el, path, leg: 0, t: 0, delay: 0, ...more });
    wake();
  };
  const say = (t) => { status.textContent = t; };

  setInterval(() => {
    if (!moving() || !visible(scene)) return;
    wake();
    if (packets.size < 5) send([0, 1, 2, 3, 4], "d-data");
  }, 1500);

  const TO_DATA = [8, 7, 6, 5, 4, 5, 6, 7, 8];
  const story = [
    "Someone asks: which store sold the most cups?",
    "The API checks who is asking and lets the question in.",
    "The agents work out what is really being asked.",
    "The vector index finds the two tables that matter.",
    "The SQL is checked as read-only, then runs on the warehouse.",
    "Rows come back. The agents turn them into a sentence.",
  ];
  let asking = false;
  const runs = {
    events() {
      if (!moving()) return say("12 batches went from the sources to the warehouse.");
      let left = 12;
      say("12 batches leave the sources. Kafka takes them in, so nothing downstream panics.");
      for (let i = 0; i < 12; i++) send([0, 1, 2, 3, 4], "d-data", { delay: i * 130, done: () => { if (!--left) say("All 12 batches are in the warehouse. Analysts see them in seconds."); } });
    },
    ask() {
      if (!moving()) return say("The question went through the API, the agents, the vector index and a read-only check. Answer: Station, 197 cups.");
      if (asking) return;
      asking = true;
      say(story[0]);
      send(TO_DATA, "d-ai big", {
        delay: 900,
        reach: (leg) => {
          const line = { 1: 1, 2: 2, 3: 3, 4: 4, 6: 5 }[leg];
          if (line) say(story[line]);
          if (scene.scrollWidth > scene.clientWidth) pick(TO_DATA[leg], true);
        },
        done: () => { asking = false; say("Answer: Station, with 197 cups. No one had to write SQL."); },
      });
    },
    spike() {
      const result = "30 requests at once. 20 got in. 10 were told to slow down (HTTP 429), and the service stayed up.";
      if (!moving()) return say(result);
      say("30 requests hit the API at the same moment.");
      let left = 30;
      for (let i = 0; i < 30; i++) {
        const blocked = i >= 20;
        send(blocked ? [8, 7, 8] : [8, 7, 6], blocked ? "d-backend no" : "d-backend", {
          delay: i * 55,
          done: () => { if (!--left) say(result); },
        });
      }
    },
  };
  $$("[data-run]").forEach((b) => b.addEventListener("click", () => {
    const at = { events: 0, ask: 8, spike: 7 }[b.dataset.run];
    if (scene.scrollWidth > scene.clientWidth) pick(at, true);
    runs[b.dataset.run]();
  }));
}
