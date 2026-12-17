/* قرية أَثَر 3D — mud historical village, building identity matched
   to the open-world village (owner order 2026-12-16): saturated mud
   walls, accent band, parapet merlons, stepped voxel dome, striped
   door awning + lanterns, mosque sahn + twin minarets:
   adobe houses with real house shapes, dirt paths, no modern touches;
   additions arrive later through events. Three.js rendering layer.
   Logic/data live in app.js; this file only renders + camera + picking.
   Three.js is lazy-loaded from a pinned CDN when the village opens;
   any failure calls onFail so app.js keeps the 2D canvas fallback. */
(function () {
  "use strict";
  var THREE_CDN = "https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js";
  var WORLD_SCALE = 55; // 2D map units -> 3D units

  function to3D(pos) {
    return { x: (pos.x - 1200) / WORLD_SCALE, z: (pos.y - 860) / WORLD_SCALE };
  }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967295;
  }
  // ---- Day/night cycle synced to the visitor's local time ----
  // Keyframes by local hour; everything between is smooth interpolation.
  // dawn ~5-7, day 7-17, sunset 17-19, night 19-5.
  var DN_KEYS = [
    // hour, daylight, skyTop, skyMid, skyHorizon, fog, hemiSky, hemiGround,
    // hemiI, sun, sunI, fill, fillI, exposure, windowGlow, lampGlow
    [0,    0.00, "#0b1026", "#1b1f42", "#3a2f52", "#241f3d", "#33406e", "#2a2138", 0.34, "#aebfff", 0.42, "#5a6cae", 0.10, 1.00, 2.30, 2.60],
    [5,    0.00, "#0d1230", "#23204a", "#4a3358", "#2c2444", "#3a4678", "#2e2438", 0.36, "#b8c4ff", 0.44, "#6272b2", 0.11, 1.00, 2.30, 2.60],
    [6,    0.38, "#5a6cae", "#e08a52", "#ffb066", "#d99a5e", "#f2bc82", "#7a4a30", 0.52, "#ff9a3d", 1.35, "#e09a5e", 0.18, 1.10, 1.55, 1.70],
    [7,    1.00, "#6fb3c4", "#f7c266", "#ffd98a", "#f2c47e", "#ffe6b0", "#a85a20", 0.64, "#ffaa33", 2.05, "#e8b878", 0.22, 1.14, 0.55, 0.85],
    [12,   1.00, "#5fa8bf", "#a8d0d8", "#f7d99a", "#eec27f", "#fff0c0", "#a85a20", 0.66, "#ffc266", 1.95, "#e8b878", 0.24, 1.12, 0.45, 0.70],
    [17,   1.00, "#7a9ab8", "#f7a852", "#ffce7a", "#f0b26a", "#ffe2a8", "#a85a20", 0.64, "#ff9e2e", 2.00, "#e8b878", 0.22, 1.14, 0.60, 0.90],
    [18,   0.42, "#4a4a7e", "#d97a42", "#ff9a3d", "#c98a52", "#f2aa72", "#6e3f2c", 0.50, "#ff7e26", 1.30, "#d98e5e", 0.17, 1.10, 1.65, 1.85],
    [19,   0.00, "#0d1230", "#201d48", "#453058", "#2a2242", "#38446e", "#2c2236", 0.35, "#b0bcff", 0.43, "#5e6eb0", 0.11, 1.00, 2.30, 2.60],
    [24,   0.00, "#0b1026", "#1b1f42", "#3a2f52", "#241f3d", "#33406e", "#2a2138", 0.34, "#aebfff", 0.42, "#5a6cae", 0.10, 1.00, 2.30, 2.60]
  ];
  function hexRgb(hex) {
    var n = parseInt(String(hex).slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mixHex(a, b, k) {
    var A = hexRgb(a), B = hexRgb(b), out = "#";
    for (var i = 0; i < 3; i++) {
      var v = Math.round(A[i] + (B[i] - A[i]) * k).toString(16);
      out += v.length < 2 ? "0" + v : v;
    }
    return out;
  }
  function smooth(k) { return k * k * (3 - 2 * k); }
  // mode: "auto" (visitor local time) | "day" | "sunset" | "night".
  // input: Date, or fractional local hour (for tests).
  function dayNightAt(input, mode) {
    var hour;
    if (mode === "day") hour = 12;
    else if (mode === "sunset") hour = 18;
    else if (mode === "night") hour = 22.5;
    else if (input && typeof input.getHours === "function")
      hour = input.getHours() + input.getMinutes() / 60 + input.getSeconds() / 3600;
    else hour = typeof input === "number" ? input : new Date().getHours();
    hour = ((hour % 24) + 24) % 24;
    var a = DN_KEYS[0], b = DN_KEYS[DN_KEYS.length - 1];
    for (var i = 0; i < DN_KEYS.length - 1; i++) {
      if (hour >= DN_KEYS[i][0] && hour <= DN_KEYS[i + 1][0]) {
        a = DN_KEYS[i]; b = DN_KEYS[i + 1]; break;
      }
    }
    var span = b[0] - a[0] || 1;
    var k = smooth(Math.min(1, Math.max(0, (hour - a[0]) / span)));
    function num(idx) { return a[idx] + (b[idx] - a[idx]) * k; }
    function col(idx) { return mixHex(a[idx], b[idx], k); }
    var daylight = num(1);
    var phase = hour >= 5 && hour < 7 ? "dawn"
      : hour >= 7 && hour < 17 ? "day"
      : hour >= 17 && hour < 19 ? "sunset" : "night";
    // Sun arc 5h->19h, moon arc through the night (for light position).
    var sunT = Math.min(1, Math.max(0, (hour - 5) / 14));
    var moonHour = hour >= 19 ? hour - 19 : hour + 5;
    var moonT = Math.min(1, Math.max(0, moonHour / 10));
    return {
      mode: mode || "auto", hour: hour, phase: phase,
      daylight: daylight, night: 1 - daylight,
      skyTop: col(2), skyMid: col(3), skyHorizon: col(4), fog: col(5),
      fogNear: 260 - (1 - daylight) * 70, fogFar: 1150 - (1 - daylight) * 350,
      hemiSky: col(6), hemiGround: col(7), hemiIntensity: num(8),
      sunColor: col(9), sunIntensity: num(10),
      fillColor: col(11), fillIntensity: num(12),
      exposure: num(13), windowGlow: num(14), lampGlow: num(15),
      starOpacity: Math.max(0, (1 - daylight - 0.25) / 0.75),
      sunT: sunT, moonT: moonT,
      sunElevation: Math.sin(sunT * Math.PI),
      moonElevation: Math.sin(moonT * Math.PI)
    };
  }

  function webglOk() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext &&
        (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) { return false; }
  }
  var threePromise = null;
  function loadThree() {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (threePromise) return threePromise;
    threePromise = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      var timer = setTimeout(function () { reject(new Error("three timeout")); }, 9000);
      s.src = THREE_CDN; s.async = true;
      s.onload = function () {
        clearTimeout(timer);
        if (window.THREE) resolve(window.THREE); else reject(new Error("no THREE"));
      };
      s.onerror = function () { clearTimeout(timer); reject(new Error("three load")); };
      document.head.appendChild(s);
    });
    return threePromise;
  }

  // Gold pill name label texture (guarded: returns null without canvas 2d).
  function makeLabelTexture(THREE, text, opts) {
    opts = opts || {};
    try {
      var c = document.createElement("canvas");
      var ctx = c.getContext && c.getContext("2d");
      if (!ctx) return null;
      var font = "700 44px Tajawal, system-ui, sans-serif";
      ctx.font = font;
      var tw = Math.ceil(ctx.measureText(text).width);
      c.width = Math.min(640, tw + 56); c.height = 84;
      ctx = c.getContext("2d"); ctx.font = font;
      var r = 40, w = c.width, h = c.height;
      ctx.beginPath();
      ctx.moveTo(r, 3); ctx.arcTo(w - 3, 3, w - 3, h - 3, r);
      ctx.arcTo(w - 3, h - 3, 3, h - 3, r); ctx.arcTo(3, h - 3, 3, 3, r);
      ctx.arcTo(3, 3, w - 3, 3, r); ctx.closePath();
      ctx.fillStyle = opts.bg || "rgba(46,31,14,0.92)"; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = opts.border || "rgba(217,168,92,0.85)"; ctx.stroke();
      ctx.fillStyle = opts.fg || "#f0b35e";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(text, w / 2, h / 2 + 2, w - 40);
      var tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = 4;
      return { tex: tex, aspect: w / h };
    } catch (e) { return null; }
  }
  function makeFlagTexture(THREE, emoji) {
    try {
      var c = document.createElement("canvas"); c.width = 128; c.height = 96;
      var ctx = c.getContext && c.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "rgba(255,253,244,0.96)";
      ctx.fillRect(0, 0, 128, 96);
      ctx.strokeStyle = "rgba(122,90,18,0.5)"; ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 124, 92);
      ctx.font = "64px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(emoji, 64, 52);
      var tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    } catch (e) { return null; }
  }
  // Deterministic seeded rng for canvas textures (same on every device).
  function texRng(seed) {
    var st = seed >>> 0;
    return function () {
      st = (Math.imul(st, 1664525) + 1013904223) >>> 0;
      return st / 4294967296;
    };
  }
  function canvasTexture(THREE, w, h, draw, repeat) {
    try {
      var c = document.createElement("canvas"); c.width = w; c.height = h;
      var ctx = c.getContext && c.getContext("2d");
      if (!ctx) return null;
      draw(ctx, w, h);
      var t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
      if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
      return t;
    } catch (e) { return null; }
  }
  // Mud-brick courses for adobe walls (demo style).
  function mudTexture(THREE) {
    return canvasTexture(THREE, 256, 256, function (g, w, h) {
      var rnd = texRng(20261215);
      var cols = ["#e9c07c", "#d8a55e", "#dda763", "#c78a4a"];
      g.fillStyle = "#dfae66"; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 3600; i++) {
        g.fillStyle = cols[Math.floor(rnd() * cols.length)];
        g.fillRect(rnd() * w, rnd() * h, 3, 2);
      }
      g.strokeStyle = "rgba(140,95,45,.42)"; g.lineWidth = 2;
      for (var y = 0; y <= h; y += 32) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
        for (var x = ((y / 32) % 2) * 32; x <= w; x += 64) {
          g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke();
        }
      }
    }, 1);
  }
  function sandTexture(THREE) {
    return canvasTexture(THREE, 256, 256, function (g, w, h) {
      var rnd = texRng(987654);
      var cols = ["#e09a3e", "#c97624", "#e8aa4e", "#b8681e"];
      g.fillStyle = "#cf8430"; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 5200; i++) {
        g.fillStyle = cols[Math.floor(rnd() * cols.length)];
        g.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
      g.strokeStyle = "rgba(180,95,38,.15)"; g.lineWidth = 5;
      for (var y = 14; y < h; y += 30) {
        g.beginPath();
        for (var x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / 28) * 4);
        g.stroke();
      }
    }, 26);
  }
  function paintSky(canvas, dn) {
    var ctx = canvas.getContext("2d");
    var g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, dn.skyTop); g.addColorStop(0.42, dn.skyMid);
    g.addColorStop(0.72, dn.skyHorizon);
    g.addColorStop(1, mixHex(dn.skyHorizon, dn.fog, 0.45));
    ctx.fillStyle = g; ctx.fillRect(0, 0, 16, 256);
  }
  function skyTexture(THREE, dn) {
    var c = document.createElement("canvas"); c.width = 16; c.height = 256;
    paintSky(c, dn || dayNightAt(12, "day"));
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.userData = { canvas: c };
    return tex;
  }


  // ---- 60,000 waiting houses (owner order 2026-12-17) ----
  // Deterministic shared layout for 3D + 2D fallback. Real named
  // houses keep their hero plots in the core; these are unnamed,
  // flag-less waiting houses in street blocks around it. Sandy lanes
  // every 5th column / 4th row, main + diagonal avenues, a ring
  // avenue, and garden/palm squares breaking up the blocks.
  var CITY = { count: 60000, cx: 1200, cy: 860, pitchX: 136, pitchY: 120,
    coreRx: 900, coreRy: 700, maxNorm: 9.2 };
  var CITY_PALETTES = [ // tent canvas per district, readable from afar
    [0xf7e3ae, 0xf0cf8a, 0xe8b96a, 0xf2d492, 0xecc27e], // ansar gold/amber
    [0xb9cc7e, 0x9ab85e, 0xc9d68e, 0x86a84e, 0xd4de9e], // nakhil olive green
    [0xe8a184, 0xdd8663, 0xf0b490, 0xd4764e, 0xe89a72], // souq terracotta
    [0xa8c8b8, 0x8ab8a4, 0xbcd4c2, 0x74a68e, 0xc8dcc8]  // bir teal-sage
  ];
  var CITY_ROOFS = [0x7a3e14, 0x8a4a1e, 0x6e3410, 0x96521f,
    0x14665a, 0x556b2f, 0xc79a3b, 0x8f2e1e]; // incl teal/olive/gold/red trims
  // Terrain first (owner order 2026-12-18): river east, dry wadi
  // west, farm valleys between districts, mountains on the horizon.
  // No waiting houses in river/farms; blocks thin toward the edges.
  function riverX(y) { return 6600 + Math.sin((y - CITY.cy) / 2500) * 1100; }
  function wadiX(y) { return -3200 + Math.sin((y - CITY.cy) / 2800 + 1.2) * 900; }
  var FARMS = [
    { x: 5800, y: -2500, rx: 1900, ry: 1200 },
    { x: -2900, y: -2600, rx: 1650, ry: 1150 },
    { x: -2700, y: 5000, rx: 1800, ry: 1200 },
    { x: 5400, y: 5500, rx: 1750, ry: 1150 },
    { x: 1500, y: -5500, rx: 2000, ry: 1100 },
    { x: 1200, y: 7100, rx: 2050, ry: 1150 }
  ];
  function inFarm(x, y) {
    for (var i = 0; i < FARMS.length; i++) {
      var f = FARMS[i];
      var dx = (x - f.x) / f.rx, dy = (y - f.y) / f.ry;
      if (dx * dx + dy * dy < 1) return true;
    }
    return false;
  }
  // Locked event venues (owner 2026-12-18): Alasima-style venues on
  // clear edge plots, all locked, opened one by one later. Data-driven:
  // flip `locked` when a venue opens. x/y are 2D map units.
  var VENUES = [
    { id: "harbour", icon: "⛵", ar: "مرسى السفن", en: "Harbour",
      gamesAr: ["رسو السفينة"], gamesEn: ["Dock the Ship"],
      x: -15200, y: 860, rx: 2400, ry: 1400, locked: true },
    { id: "equestrian", icon: "🐎", ar: "ميدان الفروسية", en: "Equestrian Field",
      gamesAr: ["سباق الخيل"], gamesEn: ["Horse Race"],
      x: 18000, y: 860, rx: 2100, ry: 1500, locked: true },
    { id: "dar-shifa", icon: "🌙", ar: "دار الشفاء", en: "Dar al-Shifa",
      gamesAr: ["إنقاذ المرضى", "نبض المريض"],
      gamesEn: ["Patient Rescue", "Patient Pulse"],
      x: 12500, y: -9800, rx: 2000, ry: 1400, locked: true }
  ];
  function inVenue(x, y) {
    for (var i = 0; i < VENUES.length; i++) {
      var v = VENUES[i];
      var dx = (x - v.x) / v.rx, dy = (y - v.y) / v.ry;
      if (dx * dx + dy * dy < 1) return true;
    }
    return false;
  }
  var cityLayoutCache = null;
  function cityLayout() {
    if (cityLayoutCache) return cityLayoutCache;
    var cand = [], gardens = [];
    for (var gy = -240; gy <= 240; gy++) {
      for (var gx = -260; gx <= 260; gx++) {
        if (((gx % 5) + 5) % 5 === 0) continue;      // sandy lane
        if (((gy % 4) + 4) % 4 === 0) continue;      // sandy lane
        var dx = gx * CITY.pitchX, dy = gy * CITY.pitchY;
        if (Math.abs(dx) < 78 || Math.abs(dy) < 66) continue; // main avenues
        var norm = Math.sqrt((dx / CITY.coreRx) * (dx / CITY.coreRx) +
          (dy / CITY.coreRy) * (dy / CITY.coreRy));
        if (norm < 1.02) continue;                    // hero core
        if (norm > 1.30 && norm < 1.39) continue;     // ring avenue
        var diag = Math.min(Math.abs(dy - 0.554 * dx),
          Math.abs(dy + 0.554 * dx)) / 1.143;
        if (diag < 88) continue;                      // diagonal avenues
        var wx = CITY.cx + dx, wy = CITY.cy + dy;
        if (Math.abs(wx - riverX(wy)) < 480) continue;   // river + banks
        if (Math.abs(wx - wadiX(wy)) < 320) continue;    // dry wadi
        if (inFarm(wx, wy)) continue;                    // farm valleys
        if (inVenue(wx, wy)) continue;                   // locked venue plots
        // Market buffer (owner 2026-12-18): no waiting houses inside
        // the souq plaza or the east market street corridor.
        var msx = (wx - 1850) / 460, msy = (wy - 1220) / 410;
        if (msx * msx + msy * msy < 1) continue;
        if (wx > 1250 && wx < 2350 && Math.abs(wy - 860) < 175) continue;
        var seed = hashStr("city" + gx + "," + gy);
        if (seed < 0.018) { gardens.push({ x: CITY.cx + dx, y: CITY.cy + dy,
          norm: norm, seed: seed }); continue; }      // garden square
        cand.push({ x: CITY.cx + dx, y: CITY.cy + dy, gx: gx, gy: gy,
          norm: norm + seed * (0.012 + Math.max(0, norm - 4) * 0.16), seed: seed,
          district: dy < 0 ? (dx < 0 ? 0 : 1) : (dx > 0 ? 2 : 3) });
      }
    }
    cand.sort(function (a, b) { return a.norm - b.norm; });
    var houses = cand.slice(0, CITY.count);
    var maxNorm = houses.length ? houses[houses.length - 1].norm : 1;
    gardens = gardens.filter(function (g) { return g.norm <= maxNorm; });
    houses.forEach(function (h, idx) {
      h.number = 24 + idx; // census numbering after the 23 real houses
      var s1 = hashStr("cw" + h.gx + "," + h.gy);
      var s2 = hashStr("ch" + h.gx + "," + h.gy);
      // Uniform tent centred in a reserved evolution plot (136x120):
      // tent 58x48 (±10% only, doubled 2026-12-18 «ضعفين حجمها»),
      // ridge height 0.62x width, clear yard around it for
      // كوخ→بيت→طابقين→دار كبيرة (max footprint 104x88).
      h.w = 58 * (0.9 + s1 * 0.2); h.d = 48 * (0.9 + s2 * 0.2);
      var hs = hashStr("cht" + h.gx + "," + h.gy);
      h.h = h.w * 0.62 * (0.95 + hs * 0.1); // tent ridge height
      h.color = CITY_PALETTES[h.district][Math.floor(h.seed * 997) % 5];
      h.roof = CITY_ROOFS[Math.floor(s1 * 997) % (s2 > 0.55 ? 8 : 4)];
      h.roofType = Math.floor(hashStr("crt" + h.gx + "," + h.gy) * 997) % 3;
      // 0 flat parapet + roof room, 1 pitched, 2 dome
    });
    cityLayoutCache = { houses: houses, gardens: gardens, maxNorm: maxNorm,
      farms: FARMS, venues: VENUES, riverX: riverX, wadiX: wadiX,
      count: houses.length, pitchX: CITY.pitchX, pitchY: CITY.pitchY,
      cx: CITY.cx, cy: CITY.cy, coreRx: CITY.coreRx, coreRy: CITY.coreRy };
    return cityLayoutCache;
  }
  // Ambient villagers: faceless, unnamed, NOT presence. They walk the
  // sandy street grid (lanes + avenues), turn at intersections, denser
  // near the square/market/mosque, sparse in the outer districts.
  // Saturated contrasting thobes so villagers read at default zoom
  // against the sand (owner: «ليش مافي بشر» 2026-12-18).
  var THOBES = [0xffffff, 0x0e7a6a, 0xb3402e, 0x2456a8, 0xd9a441,
    0x6a3a8a, 0x2e7a3e, 0xe8e0cc, 0xc95a7a, 0x174f4a];
  function waitingHouseByNumber(n) {
    n = Number(n);
    if (!(n >= 24 && n <= 60023)) return null;
    return cityLayout().houses[n - 24] || null;
  }
  function nearestWaitingHouse(x, y, maxDist) {
    var L = cityLayout(), best = null, bestD = maxDist || 90;
    for (var i = 0; i < L.houses.length; i++) {
      var h = L.houses[i];
      var d = Math.hypot(h.x - x, h.y - y);
      if (d < bestD) { bestD = d; best = h; }
    }
    return best;
  }
  function makeWalkers(n, seedBase) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var r1 = hashStr(seedBase + "r" + i), r2 = hashStr(seedBase + "a" + i);
      var r3 = hashStr(seedBase + "d" + i), r4 = hashStr(seedBase + "s" + i);
      // Most villagers where the eye lands: square, market avenue and
      // the inner districts; the rest spread over the outer city.
      var rad = i % 5 < 3 ? 160 + 3400 * Math.pow(r1, 1.5)
                          : 1100 + 8600 * Math.pow(r1, 1.7);
      var ang = r2 * Math.PI * 2;
      var x = CITY.cx + Math.cos(ang) * rad, y = CITY.cy + Math.sin(ang) * rad * 0.78;
      var vertical = r3 < 0.5;
      if (vertical) x = CITY.cx + Math.round((x - CITY.cx) / 340) * 340;
      else y = CITY.cy + Math.round((y - CITY.cy) / 240) * 240;
      out.push({ x: x, y: y, dir: Math.floor(r3 * 997) % 4,
        speed: 58 + r4 * 42, phase: r2 * 6.28,
        color: THOBES[i % THOBES.length], side: (i % 2 ? 13 : -13) });
    }
    return out;
  }
  function stepWalkers(walkers, dt) {
    if (!(dt > 0) || dt > 0.1) dt = Math.min(Math.max(dt || 0, 0), 0.05);
    var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    walkers.forEach(function (w, i) {
      var d = DIRS[w.dir];
      var px = w.x, py = w.y;
      w.x += d[0] * w.speed * dt; w.y += d[1] * w.speed * dt;
      w.phase += dt * (6 + w.speed * 0.06);
      // turn at intersections (lane/avenue crossings)
      var crossed = false;
      if (d[0] !== 0) {
        var gx0 = Math.floor((px - CITY.cx) / 340), gx1 = Math.floor((w.x - CITY.cx) / 340);
        if (gx0 !== gx1) { crossed = true; w.x = CITY.cx + Math.round((w.x - CITY.cx) / 340) * 340; }
      } else {
        var gy0 = Math.floor((py - CITY.cy) / 240), gy1 = Math.floor((w.y - CITY.cy) / 240);
        if (gy0 !== gy1) { crossed = true; w.y = CITY.cy + Math.round((w.y - CITY.cy) / 240) * 240; }
      }
      if (crossed && hashStr("turn" + i + "," + Math.round(w.x) + "," +
          Math.round(w.y) + "," + Math.floor(w.phase)) < 0.42) {
        w.dir = d[0] !== 0 ? (hashStr("td" + i + w.phase) < 0.5 ? 2 : 3)
                           : (hashStr("td" + i + w.phase) < 0.5 ? 0 : 1);
      }
      if (Math.abs(w.x - riverX(w.y)) < 340 &&
          Math.abs(w.y - 860) > 200 && Math.abs(w.y + 2000) > 200 &&
          Math.abs(w.y - 5000) > 200) {
        w.dir = w.x < riverX(w.y) ? 1 : 0;
        w.x += (w.x < riverX(w.y) ? -1 : 1) * 26;
      }
      var dx = w.x - CITY.cx, dy = w.y - CITY.cy;
      var norm = Math.sqrt((dx / CITY.coreRx) * (dx / CITY.coreRx) +
        (dy / CITY.coreRy) * (dy / CITY.coreRy));
      if (norm > 14.5 || Math.abs(dx) > 13000 || Math.abs(dy) > 10200) {
        w.dir = dx > 0 && Math.abs(dx) > Math.abs(dy) ? 1
          : dx < 0 && Math.abs(dx) > Math.abs(dy) ? 0 : dy > 0 ? 3 : 2;
        w.x = CITY.cx + Math.max(-12800, Math.min(12800, dx));
        w.y = CITY.cy + Math.max(-10000, Math.min(10000, dy));
      }
    });
  }

  function create(opts) {
    var container = opts.container;
    var THREE = null, renderer = null, scene = null, camera = null;
    var ready = false, failed = false, disposed = false, raf = 0, running = false;
    var houses = [], selected = null, lang = opts.lang();
    var houseGroup = null, labelGroup = null, flagGroup = null, mosqueGroup = null;
    var monumentGroup = null, monumentSegs = [], monumentSign = null, monumentStageShown = 0;
    var premiumGroup = null, premiumHitMeshes = [], premiumSigns = [];
    var venueGroup = null, venueHitMeshes = [], venueSigns = [];
    var bodyMesh = null, labels = {}, labelCache = {}, flagTexCache = {};
    var cityChunks = [], cityRoofs = [], cityBlockMesh = null,
      cityBlockRoof = null, walkerMeshes = null, walkers = [];
    var numberSprites = [], numberTexCache = {}, lastNumberAt = 0, lastNumberKey = "";
    var gardenMeshes = [], riverMat = null, tentGlowMats = [],
        caravan = [], vendors = [], rainPts = null, guestTent = null,
        smokePts = null, wellAnim = null, wellPeople = [],
        streetSignGroup = null, fridayStalls = [], fridayVendors = [];
    var reducedMotion = false;
    try { reducedMotion = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    var ring = null, palms = [], birds = [], clouds = [], flags = [];
    // Adaptive quality tiers (demo): drop pixel ratio / shadow size
    // automatically if fps stays low, so the village never lags.
    var QUALITY_TIERS = [{ pr: 1.5, shadow: 2048 }, { pr: 1.2, shadow: 1024 }, { pr: 1, shadow: 1024 }];
    var qualityTier = 0, fpsFrames = 0, fpsTime = 0, lowFpsStreak = 0, lastFrameAt = 0;
    // Owner controls (2026-12-18): one finger pans, two-finger twist
    // rotates azimuth, two-finger vertical drag tilts, pinch zooms.
    var START_THETA = 0.55;
    var PHI_MIN = 0.349; // elevation 70° (near top-down)
    var PHI_MAX = 1.309; // elevation 15° (low, horizon view)
    var cam = { target: null, radius: 44, phi: 0.925, theta: START_THETA };
    var goalRadius = 44; // eased zoom target (pinch/wheel/buttons)
    function phiForRadius(r) {
      // elevation ~57° close (r<=14), ~37° default (r=94), ~15° overview
      var pts = [[9, 0.576], [14, 0.576], [94, 0.925], [420, 1.309], [520, 1.309]];
      if (r <= pts[0][0]) return pts[0][1];
      for (var i = 0; i < pts.length - 1; i++) {
        if (r <= pts[i + 1][0]) {
          var k = (Math.log(r) - Math.log(pts[i][0])) /
            (Math.log(pts[i + 1][0]) - Math.log(pts[i][0]));
          return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k;
        }
      }
      return pts[pts.length - 1][1];
    }
    var dn = (opts.dayNight && opts.dayNight()) || dayNightAt(new Date(), "auto");
    var skyTex = null, hemiLight = null, sunLight = null, fillLight = null;
    var stars = null, moonMesh = null, sunMesh = null, nightLights = [];
    var fly = null, lastInteract = 0, lastLabelSort = 0;
    // Cinematic tour (demo): smooth 46s loop through village viewpoints;
    // any drag / wheel / zoom / fly-to stops it and notifies the UI.
    var touring = false, tourStart = 0, tourBlend = null;
    var TOUR_MS = 46000;
    var TOUR_KEYS = [ // target x,y,z, radius, phi, theta (theta keeps rising)
      [0, 0.8, 0, 128, 0.78, 0.55], [-11, 1.0, -6, 34, 1.04, 1.75],
      [7, 1.0, 7, 20, 1.14, 3.05], [0, 1.3, 0, 64, 0.64, 4.35],
      [26, 1.0, -18, 72, 1.00, 5.55], [0, 0.8, 0, 128, 0.78, 0.55 + Math.PI * 2]
    ];
    function setTour(on) {
      on = false; // tour stays off until the owner asks for it
      if (on === touring) return touring;
      touring = on;
      if (touring) {
        fly = null;
        tourStart = performance.now();
        tourBlend = { fromT: cam.target.clone(), fromR: cam.radius,
          fromP: cam.phi, fromTh: cam.theta, start: tourStart };
      } else tourBlend = null;
      lastInteract = performance.now();
      if (opts.onTourChange) opts.onTourChange(touring);
      return touring;
    }
    function tourCamAt(now) {
      var k = ((now - tourStart) % TOUR_MS) / TOUR_MS;
      var seg = Math.min(TOUR_KEYS.length - 2,
        Math.floor(k * (TOUR_KEYS.length - 1)));
      var local = k * (TOUR_KEYS.length - 1) - seg;
      var e = local * local * (3 - 2 * local);
      var a = TOUR_KEYS[seg], b = TOUR_KEYS[seg + 1];
      function mix(i) { return a[i] + (b[i] - a[i]) * e; }
      var pos = { x: mix(0), y: mix(1), z: mix(2),
        radius: mix(3), phi: mix(4), theta: mix(5) };
      if (tourBlend) { // ease in from wherever the camera was
        var bk = Math.min(1, (now - tourBlend.start) / 1400);
        var be = bk * bk * (3 - 2 * bk);
        // shortest theta path from current angle to tour angle
        var dTh = ((pos.theta - tourBlend.fromTh) % (Math.PI * 2) +
          Math.PI * 3) % (Math.PI * 2) - Math.PI;
        pos.x = tourBlend.fromT.x + (pos.x - tourBlend.fromT.x) * be;
        pos.y = tourBlend.fromT.y + (pos.y - tourBlend.fromT.y) * be;
        pos.z = tourBlend.fromT.z + (pos.z - tourBlend.fromT.z) * be;
        pos.radius = tourBlend.fromR + (pos.radius - tourBlend.fromR) * be;
        pos.phi = tourBlend.fromP + (pos.phi - tourBlend.fromP) * be;
        pos.theta = tourBlend.fromTh + dTh * be;
        if (bk >= 1) tourBlend = null;
      }
      cam.target.set(pos.x, pos.y, pos.z);
      cam.radius = pos.radius; cam.phi = pos.phi; cam.theta = pos.theta;
    }
    var raycaster = null, pointerV = null;
    var shared = {}; // geometries/materials reused across rebuilds

    function fitRadius() {
      var w = container.clientWidth || 800, h = container.clientHeight || 520;
      var aspect = w / h;
      // first view: hero core + waiting-city ring filling the frame
      return aspect < 0.8 ? 94 : aspect < 1.15 ? 82 : 66;
    }
    function applyCamera() {
      if (!camera) return;
      var sp = Math.sin(cam.phi), y = Math.cos(cam.phi);
      camera.position.set(
        cam.target.x + cam.radius * sp * Math.sin(cam.theta),
        cam.target.y + cam.radius * y,
        cam.target.z + cam.radius * sp * Math.cos(cam.theta));
      camera.lookAt(cam.target);
    }
    function clampCam() {
      cam.radius = Math.min(520, Math.max(9, cam.radius));
      goalRadius = Math.min(520, Math.max(9, goalRadius));
      // theta is free (twist rotates); phi is user-tilted, clamped so
      // the camera never flips under the ground or fully top-down.
      cam.phi = Math.min(PHI_MAX, Math.max(PHI_MIN, cam.phi));
      cam.target.x = Math.min(330, Math.max(-330, cam.target.x));
      cam.target.z = Math.min(245, Math.max(-245, cam.target.z));
      cam.target.y = Math.min(6, Math.max(0, cam.target.y));
    }
    function flyTo(target, radius, phi) {
      if (!ready) return;
      if (touring) setTour(false);
      fly = {
        fromT: cam.target.clone(), toT: target.clone(),
        fromR: cam.radius, toR: Math.min(520, Math.max(9, radius || cam.radius)),
        fromP: cam.phi, toP: phiForRadius(radius || cam.radius),
        fromTh: cam.theta, start: performance.now(), dur: 1150
      };
      goalRadius = fly.toR;
      lastInteract = performance.now();
    }
    function mat(color, o) {
      o = o || {};
      return new THREE.MeshStandardMaterial(Object.assign(
        { color: color, roughness: 0.92, metalness: 0.0, flatShading: true }, o));
    }
    function box(w, h, d, material, x, y, z, parent) {
      var m = new THREE.Mesh(shared.boxGeo, material);
      m.scale.set(w, h, d); m.position.set(x, y, z);
      m.castShadow = true; m.receiveShadow = true;
      (parent || scene).add(m); return m;
    }
    function cyl(rt, rb, h, seg, material, x, y, z, parent) {
      var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
      (parent || scene).add(m); return m;
    }

    function buildStatic() {
      var M = shared.mats;
      // sky dome + fog (day/night palette, updated per minute)
      skyTex = skyTexture(THREE, dn);
      var sky = new THREE.Mesh(new THREE.SphereGeometry(1450, 24, 14),
        new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }));
      scene.add(sky);
      scene.fog = new THREE.Fog(new THREE.Color(dn.fog), dn.fogNear, dn.fogFar);
      buildCelestial();
      // lights
      hemiLight = new THREE.HemisphereLight(
        new THREE.Color(dn.hemiSky), new THREE.Color(dn.hemiGround), dn.hemiIntensity);
      scene.add(hemiLight);
      var sun = new THREE.DirectionalLight(new THREE.Color(dn.sunColor), dn.sunIntensity);
      sunLight = sun;
      sun.position.set(34, 46, 20); sun.castShadow = true;
      sun.shadow.mapSize.set(QUALITY_TIERS[qualityTier].shadow,
        QUALITY_TIERS[qualityTier].shadow);
      sun.shadow.camera.left = -62; sun.shadow.camera.right = 62;
      sun.shadow.camera.top = 62; sun.shadow.camera.bottom = -62;
      sun.shadow.camera.far = 260; sun.shadow.bias = -0.0006;
      sun.shadow.radius = 3;
      scene.add(sun);
      var fill = new THREE.DirectionalLight(new THREE.Color(dn.fillColor), dn.fillIntensity);
      fillLight = fill;
      fill.position.set(-30, 24, -26); scene.add(fill);
      // warm point lights that wake at night: mosque front + plaza
      [[0, 3.2, -1.5], [0, 2.6, 4.6]].forEach(function (pt) {
        var pl = new THREE.PointLight(0xffb84d, 0, 26, 1.6);
        pl.position.set(pt[0], pt[1], pt[2]);
        scene.add(pl); nightLights.push(pl);
      });

      // ground: big outer sand + village disc
      var outer = new THREE.Mesh(new THREE.CircleGeometry(850, 48), mat(0xc97624));
      outer.rotation.x = -Math.PI / 2; outer.position.y = -0.06;
      outer.receiveShadow = true; scene.add(outer);
      var sandTex = sandTexture(THREE);
      // square village ground (grid layout, not a disc)
      var disc = new THREE.Mesh(new THREE.PlaneGeometry(720, 570),
        sandTex ? new THREE.MeshStandardMaterial({ map: sandTex, roughness: 1 })
                : mat(0xe09a3e));
      disc.rotation.x = -Math.PI / 2; disc.receiveShadow = true; scene.add(disc);
      // (no rim: the waiting city now runs to the horizon)

      // dunes (flattened spheres) around the edge
      var duneGeo = new THREE.SphereGeometry(1, 18, 10);
      for (var i = 0; i < 26; i++) {
        var a = (i / 26) * Math.PI * 2 + hashStr("dune" + i) * 0.2;
        var rr = 370 + hashStr("duner" + i) * 90;
        var dune = new THREE.Mesh(duneGeo, mat(i % 2 ? 0xe09a3e : 0xcf7f2a));
        dune.scale.set(7 + hashStr("dunew" + i) * 9, 1.1 + hashStr("duneh" + i) * 1.5, 3.4);
        dune.position.set(Math.cos(a) * rr, -0.25, Math.sin(a) * rr);
        dune.rotation.y = -a; dune.receiveShadow = true; scene.add(dune);
      }
      // Mountains: two rocky ridge rings on the horizon (near foothills
      // + far peaks), jittered flat-shaded cones so the silhouette and
      // facets read as rock, not smooth party hats. No snow (Madinah).
      function rockyGeo(seed) {
        var g = new THREE.ConeGeometry(1, 1, 9, 3);
        var p = g.attributes.position;
        for (var vi = 0; vi < p.count; vi++) {
          var vy = p.getY(vi);
          if (vy < 0.49) { // leave the peak point alone
            var j = 0.78 + hashStr(seed + "j" + vi) * 0.5;
            p.setX(vi, p.getX(vi) * j);
            p.setZ(vi, p.getZ(vi) * (0.78 + hashStr(seed + "k" + vi) * 0.5));
            p.setY(vi, vy + (hashStr(seed + "y" + vi) - 0.5) * 0.09);
          }
        }
        g.computeVertexNormals();
        return g;
      }
      var mtnGeos = [rockyGeo("ma"), rockyGeo("mb"), rockyGeo("mc")];
      var mtnMats = [0x9a5a34, 0x7d4526, 0x6b4a38, 0x8a5f3a].map(function (c) {
        return new THREE.MeshStandardMaterial({ color: c, roughness: 1,
          flatShading: true });
      });
      var capMat = new THREE.MeshStandardMaterial({ color: 0xc9a878,
        roughness: 1, flatShading: true }); // sunlit rocky summit, not snow
      [[46, 385, 60, 30, 32], [34, 500, 95, 58, 68]].forEach(function (ring, ri) {
        for (var mI = 0; mI < ring[0]; mI++) {
          var ma = (mI / ring[0]) * Math.PI * 2 +
            hashStr("mtn" + ri + mI) * 0.12;
          var mr = ring[1] + hashStr("mtnr" + ri + mI) * ring[2];
          var mh = ring[3] + hashStr("mtnh" + ri + mI) * ring[4];
          var mw = mh * (0.85 + hashStr("mtnw" + ri + mI) * 0.7);
          var mtn = new THREE.Mesh(mtnGeos[mI % 3], mtnMats[(mI + ri) % 4]);
          mtn.scale.set(mw, mh, mw * (0.62 + hashStr("mtnd" + ri + mI) * 0.4));
          mtn.position.set(Math.cos(ma) * mr, mh / 2 - 1.2, Math.sin(ma) * mr);
          mtn.rotation.y = hashStr("mtnrot" + ri + mI) * Math.PI;
          scene.add(mtn);
          if (ri === 1 && mI % 2 === 0) { // lighter summit cap
            var cap = new THREE.Mesh(mtnGeos[(mI + 1) % 3], capMat);
            cap.scale.set(mw * 0.34, mh * 0.34, mw * 0.26);
            cap.position.set(mtn.position.x, mh - mh * 0.17 - 1.2,
              mtn.position.z);
            cap.rotation.y = mtn.rotation.y;
            scene.add(cap);
          }
        }
      });
      // square district tints + tidy straight dirt streets:
      // main cross avenues and grid streets between house rows.
      var streetMat = new THREE.MeshStandardMaterial({
        color: 0x9a6228, roughness: 1, transparent: true, opacity: 0.62,
        depthWrite: false });
      function street(x, z, w, len, vertical) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(
          vertical ? w : len, vertical ? len : w), streetMat);
        m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, z);
        m.receiveShadow = true; scene.add(m);
      }
      var GSX = 215 / WORLD_SCALE, GSZ = 200 / WORLD_SCALE; // wider spacing
      opts.districts.forEach(function (d) {
        var p = to3D(d);
        var tint = new THREE.Mesh(new THREE.PlaneGeometry(GSX * 4.2, GSZ * 4.2),
          new THREE.MeshStandardMaterial({ color: d.tint3d, roughness: 1,
            transparent: true, opacity: 0.2, depthWrite: false }));
        tint.rotation.x = -Math.PI / 2; tint.position.set(p.x, 0.015, p.z);
        tint.receiveShadow = true; scene.add(tint);
        for (var gi = -2; gi <= 2; gi++) {
          street(p.x + (gi + 0.5) * GSX, p.z, 1.05, GSZ * 4.2, true);
          street(p.x, p.z + (gi + 0.5) * GSZ, 1.05, GSX * 4.2, false);
        }
      });
      street(0, 0, 2.1, 47, true);   // north-south avenue
      street(0, 0, 2.1, 63, false);  // east-west avenue
      // packed-earth square plaza (dirt only, no paving/fountain)
      var plaza = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 9.6),
        new THREE.MeshStandardMaterial({ color: 0xd9c49a, roughness: 1,
          transparent: true, opacity: 0.82, depthWrite: false }));
      plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.028;
      plaza.receiveShadow = true; scene.add(plaza);
      // sahn-style diamond inlay + benches + lanterns around the plaza
      // Clear ring around منارة أَثَر: gold-edged circle, nothing inside.
      var monRing = new THREE.Mesh(new THREE.RingGeometry(3.1, 3.55, 40),
        new THREE.MeshStandardMaterial({ color: 0xc79a3b, roughness: 0.7,
          transparent: true, opacity: 0.85, depthWrite: false,
          side: THREE.DoubleSide }));
      monRing.rotation.x = -Math.PI / 2; monRing.position.y = 0.04;
      monRing.receiveShadow = true; scene.add(monRing);
      var monDisc = new THREE.Mesh(new THREE.CircleGeometry(3.1, 40),
        new THREE.MeshStandardMaterial({ color: 0xe6d3a3, roughness: 1,
          transparent: true, opacity: 0.9, depthWrite: false }));
      monDisc.rotation.x = -Math.PI / 2; monDisc.position.y = 0.035;
      monDisc.receiveShadow = true; scene.add(monDisc);
      [[-5.9, -4.0], [5.9, -4.0], [-5.9, 4.0], [5.9, 4.0]].forEach(function (bp) {
        var bench = box(1.7, 0.16, 0.5, mat(0x8a653a), bp[0], 0.42, bp[1]);
        bench.castShadow = true;
        box(0.16, 0.42, 0.44, mat(0x5d3d1e), bp[0] - 0.65, 0.21, bp[1]);
        box(0.16, 0.42, 0.44, mat(0x5d3d1e), bp[0] + 0.65, 0.21, bp[1]);
        cyl(0.05, 0.06, 1.7, 7, mat(0x4a3016), bp[0] * 1.18, 0.85, bp[1] * 1.12);
        var lampHead = box(0.34, 0.46, 0.34,
          mat(0xffd98a, { emissive: 0xffd98a, emissiveIntensity: dn.lampGlow }),
          bp[0] * 1.18, 1.85, bp[1] * 1.12);
        lampHead.castShadow = false;
        if (!shared.plazaLampMat) shared.plazaLampMat = lampHead.material;
        box(0.46, 0.1, 0.46, mat(0xa8741f), bp[0] * 1.18, 2.13, bp[1] * 1.12);
      });

      buildMosque(M);
      buildPremiumPlots(M);
      // well in bir district; market stalls arrive later via events
      var bir = to3D(opts.districts[3]);
      buildWell(bir.x + GSX / 2, bir.z + GSZ / 2, 1, false); // intersection
      // palm grove (nakhil) on street intersections + avenue palms
      var nak = to3D(opts.districts[1]);
      for (var pI = 0; pI < 20; pI++) {
        var palmX = nak.x + ((pI % 5) - 2 + 0.5) * GSX;
        var palmZ = nak.z + (Math.floor(pI / 5) - 2 + 0.5) * GSZ;
        var mapX = palmX * WORLD_SCALE + 1200, mapY = palmZ * WORLD_SCALE + 860;
        var onPrem = (opts.premiumPlots || []).some(function (pp) {
          return Math.abs(mapX - pp.x) < 170 && Math.abs(mapY - pp.y) < 140; });
        if (!onPrem) buildPalm(palmX, palmZ, 0.9);
      }
      [[-13.78, -8.36], [-13.78, -4.73], [13.78, -8.36], [13.78, -4.73],
       [-13.78, 4.73], [13.78, 4.73], [-4.09, 0], [4.09, 0],
       [0, -9.82], [0, 9.82]
      ].forEach(function (pt, i4) { buildPalm(pt[0], pt[1], 0.9 + (i4 % 3) * 0.12); });
      // rocks + grass tufts (instanced)
      var rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.22, 0),
        mat(0x8a5a30), 90);
      var tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.2, 0.5, 6),
        mat(0x8a7a2e), 130);
      var dummy = new THREE.Object3D();
      for (var rI = 0; rI < 90; rI++) {
        var ra = hashStr("rock" + rI) * Math.PI * 2, rrad = 5 + hashStr("rockr" + rI) * 24;
        dummy.position.set(Math.cos(ra) * rrad, 0.08, Math.sin(ra) * rrad);
        dummy.rotation.set(0, hashStr("rockrot" + rI) * 3, 0);
        var rs = 0.5 + hashStr("rocks" + rI) * 1.3;
        dummy.scale.set(rs, rs * 0.6, rs); dummy.updateMatrix();
        rock.setMatrixAt(rI, dummy.matrix);
      }
      for (var tI = 0; tI < 130; tI++) {
        var ta = hashStr("tuft" + tI) * Math.PI * 2, trad = 4.6 + hashStr("tuftr" + tI) * 25;
        dummy.position.set(Math.cos(ta) * trad, 0.22, Math.sin(ta) * trad);
        dummy.rotation.set((hashStr("tuftx" + tI) - 0.5) * 0.5, 0,
          (hashStr("tuftz" + tI) - 0.5) * 0.5);
        var ts = 0.7 + hashStr("tufts" + tI);
        dummy.scale.set(ts, ts, ts); dummy.updateMatrix();
        tuft.setMatrixAt(tI, dummy.matrix);
      }
      rock.receiveShadow = tuft.receiveShadow = true;
      scene.add(rock); scene.add(tuft);
      // Ground details he liked in the demo: garden patches, hedges,
      // flowers and round trees (all instanced, deterministic spots).
      shared.lampMat = mat(0xffe9a8, { emissive: 0xffd98a, emissiveIntensity: dn.lampGlow });
      buildGroundDetails(dummy);
      // subtle drifting clouds
      var cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1,
        transparent: true, opacity: 0.5, flatShading: true });
      shared.cloudMat = cloudMat;
      for (var cI = 0; cI < 5; cI++) {
        var cloud = new THREE.Group();
        var puffs = 4 + Math.floor(hashStr("cloudp" + cI) * 3);
        for (var pj = 0; pj < puffs; pj++) {
          var puff = new THREE.Mesh(new THREE.IcosahedronGeometry(
            1.6 + hashStr("puff" + cI + pj) * 1.6, 1), cloudMat);
          puff.scale.y = 0.42;
          puff.position.set(pj * 2 - puffs, (hashStr("puffy" + cI + pj) - 0.5) * 0.6,
            (hashStr("puffz" + cI + pj) - 0.5) * 2.4);
          cloud.add(puff);
        }
        cloud.position.set(-260 + hashStr("cloudx" + cI) * 520,
          85 + hashStr("cloudy" + cI) * 30, -260 + hashStr("cloudz" + cI) * 320);
        cloud.userData = { sp: 0.5 + hashStr("clouds" + cI) * 0.5 };
        scene.add(cloud); clouds.push(cloud);
      }
      // birds (flock of 9, V formation, periodic crossing)
      for (var bI = 0; bI < 9; bI++) {
        var bird = new THREE.Group();
        var wingGeo = new THREE.BoxGeometry(0.85, 0.045, 0.16);
        var wingMat = mat(0x4a3220);
        var wl = new THREE.Mesh(wingGeo, wingMat); wl.position.x = -0.42;
        var wr = new THREE.Mesh(wingGeo, wingMat); wr.position.x = 0.42;
        bird.add(wl); bird.add(wr);
        bird.userData = { wl: wl, wr: wr, phase: bI * 1.7, r: 17 + bI * 3.2, h: 12.5 + bI * 1.1 };
        scene.add(bird); birds.push(bird);
      }
      buildMilestones(M);
      buildMonument(M);
      buildLandmarkSigns(M);
      buildCity();
      buildVenues(M);
      // district signs (always readable)
      opts.districts.forEach(function (d) {
        var p = to3D(d);
        var s = makeSign("" + opts.districtLabel(d.id),
          { bg: "rgba(23,79,74,0.94)", fg: "#F7EED8", border: "rgba(199,154,59,0.8)" }, 4.1);
        if (s) { s.position.set(p.x * 1.12, 7.6, p.z * 1.18); scene.add(s); }
        d._sign = s;
      });
    }
    // منارة أَثَر: collective monument at the plaza heart, built in
    // 5 visible stages with scaffolding while under construction.
    // Stage comes from app.js (real house count); sign shows x/5.

    // Merge translated/scaled box geometries into one (for instanced
    // parapet roofs and door/window fronts without extra draw calls).
    function mergedBoxes(parts) {
      var pos = [], nor = [], uv = [], idx = [], off = 0;
      parts.forEach(function (pt) {
        var g = new THREE.BoxGeometry(pt[3], pt[4], pt[5]);
        g.translate(pt[0], pt[1], pt[2]);
        var p = g.attributes.position.array, n = g.attributes.normal.array,
          u = g.attributes.uv.array, ix = g.index.array;
        for (var i = 0; i < p.length; i++) pos.push(p[i]);
        for (var j = 0; j < n.length; j++) nor.push(n[j]);
        for (var k = 0; k < u.length; k++) uv.push(u[k]);
        for (var q = 0; q < ix.length; q++) idx.push(ix[q] + off);
        off += p.length / 3;
        g.dispose();
      });
      var geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      return geo;
    }
    // Unit pitched roof: ridge along x, base y=0, peak y=1.
    function pitchedRoofGeo() {
      var v = [
        // front slope (z+), back slope (z-), two gable triangles
        -0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 1, 0, -0.5, 0, 0.5, 0.5, 1, 0, -0.5, 1, 0,
        0.5, 0, -0.5, -0.5, 0, -0.5, -0.5, 1, 0, 0.5, 0, -0.5, -0.5, 1, 0, 0.5, 1, 0,
        -0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 1, 0,
        0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 1, 0
      ];
      var geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
      geo.computeVertexNormals();
      return geo;
    }
    // 60,000 unnamed waiting houses + sandy streets + arranged places.
    // Chunked InstancedMesh per chunk: body, three roof shapes
    // (parapet/pitched/dome), accent band, door+window front — real
    // house shapes at instanced cost, manual frustum culling, detail
    // meshes drop at far zoom / low quality.
    function buildCity() {
      var L = cityLayout();
      var dummy = new THREE.Object3D(), color = new THREE.Color();
      var bodyMat = new THREE.MeshLambertMaterial({ color: 0xffffff,
        emissive: 0xff9a3c, emissiveIntensity: 0 });
      tentGlowMats.push(bodyMat);
      var roofMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
      var frontMat = new THREE.MeshLambertMaterial({ color: 0x3a2410,
        emissive: 0xffb45e, emissiveIntensity: 0 });
      tentGlowMats.push(frontMat);
      // Unit-space geometries, scaled per house by the instance matrix.
      var parapetGeo = mergedBoxes([ // slab + rim walls + roof room
        [0, 0.035, 0, 1.1, 0.07, 1.1],
        [0, 0.13, 0.52, 1.1, 0.2, 0.07], [0, 0.13, -0.52, 1.1, 0.2, 0.07],
        [0.52, 0.13, 0, 0.07, 0.2, 1.1], [-0.52, 0.13, 0, 0.07, 0.2, 1.1],
        [-0.2, 0.17, -0.16, 0.42, 0.28, 0.46]
      ]);
      var pitchedGeo = pitchedRoofGeo();
      var domeGeo = new THREE.SphereGeometry(0.5, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2);
      var frontGeo = mergedBoxes([ // door + two windows, front face z=+0.5
        [-0.19, 0.23, 0.5, 0.24, 0.46, 0.06],
        [0.21, 0.64, 0.5, 0.26, 0.28, 0.06],
        [-0.21, 0.64, 0.5, 0.22, 0.28, 0.06]
      ]);
      var chunks = {};
      L.houses.forEach(function (h) {
        var key = Math.floor((h.x - CITY.cx) / 1600) + "," +
          Math.floor((h.y - CITY.cy) / 1600);
        (chunks[key] = chunks[key] || []).push(h);
      });
      Object.keys(chunks).forEach(function (key) {
        var list = chunks[key];
        var byType = [[], [], []];
        list.forEach(function (h) { byType[h.roofType].push(h); });
        var body = new THREE.InstancedMesh(pitchedGeo, bodyMat, list.length);
        body.castShadow = true; body.receiveShadow = true;
        if (!shared.blobShadowMat) shared.blobShadowMat =
          new THREE.MeshBasicMaterial({ color: 0x2a1808, transparent: true,
            opacity: 0.2, depthWrite: false });
        var blob = new THREE.InstancedMesh(
          new THREE.CircleGeometry(0.5, 14), shared.blobShadowMat, list.length);
        blob.frustumCulled = false; blob.renderOrder = 2;
        var band = new THREE.InstancedMesh(shared.boxGeo, roofMat, list.length);
        var front = new THREE.InstancedMesh(frontGeo, frontMat, list.length);
        var roofs = [
          new THREE.InstancedMesh(parapetGeo, roofMat, Math.max(1, byType[0].length)),
          new THREE.InstancedMesh(pitchedGeo, roofMat, Math.max(1, byType[1].length)),
          new THREE.InstancedMesh(domeGeo, roofMat, Math.max(1, byType[2].length))
        ];
        var details = [band, front].concat(roofs);
        body.frustumCulled = false;
        details.forEach(function (m) { m.frustumCulled = false; });
        var minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
        list.forEach(function (h, i) {
          var p = to3D(h), w = h.w / WORLD_SCALE, d = h.d / WORLD_SCALE,
            ht = h.h / WORLD_SCALE;
          dummy.rotation.set(0, 0, 0);
          dummy.position.set(p.x, 0, p.z); dummy.scale.set(w, ht, d);
          dummy.updateMatrix(); body.setMatrixAt(i, dummy.matrix);
          // blob shadow stretched away from the sun (cheap, aligned)
          var sAng = Math.PI * (1 - dn.sunT);
          var shX = -Math.cos(sAng), shZ = 0.55;
          var shLen = ht * (1.6 - dn.sunElevation);
          dummy.rotation.set(-Math.PI / 2, 0, Math.atan2(shZ, shX));
          dummy.position.set(p.x + shX * shLen * 0.5, 0.045,
            p.z + shZ * shLen * 0.5);
          dummy.scale.set(w + shLen, d * 1.05, 1);
          dummy.updateMatrix(); blob.setMatrixAt(i, dummy.matrix);
          body.setColorAt(i, color.setHex(h.color)
            .offsetHSL(0, 0.12, (h.seed - 0.5) * 0.07));
          // reserved evolution plot outline (136x120 pitch): low sandy
          // yard frame around the centred tent, neighbours clear
          dummy.position.set(p.x, 0.025, p.z);
          dummy.scale.set(CITY.pitchX / WORLD_SCALE * 0.94, 0.05,
            CITY.pitchY / WORLD_SCALE * 0.94);
          dummy.updateMatrix(); band.setMatrixAt(i, dummy.matrix);
          band.setColorAt(i, color.setHex(0xd9c49a).offsetHSL(0, 0, (h.seed - 0.5) * 0.05));
          // door + windows on the street face
          dummy.position.set(p.x, 0, p.z); dummy.scale.set(w, ht, d);
          dummy.updateMatrix(); front.setMatrixAt(i, dummy.matrix);
          if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
          if (p.z < minZ) minZ = p.z; if (p.z > maxZ) maxZ = p.z;
        });
        byType.forEach(function (sub, type) {
          sub.forEach(function (h, i) {
            var p = to3D(h), w = h.w / WORLD_SCALE, d = h.d / WORLD_SCALE,
              ht = h.h / WORLD_SCALE;
            dummy.rotation.set(0, 0, 0);
            // tent cap in district accent, all three variants
            dummy.position.set(p.x, ht * (0.66 + type * 0.05), p.z);
            dummy.scale.set(w * (0.62 - type * 0.08),
              ht * 0.36, d * (0.62 - type * 0.08));
            dummy.updateMatrix(); roofs[type].setMatrixAt(i, dummy.matrix);
            roofs[type].setColorAt(i, color.setHex(h.roof)
              .offsetHSL(0, 0.04, (h.seed - 0.5) * 0.06));
          });
          roofs[type].count = sub.length;
        });
        [body, blob].concat(details).forEach(function (m) {
          m.instanceMatrix.needsUpdate = true;
          if (m.instanceColor) m.instanceColor.needsUpdate = true;
          scene.add(m);
        });
        cityChunks.push({ body: body, blob: blob, roof: roofs[0], details: details,
          list: list,
          sphere: new THREE.Sphere(new THREE.Vector3(
            (minX + maxX) / 2, 0.4, (minZ + maxZ) / 2),
            Math.hypot(maxX - minX, maxZ - minZ) / 2 + 2) });
        roofs.forEach(function (r) { cityRoofs.push(r); });
      });
      // Far-zoom LOD: one merged box per street block (~5k instances
      // instead of 60k) so the zoomed-out city stays phone-smooth;
      // individual waiting houses appear when zoomed in.
      var blocks = {};
      L.houses.forEach(function (h) {
        var key = Math.floor(h.gx / 5) + "," + Math.floor(h.gy / 4);
        var b = blocks[key] || (blocks[key] = { n: 0, x0: 1e12, x1: -1e12,
          y0: 1e12, y1: -1e12, h: 0, color: h.color });
        b.n++; b.h += h.h;
        b.x0 = Math.min(b.x0, h.x - h.w / 2); b.x1 = Math.max(b.x1, h.x + h.w / 2);
        b.y0 = Math.min(b.y0, h.y - h.d / 2); b.y1 = Math.max(b.y1, h.y + h.d / 2);
      });
      var blockList = Object.keys(blocks).map(function (k) { return blocks[k]; });
      cityBlockMesh = new THREE.InstancedMesh(shared.boxGeo,
        new THREE.MeshLambertMaterial({ color: 0xffffff }), blockList.length);
      cityBlockMesh.frustumCulled = false;
      blockList.forEach(function (b, i) {
        var p = to3D({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 });
        var ht = (b.h / b.n) / WORLD_SCALE;
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(p.x, ht / 2, p.z);
        dummy.scale.set((b.x1 - b.x0) / WORLD_SCALE, ht, (b.y1 - b.y0) / WORLD_SCALE);
        dummy.updateMatrix(); cityBlockMesh.setMatrixAt(i, dummy.matrix);
        cityBlockMesh.setColorAt(i, color.setHex(b.color).offsetHSL(0, 0.02, -0.04));
      });
      cityBlockMesh.instanceMatrix.needsUpdate = true;
      if (cityBlockMesh.instanceColor) cityBlockMesh.instanceColor.needsUpdate = true;
      scene.add(cityBlockMesh);
      // far LOD roofline: darker cap per block so the distant city
      // reads as rooftops, not flat slabs
      cityBlockRoof = new THREE.InstancedMesh(shared.boxGeo,
        new THREE.MeshLambertMaterial({ color: 0xffffff }), blockList.length);
      cityBlockRoof.frustumCulled = false;
      blockList.forEach(function (b, i) {
        var p = to3D({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 });
        var ht = (b.h / b.n) / WORLD_SCALE;
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(p.x, ht + 0.05, p.z);
        dummy.scale.set((b.x1 - b.x0) / WORLD_SCALE * 0.96, 0.1,
          (b.y1 - b.y0) / WORLD_SCALE * 0.96);
        dummy.updateMatrix(); cityBlockRoof.setMatrixAt(i, dummy.matrix);
        cityBlockRoof.setColorAt(i, color.setHex(b.color)
          .offsetHSL(0.01, 0.06, -0.13));
      });
      cityBlockRoof.instanceMatrix.needsUpdate = true;
      if (cityBlockRoof.instanceColor) cityBlockRoof.instanceColor.needsUpdate = true;
      scene.add(cityBlockRoof);
      // sandy lanes: instanced strips outside the hero core
      var laneMat = new THREE.MeshLambertMaterial({ color: 0xf2d492 });
      var strips = [];
      function chord(dx, dy, vertical) {
        var a = vertical ? dy / CITY.coreRy : dx / CITY.coreRx;
        var b = vertical ? dx / CITY.coreRx : dy / CITY.coreRy;
        var inner = Math.sqrt(Math.max(0, 1.02 * 1.02 - b * b));
        var outer = Math.sqrt(Math.max(0, L.maxNorm * L.maxNorm - b * b));
        if (!(outer > inner)) return;
        [-1, 1].forEach(function (sgn) {
          var mid = sgn * (inner + outer) / 2, len = outer - inner;
          if (vertical) strips.push({ x: CITY.cx + dx,
            y: CITY.cy + mid * CITY.coreRy, len: len * CITY.coreRy, v: true });
          else strips.push({ x: CITY.cx + mid * CITY.coreRx,
            y: CITY.cy + dy, len: len * CITY.coreRx, v: false });
        });
      }
      for (var gx = -210; gx <= 210; gx += 5) chord(gx * CITY.pitchX, 0, true);
      for (var gy = -180; gy <= 180; gy += 4) chord(0, gy * CITY.pitchY, false);
      var lanes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1),
        laneMat, Math.max(1, strips.length));
      lanes.frustumCulled = false;
      strips.forEach(function (st, i) {
        var p = to3D(st);
        dummy.position.set(p.x, 0.02, p.z);
        dummy.rotation.set(-Math.PI / 2, 0, st.v ? 0 : Math.PI / 2);
        dummy.scale.set((st.v ? CITY.pitchX : CITY.pitchY) * 0.94 / WORLD_SCALE,
          st.len / WORLD_SCALE, 1);
        dummy.updateMatrix(); lanes.setMatrixAt(i, dummy.matrix);
      });
      lanes.instanceMatrix.needsUpdate = true; scene.add(lanes);
      // main + diagonal sandy avenues and the ring avenue
      var aveMat = new THREE.MeshLambertMaterial({ color: 0xf7e3ae });
      function avenue(w, len, x, z, yaw) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), aveMat);
        m.rotation.x = -Math.PI / 2; m.rotation.z = yaw || 0;
        m.position.set(x, 0.025, z); scene.add(m);
      }
      var cityW = CITY.coreRx * L.maxNorm * 2 / WORLD_SCALE;
      var cityD = CITY.coreRy * L.maxNorm * 2 / WORLD_SCALE;
      avenue(156 / WORLD_SCALE, cityD, 0, 0, 0);
      avenue(132 / WORLD_SCALE, cityW, 0, 0, Math.PI / 2);
      var diagLen = Math.hypot(cityW, cityD) * 0.92;
      avenue(88 / WORLD_SCALE, diagLen, 0, 0, Math.atan2(0.554, 1));
      avenue(88 / WORLD_SCALE, diagLen, 0, 0, -Math.atan2(0.554, 1));
      var ringAve = new THREE.Mesh(new THREE.RingGeometry(0.968, 1.032, 110),
        aveMat);
      ringAve.rotation.x = -Math.PI / 2;
      ringAve.scale.set(CITY.coreRx * 1.345 / WORLD_SCALE,
        CITY.coreRy * 1.345 / WORLD_SCALE, 1);
      ringAve.position.y = 0.024; scene.add(ringAve);
      // district colour zones over the whole city quadrants
      opts.districts.forEach(function (d) {
        var sx = d.x < CITY.cx ? -1 : 1, sz = d.y < CITY.cy ? -1 : 1;
        var tint = new THREE.Mesh(new THREE.PlaneGeometry(cityW / 2, cityD / 2),
          new THREE.MeshBasicMaterial({ color: d.tint3d, transparent: true,
            opacity: 0.17, depthWrite: false }));
        tint.rotation.x = -Math.PI / 2;
        tint.position.set(sx * cityW / 4, 0.012, sz * cityD / 4);
        scene.add(tint);
        // district sign at the outer corner of each quadrant
        var sign = makeSign("" + opts.districtLabel(d.id),
          { bg: "rgba(23,79,74,0.94)", fg: "#F7EED8",
            border: "rgba(199,154,59,0.8)" }, 17);
        if (sign) { sign.position.set(sx * cityW * 0.30, 15, sz * cityD * 0.30);
          scene.add(sign); }
      });
      // garden / palm squares breaking up the blocks
      var gardens = L.gardens.slice(0, 1100);
      var gMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.34, 10),
        new THREE.MeshLambertMaterial({ color: 0x3f7a2e }), Math.max(1, gardens.length));
      var trunk = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.035, 0.05, 0.55, 5),
        new THREE.MeshLambertMaterial({ color: 0x6b3f24 }), Math.max(1, gardens.length));
      var canopy = new THREE.InstancedMesh(new THREE.ConeGeometry(0.34, 0.3, 7),
        new THREE.MeshLambertMaterial({ color: 0x2e6b2e }), Math.max(1, gardens.length));
      [gMesh, trunk, canopy].forEach(function (m) { m.frustumCulled = false; });
      gardens.forEach(function (g, i) {
        var p = to3D(g);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.position.set(p.x, 0.03, p.z); dummy.scale.set(1, 1, 1);
        dummy.updateMatrix(); gMesh.setMatrixAt(i, dummy.matrix);
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(p.x, 0.28, p.z); dummy.updateMatrix();
        trunk.setMatrixAt(i, dummy.matrix);
        dummy.position.set(p.x, 0.68, p.z); dummy.updateMatrix();
        canopy.setMatrixAt(i, dummy.matrix);
      });
      [gMesh, trunk, canopy].forEach(function (m) {
        m.instanceMatrix.needsUpdate = true; scene.add(m); });
      gardenMeshes = [gMesh, trunk, canopy];
      // market street: stalls lining the east avenue near the square
      for (var mi = 0; mi < 8; mi++) {
        buildStall(9.2 + mi * 1.9, (mi % 2 ? 2.1 : -2.1), 0.82,
          [0x177e70, 0xb4653a, 0xd9a441][mi % 3], 0xf2d492, false);
      }
      // well square: packed-earth disc + benches around the bir well
      var bir = to3D(opts.districts[3]);
      var wellSq = new THREE.Mesh(new THREE.CircleGeometry(3.4, 26),
        new THREE.MeshLambertMaterial({ color: 0xe6d3a3 }));
      wellSq.rotation.x = -Math.PI / 2;
      wellSq.position.set(bir.x + 215 / WORLD_SCALE / 2, 0.022,
        bir.z + 200 / WORLD_SCALE / 2);
      scene.add(wellSq);
      // District places, readable per quadrant:
      // بستان النخيل palm grove, سوق المدينة stall rows,
      // حي الأنصار garden square (well square is in بئر أَثَر above).
      var nakP = to3D(opts.districts[1]);
      for (var gp = 0; gp < 14; gp++) {
        var gx2 = nakP.x - 6 + (gp % 5) * 3.1;
        var gz2 = nakP.z - 4.5 + Math.floor(gp / 5) * 3.4;
        buildPalm(gx2, gz2, 0.95 + (gp % 3) * 0.14);
      }
      var souqP = to3D(opts.districts[2]);
      for (var sp2 = 0; sp2 < 6; sp2++) {
        buildStall(souqP.x - 5 + sp2 * 2.1, souqP.z + 3.6, 0.9,
          [0x177e70, 0xb3402e, 0xd9a441][sp2 % 3], 0xf2d492, false);
      }
      // Friday market (Asia/Dubai): extra stall rows wake on Fridays
      var friday = isFridayDubai();
      for (var fs = 0; fs < 8; fs++) {
        var fst = buildStall(9.2 + fs * 1.9, (fs % 2 ? 4.6 : -4.6), 0.82,
          [0xb3402e, 0xd9a441, 0x177e70][fs % 3], 0xf2d492, false);
        fst.visible = friday; fridayStalls.push(fst);
      }
      for (var fs2 = 0; fs2 < 6; fs2++) {
        var fst2 = buildStall(souqP.x - 5 + fs2 * 2.1, souqP.z + 6.4, 0.9,
          [0xd9a441, 0x177e70, 0xb3402e][fs2 % 3], 0xf2d492, false);
        fst2.visible = friday; fridayStalls.push(fst2);
      }
      var ansP = to3D(opts.districts[0]);
      var ansSq = new THREE.Mesh(new THREE.CircleGeometry(3.6, 26),
        new THREE.MeshLambertMaterial({ color: 0x4a8a35 }));
      ansSq.rotation.x = -Math.PI / 2;
      ansSq.position.set(ansP.x, 0.022, ansP.z + 4.2);
      scene.add(ansSq);
      for (var ap = 0; ap < 6; ap++)
        buildPalm(ansP.x - 2.6 + (ap % 3) * 2.6, ansP.z + 3.2 + Math.floor(ap / 3) * 2.2, 0.9);
      buildTerrain();
      buildWalkers();
      buildVillageLife();
      buildNumberPool();
    }

    // Village life (owner approved 8, 2026-12-18): vendors, camel
    // caravan market->well, golden guest tent, rare rain, adhan flow.
    function figure(x, z, color, s) {
      var g = new THREE.Group(); g.position.set(x, 0, z);
      var body = cyl(0.16 * s, 0.3 * s, 0.82 * s, 8, mat(color), 0, 0.45 * s, 0, g);
      body.castShadow = true;
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.17 * s, 9, 8),
        mat(0xb87a4e));
      head.position.y = 1.02 * s; g.add(head);
      cyl(0.05, 0.22 * s, 0.26 * s, 8, mat(0xffffff), 0, 1.24 * s, 0, g);
      scene.add(g); return g;
    }
    function camel(s) {
      var g = new THREE.Group();
      var hideM = mat(0xc49a68), darkM = mat(0x8a653a);
      var body = box(1.5 * s, 0.72 * s, 0.62 * s, hideM, 0, 1.18 * s, 0, g);
      body.castShadow = true;
      var hump = box(0.62 * s, 0.42 * s, 0.5 * s, hideM, -0.08 * s, 1.68 * s, 0, g);
      hump.rotation.z = 0.12;
      box(0.7 * s, 0.16 * s, 0.72 * s, mat(0xb3402e), -0.08 * s, 1.94 * s, 0, g);
      box(0.44 * s, 0.4 * s, 0.4 * s, darkM, -0.55 * s, 1.72 * s, 0.42 * s, g);
      box(0.44 * s, 0.4 * s, 0.4 * s, darkM, -0.55 * s, 1.72 * s, -0.42 * s, g);
      var neck = box(0.85 * s, 0.3 * s, 0.32 * s, hideM, 0.92 * s, 1.62 * s, 0, g);
      neck.rotation.z = 0.72;
      box(0.52 * s, 0.3 * s, 0.3 * s, hideM, 1.32 * s, 1.98 * s, 0, g);
      var legs = [];
      [[0.55, 0.2], [0.55, -0.2], [-0.55, 0.2], [-0.55, -0.2]].forEach(function (lp) {
        var leg = cyl(0.07 * s, 0.055 * s, 0.95 * s, 6, hideM,
          lp[0] * s, 0.48 * s, lp[1] * s, g);
        legs.push(leg);
      });
      g.userData.legs = legs;
      scene.add(g); return g;
    }
    var CARAVAN_ROUTE = [[17, 2.6], [9, 5.6], [0, 6.2], [-7, 6.4], [-11.5, 6.6]];
    function caravanPos(u) {
      var segs = [], total = 0;
      for (var i = 0; i < CARAVAN_ROUTE.length - 1; i++) {
        var a = CARAVAN_ROUTE[i], b = CARAVAN_ROUTE[i + 1];
        var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        segs.push(len); total += len;
      }
      var d = ((u % 2) + 2) % 2; // ping-pong 0..2
      var dist = (d < 1 ? d : 2 - d) * total;
      var flip = d >= 1;
      for (var j = 0; j < segs.length; j++) {
        if (dist <= segs[j] || j === segs.length - 1) {
          var a2 = CARAVAN_ROUTE[j], b2 = CARAVAN_ROUTE[j + 1];
          var k = segs[j] ? Math.min(1, dist / segs[j]) : 0;
          return { x: a2[0] + (b2[0] - a2[0]) * k,
            z: a2[1] + (b2[1] - a2[1]) * k,
            yaw: Math.atan2(-(b2[1] - a2[1]), b2[0] - a2[0]) + (flip ? Math.PI : 0) };
        }
        dist -= segs[j];
      }
      return { x: 17, z: 2.6, yaw: 0 };
    }
    function isFridayDubai() {
      try {
        if (/[?&]friday=1/.test(location.search)) return true;
        var wd = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Dubai", weekday: "short" }).format(new Date());
        return wd === "Fri";
      } catch (e) { return false; }
    }
    function rainActive() {
      try {
        if (/[?&]rain=1/.test(location.search)) return true;
        var parts = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Dubai", weekday: "short", hour: "numeric",
          hour12: false }).formatToParts(new Date());
        var wd = "", hr = -1;
        parts.forEach(function (pt) {
          if (pt.type === "weekday") wd = pt.value;
          if (pt.type === "hour") hr = Number(pt.value);
        });
        return wd === "Thu" && hr === 16; // weekly rain hour
      } catch (e) { return false; }
    }
    function buildVillageLife() {
      // vendors behind market stalls
      var stallSpots = [];
      for (var mi = 0; mi < 8; mi++)
        stallSpots.push([9.2 + mi * 1.9, (mi % 2 ? 2.1 : -2.1)]);
      var souqP = to3D(opts.districts[2]);
      for (var sp2 = 0; sp2 < 6; sp2++)
        stallSpots.push([souqP.x - 5 + sp2 * 2.1, souqP.z + 3.6]);
      stallSpots.forEach(function (sp, i) {
        vendors.push(figure(sp[0], sp[1] + (sp[1] > 0 ? 1.05 : -1.05),
          THOBES[i % THOBES.length], 1.25));
      });
      for (var ci = 0; ci < 4; ci++) caravan.push(camel(1.05 - ci * 0.06));
      // golden guest tent at the plaza edge + label
      guestTent = new THREE.Group(); guestTent.position.set(5.4, 0, 3.4);
      var gGeo = new THREE.ConeGeometry(0.95, 1.9, 4); gGeo.rotateY(Math.PI / 4);
      var gTent = new THREE.Mesh(gGeo, mat(0xd9a441, { flatShading: true,
        emissive: 0x8a6414, emissiveIntensity: 0.35 }));
      gTent.position.y = 1.0; gTent.castShadow = true; guestTent.add(gTent);
      var gFlap = box(0.6, 0.9, 0.08, mat(0x6e2434), 0, 0.48, 0.62, guestTent);
      gFlap.rotation.x = -0.4;
      scene.add(guestTent);
      try {
        var gl = makeSign(opts.guestLabel ? opts.guestLabel() : "",
          { bg: "rgba(46,31,14,0.94)", fg: "#F2D492",
            border: "rgba(217,168,92,0.95)" }, 5.6);
        if (gl) { gl.position.set(5.4, 3.1, 3.4); scene.add(gl); }
      } catch (e) {}
      // rain particles (visible only in the weekly rain window)
      var N = 900, pos = new Float32Array(N * 3);
      for (var ri = 0; ri < N; ri++) {
        pos[ri * 3] = (hashStr("rainx" + ri) - 0.5) * 90;
        pos[ri * 3 + 1] = hashStr("rainy" + ri) * 26;
        pos[ri * 3 + 2] = (hashStr("rainz" + ri) - 0.5) * 90;
      }
      var rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      rainPts = new THREE.Points(rGeo, new THREE.PointsMaterial({
        color: 0xbfe3f2, size: 0.16, transparent: true, opacity: 0.75,
        depthWrite: false }));
      rainPts.visible = rainActive() && !reducedMotion;
      rainPts.frustumCulled = false;
      scene.add(rainPts);
      if (rainPts.visible && riverMat) riverMat.color.setHex(0x1d8ab0);
      // cooking smoke columns over named tents (maghrib/evening)
      var SN = 260, spos = new Float32Array(SN * 3);
      var sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute("position", new THREE.BufferAttribute(spos, 3));
      smokePts = new THREE.Points(sGeo, new THREE.PointsMaterial({
        color: 0xd8d2c8, size: 0.42, transparent: true, opacity: 0.4,
        depthWrite: false }));
      smokePts.frustumCulled = false; smokePts.visible = false;
      scene.add(smokePts);
      // people gathered around the animated well
      if (wellAnim) {
        [[2.2, 0.6], [-2.1, 1.1], [0.7, 2.3], [-1.4, -2.0]].forEach(function (wp, wi) {
          var fig = figure(wellAnim.x + wp[0], wellAnim.z + wp[1],
            THOBES[(wi * 3) % THOBES.length], 1.2);
          fig.rotation.y = Math.atan2(-wp[0], -wp[1]);
          wellPeople.push(fig);
        });
      }
      // Friday market vendors (visible Fridays only)
      var fridayNow = isFridayDubai();
      stallSpots.forEach(function (sp, i) {
        if (i % 2) return;
        var fv = figure(sp[0] + 0.9, sp[1] + (sp[1] > 0 ? 2.2 : -2.2),
          THOBES[(i + 4) % THOBES.length], 1.2);
        fv.visible = fridayNow; fridayVendors.push(fv);
      });
      buildStreetSigns();
    }
    // Wooden street name signs (owner approved 2026-12-18)
    function buildStreetSigns() {
      if (streetSignGroup) { scene.remove(streetSignGroup); }
      streetSignGroup = new THREE.Group();
      var en = opts.lang && opts.lang() === "en";
      var birP = to3D(opts.districts[3]);
      var signs = [
        { ar: "شارع الأنصار", en: "Ansar Street", x: -6.2, z: -2.2 },
        { ar: "درب القافلة", en: "Caravan Path", x: 8.6, z: 5.2 },
        { ar: "زقاق البئر", en: "Well Alley",
          x: birP.x + 215 / WORLD_SCALE / 2 + 2.6,
          z: birP.z + 200 / WORLD_SCALE / 2 + 1.6 }
      ];
      signs.forEach(function (sg) {
        var post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.1, 7),
          mat(0x5d3d1e));
        post.position.set(sg.x, 1.05, sg.z); post.castShadow = true;
        streetSignGroup.add(post);
        var board = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.62, 0.1),
          mat(0x8a653a));
        board.position.set(sg.x, 1.95, sg.z); board.castShadow = true;
        streetSignGroup.add(board);
        var label = makeSign(en ? sg.en : sg.ar,
          { bg: "rgba(93,61,30,0.96)", fg: "#F7EED8",
            border: "rgba(217,168,92,0.9)" }, 2.6);
        if (label) { label.position.set(sg.x, 1.95, sg.z);
          streetSignGroup.add(label); }
      });
      scene.add(streetSignGroup);
    }
    function updateVillageLife(t, dt) {
      if (caravan.length && !reducedMotion) {
        caravan.forEach(function (c, i) {
          var pos = caravanPos(t * 0.012 - i * 0.045);
          c.position.set(pos.x, Math.abs(Math.sin(t * 2.4 + i)) * 0.05, pos.z);
          c.rotation.y = pos.yaw;
          c.userData.legs.forEach(function (leg, li) {
            leg.rotation.z = Math.sin(t * 2.4 + i + (li % 2) * Math.PI) * 0.32;
          });
        });
      }
      vendors.forEach(function (v, i) {
        v.rotation.y = Math.sin(t * 0.7 + i * 1.7) * 0.5;
        v.position.y = reducedMotion ? 0 : Math.abs(Math.sin(t * 1.6 + i)) * 0.03;
      });
      // animated well: bucket + rope + pulley cycle
      if (wellAnim && !reducedMotion) {
        var wk = (Math.sin(t * 0.55) + 1) / 2; // 0..1 lower/raise
        var bucketY = (0.62 + wk * 0.62) * wellAnim.s;
        wellAnim.bucket.position.y = bucketY;
        var ropeTop = 1.9 * wellAnim.s;
        var ropeLen = Math.max(0.08, ropeTop - bucketY - 0.16 * wellAnim.s);
        wellAnim.rope.scale.y = ropeLen / (0.75 * wellAnim.s);
        wellAnim.rope.position.y = ropeTop - ropeLen / 2;
        wellAnim.pulley.rotation.z = t * 0.55;
        wellAnim.beam.rotation.x = Math.sin(t * 0.55) * 0.06;
      }
      wellPeople.forEach(function (fig, i) {
        fig.position.y = reducedMotion ? 0 :
          Math.abs(Math.sin(t * 1.8 + i * 2.1)) * 0.035;
        fig.rotation.y += reducedMotion ? 0 : Math.sin(t * 0.6 + i) * 0.0012;
      });
      // cooking smoke at maghrib/evening over named tents
      if (smokePts) {
        var smokeOn = houses.length > 0 &&
          ((dn.hour >= 16.8 && dn.hour < 20.6) ||
           /[?&]smoke=1/.test(location.search));
        smokePts.visible = smokeOn;
        if (smokeOn) {
          var sarr = smokePts.geometry.attributes.position.array;
          for (var si = 0; si < sarr.length / 3; si++) {
            var house = houses[si % houses.length];
            var hp = house._p3 || { x: 0, z: 0 };
            var rise = ((t * 0.14 + (si % 13) / 13) % 1);
            sarr[si * 3] = hp.x + 0.4 + Math.sin(t * 0.9 + si) * 0.14 * rise
              + rise * 0.8;
            sarr[si * 3 + 1] = (house._tentTop || 0.9) + 0.25 + rise * 2.6;
            sarr[si * 3 + 2] = hp.z + Math.cos(t * 0.7 + si * 1.3) * 0.12 * rise;
          }
          smokePts.geometry.attributes.position.needsUpdate = true;
          smokePts.material.opacity = reducedMotion ? 0.22 : 0.4;
        }
      }
      if (rainPts && rainPts.visible && !reducedMotion) {
        var arr = rainPts.geometry.attributes.position.array;
        for (var i = 0; i < arr.length; i += 3) {
          arr[i + 1] -= dt * 17;
          if (arr[i + 1] < 0) arr[i + 1] = 26;
        }
        rainPts.geometry.attributes.position.needsUpdate = true;
        rainPts.position.set(cam.target.x, 0, cam.target.z);
      }
    }
    function buildNumberPool() {
      for (var i = 0; i < 110; i++) {
        var sp = new THREE.Sprite(new THREE.SpriteMaterial({
          transparent: true, depthWrite: false, depthTest: false }));
        sp.visible = false; sp.renderOrder = 24; scene.add(sp);
        numberSprites.push(sp);
      }
    }
    // House numbers only for visible waiting houses at sufficient
    // zoom (pooled sprites, cached textures) — zoomed out stays clean.
    function updateHouseNumbers(now) {
      if (!numberSprites.length) return;
      if (cam.radius > 40) {
        numberSprites.forEach(function (sp) { sp.visible = false; });
        lastNumberKey = ""; return;
      }
      var key = Math.round(cam.target.x * 2) + "," + Math.round(cam.target.z * 2) +
        "," + Math.round(cam.radius);
      if (key === lastNumberKey && now - lastNumberAt < 900) return;
      lastNumberKey = key; lastNumberAt = now;
      var L = cityLayout();
      var tx = cam.target.x * WORLD_SCALE + CITY.cx;
      var ty = cam.target.z * WORLD_SCALE + CITY.cy;
      var range = cam.radius * WORLD_SCALE * 1.15;
      var near = [];
      for (var i = 0; i < L.houses.length; i++) {
        var h = L.houses[i];
        var d = Math.hypot(h.x - tx, h.y - ty);
        if (d < range) near.push({ h: h, d: d });
      }
      near.sort(function (a, b) { return a.d - b.d; });
      near = near.slice(0, numberSprites.length);
      numberSprites.forEach(function (sp, i) {
        if (i >= near.length) { sp.visible = false; return; }
        var h = near[i].h, num = String(h.number);
        var made = numberTexCache[num];
        if (!made) {
          made = makeLabelTexture(THREE, num,
            { bg: "rgba(255,249,234,0.96)", fg: "#174F4A",
              border: "rgba(199,154,59,0.9)" });
          if (!made) { sp.visible = false; return; }
          var keys = Object.keys(numberTexCache);
          if (keys.length > 420) {
            var old = keys[0];
            if (numberTexCache[old].tex) numberTexCache[old].tex.dispose();
            delete numberTexCache[old];
          }
          numberTexCache[num] = made;
        }
        sp.material.map = made.tex; sp.material.needsUpdate = true;
        var p = to3D(h);
        sp.position.set(p.x, h.h / WORLD_SCALE + 0.34, p.z);
        var w = Math.max(0.34, Math.min(0.85, cam.radius / 48));
        sp.scale.set(w, w / made.aspect, 1);
        sp.visible = true;
      });
    }

    function buildTerrain() {
      var dummy = new THREE.Object3D(), color = new THREE.Color();
      // river ribbon (east) + green banks + dry wadi (west)
      var segs = [];
      for (var y = -5800; y <= 7400; y += 220) segs.push(y);
      // Shaped ribbons: instanced boxes with real height, so banks
      // and beds catch light instead of reading as flat patches.
      function ribbon(xFn, width, mat, yOff, height, offset) {
        var mesh = new THREE.InstancedMesh(shared.boxGeo, mat, segs.length);
        mesh.frustumCulled = false;
        segs.forEach(function (yy, i) {
          var x = xFn(yy), x2 = xFn(yy + 220);
          var p = to3D({ x: (x + x2) / 2 + (offset || 0), y: yy + 110 });
          dummy.position.set(p.x, yOff, p.z);
          dummy.rotation.set(0, Math.atan2(x2 - x, 220), 0);
          dummy.scale.set(width / WORLD_SCALE, height || 0.05,
            245 / WORLD_SCALE);
          dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true; scene.add(mesh);
        return mesh;
      }
      // river: raised green banks, water channel, bright centre flow
      ribbon(riverX, 700, new THREE.MeshLambertMaterial({ color: 0x3f7a2e }), 0.07, 0.16);
      ribbon(riverX, 430, new THREE.MeshLambertMaterial({ color: 0x5a9a3e }), 0.11, 0.14);
      riverMat = new THREE.MeshLambertMaterial({ color: 0x177e9c,
        transparent: true, opacity: 0.94 });
      ribbon(riverX, 330, riverMat, 0.13, 0.08);
      ribbon(riverX, 130, new THREE.MeshLambertMaterial({ color: 0x4fc3d9 }), 0.18, 0.05);
      // dry wadi: gravel bed sunk between two raised sandy ridges
      ribbon(wadiX, 340, new THREE.MeshLambertMaterial({ color: 0xc9a45e }), 0.03, 0.07);
      ribbon(wadiX, 170, new THREE.MeshLambertMaterial({ color: 0xb08a4e }), 0.05, 0.06);
      ribbon(wadiX, 90, new THREE.MeshLambertMaterial({ color: 0xe0bc7e }), 0.16, 0.3, -215);
      ribbon(wadiX, 90, new THREE.MeshLambertMaterial({ color: 0xd9ae68 }), 0.16, 0.3, 215);
      // rocks + palm clusters along the wadi and river banks
      var bankRock = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(0.3, 0),
        new THREE.MeshLambertMaterial({ color: 0x8a6a44 }), 260);
      bankRock.frustumCulled = false;
      for (var bri = 0; bri < 260; bri++) {
        var byy = -5600 + hashStr("br" + bri) * 12800;
        var onRiver = bri % 2 === 0;
        var bx2 = (onRiver ? riverX(byy) : wadiX(byy)) +
          (hashStr("brx" + bri) - 0.5) * (onRiver ? 760 : 460);
        var bp2 = to3D({ x: bx2, y: byy });
        var bs = 0.5 + hashStr("brs" + bri) * 1.6;
        dummy.position.set(bp2.x, 0.12, bp2.z);
        dummy.rotation.set(0, hashStr("brr" + bri) * 3, 0);
        dummy.scale.set(bs, bs * 0.62, bs);
        dummy.updateMatrix(); bankRock.setMatrixAt(bri, dummy.matrix);
      }
      bankRock.instanceMatrix.needsUpdate = true; scene.add(bankRock);
      // bridges where avenues cross the river
      [-2000, 860, 5000].forEach(function (by) {
        var bx = riverX(by), p = to3D({ x: bx, y: by });
        var deck = box(11, 0.28, 2.0, mat(0x8a653a), p.x, 0.42, p.z);
        deck.castShadow = false;
        [-0.92, 0.92].forEach(function (off) {
          box(11, 0.5, 0.14, mat(0x6b4423), p.x, 0.82, p.z + off);
        });
        for (var pi = -4; pi <= 4; pi++)
          box(0.16, 0.85, 0.16, mat(0x5d3d1e), p.x + pi * 1.25, 0.72, p.z - 0.92);
      });
      // farm plots: varied green fields + palm rows in the valleys
      var plots = [];
      FARMS.forEach(function (f) {
        for (var fy = f.y - f.ry; fy < f.y + f.ry; fy += 175) {
          for (var fx = f.x - f.rx; fx < f.x + f.rx; fx += 240) {
            var dx = (fx - f.x) / f.rx, dy = (fy - f.y) / f.ry;
            if (dx * dx + dy * dy < 0.92) plots.push({ x: fx, y: fy });
          }
        }
      });
      // Real farm plots: soil bed, raised crop field with planted
      // rows, blue irrigation channels between plots, palm rows and
      // crop tufts — all instanced (owner 2026-12-18).
      var GREENS = [0x3f8a2e, 0x55a83e, 0x2e7a2e, 0x6fbc4a, 0x87b83e,
        0x1f6b2e, 0xd9b84a]; // last = golden wheat plot
      var soil = new THREE.InstancedMesh(shared.boxGeo,
        new THREE.MeshLambertMaterial({ color: 0x7a4a26 }), Math.max(1, plots.length));
      var farmMesh = new THREE.InstancedMesh(shared.boxGeo,
        new THREE.MeshLambertMaterial({ color: 0xffffff }), Math.max(1, plots.length));
      var rows = new THREE.InstancedMesh(shared.boxGeo,
        new THREE.MeshLambertMaterial({ color: 0xffffff }), Math.max(1, plots.length * 5));
      var channels = new THREE.InstancedMesh(shared.boxGeo,
        new THREE.MeshLambertMaterial({ color: 0x2e9ac9 }), Math.max(1, plots.length));
      [soil, farmMesh, rows, channels].forEach(function (m) {
        m.frustumCulled = false; });
      plots.forEach(function (pl, i) {
        var p = to3D(pl);
        var g = GREENS[Math.floor(hashStr("farm" + pl.x + "," + pl.y) * 997) % GREENS.length];
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(p.x, 0.05, p.z);
        dummy.scale.set(236 / WORLD_SCALE, 0.1, 171 / WORLD_SCALE);
        dummy.updateMatrix(); soil.setMatrixAt(i, dummy.matrix);
        dummy.position.y = 0.13;
        dummy.scale.set(222 / WORLD_SCALE, 0.09, 157 / WORLD_SCALE);
        dummy.updateMatrix(); farmMesh.setMatrixAt(i, dummy.matrix);
        farmMesh.setColorAt(i, color.setHex(g));
        // planted rows across the plot, alternating shade
        for (var rI = 0; rI < 5; rI++) {
          dummy.position.set(p.x, 0.21, p.z + (rI - 2) * 30 / WORLD_SCALE);
          dummy.scale.set(214 / WORLD_SCALE, 0.09, 15 / WORLD_SCALE);
          dummy.updateMatrix(); rows.setMatrixAt(i * 5 + rI, dummy.matrix);
          rows.setColorAt(i * 5 + rI, color.setHex(g)
            .offsetHSL(0, 0.08, rI % 2 ? 0.09 : -0.07));
        }
        // irrigation channel along the plot's south edge
        dummy.position.set(p.x, 0.1, p.z + 84 / WORLD_SCALE);
        dummy.scale.set(236 / WORLD_SCALE, 0.07, 11 / WORLD_SCALE);
        dummy.updateMatrix(); channels.setMatrixAt(i, dummy.matrix);
      });
      [soil, farmMesh, rows, channels].forEach(function (m) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        scene.add(m);
      });
      // palm rows: two per plot, bigger canopies
      var palmSpots = [];
      plots.forEach(function (pl) {
        palmSpots.push({ x: pl.x - 92, y: pl.y - 58 });
        palmSpots.push({ x: pl.x + 92, y: pl.y + 58 });
      });
      var fTrunk = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.055, 0.085, 1.05, 5),
        new THREE.MeshLambertMaterial({ color: 0x6b3f24 }), Math.max(1, palmSpots.length));
      var fCanopy = new THREE.InstancedMesh(new THREE.ConeGeometry(0.58, 0.5, 8),
        new THREE.MeshLambertMaterial({ color: 0x1f7a2e }), Math.max(1, palmSpots.length));
      [fTrunk, fCanopy].forEach(function (m) { m.frustumCulled = false; });
      palmSpots.forEach(function (pl, i) {
        var p = to3D(pl);
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(p.x, 0.55, p.z); dummy.scale.set(1, 1, 1);
        dummy.updateMatrix(); fTrunk.setMatrixAt(i, dummy.matrix);
        dummy.position.y = 1.32; dummy.updateMatrix();
        fCanopy.setMatrixAt(i, dummy.matrix);
      });
      [fTrunk, fCanopy].forEach(function (m) {
        m.instanceMatrix.needsUpdate = true; scene.add(m); });
    }
    function buildWalkers() {
      // Clearly visible villagers (owner: «ليش مافي بشر»): 420 of
      // them, ~1.9x taller than before, saturated thobes, white
      // head cover, ground shadow blob — faceless, unnamed, and
      // still NOT presence (presence stays count-only).
      walkers = makeWalkers(420, "v3d");
      var body = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.15, 0.3, 0.78, 8),
        new THREE.MeshLambertMaterial({ color: 0xffffff }), walkers.length);
      var head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 9, 8),
        new THREE.MeshLambertMaterial({ color: 0xb87a4e }), walkers.length);
      var cap = new THREE.InstancedMesh(
        new THREE.ConeGeometry(0.2, 0.24, 8),
        new THREE.MeshLambertMaterial({ color: 0xffffff }), walkers.length);
      var arm = new THREE.InstancedMesh(shared.boxGeo,
        new THREE.MeshLambertMaterial({ color: 0xffffff }), walkers.length * 2);
      var shadow = new THREE.InstancedMesh(new THREE.CircleGeometry(0.34, 10),
        new THREE.MeshBasicMaterial({ color: 0x2a1a08, transparent: true,
          opacity: 0.32, depthWrite: false }), walkers.length);
      [body, head, cap, arm, shadow].forEach(function (m) {
        m.frustumCulled = false; scene.add(m); });
      var color = new THREE.Color();
      walkers.forEach(function (w, i) {
        body.setColorAt(i, color.setHex(w.color));
        arm.setColorAt(i * 2, color.setHex(w.color));
        arm.setColorAt(i * 2 + 1, color.setHex(w.color));
        cap.setColorAt(i, color.setHex(i % 3 === 0 ? 0xb3402e : 0xffffff));
      });
      [body, arm, cap].forEach(function (m) {
        if (m.instanceColor) m.instanceColor.needsUpdate = true; });
      walkerMeshes = { body: body, head: head, cap: cap, arm: arm,
        shadow: shadow };
      updateWalkers(0, true);
    }
    var walkerDummy = null, lastWalkerAt = 0;
    function updateWalkers(now, force) {
      if (!walkerMeshes) return;
      var dt = lastWalkerAt ? (now - lastWalkerAt) / 1000 : 0;
      lastWalkerAt = now;
      if (!reducedMotion && !document.hidden) {
        stepWalkers(walkers, dt);
        var praying = false;
        try { praying = !!(opts.prayerNow && opts.prayerNow()); } catch (e) {}
        if (praying) walkers.forEach(function (w, wi) {
          if (wi % 5 >= 3) return; // inner villagers stream to mosque
          var mx = 1200, my = 745, dx = mx - w.x, dy = my - w.y;
          var dist = Math.hypot(dx, dy);
          if (dist > 130) {
            w.x += dx / dist * w.speed * 1.25 * dt;
            w.y += dy / dist * w.speed * 1.25 * dt;
            w.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 1) : (dy > 0 ? 2 : 3);
          }
        });
        if (shared.doorLampMat && praying)
          shared.doorLampMat.emissiveIntensity = 1.6; // minaret lantern
      }
      if (!walkerDummy) walkerDummy = new THREE.Object3D();
      var capN = cam.radius > 170 ? 200 : cam.radius > 95 ? 320 : 420;
      if (qualityTier >= 2) capN = Math.min(capN, 240);
      else if (qualityTier === 1) capN = Math.min(capN, 340);
      var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      walkers.forEach(function (w, i) {
        var show = i < capN;
        var p = to3D(w), d = DIRS[w.dir];
        var bob = reducedMotion ? 0 : Math.abs(Math.sin(w.phase)) * 0.03;
        var ox = d[1] * w.side / WORLD_SCALE, oz = d[0] * w.side / WORLD_SCALE;
        var yaw = Math.atan2(d[0], d[1]);
        walkerDummy.rotation.set(0, yaw, 0);
        walkerDummy.scale.set(show ? 0.5 : 0.001, show ? 0.5 : 0.001, show ? 0.5 : 0.001);
        walkerDummy.position.set(p.x + ox, 0.2 + bob, p.z + oz);
        walkerDummy.updateMatrix();
        walkerMeshes.body.setMatrixAt(i, walkerDummy.matrix);
        walkerDummy.position.y = 0.47 + bob; walkerDummy.updateMatrix();
        walkerMeshes.head.setMatrixAt(i, walkerDummy.matrix);
        walkerDummy.position.y = 0.57 + bob; walkerDummy.updateMatrix();
        walkerMeshes.cap.setMatrixAt(i, walkerDummy.matrix);
        walkerDummy.rotation.set(-Math.PI / 2, 0, 0);
        walkerDummy.position.set(p.x + ox, 0.035, p.z + oz);
        walkerDummy.scale.set(show ? 0.55 : 0.001, show ? 0.75 : 0.001, 1);
        walkerDummy.updateMatrix();
        walkerMeshes.shadow.setMatrixAt(i, walkerDummy.matrix);
        for (var a = 0; a < 2; a++) {
          var sgn = a ? 1 : -1;
          var swing = reducedMotion ? 0 : Math.sin(w.phase + (a ? Math.PI : 0)) * 0.8;
          walkerDummy.position.set(
            p.x + ox + d[1] * sgn * 0.14, 0.32 + bob, p.z + oz + d[0] * sgn * 0.14);
          walkerDummy.rotation.set(swing, yaw, sgn * 0.22);
          walkerDummy.scale.set(show ? 0.05 : 0.001, show ? 0.27 : 0.001,
            show ? 0.05 : 0.001);
          walkerDummy.updateMatrix();
          walkerMeshes.arm.setMatrixAt(i * 2 + a, walkerDummy.matrix);
        }
      });
      [walkerMeshes.body, walkerMeshes.head, walkerMeshes.cap,
       walkerMeshes.arm, walkerMeshes.shadow].forEach(function (m) {
        m.instanceMatrix.needsUpdate = true; });
    }
    var cityFrustum = null, cityProj = null;
    function updateCityVisibility() {
      if (!cityChunks.length || !camera) return;
      if (!cityFrustum) { cityFrustum = new THREE.Frustum();
        cityProj = new THREE.Matrix4(); }
      camera.updateMatrixWorld();
      cityProj.multiplyMatrices(camera.projectionMatrix,
        camera.matrixWorldInverse);
      cityFrustum.setFromProjectionMatrix(cityProj);
      var farLod = cam.radius > 190;
      if (cityBlockMesh) cityBlockMesh.visible = farLod;
      if (cityBlockRoof) cityBlockRoof.visible = farLod;
      gardenMeshes.forEach(function (m) { m.visible = cam.radius < 100; });
      // Roofs/details stay on at default zoom on every tier — dropping
      // them is what made houses read as flat slabs (owner 2026-12-18).
      var showRoofs = cam.radius < 190;
      cityChunks.forEach(function (c) {
        var vis = !farLod && cityFrustum.intersectsSphere(c.sphere);
        c.body.visible = vis;
        if (c.blob) c.blob.visible = vis;
        (c.details || [c.roof]).forEach(function (m) {
          m.visible = vis && showRoofs;
        });
      });
    }
    function buildMonument(M) {
      var g = new THREE.Group();
      var base = box(2.5, 0.5, 2.5, mat(0xb97e3e), 0, 0.25, 0, g);
      base.castShadow = true;
      box(2.9, 0.22, 2.9, mat(0x8a653a), 0, 0.11, 0, g);
      monumentSegs = [];
      var y = 0.5;
      for (var i = 0; i < 5; i++) {
        var w = 1.55 - i * 0.16, h = 1.05;
        var seg = box(w, h, w, mat(i % 2 ? 0xc98a4a : 0xd9a45e), 0, y + h / 2, 0, g);
        seg.castShadow = true;
        box(w + 0.18, 0.14, w + 0.18, mat(0x177e70), 0, y + h + 0.07, 0, g);
        monumentSegs.push(seg);
        y += h + 0.14;
      }
      // scaffolding poles + cross beams (under construction)
      [[-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05]].forEach(function (pt) {
        cyl(0.055, 0.055, 6.4, 6, mat(0x6b4a26), pt[0], 3.2, pt[1], g);
      });
      [1.6, 3.4, 5.2].forEach(function (by) {
        box(2.3, 0.09, 0.09, mat(0x8a653a), 0, by, -1.05, g);
        box(2.3, 0.09, 0.09, mat(0x8a653a), 0, by, 1.05, g);
        box(0.09, 0.09, 2.3, mat(0x8a653a), -1.05, by, 0, g);
        box(0.09, 0.09, 2.3, mat(0x8a653a), 1.05, by, 0, g);
      });
      // gold lantern crown
      var crown = box(0.55, 0.7, 0.55,
        mat(0xffd98a, { emissive: 0xffd98a, emissiveIntensity: 0.9 }), 0, y + 0.45, 0, g);
      crown.castShadow = false;
      box(0.8, 0.14, 0.8, mat(0xa8741f), 0, y + 0.87, 0, g);
      g.scale.set(1.35, 1.35, 1.35);
      g.position.set(0, 0, 0);
      scene.add(g); monumentGroup = g;
      updateMonument(true);
    }
    function updateMonument(force) {
      if (!monumentGroup) return;
      var stage = 1;
      try { stage = Math.max(1, Math.min(5, opts.monumentStage() || 1)); } catch (e) {}
      if (!force && stage === monumentStageShown) return;
      monumentStageShown = stage;
      monumentSegs.forEach(function (seg, i) { seg.visible = i < stage; });
      if (monumentSign) { scene.remove(monumentSign); monumentSign = null; }
      var label = "";
      try { label = opts.monumentLabel(); } catch (e) {}
      if (label) {
        monumentSign = makeSign(label,
          { bg: "rgba(23,42,36,0.94)", fg: "#F2D492", border: "rgba(199,154,59,0.9)" }, 5.4);
        if (monumentSign) {
          monumentSign.position.set(0, 10.6, 0);
          scene.add(monumentSign);
        }
      }
    }
    // Signed landmarks that open real features (rail + guide in app.js;
    // signs + market stalls here so the city reads like Alasima's).
    function buildLandmarkSigns(M) {
      var souq = to3D(opts.districts[2]);
      [[-2.6, -1.8, 0x177e70], [0, -2.4, 0xb4653a], [2.6, -1.8, 0xd9a441]]
        .forEach(function (st) {
          buildStall(souq.x + st[0], souq.z + st[1], 1, st[2], 0xf2d492, false);
        });
      var spots = [
        ["souq", souq.x, souq.z - 4.6],
        ["library", to3D(opts.districts[1]).x, to3D(opts.districts[1]).z - 4.6],
        ["caravan", to3D(opts.districts[0]).x, to3D(opts.districts[0]).z + 4.6]
      ];
      spots.forEach(function (sp) {
        var label = "";
        try { label = opts.landmarkLabel(sp[0]); } catch (e) {}
        if (!label) return;
        var sign = makeSign(label,
          { bg: "rgba(255,249,234,0.96)", fg: "#174F4A", border: "rgba(199,154,59,0.9)" }, 3.6);
        if (sign) { sign.position.set(sp[1], 6.8, sp[2]); scene.add(sign); }
      });
      // Empty plots visibly waiting for owners (opening-reel mechanic):
      // one sign over the next census plots.
      try {
        var waiting = opts.waitingLabel && opts.waitingLabel();
        var plots = opts.emptyPlots ? opts.emptyPlots() : [];
        if (waiting && plots.length) {
          var wp = to3D(plots[Math.min(3, plots.length - 1)]);
          var wsign = makeSign(waiting,
            { bg: "rgba(23,79,74,0.94)", fg: "#F7EED8", border: "rgba(199,154,59,0.9)" }, 4.6);
          if (wsign) { wsign.position.set(wp.x, 3.6, wp.z); scene.add(wsign); }
        }
      } catch (e) {}
    }

    // Locked event venues on clear edge plots (owner 2026-12-18):
    // harbour west, equestrian east, Dar al-Shifa northeast. Locked:
    // marker pill «🔒 قريبًا», tap flies there + locked message.
    function buildVenues(M) {
      venueGroup = new THREE.Group(); scene.add(venueGroup);
      venueHitMeshes = []; venueSigns = [];
      function flat(w, d, color, x, z, y, opacity) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
          new THREE.MeshStandardMaterial({ color: color, roughness: 1,
            transparent: opacity != null, opacity: opacity == null ? 1 : opacity,
            depthWrite: opacity == null }));
        m.rotation.x = -Math.PI / 2; m.position.set(x, y || 0.045, z);
        m.receiveShadow = true; return m; // caller adds to venue group
      }
      VENUES.forEach(function (v) {
        var c = to3D(v), g = new THREE.Group();
        g.position.set(c.x, 0, c.z); g.scale.set(1.15, 1.15, 1.15); venueGroup.add(g);
        var W = v.id === "harbour" ? 52 : v.id === "equestrian" ? 44 : 36;
        var D = v.id === "harbour" ? 32 : v.id === "equestrian" ? 32 : 26;
        // clear plot base + gold edge so the venue reads as a place
        var base = flat(W, D, 0xd9c49a, 0, 0, 0.04);
        g.add(base); base.position.set(0, 0.04, 0);
        [[0, -D / 2, W, 0.35], [0, D / 2, W, 0.35],
         [-W / 2, 0, 0.35, D], [W / 2, 0, 0.35, D]
        ].forEach(function (e) {
          var edge = box(e[2], 0.22, e[3], mat(0xc79a3b), e[0], 0.11, e[1], g);
          edge.castShadow = false;
        });
        function vbox(w, h, d, material, x, y, z) {
          return box(w, h, d, material, x, y, z, g);
        }
        if (v.id === "harbour") {
          // مرسى السفن: harbour basin, wooden ships, lighthouse corner
          g.add(flat(44, 20, 0x17708a, -2, 3, 0.07));            // water
          g.add(flat(44, 1.2, 0x2e9ab0, -2, -6.4, 0.085));       // waterline
          g.add(flat(46, 3.2, 0x8a653a, -2, -8.6, 0.09));        // wooden dock
          for (var pi = 0; pi < 9; pi++)
            cyl(0.22, 0.26, 1.1, 8, mat(0x5d3d1e), -22 + pi * 5, 0.55, -6.9, g);
          function ship(sx, sz, yaw, sailCol) {
            var sh = new THREE.Group(); sh.position.set(sx, 0.35, sz);
            sh.rotation.y = yaw; g.add(sh);
            var hull = box(9, 1.5, 2.6, mat(0x6b3f24), 0, 0.75, 0, sh);
            hull.castShadow = true;
            var bow = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.2, 4),
              mat(0x6b3f24));
            bow.rotation.z = -Math.PI / 2; bow.rotation.y = Math.PI / 4;
            bow.position.set(5.8, 0.75, 0); bow.scale.set(1, 1, 0.62);
            sh.add(bow);
            box(8.6, 0.35, 2.9, mat(0x8a653a), 0, 1.65, 0, sh);  // deck rim
            cyl(0.14, 0.18, 7.5, 8, mat(0x5d3d1e), 0.4, 5.2, 0, sh); // mast
            var yard = cyl(0.09, 0.09, 5.6, 8, mat(0x5d3d1e), 0.4, 8.2, 0, sh);
            yard.rotation.x = Math.PI / 2;
            var sail = box(0.12, 4.6, 5.0, mat(sailCol, { roughness: 0.9 }),
              0.4, 5.7, 0, sh);
            sail.castShadow = true;
            box(2.2, 1.1, 2.0, mat(0x8a653a), -3.2, 2.3, 0, sh); // stern cabin
            return sh;
          }
          ship(-11, 1.5, 0.05, 0xf2e7d0);
          ship(7, 6.5, -0.35, 0xe8dcc0);
          ship(14, -1.5, 0.5, 0xdcc39a);
          // lighthouse corner
          cyl(1.5, 2.0, 9, 12, mat(0xe9d3a3), 21, 4.5, -10, g);
          cyl(1.62, 1.78, 1.6, 12, mat(0xb3402e), 21, 6.4, -10, g);
          vbox(2.2, 1.6, 2.2, M.warmWin, 21, 9.8, -10);
          var lhRoof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.8, 10),
            mat(0x14665a));
          lhRoof.position.set(21, 11.5, -10); lhRoof.castShadow = true; g.add(lhRoof);
          // crates + barrels on the dock
          [[-18, -8.6], [-15.5, -8.2], [2, -8.8], [5, -8.4]].forEach(function (cp) {
            vbox(1.7, 1.7, 1.7, mat(0xa87a44), cp[0], 0.95, cp[1]);
          });
          [[-6, -8.6], [10, -8.6]].forEach(function (bp) {
            cyl(0.65, 0.65, 1.5, 10, mat(0x7a4a26), bp[0], 0.85, bp[1], g);
          });
        } else if (v.id === "equestrian") {
          // ميدان الفروسية: dirt oval track, fence, stables, horses
          var track = new THREE.Mesh(new THREE.RingGeometry(7.5, 12.5, 44),
            new THREE.MeshStandardMaterial({ color: 0x9a6228, roughness: 1,
              depthWrite: false, side: THREE.DoubleSide }));
          track.rotation.x = -Math.PI / 2; track.position.y = 0.07;
          track.scale.set(1.45, 1, 1); g.add(track);
          g.add(flat(17, 10, 0x7a8a42, 0, 0, 0.06));             // infield grass
          for (var fi = 0; fi < 28; fi++) {                        // fence posts
            var fa = fi / 28 * Math.PI * 2;
            cyl(0.09, 0.11, 1.15, 7, mat(0x6b3f24),
              Math.cos(fa) * 18.6, 0.58, Math.sin(fa) * 13.1, g);
            cyl(0.09, 0.11, 1.15, 7, mat(0x6b3f24),
              Math.cos(fa) * 10.4, 0.58, Math.sin(fa) * 7.6, g);
          }
          // stables along the north side
          vbox(20, 3.0, 4.2, mat(0xe9d3a3), 0, 1.5, -13.8);
          var stableRoof = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4),
            mat(0x8a4a1e));
          stableRoof.rotation.y = Math.PI / 4;
          stableRoof.scale.set(15.5, 2.2, 3.6);
          stableRoof.position.set(0, 4.1, -13.8);
          stableRoof.castShadow = true; g.add(stableRoof);
          for (var si = 0; si < 5; si++)
            vbox(2.2, 2.2, 0.18, mat(0x5d3d1e), -7.6 + si * 3.8, 1.1, -11.65);
          function horse(hx, hz, yaw, col) {
            var ho = new THREE.Group(); ho.position.set(hx, 0, hz);
            ho.rotation.y = yaw; g.add(ho);
            box(2.5, 1.05, 0.85, mat(col), 0, 1.35, 0, ho);       // body
            var neck = box(0.55, 1.25, 0.5, mat(col), 1.45, 1.95, 0, ho);
            neck.rotation.z = -0.6;
            box(1.05, 0.42, 0.42, mat(col), 2.05, 2.45, 0, ho);  // head
            box(0.16, 0.5, 0.14, mat(0x3a2410), 1.75, 2.85, 0.16, ho);
            box(0.16, 0.5, 0.14, mat(0x3a2410), 1.75, 2.85, -0.16, ho);
            [[-0.95, 0.3], [0.95, 0.3], [-0.95, -0.3], [0.95, -0.3]]
              .forEach(function (lg) {
                cyl(0.11, 0.09, 1.05, 7, mat(col), lg[0], 0.53, lg[1], ho);
              });
            var tail = box(0.18, 1.2, 0.18, mat(0x3a2410), -1.4, 1.5, 0, ho);
            tail.rotation.z = 0.45;
            box(1.1, 0.22, 1.0, mat(0xb3402e), -0.1, 1.98, 0, ho); // saddle cloth
            return ho;
          }
          horse(-9, 5.5, 0.4, 0x7a4a26);
          horse(6, -6.5, 2.6, 0x4a3220);
          horse(13.5, 3.5, -1.2, 0xa87a44);
          // start banner poles
          cyl(0.12, 0.15, 5.2, 8, mat(0x6b3f24), -16.5, 2.6, 0, g);
          cyl(0.12, 0.15, 5.2, 8, mat(0x6b3f24), -11.5, 2.6, 0, g);
          vbox(5.2, 1.0, 0.14, mat(0x14665a), -14, 4.7, 0);
        } else if (v.id === "dar-shifa") {
          // دار الشفاء: historical mud building, dome, crescent sign
          vbox(15, 6.2, 9, mat(0xe9d3a3), 0, 3.1, -1);
          vbox(15.8, 0.6, 9.8, mat(0xc79a3b), 0, 6.5, -1);
          var dome = new THREE.Mesh(shared.domeGeo, mat(0x14665a));
          dome.scale.set(4.6, 3.4, 4.6); dome.position.set(0, 6.8, -1);
          dome.castShadow = true; g.add(dome);
          cyl(0.09, 0.09, 1.8, 8, mat(0xc79a3b), 0, 10.9, -1, g);
          vbox(6, 3.8, 7, mat(0xdcc39a), -10.5, 1.9, -0.5);       // wing
          vbox(6.6, 0.5, 7.6, mat(0x8a4a1e), -10.5, 4.05, -0.5);
          for (var fy = 0; fy < 2; fy++)
            for (var fx = 0; fx < 6; fx++) {
              if (fy === 0 && fx >= 2 && fx <= 3) continue;       // door arch
              vbox(1.2, 1.5, 0.14, M.warmWin, -5.8 + fx * 2.35,
                1.8 + fy * 2.6, 3.56);
            }
          vbox(3.2, 3.4, 0.3, mat(0x14665a), 0, 1.7, 3.6);        // arched door
          g.add(flat(9, 6, 0xd9c49a, 0, 7.5, 0.07));              // courtyard
          var cres = makeSign("☾", { bg: "rgba(255,253,244,0.97)",
            fg: "#14665a", border: "rgba(20,102,90,0.9)" }, 3.2);
          if (cres) { cres.position.set(0, 12.6, -1); g.add(cres); }
          // herb garden beds + wooden cart (no modern visuals)
          [[-7, 7.5], [7, 7.5], [11.5, 2]].forEach(function (hb) {
            vbox(4.6, 0.5, 2.6, mat(0x6b4a2a), hb[0], 0.25, hb[1]);
            vbox(4.3, 0.55, 2.3, mat(0x3f7a2e), hb[0], 0.62, hb[1]);
          });
          var cart = new THREE.Group(); cart.position.set(6.5, 0, 8.6);
          cart.rotation.y = -0.3; g.add(cart);
          box(3.6, 0.9, 1.9, mat(0x8a653a), 0, 1.05, 0, cart);
          box(3.7, 0.5, 2.0, mat(0xa87a44), 0, 1.65, 0, cart);
          [[-1.2, 1.05], [1.2, 1.05], [-1.2, -1.05], [1.2, -1.05]]
            .forEach(function (wg) {
              var wheel = cyl(0.55, 0.55, 0.18, 12, mat(0x5d3d1e),
                wg[0], 0.55, wg[1], cart);
              wheel.rotation.x = Math.PI / 2;
            });
        }
        // locked marker pill above the venue
        var label = opts.venueLabel ? opts.venueLabel(v) :
          ("🔒 " + (lang === "en" ? v.en : v.ar) + " · " +
            (lang === "en" ? "Coming soon" : "قريبًا"));
        var sign = makeSign(label,
          { bg: "rgba(46,31,14,0.94)", fg: "#f0b35e",
            border: "rgba(217,168,92,0.95)" }, 7.5);
        if (sign) { sign.position.set(c.x, 8.2, c.z); scene.add(sign);
          venueSigns.push({ sign: sign, venue: v }); }
        // invisible hit box over the whole plot for tap picking
        var hit = new THREE.Mesh(new THREE.BoxGeometry(W * 1.15, 9, D * 1.15),
          new THREE.MeshBasicMaterial({ visible: false }));
        hit.position.set(c.x, 4.5, c.z);
        hit.userData.venue = v;
        scene.add(hit); venueHitMeshes.push(hit);
      });
      // Locked game at منارة أَثَر (owner 2026-12-18, like Alasima's
      // Capital Tower game): marker pill at the plaza + tap = locked.
      var monGame = { id: "monument", icon: "🗼", ar: "لعبة منارة أَثَر",
        en: "Athar Minaret Game", gamesAr: ["لعبة منارة أَثَر"],
        gamesEn: ["Athar Minaret Game"], x: 1200, y: 860, locked: true };
      var mgLabel = opts.monumentGameLabel ? opts.monumentGameLabel() :
        ("🔒 " + (lang === "en" ? "Minaret Game · Coming soon" : "لعبة المنارة · قريبًا"));
      var mgSign = makeSign(mgLabel,
        { bg: "rgba(46,31,14,0.94)", fg: "#f0b35e",
          border: "rgba(217,168,92,0.95)" }, 5.2);
      if (mgSign) { mgSign.position.set(5.6, 3.1, 4.4); scene.add(mgSign);
        venueSigns.push({ sign: mgSign, venue: monGame }); }
      var mgHit = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5, 4.6),
        new THREE.MeshBasicMaterial({ visible: false }));
      mgHit.position.set(5.6, 2.5, 4.4);
      mgHit.userData.venue = monGame;
      scene.add(mgHit); venueHitMeshes.push(mgHit);
    }
    function makeSign(text, style, width) {
      var made = makeLabelTexture(THREE, text, style);
      if (!made) return null;
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: made.tex, transparent: true, depthWrite: false,
        depthTest: false })); // labels never sink into terrain/houses
      sp.scale.set(width, width / made.aspect, 1);
      sp.renderOrder = 30;
      return sp;
    }
    function buildCelestial() {
      // stars on the upper dome
      var N = 750, pos = new Float32Array(N * 3);
      for (var i = 0; i < N; i++) {
        var a = hashStr("star-a" + i) * Math.PI * 2;
        var y = 0.14 + hashStr("star-y" + i) * 0.84;
        var r = Math.sqrt(Math.max(0, 1 - y * y)) * 690;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = y * 690;
        pos[i * 3 + 2] = Math.sin(a) * r;
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      stars = new THREE.Points(g, new THREE.PointsMaterial({
        color: 0xf7eed8, size: 1.7, sizeAttenuation: false, transparent: true,
        opacity: 0, depthWrite: false, fog: false }));
      stars.renderOrder = 1;
      scene.add(stars);
      moonMesh = new THREE.Mesh(new THREE.SphereGeometry(6.5, 20, 16),
        new THREE.MeshBasicMaterial({ color: 0xf2ead2, fog: false, transparent: true }));
      scene.add(moonMesh);
      sunMesh = new THREE.Mesh(new THREE.SphereGeometry(8, 20, 16),
        new THREE.MeshBasicMaterial({ color: 0xffd98a, fog: false, transparent: true }));
      scene.add(sunMesh);
    }
    function celestialPos(t, elevation, dist) {
      var ang = Math.PI * (1 - t); // east -> west
      return {
        x: Math.cos(ang) * dist,
        y: 40 + elevation * 380,
        z: -dist * 0.55
      };
    }
    function applyDayNight(next) {
      dn = next || dn;
      if (!scene) return;
      if (skyTex && skyTex.userData.canvas) {
        paintSky(skyTex.userData.canvas, dn);
        skyTex.needsUpdate = true;
      }
      if (scene.fog) {
        scene.fog.color.set(dn.fog);
        scene.fog.near = dn.fogNear; scene.fog.far = dn.fogFar;
      }
      if (hemiLight) {
        hemiLight.color.set(dn.hemiSky);
        hemiLight.groundColor.set(dn.hemiGround);
        hemiLight.intensity = dn.hemiIntensity;
      }
      // directional light = sun by day, moon by night (long warm
      // shadows at dawn/sunset, cool moonlight after dark)
      var body = dn.daylight > 0.03
        ? celestialPos(dn.sunT, Math.max(0.06, dn.sunElevation), 120)
        : celestialPos(dn.moonT, Math.max(0.12, dn.moonElevation), 120);
      if (sunLight) {
        sunLight.color.set(dn.sunColor);
        sunLight.intensity = dn.sunIntensity;
        var s = 62;
        sunLight.position.set(body.x / 120 * s, Math.max(9, body.y / 120 * s),
          body.z / 120 * s + 18);
      }
      if (fillLight) {
        fillLight.color.set(dn.fillColor);
        fillLight.intensity = dn.fillIntensity;
      }
      if (renderer) { renderer.toneMappingExposure = dn.exposure;
        renderer.shadowMap.needsUpdate = true; }
      if (shared.mats && shared.mats.warmWin)
        shared.mats.warmWin.emissiveIntensity = dn.windowGlow;
      if (shared.lampMat) shared.lampMat.emissiveIntensity = dn.lampGlow;
      if (shared.plazaLampMat) shared.plazaLampMat.emissiveIntensity = dn.lampGlow;
      if (shared.doorLampMat) shared.doorLampMat.emissiveIntensity = dn.lampGlow;
      nightLights.forEach(function (pl) { pl.intensity = dn.night * 1.15; });
      tentGlowMats.forEach(function (m) {
        // lantern camp at night + golden tent glow at dawn/sunset
        m.emissiveIntensity = dn.night * 0.38 +
          ((dn.phase === "dawn" || dn.phase === "sunset") ? 0.16 : 0);
      });
      if (shared.blobShadowMat)
        shared.blobShadowMat.opacity = 0.06 + dn.daylight * 0.17;
      if (stars) stars.material.opacity = dn.starOpacity * 0.95;
      if (moonMesh) {
        var mp = celestialPos(dn.moonT, Math.max(0.1, dn.moonElevation), 640);
        moonMesh.position.set(mp.x, mp.y, mp.z);
        moonMesh.material.opacity = Math.min(1, dn.night + 0.25) *
          (dn.phase === "day" ? 0 : 1);
        moonMesh.visible = moonMesh.material.opacity > 0.02;
      }
      if (sunMesh) {
        var sp2 = celestialPos(dn.sunT, Math.max(0.02, dn.sunElevation), 660);
        sunMesh.position.set(sp2.x, sp2.y, sp2.z);
        sunMesh.material.color.set(dn.sunColor);
        sunMesh.material.opacity = dn.phase === "night" ? 0 : 0.55 + dn.daylight * 0.45;
        sunMesh.visible = sunMesh.material.opacity > 0.02;
      }
      // flock visibility is per-frame (periodic crossing)
      if (shared.cloudMat) {
        shared.cloudMat.color.set(dn.phase === "night" ? "#4a5578"
          : dn.phase === "day" ? "#ffffff" : "#f0b490");
        shared.cloudMat.opacity = 0.28 + dn.daylight * 0.27;
      }
    }
    function buildGroundDetails(dummy) {
      function scatter(mesh, count, place) {
        var placed = 0;
        for (var i = 0; i < count; i++) if (place(i, placed)) placed++;
        mesh.count = placed;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        scene.add(mesh);
      }
      // snapped to street intersections of the square grid so the
      // ground details never sit on a house plot or row
      function spot(key, i) {
        var d = opts.districts[i % opts.districts.length];
        var p = to3D(d);
        var cx = Math.floor(hashStr(key + i) * 5) - 2;
        var cz = Math.floor(hashStr(key + "r" + i) * 5) - 2;
        var sx = p.x + (cx + 0.5) * (215 / WORLD_SCALE) +
            (hashStr(key + "jx" + i) - 0.5) * 0.5;
        var sz = p.z + (cz + 0.5) * (200 / WORLD_SCALE) +
            (hashStr(key + "jz" + i) - 0.5) * 0.5;
        var mx = sx * WORLD_SCALE + 1200, my = sz * WORLD_SCALE + 860;
        (opts.premiumPlots || []).forEach(function (pp) {
          if (Math.abs(mx - pp.x) < 165 && Math.abs(my - pp.y) < 135)
            sx += (mx < 1200 ? -3.4 : 3.4); // nudge off the plot
        });
        return { x: sx, z: sz };
      }
      var color = new THREE.Color();
      // garden patches
      var gardens = new THREE.InstancedMesh(new THREE.CircleGeometry(1.1, 18), mat(0x4a6b2f), 42);
      gardens.receiveShadow = true;
      scatter(gardens, 42, function (i, idx) {
        var p = spot("garden", i, 6.5, 27);
        dummy.position.set(p.x, 0.035, p.z);
        dummy.rotation.set(-Math.PI / 2, 0, hashStr("gardenrot" + i) * 3);
        var sc = 0.7 + hashStr("gardens" + i) * 0.8;
        dummy.scale.set(sc, sc, 1); dummy.updateMatrix();
        gardens.setMatrixAt(idx, dummy.matrix); return true;
      });
      // hedges
      var hedges = new THREE.InstancedMesh(new THREE.BoxGeometry(1.25, 0.4, 0.38), mat(0x4a6b2f), 52);
      hedges.castShadow = true; hedges.receiveShadow = true;
      scatter(hedges, 52, function (i, idx) {
        var p = spot("hedge", i, 6, 27.5);
        dummy.position.set(p.x, 0.2, p.z);
        dummy.rotation.set(0, hashStr("hedgerot" + i) * Math.PI, 0);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        hedges.setMatrixAt(idx, dummy.matrix); return true;
      });
      // flowers
      var flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 7), mat(0xffffff), 260);
      scatter(flowers, 260, function (i, idx) {
        var p = spot("flower", i, 5.5, 28);
        dummy.position.set(p.x, 0.12, p.z);
        dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        flowers.setMatrixAt(idx, dummy.matrix);
        flowers.setColorAt(idx, color.setHSL([0, 0.08, 0.13, 0.85, 0.95][i % 5], 0.7, 0.6));
        return true;
      });
      // round trees (trunk + two canopies)
      var NT = 26;
      var tTrunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.15, 1.1, 7),
        mat(0x6b3f24), NT);
      tTrunks.castShadow = true;
      var canopies = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.78, 1),
        mat(0xffffff, { flatShading: true }), NT * 2);
      canopies.castShadow = true; canopies.receiveShadow = true;
      var treeSpots = [];
      scatter(tTrunks, NT, function (i, idx) {
        var p = spot("tree", i, 7, 27);
        treeSpots.push(p);
        dummy.position.set(p.x, 0.55, p.z);
        dummy.rotation.set(0, hashStr("treerot" + i) * 3, 0);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        tTrunks.setMatrixAt(idx, dummy.matrix); return true;
      });
      scatter(canopies, NT, function (i) {
        var p = treeSpots[i];
        dummy.position.set(p.x, 1.55, p.z);
        dummy.rotation.set(0, hashStr("canrot" + i) * 3, 0);
        dummy.scale.set(1, 0.88, 1); dummy.updateMatrix();
        canopies.setMatrixAt(i * 2, dummy.matrix);
        canopies.setColorAt(i * 2, color.setHSL(0.25 + hashStr("canc" + i) * 0.06, 0.5, 0.2 + hashStr("canl" + i) * 0.08));
        dummy.position.set(p.x + 0.42, 1.25, p.z + 0.24);
        dummy.scale.set(0.62, 0.55, 0.62); dummy.updateMatrix();
        canopies.setMatrixAt(i * 2 + 1, dummy.matrix);
        canopies.setColorAt(i * 2 + 1, color.setHSL(0.25 + hashStr("canc2" + i) * 0.06, 0.5, 0.23 + hashStr("canl2" + i) * 0.08));
        return true;
      });
      canopies.count = NT * 2;
    }
    function buildMosque(M) {
      var g = new THREE.Group();
      var p = to3D({ x: 1200, y: 690 }); g.position.set(p.x, 0, p.z);
      var base = box(8.6, 0.22, 7.2, mat(0xb97e3e), 0, 0.11, 0, g);
      base.castShadow = false;
      var mudWall = shared.mats.mud
        ? new THREE.MeshStandardMaterial({ map: shared.mats.mudTex, color: 0xf7ecd4, roughness: 1 })
        : mat(0xf2e7d0);
      var trim = mat(0x177e70, { roughness: 0.55 });
      var goldTrim = mat(0xd9a441, { emissive: 0x6b4a10, emissiveIntensity: 0.35 });
      box(5.2, 2.5, 4.0, mudWall, 0, 1.45, 0, g);
      box(5.5, 0.28, 4.3, trim, 0, 2.82, 0, g);
      box(5.56, 0.12, 4.36, goldTrim, 0, 2.62, 0, g);
      box(5.3, 0.34, 4.1, mat(0xa68a63), 0, 0.32, 0, g); // stone plinth
      var dome = new THREE.Mesh(new THREE.SphereGeometry(1.95, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        mat(0x177e70, { roughness: 0.5 }));
      dome.position.y = 2.95; dome.scale.y = 1.12; dome.castShadow = true; g.add(dome);
      var domeRing = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.09, 8, 36), M.gold);
      domeRing.rotation.x = Math.PI / 2; domeRing.position.y = 2.97; g.add(domeRing);
      [[1.72, 3.55], [1.34, 4.18], [0.86, 4.72]].forEach(function (ring) {
        var torus = new THREE.Mesh(new THREE.TorusGeometry(ring[0], 0.045, 6, 32), goldTrim);
        torus.rotation.x = Math.PI / 2; torus.position.y = ring[1]; g.add(torus);
      });
      cyl(0.05, 0.05, 0.85, 8, M.gold, 0, 5.35, 0, g);
      var crescent = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.075, 8, 24, Math.PI * 1.45), M.gold);
      crescent.position.y = 5.95; crescent.rotation.z = Math.PI * 0.78; g.add(crescent);
      // arches front (south face)
      for (var i = -2; i <= 2; i++) {
        var arch = box(0.62, 1.35, 0.1, i === 0 ? M.teal : M.warmWin, i * 0.98, 0.95, 2.03, g);
        arch.castShadow = false;
        var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.1, 14, 1, false, 0, Math.PI),
          i === 0 ? M.teal : M.warmWin);
        cap.rotation.x = Math.PI / 2; cap.rotation.z = Math.PI / 2;
        cap.position.set(i * 0.98, 1.62, 2.03); g.add(cap);
      }
      // minaret
      var mx = 3.15;
      box(0.95, 5.4, 0.95, mudWall, mx, 2.7, -0.7, g); // square mud minaret
      box(1.15, 0.22, 1.15, mat(0xa87c42), mx, 4.55, -0.7, g);
      var cone = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        mat(0x2e6b60, { roughness: 0.55 }));
      cone.scale.y = 1.3; cone.position.set(mx, 5.42, -0.7); cone.castShadow = true; g.add(cone);
      box(0.3, 0.62, 0.08, M.warmWin, mx, 3.9, -0.2, g);
      var finial = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), M.gold);
      finial.position.set(mx, 6.42, -0.7); g.add(finial);
      // twin minaret (open-world grand mosque) + trim bands on both
      [-mx, mx].forEach(function (tx) {
        if (tx < 0) {
          box(0.95, 5.4, 0.95, mudWall, tx, 2.7, -0.7, g);
          box(1.15, 0.22, 1.15, trim, tx, 4.55, -0.7, g);
          var cone2 = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
            mat(0x177e70, { roughness: 0.5 }));
          cone2.scale.y = 1.3; cone2.position.set(tx, 5.42, -0.7);
          cone2.castShadow = true; g.add(cone2);
          box(0.3, 0.62, 0.08, M.warmWin, tx, 3.9, -0.2, g);
          var fin2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), M.gold);
          fin2.position.set(tx, 6.42, -0.7); g.add(fin2);
        }
        box(1.05, 0.16, 1.05, trim, tx, 3.35, -0.7, g);
        box(1.05, 0.16, 1.05, goldTrim, tx, 1.7, -0.7, g);
      });
      // corner domes
      [[-2.25, -1.55], [2.25, -1.55], [-2.25, 1.55]].forEach(function (c) {
        var d2 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.teal);
        d2.position.set(c[0], 2.95, c[1]); d2.castShadow = true; g.add(d2);
      });
      // entrance portico: marble columns + entablature (open-world)
      [-1.9, -0.65, 0.65, 1.9].forEach(function (cx) {
        box(0.34, 0.22, 0.34, mat(0xd9c49a), cx, 0.32, 2.55, g);
        box(0.24, 1.85, 0.24, mat(0xf2e7d0), cx, 1.32, 2.55, g);
        box(0.36, 0.18, 0.36, trim, cx, 2.32, 2.55, g);
      });
      box(4.7, 0.26, 1.15, mat(0xf2e7d0), 0, 2.55, 2.55, g);
      box(4.85, 0.14, 1.3, trim, 0, 2.74, 2.55, g);
      box(4.85, 0.08, 1.3, goldTrim, 0, 2.4, 2.55, g);
      // sahn courtyard: stone slab, low walls, gate with gold finials
      var sahn = box(9.0, 0.07, 3.4, mat(0xd9c49a), 0, 0.16, 4.35, g);
      sahn.castShadow = false;
      var sahnDia = box(1.5, 0.05, 1.5, trim, 0, 0.21, 4.35, g);
      sahnDia.rotation.y = Math.PI / 4; sahnDia.castShadow = false;
      [[-3.35, 5.95, 2.3], [3.35, 5.95, 2.3]].forEach(function (wseg) {
        box(wseg[2], 0.55, 0.24, mat(0xd9c49a), wseg[0], 0.42, wseg[1], g);
        box(wseg[2], 0.12, 0.34, trim, wseg[0], 0.75, wseg[1], g);
      });
      [-4.5, 4.5].forEach(function (wx) {
        box(0.24, 0.55, 3.4, mat(0xd9c49a), wx, 0.42, 4.35, g);
        box(0.34, 0.12, 3.4, trim, wx, 0.75, 4.35, g);
      });
      [-1.55, 1.55].forEach(function (gx) {
        box(0.42, 2.1, 0.42, trim, gx, 1.2, 5.95, g);
        box(0.56, 0.16, 0.56, goldTrim, gx, 2.32, 5.95, g);
        var gfin = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), M.gold);
        gfin.position.set(gx, 2.66, 5.95); g.add(gfin);
        var glamp = box(0.26, 0.38, 0.26,
          mat(0xffd98a, { emissive: 0xffd98a, emissiveIntensity: dn.lampGlow }),
          gx * 0.72, 1.72, 6.05, g);
        glamp.castShadow = false;
        if (!shared.doorLampMat) shared.doorLampMat = glamp.material;
      });
      box(3.7, 0.3, 0.4, trim, 0, 2.32, 5.95, g);
      box(3.7, 0.1, 0.44, goldTrim, 0, 2.12, 5.95, g);
      scene.add(g); mosqueGroup = g;
      var sign = makeSign("" + opts.mosqueLabel(),
        { bg: "rgba(46,31,14,0.94)", fg: "#f0b35e", border: "rgba(217,168,92,0.9)" }, 4.2);
      if (sign) { sign.position.set(p.x, 7.9, p.z); scene.add(sign); }
      shared.mosqueSign = sign;
    }
    function buildStall(x, z, s, colorA, colorB, ghost) {
      var g = new THREE.Group(); g.position.set(x, 0, z);
      g.rotation.y = hashStr("stall" + x + z) * 0.7 - 0.35;
      var ghostMat = ghost ? new THREE.MeshStandardMaterial({ color: 0xa8662e,
        transparent: true, opacity: 0.42, roughness: 1, depthWrite: false }) : null;
      box(2.0 * s, 0.95 * s, 1.25 * s, ghostMat || mat(0xa87c42), 0, 0.48 * s, 0, g);
      if (!ghost) {
        ["#a85424", "#8f4520", "#b98a4c", "#7a4a26"].forEach(function (c, i) {
          var goods = new THREE.Mesh(new THREE.SphereGeometry(0.2 * s, 10, 8),
            mat(parseInt(c.slice(1), 16)));
          goods.position.set((-0.66 + i * 0.44) * s, 1.05 * s, 0.28 * s);
          goods.castShadow = true; g.add(goods);
        });
      }
      [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]].forEach(function (c) {
        cyl(0.045 * s, 0.045 * s, 1.85 * s, 8, ghostMat || shared.mats.brown,
          c[0] * s, 0.92 * s, c[1] * s, g);
      });
      for (var aw2 = 0; aw2 < 6; aw2++) {
        var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42 * s, 0.09 * s, 1.8 * s),
          ghost ? ghostMat : mat(aw2 % 2 ? 0xf2e7d0 : 0xb3402e, { side: THREE.DoubleSide }));
        stripe.position.set(-1.05 * s + aw2 * 0.42 * s, 1.95 * s, 0);
        stripe.rotation.x = 0.16; stripe.castShadow = !ghost; g.add(stripe);
      }
      scene.add(g); return g;
    }
    function buildWell(x, z, s, ghost) {
      var g = new THREE.Group(); g.position.set(x, 0, z);
      var ghostMat = ghost ? new THREE.MeshStandardMaterial({ color: 0xa8662e,
        transparent: true, opacity: 0.42, roughness: 1, depthWrite: false }) : null;
      var ringW = cyl(1.05 * s, 1.18 * s, 0.72 * s, 18, ghostMat || mat(0xa98a68), 0, 0.36 * s, 0, g);
      ringW.material = ghostMat || mat(0xa98a68, { side: THREE.DoubleSide });
      var water = new THREE.Mesh(new THREE.CircleGeometry(0.85 * s, 18),
        ghostMat || mat(0x2e6486, { roughness: 0.15 }));
      water.rotation.x = -Math.PI / 2; water.position.y = 0.58 * s; g.add(water);
      cyl(0.07 * s, 0.085 * s, 1.95 * s, 8, ghostMat || shared.mats.brown, -1.05 * s, 0.98 * s, 0, g);
      cyl(0.07 * s, 0.085 * s, 1.95 * s, 8, ghostMat || shared.mats.brown, 1.05 * s, 0.98 * s, 0, g);
      var beam = cyl(0.065 * s, 0.065 * s, 2.3 * s, 8, ghostMat || mat(0x8a5a2b), 0, 1.9 * s, 0, g);
      beam.rotation.z = Math.PI / 2;
      if (!ghost) {
        var rope = cyl(0.018 * s, 0.018 * s, 0.75 * s, 6, shared.mats.brown, 0, 1.52 * s, 0, g);
        var bucket = cyl(0.21 * s, 0.16 * s, 0.32 * s, 10, mat(0x8a5a2b), 0, 1.05 * s, 0, g);
        var pulley = cyl(0.16 * s, 0.16 * s, 0.09 * s, 12, mat(0x5d3d1e), 0, 1.9 * s, 0, g);
        pulley.rotation.x = Math.PI / 2;
        if (!wellAnim) wellAnim = { bucket: bucket, rope: rope,
          pulley: pulley, beam: beam, s: s, x: x, z: z };
      }
      scene.add(g); return g;
    }
    function buildPalm(x, z, s) {
      var g = new THREE.Group(); g.position.set(x, 0, z);
      var lean = (hashStr("palmlean" + x + z) - 0.5) * 0.22;
      var trunk = cyl(0.09 * s, 0.15 * s, 2.5 * s, 8, mat(0x7a4a26), 0, 1.25 * s, 0, g);
      trunk.rotation.z = lean;
      var crown = new THREE.Group();
      crown.position.set(Math.sin(-lean) * 2.4 * s * -1, 2.55 * s, 0);
      var frondGeo = shared.frondGeo;
      for (var i = 0; i < 8; i++) {
        var frond = new THREE.Mesh(frondGeo, shared.mats.palmLeaf);
        var a = (i / 8) * Math.PI * 2;
        frond.position.set(Math.cos(a) * 0.75 * s, 0.12 * s, Math.sin(a) * 0.75 * s);
        frond.rotation.set(Math.sin(a) * 0.85, -a, -Math.cos(a) * 0.85);
        frond.scale.setScalar(s); frond.castShadow = true;
        crown.add(frond);
      }
      for (var dI = 0; dI < 3; dI++) {
        var date = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 8, 8), shared.mats.gold);
        date.position.set((dI - 1) * 0.22 * s, -0.22 * s, 0.12 * s);
        crown.add(date);
      }
      g.add(crown); scene.add(g);
      palms.push({ crown: crown, phase: hashStr("palm" + x + z) * 6.28 });
      return g;
    }
    // 10 premium plots: golden outlined empty land in the centre with
    // a translucent ghost of the grander premium house (dome + tower
    // + garden + gold sign) previewing opts.premiumStyle until sold.
    function buildPremiumPlots(M) {
      premiumGroup = new THREE.Group();
      premiumHitMeshes = []; premiumSigns = [];
      var style = opts.premiumStyle || {};
      // Premium plots 260x200 map units; ghost house footprint
      // 2.76x2.38 = 2x a normal house (~1.95x1.68) by area.
      var PW = (style.plotW || 260) / WORLD_SCALE;
      var PH = (style.plotH || 200) / WORLD_SCALE;
      var ghostWall = new THREE.MeshStandardMaterial({ color: 0xe3b45e,
        transparent: true, opacity: 0.55, roughness: 0.7, depthWrite: false });
      var ghostTeal = new THREE.MeshStandardMaterial({ color: 0x14524b,
        transparent: true, opacity: 0.6, roughness: 0.6, depthWrite: false });
      var goldLine = new THREE.MeshBasicMaterial({ color: 0xc79a3b });
      var courtMat = new THREE.MeshStandardMaterial({ color: 0xe9d9ae,
        transparent: true, opacity: 0.85, roughness: 1, depthWrite: false });
      var gardenMat = new THREE.MeshStandardMaterial({ color: 0x5f6b3a,
        transparent: true, opacity: 0.8, roughness: 1, depthWrite: false });
      (opts.premiumPlots || []).forEach(function (plot) {
        var p = to3D(plot);
        var g = new THREE.Group(); g.position.set(p.x, 0, p.z);
        // courtyard slab + golden plot outline
        var court = new THREE.Mesh(shared.boxGeo, courtMat);
        court.scale.set(PW - 0.25, 0.05, PH - 0.25);
        court.position.y = 0.035; court.receiveShadow = true; g.add(court);
        [[0, -PH / 2, PW, 0.1], [0, PH / 2, PW, 0.1],
         [-PW / 2, 0, 0.1, PH], [PW / 2, 0, 0.1, PH]].forEach(function (e) {
          var edge = new THREE.Mesh(shared.boxGeo, goldLine);
          edge.scale.set(e[2], 0.08, e[3]); edge.position.set(e[0], 0.07, e[1]);
          g.add(edge);
        });
        // garden beds + small palms in the front corners
        [-1, 1].forEach(function (side) {
          var bed = new THREE.Mesh(new THREE.CircleGeometry(0.68, 20), gardenMat);
          bed.rotation.x = -Math.PI / 2;
          bed.position.set(side * (PW / 2 - 0.8), 0.06, PH / 2 - 0.7);
          bed.scale.y = 0.72; g.add(bed);
          var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.05, 7), M.brown);
          trunk.position.set(side * (PW / 2 - 0.8), 0.55, PH / 2 - 0.7); g.add(trunk);
          for (var i = 0; i < 5; i++) {
            var a = i / 5 * Math.PI * 2;
            var frond = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.9, 5), gardenMat);
            frond.position.set(side * (PW / 2 - 0.8) + Math.cos(a) * 0.38, 1.22,
              PH / 2 - 0.7 + Math.sin(a) * 0.38);
            frond.rotation.set(Math.sin(a) * 1.05, 0, -Math.cos(a) * 1.05);
            g.add(frond);
          }
          [-0.32, 0.06, 0.36].forEach(function (o) {
            var flower = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), M.gold);
            flower.position.set(side * (PW / 2 - 0.8) + o, 0.13, PH / 2 - 0.42);
            g.add(flower);
          });
        });
        // ghost grander house at the back of the plot
        var hz = -PH / 2 + 1.32;
        var body = new THREE.Mesh(shared.boxGeo, ghostWall);
        body.scale.set(2.76, 1.9, 2.38); body.position.set(-0.25, 0.95, hz); g.add(body);
        var roof = new THREE.Mesh(shared.boxGeo, ghostTeal);
        roof.scale.set(2.96, 0.18, 2.58); roof.position.set(-0.25, 1.98, hz); g.add(roof);
        [[1.7, 0.34], [1.3, 0.34], [0.85, 0.32]].forEach(function (st, sI) {
          var step = new THREE.Mesh(shared.boxGeo, ghostTeal);
          step.scale.set(st[0], st[1], st[0]);
          step.position.set(-0.45, 2.24 + sI * 0.34, hz); g.add(step);
        });
        var band = new THREE.Mesh(shared.boxGeo, ghostTeal);
        band.scale.set(2.86, 0.14, 2.48); band.position.set(-0.25, 1.82, hz); g.add(band);
        for (var mi2 = 0; mi2 < 6; mi2++) {
          var mer = new THREE.Mesh(shared.boxGeo, ghostWall);
          mer.scale.set(0.24, 0.26, 0.18);
          mer.position.set(-1.5 + mi2 * 0.5, 2.2, hz + 1.28); g.add(mer);
        }
        var finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), M.gold);
        finial.position.set(-0.45, 3.45, hz); g.add(finial);
        var tower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 3.1, 10), ghostWall);
        tower.position.set(1.3, 1.55, hz - 0.25); g.add(tower);
        var cone = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.05, 10), ghostTeal);
        cone.position.set(1.3, 3.62, hz - 0.25); g.add(cone);
        var door = new THREE.Mesh(shared.boxGeo, ghostTeal);
        door.scale.set(0.65, 1.2, 0.08); door.position.set(-0.45, 0.6, hz + 1.23); g.add(door);
        [-1.18, 0.28].forEach(function (wx) {
          var win = new THREE.Mesh(shared.boxGeo, M.warmWin);
          win.scale.set(0.38, 0.48, 0.07); win.position.set(wx, 1.35, hz + 1.23); g.add(win);
        });
        // gold sign, always visible
        var sign = makeSign(opts.premiumLabel ? opts.premiumLabel(plot) : "⭐ Premium " + plot.n,
          { bg: "rgba(46,31,14,0.94)", fg: "#f0b35e", border: "rgba(217,168,92,0.95)" }, 3.6);
        if (sign) {
          sign.position.set(p.x, 4.9, p.z);
          sign.renderOrder = 26;
          premiumSigns.push({ sprite: sign, plot: plot });
          scene.add(sign);
        }
        // invisible tap target over the whole enlarged plot
        var hit = new THREE.Mesh(shared.boxGeo,
          new THREE.MeshBasicMaterial({ visible: false }));
        hit.scale.set(PW + 0.3, 4.2, PH + 0.3); hit.position.set(p.x, 1.8, p.z);
        hit.userData.premiumPlot = plot;
        premiumHitMeshes.push(hit); scene.add(hit);
        premiumGroup.add(g);
      });
      scene.add(premiumGroup);
    }
    function rebuildPremiumSigns() {
      premiumSigns.forEach(function (item) {
        var pos = item.sprite.position.clone();
        scene.remove(item.sprite);
        var sign = makeSign(opts.premiumLabel ? opts.premiumLabel(item.plot)
            : "⭐ Premium " + item.plot.n,
          { bg: "rgba(46,31,14,0.94)", fg: "#f0b35e", border: "rgba(217,168,92,0.95)" }, 3.6);
        if (sign) {
          sign.position.copy(pos); sign.renderOrder = 26;
          item.sprite = sign; scene.add(sign);
        }
      });
    }
    function ghostSign(text, x, y, z) {
      var s = makeSign(text, { bg: "rgba(46,31,14,0.9)", fg: "#f0b35e", border: "rgba(217,168,92,0.8)" }, 4.4);
      if (s) { s.position.set(x, y, z); scene.add(s); }
      return s;
    }
    function buildMilestones(M) {
      var count = houses.length, names = opts.milestoneNames();
      shared.milestoneSigns = [];
      // grand market (100)
      var gm = to3D({ x: 2100, y: 920 });
      buildStall(gm.x, gm.z, 1.7, "#8F4520", "#E09A3E", count < opts.milestones[0]);
      if (count < opts.milestones[0]) shared.milestoneSigns.push(
        ghostSign("" + names[0] + " · " + opts.milestones[0], gm.x, 4.6, gm.z));
      // great well (500)
      var gw = to3D({ x: 330, y: 1480 });
      buildWell(gw.x, gw.z, 1.7, count < opts.milestones[1]);
      if (count < opts.milestones[1]) shared.milestoneSigns.push(
        ghostSign("" + names[1] + " · " + opts.milestones[1], gw.x, 5.2, gw.z));
      // village wall (1000): square perimeter, ghost-dashed while locked
      var wallLocked = count < opts.milestones[2];
      var segCount = wallLocked ? 42 : 84;
      var wall = new THREE.InstancedMesh(shared.boxGeo,
        wallLocked ? new THREE.MeshStandardMaterial({ color: 0xa8662e,
          transparent: true, opacity: 0.4, roughness: 1, depthWrite: false })
          : mat(0xb45f26), segCount);
      var dummy = new THREE.Object3D();
      var WX = 24.5, WZ = 17.5, per = 2 * (2 * WX + 2 * WZ);
      for (var i = 0; i < segCount; i++) {
        var dist = (i / segCount) * per, wx, wz, wyaw;
        if (dist < 2 * WX) { wx = -WX + dist; wz = -WZ; wyaw = 0; }
        else if (dist < 2 * WX + 2 * WZ) { wx = WX; wz = -WZ + (dist - 2 * WX); wyaw = Math.PI / 2; }
        else if (dist < 4 * WX + 2 * WZ) { wx = WX - (dist - 2 * WX - 2 * WZ); wz = WZ; wyaw = 0; }
        else { wx = -WX; wz = WZ - (dist - 4 * WX - 2 * WZ); wyaw = Math.PI / 2; }
        dummy.position.set(wx, 0.85, wz);
        dummy.rotation.set(0, wyaw, 0);
        dummy.scale.set(per / segCount + 0.15, 1.7, 0.55); dummy.updateMatrix();
        wall.setMatrixAt(i, dummy.matrix);
      }
      wall.castShadow = !wallLocked; wall.receiveShadow = true;
      scene.add(wall);
      if (wallLocked) shared.milestoneSigns.push(ghostSign(
        "" + names[2] + " · " + opts.milestones[2], 0, 3.4, WZ));
      // oasis (5000)
      var oa = to3D({ x: 2130, y: 1440 });
      var pond = new THREE.Mesh(new THREE.CircleGeometry(3.4, 30),
        new THREE.MeshStandardMaterial({ color: 0x1f6b5e, roughness: 0.25,
          transparent: true, opacity: count < opts.milestones[3] ? 0.42 : 0.92,
          depthWrite: false }));
      pond.rotation.x = -Math.PI / 2; pond.position.set(oa.x, 0.05, oa.z);
      pond.scale.y = 0.62; scene.add(pond);
      buildPalm(oa.x - 3.2, oa.z - 0.6, 1.15); buildPalm(oa.x + 3.3, oa.z - 0.4, 1.05);
      if (count < opts.milestones[3]) shared.milestoneSigns.push(
        ghostSign("" + names[3] + " · " + opts.milestones[3], oa.x, 4.2, oa.z));
    }

    function disposeGroup(group) {
      if (!group) return;
      group.traverse(function (o) {
        if (o.geometry && !o.userData.sharedGeo) o.geometry.dispose();
        if (o.material && o.userData.ownMat) {
          if (o.material.map && o.userData.ownTex) o.material.map.dispose();
          o.material.dispose();
        }
      });
      scene.remove(group);
    }
    function labelSprite(house, isSel) {
      var text = house.username === "nooralawwaleen"
        ? "" + opts.noorHouseLabel() + " · " + (Number(house.plot_index) || 0)
        : (house.founding ? "⭐ @" : "@") + house.username +
          " · " + (Number(house.plot_index) || 0);
      var key = text + "|" + (isSel ? "sel" : "std") + "|t" + (house.style_tier || 0);
      var made = labelCache[key];
      if (!made) {
        made = makeLabelTexture(THREE, text, isSel
          ? { bg: "#C79A3B", fg: "#2E1F0E", border: "rgba(107,63,36,0.7)" }
          : (house.style_tier || 0) >= 4
            ? { bg: "#7A5A12", fg: "#FFE9A8", border: "#FFD766" }
          : (house.style_tier || 0) >= 1
            ? { bg: "#C79A3B", fg: "#2E1F0E", border: "rgba(107,63,36,0.7)" }
          : house.username === "nooralawwaleen"
            ? { bg: "#174F4A", fg: "#F7EED8", border: "rgba(199,154,59,0.85)" } : {});
        if (!made) return null;
        var keys = Object.keys(labelCache);
        if (keys.length > 160) { // LRU-ish cap for hundreds of houses
          var old = keys[0];
          if (labelCache[old] && labelCache[old].tex) labelCache[old].tex.dispose();
          delete labelCache[old];
        }
        labelCache[key] = made;
      }
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: made.tex, transparent: true, depthWrite: false, depthTest: false }));
      sp.userData.ownMat = true;
      // Always readable at overview for the current village size; the
      // per-frame label pass shrinks/fades the far ones as it grows.
      var w = isSel ? 4.2 : 3.55;
      sp.scale.set(w, w / made.aspect, 1);
      sp.renderOrder = isSel ? 30 : 25;
      return sp;
    }
    function buildHouses() {
      disposeGroup(houseGroup); disposeGroup(labelGroup); disposeGroup(flagGroup);
      houseGroup = new THREE.Group(); labelGroup = new THREE.Group();
      flagGroup = new THREE.Group(); flags = []; labels = {};
      var n = houses.length;
      if (!n) { scene.add(houseGroup); return; }
      var dummy = new THREE.Object3D();
      // Open-world identity (2026-12-16): saturated mud walls
      // (MUD d29a58/c78a4a/dda763/bf7f42/d8a55e in the texture,
      // light warm tints here), accent band + merlons, stepped dome.
      var MUD = [0xf2d492, 0xe8bc72, 0xf7e3ae, 0xe0a85e, 0xf0d8a0, 0xdca868];
      var MUDROOF = [0x9a7448, 0x8a653a, 0xa87f4c, 0x7a5630];
      var ACCENTS = [0x177e70, 0xb3402e, 0xc98f2e, 0x2e5f8a, 0x7a4a6b, 0x14665a];
      function pickHex(list, key) {
        return list[Math.floor(hashStr(key) * list.length) % list.length];
      }
      function inst(geo, material, count, shadow) {
        var m = new THREE.InstancedMesh(geo, material, Math.max(1, count));
        m.castShadow = shadow !== false; m.receiveShadow = true;
        m.userData.sharedGeo = true;
        houseGroup.add(m); return m;
      }
      var body = inst(shared.boxGeo, shared.mats.mud, n);
      var plinth = inst(shared.boxGeo, mat(0xa98a68), n);
      var slab = inst(shared.boxGeo, mat(0xffffff), n);
      var parapet = inst(shared.boxGeo, mat(0xffffff), n * 4);
      var upper = inst(shared.boxGeo, shared.mats.mud, n);
      var drum = inst(new THREE.CylinderGeometry(0.5, 0.54, 0.26, 18), mat(0xffffff), n);
      var domeStep = inst(shared.boxGeo, mat(0xffffff), n * 3);
      var accentBand = inst(shared.boxGeo, mat(0xffffff), n * 4, false);
      var cornerStone = inst(shared.boxGeo, mat(0xffffff), n * 8, false);
      var merlon = inst(shared.boxGeo, mat(0xffffff), n * 10, false);
      var awning = inst(shared.boxGeo, mat(0xffffff), n * 6, false);
      var awnPost = inst(shared.boxGeo, mat(0x6b4423), n * 2, false);
      var doorLamp = inst(shared.boxGeo,
        mat(0xffd98a, { emissive: 0xffd98a, emissiveIntensity: dn.lampGlow }), n * 2, false);
      shared.doorLampMat = doorLamp.material;
      var lampCap = inst(shared.boxGeo, mat(0xa8741f), n * 2, false);
      var stepStone = inst(shared.boxGeo, mat(0xd9c49a), n * 3, false);
      var pot = inst(shared.boxGeo, mat(0xffffff), n * 2, false);
      var signBoard = inst(shared.boxGeo, mat(0x5d3d1e), n, false);
      var roofRunner = inst(shared.boxGeo, mat(0xffffff), n * 2, false);
      var door = inst(shared.doorGeo, mat(0xffffff, { side: THREE.DoubleSide }), n, false);
      var tower = inst(shared.boxGeo, mat(0xffffff), n * 2);
      var towerDome = inst(shared.domeGeo, mat(0xc79a3b,
        { emissive: 0x8a6414, emissiveIntensity: 0.35 }), n * 2);
      var garden = inst(shared.boxGeo, mat(0x556b2f), n, false);
      var fountain = inst(new THREE.CylinderGeometry(0.34, 0.42, 0.3, 14),
        mat(0x2e7d8c, { roughness: 0.3 }), n, false);
      var carpet = inst(shared.boxGeo, mat(0x9b2c2c), n, false);
      var gate = inst(shared.boxGeo, mat(0xc79a3b,
        { emissive: 0x8a6414, emissiveIntensity: 0.3 }), n * 3, false);
      var trunk = inst(new THREE.CylinderGeometry(0.07, 0.1, 0.9, 7),
        mat(0x6b3f24), n, false);
      var canopy = inst(new THREE.SphereGeometry(0.55, 10, 8),
        mat(0x5f7a35), n, false);
      var tentGeo = new THREE.ConeGeometry(0.78, 1, 4);
      tentGeo.rotateY(Math.PI / 4);
      var tent = inst(tentGeo, mat(0xffffff, { flatShading: true,
        emissive: 0xff9a3c, emissiveIntensity: 0 }), n);
      tentGlowMats.push(tent.material);
      var tentCap = inst(tentGeo, mat(0xffffff, { flatShading: true }), n, false);
      var doorFrame = inst(shared.boxGeo, mat(0x8a6a44), n);
      var lintel = inst(shared.boxGeo, shared.mats.brown, n);
      var win = inst(shared.winGeo, shared.mats.warmWin, n * 4, false);
      var winFrame = inst(shared.boxGeo, mat(0x8a6a44), n * 4);
      var beam = inst(shared.beamGeo, mat(0x6b3f24), n * 5, false);
      var court = inst(shared.boxGeo, mat(0xffffff), n * 2);
      var star = inst(new THREE.OctahedronGeometry(0.17),
        mat(0xc79a3b, { emissive: 0x9a741f, emissiveIntensity: 0.55 }), n, false);
      var plotRing = inst(new THREE.RingGeometry(1.15, 1.32, 4),
        new THREE.MeshBasicMaterial({ color: 0x8a5a2b, transparent: true, opacity: 0.5,
          side: THREE.DoubleSide, depthWrite: false }), 16, false);
      plotRing.receiveShadow = false;
      var color = new THREE.Color();
      var HIDE = [0, -5, 0, 0.001, 0.001, 0.001];
      houses.forEach(function (house, i) {
        var p = to3D(opts.housePos(house));
        var big = house.username === "nooralawwaleen";
        // Wider, shorter proportions so each house reads as a house.
        var w = big ? 3.2 : 2.3 + hashStr(house.username + "#w") * 0.4;
        var h = big ? 2.1 : 1.55 + hashStr(house.username + "#h") * 0.35;
        var d = w * (0.82 + hashStr(house.username + "#dep") * 0.1);
        var yaw = 0; // square grid: every house faces its street
        var hs = house.house_style || {};
        var tier = Math.max(0, Math.min(4, Number(house.style_tier) || 0));
        var isDome = big || (hs.roof ? hs.roof === "dome"
          : hashStr(house.username + "#d") > 0.58);
        house._p3 = { x: p.x, z: p.z, w: w, h: h, yaw: yaw };
        function place(mesh, idx, lx, ly, lz, sx, sy, sz, extraYaw) {
          var cos = Math.cos(yaw), sin = Math.sin(yaw);
          dummy.position.set(p.x + lx * cos + lz * sin, ly, p.z - lx * sin + lz * cos);
          dummy.rotation.set(0, yaw + (extraYaw || 0), 0);
          dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
          mesh.setMatrixAt(idx, dummy.matrix);
        }
        function hide(mesh, idx) { place(mesh, idx, HIDE[0], HIDE[1], HIDE[2], HIDE[3], HIDE[4], HIDE[5]); }
        var wallMap = { sand: 0xf0dcb0, cream: 0xf9efd6, rose: 0xe8a184,
          olive: 0xc4c79b, clay: 0xe0aa72 };
        var mudCol = wallMap[hs.wall] || pickHex(MUD, house.username);
        var accent = big ? 0x177e70
          : ACCENTS[Math.floor(hashStr(house.username + "#acc") * ACCENTS.length) % ACCENTS.length];
        // Evolution stage (owner 2026-12-18): all houses reset to
        // tent; days counted from 2026-12-18 only (server/device).
        var evoDays = Number(house.participation_days) || 0;
        var evoStage = house.reserved ? 0
          : evoDays >= 20 ? 4 : evoDays >= 10 ? 3 : evoDays >= 5 ? 2
          : evoDays >= 2 ? 1 : 0;
        var isTent = evoStage === 0 && tier === 0;
        if (isTent) {
          // Same tent family as the 60,000 waiting tents (58x48 units,
          // ridge 0.62x width), only slightly larger; flag+label mark it.
          var tw = big ? 1.56 : 1.32, td = big ? 1.32 : 1.12;
          var tentH = tw * 0.62;
          place(plinth, i, 0, 0.03, 0, tw * 1.5, 0.06, td * 1.5);
          place(tent, i, 0, tentH / 2 + 0.05, 0, tw, tentH, td);
          tent.setColorAt(i, color.setHex(big ? 0xf2e7d0 : 0xe8dcc0));
          place(tentCap, i, 0, tentH * 0.82 + 0.05, 0,
            tw * 0.4, tentH * 0.38, td * 0.4);
          tentCap.setColorAt(i, color.setHex(accent));
          // slanted door flap on the street face
          dummy.position.set(p.x, 0.34, p.z + td * 0.4);
          dummy.rotation.set(-0.52, 0, 0);
          dummy.scale.set(0.48, 0.72, 1); dummy.updateMatrix();
          door.setMatrixAt(i, dummy.matrix);
          door.setColorAt(i, color.setHex(0x5d3d1e));
          place(carpet, i, 0, 0.02, td / 2 + 0.6, 0.6, 0.04, 1.1);
          [-0.6, 0.6].forEach(function (lx, lI) {
            place(doorLamp, i * 2 + lI, lx, 0.6, td / 2 + 0.28, 0.18, 0.28, 0.18);
            place(lampCap, i * 2 + lI, lx, 0.8, td / 2 + 0.28, 0.26, 0.08, 0.26);
          });
          for (var stp2 = 0; stp2 < 3; stp2++)
            place(stepStone, i * 3 + stp2, 0, 0.02,
              td / 2 + 1.3 + stp2 * 0.48, 0.68 - stp2 * 0.1, 0.04, 0.4);
          place(pot, i * 2, 0.8, 0.18, td / 2 + 0.32, 0.32, 0.36, 0.32);
          pot.setColorAt(i * 2, color.setHex(0xa85f38));
          place(pot, i * 2 + 1, -0.8, 0.14, td / 2 + 0.3, 0.26, 0.28, 0.26);
          pot.setColorAt(i * 2 + 1, color.setHex(0x96532f));
          if (hs.tree && hs.tree !== "none") {
            place(trunk, i, tw * 0.95, 0.28, td / 2 + 0.2, 0.6, 0.6, 0.6);
            place(canopy, i, tw * 0.95, hs.tree === "palm" ? 0.72 : 0.6,
              td / 2 + 0.2, hs.tree === "palm" ? 0.7 : 0.55,
              hs.tree === "palm" ? 0.32 : 0.55, hs.tree === "palm" ? 0.7 : 0.55);
            canopy.setColorAt(i, color.setHex(hs.tree === "palm" ? 0x4f7a35 : 0x77894e));
          } else { hide(trunk, i); hide(canopy, i); }
          if (house.founding)
            place(star, i, tw * 0.42, tentH + 0.3, td * 0.3, 0.7, 0.7, 0.7);
          else hide(star, i);
          [[body,1],[slab,1],[parapet,4],[upper,1],[drum,1],[domeStep,3],
           [accentBand,4],[cornerStone,8],[merlon,10],[awning,6],[awnPost,2],
           [signBoard,1],[roofRunner,2],[doorFrame,1],[lintel,1],[win,4],
           [winFrame,4],[beam,5],[court,2],[tower,2],[towerDome,2],
           [garden,1],[fountain,1],[gate,3]].forEach(function (mm) {
            for (var hi = 0; hi < mm[1]; hi++) hide(mm[0], i * mm[1] + hi);
          });
          house._tentTop = tentH + 0.05;
        } else {
        hide(tent, i); hide(tentCap, i);
        // Evolution visuals: 1 mud hut (small), 2 mud house,
        // 3 two-storey (taller + upper room), 4 grand house.
        if (evoStage === 1) { w *= 0.82; h *= 0.82; d *= 0.82; }
        if (evoStage === 3) { h *= 1.4; }
        if (evoStage === 4) { w *= 1.22; h *= 1.32; d *= 1.15; isDome = true; accent = 0xc79a3b; }
        house._p3 = { x: p.x, z: p.z, w: w, h: h, yaw: yaw };
        // stone plinth + mud-brick body
        place(plinth, i, 0, 0.09, 0, w * 1.06, 0.18, d * 1.06);
        place(body, i, 0, h / 2 + 0.14, 0, w, h, d);
        body.setColorAt(i, color.setHex(mudCol));
        var top = h + 0.14;
        // roof terrace + parapet + accent caps + merlons on every
        // house (open-world shape), stepped dome on dome houses.
        place(slab, i, 0, top + 0.06, 0, w * 1.08, 0.14, d * 1.08);
        slab.setColorAt(i, color.setHex(pickHex(MUDROOF, house.username + "#roof")));
        var par = [[0, d / 2 + 0.02, w + 0.12, 0], [0, -d / 2 - 0.02, w + 0.12, 0],
                   [w / 2 + 0.02, 0, d + 0.12, Math.PI / 2], [-w / 2 - 0.02, 0, d + 0.12, Math.PI / 2]];
        par.forEach(function (e, eI) {
          place(parapet, i * 4 + eI, e[0], top + 0.28, e[1], e[2], 0.3, 0.14, e[3]);
          parapet.setColorAt(i * 4 + eI, color.setHex(mudCol));
          place(accentBand, i * 4 + eI, e[0], top + 0.47, e[1],
            e[2] + 0.06, 0.09, 0.2, e[3]);
          accentBand.setColorAt(i * 4 + eI, color.setHex(accent));
        });
        for (var mi = 0; mi < 5; mi++) {
          var mxp = -w / 2 + (mi + 0.5) * (w / 5);
          place(merlon, i * 10 + mi, mxp, top + 0.62, d / 2 + 0.02, 0.2, 0.22, 0.16);
          merlon.setColorAt(i * 10 + mi, color.setHex(mudCol));
          place(merlon, i * 10 + 5 + mi, mxp, top + 0.62, -d / 2 - 0.02, 0.2, 0.22, 0.16);
          merlon.setColorAt(i * 10 + 5 + mi, color.setHex(mudCol));
        }
        // accent band under the roofline is the parapet cap above;
        // corner stones down each corner (open-world detail)
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c, cI) {
          for (var cs = 0; cs < 2; cs++) {
            var cidx = i * 8 + cI * 2 + cs;
            place(cornerStone, cidx, c[0] * (w / 2 - 0.04),
              0.42 + cs * (h * 0.52), c[1] * (d / 2 - 0.04), 0.24, h * 0.44, 0.24);
            cornerStone.setColorAt(cidx,
              color.setHex(cs % 2 ? 0xb99a72 : 0xa87f4c));
          }
        });
        if (isDome) {
          hide(drum, i);
          // stepped voxel dome, back-left of the terrace
          var domeCol = tier >= 1 ? 0xd9a441 : accent;
          var dxp = -w * 0.2, dzp = -d * 0.16, dw = Math.min(w, d) * 0.62;
          [[1, 0.24], [0.76, 0.24], [0.5, 0.22]].forEach(function (st, sI) {
            place(domeStep, i * 3 + sI, dxp,
              top + 0.13 + sI * 0.24 + st[1] / 2, dzp,
              dw * st[0], st[1], dw * st[0]);
            domeStep.setColorAt(i * 3 + sI, color.setHex(domeCol));
          });
          hide(upper, i);
          hide(roofRunner, i * 2); hide(roofRunner, i * 2 + 1);
        } else {
          hide(drum, i);
          for (var ds = 0; ds < 3; ds++) hide(domeStep, i * 3 + ds);
          // woven runner cross on the terrace
          place(roofRunner, i * 2, 0, top + 0.16, 0, w * 0.62, 0.05, 0.42);
          roofRunner.setColorAt(i * 2, color.setHex(accent));
          place(roofRunner, i * 2 + 1, 0, top + 0.16, 0, 0.42, 0.05, d * 0.62);
          roofRunner.setColorAt(i * 2 + 1, color.setHex(accent));
          if (evoStage >= 3 || hashStr(house.username + "#upper") > 0.62) {
            place(upper, i, -w * 0.22, top + 0.42, -d * 0.18, w * 0.44, 0.58, d * 0.46);
            upper.setColorAt(i, color.setHex(pickHex(MUD, house.username + "#upperc")));
          } else hide(upper, i);
        }
        // arched wooden door with frame + lintel (front face)
        var face = d / 2;
        place(doorFrame, i, 0, 0.64, face + 0.012, 0.7, 1.04, 0.06);
        place(door, i, 0, 0.14, face + 0.055, 0.58, 0.94, 1);
        var doorMap = { brown: 0x5e3a1e, teal: 0x174f4a,
          olive: 0x4c5e28, maroon: 0x6e2434 };
        door.setColorAt(i, color.setHex(doorMap[hs.door] || 0x5e3a1e));
        place(lintel, i, 0, 1.18, face + 0.04, 0.72, 0.1, 0.09);
        place(signBoard, i, 0, 1.34, face + 0.05, 0.95, 0.2, 0.06);
        // striped awning over the door on two wooden posts
        for (var aw = 0; aw < 6; aw++) {
          var awx = -0.62 + aw * 0.25;
          dummy.position.set(p.x + awx, 1.24, p.z + face + 0.34);
          dummy.rotation.set(0.42, 0, 0);
          dummy.scale.set(0.25, 0.045, 0.62); dummy.updateMatrix();
          awning.setMatrixAt(i * 6 + aw, dummy.matrix);
          awning.setColorAt(i * 6 + aw,
            color.setHex(aw % 2 ? 0xf2e7d0 : accent));
        }
        [-0.72, 0.72].forEach(function (px, pI) {
          place(awnPost, i * 2 + pI, px, 0.55, face + 0.58, 0.07, 1.1, 0.07);
        });
        // lantern pair flanking the door (glow at night)
        [-0.52, 0.52].forEach(function (lx, lI) {
          place(doorLamp, i * 2 + lI, lx, 1.02, face + 0.14, 0.16, 0.24, 0.16);
          place(lampCap, i * 2 + lI, lx, 1.19, face + 0.14, 0.22, 0.06, 0.22);
        });
        // stepping stones + clay pots by the door
        for (var stp = 0; stp < 3; stp++)
          place(stepStone, i * 3 + stp, 0, 0.035, face + 0.85 + stp * 0.42,
            0.62 - stp * 0.08, 0.07, 0.36);
        place(pot, i * 2, 0.62, 0.17, face + 0.32, 0.3, 0.34, 0.3);
        pot.setColorAt(i * 2, color.setHex(0xa85f38));
        place(pot, i * 2 + 1, -0.62, 0.13, face + 0.3, 0.24, 0.26, 0.24);
        pot.setColorAt(i * 2 + 1, color.setHex(0x96532f));
        // arched windows: two front, one each side (glow at night)
        var winSpots = [[-w * 0.31, face, 0], [w * 0.31, face, 0],
                        [w / 2, 0, Math.PI / 2], [-w / 2, 0, -Math.PI / 2]];
        winSpots.forEach(function (wsp, wI) {
          var idx = i * 4 + wI;
          // local offset rotated into house space via place() extraYaw:
          // side windows sit on the side walls.
          winFrame.setColorAt(idx, color.setHex(accent));
          if (wI < 2) {
            place(winFrame, idx, wsp[0], top - 0.42, face + 0.012, 0.38, 0.54, 0.05);
            place(win, idx, wsp[0], top - 0.64, face + 0.05, 0.27, 0.44, 1);
          } else {
            var sx = wI === 2 ? w / 2 : -w / 2;
            place(winFrame, idx, sx + (wI === 2 ? 0.012 : -0.012), top - 0.42, 0,
              0.36, 0.5, 0.05, Math.PI / 2);
            place(win, idx, sx + (wI === 2 ? 0.05 : -0.05), top - 0.64, 0,
              0.27, 0.44, 1, wI === 2 ? Math.PI / 2 : -Math.PI / 2);
          }
        });
        // palm-trunk beam ends under the roof edge
        for (var bI = 0; bI < 5; bI++) {
          var bx = -w / 2 + 0.22 + bI * (w - 0.44) / 4;
          var cosB = Math.cos(yaw), sinB = Math.sin(yaw);
          var lx = bx, lz = face + 0.1;
          dummy.position.set(p.x + lx * cosB + lz * sinB, top - 0.16,
            p.z - lx * sinB + lz * cosB);
          dummy.rotation.set(Math.PI / 2, 0, -yaw);
          dummy.scale.set(1, 1, 1); dummy.updateMatrix();
          beam.setMatrixAt(i * 5 + bI, dummy.matrix);
        }
        // L-shaped low courtyard mud wall for some houses
        if (hashStr(house.username + "#court") > 0.45) {
          place(court, i * 2, 0, 0.26, face + 0.95, w + 0.5, 0.52, 0.16);
          court.setColorAt(i * 2, color.setHex(mudCol));
          place(court, i * 2 + 1, w / 2 + 0.25, 0.26, face + 0.48, d * 0.8, 0.52, 0.16, Math.PI / 2);
          court.setColorAt(i * 2 + 1, color.setHex(mudCol));
        } else { hide(court, i * 2); hide(court, i * 2 + 1); }
        // Paid tiers (admin-activated after confirmed payment only):
        // 1 gold dome/sign, 2 tower+garden+fountain, 3 mini-palace+
        // star+carpet, 4 two towers/domes+golden gate+halo star.
        if (tier >= 2) {
          place(tower, i * 2, w * 0.62, 0.95, -d * 0.18, 0.62, 1.9, 0.62);
          tower.setColorAt(i * 2, color.setHex(mudCol));
          place(towerDome, i * 2, w * 0.62, 1.9, -d * 0.18, 0.36, 0.4, 0.36);
          place(garden, i, -w * 0.72, 0.07, face + 0.55, 0.95, 0.14, 1.15);
          place(fountain, i, -w * 0.72, 0.22, face + 0.55, 1, 1, 1);
        } else {
          hide(tower, i * 2); hide(towerDome, i * 2);
          hide(garden, i); hide(fountain, i);
        }
        if (tier >= 4) {
          place(tower, i * 2 + 1, -w * 0.62, 0.95, -d * 0.18, 0.62, 1.9, 0.62);
          tower.setColorAt(i * 2 + 1, color.setHex(mudCol));
          place(towerDome, i * 2 + 1, -w * 0.62, 1.9, -d * 0.18, 0.36, 0.4, 0.36);
          place(gate, i * 3, -0.62, 0.55, face + 1.35, 0.16, 1.1, 0.16);
          place(gate, i * 3 + 1, 0.62, 0.55, face + 1.35, 0.16, 1.1, 0.16);
          place(gate, i * 3 + 2, 0, 1.16, face + 1.35, 1.4, 0.16, 0.16);
        } else {
          hide(tower, i * 2 + 1); hide(towerDome, i * 2 + 1);
          hide(gate, i * 3); hide(gate, i * 3 + 1); hide(gate, i * 3 + 2);
        }
        if (tier >= 3) place(carpet, i, 0, 0.035, face + 0.62, 0.62, 0.07, 1.25);
        else hide(carpet, i);
        // Free tree choice beside the house.
        if (hs.tree && hs.tree !== "none") {
          place(trunk, i, w * 0.78, 0.45, face + 0.35, 1, 1, 1);
          place(canopy, i, w * 0.78, hs.tree === "palm" ? 1.25 : 1.05,
            face + 0.35, hs.tree === "palm" ? 1.25 : 0.95,
            hs.tree === "palm" ? 0.55 : 0.95, hs.tree === "palm" ? 1.25 : 0.95);
          canopy.setColorAt(i, color.setHex(hs.tree === "palm" ? 0x4f7a35 : 0x77894e));
        } else { hide(trunk, i); hide(canopy, i); }
        if (house.founding || tier >= 3)
          place(star, i, w * 0.42, top + (isDome ? 1.05 : 0.85), d * 0.3,
            tier >= 4 ? 1.9 : 1, tier >= 4 ? 1.9 : 1, tier >= 4 ? 1.9 : 1);
        else hide(star, i);
        }
        // name label — always visible (user request), faded only when huge
        var isSel = selected && selected.username === house.username;
        var sp = labelSprite(house, isSel);
        if (sp) {
          sp.position.set(p.x, (isTent ? house._tentTop + 0.42
            : top + (isDome ? 1.75 : 1.3)) +
            ((Number(house.plot_index) || 0) % 2) * 0.34, p.z);
          labelGroup.add(sp);
          labels[house.username] = sp;
        }
        // country flag on a pole above the roof
        if (house.country_code && opts.flagEmoji) {
          var emoji = opts.flagEmoji(house.country_code);
          if (emoji) {
            var poleH = isTent ? 0.85 : 1.5;
            var pole = new THREE.Mesh(shared.poleGeo, shared.mats.brown);
            pole.position.set(p.x - (isTent ? 0.24 : w * 0.34),
              (isTent ? house._tentTop * 0.55 : top) + poleH / 2, p.z - d * 0.28);
            pole.castShadow = true; flagGroup.add(pole);
            var tex = flagTexCache[house.country_code];
            if (!tex) { tex = makeFlagTexture(THREE, emoji); flagTexCache[house.country_code] = tex; }
            if (tex) {
              var flag = new THREE.Mesh(shared.flagGeo,
                new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide,
                  roughness: 0.85, transparent: true }));
              flag.userData.ownMat = true;
              flag.position.set(p.x - (isTent ? 0.24 : w * 0.34) + 0.42,
                (isTent ? house._tentTop * 0.55 : top) + poleH - 0.34, p.z - d * 0.28);
              flag.castShadow = true;
              flagGroup.add(flag);
              flags.push({ mesh: flag, phase: hashStr(house.username + "#flag") * 6.28,
                baseY: flag.position.y });
            }
          }
        }
      });
      // empty plots awaiting neighbours (same positions as 2D)
      opts.emptyPlots().forEach(function (pos, i) {
        var p = to3D(pos);
        dummy.position.set(p.x, 0.04, p.z);
        dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 4); // square plot
        dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        if (i < 16) plotRing.setMatrixAt(i, dummy.matrix);
      });
      [body, plinth, slab, parapet, upper, drum, domeStep, accentBand,
       cornerStone, merlon, awning, awnPost, doorLamp, lampCap, stepStone,
       pot, signBoard, roofRunner, door, doorFrame, lintel,
       win, winFrame, beam, court, star, plotRing, tower, towerDome, garden,
       fountain, carpet, gate, trunk, canopy, tent, tentCap].forEach(function (m) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      });
      bodyMesh = body;
      scene.add(houseGroup); scene.add(labelGroup); scene.add(flagGroup);
      updateRing();
    }
    function updateRing() {
      if (!ring) return;
      if (selected && selected._p3) {
        ring.visible = true;
        ring.position.set(selected._p3.x, 0.06, selected._p3.z);
      } else ring.visible = false;
    }
    function updateLabels(now) {
      // All names visible at current size. As the village grows to
      // hundreds, keep the nearest ~64 fully visible and fade the rest.
      var names = Object.keys(labels);
      if (!names.length) return;
      var showAll = names.length <= 64;
      if (!showAll && now - lastLabelSort < 450) return;
      lastLabelSort = now;
      var sorted = names.map(function (name) {
        var sp = labels[name];
        return { name: name, sp: sp,
          d: camera.position.distanceTo(sp.position) };
      }).sort(function (a, b) { return a.d - b.d; });
      sorted.forEach(function (item, i) {
        var isSel = selected && selected.username === item.name;
        var visible = showAll || isSel || i < 64;
        item.sp.visible = visible;
        if (visible) {
          // Gentle distance compensation so overview names stay readable
          // without ballooning when zoomed in.
          var base = isSel ? 4.2 : 3.55;
          var boost = Math.min(1.7, Math.max(0.38, cam.radius / 55));
          var w = base * boost;
          var aspect = item.sp.scale.x / Math.max(0.001, item.sp.scale.y);
          item.sp.scale.set(w, w / aspect, 1);
          item.sp.material.opacity = showAll || i < 48 ? 1 :
            Math.max(0.25, 1 - (i - 48) / 22);
        }
      });
    }
    function applyQualityTier() {
      if (!renderer) return;
      var tier = QUALITY_TIERS[qualityTier];
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tier.pr));
      if (sunLight && sunLight.shadow.mapSize.x !== tier.shadow) {
        sunLight.shadow.mapSize.set(tier.shadow, tier.shadow);
        if (sunLight.shadow.map) {
          sunLight.shadow.map.dispose(); sunLight.shadow.map = null;
        }
      }
      resize();
    }
    function resize() {
      if (!renderer) return;
      var w = container.clientWidth || 800, h = container.clientHeight || 520;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,
        QUALITY_TIERS[qualityTier].pr));
      renderer.setSize(w, h);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    function frame(now) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      if (document.hidden || !opts.isActive()) return;
      var t = now / 1000;
      if (touring) {
        tourCamAt(now);
      } else if (fly) {
        var k = Math.min(1, (now - fly.start) / fly.dur);
        var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        cam.target.lerpVectors(fly.fromT, fly.toT, e);
        cam.radius = fly.fromR + (fly.toR - fly.fromR) * e;
        cam.phi = fly.fromP + (fly.toP - fly.fromP) * e;
        if (k >= 1) fly = null;
      } else if (Math.abs(goalRadius - cam.radius) > 0.01) {
        // eased zoom (Alasima): ~0.5-1s settle, time-based, no pan inertia
        var zdt = Math.min(0.5, Math.max(0.008,
          (now - (frame._last || now)) / 1000));
        cam.radius += (goalRadius - cam.radius) * (1 - Math.exp(-zdt * 9));
        if (Math.abs(goalRadius - cam.radius) <= 0.01) cam.radius = goalRadius;
      }
      frame._last = now;
      clampCam(); applyCamera();
      palms.forEach(function (p) {
        p.crown.rotation.z = Math.sin(t * 0.9 + p.phase) * 0.045;
        p.crown.rotation.x = Math.cos(t * 0.7 + p.phase) * 0.03;
      });
      flags.forEach(function (f) {
        f.mesh.rotation.y = Math.sin(t * 2.6 + f.phase) * 0.38;
        f.mesh.rotation.z = Math.sin(t * 3.4 + f.phase) * 0.07;
        f.mesh.position.y = f.baseY + Math.sin(t * 2.2 + f.phase) * 0.03;
      });
      // Bird flock crosses the village periodically (V formation,
      // ~16s crossing every ~55s), hidden between crossings.
      var flockCycle = t % 55, flockOn = flockCycle < 16 &&
        dn.daylight > 0.22 && !reducedMotion;
      birds.forEach(function (b, i) {
        b.visible = flockOn;
        if (!flockOn) return;
        var fx = -95 + (flockCycle / 16) * 190;
        var row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
        b.position.set(fx - row * 2.6,
          17 + Math.sin(t * 1.3 + i) * 0.7 + row * 0.35,
          -24 + (i === 0 ? 0 : side * row * 2.4));
        b.rotation.y = Math.PI / 2;
        var flap = Math.sin(t * 8 + b.userData.phase) * 0.6;
        b.userData.wl.rotation.z = flap; b.userData.wr.rotation.z = -flap;
      });
      clouds.forEach(function (c) {
        c.position.x += c.userData.sp * 0.016;
        if (c.position.x > 300) c.position.x = -300;
      });
      // adaptive quality: sustained low fps drops a tier (no lag)
      if (lastFrameAt) {
        fpsFrames++; fpsTime += (now - lastFrameAt) / 1000;
        if (fpsTime >= 1) {
          var fps = fpsFrames / fpsTime;
          fpsFrames = 0; fpsTime = 0;
          if (fps < 42 && qualityTier < QUALITY_TIERS.length - 1) {
            if (++lowFpsStreak >= 2) {
              qualityTier++; lowFpsStreak = 0;
              applyQualityTier();
            }
          } else lowFpsStreak = 0;
        }
      }
      lastFrameAt = now;
      if (ring && ring.visible) {
        var pulse = 1 + Math.sin(now / 260) * 0.09;
        ring.scale.set(pulse, pulse, 1);
        ring.material.opacity = 0.75 + Math.sin(now / 260) * 0.2;
      }
      if (stars && dn.starOpacity > 0)
        stars.material.opacity = dn.starOpacity * (0.82 + Math.sin(now / 700) * 0.13);
      updateLabels(now);
      if (riverMat && !reducedMotion)
        riverMat.opacity = 0.88 + Math.sin(now / 900) * 0.06;
      updateWalkers(now);
      updateVillageLife(t, 0.016);
      updateCityVisibility();
      updateHouseNumbers(now);
      renderer.render(scene, camera);
    }
    function pick(clientX, clientY) {
      if (!ready) return null;
      var rect = renderer.domElement.getBoundingClientRect();
      pointerV.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerV.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerV, camera);
      var houseHit = null, mosqueHit = null;
      if (bodyMesh) {
        var hits = raycaster.intersectObject(bodyMesh);
        if (hits.length && hits[0].instanceId != null && houses[hits[0].instanceId])
          houseHit = { house: houses[hits[0].instanceId], dist: hits[0].distance };
      }
      if (mosqueGroup) {
        var mh = raycaster.intersectObject(mosqueGroup, true);
        if (mh.length) mosqueHit = { mosque: true, dist: mh[0].distance };
      }
      if (monumentGroup) {
        var nh = raycaster.intersectObject(monumentGroup, true);
        if (nh.length && (!mosqueHit || nh[0].distance < mosqueHit.dist))
          mosqueHit = { monument: true, dist: nh[0].distance };
      }
      var venueHit = null;
      if (venueHitMeshes.length) {
        var vh = raycaster.intersectObjects(venueHitMeshes);
        if (vh.length && vh[0].object.userData.venue)
          venueHit = { venue: vh[0].object.userData.venue, dist: vh[0].distance };
      }
      var premiumHit = null;
      if (premiumHitMeshes.length) {
        var ph = raycaster.intersectObjects(premiumHitMeshes);
        if (ph.length && ph[0].object.userData.premiumPlot)
          premiumHit = { premium: ph[0].object.userData.premiumPlot, dist: ph[0].distance };
      }
      var best = houseHit;
      if (mosqueHit && (!best || mosqueHit.dist < best.dist)) best = mosqueHit;
      if (premiumHit && (!best || premiumHit.dist < best.dist)) best = premiumHit;
      if (venueHit && (!best || venueHit.dist < best.dist)) best = venueHit;
      if (!best || best.dist > 0) {
        var waitHit = null;
        for (var ci = 0; ci < cityChunks.length && !waitHit; ci++) {
          var ch = cityChunks[ci];
          if (!ch.body.visible) continue;
          var wh = raycaster.intersectObject(ch.body);
          if (wh.length && wh[0].instanceId != null && ch.list[wh[0].instanceId])
            waitHit = { waiting: ch.list[wh[0].instanceId], dist: wh[0].distance };
        }
        if (!waitHit && cityBlockMesh && cityBlockMesh.visible) {
          var bh = raycaster.intersectObject(cityBlockMesh);
          if (bh.length) {
            var wx = bh[0].point.x * WORLD_SCALE + CITY.cx;
            var wy = bh[0].point.z * WORLD_SCALE + CITY.cy;
            var nearH = nearestWaitingHouse(wx, wy, 260);
            if (nearH) waitHit = { waiting: nearH, dist: bh[0].distance };
          }
        }
        if (waitHit && (!best || waitHit.dist < best.dist)) best = waitHit;
      }
      return best;
    }
    function bindPointer() {
      var el = renderer.domElement;
      var pointers = {}, gesture = null, hadTwo = false,
        downAt = 0, downPos = null, moved = 0;
      el.style.touchAction = "none"; el.style.cursor = "grab";
      function twoPointerState() {
        var ids = Object.keys(pointers);
        if (ids.length !== 2) return null;
        var a = pointers[ids[0]], b = pointers[ids[1]];
        return { dist: Math.hypot(a.x - b.x, a.y - b.y),
          angle: Math.atan2(b.y - a.y, b.x - a.x),
          midX: (a.x + b.x) / 2, midY: (a.y + b.y) / 2 };
      }
      // Re-anchor the two-finger gesture to the fingers' current
      // positions, so adding/lifting a finger never jumps the camera.
      function reanchor() { gesture = twoPointerState(); }
      el.addEventListener("pointerdown", function (e) {
        try {
          if (el.setPointerCapture && e.pointerId != null)
            el.setPointerCapture(e.pointerId);
        } catch (err) { /* synthetic/inactive pointer: drag still works */ }
        if (!Object.keys(pointers).length) {
          downAt = Date.now(); downPos = { x: e.clientX, y: e.clientY };
          moved = 0; hadTwo = false;
        }
        pointers[e.pointerId] = { x: e.clientX, y: e.clientY,
          button: e.button, shift: !!e.shiftKey };
        if (Object.keys(pointers).length === 2) hadTwo = true;
        reanchor();
        fly = null; if (touring) setTour(false);
        lastInteract = performance.now();
        el.style.cursor = "grabbing";
      });
      el.addEventListener("pointermove", function (e) {
        var prev = pointers[e.pointerId];
        if (!prev) { // hover (desktop)
          if (e.pointerType === "mouse") {
            el.style.cursor = pick(e.clientX, e.clientY) ? "pointer" : "grab";
          }
          return;
        }
        var dx = e.clientX - prev.x, dy = e.clientY - prev.y;
        pointers[e.pointerId] = { x: e.clientX, y: e.clientY,
          button: prev.button, shift: prev.shift };
        moved += Math.abs(dx) + Math.abs(dy);
        lastInteract = performance.now();
        var ids = Object.keys(pointers);
        if (ids.length === 2) {
          // Two fingers, combined smoothly:
          //  pinch distance -> zoom, twist angle -> rotate azimuth,
          //  midpoint vertical drag -> tilt (up = lower angle /
          //  horizon view, down = higher / more top-down).
          var two = twoPointerState();
          if (gesture && two) {
            if (gesture.dist > 0 && two.dist > 0)
              goalRadius = Math.min(520, Math.max(9,
                goalRadius * gesture.dist / two.dist));
            var dAng = two.angle - gesture.angle;
            while (dAng > Math.PI) dAng -= Math.PI * 2;
            while (dAng < -Math.PI) dAng += Math.PI * 2;
            cam.theta -= dAng; // world follows the fingers
            cam.phi -= (two.midY - gesture.midY) * 0.005;
          }
          gesture = two;
        } else if (ids.length === 1) {
          if (prev.button === 2 || prev.shift) {
            // Mouse right / shift drag: rotate + tilt.
            cam.theta -= dx * 0.005;
            cam.phi -= dy * 0.005;
          } else {
            // One finger / left drag: pan only, grab-the-world.
            panBy(dx, dy);
          }
        }
        clampCam();
      });
      function panBy(dx, dy) {
        // Grab-the-world 1:1 horizontally: world units per pixel at
        // the target depth (fov 42). Vertical ground-plane movement
        // is foreshortened. Direct, no inertia/momentum. Pan axes
        // follow the current azimuth, so it stays correct rotated.
        var hPx = (renderer && renderer.domElement.clientHeight) || container.clientHeight || 560;
        var scale = 2 * cam.radius * Math.tan(21 * Math.PI / 180) / hPx;
        var sin = Math.sin(cam.theta), cos = Math.cos(cam.theta);
        cam.target.x -= (dx * cos) * scale;
        cam.target.z += (dx * sin) * scale;
        cam.target.x -= (dy * sin) * scale * 0.62;
        cam.target.z -= (dy * cos) * scale * 0.62;
        clampCam();
      }
      function endPointer(e) {
        var wasTap = downPos && !hadTwo && moved < 9 &&
          Date.now() - downAt < 500 &&
          Object.keys(pointers).length === 1;
        delete pointers[e.pointerId];
        reanchor(); // remaining finger continues from where it is
        el.style.cursor = "grab";
        lastInteract = performance.now();
        if (wasTap) {
          var hit = pick(e.clientX, e.clientY);
          if (hit && hit.venue && opts.onVenueTap) opts.onVenueTap(hit.venue);
          else if (hit && hit.waiting && opts.onWaitingTap) opts.onWaitingTap(hit.waiting);
          else if (hit && hit.premium && opts.onPremiumTap) opts.onPremiumTap(hit.premium);
          else if (hit && hit.monument && opts.onMonumentTap) opts.onMonumentTap();
          else if (hit && hit.mosque && opts.onMosqueTap) opts.onMosqueTap();
          else if (hit && hit.house) opts.onHouseTap(hit.house);
        }
        if (!Object.keys(pointers).length) { downPos = null; hadTwo = false; }
      }
      el.addEventListener("pointerup", endPointer);
      el.addEventListener("pointercancel", endPointer);
      el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
      el.addEventListener("wheel", function (e) {
        e.preventDefault();
        fly = null; if (touring) setTour(false);
        lastInteract = performance.now();
        goalRadius = Math.min(520, Math.max(9,
          goalRadius * (e.deltaY < 0 ? 0.88 : 1.14)));
        clampCam();
      }, { passive: false });
    }
    function init(THREE_) {
      THREE = THREE_;
      if (Math.min(window.screen.width || 9999, window.screen.height || 9999) < 820 &&
          (navigator.hardwareConcurrency || 4) <= 4) qualityTier = 1;
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate = false; // static scene: refresh on sync/light change
      renderer.shadowMap.needsUpdate = true;
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = dn.exposure;
      renderer.domElement.setAttribute("aria-label", opts.ariaLabel());
      container.appendChild(renderer.domElement);
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(42, 1.4, 0.1, 1600);
      cam.target = new THREE.Vector3(0, 0.8, 0);
      cam.radius = goalRadius = fitRadius();
      cam.theta = START_THETA; cam.phi = phiForRadius(cam.radius);
      raycaster = new THREE.Raycaster();
      pointerV = new THREE.Vector2();
      shared.boxGeo = new THREE.BoxGeometry(1, 1, 1);
      shared.domeGeo = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      shared.poleGeo = new THREE.CylinderGeometry(0.035, 0.045, 1.5, 8);
      shared.flagGeo = new THREE.PlaneGeometry(0.84, 0.6, 6, 1);
      shared.frondGeo = new THREE.ConeGeometry(0.34, 1.9, 6);
      shared.frondGeo.translate(0, 0.95, 0);
      shared.frondGeo.scale(1, 1, 0.28);
      // arched wooden door + arched window shapes (demo house details)
      var doorShape = new THREE.Shape();
      doorShape.moveTo(-0.5, 0); doorShape.lineTo(-0.5, 0.68);
      doorShape.absarc(0, 0.68, 0.5, Math.PI, 0, true);
      doorShape.lineTo(0.5, 0); doorShape.closePath();
      shared.doorGeo = new THREE.ShapeGeometry(doorShape);
      var winShape = new THREE.Shape();
      winShape.moveTo(-0.5, 0); winShape.lineTo(-0.5, 0.55);
      winShape.absarc(0, 0.55, 0.5, Math.PI, 0, true);
      winShape.lineTo(0.5, 0); winShape.closePath();
      shared.winGeo = new THREE.ShapeGeometry(winShape);
      shared.beamGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.42, 6);
      shared.mats = {
        teal: mat(0x174f4a, { roughness: 0.6 }),
        gold: mat(0xc79a3b, { roughness: 0.45, metalness: 0.35 }),
        brown: mat(0x5f3a20),
        warmWin: mat(0xffe9a8, { emissive: 0xffd98a, emissiveIntensity: dn.windowGlow }),
        palmLeaf: mat(0x2e6b2e)
      };
      shared.mats.mudTex = mudTexture(THREE);
      shared.mats.mud = shared.mats.mudTex
        ? new THREE.MeshStandardMaterial({ map: shared.mats.mudTex, roughness: 1 })
        : mat(0xe9d3a3);
      shared.mats.woodDoor = mat(0x5e3a1e, { side: THREE.DoubleSide });
      ring = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.85, 40),
        new THREE.MeshBasicMaterial({ color: 0xc79a3b, transparent: true, opacity: 0.85,
          side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.visible = false; ring.renderOrder = 10;
      scene.add(ring);
      buildStatic();
      buildHouses();
      applyDayNight(dn);
      resize(); applyCamera(); bindPointer();
      ready = true;
      opts.onReady();
      start();
    }
    function start() {
      if (!ready || running || disposed) return;
      running = true; lastInteract = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
    var controller = {
      isReady: function () { return ready; },
      isFailed: function () { return failed; },
      sync: function (newHouses, newSelected, newLang) {
        var sig = (newLang || lang) + "|" +
          (opts.monumentStage ? opts.monumentStage() : 1) + "|" +
          (newSelected ? newSelected.username : "") + "|" +
          (newHouses || []).map(function (h) {
            return h.username + ":" + (h.country_code || "") + ":" + (h.founding ? 1 : 0) +
              ":" + (h.style_tier || 0) + ":" + (h.reserved ? 1 : 0) +
              ":" + JSON.stringify(h.house_style || {});
          }).join(",");
        if (ready && sig === controller._sig) return;
        controller._sig = sig;
        var langChanged = newLang && newLang !== lang;
        lang = newLang || lang;
        houses = newHouses || [];
        selected = newSelected || null;
        if (!ready) return;
        if (langChanged) { // rebuild text signs in the new language
          opts.districts.forEach(function (d) {
            if (d._sign) { scene.remove(d._sign); d._sign = null; }
            var p = to3D(d);
            var s = makeSign("" + opts.districtLabel(d.id),
              { bg: "rgba(23,79,74,0.94)", fg: "#F7EED8", border: "rgba(199,154,59,0.8)" }, 4.1);
            if (s) { s.position.set(p.x * 1.12, 7.6, p.z * 1.18); scene.add(s); d._sign = s; }
          });
          if (shared.mosqueSign) {
            var mp = shared.mosqueSign.position.clone();
            scene.remove(shared.mosqueSign);
            shared.mosqueSign = makeSign("" + opts.mosqueLabel(),
              { bg: "rgba(46,31,14,0.94)", fg: "#f0b35e", border: "rgba(217,168,92,0.9)" }, 4.2);
            if (shared.mosqueSign) { shared.mosqueSign.position.copy(mp); scene.add(shared.mosqueSign); }
          }
          rebuildPremiumSigns();
          buildStreetSigns();
          labelCache = {}; // House-of-Noor label text changes with language
        }
        buildHouses();
        if (renderer) renderer.shadowMap.needsUpdate = true;
        updateMonument(!!langChanged);
      },
      flyToWorld: function (x, y, scale2d) {
        if (!ready) return;
        var p = to3D({ x: x, y: y });
        var radius = scale2d >= 1.4 ? 17 : scale2d >= 1.0 ? 13.5 : scale2d >= 0.8 ? 24 : scale2d >= 0.3 ? 46 : fitRadius();
        flyTo(new THREE.Vector3(p.x, 0.9, p.z), radius, scale2d >= 1.0 ? 1.02 : 0.92);
      },
      setDayNight: function (next) { applyDayNight(next); },
      getDayNight: function () { return dn; },
      setTour: function (on) { return setTour(on); },
      isTouring: function () { return touring; },
      zoomBy: function (factor) {
        if (!ready) return;
        fly = null; if (touring) setTour(false);
        lastInteract = performance.now();
        goalRadius = Math.min(520, Math.max(9, goalRadius / factor));
        clampCam();
      },
      start: start, stop: stop, resize: resize,
      cityStats: function () {
        var L = cityLayout();
        return { waiting: L.count, gardens: L.gardens.length,
          chunks: cityChunks.length, walkers: walkers.length,
          visibleChunks: cityChunks.filter(function (c) {
            return c.body.visible; }).length,
          radius: cam.radius, qualityTier: qualityTier };
      },
      camState: function () {
        return { theta: cam.theta, phi: cam.phi, radius: cam.radius,
          goalRadius: goalRadius,
          elevationDeg: Math.round((Math.PI / 2 - cam.phi) * 180 / Math.PI * 10) / 10,
          target: cam.target ? { x: cam.target.x, y: cam.target.y,
            z: cam.target.z } : null };
      },
      walkerSample: function () {
        return walkers.slice(0, 5).map(function (w) {
          return { x: Math.round(w.x), y: Math.round(w.y), dir: w.dir }; });
      },
      dispose: function () {
        touring = false; tourBlend = null;
        disposed = true; stop();
        if (renderer) {
          renderer.dispose();
          if (renderer.domElement.parentNode) {
            renderer.domElement.parentNode.removeChild(renderer.domElement);
          }
        }
      }
    };
    if (!webglOk()) {
      failed = true;
      setTimeout(function () { opts.onFail(new Error("webgl")); }, 0);
      return controller;
    }
    loadThree().then(init, function (err) {
      failed = true; opts.onFail(err);
    });
    return controller;
  }

  window.AtharVillage3D = {
    create: create,
    venues: VENUES,
    cityLayout: cityLayout,
    waitingHouseByNumber: waitingHouseByNumber,
    nearestWaitingHouse: nearestWaitingHouse,
    makeWalkers: makeWalkers,
    stepWalkers: stepWalkers,
    CITY: CITY,
    to3D: to3D,
    dayNightAt: dayNightAt,
    _test: { hashStr: hashStr, makeLabelTexture: makeLabelTexture, webglOk: webglOk,
      dayNightAt: dayNightAt, mixHex: mixHex }
  };
})();
