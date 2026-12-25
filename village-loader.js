/* Lazy village3d.js loader (extracted from hub-onboarding.js so the
   restored website loads the village without app onboarding UI). */
(function () {
  var villagePromise = null;
  function loadVillage() {
    if (window.AtharVillage3D) return Promise.resolve(window.AtharVillage3D);
    if (villagePromise) return villagePromise;
    villagePromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = window.ATHAR_VILLAGE_SRC || "village3d.js";
      s.async = true;
      s.onload = function () {
        if (window.AtharVillage3D) resolve(window.AtharVillage3D);
        else { villagePromise = null; reject(new Error("village3d.js loaded without AtharVillage3D")); }
      };
      s.onerror = function () {
        villagePromise = null;
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(new Error("failed to load " + s.src));
      };
      document.head.appendChild(s);
    });
    return villagePromise;
  }
  window.ATHAR_LAZY_VILLAGE = loadVillage;
  ["pointerover", "focusin", "touchstart"].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#/village"]') : null;
      if (a && localStorage.getItem("athar-map-mode") !== "2d") loadVillage().catch(function () {});
    }, { passive: true, capture: true });
  });
})();
