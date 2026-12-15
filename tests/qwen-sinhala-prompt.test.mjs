import test from 'node:test';
import assert from 'node:assert/strict';
import { BATCH_SIZE, buildSystemPrompt } from '../public/modules/qwen.js';

test('normal Qwen batches remain at 30 cues', () => {
  assert.equal(BATCH_SIZE, 30);
});

test('Sinhala prompt contains meaning-first naturalization guidance and difficult phrase calibrations', () => {
  const prompt = buildSystemPrompt({}, [
    { id: '1', original: 'Dr. Schmidt seemed to take it quite hard.' },
    { id: '2', original: 'No sign of struggle or forced entry.' },
  ], [], []);

  assert.match(prompt, /natural Sri Lankan Sinhala/i);
  assert.match(prompt, /English syntax/i);
  assert.match(prompt, /take it quite hard/i);
  assert.match(prompt, /forced entry/i);
  assert.match(prompt, /mistress/i);
  assert.match(prompt, /On her knees, head in a tub/i);
  assert.match(prompt, /SILENT QUALITY REVIEW/i);
  assert.match(prompt, /I’ve had better/i);
  assert.match(prompt, /Mom!/i);
  assert.match(prompt, /I can’t find socks/i);
  assert.match(prompt, /Coming!/i);
  assert.match(prompt, /Don’t jinx it/i);
  assert.match(prompt, /NATURALNESS TEST FOR EACH CUE/i);
});

test('prompt explicitly preserves uncertainty and fragments', () => {
  const prompt = buildSystemPrompt({}, [], [], []);
  assert.match(prompt, /If a cue is only half a sentence, keep it as a natural fragment/i);
  assert.match(prompt, /preserves the ambiguity/i);
  assert.match(prompt, /Preserve jokes, metaphors, clues and callbacks/i);
});
