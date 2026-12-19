/* ATHAR — Prayer Times module (مواقيت الصلاة)
   Self-contained: injects its own styles (pt- prefix), its own page section
   and a hub tile in the Worship hub. Load AFTER app.js.
   Times are calculated locally from the sun's position — no external API.
   Nothing leaves the device: settings (incl. geolocation) stay in localStorage. */
(function () {
  'use strict';

  /* ================= Calculation core (pure, unit-testable) ================= */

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

  /* Sun declination (deg) + equation of time (minutes) for a Julian day.
     Standard NOAA solar equations. */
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

  /* opts: {year, month, day, lat, lng, tzOffset (minutes east of UTC),
            method, madhab ('shafi'|'hanafi'), hijriMonth (1-12, optional)}
     Returns minutes-from-local-midnight (rounded) per event, or null where
     the sun never reaches that altitude (polar day/night). */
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
    /* Time the sun crosses `altitude` deg; morning=true before noon.
       Iterates twice so declination/EoT are evaluated near the event. */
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

    /* High latitudes: twilight may never end (e.g. London in June).
       Angle-based portion-of-night fallback, as in common prayer apps. */
    var highLat = false;
    if ((fajr === null || (method.ishaMinutes == null && isha === null))
        && sunrise !== null && sunset !== null) {
      highLat = true;
      var night = 1440 - (sunset - sunrise);
      if (fajr === null) fajr = sunrise - (method.fajr / 60) * night;
      if (method.ishaMinutes == null && isha === null) {
        isha = sunset + (method.isha / 60) * night;
      }
    }

    var maghrib = sunset;
    if (method.ishaMinutes != null && maghrib !== null) {
      var mins = (opts.hijriMonth === 9 && method.ishaMinutesRamadan)
        ? method.ishaMinutesRamadan : method.ishaMinutes;
      isha = maghrib + mins;
    }

    var out = {
      fajr: fajr, sunrise: sunrise, dhuhr: solarNoon(720),
      asr: asrTime(), maghrib: maghrib, isha: isha, highLatitude: highLat
    };
    var offsets = method.offsets || {};
    Object.keys(out).forEach(function (k) {
      if (typeof out[k] === 'number') {
        out[k] = Math.round(out[k] + (offsets[k] || 0));
      }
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

  /* Node unit-test hook (no DOM in Node). */
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { computePrayerTimes: computePrayerTimes, fmtMinutes: fmtMinutes, METHODS: METHODS };
  }
  if (typeof document === 'undefined') return;

  /* ================= Data & settings ================= */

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
  var METHOD_LABELS = {
    uae:       { ar: 'الإمارات / الخليج (18.2°)', en: 'UAE / Gulf (18.2°)' },
    mwl:       { ar: 'رابطة العالم الإسلامي',      en: 'Muslim World League' },
    egyptian:  { ar: 'الهيئة المصرية العامة للمساحة', en: 'Egyptian General Authority' },
    ummalqura: { ar: 'أم القرى (مكة)',            en: 'Umm al-Qura (Makkah)' },
    isna:      { ar: 'ISNA (أمريكا الشمالية)',     en: 'ISNA (North America)' },
    karachi:   { ar: 'جامعة العلوم الإسلامية، كراتشي', en: 'Univ. of Islamic Sciences, Karachi' }
  };
  var PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var FARD = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

  var T = {
    ar: {
      title: 'مواقيت الصلاة', sub: 'الصلاة على وقتها… أينما كنت.',
      tileSub: 'الصلاة القادمة والعدّ التنازلي',
      next: 'الصلاة القادمة', in: 'بعد', tomorrow: 'غدًا',
      fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
      sunriseNote: 'نهاية وقت الفجر',
      location: 'الموقع', useGeo: '📍 موقعي الحالي', geoBusy: 'جارٍ تحديد الموقع…',
      geoOk: 'تم استخدام موقعك (يبقى على جهازك فقط).',
      geoErr: 'تعذّر تحديد الموقع — اختر مدينة أو أدخل الإحداثيات يدويًا.',
      geoUnsupported: 'هذا المتصفح لا يدعم تحديد الموقع.',
      myLocation: 'موقعي الحالي', manual: 'إحداثيات يدوية',
      lat: 'خط العرض', lng: 'خط الطول', apply: 'تطبيق',
      manualErr: 'أدخل خط عرض بين ‎-90 و90 وخط طول بين ‎-180 و180.',
      deviceTz: 'تُحسب الأوقات بتوقيت جهازك لهذا الموقع.',
      method: 'طريقة الحساب', madhab: 'العصر', shafi: 'الشافعي (المثل الأول)',
      hanafi: 'الحنفي (المثلان)', settings: 'الموقع والإعدادات',
      remind: 'تنبيه قبل الأذان', remindOn: 'تفعيل التنبيه', remindOff: 'إيقاف التنبيه',
      remindMins: 'قبل الصلاة بـ', minutes: 'دقيقة',
      remindExplain: 'يحتاج إذن الإشعارات، ويعمل فقط ما دامت صفحة أَثَر مفتوحة أو مثبّتة كتطبيق (PWA) على جهازك — ليس إشعارًا يصلك والمتصفح مغلق تمامًا.',
      remindDenied: 'الإشعارات محظورة لهذا الموقع من إعدادات المتصفح.',
      remindUnsupported: 'هذا المتصفح لا يدعم الإشعارات.',
      remindBody: function (p, m) { return 'بعد ' + m + ' دقيقة: ' + p; },
      note: 'تُحسب المواقيت فلكيًا على جهازك دون أي خدمة خارجية، وقد تختلف دقيقة عن التوقيت الرسمي لمسجدك — عند الاختلاف قدّم الأذان المحلي. والتاريخ الهجري تقويميّ وقد يختلف بيوم عن رؤية الهلال.',
      highLat: 'في خطوط العرض العالية قد لا يغيب الشفق صيفًا؛ هنا قُدّر الفجر والعشاء بنسبة من الليل.',
      polar: 'الشمس لا تشرق أو لا تغرب اليوم في هذا الموقع، فبعض المواقيت غير متاحة.',
      hour: 'س', minute: 'د', second: 'ث'
    },
    en: {
      title: 'Prayer Times', sub: 'Prayer on time, wherever you are.',
      tileSub: 'Next prayer & live countdown',
      next: 'Next prayer', in: 'in', tomorrow: 'tomorrow',
      fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha',
      sunriseNote: 'End of Fajr time',
      location: 'Location', useGeo: '📍 Use my location', geoBusy: 'Locating…',
      geoOk: 'Using your location (it stays on your device only).',
      geoErr: 'Could not get your location — pick a city or enter coordinates manually.',
      geoUnsupported: 'This browser does not support geolocation.',
      myLocation: 'My location', manual: 'Manual coordinates',
      lat: 'Latitude', lng: 'Longitude', apply: 'Apply',
      manualErr: 'Enter a latitude between -90 and 90 and a longitude between -180 and 180.',
      deviceTz: 'Times for this location use your device timezone.',
      method: 'Calculation method', madhab: 'Asr', shafi: "Shafi'i (first shadow)",
      hanafi: 'Hanafi (double shadow)', settings: 'Location & settings',
      remind: 'Pre-adhan reminder', remindOn: 'Enable reminder', remindOff: 'Turn reminder off',
      remindMins: 'Minutes before prayer', minutes: 'min',
      remindExplain: 'Needs notification permission, and only works while the ATHAR page is open or installed as a PWA on your device — it is not a push notification that arrives with the browser fully closed.',
      remindDenied: 'Notifications are blocked for this site in your browser settings.',
      remindUnsupported: 'This browser does not support notifications.',
      remindBody: function (p, m) { return p + ' in ' + m + ' minutes'; },
      note: 'Times are calculated astronomically on your device with no external service, and may differ by a minute from your mosque\u2019s official timetable — when they differ, follow the local adhan. The Hijri date is calendrical and may differ by a day from moon sighting.',
      highLat: 'At high latitudes twilight may not end in summer; Fajr and Isha here are estimated as a portion of the night.',
      polar: 'The sun does not rise or set today at this location, so some times are unavailable.',
      hour: 'h', minute: 'm', second: 's'
    }
  };

  var SETTINGS_KEY = 'athar-prayer-settings';
  var settings = { cityId: 'dubai', lat: null, lng: null, method: 'uae',
                   madhab: 'shafi', remind: false, remindMin: 10 };
  try {
    var saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      Object.keys(settings).forEach(function (k) {
        if (saved[k] !== undefined) settings[k] = saved[k];
      });
    }
  } catch (e) {}
  if (!METHODS[settings.method]) settings.method = 'uae';
  if (settings.madhab !== 'hanafi') settings.madhab = 'shafi';
  if ([5, 10, 15, 30].indexOf(settings.remindMin) < 0) settings.remindMin = 10;

  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
  }
  function lang() {
    try { return localStorage.getItem('athar-lang') === 'en' ? 'en' : 'ar'; }
    catch (e) { return 'ar'; }
  }
  function deviceTz() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dubai'; }
    catch (e) { return 'Asia/Dubai'; }
  }
  function place() {
    var city = null;
    CITIES.forEach(function (c) { if (c.id === settings.cityId) city = c; });
    if (city) return { lat: city.lat, lng: city.lng, tz: city.tz, city: city, custom: false };
    return { lat: settings.lat, lng: settings.lng, tz: deviceTz(), city: null, custom: true };
  }

  /* ---- timezone helpers (Intl only, DST-aware) ---- */
  function tzOffsetMinutes(tz, year, month, day) {
    try {
      var utcNoon = Date.UTC(year, month - 1, day, 12, 0, 0);
      var parts = {};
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
  function dateInTz(tz, when) {
    try {
      var parts = {};
      new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric',
        month: '2-digit', day: '2-digit' }).formatToParts(when || new Date())
        .forEach(function (p) { parts[p.type] = p.value; });
      return { year: +parts.year, month: +parts.month, day: +parts.day };
    } catch (e) {
      var d = when || new Date();
      return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
    }
  }
  function hijriMonth(tz, when) {
    try {
      var parts = {};
      new Intl.DateTimeFormat('en-u-ca-islamic', { timeZone: tz, month: 'numeric' })
        .formatToParts(when).forEach(function (p) { parts[p.type] = p.value; });
      return parseInt(parts.month, 10) || null;
    } catch (e) { return null; }
  }
  /* Epoch ms for a local-minutes time on a given date in tz. */
  function epochFor(tz, date, minutes) {
    return Date.UTC(date.year, date.month - 1, date.day) + minutes * 60000
         - tzOffsetMinutes(tz, date.year, date.month, date.day) * 60000;
  }

  /* Today's (in the place's timezone) times + next fard prayer. */
  function schedule(now) {
    var p = place();
    var today = dateInTz(p.tz, now);
    function timesFor(date) {
      return computePrayerTimes({
        year: date.year, month: date.month, day: date.day,
        lat: p.lat, lng: p.lng,
        tzOffset: tzOffsetMinutes(p.tz, date.year, date.month, date.day),
        method: settings.method, madhab: settings.madhab,
        hijriMonth: hijriMonth(p.tz, new Date(epochFor(p.tz, date, 720)))
      });
    }
    var times = timesFor(today);
    var next = null;
    FARD.forEach(function (k) {
      if (next || times[k] === null) return;
      var at = epochFor(p.tz, today, times[k]);
      if (at > now.getTime()) next = { key: k, at: at, minutes: times[k], tomorrow: false };
    });
    if (!next) {
      var tmr = new Date(Date.UTC(today.year, today.month - 1, today.day + 1));
      var tDate = { year: tmr.getUTCFullYear(), month: tmr.getUTCMonth() + 1, day: tmr.getUTCDate() };
      var tTimes = timesFor(tDate);
      if (tTimes.fajr !== null) {
        next = { key: 'fajr', at: epochFor(p.tz, tDate, tTimes.fajr),
                 minutes: tTimes.fajr, tomorrow: true };
      }
    }
    return { place: p, today: today, times: times, next: next };
  }

  /* ================= Styles ================= */
  var css = [
    '.pt-wrap{max-width:640px;margin:0 auto;padding:4px 2px 24px}',
    '.pt-hero{background:linear-gradient(160deg,#065F46,#052E2B);color:#F7EED8;border:1px solid #C79A3B66;border-radius:20px;padding:20px 18px;text-align:center;box-shadow:0 12px 32px #052E2B33}',
    '.pt-hero .pt-next-label{font-size:13px;letter-spacing:1px;color:#D9B45C;font-weight:700}',
    '.pt-hero .pt-next-name{font-family:Amiri,serif;font-size:40px;line-height:1.25;font-weight:700}',
    '.pt-hero .pt-next-time{font-size:20px;font-weight:700;direction:ltr;unicode-bidi:embed}',
    '.pt-count{font-size:30px;font-weight:800;color:#D9B45C;direction:ltr;unicode-bidi:embed;font-variant-numeric:tabular-nums;margin-top:4px}',
    '.pt-dates{text-align:center;margin:14px 0 4px}',
    '.pt-hijri{font-family:Amiri,serif;font-size:21px;font-weight:700;color:#065F46}',
    '.pt-greg{font-size:13px;opacity:.75}',
    '.pt-place{text-align:center;font-size:14px;font-weight:700;color:#7A5A12;margin-bottom:10px}',
    '.pt-list{list-style:none;margin:10px 0;padding:0;border:1px solid #C79A3B55;border-radius:16px;overflow:hidden;background:#FFF9EA}',
    '.pt-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px;border-bottom:1px solid #6B3F2414}',
    '.pt-row:last-child{border-bottom:none}',
    '.pt-row .pt-name{font-family:Amiri,serif;font-size:19px;font-weight:700}',
    '.pt-row .pt-sub{display:block;font-family:Tajawal,sans-serif;font-size:11px;font-weight:400;opacity:.65}',
    '.pt-row .pt-time{font-size:17px;font-weight:800;direction:ltr;unicode-bidi:embed;font-variant-numeric:tabular-nums}',
    '.pt-row.pt-is-next{background:linear-gradient(90deg,#065F4614,#C79A3B26);box-shadow:inset 3px 0 0 #C79A3B}',
    '[dir="rtl"] .pt-row.pt-is-next{box-shadow:inset -3px 0 0 #C79A3B}',
    '.pt-row.pt-passed{opacity:.45}',
    '.pt-card{border:1px solid #C79A3B55;border-radius:16px;background:#FFF9EA;padding:14px 16px;margin:12px 0}',
    '.pt-card summary{cursor:pointer;font-weight:800;color:#065F46;font-size:16px}',
    '.pt-field{margin:12px 0}',
    '.pt-field label{display:block;font-size:13px;font-weight:700;margin-bottom:5px;color:#7A5A12}',
    '.pt-field select,.pt-field input{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #C79A3B88;border-radius:10px;background:#fff;font:inherit;font-size:15px;color:#26362F}',
    '.pt-2col{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '.pt-btn{display:inline-block;border:1px solid #C79A3B;background:linear-gradient(135deg,#C79A3B,#D9B45C);color:#2E1F0E;font:inherit;font-weight:800;border-radius:999px;padding:10px 20px;cursor:pointer}',
    '.pt-btn.pt-btn-ghost{background:#FFF9EA;color:#065F46}',
    '.pt-btn:disabled{opacity:.55;cursor:default}',
    '.pt-msg{min-height:20px;font-size:13px;font-weight:700;color:#065F46;margin-top:8px}',
    '.pt-note{font-size:12.5px;line-height:1.8;opacity:.8;margin:12px 2px}',
    '.pt-tile .home-tile-ic{color:#065F46}',
    '@media(max-width:420px){.pt-hero .pt-next-name{font-size:34px}.pt-count{font-size:26px}}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'pt-style';
  style.textContent = css;
  document.head.appendChild(style);

  /* ================= DOM: section + hub tile ================= */
  var section = document.createElement('section');
  section.className = 'section page';
  section.setAttribute('data-page', 'prayer');
  section.id = 'prayer';
  var main = document.querySelector('main');
  if (main) main.appendChild(section);

  var tile = null;
  var hubTiles = document.querySelector('#worship .hub-tiles');
  if (hubTiles) {
    tile = document.createElement('a');
    tile.className = 'home-tile pt-tile';
    tile.href = '#/prayer';
    hubTiles.insertBefore(tile, hubTiles.firstChild);
  }
  function renderTile() {
    if (!tile) return;
    var t = T[lang()];
    tile.innerHTML = '<span class="home-tile-ic" aria-hidden="true">'
      + '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5z"/><path d="M17.5 3.5v3M16 5h3"/></svg></span>'
      + '<strong></strong><small></small>';
    tile.querySelector('strong').textContent = t.title;
    tile.querySelector('small').textContent = t.tileSub;
  }

  /* ================= Rendering ================= */
  var tickTimer = null, remindTimer = null, currentNextAt = null, statusMsg = '';

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function countdownText(ms, t) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    return h + ':' + pad(m) + ':' + pad(sec);
  }

  function render() {
    var lg = lang(), t = T[lg], now = new Date();
    var sch = schedule(now), p = sch.place, times = sch.times, next = sch.next;
    currentNextAt = next ? next.at : null;

    var hijri = '', greg = '';
    try {
      hijri = new Intl.DateTimeFormat(lg === 'en' ? 'en-u-ca-islamic' : 'ar-SA-u-ca-islamic',
        { timeZone: p.tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);
    } catch (e) {}
    try {
      greg = new Intl.DateTimeFormat(lg === 'en' ? 'en-GB' : 'ar-EG',
        { timeZone: p.tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);
    } catch (e) {}

    var placeName = p.city ? p.city[lg]
      : (settings.cityId === 'geo' ? t.myLocation : t.manual)
        + ' (' + (+p.lat).toFixed(3) + '°, ' + (+p.lng).toFixed(3) + '°)';

    var rows = PRAYERS.map(function (k) {
      var mins = times[k];
      var passed = mins !== null && epochFor(p.tz, sch.today, mins) <= now.getTime()
                   && !(next && !next.tomorrow && next.key === k);
      var isNext = next && !next.tomorrow && next.key === k;
      return '<li class="pt-row' + (isNext ? ' pt-is-next' : '') + (passed ? ' pt-passed' : '') + '">'
        + '<span class="pt-name">' + esc(t[k])
        + (k === 'sunrise' ? '<span class="pt-sub">' + esc(t.sunriseNote) + '</span>' : '')
        + '</span><span class="pt-time">' + esc(fmtMinutes(mins, lg)) + '</span></li>';
    }).join('');

    var cityOptions = CITIES.map(function (c) {
      return '<option value="' + c.id + '"' + (settings.cityId === c.id ? ' selected' : '')
        + '>' + esc(c[lg]) + '</option>';
    }).join('')
      + (settings.cityId === 'geo'
          ? '<option value="geo" selected>' + esc(t.myLocation) + '</option>' : '')
      + '<option value="manual"' + (settings.cityId === 'manual' ? ' selected' : '')
      + '>' + esc(t.manual) + '</option>';

    var methodOptions = Object.keys(METHOD_LABELS).map(function (id) {
      return '<option value="' + id + '"' + (settings.method === id ? ' selected' : '')
        + '>' + esc(METHOD_LABELS[id][lg]) + '</option>';
    }).join('');

    var remindOptions = [5, 10, 15, 30].map(function (m) {
      return '<option value="' + m + '"' + (settings.remindMin === m ? ' selected' : '')
        + '>' + m + ' ' + esc(t.minutes) + '</option>';
    }).join('');

    var polar = times.sunrise === null || times.maghrib === null;

    section.innerHTML =
      '<div class="pt-wrap">'
      + '<h2>' + esc(t.title) + '</h2>'
      + '<p class="sub">' + esc(t.sub) + '</p>'
      + '<div class="pt-hero">'
      +   '<div class="pt-next-label">' + esc(t.next) + (next && next.tomorrow ? ' · ' + esc(t.tomorrow) : '') + '</div>'
      +   '<div class="pt-next-name">' + (next ? esc(t[next.key]) : '—') + '</div>'
      +   '<div class="pt-next-time">' + (next ? esc(fmtMinutes(next.minutes, lg)) : '') + '</div>'
      +   '<div class="pt-count" id="pt-count">'
      +     (next ? esc(t.in) + ' ' + countdownText(next.at - now.getTime(), t) : '') + '</div>'
      + '</div>'
      + '<div class="pt-dates"><div class="pt-hijri">' + esc(hijri) + '</div>'
      + '<div class="pt-greg">' + esc(greg) + '</div></div>'
      + '<div class="pt-place">' + esc(placeName) + '</div>'
      + '<ul class="pt-list">' + rows + '</ul>'
      + (polar ? '<p class="pt-note">' + esc(t.polar) + '</p>' : '')
      + (times.highLatitude ? '<p class="pt-note">' + esc(t.highLat) + '</p>' : '')

      + '<details class="pt-card" id="pt-settings"><summary>' + esc(t.settings) + '</summary>'
      +   '<div class="pt-field"><button type="button" class="pt-btn pt-btn-ghost" id="pt-geo">'
      +     esc(t.useGeo) + '</button></div>'
      +   '<div class="pt-field"><label for="pt-city">' + esc(t.location) + '</label>'
      +     '<select id="pt-city">' + cityOptions + '</select></div>'
      +   '<div class="pt-2col">'
      +     '<div class="pt-field"><label for="pt-lat">' + esc(t.lat) + '</label>'
      +       '<input id="pt-lat" type="number" step="any" min="-90" max="90" inputmode="decimal" value="'
      +       (settings.lat === null ? '' : esc(settings.lat)) + '"></div>'
      +     '<div class="pt-field"><label for="pt-lng">' + esc(t.lng) + '</label>'
      +       '<input id="pt-lng" type="number" step="any" min="-180" max="180" inputmode="decimal" value="'
      +       (settings.lng === null ? '' : esc(settings.lng)) + '"></div>'
      +   '</div>'
      +   '<button type="button" class="pt-btn pt-btn-ghost" id="pt-manual-apply">' + esc(t.apply) + '</button>'
      +   (p.custom ? '<p class="pt-note">' + esc(t.deviceTz) + '</p>' : '')
      +   '<div class="pt-field"><label for="pt-method">' + esc(t.method) + '</label>'
      +     '<select id="pt-method">' + methodOptions + '</select></div>'
      +   '<div class="pt-field"><label for="pt-madhab">' + esc(t.madhab) + '</label>'
      +     '<select id="pt-madhab">'
      +       '<option value="shafi"' + (settings.madhab === 'shafi' ? ' selected' : '') + '>' + esc(t.shafi) + '</option>'
      +       '<option value="hanafi"' + (settings.madhab === 'hanafi' ? ' selected' : '') + '>' + esc(t.hanafi) + '</option>'
      +     '</select></div>'
      +   '<div class="pt-msg" id="pt-msg" role="status">' + esc(statusMsg) + '</div>'
      + '</details>'

      + '<div class="pt-card">'
      +   '<div class="pt-field" style="margin-top:0"><label for="pt-remind-min">' + esc(t.remind)
      +     ' — ' + esc(t.remindMins) + '</label>'
      +     '<select id="pt-remind-min">' + remindOptions + '</select></div>'
      +   '<button type="button" class="pt-btn" id="pt-remind-btn">'
      +     esc(settings.remind ? t.remindOff : t.remindOn) + '</button>'
      +   '<p class="pt-note">' + esc(t.remindExplain) + '</p>'
      + '</div>'

      + '<p class="pt-note">' + esc(t.note) + '</p>'
      + '</div>';

    bindControls(t);
    startTick(t);
    scheduleReminder();
  }

  function setMsg(msg) {
    statusMsg = msg;
    var el = document.getElementById('pt-msg');
    if (el) el.textContent = msg;
  }

  function bindControls(t) {
    var citySel = document.getElementById('pt-city');
    if (citySel) citySel.addEventListener('change', function () {
      if (citySel.value === 'manual') {
        var d = document.getElementById('pt-settings');
        if (d) d.open = true;
        var latEl = document.getElementById('pt-lat');
        if (latEl) latEl.focus();
        return; /* applied via the Apply button, once coordinates are valid */
      }
      if (citySel.value === 'geo') return;
      settings.cityId = citySel.value;
      statusMsg = '';
      saveSettings(); render();
    });

    var geoBtn = document.getElementById('pt-geo');
    if (geoBtn) geoBtn.addEventListener('click', function () {
      if (!navigator.geolocation) { setMsg(t.geoUnsupported); return; }
      geoBtn.disabled = true;
      setMsg(t.geoBusy);
      navigator.geolocation.getCurrentPosition(function (pos) {
        settings.cityId = 'geo';
        settings.lat = Math.round(pos.coords.latitude * 10000) / 10000;
        settings.lng = Math.round(pos.coords.longitude * 10000) / 10000;
        statusMsg = t.geoOk;
        saveSettings(); render();
        var d = document.getElementById('pt-settings');
        if (d) d.open = true;
      }, function () {
        geoBtn.disabled = false;
        setMsg(t.geoErr);
      }, { timeout: 10000, maximumAge: 300000 });
    });

    var applyBtn = document.getElementById('pt-manual-apply');
    if (applyBtn) applyBtn.addEventListener('click', function () {
      var lat = parseFloat(document.getElementById('pt-lat').value);
      var lng = parseFloat(document.getElementById('pt-lng').value);
      if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        setMsg(t.manualErr);
        return;
      }
      settings.cityId = 'manual';
      settings.lat = lat; settings.lng = lng;
      statusMsg = '';
      saveSettings(); render();
      var d = document.getElementById('pt-settings');
      if (d) d.open = true;
    });

    var methodSel = document.getElementById('pt-method');
    if (methodSel) methodSel.addEventListener('change', function () {
      settings.method = methodSel.value;
      saveSettings(); render();
      var d = document.getElementById('pt-settings');
      if (d) d.open = true;
    });

    var madhabSel = document.getElementById('pt-madhab');
    if (madhabSel) madhabSel.addEventListener('change', function () {
      settings.madhab = madhabSel.value;
      saveSettings(); render();
      var d = document.getElementById('pt-settings');
      if (d) d.open = true;
    });

    var remindMinSel = document.getElementById('pt-remind-min');
    if (remindMinSel) remindMinSel.addEventListener('change', function () {
      settings.remindMin = parseInt(remindMinSel.value, 10);
      saveSettings(); scheduleReminder();
    });

    var remindBtn = document.getElementById('pt-remind-btn');
    if (remindBtn) remindBtn.addEventListener('click', function () {
      if (settings.remind) {
        settings.remind = false;
        saveSettings(); render();
        return;
      }
      if (!('Notification' in window)) { setMsg(t.remindUnsupported); return; }
      Notification.requestPermission().then(function (perm) {
        if (perm === 'granted') {
          settings.remind = true;
          saveSettings(); render();
        } else {
          setMsg(t.remindDenied);
          var d = document.getElementById('pt-settings');
          if (d) d.open = true;
        }
      }).catch(function () { setMsg(t.remindDenied); });
    });
  }

  /* Live countdown; full re-render only when the next prayer changes. */
  function startTick(t) {
    if (tickTimer) clearInterval(tickTimer);
    tickTimer = setInterval(function () {
      if (!section.classList.contains('active')) return;
      var now = Date.now();
      if (currentNextAt === null || now >= currentNextAt) { render(); return; }
      var el = document.getElementById('pt-count');
      if (el) el.textContent = t.in + ' ' + countdownText(currentNextAt - now, t);
    }, 1000);
  }

  /* Pre-adhan reminder: a plain timer while this page/PWA is alive.
     Deliberately NOT presented as push — with the browser closed it
     will not fire, and the UI says so. */
  function scheduleReminder() {
    if (remindTimer) { clearTimeout(remindTimer); remindTimer = null; }
    if (!settings.remind || !('Notification' in window)
        || Notification.permission !== 'granted') return;
    var sch = schedule(new Date());
    if (!sch.next) return;
    var t = T[lang()];
    var fireAt = sch.next.at - settings.remindMin * 60000;
    var delay = fireAt - Date.now();
    if (delay <= 0) {
      /* Already inside the reminder window: wait for the prayer, then
         schedule the following one instead of firing late. */
      delay = sch.next.at - Date.now() + 1000;
      if (delay > 0) remindTimer = setTimeout(scheduleReminder, delay);
      return;
    }
    var key = sch.next.key, mins = settings.remindMin;
    remindTimer = setTimeout(function () {
      var title = T[lang()].title;
      var body = T[lang()].remindBody(T[lang()][key], mins);
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller
            && navigator.serviceWorker.ready) {
          navigator.serviceWorker.ready.then(function (reg) {
            reg.showNotification(title, { body: body, tag: 'athar-prayer' });
          }).catch(function () { new Notification(title, { body: body }); });
        } else {
          new Notification(title, { body: body });
        }
      } catch (e) {}
      /* Re-arm for the following prayer. */
      setTimeout(scheduleReminder, (sch.next.at - Date.now()) + 1000);
    }, delay);
  }

  /* ================= Routing (registered after app.js) ================= */
  function onRoute() {
    renderTile();
    if (location.hash.indexOf('#/prayer') === 0) {
      document.querySelectorAll('[data-page]').forEach(function (el) {
        el.classList.remove('active');
      });
      section.classList.add('active');
      render();
      window.scrollTo(0, 0);
    }
  }
  window.addEventListener('hashchange', onRoute);
  /* Language toggle re-renders the app (and would bounce #/prayer to home);
     re-assert our page afterwards. Listener registered after app.js's. */
  var langBtn = document.getElementById('langBtn');
  if (langBtn) langBtn.addEventListener('click', function () {
    renderTile();
    if (location.hash.indexOf('#/prayer') === 0) onRoute();
  });

  renderTile();
  scheduleReminder();
  if (location.hash.indexOf('#/prayer') === 0) onRoute();
})();
