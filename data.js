window.ATHAR_DATA = {
  investigations: [
    {
      id: "hijra", title: "رحلة الهجرة النبوية ﷺ", level: "متوسط", minutes: 3, xp: 50,
      intro: "تتبّع الأدلة من مكة إلى المدينة: من رافق النبي ﷺ؟ وأين اختبأ؟ ومن دلّ على الطريق؟",
      stages: [
        { clue: "الدليل الأول: رجل نام في فراش النبي ﷺ ليلة الخروج من مكة ليردّ الأمانات إلى أهلها.", q: "من هو؟", options: ["علي بن أبي طالب رضي الله عنه", "عمر بن الخطاب رضي الله عنه", "حمزة بن عبد المطلب رضي الله عنه"], answer: 0, explain: "بات علي رضي الله عنه في فراش النبي ﷺ وتغطى ببرده، وردّ الأمانات.", source: "سيرة ابن هشام؛ مسند أحمد" },
        { clue: "الدليل الثاني: غار جنوب مكة مكثا فيه ثلاث ليالٍ، وكان يأتيهما بالطعام ابن أبي بكر.", q: "ما اسم الغار؟", options: ["غار حراء", "غار ثور", "غار الكهف"], answer: 1, explain: "غار ثور، ومكثا فيه ثلاث ليالٍ.", source: "صحيح البخاري 3905" },
        { clue: "الدليل الثالث: دليل الطريق رجل من بني الديل، خبير بالطرق، استؤجر ليدلّهما إلى المدينة.", q: "من هو؟", options: ["سراقة بن مالك", "عبد الله بن أريقط", "عامر بن فهيرة"], answer: 1, explain: "عبد الله بن أريقط الليثي دلّهما على طريق الساحل.", source: "صحيح البخاري 3905" },
        { clue: "الدليل الأخير: أول مسجد أُسس على التقوى عند الوصول إلى مشارف المدينة.", q: "ما هو؟", options: ["المسجد النبوي", "مسجد قباء", "مسجد القبلتين"], answer: 1, explain: "مسجد قباء أول مسجد أسس على التقوى.", source: "سورة التوبة 108؛ صحيح مسلم 1399" }
      ]
    },
    {
      id: "salman", title: "سلمان الفارسي: الباحث عن النور", level: "سهل", minutes: 3, xp: 50,
      intro: "من نار فارس إلى نور المدينة: تتبّع علامات رحلة سلمان رضي الله عنه كما رواها بنفسه.",
      stages: [
        { clue: "بدأت الرحلة من مدينة في فارس حيث كان أبوه دهقانًا وكان يحرس النار.", q: "من أين بدأ؟", options: ["أصبهان", "بغداد", "دمشق"], answer: 0, explain: "من قرية جيّ بأصبهان.", source: "مسند أحمد 23737؛ ابن حبان 7124" },
        { clue: "تنقّل بين معلمين: الشام فالموصل فنصيبين فعمورية، وآخرهم بشّره بنبي يخرج بأرض العرب.", q: "ما إحدى علاماته؟", options: ["يأكل الصدقة", "لا يأكل الصدقة ويقبل الهدية وبين كتفيه خاتم النبوة", "لا يقبل الهدية"], answer: 1, explain: "هذه العلامات الثلاث التي ذكرها معلمه الأخير.", source: "مسند أحمد 23737" },
        { clue: "خانه ركب من كلب فباعوه، وتنقّل حتى اشتراه رجل من يهود بني قريظة بالمدينة.", q: "كيف تحرر؟", options: ["هرب", "كاتب سيده على ثلاثمائة نخلة وأربعين أوقية", "اشتراه عمر"], answer: 1, explain: "كاتب على 300 نخلة و40 أوقية، وأعانه النبي ﷺ والصحابة.", source: "مسند أحمد 23737؛ ابن حبان 7124" },
        { clue: "بعد حريته شهد أول غزوة مع المسلمين وأشار بحفر الخندق.", q: "ما الغزوة؟", options: ["بدر", "أحد", "الأحزاب (الخندق)"], answer: 2, explain: "فاتته بدر وأحد لرقّه، وشهد الخندق.", source: "مسند أحمد 23737" }
      ]
    },
    {
      id: "bilal", title: "بلال بن رباح: أحدٌ أحد", level: "سهل", minutes: 3, xp: 50,
      intro: "من صخرة مكة إلى أذان المدينة: حقق في قصة بلال رضي الله عنه بمصادرها.",
      stages: [
        { clue: "كان يُعذَّب في رمضاء مكة ويردد كلمة واحدة.", q: "ما هي؟", options: ["الله أكبر", "أحدٌ أحد", "لا إله إلا الله محمد رسول الله"], answer: 1, explain: "كان يقول: أحد أحد.", source: "سنن ابن ماجه 150؛ سيرة ابن هشام" },
        { clue: "اشتراه رجل فأعتقه، وقال عمر: سيدنا أعتق سيدنا.", q: "من هو؟", options: ["عثمان بن عفان", "أبو بكر الصديق", "عبد الرحمن بن عوف"], answer: 1, explain: "أبو بكر رضي الله عنه اشتراه وأعتقه.", source: "صحيح البخاري 3754" },
        { clue: "رأى عبد الله بن زيد الأذان في المنام، فأمر النبي ﷺ أن يُلقى على بلال لأنه أندى صوتًا.", q: "أين كان أول أذان؟", options: ["مكة", "المدينة المنورة", "الطائف"], answer: 1, explain: "في المدينة بعد بناء المسجد النبوي.", source: "سنن أبي داود 499؛ الترمذي 189" },
        { clue: "قال النبي ﷺ لبلال: سمعت دفّ نعليك بين يديّ في الجنة.", q: "بمَ أجاب بلال؟", options: ["بصيام الاثنين", "ما أحدثت إلا توضأت وصليت ركعتين", "بقيام الليل كله"], answer: 1, explain: "قال: ما أذنت قط إلا صليت ركعتين، وما أصابني حدث إلا توضأت.", source: "صحيح البخاري 1149؛ صحيح مسلم 2458" }
      ]
    }
  ],
  quiz: [
    { q: "في أي سنة كانت غزوة بدر الكبرى؟", options: ["2 هـ", "3 هـ", "5 هـ"], answer: 0, source: "سيرة ابن هشام" },
    { q: "من أول من أسلم من الرجال الأحرار؟", options: ["علي بن أبي طالب", "أبو بكر الصديق", "زيد بن حارثة"], answer: 1, source: "سيرة ابن هشام" },
    { q: "ما أول سورة نزلت؟", options: ["المدثر", "الفاتحة", "العلق (اقرأ)"], answer: 2, source: "صحيح البخاري 3" },
    { q: "من صاحب فكرة حفر الخندق؟", options: ["سلمان الفارسي", "خالد بن الوليد", "سعد بن معاذ"], answer: 0, source: "سيرة ابن هشام" },
    { q: "كم لبث النبي ﷺ في مكة بعد البعثة؟", options: ["10 سنوات", "13 سنة", "15 سنة"], answer: 1, source: "صحيح البخاري 3902" }
  ],
  ordering: {
    title: "رتّب الأحداث من الأقدم إلى الأحدث",
    items: [
      { label: "بعثة النبي ﷺ", year: 1 },
      { label: "الهجرة إلى المدينة", year: 2 },
      { label: "غزوة بدر الكبرى", year: 3 },
      { label: "غزوة الأحزاب", year: 4 },
      { label: "فتح مكة", year: 5 }
    ],
    source: "سيرة ابن هشام"
  },
  guess: [
    { clues: ["أول مؤذن في الإسلام", "عُذّب في مكة وقال: أحدٌ أحد", "أعتقه أبو بكر الصديق"], options: ["عمار بن ياسر", "بلال بن رباح", "صهيب الرومي"], answer: 1, source: "صحيح البخاري 3754" },
    { clues: ["من فارس", "بحث عن الحق عند معلمين كثر", "أشار بحفر الخندق"], options: ["سلمان الفارسي", "أبو هريرة", "أنس بن مالك"], answer: 0, source: "مسند أحمد 23737" },
    { clues: ["سفير النبي ﷺ إلى المدينة", "كان من أنعم فتيان مكة", "أسلم على يديه سعد بن معاذ"], options: ["مصعب بن عمير", "جعفر بن أبي طالب", "عبد الله بن مسعود"], answer: 0, source: "سيرة ابن هشام؛ سير أعلام النبلاء" }
  ],
  library: [
    { cat: "السيرة النبوية", title: "الهجرة النبوية: دروس الطريق", body: "خرج النبي ﷺ وأبو بكر رضي الله عنه إلى غار ثور، ومكثا ثلاث ليالٍ، ثم سلكا طريق الساحل بدليل عبد الله بن أريقط حتى قباء ثم المدينة.", source: "صحيح البخاري 3905" },
    { cat: "الصحابة", title: "سلمان الفارسي رضي الله عنه", body: "ترك عبادة النار بحثًا عن الحق، وتنقل بين الشام والموصل ونصيبين وعمورية، ثم بيع رقيقًا حتى وصل المدينة وتحرر بالمكاتبة على ثلاثمائة نخلة.", source: "مسند أحمد 23737؛ ابن حبان 7124" },
    { cat: "الصحابة", title: "بلال بن رباح رضي الله عنه", body: "ثبت على التوحيد تحت التعذيب، فأعتقه أبو بكر، وصار مؤذن النبي ﷺ، وبشّره النبي ﷺ بسماع دف نعليه في الجنة.", source: "البخاري 3754، 1149؛ مسلم 2458" },
    { cat: "الحضارة الإسلامية", title: "بيت الحكمة في بغداد", body: "مؤسسة علمية عباسية جمعت الترجمة والبحث في الطب والفلك والرياضيات، ونقلت علوم اليونان وفارس والهند إلى العربية ثم إلى العالم.", source: "تاريخ بغداد؛ دراسات الحضارة الإسلامية" },
    { cat: "أحداث كبرى", title: "غزوة بدر الكبرى", body: "وقعت في رمضان سنة 2 هـ، وانتصر فيها المسلمون رغم قلة العدد، وسماها الله يوم الفرقان.", source: "سورة الأنفال 41؛ سيرة ابن هشام" },
    { cat: "اكتشافات وإنجازات", title: "الخوارزمي والجبر", body: "وضع محمد بن موسى الخوارزمي أسس علم الجبر في كتابه «المختصر في حساب الجبر والمقابلة»، ومن اسمه جاءت كلمة Algorithm.", source: "كتاب الجبر والمقابلة" }
  ],
  books: [
    {
      "id": "arbain",
      "shelf": "hadith",
      "url": "https://shamela.ws/book/12836",
      "paid": false,
      "search": "الأربعون النووية الإمام النووي the forty hadith imam al-nawawi",
      "title": "الأربعون النووية",
      "author": "الإمام النووي",
      "level": "مبتدئ",
      "why": "اثنان وأربعون حديثًا جامعة لقواعد الدين الكبرى، مدخل مثالي لفهم الإسلام من مصدره.",
      "who": "كل مبتدئ يريد أساسًا متينًا في وقت قصير.",
      "plan": "حديث واحد يوميًا مع معناه في 42 يومًا، أو 6 أحاديث أسبوعيًا في 7 أسابيع.",
      "picks": "حديث النية، حديث جبريل، حديث الحلال بيّن",
      "question": "ما الحديث الذي غيّر نظرتك لعملك اليومي؟"
    },
    {
      "id": "riyad",
      "shelf": "hadith",
      "url": "https://shamela.ws/book/2348",
      "paid": false,
      "search": "رياض الصالحين الإمام النووي riyad as-salihin (gardens of the righteous) imam al-nawawi",
      "title": "رياض الصالحين",
      "author": "الإمام النووي",
      "level": "مبتدئ",
      "why": "مختارات من القرآن والحديث الصحيح في الأخلاق والعبادة والمعاملة، رفيق يومي لبناء القلب والسلوك.",
      "who": "من يريد وردًا يوميًا نافعًا للعائلة أو لنفسه.",
      "plan": "باب واحد كل يومين، أو 5 أحاديث يوميًا حتى الإتمام في نحو عام.",
      "picks": "باب الإخلاص، باب الصبر، باب الصدق",
      "question": "ما خلق واحد ستعمل عليه هذا الأسبوع؟"
    },
    {
      "id": "adhkar",
      "shelf": "hadith",
      "url": "https://shamela.ws/book/1956",
      "paid": false,
      "search": "الأذكار الإمام النووي al-adhkar (remembrances) imam al-nawawi",
      "title": "الأذكار",
      "author": "الإمام النووي",
      "level": "مبتدئ",
      "why": "دليلك العملي لأذكار اليوم والليلة والصلاة والسفر والمناسبات، مع بيان درجة الأحاديث.",
      "who": "من يريد أن يعيش يومه كله بذكر موثق.",
      "plan": "ابدأ بأذكار الصباح والمساء أسبوعًا، ثم أضف بابًا كل أسبوع.",
      "picks": "أذكار الصباح والمساء، أذكار الصلاة، أذكار النوم",
      "question": "ما الذكر الذي ستلتزمه من الغد؟"
    },
    {
      "id": "bukhari",
      "shelf": "hadith",
      "url": "https://shamela.ws/book/1376",
      "paid": false,
      "search": "صحيح البخاري (مختارات) الإمام البخاري sahih al-bukhari (selections) imam al-bukhari",
      "title": "صحيح البخاري (مختارات)",
      "author": "الإمام البخاري",
      "level": "متوسط",
      "why": "أصح كتب الحديث، مرتب على أبواب الفقه والسيرة والأخلاق. نقرأه مختارات لا دفعة واحدة.",
      "who": "طالب العلم ومن يريد الرجوع للمصدر الأول بعد القرآن.",
      "plan": "كتاب واحد شهريًا من الكتب القصيرة، أو 10 أحاديث أسبوعيًا من باب واحد.",
      "picks": "بدء الوحي، كتاب العلم، كتاب الرقاق",
      "question": "ما باب تريد أن تبدأ به ولماذا؟"
    },
    {
      "id": "muslim",
      "shelf": "hadith",
      "url": "https://shamela.ws/book/711",
      "paid": false,
      "search": "صحيح مسلم (مختارات) الإمام مسلم بن الحجاج sahih muslim (selections) imam muslim ibn al-hajjaj",
      "title": "صحيح مسلم (مختارات)",
      "author": "الإمام مسلم بن الحجاج",
      "level": "متوسط",
      "why": "ثاني الصحيحين، يمتاز بجمع طرق الحديث الواحد في موضع واحد، فيسهل فهمه ومقارنته.",
      "who": "من قرأ مختارات البخاري ويريد التوسع بمنهج مختلف.",
      "plan": "قارن بابًا واحدًا بين الصحيحين كل شهر، أو 10 أحاديث أسبوعيًا.",
      "picks": "كتاب الإيمان، كتاب الصلاة، كتاب البر والصلة",
      "question": "ما فائدة جمع طرق الحديث في موضع واحد؟"
    },
    {
      "id": "shamail",
      "shelf": "seerah",
      "url": "https://shamela.ws/book/23647",
      "paid": false,
      "search": "الشمائل المحمدية الإمام الترمذي al-shama'il al-muhammadiyyah imam al-tirmidhi",
      "title": "الشمائل المحمدية",
      "author": "الإمام الترمذي",
      "level": "مبتدئ",
      "why": "وصف النبي ﷺ خَلقًا وخُلقًا وعاداته اليومية في 56 بابًا، كتاب يزيد المحبة والاقتداء.",
      "who": "كل من يريد معرفة النبي ﷺ عن قرب وتقليده في يومه.",
      "plan": "باب واحد يوميًا، تنهيه في أقل من شهرين.",
      "picks": "باب خلق رسول الله ﷺ، باب تواضعه، باب عبادته",
      "question": "ما عادة نبوية ستقتدى بها هذا الأسبوع؟"
    },
    {
      "id": "sira-ibn-hisham",
      "shelf": "seerah",
      "url": "https://shamela.ws/book/23833",
      "paid": false,
      "search": "سيرة ابن هشام ابن هشام sirat ibn hisham ibn hisham",
      "title": "سيرة ابن هشام",
      "author": "ابن هشام",
      "level": "متوسط",
      "why": "أشهر كتب السيرة وأصلها، من المبعث إلى الوفاة، مهذبة من سيرة ابن إسحاق.",
      "who": "من يريد قصة السيرة كاملة من مصدرها التراثي الأول.",
      "plan": "مرحلة واحدة أسبوعيًا: مكة، الهجرة، المدينة، الغزوات، الفتح.",
      "picks": "الهجرة، غزوة بدر، صلح الحديبية",
      "question": "ما موقف في السيرة تراه درسًا لزماننا؟"
    },
    {
      "id": "qasas",
      "shelf": "seerah",
      "url": "https://shamela.ws/book/932",
      "paid": false,
      "search": "قصص الأنبياء ابن كثير stories of the prophets ibn kathir",
      "title": "قصص الأنبياء",
      "author": "ابن كثير",
      "level": "مبتدئ",
      "why": "قصص الأنبياء عليهم السلام من آدم إلى عيسى، يجمع الآيات وينقد الروايات بمنهج محدث.",
      "who": "العائلات ومن يحب القصص القرآني موثقًا.",
      "plan": "نبي واحد أسبوعيًا، وناقش العبرة مع عائلتك.",
      "picks": "قصة إبراهيم، قصة يوسف، قصة موسى عليهم السلام",
      "question": "ما عبرة واحدة من قصة نبي تطبقها اليوم؟"
    },
    {
      "id": "siyar",
      "shelf": "history",
      "url": "https://shamela.ws/book/10906",
      "paid": false,
      "search": "سير أعلام النبلاء (مختارات الصحابة) الإمام الذهبي siyar a'lam al-nubala (companions selections) imam al-dhahabi",
      "title": "سير أعلام النبلاء (مختارات الصحابة)",
      "author": "الإمام الذهبي",
      "level": "متوسط",
      "why": "موسوعة تراجم من الصحابة إلى عصر المؤلف. نقرأ منها تراجم الصحابة مختارات.",
      "who": "من يعشق قصص الصحابة ويريدها من مصدر تراجم معتمد.",
      "plan": "ترجمة صحابي واحد أسبوعيًا، ودوّن صفة واحدة تتعلمها.",
      "picks": "ترجمة سلمان، ترجمة بلال، تراجم الخلفاء الراشدين",
      "question": "ما صفة صحابي تتمنى أن تكتسبها؟"
    },
    {
      "id": "bidaya",
      "shelf": "history",
      "url": "https://shamela.ws/book/23708",
      "paid": false,
      "search": "البداية والنهاية (مختارات) ابن كثير al-bidayah wa'l-nihayah (selections) ibn kathir",
      "title": "البداية والنهاية (مختارات)",
      "author": "ابن كثير",
      "level": "متقدم",
      "why": "تاريخ شامل من بدء الخلق إلى عصر المؤلف، فيه السيرة والخلفاء وأحداث القرون الأولى.",
      "who": "القارئ الجاد في التاريخ الإسلامي والباحث عن الصورة الكبرى.",
      "plan": "سنة أو حدث كبير أسبوعيًا من مختارات صدر الإسلام.",
      "picks": "السيرة النبوية، عصر الخلفاء الراشدين، فتح الشام ومصر",
      "question": "ما حدث تاريخي غيّر مسار الأمة برأيك؟"
    },
    {
      "id": "salman-book",
      "shelf": "noor",
      "url": "https://ko-fi.com/s/d85278d41f",
      "paid": true,
      "search": "كتاب سلمان الفارسي نور الأولين the salman al-farsi book noor al-awwaleen",
      "title": "كتاب سلمان الفارسي",
      "author": "نور الأولين",
      "level": "مبتدئ",
      "why": "قصة سلمان رضي الله عنه كاملة بفصول موثقة ودروس عملية وأسئلة عائلية، من إنتاج نور الأولين (17 صفحة، $5).",
      "who": "من تابع سلسلة سلمان ويريد القصة كاملة بين يديه.",
      "plan": "اقرأه في جلستين، وناقش أسئلة العائلة في نهاية كل فصل.",
      "picks": "رحلته بين المعلمين، علامات النبوة، ثلاثمائة نخلة",
      "question": "ما أصعب قرار اتخذه سلمان في رحلته؟"
    },
    {
      "id": "bilal-book",
      "shelf": "noor",
      "url": "https://ko-fi.com/s/113f4e5ae4",
      "paid": true,
      "search": "كتاب بلال بن رباح نور الأولين the bilal ibn rabah book noor al-awwaleen",
      "title": "كتاب بلال بن رباح",
      "author": "نور الأولين",
      "level": "مبتدئ",
      "why": "قصة بلال رضي الله عنه كاملة بفصول موثقة ودروس عملية وأسئلة عائلية، من إنتاج نور الأولين (18 صفحة، $5).",
      "who": "من تابع سلسلة بلال ويريد القصة كاملة بين يديه.",
      "plan": "اقرأه في جلستين، وناقش أسئلة العائلة في نهاية كل فصل.",
      "picks": "أحدٌ أحد، الحرية، أول أذان",
      "question": "ما معنى الثبات الذي تعلمته من بلال؟"
    }
  ],
  demoLeaders: []
};

window.ATHAR_DATA_EN = {
  investigations: [
    {
      id: "hijra", title: "The Prophet's Hijrah (peace be upon him)", level: "Medium", minutes: 3, xp: 50,
      intro: "Follow the evidence from Makkah to Madinah: Who accompanied the Prophet ﷺ? Where did they hide? And who guided them on the road?",
      stages: [
        { clue: "First clue: A man slept in the Prophet's ﷺ bed on the night he left Makkah, so he could return people's trusts to their owners.", q: "Who was he?", options: ["Ali ibn Abi Talib (may Allah be pleased with him)", "Umar ibn al-Khattab (may Allah be pleased with him)", "Hamzah ibn Abd al-Muttalib (may Allah be pleased with him)"], answer: 0, explain: "Ali (may Allah be pleased with him) slept in the Prophet's ﷺ bed, covered himself with his cloak, and returned the trusts.", source: "Sirat Ibn Hisham; Musnad Ahmad" },
        { clue: "Second clue: A cave south of Makkah where the two stayed for three nights, while Abu Bakr's son brought them food.", q: "What is the cave called?", options: ["Cave Hira", "Cave Thawr", "Cave al-Kahf"], answer: 1, explain: "Cave Thawr, where they stayed for three nights.", source: "Sahih al-Bukhari 3905" },
        { clue: "Third clue: Their guide was a man from Banu al-Dil, an expert on the roads, hired to lead them to Madinah.", q: "Who was he?", options: ["Suraqah ibn Malik", "Abdullah ibn Urayqit", "Amir ibn Fuhayrah"], answer: 1, explain: "Abdullah ibn Urayqit al-Laythi guided them along the coastal road.", source: "Sahih al-Bukhari 3905" },
        { clue: "Final clue: The first mosque founded on piety, reached on the outskirts of Madinah.", q: "Which mosque is it?", options: ["The Prophet's Mosque", "Quba Mosque", "Masjid al-Qiblatayn"], answer: 1, explain: "Quba Mosque was the first mosque founded on piety.", source: "Surah At-Tawbah 108; Sahih Muslim 1399" }
      ]
    },
    {
      id: "salman", title: "Salman al-Farsi: Seeker of the Light", level: "Easy", minutes: 3, xp: 50,
      intro: "From the fire of Persia to the light of Madinah: follow the signs of Salman's journey (may Allah be pleased with him), as he narrated it himself.",
      stages: [
        { clue: "The journey began in a city in Persia, where his father was a village chief and Salman tended the sacred fire.", q: "Where did he start?", options: ["Isfahan", "Baghdad", "Damascus"], answer: 0, explain: "From the village of Jayy in Isfahan.", source: "Musnad Ahmad 23737; Sahih Ibn Hibban 7124" },
        { clue: "He moved from teacher to teacher: al-Sham, then Mosul, then Nasibin, then Ammuriya. The last of them told him of a Prophet who would appear in the land of the Arabs.", q: "What was one of his signs?", options: ["He eats charity", "He does not eat charity, accepts gifts, and between his shoulders is the Seal of Prophethood", "He does not accept gifts"], answer: 1, explain: "These are the three signs his last teacher described.", source: "Musnad Ahmad 23737" },
        { clue: "A caravan from Kalb betrayed and sold him, and he passed from hand to hand until a man from Banu Qurayzah bought him in Madinah.", q: "How did he gain his freedom?", options: ["He escaped", "He made a contract with his master for 300 palm trees and 40 uqiya of gold", "Umar bought him"], answer: 1, explain: "He contracted for 300 palm trees and 40 uqiya, and the Prophet ﷺ and the Companions helped him.", source: "Musnad Ahmad 23737; Sahih Ibn Hibban 7124" },
        { clue: "After his freedom, he witnessed his first battle with the Muslims and suggested digging a trench.", q: "Which battle was it?", options: ["Badr", "Uhud", "Al-Ahzab (the Trench)"], answer: 2, explain: "Slavery kept him from Badr and Uhud, but he witnessed the Trench.", source: "Musnad Ahmad 23737" }
      ]
    },
    {
      id: "bilal", title: "Bilal ibn Rabah: Ahadun Ahad", level: "Easy", minutes: 3, xp: 50,
      intro: "From the rock of Makkah to the adhan of Madinah: investigate the story of Bilal (may Allah be pleased with him) through its sources.",
      stages: [
        { clue: "He was tortured on the scorching ground of Makkah, repeating a single phrase.", q: "What was it?", options: ["Allahu Akbar", "Ahadun Ahad (One, One)", "La ilaha illa Allah, Muhammadun Rasulullah"], answer: 1, explain: "He kept saying: Ahadun Ahad — One, One.", source: "Sunan Ibn Majah 150; Sirat Ibn Hisham" },
        { clue: "A man bought him and set him free. Umar said: Our master freed our master.", q: "Who was he?", options: ["Uthman ibn Affan", "Abu Bakr as-Siddiq", "Abd al-Rahman ibn Awf"], answer: 1, explain: "Abu Bakr (may Allah be pleased with him) bought him and freed him.", source: "Sahih al-Bukhari 3754" },
        { clue: "Abdullah ibn Zayd saw the adhan in a dream, and the Prophet ﷺ ordered that it be taught to Bilal, for his voice carried further.", q: "Where was the first adhan called?", options: ["Makkah", "Madinah", "Taif"], answer: 1, explain: "In Madinah, after the Prophet's Mosque was built.", source: "Sunan Abi Dawud 499; Jami' al-Tirmidhi 189" },
        { clue: "The Prophet ﷺ said to Bilal: I heard the sound of your sandals ahead of me in Paradise.", q: "How did Bilal answer?", options: ["By fasting on Mondays", "Whenever I broke my ablution, I renewed it and prayed two rak'ahs", "By praying the whole night"], answer: 1, explain: "He said: I never called the adhan without praying two rak'ahs, and whenever I lost my ablution I renewed it.", source: "Sahih al-Bukhari 1149; Sahih Muslim 2458" }
      ]
    }
  ],
  quiz: [
    { q: "In which year was the Battle of Badr?", options: ["2 AH", "3 AH", "5 AH"], answer: 0, source: "Sirat Ibn Hisham" },
    { q: "Who was the first free man to embrace Islam?", options: ["Ali ibn Abi Talib", "Abu Bakr as-Siddiq", "Zayd ibn Harithah"], answer: 1, source: "Sirat Ibn Hisham" },
    { q: "What was the first surah revealed?", options: ["Al-Muddaththir", "Al-Fatihah", "Al-'Alaq (Iqra)"], answer: 2, source: "Sahih al-Bukhari 3" },
    { q: "Who suggested digging the Trench?", options: ["Salman al-Farsi", "Khalid ibn al-Walid", "Sa'd ibn Mu'adh"], answer: 0, source: "Sirat Ibn Hisham" },
    { q: "How long did the Prophet ﷺ stay in Makkah after the revelation began?", options: ["10 years", "13 years", "15 years"], answer: 1, source: "Sahih al-Bukhari 3902" }
  ],
  ordering: {
    title: "Put the events in order, from earliest to latest",
    items: [
      { label: "The Prophet's ﷺ mission begins", year: 1 },
      { label: "The Hijrah to Madinah", year: 2 },
      { label: "The Battle of Badr", year: 3 },
      { label: "The Battle of al-Ahzab", year: 4 },
      { label: "The Conquest of Makkah", year: 5 }
    ],
    source: "Sirat Ibn Hisham"
  },
  guess: [
    { clues: ["The first muezzin in Islam", "Tortured in Makkah, he said: Ahadun Ahad", "Freed by Abu Bakr as-Siddiq"], options: ["Ammar ibn Yasir", "Bilal ibn Rabah", "Suhayb ar-Rumi"], answer: 1, source: "Sahih al-Bukhari 3754" },
    { clues: ["From Persia", "Searched for the truth with many teachers", "Suggested digging the Trench"], options: ["Salman al-Farsi", "Abu Hurayrah", "Anas ibn Malik"], answer: 0, source: "Musnad Ahmad 23737" },
    { clues: ["The Prophet's ﷺ envoy to Madinah", "Among the most pampered youth of Makkah", "Sa'd ibn Mu'adh embraced Islam through him"], options: ["Mus'ab ibn Umayr", "Ja'far ibn Abi Talib", "Abdullah ibn Mas'ud"], answer: 0, source: "Sirat Ibn Hisham; Siyar A'lam al-Nubala" }
  ],
  library: [
    { cat: "The Prophet's Biography", title: "The Hijrah: Lessons of the Road", body: "The Prophet ﷺ and Abu Bakr (may Allah be pleased with him) went to Cave Thawr and stayed three nights, then took the coastal road with their guide Abdullah ibn Urayqit to Quba, then Madinah.", source: "Sahih al-Bukhari 3905" },
    { cat: "The Companions", title: "Salman al-Farsi (may Allah be pleased with him)", body: "He left fire-worship in search of the truth, travelled through al-Sham, Mosul, Nasibin and Ammuriya, was sold into slavery, reached Madinah, and freed himself by a contract of three hundred palm trees.", source: "Musnad Ahmad 23737; Sahih Ibn Hibban 7124" },
    { cat: "The Companions", title: "Bilal ibn Rabah (may Allah be pleased with him)", body: "He held firm to tawhid under torture, was freed by Abu Bakr, became the Prophet's ﷺ muezzin, and was given glad tidings that the Prophet ﷺ heard his sandals in Paradise.", source: "Sahih al-Bukhari 3754, 1149; Sahih Muslim 2458" },
    { cat: "Islamic Civilization", title: "Bayt al-Hikmah in Baghdad", body: "An Abbasid scholarly institution that brought together translation and research in medicine, astronomy and mathematics, carrying the sciences of Greece, Persia and India into Arabic and then to the world.", source: "Tarikh Baghdad; studies of Islamic civilization" },
    { cat: "Major Events", title: "The Battle of Badr", body: "It took place in Ramadan of 2 AH. The Muslims prevailed despite their small number, and Allah called it the Day of the Criterion.", source: "Surah Al-Anfal 41; Sirat Ibn Hisham" },
    { cat: "Discoveries & Achievements", title: "Al-Khwarizmi and Algebra", body: "Muhammad ibn Musa al-Khwarizmi laid the foundations of algebra in his book 'Al-Kitab al-Mukhtasar fi Hisab al-Jabr wa'l-Muqabala', and the word 'algorithm' comes from his name.", source: "Kitab al-Jabr wa'l-Muqabala" }
  ],
  books: [
    {
      "id": "arbain",
      "shelf": "hadith",
      "url": "https://shamela.ws/book/12836",
      "paid": false,
      "search": "الأربعون النووية الإمام النووي the forty hadith imam al-nawawi",
      "title": "The Forty Hadith",
      "author": "Imam al-Nawawi",
      "level": "Beginner",
      "why": "Forty-two hadith that gather the great foundations of the religion — an ideal doorway into Islam from its source.",
      "who": "Every beginner who wants a solid foundation in a short time.",
      "plan": "One hadith a day with its meaning for 42 days, or six a week for seven weeks.",
      "picks": "The hadith of intention, the hadith of Jibril, the hadith of the clear lawful",
      "question": "Which hadith changed how you see your daily deeds?"
    },
    {
      "id": "riyad",
      "shelf": "hadith",
      "url": "https://shamela.ws/book/2348",
      "paid": false,
      "search": "رياض الصالحين الإمام النووي riyad as-salihin (gardens of the righteous) imam al-nawawi",
      "title": "Riyad as-Salihin (Gardens of the Righteous)",
      "author": "Imam al-Nawawi",
      "level": "Beginner",
      "why": "Selections from the Qur'an and authentic hadith on character, worship and dealings — a daily companion for heart and conduct.",
      "who": "Anyone wanting a beneficial daily reading, alone or with family.",
      "plan": "One chapter every two days, or five hadith a day to finish in about a year.",
      "picks": "Sincerity, patience, truthfulness",
      "question": "What one trait will you work on this week?"
    },
    {
      "id": "adhkar",
      "shelf": "hadith",
      "url": "https://shamela.ws/book/1956",
      "paid": false,
      "search": "الأذكار الإمام النووي al-adhkar (remembrances) imam al-nawawi",
      "title": "Al-Adhkar (Remembrances)",
      "author": "Imam al-Nawawi",
      "level": "Beginner",
      "why": "Your practical guide to the remembrances of day and night, prayer, travel and occasions, with hadith gradings noted.",
      "who": "Anyone who wants their whole day lived with sourced remembrance.",
      "plan": "Start with morning and evening adhkar for a week, then add one chapter weekly.",
      "picks": "Morning/evening adhkar, prayer adhkar, sleep adhkar",
      "question": "Which remembrance will you commit to from tomorrow?"
    },
    {
      "id": "bukhari",
      "shelf": "hadith",
      "url": "https://shamela.ws/book/1376",
      "paid": false,
      "search": "صحيح البخاري (مختارات) الإمام البخاري sahih al-bukhari (selections) imam al-bukhari",
      "title": "Sahih al-Bukhari (Selections)",
      "author": "Imam al-Bukhari",
      "level": "Intermediate",
      "why": "The most authentic hadith collection, arranged by chapters of law, biography and character. We read it in selections, not all at once.",
      "who": "Students of knowledge and anyone returning to the first source after the Qur'an.",
      "plan": "One short book a month, or ten hadith a week from a single chapter.",
      "picks": "Revelation, Knowledge, Heart-softeners (al-Riqaq)",
      "question": "Which chapter would you start with, and why?"
    },
    {
      "id": "muslim",
      "shelf": "hadith",
      "url": "https://shamela.ws/book/711",
      "paid": false,
      "search": "صحيح مسلم (مختارات) الإمام مسلم بن الحجاج sahih muslim (selections) imam muslim ibn al-hajjaj",
      "title": "Sahih Muslim (Selections)",
      "author": "Imam Muslim ibn al-Hajjaj",
      "level": "Intermediate",
      "why": "The second of the two Sahihs, distinguished by gathering all routes of a hadith in one place, easing understanding and comparison.",
      "who": "Readers of Bukhari selections who want to expand with a different method.",
      "plan": "Compare one chapter across both Sahihs monthly, or ten hadith a week.",
      "picks": "Faith, Prayer, Virtue and Ties of Kinship",
      "question": "What is the benefit of gathering a hadith's routes in one place?"
    },
    {
      "id": "shamail",
      "shelf": "seerah",
      "url": "https://shamela.ws/book/23647",
      "paid": false,
      "search": "الشمائل المحمدية الإمام الترمذي al-shama'il al-muhammadiyyah imam al-tirmidhi",
      "title": "Al-Shama'il al-Muhammadiyyah",
      "author": "Imam al-Tirmidhi",
      "level": "Beginner",
      "why": "The Prophet's ﷺ appearance, character and daily habits in 56 chapters — a book that grows love and emulation.",
      "who": "Anyone who wants to know the Prophet ﷺ closely and follow him daily.",
      "plan": "One chapter a day; you finish in under two months.",
      "picks": "His appearance, his humility, his worship",
      "question": "Which Prophetic habit will you adopt this week?"
    },
    {
      "id": "sira-ibn-hisham",
      "shelf": "seerah",
      "url": "https://shamela.ws/book/23833",
      "paid": false,
      "search": "سيرة ابن هشام ابن هشام sirat ibn hisham ibn hisham",
      "title": "Sirat Ibn Hisham",
      "author": "Ibn Hisham",
      "level": "Intermediate",
      "why": "The most famous and foundational seerah, from the mission to the Prophet's ﷺ passing, refined from Ibn Ishaq's work.",
      "who": "Anyone who wants the full seerah story from its first classical source.",
      "plan": "One stage a week: Makkah, the Hijrah, Madinah, the expeditions, the Conquest.",
      "picks": "The Hijrah, Badr, the Treaty of al-Hudaybiyyah",
      "question": "Which moment in the seerah is a lesson for our time?"
    },
    {
      "id": "qasas",
      "shelf": "seerah",
      "url": "https://shamela.ws/book/932",
      "paid": false,
      "search": "قصص الأنبياء ابن كثير stories of the prophets ibn kathir",
      "title": "Stories of the Prophets",
      "author": "Ibn Kathir",
      "level": "Beginner",
      "why": "The stories of the prophets, peace be upon them, from Adam to Jesus, gathering the verses and critiquing reports with a hadith scholar's method.",
      "who": "Families and lovers of Qur'anic stories, sourced.",
      "plan": "One prophet a week; discuss the lesson with your family.",
      "picks": "Ibrahim, Yusuf, Musa (peace be upon them)",
      "question": "What one lesson from a prophet's story will you apply today?"
    },
    {
      "id": "siyar",
      "shelf": "history",
      "url": "https://shamela.ws/book/10906",
      "paid": false,
      "search": "سير أعلام النبلاء (مختارات الصحابة) الإمام الذهبي siyar a'lam al-nubala (companions selections) imam al-dhahabi",
      "title": "Siyar A'lam al-Nubala (Companions Selections)",
      "author": "Imam al-Dhahabi",
      "level": "Intermediate",
      "why": "An encyclopedia of biographies from the Companions to the author's age. We read selected Companion biographies.",
      "who": "Lovers of the Companions' stories who want them from a trusted biographical source.",
      "plan": "One Companion's biography a week; note one trait to learn.",
      "picks": "Salman, Bilal, the Rightly Guided Caliphs",
      "question": "Which Companion's trait do you wish to gain?"
    },
    {
      "id": "bidaya",
      "shelf": "history",
      "url": "https://shamela.ws/book/23708",
      "paid": false,
      "search": "البداية والنهاية (مختارات) ابن كثير al-bidayah wa'l-nihayah (selections) ibn kathir",
      "title": "Al-Bidayah wa'l-Nihayah (Selections)",
      "author": "Ibn Kathir",
      "level": "Advanced",
      "why": "A comprehensive history from creation to the author's age, covering the seerah, the caliphs and the early centuries.",
      "who": "Serious readers of Islamic history seeking the big picture.",
      "plan": "One year or major event a week from early-Islam selections.",
      "picks": "The seerah, the Rightly Guided Caliphs, the conquest of al-Sham and Egypt",
      "question": "Which historical event changed the ummah's course, in your view?"
    },
    {
      "id": "salman-book",
      "shelf": "noor",
      "url": "https://ko-fi.com/s/d85278d41f",
      "paid": true,
      "search": "كتاب سلمان الفارسي نور الأولين the salman al-farsi book noor al-awwaleen",
      "title": "The Salman al-Farsi Book",
      "author": "Noor al-Awwaleen",
      "level": "Beginner",
      "why": "Salman's full story (may Allah be pleased with him) in sourced chapters with practical lessons and family questions, by Noor al-Awwaleen (17 pages, $5).",
      "who": "Followers of the Salman series who want the full story in hand.",
      "plan": "Read it in two sittings; discuss the family questions at each chapter's end.",
      "picks": "His journey between teachers, the signs of prophethood, three hundred palms",
      "question": "What was the hardest decision Salman made on his journey?"
    },
    {
      "id": "bilal-book",
      "shelf": "noor",
      "url": "https://ko-fi.com/s/113f4e5ae4",
      "paid": true,
      "search": "كتاب بلال بن رباح نور الأولين the bilal ibn rabah book noor al-awwaleen",
      "title": "The Bilal ibn Rabah Book",
      "author": "Noor al-Awwaleen",
      "level": "Beginner",
      "why": "Bilal's full story (may Allah be pleased with him) in sourced chapters with practical lessons and family questions, by Noor al-Awwaleen (18 pages, $5).",
      "who": "Followers of the Bilal series who want the full story in hand.",
      "plan": "Read it in two sittings; discuss the family questions at each chapter's end.",
      "picks": "Ahadun Ahad, freedom, the first adhan",
      "question": "What did Bilal teach you about steadfastness?"
    }
  ],
  demoLeaders: []
};

// ---------- ATHAR usefulness pack 2026-12-14 ----------
// Daily benefits, verified claims, 7-day path, reel landings.
// Sources: book name only unless the number is certain. Original meanings/actions.
window.ATHAR_DATA.benefits = [
  { text: "إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى", source: "صحيح البخاري 1؛ صحيح مسلم 1907", meaning: "قيمة عملك عند الله تبدأ من نيتك قبل صورته.", action: "قبل أول عمل اليوم، سمِّ نيتك في قلبك: لمن ولماذا؟" },
  { text: "لا يؤمن أحدكم حتى يحب لأخيه ما يحب لنفسه", source: "صحيح البخاري 13؛ صحيح مسلم 45", meaning: "كمال الإيمان أن تتمنى الخير لغيرك كما تتمناه لنفسك.", action: "ادعُ اليوم لشخص بخير تتمناه لنفسك، أو شاركه فرصة نافعة." },
  { text: "الدين النصيحة", source: "صحيح مسلم 55", meaning: "الدين إخلاص وصدق ونصح لله ولكتابه وللناس.", action: "قدّم نصيحة صادقة بلطف لشخص واحد اليوم، أو اقبل نصيحة دون دفاع." },
  { text: "الحلال بيّن والحرام بيّن، وبينهما أمور مشتبهات", source: "صحيح البخاري 52؛ صحيح مسلم 1599", meaning: "من ترك الشبهات حفظ دينه وعرضه وقلبه.", action: "اترك اليوم شيئًا واحدًا تشك في حلّه، ولو كان صغيرًا." },
  { text: "من كان يؤمن بالله واليوم الآخر فليقل خيرًا أو ليصمت", source: "صحيح البخاري؛ صحيح مسلم", meaning: "كلامك إما بناء أو صمت يحفظك.", action: "قبل أن ترد على رسالة مستفزة، انتظر دقيقة واختر كلمة طيبة أو الصمت." },
  { text: "من حسن إسلام المرء تركه ما لا يعنيه", source: "سنن الترمذي", meaning: "ترك الفضول علامة حسن الإسلام وراحة القلب.", action: "أغلق اليوم باب فضول واحد: خبر أو حساب لا ينفعك." },
  { text: "ليس الشديد بالصرعة، إنما الشديد الذي يملك نفسه عند الغضب", source: "صحيح البخاري؛ صحيح مسلم", meaning: "القوة الحقيقية ضبط النفس وقت الغضب.", action: "إذا غضبت اليوم: اسكت، غيّر مكانك، وتوضأ إن استطعت." },
  { text: "يسّروا ولا تعسّروا، وبشّروا ولا تنفّروا", source: "صحيح البخاري 69؛ صحيح مسلم 1733", meaning: "الدعوة والتعليم والقيادة بالتيسير والبشارة.", action: "بسّط اليوم مهمة على شخص، وابدأ معه بكلمة تشجيع." },
  { text: "الطهور شطر الإيمان، والحمد لله تملأ الميزان", source: "صحيح مسلم 223", meaning: "الطهارة والحمد والصلاة والصدقة والصبر نور وبرهان.", action: "جدّد وضوءك اليوم وقل الحمد لله بتدبر مرة واحدة على الأقل." },
  { text: "إن الدين يسر، ولن يشاد الدين أحد إلا غلبه", source: "صحيح البخاري 39", meaning: "الاستمرار المعتدل خير من الحماس المنقطع.", action: "اختر عبادة صغيرة تستطيع الدوام عليها، وابدأها اليوم." },
  { text: "من سلك طريقًا يلتمس فيه علمًا سهّل الله له به طريقًا إلى الجنة", source: "صحيح مسلم 2699", meaning: "طلب العلم طريق ميسّر إلى الجنة.", action: "اقرأ أو اسمع درسًا موثقًا 10 دقائق اليوم ودوّن فائدة واحدة." },
  { text: "كن في الدنيا كأنك غريب أو عابر سبيل", source: "صحيح البخاري", meaning: "الدنيا محطة عبور، فلا تجعلها كل همك.", action: "راجع اليوم شيئًا تتشبث به: هل ينفعك في آخرتك؟ خفف منه خطوة." },
  { text: "احفظ الله يحفظك، احفظ الله تجده تجاهك", source: "سنن الترمذي 2516", meaning: "من حفظ حدود الله حفظه الله في دينه ودنياه.", action: "احفظ اليوم حدًا واحدًا: صلاة في وقتها، أو نظر، أو لسان." },
  { text: "خيركم من تعلّم القرآن وعلّمه", source: "صحيح البخاري 5027", meaning: "أفضل الناس من جمع بين تعلم القرآن وتعليمه.", action: "اقرأ صفحة من القرآن اليوم وعلّم آية أو معناها لشخص." },
  { text: "أحب الأعمال إلى الله أدومها وإن قلّ", source: "صحيح البخاري؛ صحيح مسلم", meaning: "القليل الدائم أحب من الكثير المنقطع.", action: "ثبّت عملًا صغيرًا يوميًا: ركعتين، صفحة، أو ذكرًا بعدد ثابت." },
  { text: "تبسّمك في وجه أخيك صدقة", source: "سنن الترمذي", meaning: "أبواب الصدقة واسعة، ومنها البشاشة.", action: "ابتسم اليوم في وجه ثلاثة أشخاص وسلّم عليهم." },
  { text: "إماطة الأذى عن الطريق صدقة", source: "صحيح البخاري؛ صحيح مسلم", meaning: "إزالة ما يؤذي الناس عبادة وصدقة.", action: "أزل اليوم أذى من طريق أو مكان عام، أو نظّف موضعًا مشتركًا." },
  { text: "سبعة يظلهم الله في ظله يوم لا ظل إلا ظله", source: "صحيح البخاري 660؛ صحيح مسلم 1031", meaning: "منهم شاب نشأ في عبادة الله، ورجل قلبه معلق بالمساجد، ومتصدق أخفى صدقته.", action: "تصدق اليوم بشيء صغير سرًا لا يعلمه إلا الله." },
  { text: "الرجل على دين خليله، فلينظر أحدكم من يخالل", source: "سنن أبي داود؛ سنن الترمذي", meaning: "الصحبة تصنع الدين والخلق دون أن تشعر.", action: "تواصل اليوم مع صديق صالح، وقلل وقت صحبة تجرّك للغفلة." },
  { text: "اتق الله حيثما كنت، وأتبع السيئة الحسنة تمحها، وخالق الناس بخلق حسن", source: "سنن الترمذي", meaning: "تقوى في السر والعلن، وتوبة عملية، وخلق حسن.", action: "إذا أخطأت اليوم فأتبع الخطأ فورًا بحسنة: استغفار أو صدقة أو اعتذار." },
  { text: "إن من أحبكم إليّ وأقربكم مني مجلسًا يوم القيامة أحاسنكم أخلاقًا", source: "سنن الترمذي", meaning: "حسن الخلق طريق القرب من النبي ﷺ يوم القيامة.", action: "اختر خلقًا واحدًا اليوم: لين كلام، أو وفاء بوعد، أو كظم غيظ." },
  { text: "لا تحاسدوا ولا تناجشوا ولا تباغضوا ولا تدابروا، وكونوا عباد الله إخوانًا", source: "صحيح مسلم", meaning: "الأخوة تُحفظ بترك الحسد والبغضاء والقطيعة.", action: "صِل اليوم شخصًا بينك وبينه جفاء برسالة طيبة قصيرة." },
  { text: "المسلم أخو المسلم: لا يظلمه ولا يسلمه", source: "صحيح البخاري؛ صحيح مسلم", meaning: "من فرّج عن مسلم كربة فرّج الله عنه كربة من كرب يوم القيامة.", action: "فرّج اليوم كربة صغيرة عن شخص: قضاء حاجة أو كلمة تثبيت." },
  { text: "اقرؤوا القرآن فإنه يأتي يوم القيامة شفيعًا لأصحابه", source: "صحيح مسلم 804", meaning: "القرآن صاحب وشفيع لمن صاحبه في الدنيا.", action: "اقرأ اليوم ما تيسر من القرآن ولو خمس آيات بتدبر." },
  { text: "كلمتان خفيفتان على اللسان، ثقيلتان في الميزان: سبحان الله وبحمده، سبحان الله العظيم", source: "صحيح البخاري 6406؛ صحيح مسلم 2694", meaning: "ذكر يسير وأجر عظيم.", action: "قلها اليوم مئة مرة في طريقك أو عملك." },
  { text: "والله إني لأستغفر الله وأتوب إليه في اليوم أكثر من سبعين مرة", source: "صحيح البخاري", meaning: "الاستغفار عادة النبي ﷺ اليومية رغم عصمته.", action: "استغفر اليوم سبعين مرة على الأقل، موزعة على يومك." },
  { text: "لا حول ولا قوة إلا بالله كنز من كنوز الجنة", source: "صحيح البخاري؛ صحيح مسلم", meaning: "تفويض الأمر لله كنز لا يفنى.", action: "عند كل همّ اليوم قلها بيقين، ثم خذ بسبب واحد عملي." },
  { text: "إن الله رفيق يحب الرفق في الأمر كله", source: "صحيح البخاري؛ صحيح مسلم", meaning: "الرفق زينة كل أمر وسبب البركة فيه.", action: "عالج اليوم موقفًا مزعجًا برفق بدل الشدة، ولاحظ الفرق." },
  { text: "الحياء شعبة من الإيمان", source: "صحيح البخاري 9؛ صحيح مسلم 35", meaning: "الحياء خلق يحفظ صاحبه من القبيح.", action: "اترك اليوم فعلًا تستحي أن يراك الله عليه، ولو في خلوتك." },
  { text: "من غدا إلى المسجد أو راح أعدّ الله له في الجنة نزلًا كلما غدا أو راح", source: "صحيح البخاري؛ صحيح مسلم", meaning: "خطواتك إلى المسجد ضيافة معدة في الجنة.", action: "صلِّ اليوم فرضًا واحدًا على الأقل في المسجد إن استطعت." }
];
window.ATHAR_DATA_EN.benefits = [
  { text: "Actions are but by intentions, and every person shall have only that which he intended.", source: "Sahih al-Bukhari 1; Sahih Muslim 1907", meaning: "The value of your deed begins with your intention, before its outward form.", action: "Before your first task today, name your intention in your heart: for whom, and why?" },
  { text: "None of you truly believes until he loves for his brother what he loves for himself.", source: "Sahih al-Bukhari 13; Sahih Muslim 45", meaning: "Complete faith wishes good for others as you wish it for yourself.", action: "Pray today for someone to receive a good you wish for yourself, or share a useful opportunity." },
  { text: "Religion is sincere advice.", source: "Sahih Muslim 55", meaning: "Religion is sincerity and honest counsel toward Allah, His Book, and people.", action: "Give one sincere, gentle piece of advice today — or accept one without defending yourself." },
  { text: "The lawful is clear and the unlawful is clear, and between them are doubtful matters.", source: "Sahih al-Bukhari 52; Sahih Muslim 1599", meaning: "Whoever avoids doubtful matters protects his religion, honour and heart.", action: "Leave one doubtful thing today, even if it seems small." },
  { text: "Whoever believes in Allah and the Last Day, let him speak good or remain silent.", source: "Sahih al-Bukhari; Sahih Muslim", meaning: "Your words either build, or your silence protects you.", action: "Before replying to a provocative message, wait a minute and choose a kind word or silence." },
  { text: "Part of the excellence of a person's Islam is leaving what does not concern him.", source: "Sunan al-Tirmidhi", meaning: "Leaving idle curiosity is a sign of sound Islam and a rested heart.", action: "Close one door of curiosity today: a feed or account that does not benefit you." },
  { text: "The strong is not the one who wrestles others down; the strong is the one who controls himself in anger.", source: "Sahih al-Bukhari; Sahih Muslim", meaning: "Real strength is self-control at the moment of anger.", action: "If you get angry today: stay silent, change your place, and make wudu if you can." },
  { text: "Make things easy and do not make them difficult; give glad tidings and do not repel people.", source: "Sahih al-Bukhari 69; Sahih Muslim 1733", meaning: "Teaching, calling and leading are done with ease and encouragement.", action: "Simplify a task for someone today, and start with a word of encouragement." },
  { text: "Purity is half of faith, and Alhamdulillah fills the scale.", source: "Sahih Muslim 223", meaning: "Purity, praise, prayer, charity and patience are light and proof.", action: "Renew your wudu today and say Alhamdulillah with reflection at least once." },
  { text: "Religion is ease, and no one overburdens himself in religion except that it overwhelms him.", source: "Sahih al-Bukhari 39", meaning: "Steady moderation beats bursts of enthusiasm that stop.", action: "Choose a small act of worship you can keep up, and start it today." },
  { text: "Whoever travels a path seeking knowledge, Allah makes easy for him a path to Paradise.", source: "Sahih Muslim 2699", meaning: "Seeking knowledge is a path made easy toward Paradise.", action: "Read or listen to a sourced lesson for 10 minutes today and note one benefit." },
  { text: "Be in this world as if you were a stranger or a traveller on a road.", source: "Sahih al-Bukhari", meaning: "This world is a passing stop; do not make it your whole concern.", action: "Review one thing you cling to today: does it help your Hereafter? Loosen it one step." },
  { text: "Guard Allah and He will guard you; guard Allah and you will find Him before you.", source: "Sunan al-Tirmidhi 2516", meaning: "Whoever guards Allah's limits, Allah guards him in religion and world.", action: "Guard one limit today: a prayer on time, your gaze, or your tongue." },
  { text: "The best of you are those who learn the Qur'an and teach it.", source: "Sahih al-Bukhari 5027", meaning: "The best people combine learning the Qur'an with teaching it.", action: "Read a page of Qur'an today and teach a verse or its meaning to someone." },
  { text: "The most beloved deeds to Allah are the most consistent, even if small.", source: "Sahih al-Bukhari; Sahih Muslim", meaning: "Small and constant beats large and interrupted.", action: "Fix a small daily deed: two rak'ahs, a page, or a set count of dhikr." },
  { text: "Your smile in your brother's face is charity.", source: "Sunan al-Tirmidhi", meaning: "The doors of charity are wide, and cheerfulness is one of them.", action: "Smile at three people today and greet them with salam." },
  { text: "Removing something harmful from the road is charity.", source: "Sahih al-Bukhari; Sahih Muslim", meaning: "Removing what harms people is worship and charity.", action: "Remove a hazard from a path or shared place today, or tidy a shared spot." },
  { text: "Seven will be shaded by Allah on the Day when there is no shade but His.", source: "Sahih al-Bukhari 660; Sahih Muslim 1031", meaning: "Among them: a youth raised in worship, a heart attached to mosques, and one who hides his charity.", action: "Give a small charity in secret today, known to Allah alone." },
  { text: "A man follows the religion of his close friend, so let each of you look at whom he befriends.", source: "Sunan Abi Dawud; Sunan al-Tirmidhi", meaning: "Company shapes religion and character without you noticing.", action: "Reach out to a righteous friend today, and reduce time with company that pulls you to heedlessness." },
  { text: "Fear Allah wherever you are, follow a bad deed with a good one to erase it, and treat people with good character.", source: "Sunan al-Tirmidhi", meaning: "God-consciousness in private and public, practical repentance, and good character.", action: "If you slip today, follow it at once with a good deed: istighfar, charity, or an apology." },
  { text: "Among the most beloved of you to me and closest to me on the Day of Resurrection are the best of you in character.", source: "Sunan al-Tirmidhi", meaning: "Good character is a path to closeness to the Prophet ﷺ on that Day.", action: "Pick one trait today: gentle speech, keeping a promise, or swallowing anger." },
  { text: "Do not envy one another, do not hate one another, do not turn away from one another; be, O servants of Allah, brothers.", source: "Sahih Muslim", meaning: "Brotherhood is kept by leaving envy, hatred and cutting ties.", action: "Reconnect today with someone you have drifted from, with a short kind message." },
  { text: "A Muslim is the brother of a Muslim: he does not wrong him nor abandon him.", source: "Sahih al-Bukhari; Sahih Muslim", meaning: "Whoever relieves a Muslim's hardship, Allah relieves one of his hardships on the Day of Resurrection.", action: "Relieve a small hardship for someone today: run an errand or offer steadying words." },
  { text: "Read the Qur'an, for it will come on the Day of Resurrection as an intercessor for its companions.", source: "Sahih Muslim 804", meaning: "The Qur'an is a companion and intercessor for whoever keeps its company.", action: "Read what is easy of the Qur'an today, even five verses with reflection." },
  { text: "Two words light on the tongue, heavy in the scale: Subhanallahi wa bihamdih, Subhanallahil-Azim.", source: "Sahih al-Bukhari 6406; Sahih Muslim 2694", meaning: "An easy remembrance with a great reward.", action: "Say them one hundred times today, on your way or at work." },
  { text: "By Allah, I seek Allah's forgiveness and repent to Him more than seventy times a day.", source: "Sahih al-Bukhari", meaning: "Seeking forgiveness was the Prophet's ﷺ daily habit, despite his protection from sin.", action: "Say astaghfirullah at least seventy times today, spread through your day." },
  { text: "La hawla wa la quwwata illa billah is a treasure from the treasures of Paradise.", source: "Sahih al-Bukhari; Sahih Muslim", meaning: "Entrusting your affair to Allah is a treasure that never runs out.", action: "With every worry today, say it with certainty, then take one practical step." },
  { text: "Allah is Gentle and loves gentleness in all matters.", source: "Sahih al-Bukhari; Sahih Muslim", meaning: "Gentleness adorns every matter and brings blessing to it.", action: "Handle an annoying situation gently today instead of harshly, and notice the difference." },
  { text: "Modesty is a branch of faith.", source: "Sahih al-Bukhari 9; Sahih Muslim 35", meaning: "Modesty is a trait that guards its owner from ugliness.", action: "Leave one act today that you would be ashamed for Allah to see, even in private." },
  { text: "Whoever goes to the mosque morning or evening, Allah prepares for him a place in Paradise each time.", source: "Sahih al-Bukhari; Sahih Muslim", meaning: "Your steps to the mosque are hospitality prepared in Paradise.", action: "Pray at least one obligatory prayer in the mosque today if you can." }
];
window.ATHAR_DATA.claims = [
  { id: "ali-bed", verdict: "true", claim: "نام علي بن أبي طالب رضي الله عنه في فراش النبي ﷺ ليلة الهجرة ليرد الأمانات", explain: "ثابت في كتب السيرة: بات علي رضي الله عنه في فراش النبي ﷺ وتغطى ببرده، وبقي بمكة ليرد الأمانات إلى أهلها.", source: "سيرة ابن هشام؛ مسند أحمد", keys: "علي فراش الهجرة الأمانات نام ali bed hijrah trusts" },
  { id: "bilal-muezzin", verdict: "true", claim: "بلال بن رباح رضي الله عنه أول مؤذن في الإسلام", explain: "صحيح: رأى عبد الله بن زيد الأذان في المنام، فأمر النبي ﷺ أن يُلقى على بلال لأنه أندى صوتًا، فكان مؤذنه بالمدينة.", source: "سنن أبي داود 499؛ سنن الترمذي 189", keys: "بلال أول مؤذن الأذان bilal first muezzin adhan" },
  { id: "salman-trench", verdict: "true", claim: "سلمان الفارسي رضي الله عنه صاحب فكرة حفر الخندق", explain: "مشهور ثابت في كتب السيرة: أشار سلمان بحفر الخندق حول المدينة كما كانت تصنع فارس، فأخذ النبي ﷺ برأيه في غزوة الأحزاب.", source: "سيرة ابن هشام", keys: "سلمان الخندق فكرة الأحزاب salman trench khandaq idea" },
  { id: "abu-bakr-bilal", verdict: "true", claim: "أبو بكر الصديق رضي الله عنه اشترى بلالًا وأعتقه", explain: "صحيح: قال عمر رضي الله عنه: أبو بكر سيدنا وأعتق سيدنا، يعني بلالًا.", source: "صحيح البخاري 3754", keys: "أبو بكر أعتق بلال اشترى سيدنا abu bakr freed bilal" },
  { id: "hamza-wahshi", verdict: "true", claim: "حمزة بن عبد المطلب رضي الله عنه قتله وحشي في غزوة أحد", explain: "صحيح: روى وحشي نفسه قصته مفصلة، وكان ذلك قبل إسلامه، ثم أسلم بعد فتح مكة.", source: "صحيح البخاري 4072", keys: "حمزة وحشي أحد قتل hamza wahshi uhud killed" },
  { id: "uthman-quran", verdict: "true", claim: "عثمان بن عفان رضي الله عنه جمع الناس على مصحف واحد", explain: "صحيح: جمع عثمان رضي الله عنه القرآن في مصاحف أرسلها إلى الأمصار بعد اختلاف الناس في القراءة، فسمي جامع القرآن.", source: "صحيح البخاري 4987", keys: "عثمان جمع القرآن المصحف uthman compiled quran mushaf" },
  { id: "zayd-quran", verdict: "true", claim: "زيد بن حارثة رضي الله عنه الصحابي الوحيد المذكور باسمه في القرآن", explain: "صحيح: ذُكر زيد باسمه في سورة الأحزاب، ولم يُذكر صحابي آخر باسمه الصريح في القرآن.", source: "سورة الأحزاب 37", keys: "زيد بن حارثة اسمه القرآن وحيد zayd harithah named quran" },
  { id: "salman-origin", verdict: "true", claim: "سلمان الفارسي رضي الله عنه من أصبهان في فارس", explain: "صحيح: روى سلمان قصته بنفسه، وكان من قرية جيّ بأصبهان، وكان أبوه دهقانها.", source: "مسند أحمد 23737؛ صحيح ابن حبان 7124", keys: "سلمان أصبهان فارس جي salman isfahan persia origin" },
  { id: "abu-hurayrah-most", verdict: "true", claim: "أبو هريرة رضي الله عنه أكثر الصحابة رواية للحديث", explain: "صحيح عند أهل الحديث: عدّ العلماء مروياته فكانت أكثر من خمسة آلاف حديث، لملازمته النبي ﷺ ودعائه له بالحفظ.", source: "صحيح البخاري 119؛ إحصاءات المحدثين", keys: "أبو هريرة أكثر رواية حديث abu hurayrah most hadith narrated" },
  { id: "ammar-prophecy", verdict: "true", claim: "قال النبي ﷺ لعمار بن ياسر رضي الله عنه: تقتلك الفئة الباغية", explain: "صحيح متواتر المعنى عند المحدثين، وقُتل عمار رضي الله عنه في صفين.", source: "صحيح مسلم 2916", keys: "عمار الفئة الباغية تقتلك ammar baghiyah killed group" },
  { id: "khalid-sword", verdict: "true", claim: "خالد بن الوليد رضي الله عنه لُقّب بسيف الله المسلول", explain: "صحيح: قال النبي ﷺ يوم مؤتة إن الراية أخذها سيف من سيوف الله حتى فتح الله عليهم، وكان خالدًا.", source: "صحيح البخاري", keys: "خالد سيف الله المسلول لقب khalid sword allah title" },
  { id: "asma-belts", verdict: "true", claim: "أسماء بنت أبي بكر رضي الله عنها لُقبت بذات النطاقين", explain: "صحيح: شقّت نطاقها نصفين لتربط به طعام النبي ﷺ وأبيها وسقاءهما ليلة الهجرة.", source: "صحيح البخاري", keys: "أسماء ذات النطاقين نطاق asma dhat nitaqayn belts" },
  { id: "khalid-undefeated", verdict: "disputed", claim: "خالد بن الوليد رضي الله عنه لم يُهزم في معركة قط", explain: "تعميم مختلف فيه: لم يُهزم وهو قائد بعد إسلامه في المشهور، لكنه كان في جيش المشركين يوم أحد، وانحاز بالمسلمين يوم مؤتة إنقاذًا لهم. فالصياغة الدقيقة: لم يُهزم قائدًا للمسلمين.", source: "سيرة ابن هشام؛ سير أعلام النبلاء", keys: "خالد لم يهزم قط معركة khalid never lost battle undefeated" },
  { id: "salman-minna", verdict: "disputed", claim: "قال النبي ﷺ: سلمان منا أهل البيت", explain: "مختلف في إسناده: رواه الحاكم وغيره، وضعّفه جمع من المحدثين، وإن كان معناه في فضل سلمان ومكانته ثابتًا من وجوه أخرى.", source: "المستدرك للحاكم؛ كلام المحدثين في إسناده", keys: "سلمان منا أهل البيت salman from us ahl bayt" },
  { id: "umar-keys", verdict: "disputed", claim: "عمر بن الخطاب رضي الله عنه تسلّم مفاتيح القدس بنفسه من البطريرك", explain: "أصل الفتح والعهدة العمرية ثابت مشهور، أما تفاصيل تسليم المفاتيح والقصة بصورتها المتداولة ففيها روايات متأخرة مختلفة، فتُروى بحذر.", source: "تاريخ الطبري؛ كتب الفتوح", keys: "عمر مفاتيح القدس البطريرك عهدة umar keys jerusalem patriarch" },
  { id: "bilal-adhan-sham", verdict: "unproven", claim: "أذّن بلال رضي الله عنه مرة واحدة بعد وفاة النبي ﷺ في الشام فبكى الناس", explain: "غير ثابت بإسناد صحيح: القصة مشهورة في كتب التراجم المتأخرة، ولم تثبت بسند يصح عند المحدثين.", source: "سير أعلام النبلاء؛ نقد المحدثين للقصة", keys: "بلال أذن الشام بعد وفاة النبي بكى bilal adhan sham after prophet death cried" },
  { id: "salman-age", verdict: "unproven", claim: "عاش سلمان الفارسي رضي الله عنه 350 سنة", explain: "غير ثابت: لا دليل صحيح على هذا العمر، والمشهور أنه توفي في خلافة عثمان رضي الله عنه، وسنّه عند وفاته غير مقطوع به.", source: "سير أعلام النبلاء للذهبي", keys: "سلمان عاش 350 سنة عمر salman lived 350 years age" },
  { id: "khalid-poison", verdict: "unproven", claim: "شرب خالد بن الوليد رضي الله عنه السم فلم يضره", explain: "غير ثابت بإسناد صحيح: رواياته في كتب التاريخ بأسانيد ضعيفة، فلا تُنسب إلى خالد رضي الله عنه على وجه الجزم.", source: "كتب التاريخ؛ نقد الأسانيد", keys: "خالد شرب السم لم يضره khalid drank poison harmed" }
];
window.ATHAR_DATA_EN.claims = [
  { id: "ali-bed", verdict: "true", claim: "Ali ibn Abi Talib (may Allah be pleased with him) slept in the Prophet's ﷺ bed on the night of the Hijrah to return the trusts", explain: "Established in the seerah books: Ali slept in the Prophet's ﷺ bed covered with his cloak, and stayed in Makkah to return people's trusts to them.", source: "Sirat Ibn Hisham; Musnad Ahmad", keys: "علي فراش الهجرة الأمانات نام ali bed hijrah trusts" },
  { id: "bilal-muezzin", verdict: "true", claim: "Bilal ibn Rabah (may Allah be pleased with him) was the first muezzin in Islam", explain: "True: Abdullah ibn Zayd saw the adhan in a dream, and the Prophet ﷺ ordered it taught to Bilal for his stronger voice; he became his muezzin in Madinah.", source: "Sunan Abi Dawud 499; Sunan al-Tirmidhi 189", keys: "بلال أول مؤذن الأذان bilal first muezzin adhan" },
  { id: "salman-trench", verdict: "true", claim: "Salman al-Farsi (may Allah be pleased with him) suggested digging the trench", explain: "Well-established in the seerah: Salman advised digging a trench around Madinah as the Persians did, and the Prophet ﷺ took his advice at al-Ahzab.", source: "Sirat Ibn Hisham", keys: "سلمان الخندق فكرة الأحزاب salman trench khandaq idea" },
  { id: "abu-bakr-bilal", verdict: "true", claim: "Abu Bakr as-Siddiq (may Allah be pleased with him) bought Bilal and set him free", explain: "True: Umar said, 'Abu Bakr is our master and he freed our master,' meaning Bilal.", source: "Sahih al-Bukhari 3754", keys: "أبو بكر أعتق بلال اشترى سيدنا abu bakr freed bilal" },
  { id: "hamza-wahshi", verdict: "true", claim: "Hamza ibn Abd al-Muttalib (may Allah be pleased with him) was killed by Wahshi at Uhud", explain: "True: Wahshi himself narrated the story in detail; it was before his Islam, and he later became Muslim after the conquest of Makkah.", source: "Sahih al-Bukhari 4072", keys: "حمزة وحشي أحد قتل hamza wahshi uhud killed" },
  { id: "uthman-quran", verdict: "true", claim: "Uthman ibn Affan (may Allah be pleased with him) united people upon one mushaf", explain: "True: Uthman compiled the Qur'an into copies sent to the provinces after people differed in recitation, and was called the Compiler of the Qur'an.", source: "Sahih al-Bukhari 4987", keys: "عثمان جمع القرآن المصحف uthman compiled quran mushaf" },
  { id: "zayd-quran", verdict: "true", claim: "Zayd ibn Harithah (may Allah be pleased with him) is the only Companion named in the Qur'an", explain: "True: Zayd is mentioned by name in Surah al-Ahzab, and no other Companion is named explicitly in the Qur'an.", source: "Qur'an, al-Ahzab 37", keys: "زيد بن حارثة اسمه القرآن وحيد zayd harithah named quran" },
  { id: "salman-origin", verdict: "true", claim: "Salman al-Farsi (may Allah be pleased with him) came from Isfahan in Persia", explain: "True: Salman narrated his own story; he was from the village of Jayy in Isfahan, and his father was its chief.", source: "Musnad Ahmad 23737; Sahih Ibn Hibban 7124", keys: "سلمان أصبهان فارس جي salman isfahan persia origin" },
  { id: "abu-hurayrah-most", verdict: "true", claim: "Abu Hurayrah (may Allah be pleased with him) narrated more hadith than any other Companion", explain: "True among hadith scholars: his narrations were counted at over five thousand, due to his constant company of the Prophet ﷺ and the Prophet's supplication for his memory.", source: "Sahih al-Bukhari 119; hadith scholars' counts", keys: "أبو هريرة أكثر رواية حديث abu hurayrah most hadith narrated" },
  { id: "ammar-prophecy", verdict: "true", claim: "The Prophet ﷺ told Ammar ibn Yasir: 'The transgressing group will kill you'", explain: "Authentic and widely transmitted among hadith scholars; Ammar was killed at Siffin.", source: "Sahih Muslim 2916", keys: "عمار الفئة الباغية تقتلك ammar baghiyah killed group" },
  { id: "khalid-sword", verdict: "true", claim: "Khalid ibn al-Walid (may Allah be pleased with him) was titled the Drawn Sword of Allah", explain: "True: at Mu'tah the Prophet ﷺ said the banner was taken by a sword among Allah's swords until Allah granted victory; that was Khalid.", source: "Sahih al-Bukhari", keys: "خالد سيف الله المسلول لقب khalid sword allah title" },
  { id: "asma-belts", verdict: "true", claim: "Asma bint Abi Bakr (may Allah be pleased with her) was nicknamed Dhat an-Nitaqayn (Lady of the Two Belts)", explain: "True: she tore her belt in two to tie the food and water-skin of the Prophet ﷺ and her father on the night of the Hijrah.", source: "Sahih al-Bukhari", keys: "أسماء ذات النطاقين نطاق asma dhat nitaqayn belts" },
  { id: "khalid-undefeated", verdict: "disputed", claim: "Khalid ibn al-Walid (may Allah be pleased with him) never lost a single battle", explain: "An overgeneralisation that is disputed: he was not defeated as a Muslim commander in the well-known record, but he fought with the polytheists at Uhud and withdrew the Muslims to safety at Mu'tah. The precise wording: never defeated while commanding the Muslims.", source: "Sirat Ibn Hisham; Siyar A'lam an-Nubala", keys: "خالد لم يهزم قط معركة khalid never lost battle undefeated" },
  { id: "salman-minna", verdict: "disputed", claim: "The Prophet ﷺ said: 'Salman is from us, the People of the House'", explain: "Its chain is disputed: narrated by al-Hakim and others, and weakened by a number of hadith scholars, though Salman's virtue and rank are established through other routes.", source: "Al-Mustadrak of al-Hakim; hadith scholars on its chain", keys: "سلمان منا أهل البيت salman from us ahl bayt" },
  { id: "umar-keys", verdict: "disputed", claim: "Umar ibn al-Khattab (may Allah be pleased with him) personally received the keys of Jerusalem from the Patriarch", explain: "The conquest and Umar's covenant are well established, but the details of the keys being handed over, as commonly told, come through later differing reports and should be narrated with caution.", source: "Tarikh at-Tabari; books of conquests", keys: "عمر مفاتيح القدس البطريرك عهدة umar keys jerusalem patriarch" },
  { id: "bilal-adhan-sham", verdict: "unproven", claim: "Bilal called the adhan once after the Prophet's ﷺ death in Sham and people wept", explain: "Not established with an authentic chain: the story is famous in later biographical books but does not stand with a sound isnad among hadith scholars.", source: "Siyar A'lam an-Nubala; hadith scholars' critique", keys: "بلال أذن الشام بعد وفاة النبي بكى bilal adhan sham after prophet death cried" },
  { id: "salman-age", verdict: "unproven", claim: "Salman al-Farsi (may Allah be pleased with him) lived 350 years", explain: "Not established: there is no sound evidence for this age. The well-known view is that he died during Uthman's caliphate, and his exact age is not certain.", source: "Siyar A'lam an-Nubala by al-Dhahabi", keys: "سلمان عاش 350 سنة عمر salman lived 350 years age" },
  { id: "khalid-poison", verdict: "unproven", claim: "Khalid ibn al-Walid (may Allah be pleased with him) drank poison and it did not harm him", explain: "Not established with an authentic chain: its reports in history books have weak chains, so it should not be attributed to Khalid with certainty.", source: "History books; chain criticism", keys: "خالد شرب السم لم يضره khalid drank poison harmed" }
];
window.ATHAR_DATA.path = [
  { title: "النية والهجرة", route: "investigations/hijra", story: "تحقيق: رحلة الهجرة النبوية ﷺ", benefit: 0, question: "ما عمل واحد ستصحح نيتك فيه من اليوم؟", book: "arbain", reading: "الحديث الأول من الأربعين النووية: إنما الأعمال بالنيات" },
  { title: "البحث عن الحق", route: "investigations/salman", story: "تحقيق: سلمان الفارسي الباحث عن النور", benefit: 10, question: "ما سؤال تبحث عن إجابته بصدق هذه الأيام؟", book: "siyar", reading: "ترجمة سلمان رضي الله عنه من سير أعلام النبلاء (مختارات)" },
  { title: "الثبات", route: "investigations/bilal", story: "تحقيق: بلال بن رباح أحدٌ أحد", benefit: 8, question: "ما موقف تحتاج فيه ثبات بلال رضي الله عنه؟", book: "bilal-book", reading: "فصل «أحدٌ أحد» من كتاب بلال بن رباح" },
  { title: "الرفق والخلق", route: "library/shamail", story: "من المكتبة: الشمائل المحمدية", benefit: 27, question: "مع من ستكون أرفق اليوم؟", book: "shamail", reading: "باب تواضع النبي ﷺ من الشمائل المحمدية" },
  { title: "صدقة كل يوم", route: "library/riyad", story: "من المكتبة: رياض الصالحين", benefit: 15, question: "ما صدقة بلا مال تستطيعها اليوم؟", book: "riyad", reading: "باب الصدق أو باب الصبر من رياض الصالحين" },
  { title: "ذكر يملأ اليوم", route: "library/adhkar", story: "من المكتبة: الأذكار", benefit: 24, question: "ما الذكر الذي ستلتزمه صباحًا ومساءً؟", book: "adhkar", reading: "أذكار الصباح والمساء من كتاب الأذكار" },
  { title: "تحقق قبل أن تنشر", route: "verify", story: "جرّب: تحقق من معلومة", benefit: 5, question: "ما معلومة سمعتها قريبًا وستتحقق منها قبل نشرها؟", book: "arbain", reading: "حديث الحلال بيّن من الأربعين النووية" }
];
window.ATHAR_DATA_EN.path = [
  { title: "Intention and the Hijrah", route: "investigations/hijra", story: "Investigation: The Prophet's Hijrah ﷺ", benefit: 0, question: "Which one deed will you correct your intention in from today?", book: "arbain", reading: "Hadith one of The Forty Hadith: actions are by intentions" },
  { title: "Searching for truth", route: "investigations/salman", story: "Investigation: Salman al-Farsi, Seeker of the Light", benefit: 10, question: "What question are you honestly searching for an answer to these days?", book: "siyar", reading: "Salman's biography from Siyar A'lam an-Nubala (selections)" },
  { title: "Steadfastness", route: "investigations/bilal", story: "Investigation: Bilal ibn Rabah, Ahadun Ahad", benefit: 8, question: "Where do you need Bilal's steadfastness in your life?", book: "bilal-book", reading: "The 'Ahadun Ahad' chapter of The Bilal ibn Rabah Book" },
  { title: "Gentleness and character", route: "library/shamail", story: "From the library: al-Shama'il al-Muhammadiyyah", benefit: 27, question: "With whom will you be gentler today?", book: "shamail", reading: "The chapter on the Prophet's ﷺ humility in al-Shama'il" },
  { title: "A charity every day", route: "library/riyad", story: "From the library: Riyad as-Salihin", benefit: 15, question: "What charity without money can you give today?", book: "riyad", reading: "The chapter on truthfulness or patience in Riyad as-Salihin" },
  { title: "Remembrance that fills the day", route: "library/adhkar", story: "From the library: al-Adhkar", benefit: 24, question: "Which remembrance will you keep morning and evening?", book: "adhkar", reading: "Morning and evening adhkar from al-Adhkar" },
  { title: "Verify before you share", route: "verify", story: "Try it: Verify a claim", benefit: 5, question: "What claim did you hear recently that you will verify before sharing?", book: "arbain", reading: "The hadith of the clear lawful in The Forty Hadith" }
];
window.ATHAR_DATA.reels = {
  salman: { hook: "رجل ترك نار فارس وباع حريته بحثًا عن الحق… هل تعرف علامات النبوة الثلاث التي دلّته؟", inv: "salman", book: "salman-book" },
  bilal: { hook: "صخرة على صدره وكلمة واحدة على لسانه: أحدٌ أحد… هل تعرف كيف صار أول مؤذن في الإسلام؟", inv: "bilal", book: "bilal-book" },
  hijrah: { hook: "غار ثور، وطريق الساحل، ودليل خبير… هل تستطيع تتبع أدلة الهجرة من مكة إلى المدينة؟", inv: "hijra", book: "sira-ibn-hisham" }
};
window.ATHAR_DATA_EN.reels = {
  salman: { hook: "A man left the fire of Persia and sold his freedom searching for truth… do you know the three signs that guided him?", inv: "salman", book: "salman-book" },
  bilal: { hook: "A rock on his chest and one word on his tongue: Ahadun Ahad… do you know how he became Islam's first muezzin?", inv: "bilal", book: "bilal-book" },
  hijrah: { hook: "Cave Thawr, the coastal road, and an expert guide… can you trace the clues of the Hijrah from Makkah to Madinah?", inv: "hijra", book: "sira-ibn-hisham" }
};
