import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/qwen/[[path]].js';

const encoder = new TextEncoder();

function makeRequest(body, method = 'POST') {
  return new Request('https://studio.example/api/qwen/chat/completions', {
    method,
    headers: { 'content-type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(body),
  });
}

test('Qwen proxy rejects non-POST requests', async () => {
  const response = await onRequest({ request: makeRequest({}, 'GET'), env: {}, params: { path: ['chat', 'completions'] } });
  assert.equal(response.status, 405);
});

test('Qwen proxy reports a missing server-side API key', async () => {
  const response = await onRequest({ request: makeRequest({ messages: [{ role: 'user', content: 'hi' }] }), env: {}, params: { path: ['chat', 'completions'] } });
  assert.equal(response.status, 503);
  const payload = await response.json();
  assert.match(payload.error.message, /QWENCLOUD_API_KEY/);
});

test('Qwen proxy accepts only chat/completions route', async () => {
  const response = await onRequest({ request: makeRequest({ messages: [{ role: 'user', content: 'hi' }] }), env: { QWENCLOUD_API_KEY: 'test-secret' }, params: { path: ['models'] } });
  assert.equal(response.status, 404);
});

test('Qwen proxy pins model, disables thinking and keeps key server-side', async () => {
  const originalFetch = globalThis.fetch;
  let capturedUrl;
  let capturedOptions;
  globalThis.fetch = async (url, options) => {
    capturedUrl = String(url);
    capturedOptions = options;
    return new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: '{"translations":[]}' }, finish_reason: 'stop' }] }), {
      status: 200,
      headers: { 'content-type': 'application/json', 'x-request-id': 'test-request' },
    });
  };

  try {
    const request = makeRequest({
      model: 'some-expensive-model',
      thinking: { type: 'enabled' },
      enable_thinking: true,
      messages: [{ role: 'user', content: 'Return JSON.' }],
      response_format: { type: 'json_object' },
      stream: true,
    });
    const response = await onRequest({ request, env: { QWENCLOUD_API_KEY: 'server-only-test-secret' }, params: { path: ['chat', 'completions'] } });
    assert.equal(response.status, 200);
    assert.equal(capturedUrl, 'https://ap-southeast-1.maas.qwencloudapi.com/compatible-mode/v1/chat/completions');
    assert.equal(capturedOptions.headers.authorization, 'Bearer server-only-test-secret');
    const sent = JSON.parse(capturedOptions.body);
    assert.equal(sent.model, 'qwen3.7-flash');
    assert.equal(sent.enable_thinking, false);
    assert.equal(sent.stream, false);
    assert.equal('thinking' in sent, false);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('x-request-id'), 'test-request');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Qwen proxy rejects malformed JSON body', async () => {
  const request = new Request('https://studio.example/api/qwen/chat/completions', { method: 'POST', body: '{broken' });
  const response = await onRequest({ request, env: { QWENCLOUD_API_KEY: 'test-secret' }, params: { path: ['chat', 'completions'] } });
  assert.equal(response.status, 400);
});


test('Qwen proxy converts non-JSON upstream gateway errors into safe diagnostics', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('<html><body>upstream gateway failure</body></html>', {
    status: 520,
    headers: { 'content-type': 'text/html; charset=utf-8', 'server': 'cloudflare', 'cf-ray': 'test-ray-id' },
  });
  try {
    const response = await onRequest({
      request: makeRequest({ messages: [{ role: 'user', content: 'translate sample' }] }),
      env: { QWENCLOUD_API_KEY: 'server-only-test-secret' },
      params: { path: ['chat', 'completions'] },
    });
    assert.equal(response.status, 502);
    const payload = await response.json();
    assert.match(payload.error.message, /HTTP 520/);
    assert.match(payload.error.message, /test-ray-id/);
    assert.equal(payload.diagnostics.upstreamStatus, 520);
    assert.doesNotMatch(JSON.stringify(payload), /server-only-test-secret/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
