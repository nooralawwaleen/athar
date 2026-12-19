/* أَثَر — تقويم عبادات سنوي + بحث شامل واحد (search-calendar.js)
   ملف واحد مستقل، يُضمَّن بعد app.js وبقية الوحدات:
     <script src="search-calendar.js"></script>
   يضيف:
   7) #/worship-year — تقويم عبادات للسنة الميلادية: الأيام البيض (13–15 هجري
      كل شهر)، صيام الاثنين/الخميس، عاشوراء، عرفة، عشر ذي الحجة، رمضان،
      والعيدان. يُحسب بمسح أيام السنة وتحويلها بـ Intl islamic-umalqura
      (تقويم أم القرى الحسابي؛ قد يختلف بدء الشهر بيوم بحسب رؤية الهلال).
      تعليم «أتممته» محلي في localStorage، وملف .ics للمناسبات الكبرى
      مع تنبيه قبلها بيوم يُستورد في تقويم الهاتف (هذه الصفحة نفسها لا
      ترسل إشعارات مجدولة). بلاطة في مركز «عبادة» (#worship .hub-tiles).
   8) #/search[/<كلمة>] — بحث واحد مجمّع: القرآن (AlQuran Cloud، نفس
      مصدر quran.js)، الحديث (نفس مجموعات fawazahmed0 في learn-plus.js:
      الأربعون النووية + أبواب من الصحيحين — ليست الصحيحين كاملين)،
      الأذكار (عناوين الأبواب فقط؛ نصوص adhkar-plus.js داخل إغلاقها
      غير مكشوفة لهذا الملف، فنربط إلى أبوابها بصدق)، والمكتبة
      (window.ATHAR_DATA.books + مقالات library من data.js).
      بلاطة في مركز «تعلّم» (#learn .hub-tiles).
   app.js لا يعرف هذين المسارين فيحوّلهما إلى home؛ لذلك نعيد فرض
   صفحتينا بعد دورة الحدث (setTimeout 0) مهما كان ترتيب التحميل. */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  if (root.__atharSearchCalendar) return;
  root.__atharSearchCalendar = true;

  /* ---------- لغة وأدوات ---------- */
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
  function store(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  /* تطبيع عربي للبحث: حذف التشكيل وتوحيد الألف/التاء/الألف المقصورة */
  function normAr(s) {
    return String(s || '')
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[إأآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .toLowerCase().trim();
  }
  function matchesAll(haystack, query) {
    var h = normAr(haystack);
    return normAr(query).split(/\s+/).filter(Boolean).every(function (tok) {
      return h.indexOf(tok) >= 0;
    });
  }

  /* ---------- تحويل هجري (أم القرى) — نفس أسلوب calendar-tools.js ---------- */
  var DAY = 86400000;
  var hFmt = null;
  try {
    hFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',
      { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
    hFmt.format(new Date());
  } catch (e) { hFmt = null; }
  function utcNoon(y, m, d) { return new Date(Date.UTC(y, m - 1, d, 12)); }
  function addDays(date, n) { return new Date(date.getTime() + n * DAY); }
  function todayGreg() {
    var n = new Date();
    return utcNoon(n.getFullYear(), n.getMonth() + 1, n.getDate());
  }
  function toHijri(greg) {
    if (!hFmt) return null;
    var out = {};
    hFmt.formatToParts(greg).forEach(function (p) {
      if (p.type === 'day' || p.type === 'month' || p.type === 'year')
        out[p.type] = parseInt(p.value, 10);
    });
    return { y: out.year, m: out.month, d: out.day };
  }
  function isoOf(greg) {
    return greg.getUTCFullYear() + '-' +
      String(greg.getUTCMonth() + 1).padStart(2, '0') + '-' +
      String(greg.getUTCDate()).padStart(2, '0');
  }
  var HMONTHS = {
    ar: ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
         'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'],
    en: ['Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani", 'Jumada al-Ula',
         'Jumada al-Akhirah', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal',
         "Dhul-Qa'dah", 'Dhul-Hijjah']
  };
  var WEEKDAYS = {
    ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  };
  function hijriLabel(h) {
    return h.d + ' ' + HMONTHS[lang()][h.m - 1] + ' ' + h.y + (lang() === 'ar' ? ' هـ' : ' AH');
  }
  function gregLabel(greg) {
    return new Intl.DateTimeFormat(lang() === 'ar' ? 'ar-AE' : 'en-GB',
      { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(greg);
  }
  function gregShort(greg) {
    return new Intl.DateTimeFormat(lang() === 'ar' ? 'ar-AE' : 'en-GB',
      { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(greg);
  }
  function gregMonthLabel(y, m0) {
    return new Intl.DateTimeFormat(lang() === 'ar' ? 'ar-AE' : 'en-GB',
      { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(utcNoon(y, m0 + 1, 1));
  }

  /* ---------- 7) مسح سنة ميلادية كاملة ----------
     يعيد عناصر مرتبة زمنيًا: {type, start, end, hijriStart, days?}
     الأنواع: ramadan | dhulhijjah | ashura | arafah | eid-fitr | eid-adha
              | white (مجموعة 13–15، days فيها كل يوم) | mon-thu (يوم واحد)
     لا صيام مستحبًا في رمضان (فرض) ولا يومي العيد وأيام التشريق 11–13
     ذي الحجة، فتُستبعد الاثنين/الخميس فيها ويُستبعد 13 ذي الحجة من البيض. */
  function scanYear(year) {
    var items = [];
    if (!hFmt) return items;
    var start = utcNoon(year, 1, 1), end = utcNoon(year, 12, 31);
    var ramadan = null, dhul = null, white = null;
    function flushWhite() { if (white) { items.push(white); white = null; } }
    for (var g = start; g <= end; g = addDays(g, 1)) {
      var h = toHijri(g), wd = g.getUTCDay();
      var noFast = h.m === 9 || (h.m === 10 && h.d === 1) ||
                   (h.m === 12 && h.d >= 10 && h.d <= 13);
      /* رمضان: نطاق متصل */
      if (h.m === 9) {
        /* قد تضم السنة الميلادية رمضانين (أولهما وآخرهما) */
        if (!ramadan || ramadan.hijriStart.y !== h.y) {
          ramadan = { type: 'ramadan', start: g, end: g, hijriStart: h,
                      truncatedStart: h.d !== 1 };
          items.push(ramadan);
        } else ramadan.end = g;
      } else if (ramadan && !ramadan.closed) {
        ramadan.closed = true;
        ramadan.truncatedEnd = false;
      }
      /* عشر ذي الحجة 1–10: نطاق متصل */
      if (h.m === 12 && h.d >= 1 && h.d <= 10) {
        if (!dhul || dhul.hijriStart.y !== h.y) {
          dhul = { type: 'dhulhijjah', start: g, end: g, hijriStart: h,
                   truncatedStart: h.d !== 1 };
          items.push(dhul);
        } else dhul.end = g;
      }
      /* مناسبات مفردة */
      if (h.m === 1 && h.d === 10)
        items.push({ type: 'ashura', start: g, end: g, hijriStart: h });
      if (h.m === 12 && h.d === 9)
        items.push({ type: 'arafah', start: g, end: g, hijriStart: h });
      if (h.m === 10 && h.d === 1)
        items.push({ type: 'eid-fitr', start: g, end: g, hijriStart: h });
      if (h.m === 12 && h.d === 10)
        items.push({ type: 'eid-adha', start: g, end: g, hijriStart: h });
      /* الأيام البيض 13–15 (عدا 13 ذي الحجة: من التشريق) */
      var isWhite = h.d >= 13 && h.d <= 15 && !(h.m === 12 && h.d === 13);
      if (isWhite) {
        if (!white || white.hijriStart.y !== h.y || white.hijriStart.m !== h.m) {
          flushWhite();
          white = { type: 'white', start: g, end: g, hijriStart: h, days: [] };
        }
        white.end = g;
        white.days.push({ greg: g, hijri: h });
      } else if (h.d > 15 || h.d < 13) {
        flushWhite();
      }
      /* الاثنين/الخميس */
      if ((wd === 1 || wd === 4) && !noFast)
        items.push({ type: 'mon-thu', start: g, end: g, hijriStart: h });
    }
    flushWhite();
    if (ramadan && !ramadan.closed) ramadan.truncatedEnd = true;
    if (dhul && dhul.end.getTime() === end.getTime() &&
        toHijri(dhul.end).d < 10) dhul.truncatedEnd = true;
    items.sort(function (a, b) { return a.start - b.start; });
    return items;
  }
  var MAJOR = { ramadan: 1, dhulhijjah: 1, ashura: 1, arafah: 1,
                'eid-fitr': 1, 'eid-adha': 1 };
  function itemTitle(it) {
    switch (it.type) {
      case 'ramadan': return t('🌙 رمضان', '🌙 Ramadan');
      case 'dhulhijjah': return t('🕋 عشر ذي الحجة', '🕋 Ten Days of Dhul-Hijjah');
      case 'ashura': return t('عاشوراء — صيام مستحب', 'Ashura — recommended fast');
      case 'arafah': return t('يوم عرفة — صيام مستحب لغير الحاج', 'Day of Arafah — recommended fast (non-pilgrims)');
      case 'eid-fitr': return t('🎉 عيد الفطر', '🎉 Eid al-Fitr');
      case 'eid-adha': return t('🎉 عيد الأضحى', '🎉 Eid al-Adha');
      case 'white': return t('الأيام البيض', 'White Days') + ' — ' +
        HMONTHS[lang()][it.hijriStart.m - 1] + ' ' + it.hijriStart.y +
        (lang() === 'ar' ? ' هـ' : ' AH');
      case 'mon-thu': return t('صيام الاثنين/الخميس', 'Mon/Thu fast');
    }
    return it.type;
  }
  function itemNote(it) {
    switch (it.type) {
      case 'ramadan':
        return t('شهر الصيام الفرض. تفاصيل الورد والتراويح في صفحة رمضان.',
                 'The obligatory fasting month. Wird and Taraweeh details are on the Ramadan page.');
      case 'dhulhijjah':
        return t('يُستحب صيام أيامها التسعة الأولى وآكدها يوم عرفة؛ ويومها العاشر عيد الأضحى لا يُصام.',
                 'Fasting the first nine days is recommended, most emphatically Arafah; the tenth is Eid al-Adha and is not fasted.');
      case 'ashura':
        return t('يُستحب صيامه، ويُستحب صيام تاسوعاء (9 محرم، ' +
                   gregShort(addDays(it.start, -1)) + ') معه.',
                 'Fasting it is recommended, as is Tasu‘a (9 Muharram, ' +
                   gregShort(addDays(it.start, -1)) + ') with it.');
      case 'arafah':
        return t('صيامه لغير الحاج يكفّر سنة ماضية وسنة باقية كما في صحيح مسلم.',
                 'For non-pilgrims it expiates the past and coming year, as in Sahih Muslim.');
      case 'eid-fitr':
        return t('1 شوال — يوم عيد، لا يُصام.', '1 Shawwal — a day of Eid, not fasted.');
      case 'eid-adha':
        return t('10 ذو الحجة — يوم عيد، لا يُصام، وتليه أيام التشريق 11–13.',
                 '10 Dhul-Hijjah — a day of Eid, not fasted, followed by the Tashreeq days 11–13.');
      case 'white':
        if (it.hijriStart.m === 9)
          return t('داخل رمضان، فصيامها فرض الشهر نفسه.',
                   'Within Ramadan, so fasting them is part of the month itself.');
        if (it.hijriStart.m === 12)
          return t('13 ذي الحجة من أيام التشريق لا يُصام، فالبيض هنا 14 و15 فقط.',
                   '13 Dhul-Hijjah is a Tashreeq day and is not fasted, so the White Days here are 14 and 15 only.');
        return t('صيام 13 و14 و15 من كل شهر هجري مستحب.',
                 'Fasting the 13th, 14th and 15th of each Hijri month is recommended.');
    }
    return '';
  }

  /* للاختبار فقط — لا يعتمد عليه الموقع */
  root.ATHAR_SC = { scanYear: scanYear, toHijri: toHijri, normAr: normAr };
  if (typeof document === 'undefined') return;

  /* ---------- أنماط (بادئة sc-) ---------- */
  var CSS = [
    '.sc-wrap{max-width:820px;margin:0 auto}',
    '.sc-sub{opacity:.85;line-height:1.9;margin:6px 0 14px}',
    '.sc-note{background:rgba(201,162,39,.12);border:1px solid rgba(201,162,39,.45);border-radius:12px;padding:10px 14px;line-height:1.9;font-size:.92rem;margin:0 0 14px}',
    '.sc-card{background:rgba(6,95,70,.05);border:1px solid rgba(6,95,70,.22);border-radius:14px;padding:16px;margin:0 0 14px}',
    '.sc-next{background:linear-gradient(160deg,#174F4A,#1D5A52);color:#F7EED8;border-color:#C79A3B;text-align:center}',
    '.sc-next .sc-next-big{font-family:Amiri,serif;font-size:clamp(24px,6vw,34px);font-weight:700;color:#D9B45C;line-height:1.5}',
    '.sc-yearbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 12px}',
    '.sc-year-title{font-family:Amiri,serif;font-size:28px;font-weight:700;color:#174F4A}',
    '.sc-btn{border:1px solid #C79A3B;background:#FFF9EA;color:inherit;border-radius:12px;padding:8px 14px;cursor:pointer;font:inherit;font-weight:700;font-size:14px;min-height:44px;text-decoration:none;display:inline-block}',
    '.sc-btn:hover{border-color:#7A5A12}',
    '.sc-btn.sc-primary{background:#065f46;color:#fff;border-color:#c9a227}',
    '.sc-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}',
    '.sc-chip{border:1.5px solid #065f46;background:transparent;color:inherit;border-radius:999px;padding:7px 14px;font:inherit;font-weight:700;cursor:pointer;min-height:40px}',
    '.sc-chip.sc-on{background:#065f46;color:#fff;border-color:#c9a227}',
    '.sc-month{font-family:Amiri,serif;color:#174F4A;font-size:23px;margin:22px 0 10px}',
    '.sc-item{background:rgba(6,95,70,.05);border:1px solid rgba(6,95,70,.22);border-inline-start:4px solid #c9a227;border-radius:14px;padding:14px 16px;margin:0 0 10px}',
    '.sc-item.sc-major{background:linear-gradient(160deg,#FFFDF4,#F3E5C3)}',
    '.sc-item.sc-past{opacity:.72}',
    '.sc-item.sc-today{border:2px solid #174F4A}',
    '.sc-item-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap}',
    '.sc-item-title{font-weight:800;font-size:1.08rem}',
    '.sc-when{opacity:.85;font-size:.92rem;line-height:1.8}',
    '.sc-item-note{opacity:.85;line-height:1.9;margin:6px 0 0;font-size:.95rem}',
    '.sc-donebtn{border:1.5px solid #065f46;background:transparent;color:#065f46;border-radius:999px;padding:6px 16px;font:inherit;font-weight:700;cursor:pointer;min-height:40px;white-space:nowrap}',
    '.sc-donebtn[aria-pressed="true"]{background:#065f46;color:#fff;border-color:#c9a227}',
    '.sc-daychips{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}',
    '.sc-daychip{border:1.5px solid rgba(6,95,70,.45);background:transparent;color:inherit;border-radius:12px;padding:6px 10px;font:inherit;font-size:.88rem;cursor:pointer;min-height:44px;text-align:center;line-height:1.5}',
    '.sc-daychip[aria-pressed="true"]{background:#065f46;color:#fff;border-color:#c9a227}',
    '.sc-daychip.sc-past{opacity:.65}',
    '.sc-daychip.sc-today{border:2px solid #174F4A;font-weight:800}',
    '.sc-bar{height:10px;border-radius:999px;background:rgba(6,95,70,.15);overflow:hidden;margin:6px 0 4px}',
    '.sc-bar>i{display:block;height:100%;background:linear-gradient(90deg,#065f46,#c9a227);transition:width .3s}',
    '.sc-form{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}',
    '.sc-input{flex:1;min-width:200px;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1.5px solid rgba(6,95,70,.4);font:inherit;background:transparent;color:inherit}',
    '.sc-group-h{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:24px 0 4px}',
    '.sc-group-h h3{font-family:Amiri,serif;color:#174F4A;font-size:24px;margin:0}',
    '.sc-count{font-size:.9rem;opacity:.8}',
    '.sc-scope{font-size:.9rem;opacity:.85;line-height:1.9;margin:0 0 12px}',
    '.sc-result{display:block;background:rgba(6,95,70,.05);border:1px solid rgba(6,95,70,.22);border-inline-start:4px solid #c9a227;border-radius:14px;padding:14px 16px;margin:0 0 10px;color:inherit;text-decoration:none}',
    'a.sc-result:hover{border-color:#c9a227}',
    '.sc-result-text{font-family:Amiri,serif;font-size:1.18rem;line-height:2.1;margin:0}',
    '.sc-result-meta{color:#065f46;font-weight:700;font-size:.9rem;margin-top:6px;line-height:1.8}',
    '.sc-status{text-align:center;padding:22px 10px;line-height:2;opacity:.9}',
    '.sc-expand{border:0;background:none;color:#065f46;font:inherit;font-weight:700;cursor:pointer;padding:4px 0;min-height:36px}',
    '@media (max-width:520px){.sc-card,.sc-item,.sc-result{padding:13px}}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'sc-style';
  style.textContent = CSS;
  document.head.appendChild(style);

  /* ---------- 7) صفحة تقويم العبادات السنوي ---------- */
  var DONE_KEY = 'athar-sc-done-v1';
  var viewYear = new Date().getFullYear();
  var calFilter = 'all'; /* all | major | white | mon-thu */
  var calSection = document.createElement('section');
  calSection.className = 'section page sc-page';
  calSection.id = 'sc-worship-year';
  calSection.setAttribute('data-page', 'worship-year');

  function doneMap() {
    var v = store(DONE_KEY, {});
    return (v && typeof v === 'object') ? v : {};
  }
  function doneKey(type, greg) { return type + ':' + isoOf(greg); }
  function isDone(map, type, greg) { return !!map[doneKey(type, greg)]; }

  function nextMajor() {
    var today = todayGreg();
    var years = [today.getUTCFullYear(), today.getUTCFullYear() + 1];
    for (var i = 0; i < years.length; i++) {
      var items = scanYear(years[i]);
      for (var j = 0; j < items.length; j++) {
        var it = items[j];
        if (!MAJOR[it.type]) continue;
        if (it.end >= today) return { item: it, inDays: Math.max(0, Math.round((it.start - today) / DAY)) };
      }
    }
    return null;
  }

  function icsEscape(s) {
    return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;')
      .replace(/,/g, '\\,').replace(/\n/g, '\\n');
  }
  function icsDate(greg) { return isoOf(greg).replace(/-/g, ''); }
  function downloadIcs(year) {
    var items = scanYear(year).filter(function (it) {
      return MAJOR[it.type] || it.type === 'white';
    });
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ATHAR//Worship Year//AR'];
    items.forEach(function (it) {
      var title = itemTitle(it).replace(/^[^\p{L}\p{N}]+/u, '');
      lines.push('BEGIN:VEVENT',
        'UID:athar-' + it.type + '-' + isoOf(it.start) + '@athar',
        'DTSTAMP:' + stamp,
        'DTSTART;VALUE=DATE:' + icsDate(it.start),
        'DTEND;VALUE=DATE:' + icsDate(addDays(it.end, 1)),
        'SUMMARY:' + icsEscape(title + ' — ' + hijriLabel(it.hijriStart)),
        'DESCRIPTION:' + icsEscape(itemNote(it) + ' ' +
          t('تقويم أم القرى الحسابي؛ قد يختلف بدء الشهر بيوم بحسب رؤية الهلال في بلدك.',
            'Calculated Umm al-Qura calendar; a month may start a day earlier or later by local moon sighting.')),
        'BEGIN:VALARM', 'ACTION:DISPLAY',
        'DESCRIPTION:' + icsEscape(title),
        'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    var blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'athar-worship-' + year + '.ics';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function renderCalendar() {
    var L = lang(), today = todayGreg(), map = doneMap();
    var items = scanYear(viewYear);
    var html = '<div class="sc-wrap"><h2>' +
      t('🗓️ تقويم عبادات سنوي', '🗓️ Annual Worship Calendar') + '</h2>' +
      '<p class="sc-sub">' + t(
        'سنة كاملة من مواعيد العبادة في مكان واحد: الأيام البيض، صيام الاثنين والخميس، عاشوراء، عرفة، عشر ذي الحجة، رمضان والعيدان — وعلّم ما أتممته، يُحفظ على جهازك فقط.',
        'A full year of worship dates in one place: White Days, Mon/Thu fasts, Ashura, Arafah, the Ten Days of Dhul-Hijjah, Ramadan and both Eids — tick what you complete; it is saved on your device only.') + '</p>';

    if (!hFmt) {
      html += '<div class="sc-card"><p class="sc-item-note">' + t(
        'متصفحك لا يدعم تقويم أم القرى الهجري، فلا يمكن حساب المواعيد هنا. جرّب متصفحًا حديثًا، أو راجع صفحة التقويم الهجري.',
        'Your browser does not support the Umm al-Qura Hijri calendar, so dates cannot be computed here. Try a modern browser.') +
        '</p><p><a class="sc-btn" href="#/hijri">' + t('التقويم الهجري', 'Hijri Calendar') + '</a></p></div></div>';
      calSection.innerHTML = html;
      return;
    }

    var next = nextMajor();
    if (next) {
      var n = next.item;
      var when = next.inDays === 0
        ? (n.start <= today && today <= n.end && n.start < today
            ? t('جارٍ الآن', 'Happening now') : t('اليوم', 'Today'))
        : next.inDays === 1 ? t('غدًا', 'Tomorrow')
        : t('بعد ' + next.inDays + ' يومًا', 'in ' + next.inDays + ' days');
      html += '<div class="sc-card sc-next"><div>' + t('المناسبة الكبرى القادمة', 'Next major occasion') +
        ' · ' + esc(when) + '</div><div class="sc-next-big">' + esc(itemTitle(n)) + '</div>' +
        '<div>' + esc(hijriLabel(n.hijriStart)) + ' · ' + esc(gregShort(n.start)) +
        (n.end > n.start ? ' ← ' + esc(gregShort(n.end)) : '') + '</div></div>';
    }

    /* إحصاء السنة المعروضة: أيام صيام مستحب مفردة (بيض + اثنين/خميس + عاشوراء + عرفة) */
    var fastDays = [];
    items.forEach(function (it) {
      if (it.type === 'white') it.days.forEach(function (d) {
        if (it.hijriStart.m !== 9) fastDays.push({ type: 'white', greg: d.greg });
      });
      else if (it.type === 'mon-thu' || it.type === 'ashura' || it.type === 'arafah')
        fastDays.push({ type: it.type, greg: it.start });
    });
    var doneCount = fastDays.filter(function (d) { return isDone(map, d.type, d.greg); }).length;
    var whiteSets = items.filter(function (i) { return i.type === 'white'; }).length;
    var monThu = items.filter(function (i) { return i.type === 'mon-thu'; }).length;
    html += '<div class="sc-card"><strong>' + t('سنة ' + viewYear + ' بالأرقام', 'Year ' + viewYear + ' in numbers') +
      '</strong><p class="sc-item-note">' +
      t(whiteSets + ' مجموعات أيام بيض · ' + monThu + ' يوم اثنين/خميس قابلًا للصيام · ' +
        fastDays.length + ' يوم صيام مستحب مفردًا في السنة (دون رمضان).',
        whiteSets + ' White-Day sets · ' + monThu + ' fastable Mon/Thu days · ' +
        fastDays.length + ' individual recommended fast days in the year (excluding Ramadan).') +
      '</p><div class="sc-bar"><i style="width:' +
      (fastDays.length ? Math.round(doneCount * 100 / fastDays.length) : 0) + '%"></i></div>' +
      '<span class="sc-count">' + t('أتممت ' + doneCount + ' من ' + fastDays.length + ' يومًا مستحبًا',
        'Completed ' + doneCount + ' of ' + fastDays.length + ' recommended days') + '</span></div>';

    html += '<div class="sc-note">🔔 ' + t(
      'التذكير: هذه الصفحة لا ترسل إشعارات مجدولة بنفسها. نزّل ملف التقويم (.ics) لاستيراد المناسبات الكبرى والأيام البيض في تقويم هاتفك مع تنبيه قبلها بيوم، وفعّل تنبيهات الأذان من صفحة مواقيت الصلاة إن أردت تنبيهًا يوميًا.',
      'Reminders: this page does not send scheduled notifications itself. Download the calendar file (.ics) to import the major occasions and White Days into your phone calendar with a reminder one day before, and enable adhan notifications from the prayer-times page for a daily alert.') +
      '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">' +
      '<button type="button" class="sc-btn sc-primary" data-sc-ics>⬇️ ' +
      t('تنزيل ملف تقويم ' + viewYear + ' (.ics)', 'Download ' + viewYear + ' calendar (.ics)') + '</button>' +
      '<a class="sc-btn" href="#/prayer">' + t('مواقيت الصلاة والتنبيهات', 'Prayer times & notifications') + '</a>' +
      '<a class="sc-btn" href="#/hijri">' + t('التقويم الهجري الشهري', 'Monthly Hijri calendar') + '</a></div></div>';

    html += '<div class="sc-yearbar">' +
      '<button type="button" class="sc-btn" data-sc-year="-1">' +
      (L === 'ar' ? '→ ' : '← ') + (viewYear - 1) + '</button>' +
      '<div class="sc-year-title">' + viewYear + '</div>' +
      '<button type="button" class="sc-btn" data-sc-year="1">' +
      (viewYear + 1) + (L === 'ar' ? ' ←' : ' →') + '</button></div>';
    if (viewYear !== today.getUTCFullYear())
      html += '<div style="text-align:center;margin-bottom:12px"><button type="button" class="sc-btn" data-sc-year="0">' +
        t('العودة إلى السنة الحالية', 'Back to current year') + '</button></div>';

    var filters = [
      ['all', t('الكل', 'All')],
      ['major', t('المناسبات الكبرى', 'Major occasions')],
      ['white', t('الأيام البيض', 'White Days')],
      ['mon-thu', t('الاثنين والخميس', 'Mon & Thu')]
    ];
    html += '<div class="sc-chips" role="group" aria-label="' + t('تصفية', 'Filter') + '">' +
      filters.map(function (f) {
        return '<button type="button" class="sc-chip' + (calFilter === f[0] ? ' sc-on' : '') +
          '" data-sc-filter="' + f[0] + '" aria-pressed="' + (calFilter === f[0]) + '">' +
          esc(f[1]) + '</button>';
      }).join('') + '</div>';

    /* تجميع حسب الشهر الميلادي؛ الاثنين/الخميس كتلة رقائق واحدة في شهرها */
    var visible = items.filter(function (it) {
      if (calFilter === 'all') return true;
      if (calFilter === 'major') return !!MAJOR[it.type];
      return it.type === calFilter;
    });
    var byMonth = {};
    visible.forEach(function (it) {
      var m = it.start.getUTCMonth();
      (byMonth[m] = byMonth[m] || []).push(it);
    });
    Object.keys(byMonth).map(Number).sort(function (a, b) { return a - b; }).forEach(function (m) {
      html += '<h3 class="sc-month">' + esc(gregMonthLabel(viewYear, m)) + '</h3>';
      var monthItems = byMonth[m].filter(function (i) { return i.type !== 'mon-thu'; });
      var monthFast = byMonth[m].filter(function (i) { return i.type === 'mon-thu'; });
      /* كتلة الاثنين/الخميس تُدرج عند موضع أول يوم منها زمنيًا */
      var blocks = monthItems.map(function (it) { return { at: it.start, item: it }; });
      if (monthFast.length) blocks.push({ at: monthFast[0].start, fast: monthFast });
      blocks.sort(function (a, b) { return a.at - b.at; });
      blocks.forEach(function (b) {
        html += b.fast ? monThuBlock(b.fast, map, today) : itemBlock(b.item, map, today);
      });
    });
    if (!visible.length)
      html += '<div class="sc-status">' + t('لا عناصر في هذه التصفية.', 'Nothing in this filter.') + '</div>';

    html += '<p class="sc-note" style="margin-top:18px">ℹ️ ' + t(
      'تنبيه: هذا تقويم أم القرى الحسابي؛ قد يختلف بدء الشهر بيوم واحد بحسب رؤية الهلال في بلدك، فاعتمد إعلان بلدك للصيام والعيد. لا يُصام يوما العيد وأيام التشريق (11–13 ذي الحجة)، ولذلك لا تظهر الاثنين/الخميس فيها ولا 13 ذي الحجة في الأيام البيض، ولا تظهر الاثنين/الخميس داخل رمضان لأن صيامه فرض الشهر.',
      'Note: this is the calculated Umm al-Qura calendar; a month may start a day earlier or later by local moon sighting — follow your country’s announcement for fasting and Eid. The two Eids and Tashreeq days (11–13 Dhul-Hijjah) are not fasted, so Mon/Thu are omitted there and 13 Dhul-Hijjah is excluded from the White Days; Mon/Thu inside Ramadan are omitted because the month itself is obligatory.') +
      '</p></div>';
    calSection.innerHTML = html;
    bindCalendar();
  }

  function doneBtn(type, greg, map, label) {
    var on = isDone(map, type, greg);
    return '<button type="button" class="sc-donebtn" data-sc-done="' + type + ':' + isoOf(greg) +
      '" aria-pressed="' + on + '">' + (on ? '✓ ' : '') + esc(label) + '</button>';
  }
  function itemBlock(it, map, today) {
    var past = it.end < today, isToday = it.start <= today && today <= it.end;
    var range = it.end > it.start;
    var when = esc(hijriLabel(it.hijriStart)) +
      (range ? ' ← ' + esc(hijriLabel(toHijri(it.end))) : '') + '<br>' +
      esc(gregLabel(it.start)) + (range ? ' ← ' + esc(gregShort(it.end)) : '');
    if (it.truncatedStart)
      when += '<br>' + t('(بدأ قبل هذه السنة)', '(started before this year)');
    if (it.truncatedEnd)
      when += '<br>' + t('(يمتد إلى السنة التالية)', '(continues into next year)');
    var html = '<article class="sc-item' + (MAJOR[it.type] ? ' sc-major' : '') +
      (past ? ' sc-past' : '') + (isToday ? ' sc-today' : '') + '">' +
      '<div class="sc-item-head"><div><div class="sc-item-title">' + esc(itemTitle(it)) +
      (isToday ? ' · ' + t('اليوم', 'Today') : '') + '</div>' +
      '<div class="sc-when">' + when + '</div></div>';
    if (it.type !== 'white') {
      var label = (it.type === 'eid-fitr' || it.type === 'eid-adha')
        ? t('عيّدت ✓', 'Celebrated')
        : (it.type === 'ramadan' || it.type === 'dhulhijjah')
          ? t('أتممته', 'Completed') : t('صمته', 'I fasted it');
      html += doneBtn(it.type, it.start, map, label);
    }
    html += '</div>';
    var note = itemNote(it);
    if (note) html += '<p class="sc-item-note">' + esc(note) + '</p>';
    if (it.type === 'ramadan')
      html += '<p style="margin:10px 0 0"><a class="sc-btn" href="#/ramadan">' +
        t('صفحة رمضان في أَثَر', 'ATHAR Ramadan page') + '</a></p>';
    if (it.type === 'white') {
      html += '<div class="sc-daychips">' + it.days.map(function (d) {
        var on = isDone(map, 'white', d.greg);
        var dToday = isoOf(d.greg) === isoOf(today);
        return '<button type="button" class="sc-daychip' +
          (d.greg < today ? ' sc-past' : '') + (dToday ? ' sc-today' : '') +
          '" data-sc-done="white:' + isoOf(d.greg) + '" aria-pressed="' + on + '">' +
          (on ? '✓ ' : '') + d.hijri.d + ' ' + esc(HMONTHS[lang()][d.hijri.m - 1]) +
          '<br>' + esc(WEEKDAYS[lang()][d.greg.getUTCDay()]) + ' ' + esc(gregShort(d.greg)) +
          '<br>' + t('صمته', 'Fasted') + '</button>';
      }).join('') + '</div>';
    }
    return html + '</article>';
  }
  function monThuBlock(list, map, today) {
    var doneN = list.filter(function (i) { return isDone(map, 'mon-thu', i.start); }).length;
    return '<article class="sc-item"><div class="sc-item-head"><div>' +
      '<div class="sc-item-title">' + t('🌙 صيام الاثنين والخميس', '🌙 Mon & Thu fasts') + '</div>' +
      '<div class="sc-when">' + t(list.length + ' يومًا هذا الشهر · أتممت ' + doneN,
        list.length + ' days this month · completed ' + doneN) + '</div></div></div>' +
      '<p class="sc-item-note">' + t('يُستحب صيام الاثنين والخميس لمن قدر؛ اضغط اليوم لتعليمه.',
        'Fasting Mondays and Thursdays is recommended for whoever is able; tap a day to mark it.') + '</p>' +
      '<div class="sc-daychips">' + list.map(function (i) {
        var on = isDone(map, 'mon-thu', i.start);
        var dToday = isoOf(i.start) === isoOf(today);
        return '<button type="button" class="sc-daychip' +
          (i.start < today ? ' sc-past' : '') + (dToday ? ' sc-today' : '') +
          '" data-sc-done="mon-thu:' + isoOf(i.start) + '" aria-pressed="' + on + '">' +
          (on ? '✓ ' : '') + esc(WEEKDAYS[lang()][i.start.getUTCDay()]) + ' ' +
          i.start.getUTCDate() + '/' + (i.start.getUTCMonth() + 1) +
          '<br>' + esc(hijriLabel(i.hijriStart)) + '</button>';
      }).join('') + '</div></article>';
  }
  function bindCalendar() {
    calSection.querySelectorAll('[data-sc-year]').forEach(function (b) {
      b.onclick = function () {
        var d = parseInt(b.getAttribute('data-sc-year'), 10);
        viewYear = d === 0 ? new Date().getFullYear()
          : Math.min(2200, Math.max(1900, viewYear + d));
        renderCalendar();
        window.scrollTo({ top: 0, behavior: 'auto' });
      };
    });
    calSection.querySelectorAll('[data-sc-filter]').forEach(function (b) {
      b.onclick = function () { calFilter = b.getAttribute('data-sc-filter'); renderCalendar(); };
    });
    calSection.querySelectorAll('[data-sc-done]').forEach(function (b) {
      b.onclick = function () {
        var key = b.getAttribute('data-sc-done'), map = doneMap();
        if (map[key]) delete map[key]; else map[key] = true;
        save(DONE_KEY, map);
        var y = window.scrollY;
        renderCalendar();
        window.scrollTo(0, y);
      };
    });
    var ics = calSection.querySelector('[data-sc-ics]');
    if (ics) ics.onclick = function () { downloadIcs(viewYear); };
  }

  /* ---------- 8) البحث الشامل ---------- */
  var searchSection = document.createElement('section');
  searchSection.className = 'section page sc-page';
  searchSection.id = 'sc-search';
  searchSection.setAttribute('data-page', 'search');
  var searchToken = 0;
  var hadithCache = null; /* Promise<[{col, items, error}]> */

  /* نفس مجموعات learn-plus.js حرفيًا (fawazahmed0 hadith-api CDN) */
  var HADITH_CDN = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/';
  var HADITH_COLS = [
    { id: 'nawawi', url: HADITH_CDN + 'ara-nawawi.json',
      ar: 'الأربعون النووية', en: "An-Nawawi's Forty" },
    { id: 'bukhari-1', url: HADITH_CDN + 'ara-bukhari/sections/1.json',
      ar: 'صحيح البخاري · بدء الوحي', en: 'Sahih al-Bukhari · Revelation' },
    { id: 'bukhari-2', url: HADITH_CDN + 'ara-bukhari/sections/2.json',
      ar: 'صحيح البخاري · الإيمان', en: 'Sahih al-Bukhari · Belief' },
    { id: 'bukhari-3', url: HADITH_CDN + 'ara-bukhari/sections/3.json',
      ar: 'صحيح البخاري · العلم', en: 'Sahih al-Bukhari · Knowledge' },
    { id: 'muslim-1', url: HADITH_CDN + 'ara-muslim/sections/1.json',
      ar: 'صحيح مسلم · الإيمان', en: 'Sahih Muslim · Faith' }
  ];
  function loadHadithCorpus() {
    if (hadithCache) return hadithCache;
    hadithCache = Promise.all(HADITH_COLS.map(function (col) {
      return fetch(col.url).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (data) {
        var items = (data && Array.isArray(data.hadiths) ? data.hadiths : [])
          .filter(function (h) { return h && h.text; });
        return { col: col, items: items, error: null };
      }).catch(function (err) {
        return { col: col, items: [], error: String(err && err.message || err) };
      });
    }));
    /* إن فشلت كل المجموعات لا نحتفظ بالفشل؛ المحاولة التالية تعيد الجلب */
    hadithCache.then(function (parts) {
      if (parts.every(function (p) { return p.error; })) hadithCache = null;
    });
    return hadithCache;
  }

  function groupShell(id, icon, title, scope, jumpHref, jumpLabel) {
    return '<div class="sc-group-h"><h3>' + icon + ' ' + esc(title) + '</h3>' +
      '<span class="sc-count" data-sc-count="' + id + '"></span></div>' +
      '<p class="sc-scope">' + esc(scope) +
      (jumpHref ? ' <a href="' + jumpHref + '">' + esc(jumpLabel) + '</a>' : '') + '</p>' +
      '<div data-sc-group="' + id + '"><div class="sc-status">' +
      t('جارٍ البحث…', 'Searching…') + '</div></div>';
  }
  function setGroup(id, countText, bodyHtml) {
    var box = searchSection.querySelector('[data-sc-group="' + id + '"]');
    var cnt = searchSection.querySelector('[data-sc-count="' + id + '"]');
    if (box) box.innerHTML = bodyHtml;
    if (cnt) cnt.textContent = countText || '';
    if (box) box.querySelectorAll('[data-sc-expand]').forEach(function (b) {
      b.onclick = function () {
        var card = b.closest('.sc-result');
        var full = card && card.querySelector('[data-sc-full]');
        var prev = card && card.querySelector('[data-sc-preview]');
        if (!full) return;
        var open = full.style.display !== 'none';
        full.style.display = open ? 'none' : '';
        if (prev) prev.style.display = open ? '' : 'none';
        b.textContent = open ? t('عرض النص كاملًا', 'Show full text')
                             : t('إخفاء النص الكامل', 'Hide full text');
      };
    });
  }
  function noneHtml() {
    return '<div class="sc-status">' + t('لا نتائج مطابقة في هذا المصدر.',
      'No matches in this source.') + '</div>';
  }
  function errorHtml() {
    return '<div class="sc-status">' + t(
      'تعذّر الوصول إلى هذا المصدر الآن. تحقق من الإنترنت ثم أعد البحث.',
      'Could not reach this source now. Check your connection and search again.') + '</div>';
  }
  function resultTextHtml(text) {
    var clean = String(text || '').replace(/<br\s*\/?>/gi, ' ');
    if (clean.length <= 420)
      return '<p class="sc-result-text" dir="rtl" lang="ar">' + esc(clean) + '</p>';
    return '<p class="sc-result-text" dir="rtl" lang="ar" data-sc-preview>' +
      esc(clean.slice(0, 420)) + '…</p>' +
      '<p class="sc-result-text" dir="rtl" lang="ar" data-sc-full style="display:none">' +
      esc(clean) + '</p>' +
      '<button type="button" class="sc-expand" data-sc-expand>' +
      t('عرض النص كاملًا', 'Show full text') + '</button>';
  }

  function searchQuran(q, token) {
    fetch('https://api.alquran.cloud/v1/search/' + encodeURIComponent(q) +
          '/all/quran-uthmani')
      .then(function (r) {
        if (r.status === 404) return { count: 0, matches: [] };
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json().then(function (j) { return j.data || { count: 0, matches: [] }; });
      })
      .then(function (data) {
        if (token !== searchToken) return;
        var matches = data.matches || [], total = data.count || matches.length;
        if (!matches.length) { setGroup('quran', '', noneHtml()); return; }
        var shown = matches.slice(0, 20);
        var html = shown.map(function (m) {
          var meta = m.surah || {};
          var name = lang() === 'en' ? (meta.englishName || meta.name) : meta.name;
          return '<a class="sc-result" href="#/quran/' + meta.number + '/' + m.numberInSurah + '">' +
            '<p class="sc-result-text" dir="rtl" lang="ar">' + esc(m.text) +
            ' <span>﴿' + m.numberInSurah + '﴾</span></p>' +
            '<div class="sc-result-meta">' + esc(name || '') + ' · ' + meta.number + ':' +
            m.numberInSurah + ' · ' + t('افتح في المصحف ←', 'Open in the reader →') + '</div></a>';
        }).join('');
        if (total > shown.length)
          html += '<p style="text-align:center"><a class="sc-btn" href="#/quran/search/' +
            encodeURIComponent(q) + '">' + t('كل النتائج في بحث القرآن (' + total + ')',
            'All results in Quran search (' + total + ')') + '</a></p>';
        setGroup('quran', t(total + ' نتيجة', total + ' results'), html);
      })
      .catch(function () { if (token === searchToken) setGroup('quran', '', errorHtml()); });
  }

  function searchHadith(q, token) {
    loadHadithCorpus().then(function (parts) {
      if (token !== searchToken) return;
      var failed = parts.filter(function (p) { return p.error; });
      var hits = [];
      parts.forEach(function (p) {
        p.items.forEach(function (h) {
          if (matchesAll(h.text, q)) hits.push({ col: p.col, h: h });
        });
      });
      var corpus = parts.reduce(function (s, p) { return s + p.items.length; }, 0);
      if (!hits.length) {
        setGroup('hadith', '', failed.length === parts.length ? errorHtml() : noneHtml() +
          (failed.length ? '<p class="sc-scope">' + t(
            'تنبيه: تعذّر تحميل ' + failed.length + ' من المجموعات، فالنتيجة جزئية.',
            'Note: ' + failed.length + ' collection(s) failed to load, so this result is partial.') + '</p>' : ''));
        return;
      }
      var shown = hits.slice(0, 20);
      var html = shown.map(function (hit) {
        var h = hit.h;
        var num = h.arabicnumber != null ? h.arabicnumber : h.hadithnumber;
        var grades = Array.isArray(h.grades)
          ? h.grades.filter(function (g) { return g && g.grade; }) : [];
        var gradeText = grades.map(function (g) {
          return g.grade + (g.name ? ' — ' + g.name : '');
        }).join(' · ');
        return '<article class="sc-result">' + resultTextHtml(h.text) +
          '<div class="sc-result-meta">' + esc(t(hit.col.ar, hit.col.en)) + ' · ' +
          t('حديث رقم ', 'Hadith #') + esc(num) +
          (gradeText ? ' · ' + esc(gradeText) : '') + '</div></article>';
      }).join('');
      if (hits.length > shown.length)
        html += '<p class="sc-scope" style="text-align:center">' + t(
          'يُعرض أول ' + shown.length + ' من ' + hits.length + '؛ ضيّق كلمة البحث أو ابحث في صفحة الأحاديث.',
          'Showing the first ' + shown.length + ' of ' + hits.length + '; narrow the query or use the Hadith page.') + '</p>';
      if (failed.length)
        html += '<p class="sc-scope">' + t(
          'تنبيه: تعذّر تحميل ' + failed.length + ' من المجموعات، فالنتيجة جزئية.',
          'Note: ' + failed.length + ' collection(s) failed to load, so this result is partial.') + '</p>';
      setGroup('hadith',
        t(hits.length + ' نتيجة في ' + corpus + ' حديثًا محمّلًا',
          hits.length + ' results in ' + corpus + ' loaded hadiths'), html);
    });
  }

  /* الأذكار: بيانات adhkar-plus.js داخل إغلاق غير مكشوف، لكن بلاطات
     أبوابها مرسومة في DOM عند الإقلاع — نبحث في عناوينها ونربط إليها. */
  function adhkarEntries() {
    var entries = [{
      title: t('أذكار الصباح والمساء', 'Morning & Evening Adhkar'),
      sub: t('بعدّاد لكل ذكر، من حصن المسلم', 'With a counter for each, from Hisn al-Muslim'),
      href: '#/adhkar',
      keys: 'صباح مساء morning evening حصن المسلم'
    }];
    document.querySelectorAll('#adhkarPlus .ax-cat').forEach(function (a) {
      var strong = a.querySelector('strong'), small = a.querySelector('small');
      entries.push({
        title: strong ? strong.textContent.trim() : '',
        sub: small ? small.textContent.trim() : '',
        href: a.getAttribute('href') || '#/adhkar-plus',
        keys: ''
      });
    });
    if (entries.length === 1)
      entries.push({
        title: t('الأذكار والأدعية الموسّعة', 'Adhkar & Duas'),
        sub: t('أبواب النوم والسفر والطعام وغيرها', 'Sleep, travel, food and more'),
        href: '#/adhkar-plus', keys: 'نوم سفر طعام مسجد بيت sleep travel food'
      });
    return entries;
  }
  function searchAdhkar(q) {
    var hits = adhkarEntries().filter(function (e) {
      return matchesAll(e.title + ' ' + e.sub + ' ' + e.keys, q);
    });
    if (!hits.length) { setGroup('adhkar', '', noneHtml()); return; }
    setGroup('adhkar', t(hits.length + ' بابًا', hits.length + ' chapters'),
      hits.map(function (e) {
        return '<a class="sc-result" href="' + esc(e.href) + '">' +
          '<div class="sc-item-title">' + esc(e.title) + '</div>' +
          (e.sub ? '<div class="sc-when">' + esc(e.sub) + '</div>' : '') +
          '<div class="sc-result-meta">' + t('افتح الباب ←', 'Open chapter →') + '</div></a>';
      }).join(''));
  }

  function searchBooks(q) {
    var D = (lang() === 'en' && root.ATHAR_DATA_EN) ? root.ATHAR_DATA_EN : root.ATHAR_DATA;
    if (!D) { setGroup('books', '', errorHtml()); return; }
    var books = (D.books || []).filter(function (b) {
      return matchesAll([b.title, b.author, b.search, b.why, b.picks].join(' '), q);
    });
    var articles = (D.library || []).filter(function (a) {
      return matchesAll([a.cat, a.title, a.body, a.source].join(' '), q);
    });
    var total = books.length + articles.length;
    if (!total) { setGroup('books', '', noneHtml()); return; }
    var html = books.map(function (b) {
      return '<a class="sc-result" href="#/library/' + esc(b.id) + '">' +
        '<div class="sc-item-title">📚 ' + esc(b.title) + '</div>' +
        '<div class="sc-when">' + esc(b.author) + ' · ' + esc(b.level) +
        (b.paid ? ' · ' + t('مدفوع', 'Paid') + (b.price ? ' $' + b.price : '')
                : ' · ' + t('مجاني من مصدره', 'Free at source')) + '</div>' +
        '<p class="sc-item-note">' + esc(b.why) + '</p>' +
        '<div class="sc-result-meta">' + t('تفاصيل الكتاب في المكتبة ←', 'Book details in the library →') + '</div></a>';
    }).join('') + articles.map(function (a) {
      return '<a class="sc-result" href="#/library">' +
        '<div class="sc-item-title">📝 ' + esc(a.title) + '</div>' +
        '<div class="sc-when">' + esc(a.cat) + ' · ' + t('مقال قصير', 'Short article') + '</div>' +
        '<p class="sc-item-note">' + esc(a.body) + '</p>' +
        '<div class="sc-result-meta">' + t('المصدر: ', 'Source: ') + esc(a.source) +
        ' · ' + t('افتح المكتبة ←', 'Open the library →') + '</div></a>';
    }).join('');
    setGroup('books', t(total + ' نتيجة', total + ' results'), html);
  }

  function renderSearch(query) {
    var q = String(query || '').trim();
    var D = (lang() === 'en' && root.ATHAR_DATA_EN) ? root.ATHAR_DATA_EN : root.ATHAR_DATA;
    var bookCount = D ? (D.books || []).length : 0;
    var artCount = D ? (D.library || []).length : 0;
    var examples = ['الصبر', 'النية', 'النوم', 'سلمان'];
    var html = '<div class="sc-wrap"><h2>' + t('🔎 بحث شامل', '🔎 Unified Search') + '</h2>' +
      '<p class="sc-sub">' + t(
        'كلمة واحدة تبحث في القرآن والحديث وأبواب الأذكار ومكتبة أَثَر معًا، والنتائج مجمّعة بمصادرها.',
        'One word searches the Quran, hadith, adhkar chapters and the ATHAR library together, grouped by source.') + '</p>' +
      '<form class="sc-form" data-sc-form role="search">' +
      '<input class="sc-input" type="search" name="q" value="' + esc(q) + '" placeholder="' +
      t('اكتب كلمة… مثل: الصبر', 'Type a word… e.g. patience') + '" aria-label="' +
      t('بحث شامل', 'Unified search') + '">' +
      '<button type="submit" class="sc-btn sc-primary">🔍 ' + t('ابحث', 'Search') + '</button></form>' +
      '<div class="sc-chips">' + examples.map(function (e) {
        return '<a class="sc-chip" style="text-decoration:none;display:inline-flex;align-items:center" href="#/search/' +
          encodeURIComponent(e) + '">' + esc(e) + '</a>';
      }).join('') + '</div>';

    if (q.length < 2) {
      html += '<div class="sc-note">' + t(
        'اكتب حرفين على الأقل. نطاق البحث بصدق: القرآن كاملًا عبر AlQuran Cloud (رسم عثماني)، والحديث في الأربعين النووية وأبواب مختارة من الصحيحين فقط، والأذكار في عناوين أبوابها لا نصوصها، والمكتبة في عناوين كتبها ومقالاتها ووصفها لا نصوص الكتب الكاملة.',
        'Type at least two characters. Honest scope: the full Quran via AlQuran Cloud (Uthmani script); hadith only in An-Nawawi’s Forty and selected chapters of the two Sahihs; adhkar by chapter titles, not their texts; and the library by book/article titles and descriptions, not full book texts.') +
        '</div></div>';
      searchSection.innerHTML = html;
      bindSearchForm();
      return;
    }

    html += groupShell('quran', '📖', t('القرآن الكريم', 'The Holy Quran'),
      t('بحث في نص المصحف العثماني عبر AlQuran Cloud؛ إن لم تجد نتيجة جرّب صيغة أخرى للكلمة.',
        'Search in the Uthmani text via AlQuran Cloud; if nothing matches, try another spelling.'),
      '#/quran/search/' + encodeURIComponent(q), t('بحث القرآن وحده ←', 'Quran search only →'));
    html += groupShell('hadith', '📜', t('الحديث', 'Hadith'),
      t('النطاق: الأربعون النووية كاملة، وصحيح البخاري (بدء الوحي، الإيمان، العلم)، وصحيح مسلم (الإيمان) — ليست الصحيحين كاملين. المصدر والرقم مع كل نتيجة، ولا تُعرض درجة إلا إن وردت في المصدر.',
        'Scope: An-Nawawi’s Forty in full, Sahih al-Bukhari (Revelation, Belief, Knowledge) and Sahih Muslim (Faith) — not the two Sahihs in full. Source and number with every result; a grade is shown only if the source provides one.'),
      '#/hadith', t('صفحة الأحاديث ←', 'Hadith page →'));
    html += groupShell('adhkar', '📿', t('الأذكار والأدعية', 'Adhkar & Duas'),
      t('البحث هنا في عناوين أبواب الأذكار ووصفها فقط؛ نصوص الأذكار داخل كل باب، افتح الباب لقراءتها بعدّادها.',
        'Search here covers adhkar chapter titles and descriptions only; the texts live inside each chapter — open it to read them with their counters.'),
      '#/adhkar-plus', t('كل أبواب الأذكار ←', 'All adhkar chapters →'));
    html += groupShell('books', '📚', t('مكتبة أَثَر', 'ATHAR Library'),
      t('بحث في ' + bookCount + ' كتابًا و' + artCount + ' مقالات قصيرة: العنوان والمؤلف والوصف، لا نصوص الكتب الكاملة.',
        'Searching ' + bookCount + ' books and ' + artCount + ' short articles: title, author and description, not full book texts.'),
      '#/library', t('المكتبة ←', 'Library →'));
    html += '</div>';
    searchSection.innerHTML = html;
    bindSearchForm();

    var token = ++searchToken;
    searchAdhkar(q);
    searchBooks(q);
    searchQuran(q, token);
    searchHadith(q, token);
  }
  function bindSearchForm() {
    var form = searchSection.querySelector('[data-sc-form]');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = form.querySelector('input[name="q"]').value.trim();
      var target = '#/search' + (q ? '/' + encodeURIComponent(q) : '');
      if (location.hash === target) renderSearch(q);
      else location.hash = target;
    });
  }

  /* ---------- بلاطات + توجيه ---------- */
  var calTile = null, searchTile = null;
  function renderTiles() {
    var worship = document.querySelector('#worship .hub-tiles');
    if (worship && !calTile) {
      calTile = document.createElement('a');
      calTile.className = 'home-tile';
      calTile.href = '#/worship-year';
      calTile.setAttribute('data-sc-tile', 'worship-year');
      worship.appendChild(calTile);
    }
    if (calTile) calTile.innerHTML = '<span class="home-tile-ic">🗓️</span><strong>' +
      t('تقويم عبادات سنوي', 'Annual Worship Calendar') + '</strong><small>' +
      t('بيض · اثنين وخميس · رمضان وعيدان', 'White Days · Mon/Thu · Ramadan & Eids') + '</small>';
    var learn = document.querySelector('#learn .hub-tiles');
    if (learn && !searchTile) {
      searchTile = document.createElement('a');
      searchTile.className = 'home-tile';
      searchTile.href = '#/search';
      searchTile.setAttribute('data-sc-tile', 'search');
      learn.appendChild(searchTile);
    }
    if (searchTile) searchTile.innerHTML = '<span class="home-tile-ic">🔎</span><strong>' +
      t('بحث شامل', 'Unified Search') + '</strong><small>' +
      t('قرآن · حديث · أذكار · مكتبة', 'Quran · Hadith · Adhkar · Library') + '</small>';
  }

  function parseRoute() {
    var m = (location.hash || '').match(/^#\/(worship-year|search)(?:\/(.+))?\/?$/);
    if (!m) return null;
    var q = '';
    if (m[2]) { try { q = decodeURIComponent(m[2]); } catch (e) { q = m[2]; } }
    return { page: m[1], query: q };
  }
  var lastSearchQuery = null, lastLang = lang();
  function applyRoute(scroll) {
    var r = parseRoute();
    if (!r) {
      calSection.classList.remove('active');
      searchSection.classList.remove('active');
      return;
    }
    document.querySelectorAll('[data-page]').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-page') === r.page);
    });
    var parent = r.page === 'search' ? 'learn' : 'worship';
    document.querySelectorAll('[data-page-link]').forEach(function (a) {
      var on = a.getAttribute('data-page-link') === parent;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.title = (r.page === 'search'
      ? t('بحث شامل', 'Unified Search')
      : t('تقويم عبادات سنوي', 'Annual Worship Calendar')) +
      ' · ' + t('أَثَر', 'ATHAR');
    if (r.page === 'worship-year') {
      renderCalendar();
    } else if (r.query !== lastSearchQuery || lang() !== lastLang) {
      lastSearchQuery = r.query;
      renderSearch(r.query);
    }
    lastLang = lang();
    if (scroll) window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function onHash() { setTimeout(function () { applyRoute(true); }, 0); }

  function init() {
    var main = document.querySelector('main');
    if (!main || document.getElementById('sc-search')) return;
    main.appendChild(calSection);
    main.appendChild(searchSection);
    renderTiles();
    renderCalendar();
    renderSearch('');
    window.addEventListener('hashchange', onHash);
    var langBtn = document.getElementById('langBtn');
    if (langBtn) langBtn.addEventListener('click', function () {
      setTimeout(function () { renderTiles(); applyRoute(false); }, 0);
    });
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (lang() !== lastLang) { renderTiles(); applyRoute(false); }
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir'] });
    }
    setTimeout(function () { applyRoute(false); }, 0);
    setTimeout(function () { applyRoute(false); }, 350);
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', init);
  else init();
})();
