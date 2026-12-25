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
    [7,    1.00, "#3f8fb5", "#9fd3dc", "#ffd98a", "#e8bd7d", "#d9ecf2", "#8a5a34", 0.40, "#ffb84d", 1.28, "#bcd9e2", 0.12, 0.98, 0.55, 0.85],
    [12,   1.00, "#2f7fae", "#8fc7d9", "#f2d492", "#dfb978", "#e2f0f2", "#8a5a34", 0.38, "#ffd08a", 1.18, "#bcd9e2", 0.12, 0.97, 0.45, 0.70],
    [17,   1.00, "#4a7fa8", "#e8a45e", "#ffce7a", "#e2aa68", "#f2d9ae", "#8a4f2e", 0.40, "#ff9e2e", 1.30, "#c9b8c9", 0.12, 0.99, 0.60, 0.90],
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
  // Phase-2 ten-level house ladder (2026-12-25): same thresholds as
  // athar-adventures STAGES10, monotonic over the old 5-stage ladder
  // (old index -> new stage 1/2/3/5/7), founders keep >= stage 3,
  // reserved = tent, Beit al-Noor = golden palace. Display only:
  // nothing stored is changed, nobody is ever downgraded.
  var STAGE10_DAYS = [0, 1, 4, 7, 10, 16, 25, 40, 60, 90];
  var STAGE10_AR = ["خيمة صغيرة","بيت طيني","بيت بفانوس","بيت بحديقة",
    "دار بطابقين","دار بنافورة","منزل أندلسي","قصر صغير","قصر بحدائق",
    "قصر أَثَر الذهبي"];
  function stage10ForHouse(house) {
    if (!house) return 1;
    if (house.username === "nooralawwaleen") return 10;
    if (house.reserved) return 1;
    var days = Number(house.participation_days) || 0;
    var stage = 1;
    STAGE10_DAYS.forEach(function (need, i) {
      if (days >= need) stage = Math.max(stage, i + 1); });
    var plot = Number(house.plot_index) || 0;
    if (plot >= 1 && plot <= 23) stage = Math.max(stage, 3);
    var tier = Math.max(0, Math.min(4, Number(house.style_tier) || 0));
    if (tier >= 1) stage = Math.max(stage, 6);
    if (tier >= 2) stage = Math.max(stage, 7);
    if (tier >= 3) stage = Math.max(stage, 8);
    if (tier >= 4) stage = Math.max(stage, 9);
    return Math.min(10, stage);
  }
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
      fogNear: 1250 - (1 - daylight) * 520, fogFar: 5400 - (1 - daylight) * 1900,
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
    // Multi-scale desert floor: broad clay/olive tonal drift, wind
    // ripples, grit and pebbles. The old pale 256px tile read as one
    // washed sheet at village zoom (owner 2026-12-18 12:10).
    return canvasTexture(THREE, 512, 512, function (g, w, h) {
      var rnd = texRng(987654);
      g.fillStyle = "#a86f36"; g.fillRect(0, 0, w, h);
      var drifts = ["rgba(140,84,38,.42)", "rgba(206,150,82,.22)",
        "rgba(122,100,48,.30)", "rgba(168,106,52,.36)",
        "rgba(104,84,44,.26)", "rgba(222,178,110,.16)"];
      for (var d = 0; d < 150; d++) {
        g.fillStyle = drifts[d % drifts.length];
        g.beginPath();
        g.ellipse(rnd() * w, rnd() * h, 28 + rnd() * 110,
          12 + rnd() * 42, rnd() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
      // wind ripples: paired shadow + lit crest, broken by noise
      for (var y = 8; y < h; y += 17) {
        for (var pass = 0; pass < 2; pass++) {
          g.strokeStyle = pass ? "rgba(246,214,150,.30)"
            : "rgba(128,78,34,.28)";
          g.lineWidth = pass ? 2.2 : 3.4;
          g.beginPath();
          for (var x = -10; x <= w + 10; x += 14) {
            var yy = y + pass * 3 + Math.sin(x / 43 + y) * 4 +
              Math.sin(x / 13 + y * 2.1) * 1.4;
            if (x === -10) g.moveTo(x, yy); else g.lineTo(x, yy);
          }
          g.stroke();
        }
      }
      var cols = ["#a8743c", "#8a5a2e", "#e2b878", "#f0d09a",
        "#96703e", "#7d7a44", "#6e4a2a"];
      for (var i = 0; i < 15000; i++) {
        g.fillStyle = cols[Math.floor(rnd() * cols.length)];
        g.globalAlpha = 0.35 + rnd() * 0.65;
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.4, 1 + rnd() * 1.8);
      }
      g.globalAlpha = 1;
      for (var q = 0; q < 520; q++) { // pebbles with a lit top edge
        var px = rnd() * w, py = rnd() * h, pr = 1.4 + rnd() * 3.4;
        g.fillStyle = cols[Math.floor(rnd() * cols.length)];
        g.beginPath(); g.ellipse(px, py, pr, pr * 0.62, rnd(), 0, 7); g.fill();
        g.fillStyle = "rgba(255,232,180,.55)";
        g.beginPath(); g.ellipse(px - pr * 0.25, py - pr * 0.28,
          pr * 0.48, pr * 0.24, 0, 0, 7); g.fill();
      }
      // sparse dry scrub flecks baked into the far floor
      g.strokeStyle = "rgba(92,104,44,.5)"; g.lineWidth = 1.3;
      for (var t = 0; t < 420; t++) {
        var tx = rnd() * w, ty = rnd() * h;
        for (var b = -2; b <= 2; b++) {
          g.beginPath(); g.moveTo(tx, ty);
          g.lineTo(tx + b * 2.2, ty - 3 - rnd() * 4); g.stroke();
        }
      }
    }, 30);
  }
  function waterTexture(THREE) {
    // Flowing water: deep teal base, current streaks and sparkle
    // flecks; offset.y animates in the frame loop.
    return canvasTexture(THREE, 256, 256, function (g, w, h) {
      var rnd = texRng(445566);
      var grad = g.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, "#0a5a78"); grad.addColorStop(0.28, "#0e7a9c");
      grad.addColorStop(0.52, "#1290b4"); grad.addColorStop(0.76, "#0c6e92");
      grad.addColorStop(1, "#084e6e");
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 150; i++) {
        var x = rnd() * w, y = rnd() * h, len = 18 + rnd() * 58;
        g.strokeStyle = i % 3 ? "rgba(190,238,248,.30)"
          : "rgba(6,52,74,.34)";
        g.lineWidth = 1 + rnd() * 2.6;
        g.beginPath(); g.moveTo(x, y);
        g.quadraticCurveTo(x + (rnd() - 0.5) * 10, y + len / 2,
          x + (rnd() - 0.5) * 14, y + len);
        g.stroke();
      }
      for (var q = 0; q < 700; q++) {
        g.fillStyle = q % 4 ? "rgba(230,250,255,.5)" : "rgba(8,64,88,.45)";
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1.2);
      }
    }, 1);
  }
  function paintSky(canvas, dn) {
    var ctx = canvas.getContext("2d"), w = canvas.width, h = canvas.height;
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, dn.skyTop);
    g.addColorStop(0.34, mixHex(dn.skyTop, dn.skyMid, 0.62));
    g.addColorStop(0.58, dn.skyMid);
    g.addColorStop(0.78, mixHex(dn.skyMid, dn.skyHorizon, 0.72));
    g.addColorStop(0.92, dn.skyHorizon);
    g.addColorStop(1, mixHex(dn.skyHorizon, dn.fog, 0.55));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // warm horizon glow + thin dust bands give the dome depth
    // instead of a flat vertical wash; strongest at dawn/sunset.
    var glow = ctx.createRadialGradient(w * 0.72, h * 0.86, 8,
      w * 0.72, h * 0.86, w * 0.72);
    glow.addColorStop(0, "rgba(255,214,140," +
      (0.10 + dn.daylight * 0.20) + ")");
    glow.addColorStop(0.45, "rgba(255,178,96," +
      (0.04 + dn.daylight * 0.09) + ")");
    glow.addColorStop(1, "rgba(255,178,96,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < 7; i++) {
      ctx.fillStyle = "rgba(255,238,205," + (0.025 + i * 0.012) + ")";
      ctx.fillRect(0, h * (0.70 + i * 0.04), w, 2 + i);
    }
  }
  function skyTexture(THREE, dn) {
    var c = document.createElement("canvas"); c.width = 512; c.height = 256;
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
  var CITY = { count: 60000, cx: 1200, cy: 860, pitchX: 544, pitchY: 480,
    coreRx: 1800, coreRy: 1400, maxNorm: 18.4 };
  // Walled centre (owner 2026-12-18 02:45, corrected 04:58-05:01):
  // inside the wall ONLY mosque + surroundings, monument, souq,
  // well, square, premium/special plots («المميزة خليهم») and Beit
  // al-Noor palace (clear of the mosque, plaza between). ALL regular
  // named houses/tents and ALL 60,000 waiting tents (incl. Atlas
  // quarters) stand OUTSIDE the wall in tidy districts.
  var WALL = { rx: 1750, ry: 1250 };
  function insideWall(x, y, margin) {
    var dx = (x - CITY.cx) / WALL.rx, dy = (y - CITY.cy) / WALL.ry;
    return Math.sqrt(dx * dx + dy * dy) < (margin || 1);
  }
  // Regular named-house districts OUTSIDE the wall (owner 04:58
  // «طلع البيوت الي داخل السور لبرا»): four tidy enclaves on the
  // waiting-tent grid (pitch 544x480, tents doubled again 05:00
  // «كبر الخيم كمان مرة»), one per quadrant, aligned to city cells
  // so named tents never overlap waiting tents: cityLayout reserves
  // the first 64 plot cells of each district. Premium plots and the
  // palace stay inside; only regular named houses live here.
  var NAMED_DISTRICTS = [
    { id: "ansar", gx: -7, gy: -2 }, { id: "nakhil", gx: 7, gy: -2 },
    { id: "souq", gx: 7, gy: 3 }, { id: "bir", gx: -7, gy: 3 }
  ];
  NAMED_DISTRICTS.forEach(function (d) {
    d.x = CITY.cx + d.gx * CITY.pitchX;
    d.y = CITY.cy + d.gy * CITY.pitchY;
  });
  var NAMED_RESERVE_PER_DISTRICT = 64;
  // Special tents just outside the south gate (guest + treasure):
  // no tent of any kind stands inside the wall except premium
  // plots and the palace.
  var SPECIAL_TENTS = [
    { id: "guest", x: 1805, y: 2280 }, { id: "treasure", x: 595, y: 2280 }
  ];
  function inSpecialTent(x, y) {
    return SPECIAL_TENTS.some(function (s) {
      return Math.hypot(x - s.x, y - s.y) < 620;
    });
  }
  var CITY_PALETTES = [ // tent canvas per district, readable from afar
    [0xe0a83e, 0xd9962e, 0xc98424, 0xe8b44a, 0xd18a2a], // ansar deep amber
    [0x8aa84e, 0x74963e, 0x9ab85e, 0x648434, 0xa8c46a], // nakhil olive green
    [0xd4764e, 0xc45e38, 0xe08a5e, 0xb44e2c, 0xcc6a42], // souq terracotta
    [0x74a68e, 0x5c9478, 0x8ab8a4, 0x4c8468, 0x9ac4ae]  // bir teal-sage
  ];
  var CITY_ROOFS = [0x7a3e14, 0x8a4a1e, 0x6e3410, 0x96521f,
    0x14665a, 0x556b2f, 0xc79a3b, 0x8f2e1e]; // incl teal/olive/gold/red trims
  // Atlas quarters (owner approved 2026-12-18 «نفذها»): historical
  // city quarters inside the same 60,000-tent census. Their tents keep
  // the ordinary numbering/search/claim flow; only canvas colours,
  // landmark architecture and travel chips mark the quarter. Open to
  // explore — no quests are invented here, locked events stay locked.
  var QUARTERS = [
    { id: "baghdad", slug: "baghdad", icon: "📚", ar: "بغداد", en: "Baghdad",
      x: 9200, y: -5400, rx: 4900, ry: 3900, accent: 0x14665a,
      palette: [0xc9a44e, 0x8aa84e, 0xd9962e, 0x74963e, 0xb4653a] },
    { id: "damascus", slug: "damascus", icon: "🕌", ar: "دمشق", en: "Damascus",
      x: -6800, y: -5400, rx: 4900, ry: 3900, accent: 0xc79a3b,
      palette: [0xd9a441, 0xc45e38, 0xe0a83e, 0xb3402e, 0xa87f4c] },
    { id: "cordoba", slug: "cordoba", icon: "📖", ar: "قرطبة", en: "Cordoba",
      x: 9200, y: 7120, rx: 4900, ry: 3900, accent: 0xb3402e,
      palette: [0xd4764e, 0xc9a44e, 0xb3402e, 0x8aa84e, 0xd9962e] },
    // Cairo (owner 2026-12-18 13:31 «ما نزلت القاهرة؟»): fourth
    // quarter in the empty southwest, mirror of Cordoba — same
    // radii and same 10,158 map units from the centre as the other
    // three, so the four quarters balance around the walled centre.
    { id: "cairo", slug: "cairo", icon: "🌙", ar: "القاهرة", en: "Cairo",
      x: -6800, y: 7120, rx: 4900, ry: 3900, accent: 0x2456a8,
      palette: [0xc9a44e, 0x4a7ab5, 0xd9962e, 0x2e6b8a, 0xb4653a] },
    // Jerusalem (owner 2026-12-19 «أضف حي القدس بعد قفل التصويت»):
    // fifth quarter due north on the cardinal avenue, same radii
    // and same 10,160 map units from the centre as the other four.
    { id: "jerusalem", slug: "jerusalem", icon: "🕌", ar: "القدس", en: "Jerusalem",
      x: 1200, y: -9300, rx: 4900, ry: 3900, accent: 0xb8860b,
      palette: [0xd9c49a, 0x8aa84e, 0xc9a44e, 0x2e8a7a, 0xe0d0a8] }
  ];
  function quarterNorm(q, x, y) {
    var dx = (x - q.x) / q.rx, dy = (y - q.y) / q.ry;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function quarterAt(x, y) {
    for (var i = 0; i < QUARTERS.length; i++)
      if (quarterNorm(QUARTERS[i], x, y) <= 1.18) return QUARTERS[i];
    return null;
  }
  // Landmark footprints stay clear of tents (no overlap): central
  // plaza/monument, Baghdad's round wall band, Damascus old-souq
  // street, Cordoba's river channel, Cairo's citadel terrace and
  // Jerusalem's al-Aqsa terrace south of the Dome of the Rock plaza.
  function inQuarterLandmark(x, y) {
    for (var i = 0; i < QUARTERS.length; i++) {
      var q = QUARTERS[i];
      var cx = (x - q.x) / 2350, cy = (y - q.y) / 1950;
      if (cx * cx + cy * cy < 1) return true;
      if (q.id === "baghdad") {
        // wide band: tent + evolution footprint clear of the wall ring
        var n = quarterNorm(q, x, y);
        if (n > 0.87 && n < 1.13) return true;
      } else if (q.id === "damascus") {
        if (Math.abs(x - q.x) < 3400 && Math.abs(y - (q.y + 2125)) < 1050)
          return true;
      } else if (q.id === "cordoba") {
        if (Math.abs(x - q.x) < 2700 && Math.abs(y - (q.y + 2465)) < 950)
          return true;
      } else if (q.id === "cairo") {
        if (Math.abs(x - q.x) < 3000 && Math.abs(y - (q.y + 2300)) < 950)
          return true;
      } else if (q.id === "jerusalem") {
        if (Math.abs(x - q.x) < 3000 && Math.abs(y - (q.y + 2300)) < 950)
          return true;
      }
    }
    return false;
  }
  // Avenues centre -> Atlas quarters are real streets (owner audit
  // 2026-12-18 05:52 «في بيوت داخلة على الشوارع»): no tent centre
  // within 380 map units of the avenue line, so the tent AND its
  // full evolution footprint (grand house 416x352) stay off the
  // 187-wide avenue surface.
  function onQuarterAvenue(x, y) {
    for (var i = 0; i < QUARTERS.length; i++) {
      var q = QUARTERS[i];
      var dx = q.x - CITY.cx, dy = q.y - CITY.cy;
      var len = Math.hypot(dx, dy);
      var t = ((x - CITY.cx) * dx + (y - CITY.cy) * dy) / len;
      if (t < 0 || t > len) continue;
      var d = Math.abs((x - CITY.cx) * dy - (y - CITY.cy) * dx) / len;
      if (d < 380) return true;
    }
    return false;
  }
  // Terrain first (owner order 2026-12-18): river east, dry wadi
  // west, farm valleys between districts, mountains on the horizon.
  // No waiting houses in river/farms; blocks thin toward the edges.
  function riverX(y) { return 17500 + Math.sin((y - CITY.cy) / 5000) * 1200; }
  // River length (owner 2026-12-18 13:09 «النهر قصير»): the channel
  // used to stop at y -12,680..14,160, inside the pannable map. It now
  // runs the full map north-south, past the tent sea to the horizon
  // ridge (z = +/-2,780 3D units), still east of Baghdad/Cordoba.
  var RIVER_Y0 = -152040, RIVER_Y1 = 153760;
  function wadiX(y) { return -14500 + Math.sin((y - CITY.cy) / 5600 + 1.2) * 1500; }
  var FARMS = [
    { x: 23200, y: -9200, rx: 3800, ry: 2400 },
    { x: -19800, y: -9200, rx: 3300, ry: 2300 },
    // SW farm valley moved south of the Cairo quarter (2026-12-18):
    // it used to sit inside the quarter ellipse (norm 0.52), which
    // would have left Cairo with far fewer tents than the other
    // quarters; now it is the farm belt beyond the citadel.
    { x: -6600, y: 15800, rx: 3600, ry: 2400 },
    { x: 23200, y: 10800, rx: 3500, ry: 2300 },
    // North farm valley moved north of the Jerusalem quarter
    // (2026-12-19): it sat inside the quarter ellipse, which would
    // have left Jerusalem with far fewer tents than the others;
    // now it is the farm belt beyond the quarter.
    { x: 1800, y: -17200, rx: 4000, ry: 2200 },
    { x: 1200, y: 13340, rx: 4100, ry: 2300 }
  ];
  function inFarm(x, y) {
    for (var i = 0; i < FARMS.length; i++) {
      var f = FARMS[i];
      var dx = (x - f.x) / (f.rx + 240), dy = (y - f.y) / (f.ry + 220);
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
      x: -31600, y: 860, rx: 4800, ry: 2800, locked: true },
    { id: "equestrian", icon: "🐎", ar: "ميدان الفروسية", en: "Equestrian Field",
      gamesAr: ["سباق الخيل"], gamesEn: ["Horse Race"],
      x: 34800, y: 860, rx: 4200, ry: 3000, locked: true },
    { id: "dar-shifa", icon: "🌙", ar: "دار الشفاء", en: "Dar al-Shifa",
      gamesAr: ["إنقاذ المرضى", "نبض المريض"],
      gamesEn: ["Patient Rescue", "Patient Pulse"],
      x: 23800, y: -20420, rx: 4000, ry: 2800, locked: true }
  ];
  function inVenue(x, y) {
    for (var i = 0; i < VENUES.length; i++) {
      var v = VENUES[i];
      var dx = (x - v.x) / (v.rx + 240), dy = (y - v.y) / (v.ry + 220);
      if (dx * dx + dy * dy < 1) return true;
    }
    return false;
  }
  // FUTURE_PLOTS (owner 2026-12-18 02:46 «خلي اماكن فاضي تماماً»
  // + 02:47 «حول الخريطة كلها»): completely empty reserved land
  // distributed around the WHOLE map for future buildings — inside
  // the wall, outside the quarters, near venues/cities, edges and
  // corners. No tents, no labels, no clutter; invisible to
  // visitors. Coordinates are 2D map units (x, y, rx, ry ellipse).
  // To build later: remove/ shrink the plot here and place the
  // building at (x, y); tents reflow around it automatically.
  var FUTURE_PLOTS = [
    // inside the wall (2)
    { id: "future-centre-ne", x: 2250, y: 60, rx: 520, ry: 420, zone: "centre" },
    { id: "future-centre-sw", x: 150, y: 1660, rx: 520, ry: 420, zone: "centre" },
    // beside each Atlas quarter (5)
    { id: "future-baghdad", x: 14200, y: -5400, rx: 900, ry: 1700, zone: "quarter" },
    { id: "future-damascus", x: -13800, y: -5400, rx: 2200, ry: 1700, zone: "quarter" },
    { id: "future-cordoba", x: 14200, y: 7120, rx: 900, ry: 1700, zone: "quarter" },
    { id: "future-cairo", x: -6800, y: 11800, rx: 2200, ry: 1100, zone: "quarter" },
    { id: "future-jerusalem", x: 1200, y: -14800, rx: 2200, ry: 1100, zone: "quarter" },
    // near locked venues (3)
    { id: "future-harbour", x: -31600, y: 5200, rx: 2200, ry: 1500, zone: "venue" },
    { id: "future-equestrian", x: 34800, y: 5400, rx: 2200, ry: 1500, zone: "venue" },
    { id: "future-dar-shifa", x: 23800, y: -15800, rx: 2200, ry: 1500, zone: "venue" },
    // mid-map open land between districts (3; future-north became
    // future-jerusalem when the quarter took the north, 2026-12-19)
    { id: "future-south", x: 1200, y: 9800, rx: 2000, ry: 1400, zone: "mid" },
    { id: "future-east", x: 23500, y: 860, rx: 2000, ry: 1400, zone: "mid" },
    { id: "future-west", x: -15200, y: 860, rx: 2000, ry: 1400, zone: "mid" },
    // edges + corners of the tent sea (8)
    { id: "future-ne", x: 26000, y: -14000, rx: 2600, ry: 1800, zone: "edge" },
    { id: "future-nw", x: -23600, y: -14000, rx: 2600, ry: 1800, zone: "edge" },
    { id: "future-se", x: 26000, y: 15600, rx: 2600, ry: 1800, zone: "edge" },
    { id: "future-sw", x: -23600, y: 15600, rx: 2600, ry: 1800, zone: "edge" },
    { id: "future-far-east", x: 42000, y: 860, rx: 2800, ry: 1900, zone: "edge" },
    { id: "future-far-west", x: -39600, y: 860, rx: 2800, ry: 1900, zone: "edge" },
    { id: "future-far-north", x: 1200, y: -22000, rx: 2800, ry: 1900, zone: "edge" },
    { id: "future-far-south", x: 1200, y: 23800, rx: 2800, ry: 1900, zone: "edge" }
  ];
  function inFuturePlot(x, y) {
    for (var i = 0; i < FUTURE_PLOTS.length; i++) {
      var f = FUTURE_PLOTS[i];
      var dx = (x - f.x) / (f.rx + 240), dy = (y - f.y) / (f.ry + 220);
      if (dx * dx + dy * dy < 1) return true;
    }
    return false;
  }
  // Named districts/areas across the whole map (owner 2026-12-18
  // 02:50 «كثر اسامي الاحياء والمناطق»): historical Arabic names,
  // wooden signs readable zoomed-in, hidden at overview (no
  // clutter), tent cards show their area. AR+EN.
  var AREAS = [
    { id: "ansar", ar: "حي الأنصار", en: "Ansar Quarter", x: -2608, y: -100, r: 2200, core: true },
    { id: "nakhil", ar: "بستان النخيل", en: "Palm Grove", x: 5008, y: -100, r: 2200, core: true },
    { id: "souq", ar: "حي السوق", en: "Souq Quarter", x: 5008, y: 2300, r: 2200, core: true },
    { id: "bir", ar: "حي البئر", en: "Well Quarter", x: -2608, y: 2300, r: 2200, core: true },
    { id: "muhajirun", ar: "حي المهاجرين", en: "Muhajirun Quarter", x: -8200, y: -6200, r: 5200 },
    { id: "hirafiyyun", ar: "حي الحرفيين", en: "Craftsmen Quarter", x: 14200, y: -7600, r: 5200 },
    { id: "nussakh", ar: "حي النسّاخ", en: "Scribes Quarter", x: 9200, y: -2400, r: 4200 },
    { id: "rumat", ar: "حي الرماة", en: "Archers Quarter", x: 26800, y: -4200, r: 5600 },
    { id: "aqiq", ar: "وادي العقيق", en: "Wadi al-Aqiq", x: -11600, y: 6200, r: 5200 },
    { id: "manara-hill", ar: "تل المنارة", en: "Minaret Hill", x: 1200, y: 14800, r: 5600 },
    { id: "riverbank", ar: "ضفة النهر", en: "River Bank", x: 18200, y: 5200, r: 5200 },
    { id: "muzariun", ar: "حي المزارعين", en: "Farmers Quarter", x: -9800, y: 14200, r: 5600 },
    { id: "tujjar", ar: "حي التجار", en: "Merchants Quarter", x: -19800, y: -5200, r: 5600 },
    { id: "darb-qafila", ar: "درب القافلة", en: "Caravan Trail", x: -14200, y: 860, r: 5200 },
    { id: "sayyadun", ar: "حي الصيادين", en: "Fishermen Quarter", x: -28200, y: 6200, r: 5600 },
    { id: "ruat", ar: "حي الرعاة", en: "Shepherds Quarter", x: -17800, y: 14800, r: 6000 },
    { id: "zaytun", ar: "بستان الزيتون", en: "Olive Grove", x: 18800, y: 14200, r: 6000 },
    { id: "hukama", ar: "حي الحكماء", en: "Sages Quarter", x: 9200, y: 8600, r: 4600 },
    { id: "gate-baghdad", ar: "بوابة بغداد", en: "Baghdad Gate", x: 3480, y: -980, r: 2600 },
    { id: "gate-damascus", ar: "بوابة دمشق", en: "Damascus Gate", x: -1880, y: -760, r: 2600 },
    { id: "gate-cordoba", ar: "بوابة قرطبة", en: "Cordoba Gate", x: 3480, y: 2680, r: 2600 },
    { id: "gate-cairo", ar: "بوابة القاهرة", en: "Cairo Gate", x: -1080, y: 2680, r: 2600 },
    { id: "gate-jerusalem", ar: "بوابة القدس", en: "Jerusalem Gate", x: 1200, y: -700, r: 2600 },
    { id: "shamali", ar: "الحي الشمالي", en: "North Quarter", x: 1200, y: -14200, r: 6400 },
    { id: "janubi", ar: "الحي الجنوبي", en: "South Quarter", x: -4200, y: 21800, r: 6800 },
    { id: "sharqi", ar: "الحي الشرقي", en: "East Quarter", x: 26200, y: 9800, r: 6400 },
    { id: "gharbi", ar: "الحي الغربي", en: "West Quarter", x: -23800, y: -10800, r: 6400 }
  ];
  function areaAt(x, y) {
    var best = null, bestD = 1e9;
    AREAS.forEach(function (a) {
      var d = Math.hypot(x - a.x, y - a.y) / a.r;
      if (d < bestD) { bestD = d; best = a; }
    });
    return bestD <= 1.6 ? best : null;
  }
  // Deterministic named plot -> position: square rings around the
  // district centre on the city grid, skipping lanes, avenues,
  // diagonals, terrain, venues, Atlas landmarks, future land and
  // anything inside/near the wall. Shared by 3D, 2D and app.js
  // housePos/search/claim, so a named house stands in exactly one
  // place on every device.
  function namedCellReserved(gx, gy, districtId) {
    // each named district stays in its own quadrant: no overlap
    // between districts however far the rings grow
    if (districtId === "ansar" && !(gx < 0 && gy < 0)) return true;
    if (districtId === "nakhil" && !(gx > 0 && gy < 0)) return true;
    if (districtId === "souq" && !(gx > 0 && gy > 0)) return true;
    if (districtId === "bir" && !(gx < 0 && gy > 0)) return true;
    if (((gx % 5) + 5) % 5 === 0) return true;      // sandy lane
    if (((gy % 4) + 4) % 4 === 0) return true;      // sandy lane
    var dx = gx * CITY.pitchX, dy = gy * CITY.pitchY;
    var wx = CITY.cx + dx, wy = CITY.cy + dy;
    if (Math.abs(dx) < 312 || Math.abs(dy) < 264) return true; // avenues
    if (insideWall(wx, wy, 1.22)) return true;       // walled centre
    var diag = Math.min(Math.abs(dy - 0.554 * dx),
      Math.abs(dy + 0.554 * dx)) / 1.143;
    if (diag < 440) return true;                     // diagonal avenues (footprint-clear)
    if (Math.abs(wx - riverX(wy)) < 1100) return true;
    if (Math.abs(wx - wadiX(wy)) < 800) return true;
    if (inFarm(wx, wy) || inVenue(wx, wy) ||
        inQuarterLandmark(wx, wy) || inFuturePlot(wx, wy) ||
        onQuarterAvenue(wx, wy) ||
        inSpecialTent(wx, wy)) return true;
    var msx = (wx - 2500) / 1100, msy = (wy - 1580) / 900;
    if (msx * msx + msy * msy < 1) return true;      // souq buffer
    if (wx > 1300 && wx < 4300 && Math.abs(wy - 860) < 520) return true;
    return false;
  }
  var namedCellsCache = {};
  function namedPlotCells(id, count) {
    var d = NAMED_DISTRICTS.filter(function (x) { return x.id === id; })[0] ||
      NAMED_DISTRICTS[0];
    var cache = namedCellsCache[d.id];
    if (cache && count < cache.length) return cache;
    var out = [];
    function take(cx, cy) {
      var gx = d.gx + cx, gy = d.gy + cy;
      if (!namedCellReserved(gx, gy, d.id))
        out.push({ x: CITY.cx + gx * CITY.pitchX,
          y: CITY.cy + gy * CITY.pitchY, gx: gx, gy: gy });
    }
    take(0, 0);
    for (var r = 1; out.length <= count; r++) {
      var cx, cy;
      for (cx = -r; cx <= r; cx++) take(cx, -r);
      for (cy = -r + 1; cy <= r; cy++) take(r, cy);
      for (cx = r - 1; cx >= -r; cx--) take(cx, r);
      for (cy = r - 1; cy >= -r + 1; cy--) take(-r, cy);
    }
    namedCellsCache[d.id] = out;
    return out;
  }
  function namedPlotPos(id, local) {
    local = Math.max(0, Math.floor(Number(local) || 0));
    var cell = namedPlotCells(id, local)[local];
    return { x: cell.x, y: cell.y };
  }
  var namedReservedKeysCache = null;
  function namedReservedKeys() {
    if (namedReservedKeysCache) return namedReservedKeysCache;
    var keys = {};
    NAMED_DISTRICTS.forEach(function (d) {
      namedPlotCells(d.id, NAMED_RESERVE_PER_DISTRICT - 1)
        .slice(0, NAMED_RESERVE_PER_DISTRICT)
        .forEach(function (c) { keys[c.gx + "," + c.gy] = true; });
    });
    namedReservedKeysCache = keys;
    return keys;
  }
  var cityLayoutCache = null;
  function cityLayout() {
    if (cityLayoutCache) return cityLayoutCache;
    var cand = [], gardens = [];
    var namedKeys = namedReservedKeys();
    for (var gy = -175; gy <= 175; gy++) {
      for (var gx = -200; gx <= 200; gx++) {
        if (((gx % 5) + 5) % 5 === 0) continue;      // sandy lane
        if (((gy % 4) + 4) % 4 === 0) continue;      // sandy lane
        var dx = gx * CITY.pitchX, dy = gy * CITY.pitchY;
        var wx = CITY.cx + dx, wy = CITY.cy + dy;
        if (Math.abs(dx) < 312 || Math.abs(dy) < 264) continue; // main avenues
        var norm = Math.sqrt((dx / CITY.coreRx) * (dx / CITY.coreRx) +
          (dy / CITY.coreRy) * (dy / CITY.coreRy));
        if (norm < 1.02) continue;                    // hero core
        if (insideWall(wx, wy, 1.22)) continue;       // walled centre
        if (namedKeys[gx + "," + gy]) continue;        // named-house plots
        if (norm > 1.25 && norm < 1.44) continue;     // ring avenue
        var diag = Math.min(Math.abs(dy - 0.554 * dx),
          Math.abs(dy + 0.554 * dx)) / 1.143;
        if (diag < 440) continue;                      // diagonal avenues (footprint-clear)
        if (Math.abs(wx - riverX(wy)) < 1100) continue;  // river + banks
        if (Math.abs(wx - wadiX(wy)) < 800) continue;    // dry wadi
        if (inFarm(wx, wy)) continue;                    // farm valleys
        if (inVenue(wx, wy)) continue;                   // locked venue plots
        if (inQuarterLandmark(wx, wy)) continue;         // Atlas landmarks
        if (onQuarterAvenue(wx, wy)) continue;           // quarter avenues
        if (inFuturePlot(wx, wy)) continue;              // future land
        if (inSpecialTent(wx, wy)) continue;             // guest/treasure tents
        // Market buffer (owner 2026-12-18): no waiting houses inside
        // the souq plaza or the east market street corridor.
        var msx = (wx - 2500) / 1100, msy = (wy - 1580) / 900;
        if (msx * msx + msy * msy < 1) continue;
        if (wx > 1300 && wx < 4300 && Math.abs(wy - 860) < 520) continue;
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
      // Uniform tent centred in a reserved evolution plot (544x480):
      // tent 296x244 — pulled back from the lanes after the owner
      // photo 2026-12-18 13:15 «للحين في بيوت ع الشارع» (rendered
      // tent + plot frame + blob shadow all encroached visually),
      // ridge height 0.62x
      // width, clear yard around it for كوخ→بيت→طابقين→دار كبيرة
      // (grand-house max footprint 416x352, inside the plot).
      h.w = 296 * (0.92 + s1 * 0.16); h.d = 244 * (0.92 + s2 * 0.16);
      var hs = hashStr("cht" + h.gx + "," + h.gy);
      h.h = h.w * 0.58 * (0.95 + hs * 0.1); // tent ridge height
      var quarter = quarterAt(h.x, h.y);
      h.quarter = quarter ? quarter.id : null;
      var area = areaAt(h.x, h.y);
      h.area = area ? area.id : null;
      h.color = quarter
        ? quarter.palette[Math.floor(h.seed * 997) % 5]
        : CITY_PALETTES[h.district][Math.floor(h.seed * 997) % 5];
      h.roof = quarter && s2 > 0.45 ? quarter.accent
        : CITY_ROOFS[Math.floor(s1 * 997) % (s2 > 0.55 ? 8 : 4)];
      h.roofType = Math.floor(hashStr("crt" + h.gx + "," + h.gy) * 997) % 3;
      // 0 flat parapet + roof room, 1 pitched, 2 dome
    });
    cityLayoutCache = { houses: houses, gardens: gardens, maxNorm: maxNorm,
      farms: FARMS, venues: VENUES, quarters: QUARTERS, areas: AREAS,
      futurePlots: FUTURE_PLOTS,
      riverX: riverX, wadiX: wadiX, riverY0: RIVER_Y0, riverY1: RIVER_Y1,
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
      var rad = i % 5 < 3 ? 320 + 6800 * Math.pow(r1, 1.5)
                          : 2200 + 17200 * Math.pow(r1, 1.7);
      var ang = r2 * Math.PI * 2;
      var x = CITY.cx + Math.cos(ang) * rad, y = CITY.cy + Math.sin(ang) * rad * 0.78;
      var vertical = r3 < 0.5;
      if (vertical) x = CITY.cx + Math.round((x - CITY.cx) / 680) * 680;
      else y = CITY.cy + Math.round((y - CITY.cy) / 480) * 480;
      out.push({ x: x, y: y, dir: Math.floor(r3 * 997) % 4,
        speed: 116 + r4 * 84, phase: r2 * 6.28,
        color: THOBES[i % THOBES.length], side: (i % 2 ? 26 : -26) });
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
        var gx0 = Math.floor((px - CITY.cx) / 680), gx1 = Math.floor((w.x - CITY.cx) / 680);
        if (gx0 !== gx1) { crossed = true; w.x = CITY.cx + Math.round((w.x - CITY.cx) / 680) * 680; }
      } else {
        var gy0 = Math.floor((py - CITY.cy) / 480), gy1 = Math.floor((w.y - CITY.cy) / 480);
        if (gy0 !== gy1) { crossed = true; w.y = CITY.cy + Math.round((w.y - CITY.cy) / 480) * 480; }
      }
      if (crossed && hashStr("turn" + i + "," + Math.round(w.x) + "," +
          Math.round(w.y) + "," + Math.floor(w.phase)) < 0.42) {
        w.dir = d[0] !== 0 ? (hashStr("td" + i + w.phase) < 0.5 ? 2 : 3)
                           : (hashStr("td" + i + w.phase) < 0.5 ? 0 : 1);
      }
      if (Math.abs(w.x - riverX(w.y)) < 680 &&
          Math.abs(w.y - 860) > 400 && Math.abs(w.y + 4860) > 400 &&
          Math.abs(w.y - 9140) > 400) {
        w.dir = w.x < riverX(w.y) ? 1 : 0;
        w.x += (w.x < riverX(w.y) ? -1 : 1) * 52;
      }
      var dx = w.x - CITY.cx, dy = w.y - CITY.cy;
      var norm = Math.sqrt((dx / CITY.coreRx) * (dx / CITY.coreRx) +
        (dy / CITY.coreRy) * (dy / CITY.coreRy));
      if (norm > 14.5 || Math.abs(dx) > 26000 || Math.abs(dy) > 20400) {
        w.dir = dx > 0 && Math.abs(dx) > Math.abs(dy) ? 1
          : dx < 0 && Math.abs(dx) > Math.abs(dy) ? 0 : dy > 0 ? 3 : 2;
        w.x = CITY.cx + Math.max(-25600, Math.min(25600, dx));
        w.y = CITY.cy + Math.max(-20000, Math.min(20000, dy));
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
    var quarterGroup = null, quarterHitMeshes = [], quarterSigns = [];
    var areaSigns = [];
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
    var phase2Jets = [], phase2Boats = [], phase2LampMat = null,
        phase2GlowMat = null;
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
      var pts = [[18, 0.576], [28, 0.576], [94, 0.925], [840, 1.309], [1040, 1.309]];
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
    var milkyWay = null, shootingStars = [], moonPhaseTex = null;
    var grandCaravan = null, grandCamels = [], treasureTent = null;
    var battleBanner = null, valleyMats = [], farmMeshRef = null;
    var windGust = 0;
    var fly = null, lastInteract = 0, lastLabelSort = 0;
    // Cinematic tour (demo): smooth 46s loop through village viewpoints;
    // any drag / wheel / zoom / fly-to stops it and notifies the UI.
    var touring = false, tourStart = 0, tourBlend = null;
    // Cinematic tour (owner approved 2026-12-18): 20 seconds,
    // harbour -> monument -> Baghdad -> Damascus -> Cordoba ->
    // Cairo -> Jerusalem -> centre.
    // Any tap/drag/wheel stops it (bindPointer); reduced-motion
    // visitors get a still first frame instead of camera motion.
    var TOUR_MS = 20000;
    var TOUR_KEYS = [ // target x,y,z, radius, phi, theta
      [-596, 2, 0, 160, 0.98, 0.55], [0, 2, 0, 104, 0.9, 1.35],
      [145, 2, -114, 116, 0.94, 2.2], [-145, 2, -114, 116, 0.94, 3.1],
      [145, 2, 114, 116, 0.94, 4.0], [-145, 2, 114, 116, 0.94, 4.9],
      [0, 2, -185, 116, 0.94, 5.7],
      [0, 2, 0, 112, 0.925, 0.55 + Math.PI * 2]
    ];
    function setTour(on) {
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
      var k = reducedMotion ? 0.18
        : Math.min(0.999, Math.max(0, ((now - tourStart) % TOUR_MS) / TOUR_MS));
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
      return aspect < 0.8 ? 140 : aspect < 1.15 ? 124 : 108;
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
      cam.radius = Math.min(1040, Math.max(9, cam.radius));
      goalRadius = Math.min(1040, Math.max(9, goalRadius));
      // theta is free (twist rotates); phi is user-tilted, clamped so
      // the camera never flips under the ground or fully top-down.
      cam.phi = Math.min(PHI_MAX, Math.max(PHI_MIN, cam.phi));
      cam.target.x = Math.min(660, Math.max(-660, cam.target.x));
      cam.target.z = Math.min(490, Math.max(-490, cam.target.z));
      cam.target.y = Math.min(12, Math.max(0, cam.target.y));
    }
    function flyTo(target, radius, phi) {
      if (!ready) return;
      if (touring) setTour(false);
      fly = {
        fromT: cam.target.clone(), toT: target.clone(),
        fromR: cam.radius, toR: Math.min(1040, Math.max(9, radius || cam.radius)),
        fromP: cam.phi, toP: phiForRadius(radius || cam.radius),
        fromTh: cam.theta, start: performance.now(), dur: reducedMotion ? 1 : 1150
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

    // Scenery placement guard (owner 2026-12-18 12:10): every new
    // tree/rock/tuft/reed is tested in MAP units against waiting
    // tent bboxes (spatial grid), named plots, premium plots,
    // roads, water, farms, venues, landmarks, future land and the
    // wall — scenery may decorate a bank or garden, never sit in
    // a tent, street or river. `allow` names the one zone a bank /
    // farm item legitimately belongs to.
    var sceneryGrid = null;
    function sceneryClear(x, y, r, allow) {
      r = r || 60; allow = allow || "";
      var dx = x - CITY.cx, dy = y - CITY.cy;
      if (insideWall(x, y, 1.04)) return false;
      if (Math.abs(dx) < 330 + r || Math.abs(dy) < 300 + r) return false;
      var diag = Math.min(Math.abs(dy - 0.554 * dx),
        Math.abs(dy + 0.554 * dx)) / 1.143;
      if (diag < 345 + r) return false;
      var ringN = Math.hypot(dx / CITY.coreRx, dy / CITY.coreRy);
      if (ringN > 1.24 && ringN < 1.46) return false;
      // sandy lanes every 5th column / 4th row (220 wide)
      var laneX = Math.abs(((dx / CITY.pitchX) % 5 + 5) % 5);
      laneX = Math.min(laneX, 5 - laneX) * CITY.pitchX;
      var laneY = Math.abs(((dy / CITY.pitchY) % 4 + 4) % 4);
      laneY = Math.min(laneY, 4 - laneY) * CITY.pitchY;
      var inCity = ringN < (cityLayout().maxNorm || 18);
      if (inCity && (laneX < 205 + r || laneY < 205 + r)) return false;
      if (onQuarterAvenue(x, y)) return false;
      if (allow !== "riverbank" && Math.abs(x - riverX(y)) < 760 + r)
        return false;
      if (allow === "riverbank" &&
          (Math.abs(x - riverX(y)) < 350 + r ||
           Math.abs(x - riverX(y)) > 980)) return false;
      if (allow !== "wadibank" && Math.abs(x - wadiX(y)) < 560 + r)
        return false;
      if (allow === "wadibank" &&
          (Math.abs(x - wadiX(y)) < 300 + r ||
           Math.abs(x - wadiX(y)) > 820)) return false;
      if (allow !== "farm" && inFarm(x, y)) return false;
      if (inVenue(x, y) || inQuarterLandmark(x, y) ||
          inFuturePlot(x, y) || inSpecialTent(x, y)) return false;
      var prem = opts.premiumPlots || [];
      for (var pi = 0; pi < prem.length; pi++)
        if (Math.abs(x - prem[pi].x) < 260 + r &&
            Math.abs(y - prem[pi].y) < 220 + r) return false;
      if (!sceneryGrid) {
        sceneryGrid = {};
        cityLayout().houses.forEach(function (h) {
          var k = Math.floor(h.x / 700) + "," + Math.floor(h.y / 700);
          (sceneryGrid[k] = sceneryGrid[k] || []).push(h);
        });
        NAMED_DISTRICTS.forEach(function (d) {
          namedPlotCells(d.id, NAMED_RESERVE_PER_DISTRICT - 1)
            .slice(0, NAMED_RESERVE_PER_DISTRICT).forEach(function (c) {
              var k = Math.floor(c.x / 700) + "," + Math.floor(c.y / 700);
              (sceneryGrid[k] = sceneryGrid[k] || []).push(
                { x: c.x, y: c.y, w: 420, d: 360 });
            });
        });
      }
      var gx = Math.floor(x / 700), gy = Math.floor(y / 700);
      for (var ax = gx - 1; ax <= gx + 1; ax++)
        for (var ay = gy - 1; ay <= gy + 1; ay++) {
          var cell = sceneryGrid[ax + "," + ay] || [];
          for (var ci = 0; ci < cell.length; ci++) {
            var h = cell[ci];
            if (Math.abs(x - h.x) < h.w / 2 + r &&
                Math.abs(y - h.y) < h.d / 2 + r) return false;
          }
        }
      return true;
    }
    // Deterministic rejection sampler: try hashed candidates until
    // `count` clear spots are found (or attempts run out).
    function scenerySpots(key, count, gen, r, allow) {
      var out = [], tries = 0;
      while (out.length < count && tries < count * 40) {
        var i = tries++;
        var pt = gen(i);
        if (pt && sceneryClear(pt.x, pt.y, r, allow)) out.push(pt);
      }
      return out;
    }
    function buildStatic() {
      var M = shared.mats;
      // sky dome + fog (day/night palette, updated per minute)
      skyTex = skyTexture(THREE, dn);
      var sky = new THREE.Mesh(new THREE.SphereGeometry(5800, 24, 14),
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
      sun.position.set(68, 92, 40); sun.castShadow = true;
      sun.shadow.mapSize.set(QUALITY_TIERS[qualityTier].shadow,
        QUALITY_TIERS[qualityTier].shadow);
      sun.shadow.camera.left = -124; sun.shadow.camera.right = 124;
      sun.shadow.camera.top = 124; sun.shadow.camera.bottom = -124;
      sun.shadow.camera.far = 520; sun.shadow.bias = -0.0006;
      sun.shadow.radius = 3;
      scene.add(sun); scene.add(sun.target);
      var fill = new THREE.DirectionalLight(new THREE.Color(dn.fillColor), dn.fillIntensity);
      fillLight = fill;
      fill.position.set(-60, 48, -52); scene.add(fill);
      // warm point lights that wake at night: mosque front + plaza
      [[0, 3.2, -1.5], [0, 2.6, 4.6]].forEach(function (pt) {
        var pl = new THREE.PointLight(0xffb84d, 0, 52, 1.6);
        pl.position.set(pt[0], pt[1], pt[2]);
        scene.add(pl); nightLights.push(pl);
      });

      // ground: big outer sand + village disc
      var outer = new THREE.Mesh(new THREE.CircleGeometry(5600, 64), mat(0xb98a52));
      outer.rotation.x = -Math.PI / 2; outer.position.y = -0.06;
      outer.receiveShadow = true; scene.add(outer);
      var sandTex = sandTexture(THREE);
      // square village ground (grid layout, not a disc)
      var disc = new THREE.Mesh(new THREE.PlaneGeometry(4700, 3700),
        sandTex ? new THREE.MeshStandardMaterial({ map: sandTex, color: 0x94703f, roughness: 1 })
                : mat(0xe09a3e));
      disc.rotation.x = -Math.PI / 2; disc.receiveShadow = true; scene.add(disc);
      // (no rim: the waiting city now runs to the horizon)

      // Ground patchwork (instanced, one draw call): broad clay /
      // olive / pale-sand tonal drifts under the city so the floor
      // is never one flat orange sheet. Three separated heights +
      // polygon offset = no z-fighting flicker while panning.
      var patchCols = [0x8a6234, 0x6e6238, 0xa87c44, 0x7c5228,
        0x655430, 0xb08d58, 0x575430];
      var patches = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 24),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.13,
          depthWrite: false, polygonOffset: true,
          polygonOffsetFactor: -1 }), 460);
      patches.frustumCulled = false; patches.renderOrder = 0;
      var pdummy = new THREE.Object3D(), pcol = new THREE.Color();
      for (var gp2 = 0; gp2 < 460; gp2++) {
        var pa = hashStr("gpa" + gp2) * Math.PI * 2;
        var pr = 30 + Math.pow(hashStr("gpr" + gp2), 0.72) * 980;
        pdummy.position.set(Math.cos(pa) * pr,
          0.018 + (gp2 % 3) * 0.012, Math.sin(pa) * pr * 0.78);
        pdummy.rotation.set(-Math.PI / 2, 0, hashStr("gprot" + gp2) * 3.14);
        pdummy.scale.set(46 + hashStr("gpw" + gp2) * 150,
          30 + hashStr("gph" + gp2) * 96, 1);
        pdummy.updateMatrix(); patches.setMatrixAt(gp2, pdummy.matrix);
        patches.setColorAt(gp2, pcol.setHex(patchCols[gp2 % 7]));
      }
      patches.instanceMatrix.needsUpdate = true;
      if (patches.instanceColor) patches.instanceColor.needsUpdate = true;
      scene.add(patches);
      // Dunes ONLY far beyond the tent sea (city edge ~660 units):
      // two crescent arcs of wind-shaped ridges with a lit crest
      // and shadowed slip face, never inside the city.
      var duneGeo = new THREE.SphereGeometry(1, 22, 12);
      (function shapeDune() {
        var p = duneGeo.attributes.position;
        for (var vi = 0; vi < p.count; vi++) {
          var vx = p.getX(vi), vy = p.getY(vi), vz = p.getZ(vi);
          var taper = Math.max(0.12, 1 - Math.abs(vx) * 0.72);
          p.setY(vi, vy * taper * (vz > 0 ? 0.55 : 1)); // slip face
          p.setZ(vi, vz * (0.72 + Math.max(0, vy) * 0.3));
        }
        duneGeo.computeVertexNormals();
      })();
      var dunes = new THREE.InstancedMesh(duneGeo,
        new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), 64);
      dunes.frustumCulled = false; dunes.receiveShadow = true;
      for (var di = 0; di < 64; di++) {
        var da = (di / 64) * Math.PI * 2 + hashStr("dune" + di) * 0.14;
        var drr = (di % 2 ? 3260 : 2780) + hashStr("duner" + di) * 460;
        var duneX = Math.cos(da) * drr, duneZ = Math.sin(da) * drr;
        // river valley pass: no dune may bury the extended channel
        var duneRiverX = (riverX(duneZ * WORLD_SCALE + CITY.cy) - CITY.cx) / WORLD_SCALE;
        if (Math.abs(duneZ) > 900 &&
            Math.abs(duneX - duneRiverX) < 420)
          duneX += (duneX < duneRiverX ? -1 : 1) *
            (420 - Math.abs(duneX - duneRiverX));
        pdummy.position.set(duneX, -1.2, duneZ);
        pdummy.rotation.set(0, -da + (hashStr("dunerot" + di) - 0.5) * 0.5, 0);
        pdummy.scale.set(150 + hashStr("dunew" + di) * 210,
          15 + hashStr("duneh" + di) * 22, 52 + hashStr("duned" + di) * 40);
        pdummy.updateMatrix(); dunes.setMatrixAt(di, pdummy.matrix);
        dunes.setColorAt(di, pcol.setHex(
          [0xd9a45e, 0xc98a44, 0xe6bc76, 0xb87a3a][di % 4]));
      }
      dunes.instanceMatrix.needsUpdate = true;
      if (dunes.instanceColor) dunes.instanceColor.needsUpdate = true;
      scene.add(dunes);
      // Mountains: FOUR layered rocky rings (foothills -> far
      // peaks -> hazy horizon) as instanced jittered cones with
      // per-instance rock colours, pale sunlit summit caps and
      // scree aprons. No snow (Madinah). All beyond the dunes'
      // inner arc, so nothing mountain-shaped enters the city.
      function rockyGeo(seed) {
        var g = new THREE.ConeGeometry(1, 1, 11, 4);
        var p = g.attributes.position;
        for (var vi = 0; vi < p.count; vi++) {
          var vy = p.getY(vi);
          if (vy < 0.49) {
            var band = 0.72 + hashStr(seed + "b" +
              Math.round((vy + 0.5) * 4)) * 0.42;
            var j = band * (0.82 + hashStr(seed + "j" + vi) * 0.42);
            p.setX(vi, p.getX(vi) * j);
            p.setZ(vi, p.getZ(vi) *
              (0.74 + hashStr(seed + "k" + vi) * 0.46));
            p.setY(vi, vy + (hashStr(seed + "y" + vi) - 0.5) * 0.07);
          }
        }
        g.computeVertexNormals();
        return g;
      }
      var mtnGeos = [rockyGeo("ma"), rockyGeo("mb"), rockyGeo("mc")];
      var mtnCols = [0x8a5636, 0x6e4530, 0x7d5a3e, 0x5f4030,
        0x9a6a42, 0x75503a, 0xa87a4e, 0x654632];
      var RINGS = [ // count, radius, radiusJitter, hMin, hSpan
        [58, 2920, 240, 92, 110],    // foothills
        [50, 3420, 330, 210, 190],  // near ridge
        [40, 4020, 440, 340, 280],  // far peaks
        [34, 4720, 520, 430, 320]   // hazy horizon giants
      ];
      var mtnTotal = RINGS.reduce(function (a, r) { return a + r[0]; }, 0);
      var mtnMeshes = mtnGeos.map(function (g) {
        var m = new THREE.InstancedMesh(g,
          new THREE.MeshStandardMaterial({ roughness: 1,
            flatShading: true }), mtnTotal);
        m.frustumCulled = false; m.count = 0; scene.add(m); return m;
      });
      var caps = new THREE.InstancedMesh(mtnGeos[0],
        new THREE.MeshStandardMaterial({ color: 0xd9bc8a, roughness: 1,
          flatShading: true }), mtnTotal);
      caps.frustumCulled = false; caps.count = 0; scene.add(caps);
      var scree = new THREE.InstancedMesh(
        new THREE.ConeGeometry(1, 0.16, 18),
        new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }),
        mtnTotal);
      scree.frustumCulled = false; scree.count = 0;
      scree.receiveShadow = true; scene.add(scree);
      RINGS.forEach(function (ring, ri) {
        for (var mI = 0; mI < ring[0]; mI++) {
          var ma = (mI / ring[0]) * Math.PI * 2 +
            hashStr("mtn" + ri + mI) * 0.13 + ri * 0.37;
          var mr = ring[1] + hashStr("mtnr" + ri + mI) * ring[2];
          var mh = ring[3] + hashStr("mtnh" + ri + mI) * ring[4];
          var mw = mh * (0.95 + hashStr("mtnw" + ri + mI) * 0.85);
          var mx = Math.cos(ma) * mr, mz = Math.sin(ma) * mr;
          // river valley pass through every mountain ring: shift any
          // peak (and its cap/scree, which reuse mx) clear of the
          // channel + banks so the river reaches the horizon open.
          var mtnRiverX = (riverX(mz * WORLD_SCALE + CITY.cy) - CITY.cx) / WORLD_SCALE;
          var mtnClear = mw * 1.3 + 46;
          if (Math.abs(mz) > 900 && Math.abs(mx - mtnRiverX) < mtnClear)
            mx += (mx < mtnRiverX ? -1 : 1) *
              (mtnClear - Math.abs(mx - mtnRiverX));
          var mesh = mtnMeshes[mI % 3], idx = mesh.count++;
          pdummy.position.set(mx, mh / 2 - 3, mz);
          pdummy.rotation.set(0, hashStr("mtnrot" + ri + mI) * Math.PI, 0);
          pdummy.scale.set(mw, mh, mw * (0.6 + hashStr("mtnd" + ri + mI) * 0.42));
          pdummy.updateMatrix(); mesh.setMatrixAt(idx, pdummy.matrix);
          // far rings pale toward the fog colour = aerial depth
          mesh.setColorAt(idx, pcol.setHex(mtnCols[(mI * 3 + ri * 2) % 8])
            .lerp(new THREE.Color(dn.fog), ri * 0.16));
          if (ri >= 1) { // sunlit rocky summit, not snow
            var cidx = caps.count++;
            pdummy.position.set(mx, mh - mh * 0.16 - 3, mz);
            pdummy.scale.set(mw * 0.32, mh * 0.32, mw * 0.24);
            pdummy.updateMatrix(); caps.setMatrixAt(cidx, pdummy.matrix);
          }
          var sidx = scree.count++;
          pdummy.position.set(mx * 0.985, 1.5, mz * 0.985);
          pdummy.rotation.set(0, hashStr("scr" + ri + mI) * 3, 0);
          pdummy.scale.set(mw * 1.25, mh * 0.16, mw * 0.95);
          pdummy.updateMatrix(); scree.setMatrixAt(sidx, pdummy.matrix);
          scree.setColorAt(sidx, pcol.setHex(
            [0xc9a468, 0xb98a52, 0xa87a4a][mI % 3])
            .lerp(new THREE.Color(dn.fog), ri * 0.14));
        }
      });
      mtnMeshes.concat([caps, scree]).forEach(function (m) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      });
      shared.horizonMat = null;
    /* ---------- layered horizon ridges (far backdrop) ---------- */
    (function () {
      var cv = document.createElement("canvas");
      cv.width = 2048; cv.height = 256;
      var g = cv.getContext("2d");
      g.clearRect(0, 0, 2048, 256);
      var seedN = 0;
      var rng = function () { return hashStr("horizon" + (seedN++)); };
      [[0.34, "rgba(112,96,110,0.55)", 0.05], [0.52, "rgba(96,72,66,0.72)", 0.085],
       [0.72, "rgba(74,54,48,0.92)", 0.12]].forEach(function (layer) {
        var base = 256 * layer[0], amp = 256 * layer[2];
        g.fillStyle = layer[1];
        g.beginPath(); g.moveTo(0, 256);
        var peaks = [];
        for (var x = 0; x <= 2048; x += 64) {
          peaks.push(base - amp * (0.35 + rng() * 0.95) -
            amp * 0.7 * Math.abs(Math.sin(x * 0.011 + layer[0] * 9)));
        }
        peaks[peaks.length - 1] = peaks[0];
        for (var i = 0; i < peaks.length; i++) {
          var px = i * 64;
          g.lineTo(px, peaks[i]);
          if (i < peaks.length - 1) {
            g.lineTo(px + 32, Math.max(peaks[i], peaks[i + 1]) + amp * 0.22);
          }
        }
        g.lineTo(2048, 256); g.closePath(); g.fill();
        /* pale sunlit caps on the near ridge */
        if (layer[0] > 0.7) {
          g.fillStyle = "rgba(232,214,190,0.85)";
          for (var c = 0; c < peaks.length - 1; c++) {
            if (peaks[c] < base - amp * 0.75) {
              g.beginPath();
              g.moveTo(c * 64 - 15, peaks[c] + 13);
              g.lineTo(c * 64, peaks[c]);
              g.lineTo(c * 64 + 15, peaks[c] + 13);
              g.lineTo(c * 64, peaks[c] + 7);
              g.closePath(); g.fill();
            }
          }
        }
      });
      var tex = new THREE.CanvasTexture(cv);
      tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = 2;
      tex.encoding = THREE.sRGBEncoding;
      shared.horizonMat = new THREE.MeshBasicMaterial({
        map: tex, transparent: true, depthWrite: false,
        side: THREE.BackSide, fog: false });
      var horizon = new THREE.Mesh(
        new THREE.CylinderGeometry(2550, 2550, 620, 72, 1, true),
        shared.horizonMat);
      horizon.position.y = 205;
      horizon.renderOrder = -1;
      horizon.frustumCulled = false;
      scene.add(horizon);
    })();
      // square district tints + tidy straight dirt streets:
      // main cross avenues and grid streets between house rows.
      var streetMat = new THREE.MeshStandardMaterial({
        color: 0x5e3d1c, roughness: 1,
        polygonOffset: true, polygonOffsetFactor: -3 });
      var streetEdgeMat = new THREE.MeshStandardMaterial({
        color: 0xa17a49, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 });
      function street(x, z, w, len, vertical) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(
          vertical ? w : len, vertical ? len : w), streetMat);
        m.rotation.x = -Math.PI / 2; m.position.set(x, 0.12, z); m.renderOrder = 2;
        m.receiveShadow = true; scene.add(m);
        // Painted earth shoulders stay inside the existing road footprint.
        var edge = new THREE.Mesh(new THREE.PlaneGeometry(
          vertical ? 0.16 : len, vertical ? len : 0.16), streetEdgeMat);
        edge.rotation.x = -Math.PI / 2;
        edge.position.set(x + (vertical ? w/2-0.08 : 0), 0.125, z + (vertical ? 0 : w/2-0.08));
        edge.receiveShadow = true; scene.add(edge);
        var opposite = edge.clone();
        opposite.position.set(x - (vertical ? w/2-0.08 : 0), 0.125, z - (vertical ? 0 : w/2-0.08));
        scene.add(opposite);
      }
      var GSX = 544 / WORLD_SCALE, GSZ = 480 / WORLD_SCALE; // 8x-tent plot pitch
      opts.districts.forEach(function (d) {
        // district ground/streets sit with the named houses OUTSIDE
        // the wall; the centre keeps only mosque/souq/well/premium/
        // palace/plaza (owner 04:58-05:01)
        var p = to3D(d.home || d);
        var tint = new THREE.Mesh(new THREE.PlaneGeometry(GSX * 4.2, GSZ * 4.2),
          new THREE.MeshStandardMaterial({ color: d.tint3d, roughness: 1,
            transparent: true, opacity: 0.2, depthWrite: false }));
        tint.rotation.x = -Math.PI / 2; tint.position.set(p.x, 0.04, p.z);
        tint.receiveShadow = true; scene.add(tint);
        // Ground-level district frame: subtle, continuous, no new obstacles.
        var districtFrameMat = new THREE.MeshStandardMaterial({
          color: d.tint3d || 0xb69a68, roughness: 1,
          polygonOffset: true, polygonOffsetFactor: -2 });
        var halfX = GSX * 2.1, halfZ = GSZ * 2.1;
        [-1, 1].forEach(function (side) {
          var horizontal = new THREE.Mesh(new THREE.PlaneGeometry(halfX * 2, 0.22), districtFrameMat);
          horizontal.rotation.x = -Math.PI / 2;
          horizontal.position.set(p.x, 0.055, p.z + side * (halfZ - 0.11));
          horizontal.receiveShadow = true; scene.add(horizontal);
          var vertical = new THREE.Mesh(new THREE.PlaneGeometry(0.22, halfZ * 2 - 0.44), districtFrameMat);
          vertical.rotation.x = -Math.PI / 2;
          vertical.position.set(p.x + side * (halfX - 0.11), 0.055, p.z);
          vertical.receiveShadow = true; scene.add(vertical);
        });
        for (var gi = -2; gi <= 2; gi++) {
          street(p.x + (gi + 0.5) * GSX, p.z, 1.6, GSZ * 4.2, true);
          street(p.x, p.z + (gi + 0.5) * GSZ, 1.6, GSX * 4.2, false);
        }
      });
      // Tidy centre axis (owner 2026-12-18 05:53 «رتب المنتصف بشكل
      // ارتب»): straight paths only — mosque (north) -> plaza +
      // monument (centre, map y=1010) -> Beit al-Noor palace
      // (south); well (west) -> plaza -> souq (east) on one line.
      // Paths stop at the plaza and never cross premium plots.
      street(0, -6.4, 2.4, 12.8, true);        // mosque -> plaza
      street(0, 8.6, 2.4, 6.2, true);          // plaza -> palace
      street(-9.6, 2.73, 2.4, 19.2, false);    // well -> plaza
      street(9.6, 2.73, 2.4, 19.2, false);     // plaza -> souq
      // packed-earth square plaza south of the mosque sahn, clear
      // of both premium columns (map 925..1475 x 867..1153)
      var plaza = new THREE.Mesh(new THREE.PlaneGeometry(10, 5.2),
        new THREE.MeshStandardMaterial({ color: 0xb08d58, roughness: 1,
          transparent: true, opacity: 0.82, depthWrite: false }));
      plaza.rotation.x = -Math.PI / 2;
      plaza.position.set(0, 0.14, 2.73);
      plaza.receiveShadow = true; scene.add(plaza);
      // sahn-style diamond inlay + benches + lanterns around the plaza
      // Clear ring around منارة أَثَر: gold-edged circle, nothing inside.
      var monRing = new THREE.Mesh(new THREE.RingGeometry(3.1, 3.55, 40),
        new THREE.MeshStandardMaterial({ color: 0xc79a3b, roughness: 0.7,
          transparent: true, opacity: 0.85, depthWrite: false,
          side: THREE.DoubleSide }));
      monRing.rotation.x = -Math.PI / 2; monRing.position.set(0, 0.2, 2.73);
      monRing.receiveShadow = true; scene.add(monRing);
      var monDisc = new THREE.Mesh(new THREE.CircleGeometry(3.1, 40),
        new THREE.MeshStandardMaterial({ color: 0xe6d3a3, roughness: 1,
          transparent: true, opacity: 0.9, depthWrite: false }));
      monDisc.rotation.x = -Math.PI / 2; monDisc.position.set(0, 0.17, 2.73);
      monDisc.receiveShadow = true; scene.add(monDisc);
      // Flat geometric paving around the monument; no collision or plot changes.
      var pavingMat = new THREE.MeshStandardMaterial({ color: 0x9d7544, roughness: 0.95,
        polygonOffset: true, polygonOffsetFactor: -5 });
      var pavingGold = new THREE.MeshStandardMaterial({ color: 0xd9b879, roughness: 0.85,
        polygonOffset: true, polygonOffsetFactor: -5 });
      for (var pi = 0; pi < 16; pi++) {
        var pa = pi * Math.PI / 8;
        var tile = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.38), pi % 2 ? pavingMat : pavingGold);
        tile.rotation.set(-Math.PI / 2, 0, pa + Math.PI / 4);
        tile.position.set(Math.cos(pa) * 3.32, 0.215, 2.73 + Math.sin(pa) * 3.32);
        tile.receiveShadow = true; scene.add(tile);
      }
      // Matching inlaid borders along the long sides of the existing plaza.
      [-2.42, 2.42].forEach(function (offset) {
        [-1, 1].forEach(function (side) {
          var border = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.12), pavingGold);
          border.rotation.x = -Math.PI / 2;
          border.position.set(side * 4.2, 0.19, 2.73 + offset);
          border.receiveShadow = true; scene.add(border);
        });
      });
      [[-4.4, 0.6], [4.4, 0.6], [-4.4, 4.9], [4.4, 4.9]].forEach(function (bp) {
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
      // well west of the plaza, clear of premium plots (centre
      // pass 2026-12-18); market stalls arrive later via events
      buildWell(-14, 2.73, 2, false); // map (430, 1010), on the centre axis
      // palm grove (nakhil) on street intersections + avenue palms
      var nak = to3D(opts.districts[1].home || opts.districts[1]);
      for (var pI = 0; pI < 20; pI++) {
        var palmX = nak.x + ((pI % 5) - 2 + 0.5) * (272 / WORLD_SCALE);
        var palmZ = nak.z + (Math.floor(pI / 5) - 2 + 0.5) * (240 / WORLD_SCALE);
        var mapX = palmX * WORLD_SCALE + 1200, mapY = palmZ * WORLD_SCALE + 860;
        var onPrem = (opts.premiumPlots || []).some(function (pp) {
          return Math.abs(mapX - pp.x) < 340 && Math.abs(mapY - pp.y) < 280; });
        if (!onPrem) buildPalm(palmX, palmZ, 1.15);
      }
      [[-13.78, -8.36], [-13.78, -4.73], [13.78, -8.36], [13.78, -4.73],
       [-13.78, 4.73], [13.78, 4.73], [-4.09, 0], [4.09, 0],
       [0, -9.82], [0, 9.82]
      ].forEach(function (pt, i4) { buildPalm(pt[0], pt[1], 1.15 + (i4 % 3) * 0.15); });
      // Rocks + dry tufts ONLY on verified-clear ground (garden
      // squares, bank margins, outer scrub) — the old random ring
      // put tuft lines across streets and tent plots.
      var rockSpots = scenerySpots("rock", 150, function (i) {
        var a = hashStr("rocka" + i) * Math.PI * 2;
        var rr = 2600 + hashStr("rockr" + i) * 26000;
        return { x: CITY.cx + Math.cos(a) * rr,
                 y: CITY.cy + Math.sin(a) * rr * 0.82 };
      }, 90, "");
      var tuftSpots = scenerySpots("tuft", 260, function (i) {
        if (i % 2 === 0) { // river/wadi bank scrub
          var y = -11500 + hashStr("tufty" + i) * 24500;
          var onRiver = i % 4 === 0;
          return { x: (onRiver ? riverX(y) : wadiX(y)) +
              (hashStr("tufts" + i) > 0.5 ? 1 : -1) *
              (onRiver ? 820 : 620), y: y, bank: onRiver ? "riverbank" : "wadibank" };
        }
        var a = hashStr("tufta" + i) * Math.PI * 2;
        var rr = 2400 + hashStr("tuftr" + i) * 24000;
        return { x: CITY.cx + Math.cos(a) * rr,
                 y: CITY.cy + Math.sin(a) * rr * 0.82 };
      }, 55, "");
      // bank tufts were sampled with the generic guard; re-filter
      tuftSpots = tuftSpots.filter(function (pt) {
        return sceneryClear(pt.x, pt.y, 55, pt.bank || "");
      });
      var rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0),
        new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }),
        Math.max(1, rockSpots.length));
      var tuftGeo = new THREE.ConeGeometry(0.34, 1.15, 7);
      tuftGeo.translate(0, 0.5, 0);
      var tuft = new THREE.InstancedMesh(tuftGeo,
        new THREE.MeshLambertMaterial({ color: 0xffffff }),
        Math.max(1, tuftSpots.length * 3));
      var dummy = new THREE.Object3D(), rcol = new THREE.Color();
      rockSpots.forEach(function (pt, rI) {
        var p = to3D(pt);
        var rs = 0.7 + hashStr("rocks" + rI) * 2.4;
        dummy.position.set(p.x, 0.18 * rs, p.z);
        dummy.rotation.set(hashStr("rockx" + rI) * 0.4,
          hashStr("rockrot" + rI) * 3, hashStr("rockz" + rI) * 0.4);
        dummy.scale.set(rs, rs * 0.58, rs * (0.7 + hashStr("rockd" + rI) * 0.5));
        dummy.updateMatrix(); rock.setMatrixAt(rI, dummy.matrix);
        rock.setColorAt(rI, rcol.setHex(
          [0x8a5a30, 0xa87a4a, 0x6b4a38, 0xb08a5e, 0x7d6248][rI % 5]));
      });
      var tuftIdx = 0;
      tuftSpots.forEach(function (pt, tI) {
        var p = to3D(pt);
        for (var blade = 0; blade < 3; blade++) {
          var ts = 0.65 + hashStr("tufts" + tI + blade) * 0.95;
          dummy.position.set(p.x + (blade - 1) * 0.22, 0,
            p.z + (hashStr("tuftz" + tI + blade) - 0.5) * 0.4);
          dummy.rotation.set((hashStr("tuftx" + tI + blade) - 0.5) * 0.55, 0,
            (blade - 1) * 0.34);
          dummy.scale.set(ts, ts, ts); dummy.updateMatrix();
          tuft.setMatrixAt(tuftIdx, dummy.matrix);
          tuft.setColorAt(tuftIdx, rcol.setHex(
            [0x7a8a35, 0x5f7a2e, 0xa89a42, 0x4a6b2f, 0x8a9a3e][tuftIdx % 5]));
          tuftIdx++;
        }
      });
      tuft.count = tuftIdx;
      [rock, tuft].forEach(function (m) {
        m.frustumCulled = false;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        m.receiveShadow = true; scene.add(m);
      });
      // Ground details he liked in the demo: garden patches, hedges,
      // flowers and round trees (all instanced, deterministic spots).
      shared.lampMat = mat(0xffe9a8, { emissive: 0xffd98a, emissiveIntensity: dn.lampGlow });
      buildGroundDetails(dummy);
      // Layered drifting clouds: bright crowns + shaded flat bases,
      // high and wide so they dress the horizon without covering
      // the village at default zoom.
      var cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff,
        roughness: 1, transparent: true, opacity: 0.62, flatShading: true });
      var cloudShadeMat = new THREE.MeshStandardMaterial({ color: 0xc9d4dc,
        roughness: 1, transparent: true, opacity: 0.5, flatShading: true });
      shared.cloudMat = cloudMat; shared.cloudShadeMat = cloudShadeMat;
      var puffGeo = new THREE.IcosahedronGeometry(1, 1);
      for (var cI = 0; cI < 16; cI++) {
        var cloud = new THREE.Group();
        var puffs = 6 + Math.floor(hashStr("cloudp" + cI) * 5);
        var span = 46 + hashStr("cloudspan" + cI) * 54;
        for (var pj = 0; pj < puffs; pj++) {
          var k = puffs === 1 ? 0.5 : pj / (puffs - 1);
          var bulk = Math.sin(k * Math.PI) * 0.75 + 0.35;
          var puff = new THREE.Mesh(puffGeo, cloudMat);
          var ps = (7 + hashStr("puff" + cI + pj) * 8) * bulk;
          puff.scale.set(ps * 1.45, ps * 0.42, ps);
          puff.position.set((k - 0.5) * span,
            bulk * 3.4 + (hashStr("puffy" + cI + pj) - 0.5) * 2.2,
            (hashStr("puffz" + cI + pj) - 0.5) * 15);
          cloud.add(puff);
          var shade = new THREE.Mesh(puffGeo, cloudShadeMat);
          shade.scale.set(ps * 1.3, ps * 0.26, ps * 0.88);
          shade.position.set(puff.position.x, -1.7, puff.position.z);
          cloud.add(shade);
        }
        var ca = hashStr("clouda" + cI) * Math.PI * 2;
        var cr = 620 + hashStr("cloudr" + cI) * 1250;
        cloud.position.set(Math.cos(ca) * cr,
          245 + hashStr("cloudy" + cI) * 130, Math.sin(ca) * cr);
        cloud.rotation.y = hashStr("cloudrot" + cI) * Math.PI;
        cloud.userData = { sp: 2.2 + hashStr("clouds" + cI) * 3.0 };
        scene.add(cloud); clouds.push(cloud);
      }
      // birds (flock of 9, V formation, periodic crossing)
      for (var bI = 0; bI < 9; bI++) {
        var bird = new THREE.Group();
        var wingGeo = new THREE.BoxGeometry(1.7, 0.09, 0.32);
        var wingMat = mat(0x4a3220);
        var wl = new THREE.Mesh(wingGeo, wingMat); wl.position.x = -0.84;
        var wr = new THREE.Mesh(wingGeo, wingMat); wr.position.x = 0.84;
        bird.add(wl); bird.add(wr);
        bird.userData = { wl: wl, wr: wr, phase: bI * 1.7, r: 34 + bI * 6.4, h: 25 + bI * 2.2 };
        scene.add(bird); birds.push(bird);
      }
      buildMilestones(M);
      buildMonument(M);
      buildWallAndAvenues(M);
      buildLandmarkSigns(M);
      buildCity();
      buildAtlasQuarters(M);
      buildAreaSigns();
      buildVenues(M);
      buildPhase2World(M);
      // Centre stays uncluttered (owner 02:45): district signs live
      // at the outer corners only, not inside the wall.
      opts.districts.forEach(function (d) { d._sign = null; });
    }
    // منارة أَثَر: collective monument at the plaza heart, built in
    // 5 visible stages with scaffolding while under construction.
    // Stage comes from app.js (real house count); sign shows x/5.

    function buildAreaSigns() {
      areaSigns.forEach(function (it) { scene.remove(it.sign); });
      areaSigns = [];
      AREAS.forEach(function (a) {
        var p = to3D(a);
        // wooden sign: brown board, cream letters, two posts
        var sign = makeSign(lang === "en" ? a.en : a.ar,
          { bg: "rgba(93,61,30,0.95)", fg: "#F7EED8",
            border: "rgba(217,168,92,0.9)" }, a.core ? 8.5 : 10);
        if (!sign) return;
        sign.position.set(p.x, a.core ? 6 : 8, p.z);
        sign.visible = false;
        scene.add(sign);
        [-2.6, 2.6].forEach(function (off) {
          var post = new THREE.Mesh(shared.boxGeo, mat(0x6b4423));
          post.scale.set(0.35, a.core ? 6 : 8, 0.35);
          post.position.set(p.x + off, (a.core ? 6 : 8) / 2, p.z);
          post.castShadow = true; scene.add(post);
        });
        areaSigns.push({ sign: sign, area: a });
      });
    }
    function buildWallAndAvenues(M) {
      var dummy = new THREE.Object3D();
      var rx = WALL.rx / WORLD_SCALE, rz = WALL.ry / WORLD_SCALE;
      // gate angles: cardinal avenues + avenues to the 5 quarters
      var gates = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
      QUARTERS.forEach(function (q) {
        gates.push(Math.atan2((q.y - CITY.cy) / WALL.ry,
          (q.x - CITY.cx) / WALL.rx));
      });
      function nearGate(a) {
        return gates.some(function (g) {
          var d = Math.abs(((a - g) % (Math.PI * 2) + Math.PI * 3) %
            (Math.PI * 2) - Math.PI);
          return d < 0.085;
        });
      }
      var segs = 180;
      var wall = new THREE.InstancedMesh(shared.boxGeo, mat(0xc98a4a), segs);
      var cren = new THREE.InstancedMesh(shared.boxGeo, mat(0xa86a34), segs);
      var towers = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(1.05, 1.25, 3.6, 10), mat(0xb97e3e), 24);
      var caps = new THREE.InstancedMesh(
        new THREE.ConeGeometry(1.35, 1.1, 10), mat(0x14665a), 24);
      [wall, cren, towers, caps].forEach(function (m) {
        m.frustumCulled = false; m.castShadow = true;
        m.receiveShadow = true; scene.add(m); });
      var ti = 0;
      for (var i = 0; i < segs; i++) {
        var a = i / segs * Math.PI * 2;
        var x = Math.cos(a) * rx, z = Math.sin(a) * rz;
        var yaw = Math.atan2(-Math.sin(a) * rz, Math.cos(a) * rx);
        var segLen = 2 * Math.PI * Math.sqrt((rx * rx + rz * rz) / 2) / segs;
        var hideSeg = nearGate(a);
        dummy.position.set(x, hideSeg ? -6 : 1.2, z);
        dummy.rotation.set(0, -yaw, 0);
        dummy.scale.set(segLen * 1.06, 2.4, 0.95);
        dummy.updateMatrix(); wall.setMatrixAt(i, dummy.matrix);
        dummy.position.y = hideSeg ? -6 : 2.65;
        dummy.scale.set(segLen * 0.55, 0.5, 1.05);
        dummy.updateMatrix(); cren.setMatrixAt(i, dummy.matrix);
        if (i % 8 === 0 && ti < 24 && !nearGate(a)) {
          dummy.position.set(x, 1.8, z); dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1); dummy.updateMatrix();
          towers.setMatrixAt(ti, dummy.matrix);
          dummy.position.y = 4.15; dummy.updateMatrix();
          caps.setMatrixAt(ti, dummy.matrix);
          ti++;
        }
      }
      towers.count = caps.count = ti;
      // gate towers flanking each gate
      gates.forEach(function (g) {
        [-0.11, 0.11].forEach(function (off) {
          var a2 = g + off;
          var gx = Math.cos(a2) * rx, gz = Math.sin(a2) * rz;
          cyl(1.25, 1.45, 4.4, 10, mat(0xc98a4a), gx, 2.2, gz);
          // Decorative tower bands, kept within the gate tower footprint.
          cyl(1.31, 1.31, 0.15, 10, mat(0xe0bd78), gx, 3.95, gz);
          cyl(1.39, 1.39, 0.13, 10, mat(0x8d6239), gx, 1.15, gz);
          var finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(0xc9a34d));
          finial.position.set(gx, 5.82, gz); scene.add(finial);
          var cap = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.3, 10),
            mat(0x14665a));
          cap.position.set(gx, 5.05, gz); cap.castShadow = true;
          scene.add(cap);
        });
      });
      [wall, cren, towers, caps].forEach(function (m) {
        m.instanceMatrix.needsUpdate = true; });
      // avenues centre -> Atlas quarters (sandy, tent-free by layout)
      var aveMat2 = new THREE.MeshLambertMaterial({ color: 0x6b4423,
        polygonOffset: true, polygonOffsetFactor: -1 });
      QUARTERS.forEach(function (q) {
        var c = to3D(q);
        var len = Math.hypot(c.x, c.z);
        // avenue starts at its wall gate, not under the centre
        var tGate = 1 / Math.hypot((q.x - CITY.cx) / WALL.rx,
          (q.y - CITY.cy) / WALL.ry);
        var segLen = len * (1 - tGate);
        var ave = new THREE.Mesh(new THREE.PlaneGeometry(2.6, segLen), aveMat2);
        ave.rotation.x = -Math.PI / 2;
        ave.rotation.z = Math.atan2(c.x, c.z) + Math.PI;
        ave.position.set(c.x * (1 + tGate) / 2, 0.16, c.z * (1 + tGate) / 2);
        ave.renderOrder = 3;
        ave.receiveShadow = true; scene.add(ave);
        // palms flanking the avenue outside the wall
        for (var pi = 1; pi <= 5; pi++) {
          var k = 0.32 + pi * 0.13;
          var px = c.x * k, pz = c.z * k;
          var perp = Math.atan2(c.z, c.x) + Math.PI / 2;
          buildPalm(px + Math.cos(perp) * 3.4, pz + Math.sin(perp) * 3.4, 1.9);
          buildPalm(px - Math.cos(perp) * 3.4, pz - Math.sin(perp) * 3.4, 1.9);
        }
      });
    }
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
        var key = Math.floor((h.x - CITY.cx) / 6400) + "," +
          Math.floor((h.y - CITY.cy) / 6400);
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
        blob.frustumCulled = false; blob.renderOrder = 4;
        var band = new THREE.InstancedMesh(
          new THREE.RingGeometry(0.47, 0.5, 4), roofMat, list.length);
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
          dummy.position.set(p.x + shX * shLen * 0.16, 0.24,
            p.z + shZ * shLen * 0.16);
          dummy.scale.set(w * 1.04, d * 1.04, 1);
          dummy.updateMatrix(); blob.setMatrixAt(i, dummy.matrix);
          body.setColorAt(i, color.setHex(h.color)
            .offsetHSL(0, 0.18, -0.05 + (h.seed - 0.5) * 0.07));
          // reserved evolution plot outline (544x480 pitch): low sandy
          // yard frame around the centred tent, neighbours clear
          dummy.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
          dummy.position.set(p.x, 0.07, p.z);
          dummy.scale.set(CITY.pitchX / WORLD_SCALE * 0.76, CITY.pitchY / WORLD_SCALE * 0.76, 1);
          dummy.updateMatrix(); band.setMatrixAt(i, dummy.matrix);
          band.setColorAt(i, color.setHex(0x8a653a).offsetHSL(0, 0, (h.seed - 0.5) * 0.05));
          dummy.rotation.set(0, 0, 0);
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
            dummy.scale.set(w * (0.78 - type * 0.1),
              ht * 0.42, d * (0.78 - type * 0.1));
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
        // split blocks by avenue sides so a far-zoom slab never
        // bridges a main/diagonal/quarter avenue or the ring
        var dx = h.x - CITY.cx, dy = h.y - CITY.cy;
        var side = (dx > 0 ? 1 : 0) + (dy > 0 ? 2 : 0) +
          (dy - 0.554 * dx > 0 ? 4 : 0) + (dy + 0.554 * dx > 0 ? 8 : 0) +
          (Math.hypot(dx / CITY.coreRx, dy / CITY.coreRy) > 1.345 ? 16 : 0);
        QUARTERS.forEach(function (q, qi) {
          if (dx * (q.y - CITY.cy) - dy * (q.x - CITY.cx) > 0)
            side += 32 << qi;
        });
        var key = Math.floor(h.gx / 5) + "," + Math.floor(h.gy / 4) + "," + side;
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
        dummy.scale.set((b.x1 - b.x0) / WORLD_SCALE * 0.88, ht, (b.y1 - b.y0) / WORLD_SCALE * 0.88);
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
        dummy.scale.set((b.x1 - b.x0) / WORLD_SCALE * 0.90, 0.1,
          (b.y1 - b.y0) / WORLD_SCALE * 0.90);
        dummy.updateMatrix(); cityBlockRoof.setMatrixAt(i, dummy.matrix);
        cityBlockRoof.setColorAt(i, color.setHex(b.color)
          .offsetHSL(0.01, 0.06, -0.13));
      });
      cityBlockRoof.instanceMatrix.needsUpdate = true;
      if (cityBlockRoof.instanceColor) cityBlockRoof.instanceColor.needsUpdate = true;
      scene.add(cityBlockRoof);
      // sandy lanes: instanced strips outside the hero core
      var laneMat = new THREE.MeshLambertMaterial({ color: 0x54381a,
        polygonOffset: true, polygonOffsetFactor: -1 });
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
      for (var gx = -200; gx <= 200; gx += 5) chord(gx * CITY.pitchX, 0, true);
      for (var gy = -175; gy <= 175; gy += 4) chord(0, gy * CITY.pitchY, false);
      var lanes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1),
        laneMat, Math.max(1, strips.length));
      lanes.frustumCulled = false; lanes.renderOrder = 1;
      strips.forEach(function (st, i) {
        var p = to3D(st);
        dummy.position.set(p.x, 0.08, p.z);
        dummy.rotation.set(-Math.PI / 2, 0, st.v ? 0 : Math.PI / 2);
        dummy.scale.set(170 / WORLD_SCALE, st.len / WORLD_SCALE, 1);
        dummy.updateMatrix(); lanes.setMatrixAt(i, dummy.matrix);
      });
      lanes.instanceMatrix.needsUpdate = true; scene.add(lanes);
      // main + diagonal sandy avenues and the ring avenue
      var aveMat = new THREE.MeshLambertMaterial({ color: 0x472c14,
        polygonOffset: true, polygonOffsetFactor: -2 });
      function avenue(w, len, x, z, yaw) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), aveMat);
        m.rotation.x = -Math.PI / 2; m.rotation.z = yaw || 0;
        m.position.set(x, 0.12, z); m.renderOrder = 2; scene.add(m);
      }
      var cityW = CITY.coreRx * L.maxNorm * 2 / WORLD_SCALE;
      var cityD = CITY.coreRy * L.maxNorm * 2 / WORLD_SCALE;
      // Avenues stop at the wall (audit 2026-12-18): no street
      // surface runs under the mosque/plaza/premium/palace centre;
      // straight centre paths (above) take over inside.
      var wallRxW = WALL.rx / WORLD_SCALE, wallRyW = WALL.ry / WORLD_SCALE;
      [-1, 1].forEach(function (sgn) {
        avenue(230 / WORLD_SCALE, cityD / 2 - wallRyW, 0,
          sgn * (wallRyW + (cityD / 2 - wallRyW) / 2), 0);
        avenue(210 / WORLD_SCALE, cityW / 2 - wallRxW,
          sgn * (wallRxW + (cityW / 2 - wallRxW) / 2), 0, Math.PI / 2);
      });
      var diagLen = Math.hypot(cityW, cityD) * 0.92;
      var diagStop = 2040 / WORLD_SCALE; // ellipse norm 1.22 on the diagonal
      // Avenue plane length direction after rotX=-90/rotZ=yaw is
      // (-sin yaw, -cos yaw); pick yaw so the rendered diagonal
      // truly runs dy = ±0.554 dx like the layout exclusion
      // (audit 2026-12-18: the old yaw rendered dy = ±1.8 dx,
      // straight through tent blocks).
      [1, -1].forEach(function (slope) {
        var dirx = 1 / 1.143, dirz = slope * 0.554 / 1.143;
        var yaw = Math.atan2(-dirx, -dirz);
        [-1, 1].forEach(function (sgn) {
          var segLen = diagLen / 2 - diagStop;
          var mid = diagStop + segLen / 2;
          avenue(170 / WORLD_SCALE, segLen,
            sgn * dirx * mid, sgn * dirz * mid, yaw);
        });
      });
      var ringAve = new THREE.Mesh(new THREE.RingGeometry(0.978, 1.022, 110),
        aveMat);
      ringAve.rotation.x = -Math.PI / 2;
      ringAve.scale.set(CITY.coreRx * 1.345 / WORLD_SCALE,
        CITY.coreRy * 1.345 / WORLD_SCALE, 1);
      ringAve.position.y = 0.1; ringAve.renderOrder = 2; scene.add(ringAve);
      // district colour zones over the whole city quadrants
      opts.districts.forEach(function (d) {
        var sx = d.x < CITY.cx ? -1 : 1, sz = d.y < CITY.cy ? -1 : 1;
        // district sign over its named houses outside the wall
        var sign = makeSign("" + opts.districtLabel(d.id),
          { bg: "rgba(23,79,74,0.94)", fg: "#F7EED8",
            border: "rgba(199,154,59,0.8)" }, 12);
        if (sign) { var hp = to3D(d.home || d);
          sign.position.set(hp.x, 13, hp.z); scene.add(sign); }
      });
      // Garden squares: soil ring, grass disc, hedge blobs, a real
      // three-lobed tree and flower dots — layout-verified plots.
      var gardens = L.gardens.slice(0, 1100);
      var GN = Math.max(1, gardens.length);
      var gSoil = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20),
        new THREE.MeshLambertMaterial({ color: 0x7a4a26 }), GN);
      var gMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20),
        new THREE.MeshLambertMaterial({ color: 0xffffff }), GN);
      var gHedge = new THREE.InstancedMesh(
        new THREE.IcosahedronGeometry(0.42, 1),
        new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }),
        GN * 6);
      var trunk = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.11, 0.19, 2.4, 7),
        new THREE.MeshLambertMaterial({ color: 0x6b3f24 }), GN);
      var canopy = new THREE.InstancedMesh(
        new THREE.IcosahedronGeometry(1.35, 1),
        new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }),
        GN * 3);
      var gFlowers = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.13, 7, 6),
        new THREE.MeshLambertMaterial({ color: 0xffffff }), GN * 5);
      [gSoil, gMesh, gHedge, trunk, canopy, gFlowers].forEach(function (m) {
        m.frustumCulled = false; m.receiveShadow = true; });
      trunk.castShadow = canopy.castShadow = true;
      gardens.forEach(function (g, i) {
        var p = to3D(g);
        var gs = (0.9 + hashStr("garden" + i) * 0.5) * 0.8;
        dummy.rotation.set(-Math.PI / 2, 0, hashStr("gardenrot" + i) * 3);
        dummy.position.set(p.x, 0.055, p.z);
        dummy.scale.set(2.55 * gs, 2.2 * gs, 1);
        dummy.updateMatrix(); gSoil.setMatrixAt(i, dummy.matrix);
        dummy.position.y = 0.085;
        dummy.scale.set(2.3 * gs, 1.95 * gs, 1);
        dummy.updateMatrix(); gMesh.setMatrixAt(i, dummy.matrix);
        gMesh.setColorAt(i, color.setHex(
          [0x0f3d18, 0x114a1e, 0x0c3a1c, 0x144a1e][i % 4]));
        for (var hi = 0; hi < 6; hi++) {
          var ha = hi / 6 * Math.PI * 2 + hashStr("ghedge" + i) * 0.6;
          dummy.rotation.set(0, ha, 0);
          dummy.position.set(p.x + Math.cos(ha) * 2.05 * gs, 0.34,
            p.z + Math.sin(ha) * 1.72 * gs);
          var hs = (0.8 + hashStr("ghedges" + i + hi) * 0.55) * gs;
          dummy.scale.set(hs, hs * 0.72, hs); dummy.updateMatrix();
          gHedge.setMatrixAt(i * 6 + hi, dummy.matrix);
          gHedge.setColorAt(i * 6 + hi, color.setHex(
            [0x2e5c26, 0x3f7a2e, 0x4a6b2f][hi % 3]));
        }
        dummy.rotation.set((hashStr("glean" + i) - 0.5) * 0.12, 0,
          (hashStr("glean2" + i) - 0.5) * 0.12);
        dummy.position.set(p.x, 1.2 * gs, p.z);
        dummy.scale.set(gs, gs, gs); dummy.updateMatrix();
        trunk.setMatrixAt(i, dummy.matrix);
        [[0, 3.35, 0, 1], [0.78, 2.8, 0.3, 0.6],
         [-0.72, 2.95, -0.26, 0.52]].forEach(function (lobe, li) {
          dummy.position.set(p.x + lobe[0] * gs, lobe[1] * gs,
            p.z + lobe[2] * gs);
          dummy.rotation.set(0, hashStr("gcan" + i + li) * 3, 0);
          dummy.scale.set(gs * lobe[3], gs * lobe[3] * 0.82, gs * lobe[3]);
          dummy.updateMatrix();
          canopy.setMatrixAt(i * 3 + li, dummy.matrix);
          canopy.setColorAt(i * 3 + li, color.setHex(
            [0x0c3a1c, 0x114a1e, 0x1a4218, 0x244a18][(i + li) % 4]));
        });
        for (var fi = 0; fi < 5; fi++) {
          var fa = hashStr("gflower" + i + fi) * Math.PI * 2;
          var fr = (0.7 + hashStr("gflowerr" + i + fi) * 1.15) * gs;
          dummy.rotation.set(0, 0, 0);
          dummy.position.set(p.x + Math.cos(fa) * fr, 0.24,
            p.z + Math.sin(fa) * fr * 0.85);
          dummy.scale.set(1, 1, 1); dummy.updateMatrix();
          gFlowers.setMatrixAt(i * 5 + fi, dummy.matrix);
          gFlowers.setColorAt(i * 5 + fi, color.setHex(
            [0xe85a7a, 0xf2d492, 0xffffff, 0xc95a3e, 0x9a6ac9][fi % 5]));
        }
      });
      [gSoil, gMesh, gHedge, trunk, canopy, gFlowers].forEach(function (m) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        scene.add(m);
      });
      gardenMeshes = [gSoil, gMesh, gHedge, trunk, canopy, gFlowers];
      // Souq arcade INSIDE the wall (owner screenshot 2026-12-18
      // 06:08: old rows spilled over the south wall). Two short
      // rows east of the premium column; eastmost awning edge
      // x=25.3 vs wall x=28.9 at that z — fully inside, clear of
      // premium plots (east edge 9.6) and the oasis pond.
      [3.4, 6.2].forEach(function (rowZ, rowI) {
        for (var mi = 0; mi < 4; mi++) {
          buildStall(15 + mi * 3.0, rowZ, 1.05,
            [0x177e70, 0xb4653a, 0xd9a441][(mi + rowI) % 3], 0xf2d492, false);
        }
      });
      // well square: packed-earth disc + benches around the bir well
      var wellSq = new THREE.Mesh(new THREE.CircleGeometry(4.6, 26),
        new THREE.MeshLambertMaterial({ color: 0xe6d3a3 }));
      wellSq.rotation.x = -Math.PI / 2;
      wellSq.position.set(-14, 0.06, 2.73);
      scene.add(wellSq);
      // District places, readable per quadrant:
      // بستان النخيل palm grove, سوق المدينة stall rows,
      // حي الأنصار garden square (well square is in بئر أَثَر above).
      var nakP = to3D(opts.districts[1].home || opts.districts[1]);
      for (var gp = 0; gp < 14; gp++) {
        var gx2 = nakP.x - 12 + (gp % 5) * 6.2;
        var gz2 = nakP.z - 9 + Math.floor(gp / 5) * 6.8;
        buildPalm(gx2, gz2, 1.25 + (gp % 3) * 0.18);
      }
      var souqP = to3D(opts.districts[2].home || opts.districts[2]);
      for (var sp2 = 0; sp2 < 6; sp2++) {
        buildStall(souqP.x - 10 + sp2 * 4.2, souqP.z + 7.2, 1.8,
          [0x177e70, 0xb3402e, 0xd9a441][sp2 % 3], 0xf2d492, false);
      }
      // Friday market (Asia/Dubai): extra stall rows wake on Fridays
      var friday = isFridayDubai();
      for (var fs = 0; fs < 3; fs++) {
        var fst = buildStall(18 + fs * 3.0, 9.0, 1.05,
          [0xb3402e, 0xd9a441, 0x177e70][fs % 3], 0xf2d492, false);
        fst.visible = friday; fridayStalls.push(fst);
      }
      for (var fs2 = 0; fs2 < 6; fs2++) {
        var fst2 = buildStall(souqP.x - 10 + fs2 * 4.2, souqP.z + 12.8, 1.8,
          [0xd9a441, 0x177e70, 0xb3402e][fs2 % 3], 0xf2d492, false);
        fst2.visible = friday; fridayStalls.push(fst2);
      }
      var ansP = to3D(opts.districts[0].home || opts.districts[0]);
      var ansSq = new THREE.Mesh(new THREE.CircleGeometry(7.2, 26),
        new THREE.MeshLambertMaterial({ color: 0x4a8a35 }));
      ansSq.rotation.x = -Math.PI / 2;
      ansSq.position.set(ansP.x, 0.06, ansP.z + 8.4);
      scene.add(ansSq);
      for (var ap = 0; ap < 6; ap++)
        buildPalm(ansP.x - 5.2 + (ap % 3) * 5.2, ansP.z + 6.4 + Math.floor(ap / 3) * 4.4, 1.15);
      buildTerrain();
      buildSceneryGroves();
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
      box(0.58*s,0.08*s,0.76*s,mat(0xd9b45e),-0.08*s,2.02*s,0,g);
      box(0.09*s,0.25*s,0.35*s,darkM,1.46*s,1.98*s,0,g);
      var legs = [];
      [[0.55, 0.2], [0.55, -0.2], [-0.55, 0.2], [-0.55, -0.2]].forEach(function (lp) {
        var leg = cyl(0.07 * s, 0.055 * s, 0.95 * s, 6, hideM,
          lp[0] * s, 0.48 * s, lp[1] * s, g);
        legs.push(leg);
      });
      g.userData.legs = legs;
      scene.add(g); return g;
    }
    var CARAVAN_ROUTE = [[25, 6], [16, 11.2], [0, 12.4], [-14, 12.8], [-23, 13.2]];
    // Grand weekly Hajj caravan: harbour -> centre -> Baghdad.
    var GRAND_ROUTE = [[-31600, 860], [-18000, 860], [-6000, 860],
      [1200, 860], [5200, -2260], [9200, -5400]];
    function grandCaravanPos(u) {
      var segs = [], total = 0, i;
      for (i = 0; i < GRAND_ROUTE.length - 1; i++) {
        var a = GRAND_ROUTE[i], b = GRAND_ROUTE[i + 1];
        var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        segs.push(len); total += len;
      }
      var dist = Math.min(1, Math.max(0, u)) * total;
      for (i = 0; i < segs.length; i++) {
        if (dist <= segs[i] || i === segs.length - 1) {
          var a2 = GRAND_ROUTE[i], b2 = GRAND_ROUTE[i + 1];
          var k = segs[i] ? Math.min(1, dist / segs[i]) : 0;
          return { x: a2[0] + (b2[0] - a2[0]) * k,
            y: a2[1] + (b2[1] - a2[1]) * k,
            yaw: Math.atan2(-(b2[1] - a2[1]), b2[0] - a2[0]) };
        }
        dist -= segs[i];
      }
      return { x: 5200, y: -2600, yaw: 0 };
    }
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
      return { x: 25, z: 6, yaw: 0 };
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
      [3.4, 6.2].forEach(function (rowZ) {
        for (var mi = 0; mi < 4; mi++) stallSpots.push([15 + mi * 3.0, rowZ]);
      });
      var souqP = to3D(opts.districts[2].home || opts.districts[2]);
      for (var sp2 = 0; sp2 < 6; sp2++)
        stallSpots.push([souqP.x - 10 + sp2 * 4.2, souqP.z + 7.2]);
      stallSpots.forEach(function (sp, i) {
        vendors.push(figure(sp[0], sp[1] + (sp[1] > 0 ? 1.5 : -1.5),
          THOBES[i % THOBES.length], 2.5));
      });
      for (var ci = 0; ci < 4; ci++) caravan.push(camel(2.1 - ci * 0.12));
      var cart = new THREE.Group();
      var timber = mat(0x8a6038);
      box(2.1,0.25,1.2,timber,0,0.85,0,cart);
      box(1.6,0.6,1.05,mat(0xb98b54),0,1.25,0,cart);
      box(0.7,0.4,0.8,mat(0x286454),-0.3,1.75,0,cart);
      [-0.75,0.75].forEach(function(z){
        var wheel=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.55,0.16,12),timber);
        wheel.rotation.x=Math.PI/2;wheel.position.set(0,0.55,z);cart.add(wheel);
        var hub=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.15,0.22,8),mat(0xc49a58));hub.rotation.x=Math.PI/2;hub.position.copy(wheel.position);cart.add(hub);
      });
      cart.userData.legs=[];scene.add(cart);caravan.push(cart);
      // golden guest tent at the plaza edge + label
      guestTent = new THREE.Group(); guestTent.position.set(11, 0, 28.6);
      guestTent.scale.set(1.7, 1.7, 1.7); // outside south gate, no tents inside wall
      var gGeo = new THREE.ConeGeometry(1.9, 3.8, 4); gGeo.rotateY(Math.PI / 4);
      var gTent = new THREE.Mesh(gGeo, mat(0xd9a441, { flatShading: true,
        emissive: 0x8a6414, emissiveIntensity: 0.35 }));
      gTent.position.y = 2.0; gTent.castShadow = true; guestTent.add(gTent);
      var gFlap = box(1.2, 1.8, 0.16, mat(0x6e2434), 0, 0.96, 1.24, guestTent);
      gFlap.rotation.x = -0.4;
      scene.add(guestTent);
      try {
        var gl = makeSign(opts.guestLabel ? opts.guestLabel() : "",
          { bg: "rgba(46,31,14,0.94)", fg: "#F2D492",
            border: "rgba(217,168,92,0.95)" }, 8);
        if (gl) { gl.position.set(11, 10.6, 28.6); scene.add(gl); shared.guestSign = gl; }
      } catch (e) {}
      // Atlas treasure golden tent (today's winner on this device,
      // labelled as local in app.js copy) at the plaza west edge.
      treasureTent = new THREE.Group();
      treasureTent.position.set(-11, 0, 28.6);
      treasureTent.scale.set(1.7, 1.7, 1.7);
      var tGeo = new THREE.ConeGeometry(2.1, 4.2, 4); tGeo.rotateY(Math.PI / 4);
      var tTent = new THREE.Mesh(tGeo, mat(0xe8b83e, { flatShading: true,
        emissive: 0xa87814, emissiveIntensity: 0.55 }));
      tTent.position.y = 2.2; tTent.castShadow = true; treasureTent.add(tTent);
      var tFlap = box(1.3, 2.0, 0.16, mat(0x14665a), 0, 1.05, 1.36, treasureTent);
      tFlap.rotation.x = -0.4;
      var tStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.42),
        mat(0xffd766, { emissive: 0xc79a3b, emissiveIntensity: 0.9 }));
      tStar.position.y = 4.9; treasureTent.add(tStar);
      treasureTent.visible = false;
      scene.add(treasureTent);
      // Grand Hajj caravan (weekly window / ?caravan=1 preview):
      // 12 camels with banners, harbour -> Baghdad.
      grandCaravan = new THREE.Group(); grandCamels = [];
      for (var gc = 0; gc < 12; gc++) {
        var cm = camel(2.3 - (gc % 3) * 0.14);
        scene.remove(cm); grandCaravan.add(cm); grandCamels.push(cm);
        if (gc % 3 === 0) {
          var pole = cyl(0.05, 0.06, 4.6, 6, mat(0x5d3d1e), -0.2, 4.4, 0, cm);
          pole.castShadow = true;
          var banner = box(0.08, 1.15, 1.9,
            mat([0x14665a, 0xc79a3b, 0xb3402e, 0x174f4a][(gc / 3) % 4]),
            -0.2, 5.9, 0.95, cm);
          banner.castShadow = true;
        }
      }
      grandCaravan.visible = false;
      scene.add(grandCaravan);
      // rain particles (visible only in the weekly rain window)
      var N = 900, pos = new Float32Array(N * 3);
      for (var ri = 0; ri < N; ri++) {
        pos[ri * 3] = (hashStr("rainx" + ri) - 0.5) * 180;
        pos[ri * 3 + 1] = hashStr("rainy" + ri) * 52;
        pos[ri * 3 + 2] = (hashStr("rainz" + ri) - 0.5) * 180;
      }
      var rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      rainPts = new THREE.Points(rGeo, new THREE.PointsMaterial({
        color: 0xbfe3f2, size: 0.32, transparent: true, opacity: 0.75,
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
        color: 0xd8d2c8, size: 0.84, transparent: true, opacity: 0.4,
        depthWrite: false }));
      smokePts.frustumCulled = false; smokePts.visible = false;
      scene.add(smokePts);
      // people gathered around the animated well
      if (wellAnim) {
        [[4.4, 1.2], [-4.2, 2.2], [1.4, 4.6], [-2.8, -4.0]].forEach(function (wp, wi) {
          var fig = figure(wellAnim.x + wp[0], wellAnim.z + wp[1],
            THOBES[(wi * 3) % THOBES.length], 2.4);
          fig.rotation.y = Math.atan2(-wp[0], -wp[1]);
          wellPeople.push(fig);
        });
      }
      // Friday market vendors (visible Fridays only)
      var fridayNow = isFridayDubai();
      stallSpots.forEach(function (sp, i) {
        if (i % 2) return;
        var fv = figure(sp[0] + 1.8, sp[1] + (sp[1] > 0 ? 4.4 : -4.4),
          THOBES[(i + 4) % THOBES.length], 2.4);
        fv.visible = fridayNow; fridayVendors.push(fv);
      });
      buildStreetSigns();
    }
    // Wooden street name signs (owner approved 2026-12-18)
    function buildStreetSigns() {
      if (streetSignGroup) { scene.remove(streetSignGroup); }
      streetSignGroup = new THREE.Group();
      var en = opts.lang && opts.lang() === "en";
      var signs = [
        { ar: "شارع الأنصار", en: "Ansar Street", x: -63.4, z: -14.2 },
        { ar: "درب القافلة", en: "Caravan Path", x: 17.2, z: 10.4 },
        { ar: "زقاق البئر", en: "Well Alley", x: -8.6, z: 6.6 }
      ];
      signs.forEach(function (sg) {
        var post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.2, 7),
          mat(0x5d3d1e));
        post.position.set(sg.x, 2.1, sg.z); post.castShadow = true;
        streetSignGroup.add(post);
        var board = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.24, 0.2),
          mat(0x8a653a));
        board.position.set(sg.x, 3.9, sg.z); board.castShadow = true;
        streetSignGroup.add(board);
        var label = makeSign(en ? sg.en : sg.ar,
          { bg: "rgba(93,61,30,0.96)", fg: "#F7EED8",
            border: "rgba(217,168,92,0.9)" }, 5.2);
        if (label) { label.position.set(sg.x, 3.9, sg.z);
          streetSignGroup.add(label); }
      });
      scene.add(streetSignGroup);
    }
    var caravanTravel = 0;
    function updateVillageLife(t, dt) {
      var mood = dn.mood || "day";
      var activity = mood === "fajr" ? 0.35 : mood === "dhuhr" ? 1.5
        : mood === "isha" ? 0.55 : 1;
      if (grandCaravan) {
        var cs = null;
        try { cs = opts.caravanState && opts.caravanState(); } catch (e) {}
        var showGrand = !!(cs && cs.active);
        grandCaravan.visible = showGrand;
        if (showGrand) {
          var prog = reducedMotion ? 0.42 : (cs.progress || 0);
          grandCamels.forEach(function (cm, i) {
            var gp = grandCaravanPos(Math.max(0, prog - i * 0.0035));
            var p3 = to3D(gp);
            cm.position.set(p3.x, reducedMotion ? 0 :
              Math.abs(Math.sin(t * 2.2 + i)) * 0.09, p3.z);
            cm.rotation.y = gp.yaw;
            cm.userData.legs.forEach(function (leg, li) {
              leg.rotation.z = reducedMotion ? 0 :
                Math.sin(t * 2.2 + i + (li % 2) * Math.PI) * 0.3;
            });
          });
        }
      }
      if (treasureTent) {
        var tr = null;
        try { tr = opts.treasureState && opts.treasureState(); } catch (e) {}
        treasureTent.visible = !!(tr && tr.active);
        if (treasureTent.visible && !reducedMotion)
          treasureTent.rotation.y = Math.sin(t * 0.7) * 0.05;
      }
      if (caravan.length) {
        if (!reducedMotion && !document.hidden) caravanTravel += Math.max(0, Math.min(0.1, dt || 0)) * 0.012 * activity;
        caravan.forEach(function (c, i) {
          var pos = caravanPos(caravanTravel - i * 0.045);
          c.position.set(pos.x, reducedMotion ? 0 : Math.abs(Math.sin(t * 2.4 + i)) * 0.05, pos.z);
          c.rotation.y = pos.yaw;
          c.userData.legs.forEach(function (leg, li) {
            leg.rotation.z = reducedMotion ? 0 : Math.sin(t * 2.4 + i + (li % 2) * Math.PI) * 0.32;
          });
        });
      }
      vendors.forEach(function (v, i) {
        v.visible = mood !== "fajr" || i % 3 === 0;
        v.rotation.y = Math.sin(t * 0.7 * activity + i * 1.7) * 0.5;
        v.position.y = reducedMotion ? 0 :
          Math.abs(Math.sin(t * 1.6 * activity + i)) * 0.06;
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
          (mood === "maghrib" || mood === "isha" ||
           (dn.hour >= 16.8 && dn.hour < 20.6) ||
           /[?&]smoke=1/.test(location.search));
        smokePts.visible = smokeOn;
        if (smokeOn) {
          var sarr = smokePts.geometry.attributes.position.array;
          for (var si = 0; si < sarr.length / 3; si++) {
            var house = houses[si % houses.length];
            var hp = house._p3 || { x: 0, z: 0 };
            var rise = ((t * 0.14 + (si % 13) / 13) % 1);
            sarr[si * 3] = hp.x + 0.8 + Math.sin(t * 0.9 + si) * 0.28 * rise
              + rise * (1.6 + windGust * 2.2);
            sarr[si * 3 + 1] = (house._tentTop || 1.8) + 0.5 + rise * 5.2;
            sarr[si * 3 + 2] = hp.z + Math.cos(t * 0.7 + si * 1.3) * 0.24 * rise;
          }
          smokePts.geometry.attributes.position.needsUpdate = true;
          smokePts.material.opacity = reducedMotion ? 0.22 : 0.4;
        }
      }
      if (rainPts && rainPts.visible && !reducedMotion) {
        var arr = rainPts.geometry.attributes.position.array;
        for (var i = 0; i < arr.length; i += 3) {
          arr[i + 1] -= dt * 34;
          arr[i] += dt * (2 + windGust * 6);
          if (arr[i + 1] < 0) arr[i + 1] = 52;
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
      if (cam.radius > 105) {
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
        sp.position.set(p.x, h.h / WORLD_SCALE + 1.25, p.z);
        var w = Math.max(1.1, Math.min(2.8, cam.radius / 34));
        sp.scale.set(w, w / made.aspect, 1);
        sp.visible = true;
      });
    }

    function buildTerrain() {
      var dummy = new THREE.Object3D(), color = new THREE.Color();
      // Fine segments + width modulation: banks meander and taper
      // instead of reading as stacked rectangular strips.
      var segs = [];
      for (var y = -12680; y <= 14160; y += 220) segs.push(y);
      // River segments run horizon to horizon; coarser far from the
      // city (fog country) so instance count stays modest.
      var riverSegs = [];
      for (var ry2 = RIVER_Y0; ry2 < RIVER_Y1;)
        { riverSegs.push(ry2); ry2 += Math.abs(ry2) < 20000 ? 220 : 520; }
      riverSegs.push(RIVER_Y1);
      function ribbon(xFn, width, mat, yOff, height, offset, wobble, segList) {
        var list = segList || segs;
        var mesh = new THREE.InstancedMesh(shared.boxGeo, mat, list.length);
        mesh.frustumCulled = false; mesh.receiveShadow = true;
        list.forEach(function (yy, i) {
          var segLen = (list[i + 1] != null ? list[i + 1] - yy
            : yy - list[i - 1]) || 220;
          var x = xFn(yy), x2 = xFn(yy + segLen);
          var p = to3D({ x: (x + x2) / 2 + (offset || 0), y: yy + segLen / 2 });
          var wmod = 1 + Math.sin(yy / 1730 + width) * (wobble || 0.07) +
            Math.sin(yy / 613 + width * 2) * 0.035;
          dummy.position.set(p.x, yOff, p.z);
          dummy.rotation.set(0, Math.atan2(x2 - x, 220), 0);
          dummy.scale.set(width * wmod / WORLD_SCALE, height || 0.05,
            (segLen + 28) / WORLD_SCALE);
          dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true; scene.add(mesh);
        return mesh;
      }
      // ---- river (east): layered banks -> wet shore -> water ----
      var bankMat = new THREE.MeshLambertMaterial({ color: 0x0a2e12 });
      var bankMat2 = new THREE.MeshLambertMaterial({ color: 0x0f3d18 });
      var shoreMat = new THREE.MeshLambertMaterial({ color: 0x2e3a14 });
      valleyMats = [bankMat, bankMat2];
      ribbon(riverX, 1520, bankMat, 0.10, 0.30, 0, 0.10, riverSegs);
      ribbon(riverX, 1040, bankMat2, 0.19, 0.30, 0, 0.08, riverSegs);
      ribbon(riverX, 780, shoreMat, 0.25, 0.22, 0, 0.05, riverSegs);
      var waterTex = waterTexture(THREE);
      if (waterTex) {
        waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
        waterTex.repeat.set(1, 1);
      }
      shared.waterTex = waterTex;
      riverMat = new THREE.MeshLambertMaterial({
        color: waterTex ? 0xffffff : 0x0e7a9c, map: waterTex || null,
        transparent: true, opacity: 0.96,
        emissive: 0x08384c, emissiveIntensity: 0.32 });
      ribbon(riverX, 660, riverMat, 0.29, 0.16, 0, 0.045, riverSegs);
      ribbon(riverX, 330, new THREE.MeshLambertMaterial({
        color: 0x063e5c, transparent: true, opacity: 0.55,
        emissive: 0x04283e, emissiveIntensity: 0.4 }),
        0.35, 0.08, -40, 0.16, riverSegs);
      // broken foam + sun glints (dashes, never continuous stripes)
      var foamMat = new THREE.MeshBasicMaterial({ color: 0xeaf7fa,
        transparent: true, opacity: 0.5, depthWrite: false });
      var foam = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1),
        foamMat, 1600);
      foam.frustumCulled = false; foam.renderOrder = 3;
      for (var fi = 0; fi < 1600; fi++) {
        var fy = RIVER_Y0 + 3000 + hashStr("foam" + fi) * (RIVER_Y1 - RIVER_Y0 - 6000);
        var fx = riverX(fy) + (fi % 2 ? 1 : -1) *
          (292 + hashStr("foamx" + fi) * 46);
        var fp = to3D({ x: fx, y: fy });
        dummy.position.set(fp.x, 0.40, fp.z);
        dummy.rotation.set(-Math.PI / 2, 0, (hashStr("foamr" + fi) - 0.5) * 0.5);
        dummy.scale.set(0.35 + hashStr("foamw" + fi) * 0.7,
          1.1 + hashStr("foaml" + fi) * 2.4, 1);
        dummy.updateMatrix(); foam.setMatrixAt(fi, dummy.matrix);
      }
      foam.instanceMatrix.needsUpdate = true; scene.add(foam);
      var reflMat = new THREE.MeshBasicMaterial({ color: 0xcdf2fa,
        transparent: true, opacity: 0.4, depthWrite: false });
      shared.riverReflMat = reflMat;
      var glints = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1),
        reflMat, 1300);
      glints.frustumCulled = false; glints.renderOrder = 3;
      for (var gi = 0; gi < 1300; gi++) {
        var gy = RIVER_Y0 + 3000 + hashStr("glint" + gi) * (RIVER_Y1 - RIVER_Y0 - 6000);
        var gx = riverX(gy) + (hashStr("glintx" + gi) - 0.5) * 460;
        var gp = to3D({ x: gx, y: gy });
        dummy.position.set(gp.x, 0.41, gp.z);
        dummy.rotation.set(-Math.PI / 2, 0, (hashStr("glintr" + gi) - 0.5) * 0.35);
        dummy.scale.set(0.5 + hashStr("glintw" + gi) * 1.5,
          0.16 + hashStr("glintl" + gi) * 0.3, 1);
        dummy.updateMatrix(); glints.setMatrixAt(gi, dummy.matrix);
      }
      glints.instanceMatrix.needsUpdate = true; scene.add(glints);
      // ---- wadi (west): gravel bed, scrub thread, sandy ridges ----
      ribbon(wadiX, 980, new THREE.MeshLambertMaterial({ color: 0x9a7038 }),
        0.04, 0.16, 0, 0.12);
      ribbon(wadiX, 680, new THREE.MeshLambertMaterial({ color: 0xa87f42 }),
        0.09, 0.16, 0, 0.09);
      ribbon(wadiX, 360, new THREE.MeshLambertMaterial({ color: 0x7f6b38 }),
        0.14, 0.14, 0, 0.14);
      var valleyMat = new THREE.MeshLambertMaterial({ color: 0x173d16 });
      valleyMats.push(valleyMat);
      ribbon(wadiX, 170, valleyMat, 0.18, 0.12, 0, 0.30);
      ribbon(wadiX, 210, new THREE.MeshLambertMaterial({ color: 0xbd9250 }),
        0.34, 0.72, -470, 0.10);
      ribbon(wadiX, 210, new THREE.MeshLambertMaterial({ color: 0xb3853f }),
        0.34, 0.72, 470, 0.10);
      // ---- reeds: 3-blade clusters + seed heads, bank-verified ----
      var reedSpots = scenerySpots("reed", 5200, function (i) {
        var yy = RIVER_Y0 + 2500 + hashStr("reedy" + i) * (RIVER_Y1 - RIVER_Y0 - 5000);
        return { x: riverX(yy) + (i % 2 ? 1 : -1) *
          (395 + hashStr("reedx" + i) * 215), y: yy };
      }, 42, "riverbank");
      var reedGeo = new THREE.ConeGeometry(0.13, 2.3, 5);
      reedGeo.translate(0, 1.05, 0);
      var reeds = new THREE.InstancedMesh(reedGeo,
        new THREE.MeshLambertMaterial({ color: 0xffffff }),
        Math.max(1, reedSpots.length * 3));
      var reedHeads = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.09, 0.11, 0.62, 6),
        new THREE.MeshLambertMaterial({ color: 0x7a4a26 }),
        Math.max(1, reedSpots.length));
      [reeds, reedHeads].forEach(function (m) { m.frustumCulled = false; });
      var reedIdx = 0;
      reedSpots.forEach(function (pt, i) {
        var p = to3D(pt);
        for (var b = 0; b < 3; b++) {
          var rs = 0.75 + hashStr("reeds" + i + b) * 0.85;
          dummy.position.set(p.x + (b - 1) * 0.24, 0.12,
            p.z + (hashStr("reedz" + i + b) - 0.5) * 0.45);
          dummy.rotation.set((hashStr("reedr" + i + b) - 0.5) * 0.3, 0,
            (b - 1) * 0.22);
          dummy.scale.set(rs, rs, rs); dummy.updateMatrix();
          reeds.setMatrixAt(reedIdx, dummy.matrix);
          reeds.setColorAt(reedIdx, color.setHex(
            [0x114a1e, 0x175c20, 0x0c3a1c, 0x2e521c, 0x1f521e][reedIdx % 5]));
          reedIdx++;
        }
        dummy.position.set(p.x, 2.15, p.z);
        dummy.rotation.set(0.12, 0, 0.1);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        reedHeads.setMatrixAt(i, dummy.matrix);
      });
      reeds.count = reedIdx;
      [reeds, reedHeads].forEach(function (m) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        scene.add(m);
      });
      shared.reedsMesh = reeds;
      // ---- bank rocks, separately verified per bank ----
      function bankRocks(key, count, xFn, lo, hi, allow, y0, y1) {
        return scenerySpots(key, count, function (i) {
          var yy = (y0 != null ? y0 : -11800) +
            hashStr(key + "y" + i) * ((y1 != null ? y1 : 13200) -
              (y0 != null ? y0 : -11800));
          return { x: xFn(yy) + (i % 2 ? 1 : -1) *
            (lo + hashStr(key + "x" + i) * (hi - lo)), y: yy };
        }, 72, allow);
      }
      var riverRockSpots = bankRocks("briver", 1100, riverX, 760, 940,
          "riverbank", RIVER_Y0 + 2500, RIVER_Y1 - 2500);
      var rockSpots = riverRockSpots
        .concat(bankRocks("bwadi", 130, wadiX, 540, 780, "wadibank"));
      var bankRock = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(0.62, 0),
        new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }),
        Math.max(1, rockSpots.length));
      bankRock.frustumCulled = false; bankRock.receiveShadow = true;
      rockSpots.forEach(function (pt, i) {
        var p = to3D(pt);
        var bs = 0.5 + hashStr("brs" + i) * 1.9;
        dummy.position.set(p.x, 0.22 * bs, p.z);
        dummy.rotation.set(hashStr("brx" + i) * 0.5,
          hashStr("brr" + i) * 3, hashStr("brz" + i) * 0.5);
        dummy.scale.set(bs, bs * 0.6, bs * (0.7 + hashStr("brd" + i) * 0.5));
        dummy.updateMatrix(); bankRock.setMatrixAt(i, dummy.matrix);
        bankRock.setColorAt(i, color.setHex(
          [0x8a6a44, 0xa87a4a, 0x6b4a38, 0xb08a5e][i % 4]));
      });
      bankRock.instanceMatrix.needsUpdate = true;
      if (bankRock.instanceColor) bankRock.instanceColor.needsUpdate = true;
      scene.add(bankRock);
      // ---- arched stone bridges where avenues cross the river ----
      [-58660, -31780, -4860, 860, 9140, 33500, 60380].forEach(function (by) {
        var bx = riverX(by), p = to3D({ x: bx, y: by });
        if (Math.abs(by) > 20000) { // dirt approach tracks, extension bridges
          [-1, 1].forEach(function (side) {
            var track = box(118, 0.09, 4.8, mat(0xc9a468),
              p.x + side * (11 + 59), 0.07, p.z);
            track.castShadow = false;
          });
        }
        var stone = mat(0xc9b088), stoneDark = mat(0xa8895e);
        for (var segI = -4; segI <= 4; segI++) {
          var arcY = 1.05 + (1 - Math.pow(segI / 4.6, 2)) * 0.85;
          var deck = box(2.65, 0.5, 3.6, segI % 2 ? stone : stoneDark,
            p.x + segI * 2.55, arcY, p.z);
          deck.rotation.z = -segI * 0.045; deck.castShadow = false;
          [-1.95, 1.95].forEach(function (off) {
            var par = box(2.65, 0.62, 0.3, stoneDark,
              p.x + segI * 2.55, arcY + 0.55, p.z + off);
            par.rotation.z = -segI * 0.045; par.castShadow = false;
          });
        }
        [-7.5, -2.5, 2.5, 7.5].forEach(function (px) {
          box(1.15, 1.7, 3.1, stoneDark, p.x + px, 0.35, p.z);
          box(1.5, 0.34, 3.5, stone, p.x + px, 1.18, p.z);
        });
        [-8, 0, 8].forEach(function (lx) {
          [-1.95, 1.95].forEach(function (off) {
            cyl(0.06, 0.08, 1.5, 7, mat(0x4a3016),
              p.x + lx, 2.45, p.z + off);
            box(0.4, 0.55, 0.4, mat(0xffd98a, { emissive: 0xffd98a,
              emissiveIntensity: dn.lampGlow }), p.x + lx, 3.35, p.z + off);
            box(0.56, 0.12, 0.56, mat(0xa8741f),
              p.x + lx, 3.7, p.z + off);
          });
        });
      });
      shared.riverCounts = { riverY0: RIVER_Y0, riverY1: RIVER_Y1,
        segments: riverSegs.length, reeds: reedSpots.length,
        riverRocks: riverRockSpots.length, bridges: 7 };
      // ---- farms: patchwork plots, crop rows both directions,
      // irrigation channels with hedged banks, crop tufts, hay
      // bales on golden plots, varied palm rows ----
      var plots = [];
      FARMS.forEach(function (f) {
        for (var fy = f.y - f.ry; fy < f.y + f.ry; fy += 350) {
          for (var fx = f.x - f.rx; fx < f.x + f.rx; fx += 480) {
            var dx = (fx - f.x) / f.rx, dy = (fy - f.y) / f.ry;
            if (dx * dx + dy * dy < 0.92) plots.push({ x: fx, y: fy });
          }
        }
      });
      var GREENS = [0x114a1e, 0x175c20, 0x0c3a1c, 0x1f521e, 0x2e521c,
        0x0c3a1c, 0x9a7424, 0x114a1e, 0x3a5216, 0x8a6a20];
      var N = Math.max(1, plots.length);
      var soil = new THREE.InstancedMesh(shared.boxGeo,
        new THREE.MeshLambertMaterial({ color: 0x6e4222 }), N);
      var farmMesh = new THREE.InstancedMesh(shared.boxGeo,
        new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
      var rows = new THREE.InstancedMesh(shared.boxGeo,
        new THREE.MeshLambertMaterial({ color: 0xffffff }), N * 6);
      var channels = new THREE.InstancedMesh(shared.boxGeo,
        new THREE.MeshLambertMaterial({ color: 0x2e9ec9,
          emissive: 0x0a3a4a, emissiveIntensity: 0.4 }), N);
      var hedges = new THREE.InstancedMesh(shared.boxGeo,
        new THREE.MeshLambertMaterial({ color: 0x2e5c26 }), N * 2);
      var cropGeo = new THREE.ConeGeometry(0.3, 0.85, 6);
      cropGeo.translate(0, 0.36, 0);
      var crops = new THREE.InstancedMesh(cropGeo,
        new THREE.MeshLambertMaterial({ color: 0xffffff }), N * 8);
      var bales = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.8, 12),
        new THREE.MeshLambertMaterial({ color: 0xe3c268 }), N);
      [soil, farmMesh, rows, channels, hedges, crops, bales]
        .forEach(function (m) { m.frustumCulled = false; });
      var baleIdx = 0;
      plots.forEach(function (pl, i) {
        var p = to3D(pl);
        var g = GREENS[Math.floor(hashStr("farm" + pl.x + "," + pl.y) * 997) % GREENS.length];
        var golden = g === 0x9a7424 || g === 0x8a6a20;
        var vertical = hashStr("farmdir" + pl.x + pl.y) > 0.5;
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(p.x, 0.10, p.z);
        dummy.scale.set(474 / WORLD_SCALE, 0.2, 344 / WORLD_SCALE);
        dummy.updateMatrix(); soil.setMatrixAt(i, dummy.matrix);
        dummy.position.y = 0.27;
        dummy.scale.set(446 / WORLD_SCALE, 0.2, 316 / WORLD_SCALE);
        dummy.updateMatrix(); farmMesh.setMatrixAt(i, dummy.matrix);
        farmMesh.setColorAt(i, color.setHex(g));
        for (var rI = 0; rI < 6; rI++) {
          var off = (rI - 2.5) * 52 / WORLD_SCALE;
          dummy.position.set(p.x + (vertical ? off : 0), 0.45,
            p.z + (vertical ? 0 : off));
          dummy.scale.set(vertical ? 26 / WORLD_SCALE : 430 / WORLD_SCALE,
            0.2, vertical ? 300 / WORLD_SCALE : 26 / WORLD_SCALE);
          dummy.updateMatrix(); rows.setMatrixAt(i * 6 + rI, dummy.matrix);
          rows.setColorAt(i * 6 + rI, color.setHex(g)
            .offsetHSL(0, 0.09, rI % 2 ? 0.10 : -0.08));
        }
        dummy.position.set(p.x, 0.22, p.z + 166 / WORLD_SCALE);
        dummy.scale.set(474 / WORLD_SCALE, 0.15, 24 / WORLD_SCALE);
        dummy.updateMatrix(); channels.setMatrixAt(i, dummy.matrix);
        [-1, 1].forEach(function (side, hi) {
          dummy.position.set(p.x + side * 232 / WORLD_SCALE, 0.42, p.z);
          dummy.scale.set(16 / WORLD_SCALE, 0.55, 330 / WORLD_SCALE);
          dummy.updateMatrix();
          hedges.setMatrixAt(i * 2 + hi, dummy.matrix);
        });
        for (var ci = 0; ci < 8; ci++) {
          var cx = p.x + (hashStr("crop" + i + ci) - 0.5) * 380 / WORLD_SCALE;
          var cz = p.z + (hashStr("cropz" + i + ci) - 0.5) * 260 / WORLD_SCALE;
          var cs = 0.8 + hashStr("crops" + i + ci) * 0.9;
          dummy.position.set(cx, 0.34, cz);
          dummy.rotation.set((hashStr("cropr" + i + ci) - 0.5) * 0.3, 0,
            (hashStr("cropr2" + i + ci) - 0.5) * 0.3);
          dummy.scale.set(cs, cs, cs); dummy.updateMatrix();
          crops.setMatrixAt(i * 8 + ci, dummy.matrix);
          crops.setColorAt(i * 8 + ci, color.setHex(g)
            .offsetHSL(0.01, 0.1, 0.05 + hashStr("cropc" + i + ci) * 0.1));
        }
        if (golden && baleIdx < N) {
          dummy.position.set(p.x + (hashStr("bale" + i) - 0.5) * 5,
            0.85, p.z + (hashStr("balez" + i) - 0.5) * 3.4);
          dummy.rotation.set(Math.PI / 2, 0, hashStr("baler" + i) * 3);
          dummy.scale.set(1, 1, 1); dummy.updateMatrix();
          bales.setMatrixAt(baleIdx++, dummy.matrix);
        }
      });
      bales.count = baleIdx;
      [soil, farmMesh, rows, channels, hedges, crops, bales]
        .forEach(function (m) {
          m.instanceMatrix.needsUpdate = true;
          if (m.instanceColor) m.instanceColor.needsUpdate = true;
          scene.add(m);
        });
      farmMeshRef = farmMesh;
      // palm rows: two per plot, varied height + canopy colour
      var palmSpots = [];
      plots.forEach(function (pl) {
        palmSpots.push({ x: pl.x - 184, y: pl.y - 116 });
        palmSpots.push({ x: pl.x + 184, y: pl.y + 116 });
      });
      var fTrunk = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.09, 0.17, 3.0, 6),
        new THREE.MeshLambertMaterial({ color: 0x6b3f24 }),
        Math.max(1, palmSpots.length));
      var fCanopy = new THREE.InstancedMesh(
        new THREE.ConeGeometry(1.08, 1.35, 9),
        new THREE.MeshLambertMaterial({ color: 0xffffff }),
        Math.max(1, palmSpots.length * 2));
      [fTrunk, fCanopy].forEach(function (m) {
        m.frustumCulled = false; m.castShadow = true; });
      palmSpots.forEach(function (pl, i) {
        var p = to3D(pl);
        var sc = 0.85 + hashStr("fpalm" + i) * 0.65;
        dummy.rotation.set((hashStr("flean" + i) - 0.5) * 0.16, 0,
          (hashStr("flean2" + i) - 0.5) * 0.16);
        dummy.position.set(p.x, 1.5 * sc, p.z);
        dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
        fTrunk.setMatrixAt(i, dummy.matrix);
        dummy.position.y = 3.35 * sc; dummy.updateMatrix();
        fCanopy.setMatrixAt(i * 2, dummy.matrix);
        fCanopy.setColorAt(i * 2, color.setHex(
          [0x082e16, 0x0c3a1c, 0x114a1e][i % 3]));
        dummy.position.y = 3.85 * sc;
        dummy.scale.set(sc * 0.62, sc * 0.7, sc * 0.62);
        dummy.updateMatrix();
        fCanopy.setMatrixAt(i * 2 + 1, dummy.matrix);
        fCanopy.setColorAt(i * 2 + 1, color.setHex(0x114a1e));
      });
      [fTrunk, fCanopy].forEach(function (m) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        scene.add(m);
      });
    }
    function buildSceneryGroves() {
      var dummy = new THREE.Object3D(), color = new THREE.Color();
      // Tree spots are placement-verified: river/wadi banks, farm
      // edges and layout garden squares only.
      var spots = [];
      var riverTreeSpots = scenerySpots("gtree-river", 1400, function (i) {
        var y = RIVER_Y0 + 2500 + hashStr("gtr" + i) * (RIVER_Y1 - RIVER_Y0 - 5000);
        return { x: riverX(y) + (i % 2 ? 1 : -1) *
          (845 + hashStr("gtrx" + i) * 105), y: y };
      }, 95, "riverbank");
      if (shared.riverCounts) shared.riverCounts.riverTrees = riverTreeSpots.length;
      spots = spots.concat(riverTreeSpots);
      spots = spots.concat(scenerySpots("gtree-wadi", 150, function (i) {
        var y = -11500 + hashStr("gtw" + i) * 24500;
        return { x: wadiX(y) + (i % 2 ? 1 : -1) *
          (625 + hashStr("gtwx" + i) * 155), y: y };
      }, 95, "wadibank"));
      spots = spots.concat(scenerySpots("gtree-farm", 170, function (i) {
        var f = FARMS[i % FARMS.length];
        var a = hashStr("gtfa" + i) * Math.PI * 2;
        return { x: f.x + Math.cos(a) * f.rx * 0.94,
                 y: f.y + Math.sin(a) * f.ry * 0.94 };
      }, 95, "farm"));
      cityLayout().gardens.slice(0, 240).forEach(function (g) {
        if (sceneryClear(g.x, g.y, 175, "")) spots.push({ x: g.x, y: g.y });
      });
      var trunk = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.13, 0.24, 2.6, 7),
        new THREE.MeshLambertMaterial({ color: 0x6b3f24 }),
        Math.max(1, spots.length));
      var canopy = new THREE.InstancedMesh(
        new THREE.IcosahedronGeometry(1.55, 1),
        new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }),
        Math.max(1, spots.length * 3));
      [trunk, canopy].forEach(function (m) {
        m.frustumCulled = false; m.castShadow = true; scene.add(m); });
      var CANOPY = [0x0c3a1c, 0x114a1e, 0x1a4218, 0x244a18,
        0x082e16, 0x2e521c];
      spots.forEach(function (pt, i) {
        var p = to3D(pt);
        var sc = 0.8 + hashStr("gts" + i) * 1.0;
        dummy.rotation.set((hashStr("gtlean" + i) - 0.5) * 0.14,
          hashStr("gtr" + i) * 3, (hashStr("gtlean2" + i) - 0.5) * 0.14);
        dummy.position.set(p.x, 1.3 * sc, p.z);
        dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
        trunk.setMatrixAt(i, dummy.matrix);
        // three-lobed crown: main + two offset lobes, varied tone
        [[0, 3.75, 0, 1], [0.85, 3.1, 0.35, 0.62],
         [-0.8, 3.25, -0.3, 0.55]].forEach(function (lobe, li) {
          dummy.position.set(p.x + lobe[0] * sc, lobe[1] * sc,
            p.z + lobe[2] * sc);
          dummy.rotation.set(0, hashStr("gtc" + i + li) * 3, 0);
          dummy.scale.set(sc * lobe[3], sc * lobe[3] * 0.82, sc * lobe[3]);
          dummy.updateMatrix();
          canopy.setMatrixAt(i * 3 + li, dummy.matrix);
          canopy.setColorAt(i * 3 + li, color.setHex(
            CANOPY[(i + li) % CANOPY.length])
            .offsetHSL(0, 0, li * 0.035));
        });
      });
      [trunk, canopy].forEach(function (m) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true; });
      // outer rock ring beyond the tent sea
      var rockSpots = scenerySpots("grocks", 240, function (i) {
        var a = hashStr("gra" + i) * Math.PI * 2;
        var r = 42000 + hashStr("grr" + i) * 52000;
        return { x: CITY.cx + Math.cos(a) * r,
                 y: CITY.cy + Math.sin(a) * r * 0.82 };
      }, 120, "");
      var rocks = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(0.9, 0),
        new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }),
        Math.max(1, rockSpots.length));
      rocks.frustumCulled = false; rocks.receiveShadow = true;
      rockSpots.forEach(function (pt, j) {
        var p = to3D(pt);
        var rs = 0.8 + hashStr("grs" + j) * 2.8;
        dummy.position.set(p.x, 0.3 * rs, p.z);
        dummy.rotation.set(hashStr("grx" + j) * 0.5,
          hashStr("grrot" + j) * 3, hashStr("grz" + j) * 0.5);
        dummy.scale.set(rs, rs * 0.6, rs * (0.7 + hashStr("grd" + j) * 0.5));
        dummy.updateMatrix(); rocks.setMatrixAt(j, dummy.matrix);
        rocks.setColorAt(j, color.setHex(
          [0x8a6a44, 0xa87a4a, 0x6b4a38, 0xb08a5e][j % 4]));
      });
      rocks.instanceMatrix.needsUpdate = true;
      if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
      scene.add(rocks);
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
        new THREE.CylinderGeometry(0.13, 0.2, 0.19, 10),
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
      var dt = lastWalkerAt ? Math.max(0, Math.min(0.1, (now - lastWalkerAt) / 1000)) : 0;
      lastWalkerAt = now;
      if (!reducedMotion && !document.hidden) {
        stepWalkers(walkers, dt);
        var praying = false;
        try { praying = !!(opts.prayerNow && opts.prayerNow()); } catch (e) {}
        if (praying) walkers.forEach(function (w, wi) {
          if (wi % 5 >= 3) return; // inner villagers stream to mosque
          var mx = 1200, my = 745, dx = mx - w.x, dy = my - w.y;
          var dist = Math.hypot(dx, dy);
          if (dist > 260) {
            w.x += dx / dist * w.speed * 1.25 * dt;
            w.y += dy / dist * w.speed * 1.25 * dt;
            w.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 1) : (dy > 0 ? 2 : 3);
          }
        });
        if (shared.doorLampMat && praying)
          shared.doorLampMat.emissiveIntensity = 1.6; // minaret lantern
      }
      if (!walkerDummy) walkerDummy = new THREE.Object3D();
      var capN = cam.radius > 520 ? 200 : cam.radius > 300 ? 320 : 420;
      if (dn.mood === "fajr") capN = Math.min(capN, 150);
      if (dn.mood === "dhuhr") capN = 420;
      if (qualityTier >= 2) capN = Math.min(capN, 240);
      else if (qualityTier === 1) capN = Math.min(capN, 340);
      var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      walkers.forEach(function (w, i) {
        var show = i < capN;
        var p = to3D(w), d = DIRS[w.dir];
        var gait = 0.8 + hashStr('walker-gait-' + i) * 0.4;
        var bob = reducedMotion ? 0 : Math.abs(Math.sin(w.phase)) * 0.06 * gait;
        var ox = d[1] * w.side / WORLD_SCALE, oz = d[0] * w.side / WORLD_SCALE;
        var yaw = Math.atan2(d[0], d[1]);
        walkerDummy.rotation.set(0, yaw, 0);
        walkerDummy.scale.set(show ? 1.7 : 0.001, show ? 1.7 : 0.001, show ? 1.7 : 0.001);
        walkerDummy.position.set(p.x + ox, 0.68 + bob, p.z + oz);
        walkerDummy.updateMatrix();
        walkerMeshes.body.setMatrixAt(i, walkerDummy.matrix);
        walkerDummy.position.y = 1.6 + bob; walkerDummy.updateMatrix();
        walkerMeshes.head.setMatrixAt(i, walkerDummy.matrix);
        walkerDummy.position.y = 1.94 + bob; walkerDummy.updateMatrix();
        walkerMeshes.cap.setMatrixAt(i, walkerDummy.matrix);
        walkerDummy.rotation.set(-Math.PI / 2, 0, 0);
        walkerDummy.position.set(p.x + ox, 0.035, p.z + oz);
        walkerDummy.scale.set(show ? 1.9 : 0.001, show ? 2.6 : 0.001, 1);
        walkerDummy.updateMatrix();
        walkerMeshes.shadow.setMatrixAt(i, walkerDummy.matrix);
        for (var a = 0; a < 2; a++) {
          var sgn = a ? 1 : -1;
          var swing = reducedMotion ? 0 : Math.sin(w.phase + (a ? Math.PI : 0)) * 0.8 * gait;
          walkerDummy.position.set(
            p.x + ox + d[1] * sgn * 0.48, 1.09 + bob, p.z + oz + d[0] * sgn * 0.48);
          walkerDummy.rotation.set(swing, yaw, sgn * 0.22);
          walkerDummy.scale.set(show ? 0.17 : 0.001, show ? 0.92 : 0.001,
            show ? 0.17 : 0.001);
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
      var farLod = cam.radius > 620;
      if (cityBlockMesh) cityBlockMesh.visible = farLod;
      if (cityBlockRoof) cityBlockRoof.visible = farLod;
      gardenMeshes.forEach(function (m) { m.visible = cam.radius < 340; });
      // Roofs/details stay on at default zoom on every tier — dropping
      // them is what made houses read as flat slabs (owner 2026-12-18).
      var showRoofs = cam.radius < 620;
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
      g.position.set(0, 0, 2.73); // plaza heart, map (1200, 1010)
      scene.add(g); monumentGroup = g;
      updateMonument(true);
    }
    function updateBattleBanner() {
      var winner = null;
      try { winner = opts.battleWinner && opts.battleWinner(); } catch (e) {}
      var key = winner ? winner.id + "|" + lang : "";
      if (key === updateBattleBanner._key) return;
      updateBattleBanner._key = key;
      if (battleBanner) { scene.remove(battleBanner); battleBanner = null; }
      if (!winner) return;
      var label = opts.battleBannerLabel
        ? opts.battleBannerLabel(winner)
        : "🏆 " + (lang === "en" ? winner.en : winner.ar);
      battleBanner = makeSign(label,
        { bg: "rgba(122,90,18,0.96)", fg: "#FFE9A8",
          border: "rgba(255,215,102,0.95)" }, 12);
      if (battleBanner) {
        battleBanner.position.set(0, 19.5, 2.73);
        scene.add(battleBanner);
      }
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
          { bg: "rgba(23,42,36,0.94)", fg: "#F2D492", border: "rgba(199,154,59,0.9)" }, 8.6);
        if (monumentSign) {
          monumentSign.position.set(0, 14.6, 2.73);
          scene.add(monumentSign);
        }
      }
    }
    // Signed landmarks that open real features (rail + guide in app.js;
    // signs + market stalls here so the city reads like Alasima's).
    function buildLandmarkSigns(M) {
      var spots = [["souq", 19.5, 1.2]]; // over the souq arcade
      spots.forEach(function (sp) {
        var label = "";
        try { label = opts.landmarkLabel(sp[0]); } catch (e) {}
        if (!label) return;
        var sign = makeSign(label,
          { bg: "rgba(255,249,234,0.96)", fg: "#174F4A", border: "rgba(199,154,59,0.9)" }, 6);
        if (sign) { sign.position.set(sp[1], 6.4, sp[2]); scene.add(sign); }
      });
      // Empty plots visibly waiting for owners (opening-reel mechanic):
      // one sign over the next census plots.
      try {
        var waiting = opts.waitingLabel && opts.waitingLabel();
        var plots = opts.emptyPlots ? opts.emptyPlots() : [];
        if (waiting && plots.length) {
          var wp = to3D(plots[Math.min(3, plots.length - 1)]);
          var wsign = makeSign(waiting,
            { bg: "rgba(23,79,74,0.94)", fg: "#F7EED8", border: "rgba(199,154,59,0.9)" }, 9.2);
          if (wsign) { wsign.position.set(wp.x, 7.2, wp.z); scene.add(wsign); shared.waitingSign = wsign; }
        }
      } catch (e) {}
    }

    // Atlas quarters (owner approved 2026-12-18): Baghdad's round
    // wall + green dome, Damascus Umayyad-style mosque + old souq
    // street, Cordoba red-and-white horseshoe arches + river bridge,
    // Cairo al-Azhar hall + twin minarets + citadel terrace,
    // Jerusalem Dome of the Rock + al-Aqsa hall on its esplanade.
    // Open quarters inside the ordinary tent census; tapping a
    // landmark opens its Atlas card in app.js (no fake quests).
    function buildAtlasQuarters(M) {
      quarterGroup = new THREE.Group(); scene.add(quarterGroup);
      quarterHitMeshes = []; quarterSigns = [];
      var dummy = new THREE.Object3D();
      function flat(parent, w, d, color, x, z, y, opacity) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
          new THREE.MeshStandardMaterial({ color: color, roughness: 1,
            transparent: opacity != null,
            opacity: opacity == null ? 1 : opacity,
            depthWrite: opacity == null }));
        m.rotation.x = -Math.PI / 2; m.position.set(x, y || 0.045, z);
        m.receiveShadow = true; parent.add(m); return m;
      }
      function arch(parent, x, y, z, r, tube, color, rotY, arc) {
        var m = new THREE.Mesh(
          new THREE.TorusGeometry(r, tube, 8, 22, arc || Math.PI),
          mat(color, { roughness: 0.75 }));
        m.position.set(x, y, z); m.rotation.y = rotY || 0;
        m.castShadow = true; parent.add(m); return m;
      }
      function dome(parent, x, y, z, r, color) {
        var m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 14, 0,
          Math.PI * 2, 0, Math.PI / 2), mat(color, { roughness: 0.55 }));
        m.position.set(x, y, z); m.scale.y = 1.12; m.castShadow = true;
        parent.add(m); return m;
      }
      QUARTERS.forEach(function (q) {
        var c = to3D(q), g = new THREE.Group();
        g.position.set(c.x, 0, c.z); quarterGroup.add(g);
        // quarter tint + central plaza (tents are excluded there)
        var tint = new THREE.Mesh(new THREE.CircleGeometry(1, 56),
          new THREE.MeshBasicMaterial({ color: q.accent, transparent: true,
            opacity: 0.15, depthWrite: false }));
        tint.rotation.x = -Math.PI / 2; tint.position.y = 0.04;
        tint.scale.set(q.rx / WORLD_SCALE, q.ry / WORLD_SCALE, 1);
        g.add(tint);
        var plaza = new THREE.Mesh(new THREE.CircleGeometry(1, 48),
          mat(0xe6d3a3));
        plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.09;
        plaza.scale.set(2100 / WORLD_SCALE, 1700 / WORLD_SCALE, 1);
        plaza.receiveShadow = true; g.add(plaza);
        var ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 64),
          new THREE.MeshBasicMaterial({ color: q.accent, transparent: true,
            opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2; ring.position.y = 0.13;
        ring.scale.set(2100 / WORLD_SCALE, 1700 / WORLD_SCALE, 1);
        g.add(ring);

        var lg = new THREE.Group(); lg.scale.set(1.7, 1.7, 1.7); g.add(lg);
        if (q.id === "baghdad") {
          // Round-city double wall ring with towers and four gates;
          // the quarter's tents live inside it.
          var wallSegs = 84;
          var wall = new THREE.InstancedMesh(shared.boxGeo,
            mat(0xd9b878), wallSegs);
          var towers = new THREE.InstancedMesh(
            new THREE.CylinderGeometry(1.15, 1.35, 4.8, 10),
            mat(0xc9a45e), 28);
          var caps = new THREE.InstancedMesh(
            new THREE.ConeGeometry(1.45, 1.5, 10), mat(0x14665a), 28);
          [wall, towers, caps].forEach(function (m) {
            m.frustumCulled = false; m.castShadow = true;
            m.receiveShadow = true; lg.add(m); });
          var wi = 0, ti = 0;
          for (var i = 0; i < wallSegs; i++) {
            var a = i / wallSegs * Math.PI * 2;
            var gate = Math.min(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) < 0.075;
            var wx = Math.cos(a) * q.rx / WORLD_SCALE / 1.7;
            var wz = Math.sin(a) * q.ry / WORLD_SCALE / 1.7;
            dummy.rotation.set(0, -a + Math.PI / 2, 0);
            dummy.position.set(wx, gate ? -8 : 1.0, wz);
            dummy.scale.set(2.2, 2.0, 0.55); dummy.updateMatrix();
            wall.setMatrixAt(wi++, dummy.matrix);
            if (i % 3 === 0 && ti < 28) {
              dummy.rotation.set(0, 0, 0);
              dummy.position.set(wx, gate ? -8 : 1.45, wz);
              dummy.scale.set(0.62, 0.62, 0.62); dummy.updateMatrix();
              towers.setMatrixAt(ti, dummy.matrix);
              dummy.position.y = gate ? -8 : 3.35; dummy.updateMatrix();
              caps.setMatrixAt(ti, dummy.matrix); ti++;
            }
          }
          wall.count = wi; towers.count = ti; caps.count = ti;
          [wall, towers, caps].forEach(function (m) {
            m.instanceMatrix.needsUpdate = true; });
          // palace/mosque heart with the famous green dome
          box(15, 5, 11, mat(0xe9d3a3), 0, 2.5, 0, lg);
          box(16, 0.7, 12, mat(0xc79a3b), 0, 5.35, 0, lg);
          box(10.5, 3, 8, mat(0xf2e7d0), 0, 7.1, 0, lg);
          dome(lg, 0, 8.6, 0, 4.9, 0x14665a);
          cyl(0.12, 0.12, 2.4, 8, M.gold, 0, 14.6, 0, lg);
          var fin = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), M.gold);
          fin.position.set(0, 15.9, 0); lg.add(fin);
          [[-8.6, -5.4], [8.6, -5.4], [-8.6, 5.4], [8.6, 5.4]].forEach(function (pt) {
            cyl(1.05, 1.25, 7.5, 10, mat(0xdcc39a), pt[0], 3.75, pt[1], lg);
            dome(lg, pt[0], 7.5, pt[1], 1.35, 0x14665a);
          });
          for (var ai = -2; ai <= 2; ai++)
            arch(lg, ai * 2.8, 2.7, 5.65, 1.05, 0.2,
              ai === 0 ? 0x14665a : 0xc79a3b);
        } else if (q.id === "damascus") {
          // Umayyad-style prayer hall, dome and square minaret.
          box(19, 5.6, 11.5, mat(0xe9d3a3), 0, 2.8, -1, lg);
          box(20, 0.7, 12.5, mat(0x8f4520), 0, 5.95, -1, lg);
          box(19.4, 0.8, 0.25, mat(0xd9a441, { emissive: 0x6b4a10,
            emissiveIntensity: 0.35 }), 0, 4.9, 4.85, lg); // gold mosaic band
          dome(lg, -2.5, 6.3, -1, 4.4, 0x2e6b60);
          cyl(0.12, 0.12, 2, 8, M.gold, -2.5, 11.8, -1, lg);
          box(2.7, 16.5, 2.7, mat(0xdcc39a), 11.5, 8.25, -3.5, lg);
          box(3.6, 0.7, 3.6, mat(0xc79a3b), 11.5, 13.4, -3.5, lg);
          box(2.1, 2.6, 2.1, mat(0xe9d3a3), 11.5, 15, -3.5, lg);
          var minCap = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.8, 4),
            mat(0x14665a));
          minCap.rotation.y = Math.PI / 4;
          minCap.position.set(11.5, 17.7, -3.5); minCap.castShadow = true;
          lg.add(minCap);
          for (var di = -3; di <= 3; di++)
            arch(lg, di * 2.55, 3, 4.9, 1.02, 0.19,
              di === 0 ? 0x14665a : 0xc79a3b);
          flat(lg, 24, 8, 0xd9c49a, 0, 9.5, 0.04); // courtyard
          // Old souq street south of the mosque: stalls + arches.
          var souqZ = 1250 / WORLD_SCALE;
          flat(lg, 52, 7.8, 0xf2d492, 0, souqZ, 0.035);
          for (var si = 0; si < 8; si++) {
            var sx = -25.2 + si * 7.2;
            buildStall(c.x + sx * 1.7, c.z + (souqZ - 5.4) * 1.7, 2.2,
              [0x177e70, 0xb3402e, 0xd9a441][si % 3], 0xf2e7d0, false);
            buildStall(c.x + (sx + 3.6) * 1.7, c.z + (souqZ + 5.4) * 1.7, 2.2,
              [0xd9a441, 0x177e70, 0xb3402e][si % 3], 0xf2e7d0, false);
          }
          for (var gi = -2; gi <= 2; gi++) {
            var gx = gi * 12;
            box(0.55, 5.4, 0.55, mat(0x8a653a), gx, 2.7, souqZ - 3.8, lg);
            box(0.55, 5.4, 0.55, mat(0x8a653a), gx, 2.7, souqZ + 3.8, lg);
            arch(lg, gx, 5.4, souqZ, 3.8, 0.34, 0xc79a3b, Math.PI / 2);
          }
        } else if (q.id === "cordoba") {
          // Great-mosque hall with red-and-white horseshoe arches.
          box(20, 6, 12, mat(0xe9d3a3), 0, 3, -1, lg);
          box(21, 0.7, 13, mat(0x8a4a1e), 0, 6.35, -1, lg);
          dome(lg, 4.5, 6.7, -1, 3.9, 0xb3402e);
          box(2.8, 15, 2.8, mat(0xdcc39a), -12.5, 7.5, -3, lg);
          box(3.7, 0.7, 3.7, mat(0xb3402e), -12.5, 12.2, -3, lg);
          dome(lg, -12.5, 15, -3, 2, 0x14665a);
          for (var ci = -4; ci <= 4; ci++) {
            var ax = ci * 2.15;
            // horseshoe arch: red outer, white inner, striped columns
            arch(lg, ax, 3.35, 5.25, 0.92, 0.24, 0xb3402e, 0, Math.PI * 1.22);
            arch(lg, ax, 3.35, 5.32, 0.68, 0.17, 0xf7eed8, 0, Math.PI * 1.22);
            box(0.34, 3.1, 0.34, mat(ci % 2 ? 0xb3402e : 0xf7eed8),
              ax - 0.92, 1.55, 5.25, lg);
            box(0.34, 3.1, 0.34, mat(ci % 2 ? 0xf7eed8 : 0xb3402e),
              ax + 0.92, 1.55, 5.25, lg);
          }
          // Guadalquivir channel + arched bridge south of the hall.
          var riverZ = 1450 / WORLD_SCALE;
          flat(lg, 46, 11, 0x3f7a2e, 0, riverZ, 0.035);
          flat(lg, 46, 8.6, 0x177e9c, 0, riverZ, 0.055);
          flat(lg, 46, 2.4, 0x4fc3d9, 0, riverZ, 0.07);
          box(7.5, 0.8, 16, mat(0xd9c49a), 0, 1.55, riverZ, lg);
          arch(lg, 0, 0.2, riverZ, 4.6, 0.55, 0xc9a45e, Math.PI / 2);
          box(0.45, 1, 16, mat(0x8a653a), -3.6, 2.35, riverZ, lg);
          box(0.45, 1, 16, mat(0x8a653a), 3.6, 2.35, riverZ, lg);
          for (var pi = -3; pi <= 3; pi++) {
            cyl(0.22, 0.28, 2, 8, mat(0x5d3d1e), -3.6, 2.8,
              riverZ + pi * 2.2, lg);
            cyl(0.22, 0.28, 2, 8, mat(0x5d3d1e), 3.6, 2.8,
              riverZ + pi * 2.2, lg);
          }
        } else if (q.id === "cairo") {
          // Al-Azhar prayer hall with twin Mamluk minarets (city of
          // a thousand minarets), citadel terrace to the south.
          box(19, 5.2, 11, mat(0xe3cf9f), 0, 2.6, -1, lg);
          box(20, 0.7, 12, mat(0x8a653a), 0, 5.55, -1, lg);
          box(19.4, 0.8, 0.25, mat(0x2456a8, { emissive: 0x10264a,
            emissiveIntensity: 0.35 }), 0, 4.4, 4.62, lg); // blue band
          for (var mi = -4; mi <= 4; mi++) // stepped merlons
            box(1.1, 0.9, 0.5, mat(0xd9b878), mi * 2.2, 6.35, 4.4, lg);
          dome(lg, 0, 5.9, -1, 3.7, 0x2456a8);
          cyl(0.12, 0.12, 2, 8, M.gold, 0, 10.6, -1, lg);
          var cairoFin = new THREE.Mesh(
            new THREE.SphereGeometry(0.4, 12, 10), M.gold);
          cairoFin.position.set(0, 11.8, -1); lg.add(cairoFin);
          for (var ki = -3; ki <= 3; ki++)
            arch(lg, ki * 2.55, 2.9, 4.62, 1.0, 0.2,
              ki === 0 ? 0x2456a8 : 0xc79a3b);
          [-11.5, 11.5].forEach(function (mx) {
            // square base -> octagonal shaft -> balcony -> cap
            box(2.5, 6.5, 2.5, mat(0xdcc39a), mx, 3.25, -3.5, lg);
            box(3.1, 0.6, 3.1, mat(0xc79a3b), mx, 6.8, -3.5, lg);
            cyl(0.82, 1.02, 5.6, 8, mat(0xe9d3a3), mx, 9.9, -3.5, lg);
            cyl(1.4, 1.4, 0.55, 10, mat(0xc79a3b), mx, 12.95, -3.5, lg);
            cyl(0.55, 0.72, 2.6, 8, mat(0xe9d3a3), mx, 14.5, -3.5, lg);
            var mCap = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.2, 8),
              mat(0x2456a8));
            mCap.position.set(mx, 16.9, -3.5); mCap.castShadow = true;
            lg.add(mCap);
          });
          flat(lg, 24, 8, 0xd9c49a, 0, 9.5, 0.04); // courtyard
          // Citadel terrace south of the hall: stepped stone platform,
          // crenellated wall, round towers, domed mosque with twin
          // pencil minarets. Rendered half-width 17 lg units =
          // 1,590 map units, inside the 3,000-wide tent exclusion.
          var citZ = 1350 / WORLD_SCALE;
          flat(lg, 34, 9.5, 0xe0c794, 0, citZ, 0.035);
          box(30, 1.6, 8, mat(0xc9a45e), 0, 0.8, citZ, lg);
          box(26, 1.6, 6.5, mat(0xd9b878), 0, 2.4, citZ, lg);
          for (var wi2 = -6; wi2 <= 6; wi2++)
            box(1.2, 1.0, 0.55, mat(0xc9a45e), wi2 * 2.1, 3.7,
              citZ - 3.1, lg);
          [-13.5, 13.5].forEach(function (tx) {
            cyl(1.8, 2.05, 6.5, 12, mat(0xdcc39a), tx, 3.25, citZ, lg);
            var tCap = new THREE.Mesh(new THREE.ConeGeometry(2.15, 1.9, 12),
              mat(0x2456a8));
            tCap.position.set(tx, 7.45, citZ); tCap.castShadow = true;
            lg.add(tCap);
          });
          box(9.5, 3.4, 6, mat(0xf2e7d0), 0, 4.9, citZ, lg);
          box(10.3, 0.6, 6.8, mat(0xc79a3b), 0, 6.9, citZ, lg);
          dome(lg, 0, 7.2, citZ, 3.3, 0x2456a8);
          cyl(0.1, 0.1, 1.8, 8, M.gold, 0, 11.2, citZ, lg);
          [-6.2, 6.2].forEach(function (px) {
            cyl(0.42, 0.58, 9.5, 8, mat(0xe9d3a3), px, 7.95, citZ, lg);
            cyl(0.85, 0.85, 0.45, 10, mat(0xc79a3b), px, 11.4, citZ, lg);
            var pCap = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.4, 8),
              mat(0x2456a8));
            pCap.position.set(px, 13.9, citZ); pCap.castShadow = true;
            lg.add(pCap);
          });
        } else if (q.id === "jerusalem") {
          // Haram esplanade: raised stone platform, Dome of the Rock
          // (octagonal turquoise-tiled drum, golden dome) at its
          // heart, al-Aqsa prayer hall with lead-grey dome and
          // arched portico on the southern terrace, olive trees.
          // Architecture only, treated with respect.
          box(30, 1.2, 19, mat(0xcbb489), 0, 0.6, -1, lg);
          box(27, 1.2, 16.5, mat(0xe0cfa4), 0, 1.8, -1, lg);
          for (var ji = -6; ji <= 6; ji++) // merlons on platform edge
            box(1.1, 0.9, 0.5, mat(0xc9a45e), ji * 2.1, 2.85, 6.9, lg);
          // octagonal drum with arched faces + gold band
          cyl(5.4, 5.8, 4.8, 8, mat(0x1f7a8c), 0, 4.8, -2, lg);
          cyl(5.75, 5.75, 0.55, 8, mat(0xc79a3b), 0, 7.35, -2, lg);
          for (var ja = 0; ja < 8; ja++) {
            var jang = ja / 8 * Math.PI * 2 + Math.PI / 8;
            arch(lg, Math.sin(jang) * 5.55, 4.9, -2 + Math.cos(jang) * 5.55,
              1.05, 0.2, 0xf7eed8, jang);
          }
          dome(lg, 0, 7.6, -2, 5.1, 0xd9a441); // golden dome
          cyl(0.13, 0.13, 2.6, 8, M.gold, 0, 14.2, -2, lg);
          var jFin = new THREE.Mesh(
            new THREE.SphereGeometry(0.45, 12, 10), M.gold);
          jFin.position.set(0, 15.7, -2); lg.add(jFin);
          // corner turrets of the esplanade
          [[-12.5, -8], [12.5, -8], [-12.5, 6], [12.5, 6]].forEach(function (pt) {
            cyl(1.0, 1.2, 5.2, 8, mat(0xdcc39a), pt[0], 2.6, pt[1], lg);
            dome(lg, pt[0], 5.2, pt[1], 1.25, 0x1f7a8c);
          });
          flat(lg, 24, 7, 0xd9c49a, 0, 11.5, 0.04); // courtyard walk
          // Al-Aqsa hall south of the plaza (inside the 3,000-wide
          // tent exclusion, like Cairo's citadel terrace).
          var aqZ = 1350 / WORLD_SCALE;
          flat(lg, 34, 9.5, 0xe0c794, 0, aqZ, 0.035);
          box(26, 1.4, 8, mat(0xc9a45e), 0, 0.7, aqZ, lg);
          box(17, 4.6, 7.5, mat(0xe3cf9f), 0, 3.7, aqZ, lg);
          box(18, 0.65, 8.5, mat(0x8a653a), 0, 6.3, aqZ, lg);
          dome(lg, 0, 6.6, aqZ, 3.6, 0x5a6a72); // lead-grey dome
          cyl(0.11, 0.11, 2, 8, M.gold, 0, 11.2, aqZ, lg);
          var aqFin = new THREE.Mesh(
            new THREE.SphereGeometry(0.38, 12, 10), M.gold);
          aqFin.position.set(0, 12.4, aqZ); lg.add(aqFin);
          for (var qi = -3; qi <= 3; qi++) // arched portico
            arch(lg, qi * 2.4, 3.6, aqZ - 3.85, 1.0, 0.2,
              qi === 0 ? 0xb8860b : 0x1f7a8c);
          // square minaret beside the hall
          box(2.3, 13, 2.3, mat(0xdcc39a), 11.5, 6.5, aqZ - 1, lg);
          box(3.1, 0.6, 3.1, mat(0xc79a3b), 11.5, 10.6, aqZ - 1, lg);
          box(1.8, 2.4, 1.8, mat(0xe9d3a3), 11.5, 12.2, aqZ - 1, lg);
          var jCap = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.6, 4),
            mat(0x1f7a8c));
          jCap.rotation.y = Math.PI / 4;
          jCap.position.set(11.5, 14.7, aqZ - 1); jCap.castShadow = true;
          lg.add(jCap);
          // olive trees on the esplanade (trunk + silver-green crown)
          [[-9, 3.5], [9, 3.5], [-9, -7.5], [9, -7.5]].forEach(function (pt) {
            cyl(0.32, 0.45, 2.2, 7, mat(0x5d3d1e), pt[0], 3.4, pt[1], lg);
            var crown = new THREE.Mesh(
              new THREE.SphereGeometry(1.7, 12, 10), mat(0x6a8a4e));
            crown.position.set(pt[0], 5.6, pt[1]);
            crown.scale.y = 0.78; crown.castShadow = true; lg.add(crown);
          });
        }
        // palms + a few ambient figures (faceless, not presence)
        [[-15, 10], [15, 10], [-15, -11], [15, -11]].forEach(function (pt, i) {
          buildPalm(c.x + pt[0], c.z + pt[1], 1.25 + (i % 2) * 0.18);
        });
        [[-7, 11.5], [6, 12], [11, -9]].forEach(function (pt, i) {
          figure(c.x + pt[0], c.z + pt[1], THOBES[(i * 3 + 1) % THOBES.length], 2.5);
        });
        // big readable quarter sign + tap target over the landmark
        var label = opts.quarterLabel ? opts.quarterLabel(q)
          : q.icon + " " + (lang === "en" ? q.en : q.ar);
        var sign = makeSign(label,
          { bg: "rgba(23,42,36,0.95)", fg: "#F2D492",
            border: "rgba(217,168,92,0.95)" }, 13);
        if (sign) {
          sign.position.set(c.x, 22, c.z); scene.add(sign);
          quarterSigns.push({ sign: sign, quarter: q });
        }
        var hit = new THREE.Mesh(new THREE.BoxGeometry(64, 32, 52),
          new THREE.MeshBasicMaterial({ visible: false }));
        hit.position.set(c.x, 16, c.z);
        hit.userData.quarter = q;
        scene.add(hit); quarterHitMeshes.push(hit);
      });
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
        g.position.set(c.x, 0, c.z); g.scale.set(2.3, 2.3, 2.3); venueGroup.add(g);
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
            border: "rgba(217,168,92,0.95)" }, 12);
        if (sign) { sign.position.set(c.x, 16.4, c.z); scene.add(sign);
          venueSigns.push({ sign: sign, venue: v }); }
        // invisible hit box over the whole plot for tap picking
        var hit = new THREE.Mesh(new THREE.BoxGeometry(W * 2.3, 18, D * 2.3),
          new THREE.MeshBasicMaterial({ visible: false }));
        hit.position.set(c.x, 9, c.z);
        hit.userData.venue = v;
        scene.add(hit); venueHitMeshes.push(hit);
      });
      // Locked game at منارة أَثَر (owner 2026-12-18, like Alasima's
      // Capital Tower game): marker pill at the plaza + tap = locked.
      var monGame = { id: "monument", icon: "🗼", ar: "لعبة منارة أَثَر",
        en: "Athar Minaret Game", gamesAr: ["لعبة منارة أَثَر"],
        gamesEn: ["Athar Minaret Game"], x: 1200, y: 1010, locked: true };
      var mgLabel = opts.monumentGameLabel ? opts.monumentGameLabel() :
        ("🔒 " + (lang === "en" ? "Minaret Game · Coming soon" : "لعبة المنارة · قريبًا"));
      var mgSign = makeSign(mgLabel,
        { bg: "rgba(46,31,14,0.94)", fg: "#f0b35e",
          border: "rgba(217,168,92,0.95)" }, 10.4);
      if (mgSign) { mgSign.position.set(6.8, 6.2, 6.4); scene.add(mgSign);
        venueSigns.push({ sign: mgSign, venue: monGame }); }
      var mgHit = new THREE.Mesh(new THREE.BoxGeometry(9.2, 10, 9.2),
        new THREE.MeshBasicMaterial({ visible: false }));
      mgHit.position.set(6.8, 5, 6.4);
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
    function moonPhaseFraction(date) {
      // Synodic month from a known new moon (2000-01-06 18:14 UTC).
      var synodic = 29.53058867;
      var days = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
      return ((days % synodic) + synodic) % synodic / synodic;
    }
    function paintMoonPhase() {
      try {
        var c = moonPhaseTex && moonPhaseTex.userData.canvas;
        if (!c) return;
        var ctx = c.getContext("2d");
        var frac = moonPhaseFraction(new Date());
        ctx.clearRect(0, 0, 128, 128);
        ctx.fillStyle = "#f2ead2";
        ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(180,172,150,0.5)";
        [[44, 50, 10], [82, 78, 8], [70, 38, 6]].forEach(function (cr) {
          ctx.beginPath(); ctx.arc(cr[0], cr[1], cr[2], 0, Math.PI * 2); ctx.fill();
        });
        // shadow ellipse for the real phase (waxing right, waning left)
        var k = Math.cos(frac * Math.PI * 2);
        ctx.save();
        ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = "rgba(16,18,44,0.92)";
        ctx.beginPath();
        ctx.ellipse(64 + (frac < 0.5 ? -1 : 1) * Math.abs(k) * 56, 64,
          56 * Math.abs(k) + 2, 58, 0, 0, Math.PI * 2);
        if (Math.abs(k) > 0.03) ctx.fill();
        if (frac < 0.03 || frac > 0.97) {
          ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        moonPhaseTex.needsUpdate = true;
      } catch (e) {}
    }
    function buildCelestial() {
      // stars on the upper dome
      var N = 1100, pos = new Float32Array(N * 3);
      for (var i = 0; i < N; i++) {
        var a = hashStr("star-a" + i) * Math.PI * 2;
        var y = 0.14 + hashStr("star-y" + i) * 0.84;
        var r = Math.sqrt(Math.max(0, 1 - y * y)) * 1380;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = y * 1380;
        pos[i * 3 + 2] = Math.sin(a) * r;
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      stars = new THREE.Points(g, new THREE.PointsMaterial({
        color: 0xf7eed8, size: 1.7, sizeAttenuation: false, transparent: true,
        opacity: 0, depthWrite: false, fog: false }));
      stars.renderOrder = 1;
      scene.add(stars);
      // Milky Way band: dense faint stars along a tilted great arc
      var MN = 900, mpos = new Float32Array(MN * 3);
      for (var mi = 0; mi < MN; mi++) {
        var mt = hashStr("mw-t" + mi) * Math.PI * 2;
        var spread = (hashStr("mw-s" + mi) - 0.5) * 0.34;
        var mx = Math.cos(mt), my = Math.sin(mt) * 0.62 + 0.38 + spread,
          mz = Math.sin(mt) * 0.78 + spread * 0.6;
        var ml = Math.hypot(mx, my, mz) || 1;
        mpos[mi * 3] = mx / ml * 1360;
        mpos[mi * 3 + 1] = Math.abs(my / ml) * 1360;
        mpos[mi * 3 + 2] = mz / ml * 1360;
      }
      var mg = new THREE.BufferGeometry();
      mg.setAttribute("position", new THREE.BufferAttribute(mpos, 3));
      milkyWay = new THREE.Points(mg, new THREE.PointsMaterial({
        color: 0xd8e2ff, size: 1.15, sizeAttenuation: false,
        transparent: true, opacity: 0, depthWrite: false, fog: false }));
      milkyWay.renderOrder = 1;
      scene.add(milkyWay);
      // shooting stars: short bright streaks, occasional at night
      shootingStars = [];
      for (var si2 = 0; si2 < 3; si2++) {
        var sgeo = new THREE.BufferGeometry();
        sgeo.setAttribute("position", new THREE.BufferAttribute(
          new Float32Array([0, 0, 0, -46, 18, 0]), 3));
        var streak = new THREE.Line(sgeo, new THREE.LineBasicMaterial({
          color: 0xfff3d0, transparent: true, opacity: 0, fog: false }));
        streak.frustumCulled = false; streak.renderOrder = 2;
        streak.userData = { phase: si2 * 7.3 };
        scene.add(streak); shootingStars.push(streak);
      }
      try {
        var mc = document.createElement("canvas");
        mc.width = 128; mc.height = 128;
        moonPhaseTex = new THREE.CanvasTexture(mc);
        moonPhaseTex.userData.canvas = mc;
        paintMoonPhase();
      } catch (e) { moonPhaseTex = null; }
      moonMesh = new THREE.Mesh(new THREE.SphereGeometry(13, 20, 16),
        new THREE.MeshBasicMaterial({ color: 0xf2ead2, fog: false,
          transparent: true, map: moonPhaseTex || null }));
      scene.add(moonMesh);
      sunMesh = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 16),
        new THREE.MeshBasicMaterial({ color: 0xffd98a, fog: false, transparent: true }));
      scene.add(sunMesh);
    }
    function celestialPos(t, elevation, dist) {
      var ang = Math.PI * (1 - t); // east -> west
      return {
        x: Math.cos(ang) * dist,
        y: 80 + elevation * 760,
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
        // Fajr fog + quiet; clear busy Dhuhr; Isha deep camp glow.
        var fogK = dn.mood === "fajr" ? 0.42 : dn.mood === "dhuhr" ? 1.25
          : dn.mood === "maghrib" ? 0.85 : 1;
        scene.fog.near = dn.fogNear * fogK;
        scene.fog.far = dn.fogFar * fogK;
      }
      if (shared.horizonMat) {
        shared.horizonMat.color.setHex(0xffffff)
          .lerp(new THREE.Color(0x2a3550), dn.night || 0);
        shared.horizonMat.opacity = dn.mood === "fajr" ? 0.8
          : 0.72 + dn.daylight * 0.24;
      }
      if (hemiLight) {
        hemiLight.color.set(dn.hemiSky);
        hemiLight.groundColor.set(dn.hemiGround);
        hemiLight.intensity = dn.hemiIntensity;
      }
      // directional light = sun by day, moon by night (long warm
      // shadows at dawn/sunset, cool moonlight after dark)
      var body = dn.daylight > 0.03
        ? celestialPos(dn.sunT, Math.max(0.06, dn.sunElevation), 240)
        : celestialPos(dn.moonT, Math.max(0.12, dn.moonElevation), 240);
      if (sunLight) {
        sunLight.color.set(dn.sunColor);
        sunLight.intensity = dn.sunIntensity;
        var s = 150;
        shared.sunDir = { x: body.x / 240 * s,
          y: Math.max(24, body.y / 240 * s), z: body.z / 240 * s + 42 };
        var tx = cam.target ? cam.target.x : 0;
        var tz = cam.target ? cam.target.z : 0;
        sunLight.position.set(tx + shared.sunDir.x, shared.sunDir.y,
          tz + shared.sunDir.z);
        sunLight.target.position.set(tx, 0, tz);
        sunLight.target.updateMatrixWorld();
        shared.shadowAt = { x: tx, z: tz };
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
      if (phase2LampMat) phase2LampMat.emissiveIntensity = dn.lampGlow * 1.5;
      if (phase2GlowMat) phase2GlowMat.opacity = dn.night * 0.58;
      nightLights.forEach(function (pl) {
        pl.intensity = dn.night * (dn.mood === "isha" ? 1.7
          : dn.mood === "maghrib" ? 1.45 : 1.15); });
      tentGlowMats.forEach(function (m) {
        // lantern camp at night + golden tent glow at dawn/sunset;
        // Maghrib lanterns + Isha glowing camp burn brighter.
        m.emissiveIntensity = dn.night * (dn.mood === "isha" ? 0.55 : 0.38) +
          ((dn.phase === "dawn" || dn.phase === "sunset" ||
            dn.mood === "maghrib") ? 0.22 : 0);
      });
      // valley greens after the weekly rain (Thu 16:00 -> Fri 16:00)
      var greenK = 0;
      try {
        var parts = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Dubai", weekday: "short", hour: "numeric",
          hour12: false }).formatToParts(new Date());
        var wd2 = "", hr2 = -1;
        parts.forEach(function (pt) {
          if (pt.type === "weekday") wd2 = pt.value;
          if (pt.type === "hour") hr2 = Number(pt.value);
        });
        if ((wd2 === "Thu" && hr2 >= 16) || (wd2 === "Fri" && hr2 < 16) ||
            /[?&]rain=1/.test(location.search)) greenK = 1;
      } catch (e) {}
      valleyMats.forEach(function (m, i) {
        m.color.setHex(greenK ? [0x0f3d18, 0x175c20, 0x144a1e][i % 3]
          : [0x0a2e12, 0x0f3d18, 0x173d16][i % 3]);
      });
      if (riverMat) riverMat.color.setHex(greenK ? 0xd8f4e8 : 0xffffff);
      if (shared.blobShadowMat)
        shared.blobShadowMat.opacity = 0.06 + dn.daylight * 0.17;
      if (stars) stars.material.opacity = dn.starOpacity * 0.95;
      if (milkyWay) milkyWay.material.opacity =
        dn.starOpacity * (dn.mood === "isha" ? 0.85 : 0.55);
      paintMoonPhase();
      if (moonMesh) {
        var mp = celestialPos(dn.moonT, Math.max(0.1, dn.moonElevation), 1280);
        moonMesh.position.set(mp.x, mp.y, mp.z);
        moonMesh.material.opacity = Math.min(1, dn.night + 0.25) *
          (dn.phase === "day" ? 0 : 1);
        moonMesh.visible = moonMesh.material.opacity > 0.02;
      }
      if (sunMesh) {
        var sp2 = celestialPos(dn.sunT, Math.max(0.02, dn.sunElevation), 1320);
        sunMesh.position.set(sp2.x, sp2.y, sp2.z);
        sunMesh.material.color.set(dn.sunColor);
        sunMesh.material.opacity = dn.phase === "night" ? 0 : 0.55 + dn.daylight * 0.45;
        sunMesh.visible = sunMesh.material.opacity > 0.02;
      }
      // flock visibility is per-frame (periodic crossing)
      if (shared.cloudMat) {
        shared.cloudMat.color.set(dn.phase === "night" ? "#4a5578"
          : dn.phase === "day" ? "#ffffff" : "#f0b490");
        shared.cloudMat.opacity = 0.34 + dn.daylight * 0.30;
        if (shared.cloudShadeMat) {
          shared.cloudShadeMat.color.set(dn.phase === "night" ? "#39425e"
            : dn.phase === "day" ? "#c9d4dc" : "#d9a184");
          shared.cloudShadeMat.opacity = 0.26 + dn.daylight * 0.26;
        }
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
        var p = to3D(d.home || d);
        var cx = Math.floor(hashStr(key + i) * 5) - 2;
        var cz = Math.floor(hashStr(key + "r" + i) * 5) - 2;
        var sx = p.x + (cx + 0.5) * (544 / WORLD_SCALE) +
            (hashStr(key + "jx" + i) - 0.5) * 1;
        var sz = p.z + (cz + 0.5) * (480 / WORLD_SCALE) +
            (hashStr(key + "jz" + i) - 0.5) * 1;
        var mx = sx * WORLD_SCALE + 1200, my = sz * WORLD_SCALE + 860;
        // verified-clear only: no detail on a tent, road or plot
        if (!sceneryClear(mx, my, 120, "")) return null;
        return { x: sx, z: sz };
      }
      var color = new THREE.Color();
      // garden patches
      var gardens = new THREE.InstancedMesh(new THREE.CircleGeometry(2.2, 18), mat(0x4a6b2f), 42);
      gardens.receiveShadow = true;
      scatter(gardens, 42, function (i, idx) {
        var p = spot("garden", i, 6.5, 27); if (!p) return false;
        dummy.position.set(p.x, 0.035, p.z);
        dummy.rotation.set(-Math.PI / 2, 0, hashStr("gardenrot" + i) * 3);
        var sc = 0.7 + hashStr("gardens" + i) * 0.8;
        dummy.scale.set(sc, sc, 1); dummy.updateMatrix();
        gardens.setMatrixAt(idx, dummy.matrix); return true;
      });
      // Match garden edging to the existing verified-clear garden instances.
      var gardenBorders = new THREE.InstancedMesh(new THREE.RingGeometry(2.05, 2.2, 18), mat(0xc5a46e, {side: THREE.DoubleSide}), 42);
      gardenBorders.count = gardens.count;
      var gardenMatrix = new THREE.Matrix4();
      for (var gardenIndex = 0; gardenIndex < gardens.count; gardenIndex++) {
        gardens.getMatrixAt(gardenIndex, gardenMatrix);
        gardenMatrix.elements[13] += 0.012;
        gardenBorders.setMatrixAt(gardenIndex, gardenMatrix);
      }
      gardenBorders.instanceMatrix.needsUpdate = true;
      gardenBorders.receiveShadow = true; scene.add(gardenBorders);
      // hedges
      var hedges = new THREE.InstancedMesh(new THREE.BoxGeometry(2.5, 0.8, 0.76), mat(0x4a6b2f), 52);
      hedges.castShadow = true; hedges.receiveShadow = true;
      scatter(hedges, 52, function (i, idx) {
        var p = spot("hedge", i, 6, 27.5); if (!p) return false;
        dummy.position.set(p.x, 0.2, p.z);
        dummy.rotation.set(0, hashStr("hedgerot" + i) * Math.PI, 0);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        hedges.setMatrixAt(idx, dummy.matrix); return true;
      });
      // flowers
      var flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.18, 8, 7), mat(0xffffff), 260);
      scatter(flowers, 260, function (i, idx) {
        var p = spot("flower", i, 5.5, 28); if (!p) return false;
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
        var p = spot("tree", i, 7, 27); if (!p) return false;
        treeSpots.push(p);
        dummy.position.set(p.x, 0.55, p.z);
        dummy.rotation.set(0, hashStr("treerot" + i) * 3, 0);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        tTrunks.setMatrixAt(idx, dummy.matrix); return true;
      });
      scatter(canopies, treeSpots.length, function (i) {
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
      canopies.count = treeSpots.length * 2;
    }

    // ===== Phase 2 living world (2026-12-25) =====
    // Stone-paved centre roads, street lanterns that glow at night,
    // mosque ablution fountain + sahn palms, souq arcade + hanging
    // lanterns + goods, a real library building (Bayt al-Hikma hall
    // with book stacks) west of the plaza, garden squares with
    // hedges/flowers, river boats + bridge lanterns. All instanced
    // or a few dozen meshes; nothing sits on tents/streets/river
    // except cobbles ON the existing centre streets themselves.
    function buildPhase2World(M) {
      var g = new THREE.Group(); scene.add(g);
      var dummy = new THREE.Object3D(), col = new THREE.Color();
      phase2LampMat = mat(0xffd98a, { emissive: 0xffb84d,
        emissiveIntensity: dn.lampGlow * 1.5 });
      phase2GlowMat = new THREE.MeshBasicMaterial({ color: 0xffc46b,
        transparent: true, opacity: dn.night * 0.5, depthWrite: false,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      // --- cobbled stone roads over the centre axis streets ---
      var cobbleSpots = [];
      function cobbleLine(x0, z0, x1, z1, halfW) {
        var len = Math.hypot(x1 - x0, z1 - z0), steps = Math.floor(len / 0.62);
        for (var i = 0; i <= steps; i++) {
          var k = steps ? i / steps : 0;
          for (var side = -1; side <= 1; side++) {
            var jitter = (hashStr("cob" + x0 + z0 + i + side) - 0.5) * 0.16;
            cobbleSpots.push([x0 + (x1 - x0) * k +
              (z1 - z0) / (len || 1) * side * halfW + jitter,
              z0 + (z1 - z0) * k - (x1 - x0) / (len || 1) * side * halfW]);
          }
        }
      }
      cobbleLine(0, -12.6, 0, 11.6, 0.78);          // mosque->plaza->palace
      cobbleLine(-19, 2.73, 19, 2.73, 0.78);        // well->plaza->souq
      cobbleLine(-4.6, 0.3, 4.6, 0.3, 0.5);
      cobbleLine(-4.6, 5.16, 4.6, 5.16, 0.5);
      var cobbles = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.37, 0.41, 0.11, 7),
        new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }),
        cobbleSpots.length);
      cobbles.receiveShadow = true; cobbles.frustumCulled = false;
      cobbleSpots.forEach(function (pt, i) {
        dummy.position.set(pt[0], 0.17, pt[1]);
        dummy.rotation.set(0, hashStr("cobrot" + i) * 3.14, 0);
        var sc = 0.85 + hashStr("cobsc" + i) * 0.4;
        dummy.scale.set(sc, 1, sc * (0.8 + hashStr("cobd" + i) * 0.35));
        dummy.updateMatrix(); cobbles.setMatrixAt(i, dummy.matrix);
        cobbles.setColorAt(i, col.setHex(
          [0x9a8a6e, 0x8a7a5e, 0xa89878, 0x7d6e54, 0x948264][i % 5]));
      });
      cobbles.instanceMatrix.needsUpdate = true;
      if (cobbles.instanceColor) cobbles.instanceColor.needsUpdate = true;
      g.add(cobbles);
      // --- street lanterns along both axes (glow halos at night) ---
      var lampSpots = [];
      for (var lz = -11; lz <= 11; lz += 3.7) {
        if (Math.abs(lz - 2.73) < 1.6) continue;
        lampSpots.push([-1.75, lz], [1.75, lz + 1.85]);
      }
      for (var lx = -17.5; lx <= 17.5; lx += 3.9) {
        if (Math.abs(lx) < 5.4) continue;
        lampSpots.push([lx, 0.95], [lx + 1.95, 4.5]);
      }
      var poleMat = mat(0x4a3016), capMat = mat(0xa8741f);
      lampSpots.forEach(function (pt) {
        cyl(0.055, 0.075, 2.15, 7, poleMat, pt[0], 1.07, pt[1], g);
        var head = box(0.46, 0.62, 0.46, phase2LampMat, pt[0], 2.38, pt[1], g);
        head.castShadow = false;
        box(0.52, 0.1, 0.52, capMat, pt[0], 2.7, pt[1], g);
        var halo = new THREE.Mesh(new THREE.CircleGeometry(0.95, 18),
          phase2GlowMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.set(pt[0], 0.24, pt[1]); halo.renderOrder = 5;
        g.add(halo);
      });
      // --- mosque: ablution fountain in the sahn + palms + banners ---
      var mp = to3D({ x: 1200, y: 690 });
      var abl = new THREE.Group(); abl.position.set(mp.x, 0, mp.z + 3.5); g.add(abl);
      cyl(1.05, 1.2, 0.5, 18, mat(0xd9c49a), 0, 0.42, 0, abl);
      cyl(0.92, 0.92, 0.12, 18, mat(0x2e8aa0, { roughness: 0.15 }), 0, 0.66, 0, abl);
      cyl(0.14, 0.2, 1.05, 10, mat(0x177e70), 0, 0.95, 0, abl);
      var jet = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.95, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xbfe8f2, transparent: true,
          opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
      jet.position.y = 1.85; abl.add(jet); phase2Jets.push(jet);
      [[-3.9, 1.2], [3.9, 1.2], [-3.9, 5.6], [3.9, 5.6]].forEach(function (pt) {
        buildPalm(mp.x + pt[0], mp.z + pt[1], 0.95); });
      // --- souq arcade: arched colonnade + hanging lanterns + goods ---
      var souq = new THREE.Group(); souq.position.set(19.5, 0, 2.73); g.add(souq);
      var arcadeMat = mat(0xe8dcc3), trimMat = mat(0x177e70);
      [-4.6, 4.6].forEach(function (az) {
        for (var ai = -3; ai <= 3; ai++) {
          box(0.34, 2.5, 0.34, arcadeMat, ai * 1.85, 1.25, az, souq);
          box(0.48, 0.2, 0.48, trimMat, ai * 1.85, 2.58, az, souq);
          if (ai < 3) {
            var archTop = new THREE.Mesh(
              new THREE.TorusGeometry(0.92, 0.13, 7, 14, Math.PI), arcadeMat);
            archTop.position.set(ai * 1.85 + 0.92, 2.68, az);
            archTop.castShadow = true; souq.add(archTop);
            var hang = box(0.3, 0.42, 0.3, phase2LampMat,
              ai * 1.85 + 0.92, 2.95, az, souq);
            hang.castShadow = false;
          }
        }
        box(13.4, 0.3, 0.6, trimMat, 0, 3.85, az, souq);
        box(13.4, 0.12, 0.72, capMat, 0, 3.62, az, souq);
      });
      // goods: spice pyramids + cloth bolts between the stalls
      var spiceCols = [0xc96a1e, 0xb3402e, 0xd9a441, 0x7a8a35, 0x8a4a6b];
      for (var gi2 = 0; gi2 < 10; gi2++) {
        var gx = -5.4 + gi2 * 1.2, gz = gi2 % 2 ? -3.1 : 3.1;
        cyl(0.42, 0.5, 0.34, 10, mat(0xa87c42), gx, 0.32, gz, souq);
        var pyr = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.55, 12),
          mat(spiceCols[gi2 % 5]));
        pyr.position.set(gx, 0.76, gz); pyr.castShadow = true; souq.add(pyr);
      }
      // --- library: Bayt al-Hikma hall west of the plaza ---
      var lib = new THREE.Group(); lib.position.set(-14.2, 0, -3.8); g.add(lib);
      box(6.4, 0.24, 5.0, mat(0xa68a63), 0, 0.12, 0, lib);
      box(5.6, 2.7, 4.2, mat(0xf2e7d0), 0, 1.58, 0, lib);
      box(6.0, 0.3, 4.6, mat(0x2e5f8a), 0, 3.08, 0, lib);
      box(6.06, 0.12, 4.66, capMat, 0, 2.86, 0, lib);
      var libDome = new THREE.Mesh(
        new THREE.SphereGeometry(1.55, 22, 13, 0, Math.PI * 2, 0, Math.PI / 2),
        mat(0x2e5f8a, { roughness: 0.5 }));
      libDome.position.y = 3.22; libDome.scale.y = 1.05;
      libDome.castShadow = true; lib.add(libDome);
      cyl(0.05, 0.05, 0.8, 8, capMat, 0, 5.05, 0, lib);
      var libStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), capMat);
      libStar.position.y = 5.62; lib.add(libStar);
      // arched reading windows glowing warm + open door
      for (var wi = -2; wi <= 2; wi++) {
        if (wi === 0) continue;
        var win2 = box(0.66, 1.25, 0.1, phase2LampMat, wi * 1.15, 1.55, 2.12, lib);
        win2.castShadow = false;
        box(0.8, 0.14, 0.14, mat(0x2e5f8a), wi * 1.15, 2.24, 2.12, lib);
      }
      box(0.95, 1.9, 0.12, mat(0x5e3a1e), 0, 1.18, 2.12, lib);
      box(1.15, 0.16, 0.18, capMat, 0, 2.2, 2.12, lib);
      // book stacks + reading benches outside
      var bookCols = [0xb3402e, 0x177e70, 0x2e5f8a, 0xc98f2e, 0x7a4a6b, 0x5f7a35];
      [-2.3, 2.3].forEach(function (bx, bi) {
        for (var bk = 0; bk < 5; bk++) {
          var book = box(0.62 - bk * 0.05, 0.17, 0.46,
            mat(bookCols[(bi * 3 + bk) % 6]), bx, 0.33 + bk * 0.18, 2.75, lib);
          book.rotation.y = (hashStr("book" + bi + bk) - 0.5) * 0.5;
        }
        box(1.5, 0.14, 0.5, mat(0x8a653a), bx, 0.45, 3.55, lib);
      });
      buildPalm(-17.8, -6.6, 1.05); buildPalm(-10.6, -6.6, 1.05);
      var libSign = null;
      try {
        var libLabel = opts.landmarkLabel && opts.landmarkLabel("library");
        if (libLabel) {
          libSign = makeSign(libLabel, { bg: "rgba(255,249,234,0.96)",
            fg: "#174F4A", border: "rgba(199,154,59,0.9)" }, 6);
          if (libSign) { libSign.position.set(-14.2, 6.9, -3.8); g.add(libSign); }
        }
      } catch (e) {}
      // --- garden squares: hedges, flowers, fountain, palms ---
      [[-16, -11.5], [0, -15.5], [0, 16], [14.5, 10.5]].forEach(
        function (gp, gi3) {
          var garden = new THREE.Group();
          garden.position.set(gp[0], 0, gp[1]); g.add(garden);
          var lawn = new THREE.Mesh(new THREE.CircleGeometry(3.6, 24),
            mat(gi3 % 2 ? 0x4a7a35 : 0x55853a));
          lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.1;
          lawn.receiveShadow = true; garden.add(lawn);
          for (var hi = 0; hi < 10; hi++) {
            var ha = hi / 10 * Math.PI * 2;
            var hedge = new THREE.Mesh(new THREE.SphereGeometry(0.55, 9, 7),
              mat(hi % 2 ? 0x3d6b2e : 0x4a7a35));
            hedge.position.set(Math.cos(ha) * 3.35, 0.42, Math.sin(ha) * 3.35);
            hedge.scale.y = 0.75; hedge.castShadow = true; garden.add(hedge);
            var fl = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6),
              mat([0xe86a8a, 0xf2c94c, 0xe8e0f0, 0xd96a4a][hi % 4]));
            fl.position.set(Math.cos(ha + 0.3) * 2.5, 0.3, Math.sin(ha + 0.3) * 2.5);
            garden.add(fl);
          }
          cyl(0.85, 1.0, 0.42, 16, mat(0xd9c49a), 0, 0.32, 0, garden);
          cyl(0.72, 0.72, 0.1, 16, mat(0x2e8aa0, { roughness: 0.15 }), 0, 0.52, 0, garden);
          cyl(0.11, 0.16, 0.85, 9, mat(0x177e70), 0, 0.8, 0, garden);
          var jet2 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.8, 11, 1, true),
            new THREE.MeshBasicMaterial({ color: 0xbfe8f2, transparent: true,
              opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
          jet2.position.y = 1.55; garden.add(jet2); phase2Jets.push(jet2);
          // Low garden seating within the existing lawn footprint.
          [-1,1].forEach(function(side){
            box(1.1,0.18,0.42,mat(0x9a7144),side*1.9,0.36,0,garden);
            box(0.14,0.28,0.36,mat(0x775333),side*1.9-0.36,0.19,0,garden);
            box(0.14,0.28,0.36,mat(0x775333),side*1.9+0.36,0.19,0,garden);
          });
          buildPalm(gp[0] - 2.6, gp[1] - 2.6, 0.9);
          buildPalm(gp[0] + 2.6, gp[1] + 2.6, 0.9);
        });
      // --- river boats drifting + bridge lanterns ---
      for (var bi2 = 0; bi2 < 3; bi2++) {
        var boat = new THREE.Group();
        var hull = box(1.15, 0.42, 3.4, mat(0x8a5a2b), 0, 0.32, 0, boat);
        hull.castShadow = true;
        box(0.95, 0.3, 0.7, mat(0xa87c42), 0, 0.62, 1.55, boat);
        box(0.95, 0.3, 0.7, mat(0xa87c42), 0, 0.62, -1.55, boat);
        cyl(0.05, 0.06, 2.3, 7, mat(0x6b4423), 0, 1.55, 0, boat);
        var sail = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.7),
          mat(0xf2e7d0, { side: THREE.DoubleSide }));
        sail.position.set(0, 1.75, 0.1); sail.rotation.y = 0.5; boat.add(sail);
        var blamp = box(0.26, 0.36, 0.26, phase2LampMat, 0, 2.85, 0, boat);
        blamp.castShadow = false;
        boat.userData = { off: bi2 * 0.37, speed: 0.006 + bi2 * 0.0015 };
        g.add(boat); phase2Boats.push(boat);
      }
      shared.phase2Counts = { cobbles: cobbleSpots.length,
        streetLanterns: lampSpots.length, boats: phase2Boats.length,
        fountains: phase2Jets.length };
    }
    function updatePhase2(t) {
      if (reducedMotion || document.hidden) return;
      phase2Jets.forEach(function (jet, i) {
        var k = 1 + Math.sin(t * 3.2 + i * 1.7) * 0.14;
        jet.scale.set(k, 1 + Math.sin(t * 4.1 + i) * 0.1, k);
        jet.material.opacity = 0.48 + 0.12 * Math.sin(t * 2.4 + i);
      });
      phase2Boats.forEach(function (boat) {
        var u = (t * boat.userData.speed + boat.userData.off) % 1;
        var y = -26000 + u * 52000;
        var p = to3D({ x: riverX(y), y: y });
        var p2 = to3D({ x: riverX(y + 900), y: y + 900 });
        boat.position.set(p.x, 0.32 + Math.sin(t * 1.4 + u * 40) * 0.06, p.z);
        boat.rotation.y = Math.atan2(p2.x - p.x, p2.z - p.z);
        boat.rotation.z = Math.sin(t * 1.1 + u * 30) * 0.03;
      });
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
      var sahn = box(9.0, 0.07, 2.2, mat(0xd9c49a), 0, 0.16, 3.5, g);
      sahn.castShadow = false;
      var sahnDia = box(1.5, 0.05, 1.5, trim, 0, 0.21, 3.5, g);
      sahnDia.rotation.y = Math.PI / 4; sahnDia.castShadow = false;
      [[-3.35, 4.6, 2.3], [3.35, 4.6, 2.3]].forEach(function (wseg) {
        box(wseg[2], 0.55, 0.24, mat(0xd9c49a), wseg[0], 0.42, wseg[1], g);
        box(wseg[2], 0.12, 0.34, trim, wseg[0], 0.75, wseg[1], g);
      });
      [-4.5, 4.5].forEach(function (wx) {
        box(0.24, 0.55, 2.2, mat(0xd9c49a), wx, 0.42, 3.5, g);
        box(0.34, 0.12, 2.2, trim, wx, 0.75, 3.5, g);
      });
      [-1.55, 1.55].forEach(function (gx) {
        box(0.42, 2.1, 0.42, trim, gx, 1.2, 4.6, g);
        box(0.56, 0.16, 0.56, goldTrim, gx, 2.32, 4.6, g);
        var gfin = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), M.gold);
        gfin.position.set(gx, 2.66, 4.6); g.add(gfin);
        var glamp = box(0.26, 0.38, 0.26,
          mat(0xffd98a, { emissive: 0xffd98a, emissiveIntensity: dn.lampGlow }),
          gx * 0.72, 1.72, 4.7, g);
        glamp.castShadow = false;
        if (!shared.doorLampMat) shared.doorLampMat = glamp.material;
      });
      box(3.7, 0.3, 0.4, trim, 0, 2.32, 4.6, g);
      box(3.7, 0.1, 0.44, goldTrim, 0, 2.12, 4.6, g);
      scene.add(g); mosqueGroup = g;
      var sign = makeSign("" + opts.mosqueLabel(),
        { bg: "rgba(46,31,14,0.94)", fg: "#f0b35e", border: "rgba(217,168,92,0.9)" }, 5.6);
      if (sign) { sign.position.set(p.x, 7.6, p.z); scene.add(sign); }
      shared.mosqueSign = sign;
    }
    function buildStall(x, z, s, colorA, colorB, ghost) {
      var g = new THREE.Group(); g.position.set(x, 0, z);
      g.rotation.y = 0; // aligned stalls keep market aisles visually consistent
      var ghostMat = ghost ? new THREE.MeshStandardMaterial({ color: 0xa8662e,
        transparent: true, opacity: 0.42, roughness: 1, depthWrite: false }) : null;
      box(2.0 * s, 0.95 * s, 1.25 * s, ghostMat || mat(0xa87c42), 0, 0.48 * s, 0, g);
      if (!ghost) {
        var goodsPalettes = [
          [0xa85424, 0x8f4520, 0xb98a4c, 0x7a4a26],
          [0xb84b32, 0xd9a441, 0x78934a, 0xc77832],
          [0x345c83, 0x177e70, 0xb3402e, 0xd4b18a]
        ];
        var kind = Math.floor(hashStr("goods" + x + ":" + z) * goodsPalettes.length) % goodsPalettes.length;
        goodsPalettes[kind].forEach(function (c, i) {
          var goods = new THREE.Mesh(new THREE.SphereGeometry(0.2 * s, 10, 8),
            mat(c));
          goods.position.set((-0.66 + i * 0.44) * s, 1.05 * s, 0.28 * s);
          if (kind === 2) goods.scale.set(1.15, 0.55, 1.1);
          goods.castShadow = true; g.add(goods);
        });
      }
      [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]].forEach(function (c) {
        cyl(0.045 * s, 0.045 * s, 1.85 * s, 8, ghostMat || shared.mats.brown,
          c[0] * s, 0.92 * s, c[1] * s, g);
      });
      for (var aw2 = 0; aw2 < 6; aw2++) {
        var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42 * s, 0.09 * s, 1.8 * s),
          ghost ? ghostMat : mat(aw2 % 2 ? colorB : colorA, { side: THREE.DoubleSide }));
        stripe.position.set(-1.05 * s + aw2 * 0.42 * s, 1.95 * s, 0);
        stripe.rotation.x = 0.16; stripe.castShadow = !ghost; g.add(stripe);
      }
      if (!ghost) {
        // Woven canopy valance and wooden counter trim, within existing footprint.
        // Matching timber fascia with small brass studs.
        box(1.85 * s, 0.22 * s, 0.045 * s, shared.mats.brown,
          0, 0.72 * s, 0.65 * s, g);
        [-0.72, 0, 0.72].forEach(function (offset) {
          box(0.065 * s, 0.065 * s, 0.025 * s, mat(0xc6a05a),
            offset * s, 0.72 * s, 0.68 * s, g);
        });
        box(2.5 * s, 0.15 * s, 0.055 * s, mat(colorA),
          0, 1.83 * s, 0.9 * s, g);
        box(2.05 * s, 0.09 * s, 0.08 * s, shared.mats.brown,
          0, 0.95 * s, 0.64 * s, g);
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
      var lean = (hashStr("palmlean" + x + z) - 0.5) * 0.20;
      var leanZ = (hashStr("palmleanz" + x + z) - 0.5) * 0.16;
      // segmented trunk with ring bulges, leaning as one piece
      var trunkG = new THREE.Group(); trunkG.rotation.z = lean;
      trunkG.rotation.x = leanZ; g.add(trunkG);
      for (var seg = 0; seg < 4; seg++) {
        var rr = (0.16 - seg * 0.018) * s;
        cyl(rr * 0.92, rr, 0.68 * s, 8,
          mat(seg % 2 ? 0x7a4a26 : 0x8a5a30),
          0, (0.34 + seg * 0.64) * s, 0, trunkG);
      }
      var crown = new THREE.Group();
      crown.position.set(Math.sin(-lean) * 2.55 * s, 2.62 * s,
        Math.sin(leanZ) * 2.55 * s);
      var frondGeo = shared.frondGeo;
      // two frond layers: high fresh spears + drooping older ring
      [[9, 0.30, 0.62, 1.0], [8, -0.05, 1.02, 1.12]].forEach(function (layer, li) {
        for (var i = 0; i < layer[0]; i++) {
          var frond = new THREE.Mesh(frondGeo,
            li ? shared.mats.palmLeaf : shared.mats.palmLeafLight);
          var a = (i / layer[0]) * Math.PI * 2 + li * 0.35;
          frond.position.set(Math.cos(a) * 0.62 * s, layer[1] * s,
            Math.sin(a) * 0.62 * s);
          frond.rotation.set(Math.sin(a) * layer[2], -a,
            -Math.cos(a) * layer[2]);
          frond.scale.setScalar(s * layer[3]); frond.castShadow = true;
          crown.add(frond);
        }
      });
      // date clusters under the crown
      [-0.34, 0.34].forEach(function (dx) {
        for (var dI = 0; dI < 6; dI++) {
          var date = new THREE.Mesh(
            new THREE.SphereGeometry(0.11 * s, 8, 8),
            dI % 2 ? shared.mats.gold : mat(0xc96a1e));
          date.position.set(dx * s + (hashStr("date" + x + dI) - 0.5) * 0.2 * s,
            (-0.28 - dI * 0.13) * s, 0.14 * s);
          crown.add(date);
        }
      });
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
          { bg: "rgba(46,31,14,0.94)", fg: "#f0b35e", border: "rgba(217,168,92,0.95)" }, 3.0);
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
          { bg: "rgba(46,31,14,0.94)", fg: "#f0b35e", border: "rgba(217,168,92,0.95)" }, 3.0);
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
      var gm = { x: 19.5, z: -1.6 };
      buildStall(gm.x, gm.z, 1.25, "#8F4520", "#E09A3E", count < opts.milestones[0]);
      if (count < opts.milestones[0]) shared.milestoneSigns.push(
        ghostSign("" + names[0] + " · " + opts.milestones[0], gm.x, 4.6, gm.z));
      // great well (500)
      var gw = to3D({ x: 430, y: 1480 });
      buildWell(gw.x, gw.z, 1.7, count < opts.milestones[1]);
      if (count < opts.milestones[1]) shared.milestoneSigns.push(
        ghostSign("" + names[1] + " · " + opts.milestones[1], gw.x, 5.2, gw.z));
      // village wall: the real elliptical wall with gates is built
      // by buildWallAndAvenues (owner 2026-12-18 02:45); the old
      // ghost square milestone wall is gone.
      // oasis (5000)
      var oa = to3D({ x: 1970, y: 1480 });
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
      var w = isSel ? 6.6 : 5.4;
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
      var MUD = [0xe8c58c, 0xd8aa70, 0xf5e3bc, 0xc78d62, 0xe9d4a6, 0xd4b18a];
      var MUDROOF = [0x9a7448, 0x8a653a, 0xa87f4c, 0x7a5630];
      var ACCENTS = [0x176b61, 0x9c4937, 0xb98a42, 0x345c83, 0x72566d, 0x47734e];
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
      var plinth = inst(shared.boxGeo, mat(0xb59a78, {roughness:0.96}), n);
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
      var lampCap = inst(shared.boxGeo, mat(0xb58b42, {roughness:0.55}), n * 2, false);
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
      // Phase-2 per-house dressing: stone path, flower beds, hedges,
      // and the player's placed customization (lantern/palm/fountain)
      var pathStone = inst(new THREE.CylinderGeometry(0.3, 0.34, 0.09, 7),
        mat(0xb8a888), n * 5, false);
      var flowerBed = inst(shared.boxGeo, mat(0xffffff), n * 2, false);
      var hedge = inst(new THREE.SphereGeometry(0.42, 9, 7),
        mat(0x3d6b2e), n * 4, false);
      var customLamp = inst(shared.boxGeo,
        mat(0xffd98a, { emissive: 0xffb84d,
          emissiveIntensity: dn.lampGlow * 1.6 }), n, false);
      var customLampPost = inst(shared.boxGeo, mat(0x4a3016), n, false);
      var customTrunk = inst(new THREE.CylinderGeometry(0.09, 0.13, 1.7, 7),
        mat(0x7a4a26), n, false);
      var customFrond = inst(new THREE.ConeGeometry(0.95, 0.55, 8),
        mat(0x4f7a35, { flatShading: true }), n, false);
      var customFountain = inst(new THREE.CylinderGeometry(0.55, 0.68, 0.42, 14),
        mat(0x2e8aa0, { roughness: 0.2 }), n, false);
      var plotRing = inst(new THREE.RingGeometry(2.3, 2.64, 4),
        new THREE.MeshBasicMaterial({ color: 0x6b4423, transparent: true, opacity: 0.5,
          side: THREE.DoubleSide, depthWrite: false }), 16, false);
      plotRing.receiveShadow = false;
      var color = new THREE.Color();
      var HIDE = [0, -5, 0, 0.001, 0.001, 0.001];
      // Player customization placed in #/my-house (athar-adventures
      // inventory) renders on the player's own house in the village.
      var myCustom = {}, myUsername = null;
      try {
        var bound = JSON.parse(localStorage.getItem("myVillageHouse") || "null");
        if (bound && bound.username) myUsername = bound.username;
        var adv = JSON.parse(localStorage.getItem("athar-adventures-v1") || "null");
        if (adv && adv.placed) myCustom = adv.placed;
      } catch (e) {}
      houses.forEach(function (house, i) {
        var p = to3D(opts.housePos(house));
        var big = house.username === "nooralawwaleen";
        // Wider, shorter proportions so each house reads as a house.
        var w = (big ? 3.2 : 2.3 + hashStr(house.username + "#w") * 0.4) * 1.45 *
          (big ? 1 : 1.7);
        var h = (big ? 2.1 : 1.55 + hashStr(house.username + "#h") * 0.35) * 1.45 *
          (big ? 1 : 1.7);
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
        // Ladder (owner 2026-12-18 13:15): tent->hut easy (1 day),
        // then progressively harder 4/10/25. The 23 already-
        // registered houses (plot 1..23) start as بيت طيني.
        var stage10 = stage10ForHouse(house);
        house._stage10 = stage10;
        // old 5-stage visual bucket derived from the 10-level ladder
        var evoStage = stage10 <= 1 ? 0 : stage10 === 2 ? 1
          : stage10 <= 4 ? 2 : stage10 <= 6 ? 3 : 4;
        // Beit al-Noor is a palace (owner 2026-12-18 02:48
        // «خلي بيت النور قصر»): grand-house visuals + palace annex
        // below, exempt from the tent evolution ladder (its card
        // is unchanged). Finest building after mosque/monument.
        if (big) { evoStage = 4; tier = 4; stage10 = 10; }
        var isTent = evoStage === 0 && tier === 0;
        if (isTent) {
          // 8x tents (owner 2026-12-18 05:00 «كبر الخيم كمان مرة»):
          // named tent doubled again, inside its 544x480 plot.
          var tw = big ? 3.12 : 5.6, td = big ? 2.64 : 4.7;
          var tentH = tw * 0.62;
          place(plinth, i, 0, 0.06, 0, tw * 1.12, 0.12, td * 1.12);
          place(tent, i, 0, tentH / 2 + 0.1, 0, tw, tentH, td);
          tent.setColorAt(i, color.setHex(big ? 0xd9962e :
            [0xa83c22, 0x557a2e, 0xc07f1e, 0x1f5f52][Math.floor(hashStr(house.username + "#tent") * 4) % 4]));
          place(tentCap, i, 0, tentH * 0.82 + 0.1, 0,
            tw * 0.4, tentH * 0.38, td * 0.4);
          tentCap.setColorAt(i, color.setHex(accent));
          // slanted door flap on the street face
          dummy.position.set(p.x, 1.36, p.z + td * 0.4);
          dummy.rotation.set(-0.52, 0, 0);
          dummy.scale.set(1.92, 2.88, 1); dummy.updateMatrix();
          door.setMatrixAt(i, dummy.matrix);
          door.setColorAt(i, color.setHex(({brown:0x5e3a1e,teal:0x174f4a,olive:0x4c5e28,maroon:0x6e2434})[hs.door] || 0x5d3d1e));
          place(carpet, i, 0, 0.04, td / 2 + 0.55, 2.4, 0.08, 1.1);
          carpet.setColorAt(i, color.setHex(accent));
          [-2.4, 2.4].forEach(function (lx, lI) {
            place(doorLamp, i * 2 + lI, lx, 2.4, td / 2 + 1.12, 0.72, 1.12, 0.72);
            place(lampCap, i * 2 + lI, lx, 3.2, td / 2 + 1.12, 1.04, 0.32, 1.04);
          });
          for (var stp2 = 0; stp2 < 3; stp2++)
            place(stepStone, i * 3 + stp2, (stp2 - 1) * 1.9, 0.04,
              td / 2 + 0.45, 1.7 - stp2 * 0.25, 0.08, 0.6);
          place(pot, i * 2, 3.2, 0.72, td / 2 + 1.28, 1.28, 1.44, 1.28);
          pot.setColorAt(i * 2, color.setHex(0xa85f38));
          place(pot, i * 2 + 1, -3.2, 0.56, td / 2 + 1.2, 1.04, 1.12, 1.04);
          pot.setColorAt(i * 2 + 1, color.setHex(0x96532f));
          if (hs.tree && hs.tree !== "none") {
            place(trunk, i, tw * 0.68, 1.12, td / 2 + 0.55, 2.4, 2.4, 2.4);
            place(canopy, i, tw * 0.68, hs.tree === "palm" ? 2.88 : 2.4,
              td / 2 + 0.55, hs.tree === "palm" ? 2.8 : 2.2,
              hs.tree === "palm" ? 1.28 : 2.2, hs.tree === "palm" ? 2.8 : 2.2);
            canopy.setColorAt(i, color.setHex(hs.tree === "palm" ? 0x4f7a35 : 0x77894e));
          } else { hide(trunk, i); hide(canopy, i); }
          if (house.founding)
            place(star, i, tw * 0.42, tentH + 1.2, td * 0.3, 2.8, 2.8, 2.8);
          else hide(star, i);
          [[body,1],[slab,1],[parapet,4],[upper,1],[drum,1],[domeStep,3],
           [accentBand,4],[cornerStone,8],[merlon,10],[awning,6],[awnPost,2],
           [signBoard,1],[roofRunner,2],[doorFrame,1],[lintel,1],[win,4],
           [winFrame,4],[beam,5],[court,2],[tower,2],[towerDome,2],
           [garden,1],[fountain,1],[gate,3],[pathStone,5],[flowerBed,2],
           [hedge,4]].forEach(function (mm) {
            for (var hi = 0; hi < mm[1]; hi++) hide(mm[0], i * mm[1] + hi);
          });
          house._tentTop = tentH + 0.1;
        } else {
        hide(tent, i); hide(tentCap, i);
        // Evolution visuals: 1 mud hut (small), 2 mud house,
        // 3 two-storey (taller + upper room), 4 grand house.
        // Ten distinct silhouettes: size/height grow every level,
        // dome from 7 (Andalusian), gold accent from 8 (palace).
        var grow = [0, 0.8, 0.9, 0.95, 1.0, 1.05, 1.1, 1.16, 1.22, 1.3, 1.38][stage10];
        w *= grow; d *= grow;
        h *= [0, 0.8, 0.9, 0.98, 1.05, 1.3, 1.38, 1.45, 1.55, 1.65, 1.8][stage10];
        if (stage10 >= 7) isDome = true;
        if (stage10 >= 8) accent = 0xc79a3b;
        if (stage10 >= 10) { mudCol = 0xf7e3ae; }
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
          if (stage10 >= 5 || hashStr(house.username + "#upper") > 0.62) {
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
        if (stage10 >= 4) { // بيت بحديقة: garden bed + hedges + flowers
          place(garden, i, -w * 0.72, 0.07, face + 0.55, 0.95, 0.14, 1.15);
          place(flowerBed, i * 2, -w * 0.72, 0.2, face + 0.3, 0.8, 0.16, 0.34);
          flowerBed.setColorAt(i * 2, color.setHex(0xe86a8a));
          place(flowerBed, i * 2 + 1, -w * 0.72, 0.2, face + 0.82, 0.8, 0.16, 0.34);
          flowerBed.setColorAt(i * 2 + 1, color.setHex(0xf2c94c));
          [[-0.95, 0.1], [-0.5, 0.1], [-0.95, 1.0], [-0.5, 1.0]].forEach(
            function (hp, hI) {
              place(hedge, i * 4 + hI, w * hp[0] * 0.72, 0.34,
                face + hp[1], 1, 0.8, 1); });
        } else {
          hide(garden, i);
          hide(flowerBed, i * 2); hide(flowerBed, i * 2 + 1);
          for (var hh = 0; hh < 4; hh++) hide(hedge, i * 4 + hh);
        }
        if (stage10 >= 6) // دار بنافورة
          place(fountain, i, -w * 0.72, 0.3, face + 0.55, 1.15, 1.15, 1.15);
        else hide(fountain, i);
        if (tier >= 2 || stage10 >= 8) {
          place(tower, i * 2, w * 0.62, 0.95, -d * 0.18, 0.62, 1.9, 0.62);
          tower.setColorAt(i * 2, color.setHex(mudCol));
          place(towerDome, i * 2, w * 0.62, 1.9, -d * 0.18, 0.36, 0.4, 0.36);
        } else {
          hide(tower, i * 2); hide(towerDome, i * 2);
        }
        if (tier >= 4 || stage10 >= 9) {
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
        if (tier >= 3 || stage10 >= 7) place(carpet, i, 0, 0.035, face + 0.62, 0.62, 0.07, 1.25);
        else hide(carpet, i);
        // Free tree choice beside the house.
        if (hs.tree && hs.tree !== "none") {
          place(trunk, i, w * 0.78, 0.45, face + 0.35, 1, 1, 1);
          place(canopy, i, w * 0.78, hs.tree === "palm" ? 1.25 : 1.05,
            face + 0.35, hs.tree === "palm" ? 1.25 : 0.95,
            hs.tree === "palm" ? 0.55 : 0.95, hs.tree === "palm" ? 1.25 : 0.95);
          canopy.setColorAt(i, color.setHex(hs.tree === "palm" ? 0x4f7a35 : 0x77894e));
        } else { hide(trunk, i); hide(canopy, i); }
        if (house.founding || tier >= 3 || stage10 >= 10)
          place(star, i, w * 0.42, top + (isDome ? 1.05 : 0.85), d * 0.3,
            stage10 >= 10 ? 2.4 : tier >= 4 ? 1.9 : 1,
            stage10 >= 10 ? 2.4 : tier >= 4 ? 1.9 : 1,
            stage10 >= 10 ? 2.4 : tier >= 4 ? 1.9 : 1);
        else hide(star, i);
        }
        // Phase-2 stone path from door to street (all house levels;
        // tents keep their stepping stones) + placed customization.
        if (!isTent) {
          for (var ps = 0; ps < 5; ps++)
            place(pathStone, i * 5 + ps, (ps % 2 ? 0.24 : -0.24), 0.16,
              face + 0.75 + ps * 0.52, 1.15, 1, 1.15);
        }
        var placedItems = (myUsername && house.username === myUsername)
          ? myCustom : (hs.placed || {});
        var frontZ = isTent ? 3.1 : face + 1.15;
        if (placedItems.lantern) {
          place(customLampPost, i, 1.55, 0.95, frontZ, 0.11, 1.9, 0.11);
          place(customLamp, i, 1.55, 2.12, frontZ, 0.46, 0.62, 0.46);
        } else { hide(customLampPost, i); hide(customLamp, i); }
        if (placedItems.tree) {
          place(customTrunk, i, -2.15, 0.85, frontZ - 0.25, 1.35, 1.35, 1.35);
          place(customFrond, i, -2.15, 2.35, frontZ - 0.25, 1.5, 1.5, 1.5);
        } else { hide(customTrunk, i); hide(customFrond, i); }
        if (placedItems.fountain) {
          place(customFountain, i, 2.35, 0.32, frontZ + 0.55, 1.5, 1.5, 1.5);
        } else hide(customFountain, i);
        // name label — always visible (user request), faded only when huge
        var isSel = selected && selected.username === house.username;
        var sp = labelSprite(house, isSel);
        if (sp) {
          sp.position.set(p.x, (isTent ? house._tentTop + 1.5
            : top + (isDome ? 4.4 : 3.2)) +
            ((Number(house.plot_index) || 0) % 2) * 1.1, p.z);
          labelGroup.add(sp);
          labels[house.username] = sp;
        }
        // country flag on a pole above the roof
        if (house.country_code && opts.flagEmoji) {
          var emoji = opts.flagEmoji(house.country_code);
          if (emoji) {
            var poleH = isTent ? 3.4 : 5.1;
            var pole = new THREE.Mesh(shared.poleGeo, shared.mats.brown);
            pole.scale.set(1.6, poleH / 3, 1.6);
            pole.position.set(p.x - (isTent ? 0.96 : w * 0.34),
              (isTent ? house._tentTop * 0.55 : top) + poleH / 2, p.z - d * 0.28);
            pole.castShadow = true; flagGroup.add(pole);
            var tex = flagTexCache[house.country_code];
            if (!tex) { tex = makeFlagTexture(THREE, emoji); flagTexCache[house.country_code] = tex; }
            if (tex) {
              var flag = new THREE.Mesh(shared.flagGeo,
                new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide,
                  roughness: 0.85, transparent: true }));
              flag.userData.ownMat = true;
              flag.scale.set(1.6, 1.6, 1);
              flag.position.set(p.x - (isTent ? 0.96 : w * 0.34) + 1.35,
                (isTent ? house._tentTop * 0.55 : top) + poleH - 1.05, p.z - d * 0.28);
              flag.castShadow = true;
              flagGroup.add(flag);
              flags.push({ mesh: flag, phase: hashStr(house.username + "#flag") * 6.28,
                baseY: flag.position.y });
            }
          }
        }
      });
      // Palace annex for Beit al-Noor: great green dome, twin
      // front towers, courtyard wall + golden gate, lanterns.
      houses.forEach(function (house) {
        if (house.username !== "nooralawwaleen") return;
        var pp = to3D(opts.housePos(house));
        var g = new THREE.Group(); g.position.set(pp.x, 0, pp.z);
        function add(geo, material, x, y, z, sx, sy, sz) {
          var m = new THREE.Mesh(geo, material);
          m.position.set(x, y, z);
          if (sx) m.scale.set(sx, sy, sz);
          m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
        }
        var gold = mat(0xc79a3b, { emissive: 0x8a6414, emissiveIntensity: 0.4 });
        var green = mat(0x14665a);
        var mudP = mat(0xe8bc72);
        // great central dome + gold finial
        add(new THREE.SphereGeometry(1.9, 20, 14), green, 0, 4.55, -0.5, 1, 0.82, 1);
        add(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 8), gold, 0, 6.35, -0.5);
        add(new THREE.OctahedronGeometry(0.34), gold, 0, 7.05, -0.5);
        // drum with arched windows ring
        add(new THREE.CylinderGeometry(1.95, 2.05, 0.8, 18), mudP, 0, 4.05, -0.5);
        // twin front towers with green domes
        [-3.55, 3.55].forEach(function (tx) {
          add(new THREE.CylinderGeometry(0.85, 1.0, 5.2, 12), mudP, tx, 2.6, 1.9);
          add(new THREE.SphereGeometry(1.02, 16, 12), green, tx, 5.35, 1.9, 1, 0.8, 1);
          add(new THREE.OctahedronGeometry(0.26), gold, tx, 6.45, 1.9);
          add(shared.boxGeo, gold, tx, 4.55, 1.9, 1.85, 0.22, 1.85);
        });
        // side wings
        [-3.1, 3.1].forEach(function (wx2) {
          add(shared.boxGeo, mudP, wx2, 1.5, -0.6, 2.2, 3.0, 3.6);
          add(shared.boxGeo, gold, wx2, 3.12, -0.6, 2.45, 0.24, 3.85);
          add(new THREE.SphereGeometry(0.95, 14, 10), green, wx2, 3.35, -0.6, 1, 0.75, 1);
        });
        // courtyard wall + golden gate + lanterns
        add(shared.boxGeo, mudP, -2.5, 0.55, 3.6, 3.4, 1.1, 0.3);
        add(shared.boxGeo, mudP, 2.5, 0.55, 3.6, 3.4, 1.1, 0.3);
        add(shared.boxGeo, gold, -0.85, 0.95, 3.6, 0.24, 1.9, 0.24);
        add(shared.boxGeo, gold, 0.85, 0.95, 3.6, 0.24, 1.9, 0.24);
        add(shared.boxGeo, gold, 0, 1.95, 3.6, 1.95, 0.24, 0.24);
        var lampM = mat(0xffd98a, { emissive: 0xffd98a,
          emissiveIntensity: dn.lampGlow });
        shared.doorLampMat = lampM;
        [-4.3, -1.6, 1.6, 4.3].forEach(function (lx) {
          add(shared.boxGeo, lampM, lx, 1.35, 3.6, 0.34, 0.5, 0.34);
          add(shared.boxGeo, gold, lx, 1.68, 3.6, 0.5, 0.14, 0.5);
        });
        // red carpet + fountain court
        add(shared.boxGeo, mat(0x9b2c2c), 0, 0.05, 3.0, 1.3, 0.09, 2.4);
        add(new THREE.CylinderGeometry(0.85, 1.0, 0.45, 16),
          mat(0x2e7d8c, { roughness: 0.3 }), 0, 0.24, 1.55);
        houseGroup.add(g);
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
       fountain, carpet, gate, trunk, canopy, tent, tentCap, pathStone,
       flowerBed, hedge, customLamp, customLampPost, customTrunk,
       customFrond, customFountain].forEach(function (m) {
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
      // Names+flags readable from afar; at far overview only the
      // nearest names stay, so the sea of tents never clutters.
      var showAll = names.length <= 64 && cam.radius <= 240;
      if (!showAll && now - lastLabelSort < 450) return;
      lastLabelSort = now;
      var sorted = names.map(function (name) {
        var sp = labels[name];
        return { name: name, sp: sp,
          d: camera.position.distanceTo(sp.position) };
      }).sort(function (a, b) { return a.d - b.d; });
      sorted.forEach(function (item, i) {
        var isSel = selected && selected.username === item.name;
        var visible = showAll || isSel || i < (cam.radius > 300 ? 8 : cam.radius > 240 ? 14 : 40);
        item.sp.visible = visible;
        if (visible) {
          // Gentle distance compensation so overview names stay readable
          // without ballooning when zoomed in.
          var base = isSel ? 8.8 : 7.2;
          var boost = Math.min(1.7, Math.max(0.45, cam.radius / 175));
          var w = base * boost;
          var aspect = item.sp.scale.x / Math.max(0.001, item.sp.scale.y);
          item.sp.scale.set(w, w / aspect, 1);
          item.sp.material.opacity = showAll || i < 26 ? 1 :
            Math.max(0.25, 1 - (i - 26) / 16);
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
        QUALITY_TIERS[qualityTier].pr, w < 400 ? 1.25 : w < 600 ? 1.5 : Infinity));
      renderer.setSize(w, h);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    var lastLifeFrame = 0;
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
      windGust = reducedMotion ? 0 :
        Math.max(0, Math.sin(t * 0.45) * 0.6 + Math.sin(t * 1.7) * 0.4);
      palms.forEach(function (p) {
        p.crown.rotation.z = reducedMotion ? 0 : Math.sin(t * 0.9 + p.phase) *
          (0.045 + windGust * 0.06);
        p.crown.rotation.x = reducedMotion ? 0 : Math.cos(t * 0.7 + p.phase) * 0.03;
      });
      flags.forEach(function (f) {
        f.mesh.rotation.y = reducedMotion ? 0 : Math.sin(t * (2.6 + windGust * 2.4) + f.phase) *
          (0.38 + windGust * 0.3);
        f.mesh.rotation.z = reducedMotion ? 0 : Math.sin(t * 3.4 + f.phase) *
          (0.07 + windGust * 0.08);
        f.mesh.position.y = f.baseY + (reducedMotion ? 0 : Math.sin(t * 2.2 + f.phase) * 0.06);
        f.mesh.scale.x = 1 + (reducedMotion ? 0 : Math.sin(t * 5 + f.phase) * 0.06 * (1 + windGust));
      });
      // Gentle shared lantern shimmer, no new lights or draw calls.
      var lanternWave = reducedMotion ? 1 : 1 + (dn.night || 0) *
        (0.045 * Math.sin(t * 2.1) + 0.025 * Math.sin(t * 4.3));
      if (shared.lampMat) shared.lampMat.emissiveIntensity = dn.lampGlow * lanternWave;
      if (shared.plazaLampMat) shared.plazaLampMat.emissiveIntensity = dn.lampGlow * lanternWave;
      // tent canvas breathing in the wind (chunk-level, cheap)
      if (!reducedMotion) {
        var wave = 1 + Math.sin(t * 2.1) * 0.006 * (1 + windGust * 1.6);
        cityChunks.forEach(function (c) {
          if (c.body.visible) c.body.scale.y = wave;
        });
        if (shared.reedsMesh)
          shared.reedsMesh.rotation.z = Math.sin(t * 1.4) * 0.012 *
            (1 + windGust);
      }
      // shooting stars at night
      shootingStars.forEach(function (st) {
        var cyc = (t + st.userData.phase) % 17;
        var on = dn.starOpacity > 0.35 && cyc < 0.9 && !reducedMotion;
        st.visible = on;
        if (on) {
          var kk = cyc / 0.9;
          st.position.set(-700 + kk * 900, 780 - kk * 260, -760);
          st.material.opacity = Math.sin(kk * Math.PI) * 0.95;
        }
      });
      // Bird flock crosses the village periodically (V formation,
      // ~16s crossing every ~55s), hidden between crossings.
      var flockCycle = t % 55, flockOn = flockCycle < 16 &&
        dn.daylight > 0.22 && !reducedMotion;
      birds.forEach(function (b, i) {
        b.visible = flockOn;
        if (!flockOn) return;
        var fx = -190 + (flockCycle / 16) * 380;
        var row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
        b.position.set(fx - row * 5.2,
          34 + Math.sin(t * 1.3 + i) * 1.4 + row * 0.7,
          -48 + (i === 0 ? 0 : side * row * 4.8));
        b.rotation.y = Math.PI / 2;
        var flap = Math.sin(t * 8 + b.userData.phase) * 0.6;
        b.userData.wl.rotation.z = flap; b.userData.wr.rotation.z = -flap;
      });
      clouds.forEach(function (c) {
        if (!reducedMotion)
          c.position.x += c.userData.sp * (0.03 + windGust * 0.05);
        if (c.position.x > 2100) c.position.x = -2100;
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
      // Centre label declutter (owner 06:08): small signs only
      // when zoomed in; mosque/monument/souq signs always stay.
      premiumSigns.forEach(function (it) {
        it.sprite.visible = cam.radius < 58; });
      (shared.milestoneSigns || []).forEach(function (sp) {
        sp.visible = cam.radius < 80; });
      if (streetSignGroup) streetSignGroup.visible = cam.radius < 95;
      if (shared.guestSign) shared.guestSign.visible = cam.radius < 95;
      if (shared.waitingSign) shared.waitingSign.visible = cam.radius < 120;
      venueSigns.forEach(function (vs) {
        if (vs.venue.id === "monument")
          vs.sign.visible = cam.radius < 85; });
      areaSigns.forEach(function (it) {
        var lim = it.area.core ? 72 : 135;
        it.sign.visible = cam.radius < lim;
        if (it.sign.visible) {
          var boost = Math.min(1.4, Math.max(0.5, cam.radius / 180));
          var base = it.area.core ? 8.5 : 10;
          var asp = it.sign.scale.x / Math.max(0.001, it.sign.scale.y);
          it.sign.scale.set(base * boost, base * boost / asp, 1);
        }
      });
      if (riverMat && !reducedMotion) {
        riverMat.opacity = 0.93 + Math.sin(now / 900) * 0.035;
        if (shared.waterTex) shared.waterTex.offset.y = -(now / 9000) % 1;
      }
      if (shared.riverReflMat)
        shared.riverReflMat.opacity = reducedMotion ? 0.4 :
          0.35 + Math.abs(Math.sin(now / 1400)) * 0.35 * dn.daylight;
      updateWalkers(now);
      updateVillageLife(t, lastLifeFrame ? Math.min(0.1, (now-lastLifeFrame)/1000) : 0);
      lastLifeFrame = now;
      updatePhase2(t);
      updateCityVisibility();
      updateHouseNumbers(now);
      // shadow camera follows the view target (depth everywhere,
      // not only in the walled centre)
      if (sunLight && shared.sunDir && cam.target) {
        var at = shared.shadowAt || { x: 0, z: 0 };
        if (Math.hypot(cam.target.x - at.x, cam.target.z - at.z) > 26) {
          sunLight.position.set(cam.target.x + shared.sunDir.x,
            shared.sunDir.y, cam.target.z + shared.sunDir.z);
          sunLight.target.position.set(cam.target.x, 0, cam.target.z);
          sunLight.target.updateMatrixWorld();
          shared.shadowAt = { x: cam.target.x, z: cam.target.z };
          renderer.shadowMap.needsUpdate = true;
        }
      }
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
      var quarterHit = null;
      if (quarterHitMeshes.length) {
        var qh = raycaster.intersectObjects(quarterHitMeshes);
        if (qh.length && qh[0].object.userData.quarter)
          quarterHit = { quarter: qh[0].object.userData.quarter,
            dist: qh[0].distance };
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
      if (quarterHit && (!best || quarterHit.dist < best.dist)) best = quarterHit;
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
            var nearH = nearestWaitingHouse(wx, wy, 520);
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
              goalRadius = Math.min(1040, Math.max(9,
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
          if (hit && hit.quarter && opts.onQuarterTap) opts.onQuarterTap(hit.quarter);
          else if (hit && hit.venue && opts.onVenueTap) opts.onVenueTap(hit.venue);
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
        goalRadius = Math.min(1040, Math.max(9,
          goalRadius * (e.deltaY < 0 ? 0.88 : 1.14)));
        clampCam();
      }, { passive: false });
    }
    function init(THREE_) {
      THREE = THREE_;
      if (Math.min(window.screen.width || 9999, window.screen.height || 9999) < 820 &&
          (navigator.hardwareConcurrency || 4) <= 4) qualityTier = 1;
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      renderer.shadowMap.enabled = !/[?&]noshadow=1/.test(location.search);
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate = false; // static scene: refresh on sync/light change
      renderer.shadowMap.needsUpdate = true;
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = dn.exposure;
      renderer.domElement.setAttribute("aria-label", opts.ariaLabel());
      container.appendChild(renderer.domElement);
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(42, 1.4, 1.5, 6500);
      cam.target = new THREE.Vector3(0, 0.8, 0);
      cam.radius = goalRadius = fitRadius();
      cam.theta = START_THETA; cam.phi = phiForRadius(cam.radius);
      raycaster = new THREE.Raycaster();
      pointerV = new THREE.Vector2();
      shared.boxGeo = new THREE.BoxGeometry(1, 1, 1);
      shared.domeGeo = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      shared.poleGeo = new THREE.CylinderGeometry(0.07, 0.09, 3.0, 8);
      shared.flagGeo = new THREE.PlaneGeometry(1.68, 1.2, 6, 1);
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
        palmLeaf: mat(0x2e6b2e),
        palmLeafLight: mat(0x3f8a35)
      };
      shared.mats.mudTex = mudTexture(THREE);
      shared.mats.mud = shared.mats.mudTex
        ? new THREE.MeshStandardMaterial({ map: shared.mats.mudTex, roughness: 1 })
        : mat(0xe9d3a3);
      shared.mats.woodDoor = mat(0x5e3a1e, { side: THREE.DoubleSide });
      ring = new THREE.Mesh(new THREE.RingGeometry(3.1, 3.7, 40),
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
          });
          buildAreaSigns();
          if (shared.mosqueSign) {
            var mp = shared.mosqueSign.position.clone();
            scene.remove(shared.mosqueSign);
            shared.mosqueSign = makeSign("" + opts.mosqueLabel(),
              { bg: "rgba(46,31,14,0.94)", fg: "#f0b35e", border: "rgba(217,168,92,0.9)" }, 8.4);
            if (shared.mosqueSign) { shared.mosqueSign.position.copy(mp); scene.add(shared.mosqueSign); }
          }
          rebuildPremiumSigns();
          buildStreetSigns();
          quarterSigns.forEach(function (qs) {
            var pos = qs.sign.position.clone();
            scene.remove(qs.sign);
            var label = opts.quarterLabel ? opts.quarterLabel(qs.quarter)
              : qs.quarter.icon + " " +
                (lang === "en" ? qs.quarter.en : qs.quarter.ar);
            qs.sign = makeSign(label,
              { bg: "rgba(23,42,36,0.95)", fg: "#F2D492",
                border: "rgba(217,168,92,0.95)" }, 14);
            if (qs.sign) { qs.sign.position.copy(pos); scene.add(qs.sign); }
          });
          venueSigns.forEach(function (vs) {
            var pos2 = vs.sign.position.clone();
            var wdt = vs.venue.id === "monument" ? 9 : 12;
            scene.remove(vs.sign);
            var lbl = vs.venue.id === "monument"
              ? (opts.monumentGameLabel ? opts.monumentGameLabel() : "")
              : (opts.venueLabel ? opts.venueLabel(vs.venue) : "");
            vs.sign = makeSign(lbl,
              { bg: "rgba(46,31,14,0.94)", fg: "#f0b35e",
                border: "rgba(217,168,92,0.95)" }, wdt);
            if (vs.sign) { vs.sign.position.copy(pos2); scene.add(vs.sign); }
          });
          labelCache = {}; // House-of-Noor label text changes with language
        }
        buildHouses();
        if (renderer) renderer.shadowMap.needsUpdate = true;
        updateMonument(!!langChanged);
        updateBattleBanner();
      },
      flyToWorld: function (x, y, scale2d) {
        if (!ready) return;
        var p = to3D({ x: x, y: y });
        var radius = scale2d >= 1.4 ? 48 : scale2d >= 1.0 ? 40
          : scale2d >= 0.8 ? 72 : scale2d >= 0.45 ? 110
          : scale2d >= 0.3 ? 132 : scale2d >= 0.18 ? 175 : fitRadius();
        flyTo(new THREE.Vector3(p.x, 1.8, p.z), radius, scale2d >= 1.0 ? 1.02 : 0.92);
      },
      setDayNight: function (next) { applyDayNight(next); },
      getDayNight: function () { return dn; },
      setTour: function (on) { return setTour(on); },
      isTouring: function () { return touring; },
      zoomBy: function (factor) {
        if (!ready) return;
        fly = null; if (touring) setTour(false);
        lastInteract = performance.now();
        goalRadius = Math.min(1040, Math.max(9, goalRadius / factor));
        clampCam();
      },
      start: start, stop: stop, resize: resize,
      cityStats: function () {
        var L = cityLayout();
        return { waiting: L.count, gardens: L.gardens.length,
          chunks: cityChunks.length, walkers: walkers.length,
          visibleChunks: cityChunks.filter(function (c) {
            return c.body.visible; }).length,
          radius: cam.radius, qualityTier: qualityTier,
          river: shared.riverCounts || null,
          phase2: shared.phase2Counts || null };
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
    quarters: QUARTERS,
    quarterAt: quarterAt,
    WALL: WALL,
    insideWall: insideWall,
    NAMED_DISTRICTS: NAMED_DISTRICTS,
    namedPlotPos: namedPlotPos,
    namedPlotCells: namedPlotCells,
    SPECIAL_TENTS: SPECIAL_TENTS,
    FUTURE_PLOTS: FUTURE_PLOTS,
    inFuturePlot: inFuturePlot,
    areas: AREAS,
    areaAt: areaAt,
    cityLayout: cityLayout,
    riverX: riverX, riverY0: RIVER_Y0, riverY1: RIVER_Y1,
    waitingHouseByNumber: waitingHouseByNumber,
    nearestWaitingHouse: nearestWaitingHouse,
    makeWalkers: makeWalkers,
    stepWalkers: stepWalkers,
    CITY: CITY,
    to3D: to3D,
    dayNightAt: dayNightAt,
    stage10ForHouse: stage10ForHouse, STAGE10_DAYS: STAGE10_DAYS,
    STAGE10_AR: STAGE10_AR,
    _test: { hashStr: hashStr, makeLabelTexture: makeLabelTexture, webglOk: webglOk,
      dayNightAt: dayNightAt, mixHex: mixHex }
  };
})();
