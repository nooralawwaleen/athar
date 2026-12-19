# أَثَر — Athar iOS App

SwiftUI, iOS 17+, Arabic RTL default, always light, iPad layout close to
iPhone (floating pill tab bar, full-width content).

## Colours — old project only

The master prompt's emerald/ivory palette is **not** used. Exact old
project colours (Saidmuhsin, 2026-12-20):

| Role | Hex |
|---|---|
| Background | `#F1F2F9` |
| Navy | `#0A1F5C` |
| Navy deep | `#071641` |
| Periwinkle | `#7C8CDA` |
| Lavender | `#DDE1F7` |
| Gold | `#C99C2F` |
| Cards | `#FFFFFF` |
| Muted text | `#66708C` |

Card radius 20, navy 7% shadow, system UI font.

## Structure

```
athar-app/
├── project.yml                  XcodeGen project (iOS 17, iPhone+iPad)
├── .github/workflows/           CI: build, simulator screenshots, unsigned IPA
├── Athar/
│   ├── App/                     AtharApp, RootView (pill tab bar)
│   ├── Core/
│   │   ├── Models/              Coordinate, Prayer, methods, settings
│   │   ├── Protocols/           PrayerCalculating, LocationProviding,
│   │   │                        NotificationScheduling, ContentRepository
│   │   └── Extensions/
│   ├── DesignSystem/            AtharTheme (old colours), cards, fonts
│   ├── Features/
│   │   ├── Home/                dashboard + onboarding
│   │   ├── Quran/               604-page mushaf, search, bookmarks, audio
│   │   ├── Prayer/              times, tracker, qibla compass + map
│   │   ├── Azkar/               azkar counters + tasbih
│   │   └── More/                settings, sources/about
│   ├── Services/                prayer calculator, location, notifications
│   └── Resources/               Info.plist, assets, quran-uthmani.json
└── AtharTests/                  qibla + prayer ordering tests
```

## Status — Phase 0 + Phase 1 MVP

Built: onboarding (skippable), Home (real prayer countdown, Hijri date,
wird ring, quick grid, daily ayah/hadith), Prayer (offline calculation,
11 methods, Asr madhhab, minute adjustments, notifications with
«صلّيت»/«بعد ١٠ دقائق», tracker + streak), Qibla (live compass, haptics,
map line to Kaaba), Quran (embedded Uthmani text — 114 surahs, 6,236
ayahs, 604 Madinah pages — index/search/bookmarks, tap-ayah streaming
audio with highlight + repeat + 3 reciters), Azkar (Hisn al-Muslim with
sources + counters), Tasbih.

Quran text source: api.alquran.cloud `quran-uthmani` edition, embedded
as `quran-uthmani.json`. Audio streams from Islamic Network CDN and is
labelled in-app «بث مباشر · يحتاج إنترنت» (no offline audio yet).

## Assumptions / overrides of the master prompt

- **Old project colours** replace the prompt palette entirely.
- **Always light** — night/dark mode deleted by Saidmuhsin; prompt dark
  mode, Quran night theme are not implemented.
- **Deferred (official release only, no code prepared):** widgets,
  Live Activities, Watch, Siri/App Intents.
- **Excluded:** donations/StoreKit, Q&A assistant, Face ID, village/games
  (website only), ads/trackers.
- Location permission only from explicit «استخدم موقعي» taps; Al Ain is
  the labelled default coordinate until then.
- Gradual delivery: Phase 2+ features (hadith library, hijri calendar,
  zakat, Ramadan, hifz, tafsir…) arrive step by step at Saidmuhsin's word.

## Run

```
brew install xcodegen
cd athar-app && xcodegen generate && open Athar.xcodeproj
```

Screenshot launch arg: `-atharScreen home|quran|prayer|azkar|more|qibla|tasbih|onboarding`

## Next step

CI build + simulator screenshots (iPhone/iPad) + unsigned IPA via
`.github/workflows/build-athar-app.yml`, inspect screenshots, fix, then
Saidmuhsin device-tests. Then Phase 2 gradually.
