import { mockAssets, mockProjects } from "@/lib/mock-data";
import { Asset, AssetAnalysis, Project } from "@/lib/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

interface ProjectRow {
  id: string;
  name: string;
  description: string | null;
  tags: string[] | null;
  created_at: string;
}

interface AssetRow {
  id: string;
  project_id: string;
  title: string | null;
  source_type: "PASTE" | "UPLOAD" | "URL_IMPORT" | null;
  created_at: string;
  tags: string[] | null;
  analysis_status: "ready" | "pending" | null;
  analysis_json: Partial<AssetAnalysis> | null;
}

function fallbackAnalysis(): AssetAnalysis {
  return {
    styleName: "Pending Analysis",
    mood: "awaiting analysis",
    palette: [],
    materials: [],
    composition: [],
    prompt: "This asset has not been analyzed yet.",
    negativePrompt: ""
  };
}

function mapAssetRow(row: AssetRow): Asset {
  const analysis = row.analysis_json;

  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title ?? "Untitled Asset",
    createdAt: row.created_at,
    sourceType: row.source_type ?? "UPLOAD",
    analysisStatus: row.analysis_status ?? "pending",
    imageHint: "",
    tags: row.tags ?? [],
    analysis: {
      ...fallbackAnalysis(),
      ...analysis,
      palette: Array.isArray(analysis?.palette) ? analysis.palette : [],
      materials: Array.isArray(analysis?.materials) ? analysis.materials : [],
      composition: Array.isArray(analysis?.composition) ? analysis.composition : []
    }
  };
}

function mapProjectRow(row: ProjectRow, assets: Asset[]): Project {
  const lastActivityAt = assets[0]?.createdAt ?? row.created_at;

  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    cover: "",
    tags: row.tags ?? [],
    totalAssets: assets.length,
    lastActivityAt: lastActivityAt.slice(0, 10)
  };
}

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
      .select("id, project_id, title, source_type, created_at, tags, analysis_status, analysis_json")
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
    .select("id, project_id, title, source_type, created_at, tags, analysis_status, analysis_json")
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
