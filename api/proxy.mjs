const backend = 'https://year-in-code-joshua.carvedgerbil8.chatgpt.site';
const allowedHosts = new Set([
  'git-wrapped.thispage.xyz',
  'admin.git-wrapped.thispage.xyz',
  'git-wrapped-roan.vercel.app',
]);

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  const host = String(req.headers.host || '').toLowerCase();
  if (!allowedHosts.has(host)) {
    res.statusCode = 404;
    res.end('Not found');
    return;
  }

  const requestUrl = new URL(req.url || '/', `https://${host}`);
  const path = requestUrl.searchParams.get('__proxy_path') || '';
  requestUrl.searchParams.delete('__proxy_path');
  const origin = req.headers.origin;
  if (origin && origin !== `https://${host}`) {
    res.statusCode = 403;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'This action must originate from this site.' }));
    return;
  }

  const target = new URL(`/api/${path.split('/').filter(Boolean).map(encodeURIComponent).join('/')}`, backend);
  target.search = requestUrl.search;
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (['host', 'connection', 'content-length', 'accept-encoding'].includes(name.toLowerCase())) continue;
    if (Array.isArray(value)) headers.set(name, value.join(', '));
    else if (value !== undefined) headers.set(name, value);
  }
  if (origin) headers.set('origin', backend);
  headers.set('referer', `${backend}/`);

  let body;
  if (!['GET', 'HEAD'].includes(req.method || 'GET')) {
    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk));
    body = Buffer.concat(chunks);
  }

  try {
    const response = await fetch(target, { method: req.method, headers, body, redirect: 'manual' });
    res.statusCode = response.status;
    for (const [name, value] of response.headers) {
      if (!['set-cookie', 'transfer-encoding', 'content-encoding'].includes(name.toLowerCase())) {
        res.setHeader(name, value);
      }
    }
    const cookies = response.headers.getSetCookie?.() || [];
    if (cookies.length) res.setHeader('set-cookie', cookies);
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.statusCode = 502;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'The Wrapped service is temporarily unavailable.' }));
  }
}
