import { getAdminSession } from './auth';
import { csrfValid, requireSameOrigin } from './security';

export async function requireAdmin(req, { csrf = true } = {}) {
  const session = await getAdminSession();
  if (!session) return null;
  if (csrf && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    requireSameOrigin(req);
    if (!csrfValid(req)) return null;
  }
  return session;
}
