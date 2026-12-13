# v1.0.4 Upgrade — සිංහල උපදෙස්

## මේ update එකෙන්

- එක් subtitle file එකකට වෙනම temporary context එකක් භාවිතා කරයි.
- එක batch එකෙන් ඊළඟ batch එකට ඒ file එකේ අලුත්ම completed cues 3ක් පමණක් context ලෙස යවයි. සම්පූර්ණ chat history එක හැම request එකකටම නැවත යවන්නේ නැහැ; ඒ නිසා input-token cost පාලනය වේ.
- Translation එක Completed / Completed with errors / Failed / Cancelled වුණාම uploaded source file reference එක, parsed subtitle cues සහ temporary per-file context එක browser memory එකෙන් clear කරයි.
- Download කරන්න translated result එක පමණක් job එකේ ඉතිරි කරයි.
- Queued job එකක් Cancel කළත් source file reference එක clear කරයි.

## Deploy

1. ZIP එක extract කරන්න.
2. Extract කළ folder එකේ `public`, `functions`, `wrangler.toml`, `README.md` ඇතුළු සියලුම files GitHub repository root එකට upload කරලා පරණ files replace කරන්න.
3. Cloudflare Pages auto-deploy වෙනකම් ඉන්න; deployment සාර්ථක වුණාම site එක open කරන්න.
4. `DEEPSEEK_API_KEY`, `SITE_PASSWORD`, `SESSION_SECRET` නැවත set කරන්න අවශ්‍ය නැහැ. ඒවා Cloudflare Pages secrets ලෙස තිබෙන විදිහටම තබන්න.

## වැදගත් සටහන

DeepSeek Chat Completions API එකට අපේ app එකෙන් නිර්මාණය කරන persistent chat ID එකක් නැහැ. App එක සෑම batch request එකකටම system instruction, අදාළ batch එක සහ අවශ්‍ය පෙර cues යවයි. මේ update එක අවසන් වූ විට අපේ browser එකේ තිබෙන temporary context/source data clear කරනවා. ඒක DeepSeek provider-side logs හෝ ඔවුන්ගේ වෙනම retention ක්‍රම delete කරන remote command එකක් නොවේ.

Completed translated result එක download කිරීමට තබාගන්නා නිසා, job එක Remove කළ විට හෝ tab එක වසා දැමූ විට ඒ result එකත් browser memory එකෙන් ඉවත් වේ.
