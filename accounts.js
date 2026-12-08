// ============================================================
//  حسابات شركة كلو — صفحة خاصة بعمرو وأحمد (أدمن بس)
//  البيانات في Firestore تحت مجموعات اسمها بتبدأ بـ acct
//  (acctPartners, acctSales, acctExpenses, acctDues, acctTransfers, acctLog, acctSettings)
//  لو الصفحة اتفتحت بـ ?demo=1 أو Firebase مش متظبط: وضع تجريبي
//  بيانات وهمية على الجهاز بس، ومفيش اتصال بأي حاجة.
// ============================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const CFG_OK = typeof firebaseConfig !== "undefined" && firebaseConfig.apiKey && firebaseConfig.apiKey !== "PASTE_HERE";
  const DEMO = !CFG_OK || /[?&]demo=1/.test(location.search);
  const COLLS = { partners: "acctPartners", sales: "acctSales", expenses: "acctExpenses", dues: "acctDues", transfers: "acctTransfers", log: "acctLog" };
  const state = { partners: [], sales: [], expenses: [], dues: [], transfers: [], log: [], settings: { amrPct: 50, cash: {}, bands: null } };
  // تقسيمة أرباح الشركة الافتراضية (بتتعدل من الصفحة وبتتحفظ في acctSettings/main.bands)
  const DEFAULT_BANDS = [
    { name: "الرئيس التنفيذي (عمرو)", percent: 22 },
    { name: "المدير التنظيمي", percent: 18 },
    { name: "إعادة استثمار في الشركة", percent: 30, sub: { name: "حصة العاملين", percent: 10 } },
    { name: "احتياطي طوارئ", percent: 15 },
    { name: "احتياطي قانوني", percent: 5 },
    { name: "صدقات لله", percent: 10 }
  ];
  // تقسيمات قديمة اتغيرت — بنحوّلها للجديدة لوحدها (لو المستخدم عامل تقسيمة بنفسه مش بتتغيّر)
  const LEGACY_BANDS = [
    [
      { name: "الرئيس التنفيذي (عمرو)", percent: 22 },
      { name: "المدير التنظيمي", percent: 18 },
      { name: "إعادة استثمار في الشركة", percent: 30 },
      { name: "احتياطي طوارئ", percent: 20 },
      { name: "صدقات لله", percent: 10 }
    ],
    [
      { name: "الرئيس التنفيذي (عمرو)", percent: 22 },
      { name: "المدير التنظيمي", percent: 18 },
      { name: "إعادة استثمار في الشركة", percent: 30 },
      { name: "احتياطي طوارئ", percent: 5 },
      { name: "احتياطي قانوني", percent: 5 },
      { name: "حصة العاملين", percent: 10 },
      { name: "صدقات لله", percent: 10 }
    ]
  ];
  const sameBands = (a, sig) => Array.isArray(a) && a.length === sig.length &&
    a.every((b, i) => String((b && b.name) || "").trim() === sig[i].name && Math.abs((Number(b && b.percent) || 0) - sig[i].percent) < 0.005);
  const isLegacyBands = (arr) => LEGACY_BANDS.some((sig) => sameBands(arr, sig));
  const subOk = (b) => !b || !b.sub || (Number(b.sub.percent) > 0 && Number(b.sub.percent) <= Number(b.percent));
  let bandsDraft = null, bandsDirty = false, lastNet = 0;
  function normBands(b) {
    const arr = (!Array.isArray(b) || !b.length || isLegacyBands(b)) ? DEFAULT_BANDS : b;
    return arr.map((x) => {
      const o = { name: String((x && x.name) || "").slice(0, 40), percent: Number(x && x.percent) || 0 };
      const sb = x && x.sub;
      if (sb && (String(sb.name || "").trim() || Number(sb.percent) > 0)) o.sub = { name: String(sb.name || "").slice(0, 40), percent: Number(sb.percent) || 0 };
      return o;
    });
  }
  let bandsMigrated = false;
  async function maybeMigrateBands() {
    if (bandsMigrated) return;
    bandsMigrated = true;
    if (DEMO || !isLegacyBands(state.settings.bands)) return;
    try {
      await dbSettings({ bands: normBands(DEFAULT_BANDS) },
        "تحديث التقسيمة الافتراضية: 6 باندات، وحصة العاملين 10% بقت جوه إعادة استثمار في الشركة");
    } catch (e) { console.warn("bands migrate", e); }
  }
  function theBands() { if (!bandsDraft) bandsDraft = normBands(state.settings.bands); return bandsDraft; }
  const bandsTotal = (arr) => r2(arr.reduce((a, b) => a + (+b.percent || 0), 0));
  let me = { email: "", uid: "" };
  // كتالوج المنتجات من المتجر + تعديلات اللوحة (سعر/تكلفة/شريك/قسم)
  const CAT = {};            // { pid: {price, cost, partnerId, sectionId} }
  let ORDERS = [];           // أوردرات الموقع
  let ordersLoaded = false;
  let linkOnlyUnlinked = false, linkTerm = "", grocTerm = "";
  let month = "all";

  /* ---------- أدوات ---------- */
  const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
  function num(v) {
    const s = String(v == null ? "" : v).replace(/[٠-٩]/g, (d) => AR_DIGITS.indexOf(d)).replace(/[٬,\s]/g, "").replace("٫", ".");
    const n = parseFloat(s);
    return isFinite(n) ? n : NaN;
  }
  const r2 = (n) => Math.round(n * 100) / 100;
  const fmt = (n) => (isFinite(n) ? r2(n).toLocaleString("en-US", { maximumFractionDigits: 2 }) : "-");
  const money = (n) => fmt(n) + " ج";
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MONTHS = ["يناير", "فبراير", "مارس", "إبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const monthLabel = (m) => { const [y, mm] = m.split("-"); return MONTHS[+mm - 1] + " " + y; };
  function toast(t) { const el = $("toast"); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 2600); }
  const inMonth = (e) => month === "all" || (e.date || "").startsWith(month);
  const partnerName = (id) => (state.partners.find((p) => p.id === id) || {}).name || "(اتحذف)";
  const partnerById = (id) => state.partners.find((p) => String(p.id) === String(id)) || null;
  const staticProducts = () => (typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS) ? PRODUCTS : []);
  // منتج بالكتالوج + تعديلات اللوحة
  function catalogProduct(p) {
    const c = CAT[String(p.id)] || {};
    return Object.assign({}, p, {
      price: Number(c.price) > 0 ? Number(c.price) : Number(p.price) || 0,
      cost: Number(c.cost) > 0 ? Number(c.cost) : 0,
      partnerId: c.partnerId || "",
      sectionId: c.sectionId || ""
    });
  }
  function customProducts() {
    return Object.keys(CAT).filter((k) => CAT[k] && CAT[k].custom && CAT[k].name)
      .map((k) => ({ id: Number(k) || k, name: CAT[k].name, category: CAT[k].category || "", brand: CAT[k].brand || "", price: CAT[k].price, cost: CAT[k].cost, partnerId: CAT[k].partnerId, sectionId: CAT[k].sectionId, custom: true }));
  }
  const allProducts = () => staticProducts().map(catalogProduct).concat(customProducts());
  const groceryProducts = () => allProducts().filter((p) => p.category === "grocery");
  const isGroceryId = (pid) => { const p = staticProducts().find((x) => String(x.id) === String(pid)); return !!p && p.category === "grocery"; };
  function sectionsOf(partner) {
    const arr = partner && Array.isArray(partner.sections) ? partner.sections : [];
    return arr.map((x, i) => ({ id: String(x.id || "s" + i), name: String(x.name || ""), pct: Number(x.pct) || 0 }));
  }
  function sectionOf(partner, sid) {
    return sectionsOf(partner).find((x) => String(x.id) === String(sid)) || null;
  }
  const METHOD = { cash: "كاش", vodafone: "فودافون كاش", instapay: "إنستاباي", other: "تانية" };
  const WHO = { company: "كاش الشركة", amr: "عمرو", ahmed: "أحمد" };

  /* ---------- طبقة البيانات: Firebase أو تجريبي ---------- */
  let db = null, auth = null, FV = null;
  const LS = "kolloAcctDemo";
  function demoLoad() {
    try { const s = JSON.parse(localStorage.getItem(LS)); if (s) return s; } catch (e) {}
    const d = today(), ym = d.slice(0, 7);
    return {
      partners: [{ id: "p1", name: "ملاذ", pct: 3, vendor: "ملاذ" }, { id: "p2", name: "دُرة", pct: 10, vendor: "" }],
      sales: [
        { id: "s1", kind: "partner", partnerId: "p1", gross: 4200, pct: 3, amount: 126, date: ym + "-01", note: "أسبوع الافتتاح", receivedBy: "amr", method: "vodafone", received: true, ref: "" },
        { id: "s2", kind: "partner", partnerId: "p2", gross: 1800, pct: 10, amount: 180, date: ym + "-02", note: "", receivedBy: "ahmed", method: "cash", received: true, ref: "" },
        { id: "s3", kind: "other", amount: 350, date: ym + "-03", note: "ربح المتجر", receivedBy: "company", received: true }
      ],
      expenses: [{ id: "e1", category: "إعلانات", amount: 120, paidBy: "ahmed", date: ym + "-02", note: "إعلان فيسبوك" }, { id: "e2", category: "تغليف", amount: 60, paidBy: "company", date: ym + "-03", note: "" }],
      transfers: [],
      dues: [{ id: "d1", direction: "forUs", party: "ملاذ", amount: 126, date: ym + "-03", note: "عمولة الأسبوع", paid: false }, { id: "d2", direction: "onUs", party: "مطبعة", amount: 200, date: ym + "-03", note: "", paid: false }],
      log: [], settings: { amrPct: 50, cash: { hand: 500, vodafone: 800, instapay: 300, other: 0 } }
    };
  }
  function demoSave() { localStorage.setItem(LS, JSON.stringify(state)); }

  async function dbAdd(coll, data, logText) {
    const rec = Object.assign({}, data);
    if (DEMO) { rec.id = "d" + Date.now() + Math.floor(Math.random() * 1000); state[coll].push(rec); }
    else { rec.createdAt = FV.serverTimestamp(); rec.by = me.email; await db.collection(COLLS[coll]).add(rec); }
    if (logText) await dbLog("إضافة", logText);
    if (DEMO) { demoSave(); renderAll(); }
  }
  async function dbUpdate(coll, id, patch, logText) {
    if (DEMO) { Object.assign(state[coll].find((x) => x.id === id), patch); }
    else await db.collection(COLLS[coll]).doc(id).update(patch);
    if (logText) await dbLog("تعديل", logText);
    if (DEMO) { demoSave(); renderAll(); }
  }
  async function dbDelete(coll, id, logText) {
    if (DEMO) { state[coll] = state[coll].filter((x) => x.id !== id); }
    else await db.collection(COLLS[coll]).doc(id).delete();
    await dbLog("حذف", logText);
    if (DEMO) { demoSave(); renderAll(); }
  }
  async function dbSettings(patch, logText) {
    Object.assign(state.settings, patch);
    if (DEMO) demoSave(); else await db.collection("acctSettings").doc("main").set(patch, { merge: true });
    await dbLog("تعديل", logText);
    renderAll();
  }
  async function dbLog(action, text) {
    if (DEMO) { state.log.unshift({ id: "l" + Date.now(), action, text, by: "تجريبي", atMs: Date.now() }); demoSave(); return; }
    await db.collection(COLLS.log).add({ action, text, by: me.email, at: FV.serverTimestamp() });
  }
  const guard = (fn) => async (...a) => { try { await fn(...a); } catch (e) { console.error(e); toast(e && e.code === "permission-denied" ? "مفيش صلاحية. اتأكد إن الـ rules اتنشرت" : "حصلت مشكلة، جرب تاني"); } };

  /* ---------- حساب الملخص ---------- */
  function totals() {
    const sales = state.sales.filter(inMonth), exps = state.expenses.filter(inMonth);
    const commissions = sales.filter((s) => s.kind !== "other").reduce((a, s) => a + (+s.amount || 0), 0);
    const grossSales = sales.filter((s) => s.kind !== "other").reduce((a, s) => a + (+s.gross || 0), 0);
    const other = sales.filter((s) => s.kind === "other").reduce((a, s) => a + (+s.amount || 0), 0);
    const expenses = exps.reduce((a, e) => a + (+e.amount || 0), 0);
    const grocery = groceryProfit();
    const net = commissions + other + grocery - expenses;
    const paid = { amr: 0, ahmed: 0, company: 0 };
    exps.forEach((e) => { paid[e.paidBy || "company"] += +e.amount || 0; });
    const c = state.settings.cash || {};
    const cash = ["hand", "vodafone", "instapay", "other"].reduce((a, k) => a + (+c[k] || 0), 0);
    const dues = state.dues.filter((d) => !d.paid);
    const forUs = dues.filter((d) => d.direction === "forUs").reduce((a, d) => a + (+d.amount || 0), 0);
    const onUs = dues.filter((d) => d.direction === "onUs").reduce((a, d) => a + (+d.amount || 0), 0);
    return { sales, exps, commissions, grossSales, other, expenses, grocery, net, paid, cash, forUs, onUs };
  }

  /* ---------- التسوية ---------- */
  function settlement() {
    const h = { amr: 0, ahmed: 0 }, got = { amr: 0, ahmed: 0 }, spent = { amr: 0, ahmed: 0 }, tin = { amr: 0, ahmed: 0 }, tout = { amr: 0, ahmed: 0 };
    let pending = 0;
    state.sales.forEach((x) => {
      if (x.received === false) { pending += +x.amount || 0; return; }
      if (h[x.receivedBy] != null) { h[x.receivedBy] += +x.amount || 0; got[x.receivedBy] += +x.amount || 0; }
    });
    state.expenses.forEach((x) => { if (h[x.paidBy] != null) { h[x.paidBy] -= +x.amount || 0; spent[x.paidBy] += +x.amount || 0; } });
    state.transfers.forEach((x) => {
      if (h[x.from] != null && h[x.to] != null) { h[x.from] -= +x.amount || 0; h[x.to] += +x.amount || 0; tout[x.from] += +x.amount || 0; tin[x.to] += +x.amount || 0; }
    });
    const a = Math.min(100, Math.max(0, +state.settings.amrPct || 0)) / 100;
    const pot = h.amr + h.ahmed;
    const diff = r2(h.amr - pot * a);   // موجب = عمرو معاه زيادة، يدفع لأحمد
    return { h, got, spent, tin, tout, pending, pot, diff, a };
  }
  function renderSettle() {
    const s = settlement(), a = r2(s.a * 100);
    if ($("splitAmr") && document.activeElement !== $("splitAmr")) $("splitAmr").value = a;
    if ($("splitAhmed")) $("splitAhmed").value = r2(100 - a);
    const who = s.diff > 0.005 ? "عمرو يدفع لأحمد" : s.diff < -0.005 ? "أحمد يدفع لعمرو" : "";
    $("settleOut").innerHTML =
      '<div class="settle-main">' + (who ? who + ": <b>" + money(Math.abs(s.diff)) + "</b>" : "التسوية متعادلة <b>✓</b>") + "</div>" +
      table(["", "عمرو", "أحمد"], [
        "<tr><td>قبض (عمولات وإيرادات)</td><td>" + money(s.got.amr) + "</td><td>" + money(s.got.ahmed) + "</td></tr>",
        "<tr><td>دفع من جيبه (مصاريف)</td><td>" + money(s.spent.amr) + "</td><td>" + money(s.spent.ahmed) + "</td></tr>",
        "<tr><td>استلم تحويل</td><td>" + money(s.tin.amr) + "</td><td>" + money(s.tin.ahmed) + "</td></tr>",
        "<tr><td>حوّل للتاني</td><td>" + money(s.tout.amr) + "</td><td>" + money(s.tout.ahmed) + "</td></tr>",
        "<tr><td><b>اللي في إيده دلوقتي</b></td><td><b>" + money(s.h.amr) + "</b></td><td><b>" + money(s.h.ahmed) + "</b></td></tr>",
        "<tr><td>نصيبه من إجمالي اللي في الإيدين (" + a + "% / " + r2(100 - a) + "%)</td><td>" + money(s.pot * s.a) + "</td><td>" + money(s.pot * (1 - s.a)) + "</td></tr>"
      ]) +
      '<p class="muted small">الحساب: اللي في إيد كل واحد = اللي قبضه − اللي دفعه من جيبه ± التحويلات. بعدين الإجمالي بيتقسم بنسبة التقسيم، والفرق هو اللي يتحوّل.</p>';
    $("trTable").innerHTML = table(["التاريخ", "من", "إلى", "المبلغ", "ملاحظة", ""], state.transfers.slice().sort((x, y) => (y.date || "").localeCompare(x.date || "")).map((t) =>
      "<tr><td>" + esc(t.date) + "</td><td>" + esc(WHO[t.from]) + "</td><td>" + esc(WHO[t.to]) + "</td><td><b>" + money(t.amount) + '</b></td><td class="note">' + esc(t.note) + "</td><td>" + delBtn("transfers", t.id) + "</td></tr>"));
    $("pendingTable").innerHTML = table(["التاريخ", "الشريك", "العمولة", ""], state.sales.filter((x) => x.received === false).map((x) =>
      "<tr><td>" + esc(x.date) + "</td><td>" + esc(partnerName(x.partnerId)) + "</td><td><b>" + money(x.amount) + '</b></td><td><button class="btn small" data-got="' + x.id + '">اتقبضت</button></td></tr>'));
  }

  /* ---------- سحب مبيعات الشركاء من الأوردرات ---------- */
  const normV = (v) => String(v || "").replace(/\s+/g, " ").trim().toLowerCase();
  async function fetchOrders() {
    if (DEMO) {
      const ym = today().slice(0, 7), d = new Date(ym + "-05T12:00:00");
      return [
        { status: "delivered", createdAt: d, items: [{ name: "عطر", qty: 2, price: 300, vendor: "ملاذ" }, { name: "تيشرت", qty: 1, price: 200, vendor: "" }] },
        { status: "delivered", createdAt: d, items: [{ name: "كيكة", qty: 3, price: 90, vendor: "دُرة" }, { name: "شاحن", qty: 1, price: 150, vendor: "ملاذ" }] },
        { status: "new", createdAt: d, items: [{ name: "كيكة", qty: 1, price: 90, vendor: "دُرة" }] }
      ];
    }
    const snap = await db.collection("orders").orderBy("createdAt", "desc").limit(3000).get();
    return snap.docs.map((x) => Object.assign({ id: x.id }, x.data()));
  }
  function monthEndDate(m) {
    const [y, mm] = m.split("-").map(Number), last = new Date(y, mm, 0).getDate();
    const e = m + "-" + String(last).padStart(2, "0"), t = today();
    return t.startsWith(m) ? t : e;
  }
  let pulled = null, pm = today().slice(0, 7);
  async function pullOrders() {
    const out = $("ordersOut");
    pm = month === "all" ? today().slice(0, 7) : month;
    out.innerHTML = '<p class="muted">بيسحب...</p>';
    const orders = await fetchOrders();
    const byV = {}; let used = 0;
    orders.forEach((o) => {
      const dt = o.createdAt && (o.createdAt.toDate ? o.createdAt.toDate() : o.createdAt);
      if (!dt) return;
      const ym = dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0");
      if (ym !== pm || o.status !== "delivered") return;
      used++;
      (Array.isArray(o.items) ? o.items : []).forEach((i) => {
        const v = normV(i.vendor) || "(من غير بائع: كلو)";
        byV[v] = byV[v] || { label: i.vendor || "(من غير بائع: كلو)", gross: 0, qty: 0 };
        byV[v].gross += (Number(i.price) || 0) * (Number(i.qty) || 0); byV[v].qty += Number(i.qty) || 0;
      });
    });
    pulled = byV;
    const rows = Object.keys(byV).map((k) => {
      const p = state.partners.find((x) => normV(x.vendor || x.name) === k);
      const g = r2(byV[k].gross);
      if (!p) return "<tr><td>" + esc(byV[k].label) + "</td><td>" + money(g) + "</td><td colspan=3 class='muted'>مش شريك مسجل (لو شريك: ضيفه أو اكتب اسمه في الأوردرات في خانة الشريك)</td></tr>";
      const key = pm + "|" + p.id, ex = state.sales.find((x) => x.auto === key);
      return "<tr><td>" + esc(byV[k].label) + "</td><td>" + money(g) + "</td><td>" + esc(p.name) + " (" + p.pct + "%)</td><td><b>" + money(g * p.pct / 100) + "</b></td><td>" +
        '<button class="btn small" data-orderlog="' + k.replace(/"/g, "") + '">' + (ex ? "تحديث التسجيل (متسجل " + money(ex.gross) + ")" : "سجّلها") + "</button></td></tr>";
    });
    out.innerHTML = "<p>أوردرات اتسلّمت في " + monthLabel(pm) + ": <b>" + used + "</b></p>" + table(["البائع في الأوردرات", "المبيعات", "الشريك", "عمولتنا", ""], rows) +
      '<p class="muted small">اللي مش متسلّم أو ملغي مش محسوب. التسجيل بيحط عمولة غير مقبوضة لحد ما تدوس "اتقبضت" في تبويب التسوية، أو تعدّل من هنا.</p>';
  }
  async function logOrderSales(key) {
    const k = key, p = state.partners.find((x) => normV(x.vendor || x.name) === k), v = pulled && pulled[k];
    if (!p || !v) return;
    const g = r2(v.gross), amount = r2(g * p.pct / 100), auto = pm + "|" + p.id, ex = state.sales.find((x) => x.auto === auto);
    if (ex) {
      await dbUpdate("sales", ex.id, { gross: g, pct: p.pct, amount }, "تحديث مبيعات " + p.name + " " + monthLabel(pm) + " من الأوردرات: " + money(g) + " = " + money(amount));
    } else {
      await dbAdd("sales", { kind: "partner", partnerId: p.id, gross: g, pct: p.pct, amount, date: monthEndDate(pm), note: "من أوردرات الموقع (" + monthLabel(pm) + ")", auto, received: false, receivedBy: "company", method: "cash", ref: "" }, "مبيعات " + p.name + " " + monthLabel(pm) + " من الأوردرات: " + money(g) + " = " + money(amount));
    }
    toast("اتسجل"); pullOrders();
  }

  /* ---------- رسم الشاشات ---------- */
  function table(heads, rows) {
    if (!rows.length) return '<div class="empty">لسه مفيش بيانات</div>';
    return "<table><thead><tr>" + heads.map((h) => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>" + rows.join("") + "</tbody></table>";
  }
  const delBtn = (coll, id) => '<button class="btn small danger" data-del="' + coll + ":" + id + '">حذف</button>';

  function renderMonths() {
    const set = new Set();
    [...state.sales, ...state.expenses, ...state.dues].forEach((e) => { if (e.date) set.add(e.date.slice(0, 7)); });
    set.add(today().slice(0, 7));
    const list = [...set].sort().reverse();
    const sel = $("monthSel");
    sel.innerHTML = '<option value="all">كل الوقت</option>' + list.map((m) => '<option value="' + m + '">' + monthLabel(m) + "</option>").join("");
    sel.value = list.includes(month) || month === "all" ? month : "all";
    month = sel.value;
  }

  function renderSummary() {
    const t = totals();
    const cls = (n) => (n >= 0 ? "pos" : "neg");
    $("sumCards").innerHTML = [
      ["مبيعات الشركاء", money(t.grossSales), ""],
      ["العمولات", money(t.commissions), ""],
      ["أرباح البقالة", money(t.grocery), ""],
      ["إيرادات تانية", money(t.other), ""],
      ["المصاريف", money(t.expenses), ""],
      ["صافي الربح", money(t.net), "hl"],
      ["الكاش الحالي", money(t.cash), ""],
      ["لينا عند حد", money(t.forUs), ""],
      ["علينا لحد", money(t.onUs), ""]
    ].map((c) => '<div class="card ' + c[2] + '"><div class="l">' + c[0] + '</div><div class="v">' + c[1] + "</div></div>").join("");

    renderBands(t.net);
    const pn = $("paidNote");
    if (pn) pn.innerHTML = "مصاريف دفعها عمرو من جيبه: <b>" + money(t.paid.amr) + "</b> · أحمد: <b>" + money(t.paid.ahmed) + "</b>";

    const per = partnerStats();
    const max = Math.max(1, ...per.map((p) => p.commission));
    $("partnerBars").innerHTML = per.length ? per.map((p) =>
      '<div class="bar"><span>' + esc(p.name) + '</span><span><i style="width:' + Math.round(p.commission / max * 100) + '%"></i></span><b>' + money(p.commission) + "</b></div>").join("") : '<div class="empty">ضيف شركاء من تبويب الشركاء</div>';

    const top = per.slice().sort((x, y) => y.commission - x.commission)[0];
    const lbl = month === "all" ? "كل الوقت" : monthLabel(month);
    $("reportOut").innerHTML = '<div class="split">' +
      "<div><span>الفترة</span><b>" + lbl + "</b></div>" +
      "<div><span>عدد عمليات البيع المسجلة</span><b>" + t.sales.length + "</b></div>" +
      "<div><span>أكتر شريك بيجيب عمولة</span><b>" + (top && top.commission > 0 ? esc(top.name) + " (" + money(top.commission) + ")" : "-") + "</b></div>" +
      "<div><span>الوضع الصافي (كاش + لينا − علينا)</span><b>" + money(t.cash + t.forUs - t.onUs) + "</b></div></div>";
  }

  /* ---------- تقسيم الأرباح بالباندات ---------- */
  function renderBands(net) {
    lastNet = +net || 0;
    if (!bandsDirty) bandsDraft = null;
    const arr = theBands();
    const ed = $("bandsEditor");
    if (ed) ed.innerHTML = arr.map((b, i) => {
      const main = '<div class="band-row">' +
        '<input class="band-name" data-bandname="' + i + '" value="' + esc(b.name) + '" placeholder="اسم الباند" maxlength="40">' +
        '<input class="band-pct" data-bandpct="' + i + '" type="number" min="0" max="100" step="0.5" value="' + (b.percent || 0) + '">' +
        '<button class="btn small" data-banddel="' + i + '" type="button">حذف</button>' +
        "</div>";
      const sub = b.sub
        ? '<div class="band-sub-row"><span class="bsr-lbl">منها</span>' +
          '<input class="band-subname" data-subname="' + i + '" value="' + esc(b.sub.name) + '" placeholder="اسم الحصة الفرعية" maxlength="40">' +
          '<input class="band-subpct" data-subpct="' + i + '" type="number" min="0" max="100" step="0.5" value="' + (b.sub.percent || 0) + '">' +
          '<button class="btn small" data-subdel="' + i + '" type="button">شيل الحصة</button></div>'
        : '<div class="band-sub-row"><button class="btn small" data-subadd="' + i + '" type="button">+ حصة فرعية</button></div>';
      return main + sub;
    }).join("");
    paintBandsOut();
  }

  function paintBandsOut() {
    const arr = theBands(), total = bandsTotal(arr), net = lastNet;
    const out = $("bandsOut");
    if (out) out.innerHTML = '<div class="split">' + arr.map((b) => {
      const pctv = +b.percent || 0;
      const v = r2(net * pctv / 100);
      let html = "<div><span>" + esc(b.name || "من غير اسم") + " (" + fmt(pctv) + "%)" +
        (b.sub && +b.sub.percent > 0 ? '<small class="bsub-note">منها ' + fmt(+b.sub.percent) + "% " + esc(b.sub.name || "حصة") + "، والباقي " + fmt(r2(pctv - (+b.sub.percent))) + "%</small>" : "") +
        '</span><b class="' + (v >= 0 ? "pos" : "neg") + '">' + money(v) + "</b></div>";
      if (b.sub && +b.sub.percent > 0) {
        const sv = r2(net * (pctv * (+b.sub.percent) / 100) / 100);
        html += '<div class="sub"><span>' + esc(b.sub.name || "حصة فرعية") + " (" + fmt(+b.sub.percent) + "% من الباند = " + fmt(r2(pctv * (+b.sub.percent) / 100)) + '% من الربح)</span><b>' + money(sv) + "</b></div>";
      }
      return html;
    }).join("") + '<div class="hl"><span>صافي الربح اللي بيتقسم</span><b>' + money(net) + "</b></div></div>";

    const sum = $("bandsSum");
    if (sum) {
      const ok = Math.abs(total - 100) < 0.005;
      sum.innerHTML = 'المجموع: <b class="' + (ok ? "pos" : "neg") + '">' + fmt(total) + "%</b>" +
        (ok ? " ✓" : total < 100 ? " — ناقص " + fmt(100 - total) + "%" : " — زايد " + fmt(total - 100) + "%");
    }
    const badSub = arr.filter((b) => !subOk(b));
    const save = $("bandsSave");
    if (save) save.disabled = !(Math.abs(total - 100) < 0.005 && arr.length && arr.every((b) => String(b.name).trim() && +b.percent > 0) && !badSub.length);
    if (sum && badSub.length) sum.innerHTML += ' — <span class="neg">راجع الحصة الفرعية (لازم أكبر من صفر وأصغر من أو تساوي نسبة الباند)</span>';
    const rst = $("bandsReset");
    if (rst) rst.disabled = !bandsDirty;
  }

  async function saveBands() {
    const arr = theBands().map((b) => {
      const o = { name: String(b.name).trim().slice(0, 40), percent: r2(+b.percent || 0) };
      if (b.sub) o.sub = { name: String(b.sub.name || "").trim().slice(0, 40), percent: r2(+b.sub.percent || 0) };
      return o;
    });
    if (Math.abs(bandsTotal(arr) - 100) >= 0.005) { toast("المجموع لازم يكون 100% بالظبط"); return; }
    if (!arr.length || arr.some((b) => !b.name || !(b.percent > 0))) { toast("كل باند لازم يكون له اسم ونسبة أكبر من صفر"); return; }
    const bad = arr.filter((b) => !subOk(b));
    if (bad.length) { toast("الحصة الفرعية لازم تكون أكبر من صفر وأصغر من أو تساوي نسبة الباند"); return; }
    await dbSettings({ bands: arr }, "تقسيمة الأرباح اتعدلت: " + arr.map((b) => b.name + " " + b.percent + "%" + (b.sub ? " (منها " + b.sub.name + " " + b.sub.percent + "%)" : "")).join("، "));
    bandsDirty = false; bandsDraft = null;
    toast("التقسيمة اتحفظت");
  }

  function partnerStats() {
    return state.partners.map((p) => {
      const s = state.sales.filter((x) => inMonth(x) && x.kind !== "other" && x.partnerId === p.id);
      return { id: p.id, name: p.name, pct: p.pct, count: s.length, gross: s.reduce((a, x) => a + (+x.gross || 0), 0), commission: s.reduce((a, x) => a + (+x.amount || 0), 0) };
    });
  }

  function renderSales() {
    $("partnerList").innerHTML = table(["الشريك", "اسمه في الأوردرات", "أقسامه", ""], state.partners.map((p) => {
      const secs = sectionsOf(p);
      return "<tr><td>" + esc(p.name) + "</td><td>" + esc(p.vendor || "(نفس الاسم)") + "</td><td>" +
        (secs.length ? secs.map((x) => esc(x.name) + " " + fmt(x.pct) + "%").join(" · ") : '<span class="neg">مفيش أقسام</span>') +
        '</td><td><button class="btn small" data-editp="' + p.id + '">تعديل الاسم</button> ' + delBtn("partners", p.id) + "</td></tr>";
    }));
    const sel = $("salePartner"), cur = sel.value;
    sel.innerHTML = '<option value="" disabled selected>اختار الشريك</option>' + state.partners.map((p) => {
      const secs = sectionsOf(p);
      return '<option value="' + p.id + '">' + esc(p.name) + (secs.length ? " (" + secs.map((x) => fmt(x.pct) + "%").join("/") + ")" : "") + "</option>";
    }).join("");
    if (cur) sel.value = cur;
    $("partnerTable").innerHTML = table(["الشريك", "عدد العمليات", "باعوا بـ", "عمولتنا"], partnerStats().map((p) =>
      "<tr><td>" + esc(p.name) + "</td><td>" + p.count + "</td><td>" + money(p.gross) + "</td><td><b>" + money(p.commission) + "</b></td></tr>"));
    const rows = state.sales.filter(inMonth).sort((a, b) => (b.date || "").localeCompare(a.date || "")).map((s) =>
      "<tr><td>" + esc(s.date) + "</td><td>" + (s.kind === "other" ? "إيراد تاني" : esc(partnerName(s.partnerId))) + "</td><td>" + (s.kind === "other" ? "-" : money(s.gross)) +
      "</td><td>" + (s.kind === "other" ? "-" : s.pct + "%") + "</td><td><b>" + money(s.amount) + "</b></td><td>" + (s.received === false ? '<span class="neg">لسه</span>' : esc(WHO[s.receivedBy] || "-") + (s.method ? " · " + esc(METHOD[s.method] || "") : "")) + '</td><td class="note">' + esc((s.ref ? "[" + s.ref + "] " : "") + (s.note || "")) + "</td><td>" + delBtn("sales", s.id) + "</td></tr>");
    $("salesTable").innerHTML = table(["التاريخ", "من", "باعوا بـ", "النسبة", "لينا", "اتقبضت عند", "ملاحظة", ""], rows);
  }

  function renderExpenses() {
    const rows = state.expenses.filter(inMonth).sort((a, b) => (b.date || "").localeCompare(a.date || "")).map((e) =>
      "<tr><td>" + esc(e.date) + "</td><td>" + esc(e.category) + "</td><td><b>" + money(e.amount) + "</b></td><td>" + esc(WHO[e.paidBy] || "") + '</td><td class="note">' + esc(e.note) + "</td><td>" + delBtn("expenses", e.id) + "</td></tr>");
    $("expTable").innerHTML = table(["التاريخ", "النوع", "المبلغ", "اتدفع من", "ملاحظة", ""], rows);
  }

  function renderDues() {
    const rows = state.dues.slice().sort((a, b) => (a.paid - b.paid) || (b.date || "").localeCompare(a.date || "")).map((d) =>
      '<tr class="' + (d.paid ? "paid" : "") + '"><td>' + esc(d.date) + "</td><td>" + (d.direction === "forUs" ? "لينا عند" : "علينا لـ") + "</td><td>" + esc(d.party) + "</td><td><b>" + money(d.amount) + '</b></td><td class="note">' + esc(d.note) + "</td><td>" +
      '<button class="btn small" data-pay="' + d.id + '">' + (d.paid ? "رجّعه مفتوح" : "اتدفع") + "</button> " + delBtn("dues", d.id) + "</td></tr>");
    $("dueTable").innerHTML = table(["التاريخ", "النوع", "مين", "المبلغ", "ملاحظة", ""], rows);
  }

  function renderCash() {
    const c = state.settings.cash || {}, f = $("cashForm");
    ["hand", "vodafone", "instapay", "other"].forEach((k) => { if (document.activeElement !== f.elements[k]) f.elements[k].value = c[k] != null ? c[k] : ""; });
    $("cashTotal").textContent = "الإجمالي: " + money(totals().cash);
  }

  function renderLog() {
    const rows = state.log.slice(0, 200).map((l) => {
      const ms = l.atMs || (l.at && l.at.toMillis ? l.at.toMillis() : 0);
      const d = ms ? new Date(ms).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" }) : "";
      return "<tr><td>" + esc(d) + "</td><td>" + esc(l.by) + "</td><td>" + esc(l.action) + '</td><td class="note">' + esc(l.text) + "</td></tr>";
    });
    $("logTable").innerHTML = table(["الوقت", "اللي سجّل", "العملية", "التفاصيل"], rows);
  }


  /* ---------- الكتالوج والأوردرات ---------- */
  async function loadCatalog() {
    if (DEMO) return;
    try {
      const snap = await db.collection("catalog").get();
      snap.forEach((d) => {
        const v = d.data() || {};
        CAT[String(d.id)] = {
          price: Number(v.price) || 0, cost: Number(v.cost) || 0,
          partnerId: String(v.partnerId || ""), sectionId: String(v.sectionId || ""),
          name: String(v.name || ""), category: String(v.category || ""), brand: String(v.brand || ""),
          custom: v.custom === true
        };
      });
    } catch (e) { console.warn("catalog", e); }
  }
  async function loadOrders() {
    try { ORDERS = await fetchOrders(); } catch (e) { console.warn("orders", e); ORDERS = []; }
    ordersLoaded = true;
  }
  async function saveCatalog(pid, patch, logText) {
    CAT[String(pid)] = Object.assign({}, CAT[String(pid)] || {}, patch);
    if (!DEMO) await db.collection("catalog").doc(String(pid)).set(patch, { merge: true });
    if (logText) await dbLog("تعديل", logText);
    if (DEMO) demoSave();
    renderAll();
  }
  const orderMonth = (o) => {
    const d = o && o.createdAt && (o.createdAt.toDate ? o.createdAt.toDate() : o.createdAt);
    return d instanceof Date && !isNaN(d) ? d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") : "";
  };
  const deliveredOrders = () => ORDERS.filter((o) => o && o.status === "delivered" && o.hidden !== true && !o.deletedAt);

  /* ---------- أرباح البقالة ---------- */
  let grocMiss = 0, grocMissQty = 0;
  function groceryProfit(monthKey) {
    let p = 0; grocMiss = 0; grocMissQty = 0;
    deliveredOrders().forEach((o) => {
      if (monthKey && monthKey !== "all" && orderMonth(o) !== monthKey) return;
      (Array.isArray(o.items) ? o.items : []).forEach((i) => {
        if (!i || !isGroceryId(i.id)) return;
        const qty = Number(i.qty) || 0, price = Number(i.price) || 0, c = Number(i.cost) || 0;
        if (!(c > 0)) { grocMiss++; grocMissQty += qty; return; }
        p += (price - c) * qty;
      });
    });
    return r2(p);
  }

  /* ---------- تاب الشركاء ---------- */
  let secSel = "";
  function renderPartners() {
    const sel = $("secPartner");
    if (sel) {
      const cur = secSel || sel.value;
      sel.innerHTML = state.partners.map((p) => '<option value="' + p.id + '">' + esc(p.name) + "</option>").join("");
      if (cur && state.partners.some((p) => String(p.id) === String(cur))) sel.value = cur;
      secSel = sel.value;
    }
    const p = partnerById(secSel);
    const list = $("secList");
    if (list) {
      const secs = sectionsOf(p);
      list.innerHTML = secs.length
        ? table(["القسم", "نسبتنا %", "منتجات مربوطة", ""], secs.map((x) => {
            const n = allProducts().filter((pr) => String(pr.partnerId) === String(p.id) && String(pr.sectionId) === x.id).length;
            return "<tr><td>" + esc(x.name) + "</td><td><b>" + fmt(x.pct) + "%</b></td><td>" + n + '</td><td><button class="btn small" data-secdel="' + x.id + '">حذف</button></td></tr>';
          }))
        : '<div class="empty">' + (p ? "مفيش أقسام للشريك ده لسه" : "ضيف شريك الأول") + "</div>";
    }
    renderLinkList();
    renderComm();
  }

  function renderLinkList() {
    const box = $("linkList");
    if (!box) return;
    const term = linkTerm.trim();
    let rows = allProducts();
    if (term) rows = rows.filter((p) => String(p.name).indexOf(term) >= 0);
    if (linkOnlyUnlinked) rows = rows.filter((p) => !p.partnerId);
    const heads = ["المنتج", "القسم", "الشريك", "قسم الشريك"];
    box.innerHTML = rows.length ? table(heads, rows.slice(0, 400).map((p) => {
      const partnerOpts = '<option value="">—</option>' + state.partners.map((x) => '<option value="' + x.id + '"' + (String(p.partnerId) === String(x.id) ? " selected" : "") + ">" + esc(x.name) + "</option>").join("");
      const pp = partnerById(p.partnerId);
      const secOpts = '<option value="">—</option>' + sectionsOf(pp).map((x) => '<option value="' + x.id + '"' + (String(p.sectionId) === x.id ? " selected" : "") + ">" + esc(x.name) + " (" + fmt(x.pct) + "%)</option>").join("");
      return "<tr><td>" + esc(p.name) + "</td><td>" + esc(p.category || "") + '</td><td><select data-linkp="' + p.id + '">' + partnerOpts + '</select></td><td><select data-links="' + p.id + '">' + secOpts + "</select></td></tr>";
    })) + '<p class="muted small">' + rows.length + " منتج</p>" : '<div class="empty">مفيش منتجات بالبحث ده</div>';
  }

  function renderComm() {
    const out = $("commOut");
    if (!out) return;
    const autos = state.sales.filter((x) => typeof x.auto === "string" && x.auto.indexOf("ord:") === 0);
    if (!autos.length) {
      out.innerHTML = '<div class="empty">لسه مفيش عمولات مترحّلة من الأوردرات. دوس "ترحيل أوردرات اتسلّمت".</div>';
      return;
    }
    const by = {};
    autos.forEach((x) => {
      const k = String(x.partnerId);
      by[k] = by[k] || { gross: 0, amount: 0, n: 0, open: 0, secs: {} };
      by[k].gross += +x.gross || 0; by[k].amount += +x.amount || 0; by[k].n += 1;
      if (x.received === false) by[k].open += +x.amount || 0;
      Object.keys(x.sections || {}).forEach((sid) => {
        const sc = x.sections[sid];
        by[k].secs[sc.name || sid] = by[k].secs[sc.name || sid] || { gross: 0, amount: 0 };
        by[k].secs[sc.name || sid].gross += +sc.gross || 0;
        by[k].secs[sc.name || sid].amount += +sc.amount || 0;
      });
    });
    out.innerHTML = table(["الشريك", "مبيعات", "عمولتنا", "عدد الأوردرات", "لسه متقبضتش"], Object.keys(by).map((k) => {
      const v = by[k], secs = Object.keys(v.secs).map((n) => esc(n) + ": " + money(v.secs[n].amount)).join(" · ");
      return "<tr><td><b>" + esc(partnerName(k)) + "</b>" + (secs ? '<div class="muted small">' + secs + "</div>" : "") + "</td><td>" + money(v.gross) + "</td><td><b>" + money(v.amount) + "</b></td><td>" + v.n + "</td><td>" + money(v.open) + "</td></tr>";
    })) + '<p class="muted small">العمولات دي مسجلة في المحاسبة (غير مقبوضة) وبتظهر في الملخص. بتتقبض من تبويب التسوية.</p>';
  }

  /* ---------- ترحيل عمولات الأوردرات ---------- */
  async function syncOrders() {
    const out = $("commOut");
    if (out) out.innerHTML = '<p class="muted">بيرحّل...</p>';
    await loadOrders();
    await loadCatalog();
    const legacy = {};   // شهر|شريك مسجل يدوي قبل كده
    state.sales.forEach((x) => {
      if (typeof x.auto === "string" && x.auto.indexOf("ord:") === 0) return;
      if (x.kind === "partner" && x.partnerId) legacy[String(x.date || "").slice(0, 7) + "|" + String(x.partnerId)] = 1;
    });
    const existing = {};
    state.sales.forEach((x) => { if (typeof x.auto === "string" && x.auto.indexOf("ord:") === 0) existing[x.auto + "|" + String(x.partnerId)] = x; });
    let made = 0, updated = 0, skipped = 0;
    const jobs = [];
    deliveredOrders().forEach((o) => {
      const oid = o.orderId || o.id || "";
      const byP = {};
      (Array.isArray(o.items) ? o.items : []).forEach((i) => {
        if (!i) return;
        const cp = CAT[String(i.id)] || {};
        const partnerId = String(i.partner || cp.partnerId || "");
        if (!partnerId) return;
        const partner = partnerById(partnerId);
        if (!partner) { skipped++; return; }
        const sid = String(i.section || cp.sectionId || "");
        const sec = sectionOf(partner, sid) || sectionsOf(partner)[0] || null;
        const qty = Number(i.qty) || 0, price = Number(i.price) || 0;
        if (!qty || !price) return;
        const key = partnerId;
        byP[key] = byP[key] || { gross: 0, amount: 0, sections: {}, est: false };
        const pct = sec ? sec.pct : 0;
        if (!i.section && !cp.sectionId) byP[key].est = true;
        byP[key].gross += price * qty;
        byP[key].amount += price * qty * pct / 100;
        const sname = sec ? sec.name : "من غير قسم";
        byP[key].sections[sname] = byP[key].sections[sname] || { name: sname, pct: pct, gross: 0, amount: 0 };
        byP[key].sections[sname].gross += price * qty;
        byP[key].sections[sname].amount += price * qty * pct / 100;
      });
      Object.keys(byP).forEach((pid) => {
        const v = byP[pid];
        const m = orderMonth(o);
        if (legacy[m + "|" + pid]) { skipped++; return; }
        const autoKey = "ord:" + oid;
        const prev = existing[autoKey + "|" + pid];
        const rec = {
          kind: "partner", partnerId: pid, orderId: oid, gross: r2(v.gross), amount: r2(v.amount),
          date: (o.createdAt && o.createdAt.toDate ? o.createdAt.toDate().toISOString().slice(0, 10) : today()),
          note: "من أوردرات الموقع" + (v.est ? " (تقديري — ربط حديث)" : ""),
          auto: autoKey, received: prev ? prev.received !== false : false, receivedBy: prev ? prev.receivedBy : "company", method: "cash", ref: "",
          sections: v.sections
        };
        if (prev) {
          // بنحافظ على النسب اللي اتثبتت أول مرة
          const fixed = Object.assign({}, prev.sections || {});
          Object.keys(rec.sections).forEach((sn) => { if (fixed[sn]) { rec.sections[sn].pct = fixed[sn].pct; rec.sections[sn].amount = r2(rec.sections[sn].gross * fixed[sn].pct / 100); } });
          rec.amount = r2(Object.keys(rec.sections).reduce((a, sn) => a + rec.sections[sn].amount, 0));
          jobs.push(dbUpdate("sales", prev.id, rec, null)); updated++;
        } else {
          jobs.push(dbAdd("sales", rec, null)); made++;
        }
      });
    });
    await Promise.all(jobs);
    await dbLog("تعديل", "ترحيل عمولات الأوردرات: " + made + " جديد، " + updated + " تحديث");
    renderAll();
    toast("اترحّل: " + made + " جديد، " + updated + " تحديث" + (skipped ? "، " + skipped + " متخطي" : ""));
    renderComm();
  }

  /* ---------- تاب البقالة ---------- */
  function renderGrocery() {
    const box = $("grocTable");
    if (!box) return;
    const term = grocTerm.trim();
    let rows = groceryProducts();
    if (term) rows = rows.filter((p) => String(p.name).indexOf(term) >= 0);
    const sold = {}, prof = {};
    deliveredOrders().forEach((o) => {
      if (month !== "all" && orderMonth(o) !== month) return;
      (Array.isArray(o.items) ? o.items : []).forEach((i) => {
        if (!i || !isGroceryId(i.id)) return;
        const qty = Number(i.qty) || 0, price = Number(i.price) || 0;
        const cp = CAT[String(i.id)] || {};
        const c = Number(i.cost) > 0 ? Number(i.cost) : (Number(cp.cost) || 0);
        sold[String(i.id)] = (sold[String(i.id)] || 0) + qty;
        if (c > 0) prof[String(i.id)] = (prof[String(i.id)] || 0) + (price - c) * qty;
      });
    });
    const profit = groceryProfit(month);
    const sumEl = $("grocSum");
    if (sumEl) sumEl.innerHTML = rows.length + " منتج · مكسب الفترة: <b>" + money(profit) + "</b>" + (grocMiss ? ' · <span class="neg">' + grocMiss + " منتج من غير تكلفة مستثنى (" + grocMissQty + " قطعة)</span>" : "");
    box.innerHTML = rows.length ? table(["المنتج", "سعر البيع", "التكلفة", "مكسب القطعة", "الهامش", "اتباع", "مكسب الفترة"], rows.map((p) => {
      const price = Number(p.price) || 0, cost = Number(p.cost) || 0;
      const unit = cost > 0 ? r2(price - cost) : null;
      const qty = sold[String(p.id)] || 0;
      const profitRow = prof[String(p.id)] != null ? r2(prof[String(p.id)]) : null;
      return "<tr><td>" + esc(p.name) + (p.brand ? ' <span class="muted small">' + esc(p.brand) + "</span>" : "") + "</td>" +
        '<td><input class="g-in" data-gprice="' + p.id + '" inputmode="decimal" value="' + price + '"></td>' +
        '<td><input class="g-in" data-gcost="' + p.id + '" inputmode="decimal" value="' + (cost || "") + '" placeholder="—"></td>' +
        "<td>" + (unit == null ? '<span class="neg">محتاج تكلفة</span>' : "<b>" + money(unit) + "</b>") + "</td>" +
        "<td>" + (unit == null || !price ? "-" : fmt(r2(unit / price * 100)) + "%") + "</td>" +
        "<td>" + qty + "</td>" +
        "<td>" + (profitRow == null ? "-" : "<b>" + money(profitRow) + "</b>") + "</td></tr>";
    })) : '<div class="empty">مفيش منتجات بقالة</div>';
  }

  /* ---------- تاب المنتجات والخصم ---------- */
  const PRICING = {};                 // { pid: {cost, pct} } من partnerPricing — نفس مصدر لوحة الطلبات
  let COUPONS = [];                   // كوبونات المتجر
  let prTerm = "", prOnlyMiss = false, simMode = "flat", simPct = 10, simCouponId = "";
  const extraCost = () => Number(state.settings.extraCost) || 0;
  const offerPct = (pid) => Number((CAT[String(pid)] || {}).offerPercent) || 0;
  const pctOf = (pid) => { const p = PRICING[String(pid)]; return p && Number(p.pct) > 0 ? Number(p.pct) : 0; };
  // نوع المنتج: مخزون (له تكلفة) أو عمولة (نسبة من سعر البيع). الفلاج بيتحفظ في catalog/{id}.kind
  function kindOf(pid) {
    const k = (CAT[String(pid)] || {}).kind;
    if (k === "commission" || k === "stock") return k;
    if (pctOf(pid) > 0 && !(Number((CAT[String(pid)] || {}).cost) > 0)) return "commission";
    return "stock";
  }
  function basePrice(p) { const c = CAT[String(p.id)] || {}; return Number(c.price) > 0 ? Number(c.price) : Number(p.price) || 0; }
  // السعر اللي العميل بيشوفه فعلاً: سعر المنتج (أو سعر النكهة) وبعده خصم اللوحة لو موجود
  function shownPrice(p, v) {
    let x = v && Number(v.price) > 0 ? Number(v.price) : basePrice(p);
    const pct = offerPct(p.id);
    if (pct > 0) x = Math.max(1, Math.round((x * (100 - pct)) / 100));
    return x;
  }
  // التكلفة: catalog الأول، وبعده partnerPricing (ملاذ) — نفس ترتيب لوحة الطلبات
  function costOf(pid, vlabel) {
    const c = CAT[String(pid)] || {};
    const vc = vlabel && c.vCosts ? Number(c.vCosts[vlabel]) : 0;
    if (vc > 0) return vc;
    if (Number(c.cost) > 0) return Number(c.cost);
    const pr = PRICING[String(pid)];
    const pc = pr && Number(pr.cost) > 0 ? Number(pr.cost) : 0;
    return pc;
  }
  // اقتصاد القطعة الواحدة: مخزون = السعر − التكلفة، عمولة = السعر × النسبة
  function econ(u) {
    if (u.kind === "commission") {
      const pct = u.pct > 0 ? u.pct : 0;
      return { kind: "commission", pct: pct, total: null, unit: pct > 0 ? r2((u.price * pct) / 100) : null, ok: pct > 0 };
    }
    const total = u.cost + extraCost();
    const ok = u.cost > 0;
    return { kind: "stock", total: total, pct: ok && u.price > 0 ? r2(((u.price - total) / u.price) * 100) : null, unit: ok ? r2(u.price - total) : null, ok: ok };
  }
  // كل وحدة بيع: المنتج، أو كل نكهة لو المنتج بنكهات بأسعار مختلفة
  function priceUnits() {
    const out = [];
    allProducts().forEach((p) => {
      const vs = Array.isArray(p.variants) ? p.variants.filter((x) => x && x.label) : [];
      const kind = kindOf(p.id), pct = pctOf(p.id);
      const base = { pid: p.id, name: p.name, category: p.category || "", brand: p.brand || p.vendor || "", supplier: p.supplier || p.store || "kollo", est: p.priceEst === true, kind: kind, pct: pct };
      if (vs.length) {
        const kids = vs.map((v) => Object.assign({}, base, {
          label: String(v.label), price: shownPrice(p, v), cost: kind === "commission" ? 0 : costOf(p.id, v.label),
          est: p.priceEst === true || v.est === true, variant: true
        }));
        out.push(Object.assign({}, base, { label: "", price: null, cost: 0, kids: kids, variant: false }));
        kids.forEach((k) => out.push(k));
      } else {
        out.push(Object.assign({}, base, { label: "", price: shownPrice(p), cost: kind === "commission" ? 0 : costOf(p.id), variant: false }));
      }
    });
    return out;
  }
  const unitLeaves = () => priceUnits().filter((u) => u.price != null);
  const catName = (id) => {
    const list = typeof CATEGORIES !== "undefined" && Array.isArray(CATEGORIES) ? CATEGORIES : [];
    const f = list.find((x) => x.id === id || x.category === id);
    return f ? f.name : (id || "-");
  };
  async function loadPricing() {
    if (DEMO) {
      // وضع تجريبي بس: نسب عمولة وهمية عشان تقدر تجرب نوع "عمولة" من غير Firebase
      if (!Object.keys(PRICING).length) {
        PRICING["911"] = { cost: 0, pct: 12 };
        PRICING["916"] = { cost: 0, pct: 15 };
        PRICING["920"] = { cost: 0, pct: 10 };
      }
      return;
    }
    try {
      const snap = await db.collection("partnerPricing").get();
      snap.forEach((d) => {
        const v = d.data() || {};
        PRICING[String(d.id)] = { cost: Number(v.cost) > 0 ? Number(v.cost) : 0, pct: Number(v.pct) > 0 ? Number(v.pct) : 0 };
      });
    } catch (e) { console.warn("partnerPricing", e); }
  }
  async function loadCoupons() {
    if (DEMO) {
      if (!COUPONS.length) COUPONS = [{ id: "OPENING", type: "percent", rates: {}, defaultRate: 0, value: 0, freeDelivery: true, active: true, public: true }];
      return;
    }
    try {
      const snap = await db.collection("coupons").get();
      COUPONS = snap.docs.map((d) => Object.assign({ id: d.id }, d.data() || {})).filter((c) => c.active !== false);
    } catch (e) { console.warn("coupons", e); COUPONS = []; }
  }
  // نفس منطق المتجر: نسبة البراند ← نسبة القسم ← نسبة المتجر ← النسبة العامة
  function couponRateFor(c, u) {
    const r = c.rates || {};
    const keys = [];
    if (u.brand) keys.push("brand:" + u.brand);
    keys.push("cat:" + u.category);
    keys.push("store:" + (u.supplier || "kollo"));
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (r[k] !== undefined && r[k] !== null && r[k] !== "" && !isNaN(Number(r[k]))) return Number(r[k]);
    }
    return Number(c.defaultRate != null ? c.defaultRate : c.value) || 0;
  }
  async function saveUnitCost(pid, label, v) {
    if (!isFinite(v) || v < 0) { toast("اكتب رقم صح"); return; }
    if (label) {
      const cur = CAT[String(pid)] || {};
      const vc = Object.assign({}, cur.vCosts || {});
      if (v > 0) vc[label] = r2(v); else delete vc[label];
      await saveCatalog(pid, { vCosts: vc }, (v > 0 ? "تكلفة " : "مسح تكلفة ") + pid + " " + label + (v > 0 ? " = " + money(v) : ""));
    } else {
      await saveCatalog(pid, { cost: r2(v) }, (v > 0 ? "تكلفة " : "مسح تكلفة ") + pid + (v > 0 ? " = " + money(v) : ""));
    }
    toast("اتحفظ");
  }
  // نسبة العمولة بتتحفظ في نفس مكانها في اللوحة (partnerPricing.pct) — مفيش نسبة بنخترعها
  async function saveUnitPct(pid, v) {
    if (!isFinite(v) || v < 0 || v > 100) { toast("النسبة من 0 لـ 100"); return; }
    const cur = PRICING[String(pid)] || { cost: 0, pct: 0 };
    PRICING[String(pid)] = { cost: Number(cur.cost) || 0, pct: r2(v) };
    if (!DEMO) await db.collection("partnerPricing").doc(String(pid)).set({ pct: r2(v), updatedAt: FV.serverTimestamp() }, { merge: true });
    await dbLog("تعديل", "نسبة عمولة " + pid + " بقت " + fmt(v) + "%");
    toast("اتحفظت النسبة");
  }
  async function saveUnitKind(pid, kind) {
    await saveCatalog(pid, { kind: kind }, "نوع المنتج " + pid + " بقى " + (kind === "commission" ? "عمولة" : "مخزون"));
    toast(kind === "commission" ? "بقى منتج عمولة" : "بقى منتج مخزون");
    renderPrices(); renderSim();
  }

  // تحديث خلية الصف بعد الحفظ من غير ما نعيد رسم الجدول كله (عشان التركيز ميتنقلش)
  function paintUnitRow(tr, u) {
    if (!tr || !u) return;
    const e = econ(u);
    const cells = tr.querySelectorAll("td");
    if (cells.length < 4) return;
    const n = cells.length;
    cells[n - 3].innerHTML = e.kind === "commission" ? '<span class="muted">—</span>' : (u.cost > 0 ? money(u.cost + extraCost()) : "-");
    cells[n - 2].innerHTML = e.unit == null ? '<span class="neg">' + (e.kind === "commission" ? "محتاج نسبة" : "محتاج تكلفة") + "</span>" : (e.unit < 0 ? '<span class="bad-cell">' + money(e.unit) + "</span>" : money(e.unit));
    cells[n - 1].innerHTML = e.pct == null ? "-" : (e.pct < 0 ? '<span class="bad-cell">' + fmt(e.pct) + "%</span>" : fmt(e.pct) + "%");
  }
  function paintMiss() {
    const mb = $("missBox");
    if (!mb) return;
    const leaves = unitLeaves().filter((u) => u.kind !== "commission");
    const miss = {};
    leaves.forEach((u) => { if (!(u.cost > 0)) miss[String(u.pid)] = 1; });
    const missN = Object.keys(miss).length;
    const prodN = new Set(leaves.map((u) => String(u.pid))).size;
    const commN = new Set(unitLeaves().filter((u) => u.kind === "commission").map((u) => String(u.pid))).size;
    mb.className = "miss " + (missN ? "bad" : "good");
    mb.innerHTML = missN
      ? "<b>ناقص تكلفة: " + missN + " منتج من " + prodN + "</b><span>دول مش داخلين في حساب المحاكي غير لما تحط تكلفتهم. دوس \"وريني الناقص بس\" واملاها.</span>" + (commN ? '<span class="muted">· ' + commN + " منتج عمولة (مش محتاج تكلفة)</span>" : "")
      : "<b>كل منتجات المخزون ليها تكلفة</b><span>" + prodN + " منتج كامل ✓</span>" + (commN ? '<span class="muted">· ' + commN + " منتج عمولة</span>" : "");
  }

  function renderPrices() {
    const box = $("prTable");
    if (!box) return;
    paintMiss();
    const term = prTerm.trim();
    const hit = (u) => String(u.name).indexOf(term) >= 0 || String(u.brand).indexOf(term) >= 0 || String(u.label).indexOf(term) >= 0;
    let units = priceUnits();
    if (term) {
      const out = [];
      units.forEach((u) => {
        if (u.kids) {
          const kids = u.kids.filter(hit);
          if (kids.length) out.push(Object.assign({}, u, { kids: kids }));
        } else if (hit(u)) out.push(u);
      });
      units = out;
    }
    if (prOnlyMiss) units = units.filter((u) => u.kind !== "commission" && (u.kids ? u.kids.some((k) => !(k.cost > 0)) : !(u.cost > 0)));
    const sumEl = $("prSum");
    if (sumEl) sumEl.textContent = units.filter((u) => u.price != null).length + " وحدة بيع";
    if (!units.length) { box.innerHTML = '<div class="empty">مفيش منتجات مطابقة</div>'; return; }
    const ex = extraCost();
    const rows = units.map((u) => {
      const estTag = u.est ? '<span class="est-tag">سعر تقديري</span>' : "";
      const kindSel = '<select class="k-in" data-pkind="' + u.pid + '"><option value="stock"' + (u.kind === "stock" ? " selected" : "") + ">مخزون</option><option value=\"commission\"" + (u.kind === "commission" ? " selected" : "") + ">عمولة</option></select>";
      if (u.kids) {
        const es = u.kids.map(econ).filter((e) => e.unit != null);
        const worst = es.length ? es.reduce((a, b) => (b.pct < a.pct ? b : a)) : null;
        const lo = Math.min.apply(null, u.kids.map((k) => k.price)), hi = Math.max.apply(null, u.kids.map((k) => k.price));
        return '<tr class="grp"><td>' + esc(u.name) + estTag + ' <span class="muted small">(' + u.kids.length + " نكهة)</span></td>" +
          "<td>" + kindSel + "</td>" +
          "<td>" + esc(catName(u.category)) + "</td>" +
          '<td class="num">' + (lo === hi ? money(lo) : money(lo) + " – " + money(hi)) + "</td>" +
          '<td class="num muted">—</td><td class="num muted">—</td>' +
          '<td class="num">' + (worst ? (worst.unit < 0 ? '<span class="bad-cell">' + money(worst.unit) + "</span>" : money(worst.unit)) : '<span class="neg">ناقص بيانات</span>') + "</td>" +
          '<td class="num">' + (worst ? (worst.pct < 0 ? '<span class="bad-cell">' + fmt(worst.pct) + "%</span>" : fmt(worst.pct) + "%") : "-") + "</td></tr>";
      }
      const e = econ(u);
      const costCell = u.kind === "commission"
        ? '<input class="p-in" inputmode="decimal" data-ppct="' + u.pid + '" value="' + (u.pct > 0 ? u.pct : "") + '" placeholder="نسبة٪">'
        : '<input class="p-in" inputmode="decimal" data-pcost="' + u.pid + '"' + (u.label ? ' data-v="' + esc(u.label) + '"' : "") + ' value="' + (u.cost > 0 ? u.cost : "") + '" placeholder="—">';
      return '<tr' + (u.variant ? ' class="kid"' : "") + "><td>" + esc(u.name) + (u.label ? " · " + esc(u.label) : "") + estTag + "</td>" +
        "<td>" + (u.variant ? '<span class="muted small">' + (u.kind === "commission" ? "عمولة" : "مخزون") + "</span>" : kindSel) + "</td>" +
        "<td>" + esc(catName(u.category)) + "</td>" +
        '<td class="num">' + money(u.price) + "</td>" +
        '<td class="num">' + costCell + "</td>" +
        '<td class="num">' + (e.kind === "commission" ? '<span class="muted">—</span>' : (u.cost > 0 ? money(u.cost + ex) : "-")) + "</td>" +
        '<td class="num">' + (e.unit == null ? '<span class="neg">' + (e.kind === "commission" ? "محتاج نسبة" : "محتاج تكلفة") + "</span>" : (e.unit < 0 ? '<span class="bad-cell">' + money(e.unit) + "</span>" : money(e.unit))) + "</td>" +
        '<td class="num">' + (e.pct == null ? "-" : (e.pct < 0 ? '<span class="bad-cell">' + fmt(e.pct) + "%</span>" : fmt(e.pct) + "%")) + "</td></tr>";
    });
    box.innerHTML = table(["المنتج", "النوع", "القسم", "سعر البيع", "التكلفة / النسبة", "الإجمالي", "مكسب القطعة", "الهامش"], rows);
  }

  function renderSim() {
    const head = $("simHead");
    if (!head) return;
    const leaves = unitLeaves().filter((u) => econ(u).ok);
    const ex = extraCost();
    const cp = simMode === "coupon" ? COUPONS.find((c) => String(c.id) === String(simCouponId)) : null;
    const rateOf = (u) => (simMode === "coupon" ? (cp ? couponRateFor(cp, u) : 0) : simPct);
    let before = 0, after = 0, stockN = 0, commN = 0;
    const rows = leaves.map((u) => {
      const e = econ(u);
      const r = rateOf(u);
      const np = Math.max(0, u.price * (1 - r / 100));
      const prof = e.kind === "commission" ? r2((np * e.pct) / 100) : r2(np - e.total);
      before += e.unit; after += prof;
      if (e.kind === "stock") stockN++; else commN++;
      return { u: u, e: e, r: r, np: np, prof: prof, pct: e.pct };
    }).sort((a, b) => (a.prof - (a.e.kind === "commission" ? 0 : 0)) - (b.prof));
    const losers = rows.filter((r) => r.e.kind === "stock" && r.prof < 0);
    const commDrop = rows.filter((r) => r.e.kind === "commission" && r.prof < r.e.unit - 0.004);
    const stockRows = rows.filter((r) => r.e.kind === "stock");
    const minMarg = stockRows.length ? stockRows.reduce((a, b) => (b.pct < a.pct ? b : a)) : null;
    const safe = minMarg ? Math.max(0, Math.floor(minMarg.pct * 10) / 10) : 0;
    const noCost = unitLeaves().filter((u) => !econ(u).ok).length;
    head.innerHTML = '<div class="sim-top">' +
      '<div class="card"><div class="l">أعلى نسبة خصم آمنة (منتجات المخزون)</div><div class="v">' + fmt(safe) + "%</div><div class=\"small muted\">" + (minMarg ? "أضعف منتج: " + esc(minMarg.u.name) + (minMarg.u.label ? " · " + esc(minMarg.u.label) : "") + " (" + fmt(minMarg.pct) + "%)" : "محتاج تكاليف الأول") + "</div></div>" +
      '<div class="card"><div class="l">منتجات هتخسر بالخصم ده</div><div class="v ' + (losers.length ? "neg" : "pos") + '">' + losers.length + '</div><div class="small muted">من ' + stockN + ' منتج مخزون</div></div>' +
      '<div class="card"><div class="l">منتجات هتقل عمولتها</div><div class="v">' + commDrop.length + '</div><div class="small muted">من ' + commN + ' منتج عمولة (مبتخسروش)</div></div>' +
      '<div class="card"><div class="l">المكسب بعد الخصم</div><div class="v ' + (after < 0 ? "neg" : "") + '">' + money(after) + '</div><div class="small muted">قبل: ' + money(before) + " · الفرق: " + money(after - before) + "</div></div>" +
      "</div>" + (noCost ? '<p class="muted small">' + noCost + " وحدة بيع مستثناة لأن بياناتها ناقصة (تكلفة أو نسبة).</p>" : "");
    const byCat = {};
    rows.forEach((r) => {
      if (r.e.kind !== "stock") return;
      const k = r.u.category || "-";
      if (!byCat[k] || r.pct < byCat[k].pct) byCat[k] = { pct: r.pct, name: catName(k) };
    });
    const catBox = $("simCats");
    if (catBox) {
      const list = Object.keys(byCat).map((k) => byCat[k]).sort((a, b) => a.pct - b.pct);
      catBox.innerHTML = list.length ? '<div class="chips">' + list.map((c) => '<span class="chip' + (c.pct < 0 ? " risk" : "") + '">' + esc(c.name) + ': أقصى خصم <b>' + fmt(Math.max(0, Math.floor(c.pct * 10) / 10)) + "%</b></span>").join("") + "</div>" : "";
    }
    const tb = $("simTable");
    if (tb) {
      const show = rows.slice(0, 40);
      tb.innerHTML = show.length ? table(["المنتج", "النوع", "النسبة", "سعر البيع", "بعد الخصم", "التكلفة/العمولة", "المكسب", "الحالة"], show.map((r) => {
        const bad = r.e.kind === "stock" && r.prof < 0;
        const drop = r.e.kind === "commission" && r.prof < r.e.unit - 0.004;
        const kindTxt = r.e.kind === "commission" ? "عمولة " + fmt(r.e.pct) + "%" : "مخزون";
        const costTxt = r.e.kind === "commission" ? '<span class="muted">—</span>' : money(r.e.total);
        const status = bad ? '<span class="bad-cell">خسارة</span>' : (drop ? '<span class="warn-cell">عمولة أقل</span>' : '<span class="good-cell">مكسب</span>');
        return "<tr><td>" + esc(r.u.name) + (r.u.label ? " · " + esc(r.u.label) : "") + "</td>" +
          '<td class="muted small">' + kindTxt + "</td>" +
          '<td class="num">' + fmt(r.r) + "%</td>" +
          '<td class="num">' + money(r.u.price) + "</td>" +
          '<td class="num">' + money(r.np) + "</td>" +
          '<td class="num">' + costTxt + "</td>" +
          '<td class="num">' + (bad ? '<span class="bad-cell">' + money(r.prof) + "</span>" : money(r.prof)) + "</td>" +
          '<td class="num">' + status + "</td></tr>";
      })) : '<div class="empty">مفيش منتجات ليها بيانات لسه — املا التكاليف من فوق</div>';
    }
    const csel = $("simCoupon");
    if (csel) {
      csel.innerHTML = COUPONS.length ? COUPONS.map((c) => '<option value="' + esc(c.id) + '">' + esc(c.id) + "</option>").join("") : '<option value="">مفيش كوبونات</option>';
      if (!simCouponId && COUPONS.length) simCouponId = COUPONS[0].id;
      csel.value = simCouponId;
    }
  }

  function renderAll() { renderMonths(); renderSummary(); renderSales(); renderPartners(); renderGrocery(); renderPrices(); renderSim(); renderExpenses(); renderSettle(); renderDues(); renderCash(); renderLog(); calc(); }

  /* ---------- الحاسبة ---------- */
  function calc() {
    const n = num($("cNum").value), p = num($("cPct").value);
    $("calcOut").innerHTML = isFinite(n) && isFinite(p)
      ? "<div><span>" + fmt(p) + "% من " + fmt(n) + "</span><b>" + fmt(n * p / 100) + "</b></div>" +
        "<div><span>الرقم + النسبة</span><b>" + fmt(n + n * p / 100) + "</b></div>" +
        "<div><span>الرقم − النسبة</span><b>" + fmt(n - n * p / 100) + "</b></div>"
      : '<div class="muted"><span>اكتب الرقم والنسبة والناتج يطلع على طول</span></div>';
    const a = num($("cA").value), b = num($("cB").value);
    $("calcOut2").innerHTML = isFinite(a) && isFinite(b) && b !== 0 ? "<div><span>" + fmt(a) + " من " + fmt(b) + "</span><b>" + fmt(a / b * 100) + "%</b></div>" : "";
  }

  /* ---------- الأحداث ---------- */
  function bind() {
    $("tabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) showTab(b.dataset.tab); });
    $("monthSel").addEventListener("change", (e) => { month = e.target.value; renderAll(); });
    ["cNum", "cPct", "cA", "cB"].forEach((id) => $(id).addEventListener("input", calc));
    $("logoutBtn").addEventListener("click", () => { if (DEMO) { localStorage.removeItem(LS); location.reload(); } else auth.signOut(); });
    $("deniedOut").addEventListener("click", () => auth.signOut());
    document.addEventListener("input", (e) => {
      const t = e.target;
      const n = t.getAttribute("data-bandname"), p = t.getAttribute("data-bandpct");
      const sn = t.getAttribute("data-subname"), sp = t.getAttribute("data-subpct");
      if (n == null && p == null && sn == null && sp == null) return;
      const arr = theBands();
      if (n != null) arr[+n].name = t.value;
      else if (p != null) arr[+p].percent = num(t.value) || 0;
      else if (sn != null) { if (!arr[+sn].sub) arr[+sn].sub = { name: "", percent: 0 }; arr[+sn].sub.name = t.value; }
      else if (sp != null) { if (!arr[+sp].sub) arr[+sp].sub = { name: "حصة العاملين", percent: 0 }; arr[+sp].sub.percent = num(t.value) || 0; }
      bandsDirty = true;
      paintBandsOut();
    });
    $("bandsAdd").addEventListener("click", () => { theBands().push({ name: "", percent: 0 }); bandsDirty = true; renderBands(lastNet); });
    $("bandsReset").addEventListener("click", () => { bandsDraft = null; bandsDirty = false; renderBands(lastNet); toast("رجعت لآخر تقسيمة محفوظة"); });
    $("bandsSave").addEventListener("click", guard(saveBands));
    $("splitAmr").addEventListener("change", guard(async (e) => {
      const v = num(e.target.value); if (!isFinite(v) || v < 0 || v > 100) { toast("النسبة بين 0 و100"); return; }
      await dbSettings({ amrPct: v }, "نسبة عمرو بقت " + v + "% وأحمد " + r2(100 - v) + "%");
    }));

    const dflt = () => document.querySelectorAll('input[type=date]').forEach((d) => { if (!d.value) d.value = today(); });
    dflt();

    $("partnerForm").addEventListener("submit", guard(async (e) => {
      e.preventDefault(); const f = e.target, pct = num(f.pct.value), name = f.name.value.trim();
      if (!name || !isFinite(pct) || pct < 0 || pct > 100) { toast("اكتب الاسم ونسبة صح"); return; }
      await dbAdd("partners", { name, pct, vendor: f.vendor.value.trim() }, "شريك جديد: " + name + " بنسبة " + pct + "%"); f.reset(); toast("اتضاف");
    }));
    const prev = () => {
      const f = $("saleForm"), p = state.partners.find((x) => x.id === f.partnerId.value), g = num(f.gross.value);
      const pct = f.pct.value ? num(f.pct.value) : p ? (sectionsOf(p)[0] ? sectionsOf(p)[0].pct : (Number(p.pct) || NaN)) : NaN;
      $("salePreview").textContent = p && isFinite(g) && isFinite(pct) ? "عمولتنا: " + money(g * pct / 100) : "";
    };
    $("saleForm").addEventListener("input", prev);
    $("saleForm").addEventListener("submit", guard(async (e) => {
      e.preventDefault(); const f = e.target, p = state.partners.find((x) => x.id === f.partnerId.value), g = num(f.gross.value);
      const pct = f.pct.value ? num(f.pct.value) : p ? p.pct : NaN;
      if (!p || !isFinite(g) || g <= 0 || !isFinite(pct) || pct < 0 || pct > 100) { toast("راجع الشريك والمبلغ والنسبة"); return; }
      const amount = r2(g * pct / 100);
      await dbAdd("sales", { kind: "partner", partnerId: p.id, gross: g, pct, amount, date: f.date.value, note: f.note.value.trim(), receivedBy: f.receivedBy.value, method: f.method.value, received: f.received.checked, ref: f.ref.value.trim() }, "مبيعات " + p.name + " " + money(g) + " بنسبة " + pct + "% = " + money(amount));
      f.gross.value = ""; f.pct.value = ""; f.note.value = ""; f.ref.value = ""; prev(); toast("اتسجل");
    }));
    $("otherForm").addEventListener("submit", guard(async (e) => {
      e.preventDefault(); const f = e.target, a = num(f.amount.value);
      if (!isFinite(a) || a <= 0) { toast("اكتب مبلغ صح"); return; }
      await dbAdd("sales", { kind: "other", amount: r2(a), date: f.date.value, note: f.note.value.trim(), receivedBy: f.receivedBy.value, received: true }, "إيراد تاني " + money(a) + ": " + f.note.value.trim());
      f.amount.value = ""; f.note.value = ""; toast("اتسجل");
    }));
    $("trForm").addEventListener("submit", guard(async (e) => {
      e.preventDefault(); const f = e.target, a = num(f.amount.value);
      if (f.from.value === f.to.value) { toast("من وإلى لازم يختلفوا"); return; }
      if (!isFinite(a) || a <= 0) { toast("اكتب مبلغ صح"); return; }
      await dbAdd("transfers", { from: f.from.value, to: f.to.value, amount: r2(a), date: f.date.value, note: f.note.value.trim() }, "تحويل من " + WHO[f.from.value] + " إلى " + WHO[f.to.value] + " " + money(a));
      f.amount.value = ""; f.note.value = ""; toast("اتسجل");
    }));
    $("expForm").addEventListener("submit", guard(async (e) => {
      e.preventDefault(); const f = e.target, a = num(f.amount.value);
      if (!isFinite(a) || a <= 0) { toast("اكتب مبلغ صح"); return; }
      await dbAdd("expenses", { category: f.category.value, amount: r2(a), paidBy: f.paidBy.value, date: f.date.value, note: f.note.value.trim() }, "مصروف " + f.category.value + " " + money(a) + " (" + WHO[f.paidBy.value] + ")");
      f.amount.value = ""; f.note.value = ""; toast("اتضاف");
    }));
    $("dueForm").addEventListener("submit", guard(async (e) => {
      e.preventDefault(); const f = e.target, a = num(f.amount.value), party = f.party.value.trim();
      if (!party || !isFinite(a) || a <= 0) { toast("اكتب الاسم والمبلغ"); return; }
      await dbAdd("dues", { direction: f.direction.value, party, amount: r2(a), date: f.date.value, note: f.note.value.trim(), paid: false }, (f.direction.value === "forUs" ? "مستحق لينا عند " : "مستحق علينا لـ ") + party + " " + money(a));
      f.party.value = ""; f.amount.value = ""; f.note.value = ""; toast("اتضاف");
    }));
    $("cashForm").addEventListener("submit", guard(async (e) => {
      e.preventDefault(); const f = e.target, cash = {};
      for (const k of ["hand", "vodafone", "instapay", "other"]) { const v = f.elements[k].value.trim() === "" ? 0 : num(f.elements[k].value); if (!isFinite(v) || v < 0) { toast("راجع الأرقام"); return; } cash[k] = r2(v); }
      await dbSettings({ cash }, "تحديث الأرصدة: يد " + money(cash.hand) + "، فودافون " + money(cash.vodafone) + "، إنستاباي " + money(cash.instapay) + "، تاني " + money(cash.other));
      toast("اتحفظ");
    }));

    document.addEventListener("click", guard(async (e) => {
      const d = e.target.closest("[data-del]"), p = e.target.closest("[data-pay]"), ep = e.target.closest("[data-editp]"), gt = e.target.closest("[data-got]"), ol = e.target.closest("[data-orderlog]"), bd = e.target.closest("[data-banddel]");
      if (bd) { theBands().splice(+bd.dataset.banddel, 1); bandsDirty = true; renderBands(lastNet); return; }
      const sa = e.target.closest("[data-subadd]"), sd = e.target.closest("[data-subdel]");
      if (sa) { theBands()[+sa.dataset.subadd].sub = { name: "حصة العاملين", percent: 0 }; bandsDirty = true; renderBands(lastNet); return; }
      if (sd) { delete theBands()[+sd.dataset.subdel].sub; bandsDirty = true; renderBands(lastNet); return; }
      if (ol) { await logOrderSales(ol.dataset.orderlog); return; }
      if (gt) {
        const rec = state.sales.find((x) => x.id === gt.dataset.got); if (!rec) return;
        const by = prompt("مين استلمها؟ اكتب: عمرو أو أحمد أو الشركة", "الشركة");
        const map = { "عمرو": "amr", "أحمد": "ahmed", "احمد": "ahmed", "الشركة": "company" };
        if (!by || !map[by.trim()]) { toast("اكتب عمرو أو أحمد أو الشركة"); return; }
        await dbUpdate("sales", rec.id, { received: true, receivedBy: map[by.trim()] }, "اتقبضت عمولة " + partnerName(rec.partnerId) + " " + money(rec.amount) + " عند " + by.trim());
        return;
      }
      if (d) {
        const [coll, id] = d.dataset.del.split(":"), rec = state[coll].find((x) => x.id === id);
        if (!rec || !confirm("متأكد إنك عايز تحذف؟ الحذف بيتسجل في السجل.")) return;
        const what = coll === "transfers" ? "تحويل " + money(rec.amount) : coll === "partners" ? "الشريك " + rec.name : coll === "sales" ? "عملية " + money(rec.amount) + " بتاريخ " + rec.date : coll === "expenses" ? "مصروف " + rec.category + " " + money(rec.amount) : "مستحق " + rec.party + " " + money(rec.amount);
        await dbDelete(coll, id, "حذف " + what); toast("اتحذف");
      } else if (p) {
        const rec = state.dues.find((x) => x.id === p.dataset.pay); if (!rec) return;
        await dbUpdate("dues", rec.id, { paid: !rec.paid }, (rec.paid ? "رجّع مفتوح: " : "اتدفع: ") + rec.party + " " + money(rec.amount));
      } else if (ep) {
        const rec = state.partners.find((x) => x.id === ep.dataset.editp); if (!rec) return;
        const v = prompt("اسم الشريك الجديد", rec.name);
        if (!v || !v.trim()) return;
        await dbUpdate("partners", rec.id, { name: v.trim() }, "اسم الشريك من " + rec.name + " إلى " + v.trim());
      }
    }));

    $("exportCsv").addEventListener("click", () => {
      const q = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
      const rows = [["النوع", "التاريخ", "الطرف", "المبلغ الأساسي", "النسبة", "المبلغ", "ملاحظة"]];
      state.sales.filter(inMonth).forEach((s) => rows.push([s.kind === "other" ? "إيراد تاني" : "مبيعات شريك", s.date, s.kind === "other" ? "" : partnerName(s.partnerId), s.gross || "", s.pct || "", s.amount, s.note]));
      state.expenses.filter(inMonth).forEach((x) => rows.push(["مصروف", x.date, WHO[x.paidBy] || "", "", "", -x.amount, x.category + " " + (x.note || "")]));
      const blob = new Blob(["\ufeff" + rows.map((r) => r.map(q).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "kollo-accounts-" + month + ".csv"; a.click();
    });

    if ($("pullOrders")) $("pullOrders").addEventListener("click", guard(pullOrders));
    if ($("secPartner")) $("secPartner").addEventListener("change", (e) => { secSel = e.target.value; renderPartners(); });
    if ($("secForm")) $("secForm").addEventListener("submit", guard(async (e) => {
      e.preventDefault(); const f = e.target;
      const p = partnerById(secSel); if (!p) { toast("اختار الشريك الأول"); return; }
      const name = f.name.value.trim(), pctv = num(f.pct.value);
      if (!name || !isFinite(pctv) || pctv <= 0 || pctv > 100) { toast("اكتب اسم القسم ونسبة بين 1 و100"); return; }
      const secs = sectionsOf(p).concat([{ id: "s" + Date.now(), name: name, pct: r2(pctv) }]);
      await dbUpdate("partners", p.id, { sections: secs }, "قسم جديد لـ " + p.name + ": " + name + " بنسبة " + r2(pctv) + "%");
      f.reset(); toast("اتضاف القسم");
    }));
    if ($("linkSearch")) $("linkSearch").addEventListener("input", (e) => { linkTerm = e.target.value; renderLinkList(); });
    if ($("linkOnly")) $("linkOnly").addEventListener("click", () => { linkOnlyUnlinked = !linkOnlyUnlinked; renderLinkList(); toast(linkOnlyUnlinked ? "بيوري اللي مش مربوط بس" : "بيوري الكل"); });
    if ($("syncOrders")) $("syncOrders").addEventListener("click", guard(syncOrders));
    if ($("grocSearch")) $("grocSearch").addEventListener("input", (e) => { grocTerm = e.target.value; renderGrocery(); });
    if ($("grocRefresh")) $("grocRefresh").addEventListener("click", guard(async () => { await loadOrders(); await loadCatalog(); renderAll(); toast("اتحدّث"); }));
    if ($("prSearch")) $("prSearch").addEventListener("input", (e) => { prTerm = e.target.value; renderPrices(); });
    if ($("prOnlyMiss")) $("prOnlyMiss").addEventListener("click", () => {
      prOnlyMiss = !prOnlyMiss;
      $("prOnlyMiss").classList.toggle("primary", prOnlyMiss);
      toast(prOnlyMiss ? "بيوري الناقص بس" : "بيوري الكل");
      renderPrices();
    });
    if ($("prRefresh")) $("prRefresh").addEventListener("click", guard(async () => { await loadCatalog(); await loadPricing(); await loadCoupons(); renderPrices(); renderSim(); toast("اتحدّث"); }));
    if ($("prTable")) $("prTable").addEventListener("change", guard(async (e) => {
      const t = e.target;
      if (t.dataset && t.dataset.pkind != null) { await saveUnitKind(t.dataset.pkind, t.value); return; }
      if (t.dataset && t.dataset.ppct != null) {
        await saveUnitPct(t.dataset.ppct, num(t.value));
        renderPrices(); renderSim();
        return;
      }
      if (!t.dataset || t.dataset.pcost == null) return;
      const pid = t.dataset.pcost, label = t.dataset.v || "";
      await saveUnitCost(pid, label, num(t.value));
      const tr = t.closest("tr");
      const u = priceUnits().find((x) => String(x.pid) === String(pid) && x.price != null && String(x.label || "") === String(label));
      paintUnitRow(tr, u);
      paintMiss();
      renderSim();
    }));
    if ($("prExtra")) {
      $("prExtra").value = extraCost() || "";
      $("prExtra").addEventListener("change", guard(async (e) => {
        const v = num(e.target.value);
        if (!isFinite(v) || v < 0) { toast("اكتب رقم صح"); e.target.value = extraCost() || ""; return; }
        state.settings.extraCost = r2(v);
        if (DEMO) demoSave(); else await db.collection("acctSettings").doc("main").set({ extraCost: r2(v) }, { merge: true });
        await dbLog("تعديل", "تكلفة إضافية للقطعة = " + money(v));
        toast("اتحفظ");
        renderPrices(); renderSim();
      }));
    }
    if ($("simPct")) $("simPct").addEventListener("input", (e) => {
      const v = num(e.target.value);
      simPct = isFinite(v) && v >= 0 ? v : 0;
      if ($("simRange")) $("simRange").value = Math.min(70, simPct);
      renderSim();
    });
    if ($("simRange")) $("simRange").addEventListener("input", (e) => {
      simPct = Number(e.target.value) || 0;
      if ($("simPct")) $("simPct").value = simPct;
      renderSim();
    });
    if ($("simMode")) $("simMode").addEventListener("change", (e) => {
      simMode = e.target.value;
      if ($("simCoupon")) $("simCoupon").hidden = simMode !== "coupon";
      renderSim();
    });
    if ($("simCoupon")) $("simCoupon").addEventListener("change", (e) => { simCouponId = e.target.value; renderSim(); });
    document.addEventListener("change", guard(async (e) => {
      const t = e.target;
      if (t.dataset && t.dataset.linkp != null) {
        const pid = t.dataset.linkp, v = t.value;
        await saveCatalog(pid, { partnerId: v, sectionId: "" }, "ربط المنتج " + pid + " بالشريك " + (partnerName(v) || "بدون"));
        return;
      }
      if (t.dataset && t.dataset.links != null) {
        const pid = t.dataset.links, v = t.value;
        await saveCatalog(pid, { sectionId: v }, "قسم المنتج " + pid + " بقى " + v);
        return;
      }
      if (t.dataset && (t.dataset.gprice != null || t.dataset.gcost != null)) {
        const pid = t.dataset.gprice != null ? t.dataset.gprice : t.dataset.gcost;
        const isPrice = t.dataset.gprice != null;
        const v = num(t.value);
        if (!isFinite(v) || v < 0) { toast("اكتب رقم صح"); renderGrocery(); return; }
        await saveCatalog(pid, isPrice ? { price: r2(v) } : { cost: r2(v) }, (isPrice ? "سعر بيع " : "تكلفة ") + pid + " بقت " + money(v));
        toast("اتحفظ");
        return;
      }
      const bd = t.dataset && t.dataset.banddel != null ? t : null;
      if (bd) return;
    }));
    document.addEventListener("click", guard(async (e) => {
      const sd = e.target.closest("[data-secdel]");
      if (!sd) return;
      const p = partnerById(secSel); if (!p) return;
      const sid = sd.dataset.secdel;
      const secs = sectionsOf(p).filter((x) => x.id !== sid);
      await dbUpdate("partners", p.id, { sections: secs }, "حذف قسم " + sid + " من " + p.name);
      toast("اتحذف القسم");
    }));
  }

  function showTab(t) {
    document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === t));
    document.querySelectorAll(".panel").forEach((p) => (p.hidden = p.id !== "tab-" + t));
    if (location.hash !== "#" + t) history.replaceState(null, "", "#" + t);
  }

  function show(view) { ["loginView", "deniedView", "appView"].forEach((v) => ($(v).hidden = v !== view)); }

  /* ---------- التشغيل ---------- */
  function startReal() {
    firebase.initializeApp(firebaseConfig);
    try { if (typeof APP_CHECK_SITE_KEY === "string" && APP_CHECK_SITE_KEY && firebase.appCheck) firebase.appCheck().activate(APP_CHECK_SITE_KEY, true); } catch (e) { console.warn("App Check", e); }
    auth = firebase.auth(); db = firebase.firestore(); FV = firebase.firestore.FieldValue;
    $("lgPass").value = "";
    $("loginForm").addEventListener("submit", async (e) => {
      e.preventDefault(); $("lgMsg").textContent = "";
      try { await auth.signInWithEmailAndPassword($("lgEmail").value.trim(), $("lgPass").value); }
      catch (err) { $("lgMsg").textContent = ({ "auth/invalid-credential": "الإيميل أو الباسورد غلط", "auth/too-many-requests": "محاولات كتير، استنى شوية", "auth/network-request-failed": "مفيش نت" })[err.code] || "مقدرتش أدخل، جرب تاني"; }
    });
    let unsubs = [];
    auth.onAuthStateChanged((u) => {
      unsubs.forEach((f) => f()); unsubs = [];
      if (!u || u.isAnonymous) { show("loginView"); return; }
      const isAdmin = typeof ADMIN_UIDS !== "undefined" && Array.isArray(ADMIN_UIDS) && ADMIN_UIDS.includes(u.uid);
      if (!isAdmin) { show("deniedView"); return; }
      me = { email: u.email || "", uid: u.uid }; $("whoAmI").textContent = me.email;
      show("appView"); bind2();
      loadCatalog().then(renderAll).catch(() => {});
      loadPricing().then(() => { renderPrices(); renderSim(); }).catch(() => {});
      loadCoupons().then(renderSim).catch(() => {});
      loadOrders().then(renderAll).catch(() => {});
      const watch = (coll) => db.collection(COLLS[coll]).onSnapshot((s) => { state[coll] = s.docs.map((d) => Object.assign({ id: d.id }, d.data())); renderAll(); }, (err) => { console.error(err); toast("مش قادر يقرا البيانات. اتأكد إن الـ rules اتنشرت"); });
      ["partners", "sales", "expenses", "dues", "transfers"].forEach((c) => unsubs.push(watch(c)));
      unsubs.push(db.collection(COLLS.log).orderBy("at", "desc").limit(200).onSnapshot((s) => { state.log = s.docs.map((d) => Object.assign({ id: d.id }, d.data())); renderLog(); }, console.error));
      unsubs.push(db.collection("acctSettings").doc("main").onSnapshot((s) => { if (s.exists) Object.assign(state.settings, s.data()); renderAll(); maybeMigrateBands(); }, console.error));
    });
  }
  let bound = false;
  function bind2() { if (!bound) { bound = true; bind(); const t = (location.hash || "").slice(1); if (t) showTab(t); } }

  if (DEMO) {
    Object.assign(state, demoLoad()); $("demoTag").hidden = false; $("whoAmI").textContent = "";
    show("appView"); bind2(); renderAll();
    loadOrders().then(renderAll).catch(() => {});
    loadPricing().then(() => { renderPrices(); renderSim(); }).catch(() => {});
    loadCoupons().then(() => { renderPrices(); renderSim(); }).catch(() => {});
  } else startReal();
})();
