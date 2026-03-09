export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/ulio/dev', '/ulio/sc', '/ulio/dev/projects/', '/ulio/sc/projects/'],
        disallow: ['/admin', '/api/admin']
      }
    ]
  };
}
