import { NextResponse } from "next/server";
import { AnalyzeAssetInput, analyzeGroup, analyzeKeyword } from "@/lib/analysis";
import { generateAssetAnalysis } from "@/lib/analysis-service";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

async function persistRun({
  projectId,
  type,
  assetIds,
  inputText,
  output
}: {
  projectId?: string;
  type: "keyword" | "image" | "group";
  assetIds?: string[];
  inputText?: string;
  output: unknown;
}) {
  if (!projectId || !isSupabaseConfigured()) {
    return;
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return;
  }

  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .eq("user_id", user.id)
    .single();

  if (!project) {
    return;
  }

  await supabase.from("runs").insert({
    project_id: projectId,
    type,
    asset_ids_json: assetIds ?? [],
    input_text: inputText ?? null,
    output_json: output
  });
}

export async function POST(request: Request) {
  const body = await request.json();
  const type = body?.type;
  const projectId = typeof body?.projectId === "string" ? body.projectId : undefined;

  if (type === "keyword") {
    const input = typeof body?.input === "string" ? body.input : "";
    const result = analyzeKeyword(input);
    await persistRun({
      projectId,
      type,
      inputText: input,
      output: result
    });

    return NextResponse.json({ type, result });
  }

  if (type === "image") {
    const assetId = typeof body?.assetId === "string" ? body.assetId : undefined;
    const input: AnalyzeAssetInput = {
      id: assetId,
      title: typeof body?.title === "string" ? body.title : undefined,
      imageHint: typeof body?.imageHint === "string" ? body.imageHint : undefined,
      observations: Array.isArray(body?.observations) ? body.observations : undefined,
      sourceType: body?.sourceType,
      tags: Array.isArray(body?.tags) ? body.tags : undefined
    };
    const imageUrl = typeof body?.imageUrl === "string" ? body.imageUrl : undefined;
    const result = await generateAssetAnalysis({
      ...input,
      imageUrl
    });
    await persistRun({
      projectId,
      type,
      assetIds: assetId ? [assetId] : [],
      inputText: input.title ?? input.imageHint,
      output: result
    });

    return NextResponse.json({
      type,
      assetId,
      result
    });
  }

  if (type === "group") {
    const assets = Array.isArray(body?.assets) ? body.assets : [];
    const result = analyzeGroup(assets);
    await persistRun({
      projectId,
      type,
      assetIds: assets.map((asset: AnalyzeAssetInput) => asset.id).filter(Boolean) as string[],
      output: result
    });

    return NextResponse.json({
      type,
      assetIds: assets.map((asset: AnalyzeAssetInput) => asset.id).filter(Boolean),
      result
    });
  }

  return NextResponse.json(
    {
      message: "不支持的分析类型，请使用 keyword、image 或 group。"
    },
    { status: 400 }
  );
}
