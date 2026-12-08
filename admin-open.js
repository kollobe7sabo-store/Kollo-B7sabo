// ============================================================
//  شريط «افتح الستور» في لوحة الطلبات — كلو بحسابو
//  بيفتح الستور للزوار في نفس اللحظة من غير رفع أي ملف ولا نشر كود:
//  بيكتب siteSettings/store = { open: true }، وصفحة «قريباً» بتراقب المستند ده
//  وبتفتح الستور على طول. «اقفل الستور» بترجّع صفحة «قريباً» لأي زائر جديد أو أي حد عمل تحديث.
//  الأدمن بس اللي بيقدر يكتب المستند ده (قواعد Firestore: siteSettings كتابة للأدمن).
// ============================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const two = (n) => (n < 10 ? "0" + n : "" + n);
  const fmt = (d) => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} · ${d.getHours()}:${two(d.getMinutes())}`;
  let db = null, started = false, bound = false;

  function init() {
    if (started) return true;
    if (typeof firebaseConfig === "undefined" || !window.firebase || !firebase.firestore) return false;
    try { if (!firebase.apps.length) firebase.initializeApp(firebaseConfig); } catch (e) {}
    db = firebase.firestore();
    started = true;
    return true;
  }

  function paint(open, at) {
    const bar = $("openBar");
    if (!bar) return;
    const launch = (typeof STORE !== "undefined" && STORE.launchAt) ? new Date(STORE.launchAt) : null;
    bar.hidden = false;
    bar.className = "open-bar" + (open ? " is-open" : "");
    bar.innerHTML = open
      ? `<div class="ob-txt"><b>الستور مفتوح للزوار</b><span>${at ? "اتفتح: " + fmt(at) : "شغال عادي"}</span></div>
         <button type="button" class="ob-btn ob-off" id="obClose">اقفل الستور</button>`
      : `<div class="ob-txt"><b>الستور مقفول دلوقتي</b><span>الزوار بيشوفوا صفحة «قريباً»${launch ? " · الافتتاح " + fmt(launch) : ""}</span></div>
         <button type="button" class="ob-btn ob-on" id="obOpen">افتح الستور دلوقتي</button>`;
    const o = $("obOpen"), c = $("obClose");
    if (o) o.addEventListener("click", () => set(true));
    if (c) c.addEventListener("click", () => set(false));
  }

  async function set(open) {
    if (!init()) return;
    const msg = open
      ? "تفتح الستور للزوار دلوقتي؟ صفحة «قريباً» هتقفل على طول من غير رفع أي ملف."
      : "تقفل الستور؟ الزوار الجدد هيرجعوا يشوفوا صفحة «قريباً».";
    if (!confirm(msg)) return;
    const btns = [$("obOpen"), $("obClose")].filter(Boolean);
    btns.forEach((b) => { b.disabled = true; });
    try {
      await db.collection("siteSettings").doc("store").set({
        open: !!open,
        at: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    } catch (e) {
      console.warn("Kollo open:", e && e.code);
      alert("مش قادر أعدّل حالة الستور. اتأكد إنك داخل بحساب الأدمن والنت شغال، وجرب تاني.");
      btns.forEach((b) => { b.disabled = false; });
    }
  }

  function watch() {
    if (!init() || bound) return;
    bound = true;
    db.collection("siteSettings").doc("store").onSnapshot((d) => {
      const v = d.exists ? d.data() : {};
      const at = v.at && v.at.toDate ? v.at.toDate() : null;
      paint(v.open === true, at);
    }, (e) => {
      console.warn("Kollo open:", e && e.code);
      const bar = $("openBar");
      if (bar) { bar.hidden = false; bar.className = "open-bar"; bar.innerHTML = '<div class="ob-txt"><b>مش قادر أقرأ حالة الستور</b><span>اتأكد من النت أو من قواعد Firestore</span></div>'; }
    });
  }

  if (typeof firebase !== "undefined" && firebase.auth) {
    firebase.auth().onAuthStateChanged((u) => { if (u) watch(); });
  }
})();
