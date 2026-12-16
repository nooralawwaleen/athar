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
    [6,    0.38, "#5a6cae", "#c97e5e", "#f0a35e", "#c98a5e", "#e8a878", "#7a4a30", 0.48, "#ffb066", 1.05, "#d98e5e", 0.16, 1.06, 1.55, 1.70],
    [7,    1.00, "#c9a86a", "#e8b96a", "#f0b35e", "#e8a856", "#ffe0b0", "#a85a20", 0.62, "#ffb84d", 1.85, "#e8b878", 0.22, 1.12, 0.55, 0.85],
    [12,   1.00, "#b8c4b8", "#e0bd78", "#f2c06a", "#eab060", "#fff0c0", "#a85a20", 0.66, "#ffc266", 1.95, "#e8b878", 0.24, 1.12, 0.45, 0.70],
    [17,   1.00, "#c9a86a", "#e8b96a", "#f0b35e", "#e8a856", "#ffe0b0", "#a85a20", 0.62, "#ffb84d", 1.80, "#e8b878", 0.22, 1.12, 0.60, 0.90],
    [18,   0.42, "#4a4a7e", "#c96a4e", "#f08a3e", "#b8704e", "#e89a6a", "#6e3f2c", 0.47, "#ff8a3d", 1.00, "#c97e5e", 0.15, 1.06, 1.65, 1.85],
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
      fogNear: 80 - (1 - daylight) * 26, fogFar: 185 - (1 - daylight) * 55,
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
      var cols = ["#eaa94e", "#d68c34", "#f0b45e", "#cf7f2a"];
      g.fillStyle = "#d98f36"; g.fillRect(0, 0, w, h);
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

  function create(opts) {
    var container = opts.container;
    var THREE = null, renderer = null, scene = null, camera = null;
    var ready = false, failed = false, disposed = false, raf = 0, running = false;
    var houses = [], selected = null, lang = opts.lang();
    var houseGroup = null, labelGroup = null, flagGroup = null, mosqueGroup = null;
    var premiumGroup = null, premiumHitMeshes = [], premiumSigns = [];
    var bodyMesh = null, labels = {}, labelCache = {}, flagTexCache = {};
    var ring = null, palms = [], birds = [], clouds = [], flags = [];
    // Adaptive quality tiers (demo): drop pixel ratio / shadow size
    // automatically if fps stays low, so the village never lags.
    var QUALITY_TIERS = [{ pr: 1.75, shadow: 2048 }, { pr: 1.35, shadow: 1024 }, { pr: 1, shadow: 1024 }];
    var qualityTier = 0, fpsFrames = 0, fpsTime = 0, lowFpsStreak = 0, lastFrameAt = 0;
    var cam = { target: null, radius: 44, phi: 0.92, theta: 0.55 };
    var dn = (opts.dayNight && opts.dayNight()) || dayNightAt(new Date(), "auto");
    var skyTex = null, hemiLight = null, sunLight = null, fillLight = null;
    var stars = null, moonMesh = null, sunMesh = null, nightLights = [];
    var fly = null, lastInteract = 0, lastLabelSort = 0;
    // Cinematic tour (demo): smooth 46s loop through village viewpoints;
    // any drag / wheel / zoom / fly-to stops it and notifies the UI.
    var touring = false, tourStart = 0, tourBlend = null;
    var TOUR_MS = 46000;
    var TOUR_KEYS = [ // target x,y,z, radius, phi, theta (theta keeps rising)
      [0, 0.8, 0, 52, 0.78, 0.55], [-11, 1.0, -6, 30, 1.04, 1.75],
      [7, 1.0, 7, 18, 1.14, 3.05], [0, 1.3, 0, 31, 0.64, 4.35],
      [13, 1.0, -10, 28, 1.00, 5.55], [0, 0.8, 0, 52, 0.78, 0.55 + Math.PI * 2]
    ];
    function setTour(on) {
      on = !!on && ready && !disposed;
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
      return aspect < 0.8 ? 60 : aspect < 1.15 ? 50 : 42;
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
      cam.radius = Math.min(72, Math.max(7, cam.radius));
      cam.phi = Math.min(1.32, Math.max(0.45, cam.phi));
      var d = Math.hypot(cam.target.x, cam.target.z);
      if (d > 27) { cam.target.x *= 27 / d; cam.target.z *= 27 / d; }
      cam.target.y = Math.min(6, Math.max(0, cam.target.y));
    }
    function flyTo(target, radius, phi) {
      if (!ready) return;
      if (touring) setTour(false);
      fly = {
        fromT: cam.target.clone(), toT: target.clone(),
        fromR: cam.radius, toR: radius || cam.radius,
        fromP: cam.phi, toP: phi || cam.phi,
        fromTh: cam.theta, start: performance.now(), dur: 1150
      };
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
      var sky = new THREE.Mesh(new THREE.SphereGeometry(220, 24, 14),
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
      sun.shadow.camera.left = -34; sun.shadow.camera.right = 34;
      sun.shadow.camera.top = 34; sun.shadow.camera.bottom = -34;
      sun.shadow.camera.far = 130; sun.shadow.bias = -0.0006;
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
      var outer = new THREE.Mesh(new THREE.CircleGeometry(210, 48), mat(0xcf7f2a));
      outer.rotation.x = -Math.PI / 2; outer.position.y = -0.06;
      outer.receiveShadow = true; scene.add(outer);
      var sandTex = sandTexture(THREE);
      // square village ground (grid layout, not a disc)
      var disc = new THREE.Mesh(new THREE.PlaneGeometry(63, 47),
        sandTex ? new THREE.MeshStandardMaterial({ map: sandTex, roughness: 1 })
                : mat(0xe09a3e));
      disc.rotation.x = -Math.PI / 2; disc.receiveShadow = true; scene.add(disc);
      [[0, -23.5, 63, 0.55], [0, 23.5, 63, 0.55],
       [-31.5, 0, 0.55, 47], [31.5, 0, 0.55, 47]].forEach(function (e) {
        var rim = new THREE.Mesh(shared.boxGeo, mat(0xb45f26));
        rim.scale.set(e[2], 0.3, e[3]); rim.position.set(e[0], 0.02, e[1]);
        rim.receiveShadow = true; scene.add(rim);
      });

      // dunes (flattened spheres) around the edge
      var duneGeo = new THREE.SphereGeometry(1, 18, 10);
      for (var i = 0; i < 26; i++) {
        var a = (i / 26) * Math.PI * 2 + hashStr("dune" + i) * 0.2;
        var rr = 36 + hashStr("duner" + i) * 26;
        var dune = new THREE.Mesh(duneGeo, mat(i % 2 ? 0xe09a3e : 0xcf7f2a));
        dune.scale.set(7 + hashStr("dunew" + i) * 9, 1.1 + hashStr("duneh" + i) * 1.5, 3.4);
        dune.position.set(Math.cos(a) * rr, -0.25, Math.sin(a) * rr);
        dune.rotation.y = -a; dune.receiveShadow = true; scene.add(dune);
      }
      // mountains ring (Madinah hills)
      var mtnGeo = new THREE.ConeGeometry(1, 1, 7);
      for (var mI = 0; mI < 30; mI++) {
        var ma = (mI / 30) * Math.PI * 2 + hashStr("mtn" + mI) * 0.14;
        var mr = 74 + hashStr("mtnr" + mI) * 34;
        var mh = 9 + hashStr("mtnh" + mI) * 13;
        var mtn = new THREE.Mesh(mtnGeo,
          mat([0xa85a2e, 0x8f4520, 0x74351a][mI % 3]));
        mtn.scale.set(11 + hashStr("mtnw" + mI) * 10, mh, 8 + hashStr("mtnd" + mI) * 6);
        mtn.position.set(Math.cos(ma) * mr, mh / 2 - 0.6, Math.sin(ma) * mr);
        mtn.rotation.y = hashStr("mtnrot" + mI) * Math.PI;
        scene.add(mtn);
      }
      // square district tints + tidy straight dirt streets:
      // main cross avenues and grid streets between house rows.
      var streetMat = new THREE.MeshStandardMaterial({
        color: 0xb97e3e, roughness: 1, transparent: true, opacity: 0.62,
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
      var plaza = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 6.2),
        new THREE.MeshStandardMaterial({ color: 0xd9c49a, roughness: 1,
          transparent: true, opacity: 0.82, depthWrite: false }));
      plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.028;
      plaza.receiveShadow = true; scene.add(plaza);
      // sahn-style diamond inlay + benches + lanterns around the plaza
      for (var dz = 0; dz < 3; dz++) {
        var dia = new THREE.Mesh(shared.boxGeo,
          mat(dz % 2 ? 0x177e70 : 0xd9a441, { emissive: 0x6b4a10, emissiveIntensity: 0.18 }));
        dia.scale.set(1.15, 0.05, 1.15); dia.rotation.y = Math.PI / 4;
        dia.position.set(0, 0.045, -1.9 + dz * 1.9); scene.add(dia);
      }
      [[-3.6, -2.5], [3.6, -2.5], [-3.6, 2.5], [3.6, 2.5]].forEach(function (bp) {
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
        cloud.position.set(-90 + hashStr("cloudx" + cI) * 180,
          30 + hashStr("cloudy" + cI) * 10, -90 + hashStr("cloudz" + cI) * 110);
        cloud.userData = { sp: 0.5 + hashStr("clouds" + cI) * 0.5 };
        scene.add(cloud); clouds.push(cloud);
      }
      // birds (simple V shapes circling)
      for (var bI = 0; bI < 5; bI++) {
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
      // district signs (always readable)
      opts.districts.forEach(function (d) {
        var p = to3D(d);
        var s = makeSign("" + opts.districtLabel(d.id),
          { bg: "rgba(23,79,74,0.94)", fg: "#F7EED8", border: "rgba(199,154,59,0.8)" }, 4.1);
        if (s) { s.position.set(p.x * 1.42, 5.6, p.z * 1.55); scene.add(s); }
        d._sign = s;
      });
    }
    function makeSign(text, style, width) {
      var made = makeLabelTexture(THREE, text, style);
      if (!made) return null;
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: made.tex, transparent: true, depthWrite: false }));
      sp.scale.set(width, width / made.aspect, 1);
      sp.renderOrder = 20;
      return sp;
    }
    function buildCelestial() {
      // stars on the upper dome
      var N = 750, pos = new Float32Array(N * 3);
      for (var i = 0; i < N; i++) {
        var a = hashStr("star-a" + i) * Math.PI * 2;
        var y = 0.14 + hashStr("star-y" + i) * 0.84;
        var r = Math.sqrt(Math.max(0, 1 - y * y)) * 198;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = y * 198;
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
        y: 14 + elevation * 105,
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
      if (renderer) renderer.toneMappingExposure = dn.exposure;
      if (shared.mats && shared.mats.warmWin)
        shared.mats.warmWin.emissiveIntensity = dn.windowGlow;
      if (shared.lampMat) shared.lampMat.emissiveIntensity = dn.lampGlow;
      if (shared.plazaLampMat) shared.plazaLampMat.emissiveIntensity = dn.lampGlow;
      if (shared.doorLampMat) shared.doorLampMat.emissiveIntensity = dn.lampGlow;
      nightLights.forEach(function (pl) { pl.intensity = dn.night * 1.15; });
      if (stars) stars.material.opacity = dn.starOpacity * 0.95;
      if (moonMesh) {
        var mp = celestialPos(dn.moonT, Math.max(0.1, dn.moonElevation), 185);
        moonMesh.position.set(mp.x, mp.y, mp.z);
        moonMesh.material.opacity = Math.min(1, dn.night + 0.25) *
          (dn.phase === "day" ? 0 : 1);
        moonMesh.visible = moonMesh.material.opacity > 0.02;
      }
      if (sunMesh) {
        var sp2 = celestialPos(dn.sunT, Math.max(0.02, dn.sunElevation), 190);
        sunMesh.position.set(sp2.x, sp2.y, sp2.z);
        sunMesh.material.color.set(dn.sunColor);
        sunMesh.material.opacity = dn.phase === "night" ? 0 : 0.55 + dn.daylight * 0.45;
        sunMesh.visible = sunMesh.material.opacity > 0.02;
      }
      birds.forEach(function (b) { b.visible = dn.daylight > 0.22; });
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
        cyl(0.018 * s, 0.018 * s, 0.75 * s, 6, shared.mats.brown, 0, 1.52 * s, 0, g);
        cyl(0.21 * s, 0.16 * s, 0.32 * s, 10, mat(0x8a5a2b), 0, 1.05 * s, 0, g);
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
        ? "" + opts.noorHouseLabel()
        : (house.founding ? "⭐ @" : "@") + house.username;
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
      var MUD = [0xf7ecd4, 0xf0dcb0, 0xf9efd6, 0xe9c07c, 0xf2e7d0, 0xe6d8ba];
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
        var w = big ? 2.6 : 1.78 + hashStr(house.username + "#w") * 0.34;
        var h = big ? 1.75 : 1.18 + hashStr(house.username + "#h") * 0.3;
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
          if (hashStr(house.username + "#upper") > 0.62) {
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
        // name label — always visible (user request), faded only when huge
        var isSel = selected && selected.username === house.username;
        var sp = labelSprite(house, isSel);
        if (sp) {
          sp.position.set(p.x, top + (isDome ? 1.75 : 1.3) +
            ((Number(house.plot_index) || 0) % 2) * 0.34, p.z);
          labelGroup.add(sp);
          labels[house.username] = sp;
        }
        // country flag on a pole above the roof
        if (house.country_code && opts.flagEmoji) {
          var emoji = opts.flagEmoji(house.country_code);
          if (emoji) {
            var poleH = 1.5;
            var pole = new THREE.Mesh(shared.poleGeo, shared.mats.brown);
            pole.position.set(p.x - w * 0.34, top + poleH / 2, p.z - d * 0.28);
            pole.castShadow = true; flagGroup.add(pole);
            var tex = flagTexCache[house.country_code];
            if (!tex) { tex = makeFlagTexture(THREE, emoji); flagTexCache[house.country_code] = tex; }
            if (tex) {
              var flag = new THREE.Mesh(shared.flagGeo,
                new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide,
                  roughness: 0.85, transparent: true }));
              flag.userData.ownMat = true;
              flag.position.set(p.x - w * 0.34 + 0.42, top + poleH - 0.34, p.z - d * 0.28);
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
       fountain, carpet, gate, trunk, canopy].forEach(function (m) {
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
          var boost = Math.min(1.55, Math.max(0.82, cam.radius / 34));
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
      } else if (now - lastInteract > 4500) {
        cam.theta += 0.00045 * 16.7; // slow idle auto-rotate
      }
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
      birds.forEach(function (b, i) {
        var a = t * 0.045 + b.userData.phase;
        b.position.set(Math.cos(a) * b.userData.r,
          b.userData.h + Math.sin(t * 0.8 + i) * 0.5, Math.sin(a) * b.userData.r);
        b.rotation.y = -a;
        var flap = Math.sin(t * 7 + b.userData.phase) * 0.55;
        b.userData.wl.rotation.z = flap; b.userData.wr.rotation.z = -flap;
      });
      clouds.forEach(function (c) {
        c.position.x += c.userData.sp * 0.016;
        if (c.position.x > 150) c.position.x = -150;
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
      var premiumHit = null;
      if (premiumHitMeshes.length) {
        var ph = raycaster.intersectObjects(premiumHitMeshes);
        if (ph.length && ph[0].object.userData.premiumPlot)
          premiumHit = { premium: ph[0].object.userData.premiumPlot, dist: ph[0].distance };
      }
      var best = houseHit;
      if (mosqueHit && (!best || mosqueHit.dist < best.dist)) best = mosqueHit;
      if (premiumHit && (!best || premiumHit.dist < best.dist)) best = premiumHit;
      return best;
    }
    function bindPointer() {
      var el = renderer.domElement;
      var pointers = {}, pinchDist = 0, downAt = 0, downPos = null, moved = 0, lastMid = null;
      el.style.touchAction = "none"; el.style.cursor = "grab";
      el.addEventListener("pointerdown", function (e) {
        el.setPointerCapture && e.pointerId != null && el.setPointerCapture(e.pointerId);
        pointers[e.pointerId] = { x: e.clientX, y: e.clientY, button: e.button };
        downAt = Date.now(); downPos = { x: e.clientX, y: e.clientY }; moved = 0;
        fly = null; if (touring) setTour(false);
        lastInteract = performance.now();
        var ids = Object.keys(pointers);
        if (ids.length === 2) {
          var a = pointers[ids[0]], b = pointers[ids[1]];
          pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
          lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        }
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
        pointers[e.pointerId] = { x: e.clientX, y: e.clientY, button: prev.button };
        moved += Math.abs(dx) + Math.abs(dy);
        lastInteract = performance.now();
        var ids = Object.keys(pointers);
        if (ids.length === 2) {
          var a = pointers[ids[0]], b = pointers[ids[1]];
          var dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (pinchDist > 0 && dist > 0) cam.radius *= pinchDist / dist;
          pinchDist = dist;
          var mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          if (lastMid) panBy(mid.x - lastMid.x, mid.y - lastMid.y);
          lastMid = mid;
        } else if (ids.length === 1) {
          if (prev.button === 2 || e.shiftKey) panBy(dx, dy);
          else {
            cam.theta -= dx * 0.0052;
            cam.phi -= dy * 0.0042;
          }
        }
        clampCam();
      });
      function panBy(dx, dy) {
        var scale = cam.radius / 620;
        var sin = Math.sin(cam.theta), cos = Math.cos(cam.theta);
        cam.target.x -= (dx * cos) * scale;
        cam.target.z += (dx * sin) * scale;
        cam.target.x -= (dy * sin) * scale * 0.7;
        cam.target.z -= (dy * cos) * scale * 0.7;
        clampCam();
      }
      function endPointer(e) {
        var wasTap = downPos && moved < 9 && Date.now() - downAt < 500 &&
          Object.keys(pointers).length === 1;
        delete pointers[e.pointerId]; pinchDist = 0; lastMid = null;
        el.style.cursor = "grab";
        lastInteract = performance.now();
        if (wasTap) {
          var hit = pick(e.clientX, e.clientY);
          if (hit && hit.premium && opts.onPremiumTap) opts.onPremiumTap(hit.premium);
          else if (hit && hit.mosque && opts.onMosqueTap) opts.onMosqueTap();
          else if (hit && hit.house) opts.onHouseTap(hit.house);
        }
        downPos = null;
      }
      el.addEventListener("pointerup", endPointer);
      el.addEventListener("pointercancel", endPointer);
      el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
      el.addEventListener("wheel", function (e) {
        e.preventDefault();
        fly = null; if (touring) setTour(false);
        lastInteract = performance.now();
        cam.radius *= e.deltaY < 0 ? 0.9 : 1.11;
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
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = dn.exposure;
      renderer.domElement.setAttribute("aria-label", opts.ariaLabel());
      container.appendChild(renderer.domElement);
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(42, 1.4, 0.1, 420);
      cam.target = new THREE.Vector3(0, 0.8, 0);
      cam.radius = fitRadius();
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
        palmLeaf: mat(0x556b2f)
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
          (newSelected ? newSelected.username : "") + "|" +
          (newHouses || []).map(function (h) {
            return h.username + ":" + (h.country_code || "") + ":" + (h.founding ? 1 : 0) +
              ":" + (h.style_tier || 0) + ":" + JSON.stringify(h.house_style || {});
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
            if (s) { s.position.set(p.x * 1.42, 5.6, p.z * 1.55); scene.add(s); d._sign = s; }
          });
          if (shared.mosqueSign) {
            var mp = shared.mosqueSign.position.clone();
            scene.remove(shared.mosqueSign);
            shared.mosqueSign = makeSign("" + opts.mosqueLabel(),
              { bg: "rgba(46,31,14,0.94)", fg: "#f0b35e", border: "rgba(217,168,92,0.9)" }, 4.2);
            if (shared.mosqueSign) { shared.mosqueSign.position.copy(mp); scene.add(shared.mosqueSign); }
          }
          rebuildPremiumSigns();
          labelCache = {}; // House-of-Noor label text changes with language
        }
        buildHouses();
      },
      flyToWorld: function (x, y, scale2d) {
        if (!ready) return;
        var p = to3D({ x: x, y: y });
        var radius = scale2d >= 1.0 ? 13.5 : scale2d >= 0.8 ? 24 : fitRadius();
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
        cam.radius /= factor; clampCam();
      },
      start: start, stop: stop, resize: resize,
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
    to3D: to3D,
    dayNightAt: dayNightAt,
    _test: { hashStr: hashStr, makeLabelTexture: makeLabelTexture, webglOk: webglOk,
      dayNightAt: dayNightAt, mixHex: mixHex }
  };
})();
