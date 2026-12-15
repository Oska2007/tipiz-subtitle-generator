# Version 1.8.0 — GPT-6 Luna වෙත මාරු කිරීම

1. ZIP එක extract කර ඇතුළත ඇති සියලුම files GitHub repository root එකට upload/replace කරන්න.
2. Cloudflare Pages → Settings → Variables and Secrets වෙත යන්න.
3. `OPENAI_API_KEY` නමින් Secret එකක් සාදා OpenAI Platform API key එක දාන්න.
4. `SITE_PASSWORD` සහ `SESSION_SECRET` වෙනස් නොකර තබන්න.
5. Commit කළ පසු deployment අවසන් වූ විට කුඩා SRT/VTT එකකින් test කරන්න.
6. GPT-6 Luna සාර්ථකව වැඩ කළාට පසුව පමණක් පරණ `QWENCLOUD_API_KEY` secret එක ඉවත් කරන්න. Rollback අවශ්‍ය වුවහොත් v1.7.0 files නැවත deploy කළ හැකියි.

API key එක GitHub, browser JavaScript හෝ screenshots වල දාන්න එපා. GPT-6 Luna API usage එක ChatGPT subscription එකෙන් වෙනම අය වේ.
