import type { APIRoute } from "astro";
import { getPublishedPosts, getProjects, stripMarkdown } from "../lib/utils";
import { knowledgeBase } from "../data/knowledge";

interface SearchItem {
  title: string;
  description: string;
  href: string;
  kind: string;
  group: string;
  keywords: string;
}

export const GET: APIRoute = async () => {
  const [posts, projects] = await Promise.all([getPublishedPosts(), getProjects()]);
  const items: SearchItem[] = [];
  const seen = new Set<string>();

  for (const doc of knowledgeBase) {
    const key = `${doc.href}|${doc.title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const kind = doc.category === "个人" ? "页面" : doc.category;
    items.push({
      title: doc.title,
      description: doc.summary,
      href: doc.href,
      kind,
      group: doc.source,
      keywords: [doc.title, doc.summary, doc.tags.join(" "), doc.points.join(" "), doc.answer].join(" ").toLowerCase(),
    });
  }

  for (const post of posts) {
    const key = `/blog/${post.id}/|${post.data.title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({
      title: post.data.title,
      description: post.data.description,
      href: `/blog/${post.id}/`,
      kind: "文章",
      group: post.data.category,
      keywords: [post.data.title, post.data.description, post.data.category, post.data.tags.join(" "), stripMarkdown(post.body ?? "")].join(" ").toLowerCase(),
    });
  }

  for (const project of projects) {
    const key = `/work/${project.id}/|${project.data.title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({
      title: project.data.title,
      description: project.data.subtitle,
      href: `/work/${project.id}/`,
      kind: "示例",
      group: project.data.category,
      keywords: [project.data.title, project.data.subtitle, project.data.description, project.data.category, project.data.tags.join(" "), project.data.role].join(" ").toLowerCase(),
    });
  }

  const extras: SearchItem[] = [
    {
      title: "JEPA 遮挡小实验",
      description: "在浏览器里体验一个关于上下文与目标块预测的示意实验，曲线为教学模拟。",
      href: "/lab/#jepa",
      kind: "互动",
      group: "PLAY",
      keywords: "jepa i-jepa 世界模型 小实验 预测 表征 上下文 目标块 损失 交互 lab",
    },
    {
      title: "ComfyUI 节点工作台",
      description: "拖拽节点、连接端口、修改提示词与采样参数，生成一张确定性示意画作。",
      href: "/lab/#comfy",
      kind: "互动",
      group: "PLAY",
      keywords: "comfyui 工作流 节点 采样器 提示词 工作台 lab 生图 种子",
    },
    {
      title: "RAG 简历问答（示例）",
      description: "一个纯前端的检索问答示例，回答附带来源引用，知识库没有的内容会拒答。",
      href: "/ask/",
      kind: "互动",
      group: "PLAY",
      keywords: "rag 问答 示例 简历 知识库 提问 联系 关于 稳稳 wenwenc9 ask",
    },
    {
      title: "深圳骑行路线",
      description: "六条深圳骑行路线整理（示例内容）：西丽湖、深圳湾、前海湾、石岩湖、光明环线、盐田半山。",
      href: "/cycling/",
      kind: "骑行",
      group: "CYCLING",
      keywords: "深圳 骑行 路线 地图 gpx 路书 西丽湖 深圳湾 前海 石岩湖 光明 盐田",
    },
    {
      title: "简历与示例",
      description: "浏览示例简历与项目页面的列表。",
      href: "/work/",
      kind: "页面",
      group: "PAGE",
      keywords: "简历 示例 项目 全部 work",
    },
    {
      title: "全部文章",
      description: "按分类和关键词浏览所有文章。",
      href: "/blog/",
      kind: "页面",
      group: "PAGE",
      keywords: "文章 博客 笔记 blog",
    },
    {
      title: "关于稳稳C9",
      description: "了解我的方向、在做的事与联系方式。",
      href: "/about/",
      kind: "页面",
      group: "PAGE",
      keywords: "关于 稳稳 wenwenc9 联系 简介 about",
    },
  ];
  for (const extra of extras) {
    if (!seen.has(`${extra.href}|${extra.title}`)) items.push(extra);
  }

  return new Response(JSON.stringify(items), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
