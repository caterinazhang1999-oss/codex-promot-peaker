import { type AssetRow } from "@/lib/data/mappers";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export async function getOwnedAssetContext(assetId: string) {
  if (!isSupabaseConfigured()) {
    return {
      error: "Supabase 尚未配置。",
      status: 503 as const
    };
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: "请先登录。",
      status: 401 as const
    };
  }

  const { data, error } = await supabase
    .from("assets")
    .select("id, project_id, title, image_url, thumbnail_url, storage_path, source_type, created_at, tags, analysis_status, analysis_json")
    .eq("id", assetId)
    .single();

  if (error || !data) {
    return {
      error: "素材不存在。",
      status: 404 as const
    };
  }

  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("id", data.project_id)
    .eq("user_id", user.id)
    .single();

  if (!project) {
    return {
      error: "无权访问该素材。",
      status: 403 as const
    };
  }

  return {
    supabase,
    user,
    asset: data as AssetRow
  };
}
