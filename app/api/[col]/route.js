import { NextResponse } from 'next/server';
import { db } from '@/lib/mongodb';
import { isAdmin } from '@/lib/auth';
import { requireAdmin } from '@/lib/admin';
import { MAX_JSON_BYTES, orderSchema, rateLimit, clientIp } from '@/lib/security';
import { audit } from '@/lib/audit';
import { ensureSeed, strip, str, pickProduct, pickCat } from '@/lib/data';
import { calc, COUPONS, pad, price, ORDERING_ENABLED } from '@/lib/shared';
export const dynamic = 'force-dynamic';

const err = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// admin only: list orders / scans
export async function GET(_, { params }) {
  const { col } = params;
  if (!['orders', 'scans'].includes(col)) return err('Not found', 404);
  if (!await isAdmin()) return err('Unauthorized', 401);
  const rows = await (await db()).collection(col).find().sort({ _id: -1 }).limit(2000).toArray();
  return NextResponse.json(rows.map(strip));
}

export async function POST(req, { params }) {
  const { col } = params;
  if (Number(req.headers.get('content-length') || 0) > MAX_JSON_BYTES) return err('Request body is too large', 413);
  const d = await db();
  const b = await req.json().catch(() => ({}));

  if (col === 'scans') {
    if (!await rateLimit(`scan:${clientIp(req)}`, 60, 60_000)) return err('Too many requests', 429);
    if (!/^\d{1,2}$/.test(String(b.t))) return err('Bad table');
    await d.collection('scans').insertOne({ t: pad(b.t), ts: Date.now() });
    return NextResponse.json({ ok: true });
  }

  if (col === 'orders') {
    if (!await rateLimit(`order:${clientIp(req)}`, 20, 60_000)) return err('Too many requests', 429);
    const parsed = orderSchema.safeParse(b);
    return parsed.success ? placeOrder(d, parsed.data) : err('Invalid request data');
  }

  if (col === 'products' || col === 'categories') {
    if (!await requireAdmin(req)) return err('Unauthorized', 401);
    if (col === 'products') {
      const o = pickProduct(b);
      if (!o.n) return err('Name required');
      const id = String(Date.now());
      const slug = o.n.toLowerCase().replace(/\W+/g, '-').replace(/^-|-$/g, '') + '-' + id;
      const doc = { a: true, b: false, nw: false, dp: 0, d: '', img: '', ...o, id, slug };
      await d.collection('products').insertOne(doc);
      await audit(req, 'product_created', { id, user: (await requireAdmin(req))?.user });
      return NextResponse.json(strip(doc));
    }
    const o = pickCat(b);
    if (!o.name) return err('Name required');
    const doc = { img: '', ...o, id: o.name.toLowerCase().replace(/\W+/g, '-') + '-' + (Date.now() % 1000) };
    await d.collection('categories').insertOne(doc);
    await audit(req, 'category_created', { id: doc.id, user: (await requireAdmin(req))?.user });
    return NextResponse.json(strip(doc));
  }
  return err('Not found', 404);
}

// prices are ALWAYS recalculated on the server from the database
async function placeOrder(d, b) {
  if (!ORDERING_ENABLED) return err('Ordering is currently disabled', 403);
  await ensureSeed(d);
  const name = str(b.name, 80), phone = str(b.phone, 25);
  const type = b.type === 'Takeaway' ? 'Takeaway' : 'Dine In';
  if (!name || !/^[0-9+ -]{7,}$/.test(phone)) return err('Name and valid phone required');
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 50).map((i) => ({ id: String(i.id), q: Math.min(50, Math.max(1, parseInt(i.q) || 1)), size: i.size ? str(i.size, 30) : '' }));
  if (!items.length) return err('Cart is empty');
  const prods = await d.collection('products').find({ id: { $in: items.map((i) => i.id) } }).toArray();
  const lines = items.map((i) => ({ p: prods.find((p) => p.id === i.id), q: i.q, size: i.size })).filter((x) => x.p && x.p.a);
  if (!lines.length) return err('These items are not available');
  const settings = await d.collection('site').findOne({ _id: 'settings' });
  const coupon = COUPONS[String(b.coupon || '').toUpperCase()] || null;
  const T = calc(lines, settings, type, coupon);
  if (T.sub < settings.min) return err('Minimum order is ' + settings.cur + ' ' + settings.min);
  const o = {
    id: 'FF-' + Date.now().toString(36).toUpperCase().slice(-5), name, phone,
    table: type === 'Dine In' && /^\d{1,2}$/.test(String(b.table)) ? pad(b.table) : '—',
    type, pay: b.pay === 'Card' ? 'Card' : 'Cash', notes: str(b.notes, 300),
    items: lines.map((x) => ({ id: x.p.id, n: x.size ? `${x.p.n} (${x.size})` : x.p.n, q: x.q, p: price(x.p, x.size) })),
    total: Math.round(T.total), status: 'Pending', ts: Date.now(),
  };
  await d.collection('orders').insertOne(o);
  return NextResponse.json(strip(o));
}
