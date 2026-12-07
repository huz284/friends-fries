import { NextResponse } from 'next/server';
import { db } from '@/lib/mongodb';
import { ensureSeed, strip } from '@/lib/data';
import { seedData } from '@/lib/seed';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const d = await db();
    await ensureSeed(d);
    const [cats, products, site] = await Promise.all([
      d.collection('categories').find().sort({ _id: 1 }).toArray(),
      d.collection('products').find().sort({ _id: 1 }).toArray(),
      d.collection('site').find({ _id: { $in: ['settings', 'home'] } }).toArray(),
    ]);
    const def = seedData();
    const pick = (k) => ({ ...def[k], ...strip(site.find((x) => x._id === k) || {}) });
    return NextResponse.json({ cats: cats.map(strip), products: products.map(strip), settings: pick('settings'), home: pick('home') });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
