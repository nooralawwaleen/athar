/* ATHAR approved features 2026-12-19: Siri deep links, prayer focus
   mode, glass ayah share card, hifz streak rings. Widget/Live Activity/
   Watch native code is prepared but DISABLED until official store
   signing decision (see athar-ios/native-extensions/README.md). */
(function () {
  "use strict";
  if (!window.__ATHAR_APP_MODE) return; /* app-only UI: website untouched */

  if (window.__atharFeatures) return; window.__atharFeatures = true;
  function ar() { try { return localStorage.getItem("athar-lang") !== "en"; } catch (e) { return true; } }
  function ls(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }

  /* ---- Siri / Shortcuts deep links: athar://quran/55, athar://prayer,
         athar://adhkar/morning, athar://focus, athar://tasbih ---- */
  var ROUTES = { quran: "#/quran", prayer: "#/prayer", adhkar: "#/adhkar",
    tasbih: "#/tasbih", names: "#/names", home: "#/home", profile: "#/profile" };
  function openDeepLink(url) {
    try {
      var u = new URL(url);
      if (u.protocol !== "athar:") return false;
      var parts = (u.hostname + u.pathname).split("/").filter(Boolean);
      if (parts[0] === "focus") { openFocus(); return true; }
      var base = ROUTES[parts[0]];
      if (!base) return false;
      location.hash = base + (parts[1] ? "/" + parts[1] : "") +
        (parts[2] ? "/" + parts[2] : "");
      return true;
    } catch (e) { return false; }
  }
  window.ATHAR_DEEP_LINK = openDeepLink;
  try {
    var app = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App;
    if (app && app.addListener) app.addListener("appUrlOpen", function (e) {
      if (e && e.url) openDeepLink(e.url);
    });
  } catch (e) {}

  /* ---- Prayer focus mode: calm fullscreen, countdown, wake lock ---- */
  var focusEl = null, focusTimer = null, wakeLock = null;
  function nextPrayerText() {
    var el = document.querySelector(".hd-prayer-name, .pt-next-name");
    var pill = document.querySelector(".hd-pill, .paf-next-pill");
    return { name: el ? el.textContent.trim() : (ar() ? "الصلاة القادمة" : "Next prayer"),
             remain: pill ? pill.textContent.trim() : "" };
  }
  function openFocus() {
    if (focusEl) return;
    var isAr = ar(), info = nextPrayerText();
    focusEl = document.createElement("div");
    focusEl.className = "af-focus"; focusEl.setAttribute("role", "dialog");
    focusEl.setAttribute("aria-label", isAr ? "وضع تركيز الصلاة" : "Prayer focus mode");
    focusEl.innerHTML =
      '<div class="af-focus-card"><div class="af-focus-star">✦</div>' +
      "<h2>" + info.name + "</h2><p class=\"af-focus-remain\">" + info.remain + "</p>" +
      '<p class="af-focus-note">' + (isAr
        ? "ركّز في صلاتك. فعّل وضع التركيز/عدم الإزعاج من إعدادات جهازك إن أردت كتم الإشعارات."
        : "Focus on your prayer. Enable Focus/Do Not Disturb in device settings to silence notifications.") +
      '</p><button type="button" class="af-focus-close">' +
      (isAr ? "إنهاء التركيز" : "End focus") + "</button></div>";
    document.body.appendChild(focusEl);
    focusEl.querySelector(".af-focus-close").addEventListener("click", closeFocus);
    if (navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock.request("screen").then(function (w) { wakeLock = w; })
        .catch(function () {});
    }
    focusTimer = setInterval(function () {
      var i = nextPrayerText(), r = focusEl && focusEl.querySelector(".af-focus-remain");
      if (r) r.textContent = i.remain;
    }, 1000);
  }
  function closeFocus() {
    if (focusTimer) clearInterval(focusTimer);
    if (wakeLock && wakeLock.release) wakeLock.release().catch(function () {});
    if (focusEl) focusEl.remove();
    focusEl = null; focusTimer = null; wakeLock = null;
  }
  window.ATHAR_FOCUS = openFocus;

  /* ---- Glass ayah share card (canvas 1080x1350) ---- */
  function wrapText(ctx, text, maxW) {
    var words = text.split(/\s+/), lines = [], line = "";
    words.forEach(function (w) {
      var test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
      else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }
  function ayahCard(text, ref) {
    var c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
    var x = c.getContext("2d");
    var g = x.createLinearGradient(0, 0, 1080, 1350);
    g.addColorStop(0, "#1d3565"); g.addColorStop(.55, "#14264C"); g.addColorStop(1, "#0a1428");
    x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
    var glow = x.createRadialGradient(880, 140, 40, 880, 140, 560);
    glow.addColorStop(0, "rgba(201,168,92,.55)"); glow.addColorStop(1, "rgba(201,168,92,0)");
    x.fillStyle = glow; x.fillRect(0, 0, 1080, 1350);
    /* frosted glass panel */
    x.beginPath(); x.roundRect(90, 210, 900, 900, 56);
    x.fillStyle = "rgba(255,255,255,.13)"; x.fill();
    x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = 2.5; x.stroke();
    x.beginPath(); x.moveTo(150, 212); x.lineTo(930, 212);
    x.strokeStyle = "rgba(255,255,255,.95)"; x.lineWidth = 3; x.stroke();
    x.fillStyle = "#E9C766"; x.textAlign = "center";
    x.font = "700 44px Amiri, serif"; x.fillText("أَثَر", 540, 150);
    x.fillStyle = "#fff"; x.font = "400 58px Amiri, serif";
    var lines = wrapText(x, text, 760);
    var y = 675 - (lines.length - 1) * 52;
    lines.slice(0, 9).forEach(function (l) { x.fillText(l, 540, y); y += 104; });
    x.fillStyle = "#E9C766"; x.font = "700 38px Tajawal, sans-serif";
    x.fillText(ref, 540, 1030);
    x.fillStyle = "rgba(255,255,255,.75)"; x.font = "500 30px Tajawal, sans-serif";
    x.fillText("@nooralawwaleen", 540, 1240);
    return c;
  }
  function shareAyah(text, ref) {
    var c = ayahCard(text, ref);
    c.toBlob(function (blob) {
      var file = new File([blob], "athar-ayah.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: "أَثَر" }).catch(function () {});
      } else {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = "athar-ayah.png"; a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }
    }, "image/png");
  }
  window.ATHAR_AYAH_CARD = shareAyah;

  /* ---- Hifz streak rings (real local data) ---- */
  function streakDays() {
    var plan = ls("athar-hifz-plan", {}) || {};
    var days = plan.days || plan.log || {};
    var n = 0, d = new Date();
    for (var i = 0; i < 365; i++) {
      var k = d.toISOString().slice(0, 10);
      if (days[k]) n++; else if (i > 0) break;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  function ringsHTML() {
    var s = streakDays(), isAr = ar();
    var goals = [7, 30, 100];
    return '<div class="af-rings" role="img" aria-label="' +
      (isAr ? "سلسلة الحفظ " + s + " يوم" : "Hifz streak " + s + " days") + '">' +
      goals.map(function (goal, i) {
        var pct = Math.min(100, Math.round(s / goal * 100));
        var r = 34 - i * 9, circ = 2 * Math.PI * r;
        return '<svg class="af-ring" viewBox="0 0 84 84"><circle cx="42" cy="42" r="' + r +
          '" class="af-ring-track"/><circle cx="42" cy="42" r="' + r +
          '" class="af-ring-arc af-ring-' + i + '" stroke-dasharray="' + circ +
          '" stroke-dashoffset="' + (circ * (1 - pct / 100)) + '"/></svg>';
      }).join("") +
      '<div class="af-rings-txt"><strong>' + s + "</strong><span>" +
      (isAr ? "يوم حفظ متتالٍ · أهداف ٧/٣٠/١٠٠" : "day streak · goals 7/30/100") +
      "</span></div></div>";
  }

  /* ---- inject: focus button (prayer), share buttons (ayahs),
         rings + shortcuts (profile) ---- */
  function inject() {
    var isAr = ar();
    var prayer = document.querySelector('[data-page="prayer"]');
    if (prayer && !prayer.querySelector(".af-focus-btn")) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "af-focus-btn";
      b.textContent = isAr ? "🧘 وضع تركيز الصلاة" : "🧘 Prayer focus mode";
      b.addEventListener("click", openFocus);
      prayer.appendChild(b);
    }
    document.querySelectorAll(".qr-ayah-meta").forEach(function (meta) {
      if (meta.querySelector(".af-share-btn")) return;
      var ayah = meta.closest(".qr-ayah"); if (!ayah) return;
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "hf-mini af-share-btn";
      btn.textContent = isAr ? "بطاقة زجاجية" : "Glass card";
      btn.addEventListener("click", function () {
        var t = ayah.querySelector(".qr-ayah-text");
        var ref = meta.querySelector(".qr-ref");
        shareAyah(t ? t.textContent.trim() : "",
          (isAr ? "سورة " : "Surah ") + (ref ? ref.textContent.trim() : ""));
      });
      meta.appendChild(btn);
    });
    var profile = document.getElementById("profileSections") ||
      document.querySelector('[data-page="profile"]');
    if (profile && !profile.querySelector(".af-profile-box")) {
      var box = document.createElement("div");
      box.className = "card af-profile-box";
      box.innerHTML = "<h3>" + (isAr ? "سلسلة الحفظ واختصارات سيري" : "Hifz streak & Siri shortcuts") +
        "</h3>" + ringsHTML() +
        '<p class="af-shortcuts">' + (isAr
          ? "اختصارات: أنشئ اختصارًا في تطبيق الاختصارات يفتح رابطًا مثل <code>athar://quran/55</code> أو <code>athar://prayer</code> أو <code>athar://focus</code> وسمِّه بصوتك لسيري."
          : "Shortcuts: create a Shortcuts automation opening <code>athar://quran/55</code>, <code>athar://prayer</code> or <code>athar://focus</code> and name it for Siri.") +
        "</p>";
      profile.appendChild(box);
    }
  }
  var css = [
    ".af-focus{position:fixed;inset:0;z-index:300;display:grid;place-items:center;padding:24px;background:radial-gradient(100% 70% at 80% 0%,rgba(201,168,92,.35),transparent 55%),linear-gradient(180deg,#14264C,#050b18)}",
    ".af-focus-card{text-align:center;color:#fff;max-width:520px;width:100%;padding:44px 30px;border-radius:36px;background:linear-gradient(150deg,rgba(255,255,255,.16),rgba(255,255,255,.06));border:1px solid rgba(255,255,255,.4);box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 30px 70px rgba(0,0,0,.45);backdrop-filter:blur(24px) saturate(1.6);-webkit-backdrop-filter:blur(24px) saturate(1.6)}",
    ".af-focus-star{color:#E9C766;font-size:34px}",
    ".af-focus-card h2{font-family:Amiri,serif;font-size:44px;margin:10px 0;color:#fff}",
    ".af-focus-remain{font-size:24px;font-weight:800;color:#E9C766}",
    ".af-focus-note{line-height:1.9;opacity:.85}",
    ".af-focus-close{min-height:52px;padding:12px 34px;border-radius:999px;border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.14);color:#fff;font:inherit;font-weight:800;cursor:pointer}",
    ".af-focus-btn{display:block;margin:16px auto;min-height:52px;padding:12px 28px;border-radius:999px;border:1px solid rgba(255,255,255,.8);background:linear-gradient(150deg,rgba(255,255,255,.75),rgba(255,255,255,.45));color:#14264C;font:inherit;font-weight:800;cursor:pointer;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:inset 0 1px 0 #fff,0 12px 28px rgba(20,38,76,.14)}",
    ".af-rings{position:relative;width:190px;height:120px;margin:8px auto}",
    ".af-ring{position:absolute;inset:0;margin:auto;width:104px;height:104px;transform:rotate(-90deg)}",
    ".af-ring circle{fill:none;stroke-width:7;stroke-linecap:round}",
    ".af-ring-track{stroke:rgba(20,38,76,.12)}",
    ".af-ring-0{stroke:#C9A85C}.af-ring-1{stroke:#14264C}.af-ring-2{stroke:#7FB3D5}",
    ".af-rings-txt{position:absolute;inset:auto 0 -6px;text-align:center;display:flex;flex-direction:column}",
    ".af-rings-txt strong{font-size:26px;color:#14264C}",
    ".af-shortcuts{line-height:2}.af-shortcuts code{direction:ltr;unicode-bidi:embed;background:rgba(20,38,76,.08);padding:2px 8px;border-radius:8px}",
    "html[data-theme=dark] .af-rings-txt strong{color:#fff}",
    "html[data-theme=dark] .af-ring-track{stroke:rgba(255,255,255,.15)}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css;
  document.head.appendChild(st);
  var queued = false;
  new MutationObserver(function () {
    if (queued) return; queued = true;
    setTimeout(function () { queued = false; inject(); }, 250);
  }).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", inject); else inject();
})();
