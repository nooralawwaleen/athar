/* ATHAR — Page designs A (chosen by Saidmuhsin 2026-12-19)
   Prayer A: big next-prayer countdown ring + prayer list rows.
   Quran A: clean cream mushaf page, large Uthmani text, ornate surah header.
   Adhkar/Learn A: grouped sections, small tiles (CSS in styles.css).
   Profile A: lantern avatar header, progress rings, settings list.
   Enhancement layer only: no routes/data/functionality changed.
   Tafsir/translation remain optional and off by default (hifz.js). */
(function () {
  "use strict";
  if (!window.__ATHAR_APP_MODE) return; /* app-only UI: website untouched */

  var LANTERN = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><path d="M12 2v2M9 6h6l1 3H8L9 6Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.5 9h7l-.8 9H9.3L8.5 9Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 12.2c.9 1.1.9 2.3 0 3.4-.9-1.1-.9-2.3 0-3.4Z" fill="currentColor"/><path d="M8 21h8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

  function parseClock(txt) {
    var m = String(txt || "").match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    var h = +m[1], min = +m[2];
    if (/م|PM/i.test(txt) && h < 12) h += 12;
    if (/ص|AM/i.test(txt) && h === 12) h = 0;
    return h * 60 + min;
  }

  /* ---- Prayer A: countdown ring ---- */
  function enhancePrayer() {
    var hero = document.querySelector(".pt-hero");
    if (!hero || hero.querySelector(".pda-ring")) return;
    var count = hero.querySelector("#pt-count, .pt-count");
    if (!count) return;
    var ring = document.createElement("div");
    ring.className = "pda-ring";
    ring.setAttribute("role", "timer");
    count.parentNode.insertBefore(ring, count);
    ring.appendChild(count);
    var cap = document.createElement("span");
    cap.className = "pda-ring-cap";
    cap.textContent = document.documentElement.lang === "en" ? "remaining" : "المتبقي";
    ring.appendChild(cap);
    function tick() {
      var rows = Array.prototype.map.call(
        document.querySelectorAll(".pt-list .pt-row .pt-time"),
        function (el) { return parseClock(el.textContent); }).filter(function (v) { return v != null; });
      var nextEl = document.querySelector(".pt-next-time");
      var next = nextEl ? parseClock(nextEl.textContent) : null;
      var now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
      var pct = 0;
      if (next != null && rows.length) {
        var prev = null;
        rows.forEach(function (r) { if (r < next && (prev == null || r > prev)) prev = r; });
        if (prev == null) prev = next - 360;
        var span = next - prev; if (span <= 0) span += 1440;
        var done = nowMin - prev; if (done < 0) done += 1440;
        pct = Math.max(0, Math.min(100, done / span * 100));
      }
      ring.style.setProperty("--pda-pct", pct.toFixed(1) + "%");
    }
    tick();
    setInterval(tick, 30000);
  }

  /* ---- Quran A: mushaf page ---- */
  function enhanceQuran() {
    document.querySelectorAll(".qr-wrap").forEach(function (w) {
      if (w.querySelector(".qr-reader-head")) w.classList.add("pda-mushaf");
    });
  }

  /* ---- Profile A: lantern header + progress rings ---- */
  function ring(pct, label, value) {
    pct = Math.max(0, Math.min(100, pct || 0));
    return '<div class="pda-pr"><div class="pda-pr-ring" style="--pda-pct:' + pct + '%"><span>' +
      value + '</span></div><small>' + label + "</small></div>";
  }
  function enhanceProfile() {
    var card = document.querySelector("#profileCard");
    if (!card || card.querySelector(".pda-rings")) return;
    var head = card.querySelector(".profile-head");
    if (!head) return;
    var ar = document.documentElement.lang !== "en";
    var badge = document.createElement("span");
    badge.className = "pda-lantern-badge";
    badge.innerHTML = LANTERN;
    var avatarBtn = head.querySelector(".profile-avatar-btn");
    if (avatarBtn) avatarBtn.appendChild(badge);
    var bar = card.querySelector(".progress-bar i");
    var pct = bar ? parseFloat(bar.style.width) || 0 : 0;
    var chips = card.querySelectorAll(".profile-chips .badge");
    var streak = chips[0] ? chips[0].textContent.trim() : "—";
    var done = chips[1] ? chips[1].textContent.trim() : "—";
    var doneNum = (done.match(/\d+/) || ["0"])[0];
    var row = document.createElement("div");
    row.className = "pda-rings";
    row.innerHTML =
      ring(pct, ar ? "تقدم المستوى" : "Level progress", Math.round(pct) + "%") +
      ring(Math.min(100, (parseInt(streak, 10) || 0) / 30 * 100), ar ? "السلسلة" : "Streak", streak.replace(/[^\d]/g, "") || "0") +
      ring(Math.min(100, (+doneNum) * 5), ar ? "ملفات منجزة" : "Files done", doneNum);
    head.parentNode.insertBefore(row, head.nextSibling);
    var sections = document.querySelector("#profileSections");
    if (sections) sections.classList.add("pda-settings-list");
  }

  function run() { enhancePrayer(); enhanceQuran(); enhanceProfile(); }
  var queued = false;
  new MutationObserver(function () {
    if (queued) return; queued = true;
    setTimeout(function () { queued = false; run(); }, 120);
  }).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
