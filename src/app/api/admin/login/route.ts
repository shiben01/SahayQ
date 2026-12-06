import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { verifyAdminCredentials } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import {
  getSessionSecret,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from '@/lib/session';

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOGIN_MAX_ATTEMPTS = 5;

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(
    `admin-login:${ip}`,
    LOGIN_MAX_ATTEMPTS,
    LOGIN_WINDOW_MS
  );
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Try again in ${limit.retryAfterSeconds}s.` },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 400 });
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }

  const authCheck = await verifyAdminCredentials(
    parsed.data.email,
    parsed.data.password
  );
  if (!authCheck.ok) {
    return NextResponse.json(
      { error: authCheck.error || 'Invalid credentials' },
      { status: 401 }
    );
  }

  if (!getSessionSecret()) {
    return NextResponse.json(
      { error: 'Server session secret is not configured' },
      { status: 500 }
    );
  }

  const token = await signSessionToken(parsed.data.email.trim().toLowerCase());
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 8,
  });

  return response;
}
