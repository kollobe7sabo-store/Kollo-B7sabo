// ============================================================
//  لوحة الطلبات: المنتجات والعروض — كلو بحسابو
//  من هنا (إنت أو أحمد) بتغيّروا السعر، تحددوا خصم، وتضيفوا منتج
//  لباند العروض أو الأكثر مبيعاً — لكل متجر لوحده (كلو / ملاذ).
//  وكمان تضيفوا بانرات الرئيسية وبانرات صفحة ملاذ.
//  التخزين في Firestore: catalog/{رقم المنتج} و siteBanners/{بانر}
//  ============================================================
(function () {
  "use strict";
  if (typeof firebaseConfig === "undefined" || !firebaseConfig.apiKey || firebaseConfig.apiKey === "PASTE_HERE") return;

  const $ = (id) => document.getElementById(id);
  const db = firebase.firestore();
  const storeOf = (p) => (p && p.store) || "kollo";
  const money = (n) => `${Number(n || 0).toLocaleString("en-US")} ج`;
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };

  const view = $("catalogView");
  if (!view) return;

  let isAdmin = false;
  let store = "kollo";
  let edits = {};      // "12" -> { price, offerPercent, inOffers, inBest }
  let banners = [];
  let dirty = {};
  let started = false;
  let term = "";
  let catFilter = "";
  // فلتر "أسعار مؤقتة": يوري المنتجات اللي سعرها لسه مبدئي (priceEst) عشان ترفعها مرة واحدة
  let phOnly = false;

  /* ---------- البيانات الافتراضية (زي ما هي في الكود) ---------- */
  function staticBest(storeId) {
    if (storeId === "malath") return Array.isArray(MALATH.best) ? MALATH.best.map(String) : [];
    return typeof BEST_SELLERS !== "undefined" ? BEST_SELLERS.map(String) : [];
  }
  function staticOfferPercent(storeId, pid) {
    const arr = storeId === "malath"
      ? (Array.isArray(MALATH.offers) ? MALATH.offers : [])
      : (typeof OFFER !== "undefined" && OFFER && Array.isArray(OFFER.items) ? OFFER.items : []);
    const hit = arr.find((x) => String(x.id) === String(pid));
    return hit ? Number(hit.percent) || 0 : 0;
  }
  function staticBanners(storeId) {
    if (storeId === "malath") return Array.isArray(MALATH.banners) ? MALATH.banners : [];
    return typeof BANNERS !== "undefined" ? BANNERS : [];
  }
  function productsOf(storeId) {
    return (typeof PRODUCTS !== "undefined" ? PRODUCTS : []).filter((p) => storeOf(p) === storeId);
  }
  /* تحويل الشكل القديم (variants) للشكل الجديد:
     أكتر من عنصر بسعر واحد = نكهات، أسعار مختلفة = أحجام، عنصر واحد = حجم واحد بسعره. */
  function splitLegacy(list) {
    const arr = (Array.isArray(list) ? list : []).filter((v) => v && v.label);
    if (!arr.length) return { sizes: [], flavours: [] };
    const prices = arr.map((v) => Math.max(0, Math.round(Number(v.price) || 0)));
    const samePrice = prices.every((x) => x === prices[0]);
    if (arr.length > 1 && samePrice) {
      return { sizes: [], flavours: arr.map((v) => ({ label: String(v.label).slice(0, 20) })) };
    }
    return {
      sizes: arr.map((v) => ({
        label: String(v.label).slice(0, 20),
        price: Math.max(0, Math.round(Number(v.price) || 0)),
        image: typeof v.image === "string" ? v.image : "",
        inStock: v.inStock !== false,
        est: v.est === true
      })),
      flavours: []
    };
  }
  const normSizeList = (list) => (Array.isArray(list) ? list : []).filter((v) => v && v.label).map((v) => ({
    label: String(v.label).slice(0, 20),
    price: Math.max(0, Math.round(Number(v.price) || 0)),
    oldPrice: Math.max(0, Math.round(Number(v.oldPrice) || 0)),
    image: typeof v.image === "string" ? v.image : "",
    inStock: v.inStock !== false,
    est: v.est === true
  }));
  const normFlavourList = (list) => (Array.isArray(list) ? list : [])
    .map((v) => String(v && v.label ? v.label : v || "").slice(0, 20))
    .filter(Boolean)
    .map((label) => ({ label: label }));
  /* ربط المنتج: بنقبل بس الشكل الصح {productId, text, enabled}، وأي حاجة تانية = مفيش ربط */
  function normUpsell(u) {
    if (!u || typeof u !== "object" || u.productId == null || String(u.productId) === "") return null;
    return {
      productId: String(u.productId),
      text: typeof u.text === "string" ? u.text.slice(0, 120) : "",
      enabled: u.enabled !== false
    };
  }

  function rowState(p) {
    const id = String(p.id);
    const e = edits[id] || {};
    const inBest = typeof e.inBest === "boolean" ? e.inBest : staticBest(store).includes(id);
    const seedPct = staticOfferPercent(store, id);
    const inOffers = typeof e.inOffers === "boolean" ? e.inOffers : seedPct > 0;
    return {
      price: Number(e.price) > 0 ? Number(e.price) : 0,
      cost: Number(e.cost) > 0 ? Number(e.cost) : 0,
      oldPrice: typeof e.oldPrice === "number" ? e.oldPrice : null,
      offerPercent: Number(e.offerPercent) > 0 ? Number(e.offerPercent) : seedPct || 10,
      inOffers: inOffers,
      inBest: inBest,
      hidden: typeof e.hidden === "boolean" ? e.hidden : (p.hidden === true || p.visible === false),
      details: typeof e.details === "string" ? e.details : "",
      detailsEn: typeof e.detailsEn === "string" ? e.detailsEn : "",
      name: typeof e.name === "string" ? e.name : (p.name || ""),
      brand: typeof e.brand === "string" ? e.brand : (p.brand || ""),
      sizes: typeof e.sizes === "string" ? e.sizes : "",
      priceEst: typeof e.priceEst === "boolean" ? e.priceEst : !!p.priceEst,
      gsec: typeof e.gsec === "string" ? e.gsec : (p.gsec || ""),
      sizeList: Array.isArray(e.sizeList) ? normSizeList(e.sizeList)
        : Array.isArray(p.sizeList) ? normSizeList(p.sizeList)
        // أحجام معرّفة في الكود بشكل { label, price }: بتظهر في اللوحة زي اللي متحفظة
        : Array.isArray(p.sizes) && p.sizes.length && p.sizes[0] && typeof p.sizes[0] === "object" ? normSizeList(p.sizes)
        : splitLegacy(Array.isArray(e.variants) ? e.variants : p.variants).sizes,
      flavours: Array.isArray(e.flavours) ? normFlavourList(e.flavours)
        : Array.isArray(p.flavours) ? normFlavourList(p.flavours)
        : splitLegacy(Array.isArray(e.variants) ? e.variants : p.variants).flavours,
      upsell: normUpsell(e.upsell !== undefined ? e.upsell : p.upsell)
    };
  }

  /* ---------- منتجات مضافة من اللوحة (catalog/{رقم} فيها custom: true) ---------- */
  function customFromDoc(id, v) {
    const cl = (s, n) => String(s == null ? "" : s).replace(/[<>"`\\]/g, "").replace(/'/g, "\u2019").trim().slice(0, n);
    const okImg = (u) => typeof u === "string" && u.length < 400000 && (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(u) || /^images\/[A-Za-z0-9_.\-]+$/.test(u));
    const num = Number(id);
    const price = Math.round(Number(v.price) || 0);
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


  /* ---------- إضافة منتج جديد (من غير تعديل كود) ---------- */
  // الصور بتتصغّر في المتصفح (حد أقصى 800px) وبتتخزن جوه المنتج نفسه في Firestore، فمفيش Storage ولا كارت.
  function shrinkImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const sc = Math.min(1, 800 / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.width * sc));
          c.height = Math.max(1, Math.round(img.height * sc));
          const ctx = c.getContext("2d");
          ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          let q = 0.82, out;
          do { out = c.toDataURL("image/jpeg", q); q -= 0.1; } while (out.length > 130000 && q > 0.3);
          URL.revokeObjectURL(url);
          resolve(out);
        } catch (e) { reject(e); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("img")); };
      img.src = url;
    });
  }

  function renderNewProduct() {
    let old = $("catNewProd");
    if (old) old.remove();
    if (store !== "kollo") return;
    const box = el("details", "cat-note");
    box.id = "catNewProd";
    box.appendChild(el("summary", "", "+ إضافة منتج جديد"));
    box.appendChild(el("p", "cat-hint", "املا البيانات وارفع الصور واضغط إضافة. المنتج بيظهر في الموقع بعد ثواني، ومن غير ما ترفع حاجة على GitHub."));
    const f = {};
    const row = (label, node) => { if (node.type !== "file") node.style.width = "min(460px, 100%)"; const l = el("label", "cat-dl"); l.appendChild(el("span", "", label)); l.appendChild(node); box.appendChild(l); return node; };
    const inp = (type, ph, max) => { const i = el("input"); i.type = type; if (ph) i.placeholder = ph; if (max) i.maxLength = max; return i; };
    f.name = row("اسم المنتج *", inp("text", "مثلاً: هودي أسود بطبعة", 80));
    const sel = el("select");
    (typeof CATEGORIES !== "undefined" ? CATEGORIES : []).filter((c) => c.id !== "all" && !c.page).forEach((c) => { const o = el("option", "", c.name); o.value = c.id; sel.appendChild(o); });
    f.category = row("القسم *", sel);
    f.vendor = row("البائع / البراند (اختياري)", inp("text", "مثلاً: دُرة", 40));
    const dl = el("datalist"); dl.id = "catVendors";
    const vs = {}; PRODUCTS.forEach((p) => { if (p.vendor) vs[p.vendor] = 1; });
    Object.keys(vs).forEach((v) => { const o = el("option"); o.value = v; dl.appendChild(o); });
    f.vendor.setAttribute("list", "catVendors"); box.appendChild(dl);
    f.price = row("السعر بالجنيه *", inp("number", "", 8)); f.price.min = "1";
    f.oldPrice = row("السعر القديم المشطوب (اختياري)", inp("number", "", 8)); f.oldPrice.min = "0";
    f.desc = row("وصف قصير (سطر واحد، بيظهر تحت الاسم)", inp("text", "", 160));
    f.details = row("الوصف الكامل", el("textarea")); f.details.rows = 4; f.details.maxLength = 2000;
    f.features = row("المميزات (كل ميزة في سطر)", el("textarea")); f.features.rows = 3;
    f.colors = row("الألوان (افصل بفاصلة، اختياري)", inp("text", "أسود، رمادي", 80));
    f.sizes = row("المقاسات (افصل بفاصلة، اختياري)", inp("text", "M, L, XL", 80)); f.sizes.dir = "ltr";
    f.badge = row("شارة (اختياري، مثلاً: جديد)", inp("text", "", 20));
    const files = inp("file"); files.accept = "image/*"; files.multiple = true;
    row("الصور (لحد 4، أول صورة هي الرئيسية)", files);
    const thumbs = el("div"); thumbs.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin:6px 0";
    box.appendChild(thumbs);
    let imgs = [];
    const paint = () => {
      thumbs.textContent = "";
      imgs.forEach((src, i) => {
        const w = el("div"); w.style.cssText = "position:relative";
        const im = el("img"); im.src = src; im.style.cssText = "width:84px;height:84px;object-fit:cover;border-radius:10px;border:1px solid #ccc";
        const x = el("button", "", "\u2715"); x.type = "button"; x.style.cssText = "position:absolute;top:2px;left:2px;border-radius:50%;width:24px;height:24px;border:0;cursor:pointer";
        x.addEventListener("click", () => { imgs.splice(i, 1); paint(); });
        w.append(im, x); thumbs.appendChild(w);
      });
    };
    const msg = el("div", "cat-hint");
    files.addEventListener("change", async () => {
      msg.textContent = "بنجهّز الصور...";
      for (const file of Array.from(files.files)) {
        if (imgs.length >= 4) break;
        try { imgs.push(await shrinkImage(file)); } catch (e) { msg.textContent = "صورة منهم مفتحتش."; }
      }
      files.value = ""; paint(); if (msg.textContent === "بنجهّز الصور...") msg.textContent = "";
    });
    const sl = el("label", "cat-f"); const stk = el("input"); stk.type = "checkbox"; stk.checked = true;
    sl.append(stk, el("span", "", "متاح للبيع")); box.appendChild(sl);

    const add = el("button", "btn btn-main", "إضافة المنتج"); add.type = "button";
    add.addEventListener("click", async () => {
      const name = f.name.value.trim(), price = Math.round(Number(f.price.value) || 0);
      if (!name) { msg.textContent = "اكتب اسم المنتج."; return; }
      if (!(price > 0)) { msg.textContent = "اكتب السعر."; return; }
      if (!imgs.length && !confirm("مفيش صور. المنتج هيظهر بإيموجي. نكمل؟")) return;
      let nid = 2001;
      PRODUCTS.forEach((p) => { if (Number(p.id) >= nid) nid = Number(p.id) + 1; });
      const split = (t) => String(t || "").split(/[,\u060C]/).map((x) => x.trim()).filter(Boolean);
      const data = {
        custom: true, store: "kollo", name: name, category: f.category.value, vendor: f.vendor.value.trim(), price: price,
        desc: f.desc.value.trim(), details: f.details.value.trim(), features: f.features.value.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 8),
        colors: f.colors.value.trim(), sizes: split(f.sizes.value).slice(0, 12), badge: f.badge.value.trim(),
        images: imgs, inStock: stk.checked, offerPercent: 0, inOffers: false, inBest: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(), updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      const old = Number(f.oldPrice.value) || 0;
      if (old > price) data.oldPrice = Math.round(old);
      if (!customFromDoc(nid, data)) { msg.textContent = "البيانات مش مظبوطة."; return; }
      add.disabled = true; msg.textContent = "بنضيف...";
      try {
        await db.collection("catalog").doc(String(nid)).set(data);
        alert("اتضاف \u2713 المنتج رقم " + nid + ". هيظهر في الموقع بعد ثواني.");
        await load();
      } catch (e) {
        console.warn("add product", e);
        add.disabled = false;
        msg.textContent = e && e.code === "permission-denied" ? "مش مسموح بالإضافة (لازم تكون أدمن)." : "مقدرناش نضيف، جرب تاني (ممكن الصور كبيرة).";
      }
    });
    box.append(add, msg);

    const mine = PRODUCTS.filter((p) => p._custom);
    if (mine.length) {
      box.appendChild(el("div", "sec-title", "المنتجات اللي أضفتها (" + mine.length + ")"));
      mine.forEach((p) => {
        const r = el("div", "cp-row");
        if (p.image) { const im = el("img"); im.src = p.image; im.style.cssText = "width:44px;height:44px;object-fit:cover;border-radius:8px"; r.appendChild(im); }
        r.appendChild(el("strong", "", p.name + " \u2014 " + money(p.price)));
        const tg = el("button", "", p.inStock ? "خلّصه (مش متاح)" : "رجّعه متاح"); tg.type = "button";
        tg.addEventListener("click", async () => { try { await db.collection("catalog").doc(String(p.id)).set({ inStock: !p.inStock }, { merge: true }); await load(); } catch (e) { alert("مقدرناش نحفظ"); } });
        const del = el("button", "cp-del", "حذف"); del.type = "button";
        del.addEventListener("click", async () => { if (!confirm("حذف \"" + p.name + "\" نهائياً؟")) return; try { await db.collection("catalog").doc(String(p.id)).delete(); await load(); } catch (e) { alert("مقدرناش نحذف"); } });
        r.append(tg, del); box.appendChild(r);
      });
      box.appendChild(el("p", "cat-hint", "السعر والخصم والمقاسات للمنتجات دي بتتعدل من القايمة اللي تحت زي أي منتج."));
    }
    // يتحط تحت شريط الأدوات
    const after = view.querySelector(".cat-tools");
    if (after && after.nextSibling) view.insertBefore(box, after.nextSibling); else view.appendChild(box);
  }

  /* ---------- تاب المنتجات: تعديل المنتجات بس، بشكل ثابت ---------- */
  function render() {
    view.textContent = "";
    if (!isAdmin) { view.appendChild(el("div", "empty", "الصفحة دي للأدمن بس.")); return; }

    const head = el("div", "cat-head");
    head.appendChild(el("h2", "cat-title", "المنتجات"));
    head.appendChild(el("p", "cat-sub", "السعر والخصم والمقاسات والوصف. التعديلات بتتحفظ لما تدوس حفظ التعديلات تحت — الصفحة مابتتحركش."));
    view.appendChild(head);

    const tools = el("div", "cat-tools");
    const sw = el("div", "cat-switch");
    [["kollo", "كلو"], ["malath", "ملاذ"]].forEach(([id, name]) => {
      const b = el("button", store === id ? "on" : "", name);
      b.dataset.store = id;
      b.addEventListener("click", () => { store = id; term = ""; catFilter = ""; phOnly = false; render(); });
      sw.appendChild(b);
    });
    tools.appendChild(sw);

    const search = el("input", "cat-search");
    search.type = "search";
    search.placeholder = "ابحث باسم المنتج...";
    search.value = term;
    search.addEventListener("input", () => { term = search.value.trim(); paintRows(); });
    tools.appendChild(search);
    // فلتر القسم: عشان تلاقي منتجات البقالة (أو أي قسم) بسرعة من غير ما تدور بالاسم
    const catSel = document.createElement("select");
    catSel.className = "cat-catfilter";
    catSel.title = "فلتر بالقسم";
    const catCounts = {};
    productsOf(store).forEach((p) => { const k = p.category || ""; catCounts[k] = (catCounts[k] || 0) + 1; });
    const cats = (typeof CATEGORIES !== "undefined" ? CATEGORIES : []).filter((c) => c.id !== "all" && catCounts[c.id]);
    const opt0 = document.createElement("option");
    opt0.value = ""; opt0.textContent = "كل الأقسام";
    catSel.appendChild(opt0);
    cats.forEach((c) => {
      const o = document.createElement("option");
      o.value = c.id; o.textContent = `${c.name} (${catCounts[c.id]})`;
      catSel.appendChild(o);
    });
    catSel.value = catFilter;
    catSel.addEventListener("change", () => { catFilter = catSel.value; paintRows(); });
    tools.appendChild(catSel);
    // زرار "أسعار مؤقتة": يشوف كل المنتجات اللي سعرها لسه مبدئي ويحددها في مرة واحدة
    const phWrap = el("label", "cat-phfilter");
    phWrap.title = "وريني المنتجات اللي سعرها مبدئي بس";
    const phChk = document.createElement("input");
    phChk.type = "checkbox";
    phChk.checked = phOnly;
    phChk.addEventListener("change", () => { phOnly = phChk.checked; paintRows(); });
    phWrap.appendChild(phChk);
    phWrap.appendChild(el("span", "", "أسعار مؤقتة"));
    tools.appendChild(phWrap);
    const cnt = el("span", "cat-count", "");
    cnt.id = "catCount";
    tools.appendChild(cnt);
    view.appendChild(tools);

    renderNewProduct();

    // قايمة البراندات اللي موجودة فعلاً (من BRANDS + من المنتجات) عشان يختار منها أو يكتب جديد
    const bdl = document.createElement("datalist");
    bdl.id = "brandOpts";
    const bnames = new Set();
    (typeof BRANDS !== "undefined" ? BRANDS : []).forEach((b) => { if (b && b.name) bnames.add(String(b.name)); });
    (typeof PRODUCTS !== "undefined" ? PRODUCTS : []).forEach((p) => { if (p.brand) bnames.add(String(p.brand)); });
    [...bnames].sort((a, b) => a.localeCompare(b, "ar")).forEach((n) => {
      const o = document.createElement("option");
      o.value = n;
      bdl.appendChild(o);
    });
    view.appendChild(bdl);

    const wrap = el("div", "pr-wrap");
    const headRow = el("div", "pr-head");
    [["المنتج", "pr-c-name"], ["السعر", "pr-c-num"], ["سعر التكلفة", "pr-c-num"], ["السعر القديم", "pr-c-num"], ["في العروض", "pr-c-off"], ["الأكثر مبيعاً", "pr-c-best"], ["مخفي", "pr-c-hide"], ["هيظهر بـ", "pr-c-prev"], ["", "pr-c-more"]]
      .forEach(([t, c]) => headRow.appendChild(el("div", "pr-h " + c, t)));
    wrap.appendChild(headRow);
    const list = el("div", "pr-list");
    list.id = "catList";
    wrap.appendChild(list);
    view.appendChild(wrap);

    const bar = el("div", "pr-bar");
    bar.id = "prBar";
    const bt = el("span", "pr-bar-txt", "مفيش تعديلات");
    bt.id = "prBarText";
    const save = el("button", "btn btn-main", "حفظ التعديلات");
    save.id = "catSaveBtn";
    save.disabled = true;
    save.addEventListener("click", saveAll);
    bar.append(bt, save);
    view.appendChild(bar);

    paintRows();
    updateSaveBar();
  }

  function updateSaveBar() {
    const n = Object.keys(dirty).length;
    const txt = $("prBarText");
    if (txt) txt.textContent = n ? `${n} تعديل لسه متحفظش` : "مفيش تعديلات";
    const bar = $("prBar");
    if (bar) bar.classList.toggle("has", n > 0);
    const btn = $("catSaveBtn");
    if (btn && !btn.dataset.busy) btn.disabled = !n;
  }

  function numCell(key, val, ph, p, row, allowEmpty) {
    const cell = el("div", "pr-cell pr-num");
    const i = el("input", "pr-in");
    i.type = "number"; i.min = "0"; i.step = "1";
    i.dataset.f = key;
    i.value = val === null || val === undefined ? "" : val;
    i.placeholder = ph === "" || ph === null ? "—" : String(ph);
    i.addEventListener("input", () => {
      if (key === "price") { setField(p.id, "price", Number(i.value) || 0); setField(p.id, "priceEst", false); }
      else setField(p.id, "oldPrice", i.value === "" && allowEmpty ? null : Math.max(0, Number(i.value) || 0));
      updatePreview(row, p);
    });
    cell.appendChild(i);
    return cell;
  }

  function productRow(p) {
    const st = rowState(p);
    const row = el("div", "pr-row");
    if (st.hidden) row.classList.add("is-hidden");
    row.dataset.pid = String(p.id);

    const nm = el("div", "pr-cell pr-name");
    // اسم المنتج: بنكتبه هنا زي ما العميل بيشوفه (بيغلب الاسم اللي في الكود)
    const nameIn = el("input", "pr-name-in");
    nameIn.type = "text"; nameIn.maxLength = 80;
    nameIn.value = st.name; nameIn.placeholder = p.name;
    nameIn.title = "اسم المنتج اللي هيظهر للعميل";
    nameIn.addEventListener("input", () => setField(p.id, "name", nameIn.value));
    nm.appendChild(nameIn);
    // البراند: اختار من اللي موجود أو اكتب جديد، ولو مش عايز براند سيبها فاضية
    const brandIn = el("input", "pr-brand-in");
    brandIn.type = "text"; brandIn.maxLength = 40;
    brandIn.value = st.brand; brandIn.placeholder = "من غير براند";
    brandIn.title = "البراند: اختار من القائمة أو اكتب اسم جديد. سيبها فاضية لو المنتج مالوش براند";
    brandIn.setAttribute("list", "brandOpts");
    brandIn.addEventListener("input", () => setField(p.id, "brand", brandIn.value));
    nm.appendChild(brandIn);
    if (p.priceEst) nm.appendChild(el("small", "price-est", "سعر تقديري، راجعه"));
    const catName = ((typeof CATEGORIES !== "undefined" ? CATEGORIES : []).find((c) => c.id === p.category) || {}).name || p.category || "";
    nm.appendChild(el("small", "pr-cat", catName));
    nm.appendChild(el("small", "", `#${p.id} · ${money(p._base ? p._base.price : p.price)}`));
    // منتجات البقالة: اختيار القسم اللي المنتج بيظهر فيه في الستور
    if (p.category === "grocery" && typeof GROCERY_SECS !== "undefined") {
      const sel = document.createElement("select");
      sel.className = "pr-gsec";
      sel.title = "قسم البقالة اللي المنتج بيظهر فيه";
      const opts = [["", "بدون قسم"]].concat(GROCERY_SECS.map((s) => [s.id, s.label]));
      opts.forEach(([v, t]) => {
        const o = document.createElement("option");
        o.value = v; o.textContent = t;
        if (v === (st.gsec || "")) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener("change", () => setField(p.id, "gsec", sel.value));
      nm.appendChild(sel);
    }
    row.appendChild(nm);

    const priceCell = numCell("price", st.price || "", p._base ? p._base.price : p.price, p, row, false);
    row.appendChild(priceCell);
    // منتج ليه أحجام بسعرها: مفيش سعر واحد للمنتج، فخانة السعر بتتقفل والسعر من الأحجام تحت
    const syncPriceCell = () => {
      const pi = priceCell.querySelector("input");
      if (!pi) return;
      const priced = (rowState(p).sizeList || []).some((v) => v && v.label && Number(v.price) > 0);
      pi.disabled = priced;
      if (priced) { pi.value = ""; pi.placeholder = "من الأحجام"; pi.title = "المنتج ده بأحجام، السعر بيتحدد لكل حجم تحت"; }
      else { pi.placeholder = String(p._base ? p._base.price : p.price); pi.title = ""; }
    };
    syncPriceCell();

    const costWrap = el("div", "pr-cell pr-num");
    const costIn = el("input", "pr-in");
    costIn.type = "number"; costIn.min = "0"; costIn.step = "1";
    costIn.dataset.f = "cost";
    costIn.value = st.cost > 0 ? st.cost : "";
    costIn.placeholder = "—";
    costIn.title = "سعر التكلفة للقطعة الواحدة";
    costIn.addEventListener("input", () => {
      const v = Number(costIn.value);
      setField(p.id, "cost", v > 0 ? Math.round(v) : 0);
    });
    costWrap.appendChild(costIn);
    row.appendChild(costWrap);
    row.appendChild(numCell("oldPrice", st.oldPrice == null ? "" : st.oldPrice, Number(p.oldPrice) || 0, p, row, true));

    const off = el("div", "pr-cell pr-off");
    const chk = el("input");
    chk.type = "checkbox"; chk.dataset.f = "inOffers"; chk.checked = st.inOffers;
    const pct = el("input", "pr-pct");
    pct.type = "number"; pct.min = "1"; pct.max = "99"; pct.step = "1";
    pct.dataset.f = "offerPercent"; pct.value = st.inOffers ? st.offerPercent : "";
    pct.disabled = !st.inOffers;
    chk.addEventListener("change", () => {
      setField(p.id, "inOffers", chk.checked);
      pct.disabled = !chk.checked;
      if (chk.checked && !pct.value) pct.value = st.offerPercent || 10;
      updatePreview(row, p);
    });
    pct.addEventListener("input", () => { setField(p.id, "offerPercent", Number(pct.value) || 0); updatePreview(row, p); });
    off.append(chk, pct, el("span", "pr-pct-sign", "%"));
    row.appendChild(off);

    const bestCell = el("div", "pr-cell pr-best");
    const best = el("input");
    best.type = "checkbox"; best.dataset.f = "inBest"; best.checked = st.inBest;
    best.addEventListener("change", () => setField(p.id, "inBest", best.checked));
    bestCell.appendChild(best);
    row.appendChild(bestCell);

    // إخفاء / إظهار المنتج في المتجر: مخفي = مش بيظهر في أي حاجة، ولسه موجود في الليستة دي
    const hideCell = el("div", "pr-cell pr-hide");
    const hide = el("input");
    hide.type = "checkbox"; hide.dataset.f = "hidden"; hide.checked = !!st.hidden;
    hide.title = "مخفي من المتجر";
    hide.addEventListener("change", () => {
      setField(p.id, "hidden", hide.checked);
      row.classList.toggle("is-hidden", hide.checked);
      updatePreview(row, p);
    });
    hideCell.appendChild(hide);
    row.appendChild(hideCell);

    const prev = el("div", "pr-cell pr-prev");
    prev.dataset.preview = "";
    row.appendChild(prev);

    const more = el("button", "pr-more", "تفاصيل");
    more.type = "button";
    row.appendChild(more);

    const dw = el("div", "pr-details");
    dw.hidden = true;
    more.addEventListener("click", () => { dw.hidden = !dw.hidden; more.classList.toggle("on", !dw.hidden); });

    const grid = el("div", "pr-dgrid");
    const szl = el("label", "cat-dl");
    szl.appendChild(el("span", "", "المقاسات (افصل بينهم بفاصلة، مثلاً: M, L, XL. فاضي = زي الكود)"));
    const szi = el("input");
    szi.type = "text"; szi.maxLength = 80; szi.dir = "ltr"; szi.dataset.f = "sizes"; szi.value = st.sizes || "";
    szi.placeholder = Array.isArray(p.sizes) && p.sizes.length && typeof p.sizes[0] !== "object" ? p.sizes.join(", ") : "من غير مقاسات";
    szi.addEventListener("input", () => setField(p.id, "sizes", szi.value));
    szl.appendChild(szi);
    grid.appendChild(szl);

    /* ----- الأحجام: كل حجم بسعره ----- */
    const swrap = el("div", "cat-dl var-wrap");
    swrap.appendChild(el("span", "", "الأحجام: كل حجم بسعره (زي 400 جم / 1 كجم). العميل لازم يختار حجم قبل ما يضيف للسلة. سيبها فاضية لو المنتج من غير أحجام."));
    const slist = el("div", "var-list");
    const drawSizes = () => {
      slist.textContent = "";
      const arr = rowState(p).sizeList || [];
      if (!arr.length) slist.appendChild(el("p", "cat-hint", "مفيش أحجام. دوس «+ حجم» وتكتب الاسم والسعر."));
      arr.forEach((v, i) => {
        const r = el("div", "var-row");
        const lab = el("input", "var-in");
        lab.type = "text"; lab.maxLength = 20; lab.placeholder = "1 كجم"; lab.value = v.label || "";
        lab.addEventListener("input", () => {
          const a = rowState(p).sizeList.slice(); a[i] = Object.assign({}, a[i], { label: lab.value }); setField(p.id, "sizeList", a); syncPriceCell();
        });
        const pr = el("input", "var-in var-price");
        pr.type = "number"; pr.min = "0"; pr.step = "1"; pr.placeholder = "السعر"; pr.value = Number(v.price) || 0;
        pr.addEventListener("input", () => {
          const a = rowState(p).sizeList.slice(); a[i] = Object.assign({}, a[i], { price: Math.max(0, Number(pr.value) || 0), est: false });
          setField(p.id, "sizeList", a); updatePreview(row, p); syncPriceCell();
        });
        const op = el("input", "var-in var-price");
        op.type = "number"; op.min = "0"; op.step = "1"; op.placeholder = "قبل الخصم"; op.value = Number(v.oldPrice) || 0;
        op.title = "السعر القديم للحجم (بيظهر مشطوب). صفر = من غير شطب";
        op.addEventListener("input", () => {
          const a = rowState(p).sizeList.slice(); a[i] = Object.assign({}, a[i], { oldPrice: Math.max(0, Number(op.value) || 0) });
          setField(p.id, "sizeList", a);
        });
        const stk = el("input", "var-stock");
        stk.type = "checkbox"; stk.checked = v.inStock !== false; stk.title = "الحجم متاح؟";
        stk.addEventListener("change", () => {
          const a = rowState(p).sizeList.slice(); a[i] = Object.assign({}, a[i], { inStock: stk.checked }); setField(p.id, "sizeList", a);
        });
        const del = el("button", "cp-del", "حذف");
        del.type = "button";
        del.addEventListener("click", () => {
          const a = rowState(p).sizeList.slice(); a.splice(i, 1); setField(p.id, "sizeList", a); drawSizes(); syncPriceCell();
        });
        r.append(lab, pr, op, stk, del);
        slist.appendChild(r);
      });
    };
    const addS = el("button", "btn var-add", "+ حجم");
    addS.type = "button";
    addS.addEventListener("click", () => {
      const a = (rowState(p).sizeList || []).slice(); a.push({ label: "", price: 0, inStock: true }); setField(p.id, "sizeList", a); drawSizes(); syncPriceCell();
    });
    swrap.appendChild(slist);
    swrap.appendChild(addS);
    grid.appendChild(swrap);
    drawSizes();

    /* ----- النكهات: أسماء بس، من غير أسعار (النكهة مش بتغيّر السعر) ----- */
    const fwrap = el("div", "cat-dl var-wrap");
    fwrap.appendChild(el("span", "", "النكهات: أسماء بس من غير أسعار (زي جبنة متبلة / شطة وفلفل). العميل يختار نكهة قبل ما يضيف للسلة. كل نكهة متاحة في كل حجم."));
    const flist = el("div", "var-list");
    const drawFlavours = () => {
      flist.textContent = "";
      const arr = rowState(p).flavours || [];
      if (!arr.length) flist.appendChild(el("p", "cat-hint", "مفيش نكهات. دوس «+ نكهة» وتكتب الاسم."));
      arr.forEach((v, i) => {
        const r = el("div", "var-row");
        const lab = el("input", "var-in");
        lab.type = "text"; lab.maxLength = 20; lab.placeholder = "جبنة متبلة"; lab.value = v.label || "";
        lab.addEventListener("input", () => {
          const a = rowState(p).flavours.slice(); a[i] = { label: lab.value }; setField(p.id, "flavours", a);
        });
        const del = el("button", "cp-del", "حذف");
        del.type = "button";
        del.addEventListener("click", () => {
          const a = rowState(p).flavours.slice(); a.splice(i, 1); setField(p.id, "flavours", a); drawFlavours();
        });
        r.append(lab, del);
        flist.appendChild(r);
      });
    };
    const addF = el("button", "btn var-add", "+ نكهة");
    addF.type = "button";
    addF.addEventListener("click", () => {
      const a = (rowState(p).flavours || []).slice(); a.push({ label: "" }); setField(p.id, "flavours", a); drawFlavours();
    });
    fwrap.appendChild(flist);
    fwrap.appendChild(addF);
    grid.appendChild(fwrap);
    drawFlavours();
    [["details", "الوصف بالعربي (فاضي = زي الكود)", p.details || p.desc || "", "rtl"],
     ["detailsEn", "Description in English (اختياري)", "", "ltr"]].forEach(([k, lab, ph, dir]) => {
      const l = el("label", "cat-dl");
      l.appendChild(el("span", "", lab));
      const ta = el("textarea");
      ta.rows = 3; ta.maxLength = 2000; ta.dir = dir; ta.dataset.f = k; ta.value = st[k] || ""; ta.placeholder = ph;
      ta.addEventListener("input", () => setField(p.id, k, ta.value));
      l.appendChild(ta);
      grid.appendChild(l);
    });
    dw.appendChild(grid);
    dw.appendChild(upsellBlock(p, rowState));

    updatePreview(row, p);

    const frag = document.createDocumentFragment();
    frag.appendChild(row);
    frag.appendChild(dw);
    return frag;
  }

  function paintRows() {
    const list = $("catList");
    if (!list) return;
    list.textContent = "";
    const catNameOf = (p) => { const c = (typeof CATEGORIES !== "undefined" ? CATEGORIES : []).find((x) => x.id === p.category); return c ? c.name : (p.category || ""); };
    const q = term.trim().toLowerCase();
    const items = productsOf(store).filter((p) => {
      if (phOnly && rowState(p).priceEst !== true) return false;
      if (catFilter && p.category !== catFilter) return false;
      if (!q) return true;
      // البحث بيشمل اسم المنتج واسم القسم والبراند والرقم: كتابة "بقالة" بتطلع منتجات البقالة كلها
      const hay = `${p.name} ${catNameOf(p)} ${p.brand || ""} ${p.id}`.toLowerCase();
      return hay.indexOf(q) >= 0;
    });
    const cnt = $("catCount");
    if (cnt) cnt.textContent = `${items.length} منتج`;
    if (!items.length) {
      list.appendChild(el("div", "empty", store === "malath"
        ? "ملاذ لسه مفيش لها منتجات في الكود. أول ما تتحط منتجاتها (store: \"malath\") هتظهر هنا."
        : "مفيش منتجات مطابقة."));
      return;
    }
    items.forEach((p) => list.appendChild(productRow(p)));
  }

  function updatePreview(row, p) {
    const st = rowState(p);
    const box = row.querySelector("[data-preview]");
    if (!box) return;
    const vs = (st.sizeList || []).filter((v) => v && v.label && Number(v.price) > 0);
    const base = vs.length
      ? Math.min.apply(null, vs.map((v) => Number(v.price)))
      : (Number(p._base ? p._base.price : p.price) || 0);
    let price = st.price > 0 ? st.price : base;
    const before = price;
    if (st.inOffers && st.offerPercent > 0) price = Math.max(1, Math.round((price * (100 - st.offerPercent)) / 100));
    const oldShown = st.oldPrice != null ? st.oldPrice : (Number(p.oldPrice) || 0);
    const pre = vs.length ? "من " : "";   // منتج بأحجام: الكارت بيوري السعر بعد ما العميل يختار، فالمعاينة "من ..."
    box.textContent = st.inOffers && st.offerPercent > 0
      ? `${pre}${money(price)} بدل ${money(before)}`
      : oldShown > price ? `${pre}${money(price)} بدل ${money(oldShown)}` : pre + money(price);
    box.classList.toggle("is-off", st.inOffers && st.offerPercent > 0);
  }

  /* ---------- ربط منتج (Upsell) ---------- */
  function upsellBlock(p, rowState) {
    const wrap = el("div", "cat-dl upsell-block");
    wrap.appendChild(el("b", "upsell-title", "ربط منتج"));
    wrap.appendChild(el("span", "upsell-hint", "رسالة تظهر للعميل بعد ما يضيف المنتج ده للسلة (زي «هتحتاج سكر مع الشاي أكيد؟»). المنتج المرتبط بيتضاف للسلة لما يدوس «نعم»."));
    const st = rowState(p) || {};
    let picked = st.upsell && st.upsell.productId != null ? String(st.upsell.productId) : "";
    const textVal = st.upsell && typeof st.upsell.text === "string" ? st.upsell.text : "";

    const chosen = el("div", "upsell-chosen");
    const search = document.createElement("input");
    search.type = "search";
    search.placeholder = "دوّر على المنتج المرتبط بالاسم...";
    const results = el("div", "upsell-res");
    const txt = document.createElement("input");
    txt.type = "text";
    txt.maxLength = 120;
    txt.value = textVal;
    txt.placeholder = "مثال: هتحتاج سكر مع الشاي أكيد؟";
    const count = el("small", "upsell-count", textVal.length + " / 120");
    const toggle = el("label", "upsell-toggle");
    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.checked = !(st.upsell && st.upsell.enabled === false);
    toggle.appendChild(chk);
    toggle.appendChild(el("span", "", "مفعّل"));
    const remove = el("button", "upsell-del", "شيل الربط");
    remove.type = "button";

    const nameOf = (id) => {
      const x = PRODUCTS.find((q) => String(q.id) === String(id));
      return x ? x.name : "منتج مش موجود";
    };
    const warn = el("div", "upsell-warn", "الربط مش هيظهر للعميل غير لما تكتب الرسالة الأول.");
    warn.hidden = true;
    const syncWarn = () => { warn.hidden = !(picked && !txt.value.trim()); };
    const commit = () => {
      if (!picked) return setField(p.id, "upsell", null);
      setField(p.id, "upsell", { productId: String(picked), text: txt.value.trim().slice(0, 120), enabled: chk.checked });
    };
    const drawChosen = () => {
      chosen.textContent = "";
      if (!picked) {
        chosen.appendChild(el("span", "upsell-none", "مش مربوط بأي منتج."));
        remove.hidden = true;
        return;
      }
      chosen.appendChild(el("span", "", "مربوط بـ: "));
      chosen.appendChild(el("b", "", nameOf(picked)));
      remove.hidden = false;
      syncWarn();
    };
    search.addEventListener("input", () => {
      results.textContent = "";
      const q = search.value.trim();
      if (q.length < 2) return;
      const hits = PRODUCTS.filter((x) => String(x.id) !== String(p.id) && x.name && x.name.indexOf(q) !== -1).slice(0, 6);
      if (!hits.length) { results.appendChild(el("div", "upsell-none", "مفيش منتج بالاسم ده.")); return; }
      hits.forEach((x) => {
        const b = el("button", "upsell-res-item", x.name);
        b.type = "button";
        b.addEventListener("click", () => {
          picked = String(x.id);
          results.textContent = "";
          search.value = "";
          drawChosen();
          commit();
        });
        results.appendChild(b);
      });
    });
    txt.addEventListener("input", () => { count.textContent = txt.value.length + " / 120"; commit(); syncWarn(); });
    chk.addEventListener("change", commit);
    remove.addEventListener("click", () => { picked = ""; drawChosen(); commit(); });

    wrap.appendChild(chosen);
    wrap.appendChild(search);
    wrap.appendChild(results);
    wrap.appendChild(txt);
    wrap.appendChild(count);
    wrap.appendChild(warn);
    wrap.appendChild(toggle);
    wrap.appendChild(remove);
    drawChosen();
    return wrap;
  }

  function setField(pid, key, val) {
    const id = String(pid);
    const p = PRODUCTS.find((x) => String(x.id) === id);
    const st = rowState(p);
    st[key] = val;
    edits[id] = st;
    dirty[id] = true;
    updateSaveBar();
  }

  async function saveAll() {
    const btn = $("catSaveBtn");
    const ids = Object.keys(dirty);
    if (!ids.length) return;
    btn.dataset.busy = "1";
    btn.disabled = true;
    btn.textContent = "بنحفظ...";
    try {
      await Promise.all(ids.map((id) => {
        const p = PRODUCTS.find((x) => String(x.id) === id);
        const st = rowState(p);
        const sarr = (st.sizeList || []).map((v) => ({
          label: String(v.label || "").replace(/[<>"'&`\\]/g, "").trim().slice(0, 20),
          price: Math.max(0, Math.round(Number(v.price) || 0)),
          oldPrice: Math.max(0, Math.round(Number(v.oldPrice) || 0)),
          image: typeof v.image === "string" && /^images\/[A-Za-z0-9_.\-\/]+$/.test(v.image) ? v.image : "",
          est: v.est === true,
          inStock: v.inStock !== false
        })).filter((v) => v.label && v.price > 0).slice(0, 20);
        const farr = (st.flavours || []).map((v) => String(v && v.label ? v.label : v || "").replace(/[<>"'&`\\]/g, "").trim().slice(0, 20)).filter(Boolean).slice(0, 20);
        const payload = {
          store: store,
          price: sarr.length ? Math.min.apply(null, sarr.map((v) => v.price)) : (st.price > 0 ? st.price : 0),
          sizeList: sarr.length ? sarr : firebase.firestore.FieldValue.delete(),
          flavours: farr.length ? farr : firebase.firestore.FieldValue.delete(),
          variants: firebase.firestore.FieldValue.delete(),
          cost: st.cost > 0 ? st.cost : firebase.firestore.FieldValue.delete(),
          oldPrice: st.oldPrice == null ? firebase.firestore.FieldValue.delete() : st.oldPrice,
          offerPercent: st.inOffers ? st.offerPercent : 0,
          inOffers: !!st.inOffers,
          inBest: !!st.inBest,
          hidden: !!st.hidden,
          priceEst: st.priceEst === true,
          gsec: st.gsec ? st.gsec : firebase.firestore.FieldValue.delete(),
          upsell: (st.upsell && st.upsell.productId != null && String(st.upsell.text || "").trim())
            ? { productId: String(st.upsell.productId), text: String(st.upsell.text).trim().slice(0, 120), enabled: st.upsell.enabled !== false }
            : firebase.firestore.FieldValue.delete(),
          details: st.details && st.details.trim() ? st.details.trim().slice(0, 2000) : firebase.firestore.FieldValue.delete(),
          detailsEn: st.detailsEn && st.detailsEn.trim() ? st.detailsEn.trim().slice(0, 2000) : firebase.firestore.FieldValue.delete(),
          sizes: (() => {
            const arr = String(st.sizes || "").split(/[,،]/).map((x) => x.replace(/[<>"'&`\\]/g, "").trim().slice(0, 12)).filter(Boolean).slice(0, 12);
            return arr.length ? arr : firebase.firestore.FieldValue.delete();
          })(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        // الاسم والبراند بنكتبهم بس لو اتغيّروا من هنا، وساعتها بيغلبوا اللي في الكود.
        // براند فاضي = المنتج من غير براند (بنكتب "" عشان يتمسح فعلاً وميرجعش من الكود).
        const rowEdit = edits[id] || {};
        const cleanTxt = (v, n) => String(v == null ? "" : v).replace(/[<>"'&`\\]/g, "").trim().slice(0, n);
        if (typeof rowEdit.name === "string") {
          const nmTxt = cleanTxt(rowEdit.name, 80);
          payload.name = nmTxt ? nmTxt : firebase.firestore.FieldValue.delete();
        }
        if (typeof rowEdit.brand === "string") {
          payload.brand = cleanTxt(rowEdit.brand, 40);
        }
        return db.collection("catalog").doc(id).set(payload, { merge: true });
      }));
      dirty = {};
      delete btn.dataset.busy;
      btn.textContent = "اتحفظ ✓";
      updateSaveBar();
      setTimeout(() => { btn.textContent = "حفظ التعديلات"; updateSaveBar(); }, 1800);
    } catch (e) {
      console.warn("catalog save", e);
      delete btn.dataset.busy;
      btn.disabled = false;
      btn.textContent = "حفظ التعديلات";
      const msg = el("div", "err", e && e.code === "permission-denied"
        ? "مش مسموح بالحفظ: لازم تنشر قواعد Firestore الجديدة (فيها catalog و siteBanners) من لوحة Firebase الأول."
        : "مقدرناش نحفظ، جرب تاني.");
      view.insertBefore(msg, view.firstChild.nextSibling);
    }
  }

  /* ---------- تاب العروض والحملات ---------- */
  function renderOffers() {
    const off = $("offersView");
    if (!off) return;
    off.textContent = "";
    if (!isAdmin) { off.appendChild(el("div", "empty", "الصفحة دي للأدمن بس.")); return; }

    const head = el("div", "cat-head");
    head.appendChild(el("h2", "cat-title", "العروض والحملات"));
    head.appendChild(el("p", "cat-sub", "الأكواد والبانرات وحملة الإحالة ومفاتيح الدخول في مكان واحد. التعديل مابيحركش حاجة من مكانها."));
    off.appendChild(head);

    const nav = el("div", "off-nav");
    nav.id = "offNav";
    [["campaign", "🎁 حملة الإحالة"], ["coupons", "أكواد الخصم"], ["banners", "البانرات"], ["keys", "مفاتيح وبيانات"]].forEach(([k, t], i) => {
      const b = el("button", i === 0 ? "on" : "", t);
      b.type = "button";
      b.dataset.off = k;
      b.addEventListener("click", () => showOffPanel(k));
      nav.appendChild(b);
    });
    off.appendChild(nav);

    ["campaign", "coupons", "banners", "keys"].forEach((k) => {
      const pan = el("section", "off-panel");
      pan.id = "off-" + k;
      pan.hidden = k !== "campaign";
      off.appendChild(pan);
    });
    showOffPanel("campaign");
  }

  function showOffPanel(k) {
    ["campaign", "coupons", "banners", "keys"].forEach((x) => { const pan = $("off-" + x); if (pan) pan.hidden = x !== k; });
    const nav = $("offNav");
    if (nav) nav.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.off === k));
    if (k === "campaign" && window.KOLLO_OFFERS) window.KOLLO_OFFERS.render($("off-campaign"));
    if (k === "coupons") renderCoupons();
    if (k === "banners") renderBanners();
    if (k === "keys") { renderKeys(); renderMerchants(); }
  }

  /* ---------- البانرات ---------- */
  function renderBanners() {
    const host = $("off-banners") || view;
    host.textContent = "";
    const box = el("div", "off-card");
    box.id = "catBanners";
    // مفتاح المتجر جوه البانرات نفسها (البانرات لكل متجر لوحده)
    const sw = el("div", "cat-switch off-store");
    [["kollo", "كلو"], ["malath", "ملاذ"]].forEach(([id, name]) => {
      const b = el("button", store === id ? "on" : "", name);
      b.type = "button";
      b.addEventListener("click", () => { store = id; renderBanners(); });
      sw.appendChild(b);
    });
    box.appendChild(sw);
    const title = el("div", "sec-title", store === "malath" ? "بانرات صفحة ملاذ" : "بانرات الصفحة الرئيسية");
    box.appendChild(title);
    box.appendChild(el("p", "cat-hint", "اللينك ممكن يكون: offers أو suggest أو malath:phones (قسم في ملاذ) أو لينك موقع. لو حطيت صورة، الصورة بتحل مكان النص."));

    const mine = banners.filter((b) => b.store === store);
    if (!mine.length) {
      const note = el("div", "cat-note");
      note.appendChild(el("strong", "", "البانرات اللي في الكود دلوقتي:"));
      staticBanners(store).forEach((b) => note.appendChild(el("div", "cat-note-row", `• ${b.title}${b.text ? " — " + b.text : ""}`)));
      note.appendChild(el("small", "", "أول ما تضيف بانر من هنا، البانرات دي بتتشال ويظهر اللي في اللوحة."));
      const imp = el("button", "btn", "عدّل بانرات الكود من هنا");
      imp.type = "button";
      imp.addEventListener("click", importCodeBanners);
      note.appendChild(imp);
      box.appendChild(note);
    }

    mine.forEach((b) => box.appendChild(bannerRow(b)));

    const add = el("button", "btn", "أضف بانر");
    add.id = "catAddBanner";
    add.addEventListener("click", addBanner);
    box.appendChild(add);
    host.appendChild(box);
  }

  // تحويل لينك البانر من صيغة الكود (go) للصيغة اللي الموقع بيفهمها في اللوحة
  function goToLink(b) {
    const g = b.go || {};
    if (g.href) return g.href;
    if (g.view) return g.view;
    if (g.msec) return "malath:" + g.msec;
    if (g.page) return g.page;
    return String(b.link || "");
  }

  // نسخ بانرات الكود للوحة مرة واحدة عشان تبقى قابلة للتعديل من هنا
  async function importCodeBanners() {
    const list = staticBanners(store);
    if (!list.length) return;
    if (!confirm("هننسخ " + list.length + " بانر من الكود للوحة عشان تعدّلهم من هنا. البانرات اللي في الكود هتتشال ويظهر مكانها اللي في اللوحة. نكمل؟")) return;
    try {
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        await db.collection("siteBanners").add({
          store: store,
          title: b.title || "",
          text: b.text || "",
          cta: b.cta || "",
          image: b.image || "",
          link: goToLink(b),
          icon: b.icon || "",
          style: b.style || "",
          order: i,
          active: true,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      }
      await load();
    } catch (e) {
      alert("مقدرناش ننسخ البانرات. اتأكد إن قواعد Firestore الجديدة (siteBanners) متنشورة.");
    }
  }

  function bannerRow(b) {
    const row = el("div", "cat-bn");
    row.dataset.bid = b.id;
    const fields = [["title", "العنوان"], ["text", "النص"], ["cta", "نص الزرار"], ["image", "صورة (لينك أو مسار)"], ["link", "اللينك"]];
    fields.forEach(([key, label]) => {
      const f = el("label", "cat-f");
      f.appendChild(el("span", "", label));
      const inp = el("input");
      inp.type = "text";
      inp.dataset.bf = key;
      inp.value = b[key] || "";
      f.appendChild(inp);
      row.appendChild(f);
    });
    // لون البانر: افتراضي = لون الكود الأصلي، وأول ما تلمسه بيتحفظ لون مخصص
    const fc = el("label", "cat-f cat-color");
    fc.appendChild(el("span", "", "لون البانر"));
    const cin = el("input");
    cin.type = "color";
    cin.dataset.bf = "color";
    const hasCol = /^#([0-9a-f]{6})$/i.test(String(b.color || ""));
    cin.value = hasCol ? b.color : b.style === "orange" ? "#f47b35" : "#26352f";
    cin.dataset.custom = hasCol ? "1" : "0";
    cin.style.width = "64px";
    cin.style.height = "44px";
    cin.style.padding = "2px";
    cin.style.border = "1px solid var(--line-dark)";
    cin.style.borderRadius = "9px";
    cin.style.background = "var(--ink)";
    cin.style.cursor = "pointer";
    cin.addEventListener("input", () => { cin.dataset.custom = "1"; });
    fc.appendChild(cin);
    const cbtn = el("button", "btn", "افتراضي");
    cbtn.type = "button";
    cbtn.style.padding = "4px 10px";
    cbtn.style.fontSize = ".8rem";
    cbtn.addEventListener("click", () => {
      cin.dataset.custom = "0";
      cin.value = b.style === "orange" ? "#f47b35" : "#26352f";
    });
    fc.appendChild(cbtn);
    row.appendChild(fc);

    const f = el("label", "cat-f cat-inline");
    const chk = el("input");
    chk.type = "checkbox";
    chk.dataset.bf = "active";
    chk.checked = b.active !== false;
    f.appendChild(chk);
    f.appendChild(el("span", "", "ظاهر"));
    row.appendChild(f);

    const save = el("button", "btn btn-main", "حفظ");
    save.addEventListener("click", () => saveBanner(row, b));
    row.appendChild(save);
    const del = el("button", "btn", "حذف");
    del.addEventListener("click", async () => {
      if (!confirm("تحذف البانر ده؟")) return;
      try {
        await db.collection("siteBanners").doc(b.id).delete();
        banners = banners.filter((x) => x.id !== b.id);
        renderBanners();
      } catch (e) { alert("مقدرناش نحذف البانر."); }
    });
    row.appendChild(del);
    return row;
  }

  async function saveBanner(row, b) {
    const data = {};
    row.querySelectorAll("[data-bf]").forEach((inp) => {
      data[inp.dataset.bf] = inp.type === "checkbox" ? inp.checked : inp.value.trim();
    });
    // اللون: فاضي معناها "سيب لون الكود الأصلي" (أزرق أو برتقالي)
    const cin2 = row.querySelector('[data-bf="color"]');
    data.color = cin2 && cin2.dataset.custom === "1" ? String(cin2.value || "").trim() : "";
    data.store = store;
    data.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
    try {
      await db.collection("siteBanners").doc(b.id).set(data, { merge: true });
      Object.assign(b, data);
      row.appendChild(el("span", "cat-ok", "اتحفظ ✓"));
    } catch (e) {
      alert("مقدرناش نحفظ البانر. اتأكد إن قواعد Firestore الجديدة متنشورة.");
    }
  }

  async function addBanner() {
    try {
      const ref = await db.collection("siteBanners").add({
        store: store,
        title: "بانر جديد",
        text: "",
        cta: "",
        image: "",
        link: "",
        order: Date.now(),
        active: true,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      banners.push({ id: ref.id, store: store, title: "بانر جديد", text: "", cta: "", image: "", link: "", active: true });
      renderBanners();
    } catch (e) {
      alert("مقدرناش نضيف بانر. اتأكد إن قواعد Firestore الجديدة متنشورة.");
    }
  }


  /* ---------- أكواد الخصم (coupons/{الكود}) ---------- */
  //  كل كود مستند في Firebase. قواعد Firestore بتقرأ منه حد النسبة والسقف والصلاحية وبتفرضها على أي طلب،
  //  فمحدش يقدر يطلب خصم أكبر من المكتوب هنا حتى لو لعب في المتصفح.
  let coupons = null;      // [{ id, ...data }]
  let couponNew = false;

  function couponKeyOptions() {
    const opts = [];
    (typeof CATEGORIES !== "undefined" ? CATEGORIES : []).filter((c) => c.id && c.id !== "all").forEach((c) => opts.push(["cat:" + (c.category || c.id), "قسم: " + c.name]));   // البقالة: مفتاحها cat:grocery زي category بتاعة المنتجات
    const brands = {};
    (typeof PRODUCTS !== "undefined" ? PRODUCTS : []).forEach((p) => { const b = p.brand || p.vendor; if (b) brands[b] = 1; });
    Object.keys(brands).forEach((b) => opts.push(["brand:" + b, "براند/مورّد: " + b]));
    opts.push(["store:kollo", "متجر: كلو"], ["store:malath", "متجر: ملاذ"]);
    return opts;
  }
  async function loadCoupons() {
    coupons = [];
    try {
      const snap = await db.collection("coupons").get();
      snap.forEach((d) => coupons.push({ id: d.id, ...(d.data() || {}) }));
      coupons.sort((x, y) => x.id.localeCompare(y.id));
    } catch (e) { console.warn("coupons load", e); coupons = null; }
  }
  function seedFromStatic() {
    const cp = (typeof COUPON_SEED !== "undefined" ? COUPON_SEED : null) || { code: "OPENING", type: "percent", value: 2, defaultRate: 2, rates: {}, maxDiscount: 0, oncePerAccount: true, expires: "", minOrder: 0 };
    return { id: "OPENING", type: cp.type || "percent", value: cp.value || 0, minOrder: cp.minOrder || 0, expires: cp.expires || "",
      active: true, public: false, oncePerAccount: cp.oncePerAccount !== false, freeDelivery: cp.freeDelivery === true,
      defaultRate: cp.defaultRate != null ? cp.defaultRate : cp.value || 0, rates: cp.rates || {}, maxDiscount: cp.maxDiscount || 0 };
  }

  function couponCard(cp, isNew) {
    const card = el("div", "cp-card");
    const row = (label, ...nodes) => {
      const r = el("div", "cp-row");
      r.appendChild(el("span", "cp-label", label));
      nodes.forEach((n) => r.appendChild(n));
      card.appendChild(r);
      return r;
    };
    const inp = (type, val, extra) => { const i = el("input"); i.type = type; i.value = val == null ? "" : val; Object.assign(i, extra || {}); return i; };
    const chk = (val) => { const i = el("input"); i.type = "checkbox"; i.checked = !!val; return i; };

    const code = inp("text", cp.id || "", { placeholder: "مثلاً OPENING", dir: "ltr" });
    if (!isNew) code.readOnly = true;
    row("الكود", code);
    const type = el("select");
    [["percent", "نسبة %"], ["fixed", "مبلغ ثابت بالجنيه"]].forEach(([v, t]) => { const o = el("option", "", t); o.value = v; type.appendChild(o); });
    type.value = cp.type === "fixed" ? "fixed" : "percent";
    row("النوع", type);
    const valLabel = el("span", "cp-label", "");
    const value = inp("number", cp.type === "fixed" ? cp.value : (cp.defaultRate != null ? cp.defaultRate : cp.value), { min: "0", step: "0.5" });
    const vr = row("", value); vr.replaceChild(valLabel, vr.firstChild);
    const minOrder = inp("number", cp.minOrder || 0, { min: "0" });
    row("أقل قيمة للطلب (ج)", minOrder);
    const expires = inp("date", cp.expires || "");
    row("آخر يوم للكود (فاضي = من غير انتهاء)", expires);
    const active = chk(cp.active !== false);
    row("شغّال", active);
    const pub = chk(cp.public === true);
    row("يظهر في قائمة الأكواد للعميل", pub);
    const once = chk(cp.oncePerAccount === true);
    row("مرة واحدة لكل حساب (لازم حساب مسجل)", once);
    const freeDel = chk(cp.freeDelivery === true);
    row("توصيل مجاني (بيصفّر التوصيل، ومش بيخصم من أسعار المنتجات)", freeDel);

    const pctBox = el("div", "cp-pct");
    pctBox.appendChild(el("p", "cat-hint", "كل منتج بياخد نسبة حسب: البراند، وإلا القسم، وإلا المتجر، وإلا النسبة العامة اللي فوق."));
    const opts = couponKeyOptions();
    const rowsBox = el("div");
    const addRate = (key, pct) => {
      const r = el("div", "cp-row");
      const sel = el("select");
      if (key && !opts.some((o) => o[0] === key)) { const o = el("option", "", key); o.value = key; sel.appendChild(o); }
      opts.forEach((o) => { const op = el("option", "", o[1]); op.value = o[0]; sel.appendChild(op); });
      sel.value = key || opts[0][0];
      const n = inp("number", pct, { min: "0", max: "100", step: "0.5" });
      const del = el("button", "", "حذف"); del.type = "button";
      del.addEventListener("click", () => r.remove());
      r.appendChild(sel); r.appendChild(n); r.appendChild(el("span", "", "%")); r.appendChild(del);
      rowsBox.appendChild(r);
    };
    Object.keys(cp.rates || {}).forEach((k) => addRate(k, cp.rates[k]));
    const addBtn = el("button", "", "+ نسبة لقسم أو براند أو متجر"); addBtn.type = "button";
    addBtn.addEventListener("click", () => addRate("", ""));
    const maxD = inp("number", cp.maxDiscount || 0, { min: "0" });
    pctBox.appendChild(rowsBox); pctBox.appendChild(addBtn);
    const capRow = el("div", "cp-row");
    capRow.appendChild(el("span", "cp-label", "أقصى خصم للطلب بالجنيه (0 = من غير حد)")); capRow.appendChild(maxD);
    pctBox.appendChild(capRow);
    card.appendChild(pctBox);

    const sync = () => {
      const fixed = type.value === "fixed";
      valLabel.textContent = fixed ? "قيمة الخصم (ج)" : "النسبة العامة % (لأي حاجة مش مذكورة تحت)";
      pctBox.style.display = fixed ? "none" : "";
    };
    type.addEventListener("change", sync); sync();

    const msg = el("span", "cat-hint", "");
    const save = el("button", "", "حفظ الكود"); save.type = "button";
    save.addEventListener("click", async () => {
      const id = code.value.trim().toUpperCase().replace(/\s+/g, "");
      if (!/^[A-Z0-9_-]{3,30}$/.test(id)) { msg.textContent = "الكود: حروف إنجليزي وأرقام بس (3 لـ 30)."; return; }
      if (isNew && coupons && coupons.some((c) => c.id === id)) { msg.textContent = "الكود ده موجود، عدّله من مكانه."; return; }
      const fixed = type.value === "fixed";
      const v = Math.max(0, Number(value.value) || 0);
      const rates = {};
      if (!fixed) rowsBox.querySelectorAll(".cp-row").forEach((r) => {
        const s = r.querySelector("select").value, iv = r.querySelector("input").value;
        if (s && iv !== "" && !isNaN(Number(iv))) rates[s] = Math.max(0, Math.min(100, Number(iv)));
      });
      if (!fixed && v > 100) { msg.textContent = "النسبة مش ممكن تزيد عن 100."; return; }
      const cap = fixed ? 0 : Math.max(0, Number(maxD.value) || 0);
      const limitPct = fixed ? 100 : Math.max(v, ...Object.keys(rates).map((k) => rates[k]));
      const limitAmt = fixed ? v : (cap > 0 ? cap : 99999999);
      const exp = expires.value || "";
      const data = {
        type: type.value, value: v, minOrder: Math.max(0, Number(minOrder.value) || 0),
        expires: exp,
        expiresAt: exp ? firebase.firestore.Timestamp.fromDate(new Date(exp + "T23:59:59+02:00")) : null,
        active: active.checked, public: pub.checked, oncePerAccount: once.checked,
        freeDelivery: freeDel.checked,
        defaultRate: fixed ? 0 : v, rates: rates, maxDiscount: cap,
        limitPct: limitPct, limitAmt: limitAmt,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      try {
        await db.collection("coupons").doc(id).set(data);
        msg.textContent = "اتحفظ.";
        couponNew = false;
        await loadCoupons();
        renderCoupons();
      } catch (e) {
        console.warn(e);
        msg.textContent = "مقدرناش نحفظ. اتأكد إن قواعد Firestore الجديدة (coupons) متنشورة.";
      }
    });
    const bar = el("div", "cp-row"); bar.appendChild(save);
    if (!isNew) {
      const del = el("button", "cp-del", "حذف الكود"); del.type = "button";
      del.addEventListener("click", async () => {
        if (!confirm("تحذف الكود " + cp.id + "؟")) return;
        try { await db.collection("coupons").doc(cp.id).delete(); await loadCoupons(); renderCoupons(); }
        catch (e) { msg.textContent = "مقدرناش نحذف."; }
      });
      bar.appendChild(del);
    }
    bar.appendChild(msg);
    card.appendChild(bar);
    return card;
  }

  async function renderCoupons() {
    const host = $("off-coupons") || view;
    host.textContent = "";
    const box = el("div", "off-card");
    box.id = "catCoupon";
    host.appendChild(box);
    if (!coupons) await loadCoupons();
    box.textContent = "";
    box.appendChild(el("div", "sec-title", "أكواد الخصم"));
    box.appendChild(el("p", "cat-hint", "من هنا بتضيف وتعدّل وتوقف وتحذف الأكواد. الحدود (أقصى نسبة، السقف، الصلاحية، حد الطلب، مرة لكل حساب) بتتفرض من Firebase على أي طلب."));
    if (coupons === null) { box.appendChild(el("div", "empty", "مقدرناش نحمّل الأكواد. اتأكد إن قواعد Firestore الجديدة متنشورة.")); return; }
    if (!coupons.length) {
      box.appendChild(el("p", "cat-hint", "مفيش أكواد متسجلة لسه. كود الافتتاح OPENING لازم يتسجل مرة واحدة عشان يشتغل."));
      const seed = el("button", "", "إنشاء كود الافتتاح OPENING"); seed.type = "button";
      seed.addEventListener("click", () => { coupons = null; couponNew = false; const s = seedFromStatic(); box.appendChild(couponCard(s, true)); seed.remove(); });
      box.appendChild(seed);
    }
    coupons.forEach((c) => box.appendChild(couponCard(c, false)));
    if (couponNew) box.appendChild(couponCard({ type: "percent", value: 0, active: true, oncePerAccount: true, rates: {} }, true));
    const add = el("button", "", "+ كود جديد"); add.type = "button";
    add.addEventListener("click", () => { couponNew = true; renderCoupons(); });
    box.appendChild(add);
  }

  /* ---------- مفاتيح الدخول وقت "قريباً" (accessKeys/{المفتاح}) ---------- */
  let keys = null;
  async function loadKeys() {
    keys = [];
    try {
      const snap = await db.collection("accessKeys").get();
      snap.forEach((d) => keys.push({ id: d.id, ...(d.data() || {}) }));
      // ترتيب ثابت بالمفتاح نفسه: تعديل الاسم أو أي خانة مش بينقل الصف من مكانه
      keys.sort((a, b) => String(a.id).localeCompare(String(b.id)));
    } catch (e) { console.warn("keys load", e); keys = null; }
  }
  function genKey() {
    const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    const b = new Uint8Array(10); crypto.getRandomValues(b);
    return "K-" + Array.from(b, (x) => A[x % A.length]).join("");
  }
  async function renderKeys() {
    const host = $("off-keys") || view;
    host.textContent = "";
    const box = el("div", "off-card");
    box.id = "catKeys";
    host.appendChild(box);
    if (!keys) await loadKeys();
    box.textContent = "";
    box.appendChild(el("div", "sec-title", "مفاتيح الدخول (وقت صفحة قريباً)"));
    box.appendChild(el("p", "cat-hint", "اللي معاه مفتاح شغال بيدوس \"عندك مفتاح؟\" في صفحة قريباً ويدخل الستور. التعطيل بيطبق في ثواني لأن الموقع بيتأكد من المفتاح كل مرة بيفتح. تنبيه: ده بيخبّي الستور عن الزوار العاديين بس مش حماية قوية ضد شخص تقني، فاستخدمه للفريق والمقربين."));
    if (keys === null) { box.appendChild(el("div", "empty", "مقدرناش نحمّل المفاتيح. اتأكد إن قواعد Firestore الجديدة (accessKeys) متنشورة.")); return; }
    keys.forEach((k) => {
      const card = el("div", "cp-card");
      const r = el("div", "cp-row");
      const code = el("strong", "", k.id); code.style.direction = "ltr"; code.style.letterSpacing = "1px";
      const label = el("input"); label.type = "text"; label.value = k.label || ""; label.placeholder = "اسم صاحب المفتاح"; label.maxLength = 40;
      const st = el("span", "", k.active === true ? "شغال" : "متوقف"); st.style.fontWeight = "800"; st.style.color = k.active === true ? "#5c5" : "#e66";
      const msg = el("small", "");
      const save = el("button", "", "حفظ الاسم"); save.type = "button";
      const tog = el("button", "", k.active === true ? "إيقاف" : "تشغيل"); tog.type = "button";
      const copy = el("button", "", "نسخ"); copy.type = "button";
      const del = el("button", "cp-del", "حذف"); del.type = "button";
      copy.addEventListener("click", () => { if (navigator.clipboard) navigator.clipboard.writeText(k.id).then(() => { msg.textContent = "اتنسخ"; }, () => {}); });
      save.addEventListener("click", async () => { try { await db.collection("accessKeys").doc(k.id).set({ label: label.value.trim().slice(0, 40) }, { merge: true }); msg.textContent = "اتحفظ"; } catch (e) { msg.textContent = "مقدرناش نحفظ"; } });
      tog.addEventListener("click", async () => { try { await db.collection("accessKeys").doc(k.id).set({ active: k.active !== true }, { merge: true }); await loadKeys(); renderKeys(); } catch (e) { msg.textContent = "مقدرناش نحفظ"; } });
      del.addEventListener("click", async () => { if (!confirm("حذف المفتاح " + k.id + "؟")) return; try { await db.collection("accessKeys").doc(k.id).delete(); await loadKeys(); renderKeys(); } catch (e) { msg.textContent = "مقدرناش نحذف"; } });
      r.append(code, label, st, save, tog, copy, del, msg);
      card.appendChild(r);
      box.appendChild(card);
    });
    const nr = el("div", "cp-row");
    const nl = el("input"); nl.type = "text"; nl.placeholder = "اسم صاحب المفتاح الجديد"; nl.maxLength = 40;
    const add = el("button", "", "+ مفتاح جديد"); add.type = "button";
    const nmsg = el("small", "");
    add.addEventListener("click", async () => {
      const id = genKey();
      try { await db.collection("accessKeys").doc(id).set({ label: nl.value.trim().slice(0, 40), active: true, createdAt: firebase.firestore.FieldValue.serverTimestamp() }); await loadKeys(); renderKeys(); }
      catch (e) { nmsg.textContent = "مقدرناش ننشئ. اتأكد إن قواعد Firestore الجديدة متنشورة."; }
    });
    nr.append(nl, add, nmsg);
    box.appendChild(nr);
  }

  /* ---------- بيانات التجار القانونية (merchants/{kollo|malath|dorra}) ---------- */
  const MERCH = [["kollo", "كلو بحسابو"], ["malath", "ملاذ"], ["dorra", "درة"]];
  const MFIELDS = [["legalName", "الاسم القانوني"], ["address", "العنوان"], ["phone", "التليفون"], ["email", "البريد الإلكتروني"], ["commercialRegister", "رقم السجل التجاري"], ["taxCard", "رقم البطاقة الضريبية"]];
  async function renderMerchants() {
    const host = $("off-keys") || view;
    const old = $("catMerch");
    if (old) old.remove();
    const box = el("div", "off-card");
    box.id = "catMerch";
    host.appendChild(box);
    box.appendChild(el("div", "sec-title", "بيانات البائعين القانونية"));
    box.appendChild(el("p", "cat-hint", "الاسم القانوني والعنوان والسجل التجاري والبطاقة الضريبية. اللي بتكتبه هنا بيظهر لأي زائر في أسفل الموقع وصفحتي الخصوصية والاسترجاع، فاكتب بس اللي عايز يبقى معلن (ما تكتبش رقم قومي ولا بيانات شخصية). الخانة الفاضية مش بتظهر."));
    let snap = null;
    try { snap = await db.collection("merchants").get(); } catch (e) { box.appendChild(el("div", "empty", "مقدرناش نحمّل البيانات. اتأكد إن قواعد Firestore الجديدة (merchants) متنشورة.")); return; }
    MERCH.forEach(([id, nm]) => {
      const d = snap.docs.find((x) => x.id === id);
      const v = d ? d.data() || {} : {};
      const card = el("div", "cp-card");
      card.appendChild(el("strong", "", nm));
      const inputs = {};
      MFIELDS.forEach(([k, l]) => {
        const r = el("div", "cp-row");
        const lab = el("span", "cp-label", l);
        const inp = el("input"); inp.type = "text"; inp.value = v[k] || ""; inp.maxLength = 200; inp.style.width = "min(420px, 100%)";
        if (k === "phone" || k === "email" || k === "commercialRegister" || k === "taxCard") inp.dir = "ltr";
        inputs[k] = inp; r.append(lab, inp); card.appendChild(r);
      });
      const bar = el("div", "cp-row");
      const save = el("button", "", "حفظ"); save.type = "button";
      const msg = el("small", "");
      save.addEventListener("click", async () => {
        const data = { updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
        MFIELDS.forEach(([k]) => { data[k] = inputs[k].value.trim().slice(0, 200); });
        try { await db.collection("merchants").doc(id).set(data); msg.textContent = "اتحفظ ✓"; } catch (e) { msg.textContent = "مقدرناش نحفظ. اتأكد إن القواعد الجديدة متنشورة."; }
      });
      bar.append(save, msg); card.appendChild(bar);
      box.appendChild(card);
    });
  }

  /* ---------- التحميل ---------- */
  async function load() {
    try {
      const [catSnap, banSnap] = await Promise.all([
        db.collection("catalog").get(),
        db.collection("siteBanners").get()
      ]);
      edits = {};
      const customList = [];
      catSnap.forEach((d) => {
        const v = d.data() || {};
        if (v.custom === true) { const c = customFromDoc(d.id, v); if (c) customList.push(c); }
        const e = {};
        if (Number(v.price) > 0) e.price = Number(v.price);
        if (Number(v.cost) > 0) e.cost = Number(v.cost);
        if (typeof v.oldPrice === "number" && v.oldPrice >= 0) e.oldPrice = v.oldPrice;
        if (Number(v.offerPercent) > 0) e.offerPercent = Number(v.offerPercent);
        if (typeof v.inOffers === "boolean") e.inOffers = v.inOffers;
        if (typeof v.inBest === "boolean") e.inBest = v.inBest;
        if (typeof v.details === "string" && v.details.trim()) e.details = v.details;
        if (typeof v.detailsEn === "string" && v.detailsEn.trim()) e.detailsEn = v.detailsEn;
        if (Array.isArray(v.sizes) && v.sizes.length) e.sizes = v.sizes.join(", ");
        if (typeof v.priceEst === "boolean") e.priceEst = v.priceEst;
        if (v.upsell && typeof v.upsell === "object" && v.upsell.productId != null) {
          e.upsell = { productId: String(v.upsell.productId), text: String(v.upsell.text || "").slice(0, 120), enabled: v.upsell.enabled !== false };
        }
        if (Array.isArray(v.sizeList) && v.sizeList.length) e.sizeList = normSizeList(v.sizeList).filter((x) => x.label);
        if (Array.isArray(v.flavours) && v.flavours.length) e.flavours = normFlavourList(v.flavours);
        if (Array.isArray(v.variants) && v.variants.length && !e.sizeList && !e.flavours) {
          const legacy = splitLegacy(v.variants);
          if (legacy.sizes.length) e.sizeList = legacy.sizes.filter((x) => x.label);
          if (legacy.flavours.length) e.flavours = legacy.flavours;
        }
        edits[d.id] = e;
      });
      syncCustom(customList);
      banners = [];
      banSnap.forEach((d) => {
        const v = d.data() || {};
        banners.push({ id: d.id, store: v.store === "malath" ? "malath" : "kollo", title: v.title || "", text: v.text || "", cta: v.cta || "", image: v.image || "", link: v.link || "", style: v.style || "", color: v.color || "", active: v.active !== false });
      });
    } catch (e) {
      console.warn("catalog load", e);
    }
    render();
    paintPricingTab();
  }

  firebase.auth().onAuthStateChanged((u) => {
    isAdmin = !!u && Array.isArray(ADMIN_UIDS) && ADMIN_UIDS.includes(u.uid);
    if (isAdmin && !started) { started = true; load(); }
  });

  /* ---------- أسعار مبدئية: كل سعر لسه تقديري في مكان واحد ---------- */
  // العلامة في الداتا نفسها: variants[].est = true (في products.js) أو priceEst = true للمنتج من غير أحجام.
  // لما السعر يتحفظ من هنا (أو من تبويب المنتجات) العلامة بتتشال وبيختفي من القايمة.
  function pricingRows() {
    const out = [];
    (typeof PRODUCTS === "undefined" ? [] : PRODUCTS).forEach((p) => {
      const st = rowState(p);
      const vs = (st.sizeList || []).filter((v) => v && v.label && Number(v.price) > 0);
      if (vs.length) {
        vs.forEach((v, idx) => { if (v.est === true) out.push({ p, v, idx, vs, price: Number(v.price) }); });
      } else if (st.priceEst === true) {
        out.push({ p, v: null, idx: -1, vs: [], price: st.price > 0 ? st.price : Number(p.price) || 0 });
      }
    });
    return out;
  }
  function whereOf(p) {
    const c = (typeof CATEGORIES !== "undefined" ? CATEGORIES : []).find((x) => x.id === p.category);
    const cat = c ? c.name : p.category;
    const st = p.category === "grocery" && (p.supplier === "malath" || !p.supplier) ? "كلو وملاذ" : (storeOf(p) === "malath" ? "ملاذ" : "كلو");
    return cat + " · " + st + ((p.brand || p.vendor) ? " · صفحة البراند" : "");
  }
  async function savePricingRow(r, price) {
    const p = r.p, id = String(p.id);
    const st = rowState(p);
    const base = { store: storeOf(p), updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
    let next;
    if (r.v) {
      const vs = r.vs.map((v, i) => ({
        label: String(v.label).slice(0, 20),
        price: i === r.idx ? price : Math.round(Number(v.price) || 0),
        image: typeof v.image === "string" && /^images\/[A-Za-z0-9_.\-\/]+$/.test(v.image) ? v.image : "",
        est: i === r.idx ? false : v.est === true,
        inStock: v.inStock !== false
      }));
      await db.collection("catalog").doc(id).set(Object.assign(base, {
        sizeList: vs, price: Math.min.apply(null, vs.map((v) => v.price))
      }), { merge: true });
      next = Object.assign({}, st, { sizeList: vs, price: Math.min.apply(null, vs.map((v) => v.price)) });
    } else {
      await db.collection("catalog").doc(id).set(Object.assign(base, { price: price, priceEst: false }), { merge: true });
      next = Object.assign({}, st, { price: price, priceEst: false });
    }
    edits[id] = next;
  }
  function renderPricing() {
    const box = $("pricingView");
    if (!box) return;
    box.textContent = "";
    if (!isAdmin) { box.appendChild(el("div", "empty", "الصفحة دي للأدمن بس.")); return; }
    const rows = pricingRows();
    const head = el("div", "cat-head");
    head.appendChild(el("h2", "cat-title", "أسعار مبدئية"));
    const cnt = el("p", "pe-count", rows.length ? `فاضل ${rows.length} سعر مبدئي` : "كل الأسعار اتظبطت ✓");
    head.appendChild(cnt);
    head.appendChild(el("p", "cat-sub", "دي أسعار تقديرية حطيناها مؤقتاً. اكتب السعر الحقيقي ودوس حفظ، والسطر بيختفي. لو السعر المبدئي صح، دوس حفظ بنفس الرقم."));
    box.appendChild(head);
    if (!rows.length) return;
    const wrap = el("div", "pe-wrap");
    const hr = el("div", "pe-row pe-head");
    ["البراند", "المنتج", "الحجم / النكهة", "السعر المبدئي", "السعر الحقيقي", "بيظهر فين", ""].forEach((t) => hr.appendChild(el("div", "pe-c", t)));
    wrap.appendChild(hr);
    rows.forEach((r) => {
      const row = el("div", "pe-row");
      row.appendChild(el("div", "pe-c pe-brand", r.p.brand || r.p.vendor || "—"));
      row.appendChild(el("div", "pe-c pe-name", r.p.name));
      row.appendChild(el("div", "pe-c", r.v ? r.v.label : "سعر واحد"));
      row.appendChild(el("div", "pe-c pe-old", money(r.price)));
      const ic = el("div", "pe-c");
      const inp = el("input", "pr-in");
      inp.type = "number"; inp.min = "1"; inp.step = "1"; inp.value = r.price;
      inp.setAttribute("aria-label", "السعر الحقيقي");
      ic.appendChild(inp);
      row.appendChild(ic);
      row.appendChild(el("div", "pe-c pe-where", whereOf(r.p)));
      const bc = el("div", "pe-c");
      const b = el("button", "btn btn-main pe-save", "حفظ");
      b.type = "button";
      const err = el("small", "pe-err", "");
      b.addEventListener("click", async () => {
        const price = Math.round(Number(inp.value) || 0);
        if (!(price > 0)) { err.textContent = "اكتب سعر أكبر من صفر"; return; }
        err.textContent = ""; b.disabled = true; b.textContent = "...";
        try { await savePricingRow(r, price); renderPricing(); }
        catch (e) {
          console.warn("pricing save", e);
          b.disabled = false; b.textContent = "حفظ";
          err.textContent = e && e.code === "permission-denied" ? "مش مسموح بالحفظ، انشر قواعد Firestore الأول." : "مقدرناش نحفظ، جرب تاني.";
        }
      });
      inp.addEventListener("keydown", (ev) => { if (ev.key === "Enter") b.click(); });
      bc.append(b, err);
      row.appendChild(bc);
      wrap.appendChild(row);
    });
    box.appendChild(wrap);
  }
  function pricingCount() { return pricingRows().length; }
  function paintPricingTab() {
    const t = document.querySelector('#tabs [data-tab="pricing"]');
    if (!t) return;
    const n = pricingCount();
    t.textContent = n ? `أسعار مبدئية (${n})` : "أسعار مبدئية";
  }

  window.KOLLO_ADMIN_CATALOG = {
    show: () => { if (isAdmin) render(); },
    showOffers: () => { if (isAdmin) renderOffers(); },
    showPricing: () => { if (isAdmin) renderPricing(); },
    refresh: () => { if (isAdmin) load(); }
  };
})();
