## 2.11.0
- Multi-select SRT/VTT upload now creates one independent job per file instead of bundling selected files into a ZIP.
- Added per-job cancellation for queued and actively translating jobs using AbortController; active fetches and retry backoff waits stop promptly.
- Added per-job removal for completed, failed and cancelled results, including local result-file cleanup.
- Kept the queue sequential so selecting many files does not create concurrent API requests or unexpected spend.
- Balanced defaults: 20 cues per request and 3 context cues to reduce request count and prompt tokens while retaining a serial context window.
- Existing ZIP upload remains supported as one job.

## 2.10.1
- Fixed Node.js/Undici `fetch failed` connection timeouts by detecting nested `UND_ERR_CONNECT_TIMEOUT` and related network causes.
- Increased default transient retry count to 6 with capped exponential backoff; exhausted retries now produce a clear network-specific error.

## v2.10.0
- Added multi-select SRT/VTT upload: selected files are bundled into one queued ZIP job and returned as one translated ZIP.
- A failed subtitle inside a ZIP no longer discards successful files; the job continues and includes `TRANSLATION_ERRORS.txt` in the result.
- Added strict-retry then recursive batch splitting to isolate number-marker/recovery failures down to the individual cue instead of losing an entire large batch. If a cue still cannot be verified, its original English text is retained and clearly reported; the remaining cues continue.
- Improved Sinhala number recovery for inflected forms such as `තුනක`, `තුනට`, and `තුනෙන්`, while preserving their grammatical endings.
- Recognizes the natural Sinhala equivalent of English “the only one” (`මම විතරයි`) when the source context confirms it.
- Reduced the default batch size from 30 to 15 for more reliable large subtitle jobs.

## v2.9.4
- Added a strict one-time recovery retry when DeepSeek omits protected number markers. The retry explicitly requires exact marker copying; the app still rejects unresolved ambiguity rather than silently changing numeric data.
- Added explicit consistency instructions for “The Stars Our Destination”, “IAU” and “Staircase”, plus stable character-address register guidance.
- Reinforced the connected “Doomsday Express” / “queue up behind me” train joke across separate subtitle cues.
- Added glossary entries for recurring names/acronyms and exact-value examples for 19.5, 401.5, -150°C, DX3906 and DX3905.
- Added regression coverage for the missing-marker recovery retry.

## v2.9.3
- Fixed the recurring protected-number `1` rejection for English “once a week” when DeepSeek naturally writes “සතියට දවසක්” (as well as “සතියකට දවසක්”).
- Accepts the natural variants with or without explicit “එක”, but only when the protected source context explicitly means once per week and the protected value is exactly 1.
- Added regression tests for all four Sinhala forms and negative tests for unrelated values/periods.

## v2.9.1

- Fixed protected-number recovery for natural Sinhala human-count forms such as “අපි දෙන්නට විතරයි”, “දෙන්නා”, and “දෙදෙනා”. These are accepted as valid renderings of English “two” without converting them into awkward digits.
- Added regression coverage for inflected Sinhala human-count forms.

# Changelog

## 2.8.0 — Semantic-first natural Sinhala localization

- Added a silent semantic-role check for actor, action, recipient/object, negation, tense, certainty, quantity and speech act before forming each Sinhala line.
- Strengthened native Sinhala sentence rebuilding rather than English word-order copying, with clearer rules for pronouns, collocations, idioms and contextual ambiguity.
- Added targeted calibration for common failure cases seen in real subtitle samples: workplace “playing the game”, Big Dipper spoon-handle imagery, small-count word order, suitors, delivered items and context-dependent replies.
- Added a silent reverse-meaning check for role/action reversals and accidental sexual, romantic, vulgar or technical interpretations.
- Preserves verified Sinhala word forms for small everyday counts (e.g. “තරු දෙක”) while keeping decimals, IDs, money and technical measurements in exact digits.
- Default batch concurrency is now 1 for stronger translation continuity: every next batch can use the preceding batch’s completed Sinhala cues. No extra API request is added; translation throughput may be lower.
- No second proofreading request or extra API call was added.

## 2.7.0 — Meaning-first Natural Sinhala finalization

- Rebuilt the system prompt around a meaning-first localization sequence: identify intent and context, recreate the meaning in ordinary Sinhala, and silently read/edit for naturalness.
- Added concrete semantic calibration for common subtitle mistakes: existing lover vs suitor, an item arriving for someone, workplace “playing the game”, intoxicated “high”, and playful idioms.
- Strengthened character voice, relationship, uncertainty, action direction, technical terminology, punctuation and subtitle readability guidance.
- Exposed one protected number as exact digits in the model input, rather than an opaque placeholder, while retaining local source-value validation.
- Added deterministic correction for a single wrong numeric literal and for a single Sinhala number phrase beside a known translated unit. Ambiguous multiple-number cases remain rejected rather than guessed.
- Kept the same request count for ordinary translation; no separate proofreading request added.
- Retained SRT/VTT/ZIP handling, cue/timestamp/format preservation, progress reporting, and automatic source cleanup.
- Added regression tests for meaning-first prompt guidance and the new number-recovery paths.

## 2.6.2 — Numeric recovery and live progress

- Restored live cue, batch and ZIP file progress counters.
- Added local recovery for equivalent spoken Sinhala number forms and missing numbers beside recognized units.

## 2.6.0 — Everyday Sinhala recalibration

- Reworked prompt guidance toward neutral everyday Sri Lankan spoken Sinhala rather than bookish wording or forced slang.
- Preserved bilingual context memory, subtitle timing hints, number protection and formatting checks.


## 2.9.0 — 2026-12-12

- Added scene-specific localization rules for British “public school”, astronomy parallax, mechanical stress tolerance, romantic suitors, figurative horizons, “only advance”, “blink of an eye”, and “wrong side”.
- Strengthened the same-response Sinhala grammar review for case endings, verb agreement, tense, postpositions, question forms and malformed phrases.
- Updated the glossary to use “සප්තර්ෂි තාරකා මණ්ඩලය”, “පරාලැක්සය”, and clearer cryoprotectant/stress-tolerance descriptions.
- Removed overly rigid glossary mappings where context-sensitive natural wording is safer.
- Preserved existing subtitle parsing, number protection, formatting, ZIP handling, dashboard and cleanup behavior.

Quality note: these changes improve the model instructions and regression coverage; they do not guarantee perfect output. Live translation quality still depends on the source context and DeepSeek model response.


## v2.9.2
- Fixed safe number recovery for the natural Sinhala rendering of English 'once a week' as 'සතියකට දවසක්'. The singular classifier is accepted only when the source context explicitly contains 'a week', 'per week', or 'weekly'.
- Added positive and negative regression tests to ensure the exception is context-bound.
