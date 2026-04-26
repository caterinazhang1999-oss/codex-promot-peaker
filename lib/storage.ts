import { getStorageBucketName } from "@/lib/supabase/config";

function slugify(value: string) {
  const normalized = value
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .toLowerCase();

  return normalized || "reference";
}

function getExtension(fileName: string) {
  const lastPart = fileName.split(".").pop()?.toLowerCase() ?? "";
  return /^[a-z0-9]+$/.test(lastPart) ? lastPart : "png";
}

export function buildStoragePath({
  userId,
  projectId,
  fileName
}: {
  userId: string;
  projectId: string;
  fileName: string;
}) {
  const extension = getExtension(fileName);
  const baseName = slugify(fileName.replace(/\.[^.]+$/, ""));
  const uniqueSegment = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return `${userId}/${projectId}/${uniqueSegment}-${baseName}.${extension}`;
}

export function getPublicAssetUrl(supabaseUrl: string, path: string) {
  const bucket = getStorageBucketName();
  const normalizedUrl = supabaseUrl.replace(/\/+$/, "");
  return `${normalizedUrl}/storage/v1/object/public/${bucket}/${path}`;
}
