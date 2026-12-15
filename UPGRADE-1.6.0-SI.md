# Version 1.6.0 — Natural lyrics, narration and dialogue refinement

මෙම release එක v1.5.0 මත පදනම් වේ. ඔයා එවූ අලුත් subtitle sample එකේ තවමත් අර්ථය වැරදෙන ගීත පද, podcast headline, reassurance narration සහ voice-over වාක්‍ය ඉලක්ක කර prompt එක තව පැහැදිලි කර ඇත.

## ප්‍රධාන වෙනස්කම්
- ගීත cue එකක් තනිව නොව අසල්වැසි lyric lines සමඟ එකම අදහසක් ලෙස තේරුම් ගැනීමට උපදෙස් එක් කර ඇත.
- “bad” සහ “feeling myself” වැනි slang/idiom පද සන්දර්භය අනුව තේරුම් ගැනීමටත්, literal හෝ සම්බන්ධයක් නැති සිංහලට පරිවර්තනය නොකිරීමටත් උපදෙස් එක් කර ඇත.
- නැවත නැවත එන song hooks එකම හැඟීමෙන් පවත්වාගැනීම, rhyme බලෙන් නොයෙදීම සහ නැති අර්ථයක් එකතු නොකිරීම පැහැදිලි කර ඇත.
- Podcast headline/title, voice-over narration, සහ සන්සුන් කරන කතාබහ සඳහා වෙන වෙනම ස්වභාවික register උපදෙස් එක් කර ඇත.
- “breathe” වැනි පද casual reassurance එකකදී “හුස්ම ගන්න/හුස්මක් ගන්න” වැනි සාමාන්‍ය සිංහලෙන් ලියන්නැයි දක්වා ඇත.
- වචනයක් කපා නවතින cue එකක් (`pod--` වැනි) model එකෙන් අනුමාන කර සම්පූර්ණ නොකරන ලෙස සඳහන් කර ඇත.

## නොවෙනස්ව තබා ඇති දේ
- Model: `qwen3.7-flash`; Singapore endpoint; `QWENCLOUD_API_KEY`.
- Batch size: 30; context: පෙර cues 5 + ඉදිරි cues 5.
- Thinking OFF; sequential processing; retry/recovery; partial downloads.
- Cue IDs, timestamps, numeric literals, formatting markers ආරක්ෂා කිරීම.
- වෙනම proofreading API call එකක් එකතු කර නැත.

Prompt එකේ උපදෙස් කිහිපයක් අලුතින් එකතු කළ නිසා input-token usage සුළු වශයෙන් වැඩි විය හැක. Normal batch request ගණන හෝ batch size වෙනස් කර නැත. Live Sinhala quality එක QwenCloud output එකෙන් පරීක්ෂා කළ යුතුය.

## Deploy
ZIP එක extract කර ඇතුළත project files GitHub repository root එකට replace කර commit කරන්න. Cloudflare Pages deployment අවසන් වූ පසු browser එක hard refresh කරන්න. පවතින `QWENCLOUD_API_KEY`, `SITE_PASSWORD`, `SESSION_SECRET` secrets එලෙසම තබන්න.
