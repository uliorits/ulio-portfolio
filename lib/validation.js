import { z } from 'zod';
import { BLOCK_TYPES, TRACKS } from '@/lib/constants';

function isAllowedLinkValue(value = '') {
  const normalized = String(value).trim();

  if (!normalized) {
    return false;
  }

  if (
    normalized.startsWith('/') ||
    normalized.startsWith('#') ||
    normalized.startsWith('./') ||
    normalized.startsWith('../') ||
    normalized.startsWith('mailto:') ||
    normalized.startsWith('tel:')
  ) {
    return true;
  }

  try {
    const parsed = new URL(normalized);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const linkSchema = z.object({
  label: z.string().min(1).max(80),
  url: z.string().max(500).refine((value) => isAllowedLinkValue(value), {
    message: 'Link must be http(s), internal path, anchor, mailto, or tel.'
  })
});

export const loginSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(8).max(200)
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(12).max(200),
  confirmNewPassword: z.string().min(12).max(200)
});

export const globalSettingsSchema = z.object({
  identity: z.object({
    name: z.string().min(1).max(120),
    email: z.string().email().or(z.literal('')),
    phone: z.string().max(50),
    location: z.string().max(120),
    tagline: z.string().max(200)
  }),
  contact: z.object({
    website: z.string().url().or(z.literal('')),
    github: z.string().url().or(z.literal('')),
    linkedin: z.string().url().or(z.literal(''))
  })
});

export const trackSettingsSchema = z.object({
  track: z.enum(TRACKS),
  hero: z.object({
    name: z.string().min(1).max(120),
    role: z.string().max(140),
    subtitle: z.string().max(280),
    ctas: z.array(linkSchema).max(8)
  }),
  sectionVisibility: z.record(z.boolean()),
  sectionOrder: z.array(z.string().min(1).max(80)).max(20),
  socialLinks: z.array(linkSchema).max(12),
  resumeAsset: z
    .object({
      assetId: z.string().optional(),
      url: z.string().url().or(z.literal('')),
      label: z.string().max(120)
    })
    .optional(),
  featuredProjectIds: z.array(z.string()).max(5),
  theme: z.object({
    accentColor: z.string().regex(/^#([0-9a-fA-F]{6})$/)
  }),
  about: z.object({
    heading: z.string().max(120),
    body: z.string().max(2000)
  })
});

export const blockSchema = z.object({
  id: z.string().min(1).max(100),
  type: z.enum(BLOCK_TYPES),
  data: z.record(z.any())
});

export const projectSchema = z.object({
  track: z.enum(TRACKS),
  title: z.string().min(1).max(140),
  slug: z.string().min(1).max(160).regex(/^[a-z0-9-]+$/),
  summary: z.string().max(600),
  tags: z.array(z.string().min(1).max(40)).max(20),
  status: z.enum(['draft', 'published']),
  featured: z.boolean(),
  coverImage: z
    .object({
      assetId: z.string().optional(),
      url: z.string().url().or(z.literal(''))
    })
    .optional(),
  blocks: z.array(blockSchema).max(200)
});

export const skillGroupSchema = z.object({
  track: z.enum(TRACKS),
  sectionKey: z.string().min(1).max(80),
  title: z.string().min(1).max(120),
  description: z.string().max(500),
  order: z.number().int().min(0).max(999)
});

export const skillSchema = z.object({
  track: z.enum(TRACKS),
  groupId: z.string().min(1),
  name: z.string().min(1).max(120),
  proficiency: z.string().max(80),
  tags: z.array(z.string().max(40)).max(20),
  order: z.number().int().min(0).max(999)
});

export const certificationSchema = z.object({
  track: z.literal('sc').default('sc'),
  title: z.string().min(1).max(140),
  issuer: z.string().min(1).max(140),
  issuedOn: z.string().optional(),
  expiresOn: z.string().optional(),
  credentialUrl: z.string().url().or(z.literal('')),
  order: z.number().int().min(0).max(999),
  status: z.enum(['draft', 'published']),
  badgeAsset: z
    .object({
      assetId: z.string().optional(),
      url: z.string().url().or(z.literal(''))
    })
    .optional()
});

export function sanitizeString(value = '') {
  return String(value)
    .replace(/<script.*?>.*?<\/script>/gi, '')
    .replace(/\u0000/g, '')
    .trim();
}

export function sanitizeDeep(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeDeep(item));
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, sanitizeDeep(entry)])
    );
  }

  if (typeof value === 'string') {
    return sanitizeString(value);
  }

  return value;
}
