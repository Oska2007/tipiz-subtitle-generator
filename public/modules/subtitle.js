import { extractNumberSpans } from './numbers.js';

const TIMESTAMP_LINE = /^\s*(?:\d{2}:)?\d{2}:\d{2}[,.]\d{3}\s*-->\s*(?:\d{2}:)?\d{2}:\d{2}[,.]\d{3}(?:\s+.*)?$/;
const PLACEHOLDER_RE = /<[^<>\r\n]+>|\{\\[^}\r\n]*\}|&(?:#\d+|#x[\da-f]+|[a-z][\da-z]+);/gi;
const PLACEHOLDER_TOKEN_RE = /__SSS_PH_\d{4}__/g;

export function parseSubtitle(input) {
  if (typeof input !== 'string' || input.trim() === '') {
    throw new Error('The subtitle file is empty or is not valid UTF-8 text.');
  }

  const hadBom = input.charCodeAt(0) === 0xFEFF;
  const text = hadBom ? input.slice(1) : input;
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const separatorRegex = /((?:\r?\n){2,})/g;
  const parts = text.split(separatorRegex);
  const cues = [];
  let cueNumber = 0;

  for (let i = 0; i < parts.length; i += 2) {
    const block = parts[i] ?? '';
    const lines = block.split(/\r?\n/);
    const timestampIndex = lines.findIndex((line) => TIMESTAMP_LINE.test(line));

    if (timestampIndex === -1) continue;

    const rawBody = lines.slice(timestampIndex + 1).join(eol);
    const trailingBreaks = rawBody.match(/(?:\r?\n)+$/)?.[0] ?? '';
    const body = trailingBreaks ? rawBody.slice(0, -trailingBreaks.length) : rawBody;
    if (!body.trim()) continue;

    cueNumber += 1;
    cues.push({
      id: String(cueNumber),
      partIndex: i,
      timestampIndex,
      originalBlock: block,
      body,
      bodySuffix: trailingBreaks,
      eol,
    });
  }

  if (cues.length === 0) {
    throw new Error('No SRT/VTT subtitle cues were found. Check that the file contains valid timestamp lines.');
  }

  return { text, parts, cues, eol, hadBom };
}

export function maskPlaceholders(text) {
  const placeholders = [];
  const matches = [
    ...[...String(text).matchAll(PLACEHOLDER_RE)].map((match) => ({
      start: match.index,
      end: match.index + match[0].length,
      value: match[0],
      kind: 'format',
    })),
    // Protect explicit numeric notation (15, 1.5, 19,900), but do NOT
    // replace English number words such as one/two/three with opaque tokens.
    // Those words must be free to become natural Sinhala forms such as
    // "එක", "දෙක", "තුන". The model is instructed to preserve their value.
    ...extractNumberSpans(String(text))
      .filter((span) => (span.sourceTokens || []).some((token) => /\d/.test(token)))
      .map((span) => ({
        start: span.start,
        end: span.end,
        value: span.value,
        kind: 'number',
      })),
  ].sort((a, b) => a.start - b.start || b.end - a.end);

  let cursor = 0;
  let masked = '';
  for (let matchIndex = 0; matchIndex < matches.length; matchIndex += 1) {
    const match = matches[matchIndex];
    // Formatting tags/entities take precedence over anything nested inside them.
    if (match.start < cursor) continue;
    masked += String(text).slice(cursor, match.start);
    const token = `__SSS_PH_${String(placeholders.length).padStart(4, '0')}__`;
    const nextMatch = matches[matchIndex + 1];
    placeholders.push({
      token,
      value: match.value,
      kind: match.kind,
      ...(match.kind === 'number' ? {
        sourceText: String(text).slice(match.start, match.end),
        sourceBefore: String(text).slice(0, match.start).trim(),
        sourceAfter: String(text).slice(match.end, nextMatch?.start ?? String(text).length).trim(),
      } : {}),
    });
    masked += token;
    cursor = match.end;
  }
  masked += String(text).slice(cursor);
  return { masked, placeholders };
}

export function restorePlaceholders(translated, placeholders) {
  let output = translated;
  const found = [...output.matchAll(PLACEHOLDER_TOKEN_RE)].map((match) => match[0]);
  const expected = placeholders.map((item) => item.token);

  if (found.length !== expected.length || expected.some((token, index) => found[index] !== token)) {
    throw new Error('The AI changed subtitle formatting markers. The batch was rejected to protect formatting.');
  }

  for (const item of placeholders) {
    output = output.replaceAll(item.token, item.value);
  }
  return output;
}

export function assembleSubtitle(parsed, translatedByCueId) {
  const outputParts = [...parsed.parts];
  for (const cue of parsed.cues) {
    const translated = translatedByCueId.get(cue.id);
    if (typeof translated !== 'string' || translated.trim() === '') {
      throw new Error(`Missing translation for subtitle cue ${cue.id}.`);
    }
    const lines = cue.originalBlock.split(/\r?\n/);
    const prefix = lines.slice(0, cue.timestampIndex + 1);
    outputParts[cue.partIndex] = [...prefix, ...translated.split(/\r?\n/)].join(cue.eol) + (cue.bodySuffix || '');
  }

  const output = (parsed.hadBom ? '\uFEFF' : '') + outputParts.join('');
  return output;
}

function timestampToSeconds(value) {
  const normalized = String(value || '').replace(',', '.').trim();
  const parts = normalized.split(':');
  if (parts.length < 2 || parts.length > 3) return null;

  const seconds = Number(parts.at(-1));
  const minutes = Number(parts.at(-2));
  const hours = parts.length === 3 ? Number(parts[0]) : 0;
  if (![seconds, minutes, hours].every(Number.isFinite)) return null;
  if (seconds < 0 || seconds >= 60 || minutes < 0 || minutes >= 60 || hours < 0) return null;
  return (hours * 3600) + (minutes * 60) + seconds;
}

function getSubtitleTimingHints(cue) {
  const timestampLine = cue.originalBlock.split(/\r?\n/)[cue.timestampIndex] || '';
  const times = [...timestampLine.matchAll(/(?:\d{2}:)?\d{2}:\d{2}[,.]\d{3}/g)]
    .map((match) => timestampToSeconds(match[0]));
  const duration = times.length >= 2 && times[0] !== null && times[1] !== null
    ? Math.max(0, Number((times[1] - times[0]).toFixed(2)))
    : null;

  return {
    duration_seconds: duration,
    source_line_count: Math.max(1, cue.body.split(/\r?\n/).length),
    max_output_lines: 2,
    guidance: duration === null
      ? 'Keep the Sinhala concise and easy to read; do not omit meaning just to shorten it.'
      : `This cue is visible for about ${duration} seconds. Keep the Sinhala concise enough to read comfortably; never omit meaning just to meet a length target.`,
  };
}

export function translateCueRecords(parsed) {
  return parsed.cues.map((cue) => {
    const { masked, placeholders } = maskPlaceholders(cue.body);
    return {
      id: cue.id,
      original: cue.body,
      masked,
      placeholders,
      subtitleHints: getSubtitleTimingHints(cue),
    };
  });
}
