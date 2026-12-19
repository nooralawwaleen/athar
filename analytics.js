// ATHAR — privacy-respecting visit counter.
// Records at most ONE anonymous visit per browser session:
// page path (no query string), site language, and the referring
// site's origin only (never the full referring URL). No cookies,
// no fingerprinting, no personal data. Honors Do Not Track.
(function () {
  "use strict";
  try {
    try { if (localStorage.getItem("athar-analytics-optout") === "1") return; } catch (e) {}
    if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return;
    if (sessionStorage.getItem("athar-visit-counted")) return;

    var C = window.ATHAR_CONFIG || {};
    if (!C.supabaseUrl || !C.supabaseAnonKey ||
        C.supabaseAnonKey.indexOf("REPLACE_") === 0 || !window.supabase) return;

    var lang = "ar";
    try { if (localStorage.getItem("athar-lang") === "en") lang = "en"; } catch (e) {}

    var referrer = null;
    if (document.referrer) {
      try {
        var refUrl = new URL(document.referrer);
        // Same-site navigation is not a referral source.
        if (refUrl.origin !== window.location.origin) referrer = refUrl.origin;
      } catch (e) { referrer = null; }
    }

    var sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey);
    sb.from("visits").insert({
      path: (window.location.pathname || "/").slice(0, 200),
      lang: lang,
      referrer: referrer
    }).then(function (r) {
      // Mark the session counted only after a successful insert, so
      // visits start recording as soon as the SQL has been run.
      if (!r.error) {
        try { sessionStorage.setItem("athar-visit-counted", "1"); } catch (e) {}
      }
    }, function () { /* analytics must never break the site */ });
  } catch (e) { /* silent by design */ }
})();
