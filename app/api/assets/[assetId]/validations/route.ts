import { NextResponse } from "next/server";
import { getOwnedAssetContext } from "@/lib/data/asset-server";
import { type AssetValidationRow, mapAssetValidationRow } from "@/lib/data/mappers";
import type { ValidationMode, ValidationScoreBreakdown } from "@/lib/types";

interface AssetValidationRouteProps {
  params: Promise<{
    assetId: string;
  }>;
}

function clampScore(value: unknown) {
  const numeric = Number(value ?? 0);

  if (!Number.isFinite(numeric)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(numeric)));
}

function readValidationMode(value: unknown): ValidationMode {
  return value === "reference_assisted" ? "reference_assisted" : "text_only";
}

function readScoreBreakdown(value: unknown): ValidationScoreBreakdown {
  const source = value && typeof value === "object" ? (value as Partial<ValidationScoreBreakdown>) : {};

  return {
    composition: clampScore(source.composition),
    typography: clampScore(source.typography),
    color: clampScore(source.color),
    structure: clampScore(source.structure),
    mood: clampScore(source.mood)
  };
}

function getOverallScore(scoreBreakdown: ValidationScoreBreakdown) {
  const values = Object.values(scoreBreakdown);
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

export async function GET(_request: Request, { params }: AssetValidationRouteProps) {
  const { assetId } = await params;
  const context = await getOwnedAssetContext(assetId);

  if ("error" in context) {
    return NextResponse.json({ message: context.error }, { status: context.status });
  }

  const { data, error } = await context.supabase
    .from("asset_validations")
    .select("id, asset_id, project_id, target_tool, mode, prompt_used, negative_prompt, generated_image_url, score_breakdown_json, overall_score, notes, created_at")
    .eq("asset_id", assetId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({
    items: (data as AssetValidationRow[] | null)?.map(mapAssetValidationRow) ?? []
  });
}

export async function POST(request: Request, { params }: AssetValidationRouteProps) {
  const { assetId } = await params;
  const context = await getOwnedAssetContext(assetId);

  if ("error" in context) {
    return NextResponse.json({ message: context.error }, { status: context.status });
  }

  const body = await request.json();
  const currentAnalysis =
    context.asset.analysis_json && typeof context.asset.analysis_json === "object" ? context.asset.analysis_json : {};
  const targetTool = typeof body?.targetTool === "string" ? body.targetTool.trim() : "";
  const mode = readValidationMode(body?.mode);
  const promptUsed =
    typeof body?.promptUsed === "string" && body.promptUsed.trim().length > 0
      ? body.promptUsed.trim()
      : typeof currentAnalysis.prompt === "string"
        ? currentAnalysis.prompt
        : "";
  const negativePrompt =
    typeof body?.negativePrompt === "string" && body.negativePrompt.trim().length > 0
      ? body.negativePrompt.trim()
      : typeof currentAnalysis.negativePrompt === "string"
        ? currentAnalysis.negativePrompt
        : "";
  const generatedImageUrl = typeof body?.generatedImageUrl === "string" ? body.generatedImageUrl.trim() : "";
  const notes = typeof body?.notes === "string" ? body.notes.trim() : "";
  const scoreBreakdown = readScoreBreakdown(body?.scoreBreakdown);
  const overallScore = getOverallScore(scoreBreakdown);

  if (!targetTool) {
    return NextResponse.json({ message: "请填写目标工具名称。" }, { status: 400 });
  }

  if (!promptUsed) {
    return NextResponse.json({ message: "当前缺少可验证的 Prompt。" }, { status: 400 });
  }

  const { data, error } = await context.supabase
    .from("asset_validations")
    .insert({
      asset_id: assetId,
      project_id: context.asset.project_id,
      target_tool: targetTool,
      mode,
      prompt_used: promptUsed,
      negative_prompt: negativePrompt,
      generated_image_url: generatedImageUrl || null,
      score_breakdown_json: scoreBreakdown,
      overall_score: overallScore,
      notes
    })
    .select("id, asset_id, project_id, target_tool, mode, prompt_used, negative_prompt, generated_image_url, score_breakdown_json, overall_score, notes, created_at")
    .single();

  if (error || !data) {
    return NextResponse.json({ message: error?.message ?? "无法保存复现验证记录。" }, { status: 500 });
  }

  return NextResponse.json({
    message: "已保存复现验证记录。",
    item: mapAssetValidationRow(data as AssetValidationRow)
  });
}
