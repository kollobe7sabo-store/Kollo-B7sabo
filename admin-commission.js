// ============================================================
//  عمولة المتاجر الشريكة (ملاذ) — كلو بحسابو
//  تبويب "عمولة ملاذ" في الأدمن: لكل منتج بتدخل
//    (أ) سعر التكلفة (سعر ملاذ ليك)   (ب) نسبتك %
//  والنظام بيحسب: هامش ملاذ (سعر البيع - التكلفة)، وعمولتك بالجنيه للقطعة،
//  وبيجمعها على الطلبات في الإحصائيات. الأرقام بتتحفظ في قاعدة البيانات (للأدمن بس).
//  النسبة المقترحة حسب نوع المنتج (COMMISSION_DEFAULTS في products.js) وتقدر تغيّرها لكل منتج.
// ============================================================
(function () {
  "use strict";
  if (typeof firebaseConfig === "undefined" || !firebaseConfig.apiKey || firebaseConfig.apiKey === "PASTE_HERE") return;
  if (typeof STORES === "undefined" || !STORES.length) return;

  const $ = (id) => document.getElementById(id);
  const db = firebase.firestore();
  const money = (n) => `${(Math.round(Number(n || 0) * 100) / 100).toLocaleString("en-US")} ج`;
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const DEF = typeof COMMISSION_DEFAULTS !== "undefined" ? COMMISSION_DEFAULTS : {};
  const KINDS = typeof COMMISSION_KINDS !== "undefined" ? COMMISSION_KINDS : {};

  let saved = {};      // { pid: {cost, pct} }
  let loaded = false;

  const storeOfProduct = (p) => STORES.find((s) => s.id === p.store);
  const partnerProducts = () => PRODUCTS.filter((p) => storeOfProduct(p));
  const defPct = (p) => (typeof DEF[p.kind] === "number" ? DEF[p.kind] : typeof DEF.other === "number" ? DEF.other : 0);

  // الحساب لقطعة واحدة بسعر بيع معيّن
  function calc(pid, price, store, stamp) {
    const p = PRODUCTS.find((x) => String(x.id) === String(pid));
    const s = store || (p && storeOfProduct(p)) || STORES[0];
    const sv = stamp && typeof stamp.pct === "number" ? stamp : saved[String(pid)] || {};   // لو الطلب متثبّت عليه التكلفة والنسبة نستخدمهم
    const cost = typeof sv.cost === "number" ? sv.cost : null;
    const pct = typeof sv.pct === "number" ? sv.pct : p ? defPct(p) : 0;
    const margin = cost === null ? null : price - cost;
    let comm = 0;
    const base = stamp && stamp.on ? stamp.on : s.commissionOn;
    if (base === "price") comm = (price * pct) / 100;
    else if (margin !== null && margin > 0) comm = (margin * pct) / 100;
    return { cost, pct, margin: margin === null ? 0 : margin, comm };
  }

  async function load() {
    try {
      const snap = await db.collection("partnerPricing").get();
      saved = {};
      snap.forEach((d) => { const v = d.data(); saved[d.id] = { cost: v.cost, pct: v.pct }; });
      loaded = true;
    } catch (e) { console.warn(e); }
  }
  // تثبيت التكلفة والنسبة على الطلب (بيتنادى لما الأدمن يغيّر حالة الطلب). بيرجع null لو مفيش جديد يتثبّت
  async function stampFor(order, skipLoad) {
    const items = Array.isArray(order.items) ? order.items : [];
    const old = order.commissionStamp || {};
    const mine = items.filter((i) => PRODUCTS.some((p) => p.id === i.id && storeOfProduct(p)) && !old[String(i.id)]);
    if (!mine.length) return null;
    if (!skipLoad) await load();
    const out = { ...old };
    mine.forEach((i) => {
      const p = PRODUCTS.find((x) => x.id === i.id);
      const sv = saved[String(i.id)] || {};
      const on = storeOfProduct(p).commissionOn || "price";
            // نثبّت بس لما تكون حفظت نسبة للمنتج بنفسك (مش النسبة المقترحة). على الهامش لازم كمان تكلفة
      if (typeof sv.pct === "number" && (on === "price" || typeof sv.cost === "number")) {
        out[String(i.id)] = { cost: typeof sv.cost === "number" ? sv.cost : null, pct: sv.pct, on };
      }
    });
    return Object.keys(out).length > Object.keys(old).length ? out : null;
  }
  window.KOLLO_PARTNER = { load, calc, stampFor };

  /* ---------- التبويب ---------- */
  $("commTab").hidden = false;
  $("commTab").addEventListener("click", async () => {
    // التبديل نفسه بيتعمل في admin-extra.js. هنا بنرسم المحتوى
    if (!loaded) await load();
    render();
  });
  // admin-extra.js بيربط كل أزرار التبويبات بـ showTab: لو الاسم commission بيظهر القسم بس

  function render() {
    const box = $("commissionView");
    box.textContent = "";
    const onPrice = STORES.some((s) => s.commissionOn === "price");
    box.appendChild(el("p", "", onPrice
      ? "لكل منتج من ملاذ: اكتب نسبتك. عمولتك = النسبة × سعر البيع. سعر التكلفة (اللي ملاذ بياخده) اختياري، بيتستخدم بس عشان يوريك هامش ملاذ ويحذّرك لو عمولتك أكتر من هامشهم. غيّر أي رقم ودوس حفظ."
      : "لكل منتج من ملاذ: اكتب سعر التكلفة (اللي ملاذ بياخده) ونسبتك. العمولة بتتحسب من هامش ملاذ (سعر البيع - التكلفة) وبتتحفظ على المنتج. غيّر أي رقم ودوس حفظ."));
    box.lastChild.style.cssText = "color:var(--muted);line-height:1.8;margin-bottom:14px";
    const note = el("p", "", "الأرقام الرسمية لعمولات الشركاء بقت في صفحة الحسابات ← تاب الشركاء (نسبة لكل قسم). الحساب هنا لسه بيوريك هامش ملاذ وعمولتك المتوقعة، لكنه مش اللي بيدخل المحاسبة.");
    note.style.cssText = "background:#fff6e5;border:1px solid #f6c98a;color:#8a4b00;border-radius:10px;padding:8px 10px;font-size:.82rem;line-height:1.7;margin-bottom:14px";
    box.appendChild(note);
    const list = partnerProducts();
    if (!list.length) { box.appendChild(el("div", "empty", "لسه مفيش منتجات لمتاجر شريكة في products.js.")); return; }

    list.forEach((p) => {
      const s = storeOfProduct(p);
      const row = el("div", "order");
      const head = el("div", "order-head");
      head.appendChild(el("span", "store-badge", s.name));
      head.appendChild(el("span", "name", p.name));
      head.appendChild(el("span", "total", `سعر البيع ${money(p.price)}`));
      row.appendChild(head);

      const sv = saved[String(p.id)] || {};
      const mk = (label, val, ph) => {
        const wrap = el("label", "");
        wrap.style.cssText = "display:inline-flex;flex-direction:column;gap:4px;margin-inline-end:14px;font-size:.85rem;color:var(--muted)";
        wrap.appendChild(el("span", "", label));
        const inp = document.createElement("input");
        inp.type = "number"; inp.min = "0"; inp.step = "any"; inp.inputMode = "decimal";
        inp.value = val === null || val === undefined ? "" : String(val);
        inp.placeholder = ph || "";
        inp.style.cssText = "width:130px;padding:8px;border-radius:8px;border:1px solid var(--line-dark);background:transparent;color:var(--cream);font:inherit";
        wrap.appendChild(inp);
        return [wrap, inp];
      };
      const [wCost, iCost] = mk(s.commissionOn === "price" ? "سعر التكلفة (ج) - اختياري" : "سعر التكلفة (ج)", sv.cost, "مثلاً 70");
      const [wPct, iPct] = mk(`نسبتك % (مقترح ${defPct(p)}% - ${KINDS[p.kind] || "حاجة تانية"})`, typeof sv.pct === "number" ? sv.pct : defPct(p));
      const out = el("div", "order-meta");
      out.style.marginTop = "10px";
      const btn = el("button", "btn", "حفظ");
      btn.style.cssText = "margin-inline-start:6px;align-self:flex-end";
      const bar = el("div", "");
      bar.style.cssText = "display:flex;flex-wrap:wrap;align-items:flex-end";
      bar.append(wCost, wPct, btn);
      row.appendChild(bar);
      row.appendChild(out);

      const preview = () => {
        const cost = iCost.value === "" ? null : Number(iCost.value);
        const pct = iPct.value === "" ? 0 : Number(iPct.value);
        const byPrice = s.commissionOn === "price";
        if (cost === null && !byPrice) { out.textContent = "ادخل سعر التكلفة عشان يتحسب الهامش والعمولة."; return; }
        if (cost === null) { out.textContent = `عمولتك: ${money((p.price * pct) / 100)} للقطعة (${pct}% من سعر البيع). ادخل التكلفة لو عايز تشوف هامش ملاذ.`; return; }
        const margin = p.price - cost;
        const comm = byPrice ? (p.price * pct) / 100 : Math.max(0, margin) * pct / 100;
        const mp = p.price ? Math.round((margin / p.price) * 1000) / 10 : 0;
        out.textContent = `هامش ملاذ: ${money(margin)} للقطعة (${mp}% من سعر البيع) · عمولتك: ${money(comm)} للقطعة · ملاذ بياخد: ${money(p.price - comm)}${margin < 0 ? " · تنبيه: التكلفة أعلى من سعر البيع" : comm > margin ? " · تنبيه: عمولتك أكتر من هامش ملاذ" : ""}`;
      };
      iCost.addEventListener("input", preview);
      iPct.addEventListener("input", preview);
      preview();

      btn.addEventListener("click", async () => {
        const cost = Number(iCost.value), pct = Number(iPct.value);
        const needCost = s.commissionOn !== "price";
        if ((needCost && iCost.value === "") || (iCost.value !== "" && !(cost >= 0)) || !(pct >= 0) || pct > 100) { alert("اكتب سعر تكلفة صحيح ونسبة من 0 لـ 100"); return; }
        btn.disabled = true;
        try {
          await db.collection("partnerPricing").doc(String(p.id)).set({ cost: iCost.value === "" ? null : cost, pct, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
          saved[String(p.id)] = { cost: iCost.value === "" ? null : cost, pct };
          btn.textContent = "اتحفظ ✓";
        } catch (e) { console.warn(e); alert("مقدرناش نحفظ. اتأكد إن قواعد Firestore الجديدة اتنشرت."); }
        btn.disabled = false;
        setTimeout(() => (btn.textContent = "حفظ"), 1500);
      });
      box.appendChild(row);
    });
  }
})();
