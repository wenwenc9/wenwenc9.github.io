---
title: "博客改造记"
subtitle: "从 Hugo PaperMod 到 Astro 交互实验室"
description: "一次不将就的重构：为什么推倒刚上线的博客、Astro 7 的取舍、自研设计系统与 GitHub Pages 部署链路。"
year: "2026"
role: "设计 · 全栈实现 · 部署"
category: "设计工程"
tags: ["Astro", "TypeScript", "设计系统", "GitHub Pages"]
cover: "/covers/astro-rebuild.jpg"
accent: "coral"
order: 6
status: "已上线"
demo:
  label: "阅读改造复盘"
  href: "/blog/astro-rebuild/"
metrics:
  - value: "Astro 7"
    label: "静态站点框架"
  - value: "100%"
    label: "静态输出"
  - value: "2"
    label: "主题（亮 / 暗）"
---

## 起点

最初的博客是 Hugo + PaperMod：快、稳、Markdown 友好。但「好看」只停留在换主题，无法承载 RAG 检索、JEPA 实验室、ComfyUI 工作台与骑行地图这些需要动手玩的东西。

## 改造目标

- 内容页保持零 JS 负担，交互模块按需加载；
- 用一套自研设计系统串起首页、文章、作品与实验室；
- 全站静态输出，可部署在 GitHub Pages，不依赖服务器与数据库；
- 每个「作品」都能在站内直接体验，而不只是截图。

## 结果

站点用 Astro 7 构建：内容集合管理文章与项目，原生 TypeScript 驱动交互，本地字体打包，自研 CSS 设计系统支持亮 / 暗主题与响应式。GitHub Actions 在每次 push 到 `main` 时自动构建并部署。

## 复盘文章

完整故事见 [《把博客重做成一个交互实验室》](/blog/astro-rebuild/)。

