import SwiftUI
import MapKit
import CoreLocation

// MARK: - Seerah timeline

private struct TimelineEvent: Identifiable {
    let id: Int; let year: String; let title: String
    let detail: String; let source: String
}

private let timelineEvents: [TimelineEvent] = [
    .init(id: 1, year: "عام الفيل", title: "مولد النبي ﷺ",
          detail: "وُلد محمد ﷺ في مكة المكرمة يتيم الأب، وأرضعته حليمة السعدية في بني سعد.",
          source: "سيرة ابن هشام"),
    .init(id: 2, year: "قبل البعثة", title: "الزواج من خديجة رضي الله عنها",
          detail: "تزوج ﷺ خديجة بنت خويلد رضي الله عنها وهو في الخامسة والعشرين، وكانت خير معين له.",
          source: "سيرة ابن هشام؛ صحيح البخاري (3821)"),
    .init(id: 3, year: "13 ق.هـ", title: "نزول الوحي في غار حراء",
          detail: "نزل جبريل عليه السلام بأول آيات سورة العلق، فبدأت الدعوة إلى توحيد الله.",
          source: "سورة العلق 1–5؛ متفق عليه: البخاري (3)، مسلم (160)"),
    .init(id: 4, year: "5 من البعثة", title: "الهجرة إلى الحبشة",
          detail: "هاجر فريق من الصحابة إلى النجاشي ملك الحبشة فرارًا بدينهم من أذى قريش.",
          source: "سيرة ابن هشام"),
    .init(id: 5, year: "10 من البعثة", title: "عام الحزن والإسراء والمعراج",
          detail: "توفي أبو طالب وخديجة رضي الله عنها، ثم أُسري بالنبي ﷺ إلى بيت المقدس وعُرج به وفُرضت الصلوات الخمس.",
          source: "سورة الإسراء، الآية 1؛ صحيح البخاري (3887)"),
    .init(id: 6, year: "1هـ", title: "الهجرة إلى المدينة",
          detail: "هاجر ﷺ مع أبي بكر رضي الله عنه إلى المدينة، فبنى المسجد النبوي وآخى بين المهاجرين والأنصار.",
          source: "سورة التوبة، الآية 40؛ صحيح البخاري (3906)"),
    .init(id: 7, year: "2هـ", title: "غزوة بدر الكبرى",
          detail: "أول معركة كبرى بين المسلمين وقريش، نصر الله فيها المؤمنين وهم قلة.",
          source: "سورة آل عمران، الآية 123؛ سيرة ابن هشام"),
    .init(id: 8, year: "3هـ", title: "غزوة أحد",
          detail: "ابُتلي المسلمون بعد مخالفة الرماة أمر النبي ﷺ، وفيها استشهد حمزة رضي الله عنه.",
          source: "سورة آل عمران، الآيات 152–155؛ صحيح البخاري (4043)"),
    .init(id: 9, year: "5هـ", title: "غزوة الخندق (الأحزاب)",
          detail: "حفر المسلمون الخندق حول المدينة بمشورة سلمان الفارسي رضي الله عنه، فانكسرت الأحزاب.",
          source: "سورة الأحزاب، الآيات 9–25؛ سيرة ابن هشام"),
    .init(id: 10, year: "6هـ", title: "صلح الحديبية",
          detail: "عقد النبي ﷺ صلحًا مع قريش سماه الله فتحًا مبينًا، فانتشر الإسلام في أجواء السلم.",
          source: "سورة الفتح، الآية 1؛ صحيح البخاري (2731)"),
    .init(id: 11, year: "8هـ", title: "فتح مكة",
          detail: "دخل ﷺ مكة فاتحًا فعفا عن أهلها وقال: «اذهبوا فأنتم الطلقاء»، وحطّم الأصنام حول الكعبة.",
          source: "سيرة ابن هشام؛ صحيح البخاري (4280)"),
    .init(id: 12, year: "10هـ", title: "حجة الوداع",
          detail: "حج ﷺ حجة الوداع وخطب خطبته الجامعة، ونزل قوله تعالى: ﴿الْيَوْمَ أَكْمَلْتُ لَكُمْ دِينَكُمْ﴾.",
          source: "سورة المائدة، الآية 3؛ صحيح مسلم (1218)"),
    .init(id: 13, year: "11هـ", title: "وفاة النبي ﷺ",
          detail: "توفي ﷺ في المدينة المنورة ودُفن في حجرة عائشة رضي الله عنها، وخلّف الأمة على المحجة البيضاء.",
          source: "صحيح البخاري (4449)"),
    .init(id: 14, year: "11–13هـ", title: "خلافة أبي بكر الصديق رضي الله عنه",
          detail: "ثبّت الأمة بعد وفاة النبي ﷺ، وقاتل المرتدين ومانعي الزكاة، وجُمع القرآن في عهده.",
          source: "صحيح البخاري (4986)؛ سير أعلام النبلاء"),
    .init(id: 15, year: "13–23هـ", title: "خلافة عمر بن الخطاب رضي الله عنه",
          detail: "فُتحت الشام ومصر وفارس، ووُضعت الدواوين وبدأ التاريخ الهجري، واشتهر بالعدل.",
          source: "سير أعلام النبلاء للذهبي"),
]

public struct SeerahTimelineView: View {
    public init() {}

    public var body: some View {
        ExtrasScaffold(title: "الخط الزمني للسيرة", subtitle: "أهم أحداث السيرة النبوية والخلافة الراشدة بالسنوات الهجرية، موثّقة المصدر.") {
            VStack(alignment: .leading, spacing: 0) {
                ForEach(Array(timelineEvents.enumerated()), id: \.element.id) { index, event in
                    HStack(alignment: .top, spacing: 14) {
                        VStack(spacing: 0) {
                            Circle().fill(AtharTheme.gold).frame(width: 16, height: 16)
                                .overlay(Circle().stroke(AtharTheme.lavender, lineWidth: 3))
                            if index < timelineEvents.count - 1 {
                                Rectangle().fill(AtharTheme.lavender).frame(width: 3)
                                    .frame(minHeight: 70)
                            }
                        }
                        VStack(alignment: .leading, spacing: 6) {
                            Text(event.year).font(AtharFont.caption.weight(.bold))
                                .foregroundStyle(.white)
                                .padding(.horizontal, 12).padding(.vertical, 5)
                                .background(AtharTheme.navy).clipShape(Capsule())
                            Text(event.title).font(AtharFont.headline)
                                .foregroundStyle(AtharTheme.navy)
                            Text(event.detail).font(AtharFont.body)
                                .foregroundStyle(AtharTheme.muted).lineSpacing(4)
                            Label(event.source, systemImage: "text.book.closed.fill")
                                .font(AtharFont.caption).foregroundStyle(AtharTheme.periwinkle)
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(16).atharCard()
                        .padding(.bottom, 16)
                    }
                }
            }
        }
        .navigationTitle("السيرة").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - Sahaba atlas (MapKit)

private struct AtlasCity: Identifiable {
    let id: String; let name: String; let country: String
    let latitude: Double; let longitude: Double
    let note: String; let source: String
    var coordinate: CLLocationCoordinate2D {
        CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
    }
}

private let atlasCities: [AtlasCity] = [
    .init(id: "makkah", name: "مكة المكرمة", country: "الحجاز",
          latitude: 21.4225, longitude: 39.8262,
          note: "مولد النبي ﷺ ومهبط الوحي، وفيها الكعبة المشرفة قبلة المسلمين.",
          source: "سورة آل عمران، الآية 96"),
    .init(id: "madinah", name: "المدينة المنورة", country: "الحجاز",
          latitude: 24.4672, longitude: 39.6111,
          note: "دار الهجرة وعاصمة الدولة المسلمة الأولى، وفيها المسجد النبوي وقبر النبي ﷺ.",
          source: "سيرة ابن هشام"),
    .init(id: "jerusalem", name: "القدس", country: "فلسطين",
          latitude: 31.7683, longitude: 35.2137,
          note: "أولى القبلتين وثالث الحرمين، ومسرى النبي ﷺ، فتحها عمر بن الخطاب رضي الله عنه صلحًا سنة 15هـ.",
          source: "سورة الإسراء، الآية 1؛ تاريخ الطبري"),
    .init(id: "damascus", name: "دمشق", country: "الشام",
          latitude: 33.5138, longitude: 36.2765,
          note: "عاصمة الدولة الأموية، ومن أقدم مدن العالم، وفيها الجامع الأموي.",
          source: "تاريخ الطبري؛ سير أعلام النبلاء"),
    .init(id: "baghdad", name: "بغداد", country: "العراق",
          latitude: 33.3152, longitude: 44.3661,
          note: "أسسها أبو جعفر المنصور سنة 145هـ، وصارت عاصمة الخلافة العباسية ومركز العلم وبيت الحكمة.",
          source: "تاريخ الطبري؛ تاريخ بغداد للخطيب"),
    .init(id: "cairo", name: "القاهرة", country: "مصر",
          latitude: 30.0444, longitude: 31.2357,
          note: "أسسها جوهر الصقلي سنة 358هـ، وفيها الجامع الأزهر الذي صار منارة للعلم الشرعي.",
          source: "المواعظ والاعتبار للمقريزي"),
    .init(id: "cordoba", name: "قرطبة", country: "الأندلس",
          latitude: 37.8882, longitude: -4.7794,
          note: "عاصمة الأندلس الأموية، اشتهرت بجامعها الكبير ومكتباتها وعلمائها كابن حزم والقرطبي.",
          source: "نفح الطيب للمقري"),
]

public struct SahabaAtlasView: View {
    public init() {}
    @State private var selectedID: String?
    @State private var position: MapCameraPosition = .region(
        MKCoordinateRegion(
            center: CLLocationCoordinate2D(latitude: 29.5, longitude: 33.0),
            span: MKCoordinateSpan(latitudeDelta: 34, longitudeDelta: 52)))

    private var selected: AtlasCity? { atlasCities.first { $0.id == selectedID } }

    public var body: some View {
        ExtrasScaffold(title: "أطلس المدن الإسلامية", subtitle: "مدن صنعت التاريخ الإسلامي — اضغط أي علامة أو مدينة لمعرفة قصتها.") {
            Map(position: $position, selection: $selectedID) {
                ForEach(atlasCities) { city in
                    Marker(city.name, systemImage: "building.columns.fill",
                           coordinate: city.coordinate)
                        .tint(AtharTheme.gold)
                        .tag(city.id)
                }
            }
            .frame(height: 340)
            .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous))
            .shadow(color: AtharTheme.cardShadow, radius: 14, x: 0, y: 5)

            if let selected {
                VStack(alignment: .leading, spacing: 8) {
                    Text("\(selected.name) — \(selected.country)")
                        .font(AtharFont.title).foregroundStyle(AtharTheme.navy)
                    Text(selected.note).font(AtharFont.body)
                        .foregroundStyle(AtharTheme.muted).lineSpacing(5)
                    Text(String(format: "الإحداثيات: %.4f، %.4f",
                                selected.latitude, selected.longitude))
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.periwinkle)
                    Label(selected.source, systemImage: "text.book.closed.fill")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(20).atharCard()
            }

            ForEach(atlasCities) { city in
                Button {
                    selectedID = city.id
                    withAnimation {
                        position = .region(MKCoordinateRegion(
                            center: city.coordinate,
                            span: MKCoordinateSpan(latitudeDelta: 6, longitudeDelta: 6)))
                    }
                } label: {
                    HStack(spacing: 14) {
                        Image(systemName: "mappin.circle.fill").font(.system(size: 26))
                            .foregroundStyle(selectedID == city.id ? AtharTheme.gold : AtharTheme.periwinkle)
                        VStack(alignment: .leading, spacing: 3) {
                            Text(city.name).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                            Text("\(city.country) • \(String(format: "%.2f، %.2f", city.latitude, city.longitude))")
                                .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                        }
                        Spacer()
                        Image(systemName: "chevron.left").foregroundStyle(AtharTheme.muted)
                    }
                    .padding(16).atharCard()
                }.buttonStyle(.plain)
            }
        }
        .navigationTitle("الأطلس").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - History quiz (20 questions)

private struct HistoryQuestion: Identifiable {
    let id: Int; let question: String; let options: [String]
    let correct: Int; let source: String
}

private let historyQuestions: [HistoryQuestion] = [
    .init(id: 1, question: "في أي عام هجري كانت غزوة بدر الكبرى؟",
          options: ["1هـ", "2هـ", "3هـ"], correct: 1, source: "سيرة ابن هشام"),
    .init(id: 2, question: "من أول من أسلم من الرجال الأحرار؟",
          options: ["عمر بن الخطاب", "أبو بكر الصديق", "عثمان بن عفان"], correct: 1,
          source: "سيرة ابن هشام؛ صحيح البخاري (3667)"),
    .init(id: 3, question: "من صاحب فكرة حفر الخندق؟",
          options: ["سلمان الفارسي", "خالد بن الوليد", "حمزة بن عبد المطلب"], correct: 0,
          source: "سيرة ابن هشام"),
    .init(id: 4, question: "في أي سنة فُتحت مكة؟",
          options: ["6هـ", "8هـ", "10هـ"], correct: 1, source: "سيرة ابن هشام"),
    .init(id: 5, question: "من أول الخلفاء الراشدين؟",
          options: ["عمر بن الخطاب", "علي بن أبي طالب", "أبو بكر الصديق"], correct: 2,
          source: "صحيح البخاري (3667)"),
    .init(id: 6, question: "من الخليفة الذي جُمع القرآن في مصحف واحد في عهده؟",
          options: ["عثمان بن عفان", "عمر بن الخطاب", "أبو بكر الصديق"], correct: 0,
          source: "صحيح البخاري (4987)"),
    .init(id: 7, question: "من مؤذن النبي ﷺ؟",
          options: ["زيد بن حارثة", "بلال بن رباح", "مصعب بن عمير"], correct: 1,
          source: "صحيح البخاري (604)"),
    .init(id: 8, question: "كم عدد أركان الإسلام؟",
          options: ["أربعة", "خمسة", "ستة"], correct: 1,
          source: "متفق عليه: البخاري (8)، مسلم (16)"),
    .init(id: 9, question: "أين نزل الوحي أول مرة؟",
          options: ["غار ثور", "غار حراء", "جبل عرفة"], correct: 1,
          source: "متفق عليه: البخاري (3)، مسلم (160)"),
    .init(id: 10, question: "من أول من آمن بالنبي ﷺ من النساء؟",
          options: ["عائشة بنت أبي بكر", "فاطمة بنت محمد", "خديجة بنت خويلد"], correct: 2,
          source: "سيرة ابن هشام"),
    .init(id: 11, question: "في أي سنة كانت حجة الوداع؟",
          options: ["9هـ", "10هـ", "11هـ"], correct: 1, source: "صحيح مسلم (1218)"),
    .init(id: 12, question: "من القائد المسلم في معركة اليرموك؟",
          options: ["سعد بن أبي وقاص", "خالد بن الوليد", "عمرو بن العاص"], correct: 1,
          source: "تاريخ الطبري"),
    .init(id: 13, question: "من فاتح مصر في عهد عمر بن الخطاب؟",
          options: ["عمرو بن العاص", "معاوية بن أبي سفيان", "أبو عبيدة بن الجراح"], correct: 0,
          source: "تاريخ الطبري"),
    .init(id: 14, question: "ما عاصمة الدولة الأموية؟",
          options: ["بغداد", "المدينة المنورة", "دمشق"], correct: 2,
          source: "تاريخ الطبري"),
    .init(id: 15, question: "من مؤسس مدينة بغداد؟",
          options: ["هارون الرشيد", "أبو جعفر المنصور", "المأمون"], correct: 1,
          source: "تاريخ الطبري"),
    .init(id: 16, question: "في أي سنة هجرية توفي النبي ﷺ؟",
          options: ["10هـ", "11هـ", "12هـ"], correct: 1, source: "صحيح البخاري (4449)"),
    .init(id: 17, question: "من الصحابي الملقب بذي النورين؟",
          options: ["عثمان بن عفان", "علي بن أبي طالب", "طلحة بن عبيد الله"], correct: 0,
          source: "سير أعلام النبلاء"),
    .init(id: 18, question: "من الصحابي الملقب بسيف الله المسلول؟",
          options: ["حمزة بن عبد المطلب", "خالد بن الوليد", "الزبير بن العوام"], correct: 1,
          source: "صحيح البخاري (4262)"),
    .init(id: 19, question: "أين كانت أول قبلة للمسلمين؟",
          options: ["الكعبة", "المسجد الأقصى", "مسجد قباء"], correct: 1,
          source: "سورة البقرة، الآية 144؛ صحيح البخاري (4486)"),
    .init(id: 20, question: "من أول سفير في الإسلام إلى المدينة؟",
          options: ["مصعب بن عمير", "جعفر بن أبي طالب", "زيد بن حارثة"], correct: 0,
          source: "سيرة ابن هشام"),
]

public struct HistoryQuizView: View {
    public init() {}
    @State private var index = 0
    @State private var score = 0
    @State private var picked: Int?
    @State private var finished = false
    @AppStorage("athar.quiz.best") private var best = 0

    public var body: some View {
        ExtrasScaffold(title: "اختبر معلوماتك", subtitle: "٢٠ سؤالًا في السيرة والتاريخ الإسلامي، كل سؤال موثّق بمصدره.") {
            if finished {
                VStack(spacing: 16) {
                    Image(systemName: "trophy.fill").font(.system(size: 60))
                        .foregroundStyle(AtharTheme.gold)
                    Text("نتيجتك: \(score) من \(historyQuestions.count)")
                        .font(AtharFont.largeTitle).foregroundStyle(AtharTheme.navy)
                    Text("أفضل نتيجة محفوظة: \(best) من \(historyQuestions.count)")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                    Button {
                        index = 0; score = 0; picked = nil; finished = false
                    } label: {
                        Text("أعد الاختبار").font(AtharFont.headline).foregroundStyle(.white)
                            .frame(maxWidth: .infinity).padding(.vertical, 16)
                            .background(AtharTheme.navy)
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                    }.buttonStyle(.plain)
                }
                .frame(maxWidth: .infinity).padding(28).atharCard()
            } else {
                let question = historyQuestions[index]
                VStack(alignment: .leading, spacing: 16) {
                    HStack {
                        Text("سؤال \(index + 1) من \(historyQuestions.count)")
                            .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                        Spacer()
                        Text("النقاط: \(score)").font(AtharFont.caption.weight(.bold))
                            .foregroundStyle(AtharTheme.gold)
                    }
                    ProgressView(value: Double(index), total: Double(historyQuestions.count))
                        .tint(AtharTheme.gold)
                    Text(question.question).font(AtharFont.title)
                        .foregroundStyle(AtharTheme.navy).lineSpacing(5)

                    ForEach(Array(question.options.enumerated()), id: \.offset) { optionIndex, option in
                        Button {
                            guard picked == nil else { return }
                            picked = optionIndex
                            if optionIndex == question.correct { score += 1 }
                        } label: {
                            HStack {
                                Text(option).font(AtharFont.body.weight(.semibold))
                                    .multilineTextAlignment(.leading)
                                Spacer()
                                if let picked {
                                    Image(systemName: optionIndex == question.correct
                                          ? "checkmark.circle.fill"
                                          : (optionIndex == picked ? "xmark.circle.fill" : "circle"))
                                }
                            }
                            .foregroundStyle(picked == nil ? AtharTheme.navy : .white)
                            .padding(16).frame(maxWidth: .infinity)
                            .background(optionBackground(optionIndex, question))
                            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                        }.buttonStyle(.plain)
                    }

                    if picked != nil {
                        Label(question.source, systemImage: "text.book.closed.fill")
                            .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                        Button {
                            if index + 1 >= historyQuestions.count {
                                finished = true
                                if score > best { best = score }
                            } else {
                                index += 1
                            }
                            picked = nil
                        } label: {
                            Text(index + 1 >= historyQuestions.count ? "عرض النتيجة" : "السؤال التالي")
                                .font(AtharFont.headline).foregroundStyle(.white)
                                .frame(maxWidth: .infinity).padding(.vertical, 16)
                                .background(AtharTheme.navy)
                                .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                        }.buttonStyle(.plain)
                    }
                }
                .padding(20).atharCard()
            }
        }
        .navigationTitle("الاختبار").navigationBarTitleDisplayMode(.inline)
    }

    private func optionBackground(_ optionIndex: Int, _ question: HistoryQuestion) -> Color {
        guard let picked else { return AtharTheme.lavender.opacity(0.65) }
        if optionIndex == question.correct { return .green }
        if optionIndex == picked { return .red }
        return AtharTheme.periwinkle
    }
}
