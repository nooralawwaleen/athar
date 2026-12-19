import SwiftUI

struct WorshipView: View {
    @EnvironmentObject var store: AppStore

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Text("عبادة").font(.largeTitle.weight(.bold)).foregroundColor(Theme.navy)
                wirdSection
                SectionTitle(title: "أدوات العبادة")
                NavigationLink(value: "qibla") {
                    toolRow("القبلة والتسبيح", "٢٦٢° من العين · عدّاد رقمي", "location.north.line.fill")
                }
                NavigationLink(value: "tasbih") {
                    toolRow("المسبحة", "عدّاد ٣٣ · مجموعك \(store.tasbihTotal)", "circle.dotted")
                }
                NavigationLink(value: "journal") {
                    toolRow("دفتر الأدعية", "أدعيتك الخاصة على جهازك فقط", "note.text")
                }
                NavigationLink(value: "ramadan") {
                    toolRow("وضع رمضان", "معاينة يدوية", "moon.stars.fill")
                }
                SectionTitle(title: "الأذكار")
                ForEach(ContentStore.adhkar) { cat in
                    NavigationLink(value: "adhkar:\(cat.id)") {
                        toolRow(cat.title, "\(cat.sub) · \(cat.items.count) ذكر", "sparkles")
                    }
                }
            }
            .padding(20).padding(.bottom, 140).atharColumn()
        }
        .background(Theme.background.ignoresSafeArea())
        .navigationBarHidden(true)
    }

    private var wirdSection: some View {
        let done = wirdTasks.filter { store.wirdIsDone($0.id) }.count
        return VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("وردك اليوم").font(.headline).foregroundColor(Theme.navy)
                Spacer()
                Text("\(done)/\(wirdTasks.count) · سلسلة \(store.streak) يوم")
                    .font(.footnote).foregroundColor(Theme.muted)
            }
            ProgressView(value: Double(done), total: Double(wirdTasks.count))
                .tint(Theme.gold)
            ForEach(wirdTasks, id: \.id) { task in
                Button {
                    store.toggleWird(task.id)
                    Haptics.tap()
                } label: {
                    HStack(spacing: 12) {
                        Image(systemName: store.wirdIsDone(task.id)
                              ? "checkmark.circle.fill" : "circle")
                            .font(.title3)
                            .foregroundColor(store.wirdIsDone(task.id) ? Theme.gold : Theme.muted)
                        Image(systemName: task.symbol).foregroundColor(Theme.periwinkle)
                        Text(task.title).font(.body.weight(.semibold))
                            .foregroundColor(Theme.navy)
                            .strikethrough(store.wirdIsDone(task.id))
                        Spacer()
                    }
                    .frame(minHeight: 48)
                }
                .accessibilityLabel("\(task.title) \(store.wirdIsDone(task.id) ? "منجز" : "غير منجز")")
            }
            heatmap
        }
        .padding(18).atharCard()
    }

    /// Last 35 days commitment heatmap.
    private var heatmap: some View {
        let f = DateFormatter(); f.dateFormat = "yyyy-MM-dd"
        f.locale = Locale(identifier: "en_US_POSIX")
        let days: [Int] = (0..<35).reversed().map { back in
            let day = Calendar.current.date(byAdding: .day, value: -back, to: Date()) ?? Date()
            return (store.wirdDone[f.string(from: day)] ?? []).count
        }
        return VStack(alignment: .leading, spacing: 6) {
            Text("التزامك آخر ٣٥ يومًا").font(.footnote.weight(.bold))
                .foregroundColor(Theme.muted)
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 4), count: 7),
                      spacing: 4) {
                ForEach(Array(days.enumerated()), id: \.offset) { _, count in
                    RoundedRectangle(cornerRadius: 4)
                        .fill(count == 0 ? Theme.lavender
                              : Theme.navy.opacity(0.25 + 0.75 * Double(count) / Double(wirdTasks.count)))
                        .frame(height: 16)
                }
            }
        }
    }

    private func toolRow(_ title: String, _ sub: String, _ icon: String) -> some View {
        HStack(spacing: 14) {
            Image(systemName: icon).foregroundColor(Theme.navy)
                .frame(width: 48, height: 48)
                .background(Theme.lavender).clipShape(Circle())
            VStack(alignment: .leading, spacing: 3) {
                Text(title).font(.headline).foregroundColor(Theme.navy)
                Text(sub).font(.footnote).foregroundColor(Theme.muted)
            }
            Spacer()
            Image(systemName: "chevron.left").foregroundColor(Theme.muted)
        }
        .padding(16).atharCard()
    }
}

struct AdhkarReaderView: View {
    @EnvironmentObject var store: AppStore
    let id: String
    @State private var counts: [String: Int] = [:]
    private var category: AdhkarCategory? { ContentStore.adhkar.first { $0.id == id } }

    var body: some View {
        ScrollView {
            if let category = category {
                VStack(alignment: .leading, spacing: 14) {
                    Text(category.title).font(.title.weight(.bold)).foregroundColor(Theme.navy)
                    Text(category.sub).font(.subheadline).foregroundColor(Theme.muted)
                    ForEach(category.items) { item in
                        adhkarCard(item)
                    }
                    Button {
                        counts = [:]
                        if category.id == "morning" { store.toggleWirdIfNeeded("morning") }
                        if category.id == "evening" { store.toggleWirdIfNeeded("evening") }
                        Haptics.success()
                    } label: {
                        Text("أنهيت الأذكار").font(.headline)
                            .frame(maxWidth: .infinity, minHeight: 54)
                            .background(Theme.navy).foregroundColor(.white)
                            .clipShape(Capsule())
                    }
                }
                .padding(20).atharColumn()
            }
        }
        .background(Theme.background.ignoresSafeArea())
        .navigationTitle("الأذكار")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func adhkarCard(_ item: AdhkarCategory.Item) -> some View {
        let done = counts[item.id] ?? 0
        let complete = done >= item.count
        return VStack(alignment: .leading, spacing: 10) {
            Text(item.text)
                .font(.system(size: 20 * store.fontScale))
                .lineSpacing(9).foregroundColor(Theme.navyDeep)
                .frame(maxWidth: .infinity, alignment: .leading)
            HStack {
                Text(item.source).font(.footnote).foregroundColor(Theme.muted)
                    .lineLimit(2).layoutPriority(0)
                Spacer()
                Button {
                    if !complete {
                        counts[item.id] = done + 1
                        store.tasbihTotal += 1
                        if done + 1 >= item.count { Haptics.success() } else { Haptics.tap() }
                    }
                } label: {
                    Text(complete ? "تم ✓" : "\(done) / \(item.count)")
                        .font(.headline.weight(.bold)).monospacedDigit()
                        .lineLimit(1).fixedSize(horizontal: true, vertical: false)
                        .padding(.horizontal, 20).frame(minWidth: 84, minHeight: 48)
                        .background(complete ? Theme.gold : Theme.navy)
                        .foregroundColor(.white).clipShape(Capsule())
                }
                .layoutPriority(1)
                .accessibilityLabel("عدّ الذكر، \(done) من \(item.count)")
            }
        }
        .padding(18).atharCard()
        .opacity(complete ? 0.75 : 1)
    }
}

struct TasbihView: View {
    @EnvironmentObject var store: AppStore
    @State private var phrase = "سبحان الله"
    @State private var count = 0
    private let phrases = ["سبحان الله", "الحمد لله", "الله أكبر"]

    var body: some View {
        VStack(spacing: 22) {
            Picker("", selection: $phrase) {
                ForEach(phrases, id: \.self) { Text($0).tag($0) }
            }
            .pickerStyle(.segmented)
            .onChange(of: phrase) { _ in count = 0 }
            ZStack {
                Circle().stroke(Theme.lavender, lineWidth: 14)
                Circle()
                    .trim(from: 0, to: CGFloat(count) / 33)
                    .stroke(Theme.navy, style: StrokeStyle(lineWidth: 14, lineCap: .round))
                    .rotationEffect(.degrees(-90))
                VStack(spacing: 4) {
                    Text(phrase).font(.title3.weight(.bold)).foregroundColor(Theme.navy)
                    Text("\(count) / ٣٣").font(.largeTitle.weight(.bold))
                        .foregroundColor(Theme.navy).monospacedDigit()
                }
            }
            .frame(width: 240, height: 240)
            Button {
                count += 1
                store.tasbihTotal += 1
                if count >= 33 { Haptics.success(); count = 0 } else { Haptics.tap() }
            } label: {
                Text("اضغط للعدّ").font(.headline)
                    .frame(maxWidth: .infinity, minHeight: 58)
                    .background(Theme.navy).foregroundColor(.white)
                    .clipShape(Capsule())
            }
            HStack {
                Text("مجموع تسبيحك: \(store.tasbihTotal)")
                    .font(.subheadline).foregroundColor(Theme.muted)
                Spacer()
                Button("تصفير") { count = 0 }
                    .foregroundColor(Theme.navy)
            }
            Spacer()
        }
        .padding(22).atharColumn()
        .background(Theme.background.ignoresSafeArea())
        .navigationTitle("المسبحة")
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct DuaJournalView: View {
    @EnvironmentObject var store: AppStore
    @State private var title = ""
    @State private var text = ""
    @State private var editing: DuaEntry? = nil

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("دفتر الأدعية").font(.title.weight(.bold)).foregroundColor(Theme.navy)
                Text("خاص بك، محفوظ على جهازك فقط ولا يغادره.")
                    .font(.subheadline).foregroundColor(Theme.muted)
                VStack(alignment: .leading, spacing: 10) {
                    TextField("عنوان الدعاء", text: $title)
                        .font(.headline)
                    TextEditor(text: $text)
                        .frame(minHeight: 90)
                        .overlay(alignment: .topLeading) {
                            if text.isEmpty {
                                Text("اكتب دعاءك هنا…").foregroundColor(Theme.muted)
                                    .padding(.top, 8).padding(.leading, 4)
                                    .allowsHitTesting(false)
                            }
                        }
                    Button(editing == nil ? "حفظ الدعاء" : "حفظ التعديل") {
                        guard !text.trimmingCharacters(in: .whitespaces).isEmpty else { return }
                        if var entry = editing,
                           let i = store.duas.firstIndex(where: { $0.id == entry.id }) {
                            entry.title = title; entry.text = text
                            store.duas[i] = entry
                        } else {
                            store.duas.insert(
                                DuaEntry(title: title.isEmpty ? "دعاء" : title, text: text),
                                at: 0)
                        }
                        title = ""; text = ""; editing = nil
                        Haptics.success()
                    }
                    .font(.headline)
                    .frame(maxWidth: .infinity, minHeight: 52)
                    .background(Theme.navy).foregroundColor(.white)
                    .clipShape(Capsule())
                }
                .padding(18).atharCard()

                if store.duas.isEmpty {
                    Text("لا أدعية بعد — اكتب أول دعاء لك أعلاه.")
                        .foregroundColor(Theme.muted)
                        .frame(maxWidth: .infinity).padding(.vertical, 24)
                }
                ForEach(store.duas) { dua in
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Text(dua.title).font(.headline).foregroundColor(Theme.navy)
                            Spacer()
                            Button {
                                editing = dua; title = dua.title; text = dua.text
                            } label: { Image(systemName: "pencil") }
                            .accessibilityLabel("تعديل")
                            Button(role: .destructive) {
                                store.duas.removeAll { $0.id == dua.id }
                            } label: { Image(systemName: "trash") }
                            .accessibilityLabel("حذف")
                        }
                        Text(dua.text).font(.body).lineSpacing(6)
                            .foregroundColor(Theme.navyDeep)
                        Text(dua.date, style: .date)
                            .font(.footnote).foregroundColor(Theme.muted)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(18).atharCard()
                }
            }
            .padding(20).atharColumn()
        }
        .background(Theme.background.ignoresSafeArea())
        .navigationTitle("دفتر الأدعية")
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct RamadanView: View {
    @EnvironmentObject var store: AppStore
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                HStack {
                    Image(systemName: "moon.stars.fill").foregroundColor(Theme.gold)
                    Text("وضع رمضان").font(.title.weight(.bold)).foregroundColor(.white)
                }
                Text("معاينة يدوية لوضع رمضان: عدّاد الإفطار والسحور وورد التراويح يظهران هنا في الشهر الكريم. فعّل المعاينة من ملفي.")
                    .foregroundColor(Theme.lavender).lineSpacing(6)
                let today = PrayerCalculator.day(for: Date())
                ForEach(today.entries.filter { $0.id == "maghrib" || $0.id == "fajr" }) { e in
                    HStack {
                        Text(e.id == "maghrib" ? "الإفطار (المغرب)" : "نهاية السحور (الفجر)")
                            .foregroundColor(.white).font(.headline)
                        Spacer()
                        Text(e.date, style: .time).foregroundColor(Theme.gold)
                            .font(.headline).monospacedDigit()
                    }
                    .padding(16)
                    .background(Color.white.opacity(0.08))
                    .clipShape(RoundedRectangle(cornerRadius: 16))
                }
                Toggle("تفعيل معاينة رمضان", isOn: $store.ramadanPreview)
                    .foregroundColor(.white).tint(Theme.gold)
                    .padding(16)
                    .background(Color.white.opacity(0.08))
                    .clipShape(RoundedRectangle(cornerRadius: 16))
                Spacer()
            }
            .padding(22).atharColumn()
        }
        .background(Theme.navyDeep.ignoresSafeArea())
        .navigationTitle("رمضان")
        .navigationBarTitleDisplayMode(.inline)
    }
}
