import { notFound } from 'next/navigation';
import HiddenAdminTrigger from '@/components/public/HiddenAdminTrigger';
import ProjectBlockRenderer from '@/components/public/ProjectBlockRenderer';
import { TRACKS } from '@/lib/constants';
import { getProjectByTrackSlug } from '@/lib/services';

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const track = resolvedParams.track;
  const slug = resolvedParams.slug;

  if (!TRACKS.includes(track)) {
    return {};
  }

  const project = await getProjectByTrackSlug(track, slug);

  if (!project) {
    return {
      title: 'Project Not Found',
      robots: {
        index: false,
        follow: false
      }
    };
  }

  return {
    title: `${project.title} | Ulio`,
    description: project.summary,
    robots: {
      index: true,
      follow: true
    }
  };
}

export default async function TrackProjectPage({ params }) {
  const resolvedParams = await params;
  const track = resolvedParams.track;
  const slug = resolvedParams.slug;

  if (!TRACKS.includes(track)) {
    notFound();
  }

  const project = await getProjectByTrackSlug(track, slug);

  if (!project) {
    notFound();
  }

  return (
    <div className={`public-page min-h-screen ${track === 'dev' ? 'track-dev' : 'track-sc'}`}>
      <header className="pt-6 sm:pt-8">
        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center">
              <HiddenAdminTrigger />
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <a
                href={`/ulio/${track}/projects`}
                className="text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[#161313] underline underline-offset-4 transition hover:text-[color:var(--accent)]"
              >
                All Projects
              </a>
              <a
                href={`/ulio/${track}`}
                className="text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[#161313] underline underline-offset-4 transition hover:text-[color:var(--accent)]"
              >
                Back To Portfolio
              </a>
            </div>
          </div>
          <div className="mt-5 editorial-rule" />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-10 sm:gap-12 sm:px-6 lg:px-8 lg:py-14">
        <article className="space-y-6">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[#2a2522]">
            {track === 'dev' ? 'Project Case Study' : 'Security Project'}
          </p>
          <h1 className="max-w-4xl text-[clamp(3rem,9vw,6rem)] font-semibold uppercase leading-[0.92] tracking-[-0.08em] text-[#101010]">
            {project.title}
          </h1>
          {project.summary ? <p className="max-w-3xl text-base leading-8 text-[#5f5650] sm:text-lg">{project.summary}</p> : null}
          {(project.tags || []).length ? (
            <div className="flex flex-wrap gap-2">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-black/10 bg-white/55 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[#2b2521]"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </article>

        {project.coverImage?.url ? (
          <div className="editorial-frame overflow-hidden p-4">
            <img src={project.coverImage.url} alt={project.title} className="block h-auto w-full rounded-[1.15rem] border border-black/10" />
          </div>
        ) : null}

        <section className="editorial-frame space-y-6 p-6 sm:p-8">
          {(project.blocks || []).map((block) => (
            <ProjectBlockRenderer key={block.id} block={block} />
          ))}
        </section>
      </main>
    </div>
  );
}
