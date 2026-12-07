import { NextResponse } from 'next/server';
import { isAdmin, verifyCredentials, createSession, setSessionCookie, clearSessionCookies, revokeCurrentSession, getAdminSession } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { clientIp, csrfValid, makeCsrfToken, rateLimit, readJson, requireSameOrigin } from '@/lib/security';
import { z } from 'zod';
export const dynamic = 'force-dynamic';

export async function GET() { const s = await getAdminSession(); return NextResponse.json({ ok: Boolean(s), role: s?.role || null }); }

export async function POST(req) {
  try {
    requireSameOrigin(req);
    const body = await readJson(req, z.object({ u: z.string().trim().min(1).max(80), p: z.string().min(1).max(200) }).strict());
    if (!await rateLimit(`login:${clientIp(req)}:${body.u.toLowerCase()}`, 5, 15 * 60 * 1000)) return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
    if (!await verifyCredentials(body.u, body.p)) { await audit(req, 'login_failed', { user: body.u }); return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 }); }
    const response = NextResponse.json({ ok: true, role: 'admin' });
    setSessionCookie(response, await createSession(body.u));
    response.cookies.set('ff_csrf', makeCsrfToken(), { httpOnly: false, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: 8 * 60 * 60 });
    await audit(req, 'login_succeeded', { user: body.u });
    return response;
  } catch (error) { return NextResponse.json({ error: error.message || 'Invalid request' }, { status: 400 }); }
}

export async function DELETE(req) {
  try { requireSameOrigin(req); if (!csrfValid(req)) return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 }); }
  catch { return NextResponse.json({ error: 'Cross-site request blocked' }, { status: 403 }); }
  const session = await getAdminSession();
  await revokeCurrentSession();
  const response = NextResponse.json({ ok: true }); clearSessionCookies(response);
  if (session) await audit(req, 'logout', { user: session.user });
  return response;
}
