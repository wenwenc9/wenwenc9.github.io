import { getCollection, type CollectionEntry } from "astro:content";

export type Post = CollectionEntry<"blog">;
export type Project = CollectionEntry<"projects">;

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function formatDateShort(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}.${m}.${d}`;
}

export async function getPublishedPosts(): Promise<Post[]> {
  const posts = await getCollection("blog", ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export async function getProjects(): Promise<Project[]> {
  const projects = await getCollection("projects");
  return projects.sort((a, b) => a.data.order - b.data.order);
}

export function stripMarkdown(input: string): string {
  return input
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_\-|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function readingMinutes(markdown: string): number {
  const text = stripMarkdown(markdown);
  const cjk = (text.match(/[\u3400-\u9fff]/g) || []).length;
  const words = text.replace(/[\u3400-\u9fff]/g, " ").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(cjk / 300 + words / 200));
}

export const categoryColors: Record<string, { bg: string; fg: string }> = {
  世界模型: { bg: "#dce3ff", fg: "#1f35b8" },
  "AI 工程": { bg: "#ffe0d6", fg: "#a53d1f" },
  工作流: { bg: "#dff5c7", fg: "#336111" },
  城市骑行: { bg: "#d8f1ee", fg: "#0f5c58" },
  造物笔记: { bg: "#f4e7c3", fg: "#6f4a08" },
  设计工程: { bg: "#e9dcff", fg: "#5a2ca0" },
};

export function accentHex(accent: string): string {
  switch (accent) {
    case "lime":
      return "#d6ff63";
    case "cobalt":
      return "#2c4bff";
    case "coral":
      return "#ff6b4a";
    case "sky":
      return "#9bdcff";
    default:
      return "#d6ff63";
  }
}
