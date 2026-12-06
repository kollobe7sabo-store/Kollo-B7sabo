// ============================================================
//  لوحة الطلبات — المحاسبة (عرض بس)
//  التقسيمة نفسها بتتعدل من صفحة الحسابات (/hesabat-k7x2m9) وبتتقرا من
//  acctSettings/main.bands. هنا بنعرض: ملخص الحساب + توزيع الأرباح.
//  الأساس: ربح القطع = (سعر البيع − سعر التكلفة) × الكمية، من الطلبات
//  اللي مش ملغية ومش محذوفة. الخصم من الربح، والتوصيل مش داخل.
// ============================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const DOC = () => firebase.firestore().collection("acctSettings").doc("main");
  const DEFAULT_BANDS = [
    { name: "الرئيس التنفيذي (عمرو)", percent: 22 },
    { name: "المدير التنظيمي", percent: 18 },
    { name: "إعادة استثمار في الشركة", percent: 30 },
    { name: "احتياطي طوارئ", percent: 20 },
    { name: "صدقات لله", percent: 10 }
  ];
  const ACCT_PAGE = "hesabat-k7x2m9";

  function el(tag, cls, txt) { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const money = (n) => r2(n).toLocaleString("en-US", { maximumFractionDigits: 2 }) + " ج";
  const pct = (n) => r2(n).toLocaleString("en-US", { maximumFractionDigits: 2 }) + "%";
  const norm = (arr) => (Array.isArray(arr) && arr.length ? arr : DEFAULT_BANDS)
    .map((b) => ({ name: String((b && b.name) || ""), percent: Number(b && b.percent) || 0 }));
  const totalOf = (arr) => r2(arr.reduce((a, b) => a + (+b.percent || 0), 0));

  let savedBands = null, started = false;
  let costs = null, SUM = null, noCost = {}, base = 0, baseLabel = "";

  function db() { return firebase.firestore(); }

  async function loadBands() {
    try {
      const s = await DOC().get();
      const v = s && s.exists ? (s.data() || {}) : {};
      savedBands = norm(v.bands);
    } catch (e) { console.warn("acct bands", e); savedBands = norm(null); }
  }

  async function loadCosts() {
    costs = {};
    try {
      const snap = await db().collection("catalog").get();
      snap.forEach((d) => { const v = d.data() || {}; const c = Number(v.cost); if (c > 0) costs[String(d.id)] = c; });
    } catch (e) { console.warn("acct costs", e); }
    try {
      const ps = await db().collection("partnerPricing").get();
      ps.forEach((d) => { const v = d.data() || {}; const c = Number(v.cost); if (c > 0 && !costs[String(d.id)]) costs[String(d.id)] = c; });
    } catch (e) { /* مفيش عمولة ملاذ */ }
    return costs;
  }

  function costOf(it, pid) {
    const ic = Number(it && it.cost);
    if (ic > 0) return ic;
    const c = costs && costs[String(pid)];
    return Number(c) > 0 ? Number(c) : 0;
  }

  function calcOrder(o, bag) {
    const items = Array.isArray(o.items) ? o.items : [];
    let sales = 0, cogs = 0, miss = 0, exclSales = 0;
    items.forEach((it) => {
      if (!it) return;
      const pid = it.id != null ? it.id : it.pid;
      const qty = Number(it.qty || it.q || 1) || 1;
      const price = Number(it.price) || 0;
      const c = costOf(it, pid);
      if (!(c > 0)) {
        miss += qty; exclSales += price * qty;
        if (pid != null && bag) bag[String(pid)] = it.name || String(pid);
        return;
      }
      sales += price * qty; cogs += c * qty;
    });
    const disc = Number(o.discount) || 0;
    return { sales: sales, cogs: cogs, disc: disc, p: sales - cogs - disc, miss: miss, exclSales: exclSales };
  }

  function summaryBox(sum) {
    const box = el("div", "acct-sum-box");
    box.appendChild(el("div", "sec-title", "ملخص الحساب"));
    const line = (label, val, cls) => {
      const r = el("div", "asb-row" + (cls ? " " + cls : ""));
      r.appendChild(el("span", "asb-l", label));
      r.appendChild(el("b", "asb-v", val));
      box.appendChild(r);
    };
    line(`إجمالي المبيعات (${sum.orders} طلب)`, money(sum.sales));
    line("تكلفة البضاعة المباعة", "− " + money(sum.cogs));
    line("الخصومات", "− " + money(sum.disc));
    line("صافي ربح القطع", money(sum.profit), "asb-total");
    if (sum.missN) {
      box.appendChild(el("p", "acct-note",
        `الأرقام دي على المنتجات اللي ليها سعر تكلفة بس. ${sum.missN} منتج من غير تكلفة (عدد القطع: ${sum.missQty}، مبيعاتهم ${money(sum.exclSales)}) مستثنى من كل السطور فوق عشان الحساب يطلع مظبوط.`));
    }
    return box;
  }

  function distBox(amount, missN, missQty) {
    const wrap = el("div", "acct-dist");
    wrap.appendChild(el("h3", "acct-h3", "توزيع الأرباح"));
    wrap.appendChild(el("p", "acct-sub", `الأساس: ربح القطع ${money(amount)} — ${baseLabel || "..."} (نفس رقم تبويب الإحصائيات).`));
    wrap.appendChild(el("p", "acct-sub", "ربح القطع = (سعر البيع − سعر التكلفة) × الكمية. الخصم بيتخصم من الربح، والتوصيل مش داخل في الحساب."));
    const list = norm(savedBands);
    if (Math.abs(totalOf(list) - 100) >= 0.005) {
      wrap.appendChild(el("p", "acct-note", `التقسيمة المحفوظة مجموعها ${pct(totalOf(list))} — راجعها في صفحة الحسابات.`));
    }
    const rows = el("div", "acct-bands");
    list.forEach((b) => {
      const row = el("div", "acct-band");
      row.appendChild(el("span", "ab-name", b.name || "من غير اسم"));
      row.appendChild(el("span", "ab-pct", pct(b.percent)));
      row.appendChild(el("b", "ab-val", money((Number(amount) || 0) * b.percent / 100)));
      rows.appendChild(row);
    });
    wrap.appendChild(rows);
    if (missN) {
      const w = el("div", "acct-warn");
      w.appendChild(el("span", "aw-txt", `${missN} منتج من غير سعر تكلفة (عدد القطع: ${missQty}) — مستثنى من الحساب، مش محسوب بتكلفة صفر.`));
      const go = el("button", "btn btn-ghost", "افتح تاب المنتجات");
      go.type = "button";
      go.addEventListener("click", () => {
        const t = document.querySelector('#tabs button[data-tab="catalog"]');
        if (t) t.click();
      });
      w.appendChild(go);
      wrap.appendChild(w);
    }
    const refresh = el("button", "btn btn-ghost", "تحديث الأرباح");
    refresh.type = "button";
    refresh.addEventListener("click", loadAll);
    wrap.appendChild(refresh);
    wrap.appendChild(el("p", "acct-note", `التقسيمة بتتعدل من صفحة الحسابات (/hesabat-k7x2m9) — هنا عرض بس.`));
    return wrap;
  }

  async function loadAll() {
    if (!costs) await loadCosts();
    if (!savedBands) await loadBands();
    const sum = { sales: 0, cogs: 0, disc: 0, profit: 0, exclSales: 0, missQty: 0, missN: 0, orders: 0 };
    noCost = {};
    try {
      let snap;
      try { snap = await db().collection("orders").orderBy("createdAt", "desc").limit(3000).get(); }
      catch (e1) { snap = await db().collection("orders").get(); }
      snap.forEach((d) => {
        const o = d.data() || {};
        if (o.hidden === true || o.deletedAt) return;
        if (o.status === "canceled") return;
        const r = calcOrder(o, noCost);
        sum.sales += r.sales; sum.cogs += r.cogs; sum.disc += r.disc;
        sum.profit += r.p; sum.exclSales += r.exclSales; sum.missQty += r.miss;
        sum.orders += 1;
      });
      sum.missN = Object.keys(noCost).length;
      base = sum.profit;
      baseLabel = `من ${sum.orders} طلب (من غير الملغي ومن غير المحذوف)`;
    } catch (e) {
      console.warn("acct orders", e);
      base = 0;
      baseLabel = "مقدرناش نقرأ الطلبات";
    }
    SUM = sum;
    render();
  }

  function render() {
    const box = $("acctView");
    if (!box) return;
    box.textContent = "";
    if (!SUM) { box.appendChild(el("div", "empty", "بنحسب الأرقام...")); return; }
    box.appendChild(summaryBox(SUM));
    box.appendChild(distBox(SUM.profit, SUM.missN, SUM.missQty));
  }

  // للاستخدام من تبويب الإحصائيات: بنمرر الطلبات ونحسب نفس الأرقام
  function renderInto(host, src) {
    if (!host) return;
    const go = () => {
      const isRows = Array.isArray(src);
      if (!isRows) return;
      const bag = {};
      const sum = { sales: 0, cogs: 0, disc: 0, profit: 0, exclSales: 0, missQty: 0, missN: 0, orders: 0 };
      src.forEach((o) => {
        const r = calcOrder(o, bag);
        sum.sales += r.sales; sum.cogs += r.cogs; sum.disc += r.disc;
        sum.profit += r.p; sum.exclSales += r.exclSales; sum.missQty += r.miss;
        sum.orders += 1;
      });
      sum.missN = Object.keys(bag).length;
      const wrap = el("div", "acct-mini");
      wrap.appendChild(summaryBox(sum));
      const oldBase = baseLabel;
      baseLabel = `من ${sum.orders} طلب (من غير الملغي ومن غير المحذوف)`;
      const d = distBox(sum.profit, sum.missN, sum.missQty);
      d.querySelectorAll("button").forEach((b) => { if (b.textContent === "تحديث الأرباح") b.remove(); });
      wrap.appendChild(d);
      baseLabel = oldBase;
      host.appendChild(wrap);
    };
    if (!costs || !savedBands) { Promise.all([costs ? null : loadCosts(), savedBands ? null : loadBands()]).then(go); return; }
    go();
  }

  window.KOLLO_ADMIN_ACCT = {
    show: function () {
      if (!started) { started = true; loadAll(); return; }
      loadAll();
    },
    bands: () => norm(savedBands),
    renderInto: renderInto,
    total: () => totalOf(norm(savedBands))
  };
})();
