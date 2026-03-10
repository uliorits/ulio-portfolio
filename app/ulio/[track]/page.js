import { notFound } from 'next/navigation';
import PublicFooter from '@/components/public/PublicFooter';
import PublicHeader from '@/components/public/PublicHeader';
import { TRACKS } from '@/lib/constants';
import { getTrackPageData } from '@/lib/services';

const SECTION_TITLES = {
  featuredProjects: 'Featured Projects',
  securityProjects: 'Security Projects / Labs',
  technicalCapabilities: 'Technical Capabilities',
  coreSecurityCapabilities: 'Core Security Capabilities',
  toolsFrameworks: 'Tools & Frameworks',
  certifications: 'Certifications',
  about: 'About',
  aboutApproach: 'Approach',
  resume: 'Resume'
};

function normalizeVisibility(visibility) {
  if (!visibility) {
    return {};
  }

  if (visibility instanceof Map) {
    return Object.fromEntries(visibility.entries());
  }

  return visibility;
}

function groupBySection(skillGroups = []) {
  return skillGroups.reduce((acc, group) => {
    if (!acc[group.sectionKey]) {
      acc[group.sectionKey] = [];
    }

    acc[group.sectionKey].push(group);
    return acc;
  }, {});
}

function isExternalUrl(url = '') {
  return /^https?:\/\//i.test(url);
}

function SectionHeading({ title }) {
  return (
    <div className="editorial-rule-block py-4">
      <h2 className="editorial-section-label">{title}</h2>
    </div>
  );
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const track = resolvedParams.track;

  if (!TRACKS.includes(track)) {
    return {};
  }

  const data = await getTrackPageData(track);
  const settings = data.settings || {};

  return {
    title: `${settings.hero?.name || 'Ulio'} | ${track === 'dev' ? 'Developer Portfolio' : 'Cybersecurity Portfolio'}`,
    description:
      settings.hero?.subtitle ||
      (track === 'dev'
        ? 'Developer and UI engineering portfolio.'
        : 'Cybersecurity engineering and defensive security portfolio.'),
    robots: {
      index: true,
      follow: true
    }
  };
}

export default async function TrackLandingPage({ params }) {
  const resolvedParams = await params;
  const track = resolvedParams.track;

  if (!TRACKS.includes(track)) {
    notFound();
  }

  const data = await getTrackPageData(track);
  const settings = data.settings;

  if (!settings) {
    notFound();
  }

  const visibility = normalizeVisibility(settings.sectionVisibility);
  const sectionOrder = settings.sectionOrder || [];
  const accent = settings.theme?.accentColor || (track === 'sc' ? '#4fe694' : '#33d07a');
  const sectionGroups = groupBySection(data.skillGroups);
  const footerLinks = data.footer?.links || [];
  const socialLinks = settings.socialLinks || [];

  return (
    <div
      id="top"
      className={`public-page min-h-screen overflow-x-hidden ${track === 'dev' ? 'track-dev' : 'track-sc'}`}
      style={{ '--accent': accent }}
    >
      <PublicHeader sectionOrder={sectionOrder} sectionVisibility={visibility} />

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-10 sm:gap-20 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
        <section className="hero-panel hero-glow relative overflow-hidden px-1 py-4 sm:px-2 sm:py-6">
          <div className="pointer-events-none absolute -left-12 top-0 h-56 w-56 rounded-full bg-[color:var(--accent)]/10 blur-3xl" />
          <div className="pointer-events-none absolute right-0 top-12 h-48 w-48 rounded-full bg-[#d8c2ef]/30 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 right-16 h-44 w-44 rounded-full bg-[#e6efb0]/35 blur-3xl" />

          <div className="relative space-y-8 rounded-[2rem] px-4 py-8 sm:px-8 sm:py-12">
            <div className="space-y-4">
              <p className="text-[0.74rem] font-semibold uppercase tracking-[0.24em] text-[#2a2522]">
                {track === 'dev' ? 'Developer Portfolio' : 'Security Portfolio'}
              </p>
              <h1 className="max-w-5xl text-[clamp(2.2rem,12vw,8.8rem)] font-semibold uppercase leading-[0.9] tracking-[-0.06em] text-[#101010]">
                {settings.hero?.role || (track === 'dev' ? 'Full-Stack Developer & UI Engineer' : 'Cybersecurity Engineer')}
              </h1>
              <p className="max-w-3xl text-base font-medium tracking-[-0.02em] text-[#1d1816] sm:text-lg">
                {settings.hero?.name || 'Ulio'}
                <span className="logo-dot">.</span>
              </p>
            </div>

            {settings.hero?.subtitle ? (
              <p className="max-w-2xl text-sm leading-8 text-[#5f5650] sm:text-base">{settings.hero.subtitle}</p>
            ) : null}

            {(settings.hero?.ctas || []).length ? (
              <div className="flex flex-wrap gap-x-6 gap-y-3">
                {settings.hero.ctas.map((cta) => (
                  <a
                    key={`${cta.label}-${cta.url}`}
                    className="editorial-link"
                    href={cta.url}
                    target={isExternalUrl(cta.url) ? '_blank' : undefined}
                    rel={isExternalUrl(cta.url) ? 'noreferrer' : undefined}
                  >
                    {cta.label}
                    <span className="editorial-link-arrow">-&gt;</span>
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        {sectionOrder
          .filter((sectionKey) => visibility[sectionKey] !== false)
          .map((sectionKey) => {
            if (sectionKey === 'featuredProjects' || sectionKey === 'securityProjects') {
              return (
                <section key={sectionKey} id={sectionKey} className="space-y-8">
                  <SectionHeading title={SECTION_TITLES[sectionKey]} />
                  <div className="flex justify-end">
                    <a className="editorial-link" href={`/ulio/${track}/projects`}>
                      View All Projects
                      <span className="editorial-link-arrow">-&gt;</span>
                    </a>
                  </div>
                  {data.projects.length ? (
                    <div className="grid gap-x-8 gap-y-10 md:grid-cols-2">
                      {data.projects.map((project) => (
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
                    <p className="text-sm text-[#5f5650]">No published projects selected yet.</p>
                  )}
                </section>
              );
            }

            if (
              sectionKey === 'technicalCapabilities' ||
              sectionKey === 'coreSecurityCapabilities' ||
              sectionKey === 'toolsFrameworks'
            ) {
              const groups = sectionGroups[sectionKey] || [];

              return (
                <section key={sectionKey} id={sectionKey} className="space-y-8">
                  <SectionHeading title={SECTION_TITLES[sectionKey]} />
                  {groups.length ? (
                    <div className="grid gap-6 md:grid-cols-2">
                      {groups.map((group) => (
                        <article key={group._id} className="space-y-5">
                          <div className="editorial-rule-block py-4">
                            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[#161313]">{group.title}</h3>
                          </div>

                          {group.description ? <p className="text-sm leading-7 text-[#5f5650]">{group.description}</p> : null}

                          <ul className="space-y-3 text-sm font-medium uppercase tracking-[0.1em] text-[#1e1a18]">
                            {(group.skills || []).map((skill) => (
                              <li key={skill._id} className="flex items-start justify-between gap-4 border-b border-black/10 pb-2">
                                <span>{skill.name}</span>
                                {skill.proficiency ? (
                                  <span className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--accent)]">
                                    {skill.proficiency}
                                  </span>
                                ) : null}
                              </li>
                            ))}
                          </ul>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[#5f5650]">No capabilities added yet.</p>
                  )}
                </section>
              );
            }

            if (sectionKey === 'certifications') {
              return (
                <section key={sectionKey} id={sectionKey} className="space-y-8">
                  <SectionHeading title={SECTION_TITLES[sectionKey]} />
                  {data.certifications.length ? (
                    <div className="grid gap-6 md:grid-cols-2">
                      {data.certifications.map((certification) => (
                        <article key={certification._id} className="editorial-card space-y-3 p-5">
                          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--accent)]">
                            {certification.issuer}
                          </p>
                          <h3 className="text-lg font-semibold tracking-[-0.03em] text-[#111111]">{certification.title}</h3>
                          {certification.credentialUrl ? (
                            <a
                              href={certification.credentialUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="editorial-link"
                            >
                              View Credential
                              <span className="editorial-link-arrow">-&gt;</span>
                            </a>
                          ) : null}
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[#5f5650]">No certifications published yet.</p>
                  )}
                </section>
              );
            }

            if (sectionKey === 'about' || sectionKey === 'aboutApproach') {
              return (
                <section key={sectionKey} id={sectionKey} className="space-y-8">
                  <SectionHeading title={settings.about?.heading || SECTION_TITLES[sectionKey]} />
                  <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
                    <div className="max-w-3xl">
                      <p className="text-base leading-8 text-[#5f5650]">
                        {settings.about?.body || 'Update this section from the admin dashboard.'}
                      </p>
                    </div>
                    <div className="editorial-card flex items-center justify-center px-6 py-8">
                      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#2b2521]">
                        {track === 'dev' ? 'Clear systems. Better interfaces.' : 'Defensive thinking. Hardened systems.'}
                      </p>
                    </div>
                  </div>
                </section>
              );
            }

            if (sectionKey === 'resume') {
              return (
                <section key={sectionKey} id={sectionKey} className="space-y-8">
                  <SectionHeading title={SECTION_TITLES[sectionKey]} />
                  {settings.resumeAsset?.url ? (
                    <a className="editorial-link" href={settings.resumeAsset.url} target="_blank" rel="noreferrer">
                      {settings.resumeAsset.label || 'Open Resume'}
                      <span className="editorial-link-arrow">-&gt;</span>
                    </a>
                  ) : (
                    <p className="text-sm text-[#5f5650]">No resume attached yet.</p>
                  )}
                </section>
              );
            }

            return null;
          })}
      </main>

      <PublicFooter links={footerLinks} socialLinks={socialLinks} track={track} />
    </div>
  );
}
