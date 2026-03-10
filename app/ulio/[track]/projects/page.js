import { notFound } from 'next/navigation';
import PublicFooter from '@/components/public/PublicFooter';
import PublicHeader from '@/components/public/PublicHeader';
import { TRACKS } from '@/lib/constants';
import { getPublishedProjectsByTrack, getTrackPageData } from '@/lib/services';

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const track = resolvedParams.track;

  if (!TRACKS.includes(track)) {
    return {};
  }

  return {
    title: `All Projects | ${track === 'dev' ? 'Developer Portfolio' : 'Cybersecurity Portfolio'}`,
    description:
      track === 'dev' ? 'A complete archive of published development projects.' : 'A complete archive of published security projects and labs.',
    robots: {
      index: true,
      follow: true
    }
  };
}

export default async function TrackProjectsIndexPage({ params }) {
  const resolvedParams = await params;
  const track = resolvedParams.track;

  if (!TRACKS.includes(track)) {
    notFound();
  }

  const pageData = await getTrackPageData(track);
  const projects = await getPublishedProjectsByTrack(track);
  const settings = pageData.settings;

  if (!settings) {
    notFound();
  }

  const accent = settings.theme?.accentColor || (track === 'sc' ? '#72bf57' : '#86cb47');
  const footerLinks = pageData.footer?.links || [];
  const socialLinks = settings.socialLinks || [];
  const navItems = [
    {
      key: 'portfolio',
      label: 'Back To Portfolio',
      href: `/ulio/${track}`
    },
    {
      key: 'all-projects',
      label: 'All Projects',
      href: '#all-projects'
    },
    {
      key: 'footer-contact',
      label: 'Contacts',
      href: '#footer-contact'
    }
  ];

  return (
    <div
      className={`public-page min-h-screen overflow-x-hidden ${track === 'dev' ? 'track-dev' : 'track-sc'}`}
      style={{ '--accent': accent }}
    >
      <PublicHeader navItems={navItems} />

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 sm:gap-12 sm:px-6 lg:px-8 lg:py-14">
        <section className="hero-panel hero-glow relative overflow-hidden px-1 py-4 sm:px-2 sm:py-6">
          <div className="pointer-events-none absolute -left-12 top-0 h-56 w-56 rounded-full bg-[color:var(--accent)]/10 blur-3xl" />
          <div className="pointer-events-none absolute right-0 top-12 h-48 w-48 rounded-full bg-[#d8c2ef]/30 blur-3xl" />

          <div className="relative space-y-6 rounded-[2rem] px-4 py-8 sm:px-8 sm:py-12">
            <p className="text-[0.74rem] font-semibold uppercase tracking-[0.24em] text-[#2a2522]">
              {track === 'dev' ? 'Project Archive' : 'Security Archive'}
            </p>
            <h1 className="max-w-5xl text-[clamp(2rem,10vw,6.8rem)] font-semibold uppercase leading-[0.92] tracking-[-0.06em] text-[#101010]">
              All Projects
            </h1>
            <p className="max-w-3xl text-sm leading-8 text-[#5f5650] sm:text-base">
              Every published {track === 'dev' ? 'product and engineering case study' : 'security project and lab'} in one place.
            </p>
          </div>
        </section>

        <section id="all-projects" className="space-y-8">
          <div className="editorial-rule-block py-4">
            <h2 className="editorial-section-label">Published Work</h2>
          </div>

          {projects.length ? (
            <div className="grid gap-x-8 gap-y-10 md:grid-cols-2">
              {projects.map((project) => (
                <article key={project._id} className="space-y-4">
                  <a
                    href={`/ulio/${track}/projects/${project.slug}`}
                    className="editorial-frame block overflow-hidden p-4 transition hover:-translate-y-0.5"
                  >
                    {project.coverImage?.url ? (
                      <img
                        src={project.coverImage.url}
                        alt={project.title}
                        className="block h-auto w-full rounded-[1.1rem] border border-black/10"
                      />
                    ) : (
                      <div className="flex min-h-52 items-center justify-center rounded-[1.1rem] border border-dashed border-black/20 bg-white/50 px-6 py-10 text-sm font-medium uppercase tracking-[0.18em] text-[#5f5650] sm:min-h-60">
                        {project.title}
                      </div>
                    )}
                  </a>

                  <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <h3 className="text-lg font-semibold tracking-[-0.03em] text-[#111111]">{project.title}</h3>
                        <p className="text-sm leading-7 text-[#5f5650]">{project.summary || 'Project summary coming soon.'}</p>
                      </div>

                      {(project.tags || []).length ? (
                        <div className="flex flex-wrap gap-2">
                          {(project.tags || []).map((tag) => (
                            <span
                              key={`${project._id}-${tag}`}
                              className="rounded-full border border-black/10 bg-white/55 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[#3a322e]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>

                    <a className="editorial-link sm:justify-self-end" href={`/ulio/${track}/projects/${project.slug}`}>
                      Go To Project
                      <span className="editorial-link-arrow">-&gt;</span>
                    </a>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#5f5650]">No published projects yet.</p>
          )}
        </section>
      </main>

      <PublicFooter links={footerLinks} socialLinks={socialLinks} track={track} />
    </div>
  );
}
