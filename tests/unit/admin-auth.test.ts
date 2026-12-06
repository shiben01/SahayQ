import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { POST as loginPost } from '@/app/api/admin/login/route';
import { middleware } from '@/middleware';
import { resetRateLimits } from '@/lib/rateLimit';
import { sanitizeNextPath } from '@/lib/redirect';

describe('Admin authentication, rate limiting, and middleware protection', () => {
  beforeEach(() => {
    resetRateLimits();
    process.env.ADMIN_EMAIL = 'supervisor@sahayq-eoc.gov.in';
    process.env.ADMIN_PASSWORD_HASH = bcrypt.hashSync('ControlRoom#2026', 4);
    process.env.SESSION_SECRET = 'test-session-secret-key-at-least-32-chars';
  });

  it('returns 401 for /api/admin/* without a valid session cookie', async () => {
    const req = new NextRequest('http://localhost:3000/api/admin/overview');
    const res = await middleware(req);
    expect(res.status).toBe(401);
  });

  it('redirects /admin to /admin/login and preserves safe ?next= for nested admin paths', async () => {
    const req = new NextRequest('http://localhost:3000/admin');
    const res = await middleware(req);
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toContain('/admin/login');

    const nestedReq = new NextRequest('http://localhost:3000/admin/audit');
    const nestedRes = await middleware(nestedReq);
    expect(nestedRes.status).toBe(307);
    expect(nestedRes.headers.get('location')).toContain('/admin/login?next=%2Fadmin%2Faudit');
  });

  it('rejects wrong password with 401 and allows valid login with httpOnly cookie', async () => {
    const badReq = new NextRequest('http://localhost:3000/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.1' },
      body: JSON.stringify({
        email: 'supervisor@sahayq-eoc.gov.in',
        password: 'wrong-password',
      }),
    });
    const badRes = await loginPost(badReq);
    expect(badRes.status).toBe(401);

    const goodReq = new NextRequest('http://localhost:3000/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.2' },
      body: JSON.stringify({
        email: 'supervisor@sahayq-eoc.gov.in',
        password: 'ControlRoom#2026',
      }),
    });
    const goodRes = await loginPost(goodReq);
    expect(goodRes.status).toBe(200);
    const setCookie = goodRes.headers.get('set-cookie') || '';
    expect(setCookie).toContain('sahayq_admin_session=');
    expect(setCookie.toLowerCase()).toContain('httponly');
  });

  it('rate-limits login to 5 attempts per 15 minutes per IP (6th attempt returns 429)', async () => {
    for (let i = 0; i < 5; i++) {
      const req = new NextRequest('http://localhost:3000/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '192.168.10.50' },
        body: JSON.stringify({
          email: 'supervisor@sahayq-eoc.gov.in',
          password: 'wrong-password',
        }),
      });
      const res = await loginPost(req);
      expect(res.status).toBe(401);
    }

    const sixthReq = new NextRequest('http://localhost:3000/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '192.168.10.50' },
      body: JSON.stringify({
        email: 'supervisor@sahayq-eoc.gov.in',
        password: 'ControlRoom#2026',
      }),
    });
    const sixthRes = await loginPost(sixthReq);
    expect(sixthRes.status).toBe(429);
  });

  it('sanitizes ?next= redirect paths to prevent open redirects', () => {
    expect(sanitizeNextPath('/admin')).toBe('/admin');
    expect(sanitizeNextPath('/admin?tab=incidents')).toBe('/admin?tab=incidents');
    expect(sanitizeNextPath('//evil.example.com')).toBe('/admin');
    expect(sanitizeNextPath('https://evil.example.com')).toBe('/admin');
    expect(sanitizeNextPath('/\\evil.example.com')).toBe('/admin');
    expect(sanitizeNextPath('')).toBe('/admin');
  });
});
