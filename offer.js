// ============================================================
//  عرض كلو باكج — كلو بحسابو
//  العميل اللي بيسجل حساب جديد بيظهرله مرة واحدة نافذة فيها باكج بسعر خاص (لفترة محدودة).
//  "هاخد العرض" بيضيف الباكج للسلة، و"لا مش هاخد" بيقفل النافذة ومبتظهرش تاني لنفس الحساب.
//  الإعدادات كلها في PACKAGE_OFFER جوه products.js. مفيش حاجة هنا محتاجة تتعدل.
// ============================================================
(function () {
  "use strict";
  if (typeof PACKAGE_OFFER === "undefined" || !PACKAGE_OFFER) return;
  const C = PACKAGE_OFFER;
  const $ = (id) => document.getElementById(id);

  const endDate = () => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(C.endsAt || "");
    return m ? new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59) : null;
  };
  const active = () => {
    if (!C.active) return false;
    const e = endDate();
    return !e || Date.now() <= e.getTime();
  };
  const contents = () => (C.items || []).map((i) => `${i.qty} × ${i.name}`).join(" + ");

  /* ---------- منتج الباكج: بيتباع بس والعرض شغال ---------- */
  const pkg = {
    id: C.id, category: "package", name: `${C.name} (${contents()})`,
    price: C.price, oldPrice: C.oldPrice || 0, emoji: "🎁", image: C.image || "", images: C.image ? [C.image] : [],
    badge: "عرض", desc: C.tagline || "", details: "", features: (C.items || []).map((i) => `${i.qty} × ${i.name}`), specs: [],
    _isPackage: true
  };
  Object.defineProperty(pkg, "inStock", { get: active, set() {}, enumerable: true });
  PRODUCTS.push(pkg);

  // الباكج مبيظهرش في قوائم المنتجات ولا البحث، بيتباع من النافذة بس
  const origRender = window.renderProducts;
  window.renderProducts = function () {
    origRender.apply(this, arguments);
    document.querySelectorAll(`#productsGrid [data-add="${C.id}"]`).forEach((b) => { const c = b.closest(".card"); if (c) c.remove(); });
    const g = $("productsGrid");
    if (g && $("emptyMsg") && !g.children.length && $("emptyMsg").hidden) $("emptyMsg").hidden = false;
  };

  /* ---------- النافذة ---------- */
  let modal = null;
  function build() {
    modal = document.createElement("div");
    modal.className = "modal pkg-modal";
    modal.hidden = true;
    modal.innerHTML = `
      <div class="modal-box pkg-box" role="dialog" aria-modal="true" aria-labelledby="pkgTitle">
        <button class="icon-btn modal-close" id="pkgX" aria-label="إغلاق">✕</button>
        <p class="pkg-kicker" id="pkgKicker"></p>
        <h2 id="pkgTitle"></h2>
        <ul class="pkg-list" id="pkgList"></ul>
        <div class="pkg-price"><b id="pkgPrice"></b><s id="pkgOld"></s></div>
        <p class="pkg-end" id="pkgEnd"></p>
        <div class="pkg-actions">
          <button type="button" class="btn-whats" id="pkgYes">هاخد العرض</button>
          <button type="button" class="fata-skip" id="pkgNo">لا مش هاخد</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    const close = () => { modal.hidden = true; };
    $("pkgX").addEventListener("click", close);
    $("pkgNo").addEventListener("click", close);
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) close(); });
    $("pkgYes").addEventListener("click", () => {
      close();
      if (active()) addToCart(C.id, 1, "", true);
    });
  }
  function show() {
    if (!active()) return;
    if (!modal) build();
    $("pkgKicker").textContent = C.tagline || "عرض لفترة محدودة";
    $("pkgTitle").textContent = C.name;
    $("pkgList").innerHTML = "";
    (C.items || []).forEach((i) => {
      const li = document.createElement("li");
      li.textContent = `${i.qty} × ${i.name}`;
      $("pkgList").appendChild(li);
    });
    $("pkgPrice").textContent = money(C.price);
    $("pkgOld").textContent = C.oldPrice ? money(C.oldPrice) : "";
    const e = endDate();
    $("pkgEnd").textContent = e ? `العرض شغال لحد ${e.getDate()}/${e.getMonth() + 1}/${e.getFullYear()} بس` : "";
    const acc = $("accountModal");
    if (acc) acc.hidden = true;
    modal.hidden = false;
  }
  window.showPackageOffer = show;   // للتجربة

  /* ---------- مين يظهرله: الحساب الجديد بس، مرة واحدة ---------- */
  if (typeof STORE !== "undefined" && STORE.comingSoon) return;   // وقت صفحة "قريباً" مفيش نافذة
  if (!(window.firebase && firebase.auth)) return;
  firebase.auth().onAuthStateChanged((u) => {
    if (!u || u.isAnonymous || !active()) return;
    const m = u.metadata || {};
    const created = Date.parse(m.creationTime || ""), last = Date.parse(m.lastSignInTime || "");
    const fresh = created && last && Math.abs(last - created) < 120000 && Date.now() - created < 600000;   // اتعمل من أقل من 10 دقايق
    if (!fresh) return;
    const key = `kollo_pkg_${C.version}_${u.uid}`;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, "1"); } catch (e) { return; }
    setTimeout(show, 900);
  });
})();
