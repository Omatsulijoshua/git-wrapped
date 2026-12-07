import { createHmac, pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto';

const backend = 'https://year-in-code-joshua.carvedgerbil8.chatgpt.site';
const allowedHosts = new Set([
  'git-wrapped.thispage.xyz',
  'admin.git-wrapped.thispage.xyz',
  'git-wrapped-roan.vercel.app',
]);
const ADMIN_COOKIE = '__Host-gw_admin';
const SESSION_SECONDS = 12 * 60 * 60;
const loginAttempts = new Map();

export const config = { api: { bodyParser: false } };

function json(res, status, value, headers = {}) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  for (const [key, item] of Object.entries(headers)) res.setHeader(key, item);
  res.end(JSON.stringify(value));
}

function originIsAllowed(req, host) {
  const origin = req.headers.origin;
  return !origin || origin === `https://${host}`;
}

function readCookie(req, name) {
  const pair = String(req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(name + '='));
  return pair ? pair.slice(name.length + 1) : '';
}

function sign(value, secret) {
  return createHmac('sha256', secret).update(value).digest('base64url');
}

function issueSession(email, secret) {
  const payload = Buffer.from(JSON.stringify({
    id: `password-owner:${email}`,
    email,
    name: 'Joshua Omatsuli',
    exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
  })).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}

function verifySession(req, env) {
  const secret = env.ADMIN_SESSION_SECRET;
  const [payload, signature, extra] = readCookie(req, ADMIN_COOKIE).split('.');
  if (!secret || secret.length < 32 || !payload || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(payload, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (session.email !== String(env.ADMIN_OWNER_EMAIL || '').trim().toLowerCase()) return null;
    if (typeof session.id !== 'string' || !session.id.startsWith('password-owner:')) return null;
    if (!Number.isInteger(session.exp) || session.exp <= Math.floor(Date.now() / 1000)) return null;
    return session;
  } catch {
    return null;
  }
}

function checkPassword(password, encoded) {
  const [scheme, iterationText, saltText, hashText, extra] = String(encoded || '').split('$');
  const iterations = Number(iterationText);
  if (scheme !== 'pbkdf2-sha256' || !Number.isInteger(iterations) || iterations < 310000 || !saltText || !hashText || extra !== undefined) return false;
  try {
    const expected = Buffer.from(hashText, 'base64url');
    const salt = Buffer.from(saltText, 'base64url');
    if (expected.length !== 32 || salt.length < 16 || iterations > 2000000) return false;
    const actual = pbkdf2Sync(password, salt, iterations, expected.length, 'sha256');
    return timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function attemptsFor(req) {
  const key = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const attempts = loginAttempts.get(key) || [];
  const recent = attempts.filter(time => now - time < 15 * 60 * 1000);
  loginAttempts.set(key, recent);
  return { key, recent };
}

async function readBody(req, max = 8192) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.from(chunk);
    size += buffer.length;
    if (size > max) throw new Error('too_large');
    chunks.push(buffer);
  }
  return Buffer.concat(chunks);
}

async function login(req, res, host, env) {
  if (req.method !== 'POST' || host !== 'admin.git-wrapped.thispage.xyz') return json(res, 404, { error: 'Not found.' });
  if (!originIsAllowed(req, host)) return json(res, 403, { error: 'This action must originate from this site.' });
  if (!env.ADMIN_OWNER_EMAIL || !env.ADMIN_PASSWORD_HASH || !env.ADMIN_SESSION_SECRET || env.ADMIN_SESSION_SECRET.length < 32) return json(res, 503, { error: 'Owner sign-in is not configured.' });
  const { key, recent } = attemptsFor(req);
  if (recent.length >= 10) return json(res, 429, { error: 'Too many sign-in attempts. Try again in 15 minutes.' });
  let credentials;
  try {
    credentials = JSON.parse((await readBody(req)).toString('utf8'));
  } catch {
    return json(res, 400, { error: 'Enter your email and password.' });
  }
  const email = typeof credentials.email === 'string' ? credentials.email.trim().toLowerCase() : '';
  const password = typeof credentials.password === 'string' ? credentials.password : '';
  const ownerEmail = String(env.ADMIN_OWNER_EMAIL || '').trim().toLowerCase();
  const valid = Boolean(ownerEmail && email === ownerEmail && password.length <= 256 && checkPassword(password, env.ADMIN_PASSWORD_HASH));
  if (!valid) {
    recent.push(Date.now());
    loginAttempts.set(key, recent);
    return json(res, 401, { error: 'Email or password is incorrect.' });
  }
  loginAttempts.delete(key);
  const cookie = issueSession(ownerEmail, env.ADMIN_SESSION_SECRET);
  return json(res, 200, { ok: true }, { 'set-cookie': `${ADMIN_COOKIE}=${cookie}; Path=/; Max-Age=${SESSION_SECONDS}; HttpOnly; Secure; SameSite=Strict` });
}

function logout(req, res, host) {
  if (req.method !== 'POST' || host !== 'admin.git-wrapped.thispage.xyz') return json(res, 404, { error: 'Not found.' });
  if (!originIsAllowed(req, host)) return json(res, 403, { error: 'This action must originate from this site.' });
  return json(res, 200, { ok: true }, { 'set-cookie': `${ADMIN_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict` });
}

export default async function handler(req, res) {
  const host = String(req.headers.host || '').toLowerCase();
  if (!allowedHosts.has(host)) return json(res, 404, { error: 'Not found.' });

  const requestUrl = new URL(req.url || '/', `https://${host}`);
  const path = requestUrl.searchParams.get('__proxy_path') || '';
  requestUrl.searchParams.delete('__proxy_path');
  if (path.startsWith('admin/') && host !== 'admin.git-wrapped.thispage.xyz') return json(res, 404, { error: 'Not found.' });
  if (path === 'admin/login') return login(req, res, host, process.env);
  if (path === 'admin/logout') return logout(req, res, host);

  const origin = req.headers.origin;
  if (!originIsAllowed(req, host)) return json(res, 403, { error: 'This action must originate from this site.' });

  const target = new URL(`/api/${path.split('/').filter(Boolean).map(encodeURIComponent).join('/')}`, backend);
  target.search = requestUrl.search;
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    const lower = name.toLowerCase();
    if (['host', 'connection', 'content-length', 'accept-encoding'].includes(lower) || lower.startsWith('oai-authenticated-user-')) continue;
    if (Array.isArray(value)) headers.set(name, value.join(', '));
    else if (value !== undefined) headers.set(name, value);
  }
  if (origin) headers.set('origin', backend);
  headers.set('referer', `${backend}/`);

  const session = verifySession(req, process.env);
  if (session && path.startsWith('admin/')) {
    headers.set('oai-authenticated-user-id', session.id);
    headers.set('oai-authenticated-user-email', session.email);
    headers.set('oai-authenticated-user-full-name', session.name);
  }

  let body;
  if (!['GET', 'HEAD'].includes(req.method || 'GET')) {
    try {
      body = await readBody(req, 2 * 1024 * 1024);
    } catch {
      return json(res, 413, { error: 'This request is too large.' });
    }
  }

  try {
    const response = await fetch(target, { method: req.method, headers, body, redirect: 'manual' });
    res.statusCode = response.status;
    for (const [name, value] of response.headers) {
      if (!['set-cookie', 'transfer-encoding', 'content-encoding'].includes(name.toLowerCase())) res.setHeader(name, value);
    }
    const cookies = response.headers.getSetCookie?.() || [];
    if (cookies.length) res.setHeader('set-cookie', cookies);
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    return json(res, 502, { error: 'The Wrapped service is temporarily unavailable.' });
  }
}
