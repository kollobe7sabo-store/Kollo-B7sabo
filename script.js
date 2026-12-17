// ============================================================
//  منطق الموقع: عرض المنتجات، السلة، وإرسال الطلب على واتساب
// ============================================================

const $ = (id) => document.getElementById(id);
const money = (n) => `${n.toLocaleString("en-US")} ج`;
// تحويل أي نص لـ HTML آمن (أي كود متخبّي في اسم منتج أو ملاحظة ميتنفذش)
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// أيقونة من مجموعة الأيقونات الموحدة (الأسماء في أول index.html)
const ico = (name, cls = "") => `<svg class="ico ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

// الشاشة الحالية: { type: "home" } | { type: "cat", id } | { type: "brand", name } | { type: "dorra" } | { type: "cooks" } | { type: "cook", id }  (الأخيرة التلاتة في sections.js)  (والبحث بيعرض نتائج لوحده)
let view = { type: "home" };

/* ---------- العروض (OFFER في products.js) ---------- */
const OFFER_CFG = typeof OFFER !== "undefined" ? OFFER : null;
function offerActive() {
  if (!OFFER_CFG || !OFFER_CFG.until) return false;
  return new Date() <= new Date(OFFER_CFG.until + "T23:59:59");   // بيشمل آخر يوم
}
// بنطبّق نسب الخصم على المنتجات (السعر القديم بيتحط تلقائياً) طول ما العرض شغال
function applyOffers() {
  if (!offerActive()) return;
  (OFFER_CFG.items || []).forEach(({ id, percent }) => {
    const p = PRODUCTS.find((x) => x.id === id);
    if (!p || p._offer || p._adminPrice || p._adminDiscount) return;
    p._offer = true;
    p.oldPrice = p.price;
    p.price = Math.round(((p.price * (100 - percent)) / 100) * 100) / 100;   // بنقرّب لقرشين بس: 17.99 تفضل 17.99
    p.badge = `خصم ${percent}%`;
  });
}
const offerEnd = () => {
  const [y, m, d] = OFFER_CFG.until.split("-");
  return `${Number(d)}/${Number(m)}`;
};
applyOffers();
let searchTerm = "";
let gsearch = "";   // بحث جوه البقالة بس — مش بيأثر على بحث المتجر كله
let cart = loadCart();

/* ---------- تخزين السلة في المتصفح ---------- */
function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("cart") || "[]");
    // نتأكد إن المنتجات لسه موجودة في القائمة وإن المقاس (لو مطلوب) لسه صحيح
    return saved.filter((i) => {
      const p = PRODUCTS.find((x) => x.id === i.id);
      const o = p ? sizeOf(p, i.size) : null;
      return p && p.inStock && !catHidden(p.category) && (!hasSizes(p) || (o && o.inStock !== false));
    });
  } catch (e) {
    return [];
  }
}
// أحجام المنتج ونكهاته — محورين منفصلين:
//   sizes:    [{ label:"400 جم", price:20, oldPrice:0, est:false, inStock:true }]  أو  ["M","L"] للملابس (سعر واحد للمنتج)
//   flavours: ["جبنة متبلة", "شطة وفلفل"]   ← أسماء بس، من غير سعر
// الشكل القديم variants:[{label, price}] بيتحوّل لوحده وقت التحميل، فمفيش منتج بيضيع سعره:
//   كل الأسعار واحدة  → الأسماء نكهات، والسعر على المنتج (اللي كان جو النكهة).
//   الأسعار مختلفة    → الأسماء أحجام بسعرها.
// لو بعدين نكهة معيّنة مش موجودة في حجم معيّن: نضيف availableSizes جوه النكهة أو availableFlavours جوه الحجم،
// والشكل الحالي سايبهم فاضيين، فالترحيل مش هيتكرر.
function normSizes(p) {
  if (!p) return [];
  if (Array.isArray(p.sizes) && p.sizes.length) {
    return p.sizes
      .map((x) => {
        if (x && typeof x === "object") {
          return { label: String(x.label || ""), price: Number(x.price) || 0, oldPrice: Number(x.oldPrice) || 0, image: x.image || "", inStock: x.inStock !== false, est: x.est === true };
        }
        return { label: String(x), price: Number(p.price) || 0, oldPrice: Number(p.oldPrice) || 0, image: "", inStock: true, est: p.priceEst === true };
      })
      .filter((o) => o.label);
  }
  const v = Array.isArray(p.variants) ? p.variants.filter((x) => x && x.label) : [];
  if (!v.length) return [];
  const prices = v.map((x) => Number(x.price) || 0);
  if (v.length > 1 && prices.every((x) => x === prices[0])) return [];   // أكتر من عنصر بسعر واحد = نكهات، مش أحجام
  return v.map((x) => ({ label: String(x.label), price: Number(x.price) || 0, oldPrice: Number(x.oldPrice) || 0, image: x.image || "", inStock: x.inStock !== false, est: x.est === true }));
}
function normFlavours(p) {
  if (!p) return [];
  if (Array.isArray(p.flavours) && p.flavours.length) {
    return p.flavours.map((x) => String(x && x.label ? x.label : x)).filter(Boolean);
  }
  const v = Array.isArray(p.variants) ? p.variants.filter((x) => x && x.label) : [];
  if (!v.length) return [];
  const prices = v.map((x) => Number(x.price) || 0);
  return v.length > 1 && prices.every((x) => x === prices[0]) ? v.map((x) => String(x.label)) : [];
}
function sizeOptions(p) { return normSizes(p); }
function flavourOptions(p) { return normFlavours(p); }
function hasSizes(p) { return sizeOptions(p).length > 0; }
function hasFlavours(p) { return flavourOptions(p).length > 0; }
function sizeOf(p, size) {
  const opts = sizeOptions(p);
  if (!opts.length) return null;
  return opts.find((o) => o.label === String(size || "")) || null;
}
// سعر البيع الفعلي: سعر الحجم لو المنتج بالحجم، وإلا سعر المنتج
function sizePrice(p, size) {
  const o = sizeOf(p, size);
  if (o) return o.price;
  const opts = sizeOptions(p);
  if (opts.length) return opts[0].price;
  const v = Array.isArray(p && p.variants) ? p.variants.filter((x) => x && x.label) : [];
  if (v.length) return Math.min.apply(null, v.map((x) => Number(x.price) || 0));   // منتج بنكهات بس: السعر كان جوه النكهة
  return Number(p && p.price) || 0;
}
function sizeOldPrice(p, size) {
  const o = sizeOf(p, size);
  return o ? o.oldPrice : Number(p && p.oldPrice) || 0;
}
// اسم النكهة في الواجهة
function flavourWord(p) { return (p && p.flavourWord) || "النكهة"; }
// أقل سعر (بيتعرض على الكارت لكلام "من ... ج")
function priceFrom(p) {
  const opts = sizeOptions(p);
  if (!opts.length) return sizePrice(p, "");
  return Math.min.apply(null, opts.map((o) => o.price));
}
// اسم الحجم في الواجهة: بقالة = الحجم، ملابس = المقاس
function sizeWord(p) {
  if (p && p.variantWord) return p.variantWord;
  if (p && p.hideVariantWord) return "";   // البقالة: مفيش كلمة «الحجم» خالص، الاختيار اسمه بس
  return hasSizes(p) ? "الحجم" : "المقاس";
}
// الكلمة اللي بتظهر في الزراير (اختار ... / تغيير ...): البقالة «السعر»
function pickWord(p) {
  return (p && p.hideVariantWord) ? "السعر" : sizeWord(p);
}
/* ---------- اختيار الحجم من الكارت ---------- */
// منتج أحجامه بسعرها: الكارت مبيوريش سعر خالص، بيوري زرار "اختار الحجم".
// أول ما العميل يختار، سعر الحجم بيظهر على الكارت ويفضل محفوظ على جهازه.
// (الملابس اللي كل مقاساتها بنفس السعر بتفضل زي ما هي: السعر ظاهر ومحدش محتاج يختار عشان يعرف السعر)
function sizePricesDiffer(p) {
  const o = sizeOptions(p);
  if (o.length < 2) return false;
  return new Set(o.map((x) => Number(x.price) || 0)).size > 1;
}
function needsSizePick(p) { return sizePricesDiffer(p); }
let cardSizes = {};
try {
  const cs = JSON.parse(localStorage.getItem("kollo_card_sizes") || "{}");
  cardSizes = cs && typeof cs === "object" ? cs : {};
} catch (e) { cardSizes = {}; }
// الحجم المختار على الكارت (بيرجع فاضي لو المنتج مش من نوع الأحجام بسعرها أو الحجم اتشال)
function cardSize(id) {
  const p = PRODUCTS.find((x) => x.id === Number(id));
  if (!p || !needsSizePick(p)) return "";
  const s = cardSizes[String(p.id)] || "";
  return sizeOf(p, s) ? s : "";
}
function saveCardSizes() {
  try { localStorage.setItem("kollo_card_sizes", JSON.stringify(cardSizes)); } catch (e) {}
}
function setCardSize(id, size) {
  const p = PRODUCTS.find((x) => x.id === Number(id));
  if (!p) return;
  if (size && sizeOf(p, size)) cardSizes[String(p.id)] = size;
  else delete cardSizes[String(p.id)];
  saveCardSizes();
  refreshCard(p.id);
}
// بنعيد رسم كروت المنتج ده في أي مكان ظاهر (الرئيسية، الأقسام، الأكثر مبيعاً)
function refreshCard(id) {
  const p = PRODUCTS.find((x) => x.id === Number(id));
  if (!p) return;
  document.querySelectorAll("article.card").forEach((c) => {
    const b = c.querySelector("[data-add]");
    if (!b || Number(b.dataset.add) !== p.id) return;
    const tmp = document.createElement("div");
    tmp.innerHTML = cardHTML(p).trim();
    const fresh = tmp.firstElementChild;
    if (fresh) c.replaceWith(fresh);
  });
}
// فتح وقفل شرائح الأحجام تحت سعر الكارت
function toggleSizePicks(id) {
  const box = document.querySelector(`[data-picks="${Number(id)}"]`);
  if (!box) return;
  const willOpen = box.hidden;
  document.querySelectorAll("[data-picks]").forEach((b) => { b.hidden = true; });
  box.hidden = !willOpen;
}
function saveCart() {
  try { localStorage.setItem("cart", JSON.stringify(cart)); } catch (e) {}
}

/* ---------- أيقونات السوشيال في الفوتر ---------- */
// اللينكات في settings.js (storeSocial). أي لينك فاضي أو مش http(s) الأيقونة بتاعته متظهرش خالص،
// ولو التلاتة فاضيين الصندوق كله بيتخفي عشان ميفضلش مسافة فاضية في الفوتر.
function applySocialLinks() {
  const box = $("footerSocial");
  if (!box) return;
  const social = window.storeSocial || STORE.social || {};
  let any = false;
  box.querySelectorAll(".f-soc").forEach((a) => {
    const url = String(social[a.dataset.soc] || "").trim();
    if (!/^https?:\/\//i.test(url)) { a.removeAttribute("href"); a.hidden = true; return; }
    a.href = url;
    a.hidden = false;
    any = true;
  });
  box.hidden = !any;
}

/* ---------- إعداد بيانات الستور في الصفحة ---------- */
function setupStore() {
  $("logoImg").alt = STORE.name;
  $("cityName").textContent = STORE.city;
  $("workingHours").textContent = STORE.workingHours;
  document.title = STORE.comingSoon
    ? `قريباً | ${STORE.name}`
    : `${STORE.name} - ملابس وكشاكيل وعطور ومذكرات وشنط | ${STORE.city}`;

  // كل أرقام التواصل بتيجي من مكان واحد: storeContact في settings.js
  const numIntl = String(STORE.whatsapp || "").replace(/\D/g, "");
  const numShow = STORE.phone || (numIntl ? "0" + numIntl.replace(/^20/, "") : "");
  const link = `https://wa.me/${numIntl}`;
  const waIds = ["floatWhats", "footerWhats", "soonWa", "pmHelpWa", "coHelpWa"];
  waIds.forEach((id) => { const a = $(id); if (a) a.href = link; });
  ["footerPhone", "soonNum", "pmHelpNum", "coHelpNum"].forEach((id) => {
    const a = $(id);
    if (!a) return;
    a.textContent = numShow;
    if (a.tagName === "A") a.href = "tel:" + numShow;
  });
  const fw = $("floatWhats");
  if (fw) fw.setAttribute("aria-label", "واتساب " + numShow);

  applySocialLinks();

  $("custArea").innerHTML =
    `<option value="">اختار المنطقة</option>` +
    STORE.areas.map((a) => `<option value="${a}">${a}</option>`).join("");
  // المحافظات التانية: بتظهر بس لما يختار "محافظة أخرى"
  const govSel = $("custGov");
  if (govSel) govSel.innerHTML = `<option value="">اختار المحافظة</option>` +
    (typeof OTHER_GOVS !== "undefined" ? OTHER_GOVS : []).map((g) => `<option value="${g}">${g}</option>`).join("");
  syncGov();
}

/* ---------- التصنيفات ---------- */
// تصنيف مخفي مؤقتاً (hidden: true في products.js، أو من settings.js ← HIDDEN_SECTIONS) → هو ومنتجاته مش بيظهروا
const catHidden = (id) => CATEGORIES.some((c) => c.id === id && c.hidden);
// قسم متخفي: مفيش دخول ليه من لينك قديم ولا من بانر (صفحة الطباخين = قسم readyfood)
const viewHidden = (v) => !!v && (v.type === "cat" ? catHidden(v.id) : (v.type === "cooks" || v.type === "cook") && catHidden("readyfood"));

// التصنيف الفاضي (من غير منتجات) بيختفي لوحده لحد ما تضيف له منتجات
const visibleCats = () => CATEGORIES.filter((c) => !c.hidden && !c.rowHidden && c.id !== "all" && (c.page || PRODUCTS.some((p) => p.category === c.id)));
const brandOf = (p) => p.brand || p.vendor || "";

function renderHome() {
  // تصنيفات كبيرة
  $("catGrid").innerHTML = visibleCats()
    .map((c) => {
      const n = PRODUCTS.filter((p) => p.category === c.id).length;
      const countTxt = c.page ? "شوف الطباخين" : `${n} منتج`;   // التصنيفات اللي ليها صفحة خاصة (الأطعمة الجاهزة)
      return `<button class="cat-tile" data-cat="${c.id}">
        <span class="cat-ico">${ico(c.icon)}</span>
        <span class="cat-name">${c.name}</span>
        <span class="cat-count">${countTxt}</span>
      </button>`;
    })
    .join("");

  // الأكثر مبيعاً
  const bestIds = (window.KOLLO_CATALOG && KOLLO_CATALOG.bestIds)
    ? KOLLO_CATALOG.bestIds("kollo")
    : (typeof BEST_SELLERS !== "undefined" ? BEST_SELLERS : []);
  const best = bestIds
    .map((id) => PRODUCTS.find((p) => p.id === id))
    .filter((p) => p && !catHidden(p.category));
  $("bestRow").innerHTML = best.map((p) => cardHTML(p, "الأكثر مبيعاً")).join("");
  if (window.KOLLO_ROWS) KOLLO_ROWS.hide("bestRow", !best.length);
  else $("bestRow").previousElementSibling.hidden = $("bestRow").hidden = !best.length;

  // البراندات
  // براند البقالة بيظهر جوه قسم البقالة بس (صف اللوجوهات اللي فوق منتجاته)، مش في صف الرئيسية.
  // القاعدة من الداتا مش من قايمة مكتوبة: البراند يظهر في الرئيسية لو عنده منتج واحد على الأقل
  // برّه البقالة. فلو زوّدت براند بقالة جديد بعدين هيطلع لوحده من الرئيسية من غير أي تعديل هنا.
  const outsideGrocery = (name) => PRODUCTS.some((p) => brandOf(p) === name && p.category !== "grocery" && !catHidden(p.category));
  const brands = (typeof BRANDS !== "undefined" ? BRANDS : []).filter((b) =>
    b.external || b.page || outsideGrocery(b.name)   // ملاذ ودُرة مالهمش منتجات، بيظهروا بالـ external/page
  );
  $("brandRow").innerHTML = brandTilesHTML(brands);
  if (window.KOLLO_ROWS) KOLLO_ROWS.hide("brandRow", !brands.length);
  else $("brandRow").previousElementSibling.hidden = $("brandRow").hidden = !brands.length;

  renderBanners();
}

function brandTilesHTML(brands) {
  return brands
    .map((b) => {
      // لو اللوجو مش موجود (زي ملاذ قبل ما يوصل اللوجو) بنعرض أيقونة البراند بدل صورة مكسورة ونصها
      const fb = b.text && !b.logo
        ? `<span class="brand-txt">${esc(b.text).split("").join('<i class="brand-bead"></i>')}</span>`
        : `<span class="brand-fb">${ico(b.icon || "star")}</span>`;
      const img = b.logo ? `<img src="${b.logo}" alt="" loading="lazy" onerror="this.parentNode.classList.add('no-logo');this.remove()">` : "";
      return `<button class="brand-tile" data-brand="${b.name}">
        <span class="brand-logo${b.fill ? " fill" : ""}${b.logo ? "" : " no-logo"}">${img}${fb}</span>
        <span class="brand-name">${b.name}</span>
      </button>`;
    })
    .join("");
}
// براندات البقالة: بتظهر فوق منتجات البقالة (اللي ليها لوجو الأول)
function groceryBrands() {
  const names = new Set(PRODUCTS.filter((p) => p.category === "grocery" && !catHidden(p.category)).map(brandOf).filter(Boolean));
  const list = BRANDS.filter((b) => names.has(b.name));
  return list.filter((b) => b.logo).concat(list.filter((b) => !b.logo));
}
function renderBrandBits() {
  const strip = $("catBrands"), hero = $("brandHero");
  const searching = !!searchTerm.trim();
  const showStrip = !searching && view.type === "cat" && view.id === "grocery";
  const gb = showStrip ? groceryBrands() : [];
  strip.hidden = !gb.length;
  strip.innerHTML = gb.length ? brandTilesHTML(gb) : "";
  const b = !searching && view.type === "brand" ? BRANDS.find((x) => x.name === view.name) : null;
  if (b) {
    const n = PRODUCTS.filter((p) => brandOf(p) === b.name && !catHidden(p.category)).length;
    hero.innerHTML = `<span class="brand-logo big${b.fill ? " fill" : ""}${b.logo ? "" : " no-logo"}">${b.logo ? `<img src="${b.logo}" alt="" onerror="this.parentNode.classList.add('no-logo');this.remove()">` : ""}<span class="brand-fb">${ico(b.icon || "star")}</span></span>
      <div><h3>${esc(b.name)}</h3><p>${n} منتج · اختار الحجم أو النكهة وضيف للسلة</p></div>`;
  }
  hero.hidden = !b;
}

/* ---------- الأكثر مبيعاً: بيتحرك لوحده وبيقف لما العميل يلمسه ---------- */
let bestTimer = null, bestPaused = false;
function startBest() {
  clearInterval(bestTimer);
  const row = $("bestRow");
  if (!row || row.hidden) return;
  if (!row.dataset.bound) {
    row.dataset.bound = "1";
    ["touchstart", "mouseenter"].forEach((ev) => row.addEventListener(ev, () => (bestPaused = true), { passive: true }));
    ["touchend", "mouseleave"].forEach((ev) => row.addEventListener(ev, () => setTimeout(() => (bestPaused = false), 2500), { passive: true }));
  }
  // التمرير الأوتوماتيك: بيحرك منتج واحد كل مرة (مش صفحة كاملة)، وبيسيب مكانه
  // للعميل أول ما يلمس الصف أو يدوس سهم، وبيرجع بعد شوية.
  bestTimer = setInterval(() => {
    if (bestPaused || row.hidden || !row.offsetParent) return;
    const card = row.querySelector(".card");
    const gap = parseFloat(getComputedStyle(row).columnGap || getComputedStyle(row).gap || "0") || 12;
    const step = (card ? card.getBoundingClientRect().width : 0) + gap || 180;
    const max = Math.max(0, row.scrollWidth - row.clientWidth);
    const pos = Math.abs(row.scrollLeft);
    const atEnd = pos >= max - 6;
    // بنقف على حدود الكارت بالظبط عشان الحركة تبان ناعمة
    let target = atEnd ? 0 : Math.round(pos / step) * step + step;
    target = Math.max(0, Math.min(max, target));
    row.scrollTo({ left: -target, behavior: "smooth" });   // RTL: التحرك للشمال = سالب
  }, 3000);
}

/* ---------- البانرز ---------- */
let bannerIdx = 0, bannerTimer = null;

// لون البانر المخصص من اللوحة: نتأكد إنه هيكس صح، ولون الكتابة يتحدد حسب إضاءة اللون
function bannerHex(c) {
  const v = String(c || "").trim();
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? v : "";
}
function bannerInk(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((x) => x + x).join("");
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? "#26352F" : "#F7F5F0";
}

// بانر متخفي من settings.js (STORE.hiddenBannerTitles) — بيتشال من العرض ومش بيتمسح من اللوحة
function bannerHidden(b) {
  const t = String((b && b.title) || "");
  const list = typeof STORE !== "undefined" && Array.isArray(STORE.hiddenBannerTitles) ? STORE.hiddenBannerTitles : [];
  return list.some((x) => x && t.indexOf(String(x)) >= 0);
}

// بانر العروض بيتضاف أول بانر طول ما العرض شغال، وبعدها البانرز العادية من BANNERS
function bannerList() {
  const dyn = (window.KOLLO_CATALOG && KOLLO_CATALOG.bannersFor) ? KOLLO_CATALOG.bannersFor("kollo") : [];
  if (dyn && dyn.length) return dyn.filter((b) => !bannerHidden(b));
  const base = (typeof BANNERS !== "undefined" ? BANNERS : []).filter((b) => !bannerHidden(b));
  if (!offerActive()) return base;
  return [
    { title: OFFER_CFG.name, text: `${OFFER_CFG.tagline} · لحد ${offerEnd()}`, cta: "شوف العروض", icon: "tag", style: "orange", go: { view: "offers" } },
    ...base
  ];
}

function renderBanners() {
  const list = bannerList();
  const box = $("banners");
  box.hidden = !list.length;
  if (!list.length) return;
  box.innerHTML = `
    <div class="b-track" id="bTrack">
      ${list
        .map((b, i) => {
          const hex = bannerHex(b.color);
          const cls = hex ? "b-custom" : b.style === "orange" ? "b-orange" : "b-navy";
          const sty = b.image
            ? `style="background-image:url('${b.image}')"`
            : hex ? `style="background-color:${hex};--b-ink:${bannerInk(hex)};--b-bg:${hex}"` : "";
          return `<div class="b-slide ${cls}" ${sty} data-go="${i}" role="button" tabindex="0">
            ${b.image ? "" : `<span class="b-icon">${ico(b.icon || "gift")}</span>
            <div class="b-text"><h3>${b.title}</h3><p>${b.text || ""}</p>${b.cta ? `<span class="b-cta">${b.cta}</span>` : ""}</div>`}
          </div>`;
        })
        .join("")}
    </div>
    ${list.length > 1 ? `<div class="b-dots">${list.map((_, i) => `<button class="b-dot" data-dot="${i}" aria-label="بانر ${i + 1}"></button>`).join("")}</div>` : ""}`;
  showBanner(0);
  startBanners();
  if (box.dataset.bound) return;
  box.dataset.bound = "1";

  // السحب بالصباع
  let x0 = null;
  box.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; stopBanners(); }, { passive: true });
  box.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) showBanner(bannerIdx + (dx < 0 ? 1 : -1));   // RTL: سحب لليسار = التالي
    x0 = null;
    startBanners();
  });
  box.addEventListener("mouseenter", stopBanners);
  box.addEventListener("mouseleave", startBanners);
}

function showBanner(i) {
  const n = bannerList().length;
  bannerIdx = (i + n) % n;
  const tr = $("bTrack");
  if (tr) tr.style.transform = `translateX(${bannerIdx * 100}%)`;
  document.querySelectorAll(".b-dot").forEach((d, k) => d.classList.toggle("on", k === bannerIdx));
}
function startBanners() {
  stopBanners();
  if (bannerList().length > 1) bannerTimer = setInterval(() => showBanner(bannerIdx + 1), 4500);
}
function stopBanners() { clearInterval(bannerTimer); }

function goBanner(i) {
  const g = (bannerList()[i] || {}).go || {};
  if (g.href) { window.open(g.href, "_blank", "noopener"); return; }
  if (g.cat && g.cat !== "all") openList({ type: "cat", id: g.cat });
  else if (g.brand) openList({ type: "brand", name: g.brand });
  else if (g.view) openList({ type: g.view });
  else if (g.info === "streak") openStreak();
  else if (g.product) openProduct(g.product);
  else if (g.coupon) {
    appliedCoupon = null;
    $("couponInput").value = g.coupon;
    openDrawer();
    if (cart.length) toggleCoupon();
  }
}

/* ---------- التنقل بين الرئيسية والقوائم ----------
   سجل تنقل حقيقي: كل خطوة بنمشيها بتتحفظ في navStack، وزرار الرجوع بيرجع للخطوة
   اللي العميل جه منها بالظبط (منتج ← البراند/القسم، براند/قسم ← الرئيسية).
   أي قسم جديد يتضاف بعدين بيمشي بنفس القاعدة من غير كود جديد. */
let navStack = [];
const viewKey = (v) => `${v.type}:${v.id || v.name || ""}`;
function viewLabel(v) {
  if (!v || v.type === "home") return "الرئيسية";
  if (v.type === "cat") { const c = CATEGORIES.find((x) => x.id === v.id); return c ? c.name : "الرئيسية"; }
  if (v.type === "brand") return v.name;
  if (v.type === "offers") return "العروض";
  if (v.type === "saved") return "المحفوظات";
  if (v.type === "suggest") return "اقتراحاتنا";
  return "الرئيسية";
}
function applyView(v) {
  if (viewHidden(v)) v = { type: "home" };   // قسم متخفي: لينك قديم أو بانر مش بيودّي له
  view = v;
  searchTerm = "";
  $("searchInput").value = "";
  $("searchPop").hidden = true;
  renderProducts();
  window.scrollTo({ top: 0 });
}
function navigate(v) {
  if (viewKey(v) !== viewKey(view)) {
    navStack.push(view);
    if (navStack.length > 40) navStack.shift();
  }
  applyView(v);
}
function navBack() {
  const prev = navStack.pop();
  applyView(prev || { type: "home" });
}
function openList(v) { navigate(v); }
function goHome() { navStack = []; applyView({ type: "home" }); }

/* ---------- المنتجات ---------- */
// الكروت والسلة بتستخدم نسخة مصغّرة أخف من الصورة (images/x.jpg -> images/thumbs/x.jpg)
// ولو النسخة المصغّرة مش موجودة بيرجع تلقائياً للصورة الأصلية، فمفيش حاجة هتبوظ
function thumbPath(src) {
  return src.replace(/^images\//, "images/thumbs/");
}
// أيقونة القسم: بتتستخدم بدل صورة المنتج لو الصورة مش موجودة
function catIconOf(p) {
  const c = (typeof CATEGORIES !== "undefined" ? CATEGORIES : []).find((x) => x.id === (p && p.category));
  return (c && c.icon) || "basket";
}
function productImage(p) {
  if (!p.image) return ico(catIconOf(p));
  const thumb = thumbPath(p.image);
  const fallback = thumb === p.image ? "" : ` onerror="this.onerror=null;this.src='${p.image}'"`;
  // data-icon: لو الصورة مش موجودة على السيرفر، بنعرض أيقونة القسم بدلها
  // (شوف المستمع تحت) — عشان مايظهرش أبداً صورة مكسورة ولا نص alt خام.
  return `<img src="${thumb}" alt="" data-icon="${catIconOf(p)}" loading="lazy" decoding="async"${fallback}>`;
}

/* ---------- صورة منتج مش موجودة: أيقونة القسم بدل الصورة المكسورة ---------- */
// بيشتغل في أي مكان في الموقع (كارت المنتج، السلة، النافذة، المعرض) لأن كله بيستخدم productImage.
// الصور اللي عندها onerror خاص بيها (زي النسخة المصغّرة اللي بترجع للأصلية) بنسيبها تجرب الأول.
document.addEventListener("error", (e) => {
  const img = e.target;
  if (!img || img.tagName !== "IMG" || img.dataset.broken) return;
  if (img.onerror) return;
  img.dataset.broken = "1";
  const span = document.createElement("span");
  span.className = "img-fb-ico";
  span.setAttribute("aria-hidden", "true");
  span.innerHTML = ico(img.dataset.icon || "basket");
  if (img.parentNode) img.parentNode.replaceChild(span, img);
  else img.remove();
}, true);

/* ---------- المحفوظات (احفظ لبعدين) ---------- */
// قلب SVG بدل الرمز ♥: الرمز بيتعرض إيموجي أحمر على أندرويد ومش بيتأثر باللون،
// فالمحفوظ وغير المحفوظ كانوا بيبانوا زي بعض. الـ SVG بياخد لونه من الـ CSS.
const HEART_SVG = '<svg class="heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4c-.4 0-.8-.15-1.1-.42C6.6 16.3 3 13.1 3 9.6 3 6.9 5.1 4.8 7.7 4.8c1.6 0 3.1.8 4.3 2.2 1.2-1.4 2.7-2.2 4.3-2.2C18.9 4.8 21 6.9 21 9.6c0 3.5-3.6 6.7-7.9 10.4-.3.27-.7.4-1.1.4z"/></svg>';
let savedIds = [];
try { savedIds = JSON.parse(localStorage.getItem("kollo_saved") || "[]").filter(Number.isFinite); } catch (e) { savedIds = []; }
function isSaved(id) { return savedIds.includes(Number(id)); }
function updateSavedUI() {
  const n = savedIds.length;
  const c = document.getElementById("savedCount");
  if (c) { c.textContent = n; c.hidden = !n; }
  document.querySelectorAll("[data-save]").forEach((b) => {
    const on = isSaved(b.dataset.save);
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on);
    b.setAttribute("aria-label", on ? "شيل من المحفوظات" : "احفظ لبعدين");
  });
  const pm = document.getElementById("pmSave");
  if (pm && typeof modalProduct !== "undefined" && modalProduct) {
    const on = isSaved(modalProduct.id);
    pm.classList.toggle("on", on);
    pm.innerHTML = `${HEART_SVG}<span>${on ? "محفوظ" : "احفظ لبعدين"}</span>`;
  }
}
function persistSaved() {
  try { localStorage.setItem("kollo_saved", JSON.stringify(savedIds)); } catch (e) {}
  window.dispatchEvent(new CustomEvent("kollo-saved", { detail: savedIds.slice() }));   // firebase-app.js بيرفعها على الحساب لو داخل
}
// بعد تسجيل الدخول: ندمج اللي على الحساب مع اللي على الجهاز (الاتنين بيفضلوا)
window.kolloSavedMerge = function (remote) {
  const merged = [...new Set([...(Array.isArray(remote) ? remote : []).map(Number).filter(Number.isFinite), ...savedIds])].slice(0, 100);
  savedIds = merged;
  try { localStorage.setItem("kollo_saved", JSON.stringify(savedIds)); } catch (e) {}
  if (typeof renderProducts === "function" && view.type === "saved") renderProducts(); else updateSavedUI();
  return merged;
};
function toggleSaved(id) {
  id = Number(id);
  savedIds = isSaved(id) ? savedIds.filter((x) => x !== id) : [...savedIds, id];
  persistSaved();
  if (view.type === "saved" && !searchTerm.trim()) renderProducts(); else updateSavedUI();
}

// لينك واتساب المتجر (للتفق على المقاس في منتجات معندهاش مقاسات ثابتة)
// الرسالة فيها اسم المنتج عشان اللي بيستقبل يعرف العميل بيقصد إيه، والسعر لو المنتج مالوش مقاسات
function waSizeHref(p) {
  const num = String((typeof STORE !== "undefined" && STORE.whatsapp) || "").replace(/\D/g, "");
  const nm = p && p.name ? String(p.name).trim() : "";
  const pr = p && !hasSizes(p) ? Number(priceFrom(p)) || 0 : 0;
  const msg = nm
    ? `أهلاً كلو بحسابو، عايز أتفق على المقاس بتاع "${nm}"` + (pr > 0 ? ` — السعر ${money(pr)}.` : ".")
    : "أهلاً كلو بحسابو، عايز أتفق على المقاس.";
  return "https://wa.me/" + num + "?text=" + encodeURIComponent(msg);
}
// زرار "اطلب واتساب": للعميل اللي مش لاقي المنتج اللي عايزه.
// ده طلب منتج مش موجود في المتجر — مش طريق أوردر: الأوردر لسه بيمشي من السلة والدفع زي ما هو.
function waAskHref(withTerm) {
  const num = String((typeof STORE !== "undefined" && STORE.whatsapp) || "").replace(/\D/g, "");
  const q = (searchTerm || gsearch || "").trim();
  const t = withTerm ? q : "";
  const msg = "أهلاً كلو بحسابو، عايز أطلب منتج مش موجود على الموقع." + (t ? `\nاللي بدور عليه: ${t}` : "\nاسم المنتج: ");
  return "https://wa.me/" + num + "?text=" + encodeURIComponent(msg);
}
function sizeNoteHTML(p) {
  return p.sizeNote ? `<p class="p-sizenote">${esc(p.sizeNote)} <a href="${esc(waSizeHref(p))}" target="_blank" rel="noopener">كلّمنا على واتساب</a></p>` : "";
}

// ---------- سياسات المتجر في كارت المنتج (الشحن + الدفع عند الاستلام) ----------
// النصوص في POLICIES جوه products.js. كل سياسة بلوك مقفول بيتفتح بالضغط (details/summary).
// البقالة (category = grocery) مستثناة تماماً: مفيش أي بلوك خالص.
function policyText(key, p) {
  const def = (typeof POLICIES !== "undefined" && POLICIES) ? POLICIES[key] : null;
  if (!def) return "";
  const cat = p && p.category ? String(p.category) : "";
  const own = (def.byCategory && cat && def.byCategory[cat]) || "";
  const t = String(own || def.text || "").trim();
  if (!t || t === "PASTE_POLICY_HERE") return "";
  return t;
}
function policyHTML(p) {
  if (typeof POLICIES === "undefined" || !POLICIES) return "";
  if (!p || p.category === "grocery") return "";   // البقالة مش بتاخد سياسات
  const rows = Object.keys(POLICIES).map((k) => {
    const txt = policyText(k, p);
    if (!txt) return "";
    const title = String((POLICIES[k] && POLICIES[k].title) || "").trim() || k;
    return `<details class="ship-pol"><summary>${esc(title)}</summary><p>${esc(txt)}</p></details>`;
  }).join("");
  return rows;
}

function cardHTML(p, badge) {
  const b = p._offer ? p.badge : badge || p.badge;   // شارة الخصم أهم من "الأكثر مبيعاً"
  const opts = sizeOptions(p);
  const pick = needsSizePick(p);                     // أحجام بسعرها: مفيش سعر غير بعد ما العميل يختار
  const chosen = pick ? cardSize(p.id) : "";
  const oneSize = !pick && opts.length === 1 ? opts[0] : null;   // مقاس واحد بسعر خاص: بيتضاف على طول
  const addSize = pick ? chosen : oneSize ? oneSize.label : "";
  const oldOf = chosen ? sizeOldPrice(p, chosen) : 0;
  // السعر بيبان دايماً على الكارت: قبل ما العميل يختار بيظهر "من أرخص سعر"، وبعد ما يختار بيظهر سعر الحجم اللي اختاره
  const priceHTML = pick
    ? (chosen
        ? `<span class="price">${money(sizePrice(p, chosen))}</span>`
          + (oldOf > sizePrice(p, chosen) ? `<span class="old-price">${money(oldOf)}</span>` : "")
          + `<button type="button" class="pick-size-btn mini" data-sizes="${p.id}">تغيير ${pickWord(p)}</button>`
        : `<span class="price">من ${money(priceFrom(p))}</span>`)
    : `<span class="price">${opts.length > 1 ? "من " : ""}${money(priceFrom(p))}</span>`
      + `${(p.oldPrice || sizeOldPrice(p, "")) && !hasSizes(p) ? `<span class="old-price">${money(p.oldPrice)}</span>` : ""}`;
  const picksHTML = pick
    ? `<div class="size-picks" data-picks="${p.id}" hidden>${opts
        .map((o) => `<button type="button" class="size-chip${o.inStock ? "" : " out"}" data-prod="${p.id}" data-csize="${esc(o.label)}"${o.inStock ? "" : " disabled"}>${esc(o.label)}</button>`)
        .join("")}</div>`
    : "";
  // «اطلب تاني»: بس للعميل اللي طلب المنتج ده 3 مرات أو أكتر — بنفس المقاس اللي طلبه
  const again = (window.KOLLO_REORDER && p.inStock && KOLLO_REORDER.times(p.id) >= KOLLO_REORDER.min) ? KOLLO_REORDER.bestSize(p.id) : null;
  const addLabel = !p.inStock
    ? "غير متوفر حالياً"
    : p.reserve
    ? "احجز"
    : pick && !chosen
    ? "اختار " + pickWord(p)
    : !pick && hasSizes(p)
    ? "اختار " + pickWord(p)
    : "أضف للسلة";
  return `
    <article class="card">
      ${b ? `<span class="badge">${esc(b)}</span>` : ""}
      <button type="button" class="save-btn ${isSaved(p.id) ? "on" : ""}" data-save="${p.id}" aria-pressed="${isSaved(p.id)}" aria-label="احفظ لبعدين">${HEART_SVG}</button>
      <div class="p-img ${p.image ? "has-photo" : ""}" data-open="${p.id}">${productImage(p)}</div>
      <div class="p-body">
        <h3 class="p-name" data-open="${p.id}">${esc(p.name)}</h3>
        <div class="price-row">${priceHTML}</div>
        ${picksHTML}
        ${sizeNoteHTML(p)}
        <button class="add-btn" data-add="${p.id}"${addSize ? ` data-size="${esc(addSize)}"` : ""} ${p.inStock ? "" : "disabled"}>
          ${addLabel}
        </button>
        ${again !== null ? `<button type="button" class="again-btn" data-again="${p.id}" data-asize="${esc(again)}">اطلب تاني</button>` : ""}
      </div>
    </article>`;
}

/* ---------- آخر صفحة القسم: "مش لاقي المنتج اللي عايزو ؟" + زرار الشكاوي والمقترحات ---------- */
// عايز البلوك يظهر في أقسام تانية؟ زوّد id القسم هنا (زي grocery: true, clothes: true)
const CAT_CTA = { grocery: true };
let listIsEmpty = false;   // آخر رسم طلع مفيش منتجات؟ (عشان بلوك "مش لاقي المنتج" يظهر مرة واحدة بس)

function openFeedbackBox() {
  if (window.KOLLO && typeof KOLLO.openFeedback === "function") return KOLLO.openFeedback();
  const wa = $("floatWhats");                                  // لو الصندوق مش متاح: بنرجع لواتساب
  if (wa && wa.getAttribute("href")) window.open(wa.getAttribute("href"), "_blank", "noopener");
}

function renderCatCta() {
  // لو مفيش نتايج خالص: بنسيب بلوك واحد بس (emptyAsk آخر الصفحة) — مفيش بلوك فوق ومفيش بلوك تحت
  const base = view.type === "cat" && !searchTerm.trim() && !!CAT_CTA[view.id] && !listIsEmpty;
  ["catCta", "catCtaTop"].forEach((id) => {
    const box = $(id);
    if (!box) return;
    const on = base && !(id === "catCtaTop" && gsecGateOpen);   // فوق بوابة الأقسام مش محتاجينها
    box.hidden = !on;
    if (!on) return;
    if (box.dataset.built !== "1") {
      box.dataset.built = "1";
      box.innerHTML = `<p class="cat-cta-q">مش لاقي المنتج اللي عايزو ؟</p>
      <a class="cat-cta-btn cat-cta-wa" href="${esc(waAskHref(false))}" target="_blank" rel="noopener">${ico("chat")} اطلبه على واتساب</a>
      <button type="button" class="cat-cta-btn cat-cta-btn2" data-cta-suggest>قدم اقتراح منتج ناقص من هنا</button>`;
    }
  });
}

/* ---------- أقسام البقالة: العميل بيختار قسم الأول (مجمدات/مشروبات/بقوليات/...) ---------- */
const GSEC_KEY = "kollo_gsec";
let gsecGateOpen = false;   // بوابة أقسام البقالة مفتوحة؟ (عشان زرار "مش لاقي المنتج" اللي فوق ميبانش معاها)
function gsecSaved() { try { return localStorage.getItem(GSEC_KEY) || ""; } catch (e) { return ""; } }
function gsecSave(id) { try { id ? localStorage.setItem(GSEC_KEY, id) : localStorage.removeItem(GSEC_KEY); } catch (e) {} }
// "الكل" جوه البقالة: مش قسم في الداتا، ده اختيار بيوري كل منتجات البقالة، وهو الافتراضي أول ما تفتح القسم
const GSEC_ALL = "all";
let gsecShowGate = false;   // العميل داس "تغيير القسم" → نعرض بوابة الأقسام
function gsecCurrent() { return gsecSaved() || GSEC_ALL; }
const CSEC_KEY = "kollo_clothes_sec";
function csecSaved() { try { return localStorage.getItem(CSEC_KEY) || ""; } catch (e) { return ""; } }
function csecSave(id) { try { id ? localStorage.setItem(CSEC_KEY, id) : localStorage.removeItem(CSEC_KEY); } catch (e) {} }
function grocerySecs() { return typeof GROCERY_SECS !== "undefined" && Array.isArray(GROCERY_SECS) ? GROCERY_SECS : []; }
// ---------- أقسام صفحة الملابس (نسائي / رجالي) ----------
function clothesSecs() { return typeof CLOTHES_SECS !== "undefined" && Array.isArray(CLOTHES_SECS) ? CLOTHES_SECS : []; }
// قسم المنتج في الملابس: csec لو موجود، وإلا بقرار عمرو على اسم البائع (العبدلله رجالي / دُرة نسائي)
// منتج من غير قسم ولا بائع معروف بيظهر في القسمين بدل ما يختفي
function clothesSecOf(p) {
  if (!p) return "";
  if (p.csec) return p.csec;
  if (p.vendor === "العبدلله") return "men";
  if (p.vendor === "دُرة") return "women";
  return "";
}
function clothesGateHTML(counts) {
  const secs = clothesSecs();
  if (!secs.length) return "";
  return `<div class="gsec-gate">
      <h3 class="gsec-q">بتدور على إيه؟</h3>
      <p class="gsec-q-sub">اختار القسم اللي عايز تشوفه</p>
      <div class="gsec-opts">
        ${secs.map((s) => {
          const n = counts[s.id] || 0;
          return `<button type="button" class="gsec-opt${n ? "" : " off"}" data-csec="${esc(s.id)}">
            <span class="gsec-ico">${esc(s.emoji || "👕")}</span>
            <span class="gsec-lbl">${esc(s.label)}</span>
            <span class="gsec-n">${n ? n + " منتج" : "قريباً"}</span>
          </button>`;
        }).join("")}
      </div>
    </div>`;
}
function groceryGateHTML(counts) {
  const secs = grocerySecs();
  if (!secs.length) return "";
  return `<div class="gsec-gate">
      <h3 class="gsec-q">عايز تشوف إيه؟</h3>
      <p class="gsec-q-sub">اختار قسم من أقسام البقالة</p>
      <div class="gsec-opts">
        <button type="button" class="gsec-opt" data-gsec="${GSEC_ALL}">
          <span class="gsec-ico">🛒</span>
          <span class="gsec-lbl">الكل</span>
          <span class="gsec-n">${Object.keys(counts).reduce((a, k) => a + (counts[k] || 0), 0)} منتج</span>
        </button>
        ${secs.map((s) => {
          const n = counts[s.id] || 0;
          return `<button type="button" class="gsec-opt${n ? "" : " off"}" data-gsec="${esc(s.id)}">
            <span class="gsec-ico">${s.image ? `<img src="${esc(s.image)}" alt="${esc(s.label)}" loading="lazy">` : esc(s.emoji || "🛒")}</span>
            <span class="gsec-lbl">${esc(s.label)}</span>
            <span class="gsec-n">${n ? n + " منتج" : "قريباً"}</span>
          </button>`;
        }).join("")}
      </div>
    </div>`;
}
// الضغط على قسم أو على "تغيير القسم" (مستمع واحد على الصفحة كلها، بيشتغل مع كل رسم جديد)
document.addEventListener("click", (e) => {
  const t = e.target;
  if (!t || !t.closest) return;
  const sg = t.closest("[data-cta-suggest]");
  if (sg) { e.preventDefault(); openFeedbackBox(); return; }
  const g = t.closest("[data-gsec]");
  if (g) { e.preventDefault(); gsecSave(g.dataset.gsec); gsecShowGate = false; if (typeof renderProducts === "function") renderProducts(); return; }
  const ch = t.closest("[data-gsec-change]");
  if (ch) { e.preventDefault(); gsecShowGate = true; if (typeof renderProducts === "function") renderProducts(); return; }
  const cs = t.closest("[data-csec]");
  if (cs) { e.preventDefault(); csecSave(cs.dataset.csec); if (typeof renderProducts === "function") renderProducts(); return; }
  const cch = t.closest("[data-csec-change]");
  if (cch) { e.preventDefault(); csecSave(""); if (typeof renderProducts === "function") renderProducts(); return; }
});

/* ---------- المنتجات المخفية: بتتشال من الموقع كله ---------- */
// منتج مخفي = hidden: true في products.js أو visible: false (زي ملفات البقالة)، أو من غير سعر خالص.
// بنشيلهم من PRODUCTS نفسها مرة واحدة، فالقوايم والبحث والعدّادات والعروض والأكثر مبيعاً كلهم
// بيشوفوا المكشوف بس. المنتج بيفضل موجود في products.js وفي Firebase، فاللوحة تقدر ترجّعه.
function productIsShown(p) {
  if (!p) return false;
  if (p.hidden === true || p.visible === false) return false;
  if (Number(p.price) > 0) return true;
  return sizeOptions(p).some((o) => Number(o.price) > 0);
}
function pruneHiddenProducts() {
  if (typeof PRODUCTS === "undefined" || !Array.isArray(PRODUCTS)) return 0;
  let n = 0;
  for (let i = PRODUCTS.length - 1; i >= 0; i--) {
    if (!productIsShown(PRODUCTS[i])) { PRODUCTS.splice(i, 1); n++; }
  }
  // أي سطر في السلة منتجه بقى مخفي أو مش موجود بيتشال هو كمان
  try {
    if (Array.isArray(cart)) {
      const before = cart.length;
      const kept = cart.filter((i) => PRODUCTS.some((p) => String(p.id) === String(i.id)));
      if (kept.length !== before) { cart = kept; saveCart(); }
    }
  } catch (e) {}
  return n;
}

// ---------- تطبيع البحث العربي ----------
// عشان "جبنه" تلاقي "جبنة"، و"ارز" تلاقي "أرز"، و"شاى" تلاقي "شاي".
// بنشيل التشكيل والتطويل، ونوحّد الحروف اللي العميل بيكتبها بشكل مختلف.
const AR_FOLD = { "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ئ": "ي", "ؤ": "و", "ة": "ه", "ء": "" };
function normAr(v) {
  return String(v == null ? "" : v)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱىئةؤء]/g, (c) => AR_FOLD[c])
    .toLowerCase()
    .trim();
}

/* ---------- وعد التوصيل: النهارده لحد 8م + عدّاد ---------- */
// 8 مساءً = ميعاد رحلة المدينة الجامعية (FREE_SLOTS.times)، والطلب لازم يسبقها بـ 60 دقيقة.
// بعد 8 بالليل الوعد بيتحول لبكرة تلقائياً، ومفيش أي حالة بتوعد بحاجة عدّت.
const PROMISE = { hour: 20, minute: 0, leadMinutes: 60 };
function promiseState(now) {
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), PROMISE.hour, PROMISE.minute);
  const cutoff = new Date(t.getTime() - PROMISE.leadMinutes * 60000);   // 7 مساءً: آخر وقت للحجز في رحلة 8
  const today = now < t;                                                 // لسه قبل 8 بالليل؟
  const target = today ? t : new Date(t.getTime() + 86400000);
  return { today, cutoff, target, ms: target - now, slotOpen: now < cutoff };
}
function renderDeliveryPromise(now) {
  const box = $("dPromise");
  if (!box) return;
  const at = now || new Date();
  const st = promiseState(at);
  const h = Math.floor(st.ms / 3600000);
  const m = Math.floor((st.ms % 3600000) / 60000);
  box.hidden = false;
  $("dPromiseMain").innerHTML = (st.today ? "التوصيل النهارده لحد 8م" : "التوصيل بكرة لحد 8م")
    + ` · باقي <b>${h} ساعة ${m} دقيقة</b>`;
  $("dPromiseSub").textContent = st.slotOpen
    ? "رحلة المدينة الجامعية (بنات/شباب) الساعة 8 توصيلها مجاني — اطلب قبل 7م."
    : "رحلة المدينة الجامعية بكرة الساعة 8 توصيلها مجاني — اطلب قبل 7م.";
}

// ---------- الترتيب + العدّاد + شوف المزيد ----------
// العميل بيشوف 18 منتج الأول، وكل دوسة على «شوف المزيد» بتزود 18. الترتيب بيتم على الليستة كلها.
const PAGE_SIZE = 18;
let listSort = "new";      // new | cheap | exp | offers
let listLimit = PAGE_SIZE;
let listSurface = "";      // مفتاح الصفحة الحالية: لما يتغير بنرجع لأول 18
function isDiscounted(p) {
  const pr = priceFrom(p);
  const old = Number(p && p.oldPrice) || 0;
  return !!p._offer || (old > 0 && old > pr);
}
function sortList(arr, mode) {
  let a = arr.slice();
  if (mode === "offers") a = a.filter(isDiscounted);
  else if (mode === "cheap") a.sort((x, y) => priceFrom(x) - priceFrom(y));
  else if (mode === "exp") a.sort((x, y) => priceFrom(y) - priceFrom(x));
  return a;
}

let missTimer = null;
function scheduleMiss(term, src) {
  if (!window.KOLLO_MISS) return;
  clearTimeout(missTimer);
  missTimer = setTimeout(() => window.KOLLO_MISS.log(term, src), 1500);
}

function renderProducts() {
  pruneHiddenProducts();
  const term = searchTerm.trim().toLowerCase();
  const searching = !!term;
  const home = view.type === "home" && !searching;
  $("homeView").hidden = !home;
  $("listView").hidden = home;
  document.body.classList.toggle("is-home", home);
  updateHeader();
  document.querySelectorAll(".nav-link").forEach((b) => b.classList.toggle("on", !home && !searching && b.dataset.view === view.type));
  if (home) { renderHome(); startBanners(); startBest(); return; }
  stopBanners();
  clearInterval(bestTimer);
  // زرار الرجوع بيكتب اسم المكان اللي هيرجع له فعلاً
  const backTo = searching ? { type: "home" } : (navStack[navStack.length - 1] || { type: "home" });
  $("backHome").textContent = "→ " + viewLabel(backTo);

  let list = PRODUCTS.filter((p) => !catHidden(p.category));
  let title = "";
  let sub = "";
  let empty = "المنتجات هتتضاف قريباً.";
  let gateHTML = "";
  const byIds = (ids) => ids.map((id) => list.find((p) => p.id === id)).filter(Boolean);

  if (searching) {
    const nterm = normAr(searchTerm);
    list = list.filter((p) => normAr(`${p.name} ${p.brand || ""} ${p.desc || ""}`).includes(nterm));
    title = `نتائج البحث: ${searchTerm.trim()}`;
    empty = "مفيش منتجات مطابقة للبحث.";
  } else if (view.type === "cat") {
    list = list.filter((p) => p.category === view.id);
    if (view.id !== "grocery") { gsecShowGate = false; gsearch = ""; }
    const c = CATEGORIES.find((x) => x.id === view.id);
    title = c ? c.name : "";
    // قسم البقالة: العميل بيختار قسم أول (مجمدات/مشروبات/بقوليات/مستلزمات طبخ/منتجات غذائية/ترفيه وحلويات)
    if (view.id === "grocery" && grocerySecs().length) {
      const counts = {};
      list.forEach((p) => { const k = p.gsec || ""; counts[k] = (counts[k] || 0) + 1; });
      const chosen = gsecCurrent();
      const cur = chosen === GSEC_ALL ? null : grocerySecs().find((s) => s.id === chosen);
      if (gsecShowGate) {
        gateHTML = groceryGateHTML(counts);
        list = [];
      } else if (cur) {
        list = list.filter((p) => (p.gsec || "") === cur.id);
        title = cur.label;
        sub = "قسم من أقسام البقالة";
        empty = "لسه مفيش منتجات في القسم ده — قريباً إن شاء الله.";
      } else {
        // "الكل" (الافتراضي): كل منتجات البقالة من غير فلتر قسم
        sub = "كل منتجات البقالة";
      }
      // بحث جوه البقالة: بيدور في الاسم والبراند جوه اللي ظاهر (الكل أو قسم معيّن)
      if (!gsecShowGate && gsearch.trim()) {
        const gq = normAr(gsearch);
        list = list.filter((p) => normAr(`${p.name} ${p.brand || ""}`).indexOf(gq) >= 0);
        empty = "مفيش منتجات مطابقة للبحث في البقالة.";
      }
    }
    // قسم الملابس: نسائي / رجالي (نفس بوابة البقالة)
    if (view.id === "clothes" && clothesSecs().length) {
      const counts = {};
      list.forEach((p) => { const k = clothesSecOf(p); if (k) counts[k] = (counts[k] || 0) + 1; else clothesSecs().forEach((s2) => { counts[s2.id] = (counts[s2.id] || 0) + 1; }); });
      const chosen = csecSaved();
      const cur = clothesSecs().find((s) => s.id === chosen);
      if (cur) {
        list = list.filter((p) => { const k = clothesSecOf(p); return !k || k === cur.id; });
        title = `${c ? c.name : ""} · ${cur.label}`;
        sub = "قسم من أقسام الملابس";
        empty = "لسه مفيش منتجات في القسم ده — قريباً إن شاء الله.";
      } else {
        gateHTML = clothesGateHTML(counts);
        list = [];
      }
    }
  } else if (view.type === "brand") {
    list = list.filter((p) => brandOf(p) === view.name);
    title = `البراند: ${view.name}`;
  } else if (view.type === "offers") {
    const catOffers = (window.KOLLO_CATALOG && KOLLO_CATALOG.offerItems) ? KOLLO_CATALOG.offerItems("kollo") : [];
    const on = catOffers.length > 0 || offerActive();
    title = catOffers.length ? "العروض" : OFFER_CFG ? OFFER_CFG.name : "العروض";
    list = catOffers.length
      ? byIds(catOffers.map((i) => i.id))
      : offerActive() ? byIds(OFFER_CFG.items.map((i) => i.id)) : [];
    sub = catOffers.length
      ? "منتجات عليها خصم دلوقتي — الأسعار محدّثة"
      : on ? `${OFFER_CFG.tagline} · العروض شغالة لحد ${offerEnd()}` : "العروض خلصت، تابعنا للعروض الجاية.";
    empty = "مفيش عروض شغالة دلوقتي.";
  } else if (view.type === "saved") {
    title = "المحفوظات";
    sub = "المنتجات اللي حفظتها لبعدين";
    list = byIds(savedIds);
    empty = "لسه ما حفظتش حاجة. دوس على القلب في أي منتج.";
  } else if (view.type === "suggest") {
    title = "المقترحات";
    list = byIds(typeof SUGGESTED !== "undefined" ? SUGGESTED : []);
    sub = "اخترناها لك";
  }

  // الترتيب + العدّاد + أول 18
  const surfaceKey = `${viewKey(view)}|${searchTerm}|${gsearch}|${gsecCurrent()}|${csecSaved()}|${gsecShowGate}`;
  if (surfaceKey !== listSurface) { listSurface = surfaceKey; listLimit = PAGE_SIZE; }
  const hasOffers = list.some(isDiscounted);   // القسم فيه عروض أصلاً؟ لو لأ، شيب «عليه عرض» مبيظهرش
  list = sortList(list, listSort);
  const listTotal = list.length;
  const shownList = list.slice(0, listLimit);

  $("listTitle").textContent = title;
  $("listSub").textContent = sub;
  $("listSub").hidden = !sub;
  // خانة بحث البقالة: بتظهر في قسم البقالة بس
  const gw = $("gsearchWrap");
  if (gw) {
    gw.hidden = !(view.type === "cat" && view.id === "grocery" && !searching);
    const gi = $("gsearchInput");
    if (gi && gi.value !== gsearch) gi.value = gsearch;
    const gc = $("gsearchClear");
    if (gc) gc.hidden = !gsearch;
  }
  // نوت أسعار البقالة + زرار تغيير القسم: في قسم البقالة بس
  const isGrocery = view.type === "cat" && view.id === "grocery" && !searching;
  const gnote = $("groceryNote");
  if (gnote) gnote.hidden = !isGrocery;
  const gbar = $("gsecBar");
  if (gbar) {
    const isClothes = view.type === "cat" && view.id === "clothes" && !searching;
    const gsecId = gsecCurrent();
    const curSec = isGrocery ? (gsecId === GSEC_ALL ? { id: GSEC_ALL, label: "الكل" } : grocerySecs().find((s) => s.id === gsecId))
                 : isClothes ? clothesSecs().find((s) => s.id === csecSaved()) : null;
    const showBar = !!((isGrocery || isClothes) && curSec && !gateHTML);
    gbar.hidden = !showBar;
    gbar.innerHTML = showBar
      ? `<button type="button" class="gsec-change" ${isClothes ? "data-csec-change" : "data-gsec-change"}>تغيير القسم · ${esc(curSec.label)}</button>`
      : "";
  }
  $("emptyMsg").hidden = !!gateHTML || listTotal > 0;
  $("emptyMsg").textContent = empty;
  // مش لاقي حاجة؟ يطلبها على واتساب من نفس المكان (طلب منتج مش موجود، مش أوردر)
  const askBox = $("emptyAsk");
  if (askBox) {
    askBox.hidden = $("emptyMsg").hidden;
    const askLink = $("emptyAskWa");
    if (askLink) askLink.href = waAskHref(true);
  }
  $("productsGrid").innerHTML = gateHTML || shownList.map((p) => cardHTML(p)).join("");
  $("productsGrid").classList.toggle("solo", view.type === "brand" && !searching && listTotal === 1);
  $("productsGrid").classList.toggle("few", view.type === "brand" && !searching && listTotal > 1 && listTotal <= 3);
  // شريط الترتيب + عدّاد المنتجات
  const sbar = $("lsortBar");
  if (sbar) {
    const showSort = !gateHTML && listTotal > 0;
    sbar.hidden = !showSort;
    if (showSort) {
      $("lsortCount").textContent = shownList.length < listTotal
        ? `${listTotal} منتج · ظاهر ${shownList.length}`
        : `${listTotal} منتج`;
      document.querySelectorAll("#lsortBtns [data-sort]").forEach((b) => b.classList.toggle("on", b.dataset.sort === listSort));
      const ob = document.querySelector('#lsortBtns [data-sort="offers"]');
      if (ob) ob.hidden = !hasOffers && listSort !== "offers";
    }
  }
  // بحث من غير نتيجة: بنسجله بعد ما العميل يبطّل يكتب (مستند لكل كلمة، مش لكل ضغطة)
  if (window.KOLLO_MISS && !gateHTML && listTotal === 0) {
    if (searching) scheduleMiss(searchTerm, "global");
    else if (view.type === "cat" && view.id === "grocery" && gsearch.trim()) scheduleMiss(gsearch, "grocery");
  }
  const mw = $("moreWrap");
  if (mw) mw.hidden = !!gateHTML || !(listTotal > shownList.length);
  gsecGateOpen = !!gateHTML;
  listIsEmpty = !gateHTML && list.length === 0;
  renderCatCta();
  renderBrandBits();
  updateSavedUI();
  // قسم أكواد الخصم في صفحة العروض متوقف (عشان يرجع: شيل // من السطر اللي تحت)
  // renderCodes(!searching && view.type === "offers");
}

/* ---------- أكواد الخصم في صفحة العروض ---------- */
function describeCoupon(c) {
  const v = c.type === "percent" ? `خصم ${c.value}%` : `خصم ${c.value} ج`;
  const min = c.minOrder ? ` على طلبات ${money(c.minOrder)} أو أكتر` : "";
  const exp = c.expires ? ` · لحد ${Number(c.expires.split("-")[2])}/${Number(c.expires.split("-")[1])}` : "";
  return v + min + exp;
}
function renderCodes(show) {
  const box = $("codesBox");
  const list = (typeof COUPONS !== "undefined" ? COUPONS : []).filter(
    (c) => c.public !== false && c.active !== false && (!c.expires || new Date() <= new Date(c.expires + "T23:59:59"))
  );
  box.hidden = !show || !list.length;
  if (box.hidden) return;
  box.innerHTML =
    `<h3 class="sec-title">أكواد الخصم</h3><div class="code-list">` +
    list
      .map(
        (c) => `<div class="code-card">
          <div><b class="code-txt">${c.code}</b><small>${describeCoupon(c)}</small></div>
          <button type="button" class="code-btn" data-copy="${c.code}">${ico("copy")} استخدم الكود</button>
        </div>`
      )
      .join("") +
    `</div>`;
}
function useCode(btn) {
  const code = btn.dataset.copy;
  try { navigator.clipboard && navigator.clipboard.writeText(code); } catch (e) {}
  $("couponInput").value = code;
  if (cart.length) {
    appliedCoupon = null;
    openDrawer();
    toggleCoupon();
  } else {
    btn.textContent = "اتنسخ، ضيف منتجات وهتلاقيه في السلة";
    setTimeout(() => { btn.innerHTML = `${ico("copy")} استخدم الكود`; }, 2500);
  }
}

/* ---------- الهيدر (شفاف فوق الهيرو، وبيتحول لأخضر لما تنزل) ---------- */
function updateHeader() {
  const atTop = document.body.classList.contains("is-home") && window.scrollY < 40 && $("searchPop").hidden;
  $("siteHeader").classList.toggle("solid", !atTop);
  const hint = $("scrollHint");
  if (hint) hint.classList.toggle("gone", window.scrollY > 30);
}
window.addEventListener("scroll", updateHeader, { passive: true });

function openSearch() {
  $("searchPop").hidden = false;
  updateHeader();
  $("searchInput").focus();
}
function closeSearch() {
  if ($("suggBox")) { $("suggBox").hidden = true; $("suggBox").textContent = ""; }
  $("searchPop").hidden = true;
  $("searchInput").value = "";
  if (searchTerm) { searchTerm = ""; renderProducts(); }
  updateHeader();
}

/* ---------- السلة ---------- */
// نفس المنتج بمقاسين مختلفين = سطرين منفصلين في السلة
function addToCart(id, qty = 1, size = "", open = true, flavour = "") {
  const item = cart.find((i) => i.id === id && (i.size || "") === size && (i.flavour || "") === flavour);
  if (item) item.qty += qty;
  else cart.push({ id, qty, size, flavour });
  saveCart();
  renderCart();
  // مش بنفتح السلة لوحدها: تنبيه صغير بينزل من فوق وبيختفي لوحده
  if (open) {
    cartToast();
    queueUpsell(id);     // لو المنتج مربوط بمنتج تاني: نافذة صغيرة بعد الرسالة
  }
}

/* ---------- تنبيه "تمت الإضافة للسلة" ---------- */
let toastTimer = null, toastHideTimer = null;
function cartToast() {
  const t = $("cartToast");
  if (!t) return;
  clearTimeout(toastTimer);
  clearTimeout(toastHideTimer);
  t.hidden = false;
  requestAnimationFrame(() => t.classList.add("on"));
  toastTimer = setTimeout(hideCartToast, 2200);
}
function hideCartToast() {
  const t = $("cartToast");
  if (!t) return;
  t.classList.remove("on");
  clearTimeout(toastTimer);
  toastHideTimer = setTimeout(() => { if (!t.classList.contains("on")) t.hidden = true; }, 240);
}

/* ---------- ربط المنتجات (Upsell) ---------- */
// بعد ما العميل يضيف منتج للسلة، لو المنتج مربوط بمنتج تاني (من لوحة الأدمن) بيسأله مرة واحدة
// في نفس الجلسة: "نعم" بتضيف المنتج المرتبط، و"لا" بتقفل النافذة وخلاص.
const UPSELL_SEEN = "kollo_upsell_seen";
let upsellLinked = null;
let upsellQueue = [];        // طابور: منتجات مستنية دورها (واحدة تظهر والباقي بعد ما تتقفل)
let upsellTimer = null;
let upsellQuiet = false;     // بنضيف المنتج المرتبط من غير ما نفتح سلسلة نوافذ ورا بعض
let upsellTries = 0;         // عدد مرات الانتظار لنافذة تانية مفتوحة (عشان مانعلّقش الطابور للأبد)

function upsellSeenList() {
  try { return JSON.parse(sessionStorage.getItem(UPSELL_SEEN) || "[]"); } catch (e) { return []; }
}
function markUpsellSeen(id) {
  try {
    const a = upsellSeenList();
    if (a.indexOf(String(id)) === -1) a.push(String(id));
    sessionStorage.setItem(UPSELL_SEEN, JSON.stringify(a));
  } catch (e) {}
}
// بيرجع {source, linked, text} لو النافذة المفروض تظهر، وإلا null
function upsellCandidate(sourceId) {
  const source = PRODUCTS.find((p) => String(p.id) === String(sourceId));
  if (!source || !source.upsell) return null;
  const u = source.upsell;
  if (u.enabled === false) return null;                                   // موقوف من اللوحة
  const text = String(u.text || "").trim();
  if (!text) return null;                                                  // مفيش رسالة
  const linked = PRODUCTS.find((p) => String(p.id) === String(u.productId));
  if (!linked || !linked.inStock) return null;                             // المنتج المرتبط مش موجود أو مش متاح
  if (String(linked.id) === String(source.id)) return null;
  if (cart.some((i) => String(i.id) === String(linked.id))) return null;   // المرتبط أصلاً في السلة
  if (!cart.some((i) => String(i.id) === String(source.id))) return null;  // المنتج نفسه اتشال من السلة
  if (upsellSeenList().indexOf(String(source.id)) !== -1) return null;     // اتسأل عليه قبل كده في نفس الجلسة
  return { source: source, linked: linked, text: text };
}

// بتتنادى مع كل إضافة للسلة من أي مكان (صفحة المنتج، كارت، براند، بحث، مفضلة...)
function queueUpsell(sourceId) {
  if (upsellQuiet) return;
  if (!upsellCandidate(sourceId)) return;
  const id = String(sourceId);
  if (upsellQueue.indexOf(id) === -1) upsellQueue.push(id);
  clearTimeout(upsellTimer);
  upsellTries = 0;
  upsellTimer = setTimeout(pumpUpsell, 800);   // بنسيب رسالة "تمت الإضافة" تظهر الأول
}

function pumpUpsell() {
  const m = $("upsellModal");
  if (!m || !m.hidden) return;                                              // فيه نافذة ربط شغالة
  // لو فيه نافذة تانية مفتوحة (هدية، حساب...) بنستنى لما تتقفل بدل ما نضيّع الدور
  if (document.querySelector(".modal:not([hidden])")) {
    if (++upsellTries > 20) { upsellQueue = []; upsellTries = 0; return; }   // نافذة تانية فضلت مفتوحة، بنلغي الدور
    upsellTimer = setTimeout(pumpUpsell, 450);
    return;
  }
  upsellTries = 0;
  while (upsellQueue.length) {
    const c = upsellCandidate(upsellQueue.shift());
    if (!c) continue;
    showUpsell(c);
    return;
  }
}

function showUpsell(c) {
  const m = $("upsellModal");
  if (!m) return;
  upsellLinked = c.linked;
  $("upsellText").textContent = c.text;
  markUpsellSeen(c.source.id);
  hideCartToast();          // مش بنكدّس الرسالة والنافذة فوق بعض
  m.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeUpsell() {
  const m = $("upsellModal");
  if (m) m.hidden = true;
  upsellLinked = null;
  document.body.style.overflow = "";
  if (upsellQueue.length) setTimeout(pumpUpsell, 400);   // اللي بعده في الطابور
}

function changeQty(id, size, flavour, delta) {
  const item = cart.find((i) => i.id === id && (i.size || "") === size && (i.flavour || "") === (flavour || ""));
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter((i) => i !== item);
  saveCart();
  renderCart();
}

function removeItem(id, size, flavour) {
  cart = cart.filter((i) => !(i.id === id && (i.size || "") === size && (i.flavour || "") === (flavour || "")));
  saveCart();
  renderCart();
}

/* ---------- كود الخصم ---------- */
// الأكواد نفسها في آخر ملف products.js (COUPONS)
const COUPON_LIST = typeof COUPONS !== "undefined" ? COUPONS : [];
let appliedCoupon = loadCoupon();

// بنوحّد شكل الكود: نشيل المسافات، نحوّل الأرقام العربي، ونكبّر الحروف
function normalizeCode(s) {
  return String(s || "")
    .trim()
    .replace(/\s+/g, "")
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .toUpperCase();
}

function checkCoupon(input, soft) {
  const code = normalizeCode(input);
  if (!code) return { error: "اكتب كود الخصم الأول" };
  const c = COUPON_LIST.find((x) => x.active !== false && normalizeCode(x.code) === code);
  if (!c) return { error: "الكود ده مش صحيح" };
  // كود جايزة صاحبك: بيتستخدم من صاحب الحساب بس
  if (c.ownerUid && !soft && window.KOLLO && KOLLO.user && KOLLO.user.uid && KOLLO.user.uid !== c.ownerUid) {
    return { error: "الكود ده بتاع حساب تاني، مينفعش يشتغل على حسابك" };
  }
  if (c.expires && new Date() > new Date(c.expires + "T23:59:59")) return { error: "الكود ده انتهت صلاحيته" };
  // كود لمرة واحدة لكل حساب: لازم حساب مسجل (مش زائر). soft = عند فتح الصفحة قبل ما الحساب يتحمّل
  if (c.oncePerAccount && !soft && !(window.KOLLO && KOLLO.user && !KOLLO.user.isAnonymous)) {
    return { error: "الكود ده لمرة واحدة لكل حساب. سجّل دخول بحسابك الأول وبعدين طبّقه" };
  }
  return { coupon: c };
}

// نسبة الخصم لمنتج معيّن: براند/مورّد، بعدين قسم، بعدين متجر، بعدين النسبة العامة للكود
function couponRateFor(c, p) {
  const r = c.rates || {};
  const keys = [];
  const b = p.brand || p.vendor;
  if (b) keys.push("brand:" + b);
  keys.push("cat:" + p.category);
  keys.push("store:" + (p.store || p.supplier || "kollo"));
  for (const k of keys) {
    if (r[k] !== undefined && r[k] !== null && r[k] !== "" && !isNaN(Number(r[k]))) return Number(r[k]);
  }
  return Number(c.defaultRate != null ? c.defaultRate : c.value) || 0;
}

// لو الكود مقيّد بأقسام معيّنة (كود جايزة): إجمالي المنتجات اللي من الأقسام دي بس
// بترجع null لو الكود مش مقيّد بقسم
function couponCatSubtotal(c) {
  const r = c.rates || {};
  const cats = Object.keys(r).filter((k) => k.indexOf("cat:") === 0 && Number(r[k]) > 0).map((k) => k.slice(4));
  if (!cats.length) return null;
  if (Number(c.defaultRate != null ? c.defaultRate : c.value) > 0) return null;   // فيه نسبة عامة = مش مقيّد
  return cart.reduce((s, i) => {
    const p = PRODUCTS.find((x) => x.id === i.id);
    return p && cats.indexOf(p.category) >= 0 ? s + sizePrice(p, i.size) * i.qty : s;
  }, 0);
}

function couponCatNames(c) {
  const r = c.rates || {};
  const list = typeof CATEGORIES !== "undefined" ? CATEGORIES : [];
  return Object.keys(r).filter((k) => k.indexOf("cat:") === 0 && Number(r[k]) > 0).map((k) => {
    const id = k.slice(4);
    const f = list.find((x) => x.id === id || x.category === id);   // البقالة: القسم id بتاعه food والمنتجات category بتاعتها grocery
    return f ? f.name : id;
  });
}

function couponDiscount(subtotal) {
  const c = appliedCoupon;
  if (!c || subtotal < (c.minOrder || 0)) return 0;
  const eligible = couponCatSubtotal(c);   // إجمالي المنتجات المسموحة بالكود (null = الكود مش مقيّد بقسم)
  let d;
  if (c.type === "percent") {
    // خصم كل منتج بنسبته، وبعدين نجمع
    d = Math.round(cart.reduce((sum, i) => {
      const p = PRODUCTS.find((x) => x.id === i.id);
      return p ? sum + (sizePrice(p, i.size) * i.qty * couponRateFor(c, p)) / 100 : sum;
    }, 0));
  } else {
    // مبلغ ثابت: مينفعش يزيد عن قيمة المنتجات المسموحة بالكود
    d = Math.min(c.value, eligible != null ? eligible : subtotal);
  }
  if (c.maxDiscount > 0) d = Math.min(d, c.maxDiscount);   // الحد الأقصى للخصم
  return Math.min(d, eligible != null ? eligible : subtotal);   // الخصم عمره ما يزيد عن المنتجات المسموحة
}

function saveCoupon() {
  try {
    if (appliedCoupon) localStorage.setItem("coupon", appliedCoupon.code);
    else localStorage.removeItem("coupon");
  } catch (e) {}
}
function loadCoupon() {
  try {
    const saved = localStorage.getItem("coupon");
    return saved ? checkCoupon(saved, true).coupon || null : null;
  } catch (e) {
    return null;
  }
}

/* ---------- كود الخصم: للمسجلين بس، والكود مش شغال لحساب اتفتح بعد الافتتاح ---------- */
// ميعاد الافتتاح: 10 ديسمبر 2026 الساعة 12 الظهر بتوقيت القاهرة
const LAUNCH_MS = new Date("2026-12-10T12:00:00+02:00").getTime();
try { window.addEventListener("kollo-auth", () => syncCouponBox()); } catch (e) {}

const LATE_ACCOUNT_MSG = "انت مسجلتش قبل الافتتاح متأسفين الكود مش هيشتغل بس عروض كتير جاية ان شاء الله";

function realUser() {
  try {
    const u = firebase.auth().currentUser;
    return u && !u.isAnonymous ? u : null;
  } catch (e) { return null; }
}
// وقت إنشاء الحساب بناخده من Firebase Auth نفسه مش من Firestore،
// لأن حسابات قديمة ممكن ميكونش ليها مستند users خالص.
function accountCreatedMs() {
  const u = realUser();
  const t = u && u.metadata && u.metadata.creationTime;
  const ms = t ? Date.parse(t) : NaN;
  return isNaN(ms) ? 0 : ms;
}
function isLateAccount() {
  const ms = accountCreatedMs();
  return ms > 0 && ms >= LAUNCH_MS;
}
// الزائر مش بيشوف خانة الكود ولا أي كلام عنها
function syncCouponBox() {
  const box = $("couponBox");
  if (!box) return;
  const u = realUser();
  box.hidden = !u;
  if (!u && appliedCoupon) { appliedCoupon = null; saveCoupon(); renderCart(); }
}

function showCouponMsg(text, kind) {
  const el = $("couponMsg");
  el.hidden = !text;
  el.textContent = text || "";
  el.className = "coupon-msg " + (kind || "");
}

async function toggleCoupon() {
  if (appliedCoupon) {                      // زرار "إلغاء"
    appliedCoupon = null;
    saveCoupon();
    $("couponInput").value = "";
    showCouponMsg("");
    renderCart();
    return;
  }
  if (isLateAccount() && normalizeCode($("couponInput").value) === "OPENING") { showCouponMsg(LATE_ACCOUNT_MSG, "err"); return; }
  let r = checkCoupon($("couponInput").value);
  // كود مش في القايمة العامة: بنجيبه بالاسم من Firebase
  if (r.error === "الكود ده مش صحيح" && window.KOLLO_CATALOG && KOLLO_CATALOG.fetchCoupon) {
    showCouponMsg("بنتأكد من الكود...", "warn");
    await KOLLO_CATALOG.fetchCoupon(normalizeCode($("couponInput").value));
    r = checkCoupon($("couponInput").value);
  }
  if (r.error) { showCouponMsg(r.error, "err"); return; }
  if (r.coupon.oncePerAccount && window.KOLLO && KOLLO.couponUsed) {
    showCouponMsg("بنتأكد من الكود...", "warn");
    KOLLO.couponUsed(r.coupon.code).then((used) => {
      if (used) { showCouponMsg("الكود ده استخدمته قبل كده على حسابك", "err"); return; }
      appliedCoupon = r.coupon;
      saveCoupon();
      renderCart();
    });
    return;
  }
  appliedCoupon = r.coupon;
  saveCoupon();
  renderCart();
}

function renderCoupon(t) {
  const input = $("couponInput");
  const btn = $("applyCoupon");
  const applied = !!appliedCoupon;
  input.disabled = applied;
  btn.textContent = applied ? "إلغاء" : "تطبيق";
  btn.classList.toggle("remove", applied);
  if (!applied) return;

  input.value = appliedCoupon.code;
  const min = appliedCoupon.minOrder || 0;
  const cats = couponCatNames(appliedCoupon);
  const catNote = cats.length ? `الخصم على ${cats.join(" و ")} بس` : "";
  const eligible = couponCatSubtotal(appliedCoupon);
  if (t.subtotal < min) showCouponMsg(`الكود هيشتغل لما المنتجات توصل ${money(min)} (ناقص ${money(min - t.subtotal)})`, "warn");
  else if (appliedCoupon.freeDelivery) showCouponMsg("تم تطبيق الكود: التوصيل مجاني في الطلب ده", "ok");
  else if (eligible === 0) showCouponMsg(`${catNote}، ومفيش حاجة منهم في سلتك دلوقتي`, "warn");
  else showCouponMsg(`تم تطبيق الكود: ${catNote || "الخصم على السلة"}، وفّرت ${money(t.discount)}`, "ok");
}

/* ---------- سلسلة الطلبات (ستريك) ---------- */
// الإعدادات في آخر ملف products.js (STREAK)
const STREAK_CFG = typeof STREAK !== "undefined" && STORE.streakEnabled !== false ? STREAK : null;
if (!STREAK_CFG) document.querySelectorAll('[data-info="streak"]').forEach((b) => { const li = b.closest("li"); if (li) li.style.display = "none"; });

const pad = (n) => String(n).padStart(2, "0");
const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fmtDate = (key) => {
  const [y, m, d] = key.split("-");
  return `${d}/${m}/${y}`;
};
function daysBetween(fromKey, toKey) {
  const [y1, m1, d1] = fromKey.split("-").map(Number);
  const [y2, m2, d2] = toKey.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

function loadStreak() {
  try {
    const r = JSON.parse(localStorage.getItem("streak") || "null");
    return r && r.lastDate && r.count > 0 ? r : null;
  } catch (e) {
    return null;
  }
}
function saveStreak(day) {
  try { localStorage.setItem("streak", JSON.stringify({ count: day, lastDate: dateKey(new Date()) })); } catch (e) {}
}

// بنحسب أنهي يوم في السلسلة لو العميل طلب النهاردة
function streakStatus() {
  const today = dateKey(new Date());
  const rec = loadStreak();
  if (!STREAK_CFG || !rec) return { day: 1, rec: null, gap: null, broken: false, today };
  const max = STREAK_CFG.fees.length;
  const gap = daysBetween(rec.lastDate, today);
  if (gap === 0) return { day: Math.min(rec.count, max), rec, gap, broken: false, today };            // طلب تاني في نفس اليوم
  if (gap > 0 && gap <= STREAK_CFG.maxGapDays) return { day: Math.min(rec.count + 1, max), rec, gap, broken: false, today };
  return { day: 1, rec, gap, broken: true, today };                                                    // السلسلة اتقطعت
}

function streakFee(day) {
  const f = STREAK_CFG.fees;
  return f[Math.min(day, f.length) - 1];
}

function renderStreak(t) {
  const box = $("streakBox");
  if (!STREAK_CFG) { box.hidden = true; return; }
  box.hidden = false;

  const fees = STREAK_CFG.fees;
  const max = fees.length;
  const st = t.streak;
  const feeText = (f) => (f === 0 ? "مجاني" : `${f} ج`);

  const steps = fees
    .map((f, i) => {
      const n = i + 1;
      const cls = n < st.day ? "done" : n === st.day ? "now" : "";
      return `<div class="streak-step ${cls}"><span>يوم ${n}</span><b>${feeText(f)}</b></div>`;
    })
    .join("");

  const nextFee = fees[Math.min(st.day, max - 1)];
  let msg;
  if (!st.rec) msg = `ابدأ سلسلتك النهاردة: كل يوم جديد تطلب فيه رسوم التوصيل بتقل، لحد ما تبقى مجانية في اليوم ${max}.`;
  else if (st.broken) msg = "السلسلة اتقطعت فبدأت من الأول. ابدأ من جديد النهاردة!";
  else if (st.day >= max) msg = "وصلت لأعلى مستوى! التوصيل مجاني طول ما بتطلب كل يوم ورا بعض. لو فوّتّ يوم السلسلة بترجع من الأول.";
  else if (st.gap === 0) msg = `طلبت النهاردة وسلسلتك على يوم ${st.day}. اطلب بكرة وهتنزل الرسوم لـ ${feeText(nextFee)}.`;
  else msg = `ده اليوم ${st.day} من سلسلتك. اطلب بكرة من غير ما تفوّت يوم وهتنزل الرسوم لـ ${feeText(nextFee)}.`;

  const warn = st.ok
    ? ""
    : `طلبك لازم يوصل ${money(STREAK_CFG.minOrder)} عشان يدخل في السلسلة (ناقص ${money(STREAK_CFG.minOrder - t.subtotal)}).`;

  box.innerHTML = `
    <div class="streak-title"><span>${ico("bolt")} سلسلة الطلبات</span><span>يوم ${st.day} من ${max}</span></div>
    <div class="streak-steps">${steps}</div>
    <p class="streak-msg">${msg}</p>
    ${warn ? `<p class="streak-msg streak-warn">${warn}</p>` : ""}
    <button type="button" class="link-btn" data-info="streak">اعرف أكتر عن السلسلة</button>`;
}

/* ---------- توصيل مجاني في مواعيد محددة (المدينة الجامعية) ---------- */
// الإعدادات في آخر ملف products.js (FREE_SLOTS)
const SLOT_CFG = typeof FREE_SLOTS !== "undefined" ? FREE_SLOTS : null;
let deliverySlot = "";   // "" = لسه ما اختارش، "asap" = توصيل سريع، غير كده = مفتاح الميعاد

const isSlotArea = (area) => !!SLOT_CFG && SLOT_CFG.areas.includes(area);
const slotKey = (d) => `${dateKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

function slotLabel(d) {
  const today = new Date();
  const diff = Math.round(
    (new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000
  );
  const day = diff === 0 ? "اليوم" : diff === 1 ? "بكرة" : `${d.getDate()}/${d.getMonth() + 1}`;
  const h = d.getHours();
  const m = d.getMinutes();
  return `${day} الساعة ${h % 12 || 12}${m ? ":" + pad(m) : ""} ${h < 12 ? "صباحاً" : "مساءً"}`;
}

// أقرب 3 مواعيد لسه ينفع الطلب يلحقها (قبلها بـ leadMinutes على الأقل)
function upcomingSlots() {
  if (!SLOT_CFG) return [];
  const now = new Date();
  const times = [...SLOT_CFG.times].sort();
  const out = [];
  for (let day = 0; day < 3 && out.length < 3; day++) {
    for (const t of times) {
      const [h, m] = t.split(":").map(Number);
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, h, m);
      if (at - now >= SLOT_CFG.leadMinutes * 60000) out.push(at);
    }
  }
  return out.slice(0, 3);
}

function chosenSlot() {
  if (!isSlotArea($("custArea").value) || !deliverySlot || deliverySlot === "asap") return null;
  return upcomingSlots().find((s) => slotKey(s) === deliverySlot) || null;
}

// الدعم الاختياري: 5 / 10 / 15 جنيه. مش ملزم، وافتراضيًا صفر —
// مفيش أي مبلغ بيتضاف للطلب غير لما العميل يختار بنفسه، وبيظهر سطر لوحده غير التوصيل.
const SUPPORT_AMOUNTS = [5, 10, 15];
let supportAmount = 0;

function syncUniNote() { renderSupport(); }

function renderSupport() {
  const chips = $("supportChips");
  if (!chips) return;
  chips.querySelectorAll("[data-support]").forEach((b) => {
    const on = Number(b.dataset.support) === supportAmount;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
}

/* ---------- شرائح التوصيل حسب المسافة ---------- */
// المسافة بتتحسب من مكان الستور (STORE_POINT في settings.js) لمكان العميل على خط مستقيم.
// الشرائح نفسها في settings.js: 0-2 كم 15ج · 2-5 كم 20ج · أبعد من 5 كم 25ج.
let myKm = null;
let locDenied = false;

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// سعر الشريحة: لو مفيش مسافة معروفة بنرجع للسعر العادي STORE.deliveryFee
function bandFee(km) {
  const bands = (typeof DELIVERY_BANDS !== "undefined" && Array.isArray(DELIVERY_BANDS)) ? DELIVERY_BANDS : [];
  const fallback = Number((typeof STORE !== "undefined" && STORE.deliveryFee) || 0) || 0;
  if (km == null || !bands.length) return fallback;
  for (let i = 0; i < bands.length; i++) if (km <= Number(bands[i].maxKm)) return Number(bands[i].fee) || 0;
  return Number(bands[bands.length - 1].fee) || 0;
}

function askMyLocation() {
  const btn = $("bandBtn");
  if (!navigator.geolocation) { locDenied = true; renderCart(); return; }
  if (btn) { btn.disabled = true; btn.textContent = "بنجيب مكانك..."; }
  navigator.geolocation.getCurrentPosition((pos) => {
    const pt = (typeof STORE_POINT !== "undefined" && STORE_POINT) ? STORE_POINT : null;
    if (!pt) { locDenied = true; if (btn) { btn.disabled = false; btn.textContent = "حدد مكاني — نحدد شريحة التوصيل"; } renderCart(); return; }
    myKm = haversineKm(pos.coords.latitude, pos.coords.longitude, pt.lat, pt.lng);
    locDenied = false;
    if (btn) { btn.disabled = false; btn.textContent = "تحديث مكاني"; }
    renderCart();
  }, () => {
    myKm = null;
    locDenied = true;
    if (btn) { btn.disabled = false; btn.textContent = "حدد مكاني — نحدد شريحة التوصيل"; }
    renderCart();
  }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
}

function renderSlots() {
  syncUniNote();
  const wrap = $("slotWrap");
  wrap.hidden = !isSlotArea($("custArea").value);
  if (wrap.hidden) {
    if (deliverySlot) { deliverySlot = ""; renderCart(); }
    return;
  }
  const slots = upcomingSlots();
  const before = deliverySlot;
  if (deliverySlot && deliverySlot !== "asap" && !slots.some((s) => slotKey(s) === deliverySlot)) deliverySlot = "";   // الميعاد فات
  $("custSlot").innerHTML =
    // خيار فاضي مخفي (مش ظاهر في القايمة): بيخلي العميل يختار بنفسه من غير سطر "اختار ميعاد التوصيل"
    `<option value="" disabled hidden></option>` +
    slots.map((s) => `<option value="${slotKey(s)}">${slotLabel(s)} (توصيل مجاني)</option>`).join("") +
    `<option value="asap">توصيل سريع (رسوم التوصيل العادية)</option>`;
  $("custSlot").value = deliverySlot;
  if (before !== deliverySlot) renderCart();
}

// "محافظة أخرى" = التوصيل بسعر ثابت من settings.js (STORE.otherGovernorateFee)
const GOV_AREA = "محافظة أخرى";
const isGovArea = () => $("custArea") && $("custArea").value === GOV_AREA;
function chosenGov() { const g = $("custGov"); return g && $("custGovWrap") && !$("custGovWrap").hidden ? g.value : ""; }
function syncGov() {
  const wrap = $("custGovWrap");
  if (!wrap) return;
  wrap.hidden = !isGovArea();
}

function getTotals() {
  const subtotal = cart.reduce((sum, i) => {
    const p = PRODUCTS.find((x) => x.id === i.id);
    return sum + sizePrice(p, i.size) * i.qty;
  }, 0);
  const discount = couponDiscount(subtotal);
  // الدعم الاختياري: سطر لوحده — مش داخل في المنتجات ولا الخصم ولا التوصيل
  const donation = cart.length ? (Number(supportAmount) || 0) : 0;
  const hasItems = cart.length > 0;
  // التوصيل: شريحة المسافة لو العميل حدد مكانه، وإلا السعر العادي
  const base = bandFee(myKm);

  // رسوم التوصيل: بنبدأ بالعادية وبعدين أي حاجة تخفضها (السلسلة أو ميعاد مجاني).
  // مفيش أي توصيل مجاني مربوط بمبلغ الطلب — اتشال خلاص، التوصيل بيتحسب عادي.
  const st = streakStatus();
  st.ok = !!STREAK_CFG && subtotal >= STREAK_CFG.minOrder;
  const slot = chosenSlot();
  const slotFree = !!slot;
  const slotText = slot ? `${slotLabel(slot)} (توصيل مجاني)` : isSlotArea($("custArea").value) && deliverySlot === "asap" ? "توصيل سريع" : "";

  let delivery = base;
  let reason = "";
  // محافظة تانية: سعر ثابت، ومفيش خصم سلسلة ولا ميعاد مجاني (المواعيد لأسيوط بس)
  if (isGovArea()) {
    const govFee = Number((typeof STORE !== "undefined" && STORE.otherGovernorateFee) || 0) || 0;
    const gd = hasItems ? govFee : 0;
    const gOut = { subtotal, discount, donation: 0, delivery: gd, total: subtotal - discount + gd, free: false, note: "", streak: st, slotText: "المركز: هنتفق عليه", gov: true };
    return typeof window.REF_ADJUST === "function" ? window.REF_ADJUST(gOut) : gOut;
  }
  if (st.ok) {
    const f = streakFee(st.day);
    if (f < delivery) { delivery = f; reason = "streak"; }
  }
  if (slotFree) { delivery = 0; reason = "slot"; }
  // كود التوصيل المجاني (زي OPENING): بيصفّر التوصيل بس، وأسعار المنتجات زي ما هي
  if (hasItems && appliedCoupon && appliedCoupon.freeDelivery) { delivery = 0; reason = "coupon"; }
  if (!hasItems) { delivery = 0; reason = ""; }

  let note = "";
  if (reason === "slot") note = "توصيل مجاني لأنك اخترت ميعاد من مواعيد التوصيل المجاني";
  else if (reason === "streak") note = delivery === 0 ? "التوصيل مجاني بسبب سلسلة طلباتك" : `خصم السلسلة: التوصيل ${money(delivery)} بدل ${money(base)}`;
  else if (reason === "coupon") note = `توصيل مجاني بكود ${appliedCoupon.code}`;

  const out = { subtotal, discount, donation, delivery, total: subtotal - discount + delivery + donation, free: hasItems && delivery === 0, note, streak: st, slotText };
  // هدايا حملة الإحالة (ترحيب / صندوق مفاجأة): referral.js بيعدّل الخصم والتوصيل هنا،
  // فالسلة وشاشة الدفع والطلب المسجل كلهم بيشوفوا نفس الأرقام بالظبط.
  return typeof window.REF_ADJUST === "function" ? window.REF_ADJUST(out) : out;
}

function renderCart() {
  syncCouponBox();
  syncUniNote();
  const count = cart.reduce((s, i) => s + i.qty, 0);
  $("cartCount").textContent = count;

  const hasItems = cart.length > 0;
  $("cartEmpty").hidden = hasItems;
  $("checkout").hidden = !hasItems;

  $("cartItems").innerHTML = cart
    .map((i) => {
      const p = PRODUCTS.find((x) => x.id === i.id);
      return `
      <div class="cart-item">
        <div class="ci-img">${productImage(p)}</div>
        <div>
          <div class="ci-name">${esc(p.name)}</div>
          ${i.size ? `<div class="ci-size">${sizeWord(p) ? sizeWord(p) + ": " : ""}<b>${esc(i.size)}</b></div>` : ""}
          ${i.flavour ? `<div class="ci-size">${flavourWord(p)}: <b>${esc(i.flavour)}</b></div>` : ""}
          <div class="ci-price">${money(sizePrice(p, i.size))} × ${i.qty} = <b>${money(sizePrice(p, i.size) * i.qty)}</b></div>
          <div class="qty">
            <button data-dec="${p.id}" data-size="${i.size || ""}" data-flavour="${esc(i.flavour || "")}" aria-label="تقليل">−</button>
            <span>${i.qty}</span>
            <button data-inc="${p.id}" data-size="${i.size || ""}" data-flavour="${esc(i.flavour || "")}" aria-label="زيادة">+</button>
          </div>
        </div>
        <button class="ci-remove" data-remove="${p.id}" data-size="${i.size || ""}" data-flavour="${esc(i.flavour || "")}">حذف</button>
      </div>`;
    })
    .join("");

  const t = getTotals();
  // نوت أسعار البقالة في السلة: بيظهر بس لو في السلة منتجات بقالة
  const cartGrocery = cart.some((i) => { const pp = PRODUCTS.find((x) => x.id === i.id); return pp && pp.category === "grocery"; });
  const cgn = $("cartGroceryNote");
  if (cgn) cgn.hidden = !cartGrocery;
  $("sumSubtotal").textContent = money(t.subtotal);
  $("sumDelivery").textContent = t.free ? "مجاني" : money(t.delivery);
  // شريحة التوصيل: الزرار والنوت بتاع المسافة (مش في محافظة تانية ومش على سلة فاضية)
  const bb = $("bandBox");
  if (bb) bb.hidden = !cart.length || isGovArea() || t.free;   // توصيل مجاني (ميعاد المدينة الجامعية أو كود): مفيش شريحة تتحدد
  const bn = $("bandNote");
  if (bn && !isGovArea() && cart.length && !t.free) {
    bn.hidden = false;
    // مفيش أي مسافة أو إحداثيات بتظهر للعميل — بس سعر الشريحة. مكان الستور مبيظهرش في أي مكان.
    if (myKm != null) bn.textContent = `التوصيل ${money(t.delivery)} حسب المسافة.`;
    else if (locDenied) bn.textContent = "مقدرناش نعرف مكانك — التوصيل بالسعر العادي. لو مكانك بعيد كلّمنا على واتساب.";
    else bn.textContent = `التوصيل ${money(t.delivery)} — دوس «حدد مكاني» ونحسبه على المسافة (15 / 20 / 25).`;
  }
  // مصاريف الخدمة 5%: بتظهر مشطوبة ومش بتتحسب في الإجمالي — الشطب نفسه هو الرسالة
  const svcRow = $("serviceRow");
  if (svcRow) {
    const svc = Math.round((Number(t.subtotal) || 0) * 0.05 * 100) / 100;
    svcRow.hidden = !(cart.length && svc > 0);
    $("sumService").textContent = money(svc);
  }
  $("donationRow").hidden = !(Number(t.donation) > 0);
  $("sumDonation").textContent = money(Number(t.donation) || 0);
  $("discountRow").hidden = !(t.discount > 0);
  $("discountCode").textContent = appliedCoupon ? appliedCoupon.code : (t.discountLabel || "");
  $("sumDiscount").textContent = money(t.discount);
  $("sumTotal").textContent = money(t.total);
  renderCoupon(t);
  renderStreak(t);
  $("freeNote").textContent = t.note;
}

/* ---------- فتح وقفل السلة ---------- */
function openDrawer() {
  renderSlots();   // نحدّث المواعيد والسلسلة على حسب الوقت الحالي
  renderCart();
  $("drawer").classList.add("open");
  $("drawer").setAttribute("aria-hidden", "false");
  $("overlay").hidden = false;
  document.body.style.overflow = "hidden";
}
function closeDrawer() {
  $("drawer").classList.remove("open");
  $("drawer").setAttribute("aria-hidden", "true");
  $("overlay").hidden = true;
  document.body.style.overflow = "";
}

/* ---------- نافذة تفاصيل المنتج ---------- */
let modalProduct = null;
let modalQty = 1;
let modalImg = 0;
let modalOptImg = "";   // صورة الحجم المختار (لو الحجم ليه صورة مخصوصة)
let modalSize = "";
let modalFlavour = "";

// شرائح اختيار المقاس (بتظهر بس لو المنتج عنده sizes)
function renderSizes() {
  const p = modalProduct;
  const opts = sizeOptions(p);
  $("pmSizesWrap").hidden = !opts.length;
  $("pmSizeError").hidden = true;
  $("pmSizeError").textContent = "اختار " + pickWord(p) + " الأول";
  const title = $("pmSizesTitle");
  if (title) title.textContent = opts.length ? "اختار " + pickWord(p) : sizeWord(p);
  // بنعرض السعر جنب الحجم لو الحجم ليه سعره (البقالة). الملابس سعرها واحد على المنتج.
  const withPrice = opts.length > 0 && !!(p && Array.isArray(p.sizes) && p.sizes.length && typeof p.sizes[0] === "object") || opts.some((o, i) => i > 0 && o.price !== opts[0].price);
  $("pmSizes").innerHTML = opts
    .map((o) => {
      const cls = "size-chip" + (o.label === modalSize ? " active" : "") + (o.inStock ? "" : " out");
      const price = withPrice ? `<small>${money(o.price)}</small>` : "";
      return `<button type="button" class="${cls}" data-pick-size="${esc(o.label)}" ${o.inStock ? "" : "disabled"}>${esc(o.label)}${price}</button>`;
    })
    .join("");
}

// شرائح النكهة: أسماء بس من غير سعر (السعر على الحجم)
function renderFlavours() {
  const p = modalProduct;
  const opts = flavourOptions(p);
  const wrap = $("pmFlavoursWrap");
  if (!wrap) return;
  wrap.hidden = !opts.length;
  const t = $("pmFlavoursTitle");
  if (t) t.textContent = opts.length ? "اختار " + flavourWord(p) : "";
  $("pmFlavours").innerHTML = opts
    .map((f) => `<button type="button" class="size-chip${f === modalFlavour ? " active" : ""}" data-pick-flavour="${esc(f)}">${esc(f)}</button>`)
    .join("");
}

// سعر الحجم المختار بيتعرض في النافذة، وصورته لو ليها صورة
function renderModalPrice() {
  const p = modalProduct;
  if (!p) return;
  const opts = sizeOptions(p);
  if (!opts.length) {
    $("pmPrice").textContent = money(p.price);
    $("pmOldPrice").textContent = p.oldPrice ? money(p.oldPrice) : "";
    return;
  }
  if (!modalSize) {
    $("pmPrice").textContent = opts.length > 1 ? `من ${money(priceFrom(p))}` : money(opts[0].price);
    $("pmOldPrice").textContent = "";
    return;
  }
  $("pmPrice").textContent = money(sizePrice(p, modalSize));
  const oldP = sizeOldPrice(p, modalSize);
  $("pmOldPrice").textContent = oldP && oldP > sizePrice(p, modalSize) ? money(oldP) : "";
}

function pickFlavour(f) {
  modalFlavour = f;
  renderFlavours();
  const e = $("pmFlavourError");
  if (e) e.hidden = true;
  // منتج كل لون فيه صورة مخصوصة (ساعات Arvex): الصورة الكبيرة بتتغير مع اللون
  const ci = modalProduct && modalProduct.colourImages;
  if (ci) {
    modalOptImg = ci[f] ? String(ci[f]) : "";
    modalImg = 0;
    renderGallery();
  }
}

function pickSize(s) {
  modalSize = s;
  // الحجم اللي بيتختار في النافذة بيتحفظ على الكارت، فالسعر بيفضل ظاهر بعد ما يقفلها
  if (needsSizePick(modalProduct)) {
    cardSizes[String(modalProduct.id)] = s;
    saveCardSizes();
    refreshCard(modalProduct.id);
  }
  renderSizes();
  renderFlavours();
  renderModalPrice();
  // لو الحجم المختار ليه صورة مخصوصة، الصورة الكبيرة في النافذة بتبقى هي.
  // ولو الحجم من غير صورة، الصورة بترجع لصورة المنتج زي الأصل.
  const o = sizeOf(modalProduct, s);
  modalOptImg = o && o.image ? String(o.image) : "";
  modalImg = 0;
  renderGallery();
}

// صور المعرض: images لو موجودة، وإلا image، وإلا يظهر الإيموجي
function productGallery(p) {
  if (p.images && p.images.length) return p.images;
  return p.image ? [p.image] : [];
}

function renderGallery() {
  const p = modalProduct;
  // صورة الحجم المختار بتحل مكان صورة المنتج في النافذة بس (كارت الشبكة بيفضل بصورة المنتج)
  const imgs = modalOptImg ? [modalOptImg] : productGallery(p);

  $("pmMain").classList.toggle("has-photo", imgs.length > 0);
  $("pmMain").innerHTML = imgs.length ? `<img src="${esc(imgs[modalImg])}" alt="" data-icon="${catIconOf(p)}">` : ico(catIconOf(p));

  if (imgs.length > 1) {
    $("pmMain").insertAdjacentHTML(
      "beforeend",
      `<button type="button" class="nav-btn nav-prev" data-nav="-1" aria-label="الصورة السابقة">›</button>
       <button type="button" class="nav-btn nav-next" data-nav="1" aria-label="الصورة التالية">‹</button>`
    );
  }

  $("pmThumbs").innerHTML =
    imgs.length > 1
      ? imgs
          .map(
            (src, i) =>
              `<button type="button" class="thumb ${i === modalImg ? "active" : ""}" data-thumb="${i}" aria-label="صورة ${i + 1}"><img src="${src}" alt=""></button>`
          )
          .join("")
      : "";
}

function openProduct(id) {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p || catHidden(p.category)) return;   // منتج قسم متخفي مش بيتفتح من أي مكان
  modalProduct = p;
  modalQty = 1;
  modalImg = 0;
  modalOptImg = "";
  modalSize = cardSize(p.id);   // لو العميل اختار حجم على الكارت، النافذة بتبدأ بيه
  modalFlavour = "";

  const cat = CATEGORIES.find((c) => c.id === p.category);
  const catText = cat ? cat.name : "";
  $("pmCat").textContent = p.vendor ? `${catText} · من ${p.vendor}` : catText;
  $("pmName").textContent = p.name;
  renderModalPrice();

  const stock = $("pmStock");
  stock.textContent = p.inStock ? "متوفر" : "غير متوفر حالياً";
  stock.className = "pm-stock " + (p.inStock ? "ok" : "out");

  renderSizes();
  renderFlavours();
  // منتج بألوان ليها صور: النافذة بتفتح على أول لون عشان الصورة تبقى صح من الأول
  if (p.colourImages) {
    const firstColour = flavourOptions(p)[0] || "";
    modalFlavour = firstColour;
    modalOptImg = firstColour && p.colourImages[firstColour] ? String(p.colourImages[firstColour]) : "";
    renderFlavours();
  }

  $("pmDetails").textContent = p.details || p.desc;
  $("pmPolicies").innerHTML = policyHTML(p);   // سياسات الشحن والدفع عند الاستلام
  // مسامحين مع أخطاء الكتابة في products.js: أي مواصفة مش [اسم, قيمة] بتتجاهل بدل ما الموقع يقع
  const features = Array.isArray(p.features) ? p.features.filter(Boolean) : [];
  const specs = Array.isArray(p.specs) ? p.specs.filter((x) => Array.isArray(x) && x.length >= 2) : [];
  $("pmFeatures").innerHTML = features.map((f) => `<li>${esc(f)}</li>`).join("");
  $("pmSpecs").innerHTML = specs.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("");
  $("pmSpecs").hidden = !specs.length;

  const sn = $("pmSizeNote");
  if (sn) { sn.hidden = !p.sizeNote; sn.innerHTML = sizeNoteHTML(p); }
  $("pmQty").textContent = modalQty;
  $("pmAdd").disabled = !p.inStock;
  $("pmAdd").textContent = p.inStock ? (p.reserve ? "احجز" : "أضف للسلة") : "غير متوفر حالياً";

  renderGallery();
  updateSavedUI();
  $("productModal").hidden = false;
  $("productModal").querySelector(".modal-box").scrollTop = 0;
  document.body.style.overflow = "hidden";
}

function closeProduct() {
  $("productModal").hidden = true;
  modalProduct = null;
  document.body.style.overflow = "";
}

function changeModalQty(delta) {
  modalQty = Math.min(99, Math.max(1, modalQty + delta));
  $("pmQty").textContent = modalQty;
}

function shiftModalImage(step) {
  const n = productGallery(modalProduct).length;
  if (n < 2) return;
  modalOptImg = "";
  modalImg = (modalImg + step + n) % n;
  renderGallery();
}

function addFromModal() {
  if (!modalProduct || !modalProduct.inStock) return;

  // لو المنتج ليه مقاسات لازم العميل يختار واحد
  if (hasSizes(modalProduct) && !modalSize) {
    $("pmSizeError").hidden = false;
    $("pmSizesWrap").scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  const picked = sizeOf(modalProduct, modalSize);
  if (picked && picked.inStock === false) {
    $("pmSizeError").textContent = "الحجم ده مش متوفر دلوقتي، اختار حجم تاني";
    $("pmSizeError").hidden = false;
    return;
  }
  // ولو المنتج ليه نكهات، لازم يختار نكهة كمان
  if (hasFlavours(modalProduct) && !modalFlavour) {
    const e = $("pmFlavourError");
    if (e) { e.hidden = false; e.textContent = "اختار " + flavourWord(modalProduct) + " الأول"; }
    const w = $("pmFlavoursWrap");
    if (w) w.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const id = modalProduct.id;
  const qty = modalQty;
  const size = modalSize;
  const flavour = modalFlavour;
  closeProduct();        // نقفل النافذة الأول عشان السلة تفتح بعدها
  addToCart(id, qty, size, true, flavour);   // addToCart نفسها بتفتح نافذة الربط لو فيه ربط
}

/* ---------- الدفع ---------- */
function selectedPay() {
  return document.querySelector('input[name="pay"]:checked').value;
}

function renderPayInfo() {
  const box = $("payInfo");
  const pay = selectedPay();
  if (pay === "cash") {
    box.hidden = true;
    return;
  }
  const info = pay === "wallet" ? STORE.wallet : STORE.instapay;
  const value = pay === "wallet" ? info.number : info.handle;
  box.hidden = false;
  box.innerHTML = `حوّل الإجمالي على: <b>${value}</b><br>وهنتواصل معاك لتأكيد التحويل قبل التوصيل.`;
}

const PAY_LABELS = {
  cash: "كاش عند الاستلام",
  wallet: "محفظة إلكترونية",
  instapay: "InstaPay"
};

/* ---------- إرسال الطلب ---------- */
function validate() {
  renderSlots();   // لو الميعاد المختار فات مع الوقت بيتصفّر
  const fields = ["custName", "custPhone", "custWhatsapp", "custArea", "custAddress", "custSlot"];
  fields.forEach((id) => $(id).classList.remove("invalid"));

  const errors = [];
  const name = $("custName").value.trim();
  const phone = $("custPhone").value.trim().replace(/[\s-]/g, "");
  const whatsapp = $("custWhatsapp").value.trim().replace(/[\s-]/g, "");
  const area = $("custArea").value;
  const address = $("custAddress").value.trim();

  if (name.length < 2) { errors.push("اكتب اسمك"); $("custName").classList.add("invalid"); }
  // أرقام مصرية: 01 + 9 أرقام (بنقبل الأرقام العربي كمان)
  const normalized = phone.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  if (!/^01[0125]\d{8}$/.test(normalized)) { errors.push("رقم التليفون مش صحيح"); $("custPhone").classList.add("invalid"); }
  const normalizedWhatsapp = whatsapp.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  if (!/^01[0125]\d{8}$/.test(normalizedWhatsapp)) { errors.push("رقم واتساب مش صحيح"); $("custWhatsapp").classList.add("invalid"); }
  if (!area) { errors.push("اختار المنطقة"); $("custArea").classList.add("invalid"); }
  const gov = chosenGov();
  if (isGovArea() && !gov) { errors.push("اختار المحافظة"); $("custGov").classList.add("invalid"); }
  else $("custGov").classList.remove("invalid");
  if (isSlotArea(area) && !deliverySlot) { errors.push("اختار ميعاد التوصيل"); $("custSlot").classList.add("invalid"); }
  if (address.length < 6) { errors.push("اكتب العنوان بالتفصيل"); $("custAddress").classList.add("invalid"); }

  // محافظة تانية: المنطقة بتتسجل بالمحافظة، والعنوان بيتكتب فيه "المركز: هنتفق عليه"
  const finalArea = isGovArea() ? (gov ? "محافظة أخرى — " + gov : area) : area;
  const finalAddress = isGovArea() ? (address + " · المركز: هنتفق عليه") : address;
  return { errors, data: { name, phone: normalized, whatsapp: normalizedWhatsapp, area: finalArea, address: finalAddress, notes: $("custNotes").value.trim() } };
}

function buildMessage(d) {
  const t = getTotals();
  const lines = cart.map((i) => {
    const p = PRODUCTS.find((x) => x.id === i.id);
    const size = (i.size ? ` (${sizeWord(p)}: ${i.size})` : "") + (i.flavour ? ` (${flavourWord(p)}: ${i.flavour})` : "");
    const vendor = p.vendor ? ` — المورّد: ${p.vendor}` : "";
    return `• ${p.name}${size} × ${i.qty} = ${money(sizePrice(p, i.size) * i.qty)}${vendor}`;
  });

  return [
    `طلب جديد من الموقع 🛒`,
    ``,
    `*المنتجات:*`,
    ...lines,
    ``,
    `المجموع: ${money(t.subtotal)}`,
    t.discount > 0 ? `الخصم (كود ${appliedCoupon.code}): ${money(t.discount)}` : null,
    `التوصيل: ${t.free ? "مجاني" : money(t.delivery)}`,
    Number(t.donation) > 0 ? `دعم الطلبة: ${money(t.donation)}` : null,
    t.slotText ? `ميعاد التوصيل: ${t.slotText}` : null,
    t.streak.ok
      ? `🔥 سلسلة الطلبات: يوم ${t.streak.day} من ${STREAK_CFG.fees.length} (${
          t.streak.rec ? "آخر طلب: " + (t.streak.gap === 0 ? "النهاردة" : fmtDate(t.streak.rec.lastDate)) : "أول طلب"
        })`
      : null,
    `*الإجمالي: ${money(t.total)}*`,
    ``,
    `*بيانات العميل:*`,
    `الاسم: ${d.name}`,
    `التليفون: ${d.phone}`,
    `واتساب: ${d.whatsapp}`,
    `المنطقة: ${d.area}`,
    `العنوان: ${d.address}`,
    d.notes ? `ملاحظات: ${d.notes}` : null,
    ``,
    `طريقة الدفع: ${PAY_LABELS[selectedPay()]}`,
    selectedPay() !== "cash" ? `(هبعت صورة التحويل)` : null
  ]
    .filter((l) => l !== null)
    .join("\n");
}

/* ---------- شاشة الفتافيت قبل تأكيد الطلب ---------- */
let fataOffered = false;      // بتظهر مرة واحدة بس لكل طلب
let pendingData = null;
const fataItems = () => PRODUCTS.filter((p) => p.category === "fatafeet" && p.inStock && !catHidden("fatafeet"));

function fataMessage(t) {
  const left50 = STREAK_CFG ? STREAK_CFG.minOrder - t.subtotal : 0;
  if (left50 > 0)
    return `إجمالي المنتجات ${money(t.subtotal)}. ضيف ${money(left50)} فتافيت وطلبك يوصل الحد الأدنى (${money(STREAK_CFG.minOrder)}) ويتحسب في سلسلة الطلبات`;
  return "ضيف حاجة حلوة مع طلبك بنقرة واحدة.";
}

// ناقص كام على إجمالي المنتجات عشان نوصل للحد الأدنى (0 = الطلب تمام)
function fataMin() {
  // STREAK_CFG بتيجي من إعدادات الموقع وبتكون null لو مفيش تعديل — وقتها بناخد الحد الأدنى من STREAK
  const cfg = (typeof STREAK_CFG !== "undefined" && STREAK_CFG) ? Number(STREAK_CFG.minOrder) || 0 : 0;
  if (cfg > 0) return cfg;
  return (typeof STREAK !== "undefined" && STREAK) ? Number(STREAK.minOrder) || 0 : 0;
}
function fataShort() {
  const min = fataMin();
  const t = getTotals();
  if (!(min > 0) || t.subtotal >= min) return 0;
  return Math.round((min - t.subtotal) * 100) / 100;
}
// أرخص منتج سعره بيكمّل الناقص (من غير منتجات ليها أحجام، عشان يتضاف بنقرة)
function fataSuggest(short) {
  if (!(short > 0)) return [];
  const pool = PRODUCTS.filter((p) => p && p.inStock && !catHidden(p.category) && !hasSizes(p) && Number(p.price) > 0);
  const fit = pool.filter((p) => Number(p.price) >= short).sort((a, b) => Number(a.price) - Number(b.price));
  if (fit.length) return [fit[0]];
  const big = pool.slice().sort((a, b) => Number(b.price) - Number(a.price));
  return big.length ? [big[0]] : [];
}
function renderFata() {
  const short = fataShort();
  $("fataMsg").textContent = short > 0
    ? `إجمالي المنتجات ${money(getTotals().subtotal)}. ناقصك ${money(short)} عشان الطلب يتقبل (الحد الأدنى ${money(fataMin())}). ولو حابب، اختار حاجة من الفتافيت كمان عشان تريّح الطيار في الفكة.`
    : "لو حابب تريّح الطيار في الفكة، اختار حاجة من دول - اللبان والمناديل كمان بتخلي الإجمالي جنيه كامل.";
  const base = fataItems();
  const items = base.concat(fataSuggest(short).filter((x) => !base.some((y) => y.id === x.id)));
  const goBtn = $("fataGo"), skipBtn = $("fataSkip");
  if (goBtn) { goBtn.disabled = short > 0; goBtn.textContent = short > 0 ? `ناقصك ${money(short)}` : "كمّل الطلب"; }
  if (skipBtn) { skipBtn.hidden = false; skipBtn.textContent = "لأ شكراً، رجعني للسلة"; }
  $("fataList").innerHTML = items
    .map((p) => {
      const it = cart.find((i) => i.id === p.id);
      return `<div class="fata-row">
        <span class="fata-emoji">${p.image ? `<img src="${thumbPath(p.image)}" alt="">` : ico("candy")}</span>
        <div class="fata-name"><b>${p.name}</b><small>${money(p.price)}</small></div>
        ${it
          ? `<div class="qty"><button data-fdec="${p.id}" aria-label="تقليل">−</button><span>${it.qty}</span><button data-finc="${p.id}" aria-label="زيادة">+</button></div>`
          : `<button class="fata-add" data-finc="${p.id}">+ أضف</button>`}
      </div>`;
    })
    .join("");
}

function openFata() {
  renderFata();
  $("fataModal").hidden = false;
  document.body.classList.add("no-scroll");
}
function closeFata() {
  $("fataModal").hidden = true;
  document.body.classList.remove("no-scroll");
}

function submitOrder(e) {
  e.preventDefault();
  const err = $("formError");
  const { errors, data } = validate();

  if (errors.length) {
    err.textContent = errors.join(" • ");
    err.hidden = false;
    return;
  }
  err.hidden = true;

  // الحد الأدنى إجباري: مفيش طلب تحت 50 على إجمالي المنتجات
  if (fataShort() > 0) {
    pendingData = data;
    openFata();
    return;
  }

  // قبل التأكيد: نعرض شاشة الفتافيت مرة واحدة
  if (!fataOffered && fataItems().length) {
    fataOffered = true;
    pendingData = data;
    openFata();
    return;
  }
  finalizeOrder(data);
}

function finalizeOrder(data) {

  const t = getTotals();   // نحسبها قبل ما نفضّي السلة
  // (واتساب الطلب اتشال: الطلب بيتسجل في النظام بس، والنسخة الفعلية في checkout.js)

  // حفظ الطلب في قاعدة بيانات Firebase (بيشتغل بس لو العميل مسجل دخول)
  // التفاصيل في firebase-app.js — ولو حصلت أي مشكلة، الطلب واصل واتساب أصلاً
  if (window.KOLLO && KOLLO.enabled && KOLLO.user) {
    KOLLO.saveOrder({
      name: data.name, phone: data.phone, whatsapp: data.whatsapp, area: data.area,
      address: data.address, notes: data.notes || "",
      items: cart.map((i) => {
        const p = PRODUCTS.find((x) => x.id === i.id);
        return { id: i.id, name: p.name, size: i.size || "", flavour: i.flavour || "", qty: i.qty, price: sizePrice(p, i.size), cost: Number(p.cost) > 0 ? Math.round(Number(p.cost)) : 0, partner: p.partnerId || "", section: p.sectionId || "", vendor: p.vendor || "" };
      }),
      subtotal: t.subtotal, discount: t.discount,
      coupon: appliedCoupon && !t.giftId ? appliedCoupon.code : "",
      delivery: t.delivery, deliveryFree: t.free, total: t.total,
      giftId: t.giftId || "", refFrom: !!(window.KOLLO_REF && KOLLO_REF.claim && KOLLO_REF.claim.uid),
      marketerCode: window.KOLLO_MARKETER ? KOLLO_MARKETER.code : "",
      marketerId: window.KOLLO_MARKETER ? KOLLO_MARKETER.code : "",
      slotText: t.slotText || "", payLabel: PAY_LABELS[selectedPay()]
    });
  }

  // الطلب اتبعت: نسجّل يوم السلسلة (لو الطلب وصل للحد الأدنى)
  if (t.streak.ok) saveStreak(t.streak.day);

  // بعد الإرسال نفضّي السلة وكود الخصم
  fataOffered = false;
  pendingData = null;
  cart = [];
  saveCart();
  appliedCoupon = null;
  saveCoupon();
  $("couponInput").value = "";
  showCouponMsg("");
  renderCart();
  $("orderForm").reset();
  deliverySlot = "";
  renderSlots();
  renderPayInfo();
  closeDrawer();
}

/* ---------- شرح الستريك ---------- */
const addDays = (key, n) => {
  const d = new Date(key + "T00:00:00");
  d.setDate(d.getDate() + n);
  return dateKey(d);
};

function openStreak() {
  if (!STREAK_CFG) return;
  const fees = STREAK_CFG.fees, max = fees.length;
  const st = streakStatus();
  const feeText = (f) => (f === 0 ? "مجاني" : `${f} ج`);
  const skip = STREAK_CFG.maxGapDays - 1;

  // وضع العميل الحالي
  let you;
  if (!st.rec) you = `لسه ماطلبتش. ابدأ النهاردة، أول يوم توصيله ${feeText(fees[0])}.`;
  else if (st.broken) you = "سلسلتك القديمة اتقطعت. لو طلبت النهاردة هتبدأ من اليوم الأول.";
  else {
    const left = max - st.day;
    const deadline = fmtDate(addDays(st.rec.lastDate, STREAK_CFG.maxGapDays));
    you = st.gap === 0
      ? `إنت في اليوم ${st.day} من ${max} (توصيل ${feeText(streakFee(st.day))}). `
      : `لو طلبت النهاردة هتبقى في اليوم ${st.day} من ${max} (توصيل ${feeText(streakFee(st.day))}). `;
    you += left > 0 ? `فاضل ${left} ${left === 1 ? "يوم" : "أيام"} على التوصيل المجاني. ` : "توصيلك مجاني. ";
    you += `آخر ميعاد لطلبك الجاي عشان السلسلة متتقطعش: ${deadline}.`;
  }

  const rows = fees
    .map((f, i) => {
      const n = i + 1;
      const cur = st.rec && !st.broken ? n === st.day : n === 1;
      return `<div class="st-day ${cur ? "now" : ""} ${f === 0 ? "free" : ""}"><span>يوم ${n}</span><b>${feeText(f)}</b></div>`;
    })
    .join("");

  $("streakInfo").innerHTML = `
    <h2 id="stTitle">${ico("bolt")} ستريك كلو بحسابو</h2>
    <p class="st-lead">اطلب كل يوم وتوصيلك بيرخص يوم ورا يوم لحد ما يبقى <b>مجاني</b>.</p>
    <div class="st-days">${rows}</div>
    <p class="st-you">${you}</p>
    <h3>القواعد</h3>
    <ul class="st-rules">
      <li>${ico("check")} الحد الأدنى للطلب <b>${money(STREAK_CFG.minOrder)}</b> (قبل الخصم) عشان اليوم يتحسب في السلسلة.</li>
      <li>${ico("check")} ${skip > 0 ? `مسموح تفوّت <b>${skip === 1 ? "يوم واحد" : skip + " أيام"}</b> من غير ما السلسلة تتقطع.` : "لازم تطلب كل يوم عشان السلسلة تكمل."}</li>
      <li>${ico("check")} لو فوّت أكتر من كده، السلسلة بترجع من اليوم الأول.</li>
      <li>${ico("check")} من اليوم ${max} التوصيل <b>مجاني</b> طول ما بتكمّل.</li>
      <li>${ico("check")} أكتر من طلب في نفس اليوم بيتحسبوا يوم واحد.</li>
      <li>${ico("check")} السلسلة محفوظة على جهازك ومتصفحك، ولو مسحت بيانات المتصفح هتبدأ من الأول.</li>
    </ul>
    <button type="button" class="btn-whats" id="streakOk">تمام، يلا نطلب</button>`;
  $("streakModal").hidden = false;
}
function closeStreak() { $("streakModal").hidden = true; }

/* ---------- الأحداث ---------- */
document.addEventListener("click", (e) => {
  const sv = e.target.closest("[data-save], #pmSave");
  if (sv) { toggleSaved(sv.id === "pmSave" ? modalProduct && modalProduct.id : sv.dataset.save); return; }
  // فتح نافذة تفاصيل المنتج (من الصورة أو الاسم أو زرار "عرض التفاصيل")
  const opener = e.target.closest("[data-open]");
  if (opener) {
    openProduct(Number(opener.dataset.open));
    return;
  }

  const ban = e.target.closest("[data-go]");
  if (ban) { goBanner(Number(ban.dataset.go)); return; }

  const t = e.target.closest("button");
  if (!t) return;
  if (t.dataset.info === "streak") { openStreak(); return; }
  if (t.id === "streakOk") { closeStreak(); return; }

  if (t.dataset.nav) shiftModalImage(Number(t.dataset.nav));
  else if (t.dataset.thumb) {
    modalOptImg = "";
    modalImg = Number(t.dataset.thumb);
    renderGallery();
  } else if (t.dataset.view) {
    openList({ type: t.dataset.view });
  } else if (t.dataset.copy) {
    useCode(t);
  } else if (t.id === "scrollHint") {
    $("homeContent").scrollIntoView({ behavior: "smooth" });
  } else if (t.dataset.cat) {
    openList({ type: "cat", id: t.dataset.cat });
  } else if (t.dataset.brand) {
    openList({ type: "brand", name: t.dataset.brand });
  } else if (t.id === "backHome") {
    navBack();
  } else if (t.dataset.dot) {
    stopBanners(); showBanner(Number(t.dataset.dot)); startBanners();
  } else if (t.dataset.add) {
    const id = Number(t.dataset.add);
    const p = PRODUCTS.find((x) => x.id === id);
    const sz = t.dataset.size || "";
    // أحجام بسعرها: نفتح شرائح الأحجام على الكارت نفسه، وبعد ما يختار بنضيف الحجم بسعره
    if (p && needsSizePick(p) && !sz) toggleSizePicks(id);
    // مقاسات بسعر واحد (الملابس): النافذة عشان يختار المقاس
    else if (p && hasSizes(p) && !sz) openProduct(id);
    // منتج بألوان ليها صور: النافذة عشان يختار اللون الأول
    else if (p && p.colourImages) openProduct(id);
    else addToCart(id, 1, sz);
  } else if (t.dataset.sizes) {
    toggleSizePicks(Number(t.dataset.sizes));
  } else if (t.dataset.csize) {
    setCardSize(Number(t.dataset.prod), t.dataset.csize);
  } else if (t.dataset.pickSize) pickSize(t.dataset.pickSize);
  else if (t.dataset.pickFlavour) pickFlavour(t.dataset.pickFlavour);
  else if (t.dataset.inc) changeQty(Number(t.dataset.inc), t.dataset.size || "", t.dataset.flavour || "", 1);
  else if (t.dataset.dec) changeQty(Number(t.dataset.dec), t.dataset.size || "", t.dataset.flavour || "", -1);
  else if (t.dataset.remove) removeItem(Number(t.dataset.remove), t.dataset.size || "", t.dataset.flavour || "");
});

$("openCart").addEventListener("click", openDrawer);
$("openSearch").addEventListener("click", () => ($("searchPop").hidden ? openSearch() : closeSearch()));
$("closeSearch").addEventListener("click", closeSearch);
$("closeCart").addEventListener("click", closeDrawer);
$("overlay").addEventListener("click", closeDrawer);
$("closeProduct").addEventListener("click", closeProduct);
$("productModal").addEventListener("click", (e) => { if (e.target === $("productModal")) closeProduct(); });
$("pmInc").addEventListener("click", () => changeModalQty(1));
$("pmDec").addEventListener("click", () => changeModalQty(-1));
$("pmAdd").addEventListener("click", addFromModal);
$("applyCoupon").addEventListener("click", toggleCoupon);
$("couponInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); toggleCoupon(); }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!$("streakModal").hidden) closeStreak();
    else if (modalProduct) closeProduct();
    else closeDrawer();
  } else if (modalProduct && e.key === "ArrowLeft") shiftModalImage(1);   // RTL: الشمال = التالي
  else if (modalProduct && e.key === "ArrowRight") shiftModalImage(-1);
});

renderDeliveryPromise();
setInterval(() => renderDeliveryPromise(), 30000);

// اقتراحات البحث: من أول حرفين، بالحروف المطبّعة (جبنه = جبنة) واسم البراند داخل البحث
function renderSuggestions(q) {
  const box = $("suggBox");
  if (!box) return;
  const t = normAr(q);
  if (t.length < 2) { box.hidden = true; box.textContent = ""; return; }
  const hits = PRODUCTS.filter((p) => !catHidden(p.category) && normAr(`${p.name} ${p.brand || ""}`).indexOf(t) >= 0).slice(0, 6);
  box.textContent = "";
  if (!hits.length) { box.hidden = true; return; }
  hits.forEach((p) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sugg-item";
    b.innerHTML = `<span class="sugg-n">${esc(p.name)}</span><span class="sugg-p">${p.inStock ? money(priceFrom(p)) : "غير متوفر"}</span>`;
    b.addEventListener("click", () => { closeSearch(); openProduct(p.id); });
    box.appendChild(b);
  });
  box.hidden = false;
}

$("searchInput").addEventListener("input", (e) => {
  searchTerm = e.target.value;
  renderProducts();   // لو الخانة فضيت بيرجع للرئيسية تلقائياً
  renderSuggestions(e.target.value);
});

// «اطلب تاني»: بيرجّع نفس المنتج بنفس المقاس للسلة
document.addEventListener("click", (e) => {
  const t = e.target;
  if (!t || !t.closest) return;
  const ab = t.closest("[data-again]");
  if (ab) { e.preventDefault(); addToCart(Number(ab.dataset.again), 1, ab.dataset.asize || "", true); }
});

// الترتيب و«شوف المزيد» (مستمع واحد على الصفحة كلها)
document.addEventListener("click", (e) => {
  const t = e.target;
  if (!t || !t.closest) return;
  const sb = t.closest("#lsortBtns [data-sort]");
  if (sb) { listSort = sb.dataset.sort; listLimit = PAGE_SIZE; renderProducts(); return; }
  if (t.closest("#moreBtn")) { listLimit += PAGE_SIZE; renderProducts(); }
});

// بحث جوه البقالة: بيفلتر منتجات القسم بس، ومش بيلمس بحث المتجر
$("gsearchInput").addEventListener("input", (e) => {
  gsearch = e.target.value;
  renderProducts();
});
$("gsearchClear").addEventListener("click", () => {
  gsearch = "";
  $("gsearchInput").value = "";
  renderProducts();
  $("gsearchInput").focus();
});

document.querySelectorAll('input[name="pay"]').forEach((r) => r.addEventListener("change", renderPayInfo));
$("orderForm").addEventListener("submit", submitOrder);
$("streakClose").addEventListener("click", closeStreak);
$("streakModal").addEventListener("click", (e) => { if (e.target === $("streakModal")) closeStreak(); });
$("fataClose").addEventListener("click", closeFata);   // X = رجوع للسلة من غير إرسال
$("fataModal").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b && b.dataset.finc) { addToCart(Number(b.dataset.finc), 1, "", false); renderFata(); }
  else if (b && b.dataset.fdec) { changeQty(Number(b.dataset.fdec), "", -1); renderFata(); }
  else if (e.target === $("fataModal")) closeFata();
});
// "كمّل الطلب": بنعيد التحقق لأن السلة والإجمالي اتغيروا ممكن
const fataContinue = () => {
  if (fataShort() > 0) { renderFata(); return; }   // لسه ناقص: مفيش إرسال
  closeFata();
  const { errors, data } = validate();
  if (errors.length) { $("formError").textContent = errors.join(" • "); $("formError").hidden = false; return; }
  finalizeOrder(data);
};
$("fataGo").addEventListener("click", fataContinue);
$("fataSkip").addEventListener("click", fataContinue);
$("custArea").addEventListener("change", () => { syncGov(); renderSlots(); renderCart(); });

// الدعم الاختياري: دوسة على 5 أو 10 أو 15 بتضيفها، ودوسة تانية على نفس الرقم بتشيلها (يرجع صفر)
if ($("supportChips")) {
  $("supportChips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-support]");
    if (!b) return;
    const amt = Number(b.dataset.support) || 0;
    supportAmount = supportAmount === amt ? 0 : amt;
    renderSupport();
    renderCart();
  });
}

// زرار «حدد مكاني»: بيطلب إذن المكان ويحسب شريحة التوصيل
if ($("bandBtn")) $("bandBtn").addEventListener("click", askMyLocation);
if ($("custGov")) $("custGov").addEventListener("change", () => { renderCart(); });
$("custSlot").addEventListener("change", (e) => { deliverySlot = e.target.value; renderCart(); });
if ($("cartToastClose")) $("cartToastClose").addEventListener("click", hideCartToast);

// ربط المنتجات: "نعم" بتضيف المنتج المرتبط و"لا" بتقفل بس
if ($("upsellYes")) $("upsellYes").addEventListener("click", () => {
  const p = upsellLinked;
  if (!p) return closeUpsell();
  const opts = sizeOptions(p);
  const size = opts.length ? ((opts.find((o) => o.inStock !== false) || opts[0]).label || "") : "";
  const flavour = hasFlavours(p) ? p.flavours[0] : "";
  closeUpsell();
  upsellQuiet = true;                        // إضافة المنتج المرتبط مش بتفتح نافذة ربط تانية
  addToCart(p.id, 1, size, true, flavour);   // open=true → نفس رسالة "تمت الإضافة للسلة"
  upsellQuiet = false;
});
if ($("upsellNo")) $("upsellNo").addEventListener("click", closeUpsell);
if ($("upsellModal")) $("upsellModal").addEventListener("click", (e) => { if (e.target === $("upsellModal")) closeUpsell(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && $("upsellModal") && !$("upsellModal").hidden) closeUpsell(); });

/* ---------- تشغيل ---------- */
setupStore();
renderProducts();
renderCart();
renderPayInfo();
renderSlots();


/* ---------- شريط زينة في السلة والطلب: لوجوهات براندات البقالة بتتبدّل لوحدها (للزينة بس) ---------- */
(function () {
  let idx = 0;
  function items() {
    return (typeof BRANDS !== "undefined" ? BRANDS : []).filter((b) => b.logo);
  }
  function paint() {
    const box = document.getElementById("decoStrip");
    const ck = document.getElementById("checkout");
    if (!box || !ck || ck.hidden) return;
    const list = items();
    if (list.length < 2) { box.hidden = true; return; }
    box.hidden = false;
    const n = Math.min(5, list.length);
    const set = [];
    for (let i = 0; i < n; i++) set.push(list[(idx + i) % list.length]);
    box.innerHTML = set.map((b) => `<span class="ds-item${b.fill ? " fill" : ""}"><img src="${b.logo}" alt="" onerror="this.parentNode.remove()"></span>`).join("");
    box.classList.remove("swap");
  }
  function tick() {
    const box = document.getElementById("decoStrip");
    const ck = document.getElementById("checkout");
    if (!box || !ck || ck.hidden) return;
    if (document.hidden) return;
    if (!box.children.length) { paint(); return; }
    box.classList.add("swap");
    setTimeout(() => { idx = (idx + n()) % Math.max(1, items().length); paint(); }, 600);
  }
  function n() { return Math.min(5, items().length); }
  setInterval(tick, 3500);
  document.addEventListener("click", () => setTimeout(paint, 80));
  window.addEventListener("load", () => setTimeout(paint, 400));
})();
