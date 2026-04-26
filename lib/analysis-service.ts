import { analyzeImage, type AnalyzeAssetInput } from "@/lib/analysis";
import { analyzeImageWithOpenAi, isOpenAiVisionConfigured } from "@/lib/openai-vision";
import type { AssetAnalysis, Asset } from "@/lib/types";

interface GenerateAssetAnalysisInput extends AnalyzeAssetInput {
  imageUrl?: string;
}

function pickArray(primary: string[] | undefined, fallback: string[] | undefined, limit = 8) {
  const next = (Array.isArray(primary) && primary.length > 0 ? primary : fallback ?? []).filter(Boolean);
  return Array.from(new Set(next)).slice(0, limit);
}

function mergeAssetAnalysis(primary: AssetAnalysis, fallback: AssetAnalysis) {
  return {
    ...fallback,
    ...primary,
    palette: pickArray(primary.palette, fallback.palette, 6),
    materials: pickArray(primary.materials, fallback.materials, 6),
    composition: pickArray(primary.composition, fallback.composition, 8),
    subject: pickArray(primary.subject, fallback.subject, 6),
    typography: pickArray(primary.typography, fallback.typography, 6),
    layout: pickArray(primary.layout, fallback.layout, 8),
    uiComponents: pickArray(primary.uiComponents, fallback.uiComponents, 8),
    effects: pickArray(primary.effects, fallback.effects, 8),
    cameraOrMockup: pickArray(primary.cameraOrMockup, fallback.cameraOrMockup, 6),
    observations: pickArray(primary.observations, fallback.observations, 12),
    detectedText: pickArray(primary.detectedText, fallback.detectedText, 12),
    reconstructionTips: pickArray(primary.reconstructionTips, fallback.reconstructionTips, 8)
  } satisfies AssetAnalysis;
}

export async function generateAssetAnalysis(input: GenerateAssetAnalysisInput): Promise<AssetAnalysis> {
  const heuristic = analyzeImage(input);

  if (!input.imageUrl || !isOpenAiVisionConfigured()) {
    return heuristic;
  }

  try {
    const vision = await analyzeImageWithOpenAi({
      imageUrl: input.imageUrl,
      title: input.title,
      imageHint: input.imageHint,
      tags: input.tags,
      sourceType: input.sourceType as Asset["sourceType"] | undefined
    });

    return mergeAssetAnalysis(vision, heuristic);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Vision analysis failed.";
    const tips = Array.from(
      new Set([...(heuristic.reconstructionTips ?? []), `视觉分析回退到本地规则：${message}`])
    );

    return {
      ...heuristic,
      reconstructionTips: tips,
      analysisSource: heuristic.analysisSource ?? "heuristic"
    };
  }
}
