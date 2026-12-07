import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { db } from '@/lib/mongodb';
import { requireAdmin } from '@/lib/admin';
import { audit } from '@/lib/audit';
import { MAX_JSON_BYTES } from '@/lib/security';
import { pickProduct, pickCat } from '@/lib/data';
export const dynamic = 'force-dynamic';

const err = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
const STATUSES = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Completed', 'Cancelled'];

export async function PUT(req, { params }) {
  const { col, id } = params;
  const session = await requireAdmin(req); if (!session) return err('Unauthorized', 401);
  if (!['products', 'categories'].includes(col)) return err('Not found', 404);
  if (Number(req.headers.get('content-length') || 0) > MAX_JSON_BYTES) return err('Request body is too large', 413);
  const b = await req.json().catch(() => ({}));
  const o = col === 'products' ? pickProduct(b) : pickCat(b);
  if (!Object.keys(o).length) return err('Nothing to update');
  const q = ObjectId.isValid(id) ? { $or: [{ id }, { _id: new ObjectId(id) }] } : { id };
  const r = await (await db()).collection(col).updateOne(q, { $set: o });
  if (r.matchedCount) await audit(req, `${col}_updated`, { id, user: session.user });
  return r.matchedCount ? NextResponse.json({ ok: true }) : err('Not found', 404);
}

export async function PATCH(req, { params }) {
  const { col, id } = params;
  const session = await requireAdmin(req); if (!session) return err('Unauthorized', 401);
  if (col !== 'orders') return err('Not found', 404);
  if (Number(req.headers.get('content-length') || 0) > MAX_JSON_BYTES) return err('Request body is too large', 413);
  const { status } = await req.json().catch(() => ({}));
  if (!STATUSES.includes(status)) return err('Bad status');
  const r = await (await db()).collection('orders').updateOne({ id }, { $set: { status } });
  if (r.matchedCount) await audit(req, 'order_status_updated', { id, status, user: session.user });
  return r.matchedCount ? NextResponse.json({ ok: true }) : err('Not found', 404);
}

export async function DELETE(req, { params }) {
  const { col, id } = params;
  const session = await requireAdmin(req); if (!session) return err('Unauthorized', 401);
  if (!['products', 'categories'].includes(col)) return err('Not found', 404);
  const d = await db();
  if (col === 'categories' && (await d.collection('products').countDocuments({ c: id }))) return err('Move or delete its products first', 409);
  const q = ObjectId.isValid(id) ? { $or: [{ id }, { _id: new ObjectId(id) }] } : { id };
  await d.collection(col).deleteOne(q);
  await audit(req, `${col}_deleted`, { id, user: session.user });
  return NextResponse.json({ ok: true });
}
