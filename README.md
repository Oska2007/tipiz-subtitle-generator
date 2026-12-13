# Sinhala Subtitle Studio — Cloudflare Pages Edition

Browser-based edition based on the existing v2.11.0 translation engine (Cloudflare browser release v1.0.4). Deploy as a Cloudflare Pages project. It uses **Cloudflare Pages static hosting + one Pages Function as a secret-holding DeepSeek API proxy**. It does not use Workers service deployments, Queues, D1, R2, KV, VPS, or persistent file storage.

## What it does
- Select up to 50 SRT/VTT files (50 MB total); each becomes an independent job.
- Sequential queue (one DeepSeek request at a time), batches of 15 cues, 3 context cues.
- Per-job progress, cancellation, individual download, and removal.
- Reuses the v2.11.0 subtitle parser, natural-Sinhala prompt, number protection/recovery, and formatting preservation.
- Formatting recovery is cue-specific: valid cues from a batch are kept; only cues with damaged formatting markers are sent in one compact recovery request. If the model still omits tags, the original tag layout is restored locally around the Sinhala translation.
- Transient network/provider retries are capped at 3 retries after the initial request. Formatting recovery is not repeated for every cue and does not resend a whole batch when only one cue is affected.
- Each subtitle file gets an isolated, temporary context. To keep API usage down, a batch receives only the three most recent completed cues from that same file rather than the entire conversation transcript.
- When a job completes, fails or is cancelled, the app clears its uploaded source reference, parsed cues and temporary per-file context. The translated result alone stays in memory for download until the job is removed or the tab is closed.
- Refreshing/closing the tab stops work and loses the in-memory queue/results.
- DeepSeek API key is stored as a Cloudflare Pages secret and never delivered to browser JavaScript.

## Deploy
1. Create a GitHub repository and upload the contents of this folder (the `public`, `functions`, `wrangler.toml`, and README files must be at the repository root).
2. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
3. Select the repository. Framework preset: **None**. Build command: leave empty. Build output directory: `public`.
4. Pages project → Settings → Variables and Secrets → add secret named `DEEPSEEK_API_KEY` with your DeepSeek API key. Do not put the key in any file or commit it to Git.
5. Add two more **Secrets** under Pages → Settings → Variables and Secrets:
   - `SITE_PASSWORD` — choose a strong password only you know. Do not send it to me or put it in GitHub.
   - `SESSION_SECRET` — a long random secret (at least 32 characters). Generate one in PowerShell with: `-join ((1..64 | ForEach-Object { 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_'.ToCharArray() | Get-Random }))`
6. Deploy and open the generated `*.pages.dev` address. The site and `/api` endpoints are protected. A successful login lasts 7 days; use **Lock site** to end the session.

**Important:** the API proxy is a Pages Function at `functions/api/deepseek/[[path]].js`. Keep that exact path and folder structure when uploading to GitHub. For an existing deployment, replace the repository contents with this release and let Cloudflare Pages redeploy. No database, storage, or secret changes are required.

## Local preview
Requires Node.js 20+ and Wrangler. Create `.dev.vars` with `SITE_PASSWORD` and `SESSION_SECRET` as well as `DEEPSEEK_API_KEY`:
```bash
npm install -g wrangler
npx wrangler pages dev public
```
For local Pages Function testing, create `.dev.vars` in the project root:
```env
DEEPSEEK_API_KEY=your_deepseek_key
SITE_PASSWORD=your_private_password
SESSION_SECRET=replace_with_a_long_random_secret
```
Never commit `.dev.vars`.

## Important limitations
- The API proxy forwards requests to DeepSeek. Subtitle text is therefore sent to DeepSeek for translation; it is not persisted by this app.
- Browser memory only: do not close/refresh the tab during translation. A browser crash or network loss may interrupt the current job; there is no server-side resume/checkpoint store in this no-database design.
- Cancellation aborts the browser's request. If DeepSeek has already received it, usage may still be billed.
- The Pages Function does not store files or job history. The entire Pages site and API are protected by a password gate. Keep `SITE_PASSWORD` and `SESSION_SECRET` private; anyone who knows the password can use the configured DeepSeek balance.
- Usage/cost depends on DeepSeek token pricing and model-side tokenization. Batches are set to 15 with 3 context cues and concurrency 1 as a conservative cost/safety default; do not assume a guaranteed percentage saving.


## v1.0.3 — Formatting recovery and cost control

- Validates formatting markers per cue, so one bad cue no longer rejects the other translations in the same batch.
- Makes one targeted recovery request containing only affected cues. It does not resend all 15 cues when only one cue has a formatting problem.
- If a retry still omits formatting markers, reconstructs the original tags/entities locally around the recovered Sinhala text using the source cue's tag positions. Number markers remain strictly validated; the app never guesses a missing numeric value.
- Caps transient network/provider retries at 3 to avoid excessive repeated requests. Normal batches do not incur any additional formatting-recovery request.


## v1.0.4 — Temporary per-file context cleanup

- Gives every subtitle file an isolated, temporary translation context.
- Retains the cost-conscious rolling context window of three previous cues; it does not resend the entire chat transcript on each request.
- Explicitly clears the uploaded source reference, parsed cue records and temporary context after completion, failure or cancellation.
- Keeps only the finished translated result in browser memory so it remains downloadable.
- Cancelling a queued job also releases its source file reference.

### What “delete chat” means here

This project uses DeepSeek Chat Completions. The app builds each API request from a `messages` array; it does not create a persistent provider-side chat object with a remote delete ID. The app therefore clears its own per-file context and source data from browser memory after the job ends. This does not issue a deletion command for provider-side operational logs or any separate retention handled by the API provider.
