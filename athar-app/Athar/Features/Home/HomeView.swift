import SwiftUI

/// Shared @AppStorage keys used across Home / Azkar / More / Onboarding.
/// Prayer method + Asr are stored as the raw values of
/// `CalculationMethod` / `AsrMadhhab` so PrayerView can read the same keys.
enum AtharStorage {
    static let method = "athar.prayer.method"
    static let asrMadhhab = "athar.prayer.asrMadhhab"
    static let notificationsEnabled = "athar.prayer.notificationsEnabled"
    static let latitude = "athar.prayer.latitude"
    static let longitude = "athar.prayer.longitude"
    static let usingDeviceLocation = "athar.prayer.usingDeviceLocation"
    static let morningAzkarDone = "azkar.morning.completedDate"
    static let eveningAzkarDone = "azkar.evening.completedDate"

    /// Stable yyyy-MM-dd key for "today" comparisons (Gregorian, local TZ).
    static func dayKey(for date: Date = Date()) -> String {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: date)
    }
}

// MARK: - Daily ayah / hadith (small curated, sourced, rotating by day)

private struct HomeDailyText {
    let text: String
    let source: String
}

private enum HomeDailyContent {
    static let ayat: [HomeDailyText] = [
        .init(text: "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ",
              source: "سورة البقرة، الآية 152"),
        .init(text: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ",
              source: "سورة الرعد، الآية 28"),
        .init(text: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا",
              source: "سورة الشرح، الآيتان 5–6"),
        .init(text: "وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ",
              source: "سورة الطلاق، الآية 3"),
        .init(text: "لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ",
              source: "سورة إبراهيم، الآية 7"),
        .init(text: "لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا",
              source: "سورة البقرة، الآية 286"),
        .init(text: "وَقَالَ رَبُّكُمُ ادْعُونِي أَسْتَجِبْ لَكُمْ",
              source: "سورة غافر، الآية 60"),
    ]

    static let ahadith: [HomeDailyText] = [
        .init(text: "إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى",
              source: "متفق عليه"),
        .init(text: "الطهور شطر الإيمان، والحمد لله تملأ الميزان",
              source: "رواه مسلم"),
        .init(text: "أحب الأعمال إلى الله أدومها وإن قلّ",
              source: "متفق عليه"),
        .init(text: "كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن: سبحان الله وبحمده، سبحان الله العظيم",
              source: "متفق عليه"),
        .init(text: "من قال: سبحان الله وبحمده، في يوم مائة مرة، حُطَّت خطاياه وإن كانت مثل زبد البحر",
              source: "متفق عليه"),
        .init(text: "خيركم من تعلّم القرآن وعلّمه",
              source: "رواه البخاري"),
        .init(text: "من غدا إلى المسجد أو راح، أعدّ الله له في الجنة نُزُلًا كلما غدا أو راح",
              source: "متفق عليه"),
    ]

    static func pick(from list: [HomeDailyText], on date: Date = Date()) -> HomeDailyText {
        let day = Calendar.current.ordinality(of: .day, in: .year, for: date) ?? 1
        return list[(day - 1) % list.count]
    }
}

// MARK: - Wird checklist

private struct HomeWirdItem: Identifiable {
    let id: String
    let title: String
    let icon: String
}

private let homeWirdItems: [HomeWirdItem] = [
    .init(id: "fajr", title: "صلاة الفجر", icon: "sunrise.fill"),
    .init(id: "morningAdhkar", title: "أذكار الصباح", icon: "sun.max.fill"),
    .init(id: "quran", title: "ورد القرآن", icon: "book.fill"),
    .init(id: "lesson", title: "درس أو تعلّم", icon: "graduationcap.fill"),
    .init(id: "eveningAdhkar", title: "أذكار المساء", icon: "sunset.fill"),
    .init(id: "witr", title: "الوتر", icon: "moon.stars.fill"),
]

private enum HomeSheet: String, Identifiable {
    case qibla, tasbih, azkarMorning, azkarEvening, prayer, quran, search
    var id: String { rawValue }
}

// MARK: - Home

public struct HomeView: View {
    public init() {}

    @AppStorage(AtharStorage.method) private var methodRaw: String = CalculationMethod.gulf.rawValue
    @AppStorage(AtharStorage.asrMadhhab) private var asrRaw: String = AsrMadhhab.shafi.rawValue
    @AppStorage("wird.date") private var wirdDate: String = ""
    @AppStorage("wird.done") private var wirdDoneRaw: String = ""
    @AppStorage(AtharStorage.morningAzkarDone) private var morningDoneDate: String = ""
    @AppStorage(AtharStorage.eveningAzkarDone) private var eveningDoneDate: String = ""

    @AppStorage(AtharStorage.latitude) private var storedLatitude: Double = PrayerCalculator.alAin.latitude
    @AppStorage(AtharStorage.longitude) private var storedLongitude: Double = PrayerCalculator.alAin.longitude
    @AppStorage(AtharStorage.usingDeviceLocation) private var usingDeviceLocation: Bool = false

    @State private var sheet: HomeSheet?

    /// Al Ain, UAE until the user opts into device location (saved by
    /// PrayerView). The default is always labelled as such in the UI.
    private var coordinate: Coordinate {
        usingDeviceLocation
            ? Coordinate(latitude: storedLatitude, longitude: storedLongitude)
            : PrayerCalculator.alAin
    }
    private var coordinateLabel: String {
        usingDeviceLocation ? "موقعك المحفوظ" : "العين (الموقع الافتراضي)"
    }

    private var settings: PrayerSettings {
        PrayerSettings(
            method: CalculationMethod(rawValue: methodRaw) ?? .gulf,
            asrMadhhab: AsrMadhhab(rawValue: asrRaw) ?? .shafi
        )
    }

    private var wirdDone: Set<String> {
        guard wirdDate == AtharStorage.dayKey() else { return [] }
        return Set(wirdDoneRaw.split(separator: ",").map(String.init))
    }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                header
                searchEntry
                nextPrayerCard
                smartNextCard
                continueCard
                todayTimesCard
                wirdCard
                azkarStatusRow
                quickGrid
                dailyCard(title: "آية اليوم", item: HomeDailyContent.pick(from: HomeDailyContent.ayat))
                dailyCard(title: "حديث اليوم", item: HomeDailyContent.pick(from: HomeDailyContent.ahadith))
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 24)
            .padding(.bottom, 120)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .sheet(item: $sheet) { which in
            Group {
                switch which {
                case .qibla: QiblaView()
                case .tasbih: TasbihView()
                case .azkarMorning: AzkarView(initialCategoryRaw: "morning")
                case .azkarEvening: AzkarView(initialCategoryRaw: "evening")
                case .prayer: PrayerView()
                case .quran: QuranView()
                case .search: NavigationStack { UnifiedSearchView() }
                }
            }
            .environment(\.layoutDirection, .rightToLeft)
            .environment(\.locale, Locale(identifier: "ar"))
            .preferredColorScheme(.light)
        }
    }

    // MARK: Header

    private var greeting: String {
        let hour = Calendar.current.component(.hour, from: Date())
        return (5..<12).contains(hour) ? "صباح الخير" : "مساء الخير"
    }

    private var hijriText: String {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .islamicUmmAlQura)
        f.locale = Locale(identifier: "ar")
        f.dateFormat = "EEEE، d MMMM yyyy"
        return f.string(from: Date()) + " هـ"
    }

    private var gregorianText: String {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "ar")
        f.dateFormat = "d MMMM yyyy"
        return f.string(from: Date()) + " م"
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("يومك في أَثَر")
                .font(AtharFont.largeTitle)
                .foregroundStyle(AtharTheme.navy)
            Text("السلام عليكم، \(greeting) — صلاتك ووردك وخطوتك التالية في مكان واحد")
                .font(AtharFont.subheadline)
                .foregroundStyle(AtharTheme.muted)
            Text(hijriText)
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.gold)
            Text(gregorianText)
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
            OfflineBadge()
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }


    // MARK: One universal search (3) + smart next (11) + continue (8)

    private var searchEntry: some View {
        Button { sheet = .search } label: {
            HStack(spacing: 12) {
                Image(systemName: "magnifyingglass")
                    .font(.system(size: 20, weight: .semibold))
                    .foregroundStyle(.white)
                    .frame(width: 48, height: 48)
                    .background(AtharTheme.navy)
                    .clipShape(Circle())
                VStack(alignment: .leading, spacing: 2) {
                    Text("ابحث في أَثَر كله").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    Text("آية، حديث، ذكر أو أداة — بحث واحد فقط").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                }
                Spacer()
                Image(systemName: "chevron.left").foregroundStyle(AtharTheme.muted)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(16).glassCard()
        }
        .buttonStyle(.plain)
        .accessibilityLabel("بحث شامل")
    }

    private var smartNext: (title: String, detail: String, icon: String, target: HomeSheet) {
        let hour = Calendar.current.component(.hour, from: Date())
        if hour < 12 && morningDoneDate != AtharStorage.dayKey() {
            return ("خطوتك التالية: أذكار الصباح", "ابدأ يومك بحصن المسلم", "sun.max.fill", .azkarMorning)
        }
        if hour >= 15 && eveningDoneDate != AtharStorage.dayKey() {
            return ("خطوتك التالية: أذكار المساء", "اختم نهارك بالذكر", "moon.fill", .azkarEvening)
        }
        if let undone = homeWirdItems.first(where: { !wirdDone.contains($0.id) }) {
            let target: HomeSheet
            switch undone.id {
            case "fajr": target = .prayer
            case "morningAdhkar": target = .azkarMorning
            case "eveningAdhkar": target = .azkarEvening
            case "witr": target = .tasbih
            default: target = .quran
            }
            return ("خطوتك التالية: \(undone.title)", "من ورد اليوم — علّم عليه بعد إنجازه", undone.icon, target)
        }
        return ("أكملت ورد اليوم", "تقبّل الله — المسبحة جاهزة إن أردت المزيد", "checkmark.seal.fill", .tasbih)
    }

    private var smartNextCard: some View {
        let next = smartNext
        return Button { sheet = next.target } label: {
            HStack(spacing: 14) {
                Image(systemName: next.icon)
                    .font(.system(size: 24)).foregroundStyle(.white)
                    .frame(width: 56, height: 56)
                    .background(AtharTheme.gold).clipShape(Circle())
                VStack(alignment: .leading, spacing: 3) {
                    Text(next.title).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                        .multilineTextAlignment(.leading)
                    Text(next.detail).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                        .multilineTextAlignment(.leading)
                }
                Spacer()
                Image(systemName: "chevron.left").foregroundStyle(AtharTheme.muted)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(18).glassCard()
        }
        .buttonStyle(.plain)
    }

    private var continueCard: some View {
        let page = max(1, UserDefaults.standard.integer(forKey: "athar.quran.savedPage"))
        return Button { sheet = .quran } label: {
            HStack(spacing: 14) {
                Image(systemName: "book.fill")
                    .font(.system(size: 24)).foregroundStyle(.white)
                    .frame(width: 56, height: 56)
                    .background(AtharTheme.navy).clipShape(Circle())
                VStack(alignment: .leading, spacing: 3) {
                    Text("أكمل من حيث وقفت").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    Text("المصحف · صفحة \(page) من 604").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                }
                Spacer()
                Text("متابعة").font(.system(size: 14, weight: .bold)).foregroundStyle(AtharTheme.gold)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(18).glassCard()
        }
        .buttonStyle(.plain)
    }

    // MARK: Next prayer + countdown (12 big prayer card)

    private func nextPrayer(from now: Date) -> (prayer: Prayer, time: Date)? {
        let calc = PrayerCalculator()
        let order: [Prayer] = [.fajr, .dhuhr, .asr, .maghrib, .isha]
        let today = calc.prayerDay(for: now, coordinate: coordinate, settings: settings)
        for prayer in order {
            if let t = today.times[prayer], t > now { return (prayer, t) }
        }
        let tomorrow = Calendar.current.date(byAdding: .day, value: 1, to: now) ?? now
        let nextDay = calc.prayerDay(for: tomorrow, coordinate: coordinate, settings: settings)
        if let t = nextDay.times[.fajr] { return (.fajr, t) }
        return nil
    }

    private func countdownText(to target: Date, from now: Date) -> String {
        let total = max(0, Int(target.timeIntervalSince(now)))
        return String(format: "%d:%02d:%02d", total / 3600, (total % 3600) / 60, total % 60)
    }

    private func timeText(_ date: Date) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "ar")
        f.timeStyle = .short
        f.dateStyle = .none
        return f.string(from: date)
    }

    private var nextPrayerCard: some View {
        TimelineView(.periodic(from: .now, by: 1)) { context in
            let next = nextPrayer(from: context.date)
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Label("الصلاة القادمة", systemImage: "clock.fill")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.lavender)
                    Spacer()
                    Text(coordinateLabel)
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.lavender)
                }
                if let next {
                    HStack(alignment: .firstTextBaseline) {
                        Text(next.prayer.arabicName)
                            .font(.system(size: 34, weight: .bold))
                            .foregroundStyle(.white)
                        Spacer()
                        Text(timeText(next.time))
                            .font(AtharFont.title)
                            .foregroundStyle(AtharTheme.gold)
                    }
                    Text("المتبقي \(countdownText(to: next.time, from: context.date))")
                        .font(.system(size: 17, weight: .semibold).monospacedDigit())
                        .foregroundStyle(.white)
                } else {
                    Text("تعذّر حساب المواقيت")
                        .font(AtharFont.body)
                        .foregroundStyle(.white)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(20)
            .background(
                LinearGradient(colors: [AtharTheme.navy, AtharTheme.navyDeep],
                               startPoint: .topLeading, endPoint: .bottomTrailing)
            )
            .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous))
            .shadow(color: AtharTheme.cardShadow, radius: 14, x: 0, y: 5)
        }
    }

    // MARK: Today's times mini grid

    private var todayTimesCard: some View {
        let day = PrayerCalculator().prayerDay(
            for: Date(), coordinate: coordinate, settings: settings)
        let order: [Prayer] = [.fajr, .sunrise, .dhuhr, .asr, .maghrib, .isha]
        return VStack(alignment: .leading, spacing: 14) {
            Text("مواقيت اليوم")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 96), spacing: 10)], spacing: 10) {
                ForEach(order, id: \.self) { prayer in
                    VStack(spacing: 4) {
                        Text(prayer.arabicName)
                            .font(AtharFont.caption)
                            .foregroundStyle(AtharTheme.muted)
                        Text(day.times[prayer].map(timeText) ?? "—")
                            .font(.system(size: 15, weight: .semibold))
                            .foregroundStyle(AtharTheme.navy)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 10)
                    .background(AtharTheme.lavender.opacity(0.55))
                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
        .atharCard()
    }

    // MARK: Wird

    private func toggleWird(_ id: String) {
        var done = wirdDone
        if done.contains(id) { done.remove(id) } else { done.insert(id) }
        wirdDate = AtharStorage.dayKey()
        wirdDoneRaw = done.sorted().joined(separator: ",")
    }

    private var wirdCard: some View {
        let done = wirdDone
        let fraction = homeWirdItems.isEmpty ? 0
            : Double(done.count) / Double(homeWirdItems.count)
        return VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 16) {
                DailyProgressRing(done: done.count, total: homeWirdItems.count)
                VStack(alignment: .leading, spacing: 4) {
                    Text("وِرد اليوم")
                        .font(AtharFont.headline)
                        .foregroundStyle(AtharTheme.navy)
                    Text("علّم على ما أنجزته، ويُحفظ تقدمك لهذا اليوم")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }
                Spacer()
            }
            ForEach(homeWirdItems) { item in
                Button { toggleWird(item.id) } label: {
                    HStack(spacing: 12) {
                        Image(systemName: done.contains(item.id)
                              ? "checkmark.circle.fill" : "circle")
                            .font(.system(size: 22))
                            .foregroundStyle(done.contains(item.id)
                                             ? AtharTheme.gold : AtharTheme.periwinkle)
                        Image(systemName: item.icon)
                            .foregroundStyle(AtharTheme.navy)
                            .frame(width: 24)
                        Text(item.title)
                            .font(AtharFont.body)
                            .foregroundStyle(AtharTheme.navy)
                            .strikethrough(done.contains(item.id))
                        Spacer()
                    }
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(item.title)
                .accessibilityValue(done.contains(item.id) ? "منجز" : "غير منجز")
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
        .atharCard()
    }

    // MARK: Morning / evening azkar status

    private func azkarStatusCard(title: String, icon: String, done: Bool,
                                 sheet target: HomeSheet) -> some View {
        Button { sheet = target } label: {
            VStack(alignment: .leading, spacing: 8) {
                Image(systemName: icon)
                    .font(.system(size: 22))
                    .foregroundStyle(AtharTheme.gold)
                Text(title)
                    .font(AtharFont.headline)
                    .foregroundStyle(AtharTheme.navy)
                Label(done ? "أُنجزت اليوم" : "لم تُنجز بعد",
                      systemImage: done ? "checkmark.circle.fill" : "circle")
                    .font(AtharFont.caption)
                    .foregroundStyle(done ? AtharTheme.gold : AtharTheme.muted)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(16)
            .atharCard()
        }
        .buttonStyle(.plain)
    }

    private var azkarStatusRow: some View {
        HStack(spacing: 14) {
            azkarStatusCard(title: "أذكار الصباح", icon: "sun.max.fill",
                            done: morningDoneDate == AtharStorage.dayKey(),
                            sheet: .azkarMorning)
            azkarStatusCard(title: "أذكار المساء", icon: "moon.fill",
                            done: eveningDoneDate == AtharStorage.dayKey(),
                            sheet: .azkarEvening)
        }
    }

    // MARK: Quick actions

    private func quickButton(title: String, icon: String, sheet target: HomeSheet) -> some View {
        Button { sheet = target } label: {
            VStack(spacing: 8) {
                Image(systemName: icon)
                    .font(.system(size: 24))
                    .foregroundStyle(.white)
                    .frame(width: 62, height: 62)
                    .background(AtharTheme.navy)
                    .clipShape(Circle())
                Text(title)
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(AtharTheme.navy)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 18)
            .frame(minHeight: 118)
            .atharCard()
        }
        .buttonStyle(.plain)
    }

    private var quickGrid: some View {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 140), spacing: 14)], spacing: 14) {
            quickButton(title: "مواقيت الصلاة", icon: "clock.fill", sheet: .prayer)
            quickButton(title: "القبلة", icon: "safari.fill", sheet: .qibla)
            quickButton(title: "الأذكار", icon: "hands.sparkles.fill", sheet: .azkarMorning)
            quickButton(title: "المسبحة", icon: "circle.dotted", sheet: .tasbih)
        }
    }

    // MARK: Daily text card

    private func dailyCard(title: String, item: HomeDailyText) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title)
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.gold)
            Text(item.text)
                .font(.system(size: 19, weight: .semibold))
                .foregroundStyle(AtharTheme.navy)
                .lineSpacing(6)
            Text(item.source)
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
        .atharCard()
    }
}
