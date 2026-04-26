import { NextResponse } from "next/server";
import { getStorageBucketName, getSupabaseUrl, isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { buildStoragePath, getPublicAssetUrl } from "@/lib/storage";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ message: "Supabase 尚未配置。" }, { status: 503 });
  }

  const body = await request.json();
  const projectId = typeof body?.projectId === "string" ? body.projectId : "";
  const fileName = typeof body?.fileName === "string" ? body.fileName : "reference.png";
  const contentType = typeof body?.contentType === "string" ? body.contentType : "image/png";

  if (!projectId) {
    return NextResponse.json({ message: "缺少项目 ID。" }, { status: 400 });
  }

  if (!contentType.startsWith("image/")) {
    return NextResponse.json({ message: "当前只支持图片上传。" }, { status: 400 });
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

  const path = buildStoragePath({
    userId: user.id,
    projectId,
    fileName
  });
  const bucket = getStorageBucketName();

  const { data, error } = await supabase.storage.from(bucket).createSignedUploadUrl(path, {
    upsert: false
  });

  if (error || !data) {
    return NextResponse.json({ message: error?.message ?? "无法创建上传链接。" }, { status: 500 });
  }

  return NextResponse.json({
    bucket,
    path,
    token: data.token,
    signedUrl: data.signedUrl,
    publicUrl: getPublicAssetUrl(getSupabaseUrl(), path)
  });
}
