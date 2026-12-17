// ============================================================
//  لوحة الطلبات — كلو بحسابو
//  بتعرض كل الطلبات مباشرة (أي طلب جديد يظهر لوحده) وتخلّيك
//  تغيّر حالته. مفيش حاجة هنا محتاجة تتعدل.
// ============================================================

(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  // لو الإعدادات لسه فاضية
  if (typeof firebaseConfig === "undefined" || !firebaseConfig.apiKey || firebaseConfig.apiKey === "PASTE_HERE") {
    $("bootMsg").textContent = "لسه محطتش بيانات مشروعك في firebase-config.js — راجع الخطوة 4 في الدليل.";
    return;
  }

  firebase.initializeApp(firebaseConfig);
  // App Check (اختياري): بيشتغل لما تحط APP_CHECK_SITE_KEY في firebase-config.js
  try { if (typeof APP_CHECK_SITE_KEY === "string" && APP_CHECK_SITE_KEY && firebase.appCheck) firebase.appCheck().activate(APP_CHECK_SITE_KEY, true); } catch (e) { console.warn("App Check", e); }
  const auth = firebase.auth();
  // الجلسة بتتحفظ على الجهاز (مش على التاب) عشان اللوحة متطلبش الدخول مع كل تحديث
  auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch((e) => console.warn("Kollo admin: ثبات الجلسة", e && e.code));
  const db = firebase.firestore();

  const STATUS_AR = { new: "جديد", confirmed: "اتأكد", shipping: "في التوصيل", delivered: "اتسلّم", canceled: "ملغي" };
  const STATUS_ORDER = ["new", "confirmed", "shipping", "delivered", "canceled"];
  // الطلب المحذوف: علامة hidden/deletedAt — مش بيتمسح المستند، بس بيختفي من القوائم والإحصائيات
  const isDeleted = (o) => !!(o && (o.hidden === true || o.deletedAt));
  const adminWho = () => { try { const u = firebase.auth().currentUser; return (u && (u.email || u.uid)) || "admin"; } catch (e) { return "admin"; } };

  /* ---------- فتح التقييم بعد الاستلام ----------
     أول ما طلب يبقى "اتسلّم" (delivered) بنسجّل لكل منتج فيه مستند
     purchases/{uid}/items/{رقم المنتج} — وقواعد Firestore بتشترط وجوده قبل قبول تقييم المنتج.
     بيشتغل مرة واحدة بس لكل طلب (العلامة ratingAccessAt على الطلب)، فبيظبط كمان
     الطلبات القديمة اللي اتسلّمت قبل التعديل ده أول ما الأدمن يفتح صفحة الطلبات. */
  const ratingAccessBusy = new Set();
  async function ensureRatingAccess(o) {
    if (!o || !o.uid || o.ratingAccessAt || ratingAccessBusy.has(o.id)) return;
    const items = (Array.isArray(o.items) ? o.items : []).filter((i) => i && i.id !== undefined && i.id !== null);
    if (!items.length) return;
    ratingAccessBusy.add(o.id);
    try {
      const ts = firebase.firestore.FieldValue.serverTimestamp();
      const batch = db.batch();
      items.forEach((i) => {
        const pid = String(i.id);
        batch.set(db.collection("purchases").doc(o.uid).collection("items").doc(pid), { pid: pid, orderId: o.id, deliveredAt: ts }, { merge: true });
        // لو المنتج ليه مورّد (طباخ أو براند) بنسجّل كمان مستند للمورّد نفسه — ده اللي بيفتح تقييم الطباخ
        const vendor = String(i.vendor || "").trim();
        if (vendor) batch.set(db.collection("purchases").doc(o.uid).collection("cooks").doc(vendor), { name: vendor, orderId: o.id, deliveredAt: ts }, { merge: true });
      });
      batch.update(db.collection("orders").doc(o.id), { ratingAccessAt: ts });
      await batch.commit();
      o.ratingAccessAt = ts;
    } catch (e) {
      ratingAccessBusy.delete(o.id);
      console.warn("فتح التقييم للطلب فشل", o.id, e);
    }
  }
  /* ---------- عدّاد الطلبات المسلّمة (لتارجت فتح لينكات الدعوة) ----------
     كل طلب بيتعلّم "اتسلّم" بنزوّد عدّاد العميل (عدد الطلبات + إجمالي قيمتها) مرة واحدة بس.
     قواعد Firestore بتقرا العدّاد ده عشان تسمح بلينكات الدعوة تظهر بس لما العميل يوصل للتارجت. */
  const counterBusy = new Set();
  async function ensureDeliveredCounters(o) {
    if (!o || !o.uid || o.deliveredCountedAt || counterBusy.has(o.id)) return;
    counterBusy.add(o.id);
    try {
      const ts = firebase.firestore.FieldValue.serverTimestamp();
      const batch = db.batch();
      batch.set(db.collection("users").doc(o.uid), {
        deliveredCount: firebase.firestore.FieldValue.increment(1),
        deliveredTotal: firebase.firestore.FieldValue.increment((Number(o.total) || 0) - (Number(o.donation) || 0)),
        deliveredAt: ts
      }, { merge: true });
      batch.update(db.collection("orders").doc(o.id), { deliveredCountedAt: ts });
      await batch.commit();
      o.deliveredCountedAt = ts;
    } catch (e) {
      console.warn("عداد الطلبات المسلّمة فشل", o.id, e);
    }
    counterBusy.delete(o.id);
  }

  /* ---------- حملة الإحالة: تسليم صندوق المفاجأة ----------
     أول ما طلب يتعلّم "اتسلّم" وكان جاي من حساب دخل بكود صاحب (refFrom)، بندّي صاحب اللينك
     صندوق مفاجأة واحد بس. السحب بيحصل هنا في لوحة الأدمن (مش في متصفح العميل)،
     والنتيجة بتتسجل في مستند gifts — والقواعد بتتأكد إن العميل بيقرا هداياه بس
     وإنها بتتستخدم مرة واحدة في طلب واحد. السقوف (إجمالي الحملة / لكل حساب) بتتحقق قبل التسليم. */
  const giftBusy = new Set();
  /* مدة العرض: رقم واحد لكل جايزة (validDays). منه بتنتهي الهدية ومنه بيظهر التنبيه:
     قبل آخر يومين لو المدة 7 أيام أو أكتر، قبل آخر يوم لو من 3 لـ 6، وفي آخر يوم لو أقل. */
  function remindRule(n) {
    const d = Number(n) || 0;
    if (d >= 7) return 2;
    if (d >= 3) return 1;
    return 0;
  }

  function drawPrize(prizes) {
    const list = (Array.isArray(prizes) ? prizes : []).filter((p) => p && p.active !== false && Number(p.weight) > 0);
    const total = list.reduce((sum, p) => sum + Number(p.weight), 0);
    if (!total) return null;
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    let r = (buf[0] / 4294967296) * total;
    for (const p of list) { r -= Number(p.weight); if (r <= 0) return p; }
    return list[list.length - 1];
  }
  /* ---------- جولة جديدة من لينكات الدعوة ----------
     لما لينكات صاحب الحساب تتستخدم كلها، بنرفعله التارجت وبنزوّده لينكات (مثلاً 2 ← 4).
     العدّاد بيبدأ من جديد من الطلبات اللي اتسلّمت بعد اللحظة دي (baseCount). */
  async function advanceRefRound(uid) {
    if (!uid) return;
    try {
      const rs = await db.collection("refs").doc(uid).get();
      if (!rs.exists) return;
      const r = rs.data() || {};
      const codes = Array.isArray(r.codes) ? r.codes : [];
      if (!codes.length) return;                     // لسه فيه لينكات فاضية (أو استنى العميل يولّدها)
      const snaps = await Promise.all(codes.map((c) => db.collection("refCodes").doc(c).get()));
      if (snaps.some((x) => !x.exists || x.data().used !== true)) return;
      const cs = await db.collection("campaigns").doc("referral").get();
      const c = cs.exists ? (cs.data() || {}) : {};
      // سلسلة الجولات: الجولة الجاية = rounds[رقم الجولة+1]، وآخر جولة بتتكرر. لو مفيش rounds (حملة قديمة) نرجع لـ nextUnlock
      const rl = Array.isArray(c.rounds) && c.rounds.length ? c.rounds : null;
      const nx = rl ? rl[Math.min((Number(r.round) || 0) + 1, rl.length - 1)] : (c.nextUnlock || {});
      const target = Number(nx.orders) || 0;
      const links = Number(nx.links) || 0;
      if (!target || !links) return;
      const us = await db.collection("users").doc(uid).get();
      const u = us.exists ? (us.data() || {}) : {};
      await db.collection("refs").doc(uid).update({
        round: (Number(r.round) || 0) + 1,
        targetCount: target,
        links: links,
        baseCount: Number(u.deliveredCount) || 0,
        baseTotal: Number(u.deliveredTotal) || 0,
        codes: [],
        roundAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (e) {
      console.warn("advanceRefRound", e);
    }
  }

  async function ensureReferralGift(o) {
    if (!o || !o.uid || !(o.refFrom || o.refWelcome) || o.giftGrantedAt || giftBusy.has(o.id)) return;
    giftBusy.add(o.id);
    try {
      const cSnap = await db.collection("campaigns").doc("referral").get();
      const c = cSnap.exists ? cSnap.data() : null;
      if (!c || c.giftOnDelivery === false) { giftBusy.delete(o.id); return; }
      const frSnap = await db.collection("refFriends").doc(o.uid).get();
      if (!frSnap.exists) { giftBusy.delete(o.id); return; }
      const fr = frSnap.data() || {};
      advanceRefRound(fr.inviterUid);
      if (fr.giftGranted) {
        await db.collection("orders").doc(o.id).update({ giftGrantedAt: firebase.firestore.FieldValue.serverTimestamp() });
        o.giftGrantedAt = true;
        giftBusy.delete(o.id);
        return;
      }
      const caps = c.caps || {};
      const granted = Number(c.giftsGranted) || 0;
      if (Number(caps.maxGiftsTotal) > 0 && granted >= Number(caps.maxGiftsTotal)) {
        console.warn("سقف الحملة خلص — مفيش صندوق للطلب", o.id);
        giftBusy.delete(o.id);
        return;
      }
      const perUser = Number(caps.maxGiftsPerUser) > 0 ? Number(caps.maxGiftsPerUser) : Number(c.maxInvites) || 2;
      const mineSnap = await db.collection("gifts").where("uid", "==", fr.inviterUid).get();
      if (mineSnap.size >= perUser) {
        await db.collection("refFriends").doc(o.uid).update({ giftGranted: true });
        await db.collection("orders").doc(o.id).update({ giftGrantedAt: firebase.firestore.FieldValue.serverTimestamp() });
        o.giftGrantedAt = true;
        giftBusy.delete(o.id);
        return;
      }
      const prize = drawPrize(c.prizes || []);
      if (!prize) { giftBusy.delete(o.id); return; }
      const ts = firebase.firestore.FieldValue.serverTimestamp();
      // مدة العرض: نهاية الهدية = تاريخ ما كسبها + المدة، والتنبيه بيتحسب من نفس الرقم
      const validDays = Number(prize.validDays) || 0;
      const expires = validDays > 0
        ? firebase.firestore.Timestamp.fromMillis(Date.now() + validDays * 86400000)
        : null;
      const batch = db.batch();
      batch.set(db.collection("gifts").doc(), {
        uid: fr.inviterUid,
        prizeId: String(prize.id || ""),
        kind: String(prize.kind || "freeDelivery"),
        value: Number(prize.value) || 0,
        productId: prize.productId != null && prize.productId !== "" ? Number(prize.productId) : null,
        productName: String(prize.productName || ""),
        label: String(prize.label || "هدية"),
        validDays: validDays,
        remindDays: remindRule(validDays),
        status: "active",
        opened: false,
        source: "referral",
        friendUid: o.uid,
        orderId: o.id,
        createdAt: ts,
        expiresAt: expires
      });
      batch.update(db.collection("refFriends").doc(o.uid), { giftGranted: true });
      batch.update(db.collection("campaigns").doc("referral"), { giftsGranted: firebase.firestore.FieldValue.increment(1) });
      batch.update(db.collection("orders").doc(o.id), { giftGrantedAt: ts });
      await batch.commit();
      o.giftGrantedAt = ts;
    } catch (e) {
      console.warn("تسليم صندوق المفاجأة فشل", o.id, e);
    }
    giftBusy.delete(o.id);
  }

  const money = (n) => `${Number(n || 0).toLocaleString("en-US")} ج`;
  let filter = "all";
  let storeFilter = "all";
  let orders = [];
  let mkNames = {};
  let unsubscribe = null;

  /* ---------- دخول ---------- */
  auth.onAuthStateChanged((u) => {
    $("bootMsg").hidden = true;
    const isAdmin = !!u && Array.isArray(ADMIN_UIDS) && ADMIN_UIDS.includes(u.uid);
    // مفيش أي حساب تاني بيخش اللوحة: الأدمن بس. (حساب موظف ملاذ اتشال خلاص)
    const ok = isAdmin;
    $("loginBox").hidden = ok;
    $("panel").hidden = !ok;
    $("notAdmin").hidden = true;
    $("tabs").hidden = false;
    if (ok) { loadMarketerNames(); loadCatalogPrices(); startLive(); }
    else {
      if (unsubscribe) { unsubscribe(); unsubscribe = null; }
      if (u) { $("myUid").textContent = u.uid; $("notAdmin").hidden = false; }
    }
  });

  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("loginErr").hidden = true;
    try {
      await auth.signInWithEmailAndPassword($("lgEmail").value.trim(), $("lgPass").value);
    } catch (err) {
      $("loginErr").textContent = "الإيميل أو الباسورد غلط، أو الحساب مش موجود. اعمل حسابك من زر (حسابي) في الموقع الأول.";
      $("loginErr").hidden = false;
    }
  });
  $("logoutBtn").addEventListener("click", () => auth.signOut());

  /* ---------- تنبيه الطلبات الجديدة ---------- */
  let firstSnap = true;
  let titleTimer = null;
  let audioOk = false;
  document.addEventListener("click", () => (audioOk = true), { once: true });

  function beep() {
    if (!audioOk) return;   // المتصفح بيمنع الصوت قبل أول كليك على الصفحة
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.18, 0.36].forEach((t) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.frequency.value = 880; o.type = "sine";
        g.gain.setValueAtTime(0.18, ctx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.16);
        o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.17);
      });
    } catch (e) {}
  }

  function flashTitle() {
    if (titleTimer) return;
    const orig = document.title;
    let on = false;
    titleTimer = setInterval(() => {
      document.title = (on = !on) ? "🔔 طلب جديد! | كلو بحسابو" : orig;
    }, 1000);
    const stop = () => { clearInterval(titleTimer); titleTimer = null; document.title = orig; };
    setTimeout(stop, 30000);
    document.addEventListener("click", stop, { once: true });
  }

  function notifyNew(o) {
    const toast = document.createElement("div");
    toast.className = "toast";
    // اسم العميل بيتحط كنص بس (textContent) — أي كود فيه ميتنفذش أبدا
    const bold = document.createElement("b");
    bold.textContent = "طلب جديد!";
    toast.appendChild(bold);
    toast.appendChild(document.createTextNode(` ${o.name || "عميل"} — ${money(o.total)}`));
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add("show"), 30);
    setTimeout(() => { toast.classList.remove("show"); setTimeout(() => toast.remove(), 400); }, 7000);
    toast.addEventListener("click", () => { filter = "new"; render(); toast.remove(); });
    beep();
    flashTitle();
  }

  //  أسماء المسوّقين (عشان يبان اسم المسوّق على الطلب، مش الكود بس)
  function loadMarketerNames() {
    db.collection("marketers").get().then((s) => {
      const m = {};
      s.docs.forEach((d) => { m[d.id] = (d.data() || {}).name || d.id; });
      mkNames = m;
      render();
    }).catch(() => {});
  }

  /* ---------- متابعة الطلبات لحظة بلحظة ---------- */
  function startLive() {
    if (unsubscribe) return;
    const q = db.collection("orders").orderBy("createdAt", "desc").limit(200);
    unsubscribe = q
      .onSnapshot((snap) => {
        if (!firstSnap) {
          snap.docChanges().forEach((ch) => { if (ch.type === "added") notifyNew(ch.doc.data()); });
        }
        firstSnap = false;
        orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        render();
        autoStamp();
      }, (err) => {
        console.warn(err);
        $("ordersList").innerHTML = `<div class="empty">مقدرناش نقرأ الطلبات. لو لسه مخلصتش خطوة القواعد (رقم 6 في الدليل) خلّصها.</div>`;
      });
  }

  // الأدمن بس: أي طلب ملاذ اتأكد (من موظف ملاذ مثلاً) ولسه متثبّتش عليه التكلفة والنسبة، نثبّتهم دلوقتي
  let stamping = false;
  async function autoStamp() {
    if (stamping || !window.KOLLO_PARTNER) return;
    stamping = true;
    try {
      const todo = orders.filter((o) => !isDeleted(o) && o.status !== "new" && o.status !== "canceled" && (o.store === "malaz" || o.store === "mixed"));
      if (todo.length) await KOLLO_PARTNER.load();
      for (const o of todo) {
        const st = await KOLLO_PARTNER.stampFor(o, true);
        if (st) await db.collection("orders").doc(o.id).update({ commissionStamp: st });
      }
    } catch (e) { console.warn(e); }
    stamping = false;
  }

  /* ---------- تحذير «السعر متعدّل» ----------
     قواعد Firestore بتراجع كل حاجة في الطلب إلا إن سعر البند = سعر المنتج في الكتالوج،
     فأي حد يقدر يبعت طلب بأسعار أقل من اللي في الستور. هنا بنقارن سعر كل بند بسعر الكتالوج
     الحالي لنفس المنتج ونفس المقاس، ولو البند أقل بأكتر من جنيه بنعلّم الكارت.
     مصدر السعر: تعديلات لوحة الطلبات (catalog/{id}) الأول، وإلا سعر products.js.
     وبنطبق خصم باند العروض (offerPercent) لأن العميل بيدفع السعر بعد الخصم.
     الطلب اللي اتعمل قبل آخر تعديل على المنتج مش بنقارنه (السعر كان ممكن يكون مختلف ساعته)،
     والتحذير للطلبات اللي لسه «جديد» — يعني قبل ما الأدمن يدوس «اتأكد».
     لو الكتالوج ماقدرناش نقراه، مفيش تحذير خالص (أحسن من إنذار غلط على طلب سليم). */
  const PRICE_TOLERANCE = 1;        // جنيه واحد فرق مسموح (تقريب)
  let catPrices = null;             // { "23": { price, sizes, variants, pct, updatedAt } } — null = لسه
  let catPricesAsked = false;

  function loadCatalogPrices() {
    if (catPricesAsked) return;
    catPricesAsked = true;
    db.collection("catalog").get().then((s) => {
      const m = {};
      s.docs.forEach((d) => {
        const v = d.data() || {};
        m[d.id] = {
          price: Number(v.price) || 0,
          sizes: Array.isArray(v.sizeList) && v.sizeList.length ? v.sizeList : (Array.isArray(v.sizes) && v.sizes.length ? v.sizes : null),
          variants: Array.isArray(v.variants) && v.variants.length ? v.variants : null,
          pct: (v.inOffers === true && Number(v.offerPercent) > 0) ? Number(v.offerPercent) : 0,
          updatedAt: v.updatedAt && typeof v.updatedAt.toMillis === "function" ? v.updatedAt.toMillis() : 0
        };
      });
      catPrices = m;
      render();
    }).catch((e) => { console.warn("Kollo admin: أسعار الكتالوج", e); catPrices = null; });
  }

  // أحجام/مقاسات المنتج زي ما الستور بيعرضها (نفس منطق sizeOptions في script.js)
  function normSizesOf(p) {
    if (!p) return [];
    if (Array.isArray(p.sizes) && p.sizes.length) {
      return p.sizes.map((x) => (x && typeof x === "object"
        ? { label: String(x.label || ""), price: Number(x.price) || 0 }
        : { label: String(x), price: Number(p.price) || 0 })).filter((o) => o.label);
    }
    const v = Array.isArray(p.variants) ? p.variants.filter((x) => x && x.label) : [];
    if (!v.length) return [];
    const prices = v.map((x) => Number(x.price) || 0);
    if (v.length > 1 && prices.every((x) => x === prices[0])) return [];   // أسعار واحدة = نكهات مش أحجام
    return v.map((x) => ({ label: String(x.label), price: Number(x.price) || 0 }));
  }

  // سعر الكتالوج المتوقع لبند في الطلب. null = مش قادرين نحدده (منتج مجهول، أو اتعدّل بعد الطلب)
  function expectedLinePrice(line, createdMs) {
    if (!line || line.id === undefined || line.id === null) return null;
    if (!catPrices) return null;
    const pid = String(line.id);
    const e = catPrices[pid] || null;
    if (e && e.updatedAt && createdMs && e.updatedAt > createdMs) return null;
    const code = (typeof PRODUCTS !== "undefined" && Array.isArray(PRODUCTS))
      ? PRODUCTS.find((x) => String(x.id) === pid) : null;
    if (!code && !e) return null;
    const base = (e && e.price > 0) ? e.price : (code ? Number(code.price) || 0 : 0);
    // الأحجام: اللي في اللوحة بيغلب اللي في الكود
    let opts = [];
    if (e && Array.isArray(e.sizes) && e.sizes.length) {
      opts = e.sizes.map((x) => (x && typeof x === "object"
        ? { label: String(x.label || ""), price: Number(x.price) || 0 }
        : { label: String(x), price: base })).filter((o) => o.label && o.price > 0);
    } else if (code) {
      opts = normSizesOf(code);
    }
    // منتج بنكهات بس (كل النكهات بسعر واحد): السعر كان على المنتج
    const variants = (e && Array.isArray(e.variants) && e.variants.length) ? e.variants : (code && Array.isArray(code.variants) ? code.variants : null);
    const size = String(line.size || "");
    let price;
    const hit = opts.find((o) => o.label === size);
    if (hit) price = hit.price;                                    // نفس المقاس اللي في الطلب
    else if (opts.length) price = opts[0].price;                   // نفس احتياطي sizePrice في الستور
    else if (variants && variants.length) price = Math.min.apply(null, variants.map((x) => Number(x && x.price) || 0));
    else price = base;
    if (e && e.pct > 0) price = Math.max(1, Math.round((price * (100 - e.pct)) / 100));   // خصم باند العروض
    return Number(price) || 0;
  }

  // بنود الطلب اللي سعرها أقل من الكتالوج (فاضي = الطلب سليم)
  function priceWarnLines(o) {
    const out = [];
    if (!o || !catPrices) return out;
    if ((o.status || "new") !== "new") return out;      // التحذير قبل التأكيد بس
    const v = o.createdAt;
    let createdMs = 0;
    try {
      if (v && typeof v.toMillis === "function") createdMs = v.toMillis();
      else if (v && typeof v.toDate === "function") createdMs = v.toDate().getTime();
      else if (v && typeof v.seconds === "number") createdMs = v.seconds * 1000;
      else if (typeof v === "number") createdMs = v;
    } catch (e) { createdMs = 0; }
    (Array.isArray(o.items) ? o.items : []).forEach((i) => {
      const exp = expectedLinePrice(i, createdMs);
      if (exp === null) return;
      const paid = Number(i && i.price);
      if (!isFinite(paid)) return;
      if (paid < exp - PRICE_TOLERANCE) out.push({ name: (i && i.name) || "منتج", size: (i && i.size) || "", paid: paid, exp: exp });
    });
    return out;
  }

  /* ---------- الرسم ---------- */
  function render() {
    const live = orders.filter((o) => !isDeleted(o));
    const gone = orders.filter(isDeleted);
    const newOnes = live.filter((o) => o.status === "new").length;
    $("newCount").textContent = newOnes ? `(${newOnes} جديد)` : "";

    const counts = { all: live.length };
    STATUS_ORDER.forEach((s) => (counts[s] = live.filter((o) => o.status === s).length));
    $("filters").innerHTML = [`<button data-f="all" class="${filter === "all" ? "on" : ""}">الكل (${counts.all})</button>`]
      .concat(STATUS_ORDER.map((s) => `<button data-f="${s}" class="${filter === s ? "on" : ""}">${STATUS_AR[s]} (${counts[s]})</button>`))
      .concat([`<button data-f="deleted" class="${filter === "deleted" ? "on" : ""}">المحذوفة (${gone.length})</button>`])
      .join("");
    $("filters").querySelectorAll("button").forEach((b) =>
      b.addEventListener("click", () => { filter = b.dataset.f; render(); })
    );

    // فلتر المتجر (لو فيه متاجر شريكة في products.js)
    const STORE_LIST = typeof STORES !== "undefined" ? STORES : [];
    const storeOf = (o) => (STORE_LIST.some((s) => s.id === o.store) || o.store === "mixed" ? o.store : "kollo");
    const sBox = $("storeFilters");
    if (sBox) {
      sBox.hidden = !STORE_LIST.length;
      const opts = [["all", "كل المتاجر"], ["kollo", "كلو بحسابو"]].concat(STORE_LIST.map((s) => [s.id, s.name]), [["mixed", "طلبات مشتركة"]]);
      sBox.innerHTML = opts.map(([k, n]) => `<button data-s="${k}" class="${storeFilter === k ? "on" : ""}">${n} (${k === "all" ? live.length : live.filter((o) => storeOf(o) === k).length})</button>`).join("");
      sBox.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { storeFilter = b.dataset.s; render(); }));
    }
    const shown = (filter === "deleted" ? gone : live.filter((o) => filter === "all" || o.status === filter))
      .filter((o) => storeFilter === "all" || storeOf(o) === storeFilter);
    if (!shown.length) {
      $("ordersList").innerHTML = filter === "deleted"
        ? `<div class="empty">مفيش طلبات محذوفة. أي طلب تحذفه هيظهر هنا وتقدر ترجّعه.</div>`
        : `<div class="empty">مفيش طلبات هنا. أول ما حد يطلب من الموقع وهو مسجل دخول، طلبه هيظهر لوحده.</div>`;
      return;
    }


  /* ---------- سطر اليوم: بيفصل طلبات كل يوم عن اللي بعده ---------- */
  const DAY_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const MONTH_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function orderDate(o) {
    const v = o && o.createdAt;
    if (!v) return null;
    if (typeof v.toDate === "function") { try { return v.toDate(); } catch (e) { return null; } }
    if (typeof v === "number") return new Date(v);
    if (typeof v.seconds === "number") return new Date(v.seconds * 1000);
    const d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  const dayKeyOf = (d) => (d ? d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate() : "");
  function dayLineText(d, count, total) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const that = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diff = Math.round((today - that) / 86400000);
    const orders = count === 1 ? "طلب واحد" : count + " طلبات";
    const sum = total > 0 ? " · " + Number(total).toLocaleString("en-US") + " ج" : "";
    const stamp = d.getDate() + " " + MONTH_AR[d.getMonth()];
    const head = diff === 0 ? "النهارده · " + DAY_AR[d.getDay()] + " " + stamp
      : diff === 1 ? "امبارح · " + DAY_AR[d.getDay()] + " " + stamp
      : DAY_AR[d.getDay()] + " " + stamp;
    return head + " · " + orders + sum;
  }

    // كل بيانات العميل بتترسم كنص (textContent) مش HTML — حماية من أي كود متخبّي في الطلب
    const PHONE_OK = /^01[0-9]{9}$/;   // رقم مصري صحيح بس هو اللي يتعمله لينك
    const el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    };
    const txt = (t) => document.createTextNode(t);

    $("ordersList").textContent = "";

    // مجموع كل يوم وعدد طلباته (من نفس الطلبات المعروضة بعد الفلاتر)
    const dayGroups = new Map();
    shown.forEach((o) => {
      const d = orderDate(o);
      const k = dayKeyOf(d);
      if (!k) return;
      const g = dayGroups.get(k) || { d, count: 0, total: 0 };
      g.count += 1;
      g.total += Number(o.total) || 0;
      dayGroups.set(k, g);
    });
    let lastDayKey = "";

    shown.forEach((o) => {
      const d = orderDate(o);
      const k = dayKeyOf(d);
      if (k && k !== lastDayKey) {
        lastDayKey = k;
        const g = dayGroups.get(k) || { d, count: 1, total: Number(o.total) || 0 };
        $("ordersList").appendChild(el("div", "day-line", dayLineText(g.d, g.count, g.total)));
      }
      if (o.status === "delivered" && !isDeleted(o)) { ensureRatingAccess(o); ensureReferralGift(o); ensureDeliveredCounters(o); }
      const when = o.createdAt ? o.createdAt.toDate().toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "...";
      const card = el("div", "order");

      const head = el("div", "order-head");
      const stKnown = STATUS_ORDER.includes(o.status);
      head.appendChild(el("span", "st st-" + (stKnown ? o.status : "new"), STATUS_AR[o.status] || o.status || ""));
      // طلب حجز (منتجات بالحجز): شارة واضحة لأحمد. الدفع كاش عند التسليم زي أي أوردر.
      if (o.type === "reserve") head.appendChild(el("span", "store-badge rz-badge", "حجز"));
      const so = storeOf(o);
      if (so !== "kollo") {
        const sn = so === "mixed" ? "مشترك (كلو + شريك)" : ((STORE_LIST.find((s) => s.id === so) || {}).name || so);
        head.appendChild(el("span", "store-badge sb-" + so, sn));
      }
      if (o.marketerCode) {
        const mn = (mkNames[o.marketerCode] || "");
        head.appendChild(el("span", "store-badge mk-badge", "مسوّق: " + (mn || o.marketerCode) + (mn ? " (" + o.marketerCode + ")" : "")));
      }
      head.appendChild(el("span", "name", o.name || ""));
      head.appendChild(el("span", "when", when));
      head.appendChild(el("span", "total", money(o.total)));
      // تحذير تعديل السعر: بيظهر جنب الإجمالي قبل أي حاجة تانية
      const priceWarn = priceWarnLines(o);
      if (priceWarn.length) {
        head.appendChild(el("span", "price-warn", "⚠ السعر متعدّل"));
        card.classList.add("has-price-warn");
      }
      card.appendChild(head);

      const itemsBox = el("div", "order-items");
      (Array.isArray(o.items) ? o.items : []).forEach((i) => {
        // اسم الخانة بيتاخد من المنتج نفسه (اللون / النكهة / المقاس) مش ثابت على "النكهة"
        const pi = (typeof PRODUCTS !== "undefined" ? PRODUCTS.find((x) => Number(x.id) === Number(i.id)) : null);
        const flWord = (pi && pi.flavourWord) || "النكهة";
        const flTxt = i.flavour ? ` (${flWord}: ${i.flavour})` : "";
        // في طلب الحجز: كل بند بيوضح حجز ولا بيع، عشان أحمد يعرف يجهّز إيه
        const rzTxt = o.type === "reserve" ? (i.reserve ? " — حجز" : " — بيع") : "";
        itemsBox.appendChild(el("div", "",
          `• ${i.name}${i.size ? ` (المقاس: ${i.size})` : ""}${flTxt} × ${i.qty} = ${money(i.price * i.qty)}${i.vendor ? ` — المورّد: ${i.vendor}` : ""}${rzTxt}`));
      });
      card.appendChild(itemsBox);

      // تفصيل التحذير تحت بنود الطلب: اسم البند، السعر اللي في الطلب، وسعر الكتالوج
      if (priceWarn.length) {
        const wb = el("div", "price-warn-box");
        wb.appendChild(el("strong", "", "⚠ السعر متعدّل — السعر في الطلب أقل من سعر الكتالوج"));
        priceWarn.forEach((b) => {
          const row = el("div", "price-warn-line");
          row.appendChild(el("span", "", b.name + (b.size ? ` (${b.size})` : "")));
          row.appendChild(el("span", "", `في الطلب ${money(b.paid)} · الكتالوج ${money(b.exp)}`));
          wb.appendChild(row);
        });
        wb.appendChild(el("div", "price-warn-note", "متأكدش الطلب غير لما تتأكد من السعر مع العميل الأول."));
        card.appendChild(wb);
      }

      const meta = el("div", "order-meta");
      const phone = String(o.phone || "");
      const whatsapp = String(o.whatsapp || "");
      meta.appendChild(txt("تليفون: "));
      if (PHONE_OK.test(phone)) {
        const tel = el("a", "", phone);
        tel.href = "tel:" + phone;
        meta.appendChild(tel);
      } else {
        meta.appendChild(txt(phone));
      }
      meta.appendChild(txt(` · واتساب: ${whatsapp || "غير مسجل"}`));
      meta.appendChild(txt(` · المنطقة: ${o.area}${o.slotText ? ` · الميعاد: ${o.slotText}` : ""}`));
      meta.appendChild(document.createElement("br"));
      meta.appendChild(txt(`العنوان: ${o.address}`));
      if (o.notes) {
        meta.appendChild(document.createElement("br"));
        meta.appendChild(txt(`ملاحظات: ${o.notes}`));
      }
      meta.appendChild(document.createElement("br"));
      meta.appendChild(txt(`الدفع: ${o.payLabel || ""} · المنتجات: ${money(o.subtotal)}${o.discount ? ` · خصم (${o.coupon}): ${money(o.discount)}` : ""} · التوصيل: ${o.deliveryFree ? "مجاني" : money(o.delivery)}${Number(o.donation) > 0 ? ` · دعم الطلبة: ${money(o.donation)}` : ""}`));
      card.appendChild(meta);

      const foot = el("div", "order-foot");
      const sel = document.createElement("select");
      sel.dataset.id = o.id;
      STATUS_ORDER.forEach((s) => {
        const opt = el("option", "", STATUS_AR[s]);
        opt.value = s;
        if (o.status === s) opt.selected = true;
        sel.appendChild(opt);
      });
      if (isDeleted(o)) sel.disabled = true;
      foot.appendChild(sel);
      // الأدمن يعدّل الطلب في أي حالة (نفس نافذة العميل)
      const editBtn = el("button", "btn btn-ghost", "تعديل الطلب");
      editBtn.type = "button";
      editBtn.addEventListener("click", () => {
        if (!window.KOLLO_ORDER_EDIT) return;
        window.KOLLO_ORDER_EDIT.open({
          order: o,
          admin: true,
          save: (patch) => {
            patch.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
            return db.collection("orders").doc(o.id).update(patch);
          }
        });
      });
      if (!isDeleted(o)) foot.appendChild(editBtn);
      const contactWhatsapp = PHONE_OK.test(whatsapp) ? whatsapp : phone;
      if (PHONE_OK.test(contactWhatsapp)) {
        const wa = el("a", "btn", "كلّم العميل واتساب");
        wa.href = "https://wa.me/2" + contactWhatsapp;
        wa.target = "_blank";
        wa.rel = "noopener";
        foot.appendChild(wa);
      }
      if (isDeleted(o)) {
        const restore = el("button", "btn btn-ghost order-restore", "استرجاع الطلب");
        restore.type = "button";
        restore.addEventListener("click", async () => {
          restore.disabled = true;
          restore.textContent = "بنرجّعه...";
          try {
            await db.collection("orders").doc(o.id).update({
              hidden: false,
              restoredAt: firebase.firestore.FieldValue.serverTimestamp(),
              restoredBy: adminWho()
            });
          } catch (e) {
            console.warn(e);
            alert("مقدرناش نرجّع الطلب، جرب تاني");
            restore.disabled = false;
            restore.textContent = "استرجاع الطلب";
          }
        });
        foot.appendChild(restore);
      } else {
        const del = el("button", "btn btn-ghost order-del", "حذف الطلب");
        del.type = "button";
        del.addEventListener("click", () => {
          del.hidden = true;
          const box = el("span", "del-confirm");
          box.appendChild(el("span", "del-q", "متأكد؟ هيختفي من الطلبات والإحصائيات (مش بيتمسح خالص، تقدر ترجّعه)"));
          const yes = el("button", "btn del-yes", "أيوه احذف");
          yes.type = "button";
          yes.addEventListener("click", async () => {
            yes.disabled = true;
            yes.textContent = "بنحذف...";
            try {
              await db.collection("orders").doc(o.id).update({
                hidden: true,
                deletedAt: firebase.firestore.FieldValue.serverTimestamp(),
                deletedBy: adminWho()
              });
            } catch (e) {
              console.warn(e);
              alert("مقدرناش نحذف الطلب، جرب تاني");
              yes.disabled = false;
              yes.textContent = "أيوه احذف";
            }
          });
          const no = el("button", "btn btn-ghost", "إلغاء");
          no.type = "button";
          no.addEventListener("click", () => { box.remove(); del.hidden = false; });
          box.appendChild(yes);
          box.appendChild(no);
          foot.appendChild(box);
        });
        foot.appendChild(del);
      }
      card.appendChild(foot);

      $("ordersList").appendChild(card);
    });

    $("ordersList").querySelectorAll("select").forEach((sel) =>
      sel.addEventListener("change", async () => {
        sel.disabled = true;
        try {
          const patch = { status: sel.value };
          // عمولة المتاجر الشريكة: نثبّت سعر التكلفة والنسبة على الطلب أول ما تأكده، عشان تغيير النسبة بعد كده ميغيّرش الطلبات القديمة
          const ord = orders.find((x) => x.id === sel.dataset.id);
          if (ord && window.KOLLO_PARTNER && sel.value !== "canceled") {
            const st = await KOLLO_PARTNER.stampFor(ord);
            if (st) patch.commissionStamp = st;
          }
          await db.collection("orders").doc(sel.dataset.id).update(patch);
          if (sel.value === "delivered" && ord) { ensureRatingAccess(ord); ensureReferralGift(ord); ensureDeliveredCounters(ord); }
        } catch (err) {
          console.warn(err);
          alert("مقدرناش نحفظ الحالة، جرب تاني");
        }
        sel.disabled = false;
      })
    );
  }
})();
