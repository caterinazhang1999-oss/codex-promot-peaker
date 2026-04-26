import { mockAssets, mockProjects } from "@/lib/mock-data";
import { Asset, Project } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { type AssetRow, type ProjectRow, mapAssetRow, mapProjectRow } from "@/lib/data/mappers";

export async function getCurrentUser() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  return user;
}

export async function listProjectsForCurrentUser() {
  if (!isSupabaseConfigured()) {
    return {
      source: "mock" as const,
      user: null,
      projects: mockProjects,
      error: null
    };
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      source: "supabase" as const,
      user: null,
      projects: [] as Project[],
      error: null
    };
  }

  const { data: projectRows, error } = await supabase
    .from("projects")
    .select("id, name, description, tags, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return {
      source: "supabase" as const,
      user,
      projects: [] as Project[],
      error: error.message
    };
  }

  const projectIds = (projectRows ?? []).map((row) => row.id);
  let assetRows: AssetRow[] = [];

  if (projectIds.length > 0) {
    const { data } = await supabase
      .from("assets")
      .select("id, project_id, title, image_url, thumbnail_url, storage_path, source_type, created_at, tags, analysis_status, analysis_json")
      .in("project_id", projectIds)
      .order("created_at", { ascending: false });

    assetRows = data ?? [];
  }

  const assetsByProject = new Map<string, Asset[]>();

  for (const row of assetRows) {
    const current = assetsByProject.get(row.project_id) ?? [];
    current.push(mapAssetRow(row));
    assetsByProject.set(row.project_id, current);
  }

  const projects = (projectRows ?? []).map((row) => mapProjectRow(row, assetsByProject.get(row.id) ?? []));

  return {
    source: "supabase" as const,
    user,
    projects,
    error: null
  };
}

export async function getProjectWorkspace(projectId: string) {
  if (!isSupabaseConfigured()) {
    const project = mockProjects.find((item) => item.id === projectId) ?? null;
    const assets = mockAssets.filter((item) => item.projectId === projectId);

    return {
      source: "mock" as const,
      user: null,
      project,
      assets,
      error: null
    };
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      source: "supabase" as const,
      user: null,
      project: null,
      assets: [] as Asset[],
      error: null
    };
  }

  const { data: projectRow, error: projectError } = await supabase
    .from("projects")
    .select("id, name, description, tags, created_at")
    .eq("id", projectId)
    .eq("user_id", user.id)
    .single();

  if (projectError || !projectRow) {
    return {
      source: "supabase" as const,
      user,
      project: null,
      assets: [] as Asset[],
      error: projectError?.message ?? null
    };
  }

  const { data: assetRows, error: assetError } = await supabase
    .from("assets")
    .select("id, project_id, title, image_url, thumbnail_url, storage_path, source_type, created_at, tags, analysis_status, analysis_json")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  const assets = (assetRows ?? []).map(mapAssetRow);
  const project = mapProjectRow(projectRow, assets);

  return {
    source: "supabase" as const,
    user,
    project,
    assets,
    error: assetError?.message ?? null
  };
}
