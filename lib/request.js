import { cookies } from 'next/headers';
import { COOKIE_NAME } from '@/lib/constants';
import { connectToDatabase } from '@/lib/db';
import { AdminUser } from '@/lib/models';
import { verifyAdminToken } from '@/lib/jwt';

function tokenRevokedByPasswordChange(session, user) {
  if (!user?.passwordChangedAt || typeof session?.iat !== 'number') {
    return false;
  }

  return session.iat * 1000 < new Date(user.passwordChangedAt).getTime();
}

export async function authenticateAdminToken(token) {
  if (!token) {
    return null;
  }

  const session = await verifyAdminToken(token);

  if (!session?.sub) {
    return null;
  }

  await connectToDatabase();

  let adminUser;

  try {
    adminUser = await AdminUser.findById(session.sub).lean();
  } catch {
    return null;
  }

  if (!adminUser) {
    return null;
  }

  if (tokenRevokedByPasswordChange(session, adminUser)) {
    return null;
  }

  return {
    ...session,
    sub: String(adminUser._id),
    email: adminUser.email,
    user: adminUser
  };
}

export async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  return authenticateAdminToken(token);
}
