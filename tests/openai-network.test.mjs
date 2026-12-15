import test from 'node:test';
import assert from 'node:assert/strict';
import { BATCH_SIZE, isRetryableNetworkError } from '../public/modules/openai.js';

test('normal translation batches use 30 cues', () => {
  assert.equal(BATCH_SIZE, 30);
});

test('Chromium Failed to fetch errors are retryable', () => {
  assert.equal(isRetryableNetworkError(new TypeError('Failed to fetch')), true);
});

test('QUIC idle timeout text is retryable', () => {
  assert.equal(isRetryableNetworkError(new TypeError('net::ERR_QUIC_PROTOCOL_ERROR.QUIC_NETWORK_IDLE_TIMEOUT')), true);
});

test('unrelated programming errors are not retryable', () => {
  assert.equal(isRetryableNetworkError(new Error('Cannot read properties of undefined')), false);
});
