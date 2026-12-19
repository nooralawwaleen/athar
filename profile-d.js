/* ATHAR Profile D dashboard (owner choice D, 2026-12-19).
   App mode only. Enhancement layer over app.js profile: greeting
   with character-C avatar, streak + wird cards, hifz progress,
   weekly goal rings, latest achievements, then the existing
   account controls + settings accordions unchanged below. */
(function () {
  "use strict";
  if (!window.__ATHAR_APP_MODE) return;
  if (window.__atharProfileD) return;
  window.__atharProfileD = true;

  function lang() {
    try { return localStorage.getItem("athar-lang") === "en" ? "en" : "ar"; }
    catch (e) { return "ar"; }
  }
  function ls(k, fb) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null");
      return v == null ? fb : v; } catch (e) { return fb; }
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function key(off) {
    var d = new Date(); d.setDate(d.getDate() + (off || 0));
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") +
      "-" + String(d.getDate()).padStart(2, "0");
  }
  function svg(p, w) {
    return '<svg viewBox="0 0 24 24" width="' + (w || 22) + '" height="' + (w || 22) +
      '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true">' + p + "</svg>";
  }
  var BELL = svg('<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>');
  var BOOK = svg('<path d="M12 6c-1.8-1.4-4.2-2-7-2v14c2.8 0 5.2.6 7 2 1.8-1.4 4.2-2 7-2V4c-2.8 0-5.2.6-7 2z"/><path d="M12 6v14"/>', 20);
  var FLAME = '<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true">' +
    '<path d="M12 2c1 4-3.5 5.6-3.5 9a3.6 3.6 0 0 0 7 0c0-1.2-.5-2.2-1.2-3.2C16.6 9.4 18 11.4 18 14a6 6 0 0 1-12 0c0-5 4.6-7.4 6-12z" fill="#F59E0B"/>' +
    '<path d="M12 21a3.4 3.4 0 0 1-3.4-3.4c0-2.2 2-3.4 3.4-5.6 1.4 2.2 3.4 3.4 3.4 5.6A3.4 3.4 0 0 1 12 21z" fill="#FDE68A"/></svg>';
  var MEDAL = svg('<circle cx="12" cy="14" r="5"/><path d="M8.5 10.5 6 3h4l2 4 2-4h4l-2.5 7.5"/>', 26);
  var LOCK = svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 24);

  function ring(pct, centre, label, color) {
    pct = Math.max(0, Math.min(100, pct || 0));
    var c = 2 * Math.PI * 34;
    return '<div class="pd-ring-item"><div class="pd-ring" role="img" aria-label="' +
      esc(label + ": " + centre) + '"><svg viewBox="0 0 84 84">' +
      '<circle class="pd-ring-track" cx="42" cy="42" r="34"/>' +
      '<circle class="pd-ring-val" cx="42" cy="42" r="34" stroke="' + color +
      '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' +
      (c * (1 - pct / 100)).toFixed(1) + '"/></svg><b>' + esc(centre) +
      "</b></div><span>" + esc(label) + "</span></div>";
  }

  function data() {
    var st = ls("athar", {});
    var days = st.days || {}, frozen = st.frozenDays || {};
    function active(k) { return !!(days[k] || frozen[k]); }
    var streak = 0, i = active(key(0)) ? 0 : -1;
    while (active(key(i))) { streak++; i--; }
    var all = Object.keys(days).concat(Object.keys(frozen)).sort();
    var best = 0, run = 0, prev = null;
    all.forEach(function (k) {
      if (prev) {
        var diff = (new Date(k + "T12:00") - new Date(prev + "T12:00")) / 864e5;
        run = diff === 1 ? run + 1 : 1;
      } else run = 1;
      if (run > best) best = run;
      prev = k;
    });
    /* Quran wird */
    var w = ls("athar-quran-wird", {});
    var goal = Math.max(1, w.goal || 10), type = w.type === "pages" ? "pages" : "ayahs";
    function wirdCount(k) {
      var d = (w.days || {})[k]; if (!d) return 0;
      return (type === "pages" ? d.pages : d.ayahs || []).length;
    }
    function wirdDone(k) {
      var d = (w.days || {})[k];
      return !!(d && (d.done || wirdCount(k) >= goal)) ||
        !!((st.awarded || {})["wird-" + k]) || !!(st.wirdDays || {})[k];
    }
    /* Hifz */
    var mem = ls("athar-hifz-memorized", {});
    var memKeys = Object.keys(mem || {});
    var hGoal = Math.max(1, parseInt(ls("athar-hifz-goal", 5), 10) || 5);
    var hDays = ls("athar-hifz-days", {});
    var latest = memKeys.slice().sort(function (a, b) {
      return String(mem[a]).localeCompare(String(mem[b]));
    }).pop() || "";
    /* Current week Mon..today */
    var dow = (new Date().getDay() + 6) % 7;
    var wk = { read: 0, hifz: 0, adhkar: 0 };
    for (var j = 0; j <= dow; j++) {
      var k = key(-j), aw = st.awarded || {};
      if (wirdDone(k)) wk.read++;
      if ((hDays[k] || 0) > 0) wk.hifz++;
      if (aw["adhkar-morning-" + k] || aw["adhkar-evening-" + k]) wk.adhkar++;
    }
    return {
      xp: st.xp || 0, streak: streak, best: Math.max(best, streak),
      dots: [6, 5, 4, 3, 2, 1, 0].map(function (o) { return active(key(-o)); }),
      wird: { count: Math.min(wirdCount(key(0)), goal), goal: goal, type: type },
      hifz: { total: memKeys.length, today: hDays[key(0)] || 0, goal: hGoal, latest: latest },
      week: wk
    };
  }

  function achievements(ar) {
    var items = [];
    document.querySelectorAll("#profileSections .badge-item").forEach(function (b) {
      var ic = b.querySelector(".ic");
      items.push({ icon: ic ? ic.textContent.trim() : "★",
        label: b.textContent.replace(ic ? ic.textContent : "", "").trim(),
        earned: !b.classList.contains("locked") });
    });
    if (!items.length) return "";
    var earned = items.filter(function (x) { return x.earned; });
    var show = earned.concat(items.filter(function (x) { return !x.earned; })).slice(0, 4);
    var colors = ["#D9A62E", "#3B82F6", "#A855F7", "#94A3B8"];
    return '<section class="pd-card pd-ach"><div class="pd-card-h"><h3>' +
      (ar ? "أحدث الإنجازات" : "Latest achievements") + '</h3>' +
      '<button type="button" class="pd-all" data-pd-all>' +
      (ar ? "عرض الكل" : "View all") + "</button></div>" +
      '<div class="pd-ach-row">' + show.map(function (x, idx) {
        return '<div class="pd-ach-item' + (x.earned ? "" : " locked") + '">' +
          '<span class="pd-medal" style="--pd-c:' + colors[idx % 4] + '">' +
          (x.earned ? MEDAL : LOCK) + "</span><small>" + esc(x.label) +
          "</small></div>";
      }).join("") + "</div></section>";
  }

  function enhance() {
    var section = document.getElementById("profile");
    var card = document.getElementById("profileCard");
    if (!section || !card) return;
    var head = card.querySelector(".profile-head");
    var dash = section.querySelector(":scope > .pd-dash");
    if (!head && !dash) return; /* profile not rendered yet */
    section.classList.add("pd-profile");
    var ar = lang() !== "en", d = data();

    if (!dash) {
      dash = document.createElement("div");
      dash.className = "pd-dash";
      section.insertBefore(dash, card);
    }
    /* Name/level from the real profile head (kept in DOM, hidden). */
    var nameEl = head && head.querySelector(".profile-head-meta h3");
    var levelEl = head && head.querySelector(".profile-level");
    var name = nameEl ? nameEl.textContent.trim() : (ar ? "ضيف" : "Guest");
    var level = levelEl ? levelEl.textContent.replace(/\s+/g, " ").trim() : "";
    var first = name.split(/\s+/)[0] || name;
    var wirdPct = d.wird.goal ? d.wird.count / d.wird.goal * 100 : 0;
    var hifzPct = Math.min(100, d.hifz.today / d.hifz.goal * 100);
    var latestTxt = d.hifz.latest
      ? (ar ? "آخر آية محفوظة " : "Latest memorized ") + d.hifz.latest.replace(":", " : ")
      : (ar ? "ابدأ حفظ أول آية اليوم" : "Start memorizing today");
    var html =
      '<header class="pd-greet"><div class="pd-greet-txt"><small>' +
        (ar ? "السلام عليكم" : "As-salamu alaykum") + "</small><h3>" + esc(first) +
        '</h3><p>' + esc(level) + '</p></div>' +
        '<div class="pd-greet-side"><span class="pd-avatar-slot"></span>' +
        '<button type="button" class="pd-bell" data-pd-bell aria-label="' +
        (ar ? "الإعدادات والتذكير" : "Settings and reminders") + '">' + BELL +
        "</button></div></header>" +
      '<div class="pd-top">' +
        '<a class="pd-card pd-streak" href="#/home"><span class="pd-flame">' + FLAME +
          '</span><div><b>' + d.streak + "</b><strong>" +
          (ar ? "يوم متتالٍ" : "day streak") + "</strong><small>" +
          (ar ? "أفضل رقم: " : "Best: ") + d.best + (ar ? " يوم" : " days") +
          '</small><span class="pd-dots">' + d.dots.map(function (on) {
            return '<i class="' + (on ? "on" : "") + '"></i>';
          }).join("") + "</span></div></a>" +
        '<a class="pd-card pd-wird" href="#/quran"><div class="pd-card-h"><h3>' +
          (ar ? "الورد اليومي" : "Daily wird") + "</h3>" + BOOK + "</div>" +
          ring(wirdPct, Math.round(wirdPct) + "%", "", "#22A06B") +
          "<small>" + d.wird.count + " " + (ar ? "من" : "of") + " " + d.wird.goal +
          " " + (d.wird.type === "pages" ? (ar ? "صفحات" : "pages")
                                          : (ar ? "آيات" : "ayahs")) +
          "</small></a></div>" +
      '<a class="pd-card pd-hifz" href="#/quran"><div class="pd-card-h"><h3>' +
        (ar ? "الحفظ" : "Memorization") + '</h3><span class="pd-hifz-ic">' + BOOK +
        "</span></div><p>" + esc(latestTxt) + " · " + d.hifz.total + " " +
        (ar ? "آية محفوظة" : "ayahs memorized") + "</p>" +
        '<div class="pd-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' +
        d.hifz.goal + '" aria-valuenow="' + Math.min(d.hifz.today, d.hifz.goal) +
        '"><i style="width:' + hifzPct + '%"></i></div>' +
        '<div class="pd-hifz-meta"><span>' + Math.round(hifzPct) + '%</span><span>' +
        d.hifz.today + "/" + d.hifz.goal + " " + (ar ? "هدف اليوم" : "today's goal") +
        "</span></div></a>" +
      '<section class="pd-card pd-week"><div class="pd-card-h"><h3>' +
        (ar ? "أهداف الأسبوع" : "Weekly goals") + "</h3></div>" +
        '<div class="pd-week-rings">' +
          ring(d.week.read / 7 * 100, d.week.read + "/7", ar ? "قراءة" : "Reading", "#14264C") +
          ring(d.week.hifz / 7 * 100, d.week.hifz + "/7", ar ? "حفظ" : "Hifz", "#D9A62E") +
          ring(d.week.adhkar / 7 * 100, d.week.adhkar + "/7", ar ? "أذكار" : "Adhkar", "#22A06B") +
        "</div></section>" +
      achievements(ar);
    if (dash.getAttribute("data-pd-html") !== html) {
      dash.setAttribute("data-pd-html", html);
      dash.innerHTML = html;
      var bell = dash.querySelector("[data-pd-bell]");
      if (bell) bell.addEventListener("click", function () {
        var acc = document.querySelector('#profileSections details[data-acc="settings"]');
        if (acc) { acc.open = true; acc.scrollIntoView({ behavior: "smooth", block: "center" }); }
      });
      var all = dash.querySelector("[data-pd-all]");
      if (all) all.addEventListener("click", function () {
        var acc = document.querySelector('#profileSections details[data-acc="badges"]');
        if (acc) { acc.open = true; acc.scrollIntoView({ behavior: "smooth", block: "center" }); }
      });
    }
    /* Character-C avatar button lives in the greeting (node moved,
       its edit handler survives; re-render recreates it in the card
       and the observer moves it back). */
    var slot = dash.querySelector(".pd-avatar-slot");
    var avatarBtn = card.querySelector(".profile-avatar-btn");
    if (slot && avatarBtn && avatarBtn.parentNode !== slot) slot.appendChild(avatarBtn);
    if (avatarBtn && !avatarBtn.dataset.pdScroll) {
      avatarBtn.dataset.pdScroll = "1";
      avatarBtn.addEventListener("click", function () {
        setTimeout(function () {
          card.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
      });
    }
  }

  var queued = false;
  function schedule() {
    if (queued) return; queued = true;
    setTimeout(function () { queued = false; try { enhance(); } catch (e) {} }, 120);
  }
  if (typeof MutationObserver !== "undefined") {
    new MutationObserver(schedule).observe(document.documentElement,
      { childList: true, subtree: true });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", schedule);
  else schedule();
  window.addEventListener("hashchange", schedule);
  window.ATHAR_PROFILE_D = { refresh: schedule };
})();
