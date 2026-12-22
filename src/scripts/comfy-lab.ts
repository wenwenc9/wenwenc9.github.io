type NodeKind = "input" | "process" | "output";
type ComfyType = "checkpoint" | "prompt" | "latent" | "sampler" | "decode" | "save";

interface Port {
  name: string;
}

interface ComfyNode {
  id: number;
  type: ComfyType;
  title: string;
  kind: NodeKind;
  x: number;
  y: number;
  inputs: Port[];
  outputs: Port[];
  params: Record<string, string | number>;
}

interface ComfyEdge {
  fromNode: number;
  fromPort: string;
  toNode: number;
  toPort: string;
}

const root = document.getElementById("comfy-canvas");
if (root) initComfy(root);

function initComfy(canvas: HTMLElement) {
  const edgesSvg = document.getElementById("comfy-edges");
  const fieldsEl = document.getElementById("comfy-fields");
  const selectedLabel = document.getElementById("comfy-selected-label");
  const statusEl = document.getElementById("comfy-status");
  const previewEl = document.getElementById("comfy-preview");
  const previewEmpty = document.getElementById("comfy-preview-empty");
  const previewBadge = document.getElementById("comfy-preview-badge");
  const outCanvas = document.getElementById("comfy-canvas-out") as HTMLCanvasElement | null;
  const runBtn = document.getElementById("comfy-run") as HTMLButtonElement | null;
  const resetBtn = document.getElementById("comfy-reset");
  const downloadBtn = document.getElementById("comfy-download") as HTMLButtonElement | null;
  const nodeCountEl = document.getElementById("comfy-node-count");
  const edgeCountEl = document.getElementById("comfy-edge-count");
  const workflowLabel = document.getElementById("comfy-workflow-label");

  const promptChips = [
    "a misty lake at dawn, cypress trees, cinematic light",
    "a red ribbon bridge winding through green hills",
    "a futuristic city skyline reflected in the sea at sunset",
    "an isometric neural network made of glowing glass nodes",
  ];
  const promptPresets: Record<string, { label: string; text: string }> = {
    txt2img: { label: "文生图 · txt2img", text: promptChips[0] },
    img2img: { label: "图生图 · img2img", text: "reimagine a coastal bicycle lane, warm film grain, soft morning light" },
    inpaint: { label: "局部重绘 · inpaint", text: "replace the background with misty mountains, keep the red bridge" },
    upscale: { label: "放大修复 · upscale", text: "ultra detailed lake landscape, crisp foliage, high dynamic range" },
  };

  let nodes: ComfyNode[] = [];
  let edges: ComfyEdge[] = [];
  let selectedId: number | null = null;
  let activeOut: { nodeId: number; port: string } | null = null;
  let nextId = 1;
  let workflow = "txt2img";
  let drag: { nodeId: number; offsetX: number; offsetY: number } | null = null;
  let running = false;

  const makeNode = (type: ComfyType, id: number, x: number, y: number): ComfyNode => {
    const base = { id, type, x, y, params: {} as Record<string, string | number> };
    switch (type) {
      case "checkpoint":
        return { ...base, title: "Checkpoint 加载器", kind: "input", inputs: [], outputs: [{ name: "MODEL" }, { name: "CLIP" }, { name: "VAE" }], params: { model: "dreamshaperXL_v2", precision: "fp16" } };
      case "prompt":
        return { ...base, title: "CLIP 文本编码", kind: "input", inputs: [{ name: "CLIP" }], outputs: [{ name: "COND" }], params: { text: promptChips[0], negative: "blurry, low quality, watermark, deformed", strength: 1 } };
      case "latent":
        return { ...base, title: "Empty Latent", kind: "input", inputs: [], outputs: [{ name: "LATENT" }], params: { width: 512, height: 512, batch: 1 } };
      case "sampler":
        return { ...base, title: "KSampler 采样器", kind: "process", inputs: [{ name: "MODEL" }, { name: "COND" }, { name: "LATENT" }], outputs: [{ name: "LATENT" }], params: { steps: 24, cfg: 6.5, denoise: 1, seed: 20260609, sampler: "euler" } };
      case "decode":
        return { ...base, title: "VAE Decode 解码", kind: "process", inputs: [{ name: "LATENT" }, { name: "VAE" }], outputs: [{ name: "IMAGE" }], params: { note: "latent → pixel space" } };
      default:
        return { ...base, title: "Save Image 输出", kind: "output", inputs: [{ name: "IMAGE" }], outputs: [], params: { prefix: "wenwenc9_lab", format: "PNG" } };
    }
  };

  const defaultGraph = () => {
    nextId = 1;
    const ck = makeNode("checkpoint", nextId++, 18, 26);
    const pr = makeNode("prompt", nextId++, 18, 200);
    const la = makeNode("latent", nextId++, 18, 384);
    const sa = makeNode("sampler", nextId++, 246, 178);
    const de = makeNode("decode", nextId++, 474, 84);
    const sv = makeNode("save", nextId++, 474, 322);
    nodes = [ck, pr, la, sa, de, sv];
    edges = [
      { fromNode: ck.id, fromPort: "MODEL", toNode: sa.id, toPort: "MODEL" },
      { fromNode: ck.id, fromPort: "CLIP", toNode: pr.id, toPort: "CLIP" },
      { fromNode: pr.id, fromPort: "COND", toNode: sa.id, toPort: "COND" },
      { fromNode: la.id, fromPort: "LATENT", toNode: sa.id, toPort: "LATENT" },
      { fromNode: sa.id, fromPort: "LATENT", toNode: de.id, toPort: "LATENT" },
      { fromNode: ck.id, fromPort: "VAE", toNode: de.id, toPort: "VAE" },
      { fromNode: de.id, fromPort: "IMAGE", toNode: sv.id, toPort: "IMAGE" },
    ];
    selectedId = sa.id;
  };

  const setStatus = (text: string, cls = "") => {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = `comfy-status${cls ? " " + cls : ""}`;
  };

  const nodeById = (id: number) => nodes.find((n) => n.id === id);

  function summaryLine(n: ComfyNode): string {
    switch (n.type) {
      case "checkpoint":
        return `模型: ${n.params.model}`;
      case "prompt":
        return String(n.params.text);
      case "latent":
        return `${n.params.width} × ${n.params.height} · batch ${n.params.batch}`;
      case "sampler":
        return `steps ${n.params.steps} · cfg ${n.params.cfg} · denoise ${n.params.denoise}`;
      case "decode":
        return "latent → image";
      default:
        return `${n.params.prefix}.${String(n.params.format).toLowerCase()}`;
    }
  }

  function renderNodes() {
    canvas.querySelectorAll(".comfy-node").forEach((el) => el.remove());
    nodes.forEach((n) => {
      const el = document.createElement("div");
      el.className = `comfy-node comfy-node--${n.kind}${selectedId === n.id ? " is-selected" : ""}`;
      el.dataset.nodeId = String(n.id);
      el.style.left = `${n.x}px`;
      el.style.top = `${n.y}px`;
      const head = document.createElement("div");
      head.className = "comfy-node__head";
      head.innerHTML = `<span>${n.title}</span><b>#${n.id}</b>`;
      head.addEventListener("pointerdown", (event) => startDrag(event, n.id));
      const body = document.createElement("div");
      body.className = "comfy-node__body";
      body.innerHTML = `<span><strong>${summaryLine(n)}</strong></span>` + (n.type === "sampler" ? `<span>seed ${n.params.seed}</span>` : "");
      el.appendChild(head);
      el.appendChild(body);
      n.inputs.forEach((port, index) => {
        const p = document.createElement("button");
        p.type = "button";
        p.className = "comfy-port comfy-port--in";
        p.dataset.port = "in";
        p.dataset.nodeId = String(n.id);
        p.dataset.portName = port.name;
        p.dataset.portLabel = port.name;
        p.setAttribute("aria-label", `${n.title} 输入 ${port.name}`);
        p.style.top = `${((index + 1) / (n.inputs.length + 1)) * 100}%`;
        p.addEventListener("pointerdown", (event) => event.stopPropagation());
        p.addEventListener("click", (event) => {
          event.stopPropagation();
          clickPort(n.id, port.name, "in");
        });
        el.appendChild(p);
      });
      n.outputs.forEach((port, index) => {
        const p = document.createElement("button");
        p.type = "button";
        p.className = `comfy-port comfy-port--out${activeOut?.nodeId === n.id && activeOut.port === port.name ? " is-active" : ""}`;
        p.dataset.port = "out";
        p.dataset.nodeId = String(n.id);
        p.dataset.portName = port.name;
        p.dataset.portLabel = port.name;
        p.setAttribute("aria-label", `${n.title} 输出 ${port.name}`);
        p.style.top = `${((index + 1) / (n.outputs.length + 1)) * 100}%`;
        p.addEventListener("pointerdown", (event) => event.stopPropagation());
        p.addEventListener("click", (event) => {
          event.stopPropagation();
          clickPort(n.id, port.name, "out");
        });
        el.appendChild(p);
      });
      el.addEventListener("pointerdown", (event) => {
        if ((event.target as HTMLElement).closest(".comfy-port, .comfy-node__head")) return;
        selectNode(n.id);
      });
      canvas.appendChild(el);
    });
    if (nodeCountEl) nodeCountEl.textContent = `${nodes.length} nodes`;
    if (edgeCountEl) edgeCountEl.textContent = `${edges.length} edges`;
    updateEdges();
  }

  function updateEdges() {
    if (!edgesSvg) return;
    const ns = "http://www.w3.org/2000/svg";
    edgesSvg.innerHTML = "";
    const defs = document.createElementNS(ns, "defs");
    const marker = document.createElementNS(ns, "marker");
    marker.setAttribute("id", "comfy-arrow");
    marker.setAttribute("viewBox", "0 0 10 10");
    marker.setAttribute("refX", "8");
    marker.setAttribute("refY", "5");
    marker.setAttribute("markerWidth", "6");
    marker.setAttribute("markerHeight", "6");
    marker.setAttribute("orient", "auto-start-reverse");
    const arrow = document.createElementNS(ns, "path");
    arrow.setAttribute("d", "M 0 0 L 10 5 L 0 10 z");
    arrow.setAttribute("fill", "rgba(214,255,99,0.75)");
    marker.appendChild(arrow);
    defs.appendChild(marker);
    edgesSvg.appendChild(defs);

    const portPoint = (nodeId: number, portName: string, dir: "in" | "out") => {
      const nodeEl = canvas.querySelector<HTMLElement>(`.comfy-node[data-node-id="${nodeId}"]`);
      const portEl = nodeEl?.querySelector<HTMLElement>(`.comfy-port--${dir}[data-port-name="${portName}"]`);
      if (!nodeEl || !portEl) return null;
      const x = nodeEl.offsetLeft + (dir === "out" ? nodeEl.offsetWidth : 0) + (dir === "out" ? -1 : 1);
      const y = nodeEl.offsetTop + portEl.offsetTop + portEl.offsetHeight / 2;
      return { x, y };
    };

    edges.forEach((edge) => {
      const a = portPoint(edge.fromNode, edge.fromPort, "out");
      const b = portPoint(edge.toNode, edge.toPort, "in");
      if (!a || !b) return;
      const dx = Math.max(42, Math.abs(b.x - a.x) * 0.48);
      const path = document.createElementNS(ns, "path");
      path.setAttribute("d", `M ${a.x} ${a.y} C ${a.x + dx} ${a.y}, ${b.x - dx} ${b.y}, ${b.x} ${b.y}`);
      path.setAttribute("class", "comfy-edge");
      path.setAttribute("marker-end", "url(#comfy-arrow)");
      edgesSvg.appendChild(path);
    });
  }

  function selectNode(id: number | null) {
    selectedId = id;
    activeOut = null;
    renderNodes();
    renderInspector();
  }

  function startDrag(event: PointerEvent, nodeId: number) {
    const node = nodeById(nodeId);
    if (!node) return;
    event.preventDefault();
    selectNode(nodeId);
    const nodeEl = canvas.querySelector<HTMLElement>(`.comfy-node[data-node-id="${nodeId}"]`);
    if (!nodeEl) return;
    drag = { nodeId, offsetX: event.clientX - node.x, offsetY: event.clientY - node.y };
    nodeEl.classList.add("is-dragging");
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const n = nodeById(drag.nodeId);
      const el = canvas.querySelector<HTMLElement>(`.comfy-node[data-node-id="${drag.nodeId}"]`);
      if (!n || !el) return;
      n.x = Math.max(2, Math.min(680 - 184, e.clientX - drag.offsetX));
      n.y = Math.max(2, Math.min(540 - 118, e.clientY - drag.offsetY));
      el.style.left = `${n.x}px`;
      el.style.top = `${n.y}px`;
      updateEdges();
    };
    const onUp = () => {
      drag = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      canvas.querySelectorAll(".comfy-node.is-dragging").forEach((el) => el.classList.remove("is-dragging"));
      renderNodes();
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function clickPort(nodeId: number, portName: string, dir: "in" | "out") {
    if (dir === "out") {
      if (activeOut?.nodeId === nodeId && activeOut.port === portName) activeOut = null;
      else activeOut = { nodeId, port: portName };
      renderNodes();
      setStatus(activeOut ? `已选中输出端口 ${nodeId}:${portName}，现在点击另一个节点的输入端口完成连线。` : "已取消端口选择。");
      return;
    }
    if (!activeOut) {
      setStatus("请先点击一个节点的输出端口，再点击目标节点的输入端口。");
      return;
    }
    if (activeOut.nodeId === nodeId) {
      setStatus("不能把节点连接到自身。", "is-err");
      return;
    }
    edges = edges.filter((e) => !(e.toNode === nodeId && e.toPort === portName));
    edges.push({ fromNode: activeOut.nodeId, fromPort: activeOut.port, toNode: nodeId, toPort: portName });
    setStatus(`已连接 ${activeOut.nodeId}:${activeOut.port} → ${nodeId}:${portName}`);
    activeOut = null;
    renderNodes();
  }

  function renderInspector() {
    if (!fieldsEl) return;
    const node = selectedId != null ? nodeById(selectedId) : null;
    if (!node) {
      if (selectedLabel) selectedLabel.textContent = "未选中节点";
      fieldsEl.innerHTML = '<p class="comfy-inspector__empty">点击画布上的任意节点，在这里修改提示词、采样步数、CFG、种子或降噪强度。</p>';
      return;
    }
    if (selectedLabel) selectedLabel.textContent = `#${node.id} ${node.title}`;
    const field = (label: string, control: string, value?: string) =>
      `<div class="comfy-field"><label>${label}${value !== undefined ? `<b>${value}</b>` : ""}</label>${control}</div>`;

    if (node.type === "prompt") {
      fieldsEl.innerHTML =
        field("正向提示词", `<textarea data-param="text">${escapeHtml(String(node.params.text))}</textarea>`) +
        `<div class="comfy-field"><label>提示词灵感</label><div class="comfy-prompt-chips">${promptChips.map((c, i) => `<button type="button" class="comfy-prompt-chip${String(node.params.text) === c ? " is-active" : ""}" data-prompt-chip="${i}">${i + 1}. ${escapeHtml(c.split(",")[0])}</button>`).join("")}</div></div>` +
        field("负向提示词", `<textarea data-param="negative">${escapeHtml(String(node.params.negative))}</textarea>`);
    } else if (node.type === "sampler") {
      fieldsEl.innerHTML =
        field("steps 采样步数", `<input type="range" min="4" max="60" step="1" value="${node.params.steps}" data-param="steps" data-number="1" />`, String(node.params.steps)) +
        field("CFG 提示词引导", `<input type="range" min="1" max="15" step="0.5" value="${node.params.cfg}" data-param="cfg" data-number="1" />`, String(node.params.cfg)) +
        field("denoise 降噪强度", `<input type="range" min="0" max="1" step="0.05" value="${node.params.denoise}" data-param="denoise" data-number="1" />`, String(node.params.denoise)) +
        field("seed 随机种子", `<div class="comfy-seed-row"><input type="text" inputmode="numeric" value="${node.params.seed}" data-param="seed" data-number="1" /><button type="button" id="comfy-seed-random" title="随机种子" aria-label="随机种子">⟳</button></div>`) +
        field("sampler 采样器", `<select data-param="sampler">${["euler", "euler_ancestral", "dpmpp_2m", "ddim"].map((s) => `<option value="${s}"${node.params.sampler === s ? " selected" : ""}>${s}</option>`).join("")}</select>`);
    } else if (node.type === "checkpoint") {
      fieldsEl.innerHTML =
        field("checkpoint 模型", `<select data-param="model">${["dreamshaperXL_v2", "sd_xl_base_1.0", "flux1-dev-fp8"].map((m) => `<option value="${m}"${node.params.model === m ? " selected" : ""}>${m}</option>`).join("")}</select>`) +
        field("precision 精度", `<select data-param="precision">${["fp16", "bf16", "fp8"].map((m) => `<option value="${m}"${node.params.precision === m ? " selected" : ""}>${m}</option>`).join("")}</select>`);
    } else if (node.type === "latent") {
      fieldsEl.innerHTML =
        field("width 宽", `<select data-param="width" data-number="1">${[512, 640, 768, 1024].map((v) => `<option value="${v}"${Number(node.params.width) === v ? " selected" : ""}>${v}</option>`).join("")}</select>`) +
        field("height 高", `<select data-param="height" data-number="1">${[512, 640, 768, 1024].map((v) => `<option value="${v}"${Number(node.params.height) === v ? " selected" : ""}>${v}</option>`).join("")}</select>`) +
        field("batch 批量", `<select data-param="batch" data-number="1">${[1, 2, 4].map((v) => `<option value="${v}"${Number(node.params.batch) === v ? " selected" : ""}>${v}</option>`).join("")}</select>`);
    } else if (node.type === "save") {
      fieldsEl.innerHTML =
        field("filename_prefix 文件名前缀", `<input type="text" value="${escapeHtml(String(node.params.prefix))}" data-param="prefix" />`) +
        field("format 格式", `<select data-param="format">${["PNG", "JPEG", "WEBP"].map((m) => `<option value="${m}"${node.params.format === m ? " selected" : ""}>${m}</option>`).join("")}</select>`);
    } else {
      fieldsEl.innerHTML = '<p class="comfy-inspector__empty">VAE Decode 没有可调参数：把 KSampler 输出的 LATENT 与 Checkpoint 的 VAE 接进来，再把 IMAGE 输出接到 Save Image。</p>';
    }
    fieldsEl.insertAdjacentHTML("beforeend", '<div class="comfy-field" style="margin-top:14px"><button type="button" class="lab-btn" data-comfy-delete>删除此节点</button></div>');
    bindInspector(node);
  }

  function bindInspector(node: ComfyNode) {
    if (!fieldsEl) return;
    fieldsEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("[data-param]").forEach((input) => {
      const key = input.dataset.param;
      if (!key) return;
      const handler = () => {
        const value = input.dataset.number ? Number(input.value) : input.value;
        node.params[key] = Number.isNaN(value) ? 0 : value;
        if (input.type === "range") {
          const b = input.closest(".comfy-field")?.querySelector("label b");
          if (b) b.textContent = String(value);
        }
        const nodeEl = canvas.querySelector<HTMLElement>(`.comfy-node[data-node-id="${node.id}"] .comfy-node__body`);
        if (nodeEl) {
          nodeEl.innerHTML = `<span><strong>${summaryLine(node)}</strong></span>` + (node.type === "sampler" ? `<span>seed ${node.params.seed}</span>` : "");
        }
      };
      input.addEventListener("input", handler);
      input.addEventListener("change", handler);
    });
    fieldsEl.querySelectorAll<HTMLButtonElement>("[data-prompt-chip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.promptChip ?? 0);
        node.params.text = promptChips[idx] ?? promptChips[0];
        renderNodes();
        renderInspector();
      });
    });
    fieldsEl.querySelector<HTMLButtonElement>("#comfy-seed-random")?.addEventListener("click", () => {
      node.params.seed = Math.floor(Math.random() * 99999999);
      renderNodes();
      renderInspector();
    });
    fieldsEl.querySelector<HTMLButtonElement>("[data-comfy-delete]")?.addEventListener("click", () => {
      const id = node.id;
      nodes = nodes.filter((n) => n.id !== id);
      edges = edges.filter((e) => e.fromNode !== id && e.toNode !== id);
      selectedId = null;
      activeOut = null;
      renderNodes();
      renderInspector();
      setStatus(`已删除节点 #${id} 及与其相连的边。`);
    });
  }

  const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

  /* Palette add */
  document.querySelectorAll<HTMLButtonElement>("[data-add]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const type = btn.dataset.add as ComfyType;
      const count = nodes.length;
      const node = makeNode(type, nextId++, 36 + ((count * 34) % 240), 34 + ((count * 52) % 320));
      nodes.push(node);
      selectedId = node.id;
      renderNodes();
      renderInspector();
      setStatus(`已添加「${node.title}」#${node.id}，可拖动标题栏调整位置并连接端口。`);
    });
  });

  /* Workflow presets */
  document.querySelectorAll<HTMLButtonElement>("[data-workflow]").forEach((btn) => {
    btn.addEventListener("click", () => {
      workflow = btn.dataset.workflow ?? "txt2img";
      defaultGraph();
      const preset = promptPresets[workflow] ?? promptPresets.txt2img;
      const pr = nodes.find((n) => n.type === "prompt");
      const sa = nodes.find((n) => n.type === "sampler");
      if (pr) pr.params.text = preset.text;
      if (sa) {
        if (workflow === "img2img") sa.params.denoise = 0.55;
        if (workflow === "inpaint") sa.params.denoise = 0.78;
        if (workflow === "upscale") {
          sa.params.denoise = 0.35;
          sa.params.steps = 28;
          sa.params.cfg = 5.5;
        }
      }
      if (workflowLabel) workflowLabel.textContent = preset.label;
      renderNodes();
      renderInspector();
      if (previewBadge) previewBadge.textContent = `${workflow.toUpperCase()} · SIMULATED`;
      setStatus(`已载入「${preset.label}」教学配方：节点图已重置，采样器参数已按配方调整（纯前端模拟，无真实模型推理）。`);
    });
  });

  function validateGraph(): string[] {
    const problems: string[] = [];
    const has = (type: ComfyType) => nodes.some((n) => n.type === type);
    (["checkpoint", "prompt", "latent", "sampler", "decode", "save"] as ComfyType[]).forEach((t) => {
      if (!has(t)) problems.push(`缺少 ${t} 节点`);
    });
    const linked = (fromType: ComfyType, fromPort: string, toType: ComfyType, toPort: string) => {
      const from = nodes.find((n) => n.type === fromType);
      const to = nodes.find((n) => n.type === toType);
      return !!from && !!to && edges.some((e) => e.fromNode === from.id && e.fromPort === fromPort && e.toNode === to.id && e.toPort === toPort);
    };
    const req: [ComfyType, string, ComfyType, string][] = [
      ["checkpoint", "MODEL", "sampler", "MODEL"],
      ["prompt", "COND", "sampler", "COND"],
      ["latent", "LATENT", "sampler", "LATENT"],
      ["sampler", "LATENT", "decode", "LATENT"],
      ["decode", "IMAGE", "save", "IMAGE"],
    ];
    req.forEach(([ft, fp, tt, tp]) => {
      if (has(ft) && has(tt) && !linked(ft, fp, tt, tp)) problems.push(`缺少连线 ${ft}.${fp} → ${tt}.${tp}`);
    });
    return problems;
  }

  function hashString(s: string) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function drawSimulatedImage() {
    if (!outCanvas) return;
    const ctx = outCanvas.getContext("2d");
    if (!ctx) return;
    const W = outCanvas.width;
    const H = outCanvas.height;
    const pr = nodes.find((n) => n.type === "prompt");
    const sa = nodes.find((n) => n.type === "sampler");
    const ck = nodes.find((n) => n.type === "checkpoint");
    const text = String(pr?.params.text ?? "abstract landscape");
    const seed = Number(sa?.params.seed ?? 1);
    const steps = Number(sa?.params.steps ?? 20);
    const cfg = Number(sa?.params.cfg ?? 7);
    const denoise = Number(sa?.params.denoise ?? 1);
    const base = hashString(`${text}|${seed}|${workflow}`);
    let state = base || 1234567;
    const rand = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
    const hue = hashString(text) % 360;
    const warm = workflow === "img2img" || workflow === "inpaint" ? 24 : 0;

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, `hsl(${(hue + 190) % 360} 42% ${16 + (1 - denoise) * 10}%)`);
    bg.addColorStop(0.55, `hsl(${(hue + warm + 18) % 360} 48% 28%)`);
    bg.addColorStop(1, `hsl(${(hue + warm + 40) % 360} 55% 48%)`);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    /* Soft luminous orbs — number and spread follow steps / cfg */
    const orbCount = 9 + Math.round((steps / 60) * 16);
    for (let i = 0; i < orbCount; i++) {
      const x = rand() * W;
      const y = rand() * H * 0.82;
      const r = 36 + rand() * (90 + cfg * 12);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const h2 = (hue + Math.floor(rand() * 110) + warm) % 360;
      g.addColorStop(0, `hsla(${h2}, 88%, ${60 + rand() * 22}%, ${0.26 + denoise * 0.35})`);
      g.addColorStop(1, `hsla(${h2}, 70%, 40%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Layered mountain / wave silhouettes */
    for (let layer = 0; layer < 4; layer++) {
      const baseY = H * (0.55 + layer * 0.085);
      const amp = 26 + rand() * 58 + layer * 12;
      const freq = 0.004 + rand() * 0.004 + layer * 0.001;
      const phase = rand() * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) {
        const y = baseY + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.3 + phase * 0.6) * amp * 0.3;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = `hsla(${(hue + 200 + layer * 12) % 360}, 34%, ${8 + layer * 5}%, 0.84)`;
      ctx.fill();
    }

    /* Sun / moon disc */
    const sunX = W * (0.22 + rand() * 0.56);
    const sunY = H * (0.16 + rand() * 0.2);
    const sunR = 26 + rand() * 32 + (cfg / 15) * 14;
    const sg = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR * 2.8);
    sg.addColorStop(0, "rgba(255,247,214,0.98)");
    sg.addColorStop(0.4, "rgba(255,206,130,0.7)");
    sg.addColorStop(1, "rgba(255,170,90,0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,249,225,0.96)";
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    /* If prompt mentions bridge / city / bicycle / lake, draw an abstract motif */
    const lower = text.toLowerCase();
    if (lower.includes("bridge")) {
      ctx.strokeStyle = "rgba(255,116,88,0.9)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(W * 0.06, H * 0.6);
      ctx.bezierCurveTo(W * 0.3, H * 0.3, W * 0.66, H * 0.4, W * 0.94, H * 0.56);
      ctx.stroke();
    } else if (lower.includes("city") || lower.includes("skyline")) {
      ctx.fillStyle = "rgba(15,18,15,0.72)";
      for (let i = 0; i < 12; i++) {
        const bw = 18 + rand() * 28;
        const bh = 50 + rand() * 150;
        const bx = 40 + i * (W / 12.8);
        ctx.fillRect(bx, H * 0.68 - bh, bw, bh);
      }
    } else if (lower.includes("bicycle") || lower.includes("bike")) {
      ctx.strokeStyle = "rgba(214,255,99,0.9)";
      ctx.lineWidth = 4;
      [0.34, 0.66].forEach((cx) => {
        ctx.beginPath();
        ctx.arc(W * cx, H * 0.72, 46, 0, Math.PI * 2);
        ctx.stroke();
      });
    }

    /* Film grain + vignette + caption */
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = `rgba(255,255,255,${rand() * 0.055})`;
      ctx.fillRect(rand() * W, rand() * H, 1, 1);
    }
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.85);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.48)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(8,12,8,0.55)";
    ctx.fillRect(0, H - 62, W, 62);
    ctx.fillStyle = "#f3efe3";
    ctx.font = "600 14px ui-monospace, monospace";
    ctx.fillText(`SIMULATED · ${workflow.toUpperCase()} · seed ${seed}`, 18, H - 36);
    ctx.fillStyle = "rgba(243,239,227,0.68)";
    ctx.font = "11px ui-monospace, monospace";
    const caption = `${String(ck?.params.model ?? "model")} · ${steps} steps · cfg ${cfg} · denoise ${denoise}`;
    ctx.fillText(caption, 18, H - 17);
    ctx.textAlign = "right";
    ctx.fillText(text.slice(0, 56), W - 18, H - 17);
    ctx.textAlign = "left";
  }

  runBtn?.addEventListener("click", () => {
    if (running) return;
    const problems = validateGraph();
    if (problems.length) {
      setStatus(`无法运行：${problems.join("；")}。请补齐节点或连线后再试。`, "is-err");
      return;
    }
    running = true;
    runBtn.disabled = true;
    setStatus("正在运行工作流：校验节点 → KSampler 去噪 → VAE 解码 → 保存示意图像…");
    window.setTimeout(() => {
      drawSimulatedImage();
      previewEl?.classList.add("has-image");
      if (previewEmpty) previewEmpty.style.opacity = "0";
      if (downloadBtn) downloadBtn.disabled = false;
      if (previewBadge) previewBadge.textContent = `${workflow.toUpperCase()} · SIMULATED`;
      const sa = nodes.find((n) => n.type === "sampler");
      const pr = nodes.find((n) => n.type === "prompt");
      setStatus(`运行完成：${String(pr?.params.text ?? "").slice(0, 34)}… · steps ${sa?.params.steps} · cfg ${sa?.params.cfg} · seed ${sa?.params.seed}（教学模拟图，非真实模型输出）。`, "is-ok");
      running = false;
      runBtn.disabled = false;
    }, 520);
  });

  resetBtn?.addEventListener("click", () => {
    defaultGraph();
    const pr = nodes.find((n) => n.type === "prompt");
    if (pr) pr.params.text = promptPresets[workflow]?.text ?? promptChips[0];
    renderNodes();
    renderInspector();
    previewEl?.classList.remove("has-image");
    if (previewEmpty) previewEmpty.style.opacity = "";
    if (downloadBtn) downloadBtn.disabled = true;
    setStatus("已重置为默认的 6 节点教学工作流。");
  });

  downloadBtn?.addEventListener("click", () => {
    if (!outCanvas) return;
    outCanvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      const url = URL.createObjectURL(blob);
      a.href = url;
      a.download = `comfy-lab-${workflow}-${nodes.find((n) => n.type === "sampler")?.params.seed ?? "seed"}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      window.showToast?.("已导出模拟图 PNG");
    }, "image/png");
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (event.target === canvas || event.target === edgesSvg) {
      activeOut = null;
      selectNode(null);
    }
  });

  window.addEventListener("keydown", (event) => {
    if ((event.key === "Delete" || event.key === "Backspace") && selectedId != null) {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select")) return;
      const id = selectedId;
      nodes = nodes.filter((n) => n.id !== id);
      edges = edges.filter((e) => e.fromNode !== id && e.toNode !== id);
      selectedId = null;
      activeOut = null;
      renderNodes();
      renderInspector();
      setStatus(`已删除节点 #${id} 及与其相连的边。`);
    }
  });

  defaultGraph();
  renderNodes();
  renderInspector();
}

export {};
