/* ATHAR — extras part B: settings, backup/restore, privacy,
   what's-new, accessibility (extras-settings.js)
   Self-contained, design D (navy/gold ivory), Arabic primary.
   No edits to index.html/app.js needed beyond ONE script tag:
     <script src="extras-settings.js" defer></script>
   (load AFTER app.js so tiles land in the rendered profile).

   Routes (hash, rendered as a full-screen page overlay so the
   app router never has to know them):
     #/settings    backup/restore · privacy · accessibility
     #/whats-new   version notes, badge dot until seen
   Tiles are injected into #profile #profileSections (fallback:
   #learn .hub-tiles) and re-injected if app.js re-renders them.

   Storage owned by this file:
     athar-a11y              JSON {largeFont,contrast,reduceMotion}
     athar-analytics-optout  "1" when the user opts out (see note)
     athar-whatsnew-seen     last seen version string
   Backup exports every localStorage key matching /^athar(-|$)/
   EXCEPT keys matching /token|auth|session|password|secret|
   credential|api[-_]?key/i — secrets never leave the device.
   Import applies the same filter and only accepts athar-* keys
   with string values, after an in-page summary + confirmation.

   INTEGRATION NOTE (analytics): analytics.js currently honors
   Do Not Track only; it does not read athar-analytics-optout yet.
   One line at its top makes the toggle fully effective:
     if (localStorage.getItem("athar-analytics-optout")==="1") return;
   Until then the toggle stores the choice and the UI says so
   honestly; the counter itself is anonymous (one visit/session,
   path + language + referrer origin, no cookies/fingerprint).

   Public API: window.ATHAR_SETTINGS = {open, whatsNew, exportBackup,
   applyA11y, announce, version} */
(function () {
  "use strict";
  if (window.__atharExtrasSettingsLoaded) return;
  window.__atharExtrasSettingsLoaded = true;

  var VERSION = "2026.12.19";
  var LS_A11Y = "athar-a11y", LS_OPTOUT = "athar-analytics-optout",
      LS_SEEN = "athar-whatsnew-seen";
  var SECRET_RE = /token|auth|session|password|secret|credential|api[-_]?key/i;
  var KEY_RE = /^athar(-|$)/;
  var IDB_PACKS = "athar-content-packs"; /* content-pack.js DB_NAME */
  var MAX_IMPORT_BYTES = 5 * 1024 * 1024;

  function lang() {
    try { return localStorage.getItem("athar-lang") === "en" ? "en" : "ar"; }
    catch (e) { return "ar"; }
  }
  function t(ar, en) { return lang() === "en" ? en : ar; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>\"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function atharKeys() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && KEY_RE.test(k)) out.push(k);
      }
    } catch (e) {}
    return out.sort();
  }
  function fmtBytes(n) {
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
    return (n / 1048576).toFixed(2) + " MB";
  }

  /* ================= accessibility prefs (applied ASAP) ================= */
  function a11yPrefs() {
    try {
      var p = JSON.parse(lsGet(LS_A11Y) || "{}");
      return { largeFont: !!p.largeFont, contrast: !!p.contrast,
               reduceMotion: !!p.reduceMotion };
    } catch (e) { return { largeFont: false, contrast: false, reduceMotion: false }; }
  }
  function applyA11y() {
    var p = a11yPrefs(), h = document.documentElement;
    h.classList.toggle("athar-a11y-large", p.largeFont);
    h.classList.toggle("athar-a11y-contrast", p.contrast);
    h.classList.toggle("athar-a11y-motion", p.reduceMotion);
    return p;
  }
  applyA11y();

  /* ================= styles (design D) ================= */
  var css = [
    ".axs-skip{position:fixed;top:-60px;inset-inline-start:12px;z-index:10000;background:#14264C;color:#F2D492;padding:10px 16px;border-radius:0 0 12px 12px;font-weight:800;text-decoration:none;transition:top .2s}",
    ".axs-skip:focus{top:0}",
    ".axs-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
    "html.athar-a11y-large{font-size:118%}",
    "html.athar-a11y-large body{font-size:1.06rem;line-height:1.75}",
    "html.athar-a11y-contrast body{--ink:#000;--line:rgba(0,0,0,.55)}",
    "html.athar-a11y-contrast .card,html.athar-a11y-contrast .home-tile{border:2px solid #14264C!important}",
    "html.athar-a11y-contrast a{text-decoration:underline}",
    "html.athar-a11y-motion *,html.athar-a11y-motion *::before,html.athar-a11y-motion *::after{animation-duration:.001s!important;animation-iteration-count:1!important;transition-duration:.001s!important;scroll-behavior:auto!important}",
    "@media (prefers-reduced-motion:reduce){.axs-page *{animation:none!important;transition:none!important}}",
    ".axs-page{position:fixed;inset:0;z-index:9000;overflow-y:auto;background:linear-gradient(180deg,#F7F1DF,#EFE5C8);color:#17233B;font-family:inherit;padding:18px 14px 90px}",
    ".axs-wrap{max-width:640px;margin:0 auto}",
    ".axs-head{display:flex;align-items:center;gap:10px;margin:4px 0 14px}",
    ".axs-back{border:1.5px solid rgba(20,38,76,.35);background:#FFFDF4;color:#14264C;border-radius:999px;padding:7px 14px;font-weight:800;cursor:pointer;font:inherit}",
    ".axs-head h2{margin:0;font-size:1.35rem;color:#14264C}",
    ".axs-card{background:#FFFDF4;border:1.5px solid rgba(193,154,61,.45);border-radius:18px;padding:16px;margin:0 0 14px;box-shadow:0 4px 14px rgba(20,38,76,.08)}",
    ".axs-card h3{margin:0 0 6px;color:#14264C;font-size:1.08rem}",
    ".axs-card p{margin:6px 0;line-height:1.7;color:#33415E}",
    ".axs-note{font-size:.88rem;background:#F3EAD2;border-radius:12px;padding:10px 12px}",
    ".axs-btn{display:inline-block;border:0;border-radius:999px;padding:11px 20px;font:inherit;font-weight:800;cursor:pointer;background:#14264C;color:#F2D492;margin:6px 4px 2px 0}",
    ".axs-btn.gold{background:linear-gradient(135deg,#C19A3D,#8A6414);color:#FFFDF4}",
    ".axs-btn.ghost{background:transparent;color:#14264C;border:1.5px solid rgba(20,38,76,.4)}",
    ".axs-btn.danger{background:#8C2B1B;color:#FFF3EC}",
    ".axs-btn:focus-visible,.axs-back:focus-visible,.axs-switch input:focus-visible+span{outline:3px solid #C19A3D;outline-offset:2px}",
    ".axs-row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:11px 0;border-top:1px dashed rgba(20,38,76,.18)}",
    ".axs-row:first-of-type{border-top:0}",
    ".axs-row b{color:#14264C}.axs-row small{display:block;color:#5A6A8C;line-height:1.6;margin-top:2px}",
    ".axs-switch{position:relative;flex:0 0 auto;width:52px;height:30px}",
    ".axs-switch input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}",
    ".axs-switch span{position:absolute;inset:0;border-radius:999px;background:#C9CFDD;transition:background .2s;pointer-events:none}",
    ".axs-switch span::after{content:'';position:absolute;top:3px;inset-inline-start:3px;width:24px;height:24px;border-radius:50%;background:#FFFDF4;transition:transform .2s;box-shadow:0 1px 4px rgba(0,0,0,.25)}",
    ".axs-switch input:checked+span{background:#14264C}",
    ".axs-switch input:checked+span::after{transform:translateX(-22px)}",
    "[dir=ltr] .axs-switch input:checked+span::after{transform:translateX(22px)}",
    ".axs-status{min-height:1.4em;font-weight:700;color:#1D3565}",
    ".axs-summary{background:#F3EAD2;border-radius:12px;padding:12px;margin:10px 0;line-height:1.8}",
    ".axs-summary ul{margin:6px 0;padding-inline-start:20px;max-height:160px;overflow:auto;font-size:.85rem;direction:ltr;text-align:left}",
    ".axs-ver{display:inline-block;background:#14264C;color:#F2D492;border-radius:999px;padding:2px 12px;font-weight:800;font-size:.85rem}",
    ".axs-new li{margin:8px 0;line-height:1.75}",
    ".axs-dot{position:absolute;top:10px;inset-inline-end:10px;width:12px;height:12px;border-radius:50%;background:#C0392B;border:2px solid #FFFDF4}",
    ".axs-tile{position:relative}",
    ".axs-danger-zone{border-color:rgba(140,43,27,.5)}",
    ".axs-danger-zone h3{color:#8C2B1B}"
  ].join("\n");
  var styleEl = document.createElement("style");
  styleEl.id = "axs-style"; styleEl.textContent = css;
  (document.head || document.documentElement).appendChild(styleEl);

  /* ================= skip link, announcer, landmarks ================= */
  var liveEl = null;
  function announce(msg) {
    if (!liveEl) return;
    liveEl.textContent = "";
    setTimeout(function () { liveEl.textContent = msg; }, 30);
  }
  function injectA11yChrome() {
    if (!document.body) return;
    var main = document.querySelector("main");
    if (main) {
      if (!main.id) main.id = "athar-main";
      if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
      if (!main.getAttribute("aria-label"))
        main.setAttribute("aria-label", t("المحتوى الرئيسي", "Main content"));
    }
    var navs = document.querySelectorAll("nav");
    for (var i = 0; i < navs.length; i++)
      if (!navs[i].getAttribute("aria-label") && !navs[i].getAttribute("aria-labelledby"))
        navs[i].setAttribute("aria-label", t("تنقّل", "Navigation") + " " + (i + 1));
    if (!document.querySelector(".axs-skip")) {
      var a = document.createElement("a");
      a.className = "axs-skip";
      a.href = "#" + (main ? main.id : "athar-main");
      a.textContent = t("تخطَّ إلى المحتوى الرئيسي", "Skip to main content");
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        var m = document.querySelector("main");
        if (m) { m.focus(); m.scrollIntoView(); }
      });
      document.body.insertBefore(a, document.body.firstChild);
    }
    if (!liveEl) {
      liveEl = document.createElement("div");
      liveEl.className = "axs-live";
      liveEl.setAttribute("aria-live", "polite");
      liveEl.setAttribute("role", "status");
      document.body.appendChild(liveEl);
    }
  }

  /* ================= backup / restore ================= */
  function collectBackup() {
    var keys = {}, skipped = 0;
    atharKeys().forEach(function (k) {
      if (SECRET_RE.test(k)) { skipped++; return; }
      keys[k] = lsGet(k);
    });
    return { payload: { app: "athar", kind: "athar-backup", version: 1,
                        exportedAt: new Date().toISOString(), keys: keys },
             count: Object.keys(keys).length, skipped: skipped };
  }
  function exportBackup(statusEl) {
    var b = collectBackup();
    var text = JSON.stringify(b.payload, null, 2);
    var name = "athar-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    var blob = new Blob([text], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    var msg = t("تم تنزيل النسخة الاحتياطية: ", "Backup downloaded: ") +
      b.count + t(" مفتاحًا (", " keys (") + fmtBytes(text.length) + ")" +
      (b.skipped ? t(" — استُبعدت ", " — excluded ") + b.skipped +
        t(" مفاتيح حساسة (رموز/جلسات).", " sensitive keys (tokens/sessions).") : ".");
    if (statusEl) statusEl.textContent = msg;
    announce(msg);
    return b;
  }
  function validateImport(obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj))
      return { error: t("الملف ليس نسخة احتياطية صالحة.", "Not a valid backup file.") };
    if (obj.kind !== "athar-backup" || !obj.keys || typeof obj.keys !== "object")
      return { error: t("هذا الملف ليس نسخة أَثَر الاحتياطية (kind ≠ athar-backup).",
                        "This file is not an ATHAR backup (kind ≠ athar-backup).") };
    var ok = {}, rejected = [], secrets = 0;
    Object.keys(obj.keys).forEach(function (k) {
      var v = obj.keys[k];
      if (!KEY_RE.test(k) || typeof v !== "string") { rejected.push(k); return; }
      if (SECRET_RE.test(k)) { secrets++; return; }
      ok[k] = v;
    });
    if (!Object.keys(ok).length)
      return { error: t("لا توجد مفاتيح صالحة للاستيراد في هذا الملف.",
                        "No importable keys in this file.") };
    return { keys: ok, rejected: rejected, secrets: secrets,
             exportedAt: typeof obj.exportedAt === "string" ? obj.exportedAt : null };
  }

  /* ================= cache / data deletion ================= */
  function deleteIdb(name) {
    return new Promise(function (resolve) {
      try {
        var req = indexedDB.deleteDatabase(name);
        req.onsuccess = req.onerror = req.onblocked = function () { resolve(name); };
      } catch (e) { resolve(name); }
    });
  }
  function clearPacks() {
    var jobs = [deleteIdb(IDB_PACKS)];
    lsDel("athar-packs-meta");
    if (window.caches && caches.keys) {
      jobs.push(caches.keys().then(function (names) {
        return Promise.all(names.filter(function (n) {
          return /athar|pack/i.test(n);
        }).map(function (n) { return caches.delete(n); }));
      }).catch(function () {}));
    }
    return Promise.all(jobs);
  }
  function deleteMyData() {
    var removed = 0;
    atharKeys().forEach(function (k) { lsDel(k); removed++; });
    try {
      var sKeys = [];
      for (var i = 0; i < sessionStorage.length; i++) {
        var k = sessionStorage.key(i);
        if (k && KEY_RE.test(k)) sKeys.push(k);
      }
      sKeys.forEach(function (k) { sessionStorage.removeItem(k); });
    } catch (e) {}
    var jobs = [clearPacks()];
    if (window.indexedDB && indexedDB.databases) {
      jobs.push(indexedDB.databases().then(function (dbs) {
        return Promise.all((dbs || []).filter(function (d) {
          return d && d.name && /^athar/i.test(d.name);
        }).map(function (d) { return deleteIdb(d.name); }));
      }).catch(function () {}));
    }
    return Promise.all(jobs).then(function () { return removed; });
  }

  /* ================= what's new ================= */
  var WHATS_NEW = [{
    version: VERSION, date: "2026-12-19",
    ar: ["محتوى داخلي جديد: صفحات تُفتح داخل أَثَر نفسه دون مغادرة التطبيق.",
         "هوية التصميم D: كحلي وذهبي وعاجي في الصفحات الجديدة.",
         "الحفظ والتلاوة: إخفاء/إظهار الآيات، صوت القارئ، خطة حفظ وسلسلة أيام.",
         "حزم محتوى للتنزيل: نزّل الحزم واقرأ دون اتصال، واحذفها متى شئت من الإعدادات.",
         "صفحة الإعدادات هذه: نسخ احتياطي واستعادة، خصوصية، وخيارات وصولية."],
    en: ["New internal content: pages open inside ATHAR without leaving the app.",
         "Design D identity: navy, gold and ivory across the new pages.",
         "Hifz & recitation: hide/reveal ayahs, reciter audio, memorization plan and streak.",
         "Downloadable content packs: read offline, delete anytime from Settings.",
         "This Settings page: backup/restore, privacy, and accessibility options."]
  }];
  function whatsNewUnseen() { return lsGet(LS_SEEN) !== VERSION; }

  /* ================= page overlay ================= */
  var pageEl = null, lastRoute = null;
  function closePage() {
    if (pageEl) { pageEl.remove(); pageEl = null; }
    document.body.style.overflow = "";
  }
  function openPage(route) {
    closePage();
    lastRoute = route;
    var isSettings = route === "settings";
    var title = isSettings ? t("⚙️ الإعدادات", "⚙️ Settings")
                           : t("✨ ما الجديد", "✨ What's new");
    pageEl = document.createElement("section");
    pageEl.className = "axs-page";
    pageEl.setAttribute("role", "region");
    pageEl.setAttribute("aria-label", title.replace(/^\S+\s/, ""));
    pageEl.dir = lang() === "en" ? "ltr" : "rtl";
    pageEl.innerHTML =
      '<div class="axs-wrap"><div class="axs-head">' +
      '<button type="button" class="axs-back" id="axsBack">‹ ' +
        t("رجوع", "Back") + "</button>" +
      '<h2 tabindex="-1" id="axsTitle">' + esc(title) + "</h2></div>" +
      '<div id="axsBody"></div></div>';
    document.body.appendChild(pageEl);
    document.body.style.overflow = "hidden";
    pageEl.querySelector("#axsBack").addEventListener("click", goBack);
    var body = pageEl.querySelector("#axsBody");
    if (isSettings) renderSettings(body); else renderWhatsNew(body);
    var h = pageEl.querySelector("#axsTitle");
    if (h) h.focus();
    announce(title.replace(/^\S+\s/, ""));
  }
  function goBack() {
    if (location.hash === "#/settings" || location.hash === "#/whats-new") {
      /* Prefer real history; fall back to the profile hub. */
      var before = location.hash;
      history.back();
      setTimeout(function () {
        if (location.hash === before) location.hash = "#/profile";
      }, 350);
    } else closePage();
  }
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && pageEl) goBack();
  });

  function switchRow(id, checked, title, desc) {
    return '<div class="axs-row"><div><b id="axs-lbl-' + id + '">' + esc(title) +
      "</b><small>" + esc(desc) + '</small></div>' +
      '<label class="axs-switch"><input type="checkbox" id="axs-' + id + '"' +
      (checked ? " checked" : "") + ' aria-labelledby="axs-lbl-' + id + '">' +
      "<span aria-hidden=\"true\"></span></label></div>";
  }

  function renderSettings(body) {
    var p = a11yPrefs();
    var optOut = lsGet(LS_OPTOUT) === "1";
    var keys = atharKeys();
    var secretCount = keys.filter(function (k) { return SECRET_RE.test(k); }).length;
    body.innerHTML =
      /* ---- backup / restore ---- */
      '<div class="axs-card"><h3>' + t("💾 النسخ الاحتياطي والاستعادة", "💾 Backup & restore") + "</h3>" +
      "<p>" + t("نزّل ملفًا فيه كل بيانات أَثَر المحلية على هذا الجهاز (" +
        (keys.length - secretCount) + " مفتاحًا: تقدمك وإعداداتك وبيتك)، واستعده على أي جهاز. " +
        "لا تُصدَّر أبدًا مفاتيح الرموز أو الجلسات أو كلمات المرور.",
        "Download a file with all local ATHAR data on this device (" +
        (keys.length - secretCount) + " keys: progress, settings, your house) and restore it anywhere. " +
        "Token, session and password keys are never exported.") + "</p>" +
      '<button type="button" class="axs-btn gold" id="axsExport">' +
        t("تنزيل النسخة الاحتياطية", "Download backup") + "</button>" +
      '<button type="button" class="axs-btn ghost" id="axsImportBtn">' +
        t("استعادة من ملف…", "Restore from file…") + "</button>" +
      '<input type="file" id="axsImportFile" accept="application/json,.json" hidden aria-label="' +
        t("اختيار ملف النسخة الاحتياطية", "Choose backup file") + '">' +
      '<div id="axsImportBox"></div>' +
      '<p class="axs-status" id="axsBackupStatus" role="status"></p></div>' +

      /* ---- privacy ---- */
      '<div class="axs-card"><h3>' + t("🔒 الخصوصية", "🔒 Privacy") + "</h3>" +
      switchRow("optout", optOut,
        t("إيقاف عدّ الزيارات", "Opt out of visit counting"),
        t("عدّاد الزيارات مجهول أصلًا: زيارة واحدة لكل جلسة (المسار واللغة ومصدر الإحالة فقط)، بلا كوكيز ولا بصمة، ويحترم Do Not Track. اختيارك يُحفظ على هذا الجهاز.",
          "The visit counter is already anonymous: one visit per session (path, language, referrer origin only), no cookies or fingerprinting, and it honors Do Not Track. Your choice is saved on this device.")) +
      '<div class="axs-row"><div><b>' + t("حذف حزم المحتوى المنزّلة", "Clear downloaded content packs") +
      "</b><small>" + t("يحذف الحزم المحفوظة للقراءة دون اتصال (قاعدة athar-content-packs وذاكرة التخزين المؤقت) لتوفير المساحة. يمكنك تنزيلها مجددًا في أي وقت؛ تقدمك لا يتأثر.",
        "Deletes offline packs (the athar-content-packs database and cache storage) to free space. You can re-download them anytime; your progress is untouched.") +
      '</small></div><button type="button" class="axs-btn ghost" id="axsClearPacks">' +
        t("حذف الحزم", "Clear packs") + "</button></div>" +
      '<p class="axs-status" id="axsPrivacyStatus" role="status"></p></div>' +

      /* ---- accessibility ---- */
      '<div class="axs-card"><h3>' + t("♿ الوصولية", "♿ Accessibility") + "</h3>" +
      switchRow("large", p.largeFont, t("خط أكبر", "Larger font"),
        t("يكبّر خط الموقع كله ويزيد تباعد الأسطر.", "Enlarges site text and line spacing.")) +
      switchRow("contrast", p.contrast, t("تباين عالٍ", "High contrast"),
        t("نص أغمق وحدود أوضح للبطاقات والروابط.", "Darker text and stronger card/link outlines.")) +
      switchRow("motion", p.reduceMotion, t("تقليل الحركة", "Reduce motion"),
        t("يوقف الحركات والانتقالات تقريبًا في كل الموقع.", "Nearly stops animations and transitions site-wide.")) +
      '<p class="axs-note">' + t("رابط «تخطَّ إلى المحتوى» ومعالم قارئ الشاشة وإعلانات aria-live مفعّلة دائمًا. تُحفظ خياراتك على هذا الجهاز وتُطبَّق فورًا.",
        "The skip-to-content link, screen-reader landmarks and aria-live announcements are always on. Choices save on this device and apply instantly.") + "</p></div>" +

      /* ---- what's new link ---- */
      '<div class="axs-card"><h3>' + t("✨ ما الجديد", "✨ What's new") + "</h3>" +
      "<p>" + t("آخر تحديثات أَثَر (الإصدار ", "Latest ATHAR updates (version ") + VERSION + ").</p>" +
      '<a class="axs-btn ghost" href="#/whats-new">' + t("عرض التحديثات", "View updates") + "</a></div>" +

      /* ---- delete my data ---- */
      '<div class="axs-card axs-danger-zone"><h3>' + t("🗑️ حذف بياناتي", "🗑️ Delete my data") + "</h3>" +
      "<p>" + t("يحذف كل بيانات أَثَر على هذا الجهاز: مفاتيح athar-* في التخزين المحلي، وحزم المحتوى المنزّلة، والذاكرة المؤقتة. لا يمكن التراجع — نزّل نسخة احتياطية أولًا إن أردت الاحتفاظ بتقدمك.",
        "Deletes all ATHAR data on this device: athar-* local-storage keys, downloaded packs, and cache storage. This cannot be undone — download a backup first if you want to keep your progress.") + "</p>" +
      '<p class="axs-note">' + t("بصدق: هذا لا يحذف أي بيانات على الخادم أو حسابك (مثل بيتك في القرية أو مشتريات Ko-fi) إن وُجدت؛ لحذفها تواصل مع صاحب الموقع. الحذف هنا محلي فقط.",
        "Honestly: this does not delete any server-side or account data (such as your village house or Ko-fi purchases) if it exists; contact the site owner for that. Deletion here is local only.") + "</p>" +
      '<div id="axsDeleteBox"><button type="button" class="axs-btn danger" id="axsDelete1">' +
        t("حذف بياناتي من هذا الجهاز", "Delete my data from this device") + "</button></div>" +
      '<p class="axs-status" id="axsDeleteStatus" role="status"></p></div>';

    /* backup wiring */
    body.querySelector("#axsExport").addEventListener("click", function () {
      exportBackup(body.querySelector("#axsBackupStatus"));
    });
    var fileInput = body.querySelector("#axsImportFile");
    body.querySelector("#axsImportBtn").addEventListener("click", function () { fileInput.click(); });
    fileInput.addEventListener("change", function () {
      var f = fileInput.files && fileInput.files[0];
      fileInput.value = "";
      if (!f) return;
      var box = body.querySelector("#axsImportBox");
      var status = body.querySelector("#axsBackupStatus");
      if (f.size > MAX_IMPORT_BYTES) {
        status.textContent = t("الملف كبير جدًا (الحد 5MB).", "File too large (5MB limit).");
        return;
      }
      f.text().then(function (text) {
        var obj;
        try { obj = JSON.parse(text); }
        catch (e) { status.textContent = t("الملف ليس JSON صالحًا.", "File is not valid JSON."); return; }
        var v = validateImport(obj);
        if (v.error) { status.textContent = v.error; announce(v.error); return; }
        var names = Object.keys(v.keys).sort();
        var overwrite = names.filter(function (k) { return lsGet(k) !== null; }).length;
        box.innerHTML = '<div class="axs-summary" role="group" aria-label="' +
          t("ملخص الاستعادة", "Restore summary") + '"><b>' +
          t("ملخص الاستعادة — راجع قبل التأكيد:", "Restore summary — review before confirming:") + "</b><br>" +
          t("سيُستورد ", "Will import ") + names.length + t(" مفتاحًا", " keys") +
          (v.exportedAt ? t(" من نسخة بتاريخ ", " from a backup dated ") + esc(v.exportedAt.slice(0, 10)) : "") +
          t("، منها ", ", of which ") + overwrite +
          t(" ستستبدل بيانات حالية على هذا الجهاز.", " will replace current data on this device.") +
          (v.secrets ? "<br>" + t("استُبعدت ", "Excluded ") + v.secrets +
            t(" مفاتيح حساسة (رموز/جلسات) ولن تُستورد.", " sensitive keys (tokens/sessions); they will not be imported.") : "") +
          (v.rejected.length ? "<br>" + t("رُفضت ", "Rejected ") + v.rejected.length +
            t(" مفاتيح غير صالحة.", " invalid keys.") : "") +
          "<ul>" + names.map(function (k) { return "<li>" + esc(k) + "</li>"; }).join("") + "</ul>" +
          '<button type="button" class="axs-btn gold" id="axsImportYes">' +
            t("تأكيد الاستعادة", "Confirm restore") + "</button>" +
          '<button type="button" class="axs-btn ghost" id="axsImportNo">' +
            t("إلغاء", "Cancel") + "</button></div>";
        box.querySelector("#axsImportNo").addEventListener("click", function () {
          box.innerHTML = "";
          status.textContent = t("أُلغيت الاستعادة؛ لم يتغير شيء.", "Restore cancelled; nothing changed.");
        });
        box.querySelector("#axsImportYes").addEventListener("click", function () {
          var done = 0, failed = 0;
          names.forEach(function (k) {
            try { localStorage.setItem(k, v.keys[k]); done++; }
            catch (e) { failed++; }
          });
          box.innerHTML = "";
          applyA11y(); injectTiles();
          var msg = t("تمت الاستعادة: ", "Restored: ") + done + t(" مفتاحًا", " keys") +
            (failed ? t("، وفشل ", ", failed ") + failed : "") +
            t(". أعد تحميل الصفحة لتظهر كل البيانات المستعادة.", ". Reload the page to see all restored data.");
          status.textContent = msg; announce(msg);
        });
        var yes = box.querySelector("#axsImportYes");
        if (yes) yes.focus();
      }).catch(function () {
        status.textContent = t("تعذّرت قراءة الملف.", "Could not read the file.");
      });
    });

    /* privacy wiring */
    body.querySelector("#axs-optout").addEventListener("change", function (ev) {
      if (ev.target.checked) lsSet(LS_OPTOUT, "1"); else lsDel(LS_OPTOUT);
      var msg = ev.target.checked
        ? t("حُفظ اختيارك: إيقاف عدّ الزيارات على هذا الجهاز.", "Saved: visit counting off on this device.")
        : t("حُفظ اختيارك: عدّ الزيارات المجهول مفعّل.", "Saved: anonymous visit counting on.");
      body.querySelector("#axsPrivacyStatus").textContent = msg; announce(msg);
    });
    body.querySelector("#axsClearPacks").addEventListener("click", function () {
      var st = body.querySelector("#axsPrivacyStatus");
      st.textContent = t("جارٍ حذف الحزم…", "Clearing packs…");
      clearPacks().then(function () {
        var msg = t("حُذفت حزم المحتوى المنزّلة والذاكرة المؤقتة. تقدمك كما هو.",
                    "Downloaded packs and cache cleared. Your progress is untouched.");
        st.textContent = msg; announce(msg);
      });
    });

    /* accessibility wiring */
    [["large", "largeFont"], ["contrast", "contrast"], ["motion", "reduceMotion"]]
    .forEach(function (pair) {
      body.querySelector("#axs-" + pair[0]).addEventListener("change", function (ev) {
        var cur = a11yPrefs();
        cur[pair[1]] = ev.target.checked;
        lsSet(LS_A11Y, JSON.stringify(cur));
        applyA11y();
        announce(t("طُبّق خيار الوصولية وحُفظ.", "Accessibility option applied and saved."));
      });
    });

    /* delete wiring: two-step confirm */
    body.querySelector("#axsDelete1").addEventListener("click", function () {
      var box = body.querySelector("#axsDeleteBox");
      box.innerHTML = '<div class="axs-summary"><b>' +
        t("متأكد؟ سيُحذف كل شيء محليًا ولا يمكن التراجع.",
          "Are you sure? Everything local will be deleted and cannot be undone.") + "</b><br>" +
        '<button type="button" class="axs-btn danger" id="axsDelete2">' +
          t("نعم، احذف نهائيًا", "Yes, delete permanently") + "</button>" +
        '<button type="button" class="axs-btn ghost" id="axsDeleteNo">' +
          t("إلغاء", "Cancel") + "</button></div>";
      box.querySelector("#axsDeleteNo").addEventListener("click", function () {
        renderSettings(body);
      });
      box.querySelector("#axsDelete2").addEventListener("click", function () {
        var st = body.querySelector("#axsDeleteStatus");
        st.textContent = t("جارٍ الحذف…", "Deleting…");
        deleteMyData().then(function (n) {
          applyA11y(); injectTiles();
          var msg = t("حُذفت بياناتك من هذا الجهاز (", "Your data was deleted from this device (") +
            n + t(" مفتاحًا + الحزم والذاكرة المؤقتة). بيانات الخادم/الحساب إن وُجدت لم تُمسّ. أعد تحميل الصفحة للبدء من جديد.",
                  " keys + packs and cache). Server/account data, if any, was not touched. Reload to start fresh.");
          box.innerHTML = "";
          st.textContent = msg; announce(msg);
        });
      });
      var b2 = box.querySelector("#axsDelete2");
      if (b2) b2.focus();
    });
  }

  function renderWhatsNew(body) {
    body.innerHTML = WHATS_NEW.map(function (rel) {
      var items = (lang() === "en" ? rel.en : rel.ar)
        .map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
      return '<div class="axs-card"><span class="axs-ver">' +
        t("الإصدار ", "Version ") + esc(rel.version) + "</span> " +
        '<span class="axs-ver" style="background:#8A6414">' + esc(rel.date) + "</span>" +
        '<ul class="axs-new">' + items + "</ul></div>";
    }).join("") +
    '<p class="axs-note">' + t("تظهر نقطة حمراء على بطاقة «ما الجديد» حتى تفتح هذه الصفحة بعد كل تحديث.",
      "A red dot shows on the What's-new tile until you open this page after each update.") + "</p>";
    lsSet(LS_SEEN, VERSION);
    injectTiles();
  }

  /* ================= tiles ================= */
  function tileHTML() {
    var dot = whatsNewUnseen()
      ? '<span class="axs-dot" aria-label="' + t("جديد", "New") + '"></span>' : "";
    return '<a class="home-tile axs-tile" href="#/settings" data-axs-tile="settings">' +
      '<span class="home-tile-ic">⚙️</span><strong>' + t("الإعدادات", "Settings") +
      "</strong><small>" + t("نسخ احتياطي · خصوصية · وصولية", "Backup · privacy · accessibility") + "</small></a>" +
      '<a class="home-tile axs-tile" href="#/whats-new" data-axs-tile="whats-new">' + dot +
      '<span class="home-tile-ic">✨</span><strong>' + t("ما الجديد", "What's new") +
      "</strong><small>" + t("آخر تحديثات أَثَر", "Latest ATHAR updates") + "</small></a>";
  }
  function injectTiles() {
    var host = document.querySelector("#profile #profileSections") ||
               document.querySelector("#profile") ||
               document.querySelector("#learn .hub-tiles");
    if (!host) return false;
    var existing = host.querySelector('[data-axs-tile="settings"]');
    if (existing) {
      /* refresh only the badge dot state */
      var wn = host.querySelector('[data-axs-tile="whats-new"]');
      if (wn) {
        var hasDot = !!wn.querySelector(".axs-dot");
        if (whatsNewUnseen() && !hasDot)
          wn.insertAdjacentHTML("afterbegin",
            '<span class="axs-dot" aria-label="' + t("جديد", "New") + '"></span>');
        if (!whatsNewUnseen() && hasDot) wn.querySelector(".axs-dot").remove();
      }
      return true;
    }
    if (host.classList && host.classList.contains("hub-tiles")) {
      host.insertAdjacentHTML("beforeend", tileHTML());
    } else {
      var nav = document.createElement("nav");
      nav.className = "hub-tiles axs-tiles";
      nav.setAttribute("aria-label", t("الإعدادات والتحديثات", "Settings and updates"));
      nav.innerHTML = tileHTML();
      host.appendChild(nav);
    }
    return true;
  }

  /* ================= routing / boot ================= */
  function route() {
    var h = location.hash || "";
    if (h === "#/settings") openPage("settings");
    else if (h === "#/whats-new") openPage("whats-new");
    else if (pageEl) closePage();
  }
  window.addEventListener("hashchange", route);

  function boot() {
    injectA11yChrome();
    injectTiles();
    route();
    /* app.js re-renders #profileSections; re-inject tiles if wiped,
       and refresh tile language after a language toggle. */
    var tries = 0;
    var iv = setInterval(function () {
      injectTiles(); injectA11yChrome();
      if (++tries > 20) clearInterval(iv);
    }, 1500);
    document.addEventListener("click", function (ev) {
      if (ev.target.closest && ev.target.closest("#profileLangBtn,[data-lang-btn]")) {
        setTimeout(function () {
          var nav = document.querySelector(".axs-tiles");
          if (nav) { nav.innerHTML = tileHTML(); }
          if (pageEl && lastRoute) openPage(lastRoute);
        }, 300);
      }
    });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.ATHAR_SETTINGS = {
    version: VERSION,
    open: function () { location.hash = "#/settings"; },
    whatsNew: function () { location.hash = "#/whats-new"; },
    exportBackup: function () { return exportBackup(null); },
    applyA11y: applyA11y,
    announce: announce
  };
})();
