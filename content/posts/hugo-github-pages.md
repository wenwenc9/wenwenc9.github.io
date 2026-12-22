---
title: "用 Hugo + GitHub Actions 搭一个自动发布的博客"
date: 2026-12-18T20:30:00+08:00
draft: false
slug: "hugo-github-pages"
summary: "从 Markdown 到上线：记录这个博客的目录结构、发布流水线，以及日常写作的几条命令。"
description: "介绍本站如何用 Hugo 生成静态页面、用 PaperMod 作为主题，并通过 GitHub Actions 自动部署到 GitHub Pages。"
tags:
  - "Hugo"
  - "GitHub Pages"
  - "教程"
ShowToc: true
TocOpen: false
---

这篇文章记录这个博客本身是怎么搭起来的。如果你也想拥有一个不用操心服务器、写 Markdown 就能发布的地方，这套方案可以直接抄作业。

## 为什么是 Hugo

做个人博客，可选的东西很多：Jekyll、Hexo、Hugo、Astro……最后选 Hugo，主要因为它足够省心：

- **一个可执行文件就能跑。** 不需要装 Ruby 或者维护一堆 Node 依赖，下载、解压、运行，三步完成本地预览。
- **构建很快。** 改完 Markdown 保存，浏览器里立刻能看到结果。
- **静态产物。** 生成的只是 HTML、CSS 和少量 JavaScript，交给 GitHub Pages 托管，免费、稳定、强制 HTTPS。
- **主题成熟。** 我选了 [PaperMod](https://github.com/adityatelange/hugo-PaperMod)，文章列表、归档、标签、搜索、目录、深色模式都是现成的。

## 发布流水线长什么样

整个流程只有一条线：

1. 我在本地写 Markdown。
2. 执行 `git push` 推送到 `main` 分支。
3. GitHub Actions 自动运行：安装 Hugo → 构建静态站点 → 上传产物。
4. GitHub Pages 把新版本发布到 `https://wenwenc9.github.io/`。

整个过程不需要把生成后的 `public/` 目录提交进仓库，仓库里只保留源码和内容，历史记录干净很多。

## 仓库里有什么

```text
.
├── archetypes/          # 新文章模板
├── assets/              # 品牌图标、自定义 CSS
├── content/
│   ├── posts/           # 文章都在这里（Markdown）
│   ├── about.md         # 关于页
│   ├── archives.md      # 归档页
│   └── search.md        # 搜索页
├── scripts/             # 本地预览、新建文章等 PowerShell 脚本
├── static/              # favicon、分享图等原样复制的文件
├── themes/PaperMod/     # 内置的 PaperMod 主题源码
├── hugo.toml            # 全站配置
├── preview.cmd          # 双击或命令行启动本地预览
├── new-post.cmd         # 新建一篇文章草稿
├── setup.cmd            # 首次使用：下载并校验 Hugo
└── .github/workflows/   # GitHub Actions 工作流
```

把主题源码直接放进仓库，是为了避免子模块在部署时同步失败；Workflow 里固定了 Hugo 版本，也能保证本地和线上的构建结果一致。

## 日常写作：三条命令

**新建文章**：

```bat
.\new-post.cmd -Title "第一次给开源项目提 PR" -Slug "first-pr" -Tags "开源,复盘"
```

脚本会在 `content/posts/` 下生成带 front matter 的草稿，默认 `draft: true`，写完记得改成 `false`。

**本地预览**：

```bat
.\preview.cmd
```

浏览器打开 <http://127.0.0.1:1313/>。预览模式会包含草稿，改文件后页面自动更新。这些 `.cmd` 入口只对当次进程放行 PowerShell 脚本，不会修改系统的执行策略。

**发布**：

```bat
git add .
git commit -m "post: 新增文章"
git push
```

推送后去 GitHub 仓库的 **Actions** 页看一眼，绿色的勾出现，文章就上线了。

## 一篇文章长什么样

文章头部是一段 YAML 格式的 front matter，用来告诉 Hugo 标题、日期、摘要和标签：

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

正文就是普通的 Markdown。Hugo 会根据二级、三级标题自动生成目录，「标签」页也会根据 front matter 里的 `tags` 自动汇总。

## 几个容易踩的点

- **`baseURL` 要带结尾斜杠。** 配置里写的是 `https://wenwenc9.github.io/`，Workflow 构建时会用 Pages 输出的地址覆盖。
- **Pages 的 Source 要选 GitHub Actions。** 如果还是旧版的 “Deploy from a branch”，工作流不会生效。只需要在仓库的 **Settings → Pages → Build and deployment** 里切换一次。
- **不要提交 `public/`。** 它是生成产物，已经被 `.gitignore` 忽略。
- **不要在网页上直接改 `themes/PaperMod`。** 升级主题时直接替换整个目录即可，自己的样式放在 `assets/css/extended/`。

## 写在最后

工具搭好只是开始，真正重要的是接下来一篇一篇地写。如果你也在犹豫要不要建自己的博客，我的建议是：先发第一篇，剩下的边写边改。
