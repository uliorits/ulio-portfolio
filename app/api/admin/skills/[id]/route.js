import { connectToDatabase } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { Skill } from '@/lib/models';
import { requireAdmin } from '@/lib/request';
import { sanitizeDeep, skillSchema } from '@/lib/validation';

export async function PUT(request, { params }) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const resolvedParams = await params;
  const body = sanitizeDeep(await request.json());
  const parsed = skillSchema.safeParse(body);

  if (!parsed.success) {
    return fail('Validation failed for skill.', 400, {
      details: parsed.error.flatten()
    });
  }

  const updated = await Skill.findByIdAndUpdate(resolvedParams.id, { $set: parsed.data }, { new: true }).lean();

  if (!updated) {
    return fail('Skill not found.', 404);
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

  const deleted = await Skill.findByIdAndDelete(resolvedParams.id).lean();

  if (!deleted) {
    return fail('Skill not found.', 404);
  }

  return ok({ deleted: true });
}
