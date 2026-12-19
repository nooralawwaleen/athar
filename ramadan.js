/* ATHAR — Ramadan mode (#7): #/ramadan panel + worship-hub tile.
   Self-contained; load after app.js/calendar-tools.js.
   - Countdown to Ramadan / day-of-Ramadan via Intl islamic-umalqura
     (calculated Umm al-Qura calendar; moon-sighting note shown).
   - Imsakiya table for the whole month. prayer.js keeps its calculator
     in a closure (not exposed), so this module carries the same solar
     equations, method angles/offsets and city list, and reads the same
     'athar-prayer-settings' so times match the prayer page. Settings
     are changed on #/prayer (linked).
   - Khatma plan (pages/day) + taraweeh nights tracker, local only.
   - Tile auto-highlights during Ramadan; the panel is always available
     as a manual preview outside it. */
(function () {
  'use strict';
  if (typeof window !== 'undefined') {
    if (window.__atharRamadan) return;
    window.__atharRamadan = true;
  }

  /* ================= Prayer calculation (mirrors prayer.js) ================= */
  var METHODS = {
    uae:       { fajr: 18.2, isha: 18.2, offsets: { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 } },
    mwl:       { fajr: 18,   isha: 17 },
    egyptian:  { fajr: 19.5, isha: 17.5 },
    ummalqura: { fajr: 18.5, ishaMinutes: 90, ishaMinutesRamadan: 120 },
    isna:      { fajr: 15,   isha: 15 },
    karachi:   { fajr: 18,   isha: 18 }
  };
  function rad(d) { return d * Math.PI / 180; }
  function deg(r) { return r * 180 / Math.PI; }
  function norm360(d) { return ((d % 360) + 360) % 360; }
  function sunPosition(jd) {
    var T = (jd - 2451545.0) / 36525;
    var L0 = norm360(280.46646 + T * (36000.76983 + 0.0003032 * T));
    var M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    var C = Math.sin(rad(M)) * (1.914602 - T * (0.004817 + 0.000014 * T))
          + Math.sin(rad(2 * M)) * (0.019993 - 0.000101 * T)
          + Math.sin(rad(3 * M)) * 0.000289;
    var lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(rad(125.04 - 1934.136 * T));
    var eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
    var eps = eps0 + 0.00256 * Math.cos(rad(125.04 - 1934.136 * T));
    var decl = deg(Math.asin(Math.sin(rad(eps)) * Math.sin(rad(lambda))));
    var y = Math.pow(Math.tan(rad(eps / 2)), 2);
    var eqTime = 4 * deg(y * Math.sin(rad(2 * L0)) - 2 * e * Math.sin(rad(M))
      + 4 * e * y * Math.sin(rad(M)) * Math.cos(rad(2 * L0))
      - 0.5 * y * y * Math.sin(rad(4 * L0)) - 1.25 * e * e * Math.sin(rad(2 * M)));
    return { decl: decl, eqTime: eqTime };
  }
  /* opts: {year, month, day, lat, lng, tzOffset, method, madhab, hijriMonth}
     -> minutes from local midnight per event (or null). Same contract
     as prayer.js computePrayerTimes. */
  function computePrayerTimes(opts) {
    var method = METHODS[opts.method] || METHODS.uae;
    var lat = opts.lat, lng = opts.lng, tz = opts.tzOffset;
    var dayStartJD = Date.UTC(opts.year, opts.month - 1, opts.day) / 86400000 + 2440587.5;
    function sunAt(localMinutes) {
      return sunPosition(dayStartJD + (localMinutes - tz) / 1440);
    }
    function solarNoon(localMinutes) {
      return 720 - 4 * lng - sunAt(localMinutes).eqTime + tz;
    }
    function timeAtAltitude(altitude, morning, guess) {
      var t = guess;
      for (var i = 0; i < 3; i++) {
        var s = sunAt(t);
        var cosH = (Math.sin(rad(altitude)) - Math.sin(rad(lat)) * Math.sin(rad(s.decl)))
                 / (Math.cos(rad(lat)) * Math.cos(rad(s.decl)));
        if (cosH < -1 || cosH > 1) return null;
        var H = deg(Math.acos(cosH));
        t = solarNoon(t) + (morning ? -4 * H : 4 * H);
      }
      return t;
    }
    function asrTime() {
      var factor = opts.madhab === 'hanafi' ? 2 : 1;
      var t = 900;
      for (var i = 0; i < 3; i++) {
        var decl = sunAt(t).decl;
        var altitude = deg(Math.atan(1 / (factor + Math.tan(rad(Math.abs(lat - decl))))));
        var next = timeAtAltitude(altitude, false, t);
        if (next === null) return null;
        t = next;
      }
      return t;
    }
    var sunrise = timeAtAltitude(-0.833, true, 360);
    var sunset  = timeAtAltitude(-0.833, false, 1080);
    var fajr    = timeAtAltitude(-method.fajr, true, 300);
    var isha    = method.ishaMinutes != null ? null
                : timeAtAltitude(-method.isha, false, 1140);
    var highLat = false;
    if ((fajr === null || (method.ishaMinutes == null && isha === null))
        && sunrise !== null && sunset !== null) {
      highLat = true;
      var night = 1440 - (sunset - sunrise);
      if (fajr === null) fajr = sunrise - (method.fajr / 60) * night;
      if (method.ishaMinutes == null && isha === null)
        isha = sunset + (method.isha / 60) * night;
    }
    var maghrib = sunset;
    if (method.ishaMinutes != null && maghrib !== null) {
      var mins = (opts.hijriMonth === 9 && method.ishaMinutesRamadan)
        ? method.ishaMinutesRamadan : method.ishaMinutes;
      isha = maghrib + mins;
    }
    var out = { fajr: fajr, sunrise: sunrise, dhuhr: solarNoon(720),
                asr: asrTime(), maghrib: maghrib, isha: isha,
                highLatitude: highLat };
    var offsets = method.offsets || {};
    Object.keys(out).forEach(function (k) {
      if (typeof out[k] === 'number')
        out[k] = Math.round(out[k] + (offsets[k] || 0));
    });
    return out;
  }
  function fmtMinutes(mins, lang) {
    if (mins === null || mins === undefined || isNaN(mins)) return '—';
    var m = ((Math.round(mins) % 1440) + 1440) % 1440;
    var h24 = Math.floor(m / 60), mm = m % 60;
    var suffix = lang === 'en' ? (h24 < 12 ? ' AM' : ' PM') : (h24 < 12 ? ' ص' : ' م');
    var h = h24 % 12; if (h === 0) h = 12;
    return h + ':' + (mm < 10 ? '0' : '') + mm + suffix;
  }

  /* ================= Hijri (Umm al-Qura via Intl) ================= */
  var DAY = 86400000, hFmt = null;
  try {
    hFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',
      { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
    hFmt.format(new Date());
  } catch (e) { hFmt = null; }
  function utcNoon(y, m, d) { return new Date(Date.UTC(y, m - 1, d, 12)); }
  function todayGreg() {
    var n = new Date();
    return utcNoon(n.getFullYear(), n.getMonth() + 1, n.getDate());
  }
  function addDays(date, n) { return new Date(date.getTime() + n * DAY); }
  function toHijri(greg) {
    if (!hFmt) return null;
    var out = {};
    hFmt.formatToParts(greg).forEach(function (p) {
      if (p.type === 'day' || p.type === 'month' || p.type === 'year')
        out[p.type] = parseInt(p.value, 10);
    });
    return { y: out.year, m: out.month, d: out.day };
  }
  function hijriToGreg(hy, hm, hd) {
    var epoch = Date.UTC(622, 6, 19, 12);
    var est = epoch + Math.round((hy - 1) * 354.36667 + (hm - 1) * 29.53059 + (hd - 1)) * DAY;
    var date = new Date(est);
    for (var i = 0; i < 10; i++) {
      var cur = toHijri(date);
      if (!cur) return date;
      var diff = Math.round(((hy - cur.y) * 354.36667 +
                             (hm - cur.m) * 29.53059 + (hd - cur.d)));
      if (diff === 0) return date;
      date = addDays(date, diff);
    }
    return date;
  }
  /* Current/next Ramadan window. inRamadan when hijri month is 9. */
  function ramadanWindow(today) {
    today = today || todayGreg();
    var h = toHijri(today);
    if (!h) return null;
    var year = h.m > 9 ? h.y + 1 : h.y;
    var start = hijriToGreg(year, 9, 1);
    var nextStart = hijriToGreg(year, 10, 1);   // 1 Shawwal
    var days = Math.round((nextStart - start) / DAY); // 29 or 30
    return {
      hijriYear: year, start: start, days: days,
      inRamadan: h.m === 9,
      dayOfRamadan: h.m === 9 ? h.d : 0,
      daysUntil: Math.max(0, Math.round((start - today) / DAY)),
      hijriToday: h
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { computePrayerTimes: computePrayerTimes,
      fmtMinutes: fmtMinutes, toHijri: toHijri,
      hijriToGreg: hijriToGreg, ramadanWindow: ramadanWindow };
  }
  if (typeof document === 'undefined') return;

  /* ================= UI ================= */
  var CITIES = [
    { id: 'dubai',   ar: 'دبي',            en: 'Dubai',         lat: 25.2048, lng: 55.2708,  tz: 'Asia/Dubai' },
    { id: 'abudhabi',ar: 'أبوظبي',         en: 'Abu Dhabi',     lat: 24.4539, lng: 54.3773,  tz: 'Asia/Dubai' },
    { id: 'sharjah', ar: 'الشارقة',        en: 'Sharjah',       lat: 25.3463, lng: 55.4209,  tz: 'Asia/Dubai' },
    { id: 'alain',   ar: 'العين',          en: 'Al Ain',        lat: 24.2075, lng: 55.7447,  tz: 'Asia/Dubai' },
    { id: 'makkah',  ar: 'مكة المكرمة',    en: 'Makkah',        lat: 21.3891, lng: 39.8579,  tz: 'Asia/Riyadh' },
    { id: 'madinah', ar: 'المدينة المنورة',en: 'Madinah',       lat: 24.5247, lng: 39.5692,  tz: 'Asia/Riyadh' },
    { id: 'cairo',   ar: 'القاهرة',        en: 'Cairo',         lat: 30.0444, lng: 31.2357,  tz: 'Africa/Cairo' },
    { id: 'amman',   ar: 'عمّان',          en: 'Amman',         lat: 31.9454, lng: 35.9284,  tz: 'Asia/Amman' },
    { id: 'riyadh',  ar: 'الرياض',         en: 'Riyadh',        lat: 24.7136, lng: 46.6753,  tz: 'Asia/Riyadh' },
    { id: 'istanbul',ar: 'إسطنبول',        en: 'Istanbul',      lat: 41.0082, lng: 28.9784,  tz: 'Europe/Istanbul' },
    { id: 'kl',      ar: 'كوالالمبور',     en: 'Kuala Lumpur',  lat: 3.1390,  lng: 101.6869, tz: 'Asia/Kuala_Lumpur' },
    { id: 'london',  ar: 'لندن',           en: 'London',        lat: 51.5074, lng: -0.1278,  tz: 'Europe/London' }
  ];
  function lang() {
    try { return localStorage.getItem('athar-lang') === 'en' ? 'en' : 'ar'; }
    catch (e) { return 'ar'; }
  }
  var T = {
    ar: {
      tile: 'رمضان', tileSub: 'إمساكية وختمة وتراويح',
      tileNow: 'رمضان الآن 🌙',
      h: '🌙 وضع رمضان',
      sub: 'إمساكية الشهر وخطة ختمة ومتابعة التراويح — القليل الدائم.',
      preview: 'معاينة مبكرة: هذه إمساكية رمضان القادم وخطة للاستعداد، وتُفعَّل تلقائيًا عند دخول الشهر.',
      now: function (d, y) { return 'اليوم ' + d + ' رمضان ' + y + 'هـ — تقبّل الله منا ومنكم.'; },
      countdown: function (n, date) {
        return n === 0 ? 'يبدأ رمضان اليوم بإذن الله.'
          : n === 1 ? 'غدًا يبدأ رمضان بإذن الله (' + date + ').'
          : 'بقي ' + n + ' يومًا على رمضان — يبدأ تقريبًا ' + date + '.';
      },
      moonNote: 'التواريخ بتقويم أم القرى الحسابي وقد تختلف بيوم بحسب رؤية الهلال؛ اعتمد إعلان بلدك للصيام والعيد. المواقيت محسوبة فلكيًا على جهازك كصفحة مواقيت الصلاة، وقد تختلف دقيقة عن مسجدك — قدّم الأذان المحلي.',
      imsakiya: 'الإمساكية',
      imsakNote: 'الإمساك هنا قبل الفجر بعشر دقائق احتياطًا، والإفطار عند المغرب.',
      settingsLink: 'تغيير المدينة أو طريقة الحساب من مواقيت الصلاة',
      cols: ['اليوم', 'التاريخ', 'الإمساك', 'الفجر', 'الشروق', 'الظهر', 'العصر', 'المغرب (الإفطار)', 'العشاء'],
      khatmaH: '📖 خطة الختمة',
      khatmaSub: 'المصحف 604 صفحات. اختر عدد الختمات وأيام الإنجاز، وسجّل صفحاتك كل يوم.',
      khatmas: 'عدد الختمات', days: 'في أيام',
      perDay: function (n) { return 'هدفك: ' + n + ' صفحة يوميًا تقريبًا.'; },
      todayPages: 'صفحات اليوم', addPage: '+ صفحة', log: 'سجّل',
      readSoFar: function (a, b, pct) { return 'قرأت ' + a + ' من ' + b + ' صفحة (' + pct + '٪)'; },
      resetKhatma: 'تصفير الخطة',
      taraweehH: '🕌 متابعة التراويح',
      taraweehSub: 'علّم كل ليلة صلّيت فيها التراويح (جماعة أو في البيت — المهم ألا تنقطع).',
      nightsDone: function (a, b) { return a + ' من ' + b + ' ليلة'; },
      night: 'ليلة',
      localNote: 'خطة الختمة والتراويح محفوظة على جهازك فقط.'
    },
    en: {
      tile: 'Ramadan', tileSub: 'Imsakiya, khatma & taraweeh',
      tileNow: 'Ramadan now 🌙',
      h: '🌙 Ramadan mode',
      sub: 'The month’s imsakiya, a khatma plan and taraweeh tracking — small and steady.',
      preview: 'Early preview: this is next Ramadan’s imsakiya and a plan to prepare with; it activates automatically when the month begins.',
      now: function (d, y) { return 'Today is ' + d + ' Ramadan ' + y + ' AH — may Allah accept it from us and you.'; },
      countdown: function (n, date) {
        return n === 0 ? 'Ramadan begins today, in sha Allah.'
          : n === 1 ? 'Ramadan begins tomorrow, in sha Allah (' + date + ').'
          : n + ' days until Ramadan — it begins around ' + date + '.';
      },
      moonNote: 'Dates use the calculated Umm al-Qura calendar and may differ by a day with moon sighting; follow your country’s announcement for fasting and Eid. Times are calculated astronomically on your device like the prayer page and may differ by a minute from your mosque — follow the local adhan.',
      imsakiya: 'Imsakiya',
      imsakNote: 'Imsak here is 10 minutes before Fajr as a precaution; iftar is at Maghrib.',
      settingsLink: 'Change city or calculation method in Prayer Times',
      cols: ['Day', 'Date', 'Imsak', 'Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib (iftar)', 'Isha'],
      khatmaH: '📖 Khatma plan',
      khatmaSub: 'The mushaf is 604 pages. Choose khatmas and days, then log your pages daily.',
      khatmas: 'Khatmas', days: 'over days',
      perDay: function (n) { return 'Your target: about ' + n + ' pages a day.'; },
      todayPages: 'Pages today', addPage: '+ page', log: 'Log',
      readSoFar: function (a, b, pct) { return 'Read ' + a + ' of ' + b + ' pages (' + pct + '%)'; },
      resetKhatma: 'Reset plan',
      taraweehH: '🕌 Taraweeh tracker',
      taraweehSub: 'Tick each night you pray taraweeh (in congregation or at home — what matters is not stopping).',
      nightsDone: function (a, b) { return a + ' of ' + b + ' nights'; },
      night: 'Night',
      localNote: 'Khatma plan and taraweeh are saved on your device only.'
    }
  };
  function t() { return T[lang()]; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function lsGet(k, f) {
    try { var v = localStorage.getItem(k); return v == null ? f : JSON.parse(v); }
    catch (e) { return f; }
  }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var KHATMA_KEY = 'athar-ramadan-khatma-v1';   // {khatmas, days, log:{date:pages}}
  var TARAWEEH_KEY = 'athar-ramadan-taraweeh-v1'; // {hijriYear:{night:true}}

  function prayerSettings() {
    var s = { cityId: 'dubai', lat: null, lng: null, method: 'uae', madhab: 'shafi' };
    var saved = lsGet('athar-prayer-settings', null);
    if (saved && typeof saved === 'object')
      Object.keys(s).forEach(function (k) { if (saved[k] !== undefined) s[k] = saved[k]; });
    if (!METHODS[s.method]) s.method = 'uae';
    return s;
  }
  function place() {
    var s = prayerSettings(), city = null;
    CITIES.forEach(function (c) { if (c.id === s.cityId) city = c; });
    if (city) return { lat: city.lat, lng: city.lng, tz: city.tz, city: city, settings: s };
    var tz = 'Asia/Dubai';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz; } catch (e) {}
    return { lat: s.lat, lng: s.lng, tz: tz, city: null, settings: s };
  }
  function tzOffsetMinutes(tz, year, month, day) {
    try {
      var utcNoon = Date.UTC(year, month - 1, day, 12, 0, 0), parts = {};
      new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit' })
        .formatToParts(new Date(utcNoon))
        .forEach(function (p) { parts[p.type] = p.value; });
      var asUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day,
                           +parts.hour % 24, +parts.minute, +parts.second);
      return Math.round((asUTC - utcNoon) / 60000);
    } catch (e) { return -new Date(year, month - 1, day).getTimezoneOffset(); }
  }
  function gregLabel(date) {
    try {
      return new Intl.DateTimeFormat(lang() === 'ar' ? 'ar' : 'en',
        { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
        .format(date);
    } catch (e) { return date.toISOString().slice(0, 10); }
  }
  function dateKey(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') +
           '-' + String(d.getDate()).padStart(2, '0');
  }

  var CSS = [
    '.rm-card{background:#fff;border:1px solid #e7dfc9;border-radius:22px;padding:16px;margin:14px 0;box-shadow:0 4px 18px rgba(5,46,43,.06)}',
    '.rm-card h3{margin:0 0 4px;color:#052E2B;font-size:19px}',
    '.rm-sub{color:#6b7a72;font-size:14px;margin:0 0 10px;line-height:1.7}',
    '.rm-hero{background:linear-gradient(160deg,#065F46,#052E2B);color:#F7EED8;border:1px solid #C79A3B66;border-radius:20px;padding:20px 18px;text-align:center;margin:14px 0}',
    '.rm-hero .rm-big{font-family:Amiri,serif;font-size:30px;font-weight:700;line-height:1.5}',
    '.rm-hero .rm-small{color:#D9B45C;font-size:15px;margin-top:6px;line-height:1.8}',
    '.rm-note{font-size:13px;color:#8a7a4a;line-height:1.8;margin:8px 0}',
    '.rm-table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}',
    '.rm-table{border-collapse:collapse;width:100%;min-width:560px;font-size:14px}',
    '.rm-table th{background:#052E2B;color:#F7EED8;padding:9px 6px;font-weight:700;white-space:nowrap}',
    '.rm-table td{padding:8px 6px;text-align:center;border-bottom:1px solid #eef3ee;color:#243b32;white-space:nowrap}',
    '.rm-table tr.rm-today td{background:#fdf6dd;font-weight:800;color:#052E2B}',
    '.rm-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}',
    '.rm-btn{border:1px solid #d8e4dc;background:#f4f8f5;color:#052E2B;border-radius:999px;padding:10px 16px;font-size:15px;cursor:pointer;min-height:44px;font-family:inherit}',
    '.rm-btn.rm-gold{background:#c9a227;color:#fff;border-color:#c9a227}',
    '.rm-num{width:76px;padding:10px;border:1px solid #d8e4dc;border-radius:12px;font-size:16px;text-align:center;font-family:inherit}',
    '.rm-progress{height:10px;background:#eef3ee;border-radius:999px;overflow:hidden;margin:8px 0}',
    '.rm-progress i{display:block;height:100%;background:linear-gradient(90deg,#065F46,#c9a227);border-radius:999px}',
    '.rm-nights{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}',
    '.rm-night{width:52px;height:52px;border-radius:16px;border:1px solid #d8e4dc;background:#f4f8f5;color:#052E2B;font-size:16px;font-weight:700;cursor:pointer;font-family:inherit}',
    '.rm-night[aria-pressed="true"]{background:#065F46;color:#fff;border-color:#065F46}',
    '.rm-tile-now{outline:2px solid #c9a227;outline-offset:2px;background:linear-gradient(160deg,#fdf6dd,#fff)}'
  ].join('\n');

  var section = null, body = null, tile = null;

  function render() {
    if (!body) return;
    var s = t(), L = lang(), win = ramadanWindow(), today = todayGreg();
    if (!win) { body.innerHTML = '<div class="rm-card"><p class="rm-sub">—</p></div>'; return; }
    var p = place();
    var cityName = p.city ? (L === 'ar' ? p.city.ar : p.city.en) : '';

    var html = '<div class="rm-hero"><div class="rm-big">' +
      (win.inRamadan ? esc(s.now(win.dayOfRamadan, win.hijriYear))
                     : esc(s.countdown(win.daysUntil, gregLabel(win.start)))) +
      '</div>' +
      (win.inRamadan ? '' : '<div class="rm-small">' + esc(s.preview) + '</div>') +
      '</div>';

    /* Imsakiya */
    html += '<div class="rm-card"><h3>🌙 ' + esc(s.imsakiya) +
      (cityName ? ' — ' + esc(cityName) : '') + ' · ' + win.hijriYear + 'هـ</h3>' +
      '<p class="rm-sub">' + esc(s.imsakNote) + ' ' +
      '<a href="#/prayer">' + esc(s.settingsLink) + '</a></p>' +
      '<div class="rm-table-wrap"><table class="rm-table"><thead><tr>' +
      s.cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') +
      '</tr></thead><tbody>';
    for (var i = 0; i < win.days; i++) {
      var d = addDays(win.start, i);
      var y = d.getUTCFullYear(), mo = d.getUTCMonth() + 1, da = d.getUTCDate();
      var times = (p.lat != null && p.lng != null) ? computePrayerTimes({
        year: y, month: mo, day: da, lat: p.lat, lng: p.lng,
        tzOffset: tzOffsetMinutes(p.tz, y, mo, da),
        method: p.settings.method, madhab: p.settings.madhab, hijriMonth: 9
      }) : {};
      var isToday = win.inRamadan && (i + 1) === win.dayOfRamadan;
      html += '<tr' + (isToday ? ' class="rm-today"' : '') + '><td>' + (i + 1) +
        '</td><td>' + esc(gregLabel(d)) + '</td>' +
        '<td>' + fmtMinutes(times.fajr != null ? times.fajr - 10 : null, L) + '</td>' +
        '<td>' + fmtMinutes(times.fajr, L) + '</td>' +
        '<td>' + fmtMinutes(times.sunrise, L) + '</td>' +
        '<td>' + fmtMinutes(times.dhuhr, L) + '</td>' +
        '<td>' + fmtMinutes(times.asr, L) + '</td>' +
        '<td>' + fmtMinutes(times.maghrib, L) + '</td>' +
        '<td>' + fmtMinutes(times.isha, L) + '</td></tr>';
    }
    html += '</tbody></table></div><p class="rm-note">ℹ️ ' + esc(s.moonNote) + '</p></div>';

    /* Khatma plan */
    var kh = lsGet(KHATMA_KEY, {}) || {};
    kh.khatmas = Math.min(10, Math.max(1, parseInt(kh.khatmas, 10) || 1));
    kh.days = Math.min(60, Math.max(1, parseInt(kh.days, 10) || win.days));
    if (!kh.log || typeof kh.log !== 'object') kh.log = {};
    var total = 604 * kh.khatmas;
    var read = Object.keys(kh.log).reduce(function (a, k) { return a + (+kh.log[k] || 0); }, 0);
    var pct = Math.min(100, Math.round(read / total * 100));
    var perDay = Math.ceil(total / kh.days);
    var todayPages = +kh.log[dateKey(new Date())] || 0;
    html += '<div class="rm-card"><h3>' + esc(s.khatmaH) + '</h3>' +
      '<p class="rm-sub">' + esc(s.khatmaSub) + '</p>' +
      '<div class="rm-row"><label>' + esc(s.khatmas) +
      ' <input class="rm-num" type="number" min="1" max="10" data-rm-khatmas value="' + kh.khatmas + '"></label>' +
      '<label>' + esc(s.days) +
      ' <input class="rm-num" type="number" min="1" max="60" data-rm-days value="' + kh.days + '"></label>' +
      '<strong>' + esc(s.perDay(perDay)) + '</strong></div>' +
      '<div class="rm-progress" role="progressbar" aria-valuenow="' + pct +
      '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%"></i></div>' +
      '<p class="rm-sub">' + esc(s.readSoFar(read, total, pct)) + '</p>' +
      '<div class="rm-row"><label>' + esc(s.todayPages) +
      ' <input class="rm-num" type="number" min="0" max="604" data-rm-today value="' + todayPages + '"></label>' +
      '<button type="button" class="rm-btn rm-gold" data-rm-log>' + esc(s.log) + '</button>' +
      '<button type="button" class="rm-btn" data-rm-plus>' + esc(s.addPage) + '</button>' +
      '<button type="button" class="rm-btn" data-rm-reset>' + esc(s.resetKhatma) + '</button></div></div>';

    /* Taraweeh */
    var tw = lsGet(TARAWEEH_KEY, {}) || {};
    var nights = tw[win.hijriYear] || {};
    var done = 0;
    for (var n = 1; n <= win.days; n++) if (nights[n]) done++;
    html += '<div class="rm-card"><h3>' + esc(s.taraweehH) + '</h3>' +
      '<p class="rm-sub">' + esc(s.taraweehSub) + ' <strong>' +
      esc(s.nightsDone(done, win.days)) + '</strong></p><div class="rm-nights">';
    for (var n2 = 1; n2 <= win.days; n2++) {
      html += '<button type="button" class="rm-night" data-rm-night="' + n2 +
        '" aria-pressed="' + !!nights[n2] + '" title="' + esc(s.night) + ' ' + n2 + '">' +
        (nights[n2] ? '✓' : n2) + '</button>';
    }
    html += '</div><p class="rm-note">' + esc(s.localNote) + '</p></div>';

    body.innerHTML = html;

    function saveKhatma(mut) {
      var k2 = lsGet(KHATMA_KEY, {}) || {};
      if (!k2.log || typeof k2.log !== 'object') k2.log = {};
      mut(k2); lsSet(KHATMA_KEY, k2); render();
    }
    body.querySelector('[data-rm-khatmas]').onchange = function (e) {
      saveKhatma(function (k2) { k2.khatmas = parseInt(e.target.value, 10) || 1; });
    };
    body.querySelector('[data-rm-days]').onchange = function (e) {
      saveKhatma(function (k2) { k2.days = parseInt(e.target.value, 10) || win.days; });
    };
    body.querySelector('[data-rm-log]').onclick = function () {
      var v = Math.max(0, parseInt(body.querySelector('[data-rm-today]').value, 10) || 0);
      saveKhatma(function (k2) { k2.log[dateKey(new Date())] = v; });
    };
    body.querySelector('[data-rm-plus]').onclick = function () {
      saveKhatma(function (k2) {
        var k = dateKey(new Date());
        k2.log[k] = (+k2.log[k] || 0) + 1;
      });
    };
    body.querySelector('[data-rm-reset]').onclick = function () {
      lsSet(KHATMA_KEY, {}); render();
    };
    body.querySelectorAll('[data-rm-night]').forEach(function (btn) {
      btn.onclick = function () {
        var n3 = btn.getAttribute('data-rm-night');
        var t2 = lsGet(TARAWEEH_KEY, {}) || {};
        if (!t2[win.hijriYear]) t2[win.hijriYear] = {};
        t2[win.hijriYear][n3] = !t2[win.hijriYear][n3];
        lsSet(TARAWEEH_KEY, t2); render();
      };
    });
  }

  function renderTile() {
    if (!tile) return;
    var s = t(), win = ramadanWindow();
    var now = !!(win && win.inRamadan);
    tile.classList.toggle('rm-tile-now', now);
    tile.querySelector('strong').textContent = now ? s.tileNow : s.tile;
    tile.querySelector('small').textContent = now
      ? s.now(win.dayOfRamadan, win.hijriYear)
      : (win ? s.countdown(win.daysUntil, gregLabel(win.start)) : s.tileSub);
  }

  function route() {
    return (location.hash || '').replace(/^#\/?/, '').split('/')[0].split('?')[0];
  }
  function applyRoute() {
    renderTile();
    if (!section) return;
    if (route() !== 'ramadan') { section.classList.remove('active'); return; }
    document.querySelectorAll('[data-page]').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-page') === 'ramadan');
    });
    document.querySelectorAll('[data-page-link]').forEach(function (a) {
      var on = a.getAttribute('data-page-link') === 'worship';
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = t().tile + ' · ' + (lang() === 'ar' ? 'أَثَر' : 'ATHAR');
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function scheduleRoute() { setTimeout(applyRoute, 0); } // after app.js

  function mount() {
    var main = document.querySelector('main');
    if (!main || document.getElementById('rm-ramadan')) return;
    var style = document.createElement('style');
    style.id = 'rm-style'; style.textContent = CSS;
    document.head.appendChild(style);

    section = document.createElement('section');
    section.className = 'section page rm-page';
    section.id = 'rm-ramadan';
    section.setAttribute('data-page', 'ramadan');
    section.innerHTML = '<h2 data-rm-heading></h2><p class="sub" data-rm-sub></p><div data-rm-body></div>';
    main.appendChild(section);
    body = section.querySelector('[data-rm-body]');

    var tiles = document.querySelector('#worship .hub-tiles');
    if (tiles) {
      tile = document.createElement('a');
      tile.className = 'home-tile';
      tile.href = '#/ramadan';
      tile.innerHTML = '<span class="home-tile-ic">🌙</span><strong></strong><small></small>';
      tiles.appendChild(tile);
    }
    setHeadings(); renderTile();
    window.addEventListener('hashchange', scheduleRoute);
    scheduleRoute();

    var lastLang = lang();
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (lang() !== lastLang) {
          lastLang = lang(); setHeadings(); renderTile();
          if (route() === 'ramadan') render();
        }
      }).observe(document.documentElement,
        { attributes: true, attributeFilter: ['lang', 'dir'] });
    }
    /* Countdown/day rollover while the page stays open (only re-render
       the panel when the calendar day actually changes, so typing in
       the khatma inputs is never wiped). */
    var lastDay = dateKey(new Date());
    setInterval(function () {
      renderTile();
      var dk = dateKey(new Date());
      if (dk !== lastDay) {
        lastDay = dk;
        if (route() === 'ramadan') render();
      }
    }, 60000);
  }
  function setHeadings() {
    if (!section) return;
    section.querySelector('[data-rm-heading]').textContent = t().h;
    section.querySelector('[data-rm-sub]').textContent = t().sub;
  }

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', mount);
  else mount();

  window.ATHAR_RAMADAN = { ramadanWindow: ramadanWindow, render: render };
})();
