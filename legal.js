// ============================================================
//  بيانات البائع القانونية (من لوحة الطلبات): merchants/{kollo|malath|dorra}
//  بتظهر في فوتر الموقع وصفحتي الخصوصية والاسترجاع. اللي مش مكتوب مش بيظهر.
// ============================================================
(function () {
  "use strict";
  const NAMES = { kollo: "كلو بحسابو", malath: "ملاذ", dorra: "درة" };
  const FIELDS = [["legalName", "الاسم القانوني"], ["address", "العنوان"], ["phone", "التليفون"], ["email", "البريد الإلكتروني"], ["commercialRegister", "رقم السجل التجاري"], ["taxCard", "رقم البطاقة الضريبية"]];
  const boxes = ["legalFooter", "legalSellers"].map((i) => document.getElementById(i)).filter(Boolean);
  if (!boxes.length || typeof firebaseConfig === "undefined" || !window.firebase || !firebase.firestore) return;
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
      if (typeof APP_CHECK_SITE_KEY === "string" && APP_CHECK_SITE_KEY && firebase.appCheck) firebase.appCheck().activate(APP_CHECK_SITE_KEY, true);
    }
  } catch (e) { return; }
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  // بيانات البائع نصوص بس، فـ١٠ دقايق كاش فيها مفيش أي ضرر للعميل
  const LS_M = "kollo_merchants_v1";
  const M_MS = 10 * 60 * 1000;
  function draw(items) {
    if (!items || !items.length) return;
    boxes.forEach((box) => {
      box.textContent = "";
      box.appendChild(el("h3", "legal-h", "بيانات البائع"));
      items.forEach(([name, rows]) => {
        const c = el("div", "legal-card");
        c.appendChild(el("strong", "", name));
        rows.forEach(([l, v]) => { const p = el("p", "", l + ": "); p.appendChild(el("span", "", v)); c.appendChild(p); });
        box.appendChild(c);
      });
      box.hidden = false;
    });
  }
  try {
    const hit = JSON.parse(localStorage.getItem(LS_M) || "null");
    if (hit && hit.at && Date.now() - hit.at < M_MS && Array.isArray(hit.items)) { draw(hit.items); return; }
  } catch (e) {}
  firebase.firestore().collection("merchants").get().then((snap) => {
    const items = [];
    ["kollo", "malath", "dorra"].forEach((id) => {
      const d = snap.docs.find((x) => x.id === id);
      const v = d ? d.data() || {} : {};
      const rows = FIELDS.filter(([k]) => String(v[k] || "").trim()).map(([k, l]) => [l, String(v[k]).trim().slice(0, 300)]);
      if (rows.length) items.push([NAMES[id], rows]);
    });
    try { localStorage.setItem(LS_M, JSON.stringify({ at: Date.now(), items: items })); } catch (e) {}
    draw(items);
  }).catch(() => {});
})();
