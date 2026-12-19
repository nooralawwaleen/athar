/* ATHAR — content-pack.js: offline content packs (حزم المحتوى)
   Self-contained module, like the others: injects its own styles
   (cp- prefix, design D: white / navy #14264C / gold), one page
   data-page="packs" routed by #/packs, and one tile into
   #learn .hub-tiles (a plain anchor, so hub grouping can move it).
   Integration: ONE line after app.js in index.html:
     <script src="content-pack.js"></script>

   Decision (Saidmuhsin, 2026-12-19): everything lives INSIDE the
   app; an external source is only an optional side button per pack.
   Open-licensed + public-domain classical content only; anything
   needing permission is deferred and NOT included here.

   Packs (verified live 2026-12-19: HTTP 200 + CORS "*" on HEAD for
   every URL below; structure sampled on surah 1 / nawawi / qudsi):
   - Quran full Uthmani text:
       GET https://api.alquran.cloud/v1/quran/quran-uthmani
     Attribution: AlQuran Cloud / Tanzil — text stored verbatim,
     credit shown in the UI and kept in the stored payload.
   - Per-surah Quran pack:
       GET https://api.alquran.cloud/v1/surah/N/quran-uthmani
   - Hadith full collections (classical Arabic, public domain;
     repo fawazahmed0/hadith-api is Unlicense; grades[] preserved
     exactly as sourced — some collections carry no grades in the
     source, and none are added locally):
       https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-{nawawi,bukhari,muslim,abudawud,tirmidhi,nasai,ibnmajah,malik,qudsi}.json

   Storage: IndexedDB (db "athar-content-packs", stores "data" +
   "meta") so multi-MB packs never touch localStorage quotas.
   Fallback when IndexedDB is unavailable/fails: Cache API for the
   payload + localStorage for metadata only. If neither works the
   download fails honestly in the UI — nothing is faked.

   Public API (all return promises, read from the local store):
     ATHAR_PACKS.getQuran()      -> full Quran API JSON, or null
     ATHAR_PACKS.getSurah(n)     -> surah object (from the full
                                    pack if present, else the
                                    per-surah pack), or null
     ATHAR_PACKS.getHadith(id)   -> full collection JSON, or null
                                    id: nawawi|bukhari|muslim|
                                    abudawud|tirmidhi|nasai|
                                    ibnmajah|malik|qudsi
                                    ("hadith-bukhari" also works)
     ATHAR_PACKS.isDownloaded(id)-> boolean; id as above, or
                                    "quran" / "quran-full", or
                                    "surah-N" (true also when the
                                    full Quran pack covers it)
     ATHAR_PACKS.list()          -> [{id, kind, ar, en, url,
                                    attribution, downloaded,
                                    size, downloadedAt, count,
                                    storage}] for every main pack
                                    plus any downloaded surah packs
                                    (metadata only, no payload)
     ATHAR_PACKS.download(id)    -> download/refresh one pack
     ATHAR_PACKS.remove(id)      -> delete one pack

   Audio is intentionally NOT a pack here: recitation audio stays
   per-surah inside the hifz/quran section (noted in the UI). */
(function () {
  "use strict";
  if (window.__atharContentPacks) return;
  window.__atharContentPacks = true;

  var QURAN_URL = "https://api.alquran.cloud/v1/quran/quran-uthmani";
  var SURAH_URL = function (n) {
    return "https://api.alquran.cloud/v1/surah/" + n + "/quran-uthmani";
  };
  var HADITH_CDN =
    "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-";
  var DB_NAME = "athar-content-packs";
  var CACHE_NAME = "athar-content-packs-v1";
  var META_LS_KEY = "athar-packs-meta";

  var QURAN_ATTR_AR =
    "النص العثماني حرفيًا كما ورد من AlQuran Cloud، ومصدر النص مشروع تنزيل (Tanzil) — يُنسب إليهما معًا.";
  var QURAN_ATTR_EN =
    "Uthmani text verbatim from AlQuran Cloud; underlying text by the Tanzil project — credit to both.";
  var HADITH_ATTR_AR =
    "نص كلاسيكي ملك عام؛ البيانات من مستودع fawazahmed0/hadith-api (رخصة Unlicense) عبر jsDelivr، والدرجات محفوظة كما في المصدر حيث وُجدت.";
  var HADITH_ATTR_EN =
    "Classical public-domain text; data from the fawazahmed0/hadith-api repo (Unlicense) via jsDelivr, grades preserved as sourced where present.";

  function hadithPack(id, ar, en) {
    return {
      id: id, kind: "hadith", ar: ar, en: en,
      url: HADITH_CDN + id + ".json",
      attrAr: HADITH_ATTR_AR, attrEn: HADITH_ATTR_EN
    };
  }
  var PACKS = [
    { id: "quran-full", kind: "quran",
      ar: "القرآن الكريم كاملًا (النص العثماني)",
      en: "Full Quran (Uthmani text)",
      descAr: "المصحف كاملًا: 114 سورة، للقراءة والبحث دون إنترنت.",
      descEn: "The complete mushaf: 114 surahs, for offline reading and search.",
      url: QURAN_URL, attrAr: QURAN_ATTR_AR, attrEn: QURAN_ATTR_EN },
    hadithPack("nawawi", "الأربعون النووية", "An-Nawawi's Forty"),
    hadithPack("qudsi", "الأربعون القدسية", "Forty Hadith Qudsi"),
    hadithPack("bukhari", "صحيح البخاري", "Sahih al-Bukhari"),
    hadithPack("muslim", "صحيح مسلم", "Sahih Muslim"),
    hadithPack("abudawud", "سنن أبي داود", "Sunan Abi Dawud"),
    hadithPack("tirmidhi", "جامع الترمذي", "Jami' at-Tirmidhi"),
    hadithPack("nasai", "سنن النسائي", "Sunan an-Nasa'i"),
    hadithPack("ibnmajah", "سنن ابن ماجه", "Sunan Ibn Majah"),
    hadithPack("malik", "موطأ مالك", "Muwatta Malik")
  ];
  function surahPack(n) {
    return {
      id: "surah-" + n, kind: "surah", surah: n,
      ar: "سورة " + n, en: "Surah " + n,
      url: SURAH_URL(n), attrAr: QURAN_ATTR_AR, attrEn: QURAN_ATTR_EN
    };
  }
  function packById(id) {
    for (var i = 0; i < PACKS.length; i++) if (PACKS[i].id === id) return PACKS[i];
    var m = /^surah-(\d{1,3})$/.exec(id || "");
    if (m) { var n = Number(m[1]); if (n >= 1 && n <= 114) return surahPack(n); }
    return null;
  }
  function normalizeId(id) {
    id = String(id == null ? "" : id).trim().toLowerCase();
    if (id === "quran" || id === "quran-uthmani") return "quran-full";
    id = id.replace(/^hadith-/, "").replace(/^ara-/, "");
    id = id.replace(/^surah[:/ ]?(\d{1,3})$/, "surah-$1");
    return id;
  }

  function lang() {
    try { return localStorage.getItem("athar-lang") === "en" ? "en" : "ar"; }
    catch (e) { return "ar"; }
  }
  function t(ar, en) { return lang() === "en" ? en : ar; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------------- storage layer ---------------- */
  var dbPromise = null;
  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error("IndexedDB unavailable")); return; }
      var req;
      try { req = indexedDB.open(DB_NAME, 1); }
      catch (e) { reject(e); return; }
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains("data")) db.createObjectStore("data", { keyPath: "id" });
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "id" });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { dbPromise = null; reject(req.error || new Error("IndexedDB open failed")); };
      req.onblocked = function () { dbPromise = null; reject(new Error("IndexedDB blocked")); };
    });
    return dbPromise;
  }
  function idbReq(makeReq) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var req = makeReq(db);
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error || new Error("IndexedDB request failed")); };
      });
    });
  }
  function idbTx(stores, mode, work) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(stores, mode);
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error || new Error("IndexedDB transaction failed")); };
        tx.onabort = function () { reject(tx.error || new Error("IndexedDB transaction aborted")); };
        work(tx);
      });
    });
  }

  function lsMeta() {
    try {
      var v = JSON.parse(localStorage.getItem(META_LS_KEY) || "{}");
      return v && typeof v === "object" ? v : {};
    } catch (e) { return {}; }
  }
  function lsMetaSave(map) {
    try { localStorage.setItem(META_LS_KEY, JSON.stringify(map)); } catch (e) {}
  }

  /* Metadata for every stored pack: IndexedDB "meta" merged with the
     localStorage mirror (which is where Cache-API packs register). */
  function allMeta() {
    var fromLs = lsMeta();
    return idbReq(function (db) {
      return db.transaction("meta", "readonly").objectStore("meta").getAll();
    }).then(function (rows) {
      var map = {};
      Object.keys(fromLs).forEach(function (k) { map[k] = fromLs[k]; });
      (rows || []).forEach(function (r) { if (r && r.id) map[r.id] = r; });
      return map;
    }).catch(function () { return fromLs; });
  }

  function storePack(pack, json, size, count, title) {
    var meta = {
      id: pack.id, kind: pack.kind, url: pack.url,
      ar: title && title.ar ? title.ar : pack.ar,
      en: title && title.en ? title.en : pack.en,
      size: size, count: count,
      downloadedAt: new Date().toISOString(),
      attribution: pack.attrEn, storage: "indexeddb"
    };
    return idbTx(["data", "meta"], "readwrite", function (tx) {
      tx.objectStore("data").put({ id: pack.id, data: json });
      tx.objectStore("meta").put(meta);
    }).then(function () {
      var map = lsMeta(); map[pack.id] = meta; lsMetaSave(map);
      return meta;
    }).catch(function (idbErr) {
      /* Fallback: Cache API payload + localStorage metadata. */
      if (!window.caches) throw idbErr;
      meta.storage = "cache";
      return caches.open(CACHE_NAME).then(function (cache) {
        return cache.put(pack.url, new Response(JSON.stringify(json), {
          headers: { "Content-Type": "application/json; charset=utf-8" }
        }));
      }).then(function () {
        var map = lsMeta(); map[pack.id] = meta; lsMetaSave(map);
        return meta;
      });
    });
  }

  /* Bundled packs shipped inside the app (packs/*.json, downloaded at
     build time from the same open sources with attribution) — core
     content works with no download. Website has no packs/ -> 404 ->
     falls through to downloaded packs / network as before. */
  var bundledCache = {};
  function readBundled(id) {
    var file = id === "quran-full" ? "quran.json" : id + ".json";
    if (bundledCache[file]) return bundledCache[file];
    bundledCache[file] = fetch("packs/" + file).then(function (res) {
      if (!res.ok) throw new Error("no bundled pack");
      return res.json();
    }).catch(function () { return null; });
    return bundledCache[file];
  }
  function readData(id) {
    return readBundled(id).then(function (bundled) {
      if (bundled) return bundled;
      return idbReq(function (db) {
        return db.transaction("data", "readonly").objectStore("data").get(id);
      }).then(function (row) {
        if (row && row.data != null) return row.data;
        return readFromCache(id);
      }).catch(function () { return readFromCache(id); });
    });
  }
  function readFromCache(id) {
    if (!window.caches) return Promise.resolve(null);
    var pack = packById(id);
    var meta = lsMeta()[id];
    var url = (meta && meta.url) || (pack && pack.url);
    if (!url) return Promise.resolve(null);
    return caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(url);
    }).then(function (res) {
      return res ? res.json() : null;
    }).catch(function () { return null; });
  }

  function deletePack(id) {
    var pack = packById(id);
    var meta = lsMeta()[id];
    var url = (meta && meta.url) || (pack && pack.url);
    var jobs = [
      idbTx(["data", "meta"], "readwrite", function (tx) {
        tx.objectStore("data").delete(id);
        tx.objectStore("meta").delete(id);
      }).catch(function () {})
    ];
    if (window.caches && url) {
      jobs.push(caches.open(CACHE_NAME).then(function (c) { return c.delete(url); })
        .catch(function () {}));
    }
    return Promise.all(jobs).then(function () {
      var map = lsMeta(); delete map[id]; lsMetaSave(map);
    });
  }

  /* ---------------- download ---------------- */
  var active = {}; /* id -> {received, total, controller} */
  function validate(pack, json) {
    if (pack.kind === "quran") {
      var surahs = json && json.data && json.data.surahs;
      if (!Array.isArray(surahs) || surahs.length !== 114)
        throw new Error("unexpected Quran payload");
      return { count: 114, title: null };
    }
    if (pack.kind === "surah") {
      var d = json && json.data;
      if (!d || Number(d.number) !== pack.surah || !Array.isArray(d.ayahs))
        throw new Error("unexpected surah payload");
      return {
        count: d.ayahs.length,
        title: { ar: d.name || pack.ar, en: d.englishName || pack.en }
      };
    }
    var hadiths = json && json.hadiths;
    if (!Array.isArray(hadiths) || !hadiths.length)
      throw new Error("unexpected hadith payload");
    return { count: hadiths.length, title: null };
  }

  function downloadPack(pack, onProgress) {
    if (active[pack.id]) return Promise.reject(new Error("already downloading"));
    var controller = window.AbortController ? new AbortController() : null;
    var state = { received: 0, total: 0, controller: controller };
    active[pack.id] = state;
    function progress() { if (onProgress) onProgress(pack.id, state); }
    progress();
    var opts = controller ? { signal: controller.signal } : {};
    return fetch(pack.url, opts).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      state.total = Number(res.headers.get("content-length")) || 0;
      progress();
      if (!res.body || !res.body.getReader) {
        return res.arrayBuffer().then(function (buf) {
          state.received = buf.byteLength; progress();
          return new Uint8Array(buf);
        });
      }
      var reader = res.body.getReader();
      var chunks = [];
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) {
            var out = new Uint8Array(state.received), off = 0;
            chunks.forEach(function (c) { out.set(c, off); off += c.length; });
            return out;
          }
          chunks.push(r.value);
          state.received += r.value.length;
          progress();
          return pump();
        });
      }
      return pump();
    }).then(function (bytes) {
      var text = new TextDecoder("utf-8").decode(bytes);
      var json = JSON.parse(text);
      var v = validate(pack, json);
      return storePack(pack, json, bytes.length, v.count, v.title);
    }).then(function (meta) {
      delete active[pack.id];
      if (navigator.storage && navigator.storage.persist) {
        navigator.storage.persist().catch(function () {});
      }
      return meta;
    }, function (err) {
      delete active[pack.id];
      throw err;
    });
  }

  /* ---------------- public API ---------------- */
  function getQuran() { return readData("quran-full"); }
  function getSurah(n) {
    n = Number(n);
    if (!(n >= 1 && n <= 114)) return Promise.resolve(null);
    return getQuran().then(function (full) {
      var surahs = full && full.data && full.data.surahs;
      if (Array.isArray(surahs)) {
        for (var i = 0; i < surahs.length; i++)
          if (Number(surahs[i].number) === n) return surahs[i];
      }
      return readData("surah-" + n).then(function (json) {
        return json && json.data ? json.data : null;
      });
    });
  }
  function getHadith(id) {
    id = normalizeId(id);
    var pack = packById(id);
    if (!pack || pack.kind !== "hadith") return Promise.resolve(null);
    return readData(id);
  }
  function isDownloaded(id) {
    id = normalizeId(id);
    return allMeta().then(function (map) {
      if (map[id]) return true;
      if (/^surah-\d+$/.test(id) && map["quran-full"]) return true;
      return false;
    });
  }
  function list() {
    return allMeta().then(function (map) {
      var out = PACKS.map(function (p) { return describe(p, map[p.id]); });
      Object.keys(map).forEach(function (id) {
        if (/^surah-\d+$/.test(id)) {
          var p = packById(id);
          if (p) out.push(describe(p, map[id]));
        }
      });
      return out;
    });
  }
  function describe(pack, meta) {
    return {
      id: pack.id, kind: pack.kind, ar: meta && meta.ar ? meta.ar : pack.ar,
      en: pack.en, url: pack.url,
      attribution: t(pack.attrAr, pack.attrEn),
      downloaded: !!meta,
      size: meta ? meta.size : null,
      downloadedAt: meta ? meta.downloadedAt : null,
      count: meta ? meta.count : null,
      storage: meta ? meta.storage : null
    };
  }
  window.ATHAR_PACKS = {
    getQuran: getQuran,
    getSurah: getSurah,
    getHadith: getHadith,
    isDownloaded: isDownloaded,
    list: list,
    download: function (id) {
      var pack = packById(normalizeId(id));
      if (!pack) return Promise.reject(new Error("unknown pack: " + id));
      return downloadPack(pack, paintProgress);
    },
    remove: function (id) { return deletePack(normalizeId(id)); }
  };

  /* ---------------- styles (cp-, design D) ---------------- */
  var css = [
    ".cp-wrap{max-width:820px;margin:0 auto;color:#14264C}",
    ".cp-sub{opacity:.85;line-height:1.9;margin:6px 0 14px}",
    ".cp-note{background:#fff;border:1px solid rgba(201,162,39,.55);border-inline-start:4px solid #c9a227;border-radius:14px;padding:12px 16px;line-height:1.9;font-size:.93rem;margin:0 0 14px}",
    ".cp-note b{color:#14264C}",
    ".cp-bar-card{background:#14264C;color:#fff;border-radius:16px;padding:16px;margin:0 0 14px}",
    ".cp-bar-card .cp-storage{line-height:1.9;font-size:.95rem}",
    ".cp-bar-card .cp-storage b{color:#e8c766}",
    ".cp-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}",
    ".cp-btn{background:#c9a227;color:#14264C;border:1px solid #c9a227;border-radius:999px;padding:10px 22px;font:inherit;font-weight:800;cursor:pointer}",
    ".cp-btn.cp-ghost{background:transparent;color:#fff;border-color:rgba(255,255,255,.6)}",
    ".cp-btn:disabled{opacity:.5;cursor:default}",
    ".cp-msg{min-height:1.6em;line-height:1.8;margin:10px 0 0;font-weight:700}",
    ".cp-msg.cp-err{color:#b42828}",
    ".cp-sec{font-family:Amiri,serif;color:#14264C;margin:22px 0 10px;font-size:1.3rem}",
    ".cp-grid{display:grid;grid-template-columns:1fr;gap:12px}",
    "@media(min-width:700px){.cp-grid{grid-template-columns:1fr 1fr}}",
    ".cp-card{background:#fff;border:1px solid rgba(20,38,76,.18);border-top:3px solid #c9a227;border-radius:16px;padding:16px}",
    ".cp-card.cp-wide{grid-column:1/-1}",
    ".cp-card h3{margin:0 0 4px;color:#14264C;font-size:1.12rem}",
    ".cp-desc{opacity:.85;line-height:1.85;margin:0 0 8px;font-size:.94rem}",
    ".cp-attr{opacity:.7;line-height:1.8;margin:0 0 10px;font-size:.83rem}",
    ".cp-state{line-height:1.9;font-size:.93rem;margin:0 0 10px}",
    ".cp-state .cp-ok{color:#14663c;font-weight:800}",
    ".cp-state .cp-no{opacity:.75}",
    ".cp-prog{height:10px;border-radius:999px;background:rgba(20,38,76,.14);overflow:hidden;margin:0 0 6px;display:none}",
    ".cp-prog.cp-on{display:block}",
    ".cp-prog>i{display:block;height:100%;width:0;background:linear-gradient(90deg,#14264C,#c9a227);transition:width .25s}",
    ".cp-prog.cp-indet>i{width:40%;animation:cp-slide 1.1s ease-in-out infinite alternate}",
    "@keyframes cp-slide{from{margin-inline-start:0}to{margin-inline-start:60%}}",
    ".cp-prog-txt{font-size:.88rem;opacity:.85;min-height:1.4em;margin:0 0 8px}",
    ".cp-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}",
    ".cp-small{background:#14264C;color:#fff;border:1px solid #14264C;border-radius:999px;padding:8px 18px;font:inherit;font-weight:700;cursor:pointer}",
    ".cp-small.cp-del{background:transparent;color:#b42828;border-color:rgba(180,40,40,.55)}",
    ".cp-small:disabled{opacity:.5;cursor:default}",
    ".cp-src{margin-inline-start:auto;color:#14264C;font-weight:700;font-size:.88rem;text-decoration:none;border-bottom:1px dashed #c9a227}",
    ".cp-select{font:inherit;padding:9px 12px;border-radius:12px;border:1.5px solid rgba(20,38,76,.4);background:#fff;color:#14264C;max-width:100%}",
    ".cp-surah-list{margin:12px 0 0;padding:0;list-style:none}",
    ".cp-surah-list li{display:flex;gap:10px;align-items:center;flex-wrap:wrap;border-top:1px dashed rgba(20,38,76,.2);padding:9px 0;line-height:1.8;font-size:.93rem}",
    ".cp-surah-list .cp-del{margin-inline-start:auto}"
  ].join("\n");
  var style = document.createElement("style");
  style.id = "cp-style";
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------------- page ---------------- */
  var page = document.createElement("section");
  page.className = "section page";
  page.id = "packs";
  page.setAttribute("data-page", "packs");

  var metaMap = {};
  var message = "", messageErr = false;
  var downloadingAll = false, cancelAll = false;
  var selectedSurah = 1;

  function fmtBytes(n) {
    if (n == null || isNaN(n)) return "—";
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + t(" ك.ب", " KB");
    return (n / 1024 / 1024).toFixed(2) + t(" م.ب", " MB");
  }
  function fmtDate(iso) {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleDateString(lang() === "en" ? "en-GB" : "ar-EG",
        { year: "numeric", month: "short", day: "numeric" });
    } catch (e) { return String(iso).slice(0, 10); }
  }
  function countLabel(pack, meta) {
    if (!meta || meta.count == null) return "";
    if (pack.kind === "quran") return t(" · " + meta.count + " سورة", " · " + meta.count + " surahs");
    if (pack.kind === "surah") return t(" · " + meta.count + " آية", " · " + meta.count + " ayahs");
    return t(" · " + meta.count + " حديثًا", " · " + meta.count + " hadith");
  }

  function packCard(pack, wide) {
    var meta = metaMap[pack.id];
    var busy = !!active[pack.id];
    var state = meta
      ? '<span class="cp-ok">✓ ' + t("منزّلة — تعمل دون إنترنت", "Downloaded — works offline") + "</span><br>" +
        t("الحجم: ", "Size: ") + fmtBytes(meta.size) + countLabel(pack, meta) +
        t(" · نُزّلت في ", " · downloaded ") + fmtDate(meta.downloadedAt)
      : '<span class="cp-no">' + t("غير منزّلة بعد", "Not downloaded yet") + "</span>";
    var mainBtn = busy
      ? '<button type="button" class="cp-small cp-del" data-cp-cancel="' + pack.id + '">' +
        t("إلغاء التنزيل", "Cancel download") + "</button>"
      : '<button type="button" class="cp-small" data-cp-dl="' + pack.id + '">' +
        (meta ? t("تحديث الحزمة", "Update pack") : t("تنزيل الحزمة", "Download pack")) + "</button>" +
        (meta ? '<button type="button" class="cp-small cp-del" data-cp-del="' + pack.id + '">' +
          t("حذف", "Delete") + "</button>" : "");
    return '<article class="cp-card' + (wide ? " cp-wide" : "") + '">' +
      "<h3>" + esc(t(pack.ar, pack.en)) + "</h3>" +
      (pack.descAr ? '<p class="cp-desc">' + esc(t(pack.descAr, pack.descEn)) + "</p>" : "") +
      '<p class="cp-state">' + state + "</p>" +
      '<div class="cp-prog' + (busy ? " cp-on" : "") + '" data-cp-bar="' + pack.id + '"><i></i></div>' +
      '<p class="cp-prog-txt" data-cp-prog="' + pack.id + '"></p>' +
      '<div class="cp-row">' + mainBtn +
      '<a class="cp-src" href="' + esc(pack.url) + '" target="_blank" rel="noopener noreferrer">' +
      t("المصدر الخارجي ↗ (اختياري)", "External source ↗ (optional)") + "</a></div>" +
      '<p class="cp-attr">' + esc(t(pack.attrAr, pack.attrEn)) + "</p></article>";
  }

  function surahCard() {
    var opts = "";
    for (var n = 1; n <= 114; n++) {
      opts += '<option value="' + n + '"' + (n === selectedSurah ? " selected" : "") + ">" +
        t("سورة ", "Surah ") + n + (metaMap["surah-" + n] ? " ✓" : "") + "</option>";
    }
    var id = "surah-" + selectedSurah;
    var busy = !!active[id];
    var covered = !!metaMap["quran-full"];
    var rows = Object.keys(metaMap).filter(function (k) { return /^surah-\d+$/.test(k); })
      .sort(function (a, b) { return Number(a.slice(6)) - Number(b.slice(6)); })
      .map(function (k) {
        var m = metaMap[k];
        return "<li><strong>" + esc(t(m.ar || k, m.en || k)) + "</strong><span>" +
          fmtBytes(m.size) + countLabel({ kind: "surah" }, m) +
          t(" · ", " · ") + fmtDate(m.downloadedAt) + "</span>" +
          '<button type="button" class="cp-small cp-del" data-cp-del="' + k + '">' +
          t("حذف", "Delete") + "</button></li>";
      }).join("");
    return '<article class="cp-card cp-wide"><h3>' +
      t("حزمة سورة واحدة (القرآن)", "Single-surah pack (Quran)") + "</h3>" +
      '<p class="cp-desc">' + (covered
        ? t("حزمة القرآن الكاملة منزّلة عندك، فكل سورة متاحة دون إنترنت أصلًا — تنزيل سورة منفردة اختياري.",
            "The full Quran pack is downloaded, so every surah is already available offline — a single-surah pack is optional.")
        : t("لا تريد المصحف كاملًا؟ نزّل سورة واحدة فقط بالنص العثماني.",
            "Don't want the whole mushaf? Download just one surah in Uthmani text.")) + "</p>" +
      '<div class="cp-prog' + (busy ? " cp-on" : "") + '" data-cp-bar="' + id + '"><i></i></div>' +
      '<p class="cp-prog-txt" data-cp-prog="' + id + '"></p>' +
      '<div class="cp-row"><label>' + t("رقم السورة: ", "Surah number: ") +
      '<select class="cp-select" data-cp-surah>' + opts + "</select></label>" +
      (busy
        ? '<button type="button" class="cp-small cp-del" data-cp-cancel="' + id + '">' +
          t("إلغاء التنزيل", "Cancel download") + "</button>"
        : '<button type="button" class="cp-small" data-cp-dl="' + id + '">' +
          (metaMap[id] ? t("تحديث السورة", "Update surah") : t("تنزيل السورة", "Download surah")) + "</button>") +
      '<a class="cp-src" href="' + esc(SURAH_URL(selectedSurah)) + '" target="_blank" rel="noopener noreferrer">' +
      t("المصدر الخارجي ↗ (اختياري)", "External source ↗ (optional)") + "</a></div>" +
      (rows ? '<ul class="cp-surah-list">' + rows + "</ul>"
            : '<p class="cp-attr">' + t("لا سور منفردة منزّلة بعد.", "No single surahs downloaded yet.") + "</p>") +
      '<p class="cp-attr">' + esc(t(QURAN_ATTR_AR, QURAN_ATTR_EN)) + "</p></article>";
  }

  function render() {
    var main = PACKS;
    var downloadedCount = main.filter(function (p) { return metaMap[p.id]; }).length;
    var totalSize = Object.keys(metaMap).reduce(function (s, k) {
      return s + (Number(metaMap[k].size) || 0);
    }, 0);
    page.innerHTML =
      '<div class="cp-wrap"><h2>' + t("⬇️ حزم المحتوى", "⬇️ Content Packs") + "</h2>" +
      '<p class="cp-sub">' + t(
        "نزّل القرآن وكتب الحديث مرة واحدة، ثم اقرأ وابحث داخل أَثَر دون إنترنت. كل المحتوى داخل التطبيق؛ المصدر الخارجي زر اختياري جانبي فقط.",
        "Download the Quran and hadith collections once, then read and search inside Athar offline. Everything lives in the app; the external source is only an optional side button.") + "</p>" +
      '<p class="cp-note"><b>' + t("مصادر مفتوحة فقط: ", "Open sources only: ") + "</b>" + t(
        "النصوص الكلاسيكية ملك عام والبيانات برخص مفتوحة (Unlicense) مع نسبة المصدر. أي محتوى يحتاج إذنًا مؤجّل وغير موجود هنا. بعض مجموعات الحديث لا تحمل درجات في المصدر، فلا نضيف درجة من عندنا.",
        "Classical texts are public domain and the data is openly licensed (Unlicense) with attribution. Anything needing permission is deferred and not included. Some hadith collections carry no grades in the source, so we add none of our own.") + "<br>" +
      "<b>" + t("الصوتيات: ", "Audio: ") + "</b>" + t(
        "لا توجد حزمة صوت هنا بصراحة — تلاوة السور تُنزّل سورةً سورة من قسم الحفظ والقرآن.",
        "Honestly, there is no audio pack here — recitation is downloaded per-surah inside the hifz/Quran section.") +
      ' <a class="cp-src" href="#/quran">' + t("إلى القرآن والحفظ ←", "Go to Quran & hifz →") + "</a></p>" +
      '<div class="cp-bar-card"><div class="cp-storage" data-cp-storage>' +
      t("الحزم الرئيسية المنزّلة: ", "Main packs downloaded: ") +
      "<b>" + downloadedCount + " / " + main.length + "</b>" +
      t(" · مجموع حجم الحزم: ", " · total pack size: ") + "<b>" + fmtBytes(totalSize) + "</b>" +
      '<span data-cp-estimate></span></div>' +
      '<div class="cp-actions">' +
      '<button type="button" class="cp-btn" data-cp-all' + (downloadingAll ? " disabled" : "") + ">" +
      (downloadedCount === main.length
        ? t("كل الحزم منزّلة ✓", "All packs downloaded ✓")
        : t("تنزيل كل الحزم الناقصة", "Download all missing packs")) + "</button>" +
      (downloadingAll
        ? '<button type="button" class="cp-btn cp-ghost" data-cp-cancel-all>' +
          t("إيقاف الكل", "Stop all") + "</button>" : "") +
      "</div>" +
      '<p class="cp-attr" style="color:rgba(255,255,255,.8)">' + t(
        "تنزيل الكل قد يكون كبيرًا (كتب حديث كاملة) — يُفضّل اتصال Wi-Fi. الحجم الدقيق يظهر بعد التنزيل.",
        "Downloading everything can be large (complete hadith books) — Wi-Fi is recommended. Exact sizes appear after download.") + "</p></div>" +
      (message ? '<p class="cp-msg' + (messageErr ? " cp-err" : "") + '" aria-live="polite">' +
        esc(message) + "</p>" : "") +
      '<h3 class="cp-sec">' + t("القرآن الكريم", "The Quran") + "</h3>" +
      '<div class="cp-grid">' + packCard(PACKS[0], true) + surahCard() + "</div>" +
      '<h3 class="cp-sec">' + t("كتب الحديث الكاملة", "Complete hadith collections") + "</h3>" +
      '<div class="cp-grid">' +
      PACKS.slice(1).map(function (p) { return packCard(p, false); }).join("") +
      "</div></div>";
    bind();
    paintEstimate();
    Object.keys(active).forEach(function (id) { paintProgress(id, active[id]); });
  }

  function paintEstimate() {
    var node = page.querySelector("[data-cp-estimate]");
    if (!node || !navigator.storage || !navigator.storage.estimate) return;
    navigator.storage.estimate().then(function (est) {
      if (!page.contains(node)) return;
      if (est && est.usage != null) {
        node.textContent = t(" · مساحة التطبيق المستعملة تقريبًا: ",
          " · app storage used (approx.): ") + fmtBytes(est.usage) +
          (est.quota ? t(" من ", " of ") + fmtBytes(est.quota) : "");
      }
    }).catch(function () {});
  }

  function paintProgress(id, state) {
    var bar = page.querySelector('[data-cp-bar="' + id + '"]');
    var txt = page.querySelector('[data-cp-prog="' + id + '"]');
    if (!bar || !txt) return;
    bar.classList.add("cp-on");
    var fill = bar.querySelector("i");
    if (state.total > 0) {
      bar.classList.remove("cp-indet");
      var pct = Math.min(100, Math.round(state.received * 100 / state.total));
      if (fill) fill.style.width = pct + "%";
      txt.textContent = t("جارٍ التنزيل… ", "Downloading… ") +
        fmtBytes(state.received) + " / " + fmtBytes(state.total) + " (" + pct + "%)";
    } else {
      bar.classList.add("cp-indet");
      txt.textContent = t("جارٍ التنزيل… ", "Downloading… ") + fmtBytes(state.received) +
        t(" (الحجم الكلي غير معروف من المصدر)", " (total size not reported by source)");
    }
  }

  function refresh() {
    return allMeta().then(function (map) { metaMap = map; render(); });
  }
  function setMessage(msg, isErr) { message = msg || ""; messageErr = !!isErr; }

  function doDownload(pack) {
    setMessage("");
    /* Start first (marks the pack active synchronously), then render
       so the card immediately shows progress + a cancel button. */
    var started = downloadPack(pack, paintProgress);
    render();
    return started.then(function (meta) {
      setMessage(t("تم تنزيل «", "Downloaded “") + t(pack.ar, pack.en) +
        t("» — ", "” — ") + fmtBytes(meta.size) +
        t("، يعمل الآن دون إنترنت ✓", ", now works offline ✓"));
    }).catch(function (err) {
      if (err && err.name === "AbortError") {
        setMessage(t("أُلغي تنزيل «", "Cancelled “") + t(pack.ar, pack.en) + "».");
      } else {
        setMessage(t("تعذّر تنزيل «", "Could not download “") + t(pack.ar, pack.en) +
          t("». تحقق من الإنترنت ومساحة الجهاز ثم أعد المحاولة.", "”. Check your connection and device storage, then retry."), true);
      }
    }).then(refresh);
  }

  function downloadAll() {
    if (downloadingAll) return;
    var missing = PACKS.filter(function (p) { return !metaMap[p.id]; });
    if (!missing.length) return;
    downloadingAll = true; cancelAll = false;
    setMessage(t("جارٍ تنزيل الحزم واحدة تلو الأخرى…", "Downloading packs one by one…"));
    render();
    var chain = Promise.resolve(), failed = 0, done = 0;
    missing.forEach(function (pack) {
      chain = chain.then(function () {
        if (cancelAll) return null;
        var started = downloadPack(pack, paintProgress);
        render();
        return started.then(function () {
          done++;
          return refresh();
        }).catch(function (err) {
          if (!err || err.name !== "AbortError") failed++;
          return refresh();
        });
      });
    });
    chain.then(function () {
      downloadingAll = false;
      if (cancelAll) setMessage(t("أُوقف تنزيل الكل. نُزّلت ", "Stopped. Downloaded ") + done +
        t(" حزمة قبل الإيقاف.", " pack(s) before stopping."));
      else if (failed) setMessage(t("انتهى مع ", "Finished with ") + failed +
        t(" حزمة لم تكتمل — أعد محاولتها من بطاقتها.", " pack(s) incomplete — retry from their cards."), true);
      else setMessage(t("اكتمل تنزيل كل الحزم ✓ تعمل الآن دون إنترنت.", "All packs downloaded ✓ They now work offline."));
      return refresh();
    });
  }

  function bind() {
    page.querySelectorAll("[data-cp-dl]").forEach(function (b) {
      b.addEventListener("click", function () {
        var pack = packById(b.getAttribute("data-cp-dl"));
        if (pack) doDownload(pack);
      });
    });
    page.querySelectorAll("[data-cp-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-cp-del");
        deletePack(id).then(function () {
          setMessage(t("حُذفت الحزمة من جهازك.", "Pack deleted from your device."));
          return refresh();
        });
      });
    });
    page.querySelectorAll("[data-cp-cancel]").forEach(function (b) {
      b.addEventListener("click", function () {
        var st = active[b.getAttribute("data-cp-cancel")];
        if (st && st.controller) st.controller.abort();
      });
    });
    var all = page.querySelector("[data-cp-all]");
    if (all) all.addEventListener("click", downloadAll);
    var cancelAllBtn = page.querySelector("[data-cp-cancel-all]");
    if (cancelAllBtn) cancelAllBtn.addEventListener("click", function () {
      cancelAll = true;
      Object.keys(active).forEach(function (id) {
        if (active[id].controller) active[id].controller.abort();
      });
    });
    var sel = page.querySelector("[data-cp-surah]");
    if (sel) sel.addEventListener("change", function () {
      selectedSurah = Number(sel.value) || 1;
      render();
    });
  }

  /* ---------------- hub tile + routing ---------------- */
  function tileHtml() {
    return '<span class="home-tile-ic"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" ' +
      'stroke="#14264C" stroke-width="1.8" aria-hidden="true">' +
      '<path d="M12 3v11m0 0 4-4m-4 4-4-4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="#c9a227" stroke-linecap="round"/></svg></span>' +
      "<strong>" + t("حزم المحتوى", "Content Packs") + "</strong><small>" +
      t("قرآن وحديث دون إنترنت", "Offline packs: Quran & hadith") + "</small>";
  }
  function addTile() {
    var hub = document.querySelector("#learn .hub-tiles");
    if (!hub) return;
    var tile = hub.querySelector("[data-cp-tile]");
    if (!tile) {
      tile = document.createElement("a");
      tile.className = "home-tile cp-tile";
      tile.href = "#/packs";
      tile.setAttribute("data-cp-tile", "packs");
      hub.appendChild(tile);
    }
    tile.innerHTML = tileHtml();
  }

  function route(scroll) {
    var mine = /^#\/packs\/?$/.test(location.hash || "");
    if (!mine) { page.classList.remove("active"); return; }
    document.querySelectorAll("[data-page]").forEach(function (el) {
      el.classList.toggle("active", el === page);
    });
    document.querySelectorAll("[data-page-link]").forEach(function (a) {
      var on = a.getAttribute("data-page-link") === "learn";
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.title = t("حزم المحتوى", "Content Packs") + " · " + t("أَثَر", "Athar");
    refresh();
    if (scroll) window.scrollTo(0, 0);
  }

  function init() {
    var host = document.querySelector("main") || document.body;
    host.appendChild(page);
    render();
    addTile();
    refresh();
    window.addEventListener("hashchange", function () {
      setTimeout(function () { route(true); }, 0);
    });
    var langBtn = document.getElementById("langBtn");
    if (langBtn) langBtn.addEventListener("click", function () {
      setTimeout(function () { addTile(); render(); }, 0);
    });
    if (window.MutationObserver) {
      var lastLang = lang();
      new MutationObserver(function () {
        if (lang() !== lastLang) { lastLang = lang(); addTile(); render(); }
      }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "dir"] });
    }
    setTimeout(function () { route(false); }, 0);
    setTimeout(function () { route(false); }, 350);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
