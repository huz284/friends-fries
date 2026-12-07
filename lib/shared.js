// used by BOTH browser and server
export const ORDERING_ENABLED = false; // set to true when client wants online ordering / cart enabled
export const FB = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect fill="#FFC72C" width="100%" height="100%"/><text x="50%" y="58%" font-size="180" text-anchor="middle">🍟</text></svg>');
export const COUPONS = { FRIES10: { pct: 10 }, WELCOME100: { flat: 100 } };
export const pad = (t) => String(t).padStart(2, '0');
export const price = (p, size) => {
  if (Array.isArray(p?.sizes) && p.sizes.length) {
    const s = size ? p.sizes.find((x) => x.name === size) : null;
    return s ? +s.p || 0 : Math.min(...p.sizes.map((x) => +x.p || 0));
  }
  return p.dp && p.dp < p.p ? p.dp : p.p;
};

// lines: [{p: product, q: qty, size?: string}]
export const calc = (lines, settings, type, coupon) => {
  const sub = lines.reduce((a, x) => a + price(x.p, x.size) * x.q, 0);
  const dis = coupon ? (coupon.pct ? (sub * coupon.pct) / 100 : Math.min(coupon.flat, sub)) : 0;
  const del = type === 'Takeaway' && sub - dis < settings.free && sub > 0 ? settings.del : 0;
  return { sub, dis, del, total: sub - dis + del };
};

export async function api(url, method = 'GET', body) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const csrf = typeof document !== 'undefined' ? document.cookie.split('; ').find((x) => x.startsWith('ff_csrf='))?.split('=')[1] : null;
  const r = await fetch(url, {
    method,
    cache: 'no-store',
    headers: { ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}), ...(method !== 'GET' && csrf ? { 'X-CSRF-Token': csrf } : {}) },
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Request failed');
  return j;
}
