/* ATHAR — Account sync (#5) + Family challenge sync (#8).
   Self-contained; load AFTER app.js/calendar-tools.js (after notify.js
   when present). app.js keeps its Supabase client/user in a closure, so
   this module creates its own client from window.ATHAR_CONFIG — the
   supabase-js default auth storage key is derived from the project URL,
   so both clients share the same signed-in session.

   #5: snapshot of hifz / wird / tracker localStorage keys upserted to
       public.user_sync (see supabase-sync.sql). On sign-in the remote
       snapshot is pulled and merged (union-style, latest wins for
       scalar settings), then the merged result is pushed back.
       Local changes are detected by polling a hash (localStorage has
       no same-tab change event) and pushed debounced.
   #8: family groups via public.family_groups/family_members +
       create_family_group/join_family_group RPCs (supabase-family.sql).
       Weekly progress is computed from the daily tracker and written
       to the member's own row; the roster reads fellow members' rows.
   Until the SQL is run, both features say so honestly in the UI and
   everything keeps working on-device only. Nothing here fakes sync. */
(function () {
  'use strict';
  if (window.__atharSync) return;
  window.__atharSync = true;

  /* ---------- i18n ---------- */
  function lang() {
    try { return localStorage.getItem('athar-lang') === 'en' ? 'en' : 'ar'; }
    catch (e) { return 'ar'; }
  }
  var T = {
    ar: {
      syncH: '☁️ مزامنة الحساب',
      syncSub: 'حفظك ووردك ومتابعتك اليومية تُنسخ إلى حسابك لتجدها على أي جهاز تسجّل فيه.',
      guest: 'أنت تتصفح كضيف: بياناتك محفوظة على هذا الجهاز فقط. سجّل الدخول لتفعيل المزامنة.',
      signIn: 'تسجيل الدخول',
      notEnabled: 'المزامنة السحابية غير مفعّلة على الخادم بعد (جدول user_sync غير موجود) — بياناتك بأمان على هذا الجهاز فقط حتى تُفعَّل.',
      syncing: 'جارٍ المزامنة…',
      syncedAt: function (t) { return 'آخر مزامنة: ' + t; },
      syncNow: 'زامن الآن',
      syncErr: 'تعذّرت المزامنة الآن (تحقق من الاتصال) — سنحاول مجددًا تلقائيًا، وبياناتك على الجهاز لم تُمسّ.',
      pulled: 'تم جلب تقدمك من حسابك ودمجه مع هذا الجهاز.',
      famH: '👨‍👩‍👧 تحدّي العائلة المشترك',
      famSub: 'مجموعة عائلية واحدة برمز انضمام: كل فرد يرى تقدّم البقية هذا الأسبوع من متابعته اليومية (صلوات + ورد + صيام).',
      famGuest: 'سجّل الدخول لإنشاء مجموعة عائلية أو الانضمام برمز — التحدّي المحلي أعلاه يعمل دون حساب.',
      famNotEnabled: 'المجموعات العائلية المشتركة غير مفعّلة على الخادم بعد (جداول family_groups غير موجودة) — التحدّي المحلي أعلاه يعمل على جهازك فقط حتى تُفعَّل.',
      groupName: 'اسم المجموعة (مثال: عائلة النور)',
      yourName: 'اسمك كما يراه أهلك',
      create: 'إنشاء مجموعة',
      joinCode: 'رمز الانضمام',
      join: 'انضمام',
      or: 'أو',
      codeLabel: 'رمز الانضمام — شاركه مع أهلك:',
      copy: 'نسخ الرمز',
      copied: 'تم النسخ ✓',
      leave: 'مغادرة المجموعة',
      refresh: 'تحديث التقدم',
      you: 'أنت',
      owner: 'المشرف',
      weekOf: 'أسبوع يبدأ',
      staleWeek: 'لم يحدّث هذا الأسبوع بعد',
      famErr: 'حدث خطأ — حاول مجددًا.',
      codeNotFound: 'لم نجد مجموعة بهذا الرمز — تأكد من الحروف وحاول مجددًا.',
      needNames: 'اكتب اسم المجموعة واسمك أولًا.',
      needJoin: 'اكتب الرمز واسمك أولًا.',
      loading: 'جارٍ التحميل…',
      scoreNote: 'النقاط = صلوات الأسبوع (من 35) + أيام الورد ×2 + أيام الصيام ×2، من متابعتك اليومية أعلاه.',
      prayers: 'صلوات', wirdDays: 'أيام ورد', fastDays: 'أيام صيام'
    },
    en: {
      syncH: '☁️ Account sync',
      syncSub: 'Your memorization, wird and daily tracker are copied to your account so you find them on any device you sign in on.',
      guest: 'You are browsing as a guest: your data lives on this device only. Sign in to enable sync.',
      signIn: 'Sign in',
      notEnabled: 'Cloud sync is not enabled on the server yet (the user_sync table does not exist) — your data is safe on this device only until it is.',
      syncing: 'Syncing…',
      syncedAt: function (t) { return 'Last synced: ' + t; },
      syncNow: 'Sync now',
      syncErr: 'Sync failed just now (check your connection) — we will retry automatically, and your on-device data is untouched.',
      pulled: 'Your progress was pulled from your account and merged with this device.',
      famH: '👨‍👩‍👧 Shared family challenge',
      famSub: 'One family group with a join code: everyone sees each other’s progress this week from their daily tracker (prayers + wird + fasting).',
      famGuest: 'Sign in to create a family group or join with a code — the local challenge above works without an account.',
      famNotEnabled: 'Shared family groups are not enabled on the server yet (the family_groups tables do not exist) — the local challenge above works on your device only until they are.',
      groupName: 'Group name (e.g. Noor family)',
      yourName: 'Your name as your family sees it',
      create: 'Create group',
      joinCode: 'Join code',
      join: 'Join',
      or: 'or',
      codeLabel: 'Join code — share it with your family:',
      copy: 'Copy code',
      copied: 'Copied ✓',
      leave: 'Leave group',
      refresh: 'Refresh progress',
      you: 'you',
      owner: 'owner',
      weekOf: 'Week starting',
      staleWeek: 'not updated this week yet',
      famErr: 'Something went wrong — try again.',
      codeNotFound: 'No group found with that code — check the letters and try again.',
      needNames: 'Write the group name and your name first.',
      needJoin: 'Write the code and your name first.',
      loading: 'Loading…',
      scoreNote: 'Score = week prayers (of 35) + wird days ×2 + fasting days ×2, from your daily tracker above.',
      prayers: 'prayers', wirdDays: 'wird days', fastDays: 'fast days'
    }
  };
  function t() { return T[lang()]; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function lsGet(k, f) {
    try { var v = localStorage.getItem(k); return v == null ? f : JSON.parse(v); }
    catch (e) { return f; }
  }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- Supabase client (shared session with app.js) ---------- */
  var C = window.ATHAR_CONFIG || {};
  var sb = null;
  if (C.supabaseUrl && C.supabaseAnonKey &&
      C.supabaseAnonKey.indexOf('REPLACE_') !== 0 && window.supabase) {
    try { sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey); }
    catch (e) { sb = null; }
  }
  var user = null;

  /* ---------- #5 snapshot keys ----------
     hifz.js:      athar-hifz-memorized {s:a:true}, athar-hifz-goal,
                   athar-hifz-days {date:count}, athar-hifz-theme
                   (athar-hifz-audio-cache excluded: cache, not progress)
     quran.js:     athar-quran-wird {type,goal,days{date:{ayahs,pages,done}}},
                   athar-quran-bookmarks [{s,a,...}], athar-quran-last {s,a,ts}
     calendar-tools: athar-ct-tracker-v1 {date:{p:[5 bool],wird,fast}},
                   athar-ct-family-v1 (local family challenge) */
  var KEYS = [
    'athar-hifz-memorized', 'athar-hifz-goal', 'athar-hifz-days', 'athar-hifz-theme',
    'athar-quran-wird', 'athar-quran-bookmarks', 'athar-quran-last',
    'athar-ct-tracker-v1', 'athar-ct-family-v1'
  ];
  var META_KEY = 'athar-sync-meta-v1'; // {userId, updatedAt(ms, server), hash}

  function snapshot() {
    var keys = {};
    KEYS.forEach(function (k) {
      var v = lsGet(k, null);
      if (v !== null && v !== undefined) keys[k] = v;
    });
    return { v: 1, savedAt: new Date().toISOString(), keys: keys };
  }
  function hashOf(obj) {
    var s = JSON.stringify(obj), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return String(h) + ':' + s.length;
  }
  function meta() { return lsGet(META_KEY, {}) || {}; }
  function setMeta(m) { lsSet(META_KEY, m); }

  /* Merge remote snapshot into localStorage. Union for progress maps so
     neither device loses ticks; scalar settings follow the newer side. */
  function mergeIntoLocal(remoteKeys, remoteNewer) {
    if (!remoteKeys || typeof remoteKeys !== 'object') return;
    KEYS.forEach(function (k) {
      if (!(k in remoteKeys)) return;
      var r = remoteKeys[k], l = lsGet(k, null);
      if (l === null || l === undefined) { lsSet(k, r); return; }
      switch (k) {
        case 'athar-hifz-memorized': {           // union of memorized ayahs
          var m = Object.assign({}, r, l); lsSet(k, m); break;
        }
        case 'athar-hifz-days': {                // per-day max count
          var d = Object.assign({}, r);
          Object.keys(l).forEach(function (day) {
            d[day] = Math.max(+d[day] || 0, +l[day] || 0);
          });
          lsSet(k, d); break;
        }
        case 'athar-quran-wird': {               // union days; settings newer-wins
          var w = remoteNewer ? Object.assign({}, l, r) : Object.assign({}, r, l);
          w.days = {};
          var allDays = {};
          Object.keys((r && r.days) || {}).forEach(function (x) { allDays[x] = 1; });
          Object.keys((l && l.days) || {}).forEach(function (x) { allDays[x] = 1; });
          Object.keys(allDays).forEach(function (day) {
            var rd = (r.days || {})[day] || {}, ld = (l.days || {})[day] || {};
            function union(a, b) {
              var seen = {}, out = [];
              (a || []).concat(b || []).forEach(function (v) {
                if (!seen[v]) { seen[v] = 1; out.push(v); }
              });
              return out;
            }
            w.days[day] = { ayahs: union(rd.ayahs, ld.ayahs),
                            pages: union(rd.pages, ld.pages),
                            done: !!(rd.done || ld.done) };
          });
          lsSet(k, w); break;
        }
        case 'athar-quran-bookmarks': {          // union by s:a
          var seen = {}, out = [];
          (Array.isArray(l) ? l : []).concat(Array.isArray(r) ? r : [])
            .forEach(function (b) {
              if (!b) return;
              var id = b.s + ':' + b.a;
              if (!seen[id]) { seen[id] = 1; out.push(b); }
            });
          lsSet(k, out); break;
        }
        case 'athar-quran-last':                 // newer ts wins
          lsSet(k, (+(r && r.ts) || 0) > (+(l && l.ts) || 0) ? r : l); break;
        case 'athar-ct-tracker-v1': {            // OR every tick, per day
          var tr = {};
          var days = {};
          Object.keys(r || {}).forEach(function (x) { days[x] = 1; });
          Object.keys(l || {}).forEach(function (x) { days[x] = 1; });
          Object.keys(days).forEach(function (day) {
            var rd2 = r[day] || {}, ld2 = l[day] || {}, p = [];
            for (var i = 0; i < 5; i++)
              p.push(!!((rd2.p || [])[i] || (ld2.p || [])[i]));
            tr[day] = { p: p, wird: !!(rd2.wird || ld2.wird),
                        fast: !!(rd2.fast || ld2.fast) };
          });
          lsSet(k, tr); break;
        }
        default:                                 // goal/theme/family: newer wins
          if (remoteNewer) lsSet(k, r);
      }
    });
  }

  function isMissingTable(err) {
    if (!err) return false;
    var msg = String(err.message || err.code || '');
    return err.code === '42P01' || err.code === 'PGRST205' ||
           err.code === 'PGRST202' || err.code === '42883' ||
           /does not exist|schema cache|Could not find the (table|function)/i.test(msg);
  }

  /* ---------- sync state + UI ---------- */
  var syncState = { status: 'guest', at: null, msg: '' };
  // status: guest | syncing | ok | missing | error
  var syncBusy = false, pushTimer = null;

  function setSync(status, msg) {
    syncState.status = status;
    syncState.msg = msg || '';
    renderSyncCard();
  }

  function pushSnapshot() {
    if (!sb || !user || syncBusy) return Promise.resolve();
    syncBusy = true;
    var snap = snapshot(), h = hashOf(snap.keys);
    return sb.from('user_sync')
      .upsert({ user_id: user.id, data: snap }, { onConflict: 'user_id' })
      .select('updated_at').single()
      .then(function (res) {
        syncBusy = false;
        if (res.error) {
          setSync(isMissingTable(res.error) ? 'missing' : 'error');
          return;
        }
        var at = res.data && res.data.updated_at
          ? Date.parse(res.data.updated_at) : Date.now();
        syncState.at = at;
        setMeta({ userId: user.id, updatedAt: at, hash: h });
        setSync('ok');
      }, function () { syncBusy = false; setSync('error'); });
  }

  /* Pull on login, merge latest, push merged back. */
  function pullAndMerge() {
    if (!sb || !user) return Promise.resolve();
    setSync('syncing');
    return sb.from('user_sync').select('data,updated_at')
      .eq('user_id', user.id).maybeSingle()
      .then(function (res) {
        if (res.error) {
          setSync(isMissingTable(res.error) ? 'missing' : 'error');
          return;
        }
        var row = res.data;
        if (!row) { syncBusy = false; return pushSnapshot(); } // first device
        var remoteAt = Date.parse(row.updated_at) || 0;
        var m = meta();
        var localAt = (m.userId === user.id && m.updatedAt) ? m.updatedAt : 0;
        var remoteNewer = remoteAt > localAt;
        var before = hashOf(snapshot().keys);
        mergeIntoLocal(row.data && row.data.keys, remoteNewer);
        var mergedHash = hashOf(snapshot().keys);
        syncState.at = remoteAt;
        setMeta({ userId: user.id, updatedAt: remoteAt, hash: mergedHash });
        setSync('ok', before !== mergedHash ? t().pulled : '');
        if (mergedHash !== hashOf((row.data && row.data.keys) || {}))
          return pushSnapshot(); // local had extra progress: upload union
      }, function () { setSync('error'); });
  }

  function schedulePush() {
    if (!user) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () {
      var h = hashOf(snapshot().keys), m = meta();
      if (m.userId === user.id && m.hash === h) return; // nothing changed
      if (syncState.status === 'missing') return;      // don't spam pre-SQL
      pushSnapshot();
      pushFamilyProgress();
    }, 1500);
  }

  /* ---------- #8 family challenge ---------- */
  var famState = { status: 'guest', group: null, members: [], msg: '', busy: false };
  // status: guest | loading | none | in | missing | error

  function mondayKey(d) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') +
           '-' + String(x.getDate()).padStart(2, '0');
  }
  function dayKey(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') +
           '-' + String(d.getDate()).padStart(2, '0');
  }
  /* This week's progress from the calendar-tools daily tracker. */
  function weeklyProgress() {
    var tracker = lsGet('athar-ct-tracker-v1', {}) || {};
    var monday = new Date(); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    var prayers = 0, wirdDays = 0, fastDays = 0;
    for (var i = 0; i < 7; i++) {
      var d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      var day = tracker[dayKey(d)];
      if (!day) continue;
      prayers += (day.p || []).filter(Boolean).length;
      if (day.wird) wirdDays++;
      if (day.fast) fastDays++;
    }
    return { prayers: prayers, prayersMax: 35, wirdDays: wirdDays,
             fastDays: fastDays, score: prayers + wirdDays * 2 + fastDays * 2 };
  }

  function loadFamily() {
    if (!sb || !user) { famState.status = 'guest'; renderFamilyCard(); return Promise.resolve(); }
    if (famState.status !== 'in') famState.status = 'loading';
    renderFamilyCard();
    return sb.from('family_members')
      .select('group_id,user_id,display_name,progress,week_start,updated_at')
      .eq('user_id', user.id).limit(1)
      .then(function (res) {
        if (res.error) {
          famState.status = isMissingTable(res.error) ? 'missing' : 'error';
          renderFamilyCard(); return;
        }
        var mine = (res.data || [])[0];
        if (!mine) {
          famState.status = 'none'; famState.group = null; famState.members = [];
          renderFamilyCard(); return;
        }
        return Promise.all([
          sb.from('family_groups').select('id,name,join_code,owner_id')
            .eq('id', mine.group_id).maybeSingle(),
          sb.from('family_members')
            .select('group_id,user_id,display_name,progress,week_start,updated_at')
            .eq('group_id', mine.group_id)
        ]).then(function (r2) {
          if (r2[0].error || r2[1].error) {
            var e = r2[0].error || r2[1].error;
            famState.status = isMissingTable(e) ? 'missing' : 'error';
            renderFamilyCard(); return;
          }
          famState.group = r2[0].data;
          famState.members = r2[1].data || [];
          famState.status = famState.group ? 'in' : 'none';
          renderFamilyCard();
          return pushFamilyProgress();
        });
      }, function () { famState.status = 'error'; renderFamilyCard(); });
  }

  var lastFamHash = '';
  function pushFamilyProgress() {
    if (!sb || !user || famState.status !== 'in' || !famState.group)
      return Promise.resolve();
    var prog = weeklyProgress(), wk = mondayKey(new Date());
    var h = wk + ':' + JSON.stringify(prog);
    if (h === lastFamHash) return Promise.resolve();
    lastFamHash = h;
    return sb.from('family_members')
      .update({ progress: prog, week_start: wk, updated_at: new Date().toISOString() })
      .eq('group_id', famState.group.id).eq('user_id', user.id)
      .then(function (res) {
        if (res.error) { lastFamHash = ''; return; }
        famState.members.forEach(function (m) {
          if (m.user_id === user.id) { m.progress = prog; m.week_start = wk; }
        });
        renderFamilyCard();
      }, function () { lastFamHash = ''; });
  }

  function famRpc(fn, args) {
    famState.busy = true; famState.msg = ''; renderFamilyCard();
    return sb.rpc(fn, args).then(function (res) {
      famState.busy = false;
      if (res.error) {
        if (isMissingTable(res.error)) famState.status = 'missing';
        else if (/join code not found/i.test(res.error.message || ''))
          famState.msg = t().codeNotFound;
        else famState.msg = t().famErr;
        renderFamilyCard(); return;
      }
      lastFamHash = '';
      return loadFamily();
    }, function () {
      famState.busy = false; famState.msg = t().famErr; renderFamilyCard();
    });
  }

  /* ---------- styles + cards ---------- */
  var CSS = [
    '.sy-card{background:#fff;border:1px solid #e7dfc9;border-radius:22px;padding:16px;margin:14px 0;box-shadow:0 4px 18px rgba(5,46,43,.06)}',
    '.sy-card h3{margin:0 0 4px;color:#052E2B;font-size:19px}',
    '.sy-sub{color:#6b7a72;font-size:14px;margin:0 0 10px;line-height:1.7}',
    '.sy-note{font-size:14px;line-height:1.8;color:#8a6d1a;background:#fdf6dd;border:1px solid #eadfae;border-radius:14px;padding:10px 12px;margin:8px 0}',
    '.sy-ok{font-size:14px;color:#065F46;line-height:1.8}',
    '.sy-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}',
    '.sy-btn{border:1px solid #d8e4dc;background:#f4f8f5;color:#052E2B;border-radius:999px;padding:10px 16px;font-size:15px;cursor:pointer;min-height:44px;font-family:inherit}',
    '.sy-btn.sy-gold{background:#c9a227;color:#fff;border-color:#c9a227}',
    '.sy-btn.sy-danger{background:#fff;color:#9b2226;border-color:#e5c4c4}',
    '.sy-btn[disabled]{opacity:.55;cursor:default}',
    '.sy-in{flex:1 1 160px;padding:11px 12px;border:1px solid #d8e4dc;border-radius:12px;font-size:16px;font-family:inherit;background:#fff;color:#052E2B}',
    '.sy-code{font-size:26px;font-weight:800;letter-spacing:3px;color:#052E2B;direction:ltr;unicode-bidi:embed;background:#f4f8f5;border:1px dashed #c9a227;border-radius:14px;padding:8px 16px}',
    '.sy-member{display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid #eef3ee}',
    '.sy-member:last-child{border-bottom:0}',
    '.sy-rank{flex:none;width:34px;height:34px;border-radius:50%;background:#065F46;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800}',
    '.sy-mname{flex:1;min-width:0;color:#052E2B;font-weight:700}',
    '.sy-mname small{display:block;color:#6b7a72;font-weight:400;font-size:13px}',
    '.sy-score{font-weight:800;color:#065F46;font-size:18px}',
    '.sy-bar{height:8px;background:#eef3ee;border-radius:999px;overflow:hidden;margin-top:4px}',
    '.sy-bar i{display:block;height:100%;background:linear-gradient(90deg,#065F46,#c9a227);border-radius:999px}'
  ].join('\n');
  function injectStyle() {
    if (document.getElementById('sy-style')) return;
    var st = document.createElement('style');
    st.id = 'sy-style'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  var syncBox = null, famBox = null;

  function fmtTime(ms) {
    try {
      return new Intl.DateTimeFormat(lang() === 'ar' ? 'ar' : 'en',
        { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ms));
    } catch (e) { return new Date(ms).toLocaleString(); }
  }

  function renderSyncCard() {
    if (!syncBox) return;
    var s = t(), html = '<div class="sy-card"><h3>' + esc(s.syncH) + '</h3>' +
      '<p class="sy-sub">' + esc(s.syncSub) + '</p>';
    if (!user) {
      html += '<p class="sy-sub">' + esc(s.guest) + '</p>' +
        '<div class="sy-row"><button type="button" class="sy-btn sy-gold" data-sy-signin>' +
        esc(s.signIn) + '</button></div>';
    } else if (syncState.status === 'missing') {
      html += '<p class="sy-note">ℹ️ ' + esc(s.notEnabled) + '</p>';
    } else if (syncState.status === 'error') {
      html += '<p class="sy-note">⚠️ ' + esc(s.syncErr) + '</p>' +
        '<div class="sy-row"><button type="button" class="sy-btn" data-sy-now>' +
        esc(s.syncNow) + '</button></div>';
    } else {
      if (syncState.msg) html += '<p class="sy-ok">' + esc(syncState.msg) + '</p>';
      html += '<p class="sy-ok">' +
        (syncState.status === 'syncing' ? esc(s.syncing)
          : syncState.at ? esc(s.syncedAt(fmtTime(syncState.at))) : esc(s.syncing)) +
        '</p><div class="sy-row"><button type="button" class="sy-btn" data-sy-now>' +
        esc(s.syncNow) + '</button></div>';
    }
    syncBox.innerHTML = html + '</div>';
    var signin = syncBox.querySelector('[data-sy-signin]');
    if (signin) signin.onclick = function () {
      var b = document.getElementById('authBtn'); if (b) b.click();
    };
    var now = syncBox.querySelector('[data-sy-now]');
    if (now) now.onclick = function () { pullAndMerge(); };
  }

  function defaultDisplayName() {
    var md = (user && user.user_metadata) || {};
    return String(md.full_name || md.name || '').slice(0, 40);
  }

  function renderFamilyCard() {
    if (!famBox) return;
    var s = t(), html = '<div class="sy-card"><h3>' + esc(s.famH) + '</h3>' +
      '<p class="sy-sub">' + esc(s.famSub) + '</p>';
    if (!user) {
      html += '<p class="sy-sub">' + esc(s.famGuest) + '</p>' +
        '<div class="sy-row"><button type="button" class="sy-btn sy-gold" data-sy-signin>' +
        esc(s.signIn) + '</button></div>';
    } else if (famState.status === 'missing') {
      html += '<p class="sy-note">ℹ️ ' + esc(s.famNotEnabled) + '</p>';
    } else if (famState.status === 'loading') {
      html += '<p class="sy-sub">' + esc(s.loading) + '</p>';
    } else if (famState.status === 'error') {
      html += '<p class="sy-note">⚠️ ' + esc(s.famErr) + '</p>' +
        '<div class="sy-row"><button type="button" class="sy-btn" data-sy-fam-refresh>' +
        esc(s.refresh) + '</button></div>';
    } else if (famState.status === 'in' && famState.group) {
      var g = famState.group, wk = mondayKey(new Date());
      html += '<p class="sy-sub"><strong>' + esc(g.name) + '</strong> · ' +
        esc(s.weekOf) + ' ' + esc(wk) + '</p>' +
        '<p class="sy-sub">' + esc(s.codeLabel) + '</p>' +
        '<div class="sy-row"><span class="sy-code">' + esc(g.join_code) + '</span>' +
        '<button type="button" class="sy-btn" data-sy-copy>' + esc(s.copy) + '</button></div>';
      var members = famState.members.slice().sort(function (a, b) {
        return ((b.progress || {}).score || 0) - ((a.progress || {}).score || 0);
      });
      members.forEach(function (m, i) {
        var p = m.progress || {}, stale = m.week_start !== wk;
        var pct = Math.min(100, Math.round(((p.score || 0) / 63) * 100));
        html += '<div class="sy-member"><span class="sy-rank">' + (i + 1) + '</span>' +
          '<span class="sy-mname">' + esc(m.display_name) +
          (m.user_id === user.id ? ' (' + esc(s.you) + ')' : '') +
          (g.owner_id === m.user_id ? ' · ' + esc(s.owner) : '') +
          '<small>🕌 ' + (p.prayers || 0) + '/35 ' + esc(s.prayers) +
          ' · 📖 ' + (p.wirdDays || 0) + '/7 ' + esc(s.wirdDays) +
          ' · 🌙 ' + (p.fastDays || 0) + '/7 ' + esc(s.fastDays) +
          (stale ? ' · ' + esc(s.staleWeek) : '') + '</small>' +
          '<span class="sy-bar"><i style="width:' + pct + '%"></i></span></span>' +
          '<span class="sy-score">' + (p.score || 0) + '</span></div>';
      });
      html += '<p class="sy-sub">' + esc(s.scoreNote) + '</p>' +
        '<div class="sy-row"><button type="button" class="sy-btn" data-sy-fam-refresh>' +
        esc(s.refresh) + '</button>' +
        '<button type="button" class="sy-btn sy-danger" data-sy-leave>' +
        esc(s.leave) + '</button></div>';
    } else { /* none: create / join forms */
      var dn = esc(defaultDisplayName());
      html += '<div class="sy-row"><input class="sy-in" data-sy-gname maxlength="60" placeholder="' +
        esc(s.groupName) + '"></div>' +
        '<div class="sy-row"><input class="sy-in" data-sy-dname maxlength="40" value="' + dn +
        '" placeholder="' + esc(s.yourName) + '">' +
        '<button type="button" class="sy-btn sy-gold" data-sy-create' +
        (famState.busy ? ' disabled' : '') + '>' + esc(s.create) + '</button></div>' +
        '<p class="sy-sub" style="text-align:center">' + esc(s.or) + '</p>' +
        '<div class="sy-row"><input class="sy-in" data-sy-code maxlength="8" ' +
        'style="text-transform:uppercase;letter-spacing:2px" placeholder="' + esc(s.joinCode) + '">' +
        '<input class="sy-in" data-sy-dname2 maxlength="40" value="' + dn +
        '" placeholder="' + esc(s.yourName) + '">' +
        '<button type="button" class="sy-btn" data-sy-join' +
        (famState.busy ? ' disabled' : '') + '>' + esc(s.join) + '</button></div>';
    }
    if (famState.msg) html += '<p class="sy-note">⚠️ ' + esc(famState.msg) + '</p>';
    famBox.innerHTML = html + '</div>';

    var signin = famBox.querySelector('[data-sy-signin]');
    if (signin) signin.onclick = function () {
      var b = document.getElementById('authBtn'); if (b) b.click();
    };
    var refresh = famBox.querySelector('[data-sy-fam-refresh]');
    if (refresh) refresh.onclick = function () { lastFamHash = ''; loadFamily(); };
    var copy = famBox.querySelector('[data-sy-copy]');
    if (copy) copy.onclick = function () {
      var code = famState.group && famState.group.join_code;
      if (code && navigator.clipboard) navigator.clipboard.writeText(code);
      copy.textContent = t().copied;
    };
    var leave = famBox.querySelector('[data-sy-leave]');
    if (leave) leave.onclick = function () {
      if (!famState.group) return;
      famState.busy = true;
      sb.from('family_members').delete()
        .eq('group_id', famState.group.id).eq('user_id', user.id)
        .then(function () {
          famState.busy = false; famState.group = null; famState.members = [];
          famState.status = 'none'; lastFamHash = ''; renderFamilyCard();
        }, function () { famState.busy = false; famState.msg = t().famErr; renderFamilyCard(); });
    };
    var create = famBox.querySelector('[data-sy-create]');
    if (create) create.onclick = function () {
      var name = famBox.querySelector('[data-sy-gname]').value.trim();
      var dn2 = famBox.querySelector('[data-sy-dname]').value.trim();
      if (!name || !dn2) { famState.msg = t().needNames; renderFamilyCard(); return; }
      famRpc('create_family_group', { p_name: name, p_display_name: dn2 });
    };
    var join = famBox.querySelector('[data-sy-join]');
    if (join) join.onclick = function () {
      var code = famBox.querySelector('[data-sy-code]').value.trim().toUpperCase();
      var dn3 = famBox.querySelector('[data-sy-dname2]').value.trim();
      if (!code || !dn3) { famState.msg = t().needJoin; renderFamilyCard(); return; }
      famRpc('join_family_group', { p_code: code, p_display_name: dn3 });
    };
  }

  /* ---------- mounting ----------
     Sync card -> profile page; family card -> tools page (after the
     local family challenge), falling back to the worship hub. */
  function mount() {
    injectStyle();
    if (!syncBox) {
      var profile = document.querySelector('[data-page="profile"]');
      if (profile) {
        syncBox = document.createElement('div');
        syncBox.id = 'sy-sync-box';
        profile.appendChild(syncBox);
        renderSyncCard();
      }
    }
    if (!famBox) {
      var tools = document.querySelector('[data-page="tools"]');
      var host = tools || document.querySelector('[data-page="worship"]');
      if (host) {
        famBox = document.createElement('div');
        famBox.id = 'sy-family-box';
        host.appendChild(famBox);
        renderFamilyCard();
      }
    }
  }

  /* ---------- auth + change watching ---------- */
  var lastHash = hashOf(snapshot().keys);
  function onUser(u) {
    var changed = (!!u !== !!user) || (u && user && u.id !== user.id);
    user = u || null;
    if (!user) {
      syncState = { status: 'guest', at: null, msg: '' };
      famState = { status: 'guest', group: null, members: [], msg: '', busy: false };
      lastFamHash = '';
      renderSyncCard(); renderFamilyCard();
      return;
    }
    if (changed) {
      lastFamHash = '';
      pullAndMerge().then(function () {
        lastHash = hashOf(snapshot().keys);
      });
      loadFamily();
    }
    renderSyncCard(); renderFamilyCard();
  }

  function boot() {
    mount();
    /* calendar-tools mounts its tools section on DOMContentLoaded too;
       re-check a few times so the family card lands in #/tools. */
    var tries = 0;
    var iv = setInterval(function () {
      mount();
      if ((syncBox && famBox) || ++tries > 20) clearInterval(iv);
    }, 500);

    if (sb) {
      sb.auth.getSession().then(function (r) {
        onUser(r.data.session ? r.data.session.user : null);
      });
      sb.auth.onAuthStateChange(function (_e, session) {
        onUser(session ? session.user : null);
      });
    }
    /* Same-tab localStorage writes fire no event: poll the hash. */
    setInterval(function () {
      if (!user) return;
      var h = hashOf(snapshot().keys);
      if (h !== lastHash) { lastHash = h; schedulePush(); }
    }, 4000);
    window.addEventListener('storage', function () {
      lastHash = hashOf(snapshot().keys);
      schedulePush();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && user &&
          syncState.status !== 'missing') {
        var h = hashOf(snapshot().keys), m = meta();
        if (!(m.userId === user.id && m.hash === h)) pushSnapshot();
      }
    });
    /* Language toggle re-renders without reload. */
    var lastLang = lang();
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (lang() !== lastLang) {
          lastLang = lang(); renderSyncCard(); renderFamilyCard();
        }
      }).observe(document.documentElement,
        { attributes: true, attributeFilter: ['lang', 'dir'] });
    }
  }

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* Test/debug hooks (no UI depends on these). */
  window.ATHAR_SYNC = {
    snapshot: snapshot, mergeIntoLocal: mergeIntoLocal,
    weeklyProgress: weeklyProgress, mondayKey: mondayKey,
    push: pushSnapshot, pull: pullAndMerge, loadFamily: loadFamily
  };
})();
