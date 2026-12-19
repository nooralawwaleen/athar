/* أَثَر — الأذكار والأدعية الموسّعة (adhkar-plus)
   وحدة مستقلة: تُحقن كقسم data-page="adhkar-plus" داخل <main>،
   وبطاقة في مركز «عبادة» (#worship .hub-tiles)، وتظهر حصريًا على
   #/adhkar-plus أو #/adhkar-plus/<category>.
   أذكار الصباح والمساء ليست هنا (موجودة في app.js على #/adhkar) —
   هذه الوحدة تربط إليها فقط ولا تكرّرها.
   النصوص: أدعية قرآنية وأذكار مشهورة من حصن المسلم والصحيحين فقط،
   والمصدر باسم الكتاب (والسورة للأدعية القرآنية) بلا أرقام مخترعة.
   التقدّم يُحفظ لكل يوم في localStorage: athar-adhkar-plus-v1
   اللغة من localStorage: athar-lang (ar افتراضيًا، en للإنجليزية). */
(function () {
  "use strict";
  if (window.__atharAdhkarPlus) return;
  window.__atharAdhkarPlus = true;

  /* ---------------- البيانات ----------------
     n = عدد التكرار المأثور (1 حيث لا عدد منصوصًا عليه).
     tAr/tEn = المناسبة. srcAr/srcEn = المصدر باسم الكتاب. */
  var CATS = [
  { id: "sleep", icon: "🌙", ar: "أذكار النوم", en: "Before Sleep",
    subAr: "ما يقوله المسلم إذا أوى إلى فراشه", subEn: "What to say when going to bed",
    items: [
    { id: "bismika", n: 1, tAr: "عند النوم", tEn: "When going to sleep",
      ar: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
      en: "In Your name, O Allah, I die and I live.",
      srcAr: "صحيح البخاري · حصن المسلم", srcEn: "Sahih al-Bukhari · Hisn al-Muslim" },
    { id: "aslamtu", n: 1, tAr: "آخر ما يقول قبل النوم", tEn: "The last words before sleep",
      ar: "اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ، وَفَوَّضْتُ أَمْرِي إِلَيْكَ، وَوَجَّهْتُ وَجْهِي إِلَيْكَ، وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ، رَغْبَةً وَرَهْبَةً إِلَيْكَ، لَا مَلْجَأَ وَلَا مَنْجَا مِنْكَ إِلَّا إِلَيْكَ، آمَنْتُ بِكِتَابِكَ الَّذِي أَنْزَلْتَ، وَبِنَبِيِّكَ الَّذِي أَرْسَلْتَ",
      en: "O Allah, I submit myself to You, entrust my affair to You, turn my face to You, and lay my back down relying on You, in hope and fear of You. There is no refuge and no escape from You except to You. I believe in Your Book which You revealed, and in Your Prophet whom You sent.",
      srcAr: "متفق عليه · حصن المسلم", srcEn: "Agreed upon (al-Bukhari & Muslim) · Hisn al-Muslim" },
    { id: "subhan33", n: 33, tAr: "تسبيح فاطمة رضي الله عنها عند النوم", tEn: "Fatima's tasbih before sleep",
      ar: "سُبْحَانَ اللَّهِ",
      en: "Glory be to Allah.",
      srcAr: "متفق عليه · حصن المسلم", srcEn: "Agreed upon (al-Bukhari & Muslim) · Hisn al-Muslim" },
    { id: "hamd33", n: 33, tAr: "تسبيح فاطمة رضي الله عنها عند النوم", tEn: "Fatima's tasbih before sleep",
      ar: "الْحَمْدُ لِلَّهِ",
      en: "All praise belongs to Allah.",
      srcAr: "متفق عليه · حصن المسلم", srcEn: "Agreed upon (al-Bukhari & Muslim) · Hisn al-Muslim" },
    { id: "akbar34", n: 34, tAr: "تسبيح فاطمة رضي الله عنها عند النوم", tEn: "Fatima's tasbih before sleep",
      ar: "اللَّهُ أَكْبَرُ",
      en: "Allah is the Greatest.",
      srcAr: "متفق عليه · حصن المسلم", srcEn: "Agreed upon (al-Bukhari & Muslim) · Hisn al-Muslim" },
    { id: "qini", n: 3, tAr: "عند النوم", tEn: "When going to sleep",
      ar: "اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ",
      en: "O Allah, shield me from Your punishment on the Day You resurrect Your servants.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "hamd-awana", n: 1, tAr: "عند النوم", tEn: "When going to sleep",
      ar: "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَكَفَانَا وَآوَانَا، فَكَمْ مِمَّنْ لَا كَافِيَ لَهُ وَلَا مُؤْوِيَ",
      en: "Praise be to Allah who fed us, gave us drink, sufficed us and sheltered us — for how many have no one to suffice or shelter them.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "wadatu", n: 1, tAr: "إذا استيقظ من الليل أو وضع جنبه", tEn: "Laying down one's side",
      ar: "اللَّهُمَّ بِاسْمِكَ وَضَعْتُ جَنْبِي وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ",
      en: "O Allah, in Your name I lay down my side and by You I raise it. If You hold back my soul, have mercy on it; and if You release it, guard it as You guard Your righteous servants.",
      srcAr: "متفق عليه · حصن المسلم", srcEn: "Agreed upon (al-Bukhari & Muslim) · Hisn al-Muslim" }
    ] },
  { id: "after-prayer", icon: "🤲", ar: "أذكار بعد الصلاة", en: "After Prayer",
    subAr: "أذكار دبر كل صلاة مكتوبة", subEn: "Remembrances after every obligatory prayer",
    items: [
    { id: "istighfar3", n: 3, tAr: "أول ما يقول بعد السلام", tEn: "First words after the salam",
      ar: "أَسْتَغْفِرُ اللَّهَ",
      en: "I seek Allah's forgiveness.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "antas-salam", n: 1, tAr: "بعد السلام من الصلاة", tEn: "After finishing the prayer",
      ar: "اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ",
      en: "O Allah, You are Peace and from You comes all peace. Blessed are You, O Possessor of majesty and honour.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "tahlil-jadd", n: 1, tAr: "بعد السلام من الصلاة", tEn: "After finishing the prayer",
      ar: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ",
      en: "None is worthy of worship but Allah alone, with no partner. To Him belongs the kingdom and all praise, and He is able to do all things. O Allah, none can withhold what You give, and none can give what You withhold, and the fortune of the fortunate avails nothing against You.",
      srcAr: "متفق عليه · حصن المسلم", srcEn: "Agreed upon (al-Bukhari & Muslim) · Hisn al-Muslim" },
    { id: "subhan33", n: 33, tAr: "التسبيح دبر الصلاة", tEn: "Tasbih after prayer",
      ar: "سُبْحَانَ اللَّهِ",
      en: "Glory be to Allah.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "hamd33", n: 33, tAr: "التسبيح دبر الصلاة", tEn: "Tasbih after prayer",
      ar: "الْحَمْدُ لِلَّهِ",
      en: "All praise belongs to Allah.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "akbar33", n: 33, tAr: "التسبيح دبر الصلاة", tEn: "Tasbih after prayer",
      ar: "اللَّهُ أَكْبَرُ",
      en: "Allah is the Greatest.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "ainni", n: 1, tAr: "وصية النبي ﷺ لمعاذ دبر كل صلاة", tEn: "The Prophet's counsel to Mu'adh after every prayer",
      ar: "اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ",
      en: "O Allah, help me to remember You, thank You, and worship You excellently.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" }
    ] },
  { id: "travel", icon: "✈️", ar: "أذكار السفر", en: "Travel",
    subAr: "دعاء السفر والوداع ودخول البلدان", subEn: "Duas for travelling, farewell, and entering towns",
    items: [
    { id: "safar", n: 1, tAr: "دعاء السفر عند ركوب وسيلة السفر", tEn: "The travel dua when setting out",
      ar: "اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ، وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ، اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَذَا وَاطْوِ عَنَّا بُعْدَهُ، اللَّهُمَّ أَنْتَ الصَّاحِبُ فِي السَّفَرِ وَالْخَلِيفَةُ فِي الْأَهْلِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ وَعْثَاءِ السَّفَرِ وَكَآبَةِ الْمَنْظَرِ وَسُوءِ الْمُنْقَلَبِ فِي الْمَالِ وَالْأَهْلِ",
      en: "Allah is the Greatest, Allah is the Greatest, Allah is the Greatest. Glory be to Him who subjected this to us, though we could never have subdued it, and to our Lord we shall surely return. O Allah, we ask You on this journey of ours for righteousness and piety, and deeds that please You. O Allah, make this journey easy for us and fold up its distance. O Allah, You are the Companion on the journey and the Guardian over the family. O Allah, I seek refuge in You from the hardship of travel, from distressing sights, and from an evil return in wealth and family.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "wada-din", n: 1, tAr: "دعاء المقيم للمسافر عند الوداع", tEn: "Bidding farewell to a traveller",
      ar: "أَسْتَوْدِعُ اللَّهَ دِينَكَ وَأَمَانَتَكَ وَخَوَاتِيمَ عَمَلِكَ",
      en: "I entrust to Allah your religion, your trust, and the final deeds of your life.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "wada-kum", n: 1, tAr: "دعاء المسافر للمقيمين عند الوداع", tEn: "The traveller bidding farewell",
      ar: "أَسْتَوْدِعُكُمُ اللَّهَ الَّذِي لَا تَضِيعُ وَدَائِعُهُ",
      en: "I entrust you to Allah, with whom trusts are never lost.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "qarya", n: 1, tAr: "دعاء دخول قرية أو بلد", tEn: "Entering a town or village",
      ar: "اللَّهُمَّ رَبَّ السَّمَاوَاتِ السَّبْعِ وَمَا أَظْلَلْنَ، وَرَبَّ الْأَرَضِينَ السَّبْعِ وَمَا أَقْلَلْنَ، وَرَبَّ الشَّيَاطِينِ وَمَا أَضْلَلْنَ، وَرَبَّ الرِّيَاحِ وَمَا ذَرَيْنَ، أَسْأَلُكَ خَيْرَ هَذِهِ الْقَرْيَةِ وَخَيْرَ أَهْلِهَا وَخَيْرَ مَا فِيهَا، وَأَعُوذُ بِكَ مِنْ شَرِّهَا وَشَرِّ أَهْلِهَا وَشَرِّ مَا فِيهَا",
      en: "O Allah, Lord of the seven heavens and all they shade, Lord of the seven earths and all they carry, Lord of the devils and all they mislead, and Lord of the winds and all they scatter: I ask You for the good of this town, the good of its people and the good within it, and I seek refuge in You from its evil, the evil of its people and the evil within it.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "sami", n: 1, tAr: "إذا كان في سفر وأسحر", tEn: "On a journey before dawn",
      ar: "سَمِعَ سَامِعٌ بِحَمْدِ اللَّهِ وَحُسْنِ بَلَائِهِ عَلَيْنَا، رَبَّنَا صَاحِبْنَا وَأَفْضِلْ عَلَيْنَا، عَائِذًا بِاللَّهِ مِنَ النَّارِ",
      en: "May a witness bear witness to our praise of Allah and His gracious favour upon us. Our Lord, accompany us and bestow Your bounty on us, as I seek refuge in Allah from the Fire.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "akbar-up", n: 1, tAr: "إذا صعد مرتفعًا في السفر", tEn: "Ascending high ground while travelling",
      ar: "اللَّهُ أَكْبَرُ",
      en: "Allah is the Greatest.",
      srcAr: "صحيح البخاري · حصن المسلم", srcEn: "Sahih al-Bukhari · Hisn al-Muslim" },
    { id: "subhan-down", n: 1, tAr: "إذا نزل واديًا في السفر", tEn: "Descending into a valley while travelling",
      ar: "سُبْحَانَ اللَّهِ",
      en: "Glory be to Allah.",
      srcAr: "صحيح البخاري · حصن المسلم", srcEn: "Sahih al-Bukhari · Hisn al-Muslim" }
    ] },
  { id: "home-mosque", icon: "🕌", ar: "دخول وخروج البيت والمسجد", en: "Home & Mosque",
    subAr: "أذكار الدخول والخروج اليومية", subEn: "Daily duas for entering and leaving",
    items: [
    { id: "enter-home", n: 1, tAr: "دعاء دخول البيت", tEn: "Entering the home",
      ar: "اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ الْمَوْلِجِ وَخَيْرَ الْمَخْرَجِ، بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا",
      en: "O Allah, I ask You for the best entering and the best leaving. In Allah's name we enter, in Allah's name we leave, and upon Allah our Lord we rely.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "leave-home", n: 1, tAr: "دعاء الخروج من البيت", tEn: "Leaving the home",
      ar: "بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
      en: "In Allah's name; I rely upon Allah, and there is no might and no power except with Allah.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "enter-mosque", n: 1, tAr: "دعاء دخول المسجد", tEn: "Entering the mosque",
      ar: "أَعُوذُ بِاللَّهِ الْعَظِيمِ، وَبِوَجْهِهِ الْكَرِيمِ، وَسُلْطَانِهِ الْقَدِيمِ، مِنَ الشَّيْطَانِ الرَّجِيمِ، بِسْمِ اللَّهِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
      en: "I seek refuge in Allah the Magnificent, in His noble Face and His eternal authority, from the accursed devil. In Allah's name, and blessings and peace be upon the Messenger of Allah. O Allah, open for me the doors of Your mercy.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "leave-mosque", n: 1, tAr: "دعاء الخروج من المسجد", tEn: "Leaving the mosque",
      ar: "بِسْمِ اللَّهِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ، اللَّهُمَّ اعْصِمْنِي مِنَ الشَّيْطَانِ الرَّجِيمِ",
      en: "In Allah's name, and blessings and peace be upon the Messenger of Allah. O Allah, I ask You of Your bounty. O Allah, protect me from the accursed devil.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" }
    ] },
  { id: "food", icon: "🍽️", ar: "أذكار الطعام", en: "Food & Drink",
    subAr: "قبل الطعام وبعده ودعاء الضيف والصائم", subEn: "Before and after eating, for guests and fasting",
    items: [
    { id: "bismillah", n: 1, tAr: "قبل الطعام", tEn: "Before eating",
      ar: "بِسْمِ اللَّهِ",
      en: "In Allah's name.",
      srcAr: "متفق عليه · حصن المسلم", srcEn: "Agreed upon (al-Bukhari & Muslim) · Hisn al-Muslim" },
    { id: "forgot", n: 1, tAr: "إذا نسي التسمية في أول الطعام", tEn: "If one forgets to say it at the start",
      ar: "بِسْمِ اللَّهِ فِي أَوَّلِهِ وَآخِرِهِ",
      en: "In Allah's name, at its beginning and its end.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "ataamani", n: 1, tAr: "بعد الفراغ من الطعام", tEn: "After finishing a meal",
      ar: "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ",
      en: "Praise be to Allah who fed me this and provided it for me, with no might or power from myself.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "hamdan-kathiran", n: 1, tAr: "بعد الفراغ من الطعام", tEn: "After finishing a meal",
      ar: "الْحَمْدُ لِلَّهِ حَمْدًا كَثِيرًا طَيِّبًا مُبَارَكًا فِيهِ، غَيْرَ مَكْفِيٍّ وَلَا مُوَدَّعٍ وَلَا مُسْتَغْنًى عَنْهُ رَبَّنَا",
      en: "Praise be to Allah — abundant, pure and blessed praise; never enough, never forsaken, and never dispensable, O our Lord.",
      srcAr: "صحيح البخاري · حصن المسلم", srcEn: "Sahih al-Bukhari · Hisn al-Muslim" },
    { id: "barik-lahum", n: 1, tAr: "دعاء الضيف لصاحب الطعام", tEn: "The guest's dua for the host",
      ar: "اللَّهُمَّ بَارِكْ لَهُمْ فِيمَا رَزَقْتَهُمْ، وَاغْفِرْ لَهُمْ وَارْحَمْهُمْ",
      en: "O Allah, bless them in what You have provided them, forgive them and have mercy on them.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "aftara", n: 1, tAr: "دعاء لمن أفطر عنده", tEn: "For one at whose home you break your fast",
      ar: "أَفْطَرَ عِنْدَكُمُ الصَّائِمُونَ، وَأَكَلَ طَعَامَكُمُ الْأَبْرَارُ، وَصَلَّتْ عَلَيْكُمُ الْمَلَائِكَةُ",
      en: "May the fasting break their fast with you, may the righteous eat your food, and may the angels send blessings upon you.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "atim", n: 1, tAr: "دعاء لمن أطعمك أو سقاك", tEn: "For one who fed or gave you drink",
      ar: "اللَّهُمَّ أَطْعِمْ مَنْ أَطْعَمَنِي، وَاسْقِ مَنْ سَقَانِي",
      en: "O Allah, feed the one who fed me and give drink to the one who gave me drink.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "dhahaba", n: 1, tAr: "دعاء الصائم عند الإفطار", tEn: "The fasting person's dua at iftar",
      ar: "ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ",
      en: "The thirst has gone, the veins are moistened, and the reward is confirmed, if Allah wills.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" }
    ] },
  { id: "anxiety", icon: "🕊️", ar: "أدعية الهم والحزن", en: "Anxiety & Grief",
    subAr: "دعاء الكرب وتفريج الهم من القرآن والسنة", subEn: "Duas for distress and relief from the Qur'an and Sunnah",
    items: [
    { id: "karb", n: 1, tAr: "دعاء الكرب", tEn: "The dua for distress",
      ar: "لَا إِلَهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ السَّمَاوَاتِ وَرَبُّ الْأَرْضِ وَرَبُّ الْعَرْشِ الْكَرِيمِ",
      en: "None is worthy of worship but Allah, the Magnificent, the Forbearing. None is worthy of worship but Allah, Lord of the mighty Throne. None is worthy of worship but Allah, Lord of the heavens, Lord of the earth, and Lord of the noble Throne.",
      srcAr: "متفق عليه · حصن المسلم", srcEn: "Agreed upon (al-Bukhari & Muslim) · Hisn al-Muslim" },
    { id: "yunus", n: 1, tAr: "دعوة يونس عليه السلام في بطن الحوت", tEn: "Yunus's supplication in the whale",
      ar: "لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ ۖ إِنِّي كُنتُ مِنَ الظَّالِمِينَ",
      en: "There is no god but You; glory be to You. Indeed, I was among the wrongdoers.",
      srcAr: "القرآن — سورة الأنبياء · حصن المسلم", srcEn: "Qur'an — Surah al-Anbiya · Hisn al-Muslim" },
    { id: "hasbuna", n: 1, tAr: "عند الشدائد", tEn: "In times of hardship",
      ar: "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ",
      en: "Allah is sufficient for us, and He is the best Disposer of affairs.",
      srcAr: "القرآن — سورة آل عمران", srcEn: "Qur'an — Surah Aal-e-Imran" },
    { id: "ufawwidu", n: 1, tAr: "تفويض الأمر إلى الله", tEn: "Entrusting one's affair to Allah",
      ar: "وَأُفَوِّضُ أَمْرِي إِلَى اللَّهِ ۚ إِنَّ اللَّهَ بَصِيرٌ بِالْعِبَادِ",
      en: "And I entrust my affair to Allah. Indeed, Allah is All-Seeing of His servants.",
      srcAr: "القرآن — سورة غافر", srcEn: "Qur'an — Surah Ghafir" },
    { id: "rahmataka", n: 1, tAr: "دعاء المكروب", tEn: "Dua of the distressed",
      ar: "اللَّهُمَّ رَحْمَتَكَ أَرْجُو، فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ، وَأَصْلِحْ لِي شَأْنِي كُلَّهُ، لَا إِلَهَ إِلَّا أَنْتَ",
      en: "O Allah, Your mercy is what I hope for, so do not leave me to myself for the blink of an eye, and set right all of my affair. None is worthy of worship but You.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "quran-rabi", n: 1, tAr: "دعاء الهم والحزن", tEn: "Dua against anxiety and grief",
      ar: "اللَّهُمَّ إِنِّي عَبْدُكَ وَابْنُ عَبْدِكَ وَابْنُ أَمَتِكَ، نَاصِيَتِي بِيَدِكَ، مَاضٍ فِيَّ حُكْمُكَ، عَدْلٌ فِيَّ قَضَاؤُكَ، أَسْأَلُكَ بِكُلِّ اسْمٍ هُوَ لَكَ سَمَّيْتَ بِهِ نَفْسَكَ، أَوْ أَنْزَلْتَهُ فِي كِتَابِكَ، أَوْ عَلَّمْتَهُ أَحَدًا مِنْ خَلْقِكَ، أَوِ اسْتَأْثَرْتَ بِهِ فِي عِلْمِ الْغَيْبِ عِنْدَكَ، أَنْ تَجْعَلَ الْقُرْآنَ رَبِيعَ قَلْبِي، وَنُورَ صَدْرِي، وَجَلَاءَ حُزْنِي، وَذَهَابَ هَمِّي",
      en: "O Allah, I am Your servant, son of Your servant and son of Your maidservant. My forelock is in Your hand; Your judgement over me is carried out, and Your decree over me is just. I ask You by every name that is Yours — by which You named Yourself, or revealed in Your Book, or taught any of Your creation, or kept to Yourself in the knowledge of the unseen with You — to make the Qur'an the spring of my heart, the light of my chest, the remover of my grief and the dispeller of my anxiety.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "ishrah", n: 1, tAr: "دعاء موسى عليه السلام", tEn: "Musa's supplication",
      ar: "رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي ۝ وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي ۝ يَفْقَهُوا قَوْلِي",
      en: "My Lord, expand for me my chest, ease for me my task, and untie the knot from my tongue, that they may understand my speech.",
      srcAr: "القرآن — سورة طه", srcEn: "Qur'an — Surah Ta-Ha" }
    ] },
  { id: "illness", icon: "🌿", ar: "أدعية المرض والشفاء", en: "Illness & Healing",
    subAr: "الرقية ودعاء عيادة المريض", subEn: "Ruqyah and duas when visiting the sick",
    items: [
    { id: "rabb-an-nas", n: 1, tAr: "رقية المريض", tEn: "Ruqyah for the sick",
      ar: "اللَّهُمَّ رَبَّ النَّاسِ، أَذْهِبِ الْبَأْسَ، اشْفِ أَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا",
      en: "O Allah, Lord of mankind, remove the affliction. Heal, for You are the Healer; there is no healing except Your healing — a healing that leaves behind no illness.",
      srcAr: "متفق عليه · حصن المسلم", srcEn: "Agreed upon (al-Bukhari & Muslim) · Hisn al-Muslim" },
    { id: "asalullah7", n: 7, tAr: "دعاء عيادة المريض", tEn: "Visiting the sick",
      ar: "أَسْأَلُ اللَّهَ الْعَظِيمَ رَبَّ الْعَرْشِ الْعَظِيمِ أَنْ يَشْفِيَكَ",
      en: "I ask Allah the Magnificent, Lord of the mighty Throne, to heal you.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "bismillah-arqik", n: 1, tAr: "رقية جبريل عليه السلام", tEn: "Jibril's ruqyah",
      ar: "بِسْمِ اللَّهِ أَرْقِيكَ، مِنْ كُلِّ شَيْءٍ يُؤْذِيكَ، مِنْ شَرِّ كُلِّ نَفْسٍ أَوْ عَيْنِ حَاسِدٍ اللَّهُ يَشْفِيكَ، بِسْمِ اللَّهِ أَرْقِيكَ",
      en: "In Allah's name I perform ruqyah for you, from everything that harms you — from the evil of every soul or envious eye, may Allah heal you. In Allah's name I perform ruqyah for you.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "uidhuka", n: 1, tAr: "رقية الأطفال والمريض", tEn: "Ruqyah for children and the sick",
      ar: "أُعِيذُكَ بِكَلِمَاتِ اللَّهِ التَّامَّةِ مِنْ كُلِّ شَيْطَانٍ وَهَامَّةٍ، وَمِنْ كُلِّ عَيْنٍ لَامَّةٍ",
      en: "I seek refuge for you in Allah's perfect words from every devil and poisonous creature, and from every harmful eye.",
      srcAr: "صحيح البخاري · حصن المسلم", srcEn: "Sahih al-Bukhari · Hisn al-Muslim" },
    { id: "qudratihi7", n: 7, tAr: "من وجد ألمًا في جسده: يقول بسم الله ثلاثًا ثم هذا سبعًا", tEn: "For pain in the body: say Bismillah three times, then this seven times",
      ar: "أَعُوذُ بِاللَّهِ وَقُدْرَتِهِ مِنْ شَرِّ مَا أَجِدُ وَأُحَاذِرُ",
      en: "I seek refuge in Allah and His power from the evil of what I feel and fear.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "massani", n: 1, tAr: "دعاء أيوب عليه السلام", tEn: "Ayyub's supplication",
      ar: "رَبِّ إِنِّي مَسَّنِيَ الضُّرُّ وَأَنتَ أَرْحَمُ الرَّاحِمِينَ",
      en: "My Lord, harm has touched me, and You are the Most Merciful of the merciful.",
      srcAr: "القرآن — سورة الأنبياء", srcEn: "Qur'an — Surah al-Anbiya" },
    { id: "yashfin", n: 1, tAr: "من دعاء إبراهيم عليه السلام", tEn: "From Ibrahim's supplication",
      ar: "وَإِذَا مَرِضْتُ فَهُوَ يَشْفِينِ",
      en: "And when I fall ill, it is He who heals me.",
      srcAr: "القرآن — سورة الشعراء", srcEn: "Qur'an — Surah ash-Shu'ara" },
    { id: "la-bas", n: 1, tAr: "ما يقال للمريض عند عيادته", tEn: "Said to the sick when visiting",
      ar: "لَا بَأْسَ، طَهُورٌ إِنْ شَاءَ اللَّهُ",
      en: "No harm — it is a purification, if Allah wills.",
      srcAr: "صحيح البخاري · حصن المسلم", srcEn: "Sahih al-Bukhari · Hisn al-Muslim" }
    ] },
  { id: "rizq", icon: "🌾", ar: "أدعية الرزق والدين", en: "Provision & Debt",
    subAr: "الرزق الحلال وقضاء الدين من القرآن والسنة", subEn: "Lawful provision and settling debts",
    items: [
    { id: "ikfini", n: 1, tAr: "دعاء قضاء الدين والغنى بالحلال", tEn: "For debt and sufficiency through the lawful",
      ar: "اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ",
      en: "O Allah, suffice me with what You made lawful over what You made unlawful, and enrich me by Your bounty over all besides You.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "iqdi", n: 1, tAr: "دعاء قضاء الدين", tEn: "Dua for settling debt",
      ar: "اللَّهُمَّ رَبَّ السَّمَاوَاتِ السَّبْعِ وَرَبَّ الْأَرْضِ وَرَبَّ الْعَرْشِ الْعَظِيمِ، رَبَّنَا وَرَبَّ كُلِّ شَيْءٍ، فَالِقَ الْحَبِّ وَالنَّوَى، وَمُنْزِلَ التَّوْرَاةِ وَالْإِنْجِيلِ وَالْفُرْقَانِ، أَعُوذُ بِكَ مِنْ شَرِّ كُلِّ شَيْءٍ أَنْتَ آخِذٌ بِنَاصِيَتِهِ، اللَّهُمَّ أَنْتَ الْأَوَّلُ فَلَيْسَ قَبْلَكَ شَيْءٌ، وَأَنْتَ الْآخِرُ فَلَيْسَ بَعْدَكَ شَيْءٌ، وَأَنْتَ الظَّاهِرُ فَلَيْسَ فَوْقَكَ شَيْءٌ، وَأَنْتَ الْبَاطِنُ فَلَيْسَ دُونَكَ شَيْءٌ، اقْضِ عَنَّا الدَّيْنَ وَأَغْنِنَا مِنَ الْفَقْرِ",
      en: "O Allah, Lord of the seven heavens, Lord of the earth and Lord of the mighty Throne; our Lord and Lord of all things, Splitter of the grain and the seed, Revealer of the Torah, the Gospel and the Criterion: I seek refuge in You from the evil of everything whose forelock You hold. O Allah, You are the First, so nothing is before You; You are the Last, so nothing is after You; You are the Most High, so nothing is above You; and You are the Most Near, so nothing is closer than You. Settle our debt for us and enrich us against poverty.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "maghram", n: 1, tAr: "الاستعاذة من المغرم (الدين)", tEn: "Seeking refuge from debt",
      ar: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْمَأْثَمِ وَالْمَغْرَمِ",
      en: "O Allah, I seek refuge in You from sin and from debt.",
      srcAr: "متفق عليه · حصن المسلم", srcEn: "Agreed upon (al-Bukhari & Muslim) · Hisn al-Muslim" },
    { id: "rabbana-atina", n: 1, tAr: "دعاء جامع لخيري الدنيا والآخرة", tEn: "A comprehensive dua for both worlds",
      ar: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
      en: "Our Lord, give us good in this world and good in the Hereafter, and shield us from the punishment of the Fire.",
      srcAr: "القرآن — سورة البقرة", srcEn: "Qur'an — Surah al-Baqarah" },
    { id: "faqir", n: 1, tAr: "دعاء موسى عليه السلام", tEn: "Musa's supplication",
      ar: "رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ",
      en: "My Lord, I am in need of whatever good You send down to me.",
      srcAr: "القرآن — سورة القصص", srcEn: "Qur'an — Surah al-Qasas" },
    { id: "nuh-istighfar", n: 1, tAr: "الاستغفار باب الرزق — من دعوة نوح عليه السلام", tEn: "Seeking forgiveness, a door to provision — from Nuh's call",
      ar: "فَقُلْتُ اسْتَغْفِرُوا رَبَّكُمْ إِنَّهُ كَانَ غَفَّارًا ۝ يُرْسِلِ السَّمَاءَ عَلَيْكُم مِّدْرَارًا ۝ وَيُمْدِدْكُم بِأَمْوَالٍ وَبَنِينَ وَيَجْعَل لَّكُمْ جَنَّاتٍ وَيَجْعَل لَّكُمْ أَنْهَارًا",
      en: "And I said: Seek forgiveness of your Lord; indeed He is ever Forgiving. He will send rain upon you in showers, and give you increase in wealth and children, and grant you gardens and grant you rivers.",
      srcAr: "القرآن — سورة نوح", srcEn: "Qur'an — Surah Nuh" },
    { id: "talaq", n: 1, tAr: "التقوى والرزق من حيث لا يحتسب", tEn: "Piety and provision from unexpected ways",
      ar: "وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا ۝ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ",
      en: "And whoever is mindful of Allah, He will make for him a way out, and provide for him from where he does not expect.",
      srcAr: "القرآن — سورة الطلاق", srcEn: "Qur'an — Surah at-Talaq" }
    ] },
  { id: "tasbih", icon: "📿", ar: "الاستغفار والتسبيح", en: "Istighfar & Tasbih",
    subAr: "أذكار مأثورة بعدّاد، ومسبحة حرة بالأسفل", subEn: "Sourced remembrances with counters, plus a free misbaha below",
    items: [
    { id: "astaghfir100", n: 100, tAr: "استغفار النبي ﷺ في اليوم", tEn: "The Prophet's daily seeking of forgiveness",
      ar: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ",
      en: "I seek Allah's forgiveness and I repent to Him.",
      srcAr: "متفق عليه · حصن المسلم", srcEn: "Agreed upon (al-Bukhari & Muslim) · Hisn al-Muslim" },
    { id: "astaghfir-azim", n: 1, tAr: "سيد الاستغفار بصيغة أخرى مأثورة", tEn: "A transmitted form of seeking forgiveness",
      ar: "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ وَأَتُوبُ إِلَيْهِ",
      en: "I seek the forgiveness of Allah the Magnificent, besides whom there is no god, the Ever-Living, the Sustainer of all, and I repent to Him.",
      srcAr: "حصن المسلم", srcEn: "Hisn al-Muslim" },
    { id: "subhan-adad", n: 3, tAr: "من جوامع التسبيح", tEn: "A comprehensive glorification",
      ar: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ",
      en: "Glory be to Allah and praise Him — as many times as His creation, as much as pleases Him, as heavy as His Throne, and as much as the ink of His words.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "arba", n: 1, tAr: "أحب الكلام إلى الله", tEn: "The most beloved words to Allah",
      ar: "سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ",
      en: "Glory be to Allah, all praise belongs to Allah, none is worthy of worship but Allah, and Allah is the Greatest.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "mizan", n: 1, tAr: "كلمات تملأ الميزان", tEn: "Words that fill the scale",
      ar: "الْحَمْدُ لِلَّهِ تَمْلَأُ الْمِيزَانَ، وَسُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ تَمْلَآنِ مَا بَيْنَ السَّمَاوَاتِ وَالْأَرْضِ",
      en: "Praise be to Allah fills the scale, and Glory be to Allah and Praise be to Allah fill what is between the heavens and the earth.",
      srcAr: "صحيح مسلم · حصن المسلم", srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "hawqala", n: 1, tAr: "كنز من كنوز الجنة", tEn: "A treasure of Paradise",
      ar: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
      en: "There is no might and no power except with Allah.",
      srcAr: "متفق عليه · حصن المسلم", srcEn: "Agreed upon (al-Bukhari & Muslim) · Hisn al-Muslim" },
    { id: "ibrahimiyya", n: 1, tAr: "الصلاة الإبراهيمية على النبي ﷺ", tEn: "The Ibrahimic blessings upon the Prophet ﷺ",
      ar: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ",
      en: "O Allah, send blessings upon Muhammad and the family of Muhammad, as You sent blessings upon Ibrahim and the family of Ibrahim; You are Praiseworthy, Glorious. O Allah, bless Muhammad and the family of Muhammad, as You blessed Ibrahim and the family of Ibrahim; You are Praiseworthy, Glorious.",
      srcAr: "متفق عليه · حصن المسلم", srcEn: "Agreed upon (al-Bukhari & Muslim) · Hisn al-Muslim" }
    ] }
  ];

  /* أذكار المسبحة الحرة */
  var MISBAHA = [
    { id: "subhan", ar: "سُبْحَانَ اللَّهِ", en: "Subhan Allah" },
    { id: "hamd", ar: "الْحَمْدُ لِلَّهِ", en: "Alhamdulillah" },
    { id: "akbar", ar: "اللَّهُ أَكْبَرُ", en: "Allahu Akbar" },
    { id: "tahlil", ar: "لَا إِلَهَ إِلَّا اللَّهُ", en: "La ilaha illa Allah" },
    { id: "istighfar", ar: "أَسْتَغْفِرُ اللَّهَ", en: "Astaghfirullah" },
    { id: "hawqala", ar: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ", en: "La hawla wa la quwwata illa billah" },
    { id: "salawat", ar: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ", en: "Allahumma salli 'ala Muhammad" }
  ];
  var TARGETS = [33, 100, 500, 0]; /* 0 = حر بلا هدف */

  /* ---------------- واجهة ونصوص ---------------- */
  var UI = {
    ar: { title: "📿 الأذكار والأدعية", sub: "أذكار موثقة من حصن المسلم والصحيحين وأدعية من القرآن، بعدّاد لكل ذكر. تقدّمك يُحفظ لليوم فقط ويتجدد غدًا.",
      morning: "🌅 أذكار الصباح والمساء بعدّاد — من حصن المسلم", pick: "اختر بابًا", items: "أذكار",
      tap: "اضغط للعدّ", done: "✅ تم", reset: "↺ إعادة", resetCat: "↺ إعادة عدّ هذا الباب",
      source: "المصدر", repeat: "× {n}", of: "{a} من {b}", catDone: "✅ أكملت هذا الباب اليوم، تقبل الله منك",
      back: "← كل الأبواب", misbaha: "📿 المسبحة الحرة", misbahaSub: "اختر ذكرًا وهدفًا، واضغط العداد الكبير",
      free: "حر", target: "الهدف", todayTotal: "مجموع اليوم", hubT: "الأذكار والأدعية", hubS: "النوم · السفر · الهم · مسبحة" },
    en: { title: "📿 Adhkar & Duas", sub: "Sourced remembrances from Hisn al-Muslim and the two Sahihs, and duas from the Qur'an, each with a counter. Progress is kept for today only and renews tomorrow.",
      morning: "🌅 Morning & evening adhkar with counter — from Hisn al-Muslim", pick: "Choose a category", items: "adhkar",
      tap: "Tap to count", done: "✅ Done", reset: "↺ Reset", resetCat: "↺ Reset this category",
      source: "Source", repeat: "× {n}", of: "{a} of {b}", catDone: "✅ You completed this category today — may Allah accept it from you",
      back: "← All categories", misbaha: "📿 Free Misbaha", misbahaSub: "Pick a dhikr and a target, then tap the big counter",
      free: "Free", target: "Target", todayTotal: "Today's total", hubT: "Adhkar & Duas", hubS: "Sleep · travel · anxiety · misbaha" }
  };

  function lang() {
    try { return localStorage.getItem("athar-lang") === "en" ? "en" : "ar"; }
    catch (e) { return "ar"; }
  }
  function t(k) { return UI[lang()][k] || k; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function dayKey() {
    var d = new Date(), p = function (x) { return (x < 10 ? "0" : "") + x; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  /* ---------------- الحالة اليومية ---------------- */
  var KEY = "athar-adhkar-plus-v1";
  var state = null;
  function loadState() {
    var today = dayKey(), raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { raw = null; }
    if (!raw || typeof raw !== "object") raw = {};
    var pref = (raw.misbaha && typeof raw.misbaha === "object") ? raw.misbaha : {};
    state = {
      day: today,
      counts: (raw.day === today && raw.counts && typeof raw.counts === "object") ? raw.counts : {},
      misbaha: {
        dhikr: MISBAHA.some(function (m) { return m.id === pref.dhikr; }) ? pref.dhikr : MISBAHA[0].id,
        target: TARGETS.indexOf(pref.target) >= 0 ? pref.target : 33,
        counts: (raw.day === today && pref.counts && typeof pref.counts === "object") ? pref.counts : {}
      }
    };
    return state;
  }
  function saveState() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function ensureToday() { if (!state || state.day !== dayKey()) loadState(); }
  function countOf(catId, itemId) {
    var c = state.counts[catId];
    return (c && typeof c[itemId] === "number") ? c[itemId] : 0;
  }
  function catProgress(cat) {
    var done = 0, total = 0, finished = 0;
    cat.items.forEach(function (it) {
      total += it.n;
      var n = Math.min(countOf(cat.id, it.id), it.n);
      done += n;
      if (n >= it.n) finished++;
    });
    return { done: done, total: total, finished: finished, complete: total > 0 && done >= total };
  }
  function catById(id) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i];
    return null;
  }

  /* ---------------- الأنماط (بادئة ax-) ---------------- */
  var CSS = [
    ".ax-page{max-width:880px}",
    ".ax-morning{display:block;text-align:center;margin:14px auto 4px;max-width:560px;padding:11px 16px;border:1px solid var(--line,rgba(122,90,18,.28));border-radius:14px;background:linear-gradient(160deg,#FFFDF4,#F3E5C3);color:var(--teal,#065F46);font-weight:700;text-decoration:none}",
    ".ax-pick{text-align:center;font-family:Amiri,serif;font-size:22px;color:var(--teal,#065F46);margin:22px 0 10px}",
    ".ax-cats{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}",
    ".ax-cat{display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center;padding:16px 10px 13px;border:1px solid var(--line,rgba(122,90,18,.28));border-radius:18px;background:linear-gradient(160deg,#FFFDF4,#F3E5C3);color:var(--ink,#1E332B);text-decoration:none;transition:transform .15s ease,border-color .15s ease}",
    ".ax-cat:hover{transform:translateY(-2px);border-color:var(--emerald,#065F46)}",
    ".ax-cat.ax-sel{border-color:var(--emerald,#065F46);box-shadow:0 0 0 2px var(--emerald,#065F46) inset}",
    ".ax-cat-ic{display:grid;place-items:center;width:46px;height:46px;border-radius:50%;font-size:23px;background:radial-gradient(circle at 35% 30%,#FFF6D8,#EFD9A0);border:1px solid rgba(201,151,43,.85)}",
    ".ax-cat strong{font-size:16.5px;color:var(--teal,#065F46);line-height:1.4}",
    ".ax-cat small{font-size:12px;opacity:.75;line-height:1.45}",
    ".ax-bar{width:100%;height:7px;border-radius:99px;background:#EADFC2;overflow:hidden;margin-top:8px}",
    ".ax-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--teal2,#047857),var(--gold2,#C9972B));transition:width .25s ease}",
    ".ax-cat-done{font-size:12.5px;font-weight:800;color:var(--teal,#065F46);margin-top:6px}",
    ".ax-head{display:flex;flex-wrap:wrap;align-items:center;gap:10px;justify-content:space-between;margin:26px 0 6px}",
    ".ax-head h3{font-family:Amiri,serif;font-size:28px;margin:0;color:var(--teal,#065F46)}",
    ".ax-head .ax-sub{width:100%;opacity:.75;margin:0;font-size:14.5px}",
    ".ax-btn{font-family:inherit;font-weight:700;font-size:14px;padding:8px 16px;border-radius:12px;border:1px solid var(--line,rgba(122,90,18,.28));background:#FFF9EA;color:var(--teal,#065F46);cursor:pointer}",
    ".ax-btn:hover{border-color:var(--emerald,#065F46)}",
    ".ax-banner{text-align:center;font-weight:800;color:var(--teal,#065F46);background:linear-gradient(160deg,#E7F4EC,#F3E5C3);border:1px solid var(--emerald,#065F46);border-radius:14px;padding:12px 16px;margin:12px 0}",
    ".ax-card{border:1px solid var(--line,rgba(122,90,18,.28));border-radius:18px;background:linear-gradient(160deg,#FFFDF4,#FBF3DC);padding:18px 18px 14px;margin:14px 0;box-shadow:0 6px 18px rgba(107,63,36,.07)}",
    ".ax-card.ax-finished{border-color:var(--emerald,#065F46);background:linear-gradient(160deg,#EFF7F0,#F3E5C3)}",
    ".ax-occ{font-size:13px;font-weight:800;color:var(--gold,#7A5A12);margin:0 0 6px}",
    ".ax-text{font-family:Amiri,serif;font-size:clamp(21px,5.4vw,27px);line-height:2.05;margin:0;color:var(--ink,#1E332B)}",
    ".ax-en{font-size:14.5px;line-height:1.65;opacity:.82;margin:8px 0 0}",
    ".ax-src{font-size:12.5px;opacity:.7;margin:10px 0 0}",
    ".ax-row{display:flex;align-items:center;gap:12px;margin-top:14px}",
    ".ax-count{flex:0 0 auto;min-width:104px;min-height:56px;padding:8px 18px;border-radius:16px;border:1px solid rgba(201,151,43,.9);background:linear-gradient(160deg,var(--teal2,#047857),var(--teal,#065F46));color:#FFF9EA;font-family:inherit;font-size:20px;font-weight:800;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}",
    ".ax-count:active{transform:scale(.97)}",
    ".ax-count[disabled]{background:linear-gradient(160deg,#2E7D5B,#065F46);cursor:default;opacity:.92}",
    ".ax-row .ax-bar{flex:1;margin-top:0}",
    ".ax-reset{flex:0 0 auto;width:44px;height:44px;border-radius:50%;border:1px solid var(--line,rgba(122,90,18,.28));background:#FFF9EA;color:var(--teal,#065F46);font-size:19px;cursor:pointer}",
    ".ax-tapnote{font-size:12.5px;opacity:.7;margin-top:8px}",
    ".ax-misbaha{border:1px solid rgba(201,151,43,.85);border-radius:22px;background:linear-gradient(165deg,#0A4A3E,#052E2B);color:#F7EED8;padding:22px 18px;margin:30px 0 8px;text-align:center;box-shadow:0 14px 34px rgba(5,46,43,.35)}",
    ".ax-misbaha h3{font-family:Amiri,serif;font-size:28px;margin:0;color:#F2D492}",
    ".ax-misbaha p{opacity:.85;margin:4px 0 14px;font-size:14.5px}",
    ".ax-chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0}",
    ".ax-chip{font-family:Amiri,serif;font-size:17px;padding:7px 16px;border-radius:99px;border:1px solid rgba(242,212,146,.55);background:transparent;color:#F7EED8;cursor:pointer}",
    ".ax-chip.ax-on{background:linear-gradient(160deg,#E3C26A,#C9972B);color:#052E2B;font-weight:700;border-color:#E3C26A}",
    ".ax-chip.ax-target{font-family:Tajawal,system-ui,sans-serif;font-size:14.5px;font-weight:700}",
    ".ax-big{width:min(230px,72vw);height:min(230px,72vw);border-radius:50%;border:3px solid rgba(242,212,146,.9);background:radial-gradient(circle at 35% 28%,#12705C,#065F46 62%,#04332E);color:#FFF9EA;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;margin:16px auto 6px;box-shadow:0 16px 36px rgba(0,0,0,.35),inset 0 0 0 8px rgba(242,212,146,.14);touch-action:manipulation;-webkit-tap-highlight-color:transparent;font-family:inherit}",
    ".ax-big:active{transform:scale(.975)}",
    ".ax-big .ax-big-n{font-size:64px;font-weight:800;line-height:1.05}",
    ".ax-big .ax-big-t{font-size:15px;opacity:.85}",
    ".ax-big .ax-big-d{font-family:Amiri,serif;font-size:21px;color:#F2D492;padding:0 14px;line-height:1.5}",
    ".ax-mis-bar{max-width:420px;margin:12px auto 4px;height:9px;border-radius:99px;background:rgba(247,238,216,.22);overflow:hidden}",
    ".ax-mis-bar i{display:block;height:100%;background:linear-gradient(90deg,#E3C26A,#F2D492);transition:width .2s ease}",
    ".ax-mis-meta{font-size:13.5px;opacity:.88;margin-top:8px}",
    ".ax-mis-reset{margin-top:14px;font-family:inherit;font-weight:700;font-size:14px;padding:8px 20px;border-radius:12px;border:1px solid rgba(242,212,146,.6);background:transparent;color:#F7EED8;cursor:pointer}",
    "@media (max-width:560px){.ax-cats{grid-template-columns:repeat(2,1fr)}.ax-count{min-width:92px}}",
    "@media (prefers-reduced-motion:reduce){.ax-cat,.ax-bar i,.ax-mis-bar i{transition:none}}"
  ].join("\n");

  /* ---------------- البناء ---------------- */
  var section = null, hubTile = null, currentCat = null;

  function injectStyle() {
    if (document.getElementById("ax-style")) return;
    var st = document.createElement("style");
    st.id = "ax-style";
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function renderHubTile() {
    var tiles = document.querySelector("#worship .hub-tiles");
    if (!tiles) return;
    if (!hubTile) {
      hubTile = document.createElement("a");
      hubTile.className = "home-tile";
      hubTile.id = "axHubTile";
      hubTile.href = "#/adhkar-plus";
      tiles.appendChild(hubTile);
    }
    hubTile.innerHTML = '<span class="home-tile-ic">📿</span><strong>' + esc(t("hubT")) +
      "</strong><small>" + esc(t("hubS")) + "</small>";
  }

  function misbahaHtml() {
    var m = state.misbaha;
    var cur = MISBAHA.filter(function (x) { return x.id === m.dhikr; })[0] || MISBAHA[0];
    var n = m.counts[m.dhikr] || 0;
    var total = MISBAHA.reduce(function (s, x) { return s + (m.counts[x.id] || 0); }, 0);
    var pct = m.target ? Math.min(100, Math.round(n * 100 / m.target)) : 0;
    var chips = MISBAHA.map(function (x) {
      return '<button type="button" class="ax-chip' + (x.id === m.dhikr ? " ax-on" : "") +
        '" data-ax-dhikr="' + x.id + '" dir="rtl" lang="ar">' + esc(x.ar) + "</button>";
    }).join("");
    var targets = TARGETS.map(function (tg) {
      return '<button type="button" class="ax-chip ax-target' + (tg === m.target ? " ax-on" : "") +
        '" data-ax-target="' + tg + '">' + (tg === 0 ? esc(t("free")) : tg) + "</button>";
    }).join("");
    return '<div class="ax-misbaha" id="axMisbaha">' +
      "<h3>" + esc(t("misbaha")) + "</h3><p>" + esc(t("misbahaSub")) + "</p>" +
      '<div class="ax-chips">' + chips + "</div>" +
      '<button type="button" class="ax-big" id="axBig" aria-label="' + esc(t("tap")) + '">' +
        '<span class="ax-big-d" dir="rtl" lang="ar">' + esc(cur.ar) + "</span>" +
        '<span class="ax-big-n">' + n + "</span>" +
        (m.target ? '<span class="ax-big-t">/ ' + m.target + "</span>" : "") +
      "</button>" +
      (m.target ? '<div class="ax-mis-bar"><i style="width:' + pct + '%"></i></div>' : "") +
      '<div class="ax-chips" aria-label="' + esc(t("target")) + '">' + targets + "</div>" +
      '<div class="ax-mis-meta">' + esc(t("todayTotal")) + ": " + total + "</div>" +
      '<button type="button" class="ax-mis-reset" id="axMisReset">' + esc(t("reset")) + "</button>" +
      "</div>";
  }

  function itemHtml(cat, it) {
    var L = lang();
    var n = Math.min(countOf(cat.id, it.id), it.n);
    var fin = n >= it.n;
    var pct = Math.round(n * 100 / it.n);
    return '<article class="ax-card' + (fin ? " ax-finished" : "") + '">' +
      '<p class="ax-occ">' + esc(L === "en" ? it.tEn : it.tAr) + "</p>" +
      '<p class="ax-text" dir="rtl" lang="ar">' + esc(it.ar) + "</p>" +
      (L === "en" ? '<p class="ax-en" dir="ltr">' + esc(it.en) + "</p>" : "") +
      '<p class="ax-src">' + esc(t("source")) + ": " + esc(L === "en" ? it.srcEn : it.srcAr) + "</p>" +
      '<div class="ax-row">' +
        '<button type="button" class="ax-count" data-ax-count="' + cat.id + ":" + it.id + '"' +
          (fin ? " disabled" : "") + ' aria-label="' + esc(t("tap")) + '">' +
          (fin ? esc(t("done")) : n + " / " + it.n) + "</button>" +
        '<div class="ax-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>' +
        '<button type="button" class="ax-reset" data-ax-reset="' + cat.id + ":" + it.id +
          '" aria-label="' + esc(t("reset")) + '" title="' + esc(t("reset")) + '">↺</button>' +
      "</div>" +
      (fin ? "" : '<div class="ax-tapnote">' + esc(t("tap")) + " · " +
        esc(t("repeat").replace("{n}", it.n)) + "</div>") +
      "</article>";
  }

  function render() {
    if (!section) return;
    ensureToday();
    var L = lang();
    var cats = CATS.map(function (cat) {
      var pr = catProgress(cat);
      var pct = pr.total ? Math.round(pr.done * 100 / pr.total) : 0;
      return '<a class="ax-cat' + (currentCat === cat.id ? " ax-sel" : "") +
        '" href="#/adhkar-plus/' + cat.id + '">' +
        '<span class="ax-cat-ic">' + cat.icon + "</span>" +
        "<strong>" + esc(L === "en" ? cat.en : cat.ar) + "</strong>" +
        "<small>" + cat.items.length + " " + esc(t("items")) + " · " +
          esc(t("of").replace("{a}", pr.finished).replace("{b}", cat.items.length)) + "</small>" +
        '<span class="ax-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' +
        (pr.complete ? '<span class="ax-cat-done">' + esc(t("done")) + "</span>" : "") +
        "</a>";
    }).join("");

    var detail = "";
    var cat = currentCat ? catById(currentCat) : null;
    if (cat) {
      var pr2 = catProgress(cat);
      detail = '<div class="ax-head" id="axDetail">' +
          "<h3>" + cat.icon + " " + esc(L === "en" ? cat.en : cat.ar) + "</h3>" +
          '<a class="ax-btn" href="#/adhkar-plus" style="text-decoration:none">' + esc(t("back")) + "</a>" +
          '<p class="ax-sub">' + esc(L === "en" ? cat.subEn : cat.subAr) + " · " +
            esc(t("of").replace("{a}", pr2.finished).replace("{b}", cat.items.length)) + "</p>" +
        "</div>" +
        (pr2.complete ? '<div class="ax-banner" role="status">' + esc(t("catDone")) + "</div>" : "") +
        cat.items.map(function (it) { return itemHtml(cat, it); }).join("") +
        '<div style="text-align:center;margin-top:16px"><button type="button" class="ax-btn" id="axResetCat">' +
          esc(t("resetCat")) + "</button></div>";
    }

    section.innerHTML =
      "<h2>" + esc(t("title")) + "</h2>" +
      '<p class="sub">' + esc(t("sub")) + "</p>" +
      '<a class="ax-morning" href="#/adhkar">' + esc(t("morning")) + "</a>" +
      '<div class="ax-pick">' + esc(t("pick")) + "</div>" +
      '<nav class="ax-cats">' + cats + "</nav>" +
      detail +
      misbahaHtml();
    bind();
    renderHubTile();
  }

  function bind() {
    section.querySelectorAll("[data-ax-count]").forEach(function (b) {
      b.onclick = function () {
        ensureToday();
        var parts = b.getAttribute("data-ax-count").split(":");
        var cat = catById(parts[0]);
        if (!cat) return;
        var it = cat.items.filter(function (x) { return x.id === parts[1]; })[0];
        if (!it) return;
        if (!state.counts[cat.id]) state.counts[cat.id] = {};
        var cur = Math.min(countOf(cat.id, it.id), it.n);
        if (cur >= it.n) return;
        state.counts[cat.id][it.id] = cur + 1;
        saveState();
        if (cur + 1 >= it.n) buzz(catProgress(cat).complete ? [40, 60, 40] : 30);
        render();
      };
    });
    section.querySelectorAll("[data-ax-reset]").forEach(function (b) {
      b.onclick = function () {
        ensureToday();
        var parts = b.getAttribute("data-ax-reset").split(":");
        if (state.counts[parts[0]]) delete state.counts[parts[0]][parts[1]];
        saveState();
        render();
      };
    });
    var rc = section.querySelector("#axResetCat");
    if (rc) rc.onclick = function () {
      ensureToday();
      if (currentCat) delete state.counts[currentCat];
      saveState();
      render();
    };
    section.querySelectorAll("[data-ax-dhikr]").forEach(function (b) {
      b.onclick = function () {
        ensureToday();
        state.misbaha.dhikr = b.getAttribute("data-ax-dhikr");
        saveState();
        render();
      };
    });
    section.querySelectorAll("[data-ax-target]").forEach(function (b) {
      b.onclick = function () {
        ensureToday();
        state.misbaha.target = parseInt(b.getAttribute("data-ax-target"), 10) || 0;
        saveState();
        render();
      };
    });
    var big = section.querySelector("#axBig");
    if (big) big.onclick = function () {
      ensureToday();
      var m = state.misbaha;
      m.counts[m.dhikr] = (m.counts[m.dhikr] || 0) + 1;
      saveState();
      if (m.target && m.counts[m.dhikr] % m.target === 0) buzz([40, 60, 40]);
      else if (m.counts[m.dhikr] % 33 === 0) buzz(25);
      render();
      var nb = section.querySelector("#axBig");
      if (nb) nb.focus({ preventScroll: true });
    };
    var mr = section.querySelector("#axMisReset");
    if (mr) mr.onclick = function () {
      ensureToday();
      state.misbaha.counts[state.misbaha.dhikr] = 0;
      saveState();
      render();
    };
  }

  /* ---------------- التوجيه ----------------
     راوتر app.js لا يعرف adhkar-plus فيعود إلى home؛ لذلك نعيد
     فرض صفحتنا بعد دورة الحدث (setTimeout 0) مهما كان ترتيب
     تحميل السكربتات، ونخفيها عند أي هاش آخر. */
  function parseHash() {
    var m = (location.hash || "").match(/^#\/adhkar-plus(?:\/([a-z-]+))?\/?$/);
    return m ? { cat: m[1] && catById(m[1]) ? m[1] : null } : null;
  }
  function applyRoute(scroll) {
    if (!section) return;
    var r = parseHash();
    if (!r) {
      section.classList.remove("active");
      return;
    }
    var catChanged = r.cat !== currentCat;
    currentCat = r.cat;
    document.querySelectorAll("[data-page]").forEach(function (el) {
      el.classList.toggle("active", el === section);
    });
    section.classList.add("active");
    document.querySelectorAll("[data-page-link]").forEach(function (a) {
      var on = a.getAttribute("data-page-link") === "worship";
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.title = (lang() === "en" ? "Adhkar & Duas" : "الأذكار والأدعية") +
      " · " + (lang() === "en" ? "Athar" : "أَثَر");
    render();
    if (scroll && catChanged) {
      var target = currentCat ? section.querySelector("#axDetail") : section;
      if (target && target.scrollIntoView) {
        try { target.scrollIntoView({ behavior: "smooth", block: "start" }); }
        catch (e) { window.scrollTo(0, 0); }
      }
    } else if (scroll) {
      window.scrollTo(0, 0);
    }
  }
  function onHash() {
    /* بعد راوتر app.js إن سجّل معالجه بعدنا */
    setTimeout(function () { applyRoute(true); }, 0);
  }

  function init() {
    var main = document.querySelector("main");
    if (!main) return;
    injectStyle();
    loadState();
    section = document.createElement("section");
    section.className = "section page ax-page";
    section.id = "adhkarPlus";
    section.setAttribute("data-page", "adhkar-plus");
    main.appendChild(section);
    render();
    renderHubTile();
    window.addEventListener("hashchange", onHash);
    /* تبديل اللغة في app.js يعيد رسم الموقع دون حدث خاص بنا */
    var langBtn = document.getElementById("langBtn");
    if (langBtn) langBtn.addEventListener("click", function () {
      setTimeout(function () { render(); if (parseHash()) applyRoute(false); }, 0);
    });
    if (window.MutationObserver) {
      var lastLang = lang();
      new MutationObserver(function () {
        if (lang() !== lastLang) { lastLang = lang(); render(); }
      }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "dir"] });
    }
    /* دخول مباشر على #/adhkar-plus قبل/بعد إقلاع app.js */
    setTimeout(function () { applyRoute(false); }, 0);
    setTimeout(function () { applyRoute(false); }, 350);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
