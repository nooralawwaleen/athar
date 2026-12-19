/* ATHAR review-stats.js — ميزتان في ملف واحد مستقل (عربي RTL):
   4) مراجعة الحفظ الذكية (تكرار متباعد SM-2-lite):
      يقرأ الآيات المحفوظة من hifz.js ‏(localStorage: athar-hifz-memorized
      بصيغة {"سورة:آية":"YYYY-MM-DD"}) ويجدول مراجعتها بفواصل
      1/3/7/14/30 يومًا ثم بمعامل السهولة، مع قائمة مستحقّات اليوم
      وجلسة مراجعة (نص مخفي ثم إظهار) وأزرار تقييم وسلسلة أيام.
      نص الآية لا يُكتب هنا: من ذاكرة quran.js ‏(athar-quran-surah-N)
      أو من AlQuran Cloud (quran-uthmani) عند الحاجة، مع إسناد في الواجهة.
   5) إحصائيات العبادة الأسبوعية/الشهرية:
      صلوات/ورد/صيام من متتبّع calendar-tools ‏(athar-ct-tracker-v1)،
      ورد القراءة من quran.js ‏(athar-quran-wird)، حفظ جديد من
      athar-hifz-days، مراجعات من سجلّ هذه الوحدة، وأذكار من
      adhkar-plus ‏(athar-adhkar-plus-v1 — يحتفظ باليوم الحالي فقط،
      لذا تلتقط هذه الوحدة لقطة يومية في athar-rs-adhkar-log-v1
      ويبدأ تاريخ الأذكار من أول يوم تُفتح فيه الصفحة).
      رسوم أعمدة CSS/SVG خالصة، مقارنة بالأسبوع الماضي، ملخّص شهر،
      وبطاقة ملخّص قابلة للمشاركة مرسومة على canvas.
   التكامل: سطر واحد في index.html بعد calendar-tools.js:
     <script src="review-stats.js"></script>
   يضيف بلاطة «مراجعة الحفظ» في #learn .hub-tiles وبلاطة
   «إحصائيات العبادة» في #worship .hub-tiles، وصفحتين
   data-page="review" ‏(#/review) وdata-page="stats" ‏(#/stats).
   كل البيانات محلية على الجهاز فقط. */
(function () {
  'use strict';
  if (window.__atharReviewStats) return;
  window.__atharReviewStats = true;

  var API = 'https://api.alquran.cloud/v1';
  var EDITION = 'quran-uthmani';
  var K = {
    mem: 'athar-hifz-memorized',      /* hifz.js: {"s:a":"YYYY-MM-DD"} */
    hifzDays: 'athar-hifz-days',      /* hifz.js: {date:عدد آيات جديدة} */
    tracker: 'athar-ct-tracker-v1',   /* calendar-tools: {date:{p:[5],wird,fast}} */
    wird: 'athar-quran-wird',         /* quran.js: {type,goal,days:{date:{ayahs,pages,done}}} */
    adhkar: 'athar-adhkar-plus-v1',   /* adhkar-plus: {day,counts,misbaha} اليوم فقط */
    surahs: 'athar-quran-surahs',     /* quran.js: قائمة السور المخزّنة */
    surah: function (n) { return 'athar-quran-surah-' + n; },
    srs: 'athar-rs-srs-v1',           /* هذه الوحدة: جدولة المراجعة */
    adhkarLog: 'athar-rs-adhkar-log-v1' /* هذه الوحدة: لقطات الأذكار اليومية */
  };
  var LADDER = [1, 3, 7, 14, 30];    /* فواصل المراجعة بالأيام */

  /* ---------- أدوات عامة ---------- */
  function lsGet(k, f) {
    try { var v = localStorage.getItem(k); return v == null ? f : JSON.parse(v); }
    catch (e) { return f; }
  }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey(off) {
    var d = new Date(); d.setDate(d.getDate() + (off || 0)); return keyOf(d);
  }
  function parseKey(k) {
    var p = String(k || '').split('-');
    return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1);
  }
  function addToKey(k, days) {
    var d = parseKey(k); d.setDate(d.getDate() + days); return keyOf(d);
  }
  function diffDays(a, b) { /* b - a بالأيام */
    return Math.round((parseKey(b) - parseKey(a)) / 86400000);
  }
  var WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var WD_S = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  function fmtDate(k) {
    var d = parseKey(k);
    return WD[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
  }
  function num(n) { return Number(n || 0).toLocaleString('ar-EG'); }

  /* ---------- أسماء السور (من ذاكرة quran.js أو الشبكة) ---------- */
  var surahMeta = null; /* [{number,name,numberOfAyahs}] */
  function loadSurahMeta() {
    if (surahMeta) return Promise.resolve(surahMeta);
    var cached = lsGet(K.surahs, null);
    if (Array.isArray(cached) && cached.length === 114) {
      surahMeta = cached; return Promise.resolve(surahMeta);
    }
    return fetch(API + '/surah').then(function (r) { return r.json(); })
      .then(function (b) {
        if (b && b.code === 200 && Array.isArray(b.data) && b.data.length === 114) {
          surahMeta = b.data; lsSet(K.surahs, b.data);
        }
        return surahMeta;
      }).catch(function () { return null; });
  }
  function surahName(n) {
    if (surahMeta && surahMeta[n - 1]) return surahMeta[n - 1].name;
    return 'سورة ' + n;
  }
  /* نص سورة كاملة: ذاكرة quran.js أولًا ثم AlQuran Cloud */
  var surahTextCache = {};
  function loadSurahText(n) {
    if (surahTextCache[n]) return Promise.resolve(surahTextCache[n]);
    var cached = lsGet(K.surah(n), null);
    if (cached && Array.isArray(cached.ayahs) && cached.ayahs.length) {
      surahTextCache[n] = cached; return Promise.resolve(cached);
    }
    return fetch(API + '/surah/' + n + '/' + EDITION)
      .then(function (r) { return r.json(); })
      .then(function (b) {
        if (!b || b.code !== 200 || !b.data || !Array.isArray(b.data.ayahs)) {
          throw new Error('bad surah');
        }
        surahTextCache[n] = b.data;
        lsSet(K.surah(n), b.data);
        return b.data;
      });
  }
  function ayahText(n, a) {
    return loadSurahText(n).then(function (data) {
      var ay = data.ayahs.filter(function (x) { return x.numberInSurah === a; })[0]
        || data.ayahs[a - 1];
      if (!ay) throw new Error('no ayah');
      return ay.text;
    });
  }

  /* ============================================================
     4) المراجعة المتباعدة (SM-2-lite)
     الحالة: {items:{"s:a":{step,interval,ef,reps,lapses,due,last}},
              log:{date:عدد مراجعات}}
     step = موضع في سلّم 1/3/7/14/30؛ بعد السلّم: interval × ef.
     ============================================================ */
  function loadSrs() {
    var s = lsGet(K.srs, null);
    if (!s || typeof s !== 'object') s = {};
    if (!s.items || typeof s.items !== 'object') s.items = {};
    if (!s.log || typeof s.log !== 'object') s.log = {};
    return s;
  }
  /* مزامنة مع آيات hifz.js المحفوظة: جديد يدخل الجدولة، ومحذوف يخرج */
  function syncSrs() {
    var mem = lsGet(K.mem, {}) || {};
    var srs = loadSrs(), changed = false, today = todayKey(0);
    Object.keys(mem).forEach(function (ref) {
      if (!/^\d+:\d+$/.test(ref)) return;
      if (!srs.items[ref]) {
        var memDate = /^\d{4}-\d{2}-\d{2}$/.test(mem[ref]) ? mem[ref] : today;
        var due = addToKey(memDate, LADDER[0]);
        if (due < today) due = today; /* محفوظة قديمًا ولم تُراجع: مستحقّة اليوم */
        srs.items[ref] = { step: 0, interval: LADDER[0], ef: 2.5,
          reps: 0, lapses: 0, due: due, last: null };
        changed = true;
      }
    });
    Object.keys(srs.items).forEach(function (ref) {
      if (!mem[ref]) { delete srs.items[ref]; changed = true; }
    });
    if (changed) lsSet(K.srs, srs);
    return srs;
  }
  function dueItems(srs, surahFilter) {
    var today = todayKey(0);
    return Object.keys(srs.items).filter(function (ref) {
      if (srs.items[ref].due > today) return false;
      if (surahFilter && +ref.split(':')[0] !== surahFilter) return false;
      return true;
    }).sort(function (a, b) {
      var da = srs.items[a].due, db = srs.items[b].due;
      if (da !== db) return da < db ? -1 : 1;
      var pa = a.split(':'), pb = b.split(':');
      return (+pa[0] - +pb[0]) || (+pa[1] - +pb[1]);
    });
  }
  /* حساب الفاصل التالي لكل تقييم دون حفظ (للعرض على الأزرار) */
  function nextInterval(item, grade) {
    /* grade: 0 نسيت، 1 صعب، 2 جيد، 3 ممتاز */
    if (grade === 0) return LADDER[0];
    if (grade === 1) return LADDER[Math.min(item.step, LADDER.length - 1)];
    if (grade === 2) {
      return item.step < LADDER.length - 1
        ? LADDER[item.step + 1]
        : Math.max(LADDER[LADDER.length - 1] + 1, Math.round(item.interval * item.ef));
    }
    return item.step < LADDER.length - 2
      ? LADDER[item.step + 2]
      : Math.max(LADDER[LADDER.length - 1] + 1,
          Math.round(item.interval * item.ef * 1.3));
  }
  function applyGrade(ref, grade) {
    var srs = loadSrs(), item = srs.items[ref];
    if (!item) return null;
    var interval = nextInterval(item, grade);
    if (grade === 0) {
      item.step = 0; item.reps = 0; item.lapses++;
      item.ef = Math.max(1.3, item.ef - 0.2);
    } else if (grade === 1) {
      item.reps++;
      item.ef = Math.max(1.3, item.ef - 0.15);
    } else if (grade === 2) {
      item.reps++;
      item.step = Math.min(item.step + 1, LADDER.length - 1);
    } else {
      item.reps++;
      item.step = Math.min(item.step + 2, LADDER.length - 1);
      item.ef = Math.min(2.8, item.ef + 0.1);
    }
    item.interval = interval;
    item.last = todayKey(0);
    item.due = addToKey(todayKey(0), interval);
    srs.log[todayKey(0)] = (srs.log[todayKey(0)] || 0) + 1;
    lsSet(K.srs, srs);
    return item;
  }
  function reviewStreak(srs) {
    var n = 0, off = srs.log[todayKey(0)] ? 0 : -1;
    while (srs.log[todayKey(off - n)] > 0) n++;
    return n;
  }

  /* ============================================================
     5) إحصائيات العبادة
     ============================================================ */
  /* لقطة أذكار اليوم (adhkar-plus يحتفظ باليوم الحالي فقط) */
  function adhkarTodayTotal() {
    var st = lsGet(K.adhkar, null);
    if (!st || st.day !== todayKey(0)) return 0;
    var total = 0;
    if (st.counts) Object.keys(st.counts).forEach(function (cat) {
      var c = st.counts[cat] || {};
      Object.keys(c).forEach(function (id) { total += +c[id] || 0; });
    });
    if (st.misbaha && st.misbaha.counts) {
      Object.keys(st.misbaha.counts).forEach(function (id) {
        total += +st.misbaha.counts[id] || 0;
      });
    }
    return total;
  }
  function snapshotAdhkar() {
    var log = lsGet(K.adhkarLog, {}) || {};
    var t = adhkarTodayTotal(), k = todayKey(0);
    if (t > (log[k] || 0)) { log[k] = t; lsSet(K.adhkarLog, log); }
    return log;
  }
  /* سلسلة يومية موحّدة لآخر N يومًا (الأقدم أولًا) */
  function daySeries(days) {
    var tracker = lsGet(K.tracker, {}) || {};
    var wird = lsGet(K.wird, {}) || {};
    var wirdDays = (wird && wird.days) || {};
    var wirdGoal = wird.goal >= 1 ? wird.goal : 10;
    var hifzDays = lsGet(K.hifzDays, {}) || {};
    var srs = loadSrs();
    var adhkarLog = snapshotAdhkar();
    var out = [];
    for (var i = days - 1; i >= 0; i--) {
      var k = todayKey(-i), d = parseKey(k);
      var tr = tracker[k] || {};
      var prayers = Array.isArray(tr.p) ? tr.p.filter(Boolean).length : 0;
      var wd = wirdDays[k] || {};
      var wirdAyahs = Array.isArray(wd.ayahs) ? wd.ayahs.length : 0;
      var wirdPages = Array.isArray(wd.pages) ? wd.pages.length : 0;
      var wirdCount = wird.type === 'pages' ? wirdPages : wirdAyahs;
      var wirdDone = !!tr.wird || wd.done === true || wirdCount >= wirdGoal;
      out.push({
        key: k, wd: WD_S[d.getDay()], dom: d.getDate(),
        prayers: prayers, wirdDone: wirdDone, wirdCount: wirdCount,
        adhkar: adhkarLog[k] || 0,
        hifzNew: hifzDays[k] || 0,
        reviews: srs.log[k] || 0,
        fast: !!tr.fast
      });
    }
    return out;
  }
  function sum(series, field) {
    return series.reduce(function (s, d) { return s + (d[field] || 0); }, 0);
  }
  function countTrue(series, field) {
    return series.filter(function (d) { return d[field]; }).length;
  }

  /* ---------- الأنماط (بادئة rs-) ---------- */
  var CSS = [
    '.rs-wrap{max-width:820px;margin:0 auto;direction:rtl;text-align:right}',
    '.rs-sub{opacity:.85;line-height:1.9;margin:6px 0 14px;text-align:center}',
    '.rs-card{background:rgba(6,95,70,.05);border:1px solid rgba(6,95,70,.22);border-radius:16px;padding:16px;margin:0 0 14px}',
    '.rs-card h3{margin:0 0 10px;color:#065f46;font-family:Amiri,serif;font-size:1.3rem}',
    '.rs-stats{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 14px}',
    '.rs-stat{flex:1;min-width:100px;text-align:center;background:linear-gradient(160deg,#FFFDF4,#F3E5C3);border:1px solid rgba(201,162,39,.5);border-radius:16px;padding:12px 6px}',
    '.rs-stat b{display:block;font-size:1.6rem;color:#052E2B;line-height:1.2}',
    '.rs-stat span{font-size:.85rem;opacity:.8}',
    '.rs-btn{background:#065f46;color:#fff;border:1px solid #c9a227;border-radius:999px;padding:11px 26px;font:inherit;font-weight:700;cursor:pointer;min-height:48px}',
    '.rs-btn:active{transform:scale(.98)}',
    '.rs-btn.rs-ghost{background:transparent;color:#065f46;border-color:rgba(6,95,70,.45)}',
    '.rs-btn[disabled]{opacity:.5;cursor:default}',
    '.rs-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:center;margin:10px 0}',
    '.rs-note{font-size:.88rem;opacity:.75;line-height:1.9}',
    '.rs-empty{text-align:center;padding:28px 14px;line-height:2}',
    '.rs-group{display:flex;align-items:center;gap:10px;padding:11px 6px;border-bottom:1px dashed rgba(6,95,70,.25)}',
    '.rs-group:last-child{border-bottom:0}',
    '.rs-group .rs-gname{flex:1;font-weight:700;color:#052E2B}',
    '.rs-group .rs-gmeta{font-size:.88rem;opacity:.8}',
    '.rs-badge{background:#065f46;color:#fff;border-radius:999px;padding:2px 12px;font-weight:700;font-size:.88rem;white-space:nowrap}',
    '.rs-badge.rs-late{background:#9b2226}',
    '.rs-mini{background:transparent;border:1.5px solid #065f46;color:#065f46;border-radius:999px;padding:6px 16px;font:inherit;font-weight:700;cursor:pointer;min-height:40px}',
    '.rs-bar{height:10px;border-radius:999px;background:rgba(6,95,70,.15);overflow:hidden;margin:6px 0 14px}',
    '.rs-bar>i{display:block;height:100%;background:linear-gradient(90deg,#065f46,#c9a227);border-radius:999px;transition:width .3s}',
    '.rs-ayah-card{text-align:center;padding:10px 4px 4px}',
    '.rs-ayah-ref{font-weight:800;color:#92600a;margin:0 0 6px}',
    '.rs-ayah-text{font-family:Amiri,serif;font-size:clamp(24px,6vw,32px);line-height:2.2;margin:8px 0;color:#052E2B;min-height:2.2em}',
    '.rs-ayah-text.rs-hidden{filter:blur(10px);opacity:.4;user-select:none}',
    '.rs-hint{font-family:Amiri,serif;font-size:1.25rem;color:#065f46;margin:4px 0}',
    '.rs-grades{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:14px}',
    '.rs-grade{border-radius:14px;border:1.5px solid;padding:10px 4px;font:inherit;font-weight:800;cursor:pointer;background:#FFFDF4;min-height:62px}',
    '.rs-grade small{display:block;font-weight:600;font-size:.78rem;opacity:.8;margin-top:2px}',
    '.rs-grade:active{transform:scale(.97)}',
    '.rs-g0{border-color:#b42828;color:#9b2226}',
    '.rs-g1{border-color:#c97b12;color:#92600a}',
    '.rs-g2{border-color:#047857;color:#065f46}',
    '.rs-g3{border-color:#065f46;background:#065f46;color:#fff}',
    '.rs-tabs{display:flex;gap:8px;justify-content:center;margin:0 0 14px}',
    '.rs-tab{border:1.5px solid #065f46;background:transparent;color:#065f46;border-radius:999px;padding:8px 24px;font:inherit;font-weight:800;cursor:pointer;min-height:44px}',
    '.rs-tab.rs-on{background:#065f46;color:#fff;border-color:#c9a227}',
    '.rs-chart{display:flex;align-items:flex-end;gap:6px;height:130px;padding:8px 2px 0;border-bottom:2px solid rgba(6,95,70,.3)}',
    '.rs-col{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;min-width:0}',
    '.rs-col .rs-val{font-size:.78rem;font-weight:700;color:#065f46;margin-bottom:3px}',
    '.rs-col .rs-fill{width:100%;max-width:38px;border-radius:7px 7px 0 0;background:linear-gradient(180deg,#c9a227,#065f46);min-height:3px}',
    '.rs-col.rs-today .rs-fill{background:linear-gradient(180deg,#e7c65a,#047857);outline:2px solid #c9a227}',
    '.rs-labels{display:flex;gap:6px;padding:5px 2px 0}',
    '.rs-labels span{flex:1;text-align:center;font-size:.75rem;opacity:.8;min-width:0}',
    '.rs-vs{display:flex;gap:10px;flex-wrap:wrap}',
    '.rs-vs-item{flex:1;min-width:140px;border:1px solid rgba(6,95,70,.22);border-radius:14px;padding:12px;background:rgba(255,253,244,.6)}',
    '.rs-vs-item strong{display:block;color:#052E2B;margin-bottom:4px}',
    '.rs-delta{font-weight:800}',
    '.rs-up{color:#047857}.rs-down{color:#b42828}.rs-flat{opacity:.7}',
    '.rs-share-img{display:block;width:100%;max-width:420px;margin:10px auto;border-radius:18px;border:1px solid rgba(201,162,39,.6);box-shadow:0 10px 30px rgba(5,46,43,.18)}',
    '.rs-link{color:#065f46;font-weight:700}',
    '@media(max-width:520px){.rs-grades{grid-template-columns:repeat(2,1fr)}}'
  ].join('\n');

  /* ---------- هيكل الصفحتين ---------- */
  var reviewPage, statsPage, reviewBody, statsBody;
  var session = null; /* {queue:[refs], idx, revealed, graded, again:[refs]} */
  var statsMode = 'week'; /* week | month */

  function buildPages() {
    var style = document.createElement('style');
    style.id = 'rs-style'; style.textContent = CSS;
    document.head.appendChild(style);

    reviewPage = document.createElement('section');
    reviewPage.className = 'section page';
    reviewPage.id = 'review';
    reviewPage.setAttribute('data-page', 'review');
    reviewPage.setAttribute('dir', 'rtl');
    reviewPage.innerHTML =
      '<div class="rs-wrap"><h2>🔁 مراجعة الحفظ</h2>' +
      '<p class="sub">مراجعة ذكية متباعدة: الآيات التي حفظتها تعود إليك ' +
      'في الوقت المناسب قبل أن تُنسى — بعد يوم، ثم 3، 7، 14، 30 يومًا.</p>' +
      '<div id="rsReviewBody"></div></div>';

    statsPage = document.createElement('section');
    statsPage.className = 'section page';
    statsPage.id = 'stats';
    statsPage.setAttribute('data-page', 'stats');
    statsPage.setAttribute('dir', 'rtl');
    statsPage.innerHTML =
      '<div class="rs-wrap"><h2>📊 إحصائيات العبادة</h2>' +
      '<p class="sub">صلواتك ووردك وأذكارك وحفظك وصيامك — من بياناتك ' +
      'المحفوظة على جهازك فقط.</p>' +
      '<div id="rsStatsBody"></div></div>';

    var main = document.querySelector('main') || document.body;
    main.appendChild(reviewPage);
    main.appendChild(statsPage);
    reviewBody = reviewPage.querySelector('#rsReviewBody');
    statsBody = statsPage.querySelector('#rsStatsBody');
  }

  function addTiles() {
    var learn = document.querySelector('#learn .hub-tiles');
    if (learn && !learn.querySelector('[data-rs-tile="review"]')) {
      var a = document.createElement('a');
      a.className = 'home-tile'; a.href = '#/review';
      a.setAttribute('data-rs-tile', 'review');
      a.innerHTML = '<span class="home-tile-ic">🔁</span>' +
        '<strong>مراجعة الحفظ</strong>' +
        '<small id="rsReviewTileSub">تكرار متباعد ذكي لآياتك المحفوظة</small>';
      learn.appendChild(a);
    }
    var worship = document.querySelector('#worship .hub-tiles');
    if (worship && !worship.querySelector('[data-rs-tile="stats"]')) {
      var b = document.createElement('a');
      b.className = 'home-tile'; b.href = '#/stats';
      b.setAttribute('data-rs-tile', 'stats');
      b.innerHTML = '<span class="home-tile-ic">📊</span>' +
        '<strong>إحصائيات العبادة</strong>' +
        '<small>أسبوعك وشهرك في الصلاة والورد والحفظ</small>';
      worship.appendChild(b);
    }
    refreshTileBadge();
  }
  function refreshTileBadge() {
    var el = document.getElementById('rsReviewTileSub');
    if (!el) return;
    var due = dueItems(syncSrs()).length;
    el.textContent = due > 0
      ? 'عندك ' + num(due) + ' آية مستحقّة للمراجعة اليوم'
      : 'تكرار متباعد ذكي لآياتك المحفوظة';
  }

  /* ============================================================
     واجهة المراجعة
     ============================================================ */
  function renderReview() {
    if (session) { renderSession(); return; }
    var srs = syncSrs();
    var total = Object.keys(srs.items).length;
    var due = dueItems(srs);
    var streak = reviewStreak(srs);
    var reviewedToday = srs.log[todayKey(0)] || 0;

    var html = '<div class="rs-stats">' +
      '<div class="rs-stat"><b>' + num(due.length) + '</b><span>مستحقّة اليوم</span></div>' +
      '<div class="rs-stat"><b>' + num(total) + '</b><span>آية في الجدولة</span></div>' +
      '<div class="rs-stat"><b>🔥 ' + num(streak) + '</b><span>يوم مراجعة متتالٍ</span></div>' +
      '<div class="rs-stat"><b>' + num(reviewedToday) + '</b><span>راجعتَ اليوم</span></div>' +
      '</div>';

    if (!total) {
      html += '<div class="rs-card rs-empty">' +
        '<p>لا آيات محفوظة بعد في جدولتك.</p>' +
        '<p class="rs-note">افتح المصحف، وعلّم الآيات التي حفظتها بزر «حفظتها»، ' +
        'وستظهر هنا تلقائيًا لمراجعتها في وقتها.</p>' +
        '<div class="rs-row"><a class="rs-btn" href="#/quran" ' +
        'style="text-decoration:none;display:inline-block">📖 افتح المصحف واحفظ</a></div></div>';
      reviewBody.innerHTML = html;
      return;
    }

    if (due.length) {
      /* تجميع المستحقّات حسب السورة */
      var groups = {};
      due.forEach(function (ref) {
        var s = +ref.split(':')[0];
        if (!groups[s]) groups[s] = { count: 0, late: 0 };
        groups[s].count++;
        if (srs.items[ref].due < todayKey(0)) groups[s].late++;
      });
      html += '<div class="rs-card"><h3>مستحقّات اليوم</h3>';
      Object.keys(groups).sort(function (a, b) { return a - b; }).forEach(function (s) {
        var g = groups[s];
        html += '<div class="rs-group">' +
          '<span class="rs-gname">' + esc(surahName(+s)) + '</span>' +
          (g.late ? '<span class="rs-badge rs-late">' + num(g.late) + ' متأخّرة</span>' : '') +
          '<span class="rs-badge">' + num(g.count) + ' آية</span>' +
          '<button type="button" class="rs-mini" data-rs-start="' + s + '">راجعها</button>' +
          '</div>';
      });
      html += '<div class="rs-row"><button type="button" class="rs-btn" ' +
        'data-rs-start="all">▶ ابدأ مراجعة الكل (' + num(due.length) + ' آية)</button></div>' +
        '<p class="rs-note">في الجلسة يظهر مرجع الآية ونصّها مخفيًا: سمّعها من حفظك، ' +
        'ثم أظهر النص وقيّم نفسك بصدق — التقييم يضبط موعد المراجعة القادمة.</p></div>';
    } else {
      var nextDue = Object.keys(srs.items).map(function (r) {
        return srs.items[r].due;
      }).sort()[0];
      html += '<div class="rs-card rs-empty">' +
        '<p>✅ لا شيء مستحقًّا اليوم — أحسنت، حفظك في أمان.</p>' +
        (nextDue ? '<p class="rs-note">أقرب مراجعة قادمة: <b>' +
          esc(fmtDate(nextDue)) + '</b> (بعد ' +
          num(diffDays(todayKey(0), nextDue)) + ' يوم).</p>' : '') +
        '</div>';
    }

    /* القادم في 7 أيام */
    var upcoming = [];
    for (var i = 1; i <= 7; i++) {
      var k = todayKey(i);
      var c = Object.keys(srs.items).filter(function (r) {
        return srs.items[r].due === k;
      }).length;
      upcoming.push({ key: k, count: c });
    }
    var maxUp = Math.max.apply(null, upcoming.map(function (u) { return u.count; }).concat([1]));
    html += '<div class="rs-card"><h3>القادم في أسبوع</h3><div class="rs-chart">' +
      upcoming.map(function (u) {
        return '<div class="rs-col"><span class="rs-val">' +
          (u.count ? num(u.count) : '') + '</span>' +
          '<div class="rs-fill" style="height:' +
          Math.max(3, Math.round(u.count / maxUp * 100)) + '%"></div></div>';
      }).join('') + '</div><div class="rs-labels">' +
      upcoming.map(function (u) {
        return '<span>' + WD_S[parseKey(u.key).getDay()] + '<br>' +
          parseKey(u.key).getDate() + '</span>';
      }).join('') + '</div>' +
      '<p class="rs-note" style="margin-top:10px">الفواصل: يوم ← 3 ← 7 ← 14 ← 30 يومًا، ' +
      'ثم تتّسع بحسب قوّة حفظك. «نسيت» تعيد الآية إلى البداية، و«ممتاز» تقدّمها خطوتين. ' +
      'نص الآيات من AlQuran Cloud (quran-uthmani).</p>' +
      '<div class="rs-row"><a class="rs-link" href="#/stats">📊 إحصائيات عبادتك ←</a></div></div>';

    reviewBody.innerHTML = html;
    reviewBody.querySelectorAll('[data-rs-start]').forEach(function (btn) {
      btn.onclick = function () {
        var v = btn.getAttribute('data-rs-start');
        startSession(v === 'all' ? null : +v);
      };
    });
  }

  function startSession(surahFilter) {
    var srs = syncSrs();
    var queue = dueItems(srs, surahFilter);
    if (!queue.length) { renderReview(); return; }
    session = { queue: queue, idx: 0, revealed: false, hint: false,
      graded: 0, again: [], round: 0, filter: surahFilter };
    renderSession();
  }

  function renderSession() {
    if (!session) { renderReview(); return; }
    if (session.idx >= session.queue.length) {
      /* إعادة ما نُسي مرة واحدة في نهاية الجلسة */
      if (session.again.length) {
        session.queue = session.again; session.again = []; session.round++;
        session.idx = 0; session.revealed = false; session.hint = false;
      } else {
        var done = session.graded;
        session = null;
        var srs = syncSrs();
        reviewBody.innerHTML = '<div class="rs-card rs-empty">' +
          '<p style="font-size:1.3rem">🌙 أتممتَ جلسة المراجعة</p>' +
          '<p>راجعتَ <b>' + num(done) + '</b> آية في هذه الجلسة' +
          (reviewStreak(srs) > 1
            ? ' — وسلسلتك الآن 🔥 ' + num(reviewStreak(srs)) + ' أيام متتالية' : '') +
          '.</p><p class="rs-note">تقبّل الله. الآيات القادمة ستظهر هنا في موعدها.</p>' +
          '<div class="rs-row"><button type="button" class="rs-btn" id="rsBackBtn">' +
          'عودة لقائمة المراجعة</button></div></div>';
        document.getElementById('rsBackBtn').onclick = renderReview;
        refreshTileBadge();
        return;
      }
    }
    var ref = session.queue[session.idx];
    var parts = ref.split(':'), s = +parts[0], a = +parts[1];
    var item = loadSrs().items[ref] || { step: 0, interval: 1, ef: 2.5 };
    var pct = Math.round(session.idx / session.queue.length * 100);

    reviewBody.innerHTML =
      '<div class="rs-row" style="justify-content:space-between">' +
      '<strong>آية ' + num(session.idx + 1) + ' من ' + num(session.queue.length) + '</strong>' +
      '<button type="button" class="rs-mini" id="rsQuitBtn">إنهاء الجلسة</button></div>' +
      '<div class="rs-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="rs-card rs-ayah-card">' +
      '<p class="rs-ayah-ref">' + esc(surahName(s)) + ' — الآية ' + num(a) + '</p>' +
      '<p class="rs-note">سمّع الآية من حفظك أولًا، ثم أظهر النص للتحقّق.</p>' +
      '<p class="rs-ayah-text rs-hidden" id="rsAyahText">…</p>' +
      '<p class="rs-hint" id="rsHint" hidden></p>' +
      '<div class="rs-row" id="rsRevealRow">' +
      '<button type="button" class="rs-btn rs-ghost" id="rsHintBtn">💡 أول كلماتها</button>' +
      '<button type="button" class="rs-btn" id="rsRevealBtn">👁 أظهر النص</button></div>' +
      '<div id="rsGradeBox" hidden>' +
      '<p class="rs-note">كيف كان تسميعك؟</p><div class="rs-grades">' +
      gradeBtn(0, 'نسيت', item) + gradeBtn(1, 'صعب', item) +
      gradeBtn(2, 'جيد', item) + gradeBtn(3, 'ممتاز', item) +
      '</div></div></div>' +
      '<p class="rs-note" style="text-align:center">نص الآية: AlQuran Cloud (quran-uthmani)</p>';

    document.getElementById('rsQuitBtn').onclick = function () {
      session = null; renderReview(); refreshTileBadge();
    };

    var textEl = document.getElementById('rsAyahText');
    var loadedText = null, loadErr = false;
    ayahText(s, a).then(function (text) {
      loadedText = text;
      textEl.textContent = text;
    }).catch(function () {
      loadErr = true;
      textEl.textContent = 'تعذّر جلب نص الآية (تحقّق من الاتصال) — ' +
        'راجعها من المصحف ثم قيّم نفسك.';
      textEl.classList.remove('rs-hidden');
    });

    document.getElementById('rsHintBtn').onclick = function () {
      var hintEl = document.getElementById('rsHint');
      if (loadedText) {
        hintEl.textContent = 'تبدأ بـ: «' +
          loadedText.split(/\s+/).slice(0, 3).join(' ') + '…»';
      } else {
        hintEl.textContent = loadErr ? 'لا تلميح دون اتصال.' : 'جارٍ جلب النص…';
      }
      hintEl.hidden = false;
    };
    document.getElementById('rsRevealBtn').onclick = function () {
      session.revealed = true;
      textEl.classList.remove('rs-hidden');
      document.getElementById('rsRevealRow').hidden = true;
      document.getElementById('rsGradeBox').hidden = false;
    };
    reviewBody.querySelectorAll('[data-rs-grade]').forEach(function (btn) {
      btn.onclick = function () {
        var grade = +btn.getAttribute('data-rs-grade');
        applyGrade(ref, grade);
        session.graded++;
        if (grade === 0 && session.round === 0) {
          session.again.push(ref); /* تُعاد مرة في نهاية الجلسة */
        }
        session.idx++;
        session.revealed = false; session.hint = false;
        renderSession();
        refreshTileBadge();
      };
    });
  }
  function gradeBtn(grade, label, item) {
    var iv = nextInterval(item, grade);
    var when = iv === 1 ? 'غدًا' : 'بعد ' + num(iv) + ' يوم';
    return '<button type="button" class="rs-grade rs-g' + grade +
      '" data-rs-grade="' + grade + '">' + label +
      '<small>' + when + '</small></button>';
  }

  /* ============================================================
     واجهة الإحصائيات
     ============================================================ */
  var METRICS = [
    { field: 'prayers', label: 'الصلوات', icon: '🕌', max: 5, unit: 'صلاة' },
    { field: 'wirdCount', label: 'الورد (آيات/صفحات مقروءة)', icon: '📖', max: null, unit: '' },
    { field: 'adhkar', label: 'الأذكار', icon: '📿', max: null, unit: 'ذكر' },
    { field: 'hifzNew', label: 'حفظ جديد', icon: '✨', max: null, unit: 'آية' },
    { field: 'reviews', label: 'مراجعات الحفظ', icon: '🔁', max: null, unit: 'آية' }
  ];
  function barChart(series, metric) {
    var max = metric.max || Math.max.apply(null,
      series.map(function (d) { return d[metric.field]; }).concat([1]));
    var today = todayKey(0);
    return '<div class="rs-chart">' + series.map(function (d) {
      var v = d[metric.field];
      return '<div class="rs-col' + (d.key === today ? ' rs-today' : '') + '">' +
        '<span class="rs-val">' + (v ? num(v) : '') + '</span>' +
        '<div class="rs-fill" style="height:' +
        Math.max(3, Math.round(v / max * 100)) + '%"></div></div>';
    }).join('') + '</div><div class="rs-labels">' + series.map(function (d) {
      return '<span>' + d.wd + '<br>' + d.dom + '</span>';
    }).join('') + '</div>';
  }
  /* رسم SVG لثلاثين يومًا (أعمدة رفيعة) */
  function svgChart(series, field, maxVal) {
    var w = 600, h = 120, bw = w / series.length;
    var max = maxVal || Math.max.apply(null,
      series.map(function (d) { return d[field]; }).concat([1]));
    var bars = series.map(function (d, i) {
      var bh = Math.max(2, Math.round(d[field] / max * (h - 8)));
      var today = d.key === todayKey(0);
      return '<rect x="' + (i * bw + 1).toFixed(1) + '" y="' + (h - bh) +
        '" width="' + (bw - 2).toFixed(1) + '" height="' + bh +
        '" rx="2" fill="' + (today ? '#c9a227' : '#065f46') + '"/>';
    }).join('');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" ' +
      'role="img" aria-label="رسم آخر ثلاثين يومًا" ' +
      'style="direction:ltr;display:block">' + bars + '</svg>';
  }
  function deltaHtml(now, before, unit) {
    if (now === before) return '<span class="rs-delta rs-flat">= كالأسبوع الماضي</span>';
    var diff = now - before;
    var cls = diff > 0 ? 'rs-up' : 'rs-down';
    var arrow = diff > 0 ? '▲' : '▼';
    return '<span class="rs-delta ' + cls + '">' + arrow + ' ' +
      num(Math.abs(diff)) + (unit ? ' ' + unit : '') +
      ' عن الأسبوع الماضي (' + num(before) + ')</span>';
  }

  function renderStats() {
    snapshotAdhkar();
    var week = daySeries(7), lastWeek = daySeries(14).slice(0, 7);
    var month = daySeries(30);
    var srs = syncSrs();

    var html = '<div class="rs-tabs">' +
      '<button type="button" class="rs-tab' + (statsMode === 'week' ? ' rs-on' : '') +
      '" data-rs-mode="week">الأسبوع</button>' +
      '<button type="button" class="rs-tab' + (statsMode === 'month' ? ' rs-on' : '') +
      '" data-rs-mode="month">الشهر</button></div>';

    if (statsMode === 'week') {
      html += '<div class="rs-stats">' +
        '<div class="rs-stat"><b>' + num(sum(week, 'prayers')) + '/٣٥</b><span>🕌 صلوات الأسبوع</span></div>' +
        '<div class="rs-stat"><b>' + num(countTrue(week, 'wirdDone')) + '/٧</b><span>📖 أيام الورد</span></div>' +
        '<div class="rs-stat"><b>' + num(sum(week, 'adhkar')) + '</b><span>📿 أذكار</span></div>' +
        '<div class="rs-stat"><b>' + num(countTrue(week, 'fast')) + '</b><span>🌙 أيام صيام</span></div>' +
        '</div>';

      METRICS.forEach(function (m) {
        html += '<div class="rs-card"><h3>' + m.icon + ' ' + m.label +
          ' — آخر 7 أيام</h3>' + barChart(week, m) + '</div>';
      });

      html += '<div class="rs-card"><h3>هذا الأسبوع مقابل الماضي</h3><div class="rs-vs">' +
        vsItem('🕌 الصلوات', sum(week, 'prayers'), sum(lastWeek, 'prayers'), 'صلاة') +
        vsItem('📖 أيام الورد', countTrue(week, 'wirdDone'), countTrue(lastWeek, 'wirdDone'), 'يوم') +
        vsItem('📿 الأذكار', sum(week, 'adhkar'), sum(lastWeek, 'adhkar'), 'ذكر') +
        vsItem('✨ حفظ جديد', sum(week, 'hifzNew'), sum(lastWeek, 'hifzNew'), 'آية') +
        vsItem('🔁 مراجعات', sum(week, 'reviews'), sum(lastWeek, 'reviews'), 'آية') +
        vsItem('🌙 أيام الصيام', countTrue(week, 'fast'), countTrue(lastWeek, 'fast'), 'يوم') +
        '</div></div>';
    } else {
      var prayersPct = Math.round(sum(month, 'prayers') / (30 * 5) * 100);
      html += '<div class="rs-stats">' +
        '<div class="rs-stat"><b>' + num(sum(month, 'prayers')) + '</b><span>🕌 صلاة في 30 يومًا (' + num(prayersPct) + '٪)</span></div>' +
        '<div class="rs-stat"><b>' + num(countTrue(month, 'wirdDone')) + '/٣٠</b><span>📖 أيام ورد مكتمل</span></div>' +
        '<div class="rs-stat"><b>' + num(sum(month, 'adhkar')) + '</b><span>📿 أذكار</span></div>' +
        '<div class="rs-stat"><b>' + num(countTrue(month, 'fast')) + '</b><span>🌙 أيام صيام</span></div>' +
        '<div class="rs-stat"><b>' + num(sum(month, 'hifzNew')) + '</b><span>✨ آيات حفظ جديدة</span></div>' +
        '<div class="rs-stat"><b>' + num(sum(month, 'reviews')) + '</b><span>🔁 مراجعات حفظ</span></div>' +
        '</div>' +
        '<div class="rs-card"><h3>🕌 الصلوات — آخر 30 يومًا</h3>' +
        svgChart(month, 'prayers', 5) +
        '<p class="rs-note">كل عمود يوم (حتى 5 صلوات)، والذهبي هو اليوم.</p></div>' +
        '<div class="rs-card"><h3>📿 الأذكار — آخر 30 يومًا</h3>' +
        svgChart(month, 'adhkar', null) + '</div>' +
        '<div class="rs-card"><h3>ملخّص الشهر</h3>' +
        '<p style="line-height:2;margin:0">في آخر 30 يومًا: صلّيتَ <b>' +
        num(sum(month, 'prayers')) + '</b> صلاة مسجّلة، وأتممتَ الورد في <b>' +
        num(countTrue(month, 'wirdDone')) + '</b> يومًا، وذكرتَ <b>' +
        num(sum(month, 'adhkar')) + '</b> مرة، وصمتَ <b>' +
        num(countTrue(month, 'fast')) + '</b> يومًا، وحفظتَ <b>' +
        num(sum(month, 'hifzNew')) + '</b> آية جديدة وراجعتَ <b>' +
        num(sum(month, 'reviews')) + '</b> آية. ' +
        'سلسلة مراجعة الحفظ الحالية: 🔥 ' + num(reviewStreak(srs)) + ' يوم.</p></div>';
    }

    html += '<div class="rs-card"><h3>🖼 بطاقة ملخّص الأسبوع</h3>' +
      '<p class="rs-note">بطاقة جاهزة للمشاركة تلخّص أسبوعك — تُرسم على جهازك، ' +
      'ولا تُرفع لأي مكان إلا إن شاركتها بنفسك.</p>' +
      '<div id="rsShareBox"></div>' +
      '<div class="rs-row">' +
      '<button type="button" class="rs-btn" id="rsMakeCard">اصنع البطاقة</button>' +
      '<button type="button" class="rs-btn rs-ghost" id="rsShareCard" hidden>مشاركة / تنزيل</button>' +
      '</div>' +
      '<p class="rs-note">مصادر البيانات: متتبّع العبادة اليومي (صلوات/ورد/صيام)، ' +
      'ورد المصحف، آيات الحفظ ومراجعاتها، والأذكار. صفحة الأذكار تحتفظ باليوم ' +
      'الحالي فقط، لذا يبدأ تاريخ الأذكار هنا من أول يوم تفتح فيه هذه الصفحة. ' +
      'إن بدت الأرقام ناقصة فغالبًا لأن التسجيل لم يكن مفعّلًا في تلك الأيام.</p>' +
      '<div class="rs-row"><a class="rs-link" href="#/review">🔁 مراجعة الحفظ ←</a></div></div>';

    statsBody.innerHTML = html;
    statsBody.querySelectorAll('[data-rs-mode]').forEach(function (btn) {
      btn.onclick = function () {
        statsMode = btn.getAttribute('data-rs-mode');
        renderStats();
      };
    });
    var cardCanvas = null;
    document.getElementById('rsMakeCard').onclick = function () {
      cardCanvas = drawShareCard(week);
      var box = document.getElementById('rsShareBox');
      box.innerHTML = '';
      var img = document.createElement('img');
      img.className = 'rs-share-img';
      img.alt = 'بطاقة ملخّص أسبوع العبادة';
      img.src = cardCanvas.toDataURL('image/png');
      box.appendChild(img);
      document.getElementById('rsShareCard').hidden = false;
    };
    document.getElementById('rsShareCard').onclick = function () {
      if (!cardCanvas) return;
      cardCanvas.toBlob(function (blob) {
        if (!blob) return;
        var file = null;
        try { file = new File([blob], 'athar-week.png', { type: 'image/png' }); }
        catch (e) { file = null; }
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: 'أسبوعي في أَثَر' })
            .catch(function () {});
        } else {
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'athar-week.png';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        }
      }, 'image/png');
    };
  }
  function vsItem(label, now, before, unit) {
    return '<div class="rs-vs-item"><strong>' + label + ': ' + num(now) +
      '</strong>' + deltaHtml(now, before, unit) + '</div>';
  }

  /* بطاقة مشاركة 1080×1350 على canvas */
  function drawShareCard(week) {
    var W = 1080, H = 1350;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0A4A3E');
    grad.addColorStop(1, '#052E2B');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e7c65a';
    ctx.font = 'bold 54px Amiri, serif';
    ctx.fillText('أَثَر', W / 2, 140);
    ctx.fillStyle = '#F7EED8';
    ctx.font = 'bold 64px Amiri, serif';
    ctx.fillText('أسبوعي في العبادة', W / 2, 240);
    ctx.font = '34px sans-serif';
    ctx.fillStyle = 'rgba(247,238,216,.75)';
    ctx.fillText(fmtDate(week[0].key) + ' — ' + fmtDate(week[6].key), W / 2, 300);

    var rows = [
      ['🕌', 'صلوات', sum(week, 'prayers') + ' / 35'],
      ['📖', 'أيام الورد', countTrue(week, 'wirdDone') + ' / 7'],
      ['📿', 'أذكار', String(sum(week, 'adhkar'))],
      ['✨', 'حفظ جديد', sum(week, 'hifzNew') + ' آية'],
      ['🔁', 'مراجعات حفظ', sum(week, 'reviews') + ' آية'],
      ['🌙', 'أيام صيام', String(countTrue(week, 'fast'))]
    ];
    var y = 420;
    rows.forEach(function (r) {
      ctx.fillStyle = 'rgba(255,253,244,.08)';
      roundRect(ctx, 110, y - 52, W - 220, 92, 24); ctx.fill();
      ctx.textAlign = 'right';
      ctx.fillStyle = '#F7EED8';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText(r[0] + ' ' + r[1], W - 160, y + 8);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#e7c65a';
      ctx.font = 'bold 48px sans-serif';
      ctx.fillText(r[2], 160, y + 10);
      y += 122;
    });

    /* أعمدة صلوات الأسبوع */
    var baseY = 1180, maxH = 130, bw = 92, gap = (W - 220 - bw * 7) / 6;
    week.forEach(function (d, i) {
      var x = W - 110 - bw - i * (bw + gap); /* RTL: الأقدم يمينًا */
      var bh = Math.max(8, d.prayers / 5 * maxH);
      ctx.fillStyle = d.key === todayKey(0) ? '#e7c65a' : '#2E7D5B';
      roundRect(ctx, x, baseY - bh, bw, bh, 10); ctx.fill();
      ctx.fillStyle = 'rgba(247,238,216,.85)';
      ctx.font = '30px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.wd, x + bw / 2, baseY + 42);
    });
    ctx.fillStyle = 'rgba(247,238,216,.6)';
    ctx.font = '30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('القليل الدائم خيرٌ من الكثير المنقطع', W / 2, H - 64);
    return cv;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ---------- التوجيه ---------- */
  function route() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('/')[0].split('?')[0];
    if (h !== 'review' && h !== 'stats') {
      reviewPage.classList.remove('active');
      statsPage.classList.remove('active');
      return;
    }
    document.querySelectorAll('[data-page]').forEach(function (p) {
      p.classList.toggle('active', p === (h === 'review' ? reviewPage : statsPage));
    });
    var link = h === 'review' ? 'learn' : 'worship';
    document.querySelectorAll('[data-page-link]').forEach(function (a) {
      var on = a.getAttribute('data-page-link') === link;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.title = (h === 'review' ? 'مراجعة الحفظ' : 'إحصائيات العبادة') + ' · أَثَر';
    loadSurahMeta().then(function () {
      /* إعادة رسم بأسماء السور، دون مقاطعة جلسة جارية */
      if (h === 'review' && !session) renderReview();
    });
    if (h === 'review') renderReview(); else renderStats();
    window.scrollTo(0, 0);
  }

  function init() {
    buildPages();
    addTiles();
    snapshotAdhkar();
    window.addEventListener('hashchange', function () {
      setTimeout(route, 0); /* بعد راوتر app.js */
    });
    setTimeout(route, 0);
    setTimeout(route, 350);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else init();
})();
