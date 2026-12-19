/* ATHAR service worker: network-first shell so updates always win,
   cache fallback only when offline. Bump CACHE on each release. */
var CACHE = "athar-v2026-12-19-big";
var SHELL = ["./", "index.html", "styles.css", "app.js", "data.js", "config.js",
  "prayer.js", "quran.js", "hifz.js", "ramadan.js", "sync.js", "notify.js", "app-shell.js", "theme-i18n.js", "audio-fajr.js", "mosque-sadaqah.js", "review-stats.js", "qibla-adhan.js", "search-calendar.js", "stories-plus.js", "names-duas.js", "adhkar-plus.js", "calendar-tools.js", "learn-plus.js",
  "site.webmanifest", "village3d.js", "atlas.js", "icons.js", "noor-logo.jpg", "favicon.png", "apple-touch-icon.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
    .then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  // Open-world game (~1.7MB): stale-while-revalidate so repeat entry
  // is instant, updates land in the background for the next visit.
  if (/\/open-world\.html$/.test(url.pathname)) {
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match("open-world.html").then(function (hit) {
        var net = fetch(e.request).then(function (res) {
          if (res && res.ok) c.put("open-world.html", res.clone());
          return res;
        }).catch(function () { return hit; });
        return hit || net;
      });
    }));
    return;
  }
  e.respondWith(fetch(e.request).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    }
    return res;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      return hit || caches.match("index.html");
    });
  }));
});

self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "أَثَر | ATHAR", {
    body: d.body || "فائدة اليوم وضيف القرية بانتظارك 🌙",
    icon: "noor-logo.jpg", badge: "favicon.png",
    data: { url: d.url || "./#/village" }
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) if ("focus" in cs[i]) { cs[i].navigate(url); return cs[i].focus(); }
    return clients.openWindow(url);
  }));
});
