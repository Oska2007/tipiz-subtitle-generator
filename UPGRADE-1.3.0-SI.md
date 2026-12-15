# Version 1.3.0 — Sinhala translation quality update

මෙම release එක QwenCloud `qwen3.7-flash` API එකම භාවිත කරයි. API key, Cloudflare Pages secrets, provider endpoint, model ID, database, සහ deployment architecture වෙනස් කර නැත.

## පරිවර්තන ගුණාත්මකභාවය
- අර්ථය මුල් කරගෙන පසුව ස්වභාවික ශ්‍රී ලාංකික කතාබහේ සිංහලට නැවත ගොඩනැගීමට prompt එක ශක්තිමත් කර ඇත.
- `take it quite hard`, `forced entry`, `mistress`, සහ `on her knees, head in a tub` වැනි වචන/වාක්‍ය කොටස්වල අර්ථය සන්දර්භයෙන් තේරුම් ගැනීමට concrete calibration examples එකතු කර ඇත.
- වැරදි English word order, අමුතු ශබ්ද ඇති dictionary translations, අනවශ්‍ය pronouns, අර්ථයට නොගැළපෙන slang, සහ නොමැති කතාවක් අනුමාන කිරීම වැළැක්වීමට නීති එකතු කර ඇත.
- අවිනිශ්චිත අදහස් (`maybe`, `seemed`, `some think`) අවිනිශ්චිත ලෙසම තබාගැනීමට පැහැදිලි උපදෙස් ඇත.
- API call එකකට පෙර/පසු context window එක cues 3 සිට cues 5 දක්වා වැඩි කර ඇත. මෙයින් request ගණන වැඩි නොවේ; input tokens ටිකක් වැඩි විය හැක.
- දෙවන proofreading API call එකක් එකතු කර නැත; එය වියදම අනවශ්‍ය ලෙස වැඩි කරන නිසා model එක එකම request එක තුළ silently review කරයි.

## වෙනස් නොකළ දේ
- Batch size 30.
- Sequential queue සහ retry/recovery logic.
- Partial download.
- Timestamp, cue count, cue ID, numeric literal සහ formatting marker protection.
- QwenCloud API key server-side secret ලෙසම තබා ඇත.

## Deploy
ZIP එක extract කර එහි contents GitHub repository root එකට replace/commit කරන්න. Cloudflare Pages deployment අවසන් වූ පසු browser එකේ hard refresh කරන්න. `QWENCLOUD_API_KEY`, `SITE_PASSWORD`, `SESSION_SECRET` secrets වෙනස් කරන්න අවශ්‍ය නැත.

මෙම release එකේ local tests run කර ඇත. Live QwenCloud quality test එකක් මෙහිදී සිදු කර නැත.
