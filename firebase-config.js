// ============================================================
//  إعدادات Firebase — كله بحسابو
//  الملف ده فيه مفتاحين لازم تملاهم مرة واحدة بس:
//  1) firebaseConfig: بيانات مشروعك (هتنسخها من لوحة Firebase)
//  2) ADMIN_UIDS: رقم حساب الأدمن (حسابك إنت) عشان لوحة الطلبات
//  خطوات إحضارهم بالتفصيل في ملف الدليل (firebase-guide.md)
// ============================================================

// 1) انسخ القيم دي من: لوحة Firebase ← إعدادات المشروع ← تطبيق الويب
//    (شيل القيم الوهمية دي وحط بتاعتك بين العلامتين "")
const firebaseConfig = {
  apiKey: "AIzaSyDRM13ui2NRyZTwVXBWi90NH2W9WlwjHaA",
  authDomain: "kollo-be7sabo.firebaseapp.com",
  projectId: "kollo-be7sabo",
  storageBucket: "kollo-be7sabo.firebasestorage.app",
  messagingSenderId: "576965885293",
  appId: "1:576965885293:web:5e99088405b08e9fbd6e64",
  measurementId: "G-WK5RYDCYZZ"
};

// 2) رقم حساب الأدمن (UID): بعد ما تعمل حسابك على الموقع، افتح نافذة
//    "حسابي" وهتلاقي رقم حسابك مكتوب — انسخه وحطه هنا مكان النص.
//    تقدر تضيف أكتر من أدمن: ["الأول", "التاني"]
const ADMIN_UIDS = ["FgeWqteB4jaKF4G3Qu5733cSHjg2", "GYIkZTXzIgfwK9YyIJTXqXdAAFQ2"];
