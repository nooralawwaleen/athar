import SwiftUI
import Speech
import AVFoundation

// MARK: - Ayah detail: tafsir / translation / word-by-word / notes / highlight

public struct AyahDetailView: View {
    public let ayah: QuranAyah
    @StateObject private var content = AyahContentStore.shared
    @AppStorage(AtharSettingsKeys.tafsirOn) private var tafsirOn = false
    @AppStorage(AtharSettingsKeys.translationOn) private var translationOn = false
    @AppStorage(AtharSettingsKeys.wordByWordOn) private var wbwOn = false
    @State private var note: String = ""
    public init(ayah: QuranAyah) { self.ayah = ayah }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text(ayah.reference).font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                Text(ayah.displayText)
                    .font(.custom("ScheherazadeNew-Regular", size: 30))
                    .foregroundStyle(AtharTheme.navy).lineSpacing(12)
                    .frame(maxWidth: .infinity, alignment: .leading)
                toggleRow("التفسير الميسر", $tafsirOn)
                if tafsirOn { section(content.tafsirText(global: ayah.global) ?? "جارٍ التحميل…") }
                toggleRow("الترجمة الإنجليزية", $translationOn)
                if translationOn {
                    section(content.translationText(global: ayah.global) ?? "Loading…")
                        .environment(\.layoutDirection, .leftToRight)
                }
                toggleRow("معاني المفردات", $wbwOn)
                if wbwOn { section(content.wordByWordText(global: ayah.global) ?? "جارٍ التحميل…") }
                VStack(alignment: .leading, spacing: 8) {
                    Text("ملاحظتي").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    TextEditor(text: $note).frame(height: 90)
                        .padding(8).background(AtharTheme.lavender.opacity(0.4))
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                    Button("حفظ الملاحظة") { AyahNotes.save(note, global: ayah.global); AtharHaptics.success() }
                        .buttonStyle(.borderedProminent).tint(AtharTheme.navy)
                }.padding(16).glassCard()
                Text("المصادر: التفسير الميسر (مجمع الملك فهد) · ترجمة Sahih International · معاني المفردات — مدمجة داخل التطبيق وتعمل دون إنترنت.")
                    .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
            }
            .padding(AtharTheme.pagePadding).padding(.bottom, 80)
        }
        .background(GlassBackground())
        .navigationTitle("الآية").navigationBarTitleDisplayMode(.inline)
        .onAppear { content.loadIfNeeded(); note = AyahNotes.note(global: ayah.global) }
    }
    private func toggleRow(_ title: String, _ value: Binding<Bool>) -> some View {
        Toggle(title, isOn: value).tint(AtharTheme.gold)
            .font(AtharFont.body).foregroundStyle(AtharTheme.navy)
            .padding(14).glassCard()
    }
    private func section(_ text: String) -> some View {
        Text(text).font(AtharFont.body).foregroundStyle(AtharTheme.navy).lineSpacing(6)
            .frame(maxWidth: .infinity, alignment: .leading).padding(16).glassCard()
    }
}

enum AyahNotes {
    private static let key = "athar.quran.notes"
    static func all() -> [String: String] {
        UserDefaults.standard.dictionary(forKey: key) as? [String: String] ?? [:]
    }
    static func note(global: Int) -> String { all()[String(global)] ?? "" }
    static func save(_ text: String, global: Int) {
        var dict = all()
        if text.isEmpty { dict.removeValue(forKey: String(global)) } else { dict[String(global)] = text }
        UserDefaults.standard.set(dict, forKey: key)
    }
}

// MARK: - Highlights & notes list + bookmark folders

public struct HighlightsNotesView: View {
    @StateObject private var store = QuranStore.shared
    @AppStorage("athar.quran.highlightColor") private var colorRaw = "gold"
    @State private var folderName = ""
    @AppStorage("athar.quran.folders") private var foldersRaw = ""
    public init() {}
    private var folders: [String] { foldersRaw.split(separator: "|").map(String.init) }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                GlassHeader(title: "التظليل والملاحظات", subtitle: "علاماتك وملاحظاتك على الآيات")
                Picker("لون التظليل", selection: $colorRaw) {
                    Text("ذهبي").tag("gold"); Text("لافندر").tag("lavender"); Text("أخضر").tag("green")
                }.pickerStyle(.segmented)
                HStack {
                    TextField("اسم مجلد علامات جديد", text: $folderName).textFieldStyle(.roundedBorder)
                    Button("إضافة") {
                        guard !folderName.isEmpty else { return }
                        foldersRaw = (folders + [folderName]).joined(separator: "|"); folderName = ""
                    }.buttonStyle(.borderedProminent).tint(AtharTheme.navy)
                }
                ForEach(folders, id: \.self) { folder in
                    Label(folder, systemImage: "folder.fill").foregroundStyle(AtharTheme.navy)
                        .frame(maxWidth: .infinity, alignment: .leading).padding(14).glassCard()
                }
                if store.bookmarkedAyahs.isEmpty {
                    Text("لا علامات بعد — اضغط مطولًا على آية في المصحف لحفظها.")
                        .foregroundStyle(AtharTheme.muted).padding(16).glassCard()
                }
                ForEach(store.bookmarkedAyahs) { ayah in
                    NavigationLink { AyahDetailView(ayah: ayah) } label: {
                        VStack(alignment: .leading, spacing: 6) {
                            Text(ayah.reference).font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                            Text(ayah.displayText).font(.custom("ScheherazadeNew-Regular", size: 22))
                                .foregroundStyle(AtharTheme.navy).lineLimit(3)
                            let note = AyahNotes.note(global: ayah.global)
                            if !note.isEmpty { Text(note).font(AtharFont.caption).foregroundStyle(AtharTheme.muted) }
                        }.frame(maxWidth: .infinity, alignment: .leading).padding(16)
                        .background(highlightColor.opacity(0.18)).glassCard()
                    }.buttonStyle(.plain)
                }
            }.padding(AtharTheme.pagePadding).padding(.bottom, 80)
        }.background(GlassBackground()).navigationTitle("علاماتي").navigationBarTitleDisplayMode(.inline)
    }
    private var highlightColor: Color {
        switch colorRaw { case "lavender": return AtharTheme.periwinkle; case "green": return .green; default: return AtharTheme.gold }
    }
}

// MARK: - Khatma plan + reading streak

public struct KhatmaView: View {
    @AppStorage("athar.khatma.days") private var days = 30
    @AppStorage("athar.khatma.startPage") private var startPage = 1
    @AppStorage("athar.reading.streakDays") private var streakRaw = ""
    @StateObject private var store = QuranStore.shared
    public init() {}
    private var pagesPerDay: Int { max(1, Int(ceil(Double(QuranStore.totalPages) / Double(max(days, 1))))) }
    private var progress: Double { Double(store.savedPage) / Double(QuranStore.totalPages) }
    private var streak: Int { streakRaw.split(separator: ",").count }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                GlassHeader(title: "خطة الختمة", subtitle: "ورد قراءة يومي حتى الختم")
                VStack(alignment: .leading, spacing: 12) {
                    Stepper("مدة الختمة: \(days) يوم", value: $days, in: 7...365, step: 1)
                    Text("وردك اليومي: \(pagesPerDay) صفحة").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    ProgressView(value: progress).tint(AtharTheme.gold)
                    Text("وصلت للصفحة \(store.savedPage) من \(QuranStore.totalPages) · سلسلة القراءة: \(streak) يوم")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    Button("سجّل قراءة اليوم") {
                        let today = AtharStorage.dayKey()
                        var set = Set(streakRaw.split(separator: ",").map(String.init))
                        set.insert(today); streakRaw = set.sorted().joined(separator: ",")
                        AtharHaptics.success()
                    }.buttonStyle(.borderedProminent).tint(AtharTheme.navy)
                }.padding(18).glassCard()
            }.padding(AtharTheme.pagePadding).padding(.bottom, 80)
        }.background(GlassBackground()).navigationTitle("الختمة").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - Hifz: hidden ayahs + microphone listening (SFSpeechRecognizer ar)

public struct HifzView: View {
    @StateObject private var store = QuranStore.shared
    @StateObject private var listener = SpeechListener()
    @State private var page = 1
    @State private var revealed: Set<Int> = []
    @State private var hideAll = true
    public init() {}

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                GlassHeader(title: "الحفظ والتسميع", subtitle: "الآيات مخفية وتظهر كلما تلوت")
                HStack {
                    Stepper("الصفحة \(page)", value: $page, in: 1...QuranStore.totalPages)
                        .onChange(of: page) { _, _ in revealed = [] }
                    Toggle("إخفاء", isOn: $hideAll).tint(AtharTheme.gold).fixedSize()
                }.padding(14).glassCard()
                ForEach(store.ayahs(onPage: page)) { ayah in
                    Button {
                        if revealed.contains(ayah.global) { revealed.remove(ayah.global) } else { revealed.insert(ayah.global) }
                    } label: {
                        HStack(alignment: .top, spacing: 8) {
                            Text(QuranStore.arabicIndic(ayah.inSurah))
                                .font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                                .frame(width: 30, height: 30)
                                .overlay(Circle().stroke(AtharTheme.gold, lineWidth: 1))
                            if !hideAll || revealed.contains(ayah.global) || listener.matched.contains(ayah.global) {
                                Text(ayah.displayText).font(.custom("ScheherazadeNew-Regular", size: 24))
                                    .foregroundStyle(AtharTheme.navy).lineSpacing(8)
                                    .frame(maxWidth: .infinity, alignment: .leading)
                            } else {
                                VStack(spacing: 10) {
                                    ForEach(0..<2, id: \.self) { _ in
                                        Capsule().fill(AtharTheme.lavender).frame(height: 8)
                                    }
                                }.frame(maxWidth: .infinity).padding(.vertical, 8)
                            }
                        }.padding(14).glassCard()
                    }.buttonStyle(.plain)
                }
                Button {
                    listener.toggle(ayahs: store.ayahs(onPage: page))
                } label: {
                    Label(listener.isListening ? "إيقاف الاستماع" : "ابدأ التسميع بالميكروفون",
                          systemImage: listener.isListening ? "stop.circle.fill" : "mic.circle.fill")
                        .font(AtharFont.headline).frame(maxWidth: .infinity).padding(.vertical, 6)
                }.buttonStyle(.borderedProminent).tint(listener.isListening ? .red : AtharTheme.navy)
                if !listener.transcript.isEmpty {
                    Text(listener.transcript).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                        .padding(12).glassCard()
                }
                if let error = listener.errorText {
                    Text(error).font(AtharFont.caption).foregroundStyle(.red)
                }
                Text("اضغط أي آية لإظهارها يدويًا. التعرف الصوتي عام بالعربية وليس نموذجًا قرآنيًا متخصصًا، فقد يخطئ في بعض الكلمات.")
                    .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
            }.padding(AtharTheme.pagePadding).padding(.bottom, 80)
        }.background(GlassBackground()).navigationTitle("الحفظ").navigationBarTitleDisplayMode(.inline)
        .onAppear { page = store.savedPage }
        .onDisappear { listener.stop() }
    }
}

final class SpeechListener: NSObject, ObservableObject {
    @Published var isListening = false
    @Published var transcript = ""
    @Published var matched: Set<Int> = []
    @Published var errorText: String?
    private let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "ar-SA"))
    private var task: SFSpeechRecognitionTask?
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private let engine = AVAudioEngine()
    private var ayahs: [QuranAyah] = []

    func toggle(ayahs: [QuranAyah]) {
        if isListening { stop(); return }
        self.ayahs = ayahs
        SFSpeechRecognizer.requestAuthorization { [weak self] status in
            DispatchQueue.main.async {
                guard status == .authorized else { self?.errorText = "لم يُمنح إذن التعرف على الكلام."; return }
                self?.start()
            }
        }
    }
    private func start() {
        guard let recognizer, recognizer.isAvailable else { errorText = "التعرف الصوتي غير متاح حاليًا."; return }
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.record, mode: .measurement, options: .duckOthers)
            try session.setActive(true, options: .notifyOthersOnDeactivation)
            let request = SFSpeechAudioBufferRecognitionRequest()
            request.shouldReportPartialResults = true
            self.request = request
            let input = engine.inputNode
            let format = input.outputFormat(forBus: 0)
            input.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, _ in request.append(buffer) }
            engine.prepare(); try engine.start()
            isListening = true
            task = recognizer.recognitionTask(with: request) { [weak self] result, error in
                guard let self else { return }
                if let result {
                    let heard = QuranStore.normalize(result.bestTranscription.formattedString)
                    DispatchQueue.main.async {
                        self.transcript = result.bestTranscription.formattedString
                        for ayah in self.ayahs {
                            let words = ayah.normalizedText.split(separator: " ").prefix(4).joined(separator: " ")
                            if !words.isEmpty && heard.contains(words) { self.matched.insert(ayah.global) }
                        }
                    }
                }
                if error != nil { DispatchQueue.main.async { self.stop() } }
            }
        } catch { errorText = error.localizedDescription }
    }
    func stop() {
        engine.stop(); engine.inputNode.removeTap(onBus: 0)
        request?.endAudio(); task?.cancel()
        task = nil; request = nil; isListening = false
    }
}

// MARK: - Voice search in Quran

public struct QuranVoiceSearchView: View {
    @StateObject private var store = QuranStore.shared
    @StateObject private var listener = SpeechListener()
    @State private var query = ""
    public init() {}
    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                GlassHeader(title: "بحث المصحف", subtitle: "ابحث بالنص أو بالصوت")
                HStack {
                    TextField("اكتب كلمات من الآية…", text: $query).textFieldStyle(.roundedBorder)
                    Button { listener.toggle(ayahs: []) } label: {
                        Image(systemName: listener.isListening ? "stop.circle.fill" : "mic.circle.fill").font(.title2)
                    }.tint(AtharTheme.navy)
                }
                .onChange(of: listener.transcript) { _, new in if !new.isEmpty { query = new } }
                ForEach(store.search(query)) { ayah in
                    NavigationLink { AyahDetailView(ayah: ayah) } label: {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(ayah.reference).font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                            Text(ayah.displayText).font(.custom("ScheherazadeNew-Regular", size: 21))
                                .foregroundStyle(AtharTheme.navy).lineLimit(2)
                        }.frame(maxWidth: .infinity, alignment: .leading).padding(14).glassCard()
                    }.buttonStyle(.plain)
                }
            }.padding(AtharTheme.pagePadding).padding(.bottom, 80)
        }.background(GlassBackground()).navigationTitle("بحث").navigationBarTitleDisplayMode(.inline)
        .onDisappear { listener.stop() }
    }
}

// MARK: - Recitation downloads (offline)

public struct RecitationDownloadsView: View {
    @StateObject private var downloader = RecitationDownloader.shared
    @StateObject private var store = QuranStore.shared
    @AppStorage("athar.reciter") private var reciter = "ar.alafasy"
    public init() {}
    private let reciters = [("ar.alafasy", "مشاري العفاسي"), ("ar.abdulbasitmurattal", "عبد الباسط"), ("ar.husary", "محمود الحصري")]
    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                GlassHeader(title: "تنزيل التلاوة", subtitle: "استمع دون إنترنت — الحجم لا يهم")
                Picker("القارئ", selection: $reciter) {
                    ForEach(reciters, id: \.0) { Text($0.1).tag($0.0) }
                }.pickerStyle(.segmented)
                    .onChange(of: reciter) { _, new in downloader.refresh(reciter: new) }
                if let error = downloader.lastError {
                    Text(error).font(AtharFont.caption).foregroundStyle(.red)
                }
                ForEach(store.surahs) { surah in
                    HStack {
                        Text("\(surah.number). \(surah.name)").foregroundStyle(AtharTheme.navy)
                        Spacer()
                        if downloader.downloading.contains(surah.number) { ProgressView() }
                        else if downloader.isDownloaded(surah: surah.number, reciter: reciter) {
                            Button("حذف") { downloader.delete(surah: surah.number, reciter: reciter) }
                                .foregroundStyle(.red)
                        } else {
                            Button("تنزيل") { downloader.download(surah: surah.number, reciter: reciter) }
                                .buttonStyle(.bordered).tint(AtharTheme.navy)
                        }
                    }.padding(12).glassCard()
                }
            }.padding(AtharTheme.pagePadding).padding(.bottom, 80)
        }.background(GlassBackground()).navigationTitle("التلاوة").navigationBarTitleDisplayMode(.inline)
        .onAppear { downloader.refresh(reciter: reciter) }
    }
}

// MARK: - Tajweed legend + sajdah/waqf guide

public struct TajweedGuideView: View {
    @AppStorage(AtharSettingsKeys.tajweedOn) private var tajweedOn = false
    public init() {}
    private let rules: [(String, Color, String)] = [
        ("المد", .red, "إطالة الصوت بحرف المد"),
        ("الغنة", .green, "صوت يخرج من الخيشوم في النون والميم المشددتين"),
        ("الإخفاء", .orange, "نطق النون الساكنة بين الإظهار والإدغام"),
        ("الإدغام", .blue, "دمج الحرف الساكن في الذي بعده"),
        ("القلقلة", .purple, "اضطراب المخرج في قطب جد"),
        ("التفخيم", .brown, "تغليظ الحرف عند النطق"),
    ]
    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                GlassHeader(title: "التجويد الملون", subtitle: "ألوان أحكام التجويد وعلامات الوقف")
                Toggle("تفعيل ألوان التجويد في المصحف", isOn: $tajweedOn).tint(AtharTheme.gold)
                    .padding(14).glassCard()
                ForEach(rules, id: \.0) { rule in
                    HStack(spacing: 12) {
                        Circle().fill(rule.1).frame(width: 22, height: 22)
                        VStack(alignment: .leading) {
                            Text(rule.0).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                            Text(rule.2).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                        }
                    }.frame(maxWidth: .infinity, alignment: .leading).padding(14).glassCard()
                }
                VStack(alignment: .leading, spacing: 8) {
                    Text("علامات الوقف والسجدة").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    Text("۩ موضع سجدة تلاوة · ۖ ۗ ۘ ۙ ۚ ۛ علامات وقف بأنواعها: اللازم والممنوع والجائز. تظهر في نص المصحف العثماني كما هي.")
                        .font(AtharFont.body).foregroundStyle(AtharTheme.muted).lineSpacing(6)
                }.padding(16).glassCard()
            }.padding(AtharTheme.pagePadding).padding(.bottom, 80)
        }.background(GlassBackground()).navigationTitle("التجويد").navigationBarTitleDisplayMode(.inline)
    }
}
