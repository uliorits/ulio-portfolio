import cloudinary from '@/lib/cloudinary';
import { connectToDatabase } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { Asset, Project, TrackSettings } from '@/lib/models';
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

function hasCloudinaryConfig() {
  return Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

function collectProjectAssetUrls(project) {
  const urls = new Set();

  if (project?.coverImage?.url) {
    urls.add(String(project.coverImage.url).trim());
  }

  (project?.blocks || []).forEach((block) => {
    const maybeUrl = block?.data?.url;

    if (typeof maybeUrl === 'string' && maybeUrl.trim()) {
      urls.add(maybeUrl.trim());
    }
  });

  return Array.from(urls);
}

function parseCloudinaryReference(url) {
  try {
    const parsed = new URL(url);

    if (!parsed.hostname.includes('res.cloudinary.com')) {
      return null;
    }

    const segments = parsed.pathname.split('/').filter(Boolean);
    const uploadIndex = segments.findIndex((segment) => segment === 'upload');

    if (uploadIndex < 2) {
      return null;
    }

    const resourceType = ['image', 'video', 'raw'].includes(segments[uploadIndex - 1]) ? segments[uploadIndex - 1] : 'image';
    const remainder = segments.slice(uploadIndex + 1);

    if (remainder[0] && /^v\d+$/.test(remainder[0])) {
      remainder.shift();
    }

    const filename = remainder.join('/');
    const publicId = filename.replace(/\.[^/.?#]+$/, '');

    if (!publicId) {
      return null;
    }

    return {
      key: `${resourceType}:${publicId}`,
      resourceType,
      publicId
    };
  } catch {
    return null;
  }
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
  const project = await Project.findById(resolvedParams.id).lean();

  if (!project) {
    return fail('Project not found.', 404);
  }

  const assetIdCandidates = [];
  const normalizedCoverAssetId = normalizeObjectId(project?.coverImage?.assetId);

  if (normalizedCoverAssetId) {
    assetIdCandidates.push(normalizedCoverAssetId);
  }

  const projectUrls = collectProjectAssetUrls(project);
  const assetQuery = [];

  if (assetIdCandidates.length) {
    assetQuery.push({ _id: { $in: assetIdCandidates } });
  }

  if (projectUrls.length) {
    assetQuery.push({ url: { $in: projectUrls } });
  }

  const matchedAssets = assetQuery.length ? await Asset.find({ $or: assetQuery }).lean() : [];
  const cloudinaryRefs = new Map();

  matchedAssets.forEach((asset) => {
    if (asset.publicId) {
      const resourceType = ['image', 'video', 'raw'].includes(asset.resourceType) ? asset.resourceType : 'image';
      const key = `${resourceType}:${asset.publicId}`;
      cloudinaryRefs.set(key, {
        key,
        resourceType,
        publicId: asset.publicId
      });
    }
  });

  projectUrls.forEach((url) => {
    const parsed = parseCloudinaryReference(url);

    if (parsed) {
      cloudinaryRefs.set(parsed.key, parsed);
    }
  });

  if (hasCloudinaryConfig() && cloudinaryRefs.size) {
    for (const reference of cloudinaryRefs.values()) {
      try {
        await cloudinary.uploader.destroy(reference.publicId, {
          resource_type: reference.resourceType,
          invalidate: true
        });
      } catch {
        // Continue deletion even if cloud cleanup fails for one asset.
      }
    }
  }

  if (matchedAssets.length) {
    await Asset.deleteMany({
      _id: { $in: matchedAssets.map((asset) => asset._id) }
    });
  }

  await Project.deleteOne({ _id: project._id });

  await TrackSettings.updateMany(
    {},
    {
      $pull: {
        featuredProjectIds: project._id
      }
    }
  );

  return ok({ ok: true });
}
