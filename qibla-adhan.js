/* ATHAR — Qibla compass/camera + Adhan sound & pre-prayer alert
   (القبلة والأذان) — level-2 features 1+2. Self-contained, Arabic RTL.
   Load AFTER app.js / prayer.js / notify.js (e.g. after ramadan.js).

   1) Qibla: great-circle bearing + distance to the Kaaba from the
      coordinates already stored by prayer.js ('athar-prayer-settings':
      city / GPS / manual), or a fresh GPS fix (written back to the same
      key so prayer times follow). DeviceOrientation compass
      (webkitCompassHeading on iOS + DeviceOrientationEvent
      .requestPermission()), camera overlay mode (getUserMedia, rear
      camera) with a rotating qibla arrow, and graceful fallbacks:
      no sensor / denied permission -> static dial + manual heading
      slider; no camera -> compass stays usable.
   2) Adhan sound choice + pre-prayer alert:
      - Sounds are streamed from the AlAdhan CDN (Islamic Network):
        https://cdn.aladhan.com/audio/adhans/a{9,1,2,3,4}.mp3
        Verified live 2026-12-19 with curl -I: HTTP 200,
        Content-Type audio/mpeg, cache-control max-age=6048000.
        a9 is the default on https://aladhan.com/play. The source does
        not name the muezzins in the file names, so the options are
        numbered honestly instead of inventing an attribution.
        A generated gentle WebAudio tone and "off" are also offered.
      - Preferences live in localStorage 'athar-adhan-prefs':
        { enabled, soundId, soundUrl, preAlertMin (0|5|10|15),
          volume, lastFired, updatedAt }
        notify.js does not read this yet; it is stored so a future
        notify.js / native build can schedule pre-alerts and use the
        chosen sound. Until then this module itself, while the page
        is open, plays the adhan at prayer time and shows/plays the
        pre-alert. Prayer times use the same local calculation core
        as prayer.js/notify.js (copied; keep in sync) and the same
        'athar-prayer-settings'.
      - Honest limit (also stated in the UI): a web page cannot play
        a full adhan in the background on iOS. Local-notification
        sounds there must be short (<=30s) files bundled inside the
        native app; notify.js currently uses the system default
        sound. Background adhan audio is therefore NOT claimed. */
(function () {
  'use strict';

  /* ================= Pure core (unit-testable) ================= */
  var KAABA = { lat: 21.422487, lng: 39.826206 };
  function rad(d) { return d * Math.PI / 180; }
  function deg(r) { return r * 180 / Math.PI; }
  function norm360(d) { return ((d % 360) + 360) % 360; }
  /* Signed smallest difference a-b in (-180, 180]. */
  function angleDiff(a, b) { return ((a - b + 540) % 360) - 180; }

  /* Initial great-circle bearing from (lat,lng) to the Kaaba, degrees
     clockwise from true north. */
  function qiblaBearing(lat, lng) {
    var dLng = rad(KAABA.lng - lng);
    var y = Math.sin(dLng);
    var x = Math.cos(rad(lat)) * Math.tan(rad(KAABA.lat))
          - Math.sin(rad(lat)) * Math.cos(dLng);
    return norm360(deg(Math.atan2(y, x)));
  }
  function distanceKm(lat, lng) {
    var dLat = rad(KAABA.lat - lat), dLng = rad(KAABA.lng - lng);
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
      + Math.cos(rad(lat)) * Math.cos(rad(KAABA.lat))
      * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { qiblaBearing: qiblaBearing, distanceKm: distanceKm,
                       norm360: norm360, angleDiff: angleDiff, KAABA: KAABA };
  }
  if (typeof document === 'undefined') return;
  if (window.__atharQiblaAdhan) return;
  window.__atharQiblaAdhan = true;

  /* ============ Prayer calculation (mirrors prayer.js/notify.js) ============ */
  var METHODS = {
    uae:       { fajr: 18.2, isha: 18.2, offsets: { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 } },
    mwl:       { fajr: 18,   isha: 17 },
    egyptian:  { fajr: 19.5, isha: 17.5 },
    ummalqura: { fajr: 18.5, ishaMinutes: 90, ishaMinutesRamadan: 120 },
    isna:      { fajr: 15,   isha: 15 },
    karachi:   { fajr: 18,   isha: 18 }
  };
  var CITIES = [
    { id: 'dubai',   ar: 'دبي',            lat: 25.2048, lng: 55.2708,  tz: 'Asia/Dubai' },
    { id: 'abudhabi',ar: 'أبوظبي',         lat: 24.4539, lng: 54.3773,  tz: 'Asia/Dubai' },
    { id: 'sharjah', ar: 'الشارقة',        lat: 25.3463, lng: 55.4209,  tz: 'Asia/Dubai' },
    { id: 'alain',   ar: 'العين',          lat: 24.2075, lng: 55.7447,  tz: 'Asia/Dubai' },
    { id: 'makkah',  ar: 'مكة المكرمة',    lat: 21.3891, lng: 39.8579,  tz: 'Asia/Riyadh' },
    { id: 'madinah', ar: 'المدينة المنورة',lat: 24.5247, lng: 39.5692,  tz: 'Asia/Riyadh' },
    { id: 'cairo',   ar: 'القاهرة',        lat: 30.0444, lng: 31.2357,  tz: 'Africa/Cairo' },
    { id: 'amman',   ar: 'عمّان',          lat: 31.9454, lng: 35.9284,  tz: 'Asia/Amman' },
    { id: 'riyadh',  ar: 'الرياض',         lat: 24.7136, lng: 46.6753,  tz: 'Asia/Riyadh' },
    { id: 'istanbul',ar: 'إسطنبول',        lat: 41.0082, lng: 28.9784,  tz: 'Europe/Istanbul' },
    { id: 'kl',      ar: 'كوالالمبور',     lat: 3.1390,  lng: 101.6869, tz: 'Asia/Kuala_Lumpur' },
    { id: 'london',  ar: 'لندن',           lat: 51.5074, lng: -0.1278,  tz: 'Europe/London' }
  ];
  var FARD = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var PRAYER_AR = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };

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
  function computePrayerTimes(opts) {
    var method = METHODS[opts.method] || METHODS.uae;
    var lat = opts.lat, lng = opts.lng, tz = opts.tzOffset;
    var dayStartJD = Date.UTC(opts.year, opts.month - 1, opts.day) / 86400000 + 2440587.5;
    function sunAt(m) { return sunPosition(dayStartJD + (m - tz) / 1440); }
    function solarNoon(m) { return 720 - 4 * lng - sunAt(m).eqTime + tz; }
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
      var factor = opts.madhab === 'hanafi' ? 2 : 1, t = 900;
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
    if ((fajr === null || (method.ishaMinutes == null && isha === null))
        && sunrise !== null && sunset !== null) {
      var night = 1440 - (sunset - sunrise);
      if (fajr === null) fajr = sunrise - (method.fajr / 60) * night;
      if (method.ishaMinutes == null && isha === null) isha = sunset + (method.isha / 60) * night;
    }
    var maghrib = sunset;
    if (method.ishaMinutes != null && maghrib !== null) {
      var mins = (opts.hijriMonth === 9 && method.ishaMinutesRamadan)
        ? method.ishaMinutesRamadan : method.ishaMinutes;
      isha = maghrib + mins;
    }
    var out = { fajr: fajr, sunrise: sunrise, dhuhr: solarNoon(720),
                asr: asrTime(), maghrib: maghrib, isha: isha };
    var offsets = method.offsets || {};
    Object.keys(out).forEach(function (k) {
      if (typeof out[k] === 'number') out[k] = Math.round(out[k] + (offsets[k] || 0));
    });
    return out;
  }

  /* ================= Settings & prefs ================= */
  var SETTINGS_KEY = 'athar-prayer-settings';
  var PREFS_KEY = 'athar-adhan-prefs';

  var SOUNDS = [
    { id: 'a9',   label: 'أذان ١ — AlAdhan (الافتراضي عندهم)', url: 'https://cdn.aladhan.com/audio/adhans/a9.mp3' },
    { id: 'a1',   label: 'أذان ٢ — AlAdhan', url: 'https://cdn.aladhan.com/audio/adhans/a1.mp3' },
    { id: 'a2',   label: 'أذان ٣ — AlAdhan', url: 'https://cdn.aladhan.com/audio/adhans/a2.mp3' },
    { id: 'a3',   label: 'أذان ٤ — AlAdhan', url: 'https://cdn.aladhan.com/audio/adhans/a3.mp3' },
    { id: 'a4',   label: 'أذان ٥ — AlAdhan', url: 'https://cdn.aladhan.com/audio/adhans/a4.mp3' },
    { id: 'tone', label: 'نغمة هادئة (تُولَّد على جهازك، بلا إنترنت)', url: null },
    { id: 'off',  label: 'بلا صوت (تنبيه مرئي فقط)', url: null }
  ];
  function soundById(id) {
    for (var i = 0; i < SOUNDS.length; i++) if (SOUNDS[i].id === id) return SOUNDS[i];
    return SOUNDS[0];
  }

  function lsGet(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function prayerSettings() {
    var s = { cityId: 'dubai', lat: null, lng: null, method: 'uae', madhab: 'shafi' };
    var saved = lsGet(SETTINGS_KEY);
    if (saved && typeof saved === 'object') {
      Object.keys(s).forEach(function (k) { if (saved[k] !== undefined) s[k] = saved[k]; });
    }
    if (!METHODS[s.method]) s.method = 'uae';
    if (s.madhab !== 'hanafi') s.madhab = 'shafi';
    return s;
  }
  /* Current place: stored city / GPS / manual coords, else Dubai default
     (same fallback as prayer.js/notify.js). */
  function place() {
    var s = prayerSettings(), city = null;
    CITIES.forEach(function (c) { if (c.id === s.cityId) city = c; });
    if (city) return { lat: city.lat, lng: city.lng, tz: city.tz, label: city.ar, source: 'city' };
    if (typeof s.lat === 'number' && typeof s.lng === 'number'
        && isFinite(s.lat) && isFinite(s.lng)) {
      return { lat: s.lat, lng: s.lng, tz: deviceTz(),
               label: s.cityId === 'geo' ? 'موقعي الحالي' : 'إحداثيات يدوية',
               source: s.cityId === 'geo' ? 'geo' : 'manual' };
    }
    var d = CITIES[0];
    return { lat: d.lat, lng: d.lng, tz: d.tz, label: d.ar, source: 'city' };
  }
  function deviceTz() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dubai'; }
    catch (e) { return 'Asia/Dubai'; }
  }

  /* Defaults are opt-in: nothing sounds or banners until the user enables
     the adhan or picks a pre-alert time in the panel. */
  var prefs = { enabled: false, soundId: 'a9', preAlertMin: 0, volume: 0.9, lastFired: {} };
  (function loadPrefs() {
    var saved = lsGet(PREFS_KEY);
    if (saved && typeof saved === 'object') {
      if (typeof saved.enabled === 'boolean') prefs.enabled = saved.enabled;
      if (saved.soundId) prefs.soundId = soundById(saved.soundId).id;
      if ([0, 5, 10, 15].indexOf(saved.preAlertMin) >= 0) prefs.preAlertMin = saved.preAlertMin;
      if (typeof saved.volume === 'number') prefs.volume = Math.min(1, Math.max(0, saved.volume));
      if (saved.lastFired && typeof saved.lastFired === 'object') prefs.lastFired = saved.lastFired;
    }
  })();
  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({
        enabled: prefs.enabled,
        soundId: prefs.soundId,
        soundUrl: soundById(prefs.soundId).url, /* for notify.js / native, future */
        preAlertMin: prefs.preAlertMin,
        volume: prefs.volume,
        lastFired: prefs.lastFired,
        updatedAt: new Date().toISOString()
      }));
    } catch (e) {}
  }

  /* ================= Timezone helpers (copied) ================= */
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
  function epochFor(tz, date, minutes) {
    return Date.UTC(date.year, date.month - 1, date.day) + minutes * 60000
         - tzOffsetMinutes(tz, date.year, date.month, date.day) * 60000;
  }
  /* Fard prayers today + tomorrow (place timezone): [{key, at}] sorted. */
  function upcomingPrayers() {
    var s = prayerSettings(), p = place(), today = dateInTz(p.tz, new Date()), out = [];
    for (var d = 0; d < 2; d++) {
      var dt = new Date(Date.UTC(today.year, today.month - 1, today.day + d));
      var date = { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1, day: dt.getUTCDate() };
      var times = computePrayerTimes({
        year: date.year, month: date.month, day: date.day,
        lat: p.lat, lng: p.lng,
        tzOffset: tzOffsetMinutes(p.tz, date.year, date.month, date.day),
        method: s.method, madhab: s.madhab,
        hijriMonth: hijriMonth(p.tz, new Date(epochFor(p.tz, date, 720)))
      });
      FARD.forEach(function (k) {
        if (typeof times[k] === 'number') out.push({ key: k, at: epochFor(p.tz, date, times[k]) });
      });
    }
    return out.sort(function (a, b) { return a.at - b.at; });
  }

  /* ================= Styles ================= */
  var CSS = [
    '.qa-wrap{max-width:640px;margin:0 auto;padding:4px 2px 24px}',
    '.qa-card{border:1px solid #C79A3B55;border-radius:16px;background:#FFF9EA;padding:16px;margin:12px 0}',
    '.qa-card h3{margin:0 0 8px;color:#065F46;font-family:Amiri,serif;font-size:22px}',
    '.qa-btn{display:inline-block;border:1px solid #C79A3B;background:linear-gradient(135deg,#C79A3B,#D9B45C);color:#2E1F0E;font:inherit;font-weight:800;border-radius:999px;padding:10px 18px;cursor:pointer;margin:4px 2px}',
    '.qa-btn.qa-ghost{background:#FFF9EA;color:#065F46}',
    '.qa-btn:disabled{opacity:.55;cursor:default}',
    '.qa-msg{min-height:20px;font-size:13px;font-weight:700;color:#065F46;margin-top:8px;line-height:1.7}',
    '.qa-note{font-size:12.5px;line-height:1.85;opacity:.85;margin:10px 2px}',
    '.qa-field{margin:12px 0}.qa-field label{display:block;font-size:13px;font-weight:700;margin-bottom:5px;color:#7A5A12}',
    '.qa-field select{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #C79A3B88;border-radius:10px;background:#fff;font:inherit;font-size:15px;color:#26362F}',
    '.qa-field input[type=range]{width:100%}',
    '.qa-place{text-align:center;font-size:14px;font-weight:700;color:#7A5A12}',
    '.qa-bearing{text-align:center;font-size:15px;line-height:1.9}',
    '.qa-bearing b{font-size:22px;color:#065F46;direction:ltr;unicode-bidi:embed}',
    '.qa-dial-wrap{position:relative;width:min(300px,82vw);aspect-ratio:1;margin:14px auto}',
    '.qa-dial{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 50% 42%,#FFFDF4,#F3E5C0);border:2px solid #C79A3B;box-shadow:0 12px 30px #052E2B26;will-change:transform}',
    '.qa-dial .qa-cardinal{position:absolute;font-weight:800;color:#7A5A12;font-size:15px}',
    '.qa-dial .qa-n{color:#B3261E}',
    '.qa-needle{position:absolute;inset:0;will-change:transform;pointer-events:none}',
    '.qa-needle svg{position:absolute;left:50%;top:4%;transform:translateX(-50%)}',
    '.qa-center{position:absolute;left:50%;top:50%;width:16px;height:16px;border-radius:50%;background:#065F46;border:3px solid #D9B45C;transform:translate(-50%,-50%);z-index:3}',
    '.qa-aligned{outline:4px solid #2E9E6B;outline-offset:3px}',
    '.qa-turn{text-align:center;font-size:17px;font-weight:800;color:#065F46;min-height:26px;line-height:1.7}',
    '.qa-cam-wrap{position:relative;border-radius:16px;overflow:hidden;background:#052E2B;aspect-ratio:3/4;max-height:70vh;margin:12px auto;display:none}',
    '.qa-cam-wrap.qa-on{display:block}',
    '.qa-cam-wrap video{width:100%;height:100%;object-fit:cover;display:block}',
    '.qa-cam-arrow{position:absolute;left:50%;top:50%;width:110px;height:110px;margin:-55px 0 0 -55px;will-change:transform;pointer-events:none;filter:drop-shadow(0 3px 8px #0009)}',
    '.qa-cam-line{position:absolute;left:50%;top:6%;bottom:6%;width:2px;margin-left:-1px;background:#FFFFFF88;pointer-events:none}',
    '.qa-cam-status{position:absolute;left:10px;right:10px;bottom:10px;background:#052E2BD9;color:#F7EED8;border-radius:12px;padding:9px 12px;text-align:center;font-weight:800;line-height:1.7}',
    '.qa-banner{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9999;background:linear-gradient(160deg,#065F46,#052E2B);color:#F7EED8;border:1px solid #C79A3B;border-radius:16px;padding:14px 16px;box-shadow:0 16px 40px #0006;display:none}',
    '.qa-banner.qa-on{display:block}',
    '.qa-banner b{font-family:Amiri,serif;font-size:20px;color:#D9B45C}',
    '.qa-seg{display:flex;gap:6px;flex-wrap:wrap}',
    '.qa-seg button{flex:1;border:1px solid #C79A3B88;background:#fff;color:#26362F;font:inherit;font-weight:800;border-radius:12px;padding:10px 6px;cursor:pointer}',
    '.qa-seg button.qa-sel{background:#065F46;color:#F7EED8;border-color:#065F46}',
    '.qa-switch{display:flex;align-items:center;gap:10px;font-weight:800;color:#065F46;cursor:pointer}',
    '.qa-switch input{width:22px;height:22px;accent-color:#065F46}'
  ].join('\n');

  /* ================= DOM ================= */
  var section = null, tile = null, els = {};
  var heading = null;          /* device heading deg from north, or null */
  var headingAbsolute = true;
  var manualHeading = 0;
  var usingManual = false;
  var compassOn = false, wasAligned = false;
  var camStream = null;
  var rafPending = false;

  function compassIcon() {
    return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
      + '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z" fill="currentColor" stroke="none"/></svg>';
  }
  function kaabaMark(size, color) {
    /* Simple drawn Kaaba: dark cube + gold band (no emoji). */
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 48 48" aria-hidden="true">'
      + '<path d="M24 4 L44 14 V38 L24 44 L4 38 V14 Z" fill="#1d1d1f"/>'
      + '<path d="M4 14 L24 20 L44 14 L24 4 Z" fill="#2c2c2e"/>'
      + '<path d="M4 20 L24 26 L44 20 V26 L24 32 L4 26 Z" fill="' + (color || '#C79A3B') + '"/>'
      + '<path d="M24 20 V44" stroke="#00000055" stroke-width="1.5"/></svg>';
  }
  function arrowMark(size) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 100 100" aria-hidden="true">'
      + '<path d="M50 2 L66 44 L54 44 L54 98 L46 98 L46 44 L34 44 Z" fill="#D9B45C" stroke="#7A5A12" stroke-width="2"/></svg>';
  }

  function build() {
    var style = document.createElement('style');
    style.id = 'qa-style'; style.textContent = CSS;
    document.head.appendChild(style);

    section = document.createElement('section');
    section.className = 'section page';
    section.id = 'qibla';
    section.setAttribute('data-page', 'qibla');
    section.setAttribute('dir', 'rtl');
    section.innerHTML =
      '<div class="qa-wrap">'
      + '<h2>القبلة والأذان</h2>'
      + '<p class="sub">اتجاه الكعبة من موقعك، وصوت أذان تختاره، وتنبيه قبل الصلاة.</p>'

      /* ---- Qibla ---- */
      + '<div class="qa-card">'
      +   '<h3>اتجاه القبلة</h3>'
      +   '<div class="qa-place" data-qa="place"></div>'
      +   '<div class="qa-bearing" data-qa="bearing"></div>'
      +   '<div class="qa-dial-wrap" data-qa="dialWrap">'
      +     '<div class="qa-dial" data-qa="dial"></div>'
      +     '<div class="qa-needle" data-qa="needle">' + kaabaMark(44) + '</div>'
      +     '<div class="qa-center"></div>'
      +   '</div>'
      +   '<div class="qa-turn" data-qa="turn" role="status"></div>'
      +   '<div style="text-align:center">'
      +     '<button type="button" class="qa-btn" data-qa="compassBtn">تشغيل البوصلة</button>'
      +     '<button type="button" class="qa-btn qa-ghost" data-qa="gpsBtn">📍 موقعي الحالي (GPS)</button>'
      +     '<button type="button" class="qa-btn qa-ghost" data-qa="camBtn">وضع الكاميرا</button>'
      +   '</div>'
      +   '<div class="qa-cam-wrap" data-qa="camWrap">'
      +     '<video data-qa="video" playsinline muted autoplay></video>'
      +     '<div class="qa-cam-line"></div>'
      +     '<div class="qa-cam-arrow" data-qa="camArrow">' + arrowMark(110) + '</div>'
      +     '<div class="qa-cam-status" data-qa="camStatus"></div>'
      +   '</div>'
      +   '<div class="qa-field" data-qa="manualWrap" style="display:none">'
      +     '<label for="qa-manual">اتجاه جهازك يدويًا (بديل عند غياب الحساس) — '
      +       '<span data-qa="manualVal">0°</span></label>'
      +     '<input id="qa-manual" data-qa="manual" type="range" min="0" max="359" step="1" value="0">'
      +   '</div>'
      +   '<div class="qa-msg" data-qa="qiblaMsg" role="status"></div>'
      +   '<p class="qa-note">أمسك الهاتف أفقيًا وبعيدًا عن المعادن والمغناطيس، وحرّكه على شكل 8 للمعايرة إن اضطرب السهم. '
      +     'بعض الأجهزة تعطي الشمال المغناطيسي لا الحقيقي، فقد يختلف الاتجاه بدرجات قليلة بحسب مكانك. '
      +     'الموقع يبقى على جهازك فقط، وزر GPS يحدّث أيضًا موقع مواقيت الصلاة.</p>'
      + '</div>'

      /* ---- Adhan settings ---- */
      + '<div class="qa-card">'
      +   '<h3>صوت الأذان والتنبيه قبل الصلاة</h3>'
      +   '<label class="qa-switch"><input type="checkbox" data-qa="enabled">'
      +     'تشغيل الأذان داخل أَثَر عند دخول الوقت (ما دامت الصفحة مفتوحة)</label>'
      +   '<div class="qa-field"><label for="qa-sound">صوت الأذان</label>'
      +     '<select id="qa-sound" data-qa="sound"></select></div>'
      +   '<div>'
      +     '<button type="button" class="qa-btn qa-ghost" data-qa="previewBtn">▶ استماع</button>'
      +     '<button type="button" class="qa-btn qa-ghost" data-qa="stopBtn">إيقاف الصوت</button>'
      +   '</div>'
      +   '<div class="qa-field"><label for="qa-vol">مستوى الصوت</label>'
      +     '<input id="qa-vol" data-qa="vol" type="range" min="0" max="100" step="5"></div>'
      +   '<div class="qa-field"><label>تنبيه قبل الصلاة بـ</label>'
      +     '<div class="qa-seg" data-qa="preSeg" role="group" aria-label="دقائق التنبيه قبل الصلاة"></div></div>'
      +   '<div class="qa-msg" data-qa="adhanMsg" role="status"></div>'
      +   '<p class="qa-note">مصدر الأصوات: تُبثّ من شبكة AlAdhan / Islamic Network '
      +     '(<a href="https://aladhan.com/play" target="_blank" rel="noopener">aladhan.com/play</a>) '
      +     'ولا تُحفظ داخل الموقع، فتحتاج اتصالًا بالإنترنت عند التشغيل. المصدر لا يذكر أسماء المؤذنين في أسماء الملفات، '
      +     'لذا رقّمنا الأصوات دون نسبة لأحد. النغمة الهادئة تُولَّد على جهازك وتعمل بلا إنترنت.</p>'
      +   '<p class="qa-note"><b>حدّ صريح:</b> صفحة الويب لا تستطيع تشغيل أذان كامل في الخلفية على آيفون، '
      +     'وصوت الإشعار المحلي هناك يجب أن يكون ملفًا قصيرًا (30 ثانية أو أقل) مدمجًا داخل التطبيق نفسه. '
      +     'لذلك يعمل هذا الصوت هنا داخل الصفحة المفتوحة فقط، وتنبيهات الخلفية الحالية بصوت الجهاز الافتراضي. '
      +     'حفظنا اختيارك في جهازك ليستخدمه التطبيق مستقبلًا إن أُضيف ملف صوت مدمج.</p>'
      + '</div>'
      + '</div>';

    var main = document.querySelector('main');
    if (main) main.appendChild(section);
    section.querySelectorAll('[data-qa]').forEach(function (el) {
      els[el.getAttribute('data-qa')] = el;
    });

    /* Compass cardinal labels on the rotating dial (physical positions:
       north up, east right — the dial rotation keeps them true). */
    [['شمال', 'qa-n', 'top:10px;left:50%;transform:translateX(-50%)'],
     ['شرق', '', 'right:12px;top:50%;transform:translateY(-50%)'],
     ['جنوب', '', 'bottom:10px;left:50%;transform:translateX(-50%)'],
     ['غرب', '', 'left:12px;top:50%;transform:translateY(-50%)']]
      .forEach(function (c) {
        var s = document.createElement('span');
        s.className = 'qa-cardinal ' + c[1];
        s.textContent = c[0];
        s.style.cssText = c[2];
        els.dial.appendChild(s);
      });

    /* Adhan controls */
    SOUNDS.forEach(function (s) {
      var o = document.createElement('option');
      o.value = s.id; o.textContent = s.label;
      els.sound.appendChild(o);
    });
    [0, 5, 10, 15].forEach(function (m) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-min', String(m));
      b.textContent = m === 0 ? 'بدون' : m + ' دقائق';
      b.addEventListener('click', function () {
        prefs.preAlertMin = m; savePrefs(); syncAdhanUI(); armTimers();
        setAdhanMsg(m === 0 ? 'أُوقف التنبيه قبل الصلاة.'
          : 'سيصلك تنبيه قبل الصلاة بـ' + m + ' دقائق ما دامت الصفحة مفتوحة.');
      });
      els.preSeg.appendChild(b);
    });

    var tiles = document.querySelector('#worship .hub-tiles');
    if (tiles) {
      tile = document.createElement('a');
      tile.className = 'home-tile';
      tile.href = '#/qibla';
      tile.innerHTML = '<span class="home-tile-ic">' + compassIcon() + '</span>'
        + '<strong>القبلة والأذان</strong><small>بوصلة وكاميرا وصوت أذان</small>';
      tiles.appendChild(tile);
    }

    /* Banner (pre-alert / adhan / autoplay-blocked fallback) */
    var banner = document.createElement('div');
    banner.className = 'qa-banner';
    banner.setAttribute('dir', 'rtl');
    banner.innerHTML = '<b data-qa-banner="title"></b>'
      + '<div data-qa-banner="body" style="line-height:1.8"></div>'
      + '<div style="margin-top:8px">'
      +   '<button type="button" class="qa-btn" data-qa-banner="play" style="display:none">تشغيل الأذان</button>'
      +   '<button type="button" class="qa-btn qa-ghost" data-qa-banner="close">إغلاق</button>'
      + '</div>';
    document.body.appendChild(banner);
    els.banner = banner;
    els.bannerTitle = banner.querySelector('[data-qa-banner="title"]');
    els.bannerBody = banner.querySelector('[data-qa-banner="body"]');
    els.bannerPlay = banner.querySelector('[data-qa-banner="play"]');
    banner.querySelector('[data-qa-banner="close"]').addEventListener('click', hideBanner);
    els.bannerPlay.addEventListener('click', function () {
      els.bannerPlay.style.display = 'none';
      playChosenSound(true);
    });

    bind();
    syncAdhanUI();
    refreshPlace();
  }

  function setQiblaMsg(m) { if (els.qiblaMsg) els.qiblaMsg.textContent = m || ''; }
  function setAdhanMsg(m) { if (els.adhanMsg) els.adhanMsg.textContent = m || ''; }
  function showBanner(title, body, showPlay) {
    els.bannerTitle.textContent = title;
    els.bannerBody.textContent = body;
    els.bannerPlay.style.display = showPlay ? '' : 'none';
    els.banner.classList.add('qa-on');
  }
  function hideBanner() { els.banner.classList.remove('qa-on'); stopSound(); }

  /* ================= Qibla rendering ================= */
  var currentBearing = null;
  function refreshPlace() {
    var p = place();
    currentBearing = qiblaBearing(p.lat, p.lng);
    var dist = distanceKm(p.lat, p.lng);
    els.place.textContent = p.label + ' (' + p.lat.toFixed(3) + '°، ' + p.lng.toFixed(3) + '°)';
    els.bearing.innerHTML = 'اتجاه القبلة: <b>' + Math.round(currentBearing) + '°</b> من الشمال'
      + ' · المسافة إلى الكعبة نحو <b>' + Math.round(dist).toLocaleString('ar-EG') + '</b> كم';
    paintCompass();
  }
  function effectiveHeading() {
    if (heading !== null) return heading;
    if (usingManual) return manualHeading;
    return null;
  }
  function paintCompass() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(function () {
      rafPending = false;
      if (currentBearing === null) return;
      var h = effectiveHeading();
      var rel = h === null ? currentBearing : angleDiff(currentBearing, h);
      /* Dial rotates against heading so cardinals stay true; needle
         (Kaaba mark) sits at the qibla direction relative to the phone. */
      els.dial.style.transform = 'rotate(' + (h === null ? 0 : -h) + 'deg)';
      els.needle.style.transform = 'rotate(' + rel + 'deg)';
      if (els.camArrow) els.camArrow.style.transform = 'rotate(' + rel + 'deg)';
      var aligned = h !== null && Math.abs(rel) <= 5;
      els.dialWrap.classList.toggle('qa-aligned', aligned);
      var text;
      if (h === null) {
        text = 'شغّل البوصلة، أو أدر جهازك حتى يصبح اتجاهك '
          + Math.round(currentBearing) + '° من الشمال.';
      } else if (aligned) {
        text = 'أنت متجه إلى القبلة الآن ✓';
      } else {
        text = 'أدر جهازك ' + Math.round(Math.abs(rel)) + '° إلى '
          + (rel > 0 ? 'اليمين' : 'اليسار') + ' حتى يستقيم سهم الكعبة أمامك.';
      }
      els.turn.textContent = text;
      if (els.camStatus) els.camStatus.textContent = text;
      if (aligned && !wasAligned && navigator.vibrate) {
        try { navigator.vibrate(40); } catch (e) {}
      }
      wasAligned = aligned;
    });
  }

  /* ================= Compass sensor ================= */
  var smoothSin = null, smoothCos = null;
  function onOrientation(ev) {
    var h = null;
    if (typeof ev.webkitCompassHeading === 'number' && !isNaN(ev.webkitCompassHeading)) {
      /* iOS: degrees clockwise from north, referenced to the device's
         natural portrait top edge. In landscape the screen top points
         sideways, so compensate by the screen rotation angle (same
         correction as the alpha path) or the dial is 90deg wrong. */
      var sa = 0;
      if (window.screen && screen.orientation && typeof screen.orientation.angle === 'number') {
        sa = screen.orientation.angle;
      } else if (typeof window.orientation === 'number') {
        sa = window.orientation;
      }
      h = norm360(ev.webkitCompassHeading + sa);
      headingAbsolute = true;
    } else if (typeof ev.alpha === 'number' && !isNaN(ev.alpha)) {
      /* alpha is counter-clockwise from north; compensate screen rotation. */
      var screenAngle = 0;
      if (window.screen && screen.orientation && typeof screen.orientation.angle === 'number') {
        screenAngle = screen.orientation.angle;
      } else if (typeof window.orientation === 'number') {
        screenAngle = window.orientation;
      }
      h = norm360(360 - ev.alpha + screenAngle);
      headingAbsolute = !!ev.absolute;
    }
    if (h === null) return;
    /* Circular smoothing so the needle does not jitter. */
    var s = Math.sin(rad(h)), c = Math.cos(rad(h));
    if (smoothSin === null) { smoothSin = s; smoothCos = c; }
    else { smoothSin = smoothSin * 0.8 + s * 0.2; smoothCos = smoothCos * 0.8 + c * 0.2; }
    heading = norm360(deg(Math.atan2(smoothSin, smoothCos)));
    paintCompass();
  }
  function startCompassListeners() {
    window.addEventListener('deviceorientationabsolute', onOrientation, true);
    window.addEventListener('deviceorientation', onOrientation, true);
  }
  function stopCompassListeners() {
    window.removeEventListener('deviceorientationabsolute', onOrientation, true);
    window.removeEventListener('deviceorientation', onOrientation, true);
  }
  function enableManualFallback(msg) {
    usingManual = true;
    els.manualWrap.style.display = '';
    if (msg) setQiblaMsg(msg);
    paintCompass();
  }
  function toggleCompass() {
    if (compassOn) {
      compassOn = false;
      stopCompassListeners();
      heading = null; smoothSin = smoothCos = null;
      els.compassBtn.textContent = 'تشغيل البوصلة';
      paintCompass();
      return;
    }
    if (typeof DeviceOrientationEvent === 'undefined') {
      enableManualFallback('هذا الجهاز/المتصفح لا يوفر حساس اتجاه — استخدم المنزلق اليدوي أو اتبع درجة الاتجاه أعلاه.');
      return;
    }
    function begin() {
      compassOn = true;
      usingManual = false;
      els.manualWrap.style.display = 'none';
      els.compassBtn.textContent = 'إيقاف البوصلة';
      startCompassListeners();
      setQiblaMsg('البوصلة تعمل — أدر جهازك حتى يستقيم سهم الكعبة في الأعلى.');
      /* If no event arrives (desktop, no sensor), fall back honestly. */
      setTimeout(function () {
        if (compassOn && heading === null) {
          enableManualFallback('لم تصل قراءات من حساس الاتجاه على هذا الجهاز — جرّب المنزلق اليدوي، أو افتح الصفحة من هاتفك.');
        }
      }, 2500);
    }
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      /* iOS 13+: must be called from a user gesture (this click). */
      DeviceOrientationEvent.requestPermission().then(function (res) {
        if (res === 'granted') begin();
        else enableManualFallback('لم يُمنح إذن حساس الاتجاه — يمكنك تفعيله من إعدادات المتصفح، أو استخدام المنزلق اليدوي.');
      }).catch(function () {
        enableManualFallback('تعذّر طلب إذن حساس الاتجاه — استخدم المنزلق اليدوي أو درجة الاتجاه أعلاه.');
      });
    } else {
      begin();
    }
  }

  /* ================= GPS ================= */
  function useGps() {
    if (!navigator.geolocation) {
      setQiblaMsg('هذا المتصفح لا يدعم تحديد الموقع — اختر مدينتك من صفحة مواقيت الصلاة.');
      return;
    }
    els.gpsBtn.disabled = true;
    setQiblaMsg('جارٍ تحديد موقعك…');
    navigator.geolocation.getCurrentPosition(function (pos) {
      els.gpsBtn.disabled = false;
      var lat = Math.round(pos.coords.latitude * 10000) / 10000;
      var lng = Math.round(pos.coords.longitude * 10000) / 10000;
      /* Write back to prayer settings so times + qibla share one place. */
      try {
        var raw = lsGet(SETTINGS_KEY) || {};
        raw.cityId = 'geo'; raw.lat = lat; raw.lng = lng;
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(raw));
      } catch (e) {}
      refreshPlace(); armTimers();
      setQiblaMsg('تم استخدام موقعك الحالي (يبقى على جهازك فقط، وحُدّث موقع مواقيت الصلاة أيضًا).');
    }, function () {
      els.gpsBtn.disabled = false;
      setQiblaMsg('تعذّر تحديد الموقع — تأكد من إذن الموقع، أو اختر مدينتك من صفحة مواقيت الصلاة.');
    }, { timeout: 10000, maximumAge: 300000 });
  }

  /* ================= Camera overlay ================= */
  function stopCamera() {
    if (camStream) {
      camStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
      camStream = null;
    }
    if (els.video) els.video.srcObject = null;
    if (els.camWrap) els.camWrap.classList.remove('qa-on');
    if (els.camBtn) els.camBtn.textContent = 'وضع الكاميرا';
  }
  function toggleCamera() {
    if (camStream) { stopCamera(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setQiblaMsg('الكاميرا غير متاحة في هذا المتصفح/السياق — البوصلة أعلاه تعمل بدونها.');
      return;
    }
    els.camBtn.disabled = true;
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } }, audio: false
    }).then(function (stream) {
      els.camBtn.disabled = false;
      camStream = stream;
      els.video.srcObject = stream;
      els.camWrap.classList.add('qa-on');
      els.camBtn.textContent = 'إيقاف الكاميرا';
      if (!compassOn && heading === null) {
        setQiblaMsg('الكاميرا تعمل. شغّل البوصلة أيضًا ليدور سهم القبلة مع اتجاه جهازك.');
      }
      paintCompass();
      var p = els.video.play();
      if (p && p.catch) p.catch(function () {});
    }).catch(function (err) {
      els.camBtn.disabled = false;
      var name = err && err.name;
      setQiblaMsg(name === 'NotAllowedError'
        ? 'لم يُمنح إذن الكاميرا — فعّله من إعدادات المتصفح إن أردت وضع الكاميرا، والبوصلة تعمل بدونه.'
        : 'تعذّر فتح الكاميرا على هذا الجهاز — البوصلة أعلاه تعمل بدونها.');
    });
  }

  /* ================= Audio: adhan + gentle tone ================= */
  var audio = null, audioCtx = null, toneNodes = [];
  function ensureAudio() {
    if (!audio) {
      audio = new Audio();
      audio.preload = 'none';
      audio.addEventListener('error', function () {
        setAdhanMsg('تعذّر تحميل صوت الأذان من المصدر — تحقق من الإنترنت، أو اختر النغمة الهادئة التي تعمل بلا إنترنت.');
      });
      audio.addEventListener('ended', function () {
        if (els.previewBtn) els.previewBtn.textContent = '▶ استماع';
      });
    }
    audio.volume = prefs.volume;
    return audio;
  }
  function playTone(times) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var notes = [659.25, 880]; /* E5 -> A5, soft sine with envelope */
      var t0 = audioCtx.currentTime + 0.05;
      for (var r = 0; r < (times || 1); r++) {
        notes.forEach(function (freq, i) {
          var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
          osc.type = 'sine'; osc.frequency.value = freq;
          var start = t0 + r * 1.6 + i * 0.55;
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.exponentialRampToValueAtTime(0.22 * prefs.volume + 0.0001, start + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.start(start); osc.stop(start + 1);
          toneNodes.push(osc);
        });
      }
      return true;
    } catch (e) { return false; }
  }
  function stopSound() {
    if (audio) { try { audio.pause(); audio.currentTime = 0; } catch (e) {} }
    toneNodes.forEach(function (o) { try { o.stop(); } catch (e) {} });
    toneNodes = [];
    if (els.previewBtn) els.previewBtn.textContent = '▶ استماع';
  }
  /* Returns a Promise<boolean> played. Autoplay may be blocked when not
     called from a gesture; callers show a tap-to-play fallback. */
  function playChosenSound(fromGesture) {
    var s = soundById(prefs.soundId);
    stopSound();
    if (s.id === 'off') return Promise.resolve(true);
    if (s.id === 'tone') return Promise.resolve(playTone(3));
    var a = ensureAudio();
    if (a.src !== s.url) a.src = s.url;
    var p;
    try { p = a.play(); } catch (e) { return Promise.resolve(false); }
    if (p && p.then) {
      return p.then(function () { return true; }).catch(function () { return false; });
    }
    return Promise.resolve(true);
  }
  /* Best-effort unlock on a user gesture (enable/preview) so the timed
     play at prayer time is allowed by autoplay policies. */
  function unlockAudio() {
    playTone(0); /* creates/resumes AudioContext without audible notes */
    var s = soundById(prefs.soundId);
    if (!s.url) return;
    var a = ensureAudio();
    if (!a.paused) return;
    if (a.src !== s.url) a.src = s.url;
    a.muted = true;
    var p;
    try { p = a.play(); } catch (e) { a.muted = false; return; }
    if (p && p.then) {
      p.then(function () {
        a.pause(); a.currentTime = 0; a.muted = false;
      }).catch(function () { a.muted = false; });
    } else { a.muted = false; }
  }

  /* ================= Timers: pre-alert + in-app adhan ================= */
  var timers = [], tickTimer = null;
  var FIRE_WINDOW_MS = 120000; /* don't blast a late adhan after sleep */
  function clearTimers() {
    timers.forEach(clearTimeout); timers = [];
  }
  function notify(title, body, tag) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.controller
          && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function (reg) {
          reg.showNotification(title, { body: body, tag: tag });
        }).catch(function () { new Notification(title, { body: body }); });
      } else {
        new Notification(title, { body: body });
      }
    } catch (e) {}
  }
  function firedKey(kind, prayer) { return kind + ':' + prayer.key + ':' + prayer.at; }
  function alreadyFired(kind, prayer) { return !!prefs.lastFired[firedKey(kind, prayer)]; }
  function markFired(kind, prayer) {
    prefs.lastFired[firedKey(kind, prayer)] = Date.now();
    /* Prune old entries so prefs stay small. */
    Object.keys(prefs.lastFired).forEach(function (k) {
      if (Date.now() - prefs.lastFired[k] > 3 * 86400000) delete prefs.lastFired[k];
    });
    savePrefs();
  }
  function firePreAlert(prayer) {
    if (alreadyFired('pre', prayer)) return;
    markFired('pre', prayer);
    var name = PRAYER_AR[prayer.key];
    showBanner('اقترب وقت صلاة ' + name,
      'بعد ' + prefs.preAlertMin + ' دقائق يحين وقت صلاة ' + name + ' — تهيّأ للصلاة.', false);
    if (prefs.soundId !== 'off') playTone(1);
    notify('اقترب وقت صلاة ' + name,
      'بعد ' + prefs.preAlertMin + ' دقائق: صلاة ' + name, 'athar-pre-' + prayer.key);
  }
  function fireAdhan(prayer) {
    if (!prefs.enabled) return; /* opt-in only; notify.js owns notifications */
    if (alreadyFired('adhan', prayer)) return;
    markFired('adhan', prayer);
    var name = PRAYER_AR[prayer.key];
    if (prefs.soundId === 'off') {
      showBanner('حان وقت صلاة ' + name, 'الصلاة على وقتها.', false);
      return;
    }
    showBanner('حان وقت صلاة ' + name, 'يُشغَّل الأذان الآن داخل أَثَر…', false);
    playChosenSound(false).then(function (played) {
      if (!played) {
        /* Autoplay blocked: honest tap-to-play fallback. */
        showBanner('حان وقت صلاة ' + name,
          'منع المتصفح التشغيل التلقائي للصوت — اضغط للاستماع إلى الأذان.', true);
      }
    });
  }
  function checkDue() {
    var now = Date.now();
    upcomingPrayers().forEach(function (prayer) {
      if (prefs.preAlertMin > 0) {
        var preAt = prayer.at - prefs.preAlertMin * 60000;
        if (now >= preAt && now < prayer.at && now - preAt < FIRE_WINDOW_MS) {
          firePreAlert(prayer);
        }
      }
      if (now >= prayer.at && now - prayer.at < FIRE_WINDOW_MS) fireAdhan(prayer);
    });
  }
  function armTimers() {
    clearTimers();
    var now = Date.now();
    upcomingPrayers().forEach(function (prayer) {
      [prayer.at - prefs.preAlertMin * 60000, prayer.at].forEach(function (at, i) {
        if (i === 0 && prefs.preAlertMin === 0) return;
        var delay = at - now;
        if (delay > 0 && delay < 2147483647) {
          timers.push(setTimeout(function () { checkDue(); armTimers(); }, delay + 250));
        }
      });
    });
    checkDue();
  }

  /* ================= Adhan UI sync & binding ================= */
  function syncAdhanUI() {
    els.enabled.checked = prefs.enabled;
    els.sound.value = prefs.soundId;
    els.vol.value = String(Math.round(prefs.volume * 100));
    els.preSeg.querySelectorAll('button').forEach(function (b) {
      var on = parseInt(b.getAttribute('data-min'), 10) === prefs.preAlertMin;
      b.classList.toggle('qa-sel', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function bind() {
    els.compassBtn.addEventListener('click', toggleCompass);
    els.gpsBtn.addEventListener('click', useGps);
    els.camBtn.addEventListener('click', toggleCamera);
    els.manual.addEventListener('input', function () {
      manualHeading = parseInt(els.manual.value, 10) || 0;
      els.manualVal.textContent = manualHeading + '°';
      usingManual = true;
      paintCompass();
    });

    els.enabled.addEventListener('change', function () {
      prefs.enabled = els.enabled.checked;
      savePrefs(); armTimers();
      if (prefs.enabled) {
        unlockAudio();
        setAdhanMsg('مفعّل: سيُشغَّل الأذان المختار عند دخول الوقت ما دامت صفحة أَثَر مفتوحة. جرّب زر «استماع» مرة ليسمح المتصفح بالتشغيل.');
      } else {
        setAdhanMsg('أُوقف تشغيل الأذان داخل الصفحة (التنبيه قبل الصلاة يبقى بحسب اختيارك أدناه).');
      }
    });
    els.sound.addEventListener('change', function () {
      prefs.soundId = soundById(els.sound.value).id;
      savePrefs(); stopSound();
      setAdhanMsg('حُفظ اختيارك: ' + soundById(prefs.soundId).label + '.');
    });
    els.vol.addEventListener('input', function () {
      prefs.volume = (parseInt(els.vol.value, 10) || 0) / 100;
      if (audio) audio.volume = prefs.volume;
      savePrefs();
    });
    els.previewBtn.addEventListener('click', function () {
      if (audio && !audio.paused) { stopSound(); return; }
      var s = soundById(prefs.soundId);
      if (s.id === 'off') { setAdhanMsg('اخترت «بلا صوت» — اختر أذانًا أو النغمة للاستماع.'); return; }
      els.previewBtn.textContent = 'جارٍ التشغيل… اضغط للإيقاف';
      playChosenSound(true).then(function (played) {
        if (!played) {
          els.previewBtn.textContent = '▶ استماع';
          setAdhanMsg('تعذّر تشغيل الصوت — تحقق من الإنترنت، أو اختر النغمة الهادئة.');
        } else if (s.id === 'tone') {
          setTimeout(function () { els.previewBtn.textContent = '▶ استماع'; }, 5200);
        }
      });
    });
    els.stopBtn.addEventListener('click', stopSound);
  }

  /* ================= Routing ================= */
  function route() {
    return (location.hash || '').replace(/^#\/?/, '').split('/')[0].split('?')[0];
  }
  function applyRoute() {
    if (!section) return;
    if (route() !== 'qibla') {
      section.classList.remove('active');
      stopCamera(); /* never leave the camera running off-panel */
      return;
    }
    document.querySelectorAll('[data-page]').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-page') === 'qibla');
    });
    document.querySelectorAll('[data-page-link]').forEach(function (a) {
      var on = a.getAttribute('data-page-link') === 'worship';
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = 'القبلة والأذان · أَثَر';
    refreshPlace(); /* prayer settings may have changed since last visit */
    syncAdhanUI();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function scheduleRoute() { setTimeout(applyRoute, 0); } /* after app.js */

  function mount() {
    if (!document.querySelector('main') || document.getElementById('qibla')) return;
    build();
    window.addEventListener('hashchange', scheduleRoute);
    scheduleRoute();
    /* In-app adhan/pre-alert while open, on any page of the site. */
    armTimers();
    tickTimer = setInterval(checkDue, 20000); /* sleep/wake safety net */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopCamera();
      else { armTimers(); if (route() === 'qibla') refreshPlace(); }
    });
    window.addEventListener('storage', function (e) {
      if (e.key === SETTINGS_KEY) { refreshPlace(); armTimers(); }
      if (e.key === PREFS_KEY) {
        var saved = lsGet(PREFS_KEY);
        if (saved) {
          prefs.enabled = !!saved.enabled;
          prefs.soundId = soundById(saved.soundId).id;
          if ([0, 5, 10, 15].indexOf(saved.preAlertMin) >= 0) prefs.preAlertMin = saved.preAlertMin;
          syncAdhanUI(); armTimers();
        }
      }
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }

  window.ATHAR_QIBLA_ADHAN = {
    qiblaBearing: qiblaBearing, distanceKm: distanceKm,
    refreshPlace: refreshPlace, armTimers: armTimers
  };
})();
