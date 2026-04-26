import { NextResponse } from "next/server";
import { getOwnedAssetContext } from "@/lib/data/asset-server";
import { type AssetRow, mapAssetRow } from "@/lib/data/mappers";
import { getStorageBucketName } from "@/lib/supabase/config";
import type { AssetAnalysis } from "@/lib/types";

interface AssetRouteProps {
  params: Promise<{
    assetId: string;
  }>;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return undefined;
  }

  return Array.from(new Set(value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)));
}

function mergeAnalysis(current: AssetAnalysis, patch: Partial<AssetAnalysis>) {
  return {
    ...current,
    ...patch,
    palette: readStringArray(patch.palette) ?? current.palette,
    materials: readStringArray(patch.materials) ?? current.materials,
    composition: readStringArray(patch.composition) ?? current.composition,
    subject: readStringArray(patch.subject) ?? current.subject,
    typography: readStringArray(patch.typography) ?? current.typography,
    layout: readStringArray(patch.layout) ?? current.layout,
    uiComponents: readStringArray(patch.uiComponents) ?? current.uiComponents,
    effects: readStringArray(patch.effects) ?? current.effects,
    cameraOrMockup: readStringArray(patch.cameraOrMockup) ?? current.cameraOrMockup,
    observations: readStringArray(patch.observations) ?? current.observations,
    detectedText: readStringArray(patch.detectedText) ?? current.detectedText,
    reconstructionTips: readStringArray(patch.reconstructionTips) ?? current.reconstructionTips,
    analysisSource: "manual_review"
  } satisfies AssetAnalysis;
}

export async function PATCH(request: Request, { params }: AssetRouteProps) {
  const { assetId } = await params;
  const context = await getOwnedAssetContext(assetId);

  if ("error" in context) {
    return NextResponse.json({ message: context.error }, { status: context.status });
  }

  const body = await request.json();
  const currentAsset = mapAssetRow(context.asset);
  const title = typeof body?.title === "string" ? body.title.trim() : currentAsset.title;
  const tags = readStringArray(body?.tags) ?? currentAsset.tags;
  const notes = typeof body?.notes === "string" ? body.notes.trim() : "";
  const analysisPatch =
    body?.analysisPatch && typeof body.analysisPatch === "object" ? (body.analysisPatch as Partial<AssetAnalysis>) : {};

  const nextAnalysis = mergeAnalysis(currentAsset.analysis, analysisPatch);

  const { data, error } = await context.supabase
    .from("assets")
    .update({
      title,
      tags,
      analysis_json: nextAnalysis,
      analysis_status: "ready",
      analyzed_at: new Date().toISOString()
    })
    .eq("id", assetId)
    .select("id, project_id, title, image_url, thumbnail_url, storage_path, source_type, created_at, tags, analysis_status, analysis_json")
    .single();

  if (error || !data) {
    return NextResponse.json({ message: error?.message ?? "无法保存人工修正。" }, { status: 500 });
  }

  await context.supabase.from("asset_corrections").insert({
    asset_id: assetId,
    project_id: currentAsset.projectId,
    corrected_analysis_json: nextAnalysis,
    notes
  });

  return NextResponse.json({
    message: "已保存人工修正。",
    asset: mapAssetRow(data as AssetRow)
  });
}

export async function DELETE(_request: Request, { params }: AssetRouteProps) {
  const { assetId } = await params;
  const context = await getOwnedAssetContext(assetId);

  if ("error" in context) {
    return NextResponse.json({ message: context.error }, { status: context.status });
  }

  const bucket = getStorageBucketName();

  if (context.asset.storage_path) {
    const { error: removeError } = await context.supabase.storage.from(bucket).remove([context.asset.storage_path]);

    if (removeError) {
      return NextResponse.json({ message: removeError.message }, { status: 500 });
    }
  }

  const { error } = await context.supabase.from("assets").delete().eq("id", assetId);

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({
    message: "素材与云端文件已删除。"
  });
}
