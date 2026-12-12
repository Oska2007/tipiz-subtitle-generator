const WORD_VALUES = new Map([
  ['zero', 0],
  ['one', 1], ['two', 2], ['three', 3], ['four', 4], ['five', 5],
  ['six', 6], ['seven', 7], ['eight', 8], ['nine', 9], ['ten', 10],
  ['eleven', 11], ['twelve', 12], ['thirteen', 13], ['fourteen', 14],
  ['fifteen', 15], ['sixteen', 16], ['seventeen', 17], ['eighteen', 18], ['nineteen', 19],
  ['twenty', 20], ['thirty', 30], ['forty', 40], ['fifty', 50],
  ['sixty', 60], ['seventy', 70], ['eighty', 80], ['ninety', 90],
]);

for (const [tensWord, tensValue] of [['twenty', 20], ['thirty', 30], ['forty', 40], ['fifty', 50], ['sixty', 60], ['seventy', 70], ['eighty', 80], ['ninety', 90]]) {
  for (let unit = 1; unit <= 9; unit += 1) {
    WORD_VALUES.set(`${tensWord}-${[...WORD_VALUES.entries()].find(([, value]) => value === unit)?.[0]}`, tensValue + unit);
  }
}

const TOKEN_RE = /(?<![\p{L}\p{N}_])(?:\d[\d,]*(?:\.\d+)?|[a-z]+(?:-[a-z]+)*)(?![\p{L}\p{N}_])/giu;
const SCALE_WORDS = new Set(['thousand', 'million', 'billion', 'trillion']);
const NUMBER_UNITS = new Set([
  'star', 'stars', 'year', 'years', 'light-year', 'light-years', 'mile', 'miles',
  'kilometer', 'kilometers', 'kilometre', 'kilometres', 'meter', 'meters', 'metre', 'metres',
  'second', 'seconds', 'minute', 'minutes', 'hour', 'hours', 'day', 'days', 'week', 'weeks',
  'month', 'months', 'percent', 'percentage', 'dollar', 'dollars', 'pound', 'pounds',
  'million', 'billion', 'thousand', 'degree', 'degrees', 'point', 'points', 'people',
  'person', 'persons', 'times', 'time', 'percent', 'km', 'kg', 'lbs', 'feet', 'foot',
]);

function cleanNumericToken(token) {
  return token.replaceAll(',', '');
}

function numericTokenValue(token) {
  if (/^\d[\d,]*(?:\.\d+)?$/.test(token)) {
    const value = Number(cleanNumericToken(token));
    return Number.isFinite(value) ? value : null;
  }
  return null;
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return String(value);
  const [integer, fraction] = String(value).split('.');
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}

function parseIntegerTokens(tokens) {
  let total = 0;
  let current = 0;
  let consumed = 0;
  let sawNumber = false;
  let previousWasNumber = false;

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index].text.toLowerCase();
    if (token === 'and') {
      if (!sawNumber || !previousWasNumber || !tokens[index + 1]) break;
      const next = tokens[index + 1].text.toLowerCase();
      if (!WORD_VALUES.has(next) && numericTokenValue(next) === null) break;
      consumed += 1;
      previousWasNumber = false;
      continue;
    }

    if (token === 'hundred') {
      if (!sawNumber) current = 1;
      current = (current || 1) * 100;
      sawNumber = true;
      previousWasNumber = true;
      consumed += 1;
      continue;
    }

    if (SCALE_WORDS.has(token)) {
      const nextIndex = tokens[index + 1]?.text.toLowerCase() === 'and' ? index + 2 : index + 1;
      const following = tokens[nextIndex]?.text.toLowerCase();
      const hasFollowingNumber = WORD_VALUES.has(following) || numericTokenValue(following || '') !== null;
      // Leave a trailing magnitude word (e.g. "nineteen million") visible to
      // the model so it can form idiomatic Sinhala such as "මිලියන 19ක්".
      // Absorb it only when it is part of a compound value ("one thousand nine hundred").
      if (!hasFollowingNumber) break;
      const scale = token === 'thousand' ? 1_000
        : token === 'million' ? 1_000_000
          : token === 'billion' ? 1_000_000_000 : 1_000_000_000_000;
      total += (current || 1) * scale;
      current = 0;
      sawNumber = true;
      previousWasNumber = true;
      consumed += 1;
      continue;
    }

    const wordValue = WORD_VALUES.get(token);
    const digitValue = numericTokenValue(token);
    if (wordValue !== undefined) {
      current += wordValue;
      sawNumber = true;
      previousWasNumber = true;
      consumed += 1;
      continue;
    }

    if (digitValue !== null && Number.isInteger(digitValue)) {
      current += digitValue;
      sawNumber = true;
      previousWasNumber = true;
      consumed += 1;
      continue;
    }

    break;
  }

  if (!sawNumber) return null;
  return { value: total + current, consumed };
}

function parseSpokenNumberAt(tokens, startIndex) {
  const first = tokens[startIndex];
  if (!first) return null;

  const directNumber = numericTokenValue(first.text);
  if (directNumber !== null) {
    return {
      start: first.start,
      end: first.end,
      value: formatNumber(directNumber),
      tokenCount: 1,
      sourceTokens: [first.text],
    };
  }

  const numberWord = first.text.toLowerCase();
  if (!WORD_VALUES.has(numberWord)) return null;

  const integerPart = parseIntegerTokens(tokens.slice(startIndex));
  if (!integerPart) return null;

  let endIndex = startIndex + integerPart.consumed - 1;
  let value = formatNumber(integerPart.value);
  const nextToken = tokens[endIndex + 1]?.text.toLowerCase();

  // Spoken decimal, e.g. "nineteen point five".
  if (nextToken === 'point') {
    const fraction = parseFraction(tokens, endIndex + 2);
    if (fraction) {
      value = `${formatNumber(integerPart.value)}.${fraction.digits}`;
      endIndex = fraction.endIndex;
    }
  } else {
    // Mixed spoken + numeric decimal, e.g. "four hundred and 1.5".
    const possibleDecimal = tokens[endIndex + 1];
    const match = possibleDecimal?.text.match(/^(\d[\d,]*)\.(\d+)$/);
    if (match) {
      value = `${formatNumber(integerPart.value + Number(match[1].replaceAll(',', '')))}.${match[2]}`;
      endIndex += 1;
    }
  }

  const consumedTokens = tokens.slice(startIndex, endIndex + 1);
  if (!shouldProtectNumber(tokens, startIndex, endIndex, consumedTokens)) return null;

  return {
    start: first.start,
    end: tokens[endIndex].end,
    value,
    tokenCount: consumedTokens.length,
    sourceTokens: consumedTokens.map((item) => item.text),
  };
}

function parseFraction(tokens, startIndex) {
  const items = [];
  let index = startIndex;
  while (index < tokens.length && items.length < 6) {
    const token = tokens[index].text.toLowerCase();
    if (token === 'and') {
      index += 1;
      continue;
    }
    if (SCALE_WORDS.has(token)) break;
    if (WORD_VALUES.has(token) || numericTokenValue(token) !== null) {
      items.push(tokens[index]);
      index += 1;
      continue;
    }
    break;
  }
  if (items.length === 0) return null;

  let digits = '';
  const allSingleDigits = items.every((item) => {
    const token = item.text.toLowerCase();
    const value = WORD_VALUES.get(token);
    return (value !== undefined && value >= 0 && value <= 9)
      || /^\d$/.test(token);
  });

  if (allSingleDigits) {
    digits = items.map((item) => {
      const token = item.text.toLowerCase();
      return WORD_VALUES.has(token) ? WORD_VALUES.get(token) : token;
    }).join('');
  } else {
    const parsed = parseIntegerTokens(items);
    if (!parsed || parsed.value < 0) return null;
    digits = String(parsed.value);
  }

  return { digits, endIndex: index - 1 };
}

function shouldProtectNumber(tokens, startIndex, endIndex, consumedTokens) {
  const first = tokens[startIndex].text.toLowerCase();
  const previous = tokens[startIndex - 1]?.text.toLowerCase();
  const next = tokens[endIndex + 1]?.text.toLowerCase();

  // "No one knows" and "one of them" use a pronoun, not a count.
  if (first === 'one' && (previous === 'no' || next === 'of')) return false;

  // Ambiguous single "one" is protected only when the sentence clearly counts.
  if (consumedTokens.length === 1 && first === 'one') {
    const isWholeCue = startIndex === 0 && endIndex === tokens.length - 1;
    const countMarker = new Set(['only', 'just', 'exactly', 'number', 'chapter', 'episode', 'season', 'page', 'level', 'age']).has(previous);
    const countNext = new Set(['more', 'less', 'person', 'people', 'thing', 'things', 'star', 'stars', 'year', 'years', 'time', 'times', 'day', 'days']).has(next);
    if (!isWholeCue && !countMarker && !countNext) return false;
  }
  return true;
}

/**
 * Finds confidently recognizable cardinal numbers in English subtitle text and
 * returns spans containing normalized digits. Alphanumeric IDs such as DX3906
 * are excluded by TOKEN_RE boundaries.
 */
export function extractNumberSpans(text) {
  const tokens = [...String(text).matchAll(TOKEN_RE)].map((match) => ({
    text: match[0],
    start: match.index,
    end: match.index + match[0].length,
  }));

  const spans = [];
  let tokenIndex = 0;
  while (tokenIndex < tokens.length) {
    const parsed = parseSpokenNumberAt(tokens, tokenIndex);
    if (!parsed) {
      tokenIndex += 1;
      continue;
    }
    spans.push(parsed);
    tokenIndex += parsed.tokenCount;
  }

  // Avoid partial overlapping spans and normalize punctuation outside the number.
  const unique = [];
  let lastEnd = -1;
  for (const span of spans) {
    if (span.start < lastEnd) continue;
    unique.push(span);
    lastEnd = span.end;
  }
  return unique;
}
