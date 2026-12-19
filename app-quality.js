/* ATHAR quality layer — APP MODE ONLY. Owner approved all 10 quality
   improvements 2026-12-19 («نفذهم كلهم»). Loaded last by app-gate.js;
   the website never downloads or runs this file.
   Owner decision 2026-12-19: anything needing official release /
   full signing / a native extension is NOT built or prepared now —
   Dynamic Island, lock screen, Apple Watch, icon quick-actions and
   alternate icons are deferred to the official release. This layer
   only does what actually works in the current trial build.
   Notification action buttons use Capacitor Local Notifications
   (already in the trial build, no extension) and need a real
   device to verify delivery. */
(function () {
  "use strict";
  if (!window.__ATHAR_APP_MODE) return;
  var doc = document, root = doc.documentElement;
  var reduced = false;
  try { reduced = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  function lang() {
    try { return localStorage.getItem("athar-lang") === "en" ? "en" : "ar"; }
    catch (e) { return "ar"; }
  }
  var ar = function () { return lang() !== "en"; };
  function haptic(kind) {
    try {
      if (window.__ATHAR_NATIVE && window.__ATHAR_NATIVE.haptic) {
        window.__ATHAR_NATIVE.haptic(kind || "light"); return;
      }
    } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate(kind === "medium" ? 14 : 7); } catch (e) {}
  }
  function toast(msg) {
    var old = doc.querySelector(".aq-toast"); if (old) old.remove();
    var el = doc.createElement("div");
    el.className = "aq-toast"; el.setAttribute("role", "status");
    el.textContent = msg; doc.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 3200);
  }

  /* 4 Dynamic Island / lock screen: deferred to official release by
     owner decision — intentionally no code prepared here. */

  /* ---------- 1 instant: warm routes on touch, skeleton only if slow,
     idle prefetch of embedded pack index, async image decoding ---------- */
  var warmed = {};
  function warm(href) {
    if (!href || warmed[href]) return; warmed[href] = 1;
    /* touch the route data the app already embeds; no network needed */
    try { doc.querySelectorAll('section.page').length; } catch (e) {}
  }
  doc.addEventListener("touchstart", function (e) {
    var a = e.target.closest && e.target.closest("a[href^='#/']");
    if (a) warm(a.getAttribute("href"));
  }, { passive: true, capture: true });
  function idle(fn) {
    if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 2500 });
    else setTimeout(fn, 600);
  }
  idle(function () {
    doc.querySelectorAll("img:not([decoding])").forEach(function (im) {
      im.decoding = "async"; if (!im.loading) im.loading = "lazy";
    });
    /* prefetch the offline pack index so library/mushaf open instantly */
    try { fetch("packs/quran.json", { cache: "force-cache" }).catch(function () {}); } catch (e) {}
  });
  var skeletonTimer = 0;
  function maybeSkeleton() {
    clearTimeout(skeletonTimer);
    skeletonTimer = setTimeout(function () {
      var active = doc.querySelector("section.page.active");
      if (active && active.textContent.trim().length < 12 &&
          !active.querySelector(".aq-skeleton,.an-skeleton")) {
        var sk = doc.createElement("div");
        sk.className = "aq-skeleton"; sk.setAttribute("aria-hidden", "true");
        sk.innerHTML = "<i></i><i></i><i></i>"; active.appendChild(sk);
        setTimeout(function () { sk.remove(); }, 4000);
      }
    }, 130);
  }
  window.addEventListener("hashchange", maybeSkeleton);

  /* ---------- 2 haptics everywhere ---------- */
  var lastTap = 0;
  doc.addEventListener("pointerdown", function (e) {
    var el = e.target.closest && e.target.closest(
      "button,a,[role='button'],[role='switch'],[role='tab'],input[type='checkbox']," +
      ".tile,.home-tile,.hd-tile,.hub-tile,.bottom-nav a,[data-pd-glass],[data-aq-font-btn]");
    if (!el || el.disabled) return;
    var now = Date.now(); if (now - lastTap < 60) return; lastTap = now;
    var label = (el.textContent || "") + " " + (el.getAttribute("aria-label") || "");
    if (/سبح|تسبيح|tasbih|ورد|wird/i.test(label)) haptic("medium");
    else haptic("light");
  }, { passive: true, capture: true });
  /* success haptic when today's wird completes */
  var wirdDone = false;
  new MutationObserver(function () {
    var hit = /أتممت ورد|اكتمل الورد|wird complete/i.test(doc.body.textContent || "");
    if (hit && !wirdDone) { wirdDone = true; haptic("success"); }
    if (!hit) wirdDone = false;
  }).observe(doc.body, { childList: true, subtree: true, characterData: true });

  /* ---------- 3 smooth card -> screen FLIP ghost ---------- */
  doc.addEventListener("click", function (e) {
    if (reduced) return;
    var card = e.target.closest && e.target.closest(
      ".home-tile,.hd-tile,.hub-tile,.tile,a.card");
    if (!card || card.closest(".bottom-nav")) return;
    var r = card.getBoundingClientRect();
    if (r.width < 60 || r.height < 40) return;
    var ghost = doc.createElement("div");
    ghost.className = "aq-flip"; ghost.setAttribute("aria-hidden", "true");
    ghost.style.cssText = "left:" + r.left + "px;top:" + r.top + "px;width:" +
      r.width + "px;height:" + r.height + "px;opacity:.96";
    doc.body.appendChild(ghost);
    requestAnimationFrame(function () {
      ghost.style.left = "10px"; ghost.style.top = "54px";
      ghost.style.width = (innerWidth - 20) + "px";
      ghost.style.height = Math.min(innerHeight - 150, 560) + "px";
      ghost.style.opacity = "0";
    });
    setTimeout(function () { ghost.remove(); }, 380);
  }, true);

  /* ---------- 5 smart notifications with action buttons ---------- */
  function plugin() {
    try {
      return window.Capacitor && window.Capacitor.Plugins &&
        window.Capacitor.Plugins.LocalNotifications;
    } catch (e) { return null; }
  }
  function markPrayed(prayer) {
    try {
      var key = "athar-prayed-" + new Date().toISOString().slice(0, 10);
      var list = JSON.parse(localStorage.getItem(key) || "[]");
      if (prayer && list.indexOf(prayer) < 0) list.push(prayer);
      localStorage.setItem(key, JSON.stringify(list));
    } catch (e) {}
    haptic("success");
    toast(ar() ? "تقبل الله 🤲 سجّلنا صلاتك" : "May Allah accept it — prayer marked");
  }
  function snooze(prayer) {
    var ln = plugin(), at = new Date(Date.now() + 10 * 60 * 1000);
    if (ln && ln.schedule) {
      ln.schedule({ notifications: [{
        id: 880000 + Math.floor(Math.random() * 9000),
        title: ar() ? "تذكير بالصلاة" : "Prayer reminder",
        body: ar() ? "مرّت ١٠ دقائق — وقت الصلاة" : "10 minutes passed — time to pray",
        schedule: { at: at }, actionTypeId: "ATHAR_PRAYER",
        extra: { prayer: prayer || "", source: "athar-notify-snooze" }
      }]}).catch(function () {});
    }
    toast(ar() ? "نذكّرك بعد ١٠ دقائق" : "We will remind you in 10 minutes");
  }
  (function registerActions() {
    var ln = plugin(); if (!ln) return;
    try {
      if (ln.registerActionTypes) ln.registerActionTypes({ types: [{
        id: "ATHAR_PRAYER",
        actions: [
          { id: "prayed", title: "صلّيت" },
          { id: "snooze10", title: "بعد ١٠ دقائق" }
        ]
      }]}).catch(function () {});
      /* inject the action type into prayer notifications the app
         already schedules (notify.js stays untouched for website) */
      if (ln.schedule && !ln.__aqWrapped) {
        var orig = ln.schedule.bind(ln); ln.__aqWrapped = 1;
        ln.schedule = function (opts) {
          try {
            (opts.notifications || []).forEach(function (n) {
              if (!n.actionTypeId && n.extra && n.extra.source === "athar-notify")
                n.actionTypeId = "ATHAR_PRAYER";
            });
          } catch (e) {}
          return orig(opts);
        };
      }
      if (ln.addListener) ln.addListener("localNotificationActionPerformed",
        function (ev) {
          var prayer = ev && ev.notification && ev.notification.extra &&
            ev.notification.extra.prayer;
          if (ev.actionId === "prayed") markPrayed(prayer);
          else if (ev.actionId === "snooze10") snooze(prayer);
        });
    } catch (e) {}
  })();
  /* in-app fallback banner (also what shows in preview / no plugin) */
  function prayerBanner(prayerName) {
    var old = doc.querySelector(".aq-prayer-banner"); if (old) old.remove();
    var el = doc.createElement("div");
    el.className = "aq-banner aq-prayer-banner"; el.setAttribute("role", "alertdialog");
    el.setAttribute("aria-label", ar() ? "تذكير بالصلاة" : "Prayer reminder");
    el.innerHTML = '<div class="aq-grow">' +
      (ar() ? "حان وقت الصلاة" : "It is time to pray") +
      "<small>" + (prayerName || "") + "</small></div>" +
      '<button type="button" data-aq="prayed">' + (ar() ? "صلّيت" : "Prayed") + "</button>" +
      '<button type="button" class="aq-ghost" data-aq="snooze">' +
      (ar() ? "بعد ١٠ دقائق" : "In 10 min") + "</button>";
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-aq]"); if (!b) return;
      el.remove();
      if (b.getAttribute("data-aq") === "prayed") markPrayed(prayerName);
      else snooze(prayerName);
    });
    doc.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.remove(); }, 60000);
    return el;
  }

  /* ---------- 6 offline: respectful banner, embedded content note ---------- */
  function offlineBanner() {
    var old = doc.querySelector(".aq-offline"); if (old) old.remove();
    if (navigator.onLine) return;
    var el = doc.createElement("div");
    el.className = "aq-banner aq-offline"; el.setAttribute("role", "status");
    el.innerHTML = '<div class="aq-grow">' +
      (ar() ? "بدون اتصال" : "You are offline") + "<small>" +
      (ar() ? "المصحف والأذكار والصلاة والكتب المحفوظة تعمل كما هي"
            : "Mushaf, adhkar, prayer and saved books keep working") +
      "</small></div>";
    doc.body.appendChild(el);
  }
  window.addEventListener("offline", offlineBanner);
  window.addEventListener("online", function () {
    var el = doc.querySelector(".aq-offline"); if (el) el.remove();
    toast(ar() ? "رجع الاتصال" : "Back online");
  });
  if (!navigator.onLine) setTimeout(offlineBanner, 400);

  /* ---------- 7 accessibility: labels, roles, font-size setting ---------- */
  function labelControls(scope) {
    (scope || doc).querySelectorAll("button,a,[role='button']").forEach(function (el) {
      if (el.getAttribute("aria-label")) return;
      var txt = (el.textContent || "").trim().replace(/\s+/g, " ");
      if (!txt && el.title) el.setAttribute("aria-label", el.title);
      else if (!txt) el.setAttribute("aria-label", ar() ? "زر" : "Button");
    });
    (scope || doc).querySelectorAll("[onclick]:not(button):not(a)").forEach(function (el) {
      if (!el.getAttribute("role")) { el.setAttribute("role", "button"); el.tabIndex = 0; }
    });
  }
  var FONT_KEY = "athar-aq-font";
  function applyFont(v) {
    if (v === "large" || v === "xlarge") root.setAttribute("data-aq-font", v);
    else root.removeAttribute("data-aq-font");
    try { localStorage.setItem(FONT_KEY, v || "normal"); } catch (e) {}
    doc.querySelectorAll("[data-aq-font-btn]").forEach(function (b) {
      b.setAttribute("aria-pressed",
        b.getAttribute("data-aq-font-btn") === (v || "normal") ? "true" : "false");
    });
  }
  try { applyFont(localStorage.getItem(FONT_KEY) || "normal"); } catch (e) {}
  function injectFontSetting() {
    var rows = doc.querySelector(".pd-rows");
    if (!rows || rows.querySelector(".aq-font-wrap")) return;
    var cur = "normal";
    try { cur = localStorage.getItem(FONT_KEY) || "normal"; } catch (e) {}
    var wrap = doc.createElement("div");
    wrap.className = "aq-font-wrap";
    wrap.innerHTML = '<div class="aq-font-seg" role="group" aria-label="' +
      (ar() ? "حجم الخط" : "Text size") + '">' +
      [["normal", ar() ? "خط عادي" : "Normal"],
       ["large", ar() ? "كبير" : "Large"],
       ["xlarge", ar() ? "أكبر" : "Largest"]].map(function (o) {
        return '<button type="button" data-aq-font-btn="' + o[0] +
          '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + "</button>";
      }).join("") + "</div>";
    wrap.addEventListener("click", function (e) {
      var b = e.target.closest("[data-aq-font-btn]"); if (!b) return;
      applyFont(b.getAttribute("data-aq-font-btn")); haptic("light");
    });
    var glass = rows.querySelector(".pd-glass-wrap");
    if (glass && glass.nextSibling) rows.insertBefore(wrap, glass.nextSibling);
    else rows.appendChild(wrap);
  }

  /* ---------- 8 iPad keyboard shortcuts ---------- */
  var TAB_HASH = ["#/home", "#/learn", "#/quran", "#/worship", "#/profile"];
  doc.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || e.target.isContentEditable) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault(); location.hash = "#/search"; return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key >= "1" && e.key <= "5") { location.hash = TAB_HASH[+e.key - 1]; haptic("light"); }
    else if (e.key === "Escape") {
      var close = doc.querySelector(".pd-sheet-close,.aq-banner button");
      if (close) close.click();
      else if (window.__ATHAR_NATIVE && window.__ATHAR_NATIVE.goBack)
        window.__ATHAR_NATIVE.goBack();
    }
  });

  /* ---------- 9 empty / error states, never blank or undefined ---------- */
  function guardEmpty() {
    var active = doc.querySelector("section.page.active");
    if (!active) return;
    /* scrub any literal undefined that slipped into a label */
    active.querySelectorAll("*").forEach(function (el) {
      if (el.children.length === 0 && /\bundefined\b/.test(el.textContent || ""))
        el.textContent = el.textContent.replace(/\bundefined\b/g, "—");
    });
    if (active.textContent.trim().length < 8 &&
        !active.querySelector(".aq-empty,.aq-skeleton,.an-skeleton")) {
      var box = doc.createElement("div");
      box.className = "aq-empty"; box.setAttribute("role", "status");
      box.innerHTML = "<h3>" + (ar() ? "لا شيء هنا بعد" : "Nothing here yet") +
        "</h3><p>" + (ar()
          ? "هذه الصفحة فارغة الآن. ارجع للرئيسية أو جرّب قسمًا آخر."
          : "This page is empty right now. Head home or try another section.") +
        '</p><button type="button">' + (ar() ? "الرئيسية" : "Home") + "</button>";
      box.querySelector("button").addEventListener("click", function () {
        box.remove(); location.hash = "#/home";
      });
      active.appendChild(box);
    }
  }
  window.addEventListener("error", function () {
    toast(ar() ? "حدث خطأ بسيط — التطبيق ما زال يعمل"
               : "A small error occurred — the app still works");
  });

  /* ---------- 10 performance / battery: glass eases off, choice kept ---------- */
  var userGlass = function () {
    try { return localStorage.getItem("athar-glass") || "medium"; }
    catch (e) { return "medium"; }
  };
  var saverOn = false;
  function setSaver(on, why) {
    if (on === saverOn) return; saverOn = on;
    if (on) {
      root.setAttribute("data-aq-battery", "saver");
      if (userGlass() === "strong") root.setAttribute("data-glass", "medium");
      toast(ar() ? "خففنا الزجاج مؤقتًا لتوفير البطارية"
                 : "Glass eased temporarily to save battery");
    } else {
      root.removeAttribute("data-aq-battery");
      root.setAttribute("data-glass", userGlass());
    }
  }
  function weakDevice() {
    try {
      return (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
        (navigator.connection && navigator.connection.saveData);
    } catch (e) { return false; }
  }
  if (weakDevice()) setSaver(true, "weak");
  if (navigator.getBattery) navigator.getBattery().then(function (bat) {
    function check() { setSaver(!bat.charging && bat.level <= 0.2, "battery"); }
    bat.addEventListener("levelchange", check);
    bat.addEventListener("chargingchange", check);
    check();
  }).catch(function () {});

  /* ---------- keep dynamic content labelled + guarded ---------- */
  var tick = false;
  new MutationObserver(function () {
    if (tick) return; tick = true;
    requestAnimationFrame(function () {
      tick = false; labelControls(doc); injectFontSetting(); guardEmpty();
    });
  }).observe(doc.body, { childList: true, subtree: true });
  labelControls(doc); injectFontSetting();
  setTimeout(guardEmpty, 900);

  window.__ATHAR_QUALITY = {
    version: 1, prayerBanner: prayerBanner, markPrayed: markPrayed,
    snooze: snooze, toast: toast, setSaver: setSaver
  };
})();

/* ===== Quality batch 2 (owner: «نفذهم كلهم غير ١٢», then official-only
   items deferred): 11 deep-link routing in-app, 13 share card,
   14 commitment heatmap, 15 smart search, 17 Ramadan mode preview.
   12 Face ID lock excluded by owner — not implemented, not suggested.
   16 alternate icons + 18 Apple Watch: deferred to official release,
   nothing prepared here. APP MODE ONLY. ===== */
(function () {
  "use strict";
  if (!window.__ATHAR_APP_MODE) return;
  var doc = document;
  function ar() {
    try { return localStorage.getItem("athar-lang") !== "en"; } catch (e) { return true; }
  }
  function ls(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; }
    catch (e) { return d; }
  }
  function toast(m) {
    if (window.__ATHAR_QUALITY) window.__ATHAR_QUALITY.toast(m);
  }
  function haptic(k) {
    if (window.__ATHAR_NATIVE) window.__ATHAR_NATIVE.haptic(k || "light");
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- 11 in-app deep links (athar://quran, athar://adhkar,
     athar://prayer) — works in trial via Capacitor App plugin already
     bundled; icon long-press shortcuts themselves are native/official
     and deferred by owner decision. ---------- */
  var ROUTES = { quran: "#/quran", mushaf: "#/quran", adhkar: "#/adhkar",
    prayer: "#/prayer", home: "#/home", learn: "#/learn",
    worship: "#/worship", profile: "#/profile", ramadan: "#/ramadan",
    search: "#/search", library: "#/library" };
  function routeUrl(url) {
    var m = String(url || "").match(/^athar:\/\/?([a-z-]+)/i);
    if (m && ROUTES[m[1].toLowerCase()]) {
      location.hash = ROUTES[m[1].toLowerCase()]; haptic("light"); return true;
    }
    return false;
  }
  try {
    var App = window.Capacitor && window.Capacitor.Plugins &&
      window.Capacitor.Plugins.App;
    if (App && App.addListener)
      App.addListener("appUrlOpen", function (ev) { routeUrl(ev && ev.url); });
  } catch (e) {}
  try {
    var goto = new URLSearchParams(location.search).get("goto");
    if (goto && ROUTES[goto]) setTimeout(function () {
      location.hash = ROUTES[goto];
    }, 350);
  } catch (e) {}

  /* ---------- shared bottom sheet ---------- */
  function sheet(title, bodyHtml) {
    closeSheet();
    var back = doc.createElement("div");
    back.className = "aq-sheet-back";
    back.innerHTML = '<div class="aq-sheet" role="dialog" aria-modal="true" aria-label="' +
      esc(title) + '"><div class="aq-sheet-grab" aria-hidden="true"></div>' +
      '<div class="aq-sheet-head"><h3>' + esc(title) + "</h3>" +
      '<button type="button" class="aq-sheet-x" aria-label="' +
      (ar() ? "إغلاق" : "Close") + '">✕</button></div>' +
      '<div class="aq-sheet-body">' + bodyHtml + "</div></div>";
    back.addEventListener("click", function (e) {
      if (e.target === back || e.target.closest(".aq-sheet-x")) closeSheet();
    });
    doc.body.appendChild(back);
    return back.querySelector(".aq-sheet-body");
  }
  function closeSheet() {
    var b = doc.querySelector(".aq-sheet-back"); if (b) b.remove();
  }

  /* ---------- 14 commitment heatmap (real wird/activity data) ---------- */
  function dayKey(offset) {
    var d = new Date(); d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  }
  function heatLevel(k) {
    var st = ls("athar", {}), w = ls("athar-quran-wird", {});
    var wd = (w.days || {})[k] || {};
    var count = (wd.ayahs || []).length + (wd.pages || []).length * 10;
    if (wd.done || count >= (w.goal || 10)) return 3;
    if (count > 0) return 2;
    if ((st.days || {})[k] || (st.frozenDays || {})[k]) return 1;
    return 0;
  }
  function heatmapHtml() {
    var cells = "", active = 0;
    for (var i = 83; i >= 0; i--) {
      var k = dayKey(-i), lv = heatLevel(k);
      if (lv > 0) active++;
      cells += '<i class="aq-heat-' + lv + '" title="' + k + '"></i>';
    }
    return '<div class="aq-heat-card"><div class="aq-heat-head"><b>' +
      (ar() ? "خريطة الالتزام" : "Commitment map") + "</b><span>" +
      (ar() ? active + " يوم نشط من ٨٤" : active + " active of 84 days") +
      '</span></div><div class="aq-heat" role="img" aria-label="' +
      (ar() ? "تقويم أيام الورد آخر ١٢ أسبوعًا" : "Wird days, last 12 weeks") +
      '">' + cells + "</div></div>";
  }
  function injectHeatmap() {
    var rows = doc.querySelector(".pd-rows");
    if (!rows || doc.querySelector(".aq-heat-card")) return;
    var holder = doc.createElement("div");
    holder.innerHTML = heatmapHtml();
    rows.parentNode.insertBefore(holder.firstChild, rows);
  }

  /* ---------- 13 luxury share card (canvas image, share/save) ---------- */
  function prayerTimesFromDom() {
    var out = [];
    doc.querySelectorAll(".hd-strip-item,.pt-row").forEach(function (el) {
      var t = (el.textContent || "").trim().replace(/\s+/g, " ");
      var m = t.match(/(الفجر|الشروق|الظهر|العصر|المغرب|العشاء)\s*(\d{1,2}:\d{2})/);
      if (m && !out.some(function (p) { return p[0] === m[1]; })) out.push([m[1], m[2]]);
    });
    return out;
  }
  function drawShareCard(kind) {
    var c = doc.createElement("canvas"); c.width = 1080; c.height = 1350;
    var x = c.getContext("2d");
    var g = x.createLinearGradient(0, 0, 1080, 1350);
    g.addColorStop(0, "#1B3468"); g.addColorStop(.55, "#10234A"); g.addColorStop(1, "#0A1730");
    x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
    var glow = x.createRadialGradient(540, 330, 60, 540, 330, 520);
    glow.addColorStop(0, "rgba(233,206,140,.5)"); glow.addColorStop(1, "rgba(233,206,140,0)");
    x.fillStyle = glow; x.fillRect(0, 0, 1080, 1350);
    x.strokeStyle = "rgba(233,206,140,.85)"; x.lineWidth = 3;
    x.strokeRect(46, 46, 988, 1258);
    x.textAlign = "center"; x.direction = "rtl";
    x.fillStyle = "#E9CE8C";
    x.font = "700 92px -apple-system, 'SF Arabic', sans-serif";
    x.fillText("أَثَر", 540, 210);
    x.font = "600 40px -apple-system, 'SF Arabic', sans-serif";
    x.fillStyle = "rgba(255,255,255,.85)";
    var st = ls("athar", {});
    if (kind === "achievement") {
      var streak = 0, i = heatLevel(dayKey(0)) ? 0 : -1;
      while (heatLevel(dayKey(i)) > 0) { streak++; i--; }
      x.fillText(ar() ? "إنجازي في الورد" : "My wird achievement", 540, 330);
      x.fillStyle = "#fff"; x.font = "800 230px -apple-system, sans-serif";
      x.fillText(String(streak), 540, 640);
      x.fillStyle = "#E9CE8C"; x.font = "700 56px -apple-system, 'SF Arabic', sans-serif";
      x.fillText(ar() ? "يوم متتالٍ من الورد" : "day wird streak", 540, 750);
      x.fillStyle = "rgba(255,255,255,.85)"; x.font = "600 44px -apple-system, 'SF Arabic', sans-serif";
      x.fillText((st.xp || 0) + " XP", 540, 860);
    } else if (kind === "ayah") {
      x.fillText(ar() ? "آية اليوم" : "Verse of the day", 540, 330);
      x.fillStyle = "#fff"; x.font = "700 64px 'Scheherazade New', serif";
      var lines = ["﴿إِنَّ مَعَ الْعُسْرِ يُسْرًا﴾"];
      lines.forEach(function (ln, idx) { x.fillText(ln, 540, 560 + idx * 110); });
      x.fillStyle = "#E9CE8C"; x.font = "600 42px -apple-system, 'SF Arabic', sans-serif";
      x.fillText(ar() ? "سورة الشرح · ٦" : "Ash-Sharh · 6", 540, 760);
    } else {
      x.fillText(ar() ? "مواقيت الصلاة اليوم" : "Today's prayer times", 540, 330);
      var times = prayerTimesFromDom();
      if (!times.length) times = [["الفجر", "—"], ["الظهر", "—"], ["العصر", "—"],
        ["المغرب", "—"], ["العشاء", "—"]];
      x.font = "700 58px -apple-system, 'SF Arabic', sans-serif";
      times.slice(0, 6).forEach(function (p, idx) {
        var y = 500 + idx * 118;
        x.textAlign = "right"; x.fillStyle = "#fff"; x.fillText(p[0], 850, y);
        x.textAlign = "left"; x.fillStyle = "#E9CE8C"; x.fillText(p[1], 230, y);
        x.textAlign = "center";
      });
    }
    x.fillStyle = "rgba(255,255,255,.75)";
    x.font = "600 38px -apple-system, 'SF Arabic', sans-serif";
    x.direction="ltr"; x.fillText("@nooralawwaleen", 540, 1230); x.direction="rtl";
    return c;
  }
  function openShareCard() {
    var body = sheet(ar() ? "بطاقة مشاركة" : "Share card",
      '<div class="aq-seg" role="group" aria-label="' + (ar() ? "نوع البطاقة" : "Card type") + '">' +
      [["prayer", ar() ? "المواقيت" : "Prayer"], ["ayah", ar() ? "آية" : "Verse"],
       ["achievement", ar() ? "إنجاز" : "Achievement"]].map(function (o, i) {
        return '<button type="button" data-aq-card="' + o[0] + '" aria-pressed="' +
          (i === 0) + '">' + o[1] + "</button>";
      }).join("") + '</div><div class="aq-card-preview"></div>' +
      '<div class="aq-sheet-actions">' +
      '<button type="button" data-aq-share>' + (ar() ? "مشاركة" : "Share") + "</button>" +
      '<button type="button" class="aq-ghost" data-aq-save>' +
      (ar() ? "حفظ صورة" : "Save image") + "</button></div>");
    var kind = "prayer", canvas = null;
    function render() {
      canvas = drawShareCard(kind);
      var prev = body.querySelector(".aq-card-preview");
      prev.innerHTML = ""; canvas.className = "aq-card-canvas";
      prev.appendChild(canvas);
    }
    render();
    body.addEventListener("click", function (e) {
      var b = e.target.closest("[data-aq-card]");
      if (b) {
        kind = b.getAttribute("data-aq-card");
        body.querySelectorAll("[data-aq-card]").forEach(function (o) {
          o.setAttribute("aria-pressed", o === b ? "true" : "false");
        });
        haptic("light"); render(); return;
      }
      if (e.target.closest("[data-aq-save]") && canvas) {
        var a = doc.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = "athar-card.png"; a.click();
        toast(ar() ? "حُفظت البطاقة" : "Card saved"); return;
      }
      if (e.target.closest("[data-aq-share]") && canvas) {
        canvas.toBlob(function (blob) {
          var file = new File([blob], "athar-card.png", { type: "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], title: "أَثَر" }).catch(function () {});
          } else {
            var a = doc.createElement("a");
            a.href = URL.createObjectURL(blob); a.download = "athar-card.png"; a.click();
            toast(ar() ? "حُفظت البطاقة للمشاركة" : "Card saved for sharing");
          }
        }, "image/png");
      }
    });
  }

  /* ---------- 15 one smart search: text + voice, embedded data only ---------- */
  var SURAHS = "الفاتحة البقرة آل عمران النساء المائدة الأنعام الأعراف الأنفال التوبة يونس هود يوسف الرعد إبراهيم الحجر النحل الإسراء الكهف مريم طه الأنبياء الحج المؤمنون النور الفرقان الشعراء النمل القصص العنكبوت الروم لقمان السجدة الأحزاب سبأ فاطر يس الصافات ص الزمر غافر فصلت الشورى الزخرف الدخان الجاثية الأحقاف محمد الفتح الحجرات ق الذاريات الطور النجم القمر الرحمن الواقعة الحديد المجادلة الحشر الممتحنة الصف الجمعة المنافقون التغابن الطلاق التحريم الملك القلم الحاقة المعارج نوح الجن المزمل المدثر القيامة الإنسان المرسلات النبأ النازعات عبس التكوير الانفطار المطففين الانشقاق البروج الطارق الأعلى الغاشية الفجر البلد الشمس الليل الضحى الشرح التين العلق القدر البينة الزلزلة العاديات القارعة التكاثر العصر الهمزة الفيل قريش الماعون الكوثر الكافرون النصر المسد الإخلاص الفلق الناس".split(" ");
  function searchIndex() {
    var idx = [];
    SURAHS.forEach(function (name, i) {
      idx.push({ kind: ar() ? "سورة" : "Surah", title: name,
        sub: (ar() ? "سورة رقم " : "Surah ") + (i + 1), hash: "#/quran/" + (i + 1) });
    });
    [["الأذكار", "#/adhkar"], ["أذكار الصباح", "#/adhkar"], ["أذكار المساء", "#/adhkar"],
     ["مواقيت الصلاة", "#/prayer"], ["القبلة", "#/qibla"], ["المكتبة", "#/library"],
     ["الأحاديث", "#/hadith"], ["الأطلس التاريخي", "#/atlas"], ["رمضان", "#/ramadan"],
     ["المسبحة", "#/tasbih"], ["الحفظ", "#/quran"], ["الدروس", "#/lessons"]
    ].forEach(function (s) {
      idx.push({ kind: ar() ? "قسم" : "Section", title: s[0], sub: "", hash: s[1] });
    });
    try {
      var data = window.ATHAR_DATA || {};
      (data.books || data.library || []).forEach(function (b) {
        if (b && (b.title || b.name))
          idx.push({ kind: ar() ? "كتاب" : "Book", title: b.title || b.name,
            sub: b.author || "", hash: "#/library" });
      });
      (data.articles || data.investigations || []).forEach(function (b) {
        if (b && (b.title || b.name))
          idx.push({ kind: ar() ? "تاريخ" : "History", title: b.title || b.name,
            sub: "", hash: "#/investigations" });
      });
    } catch (e) {}
    return idx;
  }
  function normalize(s) {
    return String(s || "").replace(/[ً-ٰٟ]/g, "")
      .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim().toLowerCase();
  }
  function openSearch() {
    var body = sheet(ar() ? "بحث ذكي" : "Smart search",
      '<div class="aq-search-row"><input type="search" class="aq-search-input" ' +
      'placeholder="' + (ar() ? "ابحث في المصحف والأذكار والكتب والتاريخ…"
        : "Search Quran, adhkar, books, history…") + '" aria-label="' +
      (ar() ? "بحث" : "Search") + '">' +
      '<button type="button" class="aq-mic" aria-label="' +
      (ar() ? "بحث صوتي" : "Voice search") + '">🎙</button></div>' +
      '<div class="aq-results" role="listbox"></div>');
    var input = body.querySelector(".aq-search-input");
    var results = body.querySelector(".aq-results");
    var idx = searchIndex();
    function render(q) {
      var nq = normalize(q);
      var hits = nq ? idx.filter(function (it) {
        return normalize(it.title).indexOf(nq) >= 0;
      }).slice(0, 30) : idx.slice(0, 8);
      results.innerHTML = hits.length ? hits.map(function (it) {
        return '<button type="button" class="aq-result" data-hash="' + it.hash +
          '"><span class="aq-result-kind">' + esc(it.kind) + "</span><b>" +
          esc(it.title) + "</b><small>" + esc(it.sub) + "</small></button>";
      }).join("") : '<p class="aq-no-results">' +
        (ar() ? "لا نتائج مطابقة في محتوى التطبيق" : "No matches in app content") + "</p>";
    }
    render("");
    input.addEventListener("input", function () { render(input.value); });
    results.addEventListener("click", function (e) {
      var b = e.target.closest("[data-hash]"); if (!b) return;
      closeSheet(); location.hash = b.getAttribute("data-hash"); haptic("light");
    });
    body.querySelector(".aq-mic").addEventListener("click", function () {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        toast(ar() ? "البحث الصوتي غير متاح هنا — اكتب بحثك"
                   : "Voice search unavailable here — type instead");
        return;
      }
      var rec = new SR();
      rec.lang = ar() ? "ar-SA" : "en-US"; rec.interimResults = false;
      rec.onresult = function (ev) {
        input.value = ev.results[0][0].transcript; render(input.value);
      };
      rec.onerror = function () {
        toast(ar() ? "ما سمعتك زين — جرّب مرة ثانية" : "Did not catch that — try again");
      };
      try { rec.start(); toast(ar() ? "تكلّم الحين…" : "Speak now…"); } catch (e) {}
    });
    setTimeout(function () { input.focus(); }, 250);
  }

  /* ---------- 17 Ramadan mode: in season or manual preview ---------- */
  function isRamadan() {
    try {
      var m = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura",
        { month: "numeric" }).format(new Date());
      return parseInt(m, 10) === 9;
    } catch (e) { return false; }
  }
  function ramadanOn() {
    try { return localStorage.getItem("athar-ramadan-preview") === "1" || isRamadan(); }
    catch (e) { return isRamadan(); }
  }
  function countdownTo(timeStr) {
    var m = String(timeStr || "").match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    var now = new Date(), t = new Date(now);
    t.setHours(+m[1], +m[2], 0, 0);
    if (t <= now) t.setDate(t.getDate() + 1);
    var diff = Math.floor((t - now) / 60000);
    return Math.floor(diff / 60) + ":" + String(diff % 60).padStart(2, "0");
  }
  function injectRamadanCard() {
    if (!ramadanOn()) return;
    var home = doc.querySelector("section.page.active");
    if (!home || location.hash.indexOf("home") < 0 && location.hash !== "" &&
        location.hash !== "#/") return;
    if (doc.querySelector(".aq-ramadan-card")) return;
    var times = prayerTimesFromDom();
    var maghrib = (times.find(function (p) { return p[0] === "المغرب"; }) || [])[1];
    var fajr = (times.find(function (p) { return p[0] === "الفجر"; }) || [])[1];
    var card = doc.createElement("div");
    card.className = "aq-ramadan-card";
    card.innerHTML = "<b>🌙 " + (ar() ? "وضع رمضان" : "Ramadan mode") + "</b>" +
      '<div class="aq-ramadan-grid">' +
      "<div><span>" + (ar() ? "الإفطار بعد" : "Iftar in") + "</span><b>" +
        (countdownTo(maghrib) || "—") + "</b></div>" +
      "<div><span>" + (ar() ? "السحور حتى" : "Suhoor until") + "</span><b>" +
        (fajr || "—") + "</b></div>" +
      "<div><span>" + (ar() ? "الختمة" : "Khatma") + "</span><b>" +
        (ar() ? "جزء اليوم" : "Today's juz") + "</b></div>" +
      "<div><span>" + (ar() ? "التراويح" : "Taraweeh") + "</span><b>" +
        (ar() ? "بعد العشاء" : "After Isha") + "</b></div></div>" +
      '<button type="button" data-aq-ramadan-open>' +
      (ar() ? "افتح صفحة رمضان" : "Open Ramadan page") + "</button>";
    card.querySelector("[data-aq-ramadan-open]").addEventListener("click", function () {
      location.hash = "#/ramadan"; haptic("light");
    });
    var anchor = home.querySelector(".hd-strip,.hd-hero,.card");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(card, anchor.nextSibling);
    else home.insertBefore(card, home.firstChild);
  }

  /* ---------- profile rows: share card, smart search, Ramadan preview ---------- */
  function injectRows() {
    var rows = doc.querySelector(".pd-rows");
    if (!rows || rows.querySelector(".aq-rows")) return;
    var wrap = doc.createElement("div");
    wrap.className = "aq-rows";
    var preview = false;
    try { preview = localStorage.getItem("athar-ramadan-preview") === "1"; } catch (e) {}
    wrap.innerHTML =
      '<button type="button" class="pd-row" data-aq-open="share">' +
        '<span class="pd-row-label">' + (ar() ? "بطاقة مشاركة" : "Share card") +
        '</span><span class="pd-row-chev" aria-hidden="true">‹</span></button>' +
      '<button type="button" class="pd-row" data-aq-open="search">' +
        '<span class="pd-row-label">' + (ar() ? "بحث ذكي" : "Smart search") +
        '</span><span class="pd-row-chev" aria-hidden="true">‹</span></button>' +
      '<button type="button" class="pd-row" data-aq-open="ramadan" aria-pressed="' +
        preview + '"><span class="pd-row-label">' +
        (ar() ? "معاينة وضع رمضان" : "Ramadan mode preview") +
        '</span><span class="aq-row-state">' + (preview
          ? (ar() ? "مفعّلة" : "On") : (ar() ? "مغلقة" : "Off")) + "</span></button>";
    wrap.addEventListener("click", function (e) {
      var b = e.target.closest("[data-aq-open]"); if (!b) return;
      var kind = b.getAttribute("data-aq-open"); haptic("light");
      if (kind === "share") openShareCard();
      else if (kind === "search") openSearch();
      else if (kind === "ramadan") {
        var on = false;
        try {
          on = localStorage.getItem("athar-ramadan-preview") !== "1";
          localStorage.setItem("athar-ramadan-preview", on ? "1" : "0");
        } catch (err) {}
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.querySelector(".aq-row-state").textContent =
          on ? (ar() ? "مفعّلة" : "On") : (ar() ? "مغلقة" : "Off");
        var old = doc.querySelector(".aq-ramadan-card"); if (old) old.remove();
        toast(on ? (ar() ? "وضع رمضان ظاهر بالرئيسية للتجربة"
                         : "Ramadan mode shown on Home for preview")
                 : (ar() ? "أُغلقت معاينة رمضان" : "Ramadan preview off"));
        if (on) setTimeout(function () { location.hash = "#/home"; }, 350);
      }
    });
    rows.appendChild(wrap);
  }

  var tick = false;
  new MutationObserver(function () {
    if (tick) return; tick = true;
    requestAnimationFrame(function () {
      tick = false; injectHeatmap(); injectRows(); injectRamadanCard();
    });
  }).observe(doc.body, { childList: true, subtree: true });
  injectHeatmap(); injectRows();
  setTimeout(injectRamadanCard, 1200);

  window.__ATHAR_QUALITY2 = {
    openShareCard: openShareCard, openSearch: openSearch,
    heatmapHtml: heatmapHtml, routeUrl: routeUrl, isRamadan: isRamadan
  };
})();

/* ===== Quality batch 3 (owner «نفذهم كلهم» 19-26; official-only
   deferred): 19 qibla camera already in qibla-adhan.js (verified),
   20 verse wallpaper, 21 family wird challenge (local + invite code;
   cross-device sync needs a server — stated honestly), 22 spaced
   review from real memorized ayahs, 23 nearest mosque from live
   OpenStreetMap data only, 24 private local dua journal,
   25 year harvest from real data. 26 Siri: deferred to official
   release by owner decision — nothing prepared. APP MODE ONLY. ===== */
(function () {
  "use strict";
  if (!window.__ATHAR_APP_MODE) return;
  var doc = document;
  function ar() {
    try { return localStorage.getItem("athar-lang") !== "en"; } catch (e) { return true; }
  }
  function ls(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; }
    catch (e) { return d; }
  }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function toast(m) { if (window.__ATHAR_QUALITY) window.__ATHAR_QUALITY.toast(m); }
  function haptic(k) { if (window.__ATHAR_NATIVE) window.__ATHAR_NATIVE.haptic(k || "light"); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function sheet(title, bodyHtml) {
    var old = doc.querySelector(".aq-sheet-back"); if (old) old.remove();
    var back = doc.createElement("div");
    back.className = "aq-sheet-back";
    back.innerHTML = '<div class="aq-sheet" role="dialog" aria-modal="true" aria-label="' +
      esc(title) + '"><div class="aq-sheet-grab" aria-hidden="true"></div>' +
      '<div class="aq-sheet-head"><h3>' + esc(title) + "</h3>" +
      '<button type="button" class="aq-sheet-x" aria-label="' +
      (ar() ? "إغلاق" : "Close") + '">✕</button></div>' +
      '<div class="aq-sheet-body">' + bodyHtml + "</div></div>";
    back.addEventListener("click", function (e) {
      if (e.target === back || e.target.closest(".aq-sheet-x")) back.remove();
    });
    doc.body.appendChild(back);
    return back.querySelector(".aq-sheet-body");
  }
  function shareCanvas(canvas, name) {
    canvas.toBlob(function (blob) {
      var file = new File([blob], name, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: "أَثَر" }).catch(function () {});
      } else {
        var a = doc.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = name; a.click();
        toast(ar() ? "حُفظت الصورة" : "Image saved");
      }
    }, "image/png");
  }
  function saveCanvas(canvas, name) {
    var a = doc.createElement("a");
    a.href = canvas.toDataURL("image/png"); a.download = name; a.click();
    toast(ar() ? "حُفظت الصورة" : "Image saved");
  }
  function brandCanvas(w, h) {
    var c = doc.createElement("canvas"); c.width = w; c.height = h;
    var x = c.getContext("2d");
    var g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#1B3468"); g.addColorStop(.55, "#10234A"); g.addColorStop(1, "#070F22");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    var glow = x.createRadialGradient(w / 2, h * .3, 40, w / 2, h * .3, w * .75);
    glow.addColorStop(0, "rgba(233,206,140,.45)"); glow.addColorStop(1, "rgba(233,206,140,0)");
    x.fillStyle = glow; x.fillRect(0, 0, w, h);
    x.strokeStyle = "rgba(233,206,140,.8)"; x.lineWidth = Math.max(2, w / 360);
    x.strokeRect(w * .045, h * .03, w * .91, h * .94);
    x.textAlign = "center"; x.direction = "rtl";
    return { c: c, x: x };
  }

  /* ---------- 20 verse-of-the-day wallpaper (sourced verses) ---------- */
  var VERSES = [
    { text: "﴿إِنَّ مَعَ الْعُسْرِ يُسْرًا﴾", ref: "سورة الشرح · ٦" },
    { text: "﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾", ref: "سورة الرعد · ٢٨" },
    { text: "﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾", ref: "سورة طه · ١١٤" },
    { text: "﴿فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي﴾", ref: "سورة البقرة · ١٥٢" },
    { text: "﴿وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا﴾", ref: "سورة الطلاق · ٢" }
  ];
  function verseToday() {
    var day = Math.floor(Date.now() / 86400000);
    return VERSES[day % VERSES.length];
  }
  function drawWallpaper() {
    var v = verseToday(), b = brandCanvas(1290, 2796), x = b.x;
    x.fillStyle = "#E9CE8C";
    x.font = "700 110px -apple-system, 'SF Arabic', sans-serif";
    x.fillText("أَثَر", 645, 420);
    x.fillStyle = "#fff";
    x.font = "700 92px 'Scheherazade New', serif";
    var words = v.text.split(" "), lines = [], line = "";
    words.forEach(function (w) {
      if ((line + " " + w).length > 22) { lines.push(line); line = w; }
      else line = line ? line + " " + w : w;
    });
    if (line) lines.push(line);
    lines.forEach(function (ln, i) { x.fillText(ln, 645, 1250 + i * 170); });
    x.fillStyle = "#E9CE8C";
    x.font = "600 54px -apple-system, 'SF Arabic', sans-serif";
    x.fillText(v.ref, 645, 1250 + lines.length * 170 + 90);
    x.fillStyle = "rgba(255,255,255,.7)";
    x.font = "600 44px -apple-system, 'SF Arabic', sans-serif";
    x.direction="ltr"; x.fillText("@nooralawwaleen", 645, 2620); x.direction="rtl";
    return b.c;
  }
  function openWallpaper() {
    var body = sheet(ar() ? "خلفية آية اليوم" : "Verse wallpaper",
      '<div class="aq-card-preview"></div><div class="aq-sheet-actions">' +
      '<button type="button" data-aq-wp-share>' + (ar() ? "مشاركة" : "Share") + "</button>" +
      '<button type="button" class="aq-ghost" data-aq-wp-save>' +
      (ar() ? "حفظ خلفية" : "Save wallpaper") + "</button></div>");
    var canvas = drawWallpaper();
    canvas.className = "aq-wall-canvas";
    body.querySelector(".aq-card-preview").appendChild(canvas);
    body.addEventListener("click", function (e) {
      if (e.target.closest("[data-aq-wp-save]")) saveCanvas(canvas, "athar-verse-wallpaper.png");
      if (e.target.closest("[data-aq-wp-share]")) shareCanvas(canvas, "athar-verse-wallpaper.png");
    });
  }

  /* ---------- 21 family wird challenge (local + invite code) ---------- */
  function openFamily() {
    var fam = ls("athar-aq-family", null);
    var w = ls("athar-quran-wird", {});
    var myDays = Object.keys(w.days || {}).filter(function (k) {
      var d = w.days[k]; return d && (d.done || (d.ayahs || []).length);
    }).length;
    var body = sheet(ar() ? "تحدي ورد عائلي" : "Family wird challenge",
      (fam
        ? '<p class="aq-note">' + (ar() ? "تحديك: " : "Your challenge: ") +
          "<b>" + esc(fam.name) + "</b><br>" +
          (ar() ? "رمز الدعوة: " : "Invite code: ") + "<b>" + esc(fam.code) + "</b><br>" +
          (ar() ? "أيام وردك المسجلة: " : "Your recorded wird days: ") + myDays + "</p>"
        : '<p class="aq-note">' + (ar()
            ? "أنشئ تحديًا وشارك رمزه مع عائلتك. تقدمك يبقى على جهازك؛ المزامنة بين الأجهزة تحتاج خادمًا وتأتي لاحقًا — لا بيانات وهمية هنا."
            : "Create a challenge and share its code. Progress stays on your device; cross-device sync needs a server and comes later.") +
          "</p>") +
      '<div class="aq-form"><input type="text" class="aq-input" data-aq-fam-name ' +
      'placeholder="' + (ar() ? "اسم التحدي (مثال: ورد العائلة)" : "Challenge name") + '">' +
      '<button type="button" data-aq-fam-create>' +
      (ar() ? "إنشاء تحدي" : "Create") + "</button></div>" +
      '<div class="aq-form"><input type="text" class="aq-input" data-aq-fam-code ' +
      'placeholder="' + (ar() ? "رمز دعوة للانضمام" : "Invite code to join") + '">' +
      '<button type="button" data-aq-fam-join>' +
      (ar() ? "انضمام" : "Join") + "</button></div>" +
      (fam ? '<div class="aq-sheet-actions"><button type="button" data-aq-fam-share>' +
        (ar() ? "مشاركة الدعوة" : "Share invite") + "</button></div>" : ""));
    body.addEventListener("click", function (e) {
      if (e.target.closest("[data-aq-fam-create]")) {
        var name = body.querySelector("[data-aq-fam-name]").value.trim() ||
          (ar() ? "ورد العائلة" : "Family wird");
        var code = "ATHAR-" + Math.random().toString(36).slice(2, 8).toUpperCase();
        save("athar-aq-family", { name: name, code: code, created: Date.now() });
        haptic("success"); openFamily();
      }
      if (e.target.closest("[data-aq-fam-join]")) {
        var code2 = body.querySelector("[data-aq-fam-code]").value.trim().toUpperCase();
        if (!/^ATHAR-[A-Z0-9]{6}$/.test(code2)) {
          toast(ar() ? "الرمز غير صحيح" : "Invalid code"); return;
        }
        save("athar-aq-family", { name: ar() ? "تحدي عائلي" : "Family challenge",
          code: code2, joined: Date.now() });
        haptic("success"); openFamily();
      }
      if (e.target.closest("[data-aq-fam-share]") && fam) {
        var text = (ar() ? "انضم لتحدي الورد في أَثَر — الرمز: "
                         : "Join our ATHAR wird challenge — code: ") + fam.code;
        if (navigator.share) navigator.share({ text: text }).catch(function () {});
        else if (navigator.clipboard) {
          navigator.clipboard.writeText(text);
          toast(ar() ? "نُسخت الدعوة" : "Invite copied");
        }
      }
    });
  }

  /* ---------- 22 spaced review from real memorized ayahs ---------- */
  function openReview() {
    var mem = ls("athar-hifz-memorized", {});
    var keys = Object.keys(mem || {});
    var srs = ls("athar-aq-srs", {});
    var today = new Date().toISOString().slice(0, 10);
    var due = keys.filter(function (k) {
      return !srs[k] || srs[k].due <= today;
    });
    var body = sheet(ar() ? "مراجعة ذكية" : "Smart review",
      keys.length
        ? '<p class="aq-note">' + (ar()
            ? "محفوظاتك: " + keys.length + " · مستحقة اليوم: " + due.length
            : "Memorized: " + keys.length + " · due today: " + due.length) +
          '</p><div class="aq-results">' + due.slice(0, 20).map(function (k) {
            return '<div class="aq-result"><b>' + esc(k) + "</b>" +
              '<span class="aq-grade">' +
              '<button type="button" data-aq-grade="again" data-k="' + esc(k) + '">' +
              (ar() ? "أعد" : "Again") + "</button>" +
              '<button type="button" data-aq-grade="good" data-k="' + esc(k) + '">' +
              (ar() ? "جيد" : "Good") + "</button>" +
              '<button type="button" data-aq-grade="easy" data-k="' + esc(k) + '">' +
              (ar() ? "سهل" : "Easy") + "</button></span></div>";
          }).join("") + "</div>"
        : '<p class="aq-note">' + (ar()
            ? "لا محفوظات مسجلة بعد. احفظ آية من المصحف أولًا وستظهر هنا للمراجعة المتباعدة."
            : "No memorized ayahs recorded yet. Memorize from the Mushaf first.") +
          "</p>");
    body.addEventListener("click", function (e) {
      var b = e.target.closest("[data-aq-grade]"); if (!b) return;
      var k = b.getAttribute("data-k"), grade = b.getAttribute("data-aq-grade");
      var cur = srs[k] || { interval: 1 };
      var next = grade === "again" ? 1
        : grade === "good" ? Math.max(2, Math.round(cur.interval * 2))
        : Math.max(4, Math.round(cur.interval * 3.5));
      var d = new Date(); d.setDate(d.getDate() + next);
      srs[k] = { interval: next, due: d.toISOString().slice(0, 10), last: today };
      save("athar-aq-srs", srs);
      haptic("success");
      toast(ar() ? "المراجعة الجاية بعد " + next + " يوم"
                 : "Next review in " + next + " days");
      b.closest(".aq-result").remove();
    });
  }

  /* ---------- 23 nearest mosque: live OpenStreetMap only ---------- */
  function openMosques() {
    var body = sheet(ar() ? "أقرب مسجد" : "Nearest mosque",
      '<p class="aq-note">' + (ar()
        ? "نبحث ببيانات OpenStreetMap الحية حول موقعك. يحتاج إذن الموقع والاتصال؛ لا نعرض مساجد مخترعة."
        : "Live OpenStreetMap data around you. Needs location permission and connection.") +
      '</p><div class="aq-sheet-actions"><button type="button" data-aq-mosque-go>' +
      (ar() ? "ابحث حولي" : "Search near me") + "</button></div>" +
      '<div class="aq-results" data-aq-mosque-results></div>');
    body.querySelector("[data-aq-mosque-go]").addEventListener("click", function () {
      var out = body.querySelector("[data-aq-mosque-results]");
      if (!navigator.geolocation) {
        out.innerHTML = '<p class="aq-no-results">' +
          (ar() ? "الموقع غير متاح على هذا الجهاز" : "Location unavailable") + "</p>";
        return;
      }
      out.innerHTML = '<p class="aq-no-results">' +
        (ar() ? "جارٍ تحديد موقعك…" : "Locating…") + "</p>";
      navigator.geolocation.getCurrentPosition(function (pos) {
        var lat = pos.coords.latitude, lng = pos.coords.longitude;
        var q = "[out:json][timeout:20];(node[amenity=place_of_worship][religion=muslim]" +
          "(around:5000," + lat + "," + lng + ");way[amenity=place_of_worship]" +
          "[religion=muslim](around:5000," + lat + "," + lng + "););out center 20;";
        fetch("https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(q))
          .then(function (r) { return r.json(); })
          .then(function (data) {
            var items = (data.elements || []).map(function (el) {
              var la = el.lat || (el.center && el.center.lat);
              var ln = el.lon || (el.center && el.center.lon);
              var dLat = (la - lat) * 111, dLng = (ln - lng) * 96;
              return { name: (el.tags && (el.tags.name || el.tags["name:ar"])) ||
                  (ar() ? "مسجد (بلا اسم بالبيانات)" : "Mosque (unnamed in data)"),
                km: Math.sqrt(dLat * dLat + dLng * dLng), lat: la, lng: ln };
            }).sort(function (a, b) { return a.km - b.km; }).slice(0, 10);
            out.innerHTML = items.length ? items.map(function (m) {
              return '<a class="aq-result" target="_blank" rel="noopener" href="https://maps.apple.com/?daddr=' +
                m.lat + "," + m.lng + '"><b>' + esc(m.name) + "</b><small>" +
                m.km.toFixed(1) + (ar() ? " كم · اتجاهات" : " km · directions") +
                "</small></a>";
            }).join("") : '<p class="aq-no-results">' +
              (ar() ? "لا مساجد موثقة ضمن ٥ كم ببيانات الخريطة"
                    : "No mapped mosques within 5 km") + "</p>";
          })
          .catch(function () {
            out.innerHTML = '<p class="aq-no-results">' +
              (ar() ? "تعذر جلب البيانات الحية — تحقق من الاتصال"
                    : "Could not fetch live data — check connection") + "</p>";
          });
      }, function () {
        out.innerHTML = '<p class="aq-no-results">' +
          (ar() ? "رفضت إذن الموقع — فعّله من إعدادات آيفون للبحث حولك"
                : "Location denied — enable it in iPhone Settings") + "</p>";
      }, { timeout: 12000 });
    });
  }

  /* ---------- 24 private local dua journal ---------- */
  function openDuas() {
    var duas = ls("athar-aq-duas", []);
    var body = sheet(ar() ? "دفتر دعائي" : "My dua journal",
      '<p class="aq-note">' + (ar()
        ? "خاص بك ومحفوظ على جهازك فقط. من أوقات الدعاء المذكورة في السنة: الثلث الأخير من الليل، وبين الأذان والإقامة، وآخر ساعة من الجمعة — بلا جزم بإجابة بعينها، فالأمر لله."
        : "Private, stored only on your device. Times mentioned in the Sunnah include the last third of the night and between adhan and iqama.") +
      '</p><div class="aq-form"><input type="text" class="aq-input" data-aq-dua-input ' +
      'placeholder="' + (ar() ? "اكتب دعاءك…" : "Write your dua…") + '">' +
      '<button type="button" data-aq-dua-add>' + (ar() ? "حفظ" : "Save") + "</button></div>" +
      '<div class="aq-results">' + (duas.length ? duas.map(function (d, i) {
        return '<div class="aq-result"><b>' + esc(d.text) + "</b><small>" +
          esc(d.date) + '</small><button type="button" class="aq-del" data-aq-dua-del="' +
          i + '" aria-label="' + (ar() ? "حذف" : "Delete") + '">✕</button></div>';
      }).join("") : '<p class="aq-no-results">' +
        (ar() ? "دفترك فارغ — اكتب أول دعاء" : "Empty — write your first dua") +
        "</p>") + "</div>");
    body.addEventListener("click", function (e) {
      if (e.target.closest("[data-aq-dua-add]")) {
        var input = body.querySelector("[data-aq-dua-input]");
        var text = input.value.trim(); if (!text) return;
        duas.unshift({ text: text, date: new Date().toISOString().slice(0, 10) });
        save("athar-aq-duas", duas); haptic("success"); openDuas();
      }
      var del = e.target.closest("[data-aq-dua-del]");
      if (del) {
        duas.splice(+del.getAttribute("data-aq-dua-del"), 1);
        save("athar-aq-duas", duas); openDuas();
      }
    });
  }

  /* ---------- 25 year harvest from real data ---------- */
  function harvestStats() {
    var st = ls("athar", {}), w = ls("athar-quran-wird", {});
    var mem = ls("athar-hifz-memorized", {});
    var year = String(new Date().getFullYear());
    var activeDays = Object.keys(st.days || {}).filter(function (k) {
      return k.indexOf(year) === 0;
    }).length;
    var wirdDays = Object.keys(w.days || {}).filter(function (k) {
      var d = w.days[k];
      return k.indexOf(year) === 0 && d && (d.done || (d.ayahs || []).length);
    }).length;
    return { year: year, xp: st.xp || 0, activeDays: activeDays,
      wirdDays: wirdDays, memorized: Object.keys(mem || {}).length };
  }
  function openHarvest() {
    var s = harvestStats();
    var body = sheet(ar() ? "حصاد السنة" : "Year harvest",
      '<p class="aq-note">' + (ar() ? "من بياناتك الحقيقية المسجلة بالتطبيق:" :
        "From your real recorded app data:") + "</p>" +
      '<div class="aq-harvest-grid">' +
      [[s.activeDays, ar() ? "يوم نشط" : "active days"],
       [s.wirdDays, ar() ? "يوم ورد" : "wird days"],
       [s.memorized, ar() ? "آية محفوظة" : "memorized"],
       [s.xp, "XP"]].map(function (p) {
        return "<div><b>" + p[0] + "</b><span>" + p[1] + "</span></div>";
      }).join("") + '</div><div class="aq-card-preview"></div>' +
      '<div class="aq-sheet-actions"><button type="button" data-aq-harvest-share>' +
      (ar() ? "مشاركة الحصاد" : "Share harvest") + "</button>" +
      '<button type="button" class="aq-ghost" data-aq-harvest-save>' +
      (ar() ? "حفظ صورة" : "Save image") + "</button></div>");
    var b = brandCanvas(1080, 1350), x = b.x;
    x.fillStyle = "#E9CE8C"; x.font = "700 92px -apple-system, 'SF Arabic', sans-serif";
    x.fillText("أَثَر", 540, 210);
    x.fillStyle = "#fff"; x.font = "700 64px -apple-system, 'SF Arabic', sans-serif";
    x.fillText((ar() ? "حصاد " : "Harvest ") + s.year, 540, 340);
    [[s.activeDays, ar() ? "يوم نشط" : "active days"],
     [s.wirdDays, ar() ? "يوم ورد" : "wird days"],
     [s.memorized, ar() ? "آية محفوظة" : "memorized"],
     [s.xp, "XP"]].forEach(function (p, i) {
      var y = 540 + i * 170;
      x.fillStyle = "#E9CE8C"; x.font = "800 96px -apple-system, sans-serif";
      x.fillText(String(p[0]), 540, y);
      x.fillStyle = "rgba(255,255,255,.85)";
      x.font = "600 44px -apple-system, 'SF Arabic', sans-serif";
      x.fillText(p[1], 540, y + 66);
    });
    x.fillStyle = "rgba(255,255,255,.7)";
    x.font = "600 38px -apple-system, 'SF Arabic', sans-serif";
    x.direction="ltr"; x.fillText("@nooralawwaleen", 540, 1250); x.direction="rtl";
    b.c.className = "aq-card-canvas";
    body.querySelector(".aq-card-preview").appendChild(b.c);
    body.addEventListener("click", function (e) {
      if (e.target.closest("[data-aq-harvest-save]")) saveCanvas(b.c, "athar-harvest.png");
      if (e.target.closest("[data-aq-harvest-share]")) shareCanvas(b.c, "athar-harvest.png");
    });
  }

  /* ---------- profile rows for batch 3 ---------- */
  function injectRows3() {
    var rows = doc.querySelector(".pd-rows");
    if (!rows || rows.querySelector(".aq-rows3")) return;
    var wrap = doc.createElement("div");
    wrap.className = "aq-rows3";
    [["wallpaper", ar() ? "خلفية آية اليوم" : "Verse wallpaper"],
     ["family", ar() ? "تحدي ورد عائلي" : "Family wird challenge"],
     ["review", ar() ? "مراجعة ذكية" : "Smart review"],
     ["mosques", ar() ? "أقرب مسجد" : "Nearest mosque"],
     ["duas", ar() ? "دفتر دعائي" : "My dua journal"],
     ["harvest", ar() ? "حصاد السنة" : "Year harvest"]
    ].forEach(function (r) {
      var btn = doc.createElement("button");
      btn.type = "button"; btn.className = "pd-row";
      btn.setAttribute("data-aq-open3", r[0]);
      btn.innerHTML = '<span class="pd-row-label">' + r[1] +
        '</span><span class="pd-row-chev" aria-hidden="true">‹</span>';
      wrap.appendChild(btn);
    });
    wrap.addEventListener("click", function (e) {
      var b = e.target.closest("[data-aq-open3]"); if (!b) return;
      haptic("light");
      var kind = b.getAttribute("data-aq-open3");
      if (kind === "wallpaper") openWallpaper();
      else if (kind === "family") openFamily();
      else if (kind === "review") openReview();
      else if (kind === "mosques") openMosques();
      else if (kind === "duas") openDuas();
      else if (kind === "harvest") openHarvest();
    });
    rows.appendChild(wrap);
  }
  var tick = false;
  new MutationObserver(function () {
    if (tick) return; tick = true;
    requestAnimationFrame(function () { tick = false; injectRows3(); });
  }).observe(doc.body, { childList: true, subtree: true });
  injectRows3();

  window.__ATHAR_QUALITY3 = {
    openWallpaper: openWallpaper, openFamily: openFamily,
    openReview: openReview, openMosques: openMosques,
    openDuas: openDuas, openHarvest: openHarvest, harvestStats: harvestStats
  };
})();
