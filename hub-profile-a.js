/* ATHAR — Adhkar/Learn hub A + Profile A (mockups panel A, 2026-12-19)
   Enhancement layer only: moves existing tile nodes (never clones),
   adds a real tile filter + featured banner, rebuilds the profile
   rings from real local data, decorates settings rows. No routes,
   data or handlers changed. Load AFTER hub-onboarding.js and
   page-designs-a.js (its .pda-rings/.pda-lantern-badge are reused
   and restyled, so the two layers never fight or duplicate).
   Companion: hub-profile-a.css (load after styles.css). */
(function () {
  "use strict";
  if (!window.__ATHAR_APP_MODE) return; /* app-only UI: website untouched */

  if (window.__atharHubProfileA) return;
  window.__atharHubProfileA = true;

  function lang() {
    try { return localStorage.getItem("athar-lang") === "en" ? "en" : "ar"; }
    catch (e) { return "ar"; }
  }
  function lsJson(k, fb) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null");
      return v == null ? fb : v; } catch (e) { return fb; }
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function svg(paths, w) {
    return '<svg viewBox="0 0 24 24" width="' + (w || 22) + '" height="' + (w || 22) +
      '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true">' + paths + "</svg>";
  }
  var LANTERN = svg('<path d="M12 2.5v2M9 6.5h6l1 3H8l1-3Z"/><path d="M8.5 9.5h7l-.8 8.5H9.3L8.5 9.5Z"/>' +
    '<path d="M12 12c.9 1.1.9 2.3 0 3.4-.9-1.1-.9-2.3 0-3.4Z" fill="currentColor" stroke="none"/>' +
    '<path d="M8 20.5h8"/>');
  var BOOK = svg('<path d="M12 6c-1.8-1.4-4.2-2-7-2v14c2.8 0 5.2.6 7 2 1.8-1.4 4.2-2 7-2V4c-2.8 0-5.2.6-7 2z"/><path d="M12 6v14"/>', 32);
  var SEARCH = svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/>', 19);
  var PEN = svg('<path d="m14.5 5.5 4 4L8 20l-4.5.5L4 16z"/><path d="m13 7 4 4"/>', 15);
  var ROW_ICONS = {
    levels: '<circle cx="12" cy="15" r="5"/><path d="M8.5 10.5 6 3h4l2 4 2-4h4l-2.5 7.5"/>',
    badges: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5H4a3 3 0 0 0 3.4 3M17 5h3a3 3 0 1 1-3.4 3M12 14v3M8.5 21h7M10 17h4l.6 4H9.4z"/>',
    explore: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    account: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/>',
    settings: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>'
  };
  var ROW_SUBS = {
    levels: ["مستواك وخريطة المستويات", "Your level and the level map"],
    badges: ["أوسمتك المكتسبة", "Badges you have earned"],
    explore: ["مسار وتحقق وفائدة الغد", "Path, verify and tomorrow's benefit"],
    account: ["البيانات الشخصية والحساب", "Personal data and account"],
    settings: ["الإشعارات والتذكير واللغة", "Notifications, reminder and language"]
  };

  /* ================= Learn hub grouping (worship is grouped by
     hub-onboarding.js into .ho-group; learn gets the same shape) == */
  var LEARN_GROUPS = [
    { id: "quran-hadith", ar: "القرآن والحديث", en: "Quran & Hadith" },
    { id: "stories", ar: "قصص وتحقيقات", en: "Stories & Investigations" },
    { id: "path-tools", ar: "مسار وأدوات", en: "Path & Tools" }
  ];
  var LEARN_ROUTE_GROUP = {
    "hadith": 0, "lessons": 0, "audio-lessons": 0, "review": 0,
    "quran": 0, "hifz-quiz": 0, "listen": 0,
    "investigations": 1, "kids": 1, "stories": 1, "library": 1, "packs": 1, "atlas": 1,
    "path": 2, "verify": 2, "search": 2, "search-all": 2,
    "favorites": 2, "settings": 2, "whats-new": 2, "stats": 2
  };
  function tileRoute(tile) {
    var m = (tile.getAttribute("href") || "").match(/^#\/([a-z0-9-]+)/i);
    return m ? m[1].toLowerCase() : "";
  }
  var grouping = false;
  function groupLearn() {
    if (grouping) return;
    var hub = document.querySelector("#learn .hub-tiles");
    if (!hub) return;
    grouping = true;
    try {
      var l = lang(), grids = [];
      LEARN_GROUPS.forEach(function (g) {
        var wrap = hub.querySelector(':scope > .hpa-group[data-hpa-group="' + g.id + '"]');
        if (!wrap) {
          wrap = document.createElement("div");
          wrap.className = "hpa-group";
          wrap.setAttribute("data-hpa-group", g.id);
          wrap.innerHTML = '<h3 class="hpa-group-h"></h3><div class="hpa-group-grid"></div>';
          hub.appendChild(wrap);
        }
        var head = wrap.querySelector(".hpa-group-h");
        var label = l === "en" ? g.en : g.ar;
        if (head.textContent !== label) head.textContent = label;
        grids.push(wrap.querySelector(".hpa-group-grid"));
      });
      var tiles = [];
      Array.prototype.forEach.call(hub.children, function (el) {
        if (el.classList && el.classList.contains("hpa-group")) {
          Array.prototype.forEach.call(
            el.querySelectorAll(".hpa-group-grid > a, .hpa-group-grid > .home-tile"),
            function (a) { tiles.push(a); });
        } else if ((el.getAttribute("href") || "").indexOf("#/") === 0 ||
                   (el.classList && el.classList.contains("home-tile"))) {
          tiles.push(el);
        } /* anything else is left exactly as found */
      });
      var want = [[], [], []];
      tiles.forEach(function (tile) {
        var gi = LEARN_ROUTE_GROUP[tileRoute(tile)];
        want[gi == null ? 2 : gi].push(tile); /* unknown -> last group */
      });
      grids.forEach(function (grid, i) {
        var have = Array.prototype.slice.call(grid.children);
        var same = have.length === want[i].length &&
          have.every(function (el, j) { return el === want[i][j]; });
        if (!same) want[i].forEach(function (t) { grid.appendChild(t); });
        var empty = want[i].length === 0;
        if (grid.parentNode.classList.contains("hpa-empty") !== empty)
          grid.parentNode.classList.toggle("hpa-empty", empty);
      });
    } finally { grouping = false; }
  }

  /* Worship group headers carry an emoji (icons.js may swap it for
     an svg, hidden by CSS); strip a leading emoji from the text. */
  function cleanWorshipHeads() {
    document.querySelectorAll("#worship .ho-group-h").forEach(function (h) {
      Array.prototype.forEach.call(h.childNodes, function (n) {
        if (n.nodeType === 3) {
          var clean = n.textContent.replace(/^[^\p{L}\p{N}]+/u, "");
          if (clean !== n.textContent) n.textContent = clean;
        }
      });
    });
  }

  /* ================= Hub chrome: search filter + feature banner == */
  var FEATURES = {
    worship: { href: "#/adhkar", icon: LANTERN,
      ar: ["ذكر اليوم", "أذكار الصباح والمساء", "من حصن المسلم، بعدّاد لكل ذكر", "ابدأ الآن"],
      en: ["Today's dhikr", "Morning & Evening Adhkar", "From Hisn al-Muslim, with a counter", "Start now"] },
    learn: { href: "#/path", icon: BOOK,
      ar: ["مسار اليوم", "مسار ٧ أيام للمبتدئ", "قصة وفائدة وسؤال كل يوم", "ابدأ الآن"],
      en: ["Today's path", "7-Day Beginner Path", "A story, a benefit and a question daily", "Start now"] }
  };
  function applyFilter(section, q) {
    q = (q || "").trim().toLowerCase();
    section.querySelectorAll(".ho-group, .hpa-group").forEach(function (g) {
      var visible = 0;
      g.querySelectorAll(".home-tile").forEach(function (t) {
        var hit = !q || t.textContent.toLowerCase().indexOf(q) >= 0;
        if (t.classList.contains("hpa-filtered-out") === hit)
          t.classList.toggle("hpa-filtered-out", !hit);
        if (hit) visible++;
      });
      var out = !!q && visible === 0;
      if (g.classList.contains("hpa-filtered-out") !== out)
        g.classList.toggle("hpa-filtered-out", out);
    });
  }
  function enhanceHub(id) {
    var section = document.getElementById(id);
    if (!section) return;
    if (!section.classList.contains("hpa-hub")) section.classList.add("hpa-hub");
    var l = lang(), f = FEATURES[id];
    /* Search pill after the subtitle (created once, value kept). */
    var search = section.querySelector(":scope > .hpa-search");
    if (!search) {
      search = document.createElement("label");
      search.className = "hpa-search";
      search.innerHTML = SEARCH + '<input type="search" autocomplete="off">';
      var sub = section.querySelector(":scope > .sub");
      if (sub) sub.parentNode.insertBefore(search, sub.nextSibling);
      else section.insertBefore(search, section.firstChild);
      search.querySelector("input").addEventListener("input", function (e) {
        applyFilter(section, e.target.value);
      });
    }
    var input = search.querySelector("input");
    var ph = id === "worship"
      ? (l === "en" ? "Search a dhikr or lesson…" : "ابحث عن ذكر أو درس…")
      : (l === "en" ? "Search a lesson or book…" : "ابحث عن درس أو كتاب…");
    if (input.placeholder !== ph) input.placeholder = ph;
    if (input.getAttribute("aria-label") !== ph) input.setAttribute("aria-label", ph);
    /* Featured navy banner after the tiles (text re-localises). */
    var feat = section.querySelector(":scope > .hpa-feature");
    if (!feat) {
      feat = document.createElement("a");
      feat.className = "hpa-feature";
      feat.href = f.href;
      var hub = section.querySelector(":scope > .hub-tiles");
      if (hub) hub.parentNode.insertBefore(feat, hub.nextSibling);
      else section.appendChild(feat);
    }
    var t = f[l];
    var sig = id + "|" + l;
    if (feat.getAttribute("data-hpa-sig") !== sig) {
      feat.setAttribute("data-hpa-sig", sig);
      feat.innerHTML = '<span class="hpa-feature-ic">' + f.icon + "</span>" +
        '<span class="hpa-feature-meta"><small>' + esc(t[0]) + "</small><strong>" +
        esc(t[1]) + "</strong><span>" + esc(t[2]) + "</span></span>" +
        '<span class="hpa-feature-cta">' + esc(t[3]) + "</span>";
    }
  }

  /* ================= Profile A ================= */
  function streakDays(state) {
    var days = state.days || {}, frozen = state.frozenDays || {};
    function key(off) {
      var d = new Date(); d.setDate(d.getDate() + off);
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") +
        "-" + String(d.getDate()).padStart(2, "0");
    }
    var n = 0, i = (days[key(0)] || frozen[key(0)]) ? 0 : -1;
    while (days[key(i)] || frozen[key(i)]) { n++; i--; }
    return n;
  }
  function ringHtml(pct, centre, label, sub, gold) {
    pct = Math.max(0, Math.min(100, pct || 0));
    return '<div class="hpa-ring-item"><div class="hpa-ring' + (gold ? " gold" : "") +
      '" style="--hpa-pct:' + pct + '%" role="img" aria-label="' +
      esc(label + ": " + centre) + '"><b>' + esc(centre) + "</b></div><span>" +
      esc(label) + "</span><small>" + esc(sub) + "</small></div>";
  }
  function enhanceProfile() {
    var section = document.getElementById("profile");
    var card = document.getElementById("profileCard");
    if (!section || !card) return;
    if (!section.classList.contains("hpa-profile")) section.classList.add("hpa-profile");
    if (!card.classList.contains("hpa-card")) card.classList.add("hpa-card");
    var head = card.querySelector(".profile-head");
    if (!head) return; /* not rendered yet */
    var l = lang(), ar = l !== "en";

    /* Lantern badge on the avatar (reuse page-designs-a's node). */
    var avatarBtn = head.querySelector(".profile-avatar-btn");
    if (avatarBtn && !avatarBtn.querySelector(".hpa-lantern-badge, .pda-lantern-badge")) {
      var badge = document.createElement("span");
      badge.className = "pda-lantern-badge hpa-lantern-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.innerHTML = LANTERN;
      avatarBtn.appendChild(badge);
    } else if (avatarBtn) {
      var b = avatarBtn.querySelector(".pda-lantern-badge");
      if (b && !b.classList.contains("hpa-lantern-badge")) {
        b.classList.add("hpa-lantern-badge");
        b.innerHTML = LANTERN;
      }
    }

    /* «تعديل الملف» pill -> the real avatar-edit button. */
    var meta = head.querySelector(".profile-head-meta");
    if (meta && avatarBtn && !meta.querySelector(".hpa-edit-pill")) {
      var pill = document.createElement("button");
      pill.type = "button";
      pill.className = "hpa-edit-pill";
      pill.innerHTML = PEN + "<span></span>";
      pill.addEventListener("click", function () {
        var btn = document.getElementById("avatarEditBtn");
        if (btn) btn.click();
      });
      meta.appendChild(pill);
    }
    var pillLabel = meta && meta.querySelector(".hpa-edit-pill span");
    if (pillLabel) {
      var txt = ar ? "تعديل الملف" : "Edit profile";
      if (pillLabel.textContent !== txt) pillLabel.textContent = txt;
    }

    /* 3 rings from real data:
       الحفظ = memorized ayahs (athar-hifz-memorized keys, goal 100)
       المستوى = level % (the card's own progress bar) + XP
       السلسلة = streak days (athar.days/frozenDays, goal 7) */
    var state = lsJson("athar", {});
    var mem = lsJson("athar-hifz-memorized", {});
    var memCount = (mem && typeof mem === "object") ? Object.keys(mem).length : 0;
    var bar = card.querySelector(".progress-bar i");
    var levelPct = bar ? parseFloat(bar.style.width) || 0 : 0;
    var xp = typeof state.xp === "number" ? state.xp : 0;
    var streak = streakDays(state);
    var html =
      ringHtml(Math.min(100, memCount), String(memCount),
        ar ? "الحفظ" : "Memorization",
        ar ? "آية محفوظة · هدف ١٠٠" : "ayahs memorized · goal 100", false) +
      ringHtml(levelPct, Math.round(levelPct) + "%",
        ar ? "تقدم المستوى" : "Level progress", xp + " XP", true) +
      ringHtml(Math.min(100, streak / 7 * 100), String(streak),
        ar ? "السلسلة" : "Streak",
        ar ? "يوم متتالٍ · هدف ٧" : "day streak · goal 7", false);
    var rings = card.querySelector(".hpa-rings, .pda-rings");
    if (!rings) {
      rings = document.createElement("div");
      head.parentNode.insertBefore(rings, head.nextSibling);
    }
    if (!rings.classList.contains("hpa-rings")) rings.classList.add("hpa-rings");
    if (!rings.classList.contains("pda-rings")) rings.classList.add("pda-rings");
    if (rings.getAttribute("data-hpa-html") !== html) {
      rings.setAttribute("data-hpa-html", html);
      rings.innerHTML = html;
    }

    /* Settings list: heading + icon/sub/chevron per row. */
    var sections = document.getElementById("profileSections");
    if (!sections) return;
    if (!sections.classList.contains("hpa-settings"))
      sections.classList.add("hpa-settings");
    if (!sections.classList.contains("pda-settings-list"))
      sections.classList.add("pda-settings-list");
    var h = section.querySelector(":scope > .hpa-settings-h");
    if (!h) {
      h = document.createElement("h3");
      h.className = "hpa-settings-h";
      sections.parentNode.insertBefore(h, sections);
    }
    var hTxt = ar ? "الإعدادات" : "Settings";
    if (h.textContent !== hTxt) h.textContent = hTxt;
    sections.querySelectorAll("details.profile-acc").forEach(function (d) {
      var summary = d.querySelector(":scope > summary");
      if (!summary || summary.querySelector(".hpa-row-meta")) return;
      var id = d.getAttribute("data-acc") || "";
      var chev = summary.querySelector(".profile-acc-chev");
      var title = "";
      Array.prototype.forEach.call(summary.childNodes, function (n) {
        if (n !== chev) title += n.textContent;
      });
      title = title.replace(/\s+/g, " ").trim();
      var sub = ROW_SUBS[id] ? ROW_SUBS[id][ar ? 0 : 1] : "";
      summary.innerHTML =
        '<span class="hpa-row-ic" aria-hidden="true">' +
          svg(ROW_ICONS[id] || ROW_ICONS.settings, 20) + "</span>" +
        '<span class="hpa-row-meta"><span>' + esc(title) + "</span>" +
          (sub ? '<span class="hpa-row-sub">' + esc(sub) + "</span>" : "") +
        '</span><span class="hpa-row-chev" aria-hidden="true">›</span>';
    });
  }

  /* ================= Boot / observe ================= */
  function run() {
    try { groupLearn(); } catch (e) {}
    try { cleanWorshipHeads(); } catch (e) {}
    try { enhanceHub("worship"); enhanceHub("learn"); } catch (e) {}
    try { enhanceProfile(); } catch (e) {}
  }
  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    setTimeout(function () { queued = false; run(); }, 120);
  }
  if (typeof MutationObserver !== "undefined") {
    new MutationObserver(schedule).observe(document.documentElement,
      { childList: true, subtree: true });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", run);
  else run();
  [400, 1200, 3000].forEach(function (ms) { setTimeout(run, ms); });
  window.addEventListener("hashchange", schedule);
  document.addEventListener("click", function (e) {
    if (e.target && e.target.closest && e.target.closest("#langBtn"))
      setTimeout(run, 150);
  }, true);
  window.ATHAR_HUB_PROFILE_A = { refresh: run };
})();

/* ================= Integration snippet for index.html (parent) =================
   1) CSS — in <head>, AFTER styles.css:
        <link rel="stylesheet" href="hub-profile-a.css">
   2) JS — after page-designs-a.js (keep hub-onboarding.js before it):
        <script defer src="hub-profile-a.js"></script>
   3) sw.js (parent): add "hub-profile-a.css" + "hub-profile-a.js"
      to the precache list; bump the cache version.
   No other edits: worship grouping stays hub-onboarding's, profile
   rendering stays app.js's, page-designs-a prayer/Quran untouched.
   ============================================================================ */
