// Cloudflare Pages Function: /api/qwen/chat/completions
// QwenCloud API keys remain server-side as the QWENCLOUD_API_KEY secret.
const QWEN_MODEL = 'qwen3.7-flash';
const QWEN_ENDPOINT = 'https://ap-southeast-1.maas.qwencloudapi.com/compatible-mode/v1/chat/completions';

function jsonError(message, status, extra = {}) {
  return Response.json({ error: { message }, ...extra }, {
    status,
    headers: { 'cache-control': 'no-store' },
  });
}

function cleanBodyPreview(value) {
  return String(value || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 700);
}

function getRequestId(headers, bodyText) {
  const headerId = headers.get('x-request-id')
    || headers.get('x-acs-request-id')
    || headers.get('x-dashscope-request-id')
    || headers.get('request-id');
  if (headerId) return headerId;
  try {
    const body = JSON.parse(bodyText);
    return body?.request_id || body?.requestId || body?.request?.id || null;
  } catch {
    return null;
  }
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

  const startedAt = Date.now();
  try {
    const upstream = await fetch(QWEN_ENDPOINT, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.QWENCLOUD_API_KEY}`,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(110_000),
    });

    // Read the body once so non-JSON gateway responses (for example an HTML
    // HTTP 520 page) can be reported instead of being hidden by the browser UI.
    const rawBody = await upstream.text();
    const contentType = upstream.headers.get('content-type') || 'unknown';
    const requestId = getRequestId(upstream.headers, rawBody);
    const cfRay = upstream.headers.get('cf-ray');
    const server = upstream.headers.get('server');
    let parsedBody = null;
    try {
      parsedBody = rawBody ? JSON.parse(rawBody) : {};
    } catch {
      parsedBody = null;
    }

    console.log('[QWENCLOUD_PROXY]', JSON.stringify({
      status: upstream.status,
      contentType,
      requestId,
      cfRay,
      server,
      elapsedMs: Date.now() - startedAt,
      model: QWEN_MODEL,
      region: 'ap-southeast-1',
    }));

    if (!parsedBody) {
      const preview = cleanBodyPreview(rawBody);
      const details = [
        `QwenCloud upstream returned non-JSON HTTP ${upstream.status}.`,
        `Content-Type: ${contentType}.`,
        server ? `Server: ${server}.` : '',
        cfRay ? `CF-Ray: ${cfRay}.` : '',
        requestId ? `Qwen request ID: ${requestId}.` : '',
        preview ? `Response preview: ${preview}` : 'The upstream response body was empty.',
      ].filter(Boolean).join(' ');

      console.error('[QWENCLOUD_UPSTREAM_NON_JSON]', JSON.stringify({
        status: upstream.status,
        contentType,
        requestId,
        cfRay,
        server,
        elapsedMs: Date.now() - startedAt,
        bodyPreview: preview,
      }));

      return jsonError(details, 502, {
        diagnostics: {
          upstreamStatus: upstream.status,
          contentType,
          requestId,
          cfRay,
          server,
          elapsedMs: Date.now() - startedAt,
          bodyPreview: preview,
        },
      });
    }

    const headers = new Headers({
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    });
    for (const name of ['retry-after', 'x-request-id', 'x-acs-request-id', 'x-dashscope-request-id']) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    if (cfRay) headers.set('x-upstream-cf-ray', cfRay);
    return new Response(rawBody, { status: upstream.status, headers });
  } catch (error) {
    console.error('[QWENCLOUD_PROXY_FETCH_ERROR]', JSON.stringify({
      name: error?.name || 'Error',
      message: String(error?.message || 'Unknown fetch error').slice(0, 500),
      elapsedMs: Date.now() - startedAt,
      model: QWEN_MODEL,
      region: 'ap-southeast-1',
    }));
    const message = error?.name === 'TimeoutError'
      ? 'QwenCloud request timed out at the Cloudflare proxy. Retry the batch.'
      : `Cloudflare could not complete the connection to QwenCloud (${error?.name || 'network error'}). Check the QwenCloud region endpoint and Cloudflare Pages function logs.`;
    return jsonError(message, 502);
  }
}
