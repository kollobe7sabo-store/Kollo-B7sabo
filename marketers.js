// ============================================================
//  كود المسوّق — كلو بحسابو
//  لينك المسوّق شكله: الموقع/?m=CODE  (باراميتر مختلف عن لينك إحالة العملاء ?ref=،
//  عشان الاتنين ميتلخبطوش أبداً: ده بيثبّت العميل على مسوّق بياخد عمولة،
//  وده برنامج إحالة العملاء اللي بياخدوا عليه جايزة).
//
//  القواعد:
//  - الكود بيتقرا من اللينك أول ما الصفحة تفتح، وبيتحفظ على جهاز العميل.
//  - مدة الحفظ 30 يوم من أول مرة جيه فيها. بعد كده الكود بيتمسح لوحده.
//  - أول مسوّق بيفوز: لو العميل دخل بعد كده من لينك مسوّق تاني، الكود القديم بيفضل
//    ومش بيتغيّر (القواعد كمان بترفض تغيير المسوّق على حساب العميل).
//  - الطلب بياخد الكود أوتوماتيك وقت الحفظ، والعميل مش بيتسأل عنه ولا بيشوفه.
// ============================================================
(function () {
  "use strict";

  const KEY = "kollo_marketer";
  const RE = /^[A-Z0-9]{4,10}$/;
  const TTL = 30 * 86400000;   // 30 يوم

  function read() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!v || typeof v.code !== "string" || !RE.test(v.code)) return null;
      if (!v.at || (Date.now() - Number(v.at)) > TTL) {
        localStorage.removeItem(KEY);
        return null;
      }
      return v;
    } catch (e) { return null; }
  }

  function save(code) {
    try { localStorage.setItem(KEY, JSON.stringify({ code: code, at: Date.now() })); } catch (e) {}
  }

  // التقاط ?m= من اللينك، وبعدها نشيله من شريط العنوان عشان اللينك يبقى نضيف
  try {
    const u = new URL(location.href);
    const raw = (u.searchParams.get("m") || "").trim().toUpperCase();
    if (RE.test(raw)) {
      //  أول مسوّق بيفوز: لو فيه كود محفوظ، اللينك الجديد مش بيغيّره
      if (!read()) save(raw);
      u.searchParams.delete("m");
      history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
    }
  } catch (e) {}

  window.KOLLO_MARKETER = {
    get code() {
      const v = read();
      return v ? v.code : "";
    },
    // تسجيل الكود على حساب العميل — بيحصل بعد أول طلب ناجح، ومرة واحدة بس
    attribute: async function () {
      const code = window.KOLLO_MARKETER.code;
      if (!code || !(window.KOLLO && window.KOLLO.user) || !window.firebase) return false;
      try {
        await firebase.firestore().collection("users").doc(window.KOLLO.user.uid).update({
          firstMarketerId: code,
          firstMarketerCode: code,
          firstMarketerAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        return true;
      } catch (e) {
        return false;
      }
    }
  };
})();
