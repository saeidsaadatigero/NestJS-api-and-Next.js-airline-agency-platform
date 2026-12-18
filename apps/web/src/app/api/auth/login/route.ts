// apps/web/src/app/api/auth/login/route.ts
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const API_URL = process.env.API_INTERNAL_URL ?? 'http://localhost:4000/api/v1';

export async function POST(req: Request) {
  const payload = await req.json();
  const res = await fetch(API_URL + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = await res.json();
  if (!res.ok) {
    return NextResponse.json(body, { status: res.status });
  }

  // Tokens live in httpOnly cookies so browser JavaScript can never read them.
  const jar = await cookies();
  const base = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
  jar.set('access_token', body.data.accessToken, { ...base, maxAge: 15 * 60 });
  jar.set('refresh_token', body.data.refreshToken, { ...base, maxAge: 7 * 24 * 60 * 60 });

  return NextResponse.json({ status: 'success', data: { user: body.data.user }, message: 'OK', errors: null });
}
