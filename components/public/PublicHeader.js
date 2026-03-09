import HiddenAdminTrigger from '@/components/public/HiddenAdminTrigger';

const SECTION_LABELS = {
  featuredProjects: 'Featured Projects',
  securityProjects: 'Security Projects',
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

export default function PublicHeader({ track, sectionOrder = [], sectionVisibility = {} }) {
  const visibility = normalizeVisibility(sectionVisibility);

  const navItems = [
    {
      key: 'top',
      label: 'Home'
    },
    ...sectionOrder
      .filter((key) => visibility[key] !== false)
      .map((key) => ({
        key,
        label: SECTION_LABELS[key] || key
      })),
    {
      key: 'footer-contact',
      label: 'Contacts'
    }
  ];

  return (
    <header className="pt-6 sm:pt-8">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center">
              <HiddenAdminTrigger />
            </div>

            <div className="flex items-center gap-4 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#161313] lg:hidden">
              <a href="/ulio/dev" className={track === 'dev' ? 'underline underline-offset-4' : 'opacity-65 transition hover:opacity-100'}>
                Dev
              </a>
              <a href="/ulio/sc" className={track === 'sc' ? 'underline underline-offset-4' : 'opacity-65 transition hover:opacity-100'}>
                Security
              </a>
            </div>
          </div>

          {navItems.length ? (
            <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#161313]">
              {navItems.map((item) => (
                <a key={item.key} href={`#${item.key}`} className="opacity-80 transition hover:opacity-100">
                  {item.label}
                </a>
              ))}
            </nav>
          ) : null}

          <div className="hidden items-center gap-5 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#161313] lg:flex">
            <a href="/ulio/dev" className={track === 'dev' ? 'underline underline-offset-4' : 'opacity-65 transition hover:opacity-100'}>
              Dev
            </a>
            <a href="/ulio/sc" className={track === 'sc' ? 'underline underline-offset-4' : 'opacity-65 transition hover:opacity-100'}>
              Security
            </a>
          </div>
        </div>

        <div className="mt-5 editorial-rule" />
      </div>
    </header>
  );
}
