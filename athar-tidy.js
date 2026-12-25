/* ATHAR tidy layer 2026-12-25 — simplify pages, keep every feature.
   Only moves existing nodes into folds / adds a back bar; no data,
   houses, progress or handlers are touched (moved nodes keep listeners).
   Removing this file + athar-tidy.css and their index/sw lines restores
   the previous layout exactly. */
(function () {
  "use strict";
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function en() { return document.documentElement.lang === "en"; }
  function t(ar, e) { return en() ? e : ar; }

  /* Consistent back bar: every subpage returns to its hub in one tap. */
  var PARENT = {
    investigations: ["learn", "→ تعلّم", "← Learn"],
    library: ["learn", "→ تعلّم", "← Learn"],
    atlas: ["learn", "→ تعلّم", "← Learn"],
    path: ["learn", "→ تعلّم", "← Learn"],
    verify: ["learn", "→ تعلّم", "← Learn"],
    games: ["play", "→ العب", "← Play"],
    leaders: ["play", "→ العب", "← Play"],
    adhkar: ["worship", "→ عبادة", "← Worship"],
    reel: ["home", "→ الرئيسية", "← Home"]
  };
  function addBackBars() {
    Object.keys(PARENT).forEach(function (page) {
      var sec = document.getElementById(page);
      if (!sec || sec.querySelector(":scope > .at-back")) return;
      var a = document.createElement("a");
      a.className = "at-back";
      a.href = "#/" + PARENT[page][0];
      a.setAttribute("data-at-ar", PARENT[page][1]);
      a.setAttribute("data-at-en", PARENT[page][2]);
      a.textContent = t(PARENT[page][1], PARENT[page][2]);
      sec.insertBefore(a, sec.firstChild);
    });
    /* Adventures / my-house overlay gets the same back affordance. */
    var wrap = $(".aa-overlay .aa-wrap");
    if (wrap && !wrap.querySelector(":scope > .at-back")) {
      var b = document.createElement("a");
      b.className = "at-back at-back-aa";
      b.href = "#/village";
      b.setAttribute("data-at-ar", "→ قرية أَثَر");
      b.setAttribute("data-at-en", "← Athar Village");
      b.textContent = t("→ قرية أَثَر", "← Athar Village");
      wrap.insertBefore(b, wrap.firstChild);
    }
  }
  function refreshLang() {
    $$(".at-back").forEach(function (a) {
      a.textContent = t(a.getAttribute("data-at-ar"), a.getAttribute("data-at-en"));
    });
    $$(".at-fold > summary .at-fold-label").forEach(function (s) {
      s.textContent = t(s.getAttribute("data-at-ar"), s.getAttribute("data-at-en"));
    });
  }

  /* Fold a set of existing nodes under one summary, in place. */
  function fold(nodes, ar, e, before) {
    nodes = nodes.filter(Boolean);
    if (!nodes.length || nodes[0].closest(".at-fold")) return null;
    var d = document.createElement("details");
    d.className = "card at-fold";
    var s = document.createElement("summary");
    var label = document.createElement("span");
    label.className = "at-fold-label";
    label.setAttribute("data-at-ar", ar);
    label.setAttribute("data-at-en", e);
    label.textContent = t(ar, e);
    s.appendChild(label);
    var body = document.createElement("div");
    body.className = "at-fold-body";
    d.appendChild(s); d.appendChild(body);
    var anchor = before || nodes[0];
    anchor.parentNode.insertBefore(d, anchor);
    nodes.forEach(function (n) { body.appendChild(n); });
    return d;
  }

  function tidy() {
    document.body.classList.add("at-on");
    addBackBars();

    /* Library: three notice boxes -> one fold, search rises to the top;
       articles fold below the books. */
    fold($$("#library .lib-notice"), "ℹ️ ملاحظات وروابط مفيدة", "ℹ️ Notes & useful links");
    var artH = $("#library .articles-h"), artGrid = $("#articleGrid");
    if (artH && artGrid) fold([artH, artGrid], "📝 مقالات قصيرة", "📝 Short articles");

    /* Games: village entry card folds; the game itself is the page. */
    fold([$("#games .village-entry")], "🏜️ قرية أَثَر — بيتك هناك", "🏜️ Athar Village — your house");

    /* Village: claim stays primary; open-world + 8 accordions fold into
       one «المزيد عن القرية» so the page is head -> map -> build -> more. */
    var village = $("#village");
    if (village) {
      var claim = $("#villageClaimAcc");
      var rest = $$("#village > .open-world-card, #village > details.village-acc")
        .filter(function (n) { return n !== claim; });
      if (rest.length) {
        fold(rest, "🧭 المزيد عن القرية", "🧭 More about the village", rest[0]);
      }
    }
    refreshLang();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", tidy);
  } else { tidy(); }
  /* Overlay pages are built lazily; re-check on route change. */
  window.addEventListener("hashchange", function () { setTimeout(addBackBars, 60); });
  var langBtn = document.getElementById("langBtn");
  if (langBtn) langBtn.addEventListener("click", function () { setTimeout(refreshLang, 80); });
})();
