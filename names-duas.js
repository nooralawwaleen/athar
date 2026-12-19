/* أَثَر — أسماء الله الحسنى + أدعية مصوّرة + مسبحة ذكية (names-duas)
   ملف واحد مستقل: يضيف ثلاثة أقسام data-page إلى <main>
   (names / dua-poster / tasbih) تظهر حصريًا على #/names و #/dua-poster
   و #/tasbih، وثلاث بلاطات في #worship .hub-tiles، وبطاقة «اسم اليوم»
   في الرئيسية ومركز العبادة. راوتر app.js لا يعرف هذه المسارات
   فيحوّلها إلى home؛ لذلك يعيد هذا الملف فرض صفحته بعد دورة الحدث.
   يُضمَّن بعد app.js:  <script src="names-duas.js"></script>

   المصادر:
   - الأسماء الـ99 ونقحرتها ومعانيها الإنجليزية: Aladhan API
     (https://api.aladhan.com/v1/asmaAlHusna) — جُلبت وتُحقّق منها
     (99 اسمًا مرقّمًا 1–99) عند بناء الملف وخُزّنت هنا حتى يعمل دون شبكة.
     المصدر لا يعطي شرحًا عربيًا، فلم نضف شرحًا عربيًا من عندنا؛
     يُعرض الاسم والنقحرة والمعنى الإنجليزي مع نسبة المصدر.
     أُعيد التحقق 2026-12-19 بحثًا عن شرح عربي موثّق المصدر:
     api.aladhan.com/v1/asmaAlHusna و/1 (الحقول: name/transliteration/
     number/en.meaning فقط)، وحزمة esmaulhusna_muslimbg (MIT؛ ملف ar
     أسماء فقط بلا معانٍ)، وبيانات sunnahsource.org (مدفوعة، 12/99
     عيّنة، بلا عربية)، ومستودع Falah (MIT؛ شروح عربية تحريرية بلا
     نسبة لمصدر علمي لكل اسم) — لا مصدر عربي موثّق بوضوح، فبقي
     التنبيه الصادق أدناه ولم تُخترع معانٍ.
   - الأدعية: منقولة حرفيًا من بيانات adhkar-plus.js في هذا الموقع
     (حصن المسلم والصحيحين والقرآن) مع مصدر كل دعاء كما هو هناك.
   - المسبحة: كل البيانات محلية في localStorage فقط. */
(function () {
  "use strict";
  if (window.__atharNamesDuas) return;
  window.__atharNamesDuas = true;

  /* ---------------- البيانات ---------------- */
  /* [الرقم, الاسم, النقحرة, المعنى بالإنجليزية] — Aladhan API */
  var NAMES = [
    [1, "الرَّحْمَنُ", "Ar Rahmaan", "The Beneficent"],
    [2, "الرَّحِيمُ", "Ar Raheem", "The Merciful"],
    [3, "الْمَلِكُ", "Al Malik", "The King / Eternal Lord"],
    [4, "الْقُدُّوسُ", "Al Quddus", "The Purest"],
    [5, "السَّلاَمُ", "As Salaam", "The Source of Peace"],
    [6, "الْمُؤْمِنُ", "Al Mu'min", "The inspirer of faith"],
    [7, "الْمُهَيْمِنُ", "Al Muhaymin", "The Guardian"],
    [8, "الْعَزِيزُ", "Al Azeez", "The Precious / The Most Mighty"],
    [9, "الْجَبَّارُ", "Al Jabbaar", "The Compeller"],
    [10, "الْمُتَكَبِّرُ", "Al Mutakabbir", "The Greatest"],
    [11, "الْخَالِقُ", "Al Khaaliq", "The Creator"],
    [12, "الْبَارِئُ", "Al Baari", "The Maker of Order"],
    [13, "الْمُصَوِّرُ", "Al Musawwir", "The Shaper of Beauty"],
    [14, "الْغَفَّارُ", "Al Ghaffaar", "The Forgiving"],
    [15, "الْقَهَّارُ", "Al Qahhaar", "The Subduer"],
    [16, "الْوَهَّابُ", "Al Wahhaab", "The Giver of All"],
    [17, "الرَّزَّاقُ", "Ar Razzaaq", "The Sustainer"],
    [18, "الْفَتَّاحُ", "Al Fattaah", "The Opener"],
    [19, "اَلْعَلِيْمُ", "Al 'Aleem", "The Knower of all"],
    [20, "الْقَابِضُ", "Al Qaabid", "The Constrictor"],
    [21, "الْبَاسِطُ", "Al Baasit", "The Reliever"],
    [22, "الْخَافِضُ", "Al Khaafid", "The Abaser"],
    [23, "الرَّافِعُ", "Ar Raafi'", "The Exalter"],
    [24, "الْمُعِزُّ", "Al Mu'iz", "The Bestower of Honour"],
    [25, "المُذِلُّ", "Al Mudhil", "The Humiliator"],
    [26, "السَّمِيعُ", "As Samee'", "The Hearer of all"],
    [27, "الْبَصِيرُ", "Al Baseer", "The Seer of all"],
    [28, "الْحَكَمُ", "Al Hakam", "The Judge"],
    [29, "الْعَدْلُ", "Al 'Adl", "The Just"],
    [30, "اللَّطِيفُ", "Al Lateef", "The Subtle One"],
    [31, "الْخَبِيرُ", "Al Khabeer", "The All Aware"],
    [32, "الْحَلِيمُ", "Al Haleem", "The Forebearing"],
    [33, "الْعَظِيمُ", "Al 'Azeem", "The Maginificent"],
    [34, "الْغَفُورُ", "Al Ghafoor", "The Great Forgiver"],
    [35, "الشَّكُورُ", "Ash Shakoor", "The Rewarder of Thankfulness"],
    [36, "الْعَلِيُّ", "Al 'Aliyy", "The Highest"],
    [37, "الْكَبِيرُ", "Al Kabeer", "The Greatest"],
    [38, "الْحَفِيظُ", "Al Hafeez", "The Preserver"],
    [39, "المُقيِت", "Al Muqeet", "The Nourisher"],
    [40, "الْحسِيبُ", "Al Haseeb", "The Reckoner"],
    [41, "الْجَلِيلُ", "Al Jaleel", "The Majestic"],
    [42, "الْكَرِيمُ", "Al Kareem", "The Generous"],
    [43, "الرَّقِيبُ", "Ar Raqeeb", "The Watchful One"],
    [44, "الْمُجِيبُ", "Al Mujeeb ", "The Responder to Prayer"],
    [45, "الْوَاسِعُ", "Al Waasi'", "The All Comprehending"],
    [46, "الْحَكِيمُ", "Al Hakeem", "The Perfectly Wise"],
    [47, "الْوَدُودُ", "Al Wudood", "The Loving One"],
    [48, "الْمَجِيدُ", "Al Majeed", "The Most Glorious One"],
    [49, "الْبَاعِثُ", "Al Baa'ith", "The Resurrector"],
    [50, "الشَّهِيدُ", "Ash Shaheed", "The Witness"],
    [51, "الْحَقُّ", "Al Haqq", "The Truth"],
    [52, "الْوَكِيلُ", "Al Wakeel", "The Trustee"],
    [53, "الْقَوِيُّ", "Al Qawiyy", "The Possessor of all strength"],
    [54, "الْمَتِينُ", "Al Mateen", "The Forceful"],
    [55, "الْوَلِيُّ", "Al Waliyy", "The Protector"],
    [56, "الْحَمِيدُ", "Al Hameed", "The Praised"],
    [57, "الْمُحْصِي", "Al Muhsi", "The Appraiser"],
    [58, "الْمُبْدِئُ", "Al Mubdi", "The Originator"],
    [59, "الْمُعِيدُ", "Al Mu'eed", "The Restorer"],
    [60, "الْمُحْيِي", "Al Muhiy", "The Giver of life"],
    [61, "اَلْمُمِيتُ", "Al Mumeet", "The Taker of life"],
    [62, "الْحَيُّ", "Al Haiyy", "The Ever Living"],
    [63, "الْقَيُّومُ", "Al Qayyoom", "The Self Existing"],
    [64, "الْوَاجِدُ", "Al Waajid", "The Finder"],
    [65, "الْمَاجِدُ", "Al Maajid", "The Glorious"],
    [66, "الْواحِدُ", "Al Waahid", "The Only One"],
    [67, "اَلاَحَدُ", "Al Ahad", "The One"],
    [68, "الصَّمَدُ", "As Samad", "The Supreme Provider"],
    [69, "الْقَادِرُ", "Al Qaadir", "The Powerful"],
    [70, "الْمُقْتَدِرُ", "Al Muqtadir", "The Creator of all power"],
    [71, "الْمُقَدِّمُ", "Al Muqaddim", "The Expediter"],
    [72, "الْمُؤَخِّرُ", "Al Mu’akhir", "The Delayer"],
    [73, "الأوَّلُ", "Al Awwal", "The First"],
    [74, "الآخِرُ", "Al Aakhir", "The Last"],
    [75, "الظَّاهِرُ", "Az Zaahir", "The Manifest"],
    [76, "الْبَاطِنُ", "Al Baatin", "The Hidden"],
    [77, "الْوَالِي", "Al Waali", "The Governor"],
    [78, "الْمُتَعَالِي", "Al Muta’ali", "The Supreme One"],
    [79, "الْبَرُّ", "Al Barr", "The Doer of Good"],
    [80, "التَّوَابُ", "At Tawwaab", "The Guide to Repentence"],
    [81, "الْمُنْتَقِمُ", "Al Muntaqim", "The Avenger"],
    [82, "العَفُوُّ", "Al Afuww", "The Forgiver"],
    [83, "الرَّؤُوفُ", "Ar Ra’oof", "The Clement"],
    [84, "مَالِكُ الْمُلْكِ", "Maalik Ul Mulk", "The Owner / Soverign of All"],
    [85, "ذُوالْجَلاَلِ وَالإكْرَامِ", "Dhu Al Jalaali Wa Al Ikraam", "Possessor of Majesty and Bounty"],
    [86, "الْمُقْسِطُ", "Al Muqsit", "The Equitable One"],
    [87, "الْجَامِعُ", "Al Jaami'", "The Gatherer"],
    [88, "الْغَنِيُّ", "Al Ghaniyy", "The Rich One"],
    [89, "الْمُغْنِي", "Al Mughi", "The Enricher"],
    [90, "اَلْمَانِعُ", "Al Maani'", "The Preventer of harm"],
    [91, "الضَّارَّ", "Ad Daaarr", "The Creator of the harmful"],
    [92, "النَّافِعُ", "An Naafi’", "The Bestower of Benefits"],
    [93, "النُّورُ", "An Noor", "The Light"],
    [94, "الْهَادِي", "Al Haadi", "The Guider"],
    [95, "الْبَدِيعُ", "Al Badi'", "The Originator"],
    [96, "اَلْبَاقِي", "Al Baaqi", "The Everlasting One"],
    [97, "الْوَارِثُ", "Al Waarith", "The Inhertior"],
    [98, "الرَّشِيدُ", "Ar Rasheed", "The Most Righteous Guide"],
    [99, "الصَّبُورُ", "As Saboor", "The Patient One"]
  ];

  /* أدعية قصيرة منقولة من adhkar-plus.js (نفس النص والمصدر) */
  var DUAS = [
    { id: "ainni", tAr: "وصية النبي ﷺ لمعاذ دبر كل صلاة", tEn: "The Prophet's counsel to Mu'adh after every prayer",
      ar: "اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "rabbana-atina", tAr: "دعاء جامع لخيري الدنيا والآخرة", tEn: "A comprehensive dua for both worlds",
      ar: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
      srcAr: "القرآن — سورة البقرة", srcEn: "Qur'an — Surah al-Baqarah" },
    { id: "antas-salam", tAr: "بعد السلام من الصلاة", tEn: "After finishing the prayer",
      ar: "اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "yunus", tAr: "دعوة يونس عليه السلام في بطن الحوت", tEn: "Yunus's supplication in the whale",
      ar: "لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ ۖ إِنِّي كُنتُ مِنَ الظَّالِمِينَ",
      srcAr: "القرآن — سورة الأنبياء · حصن المسلم", srcEn: "Qur'an — Surah al-Anbiya · Hisn al-Muslim" },
    { id: "hasbuna", tAr: "عند الشدائد", tEn: "In times of hardship",
      ar: "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ",
      srcAr: "القرآن — سورة آل عمران", srcEn: "Qur'an — Surah Aal-e-Imran" },
    { id: "ishrah", tAr: "دعاء موسى عليه السلام", tEn: "Musa's supplication",
      ar: "رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي ۝ وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي ۝ يَفْقَهُوا قَوْلِي",
      srcAr: "القرآن — سورة طه", srcEn: "Qur'an — Surah Ta-Ha" },
    { id: "faqir", tAr: "دعاء موسى عليه السلام", tEn: "Musa's supplication",
      ar: "رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ",
      srcAr: "القرآن — سورة القصص", srcEn: "Qur'an — Surah al-Qasas" },
    { id: "massani", tAr: "دعاء أيوب عليه السلام", tEn: "Ayyub's supplication",
      ar: "رَبِّ إِنِّي مَسَّنِيَ الضُّرُّ وَأَنتَ أَرْحَمُ الرَّاحِمِينَ",
      srcAr: "القرآن — سورة الأنبياء", srcEn: "Qur'an — Surah al-Anbiya" },
    { id: "ikfini", tAr: "دعاء قضاء الدين والغنى بالحلال", tEn: "For debt and sufficiency through the lawful",
      ar: "اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "rahmataka", tAr: "دعاء المكروب", tEn: "Dua of the distressed",
      ar: "اللَّهُمَّ رَحْمَتَكَ أَرْجُو، فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ، وَأَصْلِحْ لِي شَأْنِي كُلَّهُ، لَا إِلَهَ إِلَّا أَنْتَ",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "leave-home", tAr: "دعاء الخروج من البيت", tEn: "Leaving the home",
      ar: "بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "bismika", tAr: "عند النوم", tEn: "When going to sleep",
      ar: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
      srcAr: "صحيح البخاري · حصن المسلم", srcEn: "Sahih al-Bukhari · Hisn al-Muslim" }
  ];

  var DHIKR = [
    { id: "subhan", ar: "سُبْحَانَ اللَّهِ", en: "Subhan Allah" },
    { id: "hamd", ar: "الْحَمْدُ لِلَّهِ", en: "Alhamdulillah" },
    { id: "akbar", ar: "اللَّهُ أَكْبَرُ", en: "Allahu Akbar" },
    { id: "tahlil", ar: "لَا إِلَهَ إِلَّا اللَّهُ", en: "La ilaha illa Allah" },
    { id: "istighfar", ar: "أَسْتَغْفِرُ اللَّهَ", en: "Astaghfirullah" },
    { id: "hawqala", ar: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", en: "La hawla wa la quwwata illa billah" },
    { id: "salawat", ar: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ", en: "Allahumma salli 'ala Muhammad" }
  ];
  var TARGETS = [33, 99, 100];

  /* ---------------- نصوص الواجهة ---------------- */
  var UI = {
    ar: {
      namesTile: "أسماء الله الحسنى", namesTileSub: "الـ99 · اسم اليوم · بحث",
      posterTile: "أدعية مصوّرة", posterTileSub: "ملصق فاخر للمشاركة والحفظ",
      tasbihTile: "المسبحة الذكية", tasbihTileSub: "عدّاد واهتزاز وجولات وسلسلة أيام",
      dailyName: "✨ اسم الله لليوم", dailyNameCta: "تأمّل الأسماء الـ99 ←",
      namesH: "✨ أسماء الله الحسنى", namesSub: "الـ99 اسمًا بمعانيها — ابحث بالعربية أو النقحرة أو المعنى.",
      searchPh: "ابحث عن اسم… مثال: الرحمن أو Ar Rahmaan أو Merciful",
      namesNote: "الأسماء ونقحرتها ومعانيها الإنجليزية من Aladhan API (api.aladhan.com/v1/asmaAlHusna). بحثنا (2026-12-19) عن شرح عربي موثّق المصدر فلم نجد مصدرًا حرًا منسوبًا بوضوح، فلم نضف شرحًا عربيًا غير موثّق — المعنى المعروض هو الإنجليزي كما في المصدر.",
      noResults: "لا نتائج مطابقة لبحثك.", shown: function (n) { return "يظهر الآن " + n + " من 99"; },
      posterH: "🖼️ أدعية مصوّرة", posterSub: "اختر دعاءً وتصميمًا، ثم شارك الملصق أو احفظه صورةً (1080×1920). الأدعية من حصن المسلم والصحيحين والقرآن.",
      pickDua: "اختر الدعاء", pickDesign: "اختر التصميم", randomDua: "🎲 دعاء عشوائي",
      share: "مشاركة الملصق", download: "حفظ PNG", source: "المصدر",
      shareFail: "المشاركة غير متاحة هنا — حُفظ الملصق صورةً بدلًا من ذلك.",
      designs: ["زمردي ليلي", "كريمي فاخر", "قوس ذهبي", "أخضر هادئ"],
      tasbihH: "📿 المسبحة الذكية", tasbihSub: "اضغط الدائرة للعدّ. أهدافك وجولاتك ومجاميعك وسلسلة أيامك محفوظة على جهازك فقط.",
      target: "الهدف", custom: "هدف مخصص", customPh: "عدد", apply: "اعتماد",
      rounds: "الجولات", today: "اليوم", totalAll: "المجموع الكلي", streak: "سلسلة الأيام",
      days: function (n) { return n + (n === 1 ? " يوم" : " أيام"); },
      vibrate: "اهتزاز عند العدّ", resetCount: "↺ تصفير العدّ الحالي",
      resetAll: "تصفير كل المجاميع", resetAllConfirm: "سيُحذف كل عدّك المحفوظ في المسبحة. متأكد؟",
      roundDone: function (r) { return "✅ أتممت جولة — مجموع جولاتك لهذا الذكر: " + r + "، تقبل الله منك"; },
      perDhikr: "مجموع كل ذكر", tap: "اضغط للعدّ"
    },
    en: {
      namesTile: "99 Names of Allah", namesTileSub: "All 99 · name of the day · search",
      posterTile: "Dua Posters", posterTileSub: "A luxurious poster to share & save",
      tasbihTile: "Smart Tasbih", tasbihTileSub: "Counter, vibration, rounds & streak",
      dailyName: "✨ Name of Allah for today", dailyNameCta: "Reflect on all 99 names →",
      namesH: "✨ The 99 Names of Allah", namesSub: "All 99 names with their meanings — search in Arabic, transliteration or meaning.",
      searchPh: "Search a name… e.g. الرحمن, Ar Rahmaan or Merciful",
      namesNote: "Names, transliterations and English meanings are from the Aladhan API (api.aladhan.com/v1/asmaAlHusna). We checked (2026-12-19) for a clearly sourced Arabic explanation and found no free, attributable one, so we added none unverified — the meaning shown is the source's English.",
      noResults: "No names match your search.", shown: function (n) { return "Showing " + n + " of 99"; },
      posterH: "🖼️ Dua Posters", posterSub: "Pick a dua and a design, then share the poster or save it as an image (1080×1920). Duas are from Hisn al-Muslim, the two Sahihs and the Qur'an.",
      pickDua: "Choose the dua", pickDesign: "Choose the design", randomDua: "🎲 Random dua",
      share: "Share poster", download: "Save PNG", source: "Source",
      shareFail: "Sharing is not available here — the poster was saved as an image instead.",
      designs: ["Emerald night", "Luxury cream", "Golden arch", "Calm green"],
      tasbihH: "📿 Smart Tasbih", tasbihSub: "Tap the circle to count. Your targets, rounds, totals and day streak are saved on your device only.",
      target: "Target", custom: "Custom target", customPh: "Number", apply: "Apply",
      rounds: "Rounds", today: "Today", totalAll: "Grand total", streak: "Day streak",
      days: function (n) { return n + (n === 1 ? " day" : " days"); },
      vibrate: "Vibrate on tap", resetCount: "↺ Reset current count",
      resetAll: "Reset all totals", resetAllConfirm: "All your saved tasbih counts will be deleted. Are you sure?",
      roundDone: function (r) { return "✅ Round complete — rounds for this dhikr: " + r + ". May Allah accept it from you."; },
      perDhikr: "Total per dhikr", tap: "Tap to count"
    }
  };

  function lang() {
    try { return localStorage.getItem("athar-lang") === "en" ? "en" : "ar"; }
    catch (e) { return "ar"; }
  }
  function t(k) { return UI[lang()][k]; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  function dayKey(d) {
    d = d || new Date();
    var p = function (x) { return (x < 10 ? "0" : "") + x; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  /* بحث متسامح: بلا تشكيل ولا همزات، وبلا حالة أحرف */
  function norm(s) {
    return String(s || "")
      .replace(/[ً-ٰٟۖ-ۭ]/g, "")
      .replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/['’`]/g, "").toLowerCase().trim();
  }

  /* ---------------- اسم اليوم ---------------- */
  function dailyName() {
    var n = new Date();
    var start = new Date(n.getFullYear(), 0, 0);
    var doy = Math.floor((n - start) / 86400000); /* 1..366 */
    return NAMES[(doy - 1) % 99];
  }

  /* ---------------- حالة المسبحة ---------------- */
  var TKEY = "athar-tasbih-v1";
  var tb = null;
  function blankDhikr() { return { count: 0, rounds: 0, total: 0 }; }
  function loadTb() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(TKEY) || "null"); } catch (e) { raw = null; }
    if (!raw || typeof raw !== "object") raw = {};
    tb = {
      dhikr: DHIKR.some(function (d) { return d.id === raw.dhikr; }) ? raw.dhikr : DHIKR[0].id,
      target: (typeof raw.target === "number" && raw.target >= 1 && raw.target <= 100000)
        ? Math.floor(raw.target) : 33,
      vibrate: raw.vibrate !== false,
      per: {},
      days: (raw.days && typeof raw.days === "object") ? raw.days : {}
    };
    DHIKR.forEach(function (d) {
      var p = (raw.per && raw.per[d.id]) || {};
      tb.per[d.id] = {
        count: Math.max(0, Math.floor(p.count) || 0),
        rounds: Math.max(0, Math.floor(p.rounds) || 0),
        total: Math.max(0, Math.floor(p.total) || 0)
      };
    });
    return tb;
  }
  function saveTb() { try { localStorage.setItem(TKEY, JSON.stringify(tb)); } catch (e) {} }
  function streakDays() {
    var streak = 0, d = new Date();
    if (!tb.days[dayKey(d)]) d.setDate(d.getDate() - 1); /* اليوم لم يبدأ بعد: السلسلة من أمس */
    while (tb.days[dayKey(d)] > 0) { streak++; d.setDate(d.getDate() - 1); }
    return streak;
  }
  function grandTotal() {
    return DHIKR.reduce(function (s, d) { return s + tb.per[d.id].total; }, 0);
  }

  /* ---------------- الأنماط (بادئة nd-) ---------------- */
  var CSS = [
    ".nd-page{max-width:880px}",
    ".nd-daily{display:block;text-align:center;margin:14px auto;max-width:640px;padding:18px 16px 14px;border:1px solid rgba(201,151,43,.85);border-radius:20px;background:linear-gradient(165deg,#0A4A3E,#052E2B);color:#F7EED8;text-decoration:none;box-shadow:0 12px 30px rgba(5,46,43,.30)}",
    ".nd-daily small{display:block;font-size:13px;font-weight:800;letter-spacing:.4px;color:#F2D492}",
    ".nd-daily .nd-daily-name{display:block;font-family:Amiri,serif;font-size:clamp(38px,9vw,54px);line-height:1.5;color:#FFF9EA}",
    ".nd-daily .nd-daily-mean{display:block;font-size:15px;opacity:.9}",
    ".nd-daily .nd-daily-cta{display:inline-block;margin-top:10px;font-weight:800;font-size:14px;color:#052E2B;background:linear-gradient(160deg,#E3C26A,#C9972B);border-radius:99px;padding:6px 18px}",
    ".nd-search{width:100%;box-sizing:border-box;font-family:inherit;font-size:16px;padding:13px 16px;border-radius:14px;border:1px solid var(--line,rgba(122,90,18,.28));background:#FFFDF4;color:var(--ink,#1E332B);margin:14px 0 6px}",
    ".nd-search:focus{outline:2px solid var(--teal2,#047857);outline-offset:1px}",
    ".nd-shown{font-size:13px;opacity:.72;margin:0 0 10px}",
    ".nd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:12px}",
    ".nd-name{position:relative;text-align:center;padding:20px 10px 14px;border:1px solid var(--line,rgba(122,90,18,.28));border-radius:18px;background:linear-gradient(160deg,#FFFDF4,#F3E5C3);box-shadow:0 6px 18px rgba(107,63,36,.07)}",
    ".nd-name.nd-today{border-color:rgba(201,151,43,.95);box-shadow:0 0 0 2px rgba(201,151,43,.75) inset,0 8px 22px rgba(107,63,36,.12)}",
    ".nd-num{position:absolute;top:8px;inset-inline-start:10px;font-size:12px;font-weight:800;color:var(--gold,#7A5A12);border:1px solid rgba(201,151,43,.7);border-radius:99px;padding:0 8px;background:#FFF9EA}",
    ".nd-name .nd-ar{display:block;font-family:Amiri,serif;font-size:34px;line-height:1.65;color:var(--teal,#065F46)}",
    ".nd-name .nd-tr{display:block;font-size:14px;font-weight:700;color:var(--brown,#6B3F24)}",
    ".nd-name .nd-en{display:block;font-size:13.5px;opacity:.82;line-height:1.5;margin-top:2px}",
    ".nd-note{font-size:13px;line-height:1.8;opacity:.78;margin:18px 0 0;border-top:1px dashed var(--line,rgba(122,90,18,.35));padding-top:12px}",
    ".nd-empty{text-align:center;opacity:.75;padding:26px 0}",
    ".nd-label{font-family:Amiri,serif;font-size:21px;color:var(--teal,#065F46);margin:20px 0 8px}",
    ".nd-chips{display:flex;flex-wrap:wrap;gap:8px}",
    ".nd-chip{font-family:inherit;font-size:14.5px;font-weight:700;padding:8px 15px;border-radius:99px;border:1px solid var(--line,rgba(122,90,18,.35));background:#FFF9EA;color:var(--teal,#065F46);cursor:pointer}",
    ".nd-chip.nd-on{background:linear-gradient(160deg,var(--teal2,#047857),var(--teal,#065F46));color:#FFF9EA;border-color:var(--teal,#065F46)}",
    ".nd-poster-wrap{text-align:center;margin:20px auto 6px;max-width:400px}",
    ".nd-poster-wrap canvas{width:100%;height:auto;border-radius:18px;box-shadow:0 18px 44px rgba(5,46,43,.35);border:1px solid rgba(201,151,43,.8)}",
    ".nd-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:16px 0 4px}",
    ".nd-btn{font-family:inherit;font-weight:800;font-size:15px;padding:12px 24px;border-radius:14px;border:1px solid var(--teal,#065F46);background:linear-gradient(160deg,var(--teal2,#047857),var(--teal,#065F46));color:#FFF9EA;cursor:pointer}",
    ".nd-btn.nd-ghost{background:#FFF9EA;color:var(--teal,#065F46);border-color:rgba(201,151,43,.9)}",
    ".nd-status{text-align:center;font-size:14px;font-weight:700;color:var(--teal,#065F46);min-height:22px;margin:8px 0 0}",
    ".nd-src{text-align:center;font-size:13px;opacity:.72;margin:4px 0 0}",
    ".nd-tasbih{border:1px solid rgba(201,151,43,.85);border-radius:24px;background:linear-gradient(165deg,#0A4A3E,#052E2B);color:#F7EED8;padding:24px 18px 20px;margin:18px 0 8px;text-align:center;box-shadow:0 14px 34px rgba(5,46,43,.35)}",
    ".nd-tasbih .nd-chip{border-color:rgba(242,212,146,.55);background:transparent;color:#F7EED8;font-family:Amiri,serif;font-size:17px}",
    ".nd-tasbih .nd-chip.nd-on{background:linear-gradient(160deg,#E3C26A,#C9972B);color:#052E2B;border-color:#E3C26A}",
    ".nd-tasbih .nd-chip.nd-target{font-family:Tajawal,system-ui,sans-serif;font-size:14.5px}",
    ".nd-tasbih .nd-chips{justify-content:center}",
    ".nd-ring{width:min(248px,74vw);height:min(248px,74vw);border-radius:50%;margin:18px auto 8px;padding:10px;box-sizing:border-box;background:conic-gradient(#E3C26A calc(var(--nd-p,0)*1%),rgba(247,238,216,.18) 0)}",
    ".nd-big{width:100%;height:100%;border-radius:50%;border:2px solid rgba(242,212,146,.9);background:radial-gradient(circle at 35% 28%,#12705C,#065F46 62%,#04332E);color:#FFF9EA;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;box-shadow:inset 0 0 0 8px rgba(242,212,146,.14);touch-action:manipulation;-webkit-tap-highlight-color:transparent;font-family:inherit;padding:14px}",
    ".nd-big:active{transform:scale(.975)}",
    ".nd-big .nd-big-d{font-family:Amiri,serif;font-size:22px;color:#F2D492;line-height:1.5}",
    ".nd-big .nd-big-n{font-size:68px;font-weight:800;line-height:1.05}",
    ".nd-big .nd-big-t{font-size:15px;opacity:.85}",
    ".nd-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:10px;max-width:560px;margin:16px auto 4px}",
    ".nd-stat{border:1px solid rgba(242,212,146,.4);border-radius:14px;padding:10px 6px;background:rgba(247,238,216,.06)}",
    ".nd-stat b{display:block;font-size:22px;color:#F2D492;line-height:1.3}",
    ".nd-stat small{font-size:12.5px;opacity:.85}",
    ".nd-banner{font-weight:800;color:#052E2B;background:linear-gradient(160deg,#F2D492,#E3C26A);border-radius:14px;padding:11px 16px;margin:14px auto 0;max-width:560px}",
    ".nd-custom{display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap;margin-top:12px}",
    ".nd-custom input{width:110px;font-family:inherit;font-size:15px;padding:9px 12px;border-radius:12px;border:1px solid rgba(242,212,146,.55);background:rgba(247,238,216,.08);color:#F7EED8;text-align:center}",
    ".nd-custom button,.nd-tbtn{font-family:inherit;font-weight:700;font-size:14px;padding:9px 18px;border-radius:12px;border:1px solid rgba(242,212,146,.6);background:transparent;color:#F7EED8;cursor:pointer}",
    ".nd-trow{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:center;margin-top:16px}",
    ".nd-vib{display:inline-flex;gap:8px;align-items:center;font-size:14.5px;font-weight:700;cursor:pointer}",
    ".nd-vib input{width:20px;height:20px;accent-color:#C9972B}",
    ".nd-per{max-width:560px;margin:18px auto 0;text-align:start}",
    ".nd-per h4{font-family:Amiri,serif;font-size:20px;color:#F2D492;margin:0 0 8px;text-align:center}",
    ".nd-per-row{display:flex;justify-content:space-between;gap:12px;padding:7px 12px;border-bottom:1px dashed rgba(242,212,146,.3);font-size:15px}",
    ".nd-per-row .nd-per-ar{font-family:Amiri,serif;font-size:18px}",
    "@media (max-width:560px){.nd-grid{grid-template-columns:repeat(2,1fr)}}",
    "@media (prefers-reduced-motion:reduce){.nd-big{transition:none}}"
  ].join("\n");

  /* ---------------- البناء العام ---------------- */
  var sections = {};   /* route -> section */
  var tiles = {};      /* route -> hub tile */
  var dailyCards = [];
  var poster = { dua: 0, design: 0, canvas: null };
  var namesQuery = "";
  var roundMsg = "";

  function injectStyle() {
    if (document.getElementById("nd-style")) return;
    var st = document.createElement("style");
    st.id = "nd-style";
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function dailyCardHtml() {
    var n = dailyName();
    return "<small>" + esc(t("dailyName")) + " · " + n[0] + "/99</small>" +
      '<span class="nd-daily-name" dir="rtl" lang="ar">' + esc(n[1]) + "</span>" +
      '<span class="nd-daily-mean" dir="ltr">' + esc(n[2]) + " — " + esc(n[3]) + "</span>" +
      '<span class="nd-daily-cta">' + esc(t("dailyNameCta")) + "</span>";
  }
  function renderDailyCards() {
    dailyCards.forEach(function (c) { c.innerHTML = dailyCardHtml(); });
  }
  function injectDailyCards() {
    if (dailyCards.length) { renderDailyCards(); return; }
    var home = document.getElementById("home");
    if (home) {
      var card = document.createElement("a");
      card.className = "nd-daily";
      card.href = "#/names";
      var anchor = document.getElementById("benefitSection");
      if (anchor && anchor.parentNode === home) home.insertBefore(card, anchor.nextSibling);
      else home.appendChild(card);
      dailyCards.push(card);
    }
    var worship = document.getElementById("worship");
    if (worship) {
      var card2 = document.createElement("a");
      card2.className = "nd-daily";
      card2.href = "#/names";
      var hubTiles = worship.querySelector(".hub-tiles");
      if (hubTiles) worship.insertBefore(card2, hubTiles);
      else worship.appendChild(card2);
      dailyCards.push(card2);
    }
    renderDailyCards();
  }

  function renderHubTiles() {
    var host = document.querySelector("#worship .hub-tiles");
    if (!host) return;
    var defs = [
      ["names", "✨", t("namesTile"), t("namesTileSub")],
      ["dua-poster", "🖼️", t("posterTile"), t("posterTileSub")],
      ["tasbih", "📿", t("tasbihTile"), t("tasbihTileSub")]
    ];
    defs.forEach(function (d) {
      var tile = tiles[d[0]];
      if (!tile) {
        tile = document.createElement("a");
        tile.className = "home-tile";
        tile.id = "ndTile-" + d[0];
        tile.href = "#/" + d[0];
        host.appendChild(tile);
        tiles[d[0]] = tile;
      }
      tile.innerHTML = '<span class="home-tile-ic">' + d[1] + "</span><strong>" +
        esc(d[2]) + "</strong><small>" + esc(d[3]) + "</small>";
    });
  }

  /* ---------------- 1) أسماء الله الحسنى ---------------- */
  function namesListHtml() {
    var q = norm(namesQuery);
    var today = dailyName()[0];
    var hits = NAMES.filter(function (n) {
      if (!q) return true;
      return norm(n[1]).indexOf(q) >= 0 || norm(n[2]).indexOf(q) >= 0 ||
        norm(n[3]).indexOf(q) >= 0 || String(n[0]) === q;
    });
    if (!hits.length) return '<p class="nd-empty">' + esc(t("noResults")) + "</p>";
    return '<div class="nd-grid">' + hits.map(function (n) {
      return '<article class="nd-name' + (n[0] === today ? " nd-today" : "") + '">' +
        '<span class="nd-num">' + n[0] + "</span>" +
        '<span class="nd-ar" dir="rtl" lang="ar">' + esc(n[1]) + "</span>" +
        '<span class="nd-tr" dir="ltr">' + esc(n[2]) + "</span>" +
        '<span class="nd-en" dir="ltr">' + esc(n[3]) + "</span></article>";
    }).join("") + "</div>";
  }
  function renderNames() {
    var sec = sections.names;
    if (!sec) return;
    var q = norm(namesQuery);
    var shown = q ? NAMES.filter(function (n) {
      return norm(n[1]).indexOf(q) >= 0 || norm(n[2]).indexOf(q) >= 0 ||
        norm(n[3]).indexOf(q) >= 0 || String(n[0]) === q;
    }).length : 99;
    sec.innerHTML =
      "<h2>" + esc(t("namesH")) + "</h2>" +
      '<p class="sub">' + esc(t("namesSub")) + "</p>" +
      '<a class="nd-daily" href="#/names">' + dailyCardHtml() + "</a>" +
      '<input class="nd-search" id="ndSearch" type="search" autocomplete="off" placeholder="' +
        esc(t("searchPh")) + '" value="' + esc(namesQuery) + '" aria-label="' + esc(t("searchPh")) + '">' +
      '<p class="nd-shown" id="ndShown">' + esc(t("shown")(shown)) + "</p>" +
      '<div id="ndNamesList">' + namesListHtml() + "</div>" +
      '<p class="nd-note">' + esc(t("namesNote")) + "</p>";
    var input = sec.querySelector("#ndSearch");
    input.addEventListener("input", function () {
      namesQuery = input.value;
      sec.querySelector("#ndNamesList").innerHTML = namesListHtml();
      var q2 = norm(namesQuery);
      var n2 = q2 ? NAMES.filter(function (n) {
        return norm(n[1]).indexOf(q2) >= 0 || norm(n[2]).indexOf(q2) >= 0 ||
          norm(n[3]).indexOf(q2) >= 0 || String(n[0]) === q2;
      }).length : 99;
      sec.querySelector("#ndShown").textContent = t("shown")(n2);
    });
  }

  /* ---------------- 2) أدعية مصوّرة (Canvas 1080×1920) ---------------- */
  var DESIGNS = [
    { bg: ["#0A4A3E", "#052E2B", "#031F1D"], fg: "#FFF9EA", gold: "#E3C26A",
      soft: "rgba(242,212,146,.16)", arch: false, light: false },
    { bg: ["#FFFDF4", "#F7EED8", "#EFDDB4"], fg: "#174F4A", gold: "#B8860B",
      soft: "rgba(122,90,18,.14)", arch: false, light: true },
    { bg: ["#06382F", "#0A4A3E", "#052E2B"], fg: "#FFF9EA", gold: "#E3C26A",
      soft: "rgba(242,212,146,.14)", arch: true, light: false },
    { bg: ["#DCE8D2", "#EFF3E2", "#F7EED8"], fg: "#174F4A", gold: "#8A6D1F",
      soft: "rgba(95,107,58,.16)", arch: true, light: true }
  ];

  function star8(ctx, cx, cy, r) {
    ctx.beginPath();
    for (var i = 0; i < 16; i++) {
      var ang = (Math.PI / 8) * i - Math.PI / 2;
      var rad = i % 2 === 0 ? r : r * 0.45;
      var x = cx + Math.cos(ang) * rad, y = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
  function wrapLines(ctx, text, maxWidth) {
    var words = text.split(/\s+/), lines = [], line = "";
    words.forEach(function (w) {
      var test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; }
      else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }
  function drawPoster() {
    var canvas = poster.canvas;
    if (!canvas) return;
    var dua = DUAS[poster.dua], d = DESIGNS[poster.design];
    var W = 1080, H = 1920;
    var ctx = canvas.getContext("2d");
    /* خلفية متدرجة */
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, d.bg[0]); g.addColorStop(0.55, d.bg[1]); g.addColorStop(1, d.bg[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* نقش نجوم ثمانية خفيف */
    ctx.strokeStyle = d.soft; ctx.lineWidth = 2;
    for (var row = 0; row < 9; row++) {
      for (var col = 0; col < 5; col++) {
        var cx = 108 + col * 216 + (row % 2 ? 108 : 0), cy = 120 + row * 216;
        star8(ctx, cx, cy, 74); ctx.stroke();
        star8(ctx, cx, cy, 30); ctx.stroke();
      }
    }
    /* توهج مركزي */
    var rg = ctx.createRadialGradient(W / 2, H * 0.44, 60, W / 2, H * 0.44, 720);
    rg.addColorStop(0, d.light ? "rgba(255,255,255,.55)" : "rgba(227,194,106,.20)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    /* إطار ذهبي مزدوج + زوايا */
    ctx.strokeStyle = d.gold; ctx.lineWidth = 5;
    ctx.strokeRect(46, 46, W - 92, H - 92);
    ctx.lineWidth = 2; ctx.strokeRect(70, 70, W - 140, H - 140);
    [[46, 46], [W - 46, 46], [46, H - 46], [W - 46, H - 46]].forEach(function (p) {
      ctx.fillStyle = d.gold; star8(ctx, p[0], p[1], 26); ctx.fill();
    });
    /* قوس (تصميمان) */
    if (d.arch) {
      ctx.strokeStyle = d.gold; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(150, H - 300);
      ctx.lineTo(150, 640);
      ctx.quadraticCurveTo(150, 300, W / 2, 190);
      ctx.quadraticCurveTo(W - 150, 300, W - 150, 640);
      ctx.lineTo(W - 150, H - 300);
      ctx.stroke();
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(176, H - 300);
      ctx.lineTo(176, 650);
      ctx.quadraticCurveTo(176, 330, W / 2, 224);
      ctx.quadraticCurveTo(W - 176, 330, W - 176, 650);
      ctx.lineTo(W - 176, H - 300);
      ctx.stroke();
    }
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    /* نجمة وفانوس رمزي: نجمة ذهبية أعلى */
    ctx.fillStyle = d.gold; star8(ctx, W / 2, 236, 54); ctx.fill();
    ctx.fillStyle = d.light ? "#FFFDF4" : "#052E2B";
    star8(ctx, W / 2, 236, 22); ctx.fill();
    /* المناسبة */
    ctx.direction = "rtl";
    ctx.fillStyle = d.gold;
    ctx.font = "700 46px Tajawal, system-ui, sans-serif";
    ctx.fillText(dua.tAr, W / 2, 360, W - 260);
    /* فاصل */
    ctx.strokeStyle = d.gold; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(W / 2 - 190, 430); ctx.lineTo(W / 2 - 34, 430);
    ctx.moveTo(W / 2 + 34, 430); ctx.lineTo(W / 2 + 190, 430); ctx.stroke();
    ctx.fillStyle = d.gold; star8(ctx, W / 2, 430, 17); ctx.fill();
    /* نص الدعاء: حجم يتكيّف مع الطول */
    var maxW = d.arch ? W - 400 : W - 280;
    var size = 96, lines = [];
    while (size >= 46) {
      ctx.font = size + "px Amiri, serif";
      lines = wrapLines(ctx, dua.ar, maxW);
      if (lines.length * size * 1.95 <= 880) break;
      size -= 6;
    }
    ctx.fillStyle = d.fg;
    ctx.font = size + "px Amiri, serif";
    var lineH = size * 1.95;
    var y = H * 0.475 - ((lines.length - 1) * lineH) / 2;
    lines.forEach(function (ln, i) { ctx.fillText(ln, W / 2, y + i * lineH); });
    /* المصدر */
    ctx.fillStyle = d.gold;
    ctx.font = "700 42px Tajawal, system-ui, sans-serif";
    ctx.fillText("المصدر: " + dua.srcAr, W / 2, H - 356, W - 280);
    /* فاصل سفلي وتوقيع */
    ctx.strokeStyle = d.gold; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W / 2 - 150, H - 286); ctx.lineTo(W / 2 + 150, H - 286); ctx.stroke();
    ctx.fillStyle = d.fg;
    ctx.font = "76px Amiri, serif";
    ctx.fillText("أَثَر · نور الأولين", W / 2, H - 208);
    ctx.direction = "ltr";
    ctx.globalAlpha = 0.82;
    ctx.font = "600 38px Tajawal, system-ui, sans-serif";
    ctx.fillText("@nooralawwaleen", W / 2, H - 138);
    ctx.globalAlpha = 1;
  }
  function posterBlob(cb) {
    if (!poster.canvas) return;
    if (poster.canvas.toBlob) poster.canvas.toBlob(cb, "image/png");
    else {
      var bin = atob(poster.canvas.toDataURL("image/png").split(",")[1]);
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      cb(new Blob([arr], { type: "image/png" }));
    }
  }
  function downloadPoster() {
    posterBlob(function (blob) {
      if (!blob) return;
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "athar-dua-" + DUAS[poster.dua].id + ".png";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
  }
  function sharePoster(statusEl) {
    posterBlob(function (blob) {
      if (!blob) return;
      var file = null;
      try { file = new File([blob], "athar-dua-" + DUAS[poster.dua].id + ".png", { type: "image/png" }); }
      catch (e) { file = null; }
      var data = file ? { files: [file], title: DUAS[poster.dua].tAr, text: DUAS[poster.dua].ar } : null;
      if (data && navigator.canShare && navigator.canShare(data) && navigator.share) {
        navigator.share(data).catch(function (err) {
          if (err && err.name === "AbortError") return; /* ألغى المستخدم بنفسه */
          downloadPoster();
          if (statusEl) statusEl.textContent = t("shareFail");
        });
      } else {
        downloadPoster();
        if (statusEl) statusEl.textContent = t("shareFail");
      }
    });
  }
  function renderPoster() {
    var sec = sections["dua-poster"];
    if (!sec) return;
    var L = lang(), dua = DUAS[poster.dua];
    var duaChips = DUAS.map(function (d, i) {
      return '<button type="button" class="nd-chip' + (i === poster.dua ? " nd-on" : "") +
        '" data-nd-dua="' + i + '">' + esc(L === "en" ? d.tEn : d.tAr) + "</button>";
    }).join("");
    var designChips = t("designs").map(function (name, i) {
      return '<button type="button" class="nd-chip' + (i === poster.design ? " nd-on" : "") +
        '" data-nd-design="' + i + '">' + esc(name) + "</button>";
    }).join("");
    sec.innerHTML =
      "<h2>" + esc(t("posterH")) + "</h2>" +
      '<p class="sub">' + esc(t("posterSub")) + "</p>" +
      '<div class="nd-label">' + esc(t("pickDua")) + "</div>" +
      '<div class="nd-chips">' + duaChips +
      '<button type="button" class="nd-chip" id="ndRandom">' + esc(t("randomDua")) + "</button></div>" +
      '<div class="nd-label">' + esc(t("pickDesign")) + "</div>" +
      '<div class="nd-chips">' + designChips + "</div>" +
      '<div class="nd-poster-wrap"><canvas id="ndCanvas" width="1080" height="1920" ' +
      'role="img" aria-label="' + esc(dua.ar) + '"></canvas></div>' +
      '<p class="nd-src">' + esc(t("source")) + ": " + esc(L === "en" ? dua.srcEn : dua.srcAr) + "</p>" +
      '<div class="nd-actions">' +
      '<button type="button" class="nd-btn" id="ndShare">' + esc(t("share")) + "</button>" +
      '<button type="button" class="nd-btn nd-ghost" id="ndDownload">' + esc(t("download")) + "</button></div>" +
      '<p class="nd-status" id="ndPosterStatus" role="status"></p>';
    poster.canvas = sec.querySelector("#ndCanvas");
    drawPoster();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { drawPoster(); });
    }
    sec.querySelectorAll("[data-nd-dua]").forEach(function (b) {
      b.onclick = function () { poster.dua = parseInt(b.getAttribute("data-nd-dua"), 10) || 0; renderPoster(); };
    });
    sec.querySelectorAll("[data-nd-design]").forEach(function (b) {
      b.onclick = function () { poster.design = parseInt(b.getAttribute("data-nd-design"), 10) || 0; renderPoster(); };
    });
    sec.querySelector("#ndRandom").onclick = function () {
      var next = poster.dua;
      while (DUAS.length > 1 && next === poster.dua) next = Math.floor(Math.random() * DUAS.length);
      poster.dua = next; renderPoster();
    };
    sec.querySelector("#ndShare").onclick = function () {
      sharePoster(sec.querySelector("#ndPosterStatus"));
    };
    sec.querySelector("#ndDownload").onclick = downloadPoster;
  }

  /* ---------------- 3) المسبحة الذكية ---------------- */
  function curDhikr() {
    return DHIKR.filter(function (d) { return d.id === tb.dhikr; })[0] || DHIKR[0];
  }
  function renderTasbih() {
    var sec = sections.tasbih;
    if (!sec) return;
    var cur = curDhikr(), p = tb.per[cur.id];
    var pct = tb.target ? Math.min(100, Math.round(p.count * 100 / tb.target)) : 0;
    var chips = DHIKR.map(function (d) {
      return '<button type="button" class="nd-chip' + (d.id === tb.dhikr ? " nd-on" : "") +
        '" data-nd-dhikr="' + d.id + '" dir="rtl" lang="ar">' + esc(d.ar) + "</button>";
    }).join("");
    var targets = TARGETS.map(function (tg) {
      return '<button type="button" class="nd-chip nd-target' + (tg === tb.target ? " nd-on" : "") +
        '" data-nd-target="' + tg + '">' + tg + "</button>";
    }).join("");
    var perRows = DHIKR.map(function (d) {
      return '<div class="nd-per-row"><span class="nd-per-ar" dir="rtl" lang="ar">' + esc(d.ar) +
        "</span><span>" + tb.per[d.id].total + " · " + esc(t("rounds")) + " " +
        tb.per[d.id].rounds + "</span></div>";
    }).join("");
    sec.innerHTML =
      "<h2>" + esc(t("tasbihH")) + "</h2>" +
      '<p class="sub">' + esc(t("tasbihSub")) + "</p>" +
      '<div class="nd-tasbih">' +
      '<div class="nd-chips">' + chips + "</div>" +
      '<div class="nd-ring" id="ndRing" style="--nd-p:' + pct + '">' +
      '<button type="button" class="nd-big" id="ndBig" aria-label="' + esc(t("tap")) + '">' +
      '<span class="nd-big-d" dir="rtl" lang="ar">' + esc(cur.ar) + "</span>" +
      '<span class="nd-big-n" id="ndCount">' + p.count + "</span>" +
      '<span class="nd-big-t">/ ' + tb.target + "</span></button></div>" +
      (roundMsg ? '<div class="nd-banner" role="status">' + esc(roundMsg) + "</div>" : "") +
      '<div class="nd-stats">' +
      '<div class="nd-stat"><b id="ndRounds">' + p.rounds + "</b><small>" + esc(t("rounds")) + "</small></div>" +
      '<div class="nd-stat"><b id="ndToday">' + (tb.days[dayKey()] || 0) + "</b><small>" + esc(t("today")) + "</small></div>" +
      '<div class="nd-stat"><b id="ndTotal">' + grandTotal() + "</b><small>" + esc(t("totalAll")) + "</small></div>" +
      '<div class="nd-stat"><b id="ndStreak">' + esc(t("days")(streakDays())) + "</b><small>" + esc(t("streak")) + "</small></div>" +
      "</div>" +
      '<div class="nd-label" style="color:#F2D492;text-align:center">' + esc(t("target")) + "</div>" +
      '<div class="nd-chips">' + targets + "</div>" +
      '<div class="nd-custom"><label for="ndCustom">' + esc(t("custom")) + "</label>" +
      '<input id="ndCustom" type="number" min="1" max="100000" inputmode="numeric" placeholder="' +
      esc(t("customPh")) + '" value="' + (TARGETS.indexOf(tb.target) >= 0 ? "" : tb.target) + '">' +
      '<button type="button" id="ndCustomApply">' + esc(t("apply")) + "</button></div>" +
      '<div class="nd-trow">' +
      '<label class="nd-vib"><input type="checkbox" id="ndVib"' + (tb.vibrate ? " checked" : "") + ">" +
      esc(t("vibrate")) + "</label>" +
      '<button type="button" class="nd-tbtn" id="ndResetCount">' + esc(t("resetCount")) + "</button>" +
      '<button type="button" class="nd-tbtn" id="ndResetAll">' + esc(t("resetAll")) + "</button>" +
      "</div>" +
      '<div class="nd-per"><h4>' + esc(t("perDhikr")) + "</h4>" + perRows + "</div>" +
      "</div>";
    bindTasbih(sec);
  }
  function bindTasbih(sec) {
    sec.querySelectorAll("[data-nd-dhikr]").forEach(function (b) {
      b.onclick = function () {
        tb.dhikr = b.getAttribute("data-nd-dhikr"); roundMsg = ""; saveTb(); renderTasbih();
      };
    });
    sec.querySelectorAll("[data-nd-target]").forEach(function (b) {
      b.onclick = function () {
        tb.target = parseInt(b.getAttribute("data-nd-target"), 10) || 33;
        roundMsg = ""; saveTb(); renderTasbih();
      };
    });
    sec.querySelector("#ndCustomApply").onclick = function () {
      var v = parseInt(sec.querySelector("#ndCustom").value, 10);
      if (v >= 1 && v <= 100000) { tb.target = v; roundMsg = ""; saveTb(); renderTasbih(); }
    };
    sec.querySelector("#ndVib").onchange = function (e) {
      tb.vibrate = !!e.target.checked; saveTb();
      if (tb.vibrate) buzz(20);
    };
    sec.querySelector("#ndResetCount").onclick = function () {
      tb.per[tb.dhikr].count = 0; roundMsg = ""; saveTb(); renderTasbih();
    };
    sec.querySelector("#ndResetAll").onclick = function () {
      if (!window.confirm(t("resetAllConfirm"))) return;
      DHIKR.forEach(function (d) { tb.per[d.id] = blankDhikr(); });
      tb.days = {}; roundMsg = ""; saveTb(); renderTasbih();
    };
    sec.querySelector("#ndBig").onclick = function () {
      var p = tb.per[tb.dhikr];
      p.count++; p.total++;
      var today = dayKey();
      tb.days[today] = (tb.days[today] || 0) + 1;
      var doneRound = p.count >= tb.target;
      if (doneRound) {
        p.rounds++; p.count = 0;
        roundMsg = t("roundDone")(p.rounds);
        if (tb.vibrate) buzz([50, 70, 50, 70, 90]);
      } else if (tb.vibrate) {
        buzz(p.count % 33 === 0 ? 35 : 12);
      }
      saveTb();
      if (doneRound) {
        renderTasbih();
        var nb = sec.querySelector("#ndBig");
        if (nb) nb.focus({ preventScroll: true });
      } else {
        /* تحديث خفيف دون إعادة رسم حتى لا يفقد الزر التركيز أثناء العدّ السريع */
        sec.querySelector("#ndCount").textContent = p.count;
        sec.querySelector("#ndRing").style.setProperty("--nd-p",
          Math.min(100, Math.round(p.count * 100 / tb.target)));
        sec.querySelector("#ndToday").textContent = tb.days[today];
        sec.querySelector("#ndTotal").textContent = grandTotal();
        sec.querySelector("#ndStreak").textContent = t("days")(streakDays());
      }
    };
  }

  /* ---------------- التوجيه ---------------- */
  var ROUTES = {
    "names": { render: renderNames, titleAr: "أسماء الله الحسنى", titleEn: "99 Names of Allah" },
    "dua-poster": { render: renderPoster, titleAr: "أدعية مصوّرة", titleEn: "Dua Posters" },
    "tasbih": { render: renderTasbih, titleAr: "المسبحة الذكية", titleEn: "Smart Tasbih" }
  };
  function parseHash() {
    var m = (location.hash || "").match(/^#\/(names|dua-poster|tasbih)\/?$/);
    return m ? m[1] : null;
  }
  function applyRoute(scroll) {
    var route = parseHash();
    if (!route || !sections[route]) {
      Object.keys(sections).forEach(function (k) { sections[k].classList.remove("active"); });
      return;
    }
    document.querySelectorAll("[data-page]").forEach(function (el) {
      el.classList.toggle("active", el === sections[route]);
    });
    document.querySelectorAll("[data-page-link]").forEach(function (a) {
      var on = a.getAttribute("data-page-link") === "worship";
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.title = (lang() === "en" ? ROUTES[route].titleEn : ROUTES[route].titleAr) +
      " · " + (lang() === "en" ? "Athar" : "أَثَر");
    ROUTES[route].render();
    if (scroll) window.scrollTo(0, 0);
  }
  function renderAll() {
    renderDailyCards();
    renderHubTiles();
    var route = parseHash();
    if (route && ROUTES[route]) ROUTES[route].render();
  }

  function init() {
    var main = document.querySelector("main");
    if (!main) return;
    injectStyle();
    loadTb();
    Object.keys(ROUTES).forEach(function (route) {
      var sec = document.createElement("section");
      sec.className = "section page nd-page";
      sec.id = "nd-" + route;
      sec.setAttribute("data-page", route);
      main.appendChild(sec);
      sections[route] = sec;
    });
    injectDailyCards();
    renderHubTiles();
    window.addEventListener("hashchange", function () {
      /* بعد راوتر app.js إن سجّل معالجه بعدنا */
      setTimeout(function () { applyRoute(true); }, 0);
    });
    var langBtn = document.getElementById("langBtn");
    if (langBtn) langBtn.addEventListener("click", function () {
      setTimeout(renderAll, 0);
    });
    if (window.MutationObserver) {
      var lastLang = lang();
      new MutationObserver(function () {
        if (lang() !== lastLang) { lastLang = lang(); renderAll(); }
      }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "dir"] });
    }
    /* دخول مباشر على أحد مساراتنا قبل/بعد إقلاع app.js */
    setTimeout(function () { applyRoute(false); }, 0);
    setTimeout(function () { applyRoute(false); }, 350);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
