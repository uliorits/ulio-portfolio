import { connectToDatabase } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { Skill, SkillGroup } from '@/lib/models';
import { requireAdmin } from '@/lib/request';
import { sanitizeDeep, skillGroupSchema } from '@/lib/validation';

export async function PUT(request, { params }) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const resolvedParams = await params;
  const body = sanitizeDeep(await request.json());
  const parsed = skillGroupSchema.safeParse(body);

  if (!parsed.success) {
    return fail('Validation failed for skill group.', 400, {
      details: parsed.error.flatten()
    });
  }

  const updated = await SkillGroup.findByIdAndUpdate(resolvedParams.id, { $set: parsed.data }, { new: true }).lean();

  if (!updated) {
    return fail('Skill group not found.', 404);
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

  const deleted = await SkillGroup.findByIdAndDelete(resolvedParams.id).lean();

  if (!deleted) {
    return fail('Skill group not found.', 404);
  }

  await Skill.deleteMany({ groupId: resolvedParams.id });

  return ok({ deleted: true });
}
