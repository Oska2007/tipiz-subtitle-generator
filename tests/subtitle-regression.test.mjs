import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSubtitle, translateCueRecords, assembleSubtitle } from '../public/modules/subtitle.js';
import { recoverProtectedNumber } from '../public/modules/number-recovery.js';

function recordsFor(body) {
  const parsed = parseSubtitle(`1\n00:00:01,000 --> 00:00:02,000\n${body}\n`);
  return { parsed, records: translateCueRecords(parsed) };
}

test('Cue 632: spoken One remains translatable and is not a protected number marker', () => {
  const { records } = recordsFor('Okay. One more box to go.');
  assert.equal(records[0].masked, 'Okay. One more box to go.');
  assert.equal(records[0].placeholders.filter((item) => item.kind === 'number').length, 0);
});

test('English number words remain naturalizable for small counts', () => {
  for (const source of ['Two people are here.', 'Three more days.', 'Twenty years ago.']) {
    const { records } = recordsFor(source);
    assert.equal(records[0].placeholders.filter((item) => item.kind === 'number').length, 0, source);
  }
});

test('explicit numeric notation remains protected', () => {
  const { records } = recordsFor('It costs $19,900 for 1.5 hours.');
  const protectedNumbers = records[0].placeholders.filter((item) => item.kind === 'number');
  assert.equal(protectedNumbers.length, 2);
  assert.deepEqual(protectedNumbers.map((item) => item.value), ['19,900', '1.5']);
  assert.ok(protectedNumbers.every((item) => records[0].masked.includes(item.token)));
});

test('formatting tags remain protected while spoken numbers are not', () => {
  const { records } = recordsFor('<i>One more box</i> to go.');
  assert.equal(records[0].placeholders.filter((item) => item.kind === 'format').length, 2);
  assert.equal(records[0].placeholders.filter((item) => item.kind === 'number').length, 0);
});

test('assembling a translated cue preserves its original timestamp and cue count', () => {
  const parsed = parseSubtitle('1\n00:00:01,000 --> 00:00:02,000\nOne more box to go.\n\n2\n00:00:03,000 --> 00:00:04,000\n$19,900.\n');
  const output = assembleSubtitle(parsed, new Map([['1', 'තව එක පෙට්ටියයි ඉතුරු.'], ['2', '$19,900.']]));
  assert.match(output, /00:00:01,000 --> 00:00:02,000/);
  assert.match(output, /00:00:03,000 --> 00:00:04,000/);
  assert.equal((output.match(/--> /g) || []).length, 2);
  assert.match(output, /තව එක පෙට්ටියයි ඉතුරු\./);
});


test('large comma-grouped currency values are recognized as one numeric literal', () => {
  const { records } = recordsFor('And if I want to put all $7,945,400 into a hot tub...');
  const numbers = records[0].placeholders.filter((item) => item.kind === 'number');
  assert.equal(numbers.length, 1);
  assert.equal(numbers[0].value, '7,945,400');
  assert.match(records[0].masked, /\$__SSS_PH_0000__/);
});

test('large comma-grouped values restore exactly without losing comma formatting', () => {
  const placeholder = { value: '7,945,400' };
  const result = recoverProtectedNumber('මට ඩොලර් 7,945,400ක් ඕනේ.', placeholder);
  assert.equal(result.ok, true);
  assert.equal(result.text, 'මට ඩොලර් 7,945,400ක් ඕනේ.');
});

test('large comma-grouped value replaces one incorrect translated numeric literal safely', () => {
  const placeholder = { value: '7,973,000' };
  const result = recoverProtectedNumber('මගේ ඩොලර් 7,973,001ක් අරගෙන යන්න.', placeholder);
  assert.equal(result.ok, true);
  assert.equal(result.text, 'මගේ ඩොලර් 7,973,000ක් අරගෙන යන්න.');
});
