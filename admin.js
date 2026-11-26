// ============================================================
//  لوحة الطلبات — كله بحسابو
//  بتعرض كل الطلبات مباشرة (أي طلب جديد يظهر لوحده) وتخلّيك
//  تغيّر حالته. مفيش حاجة هنا محتاجة تتعدل.
// ============================================================

(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  // لو الإعدادات لسه فاضية
  if (typeof firebaseConfig === "undefined" || !firebaseConfig.apiKey || firebaseConfig.apiKey === "PASTE_HERE") {
    $("bootMsg").textContent = "لسه محطتش بيانات مشروعك في firebase-config.js — راجع الخطوة 4 في الدليل.";
    return;
  }

  firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth();
  const db = firebase.firestore();

  const STATUS_AR = { new: "جديد", confirmed: "اتأكد", shipping: "في التوصيل", delivered: "اتسلّم", canceled: "ملغي" };
  const STATUS_ORDER = ["new", "confirmed", "shipping", "delivered", "canceled"];
  const money = (n) => `${Number(n || 0).toLocaleString("en-US")} ج`;
  let filter = "all";
  let orders = [];
  let unsubscribe = null;

  /* ---------- دخول ---------- */
  auth.onAuthStateChanged((u) => {
    $("bootMsg").hidden = true;
    const isAdmin = !!u && Array.isArray(ADMIN_UIDS) && ADMIN_UIDS.includes(u.uid);
    $("loginBox").hidden = isAdmin;
    $("panel").hidden = !isAdmin;
    $("notAdmin").hidden = true;
    if (isAdmin) startLive();
    else {
      if (unsubscribe) { unsubscribe(); unsubscribe = null; }
      if (u) { $("myUid").textContent = u.uid; $("notAdmin").hidden = false; }
    }
  });

  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("loginErr").hidden = true;
    try {
      await auth.signInWithEmailAndPassword($("lgEmail").value.trim(), $("lgPass").value);
    } catch (err) {
      $("loginErr").textContent = "الإيميل أو الباسورد غلط، أو الحساب مش موجود. اعمل حسابك من زر (حسابي) في الموقع الأول.";
      $("loginErr").hidden = false;
    }
  });
  $("logoutBtn").addEventListener("click", () => auth.signOut());

  /* ---------- تنبيه الطلبات الجديدة ---------- */
  let firstSnap = true;
  let titleTimer = null;
  let audioOk = false;
  document.addEventListener("click", () => (audioOk = true), { once: true });

  function beep() {
    if (!audioOk) return;   // المتصفح بيمنع الصوت قبل أول كليك على الصفحة
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.18, 0.36].forEach((t) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.frequency.value = 880; o.type = "sine";
        g.gain.setValueAtTime(0.18, ctx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.16);
        o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.17);
      });
    } catch (e) {}
  }

  function flashTitle() {
    if (titleTimer) return;
    const orig = document.title;
    let on = false;
    titleTimer = setInterval(() => {
      document.title = (on = !on) ? "🔔 طلب جديد! | كله بحسابو" : orig;
    }, 1000);
    const stop = () => { clearInterval(titleTimer); titleTimer = null; document.title = orig; };
    setTimeout(stop, 30000);
    document.addEventListener("click", stop, { once: true });
  }

  function notifyNew(o) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `<b>طلب جديد!</b> ${o.name || "عميل"} — ${money(o.total)}`;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add("show"), 30);
    setTimeout(() => { toast.classList.remove("show"); setTimeout(() => toast.remove(), 400); }, 7000);
    toast.addEventListener("click", () => { filter = "new"; render(); toast.remove(); });
    beep();
    flashTitle();
  }

  /* ---------- متابعة الطلبات لحظة بلحظة ---------- */
  function startLive() {
    if (unsubscribe) return;
    unsubscribe = db.collection("orders").orderBy("createdAt", "desc").limit(200)
      .onSnapshot((snap) => {
        if (!firstSnap) {
          snap.docChanges().forEach((ch) => { if (ch.type === "added") notifyNew(ch.doc.data()); });
        }
        firstSnap = false;
        orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        render();
      }, (err) => {
        console.warn(err);
        $("ordersList").innerHTML = `<div class="empty">مقدرناش نقرأ الطلبات. لو لسه مخلصتش خطوة القواعد (رقم 6 في الدليل) خلّصها.</div>`;
      });
  }

  /* ---------- الرسم ---------- */
  function render() {
    const newOnes = orders.filter((o) => o.status === "new").length;
    $("newCount").textContent = newOnes ? `(${newOnes} جديد)` : "";

    const counts = { all: orders.length };
    STATUS_ORDER.forEach((s) => (counts[s] = orders.filter((o) => o.status === s).length));
    $("filters").innerHTML = [`<button data-f="all" class="${filter === "all" ? "on" : ""}">الكل (${counts.all})</button>`]
      .concat(STATUS_ORDER.map((s) => `<button data-f="${s}" class="${filter === s ? "on" : ""}">${STATUS_AR[s]} (${counts[s]})</button>`))
      .join("");
    $("filters").querySelectorAll("button").forEach((b) =>
      b.addEventListener("click", () => { filter = b.dataset.f; render(); })
    );

    const shown = filter === "all" ? orders : orders.filter((o) => o.status === filter);
    if (!shown.length) {
      $("ordersList").innerHTML = `<div class="empty">مفيش طلبات هنا. أول ما حد يطلب من الموقع وهو مسجل دخول، طلبه هيظهر لوحده.</div>`;
      return;
    }

    $("ordersList").innerHTML = shown.map((o) => {
      const when = o.createdAt ? o.createdAt.toDate().toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "...";
      const items = (o.items || []).map((i) =>
        `<div>• ${i.name}${i.size ? ` (المقاس: ${i.size})` : ""} × ${i.qty} = ${money(i.price * i.qty)}${i.vendor ? ` — المورّد: ${i.vendor}` : ""}</div>`
      ).join("");
      const opts = STATUS_ORDER.map((s) => `<option value="${s}" ${o.status === s ? "selected" : ""}>${STATUS_AR[s]}</option>`).join("");
      return `<div class="order">
        <div class="order-head">
          <span class="st st-${o.status}">${STATUS_AR[o.status] || o.status}</span>
          <span class="name">${o.name || ""}</span>
          <span class="when">${when}</span>
          <span class="total">${money(o.total)}</span>
        </div>
        <div class="order-items">${items}</div>
        <div class="order-meta">
          تليفون: <a href="tel:${o.phone}">${o.phone}</a> · المنطقة: ${o.area}${o.slotText ? ` · الميعاد: ${o.slotText}` : ""}<br>
          العنوان: ${o.address}${o.notes ? `<br>ملاحظات: ${o.notes}` : ""}<br>
          الدفع: ${o.payLabel || ""} · المنتجات: ${money(o.subtotal)}${o.discount ? ` · خصم (${o.coupon}): ${money(o.discount)}` : ""} · التوصيل: ${o.deliveryFree ? "مجاني" : money(o.delivery)}
        </div>
        <div class="order-foot">
          <select data-id="${o.id}">${opts}</select>
          <a class="btn" href="https://wa.me/2${o.phone}" target="_blank" rel="noopener">كلّم العميل واتساب</a>
        </div>
      </div>`;
    }).join("");

    $("ordersList").querySelectorAll("select").forEach((sel) =>
      sel.addEventListener("change", async () => {
        sel.disabled = true;
        try {
          await db.collection("orders").doc(sel.dataset.id).update({ status: sel.value });
        } catch (err) {
          console.warn(err);
          alert("مقدرناش نحفظ الحالة، جرب تاني");
        }
        sel.disabled = false;
      })
    );
  }
})();
