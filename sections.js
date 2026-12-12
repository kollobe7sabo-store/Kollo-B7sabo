// ============================================================
//  الأقسام الجديدة — كلو بحسابو
//   1) ملاذ: صفحة جوه الستور (كحلي وذهبي على سكري) بأقسامها
//   2) دُرة: صفحة عرض صور (سلايدر بالأسهم والسحب) بالهوية بتاعتها
//   3) الأطعمة الجاهزة: قائمة الطباخين + صفحة كل طباخ + التقييم والتعليقات
//   4) صوت إتمام الطلب
//  كل البيانات والمسارات في sections-data.js. الملف ده مفيش فيه حاجة محتاجة تتعدل.
// ============================================================
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const PAGE_TYPES = ["dorra", "cooks", "cook", "malath", "malath-sec", "arvex", "shr"];

  /* ---------- حاوية الصفحات الجديدة ---------- */
  const host = document.createElement("section");
  host.id = "extraView";
  host.hidden = true;
  $("listView").after(host);

  /* ---------- مكان الصورة: لو المسار فاضي بيظهر مربع بدل صورة بايظة ---------- */
  function pic(src, alt, cls) {
    if (!src) return `<div class="ph ${cls || ""}" role="img" aria-label="${esc(alt)}"><span>صورة هنا</span></div>`;
    return `<img class="${cls || ""}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" onerror="this.outerHTML='<div class=&quot;ph ${cls || ""}&quot;><span>صورة هنا</span></div>'">`;
  }

  /* ---------- التنقل: نلف renderProducts ---------- */
  const origRender = window.renderProducts;
  let timers = [];
  function clearTimers() { timers.forEach(clearInterval); timers = []; }
  window.renderProducts = function () {
    const searching = typeof searchTerm !== "undefined" && searchTerm.trim();
    if (!PAGE_TYPES.includes(view.type) || searching) {
      host.hidden = true;
      clearTimers();
      document.body.classList.remove("on-extra");
      document.body.classList.remove("on-malath");
      document.body.classList.remove("on-arvex");
      document.body.classList.remove("on-shr");
      return origRender.apply(this, arguments);
    }
    $("homeView").hidden = true;
    $("listView").hidden = true;
    document.body.classList.remove("is-home");
    document.body.classList.add("on-extra");
    document.body.classList.remove("on-malath", "on-arvex", "on-shr");   // كل صفحة بتحط كلاسها هي
    if (typeof stopBanners === "function") stopBanners();
    clearInterval(bestTimer);
    updateHeader();
    clearTimers();
    host.hidden = false;
    if (view.type === "dorra") renderDorra();
    else if (view.type === "malath") renderMalath();
    else if (view.type === "malath-sec") renderMalathSec(view.id);
    else if (view.type === "arvex") renderArvex();
    else if (view.type === "shr") renderShr();
    else if (view.type === "cooks") renderCooks();
    else renderCook(view.id);
    host.querySelectorAll("[data-xback]").forEach((b) => b.addEventListener("click", () => {
      const to = b.dataset.xback;
      if (to === "cooks") openList({ type: "cooks" });
      else if (to === "malath") openList({ type: "malath" });
      else goHome();
    }));
    host.querySelectorAll("[data-msec]").forEach((b) => b.addEventListener("click", () => openList({ type: "malath-sec", id: b.dataset.msec })));
  };

  /* ---------- النقرات: ملاذ ودُرة وصفحة الأطعمة الجاهزة (قبل باقي الموقع) ---------- */
  window.addEventListener("click", (e) => {
    const brandBtn = e.target.closest("button[data-brand]");
    if (brandBtn) {
      const name = brandBtn.dataset.brand;
      const b = BRANDS.find((x) => x.name === name);
      if (b && b.page === "malath") {
        e.stopImmediatePropagation();
        openList({ type: "malath" });
      } else if (b && b.page === "dorra") {
        e.stopImmediatePropagation();
        openList({ type: "dorra" });
      } else if (b && b.page === "arvex") {
        e.stopImmediatePropagation();
        openList({ type: "arvex" });
      } else if (b && b.page === "shr") {
        e.stopImmediatePropagation();
        openList({ type: "shr" });
      }
      return;
    }
    const catBtn = e.target.closest("button[data-cat]");
    if (catBtn) {
      const c = CATEGORIES.find((x) => x.id === catBtn.dataset.cat);
      if (c && c.page === "cooks") { e.stopImmediatePropagation(); openList({ type: "cooks" }); }
      return;
    }
    const cookOpen = e.target.closest("[data-cook-open]");
    if (cookOpen) openList({ type: "cook", id: cookOpen.dataset.cookOpen });
  }, true);

  /* =====================  ملاذ  ===================== */
  //  الصفحة بتاخد الألوان من MALATH.theme، والهيدر بيبقى كحلي بخط ذهبي (body.on-malath في style.css).
  //  البانرات والعروض والأكثر مبيعاً بتتقرأ من كتالوج اللوحة (catalog.js) وإلا من sections-data.js.
  const cat = () => window.KOLLO_CATALOG;
  const productOf = (id) => PRODUCTS.find((p) => String(p.id) === String(id));
  function malathBest() {
    const C = cat();
    if (C && C.bestIds) return C.bestIds("malath");
    return Array.isArray(MALATH.best) ? MALATH.best : [];
  }
  function malathOffers() {
    const C = cat();
    if (C && C.offerItems) return C.offerItems("malath").map((o) => o.id);
    return (Array.isArray(MALATH.offers) ? MALATH.offers : []).map((o) => o.id);
  }
  function malathBanners() {
    const C = cat();
    if (C && C.bannersFor) return C.bannersFor("malath");
    return Array.isArray(MALATH.banners) ? MALATH.banners : [];
  }
  function mBand(title, icon, ids, empty) {
    const items = (ids || []).map(productOf).filter(Boolean);
    return `<section class="m-band">
      <h3 class="m-band-title">${ico(icon)} ${esc(title)}</h3>
      ${items.length
        ? `<div class="hscroll m-hscroll">${items.map((p) => cardHTML(p)).join("")}</div>`
        : `<p class="m-band-empty">${esc(empty)}</p>`}
    </section>`;
  }
  function mBannersHTML(list) {
    if (!list.length) return "";
    return `<div class="m-ban" data-mban>
      <div class="m-ban-track" data-mtrack>
        ${list.map((b, i) => `<button type="button" class="m-ban-slide${b.image ? " has-img" : ""}" data-mgo="${i}"${b.image ? ` style="background-image:url('${esc(b.image)}')"` : ""}>
          ${b.image ? "" : `<span class="m-ban-icon">${ico(b.icon || "tag")}</span>
          <span class="m-ban-text"><strong>${esc(b.title)}</strong>${b.text ? `<em>${esc(b.text)}</em>` : ""}${b.cta ? `<span class="m-ban-cta">${esc(b.cta)}</span>` : ""}</span>`}
        </button>`).join("")}
      </div>
      ${list.length > 1 ? `<div class="m-ban-dots">${list.map((_, i) => `<button type="button" class="m-ban-dot${i === 0 ? " on" : ""}" data-mdot="${i}" aria-label="بانر ${i + 1}"></button>`).join("")}</div>` : ""}
    </div>`;
  }
  function openBannerTarget(b) {
    const g = (b && b.go) || {};
    const link = String((b && b.link) || "");
    if (g.href || /^https?:/i.test(link)) { window.open(g.href || link, "_blank", "noopener"); return; }
    if (g.msec || link.indexOf("malath:") === 0) { openList({ type: "malath-sec", id: g.msec || link.slice(7) }); return; }
    if (g.view === "offers" || g.view === "suggest" || g.view === "cooks") { openList({ type: g.view }); return; }
    const grid = host.querySelector(".malath-grid");
    if (grid) grid.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function bindMBanners(list) {
    const box = host.querySelector("[data-mban]");
    if (!box) return;
    const track = box.querySelector("[data-mtrack]");
    const dots = Array.prototype.slice.call(box.querySelectorAll("[data-mdot]"));
    const goTo = (i) => { try { track.scrollTo({ left: -i * track.clientWidth, behavior: "smooth" }); } catch (e) {} };
    const sync = () => {
      const i = Math.min(dots.length - 1, Math.round(Math.abs(track.scrollLeft) / (track.clientWidth || 1)));
      dots.forEach((d, k) => d.classList.toggle("on", k === i));
    };
    box.querySelectorAll("[data-mgo]").forEach((btn) => btn.addEventListener("click", () => openBannerTarget(list[Number(btn.dataset.mgo)])));
    dots.forEach((d) => d.addEventListener("click", () => goTo(Number(d.dataset.mdot))));
    track.addEventListener("scroll", sync, { passive: true });
    if (dots.length > 1) {
      timers.push(setInterval(() => {
        if (!track.offsetParent) return;
        const i = Math.round(Math.abs(track.scrollLeft) / (track.clientWidth || 1));
        goTo((i + 1) % dots.length);
      }, 5000));
    }
  }

  function renderMalath() {
    const t = MALATH.theme || {};
    const style = `--m-bg:${esc(t.bg)};--m-text:${esc(t.text)};--m-accent:${esc(t.accent)};--m-navy:${esc(t.navy)};`;
    document.body.classList.add("on-malath");
    const banners = malathBanners();
    host.innerHTML = `<div class="malath" style="${style}">
      <div class="malath-hero">
        <p class="malath-brand">${esc(MALATH.name)} ستور للتجارة</p>
        ${MALATH.tagline ? `<h2 class="malath-tagline">${esc(MALATH.tagline)}</h2>` : ""}
        <span class="malath-orn"></span>
        ${MALATH.url ? `<a class="malath-site" href="${esc(MALATH.url)}" target="_blank" rel="noopener">زيارة موقع ${esc(MALATH.name)}</a>` : ""}
      </div>
      ${mBannersHTML(banners)}
      ${mBand("العروض", "tag", malathOffers(), "مفيش عروض لملاذ دلوقتي. أول ما تضيف عرض من لوحة الطلبات هيتعرض هنا.")}
      ${mBand("الأكثر مبيعاً", "star", malathBest(), "لسه مفيش مبيعات لملاذ. أول ما تبدأ، أشهر منتجاتها هتظهر هنا.")}
      <h3 class="malath-title">أقسام ${esc(MALATH.name)}</h3>
      <div class="malath-grid">
        ${MALATH.sections.map((s) => `<button type="button" class="malath-tile" data-msec="${esc(s.id)}">
          <span class="malath-pic">${s.image ? pic(s.image, s.name, "malath-sec-img") : `<span class="malath-emoji">${ico(s.icon || "tag")}</span>`}</span>
          <span class="malath-name">${esc(s.name)}</span></button>`).join("")}
      </div>
    </div>`;
    bindMBanners(banners);
  }
  function renderMalathSec(id) {
    const s = MALATH.sections.find((x) => x.id === id);
    if (!s) { openList({ type: "malath" }); return; }
    const t = MALATH.theme || {};
    const style = `--m-bg:${esc(t.bg)};--m-text:${esc(t.text)};--m-accent:${esc(t.accent)};--m-navy:${esc(t.navy)};`;
    document.body.classList.add("on-malath");
    // منتجات القسم: store === "malath" و msection === id (من products.js)
    // البقالة بقت من كلو بس: منتج بيظهر في ملاذ لو عليه supplier: "malath" بالسكات فقط
    const items = PRODUCTS.filter((p) => (p.store === "malath" && p.msection === id) || (s.category && p.category === s.category && p.supplier === "malath"));
    host.innerHTML = `<div class="malath" style="${style}">
      <div class="malath-hero malath-hero-sm"><button type="button" class="back-btn malath-back" data-xback="malath">→ أقسام ${esc(MALATH.name)}</button><h2>${esc(s.name)}</h2></div>
      <div class="container">${items.length ? `<div class="grid">${items.map((p) => cardHTML(p)).join("")}</div>` : `<p class="empty">منتجات ${esc(s.name)} هتتضاف قريباً.</p>`}</div>
    </div>`;
  }

  /* =====================  Arvex watch  ===================== */
  //  مفيش منتجات مكتوبة في الكود: الصفحة بتعرض منتجات الستور العادية اللي البراند/البائع بتاعها Arvex watch
  //  (أي اسم في ARVEX.aliases)، فلما تتضاف ساعات من لوحة الطلبات بتظهر هنا لوحدها.
  //  لحد ما تتضاف أول ساعة، بتظهر حالة فاضية نضيفة.
  const arvexKey = (s) => String(s == null ? "" : s).toLowerCase().replace(/\s+/g, " ").trim();
  function arvexItems() {
    const names = [ARVEX.name].concat(ARVEX.aliases || []).map(arvexKey).filter(Boolean);
    return PRODUCTS.filter((p) => p && names.indexOf(arvexKey(brandOf(p))) >= 0 && !catHidden(p.category));
  }
  function renderArvex() {
    const t = ARVEX.theme || {};
    const style = `--a-bg:${esc(t.bg)};--a-ink:${esc(t.ink)};--a-muted:${esc(t.muted)};--a-line:${esc(t.line)};`;
    document.body.classList.add("on-arvex");
    const items = arvexItems();
    host.innerHTML = `<div class="arvex" style="${style}">
      <div class="arvex-hero">
        <div class="container arvex-top"><button type="button" class="back-btn arvex-back" data-xback="home">→ الرئيسية</button></div>
        <div class="arvex-logo">${ARVEX.logo ? `<img src="${esc(ARVEX.logo)}" alt="${esc(ARVEX.name)}">` : `<h2>${esc(ARVEX.name)}</h2>`}</div>
        <span class="arvex-rule" aria-hidden="true"></span>
        ${ARVEX.strapline ? `<p class="arvex-kicker">${esc(ARVEX.strapline)}</p>` : ""}
        ${ARVEX.url ? `<a class="arvex-site" href="${esc(ARVEX.url)}" target="_blank" rel="noopener">زيارة موقع ${esc(ARVEX.name)}</a>` : ""}
      </div>
      <div class="container arvex-body">
        <h3 class="arvex-title">الساعات</h3>
        ${items.length
          ? `<div class="grid">${items.map((p) => cardHTML(p)).join("")}</div>`
          : `<div class="arvex-empty">
              <p class="arvex-empty-t">لسه مفيش ساعات معروضة.</p>
              <p class="arvex-empty-s">أول ما توصل أول دفعة هتظهر هنا بالسعر والتفاصيل. ولو مستعجل على ساعة معينة، كلّمنا.</p>
              <a class="arvex-wa" href="${esc(waAskHref(false))}" target="_blank" rel="noopener">كلّمنا على واتساب</a>
            </div>`}
      </div>
    </div>`;
  }

  /* =====================  SHR — شنط خرز هاند ميد  ===================== */
  //  زي Arvex: مفيش منتجات مكتوبة هنا. الصفحة بتعرض منتجات الستور العادية اللي البراند بتاعها SHR
  //  (أي اسم في SHR.aliases)، فلما تتحط شنطة جديدة من لوحة الطلبات بتظهر هنا لوحدها.
  const shrKey = (s) => String(s == null ? "" : s).toLowerCase().replace(/\s+/g, " ").trim();
  function shrItems() {
    const names = [SHR.name].concat(SHR.aliases || []).map(shrKey).filter(Boolean);
    return PRODUCTS.filter((p) => p && names.indexOf(shrKey(brandOf(p))) >= 0 && !catHidden(p.category));
  }
  // واتساب الطلب المتفصل: نفس رقم الستور، والرسالة جاهزة فيها اسم البراند
  function shrWaHref() {
    const num = String((typeof STORE !== "undefined" && STORE.whatsapp) || "").replace(/\D/g, "");
    const msg = (SHR.bespoke && SHR.bespoke.msg) || "أهلاً كلو بحسابو، عايز أطلب شنطة خرز متفصلة على زوقي.";
    return "https://wa.me/" + num + "?text=" + encodeURIComponent(msg);
  }
  function renderShr() {
    const t = SHR.theme || {};
    const style = `--s-bg:${esc(t.bg)};--s-ink:${esc(t.ink)};--s-muted:${esc(t.muted)};--s-line:${esc(t.line)};--s-gold:${esc(t.gold)};`;
    document.body.classList.add("on-shr");
    const items = shrItems();
    const b = SHR.bespoke || {};
    const mark = SHR.logo
      ? `<div class="shr-logo"><img src="${esc(SHR.logo)}" alt="${esc(SHR.name)}"></div>`
      : `<div class="shr-mark" role="img" aria-label="${esc(SHR.name)}">
          <span class="shr-mark-rule" aria-hidden="true"></span>
          <span class="shr-mark-word">${esc(SHR.wordmark || SHR.name)}</span>
          <span class="shr-mark-rule" aria-hidden="true"></span>
        </div>`;
    host.innerHTML = `<div class="shr" style="${style}">
      <div class="shr-hero">
        <div class="container shr-top"><button type="button" class="back-btn shr-back" data-xback="home">→ الرئيسية</button></div>
        ${mark}
        <span class="shr-rule" aria-hidden="true"></span>
        ${SHR.strapline ? `<p class="shr-kicker">${esc(SHR.strapline)}</p>` : ""}
        ${SHR.tagline ? `<p class="shr-tagline">${esc(SHR.tagline)}</p>` : ""}
        ${SHR.url ? `<a class="shr-site" href="${esc(SHR.url)}" target="_blank" rel="noopener">زيارة موقع ${esc(SHR.name)}</a>` : ""}
      </div>
      <div class="container shr-body">
        <h3 class="shr-title">الشنط</h3>
        ${items.length
          ? `<div class="grid">${items.map((p) => cardHTML(p)).join("")}</div>`
          : `<div class="shr-empty">
              <p class="shr-empty-t">لسه مفيش شنط معروضة.</p>
              <p class="shr-empty-s">أول ما توصل أول شنطة هتظهر هنا بالسعر والتفاصيل. ولو مستعجل على موديل معين، كلّمنا.</p>
            </div>`}
        ${b.title ? `<div class="shr-bespoke">
            <p class="shr-bespoke-k">${esc(b.title)}</p>
            ${b.text ? `<p class="shr-bespoke-s">${esc(b.text)}</p>` : ""}
            <a class="shr-wa" href="${esc(shrWaHref())}" target="_blank" rel="noopener">كلّمنا على واتساب</a>
          </div>` : ""}
      </div>
    </div>`;
  }

  /* =====================  دُرة  ===================== */
  // أقسام دُرة: كل قسم ليه فلتر على المنتج. أي قسم ملوش منتجات مش بيظهر خالص،
  // فلما تتحط منتجات أطفال هيظهر لوحده من غير أي كود جديد.
  const DORRA_SECS = [
    { id: "women", label: "نسائي", title: "منتجات " + DORRA.name, photo: "images/dorra/gate-women.jpg", pos: "50% 50%", test: (p) => p.doraSec !== "men" && p.doraSec !== "kids" },
    { id: "men", label: "رجالي", title: "رجالي", photo: "images/dorra/gate-men.jpg", pos: "50% 50%", test: (p) => p.doraSec === "men" },
    { id: "kids", label: "أطفال", title: "أطفال", photo: "", pos: "50% 30%", test: (p) => p.doraSec === "kids" }
  ];
  const DORRA_SEC_KEY = "kollo_dorra_sec";
  const DORRA_ICO = {
    men: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3.5 12 5.2l3.5-1.7L20 6.4l-2.2 3.2-1.3-.7V20H7.5V8.9l-1.3.7L4 6.4z"/></svg>',
    women: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3.5h6l-1.2 4.2 3.7 12.3H6.5l3.7-12.3z"/><path d="M9 3.5 12 6l3-2.5"/></svg>',
    kids: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5.5 12 6.6l3-1.1 3.5 2.4-1.6 2.3-1.1-.6V19H8.2V9.6l-1.1.6L5.5 7.9z"/></svg>'
  };
  // القسم المختار بيتحفظ على الجهاز، فلو رجع تاني بيفتح على قسمه على طول
  function dorraSecSaved() { try { return localStorage.getItem(DORRA_SEC_KEY) || ""; } catch (e) { return ""; } }
  function dorraSecSave(id) { try { id ? localStorage.setItem(DORRA_SEC_KEY, id) : localStorage.removeItem(DORRA_SEC_KEY); } catch (e) {} }

  function renderDorra() {
    const t = DORRA.theme || {};
    const style = `--d-bg:${esc(t.bg)};--d-text:${esc(t.text)};--d-accent:${esc(t.accent)};` + (t.font ? `font-family:${esc(t.font)};` : "");
    const dorraItems = PRODUCTS.filter((p) => p.vendor === DORRA.name);
    // الأقسام اللي فيها منتجات فعلية بس — الترتيب زي DORRA_SECS
    const secs = DORRA_SECS.map((s) => ({ id: s.id, label: s.label, title: s.title, photo: s.photo, pos: s.pos, items: dorraItems.filter(s.test) })).filter((s) => s.items.length);
    const saved = dorraSecSaved();
    const active = secs.find((s) => s.id === saved) || null;
    // شاشة الاختيار: بس لو فيه أكتر من قسم. لو قسم واحد بس، بندخل عليه على طول
    const needGate = secs.length > 1 && !active;
    const showSwitch = !needGate && secs.length > 1;
    const head = `<div class="dorra-head">
        <button type="button" class="back-btn dorra-back" data-xback="home">→ الرئيسية</button>
        ${DORRA.logo ? `<img class="dorra-logo" src="${esc(DORRA.logo)}" alt="${esc(DORRA.name)}">` : `<h2 class="dorra-title">${esc(DORRA.name)}</h2>`}
        ${DORRA.tagline ? `<p class="dorra-tag">${esc(DORRA.tagline)}</p>` : ""}
        ${showSwitch ? `<div class="dorra-switch-wrap"><button type="button" class="dorra-switch" data-dsec-change>تغيير القسم · ${esc((active || secs[0]).label)}</button></div>` : ""}
      </div>`;
    const gate = `<div class="dorra-gate">
        <h3 class="dorra-q">ولد ولا بنت؟</h3>
        <p class="dorra-q-sub">اختار القسم اللي عايز تشوفه</p>
        <div class="dorra-gate-opts">
          ${secs.map((s) => `<button type="button" class="dorra-opt" data-dsec="${esc(s.id)}">
            <span class="dorra-opt-ico">${s.photo ? `<img src="${esc(s.photo)}" alt="${esc(s.label)}" style="object-position:${esc(s.pos || "50% 30%")}">` : (DORRA_ICO[s.id] || DORRA_ICO.men)}</span>
            <span class="dorra-opt-lbl">${esc(s.label)}</span></button>`).join("")}
        </div>
      </div>`;
    const shown = needGate ? [] : (active ? [active] : secs);
    const blocks = shown.map((s) => `
        <section class="dorra-block" id="dorra-${esc(s.id)}">
          <h3 class="dorra-sec">${esc(s.title)}</h3>
          <div class="container"><div class="grid">${s.items.map((p) => cardHTML(p)).join("")}</div></div>
        </section>`).join("");
    host.innerHTML = `<div class="dorra" style="${style}">
      ${head}
      ${needGate ? gate : blocks}
      ${DORRA.sections.filter((s) => (s.images || []).some(Boolean)).map((s) => `
        <section class="dorra-block" id="dorra-${esc(s.id)}">
          <h3 class="dorra-sec">${esc(s.title)}</h3>
          <div class="slider" data-slider>
            <div class="slider-track" data-track>
              ${s.images.map((src, i) => `<div class="slide">${pic(src, s.title + " " + (i + 1), "slide-img")}</div>`).join("")}
            </div>
            <button type="button" class="slider-arrow sa-left" data-dir="-1" aria-label="التالي">‹</button>
            <button type="button" class="slider-arrow sa-right" data-dir="1" aria-label="السابق">›</button>
            <span class="slider-count" data-count></span>
          </div>
        </section>`).join("")}
    </div>`;
    // الاختيار و"تغيير القسم": بنعيد الرسم من بره عشان زرار الرجوع يتظبط تاني
    host.querySelectorAll("[data-dsec]").forEach((b) => b.addEventListener("click", () => { dorraSecSave(b.dataset.dsec); if (typeof window.renderProducts === "function") window.renderProducts(); }));
    const chg = host.querySelector("[data-dsec-change]");
    if (chg) chg.addEventListener("click", () => { dorraSecSave(""); if (typeof window.renderProducts === "function") window.renderProducts(); });
    host.querySelectorAll("[data-slider]").forEach(setupSlider);
  }
  function setupSlider(box) {
    const track = box.querySelector("[data-track]");
    const count = box.querySelector("[data-count]");
    const n = track.children.length;
    const update = () => {
      const i = Math.min(n - 1, Math.round(Math.abs(track.scrollLeft) / (track.clientWidth || 1)));
      count.textContent = `${i + 1} / ${n}`;
    };
    // RTL: scrollLeft سالب كل ما نمشي للصورة اللي بعدها، فالسهم الشمال = التالي (-)
    box.querySelectorAll(".slider-arrow").forEach((b) =>
      b.addEventListener("click", () => track.scrollBy({ left: Number(b.dataset.dir) * track.clientWidth, behavior: "smooth" }))
    );
    track.addEventListener("scroll", update, { passive: true });
    box.hidden = !n;
    update();
  }

  /* =====================  الطباخين: تقييم وتعليقات (Firebase)  =====================
     الهيكل في Firestore:
       cookReviews/{cookId}_{uid}  = { cookId, uid, name, text, stars(1-5), createdAt }   رأي واحد لكل متصفح لكل طباخ
       cookAgg/{cookId}            = { sum, count }                                     مجموع النجوم وعدد التقييمات (المتوسط = sum / count)
     الرأي والمجموع بيتكتبوا مع بعض في عملية واحدة (batch)، والقواعد في firestore.rules.txt بتتأكد إنهم متطابقين.
     لو Firebase مش شغال بيظهر الموقع عادي والتعليقات بتتقفل برسالة. */
  const fsReady = () => !!(window.KOLLO && KOLLO.enabled && window.firebase && firebase.firestore);
  const aggs = {};                       // cookId -> { sum, count }  (كاش في الذاكرة)
  const MAX_NAME = 40, MAX_TEXT = 400, GAP_MS = 60 * 1000, DAILY_MAX = 5;
  const LS_THROTTLE = "kollo_cook_review_times";

  async function fetchAggs() {
    if (!fsReady()) return;
    try {
      const snap = await firebase.firestore().collection("cookAgg").get();
      snap.forEach((d) => { aggs[d.id] = d.data(); });
    } catch (e) { console.warn("cookAgg", e); }
  }
  async function loadComments(cookId) {
    if (!fsReady()) return [];
    // من غير orderBy عشان ميطلبش index مركّب؛ بنرتب هنا. بيعرض لحد آخر 100 رأي.
    const snap = await firebase.firestore().collection("cookReviews").where("cookId", "==", cookId).limit(100).get();
    const out = snap.docs.map((d) => d.data());
    out.sort((x, y) => (y.createdAt ? y.createdAt.toMillis() : Date.now()) - (x.createdAt ? x.createdAt.toMillis() : Date.now()));
    return out;
  }
  // تحكم خفيف على المتصفح: رسالة كل دقيقة وحد أقصى 5 في اليوم
  function throttleMsg() {
    let t = [];
    try { t = (JSON.parse(localStorage.getItem(LS_THROTTLE)) || []).filter((x) => Date.now() - x < 864e5); } catch (e) {}
    if (t.length && Date.now() - t[t.length - 1] < GAP_MS) return "استنى دقيقة قبل ما تبعت رأي تاني.";
    if (t.length >= DAILY_MAX) return "وصلت الحد اليومي للآراء من الجهاز ده.";
    return "";
  }
  function markSent() {
    let t = [];
    try { t = (JSON.parse(localStorage.getItem(LS_THROTTLE)) || []).filter((x) => Date.now() - x < 864e5); } catch (e) {}
    t.push(Date.now());
    try { localStorage.setItem(LS_THROTTLE, JSON.stringify(t)); } catch (e) {}
  }
  async function currentUid() {
    const au = firebase.auth();
    if (au.currentUser) return au.currentUser.uid;
    return new Promise((res) => {
      const off = au.onAuthStateChanged((u) => { if (u) { off(); res(u.uid); } });
      setTimeout(() => { off(); res(""); }, 6000);
    });
  }
  // هل العميل طلب من أكل الطباخ ده واستلم طلبه؟ (مستند purchases/{uid}/cooks/{اسم الطباخ})
  const COOK_ACCESS = {};      // cookId -> true/false
  async function loadCookAccess(cook) {
    if (!fsReady()) return;
    const uid = await currentUid();
    let ok = false;
    if (uid) {
      try {
        const d = await firebase.firestore().collection("purchases").doc(uid).collection("cooks").doc(cook.name).get();
        ok = d.exists;
      } catch (e) { ok = false; }
    }
    COOK_ACCESS[cook.id] = ok;
    const form = document.getElementById("cmtForm");
    const lock = document.getElementById("cmtLock");
    if (form && view.type === "cook" && view.id === cook.id) {
      form.hidden = !ok;
      if (lock) lock.hidden = ok;
    }
  }

  // بيرجع نص خطأ بالعربي أو "" لو اتحفظ
  async function saveReview(cookId, name, text, stars) {
    const uid = await currentUid();
    if (!uid) return "مش قادرين نتصل دلوقتي، جرب كمان شوية.";
    if (COOK_ACCESS[cookId] === false) return "التقييم متاح للي طلبوا من أكل الطباخ ده واستلموا طلبهم.";
    const cookObj = COOKS.find((x) => x.id === cookId);
    const db = firebase.firestore();
    const rRef = db.collection("cookReviews").doc(cookId + "_" + uid);
    const aRef = db.collection("cookAgg").doc(cookId);
    try {
      if ((await rRef.get()).exists) return "انت كتبت رأيك في الطباخ ده قبل كده.";
      const prev = await aRef.get();
      const ts = firebase.firestore.FieldValue.serverTimestamp();
      const batch = db.batch();
      batch.set(rRef, { cookId, uid, name, text, stars, vendor: cookObj ? cookObj.name : "", createdAt: ts });
      batch.set(aRef, prev.exists
        ? { sum: (prev.data().sum || 0) + stars, count: (prev.data().count || 0) + 1 }
        : { sum: stars, count: 1 });
      await batch.commit();
      aggs[cookId] = prev.exists ? { sum: prev.data().sum + stars, count: prev.data().count + 1 } : { sum: stars, count: 1 };
      return "";
    } catch (e) {
      console.warn("saveReview", e);
      return e && e.code === "permission-denied" ? "الرأي مش مقبول (ممكن يكون فيه لينك أو بيانات غلط)." : "حصلت مشكلة، جرب تاني.";
    }
  }
  function ratingOf(cook) {
    const a = aggs[cook.id] || { sum: 0, count: 0 };
    const n = (cook.ratingCount || 0) + a.count;
    const sum = (cook.rating || 0) * (cook.ratingCount || 0) + a.sum;
    return { avg: n ? sum / n : 0, n };
  }
  function starsHTML(avg) {
    return `<span class="stars" aria-label="${avg.toFixed(1)} من 5">` +
      [1, 2, 3, 4, 5].map((i) => `<i class="${avg >= i - 0.25 ? "on" : avg >= i - 0.75 ? "half" : ""}">★</i>`).join("") + `</span>`;
  }
  const ratingLine = (cook) => {
    const r = ratingOf(cook);
    return `<div class="cook-rate" data-rate="${esc(cook.id)}">${starsHTML(r.avg)}<small>${r.n ? `${r.avg.toFixed(1)} (${r.n} تقييم)` : "لسه مفيش تقييمات"}</small></div>`;
  };
  const paintRates = () => host.querySelectorAll("[data-rate]").forEach((el) => {
    const c = COOKS.find((x) => x.id === el.dataset.rate);
    if (c) el.outerHTML = ratingLine(c);
  });
  const topBadge = (cook) => (COOK_TOP.id && COOK_TOP.id === cook.id ? `<span class="cook-badge">🏆 ${esc(COOK_TOP.label)}</span>` : "");
  // أطباق الطباخ: لو اتضافت كمنتجات في الكتالوج (المورّد = اسم الطباخ حرف بحرف) بتظهر من الكتالوج
  // ومعاها زرار "أضف للسلة". لو مفيش منتجات ليه لسه، بنعرض القائمة الثابتة تحت من غير زرار.
  const dishProducts = (c) => (typeof PRODUCTS !== "undefined" ? PRODUCTS : []).filter((p) => p.vendor === c.name);
  const dishCard = (d, pid) => `<div class="dish">${pic(d.image, d.name, "dish-img")}<strong>${esc(d.name)}</strong>${d.price ? `<span>${esc(d.price)} ج</span>` : ""}${pid ? `<button type="button" class="dish-add" data-add="${pid}">أضف للسلة</button>` : ""}</div>`;
  const dishCardsOf = (c) => {
    const ps = dishProducts(c);
    return ps.length
      ? ps.map((p) => dishCard({ name: p.name, image: p.image, price: p.price }, p.id)).join("")
      : c.dishes.map((d) => dishCard(d, null)).join("");
  };
  const bindDishAdds = () => host.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => { if (typeof addToCart === "function") addToCart(Number(b.dataset.add)); }));

  /* ---------- قائمة الطباخين ---------- */
  function renderCooks() {
    host.innerHTML = `<div class="container cooks-page">
      <div class="list-head"><button type="button" class="back-btn" data-xback="home">→ الرئيسية</button><h2>الأطعمة الجاهزة</h2></div>
      ${COOKS.map((c) => `
        <article class="cook-card">
          <div class="cook-box">
            ${topBadge(c)}
            <button type="button" class="cook-photo" data-cook-open="${esc(c.id)}" aria-label="أطباق ${esc(c.name)}">${pic(c.photo, c.name, "cook-img")}</button>
            <div class="cook-info" data-cook-open="${esc(c.id)}" role="button" tabindex="0">
              <h3>${esc(c.name)}</h3>
              ${ratingLine(c)}
              <p class="cook-desc-title">وصف الزوار لأكل (${esc(c.name)})</p>
              <p class="cook-bio">${esc(c.bio)}</p>
            </div>
          </div>
          <div class="dish-row" data-autoscroll>${dishCardsOf(c)}</div>
        </article>`).join("")}
    </div>`;
    host.querySelectorAll(".cook-info").forEach((el) => el.addEventListener("keydown", (e) => { if (e.key === "Enter") openList({ type: "cook", id: el.dataset.cookOpen }); }));
    host.querySelectorAll("[data-autoscroll]").forEach(autoScroll);
    bindDishAdds();
    fetchAggs().then(() => { if (view.type === "cooks") paintRates(); });
  }
  // صف الأطباق بيتحرك لوحده وبيقف لما العميل يلمسه (زي "الأكثر مبيعاً")
  function autoScroll(row) {
    let paused = false;
    ["touchstart", "mouseenter"].forEach((ev) => row.addEventListener(ev, () => (paused = true), { passive: true }));
    ["touchend", "mouseleave"].forEach((ev) => row.addEventListener(ev, () => setTimeout(() => (paused = false), 2500), { passive: true }));
    timers.push(setInterval(() => {
      if (paused || !row.offsetParent) return;
      const step = (row.firstElementChild || {}).offsetWidth + 12 || 150;
      const atEnd = Math.abs(row.scrollLeft) + row.clientWidth >= row.scrollWidth - 6;
      row.scrollTo({ left: atEnd ? 0 : row.scrollLeft - step, behavior: "smooth" });   // RTL: سالب = لقدام
    }, 2500));
  }

  /* ---------- صفحة طباخ واحد: كل أطباقه + التعليقات ---------- */
  function renderCook(id) {
    const c = COOKS.find((x) => x.id === id);
    if (!c) { openList({ type: "cooks" }); return; }
    host.innerHTML = `<div class="container cooks-page">
      <div class="list-head"><button type="button" class="back-btn" data-xback="cooks">→ كل الطباخين</button><h2>${esc(c.name)}</h2></div>
      <div class="cook-box cook-box-big">
        ${topBadge(c)}
        <div class="cook-photo">${pic(c.photo, c.name, "cook-img")}</div>
        <div class="cook-info">
          <h3>${esc(c.name)}</h3>
          ${ratingLine(c)}
          <p class="cook-desc-title">وصف الزوار لأكل (${esc(c.name)})</p>
          <p class="cook-bio">${esc(c.bio)}</p>
        </div>
      </div>
      <h3 class="x-sec">كل أطباق ${esc(c.name)}</h3>
      <div class="dish-grid">${dishCardsOf(c)}</div>
      <h3 class="x-sec">آراء الزوار في أكل ${esc(c.name)}</h3>
      <form class="cmt-form" id="cmtForm" autocomplete="off" hidden>
        <div class="cmt-stars" id="cmtStars" role="radiogroup" aria-label="تقييمك">${[1, 2, 3, 4, 5].map((i) => `<button type="button" data-s="${i}" aria-label="${i} نجوم">★</button>`).join("")}</div>
        <input type="text" name="cmtName" id="cmtName" placeholder="اسمك (اختياري)" maxlength="40" autocomplete="name">
        <textarea name="cmtText" id="cmtText" rows="3" maxlength="400" placeholder="اكتب رأيك في الأكل..." required></textarea>
        <input type="text" id="cmtHp" tabindex="-1" autocomplete="off" aria-hidden="true" class="hp-field">
        <button type="submit" class="cmt-send" id="cmtSend">انشر رأيك</button>
      </form>
      <p class="cmt-lock" id="cmtLock" hidden>التقييم والآراء متاحين للي طلبوا من أكل ${esc(c.name)} واستلموا طلبهم.</p>
      <p class="cmt-msg" id="cmtMsg" hidden></p>
      <div id="cmtList"></div>
    </div>`;
    bindDishAdds();
    let stars = 0;
    const paint = () => host.querySelectorAll("#cmtStars button").forEach((b) => b.classList.toggle("on", Number(b.dataset.s) <= stars));
    host.querySelectorAll("#cmtStars button").forEach((b) => b.addEventListener("click", () => { stars = Number(b.dataset.s); paint(); }));
    const msg = (t) => { $("cmtMsg").textContent = t; $("cmtMsg").hidden = !t; };
    const list = async () => {
      $("cmtList").innerHTML = `<p class="empty">بنحمّل الآراء...</p>`;
      let cs = [];
      try { cs = await loadComments(c.id); } catch (e) { console.warn(e); $("cmtList").innerHTML = `<p class="empty">مقدرناش نحمّل الآراء دلوقتي.</p>`; return; }
      if (view.type !== "cook" || view.id !== c.id) return;
      $("cmtList").innerHTML = cs.length
        ? cs.map((m) => `<div class="cmt"><div><strong>${esc(m.name || "زائر")}</strong>${m.stars ? starsHTML(m.stars) : ""}</div><p>${esc(m.text)}</p></div>`).join("")
        : `<p class="empty">كن أول من يكتب رأيه.</p>`;
    };
    if (!fsReady()) {
      msg("الآراء هتشتغل أول ما الاتصال يرجع.");
    }
    loadCookAccess(c);
    $("cmtForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if ($("cmtHp").value) return;                                   // خانة مخفية للروبوتات
      const text = $("cmtText").value.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT);
      const name = $("cmtName").value.replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
      if (text.length < 2) return msg("اكتب رأيك الأول.");
      if (!(stars >= 1 && stars <= 5)) return msg("اختار عدد النجوم من 1 لـ 5.");
      if (/https?:|www\.|\.com/i.test(text + " " + name)) return msg("ممنوع اللينكات في الآراء.");
      const t = throttleMsg();
      if (t) return msg(t);
      $("cmtSend").disabled = true;
      msg("");
      const err = await saveReview(c.id, name, text, stars);
      $("cmtSend").disabled = false;
      if (err) return msg(err);
      markSent();
      renderCook(c.id);
    });
    fetchAggs().then(() => { if (view.type === "cook" && view.id === c.id) paintRates(); });
    list();
  }

  /* ---------- اللينك المباشر ?page=dorra  أو  ?page=cooks  أو  ?page=malath ---------- */
  const q = new URLSearchParams(location.search).get("page");
  if (q === "dorra" || q === "cooks" || q === "malath" || q === "arvex" || q === "shr") openList({ type: q });

  /* =====================  صوت إتمام الطلب  ===================== */
  //  بيشتغل أول ما نافذة "تم الطلب" تظهر. الملف: ORDER_SOUND في sections-data.js
  const modal = $("successModal");
  if (modal && typeof ORDER_SOUND === "string" && ORDER_SOUND) {
    let wasHidden = modal.hidden;
    new MutationObserver(() => {
      if (wasHidden && !modal.hidden) {
        try {
          const a = new Audio(ORDER_SOUND);
          const p = a.play();
          if (p && p.catch) p.catch(() => {});   // لو المتصفح منع أو الملف ناقص: نتجاهل
        } catch (e) {}
      }
      wasHidden = modal.hidden;
    }).observe(modal, { attributes: true, attributeFilter: ["hidden"] });
  }
})();
