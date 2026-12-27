/* ATHAR service worker: network-first shell so updates always win,
   cache fallback only when offline. Bump CACHE on each release.
   Runtime caches (audio + AlQuran Cloud API) are separate and are
   NEVER wiped on activate — hifz.js offline surah downloads live in
   the same two caches ("athar-quran-audio" / "athar-quran-text"),
   so a shell update must not delete a user's downloaded surahs.
   Note: in the Capacitor app this SW may not run at all; there the
   hifz.js Cache-API download is the offline path, and it shares the
   cache names below so both layers see the same stored audio. */
var CACHE = "athar-v2026-12-27-prosperity-02";
var AUDIO_CACHE = "athar-quran-audio"; /* shared with hifz.js */
var TEXT_CACHE = "athar-quran-text";   /* shared with hifz.js */
var KEEP = [CACHE, AUDIO_CACHE, TEXT_CACHE];
var SHELL = ["prosperity.css","prosperity.js","./", "index.html", "living-access.js", "styles.css", "compass.css", "compass.js", "world.css", "world-art.js", "world.js", "civilizations.js", "civilizations.css", "village-hub.js", "identity.css", "identity.js", "card.html", "village-hub.css", "lantern.js", "lantern.css", "story-art.js", "app.js", "data.js", "claims-plus.js", "config.js",
  "prayer.js", "quran.js", "hifz.js", "ramadan.js", "sync.js", "notify.js", "theme-i18n.js", "audio-fajr.js", "mosque-sadaqah.js", "review-stats.js", "qibla-adhan.js", "search-calendar.js", "stories-plus.js", "names-duas.js", "adhkar-plus.js", "calendar-tools.js", "learn-plus.js", "content-pack.js", "books-reader.js", "audio-internal.js", "extras-search.js", "extras-settings.js", "extras-notify.js", 
  "site.webmanifest", "athar-visitor.js", "athar-visitor.css", "athar-adventures.js", "athar-adventures.css", "athar-share-events.js", "athar-share-events.css", "village-design.js", "village-design.css", "athar-tidy.js", "athar-tidy.css", "athar-panorama.webp", "village3d.js", "village-loader.js", "atlas.js", "icons.js", "noor-logo.jpg", "favicon.png", "apple-touch-icon.png"];
self.addEventListener("install", function (e) {
  /* Per-file add (not addAll): one missing/renamed shell file must
     not fail the whole install and leave the old SW in charge. */
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) {
      return c.add(u).catch(function () { /* optional shell file */ });
    }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return KEEP.indexOf(k) < 0; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* ---- cross-origin Qur'an audio (cdn.islamic.network) ----
   Cache-first in AUDIO_CACHE, keyed by URL without any Range header
   (same key hifz.js uses). The CDN sends no CORS header (verified
   2026-12-19), so a stored response is usually opaque: its body
   cannot be read or sliced. Range handling therefore is:
   - readable cached body  -> slice it, answer a correct 206;
   - opaque cached body    -> try the network Range request (real
     206 from the CDN), fall back to the cached full body offline;
   - cache miss + Range    -> stream the network 206 now and fill
     the cache with the full file in the background;
   - cache miss, no Range  -> fetch full 200, store, return it.
   A 206 is never stored; only full 200/opaque bodies are cached. */
function isAudio(url) {
  return url.hostname === "cdn.islamic.network" &&
    url.pathname.indexOf("/quran/audio/") === 0;
}
function fetchFullAudio(url) {
  /* CORS first (readable body, sliceable) in case the CDN ever
     enables it; today it rejects, so fall back to no-cors opaque. */
  return fetch(url, { mode: "cors" }).then(function (res) {
    if (!res || !res.ok) throw new Error("audio " + (res && res.status));
    return res;
  }).catch(function () {
    return fetch(url, { mode: "no-cors" });
  });
}
function storeAudio(cache, url, res) {
  if (res && (res.status === 200 || res.type === "opaque"))
    return cache.put(url, res.clone()).catch(function () {});
  return Promise.resolve();
}
/* Build a 206 from a readable full body. Resolves null when the
   body cannot be read (opaque) so the caller can fall back. */
function rangeFromFull(res, range) {
  if (!res || res.type === "opaque" || res.status !== 200)
    return Promise.resolve(null);
  return res.clone().arrayBuffer().then(function (buf) {
    var len = buf.byteLength;
    var m = /^bytes=(\d*)-(\d*)$/.exec(String(range || "").trim());
    if (!m || (m[1] === "" && m[2] === "")) return null;
    var start, end;
    if (m[1] === "") { /* suffix range: last N bytes */
      var n = parseInt(m[2], 10);
      if (!n) return null;
      start = Math.max(0, len - n); end = len - 1;
    } else {
      start = parseInt(m[1], 10);
      end = m[2] === "" ? len - 1 : Math.min(parseInt(m[2], 10), len - 1);
    }
    if (start >= len) {
      return new Response(null, { status: 416, headers: {
        "Content-Range": "bytes */" + len, "Accept-Ranges": "bytes" } });
    }
    if (end < start) return null;
    return new Response(buf.slice(start, end + 1), { status: 206, headers: {
      "Content-Type": res.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": "bytes " + start + "-" + end + "/" + len,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes" } });
  }).catch(function () { return null; });
}
function handleAudio(e, url) {
  var range = e.request.headers.get("range");
  var key = url.href;
  e.respondWith(caches.open(AUDIO_CACHE).then(function (cache) {
    return cache.match(key).then(function (hit) {
      if (hit && !range) return hit;
      if (hit && range) {
        return rangeFromFull(hit, range).then(function (partial) {
          if (partial) return partial;
          /* Opaque body cannot be sliced: real 206 from network,
             cached full body as the offline fallback. */
          return fetch(e.request).catch(function () { return hit; });
        });
      }
      if (range) {
        /* Stream this Range from the network; cache the full file
           behind it so the next play/seek is served locally. */
        e.waitUntil(fetchFullAudio(key).then(function (full) {
          return storeAudio(cache, key, full);
        }).catch(function () {}));
        return fetch(e.request);
      }
      return fetchFullAudio(key).then(function (res) {
        e.waitUntil(storeAudio(cache, key, res));
        return res;
      });
    });
  }));
}

/* ---- AlQuran Cloud API GETs: stale-while-revalidate ----
   Shares TEXT_CACHE with hifz.js cachedJson(). Cached JSON is
   returned immediately; the network copy refreshes the cache for
   the next read. Only successful (ok) responses are stored. */
function handleApi(e, url) {
  var key = url.href;
  e.respondWith(caches.open(TEXT_CACHE).then(function (cache) {
    return cache.match(key).then(function (hit) {
      var net = fetch(e.request).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          e.waitUntil(cache.put(key, copy).catch(function () {}));
        }
        return res;
      });
      if (hit) {
        e.waitUntil(net.catch(function () {}));
        return hit;
      }
      return net;
    });
  }));
}

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if (isAudio(url)) { handleAudio(e, url); return; }
  if (url.hostname === "api.alquran.cloud" || (url.hostname === "cdn.jsdelivr.net" && url.pathname.indexOf("/gh/fawazahmed0/hadith-api") === 0)) { handleApi(e, url); return; }
  if (url.origin !== self.location.origin) return;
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
