/* ATHAR — internal books reader (books-reader.js)
   Self-contained module: injects <section data-page="book-reader">
   into <main>, routed by #/book/<id> (and #/book as an index).
   Decision 2026-12-19: everything inside the app; the external
   source is only a small optional side button. Chapters are our
   own summaries/guides built from window.ATHAR_DATA.books fields
   (why/who/picks/plan/question) plus excerpts ONLY from text
   already inside the app (window.ATHAR_DATA.library articles).
   No modern-edition text is copied or fetched; full classical
   text packs are planned from open sources (OpenITI, CC BY-NC-SA)
   with attribution. Paid Noor books get internal preview chapters
   from the summaries + a small secondary Ko-fi purchase button.
   Language from localStorage "athar-lang" (ar default, en).
   Exposes window.ATHAR_BOOKS.open(id) -> location.hash.
   Integration: add <script defer src="books-reader.js"></script>
   after data.js (anywhere after app.js works; routing re-asserts
   itself after app.js, like adhkar-plus.js). */
(function () {
  "use strict";

  /* ---------------- i18n ---------------- */
  var UI = {
    ar: {
      reader: "قارئ الكتب", indexTitle: "📚 كتب تُقرأ داخل أَثَر",
      indexSub: "كل كتاب له فصول داخلية: ملخصنا ودليل قراءة ومختارات من داخل التطبيق. المصدر الخارجي زر جانبي اختياري فقط.",
      back: "← المكتبة", allBooks: "كل الكتب", chapters: "فصول الكتاب",
      chapterOf: "الفصل {a} من {b}", prev: "→ السابق", next: "التالي ←",
      fontSmaller: "تصغير الخط", fontBigger: "تكبير الخط",
      bookmark: "علامة مرجعية", bookmarked: "محفوظة هنا 🔖",
      bookmarkGo: "اذهب إلى علامتك", progress: "تقدمك في الكتاب",
      continueRead: "تابع القراءة", startRead: "ابدأ القراءة",
      done: "أتممت فصول هذا الكتاب داخل أَثَر 🎉",
      notFound: "هذا الكتاب غير موجود في مكتبة أَثَر.",
      shelf: { hadith: "حديث", seerah: "سيرة وقصص", history: "تاريخ وتراجم", noor: "كتب نور الأولين" },
      free: "مجاني", paidPreview: "معاينة داخلية", price: "${n}",
      sourceBtn: "المصدر ↗", buyBtn: "شراء من Ko-fi ↗",
      sourceNote: "زر جانبي اختياري — القراءة هنا داخل أَثَر.",
      buyNote: "المعاينة كاملة هنا؛ الشراء اختياري لدعم نور الأولين والحصول على الكتاب الكامل.",
      summaryKicker: "ملخص ودليل قراءة من أَثَر — ليس نص الكتاب",
      previewKicker: "معاينة داخلية من ملخصات أَثَر — ليست نص الكتاب الكامل",
      excerptKicker: "نص موجود أصلًا داخل أَثَر",
      introT: "عن الكتاب: لماذا تقرأه ولمن؟",
      whyH: "لماذا هذا الكتاب؟", whoH: "لمن يناسب؟",
      pickT: "من مختاراتنا: {pick}",
      pickBody1: "«{pick}» من أبواب «{title}» التي نرشّحها للبدء، لأنها تلخّص روح الكتاب وتفتح بابه للقارئ الجديد.",
      pickBody2: "اقرأ هذا الباب على مهل، وتوقّف عند كل معنى يمسّ يومك. دوّن فائدة واحدة تطبّقها اليوم، فالعلم الذي لا يتحوّل إلى عمل يبقى حبرًا على ورق.",
      pickBody3: "تذكّر وأنت تقرأ: {why}",
      planT: "خطة قراءة عملية", planBody: "هذه خطتنا المقترحة لإتمام «{title}» دون ملل أو انقطاع:",
      excerptT: "مقتطفات من داخل أَثَر",
      excerptIntro: "نصوص موجودة أصلًا في مكتبة أَثَر وذات صلة بهذا الكتاب، بمصدرها:",
      source: "المصدر",
      questionT: "سؤال التأمل", questionBody: "بعد قراءتك، توقّف مع هذا السؤال واكتب جوابك بصدق:",
      answerPh: "اكتب تأملك هنا… يُحفظ على جهازك فقط",
      answerSaved: "يُحفظ تلقائيًا على هذا الجهاز",
      insideT: "تابع داخل أَثَر",
      insideBody: "محتوى هذا الكتاب موجود أصلًا داخل التطبيق — افتحه مباشرة:",
      openitiT: "النص الكلاسيكي الكامل",
      openitiBody: "ما تقرأه هنا ملخصنا ودليلنا، لا نص طبعة حديثة. حزم النص الكامل للكتب التراثية ستأتي من مصادر مفتوحة الترخيص (OpenITI برخصة CC BY-NC-SA) كحزم قابلة للتنزيل داخل التطبيق، مع إظهار نسبة المصدر وترخيصه. لا ننسخ طبعات حديثة ولا ننشر نصًا بلا ترخيص واضح.",
      paidFullT: "الكتاب الكامل",
      paidFullBody: "هذه معاينة داخلية من ملخصاتنا. الكتاب الكامل بفصوله الموثقة ودروسه العملية وأسئلة العائلة متاح من نور الأولين، وشراؤه اختياري تمامًا.",
      routes: {
        hadith: "📜 الأحاديث داخل أَثَر — الأربعون والصحيحان بمصدرها",
        "adhkar-plus": "📿 الأذكار والأدعية داخل أَثَر — بعدّاد ومصدر",
        adhkar: "🌅 أذكار الصباح والمساء بعدّاد",
        stories: "📖 قصص الأنبياء والصحابة داخل أَثَر",
        library: "📚 مكتبة أَثَر — مقالات وكتب أخرى"
      }
    },
    en: {
      reader: "Book Reader", indexTitle: "📚 Books read inside Athar",
      indexSub: "Every book has internal chapters: our summary, a reading guide and selections from inside the app. The external source is only an optional side button.",
      back: "← Library", allBooks: "All books", chapters: "Book chapters",
      chapterOf: "Chapter {a} of {b}", prev: "← Previous", next: "Next →",
      fontSmaller: "Smaller text", fontBigger: "Larger text",
      bookmark: "Bookmark", bookmarked: "Bookmarked here 🔖",
      bookmarkGo: "Go to your bookmark", progress: "Your progress in this book",
      continueRead: "Continue reading", startRead: "Start reading",
      done: "You finished this book's chapters inside Athar 🎉",
      notFound: "This book is not in the Athar library.",
      shelf: { hadith: "Hadith", seerah: "Seerah & Stories", history: "History & Biographies", noor: "Noor al-Awwaleen books" },
      free: "Free", paidPreview: "Internal preview", price: "${n}",
      sourceBtn: "Source ↗", buyBtn: "Buy on Ko-fi ↗",
      sourceNote: "An optional side button — reading happens here inside Athar.",
      buyNote: "The preview is complete here; buying is optional, to support Noor al-Awwaleen and get the full book.",
      summaryKicker: "Summary & reading guide by Athar — not the book's text",
      previewKicker: "Internal preview from Athar summaries — not the full book text",
      excerptKicker: "Text already inside Athar",
      introT: "About the book: why read it, and for whom?",
      whyH: "Why this book?", whoH: "Who is it for?",
      pickT: "From our selections: {pick}",
      pickBody1: "\"{pick}\" is one of the chapters of \"{title}\" we recommend starting with, because it captures the book's spirit and opens its door to a new reader.",
      pickBody2: "Read this chapter slowly, pausing at every meaning that touches your day. Write down one benefit to act on today — knowledge that never becomes action stays ink on paper.",
      pickBody3: "Keep in mind as you read: {why}",
      planT: "A practical reading plan", planBody: "Our suggested plan to finish \"{title}\" without boredom or long breaks:",
      excerptT: "Excerpts from inside Athar",
      excerptIntro: "Texts already in the Athar library related to this book, with their sources:",
      source: "Source",
      questionT: "Reflection question", questionBody: "After reading, pause with this question and answer it honestly:",
      answerPh: "Write your reflection here… saved on your device only",
      answerSaved: "Saved automatically on this device",
      insideT: "Continue inside Athar",
      insideBody: "This book's content already lives inside the app — open it directly:",
      openitiT: "The full classical text",
      openitiBody: "What you read here is our summary and guide, not a modern edition's text. Full-text packs for classical books will come from open-licensed sources (OpenITI, CC BY-NC-SA) as downloadable in-app packs, with source attribution and licence shown. We do not copy modern editions or publish text without a clear licence.",
      paidFullT: "The full book",
      paidFullBody: "This is an internal preview from our summaries. The full book, with sourced chapters, practical lessons and family questions, is available from Noor al-Awwaleen — buying it is entirely optional.",
      routes: {
        hadith: "📜 Hadith inside Athar — the Forty and the two Sahihs, sourced",
        "adhkar-plus": "📿 Adhkar & duas inside Athar — with counter and source",
        adhkar: "🌅 Morning & evening adhkar with counter",
        stories: "📖 Stories of the Prophets & Companions inside Athar",
        library: "📚 Athar library — articles and more books"
      }
    }
  };

  /* Deep internal links: content that already lives in the app. */
  var INSIDE = {
    "arbain": ["hadith"], "bukhari": ["hadith"], "muslim": ["hadith"],
    "riyad": ["hadith"], "shamail": ["hadith"],
    "adhkar": ["adhkar-plus", "adhkar"],
    "qasas": ["stories", "library"], "sira-ibn-hisham": ["stories", "library"],
    "siyar": ["stories", "library"], "bidaya": ["stories", "library"],
    "salman-book": ["stories", "library"], "bilal-book": ["stories", "library"],
    "suhayb-book": ["stories", "library"], "three-sahaba-bundle": ["stories", "library"]
  };

  /* Excerpt matching: ONLY window.ATHAR_DATA.library articles,
     matched by keyword in title/category/source (never invented). */
  var EXCERPT_KEYS = {
    "bukhari": ["البخاري", "bukhari"],
    "muslim": ["مسلم", "muslim"],
    "sira-ibn-hisham": ["الهجرة", "بدر", "ابن هشام", "hijrah", "badr", "ibn hisham"],
    "siyar": ["سلمان", "بلال", "salman", "bilal"],
    "bidaya": ["الحضارة", "أحداث كبرى", "الخوارزمي", "بدر", "civilization", "major events", "khwarizmi", "badr"],
    "salman-book": ["سلمان", "salman"],
    "bilal-book": ["بلال", "bilal"],
    "three-sahaba-bundle": ["سلمان", "بلال", "salman", "bilal"]
  };

  var FONT_STEPS = [16, 17, 18, 20, 22, 24];
  var KEY = "athar-book-reader-v1";

  /* ---------------- helpers ---------------- */
  function lang() {
    try { return localStorage.getItem("athar-lang") === "en" ? "en" : "ar"; }
    catch (e) { return "ar"; }
  }
  function t(k) { return UI[lang()][k] || k; }
  function fill(s, map) {
    return String(s).replace(/\{(\w+)\}/g, function (m, k) {
      return map[k] != null ? map[k] : m;
    });
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) {
    return (typeof u === "string" && /^https?:\/\//i.test(u)) ? u : "";
  }
  function data() {
    if (lang() === "en" && window.ATHAR_DATA_EN) return window.ATHAR_DATA_EN;
    return window.ATHAR_DATA || {};
  }
  function books() {
    var list = (data().books || []).slice();
    /* Backfill structural fields from the Arabic data if the
       English entry ever lacks them (url/paid/price/shelf). */
    var ar = (window.ATHAR_DATA && window.ATHAR_DATA.books) || [];
    list.forEach(function (b) {
      var a = ar.filter(function (x) { return x.id === b.id; })[0];
      if (!a) return;
      ["url", "paid", "price", "shelf"].forEach(function (f) {
        if (b[f] == null && a[f] != null) b[f] = a[f];
      });
    });
    return list;
  }
  function bookById(id) {
    return books().filter(function (b) { return b.id === id; })[0] || null;
  }
  function excerptsFor(b) {
    var keys = EXCERPT_KEYS[b.id];
    if (!keys) return [];
    return (data().library || []).filter(function (a) {
      var hay = ((a.title || "") + " " + (a.cat || "") + " " + (a.source || "")).toLowerCase();
      return keys.some(function (k) { return hay.indexOf(k.toLowerCase()) >= 0; });
    });
  }

  /* ---------------- chapters (our summaries) ---------------- */
  function chaptersFor(b) {
    var kicker = b.paid ? t("previewKicker") : t("summaryKicker");
    var chs = [];
    chs.push({
      id: "intro", title: t("introT"), kicker: kicker,
      blocks: [
        { h: t("whyH") }, { p: b.why || "" },
        { h: t("whoH") }, { p: b.who || "" }
      ]
    });
    String(b.picks || "").split(/[،,]/).map(function (s) { return s.trim(); })
      .filter(Boolean).forEach(function (pick, i) {
        chs.push({
          id: "pick-" + i, title: fill(t("pickT"), { pick: pick }), kicker: kicker,
          blocks: [
            { p: fill(t("pickBody1"), { pick: pick, title: b.title }) },
            { p: t("pickBody2") },
            { p: fill(t("pickBody3"), { why: b.why || "" }) }
          ]
        });
      });
    if (b.plan) chs.push({
      id: "plan", title: t("planT"), kicker: kicker,
      blocks: [{ p: fill(t("planBody"), { title: b.title }) }, { quote: b.plan }]
    });
    var ex = excerptsFor(b);
    if (ex.length) chs.push({
      id: "excerpts", title: t("excerptT"), kicker: t("excerptKicker"),
      blocks: [{ p: t("excerptIntro") }].concat(ex.map(function (a) {
        return { excerpt: a };
      }))
    });
    if (b.question) chs.push({
      id: "question", title: t("questionT"), kicker: kicker,
      blocks: [{ p: t("questionBody") }, { quote: b.question }, { answer: true }]
    });
    chs.push({
      id: "inside", title: t("insideT"), kicker: kicker,
      blocks: [{ p: t("insideBody") }, { inside: INSIDE[b.id] || ["library"] }]
    });
    chs.push(b.paid
      ? { id: "full", title: t("paidFullT"), kicker: kicker,
          blocks: [{ p: t("paidFullBody") }, { sideBtn: true }] }
      : { id: "full", title: t("openitiT"), kicker: kicker,
          blocks: [{ p: t("openitiBody") }, { sideBtn: true }] });
    return chs;
  }

  /* ---------------- state ---------------- */
  var state = null;
  function loadState() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { raw = null; }
    if (!raw || typeof raw !== "object") raw = {};
    state = {
      font: FONT_STEPS.indexOf(raw.font) >= 0 ? raw.font : 18,
      books: (raw.books && typeof raw.books === "object") ? raw.books : {}
    };
    return state;
  }
  function saveState() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function prog(id) {
    if (!state.books[id] || typeof state.books[id] !== "object") {
      state.books[id] = { chapter: 0, furthest: 0, bookmark: null, answer: "" };
    }
    return state.books[id];
  }

  /* ---------------- styles (br-, Design D white/navy/gold) ---------------- */
  var CSS = [
    ".br-page{max-width:880px}",
    ".br-cover{position:relative;overflow:hidden;border-radius:22px;padding:26px 22px 20px;color:#fff;background:linear-gradient(160deg,var(--d-navy,#14264C),var(--d-navy-deep,#0E1B38));box-shadow:var(--calm-shadow,0 12px 30px rgba(20,38,76,.18))}",
    ".br-cover:before{content:'';position:absolute;inset-inline-start:0;top:0;bottom:0;width:6px;background:linear-gradient(180deg,var(--d-gold,#A87C1F),#D9B45C)}",
    ".br-cover h2{font-family:Amiri,serif;font-size:clamp(28px,6vw,40px);line-height:1.35;margin:8px 0 2px;color:#fff}",
    ".br-author{margin:0;opacity:.85;font-size:16px}",
    ".br-badges{display:flex;flex-wrap:wrap;gap:7px}",
    ".br-badge{font-size:12.5px;font-weight:700;padding:3px 11px;border-radius:99px;border:1px solid rgba(217,180,92,.65);color:#F2D492;background:rgba(255,255,255,.06)}",
    ".br-badge.br-badge-solid{background:var(--d-gold-soft,#F7EFD8);color:var(--d-gold-text,#8A6414);border-color:transparent}",
    ".br-cover-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:18px}",
    ".br-btn{font-family:inherit;font-weight:800;font-size:15px;padding:10px 20px;border-radius:13px;border:1px solid transparent;background:linear-gradient(160deg,#E3C26A,var(--d-gold,#A87C1F));color:var(--d-navy-deep,#0E1B38);cursor:pointer;text-decoration:none;display:inline-block}",
    ".br-btn:hover{filter:brightness(1.05)}",
    ".br-side{display:inline-flex;flex-direction:column;gap:1px;margin-inline-start:auto;text-align:end}",
    ".br-side a{font-size:13px;font-weight:700;color:#F2D492;text-decoration:none;border:1px solid rgba(242,212,146,.45);border-radius:99px;padding:4px 13px;background:transparent}",
    ".br-side a:hover{background:rgba(242,212,146,.14)}",
    ".br-side small{font-size:11px;opacity:.7;max-width:230px}",
    ".br-bar{height:8px;border-radius:99px;background:rgba(255,255,255,.2);overflow:hidden;margin-top:16px}",
    ".br-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#D9B45C,#F2D492);transition:width .3s ease}",
    ".br-progress-note{font-size:13px;opacity:.85;margin:6px 0 0}",
    ".br-inside{display:grid;gap:9px;margin:16px 0 4px}",
    ".br-inside a{display:block;padding:13px 16px;border-radius:15px;border:1px solid var(--calm-line,#E2E7F0);background:var(--calm-card,#fff);color:var(--d-navy-deep,#0E1B38);font-weight:800;text-decoration:none;box-shadow:var(--calm-shadow,0 1px 3px rgba(20,38,76,.05))}",
    ".br-inside a:hover{border-color:var(--d-gold,#A87C1F);background:var(--d-navy-soft,#EEF1F7)}",
    ".br-toolbar{position:sticky;top:8px;z-index:5;display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:18px 0 6px;padding:9px 11px;border-radius:15px;border:1px solid var(--calm-line,#E2E7F0);background:var(--calm-card,#fff);box-shadow:var(--calm-shadow,0 1px 3px rgba(20,38,76,.05))}",
    ".br-tool{font-family:inherit;font-weight:700;font-size:14px;padding:7px 14px;border-radius:11px;border:1px solid var(--calm-line,#E2E7F0);background:var(--d-navy-soft,#EEF1F7);color:var(--d-navy,#14264C);cursor:pointer;text-decoration:none}",
    ".br-tool:hover{border-color:var(--d-gold,#A87C1F)}",
    ".br-tool[disabled]{opacity:.45;cursor:default}",
    ".br-tool.br-on{background:var(--d-gold-soft,#F7EFD8);color:var(--d-gold-text,#8A6414);border-color:var(--d-gold,#A87C1F)}",
    ".br-tool-meta{margin-inline-start:auto;font-size:13.5px;font-weight:700;color:var(--calm-muted,#52627A)}",
    ".br-toc{margin:14px 0 4px;padding:6px;border:1px solid var(--calm-line,#E2E7F0);border-radius:17px;background:var(--calm-card,#fff)}",
    ".br-toc h3{font-family:Amiri,serif;font-size:20px;margin:8px 12px 4px;color:var(--d-navy-deep,#0E1B38)}",
    ".br-toc button{display:flex;align-items:center;gap:10px;width:100%;text-align:start;font-family:inherit;font-size:15.5px;font-weight:600;padding:10px 12px;border:0;border-radius:12px;background:transparent;color:var(--calm-ink,#17233B);cursor:pointer}",
    ".br-toc button:hover{background:var(--d-navy-soft,#EEF1F7)}",
    ".br-toc button.br-cur{background:var(--d-navy-soft,#EEF1F7);color:var(--d-navy-deep,#0E1B38);font-weight:800;box-shadow:inset 0 0 0 1px var(--d-gold,#A87C1F)}",
    ".br-toc .br-n{flex:0 0 auto;display:grid;place-items:center;width:27px;height:27px;border-radius:50%;font-size:13px;font-weight:800;background:var(--d-navy-soft,#EEF1F7);color:var(--d-navy,#14264C);border:1px solid var(--calm-line,#E2E7F0)}",
    ".br-toc .br-done .br-n{background:var(--d-navy,#14264C);color:#F2D492;border-color:var(--d-navy,#14264C)}",
    ".br-toc .br-mark{margin-inline-start:auto;font-size:14px}",
    ".br-chapter{margin:16px 0;padding:24px 22px 20px;border:1px solid var(--calm-line,#E2E7F0);border-radius:20px;background:var(--calm-card,#fff);box-shadow:var(--calm-shadow,0 1px 3px rgba(20,38,76,.05))}",
    ".br-kicker{font-size:12.5px;font-weight:800;letter-spacing:.02em;color:var(--d-gold-text,#8A6414);margin:0 0 4px}",
    ".br-chapter h3{font-family:Amiri,serif;font-size:clamp(24px,5vw,32px);line-height:1.45;margin:0 0 12px;color:var(--d-navy-deep,#0E1B38)}",
    ".br-body{font-size:var(--br-font,18px);line-height:2;color:var(--calm-ink,#17233B)}",
    ".br-body h4{font-family:Amiri,serif;font-size:1.18em;margin:18px 0 4px;color:var(--d-navy,#14264C)}",
    ".br-body p{margin:0 0 12px}",
    ".br-quote{margin:14px 0;padding:14px 18px;border-inline-start:4px solid var(--d-gold,#A87C1F);border-radius:0 14px 14px 0;background:var(--d-gold-soft,#F7EFD8);font-family:Amiri,serif;font-size:1.12em;line-height:1.95;color:var(--d-navy-deep,#0E1B38)}",
    "[dir=ltr] .br-quote{border-radius:14px 0 0 14px}",
    ".br-excerpt{margin:14px 0;padding:16px 18px;border:1px solid var(--calm-line,#E2E7F0);border-radius:16px;background:var(--d-navy-soft,#EEF1F7)}",
    ".br-excerpt h4{margin-top:0}",
    ".br-excerpt .br-cat{font-size:12px;font-weight:800;color:var(--d-gold-text,#8A6414)}",
    ".br-src{font-size:13.5px;color:var(--calm-muted,#52627A);margin:8px 0 0}",
    ".br-answer{width:100%;box-sizing:border-box;min-height:110px;font-family:inherit;font-size:16px;line-height:1.8;padding:12px 14px;border-radius:14px;border:1px solid var(--calm-line,#E2E7F0);background:var(--calm-bg,#F7F8FA);color:var(--calm-ink,#17233B);resize:vertical}",
    ".br-answer:focus{outline:2px solid var(--d-gold,#A87C1F);outline-offset:1px}",
    ".br-nav{display:flex;justify-content:space-between;gap:10px;margin:16px 0 8px}",
    ".br-nav .br-tool{padding:11px 20px;font-size:15px}",
    ".br-nav .br-next{background:var(--d-navy,#14264C);color:#fff;border-color:var(--d-navy,#14264C)}",
    ".br-banner{text-align:center;font-weight:800;color:var(--d-navy-deep,#0E1B38);background:var(--d-gold-soft,#F7EFD8);border:1px solid var(--d-gold,#A87C1F);border-radius:15px;padding:13px 16px;margin:14px 0}",
    ".br-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:13px;margin:16px 0}",
    ".br-card{display:flex;flex-direction:column;gap:5px;padding:18px;border:1px solid var(--calm-line,#E2E7F0);border-radius:18px;background:var(--calm-card,#fff);color:var(--calm-ink,#17233B);text-decoration:none;box-shadow:var(--calm-shadow,0 1px 3px rgba(20,38,76,.05))}",
    ".br-card:hover{border-color:var(--d-gold,#A87C1F)}",
    ".br-card strong{font-family:Amiri,serif;font-size:21px;line-height:1.45;color:var(--d-navy-deep,#0E1B38)}",
    ".br-card small{color:var(--calm-muted,#52627A);font-size:13.5px;line-height:1.6}",
    ".br-card .br-bar{background:var(--d-navy-soft,#EEF1F7);margin-top:auto}",
    ".br-card .br-bar i{background:linear-gradient(90deg,var(--d-navy,#14264C),var(--d-gold,#A87C1F))}",
    ".br-empty{text-align:center;padding:34px 18px;border:1px dashed var(--calm-line,#E2E7F0);border-radius:18px;background:var(--calm-card,#fff)}",
    "@media (max-width:560px){.br-cover{padding:22px 17px 17px}.br-chapter{padding:20px 16px 16px}.br-side{margin-inline-start:0;text-align:start}.br-side small{max-width:none}}",
    "@media (prefers-reduced-motion:reduce){.br-bar i{transition:none}}"
  ].join("\n");

  /* ---------------- rendering ---------------- */
  var section = null, currentId = null;

  function injectStyle() {
    if (document.getElementById("br-style")) return;
    var st = document.createElement("style");
    st.id = "br-style";
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function sideBtnHtml(b) {
    var url = safeUrl(b.url);
    if (!url) return "";
    var label = b.paid
      ? t("buyBtn") + (b.price ? " · " + fill(t("price"), { n: b.price }) : "")
      : t("sourceBtn");
    return '<span class="br-side"><a href="' + esc(url) +
      '" target="_blank" rel="noopener">' + esc(label) + "</a><small>" +
      esc(b.paid ? t("buyNote") : t("sourceNote")) + "</small></span>";
  }

  function blockHtml(b, blk) {
    if (blk.h) return "<h4>" + esc(blk.h) + "</h4>";
    if (blk.p != null) return blk.p ? "<p>" + esc(blk.p) + "</p>" : "";
    if (blk.quote) return '<div class="br-quote">' + esc(blk.quote) + "</div>";
    if (blk.excerpt) {
      var a = blk.excerpt;
      return '<article class="br-excerpt"><span class="br-cat">' + esc(a.cat || "") +
        "</span><h4>" + esc(a.title || "") + "</h4><p>" + esc(a.body || "") +
        '</p><p class="br-src">' + esc(t("source")) + ": " + esc(a.source || "") +
        "</p></article>";
    }
    if (blk.inside) {
      return '<div class="br-inside">' + blk.inside.map(function (r) {
        return '<a href="#/' + r + '">' + esc(t("routes")[r] || r) + "</a>";
      }).join("") + "</div>";
    }
    if (blk.answer) {
      return '<textarea class="br-answer" id="brAnswer" placeholder="' +
        esc(t("answerPh")) + '" aria-label="' + esc(t("questionT")) + '">' +
        esc(prog(b.id).answer || "") + '</textarea><p class="br-src">' +
        esc(t("answerSaved")) + "</p>";
    }
    if (blk.sideBtn) {
      var url = safeUrl(b.url);
      if (!url) return "";
      var label = b.paid
        ? t("buyBtn") + (b.price ? " · " + fill(t("price"), { n: b.price }) : "")
        : t("sourceBtn");
      return '<p><a class="br-tool" href="' + esc(url) +
        '" target="_blank" rel="noopener">' + esc(label) + "</a></p><p class=\"br-src\">" +
        esc(b.paid ? t("buyNote") : t("sourceNote")) + "</p>";
    }
    return "";
  }

  function renderIndex() {
    var cards = books().map(function (b) {
      var chs = chaptersFor(b), p = prog(b.id);
      var pct = chs.length ? Math.round((Math.min(p.furthest, chs.length - 1) + 1) * 100 / chs.length) : 0;
      var started = p.furthest > 0 || p.chapter > 0;
      return '<a class="br-card" href="#/book/' + esc(b.id) + '">' +
        '<span class="br-badges"><span class="br-badge br-badge-solid">' +
          esc(t("shelf")[b.shelf] || b.shelf || "") + '</span><span class="br-badge br-badge-solid">' +
          esc(b.level || "") + '</span><span class="br-badge br-badge-solid">' +
          esc(b.paid ? t("paidPreview") : t("free")) + "</span></span>" +
        "<strong>" + esc(b.title) + "</strong><small>" + esc(b.author) + "</small>" +
        "<small>" + esc(b.why || "") + "</small>" +
        (started ? '<span class="br-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' : "") +
        "</a>";
    }).join("");
    section.innerHTML = "<h2>" + esc(t("indexTitle")) + '</h2><p class="sub">' +
      esc(t("indexSub")) + '</p><div class="br-grid">' + cards + "</div>";
  }

  function renderBook(b) {
    var chs = chaptersFor(b), p = prog(b.id);
    var cur = Math.max(0, Math.min(p.chapter || 0, chs.length - 1));
    p.chapter = cur;
    p.furthest = Math.max(p.furthest || 0, cur);
    var pct = Math.round((p.furthest + 1) * 100 / chs.length);
    var finished = p.furthest >= chs.length - 1;
    var ch = chs[cur];
    var fontIdx = FONT_STEPS.indexOf(state.font);

    var toc = chs.map(function (c, i) {
      return '<button type="button" data-br-ch="' + i + '"' +
        (i === cur ? ' class="br-cur" aria-current="true"' : (i <= p.furthest ? ' class="br-done"' : "")) +
        '><span class="br-n">' + (i < p.furthest || (finished && i === cur) ? "✓" : i + 1) +
        "</span><span>" + esc(c.title) + "</span>" +
        (p.bookmark === i ? '<span class="br-mark" aria-label="' + esc(t("bookmarked")) + '">🔖</span>' : "") +
        "</button>";
    }).join("");

    section.innerHTML =
      '<div class="br-cover"><div class="br-badges">' +
        '<span class="br-badge">' + esc(t("shelf")[b.shelf] || b.shelf || "") + "</span>" +
        '<span class="br-badge">' + esc(b.level || "") + "</span>" +
        '<span class="br-badge">' + esc(b.paid
          ? t("paidPreview") + (b.price ? " · " + fill(t("price"), { n: b.price }) : "")
          : t("free")) + "</span></div>" +
        "<h2>" + esc(b.title) + '</h2><p class="br-author">' + esc(b.author) + "</p>" +
        '<div class="br-cover-actions"><button type="button" class="br-btn" id="brContinue">' +
          esc(p.furthest > 0 || cur > 0 ? t("continueRead") : t("startRead")) + "</button>" +
          (p.bookmark != null && p.bookmark !== cur
            ? '<button type="button" class="br-btn" id="brGoBookmark">🔖 ' + esc(t("bookmarkGo")) + "</button>"
            : "") +
          sideBtnHtml(b) + "</div>" +
        '<div class="br-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct +
          '" aria-label="' + esc(t("progress")) + '"><i style="width:' + pct + '%"></i></div>' +
        '<p class="br-progress-note">' + esc(t("progress")) + ": " + pct + "% · " +
          esc(fill(t("chapterOf"), { a: cur + 1, b: chs.length })) + "</p></div>" +

      '<div class="br-inside">' + (INSIDE[b.id] || ["library"]).map(function (r) {
        return '<a href="#/' + r + '">' + esc(t("routes")[r] || r) + "</a>";
      }).join("") + "</div>" +

      '<div class="br-toolbar">' +
        '<a class="br-tool" href="#/library">' + esc(t("back")) + "</a>" +
        '<a class="br-tool" href="#/book">' + esc(t("allBooks")) + "</a>" +
        '<button type="button" class="br-tool" id="brFontMinus" aria-label="' + esc(t("fontSmaller")) + '"' +
          (fontIdx <= 0 ? " disabled" : "") + ">A−</button>" +
        '<button type="button" class="br-tool" id="brFontPlus" aria-label="' + esc(t("fontBigger")) + '"' +
          (fontIdx >= FONT_STEPS.length - 1 ? " disabled" : "") + ">A+</button>" +
        '<button type="button" class="br-tool' + (p.bookmark === cur ? " br-on" : "") +
          '" id="brBookmark" aria-pressed="' + (p.bookmark === cur) + '">🔖 ' +
          esc(p.bookmark === cur ? t("bookmarked") : t("bookmark")) + "</button>" +
        '<span class="br-tool-meta">' + esc(fill(t("chapterOf"), { a: cur + 1, b: chs.length })) + "</span></div>" +

      '<nav class="br-toc" aria-label="' + esc(t("chapters")) + '"><h3>' + esc(t("chapters")) +
        "</h3>" + toc + "</nav>" +

      (finished ? '<div class="br-banner" role="status">' + esc(t("done")) + "</div>" : "") +

      '<article class="br-chapter" id="brChapter"><p class="br-kicker">' + esc(ch.kicker) +
        "</p><h3>" + esc(ch.title) + '</h3><div class="br-body" style="--br-font:' +
        state.font + 'px">' + ch.blocks.map(function (blk) { return blockHtml(b, blk); }).join("") +
        "</div></article>" +

      '<div class="br-nav">' +
        '<button type="button" class="br-tool" id="brPrev"' + (cur <= 0 ? " disabled" : "") + ">" +
          esc(t("prev")) + "</button>" +
        '<button type="button" class="br-tool br-next" id="brNext"' +
          (cur >= chs.length - 1 ? " disabled" : "") + ">" + esc(t("next")) + "</button></div>";

    bind(b, chs, cur);
  }

  function goChapter(b, chs, i, scroll) {
    var p = prog(b.id);
    p.chapter = Math.max(0, Math.min(i, chs.length - 1));
    p.furthest = Math.max(p.furthest || 0, p.chapter);
    saveState();
    renderBook(b);
    if (scroll) {
      var el = section.querySelector("#brChapter");
      if (el && el.scrollIntoView) {
        try { el.scrollIntoView({ behavior: "smooth", block: "start" }); }
        catch (e) { window.scrollTo(0, 0); }
      }
    }
  }

  function bind(b, chs, cur) {
    var p = prog(b.id);
    section.querySelectorAll("[data-br-ch]").forEach(function (btn) {
      btn.onclick = function () {
        goChapter(b, chs, parseInt(btn.getAttribute("data-br-ch"), 10) || 0, true);
      };
    });
    var cont = section.querySelector("#brContinue");
    if (cont) cont.onclick = function () { goChapter(b, chs, p.furthest || 0, true); };
    var gb = section.querySelector("#brGoBookmark");
    if (gb) gb.onclick = function () { goChapter(b, chs, p.bookmark || 0, true); };
    var prev = section.querySelector("#brPrev");
    if (prev) prev.onclick = function () { goChapter(b, chs, cur - 1, true); };
    var next = section.querySelector("#brNext");
    if (next) next.onclick = function () { goChapter(b, chs, cur + 1, true); };
    var fm = section.querySelector("#brFontMinus");
    if (fm) fm.onclick = function () {
      var i = FONT_STEPS.indexOf(state.font);
      if (i > 0) { state.font = FONT_STEPS[i - 1]; saveState(); renderBook(b); }
    };
    var fp = section.querySelector("#brFontPlus");
    if (fp) fp.onclick = function () {
      var i = FONT_STEPS.indexOf(state.font);
      if (i < FONT_STEPS.length - 1) { state.font = FONT_STEPS[i + 1]; saveState(); renderBook(b); }
    };
    var bm = section.querySelector("#brBookmark");
    if (bm) bm.onclick = function () {
      p.bookmark = (p.bookmark === cur) ? null : cur;
      saveState();
      renderBook(b);
    };
    var ans = section.querySelector("#brAnswer");
    if (ans) ans.addEventListener("input", function () {
      p.answer = ans.value;
      saveState();
    });
  }

  function render() {
    if (!section) return;
    section.setAttribute("dir", lang() === "en" ? "ltr" : "rtl");
    if (!currentId) { renderIndex(); return; }
    var b = bookById(currentId);
    if (!b) {
      section.innerHTML = '<div class="br-empty"><p>' + esc(t("notFound")) +
        '</p><p><a class="br-tool" href="#/book">' + esc(t("allBooks")) +
        '</a> <a class="br-tool" href="#/library">' + esc(t("back")) + "</a></p></div>";
      return;
    }
    renderBook(b);
  }

  /* ---------------- routing ----------------
     app.js does not know "book" and falls back to home, so we
     re-assert our page after its hashchange handler (setTimeout 0),
     exactly like adhkar-plus.js / learn-plus.js. */
  function parseHash() {
    var m = (location.hash || "").match(/^#\/book(?:\/([a-z0-9-]+))?\/?$/i);
    return m ? { id: m[1] ? m[1].toLowerCase() : null } : null;
  }
  function applyRoute(scroll) {
    if (!section) return;
    var r = parseHash();
    if (!r) { section.classList.remove("active"); return; }
    var changed = r.id !== currentId;
    currentId = r.id;
    document.querySelectorAll("[data-page]").forEach(function (el) {
      el.classList.toggle("active", el === section);
    });
    section.classList.add("active");
    document.querySelectorAll("[data-page-link]").forEach(function (a) {
      var on = a.getAttribute("data-page-link") === "learn";
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    var b = currentId ? bookById(currentId) : null;
    document.title = (b ? b.title : t("reader")) + " · " +
      (lang() === "en" ? "Athar" : "أَثَر");
    render();
    if (scroll && changed) window.scrollTo(0, 0);
  }
  function onHash() { setTimeout(function () { applyRoute(true); }, 0); }

  function init() {
    var main = document.querySelector("main");
    if (!main) return;
    injectStyle();
    loadState();
    section = document.createElement("section");
    section.className = "section page br-page";
    section.id = "bookReader";
    section.setAttribute("data-page", "book-reader");
    main.appendChild(section);
    render();
    window.addEventListener("hashchange", onHash);
    var langBtn = document.getElementById("langBtn");
    if (langBtn) langBtn.addEventListener("click", function () {
      setTimeout(function () { render(); if (parseHash()) applyRoute(false); }, 0);
    });
    if (window.MutationObserver) {
      var lastLang = lang();
      new MutationObserver(function () {
        if (lang() !== lastLang) { lastLang = lang(); render(); }
      }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "dir"] });
    }
    setTimeout(function () { applyRoute(false); }, 0);
    setTimeout(function () { applyRoute(false); }, 350);
  }

  /* Public API */
  window.ATHAR_BOOKS = {
    open: function (id) {
      location.hash = "#/book/" + encodeURIComponent(String(id || ""));
    },
    chapters: function (id) {
      var b = bookById(id);
      return b ? chaptersFor(b) : [];
    },
    list: function () { return books().map(function (b) { return b.id; }); }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
