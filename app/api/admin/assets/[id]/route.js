import cloudinary from '@/lib/cloudinary';
import { connectToDatabase } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { Asset } from '@/lib/models';
import { requireAdmin } from '@/lib/request';

function hasCloudinaryConfig() {
  return Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

export async function DELETE(_request, { params }) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const resolvedParams = await params;
  const asset = await Asset.findById(resolvedParams.id);

  if (!asset) {
    return fail('Asset not found.', 404);
  }

  if (asset.publicId && hasCloudinaryConfig()) {
    try {
      await cloudinary.uploader.destroy(asset.publicId, {
        resource_type: asset.resourceType || 'image',
        invalidate: true
      });
    } catch {
      return fail('Could not delete the cloud asset.', 502);
    }
  }

  await Asset.deleteOne({ _id: asset._id });

  return ok({ deleted: true });
}
