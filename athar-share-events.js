/* ATHAR — tasks 11-14 + measurement (2026-12-25).
   NEW standalone module; parent integration only (see report):
     <link rel="stylesheet" href="athar-share-events.css">
     <div data-athar-share-events></div>
     <script defer src="athar-share-events.js"></script>  (after config.js)
   House card preview/save/copy-invite/share (never auto-shares),
   neighbours (visit/gift/invite, accept/decline/block/report,
   rate limits) in LOCAL state only until a backend exists,
   toggleable events calendar, PWA install + offline notice,
   zoom a11y controls, aggregate analytics (allowlisted names,
   sanitized meta — never names, worship data, or invite codes).
   Task 14: no payments/domain/DNS here; nothing is charged. */
(function () {
  "use strict";
  if (window.AtharShareEvents) return;
  var LS = {
    neighbours: "athar-neighbours-v1", eventsOn: "athar-events-enabled-v1",
    country: "athar-country-challenge-v1", zoom: "athar-zoom-v1",
    installDismissed: "athar-install-dismissed-v1",
    firstInv: "athar-first-investigation-counted-v1",
    agg: "athar-aggregate-counts-v1"
  };
  function lang() {
    try { return localStorage.getItem("athar-lang") === "en" ? "en" : "ar"; }
    catch (e) { return "ar"; }
  }
  function L(ar, en) { return lang() === "en" ? en : ar; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function read(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || "null");
      return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function write(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); return true; }
    catch (e) { return false; }
  }
  function normUser(u) {
    return String(u || "").trim().replace(/^@/, "").toLowerCase()
      .replace(/[^a-z0-9._]/g, "").slice(0, 40);
  }

  /* ---------- aggregate analytics (measurement) ----------
     Allowlist only. Meta is reduced to [a-z0-9:_-] so a username,
     invite code, or worship detail can never ride along. Honors
     Do Not Track + the existing analytics opt-out. Inserts into
     public.events (supabase-events.sql) when Supabase is present;
     otherwise keeps local aggregate counts only. */
  var ALLOWED = { village_open: 1, build_start: 1, build_success: 1,
    first_investigation_complete: 1, share_use: 1 };
  var sbClient = null;
  function track(name, meta) {
    try {
      if (!ALLOWED[name]) return false;
      var m = meta ? String(meta).toLowerCase().replace(/[^a-z0-9:_-]/g, "").slice(0, 40) : null;
      var agg = read(LS.agg, {}); agg[name] = (agg[name] || 0) + 1; write(LS.agg, agg);
      if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return true;
      try { if (localStorage.getItem("athar-analytics-optout") === "1") return true; } catch (e) {}
      var C = window.ATHAR_CONFIG || {};
      if (window.supabase && C.supabaseUrl && C.supabaseAnonKey &&
          C.supabaseAnonKey.indexOf("REPLACE_") !== 0) {
        if (!sbClient) sbClient = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey);
        sbClient.from("events").insert({ name: name, lang: lang(), meta: m || null })
          .then(function () {}, function () {});
      }
      return true;
    } catch (e) { return false; }
  }
  function villageOpenOnce() {
    try {
      if (sessionStorage.getItem("athar-village-open-counted")) return;
      sessionStorage.setItem("athar-village-open-counted", "1");
    } catch (e) {}
    track("village_open");
  }
  function checkVillageRoute() {
    if (/^#\/village(\/|$|\?)/.test(location.hash || "")) villageOpenOnce();
  }
  window.addEventListener("hashchange", checkVillageRoute);
  /* Parent hooks: dispatch these CustomEvents (or call the API)
     from the real build/investigation success paths. */
  window.addEventListener("athar:build-start", function () { track("build_start"); });
  window.addEventListener("athar:build-success", function () { track("build_success"); });
  window.addEventListener("athar:first-investigation-complete", function () {
    if (read(LS.firstInv, 0)) return; write(LS.firstInv, 1);
    track("first_investigation_complete");
  });

  /* ---------- house lookup (existing local data, read-only) ---------- */
  var DISTRICTS = { ansar: ["حيّ الأنصار", "Ansar Quarter"],
    nakhil: ["بستان النخيل", "Palm Grove"], souq: ["سوق المدينة", "City Souq"],
    bir: ["بئر أَثَر", "Athar Well"] };
  var STAGES = [["خيمة صغيرة", "Small tent"], ["بيت طيني", "Mud hut"],
    ["بيت بفانوس", "Lantern house"], ["بيت بحديقة", "Garden house"],
    ["دار بطابقين", "Two-storey house"]];
  function myHouse() {
    var mine = read("myVillageHouse", null);
    var houses = (read("athar-village", {}) || {}).houses || [];
    if (mine && mine.username) {
      for (var i = 0; i < houses.length; i++)
        if (normUser(houses[i].username) === normUser(mine.username)) return houses[i];
      return { username: normUser(mine.username) }; /* token deliberately dropped */
    }
    return null;
  }
  function stageOf(house) {
    var s = Number(house && (house.stage != null ? house.stage : house.level));
    if (isFinite(s)) return Math.max(0, Math.min(4, s));
    var days = Number(house && house.participation_days) || 0;
    return days >= 25 ? 4 : days >= 10 ? 3 : days >= 4 ? 2 : days >= 1 ? 1 : 0;
  }
  function inviteUrl(house) {
    var base = (location.origin && location.origin.indexOf("http") === 0)
      ? location.origin + location.pathname : "https://athar-phi-lake.vercel.app/";
    var u = house && normUser(house.username);
    return base + "#/village" + (u ? "?invite=" + encodeURIComponent(u) : "");
  }

  /* ---------- 1080x1920 house card (task 11) ---------- */
  function drawHouseCard(house) {
    house = house || {};
    var W = 1080, H = 1920, cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var c = cv.getContext("2d"), stage = stageOf(house);
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0a4a3a"); g.addColorStop(.55, "#06362e"); g.addColorStop(1, "#021713");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    /* stars + lantern glow */
    c.fillStyle = "rgba(251,243,222,.8)";
    for (var i = 0; i < 90; i++) {
      var x = (i * 173) % W, y = (i * 211) % 900;
      c.beginPath(); c.arc(x, y, i % 3 + 1, 0, 7); c.fill();
    }
    var glow = c.createRadialGradient(540, 760, 40, 540, 760, 560);
    glow.addColorStop(0, "rgba(227,193,106,.35)"); glow.addColorStop(1, "rgba(227,193,106,0)");
    c.fillStyle = glow; c.fillRect(0, 120, W, 1280);
    /* ground */
    c.fillStyle = "#123f33"; c.beginPath(); c.ellipse(540, 1180, 560, 150, 0, 0, 7); c.fill();
    /* house grows with stage: tent -> two-storey */
    var bw = 300 + stage * 70, bh = 240 + stage * 90, bx = 540 - bw / 2, by = 1160 - bh;
    c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath();
    c.ellipse(540, 1170, bw * .72, 46, 0, 0, 7); c.fill();
    if (stage === 0) {
      c.fillStyle = "#e2b26b"; c.beginPath();
      c.moveTo(540, by); c.lineTo(bx + bw, 1160); c.lineTo(bx, 1160); c.closePath(); c.fill();
      c.fillStyle = "#0c4a43"; c.beginPath();
      c.moveTo(540, by + bh * .45); c.lineTo(610, 1160); c.lineTo(470, 1160);
      c.closePath(); c.fill();
    } else {
      c.fillStyle = "#f0dcb2"; c.fillRect(bx, by, bw, bh);
      c.fillStyle = "#8a5a2b"; c.beginPath();
      c.moveTo(bx - 40, by); c.lineTo(540, by - 150 - stage * 18);
      c.lineTo(bx + bw + 40, by); c.closePath(); c.fill();
      c.fillStyle = "#0c4a43";
      c.fillRect(490, 1160 - 190, 100, 190); /* door */
      c.fillStyle = "#ffe9a8";
      c.fillRect(bx + 45, by + 70, 74, 92); c.fillRect(bx + bw - 119, by + 70, 74, 92);
      if (stage >= 3) { c.fillRect(bx + 45, by + 230, 74, 92);
        c.fillRect(bx + bw - 119, by + 230, 74, 92); }
      if (stage >= 2) { /* lantern */
        c.strokeStyle = "#e3c16a"; c.lineWidth = 6;
        c.beginPath(); c.moveTo(640, 1000); c.lineTo(640, 1050); c.stroke();
        c.fillStyle = "#ffd97a"; c.beginPath(); c.arc(640, 1085, 30, 0, 7); c.fill();
      }
      if (stage >= 3) { /* garden palms */
        c.strokeStyle = "#2e7d4f"; c.lineWidth = 14;
        [bx - 90, bx + bw + 90].forEach(function (px) {
          c.beginPath(); c.moveTo(px, 1160); c.quadraticCurveTo(px + 18, 1010, px, 920); c.stroke();
          for (var k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(px, 920);
            c.quadraticCurveTo(px + k * 55, 855, px + k * 95, 905); c.stroke(); }
        });
      }
    }
    /* text: district, level, earned badge only — no private data */
    c.textAlign = "center"; c.fillStyle = "#e3c16a";
    c.font = "700 84px Amiri, serif";
    c.fillText(L("بيتي في قرية أَثَر", "My house in Athar Village"), 540, 210);
    c.fillStyle = "#fbf3de"; c.font = "800 72px Tajawal, sans-serif";
    var name = house.display_name || (house.username ? "@" + normUser(house.username) : "");
    if (name) c.fillText(String(name).slice(0, 32), 540, 1330);
    var d = DISTRICTS[house.district];
    c.font = "500 52px Tajawal, sans-serif"; c.fillStyle = "#d8e6de";
    c.fillText([d ? L(d[0], d[1]) : "", L("المستوى ", "Level ") + (stage + 1) +
      " · " + L(STAGES[stage][0], STAGES[stage][1])].filter(Boolean).join("  ·  "), 540, 1425);
    var badge = house.founding ? L("بيت مؤسِّس", "Founding house")
      : (Number(house.plot_index) >= 1 && Number(house.plot_index) <= 100)
        ? L("من أوائل المئة", "First Hundred") : "";
    if (badge) { c.fillStyle = "#e3c16a"; c.font = "700 50px Tajawal, sans-serif";
      c.fillText("🏅 " + badge, 540, 1515); }
    c.fillStyle = "#fbf3de"; c.font = "700 92px Amiri, serif";
    c.fillText(L("مين يصير جاري؟", "Who will be my neighbour?"), 540, 1680);
    c.font = "500 44px Tajawal, sans-serif"; c.fillStyle = "#b9c8c0";
    c.fillText(L("أَثَر — قرية تكبر كلما تعلّمت", "ATHAR — a village that grows as you learn"), 540, 1785);
    c.strokeStyle = "#b98a2e"; c.lineWidth = 8; c.strokeRect(28, 28, W - 56, H - 56);
    return cv;
  }
  function canvasBlob(cv) {
    return new Promise(function (res) {
      if (cv.toBlob) cv.toBlob(res, "image/png");
      else res(null);
    });
  }
  function openHouseCard(house) {
    house = house || myHouse();
    var old = document.querySelector(".ase-dialog"); if (old) old.remove();
    var dlg = document.createElement("dialog");
    dlg.className = "ase-dialog"; dlg.setAttribute("aria-label",
      L("بطاقة بيتي", "My house card"));
    if (!house) {
      dlg.innerHTML = "<p>" + esc(L("ابنِ بيتك أولًا ثم اصنع بطاقتك.",
        "Build your house first, then make your card.")) + "</p>" +
        '<div class="ase-row"><button type="button" data-x>' +
        esc(L("إغلاق", "Close")) + "</button></div>";
    } else {
      var cv = drawHouseCard(house);
      cv.className = "ase-preview"; cv.setAttribute("role", "img");
      cv.setAttribute("aria-label", L("معاينة بطاقة بيتك 1080×1920",
        "Preview of your 1080x1920 house card"));
      dlg.innerHTML = "<h3>" + esc(L("معاينة البطاقة", "Card preview")) + "</h3>" +
        '<p class="ase-muted">' + esc(L("لن يُشارك شيء إلا بضغطك.",
          "Nothing is shared until you tap.")) + "</p>" +
        '<div class="ase-row">' +
        '<button type="button" class="ase-btn-gold" data-save>' + esc(L("حفظ الصورة", "Save image")) + "</button>" +
        '<button type="button" data-copy>' + esc(L("نسخ رابط الدعوة", "Copy invite link")) + "</button>" +
        '<button type="button" data-share>' + esc(L("مشاركة", "Share")) + "</button>" +
        '<button type="button" data-x>' + esc(L("إغلاق", "Close")) + "</button></div>" +
        '<p class="ase-muted" role="status" data-msg></p>';
      dlg.insertBefore(cv, dlg.querySelector(".ase-row"));
      var msg = dlg.querySelector("[data-msg]");
      dlg.querySelector("[data-save]").onclick = function () {
        canvasBlob(cv).then(function (blob) {
          if (!blob) { msg.textContent = L("تعذّر إنشاء الصورة.", "Could not create the image."); return; }
          var a = document.createElement("a");
          a.href = URL.createObjectURL(blob); a.download = "athar-house-card.png";
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
          track("share_use", "save");
          msg.textContent = L("انحفظت الصورة.", "Image saved.");
        });
      };
      dlg.querySelector("[data-copy]").onclick = function () {
        var url = inviteUrl(house);
        function done() { track("share_use", "copy");
          msg.textContent = L("اننسخ رابط الدعوة.", "Invite link copied."); }
        if (navigator.clipboard && navigator.clipboard.writeText)
          navigator.clipboard.writeText(url).then(done, function () { window.prompt(L("انسخ الرابط", "Copy the link"), url); });
        else window.prompt(L("انسخ الرابط", "Copy the link"), url);
      };
      dlg.querySelector("[data-share]").onclick = function () {
        canvasBlob(cv).then(function (blob) {
          var text = L("مين يصير جاري في قرية أَثَر؟", "Who will be my neighbour in Athar Village?");
          var file = null;
          try { if (blob) file = new File([blob], "athar-house-card.png", { type: "image/png" }); } catch (e) {}
          if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
            navigator.share({ files: [file], title: "أَثَر | ATHAR", text: text + " " + inviteUrl(house) })
              .then(function () { track("share_use", "system"); }, function () {});
          } else if (navigator.share) {
            navigator.share({ title: "أَثَر | ATHAR", text: text, url: inviteUrl(house) })
              .then(function () { track("share_use", "system"); }, function () {});
          } else {
            msg.textContent = L("المشاركة المباشرة غير متاحة هنا — احفظ الصورة أو انسخ الرابط.",
              "Direct sharing is unavailable here — save the image or copy the link.");
          }
        });
      };
    }
    dlg.querySelector("[data-x]").onclick = function () { dlg.close(); dlg.remove(); };
    document.body.appendChild(dlg);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    return dlg;
  }

  /* ---------- neighbours, local state only (task 11) ----------
     No free-text messages in v1. Server sync needs a backend
     (see report); until then actions are labelled device-only
     and never move a house or notify anyone. */
  var GIFT_LIMIT = 3, INVITE_LIMIT = 5, VISIT_COOLDOWN_MS = 60 * 1000;
  function nbState() {
    var s = read(LS.neighbours, null);
    if (!s || typeof s !== "object") s = {};
    s.visits = s.visits || []; s.gifts = s.gifts || {};
    s.invites = s.invites || []; s.blocked = s.blocked || [];
    s.reports = s.reports || [];
    return s;
  }
  function todayKey() { return new Date().toISOString().slice(0, 10); }
  function neighbourAction(kind, target, gift) {
    var to = normUser(target), s = nbState(), now = Date.now();
    if (!to) return { ok: false, reason: "no_target" };
    if (s.blocked.indexOf(to) >= 0 && kind !== "unblock")
      return { ok: false, reason: "blocked" };
    if (kind === "visit") {
      var last = s.visits.filter(function (v) { return v.to === to; }).pop();
      if (last && now - last.ts < VISIT_COOLDOWN_MS)
        return { ok: false, reason: "rate_limited" };
      s.visits.push({ to: to, ts: now });
    } else if (kind === "gift") {
      var key = to + ":" + todayKey();
      if ((s.gifts[key] || 0) >= GIFT_LIMIT)
        return { ok: false, reason: "rate_limited" };
      s.gifts[key] = (s.gifts[key] || 0) + 1;
      s.visits.push({ to: to, ts: now, gift: gift === "lantern" ? "lantern" : "rose" });
    } else if (kind === "invite") {
      var sentToday = s.invites.filter(function (i) {
        return i.direction === "out" && new Date(i.ts).toISOString().slice(0, 10) === todayKey();
      }).length;
      if (sentToday >= INVITE_LIMIT) return { ok: false, reason: "rate_limited" };
      if (s.invites.some(function (i) { return i.to === to && i.status === "pending"; }))
        return { ok: false, reason: "already_pending" };
      s.invites.push({ id: "inv-" + now.toString(36), direction: "out", to: to,
        status: "pending", ts: now });
    } else if (kind === "block") {
      if (s.blocked.indexOf(to) < 0) s.blocked.push(to);
      s.invites.forEach(function (i) {
        if (i.to === to || i.from === to) i.status = "cancelled"; });
    } else if (kind === "unblock") {
      s.blocked = s.blocked.filter(function (b) { return b !== to; });
    } else if (kind === "report") {
      s.reports.push({ to: to, category: gift || "other", ts: now });
    } else return { ok: false, reason: "unknown" };
    write(LS.neighbours, s);
    return { ok: true, state: s };
  }
  function inviteDecision(id, decision) {
    var s = nbState(), found = null;
    s.invites.forEach(function (i) {
      if (i.id === id && i.status === "pending") {
        i.status = decision === "accept" ? "accepted"
          : decision === "decline" ? "declined" : "cancelled";
        i.decided_ts = Date.now(); found = i;
      }
    });
    if (!found) return { ok: false, reason: "not_pending" };
    write(LS.neighbours, s);
    /* Accepting never moves a house by itself — relocation needs
       both owners + server confirmation (backend blocker). */
    return { ok: true, invite: found };
  }

  /* ---------- events (task 12) ----------
     Dates are placeholders (null = not announced) — never invent
     a schedule or a result. Set start/end (ISO) when announced;
     state derives before/during/after. Toggle per event. */
  var EVENTS = [
    { id: "sailors_secrets", icon: "⛵", ar: "أسبوع أسرار البحّارة",
      en: "Sailors' Secrets Week", start: null, end: null,
      arD: "مغامرات الميناء ورحلات القزويني.", enD: "Harbour adventures and Qazwini voyages." },
    { id: "ramadan", icon: "🌙", ar: "رمضان في القرية", en: "Ramadan in the Village",
      start: null, end: null, arD: "محتوى رمضاني تعليمي.", enD: "Educational Ramadan content." },
    { id: "eid", icon: "🎉", ar: "العيد", en: "Eid", start: null, end: null,
      arD: "احتفال العيد في القرية.", enD: "Eid celebration in the village." },
    { id: "hajj_journey", icon: "🕋", ar: "رحلة الحج التعليمية",
      en: "The Hajj Learning Journey", start: null, end: null,
      arD: "رحلة تعليمية عبر محطات الحج.", enD: "A learning journey through the Hajj stations." },
    { id: "cordoba", icon: "🌿", ar: "أيام قرطبة", en: "Cordoba Days",
      start: null, end: null, arD: "أقواس وحدائق الأندلس.", enD: "Andalusian arches and gardens." },
    { id: "silk_road", icon: "🐫", ar: "طريق الحرير", en: "The Silk Road",
      start: null, end: null, arD: "قوافل وتجارة عبر القارات.", enD: "Caravans and trade across continents." },
    { id: "house_of_wisdom", icon: "📚", ar: "مهرجان بيت الحكمة",
      en: "House of Wisdom Festival", start: null, end: null,
      arD: "تحقيقات وكتب بيت الحكمة.", enD: "House of Wisdom investigations and books." }
  ];
  function eventState(ev, now) {
    if (!ev || !ev.start || !ev.end) return "unscheduled";
    var t = (now instanceof Date ? now : new Date(now || Date.now())).getTime();
    if (t < Date.parse(ev.start)) return "before";
    if (t <= Date.parse(ev.end)) return "during";
    return "after";
  }
  function eventsEnabled() {
    var saved = read(LS.eventsOn, {});
    return EVENTS.map(function (ev) {
      var copy = {}; for (var k in ev) copy[k] = ev[k];
      copy.enabled = saved[ev.id] !== false;
      copy.state = eventState(ev);
      return copy;
    });
  }
  function setEventEnabled(id, on) {
    var saved = read(LS.eventsOn, {}); saved[id] = !!on; write(LS.eventsOn, saved);
  }
  /* Country challenge: opt-in only, learning completion only —
     never worship. Stats come from the parent/backend; groups
     smaller than 20 are suppressed so nobody is identifiable. */
  function countryChallenge(stats) {
    var mine = read(LS.country, null);
    var rows = (stats || []).filter(function (r) {
      return r && Number(r.registered) >= 20; }).map(function (r) {
      var reg = Number(r.registered), done = Number(r.completed) || 0;
      return { country: String(r.country || "").slice(0, 2).toUpperCase(),
        registered: reg, completed: done,
        pct: reg ? Math.round(done / reg * 100) : 0 };
    }).sort(function (a, b) { return b.pct - a.pct; });
    return { joined: mine, rows: rows,
      sampleSize: rows.reduce(function (n, r) { return n + r.registered; }, 0) };
  }

  /* ---------- PWA install + offline (task 13) ---------- */
  var deferredInstall = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferredInstall = e; maybeInstallBanner();
  });
  window.addEventListener("appinstalled", function () {
    deferredInstall = null; hideBanner("ase-install");
  });
  function banner(id, html) {
    hideBanner(id);
    var b = document.createElement("div");
    b.className = "ase-banner"; b.id = id; b.setAttribute("role", "status");
    b.innerHTML = html; document.body.appendChild(b); return b;
  }
  function hideBanner(id) { var b = document.getElementById(id); if (b) b.remove(); }
  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
  }
  function maybeInstallBanner() {
    if (isStandalone() || !deferredInstall) return;
    var dismissed = Number(read(LS.installDismissed, 0)) || 0;
    if (Date.now() - dismissed < 14 * 864e5) return;
    var b = banner("ase-install",
      "<span>" + esc(L("ثبّت أَثَر على شاشتك الرئيسية", "Install ATHAR on your home screen")) + "</span>" +
      '<button type="button" data-install>' + esc(L("تثبيت", "Install")) + "</button>" +
      '<button type="button" data-dismiss aria-label="' + esc(L("إغلاق", "Dismiss")) + '">✕</button>');
    b.querySelector("[data-install]").onclick = promptInstall;
    b.querySelector("[data-dismiss]").onclick = function () {
      write(LS.installDismissed, Date.now()); hideBanner("ase-install");
    };
  }
  function promptInstall() {
    if (!deferredInstall) return Promise.resolve(false);
    deferredInstall.prompt();
    return deferredInstall.userChoice.then(function (r) {
      deferredInstall = null; hideBanner("ase-install");
      return r && r.outcome === "accepted";
    }, function () { return false; });
  }
  function offlineNotice() {
    if (navigator.onLine) { hideBanner("ase-offline"); return; }
    banner("ase-offline", "<span>⚠️ " + esc(L(
      "أنت غير متصل — تعرض النسخة المحفوظة، ولن نؤكد أي حفظ حتى يعود الاتصال.",
      "You are offline — showing the saved copy; no save will be confirmed until you reconnect.")) + "</span>");
  }
  window.addEventListener("offline", offlineNotice);
  window.addEventListener("online", offlineNotice);

  /* ---------- zoom a11y (task 13) ---------- */
  function setZoom(level) {
    level = Math.max(0, Math.min(3, Number(level) || 0));
    document.documentElement.classList.remove("ase-zoom-1", "ase-zoom-2", "ase-zoom-3");
    if (level) document.documentElement.classList.add("ase-zoom-" + level);
    write(LS.zoom, level); return level;
  }

  /* ---------- panel UI ---------- */
  function reasonText(r) {
    return { rate_limited: L("وصلت للحد اليوم — جرّب بكرة.", "Daily limit reached — try tomorrow."),
      blocked: L("هذا الجار محظور عندك.", "You have blocked this neighbour."),
      already_pending: L("عندك دعوة معلّقة لهذا الجار.", "An invite to this neighbour is already pending."),
      no_target: L("اكتب اسم الجار أولًا.", "Enter the neighbour's name first.")
    }[r] || L("تعذّر التنفيذ.", "Could not do that.");
  }
  function mount(el, opts) {
    if (!el) return null;
    opts = opts || {};
    var house = opts.house || myHouse();
    var s = nbState(), cc = countryChallenge(opts.countryStats);
    var zoom = Number(read(LS.zoom, 0)) || 0;
    el.innerHTML =
      '<section class="ase-panel" aria-label="' + esc(L("المشاركة والجيران والفعاليات", "Sharing, neighbours and events")) + '">' +
      "<h2>" + esc(L("شارك بيتك وادعُ جيرانك", "Share your house, invite neighbours")) + "</h2>" +
      '<div class="ase-row"><button type="button" class="ase-btn-gold" data-card>' +
        esc(L("📸 بطاقة بيتي ستوري", "📸 My house story card")) + "</button>" +
      '<button type="button" data-install-btn>' + esc(L("تثبيت التطبيق", "Install app")) + "</button></div>" +
      '<p class="ase-muted" data-install-hint></p>' +
      "<h3>" + esc(L("الجيران", "Neighbours")) + "</h3>" +
      '<p class="ase-muted">' + esc(L("الزيارات والهدايا والدعوات محفوظة على هذا الجهاز فقط حتى تُفعَّل خدمة الجيران على الخادم — لا رسائل حرة، ولا ينتقل بيت دون موافقة صاحبه.",
        "Visits, gifts and invites are stored on this device only until the neighbours service is enabled on the server — no free-text messages, and no house moves without its owner's consent.")) + "</p>" +
      '<div class="ase-row"><label>' + esc(L("اسم الجار", "Neighbour name")) +
        ' <input type="text" data-nb-name dir="ltr" autocomplete="off" placeholder="@username"></label></div>' +
      '<div class="ase-row">' +
        '<button type="button" data-nb="visit">' + esc(L("زيارة", "Visit")) + "</button>" +
        '<button type="button" data-nb="gift-rose">' + esc(L("🌹 وردة", "🌹 Rose")) + "</button>" +
        '<button type="button" data-nb="gift-lantern">' + esc(L("🏮 فانوس", "🏮 Lantern")) + "</button>" +
        '<button type="button" data-nb="invite">' + esc(L("دعوة للسكن بجواري", "Invite to live beside me")) + "</button>" +
        '<button type="button" data-nb="block">' + esc(L("حظر", "Block")) + "</button>" +
        '<button type="button" data-nb="unblock">' + esc(L("إلغاء الحظر", "Unblock")) + "</button>" +
        '<label>' + esc(L("سبب الإبلاغ", "Report reason")) +
          ' <select data-report-cat><option value="spam">' + esc(L("إزعاج", "Spam")) +
          '</option><option value="abuse">' + esc(L("إساءة", "Abuse")) +
          '</option><option value="other">' + esc(L("أخرى", "Other")) + "</select></label>" +
        '<button type="button" data-nb="report">' + esc(L("إبلاغ", "Report")) + "</button></div>" +
      '<p role="status" data-nb-msg></p><div data-nb-list></div>' +
      "<h3>" + esc(L("فعاليات القرية", "Village events")) + "</h3>" +
      '<div data-events></div>' +
      "<h3>" + esc(L("تحدي البلدان (اختياري)", "Country challenge (optional)")) + "</h3>" +
      '<p class="ase-muted">' + esc(L("نقارن نسبة إكمال التحدي التعليمي بين المسجلين في كل بلد — لا عبادات في المنافسة، والمجموعات الصغيرة لا تظهر.",
        "We compare learning-challenge completion among registrants per country — no worship in competition, and small groups are hidden.")) + "</p>" +
      '<div class="ase-row"><label><input type="checkbox" data-cc-join' +
        (cc.joined ? " checked" : "") + "> " + esc(L("أشارك في تحدي بلدي", "Join my country's challenge")) + "</label>" +
        '<label>' + esc(L("رمز البلد", "Country code")) +
        ' <input type="text" data-cc-code dir="ltr" maxlength="2" size="3" value="' +
        esc(cc.joined ? cc.joined.country : "") + '" placeholder="AE"></label></div>' +
      '<div data-cc-stats>' + (cc.rows.length
        ? '<ul class="ase-list">' + cc.rows.map(function (r) {
            return "<li><b>" + esc(r.country) + "</b> — " + r.pct + "% (" +
              r.completed + "/" + r.registered + ")</li>"; }).join("") + "</ul>" +
          '<p class="ase-muted">' + esc(L("حجم العينة: ", "Sample size: ")) + cc.sampleSize + "</p>"
        : '<p class="ase-muted">' + esc(L("لا نتائج بعد — تظهر النسب وحجم العينة عند توفر بيانات الخادم.",
            "No results yet — percentages and sample size appear when server data is available.")) + "</p>") +
      "</div>" +
      "<h3>" + esc(L("إمكانية الوصول", "Accessibility")) + "</h3>" +
      '<div class="ase-row"><span>' + esc(L("تكبير النص", "Text zoom")) + "</span>" +
        '<button type="button" data-zoom="-1" aria-label="' + esc(L("تصغير النص", "Zoom text out")) + '">−</button>' +
        '<span data-zoom-level aria-live="polite">' + (100 + zoom * 12.5) + "%</span>" +
        '<button type="button" data-zoom="1" aria-label="' + esc(L("تكبير النص", "Zoom text in")) + '">+</button></div>' +
      "</section>";
    var q = function (sel) { return el.querySelector(sel); };
    q("[data-card]").onclick = function () { openHouseCard(house); };
    q("[data-install-btn]").onclick = function () {
      if (isStandalone()) { q("[data-install-hint]").textContent =
        L("التطبيق مثبّت بالفعل.", "The app is already installed."); return; }
      if (deferredInstall) { promptInstall(); return; }
      q("[data-install-hint]").textContent = /iphone|ipad/i.test(navigator.userAgent)
        ? L("في سفاري: زر المشاركة ← «إضافة إلى الشاشة الرئيسية».",
            "In Safari: Share button → “Add to Home Screen”.")
        : L("من قائمة المتصفح اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».",
            "From the browser menu choose “Install app” or “Add to Home screen”.");
    };
    function renderNb() {
      var st = nbState(), box = q("[data-nb-list]");
      var pending = st.invites.filter(function (i) { return i.status === "pending"; });
      var gifts = st.visits.filter(function (v) { return v.gift; }).slice(-5).reverse();
      box.innerHTML =
        (pending.length ? '<ul class="ase-list">' + pending.map(function (i) {
          return "<li>" + esc(i.direction === "in"
            ? L("دعوة من ", "Invite from ") + "@" + i.from
            : L("دعوة إلى ", "Invite to ") + "@" + i.to) +
            ' <span class="ase-badge">' + esc(L("معلّقة", "Pending")) + "</span>" +
            ' <button type="button" data-inv-accept="' + esc(i.id) + '">' + esc(L("قبول", "Accept")) + "</button>" +
            ' <button type="button" data-inv-decline="' + esc(i.id) + '">' + esc(L("رفض", "Decline")) + "</button>" +
            ' <button type="button" data-inv-cancel="' + esc(i.id) + '">' + esc(L("إلغاء", "Cancel")) + "</button></li>";
        }).join("") + "</ul>" : "") +
        (gifts.length ? '<p class="ase-muted">' + esc(L("آخر الهدايا: ", "Latest gifts: ")) +
          gifts.map(function (v) { return (v.gift === "lantern" ? "🏮" : "🌹") + " @" + esc(v.to); }).join(" · ") + "</p>" : "") +
        (st.blocked.length ? '<p class="ase-muted">' + esc(L("المحظورون: ", "Blocked: ")) +
          st.blocked.map(function (b) { return "@" + esc(b); }).join(" · ") + "</p>" : "");
      box.querySelectorAll("[data-inv-accept]").forEach(function (b) {
        b.onclick = function () { inviteDecision(b.getAttribute("data-inv-accept"), "accept"); renderNb(); }; });
      box.querySelectorAll("[data-inv-decline]").forEach(function (b) {
        b.onclick = function () { inviteDecision(b.getAttribute("data-inv-decline"), "decline"); renderNb(); }; });
      box.querySelectorAll("[data-inv-cancel]").forEach(function (b) {
        b.onclick = function () { inviteDecision(b.getAttribute("data-inv-cancel"), "cancel"); renderNb(); }; });
    }
    el.querySelectorAll("[data-nb]").forEach(function (b) {
      b.onclick = function () {
        var kind = b.getAttribute("data-nb"), target = q("[data-nb-name]").value;
        var r = kind.indexOf("gift-") === 0
          ? neighbourAction("gift", target, kind.slice(5))
          : neighbourAction(kind, target, q("[data-report-cat]").value);
        q("[data-nb-msg]").textContent = r.ok
          ? L("تم — محفوظ على هذا الجهاز.", "Done — saved on this device.")
          : reasonText(r.reason);
        renderNb();
      };
    });
    renderNb();
    function renderEvents() {
      q("[data-events]").innerHTML = eventsEnabled().map(function (ev) {
        var stateTxt = { before: L("قادمة", "Upcoming"), during: L("جارية الآن", "Live now"),
          after: L("انتهت", "Ended"), unscheduled: L("يُعلن موعدها قريبًا", "Dates to be announced") }[ev.state];
        return '<div class="ase-card"><b>' + ev.icon + " " + esc(L(ev.ar, ev.en)) + "</b> " +
          '<span class="ase-badge">' + esc(stateTxt) + "</span>" +
          "<p>" + esc(L(ev.arD, ev.enD)) + "</p>" +
          '<label><input type="checkbox" data-ev="' + ev.id + '"' +
          (ev.enabled ? " checked" : "") + "> " +
          esc(L("تفعيل هذه الفعالية عندي", "Enable this event for me")) + "</label></div>";
      }).join("");
      q("[data-events]").querySelectorAll("[data-ev]").forEach(function (cb) {
        cb.onchange = function () { setEventEnabled(cb.getAttribute("data-ev"), cb.checked); };
      });
    }
    renderEvents();
    function saveCountry() {
      if (q("[data-cc-join]").checked) {
        var code = q("[data-cc-code]").value.trim().toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2);
        if (code.length === 2) write(LS.country, { country: code, ts: Date.now() });
      } else { try { localStorage.removeItem(LS.country); } catch (e) {} }
    }
    q("[data-cc-join]").onchange = saveCountry;
    q("[data-cc-code]").onchange = saveCountry;
    el.querySelectorAll("[data-zoom]").forEach(function (b) {
      b.onclick = function () {
        zoom = setZoom(zoom + Number(b.getAttribute("data-zoom")));
        q("[data-zoom-level]").textContent = (100 + zoom * 12.5) + "%";
      };
    });
    return el;
  }

  /* ---------- boot ---------- */
  setZoom(Number(read(LS.zoom, 0)) || 0);
  checkVillageRoute();
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", function () {
      offlineNotice();
      document.querySelectorAll("[data-athar-share-events]").forEach(function (el) { mount(el); });
    });
  else {
    offlineNotice();
    document.querySelectorAll("[data-athar-share-events]").forEach(function (el) { mount(el); });
  }

  window.AtharShareEvents = {
    mount: mount, openHouseCard: openHouseCard, drawHouseCard: drawHouseCard,
    inviteUrl: inviteUrl, neighbourAction: neighbourAction,
    inviteDecision: inviteDecision, events: eventsEnabled,
    eventState: eventState, setEventEnabled: setEventEnabled,
    countryChallenge: countryChallenge, promptInstall: promptInstall,
    setZoom: setZoom, track: track,
    trackBuildStart: function () { track("build_start"); },
    trackBuildSuccess: function () { track("build_success"); },
    trackFirstInvestigation: function () {
      if (!read(LS.firstInv, 0)) { write(LS.firstInv, 1);
        track("first_investigation_complete"); } },
    aggregateCounts: function () { return read(LS.agg, {}); }
  };
})();
