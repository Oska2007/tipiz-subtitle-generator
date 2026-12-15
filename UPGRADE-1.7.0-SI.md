# Version 1.7.0 — Source-grounded Natural Sinhala

මෙම release එක v1.6.0 මත පදනම් වේ. පරිශීලකයා ලබාදුන් අලුත් subtitle output එකේ ගීත පදවල අර්ථය වැරදිව නිර්මාණය වීම, source එකේ නැති camera වැනි දේ එකතු වීම, narration සහ podcast title වාක්‍ය අමුතු වීම වැනි ගැටලු ඉලක්ක කර ඇත.

## ප්‍රධාන වෙනස්කම්
- Sinhala පරිවර්තනයේ සෑම නිශ්චිත වස්තුවක්, ක්‍රියාවක්, ස්ථානයක්, සම්බන්ධතාවක් සහ රූපකයක්ම English source cue හෝ context එකෙන් සහාය ලැබිය යුතු බව ඉහළම priority rule එකක් ලෙස එක් කර ඇත.
- “Feeling myself” යන idiom එකෙන් camera, mirror, selfie, photograph හෝ phone එකක් අනුමාන නොකරන ලෙස පැහැදිලිව තහනම් කර ඇත.
- Slang/idiom එකක අර්ථය context එකෙන් තහවුරු නොවන්නේ නම්, නිශ්චිත අර්ථයක් අනුමාන නොකර ambiguity එක රකින ස්වභාවික සිංහලක් තෝරන්නැයි උපදෙස් දී ඇත.
- පරිශීලකයාගේ නැවත නැවත පරීක්ෂා කළ lyric sample එකට targeted calibration එකතු කර ඇත.
- “take a moment”, සන්සුන් කරන narration, සහ cues කිහිපයකට බෙදී ඇති podcast title සඳහා targeted examples එකතු කර ඇත.
- Sampling temperature 0.35 සිට 0.25 දක්වා අඩු කර ඇත. මෙය source එකේ නැති අදහස් නිර්මාණය වීම අඩු කිරීමට උත්සාහයක් පමණි; නිවැරදි බව සහතික නොකරයි.

## නොවෙනස්ව තබා ඇති දේ
- Model: `qwen3.7-flash`; Singapore endpoint; `QWENCLOUD_API_KEY`.
- Batch size: 30; context: පෙර cues 5 + ඉදිරි cues 5.
- Thinking OFF; sequential processing; network/provider retry/recovery; partial downloads.
- Cue IDs, timestamps, numeric literals සහ formatting markers ආරක්ෂා කිරීම.
- වෙනම proofreading API request එකක් එකතු කර නැත.

## Deploy
ZIP එක extract කර ඇතුළත project files GitHub repository root එකට replace කර commit කරන්න. Cloudflare Pages deployment අවසන් වූ පසු browser එක hard refresh කරන්න. පවතින `QWENCLOUD_API_KEY`, `SITE_PASSWORD`, `SESSION_SECRET` secrets වෙනස් කරන්න අවශ්‍ය නැහැ.

Automated regression tests සාර්ථක වුවත්, live QwenCloud Sinhala quality එක deploy කිරීමෙන් පසු sample එකකින් තහවුරු කළ යුතුය.
