// ============================================================
//  المخزون + تقييم النجوم — كلو بحسابو
//  الملف ده بيضيف للمتجر:
//   1) المخزون: كل منتج ليه عدد في قاعدة البيانات. كل طلب بينقّص العدد،
//      ولما العدد يوصل صفر المنتج بيظهر "غير متوفر حالياً" لحد ما تزوّد العدد
//      من لوحة الأدمن (تبويب المخزون).
//   2) تقييم المنتجات بالنجوم (1 لـ 5) — متاح بس للي اشترى المنتج واستلم طلبه.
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
  const ACCESS = {};         // { "11": true/false } العميل ده اشترى المنتج واستلمه ولا لأ (بيتعرف من قاعدة البيانات)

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

    if (ACCESS[pid]) {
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
    } else {
      const lock = document.createElement("div");
      lock.className = "rt-lock";
      lock.textContent = ACCESS[pid] === undefined
        ? "بنراجع إمكانية التقييم..."
        : "التقييم متاح للي اشتروا المنتج ده، وبيظهر بعد استلام الطلب.";
      box.appendChild(lock);
    }
    const msg = document.createElement("div");
    msg.className = "rt-msg";
    msg.textContent = rateMsg;
    box.appendChild(msg);
  }

  async function loadMyRating(pid) {
    myRating = 0;
    if (!KOLLO.user) return;
    try {
      const d = await db.collection("ratings").doc(pid + "_" + KOLLO.user.uid).get();
      if (d.exists && curRatingPid === pid) {
        myRating = d.data().stars || 0;
        renderRatingBlock(pid);
      }
    } catch (e) { /* مش مشكلة */ }
  }

  // هل يقدر يقيّم؟ لازم يكون عنده مستند إثبات شراء purchases/{uid}/items/{pid}
  // (بيتسجّل أوتوماتيك من لوحة الأدمن أول ما الطلب يتعلّم "اتسلّم")
  async function loadAccess(pid) {
    if (!KOLLO.user) return;
    let ok = false;
    try {
      const d = await db.collection("purchases").doc(KOLLO.user.uid).collection("items").doc(pid).get();
      ok = d.exists;
    } catch (e) { ok = false; }
    ACCESS[pid] = ok;
    if (curRatingPid === pid) renderRatingBlock(pid);
  }

  // كتابة التقييم نفسه: التقييم + المتوسط + علامة "اتقيّم" على مستند الشراء — كله في عملية واحدة
  async function writeRating(pid, stars) {
    const uid = KOLLO.user.uid;
    const rRef = db.collection("ratings").doc(pid + "_" + uid);
    const aRef = db.collection("ratingAgg").doc(pid);
    const pRef = db.collection("purchases").doc(uid).collection("items").doc(pid);
    await db.runTransaction(async (tx) => {
      const r = await tx.get(rRef);
      const a = await tx.get(aRef);
      const old = r.exists ? Number(r.data().stars) || 0 : 0;
      const ag = a.exists ? a.data() : { sum: 0, count: 0 };
      tx.set(rRef, { pid: pid, uid: uid, stars: stars, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
      tx.set(aRef, { sum: ag.sum - old + stars, count: ag.count + (r.exists ? 0 : 1) });
      tx.set(pRef, { rated: true }, { merge: true });
    });
    ACCESS[pid] = true;
  }

  async function submitRating(pid, stars) {
    if (!KOLLO.user || !ACCESS[pid]) {
      rateMsg = "التقييم متاح بعد ما تستلم المنتج ده في طلب.";
      renderRatingBlock(pid);
      return;
    }
    try {
      await writeRating(pid, stars);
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
      loadAccess(pid);
    };
  }
  const origCloseProduct = window.closeProduct;
  if (typeof origCloseProduct === "function") {
    window.closeProduct = function () { curRatingPid = null; origCloseProduct(); };
  }

  window.addEventListener("kollo-auth", () => {
    Object.keys(ACCESS).forEach((k) => delete ACCESS[k]);
    if (curRatingPid) { rateMsg = ""; loadMyRating(curRatingPid); loadAccess(curRatingPid); renderRatingBlock(curRatingPid); }
    setTimeout(maybeRatePrompt, 1500);
  });

  /* ---------- رسالة "تحب تقيّم المنتج ده؟" بعد الاستلام ----------
     أول ما العميل يفتح الموقع بنشوف لو عنده منتج اتسلّم ولسه متقيّمش ولا قفل رسالته،
     ونظهرله كارت صغير يقيّم منه على طول. مرة واحدة لكل منتج (بيتفتكر على الجهاز + في قاعدة البيانات). */
  const PROMPT_LS = "kollo_rate_prompt_done";
  const promptDoneMap = () => { try { return JSON.parse(localStorage.getItem(PROMPT_LS)) || {}; } catch (e) { return {}; } };
  const markPromptDone = (pid) => { const d = promptDoneMap(); d[pid] = 1; try { localStorage.setItem(PROMPT_LS, JSON.stringify(d)); } catch (e) {} };
  let promptShown = false;
  const productById = (pid) => (typeof PRODUCTS !== "undefined" ? PRODUCTS : []).find((p) => String(p.id) === String(pid));

  async function maybeRatePrompt() {
    if (promptShown || !KOLLO.user) return;
    if (document.documentElement.classList.contains("coming-soon")) return;
    let items = [];
    try {
      const snap = await db.collection("purchases").doc(KOLLO.user.uid).collection("items").limit(50).get();
      snap.forEach((d) => items.push(d.data()));
    } catch (e) { return; }
    const done = promptDoneMap();
    const next = items.find((it) => it && it.pid && it.rated !== true && !done[String(it.pid)] && productById(it.pid));
    if (!next) return;
    promptShown = true;
    showRatePrompt(String(next.pid));
  }

  function showRatePrompt(pid) {
    const p = productById(pid);
    if (!p) return;
    const old = $("ratePrompt");
    if (old) old.remove();
    const card = document.createElement("div");
    card.id = "ratePrompt";
    card.className = "rate-prompt";

    const title = document.createElement("div");
    title.className = "rp-title";
    title.textContent = "تحب تقيّم المنتج ده؟";
    card.appendChild(title);

    const nm = document.createElement("div");
    nm.className = "rp-name";
    nm.textContent = p.name;
    card.appendChild(nm);

    const hint = document.createElement("span");
    hint.className = "rp-hint";

    const row = document.createElement("div");
    row.className = "rp-stars";
    let picked = 0;
    const paintRow = () => row.querySelectorAll("button").forEach((b) => b.classList.toggle("on", Number(b.dataset.s) <= picked));
    for (let i = 1; i <= 5; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.s = i;
      b.textContent = "★";
      b.setAttribute("aria-label", i + " من 5");
      b.addEventListener("click", async () => {
        picked = i;
        paintRow();
        row.querySelectorAll("button").forEach((x) => (x.disabled = true));
        try {
          await writeRating(pid, i);
          markPromptDone(pid);
          card.textContent = "";
          const th = document.createElement("div");
          th.className = "rp-title";
          th.textContent = "شكراً على تقييمك ✓";
          card.appendChild(th);
          setTimeout(() => { const c = $("ratePrompt"); if (c) c.remove(); }, 1800);
        } catch (e) {
          console.warn("Kollo: التقييم فشل", e);
          row.querySelectorAll("button").forEach((x) => (x.disabled = false));
          hint.textContent = "معرفناش نسجّل التقييم، جرب تاني.";
        }
      });
      row.appendChild(b);
    }
    card.appendChild(row);

    const foot = document.createElement("div");
    foot.className = "rp-foot";
    const later = document.createElement("button");
    later.type = "button";
    later.className = "rp-later";
    later.textContent = "مش دلوقتي";
    later.addEventListener("click", () => { markPromptDone(pid); card.remove(); });
    foot.appendChild(later);
    foot.appendChild(hint);
    card.appendChild(foot);

    document.body.appendChild(card);
  }

  /* ---------- تشغيل ---------- */
  function boot() { applyStock(); startStock(); startRatings(); setTimeout(maybeRatePrompt, 2500); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 0));
  else setTimeout(boot, 0);
})();
