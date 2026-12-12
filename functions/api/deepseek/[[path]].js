// Cloudflare Pages catch-all route for /api/deepseek/*
// File must be functions/api/deepseek/[[path]].js (not nested in a folder).
export async function onRequest({ request, env, params }) {
  if (request.method !== 'POST') {
    return Response.json({ error: { message: 'Method not allowed.' } }, { status: 405 });
  }
  if (!env.DEEPSEEK_API_KEY) {
    return Response.json({ error: { message: 'DEEPSEEK_API_KEY is missing. Add it under Pages → Settings → Variables and Secrets, then redeploy.' } }, { status: 503 });
  }

  // Only expose the endpoint this app needs; do not create an open API proxy.
  const route = Array.isArray(params?.path) ? params.path.join('/') : String(params?.path || '');
  if (route !== 'chat/completions') {
    return Response.json({ error: { message: 'Unsupported DeepSeek endpoint.' } }, { status: 404 });
  }

  try {
    const upstream = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${env.DEEPSEEK_API_KEY}`,
        'content-type': 'application/json',
      },
      body: request.body,
    });
    const headers = new Headers({
      'content-type': upstream.headers.get('content-type') || 'application/json',
      'cache-control': 'no-store',
    });
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (error) {
    return Response.json({ error: { message: `Cloudflare could not reach DeepSeek: ${error?.message || 'upstream network error'}` } }, { status: 502 });
  }
}
