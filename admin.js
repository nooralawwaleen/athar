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
    stopOnlineWatch();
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
    box.innerHTML =
      statusRow("الدومين الحالي", host, "ok") +
      statusRow("الدومين المجاني", "athar-noor.is-a.dev — قيد المراجعة", "") +
      statusRow("نسخة الموقع", "جارٍ الفحص…", "");
    fetch("sw.js", { cache: "no-store" }).then(function (r) {
      return r.text();
    }).then(function (t) {
      var m = t.match(/CACHE\s*=\s*"([^"]+)"/);
      box.children[2].outerHTML = statusRow("نسخة الموقع",
        m ? m[1] : "—", m ? "ok" : "");
    }, function () {
      box.children[2].outerHTML = statusRow("نسخة الموقع", "تعذّر الفحص", "bad");
    });
  }

  // Compact tabs: one panel at a time; village/activity/system
  // lazy-load on first open, refresh re-fetches already-open tools.
  var LOADERS = { village: loadHouses,
    activity: function () { loadEvents(); loadRecent(); loadTop(); },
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
      stopOnlineWatch();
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
      stopOnlineWatch();
      show("statsBox", false);
      show("loginBox", true);
      msg("تم تسجيل الخروج.");
    });
  };
})();
