// ============================================================
//  لوحة المسوّقين — كلو بحسابو
//  كل مسوّق ليه كود ثابت ولينك (الموقع/?m=CODE). العميل اللي ييجي من اللينك
//  بيتثبت على المسوّق ده، والعمولة بتتحسب على الطلبات اللي اتسلّمت بس،
//  وبعد مدة الاسترجاع.
//
//  العمولة نسبة، مش مبلغ ثابت: كل قسم ليه نسبة (عطور 4%، ملابس 3%، بقالة 1.5%،
//  وأي قسم تاني 2% لحد ما يتعدّل). الطلب المخلوط بيتحسب سطر سطر: كل سطر بياخد
//  نسبة القسم بتاعه. العميل اللي بيشتري تاني جوه مدة الربط بياخد نسبة أقل
//  (مضاعف افتراضي 40% من نسبة القسم). وفيه بونص شهري على إجمالي عمولة الشهر
//  حسب عدد العملاء الجداد.
//
//  الحساب كله بيتم هنا من بيانات الطلبات — مفيش أي حاجة بتتكتب من متصفح العميل
//  غير كود المسوّق نفسه. كل النصوص بتترسم كنص عادي (textContent) مش HTML.
// ============================================================
(function () {
  "use strict";
  if (typeof firebaseConfig === "undefined" || !firebaseConfig.apiKey || firebaseConfig.apiKey === "PASTE_HERE") return;

  const $ = (id) => document.getElementById(id);
  const db = firebase.firestore();
  const DAY = 86400000;

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const money = (n) => {
    const v = r2(n);
    return (Math.round(v * 100) % 100 === 0 ? String(Math.round(v)) : v.toFixed(2)) + " ج";
  };
  const pctTxt = (n) => {
    const v = r2(n);
    return (Math.round(v * 100) % 100 === 0 ? String(Math.round(v)) : v.toFixed(2)) + "%";
  };
  const norm = (p) => String(p || "").replace(/\D/g, "").slice(-10);
  const CODE_RE = /^[A-Z0-9]{4,10}$/;
  const deep = (o) => JSON.parse(JSON.stringify(o));

  //  الإعدادات الافتراضية — كلها بتتعدّل من التبويب
  const DEF = {
    active: true,
    windowDays: 30,          // مدة ربط العميل بالمسوّق
    returnDays: 7,           // مدة الاسترجاع قبل ما العمولة تستحق
    repeatMultiplier: 40,    // نسبة من نسبة القسم على الشراء المتكرر
    defaultRate: 1.5,        // نسبة المنتج اللي مالوش قسم
    fixed: 0,                // (قديم) مبلغ ثابت للعميل — مقفول، مفيش صرف بيه
    sectionRates: {
      perfumes: 3, clothes: 2, grocery: 1,
      notebooks: 1.5, planners: 1.5, bags: 1.5, beauty: 1.5, cleaning: 1.5, fatafeet: 1.5
    },
    //  نسبة البراند: فاضية = يرجع لنسبة القسم. الهامش بيكتبه عمرو.
    brands: {
      kollo: { name: "كلو بحسابو", rate: null, margin: 0 },
      malath: { name: "ملاذ", rate: 2, margin: 0 },
      "دُرة": { name: "دُرة", rate: null, margin: 0 }
    },
    productRates: {},
    tiers: [
      { min: 1, max: 29, bonus: 0 },
      { min: 30, max: 74, bonus: 10 },
      { min: 75, max: 0, bonus: 20 }
    ]
  };

  let cfg = deep(DEF);
  let marketers = [];
  let orders = [];
  let payouts = [];
  let catMap = {};           // رقم المنتج -> القسم
  let prodBrand = {};        // رقم المنتج -> البراند (ملاذ / دُرة / كولو)
  let brandIds = [];         // كل البراندات اللي في الموقع + اللي في الإعدادات
  let sections = [];         // أقسام الموقع
  let started = false;
  let busy = false;

  const toDate = (v) => {
    try {
      if (!v) return null;
      if (typeof v.toDate === "function") return v.toDate();
      if (v instanceof Date) return v;
      return null;
    } catch (e) { return null; }
  };
  const dayTxt = (d) => {
    if (!d) return "—";
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    return dd + "/" + mm + "/" + d.getFullYear();
  };
  const monthKey = (d) => (d ? d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") : "");
  const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const monthName = (k) => {
    const p = String(k || "").split("-");
    const m = Number(p[1]);
    return (MONTHS_AR[m - 1] || k) + " " + (p[0] || "");
  };
  const siteBase = () => location.href.replace(/admin\.html.*$/, "");
  const linkFor = (code) => siteBase() + "?m=" + encodeURIComponent(code);

  /* ---------- الأقسام والنسب ---------- */
  function buildSections() {
    const list = [];
    const seen = {};
    const cats = (typeof CATEGORIES !== "undefined" ? CATEGORIES : []);
    cats.forEach((c) => {
      if (!c || !c.id || c.id === "all" || c.page) return;
      if (seen[c.id]) return;
      seen[c.id] = true;
      list.push({ id: c.id, name: c.name || c.id });
    });
    // أي قسم ظهر في منتجات ومش موجود في القايمة (زي منتجات ملاذ)
    Object.keys(catMap).forEach((pid) => {
      const sec = catMap[pid];
      if (!sec || seen[sec]) return;
      seen[sec] = true;
      list.push({ id: sec, name: sec });
    });
    sections = list;
  }

  const sectionOf = (pid) => catMap[String(pid)] || "";
  const brandOf = (pid) => prodBrand[String(pid)] || "kollo";
  const rateFor = (sec) => {
    const v = sec && cfg.sectionRates ? cfg.sectionRates[sec] : undefined;
    return v == null ? Number(cfg.defaultRate || 0) : Number(v || 0);
  };
  const brandCfg = (id) => (cfg.brands && cfg.brands[id]) || null;
  const brandName = (id) => {
    const b = brandCfg(id);
    return (b && b.name) || id || "كلو بحسابو";
  };
  //  ترتيب النسبة: نسبة منتج ← نسبة براند ← نسبة قسم ← النسبة الافتراضية
  function rateForProduct(pid) {
    const pr = cfg.productRates ? cfg.productRates[String(pid)] : null;
    if (pr != null && pr !== "") return { rate: Number(pr) || 0, src: "product" };
    const b = brandCfg(brandOf(pid));
    if (b && b.rate != null && b.rate !== "") return { rate: Number(b.rate) || 0, src: "brand" };
    const sec = sectionOf(pid);
    if (sec) return { rate: rateFor(sec), src: "section" };
    return { rate: Number(cfg.defaultRate || 0), src: "default" };
  }
  const avgSectionRate = () => (sections.length
    ? sections.reduce((t, x) => t + rateFor(x.id), 0) / sections.length
    : Number(cfg.defaultRate || 0));
  const sectionName = (id) => {
    if (!id) return "بدون قسم";
    const s = sections.find((x) => x.id === id);
    return s ? s.name : id;
  };

  //  مثال شهري محسوب من النسب الحالية (عشان الأرقام متبقاش مجردة)
  function monthlyExample() {
    const rate = sections.length
      ? sections.reduce((s, x) => s + rateFor(x.id), 0) / sections.length
      : Number(cfg.defaultRate || 0);
    const customers = 30;
    const avg = 700;
    const comm = r2(customers * avg * rate / 100);
    const pctv = bonusPctFor(customers);
    const bonus = r2(comm * pctv / 100);
    return { rate: r2(rate), customers: customers, avg: avg, comm: comm, pct: pctv, bonus: bonus, total: r2(comm + bonus) };
  }

  function bonusPctFor(count) {
    const t = (cfg.tiers || []).find((x) => count >= Number(x.min || 0) && (Number(x.max || 0) === 0 || count <= Number(x.max)));
    return t ? Number(t.bonus || 0) : 0;
  }

  /* ---------- الحساب ---------- */
  //  تفصيل الطلب لأسطره: كل سطر بياخد نسبة القسم بتاعه
  function splitOrder(o) {
    const items = Array.isArray(o.items) ? o.items : [];
    if (!items.length) {
      // طلبات قديمة من غير أسطر: بنحسب إجمالي المنتجات بالنسبة الافتراضية
      const sub = Number(o.subtotal) || 0;
      const rate = Number(cfg.defaultRate || 0);
      return { lines: [{ sec: "", brand: "kollo", src: "default", sales: sub, rate: rate, comm: r2(sub * rate / 100) }], sales: sub };
    }
    const lines = items.map((it) => {
      const sales = (Number(it.price) || 0) * (Number(it.qty) || 0);
      const sec = sectionOf(it.id);
      const brand = brandOf(it.id);
      const rr = rateForProduct(it.id);
      return { sec: sec, brand: brand, rate: rr.rate, src: rr.src, sales: sales, comm: r2(sales * rr.rate / 100) };
    });
    return { lines: lines, sales: lines.reduce((s, l) => s + l.sales, 0) };
  }

  function compute() {
    const now = Date.now();
    const live = orders
      .filter((o) => o.marketerCode && o.status === "delivered")
      .sort((a, b) => (toDate(a.createdAt) || 0) - (toDate(b.createdAt) || 0));

    const delivDate = (o) => toDate(o.deliveredAt) || toDate(o.createdAt);
    const custKey = (o) => o.marketerCode + "|" + (o.uid || norm(o.phone) || o.name || "");

    //  أول طلب لكل عميل مع المسوّق = العميل الجديد (ومرجع مدة الربط)
    const anchor = {};
    live.forEach((o) => { const k = custKey(o); if (!anchor[k]) anchor[k] = o; });

    const newPerMonth = {};
    live.forEach((o) => {
      const k = custKey(o);
      if (anchor[k] !== o) return;
      const mk = o.marketerCode + "|" + monthKey(delivDate(o));
      newPerMonth[mk] = (newPerMonth[mk] || 0) + 1;
    });

    const mult = Number(cfg.repeatMultiplier || 0) / 100;
    const win = Number(cfg.windowDays || 0);
    const ret = Number(cfg.returnDays || 0);

    const rows = live.map((o) => {
      const d = delivDate(o);
      const first = anchor[custKey(o)];
      const isNew = first === o;
      const anchorDate = delivDate(first) || d;
      const within = !!(d && anchorDate) && (d.getTime() - anchorDate.getTime()) <= win * DAY;

      let kind = "";
      if (isNew) kind = "new";
      else if (within) kind = "repeat";

      const factor = kind === "new" ? 1 : kind === "repeat" ? mult : 0;
      const sp = splitOrder(o);
      const bySec = {};
      const byBrand = {};
      sp.lines.forEach((l) => {
        const k = l.sec || "";
        const b = bySec[k] || (bySec[k] = { sales: 0, rate: l.rate, comm: 0 });
        b.sales += l.sales;
        b.comm += l.comm * factor;
        const bk = l.brand || "kollo";
        const bb = byBrand[bk] || (byBrand[bk] = { sales: 0, comm: 0 });
        bb.sales += l.sales;
        bb.comm += l.comm * factor;
      });
      Object.keys(bySec).forEach((k) => { bySec[k].comm = r2(bySec[k].comm); });
      Object.keys(byBrand).forEach((k) => { byBrand[k].comm = r2(byBrand[k].comm); });

      const amount = r2(Object.keys(bySec).reduce((s, k) => s + bySec[k].comm, 0));
      const paid = o.commissionStatus === "paid";
      const payable = !!(d && (now - d.getTime()) >= ret * DAY);
      const state = paid ? "paid" : amount <= 0 ? "none" : payable ? "accrued" : "pending";

      return {
        id: o.id, code: o.marketerCode, phone: o.phone, customer: o.name,
        date: d, kind: kind, state: state, amount: amount,
        sales: sp.sales || Number(o.subtotal) || 0, total: Number(o.total) || 0,
        bySec: bySec, byBrand: byBrand,
        lines: sp.lines.map((l) => ({ sec: l.sec, brand: l.brand, rate: l.rate, src: l.src, sales: l.sales, comm: r2(l.comm * factor) }))
      };
    });

    const per = {};
    marketers.forEach((m) => {
      per[m.id] = {
        m: m, customers: {}, customersCount: 0, orders: 0, sales: 0,
        first: 0, repeat: 0, bySec: {}, byBrand: {}, accrued: 0, paid: 0, pending: 0,
        rows: [], monthNew: 0, bonusPct: 0, bonus: 0, bonusPaid: 0, due: 0
      };
    });

    rows.forEach((r) => {
      const a = per[r.code];
      if (!a) return;
      a.orders += 1;
      a.sales += r.total;
      a.customers[norm(r.phone) || r.customer || r.id] = true;
      a[r.state] += r.amount;
      if (r.kind === "new") a.first += r.amount;
      if (r.kind === "repeat") a.repeat += r.amount;
      Object.keys(r.bySec).forEach((k) => {
        const t = a.bySec[k] || (a.bySec[k] = { sales: 0, first: 0, repeat: 0 });
        t.sales += r.bySec[k].sales;
        if (r.kind === "new") t.first += r.bySec[k].comm;
        if (r.kind === "repeat") t.repeat += r.bySec[k].comm;
      });
      Object.keys(r.byBrand).forEach((k) => {
        const t = a.byBrand[k] || (a.byBrand[k] = { sales: 0, first: 0, repeat: 0 });
        t.sales += r.byBrand[k].sales;
        if (r.kind === "new") t.first += r.byBrand[k].comm;
        if (r.kind === "repeat") t.repeat += r.byBrand[k].comm;
      });
      a.rows.push(r);
    });

    const thisMonth = monthKey(new Date());
    marketers.forEach((m) => {
      const a = per[m.id];
      a.customersCount = Object.keys(a.customers).length;
      a.monthNew = newPerMonth[m.id + "|" + thisMonth] || 0;
      a.bonusPct = bonusPctFor(a.monthNew);

      const mine = payouts.filter((p) => p.code === m.id || p.marketerId === m.id);
      a.paid = r2(mine.reduce((s, p) => s + (Number(p.amount) || 0), 0));

      //  البونص بيتحسب على الشهور اللي قفلت بس. الشهر الجاري بيتعرض "بعد إغلاق الشهر"
      const paidByMonth = {};
      mine.forEach((p) => {
        if (Array.isArray(p.bonusBreakdown)) {
          p.bonusBreakdown.forEach((b) => {
            if (b && b.month) paidByMonth[b.month] = r2((paidByMonth[b.month] || 0) + (Number(b.amount) || 0));
          });
        } else if (p.bonusMonth && Number(p.bonus) > 0) {
          paidByMonth[p.bonusMonth] = r2((paidByMonth[p.bonusMonth] || 0) + Number(p.bonus));
        }
      });

      const months = {};
      a.rows.forEach((r) => {
        const k = monthKey(r.date);
        if (!k) return;
        const t = months[k] || (months[k] = { comm: 0, newCount: 0 });
        t.comm += r.amount;
      });
      Object.keys(newPerMonth).forEach((k) => {
        const parts = k.split("|");
        if (parts[0] !== m.id) return;
        const t = months[parts[1]] || (months[parts[1]] = { comm: 0, newCount: 0 });
        t.newCount = newPerMonth[k];
      });

      a.monthRows = Object.keys(months).sort().reverse().map((k) => {
        const newCount = months[k].newCount || 0;
        const pctv = bonusPctFor(newCount);
        const bonus = r2(months[k].comm * pctv / 100);
        const paidFor = paidByMonth[k] || 0;
        let state;
        if (k >= thisMonth) state = "open";
        else if (bonus <= 0) state = "none";
        else if (paidFor >= bonus) state = "paid";
        else state = "due";
        return { month: k, newCount: newCount, comm: r2(months[k].comm), pct: pctv, bonus: bonus, paid: paidFor, state: state };
      });

      a.bonusDue = r2(a.monthRows.filter((x) => x.state === "due").reduce((s, x) => s + Math.max(r2(x.bonus - x.paid), 0), 0));
      a.bonusOpen = r2(a.monthRows.filter((x) => x.state === "open").reduce((s, x) => s + x.bonus, 0));
      a.bonus = a.bonusDue;
      a.currentBonus = a.bonusOpen;
      a.due = r2(a.accrued + a.bonusDue);
    });

    return { per: per, rows: rows, thisMonth: thisMonth };
  }

  /* ---------- التحميل ---------- */
  async function load() {
    try {
      const [ms, st, os, ps, cat] = await Promise.all([
        db.collection("marketers").get(),
        db.collection("marketerSettings").doc("config").get(),
        db.collection("orders").get(),
        db.collection("marketerPayouts").get(),
        db.collection("catalog").get()
      ]);
      marketers = ms.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      marketers.sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "ar"));
      if (st.exists) {
        const s = st.data();
        cfg = Object.assign(deep(DEF), s);
        cfg.sectionRates = Object.assign({}, DEF.sectionRates, s.sectionRates || {});
        if (!Array.isArray(cfg.tiers) || !cfg.tiers.length) cfg.tiers = deep(DEF.tiers);
      }
      //  بنجيب كل الطلبات وبنفلتر هنا: مفيش داعي لفهرس مركّب في Firebase
      orders = os.docs.map((d) => Object.assign({ id: d.id }, d.data()))
        .filter((o) => o.marketerCode && !(o.hidden === true || o.deletedAt));
      payouts = ps.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      payouts.sort((a, b) => (toDate(b.createdAt) || 0) - (toDate(a.createdAt) || 0));

      //  خريطة المنتج -> القسم: منتجات products.js + المنتجات المضافة من اللوحة
      catMap = {};
      prodBrand = {};
      const brandSet = {};
      const addProd = (pid, v) => {
        if (v.category) catMap[String(pid)] = v.category;
        const b = v.supplier ? String(v.supplier) : (v.vendor ? String(v.vendor) : "kollo");
        prodBrand[String(pid)] = b;
        brandSet[b] = true;
      };
      (typeof PRODUCTS !== "undefined" ? PRODUCTS : []).forEach((p) => { if (p && p.id != null) addProd(p.id, p); });
      cat.docs.forEach((d) => { addProd(d.id, d.data() || {}); });
      brandSet.kollo = true;
      Object.keys(cfg.brands || {}).forEach((k) => { brandSet[k] = true; });
      brandIds = Object.keys(brandSet);
      buildSections();
    } catch (e) {
      console.warn("marketers load", e);
      const box = $("marketersView");
      if (box) { box.textContent = ""; box.appendChild(el("div", "empty", "مقدرناش نقرا بيانات المسوّقين. اتأكد إنك داخل بحساب أدمن.")); }
      return;
    }
    render();
  }

  /* ---------- الرسم ---------- */
  function numField(label, id, val, hint, attrs) {
    const w = el("label", "mk-f");
    w.appendChild(el("span", "", label));
    const i = document.createElement("input");
    i.id = id;
    i.type = "number";
    i.min = "0";
    i.step = "any";
    i.value = val;
    if (attrs) Object.keys(attrs).forEach((k) => { i.setAttribute(k, attrs[k]); });
    w.appendChild(i);
    if (hint) w.appendChild(el("small", "", hint));
    return w;
  }

  function render() {
    const box = $("marketersView");
    if (!box) return;
    box.textContent = "";
    const data = compute();

    /* ----- إعدادات العمولة ----- */
    const set = el("div", "mk-card");
    set.appendChild(el("h3", "", "إعدادات العمولة"));

    const g1 = el("div", "mk-grid");
    g1.appendChild(numField("مدة ربط العميل (يوم)", "mkWindow", cfg.windowDays, "بعد كده الشراء التاني مش بيتحسب"));
    g1.appendChild(numField("مدة الاسترجاع (يوم)", "mkReturn", cfg.returnDays, "العمولة بتستحق بعدها"));
    g1.appendChild(numField("نسبة الشراء المتكرر من نسبة القسم (%)", "mkRepeat", cfg.repeatMultiplier, "40% يعني قسم 3% يدفع 1.2% على التكرار"));
    g1.appendChild(numField("نسبة المنتج اللي مالوش قسم (%)", "mkDefault", cfg.defaultRate, "بتشتغل لو المنتج مش متسجل تحت قسم"));
    set.appendChild(g1);

    //  جدول البراندات: نسبة المسوّق + هامشك + المتبقي لك
    const brandWrap = el("div", "mk-secwrap");
    brandWrap.appendChild(el("b", "", "نسبة المسوّق لكل براند (لو سيبتها فاضية، بياخد نسبة القسم):"));
    const bTbl = document.createElement("table");
    bTbl.className = "mk-table mk-sectable mk-btbl";
    const bh = document.createElement("tr");
    ["البراند", "نسبة المسوّق %", "هامشك إنت %", "المتبقي لك"].forEach((h) => bh.appendChild(el("th", "", h)));
    const bThead = document.createElement("thead");
    bThead.appendChild(bh);
    bTbl.appendChild(bThead);
    const bBody = document.createElement("tbody");
    const avgRate = avgSectionRate();
    brandIds.forEach((id) => {
      const b = brandCfg(id) || {};
      const tr = document.createElement("tr");
      const tdName = document.createElement("td");
      const nIn = document.createElement("input");
      nIn.type = "text";
      nIn.className = "mk-brandname";
      nIn.value = b.name || id;
      nIn.dataset.brand = id;
      nIn.dataset.field = "name";
      tdName.appendChild(nIn);
      tr.appendChild(tdName);

      const tdRate = document.createElement("td");
      const rIn = document.createElement("input");
      rIn.type = "number";
      rIn.min = "0";
      rIn.step = "any";
      rIn.className = "mk-rate";
      rIn.placeholder = "زي القسم";
      rIn.dataset.brand = id;
      rIn.dataset.field = "rate";
      if (b.rate != null && b.rate !== "") rIn.value = b.rate;
      tdRate.appendChild(rIn);
      tr.appendChild(tdRate);

      const tdM = document.createElement("td");
      const mIn = document.createElement("input");
      mIn.type = "number";
      mIn.min = "0";
      mIn.step = "any";
      mIn.className = "mk-rate";
      mIn.placeholder = "—";
      mIn.dataset.brand = id;
      mIn.dataset.field = "margin";
      if (Number(b.margin) > 0) mIn.value = b.margin;
      tdM.appendChild(mIn);
      tr.appendChild(tdM);

      const hasBrandRate = b.rate != null && b.rate !== "";
      const effRate = hasBrandRate ? Number(b.rate) : avgRate;
      const margin = Number(b.margin) || 0;
      const left = r2(margin - effRate);
      const tdL = el("td", "mk-left " + (margin > 0 ? (left <= 0 ? "bad" : "ok") : "none"));
      tdL.textContent = margin > 0 ? pctTxt(left) : "اكتب هامشك";
      if (margin > 0) {
        tdL.title = "الهامش " + pctTxt(margin) + " − نسبة المسوّق " + pctTxt(effRate) + (hasBrandRate ? "" : " (متوسط الأقسام)");
      }
      tr.appendChild(tdL);
      if (margin > 0 && left <= 0) tr.className = "mk-bad";
      bBody.appendChild(tr);
    });
    bTbl.appendChild(bBody);
    brandWrap.appendChild(bTbl);
    brandWrap.appendChild(el("small", "mk-hint", "المتبقي = هامشك ناقص نسبة المسوّق. الصف الأحمر يعني البراند ده مش بيجيب حاجة أو بيخسرك. لو نسبة المسوّق فاضية، الحساب بيستخدم متوسط نسب الأقسام (لحد ما تحدد نسبة للبراند)."));
    set.appendChild(brandWrap);

    //  جدول الأقسام: النسبة + تقدير طلب 700 ج
    const secWrap = el("div", "mk-secwrap");
    const secTitle = el("b", "", "نسبة كل قسم (العمولة = قيمة سطر المنتجات × نسبة القسم):");
    secWrap.appendChild(secTitle);
    const secTbl = document.createElement("table");
    secTbl.className = "mk-table mk-sectable";
    const sh = document.createElement("tr");
    ["القسم", "النسبة %", "طلب 700 ج بيدفع (أول طلب)", "نفس الطلب لو تكرار"].forEach((h) => sh.appendChild(el("th", "", h)));
    const sThead = document.createElement("thead");
    sThead.appendChild(sh);
    secTbl.appendChild(sThead);
    const sBody = document.createElement("tbody");
    const est = 700;
    sections.forEach((s) => {
      const tr = document.createElement("tr");
      tr.appendChild(el("td", "", s.name));
      const tdRate = document.createElement("td");
      const inp = document.createElement("input");
      inp.type = "number";
      inp.min = "0";
      inp.step = "any";
      inp.className = "mk-rate";
      inp.value = rateFor(s.id);
      inp.dataset.sec = s.id;
      tdRate.appendChild(inp);
      tr.appendChild(tdRate);
      tr.appendChild(el("td", "mk-acc", money(est * rateFor(s.id) / 100)));
      tr.appendChild(el("td", "", money(est * rateFor(s.id) / 100 * Number(cfg.repeatMultiplier || 0) / 100)));
      sBody.appendChild(tr);
    });
    secTbl.appendChild(sBody);
    secWrap.appendChild(secTbl);
    secWrap.appendChild(el("small", "mk-hint", "التقدير على 700 ج منتجات (من غير التوصيل). عدّل النسبة جنب كل قسم واضغط حفظ."));

    const ex = monthlyExample();
    const exBox = el("div", "mk-example");
    exBox.appendChild(el("b", "", "مثال شهري:"));
    exBox.appendChild(el("span", "", "مسوّق جاب " + ex.customers + " عميل في الشهر بمتوسط طلب " + ex.avg + " ج، ومتوسط نسبة الأقسام " + pctTxt(ex.rate)
      + " ← " + money(ex.comm) + " عمولة + بونص " + pctTxt(ex.pct) + " (" + ex.customers + " عميل) = " + money(ex.total) + " في الشهر."));
    exBox.appendChild(el("small", "", "البونص بيتصرف بعد ما الشهر يخلص. المتوسط ده على كل الأقسام، فقسم زي العطور (" + pctTxt(rateFor("perfumes")) + ") بيدفع أكتر وقسم زي البقالة (" + pctTxt(rateFor("grocery")) + ") أقل."));
    secWrap.appendChild(exBox);
    set.appendChild(secWrap);

    //  شرائح البونص الشهري
    const tiers = el("div", "mk-tiers");
    tiers.appendChild(el("b", "", "بونص الشهر (عدد العملاء الجداد في الشهر ← زيادة على إجمالي عمولة الشهر):"));
    (cfg.tiers || []).forEach((t, i) => {
      const row = el("div", "mk-tier");
      row.appendChild(el("span", "", t.min + " – " + (Number(t.max) === 0 ? "+" : t.max)));
      const f = document.createElement("input");
      f.type = "number";
      f.min = "0";
      f.step = "any";
      f.value = t.bonus;
      f.dataset.tier = String(i);
      row.appendChild(f);
      row.appendChild(el("span", "", "%"));
      tiers.appendChild(row);
    });
    set.appendChild(tiers);

    const sv = el("button", "mk-btn", "حفظ الإعدادات");
    sv.type = "button";
    sv.addEventListener("click", saveSettings);
    set.appendChild(sv);
    box.appendChild(set);

    /* ----- إضافة مسوّق ----- */
    const add = el("div", "mk-card");
    add.appendChild(el("h3", "", "إضافة مسوّق"));
    const g2 = el("div", "mk-grid");
    const inp = (id, ph, type) => {
      const w = el("label", "mk-f");
      w.appendChild(el("span", "", ph));
      const i = document.createElement("input");
      i.id = id;
      i.type = type || "text";
      if (id === "mkCode") { i.maxLength = 10; i.dir = "ltr"; i.placeholder = "AHMED7"; }
      if (id === "mkPhone") { i.dir = "ltr"; i.placeholder = "01xxxxxxxxx"; }
      w.appendChild(i);
      return w;
    };
    g2.appendChild(inp("mkName", "اسم المسوّق"));
    g2.appendChild(inp("mkPhone", "الموبايل", "tel"));
    g2.appendChild(inp("mkCode", "الكود (حروف كبيرة وأرقام)"));
    add.appendChild(g2);
    const foot = el("div", "mk-foot");
    foot.appendChild(el("small", "mk-hint", "الكود ثابت ومينفعش يتغيّر بعد الإنشاء. لو محتاج كود تاني، اعمل مسوّق جديد ووقّف القديم."));
    const ab = el("button", "mk-btn", "إضافة");
    ab.type = "button";
    ab.addEventListener("click", addMarketer);
    foot.appendChild(ab);
    add.appendChild(foot);
    add.appendChild(el("p", "mk-status", ""));
    box.appendChild(add);

    /* ----- جدول المسوّقين ----- */
    const card = el("div", "mk-card");
    card.appendChild(el("h3", "", "المسوّقين"));
    if (!marketers.length) {
      card.appendChild(el("div", "empty", "مفيش مسوّقين لسه. ضيف أول واحد من الفورم اللي فوق."));
    } else {
      const wrap = el("div", "mk-scroll");
      const tbl = document.createElement("table");
      tbl.className = "mk-table mk-main";
      const head = ["المسوّق", "عملاء", "طلبات مسلّمة", "مبيعات", "عمولة أول طلب", "عمولة تكرار", "البونص الشهري", "إجمالي مستحق", "مدفوع", "مستني الاسترجاع", "شريحة الشهر", ""];
      const tr = document.createElement("tr");
      head.forEach((h) => tr.appendChild(el("th", "", h)));
      const thead = document.createElement("thead");
      thead.appendChild(tr);
      tbl.appendChild(thead);

      const tb = document.createElement("tbody");
      const tot = { customers: 0, orders: 0, sales: 0, first: 0, repeat: 0, bonus: 0, due: 0, paid: 0, pending: 0 };
      marketers.forEach((m) => {
        const a = data.per[m.id];
        const r = document.createElement("tr");
        if (!m.active) r.className = "off";
        const nameCell = el("td", "mk-name");
        nameCell.appendChild(el("b", "", m.name || "—"));
        nameCell.appendChild(el("small", "", m.id + " · " + (m.active ? "شغّال" : "متوقف")));
        r.appendChild(nameCell);
        r.appendChild(el("td", "", String(a.customersCount)));
        r.appendChild(el("td", "", String(a.orders)));
        r.appendChild(el("td", "", money(a.sales)));
        r.appendChild(el("td", "", money(a.first)));
        r.appendChild(el("td", "", money(a.repeat)));
        const bcell = el("td", "mk-bonus" + (a.bonusDue > 0 ? " mk-acc" : ""));
        if (a.bonusDue > 0) bcell.textContent = money(a.bonusDue);
        else if (a.bonusOpen > 0) bcell.textContent = "مستحق بعد إغلاق الشهر";
        else bcell.textContent = "—";
        if (a.bonusOpen > 0) bcell.appendChild(el("small", "mk-sub", "+" + money(a.bonusOpen) + (a.bonusDue > 0 ? " مستحق بعد الإغلاق" : " متوقع")));
        r.appendChild(bcell);
        r.appendChild(el("td", "mk-acc", money(a.due)));
        r.appendChild(el("td", "", money(a.paid)));
        r.appendChild(el("td", "", money(a.pending)));
        r.appendChild(el("td", "", a.monthNew + " عميل ← +" + pctTxt(a.bonusPct)));

        const acts = el("td", "mk-acts");
        const cp = el("button", "mk-mini", "نسخ الكود"); cp.type = "button";
        cp.addEventListener("click", () => copy(m.id, cp));
        const cl = el("button", "mk-mini", "نسخ اللينك"); cl.type = "button";
        cl.addEventListener("click", () => copy(linkFor(m.id), cl));
        const cv = el("button", "mk-mini", "CSV"); cv.type = "button";
        cv.addEventListener("click", () => exportCsv(m, a, data.thisMonth));
        const py = el("button", "mk-mini pay", "دفع"); py.type = "button";
        py.disabled = a.due <= 0;
        py.addEventListener("click", () => payout(m, a, data.thisMonth));
        const tg = el("button", "mk-mini", m.active ? "إيقاف" : "تشغيل"); tg.type = "button";
        tg.addEventListener("click", () => toggle(m));
        [cp, cl, cv, py, tg].forEach((b) => acts.appendChild(b));
        r.appendChild(acts);

        tb.appendChild(r);
        tot.customers += a.customersCount; tot.orders += a.orders; tot.sales += a.sales;
        tot.first += a.first; tot.repeat += a.repeat; tot.bonus += a.bonus;
        tot.due += a.due; tot.paid += a.paid; tot.pending += a.pending;
      });
      tbl.appendChild(tb);

      const tf = document.createElement("tfoot");
      const trf = document.createElement("tr");
      ["الإجمالي", String(tot.customers), String(tot.orders), money(tot.sales), money(tot.first),
        money(tot.repeat), money(tot.bonus), money(tot.due), money(tot.paid), money(tot.pending), "", ""]
        .forEach((v) => trf.appendChild(el("td", "", v)));
      tf.appendChild(trf);
      tbl.appendChild(tf);

      wrap.appendChild(tbl);
      card.appendChild(wrap);
      card.appendChild(el("p", "mk-hint", "إجمالي مستحق = العمولة الجاهزة للدفع (بعد مدة الاسترجاع) + بونص الشهور اللي قفلت. بونص الشهر الجاري بيتحسب بس وبيتصرف بعد ما الشهر يخلص — مش وسط الشهر. المستني = عمولة لسه جوه مدة الاسترجاع. المدفوع من كشوف الدفع."));
    }
    box.appendChild(card);

    /* ----- كشوف الدفع ----- */
    const pc = el("div", "mk-card");
    pc.appendChild(el("h3", "", "كشوف الدفع"));
    if (!payouts.length) {
      pc.appendChild(el("div", "empty", "مفيش دفعات لسه."));
    } else {
      payouts.slice(0, 12).forEach((p) => {
        const row = el("div", "mk-pay");
        row.appendChild(el("b", "", p.name || p.code || "—"));
        row.appendChild(el("span", "", money(p.amount)));
        if (Number(p.bonus) > 0) row.appendChild(el("span", "", "منها بونص " + money(p.bonus)));
        row.appendChild(el("span", "", dayTxt(toDate(p.createdAt))));
        row.appendChild(el("span", "", (p.orders || []).length + " طلب"));
        pc.appendChild(row);
      });
    }
    box.appendChild(pc);
  }

  /* ---------- الأوامر ---------- */
  function copy(text, btn) {
    const old = btn.textContent;
    const done = () => { btn.textContent = "اتنسخ ✓"; setTimeout(() => { btn.textContent = old; }, 1500); };
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (e) {}
      ta.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
  }

  async function saveSettings() {
    if (busy) return;
    busy = true;
    const st = document.querySelector("#marketersView .mk-status");
    try {
      const rates = Object.assign({}, cfg.sectionRates);
      Array.prototype.forEach.call(document.querySelectorAll("#marketersView input[data-sec]"), (i) => {
        rates[i.dataset.sec] = Number(i.value) || 0;
      });
      const brands = {};
      Array.prototype.forEach.call(document.querySelectorAll("#marketersView input[data-brand]"), (i) => {
        const id = i.dataset.brand;
        const cur = brands[id] || Object.assign({ name: id, rate: null, margin: 0 }, (cfg.brands && cfg.brands[id]) || {});
        const f = i.dataset.field;
        if (f === "name") cur.name = (i.value || "").trim() || id;
        if (f === "rate") cur.rate = i.value === "" ? null : (Number(i.value) || 0);
        if (f === "margin") cur.margin = i.value === "" ? 0 : (Number(i.value) || 0);
        brands[id] = cur;
      });
      const next = {
        active: true,
        brands: brands,
        windowDays: Number($("mkWindow").value) || 0,
        returnDays: Number($("mkReturn").value) || 0,
        repeatMultiplier: Number($("mkRepeat").value) || 0,
        defaultRate: Number($("mkDefault").value) || 0,
        fixed: 0,
        sectionRates: rates,
        tiers: (cfg.tiers || []).map((t, i) => {
          const inp = document.querySelector('#marketersView input[data-tier="' + i + '"]');
          return { min: Number(t.min) || 0, max: Number(t.max) || 0, bonus: inp ? Number(inp.value) || 0 : Number(t.bonus) || 0 };
        }),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      await db.collection("marketerSettings").doc("config").set(next, { merge: true });
      cfg = Object.assign(cfg, next);
      if (st) { st.className = "mk-status ok"; st.textContent = "الإعدادات اتحفظت."; }
      await load();
    } catch (e) {
      console.warn(e);
      if (st) { st.className = "mk-status err"; st.textContent = "مقدرناش نحفظ الإعدادات."; }
    }
    busy = false;
  }

  async function addMarketer() {
    if (busy) return;
    const st = document.querySelector("#marketersView .mk-status");
    const name = ($("mkName").value || "").trim();
    const phone = ($("mkPhone").value || "").replace(/\D/g, "");
    const code = ($("mkCode").value || "").trim().toUpperCase();
    const bad = (t) => { if (st) { st.className = "mk-status err"; st.textContent = t; } };
    if (name.length < 2) return bad("اكتب اسم المسوّق.");
    if (!/^01\d{9}$/.test(phone)) return bad("رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01.");
    if (!CODE_RE.test(code)) return bad("الكود لازم من 4 لـ 10 حروف كبيرة أو أرقام (زي AHMED7).");
    busy = true;
    try {
      const dup = await db.collection("marketers").doc(code).get();
      if (dup.exists) { busy = false; return bad("الكود ده مستخدم بالفعل عند مسوّق تاني."); }
      const clash = await db.collection("refCodes").doc(code).get();
      if (clash.exists) { busy = false; return bad("الكود ده مستخدم في برنامج إحالة العملاء. اختار كود تاني عشان مفيش لبس."); }
      await db.collection("marketers").doc(code).set({
        name: name, phone: phone, code: code, mid: code, uid: "", active: true,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      ["mkName", "mkPhone", "mkCode"].forEach((id) => { const e = $(id); if (e) e.value = ""; });
      if (st) { st.className = "mk-status ok"; st.textContent = "المسوّق اتضاف. الكود: " + code; }
      await load();
    } catch (e) {
      console.warn(e);
      bad("مقدرناش نضيف المسوّق. جرب تاني.");
    }
    busy = false;
  }

  async function toggle(m) {
    if (busy) return;
    busy = true;
    try {
      await db.collection("marketers").doc(m.id).update({ active: !m.active });
      await load();
    } catch (e) { console.warn(e); alert("مقدرناش نغيّر حالة المسوّق."); }
    busy = false;
  }

  async function payout(m, a, thisMonth) {
    if (busy) return;
    const due = a.rows.filter((r) => r.state === "accrued" && r.amount > 0);
    const closedDue = (a.monthRows || []).filter((x) => x.state === "due" && r2(x.bonus - x.paid) > 0);
    const bonusDue = r2(closedDue.reduce((s, x) => s + r2(x.bonus - x.paid), 0));
    const ordersTotal = r2(due.reduce((s, r) => s + r.amount, 0));
    const total = r2(ordersTotal + bonusDue);
    if (total <= 0) return;
    const msg = "تسجيل دفعة " + money(total) + " لـ " + (m.name || m.id) + "؟\n"
      + "عمولات " + due.length + " طلب: " + money(ordersTotal) + "\n"
      + (bonusDue > 0
        ? "بونص شهور مقفلة: " + money(bonusDue) + " (" + closedDue.map((x) => monthName(x.month) + " " + pctTxt(x.pct)).join(" + ") + ")"
        : "مفيش بونص شهور مقفلة");
    const openNote = a.bonusOpen > 0 ? "\nبونص الشهر الجاري (" + money(a.bonusOpen) + ") بيتصرف بعد إغلاق الشهر." : "";
    if (!confirm(msg + openNote)) return;
    busy = true;
    try {
      const payRef = db.collection("marketerPayouts").doc();
      const batch = db.batch();
      due.forEach((r) => {
        batch.update(db.collection("orders").doc(r.id), {
          commissionStatus: "paid",
          commissionAmount: r.amount,
          commissionKind: r.kind,
          commissionPaidAt: firebase.firestore.FieldValue.serverTimestamp(),
          payoutId: payRef.id
        });
      });
      batch.set(payRef, {
        marketerId: m.id, code: m.id, name: m.name || "", phone: m.phone || "",
        amount: total, bonus: bonusDue,
        bonusBreakdown: closedDue.map((x) => ({ month: x.month, amount: r2(x.bonus - x.paid) })),
        bonusMonths: closedDue.map((x) => x.month),
        ordersTotal: ordersTotal,
        orders: due.map((r) => r.id), count: due.length,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      await batch.commit();
      await load();
    } catch (e) { console.warn(e); alert("مقدرناش نسجل الدفعة. جرب تاني."); }
    busy = false;
  }

  function csvFor(m, a, thisMonth) {
    const cell = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
    const kindAr = { new: "عميل جديد", repeat: "شراء متكرر", "": "بره المدة" };
    const stateAr = { paid: "مدفوع", accrued: "مستحق", pending: "مستني الاسترجاع", none: "بدون عمولة" };
    const lines = [];

    lines.push([cell("كشف حساب مسوّق — كلو بحسابو")].join(","));
    lines.push([cell("الاسم"), cell(m.name || ""), cell("الكود"), cell(m.id)].join(","));
    lines.push([cell("التاريخ"), cell(dayTxt(new Date()))].join(","));
    lines.push("");

    lines.push([cell("ملخص الأقسام")].join(","));
    lines.push(["القسم", "المبيعات", "عمولة أول طلب", "عمولة تكرار"].map(cell).join(","));
    let secSales = 0, secFirst = 0, secRepeat = 0;
    Object.keys(a.bySec).forEach((k) => {
      const s = a.bySec[k];
      secSales += s.sales; secFirst += s.first; secRepeat += s.repeat;
      lines.push([sectionName(k), r2(s.sales), r2(s.first), r2(s.repeat)].map(cell).join(","));
    });
    lines.push(["الإجمالي", r2(secSales), r2(secFirst), r2(secRepeat)].map(cell).join(","));
    lines.push("");

    lines.push([cell("ملخص البراندات")].join(","));
    lines.push(["البراند", "المبيعات", "عمولة أول طلب", "عمولة تكرار"].map(cell).join(","));
    Object.keys(a.byBrand).forEach((k) => {
      const x = a.byBrand[k];
      lines.push([brandName(k), r2(x.sales), r2(x.first), r2(x.repeat)].map(cell).join(","));
    });
    lines.push("");

    lines.push([cell("ملخص البونص (بيتصرف بعد إغلاق الشهر)")].join(","));
    lines.push(["الشهر", "عملاء جديدين", "إجمالي عمولة الشهر", "نسبة البونص", "البونص", "الحالة"].map(cell).join(","));
    const monthAr = { paid: "اتصرف", due: "مستحق", open: "بعد إغلاق الشهر", none: "مفيش بونص" };
    (a.monthRows || []).forEach((x) => {
      lines.push([monthName(x.month), x.newCount, r2(x.comm), pctTxt(x.pct), r2(x.bonus), monthAr[x.state] || x.state].map(cell).join(","));
    });
    lines.push("");
    lines.push([cell("إجمالي مستحق"), cell(r2(a.due)), cell("مدفوع"), cell(r2(a.paid)), cell("مستني الاسترجاع"), cell(r2(a.pending))].join(","));
    lines.push("");

    lines.push([cell("الطلبات")].join(","));
    lines.push(["رقم الطلب", "التاريخ", "العميل", "الموبايل", "النوع", "قيمة المنتجات", "الإجمالي", "البراند · القسم · النسبة", "العمولة", "الحالة"].map(cell).join(","));
    a.rows.forEach((r) => {
      const srcAr = { product: "نسبة منتج", brand: "نسبة براند", section: "نسبة قسم", default: "افتراضي" };
      const detail = (r.lines || []).map((l) => brandName(l.brand) + " · " + sectionName(l.sec) + " "
        + Math.round(l.sales) + "×" + pctTxt(l.rate) + "=" + r2(l.comm) + " (" + (srcAr[l.src] || l.src) + ")").join(" | ");
      lines.push([r.id, dayTxt(r.date), r.customer || "", r.phone || "", kindAr[r.kind] || r.kind,
        r2(r.sales), r2(r.total), detail, r2(r.amount), stateAr[r.state] || r.state].map(cell).join(","));
    });

    return "\uFEFF" + lines.join("\n");
  }

  function exportCsv(m, a, thisMonth) {
    const csv = csvFor(m, a, thisMonth);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "kashf-" + m.id + ".csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => { try { URL.revokeObjectURL(link.href); } catch (e) {} }, 5000);
  }

  window.KOLLO_ADMIN_MARKETERS = {
    show: function () {
      if (started) { render(); return; }
      started = true;
      load();
    },
    //  كشف الحساب كنص (نفس اللي بيتنزّل CSV) — بيتستخدم في المعاينة والاختبار
    csvText: function (code) {
      const data = compute();
      const m = marketers.find((x) => x.id === code) || marketers[0];
      if (!m) return "";
      return csvFor(m, data.per[m.id], data.thisMonth);
    }
  };
})();
