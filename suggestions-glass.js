/* ATHAR approved suggestions (2026-12-19), app-only glass page.
   Prayer companion, group khatma, smart hifz review, mosque mode,
   sadaqah jariyah, offline audio library, Fajr40, monthly PDF,
   Ramadan mode. Assistant deliberately deferred by owner.
   Existing modules are linked/enhanced, not duplicated. */
(function () {
  "use strict";
  if (!window.__ATHAR_APP_MODE) return;
  if (window.__atharSuggestions) return; window.__atharSuggestions = true;
  function ls(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var today = new Date().toISOString().slice(0, 10);

  var page = document.createElement("section");
  page.className = "section page sg-page"; page.id = "suggestions";
  page.setAttribute("data-page", "suggestions");

  function tile(icon, title, sub, href) {
    return '<a class="sg-tile" href="' + href + '"><span class="sg-ic">' + icon +
      "</span><strong>" + title + "</strong><small>" + sub + "</small></a>";
  }
  function companionHTML() {
    var steps = [
      ["الوضوء", "#/lessons"], ["الأذان والدعاء بعده", "#/prayer"],
      ["الصلاة بخشوع", "#/mosque"], ["أذكار بعد الصلاة", "#/adhkar-plus"],
      ["ورد قصير", "#/quran"]];
    var done = ls("athar-companion-" + today, {});
    return steps.map(function (s, i) {
      return '<label class="sg-row"><input type="checkbox" data-comp="' + i + '"' +
        (done[i] ? " checked" : "") + '><a href="' + s[1] + '">' + s[0] + "</a></label>";
    }).join("");
  }
  function khatmaHTML() {
    var k = ls("athar-khatma", { name: "ختمة العائلة", members: [], juz: {} });
    var done = Object.keys(k.juz).filter(function (j) { return k.juz[j]; }).length;
    var cells = "";
    for (var j = 1; j <= 30; j++)
      cells += '<button type="button" class="sg-juz' + (k.juz[j] ? " sg-on" : "") +
        '" data-juz="' + j + '">' + j + "</button>";
    return '<p class="sg-note">' + esc(k.name) + " · أُنجز " + done + " من ٣٠ جزءًا" +
      (k.members.length ? " · " + k.members.map(esc).join("، ") : "") + "</p>" +
      '<div class="sg-juzgrid">' + cells + "</div>" +
      '<div class="sg-actions"><button type="button" class="sg-btn" id="sgKhatmaName">اسم الختمة</button>' +
      '<button type="button" class="sg-btn" id="sgKhatmaMember">إضافة عضو</button>' +
      '<button type="button" class="sg-btn" id="sgKhatmaShare">مشاركة التقدم</button></div>' +
      '<p class="sg-note">ختمة محلية على هذا الجهاز؛ المزامنة بين الأجهزة تنتظر تفعيل الخادم.</p>';
  }
  function render() {
    page.innerHTML = '<div class="sg-wrap"><h2 class="sg-title">✦ رفيق العبادة</h2>' +
      '<div class="sg-grid">' +
      tile("🧭", "رفيق الصلاة", "خطوة بخطوة اليوم", "#/suggestions") +
      tile("👨‍👩‍👧", "ختمة جماعية", "٣٠ جزءًا للعائلة", "#/suggestions") +
      tile("🧠", "مراجعة حفظ ذكية", "تكرار متباعد", "#/review") +
      tile("🕌", "وضع المسجد", "صامت وعداد ركعات", "#/mosque") +
      tile("🤲", "صدقة جارية", "إهداء ختمة ودعاء", "#/sadaqah") +
      tile("🎧", "مكتبة صوتية", "استمع وحمّل دون اتصال", "#/listen") +
      tile("🌅", "تحدي فجر ٤٠", "سلسلة أربعين يومًا", "#/fajr") +
      tile("🌙", "وضع رمضان", "إمساكية وختمة وتراويح", "#/ramadan") +
      tile("📄", "تقرير شهري PDF", "تقدم عبادتك وحفظك", "#/suggestions") +
      "</div>" +
      '<div class="sg-card"><h3>🧭 رفيق الصلاة اليوم</h3>' + companionHTML() + "</div>" +
      '<div class="sg-card"><h3>👨‍👩‍👧 الختمة الجماعية</h3>' + khatmaHTML() + "</div>" +
      '<div class="sg-card"><h3>📄 التقرير الشهري</h3><p class="sg-note">يُنشأ من بياناتك المحلية: خطة العبادة، الختمة، سلسلة الفجر والحفظ.</p>' +
      '<button type="button" class="sg-btn sg-btn-main" id="sgPdf">إنشاء تقرير PDF</button></div></div>';
    page.querySelectorAll("[data-comp]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var d = ls("athar-companion-" + today, {});
        d[cb.getAttribute("data-comp")] = cb.checked;
        save("athar-companion-" + today, d);
      });
    });
    page.querySelectorAll("[data-juz]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = ls("athar-khatma", { name: "ختمة العائلة", members: [], juz: {} });
        var j = b.getAttribute("data-juz"); k.juz[j] = !k.juz[j];
        save("athar-khatma", k); render();
      });
    });
    var bn = page.querySelector("#sgKhatmaName"), bm = page.querySelector("#sgKhatmaMember"),
        bs = page.querySelector("#sgKhatmaShare"), bp = page.querySelector("#sgPdf");
    if (bn) bn.onclick = function () {
      var k = ls("athar-khatma", { name: "ختمة العائلة", members: [], juz: {} });
      var n = prompt("اسم الختمة", k.name); if (n) { k.name = n; save("athar-khatma", k); render(); }
    };
    if (bm) bm.onclick = function () {
      var k = ls("athar-khatma", { name: "ختمة العائلة", members: [], juz: {} });
      var n = prompt("اسم العضو"); if (n) { k.members.push(n); save("athar-khatma", k); render(); }
    };
    if (bs) bs.onclick = function () {
      var k = ls("athar-khatma", { name: "ختمة العائلة", members: [], juz: {} });
      var done = Object.keys(k.juz).filter(function (j) { return k.juz[j]; }).length;
      var text = k.name + ": أُنجز " + done + " من ٣٠ جزءًا في أَثَر 🌙";
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text);
    };
    if (bp) bp.onclick = monthlyPdf;
  }
  function monthlyPdf() {
    var k = ls("athar-khatma", { juz: {} });
    var done = Object.keys(k.juz || {}).filter(function (j) { return k.juz[j]; }).length;
    var planDays = 0, compDays = 0;
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i) || "";
      if (key.indexOf("athar-plan-") === 0) planDays++;
      if (key.indexOf("athar-companion-") === 0) compDays++;
    }
    var w = window.open("", "_blank");
    if (!w) { alert("اسمح بالنوافذ المنبثقة لإنشاء التقرير"); return; }
    w.document.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
      "<title>تقرير أَثَر الشهري</title><style>body{font-family:Tajawal,system-ui,sans-serif;color:#14264C;padding:40px}" +
      "h1{font-family:Amiri,serif}table{width:100%;border-collapse:collapse}td{border:1px solid #E7EAF0;padding:14px;font-size:18px}" +
      ".gold{color:#B98A2F}</style></head><body><h1>أَثَر <span class=gold>✦</span> تقرير العبادة الشهري</h1>" +
      "<p>" + new Date().toLocaleDateString("ar") + "</p><table>" +
      "<tr><td>أجزاء الختمة المنجزة</td><td>" + done + " / ٣٠</td></tr>" +
      "<tr><td>أيام خطة العبادة المسجلة</td><td>" + planDays + "</td></tr>" +
      "<tr><td>أيام رفيق الصلاة</td><td>" + compDays + "</td></tr></table>" +
      "<p>تقبّل الله منك 🌙</p><script>window.onload=function(){window.print()}<\/script></body></html>");
    w.document.close();
  }
  function route() {
    if (location.hash === "#/suggestions") {
      document.querySelectorAll("[data-page]").forEach(function (el) {
        el.classList.toggle("active", el === page);
      });
      render(); window.scrollTo(0, 0);
    }
  }
  function injectTile() {
    var host = document.querySelector("#worship .hub-tiles");
    if (host && !document.getElementById("sgTile")) {
      var a = document.createElement("a");
      a.id = "sgTile"; a.className = "home-tile"; a.href = "#/suggestions";
      a.innerHTML = "<span>✦</span><strong>رفيق العبادة</strong><small>ختمة · فجر٤٠ · رمضان · تقرير</small>";
      host.appendChild(a);
    }
  }
  var css = [
    ".sg-wrap{max-width:920px;margin:0 auto;padding:8px 4px 110px}",
    ".sg-title{font-family:Amiri,serif;color:#14264C;text-align:center;font-size:36px}",
    ".sg-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}",
    "@media(min-width:768px){.sg-grid{grid-template-columns:repeat(3,1fr)}}",
    ".sg-tile,.sg-card{border-radius:24px;color:#14264C;background:linear-gradient(150deg,rgba(255,255,255,.75),rgba(255,255,255,.42));border:1px solid rgba(255,255,255,.85);box-shadow:inset 0 1px 0 #fff,0 14px 34px rgba(20,38,76,.12);backdrop-filter:blur(22px) saturate(1.7);-webkit-backdrop-filter:blur(22px) saturate(1.7)}",
    ".sg-tile{display:flex;flex-direction:column;gap:4px;padding:18px 14px;text-decoration:none}",
    ".sg-ic{font-size:26px}.sg-tile small{opacity:.75;line-height:1.7}",
    ".sg-card{margin:16px 0;padding:20px}.sg-card h3{margin:0 0 10px;font-family:Amiri,serif}",
    ".sg-row{display:flex;gap:12px;align-items:center;min-height:54px;border-top:1px dashed rgba(20,38,76,.16);font-weight:700}",
    ".sg-row input{width:26px;height:26px;accent-color:#14264C}.sg-row a{color:inherit;text-decoration:none}",
    ".sg-juzgrid{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:12px 0}",
    "@media(min-width:768px){.sg-juzgrid{grid-template-columns:repeat(10,1fr)}}",
    ".sg-juz{min-height:48px;border-radius:14px;border:1px solid rgba(20,38,76,.2);background:rgba(255,255,255,.6);font:inherit;font-weight:800;color:#14264C;cursor:pointer}",
    ".sg-juz.sg-on{background:#14264C;color:#E9C766;border-color:#14264C}",
    ".sg-actions{display:flex;flex-wrap:wrap;gap:9px}",
    ".sg-btn{min-height:48px;padding:10px 18px;border-radius:999px;border:1px solid rgba(20,38,76,.25);background:rgba(255,255,255,.65);font:inherit;font-weight:800;color:#14264C;cursor:pointer}",
    ".sg-btn-main{background:#14264C;color:#E9C766}",
    ".sg-note{opacity:.8;line-height:1.9}",
    "html[data-theme=dark] .sg-title,html[data-theme=dark] .sg-tile,html[data-theme=dark] .sg-card{color:#fff}",
    "html[data-theme=dark] .sg-tile,html[data-theme=dark] .sg-card{background:linear-gradient(150deg,rgba(255,255,255,.10),rgba(255,255,255,.04));border-color:rgba(255,255,255,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 14px 34px rgba(0,0,0,.55)}",
    "html[data-theme=dark] .sg-juz,html[data-theme=dark] .sg-btn{background:#111;color:#fff;border-color:rgba(255,255,255,.2)}",
    "html[data-theme=dark] .sg-juz.sg-on{background:#E9C766;color:#2E2106}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css;
  document.head.appendChild(st);
  function init() {
    (document.querySelector("main") || document.body).appendChild(page);
    injectTile(); route();
    window.addEventListener("hashchange", function () { setTimeout(route, 0); });
    new MutationObserver(injectTile).observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
