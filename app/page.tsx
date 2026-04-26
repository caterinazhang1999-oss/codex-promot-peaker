import Link from "next/link";
import { CatalogFigure, ColorDots, getVisualForId } from "@/components/catalog/catalog-primitives";
import { mockAssets, mockGroupRun, mockProjects } from "@/lib/mock-data";

function ProjectTile({
  project
}: {
  project: (typeof mockProjects)[number];
}) {
  const visual = getVisualForId(project.id);

  return (
    <Link href={`/projects/${project.id}`} className="block">
      <article className="group">
        <div className="catalog-frame aspect-square border border-black/8 p-6 transition duration-300 group-hover:bg-[#ebe8e2]">
          <CatalogFigure variant={visual.variant} />
        </div>
        <div className="border-x border-b border-black/8 px-3 pb-3 pt-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="catalog-title">{project.name}</p>
              <p className="catalog-price mt-1">{project.totalAssets} visual references</p>
            </div>
            <p className="catalog-meta">{project.lastActivityAt}</p>
          </div>
          <p className="mt-2 max-w-[24ch] text-[11px] leading-5 text-black/54">{project.description}</p>
          <ColorDots colors={visual.colors} />
        </div>
      </article>
    </Link>
  );
}

function ReferenceTile({
  asset
}: {
  asset: (typeof mockAssets)[number];
}) {
  const visual = getVisualForId(asset.id);

  return (
    <article>
      <div className="catalog-frame aspect-square border border-black/8 p-6">
        <CatalogFigure variant={visual.variant} />
      </div>
      <div className="border-x border-b border-black/8 px-3 pb-3 pt-2">
        <p className="catalog-title">{asset.title}</p>
        <p className="catalog-price mt-1">{asset.analysis.styleName}</p>
        <ColorDots colors={visual.colors} />
      </div>
    </article>
  );
}

export default function HomePage() {
  return (
    <div className="space-y-12">
      <section className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="pt-2">
          <p className="micro-label">Current Collection</p>
          <h1 className="mt-3 max-w-5xl text-[56px] font-medium leading-[0.96] tracking-[-0.07em]">
            A minimal archive for image prompts, grouped references, and soft-industrial product research.
          </h1>
        </div>
        <div className="section-rule pt-6">
          <p className="text-[13px] leading-7 text-black/56">
            Inspired by quiet product catalogs: pale panels, precise labels, soft object staging, and an interface that feels more like a curated index than a dashboard.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 text-[12px] uppercase tracking-[0.18em] text-black/62">
            <Link href="/projects" className="border border-black px-4 py-3 transition hover:bg-black hover:text-white">
              Open Archive
            </Link>
            <Link href="/projects/proj_editorial" className="border border-black/12 px-4 py-3 transition hover:border-black/28">
              View Workspace
            </Link>
          </div>
        </div>
      </section>

      <section className="section-rule pt-8">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="micro-label">Project Index</p>
            <h2 className="mt-2 text-[24px] font-medium tracking-[-0.04em]">Current Projects</h2>
          </div>
          <p className="catalog-meta max-w-md text-right">
            Every project appears like an object in a catalog: clear frame, tiny metadata, restrained color accents.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {mockProjects.map((project) => (
            <ProjectTile key={project.id} project={project} />
          ))}
        </div>
      </section>

      <section className="section-rule pt-8">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="micro-label">Reference Samples</p>
            <h2 className="mt-2 text-[24px] font-medium tracking-[-0.04em]">Single Image Language</h2>
          </div>
          <p className="catalog-meta max-w-md text-right">
            Neutral fields, one centered object, tiny descriptors, and small color swatches become the dominant rhythm.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {mockAssets.map((asset) => (
            <ReferenceTile key={asset.id} asset={asset} />
          ))}
        </div>
      </section>

      <section className="section-rule grid gap-8 pt-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="paper-note p-5">
          <p className="micro-label">Group Signal</p>
          <h3 className="mt-3 text-[24px] font-medium tracking-[-0.04em]">{mockGroupRun.title}</h3>
          <p className="mt-3 max-w-2xl text-[13px] leading-7 text-black/58">{mockGroupRun.summary}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {mockGroupRun.keywords.map((keyword) => (
              <span key={keyword} className="border border-black/8 px-3 py-2 text-[11px] text-black/62">
                {keyword}
              </span>
            ))}
          </div>
        </div>
        <div className="paper-note flex items-end p-5">
          <p className="text-[13px] leading-7 text-black/58">
            The current product preview now leans toward catalog calm rather than dashboard density: white paper, pale shelves, object-centered modules, and one dark block at the bottom to anchor the whole page.
          </p>
        </div>
      </section>
    </div>
  );
}
