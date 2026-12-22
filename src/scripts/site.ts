declare global {
  interface Window {
    showToast?: (message: string) => void;
  }
}

const root = document.documentElement;

/* Header scroll state ------------------------------------------------------ */
const header = document.getElementById("site-header");
const onScroll = () => {
  if (header) header.classList.toggle("is-scrolled", window.scrollY > 12);
};
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

/* Theme -------------------------------------------------------------------- */
function applyTheme(theme: "light" | "dark") {
  root.setAttribute("data-theme", theme);
  try {
    localStorage.setItem("wenwenc9-theme", theme);
  } catch {
    /* private mode */
  }
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    const media = meta.getAttribute("media");
    if (media && !window.matchMedia(media).matches) return;
    meta.setAttribute("content", theme === "dark" ? "#0e110e" : "#f3efe3");
  });
}

document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  });
});

/* Mobile menu -------------------------------------------------------------- */
const menuBtn = document.querySelector<HTMLButtonElement>("[data-menu-toggle]");
const mobileNav = document.getElementById("mobile-nav");

function setMenu(open: boolean) {
  if (!mobileNav || !menuBtn) return;
  mobileNav.classList.toggle("is-open", open);
  mobileNav.setAttribute("aria-hidden", String(!open));
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
  document.body.style.overflow = open ? "hidden" : "";
}

menuBtn?.addEventListener("click", () => {
  setMenu(!mobileNav?.classList.contains("is-open"));
});

mobileNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenu(false);
});

/* Reveal on scroll --------------------------------------------------------- */
const revealEls = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
if ("IntersectionObserver" in window && revealEls.length) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}

/* Reading progress --------------------------------------------------------- */
const progress = document.getElementById("reading-progress");
if (progress) {
  const updateProgress = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    progress.style.width = `${(ratio * 100).toFixed(2)}%`;
  };
  updateProgress();
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
}

/* Toast -------------------------------------------------------------------- */
let toastTimer: number | undefined;
window.showToast = (message: string) => {
  const toast = document.getElementById("site-toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
};

export {};
