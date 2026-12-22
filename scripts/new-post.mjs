#!/usr/bin/env node
/**
 * 新建一篇 Astro 博客草稿。
 * 用法：npm run new -- --title "文章标题" --slug "my-post" --category "随笔" --tags "标签1,标签2"
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const argv = process.argv.slice(2);
const hasFlag = (name) => argv.includes(`--${name}`);
const getArg = (name, fallback = "") => {
  const index = argv.indexOf(`--${name}`);
  if (index === -1) return fallback;
  const value = argv[index + 1];
  return value && !value.startsWith("--") ? value : fallback;
};

if (hasFlag("help") || hasFlag("h")) {
  console.log(`用法：npm run new -- --title "文章标题" [选项]

选项：
  --slug <英文短名>       默认 post-年月日-时分
  --category <分类>       默认「随笔」
  --tags <a,b>            逗号分隔，默认「笔记,随笔」
  --cover <图片路径>      默认 /covers/agentic-rag.jpg
  --description <摘要>    默认使用标题
  --featured              首页精选
  --help                  显示帮助`);
  process.exit(0);
}

const title = getArg("title").trim();
if (!title) {
  console.error("缺少 --title。示例：npm run new -- --title \"第一次给开源项目提 PR\" --slug first-pr --category 开源 --tags 开源,复盘");
  process.exit(1);
}

const now = new Date();
const pad = (n) => String(n).padStart(2, "0");
const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
const rawSlug = getArg("slug", `post-${stamp}`).trim().toLowerCase();
const slug = rawSlug
  .replace(/[^a-z0-9\u4e00-\u9fff-]+/g, "-")
  .replace(/^-+|-+$/g, "")
  .replace(/-{2,}/g, "-");
if (!slug) {
  console.error("slug 不合法：请使用英文字母、数字和连字符。");
  process.exit(1);
}

const tags = getArg("tags", "笔记,随笔")
  .split(/[,，]/)
  .map((tag) => tag.trim())
  .filter(Boolean);
const category = getArg("category", "随笔").trim() || "随笔";
const description = getArg("description", `关于「${title}」的学习笔记与实践记录。`).trim();
const cover = getArg("cover", "/covers/agentic-rag.jpg").trim();
const featured = hasFlag("featured");
const isoDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

const dir = path.resolve(process.cwd(), "src/content/blog");
const file = path.join(dir, `${slug}.md`);
if (fs.existsSync(file)) {
  console.error(`已存在同名文章：${path.relative(process.cwd(), file)}（请更换 --slug，脚本不会覆盖已有文章）`);
  process.exit(1);
}

const frontmatter = [
  "---",
  `title: ${JSON.stringify(title)}`,
  `description: ${JSON.stringify(description)}`,
  `pubDate: ${isoDate}`,
  `category: ${JSON.stringify(category)}`,
  `tags: [${tags.map((tag) => JSON.stringify(tag)).join(", ")}]`,
  `cover: ${JSON.stringify(cover)}`,
  `featured: ${featured}`,
  'readingTime: "5 分钟"',
  "draft: true",
  "---",
  "",
  "> 这是草稿：写完后把 frontmatter 中的 `draft: true` 改成 `draft: false`，再提交发布。",
  "",
  "## 为什么写这篇",
  "",
  "## 正文",
  "",
].join("\n");

fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(file, frontmatter, "utf8");
console.log(`已创建草稿：${path.relative(process.cwd(), file)}`);
console.log("运行 npm run dev 预览，确认后把 draft 改为 false 并推送。");
