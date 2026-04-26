import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json();

  return NextResponse.json(
    {
      message: "签名上传接口已预留，下一步接入 Supabase Storage。",
      payload: body,
      upload: {
        method: "PUT",
        uploadUrl: "https://supabase-storage-upload-url.invalid",
        assetUrl: "https://supabase-storage-cdn-url.invalid/asset.webp",
        bucket: "reference-images"
      }
    },
    { status: 200 }
  );
}
