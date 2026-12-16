# Rashed assistant — live trusted-source research (2026-12-16)

Prepared locally, NOT live until published + tested on the real site.

## What changed (`index.ts` only; no client/site change, no sw.js bump)
- Before answering a religious question, the function searches an
  allowlist only: dorar.net, islamqa.info, islamweb.net,
  binbaz.org.sa, binothaimeen.net, alifta.gov.sa,
  alfawzan.af.org.sa. Redirects off the allowlist are discarded.
- Top result pages are fetched (7s timeout each, parallel), HTML is
  stripped, keyword-relevant excerpts (original spelling) are passed
  to Gemini numbered [1]..[4], max one best doc per site first.
- Model must answer only from excerpts, cite [n] per claim, never
  write its own source line/links. Server appends the real retrieved
  source list (site — title — URL) and returns `sources[]` in JSON.
- Fail closed «لا أتحقق… اسأل عالمًا موثوقًا» when: no relevant
  source retrieved (Gemini not even called), answer has no/invalid
  citation, or the second verifier pass rejects. The verifier now
  also receives the excerpts (CHECK 0: claims must be in excerpts).
- Greetings and ATHAR/Noor site questions skip research; any
  ruling/hadith wording forces the research path.
- Optional secret `DORAR_API_TOKEN` (request from dorar.net; their
  official API needs a token) switches Dorar to the official API.
  Without it, public Dorar hadith search pages are used and only
  trusted when they carry graded results (الراوي/المحدث/خلاصة الحكم).
- Research results cached in-memory 15 min per query.

## Verified locally
Mocked-fetch unit tests (Node type-stripping import): keyword
extraction + follow-up inheritance, HTML stripping, excerpt original
spelling, dorar+islamqa retrieval, allowlist rejection of off-site
links, empty result when all sites fail. All passed.
NOT verified: live reachability/HTML shape of each site's search
from Supabase egress — some sites may block bots or have changed
search URLs; those simply yield no source (more «لا أتحقق», by
design). Verify after deploy with real questions.

## Publish (parent/browser)
1. GitHub nooralawwaleen/athar: replace
   `supabase/functions/athar-assistant/index.ts` and `README.md`,
   add this file. Suggested commit: "Assistant live trusted-source research".
2. Supabase athar-noor → Edge Functions → athar-assistant: paste the
   new index.ts, Deploy. (GEMINI_API_KEY secret already set; no new
   secret required. DORAR_API_TOKEN optional later.)
3. Live tests on https://athar-phi-lake.vercel.app/#/assistant :
   - «ما درجة حديث لكل شيء عروس وعروس القرآن الرحمن؟» → grade+grader
     from Dorar excerpt + source link, or honest «لا أتحقق».
   - A fiqh question → attributed answer with [n] + real source URLs.
   - A nonsense/no-source question → «لا أتحقق» fail-closed.
   - «السلام عليكم» and a village-code question still answer normally.
