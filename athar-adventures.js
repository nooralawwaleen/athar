/* ATHAR Adventures — phase 2, tasks 6-10 (2026-12-25).
   Standalone module: parent integrates by loading this file + CSS.
   - Landmark -> existing content mapping, return-to-village with saved state.
   - 9 episode adventures, route #/adventure/<id> (list: #/adventures,
     house evolution + customization: #/my-house).
   - One-time reward: XP written into the EXISTING state object
     localStorage["athar"] (xp / awarded / awardAmounts / days), guarded by
     awarded["adventure-<id>"] so reloads never double-pay. Coins are a
     module-local cosmetic wallet (the main site has no coin balance;
     XP is never spent, so levels can never drop).
   - No prophets depicted, no music, faceless/symbolic scenes only.
   - Marvel tales are labelled «حكاية من كتب العجائب» and presented as
     reported lore, never as established fact.
   - "Watch episode" appears ONLY for the 3 verified supplied links. */
(function () {
  "use strict";
  if (window.AtharAdventures) return;

  var LS_MAIN = "athar";                    // existing app state (app.js)
  var LS_MOD = "athar-adventures-v1";        // this module: coins/inventory
  var LS_HOUSE = "myVillageHouse";          // existing bound house cache
  var SS_RETURN = "athar-adv-return";       // village return state (session)
  var REWARD_XP = 20, REWARD_COINS = 40;

  function lsGet(k, fb) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? fb : v; } catch (e) { return fb; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function lang() { try { return localStorage.getItem("athar-lang") === "en" ? "en" : "ar"; } catch (e) { return "ar"; } }
  function todayKey() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

  function modState() {
    var s = lsGet(LS_MOD, {});
    s.coins = Math.max(0, Number(s.coins) || 0);
    s.owned = s.owned || {}; s.placed = s.placed || {}; s.tx = s.tx || {};
    s.done = s.done || {};
    return s;
  }
  function saveMod(s) { lsSet(LS_MOD, s); }

  /* One-time adventure reward into the existing XP state. Idempotent:
     awarded[key] in the main state is the single source of truth, so a
     reload, a second tab finishing later, or a re-play cannot re-pay. */
  function grantReward(id) {
    var key = "adventure-" + id;
    var main = lsGet(LS_MAIN, {});
    main.xp = Number(main.xp) || 0;
    main.awarded = main.awarded || {}; main.awardAmounts = main.awardAmounts || {};
    main.days = main.days || {};
    var mod = modState();
    if (main.awarded[key] || mod.done[id]) {
      if (!mod.done[id]) { mod.done[id] = true; saveMod(mod); }
      return { granted: false, xp: 0, coins: 0 };
    }
    main.awarded[key] = true; main.awardAmounts[key] = REWARD_XP;
    main.xp += REWARD_XP; main.days[todayKey()] = true;
    lsSet(LS_MAIN, main);
    mod.done[id] = true; mod.coins += REWARD_COINS; saveMod(mod);
    try { window.dispatchEvent(new CustomEvent("athar:adventure-complete", { detail: { id: id, xp: REWARD_XP, coins: REWARD_COINS } })); } catch (e) {}
    return { granted: true, xp: REWARD_XP, coins: REWARD_COINS };
  }
  function isDone(id) { var m = lsGet(LS_MAIN, {}); return !!(modState().done[id] || (m.awarded || {})["adventure-" + id]); }

  /* ---------- Task 6: landmark -> existing content ---------- */
  var LANDMARKS = {
    library:      { ar: "المكتبة", en: "Library", icon: "book",
      descAr: "القصص وكتبها ومصادرها في مكتبة الكتب الحقيقية.",
      links: [{ ar: "افتح المكتبة", href: "#/library" }, { ar: "تحقّق من معلومة", href: "#/verify" }] },
    "bayt-hikma": { ar: "بيت الحكمة", en: "House of Wisdom", icon: "scroll",
      descAr: "التحقيقات التاريخية الموثقة بالمصادر، دليلًا بعد دليل.",
      links: [{ ar: "افتح التحقيقات", href: "#/investigations" }, { ar: "تحقيق سلمان الفارسي", href: "#/investigations/salman" }, { ar: "الأطلس التاريخي", href: "#/atlas" }] },
    port:         { ar: "الميناء", en: "The Port", icon: "ship",
      descAr: "رحلات القزويني وحكايات البحّارة من كتب العجائب.",
      links: [{ ar: "الواق واق", href: "#/adventure/waq-waq" }, { ar: "السمكة العملاقة", href: "#/adventure/giant-fish" },
              { ar: "جزيرة النساء", href: "#/adventure/women-island" }, { ar: "النسناس", href: "#/adventure/nasnas" },
              { ar: "كل المغامرات", href: "#/adventures" }] },
    souq:         { ar: "السوق", en: "The Souq", icon: "scale",
      descAr: "التجارة كما بدأها عبد الرحمن بن عوف، وتخصيص بيتك بعملات اللعبة.",
      links: [{ ar: "مغامرة: ابدأ تجارتك", href: "#/adventure/ibn-awf" }, { ar: "خصّص بيتي", href: "#/my-house" }] },
    mosque:       { ar: "مسجد أَثَر", en: "Athar Mosque", icon: "mosque",
      descAr: "المصحف والأذكار ومواقيت الصلاة المتاحة في الموقع.",
      links: [{ ar: "المصحف", href: "#/quran" }, { ar: "الأذكار", href: "#/adhkar" }, { ar: "مواقيت الصلاة", href: "#/prayer" }] },
    minaret:      { ar: "المنارة", en: "The Minaret", icon: "minaret",
      descAr: "تقدّم القرية الجماعي: المنارة تكبر مع كل بيت جديد ومشاركة.",
      links: [{ ar: "كل المغامرات", href: "#/adventures" }, { ar: "بيتي وتطوّره", href: "#/my-house" }] }
  };

  /* Return-to-village preserving map state. The village pan/zoom lives
     inside app.js (not exposed), so we persist hash + scroll here and
     expose captureMapState/restoreMapState hooks for the parent to wire
     the internal camera (e.g. flyVillageTo) without changing data. */
  var mapHooks = { capture: null, restore: null };
  function captureReturn() {
    var st = { hash: location.hash || "#/village", scrollY: window.scrollY || 0, at: Date.now(), map: null };
    if (mapHooks.capture) { try { st.map = mapHooks.capture(); } catch (e) {} }
    try { sessionStorage.setItem(SS_RETURN, JSON.stringify(st)); } catch (e) {}
    return st;
  }
  function returnToVillage() {
    var st = null;
    try { st = JSON.parse(sessionStorage.getItem(SS_RETURN) || "null"); } catch (e) {}
    closeOverlay();
    location.hash = "#/village";
    setTimeout(function () {
      if (st && st.map && mapHooks.restore) { try { mapHooks.restore(st.map); } catch (e) {} }
      if (st && typeof st.scrollY === "number") window.scrollTo(0, st.scrollY);
    }, 350);
  }
  function openLandmark(id) {
    var lm = LANDMARKS[id]; if (!lm) return false;
    if ((location.hash || "").indexOf("#/village") === 0) captureReturn();
    var extra = "";
    if (id === "minaret") extra = minaretHtml();
    showOverlay(
      '<div class="aa-card">' + icon(lm.icon) +
      "<h2>" + esc(lm.ar) + "</h2><p>" + esc(lm.descAr) + "</p>" + extra +
      '<div class="aa-actions">' + lm.links.map(function (l) {
        return '<a class="aa-btn gold" href="' + esc(l.href) + '">' + esc(l.ar) + "</a>";
      }).join("") + "</div>" + returnBtn() + "</div>");
    return true;
  }
  /* Collective progress from real cached houses only; never invent a count. */
  function minaretHtml() {
    var v = lsGet("athar-village", null);
    var houses = v && Array.isArray(v.houses) ? v.houses.filter(function (h) { return h && !h.reserved; }).length : null;
    var at = [25, 100, 250, 500, 1000];
    if (houses == null)
      return '<p class="aa-note">افتح القرية لعرض عدّاد البيوت الحقيقي ومرحلة المنارة الحالية.</p>';
    var stage = 1, next = at[0];
    at.forEach(function (n, i) { if (houses >= n) { stage = Math.min(5, i + 2); next = at[i + 1] || null; } });
    var prev = stage > 1 ? at[stage - 2] : 0;
    var pct = next ? Math.min(100, Math.round((houses - prev) / (next - prev) * 100)) : 100;
    return '<p>البيوت المسجلة: <b>' + houses + '</b> · مرحلة المنارة: <b>' + stage + '/5</b>' +
      (next ? " · باقي " + (next - houses) + " بيت للمرحلة التالية" : " · اكتملت المنارة") + "</p>" +
      '<div class="aa-bar" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + pct + '%"></span></div>';
  }

  /* ---------- Task 7: the 9 adventures ----------
     Step types: choice | order (tap in sequence) | batch (symbolic taps).
     Every step carries an explanation; every adventure a source note. */
  var MARVEL = "حكاية من كتب العجائب";
  var ADVENTURES = [
    { id: "salman", titleAr: "سلمان الفارسي: رتّب رحلته وازرع النخيل", titleEn: "Salman al-Farsi: Order the Journey, Plant the Palms",
      goalAr: "تتبّع رحلة سلمان رضي الله عنه من فارس إلى المدينة، ثم أكمل غرس النخيل على دفعات رمزية.",
      watch: "https://www.youtube.com/watch?v=tthm-PeTSe4",
      sourceAr: "المصدر: رواية سلمان نفسه في مسند أحمد (23737) وصحيح ابن حبان (7124). مشاهد رمزية بلا ملامح.",
      steps: [
        { type: "order", q: "رتّب محطات الرحلة كما رواها سلمان رضي الله عنه (اضغط بالترتيب):",
          items: ["المدينة المنورة", "أصفهان في فارس", "الشام عند الراهب", "عمّورية"],
          order: [1, 2, 3, 0],
          explain: "بدأ من جيّ بأصفهان، ثم الشام، ثم الموصل ونصيبين وعمّورية، حتى وصل المدينة." },
        { type: "choice", q: "ما العلامة التي دلّته على صدق النبي ﷺ عند وصوله؟",
          options: ["خاتم النبوة بين كتفيه ﷺ", "سيفه", "رايته"], answer: 0,
          explain: "وصف له معلّمه علامات: لا يأكل الصدقة، ويقبل الهدية، وبين كتفيه خاتم النبوة." },
        { type: "batch", q: "كاتب سلمان سيده على غرس 300 نخلة. ازرعها على 6 دفعات رمزية (كل ضغطة = 50 نخلة):",
          batches: 6, per: 50, total: 300,
          explain: "غرس النبي ﷺ بيده الشريفة إلا نخلة واحدة غرسها عمر رضي الله عنه فلم تحمل حتى قلعها النبي ﷺ وغرسها فحملت." },
        { type: "choice", q: "ماذا اقترح سلمان يوم الخندق؟",
          options: ["حفر خندق حول المدينة", "الخروج لقتال الأحزاب خارجها", "الصلح بدفع المال"], answer: 0,
          explain: "قال: «يا رسول الله، إنا كنا بأرض فارس إذا حوصرنا خندقنا علينا»، فحُفر الخندق." }
      ] },
    { id: "mehmed", titleAr: "محمد الفاتح: مسار السفن فوق البر", titleEn: "Mehmed the Conqueror: Ships over Land",
      goalAr: "حدّد مسار نقل السفن برًّا إلى الخليج الذهبي في حصار القسطنطينية 1453م.",
      watch: "https://www.youtube.com/watch?v=E-9d1UpMwB8",
      sourceAr: "المصدر: كريتوبولوس ودوكاس من مؤرخي العصر، ودراسات خليل إينالجك الحديثة. الخريطة رمزية مبسطة.",
      steps: [
        { type: "choice", q: "لماذا لم تدخل السفن العثمانية الخليج الذهبي من مدخله؟",
          options: ["سلسلة حديدية أغلقت المدخل", "الماء كان ضحلًا جدًّا", "لم تكن هناك سفن"], answer: 0,
          explain: "مدّ البيزنطيون سلسلة عبر مدخل الخليج فمنعت الأسطول من الدخول." },
        { type: "order", q: "رتّب مسار السفن ليلة 22 أبريل 1453 (اضغط بالترتيب):",
          items: ["النزول إلى الخليج الذهبي", "البوسفور", "تلال غلطة فوق ألواح مدهونة", "خلف أسوار الخليج"],
          order: [1, 2, 0, 3],
          explain: "نُقلت السفن من البوسفور فوق تلال غلطة على ألواح خشبية مدهونة بالشحم، وأُنزلت في الخليج خلف السلسلة." },
        { type: "choice", q: "ما أثر ظهور السفن داخل الخليج؟",
          options: ["تشتّت الدفاع البيزنطي على جبهة جديدة", "انتهى الحصار فورًا في الليلة نفسها", "انسحب الأسطول البيزنطي إلى البحر الأسود"], answer: 0,
          explain: "اضطر المدافعون لتوزيع قواتهم على أسوار الخليج أيضًا، فضعفت الجبهات الأخرى." },
        { type: "choice", q: "متى فُتحت القسطنطينية؟",
          options: ["29 مايو 1453م", "22 أبريل 1453م", "سنة 1456م"], answer: 0,
          explain: "سقطت المدينة في 29 مايو 1453م بعد حصار دام نحو 53 يومًا." }
      ] },
    { id: "ibn-awf", titleAr: "عبد الرحمن بن عوف: ابدأ تجارتك في السوق", titleEn: "Abd al-Rahman ibn Awf: Start Your Trade",
      goalAr: "ابدأ من الصفر في سوق المدينة كما فعل عبد الرحمن بن عوف رضي الله عنه، واختر كيف تستخدم رأس مال افتراضيًّا.",
      watch: "https://www.youtube.com/watch?v=mEZh2JCOBUc",
      sourceAr: "المصدر: صحيح البخاري، كتاب البيوع (2049). اختيارات رأس المال نشاط افتراضي تعليمي، لا نصيحة مالية.",
      steps: [
        { type: "choice", q: "عرض سعد بن الربيع رضي الله عنه على عبد الرحمن نصف ماله، فماذا قال؟",
          options: ["«بارك الله لك في أهلك ومالك، دلّوني على السوق»", "قبل النصف كله", "طلب مهلة سنة"], answer: 0,
          explain: "اعتذر بشكر وطلب أن يُدلّ على السوق ليبدأ بنفسه." },
        { type: "choice", q: "رأس مال افتراضي: 100 عملة. أي بداية أقرب لطريقته؟",
          options: ["سلعة صغيرة سريعة البيع كالسمن والأقط، وربح قليل متكرر", "كل المال في سلعة واحدة نادرة", "الانتظار دون عمل"], answer: 0,
          explain: "بدأ ببيع السمن والأقط في سوق بني قينقاع وربح شيئًا فشيئًا حتى كبر ماله." },
        { type: "choice", q: "ربحتَ 20 عملة افتراضية. ما الخيار المتوازن؟",
          options: ["أعد استثمار جزء، واحتفظ بجزء احتياطيًّا", "أنفق الربح كله فورًا", "جمّد المال كله"], answer: 0,
          explain: "نما ماله بالمداومة وإعادة الاستثمار، مع سخاء مشهود في الصدقة لاحقًا." },
        { type: "choice", q: "ما الدرس الأبرز من قصته؟",
          options: ["العفّة عن سؤال الناس والبدء بما تيسّر", "الغنى يأتي دفعة واحدة", "التجارة لا تحتاج أمانة"], answer: 0,
          explain: "بدأ بما في يده، وصدق في البيع، فبارك الله له حتى صار من أغنياء الصحابة وأسخيائهم." }
      ] },
    { id: "umar", titleAr: "عمر بن الخطاب: محطات الرحلة إلى القدس", titleEn: "Umar ibn al-Khattab: Stations to Jerusalem",
      goalAr: "رتّب محطات رحلة عمر رضي الله عنه لاستلام القدس وكتابة الأمان لأهلها.",
      watch: null,
      sourceAr: "المصدر: تاريخ الطبري والبداية والنهاية لابن كثير؛ يختلف المؤرخون في سنة القدوم (16 أو 17هـ).",
      steps: [
        { type: "order", q: "رتّب محطات الرحلة (اضغط بالترتيب):",
          items: ["القدس", "المدينة المنورة", "الجابية بالشام", "لقاء قادة الجيوش"],
          order: [1, 2, 3, 0],
          explain: "خرج من المدينة إلى الشام، ونزل الجابية والتقى قادة الجيوش، ثم توجّه إلى القدس." },
        { type: "choice", q: "ماذا طلب أهل القدس قبل تسليم المدينة؟",
          options: ["أن يقدم عمر بنفسه ويكتب لهم الأمان", "أن ينسحب المسلمون من الشام", "مهلة عشر سنوات"], answer: 0,
          explain: "اشترطوا قدوم الخليفة نفسه، فقدم عمر رضي الله عنه وكتب لهم عهد الأمان." },
        { type: "choice", q: "ماذا ضمن عهد الأمان لأهل القدس؟",
          options: ["الأمان على أنفسهم وأموالهم وكنائسهم", "إخلاء المدينة", "هدم الكنائس"], answer: 0,
          explain: "أعطاهم أمانًا لأنفسهم وأموالهم وكنائسهم وصلبانهم، لا تُسكن كنائسهم ولا تُهدم." },
        { type: "choice", q: "أين صلّى عمر رضي الله عنه حين دخل كنيسة القيامة وحان وقت الصلاة (في الرواية المشهورة)؟",
          options: ["خارجها، خشية أن تُتخذ بعده مسجدًا", "داخلها على المذبح", "لم يصلِّ ذلك اليوم"], answer: 0,
          explain: "روى المؤرخون أنه صلّى خارجها وقال لو صلّى داخلها لاتخذها المسلمون مسجدًا من بعده." }
      ] },
    { id: "salahuddin", titleAr: "صلاح الدين: خريطة حطّين والماء", titleEn: "Salahuddin: Hattin, Water and Terrain",
      goalAr: "استكشف كيف حسم الماء والتضاريس معركة حطّين سنة 583هـ/1187م.",
      watch: null,
      sourceAr: "المصدر: الكامل في التاريخ لابن الأثير، والنوادر السلطانية لبهاء الدين بن شداد.",
      steps: [
        { type: "choice", q: "أين كان جيش الصليبيين قبل المعركة؟",
          options: ["عند صفورية قرب الماء", "داخل القدس", "على ساحل عكا"], answer: 0,
          explain: "تجمعوا عند صفورية قرب عيون الماء، وتردد قادتهم بين البقاء والمسير." },
        { type: "choice", q: "ما الخطأ القاتل في مسيرهم إلى حطّين؟",
          options: ["السير في حرّ شديد بعيدًا عن الماء", "السير ليلًا", "حمل ماء أكثر من اللازم"], answer: 0,
          explain: "ساروا في قيظ يوليو عبر أرض جافة، فأنهكهم العطش قبل القتال." },
        { type: "choice", q: "كيف استخدم صلاح الدين التضاريس والماء؟",
          options: ["سيطر على الماء حول بحيرة طبريا وترك العطش يعمل", "حفر خندقًا حول القدس", "أغرق الوادي"], answer: 0,
          explain: "نزل جيشه قرب الماء، وحال بين الصليبيين وبينه، فانهاروا عطشًا على قرني حطّين." },
        { type: "choice", q: "ما نتيجة حطّين الكبرى؟",
          options: ["انفتح الطريق لاسترداد القدس في العام نفسه", "انتهت الحروب الصليبية فورًا", "سقطت دمشق"], answer: 0,
          explain: "بعد حطّين استُردت مدن الساحل ثم القدس في رجب 583هـ/أكتوبر 1187م." }
      ] },
    { id: "waq-waq", titleAr: "الواق واق: من أين يأتي الصوت؟", titleEn: "Waq Waq: Where Does the Sound Come From?",
      goalAr: "ابحث عن مصدر صوت «واق واق» في الحكاية، وقارن الرواية بالتفسيرات المحتملة.",
      watch: null, marvel: true,
      sourceAr: "المصدر: عجائب المخلوقات وغرائب الموجودات لزكريا القزويني — حكاية منقولة كما رُويت، لا حقيقة مثبتة.",
      steps: [
        { type: "choice", q: "في الحكاية، من أين يصدر صوت «واق واق»؟",
          options: ["من ثمر شجر على هيئة رؤوس تتكلم عند سقوطها", "من طائر معروف موثق", "من أمواج البحر"], answer: 0,
          explain: "هكذا روى القزويني: شجر يثمر ما يشبه الرؤوس، فإذا سقطت صاحت «واق واق»." },
        { type: "choice", q: "هل ثبت وجود هذه الجزيرة بهذا الوصف؟",
          options: ["لا، لم يثبت؛ هي من حكايات كتب العجائب", "نعم، موثقة بالصور", "نعم، زارها القزويني بنفسه"], answer: 0,
          explain: "القزويني جمع ما رواه البحّارة والرحالة؛ لم يدّعِ مشاهدة كل ما نقله." },
        { type: "choice", q: "ما التفسيرات المحتملة التي يقترحها الباحثون لمثل هذه الحكايات؟",
          options: ["مبالغات بحّارة أو أصوات طبيعية فُسّرت بالخيال", "تسجيلات صوتية قديمة", "خرائط حديثة"], answer: 0,
          explain: "كثير من حكايات العجائب خلطت مشاهدات حقيقية بمبالغة وخيال البحّارة." },
        { type: "choice", q: "كيف نقرأ كتب العجائب اليوم؟",
          options: ["تراث قصصي ممتع نميّز فيه الرواية عن الإثبات", "مرجع علمي نهائي", "نرفض قراءتها أصلًا"], answer: 0,
          explain: "نستمتع بها كتراث، ونفصل ما رُوي عمّا يمكن إثباته بالدليل." }
      ] },
    { id: "nasnas", titleAr: "النسناس: طابق الوصف مع المخطوطة", titleEn: "The Nasnas: Match the Manuscript",
      goalAr: "طابق أوصاف المخلوق كما وردت في كتب التراث، وميّز الوصف من التفسير.",
      watch: null, marvel: true,
      sourceAr: "المصدر: حياة الحيوان الكبرى للدميري نقلًا عن مروج الذهب للمسعودي — حكاية منقولة، لا وصف مثبت.",
      steps: [
        { type: "choice", q: "كيف وُصف النسناس في الحكاية؟",
          options: ["نصف إنسان: له نصف رأس وعين واحدة ويد ورجل واحدة", "طائر بأربعة أجنحة", "سمكة تتكلم"], answer: 0,
          explain: "هكذا جاء الوصف في كتب العجائب: شقّ إنسان يقفز على رجل واحدة." },
        { type: "choice", q: "أين قيل إنه يوجد؟",
          options: ["في جزر وبلاد بعيدة يروي عنها البحّارة", "في سوق بغداد", "في حديقة الخليفة"], answer: 0,
          explain: "نُسب إلى بلاد نائية لم يصلها أكثر القرّاء، كعادة حكايات العجائب." },
        { type: "choice", q: "ما التفسير المحتمل الذي يذكره بعض الباحثين؟",
          options: ["ربما رأى الرواة قردة كالبابون فبالغوا في وصفها", "إنه مثبت مخبريًّا", "إنه منقرض موثق بالهياكل"], answer: 0,
          explain: "هذا احتمال فقط، لا حقيقة مؤكدة؛ النص يبقى حكاية منقولة." },
        { type: "choice", q: "ما الموقف العلمي السليم من الحكاية؟",
          options: ["نرويها كتراث ولا نقدّمها كحقيقة", "نصدّق كل وصف حرفيًّا", "نكذّب المؤلفين ونحتقرهم"], answer: 0,
          explain: "نحترم التراث ونقرؤه بعين ناقدة تميّز الرواية من الإثبات." }
      ] },
    { id: "giant-fish", titleAr: "السمكة العملاقة: جزيرة أم سمكة؟", titleEn: "The Giant Fish: Island or Fish?",
      goalAr: "قارن وصف البحّارة لحجم السمكة بالسفينة، واكتشف لحظة انكشاف الحكاية.",
      watch: null, marvel: true,
      sourceAr: "المصدر: عجائب المخلوقات للقزويني وحكايات البحّارة — منقولة كما رُويت، لا حقيقة مثبتة.",
      steps: [
        { type: "choice", q: "ماذا ظنّ البحّارة حين رأوا ظهر السمكة؟",
          options: ["جزيرة صغيرة فنزلوا عليها", "سفينة أخرى", "حوتًا صغيرًا"], answer: 0,
          explain: "في الحكاية بدا ظهرها أرضًا ساكنة، فنزلوا وأوقدوا النار للطبخ." },
        { type: "choice", q: "ما الذي كشف لهم الحقيقة؟",
          options: ["تحرّكت «الجزيرة» حين أحسّت بحرارة النار", "تكلّمت السمكة", "ظهرت خريطة"], answer: 0,
          explain: "تحركت تحتهم فهربوا إلى السفينة؛ هكذا تنتهي الحكاية المشهورة." },
        { type: "choice", q: "كيف وُصف حجمها مقارنة بالسفينة في الروايات؟",
          options: ["أكبر من السفينة بكثير حتى ظُنّت جزيرة", "بحجم قارب صغير", "أصغر من السفينة"], answer: 0,
          explain: "المبالغة في الحجم هي قلب الحكاية؛ لا قياس موثقًا لها." },
        { type: "choice", q: "هل توجد أسماك ضخمة حقيقية قد تُلهم الحكاية؟",
          options: ["نعم، كقرش الحوت وسمكة الشمس، دون أن تبلغ وصف الجزيرة", "لا توجد أسماك كبيرة أصلًا", "نعم، بحجم جزيرة تمامًا"], answer: 0,
          explain: "أكبر الأسماك الحقيقية ضخمة فعلًا، لكن وصف «الجزيرة المتحركة» من مبالغات البحّارة." }
      ] },
    { id: "women-island", titleAr: "جزيرة النساء: اجمع القرائن", titleEn: "The Island of Women: Gather the Clues",
      goalAr: "اجمع قرائن الحكاية وافصل ما رواه المؤلف عمّا يمكن إثباته.",
      watch: null, marvel: true,
      sourceAr: "المصدر: عجائب المخلوقات للقزويني — حكاية منقولة كما رُويت، لا حقيقة مثبتة.",
      steps: [
        { type: "choice", q: "ما أصل الحكاية كما رواها القزويني؟",
          options: ["جزيرة بعيدة لا يسكنها إلا النساء، يروي عنها البحّارة", "مدينة موثقة بسجلات رسمية", "رحلة قام بها القزويني بنفسه"], answer: 0,
          explain: "نقل القزويني ما شاع في كتب الرحلات والعجائب عن جزيرة نائية." },
        { type: "choice", q: "أي قرينة تُضعف تصديق الحكاية حرفيًّا؟",
          options: ["غياب أي دليل مستقل أو موقع محدد يمكن التحقق منه", "كونها مكتوبة بالعربية", "طول الحكاية"], answer: 0,
          explain: "لا موقع ثابتًا ولا شاهدًا مستقلًّا؛ وهذا نمط حكايات العجائب." },
        { type: "choice", q: "لماذا انتشرت مثل هذه الحكايات؟",
          options: ["فضول الناس نحو المجهول ومبالغات البحّارة في مجالس السمر", "لأنها دروس جغرافيا رسمية", "لأن الخرائط كانت دقيقة"], answer: 0,
          explain: "كانت البحار المجهولة مسرحًا مثاليًّا للخيال والمبالغة." },
        { type: "choice", q: "ما الخلاصة التي نخرج بها؟",
          options: ["نستمتع بالحكاية كتراث ونفصل الرواية عن الإثبات", "نثبتها على الخريطة", "نحذفها من التراث"], answer: 0,
          explain: "قراءة التراث بعين ناقدة تحفظ المتعة والصدق معًا." }
      ] }
  ];
  function advById(id) { return ADVENTURES.filter(function (a) { return a.id === id; })[0] || null; }
  function adventureUrl(id) { return location.origin + location.pathname + "#/adventure/" + id; }

  /* ---------- Task 9: house evolution, 5 -> 10 stages, no downgrade ----------
     Existing ladder (app.js): names [خيمة، كوخ طيني، بيت طيني، بيت بطابقين،
     دار كبيرة], participation days [0,1,4,10,25], plots 1-23 start at
     stage index 2. Display mapping below is monotonic: every old stage
     lands on an equal-or-higher new stage, and nothing stored is changed. */
  var OLD_DAYS = [0, 1, 4, 10, 25];
  var OLD_TO_NEW = [1, 2, 3, 5, 7]; // old index 0..4 -> new stage 1..10
  var STAGES10 = [
    { n: 1, ar: "خيمة صغيرة", days: 0 }, { n: 2, ar: "بيت طيني", days: 1 },
    { n: 3, ar: "بيت بفانوس", days: 4 }, { n: 4, ar: "بيت بحديقة", days: 7 },
    { n: 5, ar: "دار بطابقين", days: 10 }, { n: 6, ar: "دار بنافورة", days: 16 },
    { n: 7, ar: "منزل أندلسي", days: 25 }, { n: 8, ar: "قصر صغير", days: 40 },
    { n: 9, ar: "قصر بحدائق", days: 60 }, { n: 10, ar: "قصر أَثَر الذهبي", days: 90 }
  ];
  function participationDays() {
    var main = lsGet(LS_MAIN, {}), days = main.days || {};
    return Object.keys(days).filter(function (k) { return days[k] && k >= "2026-12-18"; }).length;
  }
  function houseStage() {
    var house = lsGet(LS_HOUSE, null);
    var days = participationDays();
    var oldIdx = 0;
    OLD_DAYS.forEach(function (need, i) { if (days >= need) oldIdx = Math.max(oldIdx, i); });
    if (house && Number(house.plot_index) >= 1 && Number(house.plot_index) <= 23) oldIdx = Math.max(oldIdx, 2);
    var byDays = 1;
    STAGES10.forEach(function (s) { if (days >= s.days) byDays = Math.max(byDays, s.n); });
    var stage = Math.max(OLD_TO_NEW[oldIdx], byDays); // never below earned stage
    var cur = STAGES10[stage - 1], next = STAGES10[stage] || null;
    var pct = next ? Math.min(100, Math.round((days - cur.days) / (next.days - cur.days) * 100)) : 100;
    return { house: house, days: days, oldIdx: oldIdx, stage: stage, cur: cur, next: next, pct: pct,
             remaining: next ? Math.max(0, next.days - days) : 0 };
  }
  function nextTaskAr() {
    var open = ADVENTURES.filter(function (a) { return !isDone(a.id); })[0];
    if (open) return { ar: "أكمل مغامرة «" + open.titleAr.split(":")[0] + "»", href: "#/adventure/" + open.id };
    return { ar: "أكمل تحقيقًا جديدًا من بيت الحكمة", href: "#/investigations" };
  }
  function houseEvolutionHtml() {
    var h = houseStage(), task = nextTaskAr();
    var steps = STAGES10.map(function (s) {
      var cls = s.n < h.stage ? "done" : s.n === h.stage ? "now" : "locked";
      return '<div class="aa-stage ' + cls + '">' + houseSvg(s.n) + "<small>" + s.n + ". " + esc(s.ar) + "</small></div>";
    }).join("");
    return '<section class="aa-card"><h2>تطوّر بيتي</h2>' +
      (h.house && h.house.username ? "<p>بيت <b>@" + esc(h.house.username) + "</b> · أيام المشاركة: <b>" + h.days + "</b></p>"
                                    : '<p class="aa-note">لا بيت مرتبطًا على هذا الجهاز بعد — ابنِ بيتك من القرية، وتقدّمك هنا محفوظ.</p>') +
      '<div class="aa-house-now">' + houseSvg(h.stage) + "<div><strong>المرحلة " + h.stage + "/10: " + esc(h.cur.ar) + "</strong>" +
      (h.next ? "<p>التالي: <b>" + esc(h.next.ar) + "</b> — باقي " + h.remaining + " يوم مشاركة</p>" : "<p>وصلت أعلى مرحلة: قصر أَثَر الذهبي</p>") +
      "</div>" + (h.next ? '<div class="aa-house-next">' + houseSvg(h.next.n) + "<small>معاينة التالي</small></div>" : "") + "</div>" +
      '<div class="aa-bar" role="progressbar" aria-valuenow="' + h.pct + '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + h.pct + '%"></span></div>' +
      '<div class="aa-stages">' + steps + "</div>" +
      '<p class="aa-note">الخبرة (XP) تقيس تعلّمك وترفع لقبك ولا تُنفق أبدًا. عملات المغامرات للتجميل فقط. نقاط اللعبة ليست أجرًا دينيًّا، ولا ترتيب لأحد بعبادته.</p>' +
      '<div class="aa-actions"><a class="aa-btn gold" href="' + esc(task.href) + '">مهمتك التالية: ' + esc(task.ar) + "</a></div></section>";
  }

  /* ---------- Task 10: customization (lantern / tree / fountain) ---------- */
  var ITEMS = [
    { id: "lantern", ar: "فانوس ذهبي", price: 30, descAr: "فانوس يضيء مدخل بيتك ليلًا." },
    { id: "tree", ar: "شجرة نخيل", price: 50, descAr: "نخلة تظلّل فناء بيتك." },
    { id: "fountain", ar: "نافورة أندلسية", price: 120, descAr: "نافورة حجرية في قلب الفناء." }
  ];
  /* Idempotent purchase: owned-check + per-item transaction guard +
     balance check happen before any deduction; double-taps, retries and
     reloads can never deduct twice or go negative. */
  function purchase(itemId) {
    var item = ITEMS.filter(function (i) { return i.id === itemId; })[0];
    if (!item) return { ok: false, reason: "unknown-item" };
    var s = modState();
    if (s.owned[itemId]) { s.placed[itemId] = true; saveMod(s); return { ok: true, already: true, coins: s.coins }; }
    if (s.coins < item.price) return { ok: false, reason: "insufficient", coins: s.coins, price: item.price };
    s.coins -= item.price;
    s.owned[itemId] = true; s.placed[itemId] = true;
    s.tx["buy-" + itemId] = { price: item.price, at: new Date().toISOString() };
    saveMod(s);
    return { ok: true, already: false, coins: s.coins };
  }
  function setPlaced(itemId, placed) {
    var s = modState();
    if (!s.owned[itemId]) return { ok: false, reason: "not-owned" };
    s.placed[itemId] = !!placed; saveMod(s);   // remove/re-place is free
    return { ok: true, coins: s.coins };
  }
  function customizeHtml(previewId) {
    var s = modState(), h = houseStage();
    var preview = previewId && ITEMS.some(function (i) { return i.id === previewId; }) ? previewId : null;
    var sceneItems = ITEMS.filter(function (i) { return s.placed[i.id] || i.id === preview; })
      .map(function (i) { return '<span class="aa-scene-item aa-' + i.id + (i.id === preview && !s.placed[i.id] ? " aa-previewing" : "") + '">' + itemSvg(i.id) + "</span>"; }).join("");
    var cards = ITEMS.map(function (i) {
      var owned = !!s.owned[i.id], placed = !!s.placed[i.id];
      var afford = s.coins >= i.price;
      return '<div class="aa-item">' + itemSvg(i.id) + "<strong>" + esc(i.ar) + "</strong><p>" + esc(i.descAr) + "</p>" +
        "<p>السعر: <b>" + i.price + " عملة</b> · رصيدك: <b>" + s.coins + "</b></p>" +
        '<div class="aa-actions">' +
        '<button class="aa-btn" type="button" data-aa-preview="' + i.id + '">معاينة</button>' +
        (owned
          ? (placed ? '<button class="aa-btn" type="button" data-aa-remove="' + i.id + '">إزالة للمخزون</button>'
                    : '<button class="aa-btn gold" type="button" data-aa-place="' + i.id + '">إعادة وضع من المخزون</button>')
          : '<button class="aa-btn gold" type="button" data-aa-buy="' + i.id + '"' + (afford ? "" : " disabled") + ">" +
            (afford ? "شراء" : "رصيد غير كافٍ") + "</button>") +
        "</div><div class=\"aa-confirm\" id=\"aa-confirm-" + i.id + "\"></div></div>";
    }).join("");
    return '<section class="aa-card"><h2>خصّص بيتي</h2>' +
      "<p>رصيدك: <b>" + s.coins + " عملة مغامرات</b> — تُكسب بإكمال المغامرات، ولا تُشترى بمال حقيقي.</p>" +
      '<div class="aa-scene">' + houseSvg(h.stage) + sceneItems + "</div>" +
      (preview ? '<p class="aa-note">معاينة قبل الشراء — لم يُخصم شيء بعد.</p>' : "") +
      '<div class="aa-items">' + cards + "</div></section>";
  }
  function bindCustomize(root) {
    root.querySelectorAll("[data-aa-preview]").forEach(function (b) {
      b.onclick = function () { renderMyHouse(b.dataset.aaPreview); };
    });
    root.querySelectorAll("[data-aa-buy]").forEach(function (b) {
      b.onclick = function () {
        var item = ITEMS.filter(function (i) { return i.id === b.dataset.aaBuy; })[0];
        var box = root.querySelector("#aa-confirm-" + item.id);
        var s = modState();
        box.innerHTML = "<p>تأكيد شراء <b>" + esc(item.ar) + "</b> بـ" + item.price +
          " عملة؟ رصيدك بعد الشراء: <b>" + (s.coins - item.price) + "</b></p>" +
          '<div class="aa-actions"><button class="aa-btn gold" type="button" data-aa-confirm-yes="' + item.id + '">تأكيد الشراء</button>' +
          '<button class="aa-btn" type="button" data-aa-confirm-no="1">إلغاء</button></div>';
        box.querySelector("[data-aa-confirm-yes]").onclick = function (ev) {
          ev.currentTarget.disabled = true;               // double-tap guard
          var r = purchase(item.id);
          renderMyHouse(null, r.ok ? (r.already ? "العنصر عندك أصلًا — لم يُخصم شيء." : "تم الشراء ووُضع العنصر عند بيتك.") : "تعذّر الشراء: رصيد غير كافٍ.");
        };
        box.querySelector("[data-aa-confirm-no]").onclick = function () { box.innerHTML = ""; };
      };
    });
    root.querySelectorAll("[data-aa-remove]").forEach(function (b) {
      b.onclick = function () { setPlaced(b.dataset.aaRemove, false); renderMyHouse(null, "أُزيل إلى المخزون — إعادة وضعه مجانية."); };
    });
    root.querySelectorAll("[data-aa-place]").forEach(function (b) {
      b.onclick = function () { setPlaced(b.dataset.aaPlace, true); renderMyHouse(null, "أُعيد وضع العنصر من المخزون دون شراء جديد."); };
    });
  }

  /* ---------- Inline SVG art (symbolic, faceless, no music) ---------- */
  function icon(name) {
    var p = { book: "M6 3h12v18H6zM9 7h6M9 11h6", scroll: "M7 4h10v16H7zM7 8h10M7 16h10",
      ship: "M4 16h16l-2 4H6zM12 4v12M12 6l6 6h-6", scale: "M12 4v14M6 20h12M5 8l-2 5h4zM19 8l-2 5h4zM5 8h14",
      mosque: "M5 21v-8a7 7 0 0 1 14 0v8M12 3v3M3 21h18", minaret: "M10 21V9l2-5 2 5v12M8 21h8M10 13h4" }[name] || "M12 4v16";
    return '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + p + '"/></svg>';
  }
  function houseSvg(stage) {
    var roof = stage >= 7 ? "#c9a227" : stage >= 5 ? "#8a5a33" : "#a9743f";
    var body = stage === 1 ? '<path d="M50 18 L88 82 H12 Z" fill="#d9c39a"/><path d="M50 44 L64 82 H36 Z" fill="#8a6b42"/>'
      : '<rect x="24" y="42" width="52" height="40" fill="#e8dcc3"/>' +
        (stage >= 5 ? '<rect x="32" y="24" width="36" height="20" fill="#efe3cb"/>' : "") +
        '<path d="M18 44 L50 ' + (stage >= 5 ? 14 : 26) + ' L82 44 Z" fill="' + roof + '"/>' +
        '<rect x="44" y="60" width="12" height="22" fill="#6b4a2a"/>' +
        (stage >= 3 ? '<circle cx="66" cy="56" r="4" fill="#f2c94c"/>' : "") +
        (stage >= 4 ? '<circle cx="18" cy="78" r="7" fill="#2e7d5b"/><circle cx="84" cy="78" r="7" fill="#2e7d5b"/>' : "") +
        (stage >= 6 ? '<ellipse cx="50" cy="88" rx="14" ry="4" fill="#7fc4c9"/>' : "") +
        (stage >= 8 ? '<rect x="12" y="34" width="10" height="48" fill="#e8dcc3"/><rect x="78" y="34" width="10" height="48" fill="#e8dcc3"/>' : "") +
        (stage >= 10 ? '<circle cx="50" cy="10" r="5" fill="#f2c94c"/>' : "");
    return '<svg class="aa-house-svg" viewBox="0 0 100 96" role="img" aria-label="مرحلة البيت ' + stage + '">' + body + "</svg>";
  }
  function itemSvg(id) {
    if (id === "lantern") return '<svg class="aa-item-svg" viewBox="0 0 48 64" aria-hidden="true"><path d="M24 4v6M14 14h20l4 10v22l-4 10H14l-4-10V24z" fill="none" stroke="#c9a227" stroke-width="3"/><circle cx="24" cy="35" r="8" fill="#f2c94c"/></svg>';
    if (id === "tree") return '<svg class="aa-item-svg" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 62V34" stroke="#8a5a33" stroke-width="5"/><path d="M32 34C22 20 10 18 4 24M32 34c10-14 22-16 28-10M32 34c-4-16-14-22-22-20M32 34c4-16 14-22 22-20" fill="none" stroke="#2e7d5b" stroke-width="4" stroke-linecap="round"/></svg>';
    return '<svg class="aa-item-svg" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8v26M32 14c-8 4-10 10-10 16M32 14c8 4 10 10 10 16" fill="none" stroke="#7fc4c9" stroke-width="4" stroke-linecap="round"/><ellipse cx="32" cy="48" rx="24" ry="8" fill="#bfe3e8"/><path d="M14 52h36l-4 8H18z" fill="#cbbfa5"/></svg>';
  }

  /* ---------- Overlay + adventure player ---------- */
  var overlay = null;
  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement("div");
    overlay.id = "atharAdventures"; overlay.className = "aa-overlay hidden";
    overlay.setAttribute("dir", lang() === "en" ? "ltr" : "rtl");
    document.body.appendChild(overlay);
    return overlay;
  }
  function showOverlay(html) {
    var o = ensureOverlay();
    o.innerHTML = '<div class="aa-wrap">' + html + "</div>";
    o.classList.remove("hidden"); o.scrollTop = 0;
    document.body.classList.add("aa-open");
  }
  function closeOverlay() {
    if (overlay) overlay.classList.add("hidden");
    document.body.classList.remove("aa-open");
  }
  function returnBtn() {
    return '<div class="aa-actions"><button class="aa-btn" type="button" data-aa-return="1">العودة للقرية</button>' +
      '<a class="aa-btn" href="#/adventures">كل المغامرات</a></div>';
  }
  function bindReturn(root) {
    root.querySelectorAll("[data-aa-return]").forEach(function (b) { b.onclick = returnToVillage; });
  }

  function renderList() {
    var cards = ADVENTURES.map(function (a) {
      return '<a class="aa-adv-card" href="#/adventure/' + a.id + '"><strong>' + esc(a.titleAr) + "</strong>" +
        (a.marvel ? '<span class="aa-badge">' + MARVEL + "</span>" : "") +
        (isDone(a.id) ? '<span class="aa-badge done">مكتملة ✓</span>' : "") +
        "<p>" + esc(a.goalAr) + "</p><small>" + a.steps.length + " خطوات · مكافأة مرة واحدة +" +
        REWARD_XP + " XP و+" + REWARD_COINS + " عملة</small></a>";
    }).join("");
    showOverlay('<div class="aa-card"><h2>مغامرات الحلقات</h2>' +
      "<p>أَثَر — قرية تكبر كلما تعلّمت. كل مغامرة مرتبطة بحلقة، ومكافأتها مرة واحدة فقط.</p>" +
      '<div class="aa-grid">' + cards + "</div>" + returnBtn() + "</div>");
    bindReturn(overlay);
  }

  function renderAdventure(id) {
    var a = advById(id);
    if (!a) { renderList(); return; }
    if ((location.hash || "").indexOf("#/village") === 0) captureReturn();
    var stepIdx = 0, picked = [], batchDone = 0, finished = false;

    function header() {
      return '<div class="aa-card"><h2>' + esc(a.titleAr) + "</h2>" +
        (a.marvel ? '<span class="aa-badge">' + MARVEL + "</span>" : "") +
        "<p><b>الهدف:</b> " + esc(a.goalAr) + "</p>" +
        '<p class="aa-note">' + esc(a.sourceAr) + "</p>" +
        (isDone(a.id) ? '<p class="aa-note">أكملت هذه المغامرة من قبل — إعادتها للمتعة، والمكافأة لا تتكرر.</p>' : "");
    }
    function actionsHtml() {
      return '<div class="aa-actions">' +
        (a.watch ? '<a class="aa-btn gold" href="' + esc(a.watch) + '" target="_blank" rel="noopener">شاهد الحلقة</a>' : "") +
        '<button class="aa-btn" type="button" data-aa-copy="1">انسخ رابط المغامرة</button>' +
        '<button class="aa-btn" type="button" data-aa-return="1">العودة للبيت / القرية</button></div>' +
        '<p class="aa-note" data-aa-copy-msg=""></p>';
    }
    function bindCommon() {
      bindReturn(overlay);
      var c = overlay.querySelector("[data-aa-copy]");
      if (c) c.onclick = function () {
        var url = adventureUrl(a.id), msg = overlay.querySelector("[data-aa-copy-msg]");
        function done(ok) { if (msg) msg.textContent = ok ? "نُسخ الرابط: " + url : url; }
        if (navigator.clipboard && navigator.clipboard.writeText)
          navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(false); });
        else done(false);
      };
    }
    function finish() {
      if (finished) return; finished = true;
      var r = grantReward(a.id), task = nextTaskAr();
      showOverlay(header() + '<div class="aa-result"><h3>أحسنت! أكملت المغامرة</h3>' +
        (r.granted ? "<p>مكافأتك: <b>+" + r.xp + " XP</b> و<b>+" + r.coins + " عملة مغامرات</b> (مرة واحدة فقط).</p>"
                   : "<p>المكافأة مأخوذة من قبل — لم يتضاعف رصيدك.</p>") +
        "<p>الخطوة التالية: " + esc(task.ar) + '</p><div class="aa-actions">' +
        '<a class="aa-btn gold" href="' + esc(task.href) + '">تابع</a>' +
        '<a class="aa-btn" href="#/my-house">شوف بيتي وتطوّره</a></div></div>' +
        actionsHtml() + "</div>");
      bindCommon();
    }
    function explainThenNext(step) {
      var box = overlay.querySelector("[data-aa-feedback]");
      box.innerHTML = '<p class="aa-explain">' + esc(step.explain) + "</p>" +
        '<p class="aa-note">' + esc(a.sourceAr) + "</p>" +
        '<button class="aa-btn gold" type="button" data-aa-next="1">' +
        (stepIdx >= a.steps.length - 1 ? "إنهاء المغامرة" : "الخطوة التالية") + "</button>";
      box.querySelector("[data-aa-next]").onclick = function () {
        stepIdx++; picked = []; batchDone = 0;
        if (stepIdx >= a.steps.length) finish(); else renderStep();
      };
    }
    function renderStep() {
      var step = a.steps[stepIdx];
      var body = "";
      if (step.type === "choice") {
        body = '<div class="aa-options">' + step.options.map(function (o, i) {
          return '<button class="aa-option" type="button" data-aa-opt="' + i + '">' + esc(o) + "</button>";
        }).join("") + "</div>";
      } else if (step.type === "order") {
        body = '<div class="aa-options">' + step.items.map(function (o, i) {
          return '<button class="aa-option" type="button" data-aa-ord="' + i + '">' + esc(o) + "</button>";
        }).join("") + '</div><p class="aa-note" data-aa-picked="">اخترت: —</p>';
      } else if (step.type === "batch") {
        body = '<div class="aa-palms" aria-hidden="true">' +
          Array.from({ length: step.batches }, function (_, i) {
            return '<span class="aa-palm' + (i < batchDone ? " planted" : "") + '">' + itemSvg("tree") + "</span>";
          }).join("") + "</div>" +
          '<p>غُرست <b data-aa-batch-count="0">0</b> من ' + step.total + " نخلة</p>" +
          '<button class="aa-btn gold" type="button" data-aa-batch="1">ازرع دفعة (' + step.per + " نخلة)</button>";
      }
      showOverlay(header() +
        '<p class="aa-progress">الخطوة ' + (stepIdx + 1) + " من " + a.steps.length + "</p>" +
        '<div class="aa-bar"><span style="width:' + Math.round(stepIdx / a.steps.length * 100) + '%"></span></div>' +
        "<h3>" + esc(step.q) + "</h3>" + body +
        '<div data-aa-feedback=""></div>' + actionsHtml() + "</div>");
      bindCommon();
      overlay.querySelectorAll("[data-aa-opt]").forEach(function (b) {
        b.onclick = function () {
          var i = Number(b.dataset.aaOpt);
          if (i === step.answer) { b.classList.add("correct"); disableOptions(); explainThenNext(step); }
          else { b.classList.add("wrong"); b.disabled = true;
            overlay.querySelector("[data-aa-feedback]").innerHTML = '<p class="aa-try">ليست هذه — جرّب خيارًا آخر.</p>'; }
        };
      });
      overlay.querySelectorAll("[data-aa-ord]").forEach(function (b) {
        b.onclick = function () {
          var i = Number(b.dataset.aaOrd);
          if (step.order[picked.length] === i) {
            picked.push(i); b.disabled = true; b.classList.add("correct");
            b.textContent = picked.length + ". " + step.items[i];
            overlay.querySelector("[data-aa-picked]").textContent =
              "اخترت: " + picked.map(function (p) { return step.items[p]; }).join(" ← ");
            if (picked.length === step.order.length) explainThenNext(step);
          } else {
            b.classList.add("wrong"); setTimeout(function () { b.classList.remove("wrong"); }, 600);
            overlay.querySelector("[data-aa-feedback]").innerHTML = '<p class="aa-try">ليست المحطة التالية — فكّر في التسلسل.</p>';
          }
        };
      });
      var bb = overlay.querySelector("[data-aa-batch]");
      if (bb) bb.onclick = function () {
        if (batchDone >= step.batches) return;
        batchDone++;
        overlay.querySelectorAll(".aa-palm").forEach(function (p, i) { p.classList.toggle("planted", i < batchDone); });
        overlay.querySelector("[data-aa-batch-count]").textContent = String(batchDone * step.per);
        if (batchDone >= step.batches) { bb.disabled = true; explainThenNext(step); }
      };
      function disableOptions() { overlay.querySelectorAll(".aa-option").forEach(function (x) { x.disabled = true; }); }
    }
    renderStep();
  }

  function renderMyHouse(previewId, notice) {
    showOverlay((notice ? '<p class="aa-notice">' + esc(notice) + "</p>" : "") +
      '<a class="aw-entry" href="#/play/world/room">ادخل بيتك ورتّب مجلسك ←</a>' +
      houseEvolutionHtml() + customizeHtml(previewId) +
      '<div class="aa-card">' + returnBtn() + "</div>");
    bindReturn(overlay); bindCustomize(overlay);
  }

  /* ---------- Routing: #/adventure/<id>, #/adventures, #/my-house ---------- */
  function route() {
    var h = location.hash || "";
    var m = h.match(/^#\/adventure\/([a-z0-9-]+)/i);
    if (m) { renderAdventure(m[1].toLowerCase()); return; }
    if (/^#\/adventures\b/.test(h)) { renderList(); return; }
    if (/^#\/my-house\b/.test(h)) { renderMyHouse(null); return; }
    closeOverlay();
  }
  window.addEventListener("hashchange", route);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", route);
  else route();

  window.AtharAdventures = {
    landmarks: LANDMARKS, adventures: ADVENTURES, items: ITEMS, stages10: STAGES10,
    openLandmark: openLandmark, captureReturn: captureReturn, returnToVillage: returnToVillage,
    setMapHooks: function (capture, restore) { mapHooks.capture = capture || null; mapHooks.restore = restore || null; },
    adventureUrl: adventureUrl, isDone: isDone, grantReward: grantReward,
    houseStage: houseStage, houseEvolutionHtml: houseEvolutionHtml,
    customizeHtml: customizeHtml, purchase: purchase, setPlaced: setPlaced,
    coins: function () { return modState().coins; },
    renderList: renderList, renderAdventure: renderAdventure, renderMyHouse: renderMyHouse
  };
})();
