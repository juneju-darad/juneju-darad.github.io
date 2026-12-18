// ---------- AI workflow command deck ----------
{
  const deck = $(".ai-deck");
  if (deck) {
    const stages = data.aiStages || [];
    const steps = $$("[data-ai-step]", deck);
    const tools = $$("[data-ai-tool]", deck);
    const playBtn = $("#ai-play", deck);
    const stageName = $("#ai-stage-name", deck);
    const stageText = $("#ai-stage-text", deck);
    const mePct = $("#ai-me", deck);
    const aiPct = $("#ai-ai", deck);
    const meRole = $("#ai-me-role", deck);
    const aiRole = $("#ai-ai-role", deck);
    const segs = $$("i", $("#ai-segs", deck));
    const traceLabel = $("#ai-trace-label", deck);
    const log = $("#ai-log", deck);
    const hint = $("#ai-tools-hint", deck);

    let current = 1, focusedTool = null, playing = false, timer = 0;

    const renderTrace = (stage, idx) => {
      traceLabel.textContent = `stage_0${idx + 1} · ${stage.name.toLowerCase()}.trace`;
      log.textContent = "";
      stage.trace.forEach(([tag, msg], i) => {
        const li = document.createElement("li");
        li.style.setProperty("--i", i);
        const b = document.createElement("b");
        b.className = `tag t-${tag.toLowerCase()}`;
        b.textContent = tag;
        const span = document.createElement("span");
        span.textContent = msg;
        li.append(b, span);
        log.append(li);
      });
    };

    const syncHighlight = () => {
      const stage = stages[current];
      steps.forEach((btn, i) => {
        btn.setAttribute("aria-pressed", i === current);
        btn.classList.toggle("past", i < current);
        btn.classList.toggle("match", Boolean(focusedTool && stages[i].tools.includes(focusedTool)));
      });
      tools.forEach((btn) => {
        const id = btn.dataset.aiTool;
        const active = stage.tools.includes(id);
        btn.classList.toggle("on", active);
        btn.classList.toggle("picked", focusedTool === id);
        btn.setAttribute("aria-pressed", focusedTool === id);
      });
      if (focusedTool) {
        const toolName = $("b", tools.find((b) => b.dataset.aiTool === focusedTool)).textContent;
        const usedIn = stages.filter((s) => s.tools.includes(focusedTool)).map((s) => s.name).join(" · ");
        hint.textContent = `${toolName} plugs into: ${usedIn}`;
      } else {
        hint.textContent = `Active in ${stage.name} · click a tool to inspect`;
      }
    };

    const select = (idx) => {
      current = (idx + stages.length) % stages.length;
      const stage = stages[current];
      const ai = 100 - stage.me;
      deck.dataset.stage = current;
      deck.style.setProperty("--p", `${(current / (stages.length - 1)) * 100}%`);
      deck.style.setProperty("--ai-share", `${ai}%`);
      stageName.textContent = stage.name;
      stageText.textContent = stage.text;
      mePct.textContent = `${stage.me}%`;
      aiPct.textContent = `${ai}%`;
      meRole.textContent = stage.meRole;
      aiRole.textContent = stage.aiRole;
      const meSegs = Math.round((stage.me / 100) * segs.length);
      segs.forEach((s, k) => { s.className = k < meSegs ? "m" : "a"; });
      renderTrace(stage, current);
      syncHighlight();
    };

    const stopPlay = () => {
      if (!playing) return;
      playing = false;
      clearInterval(timer);
      timer = 0;
      playBtn.setAttribute("aria-pressed", "false");
      $("span", playBtn).textContent = "Run a cycle";
    };

    const startPlay = () => {
      if (playing) return stopPlay();
      focusedTool = null;
      playing = true;
      playBtn.setAttribute("aria-pressed", "true");
      $("span", playBtn).textContent = "Running…";
      select(0);
      const stepMs = moving() ? 1650 : 900;
      timer = setInterval(() => {
        if (!visible(deck)) return;
        if (current >= stages.length - 1) { stopPlay(); return; }
        select(current + 1);
      }, stepMs);
    };

    steps.forEach((btn, i) => {
      btn.addEventListener("click", () => { stopPlay(); select(i); });
      btn.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        stopPlay();
        const next = (i + (e.key === "ArrowRight" ? 1 : -1) + steps.length) % steps.length;
        select(next);
        steps[next].focus();
      });
    });

    tools.forEach((btn) => {
      btn.addEventListener("click", () => {
        stopPlay();
        const id = btn.dataset.aiTool;
        focusedTool = focusedTool === id ? null : id;
        if (focusedTool && !stages[current].tools.includes(focusedTool)) {
          const first = stages.findIndex((s) => s.tools.includes(focusedTool));
          if (first >= 0) select(first);
        } else {
          syncHighlight();
        }
      });
    });

    playBtn.addEventListener("click", startPlay);
    watcher.observe(deck);
    select(1);
  }
}
