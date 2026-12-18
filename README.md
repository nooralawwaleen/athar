# أَثَر | ATHAR — نور الأولين

منصة تحقيقات وألعاب في التاريخ الإسلامي. موقع ثابت HTML/CSS/JS ثنائي اللغة
(عربي RTL / English LTR، زر تبديل بالترويسة يحفظ الاختيار في `athar-lang`)،
تسجيل دخول بالإيميل وجوجل عبر Supabase، وحفظ التقدم والـXP في جداول
`profiles` / `progress` / `xp_transactions` (محمية بـ Row Level Security)،
ووضع ضيف محلي بدون تسجيل.

## بنية الصفحات
صفحة بسيطة مستقلة لكل قسم (توجيه بالهاش، يعمل على النشر الثابت وروابطه قابلة للمشاركة):
`#/home` الرئيسية (البدء + تحدي اليوم) · `#/investigations` التحقيقات ·
`#/investigations/salman` ملف محدد مباشرة · `#/games` الألعاب (`#/games/quiz|order|guess|speed|battle` (تحدي 60 ثانية: أسئلة سريعة موقوتة، الصح +3 ثوانٍ والخطأ −2، XP يومي بحد أقصى 20، أفضل نتيجة محفوظة محليًا؛ معركة الأصدقاء `#/games/battle/CODE`: غرف مباشرة 1v1–4v4 عبر Supabase Realtime broadcast+presence بلا جداول إضافية، 10 أسئلة، XP يومي 15 +5 للفائز)) ·
`#/library` المكتبة · `#/leaders` المتصدرون · `#/profile` ملفي ·
`#/path` مسار 7 أيام · `#/verify` تحقق من معلومة · `#/reel/salman|bilal|hijrah`
صفحات هبوط الريلز (روابطها توضع في كابشن المقاطع).
الروابط القديمة (`#investigations` إلخ) ما زالت تعمل. تنقّل: قائمة علوية بسطح المكتب
وشريط سفلي من 6 أيقونات بالجوال، مع حالة نشطة واضحة وعنوان تبويب لكل صفحة.

## الملفات
- `index.html` — هيكل الصفحات الست
- `styles.css` — هوية نور (كريمي/بيج دافئ، فيروزي غامق #174F4A، زيتوني، بني ترابي، ذهبي) — قصص الصحابة موثقة بالمصادر | بلا موسيقى
- `noor-logo.jpg` — شعار فانوس النجمة (brand/hero/admin/favicon/og، 2026-12-15)
- `rashed.jpg` — صورة راشد لمساعد ATHAR فقط (صفحة/لوحة المساعد وزر FAB)
- `data.js` — التحقيقات والألعاب ومكتبة الكتب الحقيقية (14 مدخلًا: ملخصات أصلية وخطط قراءة وروابط للنص الكامل عند المصدر في المكتبة الشاملة، وكتب نور الأولين وحزمة الصحابة الثلاثة على Ko-fi؛ لا PDF مستضاف) والمقالات القصيرة
- `app.js` — منطق اللعب والتسجيل والحفظ
- `config.js` — إعدادات Supabase العامة
- `privacy.html` — سياسة الخصوصية (لازمة لنشر شاشة موافقة جوجل)
- `analytics.js` — عدّاد زيارات مجهول (مرة بالجلسة، يحترم Do Not Track)
- `admin.html` + `admin.js` — لوحة أرقام مضغوطة للمالك فقط (8 بطاقات: زوار/مسجلون/بيوت القرية/محادثات راشد/تحقيقات/XP + مسجلون كصفوف نظيفة مع بحث وتصدير CSV + أقسام قابلة للطي: إدارة القرية (قائمة/حذف/فك ربط/تغيير كلمة السر) وأكثر عناوين أسئلة راشد وأعلى 10 XP وحالة النظام + أحداث كأشرطة؛ بلا تمرير أفقي على الجوال)
- `supabase-analytics.sql` — يُنفَّذ مرة واحدة في Supabase SQL Editor
- `supabase-leaderboard.sql` — دالة `get_leaderboard()` لقاعة المتصدرين الحقيقية (أعلى 50 بالـXP، الاسم الظاهر فقط بلا إيميل)؛ يُنفَّذ مرة واحدة، وقبل تنفيذه تظهر رسالة «غير متاحة الآن» دون كسر الموقع
- `supabase-leaderboard-avatar.sql` — يعيد إنشاء `get_leaderboard()` مع صورة/شخصية كل متصدر (قيم موثقة فقط) لتظهر جنب اسمه؛ يُنفَّذ مرة واحدة بعد `supabase-avatar.sql`، ولا تُعد تنفيذ ملفي المتصدرين/الاسم الظاهر بعده
- `supabase-profile-gender.sql` — عمود `profiles.gender` (ذكر/أنثى، اختياري، للمالك فقط ولا يظهر بالمتصدرين) + تحديث `get_leaderboard()` لقبول كل معرّفات الشخصيات الـ14؛ يُنفَّذ مرة واحدة بعد ملفي الصورة/شخصية المتصدرين، وقبله يحفظ الموقع الجنس محليًا أو في بيانات الحساب دون كسر شيء
- `supabase-display-name.sql` — عمود `profiles.display_name` + RLS للصف الخاص فقط + تعبئة من اسم جوجل + إعادة إنشاء `get_leaderboard()` بالاسم الظاهر؛ يُنفَّذ مرة واحدة بعد ملف المتصدرين، وقبل تنفيذه تبقى الأسماء «محقق أثر #…» ويظهر خطأ حفظ لطيف دون كسر الموقع
- `supabase-events.sql` — أحداث استخدام مجهولة (بدء/إكمال تحقيق، تسجيل، مشاركة)؛ يُنفَّذ مرة واحدة
- `supabase-admin-users.sql` — دالة `get_registered_users()` لقائمة المسجلين في `admin.html` (إيميل/اسم ظاهر/XP/تاريخ تسجيل/طريقة دخول) + توسيع حراسة دوال الإحصاء لحسابي المالك؛ يُنفَّذ مرة واحدة **بعد** `supabase-analytics.sql` و`supabase-events.sql` و`supabase-display-name.sql`، ولا تُعد تنفيذ ملفي analytics/events بعده (يرجعان حراسة الحساب الواحد). الحماية خادمية: غير المالك يُرفض بـ`not authorized` وanon بلا تنفيذ أصلًا، ولا إيميلات مالك في كود الواجهة
- `supabase-admin-counts.sql` — دالة `get_admin_counts()` (عدد بيوت القرية + عدد محادثات راشد المحفوظة، أعداد فقط بلا محتوى) بحراسة المالك نفسها؛ يُنفَّذ مرة واحدة، وقبله يظهر عدد البيوت من العدّ العام وتبقى المحادثات «—» دون كسر اللوحة
- `supabase-admin-tools.sql` — أدوات الأدمن بحراسة المالك: `admin_list_village_houses`/`admin_delete_village_house` (بيت راشد محمي)/`admin_unbind_village_house`/`admin_set_village_code` (تغيير كلمة سر القرية من اللوحة، هاش فقط)/`admin_top_assistant_titles` (عناوين المحادثات وأعدادها فقط، بلا رسائل ولا معرّفات)؛ يُنفَّذ مرة واحدة بعد ملفي القرية والمحادثات، وقبله تظهر الأقسام رسالة تفعيل دون كسر اللوحة
- `og.jpg` / `favicon.png` / `favicon.ico` / `apple-touch-icon.png` / `site.webmanifest` — صورة مشاركة الرابط والأيقونات

## قبل النشر: مفتاح Supabase
1. افتح Supabase ← مشروع `athar-noor` ← Project Settings ← API Keys.
2. انسخ مفتاح **anon / public** والصقه في `config.js` مكان
   `REPLACE_WITH_SUPABASE_ANON_PUBLIC_KEY`.
   (هذا مفتاح عام آمن في المتصفح؛ لا تضع `service_role` أبدًا.)
3. في Supabase ← Authentication ← URL Configuration أضف رابط الموقع
   بعد النشر إلى Site URL وRedirect URLs.

## النشر على Vercel (مجاني)
1. أنشئ حسابًا على vercel.com ببريد المشروع.
2. Add New ← Project ← استورد مستودع GitHub (انظر الأسفل)
   أو اسحب مجلد `athar-site` في خيار الرفع اليدوي.
3. Framework Preset: **Other**، بدون أوامر بناء، مجلد الإخراج هو الجذر.
4. Deploy ← يظهر رابط مثل `athar-noor.vercel.app`.
5. أضف هذا الرابط في Supabase (الخطوة 3 أعلاه) وفي Google Cloud
   ← OAuth consent screen ← Branding (الصفحة الرئيسية + رابط
   `privacy.html`) ثم Publish app حتى يعمل دخول جوجل للجميع.

## ربط GitHub
1. أنشئ حساب GitHub ببريد المشروع، ثم مستودعًا جديدًا باسم `athar-site`.
2. من داخل مجلد الموقع:
   ```
   git init
   git add .
   git commit -m "ATHAR MVP"
   git branch -M main
   git remote add origin https://github.com/<username>/athar-site.git
   git push -u origin main
   ```
3. في Vercel اربط المستودع؛ كل `git push` بعدها ينشر تلقائيًا.

## عدّاد الزوار ولوحة الأرقام
1. في Supabase ← SQL Editor الصق محتوى `supabase-analytics.sql` ونفّذه مرة واحدة.
   ينشئ جدول `visits` (إدراج مجهول فقط، بلا قراءة للعامة) ودالة
   `get_athar_stats()` التي ترفض أي حساب غير بريد المالك.
2. انشر الملفات المحدثة، ثم افتح `/admin.html` وسجّل دخولك ببريد المشروع
   (جوجل أو إيميل وكلمة مرور) لعرض: زوار اليوم/الأسبوع/الإجمالي،
   المسجلون، التحقيقات المكتملة، مجموع XP.
3. لقائمة المسجلين التفصيلية (إيميل/اسم/XP/تاريخ/طريقة دخول) نفّذ
   `supabase-admin-users.sql` مرة واحدة بعد ملفات analytics/events/
   display-name؛ قبل تنفيذه تظهر رسالة تفعيل مكان القائمة وباقي
   اللوحة يعمل. الحسابان المسموحان محددان داخل SQL فقط.
4. حتى يُنفَّذ الـSQL لا يُسجَّل أي زائر ولا ينكسر الموقع؛ يبدأ العد تلقائيًا بعده.

## ملاحظات
- لا أسرار في الكود؛ المفتاح الوحيد هو anon العام.
- قاعة المتصدرين حقيقية عبر `get_leaderboard()` بعد تنفيذ `supabase-leaderboard.sql` (اسم ظاهر + XP فقط، بلا إيميلات)؛ قبل التنفيذ رسالة «غير متاحة الآن».
- حزمة الفائدة (2026-12-14): فائدة اليوم (30 فائدة موثقة بالتناوب اليومي + تطبيق +5 XP) وورد قراءة من كتب المكتبة (+5 XP وسلسلة) بالرئيسية، مسار 7 أيام (`#/path`، +10 XP لليوم)، تحقق من معلومة (`#/verify`، قاعدة 18 معلومة بحكم ومصدر، وبلا حكم على غير الموجود)، صفحات ريلز (`#/reel/...`). تقدمها محلي ويُدمج XP في الحساب عند الدخول كالباقي.
- تقدم الضيف (XP والملفات المكتملة) يُدمج في الحساب عند تسجيل الدخول ولا يضيع.
- أحداث الاستخدام اختيارية: حتى يُنفَّذ `supabase-events.sql` يعمل الموقع طبيعيًا ولا يُسجَّل أي حدث، وتظهر الأعداد في `admin.html` بعد التنفيذ.
- الـXP يُحسب في المتصفح حاليًا؛ التحقق الخادمي الكامل خطوة لاحقة
  (Supabase Edge Functions) قبل أي جوائز حقيقية.
## حزمة الارتباط اليومي + المستويات (2026-12-14)
- **مهام اليوم** بالرئيسية تحت الواجهة: فائدة اليوم + ورد القراءة + تحدي اليوم +
  لعبة اليوم (60 ثانية أو معركة)، تُشتق من مفاتيح XP الممنوحة اليوم، مع حلقة
  تقدم 0–4 و**صندوق اليوم** عند إكمال الأربع (+25 XP مرة باليوم، ويزيد مع
  المستوى: +5 من المستوى 4 و+10 من المستوى 9) ومشاركة واتساب/نسخ.
- **السلسلة**: شعلة بالترويسة، تقويم آخر 7 أيام، و**تجميد سلسلة** يُكسب كلما
  بلغت السلسلة 7 أيام (بحد أقصى 2) ويُستهلك تلقائيًا ليغطي يومًا فائتًا واحدًا
  فقط (لا يُهدر عند فوات يومين). **هدف الأسبوع**: 5 أيام نشطة + شارة.
- **غدًا في أَثَر**: موضوع فائدة الغد وتحدي الغد فقط (بلا النص الكامل) مع عدّاد
  لمنتصف الليل. تحية بالاسم الظاهر إن سجّل، وفقاعة راشد حسب تقدم المهام.
- **التذكير بلا خادم**: تنزيل ملف تقويم `.ics` يومي بالوقت المختار يفتح الموقع،
  وزر تثبيت على الشاشة الرئيسية (`beforeinstallprompt` + تعليمات آيفون).
  لا إشعارات Push حقيقية — تحتاج خادمًا، فلم تُزيَّف.
- `sw.js` — Service Worker شبكة-أولًا (التحديثات تفوز دائمًا) مع نسخة احتياطية
  للعمل دون اتصال؛ ارفع رقم `CACHE` فيه مع كل إصدار.
- **المستويات**: سلّم 10 مستويات على XP التراكمي، والألقاب الأصلية الستة بقيت
  عند عتباتها الأصلية (مستكشف 100، باحث 250، محقق 500، مؤرخ 900، حارس الأثر
  1400) وبينها درجات جديدة. كل مستوى يفتح مكافأة حقيقية: أسرار أثر موثقة
  (مستويات 2/5/9)، إطار برونزي/فضي/ذهبي/ملكي للاسم في المتصدرين مع اللقب
  (3/6/8/10)، صندوق أكبر (4/9)، تجميد هدية مرة واحدة (7). خريطة مستويات
  بالملف الشخصي وملخص بالرئيسية «باقي لك X XP للمستوى الجاي»، واحتفال +
  مشاركة عند فتح مستوى جديد.

## قرية أَثَر (2026-12-14)
- صفحة `#/village`: قرية **ثلاثية الأبعاد** (Three.js 0.147.0 من CDN
  يُحمَّل عند فتح القرية فقط، `village3d.js`: تحريك الخريطة بإصبع واحد،
  تدوير القرية بلفّ إصبعين، تكبير بالقرص،
  ضغط بيت، طيران للبيت عند البحث، دوران تلقائي خفيف، زر شاشة كاملة ⛶
  مع بديل CSS لمتصفح إنستغرام) وبديل Canvas ثنائي الأبعاد تلقائي عند
  غياب WebGL/فشل التحميل. **أسماء الحسابات ظاهرة دائمًا فوق البيوت**
  حتى بدون تكبير (تُخفى الأبعد تدريجيًا عند مئات البيوت). **علم بلد**
  اختياري فوق البيت: يُختار عند المطالبة أو يُغيَّر من بطاقة البيت،
  يُحفظ محليًا + Supabase. **الملكية**: كل بيت مرتبط بجهاز صاحبه
  بمفتاح سري (توكن) محفوظ على الجهاز (`myVillageHouse`)، والخادم
  يحفظ بصمته SHA-256 فقط (`supabase-village-owner.sql`: عمود
  `owner_token_hash` غير قابل للقراءة العامة + `owner_bound` +
  دالتا `claim_house2`/`set_house_flag2`، وحذف الدالتين القديمتين
  بلا توكن) — نفّذه مرة واحدة بعد ملفي القرية والعلم، ولا تُعد
  تنفيذ الملفات القديمة بعده. **كلمة سر القرية** (`supabase-village-code.sql`،
  يُنفَّذ بعده): بناء بيت جديد أو ربط بيت غير مرتبط يحتاج كلمة السر
  اللي يحطها سيدمحسن بمقطع القرية (كابشن/تعليق مثبت/ستوري) —
  فاللي ما تابع ولا علّق ولا شاف المقطع ما يقدر يبني. الكلمة
  الافتراضية `ATHAR2026` (الخادم يحفظ بصمتها SHA-256 فقط في
  `village_settings` غير القابلة للقراءة). **غيّرها مع كل مقطع
  قرية جديد** من Supabase SQL Editor:
  `update public.village_settings set claim_code_hash = encode(sha256(convert_to(upper('NEWCODE'),'UTF8')),'hex'), updated_at = now() where id = 1;`
  (استبدل NEWCODE بكلمتك؛ الكلمة القديمة توقف فورًا، والبيوت
  المبنية تبقى). الدالة صارت `claim_house3` ثم `claim_house4`
  بملف البيت الواحد أدناه، وحُذفت النسخ الأقدم حتى لا يُتجاوز الباب —
  لا تُعد تنفيذ `supabase-village-owner.sql` بعدها. صفحة القرية
  مبسّطة: خريطة وبحث وعدّاد وليل/نهار وشاشة كاملة فوق، و«ابنِ
  بيتي» مفتوح تحتها، وكيف/مناطق/مراحل/فعاليات أقسام مطوية. صاحب البيت وحده يرى أزرار التعديل
  والعلم؛ بيت غيره للعرض والمشاركة/الستوري فقط مع «🔒 هذا بيت @x»
  — بلا خانة كود ولا علم ولا زر ربط. **بيت واحد لكل جهاز/توكن**
  (`supabase-village-one-house.sql`، يُنفَّذ بعد ملف الكود): من وثّق
  بيته بحسابه/جهازه لا يقدر يبني أو يربط بيتًا ثانيًا، والواجهة
  تخفي أدوات الربط عن بيوت الغير و`claim_house4` يرفض خادميًا أي
  توكن يملك بيتًا آخر (وحُذفت `claim_house3` حتى لا يُتجاوز؛ لا
  تُعد تنفيذ ملفي الكود/الملكية بعده). البيت غير المرتبط (كبيوت
  المؤسسين) يربطه أول من يضغط «هذا بيتي» من جهازه بشرط ما عنده
  بيت أصلًا. حد صريح: جهاز/توكن جديد تمامًا (متصفح جديد/مسح
  بيانات) ممكن يربط أولًا بيت مؤسس غير مرتبط بكلمة السر العامة —
  ما في تحقق هوية إنستغرام؛ العلاج تصفير المشرف للتوكن وتدوير
  الكلمة. فقدان التوكن
  (جهاز جديد/مسح بيانات) يعني تعذّر التعديل حتى يصفّر المشرف
  `owner_token_hash` من Supabase فيُعاد الربط. مسجد وساحة وبئر وسوق وبستان نخيل
  وجبال، وبيوت طين بأسماء
  أصحابها في 4 مناطق مؤقتة الأسماء (حيّ الأنصار، بستان النخيل، سوق
  المدينة، بئر أَثَر — تُعاد تسميتها من `village_districts` في app.js).
- **بيوت المؤسسين جاهزة من الإطلاق**: راشد (قطعة 0) + المتابعون الحاليون
  الـ19 (قطع 1–19، `founding=true` وشارة «⭐ من المؤسسين»)، يوزراتهم في
  `village-founders.txt` ومزروعة في `supabase-village.sql` ونفس القائمة
  fallback في الواجهة قبل تنفيذ SQL/دون اتصال.
- **البوابة**: التعليق على مقاطع القرية + كلمة سر القرية من المقطع
  نفسه (أعلاه). الزائر يكتب يوزر إنستغرام في البحث فتطير الخريطة
  لبيته (`#/village/<username>` أو `#/village?u=<username>` رابط
  عميق)؛ إن لم يوجد: «بيتك ما انبنى بعد» مع زر تعليق على مقطع
  القرية ونموذج «ابنِ بيتي» (يوزر + كلمة سر + علم). الكلمة تثبت
  أنه شاف المقطع، لا أنه علّق حرفيًا — بدّلها كل مقطع.
- البيانات: جدول `village_houses` (قراءة عامة RLS، لا كتابة مباشرة)
  ودالة `claim_house4(username, country, token_hash, code)` فقط للبناء/الربط (تحقق regex وكلمة سر، قطعة تالية
  بلا سباق، منطقة بالتناوب). نفّذ `supabase-village.sql` مرة واحدة في
  Supabase SQL Editor؛ قبله تعمل القرية بالبذرة + مطالبات الجهاز.
- **ليل ونهار متزامن مع توقيت الزائر**: الوضع التلقائي (الافتراضي)
  يقرأ ساعة جهاز الزائر — فجر 5–7، نهار 7–17، غروب 17–19، ليل
  19–5 — بتدرّج سلس كل دقيقة (سماء/ضباب/شمس وقمر/نجوم/نوافذ
  وفوانيس ومسجد مضيئة ليلًا) في 3D والبديل 2D، مع مؤشر
  «🌙 ليل القرية — بتوقيتك» وزر تبديل 🕐 تلقائي ← ☀️ نهار ←
  🌙 ليل يُحفظ على الجهاز (`athar-village-daynight`).
- **بيتي في القرية بالملف الشخصي** (`#/profile`): قسم «🏜️ بيتي في
  قرية أَثَر» يعرض بيت الجهاز المرتبط (يوزر/منطقة/علم/شارة مؤسس/
  تاريخ انضمام، زر «روح لبيتي»، مشاركة، تغيير علم للمالك فقط)
  أو دعوة لبناء بيت/ربط بيت مؤسس، مع إحصاءات القرية (المجموع،
  عدد بيوت المنطقة وترتيبها، تقدم المرحلة الجاية) — بنفس بيانات
  القرية المشتركة دون جلب مكرر.
- **10 أراضٍ بريميوم بقلب القرية** (فكرة سيدمحسن 2026-12-14):
  أراضٍ فاضية واسعة (176×112، أكثر من ضعف مساحة النسخة الأولى)
  مرقّمة 1–10 بقوسين موسّعين حول الساحة شرقًا/غربًا قرب مسجد
  أَثَر، بإطار ذهبي ولافتة «⭐ أرض بريميوم N» ومعاينة شبحية لبيت
  أفخم (قبة + برج) مع حديقة وحوش واسع داخل الأرض في 3D والبديل
  2D. بيوت المؤسسين لا تتحرك؛ البيوت الجديدة تُدفع خارج الأراضي
  البريميوم ومنطقتها المركزية. الضغط عليها
  يعرض «قريبًا للبيع، السعر يُعلن لاحقًا» ومزايا صاحبها (بيت أفخم
  + حديقة وحوش واسع + تعديلات خاصة: ألوان، قبة/برج، لافتة ذهبية) ودعوة
  تعليق «بريميوم» بإنستغرام لتسجيل الاهتمام فقط — بلا حجز/بيع
  وهمي، وبلا سعر. الأراضي معرّفة بالواجهة فقط
  (`VILLAGE_PREMIUM_PLOTS` + `PREMIUM_HOUSE_STYLE` في app.js)، ليست
  صفوفًا في `village_houses` ولا تُطالب من نموذج «ابنِ بيتي»؛
  و`housePos` يدفع أي بيت جديد خارج منطقة البريميوم المركزية حتى
  لا ينزل على أرض بريميوم. عند البيع لاحقًا: أضف عمود
  `premium boolean` + `style text` لجدول البيوت وفعّل شكل البيت
  الأفخم لصاحب الأرض — لا SQL مطلوب الآن.
- مراحل نمو بمعالم مقفلة على الخريطة: 100 السوق الكبير، 500 البئر
  الكبير، 1000 سور القرية، 5000 الواحة. فعاليات القرية «قريبًا» بلا
  جوائز وهمية.
- **ملف شخصي مبسّط** (`#/profile`): بطاقة ملخص (صورة/اسم/مستوى +
  شريط XP للجاي/سلسلة/سطر بيت القرية) وصف أزرار رئيسية (بيتي في
  القرية/مهام اليوم/المتصدرون)، وقسم القرية مفتوح، والباقي أقسام
  قابلة للطي مغلقة افتراضيًا: خريطة المستويات، الشارات، أكمل
  رحلتك (مسار/تحقق/تحدي الغد)، حسابي (الاسم الظاهر/دخول/خروج —
  يُفتح تلقائيًا عند طلب الاسم)، الإعدادات (لغة/تذكير تقويم/تثبيت).
  حالة الطي تُحفظ أثناء الجلسة، وكل الوظائف كما هي.
- **صورة وشخصية بالملف الشخصي** (`#/profile`): اضغط الصورة لاختيار
  واحدة من 8 شخصيات مرسومة (راشد/المستكشف/المؤرخ/الخطاط/رحّالة
  الصحراء/عالمة الفلك/أمينة المكتبة/البحّار — SVG مسطح مفصّل بلا
  ملامح، أُعيد تصميمها 2026-12-14: لكل شخصية مشهد وملابس وأداة
  مميزة — كتاب راشد، بوصلة المستكشف، مخطوطة المؤرخ، قلم الخطاط
  ومحبرته، كوفية الرحّالة وجمله، أسطرلاب عالمة الفلك، كتب أمينة
  المكتبة، حبل البحّار — وتُقرأ بوضوح بحجم صغير بالترويسة
  والمتصدرين؛ نفس المعرفات والأسماء، فالاختيارات المحفوظة لا تتأثر)
  أو رفع صورة خاصة (تُقصّ وتُصغّر بالجهاز إلى 256×256 JPEG
  ≤~120KB، حد الرفع 8MB) مع حذف/رجوع لشخصية. تظهر بالملف
  والترويسة وشريط التنقل. الضيف: محفوظة على جهازه؛ المسجل: تُزامن
  إلى `profiles.avatar` بعد تنفيذ `supabase-avatar.sql` مرة واحدة
  (بعد `supabase-display-name.sql`، ولا يُعاد تنفيذ ذاك بعده).
- **الأسئلة لا تتكرر**: كل سؤال تجاوب عليه يُتتبع بمعرف ثابت
  (`quiz:N`/`speed:N`/`guess:N`/`inv:<id>:<stage>`) في الجهاز،
  وللمسجل في جدول `progress` الحالي (`q-<id>`) وتُدمج عند الدخول.
  يطبق على تحدي اليوم (يومه مقفل، وغدًا يختار غير المجاب)،
  الكويز، تخمين الشخصية، تحدي 60 ثانية، معركة الأصدقاء (المضيف
  يختار غير المجابة عنده أولًا)، ومراحل التحقيقات (المجابة تُتخطى).
  عند نفاد الأسئلة بمجموعة لا تُعاد أبدًا: تظهر حالة انتظار
  «🎉 خلّصت كل الأسئلة! أسئلة جديدة قريبًا إن شاء الله»
  (اليومي: المهمة محسوبة والسلسلة بأمان؛ 60 ثانية تنتهي بالنتيجة؛
  المعركة بأسئلة أقل إن بقي أقل من 10، وانتظار إن صفر).

- **بوستر ستوري لكل بيت**: زر «📸 شارك بيتي ستوري» ببطاقة كل بيت
  وبقسم «عندك بيت» وبالملف الشخصي يولّد بوستر 1080×1920 بهوية
  أثر عبر canvas (بيت/قرية، @username كبير، المنطقة، العلم، شارة
  المؤسسين إن وجدت، كود ATHAR2026، رابط ATHAR، «ابنِ بيتك جنبي»)،
  ويشاركه بـWeb Share API إن توفرت وإلا ينزّله PNG. عربي/إنجليزي.

- **أطلس التاريخ** (`#/atlas`، مدينة `#/atlas/<slug>`): خريطة SVG
  بهوية أثر (برشمان/أخضر/ذهبي) بدبابيس مرقمة بمواضع جغرافية
  تقريبية، وبطاقة «مدينة اليوم» تدور يوميًا بين المدن المضافة،
  وقائمة بطاقات. الضغط على دبوس/بطاقة يفتح صفحة المدينة: نبذة
  تاريخية، أهم الأحداث (خط زمني)، علماؤها، إنجازاتها — ولكل قسم
  مصدره (أسماء كتب فقط، بلا أرقام صفحات مخترعة)، عربي/إنجليزي،
  و+5 XP مرة واحدة لكل مدينة (`atlas-<slug>`) مع زر مشاركة/نسخ.
  مدن الإطلاق: **لا شيء** — الأطلس فارغ عمدًا بقرار سيدمحسن
  (2026-12-14: «لا تضيف مدينة الحين بنضيف من بكرة مع اول ريل»)،
  فيعرض الخريطة فارغة + «🗺️ أول مدينة تنضاف بكرة 15 ديسمبر مع
  أول ريل مدينة» وتقدم «اكتشفت 0 من 0 مدينة»، و«مدينة اليوم»
  مخفية ما دام فارغًا. **أول مدينة 15 ديسمبر 2026 مع أول ريل
  مدينة**، وبعدها مدينة جديدة كل يوم + ريل عنها.
  لإضافة مدينة: انسخ قالب المثال المعلّق في `atlas.js`
  (slug/icon/lat/lon + ar/en كاملين بالمصادر الأربعة) واملأه
  وألصقه داخل `ATLAS_CITIES` — تظهر تلقائيًا على الخريطة والقائمة وتدوير
  مدينة اليوم، بلا أي تعديل آخر. الأطلس بالتنقل السفلي (8 عناصر
  بخط أصغر) وببلاطة بالرئيسية.

## فكرة مستقبلية — عجائب المخلوقات (سيدمحسن، 2026-12-14)
إضافة كتاب «عجائب المخلوقات وغرائب الموجودات» للقزويني لأثر مستقبلًا بفكرة جنونية: ريلز + فقرة أسئلة + لعبة تفاعلية. أفكار إضافية تأتي من سيدمحسن لاحقًا. لا تُنفَّذ حتى يطلب.
اعتمد سيدمحسن الأفكار كلها عدا التحقيق: لعبة «صدق ولا خرافة؟»، خريطة العجائب بالأطلس، مخلوق الأسبوع (ريل)، بطاقات قابلة للجمع (منتج Ko-fi لاحقًا). التنفيذ مستقبلًا بطلب منه.

## بوسترات ستوري فخمة (2026-12-14)
قالب موحّد `drawLuxuryPoster` ‏1080×1920 (ليل أخضر/ذهبي، زخرفة إسلامية، مشهد مقوّس: قبة ومئذنة ونخل وكثبان ونجوم وفوانيس، لوحة ذهبية) لكل الفعاليات: بيت القرية، إكمال تحقيق، مهام اليوم/الصندوق، فتح مستوى، نتائج الألعاب (اختبار/ترتيب/تخمين/60 ثانية/معركة)، مدينة الأطلس، فائدة اليوم، وترتيب المتصدرين من الملف الشخصي. الزر «📸 انشرها ستوري إنستغرام» يستخدم Web Share API بالملف أولًا (قائمة المشاركة ← إنستغرام ← قصتك)؛ لا توجد طريقة ويب للنشر المباشر داخل ستوري إنستغرام، فالبديل تنزيل PNG + تلميح لاختياره من كاميرا الستوري. إلغاء قائمة المشاركة لا ينزّل شيئًا.

- معركة الأصدقاء (واجهة 2026-12-14): لوبي ببطاقات فريق النور/الأثر وأفاتار/أحرف اللاعبين ورمز غرفة ببلاطات، عدّاد انطلاق 3-2-1 متزامن بالبث قبل أول سؤال، شاشة سؤال بشريط وقت ونقاط تقدم وخيارات بحروف وكشف إجابة متحرك، لوحة نتيجة حيّة بشريط تقدّم بين الفريقين، وشاشة نصر بكأس وكونفيتي وترتيب بميداليات وزر بوستر ستوري. منطق الغرف/النقاط/Realtime كما هو.

## Games arena upgrade (2026-12-14)
Quiz, ordering, guess-the-figure, 60-second challenge and the daily challenge now share the battle arena identity: night-teal/gold hero, progress dots + bar, score/streak-flame chips, lettered options with animated ✓/✕ reveal, ordering timeline with per-slot marks, locked clue cards, speed timer/delta chips (+3s/−2s), and confetti results screens keeping the luxury story-poster buttons. Logic, questions, no-repeat tracking and XP are unchanged; friend battle untouched. Library paid badge now uses each book's `price` field ($5 singles, $12 three-book bundle).

## Detail-route scroll fix (2026-12-14)
Tapping «تفاصيل الكتاب» rendered the book detail at the top of the library
while the page stayed scrolled down, so it looked frozen. `applyRoute` now
smooth-scrolls to the opened detail (`#bookDetail`, with `scroll-margin-top`
clearing the sticky header) and to the top on other detail routes
(`#/atlas/<slug>`, `#/reel/<slug>`, `#/investigations/<id>`) as well as page
changes; `prefers-reduced-motion` gets an instant jump (JS `behavior:"instant"`
plus `html{scroll-behavior:auto}` under the media query).

## Homepage below hero simplified (2026-12-14)
His verdict: hero good, below too much. Stats row merged into the five
section tiles (counts inside tiles; 3 small + village/atlas wide on
mobile, one row on desktop). Missions card compacted: greeting+Rashed
line merged into the head, slim level line + thin bar (full level map
stays on profile), 2×2 mission chips, chest as a slim row. Streak +
week goal + tomorrow teaser + reminder collapsed into one accordion
(«🔥 سلسلتك · 🌙 غدًا · ⏰ التذكير»). Benefit card shortened (meaning
behind a tap), wird is a collapsed accordion (mission tap opens it),
duplicate daily heading and duplicate tomorrow box inside the daily
card removed. All features/XP/logic unchanged.

Village/atlas wide home tiles fixed (2026-12-14): same column layout as
the top three tiles (icon, one-line title, subtitle), house-count pill
inside the village tile below the text (no overlap), equal heights.

## راشد — مساعد أَثَر (Rashed — Athar Assistant) (2026-12-14)
محادثة منبثقة (بلاطة عريضة فقط، لا بالتنقل العلوي ولا السفلي — يبقى 8 عناصر
بالرئيسية + زر دائري عائم بصورة راشد أسفل اليمين بكل الصفحات فوق
التنقل السفلي يفتح ويغلق لوحة محادثة بنفس الزر — ورقة سفلية ~75dvh
بالجوال وبطاقة أسفل اليمين بالشاشات الواسعة، مع زر إغلاق ✕ وEscape؛
رابط `#/assistant` المباشر يفتح اللوحة فوق الرئيسية، وصفحة المساعد
الكاملة باقية كاحتياط بنفس منطق المحادثة المشترك)، عربي/إنجليزي، أفاتار راشد، 4 أسئلة مقترحة، مؤشر كتابة
«راشد يبحث في المصادر…»، حد 500 حرف، وتنبيه أن المساعد للتعليم العام
وليس بديلًا عن أهل العلم. المتصفح لا يرى مفتاح Gemini أبدًا: ينادي
Supabase Edge Function باسم `athar-assistant`
(`supabase/functions/athar-assistant/index.ts`) وهي تقرأ
`GEMINI_API_KEY` من أسرار Supabase. البرومبت صارم: أمور دينية فقط
(يرفض غيرها بلطف)، مصادر سنية موثوقة فقط مع ذكر المصدر كل إجابة،
الحكم على الحديث بمنهجية الدرر السنية (dorar.net): درجة الحديث
صحيح/حسن/ضعيف مع اسم من حكم بها (الألباني وغيره)، ولا يُقدَّم
الضعيف أو غير المتحقق منه كصحيح أبدًا، وعند عدم التحقق يقول
«لا أتحقق» ويوجّه للدرر السنية؛ والفتاوى من العلماء المعتبرين
ومواقعهم (ابن باز، ابن عثيمين، الألباني، الفوزان، اللجنة الدائمة،
إسلام ويب، الإسلام سؤال وجواب) مع نسبة كل قول لصاحبه وبلا روابط/
أرقام فتاوى مخترعة،
لا أرقام أحاديث/صفحات مخترعة (اسم الكتاب فقط عند الشك)، لا فتوى
شخصية بالمسائل الحساسة/الخلافية (عموميات وأقوال علماء منسوبة
فقط، وتوجيه لأهل العلم للحالة الخاصة)، وإجابة بالإنجليزية إن كانت لغة الموقع إنجليزية أو كان
السؤال بالإنجليزية (العميل يرسل `lang` والدالة تكشف السؤال الإنجليزي)
وبالعربية فيما عدا ذلك، والترحيب باختصار في أول إجابة فقط ثم يبدأ مباشرة بالإجابة
دون تحية مكررة. يعرف مصادرنا وقنواتنا ويذكرها بطبيعية عند الصلة
فقط (لا إعلان بكل إجابة، ولا روابط/أسعار مخترعة): @nooralawwaleen
إنستغرام/تيك توك/يوتيوب، موقع ATHAR مع كود قرية أَثَر ATHAR2026،
ومتجر Ko-fi (كتب سلمان/بلال/صهيب 5$، حزمة نور 3$، مكتبة نور 9$،
حزمة الكتب الثلاثة 12$، مخطط رمضان 5$). حد معدّل أساسي بالدالة: 8/دقيقة و40/ساعة لكل IP وجلسة
(ذاكرة مؤقتة لكل isolate — حماية كافية لحصة Gemini المجانية).
النموذج الافتراضي `gemini-3.5-flash-lite` (مجاني) وقابل للتغيير
بسرّ `GEMINI_MODEL`. ما دام المفتاح/الدالة غير موجودين، الصفحة
تعرض «🛠️ المساعد قيد التجهيز» بدل أي خطأ خام.

**بحث حي في المواقع الموثوقة (2026-12-16):** قبل أي إجابة دينية
تبحث الدالة فعليًا في قائمة سماح فقط: الدرر السنية dorar.net،
الإسلام سؤال وجواب islamqa.info، إسلام ويب islamweb.net، موقع
ابن باز binbaz.org.sa، موقع ابن عثيمين binothaimeen.net، الإفتاء
alifta.gov.sa، موقع الفوزان alfawzan.af.org.sa — تجلب صفحات
النتائج، وتقتطف النصوص ذات الصلة مرقّمة [1] [2]، ولا يجيب
النموذج إلا منها مع استشهاد [n] بعد كل معلومة، والخادم نفسه
يضيف قائمة المصادر (العنوان + الرابط الحقيقي المجلوب) فلا
روابط مخترعة. إن لم يُجلب مصدر ذو صلة، أو خلت الإجابة من
استشهاد صحيح، أو رفضها المدقق الثاني (الذي يرى المقتطفات
نفسها)، يفشل مغلقًا بـ«لا أتحقق… اسأل عالمًا موثوقًا» دون
تخمين. الترحيب وأسئلة الموقع/القناة لا تحتاج بحثًا، وأي صياغة
حكم/حديث تفرض مسار البحث. اختياري: سرّ `DORAR_API_TOKEN`
(يُطلب من dorar.net) يفعّل واجهة الدرر الرسمية بدل صفحات
البحث العامة. حدود صريحة: بعض المواقع قد تحجب الجلب الآلي أو
تغيّر صفحات بحثها، عندها تقل المصادر وقد يجيب «لا أتحقق» أكثر
— هذا مقصود (لا إجابة بلا مصدر). النشر: استبدال
`supabase/functions/athar-assistant/index.ts` في GitHub وإعادة
نشر الدالة في Supabase بنفس المحتوى، ثم اختبار حي بأسئلة:
حديث للتحقق من درجته، مسألة فقهية، وسؤال بلا مصدر متوقع.

### تفعيل المساعد (مرة واحدة، بعد الحصول على مفتاح Gemini المجاني)
1. أنشئ مفتاحًا مجانيًا من Google AI Studio:
   https://aistudio.google.com/apikey (بدون بطاقة).
2. من لوحة Supabase (مشروع athar-noor):
   - **Edge Functions ← Deploy a new function**، الاسم بالضبط
     `athar-assistant`، والصق محتوى
     `supabase/functions/athar-assistant/index.ts` ثم Deploy.
     (أو بالـCLI: `supabase functions deploy athar-assistant`)
   - **Edge Functions ← Secrets** (أو Project Settings ← Edge
     Functions): أضف سرًّا اسمه `GEMINI_API_KEY` وقيمته المفتاح.
     (أو: `supabase secrets set GEMINI_API_KEY=...`)
   - اختياري: سرّ `GEMINI_MODEL` لو تغيّر اسم النموذج المجاني.
3. افتح https://athar-phi-lake.vercel.app/#/assistant واسأل سؤالًا
   دينيًا للتأكد، وسؤالًا غير ديني للتأكد من الرفض اللطيف.
لا تضع المفتاح في `config.js` أو أي ملف بالمتصفح أبدًا — مكانه
الوحيد أسرار Supabase. ملاحظة خصوصية: خطة Gemini المجانية قد
تستخدم الأسئلة لتحسين منتجات Google (خارج أوروبا/بريطانيا/سويسرا).

### محادثات راشد المحفوظة (2026-12-14)
زر ☰ «محادثاتي» وزر ＋ «محادثة جديدة» برأس المنبثقة (وبطاقة الصفحة
الاحتياطية): درج قائمة محادثات بعنوان أول سؤال وتاريخ وعدد الرسائل،
فتح أي محادثة، وحذفها 🗑 بعد تأكيد. الحفظ تلقائي بعد كل تبادل ناجح:
المسجّل تُحفظ محادثاته في جدول `public.assistant_chats`
(`supabase-assistant-chats.sql` — يُشغَّل مرة واحدة في SQL Editor،
RLS: كل حساب يرى/يعدّل/يحذف صفوفه فقط، والضيف لا وصول له للجدول)
فتظهر على كل أجهزته؛ والضيف تُحفظ محادثاته في localStorage على جهازه
فقط (حتى 30 محادثة)، وعند تسجيل الدخول تُنقل محادثات الضيف إلى حسابه
مرة واحدة ثم تُمسح من الجهاز. لو لم يُشغَّل SQL بعد، يرجع الحفظ
لـlocalStorage بدل أن ينكسر الشات. آخر 100 رسالة بكل محادثة.

## أفكار مستقبلية مؤجلة (سيدمحسن 2026-12-15)
- رحلة الهجرة على الخريطة: تُطبق مع فيديو، تذكير مجدول 2026-12-22.
- تحدي عائلي أسبوعي: رابط دعوة عائلي، نفس الأسئلة، لوحة نقاط عائلية، شارة فائز الأسبوع. مؤجل، لا تنفيذ الحين.


## أذكار الصباح والمساء + إعادة الهيكلة (2026-12-15)
- `#/adhkar` (و`#/adhkar/morning|evening`): أذكار موثقة من حصن المسلم
  (16 صباحًا و16 مساءً، مصدر لكل ذكر باسم الكتاب)، عدّاد ضغط لكل ذكر،
  شريط تقدم، إعادة عدّ، و+5 XP عند إكمال الصباح و+5 عند إكمال المساء
  مرة واحدة باليوم لكل منهما (مفاتيح `adhkar-morning-YYYY-MM-DD`).
  العدّات تنحفظ بالجهاز وتتصفر بيوم جديد. التبويب المقترح تلقائيًا حسب
  الوقت (صباح 3–15، مساء غير ذلك) مع شارة «وقتها الآن». إنجليزي: معنى
  مترجم تحت النص العربي. مداخل: بلاطة مضغوطة بالرئيسية (تتغير صباح/مساء
  مع التقدم)، قسم عبادة، ورابط بمنطقة الورد وبالمكتبة.
- إعادة هيكلة ضد الزحمة: الرئيسية لليوم فقط (مهام/فائدة/ورد/تحدي +
  أذكار)، وثلاثة أقسام `#/learn` تعلّم (تحقيقات/مكتبة/أطلس/مسار/تحقق/
  اسأل راشد)، `#/play` العب (ألعاب/قرية/متصدرون/60 ثانية/معركة)،
  `#/worship` عبادة (أذكار/ورد/فائدة/اسأل راشد). القائمة السفلية 5 فقط:
  الرئيسية، تعلّم، العب، القرية، ملفي — والصفحات الفرعية تضيء قسمها.
  الشريط العلوي (سطح المكتب): الرئيسية/تعلّم/العب/عبادة/القرية/
  المتصدرون/ملفي. كل الروابط القديمة تعمل كما هي.

## بوسترات لكل نشاط + فائدة اليوم أولًا (2026-12-15)
- إصلاح تداخل رابط البوستر مع نص الدعوة: التذييل يُحسب من الأسفل (اسم المستخدم 1858، الرابط فوقه 54، الكود فوقه 56، الدعوة فوقهما 68) فلا تداخل في أي نوع.
- مشهد مختلف لكل نشاط داخل القوس: فائدة اليوم كتاب مفتوح ونبتة، القرية البيت، التحقيق مخطوطة وعدسة، اختبار هدف وسهم، ترتيب خط زمني، تخمين علامة استفهام وبطاقات أدلة، 60 ثانية ساعة، معركة درعان وسيفان، مستوى سلّم ونجمة، مهام صندوق كنز، أطلس خريطة ودبابيس، متصدرون كأس ومنصة، أذكار شمس وهلال ومسبحة وكتاب (مع زر ستوري عند إكمال الأذكار).
- الرئيسية: قسم فائدة اليوم أول قسم تحت الهيرو مباشرة، قبل بلاطات الأقسام.

## تحدي اليوم في الأعلى (2026-12-15)
- الرئيسية: تحدي اليوم أول قسم تحت الهيرو، فوق فائدة اليوم مباشرة.
- بعد الإجابة تظهر النتيجة والتغذية الراجعة 3 ثوانٍ، ثم ينطوي التحدي إلى سطر إنجاز صغير لبقية اليوم (سؤال جديد غدًا) توفيرًا للمساحة. حالة الانتظار عند نفاد الأسئلة تنطوي بنفس السطر.

## بوسترات أغنى (2026-12-15)
- طبقات خلفية: تدرجات ليلية + حزم ضوء قطرية + قوس شبحي كبير + غبار ذهبي + صورة مدينة سفلية + فينييت، وإطار ثلاثي بزخارف زوايا ومسامير معيّنة.
- عنوان متدرج ذهبي، حبة زخرفية للعنوان الفرعي والرابط، لوحة ذهبية بلمعة وشطف، شريحة XP ذهبية، ميدالية بأشعة وحلقات، وقوس بتوهج وظل وسماء ملوّنة حسب النشاط مع خط أفق وغيوم وطيور وظلال.
- تفاصيل إضافية لكل مشهد من الـ13 (أوراق متطايرة، شمعة وحبر وختم، كونفيتي، أعلام، برق، رايات، غيوم، جواهر، سفينة وموج، غار، مساجد جانبية، طريق وأزهار وسياج للقرية) — بدون راشد في البوسترات.

## Production style adopted 2026-12-15
User approved cinematic 3D production style (ليالي قرية أَثَر ep1 v2) as standard for ATHAR clips. Village visual: mud historical houses, no modern touches, additions over time via events.

## Mud historical village (2026-12-15)
User approved the mud demo («رهيب طبقها ع القرية ف الموقع»): village3d.js now renders mud-brick houses with real house shapes (domes on drums or flat parapet roofs + upper rooms, arched wooden doors, arched glowing windows front/sides, palm-beam ends, stone plinths, courtyard mud walls), dirt paths/packed-earth square, mud mosque with square minaret, stone well with bucket, ground details (gardens/hedges/flowers/round trees), subtle clouds, adaptive quality tiers (pixel-ratio cap 1.75, auto drop under 42fps). No modern touches (lamps/fountain/stalls removed; additions via events). All features preserved: real houses, always-visible names, flags, search fly-to, claim code, ownership, premium plots, day/night by visitor time, fullscreen, districts, milestones.

## Village tour controls (2026-12-15)
Compact panel inside the village map (works fullscreen): 🎬 شغّل الجولة cinematic 46s camera tour (drag/wheel/zoom/search stops it; 2D fallback pans), plus نهار/غروب/ليل/تلقائي buttons (sunset = fixed 18:00 palette), persisted, ar/en. Cache `athar-v2026-12-15-village-tour-controls`.

## Square grid village (2026-12-15)
Districts reorganized from circular spiral to square grid neighbourhoods: tidy rows/columns (150x140 cells, square rings per quadrant district, straight dirt streets + cross avenues, square plaza/ground/wall, premium plots in two straight columns x=840/1560). Houses keep identity/name/flag/district/plot; reserved centre/premium/milestone cells are skipped in sequence. Verified in simulation: plots 0-2000, zero collisions, zero reserved-cell hits, min spacing 140.

## Village spacing + premium + fullscreen layout (2026-12-15)
- House grid widened 150x140 -> 215x200 map units (min house distance 200, simulated 0 collisions / 0 premium overlaps up to plot 2000); wider dirt streets, square districts kept.
- Premium plots 260x200 in two columns x=800/1600, rows 235 apart; premium ghost house footprint 2.76x2.38 = 2x normal house area (2D ghost 98x76 vs normal ~69x54).
- Fullscreen mobile: search own top row, counter/phase and zoom controls below it, safe-area insets, sheet above tour panel — no overlap.

## Village guide (2026-12-15)
🧭 دليل القرية button in the village map controls column (works
fullscreen, compact menu beside the controls, no overlap with
counter/phase/search/tour panel on mobile): fly-to مسجد أَثَر,
بيت راشد, البئر (658,1320 — 2D well aligned to the 3D spot),
الساحة, الأراضي البريميوم, and the four square districts with
house counts. Each opens its label sheet (mosque/Rashed reuse
their existing sheets); ar/en, Escape/outside-click closes,
guide sheet re-renders on language switch. Cache
`athar-v2026-12-15-village-guide`.

## Mosque prayer & daily adhkar (2026-12-15)
Athar Mosque sheet: Dubai prayer times calculated locally (UAE method Fajr/Isha 18.2°, Asr standard, offsets sunrise -3 / dhuhr-asr-maghrib +3, Dubai coords, UTC+4; may differ ~1 min from official), 5 prayers + sunrise, next-prayer countdown, iqama state for 20 min after adhan, sourced adhkar/dua per weekday with counters (Friday: Al-Kahf, salawat, hour of answered dua), day-special story poster (distinct Friday scene). Cache athar-v2026-12-15-mosque-prayer-adhkar.


## Simpler mosque/village sheets (2026-12-15)
Village sheets are compact bottom sheets (max ~55dvh) with a big sticky 48px close button, swipe-down / tap-map-outside / Escape to close. Mosque sheet: next-prayer status + one compact 6-column prayer row, adhkar collapsed in a details section (open state kept), compact story button. Cache `athar-v2026-12-15-simpler-mosque-sheet`.

## Better atlas map (2026-12-15)
Atlas map redrawn as a parchment historical map (lon -13..73, lat 11..47, 1000x620): recognizable stylized coastlines for Andalusia/Iberia, Maghreb/North Africa, Egypt, Levant, Anatolia, Arabia (Red Sea + Arabian Gulf), Persia and Central Asia/Transoxiana, with Mediterranean/Atlantic/Red Sea/Arabian Sea/Arabian Gulf/Black Sea/Caspian labels in correct places (ar/en), region labels, compass rose, dashed caravan/Silk routes, Nile/Tigris/Euphrates/Indus/Oxus rivers, subtle mountains and palms, islands (Sicily/Sardinia/Corsica/Cyprus/Crete/Balearic/Socotra). City pins are teardrop markers with name plaques; city-of-day pin is larger with double pulse; pin scale shrinks as city count grows. Atlas data/routes/XP unchanged. Cache `athar-v2026-12-15-better-atlas-map`.

## First Hundred badge + house word (2026-12-15)
شارة «من الأوائل» for the first 100 houses by plot order (plots
0-99, Rashed + founders included; founders keep ⭐ من المؤسسين).
Gold badge in house sheet, owned-house section, profile village
card and village story poster. Claim card shows honest remaining
spots (100 - (maxPlot+1)); at 100 the line says the badge is
complete/closed. Plot-based, so never lost/reassigned; no DB
change. كلمة اليوم inside your own house sheet only (owner device):
daily benefit + source + action behind your door, lantern 🏮 lit
when today's benefit is applied (same `benefit-<day>` awarded key,
+5 XP once, shared with homepage benefit), ar/en, compact.
Cache `athar-v2026-12-15-first100-house-word`.

## Luxury daily word poster (2026-12-15)
كلمة اليوم story poster (1080x1920, no Rashed): grand hanging
lantern with flame over an open book, mosque with teal dome,
minarets and glowing windows behind, palms/sparkles, then a
parchment gold card with the FULL daily word (auto-sized 1-4
lines), its source, and «طبّق اليوم» action (1-3 lines) in fixed
slots — no overlap with CTA/@nooralawwaleen footer. Button
always shown on the homepage benefit card and inside your own
house's كلمة اليوم (share before or after applying; no XP claim
on the poster). Preview: poster-previews/poster-daily-word.png.
Cache `athar-v2026-12-15-luxury-daily-word-poster`.

## Remove link from posters (2026-12-15)
Saidmuhsin: a long website link on a story image is useless —
removed from ALL story posters (14 call sites + footer drawing).
@nooralawwaleen stays (leads to the bio link) and the village
secret code ATHAR2026 stays on the village house poster. Footer
rebalanced to fixed slots: CTA 1712, code/ornamental divider
1800, @nooralawwaleen 1858 — no gap, no overlap. Daily word
preview re-rendered: poster-previews/poster-daily-word.png.
Cache `athar-v2026-12-15-remove-link-from-posters`.

## Lantern link preview (2026-12-15)
Link preview has no Rashed: og.jpg regenerated 1200x630 with the
golden lantern-star emblem on cream, أَثَر | ATHAR, sourced Sahaba
stories, no music. og/twitter descriptions carry no «راشد يرويها»;
og:image and twitter:image use ?v=lantern2 to bust cached previews.
Cache `athar-v2026-12-15-lantern-link-preview`.

## ضيف القرية (2026-12-15)
فعالية أسبوعية داخل ورقة مسجد أَثَر: صحابي يزور القرية كل أسبوع (يتبدل الاثنين بتوقيت دبي)، بطاقة قصة موثقة بالمصدر (اسم الكتاب) + سؤال واحد بثلاثة خيارات، +10 XP مرة واحدة في الأسبوع عبر `award("guest-<monday>",10)`، عربي/إنجليزي، ورقة مدمجة سهلة الإغلاق. التناوب: سلمان (أسبوع 2026-12-14) ← بلال ← صهيب ← أبو بكر ثم يعيد. إضافة ضيف = عنصر جديد في `VILLAGE_GUESTS` في app.js.

## House customization + paid tiers (2026-12-15)
Owner approved demo, then «ضيف كوفي وزيينا». Free edits (wall/door colour, dome/flat roof, palm/olive/none) are owner-token only via `set_house_style` RPC (whitelisted values). Paid tiers $1 grand / $2 grander / $3 royal / $5 legendary render in 3D+2D (gold dome/sign, tower+garden+fountain, mini-palace+star+carpet, two towers/domes+golden gate+glowing name). Payment buttons: Ko-fi https://ko-fi.com/nooralawwaleen (buyer writes username+tier in payment message); Ziina button is «قريبًا» disabled — no Ziina link was known, none invented; set `HOUSE_ZIINA_URL` in app.js when owner provides it. Paid tier activates ONLY manually in admin.html («فعّل بعد الدفع» → `admin_set_house_tier`, owner-gated) after confirmed payment — no webhook/auto-unlock claimed. Requires running `supabase-village-house-style.sql` once in Supabase (adds style_tier/house_style columns + RPCs; recreates admin house list with style_tier). Cache `athar-v2026-12-15-house-customize`.

## Live village + push (2026-12-16, local, pending publish)
- Village presence: Supabase Realtime channel `athar-village-live`, badge + walking name chips; no DB table.
- Web Push: button in reminder block, `push_subscriptions` (supabase-push.sql), SW push/click handlers,
  Edge Function `push-daily` (secrets VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY/PUSH_CRON_SECRET, Verify JWT OFF,
  daily scheduler calls it with x-push-secret). iOS requires home-screen install.

## Compact house sheet + luxury icons (2026-12-16, local, pending publish)
- House sheet: compact card capped at 540px (640px landscape), one header
  line (title + @username), one meta line (district · country · joined),
  at most one honour pill (founding/first-100 combined; level-soon and
  district/country badges removed), small daily-word block with source
  inline, icon-only share row (WhatsApp/copy/story, aria-labels kept),
  owner customisation collapsed into a details accordion.
- Live presence: count only — no names sent in the presence payload,
  shown in the pill, or labelled on walkers (anonymous gold figures).
  House-count + online are compact teal/gold pills in one row
  (.village-pills), pulsing live dot.
- Icons: new shared `icons.js` swaps ordinary emoji for gold/teal SVG
  line icons at render time across the whole site incl. admin.html
  (106 emoji mapped to 88 icons; unmapped fall back to a gold sparkle).
  Country flags stay as flags. Placeholders/options are stripped of
  emoji (cannot hold SVG). Story-poster medallion draws the SVG icon on
  canvas via ATHAR_ICONS.draw and poster text is emoji-stripped (flag
  kept). 3D village signs no longer carry emoji prefixes. Shared
  WhatsApp/copy text still contains its emoji (outside the site UI).
- Cache `athar-v2026-12-16-compact-icons`; icons.js added to SW shell.

## Luxurious redesign (2026-12-16, local, pending publish)
- Approved demo applied to the real site with identical content/order/DOM: saturated emerald + antique gold, Amiri headings, gold inner-frame cards, subtle eight-point star pattern, emerald header/bottom-nav with gold active pill, gold primary buttons, gold medallion home-tile icons (prepared SVG icons in icons.js unchanged).
- Implemented as a final override layer in styles.css so village/games/assistant/compact layout behaviour is untouched; theme-color updated to deep emerald in index/admin/privacy.
- Cache `athar-v2026-12-16-luxury-redesign`. Publish together with the pending compact-icons set (app.js, icons.js, index.html, admin.html, styles.css, sw.js, village3d.js, README.md) plus privacy.html.

## Assistant removed from site (2026-12-16, local, pending publish)
- Owner order «احذف المساعد من الموقع خلاص»: Rashed assistant UI removed
  from the public site — floating button, popup panel, `#/assistant`
  route/page, and both «اسأل راشد» hub tiles (Learn + Worship), plus its
  JS block, i18n strings and CSS. Old `#/assistant` links fall back to home.
- Data/functions untouched: `assistant_chats` table/SQL, Edge Function
  `athar-assistant`, admin chat counts/titles, and rashed.jpg file all stay;
  rashed.jpg only dropped from the SW shell. Cache
  `athar-v2026-12-16-no-assistant`. Publish: index.html, app.js,
  styles.css, sw.js, README.md (with the pending redesign set).

## Luxurious profile characters (2026-12-16, local, pending publish)
- Owner: «باقي تحسن شخصيات الملف الشخصي». The 7 faceless profile
  characters redrawn as emerald/antique-gold medallion portraits:
  gradient scene, eight-point stars, double-gold arched mihrab frame,
  embroidered collar trim, gold prop medallion (compass, scroll,
  qalam, lantern, astrolabe, gilt books, rope coil), outer double
  gold ring. Bold shapes still read at 26-36px header/leaderboard.
- IDs unchanged: explorer/historian/calligrapher/traveller/
  astronomer/librarian/sailor; legacy saved `rashed` still maps to
  explorer (2026-12-15 Rashed-removal law kept; no assistant return).
- Picker compacted: smaller medallions (56px, 50px on phones),
  tighter grid/padding, gold check badge on the selected character,
  double gold ring on profile/header/bottom-nav/leaderboard avatars.
- Cache `athar-v2026-12-16-luxury-avatars`. Publish: app.js,
  styles.css, sw.js, README.md.

## Profile gender + gendered characters (2026-12-16, local, pending publish)
- Owner: «ضيف ذكر او انثى للملف الشخصي ف الموقع وخلي الشخصيات بناء
  على الجنس». Profile card now has an always-visible compact
  ذكر/أنثى segmented selector (optional, visible only to the owner);
  the character picker shows only that gender's set.
- Balanced luxurious faceless sets, 7 + 7, same emerald/gold
  medallion art: male explorer/historian/calligrapher/traveller/
  astronomer-m/librarian-m/sailor; female explorer-f/historian-f/
  calligrapher-f/traveller-f/astronomer/librarian/sailor-f. Legacy
  IDs keep their character and gender (astronomer + librarian stay
  female); female counterparts wear a gold-trimmed hijab, male
  astronomer/librarian get cap + beard. Arabic names are gendered
  (المستكشفة، المؤرخة، الخطاطة، عالمة الفلك، أمينة المكتبة، البحّارة).
- Existing users: gender is inferred from a chosen character until
  they pick explicitly; a photo-only user is asked to choose before
  the character grid shows (upload still works). Switching gender
  swaps a mismatched character for that set's first character and
  keeps an uploaded photo. Picking a character also sets the gender.
- Storage: guest = localStorage `state.gender`; signed-in syncs to
  `public.profiles.gender` when the column exists, else falls back
  to auth `user_metadata.gender` (read back on sign-in, local choice
  pushed up when the account has none). Profile load falls back
  gracefully: display_name+avatar+gender → +avatar → display_name.
  Gender is never exposed on the leaderboard or to other users.
- New `supabase-profile-gender.sql` (run once after avatar +
  leaderboard-avatar SQL): adds `profiles.gender` with a
  male/female check, own-row column grants, and refreshes
  `get_leaderboard()` to validate all 14 character IDs.
  `supabase-leaderboard-avatar.sql` regex updated to match.
- Cache `athar-v2026-12-16-profile-gender`. Publish: app.js,
  styles.css, sw.js, README.md, supabase-profile-gender.sql,
  supabase-leaderboard-avatar.sql; then run
  supabase-profile-gender.sql once in Supabase SQL Editor.

## Luxurious organized admin (2026-12-16, local, pending publish)
- Owner: «سوي صفحة الادمن احسن وارتب». admin.html reorganized into
  compact sticky tabs (نظرة عامة / المسجلون / القرية / النشاط /
  النظام), one panel at a time, lazy-loading village/top-10/system
  on first open; refresh re-fetches already-opened tool tabs.
- Same functions and owner data: stats, registered users + search +
  CSV export, village code/houses/tier activation/unbind/delete,
  usage events, top-10 XP, system status, owner login/logout.
- Assistant stats removed from the admin UI (محادثات راشد card,
  أكثر أسئلة راشد section, assistant status row) following the
  assistant's removal from the site; `assistant_chats` data, its SQL
  and the Edge Function stay untouched. `get_admin_counts()` is
  still read for the village house count only.
- Luxurious emerald/gold: emerald header panel + sticky tab bar with
  gold active pill, ivory cards with gold inner frame, medallion
  stat icons, Amiri headings/numbers, wrapped house action rows,
  styled tier select, focus-visible rings, reduced-motion respect.
- Cache `athar-v2026-12-16-admin-luxury`. Publish: admin.html,
  admin.js, sw.js, README.md. No SQL change.


## Understandable admin Activity tab (2026-12-16, local, pending publish)
- Owner: «صفحة النشاط ما افهم منها شي خليه بشكل مفهوم». Activity tab
  rewritten in plain Arabic: «ماذا فعل الزوار؟» summary cards
  (نشاط اليوم / هذا الأسبوع / كل النشاط / الأكثر هذا الأسبوع),
  grouped section cards (التعلم والعبادة، الألعاب والتحديات، قرية
  أَثَر، التسجيل والمشاركة، أخرى) with today/week counts, share of
  week and bars, and top-15 actions chart with Arabic labels for
  every tracked event and clearly labelled اليوم/الأسبوع/الكل numbers.
- «آخر ما حدث» recent feed (newest first, relative + Dubai time,
  readable meta chips, no personal data) via new owner-gated RPC
  `get_athar_recent_events()` in `supabase-admin-activity.sql`
  (run once after events + admin-users SQL; UI shows the hint until
  then). Top-10 XP renamed «أكثر اللاعبين نقاطًا» with point bars.
- Cache `athar-v2026-12-16-admin-activity`. Publish: admin.html,
  admin.js, sw.js, README.md, supabase-admin-activity.sql; then run
  supabase-admin-activity.sql once in Supabase SQL Editor.

## Admin online now with names (2026-12-16, local, pending publish)
- Owner: «في صفحة الادمن تقدر توريني من الاونلاين؟» + names too,
  owner only, no emails. Overview gains الأونلاين الآن + في القرية
  الآن cards; Activity gains «من الأونلاين الآن؟» named list
  (display name and/or @username, current page chip, في القرية chip,
  last-heartbeat age, identical tabs grouped ×N, unnamed guests as
  زائر بدون اسم / مسجل بدون اسم عرض), refreshed every 15s.
- Village count: existing public `athar-village-live` presence
  channel, still anonymous timestamp-only payload; admin subscribes
  without tracking so the owner is not counted.
- Site names are NEVER put on a public channel. Each visible tab
  heartbeats every 30s (and on page/name/auth change) into
  `online_sessions` via `athar_online_heartbeat()`; the table has
  RLS with no direct policies and each tab row is guarded by a
  random secret (SHA-256 hash stored). Only the two owner accounts
  can read via `get_athar_online_now()` (fresh = heartbeat within
  90s, limit 200, stale rows cleaned after 10 minutes, new-session
  flood cap 1000 fresh). No emails or user ids stored/returned.
  Name source: chosen display name, else battle name; username from
  the bound village house on that device. Hidden tabs drop off
  after 90s. Counts are tabs/devices, not unique people, and the
  village presence count vs heartbeat «في القرية» chips can differ
  briefly (immediate presence vs 90s heartbeat window). A determined
  anon caller could still submit fake heartbeat names (same as any
  public presence), bounded by the flood cap; treat names as
  self-reported.
- New `supabase-admin-online.sql` — run it once in Supabase SQL
  Editor (ideally before/with publishing; until then the site
  heartbeat backs off silently and admin shows the activation hint).
- Cache `athar-v2026-12-16-admin-online`. Publish: app.js,
  admin.html, admin.js, sw.js, README.md, supabase-admin-online.sql;
  then run supabase-admin-online.sql once.
- Contrast fix (2026-12-16): house-sheet daily word in its lit state
  had cream text on the light-gold lit background (invisible); lit
  text is now dark ink/emerald with dark-gold source. Same audit fixed
  hero eyebrow (olive on emerald), battle/arena question medallions
  and team-1 avatar (cream on light gold), Noor book cover gradient.
  Cache `athar-v2026-12-16-contrast-fix`. Publish: styles.css, sw.js,
  README.md. No SQL.

## House binding reconcile + بيت النور transfer (2026-12-16, local, pending publish)
- Owner: «شيل الربط من بيت النور واربطها بحسابي» — unbind بيت النور
  (@nooralawwaleen, plot 0) and bind the same device token to his
  personal house @sayed._.03. Houses/plots/founding/flag/style/tier
  are NOT deleted or changed; only `owner_token_hash` moves.
- New RPC `my_house_by_token(p_token_hash)` in
  `supabase-village-my-house.sql` (run once; idempotent): returns the
  username that token hash owns, or null. Hash is the same credential
  claim/flag/style RPCs accept; the hash itself is never returned.
- `app.js` `reconcileMyHouse()`: on load and before the village merge,
  asks the server which house each locally cached token owns and
  rewrites `myVillageHouse` / `athar-village-owners` to match, so the
  owner's device stops showing بيت النور as «بيتي» and shows
  @sayed._.03 instead — no manual cache clearing. All-or-nothing: if
  the RPC is missing/unreachable the local cache is kept untouched.
  Authoritative server `owner_bound` now wins in the merge, so an
  unbound house no longer looks bound from a stale local copy.
- One-off `supabase-village-transfer-noor-to-sayed.sql`: read-only
  check first, then a guarded transaction (aborts with no changes if
  @sayed._.03 is bound to a DIFFERENT token — force-overwrite only on
  the owner's explicit confirmation), then verification select
  (nooralawwaleen owner_bound=false, sayed._.03 owner_bound=true).
- Cache `athar-v2026-12-16-my-house-reconcile`. Publish: app.js, sw.js,
  README.md, supabase-village-my-house.sql,
  supabase-village-transfer-noor-to-sayed.sql. Then in Supabase SQL
  Editor run, in order: (1) supabase-village-my-house.sql once,
  (2) the transfer file's check, then its transaction + verification.
  Until (1) runs, reconcile silently keeps the old local binding.

## Account-linked house + بيت النور (2026-12-16)
- Owner (profile screenshot, signed in as bidounrasmal@gmail.com,
  profile said «ما عندك بيت في القرية بعد»): «اربط بيت النور بهاذ
  الحساب». House ownership was device-token only, so a browser
  without the token showed no house for the account.
- `supabase-village-account-house.sql` (run once; idempotent):
  `village_houses.owner_user_id` (one house per account, unique
  partial index, never publicly selectable); RPCs
  `my_house_by_account()`, `link_house_to_my_account(username,
  token_hash)` (token proof required — sign-in alone cannot steal a
  house), `set_house_flag_account`, `set_house_style_account`
  (auth.uid() must own the house); `admin_unbind_village_house` now
  also clears `owner_user_id`. Guarded one-off at the end links
  بيت النور @nooralawwaleen to bidounrasmal@gmail.com and sets a
  random unknown token hash so the village code cannot first-bind
  it; aborts with no changes if the account is missing, already has
  another house, or بيت النور is linked/token-bound elsewhere.
  Verification select must show owner_bound=true,
  account_linked=true, linked_account=bidounrasmal@gmail.com.
- `app.js`: on sign-in `loadAccountHouse()` reads the account house
  (profile/village/presence show it on any device; flag + free style
  edits go through the account RPCs when no device token exists).
  If the account has no house but this device owns one by token, it
  auto-links that house to the account; a fresh claim/bind while
  signed in links too. `boundHouse()` prefers the account house.
  Note: @sayed._.03 stays token-bound to the owner's device (not
  unbound by this change); the profile primary house becomes
  بيت النور once the SQL runs.
- Cache `athar-v2026-12-16-account-house`. Publish: app.js, sw.js,
  README.md, supabase-village-account-house.sql; then run the SQL
  once in Supabase and check its verification row. Until it runs,
  the site behaves exactly as before.

## Open-world village on the site (2026-12-16)
- Owner: «نزلها ع الموقع بدون ما تشيل القرية القديمة حط تحت القرية
  القديمة زي عالم المفتوح». The classic village stays exactly as it
  was; below it (after the premium line + hint, before «ابنِ بيتي»)
  sits a new card «قرية أَثَر — العالم المفتوح».
- `open-world.html` is the exported single-file build of the
  open-world demo (Space tjryby-qry-athar-lm-mftwh, ~1.7MB,
  self-contained apart from Google Fonts). It is click-to-load in an
  iframe so the village page stays light; buttons for fullscreen and
  opening it as its own page. Landscape recommended in the copy.
- Honest limit unchanged: this is the demo build — real multiplayer /
  public server / 25-person rooms / account auto-save still need the
  server-backed version connected to ATHAR accounts; the in-game UI
  modes do not by themselves create real online play.
- Cache `athar-v2026-12-16-open-world` (open-world.html deliberately
  NOT in the SW shell). Publish: index.html, app.js, styles.css,
  sw.js, README.md, open-world.html.
- Update same day (owner): «لما تدوس على زر اللعب في عالم المفتوح
  ياخذ تلقائي على صفحة جديدة لا يفتح في الصفحة» — the play stage is
  now a plain link to open-world.html (target _blank); the in-page
  iframe and fullscreen/standalone buttons were removed.
  Cache `athar-v2026-12-16-open-world-page`. Publish: index.html,
  app.js, styles.css, sw.js, README.md.

## Classic village matched to open-world buildings (2026-12-16)
- Owner: «خلي شكل البيت القرية القديمة شكل القرية نفس الشكل اللي في
  عالم المفتوح من ناحية البنايات وكمان ارتب العالم المفتوح من حيث
  الاماكن رتب البنايات رتب القرى رتب الاحياء». Local edit only in
  `village3d.js` (+ sw.js cache + this note); no app.js/styles.css
  change, open-world.html untouched.
- Houses now use the open-world identity: saturated mud palette
  (texture from MUD d29a58/c78a4a/dda763/bf7f42/d8a55e), accent
  colour per house (177e70/b3402e/c98f2e/2e5f8a/7a4a6b/14665a),
  parapet with accent cap + merlons on every house, stepped voxel
  dome (accent; gold tier>=1; teal House of Noor), woven roof
  runner on flat roofs, corner stones, bigger arched wooden door
  with sign board, striped door awning on posts, lantern pair
  (night glow), stepping stones, clay pots, accent window frames.
  house_style wall/door/roof/tree and paid tiers still honoured.
- Mosque: cream walls, teal/gold trim, gold dome rings, twin
  minarets with trim bands, entrance portico, sahn courtyard with
  low walls, gate pillars + gold finials + lanterns, diamond inlay.
- Arrangement: wider avenues/grid streets, stone plaza with diamond
  inlay + benches + lanterns, district signs moved to outer corners
  (no longer over house labels), house labels slightly smaller and
  height-staggered by plot parity. Premium ghost house and market
  stalls matched too (stepped dome, accent band, merlons, striped
  awning). All functions preserved: names, flags, search/fly, tap
  house/mosque/premium, premium plots, day/sunset/night, fullscreen,
  tour, instancing + adaptive quality, 2D fallback.
- Verified: node --check; stub-THREE Node harness ran init +
  buildStatic/mosque/houses with 24 houses, sync (language rebuild,
  selection, shrink, empty, refill), day/night, fly/zoom/resize,
  dispose — all OK; local http.server served index/village3d/
  open-world 200. NOT visually verified (no browser in this
  environment): colours/overlap need the owner's phone check.
- Cache `athar-v2026-12-16-village-match` (supersedes the local
  unpublished `athar-v2026-12-16-open-world-page` name — publish
  village3d.js + sw.js + README.md together with the parent's
  pending index/app/styles changes under this one cache).

## Open world linked to the real village + account (2026-12-16)
- open-world.html now loads the REAL village_houses live from Supabase
  (23 houses at publish; @username, district, flag, founder badge,
  بيت النور plot 0, «بيتك» marker), distributed over the four
  districts; embedded snapshot fallback; basics-only room/offline
  stays houseless. New houses appear automatically.
- Site passes name/house/gender/lang + goto (house/@user/word/guest)
  + photo=1 (1080x1920 story capture) to the game. Village card shows
  real house count + live presence count; «بيتي بالعالم المفتوح» and
  story-photo buttons; username search links to that house in-game.
- Account link (all six approved): XP read from shared localStorage
  "athar", game missions award ow-* XP through the same state and,
  when signed in, xp_transactions + progress REST inserts; level +
  badges; daily word at the house door (benefit-<date>, 5 XP once,
  lantern lights); weekly guest in the mosque (guest-<week>, 10 XP);
  house customization (house_style + style_tier) rendered in-game;
  progress/نجوم أَثَر saved to open_world_saves per account
  (supabase-open-world.sql: own-row RLS + anon select grants on
  style_tier/house_style, which previously returned 42501).
- Atlas cities in-game follow the site: fetched from atlas.js,
  only published cities open (Baghdad + Damascus at publish;
  Cairo/Cordoba locked «قريبًا»); new site cities unlock automatically.
- Live presence: game joins athar-village-live (count only, no names).
- Daily push now opens open-world.html?goto=word (push-daily function
  redeployed). Game page prefetched from village page; service worker
  serves open-world.html stale-while-revalidate for instant re-entry.
- Honest limits: real multiplayer/public server/25-person rooms are
  still not server-backed; account save/XP/presence were source- and
  logic-tested, not driven with a real signed-in session in audit.
- Open-world gate (owner rule 2026-12-16): the open world opens only
  after building a house in the classic village. Site links check the
  bound house; without one they show «ابنِ بيتك أولًا» and scroll to
  the build section. The game itself shows the same invitation on
  direct visits without a house.
- Personal one-time house codes (owner order 2026-12-16,
  supabase-village-personal-codes.sql): each person gets a code tied
  to their Instagram username (ATHAR-XXXXXX, hash only stored),
  consumed on successful build/bind, never reusable. Old shared code
  ATHAR2026 cancelled (claim no longer checks village_settings, hash
  scrambled, admin_set_village_code dropped). Generate per person in
  admin village tab (admin_issue_village_code, owner-only) and send
  it to them; re-issuing replaces the previous code.
- Admin upgrade (2026-12-16, local): village tab gains a personal
  codes section (admin_list_village_codes: status ready/used/revoked,
  has-house, search, filters, summary counters, revoke + regenerate
  with confirm, copy username; clear message if the RPC is not run
  yet), houses gain filters (bound/unbound/founding/paid tier),
  sorting (plot/newest/username/tier), status chip and copy-username;
  overview gains ready/used code cards and quick links to tabs.
  Owner-only, no emails in activity/online, no assistant, tabs kept.
- Admin plus (2026-12-16, local, owner-approved six): in-admin alerts
  while the page is open/visible (60s poll; new house + new Ko-fi
  payment banner with time, first check is baseline only, no repeat
  per session — explicitly NOT a phone notification), 7-day growth
  bar chart (new houses + new registered per Dubai day, CSS only),
  one CSV export merging houses + code status, global search across
  houses/codes/registered (names only, jumps to the right tab),
  owner action log (code issue/revoke, tier set, unbind, delete)
  shown in Activity, and a JSON backup download (houses, code
  status, registered display names/XP — no emails, hashes or
  secrets). New supabase-admin-plus.sql (idempotent, owner-only via
  admin_assert_owner, RLS no direct policies): admin_list_kofi_payments
  (hashed payment_key, no message_id), admin_action_log +
  admin_log_action + admin_list_action_log. UI names the SQL file
  clearly until it is run. Publish admin.html + admin.js +
  supabase-admin-plus.sql, then run the SQL once. Not visually or
  live-RPC verified locally (no browser/session here).

## Classic village, Alasima style (2026-12-17, local — awaiting owner approval)
Owner order «طبقهم كلهم + خلي قريتي القديمة نفس قريته» after the
@alasima.kw analysis, adapted to ATHAR identity (no country-sinking,
no comment spam, no copied assets/dialect). NOT published yet;
trial first, live only on his approval.
- Full-bleed city first view: username search overlay
  («اكتب يوزرك… وشوف بيتك») flies to the house, named/flagged houses,
  colour districts, monument chip (stage x/5), reopenable 3-step
  welcome/help (؟ button), landmark rail (مسجد أَثَر / منارة أَثَر /
  السوق / المكتبة / قافلة الأصدقاء) — every sign opens a real
  feature, no dead clicks. 3D منارة أَثَر at the plaza heart with
  scaffolding + stage sign, market stalls + landmark signs in-world;
  tapping the monument opens its sheet. Mosque prayer/adhkar, ضيف
  القرية, كلمة اليوم, premium plots, paid tiers, owner-only editing,
  share poster, day/sunset/night, guide, count-only presence and the
  open-world house gate all kept. Bottom nav unchanged.
- Simplified entry: comment «بيتي + علم بلدك» reserves a public
  census house number shown in the next census; personal code only
  for ownership/editing/open-world. Search-not-found gains a reserve
  button; admin village tab gains a census queue (generate each
  person's code from there). Reservation never grants ownership.
- House card: house number, owner, flag, district, evolution
  ladder خيمة ← كوخ طيني ← بيت طيني ← بيت بطابقين ← دار كبيرة
  (0/1/4/10/25 participation days; owner 2026-12-18 13:15 — easy
  tent->hut, then progressively harder; the 23 already-registered
  houses start as بيت طيني, new registrations as tents; counting
  starts 2026-12-18,
  exact days to next stage; named houses render as tents at
  stage 0 in 3D/2D, paid tiers keep their look). Layout same day:
  market buffer (no houses in souq plaza / east market street),
  smaller waiting-house footprints with clear gaps, منارة أَثَر on
  an enlarged plaza with a clear gold ring.
  Invite-a-friend share + 4-friend مجلس (create/invite; local until
  SQL applied, labelled as such; no adjacency promise).
- Collective monument card: 5 stages by real house count
  (25/100/250/500/1000), progress to next stage, thank-you top 5
  from the real leaderboard (labelled all-time until weekly SQL),
  census counts + next house number, stars-vs-coins clarity card.
- Backend: supabase-village-alasima.sql (run ONCE after
  supabase-village-personal-codes.sql): village_reservations +
  reserve/admin RPCs, village_participation (one counted day/house/
  day, owner-token proof), village_majlis + members (max 4, token
  proof), xp_transactions.created_at + get_weekly_leaders(), and a
  reservation-aware claim_house4 (same personal-code gate; census
  number preserved at build). RLS on, writes via RPCs only.
  Frontend degrades gracefully before the SQL is applied.
- Clip-ready (owner correction 2026-12-17, resumed 23:00 with the
  Alasima opening reel as reference): 🎬 button or ?clip=1 hides all
  chrome for in-village capture (search overlay stays; &search=0
  hides it, &house=<username> flies to that house, &dn=day|sunset|
  night fixes light, &monument=1 opens the monument sheet, ✕ exits).
  Empty census plots carry an in-world «أراضٍ تنتظر أصحابها» sign.
  No clip is made until the site update is approved and live.
- Publish steps (after approval): push index.html, app.js,
  styles.css, village3d.js, admin.html, admin.js, sw.js
  (cache athar-v2026-12-17-alasima-village-v2) and
  supabase-village-alasima.sql to GitHub nooralawwaleen/athar
  (Vercel deploys), then run supabase-village-alasima.sql once in
  Supabase SQL Editor, then verify live at phone size: village
  first view, search-to-house, house ladder, monument, reserve
  flow, admin census queue. open-world.html untouched.
- Simplification + 60k city pass (owner orders 2026-12-17 23:39-23:40,
  trial only, NOT published): village first view is now search pill +
  ؟ + ⋯ + one merged monument/waiting chip + small landmark chips;
  title/subtitle removed, controls/tour/day-night inside ⋯ menu,
  house ladder current label horizontal. The village shows 60,000
  unnamed waiting houses (names/flags ONLY on real houses) in sandy
  street blocks around the hero core: main + diagonal + ring sandy
  avenues, lanes between rows, market street by the square, well
  square, garden/palm squares, district colour zones + outer signs,
  premium plots kept at centre. Ambient faceless villagers in varied
  thobes walk the streets (denser near square/market/mosque, sparse
  outside; no names/labels, NOT presence — presence stays count-only;
  capped by zoom/quality, paused when hidden/reduced-motion).
  Rendering: shared deterministic layout in village3d.js
  (AtharVillage3D.cityLayout); 3D chunked InstancedMesh body+roof
  with manual frustum culling and far-zoom roof LOD; 2D prerendered
  city texture at far zoom + visible-only houses/streets/walkers.
  Copy is honest: «60,000 بيت ينتظر صاحبه» + real named count from
  live data (founding fallback labelled offline). Cache bumped to
  athar-v2026-12-17-alasima-village-v4-city60k. Publish steps above
  still apply after Saidmuhsin approves the trial screenshots
  (alasima-preview/22-28).
- Colour + layout pass (owner orders 2026-12-18 00:45 «حسن الالوان» +
  «رتب توزيعة القرية احسن من هيك», trial only): richer saturated
  per-district mud palettes (ansar terracotta/gold, nakhil olive/gold,
  souq deep terracotta, bir amber) with teal/olive/gold/red accent
  roofs, light sandy avenues/lanes contrasting house blocks, warm
  teal-to-gold day sky, greener palms/gardens, stronger district
  tints + bigger outer signs, district places (nakhil palm grove,
  souq stall rows, ansar garden square, bir well square, market
  street), default camera centred on the square at closer radius so
  the city fills the frame with no empty void, idle auto-rotate
  delayed. House numbering: waiting houses 24..60023 (after the 23
  real houses, nearest-centre first), numbers drawn only for visible
  houses at sufficient zoom (pooled sprites 3D / visible-only 2D),
  search «1234» or «بيت 1234» flies to the house, tap opens
  «بيت رقم N — ينتظر صاحبه» + reserve CTA; real houses show
  name + number on labels and card.
- Terrain pass (owner order 2026-12-18 00:46, trial only): river
  east with green banks + 3 bridges, dry wadi west, six farm
  valleys (varied green plots + palm rows) between districts,
  mountain ring + dunes on the horizon, garden/nature pockets.
  Waiting houses are excluded from river/wadi/farms and thin toward
  the edges (density jitter), so neighbourhoods are shaped by the
  terrain; numbering/search/claim/perf preserved (instanced river
  ribbon/farms/palms, subtle river opacity animation, walkers turn
  at the river except at bridges).
- Scroll fix + approval (owner 2026-12-18 00:55 «اعتمدت، انشرها على
  الموقع» + «كيف تنزل تحت وهاي ماخذه الصفحة كلها؟»): map height cut
  (phone 66dvh, desktop min(74dvh,700px), landscape 82dvh) so a peek
  of the content below stays visible; explicit scroll-cue strip under
  the map («⌄ انزل: العالم المفتوح وبناء بيتك والمزيد») scrolls to the
  open-world card; gold «🌍 العالم المفتوح» chip is first in the
  landmark rail on the city itself (same house gate + params as the
  card below); vertical swipes starting on header/rail/cue scroll the
  page, only the canvas captures drags. Clip/fullscreen heights
  unchanged. Cache `athar-v2026-12-18-alasima-village-v5-scrollfix`.
  PUBLISH (approved): push index.html, app.js, styles.css,
  village3d.js, admin.html, admin.js, sw.js, README.md and
  supabase-village-alasima.sql to GitHub nooralawwaleen/athar (Vercel
  deploys), THEN run supabase-village-alasima.sql once in Supabase SQL
  Editor (idempotent; after supabase-village-personal-codes.sql which
  is already live). open-world.html untouched. Verify live at phone
  size: first view + 🌍 chip + scroll cue/peek, scroll to open-world
  card + claim card, search username + «بيت 1234», house ladder,
  monument sheet, landmark opens, reserve flow, admin census queue.

- 2026-12-18 later batch (v10): 60,000 waiting TENTS (canvas
  colours per district, bigger footprints, clear gaps), named
  tents at reset with evolution visuals per stage, remaining-tents
  counter (60000 − named − reserved), first-to-evolve race card
  (real participation only), night lantern-camp glow, waving flags
  over named tents, market vendors + camel caravan market→well,
  adhan flow to mosque + minaret lantern at prayer times, golden
  guest tent with weekly guest name, weekly rain Thu 16:00 Dubai
  (?rain=1 preview), open world LOCKED 🔒 «قريبًا» (chip/card/
  buttons, no entry), locked events/games cards (data-driven,
  opened one by one), labels depthTest-off above terrain, help
  line readable chip. Controls: awaiting Alasima-spec swap.

- 2026-12-18 tents-4x + Atlas batch (cache
  `athar-v2026-12-18-village-tents4x-atlas-wall-palace`): waiting +
  named tents doubled AGAIN (116x96 map units in 272x240 reserved
  evolution plots, grand house 208x176; named grid 272x240),
  people/doors/labels/flags rescaled, gesture controls kept
  (1-finger pan, 2-finger twist rotate, 2-finger vertical tilt,
  pinch zoom). Walled centre: elliptical wall + towers + gates;
  inside ONLY mosque, monument, souq, library, well, square,
  premium plots, named ring and Beit al-Noor PALACE; all 60,000
  waiting tents outside in tidy districts + Atlas quarters
  Baghdad (round wall, green dome) / Damascus (Umayyad mosque,
  souq street) / Cordoba (red-white horseshoe arches, river
  bridge) / Cairo (al-Azhar hall, twin minarets, citadel terrace;
  added 2026-12-18 «ما نزلت القاهرة؟», SW mirror of Cordoba, same
  10,158 units from centre, SW farm valley moved south of it),
  travel chips + Atlas card linking `#/atlas/<slug>`,
  no fake quests, locked venues/open world unchanged.
  FUTURE_PLOTS: 21 completely empty reserved parcels around the
  whole map (centre/quarters/venues/mid/edges/corners, invisible
  to visitors, documented in village3d.js). 25 named areas with
  wooden signs (zoom-only, AR+EN, tent cards show area; 26 with
  بوابة القاهرة).
  Settlement title by real named+reserved count: قرية أَثَر ←
  بلدة (100) ← مدينة (1,000) ← حاضرة (10,000) ← مملكة (30,000)
  ← دولة (60,000), chip + monument card with next rank.
  Super improvements: prayer-time mood (Fajr fog/quiet, Dhuhr
  busy souq, Maghrib lanterns/smoke, Isha glow/stars; ?dn
  overrides kept), weekly Hajj caravan Fri 16:00-18:00 Dubai
  harbour→Baghdad (?caravan=1 preview), names/flags readable
  afar with overview declutter, city battle Baghdad/Damascus/
  Cordoba/Cairo from REAL reservations this week (2 pts) + counted
  participation days (1 pt) only, empty state, winner banner on
  monument, daily Atlas treasure (sourced city question, correct
  = golden tent in square that day, local + labelled, +10 XP
  once), living weather (moving clouds, wind flags/canvas, Thu
  rain then valley greens), starry night (milky way, shooting
  stars, moon phase by date), 20s cinematic tour
  harbour→monument→Baghdad→Damascus→Cordoba→Cairo→centre (tap stops,
  clip-clean, reduced-motion still). Scenery: layered mountains
  + horizon, river banks/reeds/reflections, green wadi, palm
  groves/trees/rocks/dunes, farm patchwork, sky gradient/clouds.
  2D fallback mirrors layout/scale/wall/quarters/palace/areas/
  night/caravan/treasure/battle/tour. Screenshots
  alasima-preview/54-65. Publish: village3d.js, app.js,
  index.html, styles.css, sw.js, README.md. Do NOT publish
  shot3d.html/tmpthree.js (local screenshot harness, deleted).
