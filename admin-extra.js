// ============================================================
//  لوحة الأدمن: الإحصائيات + المخزون — كلو بحسابو
//  تبويبين جداد جنب الطلبات:
//   - الإحصائيات: إجمالي المبيعات، أكتر المنتجات مبيعاً، طلبات اليوم والشهر
//   - المخزون: تحط عدد القطع لكل منتج وتزوّده لما توفّر
//  كل النصوص بتترسم كنص عادي (textContent) مش HTML.
// ============================================================

(function () {
  "use strict";
  if (typeof firebaseConfig === "undefined" || !firebaseConfig.apiKey || firebaseConfig.apiKey === "PASTE_HERE") return;

  const $ = (id) => document.getElementById(id);
  const db = firebase.firestore();
  const money = (n) => `${Number(n || 0).toLocaleString("en-US")} ج`;
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const LOW = 3;

  let stock = {};          // { pid: count }
  let agg = {};            // { pid: {sum, count} }
  let stockUnsub = null, aggUnsub = null;
  let started = false;
  let stockFilter = "";

  /* ---------- التبويبات ---------- */
  function showTab(name) {
    $("ordersView").hidden = name !== "orders";
    $("statsView").hidden = name !== "stats";
    $("stockView").hidden = name !== "stock";
    if ($("catalogView")) $("catalogView").hidden = name !== "catalog";
    if ($("offersView")) $("offersView").hidden = name !== "offers";
    if ($("pricingView")) $("pricingView").hidden = name !== "pricing";
    if ($("homeView")) $("homeView").hidden = name !== "home";
    if ($("commissionView")) $("commissionView").hidden = name !== "commission";
    if ($("feedbackView")) $("feedbackView").hidden = name !== "feedback";
    if ($("backupView")) $("backupView").hidden = name !== "backup";
    if ($("marketersView")) $("marketersView").hidden = name !== "marketers";
    if ($("acctView")) $("acctView").hidden = name !== "acct";
    if ($("customersView")) $("customersView").hidden = name !== "customers";
    if ($("linksView")) $("linksView").hidden = name !== "links";
    $("tabs").querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.tab === name));
    if (name === "stats") loadStats();
    if (name === "stock") renderStock();
    if (name === "backup") renderBackup();
    if (name === "marketers" && window.KOLLO_ADMIN_MARKETERS) window.KOLLO_ADMIN_MARKETERS.show();
    if (name === "acct" && window.KOLLO_ADMIN_ACCT) window.KOLLO_ADMIN_ACCT.show();
    if (name === "customers") loadCustomers();
    if (name === "links" && window.KOLLO_ADMIN_SHARE) window.KOLLO_ADMIN_SHARE.show();
    if (name === "catalog" && window.KOLLO_ADMIN_CATALOG) window.KOLLO_ADMIN_CATALOG.show();
    if (name === "pricing" && window.KOLLO_ADMIN_CATALOG && window.KOLLO_ADMIN_CATALOG.showPricing) window.KOLLO_ADMIN_CATALOG.showPricing();
    if (name === "home" && window.KOLLO_ADMIN_HOME) window.KOLLO_ADMIN_HOME.show();
    if (name === "offers" && window.KOLLO_ADMIN_CATALOG && window.KOLLO_ADMIN_CATALOG.showOffers) window.KOLLO_ADMIN_CATALOG.showOffers();
  }
  $("tabs").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));

  /* ---------- الإحصائيات ---------- */
  async function loadStats() {
    const box = $("statsView");
    box.textContent = "";
    box.appendChild(el("div", "empty", "بنحسب الإحصائيات..."));
    try {
      const snap = await db.collection("orders").orderBy("createdAt", "desc").limit(3000).get();
      if (window.KOLLO_PARTNER) await KOLLO_PARTNER.load();
      // الطلبات المحذوفة (soft delete) مش بتتحسب في الإحصائيات ولا الأرباح
      const rows = snap.docs.map((d) => d.data()).filter((o) => !(o && (o.hidden === true || o.deletedAt)));
      renderStats(rows, snap.size);
      // توزيع الأرباح بنسب تبويب المحاسبة (acctSettings) — بيتحدث لوحده لما النسب تتغير
      if (window.KOLLO_ADMIN_ACCT && window.KOLLO_ADMIN_ACCT.renderInto) {
        window.KOLLO_ADMIN_ACCT.renderInto($("statsView"), rows.filter((o) => o && o.status !== "canceled"));
      }
    } catch (e) {
      console.warn(e);
      box.textContent = "";
      box.appendChild(el("div", "empty", "مقدرناش نقرأ الطلبات للإحصائيات."));
    }
  }

  function renderStats(orders, loaded) {
    const box = $("statsView");
    box.textContent = "";
    const valid = orders.filter((o) => o.status !== "canceled");
    const sum = (arr) => arr.reduce((s, o) => s + (Number(o.total) || 0) - (Number(o.donation) || 0), 0);   // دعم الطلبة مش مبيعات

    const now = new Date();
    const sameDay = (d) => d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    const sameMonth = (d) => d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    const dateOf = (o) => (o.createdAt && o.createdAt.toDate ? o.createdAt.toDate() : null);
    const today = valid.filter((o) => { const d = dateOf(o); return d && sameDay(d); });
    const month = valid.filter((o) => { const d = dateOf(o); return d && sameMonth(d); });
    const delivered = valid.filter((o) => o.status === "delivered");

    // أكتر المنتجات مبيعاً (من الطلبات غير الملغية)
    const byProd = {};
    valid.forEach((o) => (Array.isArray(o.items) ? o.items : []).forEach((i) => {
      const k = String(i.id);
      const row = byProd[k] || (byProd[k] = { name: String(i.name || k), qty: 0, rev: 0 });
      row.qty += Number(i.qty) || 0;
      row.rev += (Number(i.qty) || 0) * (Number(i.price) || 0);
    }));
    const top = Object.values(byProd).sort((a, b) => b.qty - a.qty).slice(0, 10);

    const cards = el("div", "cards");
    const card = (lbl, val, sub, acc) => {
      const c = el("div", "stat");
      c.appendChild(el("div", "lbl", lbl));
      c.appendChild(el("div", "val" + (acc ? " acc" : ""), val));
      if (sub) c.appendChild(el("div", "sub", sub));
      cards.appendChild(c);
    };
    card("إجمالي المبيعات", money(sum(valid)), `${valid.length} طلب (من غير الملغي)`, true);
    card("اللي اتسلّم فعلاً", money(sum(delivered)), `${delivered.length} طلب`);
    card("مبيعات الشهر ده", money(sum(month)), `${month.length} طلب`);
    card("مبيعات النهارده", money(sum(today)), `${today.length} طلب`);
    card("الأكتر مبيعاً", top[0] ? top[0].name : "لسه مفيش", top[0] ? `${top[0].qty} قطعة` : "");
    const lastVal = cards.lastChild.querySelector(".val"); lastVal.style.fontSize = "1.05rem"; lastVal.style.lineHeight = "1.5";
    box.appendChild(cards);

    // مبيعات كل متجر شريك (من الأصناف، من غير التوصيل). النسبة من STORES في products.js
    const STORE_LIST = typeof STORES !== "undefined" ? STORES : [];
    if (STORE_LIST.length) {
      box.appendChild(el("div", "sec-title", "مبيعات المتاجر الشريكة"));
      const own = { sales: 0, orders: 0 };
      const rows = {};
      STORE_LIST.forEach((s) => (rows[s.id] = { s, sales: 0, qty: 0, orders: 0, delivered: 0, margin: 0, comm: 0, commDel: 0, noCost: 0 }));
      valid.forEach((o) => {
        const seen = {};
        let ownTouched = false;
        (Array.isArray(o.items) ? o.items : []).forEach((i) => {
          const amt = (Number(i.qty) || 0) * (Number(i.price) || 0);
          let sid = i.store;
          if (!sid) { const p = PRODUCTS.find((x) => x.id === i.id); sid = (p && p.store) || "kollo"; }
          const r = rows[sid];
          if (r) {
            r.sales += amt; r.qty += Number(i.qty) || 0;
            if (!seen[sid]) { seen[sid] = 1; r.orders++; }
            if (o.status === "delivered") r.delivered += amt;
            if (window.KOLLO_PARTNER) {
              const c = KOLLO_PARTNER.calc(i.id, Number(i.price) || 0, r.s, o.commissionStamp && o.commissionStamp[String(i.id)]);
              const q = Number(i.qty) || 0;
              if (c.cost === null) r.noCost += q; else r.margin += c.margin * q;
              r.comm += c.comm * q;
              if (o.status === "delivered") r.commDel += c.comm * q;
            }
          } else { own.sales += amt; ownTouched = true; }
        });
        if (ownTouched) own.orders++;
      });
      const wrap = el("div", "cards");
      const sc = (lbl, val, sub, acc) => {
        const c = el("div", "stat");
        c.appendChild(el("div", "lbl", lbl));
        c.appendChild(el("div", "val" + (acc ? " acc" : ""), val));
        if (sub) c.appendChild(el("div", "sub", sub));
        wrap.appendChild(c);
      };
      sc("كلو بحسابو (منتجاته)", money(own.sales), `${own.orders} طلب`);
      STORE_LIST.forEach((s) => {
        const r = rows[s.id];
        sc(`مبيعات ${s.name}`, money(r.sales), `${r.orders} طلب · ${r.qty} قطعة`, true);
        if (window.KOLLO_PARTNER) {
          sc(`هامش ربح ${s.name}`, money(Math.round(r.margin)), r.noCost ? `فيه ${r.noCost} قطعة من غير سعر تكلفة (مش داخلة في الهامش)` : "سعر البيع - التكلفة (للأصناف اللي ليها تكلفة)");
          sc(`عمولتك من ${s.name}`, money(Math.round(r.comm * 100) / 100), `من اللي اتسلّم فعلاً: ${money(Math.round(r.commDel * 100) / 100)}`, true);
        }
      });
      box.appendChild(wrap);
      const note = el("p", "", "المبيعات = سعر المنتجات × الكمية من غير التوصيل ومن قبل أي كود خصم. الطلبات الملغية مش محسوبة. العمولة بتتحسب من سعر التكلفة والنسبة اللي دخلتهم في تبويب عمولة ملاذ.");
      note.style.cssText = "color:var(--muted);font-size:.8rem;margin:-6px 0 14px";
      box.appendChild(note);
    }

    box.appendChild(el("div", "sec-title", "أكتر المنتجات مبيعاً"));
    if (!top.length) box.appendChild(el("div", "empty", "لسه مفيش مبيعات."));
    const max = top.length ? top[0].qty : 1;
    top.forEach((t, idx) => {
      const row = el("div", "bar-row");
      row.appendChild(el("span", "rank", String(idx + 1)));
      const nm = el("div", "nm", t.name);
      nm.appendChild(el("small", "", `إيراد ${money(t.rev)}`));
      row.appendChild(nm);
      const track = el("div", "bar-track");
      const fill = el("div", "bar-fill");
      fill.style.width = Math.max(4, Math.round((t.qty / max) * 100)) + "%";
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el("span", "num", `${t.qty} قطعة`));
      box.appendChild(row);
    });

    const foot = el("p", "", `الأرقام من آخر ${loaded} طلب. الطلبات الملغية مش محسوبة.`);
    foot.style.cssText = "color:var(--muted);font-size:.8rem;margin-top:16px";
    box.appendChild(foot);
    const refresh = el("button", "btn", "تحديث");
    refresh.style.marginTop = "10px";
    refresh.addEventListener("click", loadStats);
    box.appendChild(refresh);
  }

  /* ---------- المخزون ---------- */
  function listenStock() {
    if (stockUnsub) return;
    stockUnsub = db.collection("stock").onSnapshot((snap) => {
      stock = {};
      snap.forEach((d) => { if (typeof d.data().count === "number") stock[d.id] = d.data().count; });
      if (!$("stockView").hidden && !document.activeElement.matches(".stk-row input")) renderStock();
    }, (e) => console.warn(e));
    aggUnsub = db.collection("ratingAgg").onSnapshot((snap) => {
      agg = {};
      snap.forEach((d) => { agg[d.id] = d.data(); });
      if (!$("stockView").hidden && !document.activeElement.matches(".stk-row input")) renderStock();
    }, (e) => console.warn(e));
  }

  async function saveCount(pid, val) {
    const n = Math.floor(Number(val));
    if (!(n >= 0) || n > 100000) { alert("اكتب عدد صحيح من 0 فوق"); return; }
    await db.collection("stock").doc(pid).set({ count: n, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
  }

  function statusOf(pid) {
    const c = stock[pid];
    if (typeof c !== "number") return { cls: "chip-na", txt: "غير محدد (متاح دايماً)" };
    if (c <= 0) return { cls: "chip-out", txt: "خلص" };
    if (c <= LOW) return { cls: "chip-low", txt: "قرب يخلص" };
    return { cls: "chip-ok", txt: "متاح" };
  }

  function renderStock() {
    const box = $("stockView");
    box.textContent = "";
    const catName = (id) => { const c = (typeof CATEGORIES !== "undefined" ? CATEGORIES : []).find((x) => x.id === id); return c ? c.name : ""; };

    const tools = el("div", "stk-tools");
    const search = document.createElement("input");
    search.type = "search";
    search.placeholder = "ابحث عن منتج...";
    search.value = stockFilter;
    search.addEventListener("input", () => { stockFilter = search.value; renderRows(); });
    tools.appendChild(search);
    const bulkN = document.createElement("input");
    bulkN.type = "number"; bulkN.min = "0"; bulkN.placeholder = "عدد";
    tools.appendChild(bulkN);
    const bulkBtn = el("button", "btn", "ضبط كل المنتجات الغير محددة على العدد ده");
    bulkBtn.addEventListener("click", async () => {
      const n = Math.floor(Number(bulkN.value));
      if (!(n >= 0) || bulkN.value === "") { alert("اكتب العدد الأول"); return; }
      const targets = PRODUCTS.filter((p) => typeof stock[String(p.id)] !== "number");
      if (!targets.length) { alert("كل المنتجات ليها عدد بالفعل"); return; }
      if (!confirm(`هتضبط ${targets.length} منتج على ${n} قطعة. متأكد؟`)) return;
      const batch = db.batch();
      targets.forEach((p) => batch.set(db.collection("stock").doc(String(p.id)), { count: n, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }));
      try { await batch.commit(); } catch (e) { console.warn(e); alert("مقدرناش نحفظ، جرب تاني"); }
    });
    tools.appendChild(bulkBtn);
    box.appendChild(tools);

    const hint = el("p", "", "اكتب عدد القطع الموجودة عندك واضغط حفظ. كل طلب بينقّص العدد لوحده، ولما يوصل صفر المنتج بيظهر في الموقع \"غير متوفر حالياً\" لحد ما تكتب عدد جديد. المنتج اللي مفيهوش عدد بيفضل متاح دايماً.");
    hint.style.cssText = "color:var(--muted);font-size:.85rem;margin-bottom:14px;line-height:1.8";
    box.appendChild(hint);

    const list = el("div", "");
    box.appendChild(list);

    function renderRows() {
      list.textContent = "";
      const term = stockFilter.trim().toLowerCase();
      PRODUCTS.filter((p) => !term || String(p.name).toLowerCase().includes(term)).forEach((p) => {
        const pid = String(p.id);
        const st = statusOf(pid);
        const row = el("div", "stk-row");
        const nm = el("div", "nm", p.name);
        nm.appendChild(el("small", "", [catName(p.category), p.vendor].filter(Boolean).join(" · ")));
        row.appendChild(nm);
        const a = agg[pid];
        row.appendChild(el("span", "rt", a && a.count ? `★ ${(a.sum / a.count).toFixed(1)} (${a.count})` : ""));
        row.appendChild(el("span", "chip " + st.cls, st.txt));
        row.appendChild(el("span", "cnt", typeof stock[pid] === "number" ? String(stock[pid]) : "—"));
        const inp = document.createElement("input");
        inp.type = "number"; inp.min = "0"; inp.placeholder = "عدد جديد";
        row.appendChild(inp);
        const save = el("button", "btn btn-main", "حفظ");
        save.addEventListener("click", async () => {
          if (inp.value === "") return;
          save.disabled = true;
          try { await saveCount(pid, inp.value); inp.value = ""; } catch (e) { console.warn(e); alert("مقدرناش نحفظ، راجع قواعد Firestore"); }
          save.disabled = false;
        });
        row.appendChild(save);
        if (typeof stock[pid] === "number") {
          const off = el("button", "btn", "فك التحديد");
          off.title = "المنتج يبقى متاح دايماً من غير عدد";
          off.addEventListener("click", async () => {
            if (!confirm("المنتج هيبقى متاح دايماً من غير عدد. متأكد؟")) return;
            try { await db.collection("stock").doc(pid).delete(); } catch (e) { alert("مقدرناش نحفظ"); }
          });
          row.appendChild(off);
        }
        list.appendChild(row);
      });
    }
    renderRows();
  }


  /* ---------- نسخة احتياطية: تصدير الطلبات والمنتجات كملف ---------- */
  // Firestore على الخطة المجانية ماعندهاش نسخ احتياطي تلقائي، فالزرار ده بينزّل
  // كل حاجة على جهازك كملف واحد تقدر ترجّع منه لو حصل أي مشكلة.
  const BK_CAP = 5000;

  function bkDate(v) {
    try {
      if (!v) return "";
      if (typeof v.toDate === "function") return v.toDate().toISOString();
      if (v instanceof Date) return v.toISOString();
      return String(v);
    } catch (e) { return ""; }
  }

  async function bkFetchAll(name) {
    const out = [];
    let last = null;
    while (out.length < BK_CAP) {
      let q = db.collection(name).limit(300);
      if (last) q = q.startAfter(last);
      const snap = await q.get();
      snap.forEach((d) => out.push(Object.assign({ _id: d.id }, d.data())));
      if (snap.size < 300) break;
      last = snap.docs[snap.size - 1];
    }
    return out;
  }

  function bkCell(v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }

  function bkItems(o) {
    const list = Array.isArray(o.items) ? o.items : [];
    return list.map((i) => `${i.name || ""}${i.size ? " (" + i.size + ")" : ""}${i.flavour ? " [" + i.flavour + "]" : ""} ×${i.qty || 1} @${i.price || 0}`).join(" | ");
  }

  function bkDownload(file, text, type) {
    const blob = new Blob([text], { type: type || "application/json;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(a.href); } catch (e) {} }, 5000);
  }

  function bkStamp() {
    const d = new Date();
    const z = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`;
  }

  async function bkRun(kind, btn, st) {
    btn.disabled = true;
    st.className = "bk-status";
    st.textContent = "بنجمّع البيانات... استنى شوية";
    try {
      const orders = await bkFetchAll("orders");
      if (kind === "csv") {
        const head = ["رقم الطلب", "التاريخ", "الاسم", "الموبايل", "واتساب", "المنطقة", "العنوان", "ملاحظات", "المنتجات", "المجموع", "الخصم", "التوصيل", "الإجمالي", "الحالة", "المتجر", "كود الخصم"];
        const rows = orders.map((o) => [
          o._id, bkDate(o.createdAt), o.name, o.phone, o.whatsapp, o.area, o.address, o.notes,
          bkItems(o), o.subtotal, o.discount, o.delivery, o.total, o.status, o.store, o.coupon
        ].map(bkCell).join(","));
        bkDownload(`kollo-orders-${bkStamp()}.csv`, "\uFEFF" + head.map(bkCell).join(",") + "\n" + rows.join("\n"), "text/csv;charset=utf-8");
        st.textContent = `تم. نزّلنا ${orders.length} طلب في ملف CSV.`;
      } else {
        const [catalog, coupons, stock, campaigns] = await Promise.all([
          bkFetchAll("catalog").catch(() => []),
          bkFetchAll("coupons").catch(() => []),
          bkFetchAll("stock").catch(() => []),
          bkFetchAll("campaigns").catch(() => [])
        ]);
        const data = {
          exportedAt: new Date().toISOString(),
          counts: { orders: orders.length, catalog: catalog.length, coupons: coupons.length, stock: stock.length, campaigns: campaigns.length },
          orders, catalog, coupons, stock, campaigns
        };
        bkDownload(`kollo-backup-${bkStamp()}.json`, JSON.stringify(data, null, 2), "application/json;charset=utf-8");
        st.textContent = `تم. نسخة كاملة: ${orders.length} طلب، ${catalog.length} تعديل منتج، ${coupons.length} كود، ${stock.length} مخزون.`;
      }
    } catch (e) {
      console.warn("backup", e);
      st.className = "bk-status err";
      st.textContent = "مقدرناش نجمّع البيانات. اتأكد إنك داخل بحساب أدمن وجرب تاني.";
    } finally {
      btn.disabled = false;
    }
  }

  let bkReady = false;
  function renderBackup() {
    const box = $("backupView");
    if (!box) return;
    if (bkReady) return;
    bkReady = true;
    box.textContent = "";
    const card = el("div", "bk-card");
    card.appendChild(el("h3", "", "نسخة احتياطية"));
    card.appendChild(el("p", "bk-hint", "نزّل بيانات المتجر على جهازك كملف. خزّن الملف في مكان آمن — ده اللي يرجّعك لو حصل أي مشكلة في قاعدة البيانات."));
    const row = el("div", "bk-row");
    const b1 = el("button", "bk-btn", "تحميل نسخة كاملة (JSON)");
    const b2 = el("button", "bk-btn alt", "تحميل الطلبات (CSV للإكسل)");
    const st = el("p", "bk-status", "");
    b1.type = "button"; b2.type = "button";
    b1.addEventListener("click", () => bkRun("json", b1, st));
    b2.addEventListener("click", () => bkRun("csv", b2, st));
    row.appendChild(b1); row.appendChild(b2);
    card.appendChild(row);
    card.appendChild(st);
    card.appendChild(el("p", "bk-hint", "النسخة بتشمل الطلبات والمنتجات والأكواد والمخزون. بيانات حسابات العملاء مش بتتصدّر من هنا لأن القواعد بتمنع قراءتها من المتصفح."));
    box.appendChild(card);
  }

  /* ---------- نبدأ لما الأدمن يدخل ---------- */
  firebase.auth().onAuthStateChanged((u) => {
    const isAdmin = !!u && typeof ADMIN_UIDS !== "undefined" && Array.isArray(ADMIN_UIDS) && ADMIN_UIDS.includes(u.uid);
    if (isAdmin && !started) { started = true; listenStock(); }
    if (!isAdmin && started) {
      started = false;
      if (stockUnsub) { stockUnsub(); stockUnsub = null; }
      if (aggUnsub) { aggUnsub(); aggUnsub = null; }
    }
  });

  /* ---------- العملاء: الاسم + رقم الواتساب + تاريخ التسجيل ---------- */
  // القايمة دي هي سبب جمع الأرقام: زرار واحد بياخد كل الأرقام لرسالة واحدة يوم الافتتاح.
  function custDate(u) {
    const v = u && u.createdAt;
    if (!v) return null;
    if (typeof v.toDate === "function") { try { return v.toDate(); } catch (e) { return null; } }
    if (typeof v.seconds === "number") return new Date(v.seconds * 1000);
    if (typeof v === "number") return new Date(v);
    const d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  const two = (n) => (n < 10 ? "0" + n : String(n));
  function custWhen(d) {
    if (!d) return "تاريخ التسجيل مش متسجل";
    return d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear() + " · " + two(d.getHours()) + ":" + two(d.getMinutes());
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    return new Promise((res, rej) => {
      try {
        const ta = document.createElement("textarea");
        ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); res();
      } catch (e) { rej(e); }
    });
  }

  let custLoading = false;
  async function loadCustomers() {
    const box = $("customersView");
    if (!box || custLoading) return;
    custLoading = true;
    box.textContent = "";
    box.appendChild(el("div", "empty", "بنجهّز قايمة العملاء..."));
    let snap;
    try {
      snap = await db.collection("users").limit(1000).get();
    } catch (e) {
      box.textContent = "";
      box.appendChild(el("div", "empty", "مقدرناش نقرأ قايمة العملاء. اتأكد إن قواعد Firestore بتسمح للأدمن يقرأ users."));
      custLoading = false;
      return;
    }
    const all = snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
    const list = all.filter((u) => u && (u.whatsapp || u.email)).sort((a, b) => {
      const da = custDate(a), db2 = custDate(b);
      return (db2 ? db2.getTime() : 0) - (da ? da.getTime() : 0);
    });
    box.textContent = "";

    const withWa = list.filter((u) => u.whatsapp);
    const withMail = list.filter((u) => u.email);
    const bar = el("div", "filters");
    bar.appendChild(el("button", "on", "العملاء: " + list.length));
    const copyWa = el("button", "", "انسخ كل الأرقام (" + withWa.length + ")");
    copyWa.type = "button";
    const copyMail = el("button", "", "انسخ كل الإيميلات (" + withMail.length + ")");
    copyMail.type = "button";
    bar.append(copyWa, copyMail);
    box.appendChild(bar);
    const hint = el("div", "empty", list.length
      ? "زرار «انسخ كل الإيميلات» بيديك الإيميلات سطر تحت بعض، جاهزة تتلزق في Gmail. اللي مسجل من غير إيميل أو رقم مش ظاهر هنا. العدد الكلي للحسابات: " + all.length
      : "لسه مفيش حد سجل. البيانات بتتجمع من فورم التسجيل في صفحة قريبًا ومن حسابي.");
    hint.style.padding = "0 0 16px";
    box.appendChild(hint);

    // زرار نسخ: بياخد الحقل المطلوب من كل عميل، سطر لكل واحد
    const wireCopy = (btn, rows, pick, emptyMsg) => {
      btn.addEventListener("click", () => {
        const txt = rows.map(pick).filter(Boolean).join("\n");
        const old = btn.textContent;
        if (!txt) {
          btn.textContent = emptyMsg;
          setTimeout(() => (btn.textContent = old), 1800);
          return;
        }
        copyText(txt).then(() => {
          btn.textContent = "اتنسخ ✓ (" + txt.split("\n").length + ")";
          setTimeout(() => (btn.textContent = old), 1600);
        }).catch(() => { btn.textContent = "النسخ مش شغال هنا"; });
      });
    };
    wireCopy(copyWa, withWa, (u) => u.whatsapp, "مفيش أرقام لسه");
    wireCopy(copyMail, withMail, (u) => String(u.email || "").trim(), "مفيش إيميلات لسه");

    list.forEach((u) => {
      const card = el("div", "order");
      const head = el("div", "order-head");
      head.appendChild(el("span", "name", u.name || "من غير اسم"));
      const mail = el("span", "when", u.email || "من غير إيميل");
      mail.style.direction = "ltr";
      head.appendChild(mail);
      if (u.whatsapp) {
        const wa = el("a", "when", u.whatsapp);
        wa.href = "https://wa.me/2" + String(u.whatsapp).replace(/\D/g, "");
        wa.target = "_blank";
        wa.rel = "noopener";
        wa.style.direction = "ltr";
        head.appendChild(wa);
      }
      head.appendChild(el("span", "when", custWhen(custDate(u))));
      card.appendChild(head);
      box.appendChild(card);
    });
    custLoading = false;
  }

})();
