# v1.0.7 Upgrade — සිංහල උපදෙස්

## මේ update එකෙන් හදන ප්‍රධාන ගැටලුව

Cue 632 වගේ `One more box to go.` වාක්‍යවල `One` කියන වචනය කලින් number-protection marker එකකින් වසා දැමීම නිසා, DeepSeek එය `එක` ලෙස ස්වාභාවිකව පරිවර්තනය කළත් app එකට එය නැවත සුරක්ෂිතව හඳුනාගන්න බැරි වුණා.

දැන්:
- `one`, `two`, `three`, `twenty`, `a hundred` වැනි ඉංග්‍රීසි වචනවලින් ලියූ සංඛ්‍යා marker එකකින් සඟවන්නේ නැහැ. DeepSeek ඒවා ස්වාභාවික සිංහලට පරිවර්තනය කරනවා.
- `One more box to go.` → `තව එක පෙට්ටියයි ඉතුරු.` වැනි පරිවර්තනයක් number-protection error එකක් වෙන්නේ නැහැ.
- `15`, `1.5`, `19,900`, IDs, දිනයන් වැනි අංක සහිත අගයන් තවමත් protected markers මගින් ආරක්ෂා කරනවා.
- Prompt එකෙන් number words වල නිවැරදි ප්‍රමාණය, thousand/million/billion scale, මුදල් සහ units වෙනස් නොකරන ලෙස උපදෙස් දෙනවා.

## අනෙක් ආරක්ෂණ

- Batch size: 15 cues.
- Context: එකම file එකේ පෙර cues 3ක් පමණයි.
- Concurrent jobs: 1.
- සාමාන්‍යයෙන් batch එකකට API request එකක්. Recovery requests යන්නේ response එකේ ගැටලුවක් ඇති විට පමණයි.
- Cue IDs අනුව translations ගලපනවා; අමතර/අඩු/duplicate responses නිසා හොඳ translations අහිමි කරන්නේ නැහැ.
- Formatting tags/entities නැතිවුණොත් cue එකට සීමා වූ recovery එකක් සහ අවශ්‍ය නම් local tag-layout restoration එකක් කරනවා.
- Timestamps සහ cue structure assemble කිරීමේදී original subtitle file එකෙන්ම තබාගන්නවා.
- File එකකට තාවකාලික context එකක් පමණයි. Job එක complete/cancel/fail වූ පසු browser memory එකේ source/context clear කරනවා. Download result එක පමණක් userට තබාගන්නවා.

## Deploy

1. ZIP එක extract කරන්න.
2. ඇතුළත `public`, `functions`, `wrangler.toml`, `README.md`, `package.json` සහ අනෙක් project files GitHub repository root එකට upload කරලා පරණ files replace කරන්න.
3. Cloudflare Pages deployment එක complete වෙන්න දෙන්න. Build command blank, output directory `public` ලෙසම තබන්න.
4. `DEEPSEEK_API_KEY`, `SITE_PASSWORD`, `SESSION_SECRET` secrets වෙනස් කරන්න අවශ්‍ය නැහැ. `.env` file එකක් අවශ්‍ය නැහැ.

## Local regression tests

Project root එකේ `npm test` run කරන්න. මේ tests local logic tests පමණයි; live DeepSeek API/billing test එකක් නොවේ.

## දැනට handle කරන අනෙකුත් failure අවස්ථා

| ගැටලුව | හැසිරීම |
|---|---|
| DeepSeek translations අඩුවෙන් දීම | ලැබුණු valid cue translations තබාගෙන missing cues පමණක් recovery කරයි. |
| DeepSeek අමතර translations දීම | ඉල්ලූ cue IDs වලට අදාළ ඒවා පමණක් භාවිත කරයි; අමතර ID ignore කරයි. |
| Cue IDs නැවත නැවත පැමිණීම | ambiguity ඇති cue එක පමණක් recovery කරයි. |
| Response order වෙනස් වීම | array position නොව cue ID අනුව map කරයි. |
| Formatting tag/placeholder වෙනස් වීම | affected cue එක පමණක් retry කරයි; දෙවන වතාවේත් tag marker කැඩුණොත් original tag layout එක localව restore කිරීමට උත්සාහ කරයි. |
| Explicit digit marker නැතිවීම | value එක අනුමාන කරන්නේ නැහැ; ආරක්ෂිතව recover කළ නොහැකි නම් cue එක error ලෙස පෙන්වයි. |
| Spoken number word Sinhala වීම | එය marker එකක් නොවන නිසා `one → එක` වැනි ස්වාභාවික පරිවර්තනය පිළිගනී. |
| Temporary network/provider errors | උපරිම configured retry ගණන 3 සහ backoff භාවිත කරයි. |
| HTTP 401 / 402 / 429 / 5xx | API key, balance, rate limit හෝ temporary service error අනුව පැහැදිලි error එකක් පෙන්වයි. |
| Cancel කිරීම | active request abort කරලා temporary per-file context clear කරයි. |
| Empty/unsupported subtitle file | translate කිරීමට පෙර reject කරයි. |
| Cue timestamps / cue count | original subtitle structure එකෙන් assemble කරයි; model එකෙන් timestamps generate කරන්නේ නැහැ. |

සටහන: DeepSeek එකෙන් අර්ථයෙන්ම වැරදි නමුත් syntactically valid Sinhala ලබාදුන්නොත් සෑම අවස්ථාවකම software එකට එය නිවැරදි බව තහවුරු කළ නොහැක. ඒ නිසා final subtitle එක අහඹු ලෙස auto-edit කිරීම වෙනුවට unresolved cue එකක් error ලෙස සලකනවා.
