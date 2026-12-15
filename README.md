# Sinhala Subtitle Studio — QwenCloud / Cloudflare Pages

A private, browser-based English-to-natural-Sri-Lankan-Sinhala subtitle translator. This release keeps the existing v1.0.8 translation and recovery engine and changes only its AI provider integration to **QwenCloud `qwen3.7-flash`**.

The app uses Cloudflare Pages static hosting plus one Pages Function as a server-side QwenCloud API proxy. It does not use Workers service deployments, Queues, D1, R2, KV, VPS, or persistent file storage.

## Included behaviour

- Select up to 50 SRT/VTT files (50 MB total); each becomes an independent job.
- Sequential queue: one QwenCloud request at a time, batches of 30 cues (with automatic 15-cue fallback if a response hits the output limit), with 5 previous/next cues of rolling context from the same file.
- Natural Sri Lankan Sinhala meaning-first localization prompt and custom glossary.
- Preserves source timestamps and cue count; protects numeric literals and subtitle formatting markers.
- Cue-ID-specific recovery: keeps valid translations if a response is incomplete, duplicated, or reordered; retries only missing or invalid cues.
- Up to 3 transient network/provider retries after the initial request, including Chromium Failed to fetch / HTTP/3 QUIC transport failures. Completed batches are preserved as a downloadable partial subtitle if the connection later fails.
- Per-job progress, cancellation, individual downloads, and removal.
- Temporary source text, parsed records, and per-file context are cleared when a job ends. Finished translations remain in browser memory for download until removed or the tab closes.
- QwenCloud API key stays in a Cloudflare Pages secret and is never sent to browser JavaScript.
- The server-side proxy pins the model to `qwen3.7-flash` and disables thinking mode for the subtitle JSON task.

## QwenCloud region and endpoint

This project is configured for the Singapore region:

- Region ID: `ap-southeast-1`
- Model ID: `qwen3.7-flash`
- Base URL: `https://ap-southeast-1.maas.qwencloudapi.com/compatible-mode/v1`
- Chat Completions URL: `https://ap-southeast-1.maas.qwencloudapi.com/compatible-mode/v1/chat/completions`

**Important:** QwenCloud API keys are region-specific. Create the API key in the Singapore (`ap-southeast-1`) region to use this configuration. If the key is created in another region, update the endpoint in `functions/api/qwen/[[path]].js` to that region's domain.

## Deploy to Cloudflare Pages

1. Extract this ZIP. Upload the **contents** of the extracted folder to the root of a GitHub repository. The `public`, `functions`, `wrangler.toml`, `package.json`, and test folders must be at the repository root. Do not upload the outer containing folder as an extra directory.
2. In Cloudflare Dashboard, open **Workers & Pages → Create → Pages → Connect to Git** and select the repository.
3. Framework preset: **None**. Build command: leave blank. Build output directory: `public`.
4. In the Pages project, open **Settings → Variables and Secrets** and add these three values as **Secrets** (not plain-text variables):

   | Secret name | Value |
   |---|---|
   | `QWENCLOUD_API_KEY` | Your QwenCloud Pay-as-you-go API key from the Singapore region |
   | `SITE_PASSWORD` | A strong private password for this workspace |
   | `SESSION_SECRET` | A random secret of at least 32 characters |

5. Deploy the project. Open the generated `*.pages.dev` URL. The entire site and API are protected by the password gate. A successful login lasts 7 days; use **Lock site** to end the session.

Never put the QwenCloud API key, site password, or session secret in GitHub, HTML, JavaScript, or this ZIP. Do not send the API key to anyone.

### If the project already exists in Cloudflare Pages

Replace the old repository contents with this release and allow Cloudflare Pages to redeploy. Then add the new `QWENCLOUD_API_KEY` secret and redeploy. The old `DEEPSEEK_API_KEY` secret is not used by this release. It can be removed after confirming the QwenCloud integration works. Keep `SITE_PASSWORD` and `SESSION_SECRET` unchanged.

The QwenCloud Pages Function route is:

```text
functions/api/qwen/[[path]].js
```

The browser calls `/api/qwen/chat/completions`; the Pages Function adds the secret authorization header and forwards the request to the fixed QwenCloud endpoint. It accepts only the chat-completions route and pins the model to `qwen3.7-flash`, so the browser cannot select a different, potentially more expensive model through this proxy.

## Local preview

Requires Node.js 20+ and Wrangler. Create `.dev.vars` in the project root (this file is ignored by Git):

```env
QWENCLOUD_API_KEY=your_qwencloud_key
SITE_PASSWORD=your_private_password
SESSION_SECRET=replace_with_a_long_random_secret
```

Then run:

```powershell
npm install -g wrangler
npx wrangler pages dev public
```

## Tests

```powershell
npm test
```

The automated tests cover subtitle parsing/number/formatting preservation and the QwenCloud proxy's route, secret, model pinning, and forwarding behaviour. These tests do **not** call the live QwenCloud API or verify billing.

## Privacy and operating limitations

- Subtitle text and the translation prompt are sent to QwenCloud for processing. This app does not persist uploaded files or jobs on its server. Review QwenCloud's current data handling and retention terms before uploading private or sensitive subtitle material.
- The app keeps the source file, parsed cues, and temporary context in browser memory while a job runs. Refreshing or closing the tab stops work and loses in-memory queue/results.
- Cancelling aborts the browser request. If QwenCloud has already received it, usage may still be billed.
- Anyone who knows the site password can use the configured QwenCloud balance. Keep `SITE_PASSWORD` private and rotate it if exposed.
- API usage and costs depend on current QwenCloud pricing, model tokenization, prompt length, and recovery requests. Batches are 30 cues, with concurrency 1, as a cost/safety default; no fixed cost per subtitle file is guaranteed.

## Version 1.7.0 changes

- Added a high-priority source-anchoring rule: every concrete object, action, place, relationship and image in Sinhala must be supported by the English cues or supplied context.
- Explicitly blocks invented camera, mirror, selfie, photograph and phone imagery when the source says “feeling myself” but does not mention those things.
- Tightened meaning handling for ambiguous lyric slang: if the context does not prove one interpretation, use natural Sinhala that preserves the ambiguity instead of guessing.
- Added focused calibration for the user's recurring lyric sample, including “I’ve been bad lately / Feeling myself every night / I feel good / I’m feeling myself tonight”.
- Added targeted examples for “take a moment”, calming reassurance, and podcast headlines split across adjacent cues. Cue boundaries remain unchanged.
- Lowered sampling temperature from 0.35 to 0.25 to reduce unsupported creative drift while retaining the same single-request translation design. This is not a guarantee of perfect translation; quality must still be checked on live output.
- Kept Qwen3.7 Flash, batch size 30, five previous/next context cues, sequential requests, retries, partial downloads, cue IDs, timestamps, numeric and formatting protection unchanged.
- No separate proofreading API call was added; normal API request count remains unchanged. The extra source-grounding prompt guidance adds a small amount of input text.

## Version 1.6.0 changes

- Refined lyric handling: the model is explicitly instructed to read neighbouring song cues together, resolve slang from the song context, preserve repeated hooks and avoid inventing a rhyme or unsupported meaning.
- Added targeted safeguards for ambiguous lyric expressions such as “I’ve been bad lately” and “feeling myself”, preventing literal or unrelated Sinhala interpretations.
- Added separate style guidance for character dialogue, podcast titles/headlines, spoken reassurance and voice-over/weather narration.
- Added calibration for natural spoken wording such as “හුස්ම ගන්න” in reassuring dialogue and everyday “ෆෝන් චාජර්” phrasing where appropriate.
- Kept the proven v1.5 speaker/addressee checks and earlier meaning-first Sinhala calibrations.
- Kept batch size 30, five previous + five next context cues, sequential requests, Qwen3.7 Flash, thinking OFF, retry/recovery, partial downloads, cue IDs, timestamps, numeric and formatting protection unchanged.
- No extra proofreading request or second model call was added. The prompt is slightly longer, so input tokens may increase modestly; the translation request count remains unchanged for normal batches.

The update is based on the latest user-provided translation sample. Automated tests check that the new prompt guidance is present and that existing subtitle/recovery behaviour remains intact. Sinhala quality still needs to be confirmed against live QwenCloud output after deployment.

## Version notes

- Project version: `1.7.0`
- AI provider: QwenCloud
- Model: `qwen3.7-flash`
- Previous translation engine logic: retained from the supplied v1.0.8 project.


## Version 1.2.0 changes

- Increased the normal batch size from 15 to 30 cues to reduce repeated request overhead. If the provider reports an output-limit/HTTP 413 response, the affected batch is retried as two 15-cue batches.
- Reworked and shortened the repeated system prompt. The revised prompt gives clearer Sri Lankan spoken-language guidance and includes natural conversational examples, while keeping the meaning, register, context, number and formatting safeguards.
- Only glossary entries relevant to the current batch and nearby context are sent, reducing repeated prompt tokens.
- Recognizes browser `Failed to fetch`, QUIC/HTTP3 and related network failures as retryable.
- Preserves completed translations as a downloadable partial result when a later batch fails. Unfinished cues remain in the original language; timestamps and formatting are retained.
- Improves non-JSON upstream diagnostics without exposing the API key or logging subtitle request content.

This release has been syntax-checked and covered by local regression/proxy tests. It has not been tested against the user's live QwenCloud account; verify with a small subtitle file after deployment.


## Version 1.3.0 changes

- Strengthened the Sinhala localization prompt with a meaning-first priority order, an explicit natural-spoken-Sri-Lankan-Sinhala review, and calibration examples based on common subtitle errors (idioms, forced entry, affair-partner meaning, fragments, uncertainty, and conversational tone).
- Added explicit checks against English-shaped Sinhala, dictionary-like wording, unnecessary pronouns, invented context, and incorrect semantic roles.
- Increased the rolling dialogue context from 3 to 5 previous/next cues. This adds a small amount of input-token usage per batch but does not add extra API calls.
- Kept the 30-cue batch size, sequential processing, retry/recovery logic, partial downloads, cue IDs, timestamps, number protection, and formatting protection unchanged.
- No second proofreading API call was added; the model performs a silent quality review within the same request to avoid doubling API cost.

The prompt and local regression tests are updated. Natural-language quality still depends on QwenCloud's live model output and should be checked against representative subtitle scenes after deployment.

## Version 1.4.0 changes

- Expanded the natural-Sinhala prompt with targeted calibration based on the user's latest subtitle sample: short acknowledgements, idiomatic replies, police commands, family forms of address, common household objects, spoken responses such as “Coming!”, conversational advice, “jinx” expressions, and song lyrics.
- Added explicit disambiguation guidance for words that can be a form of address or an exclamation (for example, “Mom!” versus “Oh!”), and for context-sensitive expressions such as “I've had better” and “feeling myself”.
- Added a per-cue spoken-naturalness check: understand the complete thought first, then write it in natural Sri Lankan Sinhala rather than copying English word order. The model is instructed to silently rewrite awkward or dictionary-like lines before returning JSON.
- Kept the v1.3.0 prompt and its successful CERN calibration examples; the new examples supplement rather than replace them.
- Kept batch size at 30, context at 5 previous + 5 next cues, sequential requests, model `qwen3.7-flash`, retry/recovery, partial download, timestamps, cue IDs, number protection, and formatting protection unchanged.
- No separate proofreading API request was added, so the update does not deliberately double the normal translation calls. The longer prompt does add some input tokens per batch.
- Updated the UI's context description to match the actual five-previous/five-next setting.

This release was checked with local automated tests and JavaScript syntax checks. It has not been tested against the user's live QwenCloud API account. Translation quality must still be reviewed on representative dialogue and lyric samples.


## Version 1.5.0 changes

- Added explicit speaker/addressee and semantic-role checks so direct second-person references (`you/your`) are not changed into third-person references (`he/she/they`).
- Added targeted calibration for the recent sample errors: “it's definitely your fault”, attention-getting “hey”, the family address “Pop Pop”, “lucky”, “bad”, “feeling myself”, casual day greetings, and the Detective/NYPD title.
- Strengthened lyric interpretation across adjacent lines while retaining the source meaning and point of view.
- Kept the successful v1.3/v1.4 natural-Sri-Lankan-Sinhala baseline, 30-cue batches, 5 previous + 5 next context, single sequential request, retries, partial downloads and subtitle structure safeguards.
- No separate proofreading request or other extra API call was added. The additional prompt guidance may add a small amount of input-token usage per batch.
- Added local prompt regression tests for the new speaker-role and idiom calibrations.

The release passes local automated tests and JavaScript syntax checks. It has not been tested with a live QwenCloud account; compare the same sample subtitle after deployment.
