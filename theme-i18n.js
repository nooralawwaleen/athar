/* ATHAR extra features 9-10 (theme-i18n.js) — load AFTER app.js (and ideally
   after the other feature modules; it also watches for late injections).
   10) Full dark theme: toggle button injected into the header actions and
       the app-mode top bar, choice persisted in localStorage "athar-theme",
       first visit follows prefers-color-scheme (and keeps following the OS
       until the visitor picks a side explicitly). Styling lives in the final
       layer of styles.css under html[data-theme="dark"].
    9) Fuller English for the newer UI: when the site language is English
       (localStorage "athar-lang" / <html lang="en">, switched by app.js),
       Arabic labels injected by the newer modules are translated through a
       dictionary + MutationObserver. Switching back to Arabic restores the
       original text. Quran/adhkar wording itself is never translated. */
(function () {
  "use strict";
  if (window.__atharThemeI18n) return;
  window.__atharThemeI18n = true;

  var THEME_KEY = "athar-theme";
  var LANG_KEY = "athar-lang";

  function store(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ============================ 10) Dark theme ============================ */
  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var stored = store(THEME_KEY);
  var theme = (stored === "dark" || stored === "light")
    ? stored
    : (media && media.matches ? "dark" : "light");

  function lang() {
    var l = document.documentElement.lang || store(LANG_KEY) || "ar";
    return l === "en" ? "en" : "ar";
  }

  function applyTheme(next, persist) {
    theme = next === "dark" ? "dark" : "light";
    var root = document.documentElement;
    root.setAttribute("data-theme", theme);
    root.style.colorScheme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0B1512" : "#FAF6EC");
    if (persist) save(THEME_KEY, theme);
    paintButtons();
  }

  function paintButtons() {
    var en = lang() === "en";
    var dark = theme === "dark";
    document.querySelectorAll(".athar-theme-btn").forEach(function (b) {
      b.textContent = dark ? "☀️" : "🌙";
      b.setAttribute("aria-pressed", dark ? "true" : "false");
      b.setAttribute("aria-label", en
        ? (dark ? "Switch to light mode" : "Switch to dark mode")
        : (dark ? "الوضع الفاتح" : "الوضع الليلي"));
      b.title = b.getAttribute("aria-label");
    });
  }

  function makeButton(extraClass) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "athar-theme-btn" + (extraClass ? " " + extraClass : "");
    b.addEventListener("click", function () {
      applyTheme(theme === "dark" ? "light" : "dark", true);
    });
    return b;
  }

  function injectButtons() {
    var placed = false;
    var actions = document.querySelector("header.nav .nav-actions, .nav-actions");
    if (actions && !actions.querySelector(".athar-theme-btn")) {
      var langBtn = actions.querySelector("#langBtn");
      actions.insertBefore(makeButton(""), langBtn || null);
    }
    if (actions) placed = true;
    var topbar = document.querySelector(".app-topbar");
    if (topbar && !topbar.querySelector(".athar-theme-btn")) {
      var profile = topbar.querySelector(".app-topbar-profile");
      topbar.insertBefore(makeButton("athar-theme-btn-top"), profile || null);
    }
    if (topbar) placed = true;
    if (!placed && document.body && !document.querySelector(".athar-theme-btn")) {
      document.body.appendChild(makeButton("athar-theme-btn-fixed"));
    }
    paintButtons();
  }

  applyTheme(theme, false); // before first paint when loaded in <head>/early
  if (media) {
    var onOsChange = function (e) {
      if (!store(THEME_KEY)) applyTheme(e.matches ? "dark" : "light", false);
    };
    if (media.addEventListener) media.addEventListener("change", onOsChange);
    else if (media.addListener) media.addListener(onOsChange);
  }
  window.addEventListener("storage", function (e) {
    if (e.key === THEME_KEY && (e.newValue === "dark" || e.newValue === "light")) {
      applyTheme(e.newValue, false);
    }
    if (e.key === LANG_KEY) refreshLang();
  });

  /* ====================== 9) English for the newer UI ====================== */
  /* Exact-label dictionary (trimmed text node / attribute value -> English).
     Covers prayer hero, Quran/hifz, adhkar+tasbih, calendar/tools, Ramadan,
     hadith/lessons, sync/family, notifications, names, kids, global search
     and the village-on-the-web button. Sacred wording (ayahs, dhikr texts)
     is deliberately absent and its containers are skipped below. */
  var DICT = {
    /* prayer hero + prayer times */
    "الصلاة القادمة": "Next prayer", "بعد": "in", "غدًا": "Tomorrow",
    "مواقيت الصلاة": "Prayer times", "الصلاة على وقتها… أينما كنت.": "Prayer on time… wherever you are.",
    "الصلاة القادمة والعدّ التنازلي": "Next prayer & live countdown",
    "الفجر": "Fajr", "الشروق": "Sunrise", "الظهر": "Dhuhr", "العصر": "Asr",
    "المغرب": "Maghrib", "العشاء": "Isha", "المغرب (الإفطار)": "Maghrib (Iftar)",
    "نهاية وقت الفجر": "End of Fajr time", "الموقع": "Location",
    "📍 موقعي الحالي": "📍 My current location", "موقعي الحالي": "My current location",
    "جارٍ تحديد الموقع…": "Locating…",
    "تم استخدام موقعك (يبقى على جهازك فقط).": "Your location is in use (it stays on your device only).",
    "تعذّر تحديد الموقع — اختر مدينة أو أدخل الإحداثيات يدويًا.": "Could not locate you — pick a city or enter coordinates manually.",
    "هذا المتصفح لا يدعم تحديد الموقع.": "This browser does not support geolocation.",
    "إحداثيات يدوية": "Manual coordinates", "خط العرض": "Latitude", "خط الطول": "Longitude",
    "تطبيق": "Apply", "أدخل خط عرض بين ‎-90 و90 وخط طول بين ‎-180 و180.": "Enter a latitude between -90 and 90 and a longitude between -180 and 180.",
    "تُحسب الأوقات بتوقيت جهازك لهذا الموقع.": "Times are calculated in your device time zone for this location.",
    "طريقة الحساب": "Calculation method", "الموقع والإعدادات": "Location & settings",
    "الإمارات / الخليج (18.2°)": "UAE / Gulf (18.2°)", "رابطة العالم الإسلامي": "Muslim World League",
    "الهيئة المصرية العامة للمساحة": "Egyptian General Authority of Survey",
    "أم القرى (مكة)": "Umm al-Qura (Makkah)", "ISNA (أمريكا الشمالية)": "ISNA (North America)",
    "جامعة العلوم الإسلامية، كراتشي": "Univ. of Islamic Sciences, Karachi",
    "الشافعي (المثل الأول)": "Shafi'i (first shadow)", "الحنفي (المثلان)": "Hanafi (double shadow)",
    "تنبيه قبل الأذان": "Alert before the adhan", "تفعيل التنبيه": "Enable alert",
    "إيقاف التنبيه": "Disable alert", "قبل الصلاة بـ": "Before prayer by", "دقيقة": "minutes",
    "الإشعارات محظورة لهذا الموقع من إعدادات المتصفح.": "Notifications are blocked for this site in your browser settings.",
    "هذا المتصفح لا يدعم الإشعارات.": "This browser does not support notifications.",
    "في خطوط العرض العالية قد لا يغيب الشفق صيفًا؛ هنا قُدّر الفجر والعشاء بنسبة من الليل.": "At high latitudes twilight may not disappear in summer; Fajr and Isha are estimated as a portion of the night.",
    "الشمس لا تشرق أو لا تغرب اليوم في هذا الموقع، فبعض المواقيت غير متاحة.": "The sun does not rise or set today at this location, so some times are unavailable.",
    "دبي": "Dubai", "أبوظبي": "Abu Dhabi", "الشارقة": "Sharjah", "العين": "Al Ain",
    "مكة المكرمة": "Makkah", "المدينة المنورة": "Madinah", "القاهرة": "Cairo",
    "عمّان": "Amman", "الرياض": "Riyadh", "إسطنبول": "Istanbul",
    "كوالالمبور": "Kuala Lumpur", "لندن": "London",
    /* adhan notifications */
    "تنبيهات الأذان": "Adhan alerts", "تفعيل تنبيهات الأذان": "Enable adhan alerts",
    "إيقاف التنبيهات": "Disable alerts", "التنبيهات موقوفة.": "Alerts are off.",
    "الإشعارات محظورة لأَثَر من إعدادات جهازك — فعّلها من الإعدادات ثم عد هنا.": "Notifications for ATHAR are blocked in your device settings — enable them there, then come back.",
    "تعذّرت جدولة التنبيهات على هذا الجهاز.": "Could not schedule alerts on this device.",
    "جارٍ التفعيل…": "Enabling…",
    /* Quran reader */
    "القرآن الكريم": "The Holy Quran", "اقرأ · ابحث · ورد يومي": "Read · Search · Daily wird",
    "اقرأ وابحث واحفظ موضعك — القليل الدائم.": "Read, search and keep your place — small and steady.",
    "السور": "Surahs", "الأجزاء": "Juz'", "بحث في الآيات": "Search the verses",
    "المحفوظة": "Bookmarks", "تابِع من حيث وقفت": "Continue where you left off",
    "آية": "Ayah", "آيات": "Ayahs", "مكية": "Makki", "مدنية": "Madani",
    "الجزء": "Juz'", "صفحة": "Page", "صفحات": "Pages",
    "ابحث باسم السورة أو رقمها…": "Search by surah name or number…",
    "اكتب كلمة من الآية…": "Type a word from the verse…", "ابحث": "Search",
    "البحث في نص المصحف العثماني؛ إن لم تجد نتيجة جرّب صيغة أخرى للكلمة.": "Searching the Uthmani text; if nothing matches, try another form of the word.",
    "نتيجة": "results", "لا نتائج مطابقة. جرّب كلمة أخرى أو صيغة مختلفة.": "No matches. Try another word or form.",
    "اكتب حرفين على الأقل للبحث.": "Type at least two letters to search.",
    "جارٍ التحميل…": "Loading…", "تعذّر تحميل النص الآن. تحقق من الاتصال وحاول مجددًا.": "Could not load the text now. Check your connection and try again.",
    "حاول مجددًا": "Try again", "← كل السور": "← All surahs", "عودة": "Back",
    "السورة السابقة": "Previous surah", "السورة التالية": "Next surah",
    "الجزء السابق": "Previous juz'", "الجزء التالي": "Next juz'",
    "تصغير الخط": "Smaller text", "تكبير الخط": "Larger text",
    "حفظ الآية": "Bookmark ayah", "إزالة الحفظ": "Remove bookmark",
    "حُفظت الآية": "Ayah bookmarked", "أُزيلت من المحفوظة": "Removed from bookmarks",
    "سُجّلت قراءتك هنا": "Your reading was marked here", "قُرئت اليوم": "Read today",
    "المس أي آية لتسجيل موضعك واحتسابها في ورد اليوم.": "Tap any ayah to mark your place and count it in today's wird.",
    "تحديد الكل كمقروء": "Mark all as read", "سُجّلت القراءة كاملة": "Full reading recorded",
    "سجدة تلاوة": "Prostration of recitation",
    "لا آيات محفوظة بعد. افتح أي سورة واضغط 🔖 عند الآية لحفظها هنا.": "No bookmarked ayahs yet. Open any surah and tap 🔖 on an ayah to save it here.",
    "إزالة": "Remove", "ورد اليوم": "Today's wird", "تعديل الهدف": "Edit goal",
    "حفظ الهدف": "Save goal", "أنجزت ورد اليوم": "Today's wird done",
    "أتممت ورد اليوم، تقبّل الله 🌙": "You completed today's wird — may Allah accept it 🌙",
    "هدفي اليومي": "My daily goal", "أيام متتالية": "day streak",
    "حُفظ هدف الورد": "Wird goal saved", "رسم عثماني (quran-uthmani)": "Uthmani script (quran-uthmani)",
    "هذا الرابط غير صحيح.": "This link is not valid.", "فتح السورة": "Open surah",
    /* hifz / recitation */
    "الحفظ والتلاوة": "Memorization & Recitation",
    "احفظ آية آية: إخفاء وكشف، تكرار، تلاوة بأصوات قرّاء، ترجمة وتفسير، اقرأ وصحّح، وبحث بصوتك.": "Memorize ayah by ayah: hide & reveal, repeat, reciters' audio, translation & tafsir, read-and-check, and voice search.",
    "مشاري العفاسي": "Mishary Alafasy", "محمود خليل الحصري": "Mahmoud Khalil Al-Husary",
    "محمد صديق المنشاوي": "Mohamed Siddiq El-Minshawi", "عبد الباسط عبد الصمد (مرتل)": "Abdul Basit Abdul Samad (murattal)",
    "الترجمة": "Translation", "التفسير الميسر": "Simplified tafsir (Al-Muyassar)",
    "القارئ": "Reciter", "حذف التحميل": "Delete download", "⬇ حمّل السورة": "⬇ Download surah",
    "المصحف دون اتصال: افتح أي سورة واضغط «حمّل السورة» لتقرأها وتسمعها دون إنترنت.": "Offline mushaf: open any surah and tap “Download surah” to read and hear it without internet.",
    "سور محمّلة دون اتصال:": "Surahs downloaded for offline:",
    "المصحف دون اتصال": "Offline mushaf", "دون اتصال": "Offline",
    "غير متصل — تُعرض السور المحمّلة": "Offline — showing downloaded surahs",
    "🎙 ابحث بصوتك": "🎙 Search by voice", "ابحث بصوتك": "Search by voice",
    "المس أي آية لاختيارها، ثم شغّل أو سمّع. تحت كل آية: الترجمة والتفسير الميسر.": "Tap an ayah to select it, then play or recite. Under each ayah: translation and simplified tafsir.",
    "▶ تلاوة الآية": "▶ Play ayah", "▶ تلاوة الكل": "▶ Play all",
    "▶ تلاوة المقطع": "▶ Play passage", "▶ تلاوة السورة": "▶ Play surah",
    "▶ استمع": "▶ Listen", "استمع": "Listen", "التلاوة": "Recitation",
    "تكرار": "Repeat", "من": "From", "إلى": "To",
    "وضع الحفظ: إخفاء الآيات": "Memorize mode: hide ayahs",
    "وضع الحفظ: مفعّل (المس الآية لكشفها)": "Memorize mode: on (tap an ayah to reveal it)",
    "اكشف التالية": "Reveal next", "إظهار الكل": "Show all", "كل الآيات مكشوفة.": "All ayahs are revealed.",
    "اختبار الفراغات": "Fill-in-the-blanks test", "اكشف الإجابة": "Reveal answer",
    "🎙 اقرأ وصحّح": "🎙 Read & check", "اقرأ وصحّح": "Read & check",
    "مصحف هادئ:": "Reader theme:", "فاتح": "Light", "ورقي": "Paper", "ليلي": "Night",
    "✓ حفظتها": "✓ Memorized", "حفظتها؟": "Memorized it?",
    "حُفظ هدف الحفظ اليومي.": "Daily memorization goal saved.",
    "تعذّر تشغيل الصوت، تحقق من الاتصال": "Could not play audio — check your connection",
    "التعرف الصوتي غير مدعوم في هذا المتصفح. جرّب سفاري أو كروم واسمح بالميكروفون.": "Voice recognition is not supported in this browser. Try Safari or Chrome and allow the microphone.",
    "الميكروفون غير مسموح. فعّل إذن الميكروفون للموقع ثم حاول مجددًا.": "Microphone not allowed. Enable mic permission for this site, then try again.",
    "لم أسمعك بوضوح، حاول مجددًا في مكان هادئ.": "I couldn't hear you clearly — try again somewhere quiet.",
    "لم أسمع كلمات كافية، حاول مجددًا.": "I didn't hear enough words — try again.",
    "🎙 قل جزءًا من الآية…": "🎙 Say part of the ayah…",
    "افتح سورة أولًا.": "Open a surah first.", "اختر آية أولًا باللمس عليها.": "Select an ayah first by tapping it.",
    "أنت غير متصل؛ التحميل يحتاج إنترنت.": "You are offline; downloading needs internet.",
    "جارٍ تحميل النص…": "Downloading text…", "جارٍ فتح السورة المحمّلة…": "Opening downloaded surah…",
    "تعذّر تحميل السورة، تحقق من الاتصال وحاول مجددًا.": "Could not download the surah — check your connection and try again.",
    "حُذف تحميل السورة من هذا الجهاز.": "Surah download deleted from this device.",
    "هذه السورة غير محمّلة على هذا الجهاز بعد؛ حمّلها وأنت متصل.": "This surah is not downloaded on this device yet; download it while online.",
    "إغلاق": "Close",
    /* adhkar + tasbih */
    "الأذكار والأدعية": "Adhkar & Duas", "النوم · السفر · الهم · مسبحة": "Sleep · Travel · Worry · Tasbih",
    "📿 الأذكار والأدعية": "📿 Adhkar & Duas",
    "أذكار موثقة من حصن المسلم والصحيحين وأدعية من القرآن، بعدّاد لكل ذكر. تقدّمك يُحفظ لليوم فقط ويتجدد غدًا.": "Sourced adhkar from Hisn al-Muslim and the two Sahihs, and duas from the Quran, each with a counter. Progress is kept for today only and renews tomorrow.",
    "🌅 أذكار الصباح والمساء بعدّاد — من حصن المسلم": "🌅 Morning & evening adhkar with counter — from Hisn al-Muslim",
    "اختر بابًا": "Choose a chapter", "أذكار": "adhkar", "اضغط للعدّ": "Tap to count",
    "✅ تم": "✅ Done", "↺ إعادة": "↺ Reset", "↺ إعادة عدّ هذا الباب": "↺ Reset this chapter's counts",
    "المصدر": "Source", "✅ أكملت هذا الباب اليوم، تقبل الله منك": "✅ You completed this chapter today — may Allah accept it",
    "← كل الأبواب": "← All chapters", "📿 المسبحة الحرة": "📿 Free tasbih",
    "المسبحة الحرة": "Free tasbih", "المسبحة": "Tasbih",
    "اختر ذكرًا وهدفًا، واضغط العداد الكبير": "Pick a dhikr and a target, then tap the big counter",
    "حر": "Free", "الهدف": "Target", "مجموع اليوم": "Today's total",
    "أذكار النوم": "Sleep adhkar", "أذكار بعد الصلاة": "Adhkar after prayer",
    "أذكار السفر": "Travel adhkar", "دخول وخروج البيت والمسجد": "Entering & leaving home and mosque",
    "أذكار الطعام": "Food adhkar", "أدعية الهم والحزن": "Duas for worry & grief",
    "أدعية المرض والشفاء": "Duas for illness & healing", "أدعية الرزق والدين": "Duas for provision & debt",
    "الاستغفار والتسبيح": "Istighfar & tasbih", "حصن المسلم": "Hisn al-Muslim",
    /* hijri calendar + worship tools */
    "التقويم الهجري": "Hijri calendar", "اليوم والمناسبات والعدّ التنازلي": "Today, occasions & countdown",
    "🌙 التقويم الهجري": "🌙 Hijri calendar",
    "تاريخ اليوم والمناسبات القادمة — القليل الدائم.": "Today's date and upcoming occasions — small and steady.",
    "أدوات العبادة": "Worship tools", "متابعة يومية وزكاة وتحدّي عائلي": "Daily tracking, zakat & family challenge",
    "🧮 أدوات العبادة": "🧮 Worship tools",
    "متابعتك اليومية وحاسبة الزكاة وتحدّي عائلتك — كلها على جهازك فقط.": "Your daily tracking, zakat calculator and family challenge — all on your device only.",
    "اليوم": "Today", "المناسبة القادمة": "Next occasion", "مناسبات قادمة": "Upcoming occasions",
    "الشهر السابق": "Previous month", "الشهر التالي": "Next month", "هذا الشهر": "This month",
    "مناسبات هذا الشهر": "This month's occasions", "لا مناسبات كبرى في هذا الشهر.": "No major occasions this month.",
    "اليوم الاثنين/الخميس — يُستحبّ صيامه لمن قدر.": "Today is Monday/Thursday — fasting it is recommended for whoever can.",
    "الأيام البيض": "White days", "صيام الاثنين/الخميس (مستحب)": "Mon/Thu fasting (recommended)",
    "مناسبة": "Occasion", "أيام بيض (13–15)": "White days (13–15)", "اثنين/خميس": "Mon/Thu",
    "متابعة اليوم": "Today's tracking", "علّم ما أتممته اليوم؛ تُحفظ على جهازك.": "Mark what you completed today; saved on your device.",
    "الورد اليومي": "Daily wird", "صائم اليوم": "Fasting today", "آخر 7 أيام": "Last 7 days",
    "سلسلة الصلوات الخمس": "Five-prayer streak",
    "تُحسب الأيام المتتالية التي أتممت فيها الصلوات الخمس.": "Counts consecutive days you completed all five prayers.",
    "الصلوات": "Prayers", "حاسبة الزكاة": "Zakat calculator",
    "النصاب = قيمة 85 غرامًا من الذهب، والزكاة 2.5٪ مما بلغ النصاب وحال عليه الحول.": "Nisab = the value of 85g of gold; zakat is 2.5% of wealth at/above nisab held for a lunar year.",
    "النقد والمدّخرات": "Cash & savings", "الذهب (غرام)": "Gold (grams)",
    "سعر غرام الذهب": "Gold price per gram", "الفضة (غرام)": "Silver (grams)",
    "سعر غرام الفضة": "Silver price per gram", "عروض التجارة (قيمتها)": "Trade goods (value)",
    "ديون عليك تُخصم": "Debts you owe (deducted)", "العملة": "Currency",
    "النصاب (85غ ذهب)": "Nisab (85g gold)", "المال الخاضع للزكاة": "Zakatable wealth",
    "زكاتك المستحقة": "Your zakat due", "مالك دون النصاب، فلا زكاة واجبة الآن.": "Your wealth is below nisab, so no zakat is due now.",
    "ينقصك عن النصاب": "Short of nisab by", "أدخل سعر غرام الذهب اليوم لحساب النصاب بدقة.": "Enter today's gold price per gram to calculate nisab accurately.",
    "التحدّي العائلي الأسبوعي": "Weekly family challenge",
    "هدف واحد لعائلتك هذا الأسبوع، بمتابعة محلية على جهازك فقط.": "One goal for your family this week, tracked locally on your device only.",
    "أذكار معًا": "Adhkar together", "جلسة أذكار صباح أو مساء مع العائلة": "A morning or evening adhkar session with the family",
    "صفحات قرآن معًا": "Quran pages together", "قراءة صفحات من القرآن معًا كل يوم": "Reading Quran pages together every day",
    "صلاة جماعة في البيت": "Congregational prayer at home", "صلاة واحدة على الأقل جماعةً في البيت": "At least one prayer in congregation at home",
    "هدف كل فرد (أيام في الأسبوع)": "Each member's goal (days per week)",
    "إضافة فرد": "Add member", "اسم الفرد": "Member name", "أضف": "Add", "حذف": "Delete",
    "أضف أفراد عائلتك لبدء التحدّي.": "Add your family members to start the challenge.",
    "تقدّم العائلة هذا الأسبوع": "Family progress this week", "أسبوع يبدأ": "Week starting",
    "هذه المتابعة محلية على جهازك ولا تُنشر؛ للمنافسة على الموقع راجع": "This tracking is local to your device and not published; for site competition see",
    "يبدأ أسبوع جديد كل اثنين وتُصفَّر العلامات مع بقاء الأسماء والهدف.": "A new week starts every Monday and marks reset, keeping names and goal.",
    "محرم": "Muharram", "صفر": "Safar", "ربيع الأول": "Rabi' al-Awwal", "ربيع الآخر": "Rabi' al-Thani",
    "جمادى الأولى": "Jumada al-Ula", "جمادى الآخرة": "Jumada al-Akhirah", "رجب": "Rajab",
    "شعبان": "Sha'ban", "رمضان": "Ramadan", "شوال": "Shawwal", "ذو القعدة": "Dhul-Qa'dah", "ذو الحجة": "Dhul-Hijjah",
    "الأحد": "Sunday", "الاثنين": "Monday", "الثلاثاء": "Tuesday", "الأربعاء": "Wednesday",
    "الخميس": "Thursday", "الجمعة": "Friday", "السبت": "Saturday",
    "أحد": "Sun", "اثنين": "Mon", "ثلاثاء": "Tue", "أربعاء": "Wed", "خميس": "Thu", "جمعة": "Fri", "سبت": "Sat",
    "رأس السنة الهجرية (1 محرم)": "Hijri New Year (1 Muharram)", "يوم عاشوراء (10 محرم)": "Day of Ashura (10 Muharram)",
    "بداية رمضان (1 رمضان)": "Start of Ramadan (1 Ramadan)", "آخر يوم من رمضان": "Last day of Ramadan",
    "ليلة وترية من العشر الأواخر — تحرَّ ليلة القدر": "Odd night of the last ten — seek Laylat al-Qadr",
    "عيد الفطر (1 شوال)": "Eid al-Fitr (1 Shawwal)", "يوم عرفة (9 ذو الحجة)": "Day of Arafah (9 Dhul-Hijjah)",
    "عيد الأضحى (10 ذو الحجة)": "Eid al-Adha (10 Dhul-Hijjah)",
    /* Ramadan mode */
    "إمساكية وختمة وتراويح": "Imsakiyah, khatmah & taraweeh", "رمضان الآن 🌙": "Ramadan now 🌙",
    "🌙 وضع رمضان": "🌙 Ramadan mode",
    "إمساكية الشهر وخطة ختمة ومتابعة التراويح — القليل الدائم.": "The month's imsakiyah, a khatmah plan and taraweeh tracking — small and steady.",
    "معاينة مبكرة: هذه إمساكية رمضان القادم وخطة للاستعداد، وتُفعَّل تلقائيًا عند دخول الشهر.": "Early preview: this is next Ramadan's imsakiyah and a prep plan; it activates automatically when the month begins.",
    "يبدأ رمضان اليوم بإذن الله.": "Ramadan begins today, by Allah's permission.",
    "الإمساكية": "Imsakiyah",
    "الإمساك هنا قبل الفجر بعشر دقائق احتياطًا، والإفطار عند المغرب.": "Imsak here is ten minutes before Fajr as a precaution; iftar is at Maghrib.",
    "تغيير المدينة أو طريقة الحساب من مواقيت الصلاة": "Change city or calculation method from Prayer times",
    "التاريخ": "Date", "الإمساك": "Imsak", "📖 خطة الختمة": "📖 Khatmah plan",
    "المصحف 604 صفحات. اختر عدد الختمات وأيام الإنجاز، وسجّل صفحاتك كل يوم.": "The mushaf is 604 pages. Choose completions and days, and log your pages daily.",
    "عدد الختمات": "Completions", "في أيام": "in days", "صفحات اليوم": "Today's pages",
    "+ صفحة": "+ page", "سجّل": "Log", "تصفير الخطة": "Reset plan",
    "🕌 متابعة التراويح": "🕌 Taraweeh tracking",
    "علّم كل ليلة صلّيت فيها التراويح (جماعة أو في البيت — المهم ألا تنقطع).": "Mark each night you prayed taraweeh (in congregation or at home — what matters is not stopping).",
    "ليلة": "night", "خطة الختمة والتراويح محفوظة على جهازك فقط.": "Your khatmah and taraweeh plan is saved on your device only.",
    /* hadith + lessons */
    "الأحاديث": "Hadith", "الأربعون والصحيحان بمصدرها": "The Forty & the two Sahihs, sourced",
    "📖 الأحاديث النبوية": "📖 Prophetic hadith",
    "أحاديث موثقة بمصدرها ورقمها، تُجلب مباشرة من مصدر مفتوح. اختر مجموعة ثم ابحث داخلها.": "Hadith documented with source and number, fetched live from an open source. Pick a collection, then search within it.",
    "جارٍ جلب الأحاديث من المصدر…": "Fetching hadith from the source…",
    "عرض المزيد": "Show more", "إعادة المحاولة": "Retry",
    "تعذّر الاتصال بمصدر الأحاديث الآن. تحقق من الإنترنت ثم أعد المحاولة.": "Could not reach the hadith source now. Check your internet and retry.",
    "لا نتائج مطابقة داخل هذه المجموعة. جرّب كلمة أخرى أو مجموعة أخرى.": "No matches in this collection. Try another word or collection.",
    "الأربعون النووية": "The Forty Nawawi", "صحيح البخاري": "Sahih al-Bukhari", "صحيح مسلم": "Sahih Muslim",
    "دروس قصيرة": "Short lessons", "عقيدة وفقه وسيرة مع تقدمك": "Creed, fiqh & seerah, with your progress",
    "🎓 دروس قصيرة": "🎓 Short lessons",
    "دروس تعريفية مختصرة للتعلم، وليست فتوى ولا تُغني عن سؤال أهل العلم في المسائل الخاصة.": "Brief introductory lessons for learning — not fatwas, and no substitute for asking scholars about specific matters.",
    "العقيدة": "Creed", "الفقه": "Fiqh", "السيرة": "Seerah",
    "علّمه منجزًا": "Mark as done", "✓ منجز — اضغط للإلغاء": "✓ Done — tap to undo",
    "أحسنت، إجابة صحيحة ✓": "Well done — correct ✓",
    "ليست الإجابة الصحيحة، حاول مرة أخرى.": "Not the correct answer — try again.",
    /* sync + shared family */
    "☁️ مزامنة الحساب": "☁️ Account sync", "مزامنة الحساب": "Account sync", "المزامنة": "Sync",
    "حفظك ووردك ومتابعتك اليومية تُنسخ إلى حسابك لتجدها على أي جهاز تسجّل فيه.": "Your memorization, wird and daily tracking are copied to your account so you find them on any device you sign in on.",
    "أنت تتصفح كضيف: بياناتك محفوظة على هذا الجهاز فقط. سجّل الدخول لتفعيل المزامنة.": "You're browsing as a guest: your data is on this device only. Sign in to enable sync.",
    "تسجيل الدخول": "Sign in",
    "المزامنة السحابية غير مفعّلة على الخادم بعد (جدول user_sync غير موجود) — بياناتك بأمان على هذا الجهاز فقط حتى تُفعَّل.": "Cloud sync is not enabled on the server yet — your data stays safely on this device until it is.",
    "جارٍ المزامنة…": "Syncing…", "زامن الآن": "Sync now",
    "تعذّرت المزامنة الآن (تحقق من الاتصال) — سنحاول مجددًا تلقائيًا، وبياناتك على الجهاز لم تُمسّ.": "Sync failed now (check your connection) — we'll retry automatically; your on-device data is untouched.",
    "تم جلب تقدمك من حسابك ودمجه مع هذا الجهاز.": "Your progress was fetched from your account and merged with this device.",
    "تحدّي العائلة المشترك": "Shared family challenge",
    "مجموعة عائلية واحدة برمز انضمام: كل فرد يرى تقدّم البقية هذا الأسبوع من متابعته اليومية (صلوات + ورد + صيام).": "One family group with a join code: everyone sees the others' progress this week from daily tracking (prayers + wird + fasting).",
    "سجّل الدخول لإنشاء مجموعة عائلية أو الانضمام برمز — التحدّي المحلي أعلاه يعمل دون حساب.": "Sign in to create a family group or join with a code — the local challenge above works without an account.",
    "اسم المجموعة (مثال: عائلة النور)": "Group name (e.g. Al-Noor family)",
    "اسمك كما يراه أهلك": "Your name as your family sees it",
    "إنشاء مجموعة": "Create group", "رمز الانضمام": "Join code", "انضمام": "Join", "أو": "or",
    "رمز الانضمام — شاركه مع أهلك:": "Join code — share it with your family:",
    "نسخ الرمز": "Copy code", "تم النسخ ✓": "Copied ✓", "مغادرة المجموعة": "Leave group",
    "تحديث التقدم": "Refresh progress", "أنت": "You", "المشرف": "Admin",
    "لم يحدّث هذا الأسبوع بعد": "No update this week yet",
    "حدث خطأ — حاول مجددًا.": "Something went wrong — try again.",
    "لم نجد مجموعة بهذا الرمز — تأكد من الحروف وحاول مجددًا.": "No group found with this code — check the letters and try again.",
    "اكتب اسم المجموعة واسمك أولًا.": "Enter the group name and your name first.",
    "اكتب الرمز واسمك أولًا.": "Enter the code and your name first.",
    "جارٍ التحميل…": "Loading…",
    "النقاط = صلوات الأسبوع (من 35) + أيام الورد ×2 + أيام الصيام ×2، من متابعتك اليومية أعلاه.": "Points = weekly prayers (of 35) + wird days ×2 + fasting days ×2, from your daily tracking above.",
    "صلوات": "prayers", "أيام ورد": "wird days", "أيام صيام": "fasting days",
    /* names of Allah / kids / global search (newer + anticipated tiles) */
    "أسماء الله الحسنى": "The 99 Names of Allah", "الأسماء الحسنى": "The Beautiful Names",
    "تعرّف على أسماء الله ومعانيها": "Learn Allah's names and their meanings",
    "ابحث في الأسماء…": "Search the names…", "الاسم": "Name", "المعنى": "Meaning",
    "الشرح": "Explanation", "اسم اليوم": "Name of the day",
    "أطفال أَثَر": "ATHAR Kids", "ركن الأطفال": "Kids' corner", "للأطفال": "For kids",
    "قصص وأنشطة للأطفال": "Stories & activities for kids", "قصص الأطفال": "Kids' stories",
    "أنشطة للأطفال": "Kids' activities", "حروف وقصص وألعاب": "Letters, stories & games",
    "بحث شامل": "Global search", "ابحث في أَثَر…": "Search ATHAR…", "ابحث في أَثَر": "Search ATHAR",
    "نتائج البحث": "Search results", "لا نتائج": "No results",
    /* village-on-the-web + generic chrome */
    "🏜️ قرية أَثَر بالموقع ↗": "🏜️ ATHAR Village on the web ↗",
    "قرية أَثَر بالموقع ↗": "ATHAR Village on the web ↗",
    "قرية أَثَر بالموقع": "ATHAR Village on the web",
    "عبادة": "Worship", "ملفي": "My profile", "الرئيسية": "Home", "تعلّم": "Learn",
    "العب": "Play", "قرية أَثَر": "ATHAR Village", "المتصدرون": "Leaderboard",
    "دخول": "Sign in", "إلغاء": "Cancel", "حفظ": "Save", "تم": "Done",
    "الوضع الليلي": "Dark mode", "الوضع الفاتح": "Light mode", "الوضع الداكن": "Dark mode",
    "جارٍ الحفظ…": "Saving…", "تم الحفظ ✓": "Saved ✓"
  };

  /* Phrase patterns for composite/dynamic strings (applied longest-first
     inside short text nodes that are not an exact dictionary hit). */
  var PHRASES = Object.keys(DICT)
    .filter(function (k) { return k.length >= 4; })
    .sort(function (a, b) { return b.length - a.length; });

  var PATTERNS = [
    [/^آخر مزامنة:\s*/, "Last sync: "],
    [/^بعد\s+(.+)$/, "in $1"],
    [/^✓ محمّلة دون اتصال ·\s*(\d+)\s*آية صوتًا$/, "✓ Downloaded for offline · $1 ayahs of audio"],
    [/^اليوم\s+(\d+)\s+رمضان\s+(\d+)هـ.*$/, "Day $1 of Ramadan $2 AH — may Allah accept it from us and you."],
    [/^مفعّلة: جُدول\s*(\d+)\s*تنبيهًا للسبعة أيام القادمة\.?$/, "On: $1 alerts scheduled for the next seven days."],
    [/^مفعّلة ما دامت الصفحة مفتوحة:\s*(\d+)\s*تنبيهًا قادمًا\.?$/, "On while this page is open: $1 upcoming alerts."],
    [/^حان وقت صلاة\s+/, "It's time for "],
    [/^الله أكبر — حان الآن وقت صلاة\s+/, "Allahu Akbar — it's now time for "],
    [/^بعد\s+(\d+)\s*يومًا$/, "in $1 days"],
    [/^بقي\s+(\d+)\s*يومًا على رمضان.*$/, "$1 days left until Ramadan"],
    [/^غدًا يبدأ رمضان بإذن الله.*$/, "Ramadan begins tomorrow, by Allah's permission"],
    [/^هدفك:\s*(\d+)\s*صفحة يوميًا تقريبًا\.?$/, "Your goal: about $1 pages a day."],
    [/^قرأت\s+(\d+)\s*من\s+(\d+)\s*صفحة\s*\((\d+)٪\)$/, "Read $1 of $2 pages ($3%)"],
    [/^(\d+)\s*من\s+(\d+)$/, "$1 of $2"],
    [/^يُعرض أول\s+(\d+)\s*منها$/, "Showing the first $1"],
    [/^حديث رقم\s+(\d+)$/, "Hadith no. $1"],
    [/^عرض\s+(\d+)\s*من\s+(\d+)\s*حديثًا في هذه المجموعة$/, "Showing $1 of $2 hadith in this collection"],
    [/^تقدّمك:\s*(\d+)\s*\/\s*(\d+)\s*درسًا$/, "Your progress: $1 / $2 lessons"],
    [/^المصدر:\s*/, "Source: "],
    [/^سؤال سريع:\s*/, "Quick question: "],
    [/^(\d+)\s*يوم متتالٍ$/, "$1-day streak"],
    [/^(\d+)\s*أيام متتالية$/, "$1-day streak"],
    [/^(\d+)\s*يومًا$/, "$1 days"],
    [/^(\d+)\s*يوم$/, "$1 days"],
    [/^(\d+)\s*ليلة$/, "$1 nights"],
    [/^(\d+)\s*صفحة$/, "$1 pages"],
    [/^(\d+)\s*آية$/, "$1 ayahs"],
    [/^سورة\s+/, "Surah "],
    [/^الآية المختارة:\s*/, "Selected ayah: "],
    [/^القارئ الآن:\s*/, "Reciter now: "],
    [/^سمعتك تقول:\s*/, "I heard you say: "],
    [/^بحثت عن:\s*/, "Searched for: "],
    [/^هـ$/, "AH"],
    [/(\d)\s*هـ\b/g, "$1 AH"],
    [/^ص$/, "AM"], [/^م$/, "PM"]
  ];

  var ARABIC = /[؀-ۿ]/;
  /* Never touch sacred wording or user-generated content containers. */
  var SKIP = "script,style,textarea,[contenteditable],[data-no-i18n]," +
    ".qr-ayah-text,.qr-result-text,.ax-text,.adhkar-text,.hf-off-ayah," +
    ".benefit-text,.house-word-text,.lp-text,.lb-name,.house-user,[lang='ar']:not(html)";

  var originals = new WeakMap();      // text node -> original Arabic
  var attrOriginals = new WeakMap();  // element -> {attr: original}
  var ATTRS = ["placeholder", "title", "aria-label"];
  var applying = false;

  function translateString(s) {
    var trimmed = s.trim();
    if (!trimmed || !ARABIC.test(trimmed)) return s;
    var lead = s.slice(0, s.length - s.trimStart().length);
    var trail = s.slice(s.trimEnd().length);
    if (Object.prototype.hasOwnProperty.call(DICT, trimmed)) {
      return lead + DICT[trimmed] + trail;
    }
    for (var i = 0; i < PATTERNS.length; i++) {
      if (PATTERNS[i][0].test(trimmed)) {
        return lead + trimmed.replace(PATTERNS[i][0], PATTERNS[i][1]) + trail;
      }
    }
    if (trimmed.length <= 160) {
      var out = trimmed, changed = false;
      for (var j = 0; j < PHRASES.length; j++) {
        var k = PHRASES[j];
        if (out.indexOf(k) !== -1) { out = out.split(k).join(DICT[k]); changed = true; }
      }
      if (changed) {
        out = out.replace(/(\d)\s*هـ\b/g, "$1 AH").replace(/\s+·\s+أَثَر$/, " · ATHAR");
        return lead + out + trail;
      }
    }
    return s;
  }

  function inSkipped(node) {
    var el = node.nodeType === 1 ? node : node.parentElement;
    return !el || !!el.closest(SKIP);
  }

  function processText(node) {
    if (!node.nodeValue || !ARABIC.test(node.nodeValue)) {
      if (!originals.has(node)) return;
    }
    if (inSkipped(node)) return;
    if (lang() === "en") {
      if (!originals.has(node)) originals.set(node, node.nodeValue);
      var next = translateString(originals.get(node));
      if (next !== node.nodeValue) node.nodeValue = next;
    } else if (originals.has(node)) {
      if (node.nodeValue !== originals.get(node)) node.nodeValue = originals.get(node);
    }
  }

  function processAttrs(el) {
    if (inSkipped(el)) return;
    ATTRS.forEach(function (attr) {
      var val = el.getAttribute && el.getAttribute(attr);
      if (val == null) return;
      var saved = attrOriginals.get(el) || {};
      if (lang() === "en") {
        if (saved[attr] == null && ARABIC.test(val)) {
          saved[attr] = val; attrOriginals.set(el, saved);
        }
        if (saved[attr] != null) {
          var next = translateString(saved[attr]);
          if (next !== val) el.setAttribute(attr, next);
        }
      } else if (saved[attr] != null && val !== saved[attr]) {
        el.setAttribute(attr, saved[attr]);
      }
    });
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { processText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.nodeType === 1) processAttrs(root);
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: function (n) {
        if (n.nodeType === 1 && n.matches && n.matches("script,style")) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var n;
    while ((n = walker.nextNode())) {
      if (n.nodeType === 3) processText(n);
      else processAttrs(n);
    }
  }

  function applyAll() {
    if (applying || !document.body) return;
    applying = true;
    try { walk(document.body); } finally { applying = false; }
    paintButtons();
  }

  var queued = false;
  function queueApply() {
    if (queued) return;
    queued = true;
    var run = function () { queued = false; applyAll(); injectButtons(); };
    if (window.requestAnimationFrame) requestAnimationFrame(run);
    else setTimeout(run, 30);
  }

  function refreshLang() { queueApply(); }

  var observer = null;
  function startObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver(function (mutations) {
      if (applying) return;
      for (var i = 0; i < mutations.length; i++) {
        var m = mutations[i];
        if (m.type === "attributes" && m.target === document.documentElement) {
          queueApply(); return;
        }
        if (m.type === "childList" && m.addedNodes.length) { queueApply(); return; }
        if (m.type === "characterData") {
          /* A module re-rendered Arabic into a node we had translated:
             forget the stale original so the new text is handled fresh. */
          if (lang() === "en" && ARABIC.test(m.target.nodeValue || "")) {
            originals.delete(m.target);
          }
          queueApply(); return;
        }
      }
    });
    observer.observe(document.documentElement, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ["lang", "dir"]
    });
  }

  function init() {
    injectButtons();
    applyAll();
    startObserver();
    /* app.js toggles language on #langBtn; html[lang] observer covers it,
       this is a belt-and-braces re-check after its re-render settles. */
    document.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest("#langBtn")) {
        setTimeout(queueApply, 60);
        setTimeout(queueApply, 400);
      }
    }, true);
    document.documentElement.classList.add("athar-theme-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  /* Late-injected header/topbar (app-shell) — a few gentle retries. */
  [300, 1000, 2500].forEach(function (ms) { setTimeout(function () { injectButtons(); queueApply(); }, ms); });

  window.AtharThemeI18n = {
    toggleTheme: function () { applyTheme(theme === "dark" ? "light" : "dark", true); },
    setTheme: function (t) { applyTheme(t, true); },
    theme: function () { return theme; },
    refresh: queueApply
  };
})();
