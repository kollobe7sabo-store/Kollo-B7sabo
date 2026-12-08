// ============================================================
//  كتالوج اللوحة — كلو بحسابو
//  بيقرأ الأسعار والخصومات والبانرات اللي بتتعدل من لوحة الطلبات
//  (Firestore: catalog/{pid} و siteBanners/{id}) وبيطبقها على الموقع.
//  لو Firebase مش متظبط أو مفيش نت: الموقع شغال بالأسعار اللي في products.js عادي.
//  الأسعار والبانرات بتتخزن كوبي في المتصفح، فالصفحة بتفتح بالسعر الصح من أول لحظة.
// ============================================================
(function () {
  "use strict";

  const C = {
    ready: false,
    edits: {},                                  // "12" -> { price, offerPercent, inOffers, inBest }
    customRaw: [],
    custom: [],                                  // منتجات اتضافت من اللوحة
    banners: { kollo: [], malath: [] },          // بانرات من اللوحة
    fetched: {},                                 // أكواد اتجابت بالاسم (مش عامة)
    fetchCoupon: fetchCoupon,
    couponList: null,                            // أكواد الخصم من Firebase (null = لسه ماتحملتش)
    // مفاتيح أقسام الرئيسية من Firebase (siteSettings/home). null = لسه ماتعرفناش، فبنستخدم اللي في settings.js
    flags: { sweet: null },
    storeOf: (p) => (p && p.store) || "kollo",
    bestIds: bestIds,
    offerItems: offerItems,
    bannersFor: bannersFor,
    productOf
  };
  window.KOLLO_CATALOG = C;

  const LS = "kollo_catalog_v2";
  // كاش ١٠ دقايق: طول ما النسخة المحفوظة أحدث من كده، منسألش Firebase خالص.
  // الريفريش اليدوي للصفحة (أو ?fresh=1) بيتخطى الكاش وبيجيب بيانات جديدة دايمًا.
  const CACHE_MS = 10 * 60 * 1000;
  let cacheAt = 0;                     // وقت آخر نسخة جت من السيرفر (مش وقت الفتح)
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function productOf(id) {
    if (typeof PRODUCTS === "undefined") return null;
    return PRODUCTS.find((p) => String(p.id) === String(id)) || null;
  }

  /* ---------- اللوحة الافتراضية (من الكود) ---------- */
  function staticBest(store) {
    if (store === "malath") return typeof MALATH !== "undefined" && Array.isArray(MALATH.best) ? MALATH.best.slice() : [];
    return typeof BEST_SELLERS !== "undefined" ? BEST_SELLERS.slice() : [];
  }
  function staticOffers(store) {
    if (store === "malath") return typeof MALATH !== "undefined" && Array.isArray(MALATH.offers) ? MALATH.offers.slice() : [];
    if (typeof OFFER === "undefined" || !OFFER || !Array.isArray(OFFER.items)) return [];
    return OFFER.items.map((i) => ({ id: i.id, percent: Number(i.percent) || 0 }));
  }
  function staticBanners(store) {
    if (store === "malath") return typeof MALATH !== "undefined" && Array.isArray(MALATH.banners) ? MALATH.banners.slice() : [];
    return typeof BANNERS !== "undefined" ? BANNERS.slice() : [];
  }

  /* ---------- باند الأكثر مبيعاً لمتجر ---------- */
  function bestIds(store) {
    if (typeof PRODUCTS === "undefined") return [];
    const seeded = staticBest(store).map(String);
    const out = [];
    PRODUCTS.filter((p) => C.storeOf(p) === store).forEach((p) => {
      const e = C.edits[String(p.id)];
      const on = e && typeof e.inBest === "boolean" ? e.inBest : seeded.includes(String(p.id));
      if (on) out.push(p.id);
    });
    // ترتيب: زي ما هو في اللوحة لو المستخدم رتّب، وإلا ترتيب المنتجات
    const order = staticBest(store).filter((id) => out.includes(id));
    return out.slice().sort((a, b) => {
      const ia = order.indexOf(a), ib = order.indexOf(b);
      return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
    });
  }

  /* ---------- باند العروض لمتجر (منتج + نسبة الخصم) ---------- */
  function offerItems(store) {
    if (typeof PRODUCTS === "undefined") return [];
    const seeded = staticOffers(store);
    const out = [];
    PRODUCTS.filter((p) => C.storeOf(p) === store).forEach((p) => {
      const e = C.edits[String(p.id)];
      const s = seeded.find((x) => String(x.id) === String(p.id));
      const on = e && typeof e.inOffers === "boolean" ? e.inOffers : !!s;
      if (!on) return;
      const pct = e && Number(e.offerPercent) > 0 ? Number(e.offerPercent) : s ? Number(s.percent) || 0 : 0;
      if (pct > 0 && pct < 100) out.push({ id: p.id, percent: pct });
    });
    return out;
  }

  /* ---------- بانرات متجر: اللي في اللوحة الأول، وإلا اللي في الكود ---------- */
  function bannersFor(store) {
    const dyn = C.banners[store] || [];
    if (dyn.length) return dyn.map((b) => ({ ...b, go: goOf(b) }));
    return staticBanners(store);
  }
  function goOf(b) {
    const l = String(b.link || "").trim();
    if (!l) return {};
    if (/^https?:/i.test(l)) return { href: l };
    if (l === "offers" || l === "suggest" || l === "cooks") return { view: l };
    if (l.indexOf("malath:") === 0) return { msec: l.slice(7) };
    if (l === "malath") return { page: "malath" };
    return {};
  }


  /* ---------- منتجات مضافة من اللوحة (catalog/{رقم} فيها custom: true) ---------- */
  function customFromDoc(id, v) {
    const cl = (s, n) => String(s == null ? "" : s).replace(/[<>"`\\]/g, "").replace(/'/g, "\u2019").trim().slice(0, n);
    const okImg = (u) => typeof u === "string" && u.length < 400000 && (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(u) || /^images\/[A-Za-z0-9_.\-]+$/.test(u));
    const num = Number(id);
    const price = Math.round((Number(v.price) || 0) * 100) / 100;
    const name = cl(v.name, 80);
    if (!(num > 0) || !name || !(price > 0)) return null;
    const imgs = (Array.isArray(v.images) ? v.images : []).filter(okImg).slice(0, 4);
    const colors = cl(v.colors, 80);
    const sizes = (Array.isArray(v.sizes) ? v.sizes : []).map((x) => cl(x, 12)).filter(Boolean).slice(0, 12);
    const features = (Array.isArray(v.features) ? v.features : []).map((x) => cl(x, 60)).filter(Boolean).slice(0, 8);
    const p = {
      id: num, store: "kollo", category: cl(v.category, 30) || "clothes", name: name, price: price, oldPrice: 0,
      emoji: cl(v.emoji, 4) || "\uD83D\uDECD\uFE0F", image: imgs[0] || "", images: imgs, badge: cl(v.badge, 20),
      inStock: v.inStock !== false, desc: cl(v.desc, 160), details: cl(v.details, 2000), features: features,
      specs: colors ? [["\u0627\u0644\u0623\u0644\u0648\u0627\u0646", colors]] : [], _custom: true
    };
    const vendor = cl(v.vendor, 40);
    if (vendor) p.vendor = vendor;
    if (sizes.length) p.sizes = sizes;
    return p;
  }
  // يضيف المنتجات المضافة لـ PRODUCTS ويشيل اللي اتمسح
  function syncCustom(list) {
    if (typeof PRODUCTS === "undefined") return;
    const keep = {};
    (list || []).forEach((c) => {
      keep[String(c.id)] = true;
      const ex = PRODUCTS.find((p) => String(p.id) === String(c.id));
      if (!ex) PRODUCTS.push(c);
      else if (ex._custom) { Object.assign(ex, c); delete ex._base; }
    });
    for (let i = PRODUCTS.length - 1; i >= 0; i--) if (PRODUCTS[i]._custom && !keep[String(PRODUCTS[i].id)]) PRODUCTS.splice(i, 1);
  }

  /* ---------- تطبيق الأسعار والخصومات على PRODUCTS ---------- */
  function applyPrices() {
    if (typeof PRODUCTS === "undefined") return;
    PRODUCTS.forEach((p) => {
      if (!p._base) p._base = { price: Number(p.price) || 0, oldPrice: Number(p.oldPrice) || 0, badge: p.badge || "", details: p.details, sizes: p.sizes, variants: p.variants, flavours: p.flavours, name: p.name, brand: p.brand || "" };
      p.name = p._base.name;
      p.brand = p._base.brand;
      p.details = p._base.details;
      p.sizes = p._base.sizes;
      p.variants = p._base.variants;
      p.flavours = p._base.flavours;
      p.detailsEn = "";
      p.price = p._base.price;
      p.oldPrice = p._base.oldPrice;
      p.badge = p._base.badge;
      p._offer = false;
      p.upsell = null;
      p._adminPrice = false;
      p._adminDiscount = 0;
    });
    // 1) سعر اللوحة
    Object.keys(C.edits).forEach((k) => {
      const p = productOf(k), e = C.edits[k];
      if (!p || !e) return;
      // اسم المنتج والبراند من اللوحة (بيغلبوا اللي في الكود). براند "" = من غير براند.
      if (typeof e.name === "string" && e.name.trim()) p.name = String(e.name).trim().slice(0, 80);
      if (typeof e.brand === "string") p.brand = String(e.brand).trim().slice(0, 40);
      // وصف المنتج من اللوحة (عربي، والإنجليزي محفوظ لزرار اللغة)
      if (e.details) p.details = e.details;
      if (e.detailsEn) p.detailsEn = e.detailsEn;
      // ربط منتج (Upsell): منتج واحد + نص الرسالة، بيتحفظوا مع المنتج في الكتالوج
      if (e.upsell && e.upsell.productId != null && String(e.upsell.text || "").trim()) {
        p.upsell = { productId: String(e.upsell.productId), text: String(e.upsell.text).trim().slice(0, 120), enabled: e.upsell.enabled !== false };
      }
      if (Array.isArray(e.sizes) && e.sizes.length) p.sizes = e.sizes.slice();   // مقاسات من اللوحة بتغلب مقاسات الكود
      if (Array.isArray(e.flavours) && e.flavours.length) p.flavours = e.flavours.slice();   // نكهات من اللوحة
      // أحجام البقالة من اللوحة (كل حجم بسعره) — بتغلب اللي في الكود
      if (Array.isArray(e.variants) && e.variants.length) {
        p.variants = e.variants.map((v) => ({
          label: String(v.label || "").slice(0, 20),
          price: Math.max(0, Math.round((Number(v.price) || 0) * 100) / 100),
          oldPrice: Math.max(0, Math.round((Number(v.oldPrice) || 0) * 100) / 100),
          image: typeof v.image === "string" ? v.image : "",
          inStock: v.inStock !== false
        })).filter((v) => v.label && v.price > 0);
      }
      const price = Number(e.price) || 0;
      if (price > 0) {
        p.price = Math.round(price * 100) / 100;   // من غير ما نلغي القروش: 17.99 تفضل 17.99
        p.oldPrice = p._base.price > p.price ? p._base.price : 0;
        p._adminPrice = true;
      }
      if (Number(e.cost) > 0) p.cost = Math.round(Number(e.cost));
      if (e.partnerId) p.partnerId = String(e.partnerId);
      if (e.sectionId) p.sectionId = String(e.sectionId);
      if (e.gsec) p.gsec = String(e.gsec);
      if (typeof e.hidden === "boolean") p.hidden = e.hidden;
      // السعر المبدئي (placeholder): لو اللوحة حفظت إنه خلاص اتحدد، الشارة بتتشال من عليه
      if (typeof e.priceEst === "boolean") p.priceEst = e.priceEst;
      if (Array.isArray(p.variants) && p.variants.length) {
        p.price = Math.min.apply(null, p.variants.map((v) => Number(v.price) || 0));
        p.oldPrice = 0;
      }
      // السعر القديم (المشطوب) من اللوحة: رقم أكبر من السعر الحالي = بيظهر مشطوب مع شارة "خصم". صفر = من غير شطب.
      if (typeof e.oldPrice === "number") {
        p.oldPrice = e.oldPrice > p.price ? Math.round(e.oldPrice) : 0;
        p._adminPrice = true;
        if (p.oldPrice > 0) { if (!/خصم/.test(p.badge || "")) p.badge = "خصم"; }
        else if (/^خصم/.test(p.badge || "")) p.badge = "";
      }
    });
    // 2) خصم باند العروض فوق السعر
    ["kollo", "malath"].forEach((st) => {
      offerItems(st).forEach(({ id, percent }) => {
        const p = productOf(id);
        if (!p) return;
        p._offer = true;
        p._adminDiscount = percent;
        if (Array.isArray(p.variants) && p.variants.length) {
          p.variants = p.variants.map((v) => {
            const before = Number(v.price) || 0;
            return Object.assign({}, v, { oldPrice: before, price: Math.max(1, Math.round((before * (100 - percent)) / 100)) });
          });
          p.oldPrice = 0;
          p.price = Math.min.apply(null, p.variants.map((v) => Number(v.price) || 0));
        } else {
          p.oldPrice = p.price;
          p.price = Math.max(1, Math.round((p.price * (100 - percent)) / 100));
        }
        p.badge = `خصم ${percent}%`;
      });
    });
    // البقالة: مفيش سعر مشطوب خالص (قرار عمرو 8 ديسمبر) — بنصفّر السعر القديم لأي منتج بقالة
    // بعد كل حسابات الأسعار، سواء جه من الكود أو من اللوحة أو من باند العروض.
    PRODUCTS.forEach((p) => {
      if (!p || p.category !== "grocery") return;
      p.oldPrice = 0;
      if (Array.isArray(p.variants)) p.variants.forEach((v) => { if (v && typeof v === "object") v.oldPrice = 0; });
      if (Array.isArray(p.sizes)) p.sizes.forEach((v) => { if (v && typeof v === "object") v.oldPrice = 0; });
    });
    ensureBrands();
  }

  // أي براند مكتوب على منتج من اللوحة ومش موجود في BRANDS: بنضيفه لوحده،
  // فصفحة البراند تبقى موجودة والقايمة تفضل متسقة. ولو البراند اتشال من كل المنتجات صفحته بتختفي.
  function ensureBrands() {
    if (typeof BRANDS === "undefined" || typeof PRODUCTS === "undefined") return;
    const known = new Set(BRANDS.map((b) => b && b.name));
    PRODUCTS.forEach((p) => {
      const b = String((p && p.brand) || "").trim();
      if (!b || known.has(b)) return;
      known.add(b);
      BRANDS.push({ name: b, icon: "star", logo: "" });
    });
  }

  function couponFromDoc(id, v) {
    return {
      code: id, type: v.type === "fixed" ? "fixed" : "percent", value: Number(v.value) || 0,
      minOrder: Number(v.minOrder) || 0, expires: v.expires || "", active: v.active !== false,
      public: v.public === true, oncePerAccount: v.oncePerAccount === true,
      defaultRate: v.defaultRate != null ? Number(v.defaultRate) : Number(v.value) || 0,
      rates: v.rates && typeof v.rates === "object" ? v.rates : {},
      maxDiscount: Number(v.maxDiscount) || 0,
      ownerUid: String(v.ownerUid || ""),     // كود جايزة: صاحبه بس اللي يستخدمه
      freeDelivery: v.freeDelivery === true,   // الكود بيصفّر التوصيل بدل ما يخصم من أسعار المنتجات
      prize: v.prize === true
    };
  }
  // كود مش عام (مش في القائمة): بنجيبه بالاسم بس. مفيش طريقة لعرض كل الأكواد الخاصة.
  async function fetchCoupon(code) {
    code = String(code || "").trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,30}$/.test(code) || !fsReady()) return null;
    try {
      const d = await firebase.firestore().collection("coupons").doc(code).get();
      C.fetched[code] = d.exists ? couponFromDoc(d.id, d.data() || {}) : null;
    } catch (e) { return null; }
    applyCoupons();
    return C.fetched[code];
  }

  /* ---------- أكواد الخصم: الأكواد في Firebase (coupons/{الكود}) بتحل مكان اللي في الكود ---------- */
  function applyCoupons() {
    if (typeof COUPONS === "undefined" || !C.couponList) return;
    // الأكواد العامة من الفايربيس + أي كود اتكتب بإيدك واتجاب بالاسم (fetchCoupon)
    COUPONS.length = 0;
    C.couponList.forEach((x) => COUPONS.push(x));
    Object.keys(C.fetched).forEach((k) => { if (!COUPONS.some((x) => x.code === k) && C.fetched[k]) COUPONS.push(C.fetched[k]); });
    // لو الكود المطبّق في السلة اتقفل أو اتغيّر، نعيد فحصه
    try {
      if (typeof appliedCoupon !== "undefined" && appliedCoupon) {
        const r = checkCoupon(appliedCoupon.code, true);
        appliedCoupon = r.coupon || null;
        saveCoupon();
        if (typeof renderCart === "function") renderCart();
      }
    } catch (e) {}
  }

  function rerender() {
    if (typeof window.renderProducts !== "function") return;
    try { window.renderProducts(); } catch (e) { console.warn("catalog rerender", e); }
  }

  /* ---------- كاش المتصفح ---------- */
  function saveCache() {
    try { localStorage.setItem(LS, JSON.stringify({ at: Date.now(), edits: C.edits, banners: C.banners, coupons: C.couponList, flags: C.flags })); } catch (e) {}
    try {
      const j = JSON.stringify(C.customRaw || []);
      if (j.length < 1500000) localStorage.setItem(LS + "_custom", j); else localStorage.removeItem(LS + "_custom");
    } catch (e) {}
  }
  function loadCache() {
    try {
      const raw = JSON.parse(localStorage.getItem(LS) || "null");
      try {
        const cu = JSON.parse(localStorage.getItem(LS + "_custom") || "[]");
        if (Array.isArray(cu)) { C.customRaw = cu; C.custom = cu.map((x) => customFromDoc(x && x.id, x || {})).filter(Boolean); }
      } catch (e2) {}
      syncCustom(C.custom);
      if (!raw) return false;
      cacheAt = Number(raw.at) || 0;
      if (raw.edits && typeof raw.edits === "object") C.edits = raw.edits;
      if (raw.banners && typeof raw.banners === "object") C.banners = { kollo: raw.banners.kollo || [], malath: raw.banners.malath || [] };
      if (Array.isArray(raw.coupons)) C.couponList = raw.coupons;
      if (raw.flags && typeof raw.flags === "object") C.flags = { sweet: typeof raw.flags.sweet === "boolean" ? raw.flags.sweet : null };
      return true;
    } catch (e) { return false; }
  }

  /* ---------- قراءة اللوحة من Firebase ---------- */
  const fsReady = () => !!(window.firebase && firebase.firestore && window.KOLLO && KOLLO.enabled);

  async function pull() {
    if (!fsReady()) return false;
    const db = firebase.firestore();
    const [catSnap, banSnap, cpSnap, homeDoc] = await Promise.all([
      db.collection("catalog").get(),
      db.collection("siteBanners").get(),
      db.collection("coupons").where("public", "==", true).get().catch(() => null),
      // مفتاح قسم "حاجات حلوة" — قراءة مستند واحد بس مع نفس دفعة الفتح
      db.collection("siteSettings").doc("home").get().catch(() => null)
    ]);
    if (homeDoc && homeDoc.exists) {
      const hv = homeDoc.data() || {};
      C.flags = { sweet: hv.sweet === true };
    }
    let coupons = null;
    if (cpSnap) {
      coupons = [];
      cpSnap.forEach((d) => coupons.push(couponFromDoc(d.id, d.data() || {})));
    }
    const edits = {};
    const custom = [];
    const customRaw = [];
    catSnap.forEach((d) => {
      const v = d.data() || {};
      if (v.custom === true) { const c = customFromDoc(d.id, v); if (c) { custom.push(c); customRaw.push(Object.assign({ id: d.id }, v, { updatedAt: null, createdAt: null })); } }
      const e = {};
      if (Number(v.price) > 0) e.price = Number(v.price);
      if (Number(v.cost) > 0) e.cost = Number(v.cost);
      if (v.partnerId) e.partnerId = String(v.partnerId);
      if (v.sectionId) e.sectionId = String(v.sectionId);
      // قسم البقالة اللي الأدمن اختاره للمنتج (مجمدات/مشروبات/بقوليات/...)
      if (typeof v.gsec === "string" && v.gsec) e.gsec = String(v.gsec).slice(0, 20);
      if (typeof v.oldPrice === "number" && v.oldPrice >= 0) e.oldPrice = v.oldPrice;
      if (Number(v.offerPercent) > 0) e.offerPercent = Number(v.offerPercent);
      if (typeof v.inOffers === "boolean") e.inOffers = v.inOffers;
      if (typeof v.inBest === "boolean") e.inBest = v.inBest;
      // مخفي من المتجر (بيتكتب من اللوحة) — بيشيل المنتج من الموقع كله من غير ما يتمسح
      if (typeof v.hidden === "boolean") e.hidden = v.hidden;
      // السعر المبدئي: false = الأدمن حدد السعر، فبيتشال من قايمة "أسعار مؤقتة"
      if (typeof v.priceEst === "boolean") e.priceEst = v.priceEst;
      // اسم المنتج والبراند من اللوحة (بيغلبوا اللي في الكود). براند "" = من غير براند.
      if (typeof v.name === "string" && v.name.trim()) e.name = v.name.slice(0, 80);
      if (typeof v.brand === "string") e.brand = v.brand.slice(0, 40);
      if (typeof v.details === "string" && v.details.trim()) e.details = v.details.slice(0, 2000);
      if (typeof v.detailsEn === "string" && v.detailsEn.trim()) e.detailsEn = v.detailsEn.slice(0, 2000);
      // ربط منتج (Upsell) من اللوحة: منتج مرتبط واحد + نص الرسالة
      if (v.upsell && typeof v.upsell === "object" && v.upsell.productId != null) {
        e.upsell = { productId: String(v.upsell.productId), text: String(v.upsell.text || "").slice(0, 120), enabled: v.upsell.enabled !== false };
      }
      if (Array.isArray(v.sizeList)) {
        const sl = v.sizeList.map((x) => ({
          label: String((x && x.label) || "").replace(/[<>"'&`\\]/g, "").trim().slice(0, 20),
          price: Math.max(0, Math.round(Number(x && x.price) || 0)),
          oldPrice: Math.max(0, Math.round(Number(x && x.oldPrice) || 0)),
          image: typeof (x && x.image) === "string" && /^images\//.test(x.image) ? x.image : "",
          inStock: !(x && x.inStock === false),
          est: !!(x && x.est === true)
        })).filter((x) => x.label && x.price > 0).slice(0, 20);
        e.sizes = sl;
        e.sizeList = true;
      }
      if (Array.isArray(v.flavours)) {
        const fl = v.flavours.map((x) => String(x || "").replace(/[<>"'&`\\]/g, "").trim().slice(0, 24)).filter(Boolean).slice(0, 20);
        if (fl.length) e.flavours = fl;
      }
      if (Array.isArray(v.variants)) {
        const vr = v.variants.map((x) => ({
          label: String((x && x.label) || "").replace(/[<>"'&`\\]/g, "").trim().slice(0, 20),
          price: Math.max(0, Math.round(Number(x && x.price) || 0)),
          inStock: !(x && x.inStock === false)
        })).filter((x) => x.label && x.price > 0).slice(0, 20);
        if (vr.length) e.variants = vr;
      }
      if (Array.isArray(v.sizes) && !e.sizeList) {
        const sz = v.sizes.map((x) => String(x).replace(/[<>"'&`\\]/g, "").trim().slice(0, 12)).filter(Boolean).slice(0, 12);
        if (sz.length) e.sizes = sz;
      }
      edits[d.id] = e;
    });
    const banners = { kollo: [], malath: [] };
    banSnap.forEach((d) => {
      const v = d.data() || {};
      if (v.active === false) return;
      const st = v.store === "malath" ? "malath" : "kollo";
      const safeUrl = (u) => { u = String(u || "").trim(); return /^(https?:\/\/|\/|#|[A-Za-z0-9_.\-]+(\.html)?(\?|#|$))/.test(u) && !/^\s*(javascript|data|vbscript):/i.test(u) ? esc(u) : ""; };
      const safeColor = (c) => { const t = String(c || "").trim(); return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(t) ? t : ""; };
      banners[st].push({ id: d.id, title: esc(v.title), text: esc(v.text), cta: esc(v.cta), image: safeUrl(v.image), link: safeUrl(v.link), icon: esc(v.icon), style: esc(v.style), color: safeColor(v.color), order: Number(v.order) || 0 });
    });
    Object.keys(banners).forEach((st) => banners[st].sort((a, b) => a.order - b.order));
    C.edits = edits;
    C.custom = custom;
    C.customRaw = customRaw;
    C.banners = banners;
    if (coupons) C.couponList = coupons;
    C.ready = true;
    return true;
  }

  // الكاش لسه طازة؟
  function cacheFresh() {
    return !!cacheAt && Date.now() - cacheAt < CACHE_MS;
  }
  // ريفريش يدوي للصفحة، أو ?fresh=1: بيانات جديدة دايمًا
  function forceFresh() {
    try {
      if (new URLSearchParams(location.search).has("fresh")) return true;
      const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
      return !!nav && nav.type === "reload";
    } catch (e) { return false; }
  }
  // الكود المحفوظ في السلة: بنجيبه بالاسم (قراية واحدة) — الخصم بيتأكد من السيرفر وقت الطلب مش من الكاش
  function refreshSavedCoupon() {
    try {
      const saved = localStorage.getItem("coupon");
      if (saved) fetchCoupon(saved).then((cp) => { if (cp && typeof loadCoupon === "function" && typeof appliedCoupon !== "undefined" && !appliedCoupon) { appliedCoupon = loadCoupon(); if (typeof renderCart === "function") renderCart(); } });
    } catch (e) {}
  }
  // نفس اللي بيحصل بعد السحب بالظبط، من غير ما نلمس وقت الكاش
  function resumeCached() {
    syncCustom(C.custom);
    applyPrices();
    applyCoupons();
    refreshSavedCoupon();
    rerender();
  }

  function start() {
    applyPrices();
    applyCoupons();
    if (!fsReady()) return;
    // الكاش لسه جديد: منسألش Firebase عن المنتجات والأسعار والبانرات والأكواد
    if (cacheFresh() && !forceFresh()) { resumeCached(); return; }
    pull().then((ok) => {
      if (!ok) return;
      syncCustom(C.custom);
      applyPrices();
      applyCoupons();
      refreshSavedCoupon();
      saveCache();
      rerender();
    }).catch((e) => console.warn("catalog", e));
  }

  // الكاش الأول (سريع، من غير نت)، وبعده بنسأل Firebase ونحدّث
  loadCache();
  applyPrices();
  applyCoupons();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
