# Version 1.5.0 — Speaker-accurate, meaning-first Sinhala update

මෙම release එක v1.4.0 මත පදනම් වේ. ඔයා එවූ නව subtitle sample එකේ හමු වූ අර්ථ/කතාකරන පුද්ගලයා/ආමන්ත්‍රණ වරදවල් ඉලක්ක කර Qwen prompt එක තව පැහැදිලි කර ඇත.

## ප්‍රධාන වැඩිදියුණු කිරීම්
- `you/your` සහ `he/she/they` වැනි පුද්ගල සම්බන්ධතා එකිනෙකට මාරු නොකරන්නැයි පැහැදිලි speaker/addressee/ownership checks එකතු කර ඇත.
- “It's definitely your fault” වැනි වාක්‍යවල වරද නිවැරදි පුද්ගලයාටම සම්බන්ධ කර තබාගැනීමට calibration එකතු කර ඇත.
- “Hey, hey…” වැනි අවධානය කැඳවන ප්‍රකාශ සහ “Oh!” වැනි විස්මයාර්ථ ප්‍රකාශ වෙන්කර හඳුනාගැනීමට උපදෙස් එක් කර ඇත.
- “Pop Pop” වැනි පවුලේ ආමන්ත්‍රණ පද සම්බන්ධය අනුව හඳුනාගෙන, වැරදි ලෙස “පැටියෝ” වැනි අසම්බන්ධ ආදරණීය පද යෙදීම වළක්වා ඇත.
- “lucky”, “bad”, “feeling myself” වැනි ගීත/කතාබහේ idioms සඳහා අර්ථ-මූලික Sinhala guidance එකතු කර ඇත.
- “How's your day going?” සහ “Detective Jackson, NYPD” වැනි දෙබස් සඳහා ස්වභාවික හා සන්දර්භයට ගැළපෙන calibration examples එකතු කර ඇත.

## නොවෙනස්ව තබා ඇති දේ
- QwenCloud model: `qwen3.7-flash`.
- Singapore endpoint සහ `QWENCLOUD_API_KEY` server-side secret.
- Batch size: 30 cues.
- Context: පෙර cues 5 + ඉදිරි cues 5.
- Thinking mode: OFF.
- Sequential processing, retry/recovery, partial download.
- Cue IDs, timestamps, numeric literals සහ formatting protection.
- වෙනම proofreading API call එකක් නැත.

Prompt එකට අමතර උපදෙස් එකතු කර ඇති නිසා input token භාවිතය සුළු වශයෙන් වැඩි විය හැක. Live Sinhala quality එක model response අනුව වෙනස් විය හැකි බැවින්, deploy කිරීමෙන් පසු sample subtitle එකෙන් පරීක්ෂා කරන්න.

## Deploy
ZIP එක extract කර Extract කළ folder එකේ අන්තර්ගතය GitHub repository root එකට replace කර commit කරන්න. Cloudflare Pages deployment අවසන් වූ පසු browser hard refresh කරන්න. පවතින `QWENCLOUD_API_KEY`, `SITE_PASSWORD`, `SESSION_SECRET` secrets එලෙසම තබන්න.

Local automated tests සහ JavaScript syntax checks සාර්ථකව පරීක්ෂා කර ඇත. සැබෑ QwenCloud live translation call එකක් මෙහිදී සිදු කර නැත.
