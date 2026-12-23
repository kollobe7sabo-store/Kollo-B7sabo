//  تسجيل البحث اللي مطلعش نتيجة — كلو بحسابو
//  كل كلمة ليها مستند واحد في searchMisses، وكل مرة حد يدوّر عليها ومايلاقيش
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
