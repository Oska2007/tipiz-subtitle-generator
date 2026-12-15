// Cloudflare Pages Function: /api/openai/chat/completions
// The OpenAI API key stays server-side in the OPENAI_API_KEY Pages secret.
const MODEL = 'gpt-6-luna';
const ENDPOINT = 'https://api.openai.com/v1/chat/completions';
const REASONING_EFFORT = 'low';
const MAX_REQUEST_BYTES = 1024 * 1024;
const MAX_COMPLETION_TOKENS = 4096;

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

function readRequestId(headers, bodyText) {
  const headerId = headers.get('x-request-id') || headers.get('request-id');
  if (headerId) return headerId;
  try {
    const body = JSON.parse(bodyText);
    return body?.request_id || body?.requestId || body?.id || null;
  } catch {
    return null;
  }
}

export async function onRequest({ request, env, params }) {
  if (request.method !== 'POST') return jsonError('Method not allowed.', 405);

  if (!env.OPENAI_API_KEY) {
    return jsonError('OPENAI_API_KEY is missing. Add it under Cloudflare Pages → Settings → Variables and Secrets, then redeploy.', 503);
  }

  const route = Array.isArray(params?.path) ? params.path.join('/') : String(params?.path || '');
  if (route !== 'chat/completions') return jsonError('Unsupported OpenAI endpoint.', 404);

  let input;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_REQUEST_BYTES) {
      return jsonError('Request is too large. Reduce the subtitle batch size and retry.', 413);
    }
    input = raw ? JSON.parse(raw) : null;
  } catch {
    return jsonError('Request body must be valid JSON.', 400);
  }

  if (!input || typeof input !== 'object' || !Array.isArray(input.messages) || input.messages.length < 1) {
    return jsonError('A valid messages array is required.', 400);
  }
  if (!input.response_format || input.response_format.type !== 'json_schema' || !input.response_format.json_schema?.schema) {
    return jsonError('A valid JSON Schema response_format is required for subtitle safety.', 400);
  }

  // Pin model, reasoning effort and output ceiling server-side. Ignore any
  // browser-supplied model/temperature/reasoning overrides to prevent cost drift.
  const payload = {
    model: MODEL,
    messages: input.messages,
    response_format: input.response_format,
    max_completion_tokens: Math.min(
      Number.isInteger(input.max_completion_tokens) ? input.max_completion_tokens : MAX_COMPLETION_TOKENS,
      MAX_COMPLETION_TOKENS,
    ),
    reasoning_effort: REASONING_EFFORT,
    store: false,
    stream: false,
  };

  const startedAt = Date.now();
  try {
    const upstream = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.OPENAI_API_KEY}`,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(110_000),
    });

    const rawBody = await upstream.text();
    const contentType = upstream.headers.get('content-type') || 'unknown';
    const requestId = readRequestId(upstream.headers, rawBody);
    const server = upstream.headers.get('server');
    let parsedBody = null;
    try { parsedBody = rawBody ? JSON.parse(rawBody) : {}; } catch { parsedBody = null; }

    const usage = parsedBody?.usage || {};
    const usageSummary = {
      inputTokens: usage.prompt_tokens ?? usage.input_tokens ?? null,
      outputTokens: usage.completion_tokens ?? usage.output_tokens ?? null,
      totalTokens: usage.total_tokens ?? null,
      cachedInputTokens: usage.prompt_tokens_details?.cached_tokens ?? usage.input_tokens_details?.cached_tokens ?? null,
      reasoningTokens: usage.completion_tokens_details?.reasoning_tokens ?? usage.output_tokens_details?.reasoning_tokens ?? null,
    };

    console.log('[OPENAI_PROXY]', JSON.stringify({
      status: upstream.status,
      contentType,
      requestId,
      server,
      elapsedMs: Date.now() - startedAt,
      model: MODEL,
      reasoningEffort: REASONING_EFFORT,
      usage: usageSummary,
    }));

    if (!parsedBody) {
      const preview = cleanBodyPreview(rawBody);
      const details = [
        `OpenAI upstream returned non-JSON HTTP ${upstream.status}.`,
        `Content-Type: ${contentType}.`,
        server ? `Server: ${server}.` : '',
        requestId ? `OpenAI request ID: ${requestId}.` : '',
        preview ? `Response preview: ${preview}` : 'The upstream response body was empty.',
      ].filter(Boolean).join(' ');
      console.error('[OPENAI_UPSTREAM_NON_JSON]', JSON.stringify({
        status: upstream.status,
        contentType,
        requestId,
        server,
        elapsedMs: Date.now() - startedAt,
        bodyPreview: preview,
      }));
      return jsonError(details, 502, {
        diagnostics: { upstreamStatus: upstream.status, contentType, requestId, server, elapsedMs: Date.now() - startedAt, bodyPreview: preview },
      });
    }

    const headers = new Headers({
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    });
    for (const name of ['retry-after', 'x-request-id', 'openai-processing-ms', 'x-ratelimit-remaining-requests', 'x-ratelimit-reset-requests']) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name === 'x-request-id' ? 'x-openai-request-id' : name, value);
    }
    if (requestId) headers.set('x-openai-request-id', requestId);
    return new Response(rawBody, { status: upstream.status, headers });
  } catch (error) {
    console.error('[OPENAI_PROXY_FETCH_ERROR]', JSON.stringify({
      name: error?.name || 'Error',
      message: String(error?.message || 'Unknown fetch error').slice(0, 500),
      elapsedMs: Date.now() - startedAt,
      model: MODEL,
    }));
    const message = error?.name === 'TimeoutError'
      ? 'OpenAI request timed out at the Cloudflare proxy. Retry the batch.'
      : `Cloudflare could not complete the connection to OpenAI (${error?.name || 'network error'}). Check the OpenAI API status and Cloudflare Pages function logs.`;
    return jsonError(message, 502);
  }
}
