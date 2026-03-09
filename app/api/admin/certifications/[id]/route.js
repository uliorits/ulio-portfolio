import { connectToDatabase } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { Certification } from '@/lib/models';
import { requireAdmin } from '@/lib/request';
import { certificationSchema, sanitizeDeep } from '@/lib/validation';

export async function PUT(request, { params }) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const resolvedParams = await params;
  const body = sanitizeDeep(await request.json());
  const parsed = certificationSchema.safeParse(body);

  if (!parsed.success) {
    return fail('Validation failed for certification.', 400, {
      details: parsed.error.flatten()
    });
  }

  const updated = await Certification.findByIdAndUpdate(
    resolvedParams.id,
    {
      $set: {
        ...parsed.data,
        issuedOn: parsed.data.issuedOn ? new Date(parsed.data.issuedOn) : undefined,
        expiresOn: parsed.data.expiresOn ? new Date(parsed.data.expiresOn) : undefined
      }
    },
    { new: true }
  ).lean();

  if (!updated) {
    return fail('Certification not found.', 404);
  }

  return ok(updated);
}

export async function DELETE(_request, { params }) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  const resolvedParams = await params;
  await connectToDatabase();

  const deleted = await Certification.findByIdAndDelete(resolvedParams.id).lean();

  if (!deleted) {
    return fail('Certification not found.', 404);
  }

  return ok({ deleted: true });
}
