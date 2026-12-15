# v1.2.0 update — සිංහල උපදෙස්

මෙම ZIP එක සම්පූර්ණ project එකකි. ZIP extract කර එහි ඇතුළත ඇති සියලු files GitHub repository root එකට upload/replace කරන්න. `public`, `functions`, `tests`, `package.json`, `wrangler.toml` යන දේවල් root එකේම තිබිය යුතුය; outer folder එකක් අමතරව නොතබන්න.

Cloudflare Pages හි දැනට `QWENCLOUD_API_KEY`, `SITE_PASSWORD`, `SESSION_SECRET` secrets තිබේ නම් ඒවා තබාගන්න. නැවත API key එකක් හෝ database එකක් අවශ්‍ය නැත. GitHub commit/push කළ පසු Pages deployment එක සම්පූර්ණ වීමට ඉඩ දෙන්න.

## වෙනස්කම්
- සාමාන්‍ය batch size එක cues 15 සිට 30 දක්වා වැඩි කර ඇත.
- Output limit / HTTP 413 ලැබුණොත් batch එක ස්වයංක්‍රීයව 15 + 15 ලෙස බෙදා නැවත උත්සාහ කරයි.
- Sinhala prompt එක වඩාත් කෙටි සහ පැහැදිලි කර ඇත: ස්වභාවික ශ්‍රී ලාංකික කතාබහ, අර්ථය මුල් කරගැනීම, අනවශ්‍ය පොත් භාෂාව/වචනයෙන් වචනය පරිවර්තනය/බලෙන් slang දැමීම වැළැක්වීම.
- අදාළ glossary entries පමණක් API request එකට යවයි.
- QUIC / Failed to fetch වැනි තාවකාලික network errors සඳහා bounded retries ඇත.
- කලින් සාර්ථක batch translations, පසුව request එකක් fail වුණත් partial subtitle ලෙස download කළ හැකිය. ඉතිරි cues මුල් භාෂාවෙන්ම පවතී.

## පරීක්ෂා කිරීම
1. `npm test` run කරන්න.
2. Cloudflare Pages deploy පසු browser එකේ hard refresh (`Ctrl+Shift+R`) කරන්න.
3. කුඩා SRT/VTT එකකින් test කරන්න. පසුව විශාල file එකකට යන්න.
4. API key එක browser code හෝ GitHub repository එකට නොදමන්න; Cloudflare Pages Secret එකේම තබන්න.

මෙම release එකේ local syntax/regression/proxy tests run කර ඇත. ඔයාගේ live QwenCloud API key එකෙන් production request එකක් මෙහිදී පරීක්ෂා කර නැත.
