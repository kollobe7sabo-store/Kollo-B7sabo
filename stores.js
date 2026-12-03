// ============================================================
//  المتاجر الشريكة (ملاذ) — كلو بحسابو
//  الملف ده بيضيف:
//   1) صفحة لكل متجر شريك (من تحت "تسوق بالبراند") ولينك مباشر ?store=malaz
//   2) علامة المتجر على كل طلب (store) وعلى كل صنف جواه
//  إعدادات المتاجر ومنتجاتها كلها في products.js. مفيش حاجة هنا محتاجة تتعدل.
// ============================================================
(function () {
  "use strict";
  if (typeof STORES === "undefined" || !STORES.length) return;
  const $ = (id) => document.getElementById(id);
  const byName = (n) => STORES.find((s) => s.name === n);
  const storeOfProduct = (p) => (p && p.store) || "kollo";

  /* ---------- علامة المتجر على الطلب ---------- */
  if (window.KOLLO && KOLLO.saveOrder) {
    const orig = KOLLO.saveOrder;
    KOLLO.saveOrder = function (order) {
      const items = (order.items || []).map((i) => ({ ...i, store: storeOfProduct(PRODUCTS.find((p) => p.id === i.id)) }));
      const set = new Set(items.map((i) => i.store));
      const store = set.size === 1 ? [...set][0] : "mixed";   // kollo | malaz | mixed
      return orig.call(KOLLO, { ...order, items, store });
    };
  }

  /* ---------- صفحة المتجر ---------- */
  function storeLink(s) {
    return location.origin + location.pathname + "?store=" + s.id;
  }
  function decorate() {
    const old = $("storeBanner");
    if (old) old.remove();
    if (typeof view === "undefined" || view.type !== "brand") return;
    const s = byName(view.name);
    if (!s) return;
    $("listTitle").textContent = s.name;
    $("listSub").hidden = true;
    const b = document.createElement("div");
    b.id = "storeBanner";
    b.className = "store-banner";
    const logo = document.createElement("img");
    logo.src = s.logo; logo.alt = s.name; logo.width = 72; logo.height = 72;
    const txt = document.createElement("div");
    txt.className = "sb-txt";
    const l1 = document.createElement("strong"); l1.textContent = s.cobrand;
    const l2 = document.createElement("span"); l2.textContent = s.sub || "";
    txt.append(l1, l2);
    const cp = document.createElement("button");
    cp.type = "button"; cp.className = "sb-copy"; cp.textContent = "انسخ لينك المتجر";
    cp.addEventListener("click", () => {
      const done = () => { cp.textContent = "اتنسخ ✓"; setTimeout(() => (cp.textContent = "انسخ لينك المتجر"), 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(storeLink(s)).then(done, () => prompt("انسخ اللينك:", storeLink(s)));
      else prompt("انسخ اللينك:", storeLink(s));
    });
    b.append(logo, txt, cp);
    $("listView").querySelector(".list-head").after(b);
  }
  const origRender = window.renderProducts;
  window.renderProducts = function () {
    origRender.apply(this, arguments);
    decorate();
  };

  /* ---------- اللينك المباشر ---------- */
  const q = new URLSearchParams(location.search).get("store");
  const target = q && STORES.find((s) => s.id === q.toLowerCase());
  if (target) openList({ type: "brand", name: target.name });
})();
