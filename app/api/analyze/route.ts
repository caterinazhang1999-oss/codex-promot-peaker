import { NextResponse } from "next/server";
import { mockAssets } from "@/lib/mock-data";
import type { AnalyzeRun, Asset, AssetAnalysis } from "@/lib/types";

interface AnalyzeAssetInput {
  id?: string;
  title?: string;
  tags?: string[];
  imageHint?: string;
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

function analyzeKeyword(input: string): AnalyzeRun {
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

function analyzeImage(input: AnalyzeAssetInput): AssetAnalysis {
  const matchedMock = input.id ? mockAssets.find((asset) => asset.id === input.id) : null;

  if (matchedMock?.analysis && !input.title && !input.imageHint) {
    return matchedMock.analysis;
  }

  const tokens = tokenize([input.title, input.imageHint, ...(input.tags ?? [])].join(" "));
  const language = deriveLanguage(tokens);
  const hasCableLanguage = includesAny(tokens, ["cable", "wire", "clip", "bagel", "loop", "线材", "理线"]);

  const styleName = hasCableLanguage ? "Cable Archive Catalog Study" : language.styleName;
  const composition = hasCableLanguage
    ? unique([...language.composition, "single accessory isolated in square display", "micro product caption beneath image"])
    : language.composition;

  return {
    styleName,
    mood: hasCableLanguage ? "quiet, industrial, collectible" : language.mood,
    palette: language.palette,
    materials: unique(hasCableLanguage ? [...language.materials, "soft silicone", "powder-coated cable hardware"] : language.materials),
    composition,
    prompt: buildPrompt({
      styleName,
      mood: hasCableLanguage ? "quiet, industrial, collectible" : language.mood,
      palette: language.palette,
      materials: unique(hasCableLanguage ? [...language.materials, "soft silicone", "powder-coated cable hardware"] : language.materials),
      composition,
      extraKeywords: unique([...(input.tags ?? []), ...(input.title ? [input.title] : [])]).slice(0, 4)
    }),
    negativePrompt:
      "busy lifestyle background, glossy marketplace styling, loud gradients, oversized badges, cluttered props"
  };
}

function analyzeGroup(assetInputs: AnalyzeAssetInput[]): AnalyzeRun {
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

export async function POST(request: Request) {
  const body = await request.json();
  const type = body?.type;

  if (type === "keyword") {
    const input = typeof body?.input === "string" ? body.input : "";

    return NextResponse.json({
      type,
      result: analyzeKeyword(input)
    });
  }

  if (type === "image") {
    const assetId = typeof body?.assetId === "string" ? body.assetId : undefined;
    const input: AnalyzeAssetInput = {
      id: assetId,
      title: typeof body?.title === "string" ? body.title : undefined,
      imageHint: typeof body?.imageHint === "string" ? body.imageHint : undefined,
      sourceType: body?.sourceType,
      tags: Array.isArray(body?.tags) ? body.tags : undefined
    };

    return NextResponse.json({
      type,
      assetId,
      result: analyzeImage(input)
    });
  }

  if (type === "group") {
    const assets = Array.isArray(body?.assets) ? body.assets : [];

    return NextResponse.json({
      type,
      assetIds: assets.map((asset: AnalyzeAssetInput) => asset.id).filter(Boolean),
      result: analyzeGroup(assets)
    });
  }

  return NextResponse.json(
    {
      message: "不支持的分析类型，请使用 keyword、image 或 group。"
    },
    { status: 400 }
  );
}
