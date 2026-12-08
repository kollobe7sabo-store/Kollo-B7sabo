// ============================================================
//  صفحة لينك المتجر الشريك — share.html?t=TOKEN
//  اللينك ده بيخص متجر واحد بس، وبيعرض طلباته هو بس:
//  الاسم والتليفون والأصناف والكميات وإجمالي أصنافه والتاريخ.
//  مفيش عنوان ولا ملاحظات ولا أي بيانات تانية، ومفيش أصناف متجر تاني.
//  التوكن نفسه مش مكتوب في الكود: بيتقرا من اللينك، والقواعد بتتحقق منه.
//  لو اللينك اتغيّر أو اتلغى من لوحة الطلبات، الصفحة بتقفل على طول.
// ============================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const box = $("shareBox"), msg = $("shareMsg"), title = $("shareTitle"), sub = $("shareSub");
  const token = (new URLSearchParams(location.search).get("t") || "").trim();
  let unsub = null;

  const fail = (t) => {
    if (unsub) { try { unsub(); } catch (e) {} unsub = null; }
    title.textContent = "طلبات المتجر";
    sub.textContent = "لينك خاص";
    box.innerHTML = "";
    msg.textContent = t;
    msg.hidden = false;
  };
  const money = (n) => `${Number(n || 0).toLocaleString("en-US")} ج`;
  const two = (n) => (n < 10 ? "0" + n : "" + n);
  function when(ts) {
    if (!ts || typeof ts.toDate !== "function") return "—";
    const d = ts.toDate();
    return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} · ${two(d.getHours())}:${two(d.getMinutes())}`;
  }

  if (token.length < 24) { fail("اللينك ناقص أو مش صحيح. اطلب لينك جديد من صاحب الستور."); return; }
  if (typeof firebaseConfig === "undefined" || !window.firebase || !firebase.firestore || !firebase.auth) {
    fail("الصفحة مش قادرة تتصل دلوقتي. جرّب تحدّث الصفحة.");
    return;
  }

  firebase.initializeApp(firebaseConfig);
  try {
    if (typeof APP_CHECK_SITE_KEY === "string" && APP_CHECK_SITE_KEY && firebase.appCheck) {
      firebase.appCheck().activate(APP_CHECK_SITE_KEY, true);
    }
  } catch (e) {}
  const db = firebase.firestore();
  const auth = firebase.auth();

  function card(o) {
    const el = document.createElement("article");
    el.className = "ord";

    const head = document.createElement("div");
    head.className = "ord-head";
    const nm = document.createElement("strong");
    nm.textContent = String(o.name || "بدون اسم");
    const dt = document.createElement("span");
    dt.className = "ord-date";
    dt.textContent = when(o.createdAt);
    head.append(nm, dt);

    const ph = document.createElement("div");
    ph.className = "ord-phone";
    const phone = String(o.phone || "");
    if (phone) {
      const tel = document.createElement("a");
      tel.href = "tel:" + phone;
      tel.textContent = phone;
      const wa = document.createElement("a");
      wa.className = "wa";
      wa.href = "https://wa.me/2" + phone.replace(/^0+/, "");
      wa.target = "_blank";
      wa.rel = "noopener noreferrer";
      wa.textContent = "واتساب";
      ph.append(tel, wa);
    } else {
      ph.textContent = "مفيش رقم";
    }

    const ul = document.createElement("ul");
    ul.className = "ord-items";
    (o.items || []).forEach((i) => {
      const li = document.createElement("li");
      const tx = document.createElement("span");
      tx.textContent = `${String(i.name || "")}${i.size ? " — " + i.size : ""} × ${Number(i.qty) || 0}`;
      const pr = document.createElement("b");
      pr.textContent = money((Number(i.price) || 0) * (Number(i.qty) || 0));
      li.append(tx, pr);
      ul.appendChild(li);
    });

    const foot = document.createElement("div");
    foot.className = "ord-foot";
    const lb = document.createElement("span");
    lb.textContent = "إجمالي الأصناف";
    const tt = document.createElement("b");
    tt.textContent = money(o.total);
    foot.append(lb, tt);

    el.append(head, ph, ul, foot);
    return el;
  }

  function draw(label, docs) {
    title.textContent = `طلبات ${label}`;
    const sum = docs.reduce((s, o) => s + (Number(o.total) || 0), 0);
    sub.textContent = `${docs.length} طلب · إجمالي ${money(sum)}`;
    msg.hidden = true;
    box.innerHTML = "";
    if (!docs.length) {
      const d = document.createElement("div");
      d.className = "empty";
      d.textContent = "مفيش طلبات لسه.";
      box.appendChild(d);
      return;
    }
    docs.forEach((o) => box.appendChild(card(o)));
  }

  auth.onAuthStateChanged(async (u) => {
    try {
      if (!u) { await auth.signInAnonymously(); return; }   // بعد الدخول المجهول بينده تاني لوحده

      // 1) اللينك شغال؟ وبيخص أنهي متجر؟
      const tdoc = await db.collection("shareTokens").doc(token).get().catch(() => null);
      if (!tdoc || !tdoc.exists || tdoc.data().active !== true) {
        fail("اللينك ده مش شغال (اتغيّر أو اتلغى). اطلب لينك جديد من صاحب الستور.");
        return;
      }
      const merchant = String(tdoc.data().merchant || "");
      const label = String(tdoc.data().label || merchant || "المتجر");
      if (!merchant) { fail("اللينك ده مش مربوط بمتجر. اطلب لينك جديد."); return; }

      // 2) جلسة مجهولة مربوطة بالتوكن (القواعد بتتحقق منه وبتقرا المتجر منه)
      await db.collection("shareSessions").doc(u.uid).set({
        token: token,
        at: firebase.firestore.FieldValue.serverTimestamp()
      });

      if (unsub) return;   // في مستمع شغال خلاص
      // 3) طلبات المتجر — لحظية، ولو اللينك اتلغى والجلسة بقت مرفوضة بنقفل الصفحة
      unsub = db.collection("shareOrders").doc(merchant).collection("orders")
        .orderBy("createdAt", "desc").limit(300)
        .onSnapshot(
          (snap) => draw(label, snap.docs.map((d) => d.data())),
          (err) => { console.warn("Kollo share:", err && err.code); fail("مقدرناش نقرأ الطلبات. لو اللينك اتغيّر، اطلب لينك جديد من صاحب الستور."); }
        );
    } catch (e) {
      console.warn("Kollo share:", e && e.code);
      fail("حصلت مشكلة في تحميل الطلبات. جرّب تحدّث الصفحة.");
    }
  });
})();
