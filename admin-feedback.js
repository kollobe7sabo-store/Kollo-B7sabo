// ============================================================
//  لوحة الأدمن: الشكاوي والمقترحات — كلو بحسابو
//  تبويب جديد جنب الطلبات: بيعرض كل رسايل العملاء (شكاوي ومقترحات) وتكتب الرد عليها.
//  العميل بيشوف ردك في صندوق الشكاوي عنده. للأدمن بس (ADMIN_UIDS).
//  كل النصوص بتترسم كنص عادي (textContent) مش HTML.
// ============================================================
(function () {
  "use strict";
  if (typeof firebaseConfig === "undefined" || !firebaseConfig.apiKey || firebaseConfig.apiKey === "PASTE_HERE") return;
  const $ = (id) => document.getElementById(id);
  const db = firebase.firestore();
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const KIND_AR = { complaint: "شكوى", suggestion: "اقتراح" };
  const view = $("feedbackView");
  const tabBtn = $("fbTab");
  let rows = [], filter = "new", unsub = null;

  // التبويب: باقي التبويبات بتخفي بقية الشاشات لوحدها، إحنا بنظبط شاشتنا بس
  $("tabs").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    const mine = b.dataset.tab === "feedback";
    view.hidden = !mine;
    if (mine) {
      ["ordersView", "statsView", "stockView", "commissionView"].forEach((id) => { if ($(id)) $(id).hidden = true; });
      $("tabs").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      render();
    }
  }));

  function start() {
    if (unsub) return;
    unsub = db.collection("feedback").orderBy("createdAt", "desc").limit(200).onSnapshot((snap) => {
      rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const n = rows.filter((r) => !r.reply).length;
      tabBtn.textContent = n ? `الشكاوي والمقترحات (${n})` : "الشكاوي والمقترحات";
      if (!view.hidden) render();
    }, (e) => { console.warn("feedback admin", e); if (!view.hidden) view.textContent = "مقدرناش نقرا الرسايل. اتأكد إن حسابك أدمن في قواعد Firestore."; });
  }
  function stop() { if (unsub) { unsub(); unsub = null; } rows = []; }
  firebase.auth().onAuthStateChanged((u) => {
    const isAdmin = !!u && Array.isArray(ADMIN_UIDS) && ADMIN_UIDS.includes(u.uid);
    tabBtn.hidden = !isAdmin;
    if (isAdmin) start(); else stop();
  });

  function render() {
    view.textContent = "";
    const f = el("div", "filters");
    [["new", "من غير رد"], ["all", "الكل"], ["complaint", "شكاوي"], ["suggestion", "مقترحات"]].forEach(([k, label]) => {
      const b = el("button", k === filter ? "on" : "", label);
      b.addEventListener("click", () => { filter = k; render(); });
      f.append(b);
    });
    view.append(f);
    const list = rows.filter((r) => filter === "all" ? true : filter === "new" ? !r.reply : r.kind === filter);
    if (!list.length) { view.append(el("div", "empty", "مفيش رسايل هنا.")); return; }
    list.forEach((r) => {
      const card = el("div", "order");
      const head = el("div", "order-head");
      head.append(el("span", "name", (r.name || "عميل") + " — " + (KIND_AR[r.kind] || "رسالة")));
      head.append(el("span", "st " + (r.reply ? "st-delivered" : "st-new"), r.reply ? "اتردّ عليها" : "جديدة"));
      const when = r.createdAt && r.createdAt.toDate ? r.createdAt.toDate().toLocaleString("ar-EG") : "";
      head.append(el("span", "when", when));
      card.append(head, el("div", "order-items", r.text));
      if (r.phone && /^01[0-9]{9}$/.test(r.phone)) {
        const meta = el("div", "order-meta", "موبايل: ");
        const a = el("a", "", r.phone);
        a.href = "https://wa.me/20" + r.phone.slice(1); a.target = "_blank"; a.rel = "noopener";
        meta.append(a);
        card.append(meta);
      }
      const foot = el("div", "order-foot");
      const ta = el("textarea", "fb-reply-box");
      ta.rows = 2; ta.maxLength = 1000; ta.placeholder = "اكتب ردك هنا (العميل هيشوفه)"; ta.value = r.reply || "";
      const save = el("button", "btn btn-main", r.reply ? "تعديل الرد" : "ابعت الرد");
      save.addEventListener("click", async () => {
        const reply = ta.value.replace(/\s+/g, " ").trim().slice(0, 1000);
        if (!reply) return;
        save.disabled = true;
        try {
          await db.collection("feedback").doc(r.id).update({ reply, status: "replied", repliedAt: firebase.firestore.FieldValue.serverTimestamp() });
        } catch (e) { console.warn(e); alert("الرد ماتحفظش. اتأكد إنك أدمن في القواعد."); }
        save.disabled = false;
      });
      foot.append(ta, save);
      card.append(foot);
      view.append(card);
    });
  }
})();
