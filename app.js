(function () {
  "use strict";
  var C = window.ATHAR_CONFIG || {};
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  // ---------- Language (Arabic default, English toggle, saved) ----------
  var LANG = "ar";
  try { if (localStorage.getItem("athar-lang") === "en") LANG = "en"; } catch (e) {}
  var UI = {
    ar: {
      doc_title: "أَثَر | ATHAR — نور الأولين",
      doc_desc: "اكتشف التاريخ، حلّ اللغز، واترك أثرًا. تحقيقات وألعاب في التاريخ الإسلامي من نور الأولين.",
      nav_home: "الرئيسية", nav_inv: "التحقيقات", nav_games: "الألعاب", nav_lib: "المكتبة",
      nav_leaders: "المتصدرون", nav_profile: "ملفي", lang_btn: "EN",
      eyebrow: "نور الأولين يقدّم", hero_badge: "قصص الصحابة موثقة بالمصادر | بلا موسيقى",
      hero_h1: "هل أنت مستعد لاكتشاف<br>ما وراء الروايات؟",
      tagline: "تعلّم في 3 دقائق، طبّق اليوم، وشارك الأجر",
      cta_start: "ابدأ أول تحقيق", cta_games: "ساحة الألعاب",
      tile_inv_sub: "ملفات موثقة بالمصادر", tile_games_sub: "تحديات ومعركة أصدقاء",
      tile_lib_sub: "كتب حقيقية وخطة قراءة", tile_village_sub: "ابحث عن بيتك باليوزر",
      guest_play: "العب كضيف فورًا، بدون تسجيل",
      step1: "افتح الدليل", step2: "أجب عن السؤال", step3: "اجمع XP وارتقِ بلقبك",
      bn_home: "الرئيسية", bn_inv: "التحقيقات", bn_games: "الألعاب", bn_lib: "المكتبة", bn_leaders: "المتصدرون", bn_profile: "ملفي",
      back_files: "→ كل الملفات", read_more: "اقرأ", read_less: "إغلاق",
      daily_h: "⚡ تحدي اليوم", inv_h: "🔍 غرفة التحقيقات",
      inv_sub: "اختر ملفًا، افتح أدلته، واكسب 50 XP.",
      games_h: "🎮 ساحة الألعاب", tab_quiz: "اختيار من متعدد", tab_order: "ترتيب الأحداث",
      tab_guess: "تخمين الشخصية", tab_speed: "⏱️ تحدي 60 ثانية", lib_h: "📚 مكتبة الكتب الحقيقية", leaders_h: "🏆 قاعة المتصدرين",
      leaders_sub: "أعلى المحققين المسجلين نقاطًا — اجمع XP واصعد في القائمة.",
      profile_h: "👤 ملف المحقق", footer_tag: "قصص الصحابة موثقة بالمصادر | بلا موسيقى 🌙",
      f_instagram: "إنستغرام", f_tiktok: "تيك توك", f_youtube: "يوتيوب", f_support: "ادعمنا",
      f_privacy: "سياسة الخصوصية",
      footer_note: "كل المحتوى التاريخي موثق بمصادره، ولا يُصوَّر الأنبياء عليهم السلام.",
      auth_title: "تسجيل الدخول إلى أَثَر",
      auth_note: "سجّل لحفظ تقدمك ونقاطك على كل أجهزتك، أو تابع كضيف.",
      google_btn: "الدخول بحساب جوجل", divider: "أو بالإيميل",
      email_ph: "البريد الإلكتروني", pass_ph: "كلمة المرور",
      login_btn: "دخول", signup_btn: "إنشاء حساب جديد", close_label: "إغلاق",
      sign_in: "تسجيل الدخول", my_account: "حسابي",
      levels: ["مبتدئ", "مستكشف الطريق", "مستكشف", "باحث", "محقق الطريق", "محقق", "مؤرخ الطريق", "مؤرخ", "حارس الطريق", "حارس الأثر"],
      stat_inv: "تحقيقات موثقة", stat_games: "أنماط ألعاب", stat_lib: "كتابًا حقيقيًا",
      stat_titles: "ألقاب للمحققين", source: "المصدر",
      daily_prize: "الجائزة 20 XP", daily_ok_award: "أحسنت! +20 XP ⚡",
      daily_ok_done: "أحسنت! أخذت جائزة اليوم من قبل.",
      daily_wrong: "ليست الإجابة الصحيحة، حاول مرة أخرى.",
      minutes: "دقائق", open_file: "افتح الملف", completed: " ✅ مكتمل",
      file_closed: "🏅 أغلقت ملف: ", answered: "أجبت صحيحًا عن {a} من {b} أدلة.",
      got_xp: " حصلت على {n} XP.", already_done: " سبق أن أكملت هذا التحقيق.",
      close: "إغلاق", evidence: "الدليل {a} من {b}", correct: "✅ صحيح. ",
      finish_inv: "إنهاء التحقيق", next_evidence: "الدليل التالي",
      quiz_end: "انتهى الاختبار 🎯", your_score: "نتيجتك: {a} من {b}",
      daily_award_taken: " · جائزة اليوم مأخوذة", play_again: "العب مجددًا",
      question_of: "سؤال {a} من {b}",
      quiz_correct: "✅ أحسنت! +10 XP عند الإنهاء",
      quiz_wrong: "❌ الإجابة الصحيحة مظللة بالأخضر", next: "التالي",
      move_up: "أعلى", move_down: "أسفل", check_order: "تحقق من الترتيب",
      order_ok: "✅ ترتيب صحيح!", order_wrong: "❌ ليس بعد، راجع التسلسل وحاول مجددًا.",
      guess_end: "انتهت الجولة 🕵️", you_knew: "عرفت {a} من {b}",
      person_of: "شخصية {a} من {b}", who_am_i: "من أنا؟", more_clue: "دليل إضافي",
      knew_it: "✅ عرفته!",
      arena_score: "⭐ النقاط: {n}", arena_streak: "سلسلة صحيحة: {n}",
      arena_attempts: "المحاولات: {n}", arena_clue: "الدليل {n}",
      arena_daily_sub: "سؤال واحد اليوم… إجابة واحدة تصنع سلسلتك",
      arena_quiz_sub: "أسئلة موثقة بالمصادر، بلا تكرار",
      arena_order_sub: "رتّب الأحداث من الأقدم إلى الأحدث",
      arena_guess_sub: "أدلة تتكشف… خمّن قبل أن تكتمل الصورة",
      col_investigator: "المحقق", col_title: "اللقب", you: "أنت", guest: "ضيف",
      title_label: "اللقب: ", inv_done: "تحقيقات مكتملة: ",
      remaining: "باقي {n} XP للقب «{t}»", top_title: "وصلت أعلى لقب: حارس الأثر 🏆",
      logout: "تسجيل الخروج",
      guest_note: "أنت في وضع الضيف: تقدمك محفوظ على هذا الجهاز فقط. سجّل الدخول لحفظه في حسابك.",
      auth_not_enabled_note: "التسجيل لم يُفعَّل بعد في هذه النسخة (ينقص مفتاح Supabase العام في config.js). يمكنك اللعب كضيف الآن.",
      auth_not_enabled: "التسجيل غير مفعّل بعد في هذه النسخة.",
      signing_in: "جارٍ الدخول…", welcome_back: "أهلًا بعودتك 🌙",
      creating: "جارٍ إنشاء الحساب…",
      check_email: "تم! افتح بريدك واضغط رابط التأكيد ثم سجّل الدخول.",
      save_now: "احفظ تقدمي",
      save_banner: "🎉 جمعت {n} XP! احفظ تقدمك بحساب جوجل حتى لا يضيع عند تغيير الجهاز.",
      leader_empty_h: "كن أول من يتصدر هذا الأسبوع 🏆",
      leader_empty_p: "لا مسجلين في القائمة بعد. اجمع XP وسجّل حسابك لتكون أول من يتصدر.",
      leader_you: "نقاطك الحالية: {n} XP · لقبك: {t}",
      streak_label: "🔥 سلسلة {n} يوم",
      streak_start: "🔥 العب اليوم لتبدأ سلسلتك",
      tomorrow_h: "🌙 تحدي الغد",
      tomorrow_p: "سؤال جديد وجائزة 20 XP بعد منتصف الليل. عد غدًا لتحافظ على سلسلتك!",
      badges_h: "🏅 شاراتي",
      badge_first: "أول ملف", badge_streak3: "3 أيام متتالية", badge_streak7: "7 أيام متتالية",
      badge_all: "كل الملفات", badge_xp100: "100 XP",
      win_total: "مجموع نقاطك: {n} XP", win_title: "لقبك الآن: {t}",
      next_file: "الملف التالي ←", share_wa: "واتساب", copy_link: "نسخ الرابط",
      share_sys: "مشاركة", copied: "تم نسخ الرابط ✅",
      challenge_text: "🏅 أغلقت ملف «{t}» في أَثَر وحصلت على {n} XP! هل تقدر تغلقه أنت؟ العب كضيف فورًا:",
      download_card: "📸 بطاقة إنجاز للستوري",
      card_closed: "أغلقت ملف", card_challenge: "هل تقدر تغلقه أنت؟",
      book_note: "📖 أعجبك الملف؟ اقرأ القصة كاملة في كتاب نور الأولين:",
      book_salman: "كتاب سلمان الفارسي — $5", book_bilal: "كتاب بلال بن رباح — $5",
      save_progress_btn: "💾 احفظ تقدمي بحساب جوجل",
      lib_sub: "14 كتابًا حقيقيًا منتقى بعناية: لماذا تقرأه، وخطة قراءة، وزر يوديك للنص الكامل عند المصدر.",
      lib_notice: "النص الكامل عند المصدر (المكتبة الشاملة)، وكتب نور الأولين مدفوعة على Ko-fi. ملخصاتنا أصلية، ولا نرفع أي PDF.",
      lib_search_ph: "ابحث بالعنوان أو المؤلف…", shelf_all: "كل الرفوف", shelf_favs: "⭐ مفضلتي",
      shelf_hadith: "الحديث والأخلاق", shelf_seerah: "السيرة", shelf_history: "الصحابة والتاريخ", shelf_noor: "كتب نور الأولين",
      book_why: "لماذا تقرأه؟", book_who: "لمن يناسب؟", book_plan: "خطة قراءة", book_picks: "مواضع مختارة",
      book_question: "سؤال نقاش", book_read_source: "📖 اقرأ في المصدر", book_details: "تفاصيل الكتاب",
      book_back: "→ كل الكتب", book_paid: "مدفوع ${n} على Ko-fi", book_free_source: "النص عند المصدر",
      fav_add: "☆ أضف للمفضلة", fav_remove: "⭐ في المفضلة", fav_saved: "حُفظ في مفضلتك ⭐", fav_removed: "أُزيل من المفضلة",
      prog_label: "تقدمي:", prog_none: "لم أبدأ", prog_reading: "أقرأ الآن", prog_done: "أنهيته ✅", prog_saved: "حُفظ تقدمك 📚",
      lib_empty: "لا كتب مطابقة. جرّب كلمة أخرى أو رفًا آخر.", articles_h: "📝 مقالات قصيرة",
      benefit_h: "🌿 فائدة اليوم", benefit_meaning: "المعنى", benefit_action: "طبّق اليوم",
      benefit_done_btn: "✅ طبّقتها اليوم (+5 XP)", benefit_done: "أحسنت! طبّقت فائدة اليوم +5 XP 🌿",
      benefit_done_already: "✅ طبّقت فائدة اليوم، عد غدًا لفائدة جديدة",
      benefit_share_text: "🌿 فائدة اليوم من أَثَر: «{t}» — {s}. طبّق اليوم: {a}",
      wird_h: "📖 ورد القراءة اليومي", wird_pick: "اختر كتابك:", wird_today: "ورد اليوم من",
      wird_focus: "ركّز اليوم على:", wird_plan: "خطة الكتاب:", wird_read_btn: "✅ قرأت ورد اليوم (+5 XP)",
      wird_done: "أحسنت! قرأت ورد اليوم +5 XP 📖", wird_done_already: "✅ قرأت ورد اليوم، عد غدًا",
      wird_open: "افتح الكتاب في المكتبة", wird_streak: "🔥 سلسلة الورد: {n} يوم",
      wird_streak_start: "🔥 اقرأ اليوم لتبدأ سلسلة الورد",
      nav_learn: "تعلّم", nav_play: "العب", nav_worship: "عبادة", bn_learn: "تعلّم", bn_play: "العب",
      hub_learn_h: "📚 تعلّم", hub_learn_sub: "تحقيقات ومكتبة وأطلس ومسار… كل التعلم في مكان واحد.",
      hub_play_h: "🎮 العب", hub_play_sub: "ألعاب وقرية ومتصدرون… العب واكسب XP.",
      hub_worship_h: "🌙 عبادة", hub_worship_sub: "أذكار وورد وفائدة اليوم… القليل الدائم.",
      tile_learn_sub: "تحقيقات · مكتبة · أطلس", tile_play_sub: "ألعاب · قرية · متصدرون", tile_worship_sub: "أذكار · ورد · فائدة",
      hub_inv_sub: "ملفات موثقة بالمصادر", hub_lib_sub: "كتب حقيقية وخطط قراءة", hub_atlas_sub: "مدن صنعت التاريخ",
      hub_path_sub: "قصة وفائدة وسؤال كل يوم", hub_verify_sub: "تحقق قبل أن تنشر",
      hub_games_sub: "5 أنماط لعب", hub_village_sub: "بيتك في قرية أَثَر", hub_leaders_sub: "أعلى المحققين نقاطًا",
      hub_speed_sub: "أسئلة سريعة في دقيقة", hub_battle_sub: "واحد ضد واحد حتى 4 ضد 4",
      hub_adhkar_sub: "صباحًا ومساءً بعدّاد", hub_wird_sub: "وردك اليومي في الرئيسية", hub_benefit_sub: "فائدة صغيرة تطبقها اليوم",
      nav_adhkar: "الأذكار", adhkar_h: "🌅 أذكار الصباح والمساء",
      adhkar_sub: "أذكار موثقة من حصن المسلم، بعدّاد لكل ذكر. أكمل أذكارك واكسب +5 XP صباحًا و+5 مساءً.",
      adhkar_morning: "🌅 أذكار الصباح", adhkar_evening: "🌙 أذكار المساء",
      adhkar_now: "وقتها الآن", adhkar_progress: "أنجزت {a} من {b}",
      adhkar_tap: "اضغط للعدّ", adhkar_done_card: "✅ تم", adhkar_repeat: "× {n}",
      adhkar_reset: "↺ إعادة العدّ", adhkar_complete: "🎉 أكملت أذكارك! +5 XP",
      adhkar_complete_already: "✅ أكملت هذه الأذكار اليوم، تقبل الله منك",
      adhkar_home_morning: "🌅 أذكار الصباح", adhkar_home_evening: "🌙 أذكار المساء",
      adhkar_home_sub: "بعدّاد · +5 XP عند الإكمال", adhkar_home_done: "✅ تمت اليوم · +5 XP",
      r_adhkar_morning: "أذكار الصباح", r_adhkar_evening: "أذكار المساء",
      adhkar_lib_link: "🌅 أذكار الصباح والمساء بعدّاد — من حصن المسلم",
      path_cta: "🗓️ مسار 7 أيام للمبتدئ", verify_cta: "🔎 تحقق من معلومة",
      path_h: "🗓️ مسار 7 أيام للمبتدئ", nav_path: "المسار",
      path_sub: "سبعة أيام، كل يوم: قصة وفائدة وسؤال وورد قراءة. أكمل اليوم واكسب 10 XP.",
      path_day: "اليوم {n}", path_story: "قصة اليوم", path_question: "سؤال اليوم",
      path_reading: "ورد القراءة", path_open_story: "افتح قصة اليوم", path_open_book: "افتح الكتاب",
      path_done_btn: "✅ أكملت هذا اليوم (+10 XP)", path_done: "✅ مكتمل",
      path_progress: "أكملت {a} من {b} أيام",
      path_complete_h: "🏅 أكملت مسار 7 أيام!",
      path_complete_p: "بارك الله فيك. صارت عندك عادة يومية: قصة وفائدة وورد. تابع مع فائدة اليوم وورد القراءة في الرئيسية.",
      verify_h: "🔎 تحقق من معلومة", nav_verify: "تحقق",
      verify_sub: "ابحث في قاعدة معلومات موثقة عن الصحابة والتاريخ، مع الحكم والمصدر.",
      verify_ph: "اكتب المعلومة أو كلمات منها… مثال: بلال أول مؤذن",
      verify_btn: "تحقق", verify_popular: "معلومات شائعة:",
      verify_nomatch_h: "ليست في قاعدة معلوماتنا الموثقة بعد",
      verify_nomatch_p: "لا نعطي حكمًا على ما لم نتحقق منه. جرّب كلمات أبسط، أو راجع المصدر الأصلي قبل نشر المعلومة.",
      verdict_true: "✅ صحيح", verdict_disputed: "⚖️ مختلف فيه", verdict_unproven: "⚠️ غير ثابت",
      verify_lib_link: "🔎 سمعت معلومة عن الصحابة؟ تحقق منها قبل أن تنشرها",
      reel_h: "من الريل إلى التحقيق 🎬", nav_reel: "أَثَر",
      reel_sub: "أكمل القصة موثقة بالمصادر، والعب واكسب XP كضيف فورًا.",
      reel_inv_btn: "🔍 افتح التحقيق", reel_book_btn: "📖 الكتاب في المكتبة",
      reel_benefit_btn: "🌿 فائدة اليوم", reel_generic_hook: "قصص الصحابة موثقة بالمصادر، بلا موسيقى… هل تستطيع إغلاق أول ملف؟",
      leader_loading: "جارٍ تحميل المتصدرين…",
      leader_unavailable_h: "قائمة المتصدرين غير متاحة الآن",
      leader_unavailable_p: "تعذّر تحميل القائمة الحقيقية الآن. نقاطك محفوظة، وحاول مرة أخرى بعد قليل.",
      name_h: "✏️ اسمك الظاهر", name_current: "اسمك الظاهر الحالي:",
      name_prompt_h: "👋 اختر اسمك",
      name_prompt_p: "اختر اسمك ليظهر في لوحة المتصدرين بدل «محقق أثر #…».",
      name_label: "الاسم الظاهر", name_ph: "مثال: أبو يوسف",
      name_hint: "من حرفين إلى 30 حرفًا. يظهر في لوحة المتصدرين فقط، وإيميلك لا يظهر أبدًا.",
      name_save: "حفظ الاسم", name_saving: "جارٍ الحفظ…",
      name_saved: "حُفظ اسمك ✅ صار يظهر في لوحة المتصدرين",
      name_err_len: "الاسم لازم يكون من حرفين إلى 30 حرفًا.",
      name_err_save: "تعذّر حفظ الاسم الآن، حاول مرة أخرى بعد قليل.",
      name_pick_btn: "✏️ اختر اسمك",
      name_guest_p: "سجّل دخولك واختر اسمك ليظهر في لوحة المتصدرين.",
      col_rank: "#", col_xp: "النقاط",
      r_benefit: "فائدة اليوم", r_wird: "ورد القراءة", r_path: "مسار 7 أيام: اليوم ",
      r_daily: "تحدي اليوم", r_inv: "إكمال تحقيق ", r_quiz: "اختبار تاريخي",
      r_order: "ترتيب الأحداث", r_guess: "تخمين الشخصية", r_speed: "تحدي 60 ثانية",
      speed_h: "⏱️ تحدي 60 ثانية",
      speed_rules: "أجب عن أكبر عدد من الأسئلة في 60 ثانية. الصح: +3 ثوانٍ ونقطة، وكل 5 صحيحة متتالية: +2 ثانية إضافية. الخطأ: −2 ثانية. الأسئلة تصعب كلما ارتفعت نتيجتك!",
      speed_best: "أفضل نتيجة لك: {n}",
      speed_no_best: "لا نتيجة بعد — كن أول من يضع رقمًا!",
      speed_start: "▶ ابدأ التحدي",
      speed_time: "الوقت: {n} ثانية", speed_score: "النقاط: {n}", speed_streak: "🔥 سلسلة: {n}",
      speed_end: "انتهى الوقت! ⏱️",
      speed_result: "نتيجتك: {n} نقطة · أجبت صحيحًا عن {a} من {b}",
      speed_best_streak: "أفضل سلسلة: {n}",
      speed_new_best: "🏆 رقم قياسي جديد لك!",
      speed_xp: " · +{n} XP جائزة اليوم",
      speed_xp_taken: " · جائزة XP اليوم مأخوذة، هذه الجولة للنتيجة فقط",
      speed_review_h: "راجع ما فاتك:",
      speed_review_none: "ما فاتك شيء — جولة نظيفة! 🌟",
      speed_correct_answer: "الإجابة الصحيحة:",
      speed_share_text: "⏱️ جبت {n} نقطة في تحدي 60 ثانية في أَثَر! تقدر تتغلب عليّ؟ العب كضيف فورًا:",
      tab_battle: "⚔️ معركة الأصدقاء", r_battle: "معركة الأصدقاء",
      battle_h: "⚔️ معركة الأصدقاء",
      battle_intro: "العب مع أصدقائك مباشرة: 1 ضد 1 حتى 4 ضد 4، 10 أسئلة موثقة، والسرعة تفرق! أنشئ غرفة وشارك الرمز أو الرابط.",
      battle_name_label: "اسمك في المعركة", battle_name_ph: "مثال: أبو سلمان",
      battle_name_err: "اكتب اسمًا من حرفين إلى 20 حرفًا.",
      battle_create_h: "أنشئ غرفة جديدة", battle_create_btn: "⚔️ أنشئ الغرفة",
      battle_join_h: "انضم لغرفة صديق", battle_code_label: "رمز الغرفة",
      battle_code_err: "رمز الغرفة 6 حروف أو أرقام.",
      battle_join_btn: "انضم الآن",
      battle_connecting: "جارٍ الاتصال بالغرفة…",
      battle_conn_err: "تعذّر الاتصال بخادم اللعب المباشر. تحقق من الإنترنت وحاول مجددًا.",
      battle_retry: "حاول مجددًا", battle_leave: "مغادرة",
      battle_room_code: "رمز الغرفة:", battle_team0: "🌙 فريق النور", battle_team1: "🏺 فريق الأثر",
      battle_empty_slot: "بانتظار لاعب…", battle_spectator: "👀 أنت متفرج في هذه الجولة",
      battle_switch: "بدّل فريقي", battle_start_btn: "▶ ابدأ المعركة",
      battle_waiting: "بانتظار لاعب واحد على الأقل في كل فريق…",
      battle_ready: "الفريقان جاهزان! يمكنك البدء حتى لو العدد غير متساوٍ.",
      battle_wait_host: "بانتظار المضيف ليبدأ…",
      battle_host_left_lobby: "غادر المضيف الغرفة. انتظر عودته أو غادر وأنشئ غرفة جديدة.",
      battle_time: "الوقت: {n} ثانية", battle_answered: "سُجّلت إجابتك — بانتظار بقية اللاعبين…",
      battle_host_left: "غادر المضيف، انتهت المعركة عند هذه النتيجة",
      battle_tie: "🤝 تعادل! لا غالب ولا مغلوب",
      battle_winner: "🏆 الفائز: {t}",
      battle_ranking: "ترتيب اللاعبين",
      battle_xp_taken: "جائزة XP اليوم مأخوذة، هذه المعركة للمتعة فقط",
      battle_rematch: "🔁 جولة أخرى",
      battle_invite_text: "⚔️ تحدّيتك في معركة الأصدقاء في أَثَر! رمز الغرفة {n} — انضم من هنا:",
      battle_share_text: "⚔️ انتهت معركة الأصدقاء في أَثَر: فريق النور {a} — فريق الأثر {b}. العب معنا:",
      battle_vs: "ضد", battle_get_ready: "استعدّوا…", battle_go: "انطلق! ⚔️",
      battle_answered_tick: "أجاب", battle_your_team: "فريقك", battle_host_chip: "المضيف",
      battle_final: "النتيجة النهائية", battle_leading: "متقدّم",
      battle_correct_pick: "🎉 أحسنت! إجابة صحيحة",
      battle_wrong_pick: "ليست هذه… الإجابة الصحيحة مظلّلة بالأخضر",
      battle_invite_hint: "شارك الرمز أو الرابط وخلّ أصحابك يدخلون الغرفة",
      battle_slots: "{a} من {b}", battle_points: "نقطة",
      home_more_h: "🔥 سلسلتك · 🌙 غدًا · ⏰ التذكير",
      missions_h: "🎯 مهام اليوم", missions_sub: "أربع مهام صغيرة كل يوم… أكملها وافتح صندوق اليوم!",
      missions_progress: "أنجزت {a} من {b} مهام",
      mission_benefit: "🌿 فائدة اليوم", mission_wird: "📖 ورد القراءة",
      mission_daily: "⚡ تحدي اليوم", mission_game: "🎮 لعبة اليوم (60 ثانية أو معركة)",
      mission_done: "✅ تم", mission_todo: "ابدأ ←",
      chest_locked: "🔒 صندوق اليوم", chest_locked_p: "أكمل المهام الأربع ليُفتح الصندوق وفيه +{n} XP",
      chest_ready: "🎁 صندوق اليوم جاهز!", chest_open_btn: "افتح الصندوق (+{n} XP)",
      chest_opened: "🎉 فتحت صندوق اليوم! +{n} XP", chest_opened_already: "✅ صندوق اليوم مفتوح، عد غدًا لصندوق جديد",
      chest_share_text: "🎯 أكملت مهام اليوم الأربع في أَثَر وفتحت الصندوق! سلسلتي {n} يوم 🔥 تقدر تكمل مهامك؟",
      r_chest: "صندوق اليوم",
      greet_name: "أهلًا {t} 👋 سلسلتك {n} يوم 🔥",
      greet_guest: "أهلًا بك في أَثَر 👋",
      greet_streak_none: "ابدأ سلسلتك اليوم بمهمة واحدة صغيرة",
      streak_h: "🔥 سلسلتك", streak_days: "{n} يوم متتالٍ",
      streak_risk: "⚠️ لا تكسر سلسلتك! أكمل مهمة واحدة اليوم لتحافظ عليها",
      streak_safe: "✅ سلسلة اليوم محفوظة، أحسنت",
      freeze_label: "🧊 تجميد السلسلة: {n}",
      freeze_help: "تكسب تجميدًا كلما بلغت سلسلتك 7 أيام (بحد أقصى 2). إذا فاتك يوم واحد يُستهلك تلقائيًا ويحفظ سلسلتك.",
      freeze_used_day: "🧊 حُفظ بالتجميد",
      week_goal_h: "🎯 هدف الأسبوع", week_goal_p: "كن نشطًا 5 أيام هذا الأسبوع",
      week_goal_progress: "{a} من {b} أيام نشطة",
      week_goal_done: "🏅 حققت هدف الأسبوع!",
      badge_week: "هدف الأسبوع: 5 أيام",
      tomorrow_teaser_h: "🌙 غدًا في أَثَر",
      tomorrow_benefit: "فائدة الغد عن:",
      tomorrow_challenge: "تحدي الغد عن:",
      tomorrow_locked: "🔒 تُفتح بعد منتصف الليل",
      tomorrow_countdown: "يبدأ اليوم الجديد بعد {t}",
      reminder_h: "⏰ ذكّرني يوميًا",
      reminder_p: "اختر وقتك، وسنجهز لك تذكيرًا يوميًا في تقويم جوالك يفتح أَثَر مباشرة. بلا إشعارات مزعجة منا — التذكير من تقويمك أنت.",
      reminder_time: "وقت التذكير", reminder_ics_btn: "📅 أضف تذكيرًا يوميًا للتقويم",
      reminder_ics_done: "نُزّل ملف التذكير 📅 افتحه ليُضاف لتقويمك",
      reminder_ics_title: "🌿 مهام اليوم في أَثَر",
      reminder_ics_desc: "فائدة اليوم وورد القراءة وتحدي اليوم وصندوق اليوم بانتظارك في أَثَر: ",
      install_btn: "📲 ثبّت أَثَر على شاشتك الرئيسية",
      install_done: "✅ أَثَر مثبت على جهازك، افتحه من شاشتك الرئيسية كل يوم",
      install_ios: "على آيفون: اضغط زر المشاركة ⬆️ ثم «إضافة إلى الشاشة الرئيسية» ليصير أَثَر كتطبيق على جوالك.",
      install_generic: "من قائمة متصفحك اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية» ليصير أَثَر كتطبيق على جوالك.",
      athar_line_1: "أَثَر: أربع مهام صغيرة… والصندوق ينتظرك 🎁",
      athar_line_2: "أَثَر: القليل الدائم أحبّ من الكثير المنقطع 🌿",
      athar_line_one: "أَثَر: باقي مهمة واحدة بس! الصندوق قريب 🎁",
      athar_line_chest: "أَثَر: أكملت كل شيء! افتح صندوقك 🎉",
      athar_line_done: "أَثَر: يوم كامل ✅ نراك غدًا لفائدة جديدة",
      athar_line_risk: "أَثَر: سلسلتك على المحك 🔥 مهمة واحدة تنقذها!",
      level_h: "🗺️ خريطة المستويات", level_now: "مستواك الآن: {t}",
      level_next: "باقي لك {n} XP للمستوى الجاي: {t}",
      level_max: "👑 وصلت أعلى مستوى: حارس الأثر",
      level_reward_next: "مكافأة المستوى الجاي: {t}",
      level_locked: "🔒 مقفل", level_current: "⭐ أنت هنا", level_done: "✅ مفتوح",
      level_xp_at: "{n} XP",
      level_up_h: "🎉 فتحت مستوى جديد!",
      level_up_p: "صرت الآن: {t}",
      level_up_share: "🎉 فتحت مستوى «{t}» في أَثَر! أكمل مهامك اليومية وافتح مستواك الجاي:",
      level_rewards: ["بداية الرحلة 🌱", "يفتح: سرّ أثر ١ 🔎", "يفتح: إطار برونزي لاسمك في المتصدرين 🥉",
        "يفتح: صندوق اليوم +5 XP إضافية 🎁", "يفتح: سرّ أثر ٢ 🔦",
        "يفتح: إطار فضي ولقبك بجانب اسمك 🥈", "يفتح: تجميد سلسلة هدية 🧊",
        "يفتح: إطار ذهبي لاسمك 🥇", "يفتح: سرّ أثر ٣ + صندوق اليوم +10 XP 🗝️",
        "يفتح: الإطار الملكي ولقب حارس الأثر 👑"],
      secret_h: "🔎 سرّ أثر",
      secrets: ["أول من جهر بقراءة القرآن بمكة أمام قريش هو عبد الله بن مسعود رضي الله عنه، فضُرب حتى أثّر في وجهه، وقال: ما كان أعداء الله أهون عليّ منهم الآن. (سيرة ابن هشام)",
        "مصعب بن عمير رضي الله عنه سفير النبي ﷺ إلى المدينة قبل الهجرة؛ أسلم على يديه سعد بن معاذ وأسيد بن حضير رضي الله عنهما، فأسلم بإسلام سعد بنو عبد الأشهل. (سيرة ابن هشام؛ سير أعلام النبلاء)",
        "أمر النبي ﷺ زيد بن ثابت رضي الله عنه أن يتعلم كتاب يهود ليقرأ له كتبهم ويكتب إليهم، فتعلمه في نصف شهر. (سنن أبي داود 3645؛ سنن الترمذي 2715)"],
      nav_village: "قرية أَثَر", bn_village: "قرية أَثَر", cta_village: "🏜️ قرية أَثَر",
      nav_atlas: "الأطلس", bn_atlas: "الأطلس", tile_atlas_sub: "مدن صنعت التاريخ الإسلامي",
      atlas_h: "🗺️ أطلس التاريخ", atlas_sub: "استكشف مدنًا صنعت التاريخ الإسلامي: اضغط أي مدينة على الخريطة لتقرأ قصتها وعلماءها وإنجازاتها موثقة بالمصادر.",
      atlas_today: "⭐ مدينة اليوم", atlas_open: "افتح المدينة", atlas_visited: "✅ زرتها",
      atlas_new_p: "🎬 مدينة جديدة كل يوم + ريل عنها في نور الأولين — عد غدًا لتكتشف مدينة أخرى صنعت التاريخ إن شاء الله.",
      atlas_empty: "🌙 غدًا… مدينةٌ غيّرت وجه التاريخ تستيقظ على هذه الخريطة. خمّن أيّها؟",
      atlas_progress: "اكتشفت {a} من {b} مدينة",
      atlas_back: "→ كل المدن", atlas_about: "📜 نبذة تاريخية", atlas_timeline: "⏳ أهم الأحداث",
      atlas_scholars: "🎓 علماؤها", atlas_achievements: "🏆 إنجازاتها",
      atlas_xp: "🗺️ اكتشفت مدينة جديدة! +5 XP", atlas_xp_done: "✅ زرت هذه المدينة من قبل (+5 XP مأخوذة)",
      atlas_share_text: "🗺️ اكتشفت مدينة {t} في أطلس التاريخ بأَثَر: قصتها وعلماؤها وإنجازاتها موثقة بالمصادر. اكتشفها أنت:",
      r_atlas: "أطلس التاريخ: ",
      village_entry_h: "🏜️ قرية أَثَر",
      village_entry_p: "مدينة متابعين نور الأولين في صحراء المدينة: علّق «بيتي + علم بلدك» فينحجز بيتك باسمك. اكتب يوزرك… وشوف بيتك!",
      village_entry_btn: "ادخل القرية وابحث عن بيتك",
      village_h: "🏜️ قرية أَثَر",
      village_sub: "مدينة متابعين نور الأولين: اكتب يوزرك… وشوف بيتك 🏠",
      village_search_btn: "🔎 خذني لبيتي",
      village_search_ph: "اكتب يوزرك… وشوف بيتك",
      village_hint: "اسحب لتدوير القرية، واضغط أي بيت لترى صاحبه.",
      open_world_h: "🌍 قرية أَثَر — العالم المفتوح",
      open_world_p: "انزل بشخصيتك وتمشَّ في القرية: ادخل البيوت والمسجد، قابل أهلها، وسوِّ مهام وفعاليات. الأفضل تلعبها بالوضع الأفقي.",
      open_world_badge: "جديد",
      open_world_btn: "ادخل العالم المفتوح",
      open_world_chip: "العالم المفتوح",
      village_scroll_cue: "⌄ انزل: العالم المفتوح وبناء بيتك والمزيد",
      open_world_note: "تفتح بصفحة جديدة — الأفضل بالوضع الأفقي",
      open_world_my_house: "🏠 بيتي بالعالم المفتوح",
      open_world_photo: "📸 صورة بيتي ستوري",
      open_world_stats: "🏠 {n} بيت حقيقي · 🟢 {a} في القرية الآن",
      open_world_visit: "🌍 زور بيته بالعالم المفتوح",
      open_world_gate: "🔒 العالم المفتوح يفتح بعد ما تبني بيتك في القرية القديمة — ابنِ بيتك أولًا ثم ادخل وتجوّل فيه.",
      village_count: "🏠 {n} بيت في القرية",
      village_count_home: "🏠 {n} بيت مبني حتى الآن",
      village_found: "🏠 هذا بيت @{t}!",
      village_notfound_h: "بيتك ما انبنى بعد 🏜️",
      village_notfound_p: "ما لقينا بيتًا باسم @{t} بعد. علّق «بيتي + علم بلدك» على مقطع القرية عند @nooralawwaleen فينحجز رقم بيتك ويظهر في التعداد الجاي، أو احجز من هنا:",
      village_follow_btn: "📸 علّق على مقطع القرية في إنستغرام",
      village_build_btn: "🏠 ابنِ بيتي الآن",
      village_invalid: "اليوزر غير صحيح: حروف إنجليزية وأرقام ونقطة وشرطة سفلية فقط، حتى 30 حرفًا.",
      village_claim_h: "🏠 ابنِ بيتي",
      village_owned_h: "🏠 عندك بيت في قرية أَثَر",
      village_claim_p: "علّق «بيتي + علم بلدك» على مقطع القرية عند @nooralawwaleen فينحجز رقم بيتك ويظهر في التعداد الجاي. كودك الخاص لمرة واحدة للملكية والتعديل وفتح العالم المفتوح بس، وأنت وحدك تعدّل على بيتك.",
      village_code_ph: "كودك الخاص 🔑",
      village_code_hint: "🔑 كودك خاص فيك وبيوزرك ولمرة واحدة — علّق على مقطع القرية ويوصلك.",
      village_code_needed: "🔑 اكتب كودك الخاص — علّق على مقطع القرية عند @nooralawwaleen ويوصلك بيوزرك.",
      village_code_wrong: "🔒 الكود غلط أو مستعمل. كودك خاص بيوزرك ولمرة واحدة — علّق على مقطع القرية ويوصلك كودك.",
      village_districts_h: "🗺️ مناطق القرية",
      village_how_h: "❓ كيف أبني بيتي؟",
      village_how_steps: ["1️⃣ علّق «بيتي + علم بلدك» على مقطع القرية عند @nooralawwaleen — ينحجز رقم بيتك ويظهر في التعداد الجاي 🏠",
        "2️⃣ شارك كل يوم: إجابة صحيحة أو أذكار أو مهمة — أيام مشاركتك ترقّي بيتك من خيمة إلى ديوان ⭐",
        "3️⃣ ابحث بيوزرك فوق، شوف بيتك، وشاركه ستوري. كودك الخاص للملكية والتعديل والعالم المفتوح 🔑"],
      village_claim_btn: "ابنِ بيتي 🏠",
      village_claiming: "جارٍ بناء بيتك… 🧱",
      village_built: "🎉 انبنى بيتك يا @{t}! هذا هو، شاركه مع أصحابك ليبنوا بيوتهم جنبك.",
      village_built_local: "🎉 انبنى بيتك على هذا الجهاز يا @{t}! (حفظه للجميع يحتاج تفعيل قاعدة بيانات القرية)",
      village_exists: "🏠 بيت @{t} مبني من قبل، أخذناك إليه!",
      village_claim_err: "تعذّر بناء البيت الآن، حاول مرة أخرى بعد قليل.",
      village_house_of: "بيت @{t}",
      village_noor_house: "بيت النور",
      village_district: "المنطقة:",
      village_joined: "انضم للقرية:",
      village_level_soon: "المستوى: قريبًا ⭐", village_founding: "⭐ من المؤسسين",
      village_first100: "🏅 من الأوائل — أول 100 بيت",
      village_first100_left: "🏅 شارة «من الأوائل» لأول 100 بيت في القرية — باقي {n} مكان، ابنِ بيتك قبل ما تكتمل",
      village_first100_closed: "🏅 شارة «من الأوائل» اكتملت — أول 100 بيت أخذوها، ومرحلة جديدة جاية إن شاء الله",
      village_help_label: "كيف تشتغل القرية؟",
      village_menu_label: "دليل القرية وأدواتها", village_tools_h: "أدوات القرية",
      village_ctl_zoomin: "تكبير", village_ctl_zoomout: "تصغير",
      village_ctl_center: "الوسط", village_ctl_full: "شاشة كاملة",
      village_ctl_clip: "تصوير", village_offline_short: "⚠️ بدون اتصال — نعرض بيوت جهازك",
      village_waiting_label: "🏠 60,000 بيت ينتظر صاحبه",
      village_waiting_chip: "60,000 بيت ينتظر صاحبه",
      village_waiting_house_h: "بيت رقم {n} — ينتظر صاحبه",
      village_waiting_house_p: "هذا البيت مرقّم في تعداد القرية ولسه ما له صاحب. علّق «بيتي + علم بلدك» على مقطع القرية عند @nooralawwaleen وينحجز رقمك في التعداد الجاي.",
      village_waiting_cta: "🏠 علّق «بيتي + علم بلدك» واحجز بيتك",
      village_named_count: "{n} بيت باسم صاحبه",
      village_named_chip: "{n} بيت باسم",
      village_founding_fallback: "بيوت المؤسسين (بدون اتصال)",
      village_clip_label: "وضع التصوير — قرية نظيفة للمقاطع",
      village_clip_exit: "خروج من وضع التصوير",
      village_welcome_h: "🏜️ مرحبًا بك في قرية أَثَر",
      village_welcome_steps: ["علّق «بيتي + علم بلدك» على مقطع القرية — ينحجز رقم بيتك ويظهر في التعداد الجاي",
        "شارك كل يوم بإجابة صحيحة أو أذكار أو مهمة — بيتك يترقّى من خيمة إلى ديوان",
        "ابحث بيوزرك فوق، شوف بيتك، وشاركه ستوري وادعُ أصحابك"],
      village_welcome_btn: "يلا، شوف القرية",
      village_house_no: "بيت رقم {n}",
      village_reserved_badge: "🏕️ محجوز — بانتظار التعداد",
      village_ladder_h: "سلّم ترقية بيتك",
      village_ladder_names: ["خيمة", "بيت", "مجلس", "مكتبة", "ديوان"],
      village_ladder_icons: ["⛺", "🏠", "🪑", "📚", "👑"],
      village_ladder_now: "⭐ أنت هنا",
      village_ladder_next: "الترقية الجاية: {t} — باقي {n} يوم مشاركة",
      village_ladder_done: "👑 وصلت أعلى مرحلة: ديوان أَثَر",
      village_ladder_unknown: "أيام المشاركة تُحسب من إجاباتك الصحيحة وأذكارك ومهامك اليومية — تعليق واحد محسوب باليوم، بدون سبام. عدّاد الأيام يبدأ مع تفعيل التتبع، وما نخترع لك أرقامًا.",
      village_ladder_mine: "أيام مشاركتك المحسوبة على هذا الجهاز: {n}",
      village_invite_btn: "👋 ادعُ صديقًا يبني جنبك",
      village_invite_text: "🏠 تعال ابنِ بيتك جنبي في قرية أَثَر! علّق «بيتي + علم بلدك» عند @nooralawwaleen، وهذا بيتي:",
      village_majlis_h: "🪑 مجلس الأصدقاء",
      village_majlis_p: "أربعة أصدقاء يكوّنون مجلسًا واحدًا في القرية. أنشئ مجلسك وادعُ ثلاثة من أصحابك — بدون وعد ببيوت متجاورة، المجلس يجمعكم بالاسم والمكانة.",
      village_majlis_create: "أنشئ مجلسي",
      village_majlis_join: "انضم للمجلس",
      village_majlis_members: "أعضاء المجلس ({n}/4):",
      village_majlis_full: "اكتمل المجلس 👑 أربعة أصدقاء",
      village_majlis_pending: "حفظ المجلس على الخادم قيد التفعيل — مجلسك محفوظ على هذا الجهاز حاليًا ولا يظهر لغيرك بعد.",
      village_majlis_need_house: "ابنِ بيتك أولًا ثم كوّن مجلسك.",
      village_monument_h: "🗼 منارة أَثَر",
      village_monument_stage: "المرحلة {a} من 5",
      village_monument_p: "معلم القرية الجماعي يكبر مع كل بيت جديد وإجابة صحيحة وأذكار. كل مرحلة تكتمل تنفتح في ريل كشف أسبوعي.",
      village_monument_progress: "{n} بيت — باقي {a} بيت للمرحلة الجاية",
      village_monument_done: "اكتملت المنارة 👑",
      village_monument_top_h: "🌟 شكرًا لأهل المنارة — أفضل 5 بالنقاط (كل الوقت)",
      village_monument_top_note: "الترتيب الأسبوعي يبدأ مع تفعيل تتبع النقاط الأسبوعي — هذا ترتيب كل الوقت الحقيقي من لوحة المتصدرين.",
      village_monument_top_loading: "نجلب أفضل أهل القرية…",
      village_monument_top_none: "لسه ما في نقاط مسجلة — كن أول اسم على المنارة.",
      village_census_h: "🧾 تعداد القرية",
      village_census_next: "رقم البيت الجاي في التعداد: {n}",
      village_currency_h: "⭐ النجوم والعملات — وش الفرق؟",
      village_currency_p: "نجومك ونقاطك (XP) من إجاباتك وأذكارك ومهامك تفتح الألعاب والفصول وترقّي بيتك. عملات الألعاب ونجوم أَثَر داخل العالم المفتوح للتجميل بس. ما في عملة وهمية جديدة.",
      village_landmarks: { mosque: "مسجد أَثَر", souq: "السوق", library: "المكتبة", caravan: "قافلة الأصدقاء", monument: "منارة أَثَر" },
      village_souq_p: "سوق القرية: الأراضي المميزة حول الساحة ومستويات البيوت الفخمة. اضغط أرضًا ذهبية على الخريطة أو عدّل بيتك من بطاقته.",
      village_reserve_btn: "🏕️ احجز رقمي",
      village_reserve_done: "🏕️ انحجز رقم بيتك {n} يا @{t} — يظهر في التعداد الجاي. كودك الخاص يوصلك للملكية والتعديل.",
      village_reserve_local: "حفظنا طلب حجزك على هذا الجهاز يا @{t}. علّق «بيتي + علم بلدك» على مقطع القرية ليظهر رقمك في التعداد الجاي.",
      village_reserve_exists: "بيتك محجوز أو مبني من قبل يا @{t}.",
      house_word_h: "🚪 كلمة اليوم خلف باب بيتك",
      house_word_lit: "🏮 فانوس بيتك مشتعل اليوم ✅",
      house_word_unlit: "🏮 طبّق كلمة اليوم ويشتعل فانوس بيتك",
      village_share_text: "🏠 هذا بيتي في قرية أَثَر! علّق «بيتي + علم بلدك» عند @nooralawwaleen واحجز بيتك جنبي:",
      village_story_btn: "📸 انشرها ستوري إنستغرام",
      story_btn: "📸 انشرها ستوري إنستغرام",
      story_hint: "اختر إنستغرام ثم «قصتك» 📸",
      story_saved_hint: "نزّلت البوستر 📸 افتح ستوري إنستغرام واختره من الصور",
      poster_cta: "جرّبها أنت… واترك أثرك",
      poster_inv_sub: "أغلقت ملف التحقيق",
      poster_missions: "مهام اليوم", poster_missions_sub: "أكملت مهام اليوم الأربع وفتحت الصندوق 🎁",
      poster_level_sub: "فتحت مستوى جديدًا في أَثَر",
      poster_quiz: "اختبار التاريخ", poster_order: "ترتيب الأحداث",
      poster_guess: "تخمين الشخصية", poster_speed: "تحدي 60 ثانية",
      poster_battle: "معركة الأصدقاء", poster_battle_win: "فزنا بالمعركة! 🏆",
      poster_battle_tie: "تعادلنا بالمعركة ⚔️", poster_battle_lose: "معركة قوية… والجاية لنا ⚔️",
      poster_atlas_sub: "اكتشفت مدينة في أطلس التاريخ",
      poster_benefit: "فائدة اليوم", poster_benefit_sub: "طبّقت فائدة اليوم 🌿",
      poster_daily_word: "كلمة اليوم", poster_daily_word_sub: "نورٌ يرافق يومك 🏮",
      poster_daily_word_cta: "طبّقها اليوم… وشارك الأجر",
      poster_rank: "قاعة المتصدرين", poster_rank_sub: "ترتيبي بين محققي أَثَر",
      poster_rank_n: "المركز {n}", poster_my_xp: "مجموعي {n} XP",
      poster_adhkar_morning: "أذكار الصباح", poster_adhkar_evening: "أذكار المساء", poster_adhkar_sub: "أكملت أذكاري اليوم، تقبل الله 🌙",
      village_story_title: "هذا بيتي في قرية أَثَر 🏜️",
      village_story_cta: "ابنِ بيتك جنبي 🏠",
      village_story_code: "كودك الخاص",
      village_story_hint: "علّق على مقطع القرية عند @nooralawwaleen ويوصلك كودك الخاص",
      village_districts: { ansar: "حيّ الأنصار", nakhil: "بستان النخيل", souq: "سوق المدينة", bir: "بئر أَثَر" },
      village_milestones_h: "🗺️ مراحل نمو القرية",
      village_milestones_sub: "كلما كبرت القرية انفتح معلم جديد ويظهر على الخريطة.",
      village_milestone_at: "{n} بيت",
      village_milestone_done: "✅ انفتح",
      village_milestone_locked: "🔒 مقفل",
      village_milestone_names: ["السوق الكبير", "البئر الكبير", "سور القرية", "الواحة"],
      village_events_h: "🎪 فعاليات القرية — قريبًا",
      village_events: ["🌿 مهمة التعليق اليومية: علّق على مقطع القرية وزر بيتك",
        "👋 منشن جارك: ادعُ صديقًا ليبني بيته جنبك",
        "🕌 جمعة القرية: تجمّع أسبوعي عند المسجد",
        "🏺 كنز الصحراء: أثر مخفي في الخريطة يبحث عنه أهل القرية"],
      village_events_note: "نجهّزها الآن، وستُفتح داخل الخريطة نفسها. لا جوائز وهمية — كل فعالية تُعلن بقواعدها عند إطلاقها.",
      village_mosque_name: "مسجد أَثَر",
      village_mosque_p: "قلب قرية أَثَر ومكان تجمّع أهلها، خصوصًا في جمعة القرية. كل بيت جديد يُبنى حوله.",
      mosque_prayer_h: "🕋 مواقيت الصلاة — بتوقيت دبي",
      mosque_prayer_note: "تُحسب محليًا بطريقة الإمارات (الفجر والعشاء 18.2°) وقد تختلف دقيقة عن الجدول الرسمي.",
      mosque_next: "الصلاة القادمة: {t} بعد {a}",
      mosque_iqama: "🕌 تُقام الآن صلاة {t} في مسجد أَثَر — تقبل الله",
      mosque_day_h: "🌿 أذكار ودعاء {t}",
      mosque_friday_h: "🌙 جمعة مباركة — أذكار يوم الجمعة",
      mosque_story: "📸 انشر أذكار اليوم ستوري",
      guest_h: "🌙 ضيف القرية هذا الأسبوع",
      guest_sub: "صحابي يزور مسجد أَثَر كل أسبوع: اقرأ قصته وأجب عن سؤاله واكسب +10 XP مرة واحدة في الأسبوع.",
      guest_q_h: "❓ سؤال الضيف",
      guest_done: "✅ أحسنت! أجبت عن سؤال ضيف هذا الأسبوع +10 XP — ضيف جديد الأسبوع القادم إن شاء الله.",
      guest_wrong: "ليست هذه الإجابة — أعد قراءة القصة وحاول مرة أخرى.",
      guest_source: "المصدر: {t}",
      mosque_poster_sub: "من مسجد أَثَر في قرية أَثَر 🕌",
      mosque_poster_cta: "زر مسجد أَثَر واذكر معنا 🌿",
      prayer_names: { fajr: "الفجر", sunrise: "الشروق", dhuhr: "الظهر", jumuah: "الجمعة", asr: "العصر", maghrib: "المغرب", isha: "العشاء" },
      day_names: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
      village_premium_line: "⭐ 10 أراضٍ مميزة بقلب القرية حول الساحة والمسجد — قريبًا للبيع. اضغط أي أرض ذهبية على الخريطة.",
      village_premium_name: "⭐ أرض مميزة {n}",
      village_premium_h: "⭐ أرض مميزة {n} — في قلب قرية أَثَر",
      village_premium_p: "أرض واسعة فاضية بموقع مميز جنب الساحة ومسجد أَثَر — مساحتها ضعف مساحة البيت العادي، فيها مكان لحديقة وحوش واسع. قريبًا للبيع، والسعر يُعلن لاحقًا. صاحبها يقدر يبني بيتًا أفخم من باقي البيوت ويعدّل عليه بشكل خاص.",
      village_premium_perks: "مزايا قادمة لصاحب الأرض: 🏰 بيت أفخم + حديقة وحوش واسع + تعديلات خاصة — ألوان، قبة/برج، ولافتة ذهبية.",
      village_premium_cta: "📸 علّق «مميزة» على إنستغرام",
      village_premium_note: "التعليق يسجّل اهتمامك فقط — ما في حجز ولا بيع بعد، والأرض ما تنبني من نموذج «ابنِ بيتي».",
      village_3d_loading: "نبني القرية ثلاثية الأبعاد… 🏜️",
      village_3d_fallback: "تعذّر تشغيل العرض ثلاثي الأبعاد على هذا الجهاز، نعرض الخريطة العادية.",
      village_country_none: "🚩 بلا علم (اختر بلدك)",
      village_flag_h: "🚩 علم بلدك فوق بيتك:",
      village_flag_btn: "ارفع العلم",
      village_flag_set: "🚩 صار علم {t} فوق بيتك!",
      village_my_house: "🔑 هذا بيتك — أنت وحدك تقدر تعدّل عليه من هذا الجهاز.",
      village_not_mine: "🔒 هذا بيت @{t} — صاحبه فقط يقدر يعدّل عليه ويرفع علمه.",
      village_bind_btn: "🔑 هذا بيتي — اربطه بجهازي",
      village_bind_note: "البيت غير مرتبط بجهاز بعد. اكتب كودك الخاص بيوزرك (يوصلك بعد التعليق على مقطع القرية) واربطه بجهازك — الكود لمرة واحدة وخاص بصاحب اليوزر فقط.",
      village_bound_ok: "🔑 صار البيت مرتبطًا بجهازك، أنت وحدك تقدر تعدّل عليه.",
      village_bind_taken: "🔒 هذا البيت مرتبط بجهاز صاحبه، ما تقدر تعدّل عليه.",
      village_flag_denied: "🔒 ما انحفظ: هذا البيت مو مرتبط بجهازك.",
      village_dn_auto: "تلقائي", village_dn_day: "نهار", village_dn_night: "ليل",
      village_dn_sunset_lbl: "غروب",
      village_tour: "🎬 شغّل الجولة", village_tour_stop: "⏹ أوقف الجولة",
      village_guide: "🧭 دليل القرية", village_guide_landmarks: "الأماكن المشهورة",
      village_guide_districts: "الأحياء",
      village_well_name: "بئر أَثَر",
      village_well_p: "بئر الحي التاريخي في حي بئر أَثَر، عند تقاطع الشوارع الترابية بين البيوت الطينية.",
      village_plaza_name: "الساحة",
      village_plaza_p: "ساحة القرية الترابية في القلب، بين مسجد أَثَر وبيت النور والأراضي المميزة.",
      village_premium_all: "الأراضي المميزة",
      village_district_p: "حي مربع مرتب بصفوف بيوت طينية وشوارع ترابية. اضغط أي بيت لترى صاحبه.",
      village_district_houses: "{n} بيت في هذا الحي",
      village_dn_dawn: "🌅 فجر القرية — بتوقيتك",
      village_dn_daytime: "☀️ نهار القرية — بتوقيتك",
      village_dn_sunset: "🌇 غروب القرية — بتوقيتك",
      village_dn_nighttime: "🌙 ليل القرية — بتوقيتك",
      village_dn_manual: " (يدوي)",
      village_dn_btn_label: "وضع الليل والنهار: {t} — اضغط للتبديل",
      village_loading: "جارٍ تحميل بيوت القرية…",
      village_offline_note: "تعذّر تحميل بيوت القرية من الخادم الآن، نعرض ما هو محفوظ على جهازك.",
      avatar_h: "🎭 صورتك وشخصيتك", avatar_edit: "غيّر صورتك",
      avatar_pick: "اختر شخصية", avatar_upload: "📷 ارفع صورتك",
      avatar_remove: "احذف صورتي وارجع لشخصية", avatar_guest_note: "اختيارك محفوظ على هذا الجهاز. سجّل الدخول لحفظه في حسابك.",
      avatar_saved: "✅ انحفظت صورتك", avatar_err_type: "اختر ملف صورة (JPG أو PNG أو WebP).",
      avatar_err_big: "الصورة كبيرة بزيادة (الحد 8MB) — جرّب صورة أصغر.",
      avatar_err_read: "ما قدرنا نقرأ الصورة — جرّب صورة ثانية.",
      gender_h: "الجنس", gender_male: "ذكر", gender_female: "أنثى",
      gender_pick: "اختر الجنس أولًا لعرض الشخصيات المناسبة",
      gender_note: "اختياري، ويظهر لك فقط — الشخصيات تتغيّر حسب اختيارك.",
      gender_saved: "✅ انحفظ الجنس والشخصيات",
      q_waiting: "🎉 خلّصت كل الأسئلة! أسئلة جديدة قريبًا إن شاء الله",
      q_waiting_daily: "مهمة تحدي اليوم محسوبة لك، وسلسلتك بأمان — ما نعيد عليك سؤالًا جاوبته.",
      q_daily_done: "✅ أجبت تحدي اليوم — سؤال جديد غدًا إن شاء الله.",
      q_battle_few: "باقي عندك {n} أسئلة جديدة فقط — المعركة بتكون بها.",
      q_no_repeat: "أسئلة أجبت عنها لا تتكرر لك.",
      profile_act_house: "🏠 بيتي في القرية", profile_act_missions: "🎯 مهام اليوم",
      profile_act_leaders: "🏆 المتصدرون", profile_account_h: "👤 حسابي",
      profile_settings_h: "⚙️ الإعدادات", profile_explore_h: "🧭 أكمل رحلتك",
      profile_lang_btn: "🌐 English", profile_house_mini_none: "🏜️ ما عندك بيت في القرية بعد",
      profile_village_h: "🏜️ بيتي في قرية أَثَر",
      profile_village_go: "🏠 روح لبيتي",
      profile_village_no_house: "ما عندك بيت بعد — علّق على مقطع القرية وابنِ بيتك باسمك، وبيظهر هنا.",
      profile_village_founding_hint: "إذا أنت من المؤسسين، ابحث عن يوزرك في القرية واربط بيتك بجهازك.",
      profile_village_search_btn: "🔎 ابحث عن بيتي واربطه",
      profile_village_no_flag: "🚩 بلا علم بعد",
      profile_village_district_stat: "منطقتك {t}: {n} بيت · ترتيبها {a} من {b} مناطق",
      profile_village_next_milestone: "المرحلة الجاية: {t} عند {n} بيت — باقي {a} بيت",
      profile_village_milestones_done: "🌟 كل مراحل نمو القرية انفتحت!"
    },
    en: {
      doc_title: "ATHAR | أَثَر — Noor al-Awwaleen",
      doc_desc: "Discover history, solve the mystery, and leave your Athar. Source-backed investigations and games in Islamic history from Noor al-Awwaleen.",
      nav_home: "Home", nav_inv: "Investigations", nav_games: "Games", nav_lib: "Library",
      nav_leaders: "Leaderboard", nav_profile: "My Profile", lang_btn: "عربي",
      eyebrow: "Noor al-Awwaleen presents", hero_badge: "Sahaba stories, sourced | No music",
      hero_h1: "Are you ready to discover<br>what lies behind the narrations?",
      tagline: "Learn in 3 minutes, apply it today, and share the reward",
      cta_start: "Start your first investigation", cta_games: "Gaming Arena",
      tile_inv_sub: "Source-backed case files", tile_games_sub: "Challenges & friend battles",
      tile_lib_sub: "Real books & a reading plan", tile_village_sub: "Find your house by username",
      guest_play: "Play as a guest right away — no sign-up needed",
      step1: "Open the clue", step2: "Answer the question", step3: "Earn XP and rise in title",
      bn_home: "Home", bn_inv: "Investigations", bn_games: "Games", bn_lib: "Library", bn_leaders: "Leaders", bn_profile: "My Profile",
      back_files: "← All case files", read_more: "Read", read_less: "Close",
      daily_h: "⚡ Daily Challenge", inv_h: "🔍 Investigation Room",
      inv_sub: "Pick a case file, unlock its clues, earn 50 XP.",
      games_h: "🎮 Gaming Arena", tab_quiz: "Multiple Choice", tab_order: "Order the Events",
      tab_guess: "Guess the Figure", tab_speed: "⏱️ 60-Second Challenge", lib_h: "📚 Library of Real Books", leaders_h: "🏆 Hall of Leaders",
      leaders_sub: "The highest-scoring registered investigators — earn XP and climb the board.",
      profile_h: "👤 Investigator Profile", footer_tag: "Sahaba stories, sourced | No music 🌙",
      f_instagram: "Instagram", f_tiktok: "TikTok", f_youtube: "YouTube", f_support: "Support us",
      f_privacy: "Privacy Policy",
      footer_note: "All historical content is backed by its sources, and the prophets (peace be upon them) are never depicted.",
      auth_title: "Sign in to ATHAR",
      auth_note: "Sign in to save your progress and XP across all your devices, or continue as a guest.",
      google_btn: "Continue with Google", divider: "or with email",
      email_ph: "Email address", pass_ph: "Password",
      login_btn: "Sign in", signup_btn: "Create a new account", close_label: "Close",
      sign_in: "Sign in", my_account: "My Account",
      levels: ["Beginner", "Path Explorer", "Explorer", "Researcher", "Path Investigator", "Investigator", "Path Historian", "Historian", "Path Guardian", "Guardian of Athar"],
      stat_inv: "Sourced investigations", stat_games: "Game modes", stat_lib: "real books",
      stat_titles: "Investigator titles", source: "Source",
      daily_prize: "Reward: 20 XP", daily_ok_award: "Well done! +20 XP ⚡",
      daily_ok_done: "Well done! You already claimed today's reward.",
      daily_wrong: "That is not the correct answer — try again.",
      minutes: "min", open_file: "Open the file", completed: " ✅ Completed",
      file_closed: "🏅 Case closed: ", answered: "You answered {a} of {b} clues correctly.",
      got_xp: " You earned {n} XP.", already_done: " You had already completed this investigation.",
      close: "Close", evidence: "Clue {a} of {b}", correct: "✅ Correct. ",
      finish_inv: "Finish the investigation", next_evidence: "Next clue",
      quiz_end: "Quiz complete 🎯", your_score: "Your score: {a} of {b}",
      daily_award_taken: " · today's reward already claimed", play_again: "Play again",
      question_of: "Question {a} of {b}",
      quiz_correct: "✅ Well done! +10 XP at the end",
      quiz_wrong: "❌ The correct answer is highlighted in green", next: "Next",
      move_up: "Move up", move_down: "Move down", check_order: "Check the order",
      order_ok: "✅ Correct order!", order_wrong: "❌ Not yet — review the sequence and try again.",
      guess_end: "Round complete 🕵️", you_knew: "You identified {a} of {b}",
      person_of: "Figure {a} of {b}", who_am_i: "Who am I?", more_clue: "Extra clue",
      knew_it: "✅ You got it!",
      arena_score: "⭐ Score: {n}", arena_streak: "Correct streak: {n}",
      arena_attempts: "Attempts: {n}", arena_clue: "Clue {n}",
      arena_daily_sub: "One question today… one answer builds your streak",
      arena_quiz_sub: "Sourced questions, never repeated",
      arena_order_sub: "Arrange the events from oldest to newest",
      arena_guess_sub: "Clues unfold… guess before the picture completes",
      col_investigator: "Investigator", col_title: "Title", you: "You", guest: "Guest",
      title_label: "Title: ", inv_done: "Investigations completed: ",
      remaining: "{n} XP to the title “{t}”", top_title: "You reached the highest title: Guardian of Athar 🏆",
      logout: "Sign out",
      guest_note: "You are in guest mode: your progress is saved on this device only. Sign in to save it to your account.",
      auth_not_enabled_note: "Registration is not enabled yet in this version (the public Supabase key is missing in config.js). You can play as a guest now.",
      auth_not_enabled: "Registration is not enabled yet in this version.",
      signing_in: "Signing in…", welcome_back: "Welcome back 🌙",
      creating: "Creating your account…",
      check_email: "Done! Open your email, tap the confirmation link, then sign in.",
      save_now: "Save my progress",
      save_banner: "🎉 You earned {n} XP! Save your progress with a Google account so it is not lost when you switch devices.",
      leader_empty_h: "Be the first to top the board this week 🏆",
      leader_empty_p: "No registered investigators on the board yet. Earn XP and create your account to be the first to lead.",
      leader_you: "Your current score: {n} XP · Your title: {t}",
      streak_label: "🔥 {n}-day streak",
      streak_start: "🔥 Play today to start your streak",
      tomorrow_h: "🌙 Tomorrow's challenge",
      tomorrow_p: "A new question and a 20 XP reward after midnight. Come back tomorrow to keep your streak alive!",
      badges_h: "🏅 My badges",
      badge_first: "First case file", badge_streak3: "3-day streak", badge_streak7: "7-day streak",
      badge_all: "All case files", badge_xp100: "100 XP",
      win_total: "Your total: {n} XP", win_title: "Your title now: {t}",
      next_file: "Next case file →", share_wa: "WhatsApp", copy_link: "Copy link",
      share_sys: "Share", copied: "Link copied ✅",
      challenge_text: "🏅 I closed the case “{t}” on ATHAR and earned {n} XP! Can you close it too? Play as a guest right away:",
      download_card: "📸 Achievement card for Stories",
      card_closed: "I closed the case", card_challenge: "Can you close it too?",
      book_note: "📖 Enjoyed the case? Read the full story in the Noor al-Awwaleen book:",
      book_salman: "Salman al-Farsi book — $5", book_bilal: "Bilal ibn Rabah book — $5",
      save_progress_btn: "💾 Save my progress with Google",
      lib_sub: "14 carefully chosen real books: why to read each one, a reading plan, and a button to the full text at its source.",
      lib_notice: "The full text lives at its source (al-Maktaba al-Shamela, in Arabic); Noor al-Awwaleen books are paid on Ko-fi. Our summaries are original and we host no PDFs.",
      lib_search_ph: "Search by title or author…", shelf_all: "All shelves", shelf_favs: "⭐ My favourites",
      shelf_hadith: "Hadith & Character", shelf_seerah: "Seerah", shelf_history: "Companions & History", shelf_noor: "Noor al-Awwaleen Books",
      book_why: "Why read it?", book_who: "Who is it for?", book_plan: "Reading plan", book_picks: "Selected passages",
      book_question: "Discussion question", book_read_source: "📖 Read at the source (Arabic)", book_details: "Book details",
      book_back: "← All books", book_paid: "Paid ${n} on Ko-fi", book_free_source: "Full text at source (Arabic)",
      fav_add: "☆ Add to favourites", fav_remove: "⭐ Favourited", fav_saved: "Saved to your favourites ⭐", fav_removed: "Removed from favourites",
      prog_label: "My progress:", prog_none: "Not started", prog_reading: "Reading now", prog_done: "Finished ✅", prog_saved: "Progress saved 📚",
      lib_empty: "No matching books. Try another word or shelf.", articles_h: "📝 Short articles",
      benefit_h: "🌿 Benefit of the Day", benefit_meaning: "Meaning", benefit_action: "Apply it today",
      benefit_done_btn: "✅ I applied it today (+5 XP)", benefit_done: "Well done! You applied today's benefit +5 XP 🌿",
      benefit_done_already: "✅ Today's benefit applied — come back tomorrow for a new one",
      benefit_share_text: "🌿 Benefit of the Day from ATHAR: \u201c{t}\u201d — {s}. Apply today: {a}",
      wird_h: "📖 Daily Reading Portion", wird_pick: "Choose your book:", wird_today: "Today's portion from",
      wird_focus: "Focus today on:", wird_plan: "The book's plan:", wird_read_btn: "✅ I read today's portion (+5 XP)",
      wird_done: "Well done! You read today's portion +5 XP 📖", wird_done_already: "✅ Today's portion read — come back tomorrow",
      wird_open: "Open the book in the library", wird_streak: "🔥 Reading streak: {n} days",
      wird_streak_start: "🔥 Read today to start your reading streak",
      nav_learn: "Learn", nav_play: "Play", nav_worship: "Worship", bn_learn: "Learn", bn_play: "Play",
      hub_learn_h: "📚 Learn", hub_learn_sub: "Investigations, library, atlas and path — all learning in one place.",
      hub_play_h: "🎮 Play", hub_play_sub: "Games, village and leaderboard — play and earn XP.",
      hub_worship_h: "🌙 Worship", hub_worship_sub: "Adhkar, daily reading and benefit — small and constant.",
      tile_learn_sub: "Cases · Library · Atlas", tile_play_sub: "Games · Village · Leaders", tile_worship_sub: "Adhkar · Reading · Benefit",
      hub_inv_sub: "Case files backed by sources", hub_lib_sub: "Real books and reading plans", hub_atlas_sub: "Cities that made history",
      hub_path_sub: "A story, benefit and question daily", hub_verify_sub: "Verify before you share",
      hub_games_sub: "5 game modes", hub_village_sub: "Your house in Athar Village", hub_leaders_sub: "Top investigators by XP",
      hub_speed_sub: "Fast questions in one minute", hub_battle_sub: "1v1 up to 4v4",
      hub_adhkar_sub: "Morning and evening, with counter", hub_wird_sub: "Your daily reading on the homepage", hub_benefit_sub: "A small benefit to apply today",
      nav_adhkar: "Adhkar", adhkar_h: "🌅 Morning & Evening Adhkar",
      adhkar_sub: "Sourced remembrances from Hisn al-Muslim, with a counter for each. Finish and earn +5 XP in the morning and +5 in the evening.",
      adhkar_morning: "🌅 Morning Adhkar", adhkar_evening: "🌙 Evening Adhkar",
      adhkar_now: "Its time now", adhkar_progress: "You finished {a} of {b}",
      adhkar_tap: "Tap to count", adhkar_done_card: "✅ Done", adhkar_repeat: "× {n}",
      adhkar_reset: "↺ Reset counters", adhkar_complete: "🎉 You finished your adhkar! +5 XP",
      adhkar_complete_already: "✅ Done for today — may Allah accept it from you",
      adhkar_home_morning: "🌅 Morning Adhkar", adhkar_home_evening: "🌙 Evening Adhkar",
      adhkar_home_sub: "With counter · +5 XP on completion", adhkar_home_done: "✅ Done today · +5 XP",
      r_adhkar_morning: "Morning adhkar", r_adhkar_evening: "Evening adhkar",
      adhkar_lib_link: "🌅 Morning & evening adhkar with counter — from Hisn al-Muslim",
      path_cta: "🗓️ 7-Day Beginner Path", verify_cta: "🔎 Verify a Claim",
      path_h: "🗓️ 7-Day Beginner Path", nav_path: "Path",
      path_sub: "Seven days, each with a story, a benefit, a question and a reading portion. Finish a day and earn 10 XP.",
      path_day: "Day {n}", path_story: "Today's story", path_question: "Today's question",
      path_reading: "Reading portion", path_open_story: "Open today's story", path_open_book: "Open the book",
      path_done_btn: "✅ I completed this day (+10 XP)", path_done: "✅ Completed",
      path_progress: "You completed {a} of {b} days",
      path_complete_h: "🏅 You completed the 7-day path!",
      path_complete_p: "May Allah bless you. You now have a daily habit: a story, a benefit and a reading portion. Keep going with the Benefit of the Day and daily reading on the homepage.",
      verify_h: "🔎 Verify a Claim", nav_verify: "Verify",
      verify_sub: "Search a verified database of claims about the Companions and history, with the verdict and its source.",
      verify_ph: "Type the claim or keywords… e.g. Bilal first muezzin",
      verify_btn: "Verify", verify_popular: "Common claims:",
      verify_nomatch_h: "Not in our verified database yet",
      verify_nomatch_p: "We do not give a verdict on what we have not verified. Try simpler words, or check the original source before sharing the claim.",
      verdict_true: "✅ True", verdict_disputed: "⚖️ Disputed", verdict_unproven: "⚠️ Not established",
      verify_lib_link: "🔎 Heard a claim about the Companions? Verify it before you share it",
      reel_h: "From the reel to the investigation 🎬", nav_reel: "ATHAR",
      reel_sub: "Continue the story backed by sources — play and earn XP as a guest right away.",
      reel_inv_btn: "🔍 Open the investigation", reel_book_btn: "📖 The book in the library",
      reel_benefit_btn: "🌿 Benefit of the Day", reel_generic_hook: "Stories of the Companions backed by sources, with no music… can you close the first case file?",
      leader_loading: "Loading the leaderboard…",
      leader_unavailable_h: "The leaderboard is unavailable right now",
      leader_unavailable_p: "The real leaderboard could not be loaded right now. Your XP is saved — please try again shortly.",
      name_h: "✏️ Your display name", name_current: "Your current display name:",
      name_prompt_h: "👋 Choose your name",
      name_prompt_p: "Choose your name to appear on the leaderboard instead of \u201cAthar Investigator #\u2026\u201d.",
      name_label: "Display name", name_ph: "e.g. Abu Yusuf",
      name_hint: "2 to 30 characters. It appears on the leaderboard only — your email is never shown.",
      name_save: "Save name", name_saving: "Saving…",
      name_saved: "Name saved ✅ It now appears on the leaderboard",
      name_err_len: "Your name must be 2 to 30 characters.",
      name_err_save: "Your name could not be saved right now — please try again shortly.",
      name_pick_btn: "✏️ Choose your name",
      name_guest_p: "Sign in and choose your name to appear on the leaderboard.",
      col_rank: "#", col_xp: "XP",
      r_benefit: "Benefit of the day", r_wird: "Daily reading portion", r_path: "7-day path: day ",
      r_daily: "Daily challenge", r_inv: "Completed investigation: ", r_quiz: "History quiz",
      r_order: "Ordering the events", r_guess: "Guess the figure", r_speed: "60-second challenge",
      speed_h: "⏱️ 60-Second Challenge",
      speed_rules: "Answer as many questions as you can in 60 seconds. Correct: +3 seconds and 1 point; every 5-correct streak: +2 extra seconds. Wrong: −2 seconds. Questions get harder as your score rises!",
      speed_best: "Your best score: {n}",
      speed_no_best: "No score yet — be the first to set a record!",
      speed_start: "▶ Start the challenge",
      speed_time: "Time: {n}s", speed_score: "Score: {n}", speed_streak: "🔥 Streak: {n}",
      speed_end: "Time's up! ⏱️",
      speed_result: "Your score: {n} points · {a} of {b} correct",
      speed_best_streak: "Best streak: {n}",
      speed_new_best: "🏆 New personal best!",
      speed_xp: " · +{n} XP for today",
      speed_xp_taken: " · today's XP already claimed — this run is for score only",
      speed_review_h: "Review what you missed:",
      speed_review_none: "You missed nothing — a clean run! 🌟",
      speed_correct_answer: "Correct answer:",
      speed_share_text: "⏱️ I scored {n} points in the 60-Second Challenge on ATHAR! Can you beat me? Play as a guest right away:",
      tab_battle: "⚔️ Friends Battle", r_battle: "Friends battle",
      battle_h: "⚔️ Friends Battle",
      battle_intro: "Play live with friends: 1v1 up to 4v4, 10 sourced questions, speed matters! Create a room and share the code or link.",
      battle_name_label: "Your battle name", battle_name_ph: "e.g. Abu Salman",
      battle_name_err: "Enter a name of 2–20 characters.",
      battle_create_h: "Create a new room", battle_create_btn: "⚔️ Create room",
      battle_join_h: "Join a friend's room", battle_code_label: "Room code",
      battle_code_err: "The room code is 6 letters or digits.",
      battle_join_btn: "Join now",
      battle_connecting: "Connecting to the room…",
      battle_conn_err: "Could not connect to the live game server. Check your connection and try again.",
      battle_retry: "Try again", battle_leave: "Leave",
      battle_room_code: "Room code:", battle_team0: "🌙 Team Noor", battle_team1: "🏺 Team Athar",
      battle_empty_slot: "Waiting for a player…", battle_spectator: "👀 You are spectating this match",
      battle_switch: "Switch my team", battle_start_btn: "▶ Start the battle",
      battle_waiting: "Waiting for at least one player on each team…",
      battle_ready: "Both teams are ready! You can start even with uneven numbers.",
      battle_wait_host: "Waiting for the host to start…",
      battle_host_left_lobby: "The host left the room. Wait for them or leave and create a new room.",
      battle_time: "Time: {n}s", battle_answered: "Answer locked in — waiting for the others…",
      battle_host_left: "The host left; the battle ended at this score",
      battle_tie: "🤝 It's a tie!",
      battle_winner: "🏆 Winner: {t}",
      battle_ranking: "Player ranking",
      battle_xp_taken: "Today's XP already claimed — this battle is just for fun",
      battle_rematch: "🔁 Rematch",
      battle_invite_text: "⚔️ I challenge you to a Friends Battle on ATHAR! Room code {n} — join here:",
      battle_share_text: "⚔️ Friends Battle on ATHAR finished: Team Noor {a} — Team Athar {b}. Play with us:",
      battle_vs: "vs", battle_get_ready: "Get ready…", battle_go: "Go! ⚔️",
      battle_answered_tick: "Answered", battle_your_team: "Your team", battle_host_chip: "Host",
      battle_final: "Final score", battle_leading: "Leading",
      battle_correct_pick: "🎉 Well done! Correct answer",
      battle_wrong_pick: "Not that one… the correct answer is highlighted in green",
      battle_invite_hint: "Share the code or link and let your friends into the room",
      battle_slots: "{a} of {b}", battle_points: "pts",
      home_more_h: "🔥 Your streak · 🌙 Tomorrow · ⏰ Reminder",
      missions_h: "🎯 Today's Missions", missions_sub: "Four small missions every day… finish them and open today's chest!",
      missions_progress: "You finished {a} of {b} missions",
      mission_benefit: "🌿 Benefit of the Day", mission_wird: "📖 Reading portion",
      mission_daily: "⚡ Daily challenge", mission_game: "🎮 Game of the day (60s or battle)",
      mission_done: "✅ Done", mission_todo: "Start →",
      chest_locked: "🔒 Today's Chest", chest_locked_p: "Finish all four missions to unlock the chest with +{n} XP inside",
      chest_ready: "🎁 Today's chest is ready!", chest_open_btn: "Open the chest (+{n} XP)",
      chest_opened: "🎉 You opened today's chest! +{n} XP", chest_opened_already: "✅ Today's chest is open — come back tomorrow for a new one",
      chest_share_text: "🎯 I finished all four of today's missions on ATHAR and opened the chest! My streak is {n} days 🔥 Can you finish yours?",
      r_chest: "Today's chest",
      greet_name: "Hello {t} 👋 Your streak is {n} days 🔥",
      greet_guest: "Welcome to ATHAR 👋",
      greet_streak_none: "Start your streak today with one small mission",
      streak_h: "🔥 Your streak", streak_days: "{n} days in a row",
      streak_risk: "⚠️ Don't break your streak! Finish one mission today to keep it alive",
      streak_safe: "✅ Today's streak is safe, well done",
      freeze_label: "🧊 Streak freezes: {n}",
      freeze_help: "You earn a freeze every time your streak reaches 7 days (max 2). If you miss one day, a freeze is used automatically to save your streak.",
      freeze_used_day: "🧊 Saved by a freeze",
      week_goal_h: "🎯 Weekly goal", week_goal_p: "Be active 5 days this week",
      week_goal_progress: "{a} of {b} active days",
      week_goal_done: "🏅 Weekly goal achieved!",
      badge_week: "Weekly goal: 5 days",
      tomorrow_teaser_h: "🌙 Tomorrow on ATHAR",
      tomorrow_benefit: "Tomorrow's benefit is about:",
      tomorrow_challenge: "Tomorrow's challenge is about:",
      tomorrow_locked: "🔒 Unlocks after midnight",
      tomorrow_countdown: "The new day starts in {t}",
      reminder_h: "⏰ Remind me daily",
      reminder_p: "Pick your time and we will prepare a daily reminder in your phone calendar that opens ATHAR directly. No pushy notifications from us — the reminder is from your own calendar.",
      reminder_time: "Reminder time", reminder_ics_btn: "📅 Add a daily calendar reminder",
      reminder_ics_done: "Reminder file downloaded 📅 Open it to add it to your calendar",
      reminder_ics_title: "🌿 Today's missions on ATHAR",
      reminder_ics_desc: "The benefit of the day, reading portion, daily challenge and today's chest are waiting for you on ATHAR: ",
      install_btn: "📲 Install ATHAR on your home screen",
      install_done: "✅ ATHAR is installed on your device — open it from your home screen every day",
      install_ios: "On iPhone: tap the Share button ⬆️ then \u201cAdd to Home Screen\u201d to keep ATHAR like an app on your phone.",
      install_generic: "From your browser menu choose \u201cInstall app\u201d or \u201cAdd to Home Screen\u201d to keep ATHAR like an app on your phone.",
      athar_line_1: "ATHAR: Four small missions… and the chest is waiting 🎁",
      athar_line_2: "ATHAR: Small and constant beats large and interrupted 🌿",
      athar_line_one: "ATHAR: Just one mission left! The chest is close 🎁",
      athar_line_chest: "ATHAR: You finished everything! Open your chest 🎉",
      athar_line_done: "ATHAR: A complete day ✅ See you tomorrow for a new benefit",
      athar_line_risk: "ATHAR: Your streak is on the line 🔥 One mission saves it!",
      level_h: "🗺️ Levels Map", level_now: "Your level now: {t}",
      level_next: "{n} XP left to the next level: {t}",
      level_max: "👑 You reached the highest level: Guardian of Athar",
      level_reward_next: "Next level reward: {t}",
      level_locked: "🔒 Locked", level_current: "⭐ You are here", level_done: "✅ Unlocked",
      level_xp_at: "{n} XP",
      level_up_h: "🎉 You unlocked a new level!",
      level_up_p: "You are now: {t}",
      level_up_share: "🎉 I unlocked the \u201c{t}\u201d level on ATHAR! Finish your daily missions and unlock your next level:",
      level_rewards: ["The journey begins 🌱", "Unlocks: Athar Secret 1 🔎", "Unlocks: bronze frame for your leaderboard name 🥉",
        "Unlocks: today's chest +5 bonus XP 🎁", "Unlocks: Athar Secret 2 🔦",
        "Unlocks: silver frame and your title beside your name 🥈", "Unlocks: a gift streak freeze 🧊",
        "Unlocks: golden frame for your name 🥇", "Unlocks: Athar Secret 3 + chest +10 XP 🗝️",
        "Unlocks: the royal frame and the Guardian of Athar title 👑"],
      secret_h: "🔎 Athar Secret",
      secrets: ["The first to recite the Qur'an aloud in Makkah before Quraysh was Abdullah ibn Masud (may Allah be pleased with him); he was beaten until it marked his face, and said the enemies of Allah had never seemed weaker to him than then. (Sirah of Ibn Hisham)",
        "Mus'ab ibn Umayr (may Allah be pleased with him) was the Prophet's ﷺ envoy to Madinah before the Hijrah; Sa'd ibn Mu'adh and Usayd ibn Hudayr embraced Islam at his hands, and with Sa'd's Islam Banu Abd al-Ashhal followed. (Sirah of Ibn Hisham; Siyar A'lam al-Nubala)",
        "The Prophet ﷺ ordered Zayd ibn Thabit (may Allah be pleased with him) to learn the writing of the Jews so he could read their letters and write to them, and he learned it in half a month. (Sunan Abi Dawud 3645; Sunan al-Tirmidhi 2715)"],
      nav_village: "Athar Village", bn_village: "Village", cta_village: "🏜️ Athar Village",
      nav_atlas: "Atlas", bn_atlas: "Atlas", tile_atlas_sub: "Cities that made Islamic history",
      atlas_h: "🗺️ Atlas of History", atlas_sub: "Explore cities that made Islamic history: tap any city on the map to read its story, scholars and achievements, sourced.",
      atlas_today: "⭐ City of the Day", atlas_open: "Open the city", atlas_visited: "✅ Visited",
      atlas_new_p: "🎬 A new city every day + a reel about it on Noor al-Awwaleen — come back tomorrow to discover another city that made history, in shaa Allah.",
      atlas_empty: "🌙 Tomorrow… a city that changed the course of history awakens on this map. Can you guess which one?",
      atlas_progress: "Discovered {a} of {b} cities",
      atlas_back: "← All cities", atlas_about: "📜 Historical overview", atlas_timeline: "⏳ Key events",
      atlas_scholars: "🎓 Its scholars", atlas_achievements: "🏆 Its achievements",
      atlas_xp: "🗺️ New city discovered! +5 XP", atlas_xp_done: "✅ You visited this city before (+5 XP taken)",
      atlas_share_text: "🗺️ I discovered {t} in the Atlas of History on ATHAR: its story, scholars and achievements, sourced. Discover it:",
      r_atlas: "Atlas of History: ",
      village_entry_h: "🏜️ Athar Village",
      village_entry_p: "A village in the Madinah desert that grows with our followers: comment on the village clip and your house gets built with your name. Type your username and the map flies straight to your house!",
      village_entry_btn: "Enter the village and find your house",
      village_h: "🏜️ Athar Village",
      village_sub: "The Noor al-Awwaleen followers city: type your username… and see your house 🏠",
      village_search_btn: "🔎 Take me to my house",
      village_search_ph: "Your username… see your house",
      village_hint: "Drag to rotate the village, and tap any house to see its owner.",
      open_world_h: "🌍 Athar Village — Open World",
      open_world_p: "Walk through the village as your character: enter houses and the mosque, meet its people, and take on missions and events. Best played in landscape.",
      open_world_badge: "New",
      open_world_btn: "Enter the open world",
      open_world_chip: "Open world",
      village_scroll_cue: "⌄ Scroll down: open world, build your house & more",
      open_world_note: "Opens in a new page — best in landscape",
      open_world_my_house: "🏠 My house in the open world",
      open_world_photo: "📸 My house photo for Story",
      open_world_stats: "🏠 {n} real houses · 🟢 {a} in the village now",
      open_world_visit: "🌍 Visit their house in the open world",
      open_world_gate: "🔒 The open world unlocks after you build your house in the classic village — build it first, then come walk in it.",
      village_count: "🏠 {n} houses in the village",
      village_count_home: "🏠 {n} houses built so far",
      village_found: "🏠 This is @{t}'s house!",
      village_notfound_h: "Your house is not built yet 🏜️",
      village_notfound_p: "No house for @{t} yet. Comment “my house + your flag” on the village clip at @nooralawwaleen and your house number is reserved for the next census, or reserve here:",
      village_follow_btn: "📸 Comment on the village clip on Instagram",
      village_build_btn: "🏠 Build my house now",
      village_invalid: "Invalid username: English letters, numbers, dots and underscores only, up to 30 characters.",
      village_claim_h: "🏠 Build my house",
      village_owned_h: "🏠 You have a house in Athar Village",
      village_claim_p: "Comment “my house + your flag” on the village clip at @nooralawwaleen and your house number is reserved for the next census. Your one-time personal code is only for ownership, editing and the open world — only you can edit your house.",
      village_code_ph: "Your personal code 🔑",
      village_code_hint: "🔑 Your code is personal to your username and one-time — comment on the village clip to get it.",
      village_code_needed: "🔑 Enter your personal code — comment on the village clip at @nooralawwaleen to get it for your username.",
      village_code_wrong: "🔒 Wrong or already-used code. Your code is personal to your username and one-time — comment on the village clip to get yours.",
      village_districts_h: "🗺️ Village districts",
      village_how_h: "❓ How do I build my house?",
      village_how_steps: ["1️⃣ Comment “my house + your flag” on the village clip at @nooralawwaleen — your house number is reserved for the next census 🏠",
        "2️⃣ Take part daily: a correct answer, adhkar or a mission — participation days upgrade your house from tent to diwan ⭐",
        "3️⃣ Search your username above, see your house, share it to your story. Your personal code is for ownership, editing and the open world 🔑"],
      village_claim_btn: "Build my house 🏠",
      village_claiming: "Building your house… 🧱",
      village_built: "🎉 Your house is built, @{t}! Here it is — share it so your friends build theirs beside you.",
      village_built_local: "🎉 Your house is built on this device, @{t}! (Saving it for everyone needs the village database switched on)",
      village_exists: "🏠 @{t}'s house is already built — we took you to it!",
      village_claim_err: "Your house could not be built right now — please try again shortly.",
      village_house_of: "@{t}'s house",
      village_noor_house: "House of Noor",
      village_district: "District:",
      village_joined: "Joined the village:",
      village_level_soon: "Level: coming soon ⭐", village_founding: "⭐ Founding villager",
      village_first100: "🏅 First Hundred — first 100 houses",
      village_first100_left: "🏅 The First Hundred badge goes to the village's first 100 houses — {n} spots left, build yours before it fills",
      village_first100_closed: "🏅 The First Hundred badge is complete — the first 100 houses took it; a new stage is coming, in sha Allah",
      village_help_label: "How does the village work?",
      village_menu_label: "Village guide and tools", village_tools_h: "Village tools",
      village_ctl_zoomin: "Zoom in", village_ctl_zoomout: "Zoom out",
      village_ctl_center: "Centre", village_ctl_full: "Fullscreen",
      village_ctl_clip: "Clip mode", village_offline_short: "⚠️ Offline — showing houses on your device",
      village_waiting_label: "🏠 60,000 houses waiting for owners",
      village_waiting_chip: "60,000 houses waiting for owners",
      village_waiting_house_h: "House #{n} — waiting for its owner",
      village_waiting_house_p: "This numbered census house has no owner yet. Comment “my house + your flag” on the village clip at @nooralawwaleen and your number is reserved for the next census.",
      village_waiting_cta: "🏠 Comment “my house + your flag” to reserve",
      village_named_count: "{n} named houses",
      village_named_chip: "{n} named",
      village_founding_fallback: "founding houses (offline)",
      village_clip_label: "Clip mode — clean village for filming",
      village_clip_exit: "Exit clip mode",
      village_welcome_h: "🏜️ Welcome to Athar Village",
      village_welcome_steps: ["Comment “my house + your flag” on the village clip — your house number is reserved for the next census",
        "Take part daily with a correct answer, adhkar or a mission — your house upgrades from tent to diwan",
        "Search your username above, see your house, share it to your story and invite friends"],
      village_welcome_btn: "Show me the village",
      village_house_no: "House #{n}",
      village_reserved_badge: "🏕️ Reserved — awaiting census",
      village_ladder_h: "Your house upgrade ladder",
      village_ladder_names: ["Tent", "House", "Majlis", "Library", "Diwan"],
      village_ladder_icons: ["⛺", "🏠", "🪑", "📚", "👑"],
      village_ladder_now: "⭐ You are here",
      village_ladder_next: "Next upgrade: {t} — {n} participation days to go",
      village_ladder_done: "👑 Top level reached: Athar Diwan",
      village_ladder_unknown: "Participation days count from correct answers, adhkar and daily missions — one counted comment a day, no spam. Day counting starts when tracking is enabled; we never invent numbers for you.",
      village_ladder_mine: "Your participation days counted on this device: {n}",
      village_invite_btn: "👋 Invite a friend to build beside you",
      village_invite_text: "🏠 Come build your house beside mine in Athar Village! Comment “my house + your flag” at @nooralawwaleen — this is my house:",
      village_majlis_h: "🪑 Friends' Majlis",
      village_majlis_p: "Four friends form one majlis in the village. Create yours and invite three friends — no promise of adjacent plots; the majlis unites you by name and standing.",
      village_majlis_create: "Create my majlis",
      village_majlis_join: "Join the majlis",
      village_majlis_members: "Majlis members ({n}/4):",
      village_majlis_full: "Majlis complete 👑 four friends",
      village_majlis_pending: "Server saving for the majlis is being enabled — yours is saved on this device for now and is not shown to others yet.",
      village_majlis_need_house: "Build your house first, then form your majlis.",
      village_monument_h: "🗼 Athar Minaret",
      village_monument_stage: "Stage {a} of 5",
      village_monument_p: "The village's collective monument grows with every new house, correct answer and adhkar. Each completed stage is revealed in a weekly reel.",
      village_monument_progress: "{n} houses — {a} more to the next stage",
      village_monument_done: "The minaret is complete 👑",
      village_monument_top_h: "🌟 Thank you, people of the minaret — top 5 by XP (all time)",
      village_monument_top_note: "Weekly ranking starts when weekly XP tracking is enabled — this is the real all-time leaderboard.",
      village_monument_top_loading: "Fetching the village's finest…",
      village_monument_top_none: "No XP recorded yet — be the first name on the minaret.",
      village_census_h: "🧾 Village census",
      village_census_next: "Next house number in the census: {n}",
      village_currency_h: "⭐ Stars and coins — what is the difference?",
      village_currency_p: "Your stars and XP from answers, adhkar and missions unlock games and chapters and upgrade your house. Game coins and Athar Stars in the open world are for cosmetics only. No new fake currency.",
      village_landmarks: { mosque: "Athar Mosque", souq: "The Market", library: "Library", caravan: "Friends' Caravan", monument: "Athar Minaret" },
      village_souq_p: "The village market: special plots around the plaza and luxury house tiers. Tap a golden plot on the map or customise your house from its card.",
      village_reserve_btn: "🏕️ Reserve my number",
      village_reserve_done: "🏕️ Your house number {n} is reserved, @{t} — it appears in the next census. Your personal code follows for ownership and editing.",
      village_reserve_local: "Your reservation request is saved on this device, @{t}. Comment “my house + your flag” on the village clip so your number appears in the next census.",
      village_reserve_exists: "Your house is already reserved or built, @{t}.",
      house_word_h: "🚪 Today's word behind your door",
      house_word_lit: "🏮 Your house lantern is lit today ✅",
      house_word_unlit: "🏮 Apply today's word and your lantern lights up",
      village_share_text: "🏠 This is my house in Athar Village! Comment “my house + your flag” at @nooralawwaleen and reserve yours beside me:",
      village_story_btn: "📸 Post to Instagram Story",
      story_btn: "📸 Post to Instagram Story",
      story_hint: "Pick Instagram, then Your story 📸",
      story_saved_hint: "Poster downloaded 📸 open Instagram Story and pick it from your photos",
      poster_cta: "Try it yourself… leave your Athar",
      poster_inv_sub: "I closed the investigation case",
      poster_missions: "Today's Missions", poster_missions_sub: "I finished all four missions and opened the chest 🎁",
      poster_level_sub: "I unlocked a new level on ATHAR",
      poster_quiz: "History Quiz", poster_order: "Order the Events",
      poster_guess: "Guess the Figure", poster_speed: "60-Second Challenge",
      poster_battle: "Friend Battle", poster_battle_win: "We won the battle! 🏆",
      poster_battle_tie: "We tied the battle ⚔️", poster_battle_lose: "A strong battle… the next one is ours ⚔️",
      poster_atlas_sub: "I discovered a city in the Atlas of History",
      poster_benefit: "Benefit of the Day", poster_benefit_sub: "I applied today's benefit 🌿",
      poster_daily_word: "Word of the Day", poster_daily_word_sub: "A light for your day 🏮",
      poster_daily_word_cta: "Apply it today… share the reward",
      poster_rank: "Hall of Leaders", poster_rank_sub: "My rank among ATHAR investigators",
      poster_rank_n: "Rank #{n}", poster_my_xp: "My total {n} XP",
      poster_adhkar_morning: "Morning Adhkar", poster_adhkar_evening: "Evening Adhkar", poster_adhkar_sub: "I finished my adhkar today 🌙",
      village_story_title: "This is my house in Athar Village 🏜️",
      village_story_cta: "Build your house beside me 🏠",
      village_story_code: "Your personal code",
      village_story_hint: "Comment on the village clip at @nooralawwaleen and your personal code reaches you",
      village_districts: { ansar: "Ansar Quarter", nakhil: "Palm Grove", souq: "Madinah Market", bir: "Athar Well" },
      village_milestones_h: "🗺️ Village growth stages",
      village_milestones_sub: "As the village grows, new landmarks unlock and appear on the map.",
      village_milestone_at: "{n} houses",
      village_milestone_done: "✅ Unlocked",
      village_milestone_locked: "🔒 Locked",
      village_milestone_names: ["The Grand Market", "The Great Well", "The Village Wall", "The Oasis"],
      village_events_h: "🎪 Village events — coming soon",
      village_events: ["🌿 Daily comment mission: comment on the village clip and visit your house",
        "👋 Mention your neighbour: invite a friend to build beside you",
        "🕌 Village Friday: a weekly gathering at the mosque",
        "🏺 Desert treasure: a hidden Athar in the map for villagers to find"],
      village_events_note: "We are preparing these now; they will open inside the map itself. No fake prizes — every event will be announced with its rules at launch.",
      village_mosque_name: "Athar Mosque",
      village_mosque_p: "The heart of Athar Village and its gathering place, especially on Village Friday. Every new house is built around it.",
      mosque_prayer_h: "🕋 Prayer times — Dubai time",
      mosque_prayer_note: "Calculated locally with the UAE method (Fajr & Isha 18.2°); may differ by a minute from the official timetable.",
      mosque_next: "Next prayer: {t} in {a}",
      mosque_iqama: "🕌 {t} prayer is now being held at Athar Mosque — may Allah accept it",
      mosque_day_h: "🌿 Adhkar & dua for {t}",
      mosque_friday_h: "🌙 Blessed Friday — Friday adhkar",
      mosque_story: "📸 Post today's adhkar to Story",
      guest_h: "🌙 Village Guest this week",
      guest_sub: "A Sahabi visits Athar Mosque every week: read his story, answer his question and earn +10 XP once a week.",
      guest_q_h: "❓ The guest's question",
      guest_done: "✅ Well done! You answered this week's guest question +10 XP — a new guest next week, in shaa Allah.",
      guest_wrong: "That is not the answer — reread the story and try again.",
      guest_source: "Source: {t}",
      mosque_poster_sub: "From Athar Mosque in Athar Village 🕌",
      mosque_poster_cta: "Visit Athar Mosque and remember with us 🌿",
      prayer_names: { fajr: "Fajr", sunrise: "Sunrise", dhuhr: "Dhuhr", jumuah: "Jumu'ah", asr: "Asr", maghrib: "Maghrib", isha: "Isha" },
      day_names: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      village_premium_line: "⭐ 10 special plots in the heart of the village, around the plaza and mosque — coming soon for sale. Tap any golden plot on the map.",
      village_premium_name: "⭐ Special plot {n}",
      village_premium_h: "⭐ Special plot {n} — in the heart of Athar Village",
      village_premium_p: "A large empty plot in a premium spot beside the plaza and Athar Mosque — twice the area of a normal house, with room for a garden and a spacious courtyard. Coming soon for sale, price to be announced later. Its owner can build a grander house than the rest and customise it specially.",
      village_premium_perks: "Coming perks for the owner: 🏰 a grander house + garden and spacious courtyard + special customisation — colours, dome/tower, and a golden sign.",
      village_premium_cta: "📸 Comment “premium” on Instagram",
      village_premium_note: "Commenting only registers your interest — no reservation or sale yet, and this plot cannot be claimed from the “Build my house” form.",
      village_3d_loading: "Building the 3D village… 🏜️",
      village_3d_fallback: "3D could not start on this device; showing the regular map.",
      village_country_none: "🚩 No flag (choose your country)",
      village_flag_h: "🚩 Your country flag over your house:",
      village_flag_btn: "Raise the flag",
      village_flag_set: "🚩 The {t} flag now flies over your house!",
      village_my_house: "🔑 This is your house — only you can edit it, from this device.",
      village_not_mine: "🔒 This is @{t}'s house — only its owner can edit it and raise their flag.",
      village_bind_btn: "🔑 This is my house — link it to my device",
      village_bind_note: "This house is not linked to a device yet. Enter your personal code for your username to link it — one-time, only for the username owner.",
      village_bound_ok: "🔑 The house is now linked to your device; only you can edit it.",
      village_bind_taken: "🔒 This house is linked to its owner's device; you cannot edit it.",
      village_flag_denied: "🔒 Not saved: this house is not linked to your device.",
      village_dn_auto: "Auto", village_dn_day: "Day", village_dn_night: "Night",
      village_dn_sunset_lbl: "Sunset",
      village_tour: "🎬 Start the tour", village_tour_stop: "⏹ Stop the tour",
      village_guide: "🧭 Village guide", village_guide_landmarks: "Famous places",
      village_guide_districts: "Districts",
      village_well_name: "Athar Well",
      village_well_p: "The historic neighbourhood well in the Athar Well district, at a dirt-street crossing between the mud houses.",
      village_plaza_name: "The Plaza",
      village_plaza_p: "The packed-earth village plaza at the heart, between Athar Mosque, the House of Noor and the special plots.",
      village_premium_all: "Special plots",
      village_district_p: "A tidy square district of mud-house rows and dirt streets. Tap any house to see its owner.",
      village_district_houses: "{n} houses in this district",
      village_dn_dawn: "🌅 Village dawn — your time",
      village_dn_daytime: "☀️ Village daytime — your time",
      village_dn_sunset: "🌇 Village sunset — your time",
      village_dn_nighttime: "🌙 Village night — your time",
      village_dn_manual: " (manual)",
      village_dn_btn_label: "Day/night mode: {t} — tap to switch",
      village_loading: "Loading the village houses…",
      village_offline_note: "Village houses could not be loaded from the server right now; showing what is saved on your device.",
      avatar_h: "🎭 Your picture & character", avatar_edit: "Change your picture",
      avatar_pick: "Pick a character", avatar_upload: "📷 Upload your photo",
      avatar_remove: "Remove my photo, back to a character", avatar_guest_note: "Your choice is saved on this device. Sign in to save it to your account.",
      avatar_saved: "✅ Your picture is saved", avatar_err_type: "Choose an image file (JPG, PNG or WebP).",
      avatar_err_big: "That photo is too large (8MB max) — try a smaller one.",
      avatar_err_read: "We could not read that photo — try another one.",
      gender_h: "Gender", gender_male: "Male", gender_female: "Female",
      gender_pick: "Choose a gender first to see its characters",
      gender_note: "Optional and visible only to you — characters follow your choice.",
      gender_saved: "✅ Gender and characters saved",
      q_waiting: "🎉 You finished every question! New questions coming soon, in shaa Allah",
      q_waiting_daily: "Today's challenge mission counts for you and your streak is safe — we never repeat a question you answered.",
      q_daily_done: "✅ You answered today's challenge — a new question tomorrow, in shaa Allah.",
      q_battle_few: "Only {n} new questions left for you — the battle will use those.",
      q_no_repeat: "Questions you answered will not repeat for you.",
      profile_act_house: "🏠 My village house", profile_act_missions: "🎯 Today's missions",
      profile_act_leaders: "🏆 Leaderboard", profile_account_h: "👤 My account",
      profile_settings_h: "⚙️ Settings", profile_explore_h: "🧭 Continue your journey",
      profile_lang_btn: "🌐 العربية", profile_house_mini_none: "🏜️ No village house yet",
      profile_village_h: "🏜️ My house in Athar Village",
      profile_village_go: "🏠 Go to my house",
      profile_village_no_house: "You do not have a house yet — comment on the village clip and build your house with your name, and it will show up here.",
      profile_village_founding_hint: "If you are a founding villager, search for your username in the village and link your house to your device.",
      profile_village_search_btn: "🔎 Find and link my house",
      profile_village_no_flag: "🚩 No flag yet",
      profile_village_district_stat: "Your district {t}: {n} houses · ranked {a} of {b} districts",
      profile_village_next_milestone: "Next stage: {t} at {n} houses — {a} to go",
      profile_village_milestones_done: "🌟 Every village growth stage is unlocked!"
    }
  };
  function t(k) { return UI[LANG][k]; }
  function fmt(s, a, b, n, tt) {
    return s.replace("{a}", a).replace("{b}", b).replace("{n}", n).replace("{t}", tt);
  }
  function data() {
    return (LANG === "en" && window.ATHAR_DATA_EN) ? window.ATHAR_DATA_EN : window.ATHAR_DATA;
  }
  var D = data();

  // ---------- Supabase (optional until anon key is pasted) ----------
  var sb = null, user = null;
  var configured = C.supabaseAnonKey && C.supabaseAnonKey.indexOf("REPLACE_") !== 0;
  if (configured && window.supabase) {
    sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey);
  }

  // ---------- Local state (guest mode + cache) ----------
  var store = {
    get: function () { try { return JSON.parse(localStorage.getItem("athar") || "{}"); } catch (e) { return {}; } },
    set: function (v) { localStorage.setItem("athar", JSON.stringify(v)); }
  };
  var state = store.get();
  state.xp = state.xp || 0; state.done = state.done || {}; state.awarded = state.awarded || {};
  state.awardAmounts = state.awardAmounts || {}; // key -> XP, so guest progress can merge into an account
  state.days = state.days || {}; // "YYYY-MM-DD" -> true, for streaks/badges
  state.saveDismissed = !!state.saveDismissed;
  state.bookFavs = state.bookFavs || {}; state.bookProgress = state.bookProgress || {};
  state.speedBest = state.speedBest || 0;
  state.wirdBook = state.wirdBook || "arbain"; state.wirdDays = state.wirdDays || {}; state.pathDays = state.pathDays || {};
  state.freezes = state.freezes || 0; state.frozenDays = state.frozenDays || {};
  state.freezeGrantedOn = state.freezeGrantedOn || ""; state.reminderTime = state.reminderTime || "20:00";
  state.levelRewards = state.levelRewards || {}; // one-time level gifts already claimed
  state.avatar = state.avatar || null; // {type:"char",id} | {type:"photo",src:dataURL}
  state.gender = (state.gender === "male" || state.gender === "female") ? state.gender : null;
  state.answeredQ = state.answeredQ || {}; // question id -> answered-at ms (never repeat)
  state.dailyQ = state.dailyQ || null;
  state.adhkar = state.adhkar || null; // {day, morning:{id:n}, evening:{id:n}} // {day, idx} locks today's daily question
  function save() { store.set(state); renderXp(); renderProfile(); renderLeaders(); renderRetention(); }

  // ---------- Profile avatar: characters + own photo ----------
  // 14 luxurious faceless characters (inline SVG, emerald/gold):
  // a balanced male set and female set, filtered by the profile
  // gender. Legacy IDs keep their original character/gender
  // (astronomer + librarian stay female); new IDs are the matching
  // counterparts. Choice persists locally for guests; signed-in
  // users also sync avatar + gender to public.profiles when the
  // columns exist (supabase-avatar.sql, supabase-profile-gender.sql),
  // with auth user_metadata as a safe gender fallback.
  var AVATARS = [
    { id: "explorer", gender: "male", art: "explorer", ar: "المستكشف", en: "The Explorer" },
    { id: "historian", gender: "male", art: "historian", ar: "المؤرخ", en: "The Historian" },
    { id: "calligrapher", gender: "male", art: "calligrapher", ar: "الخطاط", en: "The Calligrapher" },
    { id: "traveller", gender: "male", art: "traveller", ar: "رحّالة الصحراء", en: "Desert Traveller" },
    { id: "astronomer-m", gender: "male", art: "astronomer", ar: "عالم الفلك", en: "The Astronomer" },
    { id: "librarian-m", gender: "male", art: "librarian", ar: "أمين المكتبة", en: "The Librarian" },
    { id: "sailor", gender: "male", art: "sailor", ar: "البحّار", en: "The Sailor" },
    { id: "explorer-f", gender: "female", art: "explorer", ar: "المستكشفة", en: "The Explorer" },
    { id: "historian-f", gender: "female", art: "historian", ar: "المؤرخة", en: "The Historian" },
    { id: "calligrapher-f", gender: "female", art: "calligrapher", ar: "الخطاطة", en: "The Calligrapher" },
    { id: "traveller-f", gender: "female", art: "traveller", ar: "رحّالة الصحراء", en: "Desert Traveller" },
    { id: "astronomer", gender: "female", art: "astronomer", ar: "عالمة الفلك", en: "The Astronomer" },
    { id: "librarian", gender: "female", art: "librarian", ar: "أمينة المكتبة", en: "The Librarian" },
    { id: "sailor-f", gender: "female", art: "sailor", ar: "البحّارة", en: "The Sailor" }
  ];
  function validGender(g) { return (g === "male" || g === "female") ? g : null; }
  function avatarsForGender(g) {
    return AVATARS.filter(function (a) { return a.gender === g; });
  }
  function defaultAvatarId(g) { return g === "female" ? "explorer-f" : "explorer"; }
  function avatarById(id) {
    return AVATARS.filter(function (a) { return a.id === id; })[0] || AVATARS[0];
  }
  // Luxurious faceless busts (2026-12-16): emerald + antique-gold
  // medallion portraits — double gold ring, arched mihrab frame,
  // eight-point stars, embroidered trim and a gold prop medallion per
  // character. Bold shapes so each still reads at 26-36px in the
  // header / leaderboard. No facial features anywhere. IDs unchanged.
  function avatarSvg(a) {
    var art = a.art || a.id, female = a.gender === "female";
    var G = "#C79A3B", GL = "#E9CD7E", GD = "#8A6414", EM = "#065F46",
        ED = "#052E2B", CR = "#FFF6DE";
    function star8(cx, cy, r, fill, op) {
      var d = "", i, ang, rr;
      for (i = 0; i < 16; i++) {
        ang = Math.PI * i / 8 - Math.PI / 2;
        rr = i % 2 ? r * 0.45 : r;
        d += (i ? "L" : "M") + (cx + rr * Math.cos(ang)).toFixed(1) + " " +
             (cy + rr * Math.sin(ang)).toFixed(1);
      }
      return '<path d="' + d + 'z" fill="' + fill + '" opacity="' + op + '"/>';
    }
    function frame(bg1, bg2) {
      return '<defs><linearGradient id="avbg-' + a.id + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="' + bg1 + '"/><stop offset="1" stop-color="' + bg2 + '"/>' +
        '</linearGradient><radialGradient id="avgl-' + a.id + '" cx="0.5" cy="0.34" r="0.75">' +
        '<stop offset="0" stop-color="#FFF6DE" stop-opacity="0.55"/>' +
        '<stop offset="1" stop-color="#FFF6DE" stop-opacity="0"/></radialGradient></defs>' +
        '<rect width="100" height="100" fill="url(#avbg-' + a.id + ')"/>' +
        star8(13, 15, 5.5, GL, 0.5) + star8(88, 13, 4.2, GL, 0.45) +
        star8(90, 62, 3.4, GL, 0.35) + star8(10, 58, 3.4, GL, 0.35) +
        '<rect width="100" height="100" fill="url(#avgl-' + a.id + ')"/>' +
        // arched mihrab frame, double gold line
        '<path d="M14 100V44a36 36 0 0 1 72 0v56" fill="none" stroke="' + G + '" stroke-width="2.6"/>' +
        '<path d="M19 100V45a31 31 0 0 1 62 0v55" fill="none" stroke="' + GL + '" stroke-width="1.1" opacity="0.8"/>' +
        '<circle cx="50" cy="7.5" r="3" fill="' + G + '"/><circle cx="50" cy="7.5" r="1.3" fill="' + ED + '"/>';
    }
    function head(skin, beard) {
      return '<rect x="43" y="54" width="14" height="17" rx="5" fill="' + skin + '"/>' +
        '<rect x="43" y="54" width="14" height="7" rx="3" fill="#000" opacity="0.14"/>' +
        '<circle cx="32.5" cy="43" r="4.5" fill="' + skin + '"/>' +
        '<circle cx="67.5" cy="43" r="4.5" fill="' + skin + '"/>' +
        '<ellipse cx="50" cy="42" rx="17.5" ry="19.5" fill="' + skin + '"/>' +
        '<ellipse cx="44" cy="34" rx="7" ry="10" fill="#FFF" opacity="0.10"/>' +
        (beard ? '<path d="M33 40c0 17 7 27 17 27s17-10 17-27c-2 10-8 15-17 15S35 50 33 40z" fill="' + beard + '"/>' +
          '<path d="M40 58q2 5 4 7M50 60v6M60 58q-2 5-4 7" stroke="#000" stroke-opacity="0.18" stroke-width="1.6" fill="none" stroke-linecap="round"/>' : "");
    }
    function bust(robe, inner) {
      return '<path d="M4 100c3-22 21-33 46-33s43 11 46 33z" fill="' + robe + '"/>' +
        '<path d="M4 100c3-22 21-33 46-33v33z" fill="#000" opacity="0.12"/>' +
        '<path d="M14 82q36-13 72 0" fill="none" stroke="' + GL + '" stroke-width="1.4" opacity="0.55"/>' +
        (inner || "");
    }
    function collar(inner) {
      return '<path d="M38 68h24l-12 20z" fill="' + CR + '"/>' +
        '<path d="M38 68l12 20 12-20" fill="none" stroke="' + G + '" stroke-width="3"/>' +
        '<path d="M41 68l9 14 9-14" fill="none" stroke="' + GD + '" stroke-width="1.2" stroke-dasharray="1 3.4" stroke-linecap="round"/>' +
        (inner || "");
    }
    function medallion(cx, cy, inner) {
      return '<circle cx="' + cx + '" cy="' + cy + '" r="15.5" fill="' + ED + '"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="15.5" fill="none" stroke="' + G + '" stroke-width="2.6"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="12.2" fill="none" stroke="' + GL + '" stroke-width="1" opacity="0.85"/>' +
        inner;
    }
    var s = "";
    if (art === "explorer") {
      s = frame("#0A6B4F", ED) +
        '<path d="M0 84q25-15 50-4t50 2v18H0z" fill="#D9A75A" opacity="0.9"/>' +
        '<path d="M0 93q30-12 58-3t42 1v9H0z" fill="#B9832F"/>' +
        bust(EM, collar('<path d="M26 74l14 26h-9L18 82z" fill="' + GD + '"/>' +
          '<circle cx="50" cy="93" r="3.4" fill="' + G + '"/><circle cx="50" cy="93" r="1.5" fill="' + ED + '"/>')) +
        head("#A96F45", "") +
        (female ? "" :
        '<path d="M31 34a19 15 0 0 1 38 0z" fill="#6E4520"/>' +
        '<path d="M31 34a19 15 0 0 1 38 0l-3-7a19 12 0 0 0-32 0z" fill="#8A5A2B"/>' +
        '<rect x="30" y="28.5" width="40" height="6.5" rx="3" fill="' + ED + '"/>' +
        '<rect x="30" y="31" width="40" height="1.6" fill="' + G + '"/>' +
        '<ellipse cx="50" cy="35" rx="31" ry="6" fill="#54301B"/>' +
        '<ellipse cx="50" cy="33.6" rx="31" ry="5.5" fill="#7A4A21"/>') +
        medallion(77, 79,
          '<circle cx="77" cy="79" r="9.5" fill="' + CR + '"/>' +
          '<path d="M77 70.5l3 8.5-3 8.5-3-8.5z" fill="' + EM + '"/>' +
          '<path d="M68.5 79h17l-8.5 3zM68.5 79h17l-8.5-3z" fill="#B4552D"/>' +
          '<circle cx="77" cy="79" r="2" fill="' + GD + '"/>');
    } else if (art === "historian") {
      s = frame("#0B5C46", "#04352E") +
        '<path d="M3 100V24a9 9 0 0 1 18 0v76zM79 100V24a9 9 0 0 1 18 0v76z" fill="#000" opacity="0.22"/>' +
        '<path d="M6 40h12M6 60h12M82 40h12M82 60h12" stroke="' + G + '" stroke-width="2.4" opacity="0.7"/>' +
        bust("#14532D", collar('<circle cx="50" cy="93" r="3.4" fill="' + G + '"/>')) +
        head("#E0B088", female ? "" : "#F1E9D6") +
        (female ? "" :
        '<path d="M34 48c1 13 7 21 16 21s15-8 16-21c-3 8-8 11-16 11s-13-3-16-11z" fill="#E3D8BE"/>' +
        '<path d="M27 38c-2-14 9-23 23-23s25 9 23 23c-7-6-14-8-23-8s-16 2-23 8z" fill="' + CR + '"/>' +
        '<path d="M28 34c7-7 14-10 22-10s15 3 22 10M33 25c5-5 11-7 17-7s12 2 17 7" fill="none" stroke="#D9C69A" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M27 38c7-6 14-8 23-8s16 2 23 8l-2 4c-6-5-13-7-21-7s-15 2-21 7z" fill="' + G + '"/>' +
        star8(50, 19, 5, G, 1) + '<circle cx="50" cy="19" r="1.8" fill="' + EM + '"/>') +
        // open scroll with gold rollers
        '<path d="M20 85h60v15H20z" fill="#FFF3D6"/><path d="M20 85h60" stroke="' + G + '" stroke-width="2.6"/>' +
        '<ellipse cx="20" cy="92.5" rx="5" ry="8.5" fill="#E8D3A8"/><ellipse cx="80" cy="92.5" rx="5" ry="8.5" fill="#E8D3A8"/>' +
        '<circle cx="20" cy="84" r="2.4" fill="' + GD + '"/><circle cx="80" cy="84" r="2.4" fill="' + GD + '"/>' +
        '<path d="M32 90h36M32 95.5h25" stroke="#B9832F" stroke-width="2.4" stroke-linecap="round"/>';
    } else if (art === "calligrapher") {
      s = frame("#075E4A", ED) +
        '<path d="M6 34q10-9 18-2M76 30q10-7 18 2" fill="none" stroke="' + GL + '" stroke-width="2.4" stroke-linecap="round" opacity="0.75"/>' +
        '<circle cx="14" cy="46" r="2.2" fill="' + GL + '"/><circle cx="87" cy="44" r="2.2" fill="' + GL + '"/>' +
        bust("#5C430B", collar('<path d="M22 76l20 24h-12L14 84zM78 76L58 100h12l16-16z" fill="#3E2C06"/>')) +
        head("#B97F52", female ? "" : "#2E1F0E") +
        (female ? "" :
        '<path d="M31 36a19 17 0 0 1 38 0z" fill="' + EM + '"/>' +
        star8(50, 27, 4.6, GL, 0.95) +
        '<path d="M34 31a17 13 0 0 1 32 0" fill="none" stroke="' + GL + '" stroke-width="2.2" stroke-dasharray="1 5" stroke-linecap="round"/>' +
        '<rect x="30" y="34" width="40" height="6.5" rx="3" fill="' + G + '"/>' +
        '<rect x="30" y="36.6" width="40" height="1.4" fill="' + GD + '"/>') +
        medallion(78, 78,
          '<path d="M86 68L70 90l-4-2L81 65z" fill="#E8D3A8"/>' +
          '<path d="M86 68l-6-3 1 7z" fill="' + G + '"/>' +
          '<path d="M66 88l4 2-3.6 3.4z" fill="' + CR + '"/>') +
        '<path d="M10 88h21l-3.2 12H13.2z" fill="' + ED + '"/>' +
        '<path d="M10 88h21" stroke="' + G + '" stroke-width="2.4"/>' +
        '<ellipse cx="20.5" cy="88" rx="10.5" ry="3.4" fill="#101B16"/>' +
        '<ellipse cx="20.5" cy="87.4" rx="6" ry="1.8" fill="#3E6B63"/>';
    } else if (art === "traveller") {
      s = frame("#0A6B4F", "#04352E") +
        '<circle cx="84" cy="16" r="8" fill="' + GL + '"/><circle cx="84" cy="16" r="12" fill="' + GL + '" opacity="0.3"/>' +
        '<path d="M0 76q28-17 55-5t45 0v29H0z" fill="#DE9E4A" opacity="0.92"/>' +
        '<path d="M0 90q32-13 62-3t38 0v13H0z" fill="#B9832F"/>' +
        '<path d="M79 60q1-6 6-6l3-4 3 1-2 4q5 1 6 6l1 7h-3l-1-5h-8l-1 5h-3z" fill="#54301B"/>' +
        bust("#6E4520", collar('<path d="M18 80l26 20H30L12 88zM82 80L56 100h14l18-12z" fill="#54301B"/>')) +
        head("#8A5A38", "#1E1408") +
        '<path d="M25 84V41a25 24 0 0 1 50 0v43l-9-6-8 5-8-5-8 5-8-5z" fill="' + CR + '"/>' +
        '<path d="M30 30v48M70 30v48M26 52h10M64 52h10M28 67h9M63 67h9" stroke="#C9B48A" stroke-width="2.2"/>' +
        '<path d="M25 84l9-6 8 5 8-5 8 5 8-5 9 6v3l-9-6-8 5-8-5-8 5-8-5-9 6z" fill="' + G + '" opacity="0.85"/>' +
        '<ellipse cx="50" cy="43" rx="16" ry="18" fill="#8A5A38"/>' +
        (female ? "" :
        '<path d="M34 46c1 12 7 20 16 20s15-8 16-20c-3 8-8 11-16 11s-13-3-16-11z" fill="#1E1408"/>' +
        '<path d="M28 33a23 19 0 0 1 44 0" fill="none" stroke="' + ED + '" stroke-width="4.4" stroke-linecap="round"/>' +
        '<path d="M30 27a21 16 0 0 1 40 0" fill="none" stroke="' + G + '" stroke-width="2.6" stroke-linecap="round"/>') +
        medallion(20, 79,
          '<path d="M20 68v3M15 74h10l-1.6 13h-6.8z" fill="none" stroke="' + GL + '" stroke-width="2.2"/>' +
          '<circle cx="20" cy="80.5" r="3.6" fill="' + GL + '"/>' +
          '<path d="M14.5 89.5h11" stroke="' + G + '" stroke-width="2.4" stroke-linecap="round"/>');
    } else if (art === "astronomer") {
      s = frame("#123B4F", "#071E2B") +
        '<path d="M88 50a11 11 0 1 1-9-15 13 13 0 1 0 9 15z" fill="' + GL + '"/>' +
        star8(16, 26, 4, GL, 0.9) + star8(24, 48, 3, CR, 0.8) +
        '<circle cx="76" cy="58" r="1.8" fill="' + CR + '"/><circle cx="10" cy="70" r="1.6" fill="' + CR + '"/>' +
        bust("#0B3D5C", collar(star8(30, 88, 5, GL, 0.95) + star8(64, 84, 4, GL, 0.9))) +
        (female ?
        '<path d="M24 100V47a26 27 0 0 1 52 0v53l-13-11H37z" fill="' + EM + '"/>' +
        '<path d="M24 100V47a26 27 0 0 1 52 0v53l-13-11H37z" fill="none" stroke="' + G + '" stroke-width="2.2"/>' +
        '<path d="M30 72q-2 14 1 26M70 72q2 14-1 26" fill="none" stroke="' + ED + '" stroke-width="2.6" stroke-linecap="round"/>' +
        star8(31, 82, 3.6, GL, 0.9) + star8(69, 82, 3.6, GL, 0.9) +
        '<ellipse cx="50" cy="45" rx="16" ry="18" fill="#D9A878"/>' +
        '<path d="M33.5 41a16.5 17.5 0 0 1 33 0c-4-9-9-13-16.5-13S37.5 32 33.5 41z" fill="' + ED + '"/>' +
        star8(68, 31, 4.6, GL, 1)
        : head("#D9A878", "#2E1F0E") +
        '<path d="M31 36a19 17 0 0 1 38 0z" fill="#0B3D5C"/>' +
        star8(50, 27, 4.6, GL, 0.95) +
        '<rect x="30" y="34" width="40" height="6.5" rx="3" fill="' + G + '"/>') +
        medallion(78, 79,
          '<circle cx="78" cy="79" r="9.5" fill="none" stroke="' + G + '" stroke-width="2.6"/>' +
          '<circle cx="78" cy="79" r="5.6" fill="none" stroke="' + GL + '" stroke-width="1.6"/>' +
          '<path d="M70 86L86 72" stroke="' + GL + '" stroke-width="2.2" stroke-linecap="round"/>' +
          '<circle cx="78" cy="79" r="2" fill="' + GL + '"/>');
    } else if (art === "librarian") {
      s = frame("#075E4A", "#04352E") +
        '<path d="M2 100V16h14v84zM84 100V16h14v84z" fill="#000" opacity="0.24"/>' +
        '<path d="M5 22h3v11H5zM9.5 22h3v11h-3zM87.5 22h3v11h-3zM92 22h3v11h-3z" fill="' + GL + '"/>' +
        '<path d="M4 42h10M4 64h10M86 42h10M86 64h10" stroke="' + G + '" stroke-width="2.6" opacity="0.8"/>' +
        '<path d="M5 48h3v11H5zM92 48h3v11h-3z" fill="#B4552D"/>' +
        bust("#5C2E3E", collar('<circle cx="50" cy="92" r="3.6" fill="' + G + '"/><circle cx="50" cy="92" r="1.5" fill="' + ED + '"/>')) +
        (female ?
        '<path d="M24 100V47a26 27 0 0 1 52 0v53l-13-11H37z" fill="#7A3B4A"/>' +
        '<path d="M24 100V47a26 27 0 0 1 52 0v53l-13-11H37z" fill="none" stroke="' + G + '" stroke-width="2.2"/>' +
        '<path d="M30 72q-2 14 1 26M70 72q2 14-1 26" fill="none" stroke="#5C2E3E" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M33 94l4-6 4 6v6h-8z" fill="' + G + '"/>' +
        '<ellipse cx="50" cy="45" rx="16" ry="18" fill="#C98A5A"/>' +
        '<path d="M33.5 41a16.5 17.5 0 0 1 33 0c-4-9-9-13-16.5-13S37.5 32 33.5 41z" fill="#5C2E3E"/>' +
        star8(68, 33, 4.4, GL, 1) + '<circle cx="68" cy="33" r="1.5" fill="' + CR + '"/>'
        : head("#C98A5A", "#2E1F0E") +
        '<path d="M31 36a19 17 0 0 1 38 0z" fill="#5C2E3E"/>' +
        star8(50, 27, 4.6, GL, 0.95) +
        '<rect x="30" y="34" width="40" height="6.5" rx="3" fill="' + G + '"/>') +
        // stack of gilt books
        '<path d="M56 100v-9h38v9z" fill="' + EM + '"/><path d="M59 91v-8h32v8z" fill="#B4552D"/>' +
        '<path d="M62 83v-8h26v8z" fill="' + G + '"/>' +
        '<path d="M60 95h30M63 87h24M66 79h18" stroke="' + CR + '" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M56 91h38M59 83h32M62 75h26" stroke="' + GD + '" stroke-width="1.4"/>';
    } else if (art === "sailor") {
      s = frame("#0B5C5E", "#04352E") +
        '<path d="M80 4l15 34H80z" fill="' + CR + '"/><path d="M76 12L64 38h12z" fill="#F3E3BC"/>' +
        '<path d="M80 4v34" stroke="' + GD + '" stroke-width="2.2"/>' +
        star8(15, 18, 4.4, GL, 0.9) +
        '<path d="M0 85q12-9 25 0t25 0 25 0 25 0v15H0z" fill="#2E7D74"/>' +
        '<path d="M0 94q12-8 25 0t25 0 25 0 25 0v6H0z" fill="' + ED + '"/>' +
        '<path d="M6 88q6-4 12 0M56 88q6-4 12 0" fill="none" stroke="' + GL + '" stroke-width="2" stroke-linecap="round" opacity="0.8"/>' +
        bust(EM, collar('<path d="M12 84h76" stroke="' + GL + '" stroke-width="3" opacity="0.7"/>')) +
        head("#6E4526", female ? "" : "#140D06") +
        (female ? "" :
        '<path d="M29 35a21 16 0 0 1 42 0z" fill="' + CR + '"/>' +
        '<path d="M32 29a19 13 0 0 1 36 0" fill="none" stroke="#D9C69A" stroke-width="3"/>' +
        '<rect x="28" y="33" width="44" height="7.5" rx="3.5" fill="' + ED + '"/>' +
        '<rect x="28" y="33" width="44" height="1.8" fill="' + G + '"/>' +
        '<circle cx="50" cy="25" r="5.4" fill="' + G + '"/>' +
        '<path d="M50 21.4v7.2M46.4 25.6q3.6 4.2 7.2 0M46.8 23h6.4" fill="none" stroke="' + ED + '" stroke-width="1.7" stroke-linecap="round"/>') +
        medallion(19, 76,
          '<circle cx="19" cy="76" r="8.6" fill="none" stroke="' + G + '" stroke-width="3"/>' +
          '<circle cx="19" cy="76" r="4.4" fill="none" stroke="' + GL + '" stroke-width="2.4"/>');
    }
    if (female && art !== "astronomer" && art !== "librarian") {
      var hijab = { explorer: "#0F766E", historian: "#7A3B4A",
        calligrapher: "#14532D", traveller: "#8A5A2B", sailor: "#0B3D5C" }[art];
      var skin = { explorer: "#A96F45", historian: "#E0B088",
        calligrapher: "#B97F52", traveller: "#8A5A38", sailor: "#6E4526" }[art];
      s += '<path d="M24 100V47a26 27 0 0 1 52 0v53l-13-11H37z" fill="' + hijab + '"/>' +
        '<path d="M24 100V47a26 27 0 0 1 52 0v53l-13-11H37z" fill="none" stroke="' + G + '" stroke-width="2.2"/>' +
        '<path d="M30 72q-2 14 1 26M70 72q2 14-1 26" fill="none" stroke="#000" stroke-opacity="0.25" stroke-width="2.6" stroke-linecap="round"/>' +
        '<ellipse cx="50" cy="45" rx="16" ry="18" fill="' + skin + '"/>' +
        '<path d="M33.5 41a16.5 17.5 0 0 1 33 0c-4-9-9-13-16.5-13S37.5 32 33.5 41z" fill="#000" opacity="0.28"/>' +
        star8(68, 32, 4.4, GL, 1) + '<circle cx="68" cy="32" r="1.5" fill="' + CR + '"/>';
    }
    // outer medallion ring: double gold over emerald edge
    s += '<rect x="1.6" y="1.6" width="96.8" height="96.8" fill="none" stroke="' + G + '" stroke-width="3.2"/>' +
      '<rect x="5.4" y="5.4" width="89.2" height="89.2" fill="none" stroke="' + GL + '" stroke-width="1.1" opacity="0.85"/>';
    return '<svg viewBox="0 0 100 100" role="img" aria-hidden="true" focusable="false">' + s + "</svg>";
  }
  function validAvatar(v) {
    if (!v || typeof v !== "object") return null;
    if (v.type === "char" && v.id === "rashed") // legacy saved avatar (pre-2026-12-15)
      return { type: "char", id: "explorer" };
    if (v.type === "char" && AVATARS.some(function (a) { return a.id === v.id; }))
      return { type: "char", id: v.id };
    if (v.type === "photo" && typeof v.src === "string" &&
        /^data:image\/(jpeg|png|webp);base64,/.test(v.src) && v.src.length <= 130000)
      return { type: "photo", src: v.src };
    return null;
  }
  // Explicit choice wins; otherwise infer from a chosen character so
  // existing users keep their set. A photo-only user has no gender
  // until they pick one (picker asks first, upload still works).
  function myGender() {
    if (validGender(state.gender)) return state.gender;
    var av = validAvatar(state.avatar);
    if (av && av.type === "char") return avatarById(av.id).gender;
    return null;
  }
  function myAvatar() {
    return validAvatar(state.avatar) ||
      { type: "char", id: defaultAvatarId(myGender()) };
  }
  // Apply a gender locally; a character from the other set is swapped
  // for that set's first character (a photo is kept as-is).
  function applyGender(g) {
    g = validGender(g); if (!g) return false;
    state.gender = g;
    var av = validAvatar(state.avatar);
    if (av && av.type === "char" && avatarById(av.id).gender !== g)
      state.avatar = { type: "char", id: defaultAvatarId(g) };
    store.set(state);
    return true;
  }
  function setGender(g) {
    if (!applyGender(g)) return;
    avatarMsg = t("gender_saved"); avatarMsgOk = true;
    renderHeaderAvatar(); renderProfile();
    if (sb && user) { saveGenderToServer(); saveAvatarToServer(); }
  }
  // profiles.gender when the column exists; auth user_metadata as a
  // safe fallback so the choice still follows the account before
  // supabase-profile-gender.sql is run. Never blocks the local choice.
  function saveGenderToServer() {
    if (!sb || !user || !validGender(state.gender)) return;
    var g = state.gender;
    function metaFallback() {
      try {
        sb.auth.updateUser({ data: { gender: g } })
          .then(function () {}, function () {});
      } catch (e) {}
    }
    sb.from("profiles").update({ gender: g }).eq("id", user.id).select("gender")
      .then(function (r) {
        if (r.error) { metaFallback(); return; }
        if (r.data && r.data.length) return;
        sb.from("profiles").upsert({ id: user.id, gender: g },
          { onConflict: "id" }).then(function (r2) {
            if (r2.error) metaFallback();
          }, metaFallback);
      }, metaFallback);
  }
  function genderRowHtml() {
    var g = myGender();
    return '<div class="gender-row" role="group" aria-label="' + esc(t("gender_h")) + '">' +
      '<span class="gender-label">' + esc(t("gender_h")) + "</span>" +
      ["male", "female"].map(function (v) {
        var sel = g === v;
        return '<button type="button" class="gender-choice' + (sel ? " selected" : "") +
          '" data-gender="' + v + '" aria-pressed="' + sel + '">' +
          esc(t(v === "male" ? "gender_male" : "gender_female")) + "</button>";
      }).join("") + "</div>" +
      '<p class="muted gender-note">' + esc(t("gender_note")) + "</p>";
  }
  function avatarHtml(cls, value) {
    var av = validAvatar(value) || myAvatar();
    if (av.type === "photo")
      return '<img class="' + cls + '" src="' + esc(av.src) + '" alt="">';
    return '<span class="' + cls + ' avatar-char">' + avatarSvg(avatarById(av.id)) + "</span>";
  }
  var avatarPickerOpen = false, avatarMsg = "", avatarMsgOk = false;
  function renderHeaderAvatar() {
    var h = $("#headerAvatar"); if (h) h.innerHTML = avatarHtml("header-avatar-img");
    var b = $("#bnProfileIcon"); if (b) b.innerHTML = avatarHtml("bn-avatar-img");
  }
  // Compact header: avatar IS the account button. Signed out shows a tiny
  // "دخول/Sign in" label; signed in is avatar-only (name in title/aria).
  function renderAuthBtn() {
    var b = $("#authBtn"); if (!b) return;
    var label = user ? (displayName || t("my_account")) : t("sign_in");
    b.setAttribute("aria-label", label); b.title = label;
    var l = $("#authLabel");
    if (l) { l.textContent = user ? "" : (LANG === "en" ? "Sign in" : "دخول"); l.hidden = !!user; }
  }
  function setAvatar(av, msg) {
    state.avatar = validAvatar(av);
    if (state.avatar && state.avatar.type === "char")
      state.gender = avatarById(state.avatar.id).gender;
    store.set(state);
    avatarMsg = msg || t("avatar_saved"); avatarMsgOk = true;
    renderHeaderAvatar(); renderProfile();
    if (sb && user) { saveAvatarToServer(); saveGenderToServer(); }
  }
  function saveAvatarToServer() {
    if (!sb || !user) return;
    var payload = JSON.stringify(myAvatar());
    sb.from("profiles").update({ avatar: payload }).eq("id", user.id).select("avatar")
      .then(function (r) {
        if (r.error) return; // avatar SQL not run yet: local choice still works
        if (r.data && r.data.length) return;
        sb.from("profiles").upsert({ id: user.id, avatar: payload },
          { onConflict: "id" }).then(function () {}, function () {});
      }, function () {});
  }
  function avatarPickerHtml() {
    if (!avatarPickerOpen) return "";
    var av = myAvatar(), g = myGender();
    var grid = g
      ? '<div class="avatar-grid">' + avatarsForGender(g).map(function (a) {
          var sel = av.type === "char" && av.id === a.id;
          return '<button type="button" class="avatar-choice' + (sel ? " selected" : "") +
            '" data-avatar="' + a.id + '" aria-pressed="' + sel + '">' +
            '<span class="avatar-choice-img">' + avatarSvg(a) + "</span><small>" +
            esc(LANG === "en" ? a.en : a.ar) + "</small></button>";
        }).join("") + "</div>"
      : '<p class="muted">' + esc(t("gender_pick")) + "</p>";
    return '<div class="avatar-picker"><h3>' + esc(t("avatar_h")) + "</h3>" +
      '<p class="muted">' + esc(t("avatar_pick")) + "</p>" + grid +
      '<div class="share-row"><label class="btn gold avatar-upload">' + esc(t("avatar_upload")) +
      '<input type="file" id="avatarFile" accept="image/*" hidden></label>' +
      (av.type === "photo"
        ? '<button class="btn" id="avatarRemove" type="button">' + esc(t("avatar_remove")) + "</button>" : "") +
      "</div>" +
      (user ? "" : '<p class="muted">' + esc(t("avatar_guest_note")) + "</p>") +
      (avatarMsg ? '<p class="name-msg' + (avatarMsgOk ? " ok" : "") + '" role="status">' +
        esc(avatarMsg) + "</p>" : "") + "</div>";
  }
  function handleAvatarFile(file) {
    function fail(k) { avatarMsg = t(k); avatarMsgOk = false; renderProfile(); }
    if (!file) return;
    if (!/^image\//.test(file.type || "")) { fail("avatar_err_type"); return; }
    if (file.size > 8 * 1024 * 1024) { fail("avatar_err_big"); return; }
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      try {
        var side = Math.min(img.naturalWidth, img.naturalHeight);
        if (!side) { fail("avatar_err_read"); return; }
        var sizes = [256, 192, 160], out = null;
        for (var s = 0; s < sizes.length && !out; s++) {
          var c = document.createElement("canvas");
          c.width = c.height = sizes[s];
          c.getContext("2d").drawImage(img,
            (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side,
            0, 0, sizes[s], sizes[s]);
          for (var q = 0.85; q >= 0.5; q -= 0.12) {
            var d = c.toDataURL("image/jpeg", q);
            if (d.length <= 120000) { out = d; break; }
          }
        }
        if (!out) { fail("avatar_err_big"); return; }
        setAvatar({ type: "photo", src: out });
      } catch (e) { fail("avatar_err_read"); }
    };
    img.onerror = function () { URL.revokeObjectURL(url); fail("avatar_err_read"); };
    img.src = url;
  }

  // ---------- Answered questions: never repeat ----------
  // Stable ids per pool+index (same across ar/en): quiz:N, speed:N,
  // guess:N, inv:<id>:<stage>. Local first; signed-in sync via the
  // existing progress table (item_key "q-<id>", status "answered").
  function qId(pool, idx) { return pool + ":" + idx; }
  function markAnswered(id) {
    if (!id || state.answeredQ[id]) return;
    state.answeredQ[id] = Date.now(); store.set(state);
    if (sb && user) {
      sb.from("progress").upsert({ user_id: user.id, item_key: "q-" + id,
        status: "answered", score: 0, completed_at: new Date().toISOString() },
        { onConflict: "user_id,item_key" }).then(function () {}, function () {});
    }
  }
  function shuffleArr(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  // Indices of a pool in play order: unanswered only (shuffled).
  // Answered questions NEVER repeat (his rule 2026-12-14): when a pool
  // is exhausted the game shows a waiting state for new questions
  // instead of recycling old ones.
  function questionOrder(pool, len) {
    var fresh = [];
    for (var i = 0; i < len; i++) {
      if (!state.answeredQ[qId(pool, i)]) fresh.push(i);
    }
    return { fresh: shuffleArr(fresh) };
  }
  function freshCount(pool, len) { return questionOrder(pool, len).fresh.length; }
  function waitingHtml() {
    return '<div class="waiting-questions"><h3>' + esc(t("q_waiting")) + "</h3></div>";
  }
  // 10-level ladder. The original six titles keep their original XP
  // thresholds (Explorer 100, Researcher 250, Investigator 500,
  // Historian 900, Guardian 1400); new steps sit between them, each
  // unlocking a real reward (secret, name frame, bigger chest, freeze).
  var LEVEL_XP = [0, 50, 100, 250, 375, 500, 700, 900, 1150, 1400];
  var LEVEL_ICONS = ["🌱", "🔎", "🧭", "📚", "🔦", "🕵️", "🏺", "📜", "🗝️", "👑"];
  function levelFrame(num) {
    return num >= 10 ? "royal" : num >= 8 ? "gold" : num >= 6 ? "silver" : num >= 3 ? "bronze" : "";
  }
  function level(xp) {
    var names = t("levels"), cur = 0, next = null;
    for (var i = 0; i < LEVEL_XP.length; i++) {
      if (xp >= LEVEL_XP[i]) cur = i;
      else { next = [LEVEL_XP[i], names[i], i + 1]; break; }
    }
    return { num: cur + 1, name: names[cur], floor: LEVEL_XP[cur], next: next,
             icon: LEVEL_ICONS[cur], frame: levelFrame(cur + 1) };
  }
  function chestAmount() {
    var n = level(state.xp).num;
    return 25 + (n >= 9 ? 10 : n >= 4 ? 5 : 0);
  }
  var levelJustUp = 0;
  function checkLevelUp() {
    var cur = level(state.xp).num, changed = false;
    if (cur >= 7 && !state.levelRewards.freeze7) { // one-time gift freeze
      state.levelRewards.freeze7 = true;
      state.freezes = Math.min(2, state.freezes + 1); changed = true;
    }
    if (state.levelSeen == null) { state.levelSeen = cur; changed = true; }
    else if (cur > state.levelSeen) {
      levelJustUp = cur; state.levelSeen = cur; changed = true;
      toast(t("level_up_h") + " " + LEVEL_ICONS[cur - 1] + " " + t("levels")[cur - 1]);
      track("level_up", String(cur));
    }
    if (changed) store.set(state);
  }
  function levelSummaryHtml() {
    var lv = level(state.xp);
    var pct = lv.next ? Math.min(100, Math.round((state.xp - lv.floor) / (lv.next[0] - lv.floor) * 100)) : 100;
    return '<div class="level-summary"><p><strong>' + lv.icon + " " +
      fmt(t("level_now"), null, null, null, lv.name) + "</strong> · " + state.xp + " XP</p>" +
      '<div class="progress-bar"><i style="width:' + pct + '%"></i></div>' +
      (lv.next
        ? "<p>" + fmt(t("level_next"), null, null, lv.next[0] - state.xp, lv.next[1]) + "<br>" +
          fmt(t("level_reward_next"), null, null, null, t("level_rewards")[lv.next[2] - 1]) + "</p>"
        : "<p>" + t("level_max") + "</p>") + "</div>";
  }
  function levelsMapHtml(withHead) {
    var lv = level(state.xp), names = t("levels"), rewards = t("level_rewards");
    var secretAt = { 2: 0, 5: 1, 9: 2 };
    return (withHead === false ? "" : "<h3>" + t("level_h") + "</h3>" + levelSummaryHtml()) +
      '<div class="levels-map">' + LEVEL_XP.map(function (xp, i) {
        var num = i + 1, st = num < lv.num ? "done" : num === lv.num ? "current" : "locked";
        var secret = (secretAt[num] != null && num <= lv.num)
          ? '<p class="secret-box"><strong>' + t("secret_h") + " " + (secretAt[num] + 1) + ":</strong> " +
            esc(t("secrets")[secretAt[num]]) + "</p>" : "";
        return '<div class="level-step ' + st + '"><span class="level-ic">' + LEVEL_ICONS[i] + "</span>" +
          '<div class="level-meta"><strong>' + num + ". " + esc(names[i]) + "</strong> " +
          '<span class="badge">' + fmt(t("level_xp_at"), null, null, xp) + "</span> " +
          '<span class="badge">' + (st === "done" ? t("level_done") : st === "current" ? t("level_current") : t("level_locked")) + "</span>" +
          "<p>" + esc(rewards[i]) + "</p>" + secret + "</div></div>";
      }).join("") + "</div>";
  }
  function renderXp() {
    $("#xpPill").textContent = "⭐ " + state.xp; $("#xpPill").title = state.xp + " XP · " + level(state.xp).name;
    var sp = $("#streakPill");
    if (sp) { var st = streak(); sp.textContent = "🔥 " + st; sp.title = streakText(); }
  }

  // ---------- Streak & badges ----------
  function dayKey(offset) {
    var d = new Date(); d.setDate(d.getDate() + (offset || 0));
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" +
      String(d.getDate()).padStart(2, "0");
  }
  function activeDay(key) { return !!(state.days[key] || state.frozenDays[key]); }
  function streak() {
    var n = 0, i = activeDay(dayKey(0)) ? 0 : -1; // yesterday still counts until today is played
    while (activeDay(dayKey(i))) { n++; i--; }
    return n;
  }
  // Streak freeze: earn 1 (max 2) each time the streak reaches a multiple
  // of 7; auto-consume to cover exactly one missed day (yesterday) when the
  // day before it was active, so a single slip never kills a long streak.
  // Two missed days in a row cannot be saved and never waste a freeze.
  function reconcileFreeze() {
    var changed = false;
    if (!activeDay(dayKey(-1)) && activeDay(dayKey(-2)) && state.freezes > 0) {
      state.frozenDays[dayKey(-1)] = true; state.freezes--; changed = true;
    }
    var st = streak();
    if (activeDay(dayKey(0)) && st > 0 && st % 7 === 0 && state.freezeGrantedOn !== dayKey(0)) {
      state.freezes = Math.min(2, state.freezes + 1);
      state.freezeGrantedOn = dayKey(0); changed = true;
    }
    return changed;
  }
  function weekActiveCount() {
    var dow = (new Date().getDay() + 6) % 7; // Monday = 0
    var n = 0;
    for (var i = 0; i <= dow; i++) if (activeDay(dayKey(-i))) n++;
    return n;
  }
  function badges() {
    var doneCount = Object.keys(state.done).length, st = streak();
    return [
      { icon: "🗂️", label: t("badge_first"), earned: doneCount >= 1 },
      { icon: "🔥", label: t("badge_streak3"), earned: st >= 3 },
      { icon: "🌙", label: t("badge_streak7"), earned: st >= 7 },
      { icon: "🏆", scene: "leaderboard", label: t("badge_all"), earned: doneCount >= D.investigations.length },
      { icon: "⭐", label: t("badge_xp100"), earned: state.xp >= 100 },
      { icon: "🎯", scene: "quiz", label: t("badge_week"), earned: weekActiveCount() >= 5 }
    ];
  }
  function streakText() {
    var st = streak();
    return st > 0 ? fmt(t("streak_label"), null, null, st) : t("streak_start");
  }

  // ---------- Anonymous event measurement (optional table) ----------
  // Inserts into public.events (see supabase-events.sql). If that SQL
  // has not been run yet the insert fails silently and nothing breaks.
  // No personal data: event name, site language, short meta (e.g. file id).
  function track(name, meta) {
    try {
      if (!sb || navigator.doNotTrack === "1" || window.doNotTrack === "1") return;
      sb.from("events").insert({ name: name, lang: LANG, meta: meta || null })
        .then(function () {}, function () {});
    } catch (e) {}
  }

  // ---------- Save-progress prompt (after first XP as guest) ----------
  var saveBannerShown = false;
  function showSavePrompt() {
    if (user || state.saveDismissed || state.xp <= 0) return;
    var banner = $("#saveBanner");
    $("#saveBannerText").textContent = fmt(t("save_banner"), null, null, state.xp);
    banner.classList.remove("hidden");
    if (!saveBannerShown) { saveBannerShown = true; track("save_prompt_shown"); }
  }
  function hideSavePrompt() { $("#saveBanner").classList.add("hidden"); }

  function award(key, amount, reason) {
    if (state.awarded[key]) return false;
    reconcileFreeze(); // cover yesterday first if a freeze can save the streak
    state.awarded[key] = true; state.awardAmounts[key] = amount; state.xp += amount;
    state.days[dayKey(0)] = true;
    reconcileFreeze(); // grant a freeze if today completes a 7-day milestone
    save();
    if (sb && user) {
      sb.from("xp_transactions").insert({ user_id: user.id, amount: amount, reason: reason, source_key: key })
        .then(function () {}, function () {});
      sb.from("progress").upsert({ user_id: user.id, item_key: key, status: "completed", score: amount,
        completed_at: new Date().toISOString() }, { onConflict: "user_id,item_key" })
        .then(function () {}, function () {});
    } else {
      showSavePrompt();
    }
    return true;
  }
  function inferAmount(key) {
    if (state.awardAmounts[key]) return state.awardAmounts[key];
    if (key.indexOf("inv-") === 0) return 50;
    if (key.indexOf("daily-") === 0) return 20;
    if (key.indexOf("order-") === 0) return 30;
    if (key.indexOf("benefit-") === 0 || key.indexOf("wird-") === 0 || key.indexOf("adhkar-") === 0) return 5;
    if (key.indexOf("path-") === 0) return 10;
    if (key.indexOf("battle-") === 0) return 15;
    if (key.indexOf("chest-") === 0) return 25;
    if (key.indexOf("atlas-") === 0) return 5;
    if (key.indexOf("guest-") === 0) return 10;
    return 0; // legacy quiz/guess amounts unknown; never guess XP into an account
  }

  // ---------- Share / challenge a friend ----------
  function siteUrl(invId) {
    var base = (location.origin && location.origin.indexOf("http") === 0)
      ? location.origin + location.pathname
      : "https://athar-phi-lake.vercel.app/";
    return base + "#/investigations" + (invId ? "/" + invId : "");
  }
  function toast(text) {
    var el = $("#toast"); el.textContent = text; el.classList.remove("hidden");
    setTimeout(function () { el.classList.add("hidden"); }, 2600);
  }
  function shareText(inv) {
    return fmt(t("challenge_text"), null, null, inv.xp, inv.title) + " " + siteUrl(inv.id);
  }
  function copyShare(inv) {
    var text = shareText(inv);
    function done() { toast(t("copied")); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { window.prompt(t("copy_link"), text); });
    } else { window.prompt(t("copy_link"), text); }
    track("share_click", "copy:" + inv.id);
  }
  function systemShare(inv) {
    if (navigator.share) {
      navigator.share({ title: "أَثَر | ATHAR", text: shareText(inv), url: siteUrl(inv.id) })
        .then(function () {}, function () {});
    } else { copyShare(inv); return; }
    track("share_click", "system:" + inv.id);
  }
  // Investigation-complete poster on the shared luxury template,
  // shared straight to the phone share sheet (Instagram -> Story).
  function downloadCard(inv, correct, total) {
    shareLuxuryPoster({
      icon: "🔍", scene: "investigation",
      title: inv.title,
      subtitle: t("poster_inv_sub"),
      plaque: correct + " / " + total,
      lines: [level(state.xp).icon + " " + level(state.xp).name + "  ·  " + streakText()],
      xp: inv.xp,
      cta: t("card_challenge")
    }, "athar-" + inv.id + ".png", shareText(inv), "investigation");
  }

  // ---------- Static texts ----------
  function applyStatic() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === "en" ? "ltr" : "rtl";
    document.title = t("doc_title");
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", t("doc_desc"));
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.innerHTML = t(el.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph")));
    });
    $("#langBtn").textContent = t("lang_btn"); $("#langBtn").setAttribute("aria-label", LANG === "en" ? "العربية" : "English");
    $("#authClose").setAttribute("aria-label", t("close_label"));
    $("#authNote").textContent = t("auth_note");
    renderAuthBtn();
  }

  // ---------- Home stats ----------
  function renderHomeStats() {
    // Counts live inside the section tiles (no separate stats row).
    var set = function (id, txt) { var el = $(id); if (el) el.textContent = txt; };
    set("#tileInvCount", D.investigations.length + " " + t("stat_inv"));
    set("#tileGamesCount", "5 " + t("stat_games"));
    set("#tileLibCount", (D.books ? D.books.length : D.library.length) + " " + t("stat_lib"));
  }

  // ---------- Daily challenge (deterministic by date) ----------
  // Returns today's question index, -1 when every question is answered
  // (waiting for new ones), or -2 when today's locked question was
  // already answered (never shown again).
  function dailyIndex(day) {
    if (state.dailyQ && state.dailyQ.day === day &&
        state.dailyQ.idx >= 0 && state.dailyQ.idx < D.quiz.length) {
      return state.answeredQ[qId("quiz", state.dailyQ.idx)] ? -2 : state.dailyQ.idx;
    }
    var start = day % D.quiz.length, idx = -1;
    for (var k = 0; k < D.quiz.length; k++) {
      var cand = (start + k) % D.quiz.length;
      if (!state.answeredQ[qId("quiz", cand)]) { idx = cand; break; }
    }
    if (idx >= 0 && day <= Math.floor(Date.now() / 86400000)) {
      state.dailyQ = { day: day, idx: idx }; store.set(state);
    }
    return idx;
  }
  function dailyExhausted() { return freshCount("quiz", D.quiz.length) === 0; }
  function renderDaily() {
    var day = Math.floor(Date.now() / 86400000);
    var idx = dailyIndex(day);
    if (idx < 0) {
      // Answered today (or no new question): collapse to a tiny done
      // line until tomorrow so the homepage stays compact. The mission
      // counts and the streak is not penalised (today marked active).
      if (!state.days[dayKey(0)]) { state.days[dayKey(0)] = true; save(); }
      var doneCard = $("#dailyCard");
      doneCard.classList.add("daily-done");
      doneCard.innerHTML = '<p class="daily-done-line" role="status">' +
        esc(idx === -2 && !dailyExhausted() ? t("q_daily_done") : t("q_waiting_daily")) +
        "</p>";
      if (typeof renderRetention === "function") renderRetention();
      return;
    }
    $("#dailyCard").classList.remove("daily-done");
    var item = D.quiz[idx];
    var key = "daily-" + day;
    $("#dailyCard").innerHTML =
      arenaHero("⚡", t("daily_h"), t("arena_daily_sub"),
        arenaChip("⭐ " + t("daily_prize")) + arenaFlameChip(streak())) +
      '<div class="arena-question"><span class="arena-qmark">؟</span><h3>' + esc(item.q) + "</h3>" +
      arenaOptions(item.options) +
      '<div class="feedback arena-feedback hidden"></div><p class="source">' + t("source") + ": " + esc(item.source) +
      "</p></div>";
    $("#dailyCard").querySelectorAll(".option").forEach(function (btn) {
      btn.onclick = function () {
        var ok = +btn.dataset.i === item.answer;
        markAnswered(qId("quiz", idx));
        arenaReveal($("#dailyCard"), btn, item.answer, ok);
        var fb = $("#dailyCard .feedback"); fb.classList.remove("hidden");
        fb.classList.add(ok ? "good" : "bad");
        fb.textContent = ok ? (award(key, 20, t("r_daily")) ? t("daily_ok_award") : t("daily_ok_done"))
                            : t("daily_wrong");
        $("#dailyCard").querySelectorAll(".option").forEach(function (o) { o.disabled = true; });
        if (typeof renderRetention === "function") renderRetention();
        // Keep the result/feedback visible for a moment, then collapse
        // to the tiny done line for the rest of today.
        setTimeout(function () {
          if (Math.floor(Date.now() / 86400000) === day) renderDaily();
        }, 3000);
      };
    });
  }

  // ---------- Investigations ----------
  function renderInvGrid() {
    $("#invGrid").innerHTML = D.investigations.map(function (inv) {
      var done = state.done[inv.id] ? t("completed") : "";
      return '<div class="card inv-card"><span class="inv-ic" aria-hidden="true">🔍</span><div class="inv-meta"><h3>' +
        esc(inv.title) + '</h3><small>' + esc(inv.level) + " · ⏱ " + inv.minutes + " " + t("minutes") +
        " · ⭐ " + inv.xp + ' XP</small><p>' + esc(inv.intro) +
        '</p></div><button class="btn gold inv-open" data-inv="' + inv.id + '">' + t("open_file") + done + "</button></div>";
    }).join("");
    $("#invGrid").querySelectorAll("[data-inv]").forEach(function (b) {
      b.onclick = function () { navigate("investigations/" + b.dataset.inv); };
    });
  }

  var BOOKS = {
    salman: { url: "https://ko-fi.com/s/d85278d41f", label: "book_salman" },
    bilal: { url: "https://ko-fi.com/s/113f4e5ae4", label: "book_bilal" }
  };
  var playState = null; // {id, stage, correct} so language switch keeps your place
  function showInvGrid() {
    playState = null;
    $("#invPlay").innerHTML = "";
    $("#invGrid").classList.remove("hidden");
    $("#invBack").classList.add("hidden");
  }
  function playInvestigation(id, keep) {
    var inv = D.investigations.filter(function (x) { return x.id === id; })[0];
    if (!inv) { showInvGrid(); return; }
    if (!keep) track("inv_start", inv.id);
    var stage = keep && playState && playState.id === id ? playState.stage : 0;
    var correct = keep && playState && playState.id === id ? playState.correct : 0;
    // Answered stages never repeat: play only unanswered stages; if all
    // were answered, the file opens on its completed card.
    var queue = keep && playState && playState.id === id && playState.queue
      ? playState.queue
      : inv.stages.map(function (_, i) { return i; }).filter(function (i) {
          return !state.answeredQ["inv:" + id + ":" + i]; });
    playState = { id: id, stage: stage, correct: correct, queue: queue };
    $("#invGrid").classList.add("hidden");
    $("#invBack").classList.remove("hidden");
    var box = $("#invPlay");
    function render() {
      if (stage >= queue.length) {
        state.done[inv.id] = true;
        var got = award("inv-" + inv.id, inv.xp, t("r_inv") + inv.title);
        track("inv_complete", inv.id);
        var nextInv = D.investigations.filter(function (x) {
          return x.id !== inv.id && !state.done[x.id];
        })[0] || D.investigations.filter(function (x) { return x.id !== inv.id; })[0];
        var book = BOOKS[inv.id];
        box.innerHTML = '<div class="card win-card"><h3>' + t("file_closed") + esc(inv.title) + "</h3>" +
          '<p class="big-xp">' + (got ? "+" + inv.xp + " XP" : "🏅") + "</p><p>" +
          fmt(t("answered"), correct, queue.length) +
          (got ? fmt(t("got_xp"), null, null, inv.xp) : t("already_done")) + "</p>" +
          (queue.length === 0 ? waitingHtml() : "") +
          "<p>" + fmt(t("win_total"), null, null, state.xp) + " · " +
          fmt(t("win_title"), null, null, null, level(state.xp).name) + "</p>" +
          '<p><span class="badge">' + streakText() + "</span>" +
          badges().filter(function (b) { return b.earned; }).map(function (b) {
            return '<span class="badge">' + b.icon + " " + esc(b.label) + "</span>";
          }).join("") + "</p>" +
          '<div class="share-row">' +
          '<a class="btn gold" target="_blank" rel="noopener" id="shareWa" href="https://wa.me/?text=' +
            encodeURIComponent(shareText(inv)) + '">💬 ' + t("share_wa") + "</a>" +
          '<button class="btn" id="shareCopy" type="button">🔗 ' + t("copy_link") + "</button>" +
          '<button class="btn" id="shareSys" type="button">↗ ' + t("share_sys") + "</button>" +
          storyBtnHtml("shareCard") + "</div>" +
          (book ? '<div class="book-cta"><p>' + t("book_note") + '</p><a class="btn gold" target="_blank" ' +
            'rel="noopener" href="' + book.url + '">' + t(book.label) + "</a></div>" : "") +
          '<div class="win-actions">' +
          (nextInv ? '<button class="btn gold" id="nextFile" type="button">' + t("next_file") + " " +
            esc(nextInv.title) + "</button>" : "") +
          (user ? "" : '<button class="btn" id="winSave" type="button">' + t("save_progress_btn") + "</button>") +
          '<button class="btn ghost" id="winClose" type="button">' + t("close") + "</button></div></div>";
        save(); renderInvGrid(); $("#invGrid").classList.add("hidden");
        $("#shareWa").onclick = function () { track("share_click", "whatsapp:" + inv.id); };
        $("#shareCopy").onclick = function () { copyShare(inv); };
        $("#shareSys").onclick = function () { systemShare(inv); };
        $("#shareCard").onclick = function () { downloadCard(inv, correct, queue.length); };
        var nf = $("#nextFile");
        if (nf) nf.onclick = function () { navigate("investigations/" + nextInv.id); };
        var ws = $("#winSave");
        if (ws) ws.onclick = function () { openAuth("win"); };
        $("#winClose").onclick = function () { navigate("investigations"); };
        window.scrollTo(0, 0); return;
      }
      var s = inv.stages[queue[stage]];
      box.innerHTML = '<div class="card"><span class="badge">' + fmt(t("evidence"), queue[stage] + 1, inv.stages.length) +
        "</span><h3>" + esc(inv.title) + "</h3><p>" + esc(s.clue) + "</p><p><strong>" + esc(s.q) + '</strong></p>' +
        '<div class="options">' + s.options.map(function (o, i) {
          return '<button class="option" data-i="' + i + '">' + esc(o) + "</button>"; }).join("") + "</div>" +
        '<div class="feedback hidden"></div><p class="source">' + t("source") + ": " + esc(s.source) + "</p></div>";
      playState.stage = stage; playState.correct = correct;
      box.querySelectorAll(".option").forEach(function (btn) {
        btn.onclick = function () {
          var ok = +btn.dataset.i === s.answer;
          markAnswered("inv:" + id + ":" + queue[stage]);
          if (ok) correct++;
          btn.classList.add(ok ? "correct" : "wrong");
          box.querySelectorAll(".option")[s.answer].classList.add("correct");
          var fb = box.querySelector(".feedback"); fb.classList.remove("hidden");
          fb.innerHTML = (ok ? t("correct") : "❌ ") + esc(s.explain) +
            ' <button class="btn gold" id="nextStage">' + (stage + 1 === queue.length ? t("finish_inv") : t("next_evidence")) + "</button>";
          box.querySelectorAll(".option").forEach(function (o) { o.disabled = true; });
          $("#nextStage").onclick = function () { stage++; playState.stage = stage; playState.correct = correct; render(); window.scrollTo(0, 0); };
        };
      });
    }
    render();
  }

  // ---------- Games ----------
  var gameArea = $("#gameArea"), currentGame = "quiz";
  // Shared arena UI (quiz/order/guess/speed/daily): identity hero,
  // progress dots + bar, score/streak chips, lettered options and
  // animated answer reveal. Presentation only — logic/XP unchanged.
  function arenaChip(txt, cls) {
    return '<span class="arena-chip' + (cls ? " " + cls : "") + '">' + txt + "</span>";
  }
  function arenaFlameChip(n) {
    var hot = n >= 5 ? " blaze" : n >= 3 ? " hot" : n >= 1 ? " warm" : "";
    return '<span class="arena-chip arena-flame' + hot + '" title="' + esc(streakText()) + '">' +
      '<span class="arena-flame-ic" aria-hidden="true">🔥</span> ' +
      esc(fmt(t("arena_streak"), null, null, n)) + "</span>";
  }
  function arenaHero(icon, title, sub, chips) {
    return '<div class="arena-hero"><div class="arena-emblem" aria-hidden="true">' + icon + "</div>" +
      "<h3>" + esc(title) + "</h3>" + (sub ? "<p>" + esc(sub) + "</p>" : "") +
      (chips ? '<div class="arena-chips">' + chips + "</div>" : "") + "</div>";
  }
  function arenaHud(label, i, total, chips) {
    var dots = "";
    if (total <= 12) {
      dots = '<span class="arena-dots" aria-hidden="true">';
      for (var d = 0; d < total; d++) {
        dots += '<i class="' + (d < i ? "done" : d === i ? "now" : "") + '"></i>';
      }
      dots += "</span>";
    }
    var pct = total ? Math.round(i / total * 100) : 0;
    return '<div class="arena-hud">' + arenaChip(esc(label), "arena-progress-label") + dots +
      (chips || "") + '</div><div class="arena-progress" role="progressbar" aria-valuemin="0" ' +
      'aria-valuemax="' + total + '" aria-valuenow="' + i + '"><i style="width:' + pct + '%"></i></div>';
  }
  function arenaOptions(options, extraCls) {
    var letters = LANG === "ar" ? ["أ", "ب", "ج", "د", "هـ", "و"] : ["A", "B", "C", "D", "E", "F"];
    return '<div class="options arena-options">' + options.map(function (o, j) {
      return '<button class="option arena-option' + (extraCls ? " " + extraCls : "") + '" data-i="' + j + '">' +
        '<span class="arena-letter" aria-hidden="true">' + (letters[j] || (j + 1)) + "</span>" +
        '<span class="arena-opt-text">' + esc(o) + '</span><span class="arena-mark" aria-hidden="true"></span></button>';
    }).join("") + "</div>";
  }
  function arenaReveal(root, pickedBtn, answerIdx, ok) {
    var opts = root.querySelectorAll(".option");
    opts.forEach(function (o, j) {
      var mark = o.querySelector(".arena-mark");
      if (j === answerIdx) {
        o.classList.add("correct", "reveal-pop");
        if (mark) mark.textContent = "✓";
      } else if (o === pickedBtn) {
        o.classList.add("wrong", "reveal-shake");
        if (mark) mark.textContent = "✕";
      } else o.classList.add("dim");
    });
    if (pickedBtn) pickedBtn.classList.add("picked");
  }
  function arenaResult(icon, title, big, lines, actionsHtml) {
    var confetti = '<span class="arena-confetti" aria-hidden="true">';
    for (var c = 0; c < 18; c++) confetti += "<i></i>";
    confetti += "</span>";
    return '<div class="arena-victory">' + confetti +
      '<div class="arena-trophy" aria-hidden="true">' + icon + "</div><h3>" + esc(title) + "</h3>" +
      '<p class="arena-big">' + esc(big) + "</p>" +
      (lines || []).map(function (l) { return '<p class="arena-result-line">' + l + "</p>"; }).join("") +
      '<div class="arena-chips">' + arenaFlameChip(streak()) + "</div></div>" +
      (actionsHtml || "");
  }
  function quizGame() {
    stopSpeed();
    var queue = questionOrder("quiz", D.quiz.length).fresh;
    if (!queue.length) { gameArea.innerHTML = waitingHtml(); return; }
    var i = 0, score = 0, streakRun = 0;
    function render() {
      if (i >= queue.length) {
        var got = award("quiz-" + new Date().toDateString(), score * 10, t("r_quiz"));
        gameArea.innerHTML = arenaResult("🎯", t("quiz_end"), score + " / " + queue.length,
          [esc(fmt(t("your_score"), score, queue.length)) +
            (got ? " · +" + score * 10 + " XP" : esc(t("daily_award_taken")))],
          '<div class="share-row">' + storyBtnHtml("quizStory") +
          (dailyExhausted() ? "" : '<button class="btn gold" id="again">' + t("play_again") + "</button>") +
          "</div>" + (dailyExhausted() ? waitingHtml() : ""));
        var ag = $("#again"); if (ag) ag.onclick = quizGame;
        $("#quizStory").onclick = function () {
          shareLuxuryPoster({ icon: "🎯", title: t("poster_quiz"),
            subtitle: fmt(t("your_score"), score, queue.length),
            plaque: score + " / " + queue.length,
            lines: [level(state.xp).icon + " " + level(state.xp).name + "  ·  " + streakText()],
            xp: got ? score * 10 : 0, cta: t("poster_cta") },
            "athar-quiz.png", t("poster_quiz") + " " + score + "/" + queue.length, "quiz");
        };
        return;
      }
      var item = D.quiz[queue[i]];
      gameArea.innerHTML =
        arenaHero("🎯", t("tab_quiz"), t("arena_quiz_sub"), "") +
        arenaHud(fmt(t("question_of"), i + 1, queue.length), i, queue.length,
          arenaChip(esc(fmt(t("arena_score"), null, null, score))) + arenaFlameChip(streakRun)) +
        '<div class="arena-question"><span class="arena-qmark">؟</span><h3>' + esc(item.q) + "</h3>" +
        arenaOptions(item.options) +
        '<div class="feedback arena-feedback hidden"></div><p class="source">' + t("source") + ": " + esc(item.source) + "</p></div>";
      gameArea.querySelectorAll(".option").forEach(function (btn) {
        btn.onclick = function () {
          var ok = +btn.dataset.i === item.answer;
          if (ok) { score++; streakRun++; } else streakRun = 0;
          markAnswered(qId("quiz", queue[i]));
          arenaReveal(gameArea, btn, item.answer, ok);
          var fb = gameArea.querySelector(".feedback"); fb.classList.remove("hidden");
          fb.classList.add(ok ? "good" : "bad");
          fb.innerHTML = (ok ? t("quiz_correct") : t("quiz_wrong")) +
            ' <button class="btn gold" id="nextQ">' + t("next") + "</button>";
          gameArea.querySelectorAll(".option").forEach(function (o) { o.disabled = true; });
          $("#nextQ").onclick = function () { i++; render(); };
        };
      });
    }
    render();
  }
  function orderGame() {
    stopSpeed();
    var items = D.ordering.items.slice().sort(function () { return Math.random() - 0.5; });
    var attempts = 0, checked = null; // checked: array of booleans per slot after a check
    function render(msg) {
      var sortedYears = items.map(function (it) { return it.year; }).sort(function (a, b) { return a - b; });
      gameArea.innerHTML =
        arenaHero("🧭", t("tab_order"), t("arena_order_sub"),
          arenaChip(esc(fmt(t("arena_attempts"), null, null, attempts)))) +
        '<div class="arena-question"><h3>' + esc(D.ordering.title) + '</h3><div class="arena-timeline">' +
        items.map(function (it, i) {
          var slotCls = checked ? (checked[i] ? " order-right" : " order-wrong") : "";
          return '<div class="order-item arena-order-item' + slotCls + '">' +
            '<span class="arena-order-num" aria-hidden="true">' + (i + 1) + "</span>" +
            '<span class="arena-order-label">' + esc(it.label) + "</span>" +
            (checked ? '<span class="arena-mark" aria-hidden="true">' + (checked[i] ? "✓" : "✕") + "</span>" : "") +
            '<span class="moves">' +
            '<button data-m="-1" data-i="' + i + '" aria-label="' + t("move_up") + '"' + (i === 0 ? " disabled" : "") + '>↑</button>' +
            '<button data-m="1" data-i="' + i + '" aria-label="' + t("move_down") + '"' + (i === items.length - 1 ? " disabled" : "") + '>↓</button></span></div>';
        }).join("") + "</div>" + (msg || "") +
        '<button class="btn gold big arena-check" id="checkOrder">' + t("check_order") + "</button>" +
        '<p class="source">' + t("source") + ": " + esc(D.ordering.source) + "</p></div>";
      gameArea.querySelectorAll("[data-m]").forEach(function (b) {
        b.onclick = function () {
          var i = +b.dataset.i, j = i + (+b.dataset.m);
          if (j < 0 || j >= items.length) return;
          var tmp = items[i]; items[i] = items[j]; items[j] = tmp;
          checked = null; render();
        };
      });
      $("#checkOrder").onclick = function () {
        attempts++;
        var ok = items.every(function (it, i) { return i === 0 || items[i - 1].year < it.year; });
        checked = items.map(function (it, i) { return it.year === sortedYears[i]; });
        if (ok) {
          var got = award("order-" + new Date().toDateString(), 30, t("r_order"));
          gameArea.innerHTML = arenaResult("🧭", t("order_ok"), items.length + " / " + items.length,
            [esc(D.ordering.title) + (got ? " · +30 XP" : "") + " · " +
              esc(fmt(t("arena_attempts"), null, null, attempts))],
            '<div class="share-row">' + storyBtnHtml("orderStory") + "</div>");
          var os = $("#orderStory");
          if (os) os.onclick = function () {
            shareLuxuryPoster({ icon: "🧭", scene: "order", title: t("poster_order"),
              subtitle: D.ordering.title, plaque: items.length + " / " + items.length,
              lines: [level(state.xp).icon + " " + level(state.xp).name + "  ·  " + streakText()],
              xp: got ? 30 : 0, cta: t("poster_cta") },
              "athar-order.png", t("poster_order"), "order");
          };
        } else render('<div class="feedback arena-feedback bad">' + t("order_wrong") + "</div>");
      };
    }
    render();
  }
  function guessGame() {
    stopSpeed();
    var queue = questionOrder("guess", D.guess.length).fresh;
    if (!queue.length) { gameArea.innerHTML = waitingHtml(); return; }
    var i = 0, shown = 1, score = 0, streakRun = 0;
    function render() {
      if (i >= queue.length) {
        var got = award("guess-" + new Date().toDateString(), score * 10, t("r_guess"));
        gameArea.innerHTML = arenaResult("🕵️", t("guess_end"), score + " / " + queue.length,
          [esc(fmt(t("you_knew"), score, queue.length)) + (got ? " · +" + score * 10 + " XP" : "")],
          '<div class="share-row">' + storyBtnHtml("guessStory") +
          (freshCount("guess", D.guess.length) === 0 ? ""
            : '<button class="btn gold" id="again">' + t("play_again") + "</button>") +
          "</div>" + (freshCount("guess", D.guess.length) === 0 ? waitingHtml() : ""));
        var ag2 = $("#again"); if (ag2) ag2.onclick = guessGame;
        $("#guessStory").onclick = function () {
          shareLuxuryPoster({ icon: "🕵️", scene: "guess", title: t("poster_guess"),
            subtitle: fmt(t("you_knew"), score, queue.length),
            plaque: score + " / " + queue.length,
            lines: [level(state.xp).icon + " " + level(state.xp).name + "  ·  " + streakText()],
            xp: got ? score * 10 : 0, cta: t("poster_cta") },
            "athar-guess.png", t("poster_guess") + " " + score + "/" + queue.length, "guess");
        };
        return;
      }
      var item = D.guess[queue[i]];
      var clueCards = item.clues.map(function (c, ci) {
        if (ci < shown) {
          return '<div class="arena-clue"><span class="arena-clue-num">' +
            esc(fmt(t("arena_clue"), null, null, ci + 1)) + "</span><p>" + esc(c) + "</p></div>";
        }
        return '<div class="arena-clue locked" aria-hidden="true"><span class="arena-clue-num">' +
          esc(fmt(t("arena_clue"), null, null, ci + 1)) + '</span><p>🔒 • • •</p></div>';
      }).join("");
      gameArea.innerHTML =
        arenaHero("🕵️", t("tab_guess"), t("arena_guess_sub"), "") +
        arenaHud(fmt(t("person_of"), i + 1, queue.length), i, queue.length,
          arenaChip(esc(fmt(t("arena_score"), null, null, score))) + arenaFlameChip(streakRun)) +
        '<div class="arena-question"><span class="arena-qmark">؟</span><h3>' + t("who_am_i") + "</h3>" +
        '<div class="arena-clues">' + clueCards + "</div>" +
        (shown < item.clues.length ? '<button class="btn ghost arena-more" id="moreClue">🔎 ' + t("more_clue") + "</button>" : "") +
        arenaOptions(item.options) +
        '<div class="feedback arena-feedback hidden"></div><p class="source">' + t("source") + ": " + esc(item.source) + "</p></div>";
      var more = $("#moreClue"); if (more) more.onclick = function () { shown++; render(); };
      gameArea.querySelectorAll(".option").forEach(function (btn) {
        btn.onclick = function () {
          var ok = +btn.dataset.i === item.answer;
          if (ok) { score++; streakRun++; } else streakRun = 0;
          markAnswered(qId("guess", queue[i]));
          arenaReveal(gameArea, btn, item.answer, ok);
          var fb = gameArea.querySelector(".feedback"); fb.classList.remove("hidden");
          fb.classList.add(ok ? "good" : "bad");
          fb.innerHTML = (ok ? t("knew_it") : "❌") + ' <button class="btn gold" id="nextG">' + t("next") + "</button>";
          gameArea.querySelectorAll(".option").forEach(function (o) { o.disabled = true; });
          var mc = $("#moreClue"); if (mc) mc.disabled = true;
          $("#nextG").onclick = function () { i++; shown = 1; render(); };
        };
      });
    }
    render();
  }

  // ---------- 60-second challenge ----------
  var speedTimer = null;
  function stopSpeed() { if (speedTimer) { clearInterval(speedTimer); speedTimer = null; } }
  function speedGame() {
    stopSpeed();
    if (freshCount("speed", (D.speed || []).length) === 0) {
      gameArea.innerHTML = "<h3>" + t("speed_h") + "</h3>" + waitingHtml(); return;
    }
    gameArea.innerHTML =
      arenaHero("⏱️", t("speed_h"), t("speed_rules"),
        arenaChip("🏆 " + esc(state.speedBest > 0 ? fmt(t("speed_best"), null, null, state.speedBest) : t("speed_no_best"))) +
        arenaFlameChip(streak())) +
      '<button class="btn gold big arena-check ready-pulse" id="speedStart">' + t("speed_start") + "</button>";
    $("#speedStart").onclick = function () { track("speed_start"); runSpeed(); };
  }
  function runSpeed() {
    stopSpeed();
    var bank = (D.speed || []).slice();
    // Unanswered only per tier. Answered never repeat: when the fresh
    // pool runs out mid-run the run ends gracefully with the score.
    var exhausted = false;
    function tierQueue(d) {
      var fresh = [];
      bank.forEach(function (x, idx) {
        if (x.d !== d) return;
        if (!state.answeredQ[qId("speed", idx)]) fresh.push({ item: x, idx: idx });
      });
      return shuffleArr(fresh);
    }
    var queues = { 1: tierQueue(1), 2: tierQueue(2), 3: tierQueue(3) };
    var score = 0, total = 0, streak = 0, bestStreak = 0, missed = [], locked = false, ended = false;
    var endsAt = Date.now() + 60000;
    function nextItem() {
      var want = score < 5 ? 1 : (score < 12 ? 2 : 3);
      var order = [want, 1, 2, 3];
      for (var i = 0; i < order.length; i++) {
        var q = queues[order[i]];
        if (q.length) return q.shift();
      }
      exhausted = true;
      return null;
    }
    function timeLeft() { return Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)); }
    function hud() {
      var tl = timeLeft(), bar = $("#speedBar"), tm = $("#speedTime");
      if (bar) { bar.style.width = Math.min(100, tl / 60 * 100) + "%"; bar.classList.toggle("low", tl <= 10); }
      if (tm) { tm.textContent = "⏱️ " + fmt(t("speed_time"), null, null, tl); tm.classList.toggle("low", tl <= 10); }
      var sc = $("#speedScore"); if (sc) sc.textContent = "⭐ " + fmt(t("speed_score"), null, null, score);
      var st = $("#speedStreak");
      if (st) {
        st.innerHTML = '<span class="arena-flame-ic" aria-hidden="true">🔥</span> ' +
          esc(fmt(t("speed_streak"), null, null, streak));
        st.className = "arena-chip arena-flame" + (streak >= 5 ? " blaze" : streak >= 3 ? " hot" : streak >= 1 ? " warm" : "");
      }
    }
    function end() {
      if (ended) return; ended = true; stopSpeed();
      var isBest = score > state.speedBest;
      if (isBest) { state.speedBest = score; }
      var xp = Math.min(score, 20), got = xp > 0 && award("speed-" + dayKey(0), xp, t("r_speed"));
      if (!got) save(); // persist best even when XP already claimed / zero score
      track("speed_end", String(score));
      var share = fmt(t("speed_share_text"), null, null, score) + " " +
        ((location.origin && location.origin.indexOf("http") === 0) ? location.origin + location.pathname : "https://athar-phi-lake.vercel.app/") + "#/games/speed";
      gameArea.innerHTML = arenaResult("⏱️", t("speed_end"), String(score),
        [esc(fmt(t("speed_result"), total - missed.length, total, score)) +
          (got ? esc(fmt(t("speed_xp"), null, null, xp)) : (xp > 0 ? esc(t("speed_xp_taken")) : "")),
         "🔥 " + esc(fmt(t("speed_best_streak"), null, null, bestStreak)) + " · 🏆 " +
          esc(fmt(t("speed_best"), null, null, state.speedBest)) +
          (isBest && score > 0 ? " " + esc(t("speed_new_best")) : "")],
        '<div class="share-row">' + storyBtnHtml("speedStory") +
        '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(share) + '">' + t("share_wa") + "</a>" +
        '<button class="btn ghost" id="speedCopy">' + t("copy_link") + "</button>" +
        (exhausted ? "" : '<button class="btn gold" id="again">' + t("play_again") + "</button>") + "</div>" +
        (exhausted ? waitingHtml() : "") +
        "<h4>" + t("speed_review_h") + "</h4>" +
        (missed.length ? missed.map(function (m) {
          return '<div class="speed-review arena-review"><p><b>' + esc(m.q) + "</b></p><p>✓ " + t("speed_correct_answer") + " " +
            esc(m.options[m.answer]) + '</p><p class="source">' + t("source") + ": " + esc(m.source) + "</p></div>";
        }).join("") : "<p>" + t("speed_review_none") + "</p>"));
      var agS = $("#again"); if (agS) agS.onclick = speedGame;
      $("#speedStory").onclick = function () {
        shareLuxuryPoster({ icon: "⏱️", scene: "speed", title: t("poster_speed"),
          subtitle: fmt(t("speed_result"), total - missed.length, total, score),
          plaque: String(score),
          lines: [fmt(t("speed_best_streak"), null, null, bestStreak) + "  ·  " + streakText()],
          xp: got ? xp : 0, cta: t("poster_cta") },
          "athar-speed.png", share, "speed");
      };
      $("#speedCopy").onclick = function () {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(share).then(function () { toast(t("copied")); }, function () { window.prompt(t("copy_link"), share); });
        else window.prompt(t("copy_link"), share);
      };
    }
    function renderQ() {
      if (ended) return;
      if (timeLeft() <= 0) { end(); return; }
      var entry = nextItem();
      if (!entry) { end(); return; }
      var item = entry.item;
      locked = false;
      gameArea.innerHTML =
        '<div class="speed-hud arena-hud"><span class="arena-chip arena-timer" id="speedTime" role="timer" aria-live="polite"></span>' +
        '<span class="arena-chip" id="speedScore"></span><span class="arena-chip arena-flame" id="speedStreak"></span>' +
        '<span class="arena-chip arena-delta hidden" id="speedDelta" aria-hidden="true"></span></div>' +
        '<div class="speed-bar-wrap arena-timerbar" aria-hidden="true"><div class="speed-bar arena-timerfill" id="speedBar"></div></div>' +
        '<div class="arena-question"><span class="arena-qmark">؟</span><h3>' + esc(item.q) + "</h3>" +
        arenaOptions(item.options, "speed-option") + "</div>";
      hud();
      gameArea.querySelectorAll(".option").forEach(function (btn) {
        btn.onclick = function () {
          if (locked || ended) return; locked = true; total++;
          markAnswered(qId("speed", entry.idx));
          var ok = +btn.dataset.i === item.answer;
          arenaReveal(gameArea, btn, item.answer, ok);
          gameArea.querySelectorAll(".option").forEach(function (o) { o.disabled = true; });
          var delta = $("#speedDelta");
          if (delta) {
            delta.classList.remove("hidden");
            delta.textContent = ok ? "+3s" + ((streak + 1) % 5 === 0 ? " +2s 🔥" : "") : "−2s";
            delta.classList.toggle("good", ok); delta.classList.toggle("bad", !ok);
          }
          if (ok) {
            score++; streak++; if (streak > bestStreak) bestStreak = streak;
            endsAt += 3000 + (streak % 5 === 0 ? 2000 : 0);
          } else {
            streak = 0; missed.push(item); endsAt -= 2000;
            gameArea.classList.add("speed-flash");
            setTimeout(function () { gameArea.classList.remove("speed-flash"); }, 300);
          }
          hud();
          setTimeout(function () { if (!ended) renderQ(); }, ok ? 220 : 420);
        };
      });
    }
    renderQ();
    speedTimer = setInterval(function () { if (timeLeft() <= 0) end(); else hud(); }, 200);
  }
    // ---------- Friends battle: realtime team rooms (Supabase Realtime) ----------
  // Broadcast + presence only, no DB tables: the host is authoritative for
  // question order, deadlines and advancing; answers are broadcast and every
  // client keeps the same scoreboard. Works with the anon key when Realtime
  // is enabled on the project; subscribe failures show a retry state.
  var B = null; // battle session state, null when not in a room
  var battleSizeSel = 1, battleJoinCode = "";
  function battleUid() {
    return "p" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }
  function battleCodeGen() {
    var chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", s = "";
    for (var i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }
  function battleValidCode(c) { return /^[A-Z0-9]{6}$/.test(c || ""); }
  function battleUrl(code) {
    return siteUrl(null).replace("#/investigations", "#/games/battle/" + code);
  }
  function battleTeamName(team) { return team === 0 ? t("battle_team0") : t("battle_team1"); }
  function battleAvatarHtml(p) {
    if (p.id === B.me.id) return '<span class="battle-av me">' + avatarHtml("battle-av-img") + "</span>";
    var initial = esc(String(p.name || "?").trim().charAt(0) || "?");
    return '<span class="battle-av team-' + p.team + '" aria-hidden="true">' + initial + "</span>";
  }
  function battleCodeTiles(code) {
    return '<span class="battle-code-tiles" dir="ltr" aria-label="' + esc(code) + '">' +
      String(code).split("").map(function (c) { return "<i>" + esc(c) + "</i>"; }).join("") + "</span>";
  }
  function battleVsBar(totals) {
    var sum = totals[0] + totals[1];
    var pct = sum ? Math.round(100 * totals[0] / sum) : 50;
    return '<div class="battle-vsbar" aria-hidden="true"><i class="vs0" style="width:' + pct +
      '%"></i><i class="vs1" style="width:' + (100 - pct) + '%"></i>' +
      '<b class="battle-vs-badge">' + t("battle_vs") + "</b></div>";
  }
  function battlePlayerRow(p) {
    var answered = B.answered[B.q] && B.answered[B.q][p.id] != null;
    var chips = (p.host ? '<em class="battle-chip host">👑 ' + t("battle_host_chip") + "</em>" : "") +
      (p.id === B.me.id ? '<em class="battle-chip you">' + t("you") + "</em>" : "") +
      (answered && B.phase === "match" ? '<em class="battle-chip done">✓ ' + t("battle_answered_tick") + "</em>" : "");
    return '<div class="battle-player' + (p.left ? " left" : "") +
      (p.id === B.me.id ? " me" : "") + (answered && B.phase === "match" ? " answered" : "") + '">' +
      battleAvatarHtml(p) +
      '<span class="battle-pname">' + esc(battleDisplayName(p)) + chips + "</span>" +
      '<b class="battle-pscore">' + p.score + "</b></div>";
  }
  function battlePlayers() {
    if (!B) return [];
    return Object.keys(B.players).map(function (id) {
      var p = B.players[id];
      return { id: id, name: p.name, team: p.team, host: !!p.host, left: !!p.left,
               score: B.scores[id] || 0 };
    });
  }
  function battleDisplayName(p) {
    var dup = battlePlayers().filter(function (x) { return x.name === p.name; }).length > 1;
    return p.name + (dup ? " #" + p.id.slice(-4) : "");
  }
  function battleTeamTotals() {
    var totals = [0, 0];
    battlePlayers().forEach(function (p) {
      if (p.team === 0 || p.team === 1) totals[p.team] += p.score;
    });
    return totals;
  }
  function battleClearTimers() {
    if (!B) return;
    B.timers.forEach(function (id) { clearTimeout(id); clearInterval(id); });
    B.timers = [];
  }
  function battleLater(fn, ms) { if (B) B.timers.push(setTimeout(fn, ms)); }
  function stopBattle() {
    if (!B) return;
    battleClearTimers();
    try { if (B.channel) B.channel.unsubscribe(); } catch (e) {}
    try { if (sb && B.channel && sb.removeChannel) sb.removeChannel(B.channel); } catch (e) {}
    B = null;
  }
  function battleSend(type, payload) {
    if (!B || !B.channel) return;
    payload = payload || {}; payload.type = type; payload.from = B.me.id;
    try { B.channel.send({ type: "broadcast", event: "battle", payload: payload }); } catch (e) {}
  }
  function battleGame(codeArg) {
    stopSpeed();
    if (codeArg && battleValidCode(String(codeArg).toUpperCase())) {
      battleJoinCode = String(codeArg).toUpperCase();
    }
    if (B && B.phase !== "idle") { renderBattle(); return; }
    renderBattleHome();
  }
  function renderBattleHome() {
    var name = displayName || state.battleName || "";
    gameArea.innerHTML = '<div class="battle-shell">' +
      '<div class="battle-hero"><div class="battle-emblem" aria-hidden="true">⚔️</div>' +
      "<h3>" + t("battle_h") + "</h3><p>" + t("battle_intro") + "</p>" +
      '<div class="battle-hero-teams"><span class="team-0">' + t("battle_team0") + '</span>' +
      '<b>' + t("battle_vs") + '</b><span class="team-1">' + t("battle_team1") + "</span></div></div>" +
      '<label class="battle-field"><span>' + t("battle_name_label") + "</span>" +
      '<input id="battleName" class="battle-input" maxlength="20" value="' + esc(name) +
      '" placeholder="' + esc(t("battle_name_ph")) + '"></label>' +
      '<p class="battle-err hidden" id="battleErr" role="alert"></p>' +
      '<section class="battle-card"><h4>🏰 ' + t("battle_create_h") + "</h4>" +
      '<div class="battle-sizes" id="battleSizes" role="group">' + [1, 2, 3, 4].map(function (n) {
        return '<button class="battle-size' + (battleSizeSel === n ? " active" : "") +
          '" type="button" data-size="' + n + '" aria-pressed="' + (battleSizeSel === n) + '">' +
          n + "<small>" + t("battle_vs") + "</small>" + n + "</button>";
      }).join("") + "</div>" +
      '<button class="btn gold big battle-cta" id="battleCreate" type="button">' + t("battle_create_btn") + "</button></section>" +
      '<div class="battle-or" aria-hidden="true"><span>⚔️</span></div>' +
      '<section class="battle-card"><h4>🚪 ' + t("battle_join_h") + "</h4>" +
      '<label class="battle-field"><span>' + t("battle_code_label") + "</span>" +
      '<input id="battleCode" class="battle-input battle-code-input" maxlength="6" value="' +
      esc(battleJoinCode) + '" placeholder="ABC123" autocomplete="off" dir="ltr"></label>' +
      '<button class="btn big battle-cta" id="battleJoin" type="button">' + t("battle_join_btn") + "</button></section></div>";
    gameArea.querySelectorAll("[data-size]").forEach(function (b) {
      b.onclick = function () { battleSizeSel = +b.dataset.size; renderBattleHome(); };
    });
    function readName() {
      var v = ($("#battleName").value || "").trim().slice(0, 20);
      if (v.length < 2) {
        var err = $("#battleErr"); err.textContent = t("battle_name_err");
        err.classList.remove("hidden"); $("#battleName").focus(); return null;
      }
      state.battleName = v; store.set(state);
      return v;
    }
    $("#battleCreate").onclick = function () {
      var n = readName(); if (!n) return;
      joinBattleRoom(battleCodeGen(), n, true, battleSizeSel);
    };
    $("#battleJoin").onclick = function () {
      var n = readName(); if (!n) return;
      var code = ($("#battleCode").value || "").trim().toUpperCase();
      if (!battleValidCode(code)) {
        var err = $("#battleErr"); err.textContent = t("battle_code_err");
        err.classList.remove("hidden"); $("#battleCode").focus(); return;
      }
      joinBattleRoom(code, n, false, null);
    };
  }
  function joinBattleRoom(code, name, isHost, size) {
    stopBattle();
    if (!sb || !sb.channel) { renderBattleError(code, name, isHost, size); return; }
    B = { phase: "connecting", code: code, size: size, me: { id: battleUid(), name: name },
          isHost: isHost, myTeam: isHost ? 0 : null, players: {}, scores: {}, answered: {},
          indices: [], orders: [], q: 0, deadline: 0, myAnswer: null, snapshot: null,
          channel: null, timers: [], xpGot: null, hostLeft: false, spectator: false, countdown: 0,
          subscribed: false };
    B.players[B.me.id] = { name: name, team: B.myTeam, host: isHost, left: false };
    history.replaceState(null, "", "#/games/battle/" + code);
    renderBattle();
    var ch;
    try {
      ch = sb.channel("athar-battle-" + code, { config: {
        broadcast: { self: true }, presence: { key: B.me.id } } });
    } catch (e) { renderBattleError(code, name, isHost, size); return; }
    B.channel = ch;
    ch.on("broadcast", { event: "battle" }, function (msg) {
      if (B && B.channel === ch) battleOnMessage(msg.payload || {});
    });
    ch.on("presence", { event: "sync" }, function () {
      if (B && B.channel === ch) battlePresenceSync();
    });
    ch.on("presence", { event: "leave" }, function (ev) {
      if (B && B.channel === ch) battlePresenceLeave(ev);
    });
    var joinParams = { code: code, name: name, isHost: isHost, size: size };
    battleLater(function () {
      if (B && !B.subscribed) renderBattleError(joinParams.code, joinParams.name,
        joinParams.isHost, joinParams.size);
    }, 10000);
    ch.subscribe(function (status) {
      if (!B || B.channel !== ch) return;
      if (status === "SUBSCRIBED") {
        B.subscribed = true;
        ch.track({ id: B.me.id, name: name, team: B.myTeam, host: isHost, size: B.size });
        if (isHost) { B.phase = "lobby"; renderBattle(); }
        else battleSend("hello", { name: name });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        if (!B.subscribed) renderBattleError(joinParams.code, joinParams.name,
          joinParams.isHost, joinParams.size);
      }
    });
    track("battle_join", isHost ? "host" : "guest");
  }
  function renderBattleError(code, name, isHost, size) {
    stopBattle();
    gameArea.innerHTML = '<div class="battle-shell"><div class="battle-hero"><div class="battle-emblem" aria-hidden="true">⚔️</div><h3>' + t("battle_h") + "</h3><p>" + t("battle_conn_err") + "</p></div>" +
      '<button class="btn gold big" id="battleRetry" type="button">' + t("battle_retry") + "</button> " +
      '<button class="btn big" id="battleBack" type="button">' + t("battle_leave") + "</button></div>";
    $("#battleRetry").onclick = function () { joinBattleRoom(code, name, isHost, size); };
    $("#battleBack").onclick = function () { renderBattleHome(); };
  }
  function battlePresenceSync() {
    if (!B || !B.channel || !B.channel.presenceState) return;
    var stateMap = {};
    try { stateMap = B.channel.presenceState() || {}; } catch (e) { return; }
    var seen = {};
    Object.keys(stateMap).forEach(function (key) {
      (stateMap[key] || []).forEach(function (meta) {
        if (!meta || !meta.id) return;
        seen[meta.id] = true;
        var prev = B.players[meta.id] || {};
        B.players[meta.id] = {
          name: String(meta.name || prev.name || "?").slice(0, 20),
          team: prev.team != null ? prev.team : (meta.team != null ? meta.team : null),
          host: !!meta.host, left: false };
        if (meta.host && meta.size && !B.size) B.size = meta.size;
        if (meta.id === B.me.id && B.myTeam != null) B.players[meta.id].team = B.myTeam;
      });
    });
    Object.keys(B.players).forEach(function (id) {
      if (!seen[id] && id !== B.me.id) B.players[id].left = true;
    });
    if (B.phase === "lobby" || B.phase === "connecting") {
      if (B.phase === "connecting" && B.myTeam != null) B.phase = "lobby";
      renderBattle();
    }
  }
  function battlePresenceLeave(ev) {
    if (!B) return;
    var left = (ev && ev.leftPresences) || [];
    var hostGone = false;
    left.forEach(function (meta) {
      if (!meta || !meta.id) return;
      if (B.players[meta.id]) B.players[meta.id].left = true;
      if (meta.host && meta.id !== B.me.id) hostGone = true;
    });
    if (hostGone && !B.isHost) {
      B.hostLeft = true;
      if (B.phase === "match" || B.phase === "reveal") {
        battleClearTimers(); B.phase = "end"; renderBattle(); return;
      }
    }
    if (B.phase === "lobby") renderBattle();
  }
  function battleAssignTeam(playerId) {
    // Host-authoritative: fewer players wins, each team capped at room size.
    var counts = [0, 0];
    battlePlayers().forEach(function (p) {
      if (p.id !== playerId && !p.left && (p.team === 0 || p.team === 1)) counts[p.team]++;
    });
    var size = B.size || 1;
    if (counts[0] >= size && counts[1] >= size) return -1; // full: spectator
    if (counts[0] >= size) return 1;
    if (counts[1] >= size) return 0;
    return counts[0] <= counts[1] ? 0 : 1;
  }
  function battleOnMessage(m) {
    if (!B || !m.type) return;
    if (m.type === "hello" && B.isHost) {
      if (!B.players[m.from]) {
        B.players[m.from] = { name: String(m.name || "?").slice(0, 20), team: null,
                              host: false, left: false };
      }
      var team = (B.phase === "match" || B.phase === "reveal") ? -1 : battleAssignTeam(m.from);
      B.players[m.from].team = team;
      battleSend("assign", { id: m.from, team: team, size: B.size, phase: B.phase,
        scores: B.scores, q: B.q, indices: B.indices, orders: B.orders,
        deadline: B.deadline, snapshot: B.snapshot,
        roster: battlePlayers() });
      renderBattle();
    } else if (m.type === "assign") {
      if (m.size) B.size = m.size;
      (m.roster || []).forEach(function (p) {
        if (!B.players[p.id]) B.players[p.id] = { name: p.name, team: p.team,
          host: p.host, left: p.left };
        else if (B.players[p.id].team == null) B.players[p.id].team = p.team;
      });
      if (B.players[m.id]) B.players[m.id].team = m.team;
      if (m.id === B.me.id) {
        B.myTeam = m.team;
        B.spectator = m.team === -1;
        if (B.players[B.me.id]) B.players[B.me.id].team = m.team;
        if ((m.phase === "match" || m.phase === "reveal") && m.indices && m.indices.length) {
          B.indices = m.indices; B.orders = m.orders; B.q = m.q; B.deadline = m.deadline;
          B.scores = m.scores || {}; B.snapshot = m.snapshot;
          B.phase = m.phase === "reveal" ? "reveal" : "match";
          battleStartTick();
        } else if (B.phase === "connecting") B.phase = "lobby";
        try { B.channel.track({ id: B.me.id, name: B.me.name, team: B.myTeam,
          host: B.isHost, size: B.size }); } catch (e) {}
      }
      renderBattle();
    } else if (m.type === "switch" && B.isHost) {
      var p = B.players[m.from];
      if (!p || B.phase !== "lobby") return;
      var other = p.team === 0 ? 1 : 0;
      var countOther = battlePlayers().filter(function (x) {
        return x.id !== m.from && !x.left && x.team === other; }).length;
      if (countOther < (B.size || 1)) {
        p.team = other;
        battleSend("assign", { id: m.from, team: other, size: B.size, phase: B.phase,
          roster: battlePlayers() });
        renderBattle();
      }
    } else if (m.type === "countdown") {
      if (B.phase === "lobby" && !B.countdown) battleRunCountdown(false);
    } else if (m.type === "start") {
      B.countdown = 0;
      B.indices = m.indices; B.orders = m.orders; B.size = m.size || B.size;
      B.snapshot = m.snapshot; B.scores = {}; B.answered = {}; B.q = 0;
      B.deadline = m.deadline; B.myAnswer = null; B.xpGot = null; B.hostLeft = false;
      (m.snapshot || []).forEach(function (p) {
        B.players[p.id] = { name: p.name, team: p.team, host: p.host, left: false };
        if (p.id === B.me.id) { B.myTeam = p.team; B.spectator = false; }
      });
      if (!B.snapshot || !B.snapshot.some(function (p) { return p.id === B.me.id; })) {
        B.spectator = true;
      }
      B.phase = "match";
      battleStartTick(); battleScheduleHost();
      renderBattle();
    } else if (m.type === "answer") {
      battleApplyAnswer(m);
    } else if (m.type === "reveal") {
      if (B.phase === "match" && m.q === B.q) {
        B.phase = "reveal"; battleScheduleHost(); renderBattle();
      }
    } else if (m.type === "next") {
      B.q = m.q; B.deadline = m.deadline; B.myAnswer = null; B.phase = "match";
      battleStartTick(); battleScheduleHost(); renderBattle();
    } else if (m.type === "finish") {
      battleFinish();
    } else if (m.type === "reset") {
      battleClearTimers();
      B.phase = "lobby"; B.scores = {}; B.answered = {}; B.snapshot = null; B.countdown = 0;
      B.myAnswer = null; B.xpGot = null; B.hostLeft = false;
      if (B.spectator && B.myTeam === -1) {
        // A spectator may claim a freed slot in the new lobby via hello.
        battleSend("hello", { name: B.me.name });
      }
      renderBattle();
    }
  }
  function battleScheduleHost() {
    if (!B || !B.isHost) return;
    battleClearTimers();
    if (B.phase === "match") {
      battleLater(function () {
        if (B && B.phase === "match") battleSend("reveal", { q: B.q });
      }, Math.max(0, B.deadline - Date.now()));
    } else if (B.phase === "reveal") {
      battleLater(function () {
        if (!B || B.phase !== "reveal") return;
        if (B.q + 1 >= B.indices.length) battleSend("finish", {});
        else battleSend("next", { q: B.q + 1, deadline: Date.now() + 15000 });
      }, 3000);
    }
  }
  function battleStartTick() {
    if (!B) return;
    var tick = setInterval(function () {
      if (!B || (B.phase !== "match" && B.phase !== "reveal")) { clearInterval(tick); return; }
      var el = $("#battleTimer"), bar = $("#battleBar");
      var left = Math.max(0, B.deadline - Date.now());
      if (el) { el.textContent = fmt(t("battle_time"), null, null, Math.ceil(left / 1000));
        el.classList.toggle("low", left < 5000); }
      if (bar) {
        bar.style.width = Math.min(100, left / 150) + "%";
        bar.classList.toggle("low", left < 5000);
      }
      // Watchdog: host vanished without a presence event we caught.
      if (!B.isHost && B.phase === "match" && Date.now() > B.deadline + 6000) {
        clearInterval(tick);
        B.hostLeft = true; B.phase = "end"; renderBattle();
      }
    }, 200);
    B.timers.push(tick);
  }
  function battleApplyAnswer(m) {
    if (!B || m.q == null || !m.from) return;
    B.answered[m.q] = B.answered[m.q] || {};
    if (B.answered[m.q][m.from] != null) return; // once per player per question
    B.answered[m.q][m.from] = m.choice;
    var pts = Math.max(0, Math.min(150, +m.points || 0));
    B.scores[m.from] = (B.scores[m.from] || 0) + pts;
    if (B.phase === "match" || B.phase === "reveal") renderBattle();
  }
  function battleAnswer(choice) {
    if (!B || B.phase !== "match" || B.spectator || B.myAnswer != null) return;
    if (Date.now() > B.deadline) return;
    B.myAnswer = choice;
    markAnswered(qId("speed", B.indices[B.q]));
    var item = D.speed[B.indices[B.q]];
    var correctChoice = B.orders[B.q].indexOf(item.answer);
    var remaining = Math.max(0, B.deadline - Date.now());
    var points = choice === correctChoice ? 100 + Math.round(50 * remaining / 15000) : 0;
    var msg = { from: B.me.id, q: B.q, choice: choice, points: points };
    battleApplyAnswer(msg);
    battleSend("answer", msg);
    renderBattle();
  }
  function battleRunCountdown(isHostStart) {
    if (!B || B.countdown) return;
    B.countdown = 3; renderBattle();
    var iv = setInterval(function () {
      if (!B || B.phase !== "lobby") { clearInterval(iv); return; }
      B.countdown--;
      if (B.countdown <= 0) {
        clearInterval(iv); B.countdown = 0;
        if (isHostStart) battleStartMatch(); else renderBattle();
      } else renderBattle();
    }, 800);
    B.timers.push(iv);
  }
  function battleStartCountdown() {
    if (!B || !B.isHost || B.countdown) return;
    var counts = [0, 0];
    battlePlayers().forEach(function (p) {
      if (!p.left && (p.team === 0 || p.team === 1)) counts[p.team]++; });
    if (!counts[0] || !counts[1]) return;
    if (!freshCount("speed", D.speed.length)) { toast(t("q_waiting")); renderBattle(); return; }
    battleSend("countdown", {});
    battleRunCountdown(true);
  }
  function battleStartMatch() {
    if (!B || !B.isHost) return;
    var roster = battlePlayers().filter(function (p) {
      return !p.left && (p.team === 0 || p.team === 1); });
    var counts = [0, 0];
    roster.forEach(function (p) { counts[p.team]++; });
    if (!counts[0] || !counts[1]) return;
    // Host picks only questions the host has not answered (never
    // repeat). Fewer than 10 fresh = a shorter battle; zero = waiting.
    var indices = questionOrder("speed", D.speed.length).fresh.slice(0, 10);
    if (!indices.length) { toast(t("q_waiting")); renderBattle(); return; }
    var orders = indices.map(function (qi) {
      var o = D.speed[qi].options.map(function (_, k) { return k; });
      for (var a = o.length - 1; a > 0; a--) {
        var b = Math.floor(Math.random() * (a + 1));
        var t2 = o[a]; o[a] = o[b]; o[b] = t2;
      }
      return o;
    });
    battleSend("start", { indices: indices, orders: orders, size: B.size,
      snapshot: roster, deadline: Date.now() + 15000 });
    track("battle_start", B.size + "v" + B.size);
  }
  function battleFinish() {
    if (!B || B.phase === "end") return;
    battleClearTimers();
    B.phase = "end";
    var totals = battleTeamTotals();
    var winner = totals[0] === totals[1] ? -1 : (totals[0] > totals[1] ? 0 : 1);
    B.winner = winner;
    var played = B.snapshot && B.snapshot.some(function (p) { return p.id === B.me.id; });
    if (played && !B.spectator) {
      var total = 15 + (winner === B.myTeam ? 5 : 0);
      B.xpGot = award("battle-" + dayKey(0), total, t("r_battle")) ? total : 0;
    }
    track("battle_finish");
    renderBattle();
  }
  function battleScoreboard() {
    var totals = battleTeamTotals();
    var leader = totals[0] === totals[1] ? -1 : (totals[0] > totals[1] ? 0 : 1);
    var cards = [0, 1].map(function (team) {
      var members = battlePlayers().filter(function (p) { return p.team === team; })
        .sort(function (a, b) { return b.score - a.score; });
      var active = members.filter(function (p) { return !p.left; }).length;
      var slots = "";
      if (B.phase === "lobby" && B.size) {
        for (var i = members.length; i < B.size; i++)
          slots += '<div class="battle-player slot"><span class="battle-av empty" aria-hidden="true">?</span>' +
            '<span class="battle-pname muted">' + t("battle_empty_slot") + "</span></div>";
      }
      return '<section class="battle-team team-' + team +
        (leader === team && B.phase !== "lobby" ? " leading" : "") +
        (B.myTeam === team ? " mine" : "") + '">' +
        '<header><span class="battle-team-ic" aria-hidden="true">' + (team === 0 ? "🌙" : "🏺") + "</span>" +
        '<span class="battle-team-name">' + battleTeamName(team).replace(/^\S+\s/, "") +
        (B.myTeam === team ? '<em class="battle-chip you">' + t("battle_your_team") + "</em>" : "") +
        (leader === team && B.phase !== "lobby" ? '<em class="battle-chip lead">🔥 ' + t("battle_leading") + "</em>" : "") +
        '</span><b class="battle-total">' + totals[team] + "</b></header>" +
        (B.phase === "lobby" && B.size
          ? '<p class="battle-slots">' + fmt(t("battle_slots"), active, B.size) + "</p>" : "") +
        (members.length ? members.map(battlePlayerRow).join("") : "") + slots + "</section>";
    }).join("");
    return battleVsBar(totals) + '<div class="battle-board">' + cards + "</div>";
  }
  function renderBattle() {
    if (!B) { renderBattleHome(); return; }
    if (B.phase === "connecting") {
      gameArea.innerHTML = '<div class="battle-shell"><div class="battle-hero">' +
        '<div class="battle-emblem pulse" aria-hidden="true">⚔️</div><h3>' + t("battle_h") +
        '</h3><p class="battle-connecting">' + t("battle_connecting") +
        '<span class="battle-dots" aria-hidden="true"><i></i><i></i><i></i></span></p></div></div>';
      return;
    }
    if (B.phase === "lobby") {
      var counts = [0, 0];
      battlePlayers().forEach(function (p) {
        if (!p.left && (p.team === 0 || p.team === 1)) counts[p.team]++; });
      var invite = battleUrl(B.code);
      var inviteText = fmt(t("battle_invite_text"), null, null, B.code) + " " + invite;
      var canSwitch = !B.spectator && B.myTeam != null &&
        counts[B.myTeam === 0 ? 1 : 0] < (B.size || 1);
      var ready = counts[0] && counts[1];
      gameArea.innerHTML = '<div class="battle-shell">' +
        '<div class="battle-hero compact"><div class="battle-emblem" aria-hidden="true">⚔️</div>' +
        "<h3>" + t("battle_h") + ' <span class="battle-size-tag">' + (B.size || "?") + " " +
        t("battle_vs") + " " + (B.size || "?") + "</span></h3>" +
        '<p class="battle-room-label">' + t("battle_room_code") + "</p>" + battleCodeTiles(B.code) +
        '<p class="battle-invite-hint">' + t("battle_invite_hint") + "</p>" +
        '<div class="share-row"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=' +
          encodeURIComponent(inviteText) + '">💬 ' + t("share_wa") + "</a>" +
        '<button class="btn" id="battleCopyInvite" type="button">🔗 ' + t("copy_link") + "</button></div></div>" +
        (B.hostLeft && !B.isHost ? '<p class="battle-alert">' + t("battle_host_left_lobby") + "</p>" : "") +
        (B.spectator ? '<p class="battle-alert spectator">' + t("battle_spectator") + "</p>" : "") +
        battleScoreboard() +
        '<div class="battle-actions">' +
        (canSwitch ? '<button class="btn" id="battleSwitch" type="button">🔁 ' +
          t("battle_switch") + "</button>" : "") +
        (B.isHost
          ? (function () {
              var freshN = freshCount("speed", D.speed.length);
              if (!freshN) return waitingHtml();
              return '<button class="btn gold big battle-cta' + (ready ? " ready-pulse" : "") +
                '" id="battleStart" type="button"' + ((!ready || B.countdown) ? " disabled" : "") + ">" +
                t("battle_start_btn") + '</button><p class="battle-status' + (ready ? " ok" : "") + '">' +
                (!ready ? t("battle_waiting") : t("battle_ready")) + "</p>" +
                (freshN < 10 ? '<p class="muted">' + esc(fmt(t("q_battle_few"), null, null, freshN)) + "</p>" : "");
            })()
          : '<p class="battle-status waiting">' + t("battle_wait_host") +
            '<span class="battle-dots" aria-hidden="true"><i></i><i></i><i></i></span></p>') +
        '<button class="btn ghost" id="battleLeave" type="button">' + t("battle_leave") + "</button></div>" +
        (B.countdown ? '<div class="battle-countdown" role="alert" aria-live="assertive">' +
           '<span class="battle-count-label">' + (B.countdown === 1 ? t("battle_go") : t("battle_get_ready")) + "</span>" +
          '<b class="battle-count-num" key="' + B.countdown + '">' + B.countdown + "</b>" +
          '<span class="battle-count-teams">' + t("battle_team0") + " " + t("battle_vs") + " " +
          t("battle_team1") + "</span></div>" : "") +
        "</div>";
      $("#battleCopyInvite").onclick = function () { copyText(inviteText, "copy:battle-invite"); };
      var sw = $("#battleSwitch");
      if (sw) sw.onclick = function () {
        if (B.isHost) {
          var other = B.myTeam === 0 ? 1 : 0;
          B.myTeam = other;
          if (B.players[B.me.id]) B.players[B.me.id].team = other;
          battleSend("assign", { id: B.me.id, team: other, size: B.size,
            phase: B.phase, roster: battlePlayers() });
          renderBattle();
        } else battleSend("switch", {});
      };
      var st = $("#battleStart");
      if (st) st.onclick = battleStartCountdown;
      $("#battleLeave").onclick = function () {
        stopBattle(); history.replaceState(null, "", "#/games/battle"); renderBattleHome();
      };
      return;
    }
    if (B.phase === "match" || B.phase === "reveal") {
      var item = D.speed[B.indices[B.q]];
      var order = B.orders[B.q];
      var correctChoice = order.indexOf(item.answer);
      var left = Math.max(0, B.deadline - Date.now());
      var letters = LANG === "ar" ? ["أ", "ب", "ج", "د"] : ["A", "B", "C", "D"];
      var dots = B.indices.map(function (_, i) {
        return '<i class="' + (i < B.q ? "done" : i === B.q ? "now" : "") + '"></i>';
      }).join("");
      var mineRight = B.myAnswer != null && B.myAnswer === correctChoice;
      gameArea.innerHTML = '<div class="battle-shell battle-live">' +
        (B.spectator ? '<p class="battle-alert spectator">' + t("battle_spectator") + "</p>" : "") +
        '<div class="battle-hud"><span class="badge">' +
          fmt(t("question_of"), B.q + 1, B.indices.length) + "</span>" +
          '<span class="battle-qdots" aria-hidden="true">' + dots + "</span>" +
          '<span class="battle-timer' + (left < 5000 && B.phase === "match" ? " low" : "") +
          '" id="battleTimer">⏱ ' + fmt(t("battle_time"), null, null, Math.ceil(left / 1000)) + "</span></div>" +
        '<div class="battle-timerbar" aria-hidden="true"><div class="battle-timerfill' +
          (left < 5000 ? " low" : "") + '" id="battleBar" style="width:' +
          Math.min(100, left / 150) + '%"></div></div>' +
        battleScoreboard() +
        '<section class="battle-question"><span class="battle-qmark" aria-hidden="true">؟</span>' +
        "<h3>" + esc(item.q) + '</h3><div class="options battle-options">' +
        order.map(function (orig, pos) {
          var cls = "option battle-option";
          var mark = "";
          if (B.phase === "reveal") {
            if (pos === correctChoice) { cls += " correct reveal-pop"; mark = "✓"; }
            else if (B.myAnswer === pos) { cls += " wrong reveal-shake"; mark = "✕"; }
            else cls += " dim";
          } else if (B.myAnswer === pos) cls += " picked";
          var dis = (B.spectator || B.myAnswer != null || B.phase === "reveal") ? " disabled" : "";
          return '<button class="' + cls + '" data-i="' + pos + '"' + dis + ">" +
            '<span class="battle-letter" aria-hidden="true">' + letters[pos] + "</span>" +
            '<span class="battle-opt-text">' + esc(item.options[orig]) + "</span>" +
            (mark ? '<span class="battle-mark" aria-hidden="true">' + mark + "</span>" : "") +
            "</button>";
        }).join("") + "</div></section>" +
        (B.phase === "reveal"
          ? '<div class="battle-feedback ' + (B.spectator || B.myAnswer == null ? "" : mineRight ? "good" : "bad") + '">' +
            (!B.spectator && B.myAnswer != null
              ? "<strong>" + (mineRight ? t("battle_correct_pick") : t("battle_wrong_pick")) + "</strong>" : "") +
            "<p>" + t("speed_correct_answer") + " <b>" + esc(item.options[item.answer]) + "</b></p>" +
            '<p class="source">' + t("source") + ": " + esc(item.source) + "</p></div>"
          : (B.myAnswer != null ? '<p class="battle-status ok">✓ ' + t("battle_answered") + "</p>" : "")) +
        "</div>";
      gameArea.querySelectorAll(".option").forEach(function (btn) {
        btn.onclick = function () { battleAnswer(+btn.dataset.i); };
      });
      return;
    }
    if (B.phase === "end") {
      var totals2 = battleTeamTotals();
      var winner = B.winner != null ? B.winner
        : (totals2[0] === totals2[1] ? -1 : (totals2[0] > totals2[1] ? 0 : 1));
      var ranking = battlePlayers().filter(function (p) { return p.team === 0 || p.team === 1; })
        .sort(function (a, b) { return b.score - a.score; });
      var resultText = fmt(t("battle_share_text"), totals2[0], totals2[1]) + " " + battleUrl(B.code);
      var medals = ["🥇", "🥈", "🥉"];
      var confetti = winner === -1 ? "" : '<div class="battle-confetti" aria-hidden="true">' +
        Array.from({ length: 18 }, function (_, i) { return "<i></i>"; }).join("") + "</div>";
      gameArea.innerHTML = '<div class="battle-shell">' +
        '<div class="battle-victory winner-' + winner + '">' + confetti +
        '<div class="battle-trophy" aria-hidden="true">' + (winner === -1 ? "🤝" : "🏆") + "</div>" +
        "<h3>" + (B.hostLeft ? t("battle_host_left") :
          winner === -1 ? t("battle_tie") :
          fmt(t("battle_winner"), null, null, null, battleTeamName(winner))) + "</h3>" +
        '<p class="battle-final-label">' + t("battle_final") + "</p>" +
        '<div class="battle-final-score"><span class="team-0"><small>' + t("battle_team0") +
        "</small><b>" + totals2[0] + '</b></span><em>' + t("battle_vs") + '</em>' +
        '<span class="team-1"><small>' + t("battle_team1") + "</small><b>" + totals2[1] +
        "</b></span></div>" +
        (B.xpGot ? '<p><span class="badge battle-xp-badge">+' + B.xpGot + " XP ⭐</span></p>"
          : B.xpGot === 0 ? '<p class="muted">' + t("battle_xp_taken") + "</p>" : "") +
        "</div>" +
        battleScoreboard() +
        '<section class="battle-ranking"><h4>🏅 ' + t("battle_ranking") + "</h4>" +
        ranking.map(function (p, i) {
          return '<div class="battle-player rank' + (i === 0 ? " first" : "") +
            (p.id === B.me.id ? " me" : "") + '">' +
            '<span class="battle-rank">' + (medals[i] || (i + 1)) + "</span>" +
            battleAvatarHtml(p) +
            '<span class="battle-pname">' + esc(battleDisplayName(p)) +
            '<em class="battle-chip team-' + p.team + '">' + battleTeamName(p.team) + "</em></span>" +
            '<b class="battle-pscore">' + p.score + "</b></div>";
        }).join("") + "</section>" +
        '<div class="battle-actions">' +
        (B.spectator ? "" : storyBtnHtml("battleStory")) +
        '<div class="share-row"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=' +
          encodeURIComponent(resultText) + '">💬 ' + t("share_wa") + "</a>" +
        '<button class="btn" id="battleCopyResult" type="button">🔗 ' + t("copy_link") + "</button></div>" +
        (B.isHost && !B.hostLeft
          ? (freshCount("speed", D.speed.length) === 0 ? waitingHtml()
            : '<button class="btn gold big battle-cta" id="battleRematch" type="button">' +
              t("battle_rematch") + "</button>")
          : '<p class="battle-status waiting">' + t("battle_wait_host") + "</p>") +
        '<button class="btn ghost" id="battleLeave" type="button">' + t("battle_leave") + "</button></div></div>";
      $("#battleCopyResult").onclick = function () { copyText(resultText, "copy:battle-result"); };
      var bs = $("#battleStory");
      if (bs) bs.onclick = function () {
        var mine = ranking.filter(function (p) { return p.id === B.me.id; })[0];
        shareLuxuryPoster({ icon: "⚔️", scene: "battle", title: t("poster_battle"),
          subtitle: winner === -1 ? t("poster_battle_tie")
            : winner === B.myTeam ? t("poster_battle_win") : t("poster_battle_lose"),
          plaque: totals2[0] + " — " + totals2[1],
          lines: [(mine ? B.me.name + " · " + mine.score : battleTeamName(B.myTeam)) +
            "  ·  " + streakText()],
          xp: B.xpGot || 0, cta: t("poster_cta") },
          "athar-battle.png", resultText, "battle");
      };
      var rm = $("#battleRematch");
      if (rm) rm.onclick = function () { battleSend("reset", {}); };
      $("#battleLeave").onclick = function () {
        stopBattle(); history.replaceState(null, "", "#/games/battle"); renderBattleHome();
      };
    }
  }

  var games = { quiz: quizGame, order: orderGame, guess: guessGame, speed: speedGame, battle: battleGame };
  document.querySelectorAll(".tab").forEach(function (tab) {
    tab.onclick = function () {
      document.querySelectorAll(".tab").forEach(function (x) { x.classList.remove("active"); });
      tab.classList.add("active"); currentGame = tab.dataset.game;
      if (currentGame !== "battle") stopBattle();
      games[currentGame]();
    };
  });

  // ---------- Library: real books ----------
  var libQuery = "", libShelf = "all", libOpenId = null;
  var SHELVES = ["all", "hadith", "seerah", "history", "noor", "favs"];
  function shelfLabel(s) { return t("shelf_" + s); }
  function bookById(id) { return (D.books || []).filter(function (b) { return b.id === id; })[0]; }
  function favBtn(b) {
    var fav = !!state.bookFavs[b.id];
    return '<button class="btn ghost fav-btn" type="button" data-fav="' + b.id + '" aria-pressed="' + fav + '">' +
      (fav ? t("fav_remove") : t("fav_add")) + "</button>";
  }
  function progressSelect(b) {
    var cur = state.bookProgress[b.id] || "none";
    return '<label class="prog-label">' + t("prog_label") + ' <select class="prog-select" data-prog="' + b.id + '">' +
      ["none", "reading", "done"].map(function (v) {
        return '<option value="' + v + '"' + (cur === v ? " selected" : "") + ">" + t("prog_" + v) + "</option>";
      }).join("") + "</select></label>";
  }
  function bindBookActions(scope) {
    scope.querySelectorAll("[data-fav]").forEach(function (btn) {
      btn.onclick = function () {
        var id = btn.dataset.fav;
        if (state.bookFavs[id]) { delete state.bookFavs[id]; toast(t("fav_removed")); }
        else { state.bookFavs[id] = true; toast(t("fav_saved")); }
        save(); renderLibrary();
      };
    });
    scope.querySelectorAll("[data-prog]").forEach(function (sel) {
      sel.onchange = function () {
        state.bookProgress[sel.dataset.prog] = sel.value; save(); toast(t("prog_saved")); renderLibrary();
      };
    });
    scope.querySelectorAll("[data-book]").forEach(function (btn) {
      btn.onclick = function () { navigate("library/" + btn.dataset.book); };
    });
  }
  function renderBookDetail() {
    var box = $("#bookDetail"), b = libOpenId ? bookById(libOpenId) : null;
    if (!b) { box.innerHTML = ""; box.classList.add("hidden"); return; }
    box.classList.remove("hidden");
    box.innerHTML = '<div class="card book-detail"><button class="btn ghost" id="bookBack" type="button">' + t("book_back") + "</button>" +
      '<div class="book-head"><div class="book-cover shelf-' + b.shelf + '"><span>' + esc(b.title) + "</span><small>" + esc(b.author) + "</small></div>" +
      "<div><span class=\"badge\">" + esc(shelfLabel(b.shelf)) + '</span><span class="badge">' + esc(b.level) + '</span><span class="badge">' +
      (b.paid ? fmt(t("book_paid"), null, null, b.price || 5) : t("book_free_source")) + "</span><h3>" + esc(b.title) + "</h3><p class=\"muted\">" + esc(b.author) + "</p>" +
      progressSelect(b) + "</div></div>" +
      "<h4>" + t("book_why") + "</h4><p>" + esc(b.why) + "</p>" +
      "<h4>" + t("book_who") + "</h4><p>" + esc(b.who) + "</p>" +
      "<h4>" + t("book_plan") + "</h4><p>" + esc(b.plan) + "</p>" +
      "<h4>" + t("book_picks") + "</h4><p>" + esc(b.picks) + "</p>" +
      "<h4>" + t("book_question") + "</h4><p>" + esc(b.question) + "</p>" +
      '<div class="book-actions"><a class="btn gold" target="_blank" rel="noopener" href="' + esc(b.url) + '">' + t("book_read_source") + "</a>" +
      favBtn(b) + "</div></div>";
    $("#bookBack").onclick = function () { navigate("library"); };
    bindBookActions(box);
  }
  function renderLibrary() {
    var search = $("#libSearch");
    if (search) { search.placeholder = t("lib_search_ph"); if (search.value !== libQuery) search.value = libQuery; }
    $("#libShelves").innerHTML = SHELVES.map(function (s) {
      return '<button class="tab' + (libShelf === s ? " active" : "") + '" type="button" data-shelf="' + s + '">' + esc(shelfLabel(s)) + "</button>";
    }).join("");
    $("#libShelves").querySelectorAll("[data-shelf]").forEach(function (btn) {
      btn.onclick = function () { libShelf = btn.dataset.shelf; renderLibrary(); };
    });
    var q = libQuery.trim().toLowerCase();
    var list = (D.books || []).filter(function (b) {
      var shelfOk = libShelf === "all" || (libShelf === "favs" ? !!state.bookFavs[b.id] : b.shelf === libShelf);
      return shelfOk && (!q || b.search.indexOf(q) >= 0);
    });
    $("#libGrid").innerHTML = list.length ? list.map(function (b) {
      var prog = state.bookProgress[b.id];
      return '<div class="card book-card"><div class="book-cover shelf-' + b.shelf + '"><span>' + esc(b.title) + "</span><small>" + esc(b.author) + "</small></div>" +
        '<div class="book-meta"><span class="badge">' + esc(shelfLabel(b.shelf)) + '</span><span class="badge">' + esc(b.level) + "</span>" +
        (prog && prog !== "none" ? '<span class="badge">' + esc(t("prog_" + prog)) + "</span>" : "") +
        "<h3>" + esc(b.title) + '</h3><p class="muted">' + esc(b.author) + "</p><p>" + esc(b.why) + "</p>" +
        '<div class="book-actions"><button class="btn gold" type="button" data-book="' + b.id + '">' + t("book_details") + "</button>" + favBtn(b) + "</div></div></div>";
    }).join("") : '<div class="card"><p>' + t("lib_empty") + "</p></div>";
    bindBookActions($("#libGrid"));
    renderBookDetail();
    $("#articleGrid").innerHTML = D.library.map(function (a) {
      return '<div class="card lib-card"><span class="badge">' + esc(a.cat) + "</span><h3>" + esc(a.title) +
        '</h3><div class="lib-body"><p>' + esc(a.body) + '</p><p class="source">' + t("source") + ": " +
        esc(a.source) + '</p></div><button class="btn ghost lib-toggle" type="button">' + t("read_more") + "</button></div>";
    }).join("");
    $("#articleGrid").querySelectorAll(".lib-toggle").forEach(function (b) {
      b.onclick = function () {
        var card = b.closest(".lib-card"), open = card.classList.toggle("open");
        b.textContent = open ? t("read_less") : t("read_more");
      };
    });
  }
  var libSearchEl = $("#libSearch");
  if (libSearchEl) libSearchEl.addEventListener("input", function () { libQuery = libSearchEl.value; renderLibrary(); });

  // ---------- Benefit of the day + daily reading portion (wird) ----------
  function dayIndex() { return Math.floor(Date.now() / 86400000); }
  function todayBenefit() { return D.benefits[dayIndex() % D.benefits.length]; }
  function benefitShareText(b) {
    return t("benefit_share_text").replace("{t}", b.text).replace("{s}", b.source).replace("{a}", b.action) +
      " " + siteUrl(null).replace("#/investigations", "#/home");
  }
  // Luxury daily-word story poster: full text + source + action on a
  // parchment card under a lantern/book/mosque scene (no character).
  function shareDailyWordPoster(b, meta) {
    shareLuxuryPoster({ icon: "🏮", scene: "dailyword",
      title: t("poster_daily_word"), subtitle: t("poster_daily_word_sub"),
      word: { text: b.text, source: t("source") + ": " + b.source,
        actionLabel: t("benefit_action"), action: b.action },
      cta: t("poster_daily_word_cta") },
      "athar-daily-word.png", benefitShareText(b), meta || "daily-word");
  }
  function copyText(text, meta) {
    function done() { toast(t("copied")); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { window.prompt(t("copy_link"), text); });
    } else { window.prompt(t("copy_link"), text); }
    if (meta) track("share_click", meta);
  }
  function renderBenefit() {
    var box = $("#benefitCard"); if (!box || !D.benefits) return;
    var b = todayBenefit(), key = "benefit-" + dayKey(0), done = !!state.awarded[key];
    box.innerHTML = '<p class="benefit-text">«' + esc(b.text) + '»</p>' +
      '<p class="source">' + t("source") + ": " + esc(b.source) + "</p>" +
      '<details class="benefit-meaning"><summary>' + t("benefit_meaning") + "</summary><p>" + esc(b.meaning) + "</p></details>" +
      '<div class="feedback"><strong>' + t("benefit_action") + ":</strong> " + esc(b.action) + "</div>" +
      '<div class="share-row">' +
      (done ? '<span class="badge">' + t("benefit_done_already") + "</span>"
            : '<button class="btn gold" id="benefitDone" type="button">' + t("benefit_done_btn") + "</button>") +
      storyBtnHtml("benefitStory") +
      '<a class="btn" target="_blank" rel="noopener" id="benefitWa" href="https://wa.me/?text=' +
        encodeURIComponent(benefitShareText(b)) + '">💬 ' + t("share_wa") + "</a>" +
      '<button class="btn" id="benefitCopy" type="button">🔗 ' + t("copy_link") + "</button></div>";
    var bd = $("#benefitDone");
    if (bd) bd.onclick = function () {
      if (award(key, 5, t("r_benefit"))) toast(t("benefit_done"));
      track("benefit_done"); renderBenefit(); renderWird();
    };
    var bst = $("#benefitStory");
    if (bst) bst.onclick = function () { shareDailyWordPoster(b, "benefit"); };
    $("#benefitWa").onclick = function () { track("share_click", "whatsapp:benefit"); };
    $("#benefitCopy").onclick = function () { copyText(benefitShareText(b), "copy:benefit"); };
  }
  function wirdStreak() {
    var n = 0, i = state.wirdDays[dayKey(0)] ? 0 : -1;
    while (state.wirdDays[dayKey(i)]) { n++; i--; }
    return n;
  }
  function renderWird() {
    var box = $("#wirdCard"); if (!box || !D.books) return;
    var book = bookById(state.wirdBook) || D.books[0];
    var picks = book.picks.split(/[،,]/).map(function (x) { return x.trim(); }).filter(Boolean);
    var focus = picks.length ? picks[dayIndex() % picks.length] : book.picks;
    var key = "wird-" + dayKey(0), done = !!state.awarded[key], st = wirdStreak();
    box.innerHTML = "" +
      '<label class="prog-label">' + t("wird_pick") + ' <select class="prog-select" id="wirdSelect">' +
      D.books.map(function (b) {
        return '<option value="' + b.id + '"' + (b.id === book.id ? " selected" : "") + ">" + esc(b.title) + "</option>";
      }).join("") + "</select></label>" +
      "<p><strong>" + t("wird_today") + " «" + esc(book.title) + "»</strong> — " + esc(book.author) + "</p>" +
      '<div class="feedback"><strong>' + t("wird_focus") + "</strong> " + esc(focus) +
      "<br><strong>" + t("wird_plan") + "</strong> " + esc(book.plan) + "</div>" +
      '<p><span class="badge">' + (st > 0 ? fmt(t("wird_streak"), null, null, st) : t("wird_streak_start")) + "</span></p>" +
      '<div class="share-row">' +
      (done ? '<span class="badge">' + t("wird_done_already") + "</span>"
            : '<button class="btn gold" id="wirdDone" type="button">' + t("wird_read_btn") + "</button>") +
      '<button class="btn" id="wirdOpen" type="button">' + t("wird_open") + "</button></div>";
    $("#wirdSelect").onchange = function () {
      state.wirdBook = this.value; save(); renderWird();
    };
    var wd = $("#wirdDone");
    if (wd) wd.onclick = function () {
      state.wirdDays[dayKey(0)] = true;
      if (state.bookProgress[book.id] !== "done") state.bookProgress[book.id] = "reading";
      if (award(key, 5, t("r_wird"))) toast(t("wird_done"));
      track("wird_done", book.id); renderWird(); renderLibrary();
    };
    $("#wirdOpen").onclick = function () { navigate("library/" + book.id); };
  }

  // ---------- أذكار الصباح والمساء (Hisn al-Muslim, sourced) ----------
  // Well-known morning/evening remembrances. Arabic text as in Hisn
  // al-Muslim; English is a meaning translation. Source = book name only.
  var ADHKAR = [
    { id:"kursi", when:"both", count:1,
      ar:"اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
      en:"Allah — there is no god but He, the Ever-Living, the Sustainer. Neither drowsiness nor sleep overtakes Him. To Him belongs all in the heavens and earth. His Kursi extends over the heavens and earth, and preserving them does not tire Him. He is the Most High, the Most Great. (Ayat al-Kursi)",
      srcAr:"سورة البقرة 255 · حصن المسلم", srcEn:"Al-Baqarah 255 · Hisn al-Muslim" },
    { id:"muawwidhat", when:"both", count:3,
      ar:"قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ",
      en:"Surah al-Ikhlas, al-Falaq and an-Nas — recite all three; they suffice you against everything.",
      srcAr:"سنن أبي داود والترمذي · حصن المسلم", srcEn:"Abu Dawud & at-Tirmidhi · Hisn al-Muslim" },
    { id:"asbahna-mulk", when:"morning", count:1,
      ar:"أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ",
      en:"We have entered the morning and the whole kingdom belongs to Allah. I ask You for the good of this day and what follows it, and seek refuge from its evil, from laziness, and from punishment in the Fire and the grave.",
      srcAr:"صحيح مسلم · حصن المسلم", srcEn:"Sahih Muslim · Hisn al-Muslim" },
    { id:"amsayna-mulk", when:"evening", count:1,
      ar:"أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ",
      en:"We have entered the evening and the whole kingdom belongs to Allah. I ask You for the good of this night and what follows it, and seek refuge from its evil, from laziness, and from punishment in the Fire and the grave.",
      srcAr:"صحيح مسلم · حصن المسلم", srcEn:"Sahih Muslim · Hisn al-Muslim" },
    { id:"bika-asbahna", when:"morning", count:1,
      ar:"اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ",
      en:"O Allah, by You we enter the morning, by You we enter the evening, by You we live and by You we die, and to You is the resurrection.",
      srcAr:"سنن الترمذي · حصن المسلم", srcEn:"At-Tirmidhi · Hisn al-Muslim" },
    { id:"bika-amsayna", when:"evening", count:1,
      ar:"اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ",
      en:"O Allah, by You we enter the evening, by You we enter the morning, by You we live and by You we die, and to You is the final return.",
      srcAr:"سنن الترمذي · حصن المسلم", srcEn:"At-Tirmidhi · Hisn al-Muslim" },
    { id:"fitra-morning", when:"morning", count:1,
      ar:"أَصْبَحْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ ﷺ، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ",
      en:"We have entered the morning upon the fitrah of Islam, the word of sincerity, the religion of our Prophet Muhammad ﷺ, and the way of our father Ibrahim, who was upright and Muslim, not among the polytheists.",
      srcAr:"مسند أحمد · حصن المسلم", srcEn:"Musnad Ahmad · Hisn al-Muslim" },
    { id:"fitra-evening", when:"evening", count:1,
      ar:"أَمْسَيْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ ﷺ، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ",
      en:"We have entered the evening upon the fitrah of Islam, the word of sincerity, the religion of our Prophet Muhammad ﷺ, and the way of our father Ibrahim, who was upright and Muslim, not among the polytheists.",
      srcAr:"مسند أحمد · حصن المسلم", srcEn:"Musnad Ahmad · Hisn al-Muslim" },
    { id:"sayyid", when:"both", count:1,
      ar:"اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
      en:"O Allah, You are my Lord, none has the right to be worshipped but You. You created me and I am Your servant, holding to Your covenant as much as I can. I seek refuge from the evil of what I have done, I acknowledge Your favour upon me and my sin — so forgive me, for none forgives sins but You. (Sayyid al-Istighfar)",
      srcAr:"صحيح البخاري · حصن المسلم", srcEn:"Sahih al-Bukhari · Hisn al-Muslim" },
    { id:"ushhidu-morning", when:"morning", count:4,
      ar:"اللَّهُمَّ إِنِّي أَصْبَحْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ",
      en:"O Allah, this morning I call You, the bearers of Your Throne, Your angels and all Your creation to witness that You are Allah, none worthy of worship but You alone, and that Muhammad is Your servant and Messenger.",
      srcAr:"سنن أبي داود والترمذي · حصن المسلم", srcEn:"Abu Dawud & at-Tirmidhi · Hisn al-Muslim" },
    { id:"ushhidu-evening", when:"evening", count:4,
      ar:"اللَّهُمَّ إِنِّي أَمْسَيْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ",
      en:"O Allah, this evening I call You, the bearers of Your Throne, Your angels and all Your creation to witness that You are Allah, none worthy of worship but You alone, and that Muhammad is Your servant and Messenger.",
      srcAr:"سنن أبي داود والترمذي · حصن المسلم", srcEn:"Abu Dawud & at-Tirmidhi · Hisn al-Muslim" },
    { id:"raditu", when:"both", count:3,
      ar:"رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا",
      en:"I am pleased with Allah as my Lord, Islam as my religion, and Muhammad ﷺ as my Prophet.",
      srcAr:"سنن أبي داود والترمذي · حصن المسلم", srcEn:"Abu Dawud & at-Tirmidhi · Hisn al-Muslim" },
    { id:"bismillah", when:"both", count:3,
      ar:"بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ",
      en:"In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, All-Knowing.",
      srcAr:"سنن أبي داود والترمذي وابن ماجه · حصن المسلم", srcEn:"Abu Dawud, at-Tirmidhi & Ibn Majah · Hisn al-Muslim" },
    { id:"afini", when:"both", count:3,
      ar:"اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ. اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَهَ إِلَّا أَنْتَ",
      en:"O Allah, grant health to my body, my hearing and my sight — none worthy of worship but You. I seek refuge from disbelief, poverty and the punishment of the grave.",
      srcAr:"سنن أبي داود · حصن المسلم", srcEn:"Abu Dawud · Hisn al-Muslim" },
    { id:"hasbi", when:"both", count:7,
      ar:"حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ، وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ",
      en:"Allah is sufficient for me; none worthy of worship but He. In Him I put my trust, and He is Lord of the Mighty Throne.",
      srcAr:"سنن أبي داود · حصن المسلم", srcEn:"Abu Dawud · Hisn al-Muslim" },
    { id:"hammi", when:"both", count:1,
      ar:"اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ",
      en:"O Allah, I seek refuge in You from anxiety and sorrow, incapacity and laziness, miserliness and cowardice, the burden of debt and being overpowered by men.",
      srcAr:"صحيح البخاري · حصن المسلم", srcEn:"Sahih al-Bukhari · Hisn al-Muslim" },
    { id:"hayyu", when:"both", count:1,
      ar:"يَا حَيُّ يَا قَيُّومُ، بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ",
      en:"O Ever-Living, O Sustainer, by Your mercy I seek help: set right all my affairs and do not leave me to myself for the blink of an eye.",
      srcAr:"المستدرك للحاكم · حصن المسلم", srcEn:"Al-Hakim, al-Mustadrak · Hisn al-Muslim" },
    { id:"ilman", when:"morning", count:1,
      ar:"اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا",
      en:"O Allah, I ask You for beneficial knowledge, good provision, and accepted deeds.",
      srcAr:"سنن ابن ماجه · حصن المسلم", srcEn:"Ibn Majah · Hisn al-Muslim" },
    { id:"kalimat", when:"evening", count:3,
      ar:"أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
      en:"I seek refuge in the perfect words of Allah from the evil of what He has created.",
      srcAr:"صحيح مسلم · حصن المسلم", srcEn:"Sahih Muslim · Hisn al-Muslim" },
    { id:"tahlil", when:"both", count:10,
      ar:"لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
      en:"None worthy of worship but Allah alone, with no partner. To Him belongs the kingdom and all praise, and He is able to do all things.",
      srcAr:"متفق عليه · حصن المسلم", srcEn:"Agreed upon (Bukhari & Muslim) · Hisn al-Muslim" },
    { id:"subhan", when:"both", count:100,
      ar:"سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
      en:"Glory be to Allah and praise Him.",
      srcAr:"صحيح مسلم · حصن المسلم", srcEn:"Sahih Muslim · Hisn al-Muslim" }
  ];
  function adhkarSuggested() { var h = new Date().getHours(); return (h >= 3 && h < 15) ? "morning" : "evening"; }
  var adhkarPeriod = adhkarSuggested();
  function adhkarList(period) {
    return ADHKAR.filter(function (d) { return d.when === "both" || d.when === period; });
  }
  function adhkarState() {
    if (!state.adhkar || state.adhkar.day !== dayKey(0))
      state.adhkar = { day: dayKey(0), morning: {}, evening: {} };
    if (!state.adhkar.morning) state.adhkar.morning = {};
    if (!state.adhkar.evening) state.adhkar.evening = {};
    return state.adhkar;
  }
  function adhkarProgress(period) {
    var st = adhkarState()[period], done = 0, total = 0;
    adhkarList(period).forEach(function (d) {
      total += d.count; done += Math.min(st[d.id] || 0, d.count);
    });
    return { done: done, total: total, complete: total > 0 && done >= total };
  }
  function renderAdhkarHome() {
    var el = $("#adhkarHomeTile"); if (!el) return;
    var p = adhkarSuggested(), pr = adhkarProgress(p);
    var done = !!state.awarded["adhkar-" + p + "-" + dayKey(0)];
    el.innerHTML = '<span class="home-tile-ic">' + (p === "morning" ? "🌅" : "🌙") + "</span>" +
      '<span class="home-tile-text"><strong>' + t(p === "morning" ? "adhkar_home_morning" : "adhkar_home_evening") + "</strong>" +
      "<small>" + (done ? t("adhkar_home_done")
        : t("adhkar_home_sub") + " · " + fmt(t("adhkar_progress"), pr.done, pr.total)) + "</small></span>" +
      '<span class="badge">+5 XP</span>';
    el.href = "#/adhkar/" + p;
  }
  function renderAdhkar(period) {
    if (period === "morning" || period === "evening") adhkarPeriod = period;
    var box = $("#adhkarBox"); if (!box) return;
    var p = adhkarPeriod, st = adhkarState()[p], pr = adhkarProgress(p);
    var awarded = !!state.awarded["adhkar-" + p + "-" + dayKey(0)];
    var suggested = adhkarSuggested();
    function tab(per, icon) {
      return '<button class="tab' + (p === per ? " active" : "") + '" type="button" data-adhkar-tab="' + per + '">' +
        t(per === "morning" ? "adhkar_morning" : "adhkar_evening") +
        (suggested === per ? ' <span class="badge">' + t("adhkar_now") + "</span>" : "") + "</button>";
    }
    box.innerHTML =
      '<div class="tabs adhkar-tabs">' + tab("morning") + tab("evening") + "</div>" +
      '<div class="adhkar-progress"><div class="adhkar-bar"><i style="width:' +
        (pr.total ? Math.round(pr.done * 100 / pr.total) : 0) + '%"></i></div>' +
      "<span>" + fmt(t("adhkar_progress"), pr.done, pr.total) + "</span>" +
      '<button class="btn ghost adhkar-reset" type="button" id="adhkarReset">' + t("adhkar_reset") + "</button></div>" +
      (pr.complete ? '<div class="feedback adhkar-complete">' +
        t(awarded ? "adhkar_complete_already" : "adhkar_complete") +
        storyBtnHtml("adhkarStory") + "</div>" : "") +
      adhkarList(p).map(function (d) {
        var n = Math.min(st[d.id] || 0, d.count), fin = n >= d.count;
        return '<div class="card adhkar-card' + (fin ? " done" : "") + '">' +
          '<p class="adhkar-text" dir="rtl" lang="ar">' + esc(d.ar) + "</p>" +
          (LANG === "en" ? '<p class="adhkar-en">' + esc(d.en) + "</p>" : "") +
          '<p class="source">' + t("source") + ": " + esc(LANG === "en" ? d.srcEn : d.srcAr) + "</p>" +
          '<div class="adhkar-count-row"><button class="adhkar-count" type="button" data-adhkar-id="' + d.id + '"' +
          (fin ? " disabled" : "") + ' aria-label="' + t("adhkar_tap") + '">' +
          (fin ? "✅" : n + " / " + d.count) + "</button>" +
          "<span>" + (fin ? t("adhkar_done_card")
            : t("adhkar_tap") + " · " + fmt(t("adhkar_repeat"), null, null, d.count)) + "</span></div></div>";
      }).join("");
    box.querySelectorAll("[data-adhkar-tab]").forEach(function (b) {
      b.onclick = function () { navigate("adhkar/" + b.getAttribute("data-adhkar-tab")); };
    });
    var ast = $("#adhkarStory");
    if (ast) ast.onclick = function () {
      shareLuxuryPoster({ icon: p === "morning" ? "🌅" : "🌙", scene: "adhkar",
        title: t(p === "morning" ? "poster_adhkar_morning" : "poster_adhkar_evening"),
        subtitle: t("poster_adhkar_sub"), plaque: pr.done + " / " + pr.total,
        lines: [streakText()], xp: 5, cta: t("poster_cta")},
        "athar-adhkar.png", t("poster_adhkar_sub"), "adhkar");
    };
    var rs = $("#adhkarReset");
    if (rs) rs.onclick = function () {
      adhkarState()[p] = {}; save(); renderAdhkar(p); renderAdhkarHome();
    };
    box.querySelectorAll("[data-adhkar-id]").forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute("data-adhkar-id");
        var d = ADHKAR.filter(function (x) { return x.id === id; })[0];
        if (!d) return;
        var cur = adhkarState()[p];
        cur[id] = Math.min((cur[id] || 0) + 1, d.count);
        save();
        if (adhkarProgress(p).complete) {
          if (award("adhkar-" + p + "-" + dayKey(0), 5,
              t(p === "morning" ? "r_adhkar_morning" : "r_adhkar_evening"))) {
            toast(t("adhkar_complete")); track("adhkar_done", p);
          }
        }
        renderAdhkar(p); renderAdhkarHome();
      };
    });
    renderAdhkarHome();
  }


  // ---------- Daily retention: missions, chest, streak, tomorrow, reminder ----------
  var BENEFIT_THEMES = {
    ar: ["النية سرّ العمل", "حبّ الخير لأخيك", "الدين النصيحة", "الحلال والحرام والشبهات",
      "قل خيرًا أو اصمت", "ترك ما لا يعنيك", "القوة عند الغضب", "يسّروا ولا تعسّروا",
      "الطهور شطر الإيمان", "الدين يُسر", "طريق العلم إلى الجنة", "غريب أو عابر سبيل",
      "احفظ الله يحفظك", "خيركم من تعلّم القرآن", "أدومها وإن قلّ", "تبسّمك صدقة",
      "إماطة الأذى عن الطريق", "سبعة في ظلّ الله", "على دين خليله", "اتق الله حيثما كنت",
      "أحاسنكم أخلاقًا", "كونوا عباد الله إخوانًا", "المسلم أخو المسلم", "القرآن شفيع أصحابه",
      "كلمتان ثقيلتان في الميزان", "الاستغفار اليومي", "كنز من كنوز الجنة", "الرفق في الأمر كله",
      "الحياء شعبة من الإيمان", "خطواتك إلى المسجد"],
    en: ["Intention is the secret of deeds", "Loving good for your brother", "Religion is sincere advice",
      "The lawful, the unlawful and the doubtful", "Speak good or stay silent", "Leaving what does not concern you",
      "Strength in anger", "Make things easy", "Purity is half of faith", "Religion is ease",
      "The path of knowledge to Paradise", "A stranger or a traveller", "Guard Allah and He guards you",
      "The best who learn the Qur'an", "Most consistent, even if small", "Your smile is charity",
      "Removing harm from the road", "Seven in Allah's shade", "On the religion of his friend",
      "Fear Allah wherever you are", "The best in character", "Be brothers, O servants of Allah",
      "A Muslim is a Muslim's brother", "The Qur'an intercedes for its companions",
      "Two words heavy in the scale", "Daily seeking of forgiveness", "A treasure of Paradise",
      "Gentleness in all matters", "Modesty is a branch of faith", "Your steps to the mosque"]
  };
  var CHALLENGE_THEMES = {
    ar: ["غزوة بدر الكبرى", "أول من أسلم من الرجال", "أول سورة نزلت", "فكرة حفر الخندق", "سنوات مكة بعد البعثة"],
    en: ["The Battle of Badr", "The first man to embrace Islam", "The first surah revealed",
      "The idea of the trench", "The Makkah years after prophethood"]
  };
  var chestJustOpened = false, deferredInstall = null, retentionDay = dayKey(0);
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferredInstall = e; renderRetention();
  });
  function missionsToday() {
    var epochDay = Math.floor(Date.now() / 86400000); // daily challenge key basis
    return [
      { id: "benefit", label: t("mission_benefit"), done: !!state.awarded["benefit-" + dayKey(0)], target: "benefitSection" },
      { id: "wird", label: t("mission_wird"), done: !!state.awarded["wird-" + dayKey(0)], target: "wirdCard" },
      { id: "daily", label: t("mission_daily"),
        done: !!state.awarded["daily-" + epochDay] || dailyIndex(epochDay) < 0,
        target: "dailySection" },
      { id: "game", label: t("mission_game"),
        done: !!(state.awarded["speed-" + dayKey(0)] || state.awarded["battle-" + dayKey(0)]), target: null }
    ];
  }
  function chestShareText() {
    return fmt(t("chest_share_text"), null, null, streak()) + " " +
      siteUrl(null).replace("#/investigations", "#/home");
  }
  function atharLine(doneCount, chestOpened) {
    if (chestOpened) return t("athar_line_done");
    if (doneCount === 4) return t("athar_line_chest");
    if (streak() > 0 && !activeDay(dayKey(0))) return t("athar_line_risk");
    if (doneCount === 3) return t("athar_line_one");
    return t(dayIndex() % 2 ? "athar_line_2" : "athar_line_1");
  }
  function weekDotsHtml() {
    var names = LANG === "en" ? ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
                              : ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
    var out = "";
    for (var i = -6; i <= 0; i++) {
      var d = new Date(); d.setDate(d.getDate() + i);
      var key = dayKey(i), cls = "week-dot", mark = "·";
      if (state.days[key]) { cls += " done"; mark = "✓"; }
      else if (state.frozenDays[key]) { cls += " frozen"; mark = "🧊"; }
      else if (i < 0) { cls += " missed"; mark = "✕"; }
      if (i === 0) cls += " today";
      out += '<span class="' + cls + '" title="' + key + '"><b>' + mark + "</b><small>" +
        names[d.getDay()] + "</small></span>";
    }
    return '<div class="week-dots">' + out + "</div>";
  }
  function tomorrowTeaserHtml() {
    var bIdx = (dayIndex() + 1) % D.benefits.length;
    var theme = (BENEFIT_THEMES[LANG][bIdx]) || "";
    var qRaw = dailyIndex(Math.floor(Date.now() / 86400000) + 1);
    var qTheme = qRaw >= 0
      ? (CHALLENGE_THEMES[LANG][qRaw % CHALLENGE_THEMES[LANG].length] || "") : "";
    return '<div class="tomorrow-card"><h3>' + t("tomorrow_teaser_h") + "</h3>" +
      "<p>" + t("tomorrow_benefit") + ' <strong class="teaser-theme">«' + esc(theme) + "»</strong></p>" +
      (qTheme ? "<p>" + t("tomorrow_challenge") + ' <strong class="teaser-theme">«' + esc(qTheme) + "»</strong></p>" : "") +
      '<p><span class="badge">' + t("tomorrow_locked") + '</span> <span class="badge" id="tomorrowCountdown"></span></p></div>';
  }
  function updateCountdown() {
    var el = $("#tomorrowCountdown");
    if (el) {
      var now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0);
      var sec = Math.max(0, Math.floor((mid - now) / 1000));
      var hh = String(Math.floor(sec / 3600)).padStart(2, "0"),
          mm = String(Math.floor(sec % 3600 / 60)).padStart(2, "0"),
          ss = String(sec % 60).padStart(2, "0");
      el.textContent = fmt(t("tomorrow_countdown"), null, null, null, hh + ":" + mm + ":" + ss);
    }
    if (dayKey(0) !== retentionDay) { // crossed midnight while the page stayed open
      retentionDay = dayKey(0);
      if (currentPage === "home") { renderRetention(); renderBenefit(); renderWird(); renderDaily(); }
    }
  }
  setInterval(updateCountdown, 1000);
  function icsEscape(x) {
    return String(x).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  }
  function buildIcs(timeStr) {
    var parts = String(timeStr || "20:00").split(":");
    var hh = Math.min(23, Math.max(0, +parts[0] || 0)), mm = Math.min(59, Math.max(0, +parts[1] || 0));
    var start = new Date(); start.setHours(hh, mm, 0, 0);
    if (start <= new Date()) start.setDate(start.getDate() + 1); // first reminder is the next occurrence
    var end = new Date(start.getTime() + 15 * 60000);
    function local(d) {
      return d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0") +
        "T" + String(d.getHours()).padStart(2, "0") + String(d.getMinutes()).padStart(2, "0") + "00";
    }
    var url = siteUrl(null).replace("#/investigations", "#/home");
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ATHAR//Daily Reminder//AR", "BEGIN:VEVENT",
      "UID:athar-daily-missions@athar-phi-lake.vercel.app",
      "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z",
      "DTSTART:" + local(start), "DTEND:" + local(end), "RRULE:FREQ=DAILY",
      "SUMMARY:" + icsEscape(t("reminder_ics_title")),
      "DESCRIPTION:" + icsEscape(t("reminder_ics_desc") + url),
      "URL:" + url, "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY",
      "DESCRIPTION:" + icsEscape(t("reminder_ics_title")), "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  }
  function downloadIcs() {
    var blob = new Blob([buildIcs(state.reminderTime)], { type: "text/calendar;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "athar-daily-reminder.ics";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    toast(t("reminder_ics_done")); track("reminder_ics", state.reminderTime);
  }
  function isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true;
  }
  function reminderHtml() {
    var install = "";
    if (isStandalone()) install = '<p><span class="badge">' + t("install_done") + "</span></p>";
    else if (deferredInstall) install = '<button class="btn gold" id="installBtn" type="button">' + t("install_btn") + "</button>";
    else if (/iPhone|iPad|iPod/.test(navigator.userAgent || "")) install = "<p>" + t("install_ios") + "</p>";
    else install = "<p>" + t("install_generic") + "</p>";
    return '<div class="reminder-block"><h3>' + t("reminder_h") + "</h3>" +
      "<p>" + t("reminder_p") + "</p>" +
      '<label class="prog-label">' + t("reminder_time") +
      ' <input type="time" id="reminderTime" class="reminder-time" value="' + esc(state.reminderTime) + '"></label>' +
      '<div class="share-row"><button class="btn gold" id="pushBtn" type="button">' +
      (LANG === "en" ? "🔔 Enable daily notifications" : "🔔 فعّل إشعارات يومية") + "</button>" +
      '<button class="btn" id="icsBtn" type="button">' + t("reminder_ics_btn") +
      "</button></div>" + install + "</div>";
  }
  function renderRetention() {
    var box = $("#retentionCard"); if (!box || !D.benefits) return;
    if (reconcileFreeze()) store.set(state); // persist without save() recursion
    checkLevelUp();
    var missions = missionsToday();
    var doneCount = missions.filter(function (m) { return m.done; }).length;
    var chestKey = "chest-" + dayKey(0), chestOpened = !!state.awarded[chestKey];
    var st = streak(), week = weekActiveCount();
    var greet = (user && displayName)
      ? fmt(t("greet_name"), null, null, st, displayName)
      : t("greet_guest") + (st > 0 ? " " + fmt(t("streak_label"), null, null, st)
                                   : " " + t("greet_streak_none"));
    var chestHtml;
    if (chestOpened) {
      chestHtml = '<div class="chest opened' + (chestJustOpened ? " celebrate" : "") + '">' +
        '<div class="chest-emoji">🎁</div><h3>' + (chestJustOpened ? fmt(t("chest_opened"), null, null, state.awardAmounts[chestKey] || chestAmount()) : t("chest_opened_already")) + "</h3>" +
        (chestJustOpened ? '<div class="confetti" aria-hidden="true">' +
          "✨⭐🌙✨⭐🌙✨⭐".split("").map(function (c, i) {
            return '<span style="--i:' + i + '">' + c + "</span>"; }).join("") + "</div>" : "") +
        '<div class="share-row">' + storyBtnHtml("chestStory") +
        '<a class="btn" target="_blank" rel="noopener" id="chestWa" href="https://wa.me/?text=' +
        encodeURIComponent(chestShareText()) + '">💬 ' + t("share_wa") + "</a>" +
        '<button class="btn" id="chestCopy" type="button">🔗 ' + t("copy_link") + "</button></div></div>";
    } else if (doneCount === 4) {
      chestHtml = '<div class="chest ready"><div class="chest-emoji">🎁</div><h3>' + t("chest_ready") + "</h3>" +
        '<button class="btn gold big" id="chestOpen" type="button">' + fmt(t("chest_open_btn"), null, null, chestAmount()) + "</button></div>";
    } else {
      chestHtml = '<div class="chest locked"><div class="chest-emoji">🔒</div><h3>' + t("chest_locked") +
        "</h3><p>" + fmt(t("chest_locked_p"), null, null, chestAmount()) + "</p></div>";
    }
    var levelUpHtml = "";
    if (levelJustUp > 0) {
      var upName = t("levels")[levelJustUp - 1];
      var upText = fmt(t("level_up_share"), null, null, null, upName) + " " +
        siteUrl(null).replace("#/investigations", "#/home");
      levelUpHtml = '<div class="level-up celebrate"><div class="chest-emoji">' + LEVEL_ICONS[levelJustUp - 1] +
        "</div><h3>" + t("level_up_h") + "</h3><p><strong>" +
        fmt(t("level_up_p"), null, null, null, upName) + "</strong></p><p>" +
        esc(t("level_rewards")[levelJustUp - 1]) + "</p>" +
        '<div class="confetti" aria-hidden="true">' +
        "✨⭐🌙✨⭐🌙✨⭐".split("").map(function (c, i) {
          return '<span style="--i:' + i + '">' + c + "</span>"; }).join("") + "</div>" +
        '<div class="share-row">' + storyBtnHtml("levelStory") +
        '<a class="btn" target="_blank" rel="noopener" id="levelWa" href="https://wa.me/?text=' +
        encodeURIComponent(upText) + '">💬 ' + t("share_wa") + "</a>" +
        '<button class="btn" id="levelCopy" type="button">🔗 ' + t("copy_link") + "</button>" +
        '<button class="btn ghost" id="levelDismiss" type="button">' + t("close") + "</button></div></div>";
    }
    var lv = level(state.xp);
    var lvPct = lv.next ? Math.min(100, Math.round((state.xp - lv.floor) / (lv.next[0] - lv.floor) * 100)) : 100;
    box.innerHTML =
      '<div class="card missions-card">' + levelUpHtml +
      '<div class="missions-head"><div class="missions-head-text"><h3>' + t("missions_h") +
      ' <span class="missions-count">' + doneCount + "/4</span></h3>" +
      '<p class="missions-greet">' + esc(greet) + " · " + esc(atharLine(doneCount, chestOpened)) + "</p>" +
      '<p class="missions-level"><strong>' + lv.icon + " " + esc(lv.name) + "</strong> · " + state.xp + " XP" +
      (lv.next ? " · " + fmt(t("level_next"), null, null, lv.next[0] - state.xp, lv.next[1]) : "") + "</p>" +
      '<div class="progress-bar missions-bar"><i style="width:' + lvPct + '%"></i></div></div>' +
      '<div class="progress-ring" role="img" aria-label="' + fmt(t("missions_progress"), doneCount, 4) +
      '" style="--pct:' + (doneCount * 25) + '"><span>' + doneCount + "/4</span></div></div>" +
      '<div class="missions">' + missions.map(function (m) {
        return '<button type="button" class="mission' + (m.done ? " done" : "") + '" data-mission="' + m.id + '">' +
          "<span>" + esc(m.label) + '</span><span class="mission-state">' +
          (m.done ? t("mission_done") : t("mission_todo")) + "</span></button>";
      }).join("") + "</div>" + chestHtml + "</div>" +
      '<details class="card home-acc home-more"><summary><span>' + t("home_more_h") +
      '</span><span class="home-acc-chev" aria-hidden="true">▾</span></summary>' +
      '<div class="home-acc-body"><div class="streak-card"><h3>' + t("streak_h") + " " +
      fmt(t("streak_days"), null, null, st) + "</h3>" + weekDotsHtml() +
      "<p>" + (activeDay(dayKey(0)) ? t("streak_safe") : (st > 0 ? t("streak_risk") : t("greet_streak_none"))) + "</p>" +
      '<p><span class="badge">' + fmt(t("freeze_label"), null, null, state.freezes) + "</span></p>" +
      '<p class="muted">' + t("freeze_help") + "</p>" +
      "<h3>" + t("week_goal_h") + "</h3><p>" + t("week_goal_p") + " · <strong>" +
      fmt(t("week_goal_progress"), Math.min(week, 5), 5) + "</strong></p>" +
      '<div class="progress-bar"><i style="width:' + Math.min(100, week * 20) + '%"></i></div>' +
      (week >= 5 ? "<p><strong>" + t("week_goal_done") + "</strong></p>" : "") + "</div>" +
      tomorrowTeaserHtml() + reminderHtml() + "</div></details>";
    box.querySelectorAll("[data-mission]").forEach(function (btn) {
      btn.onclick = function () {
        var m = missions.filter(function (x) { return x.id === btn.dataset.mission; })[0];
        track("mission_tap", m.id);
        if (!m.target) { navigate("games/speed"); return; }
        var el = document.getElementById(m.target);
        var det = el && el.closest ? el.closest("details") : null;
        if (det) { det.open = true; el = det; }
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      };
    });
    var co = $("#chestOpen");
    if (co) co.onclick = function () {
      chestJustOpened = true;
      if (award(chestKey, chestAmount(), t("r_chest"))) { toast(fmt(t("chest_opened"), null, null, chestAmount())); track("chest_open"); }
      renderRetention();
    };
    var cst = $("#chestStory");
    if (cst) cst.onclick = function () {
      shareLuxuryPoster({ icon: "🎁", scene: "missions", title: t("poster_missions"),
        subtitle: t("poster_missions_sub"), plaque: "4 / 4",
        lines: [level(state.xp).icon + " " + level(state.xp).name + "  ·  " + streakText()],
        xp: state.awardAmounts[chestKey] || chestAmount(), cta: t("poster_cta") },
        "athar-missions.png", chestShareText(), "missions");
    };
    var cw = $("#chestWa"); if (cw) cw.onclick = function () { track("share_click", "whatsapp:chest"); };
    var cc = $("#chestCopy");
    if (cc) cc.onclick = function () { copyText(chestShareText(), "copy:chest"); };
    var lst = $("#levelStory");
    if (lst) lst.onclick = function () {
      shareLuxuryPoster({ icon: LEVEL_ICONS[levelJustUp - 1], scene: "level",
        title: upName, subtitle: t("poster_level_sub"),
        plaque: fmt(t("poster_my_xp"), null, null, state.xp),
        lines: [t("level_rewards")[levelJustUp - 1], streakText()],
        cta: t("poster_cta") },
        "athar-level.png", upText, "level");
    };
    var lw = $("#levelWa"); if (lw) lw.onclick = function () { track("share_click", "whatsapp:level"); };
    var lc = $("#levelCopy");
    if (lc) lc.onclick = function () {
      copyText(fmt(t("level_up_share"), null, null, null, t("levels")[levelJustUp - 1]) + " " +
        siteUrl(null).replace("#/investigations", "#/home"), "copy:level");
    };
    var ld = $("#levelDismiss");
    if (ld) ld.onclick = function () { levelJustUp = 0; renderRetention(); };
    var rt = $("#reminderTime");
    if (rt) rt.onchange = function () {
      if (/^\d{2}:\d{2}$/.test(rt.value)) { state.reminderTime = rt.value; store.set(state); }
    };
    var ib = $("#icsBtn"); if (ib) ib.onclick = downloadIcs;
    var pb = $("#pushBtn"); if (pb) pb.onclick = function () { enablePush(pb); };
    var ins = $("#installBtn");
    if (ins) ins.onclick = function () {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      deferredInstall.userChoice.then(function (r) {
        track("install_prompt", r && r.outcome); deferredInstall = null; renderRetention();
      });
    };
    updateCountdown();
  }

  // ---------- قرية أَثَر | Athar Village (#/village) ----------
  // Interactive Madinah-desert village: every follower who follows and
  // comments gets a house with their Instagram username. Search flies
  // the map straight to that house. Houses come from Supabase table
  // village_houses (see supabase-village.sql) via REST anon read;
  // claims go through the claim_house RPC. If the table/RPC is not
  // live yet (or offline), the page falls back to the founding house
  // plus claims saved on this device, so it never breaks.
  // District names are provisional: rename them in UI.village_districts
  // (ar/en) — ids below stay stable in the database.
  var VILLAGE = {
    center: { x: 1200, y: 860 },
    // Square grid neighbourhoods (2026-12-15): four square districts
    // in the quadrants, houses in tidy rows/columns (see housePos).
    districts: [
      { id: "ansar", x: 550, y: 500, tint: "rgba(198,139,69,0.16)", tint3d: 0xb45f26 },
      { id: "nakhil", x: 1850, y: 500, tint: "rgba(62,95,46,0.14)", tint3d: 0x556b2f },
      { id: "souq", x: 1850, y: 1220, tint: "rgba(180,101,63,0.15)", tint3d: 0x8f4520 },
      { id: "bir", x: 550, y: 1220, tint: "rgba(169,111,53,0.15)", tint3d: 0x8a4a1e }
    ],
    milestones: [100, 500, 1000, 5000],
    instagram: "https://www.instagram.com/nooralawwaleen",
    // Reserved centre (mosque/plaza/House of Noor/premium columns): grid
    // cells inside it are skipped by housePos, never assigned.
    premiumZone: { x: 1200, y: 860, rx: 660, ry: 580 }
  };
  // 10 premium empty plots in the village centre (Saidmuhsin's idea,
  // 2026-12-14): two straight columns of five flanking the plaza
  // east/west (square layout 2026-12-15), clear of the mosque
  // (north) and the House of Noor (south). Client-defined
  // only — NOT rows in village_houses, NOT claimable via claim_house4.
  // When one is sold later, activate by giving that house row
  // premium=true + style="premium" (future SQL column) and rendering
  // it with PREMIUM_HOUSE_STYLE instead of the normal house style;
  // the ghost preview below already draws that grander house.
  var PREMIUM_HOUSE_STYLE = {
    id: "premium", scale: 1.414, dome: true, tower: true, garden: true,
    courtyard: true, plotW: 260, plotH: 200,
    sign: "gold", wall: "#e3b45e", roof: "#8a5a12", domeColor: "#14524B",
    trim: "#C79A3B"
  };
  // House customization (owner approved demo 2026-12-15): free edits
  // owner-only via set_house_style RPC; paid tiers activate ONLY
  // manually by admin after confirmed payment (no fake auto-unlock).
  var HOUSE_KOFI_URL = "https://ko-fi.com/nooralawwaleen";
  // Ziina payment links per tier, owner provided 2026-12-15.
  var HOUSE_TIERS = [
    { tier: 1, price: 1, ar: "فخم", en: "Grand",
      ziina: "https://pay.ziina.com/AtharAlnoor/4YINL7ZmQ?source=app",
      arF: "قبة ذهبية + لافتة ذهبية + إضاءة ليلية + باب مزخرف",
      enF: "Golden dome + golden sign + night lighting + carved door" },
    { tier: 2, price: 2, ar: "أفخم", en: "Grander",
      ziina: "https://pay.ziina.com/AtharAlnoor/-HvaFdU3x?source=app",
      arF: "برج صغير + حديقة ملكية + نافورة + سور مزخرف",
      enF: "Small tower + royal garden + fountain + decorated wall" },
    { tier: 3, price: 3, ar: "ملكي", en: "Royal",
      ziina: "https://pay.ziina.com/AtharAlnoor/srBvVI3sV?source=app",
      arF: "قصر مصغر كامل + نجمة ذهبية + سجادة حمراء + إضاءة ملكية",
      enF: "Full mini-palace + golden star + red carpet + royal lighting" },
    { tier: 4, price: 5, ar: "أسطوري", en: "Legendary",
      ziina: "https://pay.ziina.com/AtharAlnoor/V8KdOH-hr?source=app",
      arF: "قبتان وبرجان + بوابة ذهبية + هالة نور + اسمك يضيء فوق البيت",
      enF: "Two domes & towers + golden gate + halo of light + glowing name" }
  ];
  function houseTierLabel(tier) {
    var t = HOUSE_TIERS.filter(function (x) { return x.tier === tier; })[0];
    return t ? (LANG === "en" ? t.en : t.ar) + " $" + t.price : "";
  }
  // Spacing pass 2026-12-15: premium house footprint is exactly 2x a
  // normal house by area (linear scale sqrt(2) ~= 1.414); each plot
  // is 260x200 map units for garden + spacious courtyard (حوش).
  // Straight columns at x=800/1600, rows 235 apart so plots never
  // touch, clear of founders, mosque, plaza and the House of Noor.
  var VILLAGE_PREMIUM_PLOTS = [
    [1600, 390], [1600, 625], [1600, 860], [1600, 1095], [1600, 1330],
    [800, 1330], [800, 1095], [800, 860], [800, 625], [800, 390]
  ].map(function (xy, i) {
    return { n: i + 1, x: xy[0], y: xy[1], premium: true,
      status: "reserved", style: PREMIUM_HOUSE_STYLE.id };
  });
  function premiumPlotLabel(plot) {
    return t("village_premium_name").replace("{n}", plot.n);
  }
  // Founding houses ready at launch: House of Noor (plot 0) + the 19 current
  // followers (plots 1-19, founding=true), read from Instagram
  // @nooralawwaleen on 2026-12-14. Same list is seeded in
  // supabase-village.sql; this copy is the offline/pre-SQL fallback.
  var VILLAGE_FOUNDERS = ["charlen_moore", "yahia.las.41", "alislamj", "salsa_bil_zer", "sami_dsi2025", "hamed_makahleh", "sjhmd849", "mw_pro30", "mo23_mmm_", "sxdr0ne", "adamkhattab_7", "mo7a_778", "bwn_smyl", "f3_za07", "h25.10a", "_ii7fai", "_maamouri_", "nina937969", "sayed._.03"];
  var VILLAGE_SEED = [{ username: "nooralawwaleen", display_name: null,
    district: "ansar", plot_index: 0, created_at: null, founding: true }].concat(
    VILLAGE_FOUNDERS.map(function (u, i) {
      var plot = i + 1;
      return { username: u, display_name: null, plot_index: plot,
        district: VILLAGE.districts[plot % 4].id, created_at: null, founding: true };
    }));
  // Country flags villagers can raise over their house.
  var VILLAGE_COUNTRIES = [
    ["SA","السعودية","Saudi Arabia","🇸🇦"],["AE","الإمارات","UAE","🇦🇪"],
    ["EG","مصر","Egypt","🇪🇬"],["JO","الأردن","Jordan","🇯🇴"],
    ["SY","سوريا","Syria","🇸🇾"],["IQ","العراق","Iraq","🇮🇶"],
    ["YE","اليمن","Yemen","🇾🇪"],["PS","فلسطين","Palestine","🇵🇸"],
    ["LB","لبنان","Lebanon","🇱🇧"],["KW","الكويت","Kuwait","🇰🇼"],
    ["QA","قطر","Qatar","🇶🇦"],["OM","عُمان","Oman","🇴🇲"],
    ["BH","البحرين","Bahrain","🇧🇭"],["MA","المغرب","Morocco","🇲🇦"],
    ["DZ","الجزائر","Algeria","🇩🇿"],["TN","تونس","Tunisia","🇹🇳"],
    ["LY","ليبيا","Libya","🇱🇾"],["SD","السودان","Sudan","🇸🇩"],
    ["TJ","طاجيكستان","Tajikistan","🇹🇯"],["TR","تركيا","Türkiye","🇹🇷"],
    ["PK","باكستان","Pakistan","🇵🇰"],["IN","الهند","India","🇮🇳"],
    ["ID","إندونيسيا","Indonesia","🇮🇩"],["MY","ماليزيا","Malaysia","🇲🇾"],
    ["GB","بريطانيا","United Kingdom","🇬🇧"],["US","أمريكا","United States","🇺🇸"],
    ["CA","كندا","Canada","🇨🇦"],["DE","ألمانيا","Germany","🇩🇪"],
    ["FR","فرنسا","France","🇫🇷"],["ES","إسبانيا","Spain","🇪🇸"],
    ["IT","إيطاليا","Italy","🇮🇹"],["NL","هولندا","Netherlands","🇳🇱"],
    ["SE","السويد","Sweden","🇸🇪"],["RU","روسيا","Russia","🇷🇺"],
    ["AU","أستراليا","Australia","🇦🇺"],["BR","البرازيل","Brazil","🇧🇷"]
  ].map(function (c) { return { code: c[0], ar: c[1], en: c[2], flag: c[3] }; });
  function countryByCode(code) {
    return VILLAGE_COUNTRIES.filter(function (c) { return c.code === code; })[0] || null;
  }
  function flagEmoji(code) { var c = countryByCode(code); return c ? c.flag : null; }
  function countryLabel(code) {
    var c = countryByCode(code); return c ? c.flag + " " + (LANG === "en" ? c.en : c.ar) : "";
  }
  function countryOptionsHtml(selectedCode) {
    return '<option value="">' + esc(t("village_country_none")) + "</option>" +
      VILLAGE_COUNTRIES.map(function (c) {
        return '<option value="' + c.code + '"' +
          (c.code === selectedCode ? " selected" : "") + ">" +
          esc(c.flag + " " + (LANG === "en" ? c.en : c.ar)) + "</option>";
      }).join("");
  }
  function localVillageFlags() {
    try {
      var v = JSON.parse(localStorage.getItem("athar-village-flags") || "{}");
      return v && typeof v === "object" ? v : {};
    } catch (e) { return {}; }
  }
  function saveLocalVillageFlag(username, code) {
    try {
      var flags = localVillageFlags();
      if (code) flags[username] = code; else delete flags[username];
      localStorage.setItem("athar-village-flags", JSON.stringify(flags));
    } catch (e) {}
  }

  // ---- House ownership: secret token on the owner's device ----
  // The token never leaves the device; only its SHA-256 hash is sent
  // to claim_house4 / set_house_flag2 (supabase-village-owner.sql
  // + supabase-village-code.sql secret-code gate).
  // myVillageHouse = {username, token} (primary); a map keeps legacy
  // tokens. One house per device/token: claim_house4 rejects a token
  // that already owns a house.
  function villageOwners() {
    try {
      var v = JSON.parse(localStorage.getItem("athar-village-owners") || "{}");
      return v && typeof v === "object" ? v : {};
    } catch (e) { return {}; }
  }
  function myVillageHouse() {
    try {
      var v = JSON.parse(localStorage.getItem("myVillageHouse") || "null");
      return v && v.username && v.token ? v : null;
    } catch (e) { return null; }
  }
  function ownerTokenFor(username) {
    var u = normUsername(username);
    var mine = myVillageHouse();
    if (mine && mine.username === u) return mine.token;
    return villageOwners()[u] || null;
  }
  // Account-linked house (supabase-village-account-house.sql): one
  // house per registered account, shown/edited on any signed-in
  // device even without this device's owner token. Loaded on sign-in
  // by loadAccountHouse(); null for guests / before the SQL runs.
  var accountHouse = null, accountHouseFor = null;
  function isMyHouse(username) {
    var u = normUsername(username);
    return accountHouse === u || !!ownerTokenFor(u);
  }
  function loadAccountHouse(u) {
    if (!sb || !u || accountHouseFor === u.id) return;
    accountHouseFor = u.id;
    sb.rpc("my_house_by_account").then(function (r) {
      if (!user || user.id !== u.id) return;
      var name = (!r.error && typeof r.data === "string")
        ? normUsername(r.data) : null;
      if (name && validUsername(name)) {
        accountHouse = name;
        renderProfile(); renderProfileVillage();
        if (villageLoaded) renderVillage();
        refreshSitePresence();
        return;
      }
      if (r.error) { accountHouseFor = null; return; } // SQL not run yet
      // No account house yet: if this device owns a house by token,
      // link it to the account (token proof required server-side),
      // so it follows the account to other devices.
      var mine = myVillageHouse();
      if (!mine) return;
      ownerHashFor(mine.username, false).then(function (own) {
        if (!own || !user || user.id !== u.id) return;
        return sb.rpc("link_house_to_my_account", {
          p_username: mine.username, p_token_hash: own.hash
        }).then(function (r2) {
          if (r2.error || r2.data !== true) return;
          if (!user || user.id !== u.id) return;
          accountHouse = mine.username;
          renderProfile(); renderProfileVillage();
          if (villageLoaded) renderVillage();
          refreshSitePresence();
        });
      }).catch(function () {});
    }, function () { accountHouseFor = null; });
  }
  function saveOwnerToken(username, token) {
    var u = normUsername(username);
    try {
      var owners = villageOwners(); owners[u] = token;
      localStorage.setItem("athar-village-owners", JSON.stringify(owners));
      localStorage.setItem("myVillageHouse",
        JSON.stringify({ username: u, token: token }));
    } catch (e) {}
  }
  function newOwnerToken() {
    var bytes = new Uint8Array(32);
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < 32; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.prototype.map.call(bytes, function (b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join("");
  }
  function sha256Hex(text) {
    if (typeof crypto !== "undefined" && crypto.subtle && crypto.subtle.digest &&
        typeof TextEncoder !== "undefined") {
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
        .then(function (buf) {
          return Array.prototype.map.call(new Uint8Array(buf), function (b) {
            return ("0" + b.toString(16)).slice(-2);
          }).join("");
        });
    }
    // Fallback only where WebCrypto is unavailable (non-secure context):
    // a stretched FNV hash in the same 64-hex shape the RPC expects.
    var out = "";
    for (var round = 0; round < 8; round++) {
      var h = 2166136261 ^ round;
      var str = text + "#" + round;
      for (var i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i); h = Math.imul(h, 16777619);
      }
      out += ("0000000" + (h >>> 0).toString(16)).slice(-8);
    }
    return Promise.resolve(out);
  }
  function ownerHashFor(username, createToken) {
    var token = ownerTokenFor(username);
    if (!token && createToken) token = newOwnerToken();
    if (!token) return Promise.resolve(null);
    return sha256Hex(token).then(function (hash) {
      return { token: token, hash: hash };
    });
  }
  // ---- Local reconcile: server is the source of truth for binding ----
  // If a binding moves server-side (admin unbind/transfer, e.g. بيت
  // النور @nooralawwaleen -> @sayed._.03 on 2026-12-16), this device
  // still caches the old {username, token} and would keep showing
  // the old house as «بيتي». Ask my_house_by_token (hash only, see
  // supabase-village-my-house.sql) which house each local token owns
  // NOW and rewrite the cache to match. All-or-nothing: if the RPC
  // is missing (404, SQL not run yet) or unreachable, the local
  // cache is kept untouched — never wipe a binding on a guess.
  // Resolves true only when the cached house actually changed.
  var villageReconcile = null; // in-flight / done promise (per load)
  function reconcileMyHouse() {
    if (villageReconcile) return villageReconcile;
    var mine = myVillageHouse(), owners = villageOwners();
    var tokens = [], seen = {};
    function addToken(tok) {
      if (tok && !seen[tok]) { seen[tok] = true; tokens.push(tok); }
    }
    if (mine) addToken(mine.token); // primary first
    Object.keys(owners).forEach(function (u) { addToken(owners[u]); });
    if (!tokens.length) {
      villageReconcile = Promise.resolve(false);
      return villageReconcile;
    }
    villageReconcile = Promise.all(tokens.map(function (tok) {
      return sha256Hex(tok).then(function (hash) {
        return villageRest("rpc/my_house_by_token", { method: "POST",
          body: JSON.stringify({ p_token_hash: hash }) });
      }).then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return r.json();
      }).then(function (v) {
        // Scalar text/null; tolerate a row shape just in case.
        var u = typeof v === "string" ? v
          : (Array.isArray(v) && v[0] ? v[0].username
          : (v && v.username) || null);
        u = u ? normUsername(u) : null;
        return { token: tok, username: validUsername(u || "") ? u : null };
      });
    })).then(function (answers) {
      var next = {}, primary = null;
      answers.forEach(function (a) {
        if (!a.username || next[a.username]) return;
        next[a.username] = a.token;
        if (!primary) primary = a; // primary token's answer wins
      });
      var before = mine ? mine.username : null;
      var after = primary ? primary.username : null;
      try {
        localStorage.setItem("athar-village-owners", JSON.stringify(next));
        if (primary) {
          localStorage.setItem("myVillageHouse", JSON.stringify(
            { username: primary.username, token: primary.token }));
        } else {
          localStorage.removeItem("myVillageHouse");
        }
      } catch (e) {}
      return before !== after;
    }, function () {
      villageReconcile = null; // retry on a later village load
      return false;
    });
    return villageReconcile;
  }
  var villageHouses = [], villageLoaded = false, villageLoading = null;
  var villageOffline = false, villageSelected = null, villageSelectedPremium = null, villageBound = false;
  var villageGuidePlace = null; // guide sheet id, re-rendered on language switch
  var villageCam = { x: 1200, y: 860, scale: 0.42 };
  var villageAnim = null, villageRaf = 0, villagePendingUser = null;
  var villageSearchState = null; // {kind:'found'|'notfound'|'invalid', u}
  var villageClaimState = null;  // {kind:'built'|'local'|'exists'|'invalid'|'err'|'busy', u}
  var villageCelebrate = false;
  var village3D = null, village3DFailed = false;
  // Day/night synced to the visitor's local time (auto default);
  // panel buttons pick day / sunset / night / auto, persisted per device.
  var villageDnMode = (function () {
    try {
      var m = localStorage.getItem("athar-village-daynight");
      return m === "day" || m === "sunset" || m === "night" ? m : "auto";
    } catch (e) { return "auto"; }
  })();
  var villageTouring = false, villageTourRaf = 0, villageTourStart = 0;
  // Clip-ready village (owner correction 2026-12-17): clips are shot
  // from inside the village itself. ?clip=1 hides all chrome (search
  // overlay stays; &search=0 hides it too), &house=<username> flies
  // to that house, &dn=day|sunset|night fixes the light,
  // &monument=1 opens the monument sheet. 🎬 button toggles it live.
  var villageClipParams = (function () {
    try {
      var q = new URLSearchParams(location.search);
      return { clip: q.get("clip") === "1", house: q.get("house"),
        dn: q.get("dn"), monument: q.get("monument") === "1",
        search: q.get("search") !== "0" };
    } catch (e) { return { clip: false, search: true }; }
  })();
  var villageClipMode = !!villageClipParams.clip;
  if (villageClipParams.dn === "day" || villageClipParams.dn === "sunset" ||
      villageClipParams.dn === "night") villageDnMode = villageClipParams.dn;
  function applyVillageClipMode() {
    document.body.classList.toggle("village-clip", villageClipMode);
    document.body.classList.toggle("village-clip-nosearch",
      villageClipMode && !villageClipParams.search);
    var exit = $("#villageClipExit");
    if (exit) {
      exit.classList.toggle("hidden", !villageClipMode);
      exit.setAttribute("aria-label", t("village_clip_exit"));
      exit.title = t("village_clip_exit");
    }
    var btn = $("#villageClipBtn");
    if (btn) {
      btn.setAttribute("aria-label", t("village_clip_label"));
      btn.title = t("village_clip_label");
      btn.setAttribute("aria-pressed", villageClipMode ? "true" : "false");
    }
    if (villageClipMode) {
      var w = $("#villageWelcome");
      if (w) w.classList.add("hidden");
      window.scrollTo(0, 0);
    }
    drawVillage(0);
  }
  var villageDn = null, villageDnStamp = "";
  function villageDayNight() {
    if (window.AtharVillage3D && window.AtharVillage3D.dayNightAt)
      return window.AtharVillage3D.dayNightAt(new Date(), villageDnMode);
    return { mode: villageDnMode, phase: "day", daylight: 1, night: 0,
      skyTop: "#c9a86a", skyMid: "#e8b96a", skyHorizon: "#f0b35e",
      fog: "#e8a856", starOpacity: 0, sunT: 0.5, moonT: 0.5,
      sunElevation: 1, moonElevation: 0 };
  }
  function refreshVillageDayNight(force) {
    var now = new Date();
    var stamp = villageDnMode + "|" + LANG + "|" +
      now.getFullYear() + "-" + now.getMonth() + "-" + now.getDate() +
      " " + now.getHours() + ":" + now.getMinutes();
    if (!force && stamp === villageDnStamp && villageDn) return villageDn;
    villageDnStamp = stamp;
    villageDn = villageDayNight();
    var dnIcons = { day: "☀️", sunset: "🌇", night: "🌙", auto: "🕐" };
    document.querySelectorAll("[data-dn-mode]").forEach(function (btn) {
      var mode = btn.dataset.dnMode;
      var lbl = mode === "sunset" ? t("village_dn_sunset_lbl")
        : t("village_dn_" + mode);
      btn.textContent = dnIcons[mode] + " " + lbl;
      btn.classList.toggle("on", mode === villageDnMode);
      btn.setAttribute("aria-pressed", mode === villageDnMode ? "true" : "false");
      btn.setAttribute("aria-label",
        fmt(t("village_dn_btn_label"), null, null, null, lbl));
    });
    var tourBtn = $("#villageTour");
    if (tourBtn) {
      tourBtn.textContent = villageTouring ? t("village_tour_stop") : t("village_tour");
      tourBtn.classList.toggle("on", villageTouring);
      tourBtn.setAttribute("aria-pressed", villageTouring ? "true" : "false");
    }
    var ind = $("#villageDayNightInd");
    if (ind) {
      var key = { dawn: "village_dn_dawn", day: "village_dn_daytime",
        sunset: "village_dn_sunset", night: "village_dn_nighttime" }[villageDn.phase];
      ind.textContent = t(key) + (villageDnMode === "auto" ? "" : t("village_dn_manual"));
      ind.dataset.phase = villageDn.phase;
    }
    var wrap = $("#villageMapWrap");
    if (wrap) wrap.dataset.phase = villageDn.phase;
    if (village3D && village3D.isReady() && village3D.setDayNight)
      village3D.setDayNight(villageDn);
    return villageDn;
  }
  // Re-check every 30s; applies only when the local minute changes.
  setInterval(function () {
    var before = villageDnStamp;
    refreshVillageDayNight(false);
    if (villageDnStamp !== before && currentPage === "village") drawVillage(0);
  }, 30000);
  // Cinematic tour: 3D camera loop in village3d.js; 2D fallback pans
  // the canvas map through the same idea. Dragging stops it.
  function setVillageTour(on) {
    on = !!on;
    if (village3D && village3D.isReady() && village3D.setTour) {
      village3D.setTour(on); // onTourChange syncs villageTouring + button
      if (villageTouring !== on) { villageTouring = on; refreshVillageDayNight(true); }
      return;
    }
    villageTouring = on;
    refreshVillageDayNight(true);
    if (villageTourRaf) { cancelAnimationFrame(villageTourRaf); villageTourRaf = 0; }
    if (!on) return;
    villageTourStart = performance.now();
    var keys = [[1200, 860, 0.075], [760, 640, 0.5], [1500, 1050, 0.9],
      [1200, 700, 0.22], [2600, -200, 0.14], [1200, 860, 0.075]];
    var step = function (now) {
      if (!villageTouring) { villageTourRaf = 0; return; }
      if (currentPage !== "village") {
        villageTouring = false; villageTourRaf = 0;
        refreshVillageDayNight(true); return;
      }
      var k = ((now - villageTourStart) % 46000) / 46000;
      var seg = Math.min(keys.length - 2, Math.floor(k * (keys.length - 1)));
      var local = k * (keys.length - 1) - seg;
      var e = local * local * (3 - 2 * local);
      var a = keys[seg], b = keys[seg + 1];
      villageCam.x = a[0] + (b[0] - a[0]) * e;
      villageCam.y = a[1] + (b[1] - a[1]) * e;
      villageCam.scale = a[2] + (b[2] - a[2]) * e;
      clampCam(); drawVillage(now);
      villageTourRaf = requestAnimationFrame(step);
    };
    villageTourRaf = requestAnimationFrame(step);
  }

  function normUsername(raw) {
    return String(raw == null ? "" : raw).trim().replace(/^@+/, "").toLowerCase();
  }
  function validUsername(u) { return /^[a-z0-9._]{1,30}$/.test(u); }
  function villageDistrict(id) {
    return VILLAGE.districts.filter(function (d) { return d.id === id; })[0] || VILLAGE.districts[0];
  }
  function districtLabel(id) { return t("village_districts")[id] || id; }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967295;
  }
  // Deterministic plot -> position: square grid neighbourhoods
  // (2026-12-15, replaces the circular golden spiral). Each district
  // fills tidy rows/columns in square rings around its centre
  // (215x200 map-unit cells, wide dirt streets between rows), so
  // plot_index + district alone fix where a house stands on every
  // device. Cells that would land on the reserved centre (mosque /
  // plaza / House of Noor), a premium plot or a milestone feature are
  // skipped in sequence — no house is lost or moved onto them, and
  // identities/names/flags/districts are untouched. The House of Noor's
  // founding house stays by the plaza.
  var VILLAGE_GRID = { dx: 215, dy: 200 }; // wider spacing, less crowded
  var villageGridCache = {};
  function villageCellReserved(x, y, district) {
    // each district stays in its quadrant (avenues at x=1200/y=860),
    // so growing districts can never collide with each other
    if (district) {
      var west = district.id === "ansar" || district.id === "bir";
      var north = district.id === "ansar" || district.id === "nakhil";
      if (west ? x > 900 : x < 1500) return true;
      if (north ? y > 780 : y < 920) return true;
    }
    if (x > 985 && x < 1415 && y > 500 && y < 1180) return true; // centre
    for (var i = 0; i < VILLAGE_PREMIUM_PLOTS.length; i++) {
      var pp = VILLAGE_PREMIUM_PLOTS[i];
      if (Math.abs(x - pp.x) < 205 && Math.abs(y - pp.y) < 165) return true;
    }
    if (Math.abs(x - 2100) < 135 && Math.abs(y - 920) < 115) return true; // grand market
    if (Math.abs(x - 330) < 135 && Math.abs(y - 1480) < 115) return true; // great well
    if (Math.abs(x - 2130) < 225 && Math.abs(y - 1440) < 135) return true; // oasis
    return false;
  }
  function villageGridPos(district, local) {
    var cache = villageGridCache[district.id];
    if (cache && local < cache.length) return cache[local];
    var out = [];
    function take(cx, cy) {
      var x = district.x + cx * VILLAGE_GRID.dx;
      var y = district.y + cy * VILLAGE_GRID.dy;
      if (!villageCellReserved(x, y, district)) out.push({ x: x, y: y });
    }
    take(0, 0);
    for (var r = 1; out.length <= local; r++) {
      var cx, cy;
      for (cx = -r; cx <= r; cx++) take(cx, -r);        // top row
      for (cy = -r + 1; cy <= r; cy++) take(r, cy);     // right column
      for (cx = r - 1; cx >= -r; cx--) take(cx, r);     // bottom row
      for (cy = r - 1; cy >= -r + 1; cy--) take(-r, cy); // left column
    }
    villageGridCache[district.id] = out;
    return out[local];
  }
  function housePos(house) {
    if (house.username === "nooralawwaleen") return { x: 1200, y: 1035 };
    var plot = Math.max(1, Number(house.plot_index) || 1);
    var d = villageDistrict(house.district || VILLAGE.districts[plot % 4].id);
    var local = Math.floor(plot / 4);
    var pos = villageGridPos(d, local);
    return { x: pos.x, y: pos.y };
  }
  function nextPlot() {
    return villageHouses.reduce(function (m, h) {
      return Math.max(m, Number(h.plot_index) || 0);
    }, 0) + 1;
  }
  function localVillageHouses() {
    try {
      var v = JSON.parse(localStorage.getItem("athar-village") || "{}");
      return Array.isArray(v.houses) ? v.houses : [];
    } catch (e) { return []; }
  }
  function saveLocalVillageHouse(house) {
    try {
      var list = localVillageHouses().filter(function (h) { return h.username !== house.username; });
      list.push(house);
      localStorage.setItem("athar-village", JSON.stringify({ houses: list }));
    } catch (e) {}
  }
  // authoritative=true once the server answered: its list wins and the
  // seed is not re-added (so a house removed in the Dashboard stays
  // removed). Offline / pre-SQL, the founding seed fills the village.
  function mergeVillageHouses(serverRows, authoritative) {
    var byName = {};
    (authoritative ? [] : VILLAGE_SEED).concat(localVillageHouses(), serverRows || [])
      .forEach(function (h) {
      if (!h || !validUsername(normUsername(h.username))) return;
      var key = normUsername(h.username), prev = byName[key];
      byName[key] = {
        username: key,
        display_name: h.display_name || (prev && prev.display_name) || null,
        district: h.district || VILLAGE.districts[(Number(h.plot_index) || 0) % 4].id,
        plot_index: Number(h.plot_index) || 0,
        created_at: h.created_at || (prev && prev.created_at) || null,
        founding: !!((prev && prev.founding) || h.founding),
        country_code: h.country_code || (prev && prev.country_code) ||
          (isMyHouse(key) ? localVillageFlags()[key] : null) || null,
        // Authoritative server row: its owner_bound wins outright, so
        // a house unbound/transferred server-side stops looking bound
        // here even if a stale local copy said otherwise.
        owner_bound: (authoritative && h.owner_bound != null)
          ? !!(h.owner_bound || isMyHouse(key))
          : !!(h.owner_bound || (prev && prev.owner_bound) ||
              isMyHouse(key)),
        style_tier: Math.max(0, Math.min(4,
          Number(h.style_tier != null ? h.style_tier
            : (prev && prev.style_tier)) || 0)),
        house_style: (h.house_style && typeof h.house_style === "object")
          ? h.house_style
          : ((prev && prev.house_style) || {}),
        reserved: !!(h.reserved || (prev && prev.reserved)),
        participation_days: h.participation_days != null
          ? Number(h.participation_days)
          : (prev ? prev.participation_days : null)
      };
    });
    villageHouses = Object.keys(byName).map(function (k) { return byName[k]; })
      .sort(function (a, b) { return a.plot_index - b.plot_index; });
    return villageHouses;
  }
  function villageRest(path, options) {
    if (!configured || typeof fetch !== "function") return Promise.reject(new Error("offline"));
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 7000) : null;
    var opts = options || {};
    opts.headers = Object.assign({ apikey: C.supabaseAnonKey,
      Authorization: "Bearer " + C.supabaseAnonKey,
      "Content-Type": "application/json" }, opts.headers || {});
    if (ctrl) opts.signal = ctrl.signal;
    return fetch(C.supabaseUrl + "/rest/v1/" + path, opts).then(function (r) {
      if (timer) clearTimeout(timer);
      return r;
    }, function (e) { if (timer) clearTimeout(timer); throw e; });
  }
  function fetchVillageHouses() {
    if (villageLoaded) return Promise.resolve(villageHouses);
    if (villageLoading) return villageLoading;
    var cols = "username,display_name,district,plot_index,created_at,founding";
    villageLoading = villageRest(
      "village_houses?select=" + cols + ",country_code,owner_bound,style_tier,house_style&order=plot_index.asc&limit=5000")
      .then(function (r) {
        if (r.ok) return r.json();
        return villageRest(
          "village_houses?select=" + cols + ",country_code,owner_bound&order=plot_index.asc&limit=5000")
          .then(function (r0) {
            if (r0.ok) return r0.json();
            throw new Error("style-cols-missing");
          }).catch(function () { return null; }).then(function (rows0) {
            if (rows0) return rows0;
        // owner SQL not run yet: retry with fewer columns.
        return villageRest(
          "village_houses?select=" + cols + ",country_code&order=plot_index.asc&limit=5000")
          .then(function (r2) {
            if (r2.ok) return r2.json();
            return villageRest(
              "village_houses?select=" + cols + "&order=plot_index.asc&limit=5000")
              .then(function (r3) {
                if (!r3.ok) throw new Error("http " + r3.status);
                return r3.json();
              });
          });
      });
          })
      .then(function (rows) {
        // Correct the cached binding against the server BEFORE the
        // merge reads isMyHouse(), so a transferred house shows as
        // mine (and the old one stops) on this very load.
        return reconcileMyHouse().then(function () { return rows; });
      })
      .then(function (rows) {
        // Reserved plots (next census) merge as tent houses when the
        // alasima SQL is live; absent table/RPC = no reserved rows.
        return villageRest("village_reservations?select=username,country_code,plot_index,status,created_at&status=eq.reserved&order=plot_index.asc&limit=5000")
          .then(function (rr) { return rr.ok ? rr.json() : []; })
          .catch(function () { return []; })
          .then(function (res) {
            var reservedRows = (Array.isArray(res) ? res : []).map(function (r) {
              return { username: r.username, district: VILLAGE.districts[(Number(r.plot_index) || 0) % 4].id,
                plot_index: r.plot_index, country_code: r.country_code,
                created_at: r.created_at, reserved: true };
            });
            return (Array.isArray(rows) ? rows : []).concat(reservedRows);
          });
      })
      .then(function (rows) {
        villageOffline = false; villageLoaded = true; villageLoading = null;
        mergeVillageHouses(Array.isArray(rows) ? rows : [], true);
        autoBindLocalClaim();
        renderVillage();
        return villageHouses;
      }, function () {
        // Table not created yet / offline: founding house + local claims.
        villageOffline = true; villageLoaded = true; villageLoading = null;
        mergeVillageHouses([]);
        renderVillage();
        return villageHouses;
      });
    return villageLoading;
  }
  function findHouse(username) {
    var u = normUsername(username);
    return villageHouses.filter(function (h) { return h.username === u; })[0] || null;
  }
  // «من الأوائل» First Hundred badge (2026-12-15): the first 100
  // houses by plot order (plots 0-99; House of Noor + founders included,
  // founders keep ⭐ من المؤسسين too). Plot-based so the badge is
  // never lost or reassigned when houses are added/removed — a
  // retired plot stays retired (claim uses max(plot)+1).
  var VILLAGE_FIRST100 = 100;
  function isFirst100(house) {
    if (!house) return false;
    var h = (house.plot_index == null && house.username)
      ? findHouse(house.username) : house;
    return !!h && h.plot_index != null &&
      Number(h.plot_index) < VILLAGE_FIRST100;
  }
  function first100BadgeHtml(house) {
    return isFirst100(house)
      ? '<span class="badge village-first100">' +
        esc(t("village_first100")) + "</span>" : "";
  }
  // Honest remaining spots: next claim takes max(plot)+1, so spots
  // left = 100 - (maxPlot+1), floored at 0 (badge closed at 100).
  function first100SpotsLeft() {
    var maxPlot = villageHouses.reduce(function (m, h) {
      return Math.max(m, Number(h.plot_index) || 0);
    }, -1);
    return Math.max(0, VILLAGE_FIRST100 - (maxPlot + 1));
  }
  function renderFirst100Line() {
    var el = $("#villageFirst100"); if (!el) return;
    var left = first100SpotsLeft();
    el.textContent = left > 0
      ? fmt(t("village_first100_left"), null, null, left)
      : t("village_first100_closed");
    el.classList.toggle("closed", left <= 0);
  }
  // ----- Alasima lessons, ATHAR way (owner order 2026-12-17) -----
  // Full-screen city feel, search-to-house, 5-step house ladder,
  // collective monument, friend majlis, simplified reservation.
  // Honesty rules: levels/days/names only from real data; backend
  // pieces (supabase-village-alasima.sql) degrade gracefully until
  // applied — local state is labelled as local, never shown as public.
  var VILLAGE_LADDER_DAYS = [0, 2, 5, 10, 20]; // participation days per level
  var VILLAGE_MONUMENT_AT = [25, 100, 250, 500, 1000]; // houses per stage
  var villageParticipation = {}; // username -> days (server, when SQL live)
  var villageParticipationTried = {};
  function myParticipationDays() {
    // Real activity days recorded on this device (state.days).
    return Object.keys(state.days || {}).filter(function (k) {
      return state.days[k];
    }).length;
  }
  function houseParticipationDays(house) {
    if (house && villageParticipation[house.username] != null)
      return { days: villageParticipation[house.username], source: "server" };
    if (house && house.participation_days != null)
      return { days: Number(house.participation_days) || 0, source: "server" };
    if (house && isMyHouse(house.username))
      return { days: myParticipationDays(), source: "device" };
    return null; // unknown — never invent
  }
  function houseLadderLevel(house, days) {
    if (house && house.reserved) return 0; // tent until census/build
    var lvl = 1; // a built house is at least «بيت»
    if (days != null) {
      VILLAGE_LADDER_DAYS.forEach(function (need, i) {
        if (days >= need) lvl = Math.max(lvl, i);
      });
    }
    return Math.min(4, lvl);
  }
  function houseLadderHtml(house) {
    var part = houseParticipationDays(house);
    var days = part ? part.days : null;
    var lvl = houseLadderLevel(house, days);
    var names = t("village_ladder_names"), icons = t("village_ladder_icons");
    var steps = names.map(function (name, i) {
      var cls = i < lvl ? "done" : i === lvl ? "now" : "locked";
      return '<div class="ladder-step ' + cls + '"><span class="ladder-ic">' +
        icons[i] + '</span><small>' + esc(name) + "</small>" +
        (i === lvl ? '<b>' + esc(t("village_ladder_now").replace("{t}", name)) + "</b>" : "") +
        "</div>";
    }).join('<span class="ladder-arrow" aria-hidden="true">←</span>');
    var note;
    if (lvl >= 4) note = t("village_ladder_done");
    else if (days != null) {
      note = fmt(t("village_ladder_next"), null, null,
        Math.max(0, VILLAGE_LADDER_DAYS[lvl + 1] - days), names[lvl + 1]);
      if (part.source === "device")
        note += " · " + fmt(t("village_ladder_mine"), null, null, days);
    } else note = t("village_ladder_unknown");
    return '<div class="house-ladder"><h4>🪜 ' + esc(t("village_ladder_h")) +
      '</h4><div class="ladder-row">' + steps + "</div>" +
      '<p class="muted ladder-note">' + esc(note) + "</p></div>";
  }
  // Participation tracking (server): record today for MY house with
  // owner-token proof; read days for any house. Both no-op until
  // supabase-village-alasima.sql is applied.
  function recordVillageParticipation() {
    var mine = boundHouse();
    if (!mine || !mine.username) return;
    var today = dayKey(0);
    try {
      if (localStorage.getItem("athar-village-part-day") === today) return;
    } catch (e) {}
    ownerHashFor(mine.username, false).then(function (own) {
      if (!own) return null;
      return villageRest("rpc/record_village_participation", {
        method: "POST",
        body: JSON.stringify({ p_username: mine.username,
          p_token_hash: own.hash, p_source: "site" })
      });
    }).then(function (r) {
      if (r && r.ok) {
        try { localStorage.setItem("athar-village-part-day", today); } catch (e) {}
        return r.json().then(function (days) {
          if (typeof days === "number")
            villageParticipation[mine.username] = days;
        });
      }
    }).catch(function () {});
  }
  function fetchHouseParticipation(house) {
    if (!house || villageParticipationTried[house.username]) return;
    villageParticipationTried[house.username] = true;
    villageRest("rpc/house_participation_days", { method: "POST",
      body: JSON.stringify({ p_username: house.username }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (days) {
        if (typeof days !== "number") return;
        villageParticipation[house.username] = days;
        if (villageSelected && villageSelected.username === house.username)
          openVillageSheet(findHouse(house.username) || house);
      }).catch(function () {});
  }
  // ----- Collective monument: منارة أَثَر (5 stages, real houses) -----
  function monumentState() {
    var count = villageHouses.filter(function (h) { return !h.reserved; }).length;
    var stage = 1, nextAt = VILLAGE_MONUMENT_AT[0];
    for (var i = 0; i < VILLAGE_MONUMENT_AT.length; i++) {
      if (count >= VILLAGE_MONUMENT_AT[i]) {
        stage = Math.min(5, i + 2);
        nextAt = VILLAGE_MONUMENT_AT[i + 1] || null;
      }
    }
    if (count >= VILLAGE_MONUMENT_AT[4]) { stage = 5; nextAt = null; }
    var prevAt = stage > 1 ? VILLAGE_MONUMENT_AT[stage - 2] : 0;
    var pct = nextAt ? Math.min(100, Math.max(0,
      Math.round((count - prevAt) / (nextAt - prevAt) * 100))) : 100;
    return { count: count, stage: stage, nextAt: nextAt, pct: pct };
  }
  var monumentLeadersTried = false;
  function renderVillageMonument() {
    if (!villageHouses.length && !villageLoaded) mergeVillageHouses([]);
    var chip = $("#villageMonumentChip"), box = $("#villageMonument");
    var m = monumentState();
    var stageTxt = fmt(t("village_monument_stage"), m.stage, null, null);
    if (chip) chip.innerHTML = "🗼 " + m.stage + "/5 · 🏠 " +
      esc(t("village_waiting_chip")) + " · " +
      esc(fmt(t("village_named_chip"), null, null, villageHouses.length));
    var cur = $("#villageCurrency");
    if (cur) cur.innerHTML = "<h3>" + esc(t("village_currency_h")) + "</h3><p>" +
      esc(t("village_currency_p")) + "</p>";
    if (!box) return;
    var towers = [1, 2, 3, 4, 5].map(function (i) {
      return '<span class="monument-seg' + (i <= m.stage ? " on" : "") +
        '" style="--h:' + (26 + i * 13) + 'px" aria-hidden="true"></span>';
    }).join("");
    var topHtml;
    if (leadersCache && leadersCache.length) {
      topHtml = '<ol class="monument-top">' + leadersCache.slice(0, 5).map(function (r, i) {
        return "<li><b>" + (i + 1) + ".</b> " +
          esc(String(r.display_name || t("guest"))) +
          ' <span class="badge">⭐ ' + (Number(r.total_xp) || 0) + "</span></li>";
      }).join("") + "</ol>";
    } else if (leadersCache === false || leadersCache) {
      topHtml = '<p class="muted">' + esc(t("village_monument_top_none")) + "</p>";
    } else {
      topHtml = '<p class="muted">' + esc(t("village_monument_top_loading")) + "</p>";
      if (!monumentLeadersTried && sb) {
        monumentLeadersTried = true;
        sb.rpc("get_leaderboard").then(function (r) {
          leadersCache = (!r.error && Array.isArray(r.data)) ? r.data : false;
          leadersAt = Date.now();
          renderVillageMonument();
        }, function () { leadersCache = false; renderVillageMonument(); });
      }
    }
    var reserved = villageHouses.filter(function (h) { return h.reserved; }).length;
    box.innerHTML =
      '<div class="monument-head"><div><h3>' + esc(t("village_monument_h")) +
      '</h3><p class="muted">' + esc(t("village_monument_p")) + "</p></div>" +
      '<span class="badge monument-stage">' + esc(stageTxt) + "</span></div>" +
      '<div class="monument-tower">' + towers + "</div>" +
      '<div class="progress-bar"><i style="width:' + m.pct + '%"></i></div>' +
      "<p>" + esc(m.nextAt
        ? fmt(t("village_monument_progress"), Math.max(0, m.nextAt - m.count), null, m.count)
        : t("village_monument_done")) + "</p>" +
      '<h4>' + esc(t("village_monument_top_h")) + "</h4>" + topHtml +
      '<p class="muted">' + esc(t("village_monument_top_note")) + "</p>" +
      '<h4>' + esc(t("village_census_h")) + "</h4><p>" +
      esc(t("village_waiting_chip")) + " · " +
      esc(fmt(t("village_named_count"), null, null, m.count)) +
      (villageOffline ? " (" + esc(t("village_founding_fallback")) + ")" : "") +
      (reserved ? " · " + esc(t("village_reserved_badge")) + " " + reserved : "") +
      " · " + esc(fmt(t("village_census_next"), null, null, nextPlot())) + "</p>";
  }
  function openMonumentSheet() {
    villageSelected = null; villageSelectedPremium = null;
    villageGuidePlace = "monument";
    var sheet = $("#villageSheet"); if (!sheet) return;
    var m = monumentState();
    sheet.innerHTML =
      '<button class="close village-sheet-close" id="villageSheetClose" type="button" aria-label="' +
        esc(t("close_label")) + '">✕</button>' +
      "<h3>" + esc(t("village_monument_h")) + "</h3>" +
      '<p><span class="badge monument-stage">' +
        esc(fmt(t("village_monument_stage"), m.stage, null, null)) + "</span></p>" +
      "<p>" + esc(t("village_monument_p")) + "</p>" +
      '<div class="progress-bar"><i style="width:' + m.pct + '%"></i></div>' +
      "<p>" + esc(m.nextAt
        ? fmt(t("village_monument_progress"), Math.max(0, m.nextAt - m.count), null, m.count)
        : t("village_monument_done")) + "</p>" +
      "<p>🏠 " + esc(t("village_waiting_chip")) + " · " +
      esc(fmt(t("village_named_count"), null, null, m.count)) +
      (villageOffline ? " (" + esc(t("village_founding_fallback")) + ")" : "") +
      " · " + esc(fmt(t("village_census_next"), null, null, nextPlot())) + "</p>" +
      '<p class="muted">' + esc(t("village_currency_p")) + "</p>";
    sheet.classList.remove("mosque-sheet", "house-sheet");
    sheet.classList.remove("hidden"); sheet.scrollTop = 0;
    $("#villageSheetClose").onclick = closeVillageSheet;
    drawVillage(0);
  }
  // ----- Welcome / help (reopenable, first visit only auto) -----
  function openVillageWelcome() {
    var box = $("#villageWelcome"); if (!box) return;
    box.innerHTML =
      '<button class="close village-sheet-close" id="villageWelcomeClose" type="button" aria-label="' +
        esc(t("close_label")) + '">✕</button>' +
      "<h3>" + esc(t("village_welcome_h")) + "</h3>" +
      '<ol class="village-welcome-steps">' +
      t("village_welcome_steps").map(function (x) {
        return "<li>" + esc(x) + "</li>";
      }).join("") + "</ol>" +
      '<button class="btn gold big" id="villageWelcomeBtn" type="button">' +
      esc(t("village_welcome_btn")) + "</button>";
    box.classList.remove("hidden");
    function close() {
      box.classList.add("hidden");
      try { localStorage.setItem("athar-village-welcome-v2", "1"); } catch (e) {}
    }
    $("#villageWelcomeClose").onclick = close;
    $("#villageWelcomeBtn").onclick = close;
    track("village_welcome", "open");
  }
  function maybeShowVillageWelcome() {
    var seen = false;
    try { seen = !!localStorage.getItem("athar-village-welcome-v2"); } catch (e) {}
    if (!seen) openVillageWelcome();
  }
  // ----- Landmarks rail: every sign opens a real feature -----
  function renderVillageLandmarks() {
    var rail = $("#villageLandmarks"); if (!rail) return;
    var labels = t("village_landmarks");
    var items = [
      ["mosque", "🕌"], ["monument", "🗼"], ["souq", "🏺"],
      ["library", "📚"], ["caravan", "🐪"]
    ];
    rail.innerHTML =
      '<a class="village-landmark village-landmark-ow" id="villageOpenWorldChip"' +
      ' href="open-world.html" target="_blank" rel="noopener">' +
      '<span aria-hidden="true">🌍</span>' + esc(t("open_world_chip")) + "</a>" +
      items.map(function (it) {
        return '<button class="village-landmark" type="button" data-landmark="' +
          it[0] + '"><span aria-hidden="true">' + it[1] + "</span>" +
          esc(labels[it[0]]) + "</button>";
      }).join("");
    var owChip = $("#villageOpenWorldChip");
    if (owChip) owChip.addEventListener("click", function () {
      // Same params as the open-world card; the document-level gate
      // handler still blocks entry until a classic-village house exists.
      var q = [];
      var nm = (displayName || state.battleName || "").trim();
      if (nm) q.push("name=" + encodeURIComponent(nm.slice(0, 30)));
      var mine = null;
      try { mine = boundHouse(); } catch (e) {}
      if (mine && mine.username)
        q.push("house=" + encodeURIComponent(mine.username));
      var g = null;
      try { g = myGender(); } catch (e) {}
      if (g === "male" || g === "female") q.push("gender=" + g);
      q.push("lang=" + (LANG === "en" ? "en" : "ar"));
      owChip.setAttribute("href", "open-world.html?" + q.join("&"));
      track("open_world_start", "village-chip");
    });
    rail.querySelectorAll("[data-landmark]").forEach(function (btn) {
      btn.onclick = function () { gotoLandmark(btn.dataset.landmark); };
    });
    var help = $("#villageHelpBtn");
    if (help) {
      help.setAttribute("aria-label", t("village_help_label"));
      help.title = t("village_help_label");
    }
  }
  function gotoLandmark(id) {
    track("village_landmark", id);
    if (id === "mosque") { gotoGuidePlace("mosque"); return; }
    if (id === "monument") {
      flyVillageTo(1200, 860, 0.78); openMonumentSheet(); return;
    }
    if (id === "souq") {
      flyVillageTo(1850, 1220, 0.85);
      villageSelected = null; villageSelectedPremium = null;
      villageGuidePlace = "souq";
      var sheet = $("#villageSheet"); if (!sheet) return;
      sheet.innerHTML =
        '<button class="close village-sheet-close" id="villageSheetClose" type="button" aria-label="' +
          esc(t("close_label")) + '">✕</button>' +
        "<h3>🏺 " + esc(t("village_landmarks").souq) + "</h3>" +
        "<p>" + esc(t("village_souq_p")) + "</p>" +
        '<p><span class="badge">' + esc(t("village_premium_line")) + "</span></p>" +
        '<div class="share-row"><button class="btn gold" id="villageSouqPremium" type="button">' +
        esc(t("village_premium_all")) + "</button></div>";
      sheet.classList.remove("mosque-sheet", "house-sheet");
      sheet.classList.remove("hidden"); sheet.scrollTop = 0;
      $("#villageSheetClose").onclick = closeVillageSheet;
      $("#villageSouqPremium").onclick = function () { gotoGuidePlace("premium"); };
      drawVillage(0);
      return;
    }
    if (id === "library") { location.hash = "#/library"; return; }
    if (id === "caravan") { location.hash = "#/games/battle"; return; }
  }
  // ----- Reservation (comment «بيتي + علم» → next census) -----
  // Server RPC reserve_village_house assigns the public number;
  // before the SQL is applied the request is kept on this device and
  // the copy says so plainly. Reservation never grants ownership.
  function localReservation() {
    try {
      var v = JSON.parse(localStorage.getItem("athar-village-reservation") || "null");
      return v && v.username ? v : null;
    } catch (e) { return null; }
  }
  function reserveVillageHouse(raw, country) {
    var u = normUsername(raw);
    if (!validUsername(u)) return Promise.resolve(null);
    return villageRest("rpc/reserve_village_house", { method: "POST",
      body: JSON.stringify({ p_username: u, p_country: country || null,
        p_source: "site" }) })
      .then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return r.json();
      })
      .then(function (rows) {
        var row = Array.isArray(rows) ? rows[0] : rows;
        if (!row || !row.username) throw new Error("empty");
        track("village_reserve", row.status || "reserved");
        return row;
      })
      .catch(function () {
        try {
          localStorage.setItem("athar-village-reservation",
            JSON.stringify({ username: u, country: country || null,
              at: new Date().toISOString() }));
        } catch (e) {}
        track("village_reserve", "local");
        return { username: u, status: "local", plot_index: null };
      });
  }
  // ----- Friends' majlis (4 friends; local until SQL applied) -----
  function localMajlis() {
    try {
      var v = JSON.parse(localStorage.getItem("athar-village-majlis") || "null");
      return v && v.code && Array.isArray(v.members) ? v : null;
    } catch (e) { return null; }
  }
  function saveLocalMajlis(m) {
    try { localStorage.setItem("athar-village-majlis", JSON.stringify(m)); } catch (e) {}
  }
  function majlisHtml(house) {
    var m = localMajlis();
    var mine = boundHouse();
    var html = '<div class="house-majlis"><h4>' + esc(t("village_majlis_h")) +
      "</h4><p class=\"muted\">" + esc(t("village_majlis_p")) + "</p>";
    if (m && m.members.indexOf(house.username) >= 0) {
      html += "<p>" + esc(fmt(t("village_majlis_members"), null, null,
        m.members.length)) + " " + m.members.map(function (u) {
          return '<span class="badge" dir="ltr">@' + esc(u) + "</span>";
        }).join(" ") + "</p>" +
        (m.members.length >= 4
          ? "<p>" + esc(t("village_majlis_full")) + "</p>" : "") +
        '<p class="muted">' + esc(t("village_majlis_pending")) + "</p>";
    } else if (isMyHouse(house.username)) {
      html += '<button class="btn gold" id="majlisCreate" type="button">' +
        esc(t("village_majlis_create")) + "</button>" +
        '<p class="muted">' + esc(t("village_majlis_pending")) + "</p>";
    } else if (m && mine && m.members.indexOf(mine.username) >= 0 &&
        m.members.length < 4) {
      html += '<button class="btn" id="majlisInviteHouse" type="button">' +
        esc(t("village_invite_btn")) + "</button>";
    } else if (!mine) {
      html += '<p class="muted">' + esc(t("village_majlis_need_house")) + "</p>";
    }
    return html + "</div>";
  }
  function bindMajlis(house) {
    var create = $("#majlisCreate");
    if (create) create.onclick = function () {
      var code = "MJ-" + newOwnerToken().slice(0, 6).toUpperCase();
      saveLocalMajlis({ code: code, owner: house.username,
        members: [house.username], at: new Date().toISOString() });
      track("village_majlis", "create-local");
      openVillageSheet(findHouse(house.username) || house);
    };
    var inv = $("#majlisInviteHouse");
    if (inv) inv.onclick = function () {
      var text = t("village_invite_text") + " " + villageUrl(house.username);
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else copyText(text, "copy:village-majlis-invite");
    };
  }

  // كلمة اليوم inside your own house (2026-12-15): the daily benefit
  // behind your door; the lantern lights when today's benefit is
  // applied (same awarded key as the homepage benefit, +5 XP once).
  function houseWordHtml(house) {
    if (!isMyHouse(house.username) || !D.benefits) return "";
    var b = todayBenefit();
    var done = !!state.awarded["benefit-" + dayKey(0)];
    return '<div class="house-word' + (done ? " lit" : "") + '">' +
      '<p class="house-word-h"><span class="house-lantern" aria-hidden="true">🏮</span> ' +
      esc(t("house_word_h")) + "</p>" +
      '<p class="house-word-text">«' + esc(b.text) + '» ' +
      '<span class="house-word-src">' + esc(t("source")) + ": " + esc(b.source) +
      "</span></p>" +
      '<p class="house-word-action"><strong>' + esc(t("benefit_action")) +
      ":</strong> " + esc(b.action) + "</p>" +
      '<div class="house-word-row">' +
      (done
        ? '<span class="house-word-state">' + esc(t("house_word_lit")) + "</span>"
        : '<button class="btn gold house-word-done" id="houseWordDone" type="button">' +
          esc(t("benefit_done_btn")) + "</button>") +
      '<button class="btn icon-btn" id="houseWordStory" type="button" aria-label="' +
      esc(t("village_story_btn")) + '" title="' + esc(t("village_story_btn")) +
      '">📸</button></div></div>';
  }
  function villageUrl(username) {
    return siteUrl(null).replace("#/investigations", "#/village/" + encodeURIComponent(username));
  }
  function clampCam() {
    villageCam.scale = Math.min(2.4, Math.max(0.028, villageCam.scale));
    villageCam.x = Math.min(9000, Math.max(-6600, villageCam.x));
    villageCam.y = Math.min(7100, Math.max(-5400, villageCam.y));
  }
  function flyVillageTo(x, y, scale) {
    if (villageTouring) setVillageTour(false);
    if (village3D && village3D.isReady()) {
      villageCam.x = x; villageCam.y = y;
      villageCam.scale = scale || Math.max(villageCam.scale, 1.05); clampCam();
      village3D.flyToWorld(x, y, villageCam.scale);
      return;
    }
    var from = { x: villageCam.x, y: villageCam.y, scale: villageCam.scale };
    var to = { x: x, y: y, scale: scale || Math.max(villageCam.scale, 1.05) };
    var start = null, dur = 950;
    if (villageAnim) cancelAnimationFrame(villageAnim);
    function step(ts) {
      if (!start) start = ts;
      var k = Math.min(1, (ts - start) / dur);
      var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      villageCam.x = from.x + (to.x - from.x) * e;
      villageCam.y = from.y + (to.y - from.y) * e;
      villageCam.scale = from.scale + (to.scale - from.scale) * e;
      clampCam(); drawVillage(ts);
      if (k < 1) villageAnim = requestAnimationFrame(step);
      else villageAnim = null;
    }
    villageAnim = requestAnimationFrame(step);
  }

  function houseCustomizeHtml(house) {
    var st = house.house_style || {}, ar = LANG !== "en";
    function opts(list, cur) {
      return list.map(function (o) {
        return '<option value="' + o[0] + '"' +
          (o[0] === cur ? " selected" : "") + ">" + esc(ar ? o[1] : o[2]) + "</option>";
      }).join("");
    }
    var tiers = HOUSE_TIERS.map(function (x) {
      var active = (house.style_tier || 0) >= x.tier;
      return '<div class="house-tier' + (active ? " active" : "") + '">' +
        "<strong>" + esc(ar ? x.ar : x.en) + " — $" + x.price + "</strong>" +
        "<span>" + esc(ar ? x.arF : x.enF) + "</span>" +
        (active ? '<span class="badge">✅ ' + (ar ? "مفعّل" : "Active") + "</span>"
          : '<a class="btn gold" target="_blank" rel="noopener" href="' +
            HOUSE_KOFI_URL + '">☕ Ko-fi $' + x.price + "</a>" +
            (x.ziina
              ? '<a class="btn" target="_blank" rel="noopener" href="' +
                x.ziina + '">Ziina $' + x.price + "</a>"
              : '<button class="btn" type="button" disabled title="Ziina link coming">Ziina — ' +
                (ar ? "قريبًا" : "soon") + "</button>")) +
        "</div>";
    }).join("");
    return '<div class="house-customize"><h4>🎨 ' +
      (ar ? "عدّل بيتك بنفسك" : "Customise your house") +
      ((house.style_tier || 0) > 0
        ? ' <span class="badge">⭐ ' + esc(houseTierLabel(house.style_tier)) + "</span>" : "") +
      "</h4>" +
      '<p class="muted">' + (ar
        ? "المجاني: لون الجدران والباب، قبة أو سطح، نخلة أو زيتونة."
        : "Free: wall & door colour, dome or flat roof, palm or olive tree.") + "</p>" +
      '<p class="muted">☕ ' + (ar
        ? "للتفعيل التلقائي اكتب في رسالة Ko-fi: "
        : "For auto-activation write in your Ko-fi message: ") +
        "<strong>ATHAR @" + esc(house.username) + " TIER1</strong> " +
        (ar ? "(غيّر الرقم حسب المستوى 1–4)" : "(change number to your tier 1–4)") + "</p>" +
      '<div class="house-style-grid">' +
      '<label>' + (ar ? "الجدران" : "Walls") + '<select id="hsWall">' +
        opts([["sand","رملي","Sand"],["cream","كريمي","Cream"],["rose","وردي طيني","Clay rose"],["olive","زيتوني","Olive"],["clay","طيني غامق","Dark clay"]], st.wall || "sand") + "</select></label>" +
      '<label>' + (ar ? "الباب" : "Door") + '<select id="hsDoor">' +
        opts([["brown","خشبي","Wood"],["teal","أخضر","Teal"],["olive","زيتوني","Olive"],["maroon","عنابي","Maroon"]], st.door || "brown") + "</select></label>" +
      '<label>' + (ar ? "السقف" : "Roof") + '<select id="hsRoof">' +
        opts([["dome","قبة طينية","Mud dome"],["flat","سطح","Flat roof"]], st.roof || "dome") + "</select></label>" +
      '<label>' + (ar ? "الشجرة" : "Tree") + '<select id="hsTree">' +
        opts([["palm","نخلة","Palm"],["olive","زيتونة","Olive"],["none","بدون","None"]], st.tree || "palm") + "</select></label>" +
      "</div>" +
      '<button class="btn gold" id="houseStyleSave" type="button">' +
      (ar ? "احفظ تعديلي المجاني" : "Save my free edits") + "</button>" +
      '<p class="village-msg hidden" id="houseStyleMsg" role="status"></p>' +
      '<h4>👑 ' + (ar ? "مستويات فخمة" : "Luxury tiers") + "</h4>" + tiers +
      '<p class="muted">' + (ar
        ? "ادفع عبر Ko-fi بالكود أعلاه للتفعيل التلقائي، أو عبر Ziina واكتب يوزرك والمستوى — تفعيل Ziina يدوي بعد تأكيد الدفع."
        : "Pay via Ko-fi with the code above for auto-activation, or via Ziina with your username + tier — Ziina activation is manual after payment is confirmed.") +
      "</p></div>";
  }
  function saveHouseStyle(house) {
    var style = { wall: $("#hsWall").value, door: $("#hsDoor").value,
      roof: $("#hsRoof").value, tree: $("#hsTree").value };
    if (accountHouse === normUsername(house.username) && sb && user &&
        !ownerTokenFor(house.username)) {
      return sb.rpc("set_house_style_account", {
        p_username: house.username, p_style: style
      }).then(function (r) {
        var ok = !r.error && r.data === true;
        if (ok) {
          house.house_style = style;
          if (village3D && village3D.isReady())
            village3D.sync(villageHouses, villageSelected, LANG);
          drawVillage(0); track("village_house_style", style.wall);
        }
        return ok;
      }, function () { return false; });
    }
    return ownerHashFor(house.username, false).then(function (o) {
      if (!o) return false;
      return villageRest("rpc/set_house_style", { method: "POST",
        body: JSON.stringify({ p_username: house.username,
          p_token_hash: o.hash, p_style: style }) })
        .then(function (r) { return r.ok ? r.json() : false; })
        .then(function (ok) {
          if (ok === true) {
            house.house_style = style;
            if (village3D && village3D.isReady())
              village3D.sync(villageHouses, villageSelected, LANG);
            drawVillage(0); track("village_house_style", style.wall);
          }
          return ok === true;
        }).catch(function () { return false; });
    });
  }
  // Edit controls ONLY for the owner device. Bound to someone else:
  // read-only. Unbound: bind flow (first binder owns it, said plainly).
  function villageOwnerHtml(house) {
    if (isMyHouse(house.username)) {
      return '<p class="village-msg ok">' + esc(t("village_my_house")) + "</p>" +
        '<div class="village-flag-row"><label for="villageSheetCountry">' +
        esc(t("village_flag_h")) + '</label>' +
        '<select id="villageSheetCountry" aria-label="Country flag">' +
        countryOptionsHtml(house.country_code) + "</select>" +
        '<button class="btn gold" id="villageFlagBtn" type="button">' +
        esc(t("village_flag_btn")) + "</button></div>" +
        '<details class="house-customize-acc"><summary>🎨 ' +
        (LANG === "en" ? "Customise your house" : "عدّل بيتك ومستوياته الفخمة") +
        "</summary>" + houseCustomizeHtml(house) + "</details>";
    }
    // One house per device: once this device has bound its own house,
    // other houses (bound or still unbound) are view/share only — no
    // code field, flag picker or bind button, so the village code
    // cannot be used to take over someone else's house from here.
    if (house.owner_bound || boundHouse()) {
      return '<p class="village-msg">' +
        esc(fmt(t("village_not_mine"), null, null, null, house.username)) + "</p>";
    }
    return '<p class="muted">' + esc(t("village_bind_note")) + "</p>" +
      '<div class="village-flag-row">' +
      '<input id="villageSheetCode" type="text" dir="ltr" autocomplete="off" ' +
      'autocapitalize="characters" spellcheck="false" placeholder="' +
      esc(t("village_code_ph")) + '" aria-label="Your personal code">' +
      '<select id="villageSheetCountry" aria-label="Country flag">' +
      countryOptionsHtml(house.country_code) + "</select>" +
      '<button class="btn gold" id="villageBindBtn" type="button">' +
      esc(t("village_bind_btn")) + "</button></div>";
  }

  // ---------- Luxury story posters (1080x1920) ----------
  // One shared template for every activity: layered night-teal/gold
  // gradients, light beams, gold dust, skyline silhouettes, ornamental
  // triple frame, arched scene per activity (benefit book+sprout, village house,
  // investigation manuscript, games, level stairs, missions chest,
  // atlas map, leaderboard podium, adhkar beads), gold plaque, elegant hierarchy.
  // Share flow: Web Share API with the PNG file first — on phones the
  // share sheet offers Instagram -> Your story. Browsers cannot post
  // straight into an Instagram story (no such web API), so the honest
  // fallback is download + a hint to pick it from the story camera.
  function storyBtnHtml(id) {
    return '<button class="btn gold" id="' + id + '" type="button">' +
      esc(t("story_btn")) + "</button>";
  }
  function posterWrap(c, text, maxW, font) {
    c.font = font;
    var words = String(text || "").split(/\s+/).filter(Boolean), lines = [], line = "";
    words.forEach(function (w) {
      if (line && c.measureText(line + " " + w).width > maxW) { lines.push(line); line = w; }
      else line = line ? line + " " + w : w;
    });
    if (line) lines.push(line);
    return lines.slice(0, 2);
  }
  function posterWrapAll(c, text, maxW, font) {
    c.font = font;
    var words = String(text || "").split(/\s+/).filter(Boolean), lines = [], line = "";
    words.forEach(function (w) {
      if (line && c.measureText(line + " " + w).width > maxW) { lines.push(line); line = w; }
      else line = line ? line + " " + w : w;
    });
    if (line) lines.push(line);
    return lines;
  }
  function posterFit(c, text, maxW, size, weight, family) {
    var s = size;
    c.font = weight + " " + s + "px " + family;
    while (s > 30 && c.measureText(text).width > maxW) {
      s -= 4; c.font = weight + " " + s + "px " + family;
    }
    return s;
  }
  function posterStar8(c, cx, cy, r, fill) {
    c.save(); c.translate(cx, cy); c.fillStyle = fill; c.beginPath();
    for (var i = 0; i < 16; i++) {
      var rr = i % 2 ? r * 0.42 : r, a = Math.PI * i / 8 - Math.PI / 2;
      if (i === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath(); c.fill(); c.restore();
  }
  function posterDiamond(c, cx, cy, r, fill) {
    c.save(); c.translate(cx, cy); c.rotate(Math.PI / 4);
    c.fillStyle = fill; c.fillRect(-r / 1.4, -r / 1.4, r * 1.42, r * 1.42);
    c.restore();
  }
  function posterRR(c, x, y, w, h, r) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r);
    else c.rect(x, y, w, h);
  }
  // Distinct scene per activity inside the arch (village keeps its house).
  function posterScene(c, scene, GOLD, GOLD2, CREAM) {
    var cx = 540, gy = 1152;
    function ground(col) {
      c.fillStyle = col || "rgba(74,92,44,0.95)";
      c.beginPath(); c.ellipse(cx, gy + 18, 340, 58, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#E9D9AE";
      c.beginPath(); c.ellipse(cx, gy + 30, 245, 40, 0, 0, Math.PI * 2); c.fill();
    }
    function book(x, y, w, cover) {
      var h = w * 0.56;
      // cover peeking below the pages
      c.fillStyle = cover || "#14524B";
      c.beginPath();
      c.moveTo(x, y + 26); c.lineTo(x - w / 2 - 16, y - h * 0.12);
      c.lineTo(x - w / 2 - 16, y - h - 6); c.lineTo(x, y - h * 0.8);
      c.lineTo(x + w / 2 + 16, y - h - 6); c.lineTo(x + w / 2 + 16, y - h * 0.12);
      c.closePath(); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 5; c.stroke();
      // two pages
      [-1, 1].forEach(function (sd) {
        c.fillStyle = "#FFF6DE";
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + sd * w * 0.26, y - h * 0.2, x + sd * w / 2, y - h * 0.14);
        c.lineTo(x + sd * w / 2, y - h);
        c.quadraticCurveTo(x + sd * w * 0.26, y - h * 1.06, x, y - h * 0.84);
        c.closePath(); c.fill();
        c.strokeStyle = "rgba(122,90,18,0.65)"; c.lineWidth = 4; c.stroke();
        c.strokeStyle = "rgba(38,54,47,0.5)"; c.lineWidth = 6; c.lineCap = "round";
        for (var i = 0; i < 4; i++) {
          var yy = y - h + 34 + i * (h / 5);
          c.beginPath();
          c.moveTo(x + sd * 30, yy);
          c.quadraticCurveTo(x + sd * w * 0.26, yy - 14, x + sd * (w / 2 - 34), yy - 6);
          c.stroke();
        }
      });
      c.strokeStyle = "rgba(122,90,18,0.8)"; c.lineWidth = 6;
      c.beginPath(); c.moveTo(x, y - h * 0.84); c.lineTo(x, y); c.stroke();
    }
    function sprout(x, y, s) {
      c.strokeStyle = "#5F6B3A"; c.lineWidth = 13 * s; c.lineCap = "round";
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6 * s, y - 90 * s, x, y - 170 * s); c.stroke();
      [[-1, -120], [1, -165], [-1, -205]].forEach(function (lf) {
        c.fillStyle = lf[0] < 0 ? "#7C9A4A" : "#5F8A3E";
        c.save(); c.translate(x, y + lf[1] * s); c.rotate(lf[0] * 0.65);
        c.beginPath(); c.ellipse(lf[0] * 62 * s, 0, 72 * s, 30 * s, 0, 0, Math.PI * 2); c.fill(); c.restore();
      });
      posterStar8(c, x, y - 268 * s, 34 * s, GOLD);
    }
    function palm(x, y, dir, s) {
      c.strokeStyle = "#5A3A1E"; c.lineWidth = 15 * s; c.lineCap = "round";
      c.beginPath(); c.moveTo(x, y);
      c.quadraticCurveTo(x + 14 * dir * s, y - 140 * s, x + 34 * dir * s, y - 228 * s); c.stroke();
      c.strokeStyle = "#4E6338"; c.lineWidth = 13 * s;
      for (var fi = 0; fi < 7; fi++) {
        var fa = Math.PI * (0.05 + fi * 0.15);
        c.beginPath(); c.moveTo(x + 34 * dir * s, y - 228 * s);
        c.quadraticCurveTo(x + 34 * dir * s + Math.cos(fa) * 92 * dir * s, y - 228 * s - Math.sin(fa) * 82 * s,
          x + 34 * dir * s + Math.cos(fa) * 148 * dir * s, y - 188 * s - Math.sin(fa) * 52 * s);
        c.stroke();
      }
    }
    function shadow(x, y, rx) {
      c.save(); c.fillStyle = "rgba(30,20,8,0.35)";
      c.beginPath(); c.ellipse(x, y, rx, rx * 0.16, 0, 0, Math.PI * 2); c.fill(); c.restore();
    }
    function sparkles(pts, r) {
      pts.forEach(function (pt, i) {
        posterStar8(c, pt[0], pt[1], (r || 20) * (i % 2 ? 0.65 : 1), i % 3 ? GOLD : "#FFE9A8");
      });
    }
    function confetti(pts) {
      var cols = [GOLD, "#E9CE8A", "#7C9A4A", "#C96F4A", CREAM];
      pts.forEach(function (pt, i) {
        c.save(); c.translate(pt[0], pt[1]); c.rotate(i * 0.9);
        c.fillStyle = cols[i % cols.length]; c.fillRect(-16, -6, 32, 12); c.restore();
      });
    }
    function cloud(x, y, sc, alpha) {
      c.save(); c.globalAlpha = alpha == null ? 0.85 : alpha; c.fillStyle = "#F7EED8";
      [[0, 0, 58], [52, 10, 44], [-52, 12, 42], [8, -22, 46]].forEach(function (b) {
        c.beginPath(); c.arc(x + b[0] * sc, y + b[1] * sc, b[2] * sc, 0, Math.PI * 2); c.fill();
      });
      c.restore();
    }
    function birds(pts) {
      c.save(); c.strokeStyle = "rgba(247,238,216,0.85)"; c.lineWidth = 6; c.lineCap = "round";
      pts.forEach(function (pt) {
        c.beginPath();
        c.moveTo(pt[0] - 26, pt[1]); c.quadraticCurveTo(pt[0] - 8, pt[1] - 16, pt[0], pt[1]);
        c.quadraticCurveTo(pt[0] + 8, pt[1] - 16, pt[0] + 26, pt[1]); c.stroke();
      });
      c.restore();
    }
    function rays(x, y, r, col) {
      c.save(); c.strokeStyle = col || "rgba(255,233,168,0.8)"; c.lineWidth = 9; c.lineCap = "round";
      for (var i = 0; i < 12; i++) {
        var a = i * Math.PI / 6;
        c.beginPath();
        c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        c.lineTo(x + Math.cos(a) * (r + 42), y + Math.sin(a) * (r + 42));
        c.stroke();
      }
      c.restore();
    }
    if (scene === "dailyword") {
      // كلمة اليوم: glowing lantern over an open book, mosque behind.
      ground();
      var wg = c.createRadialGradient(cx, 760, 30, cx, 760, 430);
      wg.addColorStop(0, "rgba(255,233,168,0.55)"); wg.addColorStop(1, "rgba(255,233,168,0)");
      c.fillStyle = wg; c.fillRect(110, 330, 860, 860);
      // minarets
      [300, 780].forEach(function (mx2) {
        c.fillStyle = "#0E3A36"; c.fillRect(mx2 - 32, 724, 64, gy - 724);
        c.strokeStyle = "rgba(217,180,92,0.7)"; c.lineWidth = 4;
        c.strokeRect(mx2 - 32, 724, 64, gy - 724);
        c.fillStyle = "#14524B"; c.fillRect(mx2 - 48, 812, 96, 26);
        c.fillStyle = "#14524B";
        c.beginPath(); c.moveTo(mx2 - 46, 724); c.lineTo(mx2, 606);
        c.lineTo(mx2 + 46, 724); c.closePath(); c.fill();
        c.strokeStyle = GOLD; c.lineWidth = 4; c.stroke();
        c.fillStyle = GOLD; c.beginPath(); c.arc(mx2, 592, 12, 0, Math.PI * 2); c.fill();
        c.fillStyle = "rgba(255,233,168,0.95)";
        c.beginPath(); c.moveTo(mx2 - 13, 800); c.lineTo(mx2 - 13, 764);
        c.arc(mx2, 764, 13, Math.PI, 0); c.lineTo(mx2 + 13, 800); c.closePath(); c.fill();
        c.fillRect(mx2 - 11, 892, 22, 48);
      });
      // mosque body + dome
      var mw = c.createLinearGradient(360, 0, 720, 0);
      mw.addColorStop(0, "#8A4A1E"); mw.addColorStop(0.5, "#B96A30"); mw.addColorStop(1, "#7A3E18");
      c.fillStyle = mw; c.fillRect(330, 884, 420, gy - 884);
      c.strokeStyle = "rgba(217,180,92,0.8)"; c.lineWidth = 5;
      c.strokeRect(330, 884, 420, gy - 884);
      c.fillStyle = GOLD2; c.fillRect(316, 868, 448, 18);
      var md = c.createLinearGradient(360, 0, 720, 0);
      md.addColorStop(0, "#14524B"); md.addColorStop(0.5, "#227A68"); md.addColorStop(1, "#0F4038");
      c.fillStyle = md;
      c.beginPath(); c.arc(cx, 868, 216, Math.PI, 0); c.closePath(); c.fill();
      c.strokeStyle = "rgba(217,180,92,0.85)"; c.lineWidth = 5;
      c.beginPath(); c.arc(cx, 868, 216, Math.PI, 0); c.stroke();
      c.save(); c.globalAlpha = 0.35; c.strokeStyle = GOLD; c.lineWidth = 3;
      [-150, -75, 75, 150].forEach(function (off) {
        c.beginPath(); c.moveTo(cx + off, 868);
        c.quadraticCurveTo(cx + off * 0.55, 740, cx, 664); c.stroke();
      });
      c.restore();
      // finial crescent
      c.strokeStyle = GOLD; c.lineWidth = 7; c.lineCap = "round";
      c.beginPath(); c.moveTo(cx, 652); c.lineTo(cx, 620); c.stroke();
      c.fillStyle = GOLD; c.beginPath(); c.arc(cx, 602, 19, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#174F4A"; c.beginPath(); c.arc(cx + 10, 594, 15, 0, Math.PI * 2); c.fill();
      // glowing arched windows + door (book covers the door base)
      c.fillStyle = "rgba(255,233,168,0.95)";
      [404, 540, 676].forEach(function (wx) {
        c.beginPath(); c.moveTo(wx - 24, 1010); c.lineTo(wx - 24, 940);
        c.arc(wx, 940, 24, Math.PI, 0); c.lineTo(wx + 24, 1010); c.closePath(); c.fill();
      });
      c.strokeStyle = "rgba(90,58,30,0.9)"; c.lineWidth = 4;
      [404, 540, 676].forEach(function (wx) {
        c.beginPath(); c.moveTo(wx, 916); c.lineTo(wx, 1010); c.stroke();
      });
      shadow(cx, gy + 22, 310);
      book(cx, gy + 8, 462, "#14524B");
      // grand hanging lantern in front of the dome
      var lg2 = c.createRadialGradient(cx, 700, 8, cx, 700, 240);
      lg2.addColorStop(0, "rgba(255,214,120,0.85)"); lg2.addColorStop(1, "rgba(255,214,120,0)");
      c.fillStyle = lg2; c.fillRect(cx - 250, 450, 500, 500);
      c.strokeStyle = GOLD2; c.lineWidth = 6;
      c.beginPath(); c.moveTo(cx, 492); c.lineTo(cx, 592); c.stroke();
      posterDiamond(c, cx, 548, 13, GOLD);
      c.fillStyle = GOLD2;
      c.beginPath(); c.moveTo(cx - 92, 640); c.lineTo(cx, 584);
      c.lineTo(cx + 92, 640); c.closePath(); c.fill();
      c.fillStyle = "#8A6A1F";
      c.beginPath(); c.moveTo(cx - 78, 640); c.lineTo(cx + 78, 640);
      c.lineTo(cx + 56, 792); c.lineTo(cx - 56, 792); c.closePath(); c.fill();
      var glass = c.createLinearGradient(0, 640, 0, 792);
      glass.addColorStop(0, "#FFF3D6"); glass.addColorStop(0.55, "#FFE9A8");
      glass.addColorStop(1, "#E9B44C");
      c.fillStyle = glass;
      c.beginPath(); c.moveTo(cx - 62, 652); c.lineTo(cx + 62, 652);
      c.lineTo(cx + 44, 780); c.lineTo(cx - 44, 780); c.closePath(); c.fill();
      // flame
      var fl = c.createRadialGradient(cx, 724, 4, cx, 724, 58);
      fl.addColorStop(0, "rgba(255,255,240,0.98)"); fl.addColorStop(0.45, "rgba(255,196,80,0.9)");
      fl.addColorStop(1, "rgba(255,150,40,0)");
      c.fillStyle = fl;
      c.beginPath(); c.moveTo(cx, 664);
      c.quadraticCurveTo(cx + 34, 724, cx, 768);
      c.quadraticCurveTo(cx - 34, 724, cx, 664); c.fill();
      c.strokeStyle = "rgba(138,106,31,0.95)"; c.lineWidth = 5;
      [-38, 0, 38].forEach(function (off) {
        c.beginPath(); c.moveTo(cx + off, 648);
        c.lineTo(cx + off * 0.72, 784); c.stroke();
      });
      c.fillStyle = GOLD2; c.fillRect(cx - 62, 792, 124, 16);
      c.strokeStyle = GOLD2; c.lineWidth = 5;
      c.beginPath(); c.moveTo(cx, 808); c.lineTo(cx, 842); c.stroke();
      posterStar8(c, cx, 862, 19, GOLD);
      posterDiamond(c, cx, 862, 8, "#174F4A");
      sparkles([[300, 610], [780, 600], [252, 950], [828, 940], [392, 560], [688, 548]], 23);
      [[320, 1136], [760, 1136], [420, 1164], [660, 1164]].forEach(function (fl2) {
        c.fillStyle = "#E9B44C"; c.beginPath(); c.arc(fl2[0], fl2[1], 13, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#FFF3D6"; c.beginPath(); c.arc(fl2[0], fl2[1], 6, 0, Math.PI * 2); c.fill();
      });
    } else if (scene === "benefit") {
      ground(); palm(238, gy + 8, 1, 0.95); palm(842, gy + 8, -1, 0.95);
      var bg2 = c.createRadialGradient(cx, 800, 30, cx, 800, 380);
      bg2.addColorStop(0, "rgba(255,233,168,0.5)"); bg2.addColorStop(1, "rgba(255,233,168,0)");
      c.fillStyle = bg2; c.fillRect(160, 420, 760, 760);
      rays(cx, 760, 150); shadow(cx, gy + 22, 300);
      book(cx, gy - 30, 560, "#14524B");
      sprout(cx, gy - 250, 1.05);
      // floating leaves + loose pages drifting up
      [[330, 820, -0.5], [750, 780, 0.5], [400, 660, 0.3], [690, 620, -0.3]].forEach(function (lf) {
        c.save(); c.translate(lf[0], lf[1]); c.rotate(lf[2]);
        c.fillStyle = "#7C9A4A";
        c.beginPath(); c.ellipse(0, 0, 44, 19, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "#4E6338"; c.lineWidth = 5;
        c.beginPath(); c.moveTo(-40, 0); c.lineTo(40, 0); c.stroke(); c.restore();
      });
      sparkles([[300, 600], [780, 580], [250, 960], [830, 940]], 24);
      [[320, 1130], [760, 1130], [420, 1160], [660, 1160]].forEach(function (fl) {
        c.fillStyle = "#E9B44C"; c.beginPath(); c.arc(fl[0], fl[1], 13, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#FFF3D6"; c.beginPath(); c.arc(fl[0], fl[1], 6, 0, Math.PI * 2); c.fill();
      });
      [[350, 1060], [730, 1060], [410, 1115], [670, 1115]].forEach(function (f) {
        posterStar8(c, f[0], f[1], 20, GOLD);
      });
    } else if (scene === "investigation") {
      ground("rgba(90,64,36,0.95)");
      // manuscript scroll on a desk
      c.fillStyle = "#6E3A16"; c.fillRect(300, 1006, 480, 34);
      c.fillRect(330, 1040, 34, 118); c.fillRect(716, 1040, 34, 118);
      c.fillStyle = "#F3E3BC"; posterRR(c, 300, 742, 480, 268, 26); c.fill();
      c.strokeStyle = GOLD2; c.lineWidth = 6; posterRR(c, 300, 742, 480, 268, 26); c.stroke();
      c.fillStyle = "#D9BE85";
      c.beginPath(); c.ellipse(300, 876, 34, 134, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(780, 876, 34, 134, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "rgba(38,54,47,0.6)"; c.lineWidth = 8; c.lineCap = "round";
      for (var li = 0; li < 5; li++) {
        c.beginPath(); c.moveTo(378, 806 + li * 46);
        c.lineTo(378 + (li % 2 ? 250 : 320), 806 + li * 46); c.stroke();
      }
      // magnifying glass
      c.save(); c.translate(660, 850); c.rotate(-0.6);
      c.fillStyle = "rgba(190,225,220,0.35)";
      c.beginPath(); c.arc(0, 0, 128, 0, Math.PI * 2); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 20;
      c.beginPath(); c.arc(0, 0, 128, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = "#5A3A1E"; c.lineWidth = 34;
      c.beginPath(); c.moveTo(92, 92); c.lineTo(196, 196); c.stroke();
      c.restore();
      // footprints trail
      c.fillStyle = "rgba(255,233,168,0.85)";
      [[330, 1128], [420, 1096], [512, 1128], [604, 1096]].forEach(function (fp, i) {
        c.save(); c.translate(fp[0], fp[1]); c.rotate(i % 2 ? 0.35 : -0.35);
        c.beginPath(); c.ellipse(0, 0, 17, 30, 0, 0, Math.PI * 2); c.fill(); c.restore();
      });
      posterStar8(c, 330, 660, 30, GOLD); posterStar8(c, 770, 640, 22, GOLD);
      shadow(cx, gy + 24, 300);
      // candle left, ink pot + quill right, wax seal on the scroll
      var cg = c.createRadialGradient(262, 920, 4, 262, 920, 110);
      cg.addColorStop(0, "rgba(255,214,120,0.8)"); cg.addColorStop(1, "rgba(255,214,120,0)");
      c.fillStyle = cg; c.fillRect(150, 810, 224, 224);
      c.fillStyle = "#F7EED8"; posterRR(c, 238, 946, 48, 118, 10); c.fill();
      c.fillStyle = "#E9B44C";
      c.beginPath(); c.moveTo(262, 884);
      c.quadraticCurveTo(286, 924, 262, 946); c.quadraticCurveTo(238, 924, 262, 884);
      c.fill();
      c.fillStyle = "#123F3B"; posterRR(c, 786, 1006, 74, 62, 12); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 5; posterRR(c, 786, 1006, 74, 62, 12); c.stroke();
      c.save(); c.translate(842, 1000); c.rotate(0.7);
      c.fillStyle = "#FFF6DE";
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(58, -70, 44, -168);
      c.quadraticCurveTo(6, -110, 0, 0); c.fill(); c.restore();
      c.fillStyle = "#A63A2E"; c.beginPath(); c.arc(700, 950, 40, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#7E2A20"; c.lineWidth = 5;
      c.beginPath(); c.arc(700, 950, 40, 0, Math.PI * 2); c.stroke();
      posterStar8(c, 700, 950, 22, "#E9CE8A");
      sparkles([[300, 640], [790, 700]], 20);
    } else if (scene === "quiz" || scene === "guess") {
      ground(); shadow(cx, gy + 22, 280);
      confetti([[300, 640], [420, 600], [660, 600], [780, 650], [260, 760], [820, 770]]);
      sparkles([[350, 700], [730, 710]], 22);
      // target / mystery medallion
      [[196, "#B8543A"], [150, CREAM], [104, "#B8543A"], [58, GOLD]].forEach(function (ring) {
        c.fillStyle = ring[1]; c.beginPath(); c.arc(cx, 842, ring[0], 0, Math.PI * 2); c.fill();
      });
      if (scene === "guess") {
        c.fillStyle = "#123F3B"; c.font = "800 190px Tajawal, sans-serif";
        c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("؟", cx, 852);
        // clue cards
        [[300, 1030, -0.16], [540, 1062, 0], [780, 1030, 0.16]].forEach(function (cd, i) {
          c.save(); c.translate(cd[0], cd[1]); c.rotate(cd[2]);
          c.fillStyle = "#FFF6DE"; posterRR(c, -92, -64, 184, 128, 18); c.fill();
          c.strokeStyle = GOLD2; c.lineWidth = 5; posterRR(c, -92, -64, 184, 128, 18); c.stroke();
          posterStar8(c, 0, 0, 34, i === 1 ? GOLD : "#5F6B3A");
          c.restore();
        });
      } else {
        // arrow in target
        c.strokeStyle = "#5A3A1E"; c.lineWidth = 16; c.lineCap = "round";
        c.beginPath(); c.moveTo(760, 620); c.lineTo(cx + 8, 834); c.stroke();
        c.fillStyle = "#7C9A4A";
        c.beginPath(); c.moveTo(760, 620); c.lineTo(700, 612); c.lineTo(742, 668); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(760, 620); c.lineTo(768, 560); c.lineTo(714, 600); c.closePath(); c.fill();
        book(cx, gy + 6, 430, "#7A4A1E");
      }
    } else if (scene === "order") {
      ground("rgba(90,64,36,0.95)");
      // timeline with event nodes
      c.strokeStyle = GOLD; c.lineWidth = 12; c.lineCap = "round";
      c.beginPath(); c.moveTo(250, 1080); c.quadraticCurveTo(420, 760, 560, 920);
      c.quadraticCurveTo(690, 1060, 840, 700); c.stroke();
      [[250, 1080, "١"], [448, 852, "٢"], [632, 982, "٣"], [840, 700, "٤"]].forEach(function (nd) {
        c.fillStyle = "#14524B"; c.beginPath(); c.arc(nd[0], nd[1], 66, 0, Math.PI * 2); c.fill();
        c.strokeStyle = GOLD; c.lineWidth = 7;
        c.beginPath(); c.arc(nd[0], nd[1], 66, 0, Math.PI * 2); c.stroke();
        c.fillStyle = CREAM; c.font = "800 72px Tajawal, sans-serif";
        c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(nd[2], nd[0], nd[1] + 4);
        posterStar8(c, nd[0], nd[1] - 104, 24, GOLD);
      });
      // hourglass small
      c.fillStyle = "#FFF6DE";
      c.beginPath(); c.moveTo(500, 640); c.lineTo(580, 640); c.lineTo(540, 706); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(500, 772); c.lineTo(580, 772); c.lineTo(540, 706); c.closePath(); c.fill();
      c.fillStyle = GOLD2; c.fillRect(488, 622, 104, 18); c.fillRect(488, 772, 104, 18);
      cloud(330, 660, 0.8, 0.5); cloud(760, 880, 0.7, 0.45);
      birds([[420, 620], [660, 640]]);
      // little flags above first and last nodes
      [[250, 1014], [840, 634]].forEach(function (fg) {
        c.strokeStyle = "#5A3A1E"; c.lineWidth = 8;
        c.beginPath(); c.moveTo(fg[0], fg[1]); c.lineTo(fg[0], fg[1] - 92); c.stroke();
        c.fillStyle = "#14524B";
        c.beginPath(); c.moveTo(fg[0], fg[1] - 92); c.lineTo(fg[0] + 78, fg[1] - 70);
        c.lineTo(fg[0], fg[1] - 46); c.closePath(); c.fill();
      });
      sparkles([[540, 760], [380, 980], [720, 1080]], 20);
    } else if (scene === "speed") {
      ground();
      rays(cx, 850, 240, "rgba(255,233,168,0.55)");
      // big clock
      c.fillStyle = "#FFF6DE"; c.beginPath(); c.arc(cx, 850, 218, 0, Math.PI * 2); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 24;
      c.beginPath(); c.arc(cx, 850, 218, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = "#26362F"; c.lineWidth = 10; c.lineCap = "round";
      for (var ti = 0; ti < 12; ti++) {
        var ta = ti * Math.PI / 6;
        c.beginPath();
        c.moveTo(cx + Math.cos(ta) * 176, 850 + Math.sin(ta) * 176);
        c.lineTo(cx + Math.cos(ta) * 198, 850 + Math.sin(ta) * 198);
        c.stroke();
      }
      c.lineWidth = 20;
      c.beginPath(); c.moveTo(cx, 850); c.lineTo(cx, 712); c.stroke();
      c.strokeStyle = "#B8543A"; c.lineWidth = 15;
      c.beginPath(); c.moveTo(cx, 850); c.lineTo(cx + 128, 922); c.stroke();
      c.fillStyle = GOLD2; c.beginPath(); c.arc(cx, 850, 26, 0, Math.PI * 2); c.fill();
      // speed lines
      c.strokeStyle = "rgba(255,233,168,0.9)"; c.lineWidth = 13;
      [[238, 760, 360], [218, 850, 340], [238, 940, 360], [720, 760, 842], [740, 850, 862], [720, 940, 842]]
        .forEach(function (ln) { c.beginPath(); c.moveTo(ln[0], ln[1]); c.lineTo(ln[2], ln[1]); c.stroke(); });
      shadow(cx, gy + 22, 260);
      // lightning bolt + motion arcs
      c.fillStyle = "#F0C93E";
      c.beginPath();
      c.moveTo(812, 560); c.lineTo(724, 760); c.lineTo(792, 760);
      c.lineTo(700, 980); c.lineTo(872, 716); c.lineTo(798, 716);
      c.lineTo(884, 560); c.closePath(); c.fill();
      c.strokeStyle = "#B98A2E"; c.lineWidth = 6; c.stroke();
      c.strokeStyle = "rgba(255,233,168,0.75)"; c.lineWidth = 11; c.lineCap = "round";
      [262, 300].forEach(function (rr2) {
        c.beginPath(); c.arc(cx, 850, rr2, Math.PI * 0.72, Math.PI * 1.28); c.stroke();
      });
      sparkles([[280, 640], [330, 1060]], 22);
    } else if (scene === "battle") {
      ground("rgba(90,64,36,0.95)");
      // two shields
      [[392, "#14524B", "🌙"], [688, "#7A4A1E", "🏺"]].forEach(function (sh) {
        c.fillStyle = sh[1];
        c.beginPath();
        c.moveTo(sh[0] - 138, 690); c.lineTo(sh[0] + 138, 690);
        c.quadraticCurveTo(sh[0] + 138, 940, sh[0], 1076);
        c.quadraticCurveTo(sh[0] - 138, 940, sh[0] - 138, 690);
        c.closePath(); c.fill();
        c.strokeStyle = GOLD; c.lineWidth = 10; c.stroke();
        c.font = "120px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(sh[2], sh[0], 852);
      });
      // crossed swords above
      [[-1], [1]].forEach(function (sd) {
        c.save(); c.translate(cx, 660); c.rotate(sd[0] * 0.72);
        c.fillStyle = "#DCE6E2";
        c.beginPath(); c.moveTo(-17, 30); c.lineTo(0, -238); c.lineTo(17, 30); c.closePath(); c.fill();
        c.fillStyle = GOLD2; c.fillRect(-62, 30, 124, 22);
        c.fillStyle = "#5A3A1E"; c.fillRect(-14, 52, 28, 82);
        c.fillStyle = GOLD; c.beginPath(); c.arc(0, 150, 24, 0, Math.PI * 2); c.fill();
        c.restore();
      });
      posterStar8(c, cx, 612, 34, GOLD);
      shadow(cx, gy + 24, 330);
      // banners behind the shields + clash sparks
      [[300, "#14524B"], [780, "#7A4A1E"]].forEach(function (bn) {
        c.strokeStyle = "#5A3A1E"; c.lineWidth = 10;
        c.beginPath(); c.moveTo(bn[0], 620); c.lineTo(bn[0], 1080); c.stroke();
        c.fillStyle = bn[1];
        c.beginPath(); c.moveTo(bn[0], 624); c.lineTo(bn[0] + (bn[0] < 540 ? 118 : -118), 656);
        c.lineTo(bn[0], 700); c.closePath(); c.fill();
        c.strokeStyle = GOLD; c.lineWidth = 4; c.stroke();
      });
      sparkles([[470, 640], [610, 640], [540, 560], [430, 730], [650, 730]], 26);
      confetti([[330, 1120], [750, 1120], [540, 1140]]);
    } else if (scene === "level") {
      ground();
      // staircase to a star
      var steps = [[320, 1062], [460, 972], [600, 882], [740, 792]];
      steps.forEach(function (st, i) {
        c.fillStyle = ["#8A5A2E", "#A8703A", "#C98A3B", "#D9B45C"][i];
        posterRR(c, st[0] - 104, st[1], 208, gy - st[1] + 22, 14); c.fill();
        c.strokeStyle = "rgba(90,58,30,0.8)"; c.lineWidth = 4;
        posterRR(c, st[0] - 104, st[1], 208, gy - st[1] + 22, 14); c.stroke();
        posterStar8(c, st[0], st[1] + 52, 24, i === 3 ? "#14524B" : GOLD);
      });
      c.strokeStyle = "rgba(255,233,168,0.9)"; c.lineWidth = 10; c.setLineDash([4, 26]); c.lineCap = "round";
      c.beginPath(); c.moveTo(320, 1020); c.lineTo(740, 750); c.lineTo(800, 668); c.stroke();
      c.setLineDash([]);
      rays(800, 640, 92);
      posterStar8(c, 800, 640, 86, GOLD);
      posterDiamond(c, 800, 640, 30, "#14524B");
      palm(250, gy + 6, 1, 0.8);
      // flag on top step
      c.strokeStyle = "#5A3A1E"; c.lineWidth = 10;
      c.beginPath(); c.moveTo(740, 792); c.lineTo(740, 664); c.stroke();
      c.fillStyle = "#14524B";
      c.beginPath(); c.moveTo(740, 664); c.lineTo(842, 690); c.lineTo(740, 720); c.closePath(); c.fill();
      shadow(cx, gy + 24, 330);
      cloud(340, 700, 0.9, 0.55); cloud(560, 620, 0.7, 0.45);
      birds([[400, 600], [620, 570]]);
      confetti([[300, 860], [820, 820], [700, 560], [380, 560]]);
      sparkles([[260, 980], [860, 1000]], 22);
    } else if (scene === "missions") {
      ground();
      // open chest with light
      rays(cx, 800, 190, "rgba(255,233,168,0.6)");
      c.fillStyle = "#8A4A1E"; posterRR(c, 330, 880, 420, 238, 26); c.fill();
      c.fillStyle = "rgba(217,180,92,0.85)"; c.fillRect(392, 880, 26, 238); c.fillRect(662, 880, 26, 238);
      c.strokeStyle = GOLD2; c.lineWidth = 8; posterRR(c, 330, 880, 420, 238, 26); c.stroke();
      c.fillStyle = "#5A2E12";
      c.beginPath(); c.moveTo(330, 884);
      c.quadraticCurveTo(360, 716, cx, 706);
      c.quadraticCurveTo(720, 716, 750, 884);
      c.closePath(); c.fill();
      c.strokeStyle = GOLD2; c.lineWidth = 8; c.stroke();
      c.fillStyle = "#FFE9A8"; c.beginPath(); c.ellipse(cx, 884, 196, 36, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = GOLD; posterRR(c, 492, 946, 96, 104, 18); c.fill();
      c.fillStyle = "#123F3B"; c.beginPath(); c.arc(cx, 986, 20, 0, Math.PI * 2); c.fill();
      c.fillRect(cx - 9, 986, 18, 40);
      [[420, 760], [540, 700], [660, 760], [480, 820], [600, 820]].forEach(function (cn) {
        c.fillStyle = GOLD; c.beginPath(); c.arc(cn[0], cn[1], 34, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "#8A6A1F"; c.lineWidth = 5;
        c.beginPath(); c.arc(cn[0], cn[1], 34, 0, Math.PI * 2); c.stroke();
        posterStar8(c, cn[0], cn[1], 17, "#8A6A1F");
      });
      shadow(cx, gy + 26, 300);
      // light beams + gems spilling from the chest
      c.save(); c.globalAlpha = 0.35; c.fillStyle = "#FFE9A8";
      [[430, 560], [540, 520], [650, 560]].forEach(function (bm) {
        c.beginPath(); c.moveTo(cx, 880); c.lineTo(bm[0] - 34, bm[1]);
        c.lineTo(bm[0] + 34, bm[1]); c.closePath(); c.fill();
      });
      c.restore();
      [[356, 1096, "#3E8A7A"], [724, 1096, "#A63A2E"], [420, 1136, "#5A7AB8"], [660, 1136, "#7C9A4A"]]
        .forEach(function (gm) {
          c.fillStyle = gm[2]; posterDiamond(c, gm[0], gm[1], 30, gm[2]);
          c.fillStyle = "rgba(255,255,255,0.75)";
          c.beginPath(); c.arc(gm[0] - 8, gm[1] - 10, 7, 0, Math.PI * 2); c.fill();
        });
      sparkles([[330, 680], [750, 680], [540, 600]], 24);
      // four mission checks
      [360, 480, 600, 720].forEach(function (mx2) {
        c.fillStyle = "#14524B"; c.beginPath(); c.arc(mx2, 1136, 40, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "#FFE9A8"; c.lineWidth = 11; c.lineCap = "round"; c.lineJoin = "round";
        c.beginPath(); c.moveTo(mx2 - 19, 1136); c.lineTo(mx2 - 5, 1152); c.lineTo(mx2 + 21, 1118); c.stroke();
      });
    } else if (scene === "atlas") {
      ground("rgba(90,64,36,0.95)");
      // parchment map
      c.fillStyle = "#F3E3BC"; posterRR(c, 262, 640, 556, 452, 30); c.fill();
      c.strokeStyle = GOLD2; c.lineWidth = 7; posterRR(c, 262, 640, 556, 452, 30); c.stroke();
      c.strokeStyle = "rgba(95,107,58,0.75)"; c.lineWidth = 8; c.setLineDash([16, 18]); c.lineCap = "round";
      c.beginPath(); c.moveTo(348, 1006); c.quadraticCurveTo(470, 820, 580, 900);
      c.quadraticCurveTo(680, 972, 742, 748); c.stroke();
      c.setLineDash([]);
      [[348, 1006], [580, 900], [742, 748]].forEach(function (pin) {
        c.fillStyle = "#B8543A";
        c.beginPath(); c.arc(pin[0], pin[1] - 34, 34, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.moveTo(pin[0] - 24, pin[1] - 12); c.lineTo(pin[0] + 24, pin[1] - 12);
        c.lineTo(pin[0], pin[1] + 34); c.closePath(); c.fill();
        c.fillStyle = CREAM; c.beginPath(); c.arc(pin[0], pin[1] - 34, 14, 0, Math.PI * 2); c.fill();
      });
      // city skyline on map
      c.fillStyle = "#14524B";
      c.fillRect(430, 700, 220, 96);
      c.beginPath(); c.arc(540, 700, 76, Math.PI, 0); c.closePath(); c.fill();
      c.fillRect(636, 624, 30, 172);
      c.beginPath(); c.moveTo(628, 624); c.lineTo(651, 556); c.lineTo(674, 624); c.closePath(); c.fill();
      c.fillStyle = "#FFE9A8";
      [462, 512, 562, 606].forEach(function (wx) { c.fillRect(wx, 730, 24, 36); });
      // compass
      c.fillStyle = "#FFF6DE"; c.beginPath(); c.arc(720, 1006, 62, 0, Math.PI * 2); c.fill();
      c.strokeStyle = GOLD2; c.lineWidth = 7;
      c.beginPath(); c.arc(720, 1006, 62, 0, Math.PI * 2); c.stroke();
      posterStar8(c, 720, 1006, 48, GOLD);
      posterDiamond(c, 720, 1006, 16, "#B8543A");
      shadow(cx, gy + 24, 320);
      // sea waves + little ship + mountains on the parchment
      c.strokeStyle = "rgba(29,90,82,0.8)"; c.lineWidth = 8; c.lineCap = "round";
      [1010, 1050].forEach(function (wy) {
        c.beginPath();
        for (var wx2 = 310; wx2 < 560; wx2 += 50) {
          c.arc(wx2 + 25, wy, 25, Math.PI, 0);
        }
        c.stroke();
      });
      c.fillStyle = "#6E3A16";
      c.beginPath(); c.moveTo(400, 972); c.lineTo(500, 972); c.lineTo(474, 1010);
      c.lineTo(424, 1010); c.closePath(); c.fill();
      c.strokeStyle = "#5A3A1E"; c.lineWidth = 8;
      c.beginPath(); c.moveTo(450, 972); c.lineTo(450, 884); c.stroke();
      c.fillStyle = "#FFF6DE";
      c.beginPath(); c.moveTo(450, 884); c.lineTo(512, 946); c.lineTo(450, 946);
      c.closePath(); c.fill();
      c.strokeStyle = GOLD2; c.lineWidth = 4; c.stroke();
      c.fillStyle = "rgba(95,107,58,0.85)";
      [[330, 760], [392, 720]].forEach(function (mt) {
        c.beginPath(); c.moveTo(mt[0] - 52, 800); c.lineTo(mt[0], mt[1]);
        c.lineTo(mt[0] + 52, 800); c.closePath(); c.fill();
      });
      cloud(360, 610, 0.75, 0.5);
      sparkles([[820, 640], [270, 900]], 20);
    } else if (scene === "leaderboard") {
      ground();
      // trophy
      rays(cx, 740, 170, "rgba(255,233,168,0.55)");
      var tg = c.createLinearGradient(430, 0, 650, 0);
      tg.addColorStop(0, "#B98A2E"); tg.addColorStop(0.5, "#F0D894"); tg.addColorStop(1, "#B98A2E");
      c.fillStyle = tg;
      c.beginPath();
      c.moveTo(448, 622); c.lineTo(632, 622);
      c.quadraticCurveTo(632, 800, cx, 838);
      c.quadraticCurveTo(448, 800, 448, 622);
      c.closePath(); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 22;
      c.beginPath(); c.arc(432, 700, 62, Math.PI * 0.5, Math.PI * 1.5); c.stroke();
      c.beginPath(); c.arc(648, 700, 62, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
      posterStar8(c, cx, 716, 52, "#8A6A1F");
      c.fillStyle = tg; c.fillRect(516, 838, 48, 66);
      posterRR(c, 452, 904, 176, 40, 12); c.fill();
      // podium 2-1-3
      [[360, 1010, "٢", "#C0C8C4"], [540, 944, "١", GOLD], [720, 1044, "٣", "#C98A5A"]].forEach(function (pd) {
        c.fillStyle = pd[3]; posterRR(c, pd[0] - 104, pd[1], 208, gy - pd[1] + 26, 16); c.fill();
        c.strokeStyle = "rgba(90,58,30,0.7)"; c.lineWidth = 5;
        posterRR(c, pd[0] - 104, pd[1], 208, gy - pd[1] + 26, 16); c.stroke();
        c.fillStyle = "#123F3B"; c.font = "800 84px Tajawal, sans-serif";
        c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(pd[2], pd[0], pd[1] + 62);
      });
      shadow(cx, gy + 26, 340);
      // laurel branches flanking the trophy + confetti rain
      [-1, 1].forEach(function (sd) {
        for (var li2 = 0; li2 < 7; li2++) {
          var la = Math.PI * (0.62 + li2 * 0.11);
          var lx = cx + sd * (196 + Math.sin(li2 * 0.5) * 26);
          var ly2 = 980 - li2 * 56;
          c.save(); c.translate(lx, ly2); c.rotate(sd * (0.7 - li2 * 0.08));
          c.fillStyle = li2 % 2 ? "#7C9A4A" : "#5F8A3E";
          c.beginPath(); c.ellipse(sd * 34, 0, 46, 18, 0, 0, Math.PI * 2); c.fill();
          c.restore();
        }
      });
      confetti([[300, 600], [420, 560], [660, 560], [780, 610], [260, 730], [820, 740], [360, 1120], [720, 1120]]);
      sparkles([[330, 830], [750, 830]], 22);
    } else if (scene === "mosque" || scene === "friday") {
      var fri = scene === "friday";
      ground(); palm(238, gy + 8, 1, 0.95); palm(842, gy + 8, -1, 0.95);
      if (fri) { rays(cx, 640, 190); }
      var sg2 = c.createRadialGradient(cx, 640, 20, cx, 640, 190);
      sg2.addColorStop(0, "#FFF3D6"); sg2.addColorStop(1, fri ? "#E9B44C" : "#F2D492");
      c.fillStyle = sg2; c.beginPath(); c.arc(cx, 640, fri ? 150 : 118, 0, Math.PI * 2); c.fill();
      // central mud mosque: walls, teal dome, minaret, lit door/windows
      shadow(cx, gy + 26, 300);
      c.fillStyle = "#E7C48F"; c.fillRect(cx - 210, 900, 420, 252);
      c.strokeStyle = GOLD2; c.lineWidth = 6; c.strokeRect(cx - 210, 900, 420, 252);
      c.fillStyle = "#174F4A"; c.beginPath(); c.arc(cx, 900, 168, Math.PI, 0); c.closePath(); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 7; c.stroke();
      c.strokeStyle = GOLD; c.lineWidth = 9; c.lineCap = "round";
      c.beginPath(); c.moveTo(cx, 732); c.lineTo(cx, 668); c.stroke();
      posterStar8(c, cx, 646, 30, GOLD);
      c.fillStyle = "#DDBB82"; c.fillRect(cx + 238, 742, 62, 410);
      c.strokeStyle = GOLD2; c.lineWidth = 5; c.strokeRect(cx + 238, 742, 62, 410);
      c.fillStyle = "#174F4A"; c.beginPath();
      c.moveTo(cx + 226, 742); c.lineTo(cx + 269, 650); c.lineTo(cx + 312, 742); c.closePath(); c.fill();
      c.fillStyle = "#5A3A1E";
      c.beginPath(); c.moveTo(cx - 52, 1152); c.lineTo(cx - 52, 1010);
      c.quadraticCurveTo(cx, 958, cx + 52, 1010); c.lineTo(cx + 52, 1152); c.closePath(); c.fill();
      c.fillStyle = "rgba(255,233,168,0.98)";
      [-150, 150].forEach(function (dx) { c.fillRect(cx + dx - 22, 1000, 44, 66); });
      c.fillRect(cx + 255, 820, 28, 44);
      if (fri) { book(cx, gy + 34, 330, "#14524B"); }
      sparkles([[330, 620], [750, 600], [420, 540], [660, 540]], 22);
      birds([[380, 700], [700, 720]]);
    } else if (scene === "adhkar") {
      ground(); palm(238, gy + 8, 1, 0.95); palm(842, gy + 8, -1, 0.95);
      // sun / crescent over horizon
      rays(cx, 792, 168);
      var sg = c.createRadialGradient(cx, 792, 20, cx, 792, 168);
      sg.addColorStop(0, "#FFF3D6"); sg.addColorStop(0.7, "#FFE9A8"); sg.addColorStop(1, "#E9B44C");
      c.fillStyle = sg; c.beginPath(); c.arc(cx, 792, 140, 0, Math.PI * 2); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 7;
      c.beginPath(); c.arc(cx, 792, 140, 0, Math.PI * 2); c.stroke();
      // small crescent beside the sun (morning + evening)
      c.fillStyle = "#FFE9A8"; c.beginPath(); c.arc(cx + 232, 648, 46, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#1D5A52"; c.beginPath(); c.arc(cx + 256, 634, 40, 0, Math.PI * 2); c.fill();
      posterStar8(c, cx + 300, 596, 26, GOLD);
      // prayer beads arc
      for (var bi = 0; bi < 15; bi++) {
        var ba = Math.PI * (0.12 + bi * 0.054);
        var bx = cx + Math.cos(ba) * 272, by = 1010 - Math.sin(ba) * 120;
        c.fillStyle = bi % 2 ? GOLD : "#14524B";
        c.beginPath(); c.arc(bx, by, 27, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "rgba(255,243,214,0.8)"; c.lineWidth = 4;
        c.beginPath(); c.arc(bx, by, 27, 0, Math.PI * 2); c.stroke();
      }
      c.strokeStyle = GOLD; c.lineWidth = 8; c.lineCap = "round";
      c.beginPath(); c.moveTo(cx, 1052); c.lineTo(cx, 1128); c.stroke();
      posterDiamond(c, cx, 1150, 26, GOLD);
      shadow(cx, gy + 24, 280);
      book(cx, gy + 16, 400, "#14524B");
      // mosque silhouettes at both sides + extra stars
      [[252, 1], [828, -1]].forEach(function (ms) {
        c.fillStyle = "rgba(14,58,54,0.9)";
        c.fillRect(ms[0] - 62, 1006, 124, 150);
        c.beginPath(); c.arc(ms[0], 1006, 62, Math.PI, 0); c.closePath(); c.fill();
        c.fillRect(ms[0] + ms[1] * 66 - 11, 884, 22, 272);
        c.beginPath();
        c.moveTo(ms[0] + ms[1] * 66 - 20, 884); c.lineTo(ms[0] + ms[1] * 66, 820);
        c.lineTo(ms[0] + ms[1] * 66 + 20, 884); c.closePath(); c.fill();
        c.fillStyle = "rgba(255,233,168,0.95)";
        c.fillRect(ms[0] - 14, 1052, 28, 44);
        c.fillRect(ms[0] + ms[1] * 66 - 7, 916, 14, 26);
      });
      sparkles([[330, 620], [750, 620], [420, 560], [660, 560]], 22);
      birds([[380, 660], [700, 680]]);
    }
  }
  function drawLuxuryPoster(o) {
    if (window.ATHAR_ICONS) { var _strip = window.ATHAR_ICONS.strip;
      ["eyebrow","title","subtitle","plaque","cta","code"].forEach(function (k) {
        if (o[k]) o[k] = _strip(o[k]); });
      if (o.lines) o.lines = o.lines.map(_strip); }
    o = o || {};
    var W = 1080, H = 1920;
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var c = cv.getContext("2d");
    var ar = LANG !== "en";
    var GOLD = "#D9B45C", GOLD2 = "#C79A3B", CREAM = "#F7EED8";
    // night-teal gradient + gold glow + vignette
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0D3531"); g.addColorStop(0.45, "#174F4A");
    g.addColorStop(0.8, "#0F3B37"); g.addColorStop(1, "#082622");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    var glow = c.createRadialGradient(540, 760, 60, 540, 760, 780);
    glow.addColorStop(0, "rgba(217,180,92,0.34)");
    glow.addColorStop(0.6, "rgba(217,180,92,0.10)");
    glow.addColorStop(1, "rgba(217,180,92,0)");
    c.fillStyle = glow; c.fillRect(0, 0, W, H);
    // faint geometric lattice of eight-point stars (two scales)
    c.save(); c.globalAlpha = 0.055;
    for (var gy = 90; gy < H; gy += 150)
      for (var gx = 90 + ((gy / 150) % 2) * 75; gx < W; gx += 150)
        posterStar8(c, gx, gy, 44, GOLD);
    c.globalAlpha = 0.04;
    for (var gy2 = 165; gy2 < H; gy2 += 150)
      for (var gx2 = 165 + ((gy2 / 150) % 2) * 75; gx2 < W; gx2 += 150)
        posterDiamond(c, gx2, gy2, 13, GOLD);
    c.restore();
    // diagonal light beams + a giant faint arch silhouette behind all
    c.save(); c.globalAlpha = 0.07; c.fillStyle = "#FFE9A8";
    [[-260, 0, 240], [760, 0, 200]].forEach(function (bm) {
      c.beginPath(); c.moveTo(bm[0], bm[1]); c.lineTo(bm[0] + bm[2], bm[1]);
      c.lineTo(bm[0] + bm[2] + 620, H); c.lineTo(bm[0] + 620, H);
      c.closePath(); c.fill();
    });
    c.globalAlpha = 0.1; c.strokeStyle = GOLD; c.lineWidth = 3;
    c.beginPath();
    c.moveTo(96, 1760); c.lineTo(96, 760);
    c.quadraticCurveTo(96, 300, 540, 300);
    c.quadraticCurveTo(984, 300, 984, 760); c.lineTo(984, 1760);
    c.stroke();
    c.restore();
    // gold dust drifting over the whole poster
    var dustSeed = 246813579;
    function drnd() { dustSeed = (dustSeed * 1103515245 + 12345) % 2147483648; return dustSeed / 2147483648; }
    for (var di = 0; di < 130; di++) {
      c.save(); c.globalAlpha = 0.12 + drnd() * 0.5; c.fillStyle = "#E9CE8A";
      c.beginPath(); c.arc(drnd() * W, drnd() * H, 1 + drnd() * 2.4, 0, Math.PI * 2);
      c.fill(); c.restore();
    }
    // distant city silhouette along the bottom, behind the footer
    c.save(); c.globalAlpha = 0.16; c.fillStyle = "#04150F";
    c.fillRect(0, 1818, W, 102);
    [[120, 90], [300, 130], [520, 80], [760, 140], [960, 95]].forEach(function (dm) {
      c.beginPath(); c.arc(dm[0], 1826, dm[1] * 0.62, Math.PI, 0); c.closePath(); c.fill();
      c.fillRect(dm[0] - dm[1] * 0.62, 1826, dm[1] * 1.24, 94);
    });
    [[210, 210], [640, 250], [880, 190]].forEach(function (mn) {
      c.fillRect(mn[0] - 13, 1826 - mn[1], 26, mn[1] + 94);
      c.beginPath(); c.moveTo(mn[0] - 24, 1826 - mn[1]);
      c.lineTo(mn[0], 1826 - mn[1] - 66); c.lineTo(mn[0] + 24, 1826 - mn[1]);
      c.closePath(); c.fill();
    });
    c.restore();
    // vignette: darkened edges pull the eye to the centre
    var vig = c.createRadialGradient(540, 920, 420, 540, 960, 1180);
    vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(2,16,13,0.55)");
    c.fillStyle = vig; c.fillRect(0, 0, W, H);
    // seeded stars
    var seed = 987654321;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    for (var si = 0; si < 170; si++) {
      var sx = rnd() * W, sy = rnd() * H * 0.72, sr = 1 + rnd() * 2.6;
      c.save(); c.globalAlpha = 0.25 + rnd() * 0.7; c.fillStyle = "#FFF3D6";
      c.beginPath(); c.arc(sx, sy, sr, 0, Math.PI * 2); c.fill(); c.restore();
    }
    // crescent moon with halo, top corner
    var mx = ar ? 150 : 930, my = 168;
    var halo = c.createRadialGradient(mx, my, 8, mx, my, 130);
    halo.addColorStop(0, "rgba(255,233,168,0.55)"); halo.addColorStop(1, "rgba(255,233,168,0)");
    c.fillStyle = halo; c.fillRect(mx - 140, my - 140, 280, 280);
    c.fillStyle = "#FFE9A8"; c.beginPath(); c.arc(mx, my, 46, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#0E3833"; c.beginPath(); c.arc(mx + 26, my - 14, 40, 0, Math.PI * 2); c.fill();
    posterStar8(c, mx + 78, my - 52, 17, GOLD);
    // ornamental double border + corner medallions
    var bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#E9CE8A"); bg.addColorStop(0.5, GOLD2); bg.addColorStop(1, "#8A6A1F");
    c.strokeStyle = bg; c.lineWidth = 9; c.strokeRect(34, 34, W - 68, H - 68);
    c.strokeStyle = "rgba(217,180,92,0.65)"; c.lineWidth = 2.5;
    c.strokeRect(58, 58, W - 116, H - 116);
    [[58, 58], [W - 58, 58], [58, H - 58], [W - 58, H - 58]].forEach(function (p) {
      posterStar8(c, p[0], p[1], 30, GOLD);
      posterDiamond(c, p[0], p[1], 11, "#174F4A");
    });
    posterDiamond(c, 540, 34, 17, GOLD); posterDiamond(c, 540, H - 34, 17, GOLD);
    // third hairline frame + diamond studs down both sides + corner arcs
    c.strokeStyle = "rgba(217,180,92,0.32)"; c.lineWidth = 1.6;
    c.strokeRect(74, 74, W - 148, H - 148);
    for (var stud = 260; stud < H - 200; stud += 196) {
      posterDiamond(c, 34, stud, 10, GOLD);
      posterDiamond(c, W - 34, stud, 10, GOLD);
    }
    [[58, 58, 0], [W - 58, 58, Math.PI / 2], [W - 58, H - 58, Math.PI],
     [58, H - 58, Math.PI * 1.5]].forEach(function (ca) {
      c.strokeStyle = "rgba(233,206,138,0.8)"; c.lineWidth = 3.5;
      c.beginPath(); c.arc(ca[0], ca[1], 52, ca[2], ca[2] + Math.PI / 2); c.stroke();
      c.beginPath(); c.arc(ca[0], ca[1], 68, ca[2], ca[2] + Math.PI / 2); c.stroke();
    });
    c.textAlign = "center"; c.textBaseline = "middle";
    // eyebrow in an ornamental pill + title + subtitle
    var eyebrow = o.eyebrow || (ar ? "نور الأولين يقدّم · أَثَر" : "NOOR AL-AWWALEEN · ATHAR");
    c.font = "700 40px Tajawal, sans-serif";
    var ew = c.measureText(eyebrow).width + 120;
    c.fillStyle = "rgba(217,180,92,0.13)";
    posterRR(c, 540 - ew / 2, 104, ew, 68, 34); c.fill();
    c.strokeStyle = "rgba(217,180,92,0.75)"; c.lineWidth = 2.5;
    posterRR(c, 540 - ew / 2, 104, ew, 68, 34); c.stroke();
    posterDiamond(c, 540 - ew / 2 + 34, 138, 11, GOLD);
    posterDiamond(c, 540 + ew / 2 - 34, 138, 11, GOLD);
    c.fillStyle = GOLD;
    c.fillText(eyebrow, 540, 140);
    c.save();
    c.shadowColor = "rgba(0,0,0,0.5)"; c.shadowBlur = 20; c.shadowOffsetY = 6;
    var titleGrad = c.createLinearGradient(0, 180, 0, 360);
    titleGrad.addColorStop(0, "#FFF9E8"); titleGrad.addColorStop(0.55, CREAM);
    titleGrad.addColorStop(1, "#E9CE8A");
    c.fillStyle = titleGrad;
    var titleLines = posterWrap(c, o.title || "", 850, "700 88px Amiri, serif");
    var titleSize = titleLines.length > 1 ? 66 : 88;
    if (titleLines.length > 1)
      titleLines = posterWrap(c, o.title || "", 850, "700 66px Amiri, serif");
    c.font = "700 " + titleSize + "px Amiri, serif";
    titleLines.forEach(function (l, i) {
      c.fillText(l, 540, 232 + i * (titleSize + 14));
    });
    c.restore();
    var subY = 232 + titleLines.length * (titleSize + 14) + 8;
    if (o.subtitle) {
      posterWrap(c, o.subtitle, 820, "600 44px Tajawal, sans-serif").slice(0, 1)
        .forEach(function (l) {
          var ss = posterFit(c, l, 820, 44, "600", "Tajawal, sans-serif");
          var sw2 = c.measureText(l).width + 84;
          var sy2 = Math.min(subY, 398);
          c.fillStyle = "rgba(247,238,216,0.1)";
          posterRR(c, 540 - sw2 / 2, sy2 - 36, sw2, 72, 36); c.fill();
          c.strokeStyle = "rgba(233,217,174,0.45)"; c.lineWidth = 2;
          posterRR(c, 540 - sw2 / 2, sy2 - 36, sw2, 72, 36); c.stroke();
          c.fillStyle = "#F3E6C4"; c.font = "600 " + ss + "px Tajawal, sans-serif";
          c.fillText(l, 540, sy2 + 2);
        });
    }
    // divider ornament
    var divY = 452;
    c.strokeStyle = "rgba(217,180,92,0.8)"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(250, divY); c.lineTo(486, divY);
    c.moveTo(594, divY); c.lineTo(830, divY); c.stroke();
    c.strokeStyle = "rgba(217,180,92,0.4)"; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(280, divY + 11); c.lineTo(486, divY + 11);
    c.moveTo(594, divY + 11); c.lineTo(800, divY + 11); c.stroke();
    posterDiamond(c, 232, divY, 11, GOLD); posterDiamond(c, 848, divY, 11, GOLD);
    posterStar8(c, 540, divY, 27, GOLD);
    posterDiamond(c, 540, divY, 10, "#174F4A");
    // ---- arched scene window ----
    var ax = 140, aw = 800, atop = 500, abot = o.word ? 1080 : 1196;
    function archPath() {
      c.beginPath();
      c.moveTo(ax, abot); c.lineTo(ax, atop + 300);
      c.quadraticCurveTo(ax, atop, 540, atop);
      c.quadraticCurveTo(ax + aw, atop, ax + aw, atop + 300);
      c.lineTo(ax + aw, abot); c.closePath();
    }
    // outer glow + drop shadow so the arch lifts off the background
    c.save();
    c.shadowColor = "rgba(0,0,0,0.55)"; c.shadowBlur = 46; c.shadowOffsetY = 18;
    c.fillStyle = "#0B2E2A"; archPath(); c.fill();
    c.restore();
    c.save();
    c.shadowColor = "rgba(217,180,92,0.5)"; c.shadowBlur = 34;
    c.strokeStyle = "rgba(217,180,92,0.85)"; c.lineWidth = 5; archPath(); c.stroke();
    c.restore();
    c.save(); archPath(); c.clip();
    var skyPalettes = {
      benefit: ["#14424E", "#1F6656", "#9A7A38", "#D98E4A"],
      dailyword: ["#102E3E", "#1F6656", "#A87E3E", "#E09A3E"],
      adhkar: ["#1B3A5E", "#2A5A6E", "#C98A4A", "#E9A84C"],
      battle: ["#2A2440", "#4A3450", "#8A5A35", "#B96A30"],
      speed: ["#123A52", "#1D5A6E", "#8A6A35", "#CF7F2A"],
      leaderboard: ["#1B2E52", "#274E5E", "#9A7A38", "#D9A44C"],
      atlas: ["#14424E", "#1F6656", "#A87E3E", "#D98E4A"]
    };
    var pal = skyPalettes[o.scene] || ["#123F4D", "#1D5A52", "#8A6A35", "#CF7F2A"];
    var sky = c.createLinearGradient(0, atop, 0, abot);
    sky.addColorStop(0, pal[0]); sky.addColorStop(0.55, pal[1]);
    sky.addColorStop(0.82, pal[2]); sky.addColorStop(1, pal[3]);
    c.fillStyle = sky; c.fillRect(ax, atop, aw, abot - atop);
    for (var s2 = 0; s2 < 90; s2++) {
      c.save(); c.globalAlpha = 0.3 + rnd() * 0.7; c.fillStyle = "#FFF3D6";
      c.beginPath(); c.arc(ax + rnd() * aw, atop + rnd() * 380, 1 + rnd() * 2.2, 0, Math.PI * 2);
      c.fill(); c.restore();
    }
    // distant skyline silhouette + clouds + birds (depth layer)
    c.save(); c.globalAlpha = 0.32; c.fillStyle = "#0A2E2A";
    [[250, 70], [430, 96], [640, 76], [830, 100]].forEach(function (dm2) {
      c.beginPath(); c.arc(dm2[0], 1016, dm2[1], Math.PI, 0); c.closePath(); c.fill();
      c.fillRect(dm2[0] - dm2[1], 1016, dm2[1] * 2, 120);
    });
    [[340, 250], [740, 290]].forEach(function (mn2) {
      c.fillRect(mn2[0] - 11, 1016 - mn2[1], 22, mn2[1] + 120);
      c.beginPath(); c.moveTo(mn2[0] - 20, 1016 - mn2[1]);
      c.lineTo(mn2[0], 1016 - mn2[1] - 58); c.lineTo(mn2[0] + 20, 1016 - mn2[1]);
      c.closePath(); c.fill();
    });
    c.restore();
    c.save(); c.globalAlpha = 0.16; c.fillStyle = "#F7EED8";
    [[330, 640, 52], [400, 652, 38], [700, 610, 46], [762, 624, 34]].forEach(function (cl) {
      c.beginPath(); c.arc(cl[0], cl[1], cl[2], 0, Math.PI * 2); c.fill();
    });
    c.restore();
    c.save(); c.strokeStyle = "rgba(247,238,216,0.7)"; c.lineWidth = 5; c.lineCap = "round";
    [[420, 660], [500, 630], [640, 655]].forEach(function (bd) {
      c.beginPath();
      c.moveTo(bd[0] - 22, bd[1]); c.quadraticCurveTo(bd[0] - 7, bd[1] - 14, bd[0], bd[1]);
      c.quadraticCurveTo(bd[0] + 7, bd[1] - 14, bd[0] + 22, bd[1]); c.stroke();
    });
    c.restore();
    // dunes layers
    [["rgba(138,90,40,0.55)", 1010, 90], ["rgba(190,125,55,0.8)", 1080, 80],
     ["#E0A34E", 1150, 70]].forEach(function (d) {
      c.fillStyle = d[0]; c.beginPath();
      c.moveTo(ax, abot); c.lineTo(ax, d[1]);
      c.bezierCurveTo(ax + 220, d[1] - d[2], ax + 430, d[1] + d[2] * 0.5, ax + 600, d[1] - 20);
      c.bezierCurveTo(ax + 720, d[1] - 60, ax + aw - 40, d[1] + 30, ax + aw, d[1] - 10);
      c.lineTo(ax + aw, abot); c.closePath(); c.fill();
    });
    if (!o.scene || o.scene === "village") {
    // mosque silhouette with minaret, right back
    c.fillStyle = "#0E3A36";
    c.fillRect(690, 900, 210, 250);
    c.beginPath(); c.arc(795, 900, 105, Math.PI, 0); c.closePath(); c.fill();
    c.fillRect(878, 700, 40, 450);
    c.fillRect(862, 820, 72, 26);
    c.beginPath(); c.moveTo(862, 700); c.lineTo(898, 596); c.lineTo(934, 700); c.closePath(); c.fill();
    c.fillStyle = GOLD; c.beginPath(); c.arc(795, 782, 13, 0, Math.PI * 2); c.fill();
    c.fillRect(792, 760, 6, 24);
    c.fillStyle = "rgba(255,233,168,0.92)";
    [[730, 960], [782, 960], [834, 960], [756, 1040], [808, 1040]].forEach(function (wn) {
      c.beginPath(); c.moveTo(wn[0], wn[1] + 52); c.lineTo(wn[0], wn[1] + 14);
      c.arc(wn[0] + 13, wn[1] + 14, 13, Math.PI, 0); c.lineTo(wn[0] + 26, wn[1] + 52);
      c.closePath(); c.fill();
    });
    c.fillRect(886, 740, 24, 40);
    // neighbour houses
    [[235, 1130, 150, "#A85424"], [905, 1150, 120, "#8A4A1E"]].forEach(function (hh) {
      c.fillStyle = hh[3];
      c.fillRect(hh[0] - hh[2] / 2, hh[1] - hh[2] * 0.78, hh[2], hh[2] * 0.78);
      c.fillStyle = "#6E3A16";
      c.fillRect(hh[0] - hh[2] / 2 - 10, hh[1] - hh[2] * 0.78 - 20, hh[2] + 20, 22);
      c.fillStyle = "#FFE9A8"; c.fillRect(hh[0] - 17, hh[1] - 72, 34, 44);
    });
    // courtyard + garden
    c.fillStyle = "rgba(74,92,44,0.95)";
    c.beginPath(); c.ellipse(500, 1168, 330, 62, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#E9D9AE";
    c.beginPath(); c.ellipse(500, 1180, 240, 44, 0, 0, Math.PI * 2); c.fill();
    // hero house
    var hx = 500, hy = 1176, hw = 380, hh2 = 330;
    var wall = c.createLinearGradient(hx - hw / 2, 0, hx + hw / 2, 0);
    wall.addColorStop(0, "#B96A30"); wall.addColorStop(0.5, "#D98E4A"); wall.addColorStop(1, "#A85424");
    c.fillStyle = wall; c.fillRect(hx - hw / 2, hy - hh2, hw, hh2);
    c.strokeStyle = "rgba(122,74,28,0.9)"; c.lineWidth = 5;
    c.strokeRect(hx - hw / 2, hy - hh2, hw, hh2);
    c.fillStyle = "#7A4A1E"; c.fillRect(hx - hw / 2, hy - 46, hw, 46);
    c.fillStyle = "#8A4A1E"; c.fillRect(hx - hw / 2 - 22, hy - hh2 - 30, hw + 44, 34);
    c.fillStyle = GOLD2; c.fillRect(hx - hw / 2 - 22, hy - hh2 + 4, hw + 44, 7);
    // dome + finial crescent
    var dome = c.createLinearGradient(hx - 150, 0, hx + 150, 0);
    dome.addColorStop(0, "#14524B"); dome.addColorStop(0.5, "#1F7264"); dome.addColorStop(1, "#0F4038");
    c.fillStyle = dome;
    c.beginPath(); c.arc(hx, hy - hh2 - 26, 148, Math.PI, 0); c.closePath(); c.fill();
    c.strokeStyle = "rgba(217,180,92,0.75)"; c.lineWidth = 4;
    c.beginPath(); c.arc(hx, hy - hh2 - 26, 148, Math.PI, 0); c.stroke();
    c.strokeStyle = GOLD; c.lineWidth = 7;
    c.beginPath(); c.moveTo(hx, hy - hh2 - 174); c.lineTo(hx, hy - hh2 - 216); c.stroke();
    c.fillStyle = GOLD; c.beginPath(); c.arc(hx, hy - hh2 - 232, 21, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#174F4A"; c.beginPath(); c.arc(hx + 11, hy - hh2 - 240, 17, 0, Math.PI * 2); c.fill();
    // flag on the roof
    if (o.flag) {
      c.strokeStyle = "#5A3A1E"; c.lineWidth = 9;
      c.beginPath(); c.moveTo(hx + 138, hy - hh2 - 26); c.lineTo(hx + 138, hy - hh2 - 240); c.stroke();
      c.font = "104px sans-serif"; c.textAlign = "left";
      c.fillText(o.flag, hx + 150, hy - hh2 - 192);
      c.textAlign = "center";
    }
    // arched glowing door + latticed windows
    var doorG = c.createLinearGradient(0, hy - 220, 0, hy);
    doorG.addColorStop(0, "#FFE9A8"); doorG.addColorStop(1, "#C98A3B");
    c.fillStyle = doorG;
    c.beginPath(); c.moveTo(hx - 58, hy); c.lineTo(hx - 58, hy - 150);
    c.arc(hx, hy - 150, 58, Math.PI, 0); c.lineTo(hx + 58, hy); c.closePath(); c.fill();
    c.strokeStyle = "#6E3A16"; c.lineWidth = 6; c.stroke();
    c.beginPath(); c.moveTo(hx, hy - 208); c.lineTo(hx, hy); c.stroke();
    [[-148, -268], [92, -268]].forEach(function (wn) {
      c.fillStyle = "#FFE9A8"; c.fillRect(hx + wn[0], hy + wn[1], 56, 76);
      c.strokeStyle = "#6E3A16"; c.lineWidth = 5;
      c.strokeRect(hx + wn[0], hy + wn[1], 56, 76);
      c.beginPath();
      c.moveTo(hx + wn[0] + 28, hy + wn[1]); c.lineTo(hx + wn[0] + 28, hy + wn[1] + 76);
      c.moveTo(hx + wn[0], hy + wn[1] + 38); c.lineTo(hx + wn[0] + 56, hy + wn[1] + 38);
      c.stroke();
    });
    // stone path to the door, flower beds, low fence, wall pattern
    c.fillStyle = "rgba(247,238,216,0.9)";
    [[500, 1186, 62], [496, 1152, 48], [504, 1124, 36]].forEach(function (st2) {
      c.beginPath(); c.ellipse(st2[0], st2[1], st2[2], st2[2] * 0.3, 0, 0, Math.PI * 2); c.fill();
    });
    [[330, 1146], [380, 1168], [640, 1150], [690, 1170], [300, 1176], [724, 1180]].forEach(function (fl2, i) {
      c.fillStyle = i % 2 ? "#C96F4A" : "#E9B44C";
      c.beginPath(); c.arc(fl2[0], fl2[1], 12, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#FFF3D6";
      c.beginPath(); c.arc(fl2[0], fl2[1], 5, 0, Math.PI * 2); c.fill();
    });
    c.strokeStyle = "rgba(90,58,30,0.9)"; c.lineWidth = 7; c.lineCap = "round";
    [1108, 1132].forEach(function (fy) {
      c.beginPath(); c.moveTo(206, fy); c.lineTo(330, fy);
      c.moveTo(672, fy); c.lineTo(800, fy); c.stroke();
    });
    for (var fx = 216; fx <= 330; fx += 28) {
      c.beginPath(); c.moveTo(fx, 1096); c.lineTo(fx, 1144); c.stroke();
      c.beginPath(); c.moveTo(fx + 466, 1096); c.lineTo(fx + 466, 1144); c.stroke();
    }
    c.save(); c.globalAlpha = 0.16; c.fillStyle = "#7A4A1E";
    for (var wy2 = hy - hh2 + 36; wy2 < hy - 60; wy2 += 44)
      for (var wx3 = hx - hw / 2 + 30; wx3 < hx + hw / 2 - 10; wx3 += 52)
        posterDiamond(c, wx3, wy2, 9, "#7A4A1E");
    c.restore();
    [[hx - 120, hy - 230], [hx + 120, hy - 230], [hx, hy - 120]].forEach(function (hg) {
      var hgl = c.createRadialGradient(hg[0], hg[1], 4, hg[0], hg[1], 96);
      hgl.addColorStop(0, "rgba(255,214,120,0.4)"); hgl.addColorStop(1, "rgba(255,214,120,0)");
      c.fillStyle = hgl; c.fillRect(hg[0] - 100, hg[1] - 100, 200, 200);
    });
    // palms
    [[215, 1170, 1], [800, 1160, -1]].forEach(function (pp) {
      c.strokeStyle = "#5A3A1E"; c.lineWidth = 15; c.lineCap = "round";
      c.beginPath(); c.moveTo(pp[0], pp[1]);
      c.quadraticCurveTo(pp[0] + 14 * pp[2], pp[1] - 140, pp[0] + 34 * pp[2], pp[1] - 228);
      c.stroke();
      c.strokeStyle = "#4E6338"; c.lineWidth = 13;
      for (var fi = 0; fi < 7; fi++) {
        var fa = Math.PI * (0.05 + fi * 0.15);
        c.beginPath(); c.moveTo(pp[0] + 34 * pp[2], pp[1] - 228);
        c.quadraticCurveTo(
          pp[0] + 34 * pp[2] + Math.cos(fa) * 92 * pp[2], pp[1] - 228 - Math.sin(fa) * 82,
          pp[0] + 34 * pp[2] + Math.cos(fa) * 148 * pp[2], pp[1] - 188 - Math.sin(fa) * 52);
        c.stroke();
      }
      c.fillStyle = "#C98A3B";
      c.beginPath(); c.arc(pp[0] + 26 * pp[2], pp[1] - 216, 11, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(pp[0] + 44 * pp[2], pp[1] - 210, 10, 0, Math.PI * 2); c.fill();
    });
    } else if (o.word) {
      // word poster: scene compressed into the shorter arch so the
      // parchment text card below gets its full height
      c.save(); c.translate(540, atop); c.scale(0.94, 0.8); c.translate(-540, -atop);
      posterScene(c, o.scene, GOLD, GOLD2, CREAM);
      c.restore();
    } else {
      posterScene(c, o.scene, GOLD, GOLD2, CREAM);
    }
    // hanging lanterns with glow
    [[268, 640], [812, 640]].forEach(function (ln) {
      var lg = c.createRadialGradient(ln[0], ln[1] + 44, 4, ln[0], ln[1] + 44, 92);
      lg.addColorStop(0, "rgba(255,214,120,0.75)"); lg.addColorStop(1, "rgba(255,214,120,0)");
      c.fillStyle = lg; c.fillRect(ln[0] - 96, ln[1] - 52, 192, 192);
      c.strokeStyle = GOLD2; c.lineWidth = 4;
      c.beginPath(); c.moveTo(ln[0], ln[1] - 70); c.lineTo(ln[0], ln[1]); c.stroke();
      c.fillStyle = "#8A6A1F";
      c.beginPath(); c.moveTo(ln[0] - 26, ln[1] + 8); c.lineTo(ln[0] + 26, ln[1] + 8);
      c.lineTo(ln[0] + 18, ln[1] + 74); c.lineTo(ln[0] - 18, ln[1] + 74); c.closePath(); c.fill();
      c.fillStyle = "#FFE9A8";
      c.beginPath(); c.moveTo(ln[0] - 17, ln[1] + 16); c.lineTo(ln[0] + 17, ln[1] + 16);
      c.lineTo(ln[0] + 12, ln[1] + 66); c.lineTo(ln[0] - 12, ln[1] + 66); c.closePath(); c.fill();
      posterDiamond(c, ln[0], ln[1] + 92, 10, GOLD);
      // lantern cap, side ribs and tassel
      c.fillStyle = GOLD2;
      c.beginPath(); c.moveTo(ln[0] - 30, ln[1] + 10); c.lineTo(ln[0], ln[1] - 22);
      c.lineTo(ln[0] + 30, ln[1] + 10); c.closePath(); c.fill();
      c.strokeStyle = "rgba(138,106,31,0.9)"; c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(ln[0], ln[1] + 14); c.lineTo(ln[0], ln[1] + 70); c.stroke();
      c.strokeStyle = GOLD2; c.lineWidth = 4;
      c.beginPath(); c.moveTo(ln[0], ln[1] + 100); c.lineTo(ln[0], ln[1] + 126); c.stroke();
      posterStar8(c, ln[0], ln[1] + 140, 12, GOLD);
    });
    // inner top light + bottom shade for depth inside the arch
    var innerTop = c.createLinearGradient(0, atop, 0, atop + 340);
    innerTop.addColorStop(0, "rgba(255,243,214,0.2)"); innerTop.addColorStop(1, "rgba(255,243,214,0)");
    c.fillStyle = innerTop; c.fillRect(ax, atop, aw, 340);
    var innerBot = c.createLinearGradient(0, abot - 220, 0, abot);
    innerBot.addColorStop(0, "rgba(20,12,4,0)"); innerBot.addColorStop(1, "rgba(20,12,4,0.34)");
    c.fillStyle = innerBot; c.fillRect(ax, abot - 220, aw, 220);
    c.restore();
    // arch gold frame (double)
    c.strokeStyle = bg; c.lineWidth = 8; archPath(); c.stroke();
    c.save(); c.translate(540, 0); c.scale(0.972, 1); c.translate(-540, 0);
    c.strokeStyle = "rgba(217,180,92,0.55)"; c.lineWidth = 2.5; archPath(); c.stroke();
    c.restore();
    // icon medallion overlapping arch base
    if (o.icon) {
      var mr = o.word ? 62 : 84;
      // rays behind the medallion
      c.save(); c.strokeStyle = "rgba(217,180,92,0.65)"; c.lineWidth = 7; c.lineCap = "round";
      for (var ri = 0; ri < 16; ri++) {
        var ra = ri * Math.PI / 8;
        c.beginPath();
        c.moveTo(540 + Math.cos(ra) * (mr + 8), abot + Math.sin(ra) * (mr + 8));
        c.lineTo(540 + Math.cos(ra) * (mr + 32), abot + Math.sin(ra) * (mr + 32));
        c.stroke();
      }
      c.restore();
      c.save();
      c.shadowColor = "rgba(0,0,0,0.5)"; c.shadowBlur = 26; c.shadowOffsetY = 8;
      var mg = c.createRadialGradient(512, abot - 34, 10, 540, abot, 92);
      mg.addColorStop(0, "#F6E3AC"); mg.addColorStop(0.6, "#D9B45C"); mg.addColorStop(1, "#9A7422");
      c.fillStyle = mg; c.beginPath(); c.arc(540, abot, mr, 0, Math.PI * 2); c.fill();
      c.restore();
      c.strokeStyle = "rgba(122,90,18,0.9)"; c.lineWidth = 3;
      c.beginPath(); c.arc(540, abot, mr, 0, Math.PI * 2); c.stroke();
      var mg2 = c.createRadialGradient(540, abot - 30, 8, 540, abot, 72);
      mg2.addColorStop(0, "#1F6656"); mg2.addColorStop(1, "#0B2E2A");
      c.fillStyle = mg2; c.beginPath(); c.arc(540, abot, mr - 16, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "rgba(233,206,138,0.85)"; c.lineWidth = 2.5;
      c.beginPath(); c.arc(540, abot, mr - 16, 0, Math.PI * 2); c.stroke();
      if (window.ATHAR_ICONS) window.ATHAR_ICONS.draw(c, o.icon, 540, abot,
        o.word ? 66 : 90, "#F2D492");
      else posterStar8(c, 540, abot, 34, GOLD);
      posterStar8(c, 540 - mr - 26, abot - mr + 22, 15, GOLD);
      posterStar8(c, 540 + mr + 26, abot - mr + 22, 15, GOLD);
    }
    if (o.word) {
      c.save(); c.direction = ar ? "rtl" : "ltr";
      // Parchment card: full word + source + action, fixed slots so
      // nothing can overlap (card 1174-1654, footer CTA at 1736).
      var cy0 = 1174, ch = 480;
      var cardG = c.createLinearGradient(110, cy0, 970, cy0 + ch);
      cardG.addColorStop(0, "#FFF9E8"); cardG.addColorStop(0.55, "#F7EBC8");
      cardG.addColorStop(1, "#EED9A8");
      c.save(); c.shadowColor = "rgba(0,0,0,0.5)"; c.shadowBlur = 34; c.shadowOffsetY = 12;
      c.fillStyle = cardG; posterRR(c, 110, cy0, 860, ch, 44); c.fill(); c.restore();
      c.strokeStyle = bg; c.lineWidth = 6; posterRR(c, 110, cy0, 860, ch, 44); c.stroke();
      c.strokeStyle = "rgba(122,90,18,0.55)"; c.lineWidth = 2.5;
      posterRR(c, 130, cy0 + 18, 820, ch - 36, 34); c.stroke();
      // faint star lattice on the parchment
      c.save(); posterRR(c, 110, cy0, 860, ch, 44); c.clip();
      c.globalAlpha = 0.07;
      for (var wy = cy0 + 70; wy < cy0 + ch; wy += 110)
        for (var wx = 190 + ((wy / 110) % 2) * 55; wx < 950; wx += 110)
          posterStar8(c, wx, wy, 30, GOLD2);
      c.globalAlpha = 1;
      var sheen = c.createLinearGradient(110, cy0, 760, cy0 + ch);
      sheen.addColorStop(0, "rgba(255,255,255,0.5)");
      sheen.addColorStop(0.4, "rgba(255,255,255,0.05)");
      sheen.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = sheen;
      c.beginPath(); c.moveTo(110, cy0 + ch); c.lineTo(470, cy0);
      c.lineTo(700, cy0); c.lineTo(340, cy0 + ch); c.closePath(); c.fill();
      c.restore();
      [[150, cy0 + 40], [930, cy0 + 40], [150, cy0 + ch - 40], [930, cy0 + ch - 40]]
        .forEach(function (cp) {
          posterStar8(c, cp[0], cp[1], 19, GOLD2);
          posterDiamond(c, cp[0], cp[1], 7, "#174F4A");
        });
      posterStar8(c, 540, cy0, 21, GOLD);
      posterDiamond(c, 540, cy0, 8, "#174F4A");
      // the word itself, auto-sized to fit 1-4 lines
      var quoted = ar ? "«" + o.word.text + "»" : "“" + o.word.text + "”";
      var wSize = 40, wLines = [];
      [84, 76, 68, 60, 54, 48, 44, 40].forEach(function (sz) {
        if (wLines.length) return;
        var ls = posterWrapAll(c, quoted, 740, "700 " + sz + "px Amiri, serif");
        var maxL = sz >= 60 ? 2 : (sz >= 48 ? 3 : 4);
        if (ls.length <= maxL || sz === 40) { wSize = sz; wLines = ls.slice(0, 4); }
      });
      var wLH = Math.round(wSize * 1.3);
      c.save();
      c.shadowColor = "rgba(122,90,18,0.35)"; c.shadowBlur = 3; c.shadowOffsetY = 2;
      c.fillStyle = "#123F3B"; c.font = "700 " + wSize + "px Amiri, serif";
      wLines.forEach(function (l, i) {
        c.fillText(l, 540, 1306 + (i - (wLines.length - 1) / 2) * wLH);
      });
      c.restore();
      // source
      c.fillStyle = "#7A5A12";
      posterFit(c, o.word.source, 740, 42, "800", "Tajawal, sans-serif");
      c.fillText(o.word.source, 540, 1432);
      var srcW = c.measureText(o.word.source).width;
      posterDiamond(c, 540 - srcW / 2 - 42, 1432, 10, GOLD2);
      posterDiamond(c, 540 + srcW / 2 + 42, 1432, 10, GOLD2);
      // divider
      c.strokeStyle = "rgba(122,90,18,0.65)"; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(300, 1468); c.lineTo(500, 1468);
      c.moveTo(580, 1468); c.lineTo(780, 1468); c.stroke();
      posterStar8(c, 540, 1468, 17, GOLD2);
      posterDiamond(c, 540, 1468, 6, "#FFF9E8");
      // action label + action
      c.fillStyle = "#14524B"; c.font = "800 38px Tajawal, sans-serif";
      c.fillText(o.word.actionLabel, 540, 1506);
      var aSize = 34, aLines = [];
      [42, 38, 34].forEach(function (sz) {
        if (aLines.length) return;
        var ls = posterWrapAll(c, o.word.action, 740, "700 " + sz + "px Tajawal, sans-serif");
        if (ls.length <= (sz >= 38 ? 2 : 3) || sz === 34) { aSize = sz; aLines = ls.slice(0, 3); }
      });
      var aLH = Math.round(aSize * 1.28);
      c.fillStyle = "#26362F"; c.font = "700 " + aSize + "px Tajawal, sans-serif";
      aLines.forEach(function (l, i) {
        c.fillText(l, 540, 1582 + (i - (aLines.length - 1) / 2) * aLH);
      });
      c.restore();
    } else {
    // gold plaque
    var py = 1304;
    var pg = c.createLinearGradient(110, py, 970, py + 138);
    pg.addColorStop(0, "#E9CE8A"); pg.addColorStop(0.5, "#D9B45C"); pg.addColorStop(1, "#B98A2E");
    c.save(); c.shadowColor = "rgba(0,0,0,0.4)"; c.shadowBlur = 24; c.shadowOffsetY = 8;
    c.fillStyle = pg; posterRR(c, 110, py, 860, 138, 40); c.fill(); c.restore();
    c.strokeStyle = "rgba(122,90,18,0.85)"; c.lineWidth = 3;
    posterRR(c, 126, py + 13, 828, 102, 30); c.stroke();
    // top shine streak + bevel light/shade edges
    c.save(); posterRR(c, 110, py, 860, 138, 40); c.clip();
    var shine = c.createLinearGradient(110, py, 700, py + 138);
    shine.addColorStop(0, "rgba(255,255,255,0.4)");
    shine.addColorStop(0.45, "rgba(255,255,255,0.06)");
    shine.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = shine;
    c.beginPath(); c.moveTo(110, py + 138); c.lineTo(430, py);
    c.lineTo(640, py); c.lineTo(320, py + 138); c.closePath(); c.fill();
    c.fillStyle = "rgba(255,249,232,0.55)"; c.fillRect(110, py, 860, 5);
    c.fillStyle = "rgba(90,58,10,0.4)"; c.fillRect(110, py + 133, 860, 5);
    c.restore();
    posterDiamond(c, 168, py + 64, 15, "#7A5A12");
    posterDiamond(c, 912, py + 64, 15, "#7A5A12");
    posterStar8(c, 540, py - 2, 17, GOLD);
    c.save();
    c.shadowColor = "rgba(255,249,232,0.55)"; c.shadowBlur = 2; c.shadowOffsetY = 2;
    c.fillStyle = "#123F3B";
    posterFit(c, o.plaque || "", 700, 80, "800", "Tajawal, sans-serif");
    c.fillText(o.plaque || "", 540, py + 67);
    c.restore();
    // detail lines (fixed slots above the footer reserve)
    var ly = py + 182;
    (o.lines || []).slice(0, 2).forEach(function (l) {
      if (!l) return;
      c.fillStyle = CREAM;
      posterFit(c, l, 800, 48, "700", "Tajawal, sans-serif");
      c.save();
      c.shadowColor = "rgba(0,0,0,0.45)"; c.shadowBlur = 10; c.shadowOffsetY = 3;
      c.fillText(l, 540, ly);
      c.restore();
      var lw = c.measureText(l).width;
      posterDiamond(c, 540 - lw / 2 - 44, ly, 10, GOLD);
      posterDiamond(c, 540 + lw / 2 + 44, ly, 10, GOLD);
      ly += 58;
    });
    // XP chip
    if (o.xp) {
      var chip = "⭐ +" + o.xp + " XP";
      c.font = "800 46px Tajawal, sans-serif";
      var cw = c.measureText(chip).width + 80;
      c.save();
      c.shadowColor = "rgba(217,180,92,0.45)"; c.shadowBlur = 22;
      var chipG = c.createLinearGradient(540 - cw / 2, ly - 16, 540 + cw / 2, ly + 56);
      chipG.addColorStop(0, "#E9CE8A"); chipG.addColorStop(0.5, "#D9B45C");
      chipG.addColorStop(1, "#B98A2E");
      c.fillStyle = chipG;
      posterRR(c, 540 - cw / 2, ly - 16, cw, 72, 36); c.fill();
      c.restore();
      c.strokeStyle = "rgba(122,90,18,0.9)"; c.lineWidth = 3;
      posterRR(c, 540 - cw / 2, ly - 16, cw, 72, 36); c.stroke();
      c.fillStyle = "#123F3B"; c.fillText(chip, 540, ly + 22);
      ly += 84;
    }
    }
    // Footer (no website link on posters — @nooralawwaleen leads to
    // the bio): fixed balanced slots CTA 1712, code/ornament 1800,
    // username 1858 — no gap where the link used to be, no overlap.
    var userY = 1858;
    var codeY = o.code ? 1800 : null;
    var ctaY = 1712;
    if (o.cta) {
      var ctaSize = posterFit(c, o.cta, 720, 58, "700", "Amiri, serif");
      var ctaW = c.measureText(o.cta).width;
      c.strokeStyle = "rgba(217,180,92,0.75)"; c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(540 - ctaW / 2 - 118, ctaY); c.lineTo(540 - ctaW / 2 - 34, ctaY);
      c.moveTo(540 + ctaW / 2 + 34, ctaY); c.lineTo(540 + ctaW / 2 + 118, ctaY);
      c.stroke();
      posterDiamond(c, 540 - ctaW / 2 - 136, ctaY, 10, GOLD);
      posterDiamond(c, 540 + ctaW / 2 + 136, ctaY, 10, GOLD);
      c.save();
      c.shadowColor = "rgba(217,180,92,0.4)"; c.shadowBlur = 16;
      c.fillStyle = "#E9CE8A"; c.font = "700 " + ctaSize + "px Amiri, serif";
      c.fillText(o.cta, 540, ctaY);
      c.restore();
    }
    if (o.code) {
      c.fillStyle = CREAM;
      posterFit(c, o.code, 880, 44, "700", "Tajawal, sans-serif");
      c.fillText(o.code, 540, codeY);
    }
    if (!o.code) {
      // ornamental divider fills the middle slot when there is no code
      c.strokeStyle = "rgba(217,180,92,0.7)"; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(330, 1800); c.lineTo(492, 1800);
      c.moveTo(588, 1800); c.lineTo(750, 1800); c.stroke();
      posterStar8(c, 540, 1800, 19, GOLD);
      posterDiamond(c, 540, 1800, 7, "#174F4A");
      posterDiamond(c, 306, 1800, 9, GOLD);
      posterDiamond(c, 774, 1800, 9, GOLD);
    }
    c.fillStyle = GOLD; c.font = "700 48px Tajawal, sans-serif";
    c.fillText("@nooralawwaleen", 540, userY);
    var userW = c.measureText("@nooralawwaleen").width;
    posterStar8(c, 540 - userW / 2 - 46, userY, 15, GOLD);
    posterStar8(c, 540 + userW / 2 + 46, userY, 15, GOLD);
    return cv;
  }
  function downloadPosterBlob(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function shareLuxuryPoster(opts, name, text, meta) {
    track("share_click", "story:" + (meta || "poster"));
    var go = function () {
      var cv = drawLuxuryPoster(opts);
      cv.toBlob(function (blob) {
        if (!blob) return;
        var file = null;
        try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
        if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
          navigator.share({ files: [file], title: opts.title || "أَثَر | ATHAR", text: text || "" })
            .then(function () { toast(t("story_hint")); },
                  function (err) {
                    if (err && err.name === "AbortError") return; // user closed the sheet
                    downloadPosterBlob(blob, name); toast(t("story_saved_hint"));
                  });
        } else {
          downloadPosterBlob(blob, name); toast(t("story_saved_hint"));
        }
      }, "image/png");
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go, go);
    else go();
  }
  // Village house poster on the shared luxury template.
  function drawStoryPoster(house) {
    return drawLuxuryPoster(villagePosterOpts(house));
  }
  function villagePosterOpts(house) {
    var bits = [districtLabel(house.district)];
    if (house.country_code) bits.push(countryLabel(house.country_code));
    if (house.founding) bits.push(t("village_founding"));
    if (isFirst100(house)) bits.push(t("village_first100"));
    return {
      icon: "🏠", scene: "village",
      title: LANG !== "en" ? "قرية أَثَر" : "Athar Village",
      subtitle: t("village_story_title"),
      plaque: "@" + house.username,
      lines: [bits.join("  ·  ")],
      cta: t("village_story_cta"),
      code: t("village_story_hint") + " 🔑",
      flag: house.country_code ? flagEmoji(house.country_code) : null
    };
  }
  function shareStoryPoster(house) {
    if (!house || !house.username) return;
    shareLuxuryPoster(villagePosterOpts(house),
      "athar-village-" + house.username + ".png",
      t("village_share_text") + " " + villageUrl(house.username), "village");
  }
  function downloadStoryPoster(blob, name) { downloadPosterBlob(blob, name); }
  function closeVillageSheet() {
    var sheet = $("#villageSheet"); if (!sheet) return;
    sheet.classList.add("hidden"); sheet.classList.remove("mosque-sheet", "house-sheet");
    villageSelected = null; villageSelectedPremium = null; villageGuidePlace = null;
    if (typeof mosqueTimer !== "undefined" && mosqueTimer) {
      clearInterval(mosqueTimer); mosqueTimer = null;
    }
    history.replaceState(null, "", "#/village");
    drawVillage(0);
  }
  function openVillageSheet(house) {
    villageSelected = house; villageSelectedPremium = null; villageGuidePlace = null;
    var sheet = $("#villageSheet"); if (!sheet) return;
    var isNoorHouse = house.username === "nooralawwaleen";
    var title = isNoorHouse ? t("village_noor_house")
      : (house.display_name && house.display_name !== house.username
        ? house.display_name
        : fmt(t("village_house_of"), null, null, null, house.username));
    var joined = house.created_at
      ? new Date(house.created_at).toLocaleDateString(LANG === "en" ? "en-GB" : "ar-EG",
          { year: "numeric", month: "long", day: "numeric" })
      : null;
    var share = t("village_share_text") + " " + villageUrl(house.username);
    var honour = [house.founding ? t("village_founding") : "",
      isFirst100(house) ? t("village_first100") : ""].filter(Boolean).join(" · ");
    var meta = [fmt(t("village_house_no"), null, null, house.plot_index),
      districtLabel(house.district),
      house.country_code ? countryLabel(house.country_code) : "",
      joined ? t("village_joined") + " " + joined : ""].filter(Boolean).join(" · ");
    sheet.innerHTML =
      '<button class="close village-sheet-close" id="villageSheetClose" type="button" aria-label="' +
        esc(t("close_label")) + '">✕</button>' +
      '<div class="house-head"><h3>🏠 ' + esc(title) + "</h3>" +
      '<a class="house-user" dir="ltr" target="_blank" rel="noopener" ' +
        'href="https://www.instagram.com/' + esc(house.username) + '">@' +
        esc(house.username) + "</a></div>" +
      '<p class="house-meta">' + esc(meta) +
      (honour ? ' <span class="badge village-founding">' + esc(honour) + "</span>" : "") +
      (house.reserved ? ' <span class="badge village-reserved">' +
        esc(t("village_reserved_badge")) + "</span>" : "") +
      "</p>" +
      houseLadderHtml(house) +
      houseWordHtml(house) +
      '<div class="share-row share-icon-row">' +
      '<a class="btn gold icon-btn" id="villageWa" target="_blank" rel="noopener" href="https://wa.me/?text=' +
        encodeURIComponent(share) + '" aria-label="' + esc(t("share_wa")) +
        '" title="' + esc(t("share_wa")) + '">💬</a>' +
      '<button class="btn icon-btn" id="villageCopy" type="button" aria-label="' +
        esc(t("copy_link")) + '" title="' + esc(t("copy_link")) + '">🔗</button>' +
      '<button class="btn gold icon-btn" id="villageStory" type="button" aria-label="' +
        esc(t("village_story_btn")) + '" title="' + esc(t("village_story_btn")) +
        '">📸</button></div>' +
      '<div class="share-row"><button class="btn" id="villageInvite" type="button">' +
      esc(t("village_invite_btn")) + "</button></div>" +
      majlisHtml(house) +
      villageOwnerHtml(house) +
      '<p class="village-msg ok hidden" id="villageFlagMsg" role="status"></p>';
    sheet.classList.remove("mosque-sheet");
    sheet.classList.add("house-sheet");
    sheet.classList.remove("hidden"); sheet.scrollTop = 0;
    $("#villageSheetClose").onclick = closeVillageSheet;
    var hsBtn = $("#houseStyleSave");
    if (hsBtn) hsBtn.onclick = function () {
      hsBtn.disabled = true;
      saveHouseStyle(house).then(function (ok) {
        hsBtn.disabled = false;
        var m = $("#houseStyleMsg"); if (!m) return;
        m.textContent = ok
          ? (LANG === "en" ? "✅ Saved — your house changed in the village."
             : "✅ انحفظ — تغيّر بيتك في القرية.")
          : (LANG === "en" ? "Could not save yet — try again shortly."
             : "ما انحفظ بعد — جرّب بعد شوي.");
        m.classList.toggle("err", !ok); m.classList.remove("hidden");
      });
    };
    var flagBtn = $("#villageFlagBtn");
    if (flagBtn) flagBtn.onclick = function () {
      var code = $("#villageSheetCountry").value || null;
      setHouseFlag(house.username, code).then(function (ok) {
        var msg = $("#villageFlagMsg");
        if (!msg) return;
        msg.textContent = ok
          ? (code ? fmt(t("village_flag_set"), null, null, null, countryLabel(code)) : "")
          : t("village_flag_denied");
        msg.classList.toggle("err", !ok);
        msg.classList.toggle("hidden", !msg.textContent);
      });
    };
    var bindBtn = $("#villageBindBtn");
    if (bindBtn) bindBtn.onclick = function () {
      var codeInp = $("#villageSheetCode");
      var code = codeInp ? codeInp.value.trim() : "";
      if (!code) {
        var m0 = $("#villageFlagMsg");
        if (m0) { m0.textContent = t("village_code_needed");
          m0.classList.add("err"); m0.classList.remove("hidden"); }
        if (codeInp) codeInp.focus();
        return;
      }
      bindBtn.disabled = true;
      var sel = $("#villageSheetCountry");
      bindVillageHouse(house.username, sel ? sel.value || null : null, code)
        .then(function (res) {
          var msg = $("#villageFlagMsg");
          if (res && res.code_ok === false) {
            bindBtn.disabled = false;
            if (msg) { msg.textContent = t("village_code_wrong");
              msg.classList.add("err"); msg.classList.remove("hidden"); }
            return;
          }
          if (res && res.owner_ok) {
            openVillageSheet(findHouse(house.username) || house);
            msg = $("#villageFlagMsg");
            if (msg) {
              msg.textContent = t("village_bound_ok");
              msg.classList.remove("hidden");
            }
          } else if (msg) {
            bindBtn.disabled = false;
            msg.textContent = t("village_bind_taken");
            msg.classList.add("err"); msg.classList.remove("hidden");
            if (findHouse(house.username)) {
              findHouse(house.username).owner_bound = true;
            }
          }
        });
    };
    var inviteBtn = $("#villageInvite");
    if (inviteBtn) inviteBtn.onclick = function () {
      var text = t("village_invite_text") + " " + villageUrl(house.username);
      track("village_invite", house.username);
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else copyText(text, "copy:village-invite");
    };
    bindMajlis(house);
    fetchHouseParticipation(house);
    $("#villageWa").onclick = function () { track("share_click", "whatsapp:village"); };
    $("#villageCopy").onclick = function () { copyText(share, "copy:village"); };
    $("#villageStory").onclick = function () { shareStoryPoster(house); };
    var hwStory = $("#houseWordStory");
    if (hwStory) hwStory.onclick = function () {
      shareDailyWordPoster(todayBenefit(), "house-word");
    };
    var hwBtn = $("#houseWordDone");
    if (hwBtn) hwBtn.onclick = function () {
      if (award("benefit-" + dayKey(0), 5, t("r_benefit"))) {
        toast(t("benefit_done"));
      }
      track("benefit_done", "house-word");
      renderBenefit(); renderWird();
      openVillageSheet(findHouse(house.username) || house);
    };
  }
  // ----- Athar Mosque: Dubai prayer times + daily adhkar -----
  // Local astronomical calculation, UAE/Dubai method: Fajr & Isha at
  // 18.2 degrees, Asr standard (Shafi'i) shadow, Dubai coordinates
  // 25.2048/55.2708, UTC+4, official-style minute offsets
  // (sunrise -3, dhuhr/asr/maghrib +3). No external service/key.
  var mosqueTimer = null, mosqueAdhkarOpen = false;
  function dubaiNow() {
    var parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai",
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit",
      minute: "2-digit", second: "2-digit", hourCycle: "h23",
      weekday: "short" }).formatToParts(new Date());
    var o = {}; parts.forEach(function (x) { o[x.type] = x.value; });
    var wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[o.weekday];
    return { y: +o.year, m: +o.month, d: +o.day, weekday: wd,
      mins: (+o.hour) * 60 + (+o.minute) + (+o.second) / 60 };
  }
  function prayerTimesDubai(y, m, d) {
    var lat = 25.2048, lon = 55.2708, tz = 4;
    function fix(a, n) { return a - n * Math.floor(a / n); }
    function dtr(x) { return x * Math.PI / 180; }
    function rtd(x) { return x * 180 / Math.PI; }
    var yy = y, mm = m;
    if (mm <= 2) { yy -= 1; mm += 12; }
    var A = Math.floor(yy / 100), B = 2 - A + Math.floor(A / 4);
    var jd = Math.floor(365.25 * (yy + 4716)) + Math.floor(30.6001 * (mm + 1)) +
      d + B - 1524.5 - lon / (15 * 24);
    function sun(j) {
      var D = j - 2451545;
      var g = fix(357.529 + 0.98560028 * D, 360);
      var q = fix(280.459 + 0.98564736 * D, 360);
      var L = fix(q + 1.915 * Math.sin(dtr(g)) + 0.020 * Math.sin(dtr(2 * g)), 360);
      var e = 23.439 - 0.00000036 * D;
      var RA = fix(rtd(Math.atan2(Math.cos(dtr(e)) * Math.sin(dtr(L)),
        Math.cos(dtr(L)))) / 15, 24);
      return { decl: rtd(Math.asin(Math.sin(dtr(e)) * Math.sin(dtr(L)))),
        eqt: q / 15 - RA };
    }
    var times = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 15, maghrib: 18, isha: 19 };
    for (var iter = 0; iter < 2; iter++) {
      var out = {};
      Object.keys(times).forEach(function (k) {
        var sp = sun(jd + times[k] / 24), noon = 12 - sp.eqt;
        if (k === "dhuhr") { out[k] = noon; return; }
        var ang = k === "asr"
          ? -rtd(Math.atan(1 / (1 + Math.tan(dtr(Math.abs(lat - sp.decl))))))
          : (k === "sunrise" || k === "maghrib") ? 0.833 : 18.2;
        var cosH = (-Math.sin(dtr(ang)) - Math.sin(dtr(lat)) * Math.sin(dtr(sp.decl))) /
          (Math.cos(dtr(lat)) * Math.cos(dtr(sp.decl)));
        var H = rtd(Math.acos(Math.max(-1, Math.min(1, cosH)))) / 15;
        out[k] = (k === "fajr" || k === "sunrise") ? noon - H : noon + H;
      });
      times = out;
    }
    var off = { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 };
    Object.keys(times).forEach(function (k) {
      times[k] = fix(times[k] + tz - lon / 15 + (off[k] || 0) / 60, 24) * 60;
    });
    return times;
  }
  function fmtClock(mins) {
    var m = Math.round(mins) % 1440, h = Math.floor(m / 60), mm = m % 60;
    var ar = LANG !== "en";
    var suf = ar ? (h < 12 ? " ص" : " م") : (h < 12 ? " AM" : " PM");
    var h12 = h % 12 || 12;
    return h12 + ":" + (mm < 10 ? "0" : "") + mm + suf;
  }
  // Sourced adhkar/dua by weekday (Dubai). Book names only.
  var MOSQUE_DAYS = [
    [ // Sunday
      { ar: "رضيتُ بالله ربًّا، وبالإسلام دينًا، وبمحمدٍ ﷺ نبيًّا", en: "I am pleased with Allah as Lord, Islam as religion, and Muhammad ﷺ as Prophet", n: 3, src: "سنن أبي داود والترمذي" },
      { ar: "حسبي الله لا إله إلا هو، عليه توكلت وهو رب العرش العظيم", en: "Allah suffices me; there is no god but Him. In Him I trust, Lord of the Mighty Throne", n: 7, src: "سنن أبي داود" },
      { ar: "اللهم بك أصبحنا وبك أمسينا، وبك نحيا وبك نموت وإليك النشور", en: "O Allah, by You we enter morning and evening, by You we live and die, and to You is the resurrection", n: 1, src: "سنن أبي داود والترمذي" }],
    [ // Monday
      { ar: "سيد الاستغفار: اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك…", en: "The chief supplication for forgiveness: O Allah, You are my Lord, none has the right to be worshipped but You…", n: 1, src: "صحيح البخاري" },
      { ar: "اللهم صلِّ على محمد وعلى آل محمد كما صليت على إبراهيم…", en: "O Allah, send blessings upon Muhammad and the family of Muhammad as You blessed Ibrahim…", n: 10, src: "صحيح مسلم" },
      { ar: "يا حي يا قيوم برحمتك أستغيث، أصلح لي شأني كله", en: "O Ever-Living, O Sustainer, by Your mercy I seek help; rectify all my affairs", n: 1, src: "سنن الترمذي" }],
    [ // Tuesday
      { ar: "بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم", en: "In the name of Allah, with whose name nothing on earth or in heaven can harm; He is the All-Hearing, All-Knowing", n: 3, src: "سنن أبي داود والترمذي" },
      { ar: "أعوذ بكلمات الله التامات من شر ما خلق", en: "I seek refuge in Allah's perfect words from the evil of what He created", n: 3, src: "صحيح مسلم" },
      { ar: "اللهم إني أعوذ بك من الهم والحزن، والعجز والكسل", en: "O Allah, I seek refuge in You from worry and grief, incapacity and laziness", n: 1, src: "صحيح البخاري" }],
    [ // Wednesday
      { ar: "سبحان الله وبحمده، سبحان الله العظيم", en: "Glory be to Allah and praise Him; glory be to Allah the Magnificent", n: 33, src: "صحيح البخاري ومسلم" },
      { ar: "لا حول ولا قوة إلا بالله", en: "There is no might nor power except with Allah", n: 33, src: "صحيح البخاري ومسلم" },
      { ar: "ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار", en: "Our Lord, give us good in this world and good in the Hereafter, and shield us from the punishment of the Fire", n: 1, src: "سورة البقرة · صحيح البخاري ومسلم" }],
    [ // Thursday
      { ar: "أستغفر الله وأتوب إليه", en: "I seek Allah's forgiveness and repent to Him", n: 100, src: "صحيح مسلم" },
      { ar: "اللهم إني أسألك العفو والعافية في الدنيا والآخرة", en: "O Allah, I ask You for pardon and well-being in this world and the Hereafter", n: 1, src: "سنن أبي داود والترمذي" },
      { ar: "يا مقلب القلوب ثبت قلبي على دينك", en: "O Turner of hearts, keep my heart firm upon Your religion", n: 1, src: "سنن الترمذي" }],
    [ // Friday
      { ar: "📖 اقرأ سورة الكهف — نورٌ لك ما بين الجمعتين", en: "📖 Read Surah Al-Kahf — a light for you between the two Fridays", n: 1, src: "المستدرك للحاكم" },
      { ar: "اللهم صلِّ وسلِّم على نبينا محمد ﷺ — أكثروا من الصلاة عليّ يوم الجمعة", en: "Send abundant blessings upon the Prophet ﷺ on Friday", n: 100, src: "سنن أبي داود" },
      { ar: "🤲 تحرَّ ساعة الإجابة آخر ساعة بعد العصر وادعُ لنفسك وأهلك", en: "🤲 Seek the hour of answered dua in the last hour after Asr", n: 1, src: "صحيح البخاري ومسلم · سنن أبي داود" },
      { ar: "ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار", en: "Our Lord, give us good in this world and good in the Hereafter, and shield us from the punishment of the Fire", n: 1, src: "سورة البقرة · صحيح البخاري ومسلم" }],
    [ // Saturday
      { ar: "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير", en: "None has the right to be worshipped but Allah alone, without partner; His is the dominion and praise, and He is over all things capable", n: 10, src: "صحيح البخاري ومسلم" },
      { ar: "سبحان الله وبحمده", en: "Glory be to Allah and praise Him", n: 100, src: "صحيح مسلم" },
      { ar: "اللهم إني أسألك علمًا نافعًا، ورزقًا طيبًا، وعملًا متقبلًا", en: "O Allah, I ask You for beneficial knowledge, pure provision, and accepted deeds", n: 1, src: "سنن ابن ماجه" }]
  ];
  function mosqueDay() {
    var now = dubaiNow();
    return { now: now, items: MOSQUE_DAYS[now.weekday], friday: now.weekday === 5 };
  }
  function mosqueCountsKey(now) {
    return "athar-mosque-" + now.y + "-" + now.m + "-" + now.d;
  }
  function mosqueCounts(now) {
    try { return JSON.parse(localStorage.getItem(mosqueCountsKey(now)) || "[]"); }
    catch (e) { return []; }
  }
  function mosquePrayerState() {
    var now = dubaiNow();
    var times = prayerTimesDubai(now.y, now.m, now.d);
    var order = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
    var prayers = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
    var current = null, next = null;
    prayers.forEach(function (k) {
      if (now.mins >= times[k] && now.mins < times[k] + 20) current = k;
      if (!next && times[k] > now.mins) next = { k: k, at: times[k], tomorrow: false };
    });
    if (!next) {
      var tm = new Date(Date.UTC(now.y, now.m - 1, now.d + 1));
      var tt = prayerTimesDubai(tm.getUTCFullYear(), tm.getUTCMonth() + 1, tm.getUTCDate());
      next = { k: "fajr", at: tt.fajr + 1440, tomorrow: true };
    }
    return { now: now, times: times, order: order, current: current, next: next };
  }
  function prayerLabel(k, friday) {
    var names = t("prayer_names");
    if (k === "dhuhr" && friday) return names.jumuah;
    return names[k];
  }

  // ----- Village Guest (ضيف القرية): weekly Sahabi at the mosque -----
  // Rotates every Monday (Dubai date). Week of Mon 2026-12-14 = Salman.
  // Sourced story card + one question, +10 XP once per week via award().
  var VILLAGE_GUESTS = [
    { id: "salman", icon: "🌴",
      nameAr: "سلمان الفارسي رضي الله عنه", nameEn: "Salman al-Farsi (may Allah be pleased with him)",
      storyAr: "ترك سلمان بلاده فارس باحثًا عن الحق، وتنقّل بين الرهبان حتى وصل إلى المدينة وأسلم. ويوم الخندق أشار على النبي ﷺ بحفر خندق حول المدينة، فكانت فكرته سببًا في حمايتها.",
      storyEn: "Salman left Persia searching for the truth, travelling between monks until he reached Madinah and embraced Islam. At the Battle of the Trench he advised the Prophet ﷺ to dig a trench around Madinah, and his idea helped protect the city.",
      qAr: "ما الاقتراح الذي قدّمه سلمان يوم الخندق؟",
      qEn: "What did Salman suggest at the Battle of the Trench?",
      optsAr: ["حفر خندق حول المدينة", "بناء سور من الطين", "الخروج لقتال قريش في الصحراء"],
      optsEn: ["Digging a trench around Madinah", "Building a mud wall", "Marching out to fight Quraysh in the desert"],
      correct: 0, src: "سيرة ابن هشام · سير أعلام النبلاء للذهبي" },
    { id: "bilal", icon: "🕌",
      nameAr: "بلال بن رباح رضي الله عنه", nameEn: "Bilal ibn Rabah (may Allah be pleased with him)",
      storyAr: "عُذّب بلال في مكة لأنه أسلم، فكان يردّد: «أحدٌ أحد». وبعد الهجرة صار أول مؤذن في الإسلام، يرفع الأذان بصوته من فوق مسجد النبي ﷺ في المدينة.",
      storyEn: "Bilal was tortured in Makkah for embracing Islam, repeating: 'Ahad, Ahad' (One, One). After the Hijrah he became the first mu'adhdhin in Islam, calling the adhan from atop the Prophet's Mosque in Madinah.",
      qAr: "من أول مؤذن في الإسلام؟",
      qEn: "Who was the first mu'adhdhin in Islam?",
      optsAr: ["زيد بن حارثة", "بلال بن رباح", "عمار بن ياسر"],
      optsEn: ["Zayd ibn Harithah", "Bilal ibn Rabah", "Ammar ibn Yasir"],
      correct: 1, src: "سيرة ابن هشام · سير أعلام النبلاء للذهبي" },
    { id: "suhayb", icon: "🏺",
      nameAr: "صهيب الرومي رضي الله عنه", nameEn: "Suhayb ar-Rumi (may Allah be pleased with him)",
      storyAr: "لما أراد صهيب الهجرة إلى المدينة اعترضته قريش، فدلّهم على مكان ماله في مكة وترك لهم ثروته كلها مقابل أن يخلّوا سبيله، وهاجر بدينه.",
      storyEn: "When Suhayb wanted to migrate to Madinah, Quraysh stopped him, so he told them where his wealth was in Makkah and left them all of it in exchange for letting him go, migrating with his faith.",
      qAr: "ماذا ترك صهيب لقريش ليهاجر إلى المدينة؟",
      qEn: "What did Suhayb leave to Quraysh so he could migrate to Madinah?",
      optsAr: ["بيته فقط", "حصانه وسيفه", "ماله وثروته كلها"],
      optsEn: ["Only his house", "His horse and sword", "All his wealth"],
      correct: 2, src: "سيرة ابن هشام · سير أعلام النبلاء للذهبي" },
    { id: "abubakr", icon: "🌙",
      nameAr: "أبو بكر الصديق رضي الله عنه", nameEn: "Abu Bakr as-Siddiq (may Allah be pleased with him)",
      storyAr: "رافق أبو بكر النبي ﷺ في الهجرة إلى المدينة، واختبأ معه في غار ثور، فقال له النبي ﷺ: «لا تحزن إن الله معنا»، وذكره الله في القرآن ثاني اثنين إذ هما في الغار.",
      storyEn: "Abu Bakr accompanied the Prophet ﷺ on the Hijrah to Madinah and hid with him in the cave of Thawr, where the Prophet ﷺ told him: 'Do not grieve; Allah is with us.' Allah mentioned him in the Quran as the second of two in the cave.",
      qAr: "من صاحب النبي ﷺ في غار ثور؟",
      qEn: "Who was the Prophet's ﷺ companion in the cave of Thawr?",
      optsAr: ["عمر بن الخطاب", "أبو بكر الصديق", "علي بن أبي طالب"],
      optsEn: ["Umar ibn al-Khattab", "Abu Bakr as-Siddiq", "Ali ibn Abi Talib"],
      correct: 1, src: "سورة التوبة · سيرة ابن هشام" }
  ];
  var guestOpen = true, guestWrong = false;
  function villageGuest() {
    var now = dubaiNow();
    var today = Date.UTC(now.y, now.m - 1, now.d);
    var anchor = Date.UTC(2026, 11, 14); // Monday: Salman week
    var week = Math.floor((today - anchor) / (7 * 86400000));
    var idx = ((week % VILLAGE_GUESTS.length) + VILLAGE_GUESTS.length) % VILLAGE_GUESTS.length;
    var monday = new Date(anchor + week * 7 * 86400000);
    var key = "guest-" + monday.getUTCFullYear() + "-" +
      String(monday.getUTCMonth() + 1).padStart(2, "0") + "-" +
      String(monday.getUTCDate()).padStart(2, "0");
    return { guest: VILLAGE_GUESTS[idx], key: key };
  }
  function villageGuestHtml() {
    var vg = villageGuest(), g = vg.guest, ar = LANG !== "en";
    var done = !!state.awarded[vg.key];
    var opts = (ar ? g.optsAr : g.optsEn).map(function (o, i) {
      var cls = "btn guest-opt" + (done && i === g.correct ? " correct" : "");
      return '<button class="' + cls + '" type="button" data-guest-opt="' + i + '"' +
        (done ? " disabled" : "") + ">" + esc(o) + "</button>";
    }).join("");
    return '<details class="mosque-adhkar guest-card" id="villageGuest"' +
      (guestOpen ? " open" : "") + "><summary>" + g.icon + " " +
      esc(t("guest_h")) + ": " + esc(ar ? g.nameAr : g.nameEn) + "</summary>" +
      '<p class="muted guest-sub">' + esc(t("guest_sub")) + "</p>" +
      '<p class="guest-story">' + esc(ar ? g.storyAr : g.storyEn) + "</p>" +
      '<p class="guest-source">' + esc(fmt(t("guest_source"), null, null, null, g.src)) + "</p>" +
      '<p class="guest-q">' + esc(t("guest_q_h")) + " " + esc(ar ? g.qAr : g.qEn) + "</p>" +
      '<div class="guest-opts">' + opts + "</div>" +
      (done ? '<p class="guest-state done">' + esc(t("guest_done")) + "</p>"
        : guestWrong ? '<p class="guest-state wrong">' + esc(t("guest_wrong")) + "</p>" : "") +
      "</details>";
  }
  function mosqueSheetHtml() {
    var st = mosquePrayerState(), day = mosqueDay();
    var counts = mosqueCounts(day.now);
    var remain = Math.max(0, Math.round(st.next.at - st.now.mins));
    var rh = Math.floor(remain / 60), rm = remain % 60;
    var remainTxt = LANG !== "en"
      ? (rh ? rh + " س " : "") + rm + " د"
      : (rh ? rh + "h " : "") + rm + "m";
    var status = st.current
      ? fmt(t("mosque_iqama"), null, null, null,
          prayerLabel(st.current, day.friday))
      : fmt(t("mosque_next"), remainTxt, null, null, prayerLabel(st.next.k, day.friday));
    var grid = st.order.map(function (k) {
      var cls = "mosque-prayer" + (st.current === k ? " now" :
        (!st.current && st.next.k === k && !st.next.tomorrow ? " next" : ""));
      return '<div class="' + cls + '"><span>' + esc(prayerLabel(k, day.friday)) +
        "</span><strong>" + esc(fmtClock(st.times[k])) + "</strong></div>";
    }).join("");
    var items = day.items.map(function (it, i) {
      var c = Math.min(counts[i] || 0, it.n), done = c >= it.n;
      return '<div class="mosque-dhikr' + (done ? " done" : "") + '">' +
        "<p>" + esc(LANG !== "en" ? it.ar : it.en) + "</p>" +
        '<div class="mosque-dhikr-row"><small>' + esc(it.src) + "</small>" +
        '<button class="btn mosque-count" type="button" data-mosque-count="' + i + '">' +
        (done ? "✅ " : "") + c + " / " + it.n + "</button></div></div>";
    }).join("");
    return '<button class="close village-sheet-close" id="villageSheetClose" type="button" aria-label="' +
      esc(t("close_label")) + '">✕</button>' +
      "<h3>🕌 " + esc(t("village_mosque_name")) + "</h3>" +
      '<p class="mosque-status">' + esc(status) + "</p>" +
      '<div class="mosque-grid" aria-label="' + esc(t("mosque_prayer_h")) + '">' + grid + "</div>" +
      '<p class="muted mosque-note">' + esc(t("mosque_prayer_note")) + "</p>" +
      '<details class="mosque-adhkar" id="mosqueAdhkar"' +
        (mosqueAdhkarOpen ? " open" : "") + "><summary>" +
        esc(day.friday ? t("mosque_friday_h") :
          fmt(t("mosque_day_h"), null, null, null, t("day_names")[day.now.weekday])) +
        "</summary>" + items + "</details>" + villageGuestHtml() +
      '<div class="share-row mosque-story-row"><button class="btn gold" id="mosqueStory" type="button">' +
      esc(t("mosque_story")) + "</button></div>";
  }
  function shareMosquePoster() {
    var day = mosqueDay(), st = mosquePrayerState();
    var title = day.friday
      ? (LANG !== "en" ? "جمعة مباركة 🌙" : "Blessed Friday 🌙")
      : (LANG !== "en" ? "أذكار يوم " + t("day_names")[day.now.weekday]
         : t("day_names")[day.now.weekday] + " Adhkar");
    shareLuxuryPoster({
      icon: day.friday ? "🌙" : "🕌",
      scene: day.friday ? "friday" : "mosque",
      title: title,
      subtitle: t("mosque_poster_sub"),
      plaque: prayerLabel(st.next.k, day.friday) + " · " +
        fmtClock(st.next.at % 1440),
      lines: day.items.slice(0, 2).map(function (it) {
        return LANG !== "en" ? it.ar : it.en;
      }),
      cta: t("mosque_poster_cta")
    }, day.friday ? "athar-friday.png" : "athar-mosque-day.png",
      title + " — " + t("mosque_poster_sub"), day.friday ? "friday" : "mosque");
  }
  function openMosqueSheet() {
    villageSelected = null; villageSelectedPremium = null; villageGuidePlace = "mosque";
    var sheet = $("#villageSheet"); if (!sheet) return;
    sheet.classList.remove("house-sheet"); sheet.classList.add("mosque-sheet");
    sheet.innerHTML = mosqueSheetHtml();
    sheet.classList.remove("hidden"); sheet.scrollTop = 0;
    function bind() {
      var close = $("#villageSheetClose");
      if (close) close.onclick = closeVillageSheet;
      sheet.querySelectorAll("[data-mosque-count]").forEach(function (btn) {
        btn.onclick = function () {
          var day = mosqueDay(), i = +btn.dataset.mosqueCount;
          var counts = mosqueCounts(day.now);
          counts[i] = Math.min((counts[i] || 0) + 1, day.items[i].n);
          try { localStorage.setItem(mosqueCountsKey(day.now), JSON.stringify(counts)); } catch (e) {}
          track("mosque_dhikr", String(day.now.weekday));
          var stp = sheet.scrollTop;
          sheet.innerHTML = mosqueSheetHtml(); bind(); sheet.scrollTop = stp;
        };
      });
      var adh = $("#mosqueAdhkar");
      if (adh) adh.ontoggle = function () { mosqueAdhkarOpen = adh.open; };
      var guest = $("#villageGuest");
      if (guest) guest.ontoggle = function () { guestOpen = guest.open; };
      sheet.querySelectorAll("[data-guest-opt]").forEach(function (btn) {
        btn.onclick = function () {
          var vg = villageGuest();
          if (state.awarded[vg.key]) return;
          if (+btn.dataset.guestOpt === vg.guest.correct) {
            guestWrong = false;
            award(vg.key, 10, "village-guest");
            track("village_guest_done", vg.guest.id);
          } else {
            guestWrong = true;
            track("village_guest_wrong", vg.guest.id);
          }
          var stp3 = sheet.scrollTop;
          sheet.innerHTML = mosqueSheetHtml(); bind(); sheet.scrollTop = stp3;
        };
      });
      var story = $("#mosqueStory");
      if (story) story.onclick = shareMosquePoster;
    }
    bind();
    if (mosqueTimer) clearInterval(mosqueTimer);
    mosqueTimer = setInterval(function () {
      if (sheet.classList.contains("hidden") || villageGuidePlace !== "mosque") {
        clearInterval(mosqueTimer); mosqueTimer = null; return;
      }
      var stp2 = sheet.scrollTop;
      sheet.innerHTML = mosqueSheetHtml(); bind(); sheet.scrollTop = stp2;
    }, 30000);
    drawVillage(0);
  }
  function openPremiumSheet(plot) {
    villageSelected = null; villageGuidePlace = null;
    villageSelectedPremium = plot;
    var sheet = $("#villageSheet"); if (!sheet) return;
    sheet.innerHTML =
      '<button class="close village-sheet-close" id="villageSheetClose" type="button" aria-label="' +
        esc(t("close_label")) + '">✕</button>' +
      "<h3>" + esc(t("village_premium_h").replace("{n}", plot.n)) + "</h3>" +
      "<p>" + esc(t("village_premium_p")) + "</p>" +
      '<p><span class="badge village-founding">' + esc(t("village_premium_perks")) + "</span></p>" +
      '<div class="share-row"><a class="btn gold" id="villagePremiumCta" target="_blank" rel="noopener" href="' +
        VILLAGE.instagram + '">' + esc(t("village_premium_cta")) + "</a></div>" +
      '<p class="muted">' + esc(t("village_premium_note")) + "</p>";
    sheet.classList.remove("mosque-sheet", "house-sheet");
    sheet.classList.remove("hidden"); sheet.scrollTop = 0;
    $("#villageSheetClose").onclick = closeVillageSheet;
    var cta = $("#villagePremiumCta");
    if (cta) cta.onclick = function () { track("village_premium_interest", String(plot.n)); };
    drawVillage(0);
  }
  function gotoPremiumPlot(plot) {
    flyVillageTo(plot.x, plot.y, Math.max(villageCam.scale, 1.1));
    openPremiumSheet(plot);
  }
  function openWaitingSheet(h) {
    villageSelected = null; villageSelectedPremium = null; villageGuidePlace = null;
    var sheet = $("#villageSheet"); if (!sheet || !h) return;
    var dId = VILLAGE.districts[h.district] ? VILLAGE.districts[h.district].id : "ansar";
    sheet.innerHTML =
      '<button class="close village-sheet-close" id="villageSheetClose" type="button" aria-label="' +
        esc(t("close_label")) + '">✕</button>' +
      "<h3>🏠 " + esc(fmt(t("village_waiting_house_h"), null, null, h.number)) + "</h3>" +
      '<p class="house-meta">' + esc(districtLabel(dId)) + " · " +
      esc(t("village_waiting_chip")) + "</p>" +
      "<p>" + esc(t("village_waiting_house_p")) + "</p>" +
      '<div class="share-row"><a class="btn gold big" target="_blank" rel="noopener" href="' +
      VILLAGE.instagram + '">' + esc(t("village_waiting_cta")) + "</a></div>";
    sheet.classList.remove("mosque-sheet", "house-sheet");
    sheet.classList.remove("hidden"); sheet.scrollTop = 0;
    $("#villageSheetClose").onclick = closeVillageSheet;
    drawVillage(0);
  }
  function gotoWaitingHouse(h) {
    if (!h) return;
    flyVillageTo(h.x, h.y, 1.5);
    openWaitingSheet(h);
  }
  function gotoHouse(house) {
    if (!house) return;
    var pos = housePos(house);
    flyVillageTo(pos.x, pos.y, Math.max(villageCam.scale, 1.1));
    openVillageSheet(house);
    history.replaceState(null, "", "#/village/" + encodeURIComponent(house.username));
  }

  // ----- Village guide: fly to famous places -----
  function closeVillageGuide() {
    var menu = $("#villageGuideMenu"), btn = $("#villageGuideBtn");
    if (menu) menu.classList.add("hidden");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }
  function villageGuideItems() {
    var landmarks = [
      { id: "mosque", icon: "🕌", label: t("village_mosque_name") },
      { id: "noor-house", icon: "🏠", label: t("village_noor_house") },
      { id: "well", icon: "💧", label: t("village_well_name") },
      { id: "plaza", icon: "🏺", label: t("village_plaza_name") },
      { id: "premium", icon: "⭐", label: t("village_premium_all") },
      { id: "monument", icon: "🗼", label: t("village_landmarks").monument },
      { id: "souq", icon: "🏺", label: t("village_landmarks").souq },
      { id: "library", icon: "📚", label: t("village_landmarks").library },
      { id: "caravan", icon: "🐪", label: t("village_landmarks").caravan }
    ];
    var districts = VILLAGE.districts.map(function (d) {
      var n = villageHouses.filter(function (h) { return h.district === d.id; }).length;
      return { id: "district:" + d.id, icon: "🏘️",
        label: districtLabel(d.id) + " · " + n };
    });
    return { landmarks: landmarks, districts: districts };
  }
  function renderVillageGuide() {
    var btn = $("#villageGuideBtn"), menu = $("#villageGuideMenu");
    if (btn) {
      btn.setAttribute("aria-label", t("village_menu_label"));
      btn.title = t("village_menu_label");
    }
    if (!menu) return;
    menu.setAttribute("aria-label", t("village_guide"));
    var items = villageGuideItems();
    function group(title, list) {
      return '<p class="village-guide-h">' + esc(title) + "</p>" +
        '<div class="village-guide-grid">' + list.map(function (it) {
          return '<button class="village-guide-item" type="button" role="menuitem" data-guide="' +
            esc(it.id) + '"><span aria-hidden="true">' + it.icon + "</span>" +
            esc(it.label) + "</button>";
        }).join("") + "</div>";
    }
    var tools = menu.querySelector("#villageMenuTools");
    menu.innerHTML = '<p class="village-guide-title">' + esc(t("village_guide")) + "</p>" +
      group(t("village_guide_landmarks"), items.landmarks) +
      group(t("village_guide_districts"), items.districts) +
      '<p class="village-guide-h">' + esc(t("village_tools_h")) + "</p>";
    if (tools) {
      menu.appendChild(tools);
      [["#villageZoomIn", "village_ctl_zoomin"],
       ["#villageZoomOut", "village_ctl_zoomout"],
       ["#villageCenter", "village_ctl_center"],
       ["#villageFullscreen", "village_ctl_full"],
       ["#villageClipBtn", "village_ctl_clip"]].forEach(function (pair) {
        var b = tools.querySelector(pair[0]); if (!b) return;
        var lb = b.querySelector(".ctl-lb");
        if (lb) lb.textContent = t(pair[1]);
        if (pair[0] !== "#villageClipBtn")
          b.setAttribute("aria-label", t(pair[1]));
      });
    }
    menu.querySelectorAll("[data-guide]").forEach(function (el) {
      el.onclick = function () { gotoGuidePlace(el.dataset.guide); };
    });
  }
  function openGuideSheet(id) {
    if (id === "mosque") { openMosqueSheet(); return; }
    if (id === "monument") { openMonumentSheet(); return; }
    if (id === "souq") { gotoLandmark("souq"); return; }
    villageSelected = null; villageSelectedPremium = null;
    villageGuidePlace = id;
    var sheet = $("#villageSheet"); if (!sheet) return;
    var icon = "🧭", title = "", body = "", badge = "";
    if (id === "well") {
      icon = "💧"; title = t("village_well_name"); body = t("village_well_p");
      badge = districtLabel("bir");
    } else if (id === "plaza") {
      icon = "🏺"; title = t("village_plaza_name"); body = t("village_plaza_p");
      badge = fmt(t("village_count"), null, null, villageHouses.length);
    } else if (id === "premium") {
      icon = "⭐"; title = t("village_premium_all"); body = t("village_premium_line");
      badge = t("village_premium_perks");
    } else if (id.indexOf("district:") === 0) {
      var d = villageDistrict(id.slice(9));
      var n = villageHouses.filter(function (h) { return h.district === d.id; }).length;
      icon = "🏘️"; title = districtLabel(d.id); body = t("village_district_p");
      badge = fmt(t("village_district_houses"), null, null, n);
    } else return;
    sheet.innerHTML =
      '<button class="close village-sheet-close" id="villageSheetClose" type="button" aria-label="' +
        esc(t("close_label")) + '">✕</button>' +
      "<h3>" + icon + " " + esc(title) + "</h3>" +
      "<p>" + esc(body) + "</p>" +
      (badge ? '<p><span class="badge">' + esc(badge) + "</span></p>" : "");
    sheet.classList.remove("mosque-sheet", "house-sheet");
    sheet.classList.remove("hidden"); sheet.scrollTop = 0;
    $("#villageSheetClose").onclick = closeVillageSheet;
    drawVillage(0);
  }
  function gotoGuidePlace(id) {
    closeVillageGuide();
    track("village_guide", id);
    if (id === "mosque") {
      flyVillageTo(1200, 690, Math.max(villageCam.scale, 1.05));
      openMosqueSheet(); return;
    }
    if (id === "noor-house") {
      gotoHouse(findHouse("nooralawwaleen") ||
        { username: "nooralawwaleen", district: "ansar", plot_index: 0, founding: true });
      return;
    }
    if (id === "monument" || id === "souq" || id === "library" || id === "caravan") {
      gotoLandmark(id); return;
    }
    if (id === "well") flyVillageTo(658, 1320, Math.max(villageCam.scale, 1.1));
    else if (id === "plaza") flyVillageTo(1200, 860, 0.78);
    else if (id === "premium") flyVillageTo(1200, 860, 0.6);
    else if (id.indexOf("district:") === 0) {
      var d = villageDistrict(id.slice(9));
      flyVillageTo(d.x, d.y, 0.8);
    } else return;
    openGuideSheet(id);
  }
  function renderVillageSearchMsg() {
    var box = $("#villageSearchMsg"); if (!box) return;
    var st = villageSearchState;
    if (!st) { box.innerHTML = ""; return; }
    if (st.kind === "invalid") {
      box.innerHTML = '<p class="village-msg err">' + esc(t("village_invalid")) + "</p>"; return;
    }
    if (st.kind === "found") {
      box.innerHTML = '<p class="village-msg ok">' +
        esc(fmt(t("village_found"), null, null, null, st.u)) + "</p>" +
        '<p class="village-msg"><a class="btn gold" target="_blank" rel="noopener" href="open-world.html?goto=' +
        encodeURIComponent("@" + st.u) + "&lang=" + (LANG === "en" ? "en" : "ar") +
        '">' + esc(t("open_world_visit")) + "</a></p>"; return;
    }
    box.innerHTML = '<div class="village-notfound"><h3>' + esc(t("village_notfound_h")) + "</h3><p>" +
      esc(fmt(t("village_notfound_p"), null, null, null, st.u)) + "</p>" +
      '<div class="share-row"><a class="btn gold" target="_blank" rel="noopener" href="' +
      VILLAGE.instagram + '">' + esc(t("village_follow_btn")) + "</a>" +
      '<button class="btn" id="villageNotfoundReserve" type="button">' +
      esc(t("village_reserve_btn")) + "</button>" +
      '<button class="btn" id="villageNotfoundBuild" type="button">' +
      esc(t("village_build_btn")) + "</button></div>" +
      '<p class="village-msg hidden" id="villageReserveMsg" role="status"></p></div>';
    var reserveBtn = $("#villageNotfoundReserve");
    if (reserveBtn) reserveBtn.onclick = function () {
      reserveBtn.disabled = true;
      reserveVillageHouse(st.u, null).then(function (row) {
        var msg = $("#villageReserveMsg");
        if (!msg) return;
        msg.textContent = row && row.plot_index != null
          ? fmt(t("village_reserve_done"), null, null, row.plot_index, st.u)
          : fmt(t("village_reserve_local"), null, null, null, st.u);
        msg.classList.remove("hidden");
        msg.classList.add("ok");
      });
    };
    $("#villageNotfoundBuild").onclick = function () {
      var acc = $("#villageClaimAcc"); if (acc) acc.open = true;
      var inp = $("#villageClaimInput");
      if (inp) { inp.value = "@" + st.u; inp.focus(); inp.scrollIntoView({ behavior: "smooth", block: "center" }); }
    };
  }
  function renderVillageClaimMsg() {
    var box = $("#villageClaimMsg"); if (!box) return;
    var st = villageClaimState;
    if (!st) { box.innerHTML = ""; return; }
    var key = { built: "village_built", local: "village_built_local", exists: "village_exists",
      invalid: "village_invalid", err: "village_claim_err", busy: "village_claiming",
      wrongcode: "village_code_wrong", codeneeded: "village_code_needed" }[st.kind];
    var ok = st.kind === "built" || st.kind === "local" || st.kind === "exists";
    box.innerHTML = '<p class="village-msg ' + (ok ? "ok" : st.kind === "busy" ? "" : "err") + '">' +
      esc(fmt(t(key), null, null, null, st.u || "")) + "</p>" +
      (villageCelebrate && ok
        ? '<div class="confetti village-confetti" aria-hidden="true">' +
          ["🎉", "🏠", "🌴", "⭐", "🎊", "🌙", "🏺", "✨"].map(function (e, i) {
            return '<span style="--i:' + i + '">' + e + "</span>";
          }).join("") + "</div>" : "");
  }
  // Raise/change YOUR house's flag: owner token required, sent as
  // SHA-256 hash to set_house_flag2. Other people's houses: refused
  // here and on the server. Resolves true only when accepted.
  function setHouseFlag(username, code) {
    var u = normUsername(username);
    if (code && !countryByCode(code)) code = null;
    if (!isMyHouse(u)) return Promise.resolve(false);
    var house = findHouse(u);
    var prev = house ? house.country_code : null;
    saveLocalVillageFlag(u, code);
    if (house) {
      house.country_code = code;
      if (villageSelected && villageSelected.username === u) villageSelected = house;
    }
    renderVillage();
    track("village_flag", code || "none");
    if (accountHouse === u && sb && user && !ownerTokenFor(u)) {
      return sb.rpc("set_house_flag_account", {
        p_username: u, p_country: code
      }).then(function (r) {
        if (!r.error && r.data === true) return true;
        saveLocalVillageFlag(u, prev);
        if (house) { house.country_code = prev; }
        renderVillage();
        return false;
      }, function () { return true; }); // offline: kept on device
    }
    return ownerHashFor(u, false).then(function (own) {
      return villageRest("rpc/set_house_flag2", { method: "POST",
        body: JSON.stringify({ p_username: u, p_country: code,
          p_token_hash: own.hash }) });
    }).then(function (r) {
      if (r.status === 404) return true; // owner SQL not run yet: local only
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    }).then(function (ok) {
      if (ok === false) { // bound to another device: revert
        saveLocalVillageFlag(u, prev);
        if (house) { house.country_code = prev; house.owner_bound = true; }
        renderVillage();
        return false;
      }
      return true;
    }, function () { return true; }); // offline: kept on device
  }
  // Bind an existing unbound house to this device (first binder wins),
  // or build+bind a new one. BOTH require the village secret code from
  // the village clip: claim_house4 verifies it on the server
  // (supabase-village-code.sql), so a non-follower who never saw the
  // clip cannot build or bind a house. No local fallback build: if the
  // server/code check is unreachable, nothing is created.
  // Returns the RPC row ({code_ok:false} on a wrong code) or
  // {unavailable:true} when the check could not run.
  function bindVillageHouse(username, country, code) {
    var u = normUsername(username);
    if (!validUsername(u)) return Promise.resolve(null);
    // One house per device (also enforced server-side by
    // claim_house4): a device that already bound its house cannot
    // build or bind a second one.
    var mine = boundHouse();
    if (mine && mine.username !== u) {
      return Promise.resolve({ username: u, owner_ok: false,
        code_ok: true, already_has_house: true });
    }
    return ownerHashFor(u, true).then(function (own) {
      return villageRest("rpc/claim_house4", { method: "POST",
        body: JSON.stringify({ p_username: u, p_country: country || null,
          p_token_hash: own.hash, p_code: String(code || "").trim() }) })
        .then(function (r) {
          if (r.status === 404) return { unavailable: true };
          if (!r.ok) throw new Error("http " + r.status);
          return r.json().then(function (rows) {
            return { row: Array.isArray(rows) ? rows[0] : rows, own: own };
          });
        }, function () { return { unavailable: true }; });
    }).then(function (res) {
      if (res.unavailable) return { unavailable: true, owner_ok: false };
      var row = res.row;
      if (!row || !row.username) return null;
      if (row.code_ok === false) { track("village_code", "wrong"); return row; }
      if (row.owner_ok) {
        saveOwnerToken(u, res.own.token);
        saveLocalVillageHouse(row);
        if (country) saveLocalVillageFlag(u, country);
        if (sb && user && !accountHouse) {
          sb.rpc("link_house_to_my_account", {
            p_username: u, p_token_hash: res.own.hash
          }).then(function (r2) {
            if (!r2.error && r2.data === true) accountHouse = u;
          }, function () {});
        }
      }
      mergeVillageHouses(villageHouses.concat([row]), true);
      renderVillage();
      track("village_bind", row.owner_ok ? "ok" : "taken");
      return row;
    });
  }
  // Houses claimed from this device before ownership existed used to
  // auto-bind; binding now needs the village secret code, so the owner
  // binds explicitly from the claim form / house card with the code.
  var villageAutoBindDone = false;
  function autoBindLocalClaim() { villageAutoBindDone = true; }
  function claimVillageHouse(raw, rawCode) {
    var u = normUsername(raw);
    villageCelebrate = false;
    if (!validUsername(u)) {
      villageClaimState = { kind: "invalid", u: u }; renderVillageClaimMsg();
      return Promise.resolve(null);
    }
    var code = String(rawCode == null
      ? (($("#villageCodeInput") || {}).value || "") : rawCode).trim();
    return fetchVillageHouses().then(function () {
      var countrySel = $("#villageCountrySelect");
      var country = countrySel && countrySel.value ? countrySel.value : null;
      var existing = findHouse(u);
      // Already your house, or someone else's bound house: no code
      // needed just to be taken to it; nothing is created or changed.
      if (existing && existing.owner_bound) {
        villageClaimState = { kind: "exists", u: u }; renderVillageClaimMsg();
        gotoHouse(existing);
        return existing;
      }
      if (!code) {
        villageClaimState = { kind: "codeneeded", u: u }; renderVillageClaimMsg();
        var ci = $("#villageCodeInput"); if (ci) ci.focus();
        return null;
      }
      villageClaimState = { kind: "busy", u: u }; renderVillageClaimMsg();
      var btn = $("#villageClaimBtn"); if (btn) btn.disabled = true;
      function done() { if (btn) btn.disabled = false; }
      return bindVillageHouse(u, country, code).then(function (row) {
        done();
        if (!row || row.unavailable) {
          villageClaimState = { kind: "err", u: u }; renderVillageClaimMsg();
          return null;
        }
        if (row.code_ok === false) {
          villageClaimState = { kind: "wrongcode", u: u }; renderVillageClaimMsg();
          var ci2 = $("#villageCodeInput"); if (ci2) { ci2.focus(); ci2.select(); }
          return null;
        }
        if (row.owner_ok === false) {
          villageClaimState = { kind: "exists", u: u }; renderVillageClaimMsg();
          gotoHouse(findHouse(u));
          return findHouse(u);
        }
        villageClaimState = { kind: row.is_new ? "built" : "exists", u: u };
        villageCelebrate = true;
        renderVillage(); renderVillageClaimMsg();
        gotoHouse(findHouse(u));
        track("village_claim", villageClaimState.kind);
        return findHouse(u);
      });
    });
  }
  function searchVillage(raw) {
    var numMatch = String(raw == null ? "" : raw).trim()
      .replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); })
      .match(/^(?:بيت\s*)?#?(\d{1,6})$/);
    if (numMatch) {
      var num = Number(numMatch[1]);
      return fetchVillageHouses().then(function () {
        var real = villageHouses.filter(function (h) {
          return Number(h.plot_index) === num; })[0];
        if (real) {
          villageSearchState = { kind: "found", u: real.username };
          renderVillageSearchMsg(); gotoHouse(real);
          track("village_search", "number-real"); return real;
        }
        var waiting = window.AtharVillage3D &&
          window.AtharVillage3D.waitingHouseByNumber(num);
        if (waiting) {
          villageSearchState = { kind: "found", u: String(num) };
          renderVillageSearchMsg(); gotoWaitingHouse(waiting);
          track("village_search", "number-waiting"); return waiting;
        }
        villageSearchState = { kind: "notfound", u: String(num) };
        renderVillageSearchMsg(); track("village_search", "number-notfound");
        return null;
      });
    }
    var u = normUsername(raw);
    if (!validUsername(u)) {
      villageSearchState = { kind: "invalid", u: u }; renderVillageSearchMsg();
      return Promise.resolve(null);
    }
    return fetchVillageHouses().then(function () {
      var house = findHouse(u);
      if (house) {
        villageSearchState = { kind: "found", u: u }; renderVillageSearchMsg();
        gotoHouse(house); track("village_search", "found");
        return house;
      }
      villageSearchState = { kind: "notfound", u: u }; renderVillageSearchMsg();
      track("village_search", "notfound");
      return null;
    });
  }
  function renderVillageClaimSection() {
    var fields = $("#villageClaimFields"), owned = $("#villageClaimOwned"),
      title = $("#villageClaimTitle");
    if (!fields || !owned) return;
    var mine = boundHouse();
    if (title) title.textContent = t(mine ? "village_owned_h" : "village_claim_h");
    fields.classList.toggle("hidden", !!mine);
    owned.classList.toggle("hidden", !mine);
    if (!mine) { owned.innerHTML = ""; return; }
    var house = findHouse(mine.username);
    var share = t("village_share_text") + " " + villageUrl(mine.username);
    owned.innerHTML =
      '<p class="profile-village-house">🏠 <span dir="ltr">@' +
      esc(mine.username) + "</span></p><p>" +
      (house ? '<span class="badge">' + esc(t("village_district")) + " " +
        esc(districtLabel(house.district)) + "</span>" : "") +
      (house && house.founding ? '<span class="badge village-founding">' +
        esc(t("village_founding")) + "</span>" : "") +
      (house ? first100BadgeHtml(house) : "") +
      (house && house.country_code ? '<span class="badge">' +
        esc(countryLabel(house.country_code)) + "</span>" : "") + "</p>" +
      '<div class="share-row"><a class="btn gold big" href="#/village/' +
      encodeURIComponent(mine.username) + '">' +
      esc(t("profile_village_go")) + "</a>" +
      '<a class="btn" id="villageOwnedWa" target="_blank" rel="noopener" ' +
      'href="https://wa.me/?text=' + encodeURIComponent(share) + '">💬 ' +
      esc(t("share_wa")) + "</a>" +
      '<button class="btn" id="villageOwnedCopy" type="button">🔗 ' +
      esc(t("copy_link")) + "</button>" +
      '<button class="btn gold" id="villageOwnedStory" type="button">' +
      esc(t("village_story_btn")) + "</button></div>";
    var wa = $("#villageOwnedWa");
    if (wa) wa.onclick = function () { track("share_click", "whatsapp:village-owned"); };
    var cp = $("#villageOwnedCopy");
    if (cp) cp.onclick = function () { copyText(share, "copy:village-owned"); };
    var st = $("#villageOwnedStory");
    if (st) st.onclick = function () {
      shareStoryPoster(house || { username: mine.username });
    };
  }
  function renderVillageMilestones() {
    var box = $("#villageMilestones"); if (!box) return;
    var count = villageHouses.length, names = t("village_milestone_names");
    box.innerHTML = '<p class="muted">' +
      t("village_milestones_sub") + '</p><div class="village-milestones">' +
      VILLAGE.milestones.map(function (at, i) {
        var done = count >= at;
        var pct = Math.min(100, Math.round(count / at * 100));
        return '<div class="village-milestone' + (done ? " done" : " locked") + '">' +
          "<strong>" + (done ? "🌟 " : "🔒 ") + esc(names[i]) + "</strong>" +
          '<span class="badge">' + fmt(t("village_milestone_at"), null, null, at) + "</span>" +
          '<span class="badge">' + (done ? t("village_milestone_done") : t("village_milestone_locked")) + "</span>" +
          '<div class="progress-bar"><i style="width:' + pct + '%"></i></div>' +
          '<small>' + count + " / " + at + "</small></div>";
      }).join("") + "</div>";
  }
  function renderVillageEvents() {
    var box = $("#villageEvents"); if (!box) return;
    box.innerHTML = '<ul class="village-events">' +
      t("village_events").map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") +
      '</ul><p class="muted">' + t("village_events_note") + "</p>";
  }
  function renderVillage() {
    var count = villageHouses.length;
    var homeCount = $("#villageHomeCount");
    if (homeCount) homeCount.textContent = fmt(t("village_count_home"), null, null, count);
    var offlineEl = $("#villageOffline");
    if (offlineEl) {
      var showOffline = !!(villageOffline && villageLoaded);
      offlineEl.textContent = showOffline ? t("village_offline_short") : "";
      offlineEl.classList.toggle("hidden", !showOffline);
    }
    var searchGo = $("#villageSearchGo");
    if (searchGo) {
      searchGo.setAttribute("aria-label", t("village_search_btn"));
      searchGo.title = t("village_search_btn");
    }
    renderOpenWorldStats();
    var searchInp = $("#villageSearchInput");
    if (searchInp) searchInp.placeholder = t("village_search_ph");
    var claimInp = $("#villageClaimInput");
    if (claimInp) claimInp.placeholder = t("village_search_ph");
    var codeInp = $("#villageCodeInput");
    if (codeInp) codeInp.placeholder = t("village_code_ph");
    var how = $("#villageHow");
    if (how) how.innerHTML = '<ol class="village-how">' +
      t("village_how_steps").map(function (x) {
        return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>";
    var countrySel = $("#villageCountrySelect");
    if (countrySel) {
      var prevCountry = countrySel.value;
      countrySel.innerHTML = countryOptionsHtml(prevCountry || null);
      countrySel.value = prevCountry || "";
    }
    var chips = $("#villageDistricts");
    if (chips) {
      chips.innerHTML = VILLAGE.districts.map(function (d) {
        var n = villageHouses.filter(function (h) { return h.district === d.id; }).length;
        return '<button class="tab village-chip" type="button" data-district="' + d.id + '">' +
          esc(districtLabel(d.id)) + " · " + n + "</button>";
      }).join("");
      chips.querySelectorAll("[data-district]").forEach(function (btn) {
        btn.onclick = function () {
          var d = villageDistrict(btn.dataset.district);
          flyVillageTo(d.x, d.y, 0.85); track("village_district", d.id);
        };
      });
    }
    refreshVillageDayNight(true);
    renderVillageClaimSection(); renderFirst100Line();
    renderVillageSearchMsg(); renderVillageClaimMsg();
    renderVillageMilestones(); renderVillageEvents(); renderProfileVillage();
    var premiumLine = $("#villagePremiumLine");
    if (premiumLine) premiumLine.textContent = t("village_premium_line");
    renderVillageGuide(); renderVillageLandmarks(); renderVillageMonument();
    if (villageSelected) openVillageSheet(findHouse(villageSelected.username) || villageSelected);
    else if (villageSelectedPremium) openPremiumSheet(villageSelectedPremium);
    else if (villageGuidePlace) openGuideSheet(villageGuidePlace);
    drawVillage(0);
  }
  function bindVillage() {
    if (villageBound) return;
    villageBound = true;
    var sf = $("#villageSearchForm");
    if (sf) sf.onsubmit = function (e) {
      e.preventDefault(); searchVillage($("#villageSearchInput").value);
    };
    var cf = $("#villageClaimForm");
    if (cf) cf.onsubmit = function (e) {
      e.preventDefault();
      claimVillageHouse($("#villageClaimInput").value,
        ($("#villageCodeInput") || {}).value || "");
    };
    var zi = $("#villageZoomIn"), zo = $("#villageZoomOut"), zc = $("#villageCenter");
    if (zi) zi.onclick = function () {
      if (village3D && village3D.isReady()) village3D.zoomBy(1.45);
      else flyVillageTo(villageCam.x, villageCam.y, villageCam.scale * 1.45);
    };
    if (zo) zo.onclick = function () {
      if (village3D && village3D.isReady()) village3D.zoomBy(1 / 1.45);
      else flyVillageTo(villageCam.x, villageCam.y, villageCam.scale / 1.45);
    };
    if (zc) zc.onclick = function () { flyVillageTo(VILLAGE.center.x, VILLAGE.center.y, fitVillageScale()); };
    document.querySelectorAll("[data-dn-mode]").forEach(function (btn) {
      btn.onclick = function () {
        villageDnMode = btn.dataset.dnMode;
        try { localStorage.setItem("athar-village-daynight", villageDnMode); } catch (e) {}
        refreshVillageDayNight(true);
        drawVillage(0);
        track("village_daynight", villageDnMode);
      };
    });
    var tourBtn = $("#villageTour");
    if (tourBtn) tourBtn.onclick = function () {
      setVillageTour(!villageTouring);
      track("village_tour", villageTouring ? "on" : "off");
    };
    var clipBtn = $("#villageClipBtn"), clipExit = $("#villageClipExit");
    if (clipBtn) clipBtn.onclick = function () {
      villageClipMode = true; applyVillageClipMode();
      track("village_clip", "on");
    };
    if (clipExit) clipExit.onclick = function () {
      villageClipMode = false; applyVillageClipMode();
      track("village_clip", "off");
    };
    var owStage = $("#openWorldStage");
    function openWorldUrl(extra) {
      var q = [];
      if (extra) q.push(extra);
      var nm = (displayName || state.battleName || "").trim();
      if (nm) q.push("name=" + encodeURIComponent(nm.slice(0, 30)));
      var mine = null;
      try { mine = boundHouse(); } catch (e) {}
      if (mine && mine.username)
        q.push("house=" + encodeURIComponent(mine.username));
      var g = null;
      try { g = myGender(); } catch (e) {}
      if (g === "male" || g === "female") q.push("gender=" + g);
      q.push("lang=" + (LANG === "en" ? "en" : "ar"));
      return "open-world.html" + (q.length ? "?" + q.join("&") : "");
    }
    // Open world unlocks only after building a house in the classic
    // village (owner rule 2026-12-16): no bound house, no entry —
    // show the invitation and take them to the build section.
    function openWorldGate(e) {
      var mine = null;
      try { mine = boundHouse(); } catch (err) {}
      if (mine && mine.username) return false;
      if (e) e.preventDefault();
      var gate = $("#openWorldGate");
      if (gate) {
        gate.textContent = t("open_world_gate");
        gate.classList.remove("hidden");
      }
      var acc = $("#villageClaimAcc");
      if (acc) {
        acc.open = true;
        // Instant jump (CSS smooth-scroll can stall under the 3D load)
        var de = document.documentElement, prevSb = de.style.scrollBehavior;
        de.style.scrollBehavior = "auto";
        acc.scrollIntoView({ behavior: "auto", block: "center" });
        de.style.scrollBehavior = prevSb;
      }
      track("open_world_gate", "no-house");
      return true;
    }
    if (owStage) {
      owStage.setAttribute("href", openWorldUrl());
      owStage.addEventListener("click", function (e) {
        if (openWorldGate(e)) return;
        // Refresh at click time: profile name/house may have loaded
        // after the village page first rendered.
        owStage.setAttribute("href", openWorldUrl());
        track("open_world_start", "village-new-page");
      });
    }
    [["#openWorldMyHouse", "goto=house"],
     ["#openWorldPhoto", "goto=house&photo=1"]].forEach(function (pair) {
      var a = $(pair[0]); if (!a) return;
      a.setAttribute("href", openWorldUrl(pair[1]));
      a.addEventListener("click", function (e) {
        if (openWorldGate(e)) return;
        a.setAttribute("href", openWorldUrl(pair[1]));
        track("open_world_start", pair[1]);
      });
    });
    // Any other open-world link on the page (e.g. visit-a-house from
    // username search) obeys the same gate.
    document.addEventListener("click", function (e) {
      var a = e.target && e.target.closest
        ? e.target.closest('a[href^="open-world.html"]') : null;
      if (!a || a.id === "openWorldStage" ||
          a.id === "openWorldMyHouse" || a.id === "openWorldPhoto") return;
      openWorldGate(e);
    });
    // Warm the game page in the background so entering feels instant;
    // the service worker then serves it stale-while-revalidate.
    if (!document.querySelector('link[data-ow-prefetch]')) {
      var pf = document.createElement("link");
      pf.rel = "prefetch"; pf.href = "open-world.html";
      pf.setAttribute("data-ow-prefetch", "1");
      document.head.appendChild(pf);
    }
    var helpBtn = $("#villageHelpBtn");
    if (helpBtn) helpBtn.onclick = openVillageWelcome;
    var monumentChip = $("#villageMonumentChip");
    if (monumentChip) monumentChip.onclick = function () { gotoLandmark("monument"); };
    var scrollCue = $("#villageScrollCue");
    if (scrollCue) scrollCue.onclick = function () {
      var card = $("#openWorldCard");
      if (card) {
        var de = document.documentElement, prevSb = de.style.scrollBehavior;
        de.style.scrollBehavior = "auto";
        card.scrollIntoView({ behavior: "auto", block: "start" });
        de.style.scrollBehavior = prevSb;
      }
      track("village_scroll_cue", "open-world-card");
    };
    var guideBtn = $("#villageGuideBtn"), guideMenu = $("#villageGuideMenu");
    if (guideBtn && guideMenu) guideBtn.onclick = function () {
      var open = guideMenu.classList.toggle("hidden") === false;
      guideBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) track("village_guide", "open");
    };
    document.addEventListener("click", function (e) {
      if (!guideMenu || guideMenu.classList.contains("hidden")) return;
      if (guideMenu.contains(e.target) || (guideBtn && guideBtn.contains(e.target))) return;
      closeVillageGuide();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeVillageGuide();
    });
    var vSheet = $("#villageSheet"), vMapWrap = $("#villageMapWrap"),
      vCanvas = $("#villageCanvas");
    if (vMapWrap && vSheet && !vSheet.dataset.dismissBound) {
      vSheet.dataset.dismissBound = "1";
      // Tap the map outside the sheet closes it (house/premium/mosque
      // taps reopen their own sheet right after, as before).
      vMapWrap.addEventListener("pointerdown", function (e) {
        if (vSheet.classList.contains("hidden")) return;
        if (vSheet.contains(e.target)) return;
        var tg = e.target;
        if (tg === vCanvas || tg.id === "village3d" ||
            (tg.closest && tg.closest("#village3d"))) closeVillageSheet();
      });
      // Swipe down from the top of the sheet closes it.
      var swipeY = null;
      vSheet.addEventListener("touchstart", function (e) {
        swipeY = vSheet.scrollTop <= 0 && e.touches.length === 1
          ? e.touches[0].clientY : null;
      }, { passive: true });
      vSheet.addEventListener("touchmove", function (e) {
        if (swipeY == null || !e.touches.length) return;
        if (e.touches[0].clientY - swipeY > 90) {
          swipeY = null; closeVillageSheet();
        }
      }, { passive: true });
      vSheet.addEventListener("touchend", function () { swipeY = null; },
        { passive: true });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !vSheet.classList.contains("hidden") &&
            !document.fullscreenElement) closeVillageSheet();
      });
    }
    var fsBtn = $("#villageFullscreen"), mapWrap = $("#villageMapWrap");
    var fsForm = $("#villageFsSearchForm");
    if (fsForm) fsForm.onsubmit = function (e) {
      e.preventDefault(); searchVillage($("#villageFsSearchInput").value);
    };
    function setVillageExpanded(on) {
      if (!mapWrap) return;
      closeVillageGuide();
      mapWrap.classList.toggle("village-expanded", on);
      if (fsBtn) {
        var fsIc = fsBtn.querySelector(".ctl-ic");
        if (fsIc) fsIc.textContent = on ? "✕" : "⛶";
        else fsBtn.textContent = on ? "✕" : "⛶";
        fsBtn.setAttribute("aria-label", on
          ? (LANG === "en" ? "Exit fullscreen" : "إغلاق الشاشة الكاملة")
          : (LANG === "en" ? "Fullscreen" : "شاشة كاملة"));
      }
      if (fsForm) fsForm.classList.toggle("hidden", !on);
      document.body.style.overflow = on ? "hidden" : "";
      setTimeout(function () {
        if (village3D && village3D.isReady()) village3D.resize();
        drawVillage(0);
      }, 60);
    }
    if (fsBtn && mapWrap) fsBtn.onclick = function () {
      var expanded = mapWrap.classList.contains("village-expanded") ||
        document.fullscreenElement === mapWrap;
      if (expanded) {
        setVillageExpanded(false);
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(function () {});
        }
        track("village_fullscreen", "exit");
        return;
      }
      // CSS-expanded first so it always works (incl. Instagram in-app
      // browser); native Fullscreen API on top where supported.
      setVillageExpanded(true);
      track("village_fullscreen", "enter");
      if (mapWrap.requestFullscreen) {
        mapWrap.requestFullscreen().catch(function () { /* CSS fallback stays */ });
      }
    };
    if (mapWrap && !mapWrap.dataset.fsBound) {
      mapWrap.dataset.fsBound = "1";
      document.addEventListener("fullscreenchange", function () {
        if (!document.fullscreenElement &&
            mapWrap.classList.contains("village-expanded") &&
            !mapWrap.dataset.cssOnly) {
          // User exited native fullscreen (Esc / swipe): collapse too,
          // unless we are in CSS-only mode (no native ever engaged).
          if (mapWrap.dataset.nativeFs) {
            mapWrap.dataset.nativeFs = "";
            setVillageExpanded(false);
          }
        }
        if (document.fullscreenElement === mapWrap) mapWrap.dataset.nativeFs = "1";
        setTimeout(function () {
          if (village3D && village3D.isReady()) village3D.resize();
          drawVillage(0);
        }, 60);
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && mapWrap.classList.contains("village-expanded") &&
            !document.fullscreenElement) setVillageExpanded(false);
      });
    }
    var canvas = $("#villageCanvas");
    if (!canvas) return;
    var pointers = {}, pinchDist = 0, downAt = 0, downPos = null, moved = 0;
    canvas.addEventListener("pointerdown", function (e) {
      canvas.setPointerCapture && e.pointerId != null &&
        canvas.setPointerCapture(e.pointerId);
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      downAt = Date.now(); downPos = { x: e.clientX, y: e.clientY }; moved = 0;
      var ids = Object.keys(pointers);
      if (ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      }
      if (villageAnim) { cancelAnimationFrame(villageAnim); villageAnim = null; }
      if (villageTouring) setVillageTour(false);
    });
    canvas.addEventListener("pointermove", function (e) {
      var prev = pointers[e.pointerId];
      if (!prev) return;
      var dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      moved += Math.abs(dx) + Math.abs(dy);
      var ids = Object.keys(pointers);
      if (ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        var dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist > 0 && dist > 0) {
          villageCam.scale *= dist / pinchDist; clampCam();
        }
        pinchDist = dist;
      } else if (ids.length === 1) {
        villageCam.x -= dx / villageCam.scale;
        villageCam.y -= dy / villageCam.scale;
        clampCam();
      }
      drawVillage(0);
    });
    function endPointer(e) {
      var wasTap = downPos && moved < 8 && Date.now() - downAt < 450 &&
        Object.keys(pointers).length === 1;
      delete pointers[e.pointerId];
      pinchDist = 0;
      if (wasTap) villageTap(e.clientX, e.clientY);
      downPos = null;
    }
    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);
    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      if (villageTouring) setVillageTour(false);
      villageCam.scale *= e.deltaY < 0 ? 1.12 : 0.89;
      clampCam(); drawVillage(0);
    }, { passive: false });
    window.addEventListener("resize", function () {
      if (village3D && village3D.isReady()) village3D.resize();
      drawVillage(0);
    });
  }
  function villageTap(clientX, clientY) {
    var canvas = $("#villageCanvas"); if (!canvas) return;
    var rect = canvas.getBoundingClientRect();
    var wx = villageCam.x + (clientX - rect.left - rect.width / 2) / villageCam.scale;
    var wy = villageCam.y + (clientY - rect.top - rect.height / 2) / villageCam.scale;
    for (var pi = 0; pi < VILLAGE_PREMIUM_PLOTS.length; pi++) {
      var pp = VILLAGE_PREMIUM_PLOTS[pi];
      if (Math.abs(wx - pp.x) <= 92 && wy >= pp.y - 145 && wy <= pp.y + 60) {
        gotoPremiumPlot(pp);
        track("village_premium_tap", String(pp.n));
        return;
      }
    }
    var sorted = villageHouses.slice().sort(function (a, b) {
      return housePos(b).y - housePos(a).y;
    });
    for (var i = 0; i < sorted.length; i++) {
      var h = sorted[i], pos = housePos(h);
      var w = h.username === "nooralawwaleen" ? 96 : 68;
      if (Math.abs(wx - pos.x) <= w / 2 && wy >= pos.y - w && wy <= pos.y + 14) {
        villageSearchState = { kind: "found", u: h.username };
        renderVillageSearchMsg(); gotoHouse(h);
        track("village_house_tap", h.district);
        return;
      }
    }
    if (window.AtharVillage3D && window.AtharVillage3D.nearestWaitingHouse) {
      var wh2 = window.AtharVillage3D.nearestWaitingHouse(wx, wy, 46);
      if (wh2) {
        gotoWaitingHouse(wh2);
        track("village_waiting_tap", String(wh2.number));
        return;
      }
    }
    // Athar Mosque (centre, drawn at 1200,690 with sign above)
    if (wx >= 1060 && wx <= 1345 && wy >= 395 && wy <= 712) {
      openMosqueSheet();
      flyVillageTo(1200, 690, Math.max(villageCam.scale, 1.05));
      track("village_mosque_tap", "mosque");
    }
  }
  function fitVillageScale() {
    var canvas = $("#villageCanvas");
    var w = canvas && canvas.clientWidth ? canvas.clientWidth : 800;
    return Math.min(0.62, Math.max(0.05, w / 5200));
  }
  function startVillageLoop() {
    if (village3D && village3D.isReady()) { village3D.start(); return; }
    if (villageRaf) return;
    var loop = function (ts) {
      if (currentPage !== "village") { villageRaf = 0; return; }
      drawVillage(ts);
      villageRaf = requestAnimationFrame(loop);
    };
    villageRaf = requestAnimationFrame(loop);
  }

  // ---------- Live village presence (Supabase Realtime) ----------
  var villageLiveCh = null, villageLiveMe = null, villageLiveCount = 0;
  function renderOpenWorldStats() {
    var el = $("#openWorldStats"); if (!el) return;
    el.textContent = fmt(t("open_world_stats"), villageLiveCount, null,
      villageHouses.length, null);
  }
  // Count only (2026-12-16): no names are sent, shown or labelled —
  // presence payload is just a timestamp, walkers are anonymous.
  function renderVillageLive(count) {
    villageLiveCount = count || 0;
    renderOpenWorldStats();
    var box = $("#villageLive"), walk = $("#villageWalkers");
    if (!box || !walk) return;
    if (!count) { box.classList.add("hidden"); walk.innerHTML = ""; return; }
    box.classList.remove("hidden");
    box.innerHTML = '<span class="live-dot" aria-hidden="true"></span><b>' + count +
      "</b> " + (LANG === "en" ? "here now" : "في القرية الآن");
    walk.innerHTML = ""; // ambient villagers walk in-world; presence is count-only
  }
  function startVillageLive() {
    if (villageLiveCh || !sb || !sb.channel) return;
    villageLiveMe = "v" + Math.random().toString(36).slice(2, 10);
    var ch = sb.channel("athar-village-live", { config: { presence: { key: villageLiveMe } } });
    villageLiveCh = ch;
    ch.on("presence", { event: "sync" }, function () {
      var map = {};
      try { map = ch.presenceState() || {}; } catch (e) {}
      renderVillageLive(Object.keys(map).filter(function (k) {
        return (map[k] || []).length;
      }).length);
    });
    ch.subscribe(function (status) {
      if (status === "SUBSCRIBED") {
        try { ch.track({ at: Date.now() }); } catch (e) {}
      }
    });
    var iv = setInterval(function () {
      if (currentPage !== "village") {
        clearInterval(iv);
        try { ch.unsubscribe(); } catch (e) {}
        if (sb.removeChannel) sb.removeChannel(ch);
        if (villageLiveCh === ch) villageLiveCh = null;
        renderVillageLive(0);
      }
    }, 4000);
  }
  // ---------- Site presence for owner admin (names, no emails) ----------
  // Heartbeat rows are readable ONLY through the owner-gated
  // get_athar_online_now() RPC (supabase-admin-online.sql): the
  // online_sessions table has RLS with no direct policies, and each
  // tab proves ownership of its row with a random secret whose
  // SHA-256 hash is stored server-side. Names are never put on a
  // public Realtime channel. The village pill stays anonymous on
  // athar-village-live (timestamp payload only, count only).
  var onlineSession = null, onlineTimer = null, onlineFails = 0;
  function onlineIdentity() {
    var name = null;
    try { name = displayName || state.battleName || null; } catch (e) {}
    var username = null;
    try {
      var mine = boundHouse();
      if (mine && mine.username) username = String(mine.username).slice(0, 30);
    } catch (e) {}
    return {
      name: name ? String(name).trim().slice(0, 30) : null,
      username: username,
      registered: !!user
    };
  }
  function getOnlineSession() {
    if (onlineSession) return onlineSession;
    try {
      var raw = sessionStorage.getItem("athar-online-session");
      var v = raw ? JSON.parse(raw) : null;
      if (v && v.id && v.secret) { onlineSession = v; return v; }
    } catch (e) {}
    onlineSession = { id: newOwnerToken().slice(0, 32), secret: newOwnerToken() };
    try {
      sessionStorage.setItem("athar-online-session", JSON.stringify(onlineSession));
    } catch (e) {}
    return onlineSession;
  }
  function sendOnlineHeartbeat() {
    if (!sb || !sb.rpc) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    var sess = getOnlineSession(), idn = onlineIdentity();
    sb.rpc("athar_online_heartbeat", {
      p_session: sess.id, p_secret: sess.secret,
      p_name: idn.name, p_username: idn.username,
      p_page: currentPage || "home", p_registered: idn.registered
    }).then(function (r) {
      onlineFails = r.error ? onlineFails + 1 : 0;
    }, function () { onlineFails++; });
  }
  function refreshSitePresence() { sendOnlineHeartbeat(); }
  function startSitePresence() {
    if (onlineTimer || !sb) return;
    sendOnlineHeartbeat();
    onlineTimer = setInterval(function () {
      // SQL not run yet: back off instead of hammering every 30s.
      if (onlineFails >= 3 && onlineFails % 10 !== 0) { onlineFails++; return; }
      sendOnlineHeartbeat();
    }, 30000);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") sendOnlineHeartbeat();
    });
  }
  // ---------- Web Push subscription ----------
  function urlB64ToU8(b64) {
    var pad = "=".repeat((4 - b64.length % 4) % 4);
    var raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function enablePush(btn) {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      toast(LANG === "en" ? "Push is not supported here — add ATHAR to your home screen first." :
        "الإشعارات غير مدعومة هنا — أضف أَثَر لشاشتك الرئيسية أولًا."); return;
    }
    Notification.requestPermission().then(function (perm) {
      if (perm !== "granted") { toast(LANG === "en" ? "Notifications were not allowed." : "ما سمحت بالإشعارات."); return null; }
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      if (!reg) return null;
      return reg.pushManager.getSubscription().then(function (sub) {
        return sub || reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlB64ToU8(C.vapidPublicKey)
        });
      });
    }).then(function (sub) {
      if (!sub) return;
      var j = sub.toJSON();
      return fetch(C.supabaseUrl + "/rest/v1/push_subscriptions", {
        method: "POST",
        headers: { apikey: C.supabaseAnonKey, Authorization: "Bearer " + C.supabaseAnonKey,
          "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth,
          lang: LANG, reminder_time: state.reminderTime || "20:00" })
      }).then(function (r) {
        if (!r.ok) throw new Error("save_failed");
        toast(LANG === "en" ? "🔔 Daily notifications on" : "🔔 إشعارات يومية مفعّلة");
        if (btn) btn.textContent = LANG === "en" ? "🔔 Notifications on" : "🔔 الإشعارات مفعّلة";
        track("push_subscribe", LANG);
      });
    }).catch(function () {
      toast(LANG === "en" ? "Could not enable notifications yet." : "ما قدرنا نفعّل الإشعارات بعد.");
    });
  }
  function enterVillage(sub) {
    startVillageLive();
    if (!villageClipMode) maybeShowVillageWelcome();
    recordVillageParticipation();
    bindVillage();
    ensureVillage3D();
    if (village3D && village3D.isReady()) village3D.start();
    if (!villageLoaded && !villageLoading) {
      mergeVillageHouses([]);
      villageCam = { x: VILLAGE.center.x, y: VILLAGE.center.y, scale: fitVillageScale() };
    }
    renderVillage();
    applyVillageClipMode();
    startVillageLoop();
    var target = sub ? normUsername(decodeURIComponent(sub)) : villagePendingUser;
    if (!target && villageClipParams.house)
      target = normUsername(villageClipParams.house);
    villagePendingUser = null;
    fetchVillageHouses().then(function () {
      renderVillage();
      if (villageClipParams.monument) {
        flyVillageTo(1200, 860, 0.78); openMonumentSheet();
      } else if (target && validUsername(target)) {
        var house = findHouse(target);
        if (house) {
          villageSearchState = { kind: "found", u: target };
          renderVillageSearchMsg(); gotoHouse(house);
        } else {
          villageSearchState = { kind: "notfound", u: target };
          renderVillageSearchMsg();
        }
      }
    });
    track("village_view", sub || "home");
  }

  // ----- Village map drawing (canvas, layered desert diorama) -----
  function seededRand(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var r = Math.imul(a ^ a >>> 15, 1 | a);
      r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r;
      return ((r ^ r >>> 14) >>> 0) / 4294967296;
    };
  }
  // ----- Village 3D layer (village3d.js + Three.js, lazy) -----
  // Replaces only rendering; on any failure the 2D canvas stays.
  function ensureVillage3D() {
    if (village3D || village3DFailed) return;
    var wrap = $("#village3d"), loading = $("#village3dLoading");
    if (!wrap || !window.AtharVillage3D) { village3DFailed = true; return; }
    if (loading) {
      loading.textContent = t("village_3d_loading");
      loading.classList.remove("hidden");
    }
    village3D = window.AtharVillage3D.create({
      container: wrap,
      districts: VILLAGE.districts,
      milestones: VILLAGE.milestones,
      housePos: housePos,
      emptyPlots: function () {
        var start = nextPlot(), out = [];
        for (var e = 0; e < 16; e++) {
          var plot = start + e;
          out.push(housePos({ username: "plot" + plot, plot_index: plot,
            district: VILLAGE.districts[plot % 4].id }));
        }
        return out;
      },
      districtLabel: districtLabel,
      milestoneNames: function () { return t("village_milestone_names"); },
      mosqueLabel: function () { return t("village_mosque_name"); },
      monumentStage: function () { return monumentState().stage; },
      monumentLabel: function () {
        return t("village_landmarks").monument + " · " +
          fmt(t("village_monument_stage"), monumentState().stage, null, null);
      },
      landmarkLabel: function (id) { return t("village_landmarks")[id] || ""; },
      waitingLabel: function () { return t("village_waiting_label"); },
      onMonumentTap: function () { gotoLandmark("monument"); },
      onWaitingTap: function (h) {
        gotoWaitingHouse(h); track("village_waiting_tap", String(h.number));
      },
      premiumPlots: VILLAGE_PREMIUM_PLOTS,
      premiumStyle: PREMIUM_HOUSE_STYLE,
      premiumLabel: premiumPlotLabel,
      onPremiumTap: function (plot) {
        gotoPremiumPlot(plot);
        track("village_premium_tap", String(plot.n));
      },
      noorHouseLabel: function () { return t("village_noor_house"); },
      flagEmoji: flagEmoji,
      dayNight: function () { return refreshVillageDayNight(false); },
      onTourChange: function (on) {
        villageTouring = !!on;
        refreshVillageDayNight(true);
      },
      lang: function () { return LANG; },
      ariaLabel: function () {
        return LANG === "en" ? "Interactive 3D Athar Village" : "قرية أَثَر ثلاثية الأبعاد التفاعلية";
      },
      isActive: function () { return currentPage === "village"; },
      onMosqueTap: function () {
        openMosqueSheet();
        flyVillageTo(1200, 690, Math.max(villageCam.scale, 1.05));
        track("village_mosque_tap", "mosque");
      },
      onHouseTap: function (house) {
        villageSearchState = { kind: "found", u: house.username };
        renderVillageSearchMsg(); gotoHouse(house);
        track("village_house_tap", house.district);
      },
      onReady: function () {
        wrap.classList.remove("hidden");
        if (loading) loading.classList.add("hidden");
        var canvas = $("#villageCanvas");
        if (canvas) canvas.style.visibility = "hidden";
        village3D.sync(villageHouses, villageSelected, LANG);
        refreshVillageDayNight(true);
        if (villageTouring && village3D.setTour) {
          if (villageTourRaf) { cancelAnimationFrame(villageTourRaf); villageTourRaf = 0; }
          village3D.setTour(true);
        }
        if (currentPage === "village") village3D.start();
        track("village_3d", "ready");
      },
      onFail: function () {
        village3DFailed = true; village3D = null;
        wrap.classList.add("hidden");
        if (loading) {
          loading.textContent = t("village_3d_fallback");
          loading.classList.remove("hidden");
          setTimeout(function () { loading.classList.add("hidden"); }, 6000);
        }
        var canvas = $("#villageCanvas");
        if (canvas) canvas.style.visibility = "";
        drawVillage(0); startVillageLoop();
        track("village_3d", "fallback");
      }
    });
  }
  function dnMix(a, b, k) {
    function rgb(h) { var n = parseInt(h.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    var A = rgb(a), B = rgb(b), out = "#";
    for (var i = 0; i < 3; i++) {
      var v = Math.round(A[i] + (B[i] - A[i]) * k).toString(16);
      out += v.length < 2 ? "0" + v : v;
    }
    return out;
  }
  function drawVillage(time) {
    if (village3D && village3D.isReady()) {
      village3D.sync(villageHouses, villageSelected, LANG);
      return;
    }
    var canvas = $("#villageCanvas"); if (!canvas) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var cw = canvas.clientWidth || 800, ch = canvas.clientHeight || 520;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    }
    var ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return;
    var tNow = time || 0;
    var dn = refreshVillageDayNight(false);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // sky glow behind the desert (screen space), by local-time phase
    var sky = ctx.createLinearGradient(0, 0, 0, ch);
    sky.addColorStop(0, dn.skyTop); sky.addColorStop(0.4, dn.skyMid);
    sky.addColorStop(0.75, dn.skyHorizon); sky.addColorStop(1, dn.fog);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, cw, ch);
    ctx.save();
    ctx.translate(cw / 2, ch / 2);
    ctx.scale(villageCam.scale, villageCam.scale);
    ctx.translate(-villageCam.x, -villageCam.y);
    drawDesert(ctx, tNow);
    ctx.restore();
    // dusk/night veil over the sand (labels stay readable: dark pills)
    if (dn.night > 0.02) {
      ctx.fillStyle = "rgba(18,20,58," + (dn.night * 0.34).toFixed(3) + ")";
      ctx.fillRect(0, 0, cw, ch);
    }
    // stars + moon / sun in screen space
    if (dn.starOpacity > 0.02) {
      var sr = seededRand(2026);
      for (var si = 0; si < 170; si++) {
        var sx = sr() * cw, sy = sr() * ch * 0.52, sr2 = 0.6 + sr() * 1.5;
        ctx.globalAlpha = dn.starOpacity *
          (0.45 + 0.55 * Math.abs(Math.sin(tNow / 900 + si * 1.37)));
        ctx.fillStyle = "#f7eed8";
        ctx.beginPath(); ctx.arc(sx, sy, sr2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    var bodyT = dn.phase === "night" ? dn.moonT : dn.sunT;
    var bodyElev = dn.phase === "night" ? dn.moonElevation : dn.sunElevation;
    var bx = cw * (0.12 + bodyT * 0.76), by = ch * (0.34 - Math.max(0.04, bodyElev) * 0.24);
    if (dn.phase === "night") {
      ctx.save();
      ctx.shadowColor = "rgba(242,234,210,0.9)"; ctx.shadowBlur = 26;
      ctx.fillStyle = "#f2ead2";
      ctx.beginPath(); ctx.arc(bx, by, 21, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = "rgba(180,172,150,0.55)";
      [[-6, -4, 4], [7, 5, 3], [2, -10, 2.6]].forEach(function (c) {
        ctx.beginPath(); ctx.arc(bx + c[0], by + c[1], c[2], 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    } else if (dn.daylight > 0.03) {
      ctx.save();
      ctx.shadowColor = "rgba(255,184,77,0.95)"; ctx.shadowBlur = 34;
      ctx.fillStyle = dn.phase === "day" ? "#ffd98a" : "#ffab52";
      ctx.beginPath(); ctx.arc(bx, by, 24, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function ellipse(ctx, x, y, rx, ry) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  }
  function pill(ctx, x, y, text, font, bg, fg) {
    ctx.font = font;
    var w = ctx.measureText(text).width + 26, h = 34;
    ctx.fillStyle = "rgba(74,50,32,0.28)";
    rr(ctx, x - w / 2, y - h / 2 + 3, w, h, 17); ctx.fill();
    ctx.fillStyle = bg; rr(ctx, x - w / 2, y - h / 2, w, h, 17); ctx.fill();
    ctx.strokeStyle = "rgba(217,168,92,0.8)"; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 1);
  }
  function palm(ctx, x, y, s, sway) {
    ctx.strokeStyle = "rgba(107,63,36,0.25)"; ctx.lineWidth = 7 * s;
    ctx.beginPath(); ctx.moveTo(x + 8 * s, y + 4 * s); ctx.lineTo(x + 34 * s, y + 10 * s); ctx.stroke();
    ctx.strokeStyle = "#7A4A26"; ctx.lineWidth = 7 * s; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 6 * s, y - 44 * s, x + 16 * s, y - 78 * s); ctx.stroke();
    var tx = x + 16 * s, ty = y - 78 * s;
    ctx.strokeStyle = "#556b2f"; ctx.lineWidth = 5 * s;
    for (var i = 0; i < 7; i++) {
      var a = -Math.PI * 0.95 + i * (Math.PI * 0.95 / 6) + sway;
      ctx.beginPath(); ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + Math.cos(a) * 42 * s, ty + Math.sin(a) * 42 * s - 12 * s,
        tx + Math.cos(a) * 66 * s, ty + Math.sin(a) * 66 * s + 20 * s);
      ctx.stroke();
    }
    ctx.fillStyle = "#C79A3B";
    [[-8, 8], [6, 12], [0, 18]].forEach(function (o) {
      ctx.beginPath(); ctx.arc(tx + o[0] * s, ty + o[1] * s, 5 * s, 0, Math.PI * 2); ctx.fill();
    });
  }
  function drawHouse(ctx, house, time) {
    var pos = housePos(house), x = pos.x, y = pos.y;
    var big = house.username === "nooralawwaleen";
    var w = big ? 96 : 62 + hashStr(house.username + "#w") * 14;
    var h = w * 0.78, skew = w * 0.18, lift = w * 0.2;
    var walls = ["#c97b3d", "#cf7f2a", "#a85424", "#be6e33"];
    var wall = walls[Math.floor(hashStr(house.username) * walls.length)];
    var hs = house.house_style || {}, tier = house.style_tier || 0;
    var wallMap = { sand: "#d9a45c", cream: "#efdfba", rose: "#c98a6b",
      olive: "#9aa05e", clay: "#a85424" };
    if (wallMap[hs.wall]) wall = wallMap[hs.wall];
    var dome = hs.roof ? hs.roof === "dome"
      : hashStr(house.username + "#d") > 0.55 || big;
    if (tier >= 3) { // red carpet
      ctx.fillStyle = "#9b2c2c";
      ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y);
      ctx.lineTo(x + 16, y + 26); ctx.lineTo(x - 16, y + 26);
      ctx.closePath(); ctx.fill();
    }
    var selected = villageSelected && villageSelected.username === house.username;
    // shadow + selected ring
    ctx.fillStyle = "rgba(107,63,36,0.28)";
    ellipse(ctx, x + 10, y + 8, w * 0.72, w * 0.2); ctx.fill();
    if (selected) {
      var pulse = 1 + Math.sin(time / 260) * 0.06;
      ctx.strokeStyle = "#C79A3B"; ctx.lineWidth = 5;
      ellipse(ctx, x, y + 6, w * 0.85 * pulse, w * 0.3 * pulse); ctx.stroke();
      ctx.strokeStyle = "rgba(199,154,59,0.45)"; ctx.lineWidth = 11;
      ellipse(ctx, x, y + 6, w * 0.95 * pulse, w * 0.36 * pulse); ctx.stroke();
    }
    // side wall (oblique depth)
    ctx.fillStyle = "#a8662e";
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y - h); ctx.lineTo(x + w / 2 + skew, y - h - lift);
    ctx.lineTo(x + w / 2 + skew, y - lift); ctx.lineTo(x + w / 2, y);
    ctx.closePath(); ctx.fill();
    // front wall with soft gradient
    var g = ctx.createLinearGradient(x, y - h, x, y);
    g.addColorStop(0, wall); g.addColorStop(1, "#a85424");
    ctx.fillStyle = g;
    rr(ctx, x - w / 2, y - h, w, h, 5); ctx.fill();
    ctx.strokeStyle = "rgba(107,63,36,0.35)"; ctx.lineWidth = 1.6; ctx.stroke();
    // roof slab / parapet
    ctx.fillStyle = "#8a4a1e";
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 4, y - h); ctx.lineTo(x - w / 2 + skew - 4, y - h - lift);
    ctx.lineTo(x + w / 2 + skew + 4, y - h - lift); ctx.lineTo(x + w / 2 + 4, y - h);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(107,63,36,0.4)"; ctx.stroke();
    if (dome) {
      var dg = ctx.createLinearGradient(x, y - h - lift - w * 0.42, x, y - h - lift);
      if (tier >= 1) { dg.addColorStop(0, "#e8c766"); dg.addColorStop(1, "#b8860b"); }
      else { dg.addColorStop(0, "#1F6B5E"); dg.addColorStop(1, "#14524B"); }
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(x + skew / 2, y - h - lift + 2, w * 0.34, Math.PI, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#C79A3B";
      ctx.beginPath(); ctx.arc(x + skew / 2, y - h - lift - w * 0.38, 4.5, 0, Math.PI * 2); ctx.fill();
    } else {
      // roof beams (traditional Madinah mud-house detail)
      ctx.strokeStyle = "rgba(107,63,36,0.55)"; ctx.lineWidth = 3;
      for (var i = 0; i < 4; i++) {
        var bx = x - w / 2 + 8 + i * (w - 16) / 3;
        ctx.beginPath(); ctx.moveTo(bx, y - h + 3); ctx.lineTo(bx + skew, y - h - lift + 3); ctx.stroke();
      }
    }
    // arched door
    var dw = w * 0.26, dh = h * 0.58;
    var doorMap = { brown: "#5F3A20", teal: "#174F4A", olive: "#4c5e28", maroon: "#6e2434" };
    ctx.fillStyle = doorMap[hs.door] || (big ? "#174F4A" : ["#174F4A", "#5F3A20", "#4c5e28"][Math.floor(hashStr(house.username + "#door") * 3)]);
    ctx.beginPath();
    ctx.moveTo(x - dw / 2, y); ctx.lineTo(x - dw / 2, y - dh + dw / 2);
    ctx.arc(x, y - dh + dw / 2, dw / 2, Math.PI, 0);
    ctx.lineTo(x + dw / 2, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#D9B45C";
    ctx.beginPath(); ctx.arc(x + dw * 0.28, y - dh * 0.45, 2.6, 0, Math.PI * 2); ctx.fill();
    // warm windows (glow after dark)
    var dnH = villageDn || refreshVillageDayNight(false);
    ctx.save();
    if (dnH.night > 0.05) {
      ctx.shadowColor = "rgba(255,184,77,0.95)";
      ctx.shadowBlur = 16 * dnH.night;
    }
    ctx.fillStyle = dnH.night > 0.05 ? "#ffd98a" : "#FFE9A8";
    [[-0.32, -0.68], [0.32, -0.68]].forEach(function (o) {
      rr(ctx, x + o[0] * w - 6, y + o[1] * h - 7, 12, 14, 5); ctx.fill();
      ctx.strokeStyle = "rgba(107,63,36,0.5)"; ctx.lineWidth = 1.4; ctx.stroke();
    });
    ctx.restore();
    if (house.country_code && flagEmoji(house.country_code)) {
      var fx = x - w * 0.34, fy = y - h - lift - (dome ? w * 0.3 : 6);
      ctx.strokeStyle = "#6B3F24"; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 52); ctx.stroke();
      ctx.font = "34px 'Apple Color Emoji','Segoe UI Emoji',sans-serif";
      ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText(flagEmoji(house.country_code), fx + 3, fy - 40);
    }
    if (big) pill(ctx, x, y - h - lift - w * 0.62, "🏠 " + t("village_noor_house") + " · 0",
      "700 25px Tajawal, sans-serif", "#174F4A", "#F7EED8");
    else {
      var label = (house.founding ? "⭐ @" : "@") + (house.username.length > 18 ? house.username.slice(0, 17) + "…" : house.username) +
        " · " + (Number(house.plot_index) || 0);
      pill(ctx, x, y - h - lift - 34, label, "700 21px Tajawal, sans-serif",
        selected ? "#C79A3B" : "rgba(46,31,14,0.92)", selected ? "#2E1F0E" : "#f0b35e");
    }
  }
  function drawMosque(ctx) {
    var x = 1200, y = 690;
    ctx.fillStyle = "rgba(107,63,36,0.25)"; ellipse(ctx, x + 16, y + 14, 190, 42); ctx.fill();
    ctx.fillStyle = "#d98e3f"; ellipse(ctx, x, y + 8, 205, 48); ctx.fill();
    // minaret
    ctx.fillStyle = "#cc8438"; rr(ctx, x + 128, y - 215, 34, 215, 6); ctx.fill();
    ctx.strokeStyle = "rgba(107,63,36,0.4)"; ctx.stroke();
    ctx.fillStyle = "#174F4A";
    ctx.beginPath(); ctx.moveTo(x + 120, y - 215); ctx.lineTo(x + 145, y - 268);
    ctx.lineTo(x + 170, y - 215); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#FFE9A8"; rr(ctx, x + 138, y - 190, 14, 26, 7); ctx.fill();
    // prayer hall
    var g = ctx.createLinearGradient(x, y - 120, x, y);
    g.addColorStop(0, "#d99a4e"); g.addColorStop(1, "#cf7f2a");
    ctx.fillStyle = g; rr(ctx, x - 125, y - 118, 250, 118, 8); ctx.fill();
    ctx.strokeStyle = "rgba(107,63,36,0.45)"; ctx.lineWidth = 2; ctx.stroke();
    // great dome
    var dg = ctx.createLinearGradient(x, y - 230, x, y - 118);
    dg.addColorStop(0, "#1F6B5E"); dg.addColorStop(1, "#14524B");
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.arc(x, y - 116, 86, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#C79A3B"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 86, y - 116); ctx.lineTo(x + 86, y - 116); ctx.stroke();
    ctx.fillStyle = "#C79A3B";
    ctx.beginPath(); ctx.arc(x, y - 212, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#C79A3B"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x + 4, y - 228, 13, Math.PI * 0.35, Math.PI * 1.65); ctx.stroke();
    // arches (lit warm at night)
    var dnM = villageDn || refreshVillageDayNight(false);
    ctx.save();
    if (dnM.night > 0.05) {
      ctx.shadowColor = "rgba(255,184,77,0.95)";
      ctx.shadowBlur = 20 * dnM.night;
    }
    for (var i = -2; i <= 2; i++) {
      var ax = x + i * 46;
      ctx.fillStyle = i === 0 ? "#174F4A" : (dnM.night > 0.05 ? "#ffd98a" : "#FFE9A8");
      ctx.beginPath();
      ctx.moveTo(ax - 14, y); ctx.lineTo(ax - 14, y - 52);
      ctx.arc(ax, y - 52, 14, Math.PI, 0); ctx.lineTo(ax + 14, y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(107,63,36,0.5)"; ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.restore();
    pill(ctx, x, y - 282, "🕌 " + t("village_mosque_name"),
      "800 26px Tajawal, sans-serif", "rgba(46,31,14,0.94)", "#f0b35e");
  }
  function drawWell(ctx, x, y, s, ghost) {
    ctx.save(); if (ghost) ctx.globalAlpha = 0.45;
    ctx.fillStyle = "rgba(107,63,36,0.25)"; ellipse(ctx, x + 8 * s, y + 8 * s, 58 * s, 17 * s); ctx.fill();
    ctx.fillStyle = "#9a6228"; ellipse(ctx, x, y, 52 * s, 22 * s); ctx.fill();
    ctx.fillStyle = ghost ? "#a8662e" : "#1F6B5E"; ellipse(ctx, x, y - 4 * s, 38 * s, 15 * s); ctx.fill();
    ctx.strokeStyle = "#7A4A26"; ctx.lineWidth = 7 * s; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x - 46 * s, y); ctx.lineTo(x - 46 * s, y - 86 * s);
    ctx.moveTo(x + 46 * s, y); ctx.lineTo(x + 46 * s, y - 86 * s); ctx.stroke();
    ctx.fillStyle = ghost ? "#9a6228" : "#8f4520";
    ctx.beginPath(); ctx.moveTo(x - 62 * s, y - 82 * s); ctx.lineTo(x, y - 122 * s);
    ctx.lineTo(x + 62 * s, y - 82 * s); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(107,63,36,0.7)"; ctx.lineWidth = 2.4 * s;
    ctx.beginPath(); ctx.moveTo(x, y - 86 * s); ctx.lineTo(x, y - 38 * s); ctx.stroke();
    ctx.fillStyle = "#6B3F24"; rr(ctx, x - 11 * s, y - 40 * s, 22 * s, 20 * s, 4 * s); ctx.fill();
    ctx.restore();
  }
  function drawStall(ctx, x, y, s, colorA, colorB, ghost) {
    ctx.save(); if (ghost) ctx.globalAlpha = 0.45;
    ctx.fillStyle = "rgba(107,63,36,0.25)"; ellipse(ctx, x + 8 * s, y + 6 * s, 62 * s, 16 * s); ctx.fill();
    ctx.fillStyle = "#cf7f2a"; rr(ctx, x - 48 * s, y - 46 * s, 96 * s, 46 * s, 5 * s); ctx.fill();
    ctx.strokeStyle = "rgba(107,63,36,0.45)"; ctx.lineWidth = 1.8 * s; ctx.stroke();
    // goods
    ["#C79A3B", "#7A4A26", "#8f4520", "#cf7f2a"].forEach(function (c, i) {
      ctx.fillStyle = ghost ? "#a8662e" : c;
      ctx.beginPath(); ctx.arc(x - 32 * s + i * 21 * s, y - 30 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
    });
    // striped awning
    for (var i = 0; i < 6; i++) {
      ctx.fillStyle = ghost ? (i % 2 ? "#C9A878" : "#9a6228") : (i % 2 ? colorA : colorB);
      ctx.beginPath();
      var ax = x - 58 * s + i * 19.4 * s;
      ctx.moveTo(ax, y - 52 * s); ctx.lineTo(ax + 12 * s, y - 84 * s);
      ctx.lineTo(ax + 31 * s, y - 84 * s); ctx.lineTo(ax + 19.4 * s, y - 52 * s);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // Special plots: golden outlined empty land + a translucent ghost
  // of the grander premium house (dome + tower + garden + gold sign),
  // previewing PREMIUM_HOUSE_STYLE until the plot is sold.
  function drawPremiumPlots(ctx, time) {
    VILLAGE_PREMIUM_PLOTS.forEach(function (pp) {
      var sel = villageSelectedPremium && villageSelectedPremium.n === pp.n;
      var w = PREMIUM_HOUSE_STYLE.plotW, h = PREMIUM_HOUSE_STYLE.plotH;
      var top = pp.y - h / 2, left = pp.x - w / 2;
      // golden plot boundary (large: garden + courtyard inside)
      ctx.save();
      ctx.fillStyle = sel ? "rgba(199,154,59,0.34)" : "rgba(199,154,59,0.16)";
      rr(ctx, left, top, w, h, 16); ctx.fill();
      ctx.strokeStyle = "#C79A3B"; ctx.lineWidth = sel ? 6 : 4;
      ctx.setLineDash([16, 9]); ctx.stroke(); ctx.restore();
      // courtyard (حوش): paved inner yard in front of the house
      ctx.fillStyle = "rgba(233,217,174,0.9)";
      rr(ctx, left + 18, pp.y + 18, w - 36, h / 2 - 30, 12); ctx.fill();
      ctx.strokeStyle = "rgba(138,90,18,0.55)"; ctx.lineWidth = 2; ctx.stroke();
      // garden beds with palms/flowers either side of the courtyard
      [-1, 1].forEach(function (side) {
        var gx = pp.x + side * (w / 2 - 42);
        ctx.fillStyle = "rgba(95,107,58,0.75)";
        ellipse(ctx, gx, pp.y + 52, 34, 20); ctx.fill();
        ctx.strokeStyle = "#5F6B3A"; ctx.lineWidth = 4; ctx.lineCap = "round";
        for (var i = 0; i < 5; i++) {
          var a = Math.PI * (0.15 + i * 0.18);
          ctx.beginPath(); ctx.moveTo(gx, pp.y + 40);
          ctx.quadraticCurveTo(gx + Math.cos(a) * 28, pp.y + 16 - Math.sin(a) * 20,
            gx + Math.cos(a) * 42, pp.y + 30 - Math.sin(a) * 12); ctx.stroke();
        }
        ctx.fillStyle = "#C79A3B";
        [[-14, 58], [10, 66], [20, 50]].forEach(function (o) {
          ctx.beginPath(); ctx.arc(gx + o[0], pp.y + o[1], 3.4, 0, Math.PI * 2); ctx.fill();
        });
      });
      // ghost grander house at the back of the plot
      ctx.save(); ctx.globalAlpha = 0.62;
      var hw = 98, hh = 76, hx = pp.x - 10, hy = pp.y + 14; // 2x normal house area
      ctx.fillStyle = PREMIUM_HOUSE_STYLE.wall;
      rr(ctx, hx - hw / 2, hy - hh, hw, hh, 6); ctx.fill();
      ctx.strokeStyle = PREMIUM_HOUSE_STYLE.roof; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = PREMIUM_HOUSE_STYLE.wall;
      rr(ctx, hx + hw / 2 - 4, hy - hh - 50, 32, hh + 50, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = PREMIUM_HOUSE_STYLE.domeColor;
      ctx.beginPath();
      ctx.moveTo(hx + hw / 2 - 10, hy - hh - 50);
      ctx.lineTo(hx + hw / 2 + 12, hy - hh - 86);
      ctx.lineTo(hx + hw / 2 + 34, hy - hh - 50);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(hx - 10, hy - hh, 40, Math.PI, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PREMIUM_HOUSE_STYLE.trim;
      ctx.beginPath(); ctx.arc(hx - 10, hy - hh - 45, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#174F4A";
      ctx.beginPath();
      ctx.moveTo(hx - 13, hy); ctx.lineTo(hx - 13, hy - 34);
      ctx.arc(hx, hy - 34, 13, Math.PI, 0); ctx.lineTo(hx + 13, hy);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#FFE9A8";
      [[-36, -56], [18, -56]].forEach(function (o) {
        rr(ctx, hx + o[0], hy + o[1], 13, 16, 6); ctx.fill();
      });
      ctx.restore();
      // gold sign, always visible
      pill(ctx, pp.x, pp.y - 132, premiumPlotLabel(pp),
        "800 23px Tajawal, sans-serif",
        sel ? "#C79A3B" : "rgba(46,31,14,0.94)", sel ? "#2E1F0E" : "#f0b35e");
    });
  }

  // 60,000 waiting houses in 2D: prerendered city texture at far
  // zoom, visible-only houses when zoomed in. No DOM, no labels.
  var cityTex2D = null, walkers2D = null, walkers2DAt = 0;
  var villageReducedMotion = false;
  try { villageReducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  function cityLayout2D() {
    return window.AtharVillage3D && window.AtharVillage3D.cityLayout
      ? window.AtharVillage3D.cityLayout() : null;
  }
  function hexCss(n) { return "#" + ("000000" + n.toString(16)).slice(-6); }
  function buildCityTexture(L) {
    var k = 0.1, x0 = -7000, y0 = -5800;
    var c = document.createElement("canvas");
    c.width = 1640; c.height = 1340;
    var g = c.getContext("2d"); if (!g) return null;
    g.scale(k, k); g.translate(-x0, -y0);
    // sandy lanes
    g.strokeStyle = "#f2d492"; g.lineWidth = 34; g.lineCap = "butt";
    g.beginPath();
    for (var gx = -210; gx <= 210; gx += 5) {
      g.moveTo(1200 + gx * 40, -5600); g.lineTo(1200 + gx * 40, 7300);
    }
    for (var gy = -180; gy <= 180; gy += 4) {
      g.moveTo(-6800, 860 + gy * 36); g.lineTo(9200, 860 + gy * 36);
    }
    g.stroke();
    // avenues + ring
    g.strokeStyle = "#f7e3ae"; g.lineWidth = 130;
    g.beginPath(); g.moveTo(1200, -5600); g.lineTo(1200, 7300);
    g.moveTo(-6800, 860); g.lineTo(9200, 860); g.stroke();
    g.lineWidth = 80; g.beginPath();
    g.moveTo(-5600, 860 + 0.554 * 6800); g.lineTo(8000, 860 - 0.554 * 6800);
    g.moveTo(-5600, 860 - 0.554 * 6800); g.lineTo(8000, 860 + 0.554 * 6800);
    g.stroke();
    g.lineWidth = 70; g.beginPath();
    g.ellipse(1200, 860, 900 * 1.345, 700 * 1.345, 0, 0, Math.PI * 2); g.stroke();
    // farm valleys + river/wadi (terrain first, no houses there)
    var GREENS = ["#4a8a35", "#5a9a3e", "#3f7a2e", "#6aa84a", "#87a83e"];
    (L.farms || []).forEach(function (f) {
      for (var fy = f.y - f.ry; fy < f.y + f.ry; fy += 175) {
        for (var fx = f.x - f.rx; fx < f.x + f.rx; fx += 240) {
          var fdx = (fx - f.x) / f.rx, fdy = (fy - f.y) / f.ry;
          if (fdx * fdx + fdy * fdy >= 0.92) continue;
          g.fillStyle = GREENS[Math.floor(hashStr("farm" + fx + "," + fy) * 997) % GREENS.length];
          g.fillRect(fx - 114, fy - 81, 228, 163);
        }
      }
    });
    function riverPath(g2, xFn, width, col) {
      g2.strokeStyle = col; g2.lineWidth = width; g2.lineCap = "round";
      g2.beginPath();
      for (var ry = -5800; ry <= 7400; ry += 220) {
        var rx = xFn(ry);
        if (ry === -5800) g2.moveTo(rx, ry); else g2.lineTo(rx, ry);
      }
      g2.stroke();
    }
    if (L.riverX) {
      riverPath(g, L.riverX, 620, "#4a8a35");
      riverPath(g, L.riverX, 360, "#1f7a8c");
      riverPath(g, L.wadiX, 300, "#d9b878");
      riverPath(g, L.wadiX, 150, "#c9a45e");
      g.fillStyle = "#8a653a";
      [-1200, 860, 3000].forEach(function (by) {
        g.fillRect(L.riverX(by) - 330, by - 55, 660, 110);
      });
    }
    // gardens
    g.fillStyle = "#3f7a2e";
    L.gardens.forEach(function (gd) {
      g.beginPath(); g.arc(gd.x, gd.y, 17, 0, Math.PI * 2); g.fill();
    });
    // waiting houses (unnamed)
    var last = "";
    L.houses.forEach(function (h) {
      var col = hexCss(h.color);
      if (col !== last) { g.fillStyle = col; last = col; }
      g.fillRect(h.x - h.w / 2, h.y - h.h, h.w, h.h);
    });
    return { canvas: c, x0: x0, y0: y0, k: k };
  }
  function drawCity2D(ctx, nk) {
    var L = cityLayout2D(); if (!L) return;
    var canvas = ctx.canvas;
    var cw = canvas.clientWidth || 800, ch = canvas.clientHeight || 520;
    var sc = villageCam.scale;
    var vx0 = villageCam.x - cw / 2 / sc - 120, vx1 = villageCam.x + cw / 2 / sc + 120;
    var vy0 = villageCam.y - ch / 2 / sc - 160, vy1 = villageCam.y + ch / 2 / sc + 120;
    // district colour zones
    var tints = ["rgba(180,95,38,0.13)", "rgba(85,107,47,0.13)",
      "rgba(143,69,32,0.13)", "rgba(138,74,30,0.13)"];
    ctx.fillStyle = tints[0]; ctx.fillRect(vx0, vy0, 1200 - vx0, 860 - vy0);
    ctx.fillStyle = tints[1]; ctx.fillRect(1200, vy0, vx1 - 1200, 860 - vy0);
    ctx.fillStyle = tints[2]; ctx.fillRect(1200, 860, vx1 - 1200, vy1 - 860);
    ctx.fillStyle = tints[3]; ctx.fillRect(vx0, 860, 1200 - vx0, vy1 - 860);
    if (sc < 0.16) {
      if (!cityTex2D) cityTex2D = buildCityTexture(L);
      if (cityTex2D) {
        ctx.save(); if (nk > 0.05) ctx.globalAlpha = 1 - nk * 0.25;
        ctx.drawImage(cityTex2D.canvas, cityTex2D.x0, cityTex2D.y0,
          cityTex2D.canvas.width / cityTex2D.k,
          cityTex2D.canvas.height / cityTex2D.k);
        ctx.restore(); return;
      }
    }
    // terrain: farm valleys + river/wadi + bridges (visible range)
    var GREENS2 = ["#4a8a35", "#5a9a3e", "#3f7a2e", "#6aa84a", "#87a83e"];
    (L.farms || []).forEach(function (f) {
      if (f.x + f.rx < vx0 || f.x - f.rx > vx1 || f.y + f.ry < vy0 || f.y - f.ry > vy1) return;
      for (var fy = f.y - f.ry; fy < f.y + f.ry; fy += 175) {
        for (var fx = f.x - f.rx; fx < f.x + f.rx; fx += 240) {
          var fdx = (fx - f.x) / f.rx, fdy = (fy - f.y) / f.ry;
          if (fdx * fdx + fdy * fdy >= 0.92) continue;
          if (fx < vx0 - 240 || fx > vx1 + 240 || fy < vy0 - 175 || fy > vy1 + 175) continue;
          ctx.fillStyle = GREENS2[Math.floor(hashStr("farm" + fx + "," + fy) * 997) % GREENS2.length];
          ctx.fillRect(fx - 114, fy - 81, 228, 163);
        }
      }
    });
    if (L.riverX) {
      var drawRiver = function (xFn, width, col) {
        ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = "round";
        ctx.beginPath();
        for (var ry = Math.max(-5800, vy0 - 300); ry <= Math.min(7400, vy1 + 300); ry += 220) {
          var rx = xFn(ry);
          if (ry <= Math.max(-5800, vy0 - 300)) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.stroke();
      };
      drawRiver(L.riverX, 620, "#4a8a35");
      drawRiver(L.riverX, 360, dnMix("#1f7a8c", "#1a3a5e", nk));
      drawRiver(L.wadiX, 300, "#d9b878");
      drawRiver(L.wadiX, 150, "#c9a45e");
      ctx.fillStyle = "#8a653a";
      [-1200, 860, 3000].forEach(function (by) {
        if (by > vy0 - 200 && by < vy1 + 200)
          ctx.fillRect(L.riverX(by) - 330, by - 55, 660, 110);
      });
    }
    // sandy lanes (visible only)
    ctx.strokeStyle = dnMix("#f2d492", "#5a4a72", nk);
    ctx.lineWidth = 34; ctx.lineCap = "butt"; ctx.beginPath();
    for (var gx = Math.ceil((vx0 - 1200) / 200) * 5; gx * 40 + 1200 <= vx1; gx += 5) {
      ctx.moveTo(1200 + gx * 40, vy0); ctx.lineTo(1200 + gx * 40, vy1);
    }
    for (var gy = Math.ceil((vy0 - 860) / 144) * 4; gy * 36 + 860 <= vy1; gy += 4) {
      ctx.moveTo(vx0, 860 + gy * 36); ctx.lineTo(vx1, 860 + gy * 36);
    }
    ctx.stroke();
    // avenues + ring + diagonals
    ctx.strokeStyle = dnMix("#f7e3ae", "#665a82", nk);
    ctx.lineWidth = 130; ctx.beginPath();
    ctx.moveTo(1200, vy0); ctx.lineTo(1200, vy1); ctx.stroke();
    ctx.lineWidth = 112; ctx.beginPath();
    ctx.moveTo(vx0, 860); ctx.lineTo(vx1, 860); ctx.stroke();
    ctx.lineWidth = 80; ctx.beginPath();
    ctx.moveTo(vx0, 860 + 0.554 * (1200 - vx0));
    ctx.lineTo(vx1, 860 - 0.554 * (vx1 - 1200));
    ctx.moveTo(vx0, 860 - 0.554 * (1200 - vx0));
    ctx.lineTo(vx1, 860 + 0.554 * (vx1 - 1200)); ctx.stroke();
    ctx.lineWidth = 70; ctx.beginPath();
    ctx.ellipse(1200, 860, 900 * 1.345, 700 * 1.345, 0, 0, Math.PI * 2);
    ctx.stroke();
    // gardens / palm squares (visible only)
    L.gardens.forEach(function (gd) {
      if (gd.x < vx0 || gd.x > vx1 || gd.y < vy0 || gd.y > vy1) return;
      ctx.fillStyle = "#3f7a2e";
      ctx.beginPath(); ctx.arc(gd.x, gd.y, 17, 0, Math.PI * 2); ctx.fill();
      if (sc > 0.3) palm(ctx, gd.x, gd.y + 8, 0.32, 0);
    });
    // waiting houses (visible only, back to front by row)
    var last = "";
    for (var i = 0; i < L.houses.length; i++) {
      var h = L.houses[i];
      if (h.x < vx0 || h.x > vx1 || h.y < vy0 || h.y > vy1) continue;
      var col = hexCss(h.color);
      if (col !== last) { ctx.fillStyle = col; last = col; }
      ctx.fillRect(h.x - h.w / 2, h.y - h.h, h.w, h.h);
      ctx.fillStyle = hexCss(h.roof); last = "";
      ctx.beginPath();
      ctx.moveTo(h.x - h.w / 2 - 2, h.y - h.h);
      ctx.lineTo(h.x - h.w / 2 + 7, h.y - h.h - 8);
      ctx.lineTo(h.x + h.w / 2 + 7, h.y - h.h - 8);
      ctx.lineTo(h.x + h.w / 2 + 2, h.y - h.h);
      ctx.closePath(); ctx.fill();
      if (sc > 0.45) {
        ctx.fillStyle = "#5f3a20";
        ctx.fillRect(h.x - 4, h.y - 13, 8, 13);
      }
    }
    // house numbers: visible houses only, sufficient zoom, capped
    if (sc > 0.5) {
      var drawnNums = 0;
      ctx.font = "700 15px Tajawal, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (var ni = 0; ni < L.houses.length && drawnNums < 170; ni++) {
        var nh = L.houses[ni];
        if (nh.x < vx0 || nh.x > vx1 || nh.y < vy0 || nh.y > vy1) continue;
        var txt = String(nh.number);
        var tw = ctx.measureText(txt).width + 12;
        ctx.fillStyle = "rgba(255,249,234,0.96)";
        rr(ctx, nh.x - tw / 2, nh.y - nh.h - 24, tw, 19, 9); ctx.fill();
        ctx.strokeStyle = "rgba(199,154,59,0.9)"; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = "#174F4A";
        ctx.fillText(txt, nh.x, nh.y - nh.h - 14);
        drawnNums++;
      }
    }
  }
  function drawWalkers2D(ctx, time) {
    if (!window.AtharVillage3D || !window.AtharVillage3D.makeWalkers) return;
    if (!walkers2D) walkers2D = window.AtharVillage3D.makeWalkers(110, "v2d");
    var dt = walkers2DAt ? (time - walkers2DAt) / 1000 : 0;
    walkers2DAt = time;
    if (!villageReducedMotion && !document.hidden && time)
      window.AtharVillage3D.stepWalkers(walkers2D, dt);
    var canvas = ctx.canvas, sc = villageCam.scale;
    var cw = canvas.clientWidth || 800, ch = canvas.clientHeight || 520;
    var vx0 = villageCam.x - cw / 2 / sc - 60, vx1 = villageCam.x + cw / 2 / sc + 60;
    var vy0 = villageCam.y - ch / 2 / sc - 60, vy1 = villageCam.y + ch / 2 / sc + 60;
    var cap = sc < 0.08 ? 35 : sc < 0.2 ? 65 : 110;
    var drawn = 0;
    for (var i = 0; i < walkers2D.length && drawn < cap; i++) {
      var w = walkers2D[i];
      var x = w.x + (w.dir >= 2 ? w.side : 0);
      var y = w.y + (w.dir < 2 ? w.side : 0);
      if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue;
      drawn++;
      var s = Math.max(0.55, Math.min(1.15, sc * 1.6));
      var bob = villageReducedMotion ? 0 : Math.abs(Math.sin(w.phase)) * 2.2 * s;
      var swing = villageReducedMotion ? 0 : Math.sin(w.phase) * 6 * s;
      ctx.fillStyle = "rgba(107,63,36,0.25)";
      ctx.beginPath(); ctx.ellipse(x, y + 2 * s, 9 * s, 3 * s, 0, 0, Math.PI * 2); ctx.fill();
      // thobe (faceless villager, no label)
      ctx.fillStyle = hexCss(w.color);
      ctx.beginPath();
      ctx.moveTo(x - 5 * s, y - 20 * s - bob); ctx.lineTo(x + 5 * s, y - 20 * s - bob);
      ctx.lineTo(x + 8 * s, y); ctx.lineTo(x - 8 * s, y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = hexCss(w.color); ctx.lineWidth = 3.4 * s; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x - 5 * s, y - 18 * s - bob);
      ctx.lineTo(x - 9 * s, y - 8 * s - bob + swing);
      ctx.moveTo(x + 5 * s, y - 18 * s - bob);
      ctx.lineTo(x + 9 * s, y - 8 * s - bob - swing);
      ctx.stroke();
      ctx.fillStyle = "#c98a5e";
      ctx.beginPath(); ctx.arc(x, y - 25 * s - bob, 5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#f7eed8";
      ctx.beginPath(); ctx.arc(x, y - 27 * s - bob, 5.4 * s, Math.PI, 0); ctx.fill();
    }
    return drawn;
  }
  function drawDesert(ctx, time) {
    var sway = Math.sin(time / 1400) * 0.03;
    var dn = villageDn || refreshVillageDayNight(false), nk = dn.night;
    // sand base: sandy gold by day, deep blue-purple desert at night
    var sand = ctx.createLinearGradient(0, -200, 0, 1800);
    sand.addColorStop(0, dnMix("#d98e35", "#3a3358", nk));
    sand.addColorStop(0.5, dnMix("#d98e35", "#322b4e", nk));
    sand.addColorStop(1, dnMix("#b8681e", "#2a2444", nk));
    ctx.fillStyle = sand;
    var _cw = ctx.canvas.clientWidth || 800, _ch = ctx.canvas.clientHeight || 520;
    ctx.fillRect(villageCam.x - _cw / villageCam.scale, villageCam.y - _ch / villageCam.scale,
      _cw * 2 / villageCam.scale, _ch * 2 / villageCam.scale);
    drawCity2D(ctx, nk);
    // dunes
    ctx.strokeStyle = "rgba(166,111,53,0.45)"; ctx.lineWidth = 5; ctx.lineCap = "round";
    var rand = seededRand(42);
    for (var i = 0; i < 26; i++) {
      var dx = -300 + rand() * 3000, dy = 120 + rand() * 1550, dw = 160 + rand() * 320;
      ctx.beginPath(); ctx.moveTo(dx, dy);
      ctx.quadraticCurveTo(dx + dw / 2, dy - 34 - rand() * 30, dx + dw, dy); ctx.stroke();
    }
    // mountains of Madinah on the horizon
    [[-500, 300, dnMix("#b0622f", "#2e2a4e", nk), 0.55],
     [-500, 240, dnMix("#8f4520", "#262142", nk), 0.78],
     [-500, 185, dnMix("#6e3318", "#1d1936", nk), 0.95]]
      .forEach(function (layer, li) {
        var r2 = seededRand(7 + li * 13);
        ctx.fillStyle = layer[2]; ctx.globalAlpha = layer[3];
        ctx.beginPath(); ctx.moveTo(layer[0], layer[1]);
        for (var x = layer[0]; x <= 2900; x += 170) {
          ctx.lineTo(x + 85, layer[1] - 70 - r2() * 120);
          ctx.lineTo(x + 170, layer[1] - r2() * 36);
        }
        ctx.lineTo(2900, layer[1] + 160); ctx.lineTo(layer[0], layer[1] + 160);
        ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      });
    // square district ground tints (grid neighbourhoods)
    VILLAGE.districts.forEach(function (d) {
      ctx.fillStyle = d.tint;
      ctx.fillRect(d.x - VILLAGE_GRID.dx * 2.5, d.y - VILLAGE_GRID.dy * 2.5,
        VILLAGE_GRID.dx * 5, VILLAGE_GRID.dy * 5);
    });
    // tidy dirt streets: main cross avenues + grid streets between
    // the house rows/columns of every district (straight, not curved)
    ctx.lineCap = "butt";
    ctx.strokeStyle = dnMix("#c68b45", "#4a3f66", nk);
    ctx.lineWidth = 64;
    ctx.beginPath();
    ctx.moveTo(60, VILLAGE.center.y); ctx.lineTo(2340, VILLAGE.center.y);
    ctx.moveTo(VILLAGE.center.x, 120); ctx.lineTo(VILLAGE.center.x, 1600);
    ctx.stroke();
    ctx.lineWidth = 46; // wider dirt streets
    VILLAGE.districts.forEach(function (d) {
      ctx.beginPath();
      for (var gi = -2; gi <= 2; gi++) {
        var gx = d.x + (gi + 0.5) * VILLAGE_GRID.dx;
        var gy = d.y + (gi + 0.5) * VILLAGE_GRID.dy;
        ctx.moveTo(gx, d.y - VILLAGE_GRID.dy * 2.5); ctx.lineTo(gx, d.y + VILLAGE_GRID.dy * 2.5);
        ctx.moveTo(d.x - VILLAGE_GRID.dx * 2.5, gy); ctx.lineTo(d.x + VILLAGE_GRID.dx * 2.5, gy);
      }
      ctx.stroke();
    });
    // village wall milestone (ghost until 1000 houses)
    var count = villageHouses.length;
    ctx.save();
    ctx.strokeStyle = count >= 1000 ? "#a8662e" : "rgba(143,79,48,0.45)";
    ctx.lineWidth = count >= 1000 ? 20 : 5;
    if (count < 1000) ctx.setLineDash([22, 18]);
    ctx.strokeRect(120, 180, 2160, 1400); ctx.restore(); // square wall
    if (count < 1000) pill(ctx, 1200, 1605, "🔒 " + t("village_milestone_names")[2] +
      " · " + VILLAGE.milestones[2], "700 23px Tajawal, sans-serif",
      "rgba(46,31,14,0.9)", "#f0b35e");
    // square plaza
    ctx.fillStyle = dnMix("#d98e3f", "#453a63", nk);
    ctx.fillRect(1200 - 205, 860 - 150, 410, 300);
    // plaza lamps at the square's corners/edges: globes by day,
    // warm halos at night
    var lampPts = [[-235, -170], [0, -185], [235, -170], [250, 0],
      [235, 170], [0, 185], [-235, 170], [-250, 0]];
    for (var li = 0; li < lampPts.length; li++) {
      var lx = 1200 + lampPts[li][0];
      var ly = 860 + lampPts[li][1];
      ctx.strokeStyle = "#5f3a20"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly - 44); ctx.stroke();
      ctx.save();
      if (nk > 0.05) {
        ctx.shadowColor = "rgba(255,184,77,0.95)"; ctx.shadowBlur = 30 * nk;
      }
      ctx.fillStyle = nk > 0.05 ? "#ffd98a" : "#ffe9a8";
      ctx.beginPath(); ctx.arc(lx, ly - 52, 9, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = "rgba(169,111,53,0.7)"; ctx.lineWidth = 4;
    ctx.strokeRect(1200 - 205, 860 - 150, 410, 300);
    ctx.strokeRect(1200 - 130, 860 - 95, 260, 190);
    ctx.fillStyle = "#1F6B5E"; ellipse(ctx, 1200, 860, 44, 26); ctx.fill();
    ctx.fillStyle = "rgba(255,249,234,0.85)";
    ctx.beginPath(); ctx.arc(1200, 838, 7 + Math.sin(time / 300) * 1.6, 0, Math.PI * 2); ctx.fill();
    // scattered rocks / tufts / flowers (deterministic)
    var r3 = seededRand(99);
    for (var j = 0; j < 130; j++) {
      var px = -100 + r3() * 2600, py = 260 + r3() * 1400;
      if (j % 3 === 0) {
        ctx.fillStyle = "rgba(154,122,86,0.75)";
        ellipse(ctx, px, py, 7 + r3() * 10, 4 + r3() * 5); ctx.fill();
      } else {
        ctx.strokeStyle = "rgba(122,122,63,0.8)"; ctx.lineWidth = 3;
        for (var k = -1; k <= 1; k++) {
          ctx.beginPath(); ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + k * 6, py - 12, px + k * 10, py - 20); ctx.stroke();
        }
        if (j % 7 === 0) {
          ctx.fillStyle = "#D9B45C";
          ctx.beginPath(); ctx.arc(px, py - 22, 4, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    // palm grove on street intersections (nakhil) + avenue palms
    var nakD = VILLAGE.districts[1];
    for (var p = 0; p < 20; p++) {
      var pcx = (p % 5) - 2, pcy = Math.floor(p / 5) - 2;
      var ppx = nakD.x + (pcx + 0.5) * VILLAGE_GRID.dx;
      var ppy = nakD.y + (pcy + 0.5) * VILLAGE_GRID.dy;
      var onPremium = VILLAGE_PREMIUM_PLOTS.some(function (pp) {
        return Math.abs(ppx - pp.x) < 170 && Math.abs(ppy - pp.y) < 140; });
      if (!onPremium) palm(ctx, ppx, ppy, 0.85, sway + p * 0.01);
    }
    [[442, 400], [442, 600], [1958, 400], [1958, 600], [442, 1120],
     [1958, 1120], [975, 860], [1425, 860], [1200, 320], [1200, 1400]
    ].forEach(function (pt, i) {
      palm(ctx, pt[0], pt[1], 0.9, sway + i * 0.02);
    });
    // market stalls (souq district) + grand market milestone ghost
    drawStall(ctx, 1958, 1120, 1, "#174F4A", "#f0b35e", false);
    drawStall(ctx, 1958, 1320, 1.05, "#8f4520", "#f0b35e", false);
    drawStall(ctx, 1958, 920, 0.95, "#C79A3B", "#f0b35e", false);
    drawStall(ctx, 2100, 920, 1.5, "#8F4520", "#E09A3E", count < 100);
    // market street along the east avenue near the square
    for (var ms = 0; ms < 6; ms++)
      drawStall(ctx, 1520 + ms * 150, ms % 2 ? 985 : 735, 0.72,
        ["#174F4A", "#8f4520", "#C79A3B"][ms % 3], "#f0b35e", false);
    // well square disc
    ctx.fillStyle = "rgba(230,211,163,0.85)";
    ctx.beginPath(); ctx.ellipse(658, 1320, 190, 110, 0, 0, Math.PI * 2); ctx.fill();
    if (count < 100) pill(ctx, 2100, 790, "🔒 " + t("village_milestone_names")[0] +
      " · " + VILLAGE.milestones[0], "700 23px Tajawal, sans-serif",
      "rgba(46,31,14,0.9)", "#f0b35e");
    // wells: district well + great well milestone ghost
    drawWell(ctx, 658, 1320, 1, false); // street intersection, bir (same as 3D)
    drawWell(ctx, 330, 1480, 1.6, count < 500);
    if (count < 500) pill(ctx, 330, 1290, "🔒 " + t("village_milestone_names")[1] +
      " · " + VILLAGE.milestones[1], "700 23px Tajawal, sans-serif",
      "rgba(46,31,14,0.9)", "#f0b35e");
    // oasis milestone ghost
    ctx.save(); if (count < 5000) ctx.globalAlpha = 0.45;
    ctx.fillStyle = "#1F6B5E"; ellipse(ctx, 2130, 1440, 190, 82); ctx.fill();
    ctx.fillStyle = "rgba(255,249,234,0.5)"; ellipse(ctx, 2080, 1422, 90, 30); ctx.fill();
    ctx.restore();
    palm(ctx, 1980, 1400, 1.1, sway); palm(ctx, 2280, 1410, 1, sway + 0.02);
    if (count < 5000) pill(ctx, 2130, 1300, "🔒 " + t("village_milestone_names")[3] +
      " · " + VILLAGE.milestones[3], "700 23px Tajawal, sans-serif",
      "rgba(46,31,14,0.9)", "#f0b35e");
    drawMosque(ctx);
    drawPremiumPlots(ctx, time);
    // empty plots awaiting new neighbours
    var start = nextPlot();
    ctx.save(); ctx.setLineDash([10, 9]);
    for (var e = 0; e < 16; e++) {
      var plot = start + e;
      var pos = housePos({ username: "plot" + plot, plot_index: plot,
        district: VILLAGE.districts[plot % 4].id });
      ctx.strokeStyle = "rgba(143,79,48,0.55)"; ctx.lineWidth = 3;
      ctx.strokeRect(pos.x - 65, pos.y - 45, 130, 90); // square plot
      ctx.fillStyle = "rgba(169,111,53,0.45)";
      ctx.beginPath(); ctx.arc(pos.x, pos.y - 8, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // houses, back to front
    villageHouses.slice().sort(function (a, b) {
      return housePos(a).y - housePos(b).y;
    }).forEach(function (house) { drawHouse(ctx, house, time); });
    drawWalkers2D(ctx, time);
    // district signs (core + outer corners)
    VILLAGE.districts.forEach(function (d) {
      pill(ctx, d.x, d.y - 360, "🌴 " + districtLabel(d.id),
        "800 30px Tajawal, sans-serif", "rgba(23,79,74,0.92)", "#F7EED8");
      var ox = 1200 + (d.x < 1200 ? -1 : 1) * 5200;
      var oy = 860 + (d.y < 860 ? -1 : 1) * 3600;
      pill(ctx, ox, oy, "🌴 " + districtLabel(d.id),
        "800 64px Tajawal, sans-serif", "rgba(23,79,74,0.92)", "#F7EED8");
    });
    // birds (daytime only)
    if (dn.daylight <= 0.22) return;
    ctx.strokeStyle = "rgba(74,50,32,0.6)"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
    for (var b = 0; b < 5; b++) {
      var bx = ((time / 60 + b * 430) % 2900) - 250;
      var by = 150 + b * 34 + Math.sin(time / 500 + b) * 10;
      var flap = Math.sin(time / 160 + b * 1.7) * 7;
      ctx.beginPath();
      ctx.moveTo(bx - 17, by + flap); ctx.quadraticCurveTo(bx - 6, by - 7, bx, by);
      ctx.quadraticCurveTo(bx + 6, by - 7, bx + 17, by + flap); ctx.stroke();
    }
  }

  // ---------- Reel landing pages (#/reel/salman etc.) ----------
  function renderReel(sub) {
    var box = $("#reelBox"); if (!box) return;
    var reel = (D.reels && D.reels[sub]) || null;
    var inv = reel ? D.investigations.filter(function (x) { return x.id === reel.inv; })[0] : null;
    var book = reel ? bookById(reel.book) : null;
    var hook = reel ? reel.hook : t("reel_generic_hook");
    var url = siteUrl(null).replace("#/investigations", "#/reel/" + (reel ? sub : "salman"));
    box.innerHTML = '<div class="hero reel-hero">' +
      '<figure class="hero-logo"><img src="noor-logo.jpg" alt="" width="178" height="178">' +
      '<figcaption><span class="hero-badge">' + t("hero_badge") + "</span></figcaption></figure>" +
      '<p class="eyebrow">' + t("reel_h") + "</p><h1>" + esc(hook) + "</h1>" +
      '<p class="tagline">' + t("reel_sub") + '</p><div class="hero-cta">' +
      (inv ? '<a class="btn gold big" href="#/investigations/' + inv.id + '">' + t("reel_inv_btn") + ": " + esc(inv.title) + "</a>" : "") +
      (book ? '<a class="btn big" href="#/library/' + book.id + '">' + t("reel_book_btn") + ": " + esc(book.title) + "</a>" : "") +
      '<a class="btn ghost big" href="#/home">' + t("reel_benefit_btn") + "</a></div>" +
      '<div class="share-row"><a class="btn" target="_blank" rel="noopener" id="reelWa" href="https://wa.me/?text=' +
        encodeURIComponent(hook + " " + url) + '">💬 ' + t("share_wa") + "</a>" +
      '<button class="btn" id="reelCopy" type="button">🔗 ' + t("copy_link") + "</button></div></div>";
    $("#reelWa").onclick = function () { track("share_click", "whatsapp:reel-" + (sub || "generic")); };
    $("#reelCopy").onclick = function () { copyText(hook + " " + url, "copy:reel-" + (sub || "generic")); };
    track("reel_view", reel ? sub : "generic");
  }

  // ---------- 7-day beginner path ----------
  function renderPath() {
    var box = $("#pathBox"); if (!box || !D.path) return;
    var doneCount = D.path.filter(function (_d, i) { return state.pathDays[i + 1]; }).length;
    var pct = Math.round(doneCount / D.path.length * 100);
    box.innerHTML = '<div class="card"><p><strong>' + fmt(t("path_progress"), doneCount, D.path.length) +
      '</strong></p><div class="progress-bar"><i style="width:' + pct + '%"></i></div>' +
      (doneCount === D.path.length
        ? "<h3>" + t("path_complete_h") + "</h3><p>" + t("path_complete_p") + "</p>" : "") + "</div>" +
      D.path.map(function (d, i) {
        var n = i + 1, done = !!state.pathDays[n], b = D.benefits[d.benefit % D.benefits.length];
        var book = bookById(d.book);
        return '<div class="card path-day' + (done ? " done" : "") + '"><span class="badge">' +
          fmt(t("path_day"), null, null, n) + "</span>" +
          (done ? '<span class="badge">' + t("path_done") + "</span>" : "") +
          "<h3>" + esc(d.title) + "</h3>" +
          "<p><strong>" + t("path_story") + ":</strong> " + esc(d.story) + "</p>" +
          '<p class="benefit-text">«' + esc(b.text) + '»</p><p class="source">' + t("source") + ": " + esc(b.source) + "</p>" +
          "<p><strong>" + t("benefit_action") + ":</strong> " + esc(b.action) + "</p>" +
          "<p><strong>" + t("path_question") + ":</strong> " + esc(d.question) + "</p>" +
          "<p><strong>" + t("path_reading") + ":</strong> " + esc(d.reading) + "</p>" +
          '<div class="share-row"><a class="btn" href="#/' + d.route + '">' + t("path_open_story") + "</a>" +
          (book ? '<a class="btn ghost" href="#/library/' + book.id + '">' + t("path_open_book") + ": " + esc(book.title) + "</a>" : "") +
          (done ? "" : '<button class="btn gold" type="button" data-path-day="' + n + '">' + t("path_done_btn") + "</button>") +
          "</div></div>";
      }).join("");
    box.querySelectorAll("[data-path-day]").forEach(function (btn) {
      btn.onclick = function () {
        var n = +btn.dataset.pathDay;
        state.pathDays[n] = true;
        award("path-" + n, 10, t("r_path") + n);
        track("path_day_done", String(n));
        renderPath();
      };
    });
  }

  // ---------- Verify a claim ----------
  var verifyQuery = "";
  function normText(s) {
    return String(s).toLowerCase()
      .replace(/[ً-ٰٟ]/g, "")
      .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .replace(/[^a-z0-9\u0600-\u06FF ]/g, " ").replace(/\s+/g, " ").trim();
  }
  function claimMatches(q) {
    var tokens = normText(q).split(" ").filter(function (w) { return w.length > 1; });
    if (!tokens.length) return [];
    return (D.claims || []).map(function (c) {
      var hay = normText(c.claim + " " + c.keys);
      var score = tokens.filter(function (w) { return hay.indexOf(w) >= 0; }).length;
      return { c: c, score: score };
    }).filter(function (x) { return x.score >= Math.min(2, tokens.length); })
      .sort(function (a, b) { return b.score - a.score; })
      .map(function (x) { return x.c; });
  }
  function claimCard(c) {
    return '<div class="card claim-card"><span class="badge verdict-' + c.verdict + '">' + t("verdict_" + c.verdict) +
      "</span><h3>" + esc(c.claim) + "</h3><p>" + esc(c.explain) + '</p><p class="source">' +
      t("source") + ": " + esc(c.source) + "</p></div>";
  }
  function renderVerify() {
    var box = $("#verifyCard"); if (!box || !D.claims) return;
    var results = verifyQuery ? claimMatches(verifyQuery) : [];
    box.innerHTML = '<form id="verifyForm" class="verify-form">' +
      '<input id="verifyInput" class="lib-search" type="search" placeholder="' + esc(t("verify_ph")) +
      '" aria-label="' + esc(t("verify_h")) + '" value="' + esc(verifyQuery) + '">' +
      '<button class="btn gold" type="submit">' + t("verify_btn") + "</button></form>" +
      '<p class="muted">' + t("verify_popular") + '</p><div class="tabs">' +
      D.claims.slice(0, 6).map(function (c) {
        return '<button class="tab" type="button" data-claim="' + c.id + '">' + esc(c.claim.split(" ").slice(0, 5).join(" ")) + "…</button>";
      }).join("") + "</div>" +
      '<div id="verifyResults">' +
      (verifyQuery
        ? (results.length ? results.map(claimCard).join("")
           : '<div class="card"><h3>' + t("verify_nomatch_h") + "</h3><p>" + t("verify_nomatch_p") + "</p></div>")
        : "") + "</div>";
    $("#verifyForm").onsubmit = function (e) {
      e.preventDefault();
      verifyQuery = $("#verifyInput").value;
      track("verify_search"); renderVerify();
      var inp = $("#verifyInput"); if (inp) inp.focus();
    };
    box.querySelectorAll("[data-claim]").forEach(function (btn) {
      btn.onclick = function () {
        var c = D.claims.filter(function (x) { return x.id === btn.dataset.claim; })[0];
        if (c) { verifyQuery = c.claim; renderVerify(); }
      };
    });
  }

  // ---------- Leaders & profile ----------
  var leadersCache = null, leadersAt = 0, leadersLoading = false;
  function leadersFooter() {
    var prompt = "";
    if (user && nameLoaded && !displayName) {
      prompt = '<div class="name-prompt"><strong>' + t("name_prompt_h") + "</strong><p>" +
        t("name_prompt_p") + '</p><a class="btn gold" href="#/profile">' + t("name_pick_btn") + "</a></div>";
    } else if (!user) {
      prompt = '<p class="muted">' + t("name_guest_p") + "</p>" +
        '<button class="btn gold" id="leaderJoin" type="button">' + t("save_progress_btn") + "</button>";
    }
    return '<p class="lb-footer"><span class="badge">' + fmt(t("leader_you"), null, null, state.xp, level(state.xp).name) + "</span>" +
      '<span class="badge">' + streakText() + "</span></p>" + prompt;
  }
  function bindLeaderJoin() {
    var lj = $("#leaderJoin");
    if (lj) lj.onclick = function () { openAuth("leaders"); };
  }
  function renderLeaders() {
    var box = $("#leaderCard"); if (!box) return;
    if (leadersCache && leadersCache.length) {
      var medals = ["\uD83E\uDD47", "\uD83E\uDD48", "\uD83E\uDD49"];
      box.innerHTML = '<ol class="lb-list">' +
        leadersCache.map(function (r, i) {
          var xp = Number(r.total_xp) || 0;
          var lv = level(xp);
          var name = String(r.display_name || t("guest"));
          var initial = esc(name.trim().charAt(0) || "?");
          var rowAv = null;
          try { rowAv = validAvatar(typeof r.avatar === "string" ? JSON.parse(r.avatar) : r.avatar); } catch (e) { rowAv = null; }
          var av = rowAv ? avatarHtml("lb-avatar-img", rowAv)
            : (r.is_me ? avatarHtml("lb-avatar-img")
            : '<span class="lb-avatar" aria-hidden="true">' + initial + "</span>");
          return '<li class="lb-row' + (i < 3 ? " lb-top" + (i + 1) : "") + (r.is_me ? " me" : "") + '">' +
            '<span class="lb-rank">' + (medals[i] || (i + 1)) + "</span>" + av +
            '<span class="lb-main"><span class="lb-name name-frame' + (lv.frame ? " frame-" + lv.frame : "") + '">' +
            esc(name) + "</span>" + (r.is_me ? ' <span class="lb-you">(' + t("you") + ")</span>" : "") +
            '<small class="lb-level">' + lv.icon + " " + esc(lv.name) + "</small></span>" +
            '<span class="lb-xp">\u2B50 ' + xp + "</span></li>";
        }).join("") + "</ol>" + leadersFooter();
    } else if (leadersCache) {
      box.innerHTML = '<div class="leader-empty"><div class="trophy">🏆</div><h3>' + t("leader_empty_h") +
        "</h3><p>" + t("leader_empty_p") + "</p>" + leadersFooter() + "</div>";
    } else if (leadersCache === false) {
      box.innerHTML = '<div class="leader-empty"><div class="trophy">🏆</div><h3>' + t("leader_unavailable_h") +
        "</h3><p>" + t("leader_unavailable_p") + "</p>" + leadersFooter() + "</div>";
    } else {
      box.innerHTML = '<div class="leader-empty"><div class="trophy">🏆</div><p>' + t("leader_loading") +
        "</p>" + leadersFooter() + "</div>";
    }
    bindLeaderJoin();
  }
  function fetchLeaders() {
    if (leadersLoading) return;
    if (leadersCache !== null && Date.now() - leadersAt < 60000) { renderLeaders(); return; }
    if (!sb) { leadersCache = false; leadersAt = Date.now(); renderLeaders(); return; }
    leadersLoading = true; renderLeaders();
    sb.rpc("get_leaderboard").then(function (r) {
      leadersLoading = false; leadersAt = Date.now();
      leadersCache = (!r.error && Array.isArray(r.data)) ? r.data : false;
      renderLeaders();
    }, function () {
      leadersLoading = false; leadersAt = Date.now(); leadersCache = false; renderLeaders();
    });
  }
  // ---------- Account display name ----------
  // Loaded from public.profiles.display_name (see
  // supabase-display-name.sql). Before that SQL runs the select fails
  // and everything degrades gracefully: prompt hidden, save errors
  // politely, leaderboard keeps the derived fallback name.
  var displayName = null, nameLoaded = false, nameLoadedFor = null;
  var nameDraft = null, nameMsg = "", nameMsgOk = false, nameSaving = false;
  function suggestedName() {
    var m = (user && user.user_metadata) || {};
    var n = String(m.full_name || m.name || "").trim().slice(0, 30);
    return n.length >= 2 ? n : "";
  }
  // Profile row load with graceful column fallbacks:
  // display_name+avatar+gender -> display_name+avatar -> display_name.
  // Server gender/avatar win; a guest/local choice is pushed up when
  // the account has none. Auth user_metadata.gender is read as the
  // fallback written before supabase-profile-gender.sql runs.
  function adoptServerProfile(u, data) {
    nameLoaded = true;
    var serverAvatar = null;
    try { serverAvatar = validAvatar(JSON.parse(data && data.avatar || "null")); } catch (e) {}
    if (serverAvatar) state.avatar = serverAvatar;
    var metaGender = validGender(u.user_metadata && u.user_metadata.gender);
    var serverGender = validGender(data && data.gender) || metaGender;
    if (serverGender) {
      applyGender(serverGender); // swaps a mismatched character, keeps photo
    } else if (validGender(state.gender)) {
      saveGenderToServer(); // guest choice moves into the account
    }
    store.set(state); renderHeaderAvatar();
    if (!serverAvatar && state.avatar) saveAvatarToServer();
    else if (serverAvatar && validGender(state.gender) &&
             serverAvatar.type === "char" &&
             avatarById(serverAvatar.id).gender !== state.gender)
      saveAvatarToServer(); // persist the gender-matched swap
    displayName = (data && data.display_name &&
      String(data.display_name).trim()) ? String(data.display_name).trim() : null;
    if (nameDraft === null) nameDraft = displayName || suggestedName();
    renderAuthBtn();
    renderProfile(); renderLeaders(); renderRetention();
    refreshSitePresence(); // display name / username may have loaded
  }
  function loadProfileCols(u, cols, fallback) {
    sb.from("profiles").select(cols).eq("id", u.id).maybeSingle()
      .then(function (r) {
        if (!user || user.id !== u.id) return;
        if (r.error) {
          if (fallback) { fallback(); return; }
          nameLoaded = true; renderProfile(); renderLeaders(); return;
        }
        adoptServerProfile(u, r.data || {});
      }, function () {
        if (!user || user.id !== u.id) return;
        if (fallback) { fallback(); return; }
        nameLoaded = true; renderProfile(); renderLeaders();
      });
  }
  function loadDisplayName(u) {
    if (!sb || !u || nameLoadedFor === u.id) return;
    nameLoadedFor = u.id;
    loadProfileCols(u, "display_name,avatar,gender", function () {
      loadProfileCols(u, "display_name,avatar", function () {
        loadProfileCols(u, "display_name", null);
      });
    });
  }
  function saveDisplayName() {
    if (!sb || !user || nameSaving) return;
    var inp = $("#displayNameInput");
    var name = String(inp ? inp.value : "").trim().replace(/\s+/g, " ");
    nameDraft = name;
    if (name.length < 2 || name.length > 30) {
      nameMsg = t("name_err_len"); nameMsgOk = false; renderProfile(); return;
    }
    nameSaving = true; nameMsg = t("name_saving"); nameMsgOk = false; renderProfile();
    function done(ok) {
      nameSaving = false;
      if (ok) {
        displayName = name; nameLoaded = true;
        nameMsg = t("name_saved"); nameMsgOk = true;
        renderAuthBtn(); refreshSitePresence();
        leadersCache = null; leadersAt = 0; fetchLeaders();
      } else { nameMsg = t("name_err_save"); nameMsgOk = false; }
      renderProfile(); renderLeaders();
    }
    sb.from("profiles").update({ display_name: name }).eq("id", user.id)
      .select("display_name")
      .then(function (r) {
        if (r.error) { done(false); return; }
        if (r.data && r.data.length) { done(true); return; }
        // No profile row yet (trigger normally creates one): upsert.
        sb.from("profiles").upsert({ id: user.id, display_name: name },
          { onConflict: "id" }).select("display_name")
          .then(function (r2) { done(!r2.error); }, function () { done(false); });
      }, function () { done(false); });
  }
  function nameFormHtml() {
    if (!user) return "";
    var val = nameDraft !== null ? nameDraft : (displayName || suggestedName());
    return '<div class="name-box">' +
      (!displayName && nameLoaded
        ? '<div class="name-prompt"><strong>' + t("name_prompt_h") + "</strong><p>" +
          t("name_prompt_p") + "</p></div>" : "") +
      "<h3>" + t("name_h") + "</h3>" +
      (displayName ? '<p>' + t("name_current") + " <strong>" + esc(displayName) + "</strong></p>" : "") +
      '<label class="name-label" for="displayNameInput">' + t("name_label") + "</label>" +
      '<div class="name-row"><input id="displayNameInput" type="text" maxlength="30" ' +
      'autocomplete="nickname" placeholder="' + esc(t("name_ph")) + '" value="' + esc(val) + '">' +
      '<button class="btn gold" id="nameSaveBtn" type="button"' + (nameSaving ? " disabled" : "") +
      ">" + t("name_save") + "</button></div>" +
      '<p class="muted">' + t("name_hint") + "</p>" +
      (nameMsg ? '<p class="name-msg' + (nameMsgOk ? " ok" : "") + '" role="status">' +
        esc(nameMsg) + "</p>" : "") +
      "</div>";
  }

  // ---- Village section on the profile page ----
  // Shares villageHouses / fetchVillageHouses with the village page;
  // the bound house comes from the owner token on this device.
  function profileVillageStatsHtml(house) {
    if (!villageLoaded)
      return '<p class="muted">' + esc(t("village_loading")) + "</p>";
    var count = villageHouses.length;
    var html = '<div class="profile-village-stats"><span class="badge">' +
      esc(fmt(t("village_count"), null, null, count)) + "</span>";
    if (house) {
      var counts = VILLAGE.districts.map(function (d) {
        return { id: d.id, n: villageHouses.filter(function (h) {
          return h.district === d.id; }).length };
      });
      var mine = counts.filter(function (c) { return c.id === house.district; })[0];
      if (mine) {
        var rank = 1 + counts.filter(function (c) { return c.n > mine.n; }).length;
        html += '<span class="badge">' + esc(fmt(
          t("profile_village_district_stat"), rank, counts.length, mine.n,
          districtLabel(house.district))) + "</span>";
      }
    }
    html += "</div>";
    var names = t("village_milestone_names"), nextAt = null, nextName = null;
    VILLAGE.milestones.forEach(function (at, i) {
      if (nextAt === null && count < at) { nextAt = at; nextName = names[i]; }
    });
    if (nextAt === null) {
      html += "<p>" + esc(t("profile_village_milestones_done")) + "</p>";
    } else {
      var pct = Math.min(100, Math.round(count / nextAt * 100));
      html += "<p>" + esc(fmt(t("profile_village_next_milestone"),
        nextAt - count, null, nextAt, nextName)) + "</p>" +
        '<div class="progress-bar"><i style="width:' + pct + '%"></i></div>' +
        '<small class="muted">' + count + " / " + nextAt + "</small>";
    }
    return html;
  }
  function boundHouse() {
    if (accountHouse)
      return { username: accountHouse,
        token: ownerTokenFor(accountHouse), account: true };
    var mine = myVillageHouse();
    if (!mine) {
      var owners = villageOwners(), keys = Object.keys(owners);
      if (keys.length) mine = { username: keys[0], token: owners[keys[0]] };
    }
    return mine;
  }
  function profileVillageMiniHtml() {
    var mine = boundHouse();
    if (!mine) return esc(t("profile_house_mini_none"));
    var house = findHouse(mine.username);
    return "🏠 <span dir=\"ltr\">@" + esc(mine.username) + "</span>" +
      (house ? " · " + esc(districtLabel(house.district)) +
        (house.country_code ? " · " + esc(countryLabel(house.country_code)) : "") : "");
  }
  function renderProfileVillage() {
    var box = $("#profileVillage"); if (!box) return;
    if (!villageLoaded) fetchVillageHouses();
    var mine = boundHouse();
    var mini = $("#profileVillageMini");
    if (mini) mini.innerHTML = profileVillageMiniHtml();
    var head = "<h3>" + esc(t("profile_village_h")) + "</h3>";
    if (!mine) {
      box.innerHTML = head +
        "<p>" + esc(t("profile_village_no_house")) + "</p>" +
        '<div class="share-row"><a class="btn gold" href="#/village">' +
        esc(t("village_build_btn")) + '</a>' +
        '<a class="btn" href="#/village">' +
        esc(t("profile_village_search_btn")) + "</a></div>" +
        '<p class="muted">' + esc(t("profile_village_founding_hint")) + "</p>" +
        profileVillageStatsHtml(null);
      return;
    }
    var house = findHouse(mine.username);
    var joined = house && house.created_at
      ? new Date(house.created_at).toLocaleDateString(
          LANG === "en" ? "en-GB" : "ar-EG",
          { year: "numeric", month: "long", day: "numeric" })
      : null;
    var share = t("village_share_text") + " " + villageUrl(mine.username);
    box.innerHTML = head +
      '<p class="profile-village-house">🏠 <a dir="ltr" target="_blank" ' +
      'rel="noopener" href="https://www.instagram.com/' + esc(mine.username) +
      '">@' + esc(mine.username) + "</a></p>" +
      "<p>" +
      (house ? '<span class="badge">' + esc(t("village_district")) + " " +
        esc(districtLabel(house.district)) + "</span>" : "") +
      (house && house.founding ? '<span class="badge village-founding">' +
        esc(t("village_founding")) + "</span>" : "") +
      (house ? first100BadgeHtml(house) : "") +
      '<span class="badge">' + esc(house && house.country_code
        ? countryLabel(house.country_code)
        : t("profile_village_no_flag")) + "</span></p>" +
      (joined ? '<p class="muted">' + esc(t("village_joined")) + " " +
        esc(joined) + "</p>" : "") +
      '<div class="share-row"><a class="btn gold" href="#/village/' +
      encodeURIComponent(mine.username) + '">' +
      esc(t("profile_village_go")) + "</a>" +
      '<a class="btn" id="profileVillageWa" target="_blank" rel="noopener" ' +
      'href="https://wa.me/?text=' + encodeURIComponent(share) + '">💬 ' +
      esc(t("share_wa")) + "</a>" +
      '<button class="btn" id="profileVillageCopy" type="button">🔗 ' +
      esc(t("copy_link")) + "</button>" +
      '<button class="btn gold" id="profileVillageStory" type="button">' +
      esc(t("village_story_btn")) + "</button></div>" +
      '<div class="village-flag-row"><label for="profileVillageCountry">' +
      esc(t("village_flag_h")) + "</label>" +
      '<select id="profileVillageCountry" aria-label="Country flag">' +
      countryOptionsHtml(house ? house.country_code : null) + "</select>" +
      '<button class="btn gold" id="profileVillageFlagBtn" type="button">' +
      esc(t("village_flag_btn")) + "</button></div>" +
      '<p class="village-msg ok hidden" id="profileVillageFlagMsg" ' +
      'role="status"></p>' +
      profileVillageStatsHtml(house);
    var wa = $("#profileVillageWa");
    if (wa) wa.onclick = function () { track("share_click", "whatsapp:profile-village"); };
    var cp = $("#profileVillageCopy");
    if (cp) cp.onclick = function () { copyText(share, "copy:profile-village"); };
    var pst = $("#profileVillageStory");
    if (pst) pst.onclick = function () {
      shareStoryPoster(house || { username: mine.username });
    };
    var flagBtn = $("#profileVillageFlagBtn");
    if (flagBtn) flagBtn.onclick = function () {
      var code = $("#profileVillageCountry").value || null;
      setHouseFlag(mine.username, code).then(function (ok) {
        var msg = $("#profileVillageFlagMsg");
        if (!msg) return;
        msg.textContent = ok
          ? (code ? fmt(t("village_flag_set"), null, null, null,
              countryLabel(code)) : "")
          : t("village_flag_denied");
        msg.classList.toggle("err", !ok);
        msg.classList.toggle("hidden", !msg.textContent);
      });
    };
  }
  var profileOpen = {}; // accordion id -> bool, survives re-renders
  function profileAccHtml(id, title, body, openByDefault) {
    var open = id in profileOpen ? profileOpen[id] : !!openByDefault;
    return '<details class="card profile-acc" data-acc="' + id + '"' +
      (open ? " open" : "") + "><summary>" + title +
      '<span class="profile-acc-chev" aria-hidden="true">▾</span></summary>' +
      '<div class="profile-acc-body">' + body + "</div></details>";
  }
  function renderProfile() {
    var lv = level(state.xp);
    var pct = lv.next ? Math.min(100, Math.round((state.xp - lv.floor) / (lv.next[0] - lv.floor) * 100)) : 100;
    var doneCount = Object.keys(state.done).length;
    var mine = boundHouse();
    var houseHref = mine ? "#/village/" + encodeURIComponent(mine.username) : "#/village";
    var allBadges = badges();
    var earned = allBadges.filter(function (b) { return b.earned; }).length;

    // --- Clean summary card ---
    $("#profileCard").innerHTML =
      '<div class="profile-head"><button type="button" class="profile-avatar-btn" id="avatarEditBtn" ' +
      'aria-label="' + esc(t("avatar_edit")) + '" title="' + esc(t("avatar_edit")) + '">' +
      avatarHtml("profile-avatar") + '<span class="avatar-edit-badge" aria-hidden="true">✏️</span></button>' +
      '<div class="profile-head-meta"><h3>' +
      (user ? esc(displayName || user.email) : t("guest")) + "</h3>" +
      (user && displayName ? '<p class="muted profile-email">' + esc(user.email) + "</p>" : "") +
      '<p class="profile-level">' + lv.icon + " " + esc(lv.name) +
      ' <span class="badge">' + state.xp + " XP</span></p></div></div>" +
      '<div class="progress-bar"><i style="width:' + pct + '%"></i></div>' +
      '<p class="profile-remaining">' + (lv.next
        ? fmt(t("remaining"), null, null, lv.next[0] - state.xp, lv.next[1])
        : t("top_title")) + "</p>" +
      '<div class="profile-chips"><span class="badge">' + streakText() + "</span>" +
      '<span class="badge">' + t("inv_done") + doneCount + "</span></div>" +
      '<p class="profile-village-mini" id="profileVillageMini">' +
      profileVillageMiniHtml() + "</p>" + genderRowHtml() + avatarPickerHtml() +
      '<nav class="profile-actions">' +
      '<a class="btn gold" href="' + houseHref + '">' + t("profile_act_house") + "</a>" +
      '<a class="btn" href="#/home">' + t("profile_act_missions") + "</a>" +
      '<a class="btn" href="#/leaders">' + t("profile_act_leaders") + "</a>" +
      storyBtnHtml("profileRankStory") + "</nav>";

    // --- Collapsible sections (village card above stays open) ---
    var accountBody = nameFormHtml() +
      (user ? '<p><button class="btn" id="logoutBtn">' + t("logout") + "</button></p>"
            : '<p class="muted">' + t("guest_note") + '</p><button class="btn gold" id="profileSave" type="button">' +
              t("save_progress_btn") + "</button>");
    var settingsBody =
      '<div class="share-row"><button class="btn" id="profileLangBtn" type="button">' +
      t("profile_lang_btn") + "</button></div>" +
      "<h3>" + t("reminder_h") + "</h3><p>" + t("reminder_p") + "</p>" +
      '<label class="prog-label">' + t("reminder_time") +
      ' <input type="time" id="profileReminderTime" class="reminder-time" value="' +
      esc(state.reminderTime) + '"></label>' +
      '<div class="share-row"><button class="btn gold" id="profileIcsBtn" type="button">' +
      t("reminder_ics_btn") + "</button></div>" +
      (isStandalone() ? '<p><span class="badge">' + t("install_done") + "</span></p>"
        : "<p>" + (/iPhone|iPad|iPod/.test(navigator.userAgent || "")
            ? t("install_ios") : t("install_generic")) + "</p>");
    var exploreBody =
      '<div class="share-row"><a class="btn gold" href="#/path">' + t("path_cta") + "</a>" +
      '<a class="btn" href="#/verify">' + t("verify_cta") + "</a></div>" +
      '<div class="tomorrow"><strong>' + t("tomorrow_h") + "</strong><p>" +
      t("tomorrow_p") + "</p></div>";
    $("#profileSections").innerHTML =
      profileAccHtml("levels", t("level_h") + " · " + esc(lv.name),
        levelsMapHtml(false)) +
      profileAccHtml("badges", t("badges_h") + " (" + earned + "/" + allBadges.length + ")",
        '<div class="badges">' + allBadges.map(function (b) {
          return '<div class="badge-item' + (b.earned ? "" : " locked") +
            '"><span class="ic">' + b.icon + "</span>" + esc(b.label) + "</div>";
        }).join("") + "</div>") +
      profileAccHtml("explore", t("profile_explore_h"), exploreBody) +
      profileAccHtml("account", t("profile_account_h"), accountBody,
        !!(user && nameLoaded && !displayName)) +
      profileAccHtml("settings", t("profile_settings_h"), settingsBody);
    $("#profileSections").querySelectorAll("details.profile-acc").forEach(function (d) {
      d.addEventListener("toggle", function () {
        profileOpen[d.dataset.acc] = d.open;
      });
    });

    var lo = $("#logoutBtn");
    if (lo) lo.onclick = function () { sb.auth.signOut().then(function () { location.reload(); }); };
    var ps = $("#profileSave");
    if (ps) ps.onclick = function () { openAuth("profile"); };
    var ni = $("#displayNameInput");
    if (ni) ni.oninput = function () { nameDraft = ni.value; };
    var ns = $("#nameSaveBtn");
    if (ns) ns.onclick = saveDisplayName;
    var pl = $("#profileLangBtn");
    if (pl) pl.onclick = function () { $("#langBtn").click(); };
    var rt = $("#profileReminderTime");
    if (rt) rt.onchange = function () {
      if (/^\d{2}:\d{2}$/.test(rt.value)) { state.reminderTime = rt.value; store.set(state); }
    };
    var ics = $("#profileIcsBtn");
    if (ics) ics.onclick = function () {
      if (rt && /^\d{2}:\d{2}$/.test(rt.value)) state.reminderTime = rt.value;
      downloadIcs();
    };
    var prs = $("#profileRankStory");
    if (prs) prs.onclick = function () {
      var make = function (rank) {
        shareLuxuryPoster({ icon: "🏆", title: t("poster_rank"),
          subtitle: t("poster_rank_sub"),
          plaque: rank ? fmt(t("poster_rank_n"), null, null, rank)
                       : fmt(t("poster_my_xp"), null, null, state.xp),
          lines: [(displayName || t("guest")) + "  ·  " + lv.icon + " " + lv.name,
                  state.xp + " XP  ·  " + streakText()],
          cta: t("poster_cta") },
          "athar-rank.png", t("poster_rank"), "rank");
      };
      var cached = (leadersCache && leadersCache.length)
        ? leadersCache.map(function (r, i) { return r.is_me ? i + 1 : 0; })
            .filter(Boolean)[0] : 0;
      if (cached || !sb || !user) { make(cached || 0); return; }
      sb.rpc("get_leaderboard").then(function (r) {
        var rows = (!r.error && Array.isArray(r.data)) ? r.data : [];
        leadersCache = rows.length ? rows : leadersCache; leadersAt = Date.now();
        make(rows.map(function (x, i) { return x.is_me ? i + 1 : 0; }).filter(Boolean)[0] || 0);
      }, function () { make(0); });
    };
    renderProfileVillage();
    renderHeaderAvatar();
    var ae = $("#avatarEditBtn");
    if (ae) ae.onclick = function () {
      avatarPickerOpen = !avatarPickerOpen; avatarMsg = ""; renderProfile();
    };
    document.querySelectorAll("[data-avatar]").forEach(function (b) {
      b.onclick = function () { setAvatar({ type: "char", id: b.dataset.avatar }); };
    });
    document.querySelectorAll("[data-gender]").forEach(function (b) {
      b.onclick = function () { setGender(b.dataset.gender); };
    });
    var af = $("#avatarFile");
    if (af) af.onchange = function () { handleAvatarFile(af.files && af.files[0]); };
    var ar = $("#avatarRemove");
    if (ar) ar.onclick = function () {
      setAvatar({ type: "char", id: defaultAvatarId(myGender()) });
    };
  }

  // ---------- Render all / language switch ----------
  function renderAll() {
    D = data();
    applyStatic(); renderXp(); renderHomeStats(); renderRetention(); renderBenefit(); renderWird(); renderDaily(); renderAdhkar(); renderInvGrid();
    if (playState) playInvestigation(playState.id, true); else showInvGrid();
    games[currentGame](); renderLibrary(); renderPath(); renderVerify(); renderLeaders(); renderProfile();
    bindVillage(); renderVillage(); fetchVillageHouses();
    applyRoute(false);
    if (!$("#saveBanner").classList.contains("hidden")) showSavePrompt();
  }
  $("#langBtn").onclick = function () {
    LANG = LANG === "en" ? "ar" : "en";
    try { localStorage.setItem("athar-lang", LANG); } catch (e) {}
    $("#authMsg").textContent = "";
    renderAll();
  };

  // ---------- Auth ----------
  var modal = $("#authModal"), msg = $("#authMsg");
  function openAuth(source) {
    track("auth_open", source || "nav");
    if (!sb) { msg.textContent = ""; $("#authNote").textContent = t("auth_not_enabled_note"); }
    modal.classList.remove("hidden");
  }
  $("#authBtn").onclick = function () {
    if (user) { navigate("profile"); return; }
    openAuth("nav");
  };
  $("#startBtn").onclick = function () {
    track("cta_start", "salman");
    navigate("investigations/salman");
  };
  $("#invBack").onclick = function () { navigate("investigations"); };
  $("#saveBannerBtn").onclick = function () { track("save_prompt_click"); openAuth("banner"); };
  $("#saveBannerClose").onclick = function () {
    state.saveDismissed = true; save(); hideSavePrompt();
  };
  $("#authClose").onclick = function () { modal.classList.add("hidden"); };
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.add("hidden"); });
  $("#googleBtn").onclick = function () {
    track("signup_click", "google");
    if (!sb) { msg.textContent = t("auth_not_enabled"); return; }
    sb.auth.signInWithOAuth({ provider: "google",
      options: { redirectTo: location.origin + location.pathname } })
      .then(function (r) { if (r.error) msg.textContent = r.error.message; });
  };
  $("#authForm").onsubmit = function (e) {
    e.preventDefault(); if (!sb) { msg.textContent = t("auth_not_enabled"); return; }
    msg.textContent = t("signing_in");
    sb.auth.signInWithPassword({ email: $("#authEmail").value, password: $("#authPassword").value })
      .then(function (r) { msg.textContent = r.error ? r.error.message : t("welcome_back"); if (!r.error) modal.classList.add("hidden"); });
  };
  $("#signupBtn").onclick = function () {
    track("signup_click", "email");
    if (!sb) { msg.textContent = t("auth_not_enabled"); return; }
    msg.textContent = t("creating");
    sb.auth.signUp({ email: $("#authEmail").value, password: $("#authPassword").value,
      options: { emailRedirectTo: location.origin + location.pathname } })
      .then(function (r) { msg.textContent = r.error ? r.error.message : t("check_email"); });
  };

  var mergingFor = null; // in-flight guard: onAuthStateChange can fire repeatedly
  function onUser(u) {
    user = u;
    if (!u) {
      displayName = null; nameLoaded = false; nameLoadedFor = null;
      nameDraft = null; nameMsg = ""; nameMsgOk = false;
      accountHouse = null; accountHouseFor = null;
    }
    renderAuthBtn();
    if (u) { hideSavePrompt(); loadDisplayName(u); loadAccountHouse(u); }
    refreshSitePresence();
    renderProfile(); renderLeaders(); renderRetention();
    if (!sb || !u || mergingFor === u.id) return;
    mergingFor = u.id;
    // Merge guest progress INTO the account, then pull the account down.
    // Guest XP used to be lost on sign-in because only the server total
    // was read; now every local award missing on the server is uploaded
    // first (amounts recorded in awardAmounts), so nothing is lost and
    // nothing is double-counted (server source_keys are the dedupe set).
    Promise.all([
      sb.from("xp_transactions").select("amount,source_key").eq("user_id", u.id),
      sb.from("progress").select("item_key,status,completed_at").eq("user_id", u.id)
    ]).then(function (res) {
      var xpRows = res[0].data || [], progRows = res[1].data || [];
      var serverKeys = {}, serverTotal = 0;
      xpRows.forEach(function (x) {
        serverTotal += x.amount;
        if (x.source_key) { serverKeys[x.source_key] = true; state.awarded[x.source_key] = true;
          if (!state.awardAmounts[x.source_key]) state.awardAmounts[x.source_key] = x.amount; }
      });
      var serverProg = {};
      progRows.forEach(function (p) {
        serverProg[p.item_key] = true;
        if (p.item_key.indexOf("inv-") === 0 && p.status === "completed") state.done[p.item_key.slice(4)] = true;
        if (p.item_key.indexOf("q-") === 0) {
          var qid = p.item_key.slice(2);
          var at = p.completed_at ? Date.parse(p.completed_at) : NaN;
          if (!state.answeredQ[qid] || (at && at < state.answeredQ[qid]))
            state.answeredQ[qid] = at || Date.now();
        }
      });
      Object.keys(state.answeredQ).forEach(function (qid) {
        if (!serverProg["q-" + qid]) {
          progUploadsAnswered.push({ user_id: u.id, item_key: "q-" + qid,
            status: "answered", score: 0,
            completed_at: new Date(state.answeredQ[qid]).toISOString() });
        }
      });
      var uploads = [], progUploads = [], progUploadsAnswered = [], localOnlyXp = 0;
      Object.keys(state.awarded).forEach(function (key) {
        if (serverKeys[key]) return;
        var amount = inferAmount(key);
        if (amount > 0) {
          localOnlyXp += amount;
          uploads.push({ user_id: u.id, amount: amount, reason: "guest-merge", source_key: key });
          if (!serverProg[key]) progUploads.push({ user_id: u.id, item_key: key, status: "completed",
            score: amount, completed_at: new Date().toISOString() });
        }
      });
      Object.keys(state.done).forEach(function (id) {
        var key = "inv-" + id;
        if (state.done[id] && !serverProg[key] && !progUploads.some(function (p) { return p.item_key === key; })) {
          progUploads.push({ user_id: u.id, item_key: key, status: "completed", score: 50,
            completed_at: new Date().toISOString() });
        }
      });
      var jobs = [];
      if (uploads.length) jobs.push(sb.from("xp_transactions").insert(uploads));
      var allProg = progUploads.concat(progUploadsAnswered);
      if (allProg.length) jobs.push(sb.from("progress").upsert(allProg,
        { onConflict: "user_id,item_key" }));
      return Promise.all(jobs).then(function () {
        // XP = account total + guest-only XP just uploaded. Math.max keeps
        // any legacy local XP whose amount could not be reconstructed.
        state.xp = Math.max(state.xp, serverTotal + localOnlyXp);
        save(); renderInvGrid(); renderDaily();
      });
    }).then(function () { mergingFor = null; }, function () { mergingFor = null; });
  }
  if (sb) {
    sb.auth.getSession().then(function (r) { onUser(r.data.session ? r.data.session.user : null); });
    sb.auth.onAuthStateChange(function (_e, session) { onUser(session ? session.user : null); });
  }

  // ---------- أطلس التاريخ | Atlas of History (#/atlas) ----------
  // Cities live in atlas.js (window.ATLAS_CITIES). Empty at launch by
  // Saidmuhsin's decision: first city lands 15 Dec 2026 with the first
  // city reel, then one new city daily — append one object there and
  // it appears on the map, list and daily rotation.
  function atlasCities() { return window.ATLAS_CITIES || []; }
  function atlasCity(slug) {
    return atlasCities().filter(function (c) { return c.slug === slug; })[0] || null;
  }
  function atlasToday() {
    var list = atlasCities(); if (!list.length) return null;
    return list[Math.floor(Date.now() / 86400000) % list.length];
  }
  function atlasLoc(c) { return (LANG === "en" && c.en) ? c.en : c.ar; }
  function atlasVisited(c) { return !!state.awarded["atlas-" + c.slug]; }
  function atlasXY(lon, lat) { // lon -13..73, lat 11..47 -> 1000x620
    return { x: Math.round((lon + 13) / 86 * 1000), y: Math.round((47 - lat) / 36 * 620) };
  }
  function atlasPinXY(c) { return atlasXY(c.lon, c.lat); }
  function atlasMapSvg(today) {
    var en = LANG === "en";
    var cities = atlasCities();
    var baseScale = cities.length <= 6 ? 1 : (cities.length <= 15 ? 0.85 : 0.7);
    var pins = cities.map(function (c, i) {
      var p = atlasPinXY(c), isToday = today && c.slug === today.slug;
      var s = baseScale * (isToday ? 1.35 : 1);
      var name = atlasLoc(c).name;
      var labelDx = { jerusalem: -58, damascus: 56, makkah: 42, madinah: -48, baghdad: -26 }[c.slug] || 0;
      var plaqueW = Math.max(64, name.length * (en ? 13 : 15) + 30) * (isToday ? 1.12 : 1);
      var plaqueH = isToday ? 40 : 34;
      var px = Math.max(plaqueW / 2 + 6, Math.min(1000 - plaqueW / 2 - 6, p.x + labelDx));
      var py = p.y - 34 * s - plaqueH;
      if (py < 10) py = p.y + 16;
      return '<a href="#/atlas/' + c.slug + '" class="atlas-pin' + (isToday ? " today" : "") +
        '" aria-label="' + esc(name) + '">' +
        (isToday ? '<circle class="atlas-pulse" cx="' + p.x + '" cy="' + p.y + '" r="22"/>' +
          '<circle class="atlas-pulse atlas-pulse2" cx="' + p.x + '" cy="' + p.y + '" r="22"/>' : "") +
        '<g transform="translate(' + p.x + ' ' + p.y + ') scale(' + s + ')">' +
        '<path class="atlas-pin-shape" d="M0 4 C-13 -8 -16 -16 -16 -24 A16 16 0 1 1 16 -24 C16 -16 13 -8 0 4 Z"/>' +
        '<circle class="atlas-pin-head" cx="0" cy="-24" r="10.5"/></g>' +
        '<text class="atlas-pin-num" x="' + p.x + '" y="' + (p.y - 24 * s + 6) + '">' + (i + 1) + "</text>" +
        '<rect class="atlas-plaque" x="' + (px - plaqueW / 2) + '" y="' + py + '" width="' + plaqueW +
        '" height="' + plaqueH + '" rx="' + (plaqueH / 2) + '"/>' +
        '<text class="atlas-pin-label" x="' + px + '" y="' + (py + plaqueH / 2 + 8) + '">' +
        esc(name) + "</text></a>";
    }).join("");
    function sea(ar, enName, lon, lat, rot, cls) {
      var p = atlasXY(lon, lat);
      return '<text class="atlas-sea ' + (cls || "") + '" x="' + p.x + '" y="' + p.y + '"' +
        (rot ? ' transform="rotate(' + rot + ' ' + p.x + ' ' + p.y + ')"' : "") + ">" +
        (en ? enName : ar) + "</text>";
    }
    function region(ar, enName, lon, lat) {
      var p = atlasXY(lon, lat);
      return '<text class="atlas-region" x="' + p.x + '" y="' + p.y + '">' + (en ? enName : ar) + "</text>";
    }
    var mountains = [[-7, 31, 1], [-4, 34, 0.8], [3, 36.5, 0.7], [33, 37, 0.8], [38, 38, 0.9], [44, 37.5, 0.9], [48, 33, 1], [52, 32, 1], [57, 30, 0.9], [62, 34, 0.9], [67, 35, 1.1], [71, 36, 1.1], [-3, 43, 0.7], [20, 42, 0.7], [45, 42, 0.8], [31, 29, 0.6], [42, 18, 0.7]].map(function (m) {
      var p = atlasXY(m[0], m[1]), s = m[2] * 13;
      return '<path class="atlas-mtn" d="M' + (p.x - s) + " " + (p.y + s * 0.55) + " L" + p.x + " " +
        (p.y - s * 0.75) + " L" + (p.x + s) + " " + (p.y + s * 0.55) + '"/>' +
        '<path class="atlas-mtn" d="M' + (p.x + s * 0.35) + " " + (p.y + s * 0.55) + " L" + (p.x + s * 1.15) +
        " " + (p.y - s * 0.35) + " L" + (p.x + s * 1.9) + " " + (p.y + s * 0.55) + '"/>';
    }).join("");
    var palms = [[39.8, 21.4], [46.7, 24.6], [55.3, 25.2], [31.2, 29.9], [44.4, 33.3], [58.4, 23.6], [10.2, 36.8], [-5.9, 35.8]].map(function (m) {
      var p = atlasXY(m[0], m[1]);
      return '<g class="atlas-palm" transform="translate(' + p.x + " " + p.y + ')">' +
        '<path d="M0 8 C1 2 1 -3 0 -8"/><path d="M0 -8 C-6 -13 -11 -13 -14 -10"/>' +
        '<path d="M0 -8 C-3 -15 -8 -17 -12 -16"/><path d="M0 -8 C3 -15 8 -17 12 -16"/>' +
        '<path d="M0 -8 C6 -13 11 -13 14 -10"/></g>';
    }).join("");
    var compass = '<g class="atlas-compass" transform="translate(66 74)">' +
      '<circle r="40"/><circle r="31" class="atlas-compass-in"/>' +
      '<path d="M0 -38 L7 0 L0 38 L-7 0 Z"/><path d="M-38 0 L0 7 L38 0 L0 -7 Z"/>' +
      '<path class="atlas-compass-diag" d="M-27 -27 L4 4 L27 27 L-4 -4 Z"/>' +
      '<path class="atlas-compass-diag" d="M27 -27 L-4 4 L-27 27 L4 -4 Z"/>' +
      '<circle r="5" class="atlas-compass-dot"/>' +
      '<text y="-46">' + (en ? "N" : "ش") + "</text></g>";
    return '<svg class="atlas-map" viewBox="0 0 1000 620" role="img" aria-label="' + esc(t("atlas_h")) + '">' +
      '<defs>' +
      '<radialGradient id="atlasSea" cx="46%" cy="38%" r="85%">' +
      '<stop offset="0%" stop-color="#C7E3DC"/><stop offset="58%" stop-color="#A9CCC4"/>' +
      '<stop offset="100%" stop-color="#8FB8AE"/></radialGradient>' +
      '<linearGradient id="atlasLand" x1="0" y1="0" x2="0.7" y2="1">' +
      '<stop offset="0%" stop-color="#F3E3BC"/><stop offset="55%" stop-color="#EAD3A4"/>' +
      '<stop offset="100%" stop-color="#DFBE85"/></linearGradient>' +
      '<pattern id="atlasDots" width="24" height="24" patternUnits="userSpaceOnUse">' +
      '<circle cx="3" cy="3" r="1.8" fill="#174F4A" opacity="0.14"/></pattern>' +
      '<pattern id="atlasSand" width="30" height="30" patternUnits="userSpaceOnUse">' +
      '<circle cx="6" cy="8" r="1.6" fill="#B98A3E" opacity="0.35"/>' +
      '<circle cx="20" cy="22" r="1.2" fill="#B98A3E" opacity="0.28"/></pattern>' +
      '<radialGradient id="atlasVignette" cx="50%" cy="46%" r="78%">' +
      '<stop offset="72%" stop-color="#6B3F24" stop-opacity="0"/>' +
      '<stop offset="100%" stop-color="#6B3F24" stop-opacity="0.22"/></radialGradient>' +
      "</defs>" +
      '<rect width="1000" height="620" fill="url(#atlasSea)"/>' +
      '<rect width="1000" height="620" fill="url(#atlasDots)"/>' +
      '<path class="atlas-land" d="M97 0 C247 4 849 -67 1000 0 C1151 67 1006 334 1000 405 C994 476 974 425 965 425 C956 426 951 418 944 410 C938 402 934 381 926 375 C917 370 905 375 895 375 C886 375 879 378 867 375 C855 373 834 364 823 358 C813 353 813 344 806 343 C798 342 788 353 779 351 C770 349 758 338 750 331 C742 324 738 317 733 310 C727 303 721 285 719 291 C717 297 717 334 721 344 C725 354 738 346 742 351 C746 356 745 369 747 375 C748 381 745 385 751 388 C757 390 775 394 784 389 C793 384 799 364 806 358 C813 353 818 346 824 356 C831 367 847 401 847 422 C846 443 833 466 823 482 C814 498 802 507 791 517 C779 526 769 532 756 541 C742 549 723 560 709 568 C696 576 684 585 674 589 C665 593 659 599 655 592 C650 586 652 567 648 551 C643 536 632 514 628 499 C624 485 626 475 622 465 C619 455 612 451 607 439 C602 428 600 415 593 396 C586 377 570 343 564 327 C558 312 559 312 557 303 C555 294 551 279 550 272 C549 265 548 268 550 262 C552 256 561 250 564 236 C567 222 575 187 570 179 C565 171 546 187 535 186 C524 185 516 178 506 176 C495 174 478 176 471 174 C464 172 467 168 465 164 C463 159 466 144 459 146 C453 149 433 176 424 181 C416 185 410 178 407 174 C403 170 408 164 403 155 C399 146 390 127 378 121 C366 114 333 117 331 117 C329 117 363 118 366 119 C370 120 356 118 351 124 C346 130 339 157 336 157 C333 156 337 130 333 121 C328 111 318 111 312 100 C306 89 299 67 297 55 C294 43 298 28 294 28 C290 27 278 49 271 52 C264 55 260 44 255 45 C249 46 249 53 238 59 C227 64 202 67 188 79 C174 91 162 116 155 129 C147 142 148 150 143 158 C138 166 133 174 126 177 C118 181 106 175 100 177 C94 179 92 189 88 189 C85 190 85 184 78 181 C71 178 54 179 48 172 C42 166 42 153 42 141 C42 129 47 113 48 100 C48 87 39 73 43 65 C47 58 55 57 70 57 C84 56 119 66 130 62 C141 58 143 49 137 34 C132 20 103 -18 97 -24 C90 -30 -54 -4 97 0 Z"/>' +
      '<path class="atlas-land" d="M83 193 C90 193 111 208 128 205 C145 202 170 181 186 176 C203 170 213 173 227 172 C241 171 261 160 270 169 C278 178 270 212 279 226 C289 239 309 246 327 251 C344 257 370 258 384 257 C397 255 397 241 407 241 C417 242 426 255 442 260 C457 265 486 267 500 269 C514 271 519 262 527 272 C534 282 540 310 547 331 C553 352 558 381 564 398 C570 414 576 421 581 431 C587 440 593 438 599 456 C605 475 608 518 616 542 C625 567 640 593 651 606 C663 619 671 618 686 620 C702 622 859 620 744 620 C630 620 124 668 0 620 C-124 572 -6 391 0 332 C6 274 28 284 38 267 C49 250 56 241 63 231 C70 221 78 213 81 207 C85 200 75 193 83 193 Z"/>' +
      '<path class="atlas-land" d="M523 270 C527 266 545 265 551 270 C557 276 559 293 558 303 C557 313 552 332 547 331 C541 330 532 306 528 296 C524 286 519 275 523 270 Z"/>' +
      '<path class="atlas-land" d="M297 158 C298 154 308 152 314 152 C320 151 332 150 334 153 C336 157 332 168 327 172 C322 176 307 178 302 176 C297 173 295 162 297 158 Z"/>' +
      '<path class="atlas-land" d="M247 105 C249 101 261 95 264 100 C267 105 267 128 265 134 C264 141 258 141 255 140 C252 138 248 130 247 124 C245 118 244 109 247 105 Z"/>' +
      '<path class="atlas-land" d="M251 69 C253 66 261 68 263 72 C264 77 262 94 260 96 C259 99 254 94 252 90 C251 85 249 72 251 69 Z"/>' +
      '<path class="atlas-land" d="M527 205 C530 202 541 196 545 195 C550 193 554 194 553 196 C553 198 548 204 544 207 C540 209 531 212 528 212 C525 212 524 208 527 205 Z"/>' +
      '<path class="atlas-land" d="M424 200 C430 199 452 200 457 202 C462 203 461 206 456 207 C451 207 431 206 426 205 C420 204 419 200 424 200 Z"/>' +
      '<path class="atlas-land" d="M772 592 C774 592 784 592 786 592 C788 593 784 597 783 598 C781 598 776 598 774 598 C773 597 770 593 772 592 Z"/>' +
      '<path class="atlas-land" d="M178 122 C180 121 189 121 191 122 C192 124 190 130 188 131 C186 132 181 131 179 129 C177 128 176 123 178 122 Z"/>' +
      '<path class="atlas-inland-sea" d="M477 98 C485 101 508 87 523 86 C539 85 551 92 570 93 C588 94 624 98 634 93 C643 88 633 70 628 60 C623 51 616 40 605 34 C593 29 574 30 558 26 C543 22 524 11 512 12 C499 13 489 25 483 34 C476 44 475 58 474 69 C473 80 469 95 477 98 Z"/>' +
      '<path class="atlas-inland-sea" d="M715 172 C721 180 734 174 744 169 C754 164 771 155 777 141 C783 127 782 104 779 86 C777 68 767 48 762 34 C756 21 752 6 744 3 C736 1 723 6 715 17 C707 28 699 52 698 69 C696 86 704 103 707 121 C710 138 709 164 715 172 Z"/>' +
      '<path class="atlas-inland-sea" d="M826 34 C830 38 854 30 860 26 C867 22 871 12 866 9 C861 5 838 3 831 7 C825 11 821 31 826 34 Z"/>' +
      '<path class="atlas-river" d="M512 270 C511 277 506 292 509 310 C512 328 525 359 529 379 C533 399 536 410 534 431 C532 451 518 479 517 499 C517 520 526 537 529 551 C532 565 534 580 535 586"/>' +
      '<path class="atlas-river" d="M640 164 C642 169 652 186 657 198 C662 210 663 224 667 236 C672 247 678 259 684 267 C690 275 700 281 703 284"/>' +
      '<path class="atlas-river" d="M599 155 C602 159 609 171 616 181 C624 191 638 204 645 215 C653 227 655 240 663 250 C671 260 685 270 692 276 C699 281 702 283 703 284"/>' +
      '<path class="atlas-river" d="M977 207 C975 218 970 253 965 276 C960 299 952 324 948 344 C943 365 941 388 940 396"/>' +
      '<path class="atlas-river" d="M977 172 C971 171 953 168 942 164 C930 159 921 159 907 146 C893 133 872 105 860 86 C849 67 841 43 837 34"/>' +
      '<path class="atlas-route" d="M95 157 C94 162 91 182 88 189 C86 197 75 201 81 203 C88 206 110 208 128 203 C145 199 162 182 186 177 C210 173 250 165 270 176 C290 187 286 229 305 243 C324 256 361 254 384 257 C407 259 422 257 442 260 C461 263 482 271 500 272 C518 274 540 270 550 269 C560 267 557 268 560 262 C564 256 564 239 573 232 C583 226 601 223 616 224 C632 224 659 234 667 236"/>' +
      '<path class="atlas-route" d="M667 236 C681 229 722 203 749 195 C776 186 806 196 831 184 C857 173 884 134 900 124 C916 114 925 126 930 127"/>' +
      '<path class="atlas-route" d="M614 441 C614 432 618 408 612 388 C605 367 584 340 576 319 C567 298 563 271 560 262"/>' +
      mountains + palms +
      '<rect width="1000" height="620" fill="url(#atlasVignette)"/>' +
      compass +
      sea("المحيط الأطلسي", "Atlantic", -11.2, 30, -90, "small") +
      sea("البحر المتوسط", "Mediterranean Sea", 17.5, 34.6, -3, "") +
      sea("البحر الأسود", "Black Sea", 34.5, 43.4, 0, "small") +
      sea("بحر قزوين", "Caspian Sea", 50.6, 42.2, 78, "small") +
      sea("الخليج العربي", "Arabian Gulf", 51.9, 26.2, -38, "tiny") +
      sea("البحر الأحمر", "Red Sea", 38.4, 20.5, 52, "small") +
      sea("بحر العرب", "Arabian Sea", 63, 14.5, 0, "") +
      region("الأندلس", "Andalusia", -4.2, 40.1) +
      region("المغرب", "Maghreb", 6, 29.5) +
      region("مصر", "Egypt", 28.5, 26.8) +
      region("الشام", "Levant", 38.2, 34.8) +
      region("الأناضول", "Anatolia", 31.5, 39.6) +
      region("جزيرة العرب", "Arabia", 45.5, 23.5) +
      region("فارس", "Persia", 53.5, 31.4) +
      region("خراسان", "Khorasan", 61.5, 35.1) +
      region("ما وراء النهر", "Transoxiana", 64.8, 41.8) +
      pins +
      '<rect class="atlas-frame" x="7" y="7" width="986" height="606" rx="14"/>' +
      '<rect class="atlas-frame2" x="15" y="15" width="970" height="590" rx="10"/>' +
      "</svg>";
  }
  function atlasCard(c, today) {
    var L = atlasLoc(c), isToday = today && c.slug === today.slug;
    return '<a class="card atlas-card' + (isToday ? " today" : "") + '" href="#/atlas/' + c.slug + '">' +
      '<span class="atlas-card-ic">' + c.icon + "</span><span class=\"atlas-card-body\">" +
      "<strong>" + esc(L.name) + (isToday ? ' <span class="badge">' + t("atlas_today") + "</span>" : "") +
      (atlasVisited(c) ? ' <span class="badge">' + t("atlas_visited") + "</span>" : "") + "</strong>" +
      "<small>" + esc(L.tag) + "</small></span>" +
      '<span class="atlas-card-go">' + t("atlas_open") + " ←</span></a>";
  }
  function renderAtlas(slug) {
    var box = $("#atlasBox"); if (!box) return;
    var today = atlasToday();
    var city = slug ? atlasCity(slug) : null;
    if (!city) {
      var cities = atlasCities();
      var visited = cities.filter(atlasVisited).length;
      box.innerHTML =
        (today ? '<div class="card atlas-today"><span class="atlas-card-ic">' + today.icon + "</span>" +
          "<div><strong>" + t("atlas_today") + ": " + esc(atlasLoc(today).name) + "</strong>" +
          "<p>" + esc(atlasLoc(today).tag) + '</p><a class="btn gold" href="#/atlas/' + today.slug + '">' +
          t("atlas_open") + "</a></div></div>" : "") +
        '<div class="atlas-map-wrap">' + atlasMapSvg(today) + "</div>" +
        (cities.length
          ? '<p class="atlas-progress">' + fmt(t("atlas_progress"), visited, cities.length) + "</p>" +
            '<p class="atlas-new">' + t("atlas_new_p") + "</p>" +
            '<div class="atlas-list">' + cities.map(function (c) { return atlasCard(c, today); }).join("") + "</div>"
          : '<p class="atlas-mystery">' + t("atlas_empty") + "</p>");
      return;
    }
    var L = atlasLoc(city);
    var gained = award("atlas-" + city.slug, 5, t("r_atlas") + L.name);
    if (gained) { toast(t("atlas_xp")); track("atlas_city", city.slug); }
    function section(h, body, src) {
      return '<div class="card atlas-sec"><h3>' + h + "</h3>" + body +
        '<p class="source">' + t("source") + ": " + esc(src) + "</p></div>";
    }
    box.innerHTML =
      '<a class="btn ghost" href="#/atlas">' + t("atlas_back") + "</a>" +
      '<div class="card atlas-hero"><span class="atlas-hero-ic">' + city.icon + "</span>" +
      "<div><h3>" + esc(L.name) + (today && city.slug === today.slug ?
        ' <span class="badge">' + t("atlas_today") + "</span>" : "") + "</h3>" +
      "<p>" + esc(L.tag) + "</p>" +
      '<p class="muted">' + (gained ? t("atlas_xp") : t("atlas_xp_done")) + "</p></div></div>" +
      section(t("atlas_about"), "<p>" + esc(L.about) + "</p>", L.srcAbout) +
      section(t("atlas_timeline"), '<ol class="atlas-timeline">' + L.timeline.map(function (e) {
        return "<li><strong>" + esc(e[0]) + "</strong><span>" + esc(e[1]) + "</span></li>";
      }).join("") + "</ol>", L.srcTimeline) +
      section(t("atlas_scholars"), '<ul class="atlas-people">' + L.scholars.map(function (p) {
        return "<li><strong>" + esc(p[0]) + "</strong> — " + esc(p[1]) + "</li>";
      }).join("") + "</ul>", L.srcScholars) +
      section(t("atlas_achievements"), '<ul class="atlas-people">' + L.achievements.map(function (a) {
        return "<li>" + esc(a) + "</li>";
      }).join("") + "</ul>", L.srcAchievements) +
      '<div class="share-row">' + storyBtnHtml("atlasStory") +
      '<button class="btn" id="atlasShare" type="button">' +
      t("copy_link") + "</button></div>";
    var ast = $("#atlasStory");
    if (ast) ast.onclick = function () {
      shareLuxuryPoster({ icon: city.icon || "🗺️", scene: "atlas", title: L.name,
        subtitle: t("poster_atlas_sub"), plaque: L.tag,
        lines: [level(state.xp).icon + " " + level(state.xp).name + "  ·  " + streakText()],
        xp: 5, cta: t("poster_cta")},
        "athar-atlas-" + city.slug + ".png",
        fmt(t("atlas_share_text"), null, null, null, L.name), "atlas");
    };
    var shareBtn = $("#atlasShare");
    if (shareBtn) shareBtn.onclick = function () {
      var url = siteUrl(null).replace("#/investigations", "#/atlas/" + city.slug);
      var text = fmt(t("atlas_share_text"), null, null, null, L.name) + " " + url;
      if (navigator.share) navigator.share({ title: t("atlas_h"), text: text, url: url }).then(function () {}, function () {});
      else if (navigator.clipboard && navigator.clipboard.writeText)
        navigator.clipboard.writeText(text).then(function () { toast(t("copied")); }, function () { window.prompt(t("copy_link"), text); });
      else window.prompt(t("copy_link"), text);
      track("share_click", "atlas:" + city.slug);
    };
  }



  // ---------- Pages: one simple page per section ----------
  // Hash routes are shareable on static hosting: #/home, #/investigations,
  // #/investigations/salman, #/games/quiz, #/library, #/leaders, #/profile.
  // Legacy anchors (#investigations etc.) still work.
  var PAGES = ["home", "learn", "play", "worship", "adhkar", "investigations", "games", "library", "leaders", "profile", "path", "verify", "reel", "village", "atlas"];
  var PAGE_TITLES = { home: "nav_home", investigations: "nav_inv", games: "nav_games",
    library: "nav_lib", leaders: "nav_leaders", profile: "nav_profile",
    path: "nav_path", verify: "nav_verify", reel: "nav_reel", village: "nav_village", atlas: "nav_atlas",
    learn: "nav_learn", play: "nav_play", worship: "nav_worship", adhkar: "nav_adhkar" };
  // Sub-pages light up their hub in the nav (bottom nav stays 5 items).
  var NAV_PARENT = { investigations: "learn", library: "learn", atlas: "learn",
    path: "learn", verify: "learn", games: "play", leaders: "play", adhkar: "worship" };
  var currentPage = "home";
  // Detail routes render at the top of their page while the visitor may be
  // scrolled far down a list (e.g. tapping «تفاصيل الكتاب» in the library),
  // which looked frozen. Pull the view to the detail/top on those routes.
  function scrollRouteIntoView(r) {
    var reduced = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var behavior = reduced ? "instant" : "smooth";
    function go() {
      var detail = r.page === "library" && r.sub ? $("#bookDetail") : null;
      if (detail && !detail.classList.contains("hidden"))
        detail.scrollIntoView({ behavior: behavior, block: "start" });
      else window.scrollTo({ top: 0, left: 0, behavior: behavior });
    }
    // Wait a frame so the freshly rendered detail has its final layout.
    if (window.requestAnimationFrame) window.requestAnimationFrame(go);
    else go();
  }
  function parseRoute() {
    var h = (location.hash || "").replace(/^#\/?/, "");
    var queryUser = null;
    var qi = h.indexOf("?");
    if (qi >= 0) {
      var qs = h.slice(qi + 1); h = h.slice(0, qi);
      qs.split("&").forEach(function (kv) {
        var pair = kv.split("=");
        if (pair[0] === "u" && pair[1]) {
          try { queryUser = decodeURIComponent(pair[1]); } catch (e) { queryUser = pair[1]; }
        }
      });
    }
    var parts = h.split("/").filter(Boolean);
    var page = PAGES.indexOf(parts[0]) >= 0 ? parts[0] : "home";
    var sub = parts[1] || null;
    if (page === "village" && !sub && queryUser) sub = queryUser;
    return { page: page, sub: sub, sub2: parts[2] || null };
  }
  function navigate(route) {
    var target = "#/" + route;
    if (location.hash === target) applyRoute(true);
    else location.hash = target; // hashchange applies the route
  }
  function applyRoute(scroll) {
    var r = parseRoute();
    if (r.page !== "games") { stopSpeed(); stopBattle(); }
    if (r.page !== "village" && village3D) village3D.stop();
    var changed = r.page !== currentPage;
    currentPage = r.page;
    if (changed) refreshSitePresence();
    var displayPage = r.page;
    document.querySelectorAll("[data-page]").forEach(function (el) {
      el.classList.toggle("active", el.getAttribute("data-page") === displayPage);
    });
    document.querySelectorAll("[data-page-link]").forEach(function (a) {
      var linkPage = a.getAttribute("data-page-link");
      var on = linkPage === r.page || linkPage === NAV_PARENT[r.page];
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.title = (r.page === "home" ? "" : t(PAGE_TITLES[r.page]) + " · ") + t("doc_title");
    if (r.page === "investigations") {
      if (r.sub) { if (!playState || playState.id !== r.sub) playInvestigation(r.sub); }
      else if (playState) showInvGrid();
    }
    if (r.page === "library") { libOpenId = r.sub; renderLibrary(); }
    if (r.page === "leaders") fetchLeaders();
    if (r.page === "path") renderPath();
    if (r.page === "verify") renderVerify();
    if (r.page === "reel") renderReel(r.sub);
    if (r.page === "village") enterVillage(r.sub);
    if (r.page === "atlas") renderAtlas(r.sub);
    if (r.page === "adhkar") renderAdhkar(r.sub);
    if (r.page === "home") renderAdhkarHome();
    if (r.page === "games" && r.sub && games[r.sub]) {
      if (r.sub !== "battle") stopBattle();
      if (r.sub !== currentGame || r.sub === "battle") {
        currentGame = r.sub;
        document.querySelectorAll(".tab").forEach(function (x) {
          x.classList.toggle("active", x.dataset.game === r.sub);
        });
        if (r.sub === "battle") battleGame(r.sub2); else games[currentGame]();
      }
    }
    var detailRoute = (r.page === "library" && r.sub) ||
      (r.page === "atlas" && r.sub) || r.page === "reel" ||
      (r.page === "investigations" && r.sub);
    if (scroll && (changed || detailRoute || r.page === "atlas"))
      scrollRouteIntoView(r);
  }
  window.addEventListener("hashchange", function () { applyRoute(true); });
  // game tabs update the shareable hash too
  document.querySelectorAll(".tab").forEach(function (tab) {
    var prev = tab.onclick;
    tab.onclick = function () { prev(); history.replaceState(null, "", "#/games/" + tab.dataset.game); };
  });

  if (window.ATHAR_ICONS) window.ATHAR_ICONS.start();
  renderAll();
  applyRoute(true);
  startSitePresence();
  // Fix a stale cached house binding even if the visitor never opens
  // the village/profile (admin online list reads the same cache).
  reconcileMyHouse().then(function (changed) {
    if (!changed) return;
    refreshSitePresence();
    if (villageLoaded) renderVillage(); else renderProfileVillage();
  });
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register("sw.js").then(function () {}, function () {});
  }
})();
