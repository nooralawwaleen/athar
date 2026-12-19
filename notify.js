/* ATHAR — Adhan notifications (تنبيهات الأذان)
   Load AFTER prayer.js (and learn-plus.js). Self-contained.

   prayer.js is an IIFE and exports no globals in the browser, so this file
   duplicates its (pure) calculation core and reads the same localStorage
   settings key: 'athar-prayer-settings' {cityId, lat, lng, method, madhab}.
   Keep the two calculation cores in sync if prayer.js ever changes.

   Native (Capacitor iOS app, @capacitor/local-notifications):
     - Permission flow from a button injected on the #/prayer page.
     - Schedules local notifications at each fard prayer time for the next
       7 days (35 notifications, under iOS's 64 pending limit), and
       reschedules on every app open / settings change while enabled.
     - Sound is the system default notification sound. No adhan audio file
       is bundled with the app, so none is claimed or referenced.
   Web fallback (honest):
     - Notification API timers only. They fire only while this page stays
       open in the browser; closing the tab/browser stops them. The UI
       says exactly that. This is not push. */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  /* ============ Calculation core (copied from prayer.js) ============ */
  var METHODS = {
    uae:       { fajr: 18.2, isha: 18.2, offsets: { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 } },
    mwl:       { fajr: 18,   isha: 17 },
    egyptian:  { fajr: 19.5, isha: 17.5 },
    ummalqura: { fajr: 18.5, ishaMinutes: 90, ishaMinutesRamadan: 120 },
    isna:      { fajr: 15,   isha: 15 },
    karachi:   { fajr: 18,   isha: 18 }
  };
  var CITIES = [
    { id: 'dubai',   lat: 25.2048, lng: 55.2708,  tz: 'Asia/Dubai' },
    { id: 'abudhabi',lat: 24.4539, lng: 54.3773,  tz: 'Asia/Dubai' },
    { id: 'sharjah', lat: 25.3463, lng: 55.4209,  tz: 'Asia/Dubai' },
    { id: 'alain',   lat: 24.2075, lng: 55.7447,  tz: 'Asia/Dubai' },
    { id: 'makkah',  lat: 21.3891, lng: 39.8579,  tz: 'Asia/Riyadh' },
    { id: 'madinah', lat: 24.5247, lng: 39.5692,  tz: 'Asia/Riyadh' },
    { id: 'cairo',   lat: 30.0444, lng: 31.2357,  tz: 'Africa/Cairo' },
    { id: 'amman',   lat: 31.9454, lng: 35.9284,  tz: 'Asia/Amman' },
    { id: 'riyadh',  lat: 24.7136, lng: 46.6753,  tz: 'Asia/Riyadh' },
    { id: 'istanbul',lat: 41.0082, lng: 28.9784,  tz: 'Europe/Istanbul' },
    { id: 'kl',      lat: 3.1390,  lng: 101.6869, tz: 'Asia/Kuala_Lumpur' },
    { id: 'london',  lat: 51.5074, lng: -0.1278,  tz: 'Europe/London' }
  ];
  var FARD = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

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
    if ((fajr === null || (method.ishaMinutes == null && isha === null))
        && sunrise !== null && sunset !== null) {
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
      asr: asrTime(), maghrib: maghrib, isha: isha
    };
    var offsets = method.offsets || {};
    Object.keys(out).forEach(function (k) {
      if (typeof out[k] === 'number') out[k] = Math.round(out[k] + (offsets[k] || 0));
    });
    return out;
  }

  /* ============ Settings (same keys as prayer.js) ============ */
  var SETTINGS_KEY = 'athar-prayer-settings';
  var ENABLED_KEY = 'athar-notify-enabled';
  var DAYS = 7;

  function settings() {
    var s = { cityId: 'dubai', lat: null, lng: null, method: 'uae', madhab: 'shafi' };
    try {
      var saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      if (saved && typeof saved === 'object') {
        Object.keys(s).forEach(function (k) {
          if (saved[k] !== undefined) s[k] = saved[k];
        });
      }
    } catch (e) {}
    if (!METHODS[s.method]) s.method = 'uae';
    if (s.madhab !== 'hanafi') s.madhab = 'shafi';
    return s;
  }
  function lang() {
    try { return localStorage.getItem('athar-lang') === 'en' ? 'en' : 'ar'; }
    catch (e) { return 'ar'; }
  }
  function isEnabled() {
    try { return localStorage.getItem(ENABLED_KEY) === '1'; } catch (e) { return false; }
  }
  function setEnabled(v) {
    try { localStorage.setItem(ENABLED_KEY, v ? '1' : '0'); } catch (e) {}
  }
  function deviceTz() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dubai'; }
    catch (e) { return 'Asia/Dubai'; }
  }
  function place(s) {
    var city = null;
    CITIES.forEach(function (c) { if (c.id === s.cityId) city = c; });
    if (city) return { lat: city.lat, lng: city.lng, tz: city.tz };
    if (typeof s.lat === 'number' && typeof s.lng === 'number') {
      return { lat: s.lat, lng: s.lng, tz: deviceTz() };
    }
    return { lat: CITIES[0].lat, lng: CITIES[0].lng, tz: CITIES[0].tz };
  }

  /* ============ Timezone helpers (copied from prayer.js) ============ */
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
  function epochFor(tz, date, minutes) {
    return Date.UTC(date.year, date.month - 1, date.day) + minutes * 60000
         - tzOffsetMinutes(tz, date.year, date.month, date.day) * 60000;
  }

  /* Upcoming fard prayers for the next DAYS days: [{key, at(epoch ms), id}].
     id is deterministic (YYYYMMDD*10 + prayer index, fits int32) so a
     reschedule can cancel exactly our own pending notifications. */
  function upcoming() {
    var s = settings(), p = place(s), now = Date.now();
    var today = dateInTz(p.tz, new Date(now));
    var out = [];
    for (var d = 0; d < DAYS; d++) {
      var dt = new Date(Date.UTC(today.year, today.month - 1, today.day + d));
      var date = { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1, day: dt.getUTCDate() };
      var times = computePrayerTimes({
        year: date.year, month: date.month, day: date.day,
        lat: p.lat, lng: p.lng,
        tzOffset: tzOffsetMinutes(p.tz, date.year, date.month, date.day),
        method: s.method, madhab: s.madhab,
        hijriMonth: hijriMonth(p.tz, new Date(epochFor(p.tz, date, 720)))
      });
      FARD.forEach(function (k, idx) {
        if (typeof times[k] !== 'number') return;
        var at = epochFor(p.tz, date, times[k]);
        if (at <= now + 30000) return; /* skip past / imminent */
        out.push({
          key: k, at: at,
          id: (date.year * 10000 + date.month * 100 + date.day) * 10 + idx
        });
      });
    }
    return out;
  }

  /* ============ Strings ============ */
  var T = {
    ar: {
      title: 'تنبيهات الأذان',
      fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
      notifTitle: function (p) { return 'حان وقت صلاة ' + p; },
      notifBody: function (p) { return 'الله أكبر — حان الآن وقت صلاة ' + p + '. الصلاة على وقتها.'; },
      enable: 'تفعيل تنبيهات الأذان', disable: 'إيقاف التنبيهات',
      nativeNote: 'يُجدول التطبيق تنبيهًا عند كل صلاة للسبعة أيام القادمة بصوت التنبيه الافتراضي في جهازك (لا يوجد ملف أذان صوتي داخل التطبيق حاليًا). افتح التطبيق من حين لآخر ليُجدّد الجدولة، وحدّث الموقع/طريقة الحساب من إعدادات المواقيت أعلاه.',
      nativeOn: function (n) { return 'مفعّلة: جُدول ' + n + ' تنبيهًا للسبعة أيام القادمة.'; },
      nativeOff: 'التنبيهات موقوفة.',
      nativeDenied: 'الإشعارات محظورة لأَثَر من إعدادات جهازك — فعّلها من الإعدادات ثم عد هنا.',
      nativeErr: 'تعذّرت جدولة التنبيهات على هذا الجهاز.',
      webNote: 'في المتصفح تعمل التنبيهات فقط ما دامت صفحة أَثَر مفتوحة أمامك — إغلاق التبويب أو المتصفح يوقفها، فهي ليست إشعارات تصل والجهاز مغلق. للتنبيهات الحقيقية عند كل أذان استخدم تطبيق أَثَر.',
      webOn: function (n) { return 'مفعّلة ما دامت الصفحة مفتوحة: ' + n + ' تنبيهًا قادمًا.'; },
      webOff: 'التنبيهات موقوفة.',
      webDenied: 'الإشعارات محظورة لهذا الموقع من إعدادات المتصفح.',
      webUnsupported: 'هذا المتصفح لا يدعم الإشعارات.',
      busy: 'جارٍ التفعيل…'
    },
    en: {
      title: 'Adhan notifications',
      fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha',
      notifTitle: function (p) { return 'Time for ' + p + ' prayer'; },
      notifBody: function (p) { return 'Allahu Akbar — it is now time for ' + p + '. Prayer on time.'; },
      enable: 'Enable adhan notifications', disable: 'Turn notifications off',
      nativeNote: 'The app schedules a notification at each prayer for the next 7 days, using your device\u2019s default notification sound (no adhan audio file is bundled in the app yet). Open the app now and then to refresh the schedule; location/method come from the prayer settings above.',
      nativeOn: function (n) { return 'On: ' + n + ' notifications scheduled for the next 7 days.'; },
      nativeOff: 'Notifications are off.',
      nativeDenied: 'Notifications are blocked for ATHAR in your device settings — allow them there, then come back.',
      nativeErr: 'Could not schedule notifications on this device.',
      webNote: 'In the browser, notifications only work while the ATHAR page stays open — closing the tab or browser stops them; they are not push notifications that arrive with the device closed. For real adhan alerts, use the ATHAR app.',
      webOn: function (n) { return 'On while this page stays open: ' + n + ' upcoming notifications.'; },
      webOff: 'Notifications are off.',
      webDenied: 'Notifications are blocked for this site in your browser settings.',
      webUnsupported: 'This browser does not support notifications.',
      busy: 'Enabling…'
    }
  };
  function t() { return T[lang()]; }

  /* ============ Capacitor bridge ============
     The site is plain scripts (no bundler), so @capacitor/core's JS is not
     loaded. The native layer injects window.Capacitor with nativePromise();
     if a future build does bundle the plugin JS, Plugins.LocalNotifications
     is used instead. */
  function cap() { return window.Capacitor || null; }
  function isNative() {
    var c = cap();
    if (!c) return false;
    if (typeof c.isNativePlatform === 'function') return !!c.isNativePlatform();
    return !!(c.Plugins && c.Plugins.LocalNotifications)
        || typeof c.nativePromise === 'function';
  }
  /* Returns a Promise, or null if no native bridge is reachable.
     viaPluginJS tells the caller whether Dates must stay Date objects
     (plugin JS) or become ISO strings (raw native bridge). */
  function capCall(method, options) {
    var c = cap();
    if (!c) return null;
    var plugin = c.Plugins && c.Plugins.LocalNotifications;
    if (plugin && typeof plugin[method] === 'function') {
      return { promise: plugin[method](options), viaPluginJS: true };
    }
    if (typeof c.nativePromise === 'function') {
      return { promise: c.nativePromise('LocalNotifications', method, options || {}),
               viaPluginJS: false };
    }
    return null;
  }

  var lastCount = 0;
  var statusOverride = '';

  function nativeSchedule() {
    var check = capCall('checkPermissions');
    if (!check) return Promise.reject(new Error('no-bridge'));
    return check.promise.then(function (perm) {
      if (!perm || perm.display !== 'granted') return { denied: true, count: 0 };
      return doNativeSchedule();
    });
  }
  function doNativeSchedule() {
    var items = upcoming();
    var pendingCall = capCall('getPending');
    var cancelStep = pendingCall
      ? pendingCall.promise.then(function (res) {
          var ours = ((res && res.notifications) || []).filter(function (n) {
            /* our deterministic ids: YYYYMMDD*10 + 0..4 */
            return typeof n.id === 'number' && n.id > 200000000 && (n.id % 10) < 5;
          }).map(function (n) { return { id: n.id }; });
          if (!ours.length) return null;
          var c = capCall('cancel', { notifications: ours });
          return c ? c.promise : null;
        }).catch(function () { return null; })
      : Promise.resolve(null);
    return cancelStep.then(function () {
      var strings = t();
      /* Probe which bridge form schedule() will take, to format `at`. */
      var probe = capCall('getPending');
      var viaPluginJS = !!(probe && probe.viaPluginJS);
      if (probe && probe.promise && probe.promise.catch) probe.promise.catch(function () {});
      var notifications = items.map(function (it) {
        var name = strings[it.key];
        return {
          id: it.id,
          title: strings.notifTitle(name),
          body: strings.notifBody(name),
          /* No `sound`: no adhan audio file is bundled; system default. */
          schedule: { at: viaPluginJS ? new Date(it.at) : new Date(it.at).toISOString(),
                      allowWhileIdle: true },
          extra: { prayer: it.key, source: 'athar-notify' }
        };
      });
      var call = capCall('schedule', { notifications: notifications });
      if (!call) throw new Error('no-bridge');
      return call.promise.then(function () {
        lastCount = notifications.length;
        return { denied: false, count: lastCount };
      });
    });
  }
  function nativeCancelAll() {
    var pendingCall = capCall('getPending');
    if (!pendingCall) return Promise.resolve();
    return pendingCall.promise.then(function (res) {
      var ours = ((res && res.notifications) || []).filter(function (n) {
        return typeof n.id === 'number' && n.id > 200000000 && (n.id % 10) < 5;
      }).map(function (n) { return { id: n.id }; });
      if (!ours.length) return null;
      var c = capCall('cancel', { notifications: ours });
      return c ? c.promise : null;
    }).catch(function () { return null; });
  }

  /* ============ Web fallback timers (page-open only) ============ */
  var webTimers = [];
  function clearWebTimers() {
    webTimers.forEach(function (id) { clearTimeout(id); });
    webTimers = [];
  }
  function webSchedule() {
    clearWebTimers();
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      lastCount = 0;
      return 0;
    }
    var items = upcoming();
    items.forEach(function (it) {
      var delay = it.at - Date.now();
      if (delay <= 0 || delay > 2147483647) return;
      webTimers.push(setTimeout(function () {
        var strings = t(), name = strings[it.key];
        try {
          if (navigator.serviceWorker && navigator.serviceWorker.controller
              && navigator.serviceWorker.ready) {
            navigator.serviceWorker.ready.then(function (reg) {
              reg.showNotification(strings.notifTitle(name),
                { body: strings.notifBody(name), tag: 'athar-adhan-' + it.key });
            }).catch(function () {
              new Notification(strings.notifTitle(name), { body: strings.notifBody(name) });
            });
          } else {
            new Notification(strings.notifTitle(name), { body: strings.notifBody(name) });
          }
        } catch (e) {}
      }, delay));
    });
    lastCount = webTimers.length;
    return lastCount;
  }

  /* ============ Enable / disable / reschedule ============ */
  function refresh() {
    /* Reschedule on open (and on prayer-settings change) while enabled. */
    if (!isEnabled()) { renderCard(); return; }
    if (isNative()) {
      nativeSchedule().then(function (res) {
        statusOverride = res.denied ? t().nativeDenied : '';
        renderCard();
      }).catch(function () { renderCard(); });
    } else {
      webSchedule();
      renderCard();
    }
  }

  function onToggle(btn) {
    var strings = t();
    if (isEnabled()) {
      setEnabled(false);
      statusOverride = '';
      clearWebTimers();
      lastCount = 0;
      if (isNative()) nativeCancelAll().then(renderCard, renderCard);
      else renderCard();
      return;
    }
    btn.disabled = true;
    btn.textContent = strings.busy;
    if (isNative()) {
      var req = capCall('requestPermissions');
      if (!req) {
        btn.disabled = false;
        statusOverride = strings.nativeErr;
        renderCard();
        return;
      }
      req.promise.then(function (perm) {
        if (!perm || perm.display !== 'granted') {
          statusOverride = strings.nativeDenied;
          renderCard();
          return null;
        }
        setEnabled(true);
        statusOverride = '';
        return doNativeSchedule().then(function () { renderCard(); });
      }).catch(function () {
        statusOverride = strings.nativeErr;
        renderCard();
      });
    } else {
      if (!('Notification' in window)) {
        statusOverride = strings.webUnsupported;
        renderCard();
        return;
      }
      Notification.requestPermission().then(function (perm) {
        if (perm !== 'granted') {
          statusOverride = strings.webDenied;
          renderCard();
          return;
        }
        setEnabled(true);
        statusOverride = '';
        webSchedule();
        renderCard();
      }).catch(function () {
        statusOverride = strings.webDenied;
        renderCard();
      });
    }
  }

  /* ============ UI card on #/prayer ============
     prayer.js re-renders #prayer innerHTML on route/settings changes, so
     re-inject whenever our card disappears (MutationObserver + route hook). */
  var card = null;
  function statusText() {
    var strings = t();
    if (statusOverride) return statusOverride;
    if (!isEnabled()) return isNative() ? strings.nativeOff : strings.webOff;
    return isNative() ? strings.nativeOn(lastCount) : strings.webOn(lastCount);
  }
  function renderCard() {
    var wrap = document.querySelector('#prayer .pt-wrap');
    if (!wrap) { card = null; return; }
    if (!card || !document.contains(card)) {
      card = document.createElement('div');
      card.className = 'pt-card';
      card.id = 'athar-notify-card';
      /* Insert before the closing disclaimer note if present, else append. */
      var notes = wrap.querySelectorAll(':scope > .pt-note');
      if (notes.length) wrap.insertBefore(card, notes[notes.length - 1]);
      else wrap.appendChild(card);
    }
    var strings = t();
    card.innerHTML = '';
    var h = document.createElement('div');
    h.style.cssText = 'font-weight:800;color:#065F46;font-size:16px;margin-bottom:8px';
    h.textContent = strings.title;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pt-btn' + (isEnabled() ? ' pt-btn-ghost' : '');
    btn.textContent = isEnabled() ? strings.disable : strings.enable;
    btn.addEventListener('click', function () { onToggle(btn); });
    var status = document.createElement('div');
    status.className = 'pt-msg';
    status.setAttribute('role', 'status');
    status.textContent = statusText();
    var note = document.createElement('p');
    note.className = 'pt-note';
    note.textContent = isNative() ? strings.nativeNote : strings.webNote;
    card.appendChild(h);
    card.appendChild(btn);
    card.appendChild(status);
    card.appendChild(note);
  }

  var observer = null;
  function watchPrayerPage() {
    var section = document.getElementById('prayer');
    if (!section || observer) return;
    observer = new MutationObserver(function () {
      if (location.hash.indexOf('#/prayer') === 0
          && !document.getElementById('athar-notify-card')) {
        renderCard();
      }
    });
    observer.observe(section, { childList: true, subtree: false });
  }

  /* Prayer settings changed (city/method/madhab/geo/manual) -> prayer.js
     rewrites localStorage and re-renders; catch it via storage events from
     other tabs plus a light check when returning to the prayer page. */
  var lastSettingsRaw = null;
  try { lastSettingsRaw = localStorage.getItem(SETTINGS_KEY); } catch (e) {}
  function settingsChanged() {
    var raw = null;
    try { raw = localStorage.getItem(SETTINGS_KEY); } catch (e) {}
    if (raw !== lastSettingsRaw) { lastSettingsRaw = raw; return true; }
    return false;
  }

  function onRoute() {
    watchPrayerPage();
    if (location.hash.indexOf('#/prayer') === 0) {
      /* prayer.js renders synchronously on hashchange (registered earlier);
         defer a tick so .pt-wrap exists, then inject + reschedule if the
         settings changed since last time. */
      setTimeout(function () {
        renderCard();
        if (settingsChanged() && isEnabled()) refresh();
      }, 0);
    }
  }
  window.addEventListener('hashchange', onRoute);
  window.addEventListener('storage', function (e) {
    if (e.key === SETTINGS_KEY && isEnabled()) { lastSettingsRaw = e.newValue; refresh(); }
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && isEnabled()) refresh();
  });

  /* Reschedule on open. */
  watchPrayerPage();
  onRoute();
  refresh();
})();
