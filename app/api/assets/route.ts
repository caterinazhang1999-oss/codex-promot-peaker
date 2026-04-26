import { NextResponse } from "next/server";
import { mockAssets } from "@/lib/mock-data";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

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
    .select("id, project_id, title, source_type, created_at, tags, analysis_status, analysis_json")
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
    items: data ?? []
  });
}

export async function POST(request: Request) {
  const body = await request.json();

  return NextResponse.json(
    {
      message: "图片元数据接口已预留，下一步接入 Supabase Storage 直传后的写库逻辑。",
      payload: body
    },
    { status: 201 }
  );
}
