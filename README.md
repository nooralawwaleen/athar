# أَثَر | ATHAR — نور الأولين

منصة تحقيقات وألعاب في التاريخ الإسلامي. موقع ثابت HTML/CSS/JS ثنائي اللغة
(عربي RTL / English LTR، زر تبديل بالترويسة يحفظ الاختيار في `athar-lang`)،
تسجيل دخول بالإيميل وجوجل عبر Supabase، وحفظ التقدم والـXP في جداول
`profiles` / `progress` / `xp_transactions` (محمية بـ Row Level Security)،
ووضع ضيف محلي بدون تسجيل.

## بنية الصفحات
صفحة بسيطة مستقلة لكل قسم (توجيه بالهاش، يعمل على النشر الثابت وروابطه قابلة للمشاركة):
`#/home` الرئيسية (البدء + تحدي اليوم) · `#/investigations` التحقيقات ·
`#/investigations/salman` ملف محدد مباشرة · `#/games` الألعاب (`#/games/quiz|order|guess`) ·
`#/library` المكتبة · `#/leaders` المتصدرون · `#/profile` ملفي.
الروابط القديمة (`#investigations` إلخ) ما زالت تعمل. تنقّل: قائمة علوية بسطح المكتب
وشريط سفلي من 6 أيقونات بالجوال، مع حالة نشطة واضحة وعنوان تبويب لكل صفحة.

## الملفات
- `index.html` — هيكل الصفحات الست
- `styles.css` — الهوية (كحلي #101A32، ذهبي #D6B56E، عاجي)
- `data.js` — التحقيقات والألعاب والمكتبة (كلها بمصادر)
- `app.js` — منطق اللعب والتسجيل والحفظ
- `config.js` — إعدادات Supabase العامة
- `privacy.html` — سياسة الخصوصية (لازمة لنشر شاشة موافقة جوجل)
- `analytics.js` — عدّاد زيارات مجهول (مرة بالجلسة، يحترم Do Not Track)
- `admin.html` + `admin.js` — لوحة أرقام للمالك فقط (زوار/مسجلون/XP)
- `supabase-analytics.sql` — يُنفَّذ مرة واحدة في Supabase SQL Editor
- `supabase-events.sql` — أحداث استخدام مجهولة (بدء/إكمال تحقيق، تسجيل، مشاركة)؛ يُنفَّذ مرة واحدة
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
3. حتى يُنفَّذ الـSQL لا يُسجَّل أي زائر ولا ينكسر الموقع؛ يبدأ العد تلقائيًا بعده.

## ملاحظات
- لا أسرار في الكود؛ المفتاح الوحيد هو anon العام.
- قاعة المتصدرين لا تعرض أسماء تجريبية؛ رسالة «كن أول من يتصدر» حتى إطلاق المنافسة الحقيقية.
- تقدم الضيف (XP والملفات المكتملة) يُدمج في الحساب عند تسجيل الدخول ولا يضيع.
- أحداث الاستخدام اختيارية: حتى يُنفَّذ `supabase-events.sql` يعمل الموقع طبيعيًا ولا يُسجَّل أي حدث، وتظهر الأعداد في `admin.html` بعد التنفيذ.
- الـXP يُحسب في المتصفح حاليًا؛ التحقق الخادمي الكامل خطوة لاحقة
  (Supabase Edge Functions) قبل أي جوائز حقيقية.
