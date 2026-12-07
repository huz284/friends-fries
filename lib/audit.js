import { db } from './mongodb';
import { clientIp } from './security';
export async function audit(req, action, details = {}) {
  try { await (await db()).collection('admin_audit_logs').insertOne({ action, details, ip: clientIp(req), at: new Date(), user: details.user || null }); } catch { /* never expose audit failures */ }
}
