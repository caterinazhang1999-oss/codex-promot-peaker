import type { Asset, AssetAnalysis, AssetValidation, Project, ValidationScoreBreakdown, ValidationMode } from "@/lib/types";

export interface ProjectRow {
  id: string;
  name: string;
  description: string | null;
  tags: string[] | null;
  created_at: string;
}

export interface AssetRow {
  id: string;
  project_id: string;
  title: string | null;
  image_url: string | null;
  thumbnail_url: string | null;
  storage_path: string | null;
  source_type: "PASTE" | "UPLOAD" | "URL_IMPORT" | null;
  created_at: string;
  tags: string[] | null;
  analysis_status: "ready" | "pending" | null;
  analysis_json: Partial<AssetAnalysis> | null;
}

export interface AssetValidationRow {
  id: string;
  asset_id: string;
  project_id: string;
  target_tool: string;
  mode: ValidationMode;
  prompt_used: string;
  negative_prompt: string | null;
  generated_image_url: string | null;
  score_breakdown_json: Partial<ValidationScoreBreakdown> | null;
  overall_score: number;
  notes: string | null;
  created_at: string;
}

export function fallbackAnalysis(): AssetAnalysis {
  return {
    styleName: "Pending Analysis",
    mood: "awaiting analysis",
    palette: [],
    materials: [],
    composition: [],
    observations: [],
    detectedText: [],
    analysisSource: "heuristic",
    prompt: "This asset has not been analyzed yet.",
    negativePrompt: ""
  };
}

export function mapAssetRow(row: AssetRow): Asset {
  const analysis = row.analysis_json;

  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title ?? "Untitled Asset",
    createdAt: row.created_at,
    sourceType: row.source_type ?? "UPLOAD",
    analysisStatus: row.analysis_status ?? "pending",
    imageUrl: row.image_url ?? undefined,
    thumbnailUrl: row.thumbnail_url ?? row.image_url ?? undefined,
    storagePath: row.storage_path ?? undefined,
    imageHint: row.title ?? "",
    previewUrl: row.thumbnail_url ?? row.image_url ?? undefined,
    tags: row.tags ?? [],
    analysis: {
      ...fallbackAnalysis(),
      ...analysis,
      palette: Array.isArray(analysis?.palette) ? analysis.palette : [],
      materials: Array.isArray(analysis?.materials) ? analysis.materials : [],
      composition: Array.isArray(analysis?.composition) ? analysis.composition : [],
      subject: Array.isArray(analysis?.subject) ? analysis.subject : [],
      typography: Array.isArray(analysis?.typography) ? analysis.typography : [],
      layout: Array.isArray(analysis?.layout) ? analysis.layout : [],
      uiComponents: Array.isArray(analysis?.uiComponents) ? analysis.uiComponents : [],
      effects: Array.isArray(analysis?.effects) ? analysis.effects : [],
      cameraOrMockup: Array.isArray(analysis?.cameraOrMockup) ? analysis.cameraOrMockup : [],
      observations: Array.isArray(analysis?.observations) ? analysis.observations : [],
      detectedText: Array.isArray(analysis?.detectedText) ? analysis.detectedText : [],
      reconstructionTips: Array.isArray(analysis?.reconstructionTips) ? analysis.reconstructionTips : []
    }
  };
}

export function mapProjectRow(row: ProjectRow, assets: Asset[]): Project {
  const lastActivityAt = assets[0]?.createdAt ?? row.created_at;

  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    cover: "",
    tags: row.tags ?? [],
    totalAssets: assets.length,
    lastActivityAt: lastActivityAt.slice(0, 10)
  };
}

export function mapAssetValidationRow(row: AssetValidationRow): AssetValidation {
  const scoreBreakdown = row.score_breakdown_json ?? {};

  return {
    id: row.id,
    assetId: row.asset_id,
    projectId: row.project_id,
    targetTool: row.target_tool,
    mode: row.mode,
    promptUsed: row.prompt_used,
    negativePrompt: row.negative_prompt ?? "",
    generatedImageUrl: row.generated_image_url ?? undefined,
    scoreBreakdown: {
      composition: Number(scoreBreakdown.composition ?? 0),
      typography: Number(scoreBreakdown.typography ?? 0),
      color: Number(scoreBreakdown.color ?? 0),
      structure: Number(scoreBreakdown.structure ?? 0),
      mood: Number(scoreBreakdown.mood ?? 0)
    },
    overallScore: Number(row.overall_score ?? 0),
    notes: row.notes ?? "",
    createdAt: row.created_at
  };
}
