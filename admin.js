// ATHAR admin dashboard — owner only.
// Statistics and the registered-users list come from RPCs
// (get_athar_stats / get_registered_users) that refuse every caller
// except the owner accounts, enforced in the database
// (see supabase-admin-users.sql). No owner emails live in client
// code: any signed-in account may ask, the server decides.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var C = window.ATHAR_CONFIG || {};

  function msg(text) { $("adminMsg").textContent = text || ""; }
  function show(id, on) { $(id).classList.toggle("hidden", !on); }

  if (!C.supabaseUrl || !C.supabaseAnonKey ||
      C.supabaseAnonKey.indexOf("REPLACE_") === 0 || !window.supabase) {
    msg("إعدادات Supabase غير مكتملة في config.js.");
    return;
  }
  var sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey);

  function fmt(n) {
    return Number(n || 0).toLocaleString("ar-EG-u-nu-latn");
  }

  function isDenied(r) {
    return r.error && (r.error.code === "42501" ||
      /not authorized/i.test(r.error.message || ""));
  }
  function deny() {
    show("statsBox", false);
    show("logoutBtn", false);
    show("loginBox", true);
    msg("هذا الحساب ليس حساب المالك، واللوحة مغلقة أمامه.");
  }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var PROVIDERS = { google: "Google", email: "إيميل" };
  var allUsers = [];
  function renderUsers() {
    var box = $("usersBox");
    var q = ($("usersSearch").value || "").trim().toLowerCase();
    var rows = allUsers.filter(function (u) {
      return !q || String(u.display_name || "").toLowerCase().indexOf(q) > -1 ||
        String(u.email || "").toLowerCase().indexOf(q) > -1;
    });
    if (!rows.length) {
      box.innerHTML = '<p class="muted empty">' +
        (allUsers.length ? "لا نتائج مطابقة للبحث." : "لا مسجلين بعد.") + "</p>";
      return;
    }
    box.innerHTML = rows.map(function (u) {
      var when = u.signed_up_at ? new Date(u.signed_up_at).toLocaleDateString(
        "ar-EG-u-nu-latn", { timeZone: "Asia/Dubai", day: "numeric", month: "short" }) : "—";
      var name = u.display_name || "—";
      var initial = esc(String(name === "—" ? (u.email || "?") : name).trim().charAt(0).toUpperCase() || "?");
      return '<div class="u-row"><span class="u-ava">' + initial + '</span>' +
        '<div class="u-main"><div class="u-name">' + esc(name) +
        ' <span class="chip">' + esc(PROVIDERS[u.provider] || u.provider || "—") + "</span></div>" +
        '<div class="u-email">' + esc(u.email) + "</div></div>" +
        '<div class="u-side"><div class="u-xp">⭐ ' + fmt(u.total_xp) + "</div>" +
        '<div class="u-when">' + esc(when) + "</div></div></div>";
    }).join("");
  }
  function loadUsers() {
    sb.rpc("get_registered_users").then(function (r) {
      var box = $("usersBox");
      if (r.error) {
        if (isDenied(r)) { deny(); return; }
        $("usersCount").textContent = "—";
        box.innerHTML = '<p class="muted empty">قائمة المسجلين غير مفعّلة بعد: نفّذ ملف ' +
          'supabase-admin-users.sql مرة واحدة في Supabase SQL Editor.</p>';
        return;
      }
      allUsers = r.data || [];
      $("usersCount").textContent = fmt(allUsers.length);
      show("usersSearch", allUsers.length > 5);
      renderUsers();
    }, function () {});
  }
  $("usersSearch").addEventListener("input", renderUsers);

  // Village houses + assistant chats: owner-gated RPC when available;
  // village falls back to its public count, chats stays «—» until then.
  function loadCounts() {
    sb.rpc("get_admin_counts").then(function (r) {
      var c = !r.error && (Array.isArray(r.data) ? r.data[0] : r.data);
      if (c) {
        $("villageHouses").textContent = fmt(c.village_houses);
        $("assistantChats").textContent = fmt(c.assistant_chats);
        return;
      }
      if (isDenied(r)) { deny(); return; }
      sb.from("village_houses").select("username", { count: "exact", head: true })
        .then(function (v) {
          if (!v.error && v.count != null) $("villageHouses").textContent = fmt(v.count);
        }, function () {});
    }, function () {});
  }

  function loadStats() {
    msg("جارٍ جلب الأرقام…");
    return sb.rpc("get_athar_stats").then(function (r) {
      if (r.error) {
        if (isDenied(r)) { deny(); return; }
        show("statsBox", false);
        msg("تعذّر جلب الأرقام. تأكد أن ملف supabase-analytics.sql نُفّذ في Supabase، " +
            "وأنك مسجل ببريد المالك. (" + r.error.message + ")");
        return;
      }
      var s = Array.isArray(r.data) ? r.data[0] : r.data;
      if (!s) { msg("لا توجد أرقام بعد."); return; }
      $("visitsToday").textContent = fmt(s.visits_today);
      $("visitsWeek").textContent = fmt(s.visits_week);
      $("visitsTotal").textContent = fmt(s.visits_total);
      $("registeredUsers").textContent = fmt(s.registered_users);
      $("investigationsCompleted").textContent = fmt(s.investigations_completed);
      $("totalXp").textContent = fmt(s.total_xp);
      $("updatedAt").textContent = "آخر تحديث: " +
        new Date().toLocaleString("ar-EG-u-nu-latn", { timeZone: "Asia/Dubai" }) +
        " (بتوقيت دبي) — «اليوم» و«الأسبوع» بتوقيت دبي، والأسبوع يبدأ الاثنين.";
      show("loginBox", false);
      show("statsBox", true);
      msg("");
      show("logoutBtn", true);
      loadEvents();
      loadUsers();
      loadCounts();
    });
  }

  var EVENT_LABELS = {
    cta_start: "ضغط زر البدء", inv_start: "بدأ تحقيقًا", inv_complete: "أكمل تحقيقًا",
    auth_open: "فتح التسجيل", signup_click: "ضغط إنشاء حساب/جوجل",
    save_prompt_shown: "ظهر طلب حفظ التقدم", save_prompt_click: "ضغط حفظ التقدم",
    share_click: "شارك النتيجة"
  };
  function loadEvents() {
    sb.rpc("get_athar_event_stats").then(function (r) {
      var box = $("eventsBox");
      if (r.error) {
        box.innerHTML = '<p class="muted empty">أحداث الاستخدام غير مفعّلة بعد: نفّذ ملف ' +
          'supabase-events.sql مرة واحدة في Supabase SQL Editor.</p>';
        return;
      }
      if (!r.data || !r.data.length) {
        box.innerHTML = '<p class="muted empty">لا أحداث مسجلة بعد.</p>';
        return;
      }
      var maxTotal = Math.max.apply(null, r.data.map(function (e) { return Number(e.total || 0); }).concat([1]));
      box.innerHTML = r.data.map(function (e) {
        var pct = Math.round(Number(e.total || 0) / maxTotal * 100);
        return '<div class="ev-row"><span class="ev-name">' + esc(EVENT_LABELS[e.name] || e.name) +
          '</span><span class="ev-nums">اليوم ' + fmt(e.today) + " · الأسبوع " + fmt(e.week) +
          " · <b>" + fmt(e.total) + '</b></span><span class="ev-bar"><i style="width:' + pct + '%"></i></span></div>';
      }).join("");
    }, function () {});
  }

  function handleSession(session) {
    var email = session && session.user && session.user.email;
    if (!email) {
      show("statsBox", false);
      show("logoutBtn", false);
      show("loginBox", true);
      return;
    }
    // Server decides ownership; non-owners get a denied message.
    loadStats();
  }

  sb.auth.getSession().then(function (r) {
    handleSession(r.data && r.data.session);
  });
  sb.auth.onAuthStateChange(function (_event, session) {
    handleSession(session);
  });

  $("googleBtn").onclick = function () {
    sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + window.location.pathname }
    }).then(function (r) {
      if (r.error) $("loginMsg").textContent = r.error.message;
    });
  };

  $("loginForm").onsubmit = function (e) {
    e.preventDefault();
    $("loginMsg").textContent = "جارٍ الدخول…";
    sb.auth.signInWithPassword({
      email: $("loginEmail").value.trim(),
      password: $("loginPassword").value
    }).then(function (r) {
      if (r.error) $("loginMsg").textContent = "تعذّر الدخول: " + r.error.message;
      // onAuthStateChange handles success.
    });
  };

  $("refreshBtn").onclick = loadStats;
  $("logoutBtn").onclick = function () {
    sb.auth.signOut().then(function () {
      show("statsBox", false);
      show("loginBox", true);
      msg("تم تسجيل الخروج.");
    });
  };
})();
