/* أَثَر — التقويم الهجري + أدوات العبادة (متابعة يومية، زكاة، تحدّي عائلي).
   ملف واحد مستقل: يضيف قسمين data-page="hijri" و data-page="tools" إلى <main>
   وبلاطتين في #worship .hub-tiles، ويتولّى إظهارهما حصريًا عند #/hijri و #/tools
   (app.js لا يعرف هذين المسارين فيحوّلهما إلى home؛ لذلك يعمل هذا الملف بعده).
   التاريخ الهجري: Intl islamic-umalqura (تقويم أم القرى الحسابي).
   كل البيانات محلية في localStorage فقط — لا خادم ولا لوحة صدارة وهمية.
   يُضمَّن بعد app.js:  <script src="calendar-tools.js"></script> */
(function () {
  'use strict';
  if (window.__atharCalendarTools) return;
  window.__atharCalendarTools = true;

  /* ---------- لغة ---------- */
  function lang() {
    try { return localStorage.getItem('athar-lang') === 'en' ? 'en' : 'ar'; }
    catch (e) { return 'ar'; }
  }
  var T = {
    ar: {
      hijriTile: 'التقويم الهجري', hijriTileSub: 'اليوم والمناسبات والعدّ التنازلي',
      toolsTile: 'أدوات العبادة', toolsTileSub: 'متابعة يومية وزكاة وتحدّي عائلي',
      hijriH: '🌙 التقويم الهجري', hijriSub: 'تاريخ اليوم والمناسبات القادمة — القليل الدائم.',
      today: 'اليوم', nextEvent: 'المناسبة القادمة', inDays: function (n) { return n === 0 ? 'اليوم' : n === 1 ? 'غدًا' : 'بعد ' + n + ' يومًا'; },
      upcoming: 'مناسبات قادمة', prevMonth: 'الشهر السابق', nextMonth: 'الشهر التالي', thisMonth: 'هذا الشهر',
      monthEvents: 'مناسبات هذا الشهر', noMonthEvents: 'لا مناسبات كبرى في هذا الشهر.',
      moonNote: 'تنبيه: هذا تقويم أم القرى الحسابي؛ قد يختلف بدء الشهر بيوم واحد بحسب رؤية الهلال في بلدك، فاعتمد إعلان بلدك للصيام والعيد.',
      fastHintMonThu: 'اليوم الاثنين/الخميس — يُستحبّ صيامه لمن قدر.',
      whiteDays: 'الأيام البيض', monThu: 'صيام الاثنين/الخميس (مستحب)',
      legendMajor: 'مناسبة', legendWhite: 'أيام بيض (13–15)', legendFast: 'اثنين/خميس',
      toolsH: '🧮 أدوات العبادة', toolsSub: 'متابعتك اليومية وحاسبة الزكاة وتحدّي عائلتك — كلها على جهازك فقط.',
      trackerH: 'متابعة اليوم', trackerSub: 'علّم ما أتممته اليوم؛ تُحفظ على جهازك.',
      prayers: ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'],
      wird: 'الورد اليومي', fasting: 'صائم اليوم',
      weekH: 'آخر 7 أيام', streak: 'سلسلة الصلوات الخمس', streakDays: function (n) { return n + (n === 1 ? ' يوم' : ' أيام'); },
      streakNote: 'تُحسب الأيام المتتالية التي أتممت فيها الصلوات الخمس.',
      prayersShort: 'الصلوات', doneOf: function (a, b) { return a + ' من ' + b; },
      zakatH: 'حاسبة الزكاة', zakatSub: 'النصاب = قيمة 85 غرامًا من الذهب، والزكاة 2.5٪ مما بلغ النصاب وحال عليه الحول.',
      cash: 'النقد والمدّخرات', goldGrams: 'الذهب (غرام)', goldPrice: 'سعر غرام الذهب',
      silverGrams: 'الفضة (غرام)', silverPrice: 'سعر غرام الفضة',
      trade: 'عروض التجارة (قيمتها)', debts: 'ديون عليك تُخصم', currency: 'العملة',
      nisab: 'النصاب (85غ ذهب)', zakatable: 'المال الخاضع للزكاة', zakatDue: 'زكاتك المستحقة',
      belowNisab: 'مالك دون النصاب، فلا زكاة واجبة الآن.', shortBy: 'ينقصك عن النصاب',
      needGoldPrice: 'أدخل سعر غرام الذهب اليوم لحساب النصاب بدقة.',
      zakatNote: 'هذه حاسبة تقديرية للمال والذهب والفضة وعروض التجارة فقط؛ لا تشمل زكاة الزروع والأنعام والأسهم بتفاصيلها، ولا تُغني عن سؤال أهل العلم في حالتك الخاصة.',
      familyH: 'التحدّي العائلي الأسبوعي', familySub: 'هدف واحد لعائلتك هذا الأسبوع، بمتابعة محلية على جهازك فقط.',
      goals: {
        adhkar: ['أذكار معًا', 'جلسة أذكار صباح أو مساء مع العائلة'],
        quran: ['صفحات قرآن معًا', 'قراءة صفحات من القرآن معًا كل يوم'],
        congregation: ['صلاة جماعة في البيت', 'صلاة واحدة على الأقل جماعةً في البيت']
      },
      targetLabel: 'هدف كل فرد (أيام في الأسبوع)', addMember: 'إضافة فرد', memberName: 'اسم الفرد',
      add: 'أضف', remove: 'حذف', noMembers: 'أضف أفراد عائلتك لبدء التحدّي.',
      familyProgress: 'تقدّم العائلة هذا الأسبوع', weekOf: 'أسبوع يبدأ',
      localOnly: 'هذه المتابعة محلية على جهازك ولا تُنشر؛ للمنافسة على الموقع راجع',
      leaders: 'المتصدرون', newWeekNote: 'يبدأ أسبوع جديد كل اثنين وتُصفَّر العلامات مع بقاء الأسماء والهدف.'
    },
    en: {
      hijriTile: 'Hijri Calendar', hijriTileSub: 'Today, occasions & countdown',
      toolsTile: 'Worship Tools', toolsTileSub: 'Daily tracker, zakat & family challenge',
      hijriH: '🌙 Hijri Calendar', hijriSub: 'Today’s date and upcoming occasions — small and steady.',
      today: 'Today', nextEvent: 'Next occasion', inDays: function (n) { return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : 'in ' + n + ' days'; },
      upcoming: 'Upcoming occasions', prevMonth: 'Previous month', nextMonth: 'Next month', thisMonth: 'This month',
      monthEvents: 'Occasions this month', noMonthEvents: 'No major occasions this month.',
      moonNote: 'Note: this is the calculated Umm al-Qura calendar; a month may start a day earlier or later by local moon sighting — follow your country’s announcement for fasting and Eid.',
      fastHintMonThu: 'Today is Monday/Thursday — fasting it is recommended for whoever is able.',
      whiteDays: 'White Days', monThu: 'Mon/Thu fast (recommended)',
      legendMajor: 'Occasion', legendWhite: 'White Days (13–15)', legendFast: 'Mon/Thu',
      toolsH: '🧮 Worship Tools', toolsSub: 'Your daily tracker, zakat calculator and family challenge — all on your device only.',
      trackerH: 'Today’s tracker', trackerSub: 'Tick what you have completed today; saved on your device.',
      prayers: ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'],
      wird: 'Daily wird', fasting: 'Fasting today',
      weekH: 'Last 7 days', streak: 'Five-prayers streak', streakDays: function (n) { return n + (n === 1 ? ' day' : ' days'); },
      streakNote: 'Consecutive days with all five prayers completed.',
      prayersShort: 'Prayers', doneOf: function (a, b) { return a + ' of ' + b; },
      zakatH: 'Zakat calculator', zakatSub: 'Nisab = the value of 85g of gold; zakat is 2.5% of wealth at/above nisab held for a lunar year.',
      cash: 'Cash & savings', goldGrams: 'Gold (grams)', goldPrice: 'Gold price per gram',
      silverGrams: 'Silver (grams)', silverPrice: 'Silver price per gram',
      trade: 'Trade goods (value)', debts: 'Debts you owe (deducted)', currency: 'Currency',
      nisab: 'Nisab (85g gold)', zakatable: 'Zakatable wealth', zakatDue: 'Your zakat due',
      belowNisab: 'Your wealth is below nisab, so no zakat is due now.', shortBy: 'Short of nisab by',
      needGoldPrice: 'Enter today’s gold price per gram to compute nisab accurately.',
      zakatNote: 'An estimate for money, gold, silver and trade goods only; it does not cover crops, livestock or share details, and does not replace asking a scholar about your specific case.',
      familyH: 'Weekly family challenge', familySub: 'One goal for your family this week, tracked locally on your device only.',
      goals: {
        adhkar: ['Adhkar together', 'A morning or evening adhkar sitting with family'],
        quran: ['Quran pages together', 'Read pages of Quran together each day'],
        congregation: ['Congregation at home', 'At least one prayer in congregation at home']
      },
      targetLabel: 'Each member’s goal (days per week)', addMember: 'Add member', memberName: 'Member name',
      add: 'Add', remove: 'Remove', noMembers: 'Add your family members to start the challenge.',
      familyProgress: 'Family progress this week', weekOf: 'Week starting',
      localOnly: 'This tracking is local to your device and is not published; for site competition see',
      leaders: 'Leaderboard', newWeekNote: 'A new week starts each Monday; ticks reset while names and goal stay.'
    }
  };
  function t() { return T[lang()]; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function store(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

  /* ---------- تحويل هجري (أم القرى) ---------- */
  var DAY = 86400000;
  var hFmt = null;
  try {
    hFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',
      { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
    hFmt.format(new Date()); // تحقق مبكر من دعم التقويم
  } catch (e) { hFmt = null; }

  // تاريخ ميلادي عند ظهر UTC حتى لا تؤثر المنطقة الزمنية/التوقيت الصيفي
  function utcNoon(y, m, d) { return new Date(Date.UTC(y, m - 1, d, 12)); }
  function todayGreg() {
    var n = new Date();
    return utcNoon(n.getFullYear(), n.getMonth() + 1, n.getDate());
  }
  function addDays(date, n) { return new Date(date.getTime() + n * DAY); }
  function toHijri(greg) {
    if (!hFmt) return null;
    var parts = hFmt.formatToParts(greg), out = {};
    parts.forEach(function (p) {
      if (p.type === 'day' || p.type === 'month' || p.type === 'year') out[p.type] = parseInt(p.value, 10);
    });
    return { y: out.year, m: out.month, d: out.day };
  }
  function approxDays(h) { return h.y * 354.36667 + h.m * 29.53059 + h.d; }
  // ميلادي يقابل تاريخًا هجريًا: تقدير ثم تصحيح تكراري حتى التطابق التام
  function hijriToGreg(hy, hm, hd) {
    var epoch = Date.UTC(622, 6, 19, 12); // 1 محرم 1هـ تقريبًا (ميلادي استباقي)
    var est = epoch + Math.round((hy - 1) * 354.36667 + (hm - 1) * 29.53059 + (hd - 1)) * DAY;
    var date = new Date(est), target = { y: hy, m: hm, d: hd };
    for (var i = 0; i < 8; i++) {
      var cur = toHijri(date);
      if (!cur) return date;
      var diff = Math.round(approxDays(target) - approxDays(cur));
      if (diff === 0) break;
      date = addDays(date, diff);
    }
    // مسح احتياطي ±3 أيام إن لم يتطابق
    var c = toHijri(date);
    if (!c || c.y !== hy || c.m !== hm || c.d !== hd) {
      for (var k = -3; k <= 3; k++) {
        var cand = addDays(date, k), ch = toHijri(cand);
        if (ch && ch.y === hy && ch.m === hm && ch.d === hd) return cand;
      }
    }
    return date;
  }
  function daysInHijriMonth(hy, hm) {
    var first = hijriToGreg(hy, hm, 1);
    var next = hm === 12 ? hijriToGreg(hy + 1, 1, 1) : hijriToGreg(hy, hm + 1, 1);
    return Math.round((next - first) / DAY);
  }

  var MONTHS = {
    ar: ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
         'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'],
    en: ['Muharram', 'Safar', 'Rabi‘ al-Awwal', 'Rabi‘ al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah',
         'Rajab', 'Sha‘ban', 'Ramadan', 'Shawwal', 'Dhul-Qa‘dah', 'Dhul-Hijjah']
  };
  var WEEKDAYS = {
    ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  };
  var WEEKDAYS_SHORT = {
    ar: ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'],
    en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
  };
  function hijriLabel(h) {
    return h.d + ' ' + MONTHS[lang()][h.m - 1] + ' ' + h.y + (lang() === 'ar' ? ' هـ' : ' AH');
  }
  function gregLabel(greg) {
    return new Intl.DateTimeFormat(lang() === 'ar' ? 'ar-AE' : 'en-GB',
      { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(greg);
  }
  function gregShort(greg) {
    return new Intl.DateTimeFormat(lang() === 'ar' ? 'ar-AE' : 'en-GB',
      { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(greg);
  }

  /* ---------- المناسبات ---------- */
  // major: تدخل العدّ التنازلي وقائمة الشهر. بلا مولد (مختلف فيه) عمدًا.
  function eventsFor(h, greg) {
    var ev = [], L = lang();
    function add(key, ar, en, major) { ev.push({ key: key, name: L === 'ar' ? ar : en, major: !!major }); }
    if (h.m === 1 && h.d === 1) add('newyear', 'رأس السنة الهجرية (1 محرم)', 'Hijri New Year (1 Muharram)', true);
    if (h.m === 1 && h.d === 10) add('ashura', 'يوم عاشوراء (10 محرم)', 'Day of Ashura (10 Muharram)', true);
    if (h.m === 9 && h.d === 1) add('ramadan-start', 'بداية رمضان (1 رمضان)', 'Ramadan begins (1 Ramadan)', true);
    if (h.m === 9 && h.d === daysInHijriMonth(h.y, 9)) add('ramadan-end', 'آخر يوم من رمضان', 'Last day of Ramadan', true);
    if (h.m === 9 && h.d >= 21 && h.d % 2 === 1)
      add('qadr', 'ليلة وترية من العشر الأواخر — تحرَّ ليلة القدر', 'Odd night of the last ten — seek Laylat al-Qadr', true);
    if (h.m === 10 && h.d === 1) add('eid-fitr', 'عيد الفطر (1 شوال)', 'Eid al-Fitr (1 Shawwal)', true);
    if (h.m === 12 && h.d === 9) add('arafah', 'يوم عرفة (9 ذو الحجة)', 'Day of Arafah (9 Dhul-Hijjah)', true);
    if (h.m === 12 && h.d === 10) add('eid-adha', 'عيد الأضحى (10 ذو الحجة)', 'Eid al-Adha (10 Dhul-Hijjah)', true);
    if (h.m === 12 && h.d >= 11 && h.d <= 13) add('tashreeq', 'أيام التشريق (' + h.d + ' ذو الحجة)', 'Days of Tashreeq (' + h.d + ' Dhul-Hijjah)', true);
    // الأيام البيض 13–15 كل شهر (عدا 13 ذو الحجة: من التشريق ويُنهى عن صومه)
    if (h.d >= 13 && h.d <= 15 && !(h.m === 12 && h.d === 13))
      add('white', t().whiteDays + ' (' + h.d + ' ' + MONTHS[L][h.m - 1] + ')',
          t().whiteDays + ' (' + h.d + ' ' + MONTHS[L][h.m - 1] + ')', false);
    // تلميح صيام الاثنين/الخميس (لا في رمضان ولا أيام العيد/التشريق)
    var wd = greg.getUTCDay();
    var noFast = h.m === 9 || (h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13);
    if ((wd === 1 || wd === 4) && !noFast) add('mon-thu', t().monThu, t().monThu, false);
    return ev;
  }
  function upcomingEvents(fromGreg, count) {
    var out = [], seen = {};
    for (var i = 0; i < 420 && out.length < count; i++) {
      var g = addDays(fromGreg, i), h = toHijri(g);
      if (!h) break;
      eventsFor(h, g).forEach(function (e) {
        if (e.major && !seen[e.key] && out.length < count) {
          seen[e.key] = true;
          out.push({ name: e.name, key: e.key, greg: g, hijri: h, inDays: i });
        }
      });
    }
    return out;
  }

  /* ---------- أنماط (بادئة ct-) ---------- */
  var CSS = [
    '.ct-page{max-width:860px}',
    '.ct-card{background:linear-gradient(160deg,#FFFDF4,#F3E5C3);border:1px solid var(--line,#6B3F2429);border-radius:18px;padding:20px;margin-top:16px}',
    '.ct-card h3{margin:0 0 4px;font-size:24px;color:var(--teal,#174F4A)}',
    '.ct-sub{opacity:.75;margin:0 0 12px;font-size:15px}',
    '.ct-today{text-align:center;background:linear-gradient(160deg,var(--teal,#174F4A),var(--teal2,#1D5A52));color:#F7EED8;border-color:var(--gold2,#C79A3B)}',
    '.ct-today .ct-hijri-big{font-family:Amiri,serif;font-size:clamp(30px,7vw,44px);font-weight:700;color:var(--gold-soft,#D9B45C);line-height:1.4}',
    '.ct-today .ct-greg{opacity:.92;font-size:16px}',
    '.ct-chip{display:inline-block;background:#C79A3B33;border:1px solid var(--gold2,#C79A3B);border-radius:999px;padding:2px 12px;margin:6px 3px 0;font-size:14px;font-weight:700}',
    '.ct-hint{margin-top:10px;font-size:15px;opacity:.95}',
    '.ct-count{display:flex;align-items:center;gap:16px;flex-wrap:wrap}',
    '.ct-count-num{font-family:Amiri,serif;font-size:52px;font-weight:700;color:var(--gold,#7A5A12);line-height:1;min-width:74px;text-align:center}',
    '.ct-count-num small{display:block;font-family:Tajawal,sans-serif;font-size:13px;font-weight:700;opacity:.8}',
    '.ct-list{list-style:none;margin:10px 0 0;padding:0}',
    '.ct-list li{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:9px 2px;border-bottom:1px solid var(--line,#6B3F2429)}',
    '.ct-list li:last-child{border-bottom:none}',
    '.ct-list .ct-when{opacity:.8;font-size:14px;white-space:nowrap}',
    '.ct-month-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',
    '.ct-month-title{font-family:Amiri,serif;font-size:26px;font-weight:700;color:var(--teal,#174F4A)}',
    '.ct-navbtn{border:1px solid var(--gold2,#C79A3B);background:#FFF9EA;color:var(--ink,#26362F);border-radius:12px;padding:8px 14px;cursor:pointer;font-family:inherit;font-weight:700;font-size:14px;min-height:44px}',
    '.ct-navbtn:hover{border-color:var(--gold,#7A5A12)}',
    '.ct-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:12px}',
    '.ct-dow{text-align:center;font-weight:700;font-size:13px;color:var(--gold,#7A5A12);padding:4px 0}',
    '.ct-day{position:relative;background:#FFFDF6;border:1px solid var(--line,#6B3F2429);border-radius:12px;min-height:58px;padding:5px 4px;text-align:center}',
    '.ct-day .ct-hd{font-family:Amiri,serif;font-size:20px;font-weight:700;line-height:1.25}',
    '.ct-day .ct-gd{font-size:11px;opacity:.65;line-height:1.2}',
    '.ct-day.ct-empty{background:transparent;border-color:transparent}',
    '.ct-day.ct-is-today{border:2px solid var(--teal,#174F4A);background:#E4EFE4}',
    '.ct-day.ct-major{background:linear-gradient(160deg,#F6E7BE,#EFDBA4);border-color:var(--gold2,#C79A3B)}',
    '.ct-dots{display:flex;justify-content:center;gap:3px;margin-top:3px;min-height:8px}',
    '.ct-dot{width:8px;height:8px;border-radius:50%;background:var(--gold,#7A5A12)}',
    '.ct-dot.ct-dot-white{background:#FFFDF6;border:1.5px solid var(--teal,#174F4A)}',
    '.ct-dot.ct-dot-fast{background:var(--olive,#5F6B3A)}',
    '.ct-legend{display:flex;gap:16px;flex-wrap:wrap;margin-top:12px;font-size:13px;opacity:.9}',
    '.ct-legend span{display:inline-flex;align-items:center;gap:6px}',
    '.ct-note{font-size:14px;opacity:.8;margin-top:14px}',
    '.ct-toggles{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}',
    '.ct-toggle{border:1.5px solid var(--gold2,#C79A3B);background:#FFFDF6;color:var(--ink,#26362F);border-radius:999px;padding:9px 16px;cursor:pointer;font-family:inherit;font-weight:700;font-size:15px;min-height:44px}',
    '.ct-toggle[aria-pressed="true"]{background:var(--teal,#174F4A);border-color:var(--teal,#174F4A);color:#F7EED8}',
    '.ct-week{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:12px;text-align:center}',
    '.ct-week .ct-wday{background:#FFFDF6;border:1px solid var(--line,#6B3F2429);border-radius:12px;padding:7px 2px;font-size:13px}',
    '.ct-week .ct-wday.ct-is-today{border:2px solid var(--teal,#174F4A)}',
    '.ct-week .ct-wname{font-weight:700;color:var(--gold,#7A5A12)}',
    '.ct-week .ct-wrow{line-height:1.55;white-space:nowrap}',
    '.ct-streak{display:flex;align-items:center;gap:14px;margin-top:14px;flex-wrap:wrap}',
    '.ct-streak b{font-family:Amiri,serif;font-size:34px;color:var(--gold,#7A5A12);line-height:1}',
    '.ct-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:8px}',
    '.ct-field label{display:block;font-weight:700;font-size:14px;margin-bottom:4px}',
    '.ct-field input,.ct-field select{width:100%;padding:11px 12px;border:1.5px solid var(--gold2,#C79A3B);border-radius:12px;background:#FFFDF6;color:var(--ink,#26362F);font-family:inherit;font-size:16px;min-height:44px}',
    '.ct-result{margin-top:16px;background:linear-gradient(160deg,var(--teal,#174F4A),var(--teal2,#1D5A52));color:#F7EED8;border-radius:14px;padding:16px}',
    '.ct-result .ct-rrow{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:4px 0}',
    '.ct-result .ct-due{font-family:Amiri,serif;font-size:32px;font-weight:700;color:var(--gold-soft,#D9B45C)}',
    '.ct-goals{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-top:10px}',
    '.ct-goal{text-align:start;border:1.5px solid var(--gold2,#C79A3B);background:#FFFDF6;color:var(--ink,#26362F);border-radius:14px;padding:13px;cursor:pointer;font-family:inherit;min-height:44px}',
    '.ct-goal strong{display:block;font-size:16px}',
    '.ct-goal small{opacity:.75}',
    '.ct-goal[aria-pressed="true"]{background:#E4EFE4;border-color:var(--teal,#174F4A);box-shadow:inset 0 0 0 1.5px var(--teal,#174F4A)}',
    '.ct-member{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#FFFDF6;border:1px solid var(--line,#6B3F2429);border-radius:14px;padding:10px 12px;margin-top:10px}',
    '.ct-member .ct-mname{font-weight:700;min-width:84px;flex:1}',
    '.ct-days{display:flex;gap:5px}',
    '.ct-daybtn{width:38px;height:44px;border-radius:10px;border:1.5px solid var(--gold2,#C79A3B);background:#FFF9EA;color:var(--ink,#26362F);cursor:pointer;font-family:inherit;font-weight:700;font-size:12px;padding:0}',
    '.ct-daybtn[aria-pressed="true"]{background:var(--teal,#174F4A);border-color:var(--teal,#174F4A);color:#F7EED8}',
    '.ct-remove{border:none;background:transparent;color:#9A3B26;cursor:pointer;font-family:inherit;font-weight:700;font-size:14px;min-height:44px;padding:6px}',
    '.ct-addrow{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}',
    '.ct-addrow input{flex:1;min-width:160px;padding:11px 12px;border:1.5px solid var(--gold2,#C79A3B);border-radius:12px;background:#FFFDF6;font-family:inherit;font-size:16px;min-height:44px}',
    '.ct-progress{height:16px;background:#EAD9B8;border-radius:999px;overflow:hidden;margin-top:8px}',
    '.ct-progress i{display:block;height:100%;background:linear-gradient(90deg,var(--gold2,#C79A3B),var(--teal,#174F4A));transition:width .3s ease}',
    '@media (max-width:520px){.ct-day{min-height:50px}.ct-day .ct-hd{font-size:17px}.ct-card{padding:16px 13px}.ct-daybtn{width:34px}}'
  ].join('\n');

  /* ---------- قسم التقويم ---------- */
  var view = null; // {y, m} الشهر المعروض
  function renderHijri(box) {
    var L = lang(), s = t(), today = todayGreg(), hToday = toHijri(today);
    if (!hToday) { box.innerHTML = '<div class="ct-card"><p class="ct-note">' + esc(s.moonNote) + '</p></div>'; return; }
    if (!view) view = { y: hToday.y, m: hToday.m };
    var todayEvents = eventsFor(hToday, today);
    var majorToday = todayEvents.filter(function (e) { return e.major || e.key === 'white'; });
    var fastHint = todayEvents.some(function (e) { return e.key === 'mon-thu'; });
    var upcoming = upcomingEvents(today, 5);
    var next = upcoming[0];

    var html = '';
    html += '<div class="ct-card ct-today"><div>' + esc(s.today) + ' · ' + esc(WEEKDAYS[L][today.getUTCDay()]) + '</div>' +
      '<div class="ct-hijri-big">' + esc(hijriLabel(hToday)) + '</div>' +
      '<div class="ct-greg">' + esc(gregLabel(today)) + '</div>';
    majorToday.forEach(function (e) { html += '<span class="ct-chip">' + esc(e.name) + '</span>'; });
    if (fastHint) html += '<div class="ct-hint">🌙 ' + esc(s.fastHintMonThu) + '</div>';
    html += '</div>';

    if (next) {
      html += '<div class="ct-card"><h3>' + esc(s.nextEvent) + '</h3><div class="ct-count">' +
        '<div class="ct-count-num">' + next.inDays + '<small>' + esc(s.inDays(next.inDays)) + '</small></div>' +
        '<div><strong style="font-size:19px">' + esc(next.name) + '</strong><br>' +
        esc(hijriLabel(next.hijri)) + ' · ' + esc(gregShort(next.greg)) + '</div></div>';
      html += '<h3 style="margin-top:18px">' + esc(s.upcoming) + '</h3><ul class="ct-list">';
      upcoming.forEach(function (e) {
        html += '<li><span>' + esc(e.name) + '</span><span class="ct-when">' +
          esc(hijriLabel(e.hijri)) + ' · ' + esc(gregShort(e.greg)) + ' · ' + esc(s.inDays(e.inDays)) + '</span></li>';
      });
      html += '</ul></div>';
    }

    // شبكة الشهر
    var firstGreg = hijriToGreg(view.y, view.m, 1);
    var dim = daysInHijriMonth(view.y, view.m);
    var offset = firstGreg.getUTCDay(); // الأسبوع يبدأ الأحد
    html += '<div class="ct-card"><div class="ct-month-head">' +
      '<button type="button" class="ct-navbtn" data-ct-prev aria-label="' + esc(s.prevMonth) + '">' + (L === 'ar' ? '→ ' : '← ') + esc(s.prevMonth) + '</button>' +
      '<div class="ct-month-title">' + esc(MONTHS[L][view.m - 1]) + ' ' + view.y + (L === 'ar' ? ' هـ' : ' AH') + '</div>' +
      '<button type="button" class="ct-navbtn" data-ct-next aria-label="' + esc(s.nextMonth) + '">' + esc(s.nextMonth) + (L === 'ar' ? ' ←' : ' →') + '</button></div>';
    if (view.y !== hToday.y || view.m !== hToday.m)
      html += '<div style="text-align:center;margin-top:8px"><button type="button" class="ct-navbtn" data-ct-thismonth>' + esc(s.thisMonth) + '</button></div>';
    html += '<div class="ct-grid">';
    for (var w = 0; w < 7; w++) html += '<div class="ct-dow">' + esc(WEEKDAYS_SHORT[L][w]) + '</div>';
    for (var o = 0; o < offset; o++) html += '<div class="ct-day ct-empty"></div>';
    var monthEvents = [];
    for (var d = 1; d <= dim; d++) {
      var g = addDays(firstGreg, d - 1), h = { y: view.y, m: view.m, d: d };
      var evs = eventsFor(h, g);
      var isMajor = evs.some(function (e) { return e.major; });
      var isWhite = evs.some(function (e) { return e.key === 'white'; });
      var isFast = evs.some(function (e) { return e.key === 'mon-thu'; });
      var isToday = h.y === hToday.y && h.m === hToday.m && h.d === hToday.d;
      evs.forEach(function (e) { if (e.major) monthEvents.push({ d: d, name: e.name, greg: g }); });
      html += '<div class="ct-day' + (isMajor ? ' ct-major' : '') + (isToday ? ' ct-is-today' : '') + '"' +
        (evs.length ? ' title="' + esc(evs.map(function (e) { return e.name; }).join(' · ')) + '"' : '') + '>' +
        '<div class="ct-hd">' + d + '</div><div class="ct-gd">' + g.getUTCDate() + '/' + (g.getUTCMonth() + 1) + '</div>' +
        '<div class="ct-dots">' +
        (isMajor ? '<span class="ct-dot"></span>' : '') +
        (isWhite ? '<span class="ct-dot ct-dot-white"></span>' : '') +
        (isFast ? '<span class="ct-dot ct-dot-fast"></span>' : '') +
        '</div></div>';
    }
    html += '</div>';
    html += '<div class="ct-legend">' +
      '<span><span class="ct-dot"></span>' + esc(s.legendMajor) + '</span>' +
      '<span><span class="ct-dot ct-dot-white"></span>' + esc(s.legendWhite) + '</span>' +
      '<span><span class="ct-dot ct-dot-fast"></span>' + esc(s.legendFast) + '</span></div>';
    html += '<h3 style="margin-top:18px">' + esc(s.monthEvents) + '</h3>';
    if (monthEvents.length) {
      html += '<ul class="ct-list">';
      monthEvents.forEach(function (e) {
        html += '<li><span>' + e.d + ' ' + esc(MONTHS[L][view.m - 1]) + ' — ' + esc(e.name) + '</span>' +
          '<span class="ct-when">' + esc(gregShort(e.greg)) + '</span></li>';
      });
      html += '</ul>';
    } else html += '<p class="ct-sub">' + esc(s.noMonthEvents) + '</p>';
    html += '<p class="ct-note">ℹ️ ' + esc(s.moonNote) + '</p></div>';

    box.innerHTML = html;
    box.querySelector('[data-ct-prev]').onclick = function () {
      view = view.m === 1 ? { y: view.y - 1, m: 12 } : { y: view.y, m: view.m - 1 };
      renderHijri(box);
    };
    box.querySelector('[data-ct-next]').onclick = function () {
      view = view.m === 12 ? { y: view.y + 1, m: 1 } : { y: view.y, m: view.m + 1 };
      renderHijri(box);
    };
    var tm = box.querySelector('[data-ct-thismonth]');
    if (tm) tm.onclick = function () { view = { y: hToday.y, m: hToday.m }; renderHijri(box); };
  }

  /* ---------- أدوات: المتابعة اليومية ---------- */
  var TRACK_KEY = 'athar-ct-tracker-v1';
  function dateKey(greg) {
    return greg.getUTCFullYear() + '-' +
      String(greg.getUTCMonth() + 1).padStart(2, '0') + '-' +
      String(greg.getUTCDate()).padStart(2, '0');
  }
  function blankDay() { return { p: [false, false, false, false, false], wird: false, fast: false }; }
  function loadTracker() { var v = store(TRACK_KEY, {}); return (v && typeof v === 'object') ? v : {}; }
  function dayOf(data, greg) {
    var d = data[dateKey(greg)];
    if (!d || !Array.isArray(d.p) || d.p.length !== 5) return blankDay();
    return { p: d.p.map(Boolean), wird: !!d.wird, fast: !!d.fast };
  }
  function streak(data) {
    var today = todayGreg(), n = 0, cursor = today;
    // إن لم تكتمل صلوات اليوم بعد، لا تنكسر السلسلة قبل انتهاء اليوم
    if (!dayOf(data, today).p.every(Boolean)) cursor = addDays(today, -1);
    while (dayOf(data, cursor).p.every(Boolean)) { n++; cursor = addDays(cursor, -1); if (n > 3650) break; }
    return n;
  }
  function renderTracker(box) {
    var s = t(), L = lang(), data = loadTracker(), today = todayGreg();
    var day = dayOf(data, today);
    var done = day.p.filter(Boolean).length + (day.wird ? 1 : 0) + (day.fast ? 1 : 0);
    var html = '<div class="ct-card"><h3>📿 ' + esc(s.trackerH) + '</h3>' +
      '<p class="ct-sub">' + esc(s.trackerSub) + ' (' + esc(s.doneOf(done, 7)) + ')</p>' +
      '<div class="ct-toggles">';
    s.prayers.forEach(function (name, i) {
      html += '<button type="button" class="ct-toggle" data-ct-prayer="' + i + '" aria-pressed="' + day.p[i] + '">' +
        (day.p[i] ? '✓ ' : '') + esc(name) + '</button>';
    });
    html += '<button type="button" class="ct-toggle" data-ct-wird aria-pressed="' + day.wird + '">' +
      (day.wird ? '✓ ' : '') + '📖 ' + esc(s.wird) + '</button>';
    html += '<button type="button" class="ct-toggle" data-ct-fast aria-pressed="' + day.fast + '">' +
      (day.fast ? '✓ ' : '') + '🌙 ' + esc(s.fasting) + '</button>';
    html += '</div>';

    html += '<h3 style="margin-top:20px">' + esc(s.weekH) + '</h3><div class="ct-week">';
    for (var i = 6; i >= 0; i--) {
      var g = addDays(today, -i), dd = dayOf(data, g), pc = dd.p.filter(Boolean).length;
      html += '<div class="ct-wday' + (i === 0 ? ' ct-is-today' : '') + '">' +
        '<div class="ct-wname">' + esc(WEEKDAYS_SHORT[L][g.getUTCDay()]) + '</div>' +
        '<div>' + g.getUTCDate() + '/' + (g.getUTCMonth() + 1) + '</div>' +
        '<div class="ct-wrow" title="' + esc(s.prayersShort) + '">🕌 ' + pc + '/5</div>' +
        '<div class="ct-wrow" title="' + esc(s.wird) + '">📖 ' + (dd.wird ? '✓' : '·') + '</div>' +
        '<div class="ct-wrow" title="' + esc(s.fasting) + '">🌙 ' + (dd.fast ? '✓' : '·') + '</div></div>';
    }
    html += '</div>';
    html += '<div class="ct-streak"><b>🔥 ' + streak(data) + '</b><div><strong>' + esc(s.streak) +
      ' — ' + esc(s.streakDays(streak(data))) + '</strong><br><span class="ct-sub">' + esc(s.streakNote) + '</span></div></div>';
    html += '</div>';
    box.innerHTML = html;

    function update(mut) {
      var d2 = loadTracker(), cur = dayOf(d2, todayGreg());
      mut(cur);
      d2[dateKey(todayGreg())] = cur;
      save(TRACK_KEY, d2);
      renderTracker(box);
    }
    box.querySelectorAll('[data-ct-prayer]').forEach(function (btn) {
      btn.onclick = function () {
        var i = parseInt(btn.getAttribute('data-ct-prayer'), 10);
        update(function (cur) { cur.p[i] = !cur.p[i]; });
      };
    });
    box.querySelector('[data-ct-wird]').onclick = function () { update(function (cur) { cur.wird = !cur.wird; }); };
    box.querySelector('[data-ct-fast]').onclick = function () { update(function (cur) { cur.fast = !cur.fast; }); };
  }

  /* ---------- أدوات: الزكاة ---------- */
  var ZAKAT_KEY = 'athar-ct-zakat-v1';
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; }
  function money(n, cur) {
    var fmt = new Intl.NumberFormat(lang() === 'ar' ? 'ar-AE' : 'en-US',
      { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return fmt.format(n) + (cur ? ' ' + cur : '');
  }
  function renderZakat(box) {
    var s = t();
    var z = store(ZAKAT_KEY, {});
    if (!z || typeof z !== 'object') z = {};
    var fields = [
      ['cash', s.cash], ['goldGrams', s.goldGrams], ['goldPrice', s.goldPrice],
      ['silverGrams', s.silverGrams], ['silverPrice', s.silverPrice],
      ['trade', s.trade], ['debts', s.debts]
    ];
    var html = '<div class="ct-card"><h3>💰 ' + esc(s.zakatH) + '</h3>' +
      '<p class="ct-sub">' + esc(s.zakatSub) + '</p><div class="ct-fields">';
    fields.forEach(function (f) {
      html += '<div class="ct-field"><label for="ct-z-' + f[0] + '">' + esc(f[1]) + '</label>' +
        '<input id="ct-z-' + f[0] + '" data-ct-z="' + f[0] + '" type="number" inputmode="decimal" min="0" step="any" value="' +
        esc(z[f[0]] == null ? '' : z[f[0]]) + '"></div>';
    });
    html += '<div class="ct-field"><label for="ct-z-currency">' + esc(s.currency) + '</label>' +
      '<input id="ct-z-currency" data-ct-z="currency" type="text" maxlength="8" value="' +
      esc(z.currency || 'AED') + '"></div>';
    html += '</div><div class="ct-result" data-ct-zresult></div>' +
      '<p class="ct-note">ℹ️ ' + esc(s.zakatNote) + '</p></div>';
    box.innerHTML = html;

    var result = box.querySelector('[data-ct-zresult]');
    function compute() {
      var vals = {};
      box.querySelectorAll('[data-ct-z]').forEach(function (inp) {
        vals[inp.getAttribute('data-ct-z')] = inp.value;
      });
      save(ZAKAT_KEY, vals);
      var cur = String(vals.currency || '').trim();
      var goldVal = num(vals.goldGrams) * num(vals.goldPrice);
      var silverVal = num(vals.silverGrams) * num(vals.silverPrice);
      var wealth = Math.max(0, num(vals.cash) + goldVal + silverVal + num(vals.trade) - num(vals.debts));
      var nisab = 85 * num(vals.goldPrice);
      var out = '';
      if (!num(vals.goldPrice)) {
        out = '<div class="ct-rrow"><span>' + esc(s.zakatable) + '</span><strong>' + esc(money(wealth, cur)) + '</strong></div>' +
          '<div class="ct-rrow"><span>⚠️ ' + esc(s.needGoldPrice) + '</span></div>';
      } else if (wealth >= nisab) {
        out = '<div class="ct-rrow"><span>' + esc(s.nisab) + '</span><span>' + esc(money(nisab, cur)) + '</span></div>' +
          '<div class="ct-rrow"><span>' + esc(s.zakatable) + '</span><span>' + esc(money(wealth, cur)) + '</span></div>' +
          '<div class="ct-rrow"><span>' + esc(s.zakatDue) + ' (2.5٪)</span><span class="ct-due">' + esc(money(wealth * 0.025, cur)) + '</span></div>';
      } else {
        out = '<div class="ct-rrow"><span>' + esc(s.nisab) + '</span><span>' + esc(money(nisab, cur)) + '</span></div>' +
          '<div class="ct-rrow"><span>' + esc(s.zakatable) + '</span><span>' + esc(money(wealth, cur)) + '</span></div>' +
          '<div class="ct-rrow"><strong>' + esc(s.belowNisab) + '</strong></div>' +
          '<div class="ct-rrow"><span>' + esc(s.shortBy) + '</span><span>' + esc(money(nisab - wealth, cur)) + '</span></div>';
      }
      result.innerHTML = out;
    }
    box.querySelectorAll('[data-ct-z]').forEach(function (inp) {
      inp.addEventListener('input', compute);
    });
    compute();
  }

  /* ---------- أدوات: التحدّي العائلي ---------- */
  var FAMILY_KEY = 'athar-ct-family-v1';
  function weekStartGreg() {
    var today = todayGreg(), dow = today.getUTCDay(); // 0 أحد … 1 اثنين
    var sinceMonday = (dow + 6) % 7;
    return addDays(today, -sinceMonday);
  }
  function loadFamily() {
    var f = store(FAMILY_KEY, null);
    if (!f || typeof f !== 'object') f = {};
    if (!f.goal || !t().goals[f.goal]) f.goal = 'adhkar';
    f.target = Math.min(7, Math.max(1, parseInt(f.target, 10) || 5));
    if (!Array.isArray(f.members)) f.members = [];
    f.members = f.members.slice(0, 12).map(function (m) {
      var checks = Array.isArray(m.checks) ? m.checks.slice(0, 7).map(Boolean) : [];
      while (checks.length < 7) checks.push(false);
      return { name: String(m.name || '').slice(0, 40), checks: checks };
    }).filter(function (m) { return m.name; });
    var ws = dateKey(weekStartGreg());
    if (f.week !== ws) { // أسبوع جديد: تصفير العلامات وبقاء الأسماء والهدف
      f.week = ws;
      f.members.forEach(function (m) { m.checks = [false, false, false, false, false, false, false]; });
      save(FAMILY_KEY, f);
    }
    return f;
  }
  function renderFamily(box) {
    var s = t(), L = lang(), f = loadFamily();
    var dayOrder = [1, 2, 3, 4, 5, 6, 0]; // اثنين … أحد
    var totalChecks = 0;
    f.members.forEach(function (m) { totalChecks += m.checks.filter(Boolean).length; });
    var goalTotal = f.members.length * f.target;
    var pct = goalTotal ? Math.min(100, Math.round(totalChecks / goalTotal * 100)) : 0;

    var html = '<div class="ct-card"><h3>👨‍👩‍👧 ' + esc(s.familyH) + '</h3>' +
      '<p class="ct-sub">' + esc(s.familySub) + ' ' + esc(s.weekOf) + ' ' + esc(gregShort(weekStartGreg())) + '.</p>' +
      '<div class="ct-goals">';
    Object.keys(s.goals).forEach(function (key) {
      html += '<button type="button" class="ct-goal" data-ct-goal="' + key + '" aria-pressed="' + (f.goal === key) + '">' +
        '<strong>' + esc(s.goals[key][0]) + '</strong><small>' + esc(s.goals[key][1]) + '</small></button>';
    });
    html += '</div>';
    html += '<div class="ct-fields" style="max-width:280px"><div class="ct-field">' +
      '<label for="ct-f-target">' + esc(s.targetLabel) + '</label>' +
      '<select id="ct-f-target" data-ct-target>';
    for (var n = 1; n <= 7; n++)
      html += '<option value="' + n + '"' + (f.target === n ? ' selected' : '') + '>' + n + '</option>';
    html += '</select></div></div>';

    if (!f.members.length) html += '<p class="ct-sub" style="margin-top:14px">' + esc(s.noMembers) + '</p>';
    f.members.forEach(function (m, mi) {
      var count = m.checks.filter(Boolean).length;
      html += '<div class="ct-member"><span class="ct-mname">' + esc(m.name) +
        ' <small class="ct-sub">(' + count + '/' + f.target + ')</small></span><span class="ct-days">';
      dayOrder.forEach(function (dow, di) {
        html += '<button type="button" class="ct-daybtn" data-ct-check="' + mi + ':' + di + '" aria-pressed="' +
          m.checks[di] + '" title="' + esc(WEEKDAYS[L][dow]) + '">' + esc(WEEKDAYS_SHORT[L][dow].slice(0, 2)) + '</button>';
      });
      html += '</span><button type="button" class="ct-remove" data-ct-remove="' + mi + '">' + esc(s.remove) + '</button></div>';
    });

    html += '<div class="ct-addrow"><input type="text" data-ct-newname maxlength="40" placeholder="' +
      esc(s.memberName) + '" aria-label="' + esc(s.addMember) + '">' +
      '<button type="button" class="ct-navbtn" data-ct-add>' + esc(s.add) + '</button></div>';

    if (f.members.length) {
      html += '<p style="margin:16px 0 0"><strong>' + esc(s.familyProgress) + ':</strong> ' +
        totalChecks + '/' + goalTotal + ' (' + pct + '٪)</p>' +
        '<div class="ct-progress" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100">' +
        '<i style="width:' + pct + '%"></i></div>';
    }
    html += '<p class="ct-note">ℹ️ ' + esc(s.localOnly) + ' <a href="#/leaders">' + esc(s.leaders) + '</a>. ' +
      esc(s.newWeekNote) + '</p></div>';
    box.innerHTML = html;

    function update(mut) { var f2 = loadFamily(); mut(f2); save(FAMILY_KEY, f2); renderFamily(box); }
    box.querySelectorAll('[data-ct-goal]').forEach(function (btn) {
      btn.onclick = function () { update(function (f2) { f2.goal = btn.getAttribute('data-ct-goal'); }); };
    });
    box.querySelector('[data-ct-target]').onchange = function (e) {
      update(function (f2) { f2.target = parseInt(e.target.value, 10) || 5; });
    };
    box.querySelectorAll('[data-ct-check]').forEach(function (btn) {
      btn.onclick = function () {
        var parts = btn.getAttribute('data-ct-check').split(':');
        update(function (f2) {
          var m = f2.members[parseInt(parts[0], 10)];
          if (m) m.checks[parseInt(parts[1], 10)] = !m.checks[parseInt(parts[1], 10)];
        });
      };
    });
    box.querySelectorAll('[data-ct-remove]').forEach(function (btn) {
      btn.onclick = function () {
        var i = parseInt(btn.getAttribute('data-ct-remove'), 10);
        update(function (f2) { f2.members.splice(i, 1); });
      };
    });
    var nameInput = box.querySelector('[data-ct-newname]');
    function addMember() {
      var name = nameInput.value.trim();
      if (!name) return;
      update(function (f2) {
        if (f2.members.length < 12)
          f2.members.push({ name: name.slice(0, 40), checks: [false, false, false, false, false, false, false] });
      });
    }
    box.querySelector('[data-ct-add]').onclick = addMember;
    nameInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') addMember(); });
  }

  /* ---------- التركيب والتوجيه ---------- */
  var hijriSection, toolsSection, hijriBox, trackerBox, zakatBox, familyBox, tileHijri, tileTools;

  function makeSection(page, heading, sub) {
    var sec = document.createElement('section');
    sec.className = 'section page ct-page';
    sec.id = 'ct-' + page;
    sec.setAttribute('data-page', page);
    sec.innerHTML = '<h2 data-ct-heading></h2><p class="sub" data-ct-sub></p><div data-ct-body></div>';
    return sec;
  }
  function setHeadings() {
    var s = t();
    hijriSection.querySelector('[data-ct-heading]').textContent = s.hijriH;
    hijriSection.querySelector('[data-ct-sub]').textContent = s.hijriSub;
    toolsSection.querySelector('[data-ct-heading]').textContent = s.toolsH;
    toolsSection.querySelector('[data-ct-sub]').textContent = s.toolsSub;
    if (tileHijri) {
      tileHijri.querySelector('strong').textContent = s.hijriTile;
      tileHijri.querySelector('small').textContent = s.hijriTileSub;
    }
    if (tileTools) {
      tileTools.querySelector('strong').textContent = s.toolsTile;
      tileTools.querySelector('small').textContent = s.toolsTileSub;
    }
  }
  function renderAll() {
    if (!hijriSection) return;
    setHeadings();
    renderHijri(hijriBox);
    renderTracker(trackerBox);
    renderZakat(zakatBox);
    renderFamily(familyBox);
  }
  function currentRoute() {
    return (location.hash || '').replace(/^#\/?/, '').split('/')[0].split('?')[0];
  }
  function applyOwnRoute() {
    var route = currentRoute();
    if (route !== 'hijri' && route !== 'tools') {
      // اترك بقية الصفحات لـ app.js؛ فقط تأكد أن قسمينا مخفيان
      if (hijriSection) hijriSection.classList.remove('active');
      if (toolsSection) toolsSection.classList.remove('active');
      return;
    }
    // إظهار حصري: app.js حوّل المسار المجهول إلى home، فنصحّح بعده
    document.querySelectorAll('[data-page]').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-page') === route);
    });
    document.querySelectorAll('[data-page-link]').forEach(function (a) {
      var on = a.getAttribute('data-page-link') === 'worship';
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = (route === 'hijri' ? t().hijriTile : t().toolsTile) + ' · ' +
      (lang() === 'ar' ? 'أَثَر' : 'ATHAR');
    renderAll(); // تاريخ/يوم جديد عند كل دخول
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function scheduleRoute() { setTimeout(applyOwnRoute, 0); } // بعد معالج app.js دائمًا

  function mount() {
    var main = document.querySelector('main');
    if (!main || document.getElementById('ct-hijri')) return;

    var style = document.createElement('style');
    style.id = 'ct-styles';
    style.textContent = CSS;
    document.head.appendChild(style);

    hijriSection = makeSection('hijri');
    toolsSection = makeSection('tools');
    hijriBox = hijriSection.querySelector('[data-ct-body]');
    var toolsBody = toolsSection.querySelector('[data-ct-body]');
    trackerBox = document.createElement('div');
    zakatBox = document.createElement('div');
    familyBox = document.createElement('div');
    toolsBody.appendChild(trackerBox);
    toolsBody.appendChild(zakatBox);
    toolsBody.appendChild(familyBox);
    main.appendChild(hijriSection);
    main.appendChild(toolsSection);

    var tiles = document.querySelector('#worship .hub-tiles');
    if (tiles) {
      tileHijri = document.createElement('a');
      tileHijri.className = 'home-tile';
      tileHijri.href = '#/hijri';
      tileHijri.innerHTML = '<span class="home-tile-ic">🌙</span><strong></strong><small></small>';
      tileTools = document.createElement('a');
      tileTools.className = 'home-tile';
      tileTools.href = '#/tools';
      tileTools.innerHTML = '<span class="home-tile-ic">🧮</span><strong></strong><small></small>';
      tiles.appendChild(tileHijri);
      tiles.appendChild(tileTools);
    }

    renderAll();
    window.addEventListener('hashchange', scheduleRoute);
    scheduleRoute();

    // تبديل اللغة في app.js يغيّر localStorage واتجاه الصفحة دون إعادة تحميل
    var lastLang = lang();
    function onLangMaybeChanged() {
      setTimeout(function () {
        if (lang() !== lastLang) { lastLang = lang(); renderAll(); scheduleRoute(); }
      }, 0);
    }
    var langBtn = document.getElementById('langBtn');
    if (langBtn) langBtn.addEventListener('click', onLangMaybeChanged);
    if (window.MutationObserver) {
      new MutationObserver(onLangMaybeChanged).observe(document.documentElement,
        { attributes: true, attributeFilter: ['lang', 'dir'] });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  // للاختبار فقط (node/وحدة التحكم) — لا يعتمد عليه الموقع
  window.ATHAR_CT = {
    toHijri: toHijri, hijriToGreg: hijriToGreg, daysInHijriMonth: daysInHijriMonth,
    eventsFor: eventsFor, upcomingEvents: upcomingEvents
  };
})();
