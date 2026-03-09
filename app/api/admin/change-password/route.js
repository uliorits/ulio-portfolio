import { NextResponse } from 'next/server';
import { hashPassword, verifyPassword } from '@/lib/auth';
import { clearAdminCookie } from '@/lib/authCookies';
import { connectToDatabase } from '@/lib/db';
import { AdminUser } from '@/lib/models';
import { requireAdmin } from '@/lib/request';
import { checkRateLimit } from '@/lib/rateLimit';
import { changePasswordSchema, sanitizeDeep } from '@/lib/validation';

export async function POST(request) {
  const session = await requireAdmin();

  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
  }

  const ipAddress = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const rate = checkRateLimit(`admin-change-password:${session.sub}:${ipAddress}`, 5, 60 * 1000);

  if (!rate.allowed) {
    return NextResponse.json({ ok: false, error: 'Too many attempts. Please wait and try again.' }, { status: 429 });
  }

  const body = sanitizeDeep(await request.json());
  const parsed = changePasswordSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Invalid password update payload.' }, { status: 400 });
  }

  if (parsed.data.newPassword !== parsed.data.confirmNewPassword) {
    return NextResponse.json({ ok: false, error: 'New password confirmation does not match.' }, { status: 400 });
  }

  if (parsed.data.newPassword.length < 12) {
    return NextResponse.json({ ok: false, error: 'New password must be at least 12 characters.' }, { status: 400 });
  }

  await connectToDatabase();

  const adminUser = await AdminUser.findById(session.sub);

  if (!adminUser) {
    return NextResponse.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
  }

  const currentPasswordMatches = await verifyPassword(parsed.data.currentPassword, adminUser.passwordHash);

  if (!currentPasswordMatches) {
    return NextResponse.json({ ok: false, error: 'Current password is incorrect.' }, { status: 401 });
  }

  adminUser.passwordHash = await hashPassword(parsed.data.newPassword);
  adminUser.passwordChangedAt = new Date();
  await adminUser.save();

  return clearAdminCookie(NextResponse.json({ ok: true }));
}
