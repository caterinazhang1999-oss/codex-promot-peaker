import { AnalyzeRun, Asset, Project } from "@/lib/types";

export const mockProjects: Project[] = [
  {
    id: "proj_editorial",
    name: "Editorial Commerce",
    description: "将家具电商与杂志化排版融合的视觉探索。",
    cover: "ivory editorial furniture",
    tags: ["电商", "杂志化", "暖色", "家居"],
    totalAssets: 42,
    lastActivityAt: "2026-04-26"
  },
  {
    id: "proj_dashboard",
    name: "Brutalist SaaS",
    description: "寻找具有结构感、实验性和强信息密度的仪表盘参考。",
    cover: "brutalist software dashboard",
    tags: ["SaaS", "brutalist", "dashboard"],
    totalAssets: 29,
    lastActivityAt: "2026-04-24"
  },
  {
    id: "proj_campaign",
    name: "Soft Luxury Campaign",
    description: "为高端视觉 campaign 寻找柔和奢华的色彩与材质语言。",
    cover: "luxury campaign soft light",
    tags: ["campaign", "luxury", "soft light"],
    totalAssets: 17,
    lastActivityAt: "2026-04-22"
  }
];

export const mockAssets: Asset[] = [
  {
    id: "asset_1",
    projectId: "proj_editorial",
    title: "Ivory Shelf Hero",
    createdAt: "2026-04-26T09:30:00.000Z",
    sourceType: "PASTE",
    analysisStatus: "ready",
    imageHint: "editorial shelf beige ecommerce",
    tags: ["hero", "beige", "editorial"],
    analysis: {
      styleName: "Soft Editorial Commerce",
      mood: "calm, tactile, premium",
      palette: ["#F3ECE0", "#CEB59A", "#6D655D", "#D97A61"],
      materials: ["matte paper", "limestone", "brushed oak"],
      composition: ["oversized serif headline", "asymmetrical product crop", "negative space heavy layout"],
      prompt:
        "soft editorial ecommerce hero, ivory and limestone palette, oversized serif typography, tactile oak textures, asymmetrical crop, premium daylight, calm luxury atmosphere, subtle shadows, magazine-inspired composition",
      negativePrompt:
        "harsh contrast, neon colors, glossy plastic, cluttered layout, cartoon style"
    }
  },
  {
    id: "asset_2",
    projectId: "proj_dashboard",
    title: "Monolithic Metrics",
    createdAt: "2026-04-24T15:10:00.000Z",
    sourceType: "UPLOAD",
    analysisStatus: "ready",
    imageHint: "brutalist dashboard monochrome grid",
    tags: ["metrics", "grid", "monochrome"],
    analysis: {
      styleName: "Brutalist SaaS System",
      mood: "assertive, sharp, information-dense",
      palette: ["#101010", "#E9E4DA", "#718096", "#D97757"],
      materials: ["raw grid", "paper grain", "matte interface"],
      composition: ["hard-bordered cards", "compressed spacing", "large mono numerals"],
      prompt:
        "brutalist software dashboard, monochrome interface with clay accent, dense modular grid, hard borders, oversized mono metrics, raw editorial composition, matte texture, functional but expressive UI",
      negativePrompt:
        "rounded playful cards, glassmorphism, pastel gradients, soft cute illustration"
    }
  },
  {
    id: "asset_3",
    projectId: "proj_editorial",
    title: "Stone Table Crop",
    createdAt: "2026-04-26T12:05:00.000Z",
    sourceType: "PASTE",
    analysisStatus: "ready",
    imageHint: "stone table editorial crop",
    tags: ["stone", "crop", "warm neutral"],
    analysis: {
      styleName: "Tactile Editorial Still Life",
      mood: "quiet, tactile, elevated",
      palette: ["#F4EEE3", "#CAB7A0", "#958677", "#7A695E"],
      materials: ["travertine", "linen", "matte ceramic"],
      composition: ["tight editorial crop", "soft frontal light", "object-led storytelling"],
      prompt:
        "editorial still life, warm neutral palette, travertine and linen textures, soft frontal light, tactile ceramic surface, quiet premium atmosphere, tightly cropped magazine composition",
      negativePrompt:
        "over-saturated colors, busy props, glossy reflections, hard flash"
    }
  }
];

export const mockGroupRun: AnalyzeRun = {
  id: "run_group_1",
  type: "group",
  title: "Editorial Warm Set",
  summary:
    "这组图共同指向偏杂志化的温暖商业视觉：低饱和暖色、柔光、重留白、大字号字体以及具有触感的自然材质。",
  keywords: [
    "editorial layout",
    "warm neutrals",
    "soft daylight",
    "serif typography",
    "tactile material",
    "asymmetrical crop"
  ],
  prompt:
    "editorial commerce visual system, warm neutral palette, tactile natural materials, soft daylight, oversized serif type, asymmetrical crop, restrained luxury tone, generous whitespace, premium magazine-inspired composition"
};

export const mockKeywordRun: AnalyzeRun = {
  id: "run_keyword_1",
  type: "keyword",
  title: "Warm Editorial Input",
  summary:
    "把关键词收敛成一条更适合 AI 图像工具理解的视觉方向，避免只给出零散单词。",
  keywords: [
    "soft editorial commerce",
    "ivory furniture",
    "serif typography",
    "tactile materials",
    "premium daylight"
  ],
  prompt:
    "soft editorial commerce scene, ivory furniture styling, oversized serif typography, tactile natural materials, premium daylight, warm neutral palette, elegant asymmetrical composition, restrained luxury mood"
};
