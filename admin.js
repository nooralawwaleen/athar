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
      resetTools();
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


  // ---- Admin tools (supabase-admin-tools.sql, owner-gated) ----
  var toolsLoaded = {};
  function resetTools() {
    // Refresh re-fetches any tool section that is already open.
    Object.keys(toolsLoaded).forEach(function (k) {
      if (toolsLoaded[k]) { toolsLoaded[k] = false; LOADERS[k](); }
    });
  }
  function toolsHint(box) {
    box.innerHTML = '<p class="muted empty">غير مفعّل بعد: نفّذ ملف ' +
      'supabase-admin-tools.sql مرة واحدة في Supabase SQL Editor.</p>';
  }
  function rpcTools(name, args, box, render) {
    sb.rpc(name, args || {}).then(function (r) {
      if (r.error) {
        if (isDenied(r)) { deny(); return; }
        toolsHint(box); return;
      }
      render(r.data);
    }, function () { toolsHint(box); });
  }

  var DISTRICTS = { ansar: "حيّ الأنصار", nakhil: "بستان النخيل",
    souq: "سوق المدينة", bir: "بئر أَثَر" };
  var allHouses = [];
  function flagEmoji(cc) {
    if (!cc || !/^[A-Z]{2}$/.test(cc)) return "";
    return String.fromCodePoint(0x1F1E6 + cc.charCodeAt(0) - 65,
      0x1F1E6 + cc.charCodeAt(1) - 65) + " ";
  }
  function renderHouses() {
    var box = $("housesBox");
    var q = ($("housesSearch").value || "").trim().toLowerCase().replace(/^@/, "");
    var rows = allHouses.filter(function (h) {
      return !q || h.username.indexOf(q) > -1;
    });
    if (!rows.length) {
      box.innerHTML = '<p class="muted empty">' +
        (allHouses.length ? "لا نتائج مطابقة." : "لا بيوت بعد.") + "</p>";
      return;
    }
    box.innerHTML = rows.map(function (h) {
      var meta = [DISTRICTS[h.district] || h.district,
        h.founding ? "⭐ مؤسس" : "",
        h.owner_bound ? "🔑 مربوط" : "غير مربوط",
        h.style_tier ? "👑 مستوى $" + [0,1,2,3,5][h.style_tier] : ""].filter(Boolean).join(" · ");
      return '<div class="h-row"><div class="h-main">' +
        '<div class="h-name">' + flagEmoji(h.country_code) + "@" + esc(h.username) + "</div>" +
        '<div class="h-meta">' + esc(meta) + "</div></div>" +
        '<select data-tier-sel="' + esc(h.username) + '" aria-label="مستوى البيت المدفوع">' +
          [0,1,2,3,4].map(function (t) {
            return '<option value="' + t + '"' +
              ((h.style_tier || 0) === t ? " selected" : "") + ">" +
              (t ? "$" + [0,1,2,3,5][t] : "مجاني") + "</option>";
          }).join("") + "</select>" +
        '<button class="tool-btn" data-tier="' + esc(h.username) +
          '">فعّل بعد الدفع</button>' +
        (h.owner_bound
          ? '<button class="tool-btn" data-unbind="' + esc(h.username) + '">فك الربط</button>' : "") +
        (h.username === "nooralawwaleen" ? "" :
          '<button class="tool-btn danger" data-del="' + esc(h.username) + '">حذف</button>') +
        "</div>";
    }).join("");
  }
  function loadHouses() {
    rpcTools("admin_list_village_houses", {}, $("housesBox"), function (data) {
      allHouses = data || [];
      $("housesCount").textContent = fmt(allHouses.length);
      $("villageHouses").textContent = fmt(allHouses.length);
      renderHouses();
    });
  }
  $("housesSearch").addEventListener("input", renderHouses);
  $("housesBox").addEventListener("click", function (e) {
    var tierUser = e.target.getAttribute && e.target.getAttribute("data-tier");
    if (tierUser) {
      var sel = document.querySelector('[data-tier-sel="' + tierUser + '"]');
      var tier = sel ? Number(sel.value) : 0;
      if (!window.confirm("تفعيل مستوى $" + [0,1,2,3,5][tier] +
          " لبيت @" + tierUser + "؟ سوّها بس بعد تأكيد دفع Ko-fi/Ziina.")) return;
      e.target.disabled = true;
      sb.rpc("admin_set_house_tier",
        { p_username: tierUser, p_tier: tier }).then(function (r) {
        e.target.disabled = false;
        if (r.error) {
          $("villageMsg").textContent = /admin_set_house_tier|function/i.test(r.error.message || "")
            ? "غير مفعّل بعد: نفّذ supabase-village-house-style.sql في Supabase."
            : "تعذّر التفعيل: " + r.error.message;
          return;
        }
        $("villageMsg").textContent = "تفعّل مستوى بيت @" + tierUser + " ✅";
        loadHouses();
      }, function () { e.target.disabled = false; });
      return;
    }
    var del = e.target.getAttribute && e.target.getAttribute("data-del");
    var unb = e.target.getAttribute && e.target.getAttribute("data-unbind");
    var user = del || unb;
    if (!user) return;
    var ok = window.confirm(del
      ? "حذف بيت @" + user + " نهائيًا من القرية؟"
      : "فك ربط بيت @" + user + "؟ يقدر صاحبه يربطه من جديد بالكلمة.");
    if (!ok) return;
    e.target.disabled = true;
    sb.rpc(del ? "admin_delete_village_house" : "admin_unbind_village_house",
      { p_username: user }).then(function (r) {
      if (r.error) {
        if (isDenied(r)) { deny(); return; }
        $("villageMsg").textContent = "تعذّر التنفيذ: " + r.error.message;
        e.target.disabled = false; return;
      }
      $("villageMsg").textContent = del
        ? "انحذف بيت @" + user + " ✅" : "انفك ربط بيت @" + user + " ✅";
      loadHouses(); loadCounts();
    }, function () { e.target.disabled = false; });
  });
  $("villageCodeForm").onsubmit = function (e) {
    e.preventDefault();
    var code = $("villageCodeInput").value.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{4,32}$/.test(code)) {
      $("villageMsg").textContent = "الكلمة 4–32 حرفًا/رقمًا إنجليزيًا فقط.";
      return;
    }
    if (!window.confirm("تغيير كلمة سر القرية إلى «" + code +
        "»؟ الكلمة القديمة تتوقف فورًا.")) return;
    sb.rpc("admin_set_village_code", { p_code: code }).then(function (r) {
      if (r.error) {
        if (isDenied(r)) { deny(); return; }
        $("villageMsg").textContent = /admin_set_village_code|function/i.test(r.error.message || "")
          ? "غير مفعّل بعد: نفّذ supabase-admin-tools.sql في Supabase."
          : "تعذّر التغيير: " + r.error.message;
        return;
      }
      $("villageCodeInput").value = "";
      $("villageMsg").textContent = "صارت كلمة سر القرية «" + code + "» ✅ حطّها بالمقطع الجاي.";
    }, function () {});
  };

  function loadTitles() {
    rpcTools("admin_top_assistant_titles", { p_limit: 10 }, $("titlesBox"),
      function (data) {
        if (!data || !data.length) {
          $("titlesBox").innerHTML = '<p class="muted empty">لا محادثات محفوظة بعد.</p>';
          return;
        }
        $("titlesBox").innerHTML = data.map(function (t, i) {
          return '<div class="rank-row"><span class="rank-n">' + fmt(i + 1) +
            '</span><span class="rank-t">' + esc(t.title) +
            '</span><span class="chip">×' + fmt(t.chats) + "</span></div>";
        }).join("");
      });
  }

  function loadTop() {
    sb.rpc("get_leaderboard").then(function (r) {
      var box = $("topBox");
      if (r.error || !r.data || !r.data.length) {
        box.innerHTML = '<p class="muted empty">لا لاعبين بعد.</p>'; return;
      }
      var medals = ["🥇", "🥈", "🥉"];
      box.innerHTML = r.data.slice(0, 10).map(function (u, i) {
        return '<div class="rank-row"><span class="rank-n">' +
          (medals[i] || fmt(i + 1)) + '</span><span class="rank-t">' +
          esc(u.display_name) + '</span><span class="u-xp">⭐ ' +
          fmt(u.total_xp) + "</span></div>";
      }).join("");
    }, function () {});
  }

  function statusRow(label, value, state) {
    return '<div class="status-row"><span class="dot ' + (state || "") +
      '"></span><span class="k">' + esc(label) + '</span><span class="v">' +
      esc(value) + "</span></div>";
  }
  function loadStatus() {
    var box = $("statusBox");
    var host = window.location.hostname;
    box.innerHTML =
      statusRow("الدومين الحالي", host, "ok") +
      statusRow("الدومين المجاني", "athar-noor.is-a.dev — قيد المراجعة", "") +
      statusRow("مساعد راشد", "جارٍ الفحص…", "") +
      statusRow("نسخة الموقع", "جارٍ الفحص…", "");
    fetch(C.supabaseUrl + "/functions/v1/athar-assistant", {
      method: "OPTIONS",
      headers: { apikey: C.supabaseAnonKey,
        Authorization: "Bearer " + C.supabaseAnonKey }
    }).then(function (r) {
      box.children[2].outerHTML = statusRow("مساعد راشد",
        r.ok ? "شغال ✅" : "ردّ " + r.status, r.ok ? "ok" : "bad");
    }, function () {
      box.children[2].outerHTML = statusRow("مساعد راشد", "لا رد ❌", "bad");
    });
    fetch("sw.js", { cache: "no-store" }).then(function (r) {
      return r.text();
    }).then(function (t) {
      var m = t.match(/CACHE\s*=\s*"([^"]+)"/);
      box.children[3].outerHTML = statusRow("نسخة الموقع",
        m ? m[1] : "—", m ? "ok" : "");
    }, function () {
      box.children[3].outerHTML = statusRow("نسخة الموقع", "تعذّر الفحص", "bad");
    });
  }

  var LOADERS = { villageSec: loadHouses, titlesSec: loadTitles,
    topSec: loadTop, statusSec: loadStatus };
  Object.keys(LOADERS).forEach(function (id) {
    $(id).addEventListener("toggle", function () {
      if ($(id).open && !toolsLoaded[id]) {
        toolsLoaded[id] = true; LOADERS[id]();
      }
    });
  });

  $("exportCsvBtn").onclick = function () {
    if (!allUsers.length) { msg("لا مسجلين للتصدير بعد."); return; }
    function cell(v) {
      var s = String(v == null ? "" : v);
      if (/^[=+\-@]/.test(s)) s = "'" + s; // spreadsheet formula guard
      return '"' + s.replace(/"/g, '""') + '"';
    }
    var lines = [["display_name", "email", "total_xp", "provider", "signed_up_at"]
      .join(",")].concat(allUsers.map(function (u) {
        return [u.display_name, u.email, u.total_xp, u.provider, u.signed_up_at]
          .map(cell).join(",");
      }));
    var blob = new Blob(["\uFEFF" + lines.join("\r\n")],
      { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "athar-registered-users.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  };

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
