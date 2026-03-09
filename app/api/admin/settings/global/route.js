import { connectToDatabase } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { GlobalSettings } from '@/lib/models';
import { requireAdmin } from '@/lib/request';
import { globalSettingsSchema, sanitizeDeep } from '@/lib/validation';

export async function GET() {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();
  const data = await GlobalSettings.findOne({ key: 'global' }).lean();

  return ok(data || null);
}

export async function PUT(request) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const body = sanitizeDeep(await request.json());
  const parsed = globalSettingsSchema.safeParse(body);

  if (!parsed.success) {
    return fail('Validation failed for global settings.', 400, {
      details: parsed.error.flatten()
    });
  }

  const saved = await GlobalSettings.findOneAndUpdate(
    { key: 'global' },
    {
      $set: {
        key: 'global',
        ...parsed.data
      }
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    }
  ).lean();

  return ok(saved);
}
