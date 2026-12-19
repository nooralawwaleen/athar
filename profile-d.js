/* ATHAR simplified profile (owner request 2026-12-19:
   «عدل الملف الشخصي خليه ابسط وسهل الاستخدام»).
   App mode only. One header (big character-C avatar, name,
   level/XP in one line, clear Edit button), one compact stats
   row (streak / today's wird / memorized), one main CTA, and an
   iOS-style settings list. Edit opens a bottom sheet holding the
   real gender row + character picker + photo upload from app.js
   (nodes moved, never cloned, so saving/sync handlers survive).
   Settings rows open the real existing sections in a sheet.
   Village/house/missions/leaderboard buttons are hidden in the
   app (village is website-only). Website profile untouched. */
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
  var ICONS = {
    bell: svg('<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>', 21),
    moon: svg('<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>', 21),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>', 21),
    medal: svg('<circle cx="12" cy="14" r="5"/><path d="M8.5 10.5 6 3h4l2 4 2-4h4l-2.5 7.5"/>', 21),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".6" fill="currentColor"/>', 21),
    pen: svg('<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14.5 6.5l3 3"/>', 16),
    book: svg('<path d="M12 6c-1.8-1.4-4.2-2-7-2v14c2.8 0 5.2.6 7 2 1.8-1.4 4.2-2 7-2V4c-2.8 0-5.2.6-7 2z"/><path d="M12 6v14"/>', 20),
    drop: svg('<path d="M12 3.5c3.2 4 6 7.4 6 10.6a6 6 0 1 1-12 0C6 10.9 8.8 7.5 12 3.5z"/><path d="M9.2 14.2a2.9 2.9 0 0 0 2 3.4"/>', 21)
  };

  /* Glass amount: light / medium (default, current look) / strong.
     Applied instantly via html[data-glass]; saved for next launch. */
  function glassLevel() {
    var g = document.documentElement.getAttribute("data-glass");
    if (g === "light" || g === "strong") return g;
    try {
      g = localStorage.getItem("athar-glass");
      if (g === "light" || g === "strong") return g;
    } catch (e) {}
    return "medium";
  }
  function setGlass(level) {
    if (level !== "light" && level !== "strong") level = "medium";
    document.documentElement.setAttribute("data-glass", level);
    try { localStorage.setItem("athar-glass", level); } catch (e) {}
    schedule();
  }

  function data() {
    var st = ls("athar", {});
    var days = st.days || {}, frozen = st.frozenDays || {};
    function active(k) { return !!(days[k] || frozen[k]); }
    var streak = 0, i = active(key(0)) ? 0 : -1;
    while (active(key(i))) { streak++; i--; }
    var w = ls("athar-quran-wird", {});
    var goal = Math.max(1, w.goal || 10), type = w.type === "pages" ? "pages" : "ayahs";
    var d = (w.days || {})[key(0)] || {};
    var count = type === "pages" ? (d.pages || []).length : (d.ayahs || []).length;
    var mem = ls("athar-hifz-memorized", {});
    return {
      xp: st.xp || 0, streak: streak,
      wird: { count: Math.min(count, goal), goal: goal, type: type,
              done: count >= goal || !!d.done },
      hifz: Object.keys(mem || {}).length
    };
  }

  /* ---------- bottom sheet (edit + settings sections) ---------- */
  var sheet = null, sheetKind = null, bypassAvatarClick = false;
  /* Return moved nodes to their home before the sheet goes away,
     so nothing is ever lost from the hidden card/sections. */
  function restoreSheetNodes() {
    if (!sheet || !sheetKind) return;
    var body = sheet.querySelector(".pd-sheet-body");
    if (!body) return;
    var home = sheetKind === "edit"
      ? document.getElementById("profileCard")
      : document.querySelector(
          '#profileSections details[data-acc="' + sheetKind + '"]');
    if (!home) return;
    Array.prototype.slice.call(body.children).forEach(function (n) {
      if (!n.classList.contains("pd-about")) home.appendChild(n);
    });
  }
  function closeSheet() {
    if (!sheet) return;
    restoreSheetNodes();
    var back = sheet; sheet = null;
    var kind = sheetKind; sheetKind = null;
    back.classList.add("pd-sheet-out");
    setTimeout(function () { back.remove(); }, 240);
    if (kind === "edit") {
      /* collapse the picker in the hidden card again */
      var card = document.getElementById("profileCard");
      if (card && card.querySelector(".avatar-picker")) {
        var btn = document.getElementById("avatarEditBtn");
        if (btn) { bypassAvatarClick = true; btn.click(); bypassAvatarClick = false; }
      }
    }
    schedule();
  }
  function openSheet(kind, title) {
    closeSheetSilent();
    sheetKind = kind;
    var ar = lang() !== "en";
    sheet = document.createElement("div");
    sheet.className = "pd-sheet-backdrop";
    sheet.innerHTML =
      '<div class="pd-sheet" role="dialog" aria-modal="true" aria-label="' +
        esc(title) + '"><div class="pd-sheet-grab" aria-hidden="true"></div>' +
        '<div class="pd-sheet-head"><h3>' + esc(title) + "</h3>" +
        '<button type="button" class="pd-sheet-close" aria-label="' +
        (ar ? "إغلاق" : "Close") + '">✕</button></div>' +
        '<div class="pd-sheet-body"></div></div>';
    document.body.appendChild(sheet);
    requestAnimationFrame(function () {
      if (sheet) sheet.classList.add("pd-sheet-in");
    });
    sheet.addEventListener("click", function (e) {
      if (e.target === sheet || e.target.closest(".pd-sheet-close")) closeSheet();
    });
    /* drag down to dismiss (grabber + header) */
    var box = sheet.querySelector(".pd-sheet");
    var startY = null, dy = 0;
    box.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".pd-sheet-grab,.pd-sheet-head") &&
          !e.target.closest("button")) {
        startY = e.clientY; dy = 0;
        box.setPointerCapture(e.pointerId);
      }
    });
    box.addEventListener("pointermove", function (e) {
      if (startY == null) return;
      dy = Math.max(0, e.clientY - startY);
      box.style.transform = "translateY(" + dy + "px)";
    });
    box.addEventListener("pointerup", function () {
      if (startY == null) return;
      startY = null;
      if (dy > 90) closeSheet();
      else box.style.transform = "";
    });
    fillSheet();
  }
  function closeSheetSilent() {
    if (sheet) { restoreSheetNodes(); sheet.remove(); sheet = null; sheetKind = null; }
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && sheet) closeSheet();
  });

  /* Move the real nodes for the open sheet into it. Called again by
     the observer after every app.js re-render, so gender/avatar/
     account changes keep working inside the sheet. */
  function fillSheet() {
    if (!sheet || !sheetKind) return;
    var body = sheet.querySelector(".pd-sheet-body");
    var card = document.getElementById("profileCard");
    var wanted = [];
    if (sheetKind === "edit") {
      if (!card) return;
      wanted = [card.querySelector(".gender-row") ||
                  body.querySelector(".gender-row"),
                card.querySelector(".gender-note") ||
                  body.querySelector(".gender-note"),
                card.querySelector(".avatar-picker") ||
                  body.querySelector(".avatar-picker")].filter(Boolean);
    } else {
      var acc = document.querySelector(
        '#profileSections details[data-acc="' + sheetKind + '"]');
      if (!acc) return;
      wanted = Array.prototype.slice.call(acc.children).filter(function (n) {
        return n.tagName !== "SUMMARY";
      });
      if (!wanted.length)
        wanted = Array.prototype.slice.call(body.children).filter(function (n) {
          return !n.classList.contains("pd-about");
        });
    }
    /* drop stale nodes from past re-renders, then move the live ones */
    Array.prototype.slice.call(body.children).forEach(function (n) {
      if (wanted.indexOf(n) === -1 && !n.classList.contains("pd-about"))
        n.remove();
    });
    wanted.forEach(function (n) {
      if (n.parentNode !== body) body.appendChild(n);
    });
    if (sheetKind === "explore" && !body.querySelector(".pd-about")) {
      var ar = lang() !== "en";
      var p = document.createElement("p");
      p.className = "pd-about";
      p.textContent = ar
        ? "أَثَر — رفيقك اليومي للقرآن والأذكار والصلاة وتعلّم سير الصحابة والتاريخ الإسلامي، بمصادر موثقة."
        : "ATHAR — your daily companion for Quran, adhkar, prayer, and learning the lives of the Sahaba and Islamic history, with documented sources.";
      body.insertBefore(p, body.firstChild);
    }
  }

  function openEdit() {
    var ar = lang() !== "en";
    var card = document.getElementById("profileCard");
    if (card && !card.querySelector(".avatar-picker")) {
      var btn = document.getElementById("avatarEditBtn");
      if (btn) { bypassAvatarClick = true; btn.click(); bypassAvatarClick = false; }
    }
    openSheet("edit", ar ? "تعديل الملف" : "Edit profile");
  }

  function toggleTheme() {
    var btn = document.querySelector(".athar-theme-btn");
    if (btn) { btn.click(); schedule(); return; }
    var root = document.documentElement;
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    root.style.colorScheme = next;
    try { localStorage.setItem("athar-theme", next); } catch (e) {}
    schedule();
  }

  function row(kind, icon, title, value) {
    return '<button type="button" class="pd-row" data-pd-row="' + kind + '">' +
      '<span class="pd-row-ic" aria-hidden="true">' + icon + "</span>" +
      '<span class="pd-row-title">' + esc(title) + "</span>" +
      (value ? '<span class="pd-row-value">' + esc(value) + "</span>" : "") +
      '<span class="pd-row-chev" aria-hidden="true">‹</span></button>';
  }

  function enhance() {
    var section = document.getElementById("profile");
    var card = document.getElementById("profileCard");
    if (!section || !card) return;
    var head = card.querySelector(".profile-head");
    var dash = section.querySelector(":scope > .pd-dash");
    if (!head && !dash) return; /* profile not rendered yet */
    section.classList.add("pd-profile", "pd-simple");
    var ar = lang() !== "en", d = data();

    if (!dash) {
      dash = document.createElement("div");
      dash.className = "pd-dash";
      section.insertBefore(dash, card);
    }
    var nameEl = head && head.querySelector(".profile-head-meta h3");
    var levelEl = head && head.querySelector(".profile-level");
    var name = nameEl ? nameEl.textContent.trim() : (ar ? "ضيف" : "Guest");
    var level = levelEl ? levelEl.textContent.replace(/\s+/g, " ").trim() : "";
    var badges = document.querySelectorAll("#profileSections .badge-item");
    var earned = document.querySelectorAll(
      "#profileSections .badge-item:not(.locked)").length;
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    var glass = glassLevel();
    var glassOpts = [
      ["light", ar ? "خفيف" : "Light"],
      ["medium", ar ? "متوسط" : "Medium"],
      ["strong", ar ? "قوي" : "Strong"]
    ];
    var glassSeg = '<div class="pd-glass-wrap">' +
      '<div class="pd-glass-head"><span class="pd-row-ic" aria-hidden="true">' +
        ICONS.drop + '</span><span class="pd-row-title">' +
        (ar ? "كمية الزجاج" : "Glass amount") + "</span></div>" +
      '<div class="pd-seg" role="group" aria-label="' +
        (ar ? "كمية الزجاج" : "Glass amount") + '">' +
      glassOpts.map(function (o) {
        var on = glass === o[0];
        return '<button type="button" class="pd-seg-btn' + (on ? " on" : "") +
          '" data-pd-glass="' + o[0] + '" aria-pressed="' + on + '">' +
          o[1] + "</button>";
      }).join("") + "</div></div>";
    var wirdUnit = d.wird.type === "pages"
      ? (ar ? "صفحات" : "pages") : (ar ? "آيات" : "ayahs");

    var html =
      '<header class="pd-head"><span class="pd-avatar-slot"></span>' +
        '<div class="pd-head-txt"><h3>' + esc(name) + "</h3><p>" +
        esc(level) + "</p></div>" +
        '<button type="button" class="pd-edit" data-pd-edit>' + ICONS.pen +
        "<span>" + (ar ? "تعديل" : "Edit") + "</span></button></header>" +
      '<div class="pd-stats">' +
        '<div class="pd-stat"><b>' + d.streak + "</b><span>" +
          (ar ? "يوم متتالٍ" : "day streak") + "</span></div>" +
        '<div class="pd-stat"><b>' + d.wird.count + "/" + d.wird.goal +
          "</b><span>" + (ar ? "ورد اليوم" : "today's wird") + " · " +
          wirdUnit + "</span></div>" +
        '<div class="pd-stat"><b>' + d.hifz + "</b><span>" +
          (ar ? "آية محفوظة" : "ayahs memorized") + "</span></div></div>" +
      '<a class="pd-cta" href="#/quran">' + ICONS.book + "<span>" +
        (d.wird.done
          ? (ar ? "وردك اكتمل اليوم — افتح المصحف" : "Wird complete — open the Mushaf")
          : (ar ? "أكمل وردك" : "Continue your wird")) +
        "</span></a>" +
      '<nav class="pd-rows" aria-label="' + (ar ? "الإعدادات" : "Settings") + '">' +
        row("settings", ICONS.bell, ar ? "التنبيهات والتذكير" : "Notifications & reminders") +
        row("theme", ICONS.moon, ar ? "المظهر" : "Appearance",
            dark ? (ar ? "ليلي" : "Dark") : (ar ? "نهاري" : "Light")) +
        glassSeg +
        row("account", ICONS.user, ar ? "الحساب" : "Account") +
        row("badges", ICONS.medal, ar ? "الإنجازات" : "Achievements",
            badges.length ? earned + "/" + badges.length : "") +
        row("explore", ICONS.info, ar ? "عن أَثَر" : "About ATHAR") +
      "</nav>";

    if (dash.getAttribute("data-pd-html") !== html) {
      /* rescue the real avatar button before the rebuild, or a
         glass/theme switch would destroy it with the old markup */
      var keepAvatar = dash.querySelector(".profile-avatar-btn");
      dash.setAttribute("data-pd-html", html);
      dash.innerHTML = html;
      if (keepAvatar) {
        var newSlot = dash.querySelector(".pd-avatar-slot");
        if (newSlot) { newSlot.innerHTML = ""; newSlot.appendChild(keepAvatar); }
      }
      dash.querySelector("[data-pd-edit]").addEventListener("click", openEdit);
      dash.querySelectorAll("[data-pd-glass]").forEach(function (b) {
        b.addEventListener("click", function () {
          setGlass(b.getAttribute("data-pd-glass"));
        });
      });
      dash.querySelectorAll("[data-pd-row]").forEach(function (b) {
        b.addEventListener("click", function () {
          var kind = b.getAttribute("data-pd-row");
          if (kind === "theme") { toggleTheme(); return; }
          var title = b.querySelector(".pd-row-title").textContent;
          openSheet(kind, title);
        });
      });
    }
    /* Real avatar button (character C / photo) in the header; its
       tap opens the same edit sheet as the Edit button. */
    var slot = dash.querySelector(".pd-avatar-slot");
    var avatarBtn = card.querySelector(".profile-avatar-btn");
    if (slot && avatarBtn && avatarBtn.parentNode !== slot) {
      slot.innerHTML = ""; /* drop stale buttons from past renders */
      slot.appendChild(avatarBtn);
    }
    if (avatarBtn && !avatarBtn.dataset.pdEditBound) {
      avatarBtn.dataset.pdEditBound = "1";
      avatarBtn.addEventListener("click", function (e) {
        if (bypassAvatarClick) return;
        e.preventDefault(); e.stopPropagation();
        openEdit();
      }, true);
    }
    fillSheet();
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
