# v1.0.8 Upgrade — සිංහල උපදෙස්

## මේ update එකෙන් හදන ප්‍රධාන ගැටලුව

Cue 726 සහ Cue 748 වගේ `$7,945,400` / `$7,973,000` අගයන් recovery කරන විට comma නිසා එකම අංකය කොටස් කිහිපයක් ලෙස හඳුනාගැනීමේ ගැටලුවක් තිබුණා. ඒ නිසා `ambiguous-numeric-literals` error එකක් පෙන්වන්න පුළුවන් වුණා.

දැන්:
- `7,945,400` වගේ comma-grouped අංකයක් එකම numeric literal එකක් ලෙස හඳුනාගන්නවා.
- Original අංකයේ comma formatting එකත් සමඟම restore කරනවා. උදා: `7,945,400` නැවත `7945400` ලෙස වෙනස් කරන්නේ නැහැ.
- Model එක එකම වැරදි numeric literal එකක් දුන්නොත්, source cue එකේ original value එකෙන් එය නිවැරදි කරනවා.
- `$` වැනි currency symbol එක protected number marker එකට පිටතින් source text එකේ පවතිනවා.
- කලින් v1.0.7 එකේ `one`, `two` වැනි spoken number words සඳහා කළ හැසිරීමත් පවතිනවා.

## වෙනස් නොවන settings

- Batch size: 15 cues.
- Context: පෙර cues 3ක්.
- Concurrent jobs: 1.
- සාමාන්‍යයෙන් සාර්ථක batch එකකට API request එකක් පමණයි.
- මේ fix එකෙන් අමතර API request එකක් එකතු කරන්නේ නැහැ.
- `DEEPSEEK_API_KEY`, `SITE_PASSWORD`, `SESSION_SECRET` secrets වෙනස් කරන්න අවශ්‍ය නැහැ. `.env` file එකක් අවශ්‍ය නැහැ.

## Deploy කරන විදිහ

1. ZIP එක extract කරන්න.
2. ඇතුළත `public`, `functions`, `wrangler.toml`, `README.md`, `package.json`, `tests` සහ අනෙක් project files GitHub repository root එකට upload කරලා පරණ files replace කරන්න.
3. Cloudflare Pages deployment එක complete වෙන්න දෙන්න. Build command blank සහ output directory `public` ලෙසම තබන්න.
4. Deploy එකෙන් පස්සේ website එක refresh කරලා අලුත් version එක භාවිත කරන්න.

## Tests

Project root එකේ `npm test` run කරන්න. මේ update එකේ local regression tests 8/8 pass වුණා. මේවා local logic tests පමණයි; live DeepSeek API/billing test එකක් කරලා නැහැ.
