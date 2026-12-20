import SwiftUI
import UniformTypeIdentifiers

// MARK: - Profile / privacy / backup (Part C)
// Avatar choices are SF-symbol glyphs on flat colour shapes drawn in SwiftUI.
// They are symbolic placeholders, not illustrated characters.

private struct ProfileXScaffold<Content: View>: View {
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

private struct ProfileXAvatar: Identifiable, Equatable {
    let id: String
    let name: String
    let symbol: String
    let background: Color
    let foreground: Color
}

private let profileXAvatars: [ProfileXAvatar] = [
    .init(id: "lantern", name: "فانوس", symbol: "lamp.desk.fill", background: AtharTheme.navyDeep, foreground: AtharTheme.gold),
    .init(id: "moon", name: "هلال", symbol: "moon.stars.fill", background: AtharTheme.navy, foreground: .white),
    .init(id: "book", name: "كتاب", symbol: "book.fill", background: AtharTheme.lavender, foreground: AtharTheme.navy),
    .init(id: "leaf", name: "ورقة", symbol: "leaf.fill", background: AtharTheme.periwinkle, foreground: .white),
    .init(id: "star", name: "نجمة", symbol: "star.fill", background: AtharTheme.gold, foreground: AtharTheme.navyDeep),
    .init(id: "sun", name: "شمس", symbol: "sun.max.fill", background: AtharTheme.lavender, foreground: AtharTheme.gold),
    .init(id: "drop", name: "قطرة", symbol: "drop.fill", background: AtharTheme.periwinkle.opacity(0.7), foreground: AtharTheme.navyDeep),
    .init(id: "mountain", name: "جبل", symbol: "mountain.2.fill", background: AtharTheme.navy.opacity(0.85), foreground: AtharTheme.lavender),
]

private struct ProfileXAvatarBadge: View {
    let avatar: ProfileXAvatar
    let size: CGFloat
    var body: some View {
        ZStack {
            Circle().fill(avatar.background)
            Circle().stroke(avatar.foreground.opacity(0.35), lineWidth: 2)
                .padding(size * 0.09)
            Image(systemName: avatar.symbol)
                .font(.system(size: size * 0.42, weight: .semibold))
                .foregroundStyle(avatar.foreground)
        }
        .frame(width: size, height: size)
    }
}

// MARK: - Local-data export/import shared helpers

private enum ProfileXData {
    /// Keys this app owns; anything else in UserDefaults is left alone.
    static let prefixes = ["athar.", "azkar.", "tasbih.", "wird."]

    static func isOwned(_ key: String) -> Bool {
        prefixes.contains { key.hasPrefix($0) }
    }

    /// JSON-safe snapshot of owned keys. Data values are wrapped as
    /// {"__atharDataBase64": "..."} so they round-trip through import.
    static func exportDictionary() -> [String: Any] {
        var result: [String: Any] = [:]
        for (key, value) in UserDefaults.standard.dictionaryRepresentation() where isOwned(key) {
            if let sanitized = sanitize(value) { result[key] = sanitized }
        }
        return result
    }

    static func exportJSONData() -> Data {
        let payload: [String: Any] = [
            "app": "athar",
            "version": 1,
            "exportedAt": ISO8601DateFormatter().string(from: Date()),
            "values": exportDictionary(),
        ]
        return (try? JSONSerialization.data(withJSONObject: payload,
                                            options: [.prettyPrinted, .sortedKeys])) ?? Data("{}".utf8)
    }

    private static func sanitize(_ value: Any) -> Any? {
        switch value {
        case let data as Data:
            return ["__atharDataBase64": data.base64EncodedString()]
        case let date as Date:
            return ["__atharDateISO8601": ISO8601DateFormatter().string(from: date)]
        case let string as String:
            return string
        case let number as NSNumber:
            return number
        case let array as [Any]:
            return array.compactMap { sanitize($0) }
        case let dict as [String: Any]:
            var out: [String: Any] = [:]
            for (k, v) in dict { if let s = sanitize(v) { out[k] = s } }
            return out
        default:
            return nil
        }
    }

    /// Parses an exported file; returns owned key/value pairs ready to write.
    static func parseImport(_ data: Data) -> [String: Any]? {
        guard let object = try? JSONSerialization.jsonObject(with: data),
              let root = object as? [String: Any],
              let values = root["values"] as? [String: Any] else { return nil }
        var result: [String: Any] = [:]
        for (key, value) in values where isOwned(key) {
            if let restored = restore(value) { result[key] = restored }
        }
        return result
    }

    private static func restore(_ value: Any) -> Any? {
        if let dict = value as? [String: Any] {
            if let base64 = dict["__atharDataBase64"] as? String {
                return Data(base64Encoded: base64)
            }
            if let iso = dict["__atharDateISO8601"] as? String {
                return ISO8601DateFormatter().date(from: iso)
            }
            var out: [String: Any] = [:]
            for (k, v) in dict { if let r = restore(v) { out[k] = r } }
            return out
        }
        if let array = value as? [Any] {
            return array.compactMap { restore($0) }
        }
        if value is String || value is NSNumber { return value }
        return nil
    }

    static func applyImport(_ values: [String: Any]) {
        for (key, value) in values where isOwned(key) {
            UserDefaults.standard.set(value, forKey: key)
        }
    }

    static func ownedKeyCount() -> Int {
        UserDefaults.standard.dictionaryRepresentation().keys.filter(isOwned).count
    }

    static func deleteAllLocalData() {
        let defaults = UserDefaults.standard
        for key in defaults.dictionaryRepresentation().keys where isOwned(key) {
            defaults.removeObject(forKey: key)
        }
    }
}

private func profileXStat(_ value: String, _ label: String, _ icon: String) -> some View {
    VStack(spacing: 6) {
        Image(systemName: icon).font(.system(size: 20)).foregroundStyle(AtharTheme.gold)
        Text(value).font(AtharFont.title).foregroundStyle(AtharTheme.navy).monospacedDigit()
        Text(label).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
            .multilineTextAlignment(.center)
    }
    .frame(maxWidth: .infinity).padding(.vertical, 16).atharCard()
}

// MARK: - Profile

public struct ProfileView: View {
    public init() {}

    @AppStorage("athar.profile.name") private var name = ""
    @AppStorage("athar.profile.avatar") private var avatarID = "lantern"
    /// Hooks read by the app shell: "light" | "medium" | "strong".
    @AppStorage("athar.glass.amount") private var glassAmount = "medium"
    /// Hook read by the app shell: multiplier for UI font sizes.
    @AppStorage("athar.font.scale") private var fontScale: Double = 1.0

    private var avatar: ProfileXAvatar {
        profileXAvatars.first { $0.id == avatarID } ?? profileXAvatars[0]
    }

    public var body: some View {
        ProfileXScaffold(title: "ملفي",
                         subtitle: "اسمك وصورتك الرمزية وإعدادات العرض — كلها على جهازك.") {
            VStack(spacing: 14) {
                ProfileXAvatarBadge(avatar: avatar, size: 96)
                Text(name.trimmingCharacters(in: .whitespaces).isEmpty ? "ضيف أَثَر" : name)
                    .font(AtharFont.title).foregroundStyle(AtharTheme.navy)
                TextField("اسمك", text: $name)
                    .font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                    .multilineTextAlignment(.center)
                    .padding(12)
                    .background(AtharTheme.lavender.opacity(0.5))
                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .padding(20).frame(maxWidth: .infinity).atharCard()

            VStack(alignment: .leading, spacing: 12) {
                Text("الصورة الرمزية").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12), count: 4), spacing: 14) {
                    ForEach(profileXAvatars) { option in
                        Button { avatarID = option.id } label: {
                            VStack(spacing: 5) {
                                ProfileXAvatarBadge(avatar: option, size: 58)
                                    .overlay {
                                        Circle().stroke(avatarID == option.id ? AtharTheme.gold : Color.clear,
                                                        lineWidth: 3)
                                    }
                                Text(option.name).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                            }
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel(option.name)
                    }
                }
            }
            .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()

            statsRow
            displaySettings

            VStack(spacing: 6) {
                NavigationLink { PrivacyView() } label: {
                    profileXNavRow("الخصوصية وبياناتي", icon: "lock.shield.fill")
                }
                .buttonStyle(.plain)
                Divider()
                NavigationLink { BackupView() } label: {
                    profileXNavRow("النسخ الاحتياطي", icon: "externaldrive.fill")
                }
                .buttonStyle(.plain)
            }
            .padding(16).atharCard()
        }
    }

    private var statsRow: some View {
        let trackerData = UserDefaults.standard.data(forKey: "athar.prayer.tracker.v1")
        let tracker = trackerData.flatMap {
            try? JSONDecoder().decode([String: [String: String]].self, from: $0)
        } ?? [:]
        var prayed = 0
        for day in tracker.values {
            for status in day.values where status == "onTime" || status == "late" { prayed += 1 }
        }
        let tasbihRaw = UserDefaults.standard.string(forKey: "tasbih.history") ?? "{}"
        let tasbih = (try? JSONDecoder().decode([String: Int].self, from: Data(tasbihRaw.utf8)))?
            .values.reduce(0, +) ?? 0
        let bookmarks = (UserDefaults.standard.array(forKey: "athar.quran.bookmarks") ?? []).count
        return HStack(spacing: 12) {
            profileXStat("\(prayed)", "صلاة مسجلة", "clock.fill")
            profileXStat("\(tasbih)", "تسبيحة", "circle.dotted")
            profileXStat("\(bookmarks)", "علامة قرآنية", "bookmark.fill")
        }
    }

    private var displaySettings: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("إعدادات العرض").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
            VStack(alignment: .leading, spacing: 8) {
                Text("مقدار الزجاج").font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                Picker("مقدار الزجاج", selection: $glassAmount) {
                    Text("خفيف").tag("light")
                    Text("متوسط").tag("medium")
                    Text("قوي").tag("strong")
                }
                .pickerStyle(.segmented)
            }
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Text("حجم خط الواجهة").font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                    Spacer()
                    Text("\(Int((fontScale * 100).rounded()))٪")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.muted).monospacedDigit()
                }
                Slider(value: $fontScale, in: 0.9...1.3, step: 0.05).tint(AtharTheme.gold)
                Text("بسم الله الرحمن الرحيم")
                    .font(.system(size: 17 * fontScale))
                    .foregroundStyle(AtharTheme.navy)
                    .frame(maxWidth: .infinity, alignment: .center)
                    .padding(.vertical, 6)
            }
            Text("تُحفظ هذه الإعدادات على الجهاز وتقرأها شاشات التطبيق لتطبيقها.")
                .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
        }
        .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()
    }

    private func profileXNavRow(_ title: String, icon: String) -> some View {
        HStack(spacing: 14) {
            Image(systemName: icon)
                .font(.system(size: 19)).foregroundStyle(.white)
                .frame(width: 42, height: 42)
                .background(AtharTheme.navy)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            Text(title).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
            Spacer()
            Image(systemName: "chevron.left")
                .font(.system(size: 14, weight: .semibold)).foregroundStyle(AtharTheme.muted)
        }
        .contentShape(Rectangle())
        .padding(.vertical, 6)
    }
}

// MARK: - Privacy dashboard

public struct PrivacyView: View {
    public init() {}

    @State private var confirmDelete = false
    @State private var note: String?
    @State private var exportURL: URL?

    public var body: some View {
        ProfileXScaffold(title: "الخصوصية وبياناتي",
                         subtitle: "بياناتك على جهازك؛ لا حساب ولا خادم لهذه الصفحات.") {
            VStack(alignment: .leading, spacing: 14) {
                privacyRow(icon: "iphone", title: "التخزين المحلي",
                           detail: "الورد والصلاة والأدعية والإعدادات محفوظة في تخزين التطبيق على هذا الجهاز (\(ProfileXData.ownedKeyCount()) مفتاح بيانات حاليًا).")
                Divider()
                privacyRow(icon: "location.fill", title: "الموقع",
                           detail: "يُطلب فقط عند ضغطك زر «استخدم موقعي» أو بحث الأماكن، ويُستخدم لحساب المواقيت والقبلة والبحث القريب.")
                Divider()
                privacyRow(icon: "bell.fill", title: "التنبيهات",
                           detail: "تنبيهات صلاة محلية يجدولها جهازك؛ لا تُرسل بياناتك لأي جهة.")
                Divider()
                privacyRow(icon: "photo.fill", title: "الصور",
                           detail: "حفظ البطاقات والخلفيات يضيف صورة لمكتبة صورك بإذنك، دون قراءة صورك.")
            }
            .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()

            VStack(alignment: .leading, spacing: 12) {
                Text("تصدير بياناتي").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                Text("ملف JSON فيه كل بيانات أَثَر المحلية، تقدر تحفظه أو تنقله.")
                    .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                if let exportURL {
                    ShareLink(item: exportURL) {
                        Label("مشاركة ملف البيانات", systemImage: "square.and.arrow.up")
                            .font(AtharFont.headline).foregroundStyle(.white)
                            .frame(maxWidth: .infinity).padding(.vertical, 14)
                            .background(AtharTheme.navy)
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                    }
                } else {
                    Button { prepareExport() } label: {
                        Label("تجهيز ملف التصدير", systemImage: "doc.badge.gearshape.fill")
                            .font(AtharFont.headline).foregroundStyle(.white)
                            .frame(maxWidth: .infinity).padding(.vertical, 14)
                            .background(AtharTheme.navy)
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()

            VStack(alignment: .leading, spacing: 12) {
                Text("حذف كل بياناتي").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                Text("يحذف الورد وسجل الصلاة والأدعية والإعدادات من هذا الجهاز نهائيًا. صدّر نسخة أولًا إن أردت الاحتفاظ بها.")
                    .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                Button(role: .destructive) { confirmDelete = true } label: {
                    Label("حذف كل البيانات المحلية", systemImage: "trash.fill")
                        .font(AtharFont.headline)
                        .frame(maxWidth: .infinity).padding(.vertical, 14)
                        .background(AtharTheme.lavender.opacity(0.8))
                        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                .buttonStyle(.plain)
            }
            .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()

            if let note {
                Text(note).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
            }
        }
        .confirmationDialog("حذف كل بيانات أَثَر المحلية؟ لا يمكن التراجع.",
                            isPresented: $confirmDelete, titleVisibility: .visible) {
            Button("حذف نهائي", role: .destructive) {
                ProfileXData.deleteAllLocalData()
                exportURL = nil
                note = "حُذفت كل بيانات أَثَر المحلية من هذا الجهاز."
            }
            Button("إلغاء", role: .cancel) {}
        }
    }

    private func privacyRow(icon: String, title: String, detail: String) -> some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: icon).font(.system(size: 18))
                .foregroundStyle(AtharTheme.gold).frame(width: 28)
            VStack(alignment: .leading, spacing: 3) {
                Text(title).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                Text(detail).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    private func prepareExport() {
        let url = FileManager.default.temporaryDirectory
            .appendingPathComponent("athar-data-export.json")
        do {
            try ProfileXData.exportJSONData().write(to: url, options: .atomic)
            exportURL = url
            note = nil
        } catch {
            note = "تعذّر تجهيز ملف التصدير."
        }
    }
}

// MARK: - Backup export / import

private struct ProfileXBackupDocument: FileDocument {
    static var readableContentTypes: [UTType] { [.json] }
    var data: Data

    init(data: Data = Data("{}".utf8)) { self.data = data }

    init(configuration: ReadConfiguration) throws {
        data = configuration.file.regularFileContents ?? Data()
    }

    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper {
        FileWrapper(regularFileWithContents: data)
    }
}

public struct BackupView: View {
    public init() {}

    @State private var exportDocument = ProfileXBackupDocument()
    @State private var showExporter = false
    @State private var showImporter = false
    @State private var pendingImport: [String: Any]?
    @State private var note: String?

    public var body: some View {
        ProfileXScaffold(title: "النسخ الاحتياطي",
                         subtitle: "صدّر بياناتك المحلية ملف JSON، واستوردها على جهاز آخر.") {
            VStack(alignment: .leading, spacing: 12) {
                Label("تصدير نسخة احتياطية", systemImage: "square.and.arrow.up.fill")
                    .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                Text("يشمل الورد وسجل الصلاة والأدعية والقضاء والإعدادات المحلية (\(ProfileXData.ownedKeyCount()) مفتاح).")
                    .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                Button {
                    exportDocument = ProfileXBackupDocument(data: ProfileXData.exportJSONData())
                    showExporter = true
                } label: {
                    Label("حفظ ملف النسخة", systemImage: "externaldrive.fill")
                        .font(AtharFont.headline).foregroundStyle(.white)
                        .frame(maxWidth: .infinity).padding(.vertical, 14)
                        .background(AtharTheme.navy)
                        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                .buttonStyle(.plain)
            }
            .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()

            VStack(alignment: .leading, spacing: 12) {
                Label("استيراد نسخة احتياطية", systemImage: "square.and.arrow.down.fill")
                    .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                Text("اختر ملف JSON صدّرته أَثَر من قبل. الاستيراد يستبدل القيم الحالية للمفاتيح الموجودة في الملف.")
                    .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                Button { showImporter = true } label: {
                    Label("اختيار ملف للاستيراد", systemImage: "folder.fill")
                        .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                        .frame(maxWidth: .infinity).padding(.vertical, 14)
                        .background(AtharTheme.lavender.opacity(0.8))
                        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                .buttonStyle(.plain)

                if let pendingImport {
                    Text("الملف صالح وفيه \(pendingImport.count) مفتاح بيانات. طبّقه؟")
                        .font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                    HStack(spacing: 12) {
                        Button {
                            ProfileXData.applyImport(pendingImport)
                            self.pendingImport = nil
                            note = "استُوردت النسخة الاحتياطية. أعد فتح الشاشات لترى بياناتك."
                        } label: {
                            Text("تطبيق الاستيراد")
                                .font(AtharFont.headline).foregroundStyle(.white)
                                .frame(maxWidth: .infinity).padding(.vertical, 12)
                                .background(AtharTheme.navy)
                                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                        }
                        Button(role: .destructive) { self.pendingImport = nil } label: {
                            Text("إلغاء")
                                .font(AtharFont.headline)
                                .frame(maxWidth: .infinity).padding(.vertical, 12)
                                .background(AtharTheme.lavender.opacity(0.8))
                                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                        }
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(18).frame(maxWidth: .infinity, alignment: .leading).atharCard()

            if let note {
                Text(note).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
            }
            Text("الملف غير مشفّر وفيه أدعيتك الخاصة؛ احفظه في مكان آمن ولا تشاركه مع أحد.")
                .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
        }
        .fileExporter(isPresented: $showExporter,
                      document: exportDocument,
                      contentType: .json,
                      defaultFilename: "athar-backup") { result in
            switch result {
            case .success:
                note = "حُفظت النسخة الاحتياطية."
                UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: "athar.backup.lastExport")
            case .failure:
                note = "أُلغي الحفظ أو تعذّر."
            }
        }
        .fileImporter(isPresented: $showImporter, allowedContentTypes: [.json]) { result in
            switch result {
            case .success(let url):
                let scoped = url.startAccessingSecurityScopedResource()
                defer { if scoped { url.stopAccessingSecurityScopedResource() } }
                guard let data = try? Data(contentsOf: url),
                      let parsed = ProfileXData.parseImport(data), !parsed.isEmpty else {
                    note = "هذا الملف ليس نسخة احتياطية صالحة من أَثَر."
                    return
                }
                pendingImport = parsed
                note = nil
            case .failure:
                note = "أُلغي الاستيراد أو تعذّر قراءة الملف."
            }
        }
    }
}
