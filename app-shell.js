/* ATHAR — native app shell layer (Capacitor / ?app=1 preview).
   Additive only: adds body.app-mode, a slim top bar, and a prayer hero
   card on home. No routes or existing behaviour are changed.
   prayer.js is an IIFE with no browser globals, so the next prayer is
   computed here from the same stored settings it uses
   (localStorage 'athar-prayer-settings', default Dubai / UAE method),
   with a compact version of the same NOAA solar calculation. */
(function () {
  'use strict';

  /* ---------- app-mode detection ---------- */
  var isNative = false;
  try {
    isNative = !!(window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform());
  } catch (e) { isNative = false; }
  var preview = false;
  try { preview = new URLSearchParams(location.search).get('app') === '1'; }
  catch (e) { preview = /[?&]app=1(?:&|$)/.test(location.search); }
  var appMode = isNative || preview;
  if (appMode && document.body) document.body.classList.add('app-mode');

  function lang() {
    try { return localStorage.getItem('athar-lang') === 'en' ? 'en' : 'ar'; }
    catch (e) { return 'ar'; }
  }
  var T = {
    ar: { next: 'الصلاة القادمة', in: 'بعد', tomorrow: 'غدًا', profile: 'ملفي',
          fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
          myLocation: 'موقعي الحالي', manual: 'إحداثيات يدوية', open: 'مواقيت الصلاة' },
    en: { next: 'Next prayer', in: 'in', tomorrow: 'tomorrow', profile: 'Profile',
          fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha',
          myLocation: 'My location', manual: 'Manual coordinates', open: 'Prayer times' }
  };

  /* ---------- slim top bar (app-mode only) ---------- */
  function hijriText() {
    var loc = lang() === 'en' ? 'en-u-ca-islamic-umalqura' : 'ar-SA-u-ca-islamic-umalqura';
    try {
      return new Intl.DateTimeFormat(loc,
        { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
    } catch (e) {
      try {
        return new Intl.DateTimeFormat(lang() === 'en' ? 'en-u-ca-islamic' : 'ar-SA-u-ca-islamic',
          { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
      } catch (e2) { return ''; }
    }
  }
  var topbarDate = null;
  function buildTopbar() {
    if (!appMode || document.querySelector('.app-topbar')) return;
    var bar = document.createElement('div');
    bar.className = 'app-topbar';
    var brand = document.createElement('a');
    brand.className = 'app-topbar-brand';
    brand.href = '#/home';
    var img = document.createElement('span');
    img.className = 'app-topbar-emblem'; img.setAttribute('aria-hidden','true');
    img.innerHTML = '<svg viewBox="0 0 48 48" fill="none"><polygon points="24,3 27.6,15.2 38.8,9.2 32.8,20.4 45,24 32.8,27.6 38.8,38.8 27.6,32.8 24,45 20.4,32.8 9.2,38.8 15.2,27.6 3,24 15.2,20.4 9.2,9.2 20.4,15.2" stroke="#B98A2F" stroke-width="1.5" stroke-linejoin="round"/><path d="M24 14.5v2M20.8 18.8h6.4l.9 3.2-1.1 7h-6l-1.1-7zM21.4 32h5.2" stroke="#B98A2F" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 21.8c1.1 1 1.1 2.5 0 3.5-1.1-1-1.1-2.5 0-3.5z" fill="#B98A2F"/></svg>';
    var name = document.createElement('strong');
    name.textContent = 'أَثَر';
    brand.appendChild(img); brand.appendChild(name);
    topbarDate = document.createElement('span');
    topbarDate.className = 'app-topbar-date';
    topbarDate.textContent = hijriText();
    var profile = document.createElement('a');
    profile.className = 'app-topbar-profile';
    profile.href = '#/profile';
    profile.setAttribute('aria-label', T[lang()].profile);
    profile.textContent = '👤';
    bar.appendChild(brand); bar.appendChild(topbarDate); bar.appendChild(profile);
    document.body.insertBefore(bar, document.body.firstChild);
  }

  /* ---------- prayer computation (mirrors prayer.js settings) ---------- */
  var CITIES = {
    dubai:    { ar: 'دبي', en: 'Dubai', lat: 25.2048, lng: 55.2708, tz: 'Asia/Dubai' },
    abudhabi: { ar: 'أبوظبي', en: 'Abu Dhabi', lat: 24.4539, lng: 54.3773, tz: 'Asia/Dubai' },
    sharjah:  { ar: 'الشارقة', en: 'Sharjah', lat: 25.3463, lng: 55.4209, tz: 'Asia/Dubai' },
    alain:    { ar: 'العين', en: 'Al Ain', lat: 24.2075, lng: 55.7447, tz: 'Asia/Dubai' },
    makkah:   { ar: 'مكة المكرمة', en: 'Makkah', lat: 21.3891, lng: 39.8579, tz: 'Asia/Riyadh' },
    madinah:  { ar: 'المدينة المنورة', en: 'Madinah', lat: 24.5247, lng: 39.5692, tz: 'Asia/Riyadh' },
    cairo:    { ar: 'القاهرة', en: 'Cairo', lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo' },
    amman:    { ar: 'عمّان', en: 'Amman', lat: 31.9454, lng: 35.9284, tz: 'Asia/Amman' },
    riyadh:   { ar: 'الرياض', en: 'Riyadh', lat: 24.7136, lng: 46.6753, tz: 'Asia/Riyadh' },
    istanbul: { ar: 'إسطنبول', en: 'Istanbul', lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul' },
    kl:       { ar: 'كوالالمبور', en: 'Kuala Lumpur', lat: 3.1390, lng: 101.6869, tz: 'Asia/Kuala_Lumpur' },
    london:   { ar: 'لندن', en: 'London', lat: 51.5074, lng: -0.1278, tz: 'Europe/London' }
  };
  var METHODS = {
    uae:       { fajr: 18.2, isha: 18.2, offsets: { dhuhr: 3, asr: 3, maghrib: 3 } },
    mwl:       { fajr: 18, isha: 17 },
    egyptian:  { fajr: 19.5, isha: 17.5 },
    ummalqura: { fajr: 18.5, ishaMinutes: 90, ishaMinutesRamadan: 120 },
    isna:      { fajr: 15, isha: 15 },
    karachi:   { fajr: 18, isha: 18 }
  };
  var FARD = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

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
    if (city) return { lat: city.lat, lng: city.lng, tz: city.tz, city: city };
    if (isFinite(s.lat) && isFinite(s.lng) && s.lat !== null && s.lng !== null) {
      var tz = 'Asia/Dubai';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz; } catch (e) {}
      return { lat: +s.lat, lng: +s.lng, tz: tz, city: null, custom: s.cityId };
    }
    var d = CITIES.dubai;
    return { lat: d.lat, lng: d.lng, tz: d.tz, city: d };
  }

  function rad(d) { return d * Math.PI / 180; }
  function deg(r) { return r * 180 / Math.PI; }
  function norm360(d) { return ((d % 360) + 360) % 360; }
  function sunPosition(jd) {
    var Tt = (jd - 2451545.0) / 36525;
    var L0 = norm360(280.46646 + Tt * (36000.76983 + 0.0003032 * Tt));
    var M = 357.52911 + Tt * (35999.05029 - 0.0001537 * Tt);
    var e = 0.016708634 - Tt * (0.000042037 + 0.0000001267 * Tt);
    var C = Math.sin(rad(M)) * (1.914602 - Tt * (0.004817 + 0.000014 * Tt))
          + Math.sin(rad(2 * M)) * (0.019993 - 0.000101 * Tt)
          + Math.sin(rad(3 * M)) * 0.000289;
    var lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(rad(125.04 - 1934.136 * Tt));
    var eps0 = 23 + (26 + (21.448 - Tt * (46.815 + Tt * (0.00059 - Tt * 0.001813))) / 60) / 60;
    var eps = eps0 + 0.00256 * Math.cos(rad(125.04 - 1934.136 * Tt));
    var decl = deg(Math.asin(Math.sin(rad(eps)) * Math.sin(rad(lambda))));
    var y = Math.pow(Math.tan(rad(eps / 2)), 2);
    var eqTime = 4 * deg(y * Math.sin(rad(2 * L0)) - 2 * e * Math.sin(rad(M))
      + 4 * e * y * Math.sin(rad(M)) * Math.cos(rad(2 * L0))
      - 0.5 * y * y * Math.sin(rad(4 * L0)) - 1.25 * e * e * Math.sin(rad(2 * M)));
    return { decl: decl, eqTime: eqTime };
  }

  /* Minutes from local midnight per fard prayer, or null (polar). */
  function computeTimes(date, p, s, hijriMonth) {
    var method = METHODS[s.method] || METHODS.uae;
    var dayStartJD = Date.UTC(date.year, date.month - 1, date.day) / 86400000 + 2440587.5;
    var tzOff = tzOffsetMinutes(p.tz, date.year, date.month, date.day);
    function sunAt(localMinutes) { return sunPosition(dayStartJD + (localMinutes - tzOff) / 1440); }
    function solarNoon(localMinutes) { return 720 - 4 * p.lng - sunAt(localMinutes).eqTime + tzOff; }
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
    var isha = method.ishaMinutes
      ? (sunset === null ? null
         : sunset + (hijriMonth === 9 ? method.ishaMinutesRamadan : method.ishaMinutes))
      : timeAtAltitude(-method.isha, false, 1200);
    /* High-latitude fallback: angle-based portion of the night. */
    if ((fajr === null || isha === null) && sunrise !== null && sunset !== null) {
      var night = 1440 - (sunset - sunrise);
      if (fajr === null) fajr = sunrise - (method.fajr / 60) * night;
      if (isha === null && !method.ishaMinutes) isha = sunset + (method.isha / 60) * night;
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
    var out = { fajr: fajr, dhuhr: solarNoon(720), asr: asr, maghrib: sunset, isha: isha };
    if (method.offsets) {
      Object.keys(method.offsets).forEach(function (k) {
        if (out[k] !== null && out[k] !== undefined) out[k] += method.offsets[k];
      });
    }
    FARD.forEach(function (k) { out[k] = out[k] === null ? null : Math.round(out[k]); });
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

  function nextPrayer(now) {
    var s = settings(), p = place(s);
    var today = dateInTz(p.tz, now);
    function timesFor(date) { return computeTimes(date, p, s, hijriMonthOf(p.tz, date)); }
    var times = timesFor(today), next = null, prevAt = null;
    FARD.forEach(function (k) {
      if (times[k] === null) return;
      var at = epochFor(p.tz, today, times[k]);
      if (at <= now.getTime()) prevAt = at;
      else if (!next) next = { key: k, at: at, tomorrow: false };
    });
    if (next && prevAt === null) {
      var yst = new Date(Date.UTC(today.year, today.month - 1, today.day - 1));
      var yDate = { year: yst.getUTCFullYear(), month: yst.getUTCMonth() + 1, day: yst.getUTCDate() };
      var yTimes = timesFor(yDate);
      if (yTimes.isha !== null) prevAt = epochFor(p.tz, yDate, yTimes.isha);
    }
    if (!next) {
      var tmr = new Date(Date.UTC(today.year, today.month - 1, today.day + 1));
      var tDate = { year: tmr.getUTCFullYear(), month: tmr.getUTCMonth() + 1, day: tmr.getUTCDate() };
      var tTimes = timesFor(tDate);
      if (tTimes.fajr !== null) {
        next = { key: 'fajr', at: epochFor(p.tz, tDate, tTimes.fajr), tomorrow: true };
      }
    }
    if (next) next.prevAt = prevAt;
    return { next: next, place: p, settings: s };
  }

  /* ---------- prayer hero card on home ---------- */
  var card = null, els = {}, current = null;
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function buildCard() {
    var home = document.getElementById('home');
    if (!home || document.getElementById('appPrayerHero')) return;
    card = el('a', 'app-prayer-hero');
    card.id = 'appPrayerHero';
    card.href = '#/prayer';
    var main = el('span', 'app-prayer-main');
    els.label = el('small', 'app-prayer-label');
    els.name = el('strong', 'app-prayer-name');
    els.place = el('small', 'app-prayer-place');
    main.appendChild(els.label); main.appendChild(els.name); main.appendChild(els.place);
    var side = el('span', 'app-prayer-side');
    els.time = el('strong', 'app-prayer-time');
    side.appendChild(els.time);
    els.ring = el('span', 'app-prayer-ring');
    els.count = el('small', 'app-prayer-count');
    els.ring.appendChild(els.count);
    var chev = el('span', 'app-prayer-chev', '‹');
    chev.setAttribute('aria-hidden', 'true');
    card.appendChild(main); card.appendChild(side); card.appendChild(els.ring); card.appendChild(chev);
    var daily = document.getElementById('dailySection');
    if (daily && daily.parentNode === home) home.insertBefore(card, daily);
    else home.appendChild(card);
  }
  function fmtCountdown(ms) {
    var sec = Math.max(0, Math.floor(ms / 1000));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    return h + ':' + pad(m) + ':' + pad(s);
  }
  function paintRing() {
    if (!els.ring || !current || !current.next) return;
    var total = current.next.prevAt ? (current.next.at - current.next.prevAt) : 6 * 3600000;
    var done = total - (current.next.at - Date.now());
    var pct = Math.max(0, Math.min(100, total > 0 ? (done / total) * 100 : 0));
    els.ring.style.setProperty('--ring-pct', pct.toFixed(1));
  }
  function renderCard() {
    if (!card) buildCard();
    if (!card) return;
    var lg = lang(), t = T[lg];
    current = nextPrayer(new Date());
    card.setAttribute('aria-label', t.open);
    if (!current.next) { /* polar / unavailable: plain link card */
      els.label.textContent = t.open;
      els.name.textContent = t.open;
      els.place.textContent = ''; els.time.textContent = ''; els.count.textContent = '';
      return;
    }
    var p = current.place;
    els.label.textContent = t.next + (current.next.tomorrow ? ' · ' + t.tomorrow : '');
    els.name.textContent = t[current.next.key];
    els.place.textContent = p.city ? p.city[lg]
      : (current.settings.cityId === 'geo' ? t.myLocation : t.manual);
    try {
      els.time.textContent = new Intl.DateTimeFormat(lg === 'en' ? 'en-GB' : 'ar-EG',
        { timeZone: p.tz, hour: 'numeric', minute: '2-digit' }).format(new Date(current.next.at));
    } catch (e) { els.time.textContent = ''; }
    els.count.textContent = fmtCountdown(current.next.at - Date.now());
    paintRing();
  }
  function tick() {
    var home = document.getElementById('home');
    if (!home || !home.classList.contains('active')) return;
    if (!current || !current.next || Date.now() >= current.next.at) { renderCard(); return; }
    if (els.count) {
      els.count.textContent = fmtCountdown(current.next.at - Date.now());
      paintRing();
    }
  }

  /* ---------- page transition on hashchange ---------- */
  function animatePage() {
    requestAnimationFrame(function () {
      var page = document.querySelector('section.page.active');
      if (!page) return;
      page.classList.remove('app-page-enter');
      void page.offsetWidth; /* restart the animation */
      page.classList.add('app-page-enter');
    });
  }


  /* ---------- village stays on website only (Saidmuhsin 2026-12-19) ---------- */
  function hideVillageInApp() {
    if (!appMode) return;
    // bottom tab: village -> worship
    var tab = document.querySelector('.bottom-nav a[data-page-link="village"]');
    if (tab) {
      tab.setAttribute('href', '#/worship');
      tab.setAttribute('data-page-link', 'worship');
      tab.innerHTML = '<span>🌙</span><small>عبادة</small>';
    }
    // hide village / open-world links everywhere in app
    document.querySelectorAll('a[href="#/village"], a[href^="#/village/"], a[href*="open-world"]').forEach(function (a) {
      if (a.closest('.bottom-nav')) return;
      a.style.display = 'none';
    });
    // small external button on home
    if (!document.getElementById('villageWebBtn')) {
      var host = document.querySelector('#page-home .home-hubs') || document.querySelector('#page-home');
      if (host) {
        var b = document.createElement('a');
        b.id = 'villageWebBtn';
        b.href = 'https://athar-phi-lake.vercel.app/#/village';
        b.target = '_blank'; b.rel = 'noopener';
        b.textContent = '🏜️ قرية أَثَر بالموقع ↗';
        b.style.cssText = 'display:block;text-align:center;margin:14px auto;padding:12px 18px;max-width:420px;border-radius:16px;background:var(--surface,#fff);border:1px solid rgba(20,38,76,.22);color:#14264C;font-weight:700;text-decoration:none';
        host.parentNode.insertBefore(b, host.nextSibling);
      }
    }
    // if user lands on village route in app, send home
    if (location.hash.indexOf('#/village') === 0) location.hash = '#/home';
  }

  /* ---------- init ---------- */
  function init() {
    if (appMode && document.body) document.body.classList.add('app-mode');
    buildTopbar();
    hideVillageInApp();
    buildCard();
    renderCard();
    setInterval(tick, 1000);
    /* Refresh Hijri date + prayer when returning to home (settings may
       have changed on #/prayer, or the day may have rolled over). */
    window.addEventListener('hashchange', function () {
      animatePage();
      hideVillageInApp();
      if (topbarDate) topbarDate.textContent = hijriText();
      if (!location.hash || location.hash.indexOf('#/home') === 0) renderCard();
    });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        if (topbarDate) topbarDate.textContent = hijriText();
        renderCard();
      }
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
