// ============================================================
//  تبويب «لينكات المتاجر» في لوحة الطلبات (الأدمن بس)
//  بيعمل لينك خاص لكل متجر شريك، ويقدر يغيّره أو يلغيه في أي لحظة.
//  اللينك = share.html?t=TOKEN — بيشوف طلبات المتجر ده بس (اسم العميل وتليفونه
//  وأصنافه وإجماليه والتاريخ)، ومفيش أي حاجة من متجر تاني.
//  «اعمل لينك جديد» بيلغي القديم في نفس اللحظة: أي حد لسه فاتح اللينك القديم بيقفل عنده.
//  مفيش توكن مكتوب في الكود — بيتولّد هنا وبيتخزن في shareTokens/{TOKEN}.
// ============================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const MERCHANTS = [{ key: "dorra", label: "دُرة" }];
  let db = null, busy = false, inited = false;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function newToken() {
    const a = new Uint8Array(24);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.from(a).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  function linkFor(tok) {
    // نفس شكل باقي صفحات الموقع (/share مش /share.html)
    return location.origin + location.pathname.replace(/[^/]*$/, "") + "share?t=" + tok;
  }

  function init() {
    if (inited) return true;
    if (typeof firebaseConfig === "undefined" || !window.firebase || !firebase.firestore) return false;
    try { if (!firebase.apps.length) firebase.initializeApp(firebaseConfig); } catch (e) {}
    db = firebase.firestore();
    inited = true;
    return true;
  }

  function paint(rows) {
    const view = $("linksView");
    if (!view) return;
    view.innerHTML = `
      <div class="card" style="margin-bottom:14px">
        <p style="margin:0;font-size:.9rem;line-height:1.9">
          اللينك ده بيفتح صفحة فيها طلبات المتجر بس: اسم العميل وتليفونه والأصناف والكميات وإجمالي أصنافه والتاريخ.
          مفيش عنوان ولا أي بيانات تانية. <b>أي حد معاه اللينك بيشوف الأسماء والأرقام</b> — ابعته لصاحب المتجر بس.
          لو اللينك اتسرّب، دوس «اعمل لينك جديد» والقديم بيقفل في نفس اللحظة.
        </p>
      </div>
      <div id="linkCards"></div>`;
    const wrap = $("linkCards");
    MERCHANTS.forEach((m) => {
      const act = rows.filter((r) => r.merchant === m.key && r.active === true)
        .sort((a, b) => ((b.createdAt && b.createdAt.toMillis && b.createdAt.toMillis()) || 0) - ((a.createdAt && a.createdAt.toMillis && a.createdAt.toMillis()) || 0));
      const cur = act[0] || null;
      const c = document.createElement("div");
      c.className = "card";
      c.style.marginBottom = "12px";
      c.innerHTML = `
        <h3 style="margin:0 0 8px">${esc(m.label)}</h3>
        ${cur
          ? `<input id="lnk-${m.key}" readonly value="${esc(linkFor(cur.id))}" style="width:100%;direction:ltr;text-align:left;font-size:.8rem;padding:9px;border:1px solid #d9d3c5;border-radius:10px;background:#fff">
             <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
               <button type="button" class="btn" data-act="copy" data-m="${m.key}">انسخ اللينك</button>
               <button type="button" class="btn" data-act="new" data-m="${m.key}">اعمل لينك جديد</button>
               <button type="button" class="btn" data-act="off" data-m="${m.key}" style="background:#b03a2e">الغي اللينك</button>
             </div>`
          : `<p style="margin:0 0 10px;color:#6b756f">مفيش لينك شغال دلوقتي.</p>
             <button type="button" class="btn" data-act="new" data-m="${m.key}">اعمل لينك</button>`}`;
      wrap.appendChild(c);
    });
    wrap.querySelectorAll("button[data-act]").forEach((b) => b.addEventListener("click", () => act(b.dataset.act, b.dataset.m)));
  }

  async function load() {
    const view = $("linksView");
    if (!view) return;
    if (!init()) { view.innerHTML = '<div class="empty">الاتصال مش جاهز. حدّث الصفحة.</div>'; return; }
    try {
      const snap = await db.collection("shareTokens").get();
      paint(snap.docs.map((d) => Object.assign({ id: d.id }, d.data())));
    } catch (e) {
      console.warn(e);
      view.innerHTML = '<div class="empty">مقدرناش نقرأ اللينكات. اتأكد إن قواعد Firestore اتنشرت (فيها shareTokens).</div>';
    }
  }

  async function act(kind, key) {
    if (busy) return;
    const m = MERCHANTS.find((x) => x.key === key);
    if (!m) return;
    if (kind === "copy") {
      const inp = $("lnk-" + key);
      if (!inp) return;
      try { await navigator.clipboard.writeText(inp.value); } catch (e) { inp.select(); }
      const btn = document.querySelector(`button[data-act="copy"][data-m="${key}"]`);
      if (btn) { const t = btn.textContent; btn.textContent = "اتنسخ ✓"; setTimeout(() => (btn.textContent = t), 1500); }
      return;
    }
    if (kind === "off" && !confirm(`تلغي لينك ${m.label}؟ أي حد فاتح اللينك دلوقتي هيقفل عنده.`)) return;
    if (kind === "new" && !confirm(`تعمل لينك جديد لـ${m.label}؟ اللينك القديم هيقفل في نفس اللحظة.`)) return;
    busy = true;
    try {
      const snap = await db.collection("shareTokens").where("merchant", "==", m.key).get();
      const actives = snap.docs.filter((d) => d.data().active === true);
      const batch = db.batch();
      actives.forEach((d) => batch.update(d.ref, { active: false, revokedAt: firebase.firestore.FieldValue.serverTimestamp() }));
      if (kind === "new") {
        const tok = newToken();
        batch.set(db.collection("shareTokens").doc(tok), {
          merchant: m.key,
          label: m.label,
          active: true,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      }
      await batch.commit();
      await load();
    } catch (e) {
      console.warn(e);
      alert("مش قادر أعدّل اللينك دلوقتي. اتأكد إن قواعد Firestore اتنشرت وجرب تاني.");
    } finally {
      busy = false;
    }
  }

  window.KOLLO_ADMIN_SHARE = { show: load };
})();
