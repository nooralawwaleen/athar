import SwiftUI
import UIKit

// MARK: - 116 Hifz heatmap + 117 pronunciation coach + 118 tajweed diagram

public struct HifzHeatmapView: View {
    public init() {}
    @State private var scores: [String: Int] = Athar150Store.loadDict("athar.hifz.heatmap")

    public var body: some View {
        ExtrasScaffold(title: "خريطة أخطاء الحفظ", subtitle: "لوّن كل جزء بحسب قوة حفظك: أخضر متقن، ذهبي يحتاج مراجعة، أحمر ضعيف.") {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 64), spacing: 10)], spacing: 10) {
                ForEach(1...30, id: \.self) { juz in
                    Button {
                        let key = "\(juz)"
                        scores[key] = ((scores[key] ?? 0) + 1) % 4
                        Athar150Store.saveDict(scores, "athar.hifz.heatmap")
                        AtharHaptics.selection()
                    } label: {
                        VStack(spacing: 4) {
                            Text("\(juz)").font(.system(size: 22, weight: .bold))
                            Text(label(scores["\(juz)"] ?? 0)).font(.system(size: 11))
                        }
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity).padding(.vertical, 14)
                        .background(color(scores["\(juz)"] ?? 0))
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                    }
                    .buttonStyle(.plain)
                }
            }
            Athar150Note(text: "اضغط أي جزء لتدوير حالته. الخريطة محفوظة على جهازك وتساعدك تركز المراجعة على الأجزاء الضعيفة أولًا.")
            NavigationLink { HifzView() } label: {
                Athar150Row(icon: "mic.fill", title: "التسميع بالميكروفون", detail: "سمّع واكشف الآيات المخفية كلمة كلمة.")
            }
            .buttonStyle(.plain)
        }
        .navigationTitle("خريطة الحفظ").navigationBarTitleDisplayMode(.inline)
    }

    private func color(_ value: Int) -> Color {
        switch value {
        case 1: return Color.red.opacity(0.75)
        case 2: return AtharTheme.gold
        case 3: return Color.green.opacity(0.75)
        default: return AtharTheme.periwinkle
        }
    }
    private func label(_ value: Int) -> String {
        switch value {
        case 1: return "ضعيف"
        case 2: return "مراجعة"
        case 3: return "متقن"
        default: return "لم يُقيَّم"
        }
    }
}

public struct PronunciationCoachView: View {
    public init() {}
    @StateObject private var speaker = AtharSpeaker.shared
    @StateObject private var listener = SpeechListener()
    @State private var index = 0

    private let drills: [(String, String)] = [
        ("الفاتحة", "الحمد لله رب العالمين، الرحمن الرحيم، مالك يوم الدين"),
        ("الإخلاص", "قل هو الله أحد، الله الصمد، لم يلد ولم يولد، ولم يكن له كفوا أحد"),
        ("الكوثر", "إنا أعطيناك الكوثر، فصل لربك وانحر، إن شانئك هو الأبتر"),
        ("العصر", "والعصر، إن الإنسان لفي خسر، إلا الذين آمنوا وعملوا الصالحات"),
        ("قريش", "لإيلاف قريش، إيلافهم رحلة الشتاء والصيف"),
    ]

    public var body: some View {
        ExtrasScaffold(title: "مدرب النطق", subtitle: "اسمع النطق الصحيح، ثم ردّد بالميكروفون وقارن ما سمعه الجهاز.") {
            Picker("التدريب", selection: $index) {
                ForEach(Array(drills.enumerated()), id: \.offset) { item in
                    Text(item.element.0).tag(item.offset)
                }
            }
            .pickerStyle(.segmented)
            Text(drills[index].1)
                .font(.custom("ScheherazadeNew-Regular", size: 28))
                .foregroundStyle(AtharTheme.navy).lineSpacing(10)
                .multilineTextAlignment(.center)
                .frame(maxWidth: .infinity).padding(24).glassCard()
            HStack(spacing: 12) {
                Button {
                    speaker.speak(drills[index].1, rate: 0.36)
                } label: {
                    Label("اسمع", systemImage: "speaker.wave.3.fill")
                        .font(AtharFont.headline).foregroundStyle(.white)
                        .frame(maxWidth: .infinity).padding(.vertical, 16)
                        .background(AtharTheme.navy).clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                Button {
                    listener.toggle(ayahs: [])
                } label: {
                    Label(listener.isListening ? "أوقف" : "ردّد", systemImage: "mic.fill")
                        .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                        .frame(maxWidth: .infinity).padding(.vertical, 16)
                        .background(AtharTheme.lavender).clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
            }
            if !listener.transcript.isEmpty {
                VStack(alignment: .leading, spacing: 6) {
                    Text("سمع الجهاز:").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    Text(listener.transcript).font(.system(size: 20)).foregroundStyle(AtharTheme.navy)
                }
                .frame(maxWidth: .infinity, alignment: .leading).padding(16).glassCard()
            }
            Athar150Note(text: "التعرف الصوتي عام للعربية وليس نموذج تجويد متخصصًا؛ استعمله مؤشرًا تقريبيًا، والتلقي على شيخ متقن هو الأصل.")
        }
        .navigationTitle("مدرب النطق").navigationBarTitleDisplayMode(.inline)
        .onDisappear { listener.stop(); speaker.stop() }
    }
}

public struct TajweedDiagramView: View {
    public init() {}
    @State private var selected = 0

    private let letters: [(String, String, String)] = [
        ("الهمزة والهاء", "أقصى الحلق", "يخرجان من أعمق الحلق قرب الصدر."),
        ("العين والحاء", "وسط الحلق", "من منتصف الحلق مع تضييق يسير."),
        ("الغين والخاء", "أدنى الحلق", "من أقرب الحلق إلى الفم."),
        ("القاف", "أقصى اللسان", "أقصى اللسان مع ما يحاذيه من الحنك الأعلى."),
        ("الكاف", "أقصى اللسان", "أسفل من مخرج القاف قليلًا."),
        ("الشين والجيم والياء", "وسط اللسان", "وسط اللسان مع وسط الحنك الأعلى."),
        ("الضاد", "حافة اللسان", "إحدى حافتي اللسان مع الأضراس العليا."),
        ("اللام والنون والراء", "طرف اللسان", "طرف اللسان مع لثة الأسنان العليا."),
        ("الطاء والدال والتاء", "طرف اللسان", "طرف اللسان مع أصول الثنايا العليا."),
        ("الصاد والزاي والسين", "طرف اللسان", "طرف اللسان مع أطراف الثنايا السفلى."),
        ("الثاء والذال والظاء", "طرف اللسان", "طرف اللسان مع أطراف الثنايا العليا."),
        ("الفاء", "الشفة السفلى", "بطن الشفة السفلى مع أطراف الثنايا العليا."),
        ("الباء والميم والواو", "الشفتان", "بانطباق الشفتين أو انفتاحهما يسيرًا."),
    ]

    public var body: some View {
        ExtrasScaffold(title: "مخارج الحروف", subtitle: "خريطة تفاعلية لمخارج الحروف العربية من الحلق إلى الشفتين.") {
            // Stylised side profile: throat -> mouth -> lips
            ZStack {
                RoundedRectangle(cornerRadius: 24, style: .continuous)
                    .fill(LinearGradient(colors: [AtharTheme.lavender, Color.white],
                                         startPoint: .topTrailing, endPoint: .bottomLeading))
                Path { path in
                    path.move(to: CGPoint(x: 70, y: 230))
                    path.addCurve(to: CGPoint(x: 150, y: 90),
                                  control1: CGPoint(x: 80, y: 150),
                                  control2: CGPoint(x: 120, y: 110))
                    path.addCurve(to: CGPoint(x: 300, y: 80),
                                  control1: CGPoint(x: 210, y: 60),
                                  control2: CGPoint(x: 260, y: 70))
                }
                .stroke(AtharTheme.navy, style: StrokeStyle(lineWidth: 7, lineCap: .round))
                ForEach(Array(letters.enumerated()), id: \.offset) { item in
                    let fraction = Double(item.offset) / Double(max(letters.count - 1, 1))
                    Circle()
                        .fill(selected == item.offset ? AtharTheme.gold : AtharTheme.periwinkle)
                        .frame(width: selected == item.offset ? 26 : 16,
                               height: selected == item.offset ? 26 : 16)
                        .position(x: 78 + fraction * 224, y: 218 - fraction * 128)
                        .onTapGesture { selected = item.offset; AtharHaptics.selection() }
                }
                Text("الحلق").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    .position(x: 66, y: 252)
                Text("الشفتان").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    .position(x: 306, y: 66)
            }
            .frame(height: 270)

            VStack(alignment: .leading, spacing: 8) {
                Text(letters[selected].0).font(AtharFont.title).foregroundStyle(AtharTheme.navy)
                Text(letters[selected].1).font(AtharFont.headline).foregroundStyle(AtharTheme.gold)
                Text(letters[selected].2).font(AtharFont.body).foregroundStyle(AtharTheme.muted).lineSpacing(5)
            }
            .frame(maxWidth: .infinity, alignment: .leading).padding(20).glassCard()

            ForEach(Array(letters.enumerated()), id: \.offset) { item in
                Button { selected = item.offset } label: {
                    HStack {
                        Text(item.element.0).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                        Spacer()
                        Text(item.element.1).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    }
                    .padding(14).glassCard()
                }
                .buttonStyle(.plain)
            }
        }
        .navigationTitle("مخارج الحروف").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - 119 Mushaf paper themes

enum MushafPaper: String, CaseIterable, Identifiable {
    case white, cream, ivory, lavender, sand
    var id: String { rawValue }
    var title: String {
        switch self {
        case .white: return "أبيض مدني"
        case .cream: return "كريمي"
        case .ivory: return "عاجي"
        case .lavender: return "لافندر فاتح"
        case .sand: return "رملي"
        }
    }
    var color: Color {
        switch self {
        case .white: return .white
        case .cream: return Color(hex: 0xFFF6E3)
        case .ivory: return Color(hex: 0xFFFFF0)
        case .lavender: return Color(hex: 0xF3F0FF)
        case .sand: return Color(hex: 0xF7ECD2)
        }
    }
    static var current: MushafPaper {
        MushafPaper(rawValue: UserDefaults.standard.string(forKey: "athar.quran.paper") ?? "white") ?? .white
    }
}

public struct MushafPaperView: View {
    public init() {}
    @AppStorage("athar.quran.paper") private var paperRaw = MushafPaper.white.rawValue

    public var body: some View {
        ExtrasScaffold(title: "ورق المصحف", subtitle: "اختر لون ورق صفحة المصحف؛ يُطبق فورًا في شاشة القرآن.") {
            ForEach(MushafPaper.allCases) { paper in
                Button { paperRaw = paper.rawValue; AtharHaptics.selection() } label: {
                    HStack(spacing: 14) {
                        RoundedRectangle(cornerRadius: 10, style: .continuous)
                            .fill(paper.color)
                            .overlay(RoundedRectangle(cornerRadius: 10, style: .continuous)
                                .strokeBorder(AtharTheme.gold.opacity(0.6), lineWidth: 1.5))
                            .frame(width: 64, height: 48)
                        Text(paper.title).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                        Spacer()
                        if paperRaw == paper.rawValue {
                            Image(systemName: "checkmark.circle.fill").foregroundStyle(AtharTheme.gold)
                        }
                    }
                    .padding(16).glassCard()
                }
                .buttonStyle(.plain)
            }
            VStack(spacing: 8) {
                Text("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ")
                    .font(.custom("ScheherazadeNew-Regular", size: 30))
                    .foregroundStyle(AtharTheme.navy)
                Text("معاينة الورق المختار").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
            }
            .frame(maxWidth: .infinity).padding(28)
            .background((MushafPaper(rawValue: paperRaw) ?? .white).color)
            .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 20, style: .continuous)
                .strokeBorder(AtharTheme.gold.opacity(0.55), lineWidth: 1.5).padding(5))
        }
        .navigationTitle("ورق المصحف").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - 120 Calligraphy wallpapers + 121 share ayah card/video-style

public struct CalligraphyWallpapersView: View {
    public init() {}
    @State private var rendered: UIImage?
    @State private var savedNote: String?

    private let phrases = [
        "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا",
        "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ",
        "وَقُل رَّبِّ زِدْنِي عِلْمًا",
        "إِنَّ اللَّهَ مَعَ الصَّابِرِينَ",
        "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ",
        "رَبِّ اشْرَحْ لِي صَدْرِي",
    ]

    public var body: some View {
        ExtrasScaffold(title: "خلفيات خط عربي", subtitle: "خلفيات آيات بخط المصحف وألوان أَثَر، تُحفظ في صورك.") {
            ForEach(phrases, id: \.self) { phrase in
                VStack(spacing: 14) {
                    wallpaperArt(phrase)
                    HStack(spacing: 12) {
                        Button {
                            save(phrase)
                        } label: {
                            Label("حفظ في الصور", systemImage: "square.and.arrow.down")
                                .font(AtharFont.headline).foregroundStyle(.white)
                                .frame(maxWidth: .infinity).padding(.vertical, 13)
                                .background(AtharTheme.navy)
                                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                        }
                        if let rendered {
                            ShareLink(item: Image(uiImage: rendered),
                                      preview: SharePreview("خلفية أَثَر", image: Image(uiImage: rendered))) {
                                Label("مشاركة", systemImage: "square.and.arrow.up")
                                    .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                                    .frame(maxWidth: .infinity).padding(.vertical, 13)
                                    .background(AtharTheme.lavender)
                                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                            }
                        }
                    }
                }
            }
            if let savedNote { Athar150Note(text: savedNote) }
        }
        .navigationTitle("خلفيات خط").navigationBarTitleDisplayMode(.inline)
    }

    private func wallpaperArt(_ phrase: String) -> some View {
        ZStack {
            LinearGradient(colors: [AtharTheme.navyDeep, AtharTheme.navy, AtharTheme.periwinkle],
                           startPoint: .topTrailing, endPoint: .bottomLeading)
            Circle().fill(AtharTheme.gold.opacity(0.22)).frame(width: 260, height: 260).blur(radius: 40)
            VStack(spacing: 16) {
                Image(systemName: "moon.stars.fill").font(.system(size: 34)).foregroundStyle(AtharTheme.gold)
                Text(phrase)
                    .font(.custom("ScheherazadeNew-Bold", size: 34))
                    .foregroundStyle(.white).multilineTextAlignment(.center).lineSpacing(12)
                Text("أَثَر").font(AtharFont.headline).foregroundStyle(AtharTheme.gold)
            }
            .padding(28)
        }
        .frame(height: 420)
        .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
    }

    @MainActor
    private func save(_ phrase: String) {
        let renderer = ImageRenderer(content: wallpaperArt(phrase).frame(width: 390, height: 700))
        renderer.scale = 3
        guard let image = renderer.uiImage else { return }
        rendered = image
        UIImageWriteToSavedPhotosAlbum(image, nil, nil, nil)
        savedNote = "حُفظت الخلفية في صورك، ويمكنك مشاركتها من الزر المجاور."
        AtharHaptics.success()
    }
}

public struct ShareAyahMediaView: View {
    public init() {}
    @StateObject private var store = QuranStore.shared
    @State private var index = 0
    @State private var rendered: UIImage?

    private let picks: [(Int, String)] = [
        (94, "سورة الشرح"), (13, "سورة الرعد"), (2, "سورة البقرة"),
        (65, "سورة الطلاق"), (40, "سورة غافر"), (112, "سورة الإخلاص"),
    ]
    private var ayah: QuranAyah? {
        guard let surah = store.surah(number: picks[index].0) else { return nil }
        return surah.ayahs.first
    }

    public var body: some View {
        ExtrasScaffold(title: "مشاركة آية", subtitle: "بطاقة آية عمودية جاهزة للستوري والمشاركة، مع صوت التلاوة المدمج للسور القصيرة.") {
            Picker("السورة", selection: $index) {
                ForEach(Array(picks.enumerated()), id: \.offset) { item in
                    Text(item.element.1).tag(item.offset)
                }
            }
            .pickerStyle(.segmented)
            if let ayah {
                cardArt(ayah)
                HStack(spacing: 12) {
                    Button {
                        render(ayah)
                    } label: {
                        Label("تجهيز البطاقة", systemImage: "wand.and.stars")
                            .font(AtharFont.headline).foregroundStyle(.white)
                            .frame(maxWidth: .infinity).padding(.vertical, 14)
                            .background(AtharTheme.navy)
                            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                    }
                    if let rendered {
                        ShareLink(item: Image(uiImage: rendered),
                                  preview: SharePreview("آية من أَثَر", image: Image(uiImage: rendered))) {
                            Label("مشاركة", systemImage: "square.and.arrow.up")
                                .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                                .frame(maxWidth: .infinity).padding(.vertical, 14)
                                .background(AtharTheme.lavender)
                                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                        }
                    }
                }
                ShareLink(item: "\(ayah.displayText)\n— \(ayah.reference) · أَثَر") {
                    Label("مشاركة النص", systemImage: "text.quote").font(AtharFont.headline)
                }
            }
            Athar150Note(text: "البطاقة صورة عمودية ٩:١٦. تصدير فيديو متحرك غير مفعّل بعد؛ الصورة جاهزة للستوري والريلز كخلفية.")
        }
        .navigationTitle("مشاركة آية").navigationBarTitleDisplayMode(.inline)
    }

    private func cardArt(_ ayah: QuranAyah) -> some View {
        ZStack {
            if let image = UIImage(named: "story-night") {
                Image(uiImage: image).resizable().scaledToFill()
            } else {
                AtharTheme.navy
            }
            Color.black.opacity(0.28)
            VStack(spacing: 18) {
                Text(ayah.displayText)
                    .font(.custom("ScheherazadeNew-Bold", size: 32))
                    .foregroundStyle(.white).multilineTextAlignment(.center).lineSpacing(14)
                Text(ayah.reference).font(AtharFont.headline).foregroundStyle(AtharTheme.gold)
                Text("@nooralawwaleen").font(AtharFont.caption).foregroundStyle(.white.opacity(0.85))
            }
            .padding(30)
        }
        .frame(height: 520)
        .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
    }

    @MainActor
    private func render(_ ayah: QuranAyah) {
        let renderer = ImageRenderer(content: cardArt(ayah).frame(width: 390, height: 693))
        renderer.scale = 3
        rendered = renderer.uiImage
        AtharHaptics.success()
    }
}

// MARK: - 122 Audiobooks + 123 Noor podcast + 124 classes + 125 offline mosques

public struct AudiobooksView: View {
    public init() {}
    @StateObject private var speaker = AtharSpeaker.shared
    @StateObject private var audio = EmbeddedAudioPlayer.shared

    private let books: [(String, String, String)] = [
        ("الأربعون النووية", "قراءة صوتية مختصرة لأشهر الأحاديث", "إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى. الطهور شطر الإيمان، والحمد لله تملأ الميزان. الدين النصيحة."),
        ("حصن المسلم", "أذكار مختارة بصوت واضح", "أعوذ بكلمات الله التامات من شر ما خلق. بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم."),
        ("قصص الأنبياء", "ملخصات صوتية موثّقة", "قصة أصحاب الكهف، وسفينة نوح، ويوسف عليه السلام، وموسى والخضر، كما في شاشة القصص المصورة."),
    ]

    public var body: some View {
        ExtrasScaffold(title: "الكتب الصوتية", subtitle: "استماع صوتي داخل التطبيق، وتلاوة مدمجة للسور المختارة.") {
            ForEach(books, id: \.0) { book in
                HStack(spacing: 14) {
                    Button { speaker.speak(book.2, rate: 0.42) } label: {
                        Image(systemName: "play.circle.fill").font(.system(size: 42)).foregroundStyle(AtharTheme.navy)
                    }
                    .buttonStyle(.plain)
                    VStack(alignment: .leading, spacing: 4) {
                        Text(book.0).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                        Text(book.1).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    }
                    Spacer()
                }
                .padding(16).glassCard()
            }
            NavigationLink { EmbeddedRecitationView() } label: {
                Athar150Row(icon: "waveform", title: "تلاوة مدمجة", detail: "جزء عم وسور مختارة بصوت العفاسي بلا إنترنت.")
            }
            .buttonStyle(.plain)
            Button("إيقاف") { speaker.stop(); audio.stop() }
                .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
            Athar150Note(text: "الكتب الصوتية هنا قراءة آلية عربية لمختارات موثّقة، وليست تسجيلات بشرية كاملة للكتب.")
        }
        .navigationTitle("الكتب الصوتية").navigationBarTitleDisplayMode(.inline)
        .onDisappear { speaker.stop() }
    }
}

public struct NoorPodcastView: View {
    public init() {}
    public var body: some View {
        ExtrasScaffold(title: "بودكاست نور الأولين", subtitle: "حلقات ومقاطع «نور الأولين» على قنواتها الرسمية.") {
            Link(destination: URL(string: "https://www.youtube.com/@nooralawwaleen")!) {
                Athar150Row(icon: "play.rectangle.fill", title: "يوتيوب نور الأولين", detail: "@nooralawwaleen — قصص ومواعظ بلا موسيقى.")
            }
            .buttonStyle(.plain)
            Link(destination: URL(string: "https://www.instagram.com/nooralawwaleen")!) {
                Athar150Row(icon: "camera.fill", title: "إنستغرام نور الأولين", detail: "@nooralawwaleen — مقاطع يومية موثّقة المصدر.")
            }
            .buttonStyle(.plain)
            Link(destination: URL(string: "https://www.tiktok.com/@nooralawwaleen")!) {
                Athar150Row(icon: "music.note", title: "تيك توك نور الأولين", detail: "@nooralawwaleen — مقاطع قصيرة.")
            }
            .buttonStyle(.plain)
            Athar150Note(text: "لا يوجد بث بودكاست صوتي مستقل بعد؛ الروابط تفتح القنوات الرسمية، والمحتوى بلا موسيقى.")
        }
        .navigationTitle("بودكاست نور").navigationBarTitleDisplayMode(.inline)
    }
}

public struct ClassesScheduleView: View {
    public init() {}
    @State private var reminders: Set<String> = Set(Athar150Store.loadStrings("athar.classes.reminders"))

    private let classes: [(String, String, String)] = [
        ("درس التفسير", "الأحد بعد المغرب", "تفسير جزء عم من التفسير الميسر"),
        ("مجلس الحديث", "الثلاثاء بعد العشاء", "الأربعون النووية ورياض الصالحين"),
        ("حلقة الحفظ", "الخميس بعد الفجر", "تسميع ومراجعة مع خريطة الأخطاء"),
        ("سيرة وقصص", "الجمعة بعد العصر", "قصص الأنبياء والصحابة بالمصدر"),
        ("أحكام الصيام", "السبت قبل رمضان", "فقه الصيام وفضائله"),
    ]

    public var body: some View {
        ExtrasScaffold(title: "جدول الدروس", subtitle: "دروس أسبوعية مقترحة داخل التطبيق مع تذكير محلي.") {
            ForEach(classes, id: \.0) { item in
                HStack(spacing: 14) {
                    Image(systemName: "graduationcap.fill").font(.system(size: 24))
                        .foregroundStyle(AtharTheme.gold)
                        .frame(width: 50, height: 50)
                        .background(AtharTheme.lavender.opacity(0.7))
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                    VStack(alignment: .leading, spacing: 3) {
                        Text(item.0).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                        Text(item.1).font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                        Text(item.2).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    }
                    Spacer()
                    Toggle("", isOn: Binding(
                        get: { reminders.contains(item.0) },
                        set: { on in
                            if on { reminders.insert(item.0) } else { reminders.remove(item.0) }
                            Athar150Store.saveStrings(Array(reminders), "athar.classes.reminders")
                        }
                    ))
                    .labelsHidden().tint(AtharTheme.navy)
                }
                .padding(16).glassCard()
            }
            Athar150Note(text: "هذا جدول مقترح للدراسة الذاتية داخل أَثَر، وليس دروسًا مباشرة بمعلّم. فعّل التذكير وادرس من شاشات التفسير والحديث والحفظ.")
        }
        .navigationTitle("الدروس").navigationBarTitleDisplayMode(.inline)
    }
}

public struct OfflineMosquesView: View {
    public init() {}
    @State private var saved: [String] = Athar150Store.loadStrings("athar.mosques.offline")
    @State private var name = ""
    @State private var note = ""

    public var body: some View {
        ExtrasScaffold(title: "مساجد محفوظة أوفلاين", subtitle: "احفظ مساجدك المفضلة وملاحظاتها على الجهاز، وافتح البحث الحي عند الحاجة.") {
            VStack(spacing: 10) {
                TextField("اسم المسجد", text: $name).textFieldStyle(.roundedBorder)
                TextField("ملاحظة (حي، موقف، درس…)", text: $note).textFieldStyle(.roundedBorder)
                Button("حفظ أوفلاين") {
                    let clean = name.trimmingCharacters(in: .whitespaces)
                    guard !clean.isEmpty else { return }
                    saved.append(note.isEmpty ? clean : "\(clean) — \(note)")
                    Athar150Store.saveStrings(saved, "athar.mosques.offline")
                    name = ""; note = ""
                    AtharHaptics.success()
                }
                .font(AtharFont.headline).foregroundStyle(.white)
                .frame(maxWidth: .infinity).padding(.vertical, 14)
                .background(AtharTheme.navy).clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .padding(16).glassCard()

            if saved.isEmpty {
                Athar150Note(text: "لا مساجد محفوظة بعد. ابحث حيًا من «أقرب مسجد» ثم احفظ ما يعجبك هنا ليعمل بلا إنترنت.")
            }
            ForEach(saved, id: \.self) { item in
                HStack(spacing: 12) {
                    Image(systemName: "building.2.fill").foregroundStyle(AtharTheme.gold)
                    Text(item).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                    Spacer()
                    Button {
                        saved.removeAll { $0 == item }
                        Athar150Store.saveStrings(saved, "athar.mosques.offline")
                    } label: {
                        Image(systemName: "trash").foregroundStyle(AtharTheme.muted)
                    }
                }
                .padding(16).glassCard()
            }
            NavigationLink { NearbyMosquesView() } label: {
                Athar150Row(icon: "mappin.and.ellipse", title: "أقرب مسجد (بحث حي)", detail: "بحث مباشر حول موقعك عند الضغط فقط.")
            }
            .buttonStyle(.plain)
            Athar150Note(text: "القائمة المحفوظة تعمل أوفلاين؛ الخريطة الحية تحتاج إنترنت وموقعًا، ولا نخترع مساجد غير موجودة.")
        }
        .navigationTitle("مساجد أوفلاين").navigationBarTitleDisplayMode(.inline)
    }
}
