// ============================================================
//  لوحة الأدمن: أقسام الرئيسية — كلو بحسابو
//  مفتاح تشغيل/إيقاف قسم "حاجات حلوة" في الرئيسية.
//  الحالة بتتخزن في Firebase:  siteSettings/home  { sweet: true|false }
//  محتاجة قاعدة Firestore دي متنشورة (انشر القواعد الأول، بعدين ارفع الملفات):
//    match /siteSettings/{id} { allow read: if true; allow write: if isAdmin(); }
//  لو القواعد مش متنشورة، المفتاح هيقولك كده ومش هيحفظ.
// ============================================================

(function () {
  "use strict";
  if (typeof firebaseConfig === "undefined" || !firebaseConfig.apiKey || firebaseConfig.apiKey === "PASTE_HERE") return;

  const $ = (id) => document.getElementById(id);
  const db = firebase.firestore();
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };

  let cur = null;        // null = لسه مش معروف
  let loadErr = "";
  let busy = false;
  let started = false;

  const sweetProducts = () => (typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS)
    ? PRODUCTS.filter((p) => p && p.category === "sweet")
    : []);

  function card(title, tagText, tagCls) {
    const c = el("div", "order");
    const head = el("div", "order-head");
    head.appendChild(el("span", "name", title));
    if (tagText) head.appendChild(el("span", tagCls || "chip chip-ok", tagText));
    c.appendChild(head);
    return c;
  }

  function render() {
    const box = $("homeView");
    if (!box) return;
    box.textContent = "";
    box.appendChild(el("h2", "sec-title", "أقسام الرئيسية"));

    /* --- اقتراحاتنا --- */
    const a = card("اقتراحاتنا", "شغال دايماً", "chip chip-ok");
    a.appendChild(el("p", "order-meta", "صف بيتحسب في المتصفح لكل عميل لوحده: المحفوظات، بعدها المنتجات اللي اتفتحت ومطلبتش، بعدها نفس البراند أو القسم، وفي الآخر منتجات عشوائية لأي حد جديد. اللي اشتُرِي قبل كده مش بيظهر فيه. مش محتاج أي إعداد."));
    box.appendChild(a);

    /* --- حاجات حلوة --- */
    const b = card("حاجات حلوة", cur === true ? "ظاهر" : cur === false ? "مخفي" : "؟", cur === true ? "chip chip-ok" : "chip");
    b.appendChild(el("p", "order-meta", "قسم تاني تحت اقتراحاتنا. بيقرا منتجات قسم \"حاجات حلوة\" بس، ولو القسم فاضي مبيظهرش في الموقع خالص (ولا حتى عنوانه)."));

    const items = sweetProducts();
    const line = el("div", "order-meta");
    line.appendChild(el("b", "", "منتجات القسم دلوقتي: " + items.length));
    b.appendChild(line);
    if (items.length) {
      const list = el("div", "order-items");
      list.textContent = items.slice(0, 12).map((p) => p.name).join(" • ") + (items.length > 12 ? " • ..." : "");
      b.appendChild(list);
    } else {
      b.appendChild(el("p", "order-meta", "القسم فاضي. ضيف المنتجات الأول (من تبويب \"المنتجات\" أو من ملف products.js بـ category: \"sweet\") وبعدين افتح القسم."));
    }

    const foot = el("div", "order-foot");
    const btn = el("button", cur === true ? "btn" : "btn btn-main", cur === true ? "اقفل القسم" : "افتح القسم");
    btn.type = "button";
    btn.disabled = busy || cur === null;
    btn.addEventListener("click", toggle);
    foot.appendChild(btn);
    const msg = el("span", "order-meta", busy ? "بنحفظ..." : loadErr ? loadErr : "");
    foot.appendChild(msg);
    b.appendChild(foot);
    box.appendChild(b);

    if (cur === null && !busy) {
      const note = el("p", "order-meta", "بنقرا الحالة من Firebase... لو الرسالة دي فضلت واقفة، يبقى قاعدة siteSettings لسه مش متنشورة في قواعد Firestore.");
      box.appendChild(note);
    }
  }

  async function load() {
    loadErr = "";
    try {
      const d = await db.collection("siteSettings").doc("home").get();
      const v = d && d.exists ? (d.data() || {}) : {};
      cur = v.sweet === true;
    } catch (e) {
      cur = null;
      loadErr = "مقدرناش نقرا الحالة. اتأكد إن قاعدة siteSettings متنشورة في قواعد Firestore.";
    }
    render();
  }

  async function toggle() {
    if (busy || cur === null) return;
    busy = true;
    render();
    const next = cur !== true;
    try {
      await db.collection("siteSettings").doc("home").set(
        { sweet: next, updatedAt: firebase.firestore.FieldValue.serverTimestamp() },
        { merge: true }
      );
      cur = next;
      loadErr = next ? "اتفتح ✓ القسم هيظهر في الرئيسية على طول (بعد تحديث الصفحة عند العميل)." : "اتقفل ✓ القسم مش هيظهر في الرئيسية.";
    } catch (e) {
      loadErr = "مقدرناش نحفظ. اتأكد إن قاعدة siteSettings متنشورة في قواعد Firestore الأول.";
    }
    busy = false;
    render();
  }

  window.KOLLO_ADMIN_HOME = {
    show: function () {
      render();
      if (!started) { started = true; load(); }
    }
  };
})();
