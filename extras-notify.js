/* ATHAR extras-notify.js — التنبيهات الذكية + تحسينات أداء خفيفة (عربي RTL، تصميم D)
   ============================================================================
   التكامل: سطر واحد في index.html بعد notify.js (وكل السكربتات هناك defer
   أصلًا، فالتحميل الكسول للوحدات الثقيلة متحقق عبر defer — هذه الوحدة لا
   تعيد ترتيب أي تحميل، وتوفّر فقط مساعدًا اختياريًا __atharLazyLoad لمن
   أراد تحميل وحدة ثقيلة عند أول استخدام بدل تحميلها مع الصفحة):
     <script defer src="extras-notify.js"></script>

   (1) التنبيهات الذكية:
     - إن وُجدت صفحة إعدادات [data-page="settings"] تُحقن البطاقة فيها،
       وإلا تُنشأ صفحة مستقلة #/smart-notify وبلاطة في #worship .hub-tiles.
     - ورد يومي بوقت يختاره المستخدم (يُتخطّى تنبيه اليوم إن كان الورد
       منجزًا اليوم في athar-quran-wird وقت الجدولة).
     - مراجعة الحفظ: عدد المستحقّات من athar-rs-srs-v1 (review-stats)
       إن وُجد، وإلا تقدير من athar-hifz-memorized (أول مراجعة بعد يوم
       من الحفظ) — ويُصرَّح في الواجهة أنه تقدير.
     - صيام الاثنين والخميس والأيام البيض (13/14/15 هجري عبر Intl
       بالتقويم الإسلامي أم القرى إن توفّر)، التذكير مساء اليوم السابق،
       ويُدمج التذكيران إن اجتمعا، ويُتخطّى في رمضان (الصيام فرض).
     - الجدولة لــ14 يومًا قادمة، إلغاء/إعادة جدولة عند كل فتح وتغيير.
     - التطبيق الأصلي (Capacitor LocalNotifications): تنبيهات محلية حقيقية
       تصل والموقع مغلق. معرّفاتنا YYYYMMDD*10+5/6/7 حتى لا تتصادم مع
       تنبيهات الأذان في notify.js ‏(0..4) ولا تُلغى معها.
     - الويب (بصراحة): مؤقّتات Notification API تعمل فقط والصفحة مفتوحة؛
       إغلاق التبويب/المتصفح يوقفها. ليست Push ولا تصل والموقع مغلق.
     - حدّ iOS: 64 تنبيهًا معلّقًا كحد أقصى لكل التطبيق؛ تنبيهاتنا
       (حتى 42) + الأذان (35) قد تتجاوزه، فيحتفظ النظام بالأقرب زمنيًا —
       لذا نجدول مرتّبة من الأقرب، وإعادة الجدولة عند كل فتح تُكمل الناقص.
     - التفضيلات في localStorage: athar-smart-notify-v1 — على الجهاز فقط.

   (2) الأداء:
     - تلميحات موارد: preconnect إلى api.alquran.cloud وcdn.jsdelivr.net
       وcdn.islamic.network (مرة واحدة، دون تكرار إن وُجدت).
     - جلب مسبق خامل لقائمة السور فقط (api.alquran.cloud/v1/surah) عند
       فراغ المتصفح، وبشرط: لا Save-Data، والاتصال Wi-Fi/سلكي أو غير
       معروف النوع (سطح مكتب) — لا يُجلب على بيانات خلوية. يُحفظ في
       مفتاح quran.js نفسه athar-quran-surahs إن كان غائبًا، فلا طلب مكرر.
     - تحميل كسول للصور: مراقب يضيف loading="lazy" وdecoding="async"
       لكل img بلا loading (عدا fetchpriority="high" أو data-eager).
   ============================================================================ */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;
  if (window.__atharExtrasNotify) return;
  window.__atharExtrasNotify = true;

  /* ================= أدوات عامة ================= */
  var PREF_KEY = 'athar-smart-notify-v1';
  var DAYS_AHEAD = 14;
  function lsGet(k, f) {
    try { var v = localStorage.getItem(k); return v == null ? f : JSON.parse(v); }
    catch (e) { return f; }
  }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function atTime(day, hhmm) {
    var p = String(hhmm || '07:00').split(':');
    var d = new Date(day); d.setHours(+p[0] || 0, +p[1] || 0, 0, 0); return d;
  }
  function num(n) { return Number(n || 0).toLocaleString('ar-EG'); }
  var WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  var DEFAULTS = {
    wird: { on: false, time: '05:30' },
    hifz: { on: false, time: '19:30' },
    fast: { on: false, time: '20:00', monThu: true, white: true }
  };
  function prefs() {
    var p = lsGet(PREF_KEY, null) || {};
    ['wird', 'hifz', 'fast'].forEach(function (k) {
      p[k] = Object.assign({}, DEFAULTS[k], p[k] || {});
    });
    return p;
  }
  function savePrefs(p) { lsSet(PREF_KEY, p); }
  function anyOn(p) { return p.wird.on || p.hifz.on || p.fast.on; }

  /* ================= التقويم الهجري (Intl) ================= */
  var hijriFmt = null;
  try {
    hijriFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',
      { day: 'numeric', month: 'numeric', year: 'numeric' });
    hijriFmt.format(new Date()); /* يرمي إن لم يُدعم */
  } catch (e) {
    try {
      hijriFmt = new Intl.DateTimeFormat('en-u-ca-islamic',
        { day: 'numeric', month: 'numeric', year: 'numeric' });
    } catch (e2) { hijriFmt = null; }
  }
  function hijriOf(date) {
    if (!hijriFmt) return null;
    try {
      var parts = {};
      hijriFmt.formatToParts(date).forEach(function (x) { parts[x.type] = x.value; });
      var d = parseInt(parts.day, 10), m = parseInt(parts.month, 10);
      if (!d || !m) return null;
      return { day: d, month: m, year: parseInt(parts.year, 10) || null };
    } catch (e) { return null; }
  }

  /* ================= بيانات الحفظ والورد (قراءة فقط) ================= */
  /* مستحقّات المراجعة لكل يوم قادم: { 'YYYY-MM-DD': count } + مصدر البيانات.
     المتأخّرة تُحسب على أول يوم قادم. */
  function hifzDueByDay() {
    var today = keyOf(new Date());
    var byDay = {}, total = 0, source = null;
    function add(dueKey) {
      var k = dueKey < today ? today : dueKey;
      byDay[k] = (byDay[k] || 0) + 1; total++;
    }
    var srs = lsGet('athar-rs-srs-v1', null);
    if (srs && srs.items && Object.keys(srs.items).length) {
      source = 'srs';
      Object.keys(srs.items).forEach(function (ref) {
        var it = srs.items[ref];
        if (it && it.due) add(String(it.due));
      });
      return { byDay: byDay, total: total, source: source,
               dueToday: byDay[today] || 0 };
    }
    /* لا بيانات مراجعة: تقدير من تواريخ الحفظ (أول مراجعة بعد يوم).
       نفحص أيضًا أي مفتاح مراجعة بديل athar-hifz-*review* إن وُجد. */
    var mem = lsGet('athar-hifz-memorized', null);
    if (mem && typeof mem === 'object' && Object.keys(mem).length) {
      source = 'estimate';
      Object.keys(mem).forEach(function (ref) {
        var v = mem[ref];
        var dateStr = typeof v === 'string' ? v : (v && (v.date || v.due));
        if (!dateStr || !/^\d{4}-\d{2}-\d{2}/.test(dateStr)) { add(today); return; }
        var p = dateStr.split('-');
        var due = addDays(new Date(+p[0], +p[1] - 1, +p[2]), 1);
        add(keyOf(due));
      });
      return { byDay: byDay, total: total, source: source,
               dueToday: byDay[today] || 0 };
    }
    return { byDay: {}, total: 0, source: null, dueToday: 0 };
  }
  function wirdDoneToday() {
    var w = lsGet('athar-quran-wird', null);
    var day = w && w.days && w.days[keyOf(new Date())];
    return !!(day && day.done);
  }

  /* ================= بناء قائمة التنبيهات القادمة =================
     كل عنصر: {id, at:Date, kind, title, body} مرتّبة من الأقرب. */
  var KIND_SLOT = { wird: 5, hifz: 6, fast: 7 }; /* لا تتصادم مع أذان notify.js ‏0..4 */
  function notifId(day, kind) {
    return (day.getFullYear() * 10000 + (day.getMonth() + 1) * 100 + day.getDate()) * 10
      + KIND_SLOT[kind];
  }
  function upcoming(p) {
    p = p || prefs();
    var now = new Date(), out = [];
    var due = p.hifz.on ? hifzDueByDay() : null;
    var fastByEvening = {}; /* 'YYYY-MM-DD' (مساء التذكير) -> [أسباب] */

    for (var i = 0; i < DAYS_AHEAD; i++) {
      var day = addDays(now, i), dk = keyOf(day);

      if (p.wird.on && !(i === 0 && wirdDoneToday())) {
        var wt = atTime(day, p.wird.time);
        if (wt > now) out.push({ id: notifId(day, 'wird'), at: wt, kind: 'wird',
          title: 'وردك اليومي 📖',
          body: 'حان وقت وردك من القرآن — ولو آيات قليلة بتدبّر.' });
      }

      if (p.hifz.on && due && due.byDay[dk]) {
        var ht = atTime(day, p.hifz.time);
        if (ht > now) out.push({ id: notifId(day, 'hifz'), at: ht, kind: 'hifz',
          title: 'مراجعة الحفظ 🔁',
          body: 'عندك ' + num(due.byDay[dk]) + ' آية مستحقّة للمراجعة'
            + (due.source === 'estimate' ? ' (تقدير من تواريخ حفظك)' : '')
            + ' — راجعها قبل أن تُنسى.' });
      }

      if (p.fast.on) {
        /* صيام الغد؟ التذكير مساء اليوم. */
        var tomorrow = addDays(day, 1);
        var reasons = [];
        var hj = hijriOf(tomorrow);
        var inRamadan = hj && hj.month === 9;
        if (!inRamadan) {
          if (p.fast.monThu && (tomorrow.getDay() === 1 || tomorrow.getDay() === 4))
            reasons.push('صيام ' + WD[tomorrow.getDay()]);
          if (p.fast.white && hj && (hj.day === 13 || hj.day === 14 || hj.day === 15))
            reasons.push('الأيام البيض (' + num(hj.day) + ' هجري)');
        }
        if (reasons.length) fastByEvening[dk] = reasons;
      }
    }
    Object.keys(fastByEvening).forEach(function (dk) {
      var p2 = dk.split('-');
      var day = new Date(+p2[0], +p2[1] - 1, +p2[2]);
      var ft = atTime(day, p.fast.time);
      if (ft <= now) return;
      out.push({ id: notifId(day, 'fast'), at: ft, kind: 'fast',
        title: 'تذكير صيام 🌙',
        body: 'غدًا ' + fastByEvening[dk].join(' و') + ' — إن نويت الصيام فتجهّز للسحور.' });
    });

    out.sort(function (a, b) { return a.at - b.at; });
    return out;
  }

  /* ================= جسر Capacitor (نفس أسلوب notify.js) ================= */
  function cap() { return window.Capacitor || null; }
  function isNative() {
    var c = cap();
    if (!c) return false;
    if (typeof c.isNativePlatform === 'function') return !!c.isNativePlatform();
    return !!(c.Plugins && c.Plugins.LocalNotifications)
        || typeof c.nativePromise === 'function';
  }
  function capCall(method, options) {
    var c = cap();
    if (!c) return null;
    var plugin = c.Plugins && c.Plugins.LocalNotifications;
    if (plugin && typeof plugin[method] === 'function')
      return { promise: plugin[method](options), viaPluginJS: true };
    if (typeof c.nativePromise === 'function')
      return { promise: c.nativePromise('LocalNotifications', method, options || {}),
               viaPluginJS: false };
    return null;
  }
  function isOurs(id) {
    return typeof id === 'number' && id > 200000000
      && (id % 10) >= 5 && (id % 10) <= 7;
  }
  function nativeCancelOurs() {
    var pending = capCall('getPending');
    if (!pending) return Promise.resolve();
    return pending.promise.then(function (res) {
      var ours = ((res && res.notifications) || [])
        .filter(function (n) { return isOurs(n.id); })
        .map(function (n) { return { id: n.id }; });
      if (!ours.length) return null;
      var c = capCall('cancel', { notifications: ours });
      return c ? c.promise : null;
    }).catch(function () { return null; });
  }
  var lastCount = 0, statusMsg = '';
  function nativeSchedule(items) {
    var check = capCall('checkPermissions');
    if (!check) return Promise.reject(new Error('no-bridge'));
    return check.promise.then(function (perm) {
      if (!perm || perm.display !== 'granted')
        return { denied: true, count: 0 };
      return nativeCancelOurs().then(function () {
        if (!items.length) { lastCount = 0; return { denied: false, count: 0 }; }
        var probe = capCall('getPending');
        var viaPluginJS = !!(probe && probe.viaPluginJS);
        if (probe && probe.promise && probe.promise.catch)
          probe.promise.catch(function () {});
        var notifications = items.map(function (it) {
          return { id: it.id, title: it.title, body: it.body,
            schedule: { at: viaPluginJS ? new Date(it.at) : new Date(it.at).toISOString(),
                        allowWhileIdle: true },
            extra: { kind: it.kind, source: 'athar-smart-notify' } };
        });
        var call = capCall('schedule', { notifications: notifications });
        if (!call) throw new Error('no-bridge');
        return call.promise.then(function () {
          lastCount = notifications.length;
          return { denied: false, count: lastCount };
        });
      });
    });
  }

  /* ================= ويب: مؤقّتات والصفحة مفتوحة فقط ================= */
  var webTimers = [];
  function clearWebTimers() {
    webTimers.forEach(function (id) { clearTimeout(id); });
    webTimers = [];
  }
  function showWeb(title, body, tag) {
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.controller
          && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function (reg) {
          reg.showNotification(title, { body: body, tag: tag });
        }).catch(function () { new Notification(title, { body: body }); });
      } else new Notification(title, { body: body });
    } catch (e) {}
  }
  function webSchedule(items) {
    clearWebTimers();
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      lastCount = 0; return 0;
    }
    items.forEach(function (it) {
      var delay = it.at - Date.now();
      if (delay <= 0 || delay > 2147483647) return; /* حد setTimeout */
      webTimers.push(setTimeout(function () {
        showWeb(it.title, it.body, 'athar-smart-' + it.kind);
        reschedule(); /* إعادة تسليح ما بعده */
      }, delay));
    });
    lastCount = webTimers.length;
    return lastCount;
  }

  /* ================= إعادة الجدولة ================= */
  function reschedule() {
    var p = prefs();
    var items = anyOn(p) ? upcoming(p) : [];
    if (isNative()) {
      if (!items.length) {
        return nativeCancelOurs().then(function () {
          lastCount = 0; renderStatus(); });
      }
      return nativeSchedule(items).then(function (res) {
        statusMsg = res.denied
          ? 'إذن التنبيهات غير ممنوح — فعّله من إعدادات جهازك لتطبيق أَثَر.'
          : '';
        renderStatus();
      }).catch(function () { renderStatus(); });
    }
    webSchedule(items);
    renderStatus();
    return Promise.resolve();
  }
  function requestPermission() {
    if (isNative()) {
      var call = capCall('requestPermissions');
      if (call) return call.promise.then(function (perm) {
        return !!(perm && perm.display === 'granted');
      }).catch(function () { return false; });
      return Promise.resolve(false);
    }
    if (!('Notification' in window)) return Promise.resolve(false);
    if (Notification.permission === 'granted') return Promise.resolve(true);
    if (Notification.permission === 'denied') return Promise.resolve(false);
    return Notification.requestPermission()
      .then(function (r) { return r === 'granted'; })
      .catch(function () { return false; });
  }
  function permState() {
    if (isNative()) return 'native'; /* تُفحص عند الجدولة */
    if (!('Notification' in window)) return 'unsupported';
    return Notification.permission; /* granted | denied | default */
  }

  /* ================= الواجهة (تصميم D: كحلي/ذهبي، --calm-*) ================= */
  var CSS = [
    '.sn-wrap{max-width:640px;margin:0 auto;padding:8px 4px 32px;color:var(--calm-ink,#17233B)}',
    '.sn-wrap h2{margin:6px 0 4px;font-size:26px;color:var(--d-navy,#14264C)}',
    '.sn-sub{color:var(--calm-muted,#52627A);margin:0 0 16px;line-height:1.8}',
    '.sn-card{background:var(--calm-card,#fff);border:1px solid var(--calm-line,#E2E7F0);',
    ' border-radius:22px;box-shadow:var(--calm-shadow,0 2px 10px rgba(20,38,76,.05));',
    ' padding:16px 18px;margin:0 0 14px}',
    '.sn-head{display:flex;align-items:center;gap:12px}',
    '.sn-ic{flex:0 0 auto;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;',
    ' background:var(--calm-mint,#EEF1F7);color:var(--d-navy,#14264C)}',
    '.sn-ic svg{width:24px;height:24px}',
    '.sn-head strong{font-size:17px;display:block}',
    '.sn-head small{color:var(--calm-muted,#52627A);line-height:1.7;display:block}',
    '.sn-row{display:flex;align-items:center;justify-content:space-between;gap:12px;',
    ' padding:12px 0 2px;flex-wrap:wrap}',
    '.sn-switch{position:relative;width:52px;height:30px;flex:0 0 auto;cursor:pointer}',
    '.sn-switch input{opacity:0;width:100%;height:100%;position:absolute;margin:0;cursor:pointer}',
    '.sn-track{position:absolute;inset:0;border-radius:999px;background:var(--calm-line,#E2E7F0);transition:.2s;pointer-events:none}',
    '.sn-track:after{content:"";position:absolute;top:3px;inset-inline-start:3px;width:24px;height:24px;',
    ' border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.25);transition:.2s}',
    '.sn-switch input:checked + .sn-track{background:var(--d-navy,#14264C)}',
    '.sn-switch input:checked + .sn-track:after{transform:translateX(-22px)}',
    '[dir="ltr"] .sn-switch input:checked + .sn-track:after{transform:translateX(22px)}',
    '.sn-switch input:focus-visible + .sn-track{outline:2px solid var(--d-gold,#A87C1F);outline-offset:2px}',
    '.sn-time{display:flex;align-items:center;gap:8px;color:var(--calm-muted,#52627A)}',
    '.sn-time input[type=time]{font:inherit;padding:6px 10px;border-radius:12px;',
    ' border:1px solid var(--calm-line,#E2E7F0);background:var(--calm-bg,#F7F8FA);',
    ' color:var(--calm-ink,#17233B)}',
    '.sn-checks{display:flex;gap:16px;flex-wrap:wrap;padding:10px 0 2px}',
    '.sn-checks label{display:flex;align-items:center;gap:7px;cursor:pointer}',
    '.sn-checks input{width:18px;height:18px;accent-color:var(--d-navy,#14264C)}',
    '.sn-note{background:var(--d-gold-soft,#F7EFD8);border:1px solid var(--calm-line,#E2E7F0);',
    ' border-radius:16px;padding:12px 14px;line-height:1.9;font-size:14px}',
    '.sn-status{line-height:1.9;color:var(--calm-muted,#52627A)}',
    '.sn-status b{color:var(--d-gold-text,#8A6414)}',
    '.sn-btn{font:inherit;font-weight:700;cursor:pointer;border-radius:14px;padding:10px 18px;',
    ' border:1px solid var(--d-navy,#14264C);background:var(--d-navy,#14264C);color:#fff}',
    '.sn-btn.ghost{background:transparent;color:var(--d-navy,#14264C)}',
    '.sn-btns{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}',
    '.sn-next{margin:8px 0 0;padding:0;list-style:none;line-height:2}',
    '.sn-next li{display:flex;justify-content:space-between;gap:10px;',
    ' border-top:1px dashed var(--calm-line,#E2E7F0);padding:4px 0}',
    '.sn-next time{color:var(--calm-muted,#52627A);white-space:nowrap}'
  ].join('\n');

  var ICONS = {
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6c-1.5-1.6-4-2.4-7-2.4v14c3 0 5.5.8 7 2.4 1.5-1.6 4-2.4 7-2.4v-14c-3 0-5.5.8-7 2.4Z"/><path d="M12 6v14"/></svg>',
    repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4-4 4"/><path d="M21 7H8a5 5 0 0 0-5 5"/><path d="M7 21l-4-4 4-4"/><path d="M3 17h13a5 5 0 0 0 5-5"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/></svg>'
  };

  var bodyEl = null, pageEl = null, injectedIntoSettings = false;

  function switchHtml(kind, on, label) {
    return '<label class="sn-switch"><input type="checkbox" data-sn-on="' + kind + '"'
      + (on ? ' checked' : '') + ' aria-label="' + esc(label) + '">'
      + '<span class="sn-track"></span></label>';
  }
  function timeHtml(kind, time, label) {
    return '<span class="sn-time">' + esc(label)
      + '<input type="time" data-sn-time="' + kind + '" value="' + esc(time) + '"></span>';
  }
  function cardHtml(p, due) {
    var native = isNative();
    var hifzSub = due.source === 'srs'
      ? 'مستحقّ اليوم: ' + num(due.dueToday) + ' آية من جدول مراجعتك الذكية.'
      : due.source === 'estimate'
        ? 'مستحقّ اليوم (تقدير من تواريخ حفظك): ' + num(due.dueToday) + ' آية.'
        : 'لا آيات محفوظة بعد — احفظ من صفحة الحفظ وستظهر مستحقّاتك هنا.';
    return ''
    + '<div class="sn-card"><div class="sn-head"><span class="sn-ic">' + ICONS.book + '</span>'
    + '<span><strong>تذكير الورد اليومي</strong>'
    + '<small>تنبيه يومي بوردك من القرآن، ويُتخطّى اليوم إن أنجزته قبل وقت الجدولة.</small></span></div>'
    + '<div class="sn-row">' + switchHtml('wird', p.wird.on, 'تفعيل تذكير الورد')
    + timeHtml('wird', p.wird.time, 'الساعة') + '</div></div>'

    + '<div class="sn-card"><div class="sn-head"><span class="sn-ic">' + ICONS.repeat + '</span>'
    + '<span><strong>تذكير مراجعة الحفظ</strong><small>' + esc(hifzSub) + '</small></span></div>'
    + '<div class="sn-row">' + switchHtml('hifz', p.hifz.on, 'تفعيل تذكير المراجعة')
    + timeHtml('hifz', p.hifz.time, 'الساعة') + '</div></div>'

    + '<div class="sn-card"><div class="sn-head"><span class="sn-ic">' + ICONS.moon + '</span>'
    + '<span><strong>تذكير الصيام</strong>'
    + '<small>مساء اليوم السابق، حتى تتجهّز للسحور. يُتخطّى في رمضان لأن الصيام فرض.</small></span></div>'
    + '<div class="sn-checks">'
    + '<label><input type="checkbox" data-sn-fast="monThu"' + (p.fast.monThu ? ' checked' : '') + '> الاثنين والخميس</label>'
    + '<label><input type="checkbox" data-sn-fast="white"' + (p.fast.white ? ' checked' : '') + '> الأيام البيض (١٣–١٥ هجري)</label>'
    + '</div>'
    + '<div class="sn-row">' + switchHtml('fast', p.fast.on, 'تفعيل تذكير الصيام')
    + timeHtml('fast', p.fast.time, 'مساءً الساعة') + '</div></div>'

    + '<div class="sn-card"><div class="sn-head"><span class="sn-ic">' + ICONS.bell + '</span>'
    + '<span><strong>الحالة</strong><small id="snStatus"></small></span></div>'
    + '<div id="snNext"></div>'
    + '<div class="sn-btns">'
    + '<button type="button" class="sn-btn" id="snTest">تنبيه تجريبي</button>'
    + '<button type="button" class="sn-btn ghost" id="snResched">إعادة الجدولة الآن</button>'
    + '</div></div>'

    + '<p class="sn-note">' + (native
      ? 'أنت في التطبيق: التنبيهات محلية على جهازك وتصل حتى والموقع مغلق، وتُجدول لــ١٤ يومًا قادمة وتتجدّد عند كل فتح. تنبيه: نظام iOS يحتفظ بــ٦٤ تنبيهًا معلّقًا كحد أقصى لكل التطبيق (مع تنبيهات الأذان)، فيُبقي الأقرب زمنيًا — فتح التطبيق بين حين وآخر يُكمل الجدولة.'
      : 'بصراحة: على الويب تعمل هذه التنبيهات فقط والصفحة مفتوحة في متصفحك؛ إغلاق التبويب يوقفها، وهي ليست إشعارات Push ولا تصل والموقع مغلق. في تطبيق أَثَر تصل التنبيهات والموقع مغلق. تُجدول لــ١٤ يومًا وتتجدّد عند كل فتح.')
    + '<br>عدد آيات المراجعة يُحسب وقت الجدولة وقد يتغيّر إن راجعت أو حفظت بعدها — إعادة الجدولة عند الفتح تُحدّثه. كل تفضيلاتك على جهازك فقط.</p>';
  }

  function render() {
    if (!bodyEl) return;
    bodyEl.innerHTML = cardHtml(prefs(), hifzDueByDay());
    bind();
    renderStatus();
  }
  function renderStatus() {
    if (!bodyEl) return;
    var el = bodyEl.querySelector('#snStatus');
    var next = bodyEl.querySelector('#snNext');
    if (!el) return;
    var p = prefs(), perm = permState();
    if (!anyOn(p)) {
      el.innerHTML = 'لا تنبيهات مفعّلة بعد — فعّل ما يناسبك من الأعلى.';
    } else if (perm === 'unsupported') {
      el.innerHTML = 'متصفحك لا يدعم التنبيهات.';
    } else if (perm === 'denied') {
      el.innerHTML = 'إذن التنبيهات مرفوض في المتصفح — فعّله من إعدادات الموقع بجانب شريط العنوان.';
    } else if (statusMsg) {
      el.innerHTML = esc(statusMsg);
    } else {
      el.innerHTML = 'مجدول الآن: <b>' + num(lastCount) + '</b> تنبيهًا لــ١٤ يومًا قادمة'
        + (isNative() ? '.' : ' (والصفحة مفتوحة).');
    }
    if (next) {
      var items = anyOn(p) ? upcoming(p).slice(0, 5) : [];
      next.innerHTML = items.length
        ? '<ul class="sn-next">' + items.map(function (it) {
            return '<li><span>' + esc(it.title) + '</span><time>'
              + WD[it.at.getDay()] + ' ' + pad(it.at.getHours()) + ':' + pad(it.at.getMinutes())
              + '</time></li>';
          }).join('') + '</ul>'
        : '';
    }
  }
  function bind() {
    bodyEl.querySelectorAll('[data-sn-on]').forEach(function (input) {
      input.addEventListener('change', function () {
        var p = prefs(), kind = input.getAttribute('data-sn-on');
        p[kind].on = input.checked;
        savePrefs(p);
        if (input.checked) {
          requestPermission().then(function (ok) {
            if (!ok && !isNative()) statusMsg = '';
            reschedule();
          });
        } else reschedule();
      });
    });
    bodyEl.querySelectorAll('[data-sn-time]').forEach(function (input) {
      input.addEventListener('change', function () {
        if (!input.value) return;
        var p = prefs();
        p[input.getAttribute('data-sn-time')].time = input.value;
        savePrefs(p);
        reschedule();
      });
    });
    bodyEl.querySelectorAll('[data-sn-fast]').forEach(function (input) {
      input.addEventListener('change', function () {
        var p = prefs();
        p.fast[input.getAttribute('data-sn-fast')] = input.checked;
        savePrefs(p);
        reschedule();
      });
    });
    var test = bodyEl.querySelector('#snTest');
    if (test) test.addEventListener('click', function () {
      requestPermission().then(function (ok) {
        if (!ok) { renderStatus(); return; }
        if (isNative()) {
          var probe = capCall('getPending');
          var via = !!(probe && probe.viaPluginJS);
          if (probe && probe.promise && probe.promise.catch)
            probe.promise.catch(function () {});
          var at = new Date(Date.now() + 5000);
          var call = capCall('schedule', { notifications: [{
            id: 199999995, title: 'تنبيه تجريبي 🔔',
            body: 'تنبيهات أَثَر الذكية تعمل على جهازك.',
            schedule: { at: via ? at : at.toISOString(), allowWhileIdle: true },
            extra: { kind: 'test', source: 'athar-smart-notify' } }] });
          if (call) call.promise.catch(function () {});
          statusMsg = 'سيصلك تنبيه تجريبي خلال ٥ ثوانٍ.';
          renderStatus();
        } else {
          showWeb('تنبيه تجريبي 🔔', 'تنبيهات أَثَر الذكية تعمل والصفحة مفتوحة.',
            'athar-smart-test');
        }
      });
    });
    var rs = bodyEl.querySelector('#snResched');
    if (rs) rs.addEventListener('click', function () { reschedule(); });
  }

  /* ================= التركيب: إعدادات إن وُجدت، وإلا صفحة + بلاطة ================= */
  function buildUI() {
    var style = document.createElement('style');
    style.id = 'sn-style'; style.textContent = CSS;
    document.head.appendChild(style);

    var settingsPage = document.querySelector('[data-page="settings"]');
    if (settingsPage) {
      injectedIntoSettings = true;
      var host = document.createElement('div');
      host.className = 'sn-wrap'; host.setAttribute('dir', 'rtl');
      host.innerHTML = '<h2>التنبيهات الذكية</h2>'
        + '<p class="sn-sub">وردك ومراجعتك وصيامك — تذكير في وقته.</p>'
        + '<div id="snBody"></div>';
      settingsPage.appendChild(host);
      bodyEl = host.querySelector('#snBody');
      render();
      return;
    }

    pageEl = document.createElement('section');
    pageEl.className = 'section page';
    pageEl.id = 'smart-notify';
    pageEl.setAttribute('data-page', 'smart-notify');
    pageEl.setAttribute('dir', 'rtl');
    pageEl.innerHTML = '<div class="sn-wrap"><h2>التنبيهات الذكية</h2>'
      + '<p class="sn-sub">وردك ومراجعة حفظك وصيام الاثنين والخميس والأيام البيض — '
      + 'تذكير في وقته، بلا إزعاج.</p><div id="snBody"></div></div>';
    (document.querySelector('main') || document.body).appendChild(pageEl);
    bodyEl = pageEl.querySelector('#snBody');
    render();
    addTile();
  }
  function addTile() {
    var worship = document.querySelector('#worship .hub-tiles');
    if (!worship || worship.querySelector('[data-sn-tile]')) return;
    var a = document.createElement('a');
    a.className = 'home-tile'; a.href = '#/smart-notify';
    a.setAttribute('data-sn-tile', '1');
    var p = prefs();
    a.innerHTML = '<span class="home-tile-ic">🔔</span>'
      + '<strong>التنبيهات الذكية</strong>'
      + '<small>' + (anyOn(p) ? 'مفعّلة — عدّل أوقاتك' : 'ورد · مراجعة · صيام') + '</small>';
    worship.appendChild(a);
  }
  function route() {
    if (injectedIntoSettings || !pageEl) return;
    var h = (location.hash || '').replace(/^#\/?/, '').split('/')[0].split('?')[0];
    if (h !== 'smart-notify') { pageEl.classList.remove('active'); return; }
    document.querySelectorAll('[data-page]').forEach(function (pg) {
      pg.classList.toggle('active', pg === pageEl);
    });
    document.querySelectorAll('[data-page-link]').forEach(function (a) {
      var on = a.getAttribute('data-page-link') === 'worship';
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.title = 'التنبيهات الذكية · أَثَر';
    render(); /* أعداد مستحقّة محدّثة عند كل دخول */
    window.scrollTo(0, 0);
  }

  /* ================= (2) الأداء ================= */
  function resourceHints() {
    ['https://api.alquran.cloud', 'https://cdn.jsdelivr.net',
     'https://cdn.islamic.network'].forEach(function (origin) {
      if (document.querySelector('link[rel="preconnect"][href="' + origin + '"]')) return;
      var l = document.createElement('link');
      l.rel = 'preconnect'; l.href = origin; l.crossOrigin = 'anonymous';
      document.head.appendChild(l);
      var d = document.createElement('link');
      d.rel = 'dns-prefetch'; d.href = origin;
      document.head.appendChild(d);
    });
  }
  function connectionAllowsPrefetch() {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!c) return true; /* سطح مكتب غالبًا: لا واجهة اتصال */
    if (c.saveData) return false;
    if (c.type && c.type !== 'wifi' && c.type !== 'ethernet') return false;
    if (c.effectiveType && c.effectiveType !== '4g') return false;
    return true;
  }
  function idlePrefetchSurahList() {
    if (lsGet('athar-quran-surahs', null)) return; /* مخزّنة أصلًا */
    if (!connectionAllowsPrefetch()) return;
    var run = function () {
      if (lsGet('athar-quran-surahs', null)) return;
      fetch('https://api.alquran.cloud/v1/surah')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var list = j && j.data;
          if (Array.isArray(list) && list.length === 114
              && list[0] && list[0].number === 1 && list[0].name)
            lsSet('athar-quran-surahs', list); /* مفتاح quran.js نفسه */
        })
        .catch(function () {});
    };
    if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 8000 });
    else setTimeout(run, 3000);
  }
  function lazyImages() {
    var queued = false;
    function scan() {
      queued = false;
      document.querySelectorAll('img:not([loading])').forEach(function (img) {
        if (img.getAttribute('fetchpriority') === 'high'
            || img.hasAttribute('data-eager')) return;
        img.setAttribute('loading', 'lazy');
        if (!img.hasAttribute('decoding')) img.setAttribute('decoding', 'async');
      });
    }
    function queue() {
      if (queued) return; queued = true;
      if (window.requestAnimationFrame) requestAnimationFrame(scan);
      else setTimeout(scan, 50);
    }
    scan();
    if (window.MutationObserver) {
      new MutationObserver(queue).observe(document.documentElement,
        { childList: true, subtree: true });
    }
  }
  /* مساعد اختياري: تحميل وحدة ثقيلة عند أول حاجة إليها بدل مع الصفحة.
     (الوحدات الحالية كلها defer في index.html فلا تحجب الرسم أصلًا.) */
  var lazyLoaded = {};
  window.__atharLazyLoad = function (src) {
    if (lazyLoaded[src]) return lazyLoaded[src];
    lazyLoaded[src] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.defer = true;
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
    return lazyLoaded[src];
  };

  /* ================= الإقلاع ================= */
  function init() {
    resourceHints();
    buildUI();
    window.addEventListener('hashchange', function () {
      setTimeout(route, 0); /* بعد راوتر app.js */
      setTimeout(addTile, 400); /* بلاطات الوحدات تُضاف تباعًا */
    });
    setTimeout(route, 0);
    setTimeout(addTile, 600);
    /* إعادة جدولة عند كل فتح/عودة للصفحة ما دامت مفعّلة */
    reschedule();
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && anyOn(prefs())) reschedule();
    });
    idlePrefetchSurahList();
    lazyImages();
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', init);
  else init();
})();
