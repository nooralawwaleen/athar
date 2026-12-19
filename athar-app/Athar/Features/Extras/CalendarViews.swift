import SwiftUI
import UserNotifications

// MARK: - Hijri calendar / Ramadan / Hajj & Umrah
//
// All Hijri maths goes through Foundation's Umm al-Qura calendar
// (`Calendar(identifier: .islamicUmmAlQura)`). Dates are therefore
// estimates: the legal start of a month follows the moon sighting /
// official announcement, which can differ by a day.

private enum HijriCal {
    static var calendar: Calendar {
        var cal = Calendar(identifier: .islamicUmmAlQura)
        cal.locale = Locale(identifier: "ar")
        cal.timeZone = .current
        return cal
    }

    static var gregorian: Calendar {
        var cal = Calendar(identifier: .gregorian)
        cal.locale = Locale(identifier: "ar")
        cal.timeZone = .current
        return cal
    }

    static let monthNames = [
        "محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة",
        "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة",
    ]

    static func monthName(_ month: Int) -> String {
        guard (1...12).contains(month) else { return "" }
        return monthNames[month - 1]
    }

    static func components(of date: Date) -> DateComponents {
        calendar.dateComponents([.year, .month, .day, .weekday], from: date)
    }

    static func date(year: Int, month: Int, day: Int) -> Date? {
        var comps = DateComponents()
        comps.year = year
        comps.month = month
        comps.day = day
        comps.hour = 12 // midday avoids DST / boundary roll-over
        guard let date = calendar.date(from: comps) else { return nil }
        // Reject overflow (e.g. 30 صفر silently rolling into ربيع الأول).
        let back = components(of: date)
        guard back.year == year, back.month == month, back.day == day else { return nil }
        return date
    }

    static func hijriString(_ date: Date) -> String {
        let c = components(of: date)
        return "\(c.day ?? 0) \(monthName(c.month ?? 0)) \(c.year ?? 0) هـ"
    }

    static func gregorianString(_ date: Date) -> String {
        let f = DateFormatter()
        f.calendar = gregorian
        f.locale = Locale(identifier: "ar")
        f.dateFormat = "EEEE، d MMMM yyyy م"
        return f.string(from: date)
    }

    static func timeString(_ date: Date) -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "ar")
        f.dateFormat = "h:mm a"
        return f.string(from: date)
    }
}

private struct HijriOccasion: Identifiable {
    let id: String
    let title: String
    let month: Int
    let day: Int
    let note: String
}

private let hijriOccasions: [HijriOccasion] = [
    .init(id: "ashura", title: "يوم عاشوراء", month: 1, day: 10,
          note: "يُستحب صيامه، ويُصام معه يوم قبله أو بعده"),
    .init(id: "mawlid", title: "المولد النبوي (المشهور)", month: 3, day: 12,
          note: "التاريخ المشهور عند كثير من المؤرخين، وفيه اختلاف معروف"),
    .init(id: "ramadan", title: "أول رمضان", month: 9, day: 1,
          note: "يُثبت برؤية الهلال أو إكمال شعبان ثلاثين"),
    .init(id: "laylat", title: "تحرّي ليلة القدر", month: 9, day: 21,
          note: "تُتحرّى في أوتار العشر الأواخر: 21 و23 و25 و27 و29"),
    .init(id: "fitr", title: "عيد الفطر", month: 10, day: 1,
          note: "أول أيام شوال"),
    .init(id: "ten", title: "أول عشر ذي الحجة", month: 12, day: 1,
          note: "أيام العمل الصالح فيها أحب إلى الله"),
    .init(id: "arafah", title: "يوم عرفة", month: 12, day: 9,
          note: "يُستحب صيامه لغير الحاج"),
    .init(id: "adha", title: "عيد الأضحى", month: 12, day: 10,
          note: "يوم النحر"),
    .init(id: "tashreeq", title: "أيام التشريق", month: 12, day: 11,
          note: "11 و12 و13 ذو الحجة: أيام أكل وشرب وذكر لله"),
]

// MARK: - Hijri calendar

public struct HijriCalendarView: View {
    public init() {}

    @State private var displayedMonth: Date = Date()
    @State private var selectedDate: Date = Date()
    @State private var converterGregorian: Date = Date()
    @State private var hijriYear: Int = HijriCal.components(of: Date()).year ?? 1448
    @State private var hijriMonth: Int = HijriCal.components(of: Date()).month ?? 1
    @State private var hijriDay: Int = HijriCal.components(of: Date()).day ?? 1

    @AppStorage("athar.fasting.monThu") private var remindMonThu: Bool = false
    @AppStorage("athar.fasting.whiteDays") private var remindWhiteDays: Bool = false
    @State private var reminderNote: String?

    private var monthComponents: DateComponents { HijriCal.components(of: displayedMonth) }

    /// Cells of the displayed Hijri month: nil = leading blank.
    private var cells: [Date?] {
        let cal = HijriCal.calendar
        let year = monthComponents.year ?? 1448
        let month = monthComponents.month ?? 1
        guard let first = HijriCal.date(year: year, month: month, day: 1),
              let range = cal.range(of: .day, in: .month, for: first) else { return [] }
        let firstWeekday = cal.component(.weekday, from: first) // 1 = Sunday
        var result: [Date?] = Array(repeating: nil, count: max(0, firstWeekday - 1))
        for day in range {
            result.append(HijriCal.date(year: year, month: month, day: day))
        }
        return result
    }

    private var convertedFromHijri: Date? {
        HijriCal.date(year: hijriYear, month: hijriMonth, day: hijriDay)
    }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                VStack(alignment: .leading, spacing: 6) {
                    Text("التقويم الهجري")
                        .font(AtharFont.largeTitle)
                        .foregroundStyle(AtharTheme.navy)
                    Text("اليوم: \(HijriCal.hijriString(Date())) — \(HijriCal.gregorianString(Date()))")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }

                monthGridCard
                selectedDayCard
                converterCard
                occasionsCard
                fastingCard

                Text("التواريخ بحساب تقويم أم القرى وتقريبية؛ بداية الشهر شرعًا برؤية الهلال أو الإعلان الرسمي، وقد تختلف بيوم.")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 24)
            .padding(.bottom, 120)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .environment(\.layoutDirection, .rightToLeft)
    }

    // MARK: Month grid

    private var monthGridCard: some View {
        VStack(spacing: 14) {
            HStack {
                Button { shiftMonth(-1) } label: {
                    Image(systemName: "chevron.right")
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundStyle(AtharTheme.navy)
                        .frame(width: 38, height: 38)
                        .background(AtharTheme.lavender.opacity(0.6))
                        .clipShape(Circle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel("الشهر السابق")

                Spacer()
                VStack(spacing: 2) {
                    Text("\(HijriCal.monthName(monthComponents.month ?? 0)) \(monthComponents.year ?? 0) هـ")
                        .font(AtharFont.headline)
                        .foregroundStyle(AtharTheme.navy)
                    Button("اليوم") {
                        displayedMonth = Date()
                        selectedDate = Date()
                    }
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.periwinkle)
                }
                Spacer()

                Button { shiftMonth(1) } label: {
                    Image(systemName: "chevron.left")
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundStyle(AtharTheme.navy)
                        .frame(width: 38, height: 38)
                        .background(AtharTheme.lavender.opacity(0.6))
                        .clipShape(Circle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel("الشهر التالي")
            }

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 6), count: 7),
                      spacing: 6) {
                ForEach(["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"], id: \.self) { name in
                    Text(name)
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                        .frame(maxWidth: .infinity)
                }
                ForEach(Array(cells.enumerated()), id: \.offset) { _, cell in
                    if let date = cell {
                        dayCell(date)
                    } else {
                        Color.clear.frame(height: 42)
                    }
                }
            }
        }
        .padding(16)
        .atharCard()
    }

    private func dayCell(_ date: Date) -> some View {
        let hijriDayNumber = HijriCal.components(of: date).day ?? 0
        let gregorianDay = HijriCal.gregorian.component(.day, from: date)
        let isToday = HijriCal.gregorian.isDateInToday(date)
        let isSelected = HijriCal.gregorian.isDate(date, inSameDayAs: selectedDate)
        let isWhiteDay = (13...15).contains(hijriDayNumber)
        return Button {
            selectedDate = date
        } label: {
            VStack(spacing: 1) {
                Text("\(hijriDayNumber)")
                    .font(AtharFont.headline)
                    .foregroundStyle(isSelected ? .white : AtharTheme.navy)
                Text("\(gregorianDay)")
                    .font(.system(size: 10))
                    .foregroundStyle(isSelected ? AtharTheme.lavender : AtharTheme.muted)
            }
            .frame(maxWidth: .infinity)
            .frame(height: 42)
            .background(isSelected ? AtharTheme.navy
                        : (isToday ? AtharTheme.lavender.opacity(0.8) : Color.clear))
            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            .overlay(alignment: .bottom) {
                if isWhiteDay {
                    Circle()
                        .fill(AtharTheme.gold)
                        .frame(width: 5, height: 5)
                        .padding(.bottom, 3)
                }
            }
        }
        .buttonStyle(.plain)
        .accessibilityLabel(HijriCal.hijriString(date))
    }

    private func shiftMonth(_ delta: Int) {
        if let next = HijriCal.calendar.date(byAdding: .month, value: delta, to: displayedMonth) {
            displayedMonth = next
        }
    }

    private var selectedDayCard: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(HijriCal.hijriString(selectedDate))
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
            Text(HijriCal.gregorianString(selectedDate))
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.muted)
            if let occasion = hijriOccasions.first(where: {
                $0.month == (HijriCal.components(of: selectedDate).month ?? 0)
                    && $0.day == (HijriCal.components(of: selectedDate).day ?? 0)
            }) {
                Label("\(occasion.title) — \(occasion.note)", systemImage: "moon.stars.fill")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.gold)
            }
            let weekday = HijriCal.gregorian.component(.weekday, from: selectedDate)
            let hijriDayNumber = HijriCal.components(of: selectedDate).day ?? 0
            if weekday == 2 || weekday == 5 {
                Text("يوم \(weekday == 2 ? "اثنين" : "خميس"): يُستحب صيامه.")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
            if (13...15).contains(hijriDayNumber) {
                Text("من الأيام البيض (13–15): يُستحب صيامها.")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    // MARK: Converter

    private var converterCard: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("محول التواريخ")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)

            VStack(alignment: .leading, spacing: 8) {
                Text("من الميلادي إلى الهجري")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                DatePicker("التاريخ الميلادي", selection: $converterGregorian,
                           displayedComponents: [.date])
                    .datePickerStyle(.compact)
                    .labelsHidden()
                    .tint(AtharTheme.navy)
                Text(HijriCal.hijriString(converterGregorian))
                    .font(AtharFont.body)
                    .foregroundStyle(AtharTheme.navy)
            }

            Divider()

            VStack(alignment: .leading, spacing: 8) {
                Text("من الهجري إلى الميلادي")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                HStack(spacing: 10) {
                    hijriStepper(title: "اليوم", value: $hijriDay, range: 1...30)
                    VStack(alignment: .leading, spacing: 4) {
                        Text("الشهر")
                            .font(AtharFont.caption)
                            .foregroundStyle(AtharTheme.muted)
                        Picker("الشهر", selection: $hijriMonth) {
                            ForEach(1...12, id: \.self) { month in
                                Text(HijriCal.monthName(month)).tag(month)
                            }
                        }
                        .pickerStyle(.menu)
                        .tint(AtharTheme.navy)
                    }
                    hijriStepper(title: "السنة", value: $hijriYear, range: 1300...1600)
                }
                if let converted = convertedFromHijri {
                    Text(HijriCal.gregorianString(converted))
                        .font(AtharFont.body)
                        .foregroundStyle(AtharTheme.navy)
                } else {
                    Text("هذا اليوم غير موجود في هذا الشهر (الشهر 29 يومًا).")
                        .font(AtharFont.body)
                        .foregroundStyle(AtharTheme.gold)
                }
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    private func hijriStepper(title: String, value: Binding<Int>,
                              range: ClosedRange<Int>) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title)
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
            Stepper("\(value.wrappedValue)", value: value, in: range)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
        }
    }

    // MARK: Occasions

    private var occasionsCard: some View {
        let currentYear = HijriCal.components(of: Date()).year ?? 1448
        return VStack(alignment: .leading, spacing: 14) {
            Text("مناسبات \(currentYear) هـ (تقديرية)")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
            ForEach(hijriOccasions) { occasion in
                HStack(alignment: .top, spacing: 12) {
                    Image(systemName: "moon.stars.fill")
                        .foregroundStyle(AtharTheme.gold)
                        .frame(width: 34, height: 34)
                        .background(AtharTheme.lavender.opacity(0.55))
                        .clipShape(Circle())
                    VStack(alignment: .leading, spacing: 3) {
                        Text(occasion.title)
                            .font(AtharFont.body)
                            .foregroundStyle(AtharTheme.navy)
                        Text("\(occasion.day) \(HijriCal.monthName(occasion.month)) — \(occasion.note)")
                            .font(AtharFont.caption)
                            .foregroundStyle(AtharTheme.muted)
                        if let date = HijriCal.date(year: currentYear,
                                                     month: occasion.month,
                                                     day: occasion.day) {
                            Text(HijriCal.gregorianString(date))
                                .font(AtharFont.caption)
                                .foregroundStyle(AtharTheme.periwinkle)
                        }
                    }
                    Spacer()
                }
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    // MARK: Fasting reminders

    private var fastingCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("تذكير الصيام")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
            Toggle("الاثنين والخميس", isOn: $remindMonThu)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
                .tint(AtharTheme.navy)
                .onChange(of: remindMonThu) { _, _ in rescheduleFasting() }
            Toggle("الأيام البيض (13–15 هجري)", isOn: $remindWhiteDays)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
                .tint(AtharTheme.navy)
                .onChange(of: remindWhiteDays) { _, _ in rescheduleFasting() }
            Text("يصل التذكير في الثامنة مساءً قبل يوم الصيام. تُجدَّد المواعيد عند فتح هذه الصفحة وتغيير الخيارات.")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
            if let reminderNote {
                Text(reminderNote)
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.periwinkle)
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
        .onAppear { rescheduleFasting() }
    }

    private func rescheduleFasting() {
        let monThu = remindMonThu
        let white = remindWhiteDays
        Task {
            let center = UNUserNotificationCenter.current()
            let pending = await center.pendingNotificationRequests()
            let stale = pending.map(\.identifier)
                .filter { $0.hasPrefix("athar.fasting.") }
            if !stale.isEmpty {
                center.removePendingNotificationRequests(withIdentifiers: stale)
            }
            guard monThu || white else {
                await MainActor.run { reminderNote = nil }
                return
            }
            let granted = (try? await center.requestAuthorization(
                options: [.alert, .sound, .badge])) ?? false
            guard granted else {
                await MainActor.run {
                    reminderNote = "لم يُسمح بالإشعارات — فعّلها من إعدادات الجهاز لتفعيل التذكير."
                }
                return
            }

            // Next fasting days within ~60 days, capped so the shared iOS
            // pending-notification budget (64, incl. prayer alerts) is safe.
            let greg = HijriCal.gregorian
            let now = Date()
            var scheduled = 0
            for offset in 0..<60 {
                guard scheduled < 12,
                      let day = greg.date(byAdding: .day, value: offset, to: greg.startOfDay(for: now))
                else { continue }
                let weekday = greg.component(.weekday, from: day)
                let hijriDayNumber = HijriCal.components(of: day).day ?? 0
                let isMonThu = monThu && (weekday == 2 || weekday == 5)
                let isWhite = white && (13...15).contains(hijriDayNumber)
                guard isMonThu || isWhite else { continue }
                // 20:00 on the evening before.
                guard let fire = greg.date(byAdding: .hour, value: -4, to: day),
                      fire > now else { continue }

                let content = UNMutableNotificationContent()
                content.title = "غدًا يوم صيام"
                content.body = isWhite && !isMonThu
                    ? "غدًا من الأيام البيض — تقبّل الله صيامك"
                    : "غدًا \(weekday == 2 ? "الاثنين" : "الخميس") — تقبّل الله صيامك"
                content.sound = .default
                let comps = greg.dateComponents([.year, .month, .day, .hour, .minute],
                                                from: fire)
                let trigger = UNCalendarNotificationTrigger(dateMatching: comps,
                                                            repeats: false)
                let request = UNNotificationRequest(
                    identifier: "athar.fasting.\(Int(day.timeIntervalSince1970))",
                    content: content, trigger: trigger)
                try? await center.add(request)
                scheduled += 1
            }
            await MainActor.run {
                reminderNote = scheduled > 0
                    ? "تمت جدولة \(scheduled) تذكيرًا قادمًا."
                    : "لا أيام صيام قادمة ضمن الفترة القريبة."
            }
        }
    }
}

// MARK: - Ramadan

public struct RamadanView: View {
    public init() {}

    @AppStorage(AtharStorage.latitude) private var storedLatitude: Double = PrayerCalculator.alAin.latitude
    @AppStorage(AtharStorage.longitude) private var storedLongitude: Double = PrayerCalculator.alAin.longitude
    @AppStorage(AtharStorage.method) private var methodRaw: String = CalculationMethod.gulf.rawValue
    @AppStorage(AtharStorage.asrMadhhab) private var asrRaw: String = AsrMadhhab.shafi.rawValue

    @AppStorage("athar.ramadan.taraweeh") private var taraweehCount: Int = 0
    @AppStorage("athar.ramadan.taraweehDate") private var taraweehDate: String = ""
    @AppStorage("athar.ramadan.quranPages") private var quranPages: Int = 0
    @AppStorage("athar.ramadan.khatmahs") private var khatmahs: Int = 0

    /// Start (1 Ramadan) of the current or next Ramadan, plus whether we
    /// are inside Ramadan now and on which day.
    private var ramadanState: (start: Date, isNow: Bool, dayOfRamadan: Int) {
        let now = Date()
        let comps = HijriCal.components(of: now)
        let year = comps.year ?? 1448
        let month = comps.month ?? 1
        if month == 9, let start = HijriCal.date(year: year, month: 9, day: 1) {
            return (start, true, comps.day ?? 1)
        }
        let targetYear = month < 9 ? year : year + 1
        let start = HijriCal.date(year: targetYear, month: 9, day: 1) ?? now
        return (start, false, 0)
    }

    private var daysUntilRamadan: Int {
        let greg = HijriCal.gregorian
        let from = greg.startOfDay(for: Date())
        let to = greg.startOfDay(for: ramadanState.start)
        return max(0, greg.dateComponents([.day], from: from, to: to).day ?? 0)
    }

    private var prayerDay: PrayerDay {
        let settings = PrayerSettings(
            method: CalculationMethod(rawValue: methodRaw) ?? .gulf,
            asrMadhhab: AsrMadhhab(rawValue: asrRaw) ?? .shafi)
        return PrayerCalculator().prayerDay(
            for: Date(),
            coordinate: Coordinate(latitude: storedLatitude, longitude: storedLongitude),
            settings: settings)
    }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                VStack(alignment: .leading, spacing: 6) {
                    Text("رمضان")
                        .font(AtharFont.largeTitle)
                        .foregroundStyle(AtharTheme.navy)
                    Text("اليوم \(HijriCal.hijriString(Date()))")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }

                countdownCard
                iftarSuhoorCard
                taraweehCard
                quranCard
                lastTenCard

                Text("بداية رمضان تقديرية بحساب أم القرى، والإثبات الشرعي برؤية الهلال. أوقات الإفطار والسحور من حساب الصلاة لموقعك المحفوظ في التطبيق.")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 24)
            .padding(.bottom, 120)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .environment(\.layoutDirection, .rightToLeft)
        .onAppear {
            if taraweehDate != AtharStorage.dayKey() {
                taraweehDate = AtharStorage.dayKey()
                taraweehCount = 0
            }
        }
    }

    private var countdownCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            Label(ramadanState.isNow ? "رمضان مبارك" : "العد التنازلي لرمضان",
                  systemImage: "moon.stars.fill")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.gold)
            if ramadanState.isNow {
                Text("اليوم \(ramadanState.dayOfRamadan) من رمضان")
                    .font(AtharFont.largeTitle)
                    .foregroundStyle(.white)
            } else {
                Text("بقي \(daysUntilRamadan) يومًا تقريبًا")
                    .font(AtharFont.largeTitle)
                    .foregroundStyle(.white)
                Text("أول رمضان تقديريًا: \(HijriCal.gregorianString(ramadanState.start))")
                    .font(AtharFont.body)
                    .foregroundStyle(AtharTheme.lavender)
            }
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            LinearGradient(colors: [AtharTheme.navy, AtharTheme.navyDeep],
                           startPoint: .topLeading, endPoint: .bottomTrailing)
        )
        .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous))
    }

    private var iftarSuhoorCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("إفطار وسحور اليوم")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
            HStack(spacing: 14) {
                timeBox(title: "انتهاء السحور (الفجر)",
                        date: prayerDay.times[.fajr], icon: "sunrise.fill")
                timeBox(title: "الإفطار (المغرب)",
                        date: prayerDay.times[.maghrib], icon: "sunset.fill")
            }
            Text("يُستحب تعجيل الفطر وتأخير السحور، وللصائم عند فطره دعوة لا تُرد بإذن الله.")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    private func timeBox(title: String, date: Date?, icon: String) -> some View {
        VStack(spacing: 6) {
            Image(systemName: icon)
                .foregroundStyle(AtharTheme.gold)
            Text(title)
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
                .multilineTextAlignment(.center)
            Text(date.map(HijriCal.timeString) ?? "—")
                .font(AtharFont.title)
                .foregroundStyle(AtharTheme.navy)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 14)
        .background(AtharTheme.lavender.opacity(0.45))
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    private var taraweehCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("عدّاد التراويح الليلة")
                    .font(AtharFont.headline)
                    .foregroundStyle(AtharTheme.navy)
                Spacer()
                Text("\(taraweehCount) ركعة")
                    .font(AtharFont.headline)
                    .foregroundStyle(AtharTheme.gold)
            }
            HStack(spacing: 12) {
                Button {
                    taraweehCount += 2
                    taraweehDate = AtharStorage.dayKey()
                } label: {
                    Text("+ ركعتان")
                        .font(AtharFont.headline)
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 13)
                        .background(AtharTheme.navy)
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
                .buttonStyle(.plain)
                Button {
                    taraweehCount = max(0, taraweehCount - 2)
                } label: {
                    Text("تراجع")
                        .font(AtharFont.headline)
                        .foregroundStyle(AtharTheme.navy)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 13)
                        .background(AtharTheme.lavender.opacity(0.6))
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
                .buttonStyle(.plain)
                Button {
                    taraweehCount = 0
                } label: {
                    Image(systemName: "arrow.counterclockwise")
                        .foregroundStyle(AtharTheme.muted)
                        .frame(width: 48, height: 48)
                }
                .buttonStyle(.plain)
                .accessibilityLabel("تصفير عدّاد التراويح")
            }
            Text("يتصفّر العدّاد تلقائيًا كل يوم جديد.")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    private var quranCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("ختمة القرآن")
                    .font(AtharFont.headline)
                    .foregroundStyle(AtharTheme.navy)
                Spacer()
                Text("\(quranPages) / 604 صفحة")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
            ProgressView(value: Double(min(quranPages, 604)), total: 604)
                .tint(AtharTheme.gold)
            Text("أنجزت تقريبًا \(min(30, quranPages * 30 / 604)) جزءًا — وختمات مكتملة: \(khatmahs)")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
            HStack(spacing: 12) {
                Button { addPages(1) } label: { pageButton("+ صفحة") }
                    .buttonStyle(.plain)
                Button { addPages(5) } label: { pageButton("+ 5 صفحات") }
                    .buttonStyle(.plain)
                Button { addPages(20) } label: { pageButton("+ جزء (20)") }
                    .buttonStyle(.plain)
            }
            Button {
                quranPages = 0
            } label: {
                Text("بدء ختمة جديدة دون احتساب")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
            .buttonStyle(.plain)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    private func pageButton(_ title: String) -> some View {
        Text(title)
            .font(AtharFont.caption)
            .foregroundStyle(AtharTheme.navy)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 11)
            .background(AtharTheme.lavender.opacity(0.6))
            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }

    private func addPages(_ count: Int) {
        quranPages += count
        if quranPages >= 604 {
            khatmahs += quranPages / 604
            quranPages = quranPages % 604
        }
    }

    private var lastTenCard: some View {
        let start = ramadanState.start
        let year = HijriCal.components(of: start).year ?? 1448
        return VStack(alignment: .leading, spacing: 12) {
            Text("العشر الأواخر وليلة القدر")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
            Text("قال ﷺ: «تحرّوا ليلة القدر في الوتر من العشر الأواخر من رمضان» — متفق عليه.")
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navyDeep)
                .lineSpacing(5)
            ForEach([21, 23, 25, 27, 29], id: \.self) { night in
                HStack {
                    Image(systemName: "moon.fill")
                        .foregroundStyle(AtharTheme.gold)
                    Text("ليلة \(night) رمضان")
                        .font(AtharFont.body)
                        .foregroundStyle(AtharTheme.navy)
                    Spacer()
                    if let date = HijriCal.date(year: year, month: 9, day: night) {
                        Text(HijriCal.gregorianString(date))
                            .font(AtharFont.caption)
                            .foregroundStyle(AtharTheme.muted)
                    }
                }
            }
            Text("ومن دعاء ليلة القدر: «اللهم إنك عفو تحب العفو فاعف عني» — رواه الترمذي وقال: حسن صحيح.")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }
}

// MARK: - Hajj & Umrah

private struct HajjStep: Identifiable {
    let id: String
    let title: String
    let detail: String
}

private let umrahSteps: [HajjStep] = [
    .init(id: "u1", title: "الإحرام من الميقات",
          detail: "الاغتسال والتطيب قبل الإحرام، ولبس إزار ورداء للرجل، ثم نية العمرة والتلبية: لبيك اللهم عمرة"),
    .init(id: "u2", title: "التلبية في الطريق",
          detail: "الإكثار من: لبيك اللهم لبيك، لبيك لا شريك لك لبيك، إن الحمد والنعمة لك والملك، لا شريك لك"),
    .init(id: "u3", title: "طواف العمرة (7 أشواط)",
          detail: "يبدأ من الحجر الأسود وينتهي إليه، مع الاضطباع والرمل في الأشواط الثلاثة الأولى للرجل"),
    .init(id: "u4", title: "ركعتا الطواف",
          detail: "خلف مقام إبراهيم إن تيسّر، يقرأ فيهما بالكافرون والإخلاص، ثم الشرب من زمزم"),
    .init(id: "u5", title: "السعي بين الصفا والمروة (7 أشواط)",
          detail: "يبدأ بالصفا ويختم بالمروة، ويسعى الرجل شديدًا بين العلمين الأخضرين"),
    .init(id: "u6", title: "الحلق أو التقصير",
          detail: "به تتم العمرة ويحلّ ما حرُم بالإحرام. والحلق أفضل للرجل"),
]

private let hajjSteps: [HajjStep] = [
    .init(id: "h1", title: "الإحرام بالحج (8 ذو الحجة)",
          detail: "يوم التروية: الإحرام من مكان الإقامة، والتوجه إلى منى وصلاة الظهر والعصر والمغرب والعشاء والفجر قصرًا بلا جمع"),
    .init(id: "h2", title: "الوقوف بعرفة (9 ذو الحجة)",
          detail: "ركن الحج الأعظم: الحضور بعرفة من زوال الشمس إلى الغروب، والإكثار من الدعاء والذكر"),
    .init(id: "h3", title: "المبيت بمزدلفة",
          detail: "بعد غروب يوم عرفة: صلاة المغرب والعشاء جمعًا وقصرًا، والمبيت حتى الفجر، وجمع حصى الجمار"),
    .init(id: "h4", title: "رمي جمرة العقبة (10 ذو الحجة)",
          detail: "سبع حصيات متعاقبات مع التكبير مع كل حصاة، وقطع التلبية عند بدء الرمي"),
    .init(id: "h5", title: "الذبح والحلق أو التقصير",
          detail: "ذبح الهدي على المتمتع والقارن، ثم الحلق أو التقصير، وبذلك التحلل الأول"),
    .init(id: "h6", title: "طواف الإفاضة والسعي",
          detail: "ركن لا يتم الحج إلا به، ويتبعه السعي لمن عليه سعي، وبذلك التحلل الثاني"),
    .init(id: "h7", title: "أيام التشريق بمنى (11–13)",
          detail: "المبيت بمنى ورمي الجمرات الثلاث كل يوم بعد الزوال، ويجوز التعجل في يومين لمن أراد"),
    .init(id: "h8", title: "طواف الوداع",
          detail: "آخر ما يفعله الحاج قبل مغادرة مكة، إلا الحائض والنفساء فيسقط عنهما"),
]

private struct HajjDua: Identifiable {
    let id: String
    let title: String
    let text: String
    let source: String
}

private let hajjDuas: [HajjDua] = [
    .init(id: "d1", title: "التلبية",
          text: "لبيك اللهم لبيك، لبيك لا شريك لك لبيك، إن الحمد والنعمة لك والملك، لا شريك لك",
          source: "متفق عليه"),
    .init(id: "d2", title: "بين الركنين في الطواف",
          text: "ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار",
          source: "سورة البقرة، الآية 201 — رواه أبو داود وغيره"),
    .init(id: "d3", title: "على الصفا",
          text: "إن الصفا والمروة من شعائر الله، أبدأ بما بدأ الله به. لا إله إلا الله وحده لا شريك له، له الملك وله الحمد، وهو على كل شيء قدير، لا إله إلا الله وحده، أنجز وعده، ونصر عبده، وهزم الأحزاب وحده",
          source: "رواه مسلم من حديث جابر رضي الله عنه"),
    .init(id: "d4", title: "يوم عرفة",
          text: "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد، وهو على كل شيء قدير",
          source: "رواه الترمذي: خير الدعاء دعاء يوم عرفة"),
    .init(id: "d5", title: "عند رؤية الكعبة والدعاء عمومًا",
          text: "اللهم زد هذا البيت تشريفًا وتعظيمًا وتكريمًا ومهابة، وزد من شرّفه وكرّمه ممن حجّه أو اعتمره تشريفًا وتكريمًا وتعظيمًا وبرًّا",
          source: "رواه البيهقي، وفي إسناده مقال عند أهل العلم"),
]

public struct HajjUmrahView: View {
    public init() {}

    @State private var mode: String = "العمرة"
    @AppStorage("athar.hajj.doneSteps") private var doneRaw: String = ""
    @AppStorage("athar.hajj.tawaf") private var tawafCount: Int = 0
    @AppStorage("athar.hajj.sai") private var saiCount: Int = 0

    private var steps: [HajjStep] { mode == "العمرة" ? umrahSteps : hajjSteps }

    private var doneSteps: Set<String> {
        Set(doneRaw.split(separator: ",").map(String.init).filter { !$0.isEmpty })
    }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                VStack(alignment: .leading, spacing: 6) {
                    Text("الحج والعمرة")
                        .font(AtharFont.largeTitle)
                        .foregroundStyle(AtharTheme.navy)
                    Text("خطوات مرتبة وعدّادات للأشواط وأدعية مأثورة")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }

                Picker("النوع", selection: $mode) {
                    Text("العمرة").tag("العمرة")
                    Text("الحج").tag("الحج")
                }
                .pickerStyle(.segmented)
                .tint(AtharTheme.navy)

                stepsCard
                countersCard
                duasCard

                Text("هذا ملخص تعليمي مختصر للمناسك، ولا يغني عن تعلّمها من عالم أو كتاب موثوق ومرافقة حملة معتمدة؛ فبعض الأحكام تختلف باختلاف الحال والمذهب.")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 24)
            .padding(.bottom, 120)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .environment(\.layoutDirection, .rightToLeft)
    }

    private var stepsCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Text("خطوات \(mode)")
                    .font(AtharFont.headline)
                    .foregroundStyle(AtharTheme.navy)
                Spacer()
                Text("\(steps.filter { doneSteps.contains($0.id) }.count) / \(steps.count)")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
            ProgressView(
                value: Double(steps.filter { doneSteps.contains($0.id) }.count),
                total: Double(max(1, steps.count)))
                .tint(AtharTheme.gold)
            ForEach(steps) { step in
                let done = doneSteps.contains(step.id)
                Button {
                    toggleStep(step.id)
                } label: {
                    HStack(alignment: .top, spacing: 12) {
                        Image(systemName: done ? "checkmark.circle.fill" : "circle")
                            .font(.system(size: 22))
                            .foregroundStyle(done ? AtharTheme.gold : AtharTheme.muted)
                        VStack(alignment: .leading, spacing: 3) {
                            Text(step.title)
                                .font(AtharFont.body)
                                .foregroundStyle(AtharTheme.navy)
                                .strikethrough(done)
                            Text(step.detail)
                                .font(AtharFont.caption)
                                .foregroundStyle(AtharTheme.muted)
                                .lineSpacing(4)
                        }
                        Spacer()
                    }
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
            }
            Button {
                var set = doneSteps
                steps.forEach { set.remove($0.id) }
                doneRaw = set.sorted().joined(separator: ",")
            } label: {
                Text("تصفير خطوات \(mode)")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
            .buttonStyle(.plain)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    private func toggleStep(_ id: String) {
        var set = doneSteps
        if set.contains(id) { set.remove(id) } else { set.insert(id) }
        doneRaw = set.sorted().joined(separator: ",")
    }

    private var countersCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("عدّادات الأشواط")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
            HStack(spacing: 14) {
                roundCounter(title: "الطواف", count: $tawafCount)
                roundCounter(title: "السعي", count: $saiCount)
            }
            Text("اضغط الدائرة بعد كل شوط. يبدأ الطواف من الحجر الأسود، والسعي من الصفا إلى المروة شوط، والعودة شوط آخر.")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    private func roundCounter(title: String, count: Binding<Int>) -> some View {
        VStack(spacing: 10) {
            Text(title)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
            Button {
                if count.wrappedValue < 7 { count.wrappedValue += 1 }
            } label: {
                ZStack {
                    Circle()
                        .stroke(AtharTheme.lavender, lineWidth: 8)
                    Circle()
                        .trim(from: 0, to: CGFloat(count.wrappedValue) / 7)
                        .stroke(AtharTheme.gold,
                                style: StrokeStyle(lineWidth: 8, lineCap: .round))
                        .rotationEffect(.degrees(-90))
                    VStack(spacing: 2) {
                        Text("\(count.wrappedValue)")
                            .font(AtharFont.largeTitle)
                            .foregroundStyle(AtharTheme.navy)
                        Text("من 7")
                            .font(AtharFont.caption)
                            .foregroundStyle(AtharTheme.muted)
                    }
                }
                .frame(width: 118, height: 118)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("\(title): \(count.wrappedValue) من 7 أشواط")
            if count.wrappedValue >= 7 {
                Label("اكتملت الأشواط السبعة", systemImage: "checkmark.seal.fill")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.gold)
            }
            HStack(spacing: 16) {
                Button {
                    count.wrappedValue = max(0, count.wrappedValue - 1)
                } label: {
                    Text("تراجع")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.periwinkle)
                }
                .buttonStyle(.plain)
                Button {
                    count.wrappedValue = 0
                } label: {
                    Text("تصفير")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }
                .buttonStyle(.plain)
            }
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 14)
        .background(AtharTheme.lavender.opacity(0.35))
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    private var duasCard: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("أدعية مأثورة")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
            ForEach(hajjDuas) { dua in
                VStack(alignment: .leading, spacing: 5) {
                    Text(dua.title)
                        .font(AtharFont.body)
                        .foregroundStyle(AtharTheme.navy)
                    Text("«\(dua.text)»")
                        .font(AtharFont.body)
                        .foregroundStyle(AtharTheme.navyDeep)
                        .lineSpacing(6)
                    Text(dua.source)
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }
                if dua.id != hajjDuas.last?.id { Divider() }
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }
}
