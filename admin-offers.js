// ============================================================
//  لوحة الأدمن: تاب العروض والحملات — حملة الإحالة وصندوق المفاجأة
//  كل الإعدادات بتتخزن في مستند واحد: campaigns/referral
//  والموقع (referral.js) بيقراه، والقواعد بتتأكد إن الهدايا نفسها
//  بتتكتب من هنا بس ومحدش يقدر يستخدمها مرتين.
//
//  السحب بيحصل في لوحة الأدمن (admin.js) أول ما الطلب يتعلّم "اتسلّم"،
//  مش في متصفح العميل — فمفيش طريقة حد يزوّر هدية.
// ============================================================
(function () {
  "use strict";
  if (typeof firebaseConfig === "undefined" || !firebaseConfig.apiKey || firebaseConfig.apiKey === "PASTE_HERE") return;

  const $ = (id) => document.getElementById(id);
  const db = firebase.firestore();
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const money = (n) => `${Number(n || 0).toLocaleString("en-US")} ج`;
  const ts = () => firebase.firestore.FieldValue.serverTimestamp();

  const DEFAULT_PRIZES = [
    { id: "p1", label: "توصيل مجاني على الطلب الجاي", kind: "freeDelivery", value: 0, weight: 50, active: true, validDays: 14, remindDays: 2 },
    { id: "p2", label: "خصم 15% على الطلب الجاي", kind: "percent", value: 15, weight: 25, active: true, validDays: 14, remindDays: 2 },
    { id: "p3", label: "خصم 50 جنيه على الطلب الجاي", kind: "fixed", value: 50, weight: 20, active: true, validDays: 14, remindDays: 2 },
    { id: "p4", label: "منتج بقالة مجاناً (لو طلبه لوحده)", kind: "freeProduct", productId: null, weight: 5, active: true, validDays: 14, remindDays: 2 }
  ];

  const KINDS = [
    ["freeDelivery", "توصيل مجاني"],
    ["percent", "خصم نسبة %"],
    ["fixed", "خصم مبلغ ثابت (ج)"],
    ["freeProduct", "منتج مجاناً (لما يطلبه لوحده)"],
    ["productPercent", "خصم % على منتج (لما يطلبه لوحده)"]
  ];

  let campaign = null;
  let loaded = false;
  let dirty = false;
  let hostEl = null;
  let gifts = [];

  /* مدة العرض: رقم واحد لكل جايزة، ومنه بيتحسب حاجتين:
     - نهاية الهدية = تاريخ ما العميل كسبها + المدة.
     - التنبيه = قبل آخر يومين (لو المدة 7 أيام أو أكتر)، قبل آخر يوم (من 3 لـ 6 أيام)،
       أو في آخر يوم (أقل من كده). مفيش خانة تنبيه لوحدها. */
  function remindRule(n) {
    const d = Number(n) || 0;
    if (d >= 7) return 2;
    if (d >= 3) return 1;
    return 0;
  }
  function remindRuleText(n) {
    const d = Number(n) || 0;
    if (!d) return "من غير تاريخ نهاية، فمفيش تنبيه.";
    const r = remindRule(d);
    return r === 2 ? "التنبيه هيظهر قبل آخر يومين." : r === 1 ? "التنبيه هيظهر قبل آخر يوم." : "التنبيه هيظهر في آخر يوم.";
  }

  function defaults() {
    return {
      active: false,
      giftOnDelivery: true,
      endsAt: null,
      tagline: "",
      friendMinOrder: 0,
      friendReward: { type: "percent", value: 10 },
      unlock: { orders: 2, links: 2 },
      nextUnlock: { orders: 4, links: 4 },
      prize: { on: false, type: "percent", value: 10, cat: "grocery", maxDiscount: 50, minOrder: 100, validDays: 30 },
      caps: { maxGiftsTotal: 100, maxGiftsPerUser: 2 },
      prizes: DEFAULT_PRIZES.map((p) => Object.assign({}, p)),
      giftsGranted: 0
    };
  }

  function normalize(v) {
    const c = Object.assign(defaults(), v || {});
    c.friendReward = Object.assign({ type: "percent", value: 10 }, v && v.friendReward ? v.friendReward : {});
    c.unlock = Object.assign({ orders: 2, links: 2 }, v && v.unlock ? v.unlock : {});
    if (c.unlock.orders == null && v && v.unlock && v.unlock.value != null) c.unlock.orders = Number(v.unlock.value) || 0;
    c.nextUnlock = Object.assign({ orders: 4, links: 4 }, v && v.nextUnlock ? v.nextUnlock : {});
    c.prize = Object.assign({ on: false, type: "percent", value: 10, cat: "grocery", maxDiscount: 50, minOrder: 100, validDays: 30 }, v && v.prize ? v.prize : {});
    c.caps = Object.assign({ maxGiftsTotal: 100, maxGiftsPerUser: 2 }, v && v.caps ? v.caps : {});
    c.prizes = Array.isArray(c.prizes) && c.prizes.length ? c.prizes.map((p, i) => ({
      id: String(p.id || "p" + (i + 1)),
      label: String(p.label || ""),
      kind: String(p.kind || "freeDelivery"),
      value: Number(p.value) || 0,
      productId: p.productId != null && p.productId !== "" ? Number(p.productId) : null,
      productName: String(p.productName || ""),
      weight: Number(p.weight) || 0,
      active: p.active !== false,
      validDays: Number(p.validDays) || 0,
      remindDays: remindRule(Number(p.validDays) || 0)
    })) : defaults().prizes;
    return c;
  }

  function markDirty() {
    dirty = true;
    const s = $("campStatus");
    if (s) { s.textContent = "فيه تعديلات لسه متحفظتش"; s.className = "camp-status warn"; }
  }

  async function loadCampaign(force) {
    if (loaded && !force) return;
    try {
      const d = await db.collection("campaigns").doc("referral").get();
      campaign = normalize(d.exists ? d.data() : null);
      loaded = true;
    } catch (e) {
      campaign = defaults();
      loaded = true;
    }
  }

  async function loadGifts() {
    try {
      const snap = await db.collection("gifts").orderBy("createdAt", "desc").limit(20).get();
      gifts = snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
    } catch (e) {
      gifts = [];
    }
  }

  function dateVal(tsv) {
    if (!tsv || !tsv.toDate) return "";
    const d = tsv.toDate();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  /* ---------- الرسم ---------- */
  function render(host) {
    if (host) hostEl = host;
    if (!hostEl) return;
    hostEl.textContent = "";
    const boot = el("p", "cat-hint", "بنحمّل إعدادات الحملة...");
    hostEl.appendChild(boot);

    loadCampaign().then(() => {
      loadGifts().then(() => {
        hostEl.textContent = "";
        paint();
      });
    });
  }

  function paint() {
    if (!hostEl || !campaign) return;
    // بنفضّي المكان قبل الرسم. paint() بتتنادى تاني من زراير الصفحة (تشغيل/إيقاف الحملة،
    // نوع الجايزة، إضافة أو حذف جائزة، تصفير العداد...) ولو رسمنا فوق اللي موجود الصفحة
    // بتتكرر نسخة كاملة كل مرة. كل القيم بتتقرا من campaign مش من الشاشة، فالتفضية دي
    // مش بتضيّع أي حاجة العميل كتبها.
    hostEl.textContent = "";
    const c = campaign;

    /* ----- 1) حالة الحملة ----- */
    const card1 = el("div", "off-card");
    card1.appendChild(el("div", "sec-title", "حملة الإحالة"));
    card1.appendChild(el("p", "cat-hint", "اللينك بيشتغل لصاحب واحد بس (أول واحد يسجل بيه). صاحب اللينك بياخد صندوق مفاجأة لما طلب صاحبه يتعلّم \"اتسلّم\" في لوحة الطلبات. كل حساب عنده لينكين — يعني فرصتين."));

    const r1 = el("div", "camp-row");
    const sw = el("label", "camp-switch");
    const active = el("input");
    active.type = "checkbox"; active.checked = c.active === true;
    active.addEventListener("change", () => { c.active = active.checked; markDirty(); paint(); });
    sw.append(active, el("span", "", c.active ? "الحملة شغالة" : "الحملة متوقفة"));
    r1.appendChild(sw);
    card1.appendChild(r1);

    const r2 = el("div", "camp-grid");
    const endsL = el("label", "camp-f");
    endsL.appendChild(el("span", "", "آخر يوم للحملة"));
    const ends = el("input");
    ends.type = "date"; ends.value = dateVal(c.endsAt);
    ends.addEventListener("change", () => {
      c.endsAt = ends.value ? firebase.firestore.Timestamp.fromDate(new Date(ends.value + "T23:59:59+02:00")) : null;
      markDirty();
    });
    endsL.appendChild(ends);
    r2.appendChild(endsL);

    card1.appendChild(r2);

    const tagL = el("label", "camp-f");
    tagL.appendChild(el("span", "", "جملة قصيرة تحت عنوان الحملة في حساب العميل (اختياري)"));
    const tagI = el("input");
    tagI.type = "text"; tagI.maxLength = 160; tagI.value = c.tagline || "";
    tagI.placeholder = "ابعت اللينك لصاحبك. هو ياخد هدية على أول طلب، وإنت يوصلك صندوق مفاجأة أول ما طلبه يتسلّم.";
    tagI.addEventListener("input", () => { c.tagline = tagI.value.trim(); markDirty(); });
    tagL.appendChild(tagI);
    card1.appendChild(tagL);
    hostEl.appendChild(card1);

    /* ----- 1.5) تارجت فتح الدعوات ----- */
    const cardU = el("div", "off-card");
    cardU.appendChild(el("div", "sec-title", "تارجت فتح لينكات الدعوة"));
    cardU.appendChild(el("p", "cat-hint", "قبل ما العميل يوصل للتارجت ده، لينكات الدعوة بتفضل مقفولة في حسابه وبيشوف شريط تقدّم. التارجت بيتحسب من الطلبات اللي اتسلّمت فعلاً (الأدمن هو اللي بيعلّمها)، فمحدش يقدر يفتحه من غير طلبات حقيقية."));
    const rU = el("div", "camp-grid");
    const numF = (label, get, set) => {
      const L = el("label", "camp-f");
      L.appendChild(el("span", "", label));
      const I = el("input");
      I.type = "number"; I.min = "0"; I.step = "1"; I.value = Number(get()) || 0;
      I.addEventListener("input", () => { set(Math.max(0, Number(I.value) || 0)); markDirty(); });
      L.appendChild(I);
      rU.appendChild(L);
      return I;
    };
    numF("تارجت أول جولة (طلبات متسلّمة، 0 = مفتوح للكل)", () => c.unlock.orders, (v) => { c.unlock.orders = v; });
    numF("عدد لينكات أول جولة", () => c.unlock.links, (v) => { c.unlock.links = v; });
    numF("تارجت الجولة اللي بعدها (بعد ما لينكات الجولة تتستخدم كلها)", () => c.nextUnlock.orders, (v) => { c.nextUnlock.orders = v; });
    numF("عدد لينكات الجولة اللي بعدها", () => c.nextUnlock.links, (v) => { c.nextUnlock.links = v; });
    cardU.appendChild(rU);
    cardU.appendChild(el("p", "camp-hint-eg", "الاقتراح: أول جولة طلبين و2 لينكات، والجولة اللي بعدها 4 طلبات و4 لينكات. التارجت بيبدأ من جديد بعد كل جولة (بيتحسب من الطلبات اللي اتسلّمت بعد بداية الجولة)."));
    hostEl.appendChild(cardU);

    /* ----- 1.7) كود جايزة صاحب اللينك (على قسم معيّن) ----- */
    const cardP = el("div", "off-card");
    cardP.appendChild(el("div", "sec-title", "كود جايزة اللي دخل بكود صاحب (على قسم معيّن)"));
    cardP.appendChild(el("p", "cat-hint", "ده زيادة على هدية الترحيب، مش بدالها. العميل اللي بيسجل بكود أو لينك صاحبه بياخد كود خصم تاني شغال على القسم اللي تختاره هنا بس (البقالة مثلًا أو الملابس)، وبيظهرله رسالة مبروك بالكود ومدته. الكود بيتقفل على حسابه وبعد مرة واحدة."));
    const rP = el("div", "camp-grid");

    const pOnL = el("label", "camp-f");
    pOnL.appendChild(el("span", "", "كود الجايزة شغال؟"));
    const pOn = el("select");
    [["1", "شغال"], ["0", "متوقف"]].forEach(([v, t]) => { const o = el("option", "", t); o.value = v; pOn.appendChild(o); });
    pOn.value = c.prize.on === true ? "1" : "0";
    pOn.addEventListener("change", () => { c.prize.on = pOn.value === "1"; markDirty(); });
    pOnL.appendChild(pOn);
    rP.appendChild(pOnL);

    const pTypeL = el("label", "camp-f");
    pTypeL.appendChild(el("span", "", "نوع الكود"));
    const pType = el("select");
    [["percent", "خصم نسبة % على القسم"], ["fixed", "خصم مبلغ ثابت (ج)"]].forEach(([v, t]) => { const o = el("option", "", t); o.value = v; pType.appendChild(o); });
    pType.value = c.prize.type === "fixed" ? "fixed" : "percent";
    pTypeL.appendChild(pType);
    rP.appendChild(pTypeL);

    const pValL = el("label", "camp-f");
    pValL.appendChild(el("span", "", "القيمة (نسبة % أو جنيهات)"));
    const pVal = el("input");
    pVal.type = "number"; pVal.min = "0"; pVal.step = "1"; pVal.value = Number(c.prize.value) || 0;
    pVal.addEventListener("input", () => { c.prize.value = Math.max(0, Number(pVal.value) || 0); markDirty(); });
    pValL.appendChild(pVal);
    rP.appendChild(pValL);

    const pCatL = el("label", "camp-f");
    pCatL.appendChild(el("span", "", "القسم المسموح"));
    const pCat = el("select");
    (typeof CATEGORIES !== "undefined" ? CATEGORIES : []).filter((x) => x.id && x.id !== "all").forEach((x) => { const o = el("option", "", x.name); o.value = x.id; pCat.appendChild(o); });
    pCat.value = c.prize.cat || "grocery";
    pCat.addEventListener("change", () => { c.prize.cat = pCat.value; markDirty(); });
    pCatL.appendChild(pCat);
    rP.appendChild(pCatL);

    const pCapL = el("label", "camp-f");
    pCapL.appendChild(el("span", "", "أقصى خصم للطلب (ج) — للنسبة بس"));
    const pCap = el("input");
    pCap.type = "number"; pCap.min = "0"; pCap.step = "1"; pCap.value = Number(c.prize.maxDiscount) || 0;
    pCap.disabled = c.prize.type === "fixed";
    pCap.addEventListener("input", () => { c.prize.maxDiscount = Math.max(0, Number(pCap.value) || 0); markDirty(); });
    pCapL.appendChild(pCap);
    rP.appendChild(pCapL);

    const pMinL = el("label", "camp-f");
    pMinL.appendChild(el("span", "", "أقل قيمة سلة (ج)"));
    const pMin = el("input");
    pMin.type = "number"; pMin.min = "0"; pMin.step = "1"; pMin.value = Number(c.prize.minOrder) || 0;
    pMin.addEventListener("input", () => { c.prize.minOrder = Math.max(0, Number(pMin.value) || 0); markDirty(); });
    pMinL.appendChild(pMin);
    rP.appendChild(pMinL);

    const pDaysL = el("label", "camp-f");
    pDaysL.appendChild(el("span", "", "الكود صالح لمدة (أيام، 0 = من غير نهاية)"));
    const pDays = el("input");
    pDays.type = "number"; pDays.min = "0"; pDays.step = "1"; pDays.value = Number(c.prize.validDays) || 0;
    pDays.addEventListener("input", () => { c.prize.validDays = Math.max(0, Number(pDays.value) || 0); markDirty(); });
    pDaysL.appendChild(pDays);
    rP.appendChild(pDaysL);

    pType.addEventListener("change", () => {
      c.prize.type = pType.value;
      pCap.disabled = pType.value === "fixed";
      if (pType.value === "fixed") { c.prize.maxDiscount = c.prize.value; pCap.value = c.prize.value; }
      markDirty();
    });
    cardP.appendChild(rP);
    cardP.appendChild(el("p", "camp-hint-eg", "اقتراح: خصم 10% على البقالة لحد 50 جنيه، وأقل سلة 100 جنيه، وصالح 30 يوم. كده الجايزة محسوسة ومش بتاكل المكسب."));
    hostEl.appendChild(cardP);


    /* ----- 3) صناديق المفاجأة ----- */
    const card3 = el("div", "off-card");
    card3.appendChild(el("div", "sec-title", "جوائز صندوق المفاجأة"));
    card3.appendChild(el("p", "cat-hint", "النسبة دي احتمالية ظهور كل جائزة. يعني وزن 50 من إجمالي 100 = بيطلع في نص الصناديق. الجوايز المتوقفة مش بتطلع خالص. تقدر تختار منتج بقالة معيّن يبقى مجاني أو عليه خصم لو العميل طلبه لوحده."));
    card3.appendChild(el("p", "cat-hint", "مدة العرض (أيام): رقم واحد بس لكل جايزة. الهدية بتنتهي بعد الرقم ده من لحظة ما العميل يكسبها، والتنبيه بيظهر لوحده قبل النهاية: قبل آخر يومين لو المدة 7 أيام أو أكتر، وقبل آخر يوم لو المدة من 3 لـ 6 أيام، وفي آخر يوم لو أقل من كده. لو سيبتها 0 يبقى العرض مفتوح من غير نهاية ومفيش تنبيه."));
    card3.appendChild(prizeTable(c));

    const addPrize = el("button", "btn", "+ جائزة جديدة");
    addPrize.type = "button";
    addPrize.addEventListener("click", () => {
      c.prizes.push({ id: "p" + Date.now(), label: "جائزة جديدة", kind: "percent", value: 10, weight: 10, active: true, validDays: 14, remindDays: 2 });
      markDirty();
      paint();
    });
    card3.appendChild(addPrize);
    hostEl.appendChild(card3);

    /* ----- 4) السقوف ----- */
    const card4 = el("div", "off-card");
    card4.appendChild(el("div", "sec-title", "السقوف (عشان متخسرش)"));
    const r5 = el("div", "camp-grid");
    const capL = el("label", "camp-f");
    capL.appendChild(el("span", "", "أقصى عدد صناديق في الحملة كلها (0 = من غير حد)"));
    const capI = el("input");
    capI.type = "number"; capI.min = "0"; capI.step = "1"; capI.value = Number(c.caps.maxGiftsTotal) || 0;
    capI.addEventListener("input", () => { c.caps.maxGiftsTotal = Math.max(0, Number(capI.value) || 0); markDirty(); });
    capL.appendChild(capI);
    r5.appendChild(capL);

    const cap2L = el("label", "camp-f");
    cap2L.appendChild(el("span", "", "أقصى عدد صناديق للحساب الواحد"));
    const cap2I = el("input");
    cap2I.type = "number"; cap2I.min = "1"; cap2I.step = "1"; cap2I.value = Number(c.caps.maxGiftsPerUser) || 2;
    cap2I.addEventListener("input", () => { c.caps.maxGiftsPerUser = Math.max(1, Number(cap2I.value) || 2); markDirty(); });
    cap2L.appendChild(cap2I);
    r5.appendChild(cap2L);
    card4.appendChild(r5);

    const stat = el("p", "camp-stat", `اتسلّم لحد دلوقتي: ${Number(c.giftsGranted) || 0} صندوق` +
      (Number(c.caps.maxGiftsTotal) > 0 ? ` من ${Number(c.caps.maxGiftsTotal)}` : " (من غير سقف)"));
    card4.appendChild(stat);

    const resetBtn = el("button", "btn", "تصفير العداد");
    resetBtn.type = "button";
    resetBtn.title = "بيغيّر الرقم المعروض بس. مش بيمسح الصناديق اللي اتسلّمت.";
    resetBtn.addEventListener("click", () => {
      if (!confirm("تصفير عدّاد الصناديق؟ (مش بيمسح الصناديق نفسها)")) return;
      c.giftsGranted = 0;
      markDirty();
      paint();
    });
    card4.appendChild(resetBtn);
    hostEl.appendChild(card4);

    /* ----- 5) حفظ ----- */
    const saveBar = el("div", "camp-save");
    const saveBtn = el("button", "btn btn-main", "حفظ إعدادات الحملة");
    saveBtn.type = "button";
    const status = el("span", "camp-status", dirty ? "فيه تعديلات لسه متحفظتش" : "الإعدادات محفوظة");
    status.id = "campStatus";
    if (dirty) status.classList.add("warn");
    saveBtn.addEventListener("click", async () => {
      saveBtn.disabled = true;
      saveBtn.textContent = "بنحفظ...";
      try {
        await db.collection("campaigns").doc("referral").set({
          active: c.active === true,
          giftOnDelivery: c.giftOnDelivery !== false,
          endsAt: c.endsAt || null,
          tagline: String(c.tagline || "").slice(0, 160),
          unlock: { orders: Number(c.unlock.orders) || 0, links: Number(c.unlock.links) || 2 },
          nextUnlock: { orders: Number(c.nextUnlock.orders) || 0, links: Number(c.nextUnlock.links) || 4 },
          prize: {
            on: c.prize.on === true,
            type: c.prize.type === "fixed" ? "fixed" : "percent",
            value: Number(c.prize.value) || 0,
            cat: String(c.prize.cat || ""),
            maxDiscount: c.prize.type === "fixed" ? (Number(c.prize.value) || 0) : (Number(c.prize.maxDiscount) || 0),
            minOrder: Number(c.prize.minOrder) || 0,
            validDays: Number(c.prize.validDays) || 0
          },
          caps: { maxGiftsTotal: Number(c.caps.maxGiftsTotal) || 0, maxGiftsPerUser: Number(c.caps.maxGiftsPerUser) || 2 },
          prizes: c.prizes.map((p) => ({
            id: String(p.id), label: String(p.label || "").slice(0, 120), kind: String(p.kind),
            value: Number(p.value) || 0,
            productId: p.productId != null ? Number(p.productId) : null,
            productName: String(p.productName || "").slice(0, 80),
            weight: Number(p.weight) || 0,
            active: p.active !== false,
            validDays: Number(p.validDays) || 0,
            remindDays: remindRule(Number(p.validDays) || 0)
          })),
          giftsGranted: Number(c.giftsGranted) || 0,
          updatedAt: ts()
        }, { merge: true });
        dirty = false;
        status.textContent = "اتحفظ ✓";
        status.className = "camp-status ok";
      } catch (e) {
        console.warn("campaign save", e);
        status.textContent = e && e.code === "permission-denied"
          ? "مش مسموح: انشر قواعد Firestore الجديدة (فيها campaigns) الأول."
          : "مقدرناش نحفظ، جرب تاني.";
        status.className = "camp-status bad";
      }
      saveBtn.disabled = false;
      saveBtn.textContent = "حفظ إعدادات الحملة";
    });
    saveBar.append(saveBtn, status);
    hostEl.appendChild(saveBar);

    /* ----- 6) آخر الصناديق ----- */
    const card5 = el("div", "off-card");
    card5.appendChild(el("div", "sec-title", "آخر الصناديق اللي اتسلّمت"));
    card5.appendChild(el("p", "cat-hint", "دي سجل بكل صندوق اتسلّم وصاحبه. لو عايز تلغي صندوق، امسحه من هنا (بيختفي من حساب العميل)."));
    if (!gifts.length) {
      card5.appendChild(el("p", "cat-hint", "لسه مفيش صناديق اتسلّمت."));
    } else {
      gifts.forEach((g) => {
        const row = el("div", "gift-log");
        const who = el("code", "gl-uid", String(g.uid || "").slice(0, 8));
        const lab = el("span", "gl-label", String(g.label || g.kind || ""));
        const st = el("span", "gl-st " + (g.status === "used" ? "used" : g.opened ? "open" : "new"),
          g.status === "used" ? "اتستخدمت" : g.opened ? "اتفتح" : "لسه مقفول");
        const when = el("span", "gl-when", g.createdAt && g.createdAt.toDate ? g.createdAt.toDate().toLocaleDateString("ar-EG", { day: "numeric", month: "short" }) : "");
        const del = el("button", "cp-del", "حذف");
        del.type = "button";
        del.addEventListener("click", async () => {
          if (!confirm("تمسح الصندوق ده من حساب العميل؟")) return;
          try {
            await db.collection("gifts").doc(g.id).delete();
            await loadGifts();
            paint();
          } catch (e) { alert("مقدرناش نحذف."); }
        });
        row.append(who, lab, st, when, del);
        card5.appendChild(row);
      });
    }
    hostEl.appendChild(card5);
  }

  function prizeTable(c) {
    const wrap = el("div", "prize-wrap");
    const head = el("div", "prize-head");
    ["الجائزة", "النوع", "القيمة", "المنتج", "الوزن", "نسبة الظهور", "مدة العرض (أيام)", "شغالة", ""].forEach((t) => head.appendChild(el("div", "prize-h", t)));
    wrap.appendChild(head);

    const total = c.prizes.reduce((s, p) => s + (p.active !== false ? Number(p.weight) || 0 : 0), 0);

    c.prizes.forEach((p, idx) => {
      const row = el("div", "prize-row");

      const lab = el("input", "pr-in");
      lab.type = "text"; lab.maxLength = 120; lab.value = p.label || "";
      lab.addEventListener("input", () => { p.label = lab.value; markDirty(); });
      row.appendChild(lab);

      const kind = el("select", "pr-in");
      KINDS.forEach(([v, t]) => { const o = el("option", "", t); o.value = v; kind.appendChild(o); });
      kind.value = p.kind;
      kind.addEventListener("change", () => {
        p.kind = kind.value;
        if (p.kind === "freeDelivery") p.value = 0;
        markDirty();
        paint();
      });
      row.appendChild(kind);

      const val = el("input", "pr-in");
      val.type = "number"; val.min = "0"; val.step = "1"; val.value = Number(p.value) || 0;
      val.disabled = p.kind === "freeDelivery";
      val.addEventListener("input", () => { p.value = Math.max(0, Number(val.value) || 0); markDirty(); });
      row.appendChild(val);

      const prod = el("select", "pr-in");
      const isProd = p.kind === "freeProduct" || p.kind === "productPercent";
      if (isProd) {
        const none = el("option", "", "— اختار منتج —");
        none.value = "";
        prod.appendChild(none);
        (typeof PRODUCTS !== "undefined" ? PRODUCTS : []).forEach((pr) => {
          const o = el("option", "", `${pr.name} — ${money(pr.price)}`);
          o.value = String(pr.id);
          prod.appendChild(o);
        });
        prod.value = p.productId != null ? String(p.productId) : "";
        prod.addEventListener("change", () => {
          p.productId = prod.value ? Number(prod.value) : null;
          const found = (typeof PRODUCTS !== "undefined" ? PRODUCTS : []).find((x) => String(x.id) === prod.value);
          p.productName = found ? found.name : "";
          markDirty();
        });
      } else {
        prod.disabled = true;
        prod.appendChild(el("option", "", "—"));
      }
      row.appendChild(prod);

      const w = el("input", "pr-in");
      w.type = "number"; w.min = "0"; w.step = "1"; w.value = Number(p.weight) || 0;
      w.addEventListener("input", () => {
        p.weight = Math.max(0, Number(w.value) || 0);
        markDirty();
        // بنحدّث خانة النسبة بس بدل ما نرسم الصفحة كلها، عشان الخانة متفقدش التركيز وإنت بتكتب
        const t2 = c.prizes.reduce((s2, x) => s2 + (x.active !== false ? Number(x.weight) || 0 : 0), 0);
        pct.textContent = t2 > 0 && p.active !== false ? `${Math.round((Number(p.weight) / t2) * 100)}%` : "—";
      });
      w.addEventListener("change", () => paint());
      row.appendChild(w);

      const pct = el("span", "prize-pct", total > 0 && p.active !== false ? `${Math.round((Number(p.weight) / total) * 100)}%` : "—");
      row.appendChild(pct);

      // رقم واحد بس: مدة العرض بالأيام. منه بتنتهي الهدية ومنه بيظهر التنبيه.
      const dur = el("input", "pr-in");
      dur.type = "number"; dur.min = "0"; dur.step = "1"; dur.value = Number(p.validDays) || 0;
      dur.title = "مدة العرض من لحظة ما العميل يكسبه (0 = من غير نهاية). " + remindRuleText(p.validDays);
      dur.addEventListener("input", () => { p.validDays = Math.max(0, Number(dur.value) || 0); markDirty(); });
      dur.addEventListener("change", () => { dur.title = "مدة العرض من لحظة ما العميل يكسبه (0 = من غير نهاية). " + remindRuleText(p.validDays); });
      row.appendChild(dur);

      const on = el("input");
      on.type = "checkbox"; on.checked = p.active !== false;
      on.addEventListener("change", () => { p.active = on.checked; markDirty(); paint(); });
      row.appendChild(on);

      const del = el("button", "cp-del", "حذف");
      del.type = "button";
      del.addEventListener("click", () => {
        c.prizes.splice(idx, 1);
        markDirty();
        paint();
      });
      row.appendChild(del);

      wrap.appendChild(row);
    });
    return wrap;
  }

  window.KOLLO_OFFERS = { render: render };
})();
