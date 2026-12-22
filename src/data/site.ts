export const SITE = {
  name: "稳稳C9",
  handle: "@wenwenc9",
  brandMark: "W",
  brandSub: "记录与随想",
  title: "稳稳C9 的博客",
  description:
    "稳稳C9 的个人博客：记录技术笔记、深圳骑行路线、一些折腾，以及几个可以直接动手玩的互动示例。",
  url: "https://wenwenc9.github.io",
  github: "https://github.com/wenwenc9",
  repo: "https://github.com/wenwenc9/wenwenc9.github.io",
  locale: "zh-CN",
  keywords: ["稳稳C9", "wenwenc9", "个人博客", "技术笔记", "深圳骑行", "RAG", "JEPA", "ComfyUI"],
} as const;

export const NAV = [
  { label: "首页", href: "/", key: "home" },
  { label: "文章", href: "/blog/", key: "blog" },
  { label: "骑行", href: "/cycling/", key: "cycling" },
  { label: "互动", href: "/lab/", key: "lab" },
  { label: "简历", href: "/work/", key: "work" },
  { label: "关于", href: "/about/", key: "about" },
] as const;

export type NavKey = (typeof NAV)[number]["key"];
