/* ATHAR — hub grouping (item 1) + first-run onboarding (item 8)
   + lazy village loader (item 10, web part).
   Self-contained: no edits to index.html / app.js / prayer.js needed
   beyond ONE script tag (see integration note at the bottom).

   1) Worship hub grouping
      The original `#worship .hub-tiles` element is KEPT (every module
      re-queries it and appends / guards with querySelector inside it),
      and four group wrappers are inserted inside it. Existing tile
      nodes are MOVED (never cloned) into their group by href route,
      so module-held references, ids and innerHTML re-renders keep
      working. The daily-name card (.nd-daily, inserted by
      names-duas.js BEFORE .hub-tiles) is a sibling, never touched.
      Village tiles (#/village) are left exactly where they are —
      app-shell.js owns hiding them in-app.
      Unknown routes fall into the last group (مواسم وتحديات).
      Idempotent: a run that finds everything already in place
      performs zero DOM writes. Runs on DOMContentLoaded, a few
      short retries, a brief MutationObserver (modules append tiles
      at load), and again whenever #/worship is entered or the
      language button is tapped (headers re-localise).
      Manual re-run: window.ATHAR_HUB.group()

   8) First-run onboarding (3 steps: city → madhab → goal)
      Storage (compatible with prayer.js, inspected 2026-12-19):
        athar-prayer-settings  JSON {cityId, lat, lng, method,
                               madhab, remind, remindMin} — MERGED,
                               existing method/remind fields preserved.
                               cityId values are prayer.js CITIES ids;
                               manual coordinates use cityId "custom"
                               + lat/lng, which prayer.js place()
                               already treats as a custom location
                               (device timezone).
        athar-onboarding-done  "1" once finished OR skipped; the
                               modal then never auto-shows again.
        athar-onboarding-goal  "hifz" | "wird" | "adhkar" | "prayer"
        athar-onboarding       JSON summary {cityId, madhab, goal}
      Reopen any time: window.ATHAR_ONBOARDING.open()
      NOTE: prayer.js reads its settings once at script load, so if
      the chosen city/madhab differ from what was stored before, we
      reload once after finishing (hash preserved) so prayer times
      are right immediately. Set window.ATHAR_ONBOARDING_NO_RELOAD
      = true before this file loads to opt out (parent may instead
      listen for the "athar-onboarding-done" CustomEvent).

  10) Lazy village (web)
      window.ATHAR_LAZY_VILLAGE() -> Promise<window.AtharVillage3D>
      Loads village3d.js (274 KB) on first need only: when the
      #/village route is opened, or when a village link is hovered /
      focused (prefetch). If AtharVillage3D is already present
      (static script tag still in index.html) it resolves instantly
      and injects nothing. Override the URL with
      window.ATHAR_VILLAGE_SRC before this file loads.
      Parent integration: remove the static village3d.js script tag
      and add this file's tag instead (snippet at the bottom).
      app.js guards every AtharVillage3D use, so the village falls
      back to the 2D canvas until the script lands; for a seamless
      first open, app.js village-open could await
      ATHAR_LAZY_VILLAGE() then re-render. Keep village3d.js in the
      service-worker cache list so offline village still works. */
(function () {
  "use strict";

  function lang() {
    try { return localStorage.getItem("athar-lang") === "en" ? "en" : "ar"; }
    catch (e) { return "ar"; }
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ================================================================
     1) Worship hub grouping
     ================================================================ */
  var GROUPS = [
    { id: "prayer",  icon: "🕌", ar: "صلاة",            en: "Prayer" },
    { id: "quran",   icon: "📖", ar: "قرآن وحفظ",       en: "Quran & Memorization" },
    { id: "adhkar",  icon: "📿", ar: "أذكار",           en: "Adhkar" },
    { id: "seasons", icon: "🌙", ar: "مواسم وتحديات",   en: "Seasons & Challenges" }
  ];
  /* route (first segment after #/) -> group id; array order inside
     each group is the display order. Anything unlisted -> seasons. */
  var ROUTE_GROUP = {
    /* صلاة */
    "prayer": "prayer", "qibla": "prayer", "mosque": "prayer",
    /* قرآن وحفظ */
    "quran": "quran", "hifz-quiz": "quran", "review": "quran",
    "audio-lessons": "quran", "search": "quran",
    /* أذكار (kids = short adhkar with counter; dua-poster/names here) */
    "adhkar": "adhkar", "adhkar-plus": "adhkar", "tasbih": "adhkar",
    "names": "adhkar", "dua-poster": "adhkar", "kids": "adhkar",
    /* مواسم وتحديات */
    "ramadan": "seasons", "fajr40": "seasons", "hijri": "seasons",
    "worship-year": "seasons", "tools": "seasons", "sadaqah": "seasons",
    "stats": "seasons"
  };
  var ORDER = [
    "prayer", "qibla", "mosque",
    "quran", "home-wird", "hifz-quiz", "review", "audio-lessons", "search",
    "adhkar", "adhkar-plus", "tasbih", "names", "dua-poster", "kids", "home-benefit",
    "ramadan", "fajr40", "hijri", "worship-year", "tools", "sadaqah", "stats"
  ];

  function tileRoute(tile) {
    var href = tile.getAttribute("href") || "";
    var m = href.match(/^#\/([a-z0-9-]+)/i);
    return m ? m[1].toLowerCase() : "";
  }
  /* The two static #/home tiles are told apart by their i18n key:
     daily wird -> Quran group, daily benefit -> Adhkar group. */
  function tileKey(tile) {
    var route = tileRoute(tile);
    if (route === "home") {
      if (tile.querySelector('[data-i18n="wird_h"]')) return "home-wird";
      if (tile.querySelector('[data-i18n="benefit_h"]')) return "home-benefit";
      return "home-benefit";
    }
    return route;
  }
  function tileGroupId(tile) {
    var key = tileKey(tile);
    if (key === "home-wird") return "quran";
    if (key === "home-benefit") return "adhkar";
    return ROUTE_GROUP[key] || "seasons"; /* unknown -> last section */
  }

  var grouping = false;
  function groupTiles() {
    if (grouping) return false;
    var hub = document.querySelector("#worship .hub-tiles");
    if (!hub) return false;
    grouping = true;
    try {
      var l = lang();
      /* Ensure the four group wrappers, in order, inside the hub. */
      var grids = {};
      GROUPS.forEach(function (g) {
        var wrap = hub.querySelector(':scope > .ho-group[data-ho-group="' + g.id + '"]');
        if (!wrap) {
          wrap = document.createElement("div");
          wrap.className = "ho-group";
          wrap.setAttribute("data-ho-group", g.id);
          wrap.innerHTML = '<h3 class="ho-group-h"></h3><div class="ho-group-grid"></div>';
          hub.appendChild(wrap);
        }
        var head = wrap.querySelector(".ho-group-h");
        var label = g.icon + " " + (l === "en" ? g.en : g.ar);
        if (head.textContent !== label) head.textContent = label;
        grids[g.id] = wrap.querySelector(".ho-group-grid");
      });
      /* Keep wrapper order stable even if a module inserted tiles
         with insertBefore(firstChild) etc. Only re-append a wrapper
         when it is not already after the previous one. */
      var prev = null;
      GROUPS.forEach(function (g) {
        var wrap = grids[g.id].parentNode;
        if (prev && !(prev.compareDocumentPosition(wrap) & 4 /* FOLLOWING */)) {
          hub.appendChild(wrap);
        }
        prev = wrap;
      });

      /* Collect tiles: direct children of the hub (fresh module
         appends) + tiles already inside our grids (re-sort). */
      var tiles = [];
      Array.prototype.forEach.call(hub.children, function (el) {
        if (el.classList && el.classList.contains("ho-group")) {
          Array.prototype.forEach.call(
            el.querySelectorAll(".ho-group-grid > a, .ho-group-grid > .home-tile"),
            function (a) { tiles.push(a); });
        } else if ((el.getAttribute("href") || "").indexOf("#/") === 0 ||
                   (el.classList && el.classList.contains("home-tile"))) {
          tiles.push(el);
        }
        /* anything else (non-tile node) is left exactly as found */
      });

      var byGroup = { prayer: [], quran: [], adhkar: [], seasons: [] };
      tiles.forEach(function (tile, i) {
        if (tileRoute(tile) === "village") return; /* app owns it */
        tile.__hoSeq = i;
        byGroup[tileGroupId(tile)].push(tile);
      });

      GROUPS.forEach(function (g) {
        var want = byGroup[g.id].sort(function (a, b) {
          var oa = ORDER.indexOf(tileKey(a)), ob = ORDER.indexOf(tileKey(b));
          if (oa < 0) oa = 999; if (ob < 0) ob = 999;
          return oa !== ob ? oa - ob : a.__hoSeq - b.__hoSeq;
        });
        var grid = grids[g.id];
        var have = Array.prototype.slice.call(grid.children);
        var same = have.length === want.length &&
          have.every(function (el, i) { return el === want[i]; });
        if (!same) want.forEach(function (tile) { grid.appendChild(tile); });
        var wrap = grid.parentNode;
        var empty = want.length === 0;
        if (wrap.classList.contains("ho-empty") !== empty) {
          wrap.classList.toggle("ho-empty", empty);
        }
      });
      if (!hub.classList.contains("ho-grouped")) hub.classList.add("ho-grouped");
      return true;
    } finally {
      grouping = false;
    }
  }

  var observer = null, observerTimer = null, regroupTimer = null;
  function scheduleGroup() {
    if (regroupTimer) return;
    regroupTimer = setTimeout(function () { regroupTimer = null; groupTiles(); }, 60);
  }
  function watchHubBriefly() {
    var hub = document.querySelector("#worship .hub-tiles");
    if (!hub || observer || typeof MutationObserver === "undefined") return;
    /* childList only (not subtree): catches module tile appends,
       ignores the innerHTML re-renders inside tiles. Our own moves
       re-trigger it once, then the idempotent run writes nothing. */
    observer = new MutationObserver(scheduleGroup);
    observer.observe(hub, { childList: true });
    observerTimer = setTimeout(function () {
      if (observer) observer.disconnect();
      observer = null;
    }, 20000);
  }

  window.ATHAR_HUB = { group: groupTiles };

  /* ================================================================
     10) Lazy village loader
     ================================================================ */
  var villagePromise = null;
  function loadVillage() {
    if (window.AtharVillage3D) return Promise.resolve(window.AtharVillage3D);
    if (villagePromise) return villagePromise;
    villagePromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = window.ATHAR_VILLAGE_SRC || "village3d.js";
      s.async = true;
      s.onload = function () {
        if (window.AtharVillage3D) resolve(window.AtharVillage3D);
        else { villagePromise = null; reject(new Error("village3d.js loaded without AtharVillage3D")); }
      };
      s.onerror = function () {
        villagePromise = null; /* allow a later retry */
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(new Error("failed to load " + s.src));
      };
      document.head.appendChild(s);
    });
    return villagePromise;
  }
  loadVillage.load = loadVillage;
  Object.defineProperty(loadVillage, "loaded", {
    get: function () { return !!window.AtharVillage3D; }
  });
  window.ATHAR_LAZY_VILLAGE = loadVillage;

  function isVillageRoute() { return /^#\/village(\/|$|\?)/.test(location.hash || ""); }
  function maybeLoadVillage() {
    if (isVillageRoute()) loadVillage().catch(function () { /* 2D fallback stays */ });
  }
  /* Prefetch on intent: hover/focus/touch of any village link. */
  ["pointerover", "focusin", "touchstart"].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#/village"]') : null;
      if (a) loadVillage().catch(function () {});
    }, { passive: true, capture: true });
  });

  /* ================================================================
     8) First-run onboarding
     ================================================================ */
  /* Exact ids/names from prayer.js CITIES (inspected, not guessed). */
  var CITIES = [
    { id: "dubai",    ar: "دبي",             en: "Dubai" },
    { id: "abudhabi", ar: "أبوظبي",          en: "Abu Dhabi" },
    { id: "sharjah",  ar: "الشارقة",         en: "Sharjah" },
    { id: "alain",    ar: "العين",           en: "Al Ain" },
    { id: "makkah",   ar: "مكة المكرمة",     en: "Makkah" },
    { id: "madinah",  ar: "المدينة المنورة", en: "Madinah" },
    { id: "cairo",    ar: "القاهرة",         en: "Cairo" },
    { id: "amman",    ar: "عمّان",           en: "Amman" },
    { id: "riyadh",   ar: "الرياض",          en: "Riyadh" },
    { id: "istanbul", ar: "إسطنبول",         en: "Istanbul" },
    { id: "kl",       ar: "كوالالمبور",      en: "Kuala Lumpur" },
    { id: "london",   ar: "لندن",            en: "London" }
  ];
  var GOALS = [
    { id: "hifz",   icon: "📖", ar: "حفظ القرآن",        en: "Memorize Quran" },
    { id: "wird",   icon: "🌿", ar: "ورد يومي",          en: "Daily wird" },
    { id: "adhkar", icon: "📿", ar: "الأذكار كل يوم",    en: "Daily adhkar" },
    { id: "prayer", icon: "🕌", ar: "الصلاة على وقتها",  en: "Prayer on time" }
  ];
  var T = {
    ar: {
      welcome: "أهلًا بك في أَثَر 🌙", stepOf: function (a, b) { return "خطوة " + a + " من " + b; },
      cityH: "أين تسكن؟", citySub: "لنحسب مواقيت الصلاة والقبلة بدقة لمدينتك.",
      manual: "إحداثيات يدوية", lat: "خط العرض", lng: "خط الطول",
      manualErr: "أدخل خط عرض بين ‎-90 و90 وخط طول بين ‎-180 و180.",
      madhabH: "وقت العصر", madhabSub: "يختلف وقت العصر باختلاف المذهب — اختر ما تتبعه.",
      shafi: "الشافعي", shafiSub: "المثل الأول (الإمارات والخليج غالبًا)",
      hanafi: "الحنفي", hanafiSub: "المثلان",
      goalH: "ما هدفك الأهم؟", goalSub: "سنركّز تذكيراتك واقتراحاتك عليه. يمكنك تغييره لاحقًا.",
      next: "التالي", back: "رجوع", skip: "تخطّي", finish: "ابدأ 🌙"
    },
    en: {
      welcome: "Welcome to ATHAR 🌙", stepOf: function (a, b) { return "Step " + a + " of " + b; },
      cityH: "Where do you live?", citySub: "So prayer times and qibla are accurate for your city.",
      manual: "Manual coordinates", lat: "Latitude", lng: "Longitude",
      manualErr: "Enter a latitude between -90 and 90 and a longitude between -180 and 180.",
      madhabH: "Asr time", madhabSub: "Asr differs by madhab — pick the one you follow.",
      shafi: "Shafi'i", shafiSub: "First shadow (UAE & Gulf usually)",
      hanafi: "Hanafi", hanafiSub: "Double shadow",
      goalH: "Your main goal?", goalSub: "We'll focus reminders and suggestions on it. Changeable later.",
      next: "Next", back: "Back", skip: "Skip", finish: "Start 🌙"
    }
  };

  var DONE_KEY = "athar-onboarding-done";
  var overlay = null, step = 0, sel = { cityId: "dubai", madhab: "shafi", goal: "wird" };
  var lastFocus = null;

  function readPrayerSettings() {
    try {
      var s = JSON.parse(lsGet("athar-prayer-settings") || "null");
      return (s && typeof s === "object") ? s : {};
    } catch (e) { return {}; }
  }
  function prefill() {
    var s = readPrayerSettings();
    var known = CITIES.some(function (c) { return c.id === s.cityId; });
    sel.cityId = known ? s.cityId : (s.cityId ? "custom" : "dubai");
    sel.madhab = s.madhab === "hanafi" ? "hanafi" : "shafi";
    var g = lsGet("athar-onboarding-goal");
    if (GOALS.some(function (x) { return x.id === g; })) sel.goal = g;
    return s;
  }

  function buildModal() {
    if (overlay) return overlay;
    overlay = document.createElement("div");
    overlay.className = "ho-overlay";
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="ho-modal" role="dialog" aria-modal="true" aria-labelledby="hoTitle">' +
        '<div class="ho-dots" aria-hidden="true"><span></span><span></span><span></span></div>' +
        '<p class="ho-step" id="hoStep"></p>' +
        '<h2 class="ho-title" id="hoTitle"></h2>' +
        '<p class="ho-sub" id="hoSub"></p>' +
        '<div class="ho-body" id="hoBody"></div>' +
        '<p class="ho-err" id="hoErr" role="alert" hidden></p>' +
        '<div class="ho-actions">' +
          '<button type="button" class="btn ghost ho-skip" id="hoSkip"></button>' +
          '<span class="ho-spacer"></span>' +
          '<button type="button" class="btn ghost" id="hoBack"></button>' +
          '<button type="button" class="btn gold" id="hoNext"></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    overlay.querySelector("#hoSkip").addEventListener("click", skip);
    overlay.querySelector("#hoBack").addEventListener("click", function () {
      if (step > 0) { step--; renderStep(); }
    });
    overlay.querySelector("#hoNext").addEventListener("click", next);
    overlay.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); skip(); }
      if (e.key === "Tab") { /* keep focus inside the modal */
        var f = overlay.querySelectorAll("button:not([hidden]), input:not([hidden])");
        var list = Array.prototype.filter.call(f, function (el) {
          return el.offsetParent !== null || el === document.activeElement;
        });
        if (!list.length) return;
        var first = list[0], last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    return overlay;
  }

  function chip(value, label, sub, group) {
    var on = sel[group] === value;
    return '<button type="button" class="ho-chip' + (on ? " on" : "") +
      '" data-ho-group="' + group + '" data-ho-value="' + esc(value) +
      '" aria-pressed="' + on + '"><strong>' + esc(label) + "</strong>" +
      (sub ? "<small>" + esc(sub) + "</small>" : "") + "</button>";
  }

  function renderStep() {
    var l = lang(), t = T[l];
    overlay.setAttribute("dir", l === "en" ? "ltr" : "rtl");
    overlay.querySelector("#hoStep").textContent = t.welcome + " · " + t.stepOf(step + 1, 3);
    Array.prototype.forEach.call(overlay.querySelectorAll(".ho-dots span"), function (d, i) {
      d.className = i <= step ? "on" : "";
    });
    var title = overlay.querySelector("#hoTitle");
    var sub = overlay.querySelector("#hoSub");
    var body = overlay.querySelector("#hoBody");
    var err = overlay.querySelector("#hoErr");
    err.hidden = true;
    var s = readPrayerSettings();

    if (step === 0) {
      title.textContent = t.cityH; sub.textContent = t.citySub;
      body.innerHTML = '<div class="ho-chips ho-chips-cities">' +
        CITIES.map(function (c) { return chip(c.id, l === "en" ? c.en : c.ar, "", "cityId"); }).join("") +
        chip("custom", "📍 " + t.manual, "", "cityId") + "</div>" +
        '<div class="ho-manual" id="hoManual"' + (sel.cityId === "custom" ? "" : " hidden") + ">" +
          '<label>' + esc(t.lat) + '<input id="hoLat" type="number" step="any" min="-90" max="90" inputmode="decimal" value="' +
            (s.lat == null ? "" : esc(s.lat)) + '"></label>' +
          '<label>' + esc(t.lng) + '<input id="hoLng" type="number" step="any" min="-180" max="180" inputmode="decimal" value="' +
            (s.lng == null ? "" : esc(s.lng)) + '"></label>' +
        "</div>";
    } else if (step === 1) {
      title.textContent = t.madhabH; sub.textContent = t.madhabSub;
      body.innerHTML = '<div class="ho-chips ho-chips-2">' +
        chip("shafi", t.shafi, t.shafiSub, "madhab") +
        chip("hanafi", t.hanafi, t.hanafiSub, "madhab") + "</div>";
    } else {
      title.textContent = t.goalH; sub.textContent = t.goalSub;
      body.innerHTML = '<div class="ho-chips ho-chips-2">' +
        GOALS.map(function (g) {
          return chip(g.id, g.icon + " " + (l === "en" ? g.en : g.ar), "", "goal");
        }).join("") + "</div>";
    }

    Array.prototype.forEach.call(body.querySelectorAll(".ho-chip"), function (btn) {
      btn.addEventListener("click", function () {
        sel[btn.getAttribute("data-ho-group")] = btn.getAttribute("data-ho-value");
        renderStep();
        var again = body.querySelector(
          '[data-ho-value="' + sel[btn.getAttribute("data-ho-group")] + '"]');
        if (again) again.focus();
      });
    });

    var skipBtn = overlay.querySelector("#hoSkip");
    var backBtn = overlay.querySelector("#hoBack");
    var nextBtn = overlay.querySelector("#hoNext");
    skipBtn.textContent = t.skip;
    backBtn.textContent = t.back;
    backBtn.hidden = step === 0;
    nextBtn.textContent = step === 2 ? t.finish : t.next;
  }

  function validManual() {
    if (sel.cityId !== "custom") return true;
    var latEl = overlay.querySelector("#hoLat"), lngEl = overlay.querySelector("#hoLng");
    var lat = parseFloat(latEl && latEl.value), lng = parseFloat(lngEl && lngEl.value);
    var ok = isFinite(lat) && isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
    if (!ok) {
      var err = overlay.querySelector("#hoErr");
      err.textContent = T[lang()].manualErr;
      err.hidden = false;
      if (latEl) latEl.focus();
    }
    return ok;
  }

  function next() {
    if (step === 0 && !validManual()) return;
    if (step < 2) { step++; renderStep(); focusFirst(); return; }
    finish();
  }

  function finish() {
    var before = readPrayerSettings();
    var settings = {};
    Object.keys(before).forEach(function (k) { settings[k] = before[k]; });
    if (settings.method == null) settings.method = "uae";
    if (settings.remind == null) settings.remind = false;
    if (settings.remindMin == null) settings.remindMin = 10;
    settings.cityId = sel.cityId;
    settings.madhab = sel.madhab;
    if (sel.cityId === "custom") {
      settings.lat = Math.round(parseFloat(overlay.querySelector("#hoLat").value) * 10000) / 10000;
      settings.lng = Math.round(parseFloat(overlay.querySelector("#hoLng").value) * 10000) / 10000;
    } else {
      settings.lat = null; settings.lng = null;
    }
    lsSet("athar-prayer-settings", JSON.stringify(settings));
    lsSet("athar-onboarding-goal", sel.goal);
    lsSet("athar-onboarding", JSON.stringify({
      cityId: sel.cityId, madhab: sel.madhab, goal: sel.goal,
      lat: settings.lat, lng: settings.lng
    }));
    lsSet(DONE_KEY, "1");
    close();
    try {
      document.dispatchEvent(new CustomEvent("athar-onboarding-done", {
        detail: { cityId: sel.cityId, madhab: sel.madhab, goal: sel.goal }
      }));
    } catch (e) {}
    /* prayer.js cached its settings at load; reload once if the
       effective city/madhab actually changed (see header note). */
    var changed = (before.cityId || "dubai") !== sel.cityId ||
                  (before.madhab || "shafi") !== sel.madhab ||
                  (sel.cityId === "custom" &&
                    (before.lat !== settings.lat || before.lng !== settings.lng));
    if (changed && !window.ATHAR_ONBOARDING_NO_RELOAD) {
      setTimeout(function () { location.reload(); }, 250);
    }
  }

  function skip() {
    lsSet(DONE_KEY, "1"); /* never auto-show again */
    close();
  }
  function focusFirst() {
    var el = overlay.querySelector(".ho-chip.on") || overlay.querySelector("#hoNext");
    if (el) el.focus();
  }
  function open() {
    buildModal();
    prefill();
    step = 0;
    lastFocus = document.activeElement;
    overlay.hidden = false;
    document.body.classList.add("ho-lock");
    renderStep();
    focusFirst();
  }
  function close() {
    if (!overlay) return;
    overlay.hidden = true;
    document.body.classList.remove("ho-lock");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  window.ATHAR_ONBOARDING = {
    open: open,
    close: close,
    isDone: function () { return lsGet(DONE_KEY) === "1"; }
  };

  /* ================================================================
     Boot
     ================================================================ */
  var autoShown = false;
  function maybeAutoShow() {
    if (autoShown || lsGet(DONE_KEY) === "1") return;
    if (isVillageRoute()) return; /* don't cover the village; retry on hashchange */
    autoShown = true;
    setTimeout(open, 600);
  }
  function boot() {
    groupTiles();
    watchHubBriefly();
    [300, 1000, 2500].forEach(function (ms) { setTimeout(groupTiles, ms); });
    maybeLoadVillage();
    maybeAutoShow();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
  window.addEventListener("hashchange", function () {
    maybeLoadVillage();
    if (/^#\/worship(\/|$|\?)/.test(location.hash || "")) scheduleGroup();
    maybeAutoShow();
  });
  /* Language toggle re-renders tiles in place; headers follow. */
  document.addEventListener("click", function (e) {
    if (e.target && e.target.closest && e.target.closest("#langBtn")) {
      setTimeout(groupTiles, 80);
    }
  }, true);
})();

/* ================= Integration snippet for index.html (parent) =================
   1) DELETE the static village tag (line ~378):
        <script src="village3d.js"></script>
   2) ADD this file LAST, after analytics.js (so all tile modules
      have appended; retries/observer cover any order anyway):
        <script src="hub-onboarding.js"></script>
   3) sw.js (parent): keep "village3d.js" + add "hub-onboarding.js"
      to the precache list; bump the cache version.
   Optional: a settings/profile button calling
        ATHAR_ONBOARDING.open()
   to let users redo city/madhab/goal.
   ============================================================================ */
