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
  // In-page confirmation (window.confirm is auto-cancelled by some
  // browsers/automation, silently aborting the action).
  function askConfirm(msg, onYes) {
    var old = document.getElementById("askConfirmBox");
    if (old) old.remove();
    var box = document.createElement("div");
    box.id = "askConfirmBox";
    box.setAttribute("role", "alertdialog");
    box.style.cssText = "position:fixed;inset:0;z-index:9999;display:flex;" +
      "align-items:center;justify-content:center;background:rgba(3,20,16,.55)";
    box.innerHTML = '<div style="background:#fffdf4;color:#12312a;' +
      'border:2px solid #c9a227;border-radius:16px;padding:18px;' +
      'max-width:min(92vw,420px);text-align:center;font-size:16px">' +
      '<p style="margin:0 0 14px"></p>' +
      '<button type="button" id="askYes" style="background:#065f46;color:#fff;' +
      'border:0;border-radius:10px;padding:10px 22px;font-size:16px;cursor:pointer">تأكيد</button> ' +
      '<button type="button" id="askNo" style="background:#eee;color:#12312a;' +
      'border:0;border-radius:10px;padding:10px 22px;font-size:16px;cursor:pointer">إلغاء</button></div>';
    box.querySelector("p").textContent = msg;
    document.body.appendChild(box);
    box.querySelector("#askNo").onclick = function () { box.remove(); };
    box.querySelector("#askYes").onclick = function () { box.remove(); onYes(); };
    box.querySelector("#askYes").focus();
  }

  function fmt(n) {
    return Number(n || 0).toLocaleString("ar-EG-u-nu-latn");
  }

  function isDenied(r) {
    return r.error && (r.error.code === "42501" ||
      /not authorized/i.test(r.error.message || ""));
  }
  function deny() {
    stopOnlineWatch(); stopAlertWatch();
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
  var allPayments = [], paymentsState = "loading", dbState = "loading",
      cacheVersion = "";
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
      renderUsers(); renderGrowth(); renderGlobalSearch(); renderToday(); renderFollow();
    }, function () {});
  }
  $("usersSearch").addEventListener("input", renderUsers);

  // Village houses: owner-gated RPC when available; falls back to
  // its public count. (Assistant stats left the admin UI with the
  // assistant itself; its stored data is untouched.)
  function loadCounts() {
    sb.rpc("get_admin_counts").then(function (r) {
      var c = !r.error && (Array.isArray(r.data) ? r.data[0] : r.data);
      if (c) {
        $("villageHouses").textContent = fmt(c.village_houses);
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
      dbState = "ok";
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
      startOnlineWatch();
      loadEvents();
      loadUsers();
      loadCounts();
      loadCodes();
      loadHouses();
      renderGrowth();
      startAlertWatch();
      resetTools();
    });
  }


  // ---- Online now (owner only; names/usernames, never emails) ----
  // Site list comes from the owner-gated get_athar_online_now() RPC
  // (heartbeat rows, supabase-admin-online.sql). Village count comes
  // from the public athar-village-live presence channel; this admin
  // page subscribes WITHOUT tracking, so the owner is not counted.
  var onlineTimer = null, villageLiveCh = null, onlineWatching = false;
  var PAGE_LABELS = { home: "الرئيسية", learn: "تعلّم", play: "العب",
    worship: "عبادة", adhkar: "الأذكار", investigations: "التحقيقات",
    games: "الألعاب", library: "المكتبة", leaders: "المتصدرون",
    profile: "الملف الشخصي", path: "مسار 7 أيام", verify: "تحقق من معلومة",
    reel: "صفحة مقطع", village: "القرية", atlas: "الأطلس" };
  function onlineAgo(iso) {
    var secs = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
    if (secs < 20) return "الآن";
    if (secs < 60) return "قبل " + fmt(secs) + " ثانية";
    return "قبل " + fmt(Math.round(secs / 60)) + " دقيقة";
  }
  function renderOnline(rows) {
    var box = $("onlineBox");
    $("onlineNow").textContent = fmt(rows.length);
    $("onlineCount").textContent = fmt(rows.length);
    if (!rows.length) {
      box.innerHTML = '<p class="muted empty">لا أحد أونلاين الآن.</p>';
      return;
    }
    // Group identical tabs (same name/username/page) with a ×N badge;
    // unnamed guests collapse into one row per page.
    var groups = {}, order = [];
    rows.forEach(function (r) {
      var key = [r.display_name || "", r.username || "",
        r.registered ? "1" : "0", r.page || ""].join("|");
      if (!groups[key]) {
        groups[key] = { row: r, n: 0, last: r.last_seen };
        order.push(key);
      }
      groups[key].n++;
      if (r.last_seen > groups[key].last) groups[key].last = r.last_seen;
    });
    order.sort(function (a, b) {
      var ga = groups[a], gb = groups[b];
      var na = ga.row.display_name || ga.row.username ? 0 : 1;
      var nb = gb.row.display_name || gb.row.username ? 0 : 1;
      return na - nb || gb.n - ga.n;
    });
    box.innerHTML = order.map(function (key) {
      var g = groups[key], r = g.row;
      var title = r.display_name || (r.username ? "@" + r.username : null) ||
        (r.registered ? "مسجل بدون اسم عرض" : "زائر بدون اسم");
      var chips = "";
      if (r.display_name && r.username)
        chips += ' <span class="chip" dir="ltr">@' + esc(r.username) + "</span>";
      if (r.page === "village") chips += ' <span class="chip">في القرية</span>';
      else if (r.page) chips += ' <span class="chip">' +
        esc(PAGE_LABELS[r.page] || r.page) + "</span>";
      if (g.n > 1) chips += ' <span class="chip">×' + fmt(g.n) + " تبويب</span>";
      var initial = esc(String(r.display_name || r.username || "؟").trim().charAt(0) || "؟");
      return '<div class="online-row"><span class="live-dot" aria-hidden="true"></span>' +
        '<span class="u-ava">' + initial + '</span>' +
        '<div class="online-main"><div class="online-name">' + esc(title) + chips +
        '</div><div class="online-meta">آخر نبضة: ' + esc(onlineAgo(g.last)) +
        "</div></div></div>";
    }).join("");
  }
  function loadOnline() {
    sb.rpc("get_athar_online_now").then(function (r) {
      if (r.error) {
        if (isDenied(r)) { deny(); return; }
        $("onlineNow").textContent = "—";
        $("onlineCount").textContent = "—";
        $("onlineBox").innerHTML = '<p class="muted empty">الأونلاين غير مفعّل بعد: نفّذ ملف ' +
          'supabase-admin-online.sql مرة واحدة في Supabase SQL Editor.</p>';
        return;
      }
      renderOnline(r.data || []);
    }, function () {});
  }
  function startOnlineWatch() {
    loadOnline();
    if (onlineWatching) return;
    onlineWatching = true;
    onlineTimer = setInterval(loadOnline, 15000);
    if (sb.channel && !villageLiveCh) {
      var ch = sb.channel("athar-village-live", {
        config: { presence: { key: "admin-observer" } } });
      villageLiveCh = ch;
      ch.on("presence", { event: "sync" }, function () {
        var map = {};
        try { map = ch.presenceState() || {}; } catch (e) {}
        var count = Object.keys(map).filter(function (k) {
          return k !== "admin-observer" && (map[k] || []).length;
        }).length;
        $("villageOnlineNow").textContent = fmt(count);
      });
      ch.subscribe(function (status) {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED")
          $("villageOnlineNow").textContent = "—";
      });
    }
  }
  function stopOnlineWatch() {
    onlineWatching = false;
    if (onlineTimer) { clearInterval(onlineTimer); onlineTimer = null; }
    if (villageLiveCh) {
      try { villageLiveCh.unsubscribe(); } catch (e) {}
      if (sb.removeChannel) sb.removeChannel(villageLiveCh);
      villageLiveCh = null;
    }
  }

  var EVENT_LABELS = {
    cta_start: "ضغط زر «ابدأ»", inv_start: "بدأ تحقيقًا تاريخيًا",
    inv_complete: "أكمل تحقيقًا تاريخيًا", auth_open: "فتح نافذة التسجيل",
    signup_click: "ضغط إنشاء حساب", save_prompt_shown: "ظهر له طلب حفظ التقدم",
    save_prompt_click: "ضغط حفظ التقدم", share_click: "شارك شيئًا من الموقع",
    adhkar_done: "أكمل الأذكار", atlas_city: "فتح مدينة في الأطلس",
    battle_finish: "أنهى معركة أصدقاء", battle_join: "انضم لمعركة أصدقاء",
    battle_start: "بدأ معركة أصدقاء", benefit_done: "طبّق فائدة اليوم",
    chest_open: "فتح صندوق اليوم", install_prompt: "ثبّت الموقع على الشاشة",
    level_up: "ارتقى لمستوى جديد", mission_tap: "ضغط مهمة يومية",
    mosque_dhikr: "سبّح في مسجد القرية", path_day_done: "أكمل يومًا من مسار 7 أيام",
    push_subscribe: "فعّل الإشعارات اليومية", reel_view: "فتح صفحة مقطع",
    reminder_ics: "حمّل تذكير التقويم", speed_end: "أنهى تحدي 60 ثانية",
    speed_start: "بدأ تحدي 60 ثانية", verify_search: "بحث في «تحقق من معلومة»",
    village_bind: "ربط بيته في القرية", village_claim: "حاول بناء/ربط بيت",
    village_code: "أدخل كلمة سر القرية", village_daynight: "غيّر وقت القرية (نهار/ليل)",
    village_district: "فتح حيًّا في القرية", village_flag: "اختار علم دولته",
    village_fullscreen: "فتح القرية بملء الشاشة",
    village_guest_done: "أجاب سؤال ضيف القرية صح",
    village_guest_wrong: "أجاب سؤال ضيف القرية خطأ",
    village_guide: "استخدم دليل القرية", village_house_style: "عدّل شكل بيته",
    village_house_tap: "ضغط بيتًا في القرية", village_mosque_tap: "فتح مسجد القرية",
    village_premium_interest: "أبدى اهتمامًا بأرض بريميوم",
    village_premium_tap: "ضغط أرضًا بريميوم", village_search: "بحث عن بيت باليوزر",
    village_tour: "شغّل/أوقف جولة القرية", village_view: "زار صفحة القرية",
    wird_done: "أكمل ورد القراءة"
  };
  var EVENT_GROUPS = [
    { title: "📿 التعلم والعبادة", hint: "أذكار، فائدة اليوم، ورد، تحقيقات، أطلس ومسار",
      names: ["adhkar_done","benefit_done","wird_done","inv_start","inv_complete","atlas_city","path_day_done","verify_search","mosque_dhikr"] },
    { title: "🎮 الألعاب والتحديات", hint: "معارك الأصدقاء، تحدي السرعة، المهام والصندوق والمستويات",
      names: ["battle_join","battle_start","battle_finish","speed_start","speed_end","mission_tap","chest_open","level_up"] },
    { title: "🏠 قرية أَثَر", hint: "زيارة القرية والبيوت والمسجد والبحث والجولة",
      names: ["village_view","village_house_tap","village_mosque_tap","village_search","village_claim","village_bind","village_code","village_flag","village_guide","village_district","village_tour","village_daynight","village_fullscreen","village_house_style","village_guest_done","village_guest_wrong","village_premium_tap","village_premium_interest"] },
    { title: "👥 التسجيل والمشاركة", hint: "بدء، تسجيل، حفظ تقدم، مشاركة، تثبيت وإشعارات",
      names: ["cta_start","auth_open","signup_click","save_prompt_shown","save_prompt_click","share_click","install_prompt","push_subscribe","reminder_ics","reel_view"] }
  ];
  function evLabel(name) {
    return EVENT_LABELS[name] || String(name || "").replace(/_/g, " ");
  }
  function sumEvents(rows, key) {
    return rows.reduce(function (a, e) { return a + Number(e[key] || 0); }, 0);
  }
  function loadEvents() {
    sb.rpc("get_athar_event_stats").then(function (r) {
      var box = $("eventsBox");
      if (r.error) {
        box.innerHTML = '<p class="muted empty">النشاط غير مفعّل بعد: نفّذ ملف ' +
          'supabase-events.sql مرة واحدة في Supabase SQL Editor.</p>';
        return;
      }
      var rows = (r.data || []).slice();
      if (!rows.length) {
        box.innerHTML = '<p class="muted empty">لا نشاط مسجل بعد. أول ما يستخدم الزوار الموقع ستظهر الأرقام هنا.</p>';
        return;
      }
      var today = sumEvents(rows, "today"), week = sumEvents(rows, "week"),
          total = sumEvents(rows, "total");
      var topWeek = rows.slice().sort(function (a, b) {
        return Number(b.week || 0) - Number(a.week || 0) ||
               Number(b.today || 0) - Number(a.today || 0);
      })[0];
      var html = '<div class="act-cards">' +
        '<div class="act-card"><b>' + fmt(today) + '</b><span>نشاط اليوم</span><small>من بداية اليوم بتوقيت دبي</small></div>' +
        '<div class="act-card"><b>' + fmt(week) + '</b><span>نشاط هذا الأسبوع</span><small>من يوم الاثنين</small></div>' +
        '<div class="act-card"><b>' + fmt(total) + '</b><span>كل النشاط</span><small>منذ بدء القياس</small></div>' +
        '<div class="act-card"><b>' + fmt(topWeek.week) + '</b><span>الأكثر هذا الأسبوع</span><small>' +
          esc(evLabel(topWeek.name)) + '</small></div></div>';
      html += '<h4 style="margin:14px 0 8px;color:var(--adm-emerald)">أي قسم يستخدمه الناس أكثر؟</h4><div class="act-groups">';
      var grouped = {};
      EVENT_GROUPS.forEach(function (g) {
        var gr = rows.filter(function (e) { return g.names.indexOf(e.name) > -1; });
        gr.forEach(function (e) { grouped[e.name] = true; });
        var gt = sumEvents(gr, "today"), gw = sumEvents(gr, "week");
        var pct = week ? Math.round(gw / week * 100) : 0;
        html += '<div class="act-group"><h4>' + esc(g.title) + '</h4><p>' + esc(g.hint) +
          '<br><b>اليوم ' + fmt(gt) + ' · الأسبوع ' + fmt(gw) + '</b> (' + fmt(pct) +
          '% من نشاط الأسبوع)</p><span class="ev-bar"><i style="width:' + pct + '%"></i></span></div>';
      });
      var other = rows.filter(function (e) { return !grouped[e.name]; });
      if (other.length) {
        var ow = sumEvents(other, "week"), opct = week ? Math.round(ow / week * 100) : 0;
        html += '<div class="act-group"><h4>✨ أنشطة أخرى</h4><p>أفعال جديدة لم تُصنّف بعد' +
          '<br><b>اليوم ' + fmt(sumEvents(other, "today")) + ' · الأسبوع ' + fmt(ow) +
          '</b> (' + fmt(opct) + '% من نشاط الأسبوع)</p><span class="ev-bar"><i style="width:' +
          opct + '%"></i></span></div>';
      }
      html += '</div><h4 style="margin:16px 0 6px;color:var(--adm-emerald)">أكثر الأفعال تكرارًا</h4>' +
        '<p class="act-legend"><span>الرقم الأول: اليوم</span><span>الثاني: هذا الأسبوع</span>' +
        '<span>الثالث: المجموع الكلي</span><span>الشريط يقارن بالمجموع الكلي</span></p>';
      var maxTotal = Math.max.apply(null, rows.map(function (e) {
        return Number(e.total || 0);
      }).concat([1]));
      html += rows.slice().sort(function (a, b) {
        return Number(b.week || 0) - Number(a.week || 0) ||
               Number(b.total || 0) - Number(a.total || 0);
      }).slice(0, 15).map(function (e) {
        var pct = Math.round(Number(e.total || 0) / maxTotal * 100);
        return '<div class="ev-row"><span class="ev-name">' + esc(evLabel(e.name)) +
          '</span><span class="ev-nums">اليوم <b>' + fmt(e.today) + '</b> · الأسبوع <b>' +
          fmt(e.week) + '</b> · الكل <b>' + fmt(e.total) +
          '</b></span><span class="ev-bar"><i style="width:' + pct + '%"></i></span></div>';
      }).join("");
      box.innerHTML = html;
    }, function () {});
  }

  var META_LABELS = {
    whatsapp: "واتساب", system: "مشاركة الجهاز", copy: "نسخ الرابط", story: "ستوري",
    google: "بحساب جوجل", email: "بالإيميل", host: "صاحب الغرفة", guest: "ضيف",
    found: "وجد البيت", notfound: "لم يجد البيت", ok: "نجح", taken: "البيت مأخوذ",
    wrong: "كلمة خاطئة", morning: "أذكار الصباح", evening: "أذكار المساء",
    ansar: "حيّ الأنصار", nakhil: "بستان النخيل", souq: "سوق المدينة", bir: "بئر أَثَر",
    mosque: "المسجد", open: "فتح الدليل", on: "تشغيل", off: "إيقاف",
    enter: "دخول", exit: "خروج", ar: "بالعربية", en: "بالإنجليزية", none: "بدون علم"
  };
  function metaLabel(meta) {
    if (!meta) return "";
    var parts = String(meta).split(":");
    var first = META_LABELS[parts[0]];
    if (first) return first;
    if (/^[a-z_ -]+$/i.test(meta) && meta.length <= 24) return META_LABELS[meta] || "";
    return "";
  }
  function agoText(iso) {
    var mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    if (mins < 1) return "الآن";
    if (mins < 60) return "قبل " + fmt(mins) + " دقيقة";
    var hours = Math.round(mins / 60);
    if (hours < 24) return "قبل " + fmt(hours) + " ساعة";
    return "قبل " + fmt(Math.round(hours / 24)) + " يوم";
  }
  function loadRecent() {
    sb.rpc("get_athar_recent_events").then(function (r) {
      var box = $("recentBox");
      if (r.error) {
        if (isDenied(r)) { deny(); return; }
        box.innerHTML = '<p class="muted empty">«آخر ما حدث» يحتاج تفعيلًا مرة واحدة: نفّذ ملف ' +
          'supabase-admin-activity.sql في Supabase SQL Editor.</p>';
        return;
      }
      if (!r.data || !r.data.length) {
        box.innerHTML = '<p class="muted empty">لا أحداث حديثة بعد.</p>'; return;
      }
      box.innerHTML = r.data.map(function (e) {
        var meta = metaLabel(e.meta);
        var when = new Date(e.created_at).toLocaleString("ar-EG-u-nu-latn", {
          timeZone: "Asia/Dubai", day: "numeric", month: "short",
          hour: "numeric", minute: "2-digit" });
        return '<div class="recent-row"><span class="recent-dot">✦</span>' +
          '<div class="recent-main"><div class="recent-title">' + esc(evLabel(e.name)) +
          (meta ? ' <span class="chip">' + esc(meta) + '</span>' : '') +
          '</div><div class="recent-meta">' + esc(agoText(e.created_at)) + ' · ' +
          esc(when) + ' بتوقيت دبي</div></div></div>';
      }).join("");
    }, function () {});
  }

  // ---- Admin tools (supabase-admin-tools.sql, owner-gated) ----
  var toolsLoaded = {};
  function resetTools() {
    // Refresh re-fetches any tool tab that was already opened.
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
  var allHouses = [], houseFilter = "all";
  function copyText(text, doneMsg, msgEl) {
    function done() { if (msgEl) msgEl.textContent = doneMsg; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {
        if (msgEl) msgEl.textContent = text;
      });
    } else if (msgEl) msgEl.textContent = text;
  }
  function flagEmoji(cc) {
    if (!cc || !/^[A-Z]{2}$/.test(cc)) return "";
    return String.fromCodePoint(0x1F1E6 + cc.charCodeAt(0) - 65,
      0x1F1E6 + cc.charCodeAt(1) - 65) + " ";
  }
  function renderHouses() {
    var box = $("housesBox");
    var q = ($("housesSearch").value || "").trim().toLowerCase().replace(/^@/, "");
    var rows = allHouses.filter(function (h) {
      if (q && h.username.indexOf(q) === -1) return false;
      if (houseFilter === "bound") return !!h.owner_bound;
      if (houseFilter === "unbound") return !h.owner_bound;
      if (houseFilter === "founding") return !!h.founding;
      if (houseFilter === "paid") return Number(h.style_tier || 0) > 0;
      return true;
    });
    var sort = ($("housesSort") || {}).value || "plot";
    rows = rows.slice().sort(function (a, b) {
      if (sort === "newest")
        return String(b.created_at || "").localeCompare(String(a.created_at || ""));
      if (sort === "username") return a.username.localeCompare(b.username);
      if (sort === "tier")
        return Number(b.style_tier || 0) - Number(a.style_tier || 0) ||
          Number(a.plot_index || 0) - Number(b.plot_index || 0);
      return Number(a.plot_index || 0) - Number(b.plot_index || 0);
    });
    if (!rows.length) {
      box.innerHTML = '<p class="muted empty">' +
        (allHouses.length ? "لا بيوت مطابقة للبحث/الفلتر." : "لا بيوت بعد.") + "</p>";
      return;
    }
    box.innerHTML = rows.map(function (h) {
      var meta = [DISTRICTS[h.district] || h.district,
        h.founding ? "⭐ مؤسس" : "",
        h.owner_bound ? "🔑 مربوط" : "غير مربوط",
        h.style_tier ? "👑 مستوى $" + [0,1,2,3,5][h.style_tier] : ""].filter(Boolean).join(" · ");
      return '<div class="h-row"><div class="h-main">' +
        '<div class="h-name">' + flagEmoji(h.country_code) + "@" + esc(h.username) +
        ' <span class="chip ' + (h.owner_bound ? "st-ready" : "st-used") + '">' +
        (h.owner_bound ? "مربوط" : "بانتظار صاحبه") + "</span></div>" +
        '<div class="h-meta">' + esc(meta) + "</div></div>" +
        '<button class="tool-btn mini-btn" data-copy-user="' + esc(h.username) +
          '" aria-label="نسخ يوزر ' + esc(h.username) + '">نسخ اليوزر</button>' +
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
  // Census queue: «بيتي + علم» reservations (supabase-village-alasima.sql).
  // Before that SQL runs, say so plainly instead of faking a queue.
  function loadReservations() {
    var box = $("reservationsBox"); if (!box) return;
    sb.rpc("admin_list_village_reservations").then(function (r) {
      if (r.error) {
        if (isDenied(r)) { deny(); return; }
        $("reservationsCount").textContent = "—";
        box.innerHTML = '<p class="muted empty">غير مفعّل بعد: نفّذ ' +
          "supabase-village-alasima.sql في Supabase لتفعيل حجوزات التعداد.</p>";
        return;
      }
      var rows = r.data || [];
      $("reservationsCount").textContent = fmt(rows.length);
      if (!rows.length) {
        box.innerHTML = '<p class="muted empty">ما في حجوزات بانتظار التعداد بعد.</p>';
        return;
      }
      box.innerHTML = rows.map(function (h) {
        var meta = ["بيت رقم " + h.plot_index,
          h.country_code ? "علم " + h.country_code : "بلا علم",
          h.source || "", h.status === "reserved" ? "محجوز" : h.status]
          .filter(Boolean).join(" · ");
        return '<div class="h-row"><div class="h-main">' +
          '<div class="h-name">@' + esc(h.username) + "</div>" +
          '<div class="h-meta">' + esc(meta) + "</div></div>" +
          '<button class="tool-btn mini-btn" data-reserve-code="' + esc(h.username) +
          '">ولّد كوده</button></div>';
      }).join("");
      box.querySelectorAll("[data-reserve-code]").forEach(function (b) {
        b.onclick = function () {
          var inp = $("villageCodeInput");
          if (inp) {
            inp.value = "@" + b.getAttribute("data-reserve-code");
            inp.scrollIntoView({ behavior: "smooth", block: "center" });
            inp.focus();
          }
        };
      });
    }, function () {
      box.innerHTML = '<p class="muted empty">تعذّر جلب الحجوزات الآن.</p>';
    });
  }
  function loadHouses() {
    rpcTools("admin_list_village_houses", {}, $("housesBox"), function (data) {
      allHouses = data || [];
      $("housesCount").textContent = fmt(allHouses.length);
      if ($("housesCount2")) $("housesCount2").textContent = fmt(allHouses.length);
      $("villageHouses").textContent = fmt(allHouses.length);
      renderHouses(); renderGrowth(); renderGlobalSearch(); renderToday(); renderFollow();
    });
  }
  $("housesSearch").addEventListener("input", renderHouses);
  if ($("housesSort")) $("housesSort").addEventListener("change", renderHouses);
  document.querySelectorAll("[data-house-filter]").forEach(function (b) {
    b.addEventListener("click", function () {
      houseFilter = b.getAttribute("data-house-filter");
      document.querySelectorAll("[data-house-filter]").forEach(function (x) {
        x.setAttribute("aria-pressed",
          x.getAttribute("data-house-filter") === houseFilter ? "true" : "false");
      });
      renderHouses();
    });
  });
  $("housesBox").addEventListener("click", function (e) {
    var copyUser = e.target.getAttribute && e.target.getAttribute("data-copy-user");
    if (copyUser) {
      copyText("@" + copyUser, "اننسخ @" + copyUser + " ✅", $("villageMsg"));
      return;
    }
    var tierUser = e.target.getAttribute && e.target.getAttribute("data-tier");
    if (tierUser) {
      var sel = document.querySelector('[data-tier-sel="' + tierUser + '"]');
      var tier = sel ? Number(sel.value) : 0;
      var tierBtn = e.target;
      askConfirm("تفعيل مستوى $" + [0,1,2,3,5][tier] +
          " لبيت @" + tierUser + "؟ سوّها بس بعد تأكيد دفع Ko-fi/Ziina.", function () {
      tierBtn.disabled = true;
      sb.rpc("admin_set_house_tier",
        { p_username: tierUser, p_tier: tier }).then(function (r) {
        tierBtn.disabled = false;
        if (r.error) {
          $("villageMsg").textContent = /admin_set_house_tier|function/i.test(r.error.message || "")
            ? "غير مفعّل بعد: نفّذ supabase-village-house-style.sql في Supabase."
            : "تعذّر التفعيل: " + r.error.message;
          return;
        }
        $("villageMsg").textContent = "تفعّل مستوى بيت @" + tierUser + " ✅";
        logAction("tier_set", tierUser, "مستوى $" + [0,1,2,3,5][tier]);
        loadHouses();
      }, function () { tierBtn.disabled = false; });
      });
      return;
    }
    var del = e.target.getAttribute && e.target.getAttribute("data-del");
    var unb = e.target.getAttribute && e.target.getAttribute("data-unbind");
    var user = del || unb;
    if (!user) return;
    var delBtn = e.target;
    askConfirm(del
      ? "حذف بيت @" + user + " نهائيًا من القرية؟"
      : "فك ربط بيت @" + user + "؟ يقدر صاحبه يربطه من جديد بكوده الخاص.", function () {
    delBtn.disabled = true;
    sb.rpc(del ? "admin_delete_village_house" : "admin_unbind_village_house",
      { p_username: user }).then(function (r) {
      if (r.error) {
        if (isDenied(r)) { deny(); return; }
        $("villageMsg").textContent = "تعذّر التنفيذ: " + r.error.message;
        delBtn.disabled = false; return;
      }
      $("villageMsg").textContent = del
        ? "انحذف بيت @" + user + " ✅" : "انفك ربط بيت @" + user + " ✅";
      logAction(del ? "house_delete" : "house_unbind", user, null);
      loadHouses(); loadCounts();
    }, function () { delBtn.disabled = false; });
    });
  });
  $("villageCodeForm").onsubmit = function (e) {
    e.preventDefault();
    var user = $("villageCodeInput").value.trim().replace(/^@+/, "").toLowerCase();
    if (!/^[a-z0-9._]{1,30}$/.test(user)) {
      $("villageMsg").textContent = "اكتب يوزر إنستغرام صحيحًا.";
      return;
    }
    askConfirm("توليد كود خاص جديد لـ @" + user +
        "؟ أي كود سابق له يتوقف، والجديد لمرة واحدة.", function () {
    sb.rpc("admin_issue_village_code", { p_username: user }).then(function (r) {
      if (r.error) {
        if (isDenied(r)) { deny(); return; }
        $("villageMsg").textContent = /admin_issue_village_code|function/i.test(r.error.message || "")
          ? "غير مفعّل بعد: نفّذ supabase-village-personal-codes.sql في Supabase."
          : "تعذّر التوليد: " + r.error.message;
        return;
      }
      $("villageMsg").textContent = "كود @" + user + " الخاص: " + r.data +
        " ✅ انسخه وابعثه له — لمرة واحدة بس.";
      if (navigator.clipboard) navigator.clipboard.writeText(String(r.data)).catch(function () {});
      logAction("code_issue", user, null);
      loadCodes();
    }, function () {});
    });
  };

  // ---- Personal one-time codes list (owner only) ----
  var allCodes = [], codeFilter = "all";
  function codeState(c) {
    return c.revoked ? "revoked" : (c.used_at ? "used" : "ready");
  }
  function codeDate(iso) {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("ar-EG-u-nu-latn",
      { timeZone: "Asia/Dubai", day: "numeric", month: "short" });
  }
  function renderCodes() {
    var box = $("codesBox"); if (!box) return;
    var counts = { ready: 0, used: 0, revoked: 0 };
    allCodes.forEach(function (c) { counts[codeState(c)]++; });
    $("codesCount").textContent = fmt(allCodes.length);
    if ($("codesReady")) $("codesReady").textContent = fmt(counts.ready);
    if ($("codesUsed")) $("codesUsed").textContent = fmt(counts.used);
    $("codesSummary").innerHTML =
      [["الكل", allCodes.length], ["جاهز", counts.ready],
       ["مستعمل", counts.used], ["ملغي", counts.revoked]].map(function (p) {
        return '<div class="act-card"><b>' + fmt(p[1]) + "</b><span>" + p[0] + "</span></div>";
      }).join("");
    var q = ($("codesSearch").value || "").trim().toLowerCase().replace(/^@/, "");
    var rows = allCodes.filter(function (c) {
      return (!q || c.username.indexOf(q) > -1) &&
        (codeFilter === "all" || codeState(c) === codeFilter);
    });
    if (!rows.length) {
      box.innerHTML = '<p class="muted empty">' + (allCodes.length
        ? "لا أكواد مطابقة للبحث/الفلتر."
        : "لا أكواد مولّدة بعد. ولّد أول كود من الأعلى بكتابة يوزر صاحبه.") + "</p>";
      return;
    }
    var labels = { ready: "جاهز", used: "مستعمل", revoked: "ملغي" };
    box.innerHTML = rows.map(function (c) {
      var st = codeState(c);
      var meta = "وُلّد " + codeDate(c.created_at) +
        (c.used_at ? " · استُعمل " + codeDate(c.used_at) : "") +
        (c.has_house ? " · عنده بيت 🏠" : " · ما عنده بيت بعد");
      return '<div class="h-row"><div class="h-main">' +
        '<div class="h-name">@' + esc(c.username) +
        ' <span class="chip st-' + st + '">' + labels[st] + "</span></div>" +
        '<div class="h-meta">' + esc(meta) + "</div></div>" +
        '<button class="tool-btn mini-btn" data-code-copy="' + esc(c.username) +
          '" aria-label="نسخ يوزر ' + esc(c.username) + '">نسخ اليوزر</button>' +
        '<button class="tool-btn mini-btn" data-code-regen="' + esc(c.username) +
          '">إعادة توليد</button>' +
        (st === "ready"
          ? '<button class="tool-btn mini-btn danger" data-code-revoke="' +
            esc(c.username) + '">إلغاء</button>' : "") +
        "</div>";
    }).join("");
  }
  function loadCodes() {
    var box = $("codesBox"); if (!box) return;
    sb.rpc("admin_list_village_codes").then(function (r) {
      if (r.error) {
        if (isDenied(r)) { deny(); return; }
        $("codesCount").textContent = "—";
        box.innerHTML = '<p class="muted empty">قائمة الأكواد غير مفعّلة بعد: نفّذ ملف ' +
          'supabase-village-personal-codes.sql مرة واحدة في Supabase SQL Editor، ' +
          'وبعدها تظهر هنا حالة كل كود.</p>';
        return;
      }
      allCodes = r.data || [];
      renderCodes(); renderGlobalSearch(); renderGrowth(); renderToday(); renderFollow();
    }, function () {
      box.innerHTML = '<p class="muted empty">تعذّر جلب الأكواد. جرّب زر التحديث.</p>';
    });
  }
  if ($("codesSearch")) $("codesSearch").addEventListener("input", renderCodes);
  document.querySelectorAll("[data-code-filter]").forEach(function (b) {
    b.addEventListener("click", function () {
      codeFilter = b.getAttribute("data-code-filter");
      document.querySelectorAll("[data-code-filter]").forEach(function (x) {
        x.setAttribute("aria-pressed",
          x.getAttribute("data-code-filter") === codeFilter ? "true" : "false");
      });
      renderCodes();
    });
  });
  if ($("codesBox")) $("codesBox").addEventListener("click", function (e) {
    var g = function (a) { return e.target.getAttribute && e.target.getAttribute(a); };
    var copyU = g("data-code-copy"), regen = g("data-code-regen"),
        revoke = g("data-code-revoke");
    if (copyU) {
      copyText("@" + copyU, "اننسخ @" + copyU + " ✅", $("codesMsg"));
      return;
    }
    if (regen) {
      var regenBtn = e.target;
      askConfirm("إعادة توليد كود @" + regen +
          "؟ الكود الحالي يتوقف فورًا والجديد لمرة واحدة.", function () {
      regenBtn.disabled = true;
      sb.rpc("admin_issue_village_code", { p_username: regen }).then(function (r) {
        regenBtn.disabled = false;
        if (r.error) {
          if (isDenied(r)) { deny(); return; }
          $("codesMsg").textContent = "تعذّرت إعادة التوليد: " + r.error.message;
          return;
        }
        $("codesMsg").textContent = "كود @" + regen + " الجديد: " + r.data +
          " ✅ انسخه وابعثه له — لمرة واحدة بس.";
        if (navigator.clipboard)
          navigator.clipboard.writeText(String(r.data)).catch(function () {});
        logAction("code_issue", regen, "إعادة توليد");
        loadCodes();
      }, function () { regenBtn.disabled = false; });
      });
      return;
    }
    if (revoke) {
      var revokeBtn = e.target;
      askConfirm("إلغاء كود @" + revoke +
          "؟ ما عاد يقدر يبني بيته فيه.", function () {
      revokeBtn.disabled = true;
      sb.rpc("admin_revoke_village_code", { p_username: revoke }).then(function (r) {
        revokeBtn.disabled = false;
        if (r.error) {
          if (isDenied(r)) { deny(); return; }
          $("codesMsg").textContent = /admin_revoke_village_code|function/i.test(r.error.message || "")
            ? "الإلغاء غير مفعّل بعد: نفّذ supabase-village-personal-codes.sql في Supabase."
            : "تعذّر الإلغاء: " + r.error.message;
          return;
        }
        $("codesMsg").textContent = "انلغى كود @" + revoke + " ✅";
        logAction("code_revoke", revoke, null);
        loadCodes();
      }, function () { revokeBtn.disabled = false; });
      });
    }
  });


  // ---- Admin plus: alerts, growth, export, search, log, backup ----
  // Alerts poll lightly ONLY while this admin page is open and
  // visible; they are in-page banners, not phone notifications.
  var alertTimer = null, alertNoteShown = false;
  var housesBaseline = false, paymentsBaseline = false, codesBaseline = false;
  var seenHouses = {}, seenPayments = {}, seenCodeUsed = {}, pendingAlerts = [];
  function alertTime(iso) {
    if (!iso) return "";
    return agoText(iso) + " · " + new Date(iso).toLocaleString(
      "ar-EG-u-nu-latn", { timeZone: "Asia/Dubai", day: "numeric",
        month: "short", hour: "numeric", minute: "2-digit" });
  }
  function renderAlerts() {
    var banner = $("alertBanner"); if (!banner) return;
    banner.classList.toggle("hidden", !pendingAlerts.length);
    $("alertCount").textContent = fmt(pendingAlerts.length);
    $("alertList").innerHTML = pendingAlerts.map(function (a) {
      return '<div class="alert-row"><span>' + esc(a.icon) + "</span><span>" +
        esc(a.text) + '</span><span class="when">' + esc(alertTime(a.at)) +
        "</span></div>";
    }).join("");
  }
  function pushAlert(icon, text, at) {
    pendingAlerts.unshift({ icon: icon, text: text, at: at });
    pendingAlerts = pendingAlerts.slice(0, 12);
    renderAlerts();
  }
  function checkAlerts() {
    if (document.visibilityState !== "visible") return;
    sb.rpc("admin_list_village_houses").then(function (r) {
      if (r.error) { if (isDenied(r)) deny(); return; }
      (r.data || []).forEach(function (h) {
        if (!seenHouses[h.username]) {
          seenHouses[h.username] = true;
          if (housesBaseline)
            pushAlert("🏠", "بيت جديد @" + h.username +
              " في " + (DISTRICTS[h.district] || h.district || "القرية"),
              h.created_at);
        }
      });
      housesBaseline = true;
      if ((r.data || []).length !== allHouses.length ||
          (r.data || []).some(function (h) {
            return !allHouses.some(function (x) {
              return x.username === h.username; });
          })) {
        allHouses = r.data || [];
        $("housesCount").textContent = fmt(allHouses.length);
        if ($("housesCount2")) $("housesCount2").textContent = fmt(allHouses.length);
        $("villageHouses").textContent = fmt(allHouses.length);
        renderHouses(); renderGrowth(); renderGlobalSearch();
      }
      renderToday(); renderFollow();
    }, function () {});
    sb.rpc("admin_list_village_codes").then(function (r) {
      if (r.error) { if (isDenied(r)) deny(); return; }
      (r.data || []).forEach(function (c) {
        var usedKey = c.used_at || "";
        if (codesBaseline && usedKey && seenCodeUsed[c.username] !== usedKey)
          pushAlert("✅", "استُعمل كود @" + c.username + " وبنى بيته", c.used_at);
        seenCodeUsed[c.username] = usedKey;
      });
      codesBaseline = true;
      allCodes = r.data || [];
      renderCodes(); renderGrowth(); renderToday(); renderFollow(); renderGlobalSearch();
    }, function () {});
    sb.rpc("admin_list_kofi_payments", { p_limit: 50 }).then(function (r) {
      if (r.error) {
        paymentsState = "error";
        if (isDenied(r)) { deny(); return; }
        renderToday(); renderFollow();
        if (!alertNoteShown) {
          alertNoteShown = true;
          pushAlert("🔔", "تنبيه دفعات Ko-fi غير مفعّل بعد: نفّذ ملف " +
            "supabase-admin-plus.sql في Supabase SQL Editor.", null);
        }
        return;
      }
      (r.data || []).forEach(function (p) {
        if (!seenPayments[p.payment_key]) {
          seenPayments[p.payment_key] = true;
          if (paymentsBaseline)
            pushAlert("💰", "دفعة Ko-fi جديدة من @" + p.username +
              " — مستوى $" + [0,1,2,3,5][p.tier] + " (" + p.amount + " " +
              p.currency + ")" + (p.activated ? " وتفعّلت ✅" : " وبانتظار التفعيل"),
              p.created_at);
        }
      });
      paymentsBaseline = true;
      paymentsState = "ok"; dbState = "ok";
      allPayments = r.data || [];
      renderToday(); renderFollow(); renderGlobalSearch();
    }, function () {});
    // First successful check per source only records what already
    // exists; later checks alert on genuinely new houses/payments.
  }
  function startAlertWatch() {
    checkAlerts();
    if (alertTimer) return;
    alertTimer = setInterval(checkAlerts, 60000);
  }
  function stopAlertWatch() {
    if (alertTimer) { clearInterval(alertTimer); alertTimer = null; }
  }
  if ($("alertDismiss")) $("alertDismiss").onclick = function () {
    pendingAlerts = []; renderAlerts();
  };

  function dubaiDay(iso) {
    if (!iso) return "";
    try {
      return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai",
        year: "numeric", month: "2-digit", day: "2-digit" })
        .format(new Date(iso));
    } catch (e) { return String(iso).slice(0, 10); }
  }
  var growthDays = 30;
  function renderGrowth() {
    var box = $("growthBox"); if (!box) return;
    var days = [], counts = {};
    var todayKey = dubaiDay(new Date().toISOString()).split("-");
    for (var i = growthDays - 1; i >= 0; i--) {
      var d = new Date(Date.UTC(+todayKey[0], +todayKey[1] - 1,
        +todayKey[2] - i, 12));
      var key = d.toISOString().slice(0, 10);
      days.push({ key: key, label: growthDays > 7
        ? String(+key.slice(8, 10))
        : d.toLocaleDateString("ar-EG-u-nu-latn",
            { timeZone: "Asia/Dubai", weekday: "short" }) });
      counts[key] = { houses: 0, users: 0, codes: 0 };
    }
    allHouses.forEach(function (h) {
      var k = dubaiDay(h.created_at); if (counts[k]) counts[k].houses++;
    });
    allUsers.forEach(function (u) {
      var k = dubaiDay(u.signed_up_at); if (counts[k]) counts[k].users++;
    });
    allCodes.forEach(function (c) {
      var k = dubaiDay(c.created_at); if (counts[k]) counts[k].codes++;
    });
    var max = 1, totH = 0, totU = 0, totC = 0;
    days.forEach(function (d) {
      var c = counts[d.key];
      max = Math.max(max, c.houses, c.users, c.codes);
      totH += c.houses; totU += c.users; totC += c.codes;
    });
    box.innerHTML = '<div class="growth-chart' + (growthDays > 7 ? " d30" : "") +
      '" role="img" aria-label="بيوت جديدة ' + fmt(totH) +
      " ومسجلون جدد " + fmt(totU) + " وأكواد مولّدة " + fmt(totC) +
      " آخر " + fmt(growthDays) + ' يومًا">' + days.map(function (d, idx) {
        var c = counts[d.key];
        function bar(cls, n) {
          return '<span class="growth-bar ' + cls + '" title="' + esc(d.key) +
            ": " + fmt(n) + '" style="height:' +
            Math.max(2, Math.round(n / max * 92)) + 'px"><b>' + fmt(n) +
            "</b></span>";
        }
        var showLabel = growthDays <= 7 || idx % 5 === 0 || idx === days.length - 1;
        return '<div class="growth-day"><div class="growth-bars">' +
          bar("houses", c.houses) + bar("users", c.users) + bar("codes", c.codes) +
          '</div><span class="growth-label">' +
          (showLabel ? esc(d.label) : "") + "</span></div>";
      }).join("") + "</div>" +
      '<p class="growth-legend"><span><i style="background:var(--adm-emerald)"></i>' +
      "بيوت جديدة (" + fmt(totH) + ')</span><span>' +
      '<i style="background:var(--adm-gold2)"></i>مسجلون جدد (' + fmt(totU) +
      ')</span><span><i style="background:#2E7D52"></i>أكواد مولّدة (' +
      fmt(totC) + ")</span></p>";
  }
  document.querySelectorAll("[data-growth-days]").forEach(function (b) {
    b.addEventListener("click", function () {
      growthDays = Number(b.getAttribute("data-growth-days")) || 30;
      document.querySelectorAll("[data-growth-days]").forEach(function (x) {
        x.setAttribute("aria-pressed",
          x.getAttribute("data-growth-days") === String(growthDays) ? "true" : "false");
      });
      renderGrowth();
    });
  });

  // ---- Today panel, follow-up, today report (2026-12-18) ----
  function isToday(iso) {
    return !!iso && dubaiDay(iso) === dubaiDay(new Date().toISOString());
  }
  function todayCounts() {
    return {
      houses: allHouses.filter(function (h) { return isToday(h.created_at); }).length,
      codes: allCodes.filter(function (c) { return isToday(c.used_at); }).length,
      users: allUsers.filter(function (u) { return isToday(u.signed_up_at); }).length,
      payments: allPayments.filter(function (p) { return isToday(p.created_at); }).length
    };
  }
  function renderToday() {
    if (!$("todayHouses")) return;
    var t = todayCounts();
    $("todayHouses").textContent = fmt(t.houses);
    $("todayCodes").textContent = fmt(t.codes);
    $("todayUsers").textContent = fmt(t.users);
    $("todayPayments").textContent = paymentsState === "error" ? "—" : fmt(t.payments);
    $("todayDate").textContent = new Date().toLocaleDateString("ar-EG-u-nu-latn",
      { timeZone: "Asia/Dubai", weekday: "long", day: "numeric", month: "long" });
  }
  function followItems() {
    var cutoff = Date.now() - 3 * 24 * 3600 * 1000;
    return {
      codes: allCodes.filter(function (c) {
        return codeState(c) === "ready" && c.created_at &&
          new Date(c.created_at).getTime() < cutoff;
      }),
      houses: allHouses.filter(function (h) { return !h.owner_bound; }),
      payments: allPayments.filter(function (p) { return !p.activated; })
    };
  }
  function renderFollow() {
    var box = $("followBox"); if (!box) return;
    var f = followItems();
    var total = f.codes.length + f.houses.length + f.payments.length;
    $("followCount").textContent = fmt(total);
    if (!total) {
      box.innerHTML = '<p class="muted empty">✅ ما في شي يحتاج متابعة الحين.</p>';
      return;
    }
    function rows(items, kind, label) {
      if (!items.length) return "";
      return '<div class="follow-group"><h4>' + label + " (" + fmt(items.length) +
        ")</h4>" + items.slice(0, 5).map(function (x) {
          var user = x.username || "";
          var meta = kind === "code" ? "جاهز من " + codeDate(x.created_at)
            : kind === "house" ? (DISTRICTS[x.district] || x.district || "القرية")
            : "$" + [0,1,2,3,5][x.tier] + " · " + x.amount + " " + x.currency;
          return '<button class="gs-row" type="button" data-follow="' + kind +
            '" data-user="' + esc(user) + '"><span>@' + esc(user) +
            "</span><small>" + esc(meta) +
            '</small><span class="go">افتح ←</span></button>';
        }).join("") +
        (items.length > 5 ? '<p class="muted empty">و' + fmt(items.length - 5) +
          " غيرهم في تبويب القرية.</p>" : "") + "</div>";
    }
    box.innerHTML =
      rows(f.payments, "payment", "💰 دفعات بلا تفعيل") +
      rows(f.codes, "code", "🔑 أكواد جاهزة من أكثر من 3 أيام") +
      rows(f.houses, "house", "🏠 بيوت بلا ربط") +
      (paymentsState === "error"
        ? '<p class="muted empty">الدفعات غير مفعّلة بعد: نفّذ supabase-admin-plus.sql.</p>' : "");
  }
  if ($("followBox")) $("followBox").addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-follow]");
    if (!btn) return;
    var kind = btn.getAttribute("data-follow"), user = btn.getAttribute("data-user") || "";
    openTab("village");
    if (kind === "code") {
      $("codesSearch").value = user; renderCodes();
      $("codesSearch").scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      $("housesSearch").value = user; renderHouses();
      $("housesSearch").scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
  if ($("copyTodayBtn")) $("copyTodayBtn").onclick = function () {
    var t = todayCounts(), f = followItems();
    var date = new Date().toLocaleDateString("ar-EG-u-nu-latn",
      { timeZone: "Asia/Dubai", weekday: "long", day: "numeric", month: "long", year: "numeric" });
    var lines = [
      "📊 تقرير أَثَر — " + date + " (بتوقيت دبي)",
      "🏠 بيوت جديدة اليوم: " + t.houses + " (المجموع " + allHouses.length + ")",
      "✅ أكواد استُعملت اليوم: " + t.codes,
      "✉️ مسجلون جدد اليوم: " + t.users + " (المجموع " + allUsers.length + ")",
      "💰 دفعات اليوم: " + (paymentsState === "error" ? "غير مفعّلة بعد" : t.payments),
      "⚠️ يحتاج متابعة: " + (f.codes.length + f.houses.length + f.payments.length) +
        " (دفعات بلا تفعيل " + f.payments.length +
        "، أكواد قديمة جاهزة " + f.codes.length +
        "، بيوت بلا ربط " + f.houses.length + ")",
      "🔑 أكواد جاهزة: " + allCodes.filter(function (c) {
        return codeState(c) === "ready"; }).length,
      "🌐 https://athar-phi-lake.vercel.app/#/village"
    ];
    copyText(lines.join("\n"), "اننسخ تقرير اليوم ✅ الصقه وابعثه.", $("todayMsg"));
  };

  function downloadFile(name, content, type) {
    var blob = new Blob([content], { type: type });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function csvCell(v) {
    var s = String(v == null ? "" : v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // spreadsheet formula guard
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function villageRows() {
    var codes = {};
    allCodes.forEach(function (c) { codes[c.username] = c; });
    var seen = {}, rows = [];
    allHouses.forEach(function (h) {
      seen[h.username] = true;
      rows.push({ house: h, code: codes[h.username] || null });
    });
    allCodes.forEach(function (c) {
      if (!seen[c.username]) rows.push({ house: null, code: c });
    });
    return rows;
  }
  if ($("exportVillageCsvBtn")) $("exportVillageCsvBtn").onclick = function () {
    if (!allHouses.length && !allCodes.length) {
      $("toolsMsg").textContent = "افتح تبويب القرية أولًا لجلب البيوت والأكواد.";
      return;
    }
    var head = ["username", "district", "plot_index", "founding",
      "country_code", "owner_bound", "style_tier", "house_created_at",
      "code_status", "code_created_at", "code_used_at"];
    var lines = [head.join(",")].concat(villageRows().map(function (r) {
      var h = r.house || {}, c = r.code;
      return [h.username || c.username, h.district || "", h.plot_index,
        h.founding ? "yes" : (r.house ? "no" : ""), h.country_code || "",
        r.house ? (h.owner_bound ? "yes" : "no") : "", h.style_tier,
        h.created_at || "", c ? codeState(c) : "none",
        c ? c.created_at : "", c ? (c.used_at || "") : ""]
        .map(csvCell).join(",");
    }));
    downloadFile("athar-village-houses-codes.csv",
      "\uFEFF" + lines.join("\r\n"), "text/csv;charset=utf-8");
    $("toolsMsg").textContent = "انصدّر ملف البيوت والأكواد ✅ (" +
      fmt(lines.length - 1) + " صف)";
  };
  if ($("backupJsonBtn")) $("backupJsonBtn").onclick = function () {
    if (!allHouses.length && !allUsers.length) {
      $("toolsMsg").textContent = "انتظر جلب البيانات أو افتح تبويب القرية أولًا.";
      return;
    }
    // Names and village state only: no emails, no hashes, no secrets.
    var backup = {
      generated_at: new Date().toISOString(),
      houses: allHouses.map(function (h) {
        return { username: h.username, display_name: h.display_name,
          district: h.district, plot_index: h.plot_index,
          founding: !!h.founding, country_code: h.country_code,
          owner_bound: !!h.owner_bound, style_tier: h.style_tier || 0,
          created_at: h.created_at };
      }),
      codes: allCodes.map(function (c) {
        return { username: c.username, status: codeState(c),
          has_house: !!c.has_house, created_at: c.created_at,
          used_at: c.used_at };
      }),
      registered: allUsers.map(function (u) {
        return { display_name: u.display_name, total_xp: u.total_xp,
          provider: u.provider, signed_up_at: u.signed_up_at };
      })
    };
    downloadFile("athar-backup.json", JSON.stringify(backup, null, 2),
      "application/json;charset=utf-8");
    $("toolsMsg").textContent = "اننزّلت النسخة الاحتياطية ✅ بلا إيميلات وبلا هاشات.";
  };

  function normSearch(v) {
    return String(v == null ? "" : v).toLowerCase()
      .replace(/[\u064B-\u0652\u0640]/g, "")
      .replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/إ|أ|آ/g, "ا")
      .trim().replace(/^@/, "");
  }
  function searchScore(q, fields) {
    var best = -1;
    fields.forEach(function (f) {
      var v = normSearch(f);
      if (!v) return;
      var sc = v === q ? 3 : v.indexOf(q) === 0 ? 2 : v.indexOf(q) > -1 ? 1 : -1;
      if (sc > best) best = sc;
    });
    return best;
  }
  function renderGlobalSearch() {
    var box = $("globalResults"); if (!box) return;
    var q = normSearch($("globalSearch").value || "");
    if (q.length < 2) { box.innerHTML = ""; return; }
    function group(title, rows) {
      if (!rows.length) return "";
      return '<div class="gs-group"><h4>' + title + " (" + fmt(rows.length) +
        ")</h4>" + rows.slice(0, 6).join("") + "</div>";
    }
    function ranked(items, fieldsFn, rowFn) {
      return items.map(function (x) {
        return { x: x, sc: searchScore(q, fieldsFn(x)) };
      }).filter(function (r) { return r.sc > -1; })
        .sort(function (a, b) { return b.sc - a.sc; })
        .map(function (r) { return rowFn(r.x); });
    }
    var houses = ranked(allHouses, function (h) {
      return [h.username, h.display_name, DISTRICTS[h.district], h.district,
        h.owner_bound ? "مربوط" : "غير مربوط بانتظار صاحبه"];
    }, function (h) {
      return '<button class="gs-row" type="button" data-gs="house" data-user="' +
        esc(h.username) + '"><span>🏠 @' + esc(h.username) + "</span><small>" +
        esc(DISTRICTS[h.district] || h.district || "") + " · " +
        (h.owner_bound ? "مربوط" : "بانتظار صاحبه") +
        '</small><span class="go">افتح القرية ←</span></button>';
    });
    var codes = ranked(allCodes, function (c) {
      var labels = { ready: "جاهز", used: "مستعمل", revoked: "ملغي" };
      return [c.username, labels[codeState(c)], "كود"];
    }, function (c) {
      var labels = { ready: "جاهز", used: "مستعمل", revoked: "ملغي" };
      return '<button class="gs-row" type="button" data-gs="code" data-user="' +
        esc(c.username) + '"><span>🔑 @' + esc(c.username) +
        '</span><small>كود ' + labels[codeState(c)] +
        (c.has_house ? " · عنده بيت" : " · ما عنده بيت بعد") +
        '</small><span class="go">افتح الأكواد ←</span></button>';
    });
    var payments = ranked(allPayments, function (x) {
      return [x.username, "دفعة", x.activated ? "مفعلة" : "بلا تفعيل"];
    }, function (x) {
      return '<button class="gs-row" type="button" data-gs="house" data-user="' +
        esc(x.username) + '"><span>💰 @' + esc(x.username) +
        "</span><small>مستوى $" + [0,1,2,3,5][x.tier] + " · " +
        esc(x.amount) + " " + esc(x.currency) + " · " +
        (x.activated ? "مفعّلة ✅" : "بانتظار التفعيل") +
        '</small><span class="go">افتح بيته ←</span></button>';
    });
    var users = ranked(allUsers, function (u) {
      return [u.display_name];
    }, function (u) {
      return '<button class="gs-row" type="button" data-gs="user" data-user="' +
        esc(u.display_name || "") + '"><span>✉️ ' +
        esc(u.display_name || "بدون اسم") + "</span><small>⭐ " +
        fmt(u.total_xp) + ' نقطة</small><span class="go">افتح المسجلين ←</span></button>';
    });
    box.innerHTML = (houses.length || codes.length || payments.length || users.length)
      ? group("🏠 بيوت", houses) + group("🔑 أكواد", codes) +
        group("💰 دفعات", payments) + group("✉️ مسجلون", users)
      : '<p class="muted empty">لا نتائج عن «' + esc(q) +
        "». جرّب يوزر أو اسمًا آخر.</p>";
  }
  if ($("globalSearch")) {
    $("globalSearch").addEventListener("input", renderGlobalSearch);
    $("globalSearch").addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      var first = $("globalResults").querySelector("[data-gs]");
      if (first) { e.preventDefault(); first.click(); }
    });
    $("globalResults").addEventListener("click", function (e) {
      var btn = e.target.closest && e.target.closest("[data-gs]");
      if (!btn) return;
      var kind = btn.getAttribute("data-gs"),
          user = btn.getAttribute("data-user") || "";
      if (kind === "house") {
        openTab("village");
        $("housesSearch").value = user; renderHouses();
        $("housesSearch").scrollIntoView({ behavior: "smooth", block: "center" });
      } else if (kind === "code") {
        openTab("village");
        $("codesSearch").value = user; renderCodes();
        $("codesSearch").scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        openTab("users");
        show("usersSearch", true);
        $("usersSearch").value = user; renderUsers();
        $("usersSearch").scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  }

  var ACTION_LABELS = {
    code_issue: "🔑 ولّدت كودًا خاصًا",
    code_revoke: "🚫 ألغيت كودًا",
    tier_set: "👑 فعّلت تيير بيت",
    house_unbind: "🔓 فككت ربط بيت",
    house_delete: "🗑️ حذفت بيتًا"
  };
  function logAction(action, username, detail) {
    sb.rpc("admin_log_action", { p_action: action,
      p_username: username || null, p_detail: detail || null })
      .then(function () {
        if (toolsLoaded.activity) loadActionLog();
      }, function () {});
  }
  function loadActionLog() {
    var box = $("actionLogBox"); if (!box) return;
    sb.rpc("admin_list_action_log", { p_limit: 50 }).then(function (r) {
      if (r.error) {
        if (isDenied(r)) { deny(); return; }
        box.innerHTML = '<p class="muted empty">سجل الإجراءات غير مفعّل بعد: نفّذ ملف ' +
          'supabase-admin-plus.sql مرة واحدة في Supabase SQL Editor.</p>';
        return;
      }
      if (!r.data || !r.data.length) {
        box.innerHTML = '<p class="muted empty">لا إجراءات مسجلة بعد. أول إجراء تسوّيه من هنا بيظهر هنا.</p>';
        return;
      }
      box.innerHTML = r.data.map(function (l) {
        return '<div class="recent-row"><span class="recent-dot">🧾</span>' +
          '<div class="recent-main"><div class="recent-title">' +
          esc(ACTION_LABELS[l.action] || l.action) +
          (l.username ? ' <span class="chip" dir="ltr">@' + esc(l.username) +
            "</span>" : "") +
          (l.detail ? ' <span class="chip">' + esc(l.detail) + "</span>" : "") +
          '</div><div class="recent-meta">' + esc(alertTime(l.created_at)) +
          " بتوقيت دبي</div></div></div>";
      }).join("");
    }, function () {
      box.innerHTML = '<p class="muted empty">تعذّر جلب سجل الإجراءات. جرّب زر التحديث.</p>';
    });
  }

  function loadTop() {
    sb.rpc("get_leaderboard").then(function (r) {
      var box = $("topBox");
      if (r.error || !r.data || !r.data.length) {
        box.innerHTML = '<p class="muted empty">لا لاعبين بعد.</p>'; return;
      }
      var medals = ["🥇", "🥈", "🥉"];
      var top = r.data.slice(0, 10);
      var maxXp = Math.max.apply(null, top.map(function (u) {
        return Number(u.total_xp || 0);
      }).concat([1]));
      box.innerHTML = top.map(function (u, i) {
        var pct = Math.round(Number(u.total_xp || 0) / maxXp * 100);
        return '<div class="rank-row"><span class="rank-n">' +
          (medals[i] || fmt(i + 1)) + '</span><span class="rank-t">' +
          esc(u.display_name) + '</span><span class="u-xp">⭐ ' +
          fmt(u.total_xp) + ' نقطة</span></div>' +
          '<div class="xp-bar"><i style="width:' + pct + '%"></i></div>';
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
    var lastPay = allPayments.length ? allPayments[0] : null;
    box.innerHTML =
      statusRow("الدومين الحالي", host, "ok") +
      statusRow("الدومين المجاني", "athar-noor.is-a.dev — قيد المراجعة", "") +
      statusRow("نسخة الموقع (آخر نشر)", cacheVersion || "جارٍ الفحص…",
        cacheVersion ? "ok" : "") +
      statusRow("قاعدة البيانات",
        dbState === "ok" ? "متصلة وترد ✅" :
        dbState === "error" ? "لا ترد" : "جارٍ الفحص…",
        dbState === "ok" ? "ok" : dbState === "error" ? "bad" : "") +
      statusRow("تنبيهات الدفعات",
        paymentsState === "ok" ? "مفعّلة ✅" :
        paymentsState === "error" ? "غير مفعّلة: نفّذ supabase-admin-plus.sql" :
        "جارٍ الفحص…",
        paymentsState === "ok" ? "ok" : paymentsState === "error" ? "bad" : "") +
      statusRow("آخر دفعة",
        lastPay ? "@" + lastPay.username + " · $" + [0,1,2,3,5][lastPay.tier] +
          " · " + alertTime(lastPay.created_at) +
          (lastPay.activated ? " · مفعّلة ✅" : " · بانتظار التفعيل")
        : paymentsState === "ok" ? "لا دفعات بعد" : "—",
        lastPay && !lastPay.activated ? "bad" : lastPay ? "ok" : "") +
      statusRow("البيوت / الأكواد / المسجلون",
        fmt(allHouses.length) + " / " + fmt(allCodes.length) + " / " +
        fmt(allUsers.length), "ok");
    if (!cacheVersion) fetch("sw.js", { cache: "no-store" }).then(function (r) {
      return r.text();
    }).then(function (t) {
      var m = t.match(/CACHE\s*=\s*"([^"]+)"/);
      cacheVersion = m ? m[1] : "";
      if (box.children[2]) box.children[2].outerHTML =
        statusRow("نسخة الموقع (آخر نشر)", cacheVersion || "—",
          cacheVersion ? "ok" : "");
    }, function () {
      if (box.children[2]) box.children[2].outerHTML =
        statusRow("نسخة الموقع (آخر نشر)", "تعذّر الفحص", "bad");
    });
  }

  // Compact tabs: one panel at a time; village/activity/system
  // lazy-load on first open, refresh re-fetches already-open tools.
  var LOADERS = { village: function () { loadHouses(); loadCodes(); loadReservations(); },
    activity: function () { loadEvents(); loadRecent(); loadTop(); loadActionLog(); },
    system: loadStatus };
  function openTab(name) {
    document.querySelectorAll(".adm-tab").forEach(function (t) {
      t.setAttribute("aria-selected", t.getAttribute("data-tab") === name ? "true" : "false");
    });
    document.querySelectorAll(".adm-panel").forEach(function (pn) {
      pn.hidden = pn.id !== "panel-" + name;
    });
    if (LOADERS[name] && !toolsLoaded[name]) {
      toolsLoaded[name] = true; LOADERS[name]();
    }
  }
  document.querySelectorAll(".adm-tab").forEach(function (t) {
    t.addEventListener("click", function () { openTab(t.getAttribute("data-tab")); });
  });
  document.querySelectorAll("[data-goto-tab]").forEach(function (b) {
    b.addEventListener("click", function () {
      openTab(b.getAttribute("data-goto-tab"));
      window.scrollTo({ top: 0, behavior: "smooth" });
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
      stopOnlineWatch(); stopAlertWatch();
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
      stopOnlineWatch(); stopAlertWatch();
      show("statsBox", false);
      show("loginBox", true);
      msg("تم تسجيل الخروج.");
    });
  };
})();
