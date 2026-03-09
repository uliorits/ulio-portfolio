export const TRACKS = ['dev', 'sc'];

export const TRACK_LABELS = {
  dev: 'Developer Portfolio',
  sc: 'Cybersecurity Portfolio'
};

export const DEFAULT_SECTION_CONFIG = {
  dev: {
    order: ['featuredProjects', 'technicalCapabilities', 'about', 'resume'],
    visibility: {
      featuredProjects: true,
      technicalCapabilities: true,
      about: true,
      resume: true
    }
  },
  sc: {
    order: ['coreSecurityCapabilities', 'securityProjects', 'certifications', 'toolsFrameworks', 'aboutApproach'],
    visibility: {
      coreSecurityCapabilities: true,
      securityProjects: true,
      certifications: true,
      toolsFrameworks: true,
      aboutApproach: true
    }
  }
};

export const BLOCK_TYPES = [
  'heading',
  'paragraph',
  'image',
  'videoEmbed',
  'fileAttachment',
  'list',
  'codeBlock',
  'divider',
  'callout'
];

export const COOKIE_NAME = 'ulio_admin';

export const ADMIN_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024;

export const ALLOWED_UPLOAD_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'application/pdf',
  'text/plain',
  'application/zip',
  'application/x-zip-compressed'
];
