const toc = document.getElementById("article-toc");
const content = document.getElementById("article-content");

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.left = "-9999px";
      document.body.appendChild(helper);
      helper.select();
      // @ts-ignore deprecated fallback for browsers without clipboard permission
      const ok = document.execCommand("copy");
      helper.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

if (content) {
  const headings = Array.from(content.querySelectorAll<HTMLElement>("h2[id], h3[id]"));
  const links = toc ? Array.from(toc.querySelectorAll<HTMLAnchorElement>("a[href^='#']")) : [];
  if (headings.length && links.length) {
    const setActive = (id: string) => {
      links.forEach((link) => {
        const active = link.getAttribute("href") === `#${id}`;
        link.classList.toggle("is-active", active);
      });
    };
    const visible = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => visible.set((entry.target as HTMLElement).id, entry.isIntersecting));
        const first = headings.find((h) => visible.get(h.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-18% 0px -68% 0px", threshold: 0 },
    );
    headings.forEach((h) => observer.observe(h));
    links.forEach((link) => {
      link.addEventListener("click", () => {
        const id = link.getAttribute("href")?.slice(1);
        if (id) setActive(id);
      });
    });
  }

  content.querySelectorAll<HTMLPreElement>("pre").forEach((pre) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "code-copy";
    button.textContent = "复制代码";
    button.addEventListener("click", async () => {
      const code = pre.querySelector("code")?.textContent ?? pre.textContent ?? "";
      if (await copyText(code)) {
        button.textContent = "已复制";
        (window as unknown as { showToast?: (msg: string) => void }).showToast?.("代码已复制到剪贴板");
        window.setTimeout(() => (button.textContent = "复制代码"), 1600);
      } else {
        (window as unknown as { showToast?: (msg: string) => void }).showToast?.("复制失败，请手动选择代码");
      }
    });
    pre.appendChild(button);
  });
}

document.querySelectorAll<HTMLButtonElement>("[data-copy-link]").forEach((button) => {
  button.addEventListener("click", async () => {
    if (await copyText(window.location.href)) {
      (window as unknown as { showToast?: (msg: string) => void }).showToast?.("文章链接已复制");
      const original = button.textContent;
      button.textContent = "已复制 ✓";
      window.setTimeout(() => (button.textContent = original), 1600);
    } else {
      (window as unknown as { showToast?: (msg: string) => void }).showToast?.("复制失败，请手动复制地址栏链接");
    }
  });
});

export {};
