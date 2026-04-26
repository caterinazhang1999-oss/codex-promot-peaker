import { mockAssets } from "@/lib/mock-data";
import type { AnalyzeRun, Asset, AssetAnalysis } from "@/lib/types";

export interface AnalyzeAssetInput {
  id?: string;
  title?: string;
  tags?: string[];
  imageHint?: string;
  observations?: string[];
  sourceType?: Asset["sourceType"];
  analysis?: Partial<AssetAnalysis>;
}

function tokenize(input: string) {
  return Array.from(
    new Set(
      input
        .toLowerCase()
        .split(/[^a-z0-9\u4e00-\u9fa5]+/g)
        .map((item) => item.trim())
        .filter(Boolean)
    )
  );
}

function unique(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}

function includesAny(tokens: string[], matches: string[]) {
  return matches.some((match) => tokens.includes(match));
}

function classifyDomain(tokens: string[]) {
  const scoreMap = {
    portrait: 0,
    interior: 0,
    product: 0,
    design: 0,
    art: 0,
    video: 0,
    common: 0
  };

  const addScore = (domain: keyof typeof scoreMap, value: number) => {
    scoreMap[domain] += value;
  };

  const keywordGroups: Array<{ domain: keyof typeof scoreMap; words: string[]; score: number }> = [
    { domain: "portrait", words: ["portrait", "face", "beauty", "model", "人物", "肖像", "妆容"], score: 3 },
    { domain: "interior", words: ["interior", "room", "furniture", "space", "室内", "家具", "空间"], score: 3 },
    { domain: "product", words: ["product", "object", "packaging", "still", "商品", "产品", "物件"], score: 3 },
    { domain: "design", words: ["ui", "app", "mobile", "dashboard", "poster", "layout", "typography", "mockup", "界面", "排版", "设计"], score: 4 },
    { domain: "art", words: ["illustration", "painting", "ink", "watercolor", "插画", "绘画", "艺术"], score: 3 },
    { domain: "video", words: ["cinematic", "shot", "sequence", "frame", "camera move", "视频", "镜头"], score: 2 },
    { domain: "common", words: ["lighting", "composition", "camera", "render", "光线", "构图", "摄影"], score: 1 }
  ];

  keywordGroups.forEach(({ domain, words, score }) => {
    if (includesAny(tokens, words)) {
      addScore(domain, score);
    }
  });

  if (includesAny(tokens, ["book", "books", "reading", "library", "reader", "书", "阅读"])) {
    addScore("design", 3);
    addScore("product", 1);
  }

  if (includesAny(tokens, ["phone", "iphone", "ios", "screen", "device", "手机"])) {
    addScore("design", 4);
  }

  const sortedDomains = Object.entries(scoreMap)
    .sort((a, b) => b[1] - a[1])
    .filter(([, score]) => score > 0);

  const primary = (sortedDomains[0]?.[0] as AssetAnalysis["domain"]) ?? "common";
  const secondary = sortedDomains.slice(1, 3).map(([domain]) => domain);
  const confidence = sortedDomains[0]?.[1] ? Math.min(0.98, 0.45 + sortedDomains[0][1] / 10) : 0.32;

  return {
    primary,
    secondary,
    confidence
  };
}

function detectDesignSubtype(tokens: string[]) {
  if (includesAny(tokens, ["mobile", "app", "iphone", "ios", "phone", "mockup", "screen", "手机"])) {
    return "mobile_ui_mockup";
  }

  if (includesAny(tokens, ["dashboard", "analytics", "saas", "metrics"])) {
    return "dashboard_ui";
  }

  if (includesAny(tokens, ["poster", "flyer", "bento", "typography"])) {
    return "graphic_poster";
  }

  if (includesAny(tokens, ["catalog", "ecommerce", "archive", "shop"])) {
    return "editorial_catalog";
  }

  return "general_design";
}

function extractUiAnalysis(tokens: string[]) {
  const subject = unique([
    includesAny(tokens, ["book", "books", "reading", "library", "reader", "书", "阅读"]) ? "mobile reading app concept" : "",
    includesAny(tokens, ["iphone", "phone", "ios", "mobile", "mockup", "手机"]) ? "front-facing smartphone mockup" : "",
    includesAny(tokens, ["book", "books", "cover"]) ? "book cover carousel and reading dashboard" : ""
  ]);

  const typography = unique([
    includesAny(tokens, ["bold", "large", "headline", "grotesk", "typography", "大标题", "排版"]) ? "oversized black neo-grotesk headline typography" : "",
    includesAny(tokens, ["microcopy", "small text", "caption"]) ? "small supporting microcopy and muted labels" : "",
    includesAny(tokens, ["editorial", "magazine"]) ? "editorial hierarchy with dramatic scale contrast" : ""
  ]);

  const layout = unique([
    includesAny(tokens, ["lavender", "purple", "hero"]) ? "lavender upper hero region occupying the top half of the screen" : "",
    includesAny(tokens, ["white card", "rounded", "panel"]) ? "large rounded white lower content card" : "",
    includesAny(tokens, ["tabs", "categories"]) ? "horizontal category tabs separating content states" : "",
    includesAny(tokens, ["grid", "books", "covers"]) ? "book cover grid in the lower section with one oversized stat block" : "",
    includesAny(tokens, ["centered", "mockup"]) ? "centered front-facing device presentation on a pale studio background" : ""
  ]);

  const uiComponents = unique([
    includesAny(tokens, ["carousel", "slider"]) ? "horizontal book carousel" : "",
    includesAny(tokens, ["glass", "frosted", "overlay"]) ? "translucent frosted overlay bar across the carousel" : "",
    includesAny(tokens, ["tabs", "categories"]) ? "pill-like category chips and tabs" : "",
    includesAny(tokens, ["books", "covers"]) ? "book cover thumbnails with editorial spacing" : "",
    includesAny(tokens, ["streak", "counter", "progress"]) ? "reading streak status row and large numeric stat" : ""
  ]);

  const effects = unique([
    includesAny(tokens, ["lavender", "purple"]) ? "soft lavender monochrome UI field" : "",
    includesAny(tokens, ["glass", "frosted", "blur"]) ? "glassmorphism overlay with mild translucency" : "",
    includesAny(tokens, ["shadow", "studio"]) ? "soft studio shadow beneath the device" : "",
    includesAny(tokens, ["clean", "minimal"]) ? "clean vector UI rendering with minimal chrome" : ""
  ]);

  const cameraOrMockup = unique([
    includesAny(tokens, ["iphone", "phone", "mockup", "device"]) ? "front-facing iPhone-style device mockup" : "",
    includesAny(tokens, ["pale background", "studio"]) ? "pale neutral background with centered product-shot framing" : ""
  ]);

  const reconstructionTips = unique([
    "优先保留大标题层级、上半 lavender hero 与下半白色圆角卡片的二段结构",
    "不要强求书封面文字完全一致，应把重点放在 UI 构图、字体比例和颜色关系",
    "如果目标工具支持参考图，文字 prompt 应负责内容与布局，参考图负责风格与细节",
    "对于 Midjourney，文本应简化为内容描述，再配合 image prompt 或 style reference 使用"
  ]);

  return {
    subject,
    typography,
    layout,
    uiComponents,
    effects,
    cameraOrMockup,
    reconstructionTips
  };
}

function deriveLanguage(tokens: string[]) {
  const palette = ["#F4F1EB", "#D8D1C7", "#1D1D1D", "#9CA7AE"];
  const materials = ["matte paper", "powder-coated metal"];
  const composition = ["single object on pale square stage", "tiny metadata row", "generous negative space"];
  const keywords = ["catalog calm", "product archive", "soft industrial"];

  let styleName = "Nordic Archive Product Study";
  let mood = "quiet, object-centered, restrained";

  if (includesAny(tokens, ["warm", "ivory", "beige", "neutral", "stone", "linen", "暖白", "米色", "暖色"])) {
    palette.splice(0, palette.length, "#F5F1EA", "#D6C8B8", "#88796D", "#E1A8AF");
    materials.push("travertine", "linen");
    keywords.push("warm neutrals", "tactile surfaces");
    mood = "warm, tactile, premium";
  }

  if (includesAny(tokens, ["editorial", "archive", "catalog", "magazine", "杂志", "目录", "陈列"])) {
    styleName = "Editorial Catalog Composition";
    composition.push("editorial product spacing", "type-led hierarchy");
    keywords.push("editorial layout", "catalog composition");
  }

  if (includesAny(tokens, ["industrial", "cable", "wire", "hardware", "metal", "工业", "线材"])) {
    styleName = "Soft Industrial Catalog Study";
    materials.push("soft rubber", "bent steel wire");
    composition.push("hardware isolated on neutral stage");
    keywords.push("industrial object", "hardware study");
  }

  if (includesAny(tokens, ["scandinavian", "nordic", "minimal", "quiet", "北欧", "极简"])) {
    styleName = "Nordic Minimal Product Archive";
    composition.push("calm modular grid", "clean shelf rhythm");
    keywords.push("nordic calm", "minimal archive");
  }

  if (includesAny(tokens, ["blue", "cobalt", "navy", "蓝", "深蓝"])) {
    palette.splice(0, palette.length, "#F2EFE8", "#CFC6B8", "#244AA8", "#111827");
    keywords.push("cobalt accent");
  }

  if (includesAny(tokens, ["brutalist", "dashboard", "grid", "mono", "saas"])) {
    styleName = "Brutalist Interface Grid";
    mood = "assertive, dense, graphic";
    palette.splice(0, palette.length, "#111111", "#ECE7DE", "#6E7B82", "#D77A58");
    materials.splice(0, materials.length, "raw grid", "matte interface");
    composition.splice(0, composition.length, "compressed modular grid", "hard-bounded panels", "oversized metric typography");
    keywords.push("brutalist grid", "monochrome system");
  }

  return {
    styleName,
    mood,
    palette: unique(palette).slice(0, 4),
    materials: unique(materials).slice(0, 4),
    composition: unique(composition).slice(0, 5),
    keywords: unique(keywords).slice(0, 8)
  };
}

function buildPrompt({
  styleName,
  mood,
  palette,
  materials,
  composition,
  extraKeywords
}: {
  styleName: string;
  mood: string;
  palette: string[];
  materials: string[];
  composition: string[];
  extraKeywords?: string[];
}) {
  return unique([
    styleName,
    mood,
    ...(extraKeywords ?? []),
    ...composition,
    ...materials,
    `palette accents ${palette.join(", ")}`
  ]).join(", ");
}

export function analyzeKeyword(input: string): AnalyzeRun {
  const tokens = tokenize(input);
  const language = deriveLanguage(tokens);
  const cleanedKeywords = unique([
    ...tokens.slice(0, 6).map((token) => token.replace(/^\w/, (char) => char.toUpperCase())),
    ...language.keywords
  ]).slice(0, 8);

  return {
    id: `keyword_${Date.now()}`,
    type: "keyword",
    title: "Keyword Direction",
    summary:
      cleanedKeywords.length > 0
        ? `系统把输入词汇收敛成更稳定的视觉语言，重点落在 ${cleanedKeywords.slice(0, 4).join(" / ")}。`
        : "系统根据默认目录式产品语言生成了一版可复制的提示词。",
    keywords: cleanedKeywords.length > 0 ? cleanedKeywords : language.keywords,
    prompt: buildPrompt({
      styleName: language.styleName,
      mood: language.mood,
      palette: language.palette,
      materials: language.materials,
      composition: language.composition,
      extraKeywords: cleanedKeywords
    })
  };
}

export function analyzeImage(input: AnalyzeAssetInput): AssetAnalysis {
  const matchedMock = input.id ? mockAssets.find((asset) => asset.id === input.id) : null;

  if (matchedMock?.analysis && !input.title && !input.imageHint) {
    return matchedMock.analysis;
  }

  const tokens = tokenize([input.title, input.imageHint, ...(input.tags ?? []), ...(input.observations ?? [])].join(" "));
  const language = deriveLanguage(tokens);
  const domain = classifyDomain(tokens);
  const hasCableLanguage = includesAny(tokens, ["cable", "wire", "clip", "bagel", "loop", "线材", "理线"]);
  const isDesignDomain = domain.primary === "design";
  const designSubtype = isDesignDomain ? detectDesignSubtype(tokens) : undefined;

  const styleName = hasCableLanguage ? "Cable Archive Catalog Study" : language.styleName;
  const composition = hasCableLanguage
    ? unique([...language.composition, "single accessory isolated in square display", "micro product caption beneath image"])
    : language.composition;
  const materials = unique(
    hasCableLanguage ? [...language.materials, "soft silicone", "powder-coated cable hardware"] : language.materials
  );
  const mood = hasCableLanguage ? "quiet, industrial, collectible" : language.mood;

  if (isDesignDomain && designSubtype === "mobile_ui_mockup") {
    const uiAnalysis = extractUiAnalysis(tokens);
    const palette = includesAny(tokens, ["lavender", "purple", "violet", "lilac", "淡紫", "紫色"])
      ? ["#EEF1F5", "#C8C5FF", "#FFFFFF", "#111111"]
      : ["#F4F1EB", "#D8D1C7", "#FFFFFF", "#111111"];

    const subject = uiAnalysis.subject.length > 0 ? uiAnalysis.subject : ["mobile editorial UI concept"];
    const typography = uiAnalysis.typography.length > 0 ? uiAnalysis.typography : ["large editorial sans-serif headline typography"];
    const layout = uiAnalysis.layout.length > 0 ? uiAnalysis.layout : ["dual-zone mobile interface with hero header and lower content card"];
    const uiComponents = uiAnalysis.uiComponents.length > 0 ? uiAnalysis.uiComponents : ["content carousel", "category tabs", "content grid"];
    const effects = uiAnalysis.effects.length > 0 ? uiAnalysis.effects : ["clean vector UI rendering", "soft studio shadow"];
    const cameraOrMockup = uiAnalysis.cameraOrMockup.length > 0 ? uiAnalysis.cameraOrMockup : ["centered smartphone mockup presentation"];
    const prompt = unique([
      ...subject,
      ...layout,
      ...typography,
      ...uiComponents,
      ...effects,
      ...cameraOrMockup,
      "minimal Swiss-editorial reading app UI",
      "portrait 9:16",
      `palette accents ${palette.join(", ")}`
    ]).join(", ");

    return {
      styleName: "Editorial Reading App Mobile Mockup",
      mood: "clean, editorial, soft futuristic, aspirational",
      domain: "design",
      subtype: designSubtype,
      palette,
      materials: ["frosted glass overlay", "glossy black device bezel", "flat pastel UI surfaces", "soft studio shadow"],
      composition: unique([...layout, ...cameraOrMockup]),
      subject,
      typography,
      layout,
      uiComponents,
      effects,
      cameraOrMockup,
      observations: input.observations ?? [],
      detectedText: [],
      reconstructionTips: uiAnalysis.reconstructionTips,
      reproducibilityScore: 82,
      analysisSource: "heuristic",
      prompt,
      negativePrompt:
        "dark mode, neon gradients, cluttered dashboard, noisy marketplace UI, distorted text, warped phone perspective, cartoon icons, heavy skeuomorphism"
    };
  }

  return {
    styleName,
    mood,
    domain: domain.primary,
    palette: language.palette,
    materials,
    composition,
    observations: input.observations ?? [],
    detectedText: [],
    reproducibilityScore: hasCableLanguage ? 78 : 62,
    analysisSource: "heuristic",
    prompt: buildPrompt({
      styleName,
      mood,
      palette: language.palette,
      materials,
      composition,
      extraKeywords: unique([...(input.tags ?? []), ...(input.title ? [input.title] : [])]).slice(0, 4)
    }),
    negativePrompt:
      "busy lifestyle background, glossy marketplace styling, loud gradients, oversized badges, cluttered props"
  };
}

export function analyzeGroup(assetInputs: AnalyzeAssetInput[]): AnalyzeRun {
  if (assetInputs.length === 0) {
    return {
      id: `group_${Date.now()}`,
      type: "group",
      title: "Group Analysis Pending",
      summary: "当前还没有选中参考图，请至少选择一张素材后再进行聚合分析。",
      keywords: ["select references", "group pending"],
      prompt: "Select one or more references to build a shared visual prompt."
    };
  }

  const analyses = assetInputs.map((asset) =>
    asset.analysis?.styleName && asset.analysis?.prompt
      ? ({
          styleName: asset.analysis.styleName,
          mood: asset.analysis.mood ?? "quiet",
          palette: Array.isArray(asset.analysis.palette) ? asset.analysis.palette : [],
          materials: Array.isArray(asset.analysis.materials) ? asset.analysis.materials : [],
          composition: Array.isArray(asset.analysis.composition) ? asset.analysis.composition : [],
          prompt: asset.analysis.prompt,
          negativePrompt: asset.analysis.negativePrompt ?? ""
        } satisfies AssetAnalysis)
      : analyzeImage(asset)
  );

  const styleNames = unique(analyses.map((analysis) => analysis.styleName)).slice(0, 3);
  const keywords = unique([
    ...assetInputs.flatMap((asset) => asset.tags ?? []),
    ...analyses.flatMap((analysis) => analysis.materials),
    ...analyses.flatMap((analysis) => analysis.composition)
  ]).slice(0, 8);

  const palette = unique(analyses.flatMap((analysis) => analysis.palette)).slice(0, 4);
  const materials = unique(analyses.flatMap((analysis) => analysis.materials)).slice(0, 4);
  const composition = unique(analyses.flatMap((analysis) => analysis.composition)).slice(0, 5);
  const mood = unique(analyses.map((analysis) => analysis.mood)).join(" / ");

  return {
    id: `group_${Date.now()}`,
    type: "group",
    title: styleNames[0] ? `${styleNames[0]} Set` : "Grouped Visual Direction",
    summary: `基于 ${assetInputs.length} 张图聚合后，这组参考更接近 ${styleNames.join(" / ")}。共同特征集中在克制留白、单物陈列和低饱和工业质感。`,
    keywords,
    prompt: buildPrompt({
      styleName: styleNames.join(" / "),
      mood,
      palette,
      materials,
      composition,
      extraKeywords: keywords.slice(0, 6)
    })
  };
}
