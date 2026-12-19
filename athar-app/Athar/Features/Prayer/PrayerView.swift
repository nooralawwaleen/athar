import SwiftUI

/// Prayer tab: today's offline-calculated times, next-prayer highlight,
/// calculation settings, per-prayer minute adjustments, notifications,
/// a today tracker with streak, and entry to the qibla compass.
/// Location is Al Ain (labelled) until the user taps «استخدم موقعي».
public struct PrayerView: View {

    @StateObject private var location = LocationService()
    private let calculator = PrayerCalculator()

    @AppStorage("athar.prayer.method") private var methodRaw = CalculationMethod.gulf.rawValue
    @AppStorage("athar.prayer.asrMadhhab") private var asrRaw = AsrMadhhab.shafi.rawValue
    @AppStorage("athar.prayer.notificationsEnabled") private var notificationsEnabled = false
    @AppStorage("athar.prayer.adjustments") private var adjustmentsData = Data()
    @AppStorage("athar.prayer.latitude") private var storedLatitude = PrayerCalculator.alAin.latitude
    @AppStorage("athar.prayer.longitude") private var storedLongitude = PrayerCalculator.alAin.longitude
    @AppStorage("athar.prayer.usingDeviceLocation") private var usingDeviceLocation = false

    @State private var now = Date()
    @State private var showQibla = false
    @State private var tracker: [String: [String: String]] = [:]
    @State private var notice: String?

    private let ticker = Timer.publish(every: 30, on: .main, in: .common).autoconnect()
    private static let trackerKey = "athar.prayer.tracker.v1"
    private static let trackedPrayers: [Prayer] = [.fajr, .dhuhr, .asr, .maghrib, .isha]

    public init() {}

    // MARK: - Derived state

    private var coordinate: Coordinate {
        if usingDeviceLocation, let current = location.currentCoordinate {
            return current
        }
        return Coordinate(latitude: storedLatitude, longitude: storedLongitude)
    }

    private var locationLabel: String {
        usingDeviceLocation ? "موقعك الحالي" : "العين (الموقع الافتراضي)"
    }

    private var adjustments: [Prayer: Int] {
        guard let decoded = try? JSONDecoder().decode([String: Int].self, from: adjustmentsData) else {
            return [:]
        }
        var result: [Prayer: Int] = [:]
        for (key, value) in decoded {
            if let prayer = Prayer(rawValue: key) { result[prayer] = value }
        }
        return result
    }

    private var settings: PrayerSettings {
        PrayerSettings(
            method: CalculationMethod(rawValue: methodRaw) ?? .gulf,
            asrMadhhab: AsrMadhhab(rawValue: asrRaw) ?? .shafi,
            minuteAdjustments: adjustments
        )
    }

    private var today: PrayerDay {
        calculator.prayerDay(for: now, coordinate: coordinate, settings: settings)
    }

    /// Next prayer today, or tomorrow's Fajr once Isha has passed.
    private var nextPrayer: (prayer: Prayer, date: Date, isTomorrow: Bool)? {
        let upcoming = Prayer.allCases
            .compactMap { prayer -> (Prayer, Date)? in
                guard let date = today.times[prayer], date > now else { return nil }
                return (prayer, date)
            }
            .sorted { $0.1 < $1.1 }
        if let first = upcoming.first {
            return (first.0, first.1, false)
        }
        guard let tomorrow = Calendar.current.date(byAdding: .day, value: 1, to: now) else { return nil }
        let tomorrowDay = calculator.prayerDay(for: tomorrow, coordinate: coordinate, settings: settings)
        guard let fajr = tomorrowDay.times[.fajr] else { return nil }
        return (.fajr, fajr, true)
    }

    private var streak: Int {
        // Consecutive complete days (all five marked في وقتها/متأخرة).
        // An incomplete today does not break the streak yet.
        var count = 0
        var day = Calendar.current.startOfDay(for: now)
        if !isComplete(dayKey(for: day)) {
            guard let yesterday = Calendar.current.date(byAdding: .day, value: -1, to: day) else { return 0 }
            day = yesterday
        }
        while isComplete(dayKey(for: day)) {
            count += 1
            guard let previous = Calendar.current.date(byAdding: .day, value: -1, to: day) else { break }
            day = previous
        }
        return count
    }

    private func isComplete(_ key: String) -> Bool {
        guard let day = tracker[key] else { return false }
        return Self.trackedPrayers.allSatisfy { prayer in
            let status = day[prayer.rawValue]
            return status == "onTime" || status == "late"
        }
    }

    private func dayKey(for date: Date) -> String {
        let components = Calendar.current.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", components.year ?? 0, components.month ?? 0, components.day ?? 0)
    }

    // MARK: - Body

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                header
                timesCard
                qiblaButton
                trackerCard
                settingsCard
                adjustmentsCard
                if let notice {
                    Text(notice)
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 16)
            .padding(.bottom, 110) // clear the floating pill tab bar
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background)
        .onAppear {
            now = Date()
            loadTracker()
        }
        .onReceive(ticker) { value in now = value }
        .onReceive(NotificationCenter.default.publisher(for: .atharPrayerMarkedPrayed)) { note in
            if let raw = note.userInfo?["prayer"] as? String, let prayer = Prayer(rawValue: raw) {
                setStatus("onTime", for: prayer)
            }
        }
        .onChange(of: location.currentCoordinate) { _, newValue in
            guard let newValue else { return }
            storedLatitude = newValue.latitude
            storedLongitude = newValue.longitude
            usingDeviceLocation = true
            rescheduleNotifications()
        }
        .onChange(of: methodRaw) { _, _ in rescheduleNotifications() }
        .onChange(of: asrRaw) { _, _ in rescheduleNotifications() }
        .onChange(of: adjustmentsData) { _, _ in rescheduleNotifications() }
        .sheet(isPresented: $showQibla) {
            QiblaView(location: location)
        }
    }

    // MARK: - Sections

    private var header: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("الصلاة")
                .font(AtharFont.largeTitle)
                .foregroundStyle(AtharTheme.navy)
            Text(locationLabel)
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
            if let next = nextPrayer {
                Text("القادمة: \(next.prayer.arabicName)\(next.isTomorrow ? " غدًا" : "") • \(timeText(next.date)) • بعد \(countdownText(to: next.date))")
                    .font(AtharFont.headline)
                    .foregroundStyle(AtharTheme.gold)
            }
            Button {
                location.startUpdating()
            } label: {
                Label("استخدم موقعي", systemImage: "location.fill")
                    .font(AtharFont.headline)
                    .foregroundStyle(Color.white)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 10)
                    .background(AtharTheme.navy)
                    .clipShape(Capsule())
            }
            .buttonStyle(.plain)
            .padding(.top, 4)
            if let error = location.errorMessage {
                Text(error)
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
        }
    }

    private var timesCard: some View {
        VStack(spacing: 0) {
            ForEach(Array(Prayer.allCases.enumerated()), id: \.element) { index, prayer in
                let isNext = nextPrayer?.prayer == prayer && nextPrayer?.isTomorrow == false
                HStack {
                    Text(prayer.arabicName)
                        .font(isNext ? AtharFont.headline : AtharFont.body)
                        .foregroundStyle(isNext ? AtharTheme.navy : AtharTheme.muted)
                    if isNext {
                        Text("القادمة")
                            .font(AtharFont.caption)
                            .foregroundStyle(Color.white)
                            .padding(.horizontal, 8)
                            .padding(.vertical, 3)
                            .background(AtharTheme.gold)
                            .clipShape(Capsule())
                    }
                    Spacer()
                    Text(today.times[prayer].map(timeText) ?? "—")
                        .font(isNext ? AtharFont.headline : AtharFont.body)
                        .foregroundStyle(AtharTheme.navy)
                        .monospacedDigit()
                }
                .padding(.horizontal, 18)
                .padding(.vertical, 14)
                .background(isNext ? AtharTheme.lavender.opacity(0.55) : Color.clear)
                if index < Prayer.allCases.count - 1 {
                    Divider().padding(.horizontal, 18)
                }
            }
        }
        .atharCard()
    }

    private var qiblaButton: some View {
        Button {
            showQibla = true
        } label: {
            HStack {
                Image(systemName: "safari.fill")
                    .foregroundStyle(AtharTheme.gold)
                Text("اتجاه القبلة")
                    .font(AtharFont.headline)
                    .foregroundStyle(AtharTheme.navy)
                Spacer()
                Text("\(Int(calculator.qiblaBearing(from: coordinate).rounded()))°")
                    .font(AtharFont.body)
                    .foregroundStyle(AtharTheme.muted)
                    .monospacedDigit()
                Image(systemName: "chevron.left")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(AtharTheme.muted)
            }
            .padding(18)
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.plain)
        .atharCard()
    }

    private var trackerCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Text("متابعة صلوات اليوم")
                    .font(AtharFont.title)
                    .foregroundStyle(AtharTheme.navy)
                Spacer()
                Label("سلسلة \(streak) يوم", systemImage: "flame.fill")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.gold)
            }
            ForEach(Self.trackedPrayers, id: \.self) { prayer in
                HStack(spacing: 8) {
                    Text(prayer.arabicName)
                        .font(AtharFont.body)
                        .foregroundStyle(AtharTheme.navy)
                        .frame(width: 64, alignment: .leading)
                    statusChip("في وقتها", status: "onTime", prayer: prayer)
                    statusChip("متأخرة", status: "late", prayer: prayer)
                    statusChip("فاتت", status: "missed", prayer: prayer)
                }
            }
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    private func statusChip(_ title: String, status: String, prayer: Prayer) -> some View {
        let selected = tracker[dayKey(for: now)]?[prayer.rawValue] == status
        return Button {
            setStatus(selected ? nil : status, for: prayer)
        } label: {
            Text(title)
                .font(AtharFont.caption)
                .foregroundStyle(selected ? Color.white : AtharTheme.muted)
                .padding(.horizontal, 10)
                .padding(.vertical, 7)
                .background(selected ? AtharTheme.navy : AtharTheme.lavender.opacity(0.6))
                .clipShape(Capsule())
        }
        .buttonStyle(.plain)
    }

    private var settingsCard: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("الإعدادات")
                .font(AtharFont.title)
                .foregroundStyle(AtharTheme.navy)

            HStack {
                Text("طريقة الحساب")
                    .font(AtharFont.body)
                    .foregroundStyle(AtharTheme.navy)
                Spacer()
                Picker("طريقة الحساب", selection: $methodRaw) {
                    ForEach(CalculationMethod.allCases, id: \.self) { method in
                        Text(method.arabicName).tag(method.rawValue)
                    }
                }
                .pickerStyle(.menu)
                .tint(AtharTheme.navy)
            }

            HStack {
                Text("مذهب العصر")
                    .font(AtharFont.body)
                    .foregroundStyle(AtharTheme.navy)
                Spacer()
                Picker("مذهب العصر", selection: $asrRaw) {
                    ForEach(AsrMadhhab.allCases, id: \.self) { madhhab in
                        Text(madhhab.arabicName).tag(madhhab.rawValue)
                    }
                }
                .pickerStyle(.segmented)
                .frame(maxWidth: 220)
            }

            Toggle(isOn: notificationsBinding) {
                Text("تنبيهات الصلاة")
                    .font(AtharFont.body)
                    .foregroundStyle(AtharTheme.navy)
            }
            .tint(AtharTheme.navy)
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    private var adjustmentsCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("تعديل الدقائق")
                .font(AtharFont.title)
                .foregroundStyle(AtharTheme.navy)
            Text("قدّم أو أخّر كل صلاة بالدقائق حسب مسجدك.")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
            ForEach(Prayer.allCases, id: \.self) { prayer in
                let value = adjustments[prayer] ?? 0
                Stepper(value: adjustmentBinding(for: prayer), in: -30...30) {
                    HStack {
                        Text(prayer.arabicName)
                            .font(AtharFont.body)
                            .foregroundStyle(AtharTheme.navy)
                        Spacer()
                        Text(value == 0 ? "بدون تعديل" : "\(value > 0 ? "+" : "")\(value) د")
                            .font(AtharFont.caption)
                            .foregroundStyle(AtharTheme.muted)
                            .monospacedDigit()
                    }
                }
            }
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    // MARK: - Bindings & actions

    private var notificationsBinding: Binding<Bool> {
        Binding(
            get: { notificationsEnabled },
            set: { enabled in
                notificationsEnabled = enabled
                if enabled {
                    Task {
                        let granted = await NotificationService.shared.requestAuthorization()
                        await MainActor.run {
                            if granted {
                                notice = nil
                                rescheduleNotifications()
                            } else {
                                notificationsEnabled = false
                                notice = "إذن التنبيهات مرفوض. فعّله من إعدادات الجهاز."
                            }
                        }
                    }
                } else {
                    Task { await NotificationService.shared.cancelAll() }
                }
            }
        )
    }

    private func adjustmentBinding(for prayer: Prayer) -> Binding<Int> {
        Binding(
            get: { adjustments[prayer] ?? 0 },
            set: { newValue in
                var updated = adjustments
                if newValue == 0 {
                    updated.removeValue(forKey: prayer)
                } else {
                    updated[prayer] = newValue
                }
                let encoded = Dictionary(uniqueKeysWithValues: updated.map { ($0.key.rawValue, $0.value) })
                adjustmentsData = (try? JSONEncoder().encode(encoded)) ?? Data()
            }
        )
    }

    /// Rolling 10-day schedule (capped at 60 inside the service).
    private func rescheduleNotifications() {
        guard notificationsEnabled else { return }
        let coord = coordinate
        let currentSettings = settings
        let calc = calculator
        Task {
            let days = (0..<10).compactMap { offset -> PrayerDay? in
                guard let date = Calendar.current.date(byAdding: .day, value: offset, to: Date()) else { return nil }
                return calc.prayerDay(for: date, coordinate: coord, settings: currentSettings)
            }
            await NotificationService.shared.schedulePrayerNotifications(days: days)
        }
    }

    // MARK: - Tracker persistence (JSON in UserDefaults)

    private func loadTracker() {
        guard let data = UserDefaults.standard.data(forKey: Self.trackerKey),
              let decoded = try? JSONDecoder().decode([String: [String: String]].self, from: data) else {
            return
        }
        tracker = decoded
    }

    private func setStatus(_ status: String?, for prayer: Prayer) {
        let key = dayKey(for: Date())
        var day = tracker[key] ?? [:]
        if let status {
            day[prayer.rawValue] = status
        } else {
            day.removeValue(forKey: prayer.rawValue)
        }
        tracker[key] = day
        if let data = try? JSONEncoder().encode(tracker) {
            UserDefaults.standard.set(data, forKey: Self.trackerKey)
        }
    }

    // MARK: - Formatting

    private func timeText(_ date: Date) -> String {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "ar")
        formatter.dateFormat = "h:mm a"
        return formatter.string(from: date)
    }

    private func countdownText(to date: Date) -> String {
        let minutes = max(0, Int(date.timeIntervalSince(now) / 60))
        if minutes < 60 { return "\(minutes) دقيقة" }
        let hours = minutes / 60
        let rest = minutes % 60
        return rest == 0 ? "\(hours) ساعة" : "\(hours) ساعة و\(rest) دقيقة"
    }
}
