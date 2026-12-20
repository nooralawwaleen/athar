import SwiftUI
import MapKit

// MARK: - 139 Arabic path + 140 vocab flashcards + 141 grammar + 142 calligraphy

public struct ArabicPathView: View {
    public init() {}
    @StateObject private var speaker = AtharSpeaker.shared
    @State private var done: Set<String> = Set(Athar150Store.loadStrings("athar.arabic.done"))

    private let stages: [(String, String)] = [
        ("الحروف وأصواتها", "ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن هـ و ي"),
        ("الحركات القصيرة", "فتحة وكسرة وضمة وسكون وشدة وتنوين"),
        ("كلمات يومية", "السلام، الصلاة، المسجد، الكتاب، الماء، النور"),
        ("جمل بسيطة", "أنا أقرأ القرآن. نحن نصلي في المسجد."),
        ("قراءة قصار السور", "الإخلاص والفلق والناس والكوثر والعصر"),
        ("فهم معاني الفاتحة", "الحمد، الرحمن، مالك يوم الدين، الصراط المستقيم"),
    ]

    public var body: some View {
        ExtrasScaffold(title: "مسار تعلم العربية", subtitle: "من الحروف إلى قراءة قصار السور، مرحلة بعد مرحلة.") {
            ForEach(Array(stages.enumerated()), id: \.offset) { item in
                HStack(alignment: .top, spacing: 14) {
                    Button {
                        if done.contains(item.element.0) { done.remove(item.element.0) }
                        else { done.insert(item.element.0); AtharHaptics.success() }
                        Athar150Store.saveStrings(Array(done), "athar.arabic.done")
                    } label: {
                        Image(systemName: done.contains(item.element.0) ? "checkmark.circle.fill" : "circle")
                            .font(.system(size: 28))
                            .foregroundStyle(done.contains(item.element.0) ? AtharTheme.gold : AtharTheme.muted)
                    }
                    .buttonStyle(.plain)
                    VStack(alignment: .leading, spacing: 5) {
                        Text("\(item.offset + 1). \(item.element.0)")
                            .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                        Text(item.element.1).font(.system(size: 19)).foregroundStyle(AtharTheme.muted).lineSpacing(6)
                    }
                    Spacer()
                    Button { speaker.speak(item.element.1, rate: 0.36) } label: {
                        Image(systemName: "speaker.wave.2.fill").foregroundStyle(AtharTheme.navy)
                    }
                    .buttonStyle(.plain)
                }
                .padding(16).glassCard()
            }
            Athar150Note(text: "مناسب للأطفال والمبتدئين؛ الصوت قراءة آلية عربية للتدريب على النطق.")
        }
        .navigationTitle("تعلم العربية").navigationBarTitleDisplayMode(.inline)
        .onDisappear { speaker.stop() }
    }
}

public struct VocabFlashcardsView: View {
    public init() {}
    @StateObject private var speaker = AtharSpeaker.shared
    @State private var index = 0
    @State private var flipped = false
    @State private var known: Set<Int> = Set(Athar150Store.loadDict("athar.vocab.known").keys.compactMap { Int($0) })

    private let cards: [(String, String, String)] = [
        ("ٱلْحَمْدُ", "الثناء والشكر لله", "الفاتحة ٢"),
        ("ٱلرَّحْمَٰنِ", "واسع الرحمة لجميع الخلق", "الفاتحة ٣"),
        ("ٱلصِّرَٰطَ", "الطريق الواضح المستقيم", "الفاتحة ٦"),
        ("ٱلْمُتَّقِينَ", "الذين يخافون الله ويطيعونه", "البقرة ٢"),
        ("ٱلْغَيْبِ", "ما غاب عن الحواس", "البقرة ٣"),
        ("ٱلصَّبْرِ", "حبس النفس على الطاعة والبلاء", "البقرة ٤٥"),
        ("ٱلتَّقْوَىٰ", "أن تجعل بينك وبين عذاب الله وقاية بطاعته", "البقرة ١٩٧"),
        ("ٱلْبِرِّ", "كل خير وطاعة", "البقرة ١٧٧"),
        ("ٱلْفَلَاحِ", "الفوز والنجاح في الدنيا والآخرة", "البقرة ٥"),
        ("ٱلْهُدَىٰ", "الدلالة إلى الحق", "البقرة ٢"),
        ("ٱلْكِتَٰبُ", "القرآن الكريم", "البقرة ٢"),
        ("رَيْبَ", "شك", "البقرة ٢"),
    ]

    public var body: some View {
        ExtrasScaffold(title: "مفردات القرآن", subtitle: "بطاقات مفردات قرآنية: اقلب البطاقة لترى المعنى.") {
            Button {
                withAnimation(.easeInOut(duration: 0.35)) { flipped.toggle() }
            } label: {
                VStack(spacing: 16) {
                    if flipped {
                        Text(cards[index].1).font(.system(size: 26, weight: .semibold))
                            .foregroundStyle(AtharTheme.navy).multilineTextAlignment(.center).lineSpacing(8)
                        Text(cards[index].2).font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                    } else {
                        Text(cards[index].0)
                            .font(.custom("ScheherazadeNew-Bold", size: 54))
                            .foregroundStyle(AtharTheme.navy)
                        Text("اضغط لقلب البطاقة").font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    }
                }
                .frame(maxWidth: .infinity).frame(height: 240).padding(24)
                .background(LinearGradient(colors: [Color.white, AtharTheme.lavender.opacity(0.7)],
                                           startPoint: .topTrailing, endPoint: .bottomLeading))
                .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
                .shadow(color: AtharTheme.cardShadow, radius: 14, x: 0, y: 5)
            }
            .buttonStyle(.plain)

            HStack(spacing: 12) {
                Button("السابق") {
                    index = (index - 1 + cards.count) % cards.count; flipped = false
                }
                Button { speaker.speak(cards[index].0, rate: 0.34) } label: {
                    Label("انطق", systemImage: "speaker.wave.2.fill")
                }
                Button("عرفتها ✓") {
                    known.insert(index)
                    var dict: [String: Int] = [:]
                    for value in known { dict["\(value)"] = 1 }
                    Athar150Store.saveDict(dict, "athar.vocab.known")
                    AtharHaptics.success()
                }
                Button("التالي") {
                    index = (index + 1) % cards.count; flipped = false
                }
            }
            .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
            Text("بطاقة \(index + 1) من \(cards.count) · عرفت \(known.count)")
                .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                .frame(maxWidth: .infinity, alignment: .center)
        }
        .navigationTitle("مفردات القرآن").navigationBarTitleDisplayMode(.inline)
        .onDisappear { speaker.stop() }
    }
}

public struct GrammarLessonsView: View {
    public init() {}
    private let lessons: [(String, String, String)] = [
        ("الاسم والفعل والحرف", "الكلمة اسم أو فعل أو حرف. الاسم يقبل التنوين وأل، والفعل يدل على حدث وزمن، والحرف يربط المعاني.", "الْكِتَابُ نُورٌ"),
        ("المبتدأ والخبر", "جملة اسمية تبدأ بمبتدأ مرفوع وخبر مرفوع يتمم المعنى.", "الْعِلْمُ نَافِعٌ"),
        ("الفاعل", "من قام بالفعل، ويكون مرفوعًا دائمًا.", "قَرَأَ الطَّالِبُ الدَّرْسَ"),
        ("المفعول به", "من وقع عليه الفعل، ويكون منصوبًا.", "حَفِظْتُ السُّورَةَ"),
        ("المضاف والمضاف إليه", "المضاف إليه مجرور دائمًا، والمضاف لا يُنوَّن.", "بَابُ الْمَسْجِدِ"),
        ("الجار والمجرور", "حروف الجر: من، إلى، عن، على، في، الباء، اللام، الكاف.", "فِي الْمَسْجِدِ نُورٌ"),
        ("النعت", "صفة تتبع الموصوف في الإعراب والتعريف والتنكير.", "كِتَابٌ مُبَارَكٌ"),
        ("كان وأخواتها", "ترفع الاسم وتنصب الخبر.", "كَانَ الْجَوُّ صَافِيًا"),
        ("إن وأخواتها", "تنصب الاسم وترفع الخبر.", "إِنَّ اللَّهَ غَفُورٌ"),
        ("الفعل الماضي والمضارع والأمر", "الماضي مبني، والمضارع معرب غالبًا، والأمر مبني على ما يُجزم به مضارعه.", "اِقْرَأْ بِاسْمِ رَبِّكَ"),
    ]

    public var body: some View {
        ExtrasScaffold(title: "دروس النحو", subtitle: "أساسيات النحو العربي بأمثلة قرآنية قصيرة.") {
            ForEach(Array(lessons.enumerated()), id: \.offset) { item in
                VStack(alignment: .leading, spacing: 8) {
                    Text("\(item.offset + 1). \(item.element.0)")
                        .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    Text(item.element.1).font(AtharFont.body).foregroundStyle(AtharTheme.muted).lineSpacing(6)
                    Text(item.element.2)
                        .font(.custom("ScheherazadeNew-Bold", size: 26))
                        .foregroundStyle(AtharTheme.gold)
                }
                .frame(maxWidth: .infinity, alignment: .leading).padding(18).glassCard()
            }
        }
        .navigationTitle("النحو").navigationBarTitleDisplayMode(.inline)
    }
}

public struct CalligraphyPracticeView: View {
    public init() {}
    @State private var strokes: [[CGPoint]] = []
    @State private var current: [CGPoint] = []
    @State private var phraseIndex = 0
    private let phrases = ["بسم الله", "الحمد لله", "سبحان الله", "الله أكبر", "أَثَر"]

    public var body: some View {
        ExtrasScaffold(title: "تدريب الخط", subtitle: "تتبّع الحروف بإصبعك فوق النموذج، ثم امسح وحاول من جديد.") {
            Picker("الكلمة", selection: $phraseIndex) {
                ForEach(Array(phrases.enumerated()), id: \.offset) { item in
                    Text(item.element).tag(item.offset)
                }
            }
            .pickerStyle(.segmented)
            ZStack {
                RoundedRectangle(cornerRadius: 24, style: .continuous).fill(Color.white)
                Text(phrases[phraseIndex])
                    .font(.custom("ScheherazadeNew-Bold", size: 110))
                    .foregroundStyle(AtharTheme.lavender)
                Canvas { context, _ in
                    for stroke in strokes + [current] where stroke.count > 1 {
                        var path = Path()
                        path.move(to: stroke[0])
                        for point in stroke.dropFirst() { path.addLine(to: point) }
                        context.stroke(path, with: .color(AtharTheme.navy),
                                       style: StrokeStyle(lineWidth: 7, lineCap: .round, lineJoin: .round))
                    }
                }
            }
            .frame(height: 330)
            .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
            .shadow(color: AtharTheme.cardShadow, radius: 14, x: 0, y: 5)
            .gesture(
                DragGesture(minimumDistance: 0)
                    .onChanged { value in current.append(value.location) }
                    .onEnded { _ in
                        if current.count > 1 { strokes.append(current) }
                        current = []
                    }
            )
            HStack(spacing: 12) {
                Button("تراجع") { if !strokes.isEmpty { strokes.removeLast() } }
                Button("مسح الكل") { strokes = []; current = [] }
            }
            .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
            Athar150Note(text: "التدريب داخل التطبيق فقط؛ رسمك لا يُحفظ ولا يُرسل لأي مكان.")
        }
        .navigationTitle("الخط العربي").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - 143 History map + 144 virtual museum + 145 quiz battles

public struct HistoryMapView: View {
    public init() {}
    @State private var selected = 0

    private struct Place: Identifiable {
        let id: Int; let name: String; let detail: String; let lat: Double; let lon: Double
    }
    private let places: [Place] = [
        .init(id: 0, name: "مكة المكرمة", detail: "مهبط الوحي وقبلة المسلمين.", lat: 21.4225, lon: 39.8262),
        .init(id: 1, name: "المدينة المنورة", detail: "دار الهجرة ومسجد النبي ﷺ.", lat: 24.4672, lon: 39.6111),
        .init(id: 2, name: "القدس", detail: "المسجد الأقصى، أولى القبلتين.", lat: 31.7767, lon: 35.2345),
        .init(id: 3, name: "دمشق", detail: "عاصمة الأمويين والجامع الأموي.", lat: 33.5138, lon: 36.2765),
        .init(id: 4, name: "بغداد", detail: "عاصمة العباسيين وبيت الحكمة.", lat: 33.3152, lon: 44.3661),
        .init(id: 5, name: "قرطبة", detail: "حاضرة الأندلس وجامعها الكبير.", lat: 37.8882, lon: -4.7794),
        .init(id: 6, name: "القاهرة", detail: "الأزهر الشريف وقلعة صلاح الدين.", lat: 30.0444, lon: 31.2357),
        .init(id: 7, name: "إسطنبول", detail: "عاصمة العثمانيين وآيا صوفيا.", lat: 41.0082, lon: 28.9784),
    ]

    public var body: some View {
        ExtrasScaffold(title: "خريطة التاريخ الإسلامي", subtitle: "حواضر الإسلام الكبرى على خريطة واحدة.") {
            Map(initialPosition: .region(MKCoordinateRegion(
                center: CLLocationCoordinate2D(latitude: 30, longitude: 32),
                span: MKCoordinateSpan(latitudeDelta: 34, longitudeDelta: 44)))) {
                ForEach(places) { place in
                    Annotation(place.name, coordinate: CLLocationCoordinate2D(latitude: place.lat, longitude: place.lon)) {
                        Button { selected = place.id } label: {
                            Image(systemName: "mappin.circle.fill")
                                .font(.system(size: selected == place.id ? 34 : 24))
                                .foregroundStyle(selected == place.id ? AtharTheme.gold : AtharTheme.navy)
                        }
                    }
                }
            }
            .frame(height: 360)
            .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
            Athar150Row(icon: "building.columns.fill", title: places[selected].name, detail: places[selected].detail)
            ForEach(places) { place in
                Button { selected = place.id } label: {
                    HStack {
                        Text(place.name).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                        Spacer()
                        if selected == place.id {
                            Image(systemName: "checkmark.circle.fill").foregroundStyle(AtharTheme.gold)
                        }
                    }
                    .padding(14).glassCard()
                }
                .buttonStyle(.plain)
            }
        }
        .navigationTitle("خريطة التاريخ").navigationBarTitleDisplayMode(.inline)
    }
}

public struct VirtualMuseumView: View {
    public init() {}
    private let exhibits: [(String, String, String)] = [
        ("story-city", "المخطوطات", "نسخ المصحف عبر القرون: من الرق إلى الطباعة الحديثة."),
        ("story-night", "الفلك والملاحة", "الإسطرلاب وخرائط النجوم عند علماء المسلمين."),
        ("story-garden", "العمارة", "القباب والمآذن والأقواس في حواضر الإسلام."),
        ("story-river", "الطب", "ابن سينا والرازي وابن النفيس واكتشاف الدورة الدموية الصغرى."),
        ("story-desert", "الخط العربي", "الكوفي والنسخ والثلث والديواني."),
        ("story-mountain", "الرياضيات", "الخوارزمي والجبر والصفر والأرقام العربية."),
    ]

    public var body: some View {
        ExtrasScaffold(title: "المتحف الافتراضي", subtitle: "جولة مصورة في حضارة الإسلام: علم وفن وعمارة.") {
            ForEach(exhibits, id: \.1) { exhibit in
                VStack(alignment: .leading, spacing: 0) {
                    if let image = UIImage(named: exhibit.0) {
                        Image(uiImage: image).resizable().scaledToFill().frame(height: 180).clipped()
                    }
                    VStack(alignment: .leading, spacing: 5) {
                        Text(exhibit.1).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                        Text(exhibit.2).font(AtharFont.caption).foregroundStyle(AtharTheme.muted).lineSpacing(4)
                    }
                    .padding(16)
                }
                .background(Color.white)
                .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
                .shadow(color: AtharTheme.cardShadow, radius: 14, x: 0, y: 5)
            }
            Athar150Note(text: "الرسوم من مكتبة أَثَر الخاصة، والنصوص تعريفية موجزة للحضارة الإسلامية.")
        }
        .navigationTitle("المتحف").navigationBarTitleDisplayMode(.inline)
    }
}

public struct QuizBattleView: View {
    public init() {}
    @State private var index = 0
    @State private var scoreA = 0
    @State private var scoreB = 0
    @State private var turnA = true
    @State private var answered: Int?

    private let questions: [(String, [String], Int)] = [
        ("كم عدد سور القرآن؟", ["١١٠", "١١٤", "١٢٠"], 1),
        ("أول سورة نزلت؟", ["الفاتحة", "العلق", "المدثر"], 1),
        ("كم عدد أجزاء القرآن؟", ["٢٠", "٢٥", "٣٠"], 2),
        ("من أول الخلفاء الراشدين؟", ["عمر", "أبو بكر", "علي"], 1),
        ("في أي شهر نزل القرآن؟", ["رجب", "رمضان", "ذو الحجة"], 1),
        ("كم ركعة صلاة الفجر؟", ["٢", "٣", "٤"], 0),
        ("أطول سورة في القرآن؟", ["آل عمران", "البقرة", "النساء"], 1),
        ("من مؤذن النبي ﷺ؟", ["بلال", "زيد", "عمار"], 0),
        ("كم عدد أركان الإسلام؟", ["٤", "٥", "٦"], 1),
        ("أين بُني أول مسجد؟", ["مكة", "قباء", "الطائف"], 1),
    ]

    public var body: some View {
        ExtrasScaffold(title: "تحدي الأسئلة", subtitle: "لاعبان على جهاز واحد، بالتناوب. من يجمع نقاطًا أكثر؟") {
            HStack(spacing: 12) {
                scoreCard("اللاعب الأول", scoreA, turnA)
                scoreCard("اللاعب الثاني", scoreB, !turnA)
            }
            if index < questions.count {
                VStack(alignment: .leading, spacing: 14) {
                    Text("دور \(turnA ? "اللاعب الأول" : "اللاعب الثاني")")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                    Text(questions[index].0).font(AtharFont.title).foregroundStyle(AtharTheme.navy)
                    ForEach(Array(questions[index].1.enumerated()), id: \.offset) { option in
                        Button {
                            guard answered == nil else { return }
                            answered = option.offset
                            if option.offset == questions[index].2 {
                                if turnA { scoreA += 10 } else { scoreB += 10 }
                                AtharHaptics.success()
                            }
                        } label: {
                            HStack {
                                Text(option.element).font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                                Spacer()
                                if let answered, answered == option.offset {
                                    Image(systemName: option.offset == questions[index].2 ? "checkmark.circle.fill" : "xmark.circle.fill")
                                        .foregroundStyle(option.offset == questions[index].2 ? Color.green : Color.red)
                                }
                            }
                            .padding(16)
                            .background(AtharTheme.lavender.opacity(0.5))
                            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                        }
                        .buttonStyle(.plain)
                    }
                    if answered != nil {
                        Button(index == questions.count - 1 ? "النتيجة" : "السؤال التالي") {
                            index += 1
                            answered = nil
                            turnA.toggle()
                        }
                        .font(AtharFont.headline).foregroundStyle(.white)
                        .frame(maxWidth: .infinity).padding(.vertical, 14)
                        .background(AtharTheme.navy)
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                    }
                }
                .padding(20).glassCard()
            } else {
                VStack(spacing: 12) {
                    Image(systemName: "trophy.fill").font(.system(size: 52)).foregroundStyle(AtharTheme.gold)
                    Text(winnerText).font(AtharFont.title).foregroundStyle(AtharTheme.navy)
                    Button("العب من جديد") {
                        index = 0; scoreA = 0; scoreB = 0; turnA = true; answered = nil
                    }
                    .font(AtharFont.headline).foregroundStyle(.white)
                    .frame(maxWidth: .infinity).padding(.vertical, 14)
                    .background(AtharTheme.navy)
                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
                .frame(maxWidth: .infinity).padding(24).glassCard()
            }
            Athar150Note(text: "تحدٍّ محلي على جهاز واحد؛ اللعب عبر الإنترنت يحتاج خادمًا ولم يُفعَّل.")
        }
        .navigationTitle("تحدي الأسئلة").navigationBarTitleDisplayMode(.inline)
    }

    private var winnerText: String {
        if scoreA == scoreB { return "تعادل! \(scoreA) مقابل \(scoreB)" }
        return scoreA > scoreB ? "فاز اللاعب الأول \(scoreA) مقابل \(scoreB)" : "فاز اللاعب الثاني \(scoreB) مقابل \(scoreA)"
    }

    private func scoreCard(_ title: String, _ score: Int, _ active: Bool) -> some View {
        VStack(spacing: 6) {
            Text(title).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
            Text("\(score)").font(.system(size: 36, weight: .bold))
                .foregroundStyle(active ? AtharTheme.gold : AtharTheme.navy)
        }
        .frame(maxWidth: .infinity).padding(16).glassCard()
        .overlay(RoundedRectangle(cornerRadius: 20, style: .continuous)
            .strokeBorder(active ? AtharTheme.gold : Color.clear, lineWidth: 2))
    }
}
