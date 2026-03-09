import { connectToDatabase } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { SkillGroup } from '@/lib/models';
import { requireAdmin } from '@/lib/request';
import { sanitizeDeep, skillGroupSchema } from '@/lib/validation';

export async function GET(request) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();
  const url = new URL(request.url);
  const track = url.searchParams.get('track');

  const query = track ? { track } : {};
  const groups = await SkillGroup.find(query).sort({ order: 1, createdAt: 1 }).lean();

  return ok(groups);
}

export async function POST(request) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const body = sanitizeDeep(await request.json());
  const parsed = skillGroupSchema.safeParse(body);

  if (!parsed.success) {
    return fail('Validation failed for skill group.', 400, {
      details: parsed.error.flatten()
    });
  }

  const created = await SkillGroup.create(parsed.data);

  return ok(created.toObject(), 201);
}
