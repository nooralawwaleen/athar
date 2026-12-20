# ATHAR improvements 101-150 — implementation map

All implemented locally, NOT uploaded/built. Old colours, glass, always light.
Exclusions kept: no night mode, no Face ID, no donations/collection, no Q&A
assistant, village/games website-only (147 is a link only).

101 Embedded adhan: 4 MP3 in Resources/Audio (adhan-1..4, ~3.2MB), EmbeddedAdhanView.
102 Embedded recitation: Alafasy surahs 1,36,55,56,67 + Juz Amma 78-114
    (42 surahs, ~127MB) in Resources/Audio; rest via existing full download packs.
103 Multiple tafsir: Muyassar (existing) + Jalalayn/Waseet/Baghawi/Qurtubi,
    each 6236 entries embedded (alquran.cloud). Miqbas skipped (attribution).
104 Bukhari 7580 + Muslim 7360 full embedded JSON (hadith-api), search by number/word.
105 Riyad as-Salihin 1896 full embedded JSON (sunnah.com organised data).
106 Illustrated stories: 8 sourced stories + 8 own art PNGs in Resources/Art.
107 Animated splash: swinging lantern, rising sparkles, gold glow (RootView).
108 Big prayer card (live countdown) · 109 Focus timer · 110 Silent-prayer
    reminder (iOS cannot auto-silence; stated) · 111 Mosque mode checklist ·
    112 Driving big-button audio · 113 Elderly voice (big + slow TTS) ·
    114 Kids stars · 115 Family leaderboard local-only.
116 Hifz heatmap 30 juz · 117 Pronunciation coach (general Arabic STT, stated) ·
    118 Tajweed articulation diagram (interactive) · 119 Mushaf paper themes
    (applied in QuranView) · 120 Calligraphy wallpapers (save/share) ·
    121 Share ayah 9:16 card (video export not enabled; stated).
122 Audiobooks (Arabic TTS selections, stated) · 123 Noor podcast channel links
    (no standalone podcast feed yet; stated) · 124 Classes schedule (self-study
    plan + reminders, stated) · 125 Offline saved mosques + live search link.
126 Daily plan · 127 Habit coach · 128 Streak rescue ·
129 Sadaqah reminder, NO collection · 130 Debt tracker · 131 Will checklist ·
132 Inheritance visual tree (simplified, disclaimer) · 133 Fasting log ·
134 Ramadan meals · 135 Suhoor alarm (local notification) · 136 Taraweeh tracker ·
137 Umrah offline steps · 138 Hajj/crowd tips.
139 Arabic path · 140 Quran vocab flashcards · 141 Grammar lessons ·
142 Calligraphy practice canvas · 143 History map (MapKit, 8 capitals) ·
144 Virtual museum (own art) · 145 Quiz battle local 2-player ·
146 Badges from real progress · 147 Village house link (website only) ·
148 Backup export/import hub (manual; no cloud sync yet, stated) ·
149 Voice navigation (STT opens screens) · 150 Store screenshot pack +
    Store/app-store-metadata.md updated.

New Swift: Services/FullContent.swift, Features/Extras/FullContentViews.swift,
ModesViews.swift, QuranMoreViews.swift, LifeViews.swift, LearnMoreViews.swift.
Edited: MoreView hub (+5 sections, 48 rows), RootView splash, QuranView paper,
AtharTests (+1 test).

Sizes: Resources/Content ~70MB total, Resources/Audio ~130MB, Art 132KB.
App bundle will be ~200MB+ before IPA compression (user: size irrelevant,
no strong compression).

Honest limits: recitation embedded is 42/114 surahs (rest downloadable);
adhan notification sound itself is system sound (choice saved for in-app play);
silent/focus cannot be forced by app on iOS; family/quiz/backup local-only;
audiobooks/podcast/classes are TTS/links/self-study as labelled in UI;
share-ayah is image card not video; inheritance tree simplified.
Compile risks (not built): MapKit Annotation, Canvas, ImageRenderer,
ShareLink Image preview, segmented pickers with many Arabic labels,
large JSON decode on first open of Bukhari/Muslim (background queue).
