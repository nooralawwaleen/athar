/* ATHAR app gate: glass/app UI loads ONLY in the app (Capacitor
   native) or explicit ?app=1 preview. Website keeps its prior
   presentation untouched (owner decision 2026-12-19: app differs
   from website; website restore comes later at his word). */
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
  ["home-d.css", "pages-a-faithful.css", "hub-profile-a.css", "dark-b.css", "liquid-glass.css", "profile-d.css", "app-native.css"]
    .forEach(function (href) {
      var l = document.createElement("link");
      l.rel = "stylesheet"; l.href = href;
      document.head.appendChild(l);
    });
  /* Native-feel controls (tab stacks, edge back, sheets, no games).
     App only: the website never downloads this script. */
  var s = document.createElement("script");
  s.src = "app-native.js";
  s.defer = true;
  document.head.appendChild(s);
})();
