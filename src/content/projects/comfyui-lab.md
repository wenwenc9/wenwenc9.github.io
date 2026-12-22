---
title: "ComfyUI 工作台"
subtitle: "把节点图讲清楚，再动手调一遍"
description: "文生图、图生图、局部重绘、放大修复——四条高频工作流，配一个浏览器内可交互的节点实验台。"
year: "2026"
role: "工作流整理 · 交互设计 · 前端实现"
category: "视觉工作流"
tags: ["ComfyUI", "Flux", "SDXL", "节点工作流"]
cover: "/covers/comfyui-lab.jpg"
accent: "sky"
order: 3
status: "可在线体验"
demo:
  label: "打开 ComfyUI 工作台"
  href: "/lab/#comfy"
metrics:
  - value: "4"
    label: "高频配方模板"
  - value: "8"
    label: "核心节点可视化"
  - value: "0"
    label: "真实 GPU 依赖"
---

## 为什么做它

ComfyUI 的学习曲线不在单个节点，而在「为什么这样连」。我把最常用的四条工作流拆成节点图，并做了一个可交互的教学实验台：切换配方、调节参数、观察节点链与输出示意如何变化。

## 四条配方

1. **文生图**：Checkpoint → CLIP 编码（正向/负向）→ Empty Latent → KSampler → VAE Decode → Save；
2. **图生图**：在图生图链路中载入参考图，经 VAE Encode 后进入 KSampler，denoise 控制在 0.35–0.65；
3. **局部重绘**：VAE Encode for Inpaint + 蒙版，denoise 约 0.75，保留未遮罩区域；
4. **放大修复**：Latent Upscale 后接二次 KSampler，低 denoise（约 0.4）补细节。

## 实验台说明

实验台是纯前端模拟：节点图、参数与「输出示意」都由脚本实时计算，用于建立直觉，不会连接本地 ComfyUI，也不会生成真实图像。

## 下一步

- 支持导出工作流 JSON 模板；
- 增加 Flux / SDXL 两套默认参数预设；
- 把每次实验的参数记录为可分享的链接。

