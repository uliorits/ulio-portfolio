import { NextResponse } from 'next/server';
import { COOKIE_NAME } from '@/lib/constants';
import { verifyAdminToken } from '@/lib/jwt';

export async function middleware(request) {
  const pathname = request.nextUrl.pathname;

  if (pathname === '/api/admin/login' || pathname === '/api/admin/logout') {
    return NextResponse.next();
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  const isAuthorized = token ? Boolean(await verifyAdminToken(token)) : false;

  if (isAuthorized) {
    return NextResponse.next();
  }

  if (request.nextUrl.pathname.startsWith('/api/admin')) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const redirectUrl = new URL('/ulio/dev', request.url);
  return NextResponse.redirect(redirectUrl);
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*']
};
