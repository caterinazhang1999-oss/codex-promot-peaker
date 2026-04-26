import type { Asset, AssetAnalysis, Project } from "@/lib/types";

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

export function fallbackAnalysis(): AssetAnalysis {
  return {
    styleName: "Pending Analysis",
    mood: "awaiting analysis",
    palette: [],
    materials: [],
    composition: [],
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
      composition: Array.isArray(analysis?.composition) ? analysis.composition : []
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
