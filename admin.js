// ATHAR admin dashboard — owner only.
// Statistics come from the get_athar_stats() RPC, which itself refuses
// every account except the owner. The email check here is only UX;
// real enforcement is in the database (see supabase-analytics.sql).
(function () {
  "use strict";
  var OWNER_EMAIL = "bidounrasmal@gmail.com";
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

  function loadStats() {
    msg("جارٍ جلب الأرقام…");
    return sb.rpc("get_athar_stats").then(function (r) {
      if (r.error) {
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
    });
  }

  function handleSession(session) {
    var email = session && session.user && session.user.email;
    if (!email) {
      show("statsBox", false);
      show("loginBox", true);
      return;
    }
    if (email.toLowerCase() !== OWNER_EMAIL) {
      show("statsBox", false);
      show("loginBox", true);
      msg("هذا الحساب ليس حساب المالك، واللوحة مغلقة أمامه.");
      return;
    }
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
