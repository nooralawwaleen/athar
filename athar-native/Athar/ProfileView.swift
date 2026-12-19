import SwiftUI

struct ProfileView: View {
    @EnvironmentObject var store: AppStore
    @State private var editingName = false
    @State private var nameDraft = ""

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                header
                statsRow
                SectionTitle(title: "الإعدادات")
                settingsCard
                NavigationLink(value: "harvest") {
                    rowLabel("حصاد السنة", "ملخص التزامك ودروسك", "chart.bar.fill")
                }
                shareCard
                Text("أَثَر · تطبيق مستقل عن الموقع · القرية والألعاب على الموقع فقط")
                    .font(.footnote).foregroundColor(Theme.muted)
                    .frame(maxWidth: .infinity, alignment: .center)
            }
            .padding(20).padding(.bottom, 140).atharColumn()
        }
        .background(Theme.background.ignoresSafeArea())
        .navigationBarHidden(true)
        .alert("اسمك", isPresented: $editingName) {
            TextField("الاسم", text: $nameDraft)
            Button("حفظ") {
                if !nameDraft.trimmingCharacters(in: .whitespaces).isEmpty {
                    store.userName = nameDraft
                }
            }
            Button("إلغاء", role: .cancel) {}
        }
    }

    private var header: some View {
        HStack(spacing: 16) {
            NavigationLink(value: "characters") {
                Image("Char-\(store.characterID)")
                    .resizable().scaledToFill()
                    .frame(width: 84, height: 84)
                    .clipShape(Circle())
                    .overlay(Circle().stroke(Theme.gold, lineWidth: 2))
            }
            .accessibilityLabel("اختيار الشخصية")
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 8) {
                    Text(store.userName).font(.title2.weight(.bold))
                        .foregroundColor(Theme.navy)
                    Button {
                        nameDraft = store.userName
                        editingName = true
                    } label: {
                        Image(systemName: "pencil.circle.fill")
                            .foregroundColor(Theme.periwinkle)
                    }
                    .accessibilityLabel("تعديل الاسم")
                }
                Text(characterNames.first { $0.id == store.characterID }?.name ?? "")
                    .font(.subheadline).foregroundColor(Theme.muted)
                Text("اضغط الصورة لتغيير الشخصية")
                    .font(.footnote).foregroundColor(Theme.muted)
            }
            Spacer()
        }
        .padding(18).atharCard()
    }

    private var statsRow: some View {
        HStack(spacing: 12) {
            statCard("\(store.streak)", "يوم سلسلة")
            statCard("\(store.doneLessons.count)", "درس مكتمل")
            statCard("\(store.tasbihTotal)", "تسبيحة")
            statCard("\(store.mushafPage)", "صفحة المصحف")
        }
    }
    private func statCard(_ value: String, _ label: String) -> some View {
        VStack(spacing: 4) {
            Text(value).font(.title3.weight(.bold)).foregroundColor(Theme.navy)
                .monospacedDigit()
            Text(label).font(.caption).foregroundColor(Theme.muted)
        }
        .frame(maxWidth: .infinity).padding(.vertical, 14).atharCard()
    }

    private var settingsCard: some View {
        VStack(spacing: 0) {
            HStack {
                Label("كمية الزجاج", systemImage: "square.on.square")
                    .foregroundColor(Theme.navy)
                Spacer()
                Picker("", selection: $store.glass) {
                    Text("خفيف").tag("خفيف")
                    Text("متوسط").tag("متوسط")
                    Text("قوي").tag("قوي")
                }
                .pickerStyle(.segmented).frame(width: 190)
            }
            .frame(minHeight: 54)
            Divider()
            HStack {
                Label("حجم الخط", systemImage: "textformat.size")
                    .foregroundColor(Theme.navy)
                Spacer()
                Slider(value: $store.fontScale, in: 0.85...1.35)
                    .frame(width: 150).tint(Theme.navy)
            }
            .frame(minHeight: 54)
            Divider()
            Toggle(isOn: Binding(
                get: { store.notificationsOn },
                set: { on in
                    store.notificationsOn = on
                    if on {
                        PrayerNotifications.requestAndSchedule { granted in
                            store.notificationsOn = granted
                        }
                    } else {
                        PrayerNotifications.cancelAll()
                    }
                }
            )) {
                Label("تنبيهات الصلاة", systemImage: "bell.fill")
                    .foregroundColor(Theme.navy)
            }
            .tint(Theme.navy).frame(minHeight: 54)
            Divider()
            Toggle(isOn: $store.translationOn) {
                Label("ترجمة القرآن (اختيارية)", systemImage: "character.book.closed")
                    .foregroundColor(Theme.navy)
            }
            .tint(Theme.navy).frame(minHeight: 54)
            Divider()
            Toggle(isOn: $store.tafsirOn) {
                Label("التفسير (اختياري)", systemImage: "text.book.closed")
                    .foregroundColor(Theme.navy)
            }
            .tint(Theme.navy).frame(minHeight: 54)
            Divider()
            Toggle(isOn: $store.ramadanPreview) {
                Label("معاينة وضع رمضان", systemImage: "moon.stars")
                    .foregroundColor(Theme.navy)
            }
            .tint(Theme.navy).frame(minHeight: 54)
            Divider()
            HStack {
                Label("القارئ (المرتل)", systemImage: "waveform")
                    .foregroundColor(Theme.navy)
                Spacer()
                Picker("", selection: $store.reciterID) {
                    ForEach(reciters, id: \.id) { Text($0.name).tag($0.id) }
                }
                .pickerStyle(.menu).tint(Theme.navy)
            }
            .frame(minHeight: 54)
        }
        .padding(.horizontal, 18).padding(.vertical, 6).atharCard()
    }

    private var shareCard: some View {
        let text = "وردي اليوم في أَثَر: سلسلة \(store.streak) يوم، "
            + "\(store.doneLessons.count) درس مكتمل، وصفحة \(store.mushafPage) من المصحف 🌙"
        return ShareLink(item: text) {
            rowLabel("شارك تقدمك", "بطاقة مشاركة بهوية أَثَر", "square.and.arrow.up")
        }
    }

    private func rowLabel(_ title: String, _ sub: String, _ icon: String) -> some View {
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

struct CharacterPickerView: View {
    @EnvironmentObject var store: AppStore
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        ScrollView {
            // Adaptive: 3 columns on iPhone, more on iPad.
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 110), spacing: 16)], spacing: 16) {
                ForEach(characterNames, id: \.id) { character in
                    Button {
                        store.characterID = character.id
                        Haptics.success()
                        dismiss()
                    } label: {
                        VStack(spacing: 8) {
                            Image("Char-\(character.id)")
                                .resizable().scaledToFill()
                                .frame(width: 92, height: 120)
                                .clipShape(RoundedRectangle(cornerRadius: 46))
                                .overlay(
                                    RoundedRectangle(cornerRadius: 46)
                                        .stroke(store.characterID == character.id
                                                ? Theme.gold : Color.clear, lineWidth: 3))
                            Text(character.name).font(.subheadline.weight(.semibold))
                                .foregroundColor(Theme.navy)
                        }
                    }
                    .accessibilityLabel(character.name)
                }
            }
            .padding(20).atharColumn()
        }
        .background(Theme.background.ignoresSafeArea())
        .navigationTitle("اختر شخصيتك")
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct HarvestView: View {
    @EnvironmentObject var store: AppStore
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("حصادك").font(.title.weight(.bold)).foregroundColor(Theme.navy)
                let totalWird = store.wirdDone.values.reduce(0) { $0 + $1.count }
                let activeDays = store.wirdDone.values.filter { !$0.isEmpty }.count
                harvestRow("أيام نشطة", "\(activeDays) يوم", "calendar")
                harvestRow("مهام ورد منجزة", "\(totalWird) مهمة", "checkmark.circle.fill")
                harvestRow("أطول سلسلة حالية", "\(store.streak) يوم", "flame.fill")
                harvestRow("دروس مكتملة",
                           "\(store.doneLessons.count) من \(ContentStore.lessons.count)",
                           "books.vertical.fill")
                harvestRow("تسبيحات", "\(store.tasbihTotal)", "circle.dotted")
                harvestRow("وصلت في المصحف", "صفحة \(store.mushafPage) من ٦٠٤", "book.closed.fill")
                harvestRow("علامات محفوظة", "\(store.bookmarks.count)", "bookmark.fill")
                harvestRow("أدعية في دفترك", "\(store.duas.count)", "note.text")
            }
            .padding(20).atharColumn()
        }
        .background(Theme.background.ignoresSafeArea())
        .navigationTitle("حصاد السنة")
        .navigationBarTitleDisplayMode(.inline)
    }
    private func harvestRow(_ title: String, _ value: String, _ icon: String) -> some View {
        HStack(spacing: 14) {
            Image(systemName: icon).foregroundColor(Theme.gold)
                .frame(width: 48, height: 48)
                .background(Theme.navy).clipShape(Circle())
            Text(title).font(.headline).foregroundColor(Theme.navy)
            Spacer()
            Text(value).font(.headline).foregroundColor(Theme.periwinkle)
        }
        .padding(16).atharCard()
    }
}
