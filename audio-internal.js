/* ATHAR audio-internal.js — internal-content part 3 (2026-12-19 decision).
   Principle: everything inside the app; an external source is only an
   optional small side button. Open audio only.
   Integration (parent adds ONE line in index.html, after audio-fajr.js):
     <script defer src="audio-internal.js"></script>
   1) #/listen — in-app Quran recitation player (per-ayah audio).
      Audio pattern inspected in hifz.js: it does NOT construct CDN URLs
      itself; it fetches https://api.alquran.cloud/v1/ayah/{s}:{a}/{reciter}
      (and /surah/{s}/{reciter} for downloads) and plays the returned
      data.audio URL, which points at cdn.islamic.network. This file uses
      the same source via /surah/{s}/{reciter} (one request per surah,
      ayahs[].audio + ayahs[].numberInSurah), cached in localStorage.
      Reciters are exactly hifz.js's four editions.
   2) Lesson cards (.af-link in audio-fajr.js): a MutationObserver adds an
      internal primary «استمع» button opening an in-app sheet (title /
      source / description) and demotes the original external link to a
      small optional «المصدر ↗» side button. Lesson recording rights for
      in-app hosting are NOT cleared yet (permission deferred), so the
      sheet says so honestly and contains NO fake player.
   3) Same demotion helper applies to any a[data-external-primary].
   Arabic primary, RTL. Self-contained styles, ai- prefix, design D
   (deep green / gold / cream, matching ATHAR). */
(function () {
  'use strict';
  if (window.__atharAudioInternal) return;
  window.__atharAudioInternal = true;

  var API = 'https://api.alquran.cloud/v1';
  var RECITERS = [
    { id: 'ar.alafasy', name: 'مشاري العفاسي' },
    { id: 'ar.husary', name: 'محمود خليل الحصري' },
    { id: 'ar.minshawi', name: 'محمد صديق المنشاوي' },
    { id: 'ar.abdulbasitmurattal', name: 'عبد الباسط عبد الصمد (مرتل)' }
  ];
  var LS = {
    surahs: 'athar-quran-surahs',          /* shared with quran.js */
    state: 'athar-listen-state',
    audio: function (rid, s) { return 'athar-listen-audio-' + rid + '-' + s; }
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function lsGet(k, f) {
    try { var v = localStorage.getItem(k); return v == null ? f : JSON.parse(v); }
    catch (e) { return f; }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { return false; }
  }
  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  /* ---------------- styles (ai- prefix, design D) ---------------- */
  var css = [
    '.ai-wrap{max-width:760px;margin:0 auto;direction:rtl;text-align:right}',
    '.ai-sub{opacity:.85;line-height:1.9;margin:6px 0 14px}',
    '.ai-sheet{background:linear-gradient(160deg,#052e2b,#065f46);color:#fdf8ea;border:1px solid #c9a227;border-radius:22px;padding:20px 18px;box-shadow:0 14px 34px rgba(5,46,43,.28)}',
    '.ai-sheet h3{margin:0 0 2px;font-family:Amiri,serif;font-size:1.5rem;color:#f3d27a}',
    '.ai-now{opacity:.9;font-size:.95rem;margin:0 0 12px;line-height:1.8}',
    '.ai-ayah-text{font-family:Amiri,serif;font-size:1.55rem;line-height:2.15;text-align:center;background:rgba(253,248,234,.08);border:1px solid rgba(201,162,39,.45);border-radius:16px;padding:14px 16px;margin:0 0 14px;min-height:64px}',
    '.ai-ayah-text.ai-empty{font-family:inherit;font-size:1rem;opacity:.85}',
    '.ai-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:0 0 12px}',
    '.ai-field{flex:1 1 200px;display:flex;flex-direction:column;gap:5px;font-weight:700;font-size:.92rem}',
    '.ai-field select{font:inherit;padding:11px 12px;border-radius:12px;border:1.5px solid rgba(201,162,39,.7);background:#fdf8ea;color:#052e2b;min-height:48px;width:100%}',
    '.ai-controls{display:flex;gap:12px;align-items:center;justify-content:center;margin:6px 0 12px;direction:ltr}',
    '.ai-ctl{width:52px;height:52px;border-radius:50%;border:1.5px solid rgba(201,162,39,.8);background:rgba(253,248,234,.1);color:#fdf8ea;font-size:1.15rem;cursor:pointer;display:grid;place-items:center}',
    '.ai-ctl:active{transform:scale(.96)}',
    '.ai-ctl:disabled{opacity:.4;cursor:default}',
    '.ai-play{width:68px;height:68px;font-size:1.6rem;background:#c9a227;border-color:#f3d27a;color:#052e2b;font-weight:800}',
    '.ai-progress{height:10px;background:rgba(253,248,234,.18);border-radius:999px;overflow:hidden;margin:0 0 6px}',
    '.ai-progress i{display:block;height:100%;width:0;background:linear-gradient(90deg,#c9a227,#f3d27a);border-radius:999px;transition:width .25s linear}',
    '.ai-times{display:flex;justify-content:space-between;font-size:.85rem;opacity:.85;direction:ltr;margin:0 0 10px}',
    '.ai-seek{width:100%;accent-color:#c9a227;min-height:32px;margin:0 0 4px}',
    '.ai-status{line-height:1.9;margin:0 0 10px;min-height:1.9em}',
    '.ai-status.ai-err{color:#ffb4a2}',
    '.ai-attr{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-top:1px solid rgba(201,162,39,.4);padding-top:12px;font-size:.88rem;opacity:.95;line-height:1.8}',
    '.ai-source-btn{display:inline-flex;align-items:center;gap:4px;font-size:.82rem;font-weight:700;color:#065f46;background:transparent;border:1.5px solid rgba(6,95,70,.45);border-radius:999px;padding:5px 13px;text-decoration:none;min-height:34px;white-space:nowrap}',
    '.ai-source-btn:active{transform:scale(.97)}',
    '.ai-sheet .ai-source-btn{color:#f3d27a;border-color:rgba(201,162,39,.65)}',
    '.ai-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}',
    '.ai-listen-btn{display:inline-flex;align-items:center;gap:7px;background:#065f46;color:#fff;border:1px solid #c9a227;border-radius:999px;padding:9px 22px;font:inherit;font-weight:800;cursor:pointer;min-height:44px}',
    '.ai-listen-btn:active{transform:scale(.98)}',
    '.ai-overlay{position:fixed;inset:0;background:rgba(5,46,43,.62);z-index:90;display:none;align-items:flex-end;justify-content:center;padding:0}',
    '.ai-overlay.ai-open{display:flex}',
    '@media(min-width:640px){.ai-overlay{align-items:center;padding:20px}}',
    '.ai-modal{background:#fdf8ea;color:#243b32;direction:rtl;text-align:right;width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:22px 22px 0 0;border:1px solid #c9a227;padding:20px 18px calc(20px + env(safe-area-inset-bottom));box-shadow:0 -12px 40px rgba(0,0,0,.3)}',
    '@media(min-width:640px){.ai-modal{border-radius:22px}}',
    '.ai-modal h3{margin:0 0 4px;font-size:1.25rem;color:#052e2b;line-height:1.6}',
    '.ai-modal .ai-src{color:#065f46;font-weight:700;margin:0 0 8px;line-height:1.8}',
    '.ai-modal .ai-desc{line-height:1.95;margin:0 0 12px;opacity:.92}',
    '.ai-note{background:rgba(201,162,39,.14);border:1px solid rgba(201,162,39,.55);border-radius:14px;padding:12px 14px;line-height:1.95;font-size:.94rem;margin:0 0 14px}',
    '.ai-modal-head{display:flex;gap:10px;align-items:flex-start;justify-content:space-between}',
    '.ai-close{flex:none;width:42px;height:42px;border-radius:50%;border:1.5px solid rgba(6,95,70,.4);background:transparent;color:#065f46;font-size:1.05rem;cursor:pointer}',
    '.ai-modal-foot{display:flex;gap:10px;align-items:center;flex-wrap:wrap}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'ai-style';
  style.textContent = css;
  document.head.appendChild(style);

  /* ============ 1) Quran recitation player (#/listen) ============ */
  var saved = lsGet(LS.state, {}) || {};
  var state = {
    surah: Math.min(114, Math.max(1, parseInt(saved.surah, 10) || 1)),
    reciter: RECITERS.some(function (r) { return r.id === saved.reciter; })
      ? saved.reciter : 'ar.alafasy',
    ayah: Math.max(1, parseInt(saved.ayah, 10) || 1)
  };
  var surahData = null;      /* {number,name,englishName,numberOfAyahs,ayahs:[{n,audio,text}]} */
  var surahList = null;      /* 114 metas, for select labels */
  var loadToken = 0;
  var audio = new Audio();
  audio.preload = 'auto';
  var preloadEl = new Audio();
  preloadEl.preload = 'auto';

  var page = el('section', 'section page');
  page.setAttribute('data-page', 'listen');
  page.setAttribute('dir', 'rtl');

  var wrap = el('div', 'ai-wrap');
  wrap.appendChild(el('h2', null, '🎧 استمع داخل التطبيق'));
  wrap.appendChild(el('p', 'ai-sub',
    'تلاوة القرآن الكريم آيةً آية داخل أَثَر مباشرة — اختر السورة والقارئ واستمع دون مغادرة التطبيق.'));

  var sheet = el('div', 'ai-sheet');
  var titleEl = el('h3', null, 'التلاوة');
  var nowEl = el('p', 'ai-now', '');
  var textEl = el('p', 'ai-ayah-text ai-empty', 'اختر سورة ثم اضغط تشغيل.');
  sheet.appendChild(titleEl);
  sheet.appendChild(nowEl);
  sheet.appendChild(textEl);

  var row = el('div', 'ai-row');
  var surahField = el('label', 'ai-field', 'السورة');
  var surahSel = document.createElement('select');
  surahSel.id = 'ai-surah';
  surahSel.setAttribute('aria-label', 'اختر السورة');
  for (var i = 1; i <= 114; i++) {
    var o = document.createElement('option');
    o.value = String(i);
    o.textContent = 'سورة ' + i;
    surahSel.appendChild(o);
  }
  surahSel.value = String(state.surah);
  surahField.appendChild(surahSel);
  var reciterField = el('label', 'ai-field', 'القارئ');
  var reciterSel = document.createElement('select');
  reciterSel.id = 'ai-reciter';
  reciterSel.setAttribute('aria-label', 'اختر القارئ');
  RECITERS.forEach(function (r) {
    var op = document.createElement('option');
    op.value = r.id;
    op.textContent = r.name;
    reciterSel.appendChild(op);
  });
  reciterSel.value = state.reciter;
  reciterField.appendChild(reciterSel);
  row.appendChild(surahField);
  row.appendChild(reciterField);
  sheet.appendChild(row);

  var seek = document.createElement('input');
  seek.type = 'range';
  seek.className = 'ai-seek';
  seek.min = '1'; seek.max = '1'; seek.step = '1'; seek.value = '1';
  seek.setAttribute('aria-label', 'الانتقال إلى آية');
  sheet.appendChild(seek);

  var progress = el('div', 'ai-progress', '<i></i>');
  var progressBar = progress.firstChild;
  sheet.appendChild(progress);
  var times = el('div', 'ai-times', '<span>0:00</span><span>0:00</span>');
  sheet.appendChild(times);

  var controls = el('div', 'ai-controls');
  var prevBtn = el('button', 'ai-ctl', '⏮');
  prevBtn.type = 'button'; prevBtn.title = 'الآية السابقة';
  prevBtn.setAttribute('aria-label', 'الآية السابقة');
  var playBtn = el('button', 'ai-ctl ai-play', '▶');
  playBtn.type = 'button'; playBtn.title = 'تشغيل / إيقاف مؤقت';
  playBtn.setAttribute('aria-label', 'تشغيل أو إيقاف مؤقت');
  var nextBtn = el('button', 'ai-ctl', '⏭');
  nextBtn.type = 'button'; nextBtn.title = 'الآية التالية';
  nextBtn.setAttribute('aria-label', 'الآية التالية');
  controls.appendChild(prevBtn);
  controls.appendChild(playBtn);
  controls.appendChild(nextBtn);
  sheet.appendChild(controls);

  var statusEl = el('p', 'ai-status', '');
  statusEl.setAttribute('role', 'status');
  sheet.appendChild(statusEl);

  var attr = el('div', 'ai-attr');
  attr.appendChild(el('span', null,
    'الصوت: تلاوة مفتوحة عبر AlQuran Cloud (ملفات cdn.islamic.network) — تُبثّ داخل التطبيق ولا تُنسخ عندنا.'));
  var srcBtn = el('a', 'ai-source-btn', 'المصدر ↗');
  srcBtn.href = 'https://alquran.cloud';
  srcBtn.target = '_blank';
  srcBtn.rel = 'noopener noreferrer';
  attr.appendChild(srcBtn);
  sheet.appendChild(attr);

  wrap.appendChild(sheet);
  page.appendChild(wrap);

  function reciterName(id) {
    var r = RECITERS.filter(function (x) { return x.id === (id || state.reciter); })[0];
    return r ? r.name : '';
  }
  function saveState() { lsSet(LS.state, state); }
  function setStatus(msg, isErr) {
    statusEl.textContent = msg || '';
    statusEl.className = 'ai-status' + (isErr ? ' ai-err' : '');
  }
  function totalAyahs() { return surahData ? surahData.ayahs.length : 0; }
  function currentAyah() {
    if (!surahData) return null;
    return surahData.ayahs[state.ayah - 1] || null;
  }

  function renderPlayer() {
    var meta = surahList && surahList[state.surah - 1];
    var name = (surahData && surahData.name) || (meta && meta.name) || ('سورة ' + state.surah);
    titleEl.textContent = name;
    var total = totalAyahs() || (meta && meta.numberOfAyahs) || 0;
    nowEl.textContent = reciterName() +
      (total ? ' · الآية ' + state.ayah + ' من ' + total : '');
    var cur = currentAyah();
    if (cur && cur.text) {
      textEl.textContent = cur.text + ' ﴿' + cur.n + '﴾';
      textEl.className = 'ai-ayah-text';
    } else if (surahData) {
      textEl.textContent = 'الآية ' + state.ayah;
      textEl.className = 'ai-ayah-text ai-empty';
    }
    seek.max = String(Math.max(1, total || 1));
    seek.value = String(state.ayah);
    seek.disabled = !surahData;
    prevBtn.disabled = !surahData || state.ayah <= 1;
    nextBtn.disabled = !surahData || state.ayah >= totalAyahs();
    playBtn.textContent = (!audio.paused && !audio.ended) ? '❚❚' : '▶';
    if ('mediaSession' in navigator && window.MediaMetadata) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: name + ' · الآية ' + state.ayah,
          artist: reciterName(),
          album: 'أَثَر — استمع داخل التطبيق'
        });
      } catch (e) { /* optional */ }
    }
  }

  function apiFetch(path) {
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
    return fetch(API + path, ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (res) {
        if (timer) clearTimeout(timer);
        return res.json().catch(function () { return null; }).then(function (body) {
          if (!res.ok || !body || body.code !== 200 || !body.data)
            throw new Error('api ' + res.status);
          return body.data;
        });
      }, function (err) { if (timer) clearTimeout(timer); throw err; });
  }

  function loadSurahList() {
    var cached = lsGet(LS.surahs, null);
    if (Array.isArray(cached) && cached.length === 114) {
      surahList = cached;
      labelSurahOptions();
      return Promise.resolve(cached);
    }
    return apiFetch('/surah').then(function (data) {
      if (!Array.isArray(data) || data.length !== 114) throw new Error('bad list');
      surahList = data;
      lsSet(LS.surahs, data);
      labelSurahOptions();
      return data;
    }).catch(function () { return null; /* numeric labels still work */ });
  }
  function labelSurahOptions() {
    if (!surahList) return;
    Array.prototype.forEach.call(surahSel.options, function (op) {
      var m = surahList[parseInt(op.value, 10) - 1];
      if (m) op.textContent = m.number + '. ' + m.name +
        (m.englishName ? ' · ' + m.englishName : '');
    });
    renderPlayer();
  }

  /* Same endpoint family hifz.js uses for downloads:
     GET /surah/{s}/{reciter} -> data.ayahs[].audio (cdn.islamic.network),
     ayahs ordered by numberInSurah starting at 1. */
  function loadSurahAudio(s, rid) {
    var key = LS.audio(rid, s);
    var cached = lsGet(key, null);
    if (cached && Array.isArray(cached.ayahs) && cached.ayahs.length &&
        cached.ayahs.every(function (a) { return a && a.audio; }))
      return Promise.resolve(cached);
    return apiFetch('/surah/' + s + '/' + rid).then(function (data) {
      if (!data || !Array.isArray(data.ayahs) || !data.ayahs.length)
        throw new Error('bad surah audio');
      var out = {
        number: data.number || s,
        name: data.name || '',
        englishName: data.englishName || '',
        numberOfAyahs: data.numberOfAyahs || data.ayahs.length,
        ayahs: data.ayahs.map(function (a, idx) {
          return {
            n: a.numberInSurah || (idx + 1),
            audio: a.audio || '',
            text: a.text || ''
          };
        })
      };
      if (!out.ayahs.some(function (a) { return a.audio; }))
        throw new Error('no audio urls');
      lsSet(key, out); /* best-effort cache; quota failure is fine */
      return out;
    });
  }

  function ensureLoaded() {
    var token = ++loadToken;
    var s = state.surah, rid = state.reciter;
    setStatus('جارٍ تجهيز التلاوة…');
    return loadSurahAudio(s, rid).then(function (data) {
      if (token !== loadToken) return null; /* superseded */
      surahData = data;
      if (state.ayah > data.ayahs.length) state.ayah = 1;
      saveState();
      setStatus('');
      renderPlayer();
      return data;
    }).catch(function () {
      if (token !== loadToken) return null;
      surahData = null;
      setStatus('تعذّر تحميل التلاوة. تحقق من الاتصال ثم اضغط تشغيل للمحاولة مجددًا.', true);
      renderPlayer();
      return null;
    });
  }

  function playAyah(n) {
    if (!surahData) {
      return ensureLoaded().then(function (d) { if (d) playAyah(n); });
    }
    state.ayah = Math.min(totalAyahs(), Math.max(1, n));
    var cur = currentAyah();
    saveState();
    renderPlayer();
    if (!cur || !cur.audio) {
      setStatus('لا يوجد ملف صوت لهذه الآية عند هذا القارئ.', true);
      return Promise.resolve();
    }
    if (audio.dataset.aiSrc !== cur.audio) {
      audio.src = cur.audio;
      audio.dataset.aiSrc = cur.audio;
    }
    setStatus('');
    var p = audio.play();
    if (p && p.catch) p.catch(function () {
      setStatus('تعذّر تشغيل الصوت. تحقق من الاتصال ثم حاول مجددًا.', true);
      renderPlayer();
    });
    /* Preload next ayah for a gapless-ish transition. */
    var nxt = surahData.ayahs[state.ayah];
    if (nxt && nxt.audio) preloadEl.src = nxt.audio;
    renderPlayer();
    return Promise.resolve();
  }

  playBtn.addEventListener('click', function () {
    if (!audio.paused && !audio.ended) { audio.pause(); renderPlayer(); return; }
    if (surahData && audio.dataset.aiSrc &&
        currentAyah() && audio.dataset.aiSrc === currentAyah().audio &&
        audio.currentTime > 0 && !audio.ended) {
      var p = audio.play();
      if (p && p.catch) p.catch(function () { playAyah(state.ayah); });
      renderPlayer();
      return;
    }
    playAyah(state.ayah);
  });
  prevBtn.addEventListener('click', function () {
    if (state.ayah > 1) playAyah(state.ayah - 1);
  });
  nextBtn.addEventListener('click', function () {
    if (state.ayah < totalAyahs()) playAyah(state.ayah + 1);
  });
  seek.addEventListener('change', function () {
    var n = parseInt(seek.value, 10) || 1;
    if (!audio.paused) playAyah(n);
    else {
      state.ayah = n;
      audio.pause();
      audio.removeAttribute('src');
      delete audio.dataset.aiSrc;
      saveState();
      renderPlayer();
    }
  });
  surahSel.addEventListener('change', function () {
    state.surah = parseInt(surahSel.value, 10) || 1;
    state.ayah = 1;
    surahData = null;
    audio.pause(); audio.removeAttribute('src'); delete audio.dataset.aiSrc;
    saveState(); renderPlayer(); ensureLoaded();
  });
  reciterSel.addEventListener('change', function () {
    state.reciter = reciterSel.value;
    surahData = null;
    audio.pause(); audio.removeAttribute('src'); delete audio.dataset.aiSrc;
    saveState(); renderPlayer(); ensureLoaded();
  });

  audio.addEventListener('ended', function () {
    if (state.ayah < totalAyahs()) playAyah(state.ayah + 1);
    else { setStatus('انتهت السورة. تقبّل الله.'); renderPlayer(); }
  });
  audio.addEventListener('play', renderPlayer);
  audio.addEventListener('pause', renderPlayer);
  audio.addEventListener('timeupdate', function () {
    var d = audio.duration || 0, t = audio.currentTime || 0;
    progressBar.style.width = (d ? Math.min(100, (t / d) * 100) : 0) + '%';
    times.children[0].textContent = fmtTime(t);
    times.children[1].textContent = fmtTime(d);
  });
  audio.addEventListener('error', function () {
    if (!audio.src) return;
    setStatus('تعذّر تشغيل صوت هذه الآية. جرّب الآية التالية أو تحقق من الاتصال.', true);
    renderPlayer();
  });
  if ('mediaSession' in navigator && navigator.mediaSession.setActionHandler) {
    try {
      navigator.mediaSession.setActionHandler('play', function () { playAyah(state.ayah); });
      navigator.mediaSession.setActionHandler('pause', function () { audio.pause(); });
      navigator.mediaSession.setActionHandler('previoustrack', function () {
        if (state.ayah > 1) playAyah(state.ayah - 1);
      });
      navigator.mediaSession.setActionHandler('nexttrack', function () {
        if (state.ayah < totalAyahs()) playAyah(state.ayah + 1);
      });
    } catch (e) { /* optional */ }
  }

  /* ============ 2+3) Lesson / external-primary demotion ============ */
  var overlay = el('div', 'ai-overlay');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  var modal = el('div', 'ai-modal');
  overlay.appendChild(modal);
  var lastFocus = null;

  function closeSheet() {
    overlay.classList.remove('ai-open');
    modal.innerHTML = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeSheet();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('ai-open')) closeSheet();
  });

  function openLessonSheet(info) {
    lastFocus = document.activeElement;
    modal.innerHTML = '';
    var head = el('div', 'ai-modal-head');
    head.appendChild(el('h3', null, esc(info.title || 'درس صوتي')));
    var close = el('button', 'ai-close', '✕');
    close.type = 'button';
    close.setAttribute('aria-label', 'إغلاق');
    close.addEventListener('click', closeSheet);
    head.appendChild(close);
    modal.appendChild(head);
    if (info.source)
      modal.appendChild(el('p', 'ai-src', 'المصدر: ' + esc(info.source)));
    if (info.desc)
      modal.appendChild(el('p', 'ai-desc', esc(info.desc)));
    modal.appendChild(el('p', 'ai-note',
      'تنبيه صادق: التسجيل نفسه غير مستضاف داخل أَثَر بعد، لأن حقوق إعادة نشر ' +
      'هذه الدروس واستضافتها داخل التطبيق لم تُحسم بعد وإذن الاستضافة مؤجّل. ' +
      'لذلك لا نضع مشغّلًا وهميًا هنا؛ الاستماع الفعلي حاليًا عند المصدر الرسمي ' +
      'من الزر الصغير أسفل هذه البطاقة، إلى أن تُحسم الحقوق ويُشغَّل داخل التطبيق.'));
    var foot = el('div', 'ai-modal-foot');
    if (info.url) {
      var a = el('a', 'ai-source-btn', 'المصدر ↗');
      a.href = info.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      foot.appendChild(a);
    }
    modal.appendChild(foot);
    overlay.classList.add('ai-open');
    close.focus();
  }

  function lessonInfo(link) {
    var card = link.closest
      ? (link.closest('.af-card') || link.closest('article') ||
         link.closest('[data-external-card]') || link.parentElement)
      : link.parentElement;
    function pick(sel) {
      var n = card && card.querySelector ? card.querySelector(sel) : null;
      return n ? n.textContent.replace(/\s+/g, ' ').trim() : '';
    }
    var source = link.getAttribute('data-source') ||
      pick('.af-src').replace(/^المصدر:\s*/, '');
    return {
      title: link.getAttribute('data-title') || pick('h3') || pick('h4') ||
        (link.textContent || '').replace(/\s+/g, ' ').trim(),
      source: source,
      desc: link.getAttribute('data-desc') || pick('.af-desc') || pick('p'),
      url: link.href || link.getAttribute('href') || ''
    };
  }

  function demote(link) {
    if (!link || link.getAttribute('data-ai-done') === '1') return;
    if (!link.parentNode) return;
    link.setAttribute('data-ai-done', '1');
    var info = lessonInfo(link);
    /* Demote the original external link to a small optional side button. */
    link.classList.remove('af-link');
    link.classList.add('ai-source-btn');
    link.textContent = 'المصدر ↗';
    if (!link.getAttribute('target')) link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.title = 'فتح صفحة المصدر الرسمي (اختياري)';
    /* Internal primary button opens the in-app sheet. */
    var btn = el('button', 'ai-listen-btn', '▶ استمع');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'استمع: ' + (info.title || 'درس صوتي'));
    btn.addEventListener('click', function () { openLessonSheet(info); });
    var actions = el('span', 'ai-actions');
    link.parentNode.insertBefore(actions, link);
    actions.appendChild(btn);
    actions.appendChild(link);
  }

  function scanExternal(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('.af-link, a[data-external-primary]')
      .forEach(function (link) { demote(link); });
    if (root && root.nodeType === 1 && root.matches &&
        root.matches('.af-link, a[data-external-primary]')) demote(root);
  }

  /* ============ tile + routing ============ */
  function headphonesIcon() {
    return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#065f46" stroke-width="1.8" aria-hidden="true">' +
      '<path d="M4 15v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="7" rx="1.5"/>' +
      '<rect x="17" y="14" width="4" height="7" rx="1.5"/><path d="M19 21a3 3 0 0 1-3 2h-2"/></svg>';
  }
  function addTile() {
    var worship = document.querySelector('#worship .hub-tiles');
    if (!worship || worship.querySelector('[data-ai-tile="listen"]')) return;
    var a = el('a', 'home-tile');
    a.href = '#/listen';
    a.setAttribute('data-ai-tile', 'listen');
    a.innerHTML = '<span class="home-tile-ic">' + headphonesIcon() + '</span>' +
      '<strong>استمع داخل التطبيق</strong><small>تلاوة القرآن آيةً آية دون مغادرة أَثَر</small>';
    worship.appendChild(a);
  }

  function route() {
    var parts = (location.hash || '').replace(/^#\/?/, '').split('/');
    if (parts[0] !== 'listen') { page.classList.remove('active'); return; }
    var s = parseInt(parts[1], 10);
    if (s >= 1 && s <= 114 && s !== state.surah) {
      state.surah = s; state.ayah = 1; surahData = null;
      surahSel.value = String(s);
      saveState();
    }
    document.querySelectorAll('[data-page]').forEach(function (p) {
      p.classList.remove('active');
    });
    page.classList.add('active');
    document.title = 'استمع داخل التطبيق · أَثَر';
    addTile();
    renderPlayer();
    if (!surahData) ensureLoaded();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function init() {
    var host = document.querySelector('main') || document.body;
    host.appendChild(page);
    document.body.appendChild(overlay);
    addTile();
    scanExternal(document);
    loadSurahList();
    renderPlayer();
    if ('MutationObserver' in window) {
      var observer = new MutationObserver(function (mutations) {
        mutations.forEach(function (m) {
          m.addedNodes.forEach(function (n) {
            if (n.nodeType === 1) scanExternal(n);
          });
        });
        addTile();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
    window.addEventListener('hashchange', function () {
      /* Defer so app.js applyRoute runs first regardless of script order. */
      setTimeout(route, 0);
    });
    route();
  }

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', init);
  else init();
})();
