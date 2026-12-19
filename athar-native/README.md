# أَثَر Native — SwiftUI Sample

Real native SwiftUI sample (no WebView). Approved plan 2026-12-19: sample first
(Home C + Mushaf + navigation), full build only after approval.

## Scope of this sample
- iPhone `TabView` / iPad `NavigationSplitView` sidebar, RTL Arabic, light only.
- Home C: greeting, Hijri (Umm al-Qura) + Al Ain, next-prayer countdown,
  6 prayer times, 4 section cards. Prayer times are **calculated**
  (PrayTimes solar algorithm, UAE method Fajr/Isha 18.2°, offsets
  sunrise -3 / dhuhr +3 / asr +3 / maghrib +3, Shafi'i Asr) — not static.
- Mushaf: natural Madinah page, 1 page portrait / 2 pages landscape, surah
  band, basmala (skipped for Al-Fatiha/At-Tawba), ayah markers, page/juz/hizb,
  swipe pages, Scheherazade New bundled. Sample data: Al-Fatiha, Al-Baqarah
  pages 2-3, Maryam full — structure ready for the full 604 pages.
- Learn A / Worship C / Profile A: native skeletons only (placeholder).
- Icon A (thin gold star + lantern), character C artwork in profile.
- Haptics on tab change, cards, wird checklist, page swipe.

## Build (no Mac needed)
GitHub Actions workflow is prepared at `.github/workflows/build-native.yml`
**inside this folder**; to run it, copy it to the repo root
`.github/workflows/build-native.yml`. It is path-filtered to `athar-native/**`
so website/Vercel deploys are not triggered by app-only changes beyond the
normal push. Recommendation: keep `athar-native/` in the existing repo for the
sample (one upload), move to a separate repo before the full build so app
commits never touch the website repo.

Locally on a Mac: `brew install xcodegen && xcodegen generate && open Athar.xcodeproj`

## Upload order (when approved)
1. `athar-native/` folder (all files) in one commit.
2. `.github/workflows/build-native.yml` at repo root last (triggers build).

## Not yet
Full Quran data, recitation, hifz mic, qibla, notifications, account/sync,
glass setting function, night mode (removed until a proper solution),
widget/Dynamic Island/subscriptions (official release).
