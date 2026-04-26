import { NextResponse } from "next/server";
import { generateAssetAnalysis } from "@/lib/analysis-service";
import { type AssetRow, mapAssetRow } from "@/lib/data/mappers";
import { mockAssets } from "@/lib/mock-data";
import { getSupabaseUrl, isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { getPublicAssetUrl } from "@/lib/storage";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      source: "mock",
      items: projectId ? mockAssets.filter((asset) => asset.projectId === projectId) : mockAssets
    });
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let query = supabase
    .from("assets")
    .select("id, project_id, title, image_url, thumbnail_url, storage_path, source_type, created_at, tags, analysis_status, analysis_json")
    .order("created_at", { ascending: false });

  if (projectId) {
    query = query.eq("project_id", projectId);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({
    source: "supabase",
    items: (data as AssetRow[] | null)?.map(mapAssetRow) ?? []
  });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ message: "Supabase 尚未配置。" }, { status: 503 });
  }

  const body = await request.json();
  const projectId = typeof body?.projectId === "string" ? body.projectId : "";
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const imageUrl = typeof body?.imageUrl === "string" ? body.imageUrl.trim() : "";
  const thumbnailUrl = typeof body?.thumbnailUrl === "string" ? body.thumbnailUrl.trim() : imageUrl;
  const storagePath = typeof body?.storagePath === "string" ? body.storagePath.trim() : "";
  const imageHint = typeof body?.imageHint === "string" ? body.imageHint.trim() : title;
  const sourceType = body?.sourceType === "PASTE" || body?.sourceType === "URL_IMPORT" ? body.sourceType : "UPLOAD";
  const tags = Array.isArray(body?.tags) ? body.tags.filter((tag: unknown): tag is string => typeof tag === "string" && tag.trim().length > 0) : [];

  if (!projectId || !imageUrl || !storagePath) {
    return NextResponse.json({ message: "缺少项目、图片地址或存储路径。" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ message: "请先登录。" }, { status: 401 });
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .eq("user_id", user.id)
    .single();

  if (projectError || !project) {
    return NextResponse.json({ message: "项目不存在或无权访问。" }, { status: 404 });
  }

  const analysis = await generateAssetAnalysis({
    imageUrl,
    title,
    imageHint,
    sourceType,
    tags
  });

  const insertPayload = {
    project_id: projectId,
    title: title || "Untitled Asset",
    image_url: imageUrl,
    thumbnail_url: thumbnailUrl || imageUrl,
    storage_path: storagePath,
    source_type: sourceType,
    tags,
    analysis_status: "ready" as const,
    analyzed_at: new Date().toISOString(),
    analysis_json: analysis
  };

  const { data, error } = await supabase
    .from("assets")
    .insert(insertPayload)
    .select("id, project_id, title, image_url, thumbnail_url, storage_path, source_type, created_at, tags, analysis_status, analysis_json")
    .single();

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  const mapped = mapAssetRow(data as AssetRow);

  if (!mapped.previewUrl && mapped.storagePath) {
    mapped.previewUrl = getPublicAssetUrl(getSupabaseUrl(), mapped.storagePath);
  }

  return NextResponse.json(
    {
      message: "图片素材已写入数据库。",
      asset: mapped
    },
    { status: 201 }
  );
}
