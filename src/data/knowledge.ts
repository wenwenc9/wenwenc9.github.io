import { cyclingRoutes } from "./cycling";

export interface KnowledgeDoc {
  id: string;
  title: string;
  source: string;
  category: "个人" | "项目" | "文章" | "骑行" | "实验室";
  href: string;
  tags: string[];
  summary: string;
  points: string[];
  answer: string;
  weight?: number;
}

const routeDocs: KnowledgeDoc[] = cyclingRoutes.map((route) => ({
  id: `cycling-${route.id}`,
  title: `${route.name} · ${route.distance} km`,
  source: "骑行地图",
  category: "骑行",
  href: "/cycling/",
  tags: ["骑行", "深圳", route.district, route.difficulty, route.kindLabel, ...route.tags],
  summary: route.summary,
  points: [
    `距离约 ${route.distance} km，参考耗时 ${route.duration}，难度：${route.difficulty}`,
    `起终点：${route.start}`,
    `交通：${route.transport}`,
    `最佳时间：${route.bestTime}`,
    `路面：${route.surface}`,
    `亮点：${route.highlights.join("、")}`,
    `注意事项：${route.cautions.join("；")}`,
  ],
  answer: `**${route.name}** 约 ${route.distance} km，参考耗时 ${route.duration}，难度为「${route.difficulty}」。${route.summary} 起点在${route.start}，${route.transport}。亮点是${route.highlights.join("、")}。注意：${route.cautions.join("；")}。`,
  weight: 1.05,
}));

export const knowledgeBase: KnowledgeDoc[] = [
  {
    id: "profile",
    title: "关于稳稳 / wenwenc9",
    source: "个人档案",
    category: "个人",
    href: "/about/",
    tags: ["个人", "简介", "稳稳", "wenwenc9", "联系", "做什么", "定位", "博客"],
    summary: "稳稳C9 的个人实验室：记录 AI 应用、世界模型、视觉工作流与城市骑行。",
    points: [
      "身份：稳稳C9（GitHub / 全网 @wenwenc9），一个把想法做成可交互作品的人。",
      "关注方向：RAG 应用、JEPA 世界模型、ComfyUI 视觉工作流、可交互网页与城市骑行。",
      "这个站本身也是作品：Astro 7 自研设计系统，带可检索的 RAG 简历、JEPA 交互实验室、骑行地图与 ComfyUI 工作台。",
      "联系：GitHub github.com/wenwenc9；微信二维码在每页页脚（当前为占位图，上线前替换）。",
    ],
    answer:
      "我是**稳稳C9（@wenwenc9）**，一个喜欢把想法做成「能点、能玩、能看」的作品的人。我的主线是 AI 应用（RAG）、世界模型（JEPA）、ComfyUI 视觉工作流，以及用交互地图记录深圳骑行。这个站本身就是一份作品集：你可以直接在这里用 RAG 搜我的简历与案例、在实验室里玩 JEPA 与 ComfyUI、或者翻我的骑行地图。",
  },
  {
    id: "rag-resume",
    title: "RAG 简历 · 把「关于我」做成可检索系统",
    source: "作品 / rag-resume",
    category: "项目",
    href: "/work/rag-resume/",
    tags: ["RAG", "简历", "检索", "项目", "作品", "本地检索", "Bigram", "IDF", "来源引用", "TypeScript"],
    summary: "一个在浏览器内完成分词、字段加权、IDF 打分与来源引用的 RAG 简历演示；知识库没有的内容会明确拒答。",
    points: [
      "问题：传统简历是静态 PDF，招聘方和合作者很难快速确认「做过什么、怎么做的、结果如何」。",
      "当前演示方案：知识库结构化 → 中文二元组 / 英文词元分词 → 字段加权 + IDF 打分 → 相关性门控 → Top-K 证据组装 → 带来源的模板回答。",
      "关键设计：每条结论附可点击来源；低相关度时明确说「知识库没有足够信息」，不编造；纯前端运行，不调用外部 LLM API。",
      "评估与后续：当前是可复现的确定性检索演示；生产版计划接入 embedding、BM25、Rerank、LLM 与 RAGAS 评估（42 条问题集为计划/示例数据）。",
      "可体验：/ask/ 是纯前端演示版，检索与回答都在浏览器内完成；生产版可替换为真实向量库与 LLM API，引用协议保持不变。",
    ],
    answer:
      "**RAG 简历**是把这个站变成「可检索的个人档案」的作品。当前 `/ask/` 演示版在浏览器内完成：把知识库切成结构化条目，对中文二元组与英文词元做字段加权和 IDF 打分，再经过相关性门控、Top-K 证据组装，生成带来源的模板回答。设计上最在意两件事：**每条结论都能点回来源**，以及**知识库没有时敢于说不知道**。这个演示版不调用 LLM 或向量库；生产版计划接入 embedding、BM25、Rerank 与 LLM，并用 RAGAS 的 faithfulness、context precision 等指标复测。",
  },
  {
    id: "agentic-rag",
    title: "Agentic RAG 工作流笔记 · 让检索学会「查、想、再查」",
    source: "文章 / agentic-rag",
    category: "文章",
    href: "/blog/agentic-rag/",
    tags: ["Agentic RAG", "Agent", "RAG", "工作流", "工具调用", "ReAct", "评估", "查询改写"],
    summary: "从单轮 RAG 到 Agentic RAG：路由、查询改写、多跳检索、自我反思与停止条件，以及何时不该上 Agent。",
    points: [
      "单轮 RAG 的天花板：问题需要比较、汇总或跨文档推理时，一次检索不够。",
      "Agentic RAG 的四个新增环节：Query Routing（判断要不要查）、Query Rewriting（改写/拆解）、Iterative Retrieval（多轮查）、Self-Reflection（检查证据是否足够）。",
      "工作流优先：能用固定状态机（路由→改写→检索→生成→校验）解决的，不必上完全自治的 Agent；成本、可观测性、延迟更可控。",
      "停止条件必须显式：最多 3 轮检索、预算上限、证据充分性判断，避免死循环。",
      "评估：除最终答案质量外，还看检索轮数、工具调用成功率、平均延迟与单次成本。",
    ],
    answer:
      "**Agentic RAG** 的核心不是「加一个 Agent」，而是让系统学会在证据不够时继续行动。我把常见模式拆成四步：**路由**（要不要查、查哪个源）、**改写**（把口语问题变成可检索查询或子问题）、**迭代检索**（多跳、多源）、**自我反思**（证据是否足够、是否矛盾）。我的建议是先用显式工作流状态机，只有当路径高度不确定时才放开自治；同时设置最多检索轮数、预算和明确的停止条件，并把检索轮数与单次成本纳入评估。",
  },
  {
    id: "jepa",
    title: "JEPA 世界模型 · 在表征空间里预测，而不是补像素",
    source: "深度文章 / jepa",
    category: "文章",
    href: "/blog/jepa/",
    tags: ["JEPA", "世界模型", "LeCun", "表征学习", "潜空间", "预测", "自监督", "I-JEPA", "V-JEPA", "能量模型", "latent", "pixel", "Yann LeCun", "Joint Embedding"],
    summary: "从 LeCun 的自主智能架构出发，解释 JEPA 为什么在表征空间预测、I-JEPA / V-JEPA / V-JEPA 2 如何演进，以及它与生成式模型的根本差异。",
    points: [
      "核心命题：智能体需要世界模型；预测未来不应浪费容量去生成每一个像素，而应在抽象表征空间预测。",
      "架构：上下文编码器 Enc(x) 编码可见部分，目标编码器 Enc(y) 编码被遮挡/未来部分，预测器从上下文表征预测目标表征；目标是预测误差，不是重建像素。",
      "防坍缩：只用预测损失会让编码器输出常数；需要非对比式正则（VICReg 方差-协方差-不变性）或 EMA 目标编码器 + stop-gradient。",
      "谱系：I-JEPA（2023，图像，联合嵌入预测架构）→ V-JEPA（2024，视频，预测被遮挡时空块）→ V-JEPA 2（2025，互联网视频预训练 + 机器人动作条件世界模型，可零样本规划）。",
      "与生成式模型对比：LLM / diffusion 在像素/token 空间重建或生成，JEPA 在 latent 空间预测，更关注任务相关的抽象与规划，不擅长直接产出高保真图像。",
      "争议与边界：什么是「表征」、非对比目标如何避免捷径、能否支撑长时程规划与具身控制，仍是开放问题。",
    ],
    answer:
      "**JEPA（Joint Embedding Predictive Architecture）** 是 Yann LeCun 主张的一条世界模型路线：它不在像素或 token 空间「补全」被遮住的内容，而是在**抽象表征空间**里预测。做法是让上下文编码器编码可见部分，目标编码器（通常是 EMA 更新的 teacher）编码被遮挡或未来的目标块，预测器根据上下文表征去预测目标表征；损失只作用于表征，不重建原始像素。为防止表征坍缩，需要非对比式正则（如 VICReg 的方差/协方差约束）或 stop-gradient。代表工作包括 **I-JEPA**（图像）、**V-JEPA**（视频）与 **V-JEPA 2**（视频预训练 + 动作条件机器人规划）。它和扩散/自回归模型的区别是：JEPA 换掉的是「预测空间」，不直接生成图像；理解世界是为了规划与控制。",
  },
  {
    id: "comfyui",
    title: "ComfyUI 工作台 · 节点式视觉工作流",
    source: "作品 / comfyui-lab",
    category: "实验室",
    href: "/lab/",
    tags: ["ComfyUI", "工作流", "节点", "文生图", "图生图", "局部重绘", "LoRA", "Flux", "SDXL", "ControlNet", "实验", "视觉"],
    summary: "把 ComfyUI 的节点图讲清楚：从文生图到局部重绘、参考图一致性、放大修复的四条配方，以及一个可交互的节点实验台。",
    points: [
      "文生图基础链：Load Checkpoint → CLIP Text Encode（正向/负向）→ Empty Latent → KSampler → VAE Decode → Save Image。",
      "KSampler 关键参数：steps、cfg、sampler_name、scheduler、seed、denoise；示例起步：steps 28、cfg 5.5（Flux 可用 1.0–3.5）、denoise 1.0。",
      "四条常用配方：文生图、图生图（denoise 0.35–0.65）、局部重绘（VAE Encode for Inpaint + 蒙版 + denoise 0.75 左右）、放大修复（Latent Upscale + 二次采样 denoise 0.4）。",
      "工作流整洁习惯：用 Note 与 Group 分区、参数用原生命名而非散落数值、种子固定便于复现、把常用链保存为模板。",
      "实验台是浏览器内的交互式节点模拟，用于理解节点连接与参数作用，不会调用本地 ComfyUI 或生成真实图像。",
    ],
    answer:
      "**ComfyUI** 把生成过程拆成一张可复用的节点图。最短的文生图链路是：加载模型 → 正向/负向提示词编码 → 空 Latent → KSampler 去噪 → VAE 解码 → 保存。我把常用工作流收敛成四条配方：**文生图、图生图、局部重绘、放大修复**，并整理了一张「节点实验台」放在 `/lab/`：你可以切换配方、调 steps / CFG / denoise 等参数，实时看到节点图与输出示意变化。它是纯前端教学模拟，真正的出图仍在你本地的 ComfyUI 里跑。",
  },
  {
    id: "cycling-article",
    title: "深圳骑行地图 · 6 条私藏路线与城市观察",
    source: "文章 / cycling",
    category: "骑行",
    href: "/blog/shenzhen-cycling/",
    tags: ["骑行", "深圳", "路线", "攻略", "地图", "海岸", "环湖", "爬坡"],
    summary: "6 条路线覆盖湖、海、公园与山野：西丽湖、深圳湾、前海湾、石岩湖、光明虹桥、盐田半山，附距离、耗时、交通与避坑。",
    points: [
      "路线共 6 条：西丽湖环湖线 12 km、深圳湾滨海线 16 km、前海湾日落线 6 km、石岩湖环湖线 30.8 km、光明环线 6 km、盐田半山线 23 km。",
      "新手推荐：前海湾 6 km 或西丽湖 12 km；想看城市天际线选深圳湾；想拉练选石岩湖 30.8 km；想挑战爬坡选盐田半山。",
      "信息口径：距离与耗时参考公开攻略与官方推荐，非实时导航；公园预约与禁骑规则以官方最新公告为准。",
    ],
    answer:
      "我把深圳常骑的路线整理成了 **6 条**：想看湖光选**西丽湖 12 km**或**石岩湖 30.8 km**；想吹海风选**深圳湾 16 km**；只有一小时就去**前海湾 6 km**看日落；想拍红色虹桥去**光明环线 6 km**；想认真爬坡就去**盐田半山 23 km**。每条线都标了距离、耗时、难度、交通与注意事项，还可以在 `/cycling/` 按难度和类型筛选，点开看详情。出发前记得看公园官方公告，部分滨海段与木栈道需要下车推行。",
  },
  ...routeDocs,
  {
    id: "astro-rebuild",
    title: "博客改造记 · 从 Hugo PaperMod 到 Astro 交互实验室",
    source: "文章 / astro-rebuild",
    category: "文章",
    href: "/blog/astro-rebuild/",
    tags: ["Astro", "博客", "Hugo", "前端", "设计系统", "重构", "RAG", "GitHub Pages"],
    summary: "一次不将就的重构：为什么把刚搭好的 Hugo 博客推倒重来，Astro 7 的取舍、设计系统与部署链路。",
    points: [
      "起点：Hugo + PaperMod 很快上线，但「好看」停留在换主题，无法承载 RAG 简历、JEPA 实验室与骑行地图这些交互。",
      "选择 Astro 7：内容站默认零 JS，需要交互的岛屿再加载脚本；Markdown/MDX 内容集合 + 组件化页面，适合既写文章又做作品。",
      "设计系统：暖纸色底、墨黑文字、青柠/珊瑚/钴蓝强调色；Space Grotesk + Noto Sans/Serif SC + JetBrains Mono；暗色主题用 CSS 变量。",
      "页面：首页、作品、文章、关于、RAG 检索、实验室、骑行地图、404 与 RSS/sitemap；全部静态输出到 dist，由 GitHub Actions 部署 Pages。",
    ],
    answer:
      "**博客改造记**记录了我为什么把刚上线的 Hugo + PaperMod 博客推倒重来：Hugo 很快，但换主题只能换皮，放不下 RAG 检索、JEPA 实验室和骑行地图这些「要动手玩」的东西。我选择 **Astro 7**——内容页默认零 JS，交互组件按需水合，Markdown/MDX 内容集合和组件页面共存。整站用一套自研设计系统串起来（暖纸色 + 墨黑 + 青柠/珊瑚/钴蓝、三套字体），构建成纯静态文件，由 GitHub Actions 部署到 Pages。",
  },
  {
    id: "skills",
    title: "技能地图与工具栈",
    source: "个人档案",
    category: "个人",
    href: "/about/",
    tags: ["技能", "能力", "工具", "技术栈", "AI", "前端", "RAG", "Python", "TypeScript", "ComfyUI"],
    summary: "稳稳的能力地图：AI 应用工程、检索与评估、视觉生成工作流、前端交互与设计工程。",
    points: [
      "AI 应用：RAG 系统设计（切分、混合检索、Rerank、引用溯源）、Agentic 工作流、评估与可观测性。",
      "世界模型研究兴趣：JEPA 系列、表征学习、自监督学习、具身智能与规划。",
      "视觉与内容：ComfyUI / Stable Diffusion / Flux 工作流、LoRA、局部重绘与放大修复。",
      "前端与设计工程：Astro、TypeScript、CSS 设计系统、Canvas/SVG 数据可视化、性能与可访问性。",
      "本页所有能力标签来自站内自述与项目说明，具体项目证据见对应作品页。",
    ],
    answer:
      "我的能力地图分成四块：**AI 应用工程**（RAG 切分、混合检索、Rerank、引用与评估，Agentic 工作流）、**世界模型研究兴趣**（JEPA、表征学习、自监督与规划）、**视觉生成工作流**（ComfyUI、Flux/SDXL、LoRA、局部重绘与放大修复）以及**前端与设计工程**（Astro、TypeScript、设计系统与数据可视化）。这个博客的每个交互模块都是这些能力的现场演示。",
  },
  {
    id: "contact",
    title: "联系与合作",
    source: "个人档案",
    category: "个人",
    href: "/about/",
    tags: ["联系", "合作", "微信", "GitHub", "邮箱", "交流", "项目", "约"],
    summary: "通过 GitHub 或页脚微信二维码联系；适合 AI 应用、RAG、视觉工作流与交互网页合作。",
    points: [
      "GitHub：github.com/wenwenc9，欢迎提 Issue、Star 或发起讨论。",
      "微信：每个页面底部有二维码卡片（当前为占位图，替换 public/media/wechat-qr.svg 后生效）。",
      "合作方向：RAG 知识库、Agentic 工作流、ComfyUI 工作流搭建、个人品牌站与交互网页。",
      "通常 1–2 个工作日内回复；提问时附上背景、目标与已有材料会更快。",
    ],
    answer:
      "想交流或合作，最直接的是到 **GitHub @wenwenc9** 找我；微信二维码在每页页脚（目前是占位图，我会在上线前替换成真实二维码）。我比较适合参与 **RAG 知识库、Agentic 工作流、ComfyUI 视觉工作流、个人品牌站与交互网页** 这类项目。联系时如果能带上背景、目标和已有材料，我会回复得更快。",
  },
  {
    id: "blog-index",
    title: "站内文章与更新日志",
    source: "文章索引",
    category: "文章",
    href: "/blog/",
    tags: ["文章", "博客", "更新", "写了什么", "专栏", "内容"],
    summary: "站内文章覆盖 JEPA 世界模型、Agentic RAG、深圳骑行、ComfyUI 工作流与博客改造复盘。",
    points: [
      "深度文章：《JEPA：在表征空间里预测世界》《Agentic RAG：让检索学会查、想、再查》《深圳骑行地图》《把博客重做成一个交互实验室》。",
      "实验室：/lab/ 提供 JEPA 遮挡预测小实验与 ComfyUI 节点工作台。",
      "全部文章在 /blog/ 可按关键词与分类筛选，支持 RSS 订阅。",
    ],
    answer:
      "这个站目前有三条主要内容线：**AI 深度文章**（JEPA 世界模型、Agentic RAG）、**城市骑行**（6 条深圳路线与骑行手记）和**造物笔记**（ComfyUI 工作流、博客改造复盘）。你可以在 `/blog/` 按关键词或分类筛选，也可以直接打开 `/lab/` 动手玩 JEPA 与 ComfyUI 的交互实验。",
  },
];

export const suggestedQuestions = [
  "用三点介绍你自己",
  "RAG 简历项目是怎么设计的？",
  "JEPA 为什么不在像素空间预测？",
  "深圳有哪些适合新手的骑行路线？",
  "ComfyUI 的局部重绘怎么搭？",
  "Agentic RAG 和普通 RAG 有什么区别？",
  "怎么联系你合作？",
];

export const askStats = {
  docs: knowledgeBase.length,
  chunks: knowledgeBase.reduce((sum, doc) => sum + 1 + doc.points.length, 0),
  questions: 7,
  mode: "浏览器内演示",
};
