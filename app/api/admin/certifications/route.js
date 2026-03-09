import { connectToDatabase } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { Certification } from '@/lib/models';
import { requireAdmin } from '@/lib/request';
import { certificationSchema, sanitizeDeep } from '@/lib/validation';

export async function GET(request) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const url = new URL(request.url);
  const status = url.searchParams.get('status');

  const query = { track: 'sc' };

  if (status && ['draft', 'published'].includes(status)) {
    query.status = status;
  }

  const certifications = await Certification.find(query).sort({ order: 1, createdAt: 1 }).lean();

  return ok(certifications);
}

export async function POST(request) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const body = sanitizeDeep(await request.json());
  const parsed = certificationSchema.safeParse(body);

  if (!parsed.success) {
    return fail('Validation failed for certification.', 400, {
      details: parsed.error.flatten()
    });
  }

  const created = await Certification.create({
    ...parsed.data,
    issuedOn: parsed.data.issuedOn ? new Date(parsed.data.issuedOn) : undefined,
    expiresOn: parsed.data.expiresOn ? new Date(parsed.data.expiresOn) : undefined
  });

  return ok(created.toObject(), 201);
}
