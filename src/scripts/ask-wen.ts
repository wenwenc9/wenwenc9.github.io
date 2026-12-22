import { knowledgeBase, type KnowledgeDoc } from "../data/knowledge";

const form = document.getElementById("ask-form") as HTMLFormElement | null;
const input = document.getElementById("ask-input") as HTMLInputElement | null;
const messagesEl = document.getElementById("ask-messages");
const submitBtn = document.getElementById("ask-submit") as HTMLButtonElement | null;

if (form && input && messagesEl) initAsk(form, input, messagesEl, submitBtn);

function initAsk(form: HTMLFormElement, input: HTMLInputElement, messages: HTMLElement, submit: HTMLButtonElement | null) {
  interface ScoredDoc {
    doc: KnowledgeDoc;
    score: number;
  }

  const fieldText = (doc: KnowledgeDoc, field: "title" | "tags" | "summary" | "points" | "answer" | "source") => {
    if (field === "tags") return doc.tags.join(" ");
    if (field === "points") return doc.points.join(" ");
    return String(doc[field] ?? "");
  };
  type FieldName = "title" | "tags" | "summary" | "points" | "answer" | "source";
  const fieldWeight: Record<FieldName, number> = { title: 6, tags: 5.2, summary: 2.2, points: 1.25, answer: 1.4, source: 2 };

  function tokenize(text: string): string[] {
    const lower = text.toLowerCase();
    const tokens = new Set<string>();
    const latin = lower.match(/[a-z0-9][a-z0-9+#._-]*/g) ?? [];
    latin.forEach((t) => {
      if (t.length >= 2) tokens.add(t);
      if (t.length >= 4) {
        for (let i = 0; i < t.length - 1; i++) tokens.add(t.slice(i, i + 2));
      }
    });
    const cjkRuns = lower.match(/[\u4e00-\u9fff]+/g) ?? [];
    cjkRuns.forEach((run) => {
      if (run.length === 1) tokens.add(run);
      for (let i = 0; i < run.length - 1; i++) tokens.add(run.slice(i, i + 2));
    });
    return Array.from(tokens);
  }

  function queryBoost(query: string, doc: KnowledgeDoc): number {
    const q = query.toLowerCase();
    let boost = 0;
    if ((q.includes("介绍") || q.includes("你自己") || q.includes("你是谁") || q.includes("三点")) && doc.id === "profile") boost += 18;
    if ((q.includes("联系") || q.includes("合作") || q.includes("微信")) && doc.id === "contact") boost += 12;
    if (q.includes("agentic") && doc.id === "agentic-rag") boost += 8;
    if (q.includes("普通") && q.includes("rag") && doc.id === "agentic-rag") boost += 6;
    if (q.includes("jepa") && doc.id === "jepa-lab") boost += 10;
    if (q.includes("jepa") && doc.id === "jepa") boost += 8;
    if (q.includes("comfyui") && doc.id === "comfyui") boost += 10;
    if (q.includes("comfyui") && doc.id === "comfyui-lab") boost += 6;
    if (q.includes("rag") && (q.includes("问答") || q.includes("示例") || q.includes("简历")) && doc.id === "rag-resume") boost += 9;
    if (q.includes("astro") && doc.id === "astro-rebuild") boost += 8;
    return boost;
  }

  function retrieve(query: string): ScoredDoc[] {
    const qTokens = tokenize(query);
    if (!qTokens.length) return [];
    const N = knowledgeBase.length;
    const docFreq = new Map<string, number>();
    knowledgeBase.forEach((doc) => {
      const text = [fieldText(doc, "title"), fieldText(doc, "tags"), fieldText(doc, "summary"), fieldText(doc, "points"), fieldText(doc, "answer"), fieldText(doc, "source")].join(" ").toLowerCase();
      qTokens.forEach((t) => {
        if (text.includes(t)) docFreq.set(t, (docFreq.get(t) ?? 0) + 1);
      });
    });

    const scored: ScoredDoc[] = knowledgeBase.map((doc) => {
      let score = 0;
      qTokens.forEach((token) => {
        const df = docFreq.get(token) ?? 0;
        if (!df) return;
        const idf = Math.log(1 + N / (1 + df)) + 0.35;
        let weight = 0;
        (Object.keys(fieldWeight) as FieldName[]).forEach((field) => {
          const text = fieldText(doc, field).toLowerCase();
          if (!text.includes(token)) return;
          const occurrences = Math.min(3, text.split(token).length - 1);
          weight += fieldWeight[field] * (1 + Math.log(occurrences));
        });
        if (weight > 0) score += (weight / 6) * idf;
      });
      score += queryBoost(query, doc);
      return { doc, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored;
  }

  const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
  function renderMdLite(text: string): string {
    return escapeHtml(text)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`(.+?)`/g, "<code>$1</code>")
      .replace(/\n+/g, "<br />");
  }

  function sourceChips(sources: ScoredDoc[], topScore: number): string {
    if (!sources.length) return "";
    const chips = sources
      .map(({ doc, score }) => {
        const pct = Math.max(32, Math.min(99, Math.round((score / topScore) * 96)));
        return `<a class="ask-source-chip" href="${doc.href}"><b>[${escapeHtml(doc.source)}]</b>${escapeHtml(doc.title)} · ${pct}%</a>`;
      })
      .join("");
    return `<div class="ask-msg__sources"><span>引用来源 SOURCES · ${sources.length} 条证据</span>${chips}</div>`;
  }

  function appendUser(text: string) {
    const el = document.createElement("div");
    el.className = "ask-msg ask-msg--user";
    el.innerHTML = `<div class="ask-msg__icon" aria-hidden="true">YOU</div><div class="ask-msg__bubble">${escapeHtml(text)}</div>`;
    messages.appendChild(el);
  }

  function appendAssistant(html: string) {
    const el = document.createElement("div");
    el.className = "ask-msg";
    el.innerHTML = `<div class="ask-msg__icon" aria-hidden="true">W</div><div class="ask-msg__bubble">${html}</div>`;
    messages.appendChild(el);
  }

  function appendTyping() {
    const el = document.createElement("div");
    el.className = "ask-msg";
    el.id = "ask-typing-msg";
    el.innerHTML = '<div class="ask-msg__icon" aria-hidden="true">W</div><div class="ask-msg__bubble"><span class="ask-typing" aria-label="正在检索"><i></i><i></i><i></i></span></div>';
    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;
  }

  function answerQuery(query: string): { html: string; sources: ScoredDoc[] } {
    const q = query.trim();
    const lower = q.toLowerCase();
    const ranked = retrieve(q);
    const top = ranked[0];
    const score = top?.score ?? 0;

    /* Special synthesis: beginner-friendly cycling routes from structured route docs */
    if ((lower.includes("新手") || lower.includes("轻松") || lower.includes("入门")) && (lower.includes("骑行") || lower.includes("路线") || lower.includes("骑行路线"))) {
      const beginnerRoutes = knowledgeBase.filter((d) => d.category === "骑行" && d.tags.includes("轻松"));
      if (beginnerRoutes.length) {
        const items = beginnerRoutes
          .map((d) => `<li><strong>${escapeHtml(d.title.split(" · ")[0])}</strong>：${escapeHtml(d.summary)} <a href="${d.href}" style="text-decoration:underline">查看路线</a></li>`)
          .join("");
        const sources = beginnerRoutes.map((doc) => ({ doc, score: 10 })).slice(0, 4);
        return {
          html: `<p>如果你是新手或想轻松骑，知识库里有 <strong>${beginnerRoutes.length} 条「轻松」难度</strong>的路线可以先从这些开始：</p><ul>${items}</ul><p>共同点是坡度缓、随时能停下来休息；出发前记得看路线页的最新开放与预约提示，深圳湾热门时段可能有人流管理，虹桥主桥需按现场指引推行。</p>${sourceChips(sources, 10)}`,
          sources,
        };
      }
    }

    if (!top || score < 8.5) {
      return {
        html: `<p><strong>这个问题知识库里没有足够的信息，我不能编造答案。</strong></p><p>当前示例知识库的范围是：博客简介与示例页面、RAG / Agentic RAG、JEPA、ComfyUI、深圳骑行路线，以及博客改造复盘。你可以换一种问法，或直接去 <a href="/about/" style="text-decoration:underline">关于页</a> / <a href="/work/" style="text-decoration:underline">示例页面</a> 看看。</p>`,
        sources: [],
      };
    }

    /* If multiple cycling routes are similarly relevant, synthesize a short list */
    const cyclingTop = ranked.filter((r) => r.doc.category === "骑行" && r.score >= score * 0.72).slice(0, 3);
    const mentionsGeneralRoutes = (lower.includes("路线") || lower.includes("骑行")) && !["西丽湖", "深圳湾", "前海", "石岩湖", "光明", "虹桥", "盐田", "恩上"].some((k) => lower.includes(k));
    if (cyclingTop.length >= 2 && mentionsGeneralRoutes) {
      const items = cyclingTop
        .map(({ doc }) => `<li><strong>${escapeHtml(doc.title)}</strong>：${escapeHtml(doc.summary)}</li>`)
        .join("");
      return {
        html: `<p>知识库里最相关的几条深圳骑行路线是：</p><ul>${items}</ul><p>想按难度、距离和片区筛选，可以直接打开 <a href="/cycling/" style="text-decoration:underline">骑行地图</a>，每条路线还提供示意 GPX 路书。</p>${sourceChips(cyclingTop, score)}`,
        sources: cyclingTop,
      };
    }

    const related = ranked.filter((r) => r !== top && r.score >= Math.max(7, score * 0.62)).slice(0, 2);
    const sources = [top, ...related];
    return {
      html: `<p>${renderMdLite(top.doc.answer)}</p>${sourceChips(sources, score)}`,
      sources,
    };
  }

  let busy = false;
  function ask(raw: string) {
    const query = raw.trim();
    if (!query || busy) return;
    busy = true;
    input.value = "";
    if (submit) submit.disabled = true;
    input.disabled = true;
    appendUser(query);
    appendTyping();
    messages.scrollTop = messages.scrollHeight;

    window.setTimeout(() => {
      document.getElementById("ask-typing-msg")?.remove();
      const result = answerQuery(query);
      appendAssistant(result.html);
      messages.scrollTop = messages.scrollHeight;
      busy = false;
      input.disabled = false;
      if (submit) submit.disabled = false;
      input.focus();
    }, 420);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    ask(input.value);
  });

  document.querySelectorAll<HTMLButtonElement>("[data-ask-suggestion]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const q = btn.dataset.askSuggestion ?? "";
      if (q) ask(q);
    });
  });
}

export {};
