/* ATHAR native-feel control layer — APP MODE ONLY.
   Loaded by app-gate.js only inside Capacitor / ?app=1 preview.
   The website never downloads or runs this file.
   Purpose: tab stacks + scroll memory, directional transitions,
   edge-swipe back, collapsing large titles, draggable bottom sheets,
   iOS controls, gestures, haptics, and removal of games/play. */
(function () {
  'use strict';
  if (!window.__ATHAR_APP_MODE) return;

  var RTL = function () { return document.documentElement.dir !== 'ltr'; };
  var lang = function () {
    try { return localStorage.getItem('athar-lang') === 'en' ? 'en' : 'ar'; }
    catch (e) { return 'ar'; }
  };
  var T = {
    ar: { home:'الرئيسية', learn:'تعلّم', quran:'المصحف', worship:'عبادة', profile:'ملفي',
      prayer:'الصلاة', adhkar:'الأذكار', library:'المكتبة', investigations:'التحقيقات',
      atlas:'الأطلس', path:'مسار 7 أيام', verify:'تحقق', leaders:'المتصدرون',
      hadith:'الأحاديث', lessons:'الدروس', qibla:'القبلة', settings:'الإعدادات',
      search:'البحث', back:'رجوع', open:'فتح', share:'مشاركة', copy:'نسخ الرابط',
      cancel:'إلغاء', copied:'تم نسخ الرابط' },
    en: { home:'Home', learn:'Learn', quran:'Quran', worship:'Worship', profile:'Profile',
      prayer:'Prayer', adhkar:'Adhkar', library:'Library', investigations:'Investigations',
      atlas:'Atlas', path:'7-day path', verify:'Verify', leaders:'Leaders',
      hadith:'Hadith', lessons:'Lessons', qibla:'Qibla', settings:'Settings',
      search:'Search', back:'Back', open:'Open', share:'Share', copy:'Copy link',
      cancel:'Cancel', copied:'Link copied' }
  };
  function t(k) { return (T[lang()] && T[lang()][k]) || T.ar[k] || k; }

  /* viewport: safe areas + no double-tap / focus zoom, app only */
  (function viewport() {
    var m = document.querySelector('meta[name="viewport"]');
    if (m) m.setAttribute('content',
      'width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1, user-scalable=no');
  })();

  /* ---------------- haptics ---------------- */
  var lastHaptic = 0;
  function haptic(kind) {
    var now = Date.now();
    if (now - lastHaptic < 45) return;
    lastHaptic = now;
    try {
      var H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
      if (H) {
        if (kind === 'success' && H.notification) H.notification({ type: 'SUCCESS' });
        else if (H.impact) H.impact({ style: kind === 'medium' ? 'MEDIUM' : 'LIGHT' });
        else if (H.selectionChanged) H.selectionChanged();
        return;
      }
    } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate(kind === 'medium' ? 14 : 7); } catch (e) {}
  }

  /* ---------------- routing model ---------------- */
  var TAB_ROOTS = ['home', 'learn', 'quran', 'worship', 'profile'];
  var PARENT = {
    home:'home', learn:'learn', investigations:'learn', library:'learn', atlas:'learn',
    path:'learn', verify:'learn', leaders:'learn', hadith:'learn', lessons:'learn',
    book:'learn', 'book-reader':'learn', packs:'learn', reel:'learn', search:'learn',
    'search-all':'learn', stories:'learn', claims:'learn',
    quran:'quran', listen:'quran', review:'quran',
    worship:'worship', prayer:'worship', adhkar:'worship', 'adhkar-plus':'worship',
    qibla:'worship', hijri:'worship', tools:'worship', ramadan:'worship', names:'worship',
    tasbih:'worship', mosque:'worship', sadaqah:'worship', 'fajr40':'worship',
    'audio-lessons':'worship', 'worship-year':'worship', 'smart-notify':'worship',
    suggestions:'worship', more:'worship',
    profile:'profile', settings:'profile', 'whats-new':'profile', stats:'profile'
  };
  function routeOf(hash) {
    var h = String(hash || '').replace(/^#\/?/, '').split('?')[0];
    var parts = h.split('/').filter(Boolean);
    return { page: parts[0] || 'home', sub: parts[1] || null, hash: '#/' + (parts.join('/') || 'home') };
  }
  function parentOf(page) { return PARENT[page] || 'home'; }
  function isGames(page) { return page === 'games' || page === 'play'; }

  var stacks = { home:['#/home'], learn:['#/learn'], quran:['#/quran'],
                 worship:['#/worship'], profile:['#/profile'] };
  var scrollPos = {};
  var currentHash = routeOf(location.hash).hash;
  var currentTab = parentOf(routeOf(currentHash).page);
  if (isGames(routeOf(currentHash).page)) currentTab = 'learn';
  var intent = 'tab';           /* push | pop | tab */
  var pendingClone = null;
  var suppressStack = false;
  var suppressClickUntil = 0;
  var suppressPoint = null;

  /* Fixed app shell: <main> is the only scroller (see app-native.css).
     The document never scrolls, so the screen cannot be pulled down
     like a web page. Every legacy window.scrollTo(0,0) in the app
     layers is delegated to the shell scroller. */
  function scroller() { return document.querySelector('main'); }
  function scrollY() { var m = scroller(); return m ? m.scrollTop : 0; }
  function scrollShellTo(top, behavior) {
    var m = scroller(); if (!m) return;
    if (behavior === 'smooth') m.scrollTo({ top: top, behavior: 'smooth' });
    else m.scrollTop = top;
  }
  (function delegateWindowScroll() {
    var nativeScrollTo = window.scrollTo.bind(window);
    window.scrollTo = function (a, b) {
      var m = scroller();
      if (!m) { nativeScrollTo(a, b); return; }
      if (a && typeof a === 'object')
        scrollShellTo(a.top || 0, a.behavior === 'smooth' ? 'smooth' : 'auto');
      else scrollShellTo(b || 0, 'auto');
    };
  })();
  function saveScroll() { scrollPos[currentHash] = scrollY(); }
  var scrollTick = false;
  function onShellScroll() {
    if (!scrollTick) {
      scrollTick = true;
      requestAnimationFrame(function () {
        scrollTick = false;
        saveScroll();
        paintChrome();
      });
    }
  }
  window.addEventListener('scroll', onShellScroll, { passive: true, capture: true });

  function paintChrome() {
    var y = scrollY();
    document.body.classList.toggle('an-scrolled', y > 36);
    document.documentElement.style.setProperty('--an-collapse',
      String(Math.max(0, Math.min(1, y / 96))));
  }

  /* ---------------- games removal ---------------- */
  function removeGames(root) {
    root = root || document;
    root.querySelectorAll('#play,#games,[data-page="play"],[data-page="games"]').forEach(function (el) {
      el.classList.add('an-removed'); el.setAttribute('aria-hidden', 'true');
    });
    root.querySelectorAll('a[href="#/play"],a[href^="#/games"]').forEach(function (a) {
      if (a.classList.contains('an-tab-quran')) return;
      var tile = a.closest('.home-tile,.hub-tile,.hpa-tile,.tile,.card,li');
      (tile && tile !== a ? tile : a).classList.add('an-removed');
    });
    /* dynamic tiles whose label is the games section */
    root.querySelectorAll('.home-tile,.hub-tile,.hpa-tile,.ai-tile,.sg-tile').forEach(function (el) {
      var href = el.getAttribute && (el.getAttribute('href') || '');
      if (/^#\/(play|games)(\/|$)/.test(href)) el.classList.add('an-removed');
    });
  }
  function redirectGames() {
    var r = routeOf(location.hash);
    if (isGames(r.page) || r.page === 'village') {
      var target = isGames(r.page) ? '#/learn' : '#/home';
      suppressStack = true;
      history.replaceState(null, '', target);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      return true;
    }
    return false;
  }

  /* ---------------- tab bar ---------------- */
  var BOOK_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">' +
    '<path d="M12 6c-1.6-1.5-3.8-2.2-6.5-2.2v13.2c2.7 0 4.9.7 6.5 2.2 1.6-1.5 3.8-2.2 6.5-2.2V3.8C15.8 3.8 13.6 4.5 12 6Z" ' +
    'stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M12 6v13.2" stroke="currentColor" stroke-width="1.8"/></svg>';
  function buildTabs() {
    var nav = document.querySelector('.bottom-nav');
    if (!nav) return;
    nav.setAttribute('role', 'tablist');
    /* play tab -> Quran tab; village tab -> worship (app-shell may do it too) */
    nav.querySelectorAll('a').forEach(function (a) {
      var link = a.getAttribute('data-page-link') || '';
      var href = a.getAttribute('href') || '';
      if (link === 'play' || href === '#/play') {
        a.setAttribute('href', '#/quran');
        a.setAttribute('data-page-link', 'quran');
        a.classList.add('an-tab-quran');
        a.innerHTML = '<span aria-hidden="true">' + BOOK_ICON + '</span><small>' + t('quran') + '</small>';
      }
      if (link === 'village' || href === '#/village') {
        a.setAttribute('href', '#/worship');
        a.setAttribute('data-page-link', 'worship');
        a.innerHTML = '<span aria-hidden="true">🌙</span><small>' + t('worship') + '</small>';
      }
      a.setAttribute('role', 'tab');
    });
    if (!nav.querySelector('.an-tab-indicator')) {
      var ind = document.createElement('i');
      ind.className = 'an-tab-indicator'; ind.setAttribute('aria-hidden', 'true');
      nav.insertBefore(ind, nav.firstChild);
    }
    paintTabs();
  }
  function paintTabs() {
    var nav = document.querySelector('.bottom-nav');
    if (!nav) return;
    var active = null;
    nav.querySelectorAll('a').forEach(function (a) {
      var on = a.getAttribute('data-page-link') === currentTab;
      a.classList.toggle('active', on);
      a.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) { a.setAttribute('aria-current', 'page'); active = a; }
      else a.removeAttribute('aria-current');
    });
    var ind = nav.querySelector('.an-tab-indicator');
    if (ind && active) {
      var nr = nav.getBoundingClientRect(), ar = active.getBoundingClientRect();
      ind.style.left = (ar.left - nr.left) + 'px';
      ind.style.width = ar.width + 'px';
      ind.style.opacity = '1';
    } else if (ind) ind.style.opacity = '0';
  }
  window.addEventListener('resize', paintTabs);
  window.addEventListener('orientationchange', function () { setTimeout(paintTabs, 80); });

  /* ---------------- nav bar / back / title ---------------- */
  var backBtn = null, navTitle = null;
  function buildChrome() {
    var bar = document.querySelector('.app-topbar');
    if (!bar) return;
    if (!bar.querySelector('.an-back')) {
      backBtn = document.createElement('button');
      backBtn.type = 'button'; backBtn.className = 'an-back'; backBtn.hidden = true;
      backBtn.setAttribute('aria-label', t('back'));
      backBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2.4" ' +
        'stroke-linecap="round" stroke-linejoin="round"/></svg><span>' + t('back') + '</span>';
      backBtn.addEventListener('click', function () { goBack(); });
      bar.insertBefore(backBtn, bar.firstChild);
    } else backBtn = bar.querySelector('.an-back');
    if (!bar.querySelector('.an-nav-title')) {
      navTitle = document.createElement('span');
      navTitle.className = 'an-nav-title'; navTitle.setAttribute('aria-hidden', 'true');
      bar.appendChild(navTitle);
    } else navTitle = bar.querySelector('.an-nav-title');
    if (!document.querySelector('.an-progress')) {
      var p = document.createElement('i'); p.className = 'an-progress';
      document.body.appendChild(p);
    }
    if (!document.querySelector('.an-edge-shadow')) {
      var s = document.createElement('i'); s.className = 'an-edge-shadow';
      document.body.appendChild(s);
    }
    paintChromeState();
  }
  function titleFor(page) { return t(page) !== page ? t(page) : t(parentOf(page)); }
  function paintChromeState() {
    var r = routeOf(currentHash);
    document.body.classList.toggle('an-on-home', r.page === 'home');
    if (navTitle) navTitle.textContent = titleFor(r.page);
    /* B: collapsed home bar shows the weekday as its small title */
    var hdBar = document.querySelector('.hd-topbar');
    if (hdBar) {
      var ht = hdBar.querySelector('.an-home-nav-title');
      if (!ht) {
        ht = document.createElement('span');
        ht.className = 'an-home-nav-title'; ht.setAttribute('aria-hidden', 'true');
        hdBar.appendChild(ht);
      }
      var wd = document.querySelector('.hd-weekday');
      ht.textContent = (wd && wd.textContent.trim()) || titleFor('home');
    }
    if (backBtn) backBtn.hidden = !(stacks[currentTab] && stacks[currentTab].length > 1);
    paintChrome();
  }

  /* ---------------- transitions ---------------- */
  function snapshot() {
    var page = document.querySelector('section.page.active');
    if (!page) return null;
    var clone = page.cloneNode(true);
    clone.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
    clone.querySelectorAll('script,iframe,canvas,video,audio').forEach(function (el) { el.remove(); });
    clone.removeAttribute('id');
    clone.classList.add('an-outgoing');
    clone.setAttribute('aria-hidden', 'true');
    clone.style.top = '0px';
    return clone;
  }
  function animateIn(kind) {
    var page = document.querySelector('section.page.active');
    if (!page) return;
    page.classList.remove('an-enter-push', 'an-enter-pop', 'an-enter-tab', 'app-page-enter');
    void page.offsetWidth;
    page.classList.add(kind === 'push' ? 'an-enter-push' : kind === 'pop' ? 'an-enter-pop' : 'an-enter-tab');
    if (pendingClone) {
      var clone = pendingClone; pendingClone = null;
      clone.classList.add(kind === 'pop' ? 'an-out-pop' : 'an-out-push');
      document.body.appendChild(clone);
      setTimeout(function () { clone.remove(); }, 380);
    }
    /* skeleton only if the routed screen is genuinely empty while loading */
    setTimeout(function () {
      var active = document.querySelector('section.page.active');
      if (active && active.textContent.trim().length < 12 && !active.querySelector('.an-skeleton')) {
        var sk = document.createElement('div');
        sk.className = 'an-skeleton'; sk.setAttribute('aria-hidden', 'true');
        sk.innerHTML = '<i></i><i></i><i></i>';
        active.appendChild(sk);
        setTimeout(function () { sk.remove(); }, 1600);
      }
    }, 120);
  }
  function progress() {
    var p = document.querySelector('.an-progress');
    if (!p) return;
    p.classList.remove('an-on'); void p.offsetWidth; p.classList.add('an-on');
    setTimeout(function () { p.classList.remove('an-on'); }, 720);
  }

  function goBack() {
    var stack = stacks[currentTab];
    if (!stack || stack.length < 2) return false;
    saveScroll();
    pendingClone = snapshot();
    intent = 'pop'; haptic('light');
    stack.pop();
    location.hash = stack[stack.length - 1];
    return true;
  }

  /* click interception: decide push/pop/tab before the hash changes */
  document.addEventListener('click', function (e) {
    if (Date.now() < suppressClickUntil && e.target.closest &&
        e.target.closest('a.home-tile,a.hd-tile,a.hub-tile,a.hpa-tile,.card a[href^="#/"]')) {
      e.preventDefault(); e.stopPropagation(); return;
    }
    var a = e.target.closest && e.target.closest('a[href^="#/"]');
    if (!a) return;
    var href = a.getAttribute('href');
    var r = routeOf(href);
    if (isGames(r.page)) {
      e.preventDefault(); intent = 'tab'; location.hash = '#/learn'; return;
    }
    saveScroll();
    var tabLink = a.closest('.bottom-nav') ? a.getAttribute('data-page-link') : null;
    if (tabLink && TAB_ROOTS.indexOf(tabLink) >= 0) {
      e.preventDefault(); haptic('light');
      if (tabLink === currentTab) {
        if (stacks[tabLink].length > 1) {
          pendingClone = snapshot(); intent = 'pop';
          stacks[tabLink] = ['#/' + tabLink];
          location.hash = '#/' + tabLink;
        } else scrollShellTo(0, 'smooth');
        return;
      }
      pendingClone = null; intent = 'tab';
      currentTab = tabLink;
      location.hash = stacks[tabLink][stacks[tabLink].length - 1];
      return;
    }
    if (href === currentHash) return;
    pendingClone = snapshot();
    var parent = parentOf(r.page);
    if (TAB_ROOTS.indexOf(r.page) >= 0 && !r.sub) {
      intent = 'tab'; currentTab = r.page;
      stacks[r.page] = [href];
    } else {
      intent = 'push';
      if (parent !== currentTab) currentTab = parent;
    }
    haptic('light');
  }, true);

  window.addEventListener('hashchange', function () {
    if (redirectGames()) return;
    var r = routeOf(location.hash);
    var newHash = r.hash;
    if (newHash === currentHash && !suppressStack) { paintTabs(); return; }
    var kind = intent;
    if (!suppressStack) {
      var parent = parentOf(r.page);
      if (kind === 'tab') {
        currentTab = TAB_ROOTS.indexOf(r.page) >= 0 && !r.sub ? r.page : parent;
        if (stacks[currentTab].indexOf(newHash) < 0) stacks[currentTab].push(newHash);
      } else if (kind === 'push') {
        currentTab = parent;
        if (stacks[currentTab][stacks[currentTab].length - 1] !== newHash)
          stacks[currentTab].push(newHash);
      } else if (kind === 'pop') {
        /* goBack already popped; keep stack as-is */
        if (stacks[currentTab][stacks[currentTab].length - 1] !== newHash)
          stacks[currentTab] = [newHash];
      }
    }
    suppressStack = false;
    currentHash = newHash;
    intent = 'push';
    document.documentElement.style.setProperty('--an-dir', RTL() ? '1' : '-1');
    progress();
    requestAnimationFrame(function () {
      animateIn(kind);
      var y = scrollPos[newHash] || 0; /* preserve each screen/tab state */
      scrollShellTo(y, 'auto');
      paintTabs(); paintChromeState();
      var active = document.querySelector('section.page.active');
      if (active) { removeGames(active); enhance(active); }
      enhanceSheets(document);
    });
  });

  /* ---------------- edge-swipe back ---------------- */
  (function edgeBack() {
    var startX = 0, startY = 0, tracking = false, dragging = false, page = null;
    document.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      var stack = stacks[currentTab];
      if (!stack || stack.length < 2) return;
      var x = e.touches[0].clientX, w = window.innerWidth;
      var atEdge = RTL() ? x > w - 26 : x < 26;
      if (!atEdge) return;
      startX = x; startY = e.touches[0].clientY;
      tracking = true; dragging = false;
      page = document.querySelector('section.page.active');
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (!tracking || !page) return;
      var dx = e.touches[0].clientX - startX;
      var dy = e.touches[0].clientY - startY;
      var inward = RTL() ? -dx : dx;
      if (!dragging && inward > 12 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        dragging = true; page.classList.add('an-edge-dragging');
        var sh = document.querySelector('.an-edge-shadow');
        if (sh) sh.style.opacity = '1';
      }
      if (dragging) {
        var move = Math.max(0, Math.min(inward, window.innerWidth * .72));
        page.style.transform = 'translateX(' + (RTL() ? -move : move) + 'px)';
        page.style.opacity = String(1 - move / (window.innerWidth * 2.4));
        if (e.cancelable) e.preventDefault();
      }
    }, { passive: false });
    function end(e) {
      if (!tracking) return;
      tracking = false;
      var sh = document.querySelector('.an-edge-shadow');
      if (sh) sh.style.opacity = '0';
      if (!dragging || !page) return;
      dragging = false;
      var dx = (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : startX) - startX;
      var inward = RTL() ? -dx : dx;
      var el = page; page = null;
      el.classList.remove('an-edge-dragging'); el.classList.add('an-edge-settle');
      if (inward > 84) {
        el.style.transform = 'translateX(' + (RTL() ? '-100%' : '100%') + ')';
        el.style.opacity = '0';
        setTimeout(function () {
          el.style.transform = ''; el.style.opacity = '';
          el.classList.remove('an-edge-settle');
          goBack();
        }, 190);
      } else {
        el.style.transform = ''; el.style.opacity = '';
        setTimeout(function () { el.classList.remove('an-edge-settle'); }, 300);
      }
    }
    document.addEventListener('touchend', end, { passive: true });
    document.addEventListener('touchcancel', end, { passive: true });
  })();

  /* ---------------- bottom sheets ---------------- */
  function closeSheet(sheet) {
    var backdrop = sheet.closest('.modal,.ho-overlay,.ai-overlay,.an-context-backdrop');
    var close = sheet.querySelector('.close,.ai-close,[data-close],.ho-skip');
    haptic('light');
    if (backdrop && backdrop.classList.contains('an-context-backdrop')) { backdrop.remove(); return; }
    if (close) { close.click(); }
    if (backdrop && !backdrop.classList.contains('hidden') && backdrop.offsetParent !== null) {
      backdrop.classList.add('hidden'); backdrop.hidden = true;
      if (backdrop.classList.contains('ai-overlay')) backdrop.classList.remove('ai-open');
    }
    sheet.style.transform = ''; sheet.style.opacity = '';
  }
  function makeDraggable(sheet) {
    if (!sheet || sheet.dataset.anSheet) return;
    sheet.dataset.anSheet = '1';
    sheet.classList.add('an-sheet');
    if (!sheet.querySelector(':scope > .an-grabber')) {
      var g = document.createElement('div');
      g.className = 'an-grabber'; g.setAttribute('aria-hidden', 'true');
      sheet.insertBefore(g, sheet.firstChild);
    }
    var startY = 0, dy = 0, active = false, lastY = 0, lastT = 0, velocity = 0;
    sheet.addEventListener('pointerdown', function (e) {
      var rect = sheet.getBoundingClientRect();
      var inHandle = e.clientY - rect.top < 64;
      if (!inHandle && sheet.scrollTop > 0) return;
      if (e.target.closest('input,select,textarea,button,a,label')) {
        if (!e.target.closest('.an-grabber')) return;
      }
      startY = lastY = e.clientY; dy = 0; velocity = 0; lastT = Date.now(); active = true;
      sheet.classList.add('an-sheet-dragging');
      try { sheet.setPointerCapture(e.pointerId); } catch (err) {}
    });
    sheet.addEventListener('pointermove', function (e) {
      if (!active) return;
      dy = Math.max(0, e.clientY - startY);
      var now = Date.now();
      if (now > lastT) velocity = (e.clientY - lastY) / (now - lastT);
      lastY = e.clientY; lastT = now;
      sheet.style.transform = 'translateY(' + dy + 'px)';
      sheet.style.opacity = String(1 - Math.min(.45, dy / 520));
    });
    function finish() {
      if (!active) return;
      active = false;
      sheet.classList.remove('an-sheet-dragging');
      sheet.classList.add('an-sheet-settle');
      if (dy > 110 || velocity > .55) {
        sheet.style.transform = 'translateY(105%)'; sheet.style.opacity = '0';
        setTimeout(function () {
          sheet.classList.remove('an-sheet-settle');
          closeSheet(sheet);
        }, 230);
      } else {
        sheet.style.transform = ''; sheet.style.opacity = '';
        setTimeout(function () { sheet.classList.remove('an-sheet-settle'); }, 310);
      }
    }
    sheet.addEventListener('pointerup', finish);
    sheet.addEventListener('pointercancel', finish);
  }
  function enhanceSheets(root) {
    root.querySelectorAll('.modal .modal-box,.ho-modal,.ai-modal').forEach(makeDraggable);
  }

  /* long-press context sheet for tiles/cards with a destination */
  function contextSheet(title, href) {
    var back = document.createElement('div');
    back.className = 'an-context-backdrop';
    back.innerHTML = '<div class="an-context" role="dialog" aria-modal="true">' +
      '<div class="an-grabber" aria-hidden="true"></div><h3></h3>' +
      '<button type="button" data-an="open"><span>' + t('open') + '</span><span aria-hidden="true">‹</span></button>' +
      '<button type="button" data-an="share"><span>' + t('share') + '</span><span aria-hidden="true">⇪</span></button>' +
      '<button type="button" data-an="copy"><span>' + t('copy') + '</span><span aria-hidden="true">⧉</span></button>' +
      '<button type="button" class="an-context-cancel" data-an="cancel">' + t('cancel') + '</button></div>';
    back.querySelector('h3').textContent = title || t('open');
    document.body.appendChild(back);
    makeDraggable(back.querySelector('.an-context'));
    haptic('medium');
    back.addEventListener('click', function (e) {
      /* the long-press release click lands on the sheet/backdrop at the
         press point: swallow exactly that one click */
      if (suppressPoint && Math.hypot(e.clientX - suppressPoint.x, e.clientY - suppressPoint.y) < 48) {
        suppressPoint = null; return;
      }
      if (e.target === back) { back.remove(); return; }
      var btn = e.target.closest('[data-an]');
      if (!btn) return;
      var act = btn.getAttribute('data-an');
      var url = location.origin + location.pathname + '?app=1' + href;
      if (act === 'open') { back.remove(); location.hash = href; }
      else if (act === 'share') {
        back.remove();
        if (navigator.share) navigator.share({ title: title, url: url }).catch(function () {});
        else if (navigator.clipboard) navigator.clipboard.writeText(url);
      } else if (act === 'copy') {
        if (navigator.clipboard) navigator.clipboard.writeText(url);
        btn.querySelector('span').textContent = t('copied');
        setTimeout(function () { back.remove(); }, 650);
      } else back.remove();
    });
  }
  (function longPress() {
    var timer = null, sx = 0, sy = 0;
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var el = e.target.closest && e.target.closest('a.home-tile,a.hd-tile,a.hub-tile,a.hpa-tile,.card a[href^="#/"]');
      if (!el || el.closest('.bottom-nav')) return;
      sx = e.clientX; sy = e.clientY;
      timer = setTimeout(function () {
        suppressClickUntil = Date.now() + 900; suppressPoint = { x: sx, y: sy };
        var href = el.getAttribute('href');
        if (!href || isGames(routeOf(href).page)) return;
        var title = (el.querySelector('strong,h3') || el).textContent.trim().slice(0, 60);
        contextSheet(title, href);
      }, 520);
    }, { passive: true });
    ['pointermove', 'pointerup', 'pointercancel'].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        if (ev === 'pointermove' &&
            Math.hypot(e.clientX - sx, e.clientY - sy) < 12) return;
        clearTimeout(timer);
      }, { passive: true });
    });
    document.addEventListener('contextmenu', function (e) {
      if (e.target.closest('input,textarea,.paf-page,.qr-ayah-text,article,p')) return;
      if (e.target.closest('button,a,.bottom-nav,.tabs')) e.preventDefault();
    });
  })();

  /* ---------------- iOS controls ---------------- */
  function enhance(root) {
    root = root || document;
    /* switches: settings/notification toggles, not checklist boxes */
    root.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
      if (cb.closest('.axs-switch,.sn-switch')) return;
      var label = cb.closest('label');
      var text = label ? label.textContent : '';
      if (/تفعيل|إشعار|تنبيه|اهتزاز|وضع|enable|notif|vibrat|mode/i.test(text) ||
          cb.id === 'ndVib' || cb.hasAttribute('data-sn-on') || cb.hasAttribute('data-qa')) {
        cb.classList.add('an-switch');
      }
    });
    /* steppers for numeric fields (coordinates excluded: decimal) */
    root.querySelectorAll('input[type="number"]').forEach(function (input) {
      if (input.dataset.anStepper || input.step === 'any') return;
      input.dataset.anStepper = '1';
      var wrap = document.createElement('span');
      wrap.className = 'an-stepper';
      input.parentNode.insertBefore(wrap, input);
      var minus = document.createElement('button');
      minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label', '−');
      var plus = document.createElement('button');
      plus.type = 'button'; plus.textContent = '+'; plus.setAttribute('aria-label', '+');
      wrap.appendChild(minus); wrap.appendChild(input); wrap.appendChild(plus);
      function step(dir) {
        var s = parseFloat(input.step) || 1;
        var v = (parseFloat(input.value) || 0) + dir * s;
        if (input.min !== '') v = Math.max(parseFloat(input.min), v);
        if (input.max !== '') v = Math.min(parseFloat(input.max), v);
        input.value = String(v);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        haptic('light');
      }
      minus.addEventListener('click', function () { step(-1); });
      plus.addEventListener('click', function () { step(1); });
    });
    enhanceSheets(root);
  }

  /* press haptics on primary controls */
  document.addEventListener('pointerdown', function (e) {
    if (e.target.closest && e.target.closest('button,.btn,.tab,.bottom-nav a,.home-tile,.hd-tile'))
      haptic('light');
  }, { passive: true });


  /* ---------------- no page drag (rubber-band guard) ----------------
     Even with the fixed shell, WKWebView can chain a drag at the
     scroll bounds into a whole-screen pull. Cancel vertical moves
     that cannot scroll anything: at the shell's top pulling down,
     at its bottom pulling up, or outside any scroller. Horizontal
     gestures (edge-back, mushaf/adhkar swipe, tab strips) and
     sheet drags are left untouched. */
  (function noPageDrag() {
    var sx = 0, sy = 0;
    document.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (e.touches.length !== 1 || !e.cancelable) return;
      var dx = e.touches[0].clientX - sx;
      var dy = e.touches[0].clientY - sy;
      if (Math.abs(dx) > Math.abs(dy)) return; /* horizontal gesture */
      var el = e.target;
      /* nearest scrollable ancestor (sheet, modal, textarea, strip) */
      var node = el;
      while (node && node !== document.body) {
        if (node.scrollHeight > node.clientHeight + 1) {
          var st = getComputedStyle(node);
          if (/auto|scroll/.test(st.overflowY)) {
            var atTop = node.scrollTop <= 0;
            var atBottom = node.scrollTop + node.clientHeight >= node.scrollHeight - 1;
            if ((dy > 0 && atTop) || (dy < 0 && atBottom)) e.preventDefault();
            return;
          }
        }
        node = node.parentElement;
      }
      e.preventDefault(); /* nothing scrollable under the finger */
    }, { passive: false });
  })();

  /* ---------------- content swipes: mushaf + adhkar ---------------- */
  (function contentSwipe() {
    var sx = 0, sy = 0, tracking = false;
    document.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      var page = routeOf(location.hash).page;
      if (page !== 'quran' && page !== 'adhkar' && page !== 'adhkar-plus') return;
      if (e.target.closest('input,select,textarea,button,a,.tabs,.paf-q-bar')) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
    }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (!tracking) return;
      tracking = false;
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
      var page = routeOf(location.hash).page;
      haptic('light');
      if (page === 'quran') {
        /* RTL mushaf: drag right = next surah/juz, drag left = previous */
        var links = Array.prototype.slice.call(
          document.querySelectorAll('[data-page="quran"].active a[href^="#/quran/"]'));
        var nums = links.map(function (a) { return a.getAttribute('href'); });
        var cur = routeOf(location.hash);
        var curN = parseInt(cur.sub, 10);
        var target = null;
        nums.forEach(function (h) {
          var n = parseInt(routeOf(h).sub, 10);
          if (!isNaN(n) && !isNaN(curN)) {
            if (dx > 0 && n > curN) target = h;
            if (dx < 0 && n < curN && !target) target = h;
          }
        });
        if (!target && !isNaN(curN)) {
          var nn = dx > 0 ? curN + 1 : curN - 1;
          if (nn >= 1 && nn <= 114) target = '#/quran/' + nn;
        }
        if (target) { intent = 'push'; pendingClone = snapshot(); location.hash = target; }
      } else {
        var tabs = Array.prototype.slice.call(document.querySelectorAll(
          'section.page.active .tabs .tab, section.page.active [role="tab"]'));
        if (!tabs.length) return;
        var idx = tabs.findIndex(function (b) {
          return b.classList.contains('active') || b.getAttribute('aria-selected') === 'true';
        });
        var next = dx > 0 ? idx + 1 : idx - 1;
        if (next >= 0 && next < tabs.length) tabs[next].click();
      }
    }, { passive: true });
  })();

  /* ---------------- init + observers ---------------- */
  function init() {
    document.body.classList.add('app-mode', 'an-ready');
    document.documentElement.style.setProperty('--an-dir', RTL() ? '1' : '-1');
    buildTabs(); buildChrome(); removeGames(document); enhance(document);
    if (!redirectGames()) {
      var r = routeOf(location.hash);
      currentHash = r.hash; currentTab = parentOf(r.page);
      if (stacks[currentTab].indexOf(currentHash) < 0 && currentHash !== '#/' + currentTab)
        stacks[currentTab].push(currentHash);
      paintTabs(); paintChromeState();
    }
    /* Scoped + debounced: countdown/text updates must never trigger a
       whole-document scan (that made the app feel like a heavy website). */
    var pendingRoots = [], moTimer = null;
    var mo = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1 && !n.classList.contains('an-outgoing') &&
              !n.classList.contains('an-grabber') && !n.classList.contains('an-tab-indicator'))
            pendingRoots.push(n);
        });
      });
      if (!pendingRoots.length || moTimer) return;
      moTimer = setTimeout(function () {
        moTimer = null;
        var roots = pendingRoots; pendingRoots = [];
        roots.forEach(function (root) {
          if (!root.isConnected) return;
          if (root.matches && root.matches('.bottom-nav,.app-topbar') ||
              root.querySelector && root.querySelector('.bottom-nav,.app-topbar')) {
            buildTabs(); buildChrome();
          }
          removeGames(root); enhance(root);
          if (root.matches && root.matches('.modal,.ho-overlay,.ai-overlay')) enhanceSheets(root);
        });
      }, 140);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    /* Capacitor hardware/gesture back if the App plugin is present */
    try {
      var App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
      if (App && App.addListener) App.addListener('backButton', function () {
        if (!goBack() && App.exitApp) App.exitApp();
      });
    } catch (e) {}
    window.__ATHAR_NATIVE = { goBack: goBack, stacks: stacks, haptic: haptic,
      contextSheet: contextSheet, version: '2026-12-19-native-controls' };
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
  else setTimeout(init, 0);
})();
