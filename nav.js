// ============================================================
//  الشعار بيرجّع للصفحة الرئيسية — كله بحسابو
//  أي ضغطة على لوجو الستور بترجّعك للرئيسية (من أي صفحة منتجات أو صفحة متجر شريك)
// ============================================================
(function () {
  "use strict";
  const logo = document.querySelector("a.logo");
  if (!logo) return;
  logo.addEventListener("click", (e) => {
    e.preventDefault();
    try { if (location.search) history.replaceState(null, "", location.pathname + location.hash); } catch (err) {}
    if (typeof goHome === "function") goHome();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
})();
