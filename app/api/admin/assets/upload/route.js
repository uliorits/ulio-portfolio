import { ALLOWED_UPLOAD_MIME_TYPES, MAX_UPLOAD_SIZE_BYTES, TRACKS } from '@/lib/constants';
import cloudinary from '@/lib/cloudinary';
import { connectToDatabase } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { Asset } from '@/lib/models';
import { requireAdmin } from '@/lib/request';

function resolveResourceType(mimeType) {
  if (mimeType.startsWith('video/')) {
    return 'video';
  }

  if (mimeType.startsWith('image/')) {
    return 'image';
  }

  return 'raw';
}

export async function POST(request) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    return fail('Cloudinary credentials are not configured.', 500);
  }

  await connectToDatabase();

  const formData = await request.formData();
  const file = formData.get('file');
  const track = String(formData.get('track') || 'global');
  const kind = String(formData.get('kind') || 'file');

  if (!file || typeof file === 'string') {
    return fail('Missing file upload.', 400);
  }

  if (!ALLOWED_UPLOAD_MIME_TYPES.includes(file.type)) {
    return fail('Unsupported file type.', 415);
  }

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return fail('File exceeds maximum size.', 413);
  }

  if (![...TRACKS, 'global'].includes(track)) {
    return fail('Invalid track scope for asset.', 400);
  }

  const arrayBuffer = await file.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString('base64');
  const resourceType = resolveResourceType(file.type);

  let upload;

  try {
    upload = await cloudinary.uploader.upload(`data:${file.type};base64,${base64}`, {
      folder: `ulio/${track}`,
      resource_type: resourceType,
      use_filename: true,
      unique_filename: true,
      overwrite: false
    });
  } catch {
    return fail('Cloud upload failed.', 502);
  }

  const asset = await Asset.create({
    track,
    kind,
    url: upload.secure_url,
    publicId: upload.public_id,
    format: upload.format,
    bytes: upload.bytes,
    mimeType: file.type,
    resourceType: upload.resource_type,
    originalFilename: file.name,
    uploadedBy: session.sub
  });

  return ok(asset.toObject(), 201);
}
