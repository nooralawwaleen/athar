/* ATHAR extras-search.js — part A (single-file, self-contained).
   Integration: ONE line after app.js (and after quran.js / learn-plus.js /
   books-reader.js / content-pack.js when present) in index.html:
     <script defer src="extras-search.js"></script>
   Design D: white / navy #14264C / gold, Arabic primary (en via athar-lang).

   Adds:
   1) #/search-all[/<query>] — comprehensive voice + text search, tile in
      #learn .hub-tiles. Voice: Web Speech API (ar-SA; en-US in English UI)
      where the browser provides it, text input always. Sources, grouped:
      - Quran: downloaded ATHAR_PACKS full pack when present (searched
        locally, normalized), else api.alquran.cloud search (Uthmani).
      - Hadith: fawazahmed0 sections already used by learn-plus.js
        (Nawawi full; Bukhari 1-3; Muslim 1; Abu Dawud/Tirmidhi/Nasa'i/
        Ibn Majah section 1). If a full collection pack is downloaded via
        ATHAR_PACKS, that whole collection is searched instead and the
        result scope says so. Grades shown only as sourced.
      - Adhkar / lessons: DOM-independent curated title+keyword index
        (chapter/lesson texts live in their own modules and are NOT
        exposed on window, so only titles are searched — stated in UI).
      - Names of Allah: Aladhan asmaAlHusna (same source as names-duas.js),
        Arabic name + transliteration + English meaning as sourced.
      - Books/articles/investigations/claims/benefits from
        window.ATHAR_DATA (+ ATHAR_DATA_EN) when present.
      Every result links internally and carries a save-to-favorites button.
   2) Night mushaf mode: toggle injected into the #/quran reader toolbar
      (and quran home head), preference in localStorage
      "athar-night-mushaf", class "xs-night-mushaf" on <html> and <body>.
      Dark navy reader, ayah font +30% over the reader's own size setting,
      wider line-height. Colour rules yield to hifz.js themes
      (.hf-theme-sepia / .hf-theme-dark): if one is active only the larger
      type applies, its colours are never overridden.
   3) #/favorites — favorites & folders, tile in #learn .hub-tiles.
      Save buttons injected where feasible: header (current page), each
      ayah's meta row, book-reader toolbar, hadith cards, search results.
      Create/rename/delete folders, move items between folders, delete
      items; all in localStorage "athar-favorites-v1", internal links only.
   app.js does not know these routes, so routing re-asserts after it
   (setTimeout 0 on hashchange), like the other modules. */
(function () {
  "use strict";
  if (window.__atharExtrasSearch) return;
  window.__atharExtrasSearch = true;

  /* ---------------- helpers ---------------- */
  function lang() {
    try { return localStorage.getItem("athar-lang") === "en" ? "en" : "ar"; }
    catch (e) { return "ar"; }
  }
  function t(ar, en) { return lang() === "en" ? en : ar; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function lsGet(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function lsSet(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  /* Arabic-normalized matching: strip harakat/Quranic marks/tatweel,
     unify alef/ya/ta-marbuta/hamza forms. */
  function norm(s) {
    return String(s || "")
      .replace(/[ً-ٰٟۖ-ۭـ]/g, "")
      .replace(/[إأآٱا]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
      .replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .toLowerCase().replace(/\s+/g, " ").trim();
  }
  function matchesAll(haystack, query) {
    var h = norm(haystack);
    var toks = norm(query).split(" ").filter(Boolean);
    return toks.length > 0 && toks.every(function (tok) { return h.indexOf(tok) >= 0; });
  }
  function data() {
    if (lang() === "en" && window.ATHAR_DATA_EN) return window.ATHAR_DATA_EN;
    return window.ATHAR_DATA || null;
  }
  function uid(p) {
    return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function clip(s, n) {
    s = String(s || "").replace(/\s+/g, " ").trim();
    return s.length > n ? s.slice(0, n) + "…" : s;
  }

  /* ---------------- styles (xs-, design D) ---------------- */
  var css = [
    ".xs-wrap{max-width:820px;margin:0 auto;color:#14264C}",
    ".xs-wrap h2{font-family:Amiri,serif;color:#0E1B38;margin:0 0 4px}",
    ".xs-sub{opacity:.85;line-height:1.9;margin:0 0 14px}",
    ".xs-note{background:#fff;border:1px solid rgba(201,162,39,.55);border-inline-start:4px solid #C9A227;border-radius:14px;padding:12px 16px;line-height:1.9;font-size:.93rem;margin:0 0 14px}",
    ".xs-form{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}",
    ".xs-input{flex:1;min-width:200px;box-sizing:border-box;padding:13px 16px;border-radius:14px;border:1.5px solid rgba(20,38,76,.35);background:#fff;color:#14264C;font:inherit;font-size:16px}",
    ".xs-input:focus{outline:2px solid #C9A227;outline-offset:1px}",
    ".xs-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:48px;padding:10px 20px;border-radius:14px;border:1px solid #14264C;background:#14264C;color:#fff;font:inherit;font-weight:800;cursor:pointer;text-decoration:none}",
    ".xs-btn.xs-gold{background:linear-gradient(160deg,#E3C26A,#A87C1F);border-color:#A87C1F;color:#0E1B38}",
    ".xs-btn.xs-ghost{background:#fff;color:#14264C;border-color:rgba(20,38,76,.35)}",
    ".xs-btn:disabled{opacity:.45;cursor:default}",
    ".xs-btn.xs-listening{background:#8A1F1F;border-color:#8A1F1F;color:#fff;animation:xs-pulse 1.2s ease-in-out infinite}",
    "@keyframes xs-pulse{50%{opacity:.65}}",
    ".xs-voice-note{font-size:.9rem;line-height:1.8;opacity:.85;margin:0 0 12px}",
    ".xs-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}",
    ".xs-chip{border:1.5px solid rgba(20,38,76,.35);background:#fff;color:#14264C;border-radius:999px;padding:7px 16px;font:inherit;font-weight:700;cursor:pointer;text-decoration:none}",
    ".xs-chip:hover{border-color:#C9A227}",
    ".xs-group{margin:0 0 22px}",
    ".xs-group-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;border-bottom:2px solid rgba(201,162,39,.5);padding-bottom:6px;margin:0 0 6px}",
    ".xs-group-h h3{font-family:Amiri,serif;font-size:1.3rem;color:#0E1B38;margin:0}",
    ".xs-count{font-size:.88rem;font-weight:800;color:#8A6414}",
    ".xs-scope{font-size:.88rem;line-height:1.8;opacity:.8;margin:0 0 10px}",
    ".xs-scope a{color:#14264C;font-weight:700}",
    ".xs-result{display:flex;gap:10px;align-items:flex-start;background:#fff;border:1px solid rgba(20,38,76,.16);border-inline-start:4px solid #C9A227;border-radius:14px;padding:13px 16px;margin:0 0 9px}",
    ".xs-result-main{flex:1;min-width:0}",
    ".xs-result a.xs-open{color:inherit;text-decoration:none;display:block}",
    ".xs-result a.xs-open:hover .xs-item-title{color:#8A6414}",
    ".xs-item-title{font-weight:800;color:#0E1B38;line-height:1.7}",
    ".xs-result-text{font-family:Amiri,serif;font-size:1.22rem;line-height:2.05;margin:0;color:#14264C}",
    ".xs-item-note{line-height:1.85;opacity:.88;margin:4px 0 0;font-size:.95rem}",
    ".xs-meta{font-size:.87rem;font-weight:700;color:#8A6414;margin-top:5px;line-height:1.8}",
    ".xs-status{background:#fff;border:1px dashed rgba(20,38,76,.3);border-radius:14px;padding:16px;text-align:center;line-height:1.9;opacity:.9}",
    ".xs-save{flex:0 0 auto;min-width:44px;min-height:44px;border-radius:12px;border:1px solid rgba(201,162,39,.65);background:#F7EFD8;color:#8A6414;font-size:19px;cursor:pointer;line-height:1}",
    ".xs-save.xs-saved{background:#C9A227;color:#fff}",
    ".xs-folder-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 14px}",
    ".xs-folder-bar .xs-input{flex:1;min-width:170px;min-height:48px}",
    ".xs-folder{background:#fff;border:1px solid rgba(20,38,76,.16);border-top:3px solid #14264C;border-radius:16px;padding:16px;margin:0 0 16px}",
    ".xs-folder-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px}",
    ".xs-folder-h h3{font-family:Amiri,serif;font-size:1.25rem;color:#0E1B38;margin:0;flex:1;min-width:120px}",
    ".xs-mini{border:1px solid rgba(20,38,76,.35);background:#EEF1F7;color:#14264C;border-radius:999px;padding:7px 14px;font:inherit;font-weight:700;font-size:.9rem;cursor:pointer;min-height:38px}",
    ".xs-mini.xs-del{background:transparent;color:#B42828;border-color:rgba(180,40,40,.5)}",
    ".xs-fav{display:flex;gap:10px;align-items:flex-start;border-top:1px dashed rgba(20,38,76,.18);padding:11px 0}",
    ".xs-fav:first-of-type{border-top:0}",
    ".xs-fav-main{flex:1;min-width:0}",
    ".xs-fav a{color:#0E1B38;font-weight:800;text-decoration:none;line-height:1.7}",
    ".xs-fav a:hover{color:#8A6414}",
    ".xs-kind{display:inline-block;font-size:.78rem;font-weight:800;background:#EEF1F7;color:#14264C;border:1px solid rgba(20,38,76,.2);border-radius:999px;padding:1px 10px;margin-inline-end:6px}",
    ".xs-move{font:inherit;font-size:.9rem;padding:8px 10px;border-radius:10px;border:1.5px solid rgba(20,38,76,.35);background:#fff;color:#14264C;max-width:150px}",
    ".xs-empty{text-align:center;background:#fff;border:1px dashed rgba(20,38,76,.3);border-radius:16px;padding:30px 18px;line-height:2}",
    ".xs-toast{position:fixed;bottom:96px;inset-inline:0;margin:auto;width:fit-content;max-width:92vw;z-index:220;background:#14264C;color:#fff;font-weight:800;padding:11px 20px;border-radius:999px;box-shadow:0 10px 28px rgba(14,27,56,.35);opacity:0;pointer-events:none;transition:opacity .25s;text-align:center}",
    ".xs-toast.xs-show{opacity:1;pointer-events:auto}",
    ".xs-toast a{color:#E3C26A}",
    ".xs-pop{position:fixed;z-index:230;background:#fff;border:1px solid rgba(20,38,76,.25);border-radius:14px;box-shadow:0 14px 36px rgba(14,27,56,.28);padding:8px;min-width:210px;max-width:88vw}",
    ".xs-pop h4{margin:4px 8px 8px;color:#0E1B38;font-size:.95rem}",
    ".xs-pop button{display:block;width:100%;text-align:start;background:transparent;border:0;border-radius:10px;padding:10px;font:inherit;font-weight:700;color:#14264C;cursor:pointer}",
    ".xs-pop button:hover{background:#F7EFD8}",
    ".xs-header-fav{min-width:40px;min-height:40px;border-radius:999px;border:1px solid rgba(201,162,39,.7);background:#F7EFD8;color:#8A6414;font-size:17px;cursor:pointer;line-height:1}",
    ".xs-ayah-fav{min-width:44px;min-height:44px;border:none;background:transparent;font-size:18px;cursor:pointer;border-radius:10px;opacity:.55;padding:4px;line-height:1}",
    ".xs-ayah-fav.xs-saved{opacity:1}",
    ".xs-night-btn{font:inherit;font-weight:800}",
    ".xs-night-btn[aria-pressed=\"true\"]{background:#14264C!important;color:#F2D492!important;border-color:#C9A227!important}",
    /* ---- night mushaf: colours yield to hifz themes, type always grows ---- */
    "html.xs-night-mushaf [data-page=\"quran\"] .qr-ayah-text{font-size:calc(var(--qr-font-size,28px)*1.3);line-height:2.55}",
    "html.xs-night-mushaf [data-page=\"quran\"] .qr-result-text{font-size:27px;line-height:2.4}",
    "html.xs-night-mushaf body:has([data-page=\"quran\"].active){background:#0B1730!important}",
    "html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark){background:#0B1730;color:#EDE4CB;border-radius:18px}",
    "html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-ayah{background:#101F42;border-color:rgba(201,162,39,.4)}",
    "html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-ayah-text{color:#F5EDD6}",
    "html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-reader-head{background:linear-gradient(160deg,#14264C,#0E1B38);border-color:#C9A227;color:#EDE4CB}",
    "html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-reader-head h3,html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-head h2,html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-surah-sep{color:#F2D492}",
    "html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-card,html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-surah,html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-juz,html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-result,html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-bm-row{background:#101F42;border-color:rgba(201,162,39,.35);color:#EDE4CB}",
    "html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-surah-names strong,html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-wird-top strong{color:#F2D492}",
    "html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-btn{background:#14264C;color:#F2D492;border-color:rgba(201,162,39,.6)}",
    "html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-input,html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-select{background:#0E1B38;color:#F5EDD6;border-color:rgba(201,162,39,.6)}",
    "html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-ayah-mark,html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .qr-ayah-meta .qr-ref{color:#E3C26A}",
    "html.xs-night-mushaf [data-page=\"quran\"]:not(.hf-theme-sepia):not(.hf-theme-dark) .hf-card{background:#101F42;border-color:rgba(201,162,39,.35);color:#EDE4CB}",
    "@media(prefers-reduced-motion:reduce){.xs-toast{transition:none}.xs-btn.xs-listening{animation:none}}"
  ].join("\n");
  var style = document.createElement("style");
  style.id = "xs-style";
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------------- favorites store ---------------- */
  var FAV_KEY = "athar-favorites-v1";
  var NIGHT_KEY = "athar-night-mushaf";
  function favStore() {
    var s = lsGet(FAV_KEY, null);
    if (!s || typeof s !== "object") s = {};
    if (!Array.isArray(s.folders)) s.folders = [];
    if (!Array.isArray(s.items)) s.items = [];
    if (!s.folders.some(function (f) { return f && f.id === "default"; }))
      s.folders.unshift({ id: "default", name: t("المفضلة", "Favorites"), created: 0 });
    s.items.forEach(function (it) {
      if (!s.folders.some(function (f) { return f.id === it.folderId; })) it.folderId = "default";
    });
    return s;
  }
  function favSave(s) { lsSet(FAV_KEY, s); }
  /* Identity is href + title, so several hadiths/names/lessons that share
     one page route can each be saved. */
  function favExists(href, title) {
    return favStore().items.some(function (it) {
      return it.href === href && (title == null || it.title === clip(title, 160));
    });
  }
  function addFavorite(payload, folderId) {
    var s = favStore();
    if (s.items.some(function (it) {
      return it.href === payload.href && it.title === (clip(payload.title, 160) || payload.href);
    })) return "exists";
    s.items.unshift({
      id: uid("i"), folderId: folderId || "default",
      kind: payload.kind || "page", title: clip(payload.title, 160) || payload.href,
      sub: clip(payload.sub, 200), snippet: clip(payload.snippet, 320),
      href: payload.href, ts: Date.now()
    });
    favSave(s);
    return "added";
  }

  /* toast + folder picker popover */
  var toastEl = null, toastTimer = null;
  function toast(html) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "xs-toast";
      toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = html;
    toastEl.classList.add("xs-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("xs-show"); }, 3200);
  }
  var popEl = null;
  function closePop() { if (popEl) { popEl.remove(); popEl = null; } }
  function openFolderPicker(anchor, payload) {
    closePop();
    if (favExists(payload.href, payload.title)) {
      toast(t("محفوظة مسبقًا في مفضلتك ⭐ ", "Already in your favorites ⭐ ") +
        '<a href="#/favorites">' + t("افتح المفضلة", "Open favorites") + "</a>");
      return;
    }
    var s = favStore();
    popEl = document.createElement("div");
    popEl.className = "xs-pop";
    popEl.setAttribute("role", "menu");
    popEl.innerHTML = "<h4>" + t("⭐ احفظ في مجلد:", "⭐ Save to folder:") + "</h4>" +
      s.folders.map(function (f) {
        return '<button type="button" data-xs-folder="' + esc(f.id) + '">📁 ' + esc(f.name) + "</button>";
      }).join("") +
      '<button type="button" data-xs-folder="__new">➕ ' + t("مجلد جديد…", "New folder…") + "</button>";
    document.body.appendChild(popEl);
    var r = anchor.getBoundingClientRect();
    var top = Math.min(window.innerHeight - popEl.offsetHeight - 10, r.bottom + 6);
    var left = Math.max(8, Math.min(window.innerWidth - popEl.offsetWidth - 8, r.left));
    popEl.style.top = Math.max(8, top) + "px";
    popEl.style.left = left + "px";
    popEl.querySelectorAll("[data-xs-folder]").forEach(function (b) {
      b.addEventListener("click", function () {
        var fid = b.getAttribute("data-xs-folder");
        closePop();
        if (fid === "__new") {
          var name = window.prompt(t("اسم المجلد الجديد:", "New folder name:"), "");
          if (!name || !name.trim()) return;
          var st = favStore();
          fid = uid("f");
          st.folders.push({ id: fid, name: name.trim().slice(0, 60), created: Date.now() });
          favSave(st);
        }
        var res = addFavorite(payload, fid);
        refreshSavedButtons();
        toast(res === "added"
          ? t("حُفظت في مفضلتك ⭐ ", "Saved to favorites ⭐ ") +
            '<a href="#/favorites">' + t("افتح المفضلة", "Open favorites") + "</a>"
          : t("محفوظة مسبقًا ⭐", "Already saved ⭐"));
      });
    });
  }
  document.addEventListener("click", function (e) {
    if (popEl && !popEl.contains(e.target) &&
        !(e.target.closest && e.target.closest("[data-xs-save-btn]"))) closePop();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closePop();
  });
  function refreshSavedButtons() {
    document.querySelectorAll("[data-xs-ayah-btn]").forEach(function (b) {
      var saved = favExists(b.getAttribute("data-xs-ayah-btn"));
      b.classList.toggle("xs-saved", saved);
      b.textContent = saved ? "⭐" : "☆";
    });
    document.querySelectorAll("[data-xs-save-key]").forEach(function (b) {
      var parts = b.getAttribute("data-xs-save-key").split("\n");
      b.classList.toggle("xs-saved", favExists(parts[0], parts[1] || null));
    });
  }

  /* ---------------- curated DOM-independent index ----------------
     Adhkar chapter titles mirror adhkar-plus.js categories; lesson titles
     mirror learn-plus.js paths. Texts are not exposed on window, so this
     index searches titles/keywords only and links to the owning page. */
  var ADHKAR_INDEX = [
    { ar: "أذكار الصباح والمساء", en: "Morning & Evening Adhkar", href: "#/adhkar",
      keys: "صباح مساء حصن المسلم morning evening" },
    { ar: "أذكار النوم", en: "Before Sleep", href: "#/adhkar-plus/sleep",
      keys: "نوم استيقاظ ليل فراش sleep night wake" },
    { ar: "أذكار بعد الصلاة", en: "After Prayer", href: "#/adhkar-plus/after-prayer",
      keys: "صلاة سلام تسبيح دبر prayer tasbih" },
    { ar: "أذكار السفر", en: "Travel", href: "#/adhkar-plus/travel",
      keys: "سفر ركوب قرية بلد travel journey" },
    { ar: "دخول وخروج البيت والمسجد", en: "Home & Mosque", href: "#/adhkar-plus/home-mosque",
      keys: "بيت مسجد دخول خروج منزل home mosque enter leave" },
    { ar: "أذكار الطعام", en: "Food & Drink", href: "#/adhkar-plus/food",
      keys: "طعام اكل شرب افطار صائم food eat drink" },
    { ar: "أدعية الهم والحزن", en: "Anxiety & Grief", href: "#/adhkar-plus/anxiety",
      keys: "هم حزن كرب ضيق قلق anxiety grief distress" },
    { ar: "أدعية المرض والشفاء", en: "Illness & Healing", href: "#/adhkar-plus/illness",
      keys: "مرض شفاء الم عيادة مريض illness healing sick" },
    { ar: "أدعية الرزق والدين", en: "Provision & Debt", href: "#/adhkar-plus/rizq",
      keys: "رزق دين قضاء مال provision debt rizq" },
    { ar: "الاستغفار والتسبيح", en: "Istighfar & Tasbih", href: "#/adhkar-plus/tasbih",
      keys: "استغفار تسبيح ذكر istighfar tasbih dhikr" }
  ];
  var LESSON_INDEX = [
    ["العقيدة", "Creed (Aqeedah)", "توحيد ايمان عقيدة aqeedah creed"],
    ["أركان الإسلام الخمسة", "The Five Pillars of Islam", "شهادتان صلاة زكاة صوم حج pillars"],
    ["أركان الإيمان الستة", "The Six Pillars of Faith", "ملائكة كتب رسل قدر faith"],
    ["معنى التوحيد", "The Meaning of Tawheed", "توحيد شرك tawheed"],
    ["الإيمان بالملائكة والكتب", "Belief in the Angels and the Books", "ملائكة كتب angels books"],
    ["الإيمان بالرسل واليوم الآخر", "Belief in the Messengers and the Last Day", "رسل اخرة بعث حساب messengers"],
    ["الإيمان بالقدر", "Belief in Divine Decree (Qadar)", "قدر قضاء qadar decree"],
    ["الفقه", "Fiqh (Worship)", "فقه عبادة fiqh worship"],
    ["الوضوء: صفته باختصار", "Wudu: How to Perform Ablution", "وضوء طهارة wudu ablution"],
    ["الصلاة: مكانتها وأركانها", "Prayer: Its Place and Pillars", "صلاة اركان prayer salah"],
    ["الصيام: أحكام أساسية", "Fasting: Basic Rulings", "صيام رمضان fasting sawm"],
    ["الزكاة: حق المال", "Zakat: The Right of Wealth", "زكاة مال zakat"],
    ["الحج: رحلة العمر", "Hajj: The Journey of a Lifetime", "حج عرفة hajj"],
    ["الطهارة والتيمم", "Purity and Tayammum", "طهارة تيمم tayammum purity"],
    ["السيرة", "Seerah (Prophetic Biography)", "سيرة نبي seerah biography"],
    ["مولده ﷺ ونشأته", "His Birth and Early Life ﷺ", "مولد نشاة birth"],
    ["البعثة والدعوة المكية", "Prophethood and the Makkan Call", "بعثة مكة دعوة prophethood makkah"],
    ["الهجرة إلى المدينة", "The Hijrah to Madinah", "هجرة مدينة hijrah madinah"],
    ["بدر وأحد", "Badr and Uhud", "بدر احد غزوة badr uhud"],
    ["الخندق والحديبية", "The Trench and al-Hudaybiyyah", "خندق حديبية trench hudaybiyyah"],
    ["فتح مكة وحجة الوداع", "Conquest of Makkah and the Farewell Hajj", "فتح مكة وداع conquest farewell"]
  ].map(function (r) { return { ar: r[0], en: r[1], keys: r[2], href: "#/lessons" }; });

  /* Hadith bases: sections already used by learn-plus.js. A downloaded
     full pack (ATHAR_PACKS) replaces the section fetch for that base. */
  var HADITH_CDN = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/";
  var HADITH_BASES = [
    { id: "nawawi", ar: "الأربعون النووية", en: "An-Nawawi's Forty",
      sections: [{ n: null, ar: "كاملة", en: "complete", url: HADITH_CDN + "ara-nawawi.json" }] },
    { id: "bukhari", ar: "صحيح البخاري", en: "Sahih al-Bukhari", sections: [
      { n: 1, ar: "بدء الوحي", en: "Revelation", url: HADITH_CDN + "ara-bukhari/sections/1.json" },
      { n: 2, ar: "الإيمان", en: "Belief", url: HADITH_CDN + "ara-bukhari/sections/2.json" },
      { n: 3, ar: "العلم", en: "Knowledge", url: HADITH_CDN + "ara-bukhari/sections/3.json" }] },
    { id: "muslim", ar: "صحيح مسلم", en: "Sahih Muslim", sections: [
      { n: 1, ar: "الإيمان", en: "Faith", url: HADITH_CDN + "ara-muslim/sections/1.json" }] },
    { id: "abudawud", ar: "سنن أبي داود", en: "Sunan Abi Dawud", sections: [
      { n: 1, ar: "الطهارة", en: "Purification", url: HADITH_CDN + "ara-abudawud/sections/1.json" }] },
    { id: "tirmidhi", ar: "جامع الترمذي", en: "Jami' at-Tirmidhi", sections: [
      { n: 1, ar: "الطهارة", en: "Purification", url: HADITH_CDN + "ara-tirmidhi/sections/1.json" }] },
    { id: "nasai", ar: "سنن النسائي", en: "Sunan an-Nasa'i", sections: [
      { n: 1, ar: "الطهارة", en: "Purification", url: HADITH_CDN + "ara-nasai/sections/1.json" }] },
    { id: "ibnmajah", ar: "سنن ابن ماجه", en: "Sunan Ibn Majah", sections: [
      { n: 1, ar: "الطهارة", en: "Purification", url: HADITH_CDN + "ara-ibnmajah/sections/1.json" }] }
  ];
  var hadithCorpusPromise = null;
  function loadHadithCorpus() {
    if (hadithCorpusPromise) return hadithCorpusPromise;
    hadithCorpusPromise = Promise.all(HADITH_BASES.map(function (base) {
      var packTry = (window.ATHAR_PACKS && ATHAR_PACKS.getHadith)
        ? ATHAR_PACKS.getHadith(base.id).then(function (d) {
            if (!d || !Array.isArray(d.hadiths) || !d.hadiths.length) throw new Error("no pack");
            return { base: base, items: d.hadiths.filter(function (h) { return h && h.text; }),
                     scope: "pack", failed: 0 };
          })
        : Promise.reject(new Error("no packs"));
      return packTry.catch(function () {
        return Promise.all(base.sections.map(function (sec) {
          return fetch(sec.url).then(function (r) {
            if (!r.ok) throw new Error("HTTP " + r.status);
            return r.json();
          }).then(function (d) {
            var items = (d && Array.isArray(d.hadiths) ? d.hadiths : [])
              .filter(function (h) { return h && h.text; });
            items.forEach(function (h) { h._xsSection = sec; });
            return { items: items, error: null };
          }).catch(function (err) { return { items: [], error: String(err && err.message || err) }; });
        })).then(function (parts) {
          var items = [], failed = 0;
          parts.forEach(function (p) { items = items.concat(p.items); if (p.error) failed++; });
          return { base: base, items: items, scope: "sections", failed: failed };
        });
      });
    }));
    hadithCorpusPromise.then(function (parts) {
      if (parts.every(function (p) { return !p.items.length; })) hadithCorpusPromise = null;
    });
    return hadithCorpusPromise;
  }

  var namesPromise = null;
  function loadNames() {
    if (namesPromise) return namesPromise;
    namesPromise = fetch("https://api.aladhan.com/v1/asmaAlHusna")
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) {
        var list = (j && Array.isArray(j.data) ? j.data : []).map(function (n) {
          return { number: n.number, name: n.name || "",
                   tr: n.transliteration || "",
                   meaning: (n.meaning && n.meaning.en) || "" };
        }).filter(function (n) { return n.name; });
        if (!list.length) throw new Error("empty");
        return list;
      })
      .catch(function (err) { namesPromise = null; throw err; });
    return namesPromise;
  }

  /* ---------------- search page ---------------- */
  var searchPage = document.createElement("section");
  searchPage.className = "section page";
  searchPage.id = "search-all";
  searchPage.setAttribute("data-page", "search-all");
  var searchToken = 0;
  var lastQuery = null, lastSearchLang = null;

  function saveBtnHtml(payload) {
    return '<button type="button" class="xs-save' +
      (favExists(payload.href, payload.title) ? " xs-saved" : "") +
      '" data-xs-save-btn data-xs-save-key="' +
      esc(payload.href + "\n" + (clip(payload.title, 160) || payload.href)) +
      '" data-xs-payload="' + esc(encodeURIComponent(JSON.stringify(payload))) +
      '" aria-label="' + esc(t("احفظ في المفضلة", "Save to favorites")) +
      '" title="' + esc(t("احفظ في المفضلة", "Save to favorites")) + '">⭐</button>';
  }
  function resultHtml(payload, innerHtml) {
    return '<article class="xs-result"><div class="xs-result-main">' +
      '<a class="xs-open" href="' + esc(payload.href) + '">' + innerHtml + "</a></div>" +
      saveBtnHtml(payload) + "</article>";
  }
  function groupShell(id, icon, title, scope) {
    return '<div class="xs-group"><div class="xs-group-h"><h3>' + icon + " " + esc(title) +
      '</h3><span class="xs-count" data-xs-count="' + id + '"></span></div>' +
      '<p class="xs-scope">' + scope + "</p>" +
      '<div data-xs-group="' + id + '"><div class="xs-status">' +
      t("جارٍ البحث…", "Searching…") + "</div></div></div>";
  }
  function setGroup(id, countText, bodyHtml) {
    var box = searchPage.querySelector('[data-xs-group="' + id + '"]');
    var cnt = searchPage.querySelector('[data-xs-count="' + id + '"]');
    if (box) box.innerHTML = bodyHtml;
    if (cnt) cnt.textContent = countText || "";
  }
  function noneHtml() {
    return '<div class="xs-status">' + t("لا نتائج مطابقة في هذا المصدر.",
      "No matches in this source.") + "</div>";
  }
  function errorHtml() {
    return '<div class="xs-status">' + t(
      "تعذّر الوصول إلى هذا المصدر الآن. تحقق من الإنترنت ثم أعد البحث.",
      "Could not reach this source now. Check your connection and search again.") + "</div>";
  }
  function moreNote(shown, total) {
    return total > shown ? '<p class="xs-scope" style="text-align:center">' + t(
      "يُعرض أول " + shown + " من " + total + "؛ ضيّق كلمة البحث لرؤية الباقي.",
      "Showing the first " + shown + " of " + total + "; narrow the query to see the rest.") + "</p>" : "";
  }

  function searchQuran(q, token) {
    var packTry = (window.ATHAR_PACKS && ATHAR_PACKS.getQuran)
      ? ATHAR_PACKS.getQuran().then(function (pack) {
          var surahs = pack && pack.data && pack.data.surahs;
          if (!Array.isArray(surahs) || !surahs.length) throw new Error("no pack");
          var hits = [];
          surahs.forEach(function (s) {
            (s.ayahs || []).forEach(function (a) {
              if (matchesAll(a.text, q))
                hits.push({ s: s.number, name: s.name, en: s.englishName,
                            a: a.numberInSurah, text: a.text });
            });
          });
          return { hits: hits, total: hits.length, source: "pack" };
        })
      : Promise.reject(new Error("no packs"));
    packTry.catch(function () {
      return fetch("https://api.alquran.cloud/v1/search/" + encodeURIComponent(q) +
                   "/all/quran-uthmani")
        .then(function (r) {
          if (r.status === 404) return { count: 0, matches: [] };
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json().then(function (j) { return j.data || { count: 0, matches: [] }; });
        })
        .then(function (d) {
          return { total: d.count || (d.matches || []).length, source: "api",
            hits: (d.matches || []).map(function (m) {
              var meta = m.surah || {};
              return { s: meta.number, name: meta.name, en: meta.englishName,
                       a: m.numberInSurah, text: m.text };
            }) };
        });
    }).then(function (res) {
      if (token !== searchToken) return;
      if (!res.hits.length) { setGroup("quran", "", noneHtml()); return; }
      var shown = res.hits.slice(0, 20);
      var html = shown.map(function (h) {
        var name = lang() === "en" ? (h.en || h.name) : h.name;
        var payload = { kind: "ayah", href: "#/quran/" + h.s + "/" + h.a,
          title: (name || "") + " · " + t("آية ", "Ayah ") + h.a + " (" + h.s + ":" + h.a + ")",
          snippet: h.text };
        return resultHtml(payload,
          '<p class="xs-result-text" dir="rtl" lang="ar">' + esc(h.text) +
          " <span>﴿" + h.a + "﴾</span></p>" +
          '<div class="xs-meta">' + esc(name || "") + " · " + h.s + ":" + h.a +
          " · " + t("افتح في المصحف ←", "Open in the reader →") + "</div>");
      }).join("") + moreNote(shown.length, res.total);
      setGroup("quran",
        t(res.total + " نتيجة · " + (res.source === "pack" ? "من الحزمة المنزّلة" : "عبر AlQuran Cloud"),
          res.total + " results · " + (res.source === "pack" ? "from the downloaded pack" : "via AlQuran Cloud")),
        html);
    }).catch(function () { if (token === searchToken) setGroup("quran", "", errorHtml()); });
  }

  function searchHadith(q, token) {
    loadHadithCorpus().then(function (parts) {
      if (token !== searchToken) return;
      var hits = [], corpus = 0, failedBases = 0, packBases = [];
      parts.forEach(function (p) {
        corpus += p.items.length;
        if (!p.items.length) failedBases++;
        if (p.scope === "pack") packBases.push(t(p.base.ar, p.base.en));
        p.items.forEach(function (h) {
          if (matchesAll(h.text, q)) hits.push({ base: p.base, scope: p.scope, h: h });
        });
      });
      if (!hits.length) {
        setGroup("hadith", "", failedBases === parts.length ? errorHtml() : noneHtml());
        return;
      }
      var shown = hits.slice(0, 20);
      var html = shown.map(function (hit) {
        var h = hit.h;
        var num = h.arabicnumber != null ? h.arabicnumber : h.hadithnumber;
        var grades = Array.isArray(h.grades)
          ? h.grades.filter(function (g) { return g && g.grade; }) : [];
        var gradeText = grades.map(function (g) {
          return g.grade + (g.name ? " — " + g.name : "");
        }).join(" · ");
        var sec = h._xsSection;
        var src = t(hit.base.ar, hit.base.en) +
          (sec && sec.n ? " · " + t(sec.ar, sec.en)
                        : hit.scope === "pack" ? " · " + t("المجموعة كاملة (حزمة)", "full collection (pack)") : "");
        var payload = { kind: "hadith", href: "#/hadith",
          title: src + " · " + t("حديث رقم ", "Hadith #") + num, snippet: h.text };
        return resultHtml(payload,
          '<p class="xs-result-text" dir="rtl" lang="ar">' +
          esc(clip(String(h.text).replace(/<br\s*\/?>/gi, " "), 520)) + "</p>" +
          '<div class="xs-meta">' + esc(src) + " · " + t("حديث رقم ", "Hadith #") + esc(num) +
          (gradeText ? " · " + esc(gradeText) : "") +
          " · " + t("صفحة الأحاديث ←", "Hadith page →") + "</div>");
      }).join("") + moreNote(shown.length, hits.length);
      if (packBases.length)
        html += '<p class="xs-scope">' + t(
          "بُحثت كاملة من حزمك المنزّلة: " + packBases.join("، ") + ". بقية المجموعات في أبوابها المختارة فقط.",
          "Searched in full from your downloaded packs: " + packBases.join(", ") +
          ". Other collections only in their selected chapters.") + "</p>";
      if (failedBases)
        html += '<p class="xs-scope">' + t(
          "تنبيه: تعذّر تحميل " + failedBases + " من المجموعات، فالنتيجة جزئية.",
          "Note: " + failedBases + " collection(s) failed to load, so this result is partial.") + "</p>";
      setGroup("hadith",
        t(hits.length + " نتيجة في " + corpus + " حديثًا محمّلًا",
          hits.length + " results in " + corpus + " loaded hadiths"), html);
    });
  }

  function searchIndexGroup(id, entries, q, kind) {
    var hits = entries.filter(function (e) {
      return matchesAll(e.ar + " " + e.en + " " + (e.keys || ""), q);
    });
    if (!hits.length) { setGroup(id, "", noneHtml()); return; }
    setGroup(id, t(hits.length + " نتيجة", hits.length + " results"),
      hits.slice(0, 20).map(function (e) {
        var payload = { kind: kind, href: e.href, title: t(e.ar, e.en) };
        return resultHtml(payload,
          '<div class="xs-item-title">' + esc(t(e.ar, e.en)) + "</div>" +
          '<div class="xs-meta">' + t("افتح ←", "Open →") + "</div>");
      }).join("") + moreNote(Math.min(20, hits.length), hits.length));
  }

  function searchNames(q, token) {
    loadNames().then(function (list) {
      if (token !== searchToken) return;
      var hits = list.filter(function (n) {
        return matchesAll(n.name + " " + n.tr + " " + n.meaning, q) ||
               String(n.number) === q.trim();
      });
      if (!hits.length) { setGroup("names", "", noneHtml()); return; }
      setGroup("names", t(hits.length + " من 99", hits.length + " of 99"),
        hits.slice(0, 20).map(function (n) {
          var payload = { kind: "name", href: "#/names",
            title: n.name + " · " + n.tr, sub: n.meaning };
          return resultHtml(payload,
            '<div class="xs-item-title" dir="rtl" lang="ar">' + esc(n.name) +
            ' <span dir="ltr" style="font-weight:400">· ' + esc(n.tr) + "</span></div>" +
            '<p class="xs-item-note" dir="ltr">' + esc(n.meaning) + "</p>" +
            '<div class="xs-meta">' + t("أسماء الله الحسنى ←", "99 Names →") + "</div>");
        }).join("") + moreNote(Math.min(20, hits.length), hits.length));
    }).catch(function () {
      if (token !== searchToken) return;
      /* Honest fallback: the curated route entry only. */
      if (matchesAll("أسماء الله الحسنى names of allah 99", q)) {
        var payload = { kind: "name", href: "#/names", title: t("أسماء الله الحسنى", "99 Names of Allah") };
        setGroup("names", "", resultHtml(payload,
          '<div class="xs-item-title">' + esc(payload.title) + "</div>" +
          '<div class="xs-meta">' + t("تعذّر جلب القائمة الآن؛ افتح الصفحة وابحث فيها ←",
            "Could not fetch the list now; open the page and search there →") + "</div>"));
      } else setGroup("names", "", errorHtml());
    });
  }

  function searchAtharData(q) {
    var D = data();
    if (!D) { setGroup("books", "", errorHtml()); setGroup("athar", "", errorHtml()); return; }
    var bookHref = function (b) {
      return window.ATHAR_BOOKS ? "#/book/" + b.id : "#/library/" + b.id;
    };
    var books = (D.books || []).filter(function (b) {
      return matchesAll([b.title, b.author, b.search, b.why, b.who, b.picks].join(" "), q);
    });
    var articles = (D.library || []).filter(function (a) {
      return matchesAll([a.cat, a.title, a.body, a.source].join(" "), q);
    });
    var total = books.length + articles.length;
    if (!total) setGroup("books", "", noneHtml());
    else setGroup("books", t(total + " نتيجة", total + " results"),
      books.map(function (b) {
        var payload = { kind: "book", href: bookHref(b), title: b.title,
          sub: b.author, snippet: b.why };
        return resultHtml(payload,
          '<div class="xs-item-title">📚 ' + esc(b.title) + "</div>" +
          '<p class="xs-item-note">' + esc(clip(b.why, 220)) + "</p>" +
          '<div class="xs-meta">' + esc(b.author || "") + " · " + esc(b.level || "") +
          " · " + t("افتح الكتاب ←", "Open book →") + "</div>");
      }).join("") + articles.map(function (a) {
        var payload = { kind: "article", href: "#/library", title: a.title, snippet: a.body };
        return resultHtml(payload,
          '<div class="xs-item-title">📝 ' + esc(a.title) + "</div>" +
          '<p class="xs-item-note">' + esc(clip(a.body, 220)) + "</p>" +
          '<div class="xs-meta">' + esc(a.cat || "") + " · " + t("المصدر: ", "Source: ") +
          esc(a.source || "") + "</div>");
      }).join(""));

    var inv = (D.investigations || []).filter(function (x) {
      return matchesAll([x.title, x.intro].join(" "), q);
    });
    var claims = (D.claims || []).filter(function (c) {
      return matchesAll([c.claim, c.explain, c.keys, c.source].join(" "), q);
    });
    var benefits = (D.benefits || []).filter(function (b) {
      return matchesAll([b.title, b.text, b.meaning, b.action, b.source].join(" "), q);
    });
    var total2 = inv.length + claims.length + benefits.length;
    if (!total2) setGroup("athar", "", noneHtml());
    else setGroup("athar", t(total2 + " نتيجة", total2 + " results"),
      inv.map(function (x) {
        var payload = { kind: "page", href: "#/investigations/" + x.id, title: x.title, snippet: x.intro };
        return resultHtml(payload,
          '<div class="xs-item-title">🔍 ' + esc(x.title) + "</div>" +
          '<p class="xs-item-note">' + esc(clip(x.intro, 220)) + "</p>" +
          '<div class="xs-meta">' + t("تحقيق ←", "Investigation →") + "</div>");
      }).join("") + claims.map(function (c) {
        var payload = { kind: "page", href: "#/verify", title: clip(c.claim, 120), snippet: c.explain };
        return resultHtml(payload,
          '<div class="xs-item-title">🔎 ' + esc(clip(c.claim, 160)) + "</div>" +
          '<p class="xs-item-note">' + esc(clip(c.explain, 220)) + "</p>" +
          '<div class="xs-meta">' + t("المصدر: ", "Source: ") + esc(c.source || "") +
          " · " + t("تحقق ←", "Verify →") + "</div>");
      }).join("") + benefits.map(function (b) {
        var payload = { kind: "page", href: "#/home", title: b.title || clip(b.text, 80),
          snippet: b.meaning || b.text };
        return resultHtml(payload,
          '<div class="xs-item-title">🌿 ' + esc(b.title || clip(b.text, 90)) + "</div>" +
          '<p class="xs-item-note">' + esc(clip(b.text, 220)) + "</p>" +
          '<div class="xs-meta">' + esc(b.source || "") + "</div>");
      }).join(""));
  }

  function speechCtor() {
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }
  function renderSearch(query) {
    var q = String(query || "").trim();
    lastQuery = q; lastSearchLang = lang();
    var D = data();
    var bookCount = D ? (D.books || []).length : 0;
    var voiceOk = !!speechCtor();
    var examples = lang() === "en" ? ["patience", "intention", "sleep", "Salman"]
                                   : ["الصبر", "النية", "النوم", "سلمان"];
    var html = '<div class="xs-wrap"><h2>' + t("🔎 بحث شامل في أَثَر", "🔎 Search all of Athar") + "</h2>" +
      '<p class="xs-sub">' + t(
        "ابحث بصوتك أو بالكتابة في القرآن والحديث والأذكار وأسماء الله والدروس والكتب ومحتوى أَثَر، والنتائج مجمّعة بمصادرها.",
        "Search by voice or text across the Quran, hadith, adhkar, the Names, lessons, books and Athar content, grouped by source.") + "</p>" +
      '<form class="xs-form" data-xs-form role="search">' +
      '<input class="xs-input" type="search" name="q" value="' + esc(q) + '" placeholder="' +
      t("اكتب كلمة… مثل: الصبر", "Type a word… e.g. patience") + '" aria-label="' +
      t("بحث شامل", "Search all") + '">' +
      '<button type="button" class="xs-btn xs-gold" data-xs-voice' + (voiceOk ? "" : " disabled") +
      ' aria-label="' + t("ابحث بصوتك", "Search by voice") + '">🎙 ' + t("بصوتك", "Voice") + "</button>" +
      '<button type="submit" class="xs-btn">🔍 ' + t("ابحث", "Search") + "</button></form>" +
      '<p class="xs-voice-note" data-xs-voice-note>' + (voiceOk
        ? t("البحث الصوتي يستخدم تعرّف متصفحك على الكلام بالعربية (ar-SA)؛ قد يطلب إذن الميكروفون، وقد لا يعمل دون إنترنت في بعض المتصفحات.",
            "Voice search uses your browser's speech recognition (ar-SA in Arabic UI); it may ask for microphone permission and may need internet in some browsers.")
        : t("متصفحك لا يدعم البحث الصوتي هنا؛ اكتب كلمتك في الخانة أعلاه.",
            "Your browser does not support voice search here; type your word above.")) + "</p>" +
      '<div class="xs-chips">' + examples.map(function (e) {
        return '<a class="xs-chip" href="#/search-all/' + encodeURIComponent(e) + '">' + esc(e) + "</a>";
      }).join("") + "</div>";

    if (q.length < 2) {
      html += '<div class="xs-note">' + t(
        "اكتب حرفين على الأقل أو اضغط «بصوتك» وتكلّم. نطاق البحث بصدق: القرآن كاملًا (من حزمتك المنزّلة إن وُجدت، وإلا عبر AlQuran Cloud)، والحديث في الأربعين النووية وأبواب مختارة من الصحيحين والسنن الأربع — أو المجموعة كاملة إن نزّلت حزمتها — والأذكار والدروس في عناوينها فقط، وأسماء الله الـ99 من Aladhan، والكتب في عناوينها ووصفها لا نصوصها الكاملة.",
        "Type at least two characters, or tap Voice and speak. Honest scope: the full Quran (from your downloaded pack if present, else via AlQuran Cloud); hadith in An-Nawawi's Forty and selected chapters of the Sahihs and four Sunan — or a full collection if you downloaded its pack; adhkar and lessons by title only; the 99 Names from Aladhan; books by title and description, not full texts.") +
        "</div></div>";
      searchPage.innerHTML = html;
      bindSearchForm();
      return;
    }

    html += groupShell("quran", "📖", t("القرآن الكريم", "The Holy Quran"),
      t("نص المصحف العثماني؛ من حزمة القرآن المنزّلة إن وُجدت (بحث محلي دون إنترنت)، وإلا عبر AlQuran Cloud. ",
        "Uthmani text; from your downloaded Quran pack if present (offline local search), else via AlQuran Cloud. ") +
      '<a href="#/quran/search/' + encodeURIComponent(q) + '">' + t("بحث القرآن وحده ←", "Quran search only →") + "</a>");
    html += groupShell("hadith", "📜", t("الحديث", "Hadith"),
      t("الأربعون النووية كاملة، والبخاري (بدء الوحي، الإيمان، العلم)، ومسلم (الإيمان)، والسنن الأربع (الطهارة) — أو أي مجموعة كاملة نزّلت حزمتها. الدرجة تُعرض فقط إن وردت في المصدر. ",
        "An-Nawawi's Forty in full; Bukhari (Revelation, Belief, Knowledge); Muslim (Faith); the four Sunan (Purification) — or any collection whose pack you downloaded, in full. Grades shown only as sourced. ") +
      '<a href="#/hadith">' + t("صفحة الأحاديث ←", "Hadith page →") + "</a>");
    html += groupShell("adhkar", "📿", t("الأذكار والأدعية", "Adhkar & Duas"),
      t("البحث في عناوين الأبواب وكلماتها المفتاحية فقط؛ نصوص الأذكار داخل كل باب بعدّادها ومصدرها. ",
        "Chapter titles and keywords only; the texts live inside each chapter with counters and sources. ") +
      '<a href="#/adhkar-plus">' + t("كل الأبواب ←", "All chapters →") + "</a>");
    html += groupShell("names", "✨", t("أسماء الله الحسنى", "Names of Allah"),
      t("الـ99 اسمًا من Aladhan كما في صفحة الأسماء؛ المعنى المعروض بالإنجليزية كما في المصدر. ",
        "The 99 Names from Aladhan, as on the Names page; meanings in English as sourced. ") +
      '<a href="#/names">' + t("صفحة الأسماء ←", "Names page →") + "</a>");
    html += groupShell("lessons", "🎓", t("الدروس القصيرة", "Short Lessons"),
      t("عناوين دروس العقيدة والفقه والسيرة؛ افتح صفحة الدروس لقراءة الدرس وسؤاله. ",
        "Lesson titles across creed, fiqh and seerah; open the Lessons page to read each lesson. ") +
      '<a href="#/lessons">' + t("الدروس ←", "Lessons →") + "</a>");
    html += groupShell("books", "📚", t("الكتب والمقالات", "Books & Articles"),
      t("بحث في " + bookCount + " كتابًا ومقالات المكتبة: العنوان والمؤلف والوصف، لا نصوص الكتب الكاملة. ",
        "Searching " + bookCount + " books and library articles: title, author, description — not full book texts. ") +
      '<a href="#/library">' + t("المكتبة ←", "Library →") + "</a>");
    html += groupShell("athar", "🏺", t("داخل أَثَر", "Inside Athar"),
      t("التحقيقات والمعلومات الموثقة وفوائد اليوم من بيانات التطبيق.",
        "Investigations, verified claims and daily benefits from the app's data."));
    html += "</div>";
    searchPage.innerHTML = html;
    bindSearchForm();

    var token = ++searchToken;
    searchIndexGroup("adhkar", ADHKAR_INDEX, q, "adhkar");
    searchIndexGroup("lessons", LESSON_INDEX, q, "lesson");
    searchAtharData(q);
    searchQuran(q, token);
    searchHadith(q, token);
    searchNames(q, token);
  }
  function bindSearchForm() {
    var form = searchPage.querySelector("[data-xs-form]");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = form.querySelector('input[name="q"]').value.trim();
      var target = "#/search-all" + (q ? "/" + encodeURIComponent(q) : "");
      if (location.hash === target) renderSearch(q);
      else location.hash = target;
    });
    var voiceBtn = searchPage.querySelector("[data-xs-voice]");
    if (voiceBtn && !voiceBtn.disabled)
      voiceBtn.addEventListener("click", function () { startVoice(voiceBtn, form); });
  }
  var recog = null;
  function startVoice(btn, form) {
    var Ctor = speechCtor();
    var note = searchPage.querySelector("[data-xs-voice-note]");
    if (!Ctor) return;
    if (recog) { try { recog.stop(); } catch (e) {} return; }
    recog = new Ctor();
    recog.lang = lang() === "en" ? "en-US" : "ar-SA";
    recog.interimResults = true;
    recog.maxAlternatives = 1;
    var input = form.querySelector('input[name="q"]');
    btn.classList.add("xs-listening");
    btn.textContent = "⏺ " + t("أستمع… تكلّم", "Listening… speak");
    if (note) note.textContent = t("أستمع الآن… قل كلمة البحث، واضغط الزر مرة أخرى للإيقاف.",
      "Listening… say your search word; tap again to stop.");
    recog.onresult = function (e) {
      var text = "";
      for (var i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      input.value = text.trim();
      if (e.results[e.results.length - 1].isFinal && input.value) {
        try { recog.stop(); } catch (err) {}
        form.dispatchEvent(new Event("submit", { cancelable: true }));
      }
    };
    recog.onerror = function (e) {
      var msgs = {
        "not-allowed": t("لم يُسمح بالميكروفون. اسمح به من إعدادات المتصفح أو اكتب كلمتك.",
          "Microphone not allowed. Allow it in browser settings or type your word."),
        "service-not-allowed": t("خدمة التعرف على الصوت غير متاحة في هذا المتصفح؛ اكتب كلمتك.",
          "Speech recognition is not available in this browser; type your word."),
        "no-speech": t("لم أسمع شيئًا. قرّب الهاتف وحاول مرة أخرى أو اكتب كلمتك.",
          "I heard nothing. Move closer and retry, or type your word."),
        "network": t("البحث الصوتي يحتاج إنترنت في هذا المتصفح؛ تحقق من الاتصال أو اكتب كلمتك.",
          "Voice search needs internet in this browser; check your connection or type your word."),
        "audio-capture": t("لا ميكروفون متاح الآن؛ اكتب كلمتك.",
          "No microphone available now; type your word.")
      };
      if (note) note.textContent = msgs[e.error] ||
        t("تعذّر البحث الصوتي الآن؛ اكتب كلمتك.", "Voice search failed now; type your word.");
    };
    recog.onend = function () {
      recog = null;
      btn.classList.remove("xs-listening");
      btn.textContent = "🎙 " + t("بصوتك", "Voice");
    };
    try { recog.start(); }
    catch (e) {
      recog = null;
      btn.classList.remove("xs-listening");
      btn.textContent = "🎙 " + t("بصوتك", "Voice");
      if (note) note.textContent = t("تعذّر بدء البحث الصوتي؛ اكتب كلمتك.",
        "Could not start voice search; type your word.");
    }
  }

  /* ---------------- favorites page ---------------- */
  var favPage = document.createElement("section");
  favPage.className = "section page";
  favPage.id = "favorites";
  favPage.setAttribute("data-page", "favorites");
  var renamingFolder = null;

  var KIND_LABELS = {
    ayah: ["آية", "Ayah"], hadith: ["حديث", "Hadith"], book: ["كتاب", "Book"],
    article: ["مقال", "Article"], adhkar: ["أذكار", "Adhkar"], name: ["اسم", "Name"],
    lesson: ["درس", "Lesson"], page: ["صفحة", "Page"]
  };
  function kindLabel(k) {
    var v = KIND_LABELS[k] || KIND_LABELS.page;
    return lang() === "en" ? v[1] : v[0];
  }
  function renderFavorites() {
    var s = favStore();
    var total = s.items.length;
    var html = '<div class="xs-wrap"><h2>' + t("⭐ مفضلتي ومجلداتي", "⭐ My Favorites & Folders") + "</h2>" +
      '<p class="xs-sub">' + t(
        "كل ما حفظته في مكان واحد، مرتبًا في مجلدات على جهازك. احفظ أي صفحة بزر ⭐ أعلى الشاشة، وأي آية أو حديث أو كتاب بزر ⭐ بجانبه.",
        "Everything you saved, in folders on your device. Save any page with the ⭐ in the header, and any ayah, hadith or book with its ⭐ button.") + "</p>" +
      '<form class="xs-folder-bar" data-xs-new-folder>' +
      '<input class="xs-input" name="name" maxlength="60" placeholder="' +
      t("اسم مجلد جديد… مثل: آيات الصبر", "New folder name… e.g. Verses on patience") +
      '" aria-label="' + t("اسم مجلد جديد", "New folder name") + '">' +
      '<button type="submit" class="xs-btn xs-gold">📁 ' + t("أنشئ مجلدًا", "Create folder") + "</button></form>";

    if (!total)
      html += '<div class="xs-empty">⭐<br>' + t(
        "لا شيء محفوظ بعد. افتح المصحف أو الأحاديث أو أي كتاب واضغط ⭐ بجانب ما يعجبك، وسيظهر هنا في مجلدك.",
        "Nothing saved yet. Open the Quran, hadith or a book and tap ⭐ next to what you like — it will appear here.") +
        '<br><a class="xs-btn" style="margin-top:12px" href="#/search-all">🔎 ' +
        t("ابحث واحفظ", "Search & save") + "</a></div>";

    s.folders.forEach(function (f) {
      var items = s.items.filter(function (it) { return it.folderId === f.id; });
      html += '<div class="xs-folder"><div class="xs-folder-h">';
      if (renamingFolder === f.id) {
        html += '<form class="xs-folder-bar" style="flex:1;margin:0" data-xs-rename-form="' + esc(f.id) + '">' +
          '<input class="xs-input" name="name" maxlength="60" value="' + esc(f.name) +
          '" aria-label="' + t("الاسم الجديد", "New name") + '">' +
          '<button type="submit" class="xs-mini">' + t("حفظ", "Save") + "</button>" +
          '<button type="button" class="xs-mini" data-xs-rename-cancel>' + t("إلغاء", "Cancel") + "</button></form>";
      } else {
        html += "<h3>📁 " + esc(f.name) + ' <span class="xs-count">(' + items.length + ")</span></h3>" +
          '<button type="button" class="xs-mini" data-xs-rename="' + esc(f.id) + '">✏️ ' +
          t("إعادة تسمية", "Rename") + "</button>" +
          (f.id !== "default"
            ? '<button type="button" class="xs-mini xs-del" data-xs-delete-folder="' + esc(f.id) + '">🗑 ' +
              t("حذف المجلد", "Delete folder") + "</button>" : "");
      }
      html += "</div>";
      if (!items.length)
        html += '<p class="xs-scope">' + t("هذا المجلد فارغ.", "This folder is empty.") + "</p>";
      items.forEach(function (it) {
        html += '<div class="xs-fav"><div class="xs-fav-main">' +
          '<span class="xs-kind">' + esc(kindLabel(it.kind)) + "</span>" +
          '<a href="' + esc(it.href) + '">' + esc(it.title) + "</a>" +
          (it.sub ? '<div class="xs-meta">' + esc(it.sub) + "</div>" : "") +
          (it.snippet ? '<p class="xs-item-note" dir="auto">' + esc(clip(it.snippet, 240)) + "</p>" : "") +
          '</div><label class="xs-scope" style="margin:0">' + t("نقل إلى", "Move to") + " " +
          '<select class="xs-move" data-xs-move="' + esc(it.id) + '" aria-label="' +
          t("نقل إلى مجلد", "Move to folder") + '">' +
          s.folders.map(function (of) {
            return '<option value="' + esc(of.id) + '"' +
              (of.id === it.folderId ? " selected" : "") + ">" + esc(of.name) + "</option>";
          }).join("") + "</select></label>" +
          '<button type="button" class="xs-mini xs-del" data-xs-delete-item="' + esc(it.id) +
          '" aria-label="' + t("حذف من المفضلة", "Remove from favorites") + '">🗑</button></div>';
      });
      html += "</div>";
    });
    html += '<p class="xs-scope">' + t(
      "المفضلة محفوظة على هذا الجهاز فقط (localStorage) ولا تُرسل لأي خادم؛ مسح بيانات المتصفح يحذفها.",
      "Favorites live on this device only (localStorage) and are never sent to a server; clearing browser data removes them.") +
      "</p></div>";
    favPage.innerHTML = html;
    bindFavorites();
  }
  function bindFavorites() {
    var form = favPage.querySelector("[data-xs-new-folder]");
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = form.querySelector('input[name="name"]').value.trim();
      if (!name) return;
      var s = favStore();
      s.folders.push({ id: uid("f"), name: name.slice(0, 60), created: Date.now() });
      favSave(s);
      renderFavorites();
      toast(t("أُنشئ المجلد 📁", "Folder created 📁"));
    });
    favPage.querySelectorAll("[data-xs-rename]").forEach(function (b) {
      b.addEventListener("click", function () {
        renamingFolder = b.getAttribute("data-xs-rename");
        renderFavorites();
        var input = favPage.querySelector("[data-xs-rename-form] input");
        if (input) { input.focus(); input.select(); }
      });
    });
    var cancel = favPage.querySelector("[data-xs-rename-cancel]");
    if (cancel) cancel.addEventListener("click", function () {
      renamingFolder = null; renderFavorites();
    });
    var rform = favPage.querySelector("[data-xs-rename-form]");
    if (rform) rform.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = rform.querySelector('input[name="name"]').value.trim();
      var s = favStore();
      var f = s.folders.filter(function (x) { return x.id === renamingFolder; })[0];
      if (f && name) { f.name = name.slice(0, 60); favSave(s); }
      renamingFolder = null;
      renderFavorites();
    });
    favPage.querySelectorAll("[data-xs-delete-folder]").forEach(function (b) {
      b.addEventListener("click", function () {
        var s = favStore();
        var f = s.folders.filter(function (x) { return x.id === b.getAttribute("data-xs-delete-folder"); })[0];
        if (!f) return;
        var count = s.items.filter(function (it) { return it.folderId === f.id; }).length;
        if (!window.confirm(t(
          "حذف مجلد «" + f.name + "»؟" + (count ? " ستنتقل عناصره (" + count + ") إلى «المفضلة»." : ""),
          'Delete folder "' + f.name + '"?' + (count ? " Its " + count + " item(s) move to Favorites." : ""))))
          return;
        s.items.forEach(function (it) { if (it.folderId === f.id) it.folderId = "default"; });
        s.folders = s.folders.filter(function (x) { return x.id !== f.id; });
        favSave(s);
        renderFavorites();
      });
    });
    favPage.querySelectorAll("[data-xs-move]").forEach(function (sel) {
      sel.addEventListener("change", function () {
        var s = favStore();
        var it = s.items.filter(function (x) { return x.id === sel.getAttribute("data-xs-move"); })[0];
        if (it) { it.folderId = sel.value; favSave(s); }
        renderFavorites();
        toast(t("نُقل إلى المجلد 📁", "Moved to folder 📁"));
      });
    });
    favPage.querySelectorAll("[data-xs-delete-item]").forEach(function (b) {
      b.addEventListener("click", function () {
        var s = favStore();
        s.items = s.items.filter(function (x) { return x.id !== b.getAttribute("data-xs-delete-item"); });
        favSave(s);
        renderFavorites();
        refreshSavedButtons();
      });
    });
  }

  /* ---------------- night mushaf ---------------- */
  function nightOn() {
    try { return localStorage.getItem(NIGHT_KEY) === "1"; } catch (e) { return false; }
  }
  function applyNight() {
    var on = nightOn();
    document.documentElement.classList.toggle("xs-night-mushaf", on);
    if (document.body) document.body.classList.toggle("xs-night-mushaf", on);
    document.querySelectorAll("[data-xs-night]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(on));
      b.textContent = on ? "☀️ " + t("وضع النهار", "Day mode")
                         : "🌙 " + t("مصحف ليلي", "Night mushaf");
    });
  }
  function setNight(on) {
    try { localStorage.setItem(NIGHT_KEY, on ? "1" : "0"); } catch (e) {}
    applyNight();
    toast(on ? t("🌙 المصحف الليلي: خلفية كحلية وخط أكبر. سمات الحفظ إن فعّلتها تبقى كما هي.",
                 "🌙 Night mushaf on: navy background, larger type. Hifz themes, if set, stay untouched.")
             : t("☀️ أُلغي المصحف الليلي.", "☀️ Night mushaf off."));
  }

  /* ---------------- injections ---------------- */
  function makeBtn(cls, label) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    if (label) b.textContent = label;
    return b;
  }
  function injectTiles() {
    var hub = document.querySelector("#learn .hub-tiles");
    if (!hub) return;
    [["search-all", "🔎", t("بحث شامل", "Search All"),
      t("بصوتك أو بالكتابة · كل أَثَر", "Voice or text · all of Athar")],
     ["favorites", "⭐", t("مفضلتي", "My Favorites"),
      t("مجلداتك وآياتك وكتبك المحفوظة", "Your folders, ayahs & saved books")]
    ].forEach(function (def) {
      var tile = hub.querySelector('[data-xs-tile="' + def[0] + '"]');
      if (!tile) {
        tile = document.createElement("a");
        tile.className = "home-tile";
        tile.href = "#/" + def[0];
        tile.setAttribute("data-xs-tile", def[0]);
        hub.appendChild(tile);
      }
      if (tile.getAttribute("data-xs-lang") !== lang()) {
        tile.setAttribute("data-xs-lang", lang());
        tile.innerHTML = '<span class="home-tile-ic">' + def[1] + "</span><strong>" +
          esc(def[2]) + "</strong><small>" + esc(def[3]) + "</small>";
      }
    });
  }
  function injectHeaderFav() {
    var actions = document.querySelector(".nav-actions");
    if (!actions || actions.querySelector("[data-xs-header-fav]")) return;
    var b = makeBtn("xs-header-fav", "⭐");
    b.setAttribute("data-xs-header-fav", "1");
    b.setAttribute("data-xs-save-btn", "");
    b.setAttribute("aria-label", t("احفظ الصفحة الحالية في المفضلة", "Save current page to favorites"));
    b.title = t("احفظ الصفحة الحالية في المفضلة", "Save current page to favorites");
    actions.insertBefore(b, actions.firstChild);
  }
  function injectNightToggle() {
    var sec = document.querySelector('[data-page="quran"]');
    if (!sec) return;
    var host = sec.querySelector(".qr-toolbar") || sec.querySelector(".qr-head");
    if (!host || host.querySelector("[data-xs-night]")) return;
    var b = makeBtn("qr-btn xs-night-btn");
    b.setAttribute("data-xs-night", "1");
    host.appendChild(b);
    applyNight();
  }
  function injectAyahFav() {
    document.querySelectorAll('[data-page="quran"] .qr-ayah:not([data-xs-fav-done])')
      .forEach(function (ayah) {
        ayah.setAttribute("data-xs-fav-done", "1");
        var meta = ayah.querySelector(".qr-ayah-meta");
        if (!meta) return;
        var href = "#/quran/" + ayah.getAttribute("data-s") + "/" + ayah.getAttribute("data-a");
        var b = makeBtn("xs-ayah-fav" + (favExists(href) ? " xs-saved" : ""),
                        favExists(href) ? "⭐" : "☆");
        b.setAttribute("data-xs-save-btn", "");
        b.setAttribute("data-xs-ayah-btn", href);
        b.setAttribute("aria-label", t("احفظ الآية في المفضلة", "Save ayah to favorites"));
        b.title = t("احفظ الآية في المفضلة", "Save ayah to favorites");
        meta.appendChild(b);
      });
  }
  function injectBookFav() {
    var bar = document.querySelector('[data-page="book-reader"] .br-toolbar');
    if (!bar || bar.querySelector("[data-xs-book-fav]")) return;
    if (!/^#\/book\/.+/.test(location.hash || "")) return;
    var b = makeBtn("br-tool", "⭐ " + t("احفظ في المفضلة", "Save to favorites"));
    b.setAttribute("data-xs-book-fav", "1");
    b.setAttribute("data-xs-save-btn", "");
    bar.appendChild(b);
  }
  function injectHadithFav() {
    document.querySelectorAll('[data-page="hadith"] .lp-card:not([data-xs-fav-done])')
      .forEach(function (card) {
        card.setAttribute("data-xs-fav-done", "1");
        var head = card.querySelector(".lp-card-head");
        if (!head) return;
        var b = makeBtn("xs-ayah-fav", "☆");
        b.setAttribute("data-xs-save-btn", "");
        b.setAttribute("data-xs-hadith-fav", "1");
        b.setAttribute("aria-label", t("احفظ الحديث في المفضلة", "Save hadith to favorites"));
        b.title = t("احفظ الحديث في المفضلة", "Save hadith to favorites");
        head.appendChild(b);
      });
  }
  var injectTimer = null;
  function injectAll() {
    injectTiles();
    injectHeaderFav();
    injectNightToggle();
    injectAyahFav();
    injectBookFav();
    injectHadithFav();
  }
  function scheduleInject() {
    clearTimeout(injectTimer);
    injectTimer = setTimeout(injectAll, 120);
  }

  /* Delegated save/night clicks in capture phase, so an ayah's own
     tap-to-mark-read handler never fires from our buttons. */
  document.addEventListener("click", function (e) {
    var night = e.target.closest ? e.target.closest("[data-xs-night]") : null;
    if (night) {
      e.preventDefault(); e.stopPropagation();
      setNight(!nightOn());
      return;
    }
    var btn = e.target.closest ? e.target.closest("[data-xs-save-btn]") : null;
    if (!btn) return;
    e.preventDefault(); e.stopPropagation();
    var payload = null;
    if (btn.hasAttribute("data-xs-payload")) {
      try { payload = JSON.parse(decodeURIComponent(btn.getAttribute("data-xs-payload"))); }
      catch (err) { payload = null; }
    } else if (btn.hasAttribute("data-xs-header-fav")) {
      var active = document.querySelector("[data-page].active");
      var h = active && active.querySelector("h2");
      payload = { kind: "page", href: location.hash || "#/home",
        title: (h && h.textContent.trim()) || document.title.replace(/\s*·\s*أَثَر.*$/, "") };
    } else if (btn.hasAttribute("data-xs-ayah-btn")) {
      var ayah = btn.closest(".qr-ayah");
      var head = document.querySelector('[data-page="quran"] .qr-reader-head h3');
      var ref = ayah ? ayah.getAttribute("data-s") + ":" + ayah.getAttribute("data-a") : "";
      payload = { kind: "ayah", href: btn.getAttribute("data-xs-ayah-btn"),
        title: ((head && head.textContent.trim()) || t("آية", "Ayah")) + " · " + ref,
        snippet: ayah ? (ayah.querySelector(".qr-ayah-text") || {}).textContent : "" };
    } else if (btn.hasAttribute("data-xs-book-fav")) {
      var cover = document.querySelector('[data-page="book-reader"] .br-cover h2');
      var author = document.querySelector('[data-page="book-reader"] .br-author');
      payload = { kind: "book", href: location.hash,
        title: (cover && cover.textContent.trim()) || t("كتاب", "Book"),
        sub: author ? author.textContent.trim() : "" };
    } else if (btn.hasAttribute("data-xs-hadith-fav")) {
      var card = btn.closest(".lp-card");
      var num = card && card.querySelector(".lp-num");
      var src = card && card.querySelector(".lp-src");
      var text = card && card.querySelector(".lp-text");
      payload = { kind: "hadith", href: "#/hadith",
        title: [src && src.textContent.trim(), num && num.textContent.trim()]
          .filter(Boolean).join(" · ") || t("حديث", "Hadith"),
        snippet: text ? text.textContent : "" };
    }
    if (payload && payload.href) openFolderPicker(btn, payload);
  }, true);

  /* ---------------- routing ---------------- */
  function parseRoute() {
    var m = (location.hash || "").match(/^#\/(search-all|favorites)(?:\/(.+))?\/?$/);
    if (!m) return null;
    var q = "";
    if (m[2]) { try { q = decodeURIComponent(m[2]); } catch (e) { q = m[2]; } }
    return { page: m[1], query: q };
  }
  var currentRoute = null;
  function applyRoute() {
    var r = parseRoute();
    if (!r) {
      searchPage.classList.remove("active");
      favPage.classList.remove("active");
      currentRoute = null;
      scheduleInject();
      return;
    }
    document.querySelectorAll("[data-page]").forEach(function (el) {
      el.classList.toggle("active", el.getAttribute("data-page") === r.page);
    });
    document.querySelectorAll("[data-page-link]").forEach(function (a) {
      var on = a.getAttribute("data-page-link") === "learn";
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.title = (r.page === "search-all"
      ? t("بحث شامل", "Search All") : t("مفضلتي", "My Favorites")) + " · أَثَر";
    var entering = currentRoute !== r.page;
    currentRoute = r.page;
    if (r.page === "search-all") {
      if (entering || lastQuery !== r.query || lastSearchLang !== lang())
        renderSearch(r.query);
    } else {
      renamingFolder = null;
      renderFavorites();
    }
    if (entering) window.scrollTo(0, 0);
    scheduleInject();
  }

  function init() {
    var host = document.querySelector("main") || document.body;
    host.appendChild(searchPage);
    host.appendChild(favPage);
    applyNight();
    injectAll();
    applyRoute();
    window.addEventListener("hashchange", function () {
      /* Defer so app.js applyRoute runs first regardless of script order. */
      setTimeout(applyRoute, 0);
      scheduleInject();
    });
    if (window.MutationObserver) {
      new MutationObserver(scheduleInject)
        .observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();

  /* Small public API for other modules / debugging. */
  window.ATHAR_EXTRAS_SEARCH = {
    search: function (q) {
      location.hash = "#/search-all" + (q ? "/" + encodeURIComponent(q) : "");
    },
    favorites: function () { location.hash = "#/favorites"; },
    setNightMushaf: setNight,
    nightMushaf: nightOn,
    addFavorite: function (payload, folderId) {
      var res = addFavorite(payload, folderId);
      refreshSavedButtons();
      return res;
    }
  };
})();
