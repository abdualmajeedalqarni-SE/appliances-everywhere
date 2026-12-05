# ملخص التغييرات

## الملفات المعدلة الموجودة أصلًا

| الملف | سبب التغيير |
|---|---|
| `frontend/src/App.jsx` | غلاف تنقل مشترك، صفحات الحساب، ضبط صلاحيات الصفحات، الرجوع بعد Login، حالات فشل تحميل Profile، فصل تحميل Dashboard |
| `frontend/src/pages/Categories.jsx` | استبدال المسارات المفقودة بصور محلية فعلية وتصميم بطاقات متجاوب |
| `frontend/src/pages/Cart.jsx` | تصميم السلة الجديد وربط أزرار الكمية والحذف بالبيانات الحقيقية وملخص الطلب |
| `frontend/src/pages/Checkout.jsx` | اختيار عنوان محفوظ/إضافة جديد، إعادة فحص السلة، منع النقر المكرر، التعامل مع نتيجة الطلب غير المحسومة |
| `frontend/src/pages/MyOrders.jsx` | استخدام عميل API مشترك يعالج الجلسة المنتهية وعنوان الخادم القابل للضبط |
| `frontend/src/pages/SellerDashboard.jsx` | إضافة روابط الحساب والقائمة دون استبدال إدارة المنتجات/المتجر؛ تحديث طلبات API وحذف state غير مستخدمة |
| `frontend/src/lib/cart.js` | عمليات سلة مشتركة، ملكية السلة، قراءة مخزون حديث، مقارنة الكمية القديمة قبل تحديثها |
| `frontend/src/lib/supabase.js` | شاشة إعداد واضحة عند نقص المتغيرات ومنع مفتاح privileged داخل الواجهة |
| `frontend/index.html` | عنوان الصفحة Appliances Everywhere |
| `backend/server.js` | مطابقة المنفذ الافتراضي 5050، CORS قابل للضبط، فحص حساب العميل وملكية عنوان الطلب، قيد متاجر البائع، إتاحة تشغيل الخادم في الاختبارات |
| `frontend/package.json` + `package-lock.json` | أوامر الاختبار واعتماديات اختبار فقط، ومتطلبات Node |
| `backend/package.json` + `package-lock.json` | اختبارات الخادم وPostgreSQL المحلي وفحص الصياغة ومتطلبات Node |

## الملفات الجديدة

- صفحات `MyAccount.jsx`, `MyAddresses.jsx`, `PaymentSettings.jsx`.
- مكونات `AppShell`, `ApplianceImage`, `ProductCard`, `OrderSummary`, `AddressForm`, `AddressDetails`, `UI` لإعادة الاستخدام.
- خدمات `lib/addresses.js`, `api.js`, `session.js`, `commerce.js`، وتصميم `styles/experience.css`.
- عشرة ملفات WebP و`appliance-fallback.svg`؛ التفاصيل والمصدر في `IMAGE_ASSETS.md`.
- إعدادات واختبارات Vitest/jsdom وPlaywright وحسابات السلة، واختبارات Express وPGlite.
- `database/000_inspect_schema.sql` وملفا Migration مستقلان للمراجعة فقط، مع دليل تأثيرهما.
- ملفات `.env.example` وملف تجاهل عام، ودليل Windows وتقارير ومعاينات HTML ثابتة.

## ما بقي كما هو

ملفات Login وRegister وCreateStore وAddProduct وEditProduct لم تتغير. بقيت ملفات إعداد Supabase بالخادم ووسيط المصادقة و`App.css` و`index.css` و`main.jsx` و`vite.config.js` والأصول القديمة وملفات البيئة الأصلية كما وردت. تفاصيل قاعدة البيانات الأصلية غير المرفقة لم تُخمن أو تُستبدل، ولم تُكتب نسخة بديلة من `place_order`.

لا توجد مكتبات أو خدمات مدفوعة جديدة. كل الاعتماديات الجديدة في `devDependencies` فقط: أدوات اختبارات الواجهة وبيئة DOM وPostgreSQL المعزول. لم تُرفع التغييرات إلى GitHub أو تُنشر كموقع.

## حدود وملاحظات فنية

- المخزون الظاهر في السلة تحقق لحظي، وليس حجزًا. التزامن النهائي مسؤولية `place_order` الأصلية.
- قفل زر الطلب يمنع التكرار في الصفحة الحالية فقط. منع التكرار عبر نوافذ/أجهزة مختلفة يحتاج إلى تحقق معاملة قاعدة البيانات الحالية.
- تغيير الافتراضي والحذف الآمن يتطلبان تطبيق SQL المرفق بعد المراجعة. لا توجد fallback متعددة الاستعلامات قد تترك حالة جزئية.
- البريد ونوع الحساب لا يمكن تعديلهما من الواجهة الجديدة؛ الحقل المسموح هو الاسم الكامل.
- عند نجاح طلب دون وصول الرد، يتوقف Checkout عن إعادة الإرسال ويتيح فتح My Orders للتحقق.
- ظل التصميم بالأزرق الداكن والأخضر المزرق، مع الحفاظ على صفحات الفريق ووظائفها الأصلية.
- ZIP لا يحتوي `node_modules` أو ملفات build أو سجل `.git`؛ يعاد تثبيت الحزم بـ`npm ci`، والمصدر كامل.

مراجع التنفيذ التقنية: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)، [Database functions](https://supabase.com/docs/guides/database/functions). هذه المراجع لا تثبت سياسات مشروعك الحالي؛ التقرير يميز ذلك صراحة.
