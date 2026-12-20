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
    @AppStorage("athar.hub.favorites") private var hubFavoritesRaw: String = "الأذكار,الأحاديث,المسبحة"
    @AppStorage("athar.hub.recent") private var hubRecentRaw: String = ""
    @State private var showAdvanced = false

    private var appVersion: String {
        let version = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.0.0"
        let build = Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "1"
        return "\(version) (\(build))"
    }

    public var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                    AtharPageHeader(title: "المزيد",
                                   subtitle: "أربعة أقسام واضحة — لن تتيه")
                    searchEntry
                    favoritesRecentCard
                    extrasHub
                    advancedCard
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

    // MARK: Unified hub row (10) + favorites/recent (4)

    private struct HubItem: Identifiable {
        let title: String
        let icon: String
        let subtitle: String
        let destination: AnyView
        var id: String { title }
    }

    private func item(_ title: String, _ icon: String, _ subtitle: String,
                      _ destination: AnyView) -> HubItem {
        HubItem(title: title, icon: icon, subtitle: subtitle, destination: destination)
    }

    private var hubFavorites: [String] {
        hubFavoritesRaw.split(separator: ",").map(String.init).filter { !$0.isEmpty }
    }
    private var hubRecent: [String] {
        hubRecentRaw.split(separator: ",").map(String.init).filter { !$0.isEmpty }
    }

    private func recordRecent(_ title: String) {
        var list = hubRecent.filter { $0 != title }
        list.insert(title, at: 0)
        hubRecentRaw = Array(list.prefix(5)).joined(separator: ",")
    }

    private func toggleHubFavorite(_ title: String) {
        var list = hubFavorites
        if list.contains(title) { list.removeAll { $0 == title } }
        else { list.insert(title, at: 0) }
        hubFavoritesRaw = list.joined(separator: ",")
    }

    private func hubRow(_ entry: HubItem, showStar: Bool = true) -> some View {
        HStack(spacing: 10) {
            NavigationLink { entry.destination } label: {
                HStack(spacing: 14) {
                    Image(systemName: entry.icon)
                        .font(.system(size: 19)).foregroundStyle(.white)
                        .frame(width: 46, height: 46)
                        .background(AtharTheme.navy)
                        .clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
                    VStack(alignment: .leading, spacing: 2) {
                        Text(entry.title).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                            .multilineTextAlignment(.leading)
                        Text(entry.subtitle).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                            .multilineTextAlignment(.leading).lineLimit(1)
                    }
                    Spacer()
                    Image(systemName: "chevron.left")
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(AtharTheme.muted)
                }
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .simultaneousGesture(TapGesture().onEnded { recordRecent(entry.title) })
            if showStar {
                Button { toggleHubFavorite(entry.title) } label: {
                    Image(systemName: hubFavorites.contains(entry.title) ? "star.fill" : "star")
                        .font(.system(size: 18)).foregroundStyle(AtharTheme.gold)
                        .frame(width: 40, height: 46)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(hubFavorites.contains(entry.title)
                                    ? "إزالة \(entry.title) من المفضلة"
                                    : "إضافة \(entry.title) إلى المفضلة")
            }
        }
        .padding(.vertical, 6)
    }

    private func navRow(title: String, icon: String) -> some View {
        HStack(spacing: 14) {
            Image(systemName: icon)
                .font(.system(size: 19)).foregroundStyle(.white)
                .frame(width: 46, height: 46)
                .background(AtharTheme.navy)
                .clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
            Text(title).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
            Spacer()
            Image(systemName: "chevron.left")
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(AtharTheme.muted)
        }
        .contentShape(Rectangle())
        .padding(.vertical, 6)
    }

    private var searchEntry: some View {
        NavigationLink { UnifiedSearchView() } label: {
            HStack(spacing: 12) {
                Image(systemName: "magnifyingglass")
                    .font(.system(size: 20, weight: .semibold)).foregroundStyle(.white)
                    .frame(width: 48, height: 48)
                    .background(AtharTheme.navy).clipShape(Circle())
                VStack(alignment: .leading, spacing: 2) {
                    Text("ابحث في أَثَر كله").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    Text("بحث واحد فقط — آية، حديث، ذكر أو أداة")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                }
                Spacer()
                Image(systemName: "chevron.left").foregroundStyle(AtharTheme.muted)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(16).glassCard()
        }
        .buttonStyle(.plain)
    }

    private var allHubItems: [HubItem] {
        worshipItems + quranItems + learnItems + lifeItems
    }

    private var favoritesRecentCard: some View {
        let favorites = hubFavorites.compactMap { title in allHubItems.first { $0.title == title } }
        let recent = hubRecent.compactMap { title in allHubItems.first { $0.title == title } }
        return VStack(alignment: .leading, spacing: 12) {
            HStack {
                Label("المفضلة والأخيرة", systemImage: "star.fill")
                    .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                Spacer()
                OfflineBadge()
            }
            if favorites.isEmpty && recent.isEmpty {
                Text("اضغط النجمة بجانب أي أداة لتثبيتها هنا، وستظهر آخر أدوات فتحتها.")
                    .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
            }
            ForEach(Array(favorites.prefix(4))) { entry in hubRow(entry) }
            if !recent.isEmpty {
                Text("فتحتها أخيرًا").font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                ForEach(Array(recent.prefix(3))) { entry in hubRow(entry) }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(16).glassCard()
    }

    // MARK: Four clear sections (2) — every tool lives in exactly one

    private var worshipItems: [HubItem] { [
        item("الأذكار", "hands.sparkles.fill", "حصن المسلم بعدّادات ومصادر", AnyView(AzkarView())),
        item("المسبحة", "circle.dotted", "تسبيح بعدّاد وهدف يومي", AnyView(TasbihView())),
        item("اتجاه القبلة", "safari.fill", "بوصلة وخريطة لمكة", AnyView(QiblaView())),
        item("قبلة بالكاميرا", "camera.fill", "اتجاه القبلة فوق الكاميرا", AnyView(QiblaCameraView())),
        item("بطاقة الصلاة الكبيرة", "clock.fill", "مواقيت بخط كبير واضح", AnyView(BigPrayerCardView())),
        item("الأذان والمؤذنون", "speaker.wave.3.fill", "اختر صوت الأذان داخل التطبيق", AnyView(AdhanSettingsView())),
        item("الأذان المدمج", "speaker.wave.2.fill", "أذان كامل دون إنترنت", AnyView(EmbeddedAdhanView())),
        item("مدينة المواقيت", "mappin.and.ellipse", "مواقيت أي مدينة", AnyView(CitySearchView())),
        item("أسماء الله الحسنى", "sparkles", "٩٩ اسمًا بمعانيها", AnyView(Names99View())),
        item("التقويم الهجري", "calendar", "تواريخ ومناسبات وصيام", AnyView(HijriCalendarView())),
        item("رمضان", "moon.fill", "صيام وتراويح وقيام", AnyView(RamadanView())),
        item("الحج والعمرة", "building.columns.fill", "مناسك وعدّادات وقوائم", AnyView(HajjUmrahView())),
        item("مناسبات وأدعية", "hands.sparkles.fill", "الكهف والقدر وعرفة وغيرها", AnyView(OccasionsView())),
        item("صوت وتذكير الأذكار", "speaker.wave.2.fill", "استمع وتذكّر أذكارك", AnyView(AzkarAudioRemindersView())),
        item("قضاء الفوائت", "clock.arrow.circlepath", "متابعة الصلوات الفائتة", AnyView(QadaTrackerView())),
        item("وضع السفر", "airplane", "قصر وجمع أثناء السفر", AnyView(TravelModeView())),
        item("وضع التركيز", "scope", "هدوء وقت العبادة", AnyView(FocusModeView())),
        item("الصامت وقت الصلاة", "bell.slash.fill", "تذكير بالإسكات قبل الصلاة", AnyView(SilentPrayerModeView())),
        item("وضع المسجد", "building.columns.fill", "أدب وأدعية المسجد", AnyView(MosqueModeView())),
        item("وضع القيادة", "car.fill", "أذكار سفر بأزرار كبيرة", AnyView(DrivingModeView())),
        item("أقرب مسجد", "building.2.fill", "مساجد قريبة بحث حي", AnyView(NearbyMosquesView())),
        item("مساجد محفوظة أوفلاين", "building.2.fill", "مساجدك دون إنترنت", AnyView(OfflineMosquesView())),
        item("أماكن حلال", "fork.knife", "مطاعم وأماكن حلال قريبة", AnyView(HalalPlacesView())),
        item("منبه السحور", "alarm.fill", "تنبيه قبل الفجر", AnyView(SuhoorAlarmView())),
        item("متتبع التراويح", "moon.stars.fill", "ركعات وليالٍ", AnyView(TaraweehTrackerView())),
        item("دليل العمرة أوفلاين", "building.columns.fill", "خطوات العمرة دون إنترنت", AnyView(UmrahOfflineView())),
        item("نصائح الحج والزحام", "person.2.fill", "سلامة ورفق في المناسك", AnyView(HajjTipsView())),
    ] }

    private var quranItems: [HubItem] { [
        item("بحث المصحف صوتًا ونصًا", "magnifyingglass", "ابحث في الآيات بصوتك", AnyView(QuranVoiceSearchView())),
        item("الحفظ والتسميع", "mic.fill", "آيات مخفية تُكشف بصوتك", AnyView(HifzView())),
        item("خطة الختمة", "calendar.badge.checkmark", "ورد ختمة وسلسلة قراءة", AnyView(KhatmaView())),
        item("علاماتي وملاحظاتي", "bookmark.fill", "علامات وتظليل وملاحظات", AnyView(HighlightsNotesView())),
        item("التلاوة المدمجة", "waveform", "سور مدمجة دون إنترنت", AnyView(EmbeddedRecitationView())),
        item("تنزيل التلاوة أوفلاين", "arrow.down.circle.fill", "حزم تلاوة كاملة للتنزيل", AnyView(RecitationDownloadsView())),
        item("تفاسير متعددة", "text.book.closed.fill", "الميسر والجلالين وغيرهما", AnyView(MultiTafsirView())),
        item("التجويد الملون", "paintpalette.fill", "أحكام ملوّنة بشرحها", AnyView(TajweedGuideView())),
        item("مخارج الحروف", "mouth.fill", "مخارج تفاعلية", AnyView(TajweedDiagramView())),
        item("مدرب النطق", "waveform.and.mic", "تدرّب على النطق بالمايك", AnyView(PronunciationCoachView())),
        item("خريطة أخطاء الحفظ", "square.grid.3x3.fill", "أين تتعثر في الحفظ", AnyView(HifzHeatmapView())),
        item("ورق المصحف", "doc.richtext.fill", "ألوان ورق مريحة للعين", AnyView(MushafPaperView())),
        item("مشاركة آية", "square.and.arrow.up.fill", "بطاقة آية للمشاركة", AnyView(ShareAyahMediaView())),
    ] }

    private var learnItems: [HubItem] { [
        item("مسار التعلّم", "graduationcap.fill", "دروس قصيرة موثّقة بالمصدر", AnyView(LearnHubView())),
        item("جدول الدروس", "calendar", "خطة دراسة ذاتية", AnyView(ClassesScheduleView())),
        item("الأحاديث", "text.book.closed.fill", "الأربعون ورياض الصالحين", AnyView(HadithHubView())),
        item("كتب الحديث الكاملة", "books.vertical.fill", "البخاري ومسلم كاملين", AnyView(FullHadithView())),
        item("قصص الأنبياء والصحابة", "person.2.fill", "قصص موثّقة بالمصدر", AnyView(StoriesView())),
        item("قصص مصورة", "photo.on.rectangle.angled", "قصص برسوم أَثَر", AnyView(IllustratedStoriesView())),
        item("المكتبة", "books.vertical.fill", "كتب كاملة داخل التطبيق", AnyView(LibraryView())),
        item("الكتب الصوتية", "headphones", "استمع لمختارات صوتية", AnyView(AudiobooksView())),
        item("خط السيرة", "timeline.selection", "أحداث السيرة بالترتيب", AnyView(SeerahTimelineView())),
        item("أطلس الصحابة", "map.fill", "مدن الصحابة على الخريطة", AnyView(SahabaAtlasView())),
        item("خريطة التاريخ الإسلامي", "map.fill", "محطات تاريخية", AnyView(HistoryMapView())),
        item("المتحف الافتراضي", "building.columns.fill", "قطع ومعروضات", AnyView(VirtualMuseumView())),
        item("اختبار التاريخ", "questionmark.circle.fill", "أسئلة بتحدٍّ", AnyView(HistoryQuizView())),
        item("تحدي الأسئلة", "questionmark.circle.fill", "تحدي محلي", AnyView(QuizBattleView())),
        item("وضع الأطفال", "figure.child", "حروف وسور وأزرار كبيرة", AnyView(KidsModeView())),
        item("نجوم الأطفال", "star.fill", "مكافآت تشجيعية", AnyView(KidsStarsView())),
        item("مسار تعلم العربية", "character.book.closed.fill", "عربية خطوة خطوة", AnyView(ArabicPathView())),
        item("مفردات القرآن", "rectangle.stack.fill", "بطاقات مفردات", AnyView(VocabFlashcardsView())),
        item("دروس النحو", "textformat.abc", "نحو مبسّط", AnyView(GrammarLessonsView())),
        item("تدريب الخط", "pencil.and.outline", "خط عربي بالتدريب", AnyView(CalligraphyPracticeView())),
        item("مقاطع نور الأولين", "play.rectangle.fill", "قصص ومواعظ القناة", AnyView(NoorClipsView())),
        item("بودكاست نور الأولين", "mic.fill", "حلقات القناة الرسمية", AnyView(NoorPodcastView())),
        item("رف كتب Ko-fi", "bag.fill", "كتب نور الأولين", AnyView(KofiShelfView())),
        item("حاسبة الزكاة", "percent", "زكاة مالك بدقة", AnyView(ZakatView())),
        item("حاسبة المواريث", "scale.3d", "أنصبة الورثة", AnyView(FaraidView())),
    ] }

    private var lifeItems: [HubItem] { [
        item("خطة اليوم", "checklist", "يومك مرتبًا من الفجر", AnyView(DailyPlanView())),
        item("ملخص اليوم", "sun.max.fill", "آية وورد وتذكير", AnyView(DailyDigestView())),
        item("مدرب العادات", "repeat.circle.fill", "عادات صغيرة تدوم", AnyView(HabitCoachView())),
        item("إنقاذ السلسلة", "flame.fill", "لا تكسر سلسلتك", AnyView(StreakRescueView())),
        item("مذكرة الدعاء", "note.text", "أدعيتك الخاصة على جهازك", AnyView(DuaJournalView())),
        item("خريطة الالتزام", "square.grid.3x3.fill", "التزامك عبر الأيام", AnyView(CommitmentHeatmapView())),
        item("حصاد السنة", "chart.bar.fill", "إنجاز عامك", AnyView(YearHarvestView())),
        item("شارات الإنجاز", "trophy.fill", "شارات بتقدمك الحقيقي", AnyView(BadgesView())),
        item("ورد العائلة", "house.fill", "ورد مشترك على الجهاز", AnyView(FamilyWirdView())),
        item("لوحة العائلة", "person.3.fill", "ترتيب العائلة محليًا", AnyView(FamilyLeaderboardView())),
        item("ملفي الشخصي", "person.circle.fill", "شخصيتك وإحصاءاتك", AnyView(ProfileView())),
        item("بطاقة مشاركة", "square.and.arrow.up.fill", "بطاقة آية أنيقة", AnyView(ShareCardView())),
        item("خلفية آية", "photo.fill", "خلفية هاتف من آية", AnyView(VerseWallpaperView())),
        item("خلفيات خط عربي", "photo.fill", "خلفيات بخط عربي", AnyView(CalligraphyWallpapersView())),
        item("تذكير الصدقة", "heart.fill", "تذكير فقط، دون جمع", AnyView(SadaqahReminderView())),
        item("متتبع الديون", "doc.text.fill", "حقوقك وحقوق الناس", AnyView(DebtTrackerView())),
        item("قائمة الوصية", "list.clipboard.fill", "وصيتك مرتبة", AnyView(WillChecklistView())),
        item("شجرة الميراث", "tree.fill", "الورثة بصريًا", AnyView(InheritanceTreeView())),
        item("سجل الصيام", "moon.fill", "صيامك وصحتك", AnyView(FastingLogView())),
        item("وجبات رمضان", "fork.knife", "إفطار وسحور مرتب", AnyView(RamadanMealsView())),
        item("بيتي في قرية أَثَر", "house.fill", "بيتك على موقع أَثَر", AnyView(VillageHouseLinkView())),
        item("مركز الإشعارات", "bell.fill", "تنبيهاتك القادمة كلها", AnyView(NotificationsCenterView())),
        item("المظهر والزجاج", "circle.lefthalf.filled", "زجاج وخط وكبار السن", AnyView(AppearanceSettingsView())),
        item("تخصيص الرئيسية", "slider.horizontal.3", "رتّب أقسام يومك", AnyView(HomeCustomizeView())),
        item("صوت كبار السن", "speaker.wave.3.fill", "حروف كبيرة وصوت واضح", AnyView(ElderlyVoiceView())),
        item("التنقل بالصوت", "mic.circle.fill", "تنقّل بصوتك", AnyView(VoiceNavigationView())),
        item("الخصوصية والبيانات", "lock.shield.fill", "بياناتك على جهازك", AnyView(PrivacyView())),
        item("النسخ الاحتياطي", "externaldrive.fill", "حالة النسخة وتصديرها", AnyView(BackupPlusView())),
        item("حزمة لقطات المتجر", "photo.on.rectangle.fill", "جاهزية النشر الرسمي", AnyView(StorePackView())),
    ] }

    private var extrasHub: some View {
        VStack(alignment: .leading, spacing: 18) {
            hubSection("عبادة", "صلاة وأذكار وقبلة ومناسبات", worshipItems)
            hubSection("قرآن وحفظ", "مصحف وتفسير وحفظ وتجويد", quranItems)
            hubSection("تعلّم", "دروس وقصص وكتب وأطفال", learnItems)
            hubSection("حياتي", "يومك وعائلتك ومالك وإعداداتك", lifeItems)
        }
    }

    private func hubSection(_ title: String, _ subtitle: String,
                            _ rows: [HubItem]) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(AtharFont.title).foregroundStyle(AtharTheme.navy)
                Text(subtitle).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
            }
            VStack(spacing: 6) {
                ForEach(Array(rows.enumerated()), id: \.offset) { index, entry in
                    hubRow(entry)
                    if index < rows.count - 1 { Divider() }
                }
            }
            .padding(16).glassCard()
        }
    }

    // MARK: Advanced settings collapsed (9)

    private var advancedCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Button {
                withAnimation(.easeInOut(duration: 0.25)) { showAdvanced.toggle() }
            } label: {
                HStack(spacing: 12) {
                    Image(systemName: "slider.horizontal.3")
                        .font(.system(size: 19)).foregroundStyle(.white)
                        .frame(width: 46, height: 46)
                        .background(AtharTheme.navy)
                        .clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
                    VStack(alignment: .leading, spacing: 2) {
                        Text("إعدادات متقدمة").font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                        Text("طريقة الحساب والتنبيهات — مخفية حتى تحتاجها")
                            .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    }
                    Spacer()
                    Image(systemName: showAdvanced ? "chevron.up" : "chevron.down")
                        .foregroundStyle(AtharTheme.muted)
                }
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            if showAdvanced { settingsCard }
        }
        .padding(16).glassCard()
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
