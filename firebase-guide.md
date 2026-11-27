# كلو — الدليل النهائي (V9)

## الملفات اللي ترفعها على GitHub (في نفس مكان الموقع، وتوافق على Replace)
index.html, admin.html, style.css, script.js, checkout.js, extras.js, keyspecs.js,
firebase-app.js, admin.js, admin-extra.js, admin-commission.js, stores.js, offer.js,
nav.js, soon.js, settings.js (جديد)

## ملفات متلمسهاش أبداً
- products.js  (منتجاتك وأرقام المحفظة وانستا باي)
- firebase-config.js  (مفاتيحك)
- فولدر images

## في Firebase (لازم تعمله مرة واحدة)
1. Authentication > Sign-in method: شغّل Email/Password و Anonymous و Google.
2. Firestore > Rules: امسح القديم وانسخ كل محتوى firestore.rules.
   غيّر PASTE_ADMIN_UID_HERE لـ UID بتاعك (Authentication > Users > User UID).
   سيب PASTE_MALAZ_STAFF_UID_HERE زي ما هو. اضغط Publish.

## الافتتاح يوم 10 ديسمبر الساعة 12 الظهر
افتح settings.js على GitHub (قلم التعديل) وغيّر السطر:
    STORE.comingSoon = true;
لـ
    STORE.comingSoon = false;
واعمل Commit. بعد دقيقة أو اتنين الستور بيتفتح. صفحة الأدمن شغالة طول الوقت.

## كود الافتتاح
OPENING10 خصم 10% لحد 13/12/2026. بتغيره في settings.js.

## كلو باكج
موقوف (active: false) في settings.js. اكتب المحتويات والسعر وتاريخ النهاية وغيّر active لـ true بعد الافتتاح.

## ملاذ
متوقف لحد ما يجهز. مفيش حاجة منه بتظهر.
