/* ATHAR — Quran reader module (quran.js)
   Self-contained: injects its own styles (qr- prefix), a
   <section class="section page" data-page="quran"> appended to <main>,
   and a hub tile into #worship .hub-tiles. Load AFTER app.js:
   app.js treats #/quran as unknown (falls back to home), then this
   module's hashchange listener — registered later — shows the Quran
   section exclusively.
   Routes: #/quran · #/quran/<surah>[/<ayah>] · #/quran/juz/<1-30>
           #/quran/search/<keyword>
   Quran text is NEVER typed in this file. It is fetched at runtime
   from the free AlQuran Cloud API (edition quran-uthmani) and cached
   in localStorage, so previously read surahs work offline.
   Attribution shown in the UI: «النص من AlQuran Cloud». */
(function () {
  "use strict";
  if (window.__atharQuranLoaded) return;
  window.__atharQuranLoaded = true;

  var API = "https://api.alquran.cloud/v1";
  var EDITION = "quran-uthmani";
  var LS = {
    surahs: "athar-quran-surahs",
    surah: function (n) { return "athar-quran-surah-" + n; },
    juz: function (n) { return "athar-quran-juz-" + n; },
    bookmarks: "athar-quran-bookmarks",
    last: "athar-quran-last",
    wird: "athar-quran-wird",
    font: "athar-quran-font"
  };

  /* ---------- language (site-wide: localStorage 'athar-lang') ---------- */
  function lang() {
    try { return localStorage.getItem("athar-lang") === "en" ? "en" : "ar"; }
    catch (e) { return "ar"; }
  }
  var STR = {
    ar: {
      title: "القرآن الكريم", tileSub: "اقرأ · ابحث · ورد يومي",
      sub: "اقرأ وابحث واحفظ موضعك — القليل الدائم.",
      tabSurahs: "السور", tabJuz: "الأجزاء", tabSearch: "بحث في الآيات",
      tabBookmarks: "المحفوظة",
      continueReading: "تابِع من حيث وقفت", ayah: "آية", ayahs: "آيات",
      meccan: "مكية", medinan: "مدنية", juz: "الجزء", page: "صفحة",
      filterPh: "ابحث باسم السورة أو رقمها…",
      searchPh: "اكتب كلمة من الآية…", searchBtn: "ابحث",
      searchHint: "البحث في نص المصحف العثماني؛ إن لم تجد نتيجة جرّب صيغة أخرى للكلمة.",
      searchResults: "نتيجة", searchShowing: "يُعرض أول {n} منها",
      noResults: "لا نتائج مطابقة. جرّب كلمة أخرى أو صيغة مختلفة.",
      tooShort: "اكتب حرفين على الأقل للبحث.",
      loading: "جارٍ التحميل…",
      offline: "لا يوجد اتصال بالإنترنت، وهذه الصفحة غير محفوظة على جهازك بعد. اتصل ثم حاول مجددًا — وما قرأته من قبل يبقى متاحًا دون اتصال.",
      error: "تعذّر تحميل النص الآن. تحقق من الاتصال وحاول مجددًا.",
      retry: "حاول مجددًا", back: "← كل السور", backHome: "عودة",
      prevSurah: "السورة السابقة", nextSurah: "السورة التالية",
      prevJuz: "الجزء السابق", nextJuz: "الجزء التالي",
      fontSmaller: "تصغير الخط", fontBigger: "تكبير الخط",
      bookmark: "حفظ الآية", unbookmark: "إزالة الحفظ",
      bookmarked: "حُفظت الآية", unbookmarked: "أُزيلت من المحفوظة",
      markedRead: "سُجّلت قراءتك هنا", readToday: "قُرئت اليوم",
      tapHint: "المس أي آية لتسجيل موضعك واحتسابها في ورد اليوم.",
      markAll: "تحديد الكل كمقروء", markAllDone: "سُجّلت القراءة كاملة",
      sajda: "سجدة تلاوة",
      noBookmarks: "لا آيات محفوظة بعد. افتح أي سورة واضغط 🔖 عند الآية لحفظها هنا.",
      remove: "إزالة",
      wirdTitle: "ورد اليوم", wirdEdit: "تعديل الهدف", wirdSave: "حفظ الهدف",
      wirdDone: "أنجزت ورد اليوم", wirdComplete: "أتممت ورد اليوم، تقبّل الله 🌙",
      wirdProgress: "{a} من {b} {unit} اليوم",
      unitAyahs: "آيات", unitPages: "صفحات",
      wirdGoalLabel: "هدفي اليومي", streak: "أيام متتالية",
      wirdSaved: "حُفظ هدف الورد",
      attribution: "النص من AlQuran Cloud · Quran text from AlQuran Cloud",
      editionNote: "رسم عثماني (quran-uthmani)",
      invalid: "هذا الرابط غير صحيح.",
      openSurah: "فتح السورة"
    },
    en: {
      title: "The Holy Quran", tileSub: "Read · Search · Daily wird",
      sub: "Read, search and keep your place — small and steady.",
      tabSurahs: "Surahs", tabJuz: "Juz", tabSearch: "Search verses",
      tabBookmarks: "Bookmarks",
      continueReading: "Continue where you left off", ayah: "Ayah", ayahs: "ayahs",
      meccan: "Meccan", medinan: "Medinan", juz: "Juz", page: "Page",
      filterPh: "Search by surah name or number…",
      searchPh: "Type a word from the verse…", searchBtn: "Search",
      searchHint: "Search runs on the Uthmani text; if nothing matches, try another spelling of the word.",
      searchResults: "results", searchShowing: "showing the first {n}",
      noResults: "No matching verses. Try another word or spelling.",
      tooShort: "Type at least two characters to search.",
      loading: "Loading…",
      offline: "You are offline and this page is not saved on your device yet. Reconnect and try again — anything you read before stays available offline.",
      error: "Could not load the text right now. Check your connection and try again.",
      retry: "Try again", back: "← All surahs", backHome: "Back",
      prevSurah: "Previous surah", nextSurah: "Next surah",
      prevJuz: "Previous juz", nextJuz: "Next juz",
      fontSmaller: "Smaller font", fontBigger: "Larger font",
      bookmark: "Bookmark ayah", unbookmark: "Remove bookmark",
      bookmarked: "Ayah bookmarked", unbookmarked: "Bookmark removed",
      markedRead: "Your place is saved here", readToday: "Read today",
      tapHint: "Tap any ayah to save your place and count it toward today's wird.",
      markAll: "Mark all as read", markAllDone: "Reading recorded",
      sajda: "Sajdah of recitation",
      noBookmarks: "No bookmarked ayahs yet. Open a surah and tap 🔖 on an ayah to save it here.",
      remove: "Remove",
      wirdTitle: "Today's wird", wirdEdit: "Edit goal", wirdSave: "Save goal",
      wirdDone: "I completed today's wird", wirdComplete: "Today's wird complete 🌙",
      wirdProgress: "{a} of {b} {unit} today",
      unitAyahs: "ayahs", unitPages: "pages",
      wirdGoalLabel: "My daily goal", streak: "day streak",
      wirdSaved: "Wird goal saved",
      attribution: "النص من AlQuran Cloud · Quran text from AlQuran Cloud",
      editionNote: "Uthmani script (quran-uthmani)",
      invalid: "This link is not valid.",
      openSurah: "Open surah"
    }
  };
  function t(key) { return STR[lang()][key] || STR.ar[key] || key; }
  function fmt(s, vars) {
    return String(s).replace(/\{(\w+)\}/g, function (_, k) {
      return vars[k] != null ? vars[k] : "";
    });
  }

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  var AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
  function arNum(n) {
    return String(n).replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; });
  }
  function normalize(s) {
    return String(s || "")
      .replace(/[ً-ٰٟۖ-ۭ]/g, "")
      .replace(/[إأآٱ]/g, "ا").replace(/ة/g, "ه")
      .replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .toLowerCase().trim();
  }
  function lsGet(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }
  /* Cache write with eviction: if storage is full, drop other cached
     surahs/juz (never bookmarks/wird/last) and retry. */
  function cacheSet(key, value) {
    if (lsSet(key, value)) return;
    try {
      var keys = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k !== key && /^athar-quran-(surah|juz)-\d+$/.test(k)) keys.push(k);
      }
      for (var j = 0; j < keys.length; j++) {
        localStorage.removeItem(keys[j]);
        if (lsSet(key, value)) return;
      }
    } catch (e) { /* cache is best-effort */ }
  }
  function todayKey(offsetDays) {
    var d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    var m = String(d.getMonth() + 1), day = String(d.getDate());
    return d.getFullYear() + "-" + (m.length < 2 ? "0" + m : m) +
      "-" + (day.length < 2 ? "0" + day : day);
  }
  function revelationLabel(type) {
    return type === "Medinan" ? t("medinan") : t("meccan");
  }
  function surahNames(meta) {
    /* Both names always shown (Arabic + English), order follows UI lang. */
    var ar = meta.name || "", en = meta.englishName || "";
    var tr = meta.englishNameTranslation || "";
    return lang() === "en"
      ? { main: en, sub: ar + (tr ? " · " + tr : "") }
      : { main: ar, sub: en + (tr ? " · " + tr : "") };
  }

  /* ---------- API (AlQuran Cloud) ---------- */
  function apiFetch(path) {
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
    return fetch(API + path, ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (res) {
        if (timer) clearTimeout(timer);
        return res.json().catch(function () { return null; }).then(function (body) {
          if (!res.ok || !body || body.code !== 200) {
            var err = new Error("api " + res.status);
            err.status = res.status;
            err.body = body;
            throw err;
          }
          return body.data;
        });
      }, function (err) {
        if (timer) clearTimeout(timer);
        throw err;
      });
  }
  function validSurahList(d) { return Array.isArray(d) && d.length === 114; }
  function validSurah(d) {
    return d && Array.isArray(d.ayahs) && d.ayahs.length > 0 &&
      (!d.numberOfAyahs || d.ayahs.length === d.numberOfAyahs);
  }
  function validJuz(d) { return d && Array.isArray(d.ayahs) && d.ayahs.length > 0; }
  /* Bundled full-Quran pack surahs carry ayahs[] but no numberOfAyahs
     field; derive the count from the ayahs themselves so the header
     never prints undefined. */
  function normalizeSurah(d) {
    if (d && Array.isArray(d.ayahs) && !d.numberOfAyahs)
      d.numberOfAyahs = d.ayahs.length;
    return d;
  }

  function loadSurahList() {
    var cached = lsGet(LS.surahs, null);
    if (validSurahList(cached)) return Promise.resolve(cached);
    if (window.ATHAR_PACKS && ATHAR_PACKS.getQuran) {
      return ATHAR_PACKS.getQuran().then(function (pack) {
        var surahs = pack && (pack.surahs || (pack.data && pack.data.surahs));
        var list = surahs ? surahs.map(function (x) {
          var c = {}; for (var k in x) if (k !== "ayahs") c[k] = x[k];
          if (!c.numberOfAyahs && Array.isArray(x.ayahs))
            c.numberOfAyahs = x.ayahs.length;
          return c;
        }) : null;
        if (validSurahList(list)) { cacheSet(LS.surahs, list); return list; }
        throw new Error("no pack");
      }).catch(function () { return loadSurahListNet(); });
    }
    return loadSurahListNet();
  }
  function loadSurahListNet() {
    return apiFetch("/surah").then(function (data) {
      if (!validSurahList(data)) throw new Error("bad surah list");
      cacheSet(LS.surahs, data);
      return data;
    });
  }
  function loadSurah(n) {
    var cached = lsGet(LS.surah(n), null);
    if (validSurah(cached)) return Promise.resolve(normalizeSurah(cached));
    if (window.ATHAR_PACKS && ATHAR_PACKS.getSurah) {
      return ATHAR_PACKS.getSurah(n).then(function (data) {
        if (validSurah(data)) {
          normalizeSurah(data); cacheSet(LS.surah(n), data); return data;
        }
        throw new Error("no pack");
      }).catch(function () { return loadSurahNet(n); });
    }
    return loadSurahNet(n);
  }
  function loadSurahNet(n) {
    return apiFetch("/surah/" + n + "/" + EDITION).then(function (data) {
      if (!validSurah(data)) throw new Error("bad surah");
      normalizeSurah(data);
      cacheSet(LS.surah(n), data);
      return data;
    });
  }
  function loadJuz(n) {
    var cached = lsGet(LS.juz(n), null);
    if (validJuz(cached)) return Promise.resolve(cached);
    return apiFetch("/juz/" + n + "/" + EDITION).then(function (data) {
      if (!validJuz(data)) throw new Error("bad juz");
      cacheSet(LS.juz(n), data);
      return data;
    });
  }

  /* ---------- user state: bookmarks / last-read / wird / font ---------- */
  function getBookmarks() {
    var b = lsGet(LS.bookmarks, []);
    return Array.isArray(b) ? b : [];
  }
  function isBookmarked(s, a) {
    return getBookmarks().some(function (b) { return b.s === s && b.a === a; });
  }
  function toggleBookmark(entry) {
    var list = getBookmarks();
    var i = list.findIndex(function (b) { return b.s === entry.s && b.a === entry.a; });
    if (i >= 0) { list.splice(i, 1); lsSet(LS.bookmarks, list); return false; }
    entry.ts = Date.now();
    list.unshift(entry);
    lsSet(LS.bookmarks, list);
    return true;
  }
  function getLast() { return lsGet(LS.last, null); }
  function setLast(entry) { entry.ts = Date.now(); lsSet(LS.last, entry); }

  function getWird() {
    var w = lsGet(LS.wird, null);
    if (!w || typeof w !== "object") w = {};
    if (w.type !== "pages" && w.type !== "ayahs") w.type = "ayahs";
    if (!w.goal || w.goal < 1) w.goal = 10;
    if (!w.days || typeof w.days !== "object") w.days = {};
    return w;
  }
  function wirdDay(w, key) {
    if (!w.days[key]) w.days[key] = { ayahs: [], pages: [], done: false };
    var d = w.days[key];
    if (!Array.isArray(d.ayahs)) d.ayahs = [];
    if (!Array.isArray(d.pages)) d.pages = [];
    return d;
  }
  function saveWird(w) {
    /* keep only the last ~90 days so storage stays small */
    var cutoff = todayKey(-90);
    Object.keys(w.days).forEach(function (k) { if (k < cutoff) delete w.days[k]; });
    lsSet(LS.wird, w);
  }
  function wirdCount(w, key) {
    var d = w.days[key];
    if (!d) return 0;
    return w.type === "pages" ? (d.pages || []).length : (d.ayahs || []).length;
  }
  function wirdComplete(w, key) {
    var d = w.days[key];
    return !!d && (d.done === true || wirdCount(w, key) >= w.goal);
  }
  function wirdStreak(w) {
    var streak = 0, offset = wirdComplete(w, todayKey(0)) ? 0 : -1;
    while (wirdComplete(w, todayKey(offset))) { streak++; offset--; }
    return streak;
  }
  /* Record one read ayah toward today's wird (unique per ayah/page). */
  function countRead(s, a, page) {
    var w = getWird(), d = wirdDay(w, todayKey(0));
    var ref = s + ":" + a;
    if (d.ayahs.indexOf(ref) < 0) d.ayahs.push(ref);
    if (page && d.pages.indexOf(page) < 0) d.pages.push(page);
    saveWird(w);
    return w;
  }
  function readTodaySet() {
    var w = getWird(), d = w.days[todayKey(0)];
    var set = {};
    if (d) (d.ayahs || []).forEach(function (r) { set[r] = true; });
    return set;
  }
  function getFont() {
    var f = lsGet(LS.font, 28);
    f = parseInt(f, 10);
    if (isNaN(f)) f = 28;
    return Math.min(42, Math.max(20, f));
  }

  /* ---------- styles (all qr- prefixed, site palette vars) ---------- */
  var CSS = [
    ".qr-wrap{max-width:820px;margin:0 auto}",
    ".qr-head{text-align:center;margin-bottom:14px}",
    ".qr-head h2{font-family:Amiri,serif;color:var(--teal,#174F4A);margin:0 0 4px}",
    ".qr-sub{opacity:.8;margin:0}",
    ".qr-card{background:#FFFDF6;border:1px solid var(--line,#6B3F2429);border-radius:16px;padding:14px 16px;margin:12px 0}",
    ".qr-continue{display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit;border-color:var(--gold2,#C79A3B)}",
    ".qr-continue .qr-ic{font-size:26px}",
    ".qr-continue strong{color:var(--teal,#174F4A);display:block;line-height:1.4}",
    ".qr-continue small{opacity:.75}",
    ".qr-wird-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}",
    ".qr-wird-top strong{color:var(--teal,#174F4A);font-size:17px}",
    ".qr-wird-streak{margin-inline-start:auto;font-weight:700;color:var(--gold,#7A5A12)}",
    ".qr-bar{height:10px;border-radius:999px;background:#EADFC2;overflow:hidden;margin:10px 0 6px}",
    ".qr-bar>i{display:block;height:100%;background:linear-gradient(90deg,var(--teal2,#1D5A52),var(--gold2,#C79A3B));border-radius:999px;transition:width .3s ease}",
    ".qr-wird-meta{display:flex;align-items:center;gap:14px;flex-wrap:wrap}",
    ".qr-check{display:inline-flex;align-items:center;gap:8px;font-weight:700;cursor:pointer;min-height:44px}",
    ".qr-check input{width:20px;height:20px;accent-color:var(--teal,#174F4A)}",
    ".qr-wird-edit{margin-top:6px}",
    ".qr-wird-edit summary{cursor:pointer;font-weight:700;color:var(--teal,#174F4A);min-height:44px;display:flex;align-items:center}",
    ".qr-wird-form{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:6px 0 2px}",
    ".qr-input,.qr-select{padding:11px 14px;border-radius:12px;border:1px solid var(--gold2,#C79A3B);background:#FFFDF4;color:var(--ink,#26362F);font:inherit;font-size:16px}",
    ".qr-input{width:100%}",
    ".qr-wird-form .qr-input{width:96px}",
    ".qr-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:9px 16px;border-radius:12px;border:1px solid var(--gold2,#C79A3B);background:#FFF9EA;color:var(--teal,#174F4A);font:inherit;font-weight:700;cursor:pointer;text-decoration:none}",
    ".qr-btn:hover{border-color:var(--teal,#174F4A)}",
    ".qr-btn.qr-primary{background:linear-gradient(135deg,var(--teal2,#1D5A52),var(--teal,#174F4A));color:#FFF6DE;border-color:var(--teal,#174F4A)}",
    ".qr-btn:disabled{opacity:.45;cursor:default}",
    ".qr-tabs{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 10px;-webkit-overflow-scrolling:touch}",
    ".qr-tab{flex:0 0 auto;min-height:44px;padding:9px 16px;border-radius:999px;border:1px solid var(--gold2,#C79A3B);background:transparent;color:var(--brown,#6B3F24);font:inherit;font-weight:700;cursor:pointer}",
    ".qr-tab.qr-on{background:var(--teal,#174F4A);color:#FFF6DE;border-color:var(--teal,#174F4A)}",
    ".qr-surah-list{display:grid;grid-template-columns:1fr;gap:8px;margin-top:10px}",
    "@media(min-width:700px){.qr-surah-list{grid-template-columns:1fr 1fr}}",
    ".qr-surah{display:flex;align-items:center;gap:12px;background:#FFFDF6;border:1px solid var(--line,#6B3F2429);border-radius:14px;padding:10px 14px;text-decoration:none;color:inherit;min-height:64px}",
    ".qr-surah:hover{border-color:var(--teal,#174F4A)}",
    ".qr-num{flex:0 0 auto;width:40px;height:40px;display:grid;place-items:center;border:1.5px solid var(--gold2,#C79A3B);border-radius:12px;color:var(--teal,#174F4A);font-weight:800;background:#FFF9EA}",
    ".qr-surah-names{flex:1;min-width:0}",
    ".qr-surah-names strong{display:block;font-family:Amiri,serif;font-size:20px;line-height:1.5;color:var(--teal,#174F4A)}",
    ".qr-surah-names small{display:block;opacity:.72;line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".qr-surah-meta{flex:0 0 auto;text-align:end;font-size:13px;opacity:.8;line-height:1.5}",
    ".qr-juz-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin-top:10px}",
    ".qr-juz{display:block;text-align:center;background:#FFFDF6;border:1px solid var(--line,#6B3F2429);border-radius:14px;padding:14px 6px;text-decoration:none;color:var(--teal,#174F4A);font-weight:800;min-height:56px}",
    ".qr-juz:hover{border-color:var(--teal,#174F4A)}",
    ".qr-juz small{display:block;font-weight:400;opacity:.7}",
    ".qr-search-form{display:flex;gap:8px;margin-top:6px}",
    ".qr-search-form .qr-input{flex:1;min-width:0}",
    ".qr-hint{font-size:13.5px;opacity:.75;margin:8px 2px 0}",
    ".qr-result{display:block;background:#FFFDF6;border:1px solid var(--line,#6B3F2429);border-radius:14px;padding:12px 16px;margin:8px 0;text-decoration:none;color:inherit}",
    ".qr-result:hover{border-color:var(--teal,#174F4A)}",
    ".qr-result-text{font-family:Amiri,serif;font-size:21px;line-height:2;text-align:justify}",
    ".qr-result-ref{font-weight:700;color:var(--gold,#7A5A12);font-size:14px;margin-top:4px}",
    ".qr-bm-row{display:flex;align-items:center;gap:10px;background:#FFFDF6;border:1px solid var(--line,#6B3F2429);border-radius:14px;padding:10px 14px;margin:8px 0}",
    ".qr-bm-row a{flex:1;color:inherit;text-decoration:none;min-width:0}",
    ".qr-bm-row strong{color:var(--teal,#174F4A)}",
    ".qr-empty{text-align:center;opacity:.8;padding:22px 10px}",
    ".qr-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px}",
    ".qr-toolbar .qr-spacer{flex:1}",
    ".qr-font-btn{min-width:48px;font-size:17px}",
    ".qr-wird-pill{font-size:13.5px;font-weight:700;color:var(--gold,#7A5A12);border:1px solid var(--gold2,#C79A3B);border-radius:999px;padding:5px 12px;background:#FFF9EA}",
    ".qr-reader-head{text-align:center;border:1.5px solid var(--gold2,#C79A3B);border-radius:18px;background:linear-gradient(160deg,#FFF9EA,#F1E3C4);padding:18px 14px;margin-bottom:14px}",
    ".qr-reader-head h3{font-family:Amiri,serif;font-size:32px;margin:0;color:var(--teal,#174F4A);line-height:1.6}",
    ".qr-reader-head .qr-en{font-weight:700;opacity:.85}",
    ".qr-reader-head .qr-meta{font-size:14px;opacity:.75;margin-top:2px}",
    ".qr-surah-sep{text-align:center;font-family:Amiri,serif;font-size:24px;color:var(--teal,#174F4A);margin:22px 0 10px}",
    ".qr-surah-sep a{color:inherit;text-decoration:none}",
    ".qr-ayah{background:#FFFDF4;border:1px solid var(--line,#6B3F2429);border-radius:14px;padding:12px 16px 8px;margin:8px 0;cursor:pointer}",
    ".qr-ayah.qr-last{border-color:var(--gold2,#C79A3B);box-shadow:0 0 0 2px #C79A3B55}",
    ".qr-ayah.qr-flash{animation:qrFlash 1.2s ease}",
    "@keyframes qrFlash{0%{background:#F1E3C4}100%{background:#FFFDF4}}",
    ".qr-ayah-text{font-family:Amiri,serif;font-size:var(--qr-font-size,28px);line-height:2.15;text-align:justify;color:var(--ink,#26362F)}",
    ".qr-ayah-mark{color:var(--gold,#7A5A12);font-size:.82em;white-space:nowrap}",
    ".qr-sajda{color:var(--teal,#174F4A);font-weight:700}",
    ".qr-ayah-meta{display:flex;align-items:center;gap:10px;font-size:13px;opacity:.85;margin-top:2px}",
    ".qr-ayah-meta .qr-ref{font-weight:800;color:var(--gold,#7A5A12)}",
    ".qr-read-badge{color:var(--teal2,#1D5A52);font-weight:700}",
    ".qr-bm-btn{margin-inline-start:auto;min-width:44px;min-height:44px;border:none;background:transparent;font-size:19px;cursor:pointer;border-radius:10px;opacity:.45;padding:4px}",
    ".qr-bm-btn.qr-on{opacity:1}",
    ".qr-reader-foot{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:18px 0 6px}",
    ".qr-attrib{text-align:center;font-size:13px;opacity:.7;margin:20px 0 4px}",
    ".qr-attrib a{color:var(--teal,#174F4A);font-weight:700}",
    ".qr-msg{text-align:center;padding:26px 14px}",
    ".qr-msg p{max-width:520px;margin:0 auto 14px}",
    ".qr-toast{position:fixed;bottom:92px;inset-inline:0;margin:auto;width:fit-content;max-width:90vw;z-index:130;background:var(--teal,#174F4A);color:#FFF6DE;font-weight:800;padding:10px 20px;border-radius:999px;box-shadow:0 10px 28px #6B3F2440;opacity:0;pointer-events:none;transition:opacity .25s ease;text-align:center}",
    ".qr-toast.qr-show{opacity:1}",
    ".qr-wrap :focus-visible{outline:2px solid var(--teal,#174F4A);outline-offset:2px}",
    "@media(prefers-reduced-motion:reduce){.qr-bar>i,.qr-toast{transition:none}.qr-ayah.qr-flash{animation:none}}"
  ].join("\n");

  /* ---------- DOM scaffolding ---------- */
  var section = null, root = null, tile = null;
  var tab = "surahs";               /* surahs | juz | search | bookmarks */
  var renderToken = 0;              /* guards async races */
  var current = null;               /* reader context for mark-all/bookmarks */
  var surahListMem = null;
  var toastTimer = null;

  function injectStyle() {
    if (document.getElementById("qr-style")) return;
    var st = document.createElement("style");
    st.id = "qr-style";
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  function buildSection() {
    var existing = document.querySelector('[data-page="quran"]');
    if (existing) { section = existing; }
    else {
      section = document.createElement("section");
      section.className = "section page";
      section.setAttribute("data-page", "quran");
      section.id = "quran";
      var main = document.querySelector("main") || document.body;
      main.appendChild(section);
    }
    root = document.createElement("div");
    root.className = "qr-wrap";
    section.appendChild(root);
    root.addEventListener("click", onClick);
    root.addEventListener("submit", onSubmit);
    root.addEventListener("change", onChange);
    root.addEventListener("input", onInput);
  }
  function buildTile() {
    var tiles = document.querySelector("#worship .hub-tiles");
    if (!tiles || tiles.querySelector('[href="#/quran"]')) {
      tile = tiles ? tiles.querySelector('[href="#/quran"]') : null;
      updateTile();
      return;
    }
    tile = document.createElement("a");
    tile.className = "home-tile qr-tile";
    tile.href = "#/quran";
    tiles.insertBefore(tile, tiles.firstChild);
    updateTile();
  }
  function updateTile() {
    if (!tile) return;
    tile.innerHTML =
      '<span class="home-tile-ic" aria-hidden="true">📖</span>' +
      "<strong>" + esc(t("title")) + "</strong>" +
      "<small>" + esc(t("tileSub")) + "</small>";
  }
  function toast(msg) {
    var el = document.querySelector(".qr-toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "qr-toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("qr-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("qr-show"); }, 2200);
  }
  function attributionHTML() {
    return '<p class="qr-attrib">' + esc(t("attribution")) + " · " +
      esc(t("editionNote")) + ' · <a href="https://alquran.cloud" target="_blank" rel="noopener">المصدر ↗</a></p>';
  }
  function loadingHTML() {
    return '<div class="qr-msg" aria-live="polite"><p>⏳ ' + esc(t("loading")) + "</p></div>";
  }
  function errorHTML() {
    var msg = (navigator && navigator.onLine === false) ? t("offline") : t("error");
    return '<div class="qr-msg" role="alert"><p>🌙 ' + esc(msg) + "</p>" +
      '<button type="button" class="qr-btn qr-primary" data-action="retry">' +
      esc(t("retry")) + "</button> " +
      '<a class="qr-btn" href="#/quran">' + esc(t("backHome")) + "</a></div>";
  }

  /* ---------- home view ---------- */
  function continueHTML() {
    var last = getLast();
    if (!last || !last.s) return "";
    var names = surahNames({ name: last.nameAr, englishName: last.nameEn });
    return '<a class="qr-card qr-continue" href="#/quran/' + last.s + "/" + last.a + '">' +
      '<span class="qr-ic" aria-hidden="true">📖</span><span>' +
      "<strong>" + esc(t("continueReading")) + "</strong>" +
      "<small>" + esc(names.main) + " · " + esc(t("ayah")) + " " + last.a +
      " (" + last.s + ":" + last.a + ")</small></span></a>";
  }
  function wirdHTML() {
    var w = getWird(), key = todayKey(0);
    var count = wirdCount(w, key);
    var pct = Math.min(100, Math.round((count / w.goal) * 100));
    var complete = wirdComplete(w, key);
    var streak = wirdStreak(w);
    var unit = w.type === "pages" ? t("unitPages") : t("unitAyahs");
    return '<div class="qr-card" id="qrWirdCard">' +
      '<div class="qr-wird-top"><span aria-hidden="true">🌙</span><strong>' +
      esc(t("wirdTitle")) + "</strong>" +
      (streak > 0 ? '<span class="qr-wird-streak">🔥 ' + streak + " " +
        esc(t("streak")) + "</span>" : "") + "</div>" +
      '<div class="qr-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' +
      w.goal + '" aria-valuenow="' + Math.min(count, w.goal) + '"><i style="width:' +
      pct + '%"></i></div>' +
      '<div class="qr-wird-meta"><span>' +
      esc(fmt(t("wirdProgress"), { a: Math.min(count, w.goal), b: w.goal, unit: unit })) +
      (complete ? " · " + esc(t("wirdComplete")) : "") + "</span>" +
      '<label class="qr-check"><input type="checkbox" data-action="wird-done"' +
      (wirdDay(w, key).done ? " checked" : "") + "> " + esc(t("wirdDone")) +
      "</label></div>" +
      '<details class="qr-wird-edit"><summary>' + esc(t("wirdEdit")) + "</summary>" +
      '<form class="qr-wird-form" data-form="wird">' +
      "<label>" + esc(t("wirdGoalLabel")) + ' <input class="qr-input" type="number" name="goal" min="1" max="6236" value="' +
      w.goal + '" inputmode="numeric"></label>' +
      '<select class="qr-select" name="type" aria-label="' + esc(t("wirdGoalLabel")) + '">' +
      '<option value="ayahs"' + (w.type === "ayahs" ? " selected" : "") + ">" +
      esc(t("unitAyahs")) + "</option>" +
      '<option value="pages"' + (w.type === "pages" ? " selected" : "") + ">" +
      esc(t("unitPages")) + "</option></select>" +
      '<button type="submit" class="qr-btn qr-primary">' + esc(t("wirdSave")) +
      "</button></form></details></div>";
  }
  function tabsHTML() {
    var bm = getBookmarks().length;
    var defs = [
      ["surahs", t("tabSurahs")], ["juz", t("tabJuz")],
      ["search", t("tabSearch")],
      ["bookmarks", t("tabBookmarks") + (bm ? " (" + bm + ")" : "")]
    ];
    return '<div class="qr-tabs" role="tablist">' + defs.map(function (d) {
      return '<button type="button" role="tab" aria-selected="' +
        (tab === d[0]) + '" class="qr-tab' + (tab === d[0] ? " qr-on" : "") +
        '" data-action="tab" data-tab="' + d[0] + '">' + esc(d[1]) + "</button>";
    }).join("") + "</div>";
  }
  function surahListHTML(list, filter) {
    var q = normalize(filter || "");
    var rows = list.filter(function (s) {
      if (!q) return true;
      return String(s.number) === q ||
        normalize(s.name).indexOf(q) >= 0 ||
        normalize(s.englishName).indexOf(q) >= 0 ||
        normalize(s.englishNameTranslation).indexOf(q) >= 0;
    }).map(function (s) {
      var names = surahNames(s);
      return '<a class="qr-surah" href="#/quran/' + s.number + '">' +
        '<span class="qr-num">' + s.number + "</span>" +
        '<span class="qr-surah-names"><strong>' + esc(names.main) + "</strong>" +
        "<small>" + esc(names.sub) + "</small></span>" +
        '<span class="qr-surah-meta">' + (s.numberOfAyahs || (s.ayahs ? s.ayahs.length : "")) + " " + esc(t("ayahs")) +
        "<br>" + esc(revelationLabel(s.revelationType)) + "</span></a>";
    }).join("");
    return rows || '<p class="qr-empty">' + esc(t("noResults")) + "</p>";
  }
  function juzGridHTML() {
    var cells = "";
    for (var n = 1; n <= 30; n++) {
      cells += '<a class="qr-juz" href="#/quran/juz/' + n + '">' + n +
        "<small>" + esc(t("juz")) + " " + n + "</small></a>";
    }
    return '<div class="qr-juz-grid">' + cells + "</div>";
  }
  function searchFormHTML(value) {
    return '<form class="qr-search-form" data-form="search" role="search">' +
      '<input class="qr-input" type="search" name="q" value="' + esc(value || "") +
      '" placeholder="' + esc(t("searchPh")) + '" aria-label="' +
      esc(t("tabSearch")) + '" autocomplete="off">' +
      '<button type="submit" class="qr-btn qr-primary">🔍 ' + esc(t("searchBtn")) +
      "</button></form>" +
      '<p class="qr-hint">' + esc(t("searchHint")) + "</p>";
  }
  function bookmarksHTML() {
    var list = getBookmarks();
    if (!list.length) return '<p class="qr-empty">' + esc(t("noBookmarks")) + "</p>";
    return list.map(function (b) {
      var names = surahNames({ name: b.nameAr, englishName: b.nameEn });
      return '<div class="qr-bm-row"><span aria-hidden="true">🔖</span>' +
        '<a href="#/quran/' + b.s + "/" + b.a + '"><strong>' + esc(names.main) +
        "</strong> · " + esc(t("ayah")) + " " + b.a + " (" + b.s + ":" + b.a +
        ")</a>" +
        '<button type="button" class="qr-btn" data-action="bm-remove" data-s="' +
        b.s + '" data-a="' + b.a + '">' + esc(t("remove")) + "</button></div>";
    }).join("");
  }
  function renderHome(token) {
    current = null;
    var head = '<div class="qr-head"><h2>📖 ' + esc(t("title")) + "</h2>" +
      '<p class="qr-sub">' + esc(t("sub")) + "</p></div>" +
      continueHTML() + wirdHTML() + tabsHTML();
    if (tab === "juz") {
      root.innerHTML = head + juzGridHTML() + attributionHTML();
      return;
    }
    if (tab === "search") {
      root.innerHTML = head + searchFormHTML("") + attributionHTML();
      return;
    }
    if (tab === "bookmarks") {
      root.innerHTML = head + bookmarksHTML() + attributionHTML();
      return;
    }
    /* surahs tab */
    root.innerHTML = head +
      '<input class="qr-input" type="search" id="qrSurahFilter" placeholder="' +
      esc(t("filterPh")) + '" aria-label="' + esc(t("filterPh")) +
      '" autocomplete="off">' +
      '<div class="qr-surah-list" id="qrSurahList">' +
      (surahListMem ? surahListHTML(surahListMem, "") : loadingHTML()) +
      "</div>" + attributionHTML();
    if (surahListMem) return;
    loadSurahList().then(function (list) {
      surahListMem = list;
      if (token !== renderToken) return;
      var box = root.querySelector("#qrSurahList");
      if (box) box.innerHTML = surahListHTML(list, "");
    }).catch(function () {
      if (token !== renderToken) return;
      var box = root.querySelector("#qrSurahList");
      if (box) box.innerHTML = errorHTML();
    });
  }

  /* ---------- reader views (surah / juz) ---------- */
  function wirdPillHTML() {
    var w = getWird(), count = wirdCount(w, todayKey(0));
    var unit = w.type === "pages" ? t("unitPages") : t("unitAyahs");
    return '<span class="qr-wird-pill" id="qrWirdPill">🌙 ' +
      esc(fmt(t("wirdProgress"),
        { a: Math.min(count, w.goal), b: w.goal, unit: unit })) + "</span>";
  }
  function toolbarHTML(prevHref, prevLabel, nextHref, nextLabel) {
    return '<div class="qr-toolbar">' +
      '<a class="qr-btn" href="#/quran">' + esc(t("back")) + "</a>" +
      '<span class="qr-spacer"></span>' + wirdPillHTML() +
      '<button type="button" class="qr-btn qr-font-btn" data-action="font-dec" aria-label="' +
      esc(t("fontSmaller")) + '">A−</button>' +
      '<button type="button" class="qr-btn qr-font-btn" data-action="font-inc" aria-label="' +
      esc(t("fontBigger")) + '">A+</button></div>' +
      '<p class="qr-hint">' + esc(t("tapHint")) + "</p>" +
      (prevHref || nextHref
        ? '<div class="qr-reader-foot" style="margin:8px 0">' +
          (prevHref ? '<a class="qr-btn" href="' + prevHref + '">' + esc(prevLabel) + "</a>" : "") +
          (nextHref ? '<a class="qr-btn" href="' + nextHref + '">' + esc(nextLabel) + "</a>" : "") +
          "</div>"
        : "");
  }
  function ayahHTML(ayah, meta, readSet, last) {
    var s = meta.number, a = ayah.numberInSurah;
    var bm = isBookmarked(s, a);
    var isLast = last && last.s === s && last.a === a;
    var read = !!readSet[s + ":" + a];
    return '<article class="qr-ayah' + (isLast ? " qr-last" : "") +
      '" id="qr-ayah-' + s + "-" + a + '" data-s="' + s + '" data-a="' + a +
      '" data-page="' + (ayah.page || "") + '">' +
      '<div class="qr-ayah-text" dir="rtl" lang="ar">' + esc(ayah.text) +
      ' <span class="qr-ayah-mark">﴿' + arNum(a) + "﴾</span>" +
      (ayah.sajda ? ' <span class="qr-sajda" title="' + esc(t("sajda")) +
        '">۩</span>' : "") + "</div>" +
      '<div class="qr-ayah-meta"><span class="qr-ref">' + s + ":" + a + "</span>" +
      (ayah.juz ? "<span>" + esc(t("juz")) + " " + ayah.juz + "</span>" : "") +
      (ayah.page ? "<span>" + esc(t("page")) + " " + ayah.page + "</span>" : "") +
      (ayah.sajda ? '<span class="qr-sajda">۩ ' + esc(t("sajda")) + "</span>" : "") +
      '<span class="qr-read-badge" data-read-badge' + (read ? "" : " hidden") +
      ">✓ " + esc(t("readToday")) + "</span>" +
      '<button type="button" class="qr-bm-btn' + (bm ? " qr-on" : "") +
      '" data-action="bm-toggle" data-s="' + s + '" data-a="' + a +
      '" aria-pressed="' + bm + '" aria-label="' +
      esc(bm ? t("unbookmark") : t("bookmark")) + '" title="' +
      esc(bm ? t("unbookmark") : t("bookmark")) + '">🔖</button>' +
      "</div></article>";
  }
  function readerFootHTML(prevHref, prevLabel, nextHref, nextLabel) {
    return '<div class="qr-reader-foot">' +
      '<button type="button" class="qr-btn" data-action="mark-all">✓ ' +
      esc(t("markAll")) + "</button>" +
      (prevHref ? '<a class="qr-btn" href="' + prevHref + '">' + esc(prevLabel) + "</a>" : "") +
      '<a class="qr-btn" href="#/quran">' + esc(t("back")) + "</a>" +
      (nextHref ? '<a class="qr-btn qr-primary" href="' + nextHref + '">' + esc(nextLabel) + "</a>" : "") +
      "</div>";
  }
  function scrollToAyah(s, a) {
    var el = root.querySelector("#qr-ayah-" + s + "-" + a);
    if (!el) { window.scrollTo(0, 0); return; }
    el.classList.add("qr-flash");
    var reduced = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
  }
  function applyFont() {
    root.style.setProperty("--qr-font-size", getFont() + "px");
  }

  function renderSurah(n, focusAyah, token) {
    root.innerHTML = loadingHTML();
    loadSurah(n).then(function (data) {
      if (token !== renderToken) return;
      var readSet = readTodaySet(), last = getLast();
      current = { type: "surah", number: n, meta: data, ayahs: data.ayahs };
      var first = data.ayahs[0], lastAyah = data.ayahs[data.ayahs.length - 1];
      var prev = n > 1 ? "#/quran/" + (n - 1) : null;
      var next = n < 114 ? "#/quran/" + (n + 1) : null;
      root.innerHTML =
        toolbarHTML(prev, t("prevSurah"), next, t("nextSurah")) +
        '<div class="qr-reader-head"><h3>' + esc(data.name) + "</h3>" +
        '<div class="qr-en">' + esc(data.englishName) +
        (data.englishNameTranslation ? " · " + esc(data.englishNameTranslation) : "") +
        '</div><div class="qr-meta">' + n + " · " +
        esc(revelationLabel(data.revelationType)) + " · " +
        (data.numberOfAyahs || data.ayahs.length) + " " + esc(t("ayahs")) +
        (first && lastAyah ? " · " + esc(t("juz")) + " " + first.juz +
          (lastAyah.juz !== first.juz ? "–" + lastAyah.juz : "") +
          " · " + esc(t("page")) + " " + first.page +
          (lastAyah.page !== first.page ? "–" + lastAyah.page : "") : "") +
        "</div></div>" +
        data.ayahs.map(function (ayah) {
          return ayahHTML(ayah, data, readSet, last);
        }).join("") +
        readerFootHTML(prev, t("prevSurah"), next, t("nextSurah")) +
        attributionHTML();
      applyFont();
      if (focusAyah) scrollToAyah(n, focusAyah);
      else window.scrollTo(0, 0);
    }).catch(function () {
      if (token !== renderToken) return;
      root.innerHTML = errorHTML() + attributionHTML();
    });
  }

  function renderJuz(n, token) {
    root.innerHTML = loadingHTML();
    loadJuz(n).then(function (data) {
      if (token !== renderToken) return;
      var readSet = readTodaySet(), last = getLast();
      current = { type: "juz", number: n, ayahs: data.ayahs };
      var prev = n > 1 ? "#/quran/juz/" + (n - 1) : null;
      var next = n < 30 ? "#/quran/juz/" + (n + 1) : null;
      var html = toolbarHTML(prev, t("prevJuz"), next, t("nextJuz")) +
        '<div class="qr-reader-head"><h3>' + esc(t("juz")) + " " + n + "</h3>" +
        '<div class="qr-meta">' + data.ayahs.length + " " + esc(t("ayahs")) +
        "</div></div>";
      var lastSurah = null;
      data.ayahs.forEach(function (ayah) {
        var meta = ayah.surah || {};
        if (meta.number !== lastSurah) {
          lastSurah = meta.number;
          var names = surahNames(meta);
          html += '<div class="qr-surah-sep"><a href="#/quran/' + meta.number +
            '" title="' + esc(t("openSurah")) + '">' + esc(meta.name || "") +
            "</a>" + (lang() === "en"
              ? ' <small>(' + esc(names.main) + ")</small>" : "") + "</div>";
        }
        html += ayahHTML(ayah, meta, readSet, last);
      });
      html += readerFootHTML(prev, t("prevJuz"), next, t("nextJuz")) +
        attributionHTML();
      root.innerHTML = html;
      applyFont();
      window.scrollTo(0, 0);
    }).catch(function () {
      if (token !== renderToken) return;
      root.innerHTML = errorHTML() + attributionHTML();
    });
  }

  /* ---------- search view ---------- */
  function renderSearch(keyword, token) {
    current = null;
    var head = '<div class="qr-head"><h2>📖 ' + esc(t("title")) + "</h2></div>" +
      '<div class="qr-toolbar"><a class="qr-btn" href="#/quran">' +
      esc(t("back")) + "</a></div>" + searchFormHTML(keyword);
    if (!keyword || keyword.trim().length < 2) {
      root.innerHTML = head + '<p class="qr-empty">' + esc(t("tooShort")) +
        "</p>" + attributionHTML();
      return;
    }
    root.innerHTML = head + loadingHTML();
    apiFetch("/search/" + encodeURIComponent(keyword.trim()) + "/all/" + EDITION)
      .then(function (data) {
        if (token !== renderToken) return;
        var matches = (data && data.matches) || [];
        var total = (data && data.count) || matches.length;
        var shown = matches.slice(0, 100);
        root.innerHTML = head +
          '<p class="qr-hint">' + total + " " + esc(t("searchResults")) +
          (total > shown.length
            ? " · " + esc(fmt(t("searchShowing"), { n: shown.length })) : "") +
          "</p>" +
          shown.map(function (m) {
            var meta = m.surah || {};
            var names = surahNames(meta);
            return '<a class="qr-result" href="#/quran/' + meta.number + "/" +
              m.numberInSurah + '">' +
              '<div class="qr-result-text" dir="rtl" lang="ar">' + esc(m.text) +
              ' <span class="qr-ayah-mark">﴿' + arNum(m.numberInSurah) +
              "﴾</span></div>" +
              '<div class="qr-result-ref">' + esc(names.main) + " · " +
              meta.number + ":" + m.numberInSurah + "</div></a>";
          }).join("") + attributionHTML();
        window.scrollTo(0, 0);
      })
      .catch(function (err) {
        if (token !== renderToken) return;
        /* AlQuran Cloud returns 404 when nothing matches. */
        if (err && err.status === 404) {
          root.innerHTML = head + '<p class="qr-empty">' + esc(t("noResults")) +
            "</p>" + attributionHTML();
        } else {
          root.innerHTML = head + errorHTML() + attributionHTML();
        }
      });
  }

  /* ---------- interactions ---------- */
  function metaFor(s, a) {
    /* Surah names for bookmark/last entries, from the open reader. */
    if (current && current.type === "surah" && current.number === s) {
      return { nameAr: current.meta.name, nameEn: current.meta.englishName };
    }
    if (current && current.type === "juz") {
      for (var i = 0; i < current.ayahs.length; i++) {
        var ay = current.ayahs[i];
        if (ay.surah && ay.surah.number === s && ay.numberInSurah === a) {
          return { nameAr: ay.surah.name, nameEn: ay.surah.englishName };
        }
      }
    }
    if (surahListMem) {
      var found = surahListMem[s - 1];
      if (found && found.number === s) {
        return { nameAr: found.name, nameEn: found.englishName };
      }
    }
    return { nameAr: "", nameEn: "" };
  }
  function refreshWirdPill() {
    var pill = root.querySelector("#qrWirdPill");
    if (pill) pill.outerHTML = wirdPillHTML();
  }
  function markRead(s, a, page, el) {
    var names = metaFor(s, a);
    setLast({ s: s, a: a, nameAr: names.nameAr, nameEn: names.nameEn });
    countRead(s, a, page);
    root.querySelectorAll(".qr-ayah.qr-last").forEach(function (x) {
      x.classList.remove("qr-last");
    });
    if (el) {
      el.classList.add("qr-last", "qr-flash");
      var badge = el.querySelector("[data-read-badge]");
      if (badge) badge.hidden = false;
    }
    refreshWirdPill();
  }

  function onClick(e) {
    var btn = e.target.closest ? e.target.closest("[data-action]") : null;
    if (btn) {
      var action = btn.getAttribute("data-action");
      if (action === "tab") {
        tab = btn.getAttribute("data-tab") || "surahs";
        render();
        return;
      }
      if (action === "retry") { render(); return; }
      if (action === "font-inc" || action === "font-dec") {
        var f = getFont() + (action === "font-inc" ? 2 : -2);
        f = Math.min(42, Math.max(20, f));
        lsSet(LS.font, f);
        applyFont();
        return;
      }
      if (action === "bm-toggle") {
        var s = +btn.getAttribute("data-s"), a = +btn.getAttribute("data-a");
        var names = metaFor(s, a);
        var added = toggleBookmark(
          { s: s, a: a, nameAr: names.nameAr, nameEn: names.nameEn });
        btn.classList.toggle("qr-on", added);
        btn.setAttribute("aria-pressed", String(added));
        btn.setAttribute("aria-label", added ? t("unbookmark") : t("bookmark"));
        toast(added ? t("bookmarked") : t("unbookmarked"));
        return;
      }
      if (action === "bm-remove") {
        toggleBookmark({ s: +btn.getAttribute("data-s"),
          a: +btn.getAttribute("data-a") });
        toast(t("unbookmarked"));
        render();
        return;
      }
      if (action === "mark-all" && current) {
        var w = getWird(), d = wirdDay(w, todayKey(0));
        current.ayahs.forEach(function (ay) {
          var sn = current.type === "surah"
            ? current.number : (ay.surah && ay.surah.number);
          if (!sn) return;
          var ref = sn + ":" + ay.numberInSurah;
          if (d.ayahs.indexOf(ref) < 0) d.ayahs.push(ref);
          if (ay.page && d.pages.indexOf(ay.page) < 0) d.pages.push(ay.page);
        });
        saveWird(w);
        var lastAy = current.ayahs[current.ayahs.length - 1];
        if (lastAy) {
          var ls = current.type === "surah"
            ? current.number : (lastAy.surah && lastAy.surah.number);
          var nm = metaFor(ls, lastAy.numberInSurah);
          setLast({ s: ls, a: lastAy.numberInSurah,
            nameAr: nm.nameAr, nameEn: nm.nameEn });
        }
        root.querySelectorAll("[data-read-badge]").forEach(function (b) {
          b.hidden = false;
        });
        refreshWirdPill();
        toast(t("markAllDone"));
        return;
      }
    }
    /* Tap an ayah = save place + count toward today's wird. */
    var ayahEl = e.target.closest ? e.target.closest(".qr-ayah") : null;
    if (ayahEl && root.contains(ayahEl)) {
      markRead(+ayahEl.getAttribute("data-s"), +ayahEl.getAttribute("data-a"),
        +ayahEl.getAttribute("data-page") || null, ayahEl);
      toast(t("markedRead"));
    }
  }
  function onSubmit(e) {
    var form = e.target.closest ? e.target.closest("[data-form]") : null;
    if (!form) return;
    e.preventDefault();
    var kind = form.getAttribute("data-form");
    if (kind === "search") {
      var q = form.querySelector('[name="q"]').value.trim();
      if (q.length < 2) { toast(t("tooShort")); return; }
      var target = "#/quran/search/" + encodeURIComponent(q);
      if (location.hash === target) render();
      else location.hash = target;
    } else if (kind === "wird") {
      var w = getWird();
      var goal = parseInt(form.querySelector('[name="goal"]').value, 10);
      var type = form.querySelector('[name="type"]').value;
      w.type = type === "pages" ? "pages" : "ayahs";
      if (isNaN(goal) || goal < 1) goal = 1;
      w.goal = Math.min(w.type === "pages" ? 604 : 6236, goal);
      saveWird(w);
      toast(t("wirdSaved"));
      render();
    }
  }
  function onChange(e) {
    var el = e.target;
    if (el.getAttribute && el.getAttribute("data-action") === "wird-done") {
      var w = getWird(), d = wirdDay(w, todayKey(0));
      d.done = !!el.checked;
      saveWird(w);
      render(); /* refresh progress bar / complete note, keep tab */
    }
  }
  function onInput(e) {
    if (e.target.id !== "qrSurahFilter" || !surahListMem) return;
    var box = root.querySelector("#qrSurahList");
    if (box) box.innerHTML = surahListHTML(surahListMem, e.target.value);
  }

  /* ---------- routing ----------
     app.js (loaded before this file) sees #/quran as unknown and
     activates home; our listener runs after it and takes over.
     Navigating away is handled by app.js toggling every [data-page],
     including this section; we also clear ourselves defensively. */
  function parseQuranRoute() {
    var h = location.hash || "";
    if (h !== "#/quran" && h.indexOf("#/quran/") !== 0) return null;
    var parts = h.slice("#/quran".length).split("/").filter(Boolean);
    if (!parts.length) return { view: "home" };
    if (parts[0] === "juz") {
      var j = parseInt(parts[1], 10);
      return (j >= 1 && j <= 30) ? { view: "juz", n: j } : { view: "invalid" };
    }
    if (parts[0] === "search") {
      var kw = "";
      try { kw = decodeURIComponent(parts.slice(1).join("/")); }
      catch (e) { kw = parts.slice(1).join("/"); }
      return { view: "search", keyword: kw };
    }
    var s = parseInt(parts[0], 10);
    if (String(s) === parts[0] && s >= 1 && s <= 114) {
      var a = parts[1] ? parseInt(parts[1], 10) : null;
      return { view: "surah", n: s, ayah: (a && a >= 1) ? a : null };
    }
    return { view: "invalid" };
  }
  function showExclusively() {
    document.querySelectorAll("[data-page]").forEach(function (el) {
      el.classList.toggle("active", el === section);
    });
    document.querySelectorAll("[data-page-link]").forEach(function (a) {
      var on = a.getAttribute("data-page-link") === "worship";
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.title = t("title") + " · أَثَر";
  }
  function render() {
    var route = parseQuranRoute();
    if (!route) return;
    var token = ++renderToken;
    section.setAttribute("dir", lang() === "en" ? "ltr" : "rtl");
    section.setAttribute("lang", lang());
    showExclusively();
    if (route.view === "home") {
      renderHome(token);
      window.scrollTo(0, 0);
    } else if (route.view === "surah") {
      renderSurah(route.n, route.ayah, token);
    } else if (route.view === "juz") {
      renderJuz(route.n, token);
    } else if (route.view === "search") {
      tab = "search";
      renderSearch(route.keyword, token);
    } else {
      current = null;
      root.innerHTML = '<div class="qr-msg"><p>' + esc(t("invalid")) + "</p>" +
        '<a class="qr-btn qr-primary" href="#/quran">' + esc(t("back")) +
        "</a></div>" + attributionHTML();
      window.scrollTo(0, 0);
    }
  }
  function onHashChange() {
    if (parseQuranRoute()) render();
    else if (section) section.classList.remove("active");
  }

  /* ---------- init ---------- */
  function init() {
    injectStyle();
    buildSection();
    buildTile();
    window.addEventListener("hashchange", onHashChange);
    /* Follow the site language toggle (app.js flips <html dir/lang>
       and localStorage 'athar-lang' without reloading). */
    if ("MutationObserver" in window) {
      var lastLang = lang();
      new MutationObserver(function () {
        if (lang() === lastLang) return;
        lastLang = lang();
        updateTile();
        if (parseQuranRoute()) render();
      }).observe(document.documentElement,
        { attributes: true, attributeFilter: ["dir", "lang"] });
    }
    if (parseQuranRoute()) render();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
