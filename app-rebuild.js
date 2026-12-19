/* ATHAR app rebuild layer — APP MODE ONLY (loaded last by app-gate.js).
   Owner device fixes 2026-12-19: one search only (was تحقق + بحث شامل
   + بحث شامل), mini player reserves scroll room, mushaf tools hide/
   show on tap and never cover an ayah, bundled Quran pack retry when
   the reader raced ahead of content-pack.js, header buttons in one
   row. Website never receives this file. */
(function () {
  "use strict";
  if (!window.__ATHAR_APP_MODE) return;

  var SHIELD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ' +
    'aria-hidden="true"><path d="M12 3l7 2.6v5.2c0 4.6-3 8-7 10.2-4-2.2-7-5.6-7-10.2V5.6z"/>' +
    '<path d="m8.8 12 2.2 2.2 4.2-4.4"/></svg>';

  /* ---- one search: keep the voice+text search (#/search-all),
         drop the duplicate plain search tile; verify (تحقق) is a
         different feature, so it gets a shield icon, not a magnifier. */
  function dedupeSearch() {
    if ((location.hash || "") === "#/search") { location.replace("#/search-all"); return; }
    document.querySelectorAll('a[href="#/search"]').forEach(function (a) {
      if (a.classList.contains("home-tile") || a.classList.contains("hub-tile") ||
          a.classList.contains("hpa-tile") || a.classList.contains("tile")) {
        a.remove();
      }
    });
    /* any exact duplicate tile (same href + same label) in one grid */
    document.querySelectorAll(".ho-group-grid,.hpa-group-grid,.hub-tiles,.hd-tiles")
      .forEach(function (grid) {
        var seen = {};
        grid.querySelectorAll(":scope > a").forEach(function (a) {
          var key = a.getAttribute("href") + "|" +
            (a.querySelector("strong,b,h3,h4") || a).textContent.trim();
          if (seen[key]) a.remove(); else seen[key] = 1;
        });
      });
    document.querySelectorAll('a[href="#/verify"]').forEach(function (a) {
      if (!a.classList.contains("home-tile") && !a.classList.contains("hub-tile")) return;
      var ic = a.querySelector(".athar-ic");
      if (ic && !ic.dataset.rbShield) { ic.innerHTML = SHIELD; ic.dataset.rbShield = "1"; }
    });
  }

  /* ---- header: city pill + bell + search in ONE row, side by side ---- */
  function fixHeader() {
    var actions = document.querySelector(".hd-top-actions");
    var pill = document.querySelector(".hd-city-pill");
    if (actions && pill && pill.parentNode !== actions) {
      actions.insertBefore(pill, actions.firstChild);
    }
    /* night mode removed from app: drop any theme toggle */
    document.querySelectorAll(".athar-theme-btn,.athar-theme-btn-top,.athar-theme-btn-fixed")
      .forEach(function (b) { b.remove(); });
  }

  /* ---- mini player: reserve scroll room so it never covers content ---- */
  function watchPlayer() {
    var player = document.querySelector(".hf-player");
    var on = !!(player && player.classList.contains("hf-show") &&
      getComputedStyle(player).display !== "none");
    document.body.classList.toggle("rb-player-on", on);
  }

  /* ---- mushaf: route class + tap head/page edge toggles tools ---- */
  var quranRetried = false;
  function mushaf() {
    var onQuran = /^#\/quran\/\d+/.test(location.hash || ""); /* reader only; surah list keeps tab bar */
    document.body.classList.toggle("rb-mushaf", onQuran);
    if (!onQuran) { quranRetried = false; return; }
    /* Reader raced content-pack.js and fell back to network: once the
       bundled pack API exists, re-render from the pack (offline-safe). */
    var err = document.querySelector(".qr-wrap .qr-msg, .qr-msg");
    if (err && window.ATHAR_PACKS && !quranRetried &&
        /تعذّر|تعذر|failed|error/i.test(err.textContent)) {
      quranRetried = true;
      setTimeout(function () {
        window.dispatchEvent(new HashChangeEvent("hashchange"));
      }, 350);
    }
  }
  document.addEventListener("click", function (e) {
    if (!document.body.classList.contains("rb-mushaf")) return;
    var head = e.target.closest && e.target.closest(".paf-q-top,.qr-reader-head,.paf-page-num");
    if (head && !e.target.closest("a,button")) {
      document.body.classList.toggle("rb-tools-hidden");
    }
  });

  var timer = null;
  function apply() {
    dedupeSearch(); fixHeader(); watchPlayer(); mushaf();
  }
  function schedule() {
    if (timer) return;
    timer = setTimeout(function () { timer = null; apply(); }, 120);
  }
  new MutationObserver(schedule).observe(document.documentElement,
    { childList: true, subtree: true, attributes: true,
      attributeFilter: ["class"] });
  window.addEventListener("hashchange", schedule);
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", apply);
  else apply();
  setInterval(watchPlayer, 1500);
})();
