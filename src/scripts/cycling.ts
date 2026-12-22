interface RouteInfo {
  id: string;
  name: string;
  en: string;
  district: string;
  distance: number;
  duration: string;
  difficulty: string;
  start: string;
  summary: string;
  cautions: string[];
}

interface GalleryInfo {
  id: string;
  title: string;
  en: string;
  location: string;
  time: string;
  image: string;
  caption: string;
}

interface CyclingData {
  routes: RouteInfo[];
  gallery: GalleryInfo[];
}

const dataEl = document.getElementById("cycling-data");
const data: CyclingData = dataEl?.textContent ? JSON.parse(dataEl.textContent) : { routes: [], gallery: [] };
const toast = (msg: string) => (window as unknown as { showToast?: (m: string) => void }).showToast?.(msg);

const routeCoordinates: Record<string, [number, number][]> = {
  "xili-lake": [
    [22.594, 113.955],
    [22.600, 113.963],
    [22.597, 113.973],
    [22.588, 113.976],
    [22.582, 113.968],
    [22.584, 113.957],
    [22.590, 113.952],
    [22.594, 113.955],
  ],
  "shenzhen-bay": [
    [22.524, 113.941],
    [22.516, 113.936],
    [22.506, 113.941],
    [22.499, 113.947],
    [22.492, 113.956],
    [22.484, 113.962],
    [22.480, 113.972],
  ],
  qianhai: [
    [22.558, 113.889],
    [22.551, 113.881],
    [22.545, 113.873],
    [22.541, 113.862],
    [22.536, 113.854],
  ],
  "shiyan-lake": [
    [22.688, 113.921],
    [22.694, 113.931],
    [22.692, 113.944],
    [22.683, 113.950],
    [22.675, 113.945],
    [22.672, 113.933],
    [22.678, 113.922],
    [22.688, 113.921],
  ],
  guangming: [
    [22.758, 113.906],
    [22.765, 113.912],
    [22.770, 113.920],
    [22.762, 113.925],
    [22.755, 113.918],
    [22.758, 113.906],
  ],
  "yantian-hills": [
    [22.586, 114.236],
    [22.582, 114.244],
    [22.576, 114.249],
    [22.569, 114.255],
    [22.563, 114.263],
    [22.557, 114.271],
  ],
};

/* Route filter ------------------------------------------------------------- */
const routeFilterButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-route-filter]"));
const routeCards = Array.from(document.querySelectorAll<HTMLElement>("[data-route]"));
const routeCount = document.getElementById("route-count");

routeFilterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const kind = button.dataset.routeFilter ?? "all";
    routeFilterButtons.forEach((b) => {
      const active = b === button;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });
    let shown = 0;
    routeCards.forEach((card) => {
      const show = kind === "all" || card.dataset.kind === kind;
      card.classList.toggle("is-hidden", !show);
      if (show) shown += 1;
    });
    if (routeCount) routeCount.textContent = `显示 ${shown} / ${routeCards.length} 条路线`;
  });
});

/* GPX dialog --------------------------------------------------------------- */
const gpxDialog = document.getElementById("gpx-dialog") as HTMLDialogElement | null;
const gpxTitle = document.getElementById("gpx-title");
const gpxDesc = document.getElementById("gpx-desc");
const gpxDistance = document.getElementById("gpx-distance");
const gpxDuration = document.getElementById("gpx-duration");
const gpxDifficulty = document.getElementById("gpx-difficulty");
const gpxPreview = document.getElementById("gpx-preview");
const gpxDownload = document.getElementById("gpx-download") as HTMLButtonElement | null;
const gpxCopy = document.getElementById("gpx-copy");
const gpxArticle = document.getElementById("gpx-article") as HTMLAnchorElement | null;
let activeRoute: RouteInfo | null = null;

const buildGpx = (route: RouteInfo) => {
  const points = routeCoordinates[route.id] ?? [];
  const pts = points.map(([lat, lon]) => `      <trkpt lat="${lat.toFixed(5)}" lon="${lon.toFixed(5)}"></trkpt>`).join("\n");
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="wenwenc9.github.io" xmlns="http://www.topografix.com/GPX/1/1">',
    `  <metadata><name>${route.name}</name><desc>${route.district} · ${route.distance} km · 参考耗时 ${route.duration} · 示意轨迹（非实测 GPS）</desc></metadata>`,
    `  <trk><name>${route.name}</name><type>cycling</type><trkseg>`,
    pts,
    "  </trkseg></trk>",
    "</gpx>",
  ].join("\n");
};

const openGpx = (routeId: string) => {
  const route = data.routes.find((r) => r.id === routeId);
  if (!route || !gpxDialog) return;
  activeRoute = route;
  if (gpxTitle) gpxTitle.textContent = route.name;
  if (gpxDesc) gpxDesc.textContent = route.summary;
  if (gpxDistance) gpxDistance.textContent = `${route.distance} km`;
  if (gpxDuration) gpxDuration.textContent = route.duration;
  if (gpxDifficulty) gpxDifficulty.textContent = route.difficulty;
  const xml = buildGpx(route);
  if (gpxPreview) {
    const lines = xml.split("\n");
    gpxPreview.textContent = `${lines.slice(0, 3).join("\n")}\n...\n${lines.slice(-3).join("\n")}`;
  }
  if (gpxArticle) gpxArticle.href = `/blog/shenzhen-cycling/#route-${route.id}`;
  if (gpxDownload) {
    gpxDownload.onclick = () => {
      const blob = new Blob([xml], { type: "application/gpx+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${route.id}.gpx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast(`已生成 ${route.id}.gpx（示意轨迹）`);
    };
  }
  if (!gpxDialog.open) gpxDialog.showModal();
};

document.querySelectorAll<HTMLButtonElement>("[data-gpx-open]").forEach((button) => {
  button.addEventListener("click", () => openGpx(button.dataset.gpxOpen ?? ""));
});

document.querySelectorAll<HTMLButtonElement>("[data-gpx-close]").forEach((button) => {
  button.addEventListener("click", () => gpxDialog?.close());
});

gpxDialog?.addEventListener("click", (event) => {
  if (event.target === gpxDialog) gpxDialog.close();
});

gpxCopy?.addEventListener("click", async () => {
  if (!activeRoute) return;
  const link = `${window.location.origin}/cycling/#route-${activeRoute.id}`;
  try {
    await navigator.clipboard.writeText(link);
    toast("路线链接已复制");
  } catch {
    toast("复制失败，请手动复制地址栏链接");
  }
});

/* Gallery lightbox --------------------------------------------------------- */
const lightbox = document.getElementById("lightbox-dialog") as HTMLDialogElement | null;
const lbImg = document.getElementById("lightbox-img") as HTMLImageElement | null;
const lbTitle = document.getElementById("lightbox-title");
const lbMeta = document.getElementById("lightbox-meta");
const lbCaption = document.getElementById("lightbox-caption");
let lightboxIndex = 0;

const renderLightbox = () => {
  const item = data.gallery[lightboxIndex];
  if (!item || !lbImg) return;
  lbImg.src = item.image;
  lbImg.alt = `${item.location} · ${item.title}（概念插画）`;
  if (lbTitle) lbTitle.textContent = `${item.title} / ${item.en}`;
  if (lbMeta) lbMeta.textContent = `${item.location} · ${item.time}`;
  if (lbCaption) lbCaption.textContent = item.caption;
};

const openLightbox = (index: number) => {
  if (!lightbox || !data.gallery.length) return;
  lightboxIndex = (index + data.gallery.length) % data.gallery.length;
  renderLightbox();
  if (!lightbox.open) lightbox.showModal();
};

document.querySelectorAll<HTMLButtonElement>("[data-lightbox]").forEach((button) => {
  button.addEventListener("click", () => openLightbox(Number(button.dataset.lightbox ?? 0)));
});

document.querySelectorAll<HTMLButtonElement>("[data-lightbox-close]").forEach((button) => {
  button.addEventListener("click", () => lightbox?.close());
});

document.querySelector<HTMLButtonElement>("[data-lightbox-prev]")?.addEventListener("click", () => openLightbox(lightboxIndex - 1));
document.querySelector<HTMLButtonElement>("[data-lightbox-next]")?.addEventListener("click", () => openLightbox(lightboxIndex + 1));

lightbox?.addEventListener("click", (event) => {
  if (event.target === lightbox) lightbox.close();
});

window.addEventListener("keydown", (event) => {
  if (!lightbox?.open) return;
  if (event.key === "ArrowLeft") openLightbox(lightboxIndex - 1);
  if (event.key === "ArrowRight") openLightbox(lightboxIndex + 1);
});

export {};
