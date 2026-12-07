import { NextResponse } from 'next/server';
export function middleware(req) {
  const path = req.nextUrl.pathname;
  const response = NextResponse.next();
  response.headers.set('X-Content-Type-Options', 'nosniff'); response.headers.set('X-Frame-Options', 'DENY'); response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin'); response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (path.startsWith('/api/') && req.headers.get('origin') && req.headers.get('origin') !== req.nextUrl.origin) return NextResponse.json({ error: 'Cross-origin requests are not allowed' }, { status: 403 });
  if (path.startsWith('/api/admin/')) {
    const resource = path.slice('/api/admin'.length);
    if ((resource === '/orders' || resource === '/scans') && !['GET', 'HEAD'].includes(req.method)) return NextResponse.json({ error: 'Admin route not available' }, { status: 404 });
    return NextResponse.rewrite(new URL(`/api${resource}`, req.url));
  }
  return response;
}
export const config = { matcher: ['/api/:path*', '/admin/:path*'] };
