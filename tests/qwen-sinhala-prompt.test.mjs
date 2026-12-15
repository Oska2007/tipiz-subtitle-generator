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


test('v1.5 prompt protects speaker, addressee, and responsibility roles', () => {
  const prompt = buildSystemPrompt({}, [
    { id: '14', original: 'Oh, it’s definitely your fault.' },
    { id: '36', original: 'Hey, Pop Pop.' },
  ], [], []);
  assert.match(prompt, /SPEAKER, ADDRESSEE AND MEANING-ROLE CHECK/i);
  assert.match(prompt, /“your” points directly to the person being addressed/i);
  assert.match(prompt, /direct “you\/your” must not become “he\/she\/they”/i);
  assert.match(prompt, /Pop Pop.*grandfather/i);
});

test('v1.5 prompt calibrates idiomatic song meaning without forcing literal translations', () => {
  const prompt = buildSystemPrompt({}, [
    { id: '19', original: 'I’ve been lucky lately.' },
    { id: '20', original: 'Feeling myself every night.' },
  ], [], []);
  assert.match(prompt, /“lucky” with “ලාභය”/);
  assert.match(prompt, /Feeling myself.*feeling confident/i);
  assert.match(prompt, /interpret adjacent lines together/i);
});


test('v1.6 prompt treats connected lyrics as one meaning unit and avoids unsupported slang guesses', () => {
  const prompt = buildSystemPrompt({}, [
    { id: '20', original: "I've been bad lately" },
    { id: '21', original: 'Feeling myself every night' },
  ], [], []);
  assert.match(prompt, /LYRICS, PODCASTS AND VOICE-OVER/i);
  assert.match(prompt, /neighbouring lyric cues together/i);
  assert.match(prompt, /“Feeling myself” is an idiom/i);
  assert.match(prompt, /do not translate “feeling myself” as thinking about one’s feelings/i);
  assert.match(prompt, /do not choose a dictionary meaning for a lyric slang word in isolation/i);
  assert.match(prompt, /Do not force rhymes/i);
});

test('v1.6 prompt distinguishes podcast headlines, reassurance and narration registers', () => {
  const prompt = buildSystemPrompt({}, [
    { id: '26', original: 'breathe, and remember, it is okay.' },
    { id: '33', original: 'It is a beautiful November morning in New York.' },
  ], [], []);
  assert.match(prompt, /podcast headlines or programme titles/i);
  assert.match(prompt, /“හුස්ම ගන්න”/);
  assert.match(prompt, /voice-over\/weather narration/i);
  assert.match(prompt, /do not mistranslate “morning” as dawn/i);
});

test('v1.6 keeps normal batch size and does not request separate proofreading', () => {
  const prompt = buildSystemPrompt({}, [], [], []);
  assert.equal(BATCH_SIZE, 30);
  assert.match(prompt, /SILENT QUALITY REVIEW BEFORE RETURNING/i);
  assert.match(prompt, /Return exactly one non-empty translation for every cue/i);
});
