import SwiftUI
import AVFoundation
import UIKit

// MARK: - 101 Embedded adhan

public struct EmbeddedAdhanView: View {
    public init() {}
    @StateObject private var player = EmbeddedAudioPlayer.shared
    @AppStorage("athar.adhan.embeddedChoice") private var choice = 1

    private let names = ["أذان ١", "أذان ٢", "أذان ٣", "أذان ٤"]

    public var body: some View {
        ExtrasScaffold(title: "الأذان المدمج", subtitle: "أربعة أصوات أذان داخل التطبيق نفسه، تعمل بلا إنترنت.") {
            ForEach(1...4, id: \.self) { index in
                HStack(spacing: 14) {
                    Button {
                        choice = index
                        player.toggle(resource: "adhan-\(index)", id: "adhan-\(index)")
                    } label: {
                        Image(systemName: player.playingID == "adhan-\(index)" ? "stop.circle.fill" : "play.circle.fill")
                            .font(.system(size: 40))
                            .foregroundStyle(AtharTheme.navy)
                    }
                    .buttonStyle(.plain)
                    VStack(alignment: .leading, spacing: 4) {
                        Text(names[index - 1]).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                        Text(choice == index ? "الصوت المختار للتنبيه" : "اضغط للاستماع والاختيار")
                            .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    }
                    Spacer()
                    if choice == index {
                        Image(systemName: "checkmark.circle.fill").foregroundStyle(AtharTheme.gold)
                    }
                }
                .padding(16).glassCard()
            }
            Athar150Note(text: "ملفات الأذان مدمجة في حزمة التطبيق (نحو ٣٫٢ ميغا). تنبيهات الصلاة تستخدم صوت النظام؛ اختيارك هنا محفوظ لتشغيل الأذان داخل التطبيق.")
        }
        .navigationTitle("الأذان المدمج").navigationBarTitleDisplayMode(.inline)
        .onDisappear { player.stop() }
    }
}

// MARK: - 102 Embedded recitation

public struct EmbeddedRecitationView: View {
    public init() {}
    @StateObject private var player = EmbeddedAudioPlayer.shared
    @StateObject private var store = QuranStore.shared
    @StateObject private var downloader = RecitationDownloader.shared

    private let embedded: [Int] = [1, 36, 55, 56, 67] + Array(78...114)

    public var body: some View {
        ExtrasScaffold(title: "التلاوة المدمجة", subtitle: "الفاتحة ويس والرحمن والواقعة والملك وجزء عم كاملًا بصوت مشاري العفاسي، داخل التطبيق بلا إنترنت.") {
            Athar150Note(text: "المدمج الآن ٤٢ سورة (نحو ١٢٧ ميغا). بقية السور تُنزَّل كحزم كاملة من شاشة «تنزيل التلاوة أوفلاين» وتبقى على جهازك.")
            ForEach(embedded, id: \.self) { number in
                HStack(spacing: 14) {
                    Button {
                        player.toggle(resource: "recitation-alafasy-\(number)", id: "rec-\(number)")
                    } label: {
                        Image(systemName: player.playingID == "rec-\(number)" ? "stop.circle.fill" : "play.circle.fill")
                            .font(.system(size: 38)).foregroundStyle(AtharTheme.navy)
                    }
                    .buttonStyle(.plain)
                    VStack(alignment: .leading, spacing: 3) {
                        Text(store.surah(number: number)?.name ?? "سورة \(number)")
                            .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                        Text("مدمجة · بلا إنترنت").font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                    }
                    Spacer()
                    Text("\(number)").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                }
                .padding(14).glassCard()
            }
            NavigationLink { RecitationDownloadsView() } label: {
                Label("تنزيل بقية السور كحزم كاملة", systemImage: "arrow.down.circle.fill")
                    .font(AtharFont.headline).foregroundStyle(.white)
                    .frame(maxWidth: .infinity).padding(.vertical, 16)
                    .background(AtharTheme.navy)
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            }
            .buttonStyle(.plain)
        }
        .navigationTitle("التلاوة المدمجة").navigationBarTitleDisplayMode(.inline)
        .onDisappear { player.stop() }
    }
}

// MARK: - 103 Multiple tafsir

public struct MultiTafsirView: View {
    public init() {}
    @StateObject private var store = QuranStore.shared
    @StateObject private var tafsir = MultiTafsirStore.shared
    @State private var edition: TafsirEdition = .jalalayn
    @State private var surahNumber = 1
    @State private var ayahNumber = 1

    private var global: Int {
        guard let surah = store.surah(number: surahNumber) else { return 1 }
        let index = min(max(ayahNumber, 1), surah.ayahs.count) - 1
        return surah.ayahs[index].global
    }
    private var ayah: QuranAyah? { store.ayah(global: global) }

    public var body: some View {
        ExtrasScaffold(title: "تفاسير متعددة", subtitle: "خمسة تفاسير كاملة مدمجة لكل آية: الميسر، الجلالين، الوسيط، البغوي، القرطبي.") {
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(TafsirEdition.allCases) { item in
                        Button { edition = item; tafsir.load(item) } label: {
                            Text(item.title)
                                .font(AtharFont.caption.weight(.semibold))
                                .foregroundStyle(edition == item ? .white : AtharTheme.navy)
                                .padding(.horizontal, 16).padding(.vertical, 9)
                                .background(edition == item ? AtharTheme.navy : AtharTheme.lavender)
                                .clipShape(Capsule())
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
            HStack(spacing: 12) {
                Stepper("السورة \(surahNumber)", value: $surahNumber, in: 1...114)
                Stepper("الآية \(ayahNumber)", value: $ayahNumber, in: 1...286)
            }
            .font(AtharFont.body).foregroundStyle(AtharTheme.navy)
            .padding(16).glassCard()

            if let ayah {
                VStack(alignment: .leading, spacing: 12) {
                    Text(ayah.reference).font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                    Text(ayah.displayText)
                        .font(.custom("ScheherazadeNew-Regular", size: 26))
                        .foregroundStyle(AtharTheme.navy).lineSpacing(10)
                    Divider()
                    Text(edition.title).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    if let text = tafsir.text(edition, global: global) {
                        Text(text).font(.system(size: 17)).foregroundStyle(AtharTheme.navy).lineSpacing(7)
                    } else {
                        HStack(spacing: 10) {
                            ProgressView()
                            Text("جارٍ تحميل التفسير المدمج…").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                        }
                    }
                }
                .padding(20).glassCard()
            }
            Athar150Note(text: "كل تفسير ٦٢٣٦ مدخلًا بعدد الآيات، مصدره مكتبة alquran.cloud المفتوحة. تفسير «تنوير المقباس» لم يُضمَّن لعدم ثبوت نسبته لابن عباس رضي الله عنهما.")
        }
        .navigationTitle("التفاسير").navigationBarTitleDisplayMode(.inline)
        .onAppear { tafsir.load(edition) }
    }
}

// MARK: - 104 + 105 Full hadith collections

public struct FullHadithView: View {
    public init() {}
    @StateObject private var store = FullHadithStore.shared
    @State private var collection: FullHadithCollection = .bukhari
    @State private var query = ""
    @State private var shown = 60

    private var all: [FullHadith] { store.loaded[collection.rawValue] ?? [] }
    private var filtered: [FullHadith] {
        let text = query.trimmingCharacters(in: .whitespaces)
        if text.isEmpty { return all }
        if let number = Int(text) { return all.filter { $0.number == number } }
        return all.filter { $0.text.contains(text) }
    }

    public var body: some View {
        ExtrasScaffold(title: "كتب الحديث الكاملة", subtitle: "صحيح البخاري وصحيح مسلم ورياض الصالحين بنصوصها الكاملة المدمجة، مع بحث برقم الحديث أو كلمة.") {
            HStack(spacing: 8) {
                ForEach(FullHadithCollection.allCases) { item in
                    Button {
                        collection = item
                        shown = 60
                        store.load(item)
                    } label: {
                        Text(item.title)
                            .font(AtharFont.caption.weight(.semibold))
                            .foregroundStyle(collection == item ? .white : AtharTheme.navy)
                            .padding(.horizontal, 14).padding(.vertical, 9)
                            .background(collection == item ? AtharTheme.navy : AtharTheme.lavender)
                            .clipShape(Capsule())
                    }
                    .buttonStyle(.plain)
                }
            }
            TextField("ابحث برقم أو كلمة…", text: $query)
                .textFieldStyle(.roundedBorder)
                .onChange(of: query) { _, _ in shown = 60 }
            Athar150Note(text: collection.sourceNote + " النتائج: \(filtered.count)")
            if all.isEmpty {
                HStack(spacing: 10) {
                    ProgressView()
                    Text("جارٍ تحميل الكتاب المدمج…").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                }
                .padding(16).glassCard()
            }
            ForEach(Array(filtered.prefix(shown))) { hadith in
                VStack(alignment: .leading, spacing: 8) {
                    HStack {
                        Text("\(collection.title) · \(hadith.number)")
                            .font(AtharFont.caption.weight(.semibold)).foregroundStyle(AtharTheme.gold)
                        Spacer()
                        Text(hadith.book).font(AtharFont.caption).foregroundStyle(AtharTheme.muted).lineLimit(1)
                    }
                    Text(hadith.text).font(.system(size: 16)).foregroundStyle(AtharTheme.navy).lineSpacing(6)
                    ShareLink(item: "\(hadith.text)\n— \(collection.title) \(hadith.number)") {
                        Label("مشاركة", systemImage: "square.and.arrow.up").font(AtharFont.caption)
                    }
                }
                .padding(16).glassCard()
            }
            if filtered.count > shown {
                Button("عرض المزيد") { shown += 60 }
                    .font(AtharFont.headline).foregroundStyle(.white)
                    .frame(maxWidth: .infinity).padding(.vertical, 14)
                    .background(AtharTheme.navy)
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            }
        }
        .navigationTitle("الحديث الكامل").navigationBarTitleDisplayMode(.inline)
        .onAppear { store.load(collection) }
    }
}

// MARK: - 106 Illustrated stories

public struct IllustratedStoriesView: View {
    public init() {}

    private struct Story: Identifiable {
        let id: Int; let title: String; let art: String; let body: String; let source: String; let lesson: String
    }

    private let stories: [Story] = [
        .init(id: 1, title: "أصحاب الكهف", art: "story-cave",
              body: "فتية آمنوا بربهم واعتزلوا قومهم إلى كهف، فأنامهم الله سنين عددًا ثم بعثهم آية للناس. قال تعالى: ﴿إِنَّهُمْ فِتْيَةٌ آمَنُوا بِرَبِّهِمْ وَزِدْنَاهُمْ هُدًى﴾.",
              source: "سورة الكهف، الآيات 9–26", lesson: "من ترك شيئًا لله عوّضه الله خيرًا منه."),
        .init(id: 2, title: "سفينة نوح عليه السلام", art: "story-sea",
              body: "دعا نوح قومه ألف سنة إلا خمسين عامًا، ثم أمره الله بصنع الفلك، فنجا من آمن وغرق المكذبون. ﴿وَقُل رَّبِّ أَنزِلْنِي مُنزَلًا مُّبَارَكًا وَأَنتَ خَيْرُ الْمُنزِلِينَ﴾.",
              source: "سورة هود، الآيات 25–48", lesson: "النجاة في طاعة الله ولو طال الطريق."),
        .init(id: 3, title: "يوسف عليه السلام والجب", art: "story-desert",
              body: "أُلقي يوسف في الجب صغيرًا، ثم صار على خزائن الأرض، وعفا عن إخوته قائلًا: ﴿لَا تَثْرِيبَ عَلَيْكُمُ الْيَوْمَ﴾. قصة الصبر والعفو وحسن العاقبة للمتقين.",
              source: "سورة يوسف", lesson: "العاقبة للصبر والعفو."),
        .init(id: 4, title: "صاحب الجنتين", art: "story-garden",
              body: "رجل آتاه الله جنتين فاغتر بماله وقال ما أظن أن تبيد هذه أبدًا، فأصبحت خاوية على عروشها. ﴿وَقُلِ الْحَقُّ مِن رَّبِّكُمْ﴾.",
              source: "سورة الكهف، الآيات 32–44", lesson: "المال زينة زائلة، والباقيات الصالحات خير."),
        .init(id: 5, title: "موسى والخضر عليهما السلام", art: "story-river",
              body: "رحل موسى لطلب العلم فتعلم من الخضر أن وراء الأقدار حكمًا خفية: خرق السفينة، وقتل الغلام، وإقامة الجدار. ﴿وَمَا فَعَلْتُهُ عَنْ أَمْرِي﴾.",
              source: "سورة الكهف، الآيات 60–82", lesson: "اصبر على ما لم تُحط به خبرًا."),
        .init(id: 6, title: "ذو القرنين والسد", art: "story-mountain",
              body: "مكّن الله لذي القرنين في الأرض، فبنى سدًا بين جبلين حماية للناس من يأجوج ومأجوج، وقال: ﴿هَٰذَا رَحْمَةٌ مِّن رَّبِّي﴾.",
              source: "سورة الكهف، الآيات 83–98", lesson: "القوة أمانة تُستخدم لنفع الناس."),
        .init(id: 7, title: "أصحاب الأخدود", art: "story-city",
              body: "قُتل المؤمنون في الأخدود لثباتهم على الإيمان، فخلّد الله ذكرهم في سورة البروج: ﴿وَمَا نَقَمُوا مِنْهُمْ إِلَّا أَن يُؤْمِنُوا بِاللَّهِ الْعَزِيزِ الْحَمِيدِ﴾.",
              source: "سورة البروج؛ صحيح مسلم (3005)", lesson: "الثبات على الحق ولو غلا الثمن."),
        .init(id: 8, title: "ليلة الهجرة", art: "story-night",
              body: "خرج النبي ﷺ وصاحبه أبو بكر إلى غار ثور، وقال لصاحبه: ﴿لَا تَحْزَنْ إِنَّ اللَّهَ مَعَنَا﴾، فأنزل الله سكينته وأيّده بجنود لم تروها.",
              source: "سورة التوبة، الآية 40؛ صحيح البخاري (3615)", lesson: "معية الله تكفي من توكل عليه."),
    ]

    public var body: some View {
        ExtrasScaffold(title: "قصص مصورة", subtitle: "قصص قرآنية موثّقة بالمصدر مع رسوم أَثَر الخاصة، بلا تصوير للأنبياء أو الصحابة.") {
            ForEach(stories) { story in
                NavigationLink {
                    ExtrasScaffold(title: story.title, subtitle: story.source) {
                        if let image = UIImage(named: story.art) {
                            Image(uiImage: image).resizable().scaledToFit()
                                .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
                        }
                        Text(story.body).font(.system(size: 18)).foregroundStyle(AtharTheme.navy).lineSpacing(8)
                            .padding(20).glassCard()
                        Athar150Row(icon: "sparkles", title: "العبرة", detail: story.lesson)
                    }
                    .navigationTitle(story.title).navigationBarTitleDisplayMode(.inline)
                } label: {
                    VStack(alignment: .leading, spacing: 0) {
                        if let image = UIImage(named: story.art) {
                            Image(uiImage: image).resizable().scaledToFill()
                                .frame(height: 170).clipped()
                        }
                        HStack {
                            VStack(alignment: .leading, spacing: 3) {
                                Text(story.title).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                                Text(story.source).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                            }
                            Spacer()
                            Image(systemName: "chevron.left").foregroundStyle(AtharTheme.muted)
                        }
                        .padding(16)
                    }
                    .background(Color.white)
                    .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
                    .shadow(color: AtharTheme.cardShadow, radius: 14, x: 0, y: 5)
                }
                .buttonStyle(.plain)
            }
        }
        .navigationTitle("قصص مصورة").navigationBarTitleDisplayMode(.inline)
    }
}
