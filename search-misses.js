// ============================================================
//  تسجيل البحث اللي مطلعش نتيجة — كلو بحسابو
//  كل كلمة ليها مستند واحد في searchMisses، وكل مرة حد يدوّر عليها ومايلاقيش
//  بنزوّد عدّادها بواحد ونحدّث آخر مرة. مستند لكل كلمة مش مستند لكل بحث (Spark).
//
//  الهيكل:  searchMisses/{الكلمة}
//    term: الكلمة زي ما اتكتبت، src: "global" أو "grocery"، n: العداد، last: آخر مرة
//  القواعد في firestore.rules.txt (create بـ n=1، update بـ n+1، والقراءة للأدمن بس).
// ============================================================
(function () {
  "use strict";
  const KOLLO = window.KOLLO;
  if (!KOLLO || !KOLLO.enabled || !window.firebase) return;
  const db = firebase.firestore();
  const seen = Object.create(null);   // نفس الكلمة مش بتتكتب مرتين في نفس الصفحة

  function log(term, src) {
    const t = String(term == null ? "" : term).trim().replace(/\s+/g, " ");
    if (t.length < 2 || t.length > 40) return;
    if (/https?:|www\./i.test(t)) return;
    const k = src + "|" + t.toLowerCase();
    if (seen[k]) return;
    seen[k] = 1;
    const id = encodeURIComponent(t.toLowerCase()).slice(0, 120);
    try {
      db.collection("searchMisses").doc(id).set({
        term: t,
        src: src,
        n: firebase.firestore.FieldValue.increment(1),
        last: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).catch(() => {});
    } catch (e) { /* مفيش نت أو Firebase مقفول: البحث نفسه مايتأثرش */ }
  }

  window.KOLLO_MISS = { log: log };
})();
