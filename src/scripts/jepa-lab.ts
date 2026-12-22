const GRID = 12;
const TOTAL = GRID * GRID;
const gridEl = document.getElementById("jepa-grid");
if (gridEl) initJepa(gridEl);

function initJepa(grid: HTMLElement) {
  const embedEl = document.getElementById("jepa-embed");
  const predEl = document.getElementById("jepa-pred-grid");
  const noteEl = document.getElementById("jepa-note");
  const metaEl = document.getElementById("jepa-meta");
  const ratioInput = document.getElementById("jepa-ratio") as HTMLInputElement | null;
  const blocksInput = document.getElementById("jepa-blocks") as HTMLInputElement | null;
  const ratioVal = document.getElementById("jepa-ratio-val");
  const blocksVal = document.getElementById("jepa-blocks-val");
  const contextRatioEl = document.getElementById("jepa-context-ratio");
  const targetCountEl = document.getElementById("jepa-target-count");
  const lossEl = document.getElementById("jepa-loss");
  const focusLabel = document.getElementById("jepa-focus-label");
  const logEl = document.getElementById("jepa-log");
  const chart = document.getElementById("jepa-chart") as HTMLCanvasElement | null;

  let mode: "block" | "random" = "block";
  let ratio = Number(ratioInput?.value ?? 50);
  let blocks = Number(blocksInput?.value ?? 4);
  let targets = new Set<number>();
  let predicted = new Set<number>();
  let context = new Set<number>();
  let focusIndex = -1;
  let dragging = false;
  let lastLoss = 0;
  let seed = 20260609;
  const tokenButtons: HTMLButtonElement[] = [];
  const logs: string[] = [];

  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const pixel = (i: number) => {
    const x = i % GRID;
    const y = Math.floor(i / GRID);
    const r = Math.sin(x * 0.62 + 1.3) * Math.cos(y * 0.51 + 0.7);
    const g = Math.sin((x + y) * 0.41) * 0.5 + 0.5;
    const b = Math.cos(x * 0.28 - y * 0.36) * 0.5 + 0.5;
    return `hsl(${Math.round((r * 0.5 + 0.5) * 70 + 70)}, ${Math.round(38 + g * 26)}%, ${Math.round(28 + b * 26)}%)`;
  };

  /* Build 12x12 token buttons */
  for (let i = 0; i < TOTAL; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "jepa-token";
    b.dataset.index = String(i);
    b.style.background = pixel(i);
    b.setAttribute("aria-label", `token ${Math.floor(i / GRID) + 1}-${(i % GRID) + 1}`);
    b.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      dragging = true;
      paintTarget(i);
    });
    b.addEventListener("pointerenter", () => {
      if (dragging) paintTarget(i);
    });
    b.addEventListener("click", () => {
      if (targets.has(i)) focusIndex = i;
      updateViews();
    });
    grid.appendChild(b);
    tokenButtons.push(b);
  }
  window.addEventListener("pointerup", () => (dragging = false));

  function paintTarget(i: number) {
    if (targets.has(i)) {
      if (!dragging) targets.delete(i);
    } else {
      targets.add(i);
    }
    predicted.clear();
    recomputeContext();
    updateViews();
  }

  function recomputeContext() {
    context = new Set<number>();
    for (let i = 0; i < TOTAL; i++) if (!targets.has(i)) context.add(i);
  }

  function makeBlockMask() {
    targets = new Set<number>();
    const targetCount = Math.round((TOTAL * ratio) / 100);
    const size = Math.max(2, Math.round(Math.sqrt(targetCount / blocks)));
    let guard = 0;
    while (targets.size < targetCount && guard < 80) {
      guard += 1;
      const x0 = Math.floor(rand() * (GRID - size + 1));
      const y0 = Math.floor(rand() * (GRID - size + 1));
      for (let y = y0; y < y0 + size && targets.size < targetCount; y++) {
        for (let x = x0; x < x0 + size && targets.size < targetCount; x++) targets.add(y * GRID + x);
      }
    }
    predicted.clear();
    recomputeContext();
    updateViews();
  }

  function makeRandomMask() {
    targets = new Set<number>();
    const targetCount = Math.round((TOTAL * ratio) / 100);
    const pool = Array.from({ length: TOTAL }, (_, i) => i);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    pool.slice(0, targetCount).forEach((i) => targets.add(i));
    predicted.clear();
    recomputeContext();
    updateViews();
  }

  function sampleLoss(r: number, randomMode: boolean) {
    const base = 0.18 + 1.35 * Math.pow(r, 1.55);
    const jitter = randomMode ? 0.07 : 0.13;
    return base + Math.sin(r * 17 + blocks) * 0.035 + jitter * (0.35 - r * 0.2);
  }

  function currentLoss() {
    const actualRatio = targets.size / TOTAL;
    const blockPenalty = mode === "block" ? 1.08 : 0.94;
    const fragmentation = predicted.size ? Math.max(0, predicted.size - targets.size) / TOTAL : 0;
    return Math.max(0.05, sampleLoss(actualRatio, mode === "random") * blockPenalty - fragmentation * 0.3);
  }

  function addLog(text: string) {
    const stamp = new Date().toLocaleTimeString("zh-CN", { hour12: false });
    logs.unshift(`${stamp}  ${text}`);
    if (logs.length > 6) logs.pop();
    if (logEl) logEl.innerHTML = logs.map((l) => `<li><b>›</b><span>${l}</span></li>`).join("");
  }

  function runPrediction() {
    if (!targets.size) makeBlockMask();
    predicted = new Set<number>();
    let hit = 0;
    targets.forEach((i) => {
      const confidence = Math.max(0.18, 1 - currentLoss() * 0.42 + (rand() - 0.5) * 0.3);
      if (rand() < confidence) {
        predicted.add(i);
        if (rand() > 0.24) hit += 1;
      }
    });
    if (!predicted.size) {
      const first = Array.from(targets)[0];
      predicted.add(first);
    }
    lastLoss = currentLoss();
    focusIndex = Array.from(targets)[0] ?? -1;
    addLog(`predict · ${targets.size} targets · loss ${lastLoss.toFixed(3)} · hit ${hit}/${targets.size}`);
    updateViews();
    if (noteEl) {
      noteEl.innerHTML = `<strong>预测完成：</strong>模型只看到 ${context.size} 个上下文 token，尝试预测 ${targets.size} 个目标表征。示意损失 <strong>${lastLoss.toFixed(3)}</strong>，高置信预测 ${predicted.size} 个。遮挡越多、块越大，目标越难猜。`;
    }
  }

  function updateViews() {
    recomputeContext();
    if (!targets.size) {
      tokenButtons.forEach((b, i) => {
        b.className = "jepa-token";
        b.style.background = pixel(i);
      });
    } else {
      tokenButtons.forEach((b, i) => {
        let cls = "jepa-token";
        if (targets.has(i)) cls += predicted.size ? " is-predicted" : " is-target";
        else cls += " is-context";
        if (i === focusIndex) cls += " is-focus";
        b.className = cls;
        b.style.background = targets.has(i) ? "" : pixel(i);
      });
    }

    /* Embedding bars: deterministic pattern from context state */
    if (embedEl) {
      const bars: string[] = [];
      for (let k = 0; k < 48; k++) {
        const active = Math.sin(k * 1.37 + context.size * 0.21) > (targets.size / TOTAL) * 0.9 - 0.45;
        const isPred = predicted.size > 0 && k > 34 && Math.cos(k * 0.73) > 0.25;
        bars.push(`<i class="${isPred ? "pred" : active ? "" : "dim"}" style="opacity:${(0.35 + ((k * 17) % 10) / 14).toFixed(2)}"></i>`);
      }
      embedEl.innerHTML = bars.join("");
    }

    /* Prediction grid mirror */
    if (predEl) {
      const cells: string[] = [];
      for (let i = 0; i < TOTAL; i++) {
        let cls = "";
        if (context.has(i)) cls = "is-context";
        if (targets.has(i)) cls = predicted.size ? (predicted.has(i) ? "is-predicted" : "is-target") : "is-target";
        if (i === focusIndex) cls += " is-active";
        cells.push(`<i class="${cls}"></i>`);
      }
      predEl.innerHTML = cells.join("");
    }

    const ctxRatio = Math.round((context.size / TOTAL) * 100);
    if (contextRatioEl) contextRatioEl.textContent = `${ctxRatio}%`;
    if (targetCountEl) targetCountEl.textContent = String(targets.size);
    const loss = predicted.size ? currentLoss() : 0;
    if (lossEl) lossEl.textContent = predicted.size ? loss.toFixed(3) : "—";
    if (metaEl) metaEl.textContent = `12×12 tokens · ${mode === "block" ? "块状" : "随机"}遮挡 · ${targets.size} targets`;
    if (focusLabel) {
      if (focusIndex >= 0) {
        const x = (focusIndex % GRID) + 1;
        const y = Math.floor(focusIndex / GRID) + 1;
        focusLabel.textContent = `token (${y}, ${x}) · ${targets.has(focusIndex) ? (predicted.has(focusIndex) ? "预测" : "目标") : "上下文"}`;
      } else {
        focusLabel.textContent = "点击任意 token 查看";
      }
    }
    drawChart();
  }

  function drawChart() {
    if (!chart) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = chart.getBoundingClientRect();
    const w = Math.max(280, rect.width || 620);
    const h = 140;
    if (chart.width !== Math.round(w * dpr) || chart.height !== Math.round(h * dpr)) {
      chart.width = Math.round(w * dpr);
      chart.height = Math.round(h * dpr);
    }
    const ctx = chart.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const padL = 34;
    const padR = 14;
    const padT = 16;
    const padB = 24;
    const cw = w - padL - padR;
    const ch = h - padT - padB;

    ctx.strokeStyle = "rgba(243,239,227,0.12)";
    ctx.lineWidth = 1;
    ctx.font = "9px ui-monospace, monospace";
    ctx.fillStyle = "rgba(243,239,227,0.45)";
    for (let g = 0; g <= 3; g++) {
      const y = padT + (ch / 3) * g;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.fillText(String(1.6 - (1.6 / 3) * g), 4, y + 3);
    }
    for (let r = 20; r <= 85; r += 10) {
      const x = padL + ((r - 20) / 65) * cw;
      ctx.fillText(`${r}%`, x - 8, h - 6);
    }
    const yFor = (v: number) => padT + ch - (Math.min(1.6, v) / 1.6) * ch;
    const xFor = (r: number) => padL + ((r - 20) / 65) * cw;

    const drawCurve = (randomMode: boolean, color: string, width: number, dash: number[]) => {
      ctx.beginPath();
      ctx.setLineDash(dash);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      for (let r = 20; r <= 85; r += 1) {
        const v = sampleLoss(r / 100, randomMode);
        const x = xFor(r);
        const y = yFor(v);
        if (r === 20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    };
    drawCurve(true, "rgba(106,157,255,0.55)", 1.5, [4, 4]);
    drawCurve(false, "#d6ff63", 2.2, []);

    const activeRatio = Math.max(20, Math.min(85, targets.size ? (targets.size / TOTAL) * 100 : ratio));
    const activeLoss = targets.size && predicted.size ? lastLoss : sampleLoss(activeRatio / 100, mode === "random") * (mode === "block" ? 1.08 : 0.94);
    const px = xFor(activeRatio);
    const py = yFor(activeLoss);
    ctx.strokeStyle = "rgba(243,239,227,0.28)";
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, padT + ch);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#ff7a59";
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0d120d";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  /* Controls */
  document.querySelectorAll<HTMLButtonElement>("[data-jepa-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.jepaMode === "random" ? "random" : "block";
      document.querySelectorAll<HTMLButtonElement>("[data-jepa-mode]").forEach((b) => b.classList.toggle("is-active", b === btn));
      if (mode === "block") makeBlockMask();
      else makeRandomMask();
      addLog(`mask · mode=${mode} ratio=${ratio}% blocks=${blocks}`);
    });
  });

  ratioInput?.addEventListener("input", () => {
    ratio = Number(ratioInput.value);
    if (ratioVal) ratioVal.textContent = `${ratio}%`;
    if (mode === "block") makeBlockMask();
    else makeRandomMask();
  });
  blocksInput?.addEventListener("input", () => {
    blocks = Number(blocksInput.value);
    if (blocksVal) blocksVal.textContent = String(blocks);
    if (mode === "block") makeBlockMask();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-jepa-action]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.jepaAction;
      if (action === "run") {
        if (!targets.size) {
          if (mode === "block") makeBlockMask();
          else makeRandomMask();
        }
        runPrediction();
      } else if (action === "mask") {
        if (mode === "block") makeBlockMask();
        else makeRandomMask();
        addLog(`mask · ${targets.size} targets (${mode})`);
      } else {
        targets.clear();
        predicted.clear();
        focusIndex = -1;
        lastLoss = 0;
        recomputeContext();
        updateViews();
        addLog("clear · 已清空目标块，点击网格或重新遮挡");
      }
    });
  });
  window.addEventListener("resize", drawChart);

  makeBlockMask();
  addLog(`init · 12×12 grid · mode=${mode} · ratio=${ratio}%`);
  updateViews();
}

export {};
