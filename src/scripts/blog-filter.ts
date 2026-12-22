const list = document.getElementById("blog-list");
const empty = document.getElementById("blog-empty");
const countEl = document.getElementById("blog-count");
const searchInput = document.getElementById("blog-search-input") as HTMLInputElement | null;
const pills = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-blog-filter]"));

if (list && countEl) {
  const items = Array.from(list.querySelectorAll<HTMLElement>("[data-blog-item]"));
  const total = items.length;
  let activeCategory = "all";
  let query = "";

  const apply = () => {
    const q = query.trim().toLowerCase();
    let visible = 0;
    items.forEach((item) => {
      const category = item.dataset.category ?? "";
      const haystack = (item.dataset.search ?? "").toLowerCase();
      const matchesCategory = activeCategory === "all" || category === activeCategory;
      const matchesQuery = !q || haystack.includes(q);
      const show = matchesCategory && matchesQuery;
      item.hidden = !show;
      if (show) visible += 1;
    });
    const label = activeCategory === "all" ? "全部分类" : `分类「${activeCategory}」`;
    const keyword = q ? ` · 关键词「${query.trim()}」` : "";
    countEl.textContent = `共 ${visible} / ${total} 篇文章 · ${label}${keyword}`;
    if (empty) empty.hidden = visible > 0;
  };

  pills.forEach((pill) => {
    pill.addEventListener("click", () => {
      activeCategory = pill.dataset.blogFilter ?? "all";
      pills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle("is-active", active);
        p.setAttribute("aria-pressed", active ? "true" : "false");
      });
      apply();
    });
  });

  searchInput?.addEventListener("input", () => {
    query = searchInput.value;
    apply();
  });

  apply();
}
