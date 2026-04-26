import { notFound, redirect } from "next/navigation";
import { WorkspaceInteractive } from "@/components/catalog/workspace-interactive";
import { getProjectWorkspace } from "@/lib/data/workspace";
import { isOpenAiVisionConfigured } from "@/lib/openai-vision";
import { isSupabaseConfigured } from "@/lib/supabase/config";

interface ProjectDetailPageProps {
  params: Promise<{
    projectId: string;
  }>;
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const { projectId } = await params;
  const configured = isSupabaseConfigured();
  const visionEnabled = isOpenAiVisionConfigured();
  const { source, user, project, assets, error } = await getProjectWorkspace(projectId);

  if (configured && !user) {
    redirect("/projects");
  }

  if (!project) {
    notFound();
  }

  const usingMock = source === "mock";

  return (
    <>
      {error ? <section className="paper-note border-clay/25 p-5 text-[13px] text-clay">工作台数据读取失败：{error}</section> : null}
      <WorkspaceInteractive project={project} assets={assets} usingMock={usingMock} visionEnabled={visionEnabled} />
    </>
  );
}
