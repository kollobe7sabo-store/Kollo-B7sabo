// ============================================================
//  صندوق الشكاوي والمقترحات — كلو بحسابو
//  زرار عايم (فوق زرار الواتس) بيفتح نافذة: العميل يختار شكوى أو اقتراح ويكتب رسالته.
//  العميل بيشوف رسايله هو بس وردنا عليها. الأدمن بيشوف الكل ويرد من لوحة الأدمن (تبويب الشكاوي).
//
//  الهيكل في Firestore:  feedback/{رقم تلقائي}
//    عميل (create):  uid, kind ("complaint"|"suggestion"), text, name, phone, status:"new", createdAt
//    أدمن (update):  reply, repliedAt, status:"replied"
//  القواعد في firestore.rules.txt. مفيش حاجة هنا محتاجة تتعدل.
// ============================================================
(function () {
  "use strict";
  const KOLLO = window.KOLLO;
  if (!KOLLO || !KOLLO.enabled || !window.firebase) return;   // من غير Firebase مفيش صندوق
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MAX_TEXT = 600, MAX_NAME = 40, GAP_MS = 2 * 60 * 1000, DAILY_MAX = 5;
  const LS = "kollo_feedback_times";
  const KIND_AR = { complaint: "شكوى", suggestion: "اقتراح" };

  /* ---------- الزرار والنافذة ---------- */
  const fab = document.createElement("button");
  fab.type = "button"; fab.id = "floatFeedback"; fab.className = "float-feedback";
  fab.setAttribute("aria-label", "الشكاوي والمقترحات");
  fab.innerHTML = '<svg class="ico"><use href="#i-feedback"/></svg>';
  const modal = document.createElement("div");
  modal.className = "modal"; modal.id = "feedbackModal"; modal.hidden = true;
  modal.innerHTML = `<div class="modal-box fb-box" role="dialog" aria-modal="true" aria-labelledby="fbTitle">
      <button class="icon-btn modal-close" id="fbClose" type="button" aria-label="إغلاق">✕</button>
      <h2 id="fbTitle">الشكاوي والمقترحات</h2>
      <p class="fb-sub">عندك فكرة جديدة أو شكوى من حاجة؟ اكتبلنا وهنرد عليك هنا.</p>
      <form id="fbForm" autocomplete="off">
        <div class="fb-kind" role="radiogroup" aria-label="نوع الرسالة">
          <label><input type="radio" name="fbKind" value="suggestion" checked> اقتراح</label>
          <label><input type="radio" name="fbKind" value="complaint"> شكوى</label>
        </div>
        <textarea id="fbText" name="fbText" rows="4" maxlength="${MAX_TEXT}" placeholder="اكتب رسالتك هنا..." required></textarea>
        <input type="text" id="fbName" name="fbName" maxlength="${MAX_NAME}" placeholder="اسمك (اختياري)" autocomplete="name">
        <input type="tel" id="fbPhone" name="fbPhone" inputmode="numeric" maxlength="11" placeholder="رقم موبايلك لو عايزنا نتواصل معاك (اختياري)" autocomplete="tel">
        <small class="fb-priv">رقمك واسمك بيظهروا لفريق كلو بحسابو بس، مش لباقي العملاء.</small>
        <input type="text" id="fbHp" tabindex="-1" autocomplete="off" aria-hidden="true" class="hp-field">
        <p class="fb-msg" id="fbMsg" hidden></p>
        <button type="submit" class="btn-whats" id="fbSend">ابعت</button>
      </form>
      <p class="fb-hint" id="fbHint" hidden>ملحوظة: عشان تلاقي ردنا دايماً حتى لو غيرت الجهاز، سجّل دخول من زر (حسابي).</p>
      <h3 class="fb-h3">رسايلك وردودنا</h3>
      <div id="fbList"></div>
    </div>`;
  document.body.append(fab, modal);

  // أي زرار في الموقع يقدر يفتح الصندوق: KOLLO.openFeedback()
  KOLLO.openFeedback = () => open();

  const msg = (t, ok) => { const m = $("fbMsg"); m.textContent = t; m.hidden = !t; m.classList.toggle("ok", !!ok); };
  function close() { modal.hidden = true; document.body.classList.remove("no-scroll"); }
  async function open() {
    modal.hidden = false;
    document.body.classList.add("no-scroll");
    msg("");
    const u = firebase.auth().currentUser;
    $("fbHint").hidden = !!(u && !u.isAnonymous);
    loadMine();
  }
  fab.addEventListener("click", open);
  $("fbClose").addEventListener("click", close);
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) close(); });

  /* ---------- مين العميل (حساب حقيقي أو مجهول تلقائي) ---------- */
  function currentUid() {
    const au = firebase.auth();
    if (au.currentUser) return Promise.resolve(au.currentUser.uid);
    return new Promise((res) => {
      const off = au.onAuthStateChanged((u) => { if (u) { off(); res(u.uid); } });
      setTimeout(() => { off(); res(""); }, 6000);
    });
  }

  /* ---------- رسايلي وردودنا ---------- */
  async function loadMine() {
    const box = $("fbList");
    box.innerHTML = '<p class="fb-empty">بنحمّل...</p>';
    try {
      const uid = await currentUid();
      if (!uid) { box.innerHTML = '<p class="fb-empty">مش قادرين نتصل دلوقتي.</p>'; return; }
      // بنسأل بالـ uid بتاعه بس (القواعد بتسمح بكده بس)، ونرتب هنا من غير ما نحتاج index
      const snap = await firebase.firestore().collection("feedback").where("uid", "==", uid).limit(50).get();
      const rows = snap.docs.map((d) => d.data());
      rows.sort((a, b) => (b.createdAt ? b.createdAt.toMillis() : Date.now()) - (a.createdAt ? a.createdAt.toMillis() : Date.now()));
      box.innerHTML = rows.length
        ? rows.map((m) => `<div class="fb-item">
            <div class="fb-item-head"><b>${esc(KIND_AR[m.kind] || "رسالة")}</b><span class="fb-st ${m.reply ? "done" : ""}">${m.reply ? "اتردّ عليها" : "مستنية الرد"}</span></div>
            <p>${esc(m.text)}</p>
            ${m.reply ? `<div class="fb-reply"><b>ردنا:</b> ${esc(m.reply)}</div>` : ""}
          </div>`).join("")
        : '<p class="fb-empty">لسه ما بعتّش رسايل.</p>';
    } catch (e) {
      console.warn("feedback read", e);
      box.innerHTML = '<p class="fb-empty">مقدرناش نحمّل رسايلك دلوقتي.</p>';
    }
  }

  /* ---------- الإرسال ---------- */
  function times() {
    try { return (JSON.parse(localStorage.getItem(LS)) || []).filter((x) => Date.now() - x < 864e5); } catch (e) { return []; }
  }
  $("fbForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if ($("fbHp").value) return;                                       // خانة مخفية للروبوتات
    const kind = (document.querySelector('input[name="fbKind"]:checked') || {}).value;
    const text = $("fbText").value.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT);
    const name = $("fbName").value.replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
    const phone = $("fbPhone").value.replace(/\D/g, "");
    if (kind !== "complaint" && kind !== "suggestion") return msg("اختار شكوى أو اقتراح.");
    if (text.length < 3) return msg("اكتب رسالتك الأول.");
    if (phone && !/^01[0-9]{9}$/.test(phone)) return msg("رقم الموبايل مش صحيح (11 رقم بيبدأ بـ 01) أو سيبه فاضي.");
    if (/https?:|www\./i.test(text + " " + name)) return msg("ممنوع اللينكات في الرسايل.");
    const t = times();
    if (t.length && Date.now() - t[t.length - 1] < GAP_MS) return msg("استنى دقيقتين قبل ما تبعت رسالة تانية.");
    if (t.length >= DAILY_MAX) return msg("وصلت الحد اليومي للرسايل من الجهاز ده.");
    $("fbSend").disabled = true;
    msg("");
    try {
      const uid = await currentUid();
      if (!uid) throw new Error("no-auth");
      await firebase.firestore().collection("feedback").add({
        uid, kind, text, name, phone, status: "new",
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      t.push(Date.now());
      try { localStorage.setItem(LS, JSON.stringify(t)); } catch (err) {}
      $("fbText").value = ""; $("fbPhone").value = "";
      msg("وصلتنا رسالتك، شكراً ليك. هتلاقي ردنا تحت هنا.", true);
      loadMine();
    } catch (err) {
      console.warn("feedback send", err);
      msg(err && err.code === "permission-denied" ? "الرسالة مش مقبولة (ممكن يكون فيها لينك أو بيانات غلط)." : "حصلت مشكلة، جرب تاني.");
    }
    $("fbSend").disabled = false;
  });
})();
