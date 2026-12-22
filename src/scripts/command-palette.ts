interface SearchItem {
  title: string;
  description: string;
  href: string;
  kind: string;
  group?: string;
  keywords?: string;
  tags?: string[];
  date?: string;
  cover?: string;
}

const dialog = document.getElementById("command-palette") as HTMLDialogElement | null;
const input = document.getElementById("command-input") as HTMLInputElement | null;
const resultsEl = document.getElementById("command-results");

if (dialog && input && resultsEl) {
  let items: SearchItem[] = [];
  let loaded = false;
  let loading: Promise<void> | null = null;
  let activeIndex = 0;
  let current: SearchItem[] = [];

  const escapeHtml = (value: string) =>
    value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);

  function loadIndex(): Promise<void> {
    if (loaded) return Promise.resolve();
    if (loading) return loading;
    loading = fetch("/search-index.json")
      .then((res) => res.json())
      .then((data: SearchItem[]) => {
        items = Array.isArray(data) ? data : [];
        loaded = true;
      })
      .catch(() => {
        items = [];
      })
      .finally(() => {
        loading = null;
      });
    return loading;
  }

  function score(item: SearchItem, q: string): number {
    const title = item.title.toLowerCase();
    const desc = item.description.toLowerCase();
    const tags = `${(item.tags ?? []).join(" ")} ${item.keywords ?? ""} ${item.group ?? ""}`.toLowerCase();
    const kind = item.kind.toLowerCase();
    let s = 0;
    if (title === q) s += 30;
    if (title.includes(q)) s += 14;
    if (tags.includes(q)) s += 8;
    if (kind.includes(q)) s += 4;
    if (desc.includes(q)) s += 5;
    const tokens = q.split(/\s+/).filter(Boolean);
    if (tokens.length > 1) {
      tokens.forEach((t) => {
        if (title.includes(t)) s += 5;
        if (desc.includes(t) || tags.includes(t)) s += 2;
      });
    }
    return s;
  }

  function render(list: SearchItem[], query: string) {
    current = list;
    if (!list.length) {
      resultsEl!.innerHTML = `<div class="command-empty"><span class="mono">NO MATCH</span><p>没有找到「${escapeHtml(query)}」相关的内容。</p><a class="link-arrow" href="/ask/">打开 RAG 问答示例 →</a></div>`;
      return;
    }
    activeIndex = Math.min(activeIndex, list.length - 1);
    resultsEl!.innerHTML = list
      .map(
        (item, index) => `
        <a class="command-item${index === activeIndex ? " is-active" : ""}" role="option" aria-selected="${index === activeIndex}" href="${item.href}" data-index="${index}">
          <span class="command-item__kind mono">${escapeHtml(item.kind)}</span>
          <span class="command-item__body">
            <span class="command-item__title">${escapeHtml(item.title)}</span>
            <span class="command-item__desc">${escapeHtml(item.description)}</span>
          </span>
          <span class="command-item__arrow" aria-hidden="true">↗</span>
        </a>`,
      )
      .join("");
  }

  function updateActive(next: number) {
    if (!current.length) return;
    activeIndex = (next + current.length) % current.length;
    resultsEl!.querySelectorAll<HTMLElement>(".command-item").forEach((el, i) => {
      const active = i === activeIndex;
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-selected", String(active));
      if (active) el.scrollIntoView({ block: "nearest" });
    });
  }

  async function openPalette() {
    if (!dialog!.open) dialog!.showModal();
    document.body.style.overflow = "hidden";
    input!.value = "";
    activeIndex = 0;
    resultsEl!.innerHTML = `<div class="command-loading mono">正在加载站内索引…</div>`;
    await loadIndex();
    input!.focus();
    render(items.slice(0, 8), "");
    // Empty query shows a curated default order.
    input!.dispatchEvent(new Event("input"));
  }

  function closePalette() {
    if (dialog!.open) dialog!.close();
    document.body.style.overflow = "";
  }

  document.querySelectorAll<HTMLElement>("[data-open-search]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mobileNav = document.getElementById("mobile-nav");
      mobileNav?.classList.remove("is-open");
      mobileNav?.setAttribute("aria-hidden", "true");
      document.querySelector<HTMLButtonElement>("[data-menu-toggle]")?.setAttribute("aria-expanded", "false");
      void openPalette();
    });
  });

  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    activeIndex = 0;
    if (!q) {
      render(items.slice(0, 8), "");
      return;
    }
    const ranked = items
      .map((item) => ({ item, score: score(item, q) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map((entry) => entry.item);
    render(ranked, input.value.trim());
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      updateActive(activeIndex + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      updateActive(activeIndex - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = current[activeIndex];
      if (target) {
        closePalette();
        window.location.href = target.href;
      }
    }
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closePalette();
  });
  dialog.addEventListener("close", () => {
    document.body.style.overflow = "";
  });
  dialog.addEventListener("cancel", () => {
    document.body.style.overflow = "";
  });

  window.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement | null;
    const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (dialog.open) closePalette();
      else void openPalette();
    } else if (event.key === "/" && !typing && !dialog.open) {
      event.preventDefault();
      void openPalette();
    }
  });
}

export {};
