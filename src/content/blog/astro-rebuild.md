---
title: "把博客重做成一个交互实验室"
description: "Hugo 很快，PaperMod 也很稳，但我还是把刚上线的博客推倒重来了。为什么选 Astro 7、设计系统怎么搭、交互岛屿如何按需加载。"
pubDate: 2026-12-22
category: "造物笔记"
tags: ["Astro", "博客", "设计", "重构", "GitHub Pages"]
cover: "/covers/astro-rebuild.jpg"
featured: false
readingTime: "6 分钟"
draft: false
---

几天前，这个博客还是 Hugo + PaperMod：深色导航、文章列表、标签归档，十分钟就能写完一篇 Markdown。它没有做错什么，只是当我关掉页面时，心里没有留下任何东西。

问题不在主题。**换主题只能换皮，不能换「这个站能做什么」。** 我想要的是一个能直接动手的个人实验室：访客可以用 RAG 检索我的简历，可以拖动 JEPA 的遮挡块看表征如何被预测，可以在地图上筛深圳骑行路线，还能在浏览器里搭一个 ComfyUI 节点工作流。这些都不是一个 Markdown 主题能承载的。

## 为什么是 Astro 7

我需要的是一块「内容站」和「应用」之间的中间地带：

- **内容优先**：文章用 Markdown / MDX 写，有 RSS、sitemap、内容集合校验；
- **默认零 JS**：文章页不该为了渲染一个标题加载几百 KB 的框架代码；
- **按需交互**：首页动画、RAG 检索、骑行筛选、实验室，每个模块只在需要时加载自己的脚本；
- **组件化**：页头、页脚、文章卡、项目卡可以复用，设计系统能长在代码里。

Astro 恰好满足这四点。内容集合用 `glob` loader 管理文章与项目，Zod 校验 frontmatter；交互部分不需要把整个页面变成 SPA，而是用原生 TypeScript 编写独立脚本，在对应组件里引入。

## 设计系统：暖纸色 + 实验室

视觉上我给自己定了三条规则：

1. **像一本印刷物**：暖纸色背景、墨黑正文、衬线中文标题，和纸张噪点；
2. **像一间实验室**：荧光青柠、珊瑚橙、钴蓝作为信号色，只在关键动作与数据上出现；
3. **不靠图片堆砌**：用网格、数字、等宽字体标签与留白建立秩序，卡片和动效都保持克制。

整套视觉由 CSS 变量驱动：`--bg`、`--ink`、`--lime`、`--coral`、`--cobalt`、`--line`、`--radius` 等，在 `[data-theme="dark"]` 下整体切换。字体选用 Space Grotesk（英文标题与数字）、Noto Sans SC / Noto Serif SC（中文）与 JetBrains Mono（标签与数据），全部通过 `@fontsource-variable` 本地打包，不依赖 Google Fonts。

## 页面结构

- **首页**：大字宣言、实时深圳时间、四个可交互项目入口、最新文章、骑行掠影；
- **/ask/**：纯前端 RAG 简历助手，检索、打分、引用与拒答都在浏览器内完成；
- **/lab/**：JEPA 遮挡预测演示与 ComfyUI 节点工作台；
- **/cycling/**：6 条路线筛选、详情、骑行手记与安全提示；
- **/work/** 与作品详情：每个项目的背景、方案、指标与演示入口；
- **/blog/**：文章列表、关键词与分类筛选、阅读进度与代码高亮；
- **/about/**：能力地图、时间线、工具栈与联系方式。

## 部署与性能

构建产物是纯静态的 `dist/`，由 GitHub Actions 在每次 push 到 `main` 时执行 `npm ci && npm run build`，再上传并部署到 GitHub Pages。没有服务器、没有数据库，也没有运行时 API 依赖——所有交互都是客户端脚本，连 RAG 演示的检索也是在浏览器里实时计算的。

重构当然比换主题贵得多。但当一个博客本身就能证明你会做什么时，它就不再只是简历上的一行链接。

> 代码在 [GitHub](https://github.com/wenwenc9/wenwenc9.github.io)，欢迎 Fork 或提 Issue。

