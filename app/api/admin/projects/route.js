import { TRACKS } from '@/lib/constants';
import { connectToDatabase } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { Project } from '@/lib/models';
import { requireAdmin } from '@/lib/request';
import { projectSchema, sanitizeDeep } from '@/lib/validation';

function normalizeObjectId(value) {
  const normalized = String(value || '').trim();
  return /^[a-f0-9]{24}$/i.test(normalized) ? normalized : undefined;
}

function normalizeCoverImage(coverImage) {
  if (!coverImage || typeof coverImage !== 'object') {
    return undefined;
  }

  const normalized = {};
  const assetId = normalizeObjectId(coverImage.assetId);
  const url = String(coverImage.url || '').trim();

  if (assetId && url) {
    normalized.assetId = assetId;
  }

  if (url) {
    normalized.url = url;
  }

  return Object.keys(normalized).length ? normalized : undefined;
}

export async function GET(request) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const url = new URL(request.url);
  const track = url.searchParams.get('track');
  const status = url.searchParams.get('status');

  const query = {};

  if (track && TRACKS.includes(track)) {
    query.track = track;
  }

  if (status && ['draft', 'published'].includes(status)) {
    query.status = status;
  }

  const projects = await Project.find(query).sort({ updatedAt: -1 }).lean();

  return ok(projects);
}

export async function POST(request) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const body = sanitizeDeep(await request.json());
  const parsed = projectSchema.safeParse(body);

  if (!parsed.success) {
    return fail('Validation failed for project.', 400, {
      details: parsed.error.flatten()
    });
  }

  const normalizedProject = {
    ...parsed.data
  };

  if (Object.prototype.hasOwnProperty.call(body, 'coverImage')) {
    const normalizedCoverImage = normalizeCoverImage(parsed.data.coverImage);

    if (normalizedCoverImage) {
      normalizedProject.coverImage = normalizedCoverImage;
    } else {
      delete normalizedProject.coverImage;
    }
  }

  try {
    const created = await Project.create(normalizedProject);
    return ok(created.toObject(), 201);
  } catch (error) {
    if (error?.code === 11000) {
      return fail('A project with this slug already exists for this track.', 409);
    }

    return fail('Could not create project.', 500);
  }
}
