// ============================================================
//  شاشة الطلب الجديدة — كلو بحسابو
//  1) فورم على خطوات (متابعة/رجوع) مع شريط تقدّم
//  2) الطلب بيتسجل في قاعدة البيانات مباشرة (من غير واتساب)
//  3) بيانات العميل بتتحفظ وبتتملى لوحدها المرة الجاية
//  الملف ده بيكمّل script.js من غير ما يغيّر فيه حاجة.
// ============================================================

(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const STEP_NAMES = ["الاسم", "بيانات التواصل", "المنطقة", "العنوان", "طريقة الدفع"];
  const TOTAL = STEP_NAMES.length;
  let cur = 1;
  let savedProfile = null;    // بيانات محفوظة في حساب العميل (Firestore)
  let editingSaved = false;   // العميل داس "تعديل المكان"

  /* ---------- عرض خطوة معينة ---------- */
  function showStep(n) {
    cur = n;
    document.querySelectorAll("#wizard .wiz-step").forEach((s) => {
      s.hidden = Number(s.dataset.step) !== n;
    });
    $("wizBar").style.width = (n / TOTAL) * 100 + "%";
    $("wizStepNum").textContent = `خطوة ${n} من ${TOTAL}: ${STEP_NAMES[n - 1]}`;
    $("wizBack").hidden = n === 1;
    $("wizNext").hidden = n === TOTAL;
    $("wizSubmit").hidden = n !== TOTAL;
    const input = document.querySelector(`#wizard .wiz-step[data-step="${n}"] input, #wizard .wiz-step[data-step="${n}"] textarea, #wizard .wiz-step[data-step="${n}"] select`);
    if (input) setTimeout(() => input.focus(), 60);
  }

  /* ---------- وضع "بيانات محفوظة" مقابل الفورم ---------- */
  function setView(mode) {
    const saved = mode === "saved";
    $("savedCard").hidden = !saved;
    $("wizSteps").hidden = saved;
    $("wizNavRow").hidden = false;
    $("wizBack").hidden = true;
    $("wizNext").hidden = true;
    $("wizSubmit").hidden = false;
    if (!saved) showStep(1);
  }

  function decideView() {
    if (savedProfile && !editingSaved) {
      const p = savedProfile;
      // بيانات العميل بتترسم كنص (textContent) مش HTML — حماية من أي كود متخبّي فيها
      const body = $("savedBody");
      body.textContent = "";
      const nb = document.createElement("b");
      nb.textContent = p.name;
      body.appendChild(nb);
      body.appendChild(document.createElement("br"));
      body.appendChild(document.createTextNode(`التليفون: ${p.phone}`));
      body.appendChild(document.createElement("br"));
      body.appendChild(document.createTextNode(`واتساب: ${p.whatsapp}`));
      body.appendChild(document.createElement("br"));
      body.appendChild(document.createTextNode(`${p.area}${p.slotText ? " — " + p.slotText : ""}`));
      body.appendChild(document.createElement("br"));
      body.appendChild(document.createTextNode(p.address));
      if (p.notes) {
        body.appendChild(document.createElement("br"));
        body.appendChild(document.createTextNode(`ملاحظات: ${p.notes}`));
      }
      fillForm(p);
      if (p.whatsapp && !editingSaved) {
        setView("saved");
      } else {
        setView("wizard");
      }
    } else {
      setView("wizard");
    }
  }

  /* ---------- ملء الفورم من بيانات محفوظة ---------- */
  function fillForm(p) {
    $("custName").value = p.name || "";
    $("custPhone").value = p.phone || "";
    $("custWhatsapp").value = p.whatsapp || "";
    $("custArea").value = p.area || "";
    $("custArea").dispatchEvent(new Event("change"));   // عشان مواعيد التوصيل تظهر لو منطقته فيها
    $("custAddress").value = p.address || "";
    $("custNotes").value = p.notes || "";
  }

  /* ---------- التحقق من كل خطوة ---------- */
  function stepError(n) {
    if (n === 1) return $("custName").value.trim().length < 2 ? "اكتب اسمك" : "";
    if (n === 2) {
      const p = $("custPhone").value.trim().replace(/[\s-]/g, "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
      if (!/^01[0125]\d{8}$/.test(p)) return "رقم التليفون مش صحيح";
      const whatsapp = $("custWhatsapp").value.trim().replace(/[\s-]/g, "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
      return /^01[0125]\d{8}$/.test(whatsapp) ? "" : "رقم واتساب مش صحيح";
    }
    if (n === 3) {
      if (!$("custArea").value) return "اختار المنطقة";
      if (isSlotArea($("custArea").value) && !deliverySlot) return "اختار ميعاد التوصيل";
      return "";
    }
    if (n === 4) return $("custAddress").value.trim().length < 6 ? "اكتب العنوان بالتفصيل" : "";
    return "";
  }

  function wizNext() {
    const err = stepError(cur);
    if (err) {
      $("formError").textContent = err;
      $("formError").hidden = false;
      return;
    }
    $("formError").hidden = true;
    showStep(cur + 1);
  }

  /* ---------- حفظ بيانات العميل محلياً (للزائر) ---------- */
  function saveCustLocal(d) {
    try { localStorage.setItem("kollo_cust", JSON.stringify(d)); } catch (e) {}
  }
  function loadCustLocal() {
    try { return JSON.parse(localStorage.getItem("kollo_cust") || "null"); } catch (e) { return null; }
  }

  /* ---------- تحميل البيانات المحفوظة في الحساب ---------- */
  async function refreshProfile() {
    if (window.KOLLO && KOLLO.enabled && KOLLO.user && !KOLLO.user.isAnonymous) {
      savedProfile = await KOLLO.getProfile();
    } else {
      savedProfile = null;
    }
    if (!savedProfile) {
      // زائر: نملى من آخر بيانات اتكتبت على الجهاز ده بس
      const local = loadCustLocal();
      if (local && !$("custName").value) fillForm(local);
    }
    editingSaved = false;
    decideView();
  }

  /* ---------- نافذة نجاح الطلب ---------- */
  function showSuccess(orderId, payMethod, total, profileSaveFailed, bespokeBag) {
    $("orderNo").textContent = "#" + String(orderId || "").slice(-6).toUpperCase();
    // شنط SHR: العميل لازم يشوف إن شنطته بتتعمل له لوحده
    const bs = $("successShr");
    if (bs) bs.hidden = !bespokeBag;
    $("successNote").textContent = profileSaveFailed
      ? "تم تسجيل طلبك، لكن تعذر حفظ بيانات التواصل في حسابك. عدّل بياناتك عند الطلب القادم."
      : "هنتواصل معاك على رقم واتساب المسجل لتأكيد الطلب وترتيب التوصيل.";
    // خطوة الدفع الإلكتروني: محفظة أو InstaPay بس، الكاش زي ما هو
    const sp = $("successPay");
    const isWallet = payMethod === "wallet";
    const isInsta = payMethod === "instapay";
    sp.hidden = !(isWallet || isInsta);
    if (!sp.hidden) {
      $("spAmount").textContent = money(total);
      $("spWallet").hidden = !isWallet;
      $("spInsta").hidden = !isInsta;
      if (isWallet) {
        const numRaw = String(STORE.wallet.number || "");
        $("spWalletNo").textContent = numRaw;
        // كود تحويل فودافون كاش: *9*7*الرقم*المبلغ# — بيفتح شاشة الاتصال جاهز
        const num = numRaw.replace(/\D/g, "");
        if (/^01[0-9]{9}$/.test(num)) {
          $("spUssd").hidden = false;
          $("spUssd").href = `tel:*9*7*${num}*${Math.round(Number(total) || 0)}%23`;
        } else {
          $("spUssd").hidden = true;   // الرقم لسه مش متظبط في products.js
        }
      }
      if (isInsta) {
        $("spIpa").textContent = STORE.instapay.handle || "";
        // لينك ipn.eg من تطبيق InstaPay (اختياري): لو متضاف في products.js يظهر الزرار
        const link = String(STORE.instapay.link || "");
        if (/^https:\/\//.test(link)) {
          $("spIpaOpen").hidden = false;
          $("spIpaOpen").href = link;
        } else {
          $("spIpaOpen").hidden = true;
        }
      }
    }
    $("successModal").hidden = false;
    document.body.classList.add("no-scroll");
  }

  /* ---------- زراير النسخ في خطوة الدفع ---------- */
  function wireCopy(btnId, getText) {
    $(btnId).addEventListener("click", async () => {
      const text = getText();
      const b = $(btnId);
      try {
        await navigator.clipboard.writeText(text);
      } catch (e) {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (e2) {}
        ta.remove();
      }
      b.textContent = "اتنسخ ✓";
      setTimeout(() => { b.textContent = btnId === "spWalletCopy" ? "نسخ الرقم" : "نسخ العنوان"; }, 2000);
    });
  }

  /* ---------- إرسال الطلب: التسجيل المباشر في النظام ---------- */
  window.finalizeOrder = async function (data) {
    // الطلب بيتسجل في النظام بس (مفيش واتساب). لو الاتصال مش جاهز نوقف ونقول للعميل، والسلة تفضل زي ما هي
    if (!(window.KOLLO && KOLLO.enabled && KOLLO.user)) {
      $("formError").textContent = "الاتصال بالنظام مش جاهز دلوقتي. اتأكد من النت وجرب تاني بعد ثواني.";
      $("formError").hidden = false;
      return;
    }

    const t = getTotals();   // نحسبها قبل ما نفضّي السلة
    const payMethod = selectedPay();   // ناخدها قبل ما الفورم تتصفّر
    // الطلب فيه شنطة من SHR؟ (لازم تتحدد قبل ما السلة تتضفّر)
    const bespokeBag = cart.some((i) => {
      const p = PRODUCTS.find((x) => Number(x.id) === Number(i.id));
      return !!(p && (p.brand === "SHR" || p.vendor === "SHR"));
    });
    const submitBtns = [$("wizSubmit")];
    submitBtns.forEach((b) => { b.disabled = true; b.textContent = "جاري تسجيل الطلب..."; });

    const payload = {
      name: data.name, phone: data.phone, whatsapp: data.whatsapp, area: data.area,
      address: data.address, notes: data.notes || "",
      items: cart.map((i) => {
        const p = PRODUCTS.find((x) => x.id === i.id);
        return { id: i.id, name: p.name, size: i.size || "", flavour: i.flavour || "", qty: i.qty, price: (typeof sizePrice === "function" ? sizePrice(p, i.size) : p.price), vendor: p.vendor || "" };
      }),
      subtotal: t.subtotal, discount: t.discount,
      coupon: appliedCoupon && !t.giftId ? appliedCoupon.code : "",
      delivery: t.delivery, deliveryFree: t.free, total: t.total,
      giftId: t.giftId || "", refFrom: !!(window.KOLLO_REF && KOLLO_REF.claim && KOLLO_REF.claim.uid),
      marketerCode: window.KOLLO_MARKETER ? KOLLO_MARKETER.code : "",
      marketerId: window.KOLLO_MARKETER ? KOLLO_MARKETER.code : "",
      slotText: t.slotText || "", payLabel: PAY_LABELS[selectedPay()]
    };
    // دعم الطلبة: الحقل بيتبعت بس لو العميل دوس الزرار — سطر لوحده، مش داخل في المنتجات ولا الخصم ولا التوصيل
    if (Number(t.donation) > 0) payload.donation = Number(t.donation);
    const orderId = await KOLLO.saveOrder(payload);

    if (!orderId) {
      submitBtns.forEach((b) => { b.disabled = false; b.textContent = "تأكيد الطلب"; });
      // الدعم اترفض من القواعد؟ بنشيله من السلة عشان العميل يدوس تأكيد تاني ويتحل الأمر
      if (KOLLO.lastError === "donation") {
        try { uniSupportOn = false; renderUniSupport(); renderCart(); } catch (e) {}
      }
      $("formError").textContent = KOLLO.lastError === "gift-invalid"
        ? "الهدية اللي على السلة مبقاش ينفع تستخدمها (اتستخدمت قبل كده أو انتهت). شيلها من السلة وكمّل الطلب."
        : KOLLO.lastError === "ref-invalid"
        ? "هدية الترحيب اتستخدمت قبل كده أو الحملة خلصت. شيلها وكمّل الطلب عادي."
        : KOLLO.lastError === "coupon-used"
        ? "كود الخصم ده استخدمته قبل كده على حسابك. شيل الكود وكمّل الطلب."
        : KOLLO.lastError === "coupon-invalid"
        ? "كود الخصم مبقاش صالح دلوقتي (اتغيّر أو انتهى). شيله من السلة وكمّل الطلب، أو اطلب كود تاني."
        : KOLLO.lastError === "coupon-login"
        ? "كود الخصم ده لحسابات مسجلة بس. سجّل دخول أو شيل الكود."
        : KOLLO.lastError === "stock"
        ? "الكمية المطلوبة من منتج في السلة مبقتش متاحة (خلصت أو قربت تخلص). شيل المنتج أو قلّل الكمية وجرب تاني."
        : KOLLO.lastError === "donation"
        ? "الدعم مش متاح دلوقتي فشلناه من الطلب. إجماليك رجع زي الأول — دوس تأكيد الطلب تاني وكمّل عادي."
        : "حصلت مشكلة في تسجيل الطلب. اتأكد من النت وجرب تاني.";
      $("formError").hidden = false;
      return;   // السلة لسه زي ما هي، العميل ميخسرش حاجة
    }

    // الطلب اتسجل: نحفظ بيانات العميل ونفضّي السلة
    if (t.streak.ok) saveStreak(t.streak.day);
    saveCustLocal(data);
    const profileSaveFailed = KOLLO.user && !KOLLO.user.isAnonymous
      ? !(await KOLLO.saveProfile(data))
      : false;
    submitBtns.forEach((b) => { b.disabled = false; b.textContent = "تأكيد الطلب"; });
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
    showSuccess(orderId, payMethod, t.total, profileSaveFailed, bespokeBag);
  };

  /* ---------- ربط الأحداث ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    $("wizNext").addEventListener("click", wizNext);
    $("wizBack").addEventListener("click", () => showStep(cur - 1));
    $("editSaved").addEventListener("click", () => { editingSaved = true; decideView(); });
    wireCopy("spWalletCopy", () => String(STORE.wallet.number || ""));
    wireCopy("spIpaCopy", () => String(STORE.instapay.handle || ""));
    $("successOk").addEventListener("click", () => {
      $("successModal").hidden = true;
      document.body.classList.remove("no-scroll");
    });
    // Enter في أي خطوة = متابعة (مش إرسال)
    $("orderForm").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.tagName !== "TEXTAREA" && cur < TOTAL && !$("wizSteps").hidden) {
        e.preventDefault();
        wizNext();
      }
    });
    // نعيد حساب العرض أول ما السلة تتفتح ولو حالة الدخول اتغيرت
    $("openCart").addEventListener("click", () => setTimeout(decideView, 50));
    window.addEventListener("kollo-auth", refreshProfile);
    refreshProfile();
  });
})();
