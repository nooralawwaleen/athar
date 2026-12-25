/* ATHAR visitor layer — phase 1, tasks 1-5 (2026-12-25).
   New-file overlay ONLY: it never edits app.js / index.html / styles.css.
   Integration (parent): load AFTER village-loader.js and BEFORE app.js
   (all defer), plus athar-visitor.css after styles.css. Loading it after
   app.js still works, except an initial #/village visit may already have
   started the 3D layer before a saved 2D preference is applied.

   What it hooks, without touching existing flows/data:
   - The existing claim form (#villageClaimForm) still submits to the
     existing claim_house5 RPC via app.js. This layer only unifies the
     copy, guards duplicate submits, and renders success/failure states.
     No house is created, renumbered, reset or moved here; balances and
     progress are untouched.
   - Ownership stays exactly as app.js has it: a secret device token
     (myVillageHouse) and, when signed in, app.js's own account linking
     (my_house_by_account / link_house_to_my_account). This layer cannot
     verify from outside whether the account-link SQL is live, so its
     copy is device-honest and never promises cross-device recovery.
   - Privacy toggles + map mode persist in localStorage only. The toggles
     do NOT change what other visitors see until a backend stores and
     enforces them (see report); the UI says so plainly.

   Events dispatched: athar-visitor:ready, :claim-pending, :claim-success,
   :claim-failure, :privacy, :map-mode.
   Events accepted: athar-visitor:open-build, :open-explore,
   :set-map-mode {detail:{mode:"auto"|"2d"|"3d"}}. */
(function () {
  "use strict";
  if (window.__atharVisitorLoaded) return;
  window.__atharVisitorLoaded = true;

  var LS_PRIVACY = "athar-visitor-privacy";
  var LS_MAP_MODE = "athar-map-mode";
  var SS_OPEN_BUILD = "athar-visitor-open-build";

  var T = {
    ar: {
      buildTitle: "ابنِ بيتك في قرية أَثَر",
      buildDesc: "اختر اسمًا لبيتك، ثم طوّره مع كل مغامرة تتعلّم منها.",
      buildBtn: "ابنِ بيتي الآن",
      buildHelp: "١. اختر اسمًا مستعارًا. ٢. أضف علم بلدك إذا رغبت. ٣. اضغط على ابنِ بيتي، ثم شوف مكانه على الخريطة.",
      built: "تم بناء بيتك!",
      seeHouse: "شوف بيتي",
      firstMission: "ابدأ أول مهمة",
      fail: "تعذّر تأكيد الحفظ. تحقّق من اتصالك وحاول مرة ثانية.",
      goHouse: "اذهب إلى بيتي",
      searchHouse: "ابحث عن بيت",
      namePh: "اسم مستعار لبيتك…",
      visibility: "قبل الحفظ: سيظهر للآخرين الاسم الذي تختاره، وعلم بلدك إن أضفته، ومكان بيتك على الخريطة. الاسم الظاهر منفصل عن ملكية البيت، ولا يظهر بريدك أو بيانات حسابك الخاصة.",
      building: "جارٍ بناء بيتك…",
      deviceOnly: "بيتك محفوظ على هذا الجهاز فقط، وقد تفقده عند مسح بيانات المتصفح.",
      deviceLink: "بيتك محفوظ على هذا الجهاز. اربطه بحسابك لاسترجاعه على جهاز آخر.",
      linkNote: "سجّل دخولك من هذا الجهاز أولًا ليُربط بيتك بحسابك، ثم سجّل بنفس الحساب على الجهاز الآخر.",
      saveAccount: "حفظ تقدمي بحساب",
      restoreHouse: "استرجاع بيتي",
      restoreNote: "عندك بيت مرتبط بحساب؟ سجّل دخولك بنفس الحساب لاسترجاعه. لن نستبدل بيتًا موجودًا على هذا الجهاز تلقائيًا.",
      conflict: "يوجد بيت على هذا الجهاز وبيت مختلف مرتبط بحسابك. لم نستبدل أيًّا منهما — اختر بنفسك أيّهما تريد متابعته.",
      privacyH: "خصوصية بيتي",
      privacyNote: "تُحفظ هذه الخيارات على هذا الجهاز حاليًا، ولا تغيّر ما يراه الآخرون بعد.",
      showName: "إظهار الاسم", showFlag: "إظهار العلم",
      allowVisits: "السماح بالزيارات", allowInvites: "السماح بالدعوات",
      myHouse: "بيتي", search: "بحث", explore: "استكشف",
      recenter: "إعادة الخريطة إلى المركز", close: "إغلاق",
      exploreH: "استكشف القرية", cities: "المدن والأحياء",
      landmarks: "المعالم", landmarkList: "قائمة المعالم النصية",
      tour: "الجولة", caravan: "قافلة الأصدقاء", soon: "قريبًا",
      openWorldSoon: "العالم المفتوح — قريبًا",
      mapMode: "عرض الخريطة", modeAuto: "تلقائي",
      mode2d: "اقتصادي 2D", mode3d: "ثلاثي الأبعاد 3D",
      retry3d: "إعادة محاولة العرض ثلاثي الأبعاد",
      lightMap: "فعّلنا الخريطة الخفيفة لتناسب جهازك",
      loadingVillage: "جارٍ تحميل بيانات القرية…",
      growthStage: "مرحلة نمو القرية",
      heroH: "مرحبًا بك في عالم أَثَر",
      heroSub: "اكتشف قصة، ابنِ بيتك، واترك أثرًا.",
      heroBuild: "ابنِ بيتك مجانًا",
      heroInv: "ابدأ أول تحقيق",
      heroExplore: "استكشف القرية",
      continueAdv: "أكمل مغامرتك",
      clues: "أجبت عن {n} من الأدلة حتى الآن",
      groupBenefit: "فائدة اليوم والأذكار",
      groupMissions: "المهام والصندوق",
      groupLeaders: "المتصدرون",
      leadersLink: "شوف قاعة المتصدرين"
    },
    en: {
      buildTitle: "Build your house in Athar Village",
      buildDesc: "Choose a name for your house, then grow it with every adventure you learn from.",
      buildBtn: "Build my house now",
      buildHelp: "1. Choose a nickname. 2. Add your country's flag if you like. 3. Tap Build my house, then see its place on the map.",
      built: "Your house is built!",
      seeHouse: "See my house",
      firstMission: "Start your first mission",
      fail: "We could not confirm saving. Check your connection and try again.",
      goHouse: "Go to my house",
      searchHouse: "Search for a house",
      namePh: "A nickname for your house…",
      visibility: "Before you save: others will see the name you choose, your flag if you add one, and your house's place on the map. The display name is separate from house ownership, and your email and private account details are never shown.",
      building: "Building your house…",
      deviceOnly: "Your house is saved on this device only, and you may lose it if you clear your browser data.",
      deviceLink: "Your house is saved on this device. Link it to your account to restore it on another device.",
      linkNote: "Sign in on this device first so your house links to your account, then sign in with the same account on the other device.",
      saveAccount: "Save my progress with an account",
      restoreHouse: "Restore my house",
      restoreNote: "Have a house linked to an account? Sign in with that account to restore it. We will never automatically replace a house already on this device.",
      conflict: "There is a house on this device and a different house linked to your account. Neither was replaced — choose yourself which one to continue with.",
      privacyH: "My house privacy",
      privacyNote: "These options are currently saved on this device only and do not yet change what others see.",
      showName: "Show my name", showFlag: "Show my flag",
      allowVisits: "Allow visits", allowInvites: "Allow invitations",
      myHouse: "My house", search: "Search", explore: "Explore",
      recenter: "Recentre the map", close: "Close",
      exploreH: "Explore the village", cities: "Cities & quarters",
      landmarks: "Landmarks", landmarkList: "Landmark text list",
      tour: "Tour", caravan: "Friends' Caravan", soon: "Coming soon",
      openWorldSoon: "Open world — coming soon",
      mapMode: "Map display", modeAuto: "Automatic",
      mode2d: "Lightweight 2D", mode3d: "3D",
      retry3d: "Retry the 3D display",
      lightMap: "We switched on the light map to suit your device",
      loadingVillage: "Loading village data…",
      growthStage: "Village growth stage",
      heroH: "Welcome to the world of ATHAR",
      heroSub: "Discover a story, build your house, and leave a mark.",
      heroBuild: "Build your house for free",
      heroInv: "Start your first investigation",
      heroExplore: "Explore the village",
      continueAdv: "Continue your adventure",
      clues: "You have answered {n} clues so far",
      groupBenefit: "Today's benefit & adhkar",
      groupMissions: "Missions & chest",
      groupLeaders: "Leaderboard",
      leadersLink: "See the leaderboard"
    }
  };

  function lang() {
    try {
      if (localStorage.getItem("athar-lang") === "en") return "en";
    } catch (e) {}
    return document.documentElement.lang === "en" ? "en" : "ar";
  }
  function t(k) { return T[lang()][k] || T.ar[k] || k; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $all(s, r) {
    return Array.prototype.slice.call((r || document).querySelectorAll(s));
  }
  function emit(name, detail) {
    try {
      document.dispatchEvent(new CustomEvent(name, { detail: detail || {} }));
    } catch (e) {}
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ---------- ownership / session facts readable from outside app.js --- */
  function myHouse() {
    try {
      var v = JSON.parse(lsGet("myVillageHouse") || "null");
      if (v && v.username) return v.username;
      var owners = JSON.parse(lsGet("athar-village-owners") || "{}");
      var keys = Object.keys(owners || {});
      return keys.length ? keys[0] : null;
    } catch (e) { return null; }
  }
  function signedIn() {
    var label = $("#authLabel");
    // app.js hides the "sign in" label when a user session exists.
    return !!(label && label.hidden);
  }
  function profileHouse() {
    var box = $("#profileVillage");
    if (!box) return null;
    var m = (box.textContent || "").match(/@([A-Za-z0-9_.]+)/);
    return m ? m[1].toLowerCase() : null;
  }
  function progress() {
    try {
      var s = JSON.parse(lsGet("athar") || "{}");
      var answered = s.answeredQ ? Object.keys(s.answeredQ).length : 0;
      var done = s.done ? Object.keys(s.done).filter(function (k) {
        return s.done[k];
      }) : [];
      return { answered: answered, done: done, xp: s.xp || 0,
        has: answered > 0 || done.length > 0 || (s.xp || 0) > 0 };
    } catch (e) { return { answered: 0, done: [], xp: 0, has: false }; }
  }

  /* ---------- task 4: map mode (decided before app.js starts 3D) ------ */
  function mapMode() {
    var m = lsGet(LS_MAP_MODE);
    return m === "2d" || m === "3d" ? m : "auto";
  }
  function webglOk() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext &&
        (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) { return false; }
  }
  function weakDevice() {
    var n = navigator || {};
    if (!webglOk()) return true;
    if (n.connection && n.connection.saveData) return true;
    if (typeof n.deviceMemory === "number" && n.deviceMemory <= 2) return true;
    if (typeof n.hardwareConcurrency === "number" &&
        n.hardwareConcurrency <= 2) return true;
    return false;
  }
  var lightNoticeShown = false;
  function showLightNotice() {
    if (lightNoticeShown) return;
    lightNoticeShown = true;
    var wrap = $("#villageMapWrap");
    if (!wrap) return;
    var el = document.createElement("div");
    el.className = "av-toast";
    el.setAttribute("data-av", "1");
    el.setAttribute("role", "status");
    el.textContent = t("lightMap");
    wrap.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 6000);
  }
  function applyMapModeEarly() {
    var mode = mapMode();
    var light = mode === "2d" || (mode === "auto" && weakDevice());
    document.documentElement.setAttribute("data-av-map-mode", mode);
    if (!light) return;
    document.documentElement.setAttribute("data-av-map-light", "1");
    // Do not load the heavy 3D bundle at all in light mode. app.js treats
    // a rejected loader as "3D failed" and keeps the 2D canvas.
    // (village-loader.js may still preload village3d.js on hover/focus of
    // a village link — its listener closes over its own loader; gating
    // that is a one-line parent change, see report.)
    window.ATHAR_LAZY_VILLAGE = function () {
      return Promise.reject(new Error("athar-visitor: light map mode"));
    };
    if (mode === "auto") {
      // Fallback, not a user choice: tell them briefly once in village.
      var iv = setInterval(function () {
        if ($("#villageMapWrap") && location.hash.indexOf("#/village") === 0) {
          clearInterval(iv); showLightNotice();
        }
      }, 600);
      setTimeout(function () { clearInterval(iv); }, 30000);
    }
  }
  function setMapMode(mode, reloadIfNeeded) {
    if (mode !== "auto" && mode !== "2d" && mode !== "3d") mode = "auto";
    var prev = mapMode();
    lsSet(LS_MAP_MODE, mode);
    document.documentElement.setAttribute("data-av-map-mode", mode);
    emit("athar-visitor:map-mode", { mode: mode });
    if (mode === prev) return;
    var wrap3d = $("#village3d"), canvas = $("#villageCanvas");
    var threeReady = !!(wrap3d && !wrap3d.classList.contains("hidden"));
    if (mode === "2d" && threeReady) {
      // Switch down live: stop 3D, bring the 2D canvas back.
      try {
        if (window.__atharVillage3D && window.__atharVillage3D.stop)
          window.__atharVillage3D.stop();
      } catch (e) {}
      wrap3d.classList.add("hidden");
      if (canvas) canvas.style.visibility = "";
      document.documentElement.setAttribute("data-av-map-light", "1");
      return;
    }
    if (mode !== "2d" && !threeReady && reloadIfNeeded &&
        location.hash.indexOf("#/village") === 0) {
      // app.js latches village3DFailed after a failure/light start, so a
      // clean retry needs a reload; the saved mode applies on return.
      location.reload();
    }
  }
  applyMapModeEarly();

  /* ---------- shared DOM helpers -------------------------------------- */
  function setText(el, text) {
    if (el && el.textContent !== text) el.textContent = text;
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    e.setAttribute("data-av", "1");
    return e;
  }
  function openBuildForm(focus) {
    var acc = $("#villageClaimAcc");
    if (acc) {
      acc.open = true;
      acc.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if (focus !== false) {
      var inp = $("#villageClaimInput");
      if (inp && !myHouse()) setTimeout(function () { inp.focus(); }, 450);
    }
  }
  function goMyHouse() {
    var u = myHouse() || profileHouse();
    if (u) {
      if (location.hash === "#/village/" + encodeURIComponent(u)) {
        var wrap = $("#villageMapWrap");
        if (wrap) wrap.scrollIntoView({ behavior: "smooth", block: "start" });
      } else location.hash = "#/village/" + encodeURIComponent(u);
    } else openBuildForm();
  }
  function openAuth() {
    var b = $("#authBtn");
    if (b) b.click();
  }

  /* ---------- task 1: unified build copy + idempotent submit ---------- */
  var claimPending = false, claimPendingTimer = 0, claimSettledFor = null;

  function unifyBuildCopy() {
    var mine = myHouse() || profileHouse();
    setText($('[data-i18n="village_how_line"]'), t("buildHelp"));
    var primary = $("#villagePrimaryBtn");
    if (primary) setText(primary, mine ? t("goHouse") : "🏠 " + t("buildBtn"));
    var title = $("#villageClaimTitle");
    if (title && !mine) setText(title, "🏠 " + t("buildTitle"));
    var desc = $('#villageClaimFields [data-i18n="village_claim_p"]');
    if (desc) setText(desc, t("buildDesc"));
    var claimBtn = $("#villageClaimBtn");
    if (claimBtn && !claimPending) setText(claimBtn, t("buildBtn"));
    var claimInp = $("#villageClaimInput");
    if (claimInp) {
      claimInp.placeholder = t("namePh");
      claimInp.setAttribute("aria-label", t("namePh"));
    }
    var searchInp = $("#villageSearchInput");
    if (searchInp) {
      searchInp.placeholder = t("searchHouse");
      searchInp.setAttribute("aria-label", t("searchHouse"));
    }
    var searchGo = $("#villageSearchGo");
    if (searchGo) {
      searchGo.setAttribute("aria-label", t("searchHouse"));
      searchGo.title = t("searchHouse");
    }
    // "How do I build?" steps + welcome tour: site-first, no comment /
    // census requirement anywhere in build instructions.
    $all("#villageHow li").forEach(function (li, i) {
      if (i === 0) setText(li, t("buildHelp"));
      else if (/علّق|التعداد الجاي|comment/i.test(li.textContent || ""))
        setText(li, t("buildHelp"));
    });
    $all("#villageWelcome li, #villageWelcome p").forEach(function (li) {
      if (/علّق|التعداد الجاي/i.test(li.textContent || ""))
        setText(li, t("buildHelp"));
    });
    // Search-not-found box: building here is the path; drop the
    // comment-on-Instagram step from the build flow.
    var nf = $(".village-notfound");
    if (nf) {
      $all("a, button", nf).forEach(function (a) {
        if (/instagram\.com/i.test(a.getAttribute("href") || "") ||
            /علّق/.test(a.textContent || "")) {
          a.removeAttribute("href");
          a.removeAttribute("target");
          setText(a, "🏠 " + t("buildBtn"));
          a.onclick = function () { openBuildForm(); };
        }
      });
      $all("p", nf).forEach(function (p) {
        if (/علّق|التعداد الجاي/.test(p.textContent || ""))
          setText(p, t("buildDesc"));
      });
    }
    // Waiting-tent sheet copy, if open.
    var sheet = $("#villageSheet");
    if (sheet && !sheet.classList.contains("hidden")) {
      $all("p", sheet).forEach(function (p) {
        if (/علّق|التعداد الجاي/.test(p.textContent || ""))
          setText(p, t("buildDesc"));
      });
      $all("a, button", sheet).forEach(function (a) {
        if (/علّق/.test(a.textContent || "") &&
            !/share|wa\.me/i.test(a.getAttribute("href") || "")) {
          a.removeAttribute("href");
          setText(a, "🏠 " + t("buildBtn"));
          a.onclick = function () { openBuildForm(); };
        }
      });
    }
    ensureClaimExtras();
  }

  function privacy() {
    var d = { showName: true, showFlag: true, allowVisits: true,
      allowInvites: true };
    try {
      var v = JSON.parse(lsGet(LS_PRIVACY) || "null");
      if (v) Object.keys(d).forEach(function (k) {
        if (typeof v[k] === "boolean") d[k] = v[k];
      });
    } catch (e) {}
    return d;
  }

  function ensureClaimExtras() {
    var fields = $("#villageClaimFields");
    var owned = $("#villageClaimOwned");
    var body = fields && fields.parentNode;
    if (!body) return;
    var box = $("#avClaimExtras");
    if (!box) {
      box = el("div", "av-claim-extras");
      box.id = "avClaimExtras";
      body.appendChild(box);
    }
    var mine = myHouse(), prof = profileHouse();
    var conflict = !!(mine && prof && mine.toLowerCase() !== prof);
    var sig = [lang(), mine || "", prof || "", signedIn() ? 1 : 0,
      conflict ? 1 : 0].join("|");
    if (box.getAttribute("data-av-sig") === sig) return;
    box.setAttribute("data-av-sig", sig);
    box.innerHTML = "";

    if (!mine && !prof) {
      box.appendChild(el("p", "av-note", t("visibility")));
      var restore = el("div", "av-restore");
      var rb = el("button", "btn av-btn", t("restoreHouse"));
      rb.type = "button";
      rb.onclick = openAuth;
      restore.appendChild(rb);
      restore.appendChild(el("p", "av-note", t("restoreNote")));
      box.appendChild(restore);
      return;
    }

    if (conflict) box.appendChild(el("p", "av-note av-warn", t("conflict")));
    if (signedIn()) {
      box.appendChild(el("p", "av-note", t("deviceLink")));
      box.appendChild(el("p", "av-note", t("linkNote")));
    } else {
      box.appendChild(el("p", "av-note av-warn", t("deviceOnly")));
      var sb2 = el("button", "btn gold av-btn", t("saveAccount"));
      sb2.type = "button";
      sb2.onclick = openAuth;
      box.appendChild(sb2);
    }

    var p = privacy();
    var fs = el("fieldset", "av-privacy");
    fs.appendChild(el("legend", "", t("privacyH")));
    [["showName", "showName"], ["showFlag", "showFlag"],
     ["allowVisits", "allowVisits"], ["allowInvites", "allowInvites"]
    ].forEach(function (pair) {
      var lab = el("label", "av-toggle");
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = !!p[pair[0]];
      cb.setAttribute("data-av-privacy", pair[0]);
      cb.onchange = function () {
        var cur = privacy();
        cur[pair[0]] = cb.checked;
        lsSet(LS_PRIVACY, JSON.stringify(cur));
        emit("athar-visitor:privacy", cur);
      };
      lab.appendChild(cb);
      lab.appendChild(el("span", "", t(pair[1])));
      fs.appendChild(lab);
    });
    fs.appendChild(el("p", "av-note", t("privacyNote")));
    box.appendChild(fs);
    void owned;
  }

  function settleClaim(kind) {
    if (!claimPending && claimSettledFor === kind) return;
    claimPending = false;
    clearTimeout(claimPendingTimer);
    var btn = $("#villageClaimBtn");
    if (btn) { btn.disabled = false; btn.removeAttribute("aria-busy"); }
    claimSettledFor = kind;
    if (kind === "success") emit("athar-visitor:claim-success", {});
    if (kind === "failure") emit("athar-visitor:claim-failure", {});
  }

  function renderClaimOutcome() {
    var msg = $("#villageClaimMsg");
    if (!msg) return;
    var p = msg.querySelector("p");
    if (!p) return;
    var ownedVisible = !!($("#villageClaimOwned") &&
      !$("#villageClaimOwned").classList.contains("hidden") &&
      $("#villageClaimOwned").textContent.trim());
    var isOk = p.classList.contains("ok") || ownedVisible;
    var isErr = p.classList.contains("err");
    if (isOk && !msg.querySelector(".av-claim-actions")) {
      // Success only after app.js confirms the server save (ok state /
      // owned section). Never shown optimistically.
      if (!/تم بناء بيتك|Your house is built/.test(p.textContent || ""))
        setText(p, t("built"));
      var row = el("div", "av-claim-actions");
      var see = el("button", "btn gold av-btn", t("seeHouse"));
      see.type = "button"; see.onclick = goMyHouse;
      var mission = el("a", "btn av-btn", t("firstMission"));
      mission.href = "#/investigations/salman";
      row.appendChild(see); row.appendChild(mission);
      msg.appendChild(row);
      settleClaim("success");
    } else if (isErr) {
      // Connection/save failure: exact honest copy, no success, and the
      // form stays usable for a retry. app.js creates nothing locally
      // when the RPC is unreachable, so retrying cannot duplicate.
      if (!/تعذّر تأكيد الحفظ|could not confirm/i.test(p.textContent || "") &&
          /حاول|try again|تعذّر|could not/i.test(p.textContent || ""))
        setText(p, t("fail"));
      settleClaim("failure");
    }
  }

  // Capture phase: runs before app.js's form onsubmit. First submit
  // passes through untouched (app.js does the RPC); duplicates while a
  // save is in flight — double-tap, Enter spam — are stopped here, and
  // the button is disabled immediately instead of after the house fetch.
  document.addEventListener("submit", function (e) {
    if (!e.target || e.target.id !== "villageClaimForm") return;
    if (claimPending) { e.preventDefault(); e.stopPropagation(); return; }
    if (myHouse()) {
      e.preventDefault(); e.stopPropagation(); goMyHouse(); return;
    }
    claimPending = true;
    claimSettledFor = null;
    var btn = $("#villageClaimBtn");
    if (btn) { btn.disabled = true; btn.setAttribute("aria-busy", "true"); }
    emit("athar-visitor:claim-pending", {});
    clearTimeout(claimPendingTimer);
    claimPendingTimer = setTimeout(function () { settleClaim("timeout"); }, 20000);
  }, true);

  /* ---------- task 3: map shortcuts, explore sheet, one counter ------- */
  var exploreOpen = false;
  function clickOriginal(sel) {
    var b = $(sel);
    if (b) { b.click(); return true; }
    return false;
  }
  function buildExploreSheet(sheet) {
    sheet.innerHTML = "";
    var head = el("div", "av-sheet-head");
    head.appendChild(el("strong", "", t("exploreH")));
    var close = el("button", "av-sheet-close", "✕");
    close.type = "button";
    close.setAttribute("aria-label", t("close"));
    close.onclick = function () { toggleExplore(false); };
    head.appendChild(close);
    sheet.appendChild(head);

    function group(title, items) {
      if (!items.length) return;
      sheet.appendChild(el("p", "av-sheet-h", title));
      var grid = el("div", "av-sheet-grid");
      items.forEach(function (it) { grid.appendChild(it); });
      sheet.appendChild(grid);
    }
    function proxyBtn(label, fn) {
      var b = el("button", "av-chip", label);
      b.type = "button";
      b.onclick = function () { toggleExplore(false); fn(); };
      return b;
    }

    // Cities/quarters + landmarks + tour + caravan: proxy the existing
    // (now visually hidden) rail/guide buttons so behaviour is identical.
    var cities = $all("#villageLandmarks [data-quarter]").map(function (orig) {
      return proxyBtn(orig.textContent.trim(), function () { orig.click(); });
    });
    group(t("cities"), cities);

    var landmarks = $all("#villageLandmarks [data-landmark]").map(function (orig) {
      return proxyBtn(orig.textContent.trim(), function () { orig.click(); });
    });
    // Guide-menu places not on the rail (well, plaza, premium, House of
    // Noor, districts) stay reachable from Explore too.
    $all("#villageGuideMenu [data-guide]").forEach(function (orig) {
      var label = orig.textContent.trim();
      var dup = landmarks.some(function (b) {
        return b.textContent.trim() === label;
      });
      if (!dup) landmarks.push(proxyBtn(label, function () { orig.click(); }));
    });
    var tourOrig = $("#villageTourChip") || $("#villageTour");
    if (tourOrig) landmarks.push(proxyBtn("🎬 " + t("tour"),
      function () { tourOrig.click(); }));
    group(t("landmarks"), landmarks);

    // Text list of landmarks (screen-reader / no-map alternative).
    var listItems = $all("#villageLandmarks [data-quarter], " +
      "#villageLandmarks [data-landmark]").map(function (orig) {
      var li = el("li", "");
      var b = el("button", "av-list-btn", orig.textContent.trim());
      b.type = "button";
      b.onclick = function () { toggleExplore(false); orig.click(); };
      li.appendChild(b);
      return li;
    });
    if (listItems.length) {
      sheet.appendChild(el("p", "av-sheet-h", t("landmarkList")));
      var ul = el("ul", "av-landmark-list");
      listItems.forEach(function (li) { ul.appendChild(li); });
      sheet.appendChild(ul);
    }

    // Not-ready features grouped under «قريبًا», clearly unavailable.
    sheet.appendChild(el("p", "av-sheet-h", t("soon")));
    var soonGrid = el("div", "av-sheet-grid");
    var ow = el("button", "av-chip av-chip-soon", "🔒 " + t("openWorldSoon"));
    ow.type = "button"; ow.disabled = true;
    ow.setAttribute("aria-disabled", "true");
    soonGrid.appendChild(ow);
    sheet.appendChild(soonGrid);

    // Task 4 setting, persisted; retry offered when light mode is on.
    sheet.appendChild(el("p", "av-sheet-h", t("mapMode")));
    var modeRow = el("div", "av-mode-row");
    modeRow.setAttribute("role", "radiogroup");
    modeRow.setAttribute("aria-label", t("mapMode"));
    [["auto", "modeAuto"], ["2d", "mode2d"], ["3d", "mode3d"]]
      .forEach(function (pair) {
        var b = el("button", "av-chip av-mode", t(pair[1]));
        b.type = "button";
        b.setAttribute("role", "radio");
        b.setAttribute("data-av-mode", pair[0]);
        b.setAttribute("aria-checked",
          mapMode() === pair[0] ? "true" : "false");
        if (mapMode() === pair[0]) b.classList.add("av-chip-on");
        b.onclick = function () {
          setMapMode(pair[0], true);
          $all(".av-mode", modeRow).forEach(function (x) {
            var on = x.getAttribute("data-av-mode") === pair[0];
            x.classList.toggle("av-chip-on", on);
            x.setAttribute("aria-checked", on ? "true" : "false");
          });
        };
        modeRow.appendChild(b);
      });
    sheet.appendChild(modeRow);
    if (document.documentElement.getAttribute("data-av-map-light") === "1" &&
        mapMode() !== "2d") {
      var retry = el("button", "btn av-btn", t("retry3d"));
      retry.type = "button";
      retry.onclick = function () { setMapMode("3d", false); location.reload(); };
      sheet.appendChild(retry);
    }
  }
  function toggleExplore(open) {
    var sheet = $("#avExploreSheet");
    if (!sheet) return;
    exploreOpen = typeof open === "boolean" ? open : !exploreOpen;
    if (exploreOpen) buildExploreSheet(sheet);
    sheet.classList.toggle("av-open", exploreOpen);
    var btn = $("#avExploreBtn");
    if (btn) btn.setAttribute("aria-expanded", exploreOpen ? "true" : "false");
  }

  function ensureMapBar() {
    var wrap = $("#villageMapWrap");
    if (!wrap || $("#avMapBar")) return;
    var bar = el("nav", "av-map-bar");
    bar.id = "avMapBar";
    bar.setAttribute("aria-label", t("exploreH"));
    var mine = el("button", "av-map-btn", "🏠 " + t("myHouse"));
    mine.type = "button";
    mine.onclick = function () {
      toggleExplore(false);
      if (myHouse() || profileHouse()) goMyHouse(); else openBuildForm();
    };
    var search = el("button", "av-map-btn", "🔎 " + t("search"));
    search.type = "button";
    search.onclick = function () {
      toggleExplore(false);
      document.body.classList.toggle("av-search-open");
      wrap.scrollIntoView({ behavior: "smooth", block: "start" });
      var inp = $("#villageSearchInput");
      if (inp) setTimeout(function () { inp.focus(); }, 350);
    };
    var explore = el("button", "av-map-btn", "🧭 " + t("explore"));
    explore.type = "button";
    explore.id = "avExploreBtn";
    explore.setAttribute("aria-expanded", "false");
    explore.setAttribute("aria-controls", "avExploreSheet");
    explore.onclick = function () { toggleExplore(); };
    var recenter = el("button", "av-map-btn av-map-recenter", "⌂");
    recenter.type = "button";
    recenter.setAttribute("aria-label", t("recenter"));
    recenter.title = t("recenter");
    recenter.onclick = function () {
      toggleExplore(false);
      if (!clickOriginal("#villageCenter")) {
        var c = $("#villageCanvas");
        if (c) c.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };
    bar.appendChild(mine); bar.appendChild(search);
    bar.appendChild(explore); bar.appendChild(recenter);
    wrap.appendChild(bar);

    var sheet = el("div", "av-explore-sheet");
    sheet.id = "avExploreSheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-label", t("exploreH"));
    wrap.appendChild(sheet);
  }

  function unifyCounters() {
    // Presence count once: the pill outside the map stays; the duplicate
    // in-map live pill is hidden by CSS (body.av-on .village-pills).
    var housePill = $("#villageHousePill");
    if (!housePill) return;
    var parent = housePill.parentNode;
    var stage = $("#avGrowthStage");
    if (!stage && parent) {
      stage = el("span", "village-simple-pill av-growth");
      stage.id = "avGrowthStage";
      stage.setAttribute("role", "status");
      parent.appendChild(stage);
    }
    if (!housePill.textContent.trim()) {
      // Data not in yet: loading state, never a placeholder number.
      setText(housePill, t("loadingVillage"));
      if (stage) stage.style.display = "none";
      return;
    }
    if (stage) {
      var mon = $("#villageMonument");
      var m = mon && (mon.textContent || "").match(
        /(المرحلة\s*\d+\s*من\s*\d+|Stage\s*\d+\s*of\s*\d+)/i);
      if (m) {
        stage.style.display = "";
        setText(stage, t("growthStage") + ": " + m[1]);
      } else stage.style.display = "none";
    }
  }

  function watch3dFailure() {
    var loading = $("#village3dLoading");
    if (!loading || loading.getAttribute("data-av-watched")) return;
    loading.setAttribute("data-av-watched", "1");
    new MutationObserver(function () {
      var txt = loading.textContent || "";
      if (/تعذّر|fallback|could not/i.test(txt) &&
          !loading.classList.contains("hidden")) {
        // Short notice, then gone — no permanent banner over the village.
        loading.classList.add("hidden");
        document.documentElement.setAttribute("data-av-map-light", "1");
        showLightNotice();
      }
    }).observe(loading, { childList: true, characterData: true,
      subtree: true, attributes: true, attributeFilter: ["class"] });
  }

  /* ---------- task 5: home hero + collapsible groups ------------------ */
  function ensureHome() {
    var hero = $("#home .hero");
    if (!hero) return;
    var h1 = hero.querySelector("h1");
    var tag = hero.querySelector(".tagline");
    var cta = hero.querySelector(".hero-cta");
    if (!h1 || !cta) return;
    var prog = progress();
    var mine = myHouse() || profileHouse();
    var returning = prog.has;
    setText(h1, returning ? t("continueAdv") : t("heroH"));
    if (tag) {
      setText(tag, returning && prog.answered > 0
        ? t("clues").replace("{n}", prog.answered)
        : t("heroSub"));
    }
    var sig = [lang(), returning ? 1 : 0, mine || "",
      prog.done.indexOf("salman") >= 0 ? 1 : 0].join("|");
    if (cta.getAttribute("data-av-sig") !== sig) {
      cta.setAttribute("data-av-sig", sig);
      // Keep app.js's own #startBtn (and guest note) in the DOM: app.js
      // binds $("#startBtn").onclick unconditionally at init, and this
      // layer is meant to load before it. Reuse it as the investigation
      // button (its handler already opens Salman) and move it into place.
      $all("[data-av]", cta).forEach(function (n) {
        if (n.parentNode) n.parentNode.removeChild(n);
      });
      var startBtn = $("#startBtn", cta) || $("#startBtn");
      var note = cta.querySelector(".guest-note");
      function heroBtn(label, href, primary, onClick) {
        var a = el("a", "btn big av-hero-btn" + (primary ? " gold" : ""), label);
        a.href = href;
        if (onClick) a.onclick = onClick;
        cta.appendChild(a);
        return a;
      }
      function buildAction() {
        try { sessionStorage.setItem(SS_OPEN_BUILD, "1"); } catch (e) {}
      }
      function placeStart(label) {
        if (!startBtn) { heroBtn(label, "#/investigations/salman", false); return; }
        startBtn.style.display = "";
        setText(startBtn, label);
        cta.appendChild(startBtn);
      }
      if (returning && prog.done.indexOf("salman") < 0) {
        if (startBtn) {
          startBtn.classList.add("gold");
          placeStart(t("continueAdv"));
        } else heroBtn(t("continueAdv"), "#/investigations/salman", true);
        if (mine) heroBtn(t("goHouse"),
          "#/village/" + encodeURIComponent(mine), false);
        else heroBtn(t("heroBuild"), "#/village", false, buildAction);
        heroBtn(t("heroExplore"), "#/village", false);
      } else if (returning) {
        heroBtn(t("continueAdv"), "#/investigations", true);
        if (mine) heroBtn(t("goHouse"),
          "#/village/" + encodeURIComponent(mine), false);
        else heroBtn(t("heroBuild"), "#/village", false, buildAction);
        heroBtn(t("heroExplore"), "#/village", false);
        if (startBtn) startBtn.style.display = "none";
      } else if (mine) {
        heroBtn(t("goHouse"), "#/village/" + encodeURIComponent(mine), true);
        if (startBtn) startBtn.classList.remove("gold");
        placeStart(t("heroInv"));
        heroBtn(t("heroExplore"), "#/village", false);
      } else {
        heroBtn(t("heroBuild"), "#/village", true, buildAction);
        if (startBtn) startBtn.classList.remove("gold");
        placeStart(t("heroInv"));
        heroBtn(t("heroExplore"), "#/village", false);
      }
      if (note) cta.appendChild(note);
    }
    ensureHomeGroups();
  }

  function wrapGroup(id, titleKey, nodes) {
    var home = $("#home");
    if (!home || $("#" + id)) return;
    var present = nodes.filter(Boolean);
    if (!present.length) return;
    var d = el("details", "card home-acc av-home-group");
    d.id = id;
    var s = el("summary", "");
    s.appendChild(el("span", "", t(titleKey)));
    s.appendChild(el("span", "home-acc-chev", "▾"));
    d.appendChild(s);
    present[0].parentNode.insertBefore(d, present[0]);
    present.forEach(function (n) { d.appendChild(n); });
  }
  function ensureHomeGroups() {
    // Existing sections keep their ids/handlers; only wrapped, not copied.
    wrapGroup("avGroupBenefit", "groupBenefit",
      [$("#benefitSection"), $("#adhkarHomeTile")]);
    wrapGroup("avGroupMissions", "groupMissions",
      [$("#dailySection"), $("#retentionSection")]);
    var home = $("#home");
    if (home && !$("#avGroupLeaders")) {
      var d = el("details", "card home-acc av-home-group");
      d.id = "avGroupLeaders";
      var s = el("summary", "");
      s.appendChild(el("span", "", "🏆 " + t("groupLeaders")));
      s.appendChild(el("span", "home-acc-chev", "▾"));
      d.appendChild(s);
      var a = el("a", "btn av-btn", t("leadersLink"));
      a.href = "#/leaders";
      d.appendChild(a);
      home.appendChild(d);
    }
    // Keep group titles in the current language.
    [["avGroupBenefit", "groupBenefit"], ["avGroupMissions", "groupMissions"]]
      .forEach(function (pair) {
        var g = $("#" + pair[0]);
        if (g) setText(g.querySelector("summary span"), t(pair[1]));
      });
    var lg = $("#avGroupLeaders");
    if (lg) {
      setText(lg.querySelector("summary span"), "🏆 " + t("groupLeaders"));
      setText(lg.querySelector("a"), t("leadersLink"));
    }
  }

  /* ---------- wiring: observer, route, language ----------------------- */
  var scheduled = false;
  function refresh() {
    scheduled = false;
    try {
      document.body.classList.add("av-on");
      ensureHome();
      ensureMapBar();
      unifyBuildCopy();
      unifyCounters();
      renderClaimOutcome();
      watch3dFailure();
      // A house/landmark sheet opening closes Explore so panels never
      // cover each other or the sheet's close button.
      var vs = $("#villageSheet");
      if (exploreOpen && vs && !vs.classList.contains("hidden") &&
          vs.textContent.trim()) toggleExplore(false);
      // Arriving from the home "build" button opens the one build form.
      if (location.hash.indexOf("#/village") === 0) {
        var want = false;
        try {
          want = sessionStorage.getItem(SS_OPEN_BUILD) === "1";
          if (want) sessionStorage.removeItem(SS_OPEN_BUILD);
        } catch (e) {}
        if (want && !myHouse()) openBuildForm();
      }
    } catch (e) { /* degrade gracefully: original UI stays usable */ }
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    if (window.requestAnimationFrame) requestAnimationFrame(refresh);
    else setTimeout(refresh, 50);
  }

  function start() {
    refresh();
    new MutationObserver(function (muts) {
      // Ignore mutations that are only our own nodes settling.
      var relevant = muts.some(function (m) {
        var n = m.target;
        return !(n && n.nodeType === 1 && n.closest &&
          n.closest("[data-av]") && !n.closest("#villageClaimMsg"));
      });
      if (relevant) schedule();
    }).observe(document.body, { childList: true, subtree: true,
      characterData: true, attributes: true,
      attributeFilter: ["hidden", "class"] });
    new MutationObserver(schedule).observe(document.documentElement,
      { attributes: true, attributeFilter: ["lang", "dir"] });
    window.addEventListener("hashchange", schedule);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && exploreOpen) toggleExplore(false);
    });
    emit("athar-visitor:ready", { mapMode: mapMode() });
  }

  document.addEventListener("athar-visitor:open-build", function () {
    if (location.hash.indexOf("#/village") !== 0) {
      try { sessionStorage.setItem(SS_OPEN_BUILD, "1"); } catch (e) {}
      location.hash = "#/village";
    } else openBuildForm();
  });
  document.addEventListener("athar-visitor:open-explore", function () {
    ensureMapBar(); toggleExplore(true);
  });
  document.addEventListener("athar-visitor:set-map-mode", function (e) {
    setMapMode(e.detail && e.detail.mode, true);
  });

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start);
  else start();
})();
