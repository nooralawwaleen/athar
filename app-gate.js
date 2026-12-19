/* ATHAR app gate: the app layer loads ONLY in the app (Capacitor
   native) or explicit ?app=1 preview. Website keeps its prior
   presentation untouched (owner decision 2026-12-19: app differs
   from website; website restored to pre-app design 2026-12-19).

   Separation: index.html carries NO app script tags. The iOS build
   (build-ios.yml) injects this file + characters-c.js into the
   bundled www/index.html at build time only, so the live website
   never downloads any app file. This gate then loads the app CSS
   and JS layers in dependency order. */
(function () {
  "use strict";
  var native = false;
  try {
    native = !!(window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === "function" &&
      window.Capacitor.isNativePlatform());
  } catch (e) {}
  var proto = location.protocol;
  var preview = /[?&]app=1(?:&|$)/.test(location.search);
  var appMode = native || preview || proto === "capacitor:" || proto === "ionic:";
  window.__ATHAR_APP_MODE = appMode;
  if (!appMode) return;
  document.documentElement.classList.add("athar-app");
  /* Night mode removed from the app (owner order 2026-12-19) until a
     proper solution: always light identity C. Force before
     theme-i18n.js reads the saved preference, so a saved dark
     choice or a dark system setting cannot re-enable it. The
     website keeps its own dark mode (separate storage, no gate). */
  try { localStorage.setItem("athar-theme", "light"); } catch (e) {}
  document.documentElement.setAttribute("data-theme", "light");
  document.documentElement.style.colorScheme = "light";
  try{var vm=document.querySelector('meta[name="viewport"]');
    if(vm&&vm.content.indexOf("viewport-fit")<0)vm.content+=" , viewport-fit=cover";
    var tm=document.querySelector('meta[name="theme-color"]'); if(tm)tm.content="#f2f4f7";}catch(e){}
  /* Glass amount (owner request 2026-12-19): light/medium/strong,
     medium = the approved current look. Set before CSS loads so
     the saved choice applies from the first frame, app only. */
  var glass = "medium";
  try {
    var savedGlass = localStorage.getItem("athar-glass");
    if (savedGlass === "light" || savedGlass === "strong") glass = savedGlass;
  } catch (e) {}
  document.documentElement.setAttribute("data-glass", glass);
  ["fonts.css", "home-d.css", "pages-a-faithful.css", "hub-profile-a.css",
   "liquid-glass.css", "profile-d.css", "app-native.css", "app-quality.css",
   "app-rebuild.css", "app-final-c.css"]
    .forEach(function (href) {
      var l = document.createElement("link");
      l.rel = "stylesheet"; l.href = href + "?v=24nonight";
      document.head.appendChild(l);
    });

  /* Characters C data: normally injected by the build right after
     this file (classic script, runs before deferred app.js). In
     ?app=1 preview it may be absent, so load it here too and patch
     any avatar already rendered with the fallback drawing. */
  function patchAvatars() {
    var map = window.ATHAR_CHARACTERS_C;
    if (!map) return;
    document.querySelectorAll("[data-avatar-id]").forEach(function (el) {
      var src = map[el.getAttribute("data-avatar-id")];
      if (src && !el.querySelector("img.avatar-c-img"))
        el.innerHTML = '<img class="avatar-c-img" src="' + src +
          '" alt="" draggable="false">';
    });
    document.querySelectorAll("[data-avatar]").forEach(function (btn) {
      var src = map[btn.getAttribute("data-avatar")];
      var slot = btn.querySelector(".avatar-choice-img");
      if (src && slot && !slot.querySelector("img.avatar-c-img"))
        slot.innerHTML = '<img class="avatar-c-img" src="' + src +
          '" alt="" draggable="false">';
    });
  }
  if (!window.ATHAR_CHARACTERS_C) {
    var cs = document.createElement("script");
    cs.src = "characters-c.js?v=24nonight";
    cs.onload = patchAvatars;
    document.head.appendChild(cs);
  }

  /* App JS layers, dependency order (async=false keeps sequence):
     onboarding/hub grouping first, page designs before the faithful
     pages + hub/profile layers that restyle them, glass features,
     simplified profile, native-feel controls last. */
  ["app-shell.js", "hub-onboarding.js", "page-designs-a.js", "home-d.js",
   "pages-a-faithful.js", "hub-profile-a.js", "features-glass.js",
   "improvements-glass.js", "suggestions-glass.js", "profile-d.js",
   "app-native.js", "app-quality.js", "app-rebuild.js", "app-final-c.js"].forEach(function (src) {
    var s = document.createElement("script");
    s.src = src + "?v=24nonight";
    s.async = false;
    document.head.appendChild(s);
  });
})();
