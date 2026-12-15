# Version 1.4.0 — Natural Sri Lankan Sinhala calibration update

මෙම release එක v1.3.0 මත පදනම් වේ. QwenCloud provider, model, API endpoint, server-side secret, batch/retry/recovery engine හෝ subtitle protection logic වෙනස් කර නැත.

## පරිවර්තන ගුණාත්මකභාවය
- පරිශීලකයා ලබාදුන් නව subtitle sample එකේ දක්නට ලැබුණු වැරදි සඳහා targeted calibration examples එකතු කර ඇත: “I've had better”, “Hands where I can see them”, “Mom!”, “I can't find socks!”, “Coming!”, “Don't jinx it” සහ තවත් සාමාන්‍ය දෙබස්.
- කෙනෙකු අමතන පදයක් සහ විස්මයාර්ථ ප්‍රකාශයක් අතර වෙනස සන්දර්භයෙන් හඳුනාගැනීමට උපදෙස් එක් කර ඇත. උදාහරණයක් ලෙස මව අමතන “Mom!” සඳහා “අම්මේ!” භාවිත කළ යුතු අතර “අම්මෝ!” ලෙස වරදවා නොගත යුතුය.
- කෙටි පිළිතුරු, idioms, පොලිස් අණ, සාමාන්‍ය ගෘහස්ථ වචන, විහිළු/උපහාසය සහ ගීත පද සඳහා වෙනම ස්වභාවික භාෂා උපදෙස් එකතු කර ඇත.
- සෑම cue එකක්ම මුලින් සම්පූර්ණ අදහසෙන් තේරුම් ගෙන, පසුව ශ්‍රී ලාංකිකයෙක් කටින් කියන ආකාරයට නැවත ලියන silent naturalness check එක ශක්තිමත් කර ඇත.
- v1.3.0 හි සාර්ථක prompt guidance සහ CERN examples ඉවත් කර නැත; ඒවාට අමතරව මෙම examples එකතු කර ඇත.

## නොවෙනස්ව තබා ඇති දේ
- Batch size: 30 cues.
- Context: පෙර cues 5 + ඉදිරි cues 5.
- Qwen model: `qwen3.7-flash`.
- Singapore API endpoint සහ `QWENCLOUD_API_KEY` server-side secret.
- Sequential requests, automatic retry, partial download, cue IDs, timestamps, number protection සහ formatting protection.
- වෙනම proofreading API call එකක් එකතු කර නැත. එහෙත් prompt එක දිගු වී ඇති නිසා batch එකකට input tokens ටිකක් වැඩි විය හැක.

## Deploy
ZIP එක extract කර එහි contents GitHub repository root එකට replace/commit කරන්න. Cloudflare Pages deployment අවසන් වූ පසු browser එක hard refresh කරන්න. දැනට තිබෙන `QWENCLOUD_API_KEY`, `SITE_PASSWORD`, `SESSION_SECRET` secrets වෙනස් කිරීමට අවශ්‍ය නැත.

Local tests සහ JavaScript syntax checks සාර්ථක විය. Live QwenCloud API translation test එකක් මෙහිදී සිදු කර නැත. Deploy කළ පසු කලින් භාවිත කළ subtitle sample එකෙන් quality එක නැවත පරීක්ෂා කරන්න.
