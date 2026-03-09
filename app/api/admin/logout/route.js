import { NextResponse } from 'next/server';
import { clearAdminCookie } from '@/lib/authCookies';

export async function POST() {
  return clearAdminCookie(NextResponse.json({ ok: true }));
}
