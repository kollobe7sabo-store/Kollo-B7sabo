// ============================================================
//  المخزون + تقييم النجوم — كلو بحسابو
//  الملف ده بيضيف للمتجر:
//   1) المخزون: كل منتج ليه عدد في قاعدة البيانات. كل طلب بينقّص العدد،
//      ولما العدد يوصل صفر المنتج بيظهر "غير متوفر حالياً" لحد ما تزوّد العدد
//      من لوحة الأدمن (تبويب المخزون).
//   2) تقييم المنتجات بالنجوم (1 لـ 5) من العملاء اللي عندهم حساب.
//  مفيش حاجة هنا محتاجة تتعدل. لو Firebase مش متظبط الملف بيسكت.
// ============================================================

(function () {
  "use strict";
  if (!(window.KOLLO && KOLLO.enabled)) return;

  const db = firebase.firestore();
  const $ = (id) => document.getElementById(id);
  const STOCK = {};          // { "11": 5, ... } المنتجات اللي ليها عدد محدد بس
  const AGG = {};            // { "11": {sum, count} }
  KOLLO.stock = STOCK;
  KOLLO.stockReady = false;
  const LOW = 3;             // "باقي قطع قليلة" لو العدد ده أو أقل

  const pidOf = (p) => String(p.id);

  /* ---------- المخزون: تطبيقه على المنتجات ---------- */
  function applyStock() {
    PRODUCTS.forEach((p) => {
      if (p._origInStock === undefined) p._origInStock = p.inStock;
      const c = STOCK[pidOf(p)];
      p.inStock = p._origInStock && !(typeof c === "number" && c <= 0);
      p._stockCount = typeof c === "number" ? c : null;
    });
  }

  function refreshUI() {
    try { renderProducts(); } catch (e) { console.warn(e); }
    try { renderCart(); } catch (e) {}
    // لو نافذة المنتج مفتوحة نحدّث حالة التوفر فيها
    if (typeof modalProduct !== "undefined" && modalProduct && !$("productModal").hidden) {
      const p = modalProduct;
      $("pmStock").textContent = p.inStock ? "متوفر" : "غير متوفر حالياً";
      $("pmStock").className = "pm-stock " + (p.inStock ? "ok" : "out");
      $("pmAdd").disabled = !p.inStock;
      $("pmAdd").textContent = p.inStock ? "أضف للسلة" : "غير متوفر حالياً";
    }
  }

  function startStock() {
    db.collection("stock").onSnapshot((snap) => {
      Object.keys(STOCK).forEach((k) => delete STOCK[k]);
      snap.forEach((d) => {
        const c = d.data().count;
        if (typeof c === "number") STOCK[d.id] = c;
      });
      KOLLO.stockReady = true;
      applyStock();
      refreshUI();
    }, (err) => console.warn("Kollo: المخزون مش متاح (قواعد Firestore لسه متحدّثتش؟)", err));
  }

  /* ---------- التقييم: عرض المتوسط ---------- */
  function avgOf(pid) {
    const a = AGG[pid];
    if (!a || !a.count) return null;
    return { avg: a.sum / a.count, count: a.count };
  }
  const starText = (avg) => avg.toFixed(1).replace(/\.0$/, ".0");

  function startRatings() {
    db.collection("ratingAgg").onSnapshot((snap) => {
      Object.keys(AGG).forEach((k) => delete AGG[k]);
      snap.forEach((d) => {
        const v = d.data();
        if (typeof v.sum === "number" && typeof v.count === "number") AGG[d.id] = { sum: v.sum, count: v.count };
      });
      refreshUI();
      if (curRatingPid) renderRatingBlock(curRatingPid);
    }, (err) => console.warn("Kollo: التقييمات مش متاحة", err));
  }

  /* ---------- كارت المنتج: نجوم + "باقي قطع قليلة" ---------- */
  const origCardHTML = window.cardHTML;
  if (typeof origCardHTML === "function") {
    window.cardHTML = function (p, badge) {
      let html = origCardHTML(p, badge);
      const r = avgOf(pidOf(p));
      let extra = "";
      if (r) extra += `<div class="p-rate"><span class="star">★</span> ${starText(r.avg)} <small>(${r.count})</small></div>`;
      if (p.inStock && typeof p._stockCount === "number" && p._stockCount <= LOW) {
        extra += `<div class="p-low">باقي ${p._stockCount} بس</div>`;
      }
      return extra ? html.replace('<div class="price-row">', extra + '<div class="price-row">') : html;
    };
  }

  /* ---------- نافذة المنتج: التقييم ---------- */
  let curRatingPid = null;
  let myRating = 0;
  let rateMsg = "";

  function ensureRatingBlock() {
    let box = $("pmRating");
    if (!box) {
      box = document.createElement("div");
      box.id = "pmRating";
      box.className = "pm-rating";
      const after = $("pmStock");
      after.parentNode.insertBefore(box, after.nextSibling);
    }
    return box;
  }

  const isRealUser = () => KOLLO.user && !KOLLO.user.isAnonymous;

  function renderRatingBlock(pid) {
    const box = ensureRatingBlock();
    box.textContent = "";
    const r = avgOf(pid);
    const line = document.createElement("div");
    line.className = "rt-avg";
    line.textContent = r ? `★ ${starText(r.avg)} من 5 (${r.count} تقييم)` : "لسه مفيش تقييمات للمنتج ده";
    box.appendChild(line);

    const row = document.createElement("div");
    row.className = "rt-row";
    const lab = document.createElement("span");
    lab.className = "rt-lab";
    lab.textContent = myRating ? "تقييمك:" : "قيّم المنتج:";
    row.appendChild(lab);
    for (let i = 1; i <= 5; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "rt-star" + (i <= myRating ? " on" : "");
      b.textContent = "★";
      b.setAttribute("aria-label", i + " من 5");
      b.addEventListener("click", () => submitRating(pid, i));
      row.appendChild(b);
    }
    box.appendChild(row);
    const msg = document.createElement("div");
    msg.className = "rt-msg";
    msg.textContent = rateMsg;
    box.appendChild(msg);
  }

  async function loadMyRating(pid) {
    myRating = 0;
    if (!isRealUser()) return;
    try {
      const d = await db.collection("ratings").doc(pid + "_" + KOLLO.user.uid).get();
      if (d.exists && curRatingPid === pid) {
        myRating = d.data().stars || 0;
        renderRatingBlock(pid);
      }
    } catch (e) { /* مش مشكلة */ }
  }

  async function submitRating(pid, stars) {
    if (!isRealUser()) {
      rateMsg = "سجّل دخول من زر (حسابي) الأول عشان تقيّم.";
      renderRatingBlock(pid);
      return;
    }
    const uid = KOLLO.user.uid;
    const rRef = db.collection("ratings").doc(pid + "_" + uid);
    const aRef = db.collection("ratingAgg").doc(pid);
    try {
      await db.runTransaction(async (tx) => {
        const r = await tx.get(rRef);
        const a = await tx.get(aRef);
        const old = r.exists ? Number(r.data().stars) || 0 : 0;
        const ag = a.exists ? a.data() : { sum: 0, count: 0 };
        tx.set(rRef, { pid: pid, uid: uid, stars: stars, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
        tx.set(aRef, { sum: ag.sum - old + stars, count: ag.count + (r.exists ? 0 : 1) });
      });
      myRating = stars;
      rateMsg = "شكراً على تقييمك ✓";
    } catch (e) {
      console.warn("Kollo: التقييم فشل", e);
      rateMsg = "معرفناش نسجّل التقييم دلوقتي، جرب تاني.";
    }
    renderRatingBlock(pid);
  }

  const origOpenProduct = window.openProduct;
  if (typeof origOpenProduct === "function") {
    window.openProduct = function (id) {
      origOpenProduct(id);
      const pid = String(id);
      curRatingPid = pid;
      myRating = 0;
      rateMsg = "";
      renderRatingBlock(pid);
      loadMyRating(pid);
    };
  }
  const origCloseProduct = window.closeProduct;
  if (typeof origCloseProduct === "function") {
    window.closeProduct = function () { curRatingPid = null; origCloseProduct(); };
  }

  window.addEventListener("kollo-auth", () => { if (curRatingPid) { rateMsg = ""; loadMyRating(curRatingPid); renderRatingBlock(curRatingPid); } });

  /* ---------- تشغيل ---------- */
  function boot() { applyStock(); startStock(); startRatings(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 0));
  else setTimeout(boot, 0);
})();
