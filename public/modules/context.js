/**
 * Build source context for the next batch, pairing completed English cues
 * with their saved Sinhala translations where available.
 */
export function buildPreviousContext(records, outputMap, firstCueIndex, contextCueCount) {
  const safeCount = Math.max(0, Math.floor(Number(contextCueCount) || 0));
  const beforeStart = Math.max(0, firstCueIndex - safeCount);

  return records.slice(beforeStart, firstCueIndex).map((record) => ({
    id: String(record.id),
    text: String(record.original ?? ''),
    ...(outputMap.has(record.id)
      ? { translation: String(outputMap.get(record.id)).slice(0, 350) }
      : {}),
  }));
}
