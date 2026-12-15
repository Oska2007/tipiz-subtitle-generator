# Sinhala Subtitle Studio — QwenCloud update (සිංහල)

මෙම release එකේ DeepSeek API integration එක QwenCloud `qwen3.7-flash` වෙත මාරු කර ඇත. Subtitle translation logic එක, Sinhala prompt එක, glossary එක, batches 15, context cues 3, cue-count validation, timestamp protection, number protection, formatting protection සහ targeted recovery flow එක පවත්වා ඇත.

## Cloudflare Pages secrets

Cloudflare Pages → Settings → Variables and Secrets යටතේ මේ Secrets තුන සකස් කරන්න:

- `QWENCLOUD_API_KEY` — Singapore (`ap-southeast-1`) region එකේ QwenCloud Pay-as-you-go API key එක.
- `SITE_PASSWORD` — website login password එක.
- `SESSION_SECRET` — අවම වශයෙන් අක්ෂර 32ක random secret එකක්.

`QWENCLOUD_API_KEY` browser එකට යන්නේ නැහැ. `functions/api/qwen/[[path]].js` Pages Function එක පමණක් secret එක කියවා QwenCloud වෙත Authorization header එක එක් කරනවා.

## Model settings

```text
Provider: QwenCloud
Model: qwen3.7-flash
Region: ap-southeast-1 (Singapore)
Base URL: https://ap-southeast-1.maas.qwencloudapi.com/compatible-mode/v1
Thinking: disabled for compact JSON subtitle responses
Batch size: 15 cues
Rolling context: 3 previous cues
Concurrent jobs: 1
```

QwenCloud API keys region-specific. Singapore region එකේ හදපු key එකක් පමණක් මේ default endpoint එක සමඟ භාවිත කරන්න. වෙනත් region එකක key එකක් නම් proxy file එකේ endpoint එකත් ඒ region එකට ගැළපෙන්න වෙනස් කරන්න.

## Update / deploy

1. ZIP එක extract කරන්න.
2. සියලු project files GitHub repository root එකට upload කරලා පරණ DeepSeek files replace කරන්න.
3. Cloudflare Pages build output directory `public` ලෙස තබන්න; build command එක හිස්ව තබන්න.
4. `QWENCLOUD_API_KEY` secret එක add කරලා deploy කරන්න.
5. `SITE_PASSWORD` සහ `SESSION_SECRET` තිබෙනවා නම් වෙනස් කරන්න අවශ්‍ය නැහැ.
6. Deploy පසු login වෙලා පොඩි subtitle file එකකින් මුලින් test කරන්න.

## වැදගත්

මෙම source archive එකේ live QwenCloud API key එකක් ඇතුළත් නැහැ. API Key එක ඔයාගේ QwenCloud account එකෙන් ලබාගෙන Cloudflare Pages secret එකක් ලෙසම add කළ යුතුයි. Live QwenCloud request/billing test එකක් API key එක නොමැතිව මෙහි සිදුකර නැහැ.
