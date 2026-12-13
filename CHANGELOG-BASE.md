# Changelog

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
