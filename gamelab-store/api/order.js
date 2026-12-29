// Server side. The browser never sees the Sheet URL or the secret.
import { PRODUCTS } from '../public/catalog.js';
import { validateOrder } from '../public/validate.js';

const reply = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request) {
  if (request.method !== 'POST') return reply(405, { ok: false, error: 'method' });

  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return reply(403, { ok: false, error: 'origin' });

  const url = process.env.SHEETS_WEBAPP_URL;
  const secret = process.env.ORDER_SECRET;
  if (!url || !secret) {
    console.error('Missing SHEETS_WEBAPP_URL or ORDER_SECRET');
    return reply(500, { ok: false, error: 'config' });
  }

  let body;
  try {
    const text = await request.text();
    if (text.length > 5000) return reply(413, { ok: false, error: 'size' });
    body = JSON.parse(text);
  } catch { return reply(400, { ok: false, error: 'bad_request' }); }

  // Spam protection: hidden field must stay empty, and people need a few seconds to fill a form.
  if (!body || body.website || !(body.elapsed >= 3000)) return reply(400, { ok: false, error: 'spam' });
  if (!/^[\w-]{16,64}$/.test(body.submissionId || '')) return reply(400, { ok: false, error: 'bad_request' });

  const { data, errors, ok } = validateOrder(body);
  const product = PRODUCTS.find(p => p.id === body.product);
  if (!ok || !product) return reply(422, { ok: false, error: 'invalid', fields: errors });

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, product: product.name, submissionId: body.submissionId, secret }),
      signal: AbortSignal.timeout(9000)
    });
    const result = await res.json(); // throws if Google returns an HTML error or login page
    if (result.ok && result.orderId) return reply(200, { ok: true, orderId: result.orderId });
    if (result.error === 'rate_limit') return reply(429, { ok: false, error: 'rate_limit' });
    console.error('Sheet rejected the order:', result.error);
  } catch (err) {
    console.error('Could not reach the Sheet:', err.name);
  }
  return reply(502, { ok: false, error: 'upstream' });
}
