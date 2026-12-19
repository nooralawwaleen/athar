# ATHAR Native (SwiftUI) — full app

Full standalone ATHAR app, FlutterFlow-approved design (light lavender-grey,
white cards, deep navy #0A1F5C, periwinkle, restrained gold, floating pill
tab bar). No WebView, website untouched, always light (night mode deleted).

- Home: real calculated prayer times (Al Ain default), live countdown,
  3x2 grid, wird card, Daily Worship 2x2.
- Learn: one search, category chips, 18 sourced lessons with reader + quiz,
  14-book library with reading plans. Progress persisted.
- Mushaf: full 604-page Madinah pagination embedded (114 surahs, 6236 ayahs),
  1 page portrait / 2 landscape, index (surahs/juz/bookmarks), ayah search,
  format sheet (Madinah / resizable text / optional translation off),
  tap-ayah murattal streaming (Islamic Network CDN, stated in UI),
  hifz mode: hidden ayahs, Arabic SFSpeechRecognizer reveal + manual fallback.
- Worship: wird checklist + streak + 35-day heatmap, adhkar categories with
  counters/haptics (morning/evening/after-prayer/sleep/...), tasbih,
  live qibla compass (CoreLocation heading + location; Al Ain fallback
  262.38°/1660.5km), dua journal (on-device CRUD), Ramadan manual preview.
- Profile: 14 characters C artwork picker, stats, glass amount, font size,
  real prayer notifications with صلّيت/بعد ١٠ دقائق actions, optional
  tafsir/translation (off), share card, year harvest.
- No Face ID, widget, Dynamic Island, Watch, Siri, alternate icons.
  Village/games stay website-only. Assistant not restored.

Build: GitHub Actions macos-15, XcodeGen, simulator screenshots for
home/learn/mushaf/worship/profile/qibla/adhkar/journal on iPhone + iPad
via `-atharScreen <name>` launch argument, unsigned IPA artifact.
Upload order: content files first, workflow last.
