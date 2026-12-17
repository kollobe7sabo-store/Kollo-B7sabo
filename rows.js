// ============================================================
//  صفوف المنتجات الأفقية — أسهم بدل بار السكرول
//  بيشتغل على أي صف فيه كلاس hscroll أو brand-row (الأكثر مبيعاً، اقتراحاتنا،
//  أيقونات البراندات، أقسام ملاذ... إلخ) وبيعمل حاجتين:
//   1) بيخفي بار السكرول (شكله مش لطيف) والسحب بالإصبع بيفضل شغال عادي.
//   2) بيحط سهمين — كل دوسة بتحرك منتج واحد. السهم بيختفي لما مبقاش فيه حاجة
//      يتحرك لها في الاتجاه ده.
//  الأسهم بتظهر على الكمبيوتر بس (ماوس). على الموبايل السحب بالإصبع أنضف.
//  ملحوظة: الصفوف اللي بتترسم بعدين (زي صفحة ملاذ) بتتلقط لوحدها.
// ============================================================
(function () {
  "use strict";
  const SEL = ".hscroll, .brand-row";
  const STEP_FALLBACK = 180;

  // عرض خطوة واحدة = عرض أول كارت + المسافة بينه وبين اللي بعده
  function stepSize(row) {
    const first = row.firstElementChild;
    if (!first) return row.clientWidth * 0.8 || STEP_FALLBACK;
    const cs = getComputedStyle(row);
    const gap = parseFloat(cs.columnGap || cs.gap || "0") || 0;
    const w = first.getBoundingClientRect().width;
    return (w > 0 ? w : STEP_FALLBACK) + gap;
  }

  // شكل السهم حسب اتجاه الصفحة: في RTL "الرجوع" معناه ناحية اليمين و"التالي" ناحية الشمال
  function arrow(dir, label, rtl) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "harrow " + (dir < 0 ? "harrow-prev" : "harrow-next");
    b.setAttribute("aria-label", label);
    const toRight = rtl ? dir < 0 : dir > 0;
    b.innerHTML = toRight
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4.5 16.5 12 9 19.5"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4.5 7.5 12 15 19.5"/></svg>';
    return b;
  }

  function setup(row) {
    if (!row || row.dataset.arrows === "1") return;
    if (row.classList.contains("m-ban-track") || row.classList.contains("slider-track")) return;
    const wrap = document.createElement("div");
    wrap.className = "hwrap";
    row.dataset.arrows = "1";                       // قبل ما نحطه في الصفحة عشان مانلفّش على نفسنا
    row.parentNode.insertBefore(wrap, row);
    wrap.appendChild(row);

    const rtl = getComputedStyle(row).direction === "rtl";
    const prev = arrow(-1, "السابق", rtl);
    const next = arrow(1, "التالي", rtl);
    wrap.appendChild(prev);
    wrap.appendChild(next);

    function sync() {
      const max = row.scrollWidth - row.clientWidth;
      const pos = Math.abs(row.scrollLeft);
      const none = max <= 4;
      prev.hidden = none || pos <= 4;
      next.hidden = none || pos >= max - 4;
      wrap.classList.toggle("no-scroll", none);
    }

    function go(dir) {
      // بنجيب أقرب كارت اتقطع عند طرف الصف ناحية الاتجاه اللي بنمشي فيه ونقرّبه.
      // كده كل دوسة بتطلّع كارت واحد جديد بالظبط، ومش معتمدين على إشارة scrollLeft
      // في RTL (سالب في كروم وفايرفوكس، وموجب في سفاري القديم) فبيشتغل على كل متصفح.
      const band = row.getBoundingClientRect();
      const pad = 2;
      let target = null, best = 0;
      for (const el of row.children) {
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        if (dir > 0) {
          // رايحين ناحية الشمال (آخر الصف): أقرب كارت لسه متقطع من الشمال
          if (r.left < band.left - pad && (target === null || r.left > best)) { target = el; best = r.left; }
        } else {
          // راجعين ناحية اليمين (أول الصف): أقرب كارت لسه متقطع من اليمين
          if (r.right > band.right + pad && (target === null || r.right < best)) { target = el; best = r.right; }
        }
      }
      if (target && target.scrollIntoView) {
        target.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      } else {
        // احتياطي لو المتصفح قديم: نفس الحساب بالخطوات
        const step = stepSize(row);
        const max = Math.max(0, row.scrollWidth - row.clientWidth);
        const pos = Math.abs(row.scrollLeft);
        let t = Math.round(pos / step) * step + dir * step;
        t = Math.max(0, Math.min(max, t));
        row.scrollTo({ left: (rtl ? -1 : 1) * t, behavior: "smooth" });
      }
      row.dataset.userScrolled = "1";               // وقّف التمرير الأوتوماتيك (الأكثر مبيعاً)
      setTimeout(sync, 420);
    }

    prev.addEventListener("click", () => go(-1));
    next.addEventListener("click", () => go(1));
    row.addEventListener("scroll", () => requestAnimationFrame(sync), { passive: true });
    if (window.ResizeObserver) new ResizeObserver(sync).observe(row);
    window.addEventListener("resize", sync);

    // لو الصف اتخبّى من الكود، الغلاف بيختفي معاه (عشان ميسيبش فراغ)
    const mirror = () => { wrap.hidden = row.hidden; };
    if (window.MutationObserver) new MutationObserver(mirror).observe(row, { attributes: true, attributeFilter: ["hidden"] });
    mirror();
    sync();
    wrap._sync = sync;
  }

  function scan(root) {
    (root || document).querySelectorAll(SEL).forEach(setup);
  }

  function boot() {
    scan(document);
    // أي صف بيتضاف بعدين (صفحات الأقسام والبراندات) بيتظبط لوحده
    if (window.MutationObserver) {
      new MutationObserver((list) => {
        for (const m of list) {
          for (const n of m.addedNodes) {
            if (n.nodeType !== 1) continue;
            if (n.matches && n.matches(SEL)) setup(n);
            if (n.querySelectorAll) n.querySelectorAll(SEL).forEach(setup);
          }
        }
      }).observe(document.body, { childList: true, subtree: true });
    }
    window.addEventListener("load", () => { scan(document); refreshAll(); });
  }

  function refreshAll() {
    document.querySelectorAll(".hwrap").forEach((w) => { if (w._sync) w._sync(); });
  }

  // للكود التاني: يخبّي صف مع عنوانه (بدل ما يلمس previousElementSibling)
  window.KOLLO_ROWS = {
    hide(id, hidden) {
      const row = document.getElementById(id);
      if (!row) return;
      row.hidden = hidden;
      const wrap = row.closest(".hwrap");
      if (wrap) {
        wrap.hidden = hidden;
        const title = wrap.previousElementSibling;
        if (title && /^(H2|H3)$/.test(title.tagName)) title.hidden = hidden;
      } else {
        const title = row.previousElementSibling;
        if (title) title.hidden = hidden;
      }
    },
    refresh: refreshAll
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* ---------- الفقاعات العايمة (واتساب + الشكاوي) ----------
     لو صف منتجات أو براندات واقف تحتها، بنخفيها عشان متغطيش اسم منتج أو براند
     (كانت بتغطي تايل براند في الرئيسية). بترجع لوحدها أول ما الصف يبعد.
     مستنية أي سكرول أو تغيير في الصفحة، وبتعيد الفحص كل شوية عشان الصفوف اللي بتترسم بعدين. */
  (function () {
    let raf = 0;
    function zone() {
      let z = null;
      document.querySelectorAll(".float-whats, .float-feedback").forEach((b) => {
        const q = b.getBoundingClientRect();
        if (!q.width || !q.height) return;
        z = z
          ? { top: Math.min(z.top, q.top), bottom: Math.max(z.bottom, q.bottom), left: Math.min(z.left, q.left), right: Math.max(z.right, q.right) }
          : { top: q.top, bottom: q.bottom, left: q.left, right: q.right };
      });
      return z;
    }
    function anyRowUnder() {
      const z = zone();
      if (!z) return false;
      return Array.prototype.some.call(document.querySelectorAll(".hscroll, .brand-row"), (row) => {
        const b = row.getBoundingClientRect();
        if (!b.width || !b.height) return false;
        return b.bottom > z.top && b.top < z.bottom && b.right > z.left && b.left < z.right;
      });
    }
    function sync() {
      raf = 0;
      const away = anyRowUnder();
      if (document.body.classList.contains("bubbles-away") !== away) document.body.classList.toggle("bubbles-away", away);
    }
    function queue() { if (!raf) raf = requestAnimationFrame(sync); }
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    setInterval(queue, 900);
    queue();
  })();
})();
