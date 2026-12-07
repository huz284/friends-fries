import crypto from 'crypto';
import { z } from 'zod';
import { db } from './mongodb';

export const MAX_JSON_BYTES = 1024 * 1024;
export function clientIp(req) { return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'; }
export async function readJson(req, schema) {
  if (Number(req.headers.get('content-length') || 0) > MAX_JSON_BYTES) throw new Error('Request body is too large');
  const result = schema.safeParse(await req.json().catch(() => null));
  if (!result.success) throw new Error('Invalid request data');
  return result.data;
}
export function requireSameOrigin(req) {
  const origin = req.headers.get('origin'), host = req.headers.get('host');
  if (origin && host && new URL(origin).host !== host) throw new Error('Cross-site request blocked');
}
export function csrfValid(req) {
  const h = req.headers.get('x-csrf-token'), c = req.cookies.get('ff_csrf')?.value;
  return Boolean(h && c && h.length === c.length && crypto.timingSafeEqual(Buffer.from(h), Buffer.from(c)));
}
export function makeCsrfToken() { return crypto.randomBytes(32).toString('base64url'); }
export function hash(value) { return crypto.createHash('sha256').update(value).digest('hex'); }
export async function rateLimit(key, limit, windowMs) {
  const now = Date.now(), keyHash = hash(key), col = (await db()).collection('rate_limits');
  const row = await col.findOneAndUpdate({ key: keyHash, resetAt: { $gt: now } }, { $inc: { count: 1 }, $setOnInsert: { resetAt: now + windowMs } }, { returnDocument: 'after' });
  if (!row) { await col.updateOne({ key: keyHash }, { $set: { key: keyHash, count: 1, resetAt: now + windowMs } }, { upsert: true }); return true; }
  return row.count <= limit;
}
export const idSchema = z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/);
export const orderSchema = z.object({ name: z.string().trim().min(1).max(80), phone: z.string().trim().regex(/^[0-9+ -]{7,25}$/), type: z.enum(['Dine In', 'Takeaway']), table: z.union([z.string(), z.number()]).optional(), pay: z.enum(['Cash', 'Card']).optional(), notes: z.string().max(300).optional(), coupon: z.string().max(40).optional(), items: z.array(z.object({ id: idSchema, q: z.coerce.number().int().min(1).max(50) })).min(1).max(50) }).strict();
