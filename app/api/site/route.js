import { NextResponse } from 'next/server';
import { db } from '@/lib/mongodb';
import { requireAdmin } from '@/lib/admin';
import { MAX_JSON_BYTES } from '@/lib/security';
import { audit } from '@/lib/audit';
export const dynamic = 'force-dynamic';

export async function PUT(req) {
  const session = await requireAdmin(req); if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (Number(req.headers.get('content-length') || 0) > MAX_JSON_BYTES) return NextResponse.json({ error: 'Request body is too large' }, { status: 413 });
  const { key, data } = await req.json().catch(() => ({}));
  if (!['settings', 'home'].includes(key) || !data || typeof data !== 'object') return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  const { _id, ...doc } = data;
  if (key === 'settings') ['del', 'free', 'min'].forEach((k) => { doc[k] = Math.max(0, +doc[k] || 0); });
  await (await db()).collection('site').replaceOne({ _id: key }, doc, { upsert: true });
  await audit(req, `site_${key}_updated`, { user: session.user });
  return NextResponse.json({ ok: true });
}
