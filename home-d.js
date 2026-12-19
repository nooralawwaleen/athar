/* ATHAR — app-mode HOME, mockup D (Clean White & Navy • Gold Accent).
   App mode only (Capacitor native OR ?app=1): replaces the website home
   content inside #home with the D structure. Website home is untouched:
   home-d.css hides the old #home children only while body.hd-on-home.
   Prayer times: prayer.js is an IIFE with no globals, so the same NOAA
   calculation + same stored settings ('athar-prayer-settings',
   default Dubai / UAE method) are mirrored here, incl. sunrise + offsets.
   Daily hadith: window.ATHAR_DATA.benefits, same day-index as app.js. */
(function () {
  'use strict';

  var isNative = false;
  try {
    isNative = !!(window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform());
  } catch (e) { isNative = false; }
  var preview = false;
  try { preview = new URLSearchParams(location.search).get('app') === '1'; }
  catch (e) { preview = /[?&]app=1(?:&|$)/.test(location.search); }
  if (!isNative && !preview) return; /* website: do nothing at all */

  /* ================= prayer data (mirrors prayer.js) ================= */
  var CITIES = {
    dubai:    { ar: 'دبي', lat: 25.2048, lng: 55.2708, tz: 'Asia/Dubai' },
    abudhabi: { ar: 'أبوظبي', lat: 24.4539, lng: 54.3773, tz: 'Asia/Dubai' },
    sharjah:  { ar: 'الشارقة', lat: 25.3463, lng: 55.4209, tz: 'Asia/Dubai' },
    alain:    { ar: 'العين', lat: 24.2075, lng: 55.7447, tz: 'Asia/Dubai' },
    makkah:   { ar: 'مكة المكرمة', lat: 21.3891, lng: 39.8579, tz: 'Asia/Riyadh' },
    madinah:  { ar: 'المدينة المنورة', lat: 24.5247, lng: 39.5692, tz: 'Asia/Riyadh' },
    cairo:    { ar: 'القاهرة', lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo' },
    amman:    { ar: 'عمّان', lat: 31.9454, lng: 35.9284, tz: 'Asia/Amman' },
    riyadh:   { ar: 'الرياض', lat: 24.7136, lng: 46.6753, tz: 'Asia/Riyadh' },
    istanbul: { ar: 'إسطنبول', lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul' },
    kl:       { ar: 'كوالالمبور', lat: 3.1390, lng: 101.6869, tz: 'Asia/Kuala_Lumpur' },
    london:   { ar: 'لندن', lat: 51.5074, lng: -0.1278, tz: 'Europe/London' }
  };
  var METHODS = {
    uae:       { fajr: 18.2, isha: 18.2, offsets: { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 } },
    mwl:       { fajr: 18, isha: 17 },
    egyptian:  { fajr: 19.5, isha: 17.5 },
    ummalqura: { fajr: 18.5, ishaMinutes: 90, ishaMinutesRamadan: 120 },
    isna:      { fajr: 15, isha: 15 },
    karachi:   { fajr: 18, isha: 18 }
  };
  var ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var FARD = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر',
                asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };

  function settings() {
    var s = { cityId: 'dubai', lat: null, lng: null, method: 'uae', madhab: 'shafi' };
    try {
      var saved = JSON.parse(localStorage.getItem('athar-prayer-settings') || 'null');
      if (saved && typeof saved === 'object') {
        Object.keys(s).forEach(function (k) { if (saved[k] !== undefined) s[k] = saved[k]; });
      }
    } catch (e) {}
    if (!METHODS[s.method]) s.method = 'uae';
    return s;
  }
  function place(s) {
    var city = CITIES[s.cityId];
    if (city) return { lat: city.lat, lng: city.lng, tz: city.tz, name: city.ar };
    if (s.lat !== null && s.lng !== null && isFinite(s.lat) && isFinite(s.lng)) {
      var tz = 'Asia/Dubai';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz; } catch (e) {}
      return { lat: +s.lat, lng: +s.lng, tz: tz,
               name: s.cityId === 'geo' ? 'موقعي الحالي' : 'إحداثيات يدوية' };
    }
    var d = CITIES.dubai;
    return { lat: d.lat, lng: d.lng, tz: d.tz, name: d.ar };
  }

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

  /* Minutes from local midnight per event (incl. sunrise), or null. */
  function computeTimes(date, p, s, hijriMonth) {
    var method = METHODS[s.method] || METHODS.uae;
    var dayStartJD = Date.UTC(date.year, date.month - 1, date.day) / 86400000 + 2440587.5;
    var tzOff = tzOffsetMinutes(p.tz, date.year, date.month, date.day);
    function sunAt(m) { return sunPosition(dayStartJD + (m - tzOff) / 1440); }
    function solarNoon(m) { return 720 - 4 * p.lng - sunAt(m).eqTime + tzOff; }
    function timeAtAltitude(altitude, morning, guess) {
      var t = guess;
      for (var i = 0; i < 3; i++) {
        var sp = sunAt(t);
        var cosH = (Math.sin(rad(altitude)) - Math.sin(rad(p.lat)) * Math.sin(rad(sp.decl)))
                 / (Math.cos(rad(p.lat)) * Math.cos(rad(sp.decl)));
        if (cosH < -1 || cosH > 1) return null;
        var H = deg(Math.acos(cosH));
        t = solarNoon(t) + (morning ? -4 * H : 4 * H);
      }
      return t;
    }
    var sunrise = timeAtAltitude(-0.833, true, 360);
    var sunset = timeAtAltitude(-0.833, false, 1080);
    var fajr = timeAtAltitude(-method.fajr, true, 300);
    var isha = method.ishaMinutes ? null : timeAtAltitude(-method.isha, false, 1140);
    if ((fajr === null || (method.ishaMinutes == null && isha === null)) &&
        sunrise !== null && sunset !== null) {
      var night = 1440 - (sunset - sunrise);
      if (fajr === null) fajr = sunrise - (method.fajr / 60) * night;
      if (method.ishaMinutes == null && isha === null) isha = sunset + (method.isha / 60) * night;
    }
    if (method.ishaMinutes != null && sunset !== null) {
      isha = sunset + (hijriMonth === 9 && method.ishaMinutesRamadan
        ? method.ishaMinutesRamadan : method.ishaMinutes);
    }
    var factor = s.madhab === 'hanafi' ? 2 : 1;
    var asr = null, guess = 900;
    for (var j = 0; j < 3; j++) {
      var decl = sunAt(guess).decl;
      var alt = deg(Math.atan(1 / (factor + Math.tan(rad(Math.abs(p.lat - decl))))));
      var nxt = timeAtAltitude(alt, false, guess);
      if (nxt === null) { asr = null; break; }
      asr = nxt; guess = nxt;
    }
    var out = { fajr: fajr, sunrise: sunrise, dhuhr: solarNoon(720),
                asr: asr, maghrib: sunset, isha: isha };
    var offsets = method.offsets || {};
    ORDER.forEach(function (k) {
      out[k] = out[k] === null ? null : Math.round(out[k] + (offsets[k] || 0));
    });
    return out;
  }

  function tzOffsetMinutes(tz, year, month, day) {
    try {
      var utcNoon = Date.UTC(year, month - 1, day, 12, 0, 0);
      var parts = {};
      new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit' })
        .formatToParts(new Date(utcNoon))
        .forEach(function (pt) { parts[pt.type] = pt.value; });
      var asUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day,
                           +parts.hour % 24, +parts.minute, +parts.second);
      return Math.round((asUTC - utcNoon) / 60000);
    } catch (e) { return -new Date(year, month - 1, day).getTimezoneOffset(); }
  }
  function dateInTz(tz, when) {
    try {
      var parts = {};
      new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric',
        month: '2-digit', day: '2-digit' }).formatToParts(when)
        .forEach(function (pt) { parts[pt.type] = pt.value; });
      return { year: +parts.year, month: +parts.month, day: +parts.day };
    } catch (e) {
      return { year: when.getFullYear(), month: when.getMonth() + 1, day: when.getDate() };
    }
  }
  function shiftDate(date, days) {
    var d = new Date(Date.UTC(date.year, date.month - 1, date.day + days));
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
  }
  function epochFor(tz, date, minutes) {
    return Date.UTC(date.year, date.month - 1, date.day) + minutes * 60000
         - tzOffsetMinutes(tz, date.year, date.month, date.day) * 60000;
  }
  function hijriMonthOf(tz, date) {
    try {
      var parts = {};
      new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: tz, month: 'numeric' })
        .formatToParts(new Date(epochFor(tz, date, 720)))
        .forEach(function (pt) { parts[pt.type] = pt.value; });
      return parseInt(parts.month, 10) || null;
    } catch (e) { return null; }
  }

  function schedule(now) {
    var s = settings(), p = place(s);
    var today = dateInTz(p.tz, now);
    function timesFor(date) { return computeTimes(date, p, s, hijriMonthOf(p.tz, date)); }
    var times = timesFor(today), next = null, prevAt = null;
    FARD.forEach(function (k) {
      if (times[k] === null) return;
      var at = epochFor(p.tz, today, times[k]);
      if (at <= now.getTime()) prevAt = at;
      else if (!next) next = { key: k, at: at, minutes: times[k], tomorrow: false };
    });
    if (next && prevAt === null) {
      var yDate = shiftDate(today, -1), yTimes = timesFor(yDate);
      if (yTimes.isha !== null) prevAt = epochFor(p.tz, yDate, yTimes.isha);
    }
    if (!next) {
      var tDate = shiftDate(today, 1), tTimes = timesFor(tDate);
      if (tTimes.fajr !== null) {
        next = { key: 'fajr', at: epochFor(p.tz, tDate, tTimes.fajr),
                 minutes: tTimes.fajr, tomorrow: true };
      }
    }
    if (next) next.prevAt = prevAt;
    return { place: p, times: times, next: next };
  }

  /* ================= icons (inline navy line SVG, no emoji) ================= */
  function svg(inner, cls) {
    return '<svg class="' + (cls || 'hd-ic') + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  var IC = {
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/>'),
    bell: svg('<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>'),
    pin: svg('<path d="M12 21s-6.5-5.4-6.5-10.4a6.5 6.5 0 0 1 13 0C18.5 15.6 12 21 12 21z"/><circle cx="12" cy="10.4" r="2.3"/>', 'hd-ic hd-ic-sm'),
    fajr: svg('<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>'),
    sunrise: svg('<path d="M6 17a6 6 0 0 1 12 0"/><path d="M12 5V2.5M5.6 8.6 4 7M18.4 8.6 20 7M3 21h18M3 17h2.5M18.5 17H21"/>'),
    dhuhr: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/>'),
    asr: svg('<circle cx="12" cy="13" r="3.6"/><path d="M12 4v2M4.8 8.2l1.5 1.5M19.2 8.2l-1.5 1.5M3 20h18M6.5 16.8h11"/>'),
    maghrib: svg('<path d="M6 17a6 6 0 0 1 12 0"/><path d="M12 2.5V6M5.6 7 7 8.4M18.4 7 17 8.4M3 21h18M3 17h2.5M18.5 17H21"/>'),
    isha: svg('<path d="M19 13.5A7.5 7.5 0 1 1 10.5 5a6 6 0 0 0 8.5 8.5z"/><path d="m17.5 3.5.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/>'),
    book: svg('<path d="M12 6c-1.8-1.4-4.2-2-7-2v14c2.8 0 5.2.6 7 2 1.8-1.4 4.2-2 7-2V4c-2.8 0-5.2.6-7 2z"/><path d="M12 6v14"/>'),
    beads: svg('<circle cx="12" cy="5" r="1.6"/><circle cx="17.5" cy="7.5" r="1.6"/><circle cx="19.5" cy="13" r="1.6"/><circle cx="17" cy="18" r="1.6"/><circle cx="7" cy="18" r="1.6"/><circle cx="4.5" cy="13" r="1.6"/><circle cx="6.5" cy="7.5" r="1.6"/><path d="M12 19.5v2"/>'),
    compass: svg('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>'),
    scroll: svg('<path d="M7 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7"/><path d="M7 4a2 2 0 1 0 0 4h11M7 20a2 2 0 1 1 0-4h11M11 9h6M11 13h6"/>'),
    chev: svg('<path d="m14.5 5.5-6 6.5 6 6.5"/>', 'hd-ic hd-chev')
  };
  /* Lantern emblem inside an 8-point star (mockup D brand mark). */
  var EMBLEM =
    '<svg class="hd-emblem" viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">' +
    '<polygon points="24,3 27.6,15.2 38.8,9.2 32.8,20.4 45,24 32.8,27.6 38.8,38.8 ' +
    '27.6,32.8 24,45 20.4,32.8 9.2,38.8 15.2,27.6 3,24 15.2,20.4 9.2,9.2 20.4,15.2" ' +
    'stroke="#B98A2F" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<path d="M24 14.5v2M20.8 18.8h6.4l.9 3.2-1.1 7h-6l-1.1-7zM21.4 32h5.2" ' +
    'stroke="#B98A2F" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M24 21.8c1.1 1 1.1 2.5 0 3.5-1.1-1-1.1-2.5 0-3.5z" fill="#B98A2F"/></svg>';
  /* Complete navy mosque skyline, sitting fully inside the prayer card
     (reserved space below the countdown pill — never clipped/overlapping). */
  var MOSQUE =
    '<svg class="hd-mosque" viewBox="0 0 150 76" fill="#14264C" aria-hidden="true" focusable="false">' +
    /* crescent finials */
    '<path d="M78.6 2.2a4.6 4.6 0 1 0 2.8 7.6 5.6 5.6 0 1 1-2.8-7.6z" fill="#B98A2F"/>' +
    '<circle cx="22" cy="4.6" r="1.7" fill="#B98A2F"/><circle cx="128" cy="4.6" r="1.7" fill="#B98A2F"/>' +
    /* minarets: cap, upper shaft, balcony, shaft */
    '<path d="M15.5 19 22 7.5 28.5 19zM121.5 19 128 7.5 134.5 19z"/>' +
    '<rect x="19.4" y="19" width="5.2" height="13"/><rect x="125.4" y="19" width="5.2" height="13"/>' +
    '<rect x="13.5" y="32" width="17" height="4" rx="2"/><rect x="119.5" y="32" width="17" height="4" rx="2"/>' +
    '<rect x="18.2" y="36" width="7.6" height="34"/><rect x="124.2" y="36" width="7.6" height="34"/>' +
    /* side wings with small domes */
    '<path d="M33 70V52c0-5.5 4.5-8.5 9-11 4.5 2.5 9 5.5 9 11v18z"/>' +
    '<path d="M99 70V52c0-5.5 4.5-8.5 9-11 4.5 2.5 9 5.5 9 11v18z"/>' +
    /* central block + onion dome */
    '<rect x="50" y="44" width="50" height="26"/>' +
    '<path d="M50 45c0-11 9-15.5 16.5-21.5C71 19.8 74 15.5 75 11c1 4.5 4 8.8 8.5 12.5C91 29.5 100 34 100 45z"/>' +
    /* arched door + windows */
    '<path d="M67.5 70V57.5a7.5 7.5 0 0 1 15 0V70z" fill="#fff" opacity=".94"/>' +
    '<path d="M57 62v-5.5a3 3 0 0 1 6 0V62zM87 62v-5.5a3 3 0 0 1 6 0V62z" fill="#fff" opacity=".85"/>' +
    '<path d="M39 64v-6a3 3 0 0 1 6 0v6zM105 64v-6a3 3 0 0 1 6 0v6z" fill="#fff" opacity=".85"/>' +
    '<path d="M20.4 46v-3.4a1.6 1.6 0 0 1 3.2 0V46zM126.4 46v-3.4a1.6 1.6 0 0 1 3.2 0V46z" fill="#fff" opacity=".85"/>' +
    /* ground line, inset from both edges so nothing is clipped */
    '<rect x="7" y="70" width="136" height="3" rx="1.5"/></svg>';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt24(mins) {
    if (mins === null || mins === undefined || isNaN(mins)) return '—';
    var m = ((Math.round(mins) % 1440) + 1440) % 1440;
    return pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  }
  function weekdayAr(tz) {
    try {
      return new Intl.DateTimeFormat('ar', { timeZone: tz, weekday: 'long' }).format(new Date());
    } catch (e) { return ''; }
  }
  function hijriAr(tz) {
    var opts = { timeZone: tz, day: 'numeric', month: 'long', year: 'numeric' };
    try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', opts).format(new Date()); }
    catch (e) {
      try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic', opts).format(new Date()); }
      catch (e2) { return ''; }
    }
  }
  function dailyHadith() {
    var list = (window.ATHAR_DATA && window.ATHAR_DATA.benefits) || null;
    if (list && list.length) {
      var b = list[Math.floor(Date.now() / 86400000) % list.length];
      if (b && b.text) return { text: b.text, source: b.source || 'حديث شريف' };
    }
    return { text: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ', source: 'صحيح البخاري 5027' };
  }

  /* ================= structure ================= */
  var TILES = [
    { href: '#/adhkar', icon: 'beads', title: 'الأذكار', sub: 'صباح • مساء • نوم' },
    { href: '#/quran', icon: 'book', title: 'القرآن الكريم', sub: 'تدبّر • حفظ • تلاوة' },
    { href: '#/qibla', icon: 'compass', title: 'القبلة', sub: 'بوصلة دقيقة' },
    { href: '#/hadith', icon: 'scroll', title: 'الأحاديث', sub: 'من الصحيحين' }
  ];

  var root = null, els = {}, current = null, lastMinute = -1;

  function build() {
    var home = document.getElementById('home');
    if (!home || document.getElementById('homeD')) return;
    var hadith = dailyHadith();
    root = document.createElement('div');
    root.id = 'homeD';
    root.className = 'hd-wrap';
    root.setAttribute('dir', 'rtl');
    root.innerHTML =
      '<header class="hd-topbar">' +
        '<a class="hd-brand" href="#/home" aria-label="أَثَر ATHAR">' + EMBLEM +
          '<span class="hd-brand-txt"><strong>أَثَر</strong>' +
          '<small class="hd-brand-en">ATHAR</small>' +
          '<small class="hd-brand-sub">منصة الذكر والعبادة</small></span></a>' +
        '<span class="hd-top-actions">' +
          '<a class="hd-icon-btn" href="#/search-all" aria-label="بحث">' + IC.search + '</a>' +
          '<a class="hd-icon-btn hd-bell" href="#/smart-notify" aria-label="التنبيهات">' + IC.bell +
            '<span class="hd-bell-dot" aria-hidden="true"></span></a>' +
        '</span>' +
      '</header>' +

      '<div class="hd-date-row">' +
        '<div class="hd-date-txt"><strong class="hd-weekday"></strong>' +
        '<small class="hd-hijri"></small></div>' +
        '<a class="hd-city-pill" href="#/prayer" aria-label="تغيير المدينة ومواقيت الصلاة">' +
          IC.pin + '<span class="hd-city"></span></a>' +
      '</div>' +

      '<p class="hd-basmala"><span>بسم الله الرحمن الرحيم</span></p>' +

      '<a class="hd-prayer-card" href="#/prayer" aria-label="مواقيت الصلاة">' +
        '<span class="hd-prayer-info">' +
          '<small class="hd-prayer-label">الصلاة القادمة</small>' +
          '<strong class="hd-prayer-name"></strong>' +
          '<small class="hd-prayer-meta"></small>' +
          '<span class="hd-remain-pill"><span>متبقّي</span>' +
            '<b class="hd-remain" dir="ltr">--:--:--</b></span>' +
        '</span>' +
        '<span class="hd-ring" aria-hidden="true">' +
          '<svg viewBox="0 0 120 120">' +
            '<circle class="hd-ring-track" cx="60" cy="60" r="52"/>' +
            '<circle class="hd-ring-arc" cx="60" cy="60" r="52"/>' +
          '</svg>' +
          '<span class="hd-ring-txt"><b class="hd-ring-h" dir="ltr">--</b>' +
          '<small>ساعة</small><b class="hd-ring-m" dir="ltr">--</b><small>دقيقة</small></span>' +
        '</span>' + MOSQUE +
      '</a>' +

      '<nav class="hd-strip" aria-label="مواقيت الصلاة اليوم">' +
        ORDER.map(function (k) {
          return '<a class="hd-strip-item" data-hd-prayer="' + k + '" href="#/prayer">' +
            IC[k] + '<span>' + NAMES[k] + '</span><b dir="ltr">—</b></a>';
        }).join('') +
      '</nav>' +

      '<div class="hd-section-head"><h2>المكتبة</h2>' +
        '<a class="hd-view-all" href="#/library">عرض الكل <span aria-hidden="true">←</span></a></div>' +

      '<nav class="hd-tiles" aria-label="المكتبة">' +
        TILES.map(function (t) {
          return '<a class="hd-tile" href="' + t.href + '">' +
            '<span class="hd-tile-ic">' + IC[t.icon] + '</span>' +
            '<span class="hd-tile-txt"><strong>' + t.title + '</strong>' +
            '<small>' + t.sub + '</small></span>' + IC.chev + '</a>';
        }).join('') +
      '</nav>' +

      '<div class="hd-bottom-row">' +
        '<a class="hd-articles" href="#/lessons">' +
          '<span class="hd-articles-txt"><strong>مقالات<br>وتأملات</strong>' +
          '<small>اقرأ المزيد <span aria-hidden="true">←</span></small></span></a>' +
        '<article class="hd-hadith">' +
          '<small class="hd-hadith-label">حديث اليوم</small>' +
          '<p class="hd-hadith-text">«' + esc(hadith.text) + '»</p>' +
          '<small class="hd-hadith-source">' + esc(hadith.source) + '</small>' +
          '<a class="hd-hadith-btn" href="#/hadith">اقرأ الآن</a>' +
        '</article>' +
      '</div>';

    home.insertBefore(root, home.firstChild);
    els = {
      weekday: root.querySelector('.hd-weekday'),
      hijri: root.querySelector('.hd-hijri'),
      city: root.querySelector('.hd-city'),
      label: root.querySelector('.hd-prayer-label'),
      name: root.querySelector('.hd-prayer-name'),
      meta: root.querySelector('.hd-prayer-meta'),
      remain: root.querySelector('.hd-remain'),
      ringH: root.querySelector('.hd-ring-h'),
      ringM: root.querySelector('.hd-ring-m'),
      arc: root.querySelector('.hd-ring-arc'),
      strip: {}
    };
    ORDER.forEach(function (k) {
      els.strip[k] = root.querySelector('[data-hd-prayer="' + k + '"]');
    });
  }

  var CIRC = 2 * Math.PI * 52;
  function paintCountdown() {
    if (!current || !current.next) return;
    var ms = Math.max(0, current.next.at - Date.now());
    var sec = Math.floor(ms / 1000);
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    els.remain.textContent = pad(h) + ':' + pad(m) + ':' + pad(s);
    els.ringH.textContent = pad(h);
    els.ringM.textContent = pad(m);
    var total = current.next.prevAt ? (current.next.at - current.next.prevAt) : 6 * 3600000;
    var done = total > 0 ? Math.max(0, Math.min(1, (total - ms) / total)) : 0;
    els.arc.style.strokeDasharray = CIRC.toFixed(1);
    els.arc.style.strokeDashoffset = (CIRC * (1 - done)).toFixed(1);
  }

  function render() {
    if (!root) build();
    if (!root) return;
    current = schedule(new Date());
    els.weekday.textContent = weekdayAr(current.place.tz);
    els.hijri.textContent = hijriAr(current.place.tz);
    els.city.textContent = current.place.name;
    ORDER.forEach(function (k) {
      var item = els.strip[k];
      item.querySelector('b').textContent = fmt24(current.times[k]);
      item.classList.toggle('is-next', !!(current.next && current.next.key === k));
    });
    if (!current.next) { /* polar / unavailable */
      els.label.textContent = 'مواقيت الصلاة';
      els.name.textContent = 'مواقيت الصلاة';
      els.meta.textContent = current.place.name;
      els.remain.textContent = '--:--:--';
      els.ringH.textContent = '--'; els.ringM.textContent = '--';
      return;
    }
    els.label.textContent = 'الصلاة القادمة' + (current.next.tomorrow ? ' · غدًا' : '');
    els.name.textContent = 'صلاة ' + NAMES[current.next.key];
    els.meta.textContent = fmt24(current.next.minutes) + ' • ' + current.place.name;
    paintCountdown();
  }

  function onHome() {
    return !location.hash || location.hash === '#' ||
      location.hash.indexOf('#/home') === 0;
  }
  function sync() {
    if (document.body) {
      document.body.classList.add('app-mode');
      document.body.classList.toggle('hd-on-home', onHome());
    }
    if (onHome()) render();
  }
  function tick() {
    if (!onHome() || document.hidden || !root) return;
    var minute = Math.floor(Date.now() / 60000);
    if (!current || !current.next || Date.now() >= current.next.at || minute !== lastMinute) {
      lastMinute = minute;
      render(); /* settings / day / next prayer may have changed */
      return;
    }
    paintCountdown();
  }

  function init() {
    build();
    sync();
    setInterval(tick, 1000);
    window.addEventListener('hashchange', sync);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) sync();
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
