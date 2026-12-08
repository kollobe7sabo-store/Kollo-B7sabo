// ============================================================
//  لوحة الأدمن: البحث اللي مطلعش نتيجة — كلو بحسابو
//  تبويب بيعرض الكلمات اللي العملاء دوّروا عليها ومافيش منتج طابقها،
//  مرتّبة بالأكثر بحثاً، عشان تعرف تنزّل إيه. للأدمن بس (ADMIN_UIDS).
// ============================================================
(function () {
  "use strict";
  if (typeof firebaseConfig === "undefined" || !firebaseConfig.apiKey || firebaseConfig.apiKey === "PASTE_HERE") return;
  const $ = (id) => document.getElementById(id);
  const db = firebase.firestore();
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const view = $("missView");
  const tabBtn = $("missTab");
  if (!view || !tabBtn) return;
  const SRC_AR = { global: "بحث المتجر", grocery: "البقالة" };
  let rows = [], unsub = null;

  $("tabs").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    const mine = b.dataset.tab === "misses";
    view.hidden = !mine;
    if (!mine) return;
    ["ordersView", "statsView", "stockView", "commissionView", "feedbackView", "catalogView"].forEach((id) => { if ($(id)) $(id).hidden = true; });
    $("tabs").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
    render();
  }));

  function fmt(ts) {
    if (!ts) return "";
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} · ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function start() {
    if (unsub) return;
    unsub = db.collection("searchMisses").orderBy("n", "desc").limit(100).onSnapshot((snap) => {
      rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      tabBtn.textContent = rows.length ? `بحث من غير نتيجة (${rows.length})` : "بحث من غير نتيجة";
      if (!view.hidden) render();
    }, (e) => {
      console.warn("searchMisses admin", e);
      if (!view.hidden) view.textContent = "مقدرناش نقرا القائمة. اتأكد إن حسابك أدمن وإن القواعد الجديدة اتنشرت في Firebase.";
    });
  }
  function stop() { if (unsub) { unsub(); unsub = null; } rows = []; }

  firebase.auth().onAuthStateChanged((u) => {
    const isAdmin = !!u && Array.isArray(ADMIN_UIDS) && ADMIN_UIDS.includes(u.uid);
    tabBtn.hidden = !isAdmin;
    if (!tabBtn.hidden) start(); else stop();
  });

  function render() {
    view.textContent = "";
    const head = el("div", "sec-title", "أكتر كلمات العملاء اللي ملهاش منتج عندنا");
    view.append(head);
    view.append(el("p", "cat-hint", "كل كلمة بتتحسب مرة واحدة في كل جلسة للعميل، والعداد بيزيد مع كل مرة حد يدوّر عليها ومايلاقيش. لو الكلمة مكررة عند أكتر من عميل، عدّادها بيزيد."));
    if (!rows.length) { view.append(el("div", "empty", "مفيش بحث من غير نتيجة لسه.")); return; }
    const box = el("div", "miss-list");
    rows.forEach((r) => {
      const card = el("div", "order");
      const h = el("div", "order-head");
      h.append(el("span", "name", r.term || "—"));
      h.append(el("span", "st", `${Number(r.n) || 0} مرة`));
      card.append(h);
      card.append(el("div", "muted small", (SRC_AR[r.src] || "") + (r.last ? " · آخر مرة: " + fmt(r.last) : "")));
      box.append(card);
    });
    view.append(box);
  }
})();
