// ============================================================
//  الرئيسية: "اقتراحاتنا" + "حاجات حلوة" — كلو بحسابو
//  الحساب كله في المتصفح. مفيش أي قراءة زيادة من Firebase
//  غير قراءة واحدة لطلبات الحساب المسجل (وبتتحفظ كاش 6 ساعات).
//
//  إشارات الاقتراح من الأقوى للأضعف:
//   1) منتج محفوظ في المحفوظات
//   2) منتج اتفتح ومطلبهوش (واللي اتضاف للسلة واتساب وزنه أقل شوية)
//   3) نفس البراند / نفس القسم بتاع أي حاجة فوق
//   4) منتجات عشوائية لو مفيش أي إشارة (أول زيارة)
//  اللي اشتُرِي قبل كده مش بيتقترح خالص.
// ============================================================
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const LS_VIEWS = "kollo_views";      // آخر 100 منتج اتفتحوا
  const LS_ORDERS = "kollo_orders";    // طلبات الجهاز (أرقام المنتجات + الموبايل)
  const LS_ADDED = "kollo_added";      // منتجات اتضافت للسلة قبل كده
  const LS_FS = "kollo_orders_fs";     // كاش طلبات الحساب من Firebase
  const MAX_VIEWS = 100;
  const MAX_ORDERS = 50;
  const MAX_ADDED = 300;
  const ROW = 10;                      // عدد الكروت في صف اقتراحاتنا
  const SWEET_ROW = 12;                // أقصى عدد في صف حاجات حلوة
  const FS_TTL = 6 * 3600e3;

  /* ---------- تخزين آمن: أي مشكلة في المتصفح = تاريخ فاضي، مش خطأ ---------- */
  const toNum = (x) => {
    if (x === null || x === undefined || x === "") return null;
    const n = Number(x);
    return isFinite(n) ? n : null;
  };
  function read(key, fb) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fb;
      const v = JSON.parse(raw);
      return v === null || v === undefined ? fb : v;
    } catch (e) { return fb; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
  function idList(v) {
    if (!Array.isArray(v)) return [];
    const out = [];
    v.forEach((x) => { const n = toNum(x); if (n !== null && out.indexOf(n) < 0) out.push(n); });
    return out;
  }

  /* ---------- عشوائية ثابتة في نفس الجلسة (الصف ميتلخبطش كل ثانية) ---------- */
  let seed = 0;
  try {
    seed = Number(sessionStorage.getItem("kollo_rec_seed")) || 0;
    if (!seed) { seed = Math.floor(Math.random() * 1e9) + 1; sessionStorage.setItem("kollo_rec_seed", String(seed)); }
  } catch (e) { seed = Math.floor(Math.random() * 1e9) + 1; }
  function rnd() {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  }

  /* ---------- المشاهدات ---------- */
  function views() {
    const raw = read(LS_VIEWS, []);
    if (!Array.isArray(raw)) return [];
    const out = [];
    const seen = {};
    raw.forEach((v) => {
      const id = toNum(v && v.id);
      if (id === null || seen[id]) return;
      seen[id] = 1;
      const c = toNum(v && v.count);
      out.push({ id: id, ts: toNum(v && v.ts) || 0, count: Math.max(1, Math.min(999, c || 1)) });
    });
    return out.slice(0, MAX_VIEWS);
  }
  function recordView(rawId) {
    const id = toNum(rawId);
    if (id === null) return;
    const list = views();
    const prev = list.filter((v) => v.id === id)[0];
    const rest = list.filter((v) => v.id !== id);
    rest.unshift({ id: id, ts: Date.now(), count: prev ? Math.min(999, prev.count + 1) : 1 });
    write(LS_VIEWS, rest.slice(0, MAX_VIEWS));
    cache.key = "";
  }

  /* ---------- اللي اتضاف للسلة قبل كده ---------- */
  function addedIds() { return idList(read(LS_ADDED, [])); }
  function markAdded(rawId) {
    const id = toNum(rawId);
    if (id === null) return;
    const list = addedIds();
    if (list.indexOf(id) >= 0) return;
    list.unshift(id);
    write(LS_ADDED, list.slice(0, MAX_ADDED));
    cache.key = "";
  }

  /* ---------- الطلبات ---------- */
  function orders() {
    const raw = read(LS_ORDERS, []);
    if (!Array.isArray(raw)) return [];
    const out = [];
    raw.forEach((o) => {
      if (!o || !Array.isArray(o.ids)) return;
      out.push({
        ids: idList(o.ids),
        phone: typeof o.phone === "string" ? o.phone.replace(/\D/g, "") : "",
        at: toNum(o.at) || 0
      });
    });
    return out.slice(0, MAX_ORDERS);
  }
  function currentPhone() {
    const c = read("kollo_cust", null);
    return c && typeof c.phone === "string" ? c.phone.replace(/\D/g, "") : "";
  }
  function fsOrderIds() {
    const c = read(LS_FS, null);
    if (c && Array.isArray(c.ids) && toNum(c.at) && Date.now() - c.at < FS_TTL) return idList(c.ids);
    return null;
  }
  function orderedIds() {
    const set = {};
    const phone = currentPhone();
    orders().forEach((o) => {
      if (phone && o.phone && o.phone !== phone) return;   // طلبات رقم تاني على نفس الجهاز
      o.ids.forEach((id) => { set[id] = 1; });
    });
    const fs = fsOrderIds();
    if (fs) fs.forEach((id) => { set[id] = 1; });
    return set;
  }
  function recordOrder(items, phone) {
    const ids = [];
    (Array.isArray(items) ? items : []).forEach((i) => {
      const n = toNum(i && i.id);
      if (n !== null && ids.indexOf(n) < 0) ids.push(n);
    });
    if (!ids.length) return;
    const list = orders();
    list.unshift({ ids: ids, phone: String(phone || "").replace(/\D/g, ""), at: Date.now() });
    write(LS_ORDERS, list.slice(0, MAX_ORDERS));
    cache.key = "";
    render();
  }
  // قراءة واحدة لطلبات الحساب المسجل (نفس استعلام صفحة الحساب)، وبتتحفظ كاش
  let fsTried = false;
  function pullFsOrders(tries) {
    const K = window.KOLLO;
    if (!K || !K.enabled || !K.user || K.user.isAnonymous || !window.firebase || !firebase.firestore) {
      if (tries > 0) setTimeout(() => pullFsOrders(tries - 1), 2000);
      return;
    }
    if (fsTried || fsOrderIds()) return;
    fsTried = true;
    try {
      firebase.firestore().collection("orders").where("uid", "==", K.user.uid).limit(50).get()
        .then((snap) => {
          const ids = [];
          snap.forEach((d) => {
            const o = d.data() || {};
            if (o.hidden === true || o.deletedAt) return;   // طلب محذوف من اللوحة مش بيتحسب
            (Array.isArray(o.items) ? o.items : []).forEach((i) => {
              const n = toNum(i && i.id);
              if (n !== null && ids.indexOf(n) < 0) ids.push(n);
            });
          });
          write(LS_FS, { at: Date.now(), ids: ids });
          cache.key = "";
          render();
        })
        .catch(() => {});
    } catch (e) {}
  }

  /* ---------- منتجات الصفحة ---------- */
  const catOf = (id) => (typeof CATEGORIES !== "undefined" && Array.isArray(CATEGORIES) ? CATEGORIES.filter((c) => c.id === id)[0] : null) || null;
  const isHiddenCat = (id) => (typeof catHidden === "function" ? catHidden(id) : false);
  const brandOfP = (p) => (typeof brandOf === "function" ? brandOf(p) : (p && (p.brand || p.vendor)) || "");
  const byId = (id) => (typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS) ? PRODUCTS.filter((p) => p && p.id === id)[0] : null) || null;

  function pool() {
    if (typeof PRODUCTS === "undefined" || !Array.isArray(PRODUCTS) || typeof CATEGORIES === "undefined") return [];
    return PRODUCTS.filter((p) => p && catOf(p.category) && !isHiddenCat(p.category) && p.inStock !== false);
  }

  /* ---------- المحرك ---------- */
  let cache = { key: "", list: [] };

  function signalKey() {
    const sv = typeof savedIds !== "undefined" && Array.isArray(savedIds) ? savedIds.length : 0;
    return [Object.keys(orderedIds()).length, sv, views().length, addedIds().length, seed].join("|");
  }

  function pick(limit) {
    const all = pool();
    if (!all.length) return [];
    const ordered = orderedIds();
    const saved = {};
    (typeof savedIds !== "undefined" && Array.isArray(savedIds) ? savedIds : []).forEach((id) => { const n = toNum(id); if (n !== null) saved[n] = 1; });
    const added = {};
    addedIds().forEach((id) => { added[id] = 1; });
    const seen = views();

    // براند/قسم كل حاجة اتعملت معاها حاجة
    const brandW = {}, catW = {};
    const bump = (p, w) => {
      if (!p) return;
      const b = brandOfP(p);
      if (b) brandW[b] = (brandW[b] || 0) + w;
      catW[p.category] = (catW[p.category] || 0) + w * 0.6;
    };
    Object.keys(ordered).forEach((id) => bump(byId(Number(id)), 3));
    Object.keys(saved).forEach((id) => bump(byId(Number(id)), 2));
    seen.forEach((v) => bump(byId(v.id), 1));

    const rows = [];
    all.forEach((p) => {
      if (ordered[p.id]) return;                       // اللي اشتراه قبل كده مش بنقترحه
      let s = 0, sig = false;
      if (saved[p.id]) { s += 100; sig = true; }
      const v = seen.filter((x) => x.id === p.id)[0];
      if (v) {
        // مفتوح ومطلبهوش: 30. ولو كان ضافه للسلة وسابه: 22 (قرب يطلب أكتر).
        s += (added[p.id] ? 22 : 30) + Math.min(4, v.count - 1) * 2;
        sig = true;
      }
      const b = brandW[brandOfP(p)] || 0;
      const c = catW[p.category] || 0;
      if (b) { s += Math.min(12, b * 1.5); sig = true; }
      if (c) { s += Math.min(6, c); sig = true; }
      s += rnd();                                      // كسر التعادل
      rows.push({ p: p, s: s, sig: sig });
    });
    rows.sort((a, b) => b.s - a.s);

    const out = [], have = {};
    rows.forEach((r) => {
      if (r.sig && out.length < limit) { out.push(r.p); have[r.p.id] = 1; }
    });
    if (out.length < limit) {
      const rest = rows.filter((r) => !have[r.p.id]).map((r) => r.p);
      for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        const t = rest[i]; rest[i] = rest[j]; rest[j] = t;
      }
      rest.slice(0, limit - out.length).forEach((p) => { out.push(p); have[p.id] = 1; });
    }
    return out.slice(0, limit);
  }

  /* ---------- مفتاح "حاجات حلوة" ---------- */
  function sweetOn() {
    const C = window.KOLLO_CATALOG;
    if (C && C.flags && typeof C.flags.sweet === "boolean") return C.flags.sweet;
    return typeof STORE !== "undefined" && STORE.sweetOn === true;
  }
  function sweetList() {
    if (!sweetOn() || typeof PRODUCTS === "undefined" || !Array.isArray(PRODUCTS)) return [];
    return PRODUCTS.filter((p) => p && p.category === "sweet" && !isHiddenCat("sweet") && p.inStock !== false).slice(0, SWEET_ROW);
  }

  /* ---------- الرسم ---------- */
  function fill(bandId, rowId, list) {
    const band = $(bandId), row = $(rowId);
    if (!band || !row) return;
    if (typeof cardHTML !== "function") return;
    const html = list.map((p) => cardHTML(p)).join("");
    if (row.innerHTML !== html) row.innerHTML = html;
    row.hidden = !list.length;
    band.hidden = !list.length;      // قسم فاضي = مفيش أي أثر ليه في الصفحة
  }

  function render() {
    try {
      if (!$("suggestBand")) return;
      const key = signalKey();
      if (key !== cache.key) cache = { key: key, list: pick(ROW) };
      fill("suggestBand", "suggestRow", cache.list);
      fill("sweetBand", "sweetRow", sweetList());
    } catch (e) {
      if (window.console) console.warn("recommend", e);
    }
  }

  /* ---------- التوصيل بأحداث الصفحة ---------- */
  function hook() {
    if (typeof window.renderProducts === "function" && !window.renderProducts.__rec) {
      const orig = window.renderProducts;
      const wrapped = function () {
        const r = orig.apply(this, arguments);
        try { render(); } catch (e) {}
        return r;
      };
      wrapped.__rec = true;
      window.renderProducts = wrapped;
    }
    if (typeof window.addToCart === "function" && !window.addToCart.__rec) {
      const origAdd = window.addToCart;
      const wrappedAdd = function (id) {
        try { markAdded(id); } catch (e) {}
        return origAdd.apply(this, arguments);
      };
      wrappedAdd.__rec = true;
      window.addToCart = wrappedAdd;
    }
    const K = window.KOLLO;
    if (K && typeof K.saveOrder === "function" && !K.saveOrder.__rec) {
      const origSave = K.saveOrder;
      const wrappedSave = function (order) {
        const p = origSave.apply(this, arguments);
        if (p && typeof p.then === "function") {
          return p.then((res) => {
            if (res && order && Array.isArray(order.items)) { try { recordOrder(order.items, order.phone); } catch (e) {} }
            return res;
          });
        }
        return p;
      };
      wrappedSave.__rec = true;
      K.saveOrder = wrappedSave;
    }
  }

  // فتح كارت المنتج = مشاهدة
  document.addEventListener("click", (e) => {
    const o = e.target && e.target.closest ? e.target.closest("[data-open]") : null;
    if (o) { try { recordView(o.dataset.open); } catch (err) {} }
  }, true);

  // حفظ منتج بيغيّر الترتيب (من غير ما نعيد رسم الصف تحت إيد العميل)
  window.addEventListener("kollo-saved", () => { cache.key = ""; });

  hook();
  try { (typeof cart !== "undefined" && Array.isArray(cart) ? cart : []).forEach((i) => markAdded(i && i.id)); } catch (e) {}
  render();
  setTimeout(hook, 300);
  setTimeout(() => pullFsOrders(3), 1500);
  window.addEventListener("load", () => { render(); });
  window.KOLLO_REC = {
    render: render,
    reset: function () { cache = { key: "", list: [] }; render(); },
    pick: pick,
    views: views,
    ordered: orderedIds
  };
})();
