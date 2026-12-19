/* ATHAR ten improvements (owner approved 2026-12-19), glass-linked:
   1 unified glass search 2 kids 3 elderly 4 personal worship plan
   5 statistics 6 backup/sync 7 UI languages tj/fa/ur/ru (interface
   only — religious texts are NEVER machine-translated here; they stay
   in their sourced Arabic) 8 annual calendar 9 nearby mosques
   10 short daily audio lesson. Enhances existing modules. */
(function () {
  "use strict";
  if (!window.__ATHAR_APP_MODE) return; /* app-only UI: website untouched */

  if (window.__atharImprovements) return; window.__atharImprovements = true;

  var LANGS = {
    ar: { name: "العربية", dir: "rtl", home: "الرئيسية", learn: "تعلّم", play: "العب",
      worship: "عبادة", profile: "ملفي", search: "ابحث في القرآن والحديث والأذكار…",
      kids: "وضع الأطفال", elderly: "وضع كبار السن", plan: "خطة عبادتي",
      stats: "إحصائياتي", backup: "النسخ والمزامنة", calendar: "تقويم العبادة السنوي",
      mosques: "مساجد قريبة", lesson: "درس اليوم الصوتي", more: "المزيد",
      note: "اللغات للواجهة فقط؛ النصوص الدينية تبقى بعربيتها الموثقة بالمصدر." },
    tj: { name: "Тоҷикӣ", dir: "ltr", home: "Асосӣ", learn: "Омӯзиш", play: "Бозӣ",
      worship: "Ибодат", profile: "Профил", search: "Ҷустуҷӯ дар Қуръон, ҳадис, зикр…",
      kids: "Ҳолати кӯдакон", elderly: "Ҳолати калонсолон", plan: "Нақшаи ибодати ман",
      stats: "Омори ман", backup: "Нусха ва ҳамоҳангӣ", calendar: "Тақвими солонаи ибодат",
      mosques: "Масҷидҳои наздик", lesson: "Дарси садоии имрӯз", more: "Бештар",
      note: "Забонҳо танҳо барои интерфейс; матнҳои динӣ бо арабии манбаъдор мемонанд." },
    fa: { name: "فارسی", dir: "rtl", home: "خانه", learn: "یادگیری", play: "بازی",
      worship: "عبادت", profile: "پروفایل", search: "جستجو در قرآن، حدیث، اذکار…",
      kids: "حالت کودکان", elderly: "حالت سالمندان", plan: "برنامه عبادت من",
      stats: "آمار من", backup: "پشتیبان و همگام‌سازی", calendar: "تقویم سالانه عبادت",
      mosques: "مسجدهای نزدیک", lesson: "درس صوتی امروز", more: "بیشتر",
      note: "زبان‌ها فقط برای رابط کاربری؛ متن‌های دینی با عربی مستند می‌مانند." },
    ur: { name: "اردو", dir: "rtl", home: "ہوم", learn: "سیکھیں", play: "کھیلیں",
      worship: "عبادت", profile: "پروفائل", search: "قرآن، حدیث، اذکار میں تلاش…",
      kids: "بچوں کا موڈ", elderly: "بزرگوں کا موڈ", plan: "میری عبادت کا منصوبہ",
      stats: "میرے اعداد و شمار", backup: "بیک اپ و ہم آہنگی", calendar: "سالانہ عبادت کیلنڈر",
      mosques: "قریبی مساجد", lesson: "آج کا صوتی درس", more: "مزید",
      note: "زبانیں صرف انٹرفیس کے لیے؛ دینی متون مستند عربی میں رہتے ہیں۔" },
    ru: { name: "Русский", dir: "ltr", home: "Главная", learn: "Учёба", play: "Игра",
      worship: "Поклонение", profile: "Профиль", search: "Поиск по Корану, хадисам, азкарам…",
      kids: "Детский режим", elderly: "Режим для пожилых", plan: "Мой план поклонения",
      stats: "Моя статистика", backup: "Резерв и синхронизация", calendar: "Годовой календарь поклонения",
      mosques: "Ближайшие мечети", lesson: "Аудиоурок дня", more: "Ещё",
      note: "Языки только для интерфейса; религиозные тексты остаются на арабском с источником." }
  };
  function lang() {
    try { var l = localStorage.getItem("athar-ui-lang"); if (LANGS[l]) return l; } catch (e) {}
    return "ar";
  }
  function t(k) { return (LANGS[lang()] || LANGS.ar)[k] || LANGS.ar[k] || k; }
  function ls(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- 7) UI languages ---------- */
  function applyLang(l) {
    if (!LANGS[l]) return;
    try { localStorage.setItem("athar-ui-lang", l); } catch (e) {}
    document.documentElement.lang = l === "tj" ? "tg" : l;
    document.documentElement.dir = LANGS[l].dir;
    var map = { home: "home", learn: "learn", play: "play", worship: "worship", profile: "profile" };
    document.querySelectorAll(".bottom-nav a").forEach(function (a) {
      var href = (a.getAttribute("href") || "").replace("#/", "");
      var small = a.querySelector("small");
      if (small && map[href]) small.textContent = t(map[href]);
    });
    renderPage();
  }
  window.ATHAR_UI_LANG = applyLang;

  /* ---------- 2/3) kids + elderly modes ---------- */
  function setMode(mode) {
    var cur = ls("athar-access-mode", "");
    var next = cur === mode ? "" : mode;
    save("athar-access-mode", next);
    document.body.classList.toggle("af-kids", next === "kids");
    document.body.classList.toggle("af-elderly", next === "elderly");
    renderPage();
  }
  function restoreMode() {
    var m = ls("athar-access-mode", "");
    document.body.classList.toggle("af-kids", m === "kids");
    document.body.classList.toggle("af-elderly", m === "elderly");
  }

  /* ---------- 4) personal worship plan ---------- */
  var PLAN_ITEMS = [
    ["fajr", "صلاة الفجر جماعة", "#/prayer"], ["wird", "ورد القرآن اليومي", "#/quran"],
    ["morning", "أذكار الصباح", "#/adhkar"], ["evening", "أذكار المساء", "#/adhkar"],
    ["hifz", "حفظ/مراجعة آيات", "#/review"], ["hadith", "حديث واحد بتدبر", "#/hadith"],
    ["sadaqah", "صدقة ولو قليلة", "#/sadaqah"], ["lesson", "درس قصير", "#/audio-lessons"]
  ];
  function planHTML() {
    var today = new Date().toISOString().slice(0, 10);
    var done = ls("athar-plan-" + today, {});
    var count = PLAN_ITEMS.filter(function (i) { return done[i[0]]; }).length;
    return '<p class="ai-note">' + count + "/" + PLAN_ITEMS.length + " · " + today + "</p>" +
      PLAN_ITEMS.map(function (i) {
        return '<label class="ai-plan-row"><input type="checkbox" data-plan="' + i[0] + '"' +
          (done[i[0]] ? " checked" : "") + '><a href="' + i[2] + '">' + i[1] + "</a></label>";
      }).join("");
  }

  /* ---------- 9) nearby mosques (OpenStreetMap Overpass, live) ---------- */
  function findMosques(box) {
    box.innerHTML = '<p class="ai-note">جارٍ تحديد الموقع…</p>';
    if (!navigator.geolocation) { box.innerHTML = '<p class="ai-note">الموقع غير متاح على هذا الجهاز.</p>'; return; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = pos.coords.latitude, lon = pos.coords.longitude;
      var q = "[out:json][timeout:25];(node[amenity=place_of_worship][religion=muslim](around:3000," +
        lat + "," + lon + ");way[amenity=place_of_worship][religion=muslim](around:3000," +
        lat + "," + lon + "););out center 20;";
      fetch("https://overpass-api.de/api/interpreter", {
        method: "POST", body: "data=" + encodeURIComponent(q)
      }).then(function (r) { return r.json(); }).then(function (data) {
        var els = (data.elements || []).map(function (e) {
          var la = e.lat || (e.center && e.center.lat), lo = e.lon || (e.center && e.center.lon);
          var d = Math.round(6371000 * Math.acos(Math.min(1,
            Math.sin(lat * Math.PI / 180) * Math.sin(la * Math.PI / 180) +
            Math.cos(lat * Math.PI / 180) * Math.cos(la * Math.PI / 180) *
            Math.cos((lo - lon) * Math.PI / 180))));
          return { name: (e.tags && (e.tags["name:ar"] || e.tags.name)) || "مسجد", d: d, la: la, lo: lo };
        }).sort(function (a, b) { return a.d - b.d; }).slice(0, 12);
        box.innerHTML = els.length ? els.map(function (m) {
          return '<a class="ai-row" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' +
            m.la + "," + m.lo + '"><span>🕌 ' + esc(m.name) + "</span><b>" +
            (m.d < 1000 ? m.d + " م" : (m.d / 1000).toFixed(1) + " كم") + "</b></a>";
        }).join("") + '<p class="ai-note">البيانات: OpenStreetMap — قد لا تشمل كل المساجد.</p>'
          : '<p class="ai-note">لم تُوجد مساجد مسجلة ضمن ٣ كم في OpenStreetMap.</p>';
      }).catch(function () {
        box.innerHTML = '<p class="ai-note">تعذّر الاتصال بخدمة الخرائط. تحقق من الإنترنت.</p>';
      });
    }, function () {
      box.innerHTML = '<p class="ai-note">لم يُسمح بالموقع. فعّله من إعدادات الجهاز لعرض المساجد القريبة.</p>';
    }, { timeout: 12000 });
  }

  /* ---------- page #/more : all ten, glass ---------- */
  var page = document.createElement("section");
  page.className = "section page ai-page"; page.id = "more";
  page.setAttribute("data-page", "more");
  function tile(icon, title, sub, href, action) {
    return '<a class="ai-tile" href="' + href + '"' +
      (action ? ' data-ai="' + action + '"' : "") + '><span class="ai-ic">' + icon +
      "</span><strong>" + title + "</strong><small>" + sub + "</small></a>";
  }
  function renderPage() {
    var mode = ls("athar-access-mode", "");
    page.innerHTML =
      '<div class="ai-wrap"><h2 class="ai-title">✦ ' + t("more") + "</h2>" +
      /* 1 unified glass search */
      '<a class="ai-search" href="#/search-all">🔍 <span>' + t("search") + "</span></a>" +
      '<div class="ai-grid">' +
      tile("🧒", t("kids"), mode === "kids" ? "مفعّل ✓" : "خط كبير وألوان هادئة", "#/more", "kids") +
      tile("👴", t("elderly"), mode === "elderly" ? "مفعّل ✓" : "خط أكبر وأزرار أوضح", "#/more", "elderly") +
      tile("📈", t("stats"), "عبادة وحفظ ومراجعة", "#/stats") +
      tile("☁️", t("backup"), "نسخة ملف + مزامنة حساب", "#/settings") +
      tile("🗓️", t("calendar"), "مواسم وعبادات السنة", "#/worship-year") +
      tile("🎧", t("lesson"), "درس قصير يتجدد يوميًا", "#/audio-lessons") +
      tile("🕌", t("mosques"), "حسب موقعك الحالي", "#/more", "mosques") +
      tile("📿", "الأذكار", "صباح ومساء وموسعة", "#/adhkar-plus") +
      "</div>" +
      /* 4 plan */
      '<div class="ai-card"><h3>📋 ' + t("plan") + "</h3>" + planHTML() + "</div>" +
      /* 9 mosques results */
      '<div class="ai-card" id="aiMosques" hidden><h3>🕌 ' + t("mosques") +
      '</h3><div id="aiMosqueList"></div></div>' +
      /* 7 languages */
      '<div class="ai-card"><h3>🌐 اللغة / Language</h3><div class="ai-langs">' +
      Object.keys(LANGS).map(function (l) {
        return '<button type="button" class="ai-lang' + (lang() === l ? " ai-on" : "") +
          '" data-lang="' + l + '">' + LANGS[l].name + "</button>";
      }).join("") + '</div><p class="ai-note">' + t("note") + "</p></div></div>";
    page.querySelectorAll("[data-plan]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var today = new Date().toISOString().slice(0, 10);
        var done = ls("athar-plan-" + today, {});
        done[cb.getAttribute("data-plan")] = cb.checked;
        save("athar-plan-" + today, done); renderPage();
      });
    });
    page.querySelectorAll("[data-lang]").forEach(function (b) {
      b.addEventListener("click", function () { applyLang(b.getAttribute("data-lang")); });
    });
    page.querySelectorAll("[data-ai]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        var act = a.getAttribute("data-ai");
        if (act === "kids" || act === "elderly") { e.preventDefault(); setMode(act); }
        if (act === "mosques") {
          e.preventDefault();
          var box = page.querySelector("#aiMosques"); box.hidden = false;
          findMosques(page.querySelector("#aiMosqueList"));
          box.scrollIntoView({ behavior: "smooth" });
        }
      });
    });
  }
  function route() {
    var on = location.hash === "#/more";
    if (on) {
      document.querySelectorAll("[data-page]").forEach(function (el) {
        el.classList.toggle("active", el === page);
      });
      renderPage(); window.scrollTo(0, 0);
    }
  }
  function injectTile() {
    var worship = document.querySelector("#worship .hub-tiles") ||
      document.querySelector('[data-page="worship"]');
    if (worship && !document.getElementById("aiMoreTile")) {
      var a = document.createElement("a");
      a.id = "aiMoreTile"; a.className = "home-tile"; a.href = "#/more";
      a.innerHTML = "<span>✦</span><strong>" + t("more") + "</strong><small>بحث · أطفال · خطة · مساجد</small>";
      worship.appendChild(a);
    }
  }
  var css = [
    ".ai-wrap{max-width:920px;margin:0 auto;padding:8px 4px 30px}",
    ".ai-title{font-family:Amiri,serif;color:#14264C;text-align:center;font-size:34px}",
    ".ai-search{display:flex;gap:10px;align-items:center;min-height:58px;padding:14px 20px;border-radius:999px;text-decoration:none;color:#14264C;font-weight:700;background:linear-gradient(150deg,rgba(255,255,255,.75),rgba(255,255,255,.45));border:1px solid rgba(255,255,255,.85);box-shadow:inset 0 1px 0 #fff,0 14px 34px rgba(20,38,76,.13);backdrop-filter:blur(22px) saturate(1.7);-webkit-backdrop-filter:blur(22px) saturate(1.7);margin:0 0 16px}",
    ".ai-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}",
    "@media(min-width:768px){.ai-grid{grid-template-columns:repeat(4,1fr)}}",
    ".ai-tile{display:flex;flex-direction:column;gap:4px;padding:18px 14px;border-radius:24px;text-decoration:none;color:#14264C;background:linear-gradient(150deg,rgba(255,255,255,.72),rgba(255,255,255,.42));border:1px solid rgba(255,255,255,.8);box-shadow:inset 0 1px 0 #fff,0 14px 34px rgba(20,38,76,.12);backdrop-filter:blur(22px) saturate(1.7);-webkit-backdrop-filter:blur(22px) saturate(1.7)}",
    ".ai-ic{font-size:26px}.ai-tile small{opacity:.75;line-height:1.7}",
    ".ai-card{margin:16px 0;padding:20px;border-radius:24px;color:#14264C;background:linear-gradient(150deg,rgba(255,255,255,.72),rgba(255,255,255,.45));border:1px solid rgba(255,255,255,.8);box-shadow:inset 0 1px 0 #fff,0 14px 34px rgba(20,38,76,.12);backdrop-filter:blur(22px) saturate(1.7);-webkit-backdrop-filter:blur(22px) saturate(1.7)}",
    ".ai-card h3{margin:0 0 10px;font-family:Amiri,serif}",
    ".ai-note{opacity:.78;line-height:1.9}",
    ".ai-plan-row{display:flex;gap:12px;align-items:center;min-height:52px;border-top:1px dashed rgba(20,38,76,.16);font-weight:700}",
    ".ai-plan-row input{width:26px;height:26px;accent-color:#14264C}",
    ".ai-plan-row a{color:inherit;text-decoration:none}",
    ".ai-row{display:flex;justify-content:space-between;gap:12px;min-height:52px;align-items:center;border-top:1px dashed rgba(20,38,76,.16);color:inherit;text-decoration:none;font-weight:700}",
    ".ai-langs{display:flex;flex-wrap:wrap;gap:9px}",
    ".ai-lang{min-height:48px;padding:10px 20px;border-radius:999px;border:1px solid rgba(20,38,76,.25);background:rgba(255,255,255,.6);font:inherit;font-weight:800;cursor:pointer;color:#14264C}",
    ".ai-lang.ai-on{background:#14264C;color:#E9C766;border-color:#14264C}",
    /* kids: bigger, calmer, rounder */
    "body.af-kids{font-size:19px}body.af-kids .ai-tile,body.af-kids .hd-tile,body.af-kids .hub-tile{border-radius:32px}",
    "body.af-kids .bottom-nav small{font-size:15px;font-weight:800}",
    /* elderly: large text, high contrast, big targets */
    "body.af-elderly{font-size:21px;line-height:1.9}",
    "body.af-elderly button,body.af-elderly a{min-height:56px}",
    "body.af-elderly .bottom-nav small{font-size:16px;font-weight:800}",
    "body.af-elderly .qr-ayah-text{font-size:calc(var(--qr-font-size,28px)*1.45)!important;line-height:2.6!important}",
    "html[data-theme=dark] .ai-title,html[data-theme=dark] .ai-tile,html[data-theme=dark] .ai-card,html[data-theme=dark] .ai-search{color:#fff}",
    "html[data-theme=dark] .ai-tile,html[data-theme=dark] .ai-card,html[data-theme=dark] .ai-search{background:linear-gradient(150deg,rgba(255,255,255,.10),rgba(255,255,255,.04));border-color:rgba(255,255,255,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 14px 34px rgba(0,0,0,.55)}",
    "html[data-theme=dark] .ai-lang{background:#111;color:#fff;border-color:rgba(255,255,255,.2)}",
    "html[data-theme=dark] .ai-lang.ai-on{background:#E9C766;color:#2E2106}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css;
  document.head.appendChild(st);
  function init() {
    (document.querySelector("main") || document.body).appendChild(page);
    restoreMode(); injectTile(); route();
    if (lang() !== "ar") applyLang(lang());
    window.addEventListener("hashchange", function () { setTimeout(route, 0); });
    new MutationObserver(function () { injectTile(); })
      .observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init); else init();
})();
