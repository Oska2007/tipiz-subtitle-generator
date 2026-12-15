// Cloudflare Pages Function: /api/qwen/chat/completions
// QwenCloud API keys remain server-side as the QWENCLOUD_API_KEY secret.
const QWEN_MODEL = 'qwen3.7-flash';
const QWEN_ENDPOINT = 'https://ap-southeast-1.maas.qwencloudapi.com/compatible-mode/v1/chat/completions';

function jsonError(message, status) {
  return Response.json({ error: { message } }, {
    status,
    headers: { 'cache-control': 'no-store' },
  });
}

export async function onRequest({ request, env, params }) {
  if (request.method !== 'POST') {
    return jsonError('Method not allowed.', 405);
  }

  if (!env.QWENCLOUD_API_KEY) {
    return jsonError('QWENCLOUD_API_KEY is missing. Add it under Cloudflare Pages → Settings → Variables and Secrets, then redeploy.', 503);
  }

  const route = Array.isArray(params?.path) ? params.path.join('/') : String(params?.path || '');
  if (route !== 'chat/completions') {
    return jsonError('Unsupported QwenCloud endpoint.', 404);
  }

  let input;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 1024 * 1024) {
      return jsonError('Request is too large. Reduce the subtitle batch size and retry.', 413);
    }
    input = raw ? JSON.parse(raw) : null;
  } catch {
    return jsonError('Request body must be valid JSON.', 400);
  }

  if (!input || typeof input !== 'object' || !Array.isArray(input.messages) || input.messages.length < 1) {
    return jsonError('A valid messages array is required.', 400);
  }

  // Pin the upstream model and disable reasoning for this subtitle workflow.
  // The browser cannot switch to a more expensive model through this proxy.
  const payload = {
    ...input,
    model: QWEN_MODEL,
    enable_thinking: false,
    stream: false,
  };
  delete payload.thinking;

  try {
    const upstream = await fetch(QWEN_ENDPOINT, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.QWENCLOUD_API_KEY}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(110_000),
    });

    const headers = new Headers({
      'content-type': upstream.headers.get('content-type') || 'application/json',
      'cache-control': 'no-store',
    });
    for (const name of ['retry-after', 'x-request-id']) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (error) {
    const message = error?.name === 'TimeoutError'
      ? 'QwenCloud request timed out at the Cloudflare proxy. Retry the batch.'
      : 'Cloudflare could not connect to QwenCloud. Check the QwenCloud region endpoint and try again.';
    return jsonError(message, 502);
  }
}
