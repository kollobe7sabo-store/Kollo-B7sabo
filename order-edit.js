// ============================================================
//  تعديل الطلب — كلو بحسابو
//  نافذة واحدة بتتستخدم في مكانين:
//    1) عند العميل في "حسابي" — بس طول ما الطلب حالته "جديد"
//    2) عند الأدمن في لوحة الطلبات — أي طلب وفي أي حالة
//  بتعدّل الأصناف (زيادة/تقليل/حذف/إضافة) وبيانات التوصيل، وبتحسب الإجمالي من أول وجديد.
//  الحفظ نفسه بيتعمل من الصفحة اللي فتحت النافذة (save)، فالموديول ده مش بيعرف Firebase.
// ============================================================
(function () {
  "use strict";

  const SLOTS = typeof FREE_SLOTS !== "undefined" ? FREE_SLOTS : null;
  const pad2 = (n) => (n < 10 ? "0" : "") + n;
  // الترجمة من lang.js (وضع AR/EN)
  const T = (t) => (typeof window.KOLLO_T === "function" ? window.KOLLO_T(t) : t);
  const isEN = () => typeof window.KOLLO_LANG === "function" && window.KOLLO_LANG() === "en";
  const money = (n) => `${Number(n || 0).toLocaleString("en-US")} ${isEN() ? "EGP" : "ج"}`;
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };

  /* ---------- سعر الحجم: من الكتالوج لو موجود، وإلا السعر اللي في الطلب ---------- */
  function priceOf(p, size, fallback) {
    if (!p) return Number(fallback) || 0;
    if (Array.isArray(p.sizeList) && p.sizeList.length) {
      const s = p.sizeList.find((x) => x.name === size);
      if (s && typeof s.price === "number") return s.price;
      if (typeof p.sizeList[0].price === "number") return p.sizeList[0].price;
    }
    if (typeof p.price === "number") return p.price;
    return Number(fallback) || 0;
  }
  const sizesOf = (p) => (p && Array.isArray(p.sizeList) && p.sizeList.length ? p.sizeList.map((s) => s.name) : []);
  const flavoursOf = (p) => (p && Array.isArray(p.flavours) ? p.flavours.slice() : []);
  const findProduct = (id) => (typeof PRODUCTS !== "undefined" ? PRODUCTS.find((x) => x.id === id) : null);

  /* ---------- مواعيد التوصيل (نفس قاعدة صفحة الطلب) ---------- */
  function upcomingSlots() {
    if (!SLOTS || !Array.isArray(SLOTS.times) || !SLOTS.times.length) return [];
    const now = new Date();
    const times = SLOTS.times.slice().sort();
    const out = [];
    for (let day = 0; day < 3 && out.length < 3; day++) {
      times.forEach((t) => {
        const parts = t.split(":");
        const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, Number(parts[0]), Number(parts[1]));
        if (at - now >= (SLOTS.leadMinutes || 0) * 60000) out.push(at);
      });
    }
    return out.slice(0, 3);
  }
  const slotKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  function slotLabel(d) {
    const today = new Date();
    const diff = Math.round(
      (new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000
    );
    const day = diff === 0 ? T("اليوم") : diff === 1 ? T("بكرة") : `${d.getDate()}/${d.getMonth() + 1}`;
    const h = d.getHours();
    const hh = h % 12 || 12;
    return isEN() ? `${day} at ${hh} ${h < 12 ? "AM" : "PM"}` : `${day} الساعة ${hh} ${h < 12 ? "صباحاً" : "مساءً"}`;
  }
  // نفس اللابل بالعربي دايمًا — بيتخزن في الطلب، فلازم يفضل عربي حتى لو الواجهة إنجليزي
  function slotLabelAr(d) {
    const today = new Date();
    const diff = Math.round(
      (new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000
    );
    const day = diff === 0 ? "اليوم" : diff === 1 ? "بكرة" : `${d.getDate()}/${d.getMonth() + 1}`;
    const h = d.getHours();
    return `${day} الساعة ${h % 12 || 12} ${h < 12 ? "صباحاً" : "مساءً"}`;
  }
  const isSlotArea = (area) => !!SLOTS && Array.isArray(SLOTS.areas) && SLOTS.areas.indexOf(area) !== -1;

  /* ---------- الستايل (بيتحقن مرة واحدة) ---------- */
  const CSS = `
.oe-ovl{position:fixed;inset:0;background:rgba(20,28,24,.55);z-index:2147483000;display:flex;align-items:flex-end;justify-content:center}
.oe-panel{background:#F7F5F0;color:#26352F;width:100%;max-width:520px;max-height:92vh;border-radius:18px 18px 0 0;display:flex;flex-direction:column;box-shadow:0 -8px 30px rgba(0,0,0,.25);font-family:var(--font,Cairo,system-ui,sans-serif)}
.oe-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid #e3ded3}
.oe-head h3{margin:0;font-size:1.05rem;font-weight:800}
.oe-x{background:transparent;border:0;font-size:1.2rem;line-height:1;padding:6px 8px;border-radius:10px;cursor:pointer;color:#26352F}
.oe-body{overflow:auto;padding:14px 16px 4px;flex:1}
.oe-sec{font-weight:800;font-size:.92rem;margin:14px 0 8px;color:#dc661f}
.oe-sec:first-child{margin-top:0}
.oe-row{background:#fff;border:1px solid #e3ded3;border-radius:12px;padding:10px 12px;margin-bottom:8px}
.oe-row-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
.oe-name{font-weight:700;font-size:.94rem;line-height:1.5}
.oe-price{font-size:.82rem;color:#6b756f;margin-top:2px}
.oe-del{background:transparent;border:0;color:#c0392b;font-size:1rem;cursor:pointer;padding:2px 6px;border-radius:8px}
.oe-opts{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.oe-opts select{flex:1;min-width:120px;font:inherit;font-size:.86rem;padding:7px 8px;border:1px solid #e3ded3;border-radius:9px;background:#fff;color:#26352F}
.oe-qty{display:inline-flex;align-items:center;gap:0;border:1px solid #e3ded3;border-radius:9px;overflow:hidden;background:#fff}
.oe-qty button{width:34px;height:34px;border:0;background:#F7F5F0;font-size:1.1rem;font-weight:800;cursor:pointer;color:#26352F}
.oe-qty span{min-width:34px;text-align:center;font-weight:800;font-size:.92rem}
.oe-qty button:disabled{opacity:.4;cursor:default}
.oe-add input,.oe-field input,.oe-field select,.oe-field textarea{width:100%;font:inherit;font-size:.9rem;padding:10px 12px;border:1px solid #e3ded3;border-radius:10px;background:#fff;color:#26352F;box-sizing:border-box}
.oe-field{display:block;margin-bottom:10px}
.oe-field span{display:block;font-size:.82rem;font-weight:700;color:#6b756f;margin-bottom:5px}
.oe-results{margin-top:6px}
.oe-res{display:flex;justify-content:space-between;gap:8px;width:100%;text-align:right;background:#fff;border:1px solid #e3ded3;border-radius:10px;padding:9px 11px;margin-bottom:6px;font:inherit;font-size:.88rem;cursor:pointer;color:#26352F}
.oe-res b{font-weight:800;color:#dc661f}
.oe-empty{font-size:.85rem;color:#6b756f;padding:6px 0}
.oe-sum{background:#fff;border:1px solid #e3ded3;border-radius:12px;padding:10px 12px;margin-top:6px}
.oe-sum div{display:flex;justify-content:space-between;font-size:.9rem;padding:3px 0}
.oe-sum .oe-total{font-weight:800;font-size:1rem;border-top:1px dashed #e3ded3;margin-top:6px;padding-top:8px}
.oe-err{color:#c0392b;font-size:.86rem;font-weight:700;padding:6px 0 0}
.oe-foot{display:flex;gap:10px;padding:12px 16px 16px;border-top:1px solid #e3ded3;background:#F7F5F0}
.oe-foot button{flex:1;font:inherit;font-weight:800;padding:12px;border-radius:12px;cursor:pointer;border:0}
.oe-save{background:#26352F;color:#F7F5F0}
.oe-save[disabled]{opacity:.6;cursor:default}
.oe-cancel{background:#fff;color:#26352F;border:1px solid #e3ded3!important}
@media (min-width:560px){.oe-ovl{align-items:center}.oe-panel{border-radius:18px}}
`;
  function injectCSS() {
    if (document.getElementById("oe-css")) return;
    const st = document.createElement("style");
    st.id = "oe-css";
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ---------- النافذة ---------- */
  function open(opts) {
    const order = opts.order || {};
    const isAdmin = !!opts.admin;
    const save = opts.save;
    if (typeof save !== "function") return;
    injectCSS();

    // نسخة شغل مستقلة عن الطلب الأصلي
    const items = (Array.isArray(order.items) ? order.items : []).map((i) => ({
      id: i.id, name: i.name || "", size: i.size || "", flavour: i.flavour || "",
      qty: Math.max(1, Number(i.qty) || 1), price: Number(i.price) || 0, vendor: i.vendor || ""
    }));
    const itemsBefore = items.map((i) => Object.assign({}, i));
    const origDeliveryFree = !!order.deliveryFree || Number(order.delivery) === 0;
    const state = {
      area: order.area || "",
      slot: order.slotText && order.slotText.indexOf("توصيل سريع") === -1 ? "__keep" : "asap",
      phone: order.phone || "",
      notes: order.notes || ""
    };

    const ovl = el("div", "oe-ovl");
    const panel = el("div", "oe-panel");
    const head = el("div", "oe-head");
    head.appendChild(el("h3", "", T(isAdmin ? "تعديل الطلب (أدمن)" : "تعديل الطلب")));
    const x = el("button", "oe-x", "✕");
    x.type = "button";
    x.setAttribute("aria-label", T("إغلاق"));
    head.appendChild(x);
    panel.appendChild(head);

    const body = el("div", "oe-body");
    panel.appendChild(body);
    const foot = el("div", "oe-foot");
    const cancel = el("button", "oe-cancel", T("إلغاء"));
    cancel.type = "button";
    const saveBtn = el("button", "oe-save", T("حفظ التعديل"));
    saveBtn.type = "button";
    foot.appendChild(cancel);
    foot.appendChild(saveBtn);
    panel.appendChild(foot);
    ovl.appendChild(panel);

    const onLang = () => { if (document.body.contains(ovl)) draw(); };
    function close() {
      ovl.remove();
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("kollo-lang", onLang);
    }
    function onKey(e) { if (e.key === "Escape") close(); }
    x.addEventListener("click", close);
    cancel.addEventListener("click", close);
    ovl.addEventListener("click", (e) => { if (e.target === ovl) close(); });
    document.addEventListener("keydown", onKey);
    window.addEventListener("kollo-lang", onLang);

    /* ---------- حساب الإجمالي ---------- */
    function totals() {
      const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
      const discount = Math.min(Number(order.discount) || 0, subtotal);
      const freeSlot = state.slot !== "asap" && state.slot !== "__keep";
      // التوصيل اللي العميل دفعه وقت الطلب زي ما هو (شريحة المسافة 15/20/25) —
      // بنرجع للسعر العادي بس لو الطلب القديم مالوش قيمة توصيل محفوظة.
      const od = Number(order.delivery);
      const delivery = !items.length ? 0 : freeSlot || origDeliveryFree ? 0 : (isFinite(od) ? od : Number(STORE && STORE.deliveryFee) || 0);
      // دعم الطلبة محفوظ على الطلب زي ما هو — بيتحسب في الإجمالي بس، مش منتجات ولا توصيل
      const donation = !items.length ? 0 : Number(order.donation) || 0;
      return { subtotal, discount, donation, delivery, total: subtotal - discount + delivery + donation };
    }

    function draw() {
      body.textContent = "";

      // ----- الأصناف -----
      body.appendChild(el("div", "oe-sec", T("الأصناف")));
      if (!items.length) body.appendChild(el("div", "oe-empty", T("مفيش أصناف. ضيف منتج من تحت.")));
      items.forEach((it, idx) => {
        const p = findProduct(it.id);
        const row = el("div", "oe-row");
        const top = el("div", "oe-row-top");
        const left = el("div", "");
        left.appendChild(el("div", "oe-name", it.name || T("منتج")));
        left.appendChild(el("div", "oe-price", isEN()
          ? `${Number(it.price).toLocaleString("en-US")} × ${it.qty} = ${money(it.price * it.qty)}`
          : `${money(it.price)} × ${it.qty} = ${money(it.price * it.qty)}`));
        top.appendChild(left);
        const del = el("button", "oe-del", T("حذف"));
        del.type = "button";
        del.setAttribute("aria-label", T("حذف") + " " + (it.name || ""));
        del.addEventListener("click", () => { items.splice(idx, 1); draw(); });
        top.appendChild(del);
        row.appendChild(top);

        const opts2 = el("div", "oe-opts");
        const sz = sizesOf(p);
        if (sz.length > 1) {
          const sel = document.createElement("select");
          sel.setAttribute("aria-label", T("الحجم"));
          sz.forEach((s) => {
            const o = el("option", "", s);
            o.value = s;
            if (s === it.size) o.selected = true;
            sel.appendChild(o);
          });
          sel.addEventListener("change", () => { it.size = sel.value; it.price = priceOf(p, it.size, it.price); draw(); });
          opts2.appendChild(sel);
        }
        const fl = flavoursOf(p);
        if (fl.length > 1) {
          const sel2 = document.createElement("select");
          sel2.setAttribute("aria-label", T("النكهة"));
          fl.forEach((s) => {
            const o = el("option", "", s);
            o.value = s;
            if (s === it.flavour) o.selected = true;
            sel2.appendChild(o);
          });
          sel2.addEventListener("change", () => { it.flavour = sel2.value; draw(); });
          opts2.appendChild(sel2);
        }
        const qty = el("div", "oe-qty");
        const minus = el("button", "", "−");
        minus.type = "button";
        minus.setAttribute("aria-label", T("تقليل"));
        if (it.qty <= 1) minus.disabled = true;
        minus.addEventListener("click", () => { if (it.qty > 1) { it.qty--; draw(); } });
        const plus = el("button", "", "+");
        plus.type = "button";
        plus.setAttribute("aria-label", T("زيادة"));
        plus.addEventListener("click", () => { it.qty++; draw(); });
        qty.appendChild(minus);
        qty.appendChild(el("span", "", String(it.qty)));
        qty.appendChild(plus);
        opts2.appendChild(qty);
        if (opts2.children.length) row.appendChild(opts2);
        body.appendChild(row);
      });

      // ----- إضافة صنف -----
      const addBox = el("div", "oe-add");
      const inp = document.createElement("input");
      inp.type = "search";
      inp.placeholder = T("دوّر على منتج تضيفه...");
      inp.setAttribute("aria-label", T("بحث عن منتج"));
      addBox.appendChild(inp);
      const results = el("div", "oe-results");
      addBox.appendChild(results);
      body.appendChild(addBox);
      const drawResults = () => {
        results.textContent = "";
        const q = inp.value.trim();
        if (q.length < 2) return;
        if (typeof PRODUCTS === "undefined") return;
        const hits = PRODUCTS.filter((p) => p.name && p.name.indexOf(q) !== -1).slice(0, 8);
        if (!hits.length) { results.appendChild(el("div", "oe-empty", T("مفيش منتج بالاسم ده."))); return; }
        hits.forEach((p) => {
          const b = el("button", "oe-res");
          b.type = "button";
          const nm = el("span", "", p.name);
          const pr = el("b", "", money(priceOf(p, sizesOf(p)[0], p.price)));
          b.appendChild(nm);
          b.appendChild(pr);
          b.addEventListener("click", () => {
            const sz = sizesOf(p);
            items.push({
              id: p.id, name: p.name, size: sz.length ? sz[0] : "", flavour: flavoursOf(p)[0] || "",
              qty: 1, price: priceOf(p, sz.length ? sz[0] : "", p.price), vendor: p.vendor || ""
            });
            draw();
          });
          results.appendChild(b);
        });
      };
      inp.addEventListener("input", drawResults);

      // ----- بيانات التوصيل -----
      body.appendChild(el("div", "oe-sec", T("بيانات التوصيل")));

      const areaF = el("label", "oe-field");
      areaF.appendChild(el("span", "", T("المنطقة")));
      const areaSel = document.createElement("select");
      const areas = (typeof STORE !== "undefined" && Array.isArray(STORE.areas) ? STORE.areas : []).slice();
      if (state.area && areas.indexOf(state.area) === -1) areas.unshift(state.area);
      const emptyOpt = el("option", "", T("اختار المنطقة"));
      emptyOpt.value = "";
      areaSel.appendChild(emptyOpt);
      areas.forEach((a) => {
        const o = el("option", "", a);
        o.value = a;
        if (a === state.area) o.selected = true;
        areaSel.appendChild(o);
      });
      areaSel.addEventListener("change", () => { state.area = areaSel.value; draw(); });
      areaF.appendChild(areaSel);
      body.appendChild(areaF);

      if (isSlotArea(state.area)) {
        const slotF = el("label", "oe-field");
        slotF.appendChild(el("span", "", T("ميعاد التوصيل")));
        const slotSel = document.createElement("select");
        const keep = el("option", "", order.slotText ? T(order.slotText) + " (" + T("زي ما هو") + ")" : T("زي ما هو"));
        keep.value = "__keep";
        slotSel.appendChild(keep);
        upcomingSlots().forEach((d) => {
          const o = el("option", "", `${slotLabel(d)} (${T("توصيل مجاني")})`);
          o.value = slotKey(d);
          slotSel.appendChild(o);
        });
        const asap = el("option", "", T("توصيل سريع (رسوم التوصيل العادية)"));
        asap.value = "asap";
        slotSel.appendChild(asap);
        slotSel.value = state.slot;
        slotSel.addEventListener("change", () => { state.slot = slotSel.value; draw(); });
        slotF.appendChild(slotSel);
        body.appendChild(slotF);
      }

      const phoneF = el("label", "oe-field");
      phoneF.appendChild(el("span", "", T("الموبايل")));
      const phoneInp = document.createElement("input");
      phoneInp.type = "tel";
      phoneInp.inputMode = "numeric";
      phoneInp.value = state.phone;
      phoneInp.addEventListener("input", () => { state.phone = phoneInp.value; });
      phoneF.appendChild(phoneInp);
      body.appendChild(phoneF);

      const notesF = el("label", "oe-field");
      notesF.appendChild(el("span", "", T("ملاحظات (اختياري)")));
      const notesInp = document.createElement("textarea");
      notesInp.rows = 2;
      notesInp.value = state.notes;
      notesInp.addEventListener("input", () => { state.notes = notesInp.value; });
      notesF.appendChild(notesInp);
      body.appendChild(notesF);

      // ----- الإجمالي -----
      const t = totals();
      const sum = el("div", "oe-sum");
      const line = (k, v, cls) => { const d = el("div", cls || ""); d.appendChild(el("span", "", k)); d.appendChild(el("span", "", v)); return d; };
      sum.appendChild(line(T("المجموع"), money(t.subtotal)));
      if (t.discount > 0) sum.appendChild(line(T("الخصم"), "− " + money(t.discount)));
      sum.appendChild(line(T("التوصيل"), t.delivery === 0 ? T("مجاني") : money(t.delivery)));
      if (t.donation > 0) sum.appendChild(line(T("دعم الطلبة"), money(t.donation)));
      sum.appendChild(line(T("الإجمالي"), money(t.total), "oe-total"));
      body.appendChild(sum);
    }

    /* ---------- الحفظ ---------- */
    saveBtn.addEventListener("click", async () => {
      const errBox = panel.querySelector(".oe-err");
      if (errBox) errBox.remove();
      const fail = (msg) => {
        const e = el("div", "oe-err", msg);
        panel.querySelector(".oe-foot").before(e);
      };
      if (!items.length) return fail(T("الطلب لازم يبقى فيه صنف واحد على الأقل."));
      if (!/^01[0-9]{9}$/.test(String(state.phone).trim())) return fail(T("رقم الموبايل لازم يبقى 11 رقم ويبدأ بـ 01."));
      if (!state.area) return fail(T("اختار المنطقة."));
      const t = totals();
      const freeSlot = state.slot !== "asap" && state.slot !== "__keep";
      const slotText = freeSlot
        ? (upcomingSlots().find((d) => slotKey(d) === state.slot) ? slotLabelAr(upcomingSlots().find((d) => slotKey(d) === state.slot)) + " (توصيل مجاني)" : (order.slotText || ""))
        : state.slot === "asap" ? "توصيل سريع" : (order.slotText || "");
      const patch = {
        items: items.map((i) => ({ id: i.id, name: i.name, size: i.size, flavour: i.flavour, qty: i.qty, price: i.price, vendor: i.vendor })),
        subtotal: t.subtotal,
        discount: t.discount,
        delivery: t.delivery,
        deliveryFree: t.delivery === 0,
        total: t.total,
        area: state.area,
        phone: String(state.phone).trim(),
        notes: String(state.notes || "").slice(0, 500),
        slotText: slotText,
        editCount: (Number(order.editCount) || 0) + 1,
        lastEdit: { by: isAdmin ? "admin" : "customer", atMs: Date.now(), itemsBefore: itemsBefore }
      };
      // لو رقم الواتساب كان زي الموبايل القديم، بنحدّثه معاه عشان يفضلوا واحد
      if (order.whatsapp && order.whatsapp === order.phone) patch.whatsapp = patch.phone;

      saveBtn.disabled = true;
      saveBtn.textContent = T("بنحفظ...");
      try {
        await save(patch);
        close();
        if (typeof opts.onSaved === "function") opts.onSaved(patch);
      } catch (err) {
        console.warn("Kollo: تعديل الطلب", err);
        saveBtn.disabled = false;
        saveBtn.textContent = T("حفظ التعديل");
        fail(T("مقدرناش نحفظ التعديل. جرّب تاني، ولو كملت كلّمنا."));
      }
    });

    draw();
    document.body.appendChild(ovl);
  }

  window.KOLLO_ORDER_EDIT = { open: open };
})();
