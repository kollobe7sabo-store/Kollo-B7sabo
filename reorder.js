// ============================================================
//  «اطلب تاني» — كلو بحسابو
//  بيظهر بس للعميل اللي طلب نفس المنتج (بنفس المقاس) 3 مرات أو أكتر.
//  بيقرا طلبات العميل نفسه من orders، ويعدّ كل منتج/مقاس كام طلب فيه.
//  الزرار بيرجّع نفس المنتج بنفس المقاس للسلة على طول.
// ============================================================
(function () {
  "use strict";
  const KOLLO = window.KOLLO;
  if (!KOLLO || !KOLLO.enabled || !window.firebase) return;
  const db = firebase.firestore();
  const MIN = 3;
  const MAX_ORDERS = 200;
  let counts = Object.create(null);      // "pid|size" -> كام طلب فيه المنتج ده بالمقاس ده
  let best = Object.create(null);        // pid -> { size, n }
  let ready = false;

  function reset() {
    counts = Object.create(null);
    best = Object.create(null);
    ready = false;
    if (typeof renderProducts === "function") renderProducts();
  }

  function scan(docs) {
    counts = Object.create(null);
    best = Object.create(null);
    docs.forEach((d) => {
      const data = d.data() || {};
      const items = Array.isArray(data.items) ? data.items : [];
      const seen = Object.create(null);           // المنتج بيتحسب مرة واحدة في الطلب
      items.forEach((it) => {
        const pid = Number(it && it.id);
        if (!pid) return;
        seen[pid + "|" + (it.size || "")] = 1;
      });
      Object.keys(seen).forEach((k) => { counts[k] = (counts[k] || 0) + 1; });
    });
    Object.keys(counts).forEach((k) => {
      const i = k.indexOf("|");
      const pid = k.slice(0, i);
      const size = k.slice(i + 1);
      if (!best[pid] || counts[k] > best[pid].n) best[pid] = { size: size, n: counts[k] };
    });
    ready = true;
    if (typeof renderProducts === "function") renderProducts();
  }

  firebase.auth().onAuthStateChanged((u) => {
    if (!u) return reset();
    db.collection("orders").where("uid", "==", u.uid).limit(MAX_ORDERS).get()
      .then((snap) => scan(snap.docs))
      .catch(() => { ready = false; });
  });

  window.KOLLO_REORDER = {
    min: MIN,
    ready: () => ready,
    times: (pid) => { const b = best[String(pid)]; return b ? b.n : 0; },
    bestSize: (pid) => { const b = best[String(pid)]; return b ? b.size : ""; }
  };
})();
