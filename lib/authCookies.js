import { NextResponse } from 'next/server';
import { ADMIN_COOKIE_MAX_AGE, COOKIE_NAME } from '@/lib/constants';

export function applyAdminCookie(response, token) {
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: ADMIN_COOKIE_MAX_AGE
  });

  return response;
}

export function clearAdminCookie(response = NextResponse.json({ ok: true })) {
  response.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    expires: new Date(0)
  });

  return response;
}
