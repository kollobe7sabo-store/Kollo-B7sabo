// ============================================================
//  حسابات العملاء + حفظ الطلبات — كلو بحسابو
//  الملف ده بيضيف:
//   - زر "حسابي" في الهيدر (تسجيل دخول / إنشاء حساب / طلباتي)
//   - حفظ كل طلب في قاعدة بيانات Firebase بعد إرساله على واتساب
//  لو firebase-config.js لسه فاضي، الملف بيسكت خالص والموقع يشتغل
//  زي الأول بالظبط (طلبات واتساب بس) من غير أي أخطاء.
// ============================================================

(function () {
  "use strict";

  /* ---------- هل الإعدادات اتملت ولا لسه؟ ---------- */
  const configured =
    typeof firebaseConfig !== "undefined" &&
    firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== "PASTE_HERE";

  const KOLLO = { enabled: false, user: null, isAdmin: false };
  window.KOLLO = KOLLO;

  if (!configured) {
    // الإعدادات لسه مش متظبطة: نخفي زر الحساب ونكمّل عادي من غير Firebase
    const btn = document.getElementById("openAccount");
    if (btn) btn.hidden = true;
    console.info("Kollo: Firebase لسه مش متظبط (firebase-config.js فاضي) — الموقع شغال بوضع واتساب فقط.");
    return;
  }

  /* ---------- تشغيل Firebase ---------- */
  firebase.initializeApp(firebaseConfig);
  // App Check (اختياري): بيشتغل لما تحط APP_CHECK_SITE_KEY في firebase-config.js
  try { if (typeof APP_CHECK_SITE_KEY === "string" && APP_CHECK_SITE_KEY && firebase.appCheck) firebase.appCheck().activate(APP_CHECK_SITE_KEY, true); } catch (e) { console.warn("App Check", e); }
  const auth = firebase.auth();
  const db = firebase.firestore();
  KOLLO.enabled = true;

  // ثبات الجلسة: بنحفظ الدخول على الجهاز نفسه (LOCAL) مش على التاب،
  // عشان العميل يفضل مسجل دخول لحد ما يدوس "تسجيل خروج" بنفسه.
  auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(() => {});

  const $ = (id) => document.getElementById(id);

  const AR_ERRORS = {
    "auth/email-already-in-use": "الإيميل ده مسجل قبل كده، جرب تسجل دخول",
    "auth/invalid-email": "الإيميل مش صحيح",
    "auth/weak-password": "الباسورد لازم 6 حروف أو أرقام على الأقل",
    "auth/user-not-found": "مفيش حساب بالإيميل ده",
    "auth/wrong-password": "الباسورد غلط",
    "auth/invalid-credential": "الإيميل أو الباسورد غلط",
    "auth/too-many-requests": "محاولات كتير، استنى شوية وجرب تاني",
    "auth/popup-closed-by-user": "قفلت نافذة جوجل قبل ما تكمّل",
    "auth/network-request-failed": "مفيش نت، اتأكد من الاتصال"
  };
  const errText = (e) => AR_ERRORS[e.code] || "حصلت مشكلة، جرب تاني";

  /* ---------- فتح وقفل نافذة الحساب ---------- */
  function openAccount() {
    renderAccount();
    $("accountModal").hidden = false;
    document.body.classList.add("no-scroll");
  }
  function closeAccount() {
    $("accountModal").hidden = true;
    document.body.classList.remove("no-scroll");
  }

  /* ---------- رسم النافذة حسب الحالة ---------- */
  // تقدم بوكس المفاجآت: بياخد أرقامه من نفس حساب الحملة (KOLLO_REF.unlock) مش من رقم تاني
  function renderBoxProgress() {
    const box = $("accBox");
    if (!box) return;
    const un = (window.KOLLO_REF && window.KOLLO_REF.unlock) || null;
    if (!un || !un.target) { box.hidden = true; return; }
    box.hidden = false;
    box.textContent = "";
    const t = document.createElement("strong");
    t.textContent = "بوكس المفاجآت";
    const p = document.createElement("p");
    if (un.ok) {
      p.textContent = "البوكس اتفتح! وصلت للتارجت بتاع الجولة دي.";
      box.classList.add("is-ok");
    } else {
      p.textContent = `وصلت ${un.current} من ${un.target} طلب · فاضل ${un.left}`;
      box.classList.remove("is-ok");
      const bar = document.createElement("div");
      bar.className = "acc-bar";
      const fill = document.createElement("i");
      fill.style.width = Math.max(0, Math.min(100, un.pct)) + "%";
      bar.appendChild(fill);
      box.append(t, p, bar);
      return;
    }
    box.append(t, p);
  }

  function renderAccount() {
    const u = KOLLO.user && !KOLLO.user.isAnonymous ? KOLLO.user : null;
    $("accLogin").hidden = !!u;
    $("accProfile").hidden = !u;
    if (!u) stopMyOrders();   // خروج: نقفل الليسنر بتاع الطلبات
    if (u) {
      $("accName").textContent = u.displayName || u.email;
      $("accUid").textContent = u.uid;
      $("adminLink").hidden = !KOLLO.isAdmin;
      renderMyOrders();
      renderBoxProgress();
    }
  }
  window.addEventListener("kollo-ref", () => {
    if ($("accountModal") && !$("accountModal").hidden) renderBoxProgress();
  });

  /* ---------- تسجيل دخول / إنشاء حساب ---------- */
  // رقم مصري: 01 + 9 أرقام، وبنقبل الأرقام العربي (نفس قاعدة فورم الطلب)
  const WA_OK = /^01[0125]\d{8}$/;
  const normWa = (v) => String(v || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[\s-]/g, "");

  async function doLogin(e) {
    e.preventDefault();
    const btn = $("accLoginBtn");
    btn.disabled = true;
    $("accError").hidden = true;
    try {
      const email = $("accEmail").value.trim();
      const pass = $("accPass").value;
      await setRemember();
      if ($("accModeSignUp").checked) {
        const name = $("accRegName").value.trim();
        if (name.length < 2) throw { code: "kollo/no-name" };
        if (!$("accConsent").checked) throw { code: "kollo/no-consent" };
        // رقم الواتساب اختياري: لو اتساب فاضي الحساب بيتسجل عادي من غير رقم،
        // ولو اتكتب لازم يكون رقم مصري صح.
        const wa = normWa($("accWa") ? $("accWa").value : "");
        if (wa && !WA_OK.test(wa)) throw { code: "kollo/bad-wa" };
        const cred = await auth.createUserWithEmailAndPassword(email, pass);
        await cred.user.updateProfile({ displayName: name });
        try {
          const rec = {
            name: name, email: cred.user.email || "",
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          };
          if (wa) rec.whatsapp = wa;
          await db.collection("users").doc(cred.user.uid).set(rec, { merge: true });
        } catch (e) { console.warn("Kollo: حفظ بيانات الحساب فشل", e); }
      } else {
        await auth.signInWithEmailAndPassword(email, pass);
      }
    } catch (err) {
      $("accError").textContent = err.code === "kollo/no-name" ? "اكتب اسمك" : err.code === "kollo/no-consent" ? "لازم توافق على سياسة الخصوصية الأول" : err.code === "kollo/bad-wa" ? "رقم واتساب مش صحيح" : errText(err);
      $("accError").hidden = false;
    }
    btn.disabled = false;
  }

  // الدخول بيفضل محفوظ على الجهاز لحد ما العميل يدوس "تسجيل خروج" بنفسه.
  async function setRemember() {
    try { await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch (e) {}
  }

  async function doForgot() {
    const email = $("accEmail").value.trim();
    const err = $("accError");
    err.hidden = false; err.classList.remove("ok");
    if (!email) { err.textContent = "اكتب الإيميل بتاعك فوق الأول وبعدين دوس نسيت كلمة المرور"; return; }
    try {
      await auth.sendPasswordResetEmail(email);
      err.textContent = "لو الإيميل ده متسجل عندنا، بعتنا عليه لينك تغيير كلمة المرور. شوف صندوق الوارد والسبام.";
      err.classList.add("ok");
    } catch (e) {
      err.textContent = e.code === "auth/invalid-email" ? "الإيميل مش صحيح" : e.code === "auth/network-request-failed" ? "مفيش نت، اتأكد من الاتصال" : e.code === "auth/too-many-requests" ? "محاولات كتير، استنى شوية وجرب تاني" : "حصلت مشكلة، جرب تاني";
    }
  }

  async function doGoogle() {
    $("accError").hidden = true;
    try {
      await setRemember();
      await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider());
    } catch (err) {
      $("accError").textContent = errText(err);
      $("accError").hidden = false;
    }
  }

  async function doLogout() {
    const btn = $("accLogout");
    if (btn) btn.disabled = true;
    try {
      await auth.signOut();
    } catch (e) {
      $("accError").textContent = "مش قادر أسجل خروج دلوقتي، اتأكد من النت وجرب تاني";
      $("accError").hidden = false;
      if (btn) btn.disabled = false;
      return;
    }
    KOLLO.user = null;
    KOLLO.isAdmin = false;
    renderAccount();          // النافذة ترجع لشاشة الدخول على طول
    if (btn) btn.disabled = false;
    const err = $("accError");
    if (err) { err.textContent = "تم تسجيل الخروج"; err.hidden = false; err.classList.add("ok"); }
  }

  /* ---------- حفظ الطلب في قاعدة البيانات ---------- */
  // بينادى من script.js بعد ما الطلب يتبعت على واتساب
  // كود لمرة واحدة لكل حساب: المستند couponUses/{uid}_{الكود} بيتعمل مع الطلب، وقواعد Firestore بترفض تكراره
  const useDocId = (code) => KOLLO.user.uid + "_" + String(code || "").toUpperCase();
  const onceCoupon = (code) => (typeof COUPONS !== "undefined" ? COUPONS : []).find((c) => c.oncePerAccount && String(c.code).toUpperCase() === String(code || "").toUpperCase());
  KOLLO.couponUsed = async function (code) {
    if (!KOLLO.user || KOLLO.user.isAnonymous) return false;
    try {
      const d = await db.collection("couponUses").doc(useDocId(code)).get();
      return d.exists;
    } catch (e) { return false; }
  };

  // تنفيذ الطلب في قاعدة البيانات: الطلب + كود الخصم + الهدية + المخزون في عملية واحدة (كلها أو ولا حاجة)
  async function commitOrder(order) {
    const once = order.coupon ? onceCoupon(order.coupon) : null;
    const need = {};
    (order.items || []).forEach((i) => { need[String(i.id)] = (need[String(i.id)] || 0) + (Number(i.qty) || 0); });
    const tracked = Object.keys(need).filter((pid) => KOLLO.stock && typeof KOLLO.stock[pid] === "number");
    const ref = db.collection("orders").doc();
    const batch = db.batch();
    batch.set(ref, {
      ...order,
      uid: KOLLO.user.uid,
      email: KOLLO.user.email || "",
      guest: !!KOLLO.user.isAnonymous,
      status: "new",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    if (once) {
      batch.set(db.collection("couponUses").doc(useDocId(order.coupon)), {
        uid: KOLLO.user.uid,
        code: String(order.coupon).toUpperCase(),
        orderId: ref.id,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }
    if (order.giftId) {
      batch.update(db.collection("gifts").doc(order.giftId), { status: "used", usedOrderId: ref.id });
    }
    if (order.refFrom) {
      batch.update(db.collection("refFriends").doc(KOLLO.user.uid), { rewarded: true, rewardedOrderId: ref.id });
    }
    tracked.forEach((pid) => {
      batch.update(db.collection("stock").doc(pid), {
        count: firebase.firestore.FieldValue.increment(-need[pid]),
        lastOrderId: ref.id
      });
    });
    await batch.commit();
    return ref.id;
  }

  // نسخة المتجر الشريك (دُرة): بتتكتب مرة واحدة لكل طلب، وبتحتوي الاسم والتليفون
  // والأصناف والكميات وإجمالي أصناف المتجر والتاريخ بس — مفيش عنوان ولا ملاحظات ولا أي صنف تاني.
  // القواعد بتتأكد إنها نسخة من طلب حقيقي بتاع نفس العميل، ومحدش يقدر يكتبها لغيره.
  KOLLO.shareCopy = async function (order, orderId) {
    if (!orderId || !KOLLO.user) return;
    const map = (typeof SHARE_VENDORS === "object" && SHARE_VENDORS) ? SHARE_VENDORS : null;
    if (!map) return;
    const lines = (order.items || []).filter((i) => i && map[i.vendor]);
    if (!lines.length) return;
    const groups = {};
    lines.forEach((i) => { const m = map[i.vendor]; (groups[m] = groups[m] || []).push(i); });
    await Promise.all(Object.keys(groups).map((m) => {
      const items = groups[m].slice(0, 50).map((i) => ({
        name: String(i.name || "").slice(0, 120),
        size: String(i.size || "").slice(0, 20),
        qty: Math.max(1, Math.min(99, Number(i.qty) || 1)),
        price: Number(i.price) || 0
      }));
      const total = Math.round(items.reduce((sum, i) => sum + i.price * i.qty, 0) * 100) / 100;
      return db.collection("shareOrders").doc(m).collection("orders").doc(orderId).set({
        merchant: m,
        name: String(order.name || "").slice(0, 60),
        phone: String(order.phone || ""),
        items: items,
        total: total,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }));
  };

  KOLLO.saveOrder = async function (order) {
    if (!KOLLO.user) return false;              // لسه مفيش جلسة حتى مجهولة
    KOLLO.lastError = "";
    KOLLO.marketerDropped = false;
    try {
      const once = order.coupon ? onceCoupon(order.coupon) : null;
      if (once) {
        if (KOLLO.user.isAnonymous) { KOLLO.lastError = "coupon-login"; return false; }
        if (await KOLLO.couponUsed(order.coupon)) { KOLLO.lastError = "coupon-used"; return false; }
      }
      // الكمية المطلوبة من كل منتج (لو ليه مخزون محدد): نتأكد إنها متاحة
      const need = {};
      (order.items || []).forEach((i) => { need[String(i.id)] = (need[String(i.id)] || 0) + (Number(i.qty) || 0); });
      const tracked = Object.keys(need).filter((pid) => KOLLO.stock && typeof KOLLO.stock[pid] === "number");
      if (tracked.some((pid) => KOLLO.stock[pid] < need[pid])) {
        KOLLO.lastError = "stock";
        return false;
      }

      let orderId;
      try {
        orderId = await commitOrder(order);
      } catch (err) {
        // كود المسوّق اللي في اللينك مش موجود أو اتوقف: منضيّعش الطلب —
        // بنسجّله تاني من غير كود المسوّق، والعميل بيكمّل عادي.
        if (err && err.code === "permission-denied" && order.marketerCode) {
          orderId = await commitOrder(Object.assign({}, order, { marketerCode: "", marketerId: "" }));
          KOLLO.marketerDropped = true;
        } else if (err && err.code === "permission-denied" && Number(order.donation) > 0) {
          // غالباً قواعد Firestore لسه مش منشورة بخانة الدعم: منسجّلش الطلب بمبلغ
          // غير اللي العميل شايفه — بنقوله يشيل الدعم ويكمّل.
          KOLLO.lastError = "donation";
          return false;
        } else {
          throw err;
        }
      }
      // تثبيت المسوّق على حساب العميل (مرة واحدة بس — القواعد بترفض التغيير بعد كده)
      if (order.marketerCode && !KOLLO.marketerDropped && window.KOLLO_MARKETER) {
        try { await window.KOLLO_MARKETER.attribute(); } catch (e) {}
      }
      // نسخة المتجر الشريك: لو فشلت، الطلب نفسه سليم — بس الطلب ميبانش في لينك المتجر
      try { await KOLLO.shareCopy(order, orderId); } catch (e) { console.warn("Kollo: نسخة المتجر فشلت", e && e.code); }
      return orderId;
    } catch (err) {
      console.warn("Kollo: حفظ الطلب فشل", err);
      // لو فيه منتجات متتبّعة، الغالب إن حد تاني خلّص آخر قطعة قبلك
      if (err && err.code === "permission-denied") {
        if (order.giftId) KOLLO.lastError = "gift-invalid";        // الهدية اتستخدمت أو خلصت أو الخصم مش مطابق
        else if (order.coupon) KOLLO.lastError = "coupon-invalid";  // غالباً الكود اتغيّر أو اتقفل أو الخصم زاد عن المسموح
        else if (KOLLO.stock && Object.keys(KOLLO.stock).length) KOLLO.lastError = "stock";
      }
      return false;
    }
  };

  /* ---------- بيانات التوصيل المحفوظة في حساب العميل ---------- */
  KOLLO.getProfile = async function () {
    if (!KOLLO.user || KOLLO.user.isAnonymous) return null;
    try {
      const doc = await db.collection("users").doc(KOLLO.user.uid).get();
      return doc.exists ? doc.data() : null;
    } catch (err) { return null; }
  };
  KOLLO.saveProfile = async function (data) {
    if (!KOLLO.user || KOLLO.user.isAnonymous) return false;
    try {
      await db.collection("users").doc(KOLLO.user.uid).set({
        name: data.name, phone: data.phone, whatsapp: data.whatsapp, area: data.area,
        address: data.address, notes: data.notes || "",
        slotText: (typeof getTotals === "function" ? getTotals().slotText : "") || "",
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
      return true;
    } catch (err) {
      console.warn("Kollo: حفظ بيانات العميل فشل", err);
      return false;
    }
  };

  /* ---------- طلباتي (للعميل) ---------- */
  const STATUS_AR = {
    new: "جديد",
    confirmed: "اتأكد",
    shipping: "في التوصيل",
    delivered: "اتسلّم",
    canceled: "ملغي"
  };
  const moneyTxt = (n) => `${Number(n || 0).toLocaleString("en-US")} ج`;

  // الليسنر بتاع طلبات العميل: بنقفله قبل أي رسم جديد عشان ميبقاش فيه أكتر من واحد شغال
  let myOrdersUnsub = null;
  let myOrdersUnsubGuest = null;
  const myOrdersMap = new Map();   // طلبات الحساب + طلبات اتعملت كزائر بنفس رقم التليفون
  function stopMyOrders() {
    if (myOrdersUnsub) { try { myOrdersUnsub(); } catch (e) {} myOrdersUnsub = null; }
    if (myOrdersUnsubGuest) { try { myOrdersUnsubGuest(); } catch (e) {} myOrdersUnsubGuest = null; }
    myOrdersMap.clear();
  }

  // تاريخ الطلب ممكن يرجع Timestamp، أو رقم، أو نص، أو {seconds} — بنقراه كله من غير ما نقع
  function msOf(v) {
    if (!v) return 0;
    if (typeof v.toMillis === "function") return v.toMillis();
    if (typeof v === "number") return v;
    if (typeof v.seconds === "number") return v.seconds * 1000;
    const t = Date.parse(v);
    return isNaN(t) ? 0 : t;
  }

  // الطلبات بتترسم من نفس اللقطة اللي جاية من Firestore — مفيش أي نسخة محفوظة في المتصفح
  function drawMyOrders(box, snap) {
    if (!snap || snap.empty) {
      box.innerHTML = `<p class="acc-empty">لسه ماعملتش طلبات بحسابك. أول طلب تعمله وإنت مسجل دخول هيظهر هنا.</p>`;
      return;
    }
    // الطلبات اللي الأدمن حذفها (soft delete) مش بتظهر للعميل خالص
    const liveDocs = snap.docs.filter((d) => {
      const o = d.data() || {};
      return !(o.hidden === true || o.deletedAt);
    });
    if (!liveDocs.length) {
      box.innerHTML = `<p class="acc-empty">لسه ماعملتش طلبات بحسابك. أول طلب تعمله وإنت مسجل دخول هيظهر هنا.</p>`;
      return;
    }
    // ترتيب من الأحدث للأقدم (بنعمله هنا عشان منحتاجش فهرس مركّب في Firestore)
    const docs = liveDocs.slice().sort((a, b) => msOf((a.data() || {}).createdAt) - msOf((b.data() || {}).createdAt)).reverse().slice(0, 20);
    // بيانات الطلب بتترسم كنص (textContent) مش HTML — حماية من أي كود متخبّي فيها
    const STATUS_KNOWN = Object.keys(STATUS_AR);
    box.textContent = "";
    docs.forEach((d) => {
      // كل كارت لوحده جوه try: طلب واحد فيه بيانات غريبة ميقفلش القايمة كلها
      try {
      const o = d.data() || {};
      const ms = msOf(o.createdAt);
      let when = "";
      try { if (ms) when = new Date(ms).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }); } catch (e) {}
      const items = (Array.isArray(o.items) ? o.items : []).map((i) => `${i.name}${i.size ? " (" + i.size + ")" : ""} × ${i.qty}`).join("، ");
      const card = document.createElement("div");
      card.className = "order-card";
      card.dataset.orderId = d.id;
      const head = document.createElement("div");
      head.className = "order-head";
      const total = document.createElement("b");
      total.textContent = moneyTxt(o.total);
      const st = document.createElement("span");
      st.className = "order-status st-" + (STATUS_KNOWN.includes(o.status) ? o.status : "new");
      st.textContent = STATUS_AR[o.status] || o.status || "";
      head.appendChild(total);
      head.appendChild(st);
      const itemsEl = document.createElement("div");
      itemsEl.className = "order-items";
      itemsEl.textContent = items;
      const whenEl = document.createElement("div");
      whenEl.className = "order-when";
      whenEl.textContent = when;
      card.appendChild(head);
      card.appendChild(itemsEl);
      // مصاريف الخدمة 5%: سطر مشطوب في الفاتورة، ومش داخل في الإجمالي خالص
      const svcAmt = Math.round((Number(o.subtotal) || 0) * 0.05 * 100) / 100;
      if (svcAmt > 0) {
        const svcEl = document.createElement("div");
        svcEl.className = "order-when order-struck";
        svcEl.textContent = `مصاريف خدمة 5%: ${moneyTxt(svcAmt)}`;
        card.appendChild(svcEl);
      }
      // دعم الطلبة: سطر لوحده في الفاتورة، منفصل عن المنتجات والتوصيل
      if (Number(o.donation) > 0) {
        const dnEl = document.createElement("div");
        dnEl.className = "order-when";
        dnEl.textContent = `دعم الطلبة: ${moneyTxt(o.donation)}`;
        card.appendChild(dnEl);
      }
      card.appendChild(whenEl);
      // التعديل متاح للعميل بس طول ما الطلب لسه "جديد" — أول ما يتأكد أو يتسلّم بيقفل تماماً
      if (o.status === "new" && !o.customerConfirmedAt) {
        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "order-edit-btn";
        editBtn.textContent = "تعديل الطلب";
        editBtn.addEventListener("click", () => openOrderEdit(d.id, o));
        card.appendChild(editBtn);
      }
      box.appendChild(card);
      } catch (err) { console.warn("Kollo: كارت طلب", err); }
    });
  }

  // نافذة تعديل الطلب (order-edit.js) — الحفظ بيتم على مستند الطلب نفسه
  function openOrderEdit(id, o) {
    if (!window.KOLLO_ORDER_EDIT) return;
    window.KOLLO_ORDER_EDIT.open({
      order: Object.assign({}, o, { id: id }),
      save: (patch) => {
        patch.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
        return db.collection("orders").doc(id).update(patch);
      }
    });
  }

  function paintMyOrders() {
    const box = $("myOrders");
    if (!box) return;
    drawMyOrders(box, { empty: myOrdersMap.size === 0, docs: Array.from(myOrdersMap.values()) });
  }

  function renderMyOrders() {
    const box = $("myOrders");
    stopMyOrders();
    if (!KOLLO.user || KOLLO.user.isAnonymous) return;
    const uid = KOLLO.user.uid;
    box.innerHTML = `<p class="acc-loading">بنحمّل طلباتك...</p>`;
    // 1) طلبات الحساب نفسه — أول ما الأدمن يغيّر الحالة بتظهر هنا على طول من غير ريفريش
    myOrdersUnsub = db.collection("orders")
      .where("uid", "==", uid)
      .limit(50)
      .onSnapshot(
        (snap) => {
          try {
            snap.docs.forEach((d) => myOrdersMap.set(d.id, d));
            paintMyOrders();
          } catch (err) { console.warn("Kollo: طلباتي", err); }
        },
        (err) => {
          console.warn("Kollo: طلباتي", err);
          box.innerHTML = `<p class="acc-empty">مقدرناش نحمّل الطلبات دلوقتي.</p>`;
        }
      );
    // 2) طلبات اتعملت كزائر بنفس رقم تليفون الحساب (اللي بيطلب من متصفح واتساب وهو مش مسجل،
    //    أو من جهاز تاني). من غير كده الطلب بيتسجل على حساب مجهول وميبانش في "طلباتي" خالص.
    db.collection("users").doc(uid).get().then((prof) => {
      const phone = prof.exists ? String((prof.data() || {}).phone || "").trim() : "";
      if (!phone || !myOrdersUnsub) return;
      // فلتر guest==true مهم: القاعدة بتسمح بقراءة طلبات الزائر بس، ولو الاستعلام رجّع
      // طلب حساب تاني (أو طلب قديم من قبل ما يبقى فيه خانة guest) القاعدة بترفض الاستعلام
      // كله، فالطلبات كانت هتختفي من غير ما العميل يعرف. بالفلاتر دي كل اللي بيرجع مسموح.
      myOrdersUnsubGuest = db.collection("orders")
        .where("phone", "==", phone)
        .where("guest", "==", true)
        .limit(50)
        .onSnapshot(
          (snap) => {
            try {
              snap.docs.forEach((d) => {
                const o = d.data() || {};
                if (o.uid === uid) return;                 // طلبات الحساب نفسه (مش محتاجة تتكرر)
                if (o.uid && o.guest !== true) return;     // طلب حساب تاني — مش بتاعه
                myOrdersMap.set(d.id, d);
              });
              paintMyOrders();
            } catch (err) { console.warn("Kollo: طلبات زائر", err); }
          },
          (err) => { console.warn("Kollo: طلبات زائر", err && err.code); }
        );
    }).catch(() => {});
  }


  /* ---------- المحفوظات على الحساب ---------- */
  let savedReady = false;
  async function syncSaved(uid) {
    savedReady = false;
    try {
      const ref = db.collection("savedItems").doc(uid);
      const snap = await ref.get();
      const remote = snap.exists && Array.isArray(snap.data().ids) ? snap.data().ids : [];
      const merged = window.kolloSavedMerge ? window.kolloSavedMerge(remote) : remote;
      const same = merged.length === remote.length && merged.every((x) => remote.includes(x));
      if (!same || !snap.exists) await ref.set({ ids: merged, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
      savedReady = true;
    } catch (e) { console.warn("Kollo: المحفوظات على الحساب", e.code || e); }
  }
  window.addEventListener("kollo-saved", (ev) => {
    const u = auth.currentUser;
    if (!u || u.isAnonymous || !savedReady) return;
    db.collection("savedItems").doc(u.uid).set({ ids: ev.detail.slice(0, 100), updatedAt: firebase.firestore.FieldValue.serverTimestamp() }).catch((e) => console.warn("Kollo: حفظ المحفوظات", e.code || e));
  });

  /* ---------- متابعة حالة الدخول ---------- */
  auth.onAuthStateChanged((u) => {
    // دخول مجهول للزوار بس (عشان طلب الضيف يتسجل في النظام).
    // لو فيه حساب مسجل دخول مبنلمسوش خالص: النداء القديم كان بيعمل جلسة
    // مجهولة مع كل فتحة صفحة، فبيطرد العميل من حسابه كل ما يرجع للموقع.
    if (!u) auth.signInAnonymously().catch((e) => console.warn("Kollo: الدخول المجهول مش متفعّل لسه", e.code));
    KOLLO.user = u;
    const realUser = u && !u.isAnonymous ? u : null;
    KOLLO.isAdmin = !!realUser && Array.isArray(ADMIN_UIDS) && ADMIN_UIDS.includes(realUser.uid);
    const btn = $("openAccount");
    if (btn) {
      btn.classList.toggle("logged-in", !!realUser);
      btn.setAttribute("aria-label", realUser ? "حسابي" : "تسجيل الدخول");
    }
    // نافذة الحساب بتترسم في الحالتين: دخول وخروج. قبل كده كانت بتترسم
    // بس لو فيه حساب مسجل، فبعد "تسجيل خروج" كانت بتفضل شايفة الاسم والطلبات
    // والعميل يحس إن الزرار مش شغال.
    if ($("accountModal") && !$("accountModal").hidden) renderAccount();
    if (realUser) syncSaved(realUser.uid);
    if (realUser && realUser.email) backfillEmail(realUser);
    window.dispatchEvent(new Event("kollo-auth"));   // checkout.js بيسمعها عشان البيانات المحفوظة
  });

  /* ---------- إيميل الحسابات القديمة ----------
     الحسابات اللي اتسجلت قبل ما نخزّن الإيميل مالهاش إيميل في Firestore (الإيميل موجود في
     Firebase Auth بس). أول ما صاحب الحساب يدخل الموقع، بنكتب إيميله على مستنده لو مش موجود،
     عشان يبان في تبويب العملاء. مرة واحدة في الجلسة، ولو فشلت مش بنزعّج العميل. */
  let emailTried = false;
  async function backfillEmail(u) {
    if (emailTried) return;
    emailTried = true;
    try {
      const ref = db.collection("users").doc(u.uid);
      const snap = await ref.get();
      if (!snap.exists) return;
      if ((snap.data() || {}).email) return;
      await ref.update({ email: u.email });
    } catch (e) { console.warn("Kollo: تسجيل إيميل الحساب القديم", (e && e.code) || e); }
  }

  /* ---------- ربط الأزرار ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    $("openAccount").addEventListener("click", openAccount);
    $("closeAccount").addEventListener("click", closeAccount);
    $("accountModal").addEventListener("click", (e) => { if (e.target.id === "accountModal") closeAccount(); });
    $("accForm").addEventListener("submit", doLogin);
    $("accGoogle").addEventListener("click", doGoogle);
    $("accForgot").addEventListener("click", doForgot);
    $("accLogout").addEventListener("click", doLogout);
    // التنقل بين "دخول" و"إنشاء حساب" بيظهر/يخفي خانة الاسم
    document.querySelectorAll('input[name="accMode"]').forEach((r) =>
      r.addEventListener("change", () => {
        const signingUp = $("accModeSignUp").checked;
        $("accNameWrap").hidden = !signingUp;
        $("accConsentWrap").hidden = !signingUp;
        if ($("accWaWrap")) $("accWaWrap").hidden = !signingUp;
        $("accForgot").hidden = signingUp;
        $("accPass").autocomplete = signingUp ? "new-password" : "current-password";
        $("accLoginBtn").textContent = signingUp ? "إنشاء الحساب" : "تسجيل الدخول";
      })
    );
  });
})();
