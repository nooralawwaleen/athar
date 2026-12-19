import SwiftUI

// MARK: - أسماء الله الحسنى (99)
//
// The well-known list as narrated by al-Tirmidhi and Ibn Majah. Scholars
// differ on the enumeration's chain and on some individual names; the
// names of Allah are not limited to ninety-nine. Meanings below are brief
// glosses for reflection, not full شرح.

private struct DivineName: Identifiable {
    let id: Int
    let name: String
    let meaning: String
}

private let divineNames: [DivineName] = [
    .init(id: 1, name: "الرحمن", meaning: "ذو الرحمة الواسعة التي وسعت كل شيء"),
    .init(id: 2, name: "الرحيم", meaning: "المنعم برحمته على من يشاء من عباده"),
    .init(id: 3, name: "الملك", meaning: "المتصرف في ملكه كيف يشاء"),
    .init(id: 4, name: "القدوس", meaning: "المنزه عن كل نقص وعيب"),
    .init(id: 5, name: "السلام", meaning: "السالم من كل عيب، ومسلِّم عباده"),
    .init(id: 6, name: "المؤمن", meaning: "المصدّق رسله، المؤمِّن عباده من الظلم"),
    .init(id: 7, name: "المهيمن", meaning: "الرقيب الحافظ الشاهد على خلقه"),
    .init(id: 8, name: "العزيز", meaning: "الغالب الذي لا يُقهر"),
    .init(id: 9, name: "الجبار", meaning: "العالي القاهر، الجابر كسر عباده"),
    .init(id: 10, name: "المتكبر", meaning: "المتعالي عن صفات الخلق ونقائصهم"),
    .init(id: 11, name: "الخالق", meaning: "المبدع للخلق على غير مثال سابق"),
    .init(id: 12, name: "البارئ", meaning: "المنشئ للخلق بريئًا من التفاوت"),
    .init(id: 13, name: "المصور", meaning: "المصوّر خلقه كيف شاء"),
    .init(id: 14, name: "الغفار", meaning: "كثير المغفرة لذنوب عباده"),
    .init(id: 15, name: "القهار", meaning: "الغالب كل شيء بقدرته"),
    .init(id: 16, name: "الوهاب", meaning: "كثير العطاء بلا عوض"),
    .init(id: 17, name: "الرزاق", meaning: "المتكفل بأرزاق جميع خلقه"),
    .init(id: 18, name: "الفتاح", meaning: "الحاكم بين عباده، الفاتح أبواب رحمته"),
    .init(id: 19, name: "العليم", meaning: "المحيط علمه بكل شيء"),
    .init(id: 20, name: "القابض", meaning: "يقبض الرزق عمن يشاء بحكمته"),
    .init(id: 21, name: "الباسط", meaning: "يبسط الرزق لمن يشاء بفضله"),
    .init(id: 22, name: "الخافض", meaning: "يخفض الجبابرة والمتكبرين"),
    .init(id: 23, name: "الرافع", meaning: "يرفع أولياءه بالطاعات والدرجات"),
    .init(id: 24, name: "المعز", meaning: "يهب العزة لمن يشاء"),
    .init(id: 25, name: "المذل", meaning: "يذل من يشاء بعدله"),
    .init(id: 26, name: "السميع", meaning: "الذي يسمع كل شيء"),
    .init(id: 27, name: "البصير", meaning: "الذي يبصر كل شيء"),
    .init(id: 28, name: "الحكم", meaning: "الحاكم العدل بين عباده"),
    .init(id: 29, name: "العدل", meaning: "المنزه عن الظلم في أحكامه"),
    .init(id: 30, name: "اللطيف", meaning: "الرفيق بعباده، العالم بدقائق الأمور"),
    .init(id: 31, name: "الخبير", meaning: "العالم ببواطن الأمور وخفاياها"),
    .init(id: 32, name: "الحليم", meaning: "الذي لا يعجل بالعقوبة على العصاة"),
    .init(id: 33, name: "العظيم", meaning: "ذو العظمة والجلال"),
    .init(id: 34, name: "الغفور", meaning: "الساتر لذنوب عباده المتجاوز عنها"),
    .init(id: 35, name: "الشكور", meaning: "الذي يجازي على القليل بالكثير"),
    .init(id: 36, name: "العلي", meaning: "المتعالي فوق خلقه بذاته وقدره"),
    .init(id: 37, name: "الكبير", meaning: "الأكبر من كل شيء"),
    .init(id: 38, name: "الحفيظ", meaning: "الحافظ لكل شيء"),
    .init(id: 39, name: "المقيت", meaning: "الموصل لكل مخلوق قوته، المقتدر"),
    .init(id: 40, name: "الحسيب", meaning: "الكافي عباده، المحاسب لهم"),
    .init(id: 41, name: "الجليل", meaning: "الموصوف بصفات الجلال والعظمة"),
    .init(id: 42, name: "الكريم", meaning: "كثير الخير والعطاء"),
    .init(id: 43, name: "الرقيب", meaning: "المطلع على كل شيء لا يغيب عنه شيء"),
    .init(id: 44, name: "المجيب", meaning: "الذي يجيب دعاء من دعاه"),
    .init(id: 45, name: "الواسع", meaning: "الذي وسع كل شيء رحمة وعلمًا"),
    .init(id: 46, name: "الحكيم", meaning: "المحكم خلقه وأمره، يضع الشيء موضعه"),
    .init(id: 47, name: "الودود", meaning: "المحب لأوليائه، المحبوب لهم"),
    .init(id: 48, name: "المجيد", meaning: "الواسع الكرم والشرف"),
    .init(id: 49, name: "الباعث", meaning: "باعث الرسل، وباعث الخلق يوم القيامة"),
    .init(id: 50, name: "الشهيد", meaning: "الحاضر الذي لا يغيب عنه شيء"),
    .init(id: 51, name: "الحق", meaning: "الثابت الذي لا يزول"),
    .init(id: 52, name: "الوكيل", meaning: "المتكفل بأمور عباده"),
    .init(id: 53, name: "القوي", meaning: "التام القدرة الذي لا يعجزه شيء"),
    .init(id: 54, name: "المتين", meaning: "الشديد القوة"),
    .init(id: 55, name: "الولي", meaning: "الناصر المتولي أمور عباده"),
    .init(id: 56, name: "الحميد", meaning: "المستحق للحمد في كل حال"),
    .init(id: 57, name: "المحصي", meaning: "الذي أحصى كل شيء عددًا"),
    .init(id: 58, name: "المبدئ", meaning: "الذي بدأ الخلق واخترعه"),
    .init(id: 59, name: "المعيد", meaning: "الذي يعيد الخلق بعد الموت"),
    .init(id: 60, name: "المحيي", meaning: "واهب الحياة لمن يشاء"),
    .init(id: 61, name: "المميت", meaning: "المقدّر الموت على خلقه"),
    .init(id: 62, name: "الحي", meaning: "الكامل الحياة الذي لا يموت"),
    .init(id: 63, name: "القيوم", meaning: "القائم بنفسه، المقيم لغيره"),
    .init(id: 64, name: "الواجد", meaning: "الغني الذي لا يفتقر"),
    .init(id: 65, name: "الماجد", meaning: "الواسع الكرم والمجد"),
    .init(id: 66, name: "الواحد", meaning: "المنفرد بالألوهية والربوبية"),
    .init(id: 67, name: "الأحد", meaning: "المتفرد بالوحدانية، لا شريك له ولا نظير"),
    .init(id: 68, name: "الصمد", meaning: "السيد الذي يُقصد في الحوائج"),
    .init(id: 69, name: "القادر", meaning: "التام القدرة على كل شيء"),
    .init(id: 70, name: "المقتدر", meaning: "الكامل القدرة لا يمتنع عليه شيء"),
    .init(id: 71, name: "المقدم", meaning: "يقدّم من يشاء بفضله"),
    .init(id: 72, name: "المؤخر", meaning: "يؤخّر من يشاء بعدله وحكمته"),
    .init(id: 73, name: "الأول", meaning: "الذي ليس قبله شيء"),
    .init(id: 74, name: "الآخر", meaning: "الذي ليس بعده شيء"),
    .init(id: 75, name: "الظاهر", meaning: "الذي ليس فوقه شيء"),
    .init(id: 76, name: "الباطن", meaning: "الذي ليس دونه شيء، المحتجب عن الأبصار"),
    .init(id: 77, name: "الوالي", meaning: "المالك للأشياء المتصرف فيها"),
    .init(id: 78, name: "المتعالي", meaning: "المنزه عن كل سوء، العالي فوق خلقه"),
    .init(id: 79, name: "البر", meaning: "اللطيف بعباده، كثير الإحسان إليهم"),
    .init(id: 80, name: "التواب", meaning: "الذي يقبل توبة عباده مرة بعد مرة"),
    .init(id: 81, name: "المنتقم", meaning: "المنتقم ممن عصاه بعدله"),
    .init(id: 82, name: "العفو", meaning: "الذي يمحو السيئات ويتجاوز عنها"),
    .init(id: 83, name: "الرؤوف", meaning: "شديد الرأفة والرحمة بعباده"),
    .init(id: 84, name: "مالك الملك", meaning: "المتصرف في الملك يؤتيه من يشاء"),
    .init(id: 85, name: "ذو الجلال والإكرام", meaning: "المستحق للإجلال والإكرام وحده"),
    .init(id: 86, name: "المقسط", meaning: "العدل في حكمه"),
    .init(id: 87, name: "الجامع", meaning: "الذي يجمع الخلائق ليوم الحساب"),
    .init(id: 88, name: "الغني", meaning: "المستغني عن كل ما سواه"),
    .init(id: 89, name: "المغني", meaning: "الذي يغني من يشاء من عباده"),
    .init(id: 90, name: "المانع", meaning: "الذي يمنع العطاء عمن يشاء بحكمته"),
    .init(id: 91, name: "الضار", meaning: "الذي يقدّر الضر على من يشاء بعدله"),
    .init(id: 92, name: "النافع", meaning: "الذي يقدّر النفع لمن يشاء بفضله"),
    .init(id: 93, name: "النور", meaning: "نور السماوات والأرض وهادي أهلهما"),
    .init(id: 94, name: "الهادي", meaning: "الذي يهدي من يشاء إلى الحق"),
    .init(id: 95, name: "البديع", meaning: "مبدع الخلق على غير مثال سابق"),
    .init(id: 96, name: "الباقي", meaning: "الدائم الذي لا يفنى"),
    .init(id: 97, name: "الوارث", meaning: "الباقي بعد فناء خلقه، ترجع إليه الأمور"),
    .init(id: 98, name: "الرشيد", meaning: "المرشد خلقه لمصالحهم"),
    .init(id: 99, name: "الصبور", meaning: "الذي لا يعجل بالعقوبة على العصاة"),
]

public struct Names99View: View {
    public init() {}

    @State private var query: String = ""
    @State private var selected: DivineName?

    private var dailyName: DivineName {
        let day = Calendar.current.ordinality(of: .day, in: .year, for: Date()) ?? 1
        return divineNames[(day - 1) % divineNames.count]
    }

    private var visible: [DivineName] {
        let q = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !q.isEmpty else { return divineNames }
        return divineNames.filter {
            $0.name.contains(q) || $0.meaning.contains(q) || "\($0.id)" == q
        }
    }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                VStack(alignment: .leading, spacing: 6) {
                    Text("أسماء الله الحسنى")
                        .font(AtharFont.largeTitle)
                        .foregroundStyle(AtharTheme.navy)
                    Text("«إن لله تسعة وتسعين اسمًا، مائة إلا واحدًا، من أحصاها دخل الجنة» — متفق عليه")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                        .lineSpacing(4)
                }

                dailyCard
                searchField

                Text("\(visible.count) اسمًا — اضغط أي اسم لعرض معناه")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)

                if visible.isEmpty {
                    Text("لا نتائج مطابقة لبحثك.")
                        .font(AtharFont.body)
                        .foregroundStyle(AtharTheme.muted)
                        .frame(maxWidth: .infinity, alignment: .center)
                        .padding(.vertical, 32)
                } else {
                    LazyVGrid(
                        columns: [GridItem(.adaptive(minimum: 104), spacing: 12)],
                        spacing: 12
                    ) {
                        ForEach(visible) { item in
                            nameCell(item)
                        }
                    }
                }

                Text("السرد المعروض هو المشهور المروي عند الترمذي وابن ماجه، وقد اختلف أهل العلم في إسناد سرد الأسماء وفي تعيين بعضها، وأسماء الله ليست محصورة في تسعة وتسعين. المعاني مختصرة للتدبر، وليست شرحًا كاملًا.")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                    .lineSpacing(4)
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 24)
            .padding(.bottom, 120)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .environment(\.layoutDirection, .rightToLeft)
        .sheet(item: $selected) { item in
            nameDetail(item)
        }
    }

    private var dailyCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Label("اسم اليوم", systemImage: "sparkles")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.gold)
            Text(dailyName.name)
                .font(.system(size: 40, weight: .bold))
                .foregroundStyle(.white)
            Text(dailyName.meaning)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.lavender)
                .lineSpacing(5)
            Text("«ولله الأسماء الحسنى فادعوه بها» — سورة الأعراف، الآية 180")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.lavender)
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            LinearGradient(colors: [AtharTheme.navy, AtharTheme.navyDeep],
                           startPoint: .topLeading, endPoint: .bottomTrailing)
        )
        .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous))
    }

    private var searchField: some View {
        HStack(spacing: 10) {
            Image(systemName: "magnifyingglass")
                .foregroundStyle(AtharTheme.muted)
            TextField("ابحث باسم أو معنى…", text: $query)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
                .autocorrectionDisabled()
            if !query.isEmpty {
                Button { query = "" } label: {
                    Image(systemName: "xmark.circle.fill")
                        .foregroundStyle(AtharTheme.muted)
                }
                .buttonStyle(.plain)
                .accessibilityLabel("مسح البحث")
            }
        }
        .padding(14)
        .atharCard()
    }

    private func nameCell(_ item: DivineName) -> some View {
        Button {
            selected = item
        } label: {
            VStack(spacing: 6) {
                Text("\(item.id)")
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundStyle(AtharTheme.gold)
                Text(item.name)
                    .font(AtharFont.headline)
                    .foregroundStyle(AtharTheme.navy)
                    .multilineTextAlignment(.center)
                    .minimumScaleFactor(0.75)
                    .lineLimit(2)
            }
            .frame(maxWidth: .infinity)
            .frame(height: 86)
            .padding(.horizontal, 6)
            .atharCard()
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(item.name): \(item.meaning)")
    }

    private func nameDetail(_ item: DivineName) -> some View {
        VStack(spacing: 16) {
            Text("\(item.id) من 99")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
            Text(item.name)
                .font(.system(size: 44, weight: .bold))
                .foregroundStyle(AtharTheme.navy)
                .multilineTextAlignment(.center)
            Text(item.meaning)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navyDeep)
                .multilineTextAlignment(.center)
                .lineSpacing(6)
            ShareLink(item: "\(item.name): \(item.meaning)") {
                Label("مشاركة", systemImage: "square.and.arrow.up")
                    .font(AtharFont.headline)
                    .foregroundStyle(.white)
                    .padding(.horizontal, 22)
                    .padding(.vertical, 12)
                    .background(AtharTheme.navy)
                    .clipShape(Capsule())
            }
        }
        .padding(28)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(AtharTheme.background.ignoresSafeArea())
        .environment(\.layoutDirection, .rightToLeft)
        .presentationDetents([.medium])
    }
}
