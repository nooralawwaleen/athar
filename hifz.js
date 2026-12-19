/* ATHAR — Hifz & recitation (hifz.js)
   Tarteel-inspired, original implementation: memorization mode
   (hide/reveal ayahs), ayah audio (selectable reciter via AlQuran
   Cloud / cdn.islamic.network, attributed in UI), per-ayah English
   translation (en.sahih) + tafsir al-muyassar (ar.muyassar),
   offline surah download (text + audio in Cache API), repeat ayah or
   range, approximate read-and-correct via Web Speech API Arabic
   recognition (word matching only — NOT tajweed AI), voice search,
   hifz plan (daily goal, memorized tracking, streak, fill-in-blank
   test) and calm mushaf reading themes.
   Enhances quran.js reader DOM; no Quran text is typed here. */
(function () {
  "use strict";
  if (window.__atharHifzLoaded) return;
  window.__atharHifzLoaded = true;

  var LS = { mem: "athar-hifz-memorized", goal: "athar-hifz-goal",
             days: "athar-hifz-days", theme: "athar-hifz-theme",
             audio: "athar-hifz-audio-cache",
             reciter: "athar-hifz-reciter",
             offline: "athar-quran-offline-surahs", extra: "athar-quran-extra-prefs" };
  var API = "https://api.alquran.cloud/v1";
  /* Verified live 2026-12-19 via api.alquran.cloud/v1/ayah/1:1/<id>
     and /v1/edition/format/audio. */
  var RECITERS = [
    { id: "ar.alafasy", name: "مشاري العفاسي" },
    { id: "ar.husary", name: "محمود خليل الحصري" },
    { id: "ar.minshawi", name: "محمد صديق المنشاوي" },
    { id: "ar.abdulbasitmurattal", name: "عبد الباسط عبد الصمد (مرتل)" }
  ];
  var EXTRA = {
    translation: { edition: "en.sahih", label: "الترجمة",
      source: "الترجمة: Saheeh International (en.sahih) عبر AlQuran Cloud", dir: "ltr" },
    tafsir: { edition: "ar.muyassar", label: "التفسير الميسر",
      source: "التفسير الميسر (ar.muyassar) عبر AlQuran Cloud", dir: "rtl" }
  };
  /* Tafsir/translation: OPTIONAL, closed by default (Saidmuhsin
     2026-12-19). Per-ayah toggle + reader switches; choice saved. */
  function extraPrefs() {
    var v = lsGet(LS.extra, {});
    return { translation: !!v.translation, tafsir: !!v.tafsir };
  }
  function setExtraPref(kind, on) {
    var v = extraPrefs(); v[kind] = !!on; lsSet(LS.extra, v); return v;
  }
  var AUDIO_CACHE = "athar-quran-audio", TEXT_CACHE = "athar-quran-text";
  function reciterId() {
    var id = lsGet(LS.reciter, "ar.alafasy");
    return RECITERS.some(function (r) { return r.id === id; }) ? id : "ar.alafasy";
  }
  function reciterName(id) {
    var r = RECITERS.filter(function (x) { return x.id === (id || reciterId()); })[0];
    return r ? r.name : "مشاري العفاسي";
  }
  function offlineIndex() { return lsGet(LS.offline, {}); }
  function lsGet(k, f) { try { var v = localStorage.getItem(k);
    return v == null ? f : JSON.parse(v); } catch (e) { return f; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;"); }
  function normalize(s) {
    return String(s || "")
      .replace(/[ً-ٰٟۖ-ۭـ]/g, "")
      .replace(/[إأآٱ]/g, "ا").replace(/ة/g, "ه")
      .replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .replace(/[^\u0600-\u06FF\s]/g, " ")
      .replace(/\s+/g, " ").trim();
  }
  function todayKey(offset) {
    var d = new Date(); d.setDate(d.getDate() + (offset || 0));
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") +
      "-" + String(d.getDate()).padStart(2, "0");
  }
  function memSet() { return lsGet(LS.mem, {}); }
  function streak() {
    var days = lsGet(LS.days, {}), n = 0, off = days[todayKey(0)] ? 0 : -1;
    while (days[todayKey(off - n)] > 0) n++;
    return n;
  }

  /* ---------- state ---------- */
  var selected = null;          /* {s,a,el} */
  var hideMode = false;
  var audio = new Audio(); audio.preload = "auto";
  var queue = [], qIndex = -1, repeatLeft = 0, repeatTotal = 1, playing = false;

  /* ---------- styles ---------- */
  function injectStyle() {
    if (document.getElementById("hf-style")) return;
    var st = document.createElement("style"); st.id = "hf-style";
    st.textContent = [
      ".hf-card{background:#fff;border:1px solid #e7dfc9;border-radius:22px;padding:16px;margin:14px 0;box-shadow:0 4px 18px rgba(5,46,43,.06)}",
      ".hf-card h3{margin:0 0 4px;color:#052E2B;font-size:19px}",
      ".hf-sub{color:#6b7a72;font-size:14px;margin:0 0 12px;line-height:1.7}",
      ".hf-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}",
      ".hf-btn{border:1px solid #d8e4dc;background:#f4f8f5;color:#052E2B;border-radius:999px;padding:10px 16px;font-size:15px;cursor:pointer;min-height:44px;font-family:inherit}",
      ".hf-btn:active{transform:scale(.98)}",
      ".hf-btn.hf-on{background:#065F46;color:#fff;border-color:#065F46}",
      ".hf-btn.hf-gold{background:#c9a227;color:#fff;border-color:#c9a227}",
      ".hf-num{width:64px;padding:10px;border:1px solid #d8e4dc;border-radius:12px;font-size:16px;text-align:center;font-family:inherit}",
      ".hf-sel{padding:10px;border:1px solid #d8e4dc;border-radius:12px;font-size:15px;font-family:inherit;background:#fff}",
      ".hf-progress{height:10px;background:#eef3ee;border-radius:999px;overflow:hidden;margin:8px 0}",
      ".hf-progress i{display:block;height:100%;background:linear-gradient(90deg,#065F46,#c9a227);border-radius:999px}",
      ".hf-stats{display:flex;gap:14px;flex-wrap:wrap;color:#40534a;font-size:14px}",
      ".hf-stats b{color:#052E2B;font-size:18px}",
      ".qr-ayah.hf-selected{outline:2px solid #c9a227;outline-offset:2px;border-radius:16px}",
      ".qr-ayah.hf-playing{background:#e9f5ee !important;border-radius:16px}",
      ".qr-ayah.hf-hidden .qr-ayah-text{filter:blur(9px);opacity:.45;user-select:none}",
      ".hf-mini{border:1px solid #d8e4dc;background:#fff;border-radius:999px;padding:5px 12px;font-size:13px;cursor:pointer;min-height:34px;font-family:inherit;color:#065F46}",
      ".hf-mini.hf-done{background:#065F46;color:#fff}",
      ".hf-player{position:fixed;left:12px;right:12px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:60;background:#052E2B;color:#fff;border-radius:20px;padding:12px 16px;display:none;align-items:center;gap:12px;box-shadow:0 10px 30px rgba(0,0,0,.25);max-width:640px;margin:0 auto}",
      ".hf-player.hf-show{display:flex}",
      ".hf-player button{background:rgba(255,255,255,.14);color:#fff;border:0;border-radius:50%;width:48px;height:48px;font-size:19px;cursor:pointer;flex:none}",
      ".hf-player .hf-pinfo{flex:1;min-width:0}",
      ".hf-player .hf-pinfo b{display:block;font-size:16px}",
      ".hf-player .hf-pinfo span{font-size:13px;opacity:.8}",
      ".hf-words{display:flex;flex-wrap:wrap;gap:6px;direction:rtl;margin:10px 0}",
      ".hf-word{padding:5px 12px;border-radius:999px;font-size:19px;line-height:1.8}",
      ".hf-word.ok{background:#e2f2e7;color:#065F46}",
      ".hf-word.miss{background:#fde8e8;color:#9b2226;text-decoration:line-through}",
      ".hf-blank{display:inline-block;min-width:64px;border-bottom:2px dashed #c9a227;color:transparent;user-select:none}",
      ".hf-result{font-size:16px;line-height:1.9;color:#243b32}",
      ".hf-note{font-size:13px;color:#8a7a4a;line-height:1.7}",
      ".hf-extra{margin:8px 0 4px;padding:10px 12px;background:#f7f3e4;border:1px solid #e7dfc9;border-radius:14px;font-size:16px;line-height:1.9;color:#243b32}",
      ".hf-extra[dir=ltr]{text-align:left;font-size:15px}",
      ".hf-extra .hf-src{display:block;margin-top:6px;font-size:12px;color:#8a7a4a}",
      ".hf-badge{display:inline-block;background:#065F46;color:#fff;border-radius:999px;padding:3px 12px;font-size:13px}",
      ".hf-offline-pill{position:fixed;top:calc(10px + env(safe-area-inset-top));inset-inline-start:12px;z-index:70;background:#9b2226;color:#fff;border-radius:999px;padding:7px 14px;font-size:13px;display:none;box-shadow:0 6px 20px rgba(0,0,0,.25)}",
      ".hf-offline-pill.hf-show{display:block}",
      ".hf-off-ayah{padding:10px 4px;border-bottom:1px solid #eee5cb}",
      ".hf-off-ayah p{margin:0 0 4px;font-size:26px;line-height:2.1;text-align:justify}",
      /* calm mushaf themes */
      "[data-page=quran].hf-theme-sepia{background:#f7eed8}",
      "[data-page=quran].hf-theme-sepia .qr-ayah{background:#fffaf0}",
      "[data-page=quran].hf-theme-dark{background:#0d1f1c;color:#e8f0ea}",
      "[data-page=quran].hf-theme-dark .qr-ayah{background:#14302a;color:#eef6f0}",
      "[data-page=quran].hf-theme-dark .qr-ayah-text{color:#eef6f0}",
      "[data-page=quran].hf-theme-dark .hf-card{background:#14302a;border-color:#1f463c;color:#eef6f0}",
      "[data-page=quran].hf-theme-dark .hf-card h3{color:#fff}",
      "[data-page=quran].hf-theme-dark .hf-sub{color:#b9cdc2}",
      "@media(min-width:768px){.hf-card{padding:22px}.hf-player{bottom:24px}}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function section() { return document.querySelector('[data-page="quran"]'); }
  function ayahs() {
    var sec = section(); if (!sec) return [];
    return Array.prototype.slice.call(sec.querySelectorAll(".qr-ayah"));
  }
  function refOf(el) { return { s: +el.getAttribute("data-s"),
    a: +el.getAttribute("data-a"), el: el }; }
  function ayahText(el) {
    var t = el.querySelector(".qr-ayah-text");
    return t ? t.textContent.replace(/﴿[^﴾]*﴾/g, "").trim() : "";
  }
  function select(el, scroll) {
    ayahs().forEach(function (x) { x.classList.remove("hf-selected"); });
    if (!el) { selected = null; return; }
    el.classList.add("hf-selected");
    selected = refOf(el);
    var lbl = document.getElementById("hfSelLabel");
    if (lbl) lbl.textContent = "الآية المختارة: " + selected.s + ":" + selected.a;
    if (scroll && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------- audio ---------- */
  function audioUrl(s, a) {
    var rid = reciterId();
    var cache = lsGet(LS.audio, {}), key = rid + ":" + s + ":" + a;
    /* legacy un-prefixed keys were Alafasy */
    if (cache[key]) return Promise.resolve(cache[key]);
    if (rid === "ar.alafasy" && cache[s + ":" + a])
      return Promise.resolve(cache[s + ":" + a]);
    var dl = offlineIndex()[s];
    if (dl && dl.reciter === rid && dl.audioUrls && dl.audioUrls[a - 1])
      return Promise.resolve(dl.audioUrls[a - 1]);
    return fetch(API + "/ayah/" + s + ":" + a + "/" + rid)
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var url = j && j.data && j.data.audio;
        if (!url) throw new Error("no audio");
        cache[key] = url; lsSet(LS.audio, cache);
        return url;
      });
  }
  var blobUrl = null;
  /* Prefer a playable blob from Cache API. cdn.islamic.network sends
     no CORS header (verified 2026-12-19), so downloads are stored
     no-cors/opaque and blob extraction may yield nothing; then fall
     back to the CDN URL, which the browser may serve from its HTTP
     cache (CDN sends max-age=6048000) while offline. */
  function resolveSrc(url) {
    if (!("caches" in window)) return Promise.resolve(url);
    return caches.open(AUDIO_CACHE)
      .then(function (c) { return c.match(url); })
      .then(function (res) {
        if (!res || res.type === "opaque") return url;
        return res.blob().then(function (b) {
          if (!b || !b.size) return url;
          if (blobUrl) URL.revokeObjectURL(blobUrl);
          blobUrl = URL.createObjectURL(b);
          return blobUrl;
        });
      })
      .catch(function () { return url; });
  }
  function showPlayer() {
    var p = document.getElementById("hfPlayer");
    if (p) p.classList.add("hf-show");
  }
  function updatePlayer() {
    var cur = queue[qIndex];
    var t = document.getElementById("hfPTitle"),
        sub = document.getElementById("hfPSub"),
        btn = document.getElementById("hfPPlay");
    if (t && cur) t.textContent = "سورة " + cur.s + " · آية " + cur.a;
    if (sub) sub.textContent = reciterName() + " · تكرار " +
      (repeatTotal - repeatLeft + 1) + "/" + repeatTotal +
      (queue.length > 1 ? " · " + (qIndex + 1) + "/" + queue.length : "");
    if (btn) btn.textContent = playing ? "❚❚" : "▶";
  }
  function playIndex(i) {
    if (i < 0 || i >= queue.length) { stopAudio(); return; }
    qIndex = i; repeatLeft = repeatTotal;
    var cur = queue[i];
    select(cur.el, false);
    ayahs().forEach(function (x) { x.classList.remove("hf-playing"); });
    if (cur.el) { cur.el.classList.add("hf-playing");
      if (cur.el.scrollIntoView) cur.el.scrollIntoView({ behavior: "smooth", block: "center" }); }
    showPlayer(); updatePlayer();
    audioUrl(cur.s, cur.a).then(resolveSrc).then(function (src) {
      audio.src = src; playing = true; updatePlayer();
      return audio.play();
    }).catch(function () {
      playing = false; updatePlayer();
      var sub = document.getElementById("hfPSub");
      if (sub) sub.textContent = "تعذّر تشغيل الصوت، تحقق من الاتصال";
    });
  }
  function stopAudio() {
    audio.pause(); playing = false; queue = []; qIndex = -1;
    ayahs().forEach(function (x) { x.classList.remove("hf-playing"); });
    var p = document.getElementById("hfPlayer");
    if (p) p.classList.remove("hf-show");
  }
  audio.addEventListener("ended", function () {
    repeatLeft--;
    if (repeatLeft > 0) {
      updatePlayer();
      audio.currentTime = 0; audio.play().catch(function () {});
    } else if (qIndex + 1 < queue.length) {
      playIndex(qIndex + 1);
    } else {
      playing = false; updatePlayer();
      ayahs().forEach(function (x) { x.classList.remove("hf-playing"); });
    }
  });
  function startPlayback(list) {
    if (!list.length) return;
    queue = list;
    var sel = document.getElementById("hfRepeat");
    repeatTotal = sel ? Math.max(1, parseInt(sel.value, 10) || 1) : 1;
    playIndex(0);
  }

  /* ---------- speech recognition ---------- */
  function recognizer() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    var r = new SR();
    r.lang = "ar-SA"; r.interimResults = false; r.maxAlternatives = 1;
    return r;
  }
  function listen(onText, onErr) {
    var r = recognizer();
    if (!r) { onErr("unsupported"); return; }
    var done = false;
    r.onresult = function (e) {
      done = true;
      onText(e.results[0][0].transcript || "");
    };
    r.onerror = function (e) { if (!done) onErr(e.error || "error"); };
    r.onend = function () { if (!done) onErr("no-speech"); };
    try { r.start(); } catch (e) { onErr("error"); }
  }
  function speechErrMsg(code) {
    if (code === "unsupported")
      return "التعرف الصوتي غير مدعوم في هذا المتصفح. جرّب سفاري أو كروم واسمح بالميكروفون.";
    if (code === "not-allowed" || code === "service-not-allowed")
      return "الميكروفون غير مسموح. فعّل إذن الميكروفون للموقع ثم حاول مجددًا.";
    return "لم أسمعك بوضوح، حاول مجددًا في مكان هادئ.";
  }

  /* ---------- panels ---------- */
  function planStatsHTML() {
    var mem = memSet(), total = Object.keys(mem).length;
    var goal = lsGet(LS.goal, 5);
    var days = lsGet(LS.days, {}), today = days[todayKey(0)] || 0;
    var pct = Math.min(100, Math.round(total / 6236 * 1000) / 10);
    return '<div class="hf-stats"><span><b>' + total + '</b> آية محفوظة</span>' +
      '<span><b>' + pct + '%</b> من المصحف</span>' +
      '<span><b>' + today + "/" + goal + '</b> هدف اليوم</span>' +
      '<span><b>' + streak() + '</b> يوم متتالٍ</span></div>' +
      '<div class="hf-progress"><i style="width:' + Math.min(100, today / Math.max(1, goal) * 100) + '%"></i></div>';
  }
  function reciterSelectHTML() {
    var cur = reciterId();
    return '<label>القارئ <select class="hf-sel hf-reciter-sel" aria-label="اختر القارئ">' +
      RECITERS.map(function (r) {
        return '<option value="' + r.id + '"' +
          (r.id === cur ? " selected" : "") + ">" + esc(r.name) + "</option>";
      }).join("") + "</select></label>";
  }
  function currentSurah() {
    var list = ayahs();
    return list.length ? refOf(list[0]).s : null;
  }
  function downloadRowHTML() {
    var s = currentSurah(), dl = s ? offlineIndex()[s] : null;
    var badge = dl
      ? ' <span class="hf-badge">✓ محمّلة دون اتصال · ' + esc(reciterName(dl.reciter)) +
        " · " + (dl.audioCount || 0) + "/" + (dl.numberOfAyahs || "?") + " آية صوتًا</span>" +
        ' <button type="button" class="hf-mini" data-hf="offline-delete">حذف التحميل</button>'
      : "";
    return '<div class="hf-row">' + reciterSelectHTML() +
      '<button type="button" class="hf-btn" data-hf="offline-download" id="hfDlBtn">⬇ حمّل السورة</button>' +
      '<span id="hfDlBadge">' + badge + "</span>" +
      '<span class="hf-note" id="hfNetStatus">' +
      (navigator.onLine ? "" : "غير متصل الآن") + "</span></div>" +
      '<div id="hfOfflineView"></div>';
  }
  function offlineLibraryHTML() {
    var idx = offlineIndex(), keys = Object.keys(idx);
    if (!keys.length)
      return '<p class="hf-note">المصحف دون اتصال: افتح أي سورة واضغط «حمّل السورة» لتقرأها وتسمعها دون إنترنت.</p>';
    return '<div class="hf-row"><b>سور محمّلة دون اتصال:</b>' +
      keys.sort(function (x, y) { return x - y; }).map(function (s) {
        var d = idx[s];
        return '<button type="button" class="hf-btn" data-hf="offline-open" data-s="' + s + '">' +
          "✓ " + esc(d.name || ("سورة " + s)) + "</button>";
      }).join("") + "</div>";
  }
  function homePanelHTML() {
    return '<div class="hf-card" id="hfHome">' +
      "<h3>الحفظ والتلاوة</h3>" +
      '<p class="hf-sub">احفظ آية آية: إخفاء وكشف، تكرار، تلاوة بأصوات قرّاء، ترجمة وتفسير، اقرأ وصحّح، وبحث بصوتك.</p>' +
      '<div class="hf-row">' + reciterSelectHTML() +
      '<span class="hf-note" id="hfNetStatus">' +
      (navigator.onLine ? "" : "غير متصل الآن") + "</span></div>" +
      offlineLibraryHTML() +
      '<div id="hfOfflineView"></div>' +
      '<div id="hfPlanStats">' + planStatsHTML() + "</div>" +
      '<div class="hf-row"><label>هدفي اليومي <input class="hf-num" id="hfGoal" type="number" min="1" max="100" value="' +
      lsGet(LS.goal, 5) + '"> آية</label>' +
      '<button type="button" class="hf-btn" data-hf="goal-save">حفظ الهدف</button>' +
      '<button type="button" class="hf-btn hf-gold" data-hf="voice-search">🎙 ابحث بصوتك</button></div>' +
      '<div class="hf-result" id="hfHomeResult"></div>' +
      '<p class="hf-note">الصوت والترجمة (Saheeh International) والتفسير الميسر عبر AlQuran Cloud. «اقرأ وصحّح» مطابقة كلمات تقريبية، ليست تصحيح تجويد.</p></div>';
  }
  function readerPanelHTML() {
    var list = ayahs();
    var first = list.length ? refOf(list[0]).a : 1;
    var last = list.length ? refOf(list[list.length - 1]).a : 1;
    return '<div class="hf-card" id="hfReader">' +
      "<h3>الحفظ والتلاوة</h3>" +
      '<p class="hf-sub" id="hfSelLabel">المس أي آية لاختيارها، ثم شغّل أو سمّع. الترجمة والتفسير اختياريان ومغلقان افتراضيًا؛ فعّلهما من الزر عند الآية ويُحفظ اختيارك.</p>' +
      downloadRowHTML() +
      '<div class="hf-row">' +
      '<button type="button" class="hf-btn hf-gold" data-hf="play-selected">▶ تلاوة الآية</button>' +
      '<button type="button" class="hf-btn" data-hf="play-all">▶ تلاوة الكل</button>' +
      '<label>تكرار <select class="hf-sel" id="hfRepeat">' +
      "<option>1</option><option>3</option><option>5</option><option>10</option></select></label>" +
      '<label>من <input class="hf-num" id="hfFrom" type="number" min="' + first + '" max="' + last + '" value="' + first + '"></label>' +
      '<label>إلى <input class="hf-num" id="hfTo" type="number" min="' + first + '" max="' + last + '" value="' + last + '"></label>' +
      '<button type="button" class="hf-btn" data-hf="play-range">▶ تلاوة المقطع</button></div>' +
      '<div class="hf-row">' +
      '<button type="button" class="hf-btn" data-hf="hide-toggle" id="hfHideBtn">وضع الحفظ: إخفاء الآيات</button>' +
      '<button type="button" class="hf-btn" data-hf="reveal-next">اكشف التالية</button>' +
      '<button type="button" class="hf-btn" data-hf="show-all">إظهار الكل</button>' +
      '<button type="button" class="hf-btn" data-hf="blank-test">اختبار الفراغات</button></div>' +
      '<div class="hf-row">' +
      '<button type="button" class="hf-btn hf-on" data-hf="read-correct">🎙 اقرأ وصحّح</button>' +
      '<button type="button" class="hf-btn" data-hf="voice-search">🎙 ابحث بصوتك</button>' +
      '<span>مصحف هادئ:</span>' +
      '<button type="button" class="hf-btn" data-hf="theme" data-theme="">فاتح</button>' +
      '<button type="button" class="hf-btn" data-hf="theme" data-theme="sepia">ورقي</button>' +
      '<button type="button" class="hf-btn" data-hf="theme" data-theme="dark">ليلي</button></div>' +
      '<div class="hf-row"><span>اختياري:</span>' +
      ["translation", "tafsir"].map(function (kind) {
        var on = extraPrefs()[kind];
        return '<button type="button" class="hf-btn' + (on ? " hf-on" : "") +
          '" data-hf="extra-toggle" data-kind="' + kind + '" aria-pressed="' + on + '">' +
          EXTRA[kind].label + ": " + (on ? "ظاهر" : "مخفي") + "</button>";
      }).join("") + "</div>" +
      '<div class="hf-result" id="hfResult"></div>' +
      '<p class="hf-note">«اقرأ وصحّح» مطابقة كلمات تقريبية بالتعرف الصوتي، ليست تصحيح تجويد متخصصًا. الصوت والترجمة (Saheeh International) والتفسير الميسر عبر AlQuran Cloud.</p></div>';
  }
  function playerHTML() {
    return '<div class="hf-player" id="hfPlayer" dir="rtl">' +
      '<button type="button" data-hf="p-prev" aria-label="السابقة">⏮</button>' +
      '<button type="button" data-hf="p-play" id="hfPPlay" aria-label="تشغيل/إيقاف">▶</button>' +
      '<button type="button" data-hf="p-next" aria-label="التالية">⏭</button>' +
      '<div class="hf-pinfo"><b id="hfPTitle">التلاوة</b><span id="hfPSub"></span></div>' +
      '<button type="button" data-hf="p-close" aria-label="إغلاق">✕</button></div>';
  }

  function applyTheme() {
    var sec = section(); if (!sec) return;
    var th = lsGet(LS.theme, "");
    sec.classList.remove("hf-theme-sepia", "hf-theme-dark");
    if (th) sec.classList.add("hf-theme-" + th);
  }
  function decorateAyahs() {
    var mem = memSet();
    ayahs().forEach(function (el) {
      var meta = el.querySelector(".qr-ayah-meta");
      if (!meta || meta.querySelector("[data-hf-mem]")) return;
      var r = refOf(el), key = r.s + ":" + r.a;
      var play = document.createElement("button");
      play.type = "button"; play.className = "hf-mini";
      play.setAttribute("data-hf-play", "1");
      play.textContent = "▶ استمع";
      var done = document.createElement("button");
      done.type = "button";
      done.className = "hf-mini" + (mem[key] ? " hf-done" : "");
      done.setAttribute("data-hf-mem", "1");
      done.textContent = mem[key] ? "✓ حفظتها" : "حفظتها؟";
      meta.appendChild(play); meta.appendChild(done);
      ["translation", "tafsir"].forEach(function (kind) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "hf-mini";
        b.setAttribute("data-hf-extra", kind);
        b.textContent = EXTRA[kind].label;
        b.setAttribute("aria-pressed", extraPrefs()[kind] ? "true" : "false");
        meta.appendChild(b);
        if (extraPrefs()[kind]) toggleExtra(el, kind, b, true);
      });
    });
  }
  function enhance() {
    var sec = section(); if (!sec) return;
    injectStyle(); applyTheme();
    if (!document.getElementById("hfPlayer")) {
      var wrap = document.createElement("div");
      wrap.innerHTML = playerHTML();
      document.body.appendChild(wrap.firstChild);
    }
    var isReader = !!sec.querySelector(".qr-ayah");
    var isHome = !!sec.querySelector(".qr-tabs");
    var readerPanel = document.getElementById("hfReader");
    var homePanel = document.getElementById("hfHome");
    if (isReader && !readerPanel) {
      var head = sec.querySelector(".qr-reader-head") || sec.firstElementChild;
      if (head) head.insertAdjacentHTML("afterend", readerPanelHTML());
      hideMode = false;
      if (!selected || !document.contains(selected.el)) {
        var first = ayahs()[0]; if (first) select(first, false);
      }
    }
    if (!document.getElementById("hfOfflinePill")) {
      var pill = document.createElement("div");
      pill.id = "hfOfflinePill"; pill.className = "hf-offline-pill";
      pill.setAttribute("dir", "rtl");
      pill.textContent = "غير متصل — تُعرض السور المحمّلة";
      document.body.appendChild(pill);
    }
    updateNetIndicator();
    /* quran.js may render only an error offline (no tabs/reader):
       still offer the downloaded-surah library. */
    if (!isReader && !isHome && !document.getElementById("hfOfflineCard") &&
        Object.keys(offlineIndex()).length) {
      sec.insertAdjacentHTML("afterbegin",
        '<div class="hf-card" id="hfOfflineCard"><h3>المصحف دون اتصال</h3>' +
        offlineLibraryHTML() + '<div id="hfOfflineView"></div></div>');
    }
    if (isReader || isHome) {
      var oc = document.getElementById("hfOfflineCard");
      if (oc) oc.remove();
    }
    if (!isReader && readerPanel) readerPanel.remove();
    if (isHome && !homePanel) {
      var tabs = sec.querySelector(".qr-tabs");
      if (tabs) tabs.insertAdjacentHTML("beforebegin", homePanelHTML());
    }
    if (!isHome && homePanel) homePanel.remove();
    if (isReader) decorateAyahs();
  }

  /* ---------- translation / tafsir / offline ---------- */
  var extraMem = {};
  function cachedJson(url) {
    if (extraMem[url]) return Promise.resolve(extraMem[url]);
    function store(j) { extraMem[url] = j; return j; }
    if (!("caches" in window))
      return fetch(url).then(function (r) { return r.json(); }).then(store);
    return caches.open(TEXT_CACHE).then(function (c) {
      return c.match(url).then(function (hit) {
        if (hit) return hit.json().then(store);
        return fetch(url).then(function (r) {
          var copy = r.clone();
          return r.json().then(function (j) {
            if (j && j.code === 200) c.put(url, copy).catch(function () {});
            return store(j);
          });
        });
      });
    });
  }
  function syncExtraSwitches() {
    document.querySelectorAll('[data-hf="extra-toggle"]').forEach(function (b) {
      var on = extraPrefs()[b.getAttribute("data-kind")];
      b.classList.toggle("hf-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = EXTRA[b.getAttribute("data-kind")].label + ": " + (on ? "ظاهر" : "مخفي");
    });
  }
  function applyExtraToAll(kind, on, exceptEl) {
    ayahs().forEach(function (el) {
      if (el === exceptEl) return;
      var btn = el.querySelector('[data-hf-extra="' + kind + '"]');
      var box = el.querySelector('.hf-extra[data-kind="' + kind + '"]');
      if (!btn) return;
      if (on && !box) toggleExtra(el, kind, btn, true);
      if (!on && box) toggleExtra(el, kind, btn, true);
    });
  }
  function toggleExtra(el, kind, btn, fromPref) {
    var r = refOf(el), cfg = EXTRA[kind];
    var box = el.querySelector('.hf-extra[data-kind="' + kind + '"]');
    if (box) {
      box.remove(); btn.classList.remove("hf-done");
      btn.setAttribute("aria-pressed", "false");
      if (!fromPref) { setExtraPref(kind, false); syncExtraSwitches(); applyExtraToAll(kind, false, el); }
      return;
    }
    if (!fromPref) { setExtraPref(kind, true); syncExtraSwitches(); applyExtraToAll(kind, true, el); }
    btn.setAttribute("aria-pressed", "true");
    btn.classList.add("hf-done"); btn.textContent = "…";
    cachedJson(API + "/ayah/" + r.s + ":" + r.a + "/" + cfg.edition)
      .then(function (j) {
        btn.textContent = cfg.label;
        var text = j && j.data && j.data.text;
        if (!text) throw new Error("empty");
        var div = document.createElement("div");
        div.className = "hf-extra"; div.setAttribute("data-kind", kind);
        div.setAttribute("dir", cfg.dir);
        if (cfg.dir === "ltr") div.setAttribute("lang", "en");
        div.innerHTML = esc(text) +
          '<span class="hf-src">' + esc(cfg.source) + "</span>";
        el.appendChild(div);
      })
      .catch(function () {
        btn.classList.remove("hf-done"); btn.textContent = cfg.label;
        result("تعذّر جلب " + cfg.label + "، تحقق من الاتصال.");
      });
  }
  function cacheAudioFile(url) {
    if (!("caches" in window)) return Promise.reject(new Error("no Cache API"));
    return caches.open(AUDIO_CACHE).then(function (c) {
      return c.match(url).then(function (hit) {
        if (hit) return true;
        /* CORS fetch first (playable blob if CDN ever allows it),
           then no-cors opaque store. */
        return fetch(url).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return c.put(url, r);
        }).catch(function () {
          return fetch(url, { mode: "no-cors" }).then(function (r) {
            return c.put(url, r);
          });
        }).then(function () { return true; });
      });
    });
  }
  function downloadSurah(btn) {
    var s = currentSurah();
    if (!s) { result("افتح سورة أولًا."); return; }
    if (!navigator.onLine) { result("أنت غير متصل؛ التحميل يحتاج إنترنت."); return; }
    var rid = reciterId();
    btn.disabled = true;
    var setBtn = function (t) { btn.textContent = t; };
    setBtn("جارٍ تحميل النص…");
    Promise.all([
      cachedJson(API + "/surah/" + s + "/quran-uthmani"),
      cachedJson(API + "/surah/" + s + "/" + rid)
    ]).then(function (res) {
      var text = res[0] && res[0].data, aud = res[1] && res[1].data;
      if (!text || !text.ayahs || !aud || !aud.ayahs)
        throw new Error("bad surah payload");
      var urls = aud.ayahs.map(function (x) { return x.audio; }).filter(Boolean);
      var done = 0, failed = 0;
      var chain = Promise.resolve();
      urls.forEach(function (url) {
        chain = chain.then(function () {
          return cacheAudioFile(url)
            .then(function () { done++; })
            .catch(function () { failed++; })
            .then(function () {
              setBtn("جارٍ التحميل " + (done + failed) + "/" + urls.length + "…");
            });
        });
      });
      return chain.then(function () {
        var idx = offlineIndex();
        idx[s] = { name: text.name, englishName: text.englishName,
          numberOfAyahs: text.numberOfAyahs, reciter: rid,
          audioUrls: urls, audioCount: done, failed: failed,
          downloadedAt: new Date().toISOString() };
        lsSet(LS.offline, idx);
        btn.disabled = false; setBtn("⬇ حمّل السورة");
        var badge = document.getElementById("hfDlBadge");
        if (badge) badge.innerHTML =
          ' <span class="hf-badge">✓ محمّلة دون اتصال · ' + esc(reciterName(rid)) +
          " · " + done + "/" + text.numberOfAyahs + " آية صوتًا</span>" +
          ' <button type="button" class="hf-mini" data-hf="offline-delete">حذف التحميل</button>';
        result("حُمّلت " + esc(text.name) + " (" + done + " ملف صوت" +
          (failed ? "، تعذّر " + failed : "") +
          "). ستجدها في «سور محمّلة دون اتصال».");
      });
    }).catch(function () {
      btn.disabled = false; setBtn("⬇ حمّل السورة");
      result("تعذّر تحميل السورة، تحقق من الاتصال وحاول مجددًا.");
    });
  }
  function deleteDownload() {
    var s = currentSurah(); if (!s) return;
    var idx = offlineIndex(), dl = idx[s];
    delete idx[s]; lsSet(LS.offline, idx);
    var badge = document.getElementById("hfDlBadge");
    if (badge) badge.innerHTML = "";
    if (dl && "caches" in window) {
      caches.open(AUDIO_CACHE).then(function (c) {
        (dl.audioUrls || []).forEach(function (u) { c.delete(u); });
      }).catch(function () {});
      caches.open(TEXT_CACHE).then(function (c) {
        c.delete(API + "/surah/" + s + "/quran-uthmani");
        if (dl.reciter) c.delete(API + "/surah/" + s + "/" + dl.reciter);
      }).catch(function () {});
    }
    result("حُذف تحميل السورة من هذا الجهاز.");
  }
  function renderOfflineSurah(s) {
    var view = document.getElementById("hfOfflineView");
    if (!view) return;
    view.innerHTML = '<p class="hf-note">جارٍ فتح السورة المحمّلة…</p>';
    cachedJson(API + "/surah/" + s + "/quran-uthmani").then(function (j) {
      var d = j && j.data;
      if (!d || !d.ayahs) throw new Error("not cached");
      var dl = offlineIndex()[s] || {};
      view.innerHTML = '<div class="hf-card" style="margin:10px 0">' +
        "<h3>" + esc(d.name) + ' <span class="hf-badge">دون اتصال</span></h3>' +
        '<p class="hf-sub">' + esc(reciterName(dl.reciter)) +
        " · النص: رسم عثماني (quran-uthmani) والصوت عبر AlQuran Cloud</p>" +
        '<div class="hf-row"><button type="button" class="hf-btn hf-gold" data-hf="offline-play-all" data-s="' +
        s + '">▶ تلاوة السورة</button>' +
        '<button type="button" class="hf-btn" data-hf="offline-close">إغلاق</button></div>' +
        d.ayahs.map(function (x) {
          return '<div class="hf-off-ayah"><p dir="rtl" lang="ar">' + esc(x.text) +
            " ﴿" + x.numberInSurah + "﴾</p>" +
            '<button type="button" class="hf-mini" data-hf="offline-play" data-s="' + s +
            '" data-a="' + x.numberInSurah + '">▶ استمع</button> ' +
            '<span class="hf-note">' + s + ":" + x.numberInSurah + "</span></div>";
        }).join("") + "</div>";
      view.scrollIntoView({ behavior: "smooth", block: "start" });
    }).catch(function () {
      view.innerHTML = '<p class="hf-note">هذه السورة غير محمّلة على هذا الجهاز بعد؛ حمّلها وأنت متصل.</p>';
    });
  }
  function updateNetIndicator() {
    var pill = document.getElementById("hfOfflinePill");
    if (pill) pill.classList.toggle("hf-show", !navigator.onLine);
    document.querySelectorAll("#hfNetStatus").forEach(function (el) {
      el.textContent = navigator.onLine ? "" : "غير متصل الآن — السور المحمّلة متاحة";
    });
  }
  window.addEventListener("online", updateNetIndicator);
  window.addEventListener("offline", updateNetIndicator);
  document.addEventListener("change", function (e) {
    if (!e.target.classList || !e.target.classList.contains("hf-reciter-sel")) return;
    lsSet(LS.reciter, e.target.value);
    document.querySelectorAll(".hf-reciter-sel").forEach(function (sel) {
      sel.value = e.target.value;
    });
    updatePlayer();
    result("القارئ الآن: " + esc(reciterName()) + " (عبر AlQuran Cloud).");
  });

  /* ---------- actions ---------- */
  function result(html) {
    var box = document.getElementById("hfResult") ||
      document.getElementById("hfHomeResult");
    if (box) box.innerHTML = html;
  }
  function toggleMemorized(el, btn) {
    var r = refOf(el), key = r.s + ":" + r.a;
    var mem = memSet(), days = lsGet(LS.days, {}), tk = todayKey(0);
    if (mem[key]) {
      delete mem[key];
      if (days[tk] > 0) days[tk]--;
      btn.classList.remove("hf-done"); btn.textContent = "حفظتها؟";
    } else {
      mem[key] = tk; days[tk] = (days[tk] || 0) + 1;
      btn.classList.add("hf-done"); btn.textContent = "✓ حفظتها";
    }
    lsSet(LS.mem, mem); lsSet(LS.days, days);
    var stats = document.getElementById("hfPlanStats");
    if (stats) stats.innerHTML = planStatsHTML();
  }
  function readCorrect() {
    if (!selected || !document.contains(selected.el)) {
      result("اختر آية أولًا باللمس عليها."); return;
    }
    var target = ayahText(selected.el);
    result("🎙 اقرأ الآية " + selected.s + ":" + selected.a + " الآن…");
    listen(function (spoken) {
      var targetWords = normalize(target).split(" ").filter(Boolean);
      var spokenWords = normalize(spoken).split(" ").filter(Boolean);
      var pool = spokenWords.slice(), ok = 0;
      var chips = targetWords.map(function (w) {
        var i = pool.indexOf(w);
        if (i >= 0) { pool.splice(i, 1); ok++;
          return '<span class="hf-word ok">' + esc(w) + "</span>"; }
        return '<span class="hf-word miss">' + esc(w) + "</span>";
      }).join("");
      var pct = targetWords.length
        ? Math.round(ok / targetWords.length * 100) : 0;
      result("<p>سمعتك تقول: «" + esc(spoken) + "»</p>" +
        '<div class="hf-words">' + chips + "</div>" +
        "<p><b>المطابقة التقريبية: " + pct + "%</b> (" + ok + "/" +
        targetWords.length + " كلمة). الأخضر سُمع، والأحمر لم يُسمع أو اختلف نطقه على التعرف الصوتي.</p>");
    }, function (code) { result(esc(speechErrMsg(code))); });
  }
  function voiceSearch() {
    result("🎙 قل جزءًا من الآية…");
    listen(function (spoken) {
      var q = normalize(spoken).split(" ").slice(0, 4).join(" ");
      if (q.length < 2) { result("لم أسمع كلمات كافية، حاول مجددًا."); return; }
      result("بحثت عن: «" + esc(spoken) + "»");
      location.hash = "#/quran/search/" + encodeURIComponent(q);
    }, function (code) { result(esc(speechErrMsg(code))); });
  }
  function blankTest() {
    if (!selected || !document.contains(selected.el)) {
      result("اختر آية أولًا باللمس عليها."); return;
    }
    var words = ayahText(selected.el).split(/\s+/).filter(Boolean);
    var html = words.map(function (w, i) {
      var hide = words.length > 3 && i % 3 === 2;
      return hide ? '<span class="hf-blank">' + esc(w) + "</span>"
                  : "<span>" + esc(w) + "</span>";
    }).join(" ");
    result('<p>سمّع الآية ' + selected.s + ":" + selected.a +
      ' وأكمل الفراغات:</p><p dir="rtl" style="font-size:26px;line-height:2.1">' +
      html + '</p><button type="button" class="hf-btn" data-hf="blank-reveal">اكشف الإجابة</button>' +
      '<p class="hf-answer" hidden dir="rtl" style="font-size:24px;line-height:2">' +
      esc(ayahText(selected.el)) + "</p>");
  }

  document.addEventListener("click", function (e) {
    var sec = section();
    var ayahEl = e.target.closest ? e.target.closest(".qr-ayah") : null;
    if (ayahEl && sec && sec.contains(ayahEl)) {
      select(ayahEl, false);
      if (hideMode && ayahEl.classList.contains("hf-hidden"))
        ayahEl.classList.remove("hf-hidden");
    }
    var playBtn = e.target.closest ? e.target.closest("[data-hf-play]") : null;
    if (playBtn && ayahEl) { startPlayback([refOf(ayahEl)]); return; }
    var memBtn = e.target.closest ? e.target.closest("[data-hf-mem]") : null;
    if (memBtn && ayahEl) { toggleMemorized(ayahEl, memBtn); return; }
    var extraBtn = e.target.closest ? e.target.closest("[data-hf-extra]") : null;
    if (extraBtn && ayahEl) {
      toggleExtra(ayahEl, extraBtn.getAttribute("data-hf-extra"), extraBtn);
      return;
    }

    var btn = e.target.closest ? e.target.closest("[data-hf]") : null;
    if (!btn) return;
    var action = btn.getAttribute("data-hf");
    if (action === "play-selected") {
      if (selected && document.contains(selected.el))
        startPlayback([selected]);
      else result("اختر آية أولًا باللمس عليها.");
    } else if (action === "play-all") {
      startPlayback(ayahs().map(refOf));
    } else if (action === "play-range") {
      var from = parseInt(document.getElementById("hfFrom").value, 10),
          to = parseInt(document.getElementById("hfTo").value, 10);
      var list = ayahs().map(refOf).filter(function (r) {
        return r.a >= Math.min(from, to) && r.a <= Math.max(from, to); });
      startPlayback(list);
    } else if (action === "hide-toggle") {
      hideMode = !hideMode;
      ayahs().forEach(function (el) {
        el.classList.toggle("hf-hidden", hideMode); });
      btn.classList.toggle("hf-on", hideMode);
      btn.textContent = hideMode ? "وضع الحفظ: مفعّل (المس الآية لكشفها)"
                                 : "وضع الحفظ: إخفاء الآيات";
    } else if (action === "reveal-next") {
      var hidden = ayahs().filter(function (el) {
        return el.classList.contains("hf-hidden"); })[0];
      if (hidden) { hidden.classList.remove("hf-hidden"); select(hidden, true); }
      else result("كل الآيات مكشوفة.");
    } else if (action === "show-all") {
      hideMode = false;
      ayahs().forEach(function (el) { el.classList.remove("hf-hidden"); });
      var hb = document.getElementById("hfHideBtn");
      if (hb) { hb.classList.remove("hf-on");
        hb.textContent = "وضع الحفظ: إخفاء الآيات"; }
    } else if (action === "read-correct") {
      readCorrect();
    } else if (action === "voice-search") {
      voiceSearch();
    } else if (action === "blank-test") {
      blankTest();
    } else if (action === "blank-reveal") {
      var ans = document.querySelector(".hf-answer");
      if (ans) ans.hidden = false;
    } else if (action === "extra-toggle") {
      var kind = btn.getAttribute("data-kind");
      var on = !extraPrefs()[kind];
      setExtraPref(kind, on); syncExtraSwitches(); applyExtraToAll(kind, on, null);
    } else if (action === "theme") {
      lsSet(LS.theme, btn.getAttribute("data-theme") || "");
      applyTheme();
    } else if (action === "goal-save") {
      var g = parseInt(document.getElementById("hfGoal").value, 10);
      lsSet(LS.goal, Math.min(100, Math.max(1, isNaN(g) ? 5 : g)));
      var stats = document.getElementById("hfPlanStats");
      if (stats) stats.innerHTML = planStatsHTML();
      result("حُفظ هدف الحفظ اليومي.");
    } else if (action === "p-play") {
      if (playing) { audio.pause(); playing = false; }
      else if (queue.length) { audio.play().catch(function () {}); playing = true; }
      updatePlayer();
    } else if (action === "p-next") {
      if (qIndex + 1 < queue.length) playIndex(qIndex + 1);
    } else if (action === "p-prev") {
      if (qIndex > 0) playIndex(qIndex - 1);
    } else if (action === "p-close") {
      stopAudio();
    } else if (action === "offline-download") {
      downloadSurah(btn);
    } else if (action === "offline-delete") {
      deleteDownload();
    } else if (action === "offline-open") {
      renderOfflineSurah(+btn.getAttribute("data-s"));
    } else if (action === "offline-close") {
      var view = document.getElementById("hfOfflineView");
      if (view) view.innerHTML = "";
    } else if (action === "offline-play") {
      /* play with the downloaded reciter, not necessarily current */
      var dl1 = offlineIndex()[+btn.getAttribute("data-s")];
      if (dl1 && dl1.reciter) { lsSet(LS.reciter, dl1.reciter);
        document.querySelectorAll(".hf-reciter-sel").forEach(function (sel) { sel.value = dl1.reciter; }); }
      startPlayback([{ s: +btn.getAttribute("data-s"),
        a: +btn.getAttribute("data-a"), el: null }]);
    } else if (action === "offline-play-all") {
      var sAll = +btn.getAttribute("data-s"), dlAll = offlineIndex()[sAll];
      if (dlAll && dlAll.reciter) { lsSet(LS.reciter, dlAll.reciter);
        document.querySelectorAll(".hf-reciter-sel").forEach(function (sel) { sel.value = dlAll.reciter; }); }
      var n = (dlAll && dlAll.numberOfAyahs) || 0, list = [];
      for (var i = 1; i <= n; i++) list.push({ s: sAll, a: i, el: null });
      startPlayback(list);
    }
  });

  /* quran.js re-renders innerHTML on route/tab change — observe. */
  function init() {
    injectStyle();
    var sec = section();
    if (sec && "MutationObserver" in window) {
      var pending = false;
      new MutationObserver(function () {
        if (pending) return; pending = true;
        setTimeout(function () { pending = false; enhance(); }, 60);
      }).observe(sec, { childList: true, subtree: false });
    }
    window.addEventListener("hashchange", function () {
      setTimeout(enhance, 120);
    });
    enhance();
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(init, 300); });
  else setTimeout(init, 300);
})();
