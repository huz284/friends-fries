import { seedData } from './seed';

export const strip = ({ _id, ...r }) => ({ ...r, id: r.id || (_id ? String(_id) : undefined) });
export const str = (v, n = 200) => String(v ?? '').trim().slice(0, n);

export const pickProduct = (b) => {
  const o = {};
  if ('n' in b) o.n = str(b.n, 100);
  if ('d' in b) o.d = str(b.d, 400);
  if ('c' in b) o.c = str(b.c, 80);
  if ('img' in b) o.img = str(b.img, 500);
  if ('p' in b) o.p = Math.max(0, +b.p || 0);
  if ('dp' in b) o.dp = Math.max(0, +b.dp || 0);
  if ('sizes' in b) o.sizes = Array.isArray(b.sizes) ? b.sizes.map((s) => ({ name: str(s?.name, 30), p: Math.max(0, +s?.p || 0) })).filter((s) => s.name && s.p > 0) : [];
  ['b', 'nw', 'a'].forEach((k) => { if (k in b) o[k] = !!b[k]; });
  return o;
};

export const pickCat = (b) => {
  const o = {};
  if ('name' in b) o.name = str(b.name, 60);
  if ('img' in b) o.img = str(b.img, 500);
  return o;
};

// first run: fills MongoDB with the starter menu (only once)
export async function ensureSeed(d) {
  const site = d.collection('site');
  if (await site.findOne({ _id: 'seeded' })) return;
  try {
    await d.collection('products').createIndex({ id: 1 }, { unique: true });
    await d.collection('categories').createIndex({ id: 1 }, { unique: true });
    const s = seedData();
    if (s.cats.length && !(await d.collection('categories').countDocuments())) await d.collection('categories').insertMany(s.cats);
    if (s.products.length && !(await d.collection('products').countDocuments())) await d.collection('products').insertMany(s.products);
    await site.updateOne({ _id: 'settings' }, { $setOnInsert: s.settings }, { upsert: true });
    await site.updateOne({ _id: 'home' }, { $setOnInsert: s.home }, { upsert: true });
    await site.updateOne({ _id: 'seeded' }, { $set: { at: Date.now() } }, { upsert: true });
  } catch (e) {
    if (e.code !== 11000) throw e; // duplicate = another request already seeded
  }
}
