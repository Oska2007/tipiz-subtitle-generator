# Sinhala Subtitle Studio — OpenAI GPT-6 Luna / Cloudflare Pages v1.8.0

A private, browser-based English-to-natural-Sri-Lankan-Sinhala subtitle translator. This release preserves the v1.7 Sinhala localization prompt, glossary, cue recovery, number/format protection, and browser workflow, while switching the provider to **OpenAI GPT-6 Luna (`gpt-6-luna`)**.

The app uses Cloudflare Pages static hosting plus one Pages Function as a server-side OpenAI API proxy. It does not use D1, R2, KV, a VPS, or server-side file storage.

## Included behaviour

- Select multiple SRT/VTT files; each is processed as its own job.
- Sequential translation queue: 30 cues per request, one request at a time, with up to 5 previous and 5 next cues from the same file as context.
- Keeps the v1.7 source-anchored natural Sri Lankan Sinhala prompt and custom glossary.
- Preserves source timestamps and cue count; protects numeric literals and subtitle formatting markers.
- Cue-ID-specific recovery: keeps valid translations if an API response is incomplete, duplicated, or reordered; retries only missing or invalid cues.
- Up to 3 transient network/provider retries after the first attempt, including Chromium `Failed to fetch` and HTTP/3 QUIC transport errors.
- Completed batches are preserved as a downloadable partial subtitle if a later connection fails.
- Per-job progress, cancellation, individual downloads, and removal.
- Source text, parsed records, and per-file context stay in browser memory and are cleared when a job ends. The translated result remains available until removed or the tab closes.
- The OpenAI API key is stored only as a Cloudflare Pages secret; it is never exposed to browser JavaScript.

## OpenAI model and API

- Provider: OpenAI
- Model ID: `gpt-6-luna`
- Endpoint: `https://api.openai.com/v1/chat/completions`
- Reasoning effort: `low` (pinned server-side; chosen to help resolve meaning and speaker/context while avoiding higher reasoning levels)
- Structured output: strict JSON Schema
- Store: `false`
- Batch size: 30 cues; sequential requests; 5 previous + 5 next context cues

GPT-6 Luna supports Chat Completions and Structured Outputs. The API model page lists standard text pricing at **US$0.10 / 1M input tokens**, **US$0.50 / 1M output tokens**, and **US$0.01 / 1M cached input tokens**. Pricing, processing tiers, and availability can change; check the live official price page before use. GPT-6 Luna does not have a free API tier. A ChatGPT subscription does not include OpenAI API usage credits; API billing is separate.

Official references:

- Model: https://developers.openai.com/api/docs/models/gpt-6-luna
- Pricing: https://developers.openai.com/api/docs/pricing
- API keys: https://platform.openai.com/api-keys
- Structured outputs: https://developers.openai.com/api/docs/guides/structured-outputs

## Deploy to Cloudflare Pages

1. Extract this ZIP. Upload the **contents** of the extracted folder to the root of the GitHub repository. The `public`, `functions`, `wrangler.toml`, `package.json`, and test folders must be at repository root. Do not upload the outer containing folder as an extra directory.
2. In Cloudflare Dashboard, open **Workers & Pages → your Pages project → Settings → Variables and Secrets**.
3. Add these three values as **Secrets**, not plain-text variables:

   | Secret name | Value |
   |---|---|
   | `OPENAI_API_KEY` | Your OpenAI API key |
   | `SITE_PASSWORD` | Your private workspace password |
   | `SESSION_SECRET` | A random secret of at least 32 characters |

4. Keep the existing `SITE_PASSWORD` and `SESSION_SECRET` values unchanged if this is an update to your current site. Add `OPENAI_API_KEY`, then trigger a new deployment.
5. Open the Pages URL and sign in. A successful login lasts 7 days; use **Lock site** to end the session.

Never put the OpenAI API key, site password, or session secret in GitHub, HTML, JavaScript, or this ZIP. Never send the API key in a chat or screenshot.

### Switching from the QwenCloud v1.7 project

1. Replace the repository contents with this v1.8.0 release and commit the changes.
2. In Cloudflare Pages → Settings → Variables and Secrets, add `OPENAI_API_KEY` as a Secret.
3. Keep `SITE_PASSWORD` and `SESSION_SECRET` unchanged.
4. Wait for the deployment to complete, then test with a small subtitle file.
5. Only after the GPT-6 Luna test succeeds, remove the unused `QWENCLOUD_API_KEY` secret. Keeping it until the first successful test makes rollback easier.

The browser calls `/api/openai/chat/completions`. The Pages Function at `functions/api/openai/[[path]].js` adds the server-side bearer key and forwards to the fixed OpenAI endpoint. It accepts only the `chat/completions` route and pins `gpt-6-luna` and `reasoning_effort: low`, so the browser cannot switch the model or raise reasoning cost.

## Local preview

Requires Node.js 20+ and Wrangler. Create `.dev.vars` in the project root (this file is ignored by Git):

```env
OPENAI_API_KEY=your_openai_api_key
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

Automated tests cover subtitle parsing, number/format protection, the natural Sinhala prompt, network retry classification, and the OpenAI proxy's route, server-side secret, model pinning, request forwarding, and non-JSON upstream diagnostics. These tests do **not** call the live OpenAI API, verify the account's billing status, or guarantee Sinhala output quality. Test with a short representative SRT/VTT after adding the API key.

## Privacy and operating limitations

- Subtitle text and the localization prompt are sent to OpenAI to produce translations. This app does not persist uploaded files or jobs on its server. Review OpenAI's current API data controls and your organization's retention settings before uploading private or sensitive subtitle material.
- `store: false` is sent for Chat Completions. This is a request setting, not a promise of zero data retention; organization-level data controls still apply.
- The browser keeps source text, parsed cues, and temporary context in memory while a job runs. Refreshing or closing the tab stops work and loses in-memory job state.
- Cancelling aborts the browser request. If OpenAI has already received it, usage may still be billed.
- Anyone who knows the site password can use the configured OpenAI API balance. Keep the password private and rotate it if exposed.
- API usage is billed separately from ChatGPT subscriptions. GPT-6 Luna has no free API tier. Set usage notifications/limits in the OpenAI Platform and monitor usage. Platform budget alerts may be notifications rather than a hard stop, depending on account controls.
- Costs depend on tokenization, prompt length, output length, cached tokens, reasoning tokens, and recovery requests. No fixed cost per subtitle file is guaranteed.

## Version 1.8.0 changes

- Switched the server-side provider from QwenCloud to OpenAI GPT-6 Luna (`gpt-6-luna`).
- Added a server-side Pages Function proxy using `OPENAI_API_KEY`; the key is never sent to the browser.
- Uses Chat Completions with strict Structured Outputs JSON Schema, `reasoning_effort: low`, `store: false`, and a pinned 4,096 completion-token cap.
- Preserved the v1.7 natural Sri Lankan Sinhala source-grounded prompt, lyric/podcast handling, speaker/addressee checks, glossary, batch size 30, context 5, sequential queue, retries, partial downloads, cue IDs, timestamp protection, number protection, and format recovery.
- No separate proofreading request was added.

The local automated tests check code paths and regressions only. No live OpenAI API call has been made in this build, and live translation quality must be confirmed after deployment using a small subtitle sample.
