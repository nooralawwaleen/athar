/* ATHAR — Hifz & recitation (hifz.js)
   Tarteel-inspired, original implementation: memorization mode
   (hide/reveal ayahs), ayah audio (Mishary Alafasy via AlQuran
   Cloud / cdn.islamic.network, attributed in UI), repeat ayah or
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
             audio: "athar-hifz-audio-cache" };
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
    var cache = lsGet(LS.audio, {}), key = s + ":" + a;
    if (cache[key]) return Promise.resolve(cache[key]);
    return fetch("https://api.alquran.cloud/v1/ayah/" + s + ":" + a + "/ar.alafasy")
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var url = j && j.data && j.data.audio;
        if (!url) throw new Error("no audio");
        cache[key] = url; lsSet(LS.audio, cache);
        return url;
      });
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
    if (sub) sub.textContent = "مشاري العفاسي · تكرار " +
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
    audioUrl(cur.s, cur.a).then(function (url) {
      audio.src = url; playing = true; updatePlayer();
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
  function homePanelHTML() {
    return '<div class="hf-card" id="hfHome">' +
      "<h3>الحفظ والتلاوة</h3>" +
      '<p class="hf-sub">احفظ آية آية: إخفاء وكشف، تكرار، تلاوة العفاسي، اقرأ وصحّح، وبحث بصوتك.</p>' +
      '<div id="hfPlanStats">' + planStatsHTML() + "</div>" +
      '<div class="hf-row"><label>هدفي اليومي <input class="hf-num" id="hfGoal" type="number" min="1" max="100" value="' +
      lsGet(LS.goal, 5) + '"> آية</label>' +
      '<button type="button" class="hf-btn" data-hf="goal-save">حفظ الهدف</button>' +
      '<button type="button" class="hf-btn hf-gold" data-hf="voice-search">🎙 ابحث بصوتك</button></div>' +
      '<div class="hf-result" id="hfHomeResult"></div>' +
      '<p class="hf-note">الصوت: مشاري العفاسي عبر AlQuran Cloud. «اقرأ وصحّح» مطابقة كلمات تقريبية، ليست تصحيح تجويد.</p></div>';
  }
  function readerPanelHTML() {
    var list = ayahs();
    var first = list.length ? refOf(list[0]).a : 1;
    var last = list.length ? refOf(list[list.length - 1]).a : 1;
    return '<div class="hf-card" id="hfReader">' +
      "<h3>الحفظ والتلاوة</h3>" +
      '<p class="hf-sub" id="hfSelLabel">المس أي آية لاختيارها، ثم شغّل أو سمّع.</p>' +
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
      '<div class="hf-result" id="hfResult"></div>' +
      '<p class="hf-note">«اقرأ وصحّح» مطابقة كلمات تقريبية بالتعرف الصوتي، ليست تصحيح تجويد متخصصًا. الصوت: مشاري العفاسي عبر AlQuran Cloud.</p></div>';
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
    if (!isReader && readerPanel) readerPanel.remove();
    if (isHome && !homePanel) {
      var tabs = sec.querySelector(".qr-tabs");
      if (tabs) tabs.insertAdjacentHTML("beforebegin", homePanelHTML());
    }
    if (!isHome && homePanel) homePanel.remove();
    if (isReader) decorateAyahs();
  }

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
