/* ATHAR audio-fajr.js — level-2 features 8+9 (single-file, self-contained).
   Integration: add ONE line after app.js in index.html:
     <script src="audio-fajr.js"></script>
   8) Audio lessons library (#/audio-lessons, tile in #learn hub):
      curated EXTERNAL links only — no audio is hosted or copied here.
      Every URL below was verified live with curl on 2026-12-19 and
      returned HTTP 200 (13/13). dorar.net returned 403 to curl and
      shamela.ws has no audio section, so both were excluded.
   9) 40-day Fajr challenge (#/fajr40, tile in #worship hub):
      start date, daily check-in (congregation/home), 40-dot chain,
      badges at 7/14/21/30/40, honest missed-day reset/continue choice,
      shareable progress card (canvas), all in localStorage.
   Static Arabic RTL. */
(function () {
  'use strict';
  if (window.__atharAudioFajr) return;
  window.__atharAudioFajr = true;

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

  /* ---------------- styles (af- prefix) ---------------- */
  var css = [
    '.af-wrap{max-width:760px;margin:0 auto;direction:rtl;text-align:right}',
    '.af-sub{opacity:.85;line-height:1.9;margin:6px 0 14px}',
    '.af-note{background:rgba(201,162,39,.12);border:1px solid rgba(201,162,39,.45);border-radius:12px;padding:10px 14px;line-height:1.9;font-size:.92rem;margin:0 0 14px}',
    '.af-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px}',
    '.af-chip{border:1.5px solid #065f46;background:transparent;color:inherit;border-radius:999px;padding:7px 16px;font:inherit;font-weight:700;cursor:pointer;min-height:40px}',
    '.af-chip.af-on{background:#065f46;color:#fff;border-color:#c9a227}',
    '.af-card{background:rgba(6,95,70,.05);border:1px solid rgba(6,95,70,.22);border-inline-start:4px solid #c9a227;border-radius:14px;padding:16px;margin:0 0 12px}',
    '.af-card h3{margin:0 0 4px;font-size:1.08rem}',
    '.af-src{color:#065f46;font-weight:700;font-size:.9rem;margin:0 0 6px}',
    '.af-desc{line-height:1.9;margin:0 0 10px;opacity:.9}',
    '.af-link{display:inline-flex;align-items:center;gap:6px;background:#065f46;color:#fff;border:1px solid #c9a227;border-radius:999px;padding:9px 20px;font-weight:700;text-decoration:none;min-height:42px}',
    '.af-link:active{transform:scale(.98)}',
    '.af-cat{font-family:Amiri,serif;color:#065f46;margin:20px 0 10px;font-size:1.25rem}',
    '.af-stats{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 14px}',
    '.af-stat{flex:1 1 100px;background:rgba(6,95,70,.06);border:1px solid rgba(6,95,70,.2);border-radius:14px;padding:12px;text-align:center}',
    '.af-stat b{display:block;font-size:1.5rem;color:#065f46}',
    '.af-stat span{font-size:.85rem;opacity:.85}',
    '.af-chain{display:grid;grid-template-columns:repeat(8,1fr);gap:8px;margin:6px 0 16px}',
    '@media(min-width:560px){.af-chain{grid-template-columns:repeat(10,1fr)}}',
    '.af-dot{aspect-ratio:1;border-radius:50%;display:grid;place-items:center;font-size:.8rem;font-weight:700;border:2px solid rgba(6,95,70,.3);color:rgba(0,0,0,.45);background:transparent}',
    '.af-dot.af-jamaah{background:#c9a227;border-color:#92600a;color:#fff}',
    '.af-dot.af-home{background:#065f46;border-color:#065f46;color:#fff}',
    '.af-dot.af-missed{background:rgba(180,40,40,.12);border-color:#b42828;color:#b42828}',
    '.af-dot.af-today{outline:3px solid rgba(201,162,39,.65);outline-offset:2px}',
    '.af-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:.85rem;margin:0 0 16px;opacity:.9}',
    '.af-legend i{display:inline-block;width:14px;height:14px;border-radius:50%;vertical-align:-2px;margin-inline-end:5px}',
    '.af-btns{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 14px}',
    '.af-btn{border:1.5px solid #065f46;background:transparent;color:inherit;border-radius:999px;padding:11px 22px;font:inherit;font-weight:700;cursor:pointer;min-height:46px}',
    '.af-btn.af-gold{background:#c9a227;border-color:#92600a;color:#fff}',
    '.af-btn.af-green{background:#065f46;color:#fff;border-color:#c9a227}',
    '.af-btn.af-danger{border-color:#b42828;color:#b42828}',
    '.af-btn:disabled{opacity:.45;cursor:default}',
    '.af-badges{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 16px}',
    '.af-badge{flex:1 1 96px;text-align:center;border:1.5px dashed rgba(6,95,70,.4);border-radius:14px;padding:12px 6px;opacity:.55}',
    '.af-badge.af-earned{border:1.5px solid #c9a227;background:rgba(201,162,39,.14);opacity:1}',
    '.af-badge b{display:block;font-size:1.3rem;color:#92600a}',
    '.af-badge span{font-size:.82rem}',
    '.af-alert{background:rgba(180,40,40,.08);border:1px solid rgba(180,40,40,.4);border-radius:14px;padding:14px 16px;line-height:1.9;margin:0 0 14px}',
    '.af-done{background:rgba(6,95,70,.1);border:1px solid #065f46;border-radius:14px;padding:14px 16px;line-height:1.9;margin:0 0 14px}',
    '.af-date{font:inherit;padding:10px 14px;border-radius:12px;border:1.5px solid rgba(6,95,70,.4);background:transparent;color:inherit;min-height:46px}',
    '.af-canvas{width:100%;max-width:420px;display:block;margin:0 auto 14px;border-radius:16px;border:1px solid rgba(6,95,70,.3)}',
    '.af-h{font-family:Amiri,serif;color:#065f46;margin:22px 0 10px;font-size:1.25rem}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'af-style';
  style.textContent = css;
  document.head.appendChild(style);

  /* ============ 8) Audio lessons library (external links only) ============
     All 13 URLs verified live via curl 2026-12-19 -> HTTP 200.
     Sources: official Bin Baz site, official Bin Uthaymeen site,
     IslamWeb audio library. Titles are the source pages' own titles. */
  var CATS = [
    { id: 'aqidah', name: 'العقيدة' },
    { id: 'fiqh', name: 'الفقه' },
    { id: 'seerah', name: 'السيرة النبوية' },
    { id: 'adhkar', name: 'الأدعية والأذكار' }
  ];
  var LESSONS = [
    { cat: 'aqidah', title: 'شرح كتاب التوحيد',
      source: 'الموقع الرسمي للشيخ ابن باز — المكتبة الصوتية',
      desc: 'سلسلة دروس صوتية في شرح كتاب التوحيد للإمام محمد بن عبد الوهاب رحمه الله.',
      url: 'https://binbaz.org.sa/audios/series/83/%D8%B4%D8%B1%D8%AD-%D9%83%D8%AA%D8%A7%D8%A8-%D8%A7%D9%84%D8%AA%D9%88%D8%AD%D9%8A%D8%AF' },
    { cat: 'aqidah', title: 'شرح العقيدة الطحاوية',
      source: 'الموقع الرسمي للشيخ ابن باز — المكتبة الصوتية',
      desc: 'سلسلة صوتية في شرح متن العقيدة الطحاوية.',
      url: 'https://binbaz.org.sa/audios/series/51/%D8%B4%D8%B1%D8%AD-%D8%A7%D9%84%D8%B9%D9%82%D9%8A%D8%AF%D8%A9-%D8%A7%D9%84%D8%B7%D8%AD%D8%A7%D9%88%D9%8A%D8%A9' },
    { cat: 'aqidah', title: 'قسم العقيدة — دروس صوتية',
      source: 'الموقع الرسمي للشيخ ابن باز',
      desc: 'كل المواد الصوتية المصنفة تحت باب العقيدة في موقع الشيخ ابن باز رحمه الله.',
      url: 'https://binbaz.org.sa/categories/objective/204/audio' },
    { cat: 'fiqh', title: 'شرح بلوغ المرام (الشرح الأول)',
      source: 'الموقع الرسمي للشيخ ابن باز — المكتبة الصوتية',
      desc: 'سلسلة صوتية في شرح بلوغ المرام من أدلة الأحكام للحافظ ابن حجر رحمه الله.',
      url: 'https://binbaz.org.sa/audios/series/1/%D8%B4%D8%B1%D8%AD-%D8%A8%D9%84%D9%88%D8%BA-%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D9%85-%D8%A7%D9%84%D8%B4%D8%B1%D8%AD-%D8%A7%D9%84%D8%A7%D9%88%D9%84' },
    { cat: 'fiqh', title: 'القراءة في الصلاة — دروس صوتية',
      source: 'الموقع الرسمي للشيخ ابن باز',
      desc: 'مواد صوتية في أحكام القراءة في الصلاة من موقع الشيخ ابن باز رحمه الله.',
      url: 'https://binbaz.org.sa/categories/fiqhi/34/audio' },
    { cat: 'fiqh', title: 'المكتبة الصوتية للشيخ ابن عثيمين',
      source: 'الموقع الرسمي للشيخ محمد بن صالح العثيمين',
      desc: 'شروح علمية صوتية، منها شرح زاد المستقنع في الفقه وغيره من الشروح.',
      url: 'https://binothaimeen.net/ar/voice_library' },
    { cat: 'seerah', title: 'نور اليقين في سيرة سيد المرسلين',
      source: 'الموقع الرسمي للشيخ محمد بن صالح العثيمين — المكتبة الصوتية',
      desc: 'شرح صوتي لكتاب نور اليقين في السيرة النبوية.',
      url: 'https://binothaimeen.net/ar/voice_library/sectionDetails/%D8%A7%D9%84%D8%B4%D8%B1%D9%88%D8%AD%D8%A7%D8%AA%20%D8%A7%D9%84%D8%B9%D9%84%D9%85%D9%8A%D8%A9/%D8%A7%D9%84%D8%B3%D9%8A%D8%B1%D8%A9%20%D8%A7%D9%84%D9%86%D8%A8%D9%88%D9%8A%D8%A9/%D9%86%D9%88%D8%B1%20%D8%A7%D9%84%D9%8A%D9%82%D9%8A%D9%86/c7857feb-1907-427b-8147-643545ec00ca/%D9%86%D9%88%D8%B1%20%D8%A7%D9%84%D9%8A%D9%82%D9%8A%D9%86' },
    { cat: 'seerah', title: 'سلسلة السيرة النبوية — الشيخ صالح المغامسي',
      source: 'صوتيات إسلام ويب',
      desc: 'دروس صوتية مفرغة في التعليق على الدرة المضيئة في السيرة النبوية للمقدسي رحمه الله.',
      url: 'https://audio.islamweb.net/audio/lectures/fullcontent/193665' },
    { cat: 'seerah', title: 'قسم التاريخ والسيرة — دروس صوتية',
      source: 'الموقع الرسمي للشيخ ابن باز',
      desc: 'كل المواد الصوتية المصنفة تحت باب التاريخ والسيرة في موقع الشيخ ابن باز رحمه الله.',
      url: 'https://binbaz.org.sa/categories/objective/243/audio' },
    { cat: 'adhkar', title: 'أذكار الصباح من الكتاب والسنة',
      source: 'صوتيات إسلام ويب',
      desc: 'تسجيل صوتي لأذكار الصباح من الكتاب والسنة.',
      url: 'https://audio.islamweb.net/audio/info/670861' },
    { cat: 'adhkar', title: 'أذكار المساء من الكتاب والسنة',
      source: 'صوتيات إسلام ويب',
      desc: 'تسجيل صوتي لأذكار المساء من الكتاب والسنة.',
      url: 'https://audio.islamweb.net/audio/info/670862' },
    { cat: 'adhkar', title: 'قسم الأدعية والأذكار — دروس صوتية',
      source: 'الموقع الرسمي للشيخ ابن باز',
      desc: 'كل المواد الصوتية المصنفة تحت باب الأدعية والأذكار في موقع الشيخ ابن باز رحمه الله.',
      url: 'https://binbaz.org.sa/categories/objective/239/audio' },
    { cat: 'adhkar', title: 'أدعية وأذكار — مكتبة صوتية',
      source: 'صوتيات إسلام ويب',
      desc: 'قسم الأدعية والأذكار الصوتية في مكتبة إسلام ويب الصوتية.',
      url: 'https://audio.islamweb.net/audio/dua/%D8%A3%D8%AF%D8%B9%D9%8A%D8%A9-%D9%88-%D8%A3%D8%B0%D9%83%D8%A7%D8%B1' }
  ];

  var audioPage = el('section', 'section page');
  audioPage.setAttribute('data-page', 'audio-lessons');
  audioPage.setAttribute('dir', 'rtl');
  var audioFilter = 'all';

  function renderAudio() {
    var wrap = el('div', 'af-wrap');
    wrap.appendChild(el('h2', null, 'مكتبة الدروس الصوتية'));
    wrap.appendChild(el('p', 'af-sub',
      'دروس صوتية مختارة من مصادر رسمية موثوقة: موقع الشيخ ابن باز، وموقع الشيخ ابن عثيمين، وصوتيات إسلام ويب.'));
    wrap.appendChild(el('p', 'af-note',
      'تنبيه صادق: أَثَر لا يستضيف أي ملف صوتي هنا. كل زر يفتح صفحة الدرس في موقع المصدر الرسمي نفسه، ' +
      'وهناك تستمع وتحمّل حسب شروط ذلك الموقع. تم التحقق من عمل كل رابط بتاريخ ١٩ ديسمبر ٢٠٢٦.'));

    var chips = el('div', 'af-chips');
    [{ id: 'all', name: 'الكل' }].concat(CATS).forEach(function (c) {
      var b = el('button', 'af-chip' + (audioFilter === c.id ? ' af-on' : ''), esc(c.name));
      b.type = 'button';
      b.addEventListener('click', function () { audioFilter = c.id; renderAudio(); });
      chips.appendChild(b);
    });
    wrap.appendChild(chips);

    CATS.forEach(function (c) {
      if (audioFilter !== 'all' && audioFilter !== c.id) return;
      wrap.appendChild(el('h3', 'af-cat', esc(c.name)));
      LESSONS.filter(function (l) { return l.cat === c.id; }).forEach(function (l) {
        var card = el('article', 'af-card');
        card.appendChild(el('h3', null, esc(l.title)));
        card.appendChild(el('p', 'af-src', 'المصدر: ' + esc(l.source)));
        card.appendChild(el('p', 'af-desc', esc(l.desc)));
        var a = el('a', 'af-link', 'استمع في موقع المصدر ↗');
        a.href = l.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        card.appendChild(a);
        wrap.appendChild(card);
      });
    });

    audioPage.innerHTML = '';
    audioPage.appendChild(wrap);
  }

  /* ============ 9) 40-day Fajr challenge ============ */
  var KEY = 'athar-fajr40';
  var BADGES = [
    { days: 7, name: 'أسبوع الفجر' },
    { days: 14, name: 'أسبوعان' },
    { days: 21, name: 'ثلاثة أسابيع' },
    { days: 30, name: 'شهر كامل' },
    { days: 40, name: 'الأربعون' }
  ];

  function dayKey(d) {
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }
  function parseKey(k) {
    var p = String(k || '').split('-').map(Number);
    return p.length === 3 && p[0] ? new Date(p[0], p[1] - 1, p[2]) : null;
  }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function diffDays(a, b) { /* whole days from a to b, local dates */
    return Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) -
      new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
  }
  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v && v.start && v.days) return v;
    } catch (e) { /* corrupted storage -> fresh */ }
    return null;
  }
  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }
  function fmtDate(d) {
    try {
      return d.toLocaleDateString('ar', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) { return dayKey(d); }
  }

  /* Derived numbers for a state, as of today. */
  function stats(state) {
    var start = parseKey(state.start);
    var today = new Date();
    var elapsed = diffDays(start, today); /* 0 = start day */
    var done = 0, jamaah = 0, missed = 0, unmarkedPast = [];
    var best = 0, run = 0;
    for (var i = 0; i < 40; i++) {
      var v = state.days[dayKey(addDays(start, i))];
      if (v === 'jamaah' || v === 'home') {
        done++; if (v === 'jamaah') jamaah++;
        run++; if (run > best) best = run;
      } else {
        if (v === 'missed') missed++;
        else if (i < elapsed) unmarkedPast.push(i);
        run = 0;
      }
    }
    /* current streak: consecutive done days ending today or yesterday */
    var streak = 0;
    for (var j = Math.min(elapsed, 39); j >= 0; j--) {
      var w = state.days[dayKey(addDays(start, j))];
      if (w === 'jamaah' || w === 'home') streak++;
      else if (j === elapsed && elapsed < 40) continue; /* today not yet checked */
      else break;
    }
    return {
      start: start, elapsed: elapsed, done: done, jamaah: jamaah,
      missed: missed, unmarkedPast: unmarkedPast, best: best, streak: streak,
      todayIndex: elapsed >= 0 && elapsed < 40 ? elapsed : -1,
      finished: elapsed >= 40
    };
  }

  var fajrPage = el('section', 'section page');
  fajrPage.setAttribute('data-page', 'fajr40');
  fajrPage.setAttribute('dir', 'rtl');

  function statBox(num, label) {
    return el('div', 'af-stat', '<b>' + esc(num) + '</b><span>' + esc(label) + '</span>');
  }

  function renderFajr() {
    var state = load();
    var wrap = el('div', 'af-wrap');
    wrap.appendChild(el('h2', null, 'تحدي فجر الأربعين'));
    wrap.appendChild(el('p', 'af-sub',
      'أربعون يومًا من صلاة الفجر في وقتها. سجّل كل يوم بصدق: في جماعة أو في البيت، ' +
      'وشاهد سلسلتك تكبر نقطة بعد نقطة. تقدمك محفوظ على جهازك فقط.'));

    if (!state) {
      var today = new Date();
      wrap.appendChild(el('p', 'af-note',
        'اختر تاريخ البداية (اليوم افتراضيًا) ثم ابدأ. لا توجد نقاط ولا مقارنة مع أحد — بينك وبين نفسك.'));
      var row = el('div', 'af-btns');
      var input = el('input', 'af-date');
      input.type = 'date';
      input.value = dayKey(today);
      input.max = dayKey(today);
      input.setAttribute('aria-label', 'تاريخ بداية التحدي');
      var startBtn = el('button', 'af-btn af-green', 'ابدأ التحدي');
      startBtn.type = 'button';
      startBtn.addEventListener('click', function () {
        var chosen = parseKey(input.value) || today;
        if (diffDays(chosen, today) < 0) chosen = today;
        save({ start: dayKey(chosen), days: {}, attempts: 1 });
        renderFajr();
      });
      row.appendChild(input);
      row.appendChild(startBtn);
      wrap.appendChild(row);
      fajrPage.innerHTML = '';
      fajrPage.appendChild(wrap);
      return;
    }

    var s = stats(state);
    var endDate = addDays(s.start, 39);
    wrap.appendChild(el('p', 'af-note',
      'البداية: ' + esc(fmtDate(s.start)) + ' · اليوم الأربعون: ' + esc(fmtDate(endDate)) +
      (state.attempts > 1 ? ' · هذه محاولتك رقم ' + state.attempts : '')));

    var statsRow = el('div', 'af-stats');
    statsRow.appendChild(statBox(s.done + ' / ٤٠', 'أيام منجزة'));
    statsRow.appendChild(statBox(s.streak, 'السلسلة الحالية'));
    statsRow.appendChild(statBox(s.best, 'أطول سلسلة'));
    statsRow.appendChild(statBox(s.jamaah, 'في جماعة'));
    wrap.appendChild(statsRow);

    /* Honest missed-day choice: past days left unmarked. */
    if (s.unmarkedPast.length && !s.finished) {
      var alert = el('div', 'af-alert');
      alert.appendChild(el('p', null,
        'مرّ ' + s.unmarkedPast.length + ' يوم دون تسجيل. بصدق: هل فاتتك صلاة الفجر فيها؟ ' +
        'اختر ما يناسبك، فالتحدي قيمته في الصدق لا في الرقم.'));
      var ab = el('div', 'af-btns');
      var contBtn = el('button', 'af-btn', 'أكمل وأسجّلها فائتة (تنكسر السلسلة)');
      contBtn.type = 'button';
      contBtn.addEventListener('click', function () {
        s.unmarkedPast.forEach(function (i) {
          state.days[dayKey(addDays(s.start, i))] = 'missed';
        });
        save(state); renderFajr();
      });
      var resetBtn = el('button', 'af-btn af-danger', 'أبدأ من جديد اليوم');
      resetBtn.type = 'button';
      resetBtn.addEventListener('click', function () {
        save({ start: dayKey(new Date()), days: {}, attempts: (state.attempts || 1) + 1 });
        renderFajr();
      });
      ab.appendChild(contBtn);
      ab.appendChild(resetBtn);
      alert.appendChild(ab);
      wrap.appendChild(alert);
    }

    if (s.finished) {
      wrap.appendChild(el('div', 'af-done',
        (s.done === 40
          ? 'ما شاء الله! أتممت أربعين يومًا كاملة من صلاة الفجر. تقبل الله منك، وحافظ على العادة بعد التحدي.'
          : 'انتهت أيام التحدي الأربعون، وأنجزت منها ' + s.done + ' يومًا. كل يوم صليته فيه مكسب، ويمكنك البدء من جديد متى شئت.')));
    }

    /* Today's check-in */
    if (s.todayIndex >= 0) {
      var todayKey = dayKey(new Date());
      var todayVal = state.days[todayKey];
      wrap.appendChild(el('h3', 'af-h',
        'اليوم ' + (s.todayIndex + 1) + ' من ٤٠ — ' + esc(fmtDate(new Date()))));
      var btns = el('div', 'af-btns');
      function checkBtn(value, label, cls) {
        var b = el('button', 'af-btn ' + cls + (todayVal === value ? ' af-on' : ''), label);
        b.type = 'button';
        b.disabled = todayVal === value;
        b.addEventListener('click', function () {
          state.days[todayKey] = value;
          save(state); renderFajr();
        });
        return b;
      }
      btns.appendChild(checkBtn('jamaah', 'صليت الفجر في جماعة', 'af-gold'));
      btns.appendChild(checkBtn('home', 'صليت الفجر في البيت', 'af-green'));
      if (todayVal) {
        var undo = el('button', 'af-btn', 'تراجع عن تسجيل اليوم');
        undo.type = 'button';
        undo.addEventListener('click', function () {
          delete state.days[todayKey];
          save(state); renderFajr();
        });
        btns.appendChild(undo);
      }
      wrap.appendChild(btns);
      if (todayVal) {
        wrap.appendChild(el('p', 'af-sub',
          todayVal === 'jamaah'
            ? 'سُجّل اليوم: في جماعة. تقبل الله.'
            : 'سُجّل اليوم: في البيت. تقبل الله، وغدًا حاول الجماعة إن استطعت.'));
      }
    }

    /* 40-dot chain */
    wrap.appendChild(el('h3', 'af-h', 'سلسلة الأربعين'));
    var chain = el('div', 'af-chain');
    chain.setAttribute('role', 'img');
    chain.setAttribute('aria-label',
      'أنجزت ' + s.done + ' من ٤٠ يومًا، وسلسلتك الحالية ' + s.streak + ' يومًا');
    for (var i = 0; i < 40; i++) {
      var d = addDays(s.start, i);
      var v = state.days[dayKey(d)];
      var cls = 'af-dot';
      var mark = String(i + 1);
      if (v === 'jamaah') { cls += ' af-jamaah'; mark = '✓'; }
      else if (v === 'home') { cls += ' af-home'; mark = '✓'; }
      else if (v === 'missed') { cls += ' af-missed'; mark = '✕'; }
      else if (i < s.elapsed && !v) { cls += ' af-missed'; mark = '؟'; }
      if (i === s.todayIndex) cls += ' af-today';
      var dot = el('span', cls, mark);
      dot.title = 'اليوم ' + (i + 1) + ' — ' + fmtDate(d) +
        (v === 'jamaah' ? ' (جماعة)' : v === 'home' ? ' (في البيت)' :
         (v === 'missed' || (i < s.elapsed && !v)) ? ' (فائت)' : '');
      chain.appendChild(dot);
    }
    wrap.appendChild(chain);
    wrap.appendChild(el('div', 'af-legend',
      '<span><i style="background:#c9a227"></i>في جماعة</span>' +
      '<span><i style="background:#065f46"></i>في البيت</span>' +
      '<span><i style="background:rgba(180,40,40,.25)"></i>فائت</span>' +
      '<span><i style="border:2px solid rgba(6,95,70,.3)"></i>قادم</span>'));

    /* Badges */
    wrap.appendChild(el('h3', 'af-h', 'الأوسمة'));
    var badges = el('div', 'af-badges');
    BADGES.forEach(function (b) {
      var earned = s.best >= b.days;
      badges.appendChild(el('div', 'af-badge' + (earned ? ' af-earned' : ''),
        '<b>' + b.days + '</b><span>' + esc(b.name) +
        (earned ? ' ✓' : ' — سلسلة ' + b.days + ' أيام') + '</span>'));
    });
    wrap.appendChild(badges);

    /* Shareable progress card */
    wrap.appendChild(el('h3', 'af-h', 'بطاقة تقدمك'));
    var canvas = el('canvas', 'af-canvas');
    canvas.width = 1080; canvas.height = 1350;
    drawCard(canvas, state, s);
    wrap.appendChild(canvas);
    var shareBtns = el('div', 'af-btns');
    var shareBtn = el('button', 'af-btn af-green', 'مشاركة البطاقة');
    shareBtn.type = 'button';
    shareBtn.addEventListener('click', function () { shareCard(canvas, s); });
    var dlBtn = el('button', 'af-btn', 'تنزيل البطاقة صورة');
    dlBtn.type = 'button';
    dlBtn.addEventListener('click', function () { downloadCard(canvas); });
    shareBtns.appendChild(shareBtn);
    shareBtns.appendChild(dlBtn);
    wrap.appendChild(shareBtns);

    /* Restart / clear */
    var danger = el('div', 'af-btns');
    var restart = el('button', 'af-btn af-danger', 'بدء تحدٍّ جديد من اليوم');
    restart.type = 'button';
    restart.addEventListener('click', function () {
      if (!window.confirm('سيبدأ تحدٍّ جديد من اليوم ويُمسح تقدم التحدي الحالي. متأكد؟')) return;
      save({ start: dayKey(new Date()), days: {}, attempts: (state.attempts || 1) + 1 });
      renderFajr();
    });
    var clear = el('button', 'af-btn af-danger', 'حذف التحدي نهائيًا');
    clear.type = 'button';
    clear.addEventListener('click', function () {
      if (!window.confirm('سيُحذف التحدي وتقدمه من جهازك نهائيًا. متأكد؟')) return;
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      renderFajr();
    });
    danger.appendChild(restart);
    danger.appendChild(clear);
    wrap.appendChild(danger);

    fajrPage.innerHTML = '';
    fajrPage.appendChild(wrap);
  }

  function drawCard(canvas, state, s) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var W = canvas.width, H = canvas.height;
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#052e2b');
    grad.addColorStop(1, '#065f46');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, W - 72, H - 72);
    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#c9a227';
    ctx.font = 'bold 64px Amiri, serif';
    ctx.fillText('تحدي فجر الأربعين', W / 2, 170);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 150px sans-serif';
    ctx.fillText(s.done + ' / 40', W / 2, 360);
    ctx.font = '44px sans-serif';
    ctx.fillText('يومًا من صلاة الفجر في وقتها', W / 2, 440);
    ctx.font = '40px sans-serif';
    ctx.fillStyle = '#e7dfc9';
    ctx.fillText('السلسلة الحالية: ' + s.streak + ' يومًا · في جماعة: ' + s.jamaah + ' يومًا', W / 2, 530);
    var earned = BADGES.filter(function (b) { return s.best >= b.days; });
    if (earned.length) {
      ctx.fillStyle = '#c9a227';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText('وسام: ' + earned[earned.length - 1].name, W / 2, 610);
    }
    /* 40 dots, 8 per row, RTL order */
    var cols = 8, r = 34, gapX = 118, gapY = 118;
    var x0 = W / 2 + (cols - 1) * gapX / 2, y0 = 730;
    for (var i = 0; i < 40; i++) {
      var v = state.days[dayKey(addDays(s.start, i))];
      var x = x0 - (i % cols) * gapX;
      var y = y0 + Math.floor(i / cols) * gapY;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      if (v === 'jamaah') ctx.fillStyle = '#c9a227';
      else if (v === 'home') ctx.fillStyle = '#2e9e6b';
      else if (v === 'missed' || i < s.elapsed) ctx.fillStyle = 'rgba(180,40,40,.55)';
      else ctx.fillStyle = 'rgba(255,255,255,.18)';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText((v === 'jamaah' || v === 'home') ? '✓' : String(i + 1), x, y + 11);
    }
    ctx.fillStyle = '#e7dfc9';
    ctx.font = '38px sans-serif';
    ctx.fillText('أَثَر — نور الأولين', W / 2, H - 90);
  }

  function downloadCard(canvas) {
    var a = document.createElement('a');
    a.download = 'athar-fajr40.png';
    a.href = canvas.toDataURL('image/png');
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  function shareCard(canvas, s) {
    var text = 'تحدي فجر الأربعين: أنجزت ' + s.done + ' من ٤٠ يومًا، وسلسلتي الحالية ' +
      s.streak + ' يومًا. #أثر';
    if (canvas.toBlob && navigator.share && navigator.canShare) {
      canvas.toBlob(function (blob) {
        if (!blob) { downloadCard(canvas); return; }
        var file = new File([blob], 'athar-fajr40.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], text: text }).catch(function () { /* user cancelled */ });
        } else {
          navigator.share({ text: text }).catch(function () { downloadCard(canvas); });
        }
      }, 'image/png');
    } else if (navigator.share) {
      navigator.share({ text: text }).catch(function () { downloadCard(canvas); });
    } else {
      downloadCard(canvas);
    }
  }

  /* ---------------- tiles + routing (learn-plus pattern) ---------------- */
  function headphonesIcon() {
    return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#065f46" stroke-width="1.8" aria-hidden="true">' +
      '<path d="M4 15v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="7" rx="1.5"/>' +
      '<rect x="17" y="14" width="4" height="7" rx="1.5"/><path d="M19 21a3 3 0 0 1-3 2h-2"/></svg>';
  }
  function sunriseIcon() {
    return '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#065f46" stroke-width="1.8" aria-hidden="true">' +
      '<path d="M12 3v3M5.6 5.6l2.1 2.1M18.4 5.6l-2.1 2.1"/>' +
      '<path d="M6 17a6 6 0 0 1 12 0"/><path d="M2 17h20M4 21h16"/></svg>';
  }
  function addTiles() {
    var learn = document.querySelector('#learn .hub-tiles');
    if (learn && !learn.querySelector('[data-af-tile="audio"]')) {
      var a = el('a', 'home-tile');
      a.href = '#/audio-lessons';
      a.setAttribute('data-af-tile', 'audio');
      a.innerHTML = '<span class="home-tile-ic">' + headphonesIcon() + '</span>' +
        '<strong>دروس صوتية</strong><small>عقيدة وفقه وسيرة وأذكار من مصادر رسمية</small>';
      learn.appendChild(a);
    }
    var worship = document.querySelector('#worship .hub-tiles');
    if (worship && !worship.querySelector('[data-af-tile="fajr"]')) {
      var b = el('a', 'home-tile');
      b.href = '#/fajr40';
      b.setAttribute('data-af-tile', 'fajr');
      b.innerHTML = '<span class="home-tile-ic">' + sunriseIcon() + '</span>' +
        '<strong>تحدي فجر الأربعين</strong><small>٤٠ يومًا من صلاة الفجر في وقتها</small>';
      worship.appendChild(b);
    }
  }

  function route() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('/')[0].split('?')[0];
    var mine = (h === 'audio-lessons' || h === 'fajr40') ? h : null;
    if (!mine) {
      audioPage.classList.remove('active');
      fajrPage.classList.remove('active');
      return;
    }
    /* Show exclusively: app.js routes unknown pages to home, so we run after it. */
    document.querySelectorAll('[data-page]').forEach(function (p) { p.classList.remove('active'); });
    if (mine === 'audio-lessons') {
      renderAudio();
      audioPage.classList.add('active');
      document.title = 'الدروس الصوتية · أَثَر';
    } else {
      renderFajr();
      fajrPage.classList.add('active');
      document.title = 'تحدي فجر الأربعين · أَثَر';
    }
    addTiles();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function init() {
    var host = document.querySelector('main') || document.body;
    host.appendChild(audioPage);
    host.appendChild(fajrPage);
    renderAudio();
    renderFajr();
    addTiles();
    window.addEventListener('hashchange', function () {
      /* Defer so app.js applyRoute runs first regardless of script order. */
      setTimeout(route, 0);
    });
    route();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
