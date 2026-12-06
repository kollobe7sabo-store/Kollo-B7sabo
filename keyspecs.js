// ============================================================
//  صفحة المنتج: "أهم المواصفات الأول، والتفاصيل بعدين" — كلو بحسابو
//  بدل ما العميل يلاقي جدول مواصفات طويل قدامه، بنعرض:
//   1) أهم 3-4 مواصفات في بطاقات صغيرة بأيقونات (الحجم، النوع، اللون...)
//   2) سطر واحد مميّز بوصف المنتج
//   3) باقي التفاصيل (الوصف الكامل + المميزات + جدول المواصفات) في زرار
//      "كل التفاصيل والمواصفات" يتفتح لو العميل عايز
//  المواصفات نفسها بتتقرا من specs في products.js، ومفيش حاجة هنا
//  محتاجة تتعدل. الترتيب بيتحدد من القايمة KEY_ORDER تحت.
// ============================================================

(function () {
  "use strict";
  if (typeof PRODUCTS === "undefined") return;
  const $ = (id) => document.getElementById(id);

  // أيقونات بسيطة (SVG ثابتة مش جاية من بيانات المنتج)
  const svg = (inner) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#F47B35" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const ICON = {
    size:   svg('<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/>'),
    weight: svg('<path d="M6 8h12l2 11H4z"/><circle cx="12" cy="5.5" r="2.5"/>'),
    drop:   svg('<path d="M12 3c3.5 4.5 6 7.2 6 10.5a6 6 0 0 1-12 0C6 10.2 8.5 7.5 12 3z"/>'),
    tag:    svg('<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>'),
    color:  svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="#F47B35" stroke="none"/>'),
    scent:  svg('<path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14z"/><path d="M5 19l8-8"/>'),
    bottle: svg('<path d="M10 3h4v3h-4z"/><path d="M8 9a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z"/>'),
    no:     svg('<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>'),
    star:   svg('<path d="M12 3l2.2 6.3L21 12l-6.8 2.7L12 21l-2.2-6.3L3 12l6.8-2.7z"/>')
  };
  // أهم المواصفات بالترتيب (الاسم زي ما هو مكتوب في specs) + أيقونة لكل واحدة
  const KEY_ORDER = [
    ["الحجم", ICON.size], ["الوزن", ICON.weight], ["التركيز", ICON.drop], ["النوع", ICON.tag],
    ["اللون", ICON.color], ["الرائحة", ICON.scent], ["العطر", ICON.scent], ["المكوّن", ICON.bottle],
    ["الكحول", ICON.no], ["العلامة", ICON.star]
  ];
  const MAX_KEY = 4;

  function build() {
    const wrap = $("pmSizesWrap");
    if (!wrap || $("pmKey")) return;
    const key = document.createElement("div");
    key.id = "pmKey";
    key.className = "pm-key";
    const hi = document.createElement("p");
    hi.id = "pmHighlight";
    hi.className = "pm-highlight";
    wrap.parentNode.insertBefore(key, wrap);
    wrap.parentNode.insertBefore(hi, wrap);

    // باقي التفاصيل جوه زرار فتح/قفل، بعد زرار الإضافة للسلة
    const full = document.createElement("details");
    full.id = "pmFull";
    full.className = "pm-full";
    const sum = document.createElement("summary");
    sum.textContent = "كل التفاصيل والمواصفات";
    full.appendChild(sum);
    ["pmDetails", "pmFeatures", "pmSpecs"].forEach((id) => full.appendChild($(id)));
    const actions = document.querySelector("#productModal .pm-actions");
    // فوق بار "أضف للسلة" (البار ثابت تحت على الموبايل، فمفيش حاجة تتغطى)
    actions.parentNode.insertBefore(full, actions);
  }

  function fill(p) {
    const key = $("pmKey");
    key.textContent = "";
    const specs = Array.isArray(p.specs) ? p.specs.filter((x) => Array.isArray(x) && x.length >= 2) : [];
    const picked = [];
    KEY_ORDER.forEach(([name, icon]) => {
      const s = specs.find((x) => x[0] === name);
      if (s && picked.length < MAX_KEY) picked.push([icon, s[0], s[1]]);
    });
    // لو مفيش ولا مواصفة معروفة، ناخد أول مواصفات مكتوبة
    if (!picked.length) specs.slice(0, MAX_KEY).forEach((s) => picked.push([ICON.star, s[0], s[1]]));
    picked.forEach(([icon, k, v]) => {
      const item = document.createElement("div");
      item.className = "pm-key-item";
      const i = document.createElement("span");
      i.className = "ki";
      i.innerHTML = icon;   // أيقونة ثابتة من القايمة فوق، مش من بيانات المنتج
      const val = document.createElement("b");
      val.textContent = v;
      const lab = document.createElement("small");
      lab.textContent = k;
      item.append(i, val, lab);
      key.appendChild(item);
    });
    key.hidden = !picked.length;

    const hi = $("pmHighlight");
    hi.textContent = p.desc || "";
    hi.hidden = !p.desc;

    const full = $("pmFull");
    full.open = false;
    // لو مفيش تفاصيل زيادة نخفي الزرار
    const hasMore = !!(p.details || (p.features && p.features.length) || specs.length);
    full.hidden = !hasMore;
  }

  const orig = window.openProduct;
  if (typeof orig !== "function") return;
  window.openProduct = function (id) {
    orig(id);
    const p = PRODUCTS.find((x) => x.id === id);
    if (!p) return;
    build();
    fill(p);
  };
})();
