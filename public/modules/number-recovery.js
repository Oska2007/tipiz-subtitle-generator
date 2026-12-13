import { extractNumberSpans } from './numbers.js';

function canonicalNumber(value) {
  let raw = String(value ?? '').replace(/\s+/g, '').replace(/[−–]/g, '-');
  if (!raw) return '';
  if (raw.includes('.') && raw.includes(',')) raw = raw.replaceAll(',', '');
  else if (raw.includes(',')) {
    const pieces = raw.split(',');
    raw = pieces.length === 2 && pieces[1].length !== 3
      ? `${pieces[0]}.${pieces[1]}`
      : raw.replaceAll(',', '');
  }
  const match = raw.match(/^([+-]?)(\d+)(?:\.(\d+))?$/);
  if (!match) return '';
  const sign = match[1] === '-' ? '-' : '';
  const integer = match[2].replace(/^0+(?=\d)/, '');
  const fraction = (match[3] || '').replace(/0+$/, '');
  return `${sign}${integer}${fraction ? `.${fraction}` : ''}`;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SI_ONES = {
  0: ['බිංදුව', 'බින්දුව', 'ශුන්‍යය'],
  1: ['එක', 'එක්'],
  2: ['දෙක', 'දෙ'],
  3: ['තුන', 'තුන්'],
  4: ['හතර', 'හාර'],
  5: ['පහ'],
  6: ['හය'],
  7: ['හත', 'හත්'],
  8: ['අට'],
  9: ['නවය', 'නව'],
};

const SI_TENS = {
  20: ['විස්ස', 'විසි'],
  30: ['තිහ', 'තිස්'],
  40: ['හතළිහ', 'හතලිහ', 'හතළිස්'],
  50: ['පනහ', 'පනස්'],
  60: ['හැට'],
  70: ['හැත්තෑව', 'හැත්තෑ'],
  80: ['අසූව', 'අසූ'],
  90: ['අනූව', 'අනූ'],
};

const SI_HUNDREDS = {
  1: ['සිය', 'එකසිය'],
  2: ['දෙසිය'],
  3: ['තුන්සිය'],
  4: ['හාරසිය'],
  5: ['පන්සිය'],
  6: ['හයසිය'],
  7: ['හත්සිය'],
  8: ['අටසිය'],
  9: ['නවසිය'],
};

function suffixVariants(words) {
  // Sinhala number words take case/classifier endings in natural dialogue:
  // තුනක, තුනට, තුනෙන්, තුනේ, තුනක්, etc. Match these as one number phrase.
  const endings = ['', 'යි', 'ක්', 'ක', 'ට', 'ෙන්', 'ේ', 'කට', 'කින්', 'ක්ම', 'ක්වත්'];
  return words.flatMap((word) => endings.map((ending) => `${word}${ending}`));
}

function integerSinhalaPatterns(number) {
  if (!Number.isInteger(number) || number < 0 || number > 999) return [];
  const variants = [];
  if (number < 10) variants.push(...suffixVariants(SI_ONES[number] || []));
  else if (number < 20) {
    const teen = {
      10: ['දහය', 'දහ'], 11: ['එකොළහ'], 12: ['දොළහ'], 13: ['දහතුන'],
      14: ['දහහතර'], 15: ['පහළොව'], 16: ['දහසය'], 17: ['දහහත'],
      18: ['දහඅට'], 19: ['දහනවය'],
    };
    variants.push(...suffixVariants(teen[number] || []));
  } else {
    const hundred = Math.floor(number / 100);
    const remainder = number % 100;
    const tens = Math.floor(remainder / 10) * 10;
    const ones = remainder % 10;
    const h = SI_HUNDREDS[hundred] || [];
    if (remainder === 0) variants.push(...suffixVariants(h));
    else if (remainder < 10) {
      for (const prefix of h) {
        for (const suffix of suffixVariants(SI_ONES[remainder] || [])) variants.push(`${prefix}\\s+${suffix}`);
      }
    } else if (ones === 0) {
      for (const prefix of h) for (const suffix of suffixVariants(SI_TENS[tens] || [])) variants.push(`${prefix}\\s+${suffix}`);
    } else if (tens >= 20) {
      for (const prefix of h) {
        for (const ten of (SI_TENS[tens] || [])) {
          for (const one of suffixVariants(SI_ONES[ones] || [])) {
            variants.push(`${prefix}\\s+${ten}\\s+${one}`);
            // Spoken forms such as "හාරසිය විසි එකයි" omit a repeated conjunction.
            variants.push(`${prefix}\\s+${ten}${one}`);
          }
        }
      }
    }
  }
  return [...new Set(variants)].sort((a, b) => b.length - a.length);
}

function sinhalaNumberRegex(value) {
  const canonical = canonicalNumber(value);
  if (!canonical) return null;
  const [integerText, fractionText] = canonical.split('.');
  const integer = Number(integerText);
  const integerPatterns = integerSinhalaPatterns(integer);
  if (!integerPatterns.length) return null;

  let pattern = `(?:${integerPatterns.join('|')})`;
  if (fractionText !== undefined) {
    const fractionPatterns = [...fractionText].map((digit) => integerSinhalaPatterns(Number(digit)));
    if (fractionPatterns.some((items) => !items.length)) return null;
    const fractionPattern = fractionPatterns.map((items) => `(?:${items.join('|')})`).join('\\s+');
    pattern += `\\s+(?:දශමය?|දශමෙන්)\\s+${fractionPattern}`;
  }
  return new RegExp(`(?<![\\p{L}\\p{N}])${pattern}(?![\\p{L}\\p{N}])`, 'gu');
}

function findNumericLiteralSpans(text) {
  const matches = [];
  const regex = /(?<![\p{L}\p{N}])[+-]?(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)(?!\d)/gu;
  for (const match of String(text).matchAll(regex)) {
    matches.push({ start: match.index, end: match.index + match[0].length, raw: match[0] });
  }
  return matches;
}

function findSinhalaEquivalent(text, value) {
  const regex = sinhalaNumberRegex(value);
  if (!regex) return null;
  const match = regex.exec(String(text));
  return match ? { start: match.index, end: match.index + match[0].length, raw: match[0] } : null;
}

// Sinhala commonly expresses a human count of two as inflected forms such
// as 'දෙන්න', 'දෙන්නට', 'දෙන්නා', or 'දෙදෙනා'. These are valid spoken
// realizations of the protected English number 'two', not a missing number.
function findColloquialTwo(text, value) {
  if (canonicalNumber(value) !== '2') return null;
  const pattern = /(?<![\p{L}\p{N}])(?:දෙන්න(?:ා|ට|ගේ|ගෙන්|ව|ම|ත්)?|දෙදෙන(?:ා|ට|ාගේ|ාගෙන්|ාට|ාම)?)(?![\p{L}\p{N}])/u;
  const match = pattern.exec(String(text));
  return match ? { start: match.index, end: match.index + match[0].length, raw: match[0] } : null;
}

// English 'once a week' is commonly localized as 'සතියකට දවසක්'.
// Here 'දවසක්' carries the singular/one-time meaning, so requiring an
// explicit 'එක' or digit would reject a valid, natural Sinhala translation.
function isNaturalOnceAWeek(text, value, placeholder) {
  if (canonicalNumber(value) !== '1') return false;
  const sourceAfter = String(placeholder?.sourceAfter || '').toLowerCase();
  const sourceHasWeek = /\b(?:(?:once\s+)?a\s+week|per\s+week|weekly)\b/i.test(sourceAfter);
  if (!sourceHasWeek) return false;
  // Both forms are idiomatic Sri Lankan Sinhala: සතියට දවසක් / සතියකට දවසක්.
  // The classifier -ක් on දවසක් conveys the single occurrence.
  return /සතිය(?:ට|කට)\s+(?:එක\s+)?දවසක්/u.test(String(text));
}

function isNaturalOnlyOne(text, value, placeholder) {
  if (canonicalNumber(value) !== '1') return false;
  const before = String(placeholder?.sourceBefore || '').toLowerCase();
  const after = String(placeholder?.sourceAfter || '').toLowerCase();
  const sourceMeansOnlyOne = /\b(?:only|just)\s*$/i.test(before)
    || /^\s*(?:of\s+them|left|remaining)\b/i.test(after);
  if (!sourceMeansOnlyOne) return false;
  // In Sinhala, "මම විතරයි" / "මම විතරක්" naturally conveys "I'm the only one";
  // inserting a literal 1 would damage the dialogue while adding no meaning.
  return /(?:විතරයි|විතරක්|එකම\s+කෙනා|එකම\s+එක්කෙනා)/u.test(String(text));
}

function shouldPreserveNaturalSmallCount(placeholder) {
  const value = canonicalNumber(placeholder?.value);
  if (!value || value.includes('.')) return false;
  const numeric = Number(value);
  if (!Number.isInteger(numeric) || numeric < 2 || numeric > 10) return false;
  const sourceAfter = String(placeholder?.sourceAfter || '').toLowerCase();
  // These are everyday count nouns for which Sinhala number words often read
  // more naturally than Arabic digits. Measurements, money, dates and IDs are
  // intentionally excluded and remain numeric.
  return /\b(?:stars?|years?|days?|weeks?|months?|episodes?|seasons?|pages?|times?|people|persons?|things?|items?)\b/i.test(sourceAfter);
}

const SMALL_SINHALA_COUNT_WORDS = {
  2: 'දෙක',
  3: 'තුන',
  4: 'හතර',
  5: 'පහ',
  6: 'හය',
  7: 'හත',
  8: 'අට',
  9: 'නවය',
  10: 'දහය',
};

function naturalizeSmallCountDigits(text, span, placeholder) {
  if (!shouldPreserveNaturalSmallCount(placeholder)) return null;
  const value = Number(canonicalNumber(placeholder.value));
  const word = SMALL_SINHALA_COUNT_WORDS[value];
  if (!word) return null;

  const sourceAfter = String(placeholder.sourceAfter || '').toLowerCase();
  const mappings = [
    { source: /\bstars?\b/i, target: /තරු/u, suffix: '' },
    { source: /\byears?\b/i, target: /(?:අවුරුදු|වසර)/u, suffix: 'ක්' },
    { source: /\bdays?\b/i, target: /(?:දවස්|දින)/u, suffix: 'ක්' },
    { source: /\bweeks?\b/i, target: /සති/u, suffix: 'ක්' },
    { source: /\bmonths?\b/i, target: /මාස/u, suffix: 'ක්' },
    { source: /\bepisodes?\b/i, target: /කථාංග/u, suffix: 'ක්' },
    { source: /\bpages?\b/i, target: /පිටු/u, suffix: '' },
    { source: /\btimes?\b/i, target: /(?:වතාවක්|වරක්|පාරක්)/u, suffix: '' },
  ];
  const mapping = mappings.find((item) => item.source.test(sourceAfter));
  if (!mapping) return null;

  const source = String(text);
  const unit = mapping.target.exec(source);
  if (!unit) return null;
  const unitStart = unit.index;
  const unitEnd = unit.index + unit[0].length;

  // Model wrote “2 stars”: move the Sinhala count after its noun.
  if (span.end <= unitStart && /^\s*$/u.test(source.slice(span.end, unitStart))) {
    const afterUnit = source.slice(unitEnd);
    const oldClassifier = afterUnit.match(/^\s*(?:ක්|යි)/u)?.[0] || '';
    return `${source.slice(0, span.start)}${unit[0]} ${word}${mapping.suffix}${source.slice(unitEnd + oldClassifier.length)}`;
  }

  // Model wrote “stars 2” / “stars 2ක්”: keep the Sinhala noun first.
  if (unitEnd <= span.start && /^\s*$/u.test(source.slice(unitEnd, span.start))) {
    const oldClassifier = source.slice(span.end).match(/^\s*(?:ක්|යි)/u)?.[0] || '';
    return `${source.slice(0, unitEnd)} ${word}${mapping.suffix}${source.slice(span.end + oldClassifier.length)}`;
  }

  return null;
}

const SINHALA_NUMBER_WORDS = [
  'බිංදුව', 'බින්දුව', 'ශුන්‍යය',
  'එකොළහ', 'දොළහ', 'දහතුන', 'දහහතර', 'පහළොව', 'දහසය', 'දහහත', 'දහඅට', 'දහනවය',
  'එකසිය', 'දෙසිය', 'තුන්සිය', 'හාරසිය', 'පන්සිය', 'හයසිය', 'හත්සිය', 'අටසිය', 'නවසිය',
  'හතළිහ', 'හතලිහ', 'හතළිස්', 'හැත්තෑව', 'හැත්තෑ', 'අසූව', 'අසූ', 'අනූව', 'අනූ',
  'විස්ස', 'විසි', 'තිහ', 'තිස්', 'පනහ', 'පනස්', 'හැට', 'දහය', 'දහ', 'සිය',
  'දශමෙන්', 'දශමය', 'දශම',
  'එක', 'එක්', 'දෙක', 'දෙ', 'තුන', 'තුන්', 'හතර', 'හාර', 'පහ', 'හය', 'හත', 'හත්', 'අට', 'නවය', 'නව',
].flatMap((word) => [word, `${word}යි`, `${word}ක්`]);

const SINHALA_NUMBER_WORD_PATTERN = SINHALA_NUMBER_WORDS
  .sort((a, b) => b.length - a.length)
  .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join('|');

function likelySinhalaNumberWords(text) {
  return new RegExp(`(?:${SINHALA_NUMBER_WORD_PATTERN})`, 'u').test(String(text));
}

function preserveSinhalaNumberEnding(raw) {
  const value = String(raw || '').trim();
  const endings = ['ක්වත්', 'කින්', 'කට', 'ෙන්', 'යි', 'ක්', 'ක', 'ට', 'ේ'];
  return endings.find((ending) => value.endsWith(ending)) || '';
}

function findSinhalaNumberPhraseAfterAnchor(text, sourceAfter) {
  const anchor = unitAnchorFor(sourceAfter);
  if (!anchor) return null;
  const source = String(text);
  const unit = anchor.exec(source);
  if (!unit) return null;

  const tailStart = unit.index + unit[0].length;
  const tail = source.slice(tailStart);
  const phrasePattern = new RegExp(`^\\s*((?:(?:${SINHALA_NUMBER_WORD_PATTERN})(?:\\s+|(?=[.,!?;:]|$))){1,8})`, 'u');
  const match = phrasePattern.exec(tail);
  if (!match) return null;
  const raw = match[1].trim();
  if (!raw || !likelySinhalaNumberWords(raw)) return null;
  const leadingSpaces = (tail.match(/^\s*/) || [''])[0].length;
  return {
    start: tailStart + leadingSpaces,
    end: tailStart + leadingSpaces + raw.length,
    raw,
  };
}

function unitAnchorFor(sourceAfter) {
  const source = String(sourceAfter || '').toLowerCase();
  const mappings = [
    [/\blight[- ]years?\b/, /ආලෝක\s*(?:වර්ෂ|වසර)/u],
    [/\byears?\b/, /(?:අවුරුදු|වසර)/u],
    [/\bkilomet(?:er|re)s?\b|\bkm\b/, /කිලෝමීට(?:ර්|ර)/u],
    [/\bmeters?\b|\bmetres?\b/, /මීටර්/u],
    [/\bmiles?\b/, /සැතපුම්/u],
    [/\bdollars?\b/, /ඩොලර්/u],
    [/\bdegrees?\b|\bcelsius\b|\b°c\b/, /(?:සෙල්සියස්\s*)?අංශක/u],
    [/\bseconds?\b/, /තත්පර/u],
    [/\bminutes?\b/, /(?:විනාඩි|මිනිත්තු)/u],
    [/\bhours?\b/, /පැය/u],
    [/\bpercent(?:age)?\b/, /(?:ප්‍රතිශත|%)/u],
  ];
  return mappings.find(([english]) => english.test(source))?.[1] || null;
}

function insertNumberAtUnit(text, value, sourceAfter) {
  const anchor = unitAnchorFor(sourceAfter);
  if (!anchor) return null;
  const match = anchor.exec(String(text));
  if (!match) return null;
  const insertion = ` ${value}ක්`;
  return `${text.slice(0, match.index + match[0].length)}${insertion}${text.slice(match.index + match[0].length)}`;
}

/**
 * Recover a protected number if the model rendered it as words, changed its
 * digits, or omitted it. A single unambiguous number in a cue is corrected to
 * the exact source value; ambiguous multi-number output is rejected.
 */
export function recoverProtectedNumber(text, placeholder) {
  const displayValue = String(placeholder?.value ?? '');
  const value = canonicalNumber(displayValue);
  if (!value || !displayValue) return { ok: false, text, reason: 'invalid-protected-value' };

  const literalSpans = findNumericLiteralSpans(text);
  const exactLiteral = literalSpans.find((span) => canonicalNumber(span.raw) === value);
  if (exactLiteral) {
    const naturalized = naturalizeSmallCountDigits(text, exactLiteral, placeholder);
    if (naturalized !== null) {
      return { ok: true, text: naturalized, method: 'natural-sinhala-small-count' };
    }
    return {
      ok: true,
      text: `${text.slice(0, exactLiteral.start)}${displayValue}${text.slice(exactLiteral.end)}`,
      method: 'exact-digits',
    };
  }

  // A cue with one protected source number may contain exactly one numeric
  // literal after translation. The source value is authoritative, so correct
  // that one rendered number instead of failing the whole subtitle batch.
  // If the model emitted several numbers, the intended target is ambiguous.
  if (literalSpans.length === 1) {
    const span = literalSpans[0];
    return {
      ok: true,
      text: `${text.slice(0, span.start)}${displayValue}${text.slice(span.end)}`,
      method: canonicalNumber(span.raw) === value ? 'exact-digits' : 'source-number-correction',
    };
  }
  if (literalSpans.length > 1) {
    return { ok: false, text, reason: `ambiguous-numeric-literals:${literalSpans.map((item) => item.raw).join(',')}` };
  }

  // Preserve the natural Sinhala equivalent of 'once a week' ('සතියකට දවසක්').
  // The singular classifier '-ක්' expresses the one-time count in this idiom.
  if (isNaturalOnlyOne(text, value, placeholder)) {
    return { ok: true, text, method: 'natural-sinhala-only-one' };
  }

  if (isNaturalOnceAWeek(text, value, placeholder)) {
    return { ok: true, text, method: 'natural-sinhala-once-a-week' };
  }

  // Keep idiomatic human-count forms intact (e.g. 'අපි දෙන්නට විතරයි').
  // Converting these to digits would make the Sinhala sentence unnatural.
  const colloquialTwo = findColloquialTwo(text, value);
  if (colloquialTwo) {
    return { ok: true, text, method: 'natural-sinhala-human-count' };
  }

  const spoken = findSinhalaEquivalent(text, value);
  if (spoken) {
    if (shouldPreserveNaturalSmallCount(placeholder)) {
      return {
        ok: true,
        text,
        method: 'natural-sinhala-small-count',
      };
    }
    const grammaticalSuffix = preserveSinhalaNumberEnding(spoken.raw);
    return {
      ok: true,
      text: `${text.slice(0, spoken.start)}${displayValue}${grammaticalSuffix}${text.slice(spoken.end)}`,
      method: 'sinhala-number-words',
    };
  }

  // If the model rendered a Sinhala number phrase with a different wording
  // or value, replace the single phrase immediately following the translated
  // measurement unit with the exact source digits. This is limited to cues
  // with one protected number and a confidently identified unit anchor.
  const spokenNearUnit = findSinhalaNumberPhraseAfterAnchor(text, placeholder?.sourceAfter);
  if (spokenNearUnit) {
    const grammaticalSuffix = preserveSinhalaNumberEnding(spokenNearUnit.raw);
    return {
      ok: true,
      text: `${text.slice(0, spokenNearUnit.start)}${displayValue}${grammaticalSuffix}${text.slice(spokenNearUnit.end)}`,
      method: 'source-number-correction-from-sinhala-words',
    };
  }

  // If number-like Sinhala words remain but there is no safe unit anchor,
  // refuse to guess where the exact source value belongs.
  if (likelySinhalaNumberWords(text)) {
    return { ok: false, text, reason: 'different-spoken-number-without-safe-anchor' };
  }

  // Last-resort deterministic restoration: if the model kept the translated
  // measurement unit but dropped the number entirely, insert the exact source
  // value beside that unit rather than failing the entire batch or losing data.
  const inserted = insertNumberAtUnit(text, displayValue, placeholder?.sourceAfter);
  if (inserted !== null) return { ok: true, text: inserted, method: 'unit-anchor-insertion' };

  return { ok: false, text, reason: 'number-not-found-and-no-unit-anchor' };
}

export function countNumberOccurrences(text, value) {
  const canonical = canonicalNumber(value);
  const spans = findNumericLiteralSpans(text);
  return spans.filter((span) => canonicalNumber(span.raw) === canonical).length;
}
