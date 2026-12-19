import SwiftUI

// MARK: - Shared helpers (Part B)

struct ExtrasScaffold<Content: View>: View {
    let title: String
    let subtitle: String
    @ViewBuilder let content: Content
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                VStack(alignment: .leading, spacing: 6) {
                    Text(title).font(AtharFont.largeTitle).foregroundStyle(AtharTheme.navy)
                    Text(subtitle).font(AtharFont.body).foregroundStyle(AtharTheme.muted).lineSpacing(4)
                }
                content
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 24).padding(.bottom, 120)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .environment(\.layoutDirection, .rightToLeft)
    }
}

func extrasContains(_ haystack: String, _ needle: String) -> Bool {
    needle.trimmingCharacters(in: .whitespaces).isEmpty ||
        haystack.localizedCaseInsensitiveContains(needle.trimmingCharacters(in: .whitespaces))
}

// MARK: - Learn hub (18 lessons)

private struct LessonItem: Identifiable, Hashable {
    let id: Int; let title: String; let category: String
    let minutes: Int; let body: String; let source: String; let takeaway: String
}

private let lessonCatalog: [LessonItem] = [
    .init(id: 1, title: "معنى لا إله إلا الله", category: "العقيدة", minutes: 4,
          body: "كلمة التوحيد تعني إفراد الله بالعبادة، فلا يُصرف الدعاء والخوف والرجاء والذبح والنذر إلا له سبحانه. قال تعالى: ﴿فَاعْلَمْ أَنَّهُ لَا إِلَٰهَ إِلَّا اللَّهُ﴾. ومن لوازمها محبة الله وتقديم أمره، وترك عبادة ما سواه.",
          source: "سورة محمد، الآية 19", takeaway: "التوحيد أساس كل عمل صالح."),
    .init(id: 2, title: "أركان الإيمان الستة", category: "العقيدة", minutes: 4,
          body: "الإيمان أن تؤمن بالله وملائكته وكتبه ورسله واليوم الآخر والقدر خيره وشره، كما في حديث جبريل المشهور. هذه الأركان تجمع أصول الاعتقاد، وبها يستقيم نظر المسلم إلى الدنيا والآخرة.",
          source: "صحيح مسلم، حديث جبريل (8)", takeaway: "احفظ الأركان الستة واعمل بمقتضاها."),
    .init(id: 3, title: "الإيمان بالقدر", category: "العقيدة", minutes: 5,
          body: "يؤمن المسلم أن الله علم كل شيء وكتبه وشاءه وخلقه، ومع ذلك يأخذ بالأسباب ويعمل ويجتهد. قال ﷺ: «احرص على ما ينفعك، واستعن بالله ولا تعجز». فالقدر لا يعني ترك العمل، بل يعني الطمأنينة بعد بذل الجهد.",
          source: "صحيح مسلم (2664)", takeaway: "اعمل بالأسباب وارضَ بالنتيجة."),
    .init(id: 4, title: "أركان الإسلام الخمسة", category: "العبادة", minutes: 4,
          body: "بُني الإسلام على خمس: شهادة أن لا إله إلا الله وأن محمدًا رسول الله، وإقام الصلاة، وإيتاء الزكاة، والحج، وصوم رمضان. هذه الأركان هي البناء الظاهر للدين، وترك أحدها عمدًا خطر عظيم.",
          source: "متفق عليه: البخاري (8)، مسلم (16)", takeaway: "حافظ على الأركان الخمسة أولًا."),
    .init(id: 5, title: "فضل الصلوات الخمس", category: "العبادة", minutes: 4,
          body: "شبّه النبي ﷺ الصلوات الخمس بنهر يغتسل منه المسلم كل يوم خمس مرات، فلا يبقى من درنه شيء. فالصلاة طهارة متجددة للقلب، وصلة دائمة بالله، ونهي عن الفحشاء والمنكر كما في سورة العنكبوت.",
          source: "متفق عليه: البخاري (528)، مسلم (667)؛ العنكبوت 45", takeaway: "صلِّ في وقتها وبخشوع."),
    .init(id: 6, title: "الوضوء والطهارة", category: "العبادة", minutes: 4,
          body: "قال ﷺ: «الطُّهور شطر الإيمان». والوضوء شرط لصحة الصلاة، ويُستحب إسباغه وإتمام غسل الأعضاء. ومن توضأ فأحسن الوضوء خرجت خطاياه من جسده حتى تخرج من تحت أظفاره كما في صحيح مسلم.",
          source: "صحيح مسلم (223) و(244)", takeaway: "أحسن وضوءك فهو نصف الإيمان."),
    .init(id: 7, title: "الصيام وفضله", category: "العبادة", minutes: 4,
          body: "قال تعالى: ﴿يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ كَمَا كُتِبَ عَلَى الَّذِينَ مِن قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ﴾. فغاية الصيام التقوى، وفي الحديث القدسي أن الله يجزي به جزاءً خاصًا لأنه عبادة خفية بين العبد وربه.",
          source: "سورة البقرة، الآية 183؛ متفق عليه: البخاري (1904)، مسلم (1151)", takeaway: "الصيام تدريب على التقوى."),
    .init(id: 8, title: "الزكاة والصدقة", category: "العبادة", minutes: 4,
          body: "الزكاة حق معلوم في المال للفقراء وغيرهم من الأصناف الثمانية في سورة التوبة، وهي طهرة للمال والنفس. والصدقة برهان الإيمان، ولا تنقص مالًا كما أخبر النبي ﷺ، بل تزيده بركة.",
          source: "سورة التوبة، الآية 60؛ صحيح مسلم (223) و(2588)", takeaway: "أدِّ زكاتك وتصدق ولو بالقليل."),
    .init(id: 9, title: "بر الوالدين", category: "الأخلاق", minutes: 4,
          body: "قرن الله عبادته بالإحسان إلى الوالدين: ﴿وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا﴾. وسُئل النبي ﷺ عن أحق الناس بحسن الصحبة فقال: «أمك، ثم أمك، ثم أمك، ثم أبوك».",
          source: "سورة الإسراء، الآية 23؛ متفق عليه: البخاري (5971)، مسلم (2548)", takeaway: "ابدأ بأمك ثم أبيك في البر."),
    .init(id: 10, title: "صدق الحديث", category: "الأخلاق", minutes: 3,
          body: "قال ﷺ: «عليكم بالصدق، فإن الصدق يهدي إلى البر، وإن البر يهدي إلى الجنة». والكذب يهدي إلى الفجور. فالصدق في القول والعمل أساس الثقة وحسن الخلق.",
          source: "متفق عليه: البخاري (6094)، مسلم (2607)", takeaway: "اصدق دائمًا ولو كان مرًّا."),
    .init(id: 11, title: "الصبر وأقسامه", category: "الأخلاق", minutes: 5,
          body: "الصبر ثلاثة أنواع: صبر على الطاعة، وصبر عن المعصية، وصبر على البلاء. قال تعالى: ﴿إِنَّمَا يُوَفَّى الصَّابِرُونَ أَجْرَهُم بِغَيْرِ حِسَابٍ﴾. وقال ﷺ: «وما أُعطي أحد عطاءً خيرًا وأوسع من الصبر».",
          source: "سورة الزمر، الآية 10؛ متفق عليه: البخاري (1469)، مسلم (1053)", takeaway: "الصبر عطاء لا يُقدَّر بثمن."),
    .init(id: 12, title: "حسن الخلق", category: "الأخلاق", minutes: 4,
          body: "قال ﷺ: «إنما بُعثت لأتمم مكارم الأخلاق» في رواية، و«أكمل المؤمنين إيمانًا أحسنهم خلقًا». وكان خلق النبي ﷺ القرآن كما قالت عائشة رضي الله عنها، فاقتدِ به في الرفق والرحمة والعفو.",
          source: "سنن الترمذي (1162)؛ صحيح مسلم (746)", takeaway: "اجعل القرآن خلقك اليومي."),
    .init(id: 13, title: "تدبر سورة الفاتحة", category: "القرآن", minutes: 5,
          body: "الفاتحة أم الكتاب والسبع المثاني، تُقرأ في كل ركعة. تبدأ بحمد الله والثناء عليه، ثم إعلان العبادة والاستعانة، ثم الدعاء بأعظم مطلب: الهداية إلى الصراط المستقيم. من فهمها صلّى بقلب حاضر.",
          source: "سورة الفاتحة؛ صحيح البخاري (4474)", takeaway: "تأمل كل آية وأنت تصلي."),
    .init(id: 14, title: "فضل قراءة القرآن", category: "القرآن", minutes: 4,
          body: "قال ﷺ: «اقرؤوا القرآن فإنه يأتي يوم القيامة شفيعًا لأصحابه». وقال: «خيركم من تعلم القرآن وعلمه». فاجعل لك وردًا يوميًا ولو صفحة واحدة، مع التدبر والعمل.",
          source: "صحيح مسلم (804)؛ صحيح البخاري (5027)", takeaway: "ورد يومي ثابت خير من كثير منقطع."),
    .init(id: 15, title: "آية الكرسي", category: "القرآن", minutes: 4,
          body: "آية الكرسي أعظم آية في كتاب الله كما أخبر النبي ﷺ أُبيّ بن كعب رضي الله عنه. من قالها حين يصبح حُفظ حتى يمسي، ومن قالها حين يمسي حُفظ حتى يصبح، كما في حديث أبي هريرة مع الشيطان.",
          source: "سورة البقرة، الآية 255؛ صحيح مسلم (810)؛ صحيح البخاري (2311)", takeaway: "اقرأها صباحًا ومساءً وعند النوم."),
    .init(id: 16, title: "حديث إنما الأعمال بالنيات", category: "الحديث", minutes: 4,
          body: "قال ﷺ: «إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى». هذا الحديث أصل عظيم في الدين، فبه تُميَّز العبادة من العادة، ويُقبل العمل أو يُرد بحسب قصد صاحبه.",
          source: "متفق عليه: البخاري (1)، مسلم (1907)", takeaway: "جدّد نيتك قبل كل عمل."),
    .init(id: 17, title: "حديث الدين النصيحة", category: "الحديث", minutes: 3,
          body: "قال ﷺ: «الدين النصيحة». قلنا: لمن؟ قال: «لله ولكتابه ولرسوله ولأئمة المسلمين وعامتهم». فالنصيحة الصادقة برفق هي روح التعامل بين المسلمين.",
          source: "صحيح مسلم (55)", takeaway: "انصح برفق واقبل النصيحة."),
    .init(id: 18, title: "من السيرة: الهجرة إلى المدينة", category: "السيرة", minutes: 5,
          body: "هاجر النبي ﷺ من مكة إلى المدينة بعد ثلاثة عشر عامًا من الدعوة والصبر، فأسس مجتمعًا قائمًا على الإيمان والأخوة بين المهاجرين والأنصار. وكانت الهجرة بداية التاريخ الهجري وقيام الدولة المسلمة.",
          source: "سيرة ابن هشام؛ صحيح البخاري (3906)", takeaway: "الصبر ثم التخطيط ثم التوكل."),
]

public struct LearnHubView: View {
    public init() {}
    @State private var query = ""
    @State private var category = "الكل"
    @AppStorage("athar.learn.completed") private var completedRaw = ""

    private var categories: [String] { ["الكل"] + Array(Set(lessonCatalog.map(\.category))).sorted() }
    private var completed: Set<Int> {
        Set(completedRaw.split(separator: ",").compactMap { Int($0) })
    }
    private var filtered: [LessonItem] {
        lessonCatalog.filter {
            (category == "الكل" || $0.category == category) &&
            (extrasContains($0.title, query) || extrasContains($0.body, query))
        }
    }

    public var body: some View {
        ExtrasScaffold(title: "تعلّم", subtitle: "١٨ درسًا قصيرًا موثّقًا بالمصدر في العقيدة والعبادة والأخلاق والقرآن والحديث والسيرة.") {
            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Text("تقدمك").font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    Spacer()
                    Text("\(completed.count) / \(lessonCatalog.count)")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                }
                ProgressView(value: Double(completed.count), total: Double(lessonCatalog.count))
                    .tint(AtharTheme.gold)
            }
            .padding(18).atharCard()

            HStack(spacing: 10) {
                Image(systemName: "magnifyingglass").foregroundStyle(AtharTheme.muted)
                TextField("ابحث في الدروس…", text: $query)
                    .font(AtharFont.body).foregroundStyle(AtharTheme.navy)
                    .autocorrectionDisabled()
            }
            .padding(14).atharCard()

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(categories, id: \.self) { item in
                        Button { category = item } label: {
                            Text(item).font(AtharFont.caption.weight(.semibold))
                                .foregroundStyle(category == item ? .white : AtharTheme.navy)
                                .padding(.horizontal, 16).padding(.vertical, 9)
                                .background(category == item ? AtharTheme.navy : AtharTheme.lavender)
                                .clipShape(Capsule())
                        }.buttonStyle(.plain)
                    }
                }
            }

            if filtered.isEmpty {
                Text("لا توجد دروس مطابقة لبحثك.")
                    .font(AtharFont.body).foregroundStyle(AtharTheme.muted)
                    .frame(maxWidth: .infinity, alignment: .center).padding(24).atharCard()
            }

            ForEach(filtered) { lesson in
                NavigationLink {
                    LessonReaderView(lesson: lesson, completedRaw: $completedRaw)
                } label: {
                    HStack(spacing: 14) {
                        Image(systemName: completed.contains(lesson.id) ? "checkmark.circle.fill" : "book.closed.fill")
                            .font(.system(size: 24))
                            .foregroundStyle(completed.contains(lesson.id) ? AtharTheme.gold : AtharTheme.periwinkle)
                        VStack(alignment: .leading, spacing: 4) {
                            Text(lesson.title).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                                .multilineTextAlignment(.leading)
                            Text("\(lesson.category) • \(lesson.minutes) دقائق • \(lesson.source)")
                                .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                                .multilineTextAlignment(.leading)
                        }
                        Spacer()
                        Image(systemName: "chevron.left").foregroundStyle(AtharTheme.muted)
                    }
                    .padding(18).atharCard()
                }.buttonStyle(.plain)
            }
        }
        .navigationTitle("تعلّم").navigationBarTitleDisplayMode(.inline)
    }
}

private struct LessonReaderView: View {
    let lesson: LessonItem
    @Binding var completedRaw: String
    private var isDone: Bool { completedRaw.split(separator: ",").contains("\(lesson.id)") }

    var body: some View {
        ExtrasScaffold(title: lesson.title, subtitle: "\(lesson.category) • \(lesson.minutes) دقائق") {
            VStack(alignment: .leading, spacing: 14) {
                Text(lesson.body).font(.system(size: 18)).foregroundStyle(AtharTheme.navy).lineSpacing(8)
                Divider()
                Label(lesson.source, systemImage: "text.book.closed.fill")
                    .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                HStack(spacing: 10) {
                    Image(systemName: "lightbulb.fill").foregroundStyle(AtharTheme.gold)
                    Text(lesson.takeaway).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                }
                .padding(14).frame(maxWidth: .infinity, alignment: .leading)
                .background(AtharTheme.lavender.opacity(0.6))
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .padding(20).atharCard()

            Button {
                var ids = Set(completedRaw.split(separator: ",").compactMap { Int($0) })
                if ids.contains(lesson.id) { ids.remove(lesson.id) } else { ids.insert(lesson.id) }
                completedRaw = ids.sorted().map(String.init).joined(separator: ",")
            } label: {
                Label(isDone ? "أُكمل — اضغط للإلغاء" : "أنهيت هذا الدرس",
                      systemImage: isDone ? "checkmark.circle.fill" : "circle")
                    .font(AtharFont.headline).foregroundStyle(.white)
                    .frame(maxWidth: .infinity).padding(.vertical, 16)
                    .background(isDone ? AtharTheme.gold : AtharTheme.navy)
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            }.buttonStyle(.plain)
        }
        .navigationTitle(lesson.title).navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - Stories (prophets & Sahaba, 14)

private struct StoryItem: Identifiable, Hashable {
    let id: Int; let title: String; let kind: String
    let body: String; let source: String; let lesson: String
}

private let storyCatalog: [StoryItem] = [
    .init(id: 1, title: "نوح عليه السلام والصبر الطويل", kind: "الأنبياء",
          body: "دعا نوح عليه السلام قومه إلى توحيد الله ألف سنة إلا خمسين عامًا، فما آمن معه إلا قليل. أمره الله بصنع الفلك، فنجا ومن آمن معه، وغرق المكذبون. قصته درس في الصبر على الدعوة وعدم اليأس مهما طال الطريق.",
          source: "سورة هود، الآيات 25–49؛ سورة العنكبوت، الآية 14",
          lesson: "لا تيأس من هداية الناس، واصبر كما صبر نوح."),
    .init(id: 2, title: "إبراهيم عليه السلام وكسر الأصنام", kind: "الأنبياء",
          body: "حاجّ إبراهيم عليه السلام قومه في عبادة الأصنام التي لا تنفع ولا تضر، وكسرها ليُظهر عجزها، فألقوه في النار فجعلها الله بردًا وسلامًا. وهو أبو الأنبياء وخليل الرحمن، وبنى مع ابنه إسماعيل قواعد الكعبة.",
          source: "سورة الأنبياء، الآيات 51–70؛ سورة البقرة، الآية 127",
          lesson: "الثبات على الحق يورث النجاة."),
    .init(id: 3, title: "يوسف عليه السلام من الجب إلى الملك", kind: "الأنبياء",
          body: "أُلقي يوسف عليه السلام في الجب صغيرًا، ثم بيع عبدًا، ثم سُجن ظلمًا، فصبر وعفّ عن الحرام، فرفعه الله حتى صار على خزائن مصر، وعفا عن إخوته قائلًا: ﴿لَا تَثْرِيبَ عَلَيْكُمُ الْيَوْمَ﴾.",
          source: "سورة يوسف كاملة، والآية 92",
          lesson: "العفو عند المقدرة من أعظم الأخلاق."),
    .init(id: 4, title: "موسى عليه السلام وفرعون", kind: "الأنبياء",
          body: "بعث الله موسى عليه السلام إلى فرعون الذي طغى وادعى الربوبية، فدعاه باللين، وأيّده الله بالآيات، ثم نجا ببني إسرائيل عبر البحر وغرق فرعون وجنوده. قصة تذكّر بأن عاقبة الظلم الهلاك.",
          source: "سورة طه؛ سورة الشعراء، الآيات 52–68",
          lesson: "الله ينجي أولياءه ولو بعد حين."),
    .init(id: 5, title: "عيسى عليه السلام ومريم", kind: "الأنبياء",
          body: "وُلد عيسى عليه السلام من مريم البتول بمعجزة، وتكلم في المهد، ودعا بني إسرائيل إلى عبادة الله وحده، وأيّده الله بمعجزات بإذنه. وهو عبد الله ورسوله وكلمته ألقاها إلى مريم.",
          source: "سورة مريم، الآيات 16–36؛ سورة آل عمران، الآيات 45–51",
          lesson: "المعجزات بيد الله وحده."),
    .init(id: 6, title: "محمد ﷺ في غار حراء", kind: "الأنبياء",
          body: "كان النبي ﷺ يتعبد في غار حراء، فنزل عليه جبريل بأول الوحي: ﴿اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ﴾. فرجع إلى خديجة رضي الله عنها يرجف، فثبّتته وآمنت به، فكانت أول من آمن من النساء.",
          source: "سورة العلق، الآيات 1–5؛ متفق عليه: البخاري (3)، مسلم (160)",
          lesson: "القراءة والعلم بداية كل نهضة."),
    .init(id: 7, title: "أبو بكر الصديق رضي الله عنه", kind: "الصحابة",
          body: "أول من آمن من الرجال الأحرار، وصاحب النبي ﷺ في الهجرة وفي الغار، وأول الخلفاء الراشدين. أنفق ماله كله في سبيل الله يوم تبوك، وثبّت الأمة يوم وفاة النبي ﷺ بقوله: من كان يعبد محمدًا فإن محمدًا قد مات.",
          source: "سورة التوبة، الآية 40؛ صحيح البخاري (3667) و(4452)",
          lesson: "الصديقية صدق وتصديق وبذل."),
    .init(id: 8, title: "عمر بن الخطاب رضي الله عنه", kind: "الصحابة",
          body: "أسلم عمر فعزّ الإسلام به، ولقّبه النبي ﷺ بالفاروق. تولى الخلافة ففتح الله على يديه الشام ومصر وفارس، ووضع الدواوين والتاريخ الهجري، وكان شديد العدل حتى قيل: عدلت فأمنت فنمت.",
          source: "صحيح البخاري (3683)؛ سير أعلام النبلاء للذهبي",
          lesson: "العدل أساس الملك والطمأنينة."),
    .init(id: 9, title: "عثمان بن عفان رضي الله عنه", kind: "الصحابة",
          body: "ذو النورين، تزوج ابنتي النبي ﷺ رقية وأم كلثوم. اشترى بئر رومة وجعلها للمسلمين، وجهّز جيش العسرة، وجمع الناس على مصحف واحد. استشهد صابرًا وهو يقرأ القرآن.",
          source: "صحيح البخاري (3695)؛ سنن الترمذي (3701)",
          lesson: "الجود والحياء من شيم الكرام."),
    .init(id: 10, title: "علي بن أبي طالب رضي الله عنه", kind: "الصحابة",
          body: "ابن عم النبي ﷺ وزوج فاطمة رضي الله عنها، نام في فراش النبي ليلة الهجرة فداءً له، وكان من أشجع الصحابة وأعلمهم. قال ﷺ يوم خيبر: «لأعطين الراية رجلًا يحب الله ورسوله ويحبه الله ورسوله» فأعطاها عليًا.",
          source: "متفق عليه: البخاري (3701)، مسلم (2406)؛ سيرة ابن هشام",
          lesson: "حب الله ورسوله أعظم وسام."),
    .init(id: 11, title: "بلال بن رباح رضي الله عنه", kind: "الصحابة",
          body: "عُذّب بلال رضي الله عنه في مكة ليرجع عن الإسلام فكان يقول: أحدٌ أحد. أعتقه أبو بكر، فصار مؤذن النبي ﷺ، وبشّره النبي بسماع صوت نعليه في الجنة.",
          source: "متفق عليه: البخاري (1149)، مسلم (2458)؛ سيرة ابن هشام",
          lesson: "الثبات على الحق ولو اشتد البلاء."),
    .init(id: 12, title: "سلمان الفارسي رضي الله عنه", kind: "الصحابة",
          body: "رحل سلمان رضي الله عنه من فارس باحثًا عن الحق، وتنقل بين الكنائس والرهبان حتى وصل المدينة وأسلم. وهو صاحب فكرة حفر الخندق يوم الأحزاب، وقال ﷺ: «سلمان منا أهل البيت» في رواية حسّنها بعض أهل العلم.",
          source: "مسند أحمد؛ سيرة ابن هشام (غزوة الخندق)",
          lesson: "من صدق في طلب الحق وصله."),
    .init(id: 13, title: "خديجة بنت خويلد رضي الله عنها", kind: "الصحابة",
          body: "أول من آمن بالنبي ﷺ، وواسته بمالها ونفسها، وثبّتته يوم نزول الوحي. بشّرها جبريل ببيت في الجنة من قصب لا صخب فيه ولا نصب، وكان النبي ﷺ يكثر ذكرها والوفاء لها بعد وفاتها.",
          source: "متفق عليه: البخاري (3820)، مسلم (2432)",
          lesson: "الوفاء والمساندة في الشدة كنز."),
    .init(id: 14, title: "مصعب بن عمير رضي الله عنه", kind: "الصحابة",
          body: "كان مصعب رضي الله عنه من أنعم شباب مكة، فترك النعيم للإسلام، وبعثه النبي ﷺ إلى المدينة معلمًا فأسلم على يديه سعد بن معاذ وأسيد بن حضير. استشهد يوم أحد حاملًا اللواء.",
          source: "سيرة ابن هشام؛ صحيح البخاري (1276)",
          lesson: "الدعوة بالحكمة تفتح القلوب."),
]

public struct StoriesView: View {
    public init() {}
    @State private var kind = "الكل"
    private var filtered: [StoryItem] { storyCatalog.filter { kind == "الكل" || $0.kind == kind } }

    public var body: some View {
        ExtrasScaffold(title: "قصص الأنبياء والصحابة", subtitle: "قصص قصيرة موثّقة بالمصدر، في كل قصة عبرة لليوم.") {
            HStack(spacing: 8) {
                ForEach(["الكل", "الأنبياء", "الصحابة"], id: \.self) { item in
                    Button { kind = item } label: {
                        Text(item).font(AtharFont.caption.weight(.semibold))
                            .foregroundStyle(kind == item ? .white : AtharTheme.navy)
                            .padding(.horizontal, 18).padding(.vertical, 9)
                            .background(kind == item ? AtharTheme.navy : AtharTheme.lavender)
                            .clipShape(Capsule())
                    }.buttonStyle(.plain)
                }
            }
            ForEach(filtered) { story in
                NavigationLink {
                    ExtrasScaffold(title: story.title, subtitle: story.kind) {
                        VStack(alignment: .leading, spacing: 14) {
                            Text(story.body).font(.system(size: 18))
                                .foregroundStyle(AtharTheme.navy).lineSpacing(8)
                            Divider()
                            Label(story.source, systemImage: "text.book.closed.fill")
                                .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                            HStack(spacing: 10) {
                                Image(systemName: "sparkles").foregroundStyle(AtharTheme.gold)
                                Text(story.lesson).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                            }
                            .padding(14).frame(maxWidth: .infinity, alignment: .leading)
                            .background(AtharTheme.lavender.opacity(0.6))
                            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                        }
                        .padding(20).atharCard()
                    }
                    .navigationTitle(story.title).navigationBarTitleDisplayMode(.inline)
                } label: {
                    HStack(spacing: 14) {
                        Image(systemName: story.kind == "الأنبياء" ? "moon.stars.fill" : "person.2.fill")
                            .font(.system(size: 22)).foregroundStyle(AtharTheme.gold)
                            .frame(width: 48, height: 48)
                            .background(AtharTheme.lavender.opacity(0.7))
                            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                        VStack(alignment: .leading, spacing: 4) {
                            Text(story.title).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                                .multilineTextAlignment(.leading)
                            Text("\(story.kind) • \(story.source)")
                                .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                                .multilineTextAlignment(.leading).lineLimit(2)
                        }
                        Spacer()
                        Image(systemName: "chevron.left").foregroundStyle(AtharTheme.muted)
                    }
                    .padding(18).atharCard()
                }.buttonStyle(.plain)
            }
        }
        .navigationTitle("القصص").navigationBarTitleDisplayMode(.inline)
    }
}
