import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/openai/[[path]].js';

function makeRequest(body, method = 'POST') {
  return new Request('https://studio.example/api/openai/chat/completions', {
    method,
    headers: { 'content-type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(body),
  });
}

const sampleSchema = {
  type: 'json_schema',
  json_schema: {
    name: 'subtitle_translations',
    strict: true,
    schema: {
      type: 'object',
      properties: { translations: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, text: { type: 'string' } }, required: ['id', 'text'], additionalProperties: false } } },
      required: ['translations'],
      additionalProperties: false,
    },
  },
};

function sampleBody(extra = {}) {
  return { model: 'untrusted-browser-model', messages: [{ role: 'user', content: 'Translate.' }], response_format: sampleSchema, temperature: 0.25, reasoning_effort: 'max', max_completion_tokens: 4096, stream: true, ...extra };
}

test('OpenAI proxy rejects non-POST requests', async () => {
  const response = await onRequest({ request: makeRequest({}, 'GET'), env: {}, params: { path: ['chat', 'completions'] } });
  assert.equal(response.status, 405);
});

test('OpenAI proxy reports missing server-side API key', async () => {
  const response = await onRequest({ request: makeRequest(sampleBody()), env: {}, params: { path: ['chat', 'completions'] } });
  assert.equal(response.status, 503);
  const payload = await response.json();
  assert.match(payload.error.message, /OPENAI_API_KEY/);
});

test('OpenAI proxy accepts only chat/completions route', async () => {
  const response = await onRequest({ request: makeRequest(sampleBody()), env: { OPENAI_API_KEY: 'test-secret' }, params: { path: ['models'] } });
  assert.equal(response.status, 404);
});

test('OpenAI proxy pins GPT-6 Luna and low reasoning effort; keeps key server-side', async () => {
  const originalFetch = globalThis.fetch;
  let capturedUrl;
  let capturedOptions;
  globalThis.fetch = async (url, options) => {
    capturedUrl = String(url);
    capturedOptions = options;
    return new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: '{"translations":[]}' }, finish_reason: 'stop' }], usage: { prompt_tokens: 10, completion_tokens: 4, total_tokens: 14 } }), {
      status: 200,
      headers: { 'content-type': 'application/json', 'x-request-id': 'test-openai-request' },
    });
  };
  try {
    const response = await onRequest({ request: makeRequest(sampleBody()), env: { OPENAI_API_KEY: 'server-only-test-secret' }, params: { path: ['chat', 'completions'] } });
    assert.equal(response.status, 200);
    assert.equal(capturedUrl, 'https://api.openai.com/v1/chat/completions');
    assert.equal(capturedOptions.headers.authorization, 'Bearer server-only-test-secret');
    const sent = JSON.parse(capturedOptions.body);
    assert.equal(sent.model, 'gpt-6-luna');
    assert.equal(sent.reasoning_effort, 'low');
    assert.equal(sent.store, false);
    assert.equal(sent.stream, false);
    assert.equal(sent.temperature, undefined);
    assert.equal(sent.max_completion_tokens, 4096);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('x-openai-request-id'), 'test-openai-request');
    assert.doesNotMatch(JSON.stringify(await response.clone().json()), /server-only-test-secret/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('OpenAI proxy rejects malformed JSON', async () => {
  const request = new Request('https://studio.example/api/openai/chat/completions', { method: 'POST', body: '{broken' });
  const response = await onRequest({ request, env: { OPENAI_API_KEY: 'test-secret' }, params: { path: ['chat', 'completions'] } });
  assert.equal(response.status, 400);
});

test('OpenAI proxy rejects missing JSON Schema response format', async () => {
  const response = await onRequest({ request: makeRequest({ messages: [{ role: 'user', content: 'hi' }] }), env: { OPENAI_API_KEY: 'test-secret' }, params: { path: ['chat', 'completions'] } });
  assert.equal(response.status, 400);
});

test('OpenAI proxy converts non-JSON upstream gateway errors into safe diagnostics', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('<html><body>upstream gateway failure</body></html>', {
    status: 520,
    headers: { 'content-type': 'text/html; charset=utf-8', server: 'cloudflare', 'cf-ray': 'test-ray-id' },
  });
  try {
    const response = await onRequest({ request: makeRequest(sampleBody()), env: { OPENAI_API_KEY: 'server-only-test-secret' }, params: { path: ['chat', 'completions'] } });
    assert.equal(response.status, 502);
    const payload = await response.json();
    assert.match(payload.error.message, /HTTP 520/);
    assert.equal(payload.diagnostics.upstreamStatus, 520);
    assert.doesNotMatch(JSON.stringify(payload), /server-only-test-secret/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
