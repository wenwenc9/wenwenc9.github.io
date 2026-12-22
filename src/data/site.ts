export const SITE = {
  name: "稳稳C9",
  handle: "@wenwenc9",
  brandMark: "W",
  brandSub: "Field Notes & AI Lab",
  title: "稳稳C9 · 把想法做成会呼吸的界面",
  description:
    "稳稳C9 的个人实验室：RAG 简历与案例检索、JEPA 世界模型笔记、ComfyUI 工作台、深圳骑行地图，以及持续生长的作品档案。",
  url: "https://wenwenc9.github.io",
  github: "https://github.com/wenwenc9",
  repo: "https://github.com/wenwenc9/wenwenc9.github.io",
  locale: "zh-CN",
  keywords: ["稳稳C9", "wenwenc9", "RAG", "JEPA", "ComfyUI", "深圳骑行", "个人博客", "AI 实验室"],
} as const;

export const NAV = [
  { label: "首页", href: "/", key: "home" },
  { label: "作品", href: "/work/", key: "work" },
  { label: "文章", href: "/blog/", key: "blog" },
  { label: "骑行", href: "/cycling/", key: "cycling" },
  { label: "实验室", href: "/lab/", key: "lab" },
  { label: "关于", href: "/about/", key: "about" },
] as const;

export type NavKey = (typeof NAV)[number]["key"];
