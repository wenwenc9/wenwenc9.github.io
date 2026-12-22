# 稳稳C9 的博客

记录技术笔记、深圳骑行、日常折腾，以及几个可以直接动手玩的互动示例。

- 线上地址：<https://wenwenc9.github.io/>
- 源码仓库：<https://github.com/wenwenc9/wenwenc9.github.io>
- 旧版（Hugo + PaperMod）保留在 `backup/hugo-papermod` 分支，`main` 使用 Astro 7 静态站点。

> 说明：站内简历、项目页面、部分骑行路线与配图目前是示例或示意内容，不代表真实履历、实测数据或实拍照片；互动页面中的 RAG、JEPA 与 ComfyUI 均为前端演示，不调用真实大模型或本地服务。

![稳稳C9 的博客分享封面](public/og-cover.jpg)

## 页面

| 路由 | 内容 |
| --- | --- |
| `/` | 博客首页：简短介绍、最新文章、互动示例与骑行入口 |
| `/blog/`、`/blog/<slug>/` | 4 篇文章，支持分类筛选、关键词过滤、阅读进度、目录高亮与复制链接 |
| `/lab/` | JEPA 遮挡小实验（12×12 教学示意）与 ComfyUI 节点工作台（节点拖拽、连线、预设与确定性示意出图） |
| `/cycling/` | 6 条深圳骑行路线整理（示例内容）：地图、难度筛选、GPX 示意下载与概念插画 |
| `/ask/` | RAG 简历问答（示例）：在浏览器里做本地检索，回答带可点击来源，支持拒答 |
| `/work/`、`/work/<slug>/` | 6 个示例简历/项目页面：RAG 问答、Agentic RAG、JEPA、ComfyUI、深圳骑行、Astro 改造 |
| `/archify/` | 3 张由 Archify 生成并导出的交互式架构图 |
| `/about/` | 简短的博客说明与 GitHub 联系方式 |
| `/search-index.json`、`/rss.xml`、`/sitemap-index.xml` | 全站搜索索引、RSS 与站点地图 |

## 特性

- **纯静态、零后端**：Astro 构建为 HTML/CSS/JS，部署到 GitHub Pages，无数据库与常驻服务。
- **简洁的博客版式**：暖纸底色、墨绿正文、少量亮色点缀，衬线中文标题 + 等宽元信息，支持亮/暗主题、响应式布局与移动端导航。
- **本地搜索（⌘K / Ctrl+K）**：构建时生成 `/search-index.json`，支持键盘上下选择与回车跳转。
- **几个互动示例**：JEPA 遮挡小实验与 ComfyUI 节点工作台都在浏览器内运行，包含重置、日志、键盘/指针交互与示意说明。
- **本地 RAG 演示**：`/ask/` 使用内置示例知识库与确定性检索/模板回答，**不调用任何 LLM API**，无需密钥，也不会上传提问。
- **离线字体**：通过 `@fontsource-variable/*` 本地打包，不请求 Google Fonts。
- **推送即发布**：推送到 `main` 后由 GitHub Actions 自动构建并部署。

## 技术栈

| 组件 | 说明 |
| --- | --- |
| [Astro](https://astro.build/) | `7.5.3` 静态站点生成；内容集合 |
| Node.js | 建议 `24.x`（CI 使用 Node 24，`npm ci` 安装锁定依赖） |
| `@astrojs/mdx`、`@astrojs/sitemap`、`@astrojs/rss` | MDX、站点地图、RSS |
| `@fontsource-variable/*` | Space Grotesk、Noto Sans SC、Noto Serif SC、JetBrains Mono |
| Archify | 交互式架构图，当前产物由 **3.3.0** 导出（3.4.0 更新提示见下文） |
| GitHub Pages + Actions | `actions/checkout@v7`、`setup-node@v6`、`upload-pages-artifact@v5`、`deploy-pages@v5` |

## 快速开始

要求：Node.js 20+（推荐 24）、npm、Git。

```powershell
npm install
npm run dev          # 本地开发：http://localhost:4321/
npm run build        # astro check + astro build，输出到 dist/
npm run preview      # 预览构建产物：http://localhost:4321/
```

新建一篇草稿：

```powershell
npm run new -- --title "第一次给开源项目提 PR" --slug first-pr --category "开源" --tags "开源,复盘"
```

脚本会在 `src/content/blog/first-pr.md` 生成带完整 frontmatter 的草稿（`draft: true`，默认封面 `/covers/agentic-rag.jpg`）；同名文件不会被覆盖。改完把 `draft` 改为 `false`，再执行 `npm run build` 检查并提交。

## 内容维护

### 博客文章

文章位于 `src/content/blog/*.md`，frontmatter 字段由 `src/content.config.ts` 约束：

```yaml
---
title: "文章标题"
description: "用于列表与分享的摘要"
pubDate: 2026-12-20
updatedDate: 2026-12-22      # 可选
category: "技术笔记"
tags: ["RAG", "Agent"]
cover: "/covers/agentic-rag.jpg"
featured: false
readingTime: "8 分钟"
draft: false
---
```

- `draft: true` 的文章不会进入构建后的列表、RSS 与搜索索引。
- 封面图放在 `public/covers/`，路径写 `/covers/<name>.jpg`。
- 文章目录由 `h2/h3` 标题自动生成；代码块自动带「复制代码」按钮。

### 示例页面与知识库

- 示例简历/项目：`src/content/projects/*.md`（title、subtitle、description、year、role、category、tags、cover、accent、order、status、demo、metrics）。
- RAG 问答示例知识库：`src/data/knowledge.ts`。修改简介、示例项目要点、文章摘要或问答文案都在这里；检索在 `src/scripts/ask-wen.ts` 内完成。
- 全站搜索索引：`src/pages/search-index.json.ts`，会聚合知识库、文章、示例页面和固定页面入口。
- 骑行路线数据：`src/data/cycling.ts`（距离、耗时、难度、起终点、亮点、注意事项等）；页面与 GPX 示意下载共用这份数据。替换成真实路线前请核对官方信息。
- 全站名称、导航与链接：`src/data/site.ts`。

### 图片与视觉资产

- 站点图标、`public/og-cover.jpg`、文章封面和骑行画廊图由 `scripts/generate-art.py` 用 Pillow + NumPy 程序化生成（`python scripts/generate-art.py`，需要 Python 3、Pillow、NumPy；字体路径见脚本顶部，Windows 默认使用微软雅黑/等宽字体）。
- **画廊图片是概念插画，不是实拍照片**；页面已用文字标注。若要换成自己的照片，直接替换 `public/gallery/` 中的同名文件，并同步更新 `src/data/cycling.ts` 中的 `image`、`imageAlt`。
- **微信二维码是占位图**（`public/media/wechat-qr.svg`），页脚与关于页均标注「占位 · 请替换」。如需展示，请换成自己的二维码图片并同步更新 `src/components/Footer.astro` 与 `src/pages/about.astro`。
- 如需重新生成分享封面/图标，可修改脚本中的配色与尺寸后重新运行；`public/brand/` 中的 `favicon-16x16.png`、`favicon-32x32.png`、`favicon.ico`、`apple-touch-icon.png`、`icon-192.png`、`icon-512.png` 与 `public/site.webmanifest` 需保持一致。

## 互动页面与 RAG 说明

- **JEPA 遮挡小实验**：纯前端教学示意，网格 12×12，模拟块状/随机遮挡、上下文比例、目标块数量与「示意损失」，**不是 I-JEPA 模型训练或推理**。
- **ComfyUI 节点工作台**：可添加/删除节点、拖动摆放、连接端口、调整 steps/cfg/denoise/seed/sampler、切换预设；点击「运行」后用 Canvas 生成确定性的**示意画作**，可导出 PNG。**不会连接本地或远程 ComfyUI**。
- **RAG 简历问答（示例）**：在浏览器内完成中文二元组 + 英文词元检索、字段加权、查询增强与模板化回答；页面上的文档数/片段数/推荐问题/0 API 等均为本地演示指标。**不是大模型生成，也没有向量数据库**。需要真实 LLM 时，可在保留来源引用 UI 的前提下把 `retrieve()` 后的回答生成替换为服务端接口。
- **骑行路线**：路线数据为示例整理，出发前请以官方公告、天气与现场交通管制为准；GPX 文件由路线文字示意生成，**不是实测 GPS 轨迹**，仅用于演示下载交互。

## Archify 架构图

`/archify/` 展示三张由 Archify 生成并导出的交互式架构图：

| 文件 | 来源项目 |
| --- | --- |
| `public/archify/agentic-rag.html` | `.archify/architecture-agentic-rag-20261222-170820` |
| `public/archify/rag-resume.html` | `.archify/workflow-rag-resume-20261222-170825` |
| `public/archify/hugo-to-astro.html` | `.archify/workflow-hugo-to-astro-20261222-170830` |

> **Archify 更新提示**：本机技能包检测到 `archify 3.3.0 → 3.4.0` 可用，本次未自动升级；如后续更新 Archify，重新导出图表并替换 `public/archify/*.html` 即可，页面通过 `src/pages/archify.astro` 中的 iframe 引用。

## 目录结构

```text
.
├── .github/
│   ├── workflows/deploy.yml       # Astro 构建并部署到 GitHub Pages
│   └── dependabot.yml             # 每月检查 npm 与 Actions 更新
├── .archify/                      # Archify 原始导出目录（保留用于复现）
├── public/
│   ├── archify/                   # 3 张交互式架构图 HTML
│   ├── brand/                     # favicon、Apple/Android 图标
│   ├── covers/                    # 文章与示例页面封面（概念视觉）
│   ├── gallery/                   # 骑行画廊概念插画
│   ├── media/wechat-qr.svg        # 微信二维码占位
│   ├── og-cover.jpg               # 社交分享封面
│   └── site.webmanifest
├── scripts/
│   ├── generate-art.py            # 程序化生成封面/画廊/图标（可选）
│   └── new-post.mjs               # npm run new 使用的草稿生成脚本
├── src/
│   ├── components/                # Header、Footer、PostCard、ProjectCard、CommandPalette
│   ├── content/blog/              # 4 篇 Markdown 文章
│   ├── content/projects/          # 6 个示例页面
│   ├── data/                      # site.ts / knowledge.ts / cycling.ts
│   ├── layouts/                   # BaseLayout、BlogPostLayout
│   ├── lib/                       # 内容与工具函数
│   ├── pages/                     # 页面、RSS、搜索索引
│   ├── scripts/                   # site / blog-filter / article / ask / lab / cycling 交互
│   ├── styles/                    # global.css、pages.css、labs.css
│   └── content.config.ts          # 内容集合 schema
├── astro.config.mjs
├── package.json
├── package-lock.json
└── README.md
```

以下内容属于生成物或本机工具，**不会提交**：`node_modules/`、`dist/`、`.astro/`、`.tools/`（本地验证脚本与截图目录）、`*.log`、`.env*`。

## 发布流程

工作流位于 `.github/workflows/deploy.yml`：

1. 推送到 `main`（或在 Actions 页面手动 `workflow_dispatch`）。
2. **build**：`npm ci` → `npm run build`（含 `astro check`）→ 上传 `dist/` 为 Pages artifact。
3. **deploy**：使用 `actions/deploy-pages@v5` 发布到 `github-pages` 环境，线上地址 <https://wenwenc9.github.io/>。

仓库 Pages 的构建类型已在 API 中配置为 `workflow`（GitHub Actions）。若之后改回分支部署，工作流将无法更新站点。工作流权限为 `contents: read`、`pages: write`、`id-token: write`。

## 常见问题

**端口 4321 被占用？**

`npm run dev -- --port 4322` 或 `npm run preview -- --port 4322`。

**`npm run build` 报内容集合校验错误？**

检查 frontmatter 是否缺少 `title`、`description`、`pubDate`、`category`、`cover`、`readingTime` 等必填字段，或 `draft` 类型不是布尔值；`astro check` 会给出具体文件与字段。

**搜索没有结果或结果偏旧？**

搜索索引在构建时生成，先重新运行 `npm run dev` / `npm run build` 并刷新；如果新增了文章但没出现在列表，确认 `draft: false`。RAG 问答示例回答来自 `src/data/knowledge.ts`，需要手动补充知识条目。

**本地预览与线上样式不一致？**

先运行 `npm run build && npm run preview` 检查生产构建；线上需等 Actions 的 build + deploy 两步都完成（约 1–2 分钟）。若浏览器缓存旧样式，强制刷新一次。

**如何修改页面文案或配色？**

- 颜色、字体、间距变量：`src/styles/global.css` 顶部 `:root` 与 `[data-theme="dark"]`。
- 首页文案与文章/互动展示：`src/pages/index.astro`。
- 各页面专属样式：`src/styles/pages.css`、`src/styles/labs.css`。
- 全站名称、导航、社交链接：`src/data/site.ts` 与 `src/components/Header.astro`、`src/components/Footer.astro`。

## 许可与致谢

- 站点代码与原创内容：稳稳C9。
- 交互图由 Archify 生成；字体来自 Fontsource（SIL Open Font License）。
- 旧版主题 [PaperMod](https://github.com/adityatelange/hugo-PaperMod)（MIT）与 [Hugo](https://gohugo.io/) 保留在 `backup/hugo-papermod` 分支供参考。
