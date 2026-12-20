import SwiftUI
import UIKit

/// Adhkar from Hisn al-Muslim (حصن المسلم) — well-known texts, each with
/// its source and prescribed repeat count. Nothing here is generated.
enum AtharAzkarCategory: String, CaseIterable, Identifiable {
    case morning, evening, afterPrayer, sleep, waking
    var id: String { rawValue }
    var title: String {
        switch self {
        case .morning: return "الصباح"
        case .evening: return "المساء"
        case .afterPrayer: return "بعد الصلاة"
        case .sleep: return "النوم"
        case .waking: return "الاستيقاظ"
        }
    }
    var icon: String {
        switch self {
        case .morning: return "sun.max.fill"
        case .evening: return "moon.fill"
        case .afterPrayer: return "hands.sparkles.fill"
        case .sleep: return "bed.double.fill"
        case .waking: return "sunrise.fill"
        }
    }
}

struct AtharAzkarItem: Identifiable {
    let id: String
    let text: String
    let source: String
    let repeats: Int
}

enum AtharAzkarCatalog {
    private static let kursi = "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ"
    private static let sayyidIstighfar = "اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك عليّ، وأبوء بذنبي فاغفر لي، فإنه لا يغفر الذنوب إلا أنت"
    private static let raditu = "رضيت بالله ربًا، وبالإسلام دينًا، وبمحمد صلى الله عليه وسلم نبيًا"
    private static let bismillahLaYadurr = "بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم"
    private static let laIlaha = "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد، وهو على كل شيء قدير"

    static func items(for category: AtharAzkarCategory) -> [AtharAzkarItem] {
        switch category {
        case .morning:
            return [
                .init(id: "m-kursi", text: kursi,
                      source: "سورة البقرة، الآية 255 — رواه النسائي في عمل اليوم والليلة", repeats: 1),
                .init(id: "m-asbahna",
                      text: "أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير، ربِّ أسألك خير ما في هذا اليوم وخير ما بعده، وأعوذ بك من شر ما في هذا اليوم وشر ما بعده، ربِّ أعوذ بك من الكسل وسوء الكِبَر، ربِّ أعوذ بك من عذاب في النار وعذاب في القبر",
                      source: "رواه مسلم", repeats: 1),
                .init(id: "m-bika",
                      text: "اللهم بك أصبحنا، وبك أمسينا، وبك نحيا، وبك نموت، وإليك النشور",
                      source: "رواه الترمذي", repeats: 1),
                .init(id: "m-sayyid", text: sayyidIstighfar,
                      source: "رواه البخاري", repeats: 1),
                .init(id: "m-raditu", text: raditu,
                      source: "رواه أبو داود والترمذي", repeats: 3),
                .init(id: "m-bismillah", text: bismillahLaYadurr,
                      source: "رواه أبو داود والترمذي", repeats: 3),
                .init(id: "m-lailaha", text: laIlaha,
                      source: "رواه أبو داود", repeats: 10),
                .init(id: "m-subhan",
                      text: "سبحان الله وبحمده عدد خلقه، ورضا نفسه، وزنة عرشه، ومداد كلماته",
                      source: "رواه مسلم", repeats: 3),
                .init(id: "m-ilm",
                      text: "اللهم إني أسألك علمًا نافعًا، ورزقًا طيبًا، وعملًا متقبلًا",
                      source: "رواه ابن ماجه", repeats: 1),
            ]
        case .evening:
            return [
                .init(id: "e-kursi", text: kursi,
                      source: "سورة البقرة، الآية 255 — رواه النسائي في عمل اليوم والليلة", repeats: 1),
                .init(id: "e-amsayna",
                      text: "أمسينا وأمسى الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير، ربِّ أسألك خير ما في هذه الليلة وخير ما بعدها، وأعوذ بك من شر ما في هذه الليلة وشر ما بعدها، ربِّ أعوذ بك من الكسل وسوء الكِبَر، ربِّ أعوذ بك من عذاب في النار وعذاب في القبر",
                      source: "رواه مسلم", repeats: 1),
                .init(id: "e-bika",
                      text: "اللهم بك أمسينا، وبك أصبحنا، وبك نحيا، وبك نموت، وإليك المصير",
                      source: "رواه الترمذي", repeats: 1),
                .init(id: "e-sayyid", text: sayyidIstighfar,
                      source: "رواه البخاري", repeats: 1),
                .init(id: "e-raditu", text: raditu,
                      source: "رواه أبو داود والترمذي", repeats: 3),
                .init(id: "e-bismillah", text: bismillahLaYadurr,
                      source: "رواه أبو داود والترمذي", repeats: 3),
                .init(id: "e-audhu",
                      text: "أعوذ بكلمات الله التامات من شر ما خلق",
                      source: "رواه مسلم", repeats: 3),
                .init(id: "e-nima",
                      text: "اللهم ما أمسى بي من نعمة أو بأحد من خلقك فمنك وحدك لا شريك لك، فلك الحمد ولك الشكر",
                      source: "رواه أبو داود", repeats: 1),
                .init(id: "e-subhan",
                      text: "سبحان الله وبحمده",
                      source: "رواه مسلم", repeats: 100),
            ]
        case .afterPrayer:
            return [
                .init(id: "p-istighfar", text: "أستغفر الله",
                      source: "رواه مسلم", repeats: 3),
                .init(id: "p-salam",
                      text: "اللهم أنت السلام، ومنك السلام، تباركت يا ذا الجلال والإكرام",
                      source: "رواه مسلم", repeats: 1),
                .init(id: "p-lailaha",
                      text: laIlaha + "، اللهم لا مانع لما أعطيت، ولا معطي لما منعت، ولا ينفع ذا الجَدِّ منك الجَدّ",
                      source: "متفق عليه", repeats: 1),
                .init(id: "p-kursi", text: kursi,
                      source: "سورة البقرة، الآية 255 — رواه النسائي في عمل اليوم والليلة", repeats: 1),
                .init(id: "p-subhan", text: "سبحان الله",
                      source: "رواه مسلم", repeats: 33),
                .init(id: "p-hamd", text: "الحمد لله",
                      source: "رواه مسلم", repeats: 33),
                .init(id: "p-akbar", text: "الله أكبر",
                      source: "رواه مسلم", repeats: 33),
            ]
        case .sleep:
            return [
                .init(id: "s-bismika", text: "باسمك اللهم أموت وأحيا",
                      source: "رواه البخاري", repeats: 1),
                .init(id: "s-qini", text: "اللهم قِنِي عذابك يوم تبعث عبادك",
                      source: "رواه أبو داود والترمذي", repeats: 3),
                .init(id: "s-janbi",
                      text: "باسمك ربي وضعت جنبي، وبك أرفعه، فإن أمسكت نفسي فارحمها، وإن أرسلتها فاحفظها بما تحفظ به عبادك الصالحين",
                      source: "متفق عليه", repeats: 1),
                .init(id: "s-aslamtu",
                      text: "اللهم أسلمت نفسي إليك، وفوّضت أمري إليك، ووجّهت وجهي إليك، وألجأت ظهري إليك، رغبةً ورهبةً إليك، لا ملجأ ولا منجا منك إلا إليك، آمنت بكتابك الذي أنزلت، وبنبيك الذي أرسلت",
                      source: "متفق عليه", repeats: 1),
                .init(id: "s-subhan", text: "سبحان الله",
                      source: "متفق عليه", repeats: 33),
                .init(id: "s-hamd", text: "الحمد لله",
                      source: "متفق عليه", repeats: 33),
                .init(id: "s-akbar", text: "الله أكبر",
                      source: "متفق عليه", repeats: 34),
                .init(id: "s-baqara",
                      text: "آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِّن رُّسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ ۝ لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنتَ مَوْلَانَا فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ",
                      source: "سورة البقرة، الآيتان 285–286 — متفق عليه", repeats: 1),
            ]
        case .waking:
            return [
                .init(id: "w-hamd",
                      text: "الحمد لله الذي أحيانا بعد ما أماتنا، وإليه النشور",
                      source: "رواه البخاري", repeats: 1),
                .init(id: "w-taarra",
                      text: laIlaha + "، سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر، ولا حول ولا قوة إلا بالله العلي العظيم، ربِّ اغفر لي",
                      source: "رواه البخاري", repeats: 1),
                .init(id: "w-afani",
                      text: "الحمد لله الذي عافاني في جسدي، وردّ عليّ روحي، وأذن لي بذكره",
                      source: "رواه الترمذي", repeats: 1),
                .init(id: "w-imran",
                      text: "إِنَّ فِي خَلْقِ السَّمَاوَاتِ وَالْأَرْضِ وَاخْتِلَافِ اللَّيْلِ وَالنَّهَارِ لَآيَاتٍ لِّأُولِي الْأَلْبَابِ",
                      source: "سورة آل عمران، الآية 190 — متفق عليه", repeats: 1),
            ]
        }
    }
}

// MARK: - View

public struct AzkarView: View {
    public init(initialCategoryRaw: String = "morning") {
        _category = State(initialValue:
            AtharAzkarCategory(rawValue: initialCategoryRaw) ?? .morning)
    }

    @State private var category: AtharAzkarCategory
    @State private var remaining: [String: Int] = [:]
    @State private var showFavoritesOnly = false
    @State private var justCompleted = false

    @AppStorage("azkar.favorites") private var favoritesRaw: String = ""
    @AppStorage(AtharStorage.morningAzkarDone) private var morningDoneDate: String = ""
    @AppStorage(AtharStorage.eveningAzkarDone) private var eveningDoneDate: String = ""

    private var items: [AtharAzkarItem] { AtharAzkarCatalog.items(for: category) }
    private var visibleItems: [AtharAzkarItem] {
        showFavoritesOnly ? items.filter { favorites.contains($0.id) } : items
    }
    private var favorites: Set<String> {
        Set(favoritesRaw.split(separator: ",").map(String.init))
    }
    private var totalRepeats: Int { items.reduce(0) { $0 + $1.repeats } }
    private var doneRepeats: Int {
        items.reduce(0) { $0 + ($1.repeats - (remaining[$1.id] ?? $1.repeats)) }
    }
    private var progress: Double {
        totalRepeats == 0 ? 0 : Double(doneRepeats) / Double(totalRepeats)
    }
    private var isComplete: Bool { !items.isEmpty && doneRepeats == totalRepeats }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                AtharPageHeader(title: "الأذكار",
                               subtitle: "اضغط الذكر أو الزر الكبير بعد كل مرة تقوله")

                categoryChips
                progressCard

                if justCompleted {
                    Label("تقبّل الله — أُنجزت أذكار \(category.title)",
                          systemImage: "checkmark.seal.fill")
                        .font(AtharFont.headline)
                        .foregroundStyle(AtharTheme.gold)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(16)
                        .atharCard()
                }

                Toggle(isOn: $showFavoritesOnly) {
                    Label("المفضلة فقط", systemImage: "star.fill")
                        .font(AtharFont.body)
                        .foregroundStyle(AtharTheme.navy)
                }
                .tint(AtharTheme.gold)
                .padding(16)
                .atharCard()

                if visibleItems.isEmpty {
                    Text("لا توجد أذكار مفضلة في هذا القسم بعد — اضغط النجمة على أي ذكر لإضافته.")
                        .font(AtharFont.body)
                        .foregroundStyle(AtharTheme.muted)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(20)
                        .atharCard()
                }

                ForEach(visibleItems) { item in
                    azkarCard(item)
                }

                Button {
                    resetSession()
                } label: {
                    Label("إعادة الجلسة", systemImage: "arrow.counterclockwise")
                        .font(AtharFont.headline)
                        .foregroundStyle(AtharTheme.navy)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .atharCard()
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 24)
            .padding(.bottom, 120)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .onAppear { if remaining.isEmpty { resetSession() } }
        .onChange(of: category) { _, _ in resetSession() }
    }

    private var categoryChips: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 10) {
                ForEach(AtharAzkarCategory.allCases) { cat in
                    Button {
                        category = cat
                    } label: {
                        Label(cat.title, systemImage: cat.icon)
                            .font(.system(size: 15, weight: .semibold))
                            .foregroundStyle(category == cat ? .white : AtharTheme.navy)
                            .padding(.horizontal, 16)
                            .padding(.vertical, 14)
                            .background(category == cat ? AtharTheme.navy : Color.white)
                            .clipShape(Capsule())
                            .shadow(color: AtharTheme.cardShadow, radius: 8, x: 0, y: 3)
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.vertical, 2)
        }
    }

    private var progressCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("أذكار \(category.title)")
                    .font(AtharFont.headline)
                    .foregroundStyle(AtharTheme.navy)
                Spacer()
                Text("\(doneRepeats) من \(totalRepeats)")
                    .font(.system(size: 15, weight: .bold).monospacedDigit())
                    .foregroundStyle(AtharTheme.gold)
            }
            ProgressView(value: progress)
                .tint(AtharTheme.gold)
            Button { decrementFirstUnfinished() } label: {
                Label(isComplete ? "أُنجزت كلها — تقبّل الله" : "اضغط للتسبيح",
                      systemImage: isComplete ? "checkmark.seal.fill" : "hand.tap.fill")
                    .font(.system(size: 19, weight: .bold))
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 18)
                    .background(isComplete ? AtharTheme.gold : AtharTheme.navy)
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            }
            .buttonStyle(.plain)
            .disabled(isComplete)
            .accessibilityLabel("عدّاد بلمسة واحدة")
            Text("أو اضغط على أي ذكر نفسه لينقص عدّاده.")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
        .atharCard()
    }

    private func azkarCard(_ item: AtharAzkarItem) -> some View {
        let left = remaining[item.id] ?? item.repeats
        let finished = left == 0
        return VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top) {
                Text(item.text)
                    .font(.system(size: 19, weight: .medium))
                    .foregroundStyle(finished ? AtharTheme.muted : AtharTheme.navy)
                    .lineSpacing(7)
                    .frame(maxWidth: .infinity, alignment: .leading)
                Button {
                    toggleFavorite(item.id)
                } label: {
                    Image(systemName: favorites.contains(item.id) ? "star.fill" : "star")
                        .font(.system(size: 20))
                        .foregroundStyle(AtharTheme.gold)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(favorites.contains(item.id)
                                    ? "إزالة من المفضلة" : "إضافة إلى المفضلة")
            }
            HStack {
                Text(item.source)
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                Spacer()
                if finished {
                    Label("تم", systemImage: "checkmark.circle.fill")
                        .font(AtharFont.headline)
                        .foregroundStyle(AtharTheme.gold)
                } else {
                    Text("المتبقي \(left) من \(item.repeats)")
                        .font(.system(size: 15, weight: .bold).monospacedDigit())
                        .foregroundStyle(AtharTheme.navy)
                        .padding(.horizontal, 14)
                        .padding(.vertical, 8)
                        .background(AtharTheme.lavender)
                        .clipShape(Capsule())
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
        .atharCard()
        .opacity(finished ? 0.75 : 1)
        .contentShape(Rectangle())
        .onTapGesture { decrement(item) }
        .accessibilityHint(finished ? "أُنجز" : "اضغط على الذكر لإنقاص العدّاد")
    }

    // MARK: Actions

    private func resetSession() {
        remaining = Dictionary(uniqueKeysWithValues: items.map { ($0.id, $0.repeats) })
        justCompleted = false
    }

    private func decrement(_ item: AtharAzkarItem) {
        let left = remaining[item.id] ?? item.repeats
        guard left > 0 else { return }
        remaining[item.id] = left - 1
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        if isComplete {
            UINotificationFeedbackGenerator().notificationOccurred(.success)
            justCompleted = true
            // Persist completion date so Home can show today's status.
            switch category {
            case .morning: morningDoneDate = AtharStorage.dayKey()
            case .evening: eveningDoneDate = AtharStorage.dayKey()
            case .afterPrayer, .sleep, .waking: break
            }
        }
    }

    private func decrementFirstUnfinished() {
        if let item = visibleItems.first(where: { (remaining[$0.id] ?? $0.repeats) > 0 }) {
            decrement(item)
        }
    }

    private func toggleFavorite(_ id: String) {
        var favs = favorites
        if favs.contains(id) { favs.remove(id) } else { favs.insert(id) }
        favoritesRaw = favs.sorted().joined(separator: ",")
    }
}
