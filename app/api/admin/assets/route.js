import { TRACKS } from '@/lib/constants';
import { connectToDatabase } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { Asset } from '@/lib/models';
import { requireAdmin } from '@/lib/request';

export async function GET(request) {
  const session = await requireAdmin();

  if (!session) {
    return fail('Unauthorized', 401);
  }

  await connectToDatabase();

  const url = new URL(request.url);
  const track = url.searchParams.get('track');

  const query = {};

  if (track && [...TRACKS, 'global'].includes(track)) {
    query.track = track;
  }

  const assets = await Asset.find(query).sort({ createdAt: -1 }).limit(200).lean();

  return ok(assets);
}
