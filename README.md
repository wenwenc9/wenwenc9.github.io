# 稳稳C9 的博客

> 记录技术实践与学习笔记，也收藏一些认真生活的片段。慢慢来，比较快。

基于 **Hugo + PaperMod + GitHub Actions** 的个人博客，托管在 GitHub Pages：<https://wenwenc9.github.io/>

![稳稳C9 的博客](static/images/og-cover.png)

## 特性

- **纯静态、构建快**：Hugo 生成 HTML/CSS/JS，无需服务器与数据库。
- **PaperMod 主题**：文章列表、归档、标签、搜索、目录、上下篇、RSS 与深浅色模式开箱即用。
- **专属外观**：青绿色系品牌图标、favicon、分享封面与自定义样式，支持桌面与手机。
- **本地全文搜索**：基于构建时生成的 `index.json`，不依赖第三方服务。
- **推送即发布**：推送到 `main` 后由 GitHub Actions 自动构建并部署到 GitHub Pages。
- **可维护**：主题源码内置在仓库，样式集中在独立 CSS；工作流依赖由 Dependabot 每月检查更新。

## 技术栈

| 组件 | 版本 / 说明 |
| --- | --- |
| [Hugo](https://gohugo.io/) | extended v0.172.4（本地与 CI 固定同一版本） |
| [PaperMod](https://github.com/adityatelange/hugo-PaperMod) | 固定提交 `2ede2cd`（2026-12-20），源码位于 `themes/PaperMod/` |
| GitHub Pages | 由 GitHub Actions 部署，HTTPS |
| 脚本 | Windows PowerShell 5.1+ / PowerShell 7（根目录提供 `.cmd` 快捷入口） |
| 图片生成 | Python 3 + Pillow（仅重新生成品牌图时需要） |

## 快速开始

在仓库根目录打开 PowerShell 或终端（Windows）：

```bat
:: 1. 首次使用：下载并校验 Hugo 到 .tools\（已存在会自动跳过）
.\setup.cmd

:: 2. 启动本地预览（默认 http://127.0.0.1:1313/，包含草稿，保存自动刷新）
.\preview.cmd

:: 3. 新建一篇文章草稿
.\new-post.cmd -Title "第一次给开源项目提 PR" -Slug "first-pr" -Tags "开源,复盘"

:: 4. 推送到 GitHub，等待 Actions 自动部署
git add .
git commit -m "post: 第一次给开源项目提 PR"
git push
```

根目录的 `.cmd` 只对当次进程使用 `-ExecutionPolicy Bypass` 运行脚本，不会修改系统执行策略。

### 脚本参数

| 脚本 | 参数 | 说明 |
| --- | --- | --- |
| `setup.cmd` | `-Version 0.172.4` | 下载官方 Windows amd64 压缩包，按官方校验文件核对 SHA256 后解压到 `.tools/hugo/<version>/` |
| `preview.cmd` | `-Port 1313`、`-Bind 127.0.0.1` | 启动 `hugo server --buildDrafts`；缓存放在 `.tools/hugo-cache`，避免临时目录权限问题 |
| `new-post.cmd` | `-Title`（必填）、`-Slug`、`-Tags "Git,效率"`、`-Date "2026-12-22 09:00"`、`-Force` | 在 `content/posts/` 生成 `draft: true` 的文章；同名文件默认不覆盖，`-Force` 才覆盖 |
| `scripts/generate_brand_assets.py` | 无 | 用 Python + Pillow 重新生成 favicon、Apple 图标与 `static/images/og-cover.png` |

> 也可以直接运行 PowerShell 脚本：`.\scripts\preview.ps1`。若系统禁止执行未签名脚本，请改用 `.cmd` 入口，或执行 `powershell -ExecutionPolicy Bypass -File .\scripts\preview.ps1`。
>
> `new-post.ps1` 会优先用英文标题生成 slug；中文标题请通过 `-Slug` 指定英文短名。不指定时使用 `post-年月日-时分`。

## 目录结构

```text
.
├── .github/
│   ├── workflows/hugo.yaml      # 构建并部署到 GitHub Pages
│   └── dependabot.yml           # 每月检查 Actions 更新
├── archetypes/posts.md          # hugo new 模板
├── assets/
│   ├── brand/logo.svg           # 站点 Logo
│   └── css/extended/custom.css  # 全部自定义样式（不修改主题源码）
├── content/
│   ├── posts/                   # 文章（Markdown）
│   │   ├── _index.md            # 文章列表页标题与描述
│   │   ├── hello-world.md
│   │   ├── hugo-github-pages.md
│   │   └── markdown-writing-guide.md
│   ├── tags/_index.md           # 标签页中文标题
│   ├── about.md                 # 关于页
│   ├── archives.md              # 归档页
│   └── search.md                # 搜索页
├── scripts/
│   ├── setup.ps1                # 安装/校验本地 Hugo
│   ├── preview.ps1              # 本地预览
│   ├── new-post.ps1             # 新建草稿
│   └── generate_brand_assets.py # 生成品牌图片
├── static/
│   ├── favicon.ico              # 16/24/32/48/64 多尺寸
│   ├── favicon-16x16.png
│   ├── favicon-32x32.png
│   ├── apple-touch-icon.png
│   └── images/og-cover.png      # 1200×630 分享封面
├── themes/PaperMod/             # 内置主题源码（非 submodule）
├── hugo.toml                    # 全站配置
├── preview.cmd                  # 本地预览入口
├── new-post.cmd                 # 新建文章入口
├── setup.cmd                    # 安装 Hugo 入口
└── README.md
```

以下内容属于生成物或本机工具，**不会提交**：`public/`、`resources/`、`.tools/`、`.hugo_build.lock`。

## 写作指南

在 `content/posts/` 新建 `<slug>.md`，或使用 `.\new-post.cmd` 生成草稿。头部使用 YAML front matter：

```yaml
---
title: "文章标题"
date: 2026-12-20T10:00:00+08:00
draft: false
slug: "my-post"
summary: "显示在文章卡片上的一句话摘要。"
description: "用于搜索引擎和分享卡片的描述。"
tags:
  - "随笔"
ShowToc: true
TocOpen: false
---
```

- `draft: true` 的文章只在本地预览出现；`draft: false` 才会进入构建与搜索索引。
- `summary` 展示在列表卡片上；`description` 用于 `<meta name="description">`。
- `tags` 会自动汇总到「标签」页；每篇文章至少写一个标签。
- 标题从 `##` 开始；`ShowToc: true` 会生成文首可折叠目录。
- 文章按日期倒序显示；修改后本地保存即可实时刷新。
- 站点范围的其他页面（关于、归档、搜索、标签）按需在 `content/` 下编辑。

### 插入图片

单篇文章需要配图时，推荐使用页面包（Page Bundle）：把 `content/posts/my-post.md` 改成目录 `content/posts/my-post/index.md`，图片放在同目录，正文中直接引用：

```markdown
![图片说明](cover.png)
```

这样图片会随文章一起迁移，也方便以后换成图床或 CDN。

## 配置说明

全站配置集中在 `hugo.toml`：

| 位置 | 作用 |
| --- | --- |
| `baseURL`、`title`、`locale`、`params.description` | 站点地址、名称、语言（`zh-CN`）与描述 |
| `[[menu.main]]` | 顶部导航（文章 / 归档 / 标签 / 关于 / 搜索） |
| `[params]` | PaperMod 功能开关：深浅色、目录、字数、阅读时间、代码复制、上下篇等 |
| `[params.homeInfoParams]` | 首页欢迎卡片标题与文案 |
| `[params.label]`、`[params.assets]` | 顶部 Logo 与 favicon / Apple 图标 |
| `[params.footer]` | 页脚文案 |
| `[params.socialIcons]` | 首页社交图标（GitHub 与 RSS） |
| `[params.search]` | 本地搜索的返回条数、索引字段、模糊匹配等 |

个性化常用入口：

1. **改首页文案**：`hugo.toml` → `[params.homeInfoParams]`。
2. **改关于页**：`content/about.md`（已设置 `searchHidden: true`，不会出现在搜索与归档中）。
3. **改外观**：`assets/css/extended/custom.css`（主题升级不会覆盖）。
4. **改 Logo 与分享图**：编辑 `scripts/generate_brand_assets.py` 后运行 `python scripts/generate_brand_assets.py`；Logo 本体在 `assets/brand/logo.svg`。
5. **自定义域名**：在 `static/` 放入 `CNAME`，修改 `hugo.toml` 的 `baseURL`，并在 GitHub 仓库 Pages 设置中填写域名。

> 不要直接修改 `themes/PaperMod/` 里的文件，升级主题时整个目录会被替换。

## 发布流程

工作流位于 `.github/workflows/hugo.yaml`：

1. 推送到 `main`（或在 Actions 页手动 `workflow_dispatch`）。
2. **build**：检出代码 → 安装 Hugo extended 0.172.4 → `actions/configure-pages` 获取 Pages 地址 → `hugo --gc --minify` 生成 `public/` → 上传 Pages artifact。
3. **deploy**：使用 `actions/deploy-pages` 发布到 `github-pages` 环境，地址 <https://wenwenc9.github.io/>。

首次启用时，仓库需要完成一次设置：**Settings → Pages → Build and deployment → Source 选择 GitHub Actions**（不再使用 “Deploy from a branch”）。之后每次 `git push` 即可自动发布。

仓库已在 Pages API 中配置为 `workflow` 构建类型；如果之后改回分支部署，工作流将无法更新站点。

## 更新与维护

- **更新主题**：从 [PaperMod Releases](https://github.com/adityatelange/hugo-PaperMod/releases) 下载新版本，整体替换 `themes/PaperMod/`；确认 `assets/css/extended/custom.css` 中的变量与选择器仍生效，本地预览后再推送。
- **更新 Hugo**：同时修改 `.github/workflows/hugo.yaml` 中的 `HUGO_VERSION` 与 `scripts/setup.ps1` 的默认 `-Version`，本地运行 `.\setup.cmd` 下载新版本并预览，再提交。
- **更新 Actions**：Dependabot 每月检查 `github-actions` 生态并创建分组 PR；合并前确认工作流仍能通过。
- **重新生成品牌图**：需要 Python 3 和 Pillow，并安装 Windows 中文字体（脚本默认使用微软雅黑）。Linux/macOS 可修改脚本顶部的字体路径。

## 常见问题

**运行 `.ps1` 报“在此系统上禁止运行脚本”**

使用根目录的 `preview.cmd` / `new-post.cmd` / `setup.cmd`，它们只对本次进程放行；或执行 `powershell -ExecutionPolicy Bypass -File .\scripts\preview.ps1`。不建议为此永久关闭系统执行策略。

**`hugo server` 报临时目录没有权限**

使用 `preview.cmd` 启动，脚本会把 `HUGO_CACHEDIR` 指向工作区的 `.tools/hugo-cache`。

**推送后 Actions 报 Pages 相关错误**

确认 **Settings → Pages → Source** 已选择 **GitHub Actions**，且仓库 Settings → Actions → General 允许 Actions 运行。工作流权限已声明 `contents: read`、`pages: write`、`id-token: write`。

**搜索没有结果或结果偏旧**

搜索索引在每次部署时重新生成，先等待 Actions 完成并刷新页面。索引最多取每篇正文前 5000 字符，搜索页最多展示 10 条结果，可在 `hugo.toml` 的 `[params.search]` 调整。

**本地预览能看到草稿，线上看不到**

这是预期行为：`preview.cmd` 带 `--buildDrafts`；线上只构建 `draft: false` 的文章。写完把草稿改为 `false` 再推送。

**修改了配置但样式没变**

Hugo 会缓存处理后的资源。可删除 `.tools/hugo-cache` 与 `resources/` 后重启预览；不要删除 `public/` 之外的源文件。

## 许可与致谢

- 主题：[PaperMod](https://github.com/adityatelange/hugo-PaperMod)，MIT License，版权归原作者所有。
- 静态站点生成器：[Hugo](https://gohugo.io/)，Apache License 2.0。
- 博客文章与品牌图片：稳稳C9。
