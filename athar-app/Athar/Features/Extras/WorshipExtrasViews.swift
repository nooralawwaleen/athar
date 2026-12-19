import SwiftUI

// MARK: - Shared scaffolding (Part C, worship extras)

private struct WorshipXScaffold<Content: View>: View {
    let title: String
    let subtitle: String
    @ViewBuilder var content: Content
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                VStack(alignment: .leading, spacing: 6) {
                    Text(title).font(AtharFont.largeTitle).foregroundStyle(AtharTheme.navy)
                    Text(subtitle).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                }
                content
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 20)
            .padding(.bottom, 120)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .environment(\.layoutDirection, .rightToLeft)
        .navigationTitle(title)
        .navigationBarTitleDisplayMode(.inline)
    }
}

private func worshipXDayKey(_ date: Date = Date()) -> String {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.locale = Locale(identifier: "en_US_POSIX")
    f.dateFormat = "yyyy-MM-dd"
    return f.string(from: date)
}

/// Prayer tracker written by PrayerView: dayKey -> prayerRaw -> onTime/late/missed.
private func worshipXTracker() -> [String: [String: String]] {
    guard let data = UserDefaults.standard.data(forKey: "athar.prayer.tracker.v1"),
          let decoded = try? JSONDecoder().decode([String: [String: String]].self, from: data)
    else { return [:] }
    return decoded
}

private struct WorshipXStat: View {
    let value: String
    let label: String
    let icon: String
    var body: some View {
        VStack(spacing: 6) {
            Image(systemName: icon).font(.system(size: 20)).foregroundStyle(AtharTheme.gold)
            Text(value).font(AtharFont.title).foregroundStyle(AtharTheme.navy).monospacedDigit()
            Text(label).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 16)
        .atharCard()
    }
}

// MARK: - Dua journal (private, on-device only)

private struct WorshipXDuaEntry: Identifiable, Codable, Equatable {
    var id: UUID = UUID()
    var title: String
    var body: String
    var category: String
    var createdAt: Date = Date()
    var answered: Bool = false
}

public struct DuaJournalView: View {
    public init() {}

    @AppStorage("athar.duaJournal.v1") private var storedData = Data()
    @State private var editing: WorshipXDuaEntry?
    @State private var isNew = false
    @State private var search = ""

    private var entries: [WorshipXDuaEntry] {
        (try? JSONDecoder().decode([WorshipXDuaEntry].self, from: storedData)) ?? []
    }
    private var visible: [WorshipXDuaEntry] {
        let sorted = entries.sorted { $0.createdAt > $1.createdAt }
        guard !search.trimmingCharacters(in: .whitespaces).isEmpty else { return sorted }
        return sorted.filter { $0.title.contains(search) || $0.body.contains(search) || $0.category.contains(search) }
    }

    public var body: some View {
        WorshipXScaffold(title: "مفكرة الدعاء",
                         subtitle: "أدعيتك خاصة، محفوظة على جهازك فقط ولا تُرسل لأي خادم.") {
            HStack(spacing: 12) {
                WorshipXStat(value: "\(entries.count)", label: "دعاء محفوظ", icon: "hands.sparkles.fill")
                WorshipXStat(value: "\(entries.filter { $0.answered }.count)", label: "استُجيب بحمد الله", icon: "checkmark.seal.fill")
            }
            Button {
                isNew = true
                editing = WorshipXDuaEntry(title: "", body: "", category: "عام")
            } label: {
                Label("دعاء جديد", systemImage: "plus.circle.fill")
                    .font(AtharFont.headline).foregroundStyle(.white)
                    .frame(maxWidth: .infinity).padding(.vertical, 14)
                    .background(AtharTheme.navy)
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            }
            .buttonStyle(.plain)

            TextField("ابحث في أدعيتك…", text: $search)
                .font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                .padding(14).atharCard()

            if visible.isEmpty {
                Text(entries.isEmpty ? "لا أدعية بعد. اكتب أول دعاء يخطر بقلبك." : "لا نتائج مطابقة لبحثك.")
                    .font(AtharFont.body).foregroundStyle(AtharTheme.muted)
                    .frame(maxWidth: .infinity, alignment: .center).padding(24).atharCard()
            } else {
                ForEach(visible) { entry in
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Text(entry.title.isEmpty ? "دعاء" : entry.title)
                                .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                            Spacer()
                            Text(entry.category).font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                                .padding(.horizontal, 8).padding(.vertical, 3)
                                .background(AtharTheme.lavender.opacity(0.7)).clipShape(Capsule())
                        }
                        Text(entry.body).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                            .fixedSize(horizontal: false, vertical: true)
                        HStack(spacing: 16) {
                            Button {
                                var copy = entry; copy.answered.toggle(); save(copy)
                            } label: {
                                Label(entry.answered ? "استُجيب" : "علّمه مستجابًا",
                                      systemImage: entry.answered ? "checkmark.seal.fill" : "seal")
                                    .font(AtharFont.caption)
                                    .foregroundStyle(entry.answered ? AtharTheme.gold : AtharTheme.muted)
                            }
                            Button { isNew = false; editing = entry } label: {
                                Label("تعديل", systemImage: "pencil").font(AtharFont.caption)
                                    .foregroundStyle(AtharTheme.muted)
                            }
                            Spacer()
                            Button(role: .destructive) { delete(entry) } label: {
                                Label("حذف", systemImage: "trash").font(AtharFont.caption)
                            }
                        }
                        .buttonStyle(.plain)
                    }
                    .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()
                }
            }
        }
        .sheet(item: $editing) { entry in
            WorshipXDuaEditor(entry: entry, isNew: isNew) { saved in save(saved) }
        }
    }

    private func persist(_ list: [WorshipXDuaEntry]) {
        if let data = try? JSONEncoder().encode(list) { storedData = data }
    }
    private func save(_ entry: WorshipXDuaEntry) {
        var list = entries
        if let index = list.firstIndex(where: { $0.id == entry.id }) { list[index] = entry }
        else { list.append(entry) }
        persist(list)
    }
    private func delete(_ entry: WorshipXDuaEntry) {
        persist(entries.filter { $0.id != entry.id })
    }
}

private struct WorshipXDuaEditor: View {
    @Environment(\.dismiss) private var dismiss
    @State var entry: WorshipXDuaEntry
    let isNew: Bool
    let onSave: (WorshipXDuaEntry) -> Void
    private let categories = ["عام", "لنفسي", "لأهلي", "رزق", "شفاء", "هداية", "آخرة"]

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    TextField("عنوان الدعاء", text: $entry.title)
                        .font(AtharFont.headline).padding(14).atharCard()
                    Picker("التصنيف", selection: $entry.category) {
                        ForEach(categories, id: \.self) { Text($0).tag($0) }
                    }
                    .pickerStyle(.menu).tint(AtharTheme.navy).padding(10).atharCard()
                    TextEditor(text: $entry.body)
                        .font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                        .frame(minHeight: 180).padding(10).atharCard()
                        .overlay(alignment: .topLeading) {
                            if entry.body.isEmpty {
                                Text("اكتب دعاءك هنا…").font(AtharFont.body)
                                    .foregroundStyle(AtharTheme.muted)
                                    .padding(.horizontal, 16).padding(.top, 18)
                                    .allowsHitTesting(false)
                            }
                        }
                    Toggle("استُجيب هذا الدعاء", isOn: $entry.answered)
                        .font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                        .tint(AtharTheme.gold).padding(14).atharCard()
                }
                .padding(AtharTheme.pagePadding)
            }
            .background(AtharTheme.background.ignoresSafeArea())
            .environment(\.layoutDirection, .rightToLeft)
            .navigationTitle(isNew ? "دعاء جديد" : "تعديل الدعاء")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("إلغاء") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("حفظ") { onSave(entry); dismiss() }
                        .disabled(entry.body.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
            }
        }
    }
}

// MARK: - Commitment heatmap

public struct CommitmentHeatmapView: View {
    public init() {}

    /// Own key: dayKey -> score (0...6). Seeded once from existing keys.
    @AppStorage("athar.commitment.days.v1") private var storedData = Data()
    @State private var selectedKey: String?

    private var scores: [String: Int] {
        (try? JSONDecoder().decode([String: Int].self, from: storedData)) ?? [:]
    }

    public var body: some View {
        WorshipXScaffold(title: "خريطة الالتزام",
                         subtitle: "كل مربع يوم من سنتك؛ كلما غمق اللون زاد وردك وصلاتك المسجلة.") {
            HStack(spacing: 12) {
                WorshipXStat(value: "\(scores.values.filter { $0 > 0 }.count)", label: "يوم نشط", icon: "calendar")
                WorshipXStat(value: "\(streak)", label: "سلسلة حالية (يوم)", icon: "flame.fill")
                WorshipXStat(value: "\(scores.values.reduce(0, +))", label: "نقطة ورد", icon: "sparkles")
            }

            VStack(alignment: .leading, spacing: 12) {
                Text("سنة \(String(Calendar.current.component(.year, from: Date())))")
                    .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(alignment: .top, spacing: 3) {
                        ForEach(weeks, id: \.self) { week in
                            VStack(spacing: 3) {
                                ForEach(0..<7, id: \.self) { row in
                                    cell(week: week, row: row)
                                }
                            }
                        }
                    }
                    .padding(.vertical, 4)
                }
                HStack(spacing: 6) {
                    Text("أقل").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    ForEach(0...5, id: \.self) { level in
                        RoundedRectangle(cornerRadius: 3).fill(color(level: level))
                            .frame(width: 14, height: 14)
                    }
                    Text("أكثر").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                }
                if let selectedKey {
                    Text("\(selectedKey): \(scores[selectedKey] ?? 0) من الورد")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.navy)
                }
            }
            .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()

            Button {
                toggleToday()
            } label: {
                Label((scores[worshipXDayKey()] ?? 0) > 0 ? "ألغِ تسجيل ورد اليوم اليدوي" : "سجّل أني أكملت ورد اليوم",
                      systemImage: "checkmark.circle.fill")
                    .font(AtharFont.headline).foregroundStyle(.white)
                    .frame(maxWidth: .infinity).padding(.vertical, 14)
                    .background(AtharTheme.navy)
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            }
            .buttonStyle(.plain)
            Text("تُبنى الخريطة من متابعة الصلاة والورد والأذكار والمسبحة المحفوظة على جهازك.")
                .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
        }
        .onAppear { seedIfNeeded() }
    }

    private var yearStart: Date {
        let cal = Calendar.current
        return cal.date(from: cal.dateComponents([.year], from: Date())) ?? Date()
    }
    private var weeks: [Int] { Array(0..<53) }

    private func date(week: Int, row: Int) -> Date? {
        let cal = Calendar.current
        // Align first column to the Sunday on/before Jan 1.
        let weekday = cal.component(.weekday, from: yearStart) // 1 = Sunday
        guard let first = cal.date(byAdding: .day, value: -(weekday - 1), to: yearStart) else { return nil }
        return cal.date(byAdding: .day, value: week * 7 + row, to: first)
    }

    @ViewBuilder
    private func cell(week: Int, row: Int) -> some View {
        if let date = date(week: week, row: row),
           Calendar.current.component(.year, from: date) == Calendar.current.component(.year, from: Date()),
           date <= Date() {
            let key = worshipXDayKey(date)
            RoundedRectangle(cornerRadius: 3)
                .fill(color(level: min(5, scores[key] ?? 0)))
                .frame(width: 14, height: 14)
                .overlay {
                    if selectedKey == key {
                        RoundedRectangle(cornerRadius: 3).stroke(AtharTheme.gold, lineWidth: 2)
                    }
                }
                .onTapGesture { selectedKey = key }
                .accessibilityLabel("\(key)، \(scores[key] ?? 0)")
        } else {
            Color.clear.frame(width: 14, height: 14)
        }
    }

    private func color(level: Int) -> Color {
        switch level {
        case 0: return AtharTheme.lavender.opacity(0.55)
        case 1: return AtharTheme.periwinkle.opacity(0.45)
        case 2: return AtharTheme.periwinkle.opacity(0.75)
        case 3: return AtharTheme.navy.opacity(0.55)
        case 4: return AtharTheme.navy.opacity(0.8)
        default: return AtharTheme.gold
        }
    }

    private var streak: Int {
        var count = 0
        var day = Date()
        if (scores[worshipXDayKey(day)] ?? 0) == 0 {
            guard let yesterday = Calendar.current.date(byAdding: .day, value: -1, to: day) else { return 0 }
            day = yesterday
        }
        while (scores[worshipXDayKey(day)] ?? 0) > 0 {
            count += 1
            guard let previous = Calendar.current.date(byAdding: .day, value: -1, to: day) else { break }
            day = previous
        }
        return count
    }

    private func persist(_ dict: [String: Int]) {
        if let data = try? JSONEncoder().encode(dict) { storedData = data }
    }

    private func toggleToday() {
        var dict = scores
        let key = worshipXDayKey()
        dict[key] = (dict[key] ?? 0) > 0 ? 0 : max(1, dict[key] ?? 0)
        persist(dict)
        selectedKey = key
    }

    /// One-time seed from keys the app already writes; never overwrites own data.
    private func seedIfNeeded() {
        guard storedData.isEmpty else { return }
        var dict: [String: Int] = [:]
        for (day, prayers) in worshipXTracker() {
            let prayed = prayers.values.filter { $0 == "onTime" || $0 == "late" }.count
            if prayed > 0 { dict[day] = max(dict[day] ?? 0, prayed) }
        }
        let defaults = UserDefaults.standard
        if let wirdDate = defaults.string(forKey: "wird.date"), !wirdDate.isEmpty {
            let done = (defaults.string(forKey: "wird.done") ?? "")
                .split(separator: ",").filter { !$0.isEmpty }.count
            if done > 0 { dict[wirdDate] = max(dict[wirdDate] ?? 0, done) }
        }
        for key in ["azkar.morning.completedDate", "azkar.evening.completedDate"] {
            if let day = defaults.string(forKey: key), !day.isEmpty {
                dict[day] = (dict[day] ?? 0) + 1
            }
        }
        if let raw = defaults.string(forKey: "tasbih.history"),
           let history = try? JSONDecoder().decode([String: Int].self, from: Data(raw.utf8)) {
            for (day, total) in history where total > 0 {
                dict[day] = max(dict[day] ?? 0, 1)
            }
        }
        persist(dict)
    }
}

// MARK: - Year harvest

public struct YearHarvestView: View {
    public init() {}

    public var body: some View {
        let tracker = worshipXTracker()
        var prayed = 0
        var onTime = 0
        for day in tracker.values {
            for status in day.values {
                if status == "onTime" { prayed += 1; onTime += 1 }
                else if status == "late" { prayed += 1 }
            }
        }
        let completeDays = tracker.values.filter { day in
            ["fajr", "dhuhr", "asr", "maghrib", "isha"].allSatisfy {
                day[$0] == "onTime" || day[$0] == "late"
            }
        }.count
        let tasbihTotal = worshipXTasbihTotal()
        let dua = worshipXDuaCounts()
        let qadaRemaining = worshipXQadaTotal()
        let year = Calendar.current.component(.year, from: Date())
        let summary = "حصاد عامي \(year) مع أَثَر: \(prayed) صلاة مسجلة، \(completeDays) يوم مكتمل الصلوات، \(tasbihTotal) تسبيحة. اللهم تقبّل."

        return WorshipXScaffold(title: "حصاد العام",
                                subtitle: "ملخص ما سجلته على جهازك هذا العام — للشكر والمحاسبة، لا للمباهاة.") {
            HStack(spacing: 12) {
                WorshipXStat(value: "\(prayed)", label: "صلاة مسجلة", icon: "clock.fill")
                WorshipXStat(value: "\(onTime)", label: "في وقتها", icon: "checkmark.circle.fill")
            }
            HStack(spacing: 12) {
                WorshipXStat(value: "\(completeDays)", label: "يوم بخمس صلوات", icon: "calendar.badge.checkmark")
                WorshipXStat(value: "\(tasbihTotal)", label: "تسبيحة", icon: "circle.dotted")
            }
            HStack(spacing: 12) {
                WorshipXStat(value: "\(dua.total)", label: "دعاء في المفكرة", icon: "hands.sparkles.fill")
                WorshipXStat(value: "\(dua.answered)", label: "دعاء مستجاب", icon: "checkmark.seal.fill")
            }
            VStack(alignment: .leading, spacing: 8) {
                Text("قضاء متبقٍّ مسجل: \(qadaRemaining) صلاة")
                    .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                Text("أرقامك من سجلات جهازك فقط؛ ما لم تسجّله لا يظهر هنا، والله يعلم ما في القلوب.")
                    .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
            }
            .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()

            ShareLink(item: summary) {
                Label("شارك ملخص حصادك", systemImage: "square.and.arrow.up")
                    .font(AtharFont.headline).foregroundStyle(.white)
                    .frame(maxWidth: .infinity).padding(.vertical, 14)
                    .background(AtharTheme.navy)
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            }
        }
    }
}

private func worshipXTasbihTotal() -> Int {
    guard let raw = UserDefaults.standard.string(forKey: "tasbih.history"),
          let history = try? JSONDecoder().decode([String: Int].self, from: Data(raw.utf8))
    else { return 0 }
    return history.values.reduce(0, +)
}

private func worshipXDuaCounts() -> (total: Int, answered: Int) {
    guard let data = UserDefaults.standard.data(forKey: "athar.duaJournal.v1"),
          let entries = try? JSONDecoder().decode([WorshipXDuaEntry].self, from: data)
    else { return (0, 0) }
    return (entries.count, entries.filter { $0.answered }.count)
}

private func worshipXQadaTotal() -> Int {
    guard let data = UserDefaults.standard.data(forKey: "athar.qada.v1"),
          let counts = try? JSONDecoder().decode([String: Int].self, from: data)
    else { return 0 }
    return counts.values.reduce(0, +)
}

// MARK: - Family wird (local only)

private struct WorshipXFamilyMember: Identifiable, Codable, Equatable {
    var id: UUID = UUID()
    var name: String
    /// dayKey -> completed item ids that day.
    var doneByDay: [String: [String]] = [:]
}

public struct FamilyWirdView: View {
    public init() {}

    @AppStorage("athar.familyWird.v1") private var storedData = Data()
    @State private var newName = ""
    private let items: [(id: String, title: String, icon: String)] = [
        ("fajr", "الفجر", "sunrise.fill"),
        ("morning", "أذكار الصباح", "sun.max.fill"),
        ("quran", "ورد القرآن", "book.fill"),
        ("evening", "أذكار المساء", "sunset.fill"),
        ("witr", "الوتر", "moon.stars.fill"),
    ]

    private var members: [WorshipXFamilyMember] {
        (try? JSONDecoder().decode([WorshipXFamilyMember].self, from: storedData)) ?? []
    }

    public var body: some View {
        WorshipXScaffold(title: "ورد العائلة",
                         subtitle: "تابع ورد أهلك على هذا الجهاز. المزامنة بين أجهزة العائلة تحتاج خادمًا ولم تُفعّل بعد.") {
            HStack(spacing: 10) {
                TextField("اسم فرد من العائلة", text: $newName)
                    .font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                    .padding(14).atharCard()
                Button {
                    addMember()
                } label: {
                    Image(systemName: "person.badge.plus")
                        .font(.system(size: 20)).foregroundStyle(.white)
                        .frame(width: 52, height: 52)
                        .background(AtharTheme.navy)
                        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                .buttonStyle(.plain)
                .disabled(newName.trimmingCharacters(in: .whitespaces).isEmpty)
            }

            if members.isEmpty {
                Text("أضف أول فرد لتبدأ متابعة ورد العائلة اليوم.")
                    .font(AtharFont.body).foregroundStyle(AtharTheme.muted)
                    .frame(maxWidth: .infinity, alignment: .center).padding(24).atharCard()
            } else {
                ForEach(members) { member in
                    memberCard(member)
                }
            }
            Label("هذه القائمة محلية على جهازك؛ لا يراها أفراد عائلتك على أجهزتهم حتى تتوفر مزامنة عبر خادم.",
                  systemImage: "iphone")
                .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
        }
    }

    private func memberCard(_ member: WorshipXFamilyMember) -> some View {
        let today = Set(member.doneByDay[worshipXDayKey()] ?? [])
        return VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(member.name).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                Spacer()
                Text("\(today.count)/\(items.count)")
                    .font(AtharFont.caption).foregroundStyle(AtharTheme.gold).monospacedDigit()
                Button(role: .destructive) { remove(member) } label: {
                    Image(systemName: "trash").font(.system(size: 14))
                }
                .buttonStyle(.plain)
            }
            ProgressView(value: Double(today.count), total: Double(items.count))
                .tint(AtharTheme.gold)
            ForEach(Array(items.enumerated()), id: \.offset) { _, item in
                Button {
                    toggle(item.id, for: member)
                } label: {
                    HStack(spacing: 10) {
                        Image(systemName: today.contains(item.id) ? "checkmark.circle.fill" : "circle")
                            .foregroundStyle(today.contains(item.id) ? AtharTheme.gold : AtharTheme.muted)
                        Image(systemName: item.icon).foregroundStyle(AtharTheme.navy)
                            .frame(width: 24)
                        Text(item.title).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                        Spacer()
                    }
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
            }
        }
        .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()
    }

    private func persist(_ list: [WorshipXFamilyMember]) {
        if let data = try? JSONEncoder().encode(list) { storedData = data }
    }
    private func addMember() {
        let name = newName.trimmingCharacters(in: .whitespaces)
        guard !name.isEmpty else { return }
        persist(members + [WorshipXFamilyMember(name: name)])
        newName = ""
    }
    private func remove(_ member: WorshipXFamilyMember) {
        persist(members.filter { $0.id != member.id })
    }
    private func toggle(_ itemID: String, for member: WorshipXFamilyMember) {
        var list = members
        guard let index = list.firstIndex(where: { $0.id == member.id }) else { return }
        let key = worshipXDayKey()
        var done = Set(list[index].doneByDay[key] ?? [])
        if done.contains(itemID) { done.remove(itemID) } else { done.insert(itemID) }
        list[index].doneByDay[key] = Array(done).sorted()
        persist(list)
    }
}

// MARK: - Qada tracker

public struct QadaTrackerView: View {
    public init() {}

    @AppStorage("athar.qada.v1") private var storedData = Data()
    @State private var confirmReset = false
    private let prayers: [(id: String, name: String)] = [
        ("fajr", "الفجر"), ("dhuhr", "الظهر"), ("asr", "العصر"),
        ("maghrib", "المغرب"), ("isha", "العشاء"),
    ]

    private var counts: [String: Int] {
        (try? JSONDecoder().decode([String: Int].self, from: storedData)) ?? [:]
    }
    private var total: Int { prayers.reduce(0) { $0 + (counts[$1.id] ?? 0) } }

    public var body: some View {
        WorshipXScaffold(title: "قضاء الصلوات",
                         subtitle: "عدّاد خاص على جهازك لما فاتك من الصلوات، لتقضيه على مهل.") {
            WorshipXStat(value: "\(total)", label: "صلاة قضاء متبقية مسجلة", icon: "clock.arrow.circlepath")
            VStack(spacing: 0) {
                ForEach(Array(prayers.enumerated()), id: \.offset) { index, prayer in
                    HStack(spacing: 12) {
                        Text(prayer.name).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                            .frame(width: 70, alignment: .leading)
                        Spacer()
                        counterButton(icon: "minus", prayer: prayer.id, delta: -1)
                        Text("\(counts[prayer.id] ?? 0)")
                            .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                            .monospacedDigit().frame(minWidth: 44)
                        counterButton(icon: "plus", prayer: prayer.id, delta: 1)
                    }
                    .padding(.horizontal, 18).padding(.vertical, 12)
                    if index < prayers.count - 1 { Divider().padding(.horizontal, 18) }
                }
            }
            .atharCard()

            HStack(spacing: 12) {
                Button { addDay() } label: {
                    Label("أضف يومًا كاملًا", systemImage: "calendar.badge.plus")
                        .font(AtharFont.headline).foregroundStyle(.white)
                        .frame(maxWidth: .infinity).padding(.vertical, 14)
                        .background(AtharTheme.navy)
                        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                Button(role: .destructive) { confirmReset = true } label: {
                    Label("تصفير", systemImage: "arrow.counterclockwise")
                        .font(AtharFont.headline)
                        .frame(maxWidth: .infinity).padding(.vertical, 14)
                        .background(AtharTheme.lavender.opacity(0.7))
                        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
            }
            .buttonStyle(.plain)
            Text("زر الناقص يعني أنك قضيت صلاة. أحكام القضاء وترتيبه تختلف باختلاف المذاهب؛ راجع عالمًا تثق به لحالتك.")
                .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
        }
        .confirmationDialog("تصفير عدّاد القضاء كله؟", isPresented: $confirmReset, titleVisibility: .visible) {
            Button("تصفير", role: .destructive) { persist([:]) }
            Button("إلغاء", role: .cancel) {}
        }
    }

    private func counterButton(icon: String, prayer: String, delta: Int) -> some View {
        Button {
            var dict = counts
            dict[prayer] = max(0, (dict[prayer] ?? 0) + delta)
            persist(dict)
        } label: {
            Image(systemName: icon)
                .font(.system(size: 15, weight: .bold)).foregroundStyle(AtharTheme.navy)
                .frame(width: 38, height: 38)
                .background(AtharTheme.lavender.opacity(0.7)).clipShape(Circle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(delta > 0 ? "زيادة" : "قضيت واحدة")
    }

    private func addDay() {
        var dict = counts
        for prayer in prayers { dict[prayer.id] = (dict[prayer.id] ?? 0) + 1 }
        persist(dict)
    }
    private func persist(_ dict: [String: Int]) {
        if let data = try? JSONEncoder().encode(dict) { storedData = data }
    }
}

// MARK: - Travel mode

public struct TravelModeView: View {
    public init() {}

    @AppStorage("athar.travel.mode") private var travelMode = false
    @AppStorage("athar.travel.destination") private var destination = ""

    public var body: some View {
        WorshipXScaffold(title: "وضع السفر",
                         subtitle: "تذكير بأحكام القصر والجمع، وحفظ حالة سفرك على الجهاز.") {
            VStack(alignment: .leading, spacing: 14) {
                Toggle(isOn: $travelMode) {
                    VStack(alignment: .leading, spacing: 3) {
                        Text("أنا مسافر الآن").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                        Text(travelMode ? "وضع السفر مفعّل" : "وضع السفر غير مفعّل")
                            .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    }
                }
                .tint(AtharTheme.gold)
                TextField("وجهة السفر (اختياري)", text: $destination)
                    .font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                    .padding(12)
                    .background(AtharTheme.lavender.opacity(0.5))
                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()

            infoCard(title: "القصر", icon: "arrow.down.right.and.arrow.up.left", lines: [
                "الظهر والعصر والعشاء تُصلّى ركعتين في السفر.",
                "الفجر ركعتان والمغرب ثلاث كما هي، لا قصر فيهما.",
                "قال تعالى: ﴿وَإِذَا ضَرَبْتُمْ فِي الْأَرْضِ فَلَيْسَ عَلَيْكُمْ جُنَاحٌ أَنْ تَقْصُرُوا مِنَ الصَّلَاةِ﴾ [النساء: 101].",
            ])
            infoCard(title: "الجمع", icon: "rectangle.on.rectangle", lines: [
                "يجوز عند جمهور العلماء جمع الظهر مع العصر، والمغرب مع العشاء، تقديمًا أو تأخيرًا في السفر.",
                "لا جمع مع الفجر، ولا تُجمع العصر مع المغرب.",
            ])
            infoCard(title: "تنبيه", icon: "info.circle.fill", lines: [
                "مسافة السفر ومدة الإقامة التي ينقطع بها حكم السفر محل خلاف بين المذاهب.",
                "هذه الصفحة تذكير عام وليست فتوى؛ اسأل عالمًا تثق به عن حالتك، وحدّث موقعك في صفحة الصلاة لمواقيت وجهتك.",
            ])
        }
    }

    private func infoCard(title: String, icon: String, lines: [String]) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Label(title, systemImage: icon)
                .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
            ForEach(lines, id: \.self) { line in
                Text(line).font(AtharFont.body).foregroundStyle(AtharTheme.muted)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()
    }
}

// MARK: - Occasions

public struct OccasionsView: View {
    public init() {}

    @AppStorage("athar.occasions.takbirCount") private var takbirCount = 0
    @AppStorage("athar.occasions.takbirDate") private var takbirDate = ""

    public var body: some View {
        WorshipXScaffold(title: "المناسبات والأدعية",
                         subtitle: "أذكار وأدعية موثقة المصدر لأيام ومناسبات العام.") {
            section(title: "الجمعة وسورة الكهف", icon: "sun.max.fill", items: [
                ("قراءة سورة الكهف يوم الجمعة", "«من قرأ سورة الكهف في يوم الجمعة أضاء له من النور ما بين الجمعتين»", "رواه الحاكم والبيهقي، وصححه الألباني"),
                ("الإكثار من الصلاة على النبي ﷺ", "«أكثروا الصلاة عليّ يوم الجمعة وليلة الجمعة»", "رواه البيهقي، وحسّنه الألباني"),
            ])
            section(title: "ليالي العشر وليلة القدر", icon: "moon.stars.fill", items: [
                ("دعاء ليلة القدر", "«اللهم إنك عفوٌّ تحب العفو فاعفُ عني»", "رواه الترمذي وابن ماجه، وصححه الألباني"),
                ("تحرّيها في الوتر", "«تحرّوا ليلة القدر في الوتر من العشر الأواخر من رمضان»", "متفق عليه"),
            ])
            section(title: "يوم عرفة وعاشوراء", icon: "calendar", items: [
                ("خير الدعاء يوم عرفة", "«خير الدعاء دعاء يوم عرفة، وخير ما قلت أنا والنبيون من قبلي: لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير»", "رواه الترمذي، وحسّنه الألباني"),
                ("صوم عرفة", "«صيام يوم عرفة أحتسب على الله أن يكفّر السنة التي قبله والسنة التي بعده»", "رواه مسلم"),
                ("صوم عاشوراء", "«صيام يوم عاشوراء أحتسب على الله أن يكفّر السنة التي قبله»", "رواه مسلم"),
            ])

            takbirCard

            section(title: "أدعية الجنازة", icon: "leaf.fill", items: [
                ("الدعاء للميت", "«اللهم اغفر له وارحمه، وعافه واعف عنه، وأكرم نزله، ووسّع مدخله، واغسله بالماء والثلج والبرد، ونقّه من الخطايا كما نقّيت الثوب الأبيض من الدنس»", "رواه مسلم"),
                ("الدعاء للميت أيضًا", "«اللهم اغفر لحيّنا وميّتنا، وشاهدنا وغائبنا، وصغيرنا وكبيرنا، وذكرنا وأنثانا»", "رواه أبو داود والترمذي، وصححه الألباني"),
            ])
            section(title: "الرقية الشرعية", icon: "shield.fill", items: [
                ("الفاتحة والمعوذات", "اقرأ الفاتحة وآية الكرسي [البقرة: 255] والإخلاص والفلق والناس، وانفث في يديك وامسح جسدك.", "من هدي النبي ﷺ، متفق عليه في المعوذات"),
                ("دعاء الرقية", "«اللهم ربّ الناس، أذهب الباس، اشفِ أنت الشافي، لا شفاء إلا شفاؤك، شفاءً لا يغادر سقمًا»", "متفق عليه"),
                ("بسم الله أرقيك", "«بسم الله أرقيك، من كل شيء يؤذيك، من شر كل نفس أو عين حاسد، الله يشفيك، بسم الله أرقيك»", "رواه مسلم"),
            ])
        }
    }

    private var takbirCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Label("تكبيرات العيد", systemImage: "sparkles")
                .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
            Text("الله أكبر، الله أكبر، لا إله إلا الله، والله أكبر، الله أكبر، ولله الحمد")
                .font(AtharFont.body).foregroundStyle(AtharTheme.muted)
                .fixedSize(horizontal: false, vertical: true)
            HStack(spacing: 12) {
                Button {
                    if takbirDate != worshipXDayKey() { takbirDate = worshipXDayKey(); takbirCount = 0 }
                    takbirCount += 1
                } label: {
                    Text("الله أكبر • \(takbirCount)")
                        .font(AtharFont.headline).foregroundStyle(.white)
                        .frame(maxWidth: .infinity).padding(.vertical, 14)
                        .background(AtharTheme.navy)
                        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                        .monospacedDigit()
                }
                Button(role: .destructive) { takbirCount = 0 } label: {
                    Image(systemName: "arrow.counterclockwise")
                        .font(.system(size: 17, weight: .bold))
                        .frame(width: 52, height: 52)
                        .background(AtharTheme.lavender.opacity(0.7))
                        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
            }
            .buttonStyle(.plain)
        }
        .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()
    }

    private func section(title: String, icon: String,
                         items: [(title: String, text: String, source: String)]) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            DisclosureGroup {
                VStack(alignment: .leading, spacing: 14) {
                    ForEach(Array(items.enumerated()), id: \.offset) { _, item in
                        VStack(alignment: .leading, spacing: 4) {
                            Text(item.title).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                            Text(item.text).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                                .fixedSize(horizontal: false, vertical: true)
                            Text(item.source).font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                        }
                    }
                }
                .padding(.top, 10)
            } label: {
                Label(title, systemImage: icon)
                    .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
            }
            .tint(AtharTheme.gold)
        }
        .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()
    }
}
