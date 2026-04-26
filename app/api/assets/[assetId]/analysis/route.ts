import { NextResponse } from "next/server";
import { generateAssetAnalysis } from "@/lib/analysis-service";
import { getOwnedAssetContext } from "@/lib/data/asset-server";
import { type AssetRow, mapAssetRow } from "@/lib/data/mappers";

interface AssetAnalysisRouteProps {
  params: Promise<{
    assetId: string;
  }>;
}

export async function POST(_request: Request, { params }: AssetAnalysisRouteProps) {
  const { assetId } = await params;
  const context = await getOwnedAssetContext(assetId);

  if ("error" in context) {
    return NextResponse.json({ message: context.error }, { status: context.status });
  }

  const currentAsset = mapAssetRow(context.asset);
  const analysis = await generateAssetAnalysis({
    id: currentAsset.id,
    imageUrl: currentAsset.imageUrl,
    title: currentAsset.title,
    imageHint: currentAsset.imageHint,
    sourceType: currentAsset.sourceType,
    tags: currentAsset.tags
  });

  const { data, error } = await context.supabase
    .from("assets")
    .update({
      analysis_json: analysis,
      analysis_status: "ready",
      analyzed_at: new Date().toISOString()
    })
    .eq("id", assetId)
    .select("id, project_id, title, image_url, thumbnail_url, storage_path, source_type, created_at, tags, analysis_status, analysis_json")
    .single();

  if (error || !data) {
    return NextResponse.json({ message: error?.message ?? "无法更新素材分析结果。" }, { status: 500 });
  }

  return NextResponse.json({
    message: "已完成重新分析。",
    asset: mapAssetRow(data as AssetRow)
  });
}
