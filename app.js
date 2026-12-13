(function () {
  "use strict";
  var D = window.ATHAR_DATA, C = window.ATHAR_CONFIG || {};
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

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
    var levels = [[0, "مبتدئ"], [100, "مستكشف"], [250, "باحث"], [500, "محقق"], [900, "مؤرخ"], [1400, "حارس الأثر"]];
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

  // ---------- Home stats ----------
  $("#homeStats").innerHTML =
    '<div class="stat"><b>' + D.investigations.length + '</b>تحقيقات موثقة</div>' +
    '<div class="stat"><b>3</b>أنماط ألعاب</div>' +
    '<div class="stat"><b>' + D.library.length + '</b>مقالات بالمصادر</div>' +
    '<div class="stat"><b>6</b>ألقاب للمحققين</div>';

  // ---------- Daily challenge (deterministic by date) ----------
  (function daily() {
    var day = Math.floor(Date.now() / 86400000);
    var item = D.quiz[day % D.quiz.length];
    var key = "daily-" + day;
    $("#dailyCard").innerHTML = "<h3>" + esc(item.q) + "</h3>" +
      '<div class="options">' + item.options.map(function (o, i) {
        return '<button class="option" data-i="' + i + '">' + esc(o) + "</button>"; }).join("") + "</div>" +
      '<div class="feedback hidden"></div><p class="source">المصدر: ' + esc(item.source) + " · الجائزة 20 XP</p>";
    $("#dailyCard").querySelectorAll(".option").forEach(function (btn) {
      btn.onclick = function () {
        var ok = +btn.dataset.i === item.answer;
        btn.classList.add(ok ? "correct" : "wrong");
        var fb = $("#dailyCard .feedback"); fb.classList.remove("hidden");
        fb.textContent = ok ? (award(key, 20, "تحدي اليوم") ? "أحسنت! +20 XP ⚡" : "أحسنت! أخذت جائزة اليوم من قبل.")
                            : "ليست الإجابة الصحيحة، حاول مرة أخرى.";
      };
    });
  })();

  // ---------- Investigations ----------
  $("#invGrid").innerHTML = D.investigations.map(function (inv) {
    var done = state.done[inv.id] ? " ✅ مكتمل" : "";
    return '<div class="card"><span class="badge">' + esc(inv.level) + '</span><span class="badge">' +
      inv.minutes + ' دقائق</span><span class="badge">' + inv.xp + ' XP</span><h3>' + esc(inv.title) +
      "</h3><p>" + esc(inv.intro) + '</p><button class="btn gold" data-inv="' + inv.id + '">افتح الملف' + done + "</button></div>";
  }).join("");
  $("#invGrid").querySelectorAll("[data-inv]").forEach(function (b) {
    b.onclick = function () { playInvestigation(b.dataset.inv); };
  });

  function playInvestigation(id) {
    var inv = D.investigations.filter(function (x) { return x.id === id; })[0];
    var stage = 0, correct = 0, box = $("#invPlay");
    function render() {
      if (stage >= inv.stages.length) {
        state.done[inv.id] = true;
        var got = award("inv-" + inv.id, inv.xp, "إكمال تحقيق " + inv.title);
        box.innerHTML = '<div class="card"><h3>🏅 أغلقت ملف: ' + esc(inv.title) + "</h3><p>أجبت صحيحًا عن " +
          correct + " من " + inv.stages.length + " أدلة." +
          (got ? " حصلت على " + inv.xp + " XP." : " سبق أن أكملت هذا التحقيق.") +
          '</p><button class="btn" onclick="document.getElementById(\'invPlay\').innerHTML=\'\'">إغلاق</button></div>';
        save(); box.scrollIntoView({ behavior: "smooth" }); return;
      }
      var s = inv.stages[stage];
      box.innerHTML = '<div class="card"><span class="badge">الدليل ' + (stage + 1) + " من " + inv.stages.length +
        "</span><h3>" + esc(inv.title) + "</h3><p>" + esc(s.clue) + "</p><p><strong>" + esc(s.q) + '</strong></p>' +
        '<div class="options">' + s.options.map(function (o, i) {
          return '<button class="option" data-i="' + i + '">' + esc(o) + "</button>"; }).join("") + "</div>" +
        '<div class="feedback hidden"></div><p class="source">المصدر: ' + esc(s.source) + "</p></div>";
      box.scrollIntoView({ behavior: "smooth" });
      box.querySelectorAll(".option").forEach(function (btn) {
        btn.onclick = function () {
          var ok = +btn.dataset.i === s.answer;
          if (ok) correct++;
          btn.classList.add(ok ? "correct" : "wrong");
          box.querySelectorAll(".option")[s.answer].classList.add("correct");
          var fb = box.querySelector(".feedback"); fb.classList.remove("hidden");
          fb.innerHTML = (ok ? "✅ صحيح. " : "❌ ") + esc(s.explain) +
            ' <button class="btn gold" id="nextStage">' + (stage + 1 === inv.stages.length ? "إنهاء التحقيق" : "الدليل التالي") + "</button>";
          box.querySelectorAll(".option").forEach(function (o) { o.disabled = true; });
          $("#nextStage").onclick = function () { stage++; render(); };
        };
      });
    }
    render();
  }

  // ---------- Games ----------
  var gameArea = $("#gameArea");
  function quizGame() {
    var i = 0, score = 0;
    function render() {
      if (i >= D.quiz.length) {
        var got = award("quiz-" + new Date().toDateString(), score * 10, "اختبار تاريخي");
        gameArea.innerHTML = "<h3>انتهى الاختبار 🎯</h3><p>نتيجتك: " + score + " من " + D.quiz.length +
          (got ? " · +" + score * 10 + " XP" : " · جائزة اليوم مأخوذة") +
          '</p><button class="btn gold" id="again">العب مجددًا</button>';
        $("#again").onclick = quizGame; return;
      }
      var item = D.quiz[i];
      gameArea.innerHTML = '<span class="badge">سؤال ' + (i + 1) + " من " + D.quiz.length + "</span><h3>" + esc(item.q) +
        '</h3><div class="options">' + item.options.map(function (o, j) {
          return '<button class="option" data-i="' + j + '">' + esc(o) + "</button>"; }).join("") +
        '</div><div class="feedback hidden"></div><p class="source">المصدر: ' + esc(item.source) + "</p>";
      gameArea.querySelectorAll(".option").forEach(function (btn) {
        btn.onclick = function () {
          var ok = +btn.dataset.i === item.answer; if (ok) score++;
          btn.classList.add(ok ? "correct" : "wrong");
          gameArea.querySelectorAll(".option")[item.answer].classList.add("correct");
          var fb = gameArea.querySelector(".feedback"); fb.classList.remove("hidden");
          fb.innerHTML = (ok ? "✅ أحسنت! +10 XP عند الإنهاء" : "❌ الإجابة الصحيحة مظللة بالأخضر") +
            ' <button class="btn gold" id="nextQ">التالي</button>';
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
          '<button data-m="-1" data-i="' + i + '" aria-label="أعلى">↑</button>' +
          '<button data-m="1" data-i="' + i + '" aria-label="أسفل">↓</button></span></div>';
      }).join("") + (msg || "") +
        '<button class="btn gold" id="checkOrder">تحقق من الترتيب</button>' +
        '<p class="source">المصدر: ' + esc(D.ordering.source) + "</p>";
      gameArea.querySelectorAll("[data-m]").forEach(function (b) {
        b.onclick = function () {
          var i = +b.dataset.i, j = i + (+b.dataset.m);
          if (j < 0 || j >= items.length) return;
          var t = items[i]; items[i] = items[j]; items[j] = t; render();
        };
      });
      $("#checkOrder").onclick = function () {
        var ok = items.every(function (it, i) { return i === 0 || items[i - 1].year < it.year; });
        if (ok) {
          var got = award("order-" + new Date().toDateString(), 30, "ترتيب الأحداث");
          render('<div class="feedback">✅ ترتيب صحيح!' + (got ? " +30 XP" : "") + "</div>");
        } else render('<div class="feedback">❌ ليس بعد، راجع التسلسل وحاول مجددًا.</div>');
      };
    }
    render();
  }
  function guessGame() {
    var i = 0, shown = 1, score = 0;
    function render() {
      if (i >= D.guess.length) {
        var got = award("guess-" + new Date().toDateString(), score * 10, "تخمين الشخصية");
        gameArea.innerHTML = "<h3>انتهت الجولة 🕵️</h3><p>عرفت " + score + " من " + D.guess.length +
          (got ? " · +" + score * 10 + " XP" : "") + '</p><button class="btn gold" id="again">العب مجددًا</button>';
        $("#again").onclick = guessGame; return;
      }
      var item = D.guess[i];
      gameArea.innerHTML = '<span class="badge">شخصية ' + (i + 1) + " من " + D.guess.length + "</span><h3>من أنا؟</h3><ul>" +
        item.clues.slice(0, shown).map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" +
        (shown < item.clues.length ? '<button class="btn ghost" id="moreClue">دليل إضافي</button>' : "") +
        '<div class="options">' + item.options.map(function (o, j) {
          return '<button class="option" data-i="' + j + '">' + esc(o) + "</button>"; }).join("") +
        '</div><div class="feedback hidden"></div><p class="source">المصدر: ' + esc(item.source) + "</p>";
      var more = $("#moreClue"); if (more) more.onclick = function () { shown++; render(); };
      gameArea.querySelectorAll(".option").forEach(function (btn) {
        btn.onclick = function () {
          var ok = +btn.dataset.i === item.answer; if (ok) score++;
          btn.classList.add(ok ? "correct" : "wrong");
          gameArea.querySelectorAll(".option")[item.answer].classList.add("correct");
          var fb = gameArea.querySelector(".feedback"); fb.classList.remove("hidden");
          fb.innerHTML = (ok ? "✅ عرفته!" : "❌") + ' <button class="btn gold" id="nextG">التالي</button>';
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
      document.querySelectorAll(".tab").forEach(function (t) { t.classList.remove("active"); });
      tab.classList.add("active"); games[tab.dataset.game]();
    };
  });
  quizGame();

  // ---------- Library ----------
  $("#libGrid").innerHTML = D.library.map(function (a) {
    return '<div class="card"><span class="badge">' + esc(a.cat) + "</span><h3>" + esc(a.title) +
      "</h3><p>" + esc(a.body) + '</p><p class="source">المصدر: ' + esc(a.source) + "</p></div>";
  }).join("");

  // ---------- Leaders & profile ----------
  function renderLeaders() {
    var rows = D.demoLeaders.concat([{ name: "أنت", xp: state.xp, me: true }])
      .sort(function (a, b) { return b.xp - a.xp; });
    $("#leaderCard").innerHTML = "<table><tr><th>#</th><th>المحقق</th><th>XP</th><th>اللقب</th></tr>" +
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
      "<h3>" + (user ? esc(user.email) : "ضيف") + "</h3>" +
      '<span class="badge">اللقب: ' + lv.name + '</span><span class="badge">' + state.xp + ' XP</span>' +
      '<span class="badge">تحقيقات مكتملة: ' + doneCount + "</span>" +
      '<div class="progress-bar"><i style="width:' + pct + '%"></i></div>' +
      "<p>" + (lv.next ? "باقي " + (lv.next[0] - state.xp) + " XP للقب «" + lv.next[1] + "»" : "وصلت أعلى لقب: حارس الأثر 🏆") + "</p>" +
      (user ? '<button class="btn" id="logoutBtn">تسجيل الخروج</button>'
            : '<p class="muted">أنت في وضع الضيف: تقدمك محفوظ على هذا الجهاز فقط. سجّل الدخول لحفظه في حسابك.</p>');
    var lo = $("#logoutBtn");
    if (lo) lo.onclick = function () { sb.auth.signOut().then(function () { location.reload(); }); };
  }

  // ---------- Auth ----------
  var modal = $("#authModal"), msg = $("#authMsg");
  $("#authBtn").onclick = function () {
    if (user) { document.getElementById("profile").scrollIntoView({ behavior: "smooth" }); return; }
    if (!sb) { msg.textContent = ""; $("#authNote").textContent =
      "التسجيل لم يُفعَّل بعد في هذه النسخة (ينقص مفتاح Supabase العام في config.js). يمكنك اللعب كضيف الآن."; }
    modal.classList.remove("hidden");
  };
  $("#authClose").onclick = function () { modal.classList.add("hidden"); };
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.add("hidden"); });
  $("#googleBtn").onclick = function () {
    if (!sb) { msg.textContent = "التسجيل غير مفعّل بعد في هذه النسخة."; return; }
    sb.auth.signInWithOAuth({ provider: "google",
      options: { redirectTo: location.origin + location.pathname } })
      .then(function (r) { if (r.error) msg.textContent = r.error.message; });
  };
  $("#authForm").onsubmit = function (e) {
    e.preventDefault(); if (!sb) { msg.textContent = "التسجيل غير مفعّل بعد في هذه النسخة."; return; }
    msg.textContent = "جارٍ الدخول…";
    sb.auth.signInWithPassword({ email: $("#authEmail").value, password: $("#authPassword").value })
      .then(function (r) { msg.textContent = r.error ? r.error.message : "أهلًا بعودتك 🌙"; if (!r.error) modal.classList.add("hidden"); });
  };
  $("#signupBtn").onclick = function () {
    if (!sb) { msg.textContent = "التسجيل غير مفعّل بعد في هذه النسخة."; return; }
    msg.textContent = "جارٍ إنشاء الحساب…";
    sb.auth.signUp({ email: $("#authEmail").value, password: $("#authPassword").value,
      options: { emailRedirectTo: location.origin + location.pathname } })
      .then(function (r) { msg.textContent = r.error ? r.error.message
        : "تم! افتح بريدك واضغط رابط التأكيد ثم سجّل الدخول."; });
  };

  function onUser(u) {
    user = u;
    $("#authBtn").textContent = u ? "حسابي" : "تسجيل الدخول";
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
        save();
      }, function () {});
    }
  }
  if (sb) {
    sb.auth.getSession().then(function (r) { onUser(r.data.session ? r.data.session.user : null); });
    sb.auth.onAuthStateChange(function (_e, session) { onUser(session ? session.user : null); });
  }
  renderXp(); renderLeaders(); renderProfile();
})();
