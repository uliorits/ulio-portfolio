function isExternalUrl(url = '') {
  return /^https?:\/\//i.test(url);
}

export default function PublicFooter({ links = [], socialLinks = [] }) {
  return (
    <footer id="footer-contact" className="pb-14 pt-10 sm:pb-16">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="editorial-rule" />

        <div className="grid gap-10 pt-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            <p className="text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[#161313]">Contact Links</p>
            {links.length ? (
              <div className="grid gap-3">
                {links.map((link) => (
                  <a
                    key={`${link.label}-${link.url}`}
                    href={link.url}
                    target={isExternalUrl(link.url) ? '_blank' : undefined}
                    rel={isExternalUrl(link.url) ? 'noreferrer' : undefined}
                    className="w-fit text-sm font-medium text-[#1b1715] underline decoration-black/45 underline-offset-4 transition hover:text-[color:var(--accent)]"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-sm editorial-muted">Add footer links from the admin dashboard.</p>
            )}
          </div>

          <div className="space-y-5 lg:text-right">
            <p className="text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[#161313]">Social</p>
            {socialLinks.length ? (
              <div className="flex flex-wrap gap-3 lg:justify-end">
                {socialLinks.map((link) => (
                  <a
                    key={`${link.label}-${link.url}`}
                    href={link.url}
                    target={isExternalUrl(link.url) ? '_blank' : undefined}
                    rel={isExternalUrl(link.url) ? 'noreferrer' : undefined}
                    className="editorial-card px-4 py-3 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[#161313] transition hover:border-black/30 hover:text-[color:var(--accent)]"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-sm editorial-muted">Add social links for this track from admin.</p>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
