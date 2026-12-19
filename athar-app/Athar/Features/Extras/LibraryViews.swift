import SwiftUI

private struct BookChapter: Identifiable, Hashable {
    let id: String; let title: String; let text: String; let source: String
}

private struct LibraryBook: Identifiable, Hashable {
    let id: String; let title: String; let author: String
    let about: String; let icon: String; let chapters: [BookChapter]
}

private let libraryCatalog: [LibraryBook] = [
    .init(id: "riyad", title: "رياض الصالحين", author: "الإمام النووي رحمه الله",
          about: "مختارات من الآيات والأحاديث الصحيحة في الأخلاق والعبادة والسلوك، مرتبة في أبواب نافعة لكل مسلم.",
          icon: "leaf.fill",
          chapters: [
            .init(id: "riyad-1", title: "باب الإخلاص وإحضار النية",
                  text: "قال تعالى: ﴿وَمَا أُمِرُوا إِلَّا لِيَعْبُدُوا اللَّهَ مُخْلِصِينَ لَهُ الدِّينَ﴾ [البينة: 5]. وعن عمر بن الخطاب رضي الله عنه قال: سمعت رسول الله ﷺ يقول: «إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى، فمن كانت هجرته إلى الله ورسوله فهجرته إلى الله ورسوله، ومن كانت هجرته لدنيا يصيبها أو امرأة ينكحها فهجرته إلى ما هاجر إليه». فالنية روح العمل، وبها يصح أو يفسد.",
                  source: "رياض الصالحين، باب الإخلاص؛ متفق عليه: البخاري (1)، مسلم (1907)"),
            .init(id: "riyad-2", title: "باب التوبة",
                  text: "قال تعالى: ﴿وَتُوبُوا إِلَى اللَّهِ جَمِيعًا أَيُّهَ الْمُؤْمِنُونَ لَعَلَّكُمْ تُفْلِحُونَ﴾ [النور: 31]. وعن أبي هريرة رضي الله عنه قال: سمعت رسول الله ﷺ يقول: «والله إني لأستغفر الله وأتوب إليه في اليوم أكثر من سبعين مرة». وشروط التوبة: الإقلاع عن الذنب، والندم عليه، والعزم ألا يعود إليه، ورد الحقوق إلى أصحابها إن تعلقت بآدمي.",
                  source: "رياض الصالحين، باب التوبة؛ صحيح البخاري (6307)"),
            .init(id: "riyad-3", title: "باب الصبر",
                  text: "قال تعالى: ﴿يَا أَيُّهَا الَّذِينَ آمَنُوا اصْبِرُوا وَصَابِرُوا وَرَابِطُوا وَاتَّقُوا اللَّهَ لَعَلَّكُمْ تُفْلِحُونَ﴾ [آل عمران: 200]. وعن أبي سعيد الخدري رضي الله عنه أن النبي ﷺ قال: «وما أُعطي أحد عطاءً خيرًا وأوسع من الصبر». والصبر على الطاعة وعن المعصية وعلى البلاء من أعظم أبواب الأجر.",
                  source: "رياض الصالحين، باب الصبر؛ متفق عليه: البخاري (1469)، مسلم (1053)"),
            .init(id: "riyad-4", title: "باب الصدق",
                  text: "قال تعالى: ﴿يَا أَيُّهَا الَّذِينَ آمَنُوا اتَّقُوا اللَّهَ وَكُونُوا مَعَ الصَّادِقِينَ﴾ [التوبة: 119]. وعن ابن مسعود رضي الله عنه أن النبي ﷺ قال: «إن الصدق يهدي إلى البر، وإن البر يهدي إلى الجنة، وإن الرجل ليصدق حتى يُكتب عند الله صديقًا».",
                  source: "رياض الصالحين، باب الصدق؛ متفق عليه: البخاري (6094)، مسلم (2607)"),
          ]),
    .init(id: "hisn", title: "حصن المسلم", author: "د. سعيد بن علي بن وهف القحطاني رحمه الله",
          about: "أذكار وأدعية من الكتاب والسنة لليوم والليلة والمناسبات، مع ذكر مصادرها.",
          icon: "shield.fill",
          chapters: [
            .init(id: "hisn-1", title: "فضل الذكر",
                  text: "قال تعالى: ﴿فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ﴾ [البقرة: 152]. وقال ﷺ: «كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن: سبحان الله وبحمده، سبحان الله العظيم». فالذكر حياة القلوب وطمأنينتها: ﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾ [الرعد: 28].",
                  source: "حصن المسلم، فضل الذكر؛ متفق عليه: البخاري (6406)، مسلم (2694)"),
            .init(id: "hisn-2", title: "أذكار الصباح والمساء (مختارات)",
                  text: "آية الكرسي: ﴿اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ...﴾ [البقرة: 255]، من قالها صباحًا حُفظ حتى يمسي. و«بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم» ثلاث مرات. و«رضيت بالله ربًا، وبالإسلام دينًا، وبمحمد ﷺ نبيًا» ثلاث مرات. و«سبحان الله وبحمده» مئة مرة حُطت خطاياه وإن كانت مثل زبد البحر.",
                  source: "حصن المسلم، أذكار الصباح والمساء؛ البخاري (2311)، مسلم (2702)"),
            .init(id: "hisn-3", title: "دعاء الهم والحزن",
                  text: "«اللهم إني أعوذ بك من الهم والحزن، والعجز والكسل، والبخل والجبن، وضَلَع الدين وغلبة الرجال». كان النبي ﷺ يكثر من هذا الدعاء ويعلّمه أصحابه، ففيه الاستعاذة من أسباب ضيق الصدر كلها.",
                  source: "حصن المسلم، دعاء الهم والحزن؛ صحيح البخاري (6369)"),
            .init(id: "hisn-4", title: "أذكار النوم والاستيقاظ",
                  text: "إذا أوى إلى فراشه قال ﷺ: «باسمك اللهم أموت وأحيا»، ويقرأ آية الكرسي وخواتيم البقرة والمعوذات وينفث في كفيه ويمسح جسده. وإذا استيقظ قال: «الحمد لله الذي أحيانا بعد ما أماتنا وإليه النشور».",
                  source: "حصن المسلم، أذكار النوم؛ صحيح البخاري (6312) و(5017)"),
          ]),
    .init(id: "nawawi40", title: "الأربعون النووية", author: "الإمام النووي رحمه الله",
          about: "اثنان وأربعون حديثًا تجمع قواعد الدين الكبرى، عليها مدار الإسلام عند كثير من أهل العلم.",
          icon: "list.number",
          chapters: [
            .init(id: "nawawi-1", title: "الحديث الأول: الأعمال بالنيات",
                  text: "عن أمير المؤمنين أبي حفص عمر بن الخطاب رضي الله عنه قال: سمعت رسول الله ﷺ يقول: «إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى...». هذا الحديث أصل في الإخلاص، قال الإمام الشافعي: يدخل في سبعين بابًا من الفقه.",
                  source: "الأربعون النووية (1)؛ متفق عليه: البخاري (1)، مسلم (1907)"),
            .init(id: "nawawi-2", title: "الحديث الثاني: حديث جبريل",
                  text: "سأل جبريل عليه السلام النبي ﷺ عن الإسلام والإيمان والإحسان والساعة، فبيّن ﷺ أركان الإسلام الخمسة، وأركان الإيمان الستة، وأن الإحسان أن تعبد الله كأنك تراه فإن لم تكن تراه فإنه يراك. ثم قال: «هذا جبريل أتاكم يعلمكم دينكم».",
                  source: "الأربعون النووية (2)؛ صحيح مسلم (8)"),
            .init(id: "nawawi-3", title: "الحديث السابع: الدين النصيحة",
                  text: "عن تميم الداري رضي الله عنه أن النبي ﷺ قال: «الدين النصيحة». قلنا: لمن؟ قال: «لله ولكتابه ولرسوله ولأئمة المسلمين وعامتهم». فالنصيحة هي إرادة الخير للمنصوح، وهي عماد التعامل بين المسلمين.",
                  source: "الأربعون النووية (7)؛ صحيح مسلم (55)"),
            .init(id: "nawawi-4", title: "الحديث الثالث عشر: حب الخير للمسلمين",
                  text: "عن أنس بن مالك رضي الله عنه أن النبي ﷺ قال: «لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه». فكمال الإيمان أن تتمنى للناس من الخير ما تتمناه لنفسك، وأن تكره لهم ما تكرهه لنفسك.",
                  source: "الأربعون النووية (13)؛ متفق عليه: البخاري (13)، مسلم (45)"),
          ]),
    .init(id: "seerah", title: "مختصر السيرة النبوية", author: "مختصر موثّق من سيرة ابن هشام",
          about: "ملخص لأهم مراحل سيرة النبي ﷺ من مولده إلى وفاته، بأسلوب مبسط موثّق.",
          icon: "moon.stars.fill",
          chapters: [
            .init(id: "seerah-1", title: "المولد والنشأة",
                  text: "وُلد النبي محمد ﷺ في مكة عام الفيل، يتيم الأب، ثم فقد أمه وهو صغير، فكفله جده عبد المطلب ثم عمه أبو طالب. عُرف بين قومه بالصادق الأمين، وتزوج خديجة رضي الله عنها وهو في الخامسة والعشرين.",
                  source: "سيرة ابن هشام؛ صحيح البخاري (3821)"),
            .init(id: "seerah-2", title: "البعثة والدعوة في مكة",
                  text: "نزل الوحي على النبي ﷺ في غار حراء وهو في الأربعين، فدعا إلى توحيد الله سرًا ثم جهرًا، وصبر وأصحابه على أذى قريش ثلاثة عشر عامًا، وهاجر بعضهم إلى الحبشة، ثم أُسري به ﷺ إلى بيت المقدس وعُرج به إلى السماء وفُرضت الصلوات الخمس.",
                  source: "سيرة ابن هشام؛ صحيح البخاري (3) و(3887)"),
            .init(id: "seerah-3", title: "الهجرة وبناء المدينة",
                  text: "هاجر النبي ﷺ إلى المدينة المنورة فاستقبله الأنصار، وبنى المسجد النبوي، وآخى بين المهاجرين والأنصار، وكتب صحيفة المدينة لتنظيم المجتمع. وكانت الهجرة بداية التاريخ الهجري.",
                  source: "سيرة ابن هشام؛ صحيح البخاري (3906)"),
            .init(id: "seerah-4", title: "الغزوات وفتح مكة والوفاة",
                  text: "وقعت غزوات بدر وأحد والخندق دفاعًا عن المدينة، ثم صلح الحديبية، ثم فتح مكة سنة 8هـ فعفا ﷺ عن أهلها. وحج حجة الوداع سنة 10هـ وخطب خطبته الجامعة، وتوفي ﷺ في المدينة سنة 11هـ ودُفن في حجرة عائشة رضي الله عنها.",
                  source: "سيرة ابن هشام؛ صحيح البخاري (4280) و(4409)"),
          ]),
    .init(id: "akhlaq", title: "الأخلاق النبوية", author: "مختارات موثّقة من السنة",
          about: "مواقف وأحاديث في أخلاق النبي ﷺ: الرحمة والرفق والعفو والجود، للاقتداء العملي.",
          icon: "heart.fill",
          chapters: [
            .init(id: "akhlaq-1", title: "الرحمة",
                  text: "قال تعالى: ﴿وَمَا أَرْسَلْنَاكَ إِلَّا رَحْمَةً لِّلْعَالَمِينَ﴾ [الأنبياء: 107]. وقال ﷺ: «الراحمون يرحمهم الرحمن، ارحموا من في الأرض يرحمكم من في السماء». وكان ﷺ يرحم الصغير والكبير وحتى الحيوان.",
                  source: "سورة الأنبياء، الآية 107؛ سنن الترمذي (1924)"),
            .init(id: "akhlaq-2", title: "الرفق",
                  text: "قال ﷺ: «إن الله رفيق يحب الرفق في الأمر كله»، وقال: «ما كان الرفق في شيء إلا زانه، ولا نُزع من شيء إلا شانه». فالرفق في الكلام والتعليم والأسرة مفتاح القلوب.",
                  source: "متفق عليه: البخاري (6927)، مسلم (2165) و(2594)"),
            .init(id: "akhlaq-3", title: "العفو",
                  text: "يوم فتح مكة قال ﷺ لقومه الذين آذوه: «اذهبوا فأنتم الطلقاء» كما في السيرة. وقالت عائشة رضي الله عنها: ما انتقم رسول الله ﷺ لنفسه في شيء قط إلا أن تُنتهك حرمة الله فينتقم لله بها.",
                  source: "سيرة ابن هشام (فتح مكة)؛ متفق عليه: البخاري (3560)، مسلم (2327)"),
            .init(id: "akhlaq-4", title: "الجود والكرم",
                  text: "كان النبي ﷺ أجود الناس، وكان أجود ما يكون في رمضان حين يلقاه جبريل فيدارسه القرآن، فهو أجود بالخير من الريح المرسلة. وقال ﷺ: «اليد العليا خير من اليد السفلى، واليد العليا هي المنفقة».",
                  source: "متفق عليه: البخاري (6) و(1429)، مسلم (2308) و(1033)"),
          ]),
]

public struct LibraryView: View {
    public init() {}
    @AppStorage("athar.library.bookmarks") private var bookmarksRaw = ""
    @State private var showBookmarksOnly = false

    private var bookmarks: Set<String> {
        Set(bookmarksRaw.split(separator: ",").map(String.init).filter { !$0.isEmpty })
    }

    public var body: some View {
        ExtrasScaffold(title: "المكتبة", subtitle: "كتب موثّقة بفصول مضمّنة للقراءة داخل التطبيق، مع إشارات مرجعية محفوظة.") {
            Toggle(isOn: $showBookmarksOnly) {
                Label("إشاراتي المرجعية فقط (\(bookmarks.count))", systemImage: "bookmark.fill")
                    .font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
            }
            .tint(AtharTheme.gold).padding(18).atharCard()

            ForEach(libraryCatalog) { book in
                let visible = showBookmarksOnly
                    ? book.chapters.filter { bookmarks.contains($0.id) } : book.chapters
                if !visible.isEmpty {
                    VStack(alignment: .leading, spacing: 12) {
                        HStack(spacing: 14) {
                            Image(systemName: book.icon).font(.system(size: 26))
                                .foregroundStyle(.white).frame(width: 56, height: 72)
                                .background(AtharTheme.navy)
                                .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                            VStack(alignment: .leading, spacing: 4) {
                                Text(book.title).font(AtharFont.title).foregroundStyle(AtharTheme.navy)
                                Text(book.author).font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                                Text(book.about).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                                    .lineSpacing(3)
                            }
                        }
                        Divider()
                        ForEach(visible) { chapter in
                            NavigationLink {
                                ChapterReaderView(book: book, chapter: chapter,
                                                  bookmarksRaw: $bookmarksRaw)
                            } label: {
                                HStack(spacing: 10) {
                                    Image(systemName: bookmarks.contains(chapter.id)
                                          ? "bookmark.fill" : "bookmark")
                                        .foregroundStyle(AtharTheme.gold)
                                    Text(chapter.title).font(AtharFont.body)
                                        .foregroundStyle(AtharTheme.navy)
                                        .multilineTextAlignment(.leading)
                                    Spacer()
                                    Image(systemName: "chevron.left")
                                        .foregroundStyle(AtharTheme.muted)
                                }
                                .contentShape(Rectangle()).padding(.vertical, 6)
                            }.buttonStyle(.plain)
                        }
                    }
                    .padding(20).atharCard()
                }
            }

            if showBookmarksOnly && bookmarks.isEmpty {
                Text("لا إشارات مرجعية بعد. افتح أي فصل واضغط زر الإشارة لحفظه هنا.")
                    .font(AtharFont.body).foregroundStyle(AtharTheme.muted)
                    .frame(maxWidth: .infinity, alignment: .center)
                    .padding(24).atharCard()
            }
        }
        .navigationTitle("المكتبة").navigationBarTitleDisplayMode(.inline)
    }
}

private struct ChapterReaderView: View {
    let book: LibraryBook
    let chapter: BookChapter
    @Binding var bookmarksRaw: String
    private var isBookmarked: Bool {
        bookmarksRaw.split(separator: ",").map(String.init).contains(chapter.id)
    }

    var body: some View {
        ExtrasScaffold(title: chapter.title, subtitle: "\(book.title) — \(book.author)") {
            VStack(alignment: .leading, spacing: 16) {
                Text(chapter.text).font(.system(size: 19))
                    .foregroundStyle(AtharTheme.navy).lineSpacing(9)
                Divider()
                Label(chapter.source, systemImage: "text.book.closed.fill")
                    .font(AtharFont.caption).foregroundStyle(AtharTheme.muted).lineSpacing(4)
            }
            .padding(22).atharCard()

            Button {
                var ids = Set(bookmarksRaw.split(separator: ",").map(String.init).filter { !$0.isEmpty })
                if ids.contains(chapter.id) { ids.remove(chapter.id) } else { ids.insert(chapter.id) }
                bookmarksRaw = ids.sorted().joined(separator: ",")
            } label: {
                Label(isBookmarked ? "محفوظ في إشاراتي — اضغط للإزالة" : "احفظ في إشاراتي المرجعية",
                      systemImage: isBookmarked ? "bookmark.fill" : "bookmark")
                    .font(AtharFont.headline).foregroundStyle(.white)
                    .frame(maxWidth: .infinity).padding(.vertical, 16)
                    .background(isBookmarked ? AtharTheme.gold : AtharTheme.navy)
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            }.buttonStyle(.plain)
        }
        .navigationTitle(chapter.title).navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - Noor clips links

public struct NoorClipsView: View {
    public init() {}

    private struct Platform: Identifiable {
        let id: String; let name: String; let handle: String
        let detail: String; let icon: String; let url: URL
    }

    private let platforms: [Platform] = [
        .init(id: "ig", name: "إنستغرام", handle: "@nooralawwaleen",
              detail: "قصص الصحابة والمواعظ اليومية بلا موسيقى",
              icon: "camera.fill",
              url: URL(string: "https://www.instagram.com/nooralawwaleen")!),
        .init(id: "yt", name: "يوتيوب", handle: "@nooralawwaleen",
              detail: "المقاطع القصيرة وكرتون أَثَر",
              icon: "play.rectangle.fill",
              url: URL(string: "https://www.youtube.com/@nooralawwaleen")!),
        .init(id: "tt", name: "تيك توك", handle: "@nooralawwaleen",
              detail: "مقاطع قصيرة موثّقة المصدر",
              icon: "music.note",
              url: URL(string: "https://www.tiktok.com/@nooralawwaleen")!),
    ]

    public var body: some View {
        ExtrasScaffold(title: "مقاطع نور الأولين", subtitle: "تابع قناة «نور الأولين» على منصاتها الرسمية — تُفتح الروابط في تطبيقاتها.") {
            ForEach(platforms) { platform in
                Link(destination: platform.url) {
                    HStack(spacing: 14) {
                        Image(systemName: platform.icon).font(.system(size: 24))
                            .foregroundStyle(.white).frame(width: 54, height: 54)
                            .background(AtharTheme.navy)
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                        VStack(alignment: .leading, spacing: 4) {
                            Text(platform.name).font(AtharFont.headline)
                                .foregroundStyle(AtharTheme.navy)
                            Text(platform.handle).font(AtharFont.caption)
                                .foregroundStyle(AtharTheme.gold)
                            Text(platform.detail).font(AtharFont.caption)
                                .foregroundStyle(AtharTheme.muted)
                        }
                        Spacer()
                        Image(systemName: "arrow.up.left.square.fill")
                            .foregroundStyle(AtharTheme.periwinkle)
                    }
                    .padding(18).atharCard()
                }.buttonStyle(.plain)
            }
            Text("المحتوى بلا موسيقى، وكل قصة أو موعظة مذكورة بمصدرها داخل المقطع.")
                .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                .frame(maxWidth: .infinity, alignment: .center)
        }
        .navigationTitle("نور الأولين").navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - Ko-fi books shelf

public struct KofiShelfView: View {
    public init() {}

    private struct ShelfItem: Identifiable {
        let id: String; let icon: String; let title: String; let detail: String
    }

    private let items: [ShelfItem] = [
        .init(id: "books", icon: "book.fill", title: "كتب نور الأولين",
              detail: "كتب إلكترونية في قصص الصحابة والسيرة والأذكار، بأغلفة وتصميم فاخر."),
        .init(id: "packs", icon: "doc.richtext.fill", title: "حزم وملفات جاهزة",
              detail: "حزم محتوى وملفات نافعة للقراءة والطباعة والمشاركة مع الأهل."),
        .init(id: "support", icon: "heart.fill", title: "دعم استمرار المحتوى",
              detail: "كل شراء أو دعم عبر Ko-fi يساعد على استمرار إنتاج المقاطع الموثّقة بلا موسيقى."),
    ]

    public var body: some View {
        ExtrasScaffold(title: "رف كتب Ko-fi", subtitle: "كتب وحزم «نور الأولين» متاحة على متجر Ko-fi الرسمي.") {
            ForEach(items) { item in
                HStack(spacing: 14) {
                    Image(systemName: item.icon).font(.system(size: 24))
                        .foregroundStyle(AtharTheme.gold).frame(width: 54, height: 54)
                        .background(AtharTheme.lavender.opacity(0.7))
                        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                    VStack(alignment: .leading, spacing: 4) {
                        Text(item.title).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                        Text(item.detail).font(AtharFont.caption)
                            .foregroundStyle(AtharTheme.muted).lineSpacing(3)
                    }
                    Spacer()
                }
                .padding(18).atharCard()
            }

            Link(destination: URL(string: "https://ko-fi.com/nooralawwaleen")!) {
                Label("تصفح الكتب على Ko-fi", systemImage: "arrow.up.left.square.fill")
                    .font(AtharFont.headline).foregroundStyle(.white)
                    .frame(maxWidth: .infinity).padding(.vertical, 18)
                    .background(AtharTheme.navy)
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            }.buttonStyle(.plain)

            Text("ko-fi.com/nooralawwaleen")
                .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                .frame(maxWidth: .infinity, alignment: .center)
        }
        .navigationTitle("كتب Ko-fi").navigationBarTitleDisplayMode(.inline)
    }
}
