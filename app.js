(function () {
  "use strict";
  var C = window.ATHAR_CONFIG || {};
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  // ---------- Language (Arabic default, English toggle, saved) ----------
  var LANG = "ar";
  try { if (localStorage.getItem("athar-lang") === "en") LANG = "en"; } catch (e) {}
  var UI = {
    ar: {
      doc_title: "أَثَر | ATHAR — نور الأولين",
      doc_desc: "اكتشف التاريخ، حلّ اللغز، واترك أثرًا. تحقيقات وألعاب في التاريخ الإسلامي من نور الأولين.",
      nav_home: "الرئيسية", nav_inv: "التحقيقات", nav_games: "الألعاب", nav_lib: "المكتبة",
      nav_leaders: "المتصدرون", nav_profile: "ملفي", lang_btn: "English",
      eyebrow: "نور الأولين يقدّم",
      hero_h1: "هل أنت مستعد لاكتشاف<br>ما وراء الروايات؟",
      tagline: "Discover History. Solve the Mystery. Leave an أثر.",
      cta_start: "ابدأ أول تحقيق", cta_games: "ساحة الألعاب",
      daily_h: "⚡ تحدي اليوم", inv_h: "🔍 غرفة التحقيقات",
      inv_sub: "ملفات تاريخية موثقة بالمصادر. افتح الأدلة مرحلة بعد مرحلة واكسب 50 XP عند الإكمال.",
      games_h: "🎮 ساحة الألعاب", tab_quiz: "اختيار من متعدد", tab_order: "ترتيب الأحداث",
      tab_guess: "تخمين الشخصية", lib_h: "📚 المكتبة التاريخية", leaders_h: "🏆 قاعة المتصدرين",
      leaders_sub: "أسماء تجريبية للعرض حتى إطلاق المنافسة الحقيقية بين المسجلين.",
      profile_h: "👤 ملف المحقق", footer_tag: "سِيَرٌ تُروى بالنُّور 🌙",
      f_instagram: "إنستغرام", f_tiktok: "تيك توك", f_youtube: "يوتيوب", f_support: "ادعمنا",
      f_privacy: "سياسة الخصوصية",
      footer_note: "كل المحتوى التاريخي موثق بمصادره، ولا يُصوَّر الأنبياء عليهم السلام.",
      auth_title: "تسجيل الدخول إلى أَثَر",
      auth_note: "سجّل لحفظ تقدمك ونقاطك على كل أجهزتك، أو تابع كضيف.",
      google_btn: "الدخول بحساب جوجل", divider: "أو بالإيميل",
      email_ph: "البريد الإلكتروني", pass_ph: "كلمة المرور",
      login_btn: "دخول", signup_btn: "إنشاء حساب جديد", close_label: "إغلاق",
      sign_in: "تسجيل الدخول", my_account: "حسابي",
      levels: ["مبتدئ", "مستكشف", "باحث", "محقق", "مؤرخ", "حارس الأثر"],
      stat_inv: "تحقيقات موثقة", stat_games: "أنماط ألعاب", stat_lib: "مقالات بالمصادر",
      stat_titles: "ألقاب للمحققين", source: "المصدر",
      daily_prize: "الجائزة 20 XP", daily_ok_award: "أحسنت! +20 XP ⚡",
      daily_ok_done: "أحسنت! أخذت جائزة اليوم من قبل.",
      daily_wrong: "ليست الإجابة الصحيحة، حاول مرة أخرى.",
      minutes: "دقائق", open_file: "افتح الملف", completed: " ✅ مكتمل",
      file_closed: "🏅 أغلقت ملف: ", answered: "أجبت صحيحًا عن {a} من {b} أدلة.",
      got_xp: " حصلت على {n} XP.", already_done: " سبق أن أكملت هذا التحقيق.",
      close: "إغلاق", evidence: "الدليل {a} من {b}", correct: "✅ صحيح. ",
      finish_inv: "إنهاء التحقيق", next_evidence: "الدليل التالي",
      quiz_end: "انتهى الاختبار 🎯", your_score: "نتيجتك: {a} من {b}",
      daily_award_taken: " · جائزة اليوم مأخوذة", play_again: "العب مجددًا",
      question_of: "سؤال {a} من {b}",
      quiz_correct: "✅ أحسنت! +10 XP عند الإنهاء",
      quiz_wrong: "❌ الإجابة الصحيحة مظللة بالأخضر", next: "التالي",
      move_up: "أعلى", move_down: "أسفل", check_order: "تحقق من الترتيب",
      order_ok: "✅ ترتيب صحيح!", order_wrong: "❌ ليس بعد، راجع التسلسل وحاول مجددًا.",
      guess_end: "انتهت الجولة 🕵️", you_knew: "عرفت {a} من {b}",
      person_of: "شخصية {a} من {b}", who_am_i: "من أنا؟", more_clue: "دليل إضافي",
      knew_it: "✅ عرفته!",
      col_investigator: "المحقق", col_title: "اللقب", you: "أنت", guest: "ضيف",
      title_label: "اللقب: ", inv_done: "تحقيقات مكتملة: ",
      remaining: "باقي {n} XP للقب «{t}»", top_title: "وصلت أعلى لقب: حارس الأثر 🏆",
      logout: "تسجيل الخروج",
      guest_note: "أنت في وضع الضيف: تقدمك محفوظ على هذا الجهاز فقط. سجّل الدخول لحفظه في حسابك.",
      auth_not_enabled_note: "التسجيل لم يُفعَّل بعد في هذه النسخة (ينقص مفتاح Supabase العام في config.js). يمكنك اللعب كضيف الآن.",
      auth_not_enabled: "التسجيل غير مفعّل بعد في هذه النسخة.",
      signing_in: "جارٍ الدخول…", welcome_back: "أهلًا بعودتك 🌙",
      creating: "جارٍ إنشاء الحساب…",
      check_email: "تم! افتح بريدك واضغط رابط التأكيد ثم سجّل الدخول.",
      r_daily: "تحدي اليوم", r_inv: "إكمال تحقيق ", r_quiz: "اختبار تاريخي",
      r_order: "ترتيب الأحداث", r_guess: "تخمين الشخصية"
    },
    en: {
      doc_title: "ATHAR | أَثَر — Noor al-Awwaleen",
      doc_desc: "Discover history, solve the mystery, and leave your Athar. Source-backed investigations and games in Islamic history from Noor al-Awwaleen.",
      nav_home: "Home", nav_inv: "Investigations", nav_games: "Games", nav_lib: "Library",
      nav_leaders: "Leaderboard", nav_profile: "My Profile", lang_btn: "العربية",
      eyebrow: "Noor al-Awwaleen presents",
      hero_h1: "Are you ready to discover<br>what lies behind the narrations?",
      tagline: "Discover History. Solve the Mystery. Leave an أثر.",
      cta_start: "Start your first investigation", cta_games: "Gaming Arena",
      daily_h: "⚡ Daily Challenge", inv_h: "🔍 Investigation Room",
      inv_sub: "Historical case files backed by sources. Unlock the evidence stage by stage and earn 50 XP on completion.",
      games_h: "🎮 Gaming Arena", tab_quiz: "Multiple Choice", tab_order: "Order the Events",
      tab_guess: "Guess the Figure", lib_h: "📚 Historical Library", leaders_h: "🏆 Hall of Leaders",
      leaders_sub: "Demo names for display until the real competition among registered investigators launches.",
      profile_h: "👤 Investigator Profile", footer_tag: "Stories told in light 🌙",
      f_instagram: "Instagram", f_tiktok: "TikTok", f_youtube: "YouTube", f_support: "Support us",
      f_privacy: "Privacy Policy",
      footer_note: "All historical content is backed by its sources, and the prophets (peace be upon them) are never depicted.",
      auth_title: "Sign in to ATHAR",
      auth_note: "Sign in to save your progress and XP across all your devices, or continue as a guest.",
      google_btn: "Continue with Google", divider: "or with email",
      email_ph: "Email address", pass_ph: "Password",
      login_btn: "Sign in", signup_btn: "Create a new account", close_label: "Close",
      sign_in: "Sign in", my_account: "My Account",
      levels: ["Beginner", "Explorer", "Researcher", "Investigator", "Historian", "Guardian of Athar"],
      stat_inv: "Sourced investigations", stat_games: "Game modes", stat_lib: "Articles with sources",
      stat_titles: "Investigator titles", source: "Source",
      daily_prize: "Reward: 20 XP", daily_ok_award: "Well done! +20 XP ⚡",
      daily_ok_done: "Well done! You already claimed today's reward.",
      daily_wrong: "That is not the correct answer — try again.",
      minutes: "min", open_file: "Open the file", completed: " ✅ Completed",
      file_closed: "🏅 Case closed: ", answered: "You answered {a} of {b} clues correctly.",
      got_xp: " You earned {n} XP.", already_done: " You had already completed this investigation.",
      close: "Close", evidence: "Clue {a} of {b}", correct: "✅ Correct. ",
      finish_inv: "Finish the investigation", next_evidence: "Next clue",
      quiz_end: "Quiz complete 🎯", your_score: "Your score: {a} of {b}",
      daily_award_taken: " · today's reward already claimed", play_again: "Play again",
      question_of: "Question {a} of {b}",
      quiz_correct: "✅ Well done! +10 XP at the end",
      quiz_wrong: "❌ The correct answer is highlighted in green", next: "Next",
      move_up: "Move up", move_down: "Move down", check_order: "Check the order",
      order_ok: "✅ Correct order!", order_wrong: "❌ Not yet — review the sequence and try again.",
      guess_end: "Round complete 🕵️", you_knew: "You identified {a} of {b}",
      person_of: "Figure {a} of {b}", who_am_i: "Who am I?", more_clue: "Extra clue",
      knew_it: "✅ You got it!",
      col_investigator: "Investigator", col_title: "Title", you: "You", guest: "Guest",
      title_label: "Title: ", inv_done: "Investigations completed: ",
      remaining: "{n} XP to the title “{t}”", top_title: "You reached the highest title: Guardian of Athar 🏆",
      logout: "Sign out",
      guest_note: "You are in guest mode: your progress is saved on this device only. Sign in to save it to your account.",
      auth_not_enabled_note: "Registration is not enabled yet in this version (the public Supabase key is missing in config.js). You can play as a guest now.",
      auth_not_enabled: "Registration is not enabled yet in this version.",
      signing_in: "Signing in…", welcome_back: "Welcome back 🌙",
      creating: "Creating your account…",
      check_email: "Done! Open your email, tap the confirmation link, then sign in.",
      r_daily: "Daily challenge", r_inv: "Completed investigation: ", r_quiz: "History quiz",
      r_order: "Ordering the events", r_guess: "Guess the figure"
    }
  };
  function t(k) { return UI[LANG][k]; }
  function fmt(s, a, b, n, tt) {
    return s.replace("{a}", a).replace("{b}", b).replace("{n}", n).replace("{t}", tt);
  }
  function data() {
    return (LANG === "en" && window.ATHAR_DATA_EN) ? window.ATHAR_DATA_EN : window.ATHAR_DATA;
  }
  var D = data();

  // ---------- Supabase (optional until anon key is pasted) ----------
  var sb = null, user = null;
  var configured = C.supabaseAnonKey && C.supabaseAnonKey.indexOf("REPLACE_") !== 0;
  if (configured && window.supabase) {
    sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey);
  }

  // ---------- Local state (guest mode + cache) ----------
  var store = {
    get: function () { try { return JSON.parse(localStorage.getItem("athar") || "{}"); } catch (e) { return {}; } },
    set: function (v) { localStorage.setItem("athar", JSON.stringify(v)); }
  };
  var state = store.get();
  state.xp = state.xp || 0; state.done = state.done || {}; state.awarded = state.awarded || {};
  function save() { store.set(state); renderXp(); renderProfile(); renderLeaders(); }
  function level(xp) {
    var names = t("levels");
    var levels = [[0, names[0]], [100, names[1]], [250, names[2]], [500, names[3]], [900, names[4]], [1400, names[5]]];
    var cur = levels[0], next = null;
    for (var i = 0; i < levels.length; i++) { if (xp >= levels[i][0]) cur = levels[i]; else { next = levels[i]; break; } }
    return { name: cur[1], floor: cur[0], next: next };
  }
  function renderXp() { $("#xpPill").textContent = "⭐ " + state.xp + " XP · " + level(state.xp).name; }

  function award(key, amount, reason) {
    if (state.awarded[key]) return false;
    state.awarded[key] = true; state.xp += amount; save();
    if (sb && user) {
      sb.from("xp_transactions").insert({ user_id: user.id, amount: amount, reason: reason, source_key: key })
        .then(function () {}, function () {});
      sb.from("progress").upsert({ user_id: user.id, item_key: key, status: "completed", score: amount,
        completed_at: new Date().toISOString() }, { onConflict: "user_id,item_key" })
        .then(function () {}, function () {});
    }
    return true;
  }

  // ---------- Static texts ----------
  function applyStatic() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === "en" ? "ltr" : "rtl";
    document.title = t("doc_title");
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", t("doc_desc"));
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.innerHTML = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph")));
    });
    $("#langBtn").textContent = t("lang_btn");
    $("#authClose").setAttribute("aria-label", t("close_label"));
    $("#authNote").textContent = t("auth_note");
    $("#authBtn").textContent = user ? t("my_account") : t("sign_in");
  }

  // ---------- Home stats ----------
  function renderHomeStats() {
    $("#homeStats").innerHTML =
      '<div class="stat"><b>' + D.investigations.length + "</b>" + t("stat_inv") + "</div>" +
      '<div class="stat"><b>3</b>' + t("stat_games") + "</div>" +
      '<div class="stat"><b>' + D.library.length + "</b>" + t("stat_lib") + "</div>" +
      '<div class="stat"><b>6</b>' + t("stat_titles") + "</div>";
  }

  // ---------- Daily challenge (deterministic by date) ----------
  function renderDaily() {
    var day = Math.floor(Date.now() / 86400000);
    var item = D.quiz[day % D.quiz.length];
    var key = "daily-" + day;
    $("#dailyCard").innerHTML = "<h3>" + esc(item.q) + "</h3>" +
      '<div class="options">' + item.options.map(function (o, i) {
        return '<button class="option" data-i="' + i + '">' + esc(o) + "</button>"; }).join("") + "</div>" +
      '<div class="feedback hidden"></div><p class="source">' + t("source") + ": " + esc(item.source) +
      " · " + t("daily_prize") + "</p>";
    $("#dailyCard").querySelectorAll(".option").forEach(function (btn) {
      btn.onclick = function () {
        var ok = +btn.dataset.i === item.answer;
        btn.classList.add(ok ? "correct" : "wrong");
        var fb = $("#dailyCard .feedback"); fb.classList.remove("hidden");
        fb.textContent = ok ? (award(key, 20, t("r_daily")) ? t("daily_ok_award") : t("daily_ok_done"))
                            : t("daily_wrong");
      };
    });
  }

  // ---------- Investigations ----------
  function renderInvGrid() {
    $("#invGrid").innerHTML = D.investigations.map(function (inv) {
      var done = state.done[inv.id] ? t("completed") : "";
      return '<div class="card"><span class="badge">' + esc(inv.level) + '</span><span class="badge">' +
        inv.minutes + " " + t("minutes") + '</span><span class="badge">' + inv.xp + ' XP</span><h3>' + esc(inv.title) +
        "</h3><p>" + esc(inv.intro) + '</p><button class="btn gold" data-inv="' + inv.id + '">' + t("open_file") + done + "</button></div>";
    }).join("");
    $("#invGrid").querySelectorAll("[data-inv]").forEach(function (b) {
      b.onclick = function () { playInvestigation(b.dataset.inv); };
    });
  }

  function playInvestigation(id) {
    var inv = D.investigations.filter(function (x) { return x.id === id; })[0];
    var stage = 0, correct = 0, box = $("#invPlay");
    function render() {
      if (stage >= inv.stages.length) {
        state.done[inv.id] = true;
        var got = award("inv-" + inv.id, inv.xp, t("r_inv") + inv.title);
        box.innerHTML = '<div class="card"><h3>' + t("file_closed") + esc(inv.title) + "</h3><p>" +
          fmt(t("answered"), correct, inv.stages.length) +
          (got ? fmt(t("got_xp"), null, null, inv.xp) : t("already_done")) +
          '</p><button class="btn" onclick="document.getElementById(\'invPlay\').innerHTML=\'\'">' + t("close") + "</button></div>";
        save(); renderInvGrid(); box.scrollIntoView({ behavior: "smooth" }); return;
      }
      var s = inv.stages[stage];
      box.innerHTML = '<div class="card"><span class="badge">' + fmt(t("evidence"), stage + 1, inv.stages.length) +
        "</span><h3>" + esc(inv.title) + "</h3><p>" + esc(s.clue) + "</p><p><strong>" + esc(s.q) + '</strong></p>' +
        '<div class="options">' + s.options.map(function (o, i) {
          return '<button class="option" data-i="' + i + '">' + esc(o) + "</button>"; }).join("") + "</div>" +
        '<div class="feedback hidden"></div><p class="source">' + t("source") + ": " + esc(s.source) + "</p></div>";
      box.scrollIntoView({ behavior: "smooth" });
      box.querySelectorAll(".option").forEach(function (btn) {
        btn.onclick = function () {
          var ok = +btn.dataset.i === s.answer;
          if (ok) correct++;
          btn.classList.add(ok ? "correct" : "wrong");
          box.querySelectorAll(".option")[s.answer].classList.add("correct");
          var fb = box.querySelector(".feedback"); fb.classList.remove("hidden");
          fb.innerHTML = (ok ? t("correct") : "❌ ") + esc(s.explain) +
            ' <button class="btn gold" id="nextStage">' + (stage + 1 === inv.stages.length ? t("finish_inv") : t("next_evidence")) + "</button>";
          box.querySelectorAll(".option").forEach(function (o) { o.disabled = true; });
          $("#nextStage").onclick = function () { stage++; render(); };
        };
      });
    }
    render();
  }

  // ---------- Games ----------
  var gameArea = $("#gameArea"), currentGame = "quiz";
  function quizGame() {
    var i = 0, score = 0;
    function render() {
      if (i >= D.quiz.length) {
        var got = award("quiz-" + new Date().toDateString(), score * 10, t("r_quiz"));
        gameArea.innerHTML = "<h3>" + t("quiz_end") + "</h3><p>" + fmt(t("your_score"), score, D.quiz.length) +
          (got ? " · +" + score * 10 + " XP" : t("daily_award_taken")) +
          '</p><button class="btn gold" id="again">' + t("play_again") + "</button>";
        $("#again").onclick = quizGame; return;
      }
      var item = D.quiz[i];
      gameArea.innerHTML = '<span class="badge">' + fmt(t("question_of"), i + 1, D.quiz.length) + "</span><h3>" + esc(item.q) +
        '</h3><div class="options">' + item.options.map(function (o, j) {
          return '<button class="option" data-i="' + j + '">' + esc(o) + "</button>"; }).join("") +
        '</div><div class="feedback hidden"></div><p class="source">' + t("source") + ": " + esc(item.source) + "</p>";
      gameArea.querySelectorAll(".option").forEach(function (btn) {
        btn.onclick = function () {
          var ok = +btn.dataset.i === item.answer; if (ok) score++;
          btn.classList.add(ok ? "correct" : "wrong");
          gameArea.querySelectorAll(".option")[item.answer].classList.add("correct");
          var fb = gameArea.querySelector(".feedback"); fb.classList.remove("hidden");
          fb.innerHTML = (ok ? t("quiz_correct") : t("quiz_wrong")) +
            ' <button class="btn gold" id="nextQ">' + t("next") + "</button>";
          gameArea.querySelectorAll(".option").forEach(function (o) { o.disabled = true; });
          $("#nextQ").onclick = function () { i++; render(); };
        };
      });
    }
    render();
  }
  function orderGame() {
    var items = D.ordering.items.slice().sort(function () { return Math.random() - 0.5; });
    function render(msg) {
      gameArea.innerHTML = "<h3>" + esc(D.ordering.title) + "</h3>" + items.map(function (it, i) {
        return '<div class="order-item"><span>' + esc(it.label) + '</span><span class="moves">' +
          '<button data-m="-1" data-i="' + i + '" aria-label="' + t("move_up") + '">↑</button>' +
          '<button data-m="1" data-i="' + i + '" aria-label="' + t("move_down") + '">↓</button></span></div>';
      }).join("") + (msg || "") +
        '<button class="btn gold" id="checkOrder">' + t("check_order") + "</button>" +
        '<p class="source">' + t("source") + ": " + esc(D.ordering.source) + "</p>";
      gameArea.querySelectorAll("[data-m]").forEach(function (b) {
        b.onclick = function () {
          var i = +b.dataset.i, j = i + (+b.dataset.m);
          if (j < 0 || j >= items.length) return;
          var tmp = items[i]; items[i] = items[j]; items[j] = tmp; render();
        };
      });
      $("#checkOrder").onclick = function () {
        var ok = items.every(function (it, i) { return i === 0 || items[i - 1].year < it.year; });
        if (ok) {
          var got = award("order-" + new Date().toDateString(), 30, t("r_order"));
          render('<div class="feedback">' + t("order_ok") + (got ? " +30 XP" : "") + "</div>");
        } else render('<div class="feedback">' + t("order_wrong") + "</div>");
      };
    }
    render();
  }
  function guessGame() {
    var i = 0, shown = 1, score = 0;
    function render() {
      if (i >= D.guess.length) {
        var got = award("guess-" + new Date().toDateString(), score * 10, t("r_guess"));
        gameArea.innerHTML = "<h3>" + t("guess_end") + "</h3><p>" + fmt(t("you_knew"), score, D.guess.length) +
          (got ? " · +" + score * 10 + " XP" : "") + '</p><button class="btn gold" id="again">' + t("play_again") + "</button>";
        $("#again").onclick = guessGame; return;
      }
      var item = D.guess[i];
      gameArea.innerHTML = '<span class="badge">' + fmt(t("person_of"), i + 1, D.guess.length) + "</span><h3>" + t("who_am_i") + "</h3><ul>" +
        item.clues.slice(0, shown).map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" +
        (shown < item.clues.length ? '<button class="btn ghost" id="moreClue">' + t("more_clue") + "</button>" : "") +
        '<div class="options">' + item.options.map(function (o, j) {
          return '<button class="option" data-i="' + j + '">' + esc(o) + "</button>"; }).join("") +
        '</div><div class="feedback hidden"></div><p class="source">' + t("source") + ": " + esc(item.source) + "</p>";
      var more = $("#moreClue"); if (more) more.onclick = function () { shown++; render(); };
      gameArea.querySelectorAll(".option").forEach(function (btn) {
        btn.onclick = function () {
          var ok = +btn.dataset.i === item.answer; if (ok) score++;
          btn.classList.add(ok ? "correct" : "wrong");
          gameArea.querySelectorAll(".option")[item.answer].classList.add("correct");
          var fb = gameArea.querySelector(".feedback"); fb.classList.remove("hidden");
          fb.innerHTML = (ok ? t("knew_it") : "❌") + ' <button class="btn gold" id="nextG">' + t("next") + "</button>";
          gameArea.querySelectorAll(".option").forEach(function (o) { o.disabled = true; });
          $("#nextG").onclick = function () { i++; shown = 1; render(); };
        };
      });
    }
    render();
  }
  var games = { quiz: quizGame, order: orderGame, guess: guessGame };
  document.querySelectorAll(".tab").forEach(function (tab) {
    tab.onclick = function () {
      document.querySelectorAll(".tab").forEach(function (x) { x.classList.remove("active"); });
      tab.classList.add("active"); currentGame = tab.dataset.game; games[currentGame]();
    };
  });

  // ---------- Library ----------
  function renderLibrary() {
    $("#libGrid").innerHTML = D.library.map(function (a) {
      return '<div class="card"><span class="badge">' + esc(a.cat) + "</span><h3>" + esc(a.title) +
        "</h3><p>" + esc(a.body) + '</p><p class="source">' + t("source") + ": " + esc(a.source) + "</p></div>";
    }).join("");
  }

  // ---------- Leaders & profile ----------
  function renderLeaders() {
    var rows = D.demoLeaders.concat([{ name: t("you"), xp: state.xp, me: true }])
      .sort(function (a, b) { return b.xp - a.xp; });
    $("#leaderCard").innerHTML = "<table><tr><th>#</th><th>" + t("col_investigator") + "</th><th>XP</th><th>" + t("col_title") + "</th></tr>" +
      rows.map(function (r, i) {
        return '<tr class="' + (r.me ? "me" : "") + '"><td>' + (i + 1) + "</td><td>" + esc(r.name) +
          "</td><td>" + r.xp + "</td><td>" + level(r.xp).name + "</td></tr>";
      }).join("") + "</table>";
  }
  function renderProfile() {
    var lv = level(state.xp);
    var pct = lv.next ? Math.min(100, Math.round((state.xp - lv.floor) / (lv.next[0] - lv.floor) * 100)) : 100;
    var doneCount = Object.keys(state.done).length;
    $("#profileCard").innerHTML =
      "<h3>" + (user ? esc(user.email) : t("guest")) + "</h3>" +
      '<span class="badge">' + t("title_label") + lv.name + '</span><span class="badge">' + state.xp + ' XP</span>' +
      '<span class="badge">' + t("inv_done") + doneCount + "</span>" +
      '<div class="progress-bar"><i style="width:' + pct + '%"></i></div>' +
      "<p>" + (lv.next ? fmt(t("remaining"), null, null, lv.next[0] - state.xp, lv.next[1]) : t("top_title")) + "</p>" +
      (user ? '<button class="btn" id="logoutBtn">' + t("logout") + "</button>"
            : '<p class="muted">' + t("guest_note") + "</p>");
    var lo = $("#logoutBtn");
    if (lo) lo.onclick = function () { sb.auth.signOut().then(function () { location.reload(); }); };
  }

  // ---------- Render all / language switch ----------
  function renderAll() {
    D = data();
    applyStatic(); renderXp(); renderHomeStats(); renderDaily(); renderInvGrid();
    $("#invPlay").innerHTML = "";
    games[currentGame](); renderLibrary(); renderLeaders(); renderProfile();
  }
  $("#langBtn").onclick = function () {
    LANG = LANG === "en" ? "ar" : "en";
    try { localStorage.setItem("athar-lang", LANG); } catch (e) {}
    $("#authMsg").textContent = "";
    renderAll();
  };

  // ---------- Auth ----------
  var modal = $("#authModal"), msg = $("#authMsg");
  $("#authBtn").onclick = function () {
    if (user) { document.getElementById("profile").scrollIntoView({ behavior: "smooth" }); return; }
    if (!sb) { msg.textContent = ""; $("#authNote").textContent = t("auth_not_enabled_note"); }
    modal.classList.remove("hidden");
  };
  $("#authClose").onclick = function () { modal.classList.add("hidden"); };
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.add("hidden"); });
  $("#googleBtn").onclick = function () {
    if (!sb) { msg.textContent = t("auth_not_enabled"); return; }
    sb.auth.signInWithOAuth({ provider: "google",
      options: { redirectTo: location.origin + location.pathname } })
      .then(function (r) { if (r.error) msg.textContent = r.error.message; });
  };
  $("#authForm").onsubmit = function (e) {
    e.preventDefault(); if (!sb) { msg.textContent = t("auth_not_enabled"); return; }
    msg.textContent = t("signing_in");
    sb.auth.signInWithPassword({ email: $("#authEmail").value, password: $("#authPassword").value })
      .then(function (r) { msg.textContent = r.error ? r.error.message : t("welcome_back"); if (!r.error) modal.classList.add("hidden"); });
  };
  $("#signupBtn").onclick = function () {
    if (!sb) { msg.textContent = t("auth_not_enabled"); return; }
    msg.textContent = t("creating");
    sb.auth.signUp({ email: $("#authEmail").value, password: $("#authPassword").value,
      options: { emailRedirectTo: location.origin + location.pathname } })
      .then(function (r) { msg.textContent = r.error ? r.error.message : t("check_email"); });
  };

  function onUser(u) {
    user = u;
    $("#authBtn").textContent = u ? t("my_account") : t("sign_in");
    renderProfile();
    if (sb && u) { // pull saved progress/XP and merge with local
      sb.from("xp_transactions").select("amount,source_key").eq("user_id", u.id).then(function (r) {
        if (r.data) {
          var total = r.data.reduce(function (s, x) { return s + x.amount; }, 0);
          r.data.forEach(function (x) { if (x.source_key) state.awarded[x.source_key] = true; });
          if (total > state.xp) state.xp = total;
          save();
        }
      }, function () {});
      sb.from("progress").select("item_key,status").eq("user_id", u.id).then(function (r) {
        if (r.data) r.data.forEach(function (p) {
          if (p.item_key.indexOf("inv-") === 0 && p.status === "completed") state.done[p.item_key.slice(4)] = true;
        });
        save(); renderInvGrid();
      }, function () {});
    }
  }
  if (sb) {
    sb.auth.getSession().then(function (r) { onUser(r.data.session ? r.data.session.user : null); });
    sb.auth.onAuthStateChange(function (_e, session) { onUser(session ? session.user : null); });
  }
  renderAll();
})();
