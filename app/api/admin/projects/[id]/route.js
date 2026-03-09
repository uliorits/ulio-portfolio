import { connectToDatabase } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { Project, TrackSettings } from '@/lib/models';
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

export async function GET(_request, { params }) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const resolvedParams = await params;
  const project = await Project.findById(resolvedParams.id).lean();

  if (!project) {
    return fail('Project not found.', 404);
  }

  return ok(project);
}

export async function PUT(request, { params }) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const resolvedParams = await params;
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
  const update = {
    $set: normalizedProject
  };

  if (Object.prototype.hasOwnProperty.call(body, 'coverImage')) {
    const normalizedCoverImage = normalizeCoverImage(parsed.data.coverImage);

    if (normalizedCoverImage) {
      normalizedProject.coverImage = normalizedCoverImage;
    } else {
      delete normalizedProject.coverImage;
      update.$unset = {
        coverImage: 1
      };
    }
  }

  try {
    const updated = await Project.findByIdAndUpdate(resolvedParams.id, update, { new: true }).lean();

    if (!updated) {
      return fail('Project not found.', 404);
    }

    return ok(updated);
  } catch (error) {
    if (error?.code === 11000) {
      return fail('A project with this slug already exists for this track.', 409);
    }

    return fail('Could not update project.', 500);
  }
}

export async function DELETE(_request, { params }) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const resolvedParams = await params;
  const deleted = await Project.findByIdAndDelete(resolvedParams.id).lean();

  if (!deleted) {
    return fail('Project not found.', 404);
  }

  await TrackSettings.updateMany(
    {},
    {
      $pull: {
        featuredProjectIds: deleted._id
      }
    }
  );

  return ok({ deleted: true });
}
