// ============================================================
//  شاشة الطلب الجديدة — كله بحسابو
//  1) فورم على خطوات (متابعة/رجوع) مع شريط تقدّم
//  2) الطلب بيتسجل في قاعدة البيانات مباشرة (من غير واتساب)
//  3) بيانات العميل بتتحفظ وبتتملى لوحدها المرة الجاية
//  الملف ده بيكمّل script.js من غير ما يغيّر فيه حاجة.
// ============================================================

(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const STEP_NAMES = ["الاسم", "رقم التليفون", "المنطقة", "العنوان", "طريقة الدفع"];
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
      $("savedBody").innerHTML =
        `<b>${p.name}</b><br>${p.phone}<br>${p.area}${p.slotText ? " — " + p.slotText : ""}<br>${p.address}${p.notes ? `<br>ملاحظات: ${p.notes}` : ""}`;
      fillForm(p);
      setView("saved");
    } else {
      setView("wizard");
    }
  }

  /* ---------- ملء الفورم من بيانات محفوظة ---------- */
  function fillForm(p) {
    $("custName").value = p.name || "";
    $("custPhone").value = p.phone || "";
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
      return /^01[0125]\d{8}$/.test(p) ? "" : "رقم التليفون مش صحيح";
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
  function showSuccess(orderId) {
    $("orderNo").textContent = "#" + String(orderId || "").slice(-6).toUpperCase();
    $("successModal").hidden = false;
    document.body.classList.add("no-scroll");
  }

  /* ---------- إرسال الطلب: التسجيل المباشر في النظام ---------- */
  // بنحتفظ بالنسخة القديمة (واتساب) كاحتياطي لو Firebase لسه مش متظبط
  const whatsappFinalize = window.finalizeOrder;

  window.finalizeOrder = async function (data) {
    // لو Firebase مش متظبط لسه: النظام القديم (واتساب) زي ما هو
    if (!(window.KOLLO && KOLLO.enabled && KOLLO.user)) {
      whatsappFinalize(data);
      return;
    }

    const t = getTotals();   // نحسبها قبل ما نفضّي السلة
    const submitBtns = [$("wizSubmit")];
    submitBtns.forEach((b) => { b.disabled = true; b.textContent = "جاري تسجيل الطلب..."; });

    const orderId = await KOLLO.saveOrder({
      name: data.name, phone: data.phone, area: data.area,
      address: data.address, notes: data.notes || "",
      items: cart.map((i) => {
        const p = PRODUCTS.find((x) => x.id === i.id);
        return { id: i.id, name: p.name, size: i.size || "", qty: i.qty, price: p.price, vendor: p.vendor || "" };
      }),
      subtotal: t.subtotal, discount: t.discount,
      coupon: t.discount > 0 && appliedCoupon ? appliedCoupon.code : "",
      delivery: t.delivery, deliveryFree: t.free, total: t.total,
      slotText: t.slotText || "", payLabel: PAY_LABELS[selectedPay()]
    });

    submitBtns.forEach((b) => { b.disabled = false; b.textContent = "تأكيد الطلب"; });

    if (!orderId) {
      $("formError").textContent = "حصلت مشكلة في تسجيل الطلب. اتأكد من النت وجرب تاني.";
      $("formError").hidden = false;
      return;   // السلة لسه زي ما هي، العميل ميخسرش حاجة
    }

    // الطلب اتسجل: نحفظ بيانات العميل ونفضّي السلة
    if (t.streak.ok) saveStreak(t.streak.day);
    saveCustLocal(data);
    if (KOLLO.user && !KOLLO.user.isAnonymous) KOLLO.saveProfile(data);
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
    showSuccess(orderId);
  };

  /* ---------- ربط الأحداث ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    $("wizNext").addEventListener("click", wizNext);
    $("wizBack").addEventListener("click", () => showStep(cur - 1));
    $("editSaved").addEventListener("click", () => { editingSaved = true; decideView(); });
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
    // لو Firebase لسه مش متظبط، الطلب بينبعت واتساب زي الأول — نعدّل الجملة اللي تحت الزرار
    if (!(window.KOLLO && KOLLO.enabled)) {
      const hint = document.querySelector("#wizard .hint");
      if (hint) hint.textContent = "هتتحول لواتساب برسالة جاهزة، دوس إرسال لتأكيد الطلب.";
      $("wizSubmit").textContent = "إرسال الطلب على واتساب";
    }
    // نعيد حساب العرض أول ما السلة تتفتح ولو حالة الدخول اتغيرت
    $("openCart").addEventListener("click", () => setTimeout(decideView, 50));
    window.addEventListener("kollo-auth", refreshProfile);
    refreshProfile();
  });
})();
