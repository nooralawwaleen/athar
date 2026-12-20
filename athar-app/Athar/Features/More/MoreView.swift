import SwiftUI

public struct MoreView: View {
    public init() {}

    @AppStorage(AtharStorage.method) private var methodRaw: String = CalculationMethod.gulf.rawValue
    @AppStorage(AtharStorage.asrMadhhab) private var asrRaw: String = AsrMadhhab.shafi.rawValue
    @AppStorage(AtharStorage.notificationsEnabled) private var notificationsEnabled: Bool = false

    /// Retained for the view's lifetime so the service stays alive
    /// while its authorization request is in flight.
    @State private var notificationService = NotificationService.shared
    @State private var notificationNote: String?

    private var appVersion: String {
        let version = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.0.0"
        let build = Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "1"
        return "\(version) (\(build))"
    }

    public var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                    Text("المزيد")
                        .font(AtharFont.largeTitle)
                        .foregroundStyle(AtharTheme.navy)

                    toolsCard
                    extrasHub
                    settingsCard
                    aboutCard

                    Text("الإصدار \(appVersion)")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                        .frame(maxWidth: .infinity, alignment: .center)
                }
                .padding(.horizontal, AtharTheme.pagePadding)
                .padding(.top, 24)
                .padding(.bottom, 120)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .background(AtharTheme.background.ignoresSafeArea())
            .toolbar(.hidden, for: .navigationBar)
        }
    }

    // MARK: Tools

    private func navRow(title: String, icon: String) -> some View {
        HStack(spacing: 14) {
            Image(systemName: icon)
                .font(.system(size: 19))
                .foregroundStyle(.white)
                .frame(width: 42, height: 42)
                .background(AtharTheme.navy)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            Text(title)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
            Spacer()
            Image(systemName: "chevron.left")
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(AtharTheme.muted)
        }
        .contentShape(Rectangle())
        .padding(.vertical, 6)
    }

    private var toolsCard: some View {
        VStack(spacing: 6) {
            NavigationLink {
                TasbihView()
            } label: {
                navRow(title: "المسبحة", icon: "circle.dotted")
            }
            .buttonStyle(.plain)
            Divider()
            NavigationLink {
                QiblaView()
            } label: {
                navRow(title: "اتجاه القبلة", icon: "safari.fill")
            }
            .buttonStyle(.plain)
            Divider()
            NavigationLink {
                AzkarView()
            } label: {
                navRow(title: "الأذكار", icon: "hands.sparkles.fill")
            }
            .buttonStyle(.plain)
        }
        .padding(16)
        .atharCard()
    }


    // MARK: Extras hub (100 improvements)

    private var extrasHub: some View {
        VStack(alignment: .leading, spacing: 18) {
            hubSection("القرآن والحفظ", [
                ("بحث المصحف صوتًا ونصًا", "magnifyingglass", AnyView(QuranVoiceSearchView())),
                ("الحفظ والتسميع", "mic.fill", AnyView(HifzView())),
                ("خطة الختمة", "calendar.badge.checkmark", AnyView(KhatmaView())),
                ("علاماتي وملاحظاتي", "bookmark.fill", AnyView(HighlightsNotesView())),
                ("تنزيل التلاوة أوفلاين", "arrow.down.circle.fill", AnyView(RecitationDownloadsView())),
                ("التجويد الملون", "paintpalette.fill", AnyView(TajweedGuideView())),
            ])
            hubSection("العبادة", [
                ("الأحاديث", "text.book.closed.fill", AnyView(HadithHubView())),
                ("أسماء الله الحسنى", "sparkles", AnyView(Names99View())),
                ("التقويم الهجري", "calendar", AnyView(HijriCalendarView())),
                ("رمضان", "moon.fill", AnyView(RamadanView())),
                ("الحج والعمرة", "building.columns.fill", AnyView(HajjUmrahView())),
                ("مناسبات وأدعية", "hands.sparkles.fill", AnyView(OccasionsView())),
                ("الأذان والمؤذنون", "speaker.wave.3.fill", AnyView(AdhanSettingsView())),
                ("مدينة المواقيت", "mappin.and.ellipse", AnyView(CitySearchView())),
                ("قبلة بالكاميرا", "camera.fill", AnyView(QiblaCameraView())),
                ("صوت وتذكير الأذكار", "speaker.wave.2.fill", AnyView(AzkarAudioRemindersView())),
                ("قضاء الفوائت", "clock.arrow.circlepath", AnyView(QadaTrackerView())),
                ("وضع السفر", "airplane", AnyView(TravelModeView())),
            ])
            hubSection("حاسبات", [
                ("حاسبة الزكاة", "percent", AnyView(ZakatView())),
                ("حاسبة المواريث", "scale.3d", AnyView(FaraidView())),
            ])
            hubSection("تعلّم ومكتبة", [
                ("دروس", "graduationcap.fill", AnyView(LearnHubView())),
                ("قصص الأنبياء والصحابة", "person.2.fill", AnyView(StoriesView())),
                ("المكتبة", "books.vertical.fill", AnyView(LibraryView())),
                ("خط السيرة", "timeline.selection", AnyView(SeerahTimelineView())),
                ("أطلس الصحابة", "map.fill", AnyView(SahabaAtlasView())),
                ("اختبار التاريخ", "questionmark.circle.fill", AnyView(HistoryQuizView())),
                ("وضع الأطفال", "figure.child", AnyView(KidsModeView())),
                ("مقاطع نور الأولين", "play.rectangle.fill", AnyView(NoorClipsView())),
                ("رف كتب Ko-fi", "bag.fill", AnyView(KofiShelfView())),
            ])
            hubSection("يومي ومشاركة", [
                ("ملخص اليوم", "sun.max.fill", AnyView(DailyDigestView())),
                ("بحث شامل", "magnifyingglass.circle.fill", AnyView(UnifiedSearchView())),
                ("مذكرة الدعاء", "note.text", AnyView(DuaJournalView())),
                ("خريطة الالتزام", "square.grid.3x3.fill", AnyView(CommitmentHeatmapView())),
                ("حصاد السنة", "chart.bar.fill", AnyView(YearHarvestView())),
                ("ورد العائلة", "house.fill", AnyView(FamilyWirdView())),
                ("بطاقة مشاركة", "square.and.arrow.up.fill", AnyView(ShareCardView())),
                ("خلفية آية", "photo.fill", AnyView(VerseWallpaperView())),
                ("أقرب مسجد", "building.2.fill", AnyView(NearbyMosquesView())),
                ("أماكن حلال", "fork.knife", AnyView(HalalPlacesView())),
            ])
            hubSection("المحتوى الكامل المدمج", [
                ("الأذان المدمج", "speaker.wave.3.fill", AnyView(EmbeddedAdhanView())),
                ("التلاوة المدمجة", "waveform", AnyView(EmbeddedRecitationView())),
                ("تفاسير متعددة", "text.book.closed.fill", AnyView(MultiTafsirView())),
                ("كتب الحديث الكاملة", "books.vertical.fill", AnyView(FullHadithView())),
                ("قصص مصورة", "photo.on.rectangle.angled", AnyView(IllustratedStoriesView())),
                ("الكتب الصوتية", "headphones", AnyView(AudiobooksView())),
                ("بودكاست نور الأولين", "mic.fill", AnyView(NoorPodcastView())),
                ("جدول الدروس", "graduationcap.fill", AnyView(ClassesScheduleView())),
                ("مساجد محفوظة أوفلاين", "building.2.fill", AnyView(OfflineMosquesView())),
            ])
            hubSection("أوضاع وأدوات", [
                ("بطاقة الصلاة الكبيرة", "clock.fill", AnyView(BigPrayerCardView())),
                ("وضع التركيز", "scope", AnyView(FocusModeView())),
                ("الصامت وقت الصلاة", "bell.slash.fill", AnyView(SilentPrayerModeView())),
                ("وضع المسجد", "building.columns.fill", AnyView(MosqueModeView())),
                ("وضع القيادة", "car.fill", AnyView(DrivingModeView())),
                ("صوت كبار السن", "speaker.wave.3.fill", AnyView(ElderlyVoiceView())),
                ("التنقل بالصوت", "mic.circle.fill", AnyView(VoiceNavigationView())),
                ("نجوم الأطفال", "star.fill", AnyView(KidsStarsView())),
                ("لوحة العائلة", "person.3.fill", AnyView(FamilyLeaderboardView())),
                ("شارات الإنجاز", "trophy.fill", AnyView(BadgesView())),
            ])
            hubSection("حفظ وتجويد ومشاركة", [
                ("خريطة أخطاء الحفظ", "square.grid.3x3.fill", AnyView(HifzHeatmapView())),
                ("مدرب النطق", "waveform.and.mic", AnyView(PronunciationCoachView())),
                ("مخارج الحروف", "mouth.fill", AnyView(TajweedDiagramView())),
                ("ورق المصحف", "doc.richtext.fill", AnyView(MushafPaperView())),
                ("خلفيات خط عربي", "photo.fill", AnyView(CalligraphyWallpapersView())),
                ("مشاركة آية", "square.and.arrow.up.fill", AnyView(ShareAyahMediaView())),
            ])
            hubSection("يومك ومالك وأهلك", [
                ("خطة اليوم", "checklist", AnyView(DailyPlanView())),
                ("مدرب العادات", "repeat.circle.fill", AnyView(HabitCoachView())),
                ("إنقاذ السلسلة", "flame.fill", AnyView(StreakRescueView())),
                ("تذكير الصدقة", "heart.fill", AnyView(SadaqahReminderView())),
                ("متتبع الديون", "doc.text.fill", AnyView(DebtTrackerView())),
                ("قائمة الوصية", "list.clipboard.fill", AnyView(WillChecklistView())),
                ("شجرة الميراث", "tree.fill", AnyView(InheritanceTreeView())),
                ("سجل الصيام", "moon.fill", AnyView(FastingLogView())),
                ("وجبات رمضان", "fork.knife", AnyView(RamadanMealsView())),
                ("منبه السحور", "alarm.fill", AnyView(SuhoorAlarmView())),
                ("متتبع التراويح", "moon.stars.fill", AnyView(TaraweehTrackerView())),
                ("دليل العمرة أوفلاين", "building.columns.fill", AnyView(UmrahOfflineView())),
                ("نصائح الحج والزحام", "person.2.fill", AnyView(HajjTipsView())),
                ("بيتي في قرية أَثَر", "house.fill", AnyView(VillageHouseLinkView())),
                ("النسخ الاحتياطي", "externaldrive.fill", AnyView(BackupPlusView())),
                ("حزمة لقطات المتجر", "photo.on.rectangle.fill", AnyView(StorePackView())),
            ])
            hubSection("لغة وتاريخ", [
                ("مسار تعلم العربية", "character.book.closed.fill", AnyView(ArabicPathView())),
                ("مفردات القرآن", "rectangle.stack.fill", AnyView(VocabFlashcardsView())),
                ("دروس النحو", "textformat.abc", AnyView(GrammarLessonsView())),
                ("تدريب الخط", "pencil.and.outline", AnyView(CalligraphyPracticeView())),
                ("خريطة التاريخ الإسلامي", "map.fill", AnyView(HistoryMapView())),
                ("المتحف الافتراضي", "building.columns.fill", AnyView(VirtualMuseumView())),
                ("تحدي الأسئلة", "questionmark.circle.fill", AnyView(QuizBattleView())),
            ])
            hubSection("حسابي وإعدادات", [
                ("ملفي الشخصي", "person.circle.fill", AnyView(ProfileView())),
                ("المظهر والزجاج", "circle.lefthalf.filled", AnyView(AppearanceSettingsView())),
                ("تخصيص الرئيسية", "slider.horizontal.3", AnyView(HomeCustomizeView())),
                ("الخصوصية والبيانات", "lock.shield.fill", AnyView(PrivacyView())),
                ("نسخ احتياطي", "externaldrive.fill", AnyView(BackupView())),
            ])
        }
    }

    private func hubSection(_ title: String, _ rows: [(String, String, AnyView)]) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
            VStack(spacing: 6) {
                ForEach(Array(rows.enumerated()), id: \.offset) { index, row in
                    NavigationLink { row.2 } label: { navRow(title: row.0, icon: row.1) }
                        .buttonStyle(.plain)
                    if index < rows.count - 1 { Divider() }
                }
            }
            .padding(16).glassCard()
        }
    }

    // MARK: Settings

    private var settingsCard: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("إعدادات الصلاة")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)

            VStack(alignment: .leading, spacing: 8) {
                Text("طريقة الحساب")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                Picker("طريقة الحساب", selection: $methodRaw) {
                    ForEach(CalculationMethod.allCases, id: \.self) { method in
                        Text(method.arabicName).tag(method.rawValue)
                    }
                }
                .pickerStyle(.menu)
                .tint(AtharTheme.navy)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(10)
                .background(AtharTheme.lavender.opacity(0.55))
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }

            VStack(alignment: .leading, spacing: 8) {
                Text("مذهب حساب العصر")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                Picker("مذهب حساب العصر", selection: $asrRaw) {
                    ForEach(AsrMadhhab.allCases, id: \.self) { madhhab in
                        Text(madhhab.arabicName).tag(madhhab.rawValue)
                    }
                }
                .pickerStyle(.segmented)
            }

            Divider()

            Toggle(isOn: $notificationsEnabled) {
                VStack(alignment: .leading, spacing: 3) {
                    Text("تنبيهات الصلاة")
                        .font(AtharFont.body)
                        .foregroundStyle(AtharTheme.navy)
                    Text("تنبيه محلي عند دخول وقت كل صلاة")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }
            }
            .tint(AtharTheme.gold)
            .onChange(of: notificationsEnabled) { _, enabled in
                handleNotificationsToggle(enabled)
            }

            if let notificationNote {
                Text(notificationNote)
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
        .atharCard()
    }

    private func handleNotificationsToggle(_ enabled: Bool) {
        if enabled {
            Task { @MainActor in
                let granted = await notificationService.requestAuthorization()
                if granted {
                    notificationNote = "فُعّلت التنبيهات."
                } else {
                    // Never leave the toggle claiming something iOS refused.
                    notificationsEnabled = false
                    notificationNote = "لم يُمنح إذن التنبيهات. يمكنك تفعيله من إعدادات النظام."
                }
            }
        } else {
            Task { @MainActor in
                await notificationService.cancelAll()
            }
        }
    }

    // MARK: About

    private var aboutCard: some View {
        VStack(spacing: 6) {
            NavigationLink {
                AtharAboutView(appVersion: appVersion)
            } label: {
                navRow(title: "عن التطبيق والمصادر", icon: "info.circle.fill")
            }
            .buttonStyle(.plain)
        }
        .padding(16)
        .atharCard()
    }
}

// MARK: - About / sources

private struct AtharAboutView: View {
    let appVersion: String

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                section(title: "عن أَثَر", body:
                    "تطبيق إسلامي عربي لمواقيت الصلاة والقبلة والأذكار والمسبحة والورد اليومي. يعمل دون حساب، وتُحفظ إعداداتك وتقدمك على جهازك.")

                section(title: "مصادر المحتوى", body:
                    "الأذكار من كتاب «حصن المسلم» للدكتور سعيد بن علي بن وهف القحطاني، مع ذكر مصدر كل ذكر وعدد تكراره. الآيات من المصحف الشريف مع ذكر السورة ورقم الآية، والأحاديث مذكورة بمصدرها (متفق عليه، أو رواه البخاري/مسلم وغيرهما) كما هو مبيّن مع كل نص.")

                section(title: "مواقيت الصلاة", body:
                    "تُحسب المواقيت محليًا على الجهاز من إحداثيات الموقع وطريقة الحساب التي تختارها (مثل أم القرى أو الخليج أو رابطة العالم الإسلامي)، دون إرسال موقعك إلى أي خادم. قد تختلف المواقيت بدقائق عن تقويم مسجدك المحلي بحسب الطريقة المعتمدة لديه، فاعتمد تقويم مسجدك عند الاختلاف.")

                section(title: "تصحيح الأخطاء", body:
                    "إن وجدت خطأً في نص أو مصدر أو وقت صلاة، فالتصحيح مرحّب به دائمًا: قارن النص بمصدره المذكور، وسيُصحَّح في تحديث لاحق بعد التحقق. لا يُنشر أي محتوى ديني دون مصدر موثّق.")

                section(title: "تنبيه", body:
                    "هذا التطبيق وسيلة مساعدة للعبادة والذكر، وليس جهة إفتاء. للمسائل الشرعية الخاصة راجع أهل العلم الموثوقين في بلدك.")

                Text("الإصدار \(appVersion)")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                    .frame(maxWidth: .infinity, alignment: .center)
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 24)
            .padding(.bottom, 60)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .navigationTitle("عن التطبيق والمصادر")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func section(title: String, body: String) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title)
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
            Text(body)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.muted)
                .lineSpacing(5)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
        .atharCard()
    }
}
