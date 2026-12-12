const COOKIE_NAME = '__Host-sss_session';
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function bytesToBase64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function base64UrlToBytes(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}
async function sign(value, secret) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value)));
}
function safeEqual(a, b) {
  const aa = new TextEncoder().encode(a), bb = new TextEncoder().encode(b);
  let diff = aa.length ^ bb.length;
  for (let i = 0; i < Math.max(aa.length, bb.length); i++) diff |= (aa[i] || 0) ^ (bb[i] || 0);
  return diff === 0;
}
function loginPage(message = '') {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#090e1b"><title>Private access · Sinhala Subtitle Studio</title><style>
  *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:22px;background:radial-gradient(circle at 50% 0,#192b43 0,transparent 48%),#090e1b;color:#edf4ff;font:15px/1.5 Inter,system-ui,Segoe UI,sans-serif}.card{width:min(100%,410px);padding:34px;border:1px solid #26344c;border-radius:22px;background:#111a2b;box-shadow:0 24px 80px #0006}.logo{display:grid;place-items:center;width:48px;height:48px;border-radius:15px;background:#82e4c0;color:#092016;font-size:25px;font-weight:800}.eyebrow{margin:22px 0 5px;color:#82e4c0;font-size:11px;letter-spacing:2px}.card h1{margin:0 0 8px;font-size:26px}.card p{margin:0 0 24px;color:#9aa9bf}.card label{display:block;margin-bottom:8px;color:#cbd7e8;font-size:13px}input{width:100%;padding:14px;border:1px solid #34445e;border-radius:11px;background:#0b1322;color:#fff;font:inherit;outline:none}input:focus{border-color:#82e4c0}button{width:100%;margin-top:15px;padding:14px;border:0;border-radius:11px;background:#82e4c0;color:#092016;font:700 15px inherit;cursor:pointer}.error{margin:0 0 14px!important;color:#ff9a9a!important}.foot{margin-top:20px!important;font-size:12px;text-align:center}
  </style></head><body><main class="card"><div class="logo">සි</div><div class="eyebrow">PRIVATE WORKSPACE</div><h1>Sinhala Subtitle Studio</h1><p>This site is private. Enter your password to continue.</p>${message ? `<p class="error">${message}</p>` : ''}<form method="POST" action="/__auth/login"><label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required autofocus><button type="submit">Unlock workspace →</button></form><p class="foot">Private access · Your subtitle files stay in your browser</p></main></body></html>`;
}
function html(body, status = 200, headers = {}) {
  return new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers } });
}
function cookieValue(request) {
  const cookies = request.headers.get('Cookie') || '';
  const item = cookies.split(';').map(v => v.trim()).find(v => v.startsWith(`${COOKIE_NAME}=`));
  return item ? item.slice(COOKIE_NAME.length + 1) : '';
}
async function validSession(request, secret) {
  try {
    const token = cookieValue(request);
    const [payload, signature] = token.split('.');
    if (!payload || !signature) return false;
    const expected = bytesToBase64Url(await sign(payload, secret));
    if (!safeEqual(signature, expected)) return false;
    const data = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload)));
    return Number.isFinite(data.exp) && data.exp > Math.floor(Date.now() / 1000);
  } catch { return false; }
}

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  if (url.pathname === '/__auth/login' && request.method === 'POST') {
    if (!env.SITE_PASSWORD || !env.SESSION_SECRET) return html(loginPage('Site password is not configured. Add SITE_PASSWORD and SESSION_SECRET in Cloudflare Pages settings.'), 503);
    const form = await request.formData();
    const supplied = String(form.get('password') || '');
    if (!safeEqual(supplied, env.SITE_PASSWORD)) return html(loginPage('Incorrect password. Please try again.'), 401);
    const payload = bytesToBase64Url(new TextEncoder().encode(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })));
    const signature = bytesToBase64Url(await sign(payload, env.SESSION_SECRET));
    return new Response(null, { status: 303, headers: { 'Location': '/', 'Cache-Control': 'no-store', 'Set-Cookie': `${COOKIE_NAME}=${payload}.${signature}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_SECONDS}` } });
  }
  if (url.pathname === '/__auth/logout') {
    return new Response(null, { status: 303, headers: { 'Location': '/', 'Cache-Control': 'no-store', 'Set-Cookie': `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0` } });
  }
  if (!env.SITE_PASSWORD || !env.SESSION_SECRET) return html(loginPage('Site password is not configured. Add SITE_PASSWORD and SESSION_SECRET in Cloudflare Pages settings.'), 503);
  if (!await validSession(request, env.SESSION_SECRET)) return html(loginPage(), 401);
  return next();
}
