export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  if (!env.DEEPSEEK_API_KEY) return Response.json({ error: { message: 'DeepSeek API key is not configured in Cloudflare Pages settings.' } }, { status: 503 });
  const incoming = new URL(request.url);
  const upstream = `https://api.deepseek.com/${incoming.pathname.replace(/^\/api\/deepseek\/?/, '')}`;
  const headers = new Headers(request.headers);
  headers.set('authorization', `Bearer ${env.DEEPSEEK_API_KEY}`);
  headers.set('content-type', 'application/json');
  headers.delete('cookie');
  headers.delete('host');
  try {
    const response = await fetch(upstream, { method: 'POST', headers, body: request.body });
    const outHeaders = new Headers(response.headers);
    outHeaders.delete('set-cookie');
    outHeaders.set('cache-control', 'no-store');
    return new Response(response.body, { status: response.status, headers: outHeaders });
  } catch {
    return Response.json({ error: { message: 'Could not connect to DeepSeek. Please retry.' } }, { status: 502 });
  }
}
