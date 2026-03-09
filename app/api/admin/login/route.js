import { NextResponse } from 'next/server';
import { verifyPassword } from '@/lib/auth';
import { applyAdminCookie } from '@/lib/authCookies';
import { connectToDatabase } from '@/lib/db';
import { AdminUser } from '@/lib/models';
import { signAdminToken } from '@/lib/jwt';
import { checkRateLimit } from '@/lib/rateLimit';
import { loginSchema, sanitizeDeep } from '@/lib/validation';

export async function POST(request) {
  await connectToDatabase();

  const ipAddress = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const rate = checkRateLimit(`admin-login:${ipAddress}`, 5, 60 * 1000);

  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many login attempts. Please wait and try again.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000)))
        }
      }
    );
  }

  const body = sanitizeDeep(await request.json());
  const parsed = loginSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Invalid login payload.' }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const adminUser = await AdminUser.findOne({ email });

  if (!adminUser) {
    return NextResponse.json({ ok: false, error: 'Invalid credentials.' }, { status: 401 });
  }

  const passwordMatches = await verifyPassword(parsed.data.password, adminUser.passwordHash);

  if (!passwordMatches) {
    return NextResponse.json({ ok: false, error: 'Invalid credentials.' }, { status: 401 });
  }

  const token = await signAdminToken({
    sub: String(adminUser._id),
    email: adminUser.email
  });

  const response = NextResponse.json({ ok: true });
  return applyAdminCookie(response, token);
}
