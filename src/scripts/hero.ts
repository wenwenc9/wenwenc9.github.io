const clock = document.getElementById("hero-clock");
const formatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

function tick() {
  if (clock) clock.textContent = formatter.format(new Date());
}
tick();
window.setInterval(tick, 1000);

const card = document.getElementById("hero-orbit");
const toggle = card?.querySelector<HTMLButtonElement>("[data-orbit-toggle]");

toggle?.addEventListener("click", () => {
  const paused = card!.classList.toggle("is-paused");
  toggle.setAttribute("aria-pressed", String(paused));
  toggle.textContent = paused ? "RESUME ORBIT" : "PAUSE ORBIT";
});

/* Subtle pointer parallax on the orbit stage */
const stage = card?.querySelector<HTMLElement>(".orbit-card__stage");
const canHover = window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches;
if (card && stage && canHover) {
  card.addEventListener("pointermove", (event) => {
    if (card.classList.contains("is-paused")) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    stage.style.setProperty("--px", x.toFixed(3));
    stage.style.setProperty("--py", y.toFixed(3));
  });
  card.addEventListener("pointerleave", () => {
    stage.style.setProperty("--px", "0");
    stage.style.setProperty("--py", "0");
  });
}

export {};
