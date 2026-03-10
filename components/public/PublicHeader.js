'use client';

import { useMemo, useState } from 'react';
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

function buildDefaultNavItems(sectionOrder, visibility) {
  return [
    {
      key: 'top',
      label: 'Home',
      href: '#top'
    },
    ...sectionOrder
      .filter((key) => visibility[key] !== false)
      .map((key) => ({
        key,
        label: SECTION_LABELS[key] || key,
        href: `#${key}`
      })),
    {
      key: 'footer-contact',
      label: 'Contacts',
      href: '#footer-contact'
    }
  ];
}

function normalizeNavItems(items = []) {
  return items
    .map((item) => ({
      key: item.key || item.label,
      label: item.label,
      href: item.href || (item.key ? `#${item.key}` : '#')
    }))
    .filter((item) => item.key && item.label && item.href);
}

export default function PublicHeader({ sectionOrder = [], sectionVisibility = {}, navItems = [] }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const visibility = normalizeVisibility(sectionVisibility);
  const resolvedNavItems = useMemo(() => {
    if (navItems.length) {
      return normalizeNavItems(navItems);
    }

    return buildDefaultNavItems(sectionOrder, visibility);
  }, [navItems, sectionOrder, visibility]);

  return (
    <header className="pt-6 sm:pt-8">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center">
              <HiddenAdminTrigger />
            </div>
          </div>

          {resolvedNavItems.length ? (
            <button
              type="button"
              className="btn-secondary px-3 py-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.2em] md:hidden"
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              Menu
            </button>
          ) : null}
        </div>

        {resolvedNavItems.length ? (
          <>
            <nav className="mt-5 hidden flex-wrap items-center gap-x-5 gap-y-2 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[#161313] md:flex">
              {resolvedNavItems.map((item) => (
                <a key={item.key} href={item.href} className="opacity-80 transition hover:opacity-100">
                  {item.label}
                </a>
              ))}
            </nav>

            {mobileOpen ? (
              <nav className="mt-4 grid gap-2 rounded-2xl border border-black/10 bg-white/45 p-4 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-[#161313] md:hidden">
                {resolvedNavItems.map((item) => (
                  <a
                    key={`mobile-${item.key}`}
                    href={item.href}
                    className="w-fit opacity-85 transition hover:opacity-100"
                    onClick={() => setMobileOpen(false)}
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            ) : null}
          </>
        ) : null}

        <div className="mt-5 editorial-rule" />
      </div>
    </header>
  );
}
