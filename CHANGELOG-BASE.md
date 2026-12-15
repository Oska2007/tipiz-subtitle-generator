## 1.6.0

- Refined the prompt for natural Sri Lankan Sinhala in songs, podcast titles, spoken reassurance and voice-over narration.
- Added context-first handling for lyric slang and ambiguous expressions; preserved repeated hooks and avoided unsupported interpretations/rhymes.
- Added further everyday phrasing calibration without changing translation pipeline behaviour.
- Kept batch size 30, context 5+5, model, sequential processing, retry/recovery, partial downloads, and subtitle structure protections unchanged.
- No extra proofreading API call added.

## 1.5.0

- Added speaker/addressee role checks and targeted natural-Sinhala calibration for the latest user sample, including direct “you/your” responsibility, “Pop Pop”, song idioms and casual phrases.
- Kept batch size 30, context 5 previous + 5 next, Qwen3.7 Flash, retries, partial downloads and timestamp/number/format protection.
- No extra proofreading API call added.

## 1.4.0

- Added targeted natural Sri Lankan Sinhala calibration for conversational replies, address terms, commands, idioms, song lyrics, and context-sensitive words.
- Kept batch size 30, rolling context 5 previous + 5 next cues, Qwen3.7 Flash, retry/recovery, partial downloads, and subtitle structure protection unchanged.
- No second proofreading call added. The expanded prompt adds a modest amount of repeated input text.

# Changelog

## 1.0.8 — Large grouped-number restoration

- Fixes numeric-literal detection so comma-grouped values such as `7,945,400` are recognized as one number instead of multiple fragments.
- Restores the exact original formatted value (including thousands separators) rather than converting it to an ungrouped canonical value.
- Applies the original display value when safely correcting one incorrect numeric literal or restoring a number beside a recognized unit.
- Adds regression coverage for the reported $7,945,400 and $7,973,000 style values.
- Keeps batch size 15 and does not add requests to successful batches.


## 1.0.6 — Partial/mismatched batch response recovery

- Salvages valid translations by cue ID when DeepSeek returns too few, too many, duplicated, empty, or reordered entries.
- Ignores unexpected extra IDs and retries only cues that are missing or duplicated.
- Uses one compact recovery request for the affected cues; if that response is still incomplete, retries only the remaining cues in groups of up to three.
- Keeps the normal batch size at 15. Ordinary successful batches remain one API request; extra requests are made only for malformed/incomplete provider responses.

## 1.0.5 — Live DeepSeek pricing status

- Adds live PEAK / OFF-PEAK status and Sri Lanka time/date to the dashboard.
- Converts official UTC peak windows to 06:30–09:30 and 11:30–15:30 Sri Lanka time.
- Includes official mainland China holiday ranges for 2026 and 2027; weekends and those holidays show off-peak all day.
- Status is calculated locally in the browser, with no additional DeepSeek requests or cost.


## 1.0.4 — Temporary per-file context cleanup

- Keeps an isolated, temporary context for each subtitle file.
- Sends only the latest three completed cues as continuity context to reduce repeated prompt tokens.
- Clears source file references, parsed cues and per-file context after completion, failure or cancellation.
- Keeps only the translated result in memory for download.
- Releases the file reference when a queued job is cancelled.

## 1.0.3 — Formatting recovery and cost control

- Validates formatting markers per cue, so one bad cue no longer rejects the other translations in the same batch.
- Makes one targeted recovery request containing only affected cues. It does not resend all 15 cues when only one cue has a formatting problem.
- If a retry still omits formatting markers, reconstructs the original tags/entities locally around the recovered Sinhala text using the source cue's tag positions.
- Caps transient network/provider retries at 3 to avoid excessive repeated requests.

## 1.0.7 — Natural spoken-number handling

- Spoken English number words are no longer converted to protected markers; they can be localized naturally in Sinhala.
- Explicit digit-based values remain protected.
- Adds regression tests for cue 632 and subtitle structure.


## 1.7.0 — Source-grounded Sinhala refinement

- Adds a high-priority rule against invented objects, actions, places, relationships and imagery not supported by source cues or context.
- Explicitly prevents interpreting “feeling myself” as camera/mirror/selfie/photo imagery unless the source actually says so.
- Strengthens ambiguity preservation for lyric slang rather than guessing a specific meaning.
- Adds calibration for connected lyric lines, “take a moment”, calming narration, and podcast titles spanning multiple cues.
- Lowers sampling temperature from 0.35 to 0.25 to reduce unsupported creative drift.
- Keeps batch size 30, five-cue context windows, one sequential request per normal batch, retry/recovery, partial downloads, cue IDs, timestamps, numeric placeholders and formatting placeholders unchanged.
- No extra proofreading request or second model call was added.


## Version 1.8.0 — GPT-6 Luna
- Switched provider to OpenAI GPT-6 Luna.
- Preserved v1.7 meaning-first natural Sri Lankan Sinhala prompt and all subtitle safety/recovery systems.
- Pinned reasoning effort to low and structured JSON output; no separate proofreading calls.
