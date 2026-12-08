// ============================================================
//  صفحة "قريباً": تسجيل حساب + كود خصم الافتتاح — كلو بحسابو
//  بتشتغل بس لما STORE.comingSoon = true في settings.js
//  العميل بيسجل (إيميل أو جوجل) فيظهرله كود الخصم وآخر يوم ليه (من COUPONS و SOON_OFFER في products.js)
// ============================================================
(function () {
  "use strict";
  if (typeof STORE === "undefined") return;
  const $ = (id) => document.getElementById(id);
  const KEY_LS = "kollo_key";
  const OPEN_LS = "kollo_open";     // علامة على الجهاز إن الستور مفتوح (بتتأكد من قاعدة البيانات كل مرة)
  const hasDb = !!(window.firebase && firebase.firestore);

  /* ---------- فتح الستور من غير نشر كود ----------
     الأدمن بيدوس زرار في لوحة الطلبات، بيتحط siteSettings/store.open = true،
     وكل صفحة "قريباً" مفتوحة بتفتح الستور في نفس اللحظة من غير أي رفع ملفات.
     العلامة على الجهاز (kollo_open) بتخلي الصفحة تبدأ ستور عادي من غير أي رجفة،
     وبتتأكد من قاعدة البيانات في كل مرة — لو الستور اتقفل تاني، صفحة "قريباً" بترجع. */
  const openRef = () => firebase.firestore().collection("siteSettings").doc("store");
  let markedOpen = false;
  try { markedOpen = localStorage.getItem(OPEN_LS) === "1"; } catch (e) {}
  if (hasDb && markedOpen) {
    openRef().get().then((d) => {
      if (!(d.exists && d.data().open === true)) {
        try { localStorage.removeItem(OPEN_LS); } catch (e) {}
        location.reload();
      }
    }).catch(() => {});   // لو النت وقع، منقفلش الستور في وش العميل
  }
  function openStoreNow() {
    try { localStorage.setItem(OPEN_LS, "1"); } catch (e) {}
    STORE.comingSoon = false;
    document.documentElement.classList.remove("coming-soon");
    const s = document.querySelector(".soon");
    if (s) s.hidden = true;
    location.reload();     // الصفحة تبدأ من الأول كستور مفتوح (العروض ونافذة الحساب تشتغل عادي)
  }

  /* ---------- مفتاح الدخول: لو الجهاز عنده مفتاح متسجل، نتأكد إنه لسه شغال (المفاتيح بتتوقف من لوحة الطلبات) ---------- */
  if (STORE.keyed && !STORE.comingSoon) {
    if (hasDb) {
      let k = ""; try { k = localStorage.getItem(KEY_LS) || ""; } catch (e) {}
      if (k) firebase.firestore().collection("accessKeys").doc(k).get().then((d) => {
        if (!d.exists || d.data().active !== true) { try { localStorage.removeItem(KEY_LS); } catch (e) {} location.reload(); }
      }).catch(() => {});   // لو النت وقع نسيبه داخل
    }
    return;
  }
  if (!STORE.comingSoon) return;

  // بنراقب مستند الفتح: أول ما الأدمن يفتح الستور، الصفحة دي بتفتح على طول
  if (hasDb) {
    try { openRef().onSnapshot((d) => { if (d.exists && d.data().open === true) openStoreNow(); }, () => {}); } catch (e) {}
  }

  /* ---------- واتساب وانضم كبراند ---------- */
  const wa = STORE.whatsapp ? "https://wa.me/" + String(STORE.whatsapp).replace(/\D/g, "") : "";
  if (wa && $("soonWa")) {
    $("soonWa").href = wa + "?text=" + encodeURIComponent("أهلاً كلو بحسابو، عندي استفسار.");
    $("soonBrandWa").href = wa + "?text=" + encodeURIComponent("أهلاً كلو بحسابو، أنا براند وعايز أشارك معاكم في الستور.");
  } else {
    if ($("soonWa")) $("soonWa").hidden = true;
    if ($("soonBrandWa")) $("soonBrandWa").removeAttribute("href");
  }

  /* ---------- عندك مفتاح؟ ---------- */
  if (hasDb && $("soonKeyLink")) {
    $("soonKeyLink").hidden = false;
    $("soonKeyLink").addEventListener("click", () => { $("soonKeyBox").hidden = !$("soonKeyBox").hidden; if (!$("soonKeyBox").hidden) $("soonKeyIn").focus(); });
    const keyErr = (m) => { $("soonKeyErr").textContent = m; $("soonKeyErr").hidden = !m; };
    $("soonKeyBox").addEventListener("submit", async (e) => {
      e.preventDefault();
      keyErr("");
      const k = $("soonKeyIn").value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      if (k.length < 4) { keyErr("اكتب المفتاح"); return; }
      $("soonKeyBtn").disabled = true;
      try {
        const d = await firebase.firestore().collection("accessKeys").doc(k).get();
        if (d.exists && d.data().active === true) {
          try { localStorage.setItem(KEY_LS, k); } catch (er) { keyErr("المتصفح مش مسمح يحفظ المفتاح"); $("soonKeyBtn").disabled = false; return; }
          location.reload();
          return;
        }
        keyErr("المفتاح غلط أو متوقف");
      } catch (err) { keyErr("حصلت مشكلة، اتأكد من النت وجرب تاني"); }
      $("soonKeyBtn").disabled = false;
    });
  }
  const coupon = () => (typeof SOON_OFFER !== "undefined" ? { code: SOON_OFFER.code, expires: SOON_OFFER.expires || "" } : null);
  const cp = coupon();
  const fmtDate = (s) => { const [y, m, d] = s.split("-").map(Number); return `${d}/${m}/${y}`; };

  /* ---------- النصوص من إعدادات الكوبون ---------- */
  if (cp) {
    // من غير أي نسبة أو مبلغ مكتوب في الصفحة (النسبة لسه بتتحدد)
    // من غير أي كلام عن مدة صلاحية الكود (اتشال بطلب عمرو)
    $("soonOffer").textContent = "سجّل حسابك دلوقتي واستلم كود توصيل سريع مجاني في أول طلب بعد الافتتاح.";
  } else {
    $("soonOffer").textContent = "سجّل حسابك دلوقتي وخليك أول واحد يعرف لما نفتح.";
  }

  /* ---------- عد تنازلي للافتتاح (اختياري) ---------- */
  // وصل ميعاد الافتتاح والستور لسه مقفول؟ الكلام لازم يبقى حقيقي — مفيش عدّاد بيعدّ لصفر وخلاص
  let openDay = false;
  function openDayCopy() {
    if (openDay) return;
    openDay = true;
    const k = document.querySelector(".soon-kicker"), h = document.querySelector(".soon-title"), x = document.querySelector(".soon-text");
    if (k) k.textContent = "الافتتاح النهارده · أسيوط";
    if (h) h.textContent = "بنفتح النهارده… استنى شوية";
    if (x) x.textContent = "بنجهز آخر حاجة في الستور. حدّث الصفحة بعد دقايق — أول ما يفتح هتلاقي كل حاجة جاهزة.";
    const b = $("soonCount");
    if (b) b.hidden = true;
  }
  if (STORE.launchAt) {
    const t = Date.parse(STORE.launchAt);
    if (t) {
      const box = $("soonCount");
      const tick = () => {
        const s = Math.max(0, Math.floor((t - Date.now()) / 1000));
        if (s <= 0) { openDayCopy(); return; }
        const parts = [[Math.floor(s / 86400), "يوم"], [Math.floor(s / 3600) % 24, "ساعة"], [Math.floor(s / 60) % 60, "دقيقة"]];
        box.innerHTML = "";
        parts.forEach(([n, l]) => {
          const d = document.createElement("div");
          const b = document.createElement("b"); b.textContent = String(n);
          const sm = document.createElement("small"); sm.textContent = l;
          d.append(b, sm); box.appendChild(d);
        });
      };
      box.hidden = false; tick(); setInterval(tick, 30000);
      if (t <= Date.now()) openDayCopy();
    }
  }

  if (!(window.firebase && firebase.auth)) {
    $("soonForm").hidden = true;   // Firebase مش متظبط: صفحة قريباً عادية من غير تسجيل
    return;
  }
  const auth = firebase.auth();
  let loginMode = false;

  const errText = (e) => {
    const c = (e && e.code) || "";
    if (c === "kollo/no-name") return "اكتب اسمك";
    if (c === "auth/invalid-email") return "الإيميل مش مكتوب صح";
    if (c === "auth/email-already-in-use") return "الإيميل ده متسجل قبل كده. دوس على عندي حساب بالفعل وادخل بيه";
    if (c === "auth/weak-password") return "الباسورد لازم يكون 6 حروف أو أكتر";
    if (c === "auth/user-not-found" || c === "auth/wrong-password" || c === "auth/invalid-credential" || c === "auth/invalid-login-credentials") return "الإيميل أو الباسورد غلط";
    if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request") return "";
    if (c === "auth/too-many-requests") return "محاولات كتير، جرب بعد شوية";
    return "حصلت مشكلة، اتأكد من النت وجرب تاني";
  };
  // رسالة عادية (أحمر) أو رسالة نجاح (أخضر)
  const showMsg = (m, ok) => {
    const el = $("soonErr");
    el.textContent = m || "";
    el.hidden = !m;
    el.classList.toggle("ok", !!m && !!ok);
  };
  const showErr = (m) => showMsg(m, false);

  function setMode(login) {
    loginMode = login;
    $("soonName").hidden = login;
    $("soonPass").autocomplete = login ? "current-password" : "new-password";
    $("soonBtn").textContent = login ? "دخول وشوف الكود" : "سجّل واستلم كود التوصيل المجاني";
    $("soonMode").textContent = login ? "مفيش عندي حساب، عايز أسجل" : "عندي حساب بالفعل";
    $("soonForgot").hidden = !login;   // زرار "نسيت كلمة المرور" بيظهر في وضع الدخول بس
    showErr("");
  }
  $("soonMode").addEventListener("click", () => setMode(!loginMode));

  /* ---------- نسيت كلمة المرور: بيبعت لينك تغيير الباسورد على إيميل الحساب ---------- */
  $("soonForgot").addEventListener("click", async () => {
    showErr("");
    const email = $("soonEmail").value.trim();
    if (!email) { showErr("اكتب الإيميل بتاعك فوق الأول، وبعدين دوس نسيت كلمة المرور"); $("soonEmail").focus(); return; }
    const btn = $("soonForgot");
    btn.disabled = true;
    try {
      await auth.sendPasswordResetEmail(email);
      showMsg(`بعتنالك لينك تغيير كلمة المرور على ${email}. بص على صندوق الوارد والسبام.`, true);
    } catch (e) {
      const c = (e && e.code) || "";
      showErr(
        c === "auth/user-not-found" ? "الإيميل ده مش متسجل عندنا. اتأكد من الإيميل، أو اعمل حساب جديد"
        : c === "auth/invalid-email" ? "الإيميل مش مكتوب صح"
        : c === "auth/too-many-requests" ? "محاولات كتير، استنى شوية وجرب تاني"
        : c === "auth/network-request-failed" ? "مفيش نت، اتأكد من الاتصال وجرب تاني"
        : "حصلت مشكلة، جرب تاني"
      );
    }
    btn.disabled = false;
  });

  $("soonSignup").addEventListener("submit", async (e) => {
    e.preventDefault();
    showErr("");
    if (!$("soonConsent").checked) { showErr("لازم توافق على سياسة الخصوصية الأول"); return; }
    const email = $("soonEmail").value.trim(), pass = $("soonPass").value, name = $("soonName").value.trim();
    $("soonBtn").disabled = true;
    try {
      if (loginMode) await auth.signInWithEmailAndPassword(email, pass);
      else {
        if (name.length < 2) throw { code: "kollo/no-name" };
        // رقم الواتساب اختياري: فاضي = نسجل من غير رقم، ومكتوب = لازم يكون رقم صح
        const wa = String(($("soonWa") || {}).value || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[\s-]/g, "");
        if (wa && !/^01[0125]\d{8}$/.test(wa)) throw { code: "kollo/bad-wa" };
        const cred = await auth.createUserWithEmailAndPassword(email, pass);
        await cred.user.updateProfile({ displayName: name });
        try {
          const rec = {
            name: name, email: cred.user.email || "",
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          };
          if (wa) rec.whatsapp = wa;
          await firebase.firestore().collection("users").doc(cred.user.uid).set(rec, { merge: true });
        } catch (e) { console.warn("Kollo: حفظ بيانات الحساب فشل", e); }
        refresh(cred.user);
      }
    } catch (err) { showErr(err && err.code === "kollo/bad-wa" ? "رقم واتساب مش صحيح" : errText(err)); }
    $("soonBtn").disabled = false;
  });
  $("soonGoogle").addEventListener("click", async () => {
    showErr("");
    if (!$("soonConsent").checked) { showErr("لازم توافق على سياسة الخصوصية الأول"); return; }
    try { await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()); } catch (err) { showErr(errText(err)); }
  });
  $("soonOut").addEventListener("click", () => auth.signOut().then(() => auth.signInAnonymously().catch(() => {})));
  $("soonCode").addEventListener("click", () => {
    const code = $("soonCode").textContent;
    const done = () => { $("soonCode").dataset.t = code; $("soonCode").textContent = "اتنسخ ✓"; setTimeout(() => ($("soonCode").textContent = code), 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(code).then(done, () => {});
  });

  /* ---------- الحالة: مسجّل ولا لأ ---------- */
  function refresh(u) {
    const real = u && !u.isAnonymous ? u : null;
    $("soonForm").hidden = !!real;
    $("soonDone").hidden = !real;
    if (real) {
      const nm = (real.displayName || "").split(" ")[0];
      $("soonHi").textContent = nm ? `أهلاً ${nm}! حسابك اتسجل` : "حسابك اتسجل";
      $("soonCode").textContent = cp ? cp.code : "";
      $("soonCode").hidden = !cp;
      // سطر الصلاحية اتشال من الصفحة خالص
    }
  }
  auth.onAuthStateChanged(refresh);
})();
