import { TRACKS } from '@/lib/constants';
import { connectToDatabase } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { FooterLinks, TrackSettings } from '@/lib/models';
import { requireAdmin } from '@/lib/request';
import { sanitizeDeep, trackSettingsSchema } from '@/lib/validation';

function normalizeObjectId(value) {
  const normalized = String(value || '').trim();
  return /^[a-f0-9]{24}$/i.test(normalized) ? normalized : undefined;
}

function sanitizeLinks(links = []) {
  return links
    .filter((link) => link?.label && link?.url)
    .map((link) => ({
      label: String(link.label).trim(),
      url: String(link.url).trim()
    }));
}

function normalizeResumeAsset(resumeAsset) {
  if (!resumeAsset || typeof resumeAsset !== 'object') {
    return undefined;
  }

  const normalized = {};
  const assetId = normalizeObjectId(resumeAsset.assetId);
  const url = String(resumeAsset.url || '').trim();
  const label = String(resumeAsset.label || '').trim();

  if (assetId && url) {
    normalized.assetId = assetId;
  }

  if (url) {
    normalized.url = url;
  }

  if (label) {
    normalized.label = label;
  }

  return Object.keys(normalized).length ? normalized : undefined;
}

export async function GET(_request, { params }) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  const resolvedParams = await params;
  const track = resolvedParams.track;

  if (!TRACKS.includes(track)) {
    return fail('Invalid track.', 400);
  }

  await connectToDatabase();

  const [settings, footer] = await Promise.all([
    TrackSettings.findOne({ track }).lean(),
    FooterLinks.findOne({ track }).lean()
  ]);

  return ok({ settings, footer });
}

export async function PUT(request, { params }) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  const resolvedParams = await params;
  const track = resolvedParams.track;

  if (!TRACKS.includes(track)) {
    return fail('Invalid track.', 400);
  }

  await connectToDatabase();

  const body = sanitizeDeep(await request.json());
  const payload = {
    ...body,
    track
  };

  const parsed = trackSettingsSchema.safeParse(payload);

  if (!parsed.success) {
    return fail('Validation failed for track settings.', 400, {
      details: parsed.error.flatten()
    });
  }

  const footerLinks = sanitizeLinks(body.footerLinks || []);
  const hasResumeAsset = Object.prototype.hasOwnProperty.call(body, 'resumeAsset');
  const normalizedSettings = {
    ...parsed.data
  };
  const update = {
    $set: normalizedSettings
  };

  if (hasResumeAsset) {
    const normalizedResumeAsset = normalizeResumeAsset(parsed.data.resumeAsset);

    if (normalizedResumeAsset) {
      normalizedSettings.resumeAsset = normalizedResumeAsset;
    } else {
      delete normalizedSettings.resumeAsset;
      update.$unset = {
        resumeAsset: 1
      };
    }
  }

  const settings = await TrackSettings.findOneAndUpdate(
    { track },
    update,
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    }
  ).lean();

  const footer = await FooterLinks.findOneAndUpdate(
    { track },
    {
      $set: {
        track,
        links: footerLinks
      }
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    }
  ).lean();

  return ok({ settings, footer });
}
