/* ATHAR stories-plus.js — features 4-6 (single-file, self-contained).
   Integration: add ONE line after app.js (and data.js/atlas.js) in index.html:
     <script src="stories-plus.js"></script>
   It injects hub tiles into #learn / #worship .hub-tiles and three pages
   routed by hash: #/stories, #/hifz-quiz, #/kids.

   4) قصص الأنبياء والصحابة: a curated reading list built ONLY from content
      already on the site — window.ATHAR_DATA (investigations, library
      cards, books, verified "true" claims) and window.ATLAS_CITIES.
      Summaries are the site's own intro/body/why/explain texts verbatim,
      each shown with its source name exactly as stored in data.js/atlas.js,
      and deep-linked to the existing investigation/library/atlas/verify
      page. Nothing religious is invented here; detailed prophet stories
      live in the library book «قصص الأنبياء» لابن كثير, linked as a book.
   5) اختبارات حفظ بدرجات وشهادة: quiz (fill-the-blank + next-ayah) from
      the user's memorized ayahs (hifz.js localStorage
      "athar-hifz-memorized", keys "surah:ayah") or from short surahs.
      Quran text is fetched live from AlQuran Cloud (quran-uthmani), the
      same source quran.js/hifz.js use; no Quran text is typed here.
      Score %, review, and a 1080x1350 emerald/gold canvas certificate
      (name + score + date) with download/share.
   6) وضع أطفال: big-font colourful panel; short adhkar copied verbatim
      (with their sources) from the morning/evening adhkar already in
      app.js (ADHKAR is not exposed globally, so the short entries are
      duplicated here with attribution), simple story titles over the
      same existing investigation/library content, tap counter with a
      local stars reward (localStorage "athar-kids-v1").
   UI language follows localStorage "athar-lang" like the other modules. */
(function () {
  "use strict";
  if (window.__atharStoriesPlus) return;
  window.__atharStoriesPlus = true;

  var API = "https://api.alquran.cloud/v1";
  var MEM_KEY = "athar-hifz-memorized";      /* written by hifz.js */
  var QUIZ_KEY = "athar-hifz-quiz-v1";       /* {best,last:{pct,date,label}} */
  var KIDS_KEY = "athar-kids-v1";            /* {stars,day,counts:{}} */
  var NAME_KEY = "athar-hifz-quiz-name";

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
  function lsGet(k, f) {
    try { var v = localStorage.getItem(k); return v == null ? f : JSON.parse(v); }
    catch (e) { return f; }
  }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function data() {
    return (lang() === "en" && window.ATHAR_DATA_EN) ? window.ATHAR_DATA_EN
      : (window.ATHAR_DATA || {});
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x;
    }
    return a;
  }
  function normAr(s) {
    return String(s || "")
      .replace(/[ً-ٰٟۖ-ۭـ]/g, "")
      .replace(/[إأآٱ]/g, "ا").replace(/ة/g, "ه")
      .replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .replace(/[^؀-ۿ\s]/g, " ").replace(/\s+/g, " ").trim();
  }

  /* ---------------- styles (sp- prefix) ---------------- */
  var css = [
    ".sp-wrap{max-width:760px;margin:0 auto}",
    ".sp-sub{opacity:.85;line-height:1.9;margin:6px 0 14px}",
    ".sp-note{background:rgba(201,162,39,.12);border:1px solid rgba(201,162,39,.45);border-radius:12px;padding:10px 14px;line-height:1.9;font-size:.92rem;margin:0 0 14px}",
    ".sp-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}",
    ".sp-chip{border:1.5px solid #065f46;background:transparent;color:inherit;border-radius:999px;padding:7px 14px;font:inherit;font-weight:700;cursor:pointer;min-height:40px}",
    ".sp-chip.sp-on{background:#065f46;color:#fff;border-color:#c9a227}",
    ".sp-search{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1.5px solid rgba(6,95,70,.4);font:inherit;background:transparent;color:inherit;margin:0 0 12px}",
    ".sp-card{background:rgba(6,95,70,.05);border:1px solid rgba(6,95,70,.22);border-inline-start:4px solid #c9a227;border-radius:14px;padding:14px 16px;margin:0 0 12px}",
    ".sp-card-head{display:flex;align-items:center;gap:10px;width:100%;text-align:start;background:none;border:0;font:inherit;color:inherit;cursor:pointer;padding:0}",
    ".sp-card-head strong{flex:1;font-size:1.08rem;line-height:1.7}",
    ".sp-tag{background:#065f46;color:#fff;border-radius:999px;padding:2px 12px;font-weight:700;font-size:.8rem;white-space:nowrap}",
    ".sp-tag.sp-gold{background:#c9a227}",
    ".sp-body{display:none;margin-top:10px;line-height:2}",
    ".sp-open .sp-body{display:block}",
    ".sp-body p{margin:0 0 8px}",
    ".sp-src{color:#065f46;font-weight:700;font-size:.9rem}",
    ".sp-btn{display:inline-block;background:#065f46;color:#fff;border:1px solid #c9a227;border-radius:999px;padding:9px 22px;font:inherit;font-weight:700;cursor:pointer;text-decoration:none;margin:6px 4px 0 0;min-height:44px}",
    ".sp-btn.sp-ghost{background:transparent;color:#065f46}",
    ".sp-btn.sp-gold{background:#c9a227;border-color:#065f46}",
    ".sp-btn:disabled{opacity:.5;cursor:default}",
    ".sp-status{text-align:center;padding:26px 10px;line-height:2}",
    ".sp-bar{height:10px;border-radius:999px;background:rgba(6,95,70,.15);overflow:hidden;margin:6px 0 16px}",
    ".sp-bar>i{display:block;height:100%;background:linear-gradient(90deg,#065f46,#c9a227);transition:width .3s}",
    /* quiz */
    ".sp-q{font-family:Amiri,serif;font-size:1.55rem;line-height:2.2;text-align:center;margin:14px 0}",
    ".sp-blank{display:inline-block;min-width:76px;border-bottom:3px dashed #c9a227;color:#c9a227}",
    ".sp-opt{display:block;width:100%;text-align:center;margin:0 0 8px;padding:12px;border-radius:12px;border:1.5px solid rgba(6,95,70,.4);background:transparent;color:inherit;font:inherit;font-family:Amiri,serif;font-size:1.25rem;line-height:1.9;cursor:pointer;min-height:52px}",
    ".sp-opt.sp-right{background:#065f46;color:#fff;border-color:#c9a227}",
    ".sp-opt.sp-wrong{background:rgba(180,40,40,.15);border-color:#b42828}",
    ".sp-opt:disabled{cursor:default;opacity:.85}",
    ".sp-score{font-size:3rem;font-weight:800;color:#065f46;text-align:center;margin:8px 0 0}",
    ".sp-input{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1.5px solid rgba(6,95,70,.4);font:inherit;background:transparent;color:inherit;margin:8px 0}",
    ".sp-cert{width:100%;max-width:420px;display:block;margin:14px auto;border-radius:16px;box-shadow:0 10px 30px rgba(5,46,43,.25)}",
    ".sp-review{line-height:2;font-size:.95rem}",
    ".sp-review li{margin-bottom:8px}",
    /* kids */
    ".sp-kids{font-size:1.15rem}",
    ".sp-kids h2{font-size:2rem}",
    ".sp-stars{text-align:center;font-size:1.5rem;font-weight:800;color:#92600a;background:rgba(201,162,39,.15);border:2px dashed #c9a227;border-radius:18px;padding:12px;margin:0 0 16px}",
    ".sp-kcard{border-radius:22px;padding:18px;margin:0 0 14px;border:2px solid rgba(0,0,0,.06);color:#14302a}",
    ".sp-kcard h3{margin:0 0 6px;font-size:1.45rem}",
    ".sp-kdhikr{font-family:Amiri,serif;font-size:1.9rem;line-height:2.1;text-align:center;margin:8px 0}",
    ".sp-ksrc{text-align:center;font-size:.9rem;opacity:.75}",
    ".sp-tap{display:block;width:150px;height:150px;margin:12px auto;border-radius:50%;border:4px solid #c9a227;background:#065f46;color:#fff;font:inherit;font-size:2.2rem;font-weight:800;cursor:pointer;box-shadow:0 8px 22px rgba(5,46,43,.3);touch-action:manipulation}",
    ".sp-tap:active{transform:scale(.96)}",
    ".sp-tap.sp-done{background:#c9a227;border-color:#065f46}",
    ".sp-kgoal{text-align:center;font-weight:700;font-size:1.2rem}",
    ".sp-kstory{display:block;width:100%;text-align:start;border:0;border-radius:22px;padding:18px;margin:0 0 12px;font:inherit;cursor:pointer;color:#14302a}",
    ".sp-kstory strong{font-size:1.5rem;display:block;margin-bottom:4px}",
    ".sp-kstory span{font-size:1.05rem;opacity:.85;line-height:1.8}",
    ".sp-kread{font-size:1.35rem;line-height:2.2}",
    "@keyframes sp-pop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.25)}100%{transform:scale(1);opacity:1}}",
    ".sp-pop{animation:sp-pop .45s ease}"
  ].join("\n");
  var style = document.createElement("style");
  style.id = "sp-style";
  style.textContent = css;
  document.head.appendChild(style);

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function makePage(id) {
    var p = el("section", "section page");
    p.id = id;
    p.setAttribute("data-page", id);
    return p;
  }
  var storiesPage = makePage("stories");
  var quizPage = makePage("hifz-quiz");
  var kidsPage = makePage("kids");

  /* ================================================================
     4) قصص الأنبياء والصحابة — curated from existing site content
     ================================================================ */
  var CATS = [
    { id: "all", ar: "الكل", en: "All" },
    { id: "sira", ar: "النبي ﷺ والسيرة", en: "The Prophet ﷺ & Seerah" },
    { id: "sahaba", ar: "الصحابة رضي الله عنهم", en: "The Companions" },
    { id: "prophets", ar: "الأنبياء عليهم السلام", en: "The Prophets" },
    { id: "cities", ar: "مدن صنعت التاريخ", en: "Cities of History" }
  ];
  function catLabel(id) {
    var c = CATS.filter(function (x) { return x.id === id; })[0];
    return c ? t(c.ar, c.en) : id;
  }
  /* Each item: {id,cat,kind,title,paras:[{text,src}],link,linkLabel}
     Every text/source below is copied at runtime from ATHAR_DATA /
     ATLAS_CITIES — this file adds no religious facts of its own. */
  function storyItems() {
    var d = data(), items = [];
    (d.investigations || []).forEach(function (inv) {
      var paras = [{ text: inv.intro, src: "" }];
      (inv.stages || []).forEach(function (st) {
        paras.push({ text: st.explain, src: st.source });
      });
      items.push({
        id: "inv-" + inv.id,
        cat: inv.id === "hijra" ? "sira" : "sahaba",
        kind: t("تحقيق موثق", "Sourced investigation"),
        title: inv.title, paras: paras,
        link: "#/investigations/" + inv.id,
        linkLabel: t("افتح التحقيق كاملًا 🔍", "Open the full investigation 🔍")
      });
    });
    (d.library || []).forEach(function (c, i) {
      var cat = /صحابة|Companions/.test(c.cat) ? "sahaba"
        : /سيرة|Biography|أحداث|Events/.test(c.cat) ? "sira" : "cities";
      items.push({
        id: "lib-" + i, cat: cat, kind: c.cat, title: c.title,
        paras: [{ text: c.body, src: c.source }],
        link: "#/library",
        linkLabel: t("من بطاقات المكتبة 📚", "From the library cards 📚")
      });
    });
    var bookCat = { "qasas": "prophets", "bidaya": "prophets",
      "shamail": "sira", "sira-ibn-hisham": "sira",
      "siyar": "sahaba", "salman-book": "sahaba",
      "bilal-book": "sahaba", "suhayb-book": "sahaba",
      "three-sahaba-bundle": "sahaba" };
    (d.books || []).forEach(function (b) {
      if (!bookCat[b.id]) return;
      var paras = [{ text: b.why, src: b.author }];
      if (b.picks) paras.push({
        text: t("مختارات مقترحة: ", "Suggested picks: ") + b.picks,
        src: b.title + " — " + b.author
      });
      if (b.plan) paras.push({
        text: t("خطة قراءة: ", "Reading plan: ") + b.plan, src: ""
      });
      items.push({
        id: "book-" + b.id, cat: bookCat[b.id],
        kind: t("كتاب في المكتبة", "Library book"),
        title: b.title + " — " + b.author, paras: paras,
        link: "#/library/" + b.id,
        linkLabel: t("افتح الكتاب في المكتبة 📖", "Open the book in the library 📖")
      });
    });
    /* Only claims the site itself marks verified ("true"). */
    (d.claims || []).filter(function (c) { return c.verdict === "true"; })
      .forEach(function (c) {
        items.push({
          id: "claim-" + c.id, cat: "sahaba",
          kind: t("حقيقة موثقة ✓", "Verified fact ✓"),
          title: c.claim,
          paras: [{ text: c.explain, src: c.source }],
          link: "#/verify",
          linkLabel: t("تحقق بنفسك 🔎", "Verify it yourself 🔎")
        });
      });
    (window.ATLAS_CITIES || []).forEach(function (city) {
      var loc = (lang() === "en" && city.en) ? city.en : city.ar;
      if (!loc) return;
      items.push({
        id: "city-" + city.slug, cat: "cities",
        kind: t("من الأطلس", "From the Atlas"),
        title: (city.icon ? city.icon + " " : "") + loc.name + " — " + loc.tag,
        paras: [{ text: loc.about, src: loc.srcAbout }],
        link: "#/atlas/" + city.slug,
        linkLabel: t("افتح المدينة في الأطلس 🗺️", "Open the city in the Atlas 🗺️")
      });
    });
    return items;
  }

  var storyCat = "all", storyQuery = "", openStory = null;
  function renderStories() {
    var items = storyItems();
    var q = normAr(storyQuery);
    var shown = items.filter(function (it) {
      if (storyCat !== "all" && it.cat !== storyCat) return false;
      if (!q) return true;
      var hay = normAr(it.title + " " + it.paras.map(function (p) {
        return p.text + " " + p.src;
      }).join(" "));
      return hay.indexOf(q) >= 0;
    });
    var html = '<div class="sp-wrap"><h2>' +
      t("📜 قصص الأنبياء والصحابة", "📜 Stories of the Prophets & Companions") +
      '</h2><p class="sp-sub">' + t(
        "قصص وحقائق مجمعة من محتوى أَثَر الموثق نفسه: التحقيقات وبطاقات المكتبة وكتبها والأطلس، وكل فقرة بمصدرها كما هو في الموقع. اضغط أي قصة لقراءتها، ثم افتح صفحتها الكاملة.",
        "Stories and facts gathered from ATHAR's own sourced content: investigations, library cards and books, and the Atlas — every paragraph with its source as stored on the site. Tap a story to read it, then open its full page.") +
      '</p><p class="sp-note">' + t(
        "قصص الأنبياء عليهم السلام بتفصيلها في كتاب «قصص الأنبياء» لابن كثير داخل المكتبة — هنا نربط إليه ولا نلخّص من عندنا حتى لا نضيف شيئًا بلا مصدر.",
        "The prophets' stories in detail live in Ibn Kathir's «Stories of the Prophets» in the library — here we link to it rather than summarising on our own, so nothing is added without a source.") +
      '</p><div class="sp-chips">' + CATS.map(function (c) {
        var n = c.id === "all" ? items.length
          : items.filter(function (i) { return i.cat === c.id; }).length;
        return '<button type="button" class="sp-chip' +
          (storyCat === c.id ? " sp-on" : "") + '" data-sp-cat="' + c.id + '">' +
          esc(t(c.ar, c.en)) + " · " + n + "</button>";
      }).join("") + '</div>' +
      '<input class="sp-search" type="search" data-sp-search placeholder="' +
      t("ابحث في القصص… مثال: بلال، الهجرة، بغداد", "Search stories… e.g. Bilal, Hijrah, Baghdad") +
      '" value="' + esc(storyQuery) + '">';
    if (!shown.length) {
      html += '<div class="sp-status">' + t(
        "لا نتائج هنا بعد. جرّب كلمة أخرى أو قسمًا آخر.",
        "Nothing here yet. Try another word or section.") + "</div>";
    }
    shown.forEach(function (it) {
      var open = openStory === it.id;
      html += '<article class="sp-card' + (open ? " sp-open" : "") + '">' +
        '<button type="button" class="sp-card-head" data-sp-story="' + esc(it.id) +
        '" aria-expanded="' + open + '"><span class="sp-tag">' + esc(it.kind) +
        "</span><strong>" + esc(it.title) + "</strong><span aria-hidden=\"true\">" +
        (open ? "▴" : "▾") + "</span></button>" +
        '<div class="sp-body">' + it.paras.map(function (p) {
          return "<p>" + esc(p.text) + (p.src
            ? ' <span class="sp-src">' + t("المصدر: ", "Source: ") + esc(p.src) + "</span>"
            : "") + "</p>";
        }).join("") +
        '<a class="sp-btn" href="' + esc(it.link) + '">' + esc(it.linkLabel) + "</a>" +
        "</div></article>";
    });
    html += "</div>";
    storiesPage.innerHTML = html;
  }
  storiesPage.addEventListener("click", function (e) {
    var chip = e.target.closest("[data-sp-cat]");
    if (chip) { storyCat = chip.getAttribute("data-sp-cat"); renderStories(); return; }
    var head = e.target.closest("[data-sp-story]");
    if (head) {
      var id = head.getAttribute("data-sp-story");
      openStory = openStory === id ? null : id;
      renderStories();
    }
  });
  storiesPage.addEventListener("input", function (e) {
    if (!e.target.matches("[data-sp-search]")) return;
    storyQuery = e.target.value;
    var pos = e.target.selectionStart;
    renderStories();
    var input = storiesPage.querySelector("[data-sp-search]");
    if (input) { input.focus(); try { input.setSelectionRange(pos, pos); } catch (err) {} }
  });

  /* ================================================================
     5) اختبارات حفظ بدرجات وشهادة
     ================================================================ */
  /* Short surahs offered when there are too few memorized ayahs.
     Names come from the API response, not from here. */
  var SHORT_SURAHS = [112, 113, 114, 108, 110, 111, 109, 107, 106, 105,
    104, 103, 102, 101, 100, 99, 97, 96, 95, 94, 93, 1];
  var quiz = { phase: "setup", source: null, label: "", questions: [],
    idx: 0, score: 0, picked: null, answers: [], loading: false, error: "" };
  var surahCache = {};

  function memorizedRefs() {
    var mem = lsGet(MEM_KEY, {});
    return Object.keys(mem || {}).map(function (k) {
      var p = k.split(":");
      return { s: Number(p[0]), a: Number(p[1]) };
    }).filter(function (r) { return r.s >= 1 && r.s <= 114 && r.a >= 1; });
  }
  function fetchSurah(n) {
    if (surahCache[n]) return Promise.resolve(surahCache[n]);
    return fetch(API + "/surah/" + n + "/quran-uthmani")
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (j) {
        if (!j || !j.data || !Array.isArray(j.data.ayahs)) throw new Error("bad data");
        surahCache[n] = j.data;
        return j.data;
      });
  }
  /* The API prepends the basmalah to ayah 1 (except 1 and 9); drop it so
     the quiz shows the ayah itself. Comparison is diacritic-insensitive. */
  function ayahText(surah, ayah) {
    var words = String(ayah.text || "").trim().split(/\s+/);
    if (ayah.numberInSurah === 1 && surah.number !== 1 && surah.number !== 9 &&
        normAr(words.slice(0, 4).join(" ")) === "بسم الله الرحمن الرحيم") {
      words = words.slice(4);
    }
    return words.join(" ");
  }
  function wordsOf(text) {
    return text.split(/\s+/).filter(function (w) { return normAr(w).length >= 3; });
  }
  /* pool: [{s,a,text,nextText,surahName}] — build up to 10 questions,
     alternating fill-the-blank and next-ayah where possible. */
  function buildQuestions(pool) {
    var allWords = [], allTexts = [];
    pool.forEach(function (p) {
      wordsOf(p.text).forEach(function (w) {
        if (allWords.indexOf(w) < 0) allWords.push(w);
      });
      if (allTexts.indexOf(p.text) < 0) allTexts.push(p.text);
      if (p.nextText && allTexts.indexOf(p.nextText) < 0) allTexts.push(p.nextText);
    });
    var qs = [];
    shuffle(pool).forEach(function (p, i) {
      if (qs.length >= 10) return;
      var wantNext = i % 2 === 1;
      if (wantNext && p.nextText && allTexts.length >= 4) {
        var opts = shuffle([p.nextText].concat(shuffle(allTexts.filter(function (x) {
          return x !== p.nextText;
        })).slice(0, 3)));
        qs.push({ type: "next", ref: p, prompt: p.text, options: opts,
          answer: opts.indexOf(p.nextText) });
        return;
      }
      var ws = wordsOf(p.text);
      if (!ws.length || allWords.length < 4) return;
      var target = ws[Math.floor(Math.random() * ws.length)];
      var shown = p.text.split(/\s+/).map(function (w) {
        return w === target ? "……" : w;
      }).join(" ");
      var fopts = shuffle([target].concat(shuffle(allWords.filter(function (w) {
        return normAr(w) !== normAr(target);
      })).slice(0, 3)));
      qs.push({ type: "blank", ref: p, prompt: shown, options: fopts,
        answer: fopts.indexOf(target), full: p.text });
    });
    return qs;
  }
  function poolFromSurah(surah, onlyAyahs) {
    return surah.ayahs.filter(function (a) {
      return !onlyAyahs || onlyAyahs.indexOf(a.numberInSurah) >= 0;
    }).map(function (a) {
      var next = surah.ayahs[a.numberInSurah]; /* index a = ayah a+1 */
      return { s: surah.number, a: a.numberInSurah,
        surahName: lang() === "en" ? surah.englishName : surah.name,
        text: ayahText(surah, a),
        nextText: next ? ayahText(surah, next) : null };
    });
  }
  function startQuiz(source, surahNo) {
    quiz.loading = true; quiz.error = ""; renderQuiz();
    var refs = memorizedRefs();
    var job;
    if (source === "memorized" && refs.length >= 4) {
      var bySurah = {};
      refs.forEach(function (r) { (bySurah[r.s] = bySurah[r.s] || []).push(r.a); });
      job = Promise.all(Object.keys(bySurah).map(function (s) {
        return fetchSurah(Number(s)).then(function (surah) {
          return poolFromSurah(surah, bySurah[s]);
        });
      })).then(function (pools) {
        quiz.label = t("من الآيات التي حفظتها", "From your memorized ayahs");
        return pools.reduce(function (acc, p) { return acc.concat(p); }, []);
      });
    } else {
      job = fetchSurah(surahNo || 112).then(function (surah) {
        quiz.label = (lang() === "en" ? surah.englishName : surah.name);
        return poolFromSurah(surah, null);
      });
    }
    job.then(function (pool) {
      var qs = buildQuestions(pool);
      if (qs.length < 3) throw new Error("few");
      quiz.questions = qs; quiz.idx = 0; quiz.score = 0;
      quiz.picked = null; quiz.answers = []; quiz.phase = "play";
      quiz.loading = false; renderQuiz();
    }).catch(function () {
      quiz.loading = false;
      quiz.error = t("تعذّر جلب نص القرآن الآن. تحقق من الإنترنت ثم أعد المحاولة.",
        "Could not fetch the Quran text. Check your connection and retry.");
      renderQuiz();
    });
  }
  function quizPct() {
    return quiz.questions.length
      ? Math.round(quiz.score / quiz.questions.length * 100) : 0;
  }
  function renderQuiz() {
    var refs = memorizedRefs();
    var saved = lsGet(QUIZ_KEY, {});
    var html = '<div class="sp-wrap"><h2>' +
      t("🏅 اختبار الحفظ والشهادة", "🏅 Memorization Test & Certificate") +
      '</h2><p class="sp-sub">' + t(
        "أسئلة إكمال الفراغ والآية التالية من الآيات التي علّمتها محفوظة في قارئ القرآن، أو من سورة قصيرة تختارها. النص من AlQuran Cloud برسم عثماني.",
        "Fill-the-blank and next-ayah questions from ayahs you marked memorized in the Quran reader, or from a short surah you pick. Text from AlQuran Cloud (Uthmani script).") +
      "</p>";
    if (saved.best != null) {
      html += '<p class="sp-note">' + t("أفضل نتيجة لك: ", "Your best score: ") +
        "<strong>" + saved.best + "%</strong>" +
        (saved.last ? " · " + t("آخر اختبار: ", "Last test: ") + saved.last.pct +
          "% (" + esc(saved.last.label || "") + "، " + esc(saved.last.date || "") + ")" : "") +
        "</p>";
    }
    if (quiz.loading) {
      html += '<div class="sp-status">' + t("جارٍ تجهيز الأسئلة…", "Preparing questions…") + "</div></div>";
      quizPage.innerHTML = html; return;
    }
    if (quiz.error) html += '<p class="sp-note">' + esc(quiz.error) + "</p>";

    if (quiz.phase === "setup") {
      html += '<div class="sp-card"><strong>' + t("من أين نختبرك؟", "Test me from:") +
        '</strong><p class="sp-sub">' +
        (refs.length >= 4
          ? t("عندك " + refs.length + " آية محفوظة — اختبر نفسك فيها، أو اختر سورة قصيرة.",
              "You have " + refs.length + " memorized ayahs — test yourself on them, or pick a short surah.")
          : t("علّم 4 آيات على الأقل «محفوظة» في قارئ القرآن لتختبر نفسك فيها؛ حتى ذلك الحين اختر سورة قصيرة:",
              "Mark at least 4 ayahs as memorized in the Quran reader to test on them; until then pick a short surah:")) +
        "</p>";
      if (refs.length >= 4) {
        html += '<button type="button" class="sp-btn" data-sp-quiz-mem>' +
          t("آياتي المحفوظة (" + refs.length + ")", "My memorized ayahs (" + refs.length + ")") +
          "</button>";
      }
      html += '<div class="sp-chips" style="margin-top:12px">' +
        SHORT_SURAHS.map(function (n) {
          return '<button type="button" class="sp-chip" data-sp-quiz-surah="' + n + '">' +
            t("سورة ", "Surah ") + n + "</button>";
        }).join("") + "</div></div>";
    } else if (quiz.phase === "play") {
      var q = quiz.questions[quiz.idx];
      html += '<p class="sp-sub">' + esc(quiz.label) + " · " +
        t("السؤال ", "Question ") + (quiz.idx + 1) + " / " + quiz.questions.length +
        " · " + t("نقاطك: ", "Score: ") + quiz.score + "</p>" +
        '<div class="sp-bar"><i style="width:' +
        Math.round(quiz.idx / quiz.questions.length * 100) + '%"></i></div>' +
        '<div class="sp-card"><p class="sp-sub" style="text-align:center">' +
        (q.type === "next"
          ? t("ما الآية التي تأتي بعد هذه؟", "Which ayah comes next?")
          : t("ما الكلمة الناقصة؟", "Which word is missing?")) +
        " <span class=\"sp-src\">(" + esc(q.ref.surahName) + " · " + q.ref.s + ":" + q.ref.a + ")</span></p>" +
        '<p class="sp-q" dir="rtl">' + esc(q.prompt).replace(/……/g,
          '<span class="sp-blank">؟</span>') + "</p>" +
        q.options.map(function (o, i) {
          var cls = "sp-opt";
          if (quiz.picked != null) {
            if (i === q.answer) cls += " sp-right";
            else if (i === quiz.picked) cls += " sp-wrong";
          }
          return '<button type="button" class="' + cls + '" dir="rtl" data-sp-opt="' + i + '"' +
            (quiz.picked != null ? " disabled" : "") + ">" + esc(o) + "</button>";
        }).join("");
      if (quiz.picked != null) {
        html += '<p class="sp-sub" style="text-align:center" aria-live="polite">' +
          (quiz.picked === q.answer
            ? t("أحسنت ✓", "Correct ✓")
            : t("الإجابة الصحيحة مظللة بالأخضر.", "The correct answer is highlighted in green.")) +
          '</p><div style="text-align:center"><button type="button" class="sp-btn" data-sp-next>' +
          (quiz.idx + 1 < quiz.questions.length
            ? t("السؤال التالي ←", "Next question →")
            : t("عرض النتيجة 🏅", "See my result 🏅")) + "</button></div>";
      }
      html += "</div>";
    } else if (quiz.phase === "done") {
      var pct = quizPct();
      html += '<div class="sp-card"><p class="sp-score">' + pct + "%</p>" +
        '<p class="sp-sub" style="text-align:center">' +
        t("أجبت عن " + quiz.score + " من " + quiz.questions.length + " أسئلة — " + quiz.label,
          "You answered " + quiz.score + " of " + quiz.questions.length + " — " + quiz.label) +
        "<br>" + (pct >= 90 ? t("حفظ متقن، بارك الله فيك 🌟", "Excellent memorization 🌟")
          : pct >= 70 ? t("حفظ جيد، واصل التثبيت 💪", "Good — keep consolidating 💪")
          : t("بداية طيبة، راجع ثم أعد الاختبار 🌱", "A good start — review and retry 🌱")) +
        '</p><ol class="sp-review">' + quiz.answers.map(function (a) {
          return "<li>" + (a.ok ? "✓ " : "✗ ") +
            '<span dir="rtl">' + esc(a.q.full || a.q.prompt) + "</span> " +
            '<span class="sp-src">(' + esc(a.q.ref.surahName) + " " + a.q.ref.s + ":" + a.q.ref.a + ")</span>" +
            (a.ok ? "" : "<br>" + t("الصواب: ", "Correct: ") +
              '<span dir="rtl">' + esc(a.q.options[a.q.answer]) + "</span>") + "</li>";
        }).join("") + "</ol></div>" +
        '<div class="sp-card"><strong>' + t("شهادتك 🎓", "Your certificate 🎓") + "</strong>" +
        '<input class="sp-input" data-sp-name maxlength="40" placeholder="' +
        t("اكتب اسمك كما يظهر في الشهادة", "Your name as it should appear") +
        '" value="' + esc(lsGet(NAME_KEY, "")) + '">' +
        '<button type="button" class="sp-btn sp-gold" data-sp-cert>' +
        t("اصنع الشهادة", "Make my certificate") + "</button>" +
        '<div data-sp-cert-box></div>' +
        '<button type="button" class="sp-btn sp-ghost" data-sp-again>' +
        t("اختبار جديد", "New test") + "</button></div>";
    }
    html += "</div>";
    quizPage.innerHTML = html;
  }
  quizPage.addEventListener("click", function (e) {
    if (e.target.closest("[data-sp-quiz-mem]")) { startQuiz("memorized"); return; }
    var sb = e.target.closest("[data-sp-quiz-surah]");
    if (sb) { startQuiz("surah", Number(sb.getAttribute("data-sp-quiz-surah"))); return; }
    var opt = e.target.closest("[data-sp-opt]");
    if (opt && quiz.phase === "play" && quiz.picked == null) {
      var q = quiz.questions[quiz.idx];
      quiz.picked = Number(opt.getAttribute("data-sp-opt"));
      var ok = quiz.picked === q.answer;
      if (ok) quiz.score++;
      quiz.answers.push({ q: q, ok: ok });
      renderQuiz(); return;
    }
    if (e.target.closest("[data-sp-next]")) {
      quiz.idx++; quiz.picked = null;
      if (quiz.idx >= quiz.questions.length) {
        quiz.phase = "done";
        var pct = quizPct(), saved = lsGet(QUIZ_KEY, {});
        saved.best = Math.max(saved.best || 0, pct);
        saved.last = { pct: pct, label: quiz.label,
          date: new Date().toLocaleDateString(lang() === "en" ? "en-GB" : "ar-EG") };
        lsSet(QUIZ_KEY, saved);
      }
      renderQuiz(); return;
    }
    if (e.target.closest("[data-sp-again]")) { quiz.phase = "setup"; renderQuiz(); return; }
    if (e.target.closest("[data-sp-cert]")) { makeCertificate(); }
  });

  /* Certificate poster: 1080x1350, emerald/gold, drawn locally. */
  function makeCertificate() {
    var input = quizPage.querySelector("[data-sp-name]");
    var name = (input && input.value || "").trim() || t("حافظ القرآن", "Quran memorizer");
    lsSet(NAME_KEY, name);
    var pct = quizPct();
    var today = new Date();
    var dateStr = today.toLocaleDateString(lang() === "en" ? "en-GB" : "ar-EG",
      { day: "numeric", month: "long", year: "numeric" });
    var hijri = "";
    try {
      hijri = new Intl.DateTimeFormat("ar-SA-u-ca-islamic",
        { day: "numeric", month: "long", year: "numeric" }).format(today);
    } catch (e) { hijri = ""; }

    var c = document.createElement("canvas");
    c.width = 1080; c.height = 1350;
    var x = c.getContext("2d");
    var grad = x.createLinearGradient(0, 0, 0, 1350);
    grad.addColorStop(0, "#065f46"); grad.addColorStop(1, "#052e2b");
    x.fillStyle = grad; x.fillRect(0, 0, 1080, 1350);
    /* gold double frame + corner diamonds */
    x.strokeStyle = "#c9a227"; x.lineWidth = 6; x.strokeRect(48, 48, 984, 1254);
    x.lineWidth = 2; x.strokeRect(76, 76, 928, 1198);
    x.fillStyle = "#c9a227";
    [[48, 48], [1032, 48], [48, 1302], [1032, 1302]].forEach(function (p) {
      x.save(); x.translate(p[0], p[1]); x.rotate(Math.PI / 4);
      x.fillRect(-16, -16, 32, 32); x.restore();
    });
    /* faint eight-point stars */
    x.save(); x.globalAlpha = 0.08; x.fillStyle = "#ffffff";
    for (var i = 0; i < 26; i++) {
      var sx = 110 + (i * 173) % 860, sy = 130 + (i * 271) % 1100;
      x.save(); x.translate(sx, sy); x.rotate(i);
      x.fillRect(-26, -7, 52, 14); x.fillRect(-7, -26, 14, 52); x.restore();
    }
    x.restore();

    x.textAlign = "center"; x.direction = "rtl";
    function line(text, y, size, color, weight) {
      x.font = (weight || "700") + " " + size + "px Amiri, 'Traditional Arabic', serif";
      x.fillStyle = color; x.fillText(text, 540, y);
    }
    line("أَثَر", 215, 92, "#c9a227", "800");
    line(t("شهادة إتمام اختبار حفظ", "Memorization Test Certificate"), 320, 64, "#ffffff", "800");
    x.fillStyle = "#c9a227"; x.fillRect(390, 355, 300, 4);
    line(t("تشهد منصة أَثَر بأن", "ATHAR certifies that"), 450, 40, "#d9e8dd", "400");
    /* shrink long names to fit */
    var nameSize = 84;
    x.font = "800 " + nameSize + "px Amiri, serif";
    while (x.measureText(name).width > 880 && nameSize > 40) {
      nameSize -= 6;
      x.font = "800 " + nameSize + "px Amiri, serif";
    }
    line(name, 565, nameSize, "#f3d27a", "800");
    line(t("قد اجتاز اختبار الحفظ", "has passed the memorization test"), 650, 42, "#d9e8dd", "400");
    line(quiz.label, 725, 48, "#ffffff", "700");
    /* score medallion */
    x.beginPath(); x.arc(540, 905, 118, 0, Math.PI * 2);
    x.fillStyle = "#c9a227"; x.fill();
    x.beginPath(); x.arc(540, 905, 100, 0, Math.PI * 2);
    x.fillStyle = "#065f46"; x.fill();
    line(pct + "%", 935, 82, "#f3d27a", "800");
    line(t("أجاب عن " + quiz.score + " من " + quiz.questions.length + " أسئلة",
           quiz.score + " of " + quiz.questions.length + " questions"), 1095, 38, "#d9e8dd", "400");
    line(dateStr + (hijri ? "  ·  " + hijri : ""), 1165, 36, "#ffffff", "400");
    line(t("نور الأولين · أَثَر", "Noor al-Awwaleen · ATHAR"), 1245, 34, "#c9a227", "700");

    var box = quizPage.querySelector("[data-sp-cert-box]");
    if (!box) return;
    var url = c.toDataURL("image/png");
    box.innerHTML = '<img class="sp-cert sp-pop" alt="' +
      t("شهادة اختبار الحفظ", "Memorization certificate") + '" src="' + url + '">' +
      '<div style="text-align:center">' +
      '<a class="sp-btn" download="athar-hifz-certificate.png" href="' + url + '">' +
      t("تنزيل الشهادة ⬇", "Download certificate ⬇") + "</a>" +
      '<button type="button" class="sp-btn sp-gold" data-sp-share>' +
      t("مشاركة الشهادة", "Share certificate") + "</button></div>";
    var shareBtn = box.querySelector("[data-sp-share]");
    shareBtn.addEventListener("click", function () {
      c.toBlob(function (blob) {
        var file = null;
        try { file = new File([blob], "athar-hifz-certificate.png", { type: "image/png" }); }
        catch (e) { file = null; }
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file],
            title: t("شهادة اختبار الحفظ — أَثَر", "Memorization certificate — ATHAR"),
            text: t("اجتزت اختبار الحفظ في أَثَر بنتيجة " + pct + "% 🏅",
                    "I passed the ATHAR memorization test with " + pct + "% 🏅")
          }).catch(function () {});
        } else if (navigator.share) {
          navigator.share({ title: t("شهادة اختبار الحفظ — أَثَر", "Memorization certificate — ATHAR"),
            text: t("اجتزت اختبار الحفظ في أَثَر بنتيجة " + pct + "% 🏅",
                    "I passed the ATHAR memorization test with " + pct + "% 🏅"),
            url: location.href }).catch(function () {});
        } else {
          shareBtn.textContent = t("المشاركة غير متاحة هنا — نزّل الصورة وشاركها",
            "Sharing is unavailable here — download the image instead");
        }
      }, "image/png");
    });
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ================================================================
     6) وضع أطفال — big font, colours, tap counter, stars
     Adhkar below are copied verbatim (text, count, source) from the
     morning/evening adhkar already in app.js; only «سبحان الله وبحمده»
     uses a smaller kids' training goal, labelled as such (the sourced
     count, 100, stays written on the card).
     ================================================================ */
  var KIDS_ADHKAR = [
    { id: "raditu", goal: 3, color: "#e6f4ea",
      ar: "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا",
      en: "I am pleased with Allah as my Lord, Islam as my religion, and Muhammad ﷺ as my Prophet.",
      srcAr: "سنن أبي داود والترمذي · حصن المسلم",
      srcEn: "Sunan Abi Dawud & at-Tirmidhi · Hisn al-Muslim" },
    { id: "bismillah", goal: 3, color: "#fdf3d8",
      ar: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ",
      en: "In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, All-Knowing.",
      srcAr: "سنن أبي داود والترمذي وابن ماجه · حصن المسلم",
      srcEn: "Abu Dawud, at-Tirmidhi & Ibn Majah · Hisn al-Muslim" },
    { id: "kalimat", goal: 3, color: "#e8eefc",
      ar: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
      en: "I seek refuge in the perfect words of Allah from the evil of what He has created.",
      srcAr: "صحيح مسلم · حصن المسلم",
      srcEn: "Sahih Muslim · Hisn al-Muslim" },
    { id: "hasbi", goal: 7, color: "#fdeaf2",
      ar: "حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ، وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ",
      en: "Allah is sufficient for me; none worthy of worship but He. In Him I put my trust, and He is Lord of the Mighty Throne.",
      srcAr: "سنن أبي داود · حصن المسلم",
      srcEn: "Sunan Abi Dawud · Hisn al-Muslim" },
    { id: "subhan", goal: 10, color: "#e2f2f1",
      ar: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
      en: "Glory be to Allah and praise Him.",
      srcAr: "صحيح مسلم · حصن المسلم",
      srcEn: "Sahih Muslim · Hisn al-Muslim",
      noteAr: "هدف الأطفال للتدريب: 10 مرات — والعدد المأثور في الأذكار: 100 مرة.",
      noteEn: "Kids' training goal: 10 times — the sourced count in the adhkar is 100." }
  ];
  /* Simple titles over existing investigation/library content only. */
  var KIDS_STORY_TITLES = {
    "inv-hijra": { ar: "🌙 رحلة الهجرة إلى المدينة", en: "🌙 The Journey to Madinah", color: "#e8eefc" },
    "inv-salman": { ar: "🔎 سلمان يبحث عن النور", en: "🔎 Salman Searches for the Light", color: "#fdf3d8" },
    "inv-bilal": { ar: "🕌 بلال يقول: أحدٌ أحد", en: "🕌 Bilal Says: Ahadun Ahad", color: "#e6f4ea" }
  };
  var kidsOpen = null;
  function kidsState() {
    var today = new Date().toDateString();
    var st = lsGet(KIDS_KEY, { stars: 0, day: today, counts: {} });
    if (st.day !== today) { st.day = today; st.counts = {}; lsSet(KIDS_KEY, st); }
    return st;
  }
  function renderKids() {
    var st = kidsState();
    var d = data();
    var html = '<div class="sp-wrap sp-kids"><h2>' +
      t("🧒 وضع الأطفال", "🧒 Kids Mode") + '</h2><p class="sp-sub">' +
      t("أذكار قصيرة بعدّاد كبير، وقصص جميلة بخط كبير. أكمل الذكر واكسب نجمة ⭐",
        "Short adhkar with a big counter, and lovely stories in big letters. Finish a dhikr and earn a star ⭐") +
      '</p><div class="sp-stars" aria-live="polite">⭐ ' +
      t("نجومي: ", "My stars: ") + (st.stars || 0) + "</div>" +
      "<h3>" + t("🤲 أذكاري اليوم", "🤲 My adhkar today") + "</h3>";
    KIDS_ADHKAR.forEach(function (k) {
      var n = st.counts[k.id] || 0;
      var done = n >= k.goal;
      html += '<div class="sp-kcard" style="background:' + k.color + '">' +
        '<p class="sp-kdhikr" dir="rtl">' + esc(k.ar) + "</p>" +
        (lang() === "en" ? '<p class="sp-ksrc" dir="ltr">' + esc(k.en) + "</p>" : "") +
        '<p class="sp-ksrc">' + t("المصدر: ", "Source: ") +
        esc(lang() === "en" ? k.srcEn : k.srcAr) + "</p>" +
        (k.noteAr ? '<p class="sp-ksrc">' + esc(t(k.noteAr, k.noteEn)) + "</p>" : "") +
        '<button type="button" class="sp-tap' + (done ? " sp-done" : "") +
        '" data-sp-tap="' + k.id + '" aria-label="' +
        t("اضغط للعدّ", "Tap to count") + '">' + (done ? "⭐" : n) + "</button>" +
        '<p class="sp-kgoal">' + (done
          ? t("أحسنت! كسبت نجمة ⭐", "Well done! You earned a star ⭐")
          : t("اضغط حتى تصل إلى " + k.goal + " (" + n + " / " + k.goal + ")",
              "Tap until you reach " + k.goal + " (" + n + " / " + k.goal + ")")) +
        "</p></div>";
    });
    html += "<h3>" + t("📖 قصصي الجميلة", "📖 My lovely stories") + "</h3>";
    (d.investigations || []).forEach(function (inv) {
      var meta = KIDS_STORY_TITLES["inv-" + inv.id] ||
        { ar: inv.title, en: inv.title, color: "#e6f4ea" };
      var open = kidsOpen === inv.id;
      html += '<button type="button" class="sp-kstory" style="background:' +
        meta.color + '" data-sp-kstory="' + esc(inv.id) + '"><strong>' +
        esc(t(meta.ar, meta.en)) + "</strong><span>" + esc(inv.intro) + "</span></button>";
      if (open) {
        html += '<div class="sp-kcard" style="background:#fff">' +
          (inv.stages || []).map(function (s) {
            return '<p class="sp-kread">' + esc(s.explain) +
              ' <span class="sp-ksrc">' + t("المصدر: ", "Source: ") + esc(s.source) +
              "</span></p>";
          }).join("") +
          '<a class="sp-btn" href="#/investigations/' + esc(inv.id) + '">' +
          t("العب التحقيق كاملًا 🔍", "Play the full investigation 🔍") + "</a></div>";
      }
    });
    html += '<p class="sp-sub" style="text-align:center">' +
      t("تريد قصصًا أكثر؟", "Want more stories?") +
      ' <a href="#/stories">' + t("قصص الأنبياء والصحابة 📜", "Stories of the Prophets & Companions 📜") +
      "</a></p></div>";
    kidsPage.innerHTML = html;
  }
  kidsPage.addEventListener("click", function (e) {
    var tap = e.target.closest("[data-sp-tap]");
    if (tap) {
      var id = tap.getAttribute("data-sp-tap");
      var k = KIDS_ADHKAR.filter(function (x) { return x.id === id; })[0];
      var st = kidsState();
      var n = st.counts[id] || 0;
      if (n < k.goal) {
        n++; st.counts[id] = n;
        if (n >= k.goal) st.stars = (st.stars || 0) + 1;
        lsSet(KIDS_KEY, st);
        renderKids();
        var btn = kidsPage.querySelector('[data-sp-tap="' + id + '"]');
        if (btn && n >= k.goal) btn.classList.add("sp-pop");
      }
      return;
    }
    var story = e.target.closest("[data-sp-kstory]");
    if (story) {
      var sid = story.getAttribute("data-sp-kstory");
      kidsOpen = kidsOpen === sid ? null : sid;
      renderKids();
    }
  });

  /* ---------------- hub tiles + routing ---------------- */
  function tile(href, key, icon, title, sub) {
    var a = el("a", "home-tile sp-tile");
    a.href = href;
    a.setAttribute("data-sp-tile", key);
    a.innerHTML = '<span class="home-tile-ic">' + icon + "</span><strong>" +
      esc(title) + "</strong><small>" + esc(sub) + "</small>";
    return a;
  }
  function addTiles() {
    var learn = document.querySelector("#learn .hub-tiles");
    if (learn && !learn.querySelector('[data-sp-tile="stories"]')) {
      learn.appendChild(tile("#/stories", "stories", "📜",
        t("قصص الأنبياء والصحابة", "Prophets & Companions"),
        t("قصص موثقة بمصادرها من الموقع", "Sourced stories from the site")));
      learn.appendChild(tile("#/kids", "kids-learn", "🧒",
        t("وضع الأطفال", "Kids Mode"),
        t("أذكار وقصص بخط كبير ونجوم", "Big-letter adhkar, stories & stars")));
    }
    var worship = document.querySelector("#worship .hub-tiles");
    if (worship && !worship.querySelector('[data-sp-tile="quiz"]')) {
      worship.appendChild(tile("#/hifz-quiz", "quiz", "🏅",
        t("اختبار الحفظ والشهادة", "Memorization Test"),
        t("اختبر حفظك واصنع شهادتك", "Test your hifz, earn a certificate")));
      worship.appendChild(tile("#/kids", "kids-worship", "🧒",
        t("وضع الأطفال", "Kids Mode"),
        t("أذكار قصيرة بعدّاد ونجوم", "Short adhkar, counter & stars")));
    }
  }
  var PAGES = { "stories": storiesPage, "hifz-quiz": quizPage, "kids": kidsPage };
  var TITLES = {
    "stories": ["قصص الأنبياء والصحابة", "Stories of the Prophets & Companions"],
    "hifz-quiz": ["اختبار الحفظ والشهادة", "Memorization Test & Certificate"],
    "kids": ["وضع الأطفال", "Kids Mode"]
  };
  var renderedLang = null;
  function renderAll() {
    renderedLang = lang();
    renderStories();
    renderQuiz();
    renderKids();
    addTiles();
  }
  function route() {
    var h = (location.hash || "").replace(/^#\/?/, "").split("/")[0].split("?")[0];
    var page = PAGES[h];
    if (!page) {
      Object.keys(PAGES).forEach(function (k) { PAGES[k].classList.remove("active"); });
      return;
    }
    /* Show exclusively: app.js routes unknown pages to home, so we run after it. */
    document.querySelectorAll("[data-page]").forEach(function (p) {
      p.classList.remove("active");
    });
    page.classList.add("active");
    document.title = t(TITLES[h][0], TITLES[h][1]) + " · أَثَر";
    if (renderedLang !== lang()) renderAll();
    else if (h === "kids") renderKids(); /* refresh today's counts/stars */
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  function init() {
    var host = document.querySelector("main") || document.body;
    host.appendChild(storiesPage);
    host.appendChild(quizPage);
    host.appendChild(kidsPage);
    renderAll();
    window.addEventListener("hashchange", function () {
      /* Defer so app.js applyRoute runs first regardless of script order. */
      setTimeout(route, 0);
    });
    route();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else init();
})();
