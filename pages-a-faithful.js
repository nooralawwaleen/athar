/* ATHAR — Pages A faithful (2026-12-19), enhancement layer only.
   Prayer A: greeting/city header, big gold→navy countdown ring, 3 mini
   cards, white rows (navy active + gold pill), qibla card link.
   Quran A: cream mushaf page, ornate surah band, flowing Uthmani text,
   gold ayah medallions, sticky audio/font/page controls.
   No routes, data or handlers changed: existing nodes are moved/restyled,
   countdown + prayer times are mirrored from prayer.js DOM, audio/tafsir/
   translation controls stay the original hifz.js/quran.js elements
   (tafsir/translation optional, off by default — prefs untouched).
   Load after prayer.js, quran.js, hifz.js (and page-designs-a.js). */
(function () {
  "use strict";
  if (!window.__ATHAR_APP_MODE) return; /* app-only UI: website untouched */

  if (window.__atharPagesAFaithful) return;
  window.__atharPagesAFaithful = true;

  function ar() {
    try { return localStorage.getItem("athar-lang") !== "en"; }
    catch (e) { return document.documentElement.lang !== "en"; }
  }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function parseClock(txt) {
    var m = String(txt || "").match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    var h = +m[1], min = +m[2];
    if (/م|PM/i.test(txt) && h < 12) h += 12;
    if (/ص|AM/i.test(txt) && h === 12) h = 0;
    return h * 60 + min;
  }
  function parseCountdown(txt) {
    var m = String(txt || "").match(/(\d+):(\d{2}):(\d{2})/);
    if (!m) return null;
    return (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]);
  }
  function fmtHMS(sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return p(h) + ":" + p(m) + ":" + p(s);
  }
  var ICONS = {
    pin: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 21s-6.5-5.4-6.5-10.4A6.5 6.5 0 0 1 12 4a6.5 6.5 0 0 1 6.5 6.6C18.5 15.6 12 21 12 21Z"/><circle cx="12" cy="10.6" r="2.3"/></svg>',
    sun: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/></svg>',
    moon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13.6A8.4 8.4 0 1 1 10.4 4a6.8 6.8 0 0 0 9.6 9.6Z"/></svg>',
    cal: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    compass: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" fill="currentColor" stroke="none" opacity=".85"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
    dawn: '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 19a7 7 0 0 1 14 0"/><path d="M2.5 19h19M12 5.5V3M5.6 8.2 4 6.6M18.4 8.2 20 6.6M12 9.5V12M9.8 10.7 12 8.5l2.2 2.2"/></svg>',
    sunrise: '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5.5 17a6.5 6.5 0 0 1 13 0"/><path d="M2.5 17h19M4 21h16M12 4v4M9.8 6.2 12 4l2.2 2.2M5 9.5 3.8 8.3M19 9.5l1.2-1.2"/></svg>',
    sunset: '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5.5 17a6.5 6.5 0 0 1 13 0"/><path d="M2.5 17h19M4 21h16M12 4v4M9.8 5.8 12 8l2.2-2.2"/></svg>',
    cloudSun: '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="8" cy="8" r="3.2"/><path d="M8 2.2v1.6M2.2 8h1.6M4 4l1.1 1.1M12 4l-1.1 1.1"/><path d="M10 20.5h8.2a3.6 3.6 0 0 0 .6-7.1A5.2 5.2 0 0 0 8.9 15 3.4 3.4 0 0 0 10 20.5Z"/></svg>',
    mosque: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v2.2M5 21v-6.5C5 11 8.2 9.6 12 6.4c3.8 3.2 7 4.6 7 8.1V21"/><path d="M3 21h18M10 21v-3.4a2 2 0 0 1 4 0V21M2.5 21v-9M21.5 21v-9"/></svg>',
    star: '<svg class="paf-star" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8 14.2 9.8 21.2 12 14.2 14.2 12 21.2 9.8 14.2 2.8 12 9.8 9.8Z"/></svg>'
  };
  var ROW_ICONS = ["dawn", "sunrise", "sun", "cloudSun", "mosque", "moon"];

  /* ================= Prayer A ================= */
  function enhancePrayer() {
    var wrap = document.querySelector(".pt-wrap");
    if (!wrap || wrap.getAttribute("data-paf") === "1") return;
    var hero = wrap.querySelector(".pt-hero");
    var list = wrap.querySelector(".pt-list");
    if (!hero || !list) return;
    var isAr = ar();
    wrap.setAttribute("data-paf", "1");
    wrap.classList.add("paf-prayer");
    var section = wrap.closest ? wrap.closest("[data-page]") : null;
    if (section) section.classList.add("paf-on");

    /* header: greeting + existing dates | city pill (opens settings) */
    var h2 = wrap.querySelector("h2"), sub = wrap.querySelector(".sub");
    if (h2) h2.classList.add("paf-sr");
    if (sub) sub.classList.add("paf-sr");
    var head = el("div", "paf-p-head");
    var headMain = el("div", "paf-p-head-main");
    headMain.appendChild(el("p", "paf-p-greet",
      isAr ? "السلام عليكم" : "Assalamu alaikum"));
    var dates = wrap.querySelector(".pt-dates");
    if (dates) headMain.appendChild(dates);
    head.appendChild(headMain);
    var cityBtn = el("button", "paf-city");
    cityBtn.type = "button";
    cityBtn.setAttribute("aria-label", isAr ? "الموقع والإعدادات" : "Location & settings");
    cityBtn.innerHTML = ICONS.pin;
    var place = wrap.querySelector(".pt-place");
    if (place) cityBtn.appendChild(place);
    cityBtn.appendChild(el("span", "paf-chev", "▾"));
    cityBtn.addEventListener("click", function () { openPrayerSettings(wrap); });
    head.appendChild(cityBtn);
    wrap.insertBefore(head, hero);

    /* ring: label + name + mirrored countdown inside, pill under */
    var label = hero.querySelector(".pt-next-label");
    var name = hero.querySelector(".pt-next-name");
    var nextTime = hero.querySelector(".pt-next-time");
    var count = hero.querySelector("#pt-count, .pt-count");
    var R = 96, C = 2 * Math.PI * R;
    var ring = el("div", "paf-ring");
    ring.innerHTML =
      '<svg class="paf-ring-svg" viewBox="0 0 220 220" aria-hidden="true">' +
      '<defs><linearGradient id="pafRingGrad" gradientUnits="userSpaceOnUse" x1="206" y1="110" x2="14" y2="110">' +
      '<stop offset="0" stop-color="#E9C766"/><stop offset=".55" stop-color="#C19A3D"/>' +
      '<stop offset="1" stop-color="#14264C"/></linearGradient></defs>' +
      '<circle class="paf-track" cx="110" cy="110" r="' + R + '"/>' +
      '<circle class="paf-arc" cx="110" cy="110" r="' + R + '" ' +
      'stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '"/>' +
      '<circle class="paf-dot" r="6" cx="206" cy="110"/></svg>';
    var ringIn = el("div", "paf-ring-in");
    if (label) ringIn.appendChild(label);
    if (name) ringIn.appendChild(name);
    var bigCount = el("div", "paf-count", "00:00:00");
    bigCount.setAttribute("role", "timer");
    ringIn.appendChild(bigCount);
    ringIn.appendChild(el("div", "paf-count-units",
      "<span>" + (isAr ? "ساعة" : "hours") + "</span><span>" +
      (isAr ? "دقيقة" : "minutes") + "</span><span>" +
      (isAr ? "ثانية" : "seconds") + "</span>"));
    ring.appendChild(ringIn);
    hero.appendChild(ring);
    if (count) {
      /* unwrap page-designs-a ring if it ran first; keep the ticking node */
      var pdaRing = count.closest ? count.closest(".pda-ring") : null;
      if (pdaRing && pdaRing.parentNode) {
        pdaRing.parentNode.insertBefore(count, pdaRing);
        pdaRing.remove();
      }
      count.classList.add("paf-sr"); /* prayer.js keeps ticking it */
    }
    var pill = el("div", "paf-hero-pill");
    pill.appendChild(el("span", null, isAr ? "موعد الأذان" : "Adhan at"));
    if (nextTime) pill.appendChild(nextTime);
    pill.appendChild(el("span", null, "•"));
    pill.appendChild(el("span", null, isAr ? "بعد" : "in"));
    pill.appendChild(el("span", "paf-pill-count", "00:00:00"));
    hero.appendChild(pill);

    /* rows: icon + status; collect facts for mini cards */
    var rows = Array.prototype.slice.call(list.querySelectorAll(".pt-row"));
    var facts = rows.map(function (row, i) {
      var nm = row.querySelector(".pt-name");
      var tm = row.querySelector(".pt-time");
      var icon = el("span", "paf-row-ic", ICONS[ROW_ICONS[i]] || ICONS.sun);
      icon.setAttribute("aria-hidden", "true");
      row.insertBefore(icon, row.firstChild);
      var status = el("span", "paf-row-status");
      row.appendChild(status);
      return {
        row: row, status: status, index: i,
        name: nm ? nm.childNodes[0].textContent.trim() : "",
        time: tm ? tm.textContent.trim() : "",
        minutes: tm ? parseClock(tm.textContent) : null,
        passed: row.classList.contains("pt-passed"),
        isNext: row.classList.contains("pt-is-next")
      };
    });
    wrap._pafFacts = facts;

    /* 3 mini cards: current prayer · adhan time · hijri date */
    var current = null;
    facts.forEach(function (f) {
      if (f.passed && f.index !== 1) current = f; /* skip sunrise */
    });
    var nextFact = null;
    facts.forEach(function (f) { if (f.isNext) nextFact = f; });
    var hijriEl = wrap.querySelector(".pt-hijri");
    var hijriShort = hijriEl ? hijriEl.textContent.replace(/^[^،,]+[،,]\s*/, "") : "—";
    var mini = el("div", "paf-mini");
    mini.innerHTML =
      '<div class="paf-mini-card">' + ICONS.sun + "<small>" +
        (isAr ? "الصلاة الحالية" : "Current prayer") + "</small><strong>" +
        (current ? current.name + ' <span class="paf-ltr">' + current.time + "</span>" : "—") +
        "</strong></div>" +
      '<div class="paf-mini-card">' + ICONS.moon + "<small>" +
        (isAr ? "موعد الأذان" : "Next adhan") + "</small><strong>" +
        (nextFact ? nextFact.name + ' <span class="paf-ltr">' + nextFact.time + "</span>"
                  : (nextTime ? '<span class="paf-ltr">' + nextTime.textContent.trim() + "</span>" : "—")) +
        "</strong></div>" +
      '<div class="paf-mini-card">' + ICONS.cal + "<small>" +
        (isAr ? "التاريخ الهجري" : "Hijri date") + "</small><strong>" +
        hijriShort + "</strong></div>";
    list.parentNode.insertBefore(mini, list);

    /* list header */
    var listHead = el("div", "paf-list-head");
    listHead.appendChild(el("h3", null, isAr ? "مواقيت اليوم" : "Today's times"));
    var showAll = el("button", "paf-show-all",
      (isAr ? "عرض الكل" : "Show all") + " ‹");
    showAll.type = "button";
    showAll.title = isAr ? "الموقع وطريقة الحساب والتنبيه" : "Location, method & reminder";
    showAll.addEventListener("click", function () { openPrayerSettings(wrap); });
    listHead.appendChild(showAll);
    list.parentNode.insertBefore(listHead, list);

    /* qibla card link (existing #/qibla page) */
    var qibla = el("a", "paf-qibla");
    qibla.href = "#/qibla";
    qibla.innerHTML = '<span class="paf-qibla-ic">' + ICONS.compass + "</span>" +
      "<span><strong>" + (isAr ? "اتجاه القبلة" : "Qibla direction") + "</strong>" +
      "<small>" + (isAr ? "البوصلة الحية وصوت الأذان" : "Live compass & adhan") +
      '</small></span><span class="paf-qibla-go">' +
      (isAr ? "عرض البوصلة ‹" : "Open compass ›") + "</span>";
    list.parentNode.insertBefore(qibla, list.nextSibling);

    tickPrayer(wrap);
  }
  function openPrayerSettings(wrap) {
    var d = wrap.querySelector("#pt-settings");
    if (d) {
      d.open = true;
      d.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }
  /* Mirror prayer.js countdown into ring/pill/row statuses (1s). */
  function tickPrayer(wrap) {
    wrap = wrap || document.querySelector(".pt-wrap.paf-prayer");
    if (!wrap) return;
    var count = wrap.querySelector("#pt-count, .pt-count");
    var remain = count ? parseCountdown(count.textContent) : null;
    if (remain == null) return;
    var isAr = ar(), txt = fmtHMS(remain);
    var big = wrap.querySelector(".paf-count");
    if (big && big.textContent !== txt) big.textContent = txt;
    var pillCount = wrap.querySelector(".paf-pill-count");
    if (pillCount && pillCount.textContent !== txt) pillCount.textContent = txt;

    var facts = wrap._pafFacts || [];
    var nextFact = null, prevFact = null;
    facts.forEach(function (f) { if (f.isNext) nextFact = f; });
    var nextMin, spanMin;
    if (nextFact && nextFact.minutes != null) {
      nextMin = nextFact.minutes;
      facts.forEach(function (f) {
        if (f.minutes != null && f.minutes < nextMin &&
            (!prevFact || f.minutes > prevFact.minutes)) prevFact = f;
      });
      spanMin = prevFact ? nextMin - prevFact.minutes : 360;
    } else if (facts.length && facts[0].minutes != null) {
      /* next is tomorrow's Fajr */
      nextMin = facts[0].minutes + 1440;
      var isha = facts[facts.length - 1];
      spanMin = isha.minutes != null ? nextMin - isha.minutes : 600;
    }
    var arc = wrap.querySelector(".paf-arc");
    var dot = wrap.querySelector(".paf-dot");
    if (arc && spanMin > 0) {
      var pct = Math.max(0, Math.min(1, 1 - (remain / 60) / spanMin));
      var C = 2 * Math.PI * 96;
      arc.setAttribute("stroke-dashoffset", (C * (1 - pct)).toFixed(1));
      if (dot) {
        var a = pct * 2 * Math.PI;
        dot.setAttribute("cx", (110 + 96 * Math.cos(a)).toFixed(1));
        dot.setAttribute("cy", (110 + 96 * Math.sin(a)).toFixed(1));
      }
    }
    facts.forEach(function (f) {
      var html;
      if (f.isNext) {
        html = '<span class="paf-next-pill">' + (isAr ? "الآن • بعد" : "Next • in") +
          ' <span class="paf-ltr">' + txt + "</span></span>";
      } else if (f.passed) {
        html = (isAr ? "انتهت" : "Done") + " ✓";
      } else if (f.minutes != null && nextMin != null) {
        var diff = (f.minutes - (nextMin % 1440) + 1440) % 1440;
        html = (isAr ? "بعد" : "in") + ' <span class="paf-ltr">' +
          fmtHMS(remain + diff * 60) + "</span>";
      } else html = "";
      if (f.status.innerHTML !== html) f.status.innerHTML = html;
    });
  }

  /* ================= Quran A ================= */
  function enhanceQuran() {
    var wrap = document.querySelector(".qr-wrap");
    if (!wrap) return;
    var head = wrap.querySelector(".qr-reader-head");
    var ayahs = wrap.querySelectorAll(".qr-ayah");
    if (!head || !ayahs.length) {
      wrap.classList.remove("paf-quran");
      var sec0 = wrap.closest ? wrap.closest("[data-page]") : null;
      if (sec0) sec0.classList.remove("paf-on");
      return;
    }
    var isAr = ar();
    wrap.classList.add("paf-quran");
    var section = wrap.closest ? wrap.closest("[data-page]") : null;
    if (section) section.classList.add("paf-on");

    if (!wrap.querySelector(".paf-page")) {
      /* top bar: existing back link · أثر brand · wird pill */
      var toolbar = wrap.querySelector(".qr-toolbar");
      var top = el("div", "paf-q-top");
      var brand = el("div", "paf-q-brand",
        ICONS.star + "<strong>أَثَر</strong>");
      top.appendChild(brand);
      if (toolbar) {
        var back = toolbar.querySelector(".qr-btn");
        if (back) {
          back.setAttribute("aria-label", back.textContent.trim());
          top.insertBefore(back, brand);
        }
        var pill = toolbar.querySelector(".qr-wird-pill");
        if (pill) top.appendChild(pill);
        /* font buttons move to the sticky bar (same nodes/handlers) */
        var fontBtns = toolbar.querySelectorAll(".qr-font-btn");
        wrap._pafFontBtns = Array.prototype.slice.call(fontBtns);
        var spacer = toolbar.querySelector(".qr-spacer");
        if (spacer) spacer.remove();
        toolbar.remove();
      }
      wrap.insertBefore(top, wrap.firstChild);
      var hint = wrap.querySelector(".qr-hint");
      if (hint && hint.parentNode !== wrap) wrap.insertBefore(hint, top.nextSibling);
      if (hint && isAr && hint.textContent.indexOf("خيارات") < 0) {
        hint.textContent += " المس الآية لخيارات الاستماع والتفسير والترجمة.";
      }

      /* mushaf page frame around head + flowing ayahs */
      var page = el("div", "paf-page");
      head.parentNode.insertBefore(page, head);

      /* meta line above the ornate band */
      var metaLine = el("p", "paf-surah-meta");
      var en = head.querySelector(".qr-en"), meta = head.querySelector(".qr-meta");
      if (en) metaLine.appendChild(en);
      if (en && meta) metaLine.appendChild(document.createTextNode(" • "));
      if (meta) metaLine.appendChild(meta);
      page.appendChild(metaLine);

      /* ornate band around the surah name */
      var h3 = head.querySelector("h3");
      var band = el("div", "paf-band");
      band.appendChild(el("span", "paf-band-side"));
      var mid = el("span", "paf-band-mid");
      if (h3) mid.appendChild(h3);
      band.appendChild(mid);
      band.appendChild(el("span", "paf-band-side"));
      head.appendChild(band);
      head.appendChild(el("div", "paf-band-rule", "<i></i>"));
      page.appendChild(head);

      var flow = el("div", "paf-flow");
      page.appendChild(flow);
      /* move ayahs + juz separators into the flow (order preserved);
         stop at reader foot / attribution */
      var node = page.nextSibling, guard = 0;
      while (node && guard++ < 7000) {
        var next = node.nextSibling;
        if (node.nodeType === 1 &&
            (node.classList.contains("qr-ayah") ||
             node.classList.contains("qr-surah-sep"))) {
          flow.appendChild(node);
        } else if (node.nodeType === 1 &&
                   (node.classList.contains("qr-reader-foot") ||
                    node.classList.contains("qr-attrib"))) {
          break;
        }
        node = next;
      }
      /* full-page C: mushaf page number centred at page foot */
      var firstPg = ayahs[0] && ayahs[0].getAttribute("data-page");
      if (firstPg) {
        var pgNum = el("p", "paf-page-num", firstPg);
        pgNum.setAttribute("aria-label",
          (isAr ? "صفحة " : "Page ") + firstPg);
        page.appendChild(pgNum);
      }
      var topFoot = wrap.querySelector(".qr-reader-foot");
      if (topFoot && page.compareDocumentPosition(topFoot) &
          Node.DOCUMENT_POSITION_PRECEDING) topFoot.style.display = "none";
      buildQuranBar(wrap, ayahs);
    }

    var firstAyah = wrap.querySelector('.qr-ayah[data-s="1"][data-a="1"]');
    if (firstAyah) firstAyah.classList.add("paf-bismillah");
    /* ayah medallions + keyboard access (textContent unchanged) */
    wrap.querySelectorAll(".qr-ayah").forEach(function (a) {
      if (!a.hasAttribute("tabindex")) a.setAttribute("tabindex", "0");
      var mark = a.querySelector(".qr-ayah-mark");
      if (mark && !mark.querySelector(".paf-paren")) {
        var t = mark.textContent;
        var m = t.match(/^(﴿)(.+)(﴾)$/);
        if (m) {
          mark.innerHTML = '<span class="paf-paren">' + m[1] + "</span>" +
            m[2] + '<span class="paf-paren">' + m[3] + "</span>";
        }
      }
    });

    /* hifz panel: collapse under the page, every control preserved */
    var panel = document.getElementById("hfReader");
    if (panel && !panel.closest(".paf-hifz-details")) {
      var details = el("details", "paf-hifz-details");
      var summary = el("summary", null,
        isAr ? "الحفظ والتلاوة — الصوت والتفسير والترجمة"
             : "Memorisation & recitation — audio, tafsir, translation");
      details.appendChild(summary);
      var pageEl = wrap.querySelector(".paf-page");
      if (pageEl) pageEl.parentNode.insertBefore(details, pageEl.nextSibling);
      else wrap.appendChild(details);
      details.appendChild(panel);
      wrap._pafHifzDetails = details;
    }
  }

  function buildQuranBar(wrap, ayahs) {
    if (wrap.querySelector(".paf-q-bar")) return;
    var isAr = ar();
    var bar = el("div", "paf-q-bar");
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", isAr ? "أدوات القراءة" : "Reader tools");

    var play = el("button", "paf-q-play", "▶");
    play.type = "button";
    play.setAttribute("aria-label", isAr ? "تلاوة السورة كاملة" : "Play whole surah");
    play.title = play.getAttribute("aria-label");
    play.addEventListener("click", function () {
      var target = document.querySelector('[data-hf="play-all"]');
      if (target) target.click();
    });
    bar.appendChild(play);

    var fontBtns = wrap._pafFontBtns || [];
    fontBtns.forEach(function (b) {
      b.classList.remove("qr-btn");
      b.textContent = b.getAttribute("data-action") === "font-inc" ? "A+" : "A−";
      bar.appendChild(b);
    });

    var first = ayahs[0], last = ayahs[ayahs.length - 1];
    var p1 = first && first.getAttribute("data-page");
    var p2 = last && last.getAttribute("data-page");
    var pagePill = el("span", "paf-q-page",
      (isAr ? "صفحة " : "Page ") + (p1 || "—") +
      (p2 && p2 !== p1 ? "–" + p2 : "") + (isAr ? " من ٦٠٤" : " of 604"));
    bar.appendChild(pagePill);

    var tools = el("button", null, "⚙");
    tools.type = "button";
    tools.setAttribute("aria-label",
      isAr ? "الحفظ والتلاوة والتفسير" : "Memorisation, audio & tafsir");
    tools.title = tools.getAttribute("aria-label");
    tools.addEventListener("click", function () {
      var d = wrap.querySelector(".paf-hifz-details");
      if (d) {
        d.open = !d.open;
        if (d.open) d.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
    bar.appendChild(tools);

    var feet = wrap.querySelectorAll(".qr-reader-foot");
    var foot = feet.length ? feet[feet.length - 1] : null;
    if (foot) foot.parentNode.insertBefore(bar, foot);
    else wrap.appendChild(bar);
  }

  /* Tap/focus an ayah = open its options row (audio/tafsir/bookmark).
     Existing quran.js/hifz.js click handlers still run untouched. */
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t.closest) return;
    var ayah = t.closest(".qr-wrap.paf-quran .qr-ayah");
    if (!ayah) return;
    if (t.closest(".qr-ayah-meta, .hf-extra")) return;
    var wasOpen = ayah.classList.contains("paf-open");
    ayah.closest(".qr-wrap").querySelectorAll(".qr-ayah.paf-open")
      .forEach(function (x) {
        x.classList.remove("paf-open");
      });
    if (!wasOpen) {
      ayah.classList.add("paf-open");
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var t = e.target;
    if (!t.classList || !t.classList.contains("qr-ayah")) return;
    if (!t.closest || !t.closest(".qr-wrap.paf-quran")) return;
    e.preventDefault();
    t.click();
  });

  function run() {
    /* page-designs-a may re-wrap the countdown after us: unwrap again */
    var stray = document.querySelector(".pt-wrap.paf-prayer .pda-ring");
    if (stray && stray.parentNode) {
      var c = stray.querySelector("#pt-count, .pt-count");
      if (c) { c.classList.add("paf-sr"); stray.parentNode.insertBefore(c, stray); }
      stray.remove();
    }
    enhancePrayer(); enhanceQuran();
  }
  var queued = false;
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    setTimeout(function () { queued = false; run(); }, 100);
  }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(function () { tickPrayer(); }, 1000);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else run();
})();
