/* ATHAR learn-plus.js — Hadith + Lessons module (single-file, self-contained).
   Integration: add ONE line after app.js in index.html:
     <script src="learn-plus.js"></script>
   It injects two hub tiles into #learn .hub-tiles and two pages
   (data-page="hadith", data-page="lessons") routed by #/hadith and #/lessons.
   Hadith text is fetched live from the free, keyless fawazahmed0 hadith-api
   CDN (verified live 2026-12-19); nothing is invented locally. Grading:
   that API's grades[] is EMPTY for Bukhari/Muslim/Nawawi (checked
   sections/1 of each) but POPULATED with grader name + grade for
   Abu Dawud, Tirmidhi, an-Nasa'i and Ibn Majah (checked sections/1+2:
   e.g. ara-abudawud/1 = 390/390 graded, "Hasan Sahih — Al-Albani";
   ara-tirmidhi/1 = 148/148; ara-nasai/1 = 324/324; ara-ibnmajah/1 =
   400/400). So the four Sunan below show grade + grader exactly as
   sourced; Bukhari/Muslim/Nawawi show source + number only, and the
   page note says so. sunnah.com API and hadithapi.com both require a
   key (403 without one, checked 2026-12-19), so they are not used. */
(function () {
  'use strict';
  if (window.__atharLearnPlus) return;
  window.__atharLearnPlus = true;

  var CDN = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/';
  var DONE_KEY = 'athar-lessons-done';

  function lang() {
    try { return localStorage.getItem('athar-lang') === 'en' ? 'en' : 'ar'; }
    catch (e) { return 'ar'; }
  }
  function t(ar, en) { return lang() === 'en' ? en : ar; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- styles (lp- prefix) ---------------- */
  var css = [
    '.lp-wrap{max-width:760px;margin:0 auto}',
    '.lp-sub{opacity:.85;line-height:1.9;margin:6px 0 14px}',
    '.lp-note{background:rgba(201,162,39,.12);border:1px solid rgba(201,162,39,.45);border-radius:12px;padding:10px 14px;line-height:1.9;font-size:.92rem;margin:0 0 14px}',
    '.lp-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}',
    '.lp-chip{border:1.5px solid #065f46;background:transparent;color:inherit;border-radius:999px;padding:7px 14px;font:inherit;font-weight:700;cursor:pointer}',
    '.lp-chip.lp-on{background:#065f46;color:#fff;border-color:#c9a227}',
    '.lp-search{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1.5px solid rgba(6,95,70,.4);font:inherit;background:transparent;color:inherit;margin:0 0 8px}',
    '.lp-count{font-size:.9rem;opacity:.8;margin:0 0 12px}',
    '.lp-card{background:rgba(6,95,70,.05);border:1px solid rgba(6,95,70,.22);border-inline-start:4px solid #c9a227;border-radius:14px;padding:16px;margin:0 0 12px}',
    '.lp-card-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap}',
    '.lp-num{background:#065f46;color:#fff;border-radius:999px;padding:2px 12px;font-weight:700;font-size:.85rem}',
    '.lp-src{color:#065f46;font-weight:700;font-size:.9rem}',
    '.lp-grade{color:#92600a;font-weight:700;font-size:.9rem}',
    '.lp-grades{display:flex;gap:6px 14px;flex-wrap:wrap;margin:0 0 8px;line-height:1.8}',
    '.lp-grades-label{font-weight:800;font-size:.9rem;opacity:.85}',
    '.lp-text{font-family:Amiri,serif;font-size:1.22rem;line-height:2.15;margin:0}',
    '.lp-more{display:block;margin:6px auto 0;background:#065f46;color:#fff;border:1px solid #c9a227;border-radius:999px;padding:10px 26px;font:inherit;font-weight:700;cursor:pointer}',
    '.lp-status{text-align:center;padding:26px 10px;line-height:2}',
    '.lp-bar{height:10px;border-radius:999px;background:rgba(6,95,70,.15);overflow:hidden;margin:6px 0 16px}',
    '.lp-bar>i{display:block;height:100%;background:linear-gradient(90deg,#065f46,#c9a227);transition:width .3s}',
    '.lp-level{font-family:Amiri,serif;color:#065f46;margin:20px 0 10px;font-size:1.25rem}',
    '.lp-lesson{background:rgba(6,95,70,.05);border:1px solid rgba(6,95,70,.22);border-radius:14px;padding:14px 16px;margin:0 0 10px}',
    '.lp-lesson.lp-done{border-color:#c9a227;background:rgba(201,162,39,.1)}',
    '.lp-lesson-head{display:flex;align-items:center;gap:10px;cursor:pointer;background:none;border:0;width:100%;text-align:start;font:inherit;color:inherit;padding:0}',
    '.lp-lesson-head strong{font-size:1.05rem;flex:1}',
    '.lp-check{width:26px;height:26px;flex:0 0 26px;border-radius:50%;border:2px solid #065f46;display:grid;place-items:center;color:#fff;font-weight:800}',
    '.lp-done .lp-check{background:#065f46;border-color:#c9a227}',
    '.lp-en{opacity:.75;font-size:.9rem;margin:4px 0 0}',
    '.lp-body{display:none;margin-top:10px;line-height:2}',
    '.lp-open .lp-body{display:block}',
    '.lp-body p{margin:0 0 6px}',
    '.lp-book{color:#065f46;font-weight:700;font-size:.92rem}',
    '.lp-quiz{margin-top:12px;border-top:1px dashed rgba(6,95,70,.35);padding-top:10px}',
    '.lp-quiz p{font-weight:700;margin:0 0 8px}',
    '.lp-opt{display:block;width:100%;text-align:start;margin:0 0 6px;padding:9px 12px;border-radius:10px;border:1.5px solid rgba(6,95,70,.4);background:transparent;color:inherit;font:inherit;cursor:pointer}',
    '.lp-opt.lp-right{background:#065f46;color:#fff;border-color:#c9a227}',
    '.lp-opt.lp-wrong{background:rgba(180,40,40,.15);border-color:#b42828}',
    '.lp-donebtn{margin-top:12px;background:#065f46;color:#fff;border:1px solid #c9a227;border-radius:999px;padding:8px 20px;font:inherit;font-weight:700;cursor:pointer}',
    '.lp-done .lp-donebtn{background:transparent;color:#065f46}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'lp-style';
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------------- hadith collections (verified endpoints) ---------------- */
  var COLLECTIONS = [
    { id: 'nawawi', ar: 'الأربعون النووية', en: "An-Nawawi's Forty",
      url: CDN + 'ara-nawawi.json', bookAr: 'الأربعون النووية للإمام النووي', bookEn: 'Forty Hadith of an-Nawawi' },
    { id: 'bukhari-1', ar: 'البخاري: بدء الوحي', en: 'Bukhari: Revelation',
      url: CDN + 'ara-bukhari/sections/1.json', bookAr: 'صحيح البخاري', bookEn: 'Sahih al-Bukhari' },
    { id: 'bukhari-2', ar: 'البخاري: الإيمان', en: 'Bukhari: Belief',
      url: CDN + 'ara-bukhari/sections/2.json', bookAr: 'صحيح البخاري', bookEn: 'Sahih al-Bukhari' },
    { id: 'bukhari-3', ar: 'البخاري: العلم', en: 'Bukhari: Knowledge',
      url: CDN + 'ara-bukhari/sections/3.json', bookAr: 'صحيح البخاري', bookEn: 'Sahih al-Bukhari' },
    { id: 'muslim-1', ar: 'مسلم: الإيمان', en: 'Muslim: Faith',
      url: CDN + 'ara-muslim/sections/1.json', bookAr: 'صحيح مسلم', bookEn: 'Sahih Muslim' },
    /* Sunan: grades[] populated in the source (see header) — grade +
       grader are displayed exactly as sourced, never added locally. */
    { id: 'abudawud-1', ar: 'أبو داود: الطهارة', en: 'Abu Dawud: Purification', graded: true,
      url: CDN + 'ara-abudawud/sections/1.json', bookAr: 'سنن أبي داود', bookEn: 'Sunan Abi Dawud' },
    { id: 'tirmidhi-1', ar: 'الترمذي: الطهارة', en: 'Tirmidhi: Purification', graded: true,
      url: CDN + 'ara-tirmidhi/sections/1.json', bookAr: 'جامع الترمذي', bookEn: "Jami' at-Tirmidhi" },
    { id: 'nasai-1', ar: 'النسائي: الطهارة', en: "An-Nasa'i: Purification", graded: true,
      url: CDN + 'ara-nasai/sections/1.json', bookAr: 'سنن النسائي', bookEn: "Sunan an-Nasa'i" },
    { id: 'ibnmajah-1', ar: 'ابن ماجه: الطهارة', en: 'Ibn Majah: Purification', graded: true,
      url: CDN + 'ara-ibnmajah/sections/1.json', bookAr: 'سنن ابن ماجه', bookEn: 'Sunan Ibn Majah' }
  ];
  var PAGE_SIZE = 20;
  var hState = { col: COLLECTIONS[0], cache: {}, items: [], query: '', shown: PAGE_SIZE, loading: false };

  function normAr(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .toLowerCase().trim();
  }

  /* ---------------- lessons data (short, sourced basics; no fatwa) ---------------- */
  /* Each lesson: id, ar/en title, en summary, 5-8 Arabic lines, source book, 1 quiz. */
  var PATHS = [
    { id: 'aqeedah', ar: 'العقيدة', en: 'Creed (Aqeedah)', levels: [
      { ar: 'المستوى الأول: الأساسيات', en: 'Level 1: Foundations', lessons: [
        { id: 'aq1', ar: 'أركان الإسلام الخمسة', en: 'The Five Pillars of Islam',
          sum: 'The five pillars on which Islam is built.',
          lines: ['بُني الإسلام على خمسة أركان عظيمة هي أساس دين المسلم.',
            'أولها الشهادتان: شهادة أن لا إله إلا الله وأن محمدًا رسول الله.',
            'وثانيها إقام الصلاة، وهي عمود الدين وصلة العبد بربه.',
            'وثالثها إيتاء الزكاة، حقٌّ معلوم للفقراء في مال الأغنياء.',
            'ورابعها صوم رمضان، وخامسها حج البيت لمن استطاع إليه سبيلًا.',
            'من حافظ عليها فقد أقام أساس إسلامه، وهي أول ما يُتعلَّم.'],
          src: 'أصول الإيمان لابن عثيمين',
          quiz: { q: 'كم عدد أركان الإسلام؟', opts: ['ثلاثة', 'خمسة', 'سبعة'], a: 1 } },
        { id: 'aq2', ar: 'أركان الإيمان الستة', en: 'The Six Pillars of Faith',
          sum: 'Belief in Allah, His angels, books, messengers, the Last Day, and divine decree.',
          lines: ['الإيمان له ستة أركان لا يصح إلا بها جميعًا.',
            'الإيمان بالله ربًّا ومعبودًا لا شريك له.',
            'والإيمان بملائكته، وبكتبه المنزلة على رسله.',
            'والإيمان برسله جميعًا، وخاتمهم محمد ﷺ.',
            'والإيمان باليوم الآخر: البعث والحساب والجنة والنار.',
            'والإيمان بالقدر خيره وشره، أن كل شيء بقضاء الله وقدره.'],
          src: 'أصول الإيمان لابن عثيمين',
          quiz: { q: 'أيٌّ مما يلي من أركان الإيمان؟', opts: ['الإيمان بالقدر', 'حج البيت', 'صوم رمضان'], a: 0 } },
        { id: 'aq3', ar: 'معنى التوحيد', en: 'The Meaning of Tawheed',
          sum: 'Singling out Allah in lordship, worship, and His names and attributes.',
          lines: ['التوحيد هو إفراد الله بما يختص به من الربوبية والألوهية والأسماء والصفات.',
            'توحيد الربوبية: أن الله وحده الخالق الرازق المدبر.',
            'وتوحيد الألوهية: أن الله وحده المستحق للعبادة دون سواه.',
            'وتوحيد الأسماء والصفات: إثبات ما أثبته الله لنفسه بلا تشبيه ولا تعطيل.',
            'وهو دعوة جميع الرسل: أن يعبد الناس الله وحده.',
            'وبه تتحقق كلمة «لا إله إلا الله» علمًا وعملًا.'],
          src: 'شرح العقيدة الواسطية لابن عثيمين',
          quiz: { q: 'توحيد الألوهية يعني:', opts: ['أن الله وحده الخالق', 'أن الله وحده المستحق للعبادة', 'الإيمان بالملائكة'], a: 1 } }
      ]},
      { ar: 'المستوى الثاني: التوسع', en: 'Level 2: Going Deeper', lessons: [
        { id: 'aq4', ar: 'الإيمان بالملائكة والكتب', en: 'Belief in the Angels and the Books',
          sum: 'Angels are honoured servants; Allah sent down books as guidance.',
          lines: ['الملائكة عباد مكرمون خلقهم الله من نور.',
            'لا يعصون الله ما أمرهم ويفعلون ما يؤمرون.',
            'منهم جبريل الموكل بالوحي، وميكائيل الموكل بالمطر.',
            'وأنزل الله كتبًا هدى للناس: التوراة والإنجيل والزبور والقرآن.',
            'والقرآن آخرها وخاتمها، محفوظ بحفظ الله إلى قيام الساعة.',
            'نؤمن بها جميعًا، ونعمل بما في القرآن فهو المهيمن عليها.'],
          src: 'أصول الإيمان لابن عثيمين',
          quiz: { q: 'الملك الموكل بالوحي هو:', opts: ['ميكائيل', 'إسرافيل', 'جبريل'], a: 2 } },
        { id: 'aq5', ar: 'الإيمان بالرسل واليوم الآخر', en: 'Belief in the Messengers and the Last Day',
          sum: 'Allah sent messengers to every nation; the Last Day is certain.',
          lines: ['بعث الله في كل أمة رسولًا يدعوهم إلى عبادة الله وحده.',
            'أولهم نوح عليه السلام، وخاتمهم محمد ﷺ فلا نبي بعده.',
            'نؤمن بهم جميعًا ولا نفرق بين أحد منهم.',
            'واليوم الآخر هو يوم القيامة الذي يُبعث فيه الناس للحساب.',
            'فيه الميزان والصراط، ثم الجنة لأهل الإيمان والنار لأهل الكفر.',
            'الإيمان به يدفع المسلم للاستعداد بالعمل الصالح.'],
          src: 'شرح العقيدة الواسطية لابن عثيمين',
          quiz: { q: 'خاتم الرسل هو:', opts: ['عيسى عليه السلام', 'محمد ﷺ', 'موسى عليه السلام'], a: 1 } },
        { id: 'aq6', ar: 'الإيمان بالقدر', en: 'Belief in Divine Decree (Qadar)',
          sum: 'Everything occurs by Allah\u2019s knowledge, writing, will, and creation.',
          lines: ['الإيمان بالقدر أن تؤمن أن كل شيء بقضاء الله وقدره.',
            'علم الله كل شيء قبل وقوعه، وكتبه في اللوح المحفوظ.',
            'وما شاء الله كان، وما لم يشأ لم يكن.',
            'والله خالق كل شيء، ومنه أفعال العباد.',
            'ومع ذلك فالعبد مختار مكلَّف، يأخذ بالأسباب ويتوكل على الله.',
            'ثمرته الطمأنينة: لا جزع عند المصيبة ولا بطر عند النعمة.'],
          src: 'أصول الإيمان لابن عثيمين',
          quiz: { q: 'من مراتب الإيمان بالقدر:', opts: ['العلم والكتابة والمشيئة والخلق', 'الصلاة والزكاة', 'الحج والصوم'], a: 0 } }
      ]}
    ]},
    { id: 'fiqh', ar: 'الفقه', en: 'Fiqh (Worship)', levels: [
      { ar: 'المستوى الأول: الطهارة والصلاة', en: 'Level 1: Purity and Prayer', lessons: [
        { id: 'fq1', ar: 'الوضوء: صفته باختصار', en: 'Wudu: How to Perform Ablution',
          sum: 'The well-known steps of ablution before prayer.',
          lines: ['الوضوء شرط لصحة الصلاة، يبدأ بالتسمية وغسل الكفين.',
            'ثم المضمضة والاستنشاق، وغسل الوجه كاملًا.',
            'ثم غسل اليدين إلى المرفقين، ومسح الرأس والأذنين.',
            'ثم غسل الرجلين إلى الكعبين، بالترتيب والموالاة.',
            'ويُسن التثليث في الغسل ما عدا مسح الرأس فمرة واحدة.',
            'هذا مختصر تعريفي، وتفاصيل الأحكام تُؤخذ من كتب الفقه والعلماء.'],
          src: 'فقه السنة لسيد سابق',
          quiz: { q: 'يُغسل في الوضوء إلى:', opts: ['الرسغين فقط', 'المرفقين والكعبين', 'الركبتين'], a: 1 } },
        { id: 'fq2', ar: 'الصلاة: مكانتها وأركانها', en: 'Prayer: Its Place and Pillars',
          sum: 'The five daily prayers and their essential pillars.',
          lines: ['الصلاة عمود الدين، فرضها الله خمس صلوات في اليوم والليلة.',
            'من أركانها: القيام مع القدرة، وتكبيرة الإحرام، وقراءة الفاتحة.',
            'والركوع والطمأنينة فيه، والرفع منه، والسجود على الأعضاء السبعة.',
            'والجلوس بين السجدتين، والتشهد الأخير، والتسليم.',
            'وشروطها: الطهارة، واستقبال القبلة، ودخول الوقت، وستر العورة.',
            'المحافظة عليها في أوقاتها من أعظم القربات.'],
          src: 'فقه السنة لسيد سابق',
          quiz: { q: 'عدد الصلوات المفروضة في اليوم والليلة:', opts: ['ثلاث', 'خمس', 'سبع'], a: 1 } },
        { id: 'fq3', ar: 'الصيام: أحكام أساسية', en: 'Fasting: Basic Rulings',
          sum: 'Fasting Ramadan: its meaning, time, and what breaks it.',
          lines: ['صوم رمضان ركن من أركان الإسلام الخمسة.',
            'وهو الإمساك عن المفطرات من طلوع الفجر إلى غروب الشمس بنية.',
            'من المفطرات: الأكل والشرب عمدًا، والجماع، والقيء عمدًا.',
            'ويُباح الفطر للمريض والمسافر، ويقضيان أيامًا أخر.',
            'ويُسن تعجيل الفطر وتأخير السحور، والإكثار من الطاعة في رمضان.',
            'هذا تعريف مختصر، والمسائل الخاصة تُسأل عنها أهل العلم.'],
          src: 'المغني لابن قدامة',
          quiz: { q: 'يبدأ وقت الصوم من:', opts: ['طلوع الشمس', 'طلوع الفجر', 'الظهر'], a: 1 } }
      ]},
      { ar: 'المستوى الثاني: الزكاة والحج', en: 'Level 2: Zakat and Hajj', lessons: [
        { id: 'fq4', ar: 'الزكاة: حق المال', en: 'Zakat: The Right of Wealth',
          sum: 'Zakat purifies wealth and supports those entitled to it.',
          lines: ['الزكاة ركن من أركان الإسلام، قرنها الله بالصلاة في مواضع كثيرة.',
            'تجب في الأموال النامية إذا بلغت النصاب وحال عليها الحول.',
            'منها الذهب والفضة والنقود وعروض التجارة والزروع والأنعام.',
            'ومصارفها ثمانية ذكرها الله في سورة التوبة، أولهم الفقراء والمساكين.',
            'بها يطهر المال ويبارك فيه، وتسد حاجة المحتاجين.',
            'حساب كل مال له تفصيله في كتب الفقه.'],
          src: 'المغني لابن قدامة',
          quiz: { q: 'من مصارف الزكاة:', opts: ['الفقراء والمساكين', 'بناء القصور', 'التجارة الخاصة'], a: 0 } },
        { id: 'fq5', ar: 'الحج: رحلة العمر', en: 'Hajj: The Journey of a Lifetime',
          sum: 'Hajj once in a lifetime for whoever is able.',
          lines: ['الحج ركن من أركان الإسلام، يجب مرة في العمر على المستطيع.',
            'يبدأ بالإحرام من الميقات، ثم الطواف والسعي.',
            'ويوم عرفة أعظم أيامه، يقف الحجاج بعرفات للدعاء والذكر.',
            'ثم المبيت بمزدلفة، ورمي الجمرات بمنى، وطواف الإفاضة.',
            'ويختم بطواف الوداع قبل مغادرة مكة.',
            'مناسكه تُتعلم بالتفصيل من كتب المناسك قبل السفر.'],
          src: 'فقه السنة لسيد سابق',
          quiz: { q: 'أعظم أيام الحج:', opts: ['يوم النحر', 'يوم عرفة', 'يوم التروية'], a: 1 } },
        { id: 'fq6', ar: 'الطهارة والتيمم', en: 'Purity and Tayammum',
          sum: 'Water is the basis of purity; tayammum replaces it when water is unavailable.',
          lines: ['الأصل في الطهارة الماء الطهور الذي يرفع الحدث ويزيل النجس.',
            'فإذا عُدم الماء أو تعذر استعماله لمرض ونحوه شُرع التيمم.',
            'والتيمم ضرب اليدين على الصعيد الطيب ومسح الوجه واليدين.',
            'وهو رخصة من الله وتخفيف عن عباده.',
            'كما تُشرع الطهارة من النجاسات في البدن والثوب ومكان الصلاة.',
            'تفاصيل الأعذار وأحكامها تُرجع فيها كتب الفقه.'],
          src: 'المغني لابن قدامة',
          quiz: { q: 'يُشرع التيمم عند:', opts: ['وجود الماء', 'عدم الماء أو تعذر استعماله', 'السفر فقط'], a: 1 } }
      ]}
    ]},
    { id: 'seerah', ar: 'السيرة', en: 'Seerah (Prophetic Biography)', levels: [
      { ar: 'المستوى الأول: من المولد إلى الهجرة', en: 'Level 1: Birth to Hijrah', lessons: [
        { id: 'sr1', ar: 'مولده ﷺ ونشأته', en: 'His Birth and Early Life ﷺ',
          sum: 'Born in Makkah in the Year of the Elephant; raised an orphan, known as al-Amin.',
          lines: ['وُلد النبي محمد ﷺ بمكة في عام الفيل، يتيم الأب.',
            'ماتت أمه آمنة وهو صغير، فكفله جده عبد المطلب ثم عمه أبو طالب.',
            'نشأ على أكمل الأخلاق، ولقّبته قريش بالأمين لصدقه وأمانته.',
            'رعى الغنم في صغره، وسافر للتجارة في شبابه.',
            'تزوج خديجة رضي الله عنها وهو في الخامسة والعشرين.',
            'كان يتحنث في غار حراء قبل البعثة متفكرًا في خلق الله.'],
          src: 'الرحيق المختوم للمباركفوري',
          quiz: { q: 'لُقّب النبي ﷺ قبل البعثة بـ:', opts: ['الصادق الأمين', 'الفاروق', 'سيف الله'], a: 0 } },
        { id: 'sr2', ar: 'البعثة والدعوة المكية', en: 'Prophethood and the Makkan Call',
          sum: 'Revelation began in cave Hira; thirteen years of patient calling in Makkah.',
          lines: ['نزل الوحي على النبي ﷺ في غار حراء وهو في الأربعين.',
            'أول ما نزل: «اقرأ باسم ربك الذي خلق».',
            'آمنت به خديجة رضي الله عنها أولًا، ثم أبو بكر وعلي وزيد رضي الله عنهم.',
            'دعا سرًّا ثلاث سنين، ثم جهر بالدعوة فآذته قريش وأصحابه.',
            'هاجر بعض أصحابه إلى الحبشة فرارًا بدينهم.',
            'وماتت خديجة وأبو طالب في عام الحزن، ثم كانت رحلة الطائف والإسراء.'],
          src: 'سيرة ابن هشام',
          quiz: { q: 'أول من آمن بالنبي ﷺ:', opts: ['أبو بكر', 'خديجة رضي الله عنها', 'عمر بن الخطاب'], a: 1 } },
        { id: 'sr3', ar: 'الهجرة إلى المدينة', en: 'The Hijrah to Madinah',
          sum: 'The migration that began the Islamic calendar and the Madinan community.',
          lines: ['بعد بيعة العقبة أذن النبي ﷺ لأصحابه بالهجرة إلى المدينة.',
            'ثم هاجر ﷺ مع أبي بكر رضي الله عنه، واختبآ في غار ثور ثلاث ليال.',
            'وصل المدينة فاستقبله أهلها بالفرح، ونزل بقباء ثم بنى مسجده.',
            'آخى بين المهاجرين والأنصار، وكتب وثيقة المدينة لتنظيم المجتمع.',
            'وبالهجرة بدأ التاريخ الهجري الذي نستعمله اليوم.',
            'كانت الهجرة انتقالًا من الاستضعاف إلى بناء الدولة.'],
          src: 'الرحيق المختوم للمباركفوري',
          quiz: { q: 'رفيق النبي ﷺ في الهجرة:', opts: ['علي بن أبي طالب', 'أبو بكر الصديق', 'حمزة بن عبد المطلب'], a: 1 } }
      ]},
      { ar: 'المستوى الثاني: الغزوات والفتح', en: 'Level 2: Battles and the Conquest', lessons: [
        { id: 'sr4', ar: 'بدر وأحد', en: 'Badr and Uhud',
          sum: 'Badr in 2 AH, a decisive victory; Uhud in 3 AH, a lesson in obedience.',
          lines: ['وقعت غزوة بدر الكبرى في رمضان من السنة الثانية للهجرة.',
            'خرج المسلمون وهم قلة، فنصرهم الله على قريش نصرًا عظيمًا.',
            'وسميت بيوم الفرقان لأن الله فرق فيها بين الحق والباطل.',
            'ثم كانت غزوة أحد في السنة الثالثة، وابتُلي فيها المسلمون.',
            'وكان سبب البلاء مخالفة الرماة أمر النبي ﷺ بترك مواقعهم.',
            'وفيها درس عظيم: النصر مع الطاعة، والابتلاء عند المخالفة.'],
          src: 'سيرة ابن هشام',
          quiz: { q: 'وقعت غزوة بدر في السنة:', opts: ['الأولى للهجرة', 'الثانية للهجرة', 'الخامسة للهجرة'], a: 1 } },
        { id: 'sr5', ar: 'الخندق والحديبية', en: 'The Trench and al-Hudaybiyyah',
          sum: 'The trench defended Madinah; Hudaybiyyah opened the door to spread Islam.',
          lines: ['في السنة الخامسة تحزبت قبائل العرب لحرب المسلمين بالمدينة.',
            'فأشار سلمان الفارسي بحفر الخندق، فحُفر حول المدينة.',
            'عجز الأحزاب عن عبوره، وأرسل الله عليهم ريحًا فرّقتهم.',
            'وفي السنة السادسة خرج النبي ﷺ معتمرًا فصدته قريش بالحديبية.',
            'فعقد صلح الحديبية، وكان في ظاهره شدة وفي باطنه فتحًا مبينًا.',
            'به أمن الناس وانتشر الإسلام انتشارًا واسعًا.'],
          src: 'الرحيق المختوم للمباركفوري',
          quiz: { q: 'صاحب فكرة حفر الخندق:', opts: ['سلمان الفارسي', 'خالد بن الوليد', 'سعد بن معاذ'], a: 0 } },
        { id: 'sr6', ar: 'فتح مكة وحجة الوداع', en: 'Conquest of Makkah and the Farewell Hajj',
          sum: 'Makkah opened in 8 AH with a general amnesty; the Farewell Sermon in 10 AH.',
          lines: ['نقضت قريش صلح الحديبية، فسار النبي ﷺ إلى مكة في السنة الثامنة.',
            'دخلها فاتحًا متواضعًا، وعفا عن أهلها قائلًا: اذهبوا فأنتم الطلقاء.',
            'طهر الكعبة من الأصنام، وأعلن أن مكة بلد حرام.',
            'وفي السنة العاشرة حج حجة الوداع وخطب خطبته الجامعة.',
            'أوصى فيها بالنساء، وحرّم الدماء والأموال، وأتم الله الدين.',
            'ثم توفي ﷺ بالمدينة في السنة الحادية عشرة، ودُفن في حجرة عائشة رضي الله عنها.'],
          src: 'الرحيق المختوم للمباركفوري',
          quiz: { q: 'كان فتح مكة في السنة:', opts: ['السادسة للهجرة', 'الثامنة للهجرة', 'العاشرة للهجرة'], a: 1 } }
      ]}
    ]}
  ];

  function allLessons() {
    var out = [];
    PATHS.forEach(function (p) { p.levels.forEach(function (l) { l.lessons.forEach(function (x) { out.push(x); }); }); });
    return out;
  }
  function getDone() {
    try { var v = JSON.parse(localStorage.getItem(DONE_KEY) || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function setDone(list) { try { localStorage.setItem(DONE_KEY, JSON.stringify(list)); } catch (e) {} }

  /* ---------------- build pages ---------------- */
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  var hadithPage = el('section', 'section page');
  hadithPage.id = 'hadith';
  hadithPage.setAttribute('data-page', 'hadith');
  var lessonsPage = el('section', 'section page');
  lessonsPage.id = 'lessons';
  lessonsPage.setAttribute('data-page', 'lessons');

  function renderHadithShell() {
    var chips = COLLECTIONS.map(function (c) {
      return '<button type="button" class="lp-chip' + (c.id === hState.col.id ? ' lp-on' : '') +
        '" data-lp-col="' + c.id + '">' + esc(t(c.ar, c.en)) + '</button>';
    }).join('');
    hadithPage.innerHTML =
      '<div class="lp-wrap">' +
      '<h2>' + t('📖 الأحاديث النبوية', '📖 Prophetic Hadith') + '</h2>' +
      '<p class="lp-sub">' + t('أحاديث موثقة بمصدرها ورقمها، داخل التطبيق، وتُحفظ بحزم المحتوى للعمل دون اتصال. اختر مجموعة ثم ابحث داخلها.',
        'Hadith with source and number, inside the app, saved in content packs for offline use. Pick a collection, then search within it.') + '</p>' +
      '<p class="lp-note">' + (hState.col.graded
        ? t('درجة كل حديث واسم من حكم عليه معروضان كما وردا في المصدر المفتوح (fawazahmed0 hadith-api) دون تغيير، وقد تختلف أحكام العلماء على الحديث الواحد فتُعرض كلها. النص كما ورد في المصدر.',
            'Each hadith\'s grade and grader are shown exactly as given by the open source (fawazahmed0 hadith-api); scholars may differ on one hadith, so all their grades are shown. Text is shown exactly as sourced.')
        : t('المصدر المفتوح لا يوفّر درجة الحديث (صحيح/حسن) لهذه المجموعة، لذا نعرض المصدر والرقم فقط ولا نضيف درجة من عندنا — ودرجات السنن الأربع (أبو داود والترمذي والنسائي وابن ماجه) متاحة في مجموعاتها أعلاه. النص كما ورد في المصدر دون تغيير.',
            'The open source provides no grading for this collection, so we show source and number only and add no grading of our own — grading for the four Sunan (Abu Dawud, Tirmidhi, an-Nasa\'i, Ibn Majah) is available in their collections above. Text is shown exactly as sourced.')) + '</p>' +
      '<div class="lp-chips">' + chips + '</div>' +
      '<input class="lp-search" type="search" placeholder="' + t('ابحث داخل المجموعة… مثال: النيات', 'Search within this collection…') + '" value="' + esc(hState.query) + '">' +
      '<p class="lp-count"></p><div class="lp-list"></div></div>';
    hadithPage.querySelectorAll('[data-lp-col]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = COLLECTIONS.filter(function (x) { return x.id === b.getAttribute('data-lp-col'); })[0];
        if (c && c.id !== hState.col.id) { hState.col = c; hState.query = ''; hState.shown = PAGE_SIZE; renderHadithShell(); loadHadith(); }
      });
    });
    var input = hadithPage.querySelector('.lp-search');
    input.addEventListener('input', function () {
      hState.query = input.value; hState.shown = PAGE_SIZE; renderHadithList();
    });
  }

  function filteredHadith() {
    var q = normAr(hState.query);
    if (!q) return hState.items;
    return hState.items.filter(function (h) {
      return normAr(h.text).indexOf(q) >= 0 || String(h.hadithnumber) === q || String(h.arabicnumber) === q;
    });
  }

  function renderHadithList() {
    var list = hadithPage.querySelector('.lp-list');
    var count = hadithPage.querySelector('.lp-count');
    if (!list) return;
    if (hState.loading) {
      list.innerHTML = '<div class="lp-status">' + t('جارٍ جلب الأحاديث من المصدر…', 'Fetching hadith from source…') + '</div>';
      count.textContent = '';
      return;
    }
    var items = filteredHadith();
    count.textContent = t('عرض ' + Math.min(hState.shown, items.length) + ' من ' + items.length + ' حديثًا في هذه المجموعة',
      'Showing ' + Math.min(hState.shown, items.length) + ' of ' + items.length + ' hadith in this collection');
    if (!items.length) {
      list.innerHTML = '<div class="lp-status">' + t('لا نتائج مطابقة داخل هذه المجموعة. جرّب كلمة أخرى أو مجموعة أخرى.',
        'No matches in this collection. Try another word or collection.') + '</div>';
      return;
    }
    list.innerHTML = '';
    items.slice(0, hState.shown).forEach(function (h) {
      var card = el('article', 'lp-card');
      var num = h.arabicnumber != null ? h.arabicnumber : h.hadithnumber;
      var grades = Array.isArray(h.grades) ? h.grades.filter(function (g) { return g && g.grade; }) : [];
      var gradeHtml = grades.length
        ? '<div class="lp-grades"><span class="lp-grades-label">' +
          t('الحكم كما في المصدر:', 'Grading as sourced:') + '</span>' +
          grades.map(function (g) {
            return '<span class="lp-grade">' + esc(g.grade) + (g.name ? ' — ' + esc(g.name) : '') + '</span>';
          }).join('') + '</div>'
        : '';
      card.innerHTML =
        '<div class="lp-card-head"><span class="lp-num">' + t('حديث رقم ', 'Hadith #') + esc(num) + '</span>' +
        '<span class="lp-src">' + esc(t(hState.col.bookAr, hState.col.bookEn)) +
        (h._section ? ' · ' + esc(h._section) : '') + '</span></div>' + gradeHtml;
      var p = el('p', 'lp-text');
      p.setAttribute('dir', 'rtl');
      p.textContent = String(h.text || '').replace(/<br\s*\/?>/gi, ' ');
      card.appendChild(p);
      list.appendChild(card);
    });
    if (items.length > hState.shown) {
      var more = el('button', 'lp-more', t('عرض المزيد', 'Show more'));
      more.type = 'button';
      more.addEventListener('click', function () { hState.shown += PAGE_SIZE; renderHadithList(); });
      list.appendChild(more);
    }
  }

  function loadHadith() {
    var col = hState.col;
    if (hState.cache[col.id]) { hState.items = hState.cache[col.id]; hState.loading = false; renderHadithList(); return; }
    hState.loading = true; renderHadithList();
    var packBase = col.id.replace(/-\d+$/, '');
    var packSection = /-(\d+)$/.test(col.id) ? Number(col.id.match(/-(\d+)$/)[1]) : null;
    var packPromise = (window.ATHAR_PACKS && ATHAR_PACKS.getHadith)
      ? ATHAR_PACKS.getHadith(packBase).then(function (data) {
          if (!data || !Array.isArray(data.hadiths) || !data.hadiths.length) throw new Error('no pack');
          if (packSection == null) return data;
          var filtered = data.hadiths.filter(function (h) { return h.reference && Number(h.reference.book) === packSection; });
          if (!filtered.length) throw new Error('no section');
          return { metadata: data.metadata, hadiths: filtered };
        })
      : Promise.reject(new Error('no packs'));
    packPromise.catch(function () {
      return fetch(col.url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) {
      var sectionName = '';
      if (data && data.metadata) {
        var sec = data.metadata.section || data.metadata.sections || {};
        var keys = Object.keys(sec).filter(function (k) { return sec[k]; });
        if (keys.length === 1) sectionName = sec[keys[0]];
      }
      var items = (data && Array.isArray(data.hadiths) ? data.hadiths : []).filter(function (h) { return h && h.text; });
      items.forEach(function (h) { h._section = sectionName; });
      hState.cache[col.id] = items;
      if (hState.col.id === col.id) { hState.items = items; hState.loading = false; renderHadithList(); }
    });
    }).catch(function () {
      if (hState.col.id !== col.id) return;
      hState.loading = false; hState.items = [];
      var list = hadithPage.querySelector('.lp-list');
      var count = hadithPage.querySelector('.lp-count');
      if (count) count.textContent = '';
      if (list) {
        list.innerHTML = '<div class="lp-status">' +
          t('تعذّر الاتصال بمصدر الأحاديث الآن. تحقق من الإنترنت ثم أعد المحاولة.',
            'Could not reach the hadith source. Check your connection and retry.') +
          '<br><button type="button" class="lp-more" data-lp-retry>' + t('إعادة المحاولة', 'Retry') + '</button></div>' +
          '<article class="lp-card"><div class="lp-card-head"><span class="lp-num">' + t('حديث رقم 1', 'Hadith #1') + '</span>' +
          '<span class="lp-src">' + t('الأربعون النووية · متفق عليه (البخاري 1، مسلم 1907)', "An-Nawawi's Forty · Agreed upon (Bukhari 1, Muslim 1907)") + '</span></div>' +
          '<p class="lp-text" dir="rtl">«إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى»</p></article>';
        var retry = list.querySelector('[data-lp-retry]');
        if (retry) retry.addEventListener('click', loadHadith);
      }
    });
  }

  /* ---------------- lessons rendering ---------------- */
  var activePath = 'aqeedah';
  function renderLessons() {
    var done = getDone();
    var total = allLessons().length;
    var doneCount = allLessons().filter(function (l) { return done.indexOf(l.id) >= 0; }).length;
    var path = PATHS.filter(function (p) { return p.id === activePath; })[0] || PATHS[0];
    var chips = PATHS.map(function (p) {
      var pTotal = 0, pDone = 0;
      p.levels.forEach(function (l) { l.lessons.forEach(function (x) { pTotal++; if (done.indexOf(x.id) >= 0) pDone++; }); });
      return '<button type="button" class="lp-chip' + (p.id === path.id ? ' lp-on' : '') + '" data-lp-path="' + p.id + '">' +
        esc(t(p.ar, p.en)) + ' · ' + pDone + '/' + pTotal + '</button>';
    }).join('');

    var html = '<div class="lp-wrap"><h2>' + t('🎓 دروس قصيرة', '🎓 Short Lessons') + '</h2>' +
      '<p class="lp-sub">' + t('ثلاثة مسارات: عقيدة وفقه وسيرة، دروس مختصرة من أساسيات معروفة مع اسم الكتاب المصدر. افتح الدرس، أجب عن السؤال، وعلّمه منجزًا.',
        'Three paths — creed, fiqh, and seerah — short lessons from well-known basics, each with its source book. Open a lesson, answer the question, mark it done.') + '</p>' +
      '<p class="lp-note">' + t('دروس تعريفية مختصرة للتعلم، وليست فتوى ولا تُغني عن سؤال أهل العلم في المسائل الخاصة.',
        'Short educational lessons, not fatwas, and no substitute for asking scholars about specific cases.') + '</p>' +
      '<p class="lp-count">' + t('تقدمك: ' + doneCount + ' من ' + total + ' درسًا', 'Your progress: ' + doneCount + ' of ' + total + ' lessons') + '</p>' +
      '<div class="lp-bar"><i style="width:' + (total ? Math.round(doneCount / total * 100) : 0) + '%"></i></div>' +
      '<div class="lp-chips">' + chips + '</div>';

    path.levels.forEach(function (level) {
      html += '<h3 class="lp-level">' + esc(t(level.ar, level.en)) + '</h3>';
      level.lessons.forEach(function (l) {
        var isDone = done.indexOf(l.id) >= 0;
        html += '<article class="lp-lesson' + (isDone ? ' lp-done' : '') + '" data-lp-lesson="' + l.id + '">' +
          '<button type="button" class="lp-lesson-head" data-lp-toggle="' + l.id + '">' +
          '<span class="lp-check">' + (isDone ? '✓' : '') + '</span><strong>' + esc(t(l.ar, l.en)) + '</strong>' +
          '<span aria-hidden="true">▾</span></button>' +
          '<p class="lp-en" dir="ltr">' + esc(l.en) + ' — ' + esc(l.sum) + '</p>' +
          '<div class="lp-body" dir="rtl">' +
          l.lines.map(function (line) { return '<p>' + esc(line) + '</p>'; }).join('') +
          '<p class="lp-book">' + t('المصدر: ', 'Source: ') + esc(l.src) + '</p>' +
          '<div class="lp-quiz"><p>' + t('سؤال سريع: ', 'Quick question: ') + esc(l.quiz.q) + '</p>' +
          l.quiz.opts.map(function (o, i) {
            return '<button type="button" class="lp-opt" data-lp-quiz="' + l.id + ':' + i + '">' + esc(o) + '</button>';
          }).join('') + '<p class="lp-feedback" aria-live="polite"></p></div>' +
          '<button type="button" class="lp-donebtn" data-lp-done="' + l.id + '">' +
          (isDone ? t('✓ منجز — اضغط للإلغاء', '✓ Done — tap to undo') : t('علّمه منجزًا', 'Mark as done')) + '</button>' +
          '</div></article>';
      });
    });
    html += '</div>';
    lessonsPage.innerHTML = html;

    lessonsPage.querySelectorAll('[data-lp-path]').forEach(function (b) {
      b.addEventListener('click', function () { activePath = b.getAttribute('data-lp-path'); renderLessons(); });
    });
    lessonsPage.querySelectorAll('[data-lp-toggle]').forEach(function (b) {
      b.addEventListener('click', function () {
        var card = lessonsPage.querySelector('[data-lp-lesson="' + b.getAttribute('data-lp-toggle') + '"]');
        if (card) card.classList.toggle('lp-open');
      });
    });
    lessonsPage.querySelectorAll('[data-lp-done]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-lp-done');
        var list = getDone();
        var i = list.indexOf(id);
        if (i >= 0) list.splice(i, 1); else list.push(id);
        setDone(list);
        var openId = id;
        renderLessons();
        var card = lessonsPage.querySelector('[data-lp-lesson="' + openId + '"]');
        if (card) card.classList.add('lp-open');
      });
    });
    lessonsPage.querySelectorAll('[data-lp-quiz]').forEach(function (b) {
      b.addEventListener('click', function () {
        var parts = b.getAttribute('data-lp-quiz').split(':');
        var lesson = allLessons().filter(function (l) { return l.id === parts[0]; })[0];
        if (!lesson) return;
        var card = lessonsPage.querySelector('[data-lp-lesson="' + parts[0] + '"]');
        var correct = Number(parts[1]) === lesson.quiz.a;
        card.querySelectorAll('.lp-opt').forEach(function (o) { o.classList.remove('lp-right', 'lp-wrong'); });
        b.classList.add(correct ? 'lp-right' : 'lp-wrong');
        var fb = card.querySelector('.lp-feedback');
        if (fb) fb.textContent = correct ? t('أحسنت، إجابة صحيحة ✓', 'Correct ✓') : t('ليست الإجابة الصحيحة، حاول مرة أخرى.', 'Not quite — try again.');
      });
    });
  }

  /* ---------------- hub tiles + routing ---------------- */
  function bookIcon() {
    return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#065f46" stroke-width="1.8" aria-hidden="true">' +
      '<path d="M12 5c-2-1.6-4.5-2-8-2v16c3.5 0 6 .4 8 2 2-1.6 4.5-2 8-2V3c-3.5 0-6 .4-8 2z"/><path d="M12 5v16"/></svg>';
  }
  function capIcon() {
    return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#065f46" stroke-width="1.8" aria-hidden="true">' +
      '<path d="M12 4 2 9l10 5 10-5z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/></svg>';
  }
  function addTiles() {
    var hub = document.querySelector('#learn .hub-tiles');
    if (!hub || hub.querySelector('[data-lp-tile]')) return;
    var a1 = el('a', 'home-tile lp-tile');
    a1.href = '#/hadith'; a1.setAttribute('data-lp-tile', 'hadith');
    a1.innerHTML = '<span class="home-tile-ic">' + bookIcon() + '</span><strong>' +
      t('الأحاديث', 'Hadith') + '</strong><small>' + t('الأربعون والصحيحان بمصدرها', "Nawawi's Forty & the Sahihs, sourced") + '</small>';
    var a2 = el('a', 'home-tile lp-tile');
    a2.href = '#/lessons'; a2.setAttribute('data-lp-tile', 'lessons');
    a2.innerHTML = '<span class="home-tile-ic">' + capIcon() + '</span><strong>' +
      t('دروس قصيرة', 'Short Lessons') + '</strong><small>' + t('عقيدة وفقه وسيرة مع تقدمك', 'Creed, fiqh & seerah with progress') + '</small>';
    hub.appendChild(a1);
    hub.appendChild(a2);
  }

  var renderedLang = null;
  function route() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('/')[0].split('?')[0];
    var mine = (h === 'hadith' || h === 'lessons') ? h : null;
    if (!mine) {
      hadithPage.classList.remove('active');
      lessonsPage.classList.remove('active');
      return;
    }
    /* Show exclusively: app.js routes unknown pages to home, so we run after it. */
    document.querySelectorAll('[data-page]').forEach(function (p) { p.classList.remove('active'); });
    var page = mine === 'hadith' ? hadithPage : lessonsPage;
    page.classList.add('active');
    document.title = (mine === 'hadith' ? t('الأحاديث', 'Hadith') : t('دروس قصيرة', 'Short Lessons')) + ' · أَثَر';
    if (renderedLang !== lang()) {
      renderedLang = lang();
      renderHadithShell();
      renderLessons();
      addTiles();
    }
    if (mine === 'hadith' && !hState.items.length && !hState.loading) loadHadith();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function init() {
    var host = document.querySelector('main') || document.body;
    host.appendChild(hadithPage);
    host.appendChild(lessonsPage);
    renderedLang = lang();
    renderHadithShell();
    renderLessons();
    addTiles();
    window.addEventListener('hashchange', function () {
      /* Defer so app.js applyRoute runs first regardless of script order. */
      setTimeout(route, 0);
    });
    route();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
