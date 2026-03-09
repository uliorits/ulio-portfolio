import { connectToDatabase } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { Skill } from '@/lib/models';
import { requireAdmin } from '@/lib/request';
import { sanitizeDeep, skillSchema } from '@/lib/validation';

export async function GET(request) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const url = new URL(request.url);
  const track = url.searchParams.get('track');

  const query = track ? { track } : {};
  const skills = await Skill.find(query).sort({ order: 1, createdAt: 1 }).lean();

  return ok(skills);
}

export async function POST(request) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const body = sanitizeDeep(await request.json());
  const parsed = skillSchema.safeParse(body);

  if (!parsed.success) {
    return fail('Validation failed for skill.', 400, {
      details: parsed.error.flatten()
    });
  }

  const created = await Skill.create(parsed.data);

  return ok(created.toObject(), 201);
}
