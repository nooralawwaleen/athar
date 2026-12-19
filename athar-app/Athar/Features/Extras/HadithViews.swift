import SwiftUI

// MARK: - Hadith hub (الأربعون النووية + مختارات من رياض الصالحين)
//
// Embedded, sourced sample data. Entries flagged `isComplete` reproduce the
// full (short) text; the rest show the well-known core wording and are
// labelled «مختصر» in the UI so nothing abbreviated is presented as complete.
// Sources are given per hadith. This is a reading aid, not a substitute for
// the printed books / شرح.

private struct HadithEntry: Identifiable {
    let id: String
    let collection: String        // "الأربعون النووية" / "رياض الصالحين"
    let number: Int
    let title: String
    let text: String
    let narrator: String
    let source: String
    let isComplete: Bool
}

private enum HadithData {
    static let nawawi = "الأربعون النووية"
    static let riyad = "رياض الصالحين"

    static let all: [HadithEntry] = nawawiEntries + riyadEntries

    // الأربعون النووية — 42 hadith, in the book's order.
    static let nawawiEntries: [HadithEntry] = [
        .init(id: "n1", collection: nawawi, number: 1, title: "الأعمال بالنيات",
              text: "إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى، فمن كانت هجرته إلى الله ورسوله فهجرته إلى الله ورسوله، ومن كانت هجرته لدنيا يصيبها أو امرأة ينكحها فهجرته إلى ما هاجر إليه",
              narrator: "عمر بن الخطاب رضي الله عنه", source: "متفق عليه", isComplete: true),
        .init(id: "n2", collection: nawawi, number: 2, title: "حديث جبريل: الإسلام والإيمان والإحسان",
              text: "بينما نحن جلوس عند رسول الله ﷺ ذات يوم إذ طلع علينا رجل شديد بياض الثياب… فقال: يا محمد، أخبرني عن الإسلام… قال: فأخبرني عن الإيمان… قال: فأخبرني عن الإحسان، قال: أن تعبد الله كأنك تراه، فإن لم تكن تراه فإنه يراك",
              narrator: "عمر بن الخطاب رضي الله عنه", source: "رواه مسلم", isComplete: false),
        .init(id: "n3", collection: nawawi, number: 3, title: "بُني الإسلام على خمس",
              text: "بُني الإسلام على خمس: شهادة أن لا إله إلا الله وأن محمدًا رسول الله، وإقام الصلاة، وإيتاء الزكاة، والحج، وصوم رمضان",
              narrator: "عبد الله بن عمر رضي الله عنهما", source: "متفق عليه", isComplete: true),
        .init(id: "n4", collection: nawawi, number: 4, title: "خلق الإنسان وكتابة رزقه وأجله",
              text: "إن أحدكم يُجمع خلقه في بطن أمه أربعين يومًا نطفة، ثم يكون علقة مثل ذلك، ثم يكون مضغة مثل ذلك، ثم يُرسل إليه الملك فينفخ فيه الروح، ويؤمر بأربع كلمات: بكتب رزقه، وأجله، وعمله، وشقي أو سعيد…",
              narrator: "عبد الله بن مسعود رضي الله عنه", source: "متفق عليه", isComplete: false),
        .init(id: "n5", collection: nawawi, number: 5, title: "ردّ المحدثات في الدين",
              text: "من أحدث في أمرنا هذا ما ليس منه فهو ردّ. وفي رواية لمسلم: من عمل عملًا ليس عليه أمرنا فهو ردّ",
              narrator: "عائشة رضي الله عنها", source: "متفق عليه", isComplete: true),
        .init(id: "n6", collection: nawawi, number: 6, title: "الحلال بيّن والحرام بيّن",
              text: "إن الحلال بيّن، وإن الحرام بيّن، وبينهما أمور مشتبهات لا يعلمهن كثير من الناس، فمن اتقى الشبهات فقد استبرأ لدينه وعرضه… ألا وإن في الجسد مضغة إذا صلحت صلح الجسد كله، وإذا فسدت فسد الجسد كله، ألا وهي القلب",
              narrator: "النعمان بن بشير رضي الله عنهما", source: "متفق عليه", isComplete: false),
        .init(id: "n7", collection: nawawi, number: 7, title: "الدين النصيحة",
              text: "الدين النصيحة. قلنا: لمن؟ قال: لله، ولكتابه، ولرسوله، ولأئمة المسلمين وعامتهم",
              narrator: "تميم الداري رضي الله عنه", source: "رواه مسلم", isComplete: true),
        .init(id: "n8", collection: nawawi, number: 8, title: "حرمة دم المسلم وماله",
              text: "أُمرت أن أقاتل الناس حتى يشهدوا أن لا إله إلا الله وأن محمدًا رسول الله، ويقيموا الصلاة، ويؤتوا الزكاة، فإذا فعلوا ذلك عصموا مني دماءهم وأموالهم إلا بحق الإسلام، وحسابهم على الله تعالى",
              narrator: "عبد الله بن عمر رضي الله عنهما", source: "متفق عليه", isComplete: true),
        .init(id: "n9", collection: nawawi, number: 9, title: "النهي عن كثرة السؤال والاختلاف",
              text: "ما نهيتكم عنه فاجتنبوه، وما أمرتكم به فأتوا منه ما استطعتم، فإنما أهلك الذين من قبلكم كثرة مسائلهم واختلافهم على أنبيائهم",
              narrator: "أبو هريرة رضي الله عنه", source: "متفق عليه", isComplete: true),
        .init(id: "n10", collection: nawawi, number: 10, title: "إن الله طيّب لا يقبل إلا طيّبًا",
              text: "إن الله تعالى طيّب لا يقبل إلا طيّبًا، وإن الله أمر المؤمنين بما أمر به المرسلين… ثم ذكر الرجل يطيل السفر أشعث أغبر يمد يديه إلى السماء: يا رب، يا رب، ومطعمه حرام، ومشربه حرام، وملبسه حرام، وغُذّي بالحرام، فأنّى يُستجاب لذلك؟",
              narrator: "أبو هريرة رضي الله عنه", source: "رواه مسلم", isComplete: false),
        .init(id: "n11", collection: nawawi, number: 11, title: "دع ما يريبك",
              text: "دع ما يريبك إلى ما لا يريبك",
              narrator: "الحسن بن علي رضي الله عنهما", source: "رواه الترمذي والنسائي، وقال الترمذي: حديث حسن صحيح", isComplete: true),
        .init(id: "n12", collection: nawawi, number: 12, title: "ترك ما لا يعني",
              text: "من حسن إسلام المرء تركه ما لا يعنيه",
              narrator: "أبو هريرة رضي الله عنه", source: "رواه الترمذي وغيره، حديث حسن", isComplete: true),
        .init(id: "n13", collection: nawawi, number: 13, title: "محبة الخير للأخ",
              text: "لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه",
              narrator: "أنس بن مالك رضي الله عنه", source: "متفق عليه", isComplete: true),
        .init(id: "n14", collection: nawawi, number: 14, title: "لا يحل دم امرئ مسلم إلا بإحدى ثلاث",
              text: "لا يحل دم امرئ مسلم إلا بإحدى ثلاث: الثيّب الزاني، والنفس بالنفس، والتارك لدينه المفارق للجماعة",
              narrator: "عبد الله بن مسعود رضي الله عنه", source: "متفق عليه", isComplete: true),
        .init(id: "n15", collection: nawawi, number: 15, title: "فليقل خيرًا أو ليصمت",
              text: "من كان يؤمن بالله واليوم الآخر فليقل خيرًا أو ليصمت، ومن كان يؤمن بالله واليوم الآخر فليكرم جاره، ومن كان يؤمن بالله واليوم الآخر فليكرم ضيفه",
              narrator: "أبو هريرة رضي الله عنه", source: "متفق عليه", isComplete: true),
        .init(id: "n16", collection: nawawi, number: 16, title: "لا تغضب",
              text: "أن رجلًا قال للنبي ﷺ: أوصني، قال: لا تغضب. فردّد مرارًا، قال: لا تغضب",
              narrator: "أبو هريرة رضي الله عنه", source: "رواه البخاري", isComplete: true),
        .init(id: "n17", collection: nawawi, number: 17, title: "الإحسان في كل شيء",
              text: "إن الله كتب الإحسان على كل شيء، فإذا قتلتم فأحسنوا القِتلة، وإذا ذبحتم فأحسنوا الذِّبحة، وليُحدّ أحدكم شفرته، وليُرح ذبيحته",
              narrator: "شداد بن أوس رضي الله عنه", source: "رواه مسلم", isComplete: true),
        .init(id: "n18", collection: nawawi, number: 18, title: "اتق الله حيثما كنت",
              text: "اتق الله حيثما كنت، وأتبع السيئة الحسنة تمحها، وخالق الناس بخلق حسن",
              narrator: "أبو ذر ومعاذ بن جبل رضي الله عنهما", source: "رواه الترمذي، وقال: حديث حسن", isComplete: true),
        .init(id: "n19", collection: nawawi, number: 19, title: "احفظ الله يحفظك",
              text: "يا غلام، إني أعلمك كلمات: احفظ الله يحفظك، احفظ الله تجده تجاهك، إذا سألت فاسأل الله، وإذا استعنت فاستعن بالله…",
              narrator: "عبد الله بن عباس رضي الله عنهما", source: "رواه الترمذي، وقال: حديث حسن صحيح", isComplete: false),
        .init(id: "n20", collection: nawawi, number: 20, title: "الحياء من الإيمان",
              text: "إن مما أدرك الناس من كلام النبوة الأولى: إذا لم تستحِ فاصنع ما شئت",
              narrator: "أبو مسعود الأنصاري رضي الله عنه", source: "رواه البخاري", isComplete: true),
        .init(id: "n21", collection: nawawi, number: 21, title: "قل آمنت بالله ثم استقم",
              text: "قلت: يا رسول الله، قل لي في الإسلام قولًا لا أسأل عنه أحدًا غيرك. قال: قل: آمنت بالله، ثم استقم",
              narrator: "سفيان بن عبد الله رضي الله عنه", source: "رواه مسلم", isComplete: true),
        .init(id: "n22", collection: nawawi, number: 22, title: "الاقتصار على الفرائض يدخل الجنة",
              text: "أرأيت إذا صليت المكتوبات، وصمت رمضان، وأحللت الحلال، وحرّمت الحرام، ولم أزد على ذلك شيئًا، أأدخل الجنة؟ قال: نعم",
              narrator: "جابر بن عبد الله رضي الله عنهما", source: "رواه مسلم", isComplete: true),
        .init(id: "n23", collection: nawawi, number: 23, title: "الطهور شطر الإيمان",
              text: "الطهور شطر الإيمان، والحمد لله تملأ الميزان، وسبحان الله والحمد لله تملآن أو تملأ ما بين السماوات والأرض، والصلاة نور، والصدقة برهان، والصبر ضياء، والقرآن حجة لك أو عليك…",
              narrator: "أبو مالك الأشعري رضي الله عنه", source: "رواه مسلم", isComplete: false),
        .init(id: "n24", collection: nawawi, number: 24, title: "تحريم الظلم (حديث قدسي)",
              text: "يا عبادي، إني حرّمت الظلم على نفسي وجعلته بينكم محرّمًا فلا تظالموا… يا عبادي، إنما هي أعمالكم أحصيها لكم ثم أوفيكم إياها، فمن وجد خيرًا فليحمد الله، ومن وجد غير ذلك فلا يلومنّ إلا نفسه",
              narrator: "أبو ذر الغفاري رضي الله عنه", source: "رواه مسلم", isComplete: false),
        .init(id: "n25", collection: nawawi, number: 25, title: "فضل الذكر والصدقة",
              text: "ذهب أهل الدثور بالأجور، يصلون كما نصلي، ويصومون كما نصوم، ويتصدقون بفضول أموالهم. قال: أوَليس قد جعل الله لكم ما تتصدقون؟ إن بكل تسبيحة صدقة، وكل تكبيرة صدقة، وكل تحميدة صدقة، وكل تهليلة صدقة…",
              narrator: "أبو ذر الغفاري رضي الله عنه", source: "رواه مسلم", isComplete: false),
        .init(id: "n26", collection: nawawi, number: 26, title: "كل معروف صدقة",
              text: "كل سُلامى من الناس عليه صدقة، كل يوم تطلع فيه الشمس: تعدل بين الاثنين صدقة، وتعين الرجل في دابته فتحمله عليها أو ترفع له عليها متاعه صدقة، والكلمة الطيبة صدقة…",
              narrator: "أبو هريرة رضي الله عنه", source: "متفق عليه", isComplete: false),
        .init(id: "n27", collection: nawawi, number: 27, title: "البر حسن الخلق",
              text: "البر حسن الخلق، والإثم ما حاك في نفسك وكرهت أن يطّلع عليه الناس",
              narrator: "النواس بن سمعان رضي الله عنه", source: "رواه مسلم", isComplete: true),
        .init(id: "n28", collection: nawawi, number: 28, title: "الوصية بتقوى الله والسمع والطاعة",
              text: "أوصيكم بتقوى الله، والسمع والطاعة، وإن تأمّر عليكم عبد، فإنه من يعش منكم فسيرى اختلافًا كثيرًا، فعليكم بسنتي وسنة الخلفاء الراشدين المهديين، عضّوا عليها بالنواجذ…",
              narrator: "العرباض بن سارية رضي الله عنه", source: "رواه أبو داود والترمذي، وقال الترمذي: حديث حسن صحيح", isComplete: false),
        .init(id: "n29", collection: nawawi, number: 29, title: "أبواب الخير وملاك الأمر",
              text: "لقد سألتني عن عظيم، وإنه ليسير على من يسّره الله تعالى عليه: تعبد الله لا تشرك به شيئًا، وتقيم الصلاة، وتؤتي الزكاة، وتصوم رمضان، وتحج البيت… ثم قال: ألا أخبرك برأس الأمر وعموده وذروة سنامه؟ قلت: بلى يا رسول الله. قال: رأس الأمر الإسلام، وعموده الصلاة، وذروة سنامه الجهاد",
              narrator: "معاذ بن جبل رضي الله عنه", source: "رواه الترمذي، وقال: حديث حسن صحيح", isComplete: false),
        .init(id: "n30", collection: nawawi, number: 30, title: "الوقوف عند حدود الله",
              text: "إن الله تعالى فرض فرائض فلا تضيّعوها، وحدّ حدودًا فلا تعتدوها، وحرّم أشياء فلا تنتهكوها، وسكت عن أشياء رحمة لكم غير نسيان فلا تبحثوا عنها",
              narrator: "أبو ثعلبة الخشني رضي الله عنه", source: "رواه الدارقطني وغيره، حديث حسن", isComplete: true),
        .init(id: "n31", collection: nawawi, number: 31, title: "الزهد في الدنيا",
              text: "جاء رجل إلى النبي ﷺ فقال: يا رسول الله، دلّني على عمل إذا عملته أحبني الله وأحبني الناس. فقال: ازهد في الدنيا يحبك الله، وازهد فيما عند الناس يحبك الناس",
              narrator: "سهل بن سعد الساعدي رضي الله عنه", source: "رواه ابن ماجه وغيره بأسانيد حسنة", isComplete: true),
        .init(id: "n32", collection: nawawi, number: 32, title: "لا ضرر ولا ضرار",
              text: "لا ضرر ولا ضرار",
              narrator: "أبو سعيد الخدري رضي الله عنه", source: "رواه ابن ماجه والدارقطني وغيرهما مسندًا", isComplete: true),
        .init(id: "n33", collection: nawawi, number: 33, title: "البينة على المدعي",
              text: "لو يُعطى الناس بدعواهم لادّعى رجال أموال قوم ودماءهم، لكن البينة على المدعي، واليمين على من أنكر",
              narrator: "عبد الله بن عباس رضي الله عنهما", source: "متفق عليه، ولفظ «البينة على المدعي» عند البيهقي", isComplete: true),
        .init(id: "n34", collection: nawawi, number: 34, title: "تغيير المنكر",
              text: "من رأى منكم منكرًا فليغيّره بيده، فإن لم يستطع فبلسانه، فإن لم يستطع فبقلبه، وذلك أضعف الإيمان",
              narrator: "أبو سعيد الخدري رضي الله عنه", source: "رواه مسلم", isComplete: true),
        .init(id: "n35", collection: nawawi, number: 35, title: "أخوة المسلمين",
              text: "لا تحاسدوا، ولا تناجشوا، ولا تباغضوا، ولا تدابروا، ولا يبع بعضكم على بيع بعض، وكونوا عباد الله إخوانًا. المسلم أخو المسلم: لا يظلمه، ولا يخذله، ولا يكذبه، ولا يحقره…",
              narrator: "أبو هريرة رضي الله عنه", source: "رواه مسلم", isComplete: false),
        .init(id: "n36", collection: nawawi, number: 36, title: "قضاء حوائج المسلمين وفضل العلم",
              text: "من نفّس عن مؤمن كربة من كرب الدنيا نفّس الله عنه كربة من كرب يوم القيامة، ومن يسّر على معسر يسّر الله عليه في الدنيا والآخرة، ومن ستر مسلمًا ستره الله في الدنيا والآخرة، والله في عون العبد ما كان العبد في عون أخيه…",
              narrator: "أبو هريرة رضي الله عنه", source: "رواه مسلم", isComplete: false),
        .init(id: "n37", collection: nawawi, number: 37, title: "كتابة الحسنات والسيئات (حديث قدسي)",
              text: "إن الله كتب الحسنات والسيئات، ثم بيّن ذلك: فمن همّ بحسنة فلم يعملها كتبها الله عنده حسنة كاملة، فإن هو همّ بها فعملها كتبها الله عنده عشر حسنات إلى سبعمائة ضعف إلى أضعاف كثيرة…",
              narrator: "عبد الله بن عباس رضي الله عنهما", source: "متفق عليه", isComplete: false),
        .init(id: "n38", collection: nawawi, number: 38, title: "محبة الله لعبده (حديث قدسي)",
              text: "من عادى لي وليًّا فقد آذنته بالحرب، وما تقرّب إليّ عبدي بشيء أحبّ إليّ مما افترضت عليه، وما يزال عبدي يتقرّب إليّ بالنوافل حتى أحبّه…",
              narrator: "أبو هريرة رضي الله عنه", source: "رواه البخاري", isComplete: false),
        .init(id: "n39", collection: nawawi, number: 39, title: "رفع الخطأ والنسيان",
              text: "إن الله تجاوز لي عن أمتي الخطأ والنسيان وما استُكرهوا عليه",
              narrator: "عبد الله بن عباس رضي الله عنهما", source: "رواه ابن ماجه والبيهقي وغيرهما، حديث حسن", isComplete: true),
        .init(id: "n40", collection: nawawi, number: 40, title: "كن في الدنيا كأنك غريب",
              text: "كن في الدنيا كأنك غريب أو عابر سبيل. وكان ابن عمر يقول: إذا أمسيت فلا تنتظر الصباح، وإذا أصبحت فلا تنتظر المساء، وخذ من صحتك لمرضك، ومن حياتك لموتك",
              narrator: "عبد الله بن عمر رضي الله عنهما", source: "رواه البخاري", isComplete: true),
        .init(id: "n41", collection: nawawi, number: 41, title: "اتباع الشرع",
              text: "لا يؤمن أحدكم حتى يكون هواه تبعًا لما جئت به",
              narrator: "عبد الله بن عمرو بن العاص رضي الله عنهما", source: "رواه في كتاب الحجة بإسناد صحيح كما قال النووي، وقد اختلف أهل العلم في تصحيحه", isComplete: true),
        .init(id: "n42", collection: nawawi, number: 42, title: "سعة مغفرة الله (حديث قدسي)",
              text: "يا ابن آدم، إنك ما دعوتني ورجوتني غفرت لك على ما كان منك ولا أبالي، يا ابن آدم، لو بلغت ذنوبك عنان السماء ثم استغفرتني غفرت لك ولا أبالي، يا ابن آدم، إنك لو أتيتني بقراب الأرض خطايا ثم لقيتني لا تشرك بي شيئًا لأتيتك بقرابها مغفرة",
              narrator: "أنس بن مالك رضي الله عنه", source: "رواه الترمذي، وقال: حديث حسن", isComplete: true),
    ]

    // مختارات من رياض الصالحين للإمام النووي — باب + حديث.
    static let riyadEntries: [HadithEntry] = [
        .init(id: "r1", collection: riyad, number: 1, title: "باب التوبة",
              text: "لله أشد فرحًا بتوبة عبده حين يتوب إليه من أحدكم كان على راحلته بأرض فلاة، فانفلتت منه وعليها طعامه وشرابه، فأيس منها…",
              narrator: "أنس بن مالك رضي الله عنه", source: "متفق عليه", isComplete: false),
        .init(id: "r2", collection: riyad, number: 2, title: "باب الصبر",
              text: "ومن يستعفف يعفّه الله، ومن يستغنِ يغنه الله، ومن يتصبّر يصبّره الله، وما أُعطي أحد عطاء خيرًا وأوسع من الصبر",
              narrator: "أبو سعيد الخدري رضي الله عنه", source: "متفق عليه", isComplete: false),
        .init(id: "r3", collection: riyad, number: 3, title: "باب الصدق",
              text: "عليكم بالصدق، فإن الصدق يهدي إلى البر، وإن البر يهدي إلى الجنة، وما يزال الرجل يصدق ويتحرّى الصدق حتى يُكتب عند الله صديقًا…",
              narrator: "عبد الله بن مسعود رضي الله عنه", source: "متفق عليه", isComplete: false),
        .init(id: "r4", collection: riyad, number: 4, title: "باب المراقبة",
              text: "الإحسان أن تعبد الله كأنك تراه، فإن لم تكن تراه فإنه يراك",
              narrator: "عمر بن الخطاب رضي الله عنه", source: "رواه مسلم (حديث جبريل)", isComplete: true),
        .init(id: "r5", collection: riyad, number: 5, title: "باب التقوى",
              text: "اتق الله حيثما كنت، وأتبع السيئة الحسنة تمحها، وخالق الناس بخلق حسن",
              narrator: "أبو ذر ومعاذ رضي الله عنهما", source: "رواه الترمذي، وقال: حديث حسن", isComplete: true),
        .init(id: "r6", collection: riyad, number: 6, title: "باب اليقين والتوكل",
              text: "لو أنكم تتوكلون على الله حق توكّله لرزقكم كما يرزق الطير، تغدو خماصًا وتروح بطانًا",
              narrator: "عمر بن الخطاب رضي الله عنه", source: "رواه الترمذي، وقال: حديث حسن", isComplete: true),
        .init(id: "r7", collection: riyad, number: 7, title: "باب الاستقامة",
              text: "قل: آمنت بالله، ثم استقم",
              narrator: "سفيان بن عبد الله رضي الله عنه", source: "رواه مسلم", isComplete: true),
        .init(id: "r8", collection: riyad, number: 8, title: "باب المسارعة إلى الخيرات",
              text: "بادروا بالأعمال فتنًا كقطع الليل المظلم، يصبح الرجل مؤمنًا ويمسي كافرًا، ويمسي مؤمنًا ويصبح كافرًا، يبيع دينه بعرض من الدنيا",
              narrator: "أبو هريرة رضي الله عنه", source: "رواه مسلم", isComplete: true),
        .init(id: "r9", collection: riyad, number: 9, title: "باب المجاهدة",
              text: "حُفّت الجنة بالمكاره، وحُفّت النار بالشهوات",
              narrator: "أنس بن مالك رضي الله عنه", source: "متفق عليه", isComplete: true),
        .init(id: "r10", collection: riyad, number: 10, title: "باب فضل الصلوات",
              text: "أرأيتم لو أن نهرًا بباب أحدكم يغتسل منه كل يوم خمس مرات، هل يبقى من درنه شيء؟ قالوا: لا يبقى من درنه شيء. قال: فذلك مثل الصلوات الخمس، يمحو الله بهن الخطايا",
              narrator: "أبو هريرة رضي الله عنه", source: "متفق عليه", isComplete: true),
        .init(id: "r11", collection: riyad, number: 11, title: "باب فضل صلاة الجماعة",
              text: "صلاة الجماعة أفضل من صلاة الفذّ بسبع وعشرين درجة",
              narrator: "عبد الله بن عمر رضي الله عنهما", source: "متفق عليه", isComplete: true),
        .init(id: "r12", collection: riyad, number: 12, title: "باب فضل قراءة القرآن",
              text: "خيركم من تعلّم القرآن وعلّمه",
              narrator: "عثمان بن عفان رضي الله عنه", source: "رواه البخاري", isComplete: true),
        .init(id: "r13", collection: riyad, number: 13, title: "باب فضل الذكر",
              text: "كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن: سبحان الله وبحمده، سبحان الله العظيم",
              narrator: "أبو هريرة رضي الله عنه", source: "متفق عليه", isComplete: true),
        .init(id: "r14", collection: riyad, number: 14, title: "باب فضل الدعاء",
              text: "الدعاء هو العبادة",
              narrator: "النعمان بن بشير رضي الله عنهما", source: "رواه أبو داود والترمذي، وقال الترمذي: حديث حسن صحيح", isComplete: true),
        .init(id: "r15", collection: riyad, number: 15, title: "باب حسن الخلق",
              text: "إن من أحبكم إليّ وأقربكم مني مجلسًا يوم القيامة أحاسنكم أخلاقًا",
              narrator: "جابر بن عبد الله رضي الله عنهما", source: "رواه الترمذي، وقال: حديث حسن", isComplete: false),
        .init(id: "r16", collection: riyad, number: 16, title: "باب بر الوالدين",
              text: "جاء رجل إلى رسول الله ﷺ فقال: يا رسول الله، من أحق الناس بحسن صحابتي؟ قال: أمك. قال: ثم من؟ قال: ثم أمك. قال: ثم من؟ قال: ثم أمك. قال: ثم من؟ قال: ثم أبوك",
              narrator: "أبو هريرة رضي الله عنه", source: "متفق عليه", isComplete: true),
    ]
}

public struct HadithHubView: View {
    public init() {}

    @AppStorage("athar.hadith.favorites") private var favoritesRaw: String = ""
    @State private var query: String = ""
    @State private var filter: String = "الكل"
    @State private var expandedID: String?

    private let filters = ["الكل", HadithData.nawawi, HadithData.riyad, "المفضلة"]

    private var favorites: Set<String> {
        Set(favoritesRaw.split(separator: ",").map(String.init).filter { !$0.isEmpty })
    }

    private var dailyHadith: HadithEntry {
        let day = Calendar.current.ordinality(of: .day, in: .year, for: Date()) ?? 1
        return HadithData.all[(day - 1) % HadithData.all.count]
    }

    private var visible: [HadithEntry] {
        HadithData.all.filter { entry in
            let inFilter: Bool
            switch filter {
            case HadithData.nawawi, HadithData.riyad:
                inFilter = entry.collection == filter
            case "المفضلة":
                inFilter = favorites.contains(entry.id)
            default:
                inFilter = true
            }
            guard inFilter else { return false }
            let q = query.trimmingCharacters(in: .whitespacesAndNewlines)
            guard !q.isEmpty else { return true }
            return entry.title.contains(q) || entry.text.contains(q)
                || entry.narrator.contains(q) || entry.source.contains(q)
                || "\(entry.number)" == q
        }
    }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                VStack(alignment: .leading, spacing: 6) {
                    Text("الحديث الشريف")
                        .font(AtharFont.largeTitle)
                        .foregroundStyle(AtharTheme.navy)
                    Text("الأربعون النووية كاملة العناوين ومختارات موثّقة من رياض الصالحين")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }

                dailyCard
                searchField
                filterChips

                Text("\(visible.count) حديثًا")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)

                if visible.isEmpty {
                    Text(filter == "المفضلة"
                         ? "لا أحاديث في المفضلة بعد — اضغط القلب على أي حديث لحفظه هنا."
                         : "لا نتائج مطابقة لبحثك.")
                        .font(AtharFont.body)
                        .foregroundStyle(AtharTheme.muted)
                        .frame(maxWidth: .infinity, alignment: .center)
                        .padding(.vertical, 32)
                } else {
                    LazyVStack(spacing: 14) {
                        ForEach(visible) { entry in
                            hadithCard(entry)
                        }
                    }
                }

                Text("تنبيه: الأحاديث الموسومة «مختصر» يُعرض منها موضع الشاهد المشهور لا النص الكامل، فراجع الكتاب الأصلي وشرحه للتمام. المصدر مذكور مع كل حديث.")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 24)
            .padding(.bottom, 120)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .environment(\.layoutDirection, .rightToLeft)
    }

    // MARK: Pieces

    private var dailyCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            Label("حديث اليوم", systemImage: "sun.max.fill")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.gold)
            Text("قال رسول الله ﷺ: «\(dailyHadith.text)»")
                .font(AtharFont.body)
                .foregroundStyle(.white)
                .lineSpacing(6)
            Text("\(dailyHadith.collection) — \(dailyHadith.title) • عن \(dailyHadith.narrator) • \(dailyHadith.source)")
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
            TextField("ابحث في العنوان أو النص أو الراوي…", text: $query)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
                .autocorrectionDisabled()
            if !query.isEmpty {
                Button {
                    query = ""
                } label: {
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

    private var filterChips: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 10) {
                ForEach(filters, id: \.self) { item in
                    Button {
                        filter = item
                    } label: {
                        Text(item)
                            .font(AtharFont.caption)
                            .foregroundStyle(filter == item ? .white : AtharTheme.navy)
                            .padding(.horizontal, 14)
                            .padding(.vertical, 9)
                            .background(filter == item ? AtharTheme.navy : AtharTheme.lavender.opacity(0.6))
                            .clipShape(Capsule())
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.vertical, 2)
        }
    }

    private func hadithCard(_ entry: HadithEntry) -> some View {
        let isFavorite = favorites.contains(entry.id)
        let isExpanded = expandedID == entry.id
        return VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .top, spacing: 10) {
                Text("\(entry.number)")
                    .font(AtharFont.caption)
                    .foregroundStyle(.white)
                    .frame(width: 34, height: 34)
                    .background(AtharTheme.periwinkle)
                    .clipShape(Circle())
                VStack(alignment: .leading, spacing: 3) {
                    Text(entry.title)
                        .font(AtharFont.headline)
                        .foregroundStyle(AtharTheme.navy)
                    Text(entry.collection)
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }
                Spacer()
                Button {
                    toggleFavorite(entry.id)
                } label: {
                    Image(systemName: isFavorite ? "heart.fill" : "heart")
                        .font(.system(size: 19))
                        .foregroundStyle(isFavorite ? AtharTheme.gold : AtharTheme.muted)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(isFavorite ? "إزالة من المفضلة" : "حفظ في المفضلة")
            }

            Text("«\(entry.text)»")
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navyDeep)
                .lineSpacing(6)
                .lineLimit(isExpanded ? nil : 3)

            if isExpanded {
                Divider()
                Text("عن \(entry.narrator)")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                Text(entry.source)
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                HStack(spacing: 10) {
                    Text(entry.isComplete ? "نص كامل" : "مختصر")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.navy)
                        .padding(.horizontal, 10)
                        .padding(.vertical, 5)
                        .background(AtharTheme.lavender.opacity(0.7))
                        .clipShape(Capsule())
                    Spacer()
                    ShareLink(item: "قال رسول الله ﷺ: «\(entry.text)»\nعن \(entry.narrator) — \(entry.source)\n\(entry.collection): \(entry.title)") {
                        Label("مشاركة", systemImage: "square.and.arrow.up")
                            .font(AtharFont.caption)
                            .foregroundStyle(AtharTheme.navy)
                    }
                }
            }

            Button {
                withAnimation(.easeInOut(duration: 0.2)) {
                    expandedID = isExpanded ? nil : entry.id
                }
            } label: {
                Label(isExpanded ? "طيّ" : "المصدر والتفاصيل",
                      systemImage: isExpanded ? "chevron.up" : "chevron.down")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.periwinkle)
            }
            .buttonStyle(.plain)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    private func toggleFavorite(_ id: String) {
        var set = favorites
        if set.contains(id) { set.remove(id) } else { set.insert(id) }
        favoritesRaw = set.sorted().joined(separator: ",")
    }
}
