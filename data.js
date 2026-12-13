window.ATHAR_DATA = {
  investigations: [
    {
      id: "hijra", title: "رحلة الهجرة النبوية ﷺ", level: "متوسط", minutes: 8, xp: 50,
      intro: "تتبّع الأدلة من مكة إلى المدينة: من رافق النبي ﷺ؟ وأين اختبأ؟ ومن دلّ على الطريق؟",
      stages: [
        { clue: "الدليل الأول: رجل نام في فراش النبي ﷺ ليلة الخروج من مكة ليردّ الأمانات إلى أهلها.", q: "من هو؟", options: ["علي بن أبي طالب رضي الله عنه", "عمر بن الخطاب رضي الله عنه", "حمزة بن عبد المطلب رضي الله عنه"], answer: 0, explain: "بات علي رضي الله عنه في فراش النبي ﷺ وتغطى ببرده، وردّ الأمانات.", source: "سيرة ابن هشام؛ مسند أحمد" },
        { clue: "الدليل الثاني: غار جنوب مكة مكثا فيه ثلاث ليالٍ، وكان يأتيهما بالطعام ابن أبي بكر.", q: "ما اسم الغار؟", options: ["غار حراء", "غار ثور", "غار الكهف"], answer: 1, explain: "غار ثور، ومكثا فيه ثلاث ليالٍ.", source: "صحيح البخاري 3905" },
        { clue: "الدليل الثالث: دليل الطريق رجل من بني الديل، خبير بالطرق، استؤجر ليدلّهما إلى المدينة.", q: "من هو؟", options: ["سراقة بن مالك", "عبد الله بن أريقط", "عامر بن فهيرة"], answer: 1, explain: "عبد الله بن أريقط الليثي دلّهما على طريق الساحل.", source: "صحيح البخاري 3905" },
        { clue: "الدليل الأخير: أول مسجد أُسس على التقوى عند الوصول إلى مشارف المدينة.", q: "ما هو؟", options: ["المسجد النبوي", "مسجد قباء", "مسجد القبلتين"], answer: 1, explain: "مسجد قباء أول مسجد أسس على التقوى.", source: "سورة التوبة 108؛ صحيح مسلم 1399" }
      ]
    },
    {
      id: "salman", title: "سلمان الفارسي: الباحث عن النور", level: "سهل", minutes: 7, xp: 50,
      intro: "من نار فارس إلى نور المدينة: تتبّع علامات رحلة سلمان رضي الله عنه كما رواها بنفسه.",
      stages: [
        { clue: "بدأت الرحلة من مدينة في فارس حيث كان أبوه دهقانًا وكان يحرس النار.", q: "من أين بدأ؟", options: ["أصبهان", "بغداد", "دمشق"], answer: 0, explain: "من قرية جيّ بأصبهان.", source: "مسند أحمد 23737؛ ابن حبان 7124" },
        { clue: "تنقّل بين معلمين: الشام فالموصل فنصيبين فعمورية، وآخرهم بشّره بنبي يخرج بأرض العرب.", q: "ما إحدى علاماته؟", options: ["يأكل الصدقة", "لا يأكل الصدقة ويقبل الهدية وبين كتفيه خاتم النبوة", "لا يقبل الهدية"], answer: 1, explain: "هذه العلامات الثلاث التي ذكرها معلمه الأخير.", source: "مسند أحمد 23737" },
        { clue: "خانه ركب من كلب فباعوه، وتنقّل حتى اشتراه رجل من يهود بني قريظة بالمدينة.", q: "كيف تحرر؟", options: ["هرب", "كاتب سيده على ثلاثمائة نخلة وأربعين أوقية", "اشتراه عمر"], answer: 1, explain: "كاتب على 300 نخلة و40 أوقية، وأعانه النبي ﷺ والصحابة.", source: "مسند أحمد 23737؛ ابن حبان 7124" },
        { clue: "بعد حريته شهد أول غزوة مع المسلمين وأشار بحفر الخندق.", q: "ما الغزوة؟", options: ["بدر", "أحد", "الأحزاب (الخندق)"], answer: 2, explain: "فاتته بدر وأحد لرقّه، وشهد الخندق.", source: "مسند أحمد 23737" }
      ]
    },
    {
      id: "bilal", title: "بلال بن رباح: أحدٌ أحد", level: "سهل", minutes: 6, xp: 50,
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
  demoLeaders: [
    { name: "محقق تجريبي ١", xp: 420 }, { name: "محقق تجريبي ٢", xp: 350 },
    { name: "محقق تجريبي ٣", xp: 280 }, { name: "محقق تجريبي ٤", xp: 190 }
  ]
};

window.ATHAR_DATA_EN = {
  investigations: [
    {
      id: "hijra", title: "The Prophet's Hijrah (peace be upon him)", level: "Medium", minutes: 8, xp: 50,
      intro: "Follow the evidence from Makkah to Madinah: Who accompanied the Prophet ﷺ? Where did they hide? And who guided them on the road?",
      stages: [
        { clue: "First clue: A man slept in the Prophet's ﷺ bed on the night he left Makkah, so he could return people's trusts to their owners.", q: "Who was he?", options: ["Ali ibn Abi Talib (may Allah be pleased with him)", "Umar ibn al-Khattab (may Allah be pleased with him)", "Hamzah ibn Abd al-Muttalib (may Allah be pleased with him)"], answer: 0, explain: "Ali (may Allah be pleased with him) slept in the Prophet's ﷺ bed, covered himself with his cloak, and returned the trusts.", source: "Sirat Ibn Hisham; Musnad Ahmad" },
        { clue: "Second clue: A cave south of Makkah where the two stayed for three nights, while Abu Bakr's son brought them food.", q: "What is the cave called?", options: ["Cave Hira", "Cave Thawr", "Cave al-Kahf"], answer: 1, explain: "Cave Thawr, where they stayed for three nights.", source: "Sahih al-Bukhari 3905" },
        { clue: "Third clue: Their guide was a man from Banu al-Dil, an expert on the roads, hired to lead them to Madinah.", q: "Who was he?", options: ["Suraqah ibn Malik", "Abdullah ibn Urayqit", "Amir ibn Fuhayrah"], answer: 1, explain: "Abdullah ibn Urayqit al-Laythi guided them along the coastal road.", source: "Sahih al-Bukhari 3905" },
        { clue: "Final clue: The first mosque founded on piety, reached on the outskirts of Madinah.", q: "Which mosque is it?", options: ["The Prophet's Mosque", "Quba Mosque", "Masjid al-Qiblatayn"], answer: 1, explain: "Quba Mosque was the first mosque founded on piety.", source: "Surah At-Tawbah 108; Sahih Muslim 1399" }
      ]
    },
    {
      id: "salman", title: "Salman al-Farsi: Seeker of the Light", level: "Easy", minutes: 7, xp: 50,
      intro: "From the fire of Persia to the light of Madinah: follow the signs of Salman's journey (may Allah be pleased with him), as he narrated it himself.",
      stages: [
        { clue: "The journey began in a city in Persia, where his father was a village chief and Salman tended the sacred fire.", q: "Where did he start?", options: ["Isfahan", "Baghdad", "Damascus"], answer: 0, explain: "From the village of Jayy in Isfahan.", source: "Musnad Ahmad 23737; Sahih Ibn Hibban 7124" },
        { clue: "He moved from teacher to teacher: al-Sham, then Mosul, then Nasibin, then Ammuriya. The last of them told him of a Prophet who would appear in the land of the Arabs.", q: "What was one of his signs?", options: ["He eats charity", "He does not eat charity, accepts gifts, and between his shoulders is the Seal of Prophethood", "He does not accept gifts"], answer: 1, explain: "These are the three signs his last teacher described.", source: "Musnad Ahmad 23737" },
        { clue: "A caravan from Kalb betrayed and sold him, and he passed from hand to hand until a man from Banu Qurayzah bought him in Madinah.", q: "How did he gain his freedom?", options: ["He escaped", "He made a contract with his master for 300 palm trees and 40 uqiya of gold", "Umar bought him"], answer: 1, explain: "He contracted for 300 palm trees and 40 uqiya, and the Prophet ﷺ and the Companions helped him.", source: "Musnad Ahmad 23737; Sahih Ibn Hibban 7124" },
        { clue: "After his freedom, he witnessed his first battle with the Muslims and suggested digging a trench.", q: "Which battle was it?", options: ["Badr", "Uhud", "Al-Ahzab (the Trench)"], answer: 2, explain: "Slavery kept him from Badr and Uhud, but he witnessed the Trench.", source: "Musnad Ahmad 23737" }
      ]
    },
    {
      id: "bilal", title: "Bilal ibn Rabah: Ahadun Ahad", level: "Easy", minutes: 6, xp: 50,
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
  demoLeaders: [
    { name: "Demo Investigator 1", xp: 420 }, { name: "Demo Investigator 2", xp: 350 },
    { name: "Demo Investigator 3", xp: 280 }, { name: "Demo Investigator 4", xp: 190 }
  ]
};
