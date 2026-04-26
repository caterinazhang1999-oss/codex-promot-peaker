import Link from "next/link";
import { MagicLinkForm } from "@/components/auth/magic-link-form";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { CatalogFigure, ColorDots, getVisualForId } from "@/components/catalog/catalog-primitives";
import { CreateProjectForm } from "@/components/projects/create-project-form";
import { listProjectsForCurrentUser } from "@/lib/data/workspace";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default async function ProjectsPage() {
  const configured = isSupabaseConfigured();
  const { source, user, projects, error } = await listProjectsForCurrentUser();
  const usingMock = source === "mock";

  return (
    <div className="space-y-10">
      <section className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <p className="micro-label">Archive</p>
          <h1 className="mt-3 text-[48px] font-medium leading-[0.98] tracking-[-0.06em]">
            Projects displayed as a quiet searchable catalog.
          </h1>
        </div>
        <div className="section-rule pt-6">
          <p className="text-[13px] leading-7 text-black/56">
            The archive page keeps operational tools secondary. First you see the collection, then the metadata, then the controls.
          </p>
        </div>
      </section>

      {!configured ? (
        <section className="paper-note p-5">
          <p className="micro-label">Mock Mode</p>
          <p className="mt-3 text-[13px] leading-7 text-black/58">
            Supabase 还没有配置完成，所以当前项目列表先用本地示例数据预览风格。等你填好 `.env.local` 并执行 SQL 后，这里会切换到真实项目。
          </p>
        </section>
      ) : null}

      {configured && !user ? (
        <section className="grid gap-4 lg:grid-cols-[0.75fr_1.25fr]">
          <div className="paper-note p-5">
            <p className="micro-label">Sign In</p>
            <h2 className="mt-3 text-[24px] font-medium tracking-[-0.04em]">Magic Link Login</h2>
            <p className="mt-3 text-[13px] leading-7 text-black/58">
              使用 Supabase 邮箱链接登录。登录后，这个页面会切到你的真实项目，而不是示例目录。
            </p>
          </div>
          <div className="paper-note p-5">
            <MagicLinkForm />
          </div>
        </section>
      ) : null}

      {user ? (
        <section className="grid gap-4 lg:grid-cols-[0.7fr_1.3fr]">
          <div className="paper-note p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="micro-label">Session</p>
                <h2 className="mt-3 text-[24px] font-medium tracking-[-0.04em]">{user.email ?? "Signed In"}</h2>
                <p className="mt-3 text-[13px] leading-7 text-black/58">
                  这里已经接入真实登录态。下一步上传和资产分析也会逐步替换成数据库与 Storage 数据。
                </p>
              </div>
              <SignOutButton />
            </div>
          </div>
          <CreateProjectForm />
        </section>
      ) : null}

      {error ? (
        <section className="paper-note border-clay/25 p-5 text-[13px] text-clay">项目读取失败：{error}</section>
      ) : null}

      <section className="section-rule pt-8">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="micro-label">{usingMock ? "Sample Projects" : "User Projects"}</p>
            <h2 className="mt-2 text-[24px] font-medium tracking-[-0.04em]">
              {projects.length > 0 ? "Project Index" : "No Projects Yet"}
            </h2>
          </div>
          <p className="catalog-meta max-w-md text-right">
            Each project preview is treated like a single researched object: one pale field, one quiet figure, one concise label.
          </p>
        </div>

        {projects.length === 0 && user ? (
          <div className="paper-note p-8 text-[13px] leading-7 text-black/58">
            你还没有真实项目。使用上面的创建表单后，这里会直接出现新的项目条目。
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {projects.map((project) => {
            const visual = getVisualForId(project.id);

            return (
              <Link key={project.id} href={`/projects/${project.id}`} className="block">
                <article className="group">
                  <div className="catalog-frame aspect-square border border-black/8 p-6 transition duration-300 group-hover:bg-[#ebe8e2]">
                    <CatalogFigure variant={visual.variant} />
                  </div>
                  <div className="border-x border-b border-black/8 px-3 pb-3 pt-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="catalog-title">{project.name}</p>
                        <p className="catalog-price mt-1">{project.totalAssets} references</p>
                      </div>
                      <p className="catalog-meta">{project.lastActivityAt}</p>
                    </div>
                    <p className="mt-2 max-w-[22ch] text-[11px] leading-5 text-black/54">
                      {project.description || "No description yet"}
                    </p>
                    <ColorDots colors={visual.colors} />
                  </div>
                </article>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
