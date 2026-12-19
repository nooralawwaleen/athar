/* أَثَر — وضع المسجد + إهداء صدقة جارية (mosque-sadaqah)
   وحدة مستقلة عربية RTL: تُحقن كقسمين data-page="mosque" و
   data-page="sadaqah" داخل <main>، وبطاقتين في مركز «عبادة»
   (#worship .hub-tiles)، وتظهر حصريًا على #/mosque أو #/sadaqah.
   لا تحتاج أي تعديل في index.html سوى إضافة وسم السكربت نفسه.

   6) وضع المسجد: لوحة هادئة بملء الشاشة، عدّاد ركعات بالضغط في
      أي مكان + اهتزاز خفيف، قائمة تذكير بالصامت، اختيار الصلاة،
      زر خروج، وإبقاء الشاشة مضيئة بـ WakeLock عند توفره.
   7) إهداء صدقة جارية: إهداء ختمة أو دعاء لشخص (الاسم + المناسبة)،
      بطاقة Canvas فاخرة 1080×1350 زمردي/ذهبي للمشاركة أو الحفظ،
      وقائمة محلية بالإهداءات مع تقدّم صفحات الختمة المُهداة.

   الأدعية: صياغات موجودة أصلًا في adhkar-plus.js أو آيات قرآنية
   حرفية، والمصدر باسم الكتاب/السورة ظاهر على البطاقة وفي النموذج.
   لا أحاديث جديدة ولا أرقام مصادر مخترعة.
   الحفظ محلي فقط: athar-mosque-v1 و athar-sadaqah-v1 */
(function () {
  "use strict";
  if (window.__atharMosqueSadaqah) return;
  window.__atharMosqueSadaqah = true;

  /* ---------------- البيانات ---------------- */
  /* rak = عدد ركعات الفريضة (هدف لطيف للتنبيه بالاهتزاز، والعدّ
     يستمر بعده للنافلة). 0 = بلا هدف محدد. */
  var PRAYERS = [
    { id: "fajr", ar: "الفجر", rak: 2 },
    { id: "dhuhr", ar: "الظهر", rak: 4 },
    { id: "asr", ar: "العصر", rak: 4 },
    { id: "maghrib", ar: "المغرب", rak: 3 },
    { id: "isha", ar: "العشاء", rak: 4 },
    { id: "jumuah", ar: "الجمعة", rak: 2 },
    { id: "witr", ar: "الوتر", rak: 0 },
    { id: "nafl", ar: "نافلة", rak: 0 }
  ];

  var CHECKLIST = [
    { id: "silent", ar: "كتم صوت الهاتف تمامًا", sub: "حتى لا يقطع رنينه خشوع المصلين" },
    { id: "dnd", ar: "تفعيل «عدم الإزعاج»", sub: "لإيقاف الإشعارات والمكالمات أثناء الصلاة" },
    { id: "popups", ar: "إغلاق الإشعارات المنبثقة", sub: "حتى لا يضيء الشاشةَ تنبيهٌ مفاجئ" },
    { id: "brightness", ar: "خفض سطوع الشاشة", sub: "نورٌ خافت أهدأ للعين ولمن بجانبك" },
    { id: "pocket", ar: "وضع الهاتف في الجيب بعد العدّ", sub: "العدّاد للركعات فقط… ثم قلبك للصلاة" }
  ];

  var OCCASIONS = [
    "صدقة جارية عن روح من نحب",
    "إهداء ختمة قرآن",
    "دعاء لوالديّ",
    "طلبًا للشفاء",
    "ذكرى وفاة",
    "بمناسبة نجاح",
    "بمناسبة مولود",
    "مناسبة أخرى"
  ];

  /* أدعية موثقة: أول اثنين بصياغة adhkar-plus.js نفسها،
     والآخران آيتان حرفيتان. المصدر يظهر دائمًا. */
  var DUAS = [
    { id: "barik",
      ar: "اللَّهُمَّ بَارِكْ لَهُمْ فِيمَا رَزَقْتَهُمْ، وَاغْفِرْ لَهُمْ وَارْحَمْهُمْ",
      src: "صحيح مسلم · حصن المسلم" },
    { id: "rabbana",
      ar: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
      src: "القرآن — سورة البقرة" },
    { id: "irhamhuma",
      ar: "رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا",
      src: "القرآن — سورة الإسراء" },
    { id: "ighfir",
      ar: "رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ",
      src: "القرآن — سورة إبراهيم" }
  ];

  var KHATMA_PAGES = 604; /* صفحات مصحف المدينة */

  /* ---------------- أدوات ---------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  function clampInt(v, lo, hi) {
    v = parseInt(v, 10);
    if (isNaN(v)) v = lo;
    return Math.max(lo, Math.min(hi, v));
  }
  function prayerById(id) {
    for (var i = 0; i < PRAYERS.length; i++) if (PRAYERS[i].id === id) return PRAYERS[i];
    return PRAYERS[0];
  }
  function duaById(id) {
    for (var i = 0; i < DUAS.length; i++) if (DUAS[i].id === id) return DUAS[i];
    return DUAS[0];
  }
  function rakWord(n) {
    if (n === 0) return "اضغط في أي مكان عند كل ركعة";
    if (n === 1) return "ركعة واحدة";
    if (n === 2) return "ركعتان";
    if (n >= 3 && n <= 10) return n + " ركعات";
    return n + " ركعة";
  }

  /* ---------------- الحالة ---------------- */
  var MKEY = "athar-mosque-v1", SKEY = "athar-sadaqah-v1";
  var mosque = { prayer: "fajr", checks: {} };
  var rakCount = 0, overlayOpen = false, wakeLock = null, enteredFullscreen = false;

  var form = { name: "", occasion: OCCASIONS[0], type: "khatma", dua: DUAS[0].id, from: "", note: "" };
  var dedications = [];
  var cardCanvas = null, msgTimer = null;

  function loadAll() {
    try {
      var m = JSON.parse(localStorage.getItem(MKEY) || "null");
      if (m && typeof m === "object") {
        mosque.prayer = prayerById(m.prayer).id;
        mosque.checks = (m.checks && typeof m.checks === "object") ? m.checks : {};
      }
    } catch (e) {}
    try {
      var s = JSON.parse(localStorage.getItem(SKEY) || "null");
      if (Array.isArray(s)) {
        dedications = s.filter(function (d) { return d && typeof d === "object" && d.name; })
          .map(function (d) {
            return {
              id: String(d.id || (Date.now() + Math.random())),
              name: String(d.name).slice(0, 80),
              occasion: String(d.occasion || OCCASIONS[0]).slice(0, 80),
              type: d.type === "dua" ? "dua" : "khatma",
              dua: duaById(d.dua).id,
              from: String(d.from || "").slice(0, 80),
              note: String(d.note || "").slice(0, 140),
              pages: clampInt(d.pages, 0, KHATMA_PAGES),
              createdAt: d.createdAt || new Date().toISOString()
            };
          });
      }
    } catch (e) { dedications = []; }
  }
  function saveMosque() { try { localStorage.setItem(MKEY, JSON.stringify(mosque)); } catch (e) {} }
  function saveSadaqah() { try { localStorage.setItem(SKEY, JSON.stringify(dedications)); } catch (e) {} }

  /* ---------------- الأنماط (بادئة ms-) ---------------- */
  var CSS = [
    ".ms-page{max-width:880px}",
    ".ms-hero{border:1px solid rgba(201,151,43,.85);border-radius:24px;background:linear-gradient(165deg,#0A4A3E,#052E2B);color:#F7EED8;padding:28px 22px;text-align:center;box-shadow:0 16px 38px rgba(5,46,43,.35);margin:14px 0}",
    ".ms-hero .ms-ic{font-size:44px;line-height:1}",
    ".ms-hero h3{font-family:Amiri,serif;font-size:32px;margin:8px 0 4px;color:#F2D492}",
    ".ms-hero p{opacity:.88;margin:0 auto;max-width:520px;line-height:1.9;font-size:15px}",
    ".ms-card{border:1px solid var(--line,rgba(122,90,18,.28));border-radius:20px;background:linear-gradient(160deg,#FFFDF4,#FBF3DC);padding:20px 18px;margin:16px 0;box-shadow:0 6px 18px rgba(107,63,36,.07)}",
    ".ms-card h3{font-family:Amiri,serif;font-size:25px;margin:0 0 4px;color:var(--teal,#174F4A)}",
    ".ms-card .ms-sub{opacity:.75;margin:0 0 14px;font-size:14.5px;line-height:1.8}",
    ".ms-check{display:flex;gap:12px;align-items:flex-start;padding:13px 14px;border:1px solid var(--line,rgba(122,90,18,.28));border-radius:15px;background:#FFF9EA;margin:10px 0;cursor:pointer}",
    ".ms-check input{width:24px;height:24px;flex:0 0 auto;accent-color:#065F46;margin-top:2px;cursor:pointer}",
    ".ms-check strong{display:block;font-size:16.5px;color:var(--ink,#26362F)}",
    ".ms-check small{opacity:.72;font-size:13.5px;line-height:1.7}",
    ".ms-check.ms-done{border-color:#065F46;background:linear-gradient(160deg,#EFF7F0,#F3E5C3)}",
    ".ms-check.ms-done strong{text-decoration:line-through;text-decoration-color:rgba(201,151,43,.8)}",
    ".ms-chips{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}",
    ".ms-chip{font-family:inherit;font-size:15.5px;font-weight:700;padding:9px 18px;border-radius:99px;border:1px solid rgba(122,90,18,.4);background:#FFF9EA;color:var(--teal,#174F4A);cursor:pointer;touch-action:manipulation}",
    ".ms-chip.ms-on{background:linear-gradient(160deg,#047857,#065F46);color:#FFF9EA;border-color:#065F46}",
    ".ms-bigbtn{display:block;width:100%;max-width:480px;margin:20px auto 6px;padding:17px 20px;border:none;border-radius:18px;background:linear-gradient(160deg,#E3C26A,#C9972B);color:#052E2B;font-family:inherit;font-size:19px;font-weight:800;cursor:pointer;box-shadow:0 12px 28px rgba(201,151,43,.4);touch-action:manipulation}",
    ".ms-bigbtn:active{transform:scale(.985)}",
    ".ms-note{text-align:center;font-size:13.5px;opacity:.72;line-height:1.9;margin:10px auto 0;max-width:540px}",
    /* لوحة وضع المسجد بملء الشاشة */
    ".ms-overlay{position:fixed;inset:0;z-index:400;background:radial-gradient(120% 90% at 50% 0%,#0D5C4C 0%,#07382F 55%,#04231E 100%);color:#F7EED8;display:flex;flex-direction:column;align-items:center;padding:calc(14px + env(safe-area-inset-top)) 18px calc(18px + env(safe-area-inset-bottom));overflow-y:auto;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;cursor:pointer}",
    ".ms-ov-top{width:100%;max-width:640px;display:flex;align-items:center;justify-content:space-between;gap:12px}",
    ".ms-exit{font-family:inherit;font-size:15px;font-weight:800;padding:10px 20px;border-radius:99px;border:1px solid rgba(242,212,146,.65);background:rgba(4,35,30,.55);color:#F2D492;cursor:pointer}",
    ".ms-ov-title{font-family:Amiri,serif;font-size:21px;color:#F2D492}",
    ".ms-ov-prayers{display:flex;flex-wrap:wrap;gap:7px;justify-content:center;margin:18px 0 4px;max-width:640px}",
    ".ms-ov-prayers .ms-chip{background:transparent;color:#F7EED8;border-color:rgba(242,212,146,.5);font-size:14.5px;padding:7px 15px}",
    ".ms-ov-prayers .ms-chip.ms-on{background:linear-gradient(160deg,#E3C26A,#C9972B);color:#052E2B;border-color:#E3C26A}",
    ".ms-ov-prayer{font-family:Amiri,serif;font-size:clamp(34px,9vw,52px);color:#FFF9EA;margin:16px 0 0;line-height:1.3;text-align:center}",
    ".ms-ov-count{font-size:clamp(120px,38vw,210px);font-weight:800;line-height:1.05;color:#F2D492;text-shadow:0 18px 50px rgba(0,0,0,.45);margin:6px 0 0;font-variant-numeric:tabular-nums}",
    ".ms-ov-word{font-family:Amiri,serif;font-size:clamp(21px,6vw,28px);color:#F7EED8;text-align:center;min-height:1.6em}",
    ".ms-dots{display:flex;gap:10px;justify-content:center;margin:16px 0 4px;min-height:16px}",
    ".ms-dot{width:15px;height:15px;border-radius:50%;border:2px solid rgba(242,212,146,.75);background:transparent}",
    ".ms-dot.ms-full{background:#E3C26A}",
    ".ms-ov-done{font-size:16px;font-weight:800;color:#A7E8C5;min-height:1.7em;text-align:center;margin-top:8px}",
    ".ms-ov-hint{opacity:.65;font-size:13.5px;text-align:center;line-height:1.9;margin-top:auto;padding-top:22px}",
    ".ms-ov-controls{display:flex;gap:10px;justify-content:center;margin-top:14px}",
    ".ms-ov-btn{font-family:inherit;font-size:14.5px;font-weight:700;padding:10px 20px;border-radius:13px;border:1px solid rgba(242,212,146,.55);background:rgba(4,35,30,.55);color:#F7EED8;cursor:pointer;touch-action:manipulation}",
    ".ms-wake{font-size:12.5px;opacity:.6;text-align:center;margin-top:12px}",
    /* نموذج الإهداء */
    ".ms-field{margin:14px 0}",
    ".ms-field label{display:block;font-weight:800;font-size:15px;color:var(--teal,#174F4A);margin-bottom:7px}",
    ".ms-field input[type=text],.ms-field select{width:100%;box-sizing:border-box;font-family:inherit;font-size:16.5px;padding:13px 15px;border-radius:14px;border:1px solid var(--line,rgba(122,90,18,.35));background:#FFFDF6;color:var(--ink,#26362F)}",
    ".ms-field input:focus,.ms-field select:focus{outline:2px solid #C9972B;outline-offset:1px}",
    ".ms-dua-opt{display:block;width:100%;text-align:right;box-sizing:border-box;padding:14px 16px;margin:9px 0;border-radius:15px;border:1px solid var(--line,rgba(122,90,18,.3));background:#FFF9EA;cursor:pointer;font-family:inherit}",
    ".ms-dua-opt.ms-on{border-color:#065F46;box-shadow:0 0 0 2px #065F46 inset;background:linear-gradient(160deg,#EFF7F0,#F3E5C3)}",
    ".ms-dua-opt .ms-dua-text{font-family:Amiri,serif;font-size:20px;line-height:1.95;color:var(--ink,#26362F);display:block}",
    ".ms-dua-opt .ms-dua-src{font-size:12.5px;opacity:.7;display:block;margin-top:5px}",
    ".ms-preview{max-width:430px;margin:18px auto 6px}",
    ".ms-preview canvas{width:100%;height:auto;display:block;border-radius:20px;box-shadow:0 20px 46px rgba(5,46,43,.4);border:1px solid rgba(201,151,43,.85)}",
    ".ms-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:16px 0 4px}",
    ".ms-btn{font-family:inherit;font-weight:800;font-size:15.5px;padding:13px 24px;border-radius:15px;border:1px solid rgba(122,90,18,.4);background:#FFF9EA;color:var(--teal,#174F4A);cursor:pointer;touch-action:manipulation}",
    ".ms-btn.ms-gold{background:linear-gradient(160deg,#E3C26A,#C9972B);color:#052E2B;border:none}",
    ".ms-btn.ms-emerald{background:linear-gradient(160deg,#047857,#065F46);color:#FFF9EA;border:none}",
    ".ms-btn:active{transform:scale(.98)}",
    ".ms-msg{text-align:center;font-weight:800;color:#065F46;min-height:1.8em;margin:8px 0 0}",
    ".ms-msg.ms-err{color:#9C2B2B}",
    /* قائمة الإهداءات */
    ".ms-ded{border:1px solid var(--line,rgba(122,90,18,.28));border-radius:18px;background:linear-gradient(160deg,#FFFDF4,#FBF3DC);padding:17px 18px;margin:13px 0}",
    ".ms-ded-head{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline;justify-content:space-between}",
    ".ms-ded-name{font-family:Amiri,serif;font-size:24px;color:var(--teal,#174F4A)}",
    ".ms-ded-meta{font-size:13px;opacity:.72}",
    ".ms-ded-occ{font-size:14.5px;font-weight:700;color:var(--gold,#7A5A12);margin:2px 0 0}",
    ".ms-bar{height:11px;border-radius:99px;background:#EADFC2;overflow:hidden;margin:13px 0 7px}",
    ".ms-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#047857,#C9972B);transition:width .3s ease}",
    ".ms-prog-line{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;font-size:14px}",
    ".ms-prog-btns{display:flex;flex-wrap:wrap;gap:7px;margin-top:11px}",
    ".ms-small{font-family:inherit;font-size:13.5px;font-weight:800;padding:8px 15px;border-radius:11px;border:1px solid rgba(122,90,18,.4);background:#FFF9EA;color:var(--teal,#174F4A);cursor:pointer;touch-action:manipulation}",
    ".ms-small.ms-danger{color:#9C2B2B;border-color:rgba(156,43,43,.45)}",
    ".ms-pages-in{width:84px;box-sizing:border-box;font-family:inherit;font-size:15px;padding:8px 10px;border-radius:11px;border:1px solid var(--line,rgba(122,90,18,.35));background:#FFFDF6;text-align:center}",
    ".ms-empty{text-align:center;opacity:.72;line-height:2;padding:16px 8px}",
    ".ms-complete{font-weight:800;color:#065F46}",
    "@media (prefers-reduced-motion:reduce){.ms-bar i{transition:none}}"
  ].join("\n");

  /* ---------------- البناء العام ---------------- */
  var mosqueSection = null, sadaqahSection = null, overlay = null;
  var mosqueTile = null, sadaqahTile = null;

  function injectStyle() {
    if (document.getElementById("ms-style")) return;
    var st = document.createElement("style");
    st.id = "ms-style";
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function renderTiles() {
    var tiles = document.querySelector("#worship .hub-tiles");
    if (!tiles) return;
    if (!mosqueTile || !mosqueTile.isConnected) {
      mosqueTile = document.getElementById("msMosqueTile") || document.createElement("a");
      mosqueTile.className = "home-tile";
      mosqueTile.id = "msMosqueTile";
      mosqueTile.href = "#/mosque";
      mosqueTile.innerHTML = '<span class="home-tile-ic">🕌</span><strong>وضع المسجد</strong>' +
        "<small>عدّاد ركعات · تذكير بالصامت</small>";
      tiles.appendChild(mosqueTile);
    }
    if (!sadaqahTile || !sadaqahTile.isConnected) {
      sadaqahTile = document.getElementById("msSadaqahTile") || document.createElement("a");
      sadaqahTile.className = "home-tile";
      sadaqahTile.id = "msSadaqahTile";
      sadaqahTile.href = "#/sadaqah";
      sadaqahTile.innerHTML = '<span class="home-tile-ic">🌿</span><strong>إهداء صدقة جارية</strong>' +
        "<small>ختمة أو دعاء لمن تحب · بطاقة</small>";
      tiles.appendChild(sadaqahTile);
    }
  }

  /* ================= 6) وضع المسجد ================= */
  function checksDone() {
    return CHECKLIST.filter(function (c) { return mosque.checks[c.id]; }).length;
  }

  function renderMosque() {
    if (!mosqueSection) return;
    var p = prayerById(mosque.prayer);
    mosqueSection.innerHTML =
      "<h2>🕌 وضع المسجد</h2>" +
      '<p class="sub">لوحة هادئة بملء الشاشة تعدّ بها ركعاتك بضغطة في أي مكان، ' +
        "مع اهتزاز خفيف، وتبقى الشاشة مضيئة حتى تخرج.</p>" +
      '<div class="ms-hero"><div class="ms-ic" aria-hidden="true">🕌</div>' +
        "<h3>سكينة قبل الصلاة</h3>" +
        "<p>رتّب هاتفك أولًا حتى لا يشغل أحدًا، ثم ادخل الوضع الهادئ وعدّ ركعاتك دون أن تنظر كثيرًا.</p></div>" +
      '<div class="ms-card"><h3>🔕 تذكير الصامت</h3>' +
        '<p class="ms-sub">علّم ما فعلته — ' + checksDone() + " من " + CHECKLIST.length + ".</p>" +
        CHECKLIST.map(function (c) {
          var on = !!mosque.checks[c.id];
          return '<label class="ms-check' + (on ? " ms-done" : "") + '">' +
            '<input type="checkbox" data-ms-check="' + c.id + '"' + (on ? " checked" : "") + ">" +
            "<span><strong>" + esc(c.ar) + "</strong><small>" + esc(c.sub) + "</small></span></label>";
        }).join("") +
      "</div>" +
      '<div class="ms-card"><h3>🕋 أيّ صلاة؟</h3>' +
        '<p class="ms-sub">اختر الصلاة ليظهر عدد ركعات فرضها هدفًا لطيفًا، والعدّ يستمر بعدها للنافلة.</p>' +
        '<div class="ms-chips" role="group" aria-label="اختيار الصلاة">' +
        PRAYERS.map(function (x) {
          return '<button type="button" class="ms-chip' + (x.id === p.id ? " ms-on" : "") +
            '" data-ms-prayer="' + x.id + '" aria-pressed="' + (x.id === p.id) + '">' +
            esc(x.ar) + (x.rak ? " · " + x.rak : "") + "</button>";
        }).join("") + "</div>" +
        '<button type="button" class="ms-bigbtn" id="msStart">🕌 ابدأ وضع المسجد — ' + esc(p.ar) + "</button>" +
        '<p class="ms-note">داخل الوضع: اضغط في أي مكان لعدّ ركعة (اهتزاز خفيف يؤكدها)، ' +
        "وعند إتمام الفرض اهتزاز أطول قليلًا. الخروج بزر «خروج» أو مفتاح Escape.</p>" +
      "</div>";

    mosqueSection.querySelectorAll("[data-ms-check]").forEach(function (box) {
      box.onchange = function () {
        mosque.checks[box.getAttribute("data-ms-check")] = !!box.checked;
        saveMosque();
        renderMosque();
      };
    });
    mosqueSection.querySelectorAll("[data-ms-prayer]").forEach(function (b) {
      b.onclick = function () {
        mosque.prayer = b.getAttribute("data-ms-prayer");
        saveMosque();
        renderMosque();
      };
    });
    var start = mosqueSection.querySelector("#msStart");
    if (start) start.onclick = openOverlay;
  }

  function overlayHtml() {
    var p = prayerById(mosque.prayer);
    var dots = "";
    if (p.rak) {
      for (var i = 0; i < p.rak; i++) {
        dots += '<span class="ms-dot' + (rakCount > i ? " ms-full" : "") + '"></span>';
      }
    }
    var done = p.rak && rakCount >= p.rak;
    return '<div class="ms-ov-top">' +
        '<span class="ms-ov-title">🕌 وضع المسجد</span>' +
        '<button type="button" class="ms-exit" id="msExit">✕ خروج</button>' +
      "</div>" +
      '<div class="ms-ov-prayers" role="group" aria-label="اختيار الصلاة">' +
        PRAYERS.map(function (x) {
          return '<button type="button" class="ms-chip' + (x.id === p.id ? " ms-on" : "") +
            '" data-ms-ov-prayer="' + x.id + '" aria-pressed="' + (x.id === p.id) + '">' +
            esc(x.ar) + "</button>";
        }).join("") +
      "</div>" +
      '<div class="ms-ov-prayer">صلاة ' + esc(p.ar) + "</div>" +
      '<div class="ms-ov-count" aria-live="polite" aria-label="عدد الركعات">' + rakCount + "</div>" +
      '<div class="ms-ov-word">' + esc(rakWord(rakCount)) + "</div>" +
      '<div class="ms-dots" aria-hidden="true">' + dots + "</div>" +
      '<div class="ms-ov-done" role="status">' +
        (done ? "✅ أتممت ركعات الفرض — تقبل الله منك" : "") + "</div>" +
      '<div class="ms-ov-controls">' +
        '<button type="button" class="ms-ov-btn" id="msMinus">− ركعة</button>' +
        '<button type="button" class="ms-ov-btn" id="msReset">↺ تصفير</button>' +
      "</div>" +
      '<div class="ms-ov-hint">اضغط في أي مكان من الشاشة لعدّ ركعة<br>' +
        "تذكّر: الهاتف على الصامت 🔕</div>" +
      '<div class="ms-wake" id="msWake">' +
        (wakeLock ? "☀️ الشاشة ستبقى مضيئة ما دمت في هذا الوضع"
                  : "الشاشة قد تنطفئ بحسب إعدادات جهازك") + "</div>";
  }

  function renderOverlay() {
    if (!overlay) return;
    overlay.innerHTML = overlayHtml();
    bindOverlay();
  }

  function bindOverlay() {
    /* أزرار التحكم لا تعدّ ركعة */
    overlay.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      b.addEventListener("click", function (e) { e.stopPropagation(); });
    });
    var exit = overlay.querySelector("#msExit");
    if (exit) exit.onclick = closeOverlay;
    overlay.querySelectorAll("[data-ms-ov-prayer]").forEach(function (b) {
      b.onclick = function () {
        mosque.prayer = b.getAttribute("data-ms-ov-prayer");
        rakCount = 0;
        saveMosque();
        buzz(12);
        renderOverlay();
        renderMosque();
      };
    });
    var minus = overlay.querySelector("#msMinus");
    if (minus) minus.onclick = function () {
      if (rakCount > 0) { rakCount--; buzz(10); renderOverlay(); }
    };
    var reset = overlay.querySelector("#msReset");
    if (reset) reset.onclick = function () {
      rakCount = 0;
      buzz(10);
      renderOverlay();
    };
  }

  function countRakah() {
    rakCount++;
    var p = prayerById(mosque.prayer);
    if (p.rak && rakCount === p.rak) buzz([35, 60, 35]);
    else buzz(15);
    renderOverlay();
  }

  function requestWakeLock() {
    if (!("wakeLock" in navigator) || !navigator.wakeLock) return;
    try {
      navigator.wakeLock.request("screen").then(function (lock) {
        wakeLock = lock;
        if (lock && lock.addEventListener) {
          lock.addEventListener("release", function () {
            if (wakeLock === lock) wakeLock = null;
          });
        }
        if (overlayOpen) renderOverlay();
        else releaseWakeLock();
      }).catch(function () { wakeLock = null; });
    } catch (e) { wakeLock = null; }
  }
  function releaseWakeLock() {
    if (wakeLock) {
      try { wakeLock.release(); } catch (e) {}
      wakeLock = null;
    }
  }
  function onVisibility() {
    if (overlayOpen && document.visibilityState === "visible" && !wakeLock) requestWakeLock();
  }
  function onKey(e) {
    if (!overlayOpen) return;
    if (e.key === "Escape") closeOverlay();
    else if (e.key === " " || e.key === "Enter") {
      if (document.activeElement && document.activeElement.tagName === "BUTTON") return;
      e.preventDefault();
      countRakah();
    }
  }

  function openOverlay() {
    if (overlayOpen) return;
    overlayOpen = true;
    rakCount = 0;
    overlay = document.createElement("div");
    overlay.className = "ms-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "وضع المسجد — عدّاد الركعات");
    overlay.setAttribute("dir", "rtl");
    overlay.setAttribute("lang", "ar");
    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";
    overlay.addEventListener("pointerdown", function (e) {
      if (e.target.closest && e.target.closest("button")) return;
      countRakah();
    });
    renderOverlay();
    requestWakeLock();
    /* ملء شاشة حقيقي حيث يدعمه المتصفح، وبلا إزعاج إن رفض */
    try {
      var el = document.documentElement;
      if (el.requestFullscreen && !document.fullscreenElement) {
        var pr = el.requestFullscreen();
        enteredFullscreen = true;
        if (pr && pr.catch) pr.catch(function () { enteredFullscreen = false; });
      }
    } catch (e) { enteredFullscreen = false; }
    var exit = overlay.querySelector("#msExit");
    if (exit) exit.focus({ preventScroll: true });
  }

  function closeOverlay() {
    if (!overlayOpen) return;
    overlayOpen = false;
    releaseWakeLock();
    document.body.style.overflow = "";
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
    if (enteredFullscreen && document.fullscreenElement && document.exitFullscreen) {
      try {
        var pr = document.exitFullscreen();
        if (pr && pr.catch) pr.catch(function () {});
      } catch (e) {}
    }
    enteredFullscreen = false;
    renderMosque();
  }

  /* ================= 7) إهداء صدقة جارية ================= */
  function dedicationText(d) {
    if (d.type === "khatma") {
      return "أُهدي ثواب ختمةٍ من القرآن الكريم إلى";
    }
    return "أُهدي هذا الدعاء صدقةً جاريةً إلى";
  }
  function shareText(d) {
    var dua = duaById(d.dua);
    return "🌿 " + dedicationText(d) + " " + d.name + " — " + d.occasion + "\n" +
      "«" + dua.ar + "»\nالمصدر: " + dua.src + "\n— أَثَر | ATHAR";
  }
  function fmtDate(iso) {
    try {
      return new Intl.DateTimeFormat("ar", { dateStyle: "medium" }).format(new Date(iso));
    } catch (e) { return ""; }
  }

  function renderSadaqah() {
    if (!sadaqahSection) return;
    var list = dedications.length ? dedications.map(function (d) {
      var pct = Math.round(d.pages * 100 / KHATMA_PAGES);
      var complete = d.type === "khatma" && d.pages >= KHATMA_PAGES;
      return '<article class="ms-ded">' +
        '<div class="ms-ded-head"><span class="ms-ded-name">' + esc(d.name) + "</span>" +
          '<span class="ms-ded-meta">' + (d.type === "khatma" ? "📖 ختمة مُهداة" : "🤲 دعاء مُهدى") +
          " · " + esc(fmtDate(d.createdAt)) + "</span></div>" +
        '<p class="ms-ded-occ">' + esc(d.occasion) +
          (d.from ? " · من: " + esc(d.from) : "") + "</p>" +
        (d.type === "khatma"
          ? '<div class="ms-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>' +
            '<div class="ms-prog-line"><span>' +
              (complete ? '<span class="ms-complete">✅ ختمة مكتملة — تقبل الله</span>'
                        : "قرأتَ " + d.pages + " من " + KHATMA_PAGES + " صفحة") +
            "</span><strong>" + pct + "٪</strong></div>" +
            '<div class="ms-prog-btns">' +
              '<button type="button" class="ms-small" data-ms-add="' + d.id + ':1">+ صفحة</button>' +
              '<button type="button" class="ms-small" data-ms-add="' + d.id + ':5">+٥ صفحات</button>' +
              '<button type="button" class="ms-small" data-ms-add="' + d.id + ':10">+١٠ صفحات</button>' +
              '<button type="button" class="ms-small" data-ms-add="' + d.id + ':20">+٢٠ صفحة</button>' +
              '<input class="ms-pages-in" type="number" min="0" max="' + KHATMA_PAGES +
                '" value="' + d.pages + '" data-ms-pages="' + d.id +
                '" aria-label="عدد الصفحات المقروءة من ' + KHATMA_PAGES + '">' +
            "</div>"
          : "") +
        '<div class="ms-prog-btns">' +
          '<button type="button" class="ms-small" data-ms-card="' + d.id + '">🖼️ عرض البطاقة</button>' +
          '<button type="button" class="ms-small ms-danger" data-ms-del="' + d.id + '">حذف</button>' +
        "</div></article>";
    }).join("")
    : '<div class="ms-empty">لا إهداءات محفوظة بعد.<br>املأ النموذج بالأعلى واحفظ أول إهداء لمن تحب 🌿</div>';

    sadaqahSection.innerHTML =
      "<h2>🌿 إهداء صدقة جارية</h2>" +
      '<p class="sub">أهدِ ختمة قرآن أو دعاءً موثقًا لشخص تحبه — حيًّا كان أو متوفًّى — ' +
        "واصنع بطاقة فاخرة تشاركها، وتابع صفحات الختمة حتى تكتمل. كل شيء يُحفظ على جهازك فقط.</p>" +
      '<div class="ms-hero"><div class="ms-ic" aria-hidden="true">🌿</div>' +
        "<h3>أثرٌ يبقى لمن تحب</h3>" +
        "<p>اكتب الاسم والمناسبة، واختر دعاءً بمصدره، وستتولد البطاقة أمامك مباشرة.</p></div>" +
      '<div class="ms-card"><h3>✍️ بيانات الإهداء</h3>' +
        '<div class="ms-field"><label for="msName">اسم المُهدى إليه *</label>' +
          '<input type="text" id="msName" maxlength="80" placeholder="مثال: والدي رحمه الله" value="' +
          esc(form.name) + '"></div>' +
        '<div class="ms-field"><label for="msOccasion">المناسبة</label>' +
          '<select id="msOccasion">' + OCCASIONS.map(function (o) {
            return '<option value="' + esc(o) + '"' + (o === form.occasion ? " selected" : "") +
              ">" + esc(o) + "</option>";
          }).join("") + "</select></div>" +
        '<div class="ms-field"><label>نوع الإهداء</label>' +
          '<div class="ms-chips" role="group" aria-label="نوع الإهداء">' +
            '<button type="button" class="ms-chip' + (form.type === "khatma" ? " ms-on" : "") +
              '" data-ms-type="khatma" aria-pressed="' + (form.type === "khatma") + '">📖 ختمة قرآن</button>' +
            '<button type="button" class="ms-chip' + (form.type === "dua" ? " ms-on" : "") +
              '" data-ms-type="dua" aria-pressed="' + (form.type === "dua") + '">🤲 دعاء</button>' +
          "</div></div>" +
        '<div class="ms-field"><label>الدعاء على البطاقة (بمصدره)</label>' +
          DUAS.map(function (d) {
            return '<button type="button" class="ms-dua-opt' + (d.id === form.dua ? " ms-on" : "") +
              '" data-ms-dua="' + d.id + '" aria-pressed="' + (d.id === form.dua) + '">' +
              '<span class="ms-dua-text">' + esc(d.ar) + "</span>" +
              '<span class="ms-dua-src">المصدر: ' + esc(d.src) + "</span></button>";
          }).join("") + "</div>" +
        '<div class="ms-field"><label for="msFrom">من المُهدي (اختياري)</label>' +
          '<input type="text" id="msFrom" maxlength="80" placeholder="اسمك أو: أبناؤك" value="' +
          esc(form.from) + '"></div>' +
        '<div class="ms-field"><label for="msNote">عبارة إضافية على البطاقة (اختياري)</label>' +
          '<input type="text" id="msNote" maxlength="140" placeholder="مثال: لن ننساك من دعائنا" value="' +
          esc(form.note) + '"></div>' +
      "</div>" +
      '<div class="ms-card"><h3>🖼️ بطاقة الإهداء</h3>' +
        '<p class="ms-sub">بطاقة عمودية 1080×1350 بالزمردي والذهبي، جاهزة للمشاركة أو الحفظ صورةً.</p>' +
        '<div class="ms-preview"><canvas id="msCanvas" width="1080" height="1350" ' +
          'aria-label="معاينة بطاقة الإهداء"></canvas></div>' +
        '<div class="ms-actions">' +
          '<button type="button" class="ms-btn ms-gold" id="msShare">↗ مشاركة البطاقة</button>' +
          '<button type="button" class="ms-btn ms-emerald" id="msDownload">⬇ حفظ PNG</button>' +
          '<button type="button" class="ms-btn" id="msSave">🌿 حفظ الإهداء في قائمتي</button>' +
        "</div>" +
        '<p class="ms-msg" id="msMsg" role="status"></p>' +
      "</div>" +
      '<div class="ms-card"><h3>📿 إهداءاتي</h3>' +
        '<p class="ms-sub">محفوظة على هذا الجهاز فقط. للختمة: حدّث الصفحات المقروءة من ' +
          KHATMA_PAGES + " صفحة (مصحف المدينة) كلما قرأت.</p>" + list + "</div>";

    bindSadaqah();
    drawCard();
  }

  function readForm() {
    var name = sadaqahSection.querySelector("#msName");
    var occ = sadaqahSection.querySelector("#msOccasion");
    var from = sadaqahSection.querySelector("#msFrom");
    var note = sadaqahSection.querySelector("#msNote");
    if (name) form.name = name.value.trim().slice(0, 80);
    if (occ) form.occasion = occ.value;
    if (from) form.from = from.value.trim().slice(0, 80);
    if (note) form.note = note.value.trim().slice(0, 140);
    return form;
  }
  function currentDedication() {
    readForm();
    return { name: form.name, occasion: form.occasion, type: form.type,
             dua: form.dua, from: form.from, note: form.note };
  }
  function showMsg(text, isErr) {
    var m = sadaqahSection && sadaqahSection.querySelector("#msMsg");
    if (!m) return;
    m.textContent = text;
    m.className = "ms-msg" + (isErr ? " ms-err" : "");
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { if (m.isConnected) m.textContent = ""; }, 4500);
  }
  function requireName() {
    readForm();
    if (form.name) return true;
    showMsg("اكتب اسم المُهدى إليه أولًا 🌿", true);
    var name = sadaqahSection.querySelector("#msName");
    if (name) { name.focus(); name.scrollIntoView({ behavior: "smooth", block: "center" }); }
    return false;
  }

  function bindSadaqah() {
    ["#msName", "#msFrom", "#msNote"].forEach(function (sel) {
      var el = sadaqahSection.querySelector(sel);
      if (el) el.addEventListener("input", function () { readForm(); drawCard(); });
    });
    var occ = sadaqahSection.querySelector("#msOccasion");
    if (occ) occ.onchange = function () { readForm(); drawCard(); };
    sadaqahSection.querySelectorAll("[data-ms-type]").forEach(function (b) {
      b.onclick = function () {
        readForm();
        form.type = b.getAttribute("data-ms-type");
        renderSadaqah();
      };
    });
    sadaqahSection.querySelectorAll("[data-ms-dua]").forEach(function (b) {
      b.onclick = function () {
        readForm();
        form.dua = b.getAttribute("data-ms-dua");
        renderSadaqah();
      };
    });
    var share = sadaqahSection.querySelector("#msShare");
    if (share) share.onclick = function () { if (requireName()) shareCard(currentDedication()); };
    var dl = sadaqahSection.querySelector("#msDownload");
    if (dl) dl.onclick = function () { if (requireName()) downloadCard(currentDedication()); };
    var save = sadaqahSection.querySelector("#msSave");
    if (save) save.onclick = function () {
      if (!requireName()) return;
      var d = currentDedication();
      d.id = String(Date.now()) + "-" + Math.floor(Math.random() * 1e6);
      d.pages = 0;
      d.createdAt = new Date().toISOString();
      dedications.unshift(d);
      saveSadaqah();
      renderSadaqah();
      showMsg("حُفظ الإهداء في قائمتك 🌿 تقبل الله منك");
      buzz(20);
    };
    sadaqahSection.querySelectorAll("[data-ms-add]").forEach(function (b) {
      b.onclick = function () {
        var parts = b.getAttribute("data-ms-add").split(":");
        var d = dedications.filter(function (x) { return x.id === parts[0]; })[0];
        if (!d) return;
        var before = d.pages;
        d.pages = clampInt(d.pages + (parseInt(parts[1], 10) || 0), 0, KHATMA_PAGES);
        saveSadaqah();
        if (d.pages >= KHATMA_PAGES && before < KHATMA_PAGES) buzz([35, 60, 35]);
        else buzz(12);
        renderSadaqah();
      };
    });
    sadaqahSection.querySelectorAll("[data-ms-pages]").forEach(function (inp) {
      inp.onchange = function () {
        var d = dedications.filter(function (x) {
          return x.id === inp.getAttribute("data-ms-pages");
        })[0];
        if (!d) return;
        d.pages = clampInt(inp.value, 0, KHATMA_PAGES);
        saveSadaqah();
        renderSadaqah();
      };
    });
    sadaqahSection.querySelectorAll("[data-ms-card]").forEach(function (b) {
      b.onclick = function () {
        var d = dedications.filter(function (x) {
          return x.id === b.getAttribute("data-ms-card");
        })[0];
        if (!d) return;
        form = { name: d.name, occasion: OCCASIONS.indexOf(d.occasion) >= 0 ? d.occasion : OCCASIONS[0],
                 type: d.type, dua: d.dua, from: d.from || "", note: d.note || "" };
        renderSadaqah();
        var cv = sadaqahSection.querySelector("#msCanvas");
        if (cv) cv.scrollIntoView({ behavior: "smooth", block: "center" });
      };
    });
    sadaqahSection.querySelectorAll("[data-ms-del]").forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute("data-ms-del");
        var d = dedications.filter(function (x) { return x.id === id; })[0];
        if (!d) return;
        if (!window.confirm("حذف إهداء «" + d.name + "» من قائمتك؟")) return;
        dedications = dedications.filter(function (x) { return x.id !== id; });
        saveSadaqah();
        renderSadaqah();
      };
    });
  }

  /* ---------------- بطاقة Canvas 1080×1350 ---------------- */
  function wrapLines(ctx, text, maxWidth) {
    var words = String(text).split(/\s+/).filter(Boolean);
    var lines = [], line = "";
    words.forEach(function (w) {
      var trial = line ? line + " " + w : w;
      if (ctx.measureText(trial).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else line = trial;
    });
    if (line) lines.push(line);
    return lines;
  }
  function star8(ctx, cx, cy, r, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    [0, Math.PI / 4].forEach(function (rot) {
      ctx.beginPath();
      for (var i = 0; i < 4; i++) {
        var a = rot + i * Math.PI / 2 + Math.PI / 4;
        var x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  function corner(ctx, x, y, sx, sy) {
    ctx.save();
    ctx.strokeStyle = "#E3C26A";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + sx * 92, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + sy * 92);
    ctx.stroke();
    ctx.fillStyle = "#E3C26A";
    ctx.beginPath();
    ctx.moveTo(x + sx * 26, y + sy * 8);
    ctx.lineTo(x + sx * 40, y + sy * 22);
    ctx.lineTo(x + sx * 26, y + sy * 36);
    ctx.lineTo(x + sx * 12, y + sy * 22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCard() {
    cardCanvas = sadaqahSection ? sadaqahSection.querySelector("#msCanvas") : null;
    if (!cardCanvas) return;
    var d = currentDedication();
    var dua = duaById(d.dua);
    var W = 1080, H = 1350;
    var ctx = cardCanvas.getContext("2d");
    if (!ctx) return;
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    /* خلفية كحلية بهوية التطبيق + توهج ذهبي علوي */
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#1D3565");
    bg.addColorStop(0.55, "#14264C");
    bg.addColorStop(1, "#0B1730");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    var glow = ctx.createRadialGradient(W / 2, 190, 40, W / 2, 190, 640);
    glow.addColorStop(0, "rgba(227,194,106,0.34)");
    glow.addColorStop(1, "rgba(227,194,106,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    /* نجوم ثمانية خافتة */
    [[150, 240], [930, 240], [150, 1110], [930, 1110], [540, 150]].forEach(function (pt) {
      star8(ctx, pt[0], pt[1], 44, "rgba(227,194,106,0.30)");
    });

    /* إطار ذهبي مزدوج + زوايا */
    ctx.strokeStyle = "#C9972B";
    ctx.lineWidth = 5;
    ctx.strokeRect(46, 46, W - 92, H - 92);
    ctx.strokeStyle = "rgba(242,212,146,0.65)";
    ctx.lineWidth = 2;
    ctx.strokeRect(66, 66, W - 132, H - 132);
    corner(ctx, 46, 46, 1, 1);
    corner(ctx, W - 46, 46, -1, 1);
    corner(ctx, 46, H - 46, 1, -1);
    corner(ctx, W - 46, H - 46, -1, -1);

    /* قوس محراب حول الاسم */
    ctx.save();
    ctx.strokeStyle = "rgba(227,194,106,0.8)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(190, 700);
    ctx.lineTo(190, 470);
    ctx.quadraticCurveTo(190, 300, W / 2, 252);
    ctx.quadraticCurveTo(W - 190, 300, W - 190, 470);
    ctx.lineTo(W - 190, 700);
    ctx.stroke();
    ctx.restore();
    star8(ctx, W / 2, 252, 30, "#E3C26A");

    /* العنوان */
    ctx.fillStyle = "#F2D492";
    ctx.font = "700 58px Amiri, serif";
    ctx.fillText(d.type === "khatma" ? "إهداء ختمة" : "صدقة جارية", W / 2, 168);
    ctx.fillStyle = "rgba(247,238,216,0.85)";
    ctx.font = "400 33px Amiri, serif";
    ctx.fillText("بسم الله الرحمن الرحيم", W / 2, 330);

    /* نص الإهداء + الاسم + المناسبة */
    ctx.fillStyle = "#F7EED8";
    ctx.font = "400 40px Amiri, serif";
    var intro = wrapLines(ctx, dedicationText(d), 640);
    intro.forEach(function (line, i) { ctx.fillText(line, W / 2, 412 + i * 56); });

    var name = d.name || "… اسم من تحب …";
    var nameSize = 84;
    ctx.font = "700 " + nameSize + "px Amiri, serif";
    while (ctx.measureText(name).width > 660 && nameSize > 40) {
      nameSize -= 6;
      ctx.font = "700 " + nameSize + "px Amiri, serif";
    }
    ctx.fillStyle = "#F2D492";
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 5;
    ctx.fillText(name, W / 2, 548);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    ctx.fillStyle = "rgba(247,238,216,0.92)";
    ctx.font = "700 38px Amiri, serif";
    ctx.fillText(d.occasion, W / 2, 638);

    /* فاصل ذهبي */
    ctx.strokeStyle = "rgba(227,194,106,0.75)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(300, 742);
    ctx.lineTo(492, 742);
    ctx.moveTo(588, 742);
    ctx.lineTo(780, 742);
    ctx.stroke();
    star8(ctx, W / 2, 742, 24, "#E3C26A");

    /* لوحة الدعاء الكريمية */
    var panelY = 786, panelH = 300;
    ctx.fillStyle = "rgba(255,249,234,0.97)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(130, panelY, W - 260, panelH, 34);
    else ctx.rect(130, panelY, W - 260, panelH);
    ctx.fill();
    ctx.strokeStyle = "#C9972B";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#14264C";
    ctx.font = "700 46px Amiri, serif";
    var duaLines = wrapLines(ctx, dua.ar, W - 380);
    var lineH = duaLines.length > 3 ? 66 : 78;
    var duaStartY = panelY + panelH / 2 - ((duaLines.length - 1) * lineH) / 2 - 16;
    duaLines.forEach(function (line, i) {
      ctx.fillText(line, W / 2, duaStartY + i * lineH);
    });
    ctx.fillStyle = "rgba(122,90,18,0.95)";
    ctx.font = "400 29px Tajawal, system-ui, sans-serif";
    ctx.fillText("المصدر: " + dua.src, W / 2, panelY + panelH - 42);

    /* عبارة إضافية + المُهدي + التذييل */
    var y = 1136;
    if (d.note) {
      ctx.fillStyle = "#F7EED8";
      ctx.font = "italic 400 36px Amiri, serif";
      /* سطر واحد إن وُجد المُهدي حتى لا يزاحم التذييل */
      var noteLines = wrapLines(ctx, d.note, 800).slice(0, d.from ? 1 : 2);
      noteLines.forEach(function (line) { ctx.fillText(line, W / 2, y); y += 48; });
    }
    if (d.from) {
      ctx.fillStyle = "rgba(242,212,146,0.95)";
      ctx.font = "700 34px Amiri, serif";
      ctx.fillText("من: " + d.from, W / 2, Math.max(y, 1164));
    }
    ctx.fillStyle = "rgba(247,238,216,0.72)";
    ctx.font = "400 28px Tajawal, system-ui, sans-serif";
    ctx.fillText("أَثَر | ATHAR — أثرٌ يبقى", W / 2, H - 104);
  }

  function cardBlob(cb) {
    drawCard();
    if (!cardCanvas || !cardCanvas.toBlob) { cb(null); return; }
    cardCanvas.toBlob(function (blob) { cb(blob); }, "image/png");
  }
  function downloadBlob(blob, d) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "athar-sadaqah-" + (d.name || "dedication").replace(/[\\/:*?"<>|]+/g, "-") + ".png";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 4000);
  }
  function downloadCard(d) {
    cardBlob(function (blob) {
      if (!blob) { showMsg("تعذّر إنشاء الصورة على هذا المتصفح", true); return; }
      downloadBlob(blob, d);
      showMsg("حُفظت البطاقة صورةً PNG 🖼️");
    });
  }
  function shareCard(d) {
    cardBlob(function (blob) {
      if (!blob) { showMsg("تعذّر إنشاء الصورة على هذا المتصفح", true); return; }
      var file = null;
      try { file = new File([blob], "athar-sadaqah.png", { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: "إهداء صدقة جارية — أَثَر", text: shareText(d) })
          .then(function () { showMsg("تمت المشاركة 🌿 تقبل الله منك"); })
          .catch(function (err) {
            if (err && err.name === "AbortError") return;
            downloadBlob(blob, d);
            showMsg("حُفظت البطاقة بدل المشاركة 🖼️");
          });
      } else if (navigator.share) {
        navigator.share({ title: "إهداء صدقة جارية — أَثَر", text: shareText(d) })
          .then(function () { downloadBlob(blob, d); })
          .catch(function () {});
      } else {
        downloadBlob(blob, d);
        showMsg("المشاركة غير مدعومة هنا — حُفظت البطاقة صورةً 🖼️");
      }
    });
  }

  /* ---------------- التوجيه ----------------
     راوتر app.js لا يعرف mosque/sadaqah فيعود إلى home؛ لذلك نعيد
     فرض صفحتينا بعد دورة الحدث (setTimeout 0) مهما كان ترتيب
     تحميل السكربتات، ونخفيهما عند أي هاش آخر. */
  function parseHash() {
    var m = (location.hash || "").match(/^#\/(mosque|sadaqah)\/?$/);
    return m ? m[1] : null;
  }
  function applyRoute(scroll) {
    if (!mosqueSection || !sadaqahSection) return;
    var page = parseHash();
    if (!page) {
      mosqueSection.classList.remove("active");
      sadaqahSection.classList.remove("active");
      if (overlayOpen) closeOverlay();
      return;
    }
    var target = page === "mosque" ? mosqueSection : sadaqahSection;
    document.querySelectorAll("[data-page]").forEach(function (el) {
      el.classList.toggle("active", el === target);
    });
    document.querySelectorAll("[data-page-link]").forEach(function (a) {
      var on = a.getAttribute("data-page-link") === "worship";
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.title = (page === "mosque" ? "وضع المسجد" : "إهداء صدقة جارية") + " · أَثَر";
    if (page === "mosque") renderMosque();
    else renderSadaqah();
    renderTiles();
    if (scroll) window.scrollTo(0, 0);
  }
  function onHash() {
    setTimeout(function () { applyRoute(true); }, 0);
  }

  function makeSection(id, page) {
    var s = document.createElement("section");
    s.className = "section page ms-page";
    s.id = id;
    s.setAttribute("data-page", page);
    s.setAttribute("dir", "rtl");
    s.setAttribute("lang", "ar");
    return s;
  }

  function init() {
    var main = document.querySelector("main");
    if (!main) return;
    injectStyle();
    loadAll();
    mosqueSection = makeSection("mosqueMode", "mosque");
    sadaqahSection = makeSection("sadaqahDedication", "sadaqah");
    main.appendChild(mosqueSection);
    main.appendChild(sadaqahSection);
    renderMosque();
    renderSadaqah();
    renderTiles();
    window.addEventListener("hashchange", onHash);
    document.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    /* إعادة رسم البطاقة بعد تحميل خط Amiri حتى لا تخرج بخط بديل */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { drawCard(); }).catch(function () {});
    }
    /* دخول مباشر على #/mosque أو #/sadaqah قبل/بعد إقلاع app.js،
       وبطاقتا المركز إن بُني مركز العبادة بعدنا */
    setTimeout(function () { applyRoute(false); renderTiles(); }, 0);
    setTimeout(function () { applyRoute(false); renderTiles(); }, 350);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
