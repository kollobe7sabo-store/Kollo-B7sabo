// ============================================================
//  حملة الإحالة — كلو بحسابو
//  كل حساب ليه لينك مشاركة (فرصتين). صاحبه بيدخل من اللينك بيسجل حساب جديد
//  وبياخد هدية ترحيب على أول طلب. صاحب اللينك بياخد "صندوق مفاجأة" بيتفتح
//  لما طلب صاحبه يتعلّم "اتسلّم" في لوحة الأدمن (مش بمجرد ما يدخل).
//
//  الإعدادات كلها (الهدايا، احتمالاتها، نسبها، سقف الميزانية، آخر يوم)
//  في مستند واحد: campaigns/referral — بيتعدّل من لوحة الأدمن (تاب العروض والحملات).
//  الهدايا نفسها (gifts) بتتكتب من لوحة الأدمن بس، والقواعد بتتأكد إن الطلب
//  بيستهلك الهدية مرة واحدة بس. يعني العميل مش قادر يخترع هدية ولا يكررها.
// ============================================================

(function () {
  "use strict";
  if (typeof firebaseConfig === "undefined" || !firebaseConfig.apiKey || firebaseConfig.apiKey === "PASTE_HERE") return;

  const db = firebase.firestore();
  const $ = (id) => document.getElementById(id);
  const SITE = "https://kollobe7sabo.kollo-company.workers.dev/";
  const LS_REF = "kollo_ref";        // { code, at } — لينك المشاركة اللي دخل منه
  const LS_HIDE = "kollo_gift_hide"; // هدية العميل شالها من السلة بنفسه
  const LS_SEEN = "kollo_prize_seen"; // أكواد الجوايز اللي اتعرضت لصاحبها (مبروك مرة واحدة)

  const REF = {
    campaign: null,   // إعدادات الحملة
    ready: false,
    uid: "",
    real: false,
    codes: [],        // لينكاتي: [{ code, used, usedBy }]
    mine: null,       // عدّاداتي: { deliveredCount, deliveredTotal }
    unlock: null,     // { type, target, current, left, pct, ok }
    friends: [],      // اللي دخلوا من لينكي
    claim: null,      // أنا دخلت من لينك مين (refFriends)
    gifts: [],        // صناديق/هداياي
    hiddenGift: "",
    prizes: [],       // أكواد جايزة القسم (كود لكل صاحب دخل من لينكي)
    bonus: null       // آخر هدية اتطبت على السلة (للعرض)
  };
  window.KOLLO_REF = REF;

  /* ---------- أدوات صغيرة ---------- */
  const money = (n) => `${Number(n || 0).toLocaleString("en-US")} ج`;
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  function toast(text) {
    let box = $("refToast");
    if (!box) {
      box = el("div", "ref-toast");
      box.id = "refToast";
      document.body.appendChild(box);
    }
    box.textContent = text;
    box.classList.add("on");
    clearTimeout(box._t);
    box._t = setTimeout(() => box.classList.remove("on"), 4200);
  }
  // أيقونة الهدية: SVG بدل الإيموجي عشان تظهر بنفس الشكل على كل الأجهزة
  const GIFT_SVG = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12v9H4v-9"/><path d="M2 7h20v5H2z"/><path d="M12 21V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>';
  const STAR_SVG = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M12 2l2.2 6.3L21 10l-5.4 4.1L17.6 21 12 17.3 6.4 21l2-6.9L3 10l6.8-1.7z"/></svg>';
  // أيقونة تحذير حمرا (مثلث + علامة تعجب) لرسالة "خلي بالك العرض آخره"
  const WARN_SVG = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>';
  const serverTs = () => firebase.firestore.FieldValue.serverTimestamp();
  const inc = (n) => firebase.firestore.FieldValue.increment(n);

  // كود المشاركة: 6 حروف/أرقام من غير اللي بتتلخبط (0/O, 1/I)
  function genCode() {
    const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    const b = new Uint8Array(6);
    crypto.getRandomValues(b);
    return Array.from(b, (x) => A[x % A.length]).join("");
  }

  const active = () => {
    const c = REF.campaign;
    if (!c || c.active !== true) return false;
    const now = Date.now();
    if (c.startsAt && c.startsAt.toMillis && c.startsAt.toMillis() > now) return false;
    if (c.endsAt && c.endsAt.toMillis && c.endsAt.toMillis() < now) return false;
    return true;
  };
  const dateTxt = (ts) => (ts && ts.toDate ? ts.toDate().toLocaleDateString("ar-EG", { day: "numeric", month: "long" }) : "");

  /* ---------- 1) التقاط لينك المشاركة (?ref=CODE) ---------- */
  (function capture() {
    try {
      const url = new URL(location.href);
      const code = String(url.searchParams.get("ref") || "").trim().toUpperCase();
      if (/^[A-Z0-9]{6}$/.test(code)) {
        localStorage.setItem(LS_REF, JSON.stringify({ code: code, at: Date.now() }));
        url.searchParams.delete("ref");
        history.replaceState(null, "", url.pathname + (url.search ? url.search : "") + url.hash);
      }
      const hide = localStorage.getItem(LS_HIDE);
      if (hide) REF.hiddenGift = hide;
    } catch (e) {}
  })();

  function pendingRef() {
    try {
      const raw = JSON.parse(localStorage.getItem(LS_REF) || "null");
      if (!raw || !raw.code || !raw.at) return null;
      if (Date.now() - raw.at > 30 * 24 * 3600 * 1000) { localStorage.removeItem(LS_REF); return null; }
      return raw;
    } catch (e) { return null; }
  }

  /* ---------- 2) تحميل إعدادات الحملة ---------- */
  // إعدادات الحملة: كاش ١٠ دقايق. التواريخ بتيجي Timestamp من Firebase،
  // فبنحفظها رقم (مللي) ونرجّعها بنفس الشكل عشان active() وسطر "الحملة لحد" يفضلوا شغالين.
  const LS_CAMP = "kollo_campaign_v1";
  const CAMP_MS = 10 * 60 * 1000;
  const campSave = (v) => JSON.stringify({ at: Date.now(), data: v || null }, (k, x) =>
    x && typeof x === "object" && typeof x.seconds === "number" && typeof x.nanoseconds === "number"
      ? { __ts: x.seconds * 1000 + Math.floor(x.nanoseconds / 1e6) } : x);
  const campRead = (txt) => JSON.parse(txt, (k, x) =>
    x && typeof x === "object" && typeof x.__ts === "number"
      ? { seconds: Math.floor(x.__ts / 1000), nanoseconds: (x.__ts % 1000) * 1e6, toMillis: () => x.__ts, toDate: () => new Date(x.__ts) }
      : x);
  async function loadCampaign() {
    try {
      const hit = campRead(localStorage.getItem(LS_CAMP) || "null");
      if (hit && hit.at && Date.now() - hit.at < CAMP_MS) { REF.campaign = hit.data || null; return; }
    } catch (e) {}
    try {
      const d = await db.collection("campaigns").doc("referral").get();
      REF.campaign = d.exists ? d.data() : null;
      try { localStorage.setItem(LS_CAMP, campSave(REF.campaign)); } catch (e) {}
    } catch (e) {
      REF.campaign = null;
    }
  }

  /* ---------- 2.5) تارجت فتح الدعوات ---------- */
  async function loadMineCounters() {
    try {
      const d = await db.collection("users").doc(REF.uid).get();
      REF.mine = d.exists ? (d.data() || {}) : {};
    } catch (e) {
      REF.mine = {};
    }
    // تارجت الجولة الحالية: بيتحسب من الطلبات اللي اتسلّمت بعد ما الجولة بدأت (baseCount)
    let rf = null;
    try {
      const r = await db.collection("refs").doc(REF.uid).get();
      rf = r.exists ? (r.data() || {}) : null;
    } catch (e) {}
    const un = (REF.campaign && REF.campaign.unlock) || {};
    const target = rf ? Number(rf.targetCount) || 0 : Number(un.orders) || 0;
    const links = rf ? Number(rf.links) || 2 : Number(un.links) || 2;
    const base = rf ? Number(rf.baseCount) || 0 : 0;
    const round = rf ? Number(rf.round) || 0 : 0;
    const done = Number((REF.mine && REF.mine.deliveredCount) || 0);
    const current = Math.max(0, done - base);
    const ok = !target || current >= target;
    const left = Math.max(0, target - current);
    REF.unlock = {
      target: target, current: current, left: left, ok: ok, links: links, round: round,
      pct: target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 100
    };
    // نافذة "حسابي" بتعرض نفس الأرقام دي (مصدر واحد للتارجت، مفيش رقم تاني)
    window.dispatchEvent(new Event("kollo-ref"));
    return ok;
  }

  /* ---------- 3) لينكات المشاركة بتاعي (كل لينك لصاحب واحد بس) ---------- */
  // كل جولة ليها عدد لينكات (2 في الأولى، 4 في اللي بعدها). لما لينكات الجولة تتستخدم كلها،
  // الأدمن بيصفّرها ويرفع التارجت، والموقع بيولّد لينكات الجولة الجديدة أول ما العميل يفتح.
  async function freshCodes(n) {
    const out = [];
    for (let tries = 0; out.length < n && tries < n * 8; tries++) {
      const c = genCode();
      if (out.includes(c)) continue;
      let taken = true;
      try { const d = await db.collection("refCodes").doc(c).get(); taken = d.exists; } catch (e) { taken = false; }
      if (!taken) out.push(c);
    }
    return out;
  }

  async function ensureRefs() {
    if (!REF.real || !REF.uid) return;
    if (!REF.unlock || !REF.unlock.ok) { REF.codes = []; return; }   // التارجت لسه مفتحش
    const need = REF.unlock.links || 2;
    try {
      let mine = await db.collection("refs").doc(REF.uid).get();
      if (!mine.exists) {
        const codes = await freshCodes(need);
        if (codes.length === need) {
          const batch = db.batch();
          batch.set(db.collection("refs").doc(REF.uid), {
            uid: REF.uid, codes: codes, createdAt: serverTs(),
            round: 0, targetCount: REF.unlock.target, baseCount: 0, links: need
          });
          codes.forEach((c) => batch.set(db.collection("refCodes").doc(c), { uid: REF.uid, used: false, createdAt: serverTs() }));
          try { await batch.commit(); } catch (e) { console.warn("Kollo: إنشاء لينكات المشاركة", e); }
        }
      } else if (!((mine.data().codes || []).length)) {
        // جولة جديدة: الأدمن صفّر الأكواد ورفع التارجت
        const codes = await freshCodes(need);
        if (codes.length === need) {
          const batch = db.batch();
          batch.update(db.collection("refs").doc(REF.uid), { codes: codes, codesAt: serverTs() });
          codes.forEach((c) => batch.set(db.collection("refCodes").doc(c), { uid: REF.uid, used: false, createdAt: serverTs() }));
          try { await batch.commit(); } catch (e) { console.warn("Kollo: لينكات الجولة الجديدة", e); }
        }
      }
      const fresh = await db.collection("refs").doc(REF.uid).get();
      const list = (fresh.exists && fresh.data().codes) || [];
      const rows = await Promise.all(list.map(async (c) => {
        try { const d = await db.collection("refCodes").doc(c).get(); return { code: c, used: !!(d.exists && d.data().used === true) }; }
        catch (e) { return { code: c, used: false }; }
      }));
      REF.codes = rows.sort((a, b) => String(a.code).localeCompare(String(b.code)));
    } catch (e) {
      console.warn("Kollo: لينكات المشاركة", e);
    }
  }

  /* ---------- 4) صاحب اللينك اللي دخل: اللينك بيتقفل لصاحب واحد بس ---------- */
  async function claimIfPending() {
    if (!REF.real || !REF.uid) return;
    try {
      const mine = await db.collection("refFriends").doc(REF.uid).get();
      if (mine.exists) {
        REF.claim = Object.assign({ id: REF.uid }, mine.data());
        localStorage.removeItem(LS_REF);
        return;
      }
    } catch (e) {}

    const pending = pendingRef();
    if (!pending) return;
    try {
      const target = await db.collection("refCodes").doc(pending.code).get();
      if (!target.exists) { localStorage.removeItem(LS_REF); return; }
      const data = target.data() || {};
      const inviterUid = String(data.uid || "");
      if (!inviterUid || inviterUid === REF.uid) { localStorage.removeItem(LS_REF); return; }
      if (data.used === true) {
        // اللينك ده اتاخد من حد تاني — بنقفل الرسالة بس ومبنعملش أي حاجة
        localStorage.removeItem(LS_REF);
        toast("لينك الدعوة ده اتستخدم قبل كده. اسأل صاحبك على لينك تاني.");
        return;
      }
      // العملية كلها مع بعض: نقفل اللينك ونسجل صاحب اللينك — والقواعد بترفض لو حد سبقنا
      const batch = db.batch();
      batch.update(db.collection("refCodes").doc(pending.code), { used: true, usedBy: REF.uid, usedAt: serverTs() });
      batch.set(db.collection("refFriends").doc(REF.uid), {
        uid: REF.uid, inviterUid: inviterUid, code: pending.code,
        createdAt: serverTs(), rewarded: false, giftGranted: false
      });
      await batch.commit();
      REF.claim = { id: REF.uid, uid: REF.uid, inviterUid: inviterUid, code: pending.code, rewarded: false, giftGranted: false };
      localStorage.removeItem(LS_REF);
      toast("أهلاً بيك 🎁 عندك هدية ترحيب مستنياك على أول طلب");
    } catch (e) {
      console.warn("Kollo: تسجيل لينك المشاركة", e);
      localStorage.removeItem(LS_REF);
      toast("لينك الدعوة مش متاح دلوقتي (ممكن حد تاني استخدمه). اسأل صاحبك على لينك تاني.");
    }
  }

  /* ---------- 5) اللي دخلوا من لينكي + هداياي ---------- */
  async function loadMine() {
    if (!REF.real || !REF.uid) return;
    try {
      const [fr, gf] = await Promise.all([
        db.collection("refFriends").where("inviterUid", "==", REF.uid).limit(20).get(),
        db.collection("gifts").where("uid", "==", REF.uid).limit(30).get()
      ]);
      REF.friends = fr.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      REF.gifts = gf.docs.map((d) => Object.assign({ id: d.id }, d.data()))
        .sort((a, b) => (b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0) - (a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0));
    } catch (e) {
      console.warn("Kollo: بيانات الإحالة", e);
    }
    if (typeof window.renderCart === "function") { try { window.renderCart(); } catch (e) {} }
    renderCards();
    renderFloat();
  }

  /* ---------- 5.5) كود جايزة القسم (كود لكل صاحب سجل من لينكي) ---------- */
  // صاحب اللينك بياخد كود شغال على قسم معيّن بس (البقالة مثلًا). الكود بيتعمل من
  // متصفحه بقيم مطابقة لإعدادات الأدمن، والقواعد بترفض أي كود مش مطابق، والكود
  // بيتقفل على صاحبه وبعد مرة واحدة، فمفيش طريقة حد يخترع كود أو يزوّره.
  const catName = (id) => {
    const list = typeof CATEGORIES !== "undefined" ? CATEGORIES : [];
    const c = list.find((x) => x.id === id);
    return c ? c.name : String(id || "");
  };
  const prizeCfg = () => (REF.campaign && REF.campaign.prize && REF.campaign.prize.on === true ? REF.campaign.prize : null);

  function prizeFields(cfg) {
    const percent = (cfg.type || "percent") !== "fixed";
    const v = Math.max(0, Number(cfg.value) || 0);
    const cap = Math.max(0, Number(cfg.maxDiscount) || 0);
    const days = Math.max(0, Number(cfg.validDays) || 0);
    const rates = {};
    if (percent && cfg.cat) rates["cat:" + cfg.cat] = v;
    return {
      type: percent ? "percent" : "fixed",
      value: v,
      minOrder: Math.max(0, Number(cfg.minOrder) || 0),
      expires: "",
      expiresAt: days > 0 ? firebase.firestore.Timestamp.fromDate(new Date(Date.now() + days * 864e5)) : null,
      active: true,
      public: false,
      oncePerAccount: true,
      defaultRate: 0,
      rates: rates,
      maxDiscount: cap,
      limitPct: percent ? v : 100,
      limitAmt: percent ? (cap > 0 ? cap : 99999999) : v,
      ownerUid: REF.uid,
      prize: true
    };
  }

  async function ensurePrize() {
    REF.prizes = [];
    const cfg = prizeCfg();
    if (!REF.real || !cfg || !active()) return;
    const claim = REF.claim;
    if (!claim || !claim.code) return;   // أنا مش داخل بكود صاحب
    const code = "PZ" + String(claim.code);
    try {
      const doc = db.collection("coupons").doc(code);
      const d = await doc.get();
      if (!d.exists) {
        await doc.set(Object.assign(prizeFields(cfg), { refCode: String(claim.code), createdAt: serverTs() }));
      }
      const d2 = await doc.get();
      if (d2.exists) REF.prizes.push(Object.assign({ code: code, friendCode: String(claim.code) }, d2.data()));
    } catch (e) {
      console.warn("Kollo: كود الجايزة", e);
    }
  }

  function prizeText(p) {
    const key = Object.keys(p.rates || {}).filter((k) => k.indexOf("cat:") === 0)[0] || "";
    const name = key ? catName(key.slice(4)) : "";
    const v = Number(p.value) || 0;
    const cap = Number(p.maxDiscount) || 0;
    const isFixed = (p.type || "percent") === "fixed";
    const head = isFixed ? `خصم ${money(v)}` : `خصم ${v}%`;
    const tail = !isFixed && cap > 0 ? ` لحد ${money(cap)}` : "";
    return name ? `${head}${tail} على ${name}` : `${head}${tail} على طلبك`;
  }

  function prizeValidText(p) {
    const exp = p.expiresAt && p.expiresAt.toDate ? p.expiresAt.toDate() : null;
    if (!exp) return "الكود شغال من غير تاريخ نهاية";
    return `الكود صالح لحد ${exp.toLocaleDateString("ar-EG", { day: "numeric", month: "long" })}`;
  }

  async function copyText(txt, btn) {
    try { await navigator.clipboard.writeText(txt); }
    catch (e) {
      try { const i = el("input"); i.value = txt; document.body.appendChild(i); i.select(); document.execCommand("copy"); i.remove(); } catch (e2) {}
    }
    if (btn) {
      const old = btn.textContent;
      btn.textContent = "اتنسخ ✓";
      setTimeout(() => { btn.textContent = old; }, 1600);
    }
  }

  function renderPrizeCard() {
    const box = $("prizeCard");
    if (!box) return;
    box.textContent = "";
    if (!REF.real || !REF.prizes.length) return;
    const card = el("div", "ref-card ref-prizes");
    const t = el("strong", "ref-gtitle");
    t.innerHTML = '<span class="ref-emoji sm">' + STAR_SVG + "</span> كود جايزتك";
    card.appendChild(t);
    card.appendChild(el("p", "ref-note", "كود جايزة لأنك دخلت بكود صاحبك، شغال على القسم المكتوب بس ومرة واحدة على حسابك."));
    REF.prizes.forEach((p) => {
      const row = el("div", "prize-row");
      const info = el("div", "prize-info");
      info.appendChild(el("span", "prize-label", prizeText(p)));
      const code = el("b", "ref-code", p.code);
      code.dir = "ltr";
      info.appendChild(code);
      info.appendChild(el("span", "prize-min", prizeValidText(p) + (Number(p.minOrder) > 0 ? ` · لما سلتك توصل ${money(p.minOrder)}` : "")));
      row.appendChild(info);
      const cp = el("button", "ref-code-copy", "نسخ");
      cp.type = "button";
      cp.addEventListener("click", () => copyText(p.code, cp));
      row.appendChild(cp);
      card.appendChild(row);
    });
    box.appendChild(card);
  }

  function seenCodes() {
    try { return JSON.parse(localStorage.getItem(LS_SEEN) || "[]"); } catch (e) { return []; }
  }
  function markSeen(code) {
    const a = seenCodes();
    if (a.indexOf(code) < 0) a.push(code);
    try { localStorage.setItem(LS_SEEN, JSON.stringify(a.slice(-40))); } catch (e) {}
  }

  function showPrizeModal(p) {
    let m = $("prizeModal");
    if (!m) {
      m = el("div", "modal prize-modal");
      m.id = "prizeModal";
      m.hidden = true;
      m.innerHTML = `
        <div class="prize-box" role="dialog" aria-modal="true" aria-label="مبروك">
          <div class="prize-burst">${STAR_SVG}</div>
          <p class="prize-kicker">مبروك كسبت</p>
          <p class="prize-won" id="prizeWon"></p>
          <p class="prize-why">لأنك استخدمت كود خصم من صاحبك</p>
          <div class="prize-code-wrap"><b class="prize-code" id="prizeCode" dir="ltr"></b></div>
          <p class="prize-sub" id="prizeSub"></p>
          <div class="prize-actions">
            <button class="prize-copy" id="prizeCopy" type="button">نسخ الكود</button>
            <button class="prize-ok" id="prizeOk" type="button">تمام</button>
          </div>
        </div>`;
      document.body.appendChild(m);
      m.addEventListener("click", (e) => { if (e.target === m) closePrize(); });
      $("prizeOk").addEventListener("click", closePrize);
    }
    m.hidden = false;
    m._code = p.code;
    document.body.classList.add("no-scroll");
    $("prizeWon").textContent = prizeText(p);
    $("prizeCode").textContent = p.code;
    $("prizeSub").textContent = `${prizeValidText(p)} · اكتبه في صفحة الدفع، وشغال على القسم المكتوب بس`;
    $("prizeCopy").onclick = () => copyText(p.code, $("prizeCopy"));
  }

  function closePrize() {
    const m = $("prizeModal");
    if (m && m._code) markSeen(m._code);
    if (m) m.hidden = true;
    document.body.classList.remove("no-scroll");
    renderPrizeCard();
  }

  function maybeShowPrize() {
    const seen = seenCodes();
    const fresh = (REF.prizes || []).filter((p) => seen.indexOf(p.code) < 0);
    if (fresh.length) showPrizeModal(fresh[0]);
  }

  /* ---------- 5.7) الأصوات ----------
     الملفات في مجلد sounds (box.mp3 لفتح الصندوق، reach.mp3 للوصول للتارجت).
     لو المتصفح منع التشغيل التلقائي أو الملف مش موجود، بنرجع لنغمات مولّدة جوه المتصفح. */
  const SFX_FILES = { box: "sounds/box.mp3", win: "sounds/reach.mp3", ding: "sounds/box.mp3" };
  const SFX_VOL = { box: 0.85, win: 0.9, ding: 0.5 };
  const sfxCache = {};
  let actx = null;
  function sfx(kind) {
    const src = SFX_FILES[kind];
    if (src) {
      try {
        const a = sfxCache[src] || (sfxCache[src] = new Audio(src));
        a.volume = SFX_VOL[kind] || 0.85;
        a.currentTime = 0;
        const pr = a.play();
        if (pr && pr.catch) pr.catch(() => {});
        return;
      } catch (e) {}
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = actx || new AC();
      if (actx.state === "suspended") actx.resume();
      const seq = kind === "box"
        ? [[523.25, 0], [659.25, 0.1], [783.99, 0.2], [1046.5, 0.32]]
        : kind === "win"
          ? [[659.25, 0], [783.99, 0.11], [987.77, 0.22], [1318.5, 0.36]]
          : [[783.99, 0], [987.77, 0.12], [1174.66, 0.24]];
      seq.forEach(([f, t]) => {
        const o = actx.createOscillator();
        const g = actx.createGain();
        o.type = "triangle";
        o.frequency.value = f;
        const at = actx.currentTime + t;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.2, at + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.38);
        o.connect(g);
        g.connect(actx.destination);
        o.start(at);
        o.stop(at + 0.4);
      });
    } catch (e) {}
  }
  // أول لمسة على الصفحة بتفتح الصوت لو المتصفح كان قافله
  document.addEventListener("pointerdown", function () {
    if (actx && actx.state === "suspended") { try { actx.resume(); } catch (e) {} }
  }, { once: true });

  /* ---------- 5.8) نافذة "جالك اللينكين" لما التارجت يتحقق ---------- */
  const LS_UNLOCK = "kollo_unlock_seen";
  const unlockKey = () => `${REF.unlock ? REF.unlock.round : 0}-${REF.unlock ? REF.unlock.target : 0}-${(REF.codes || []).length}`;

  function maybeUnlockPopup() {
    if (!REF.unlock || !REF.unlock.ok || !(REF.codes || []).length) return;
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem(LS_UNLOCK) || "[]"); } catch (e) {}
    if (seen.indexOf(unlockKey()) >= 0) return;
    seen.push(unlockKey());
    try { localStorage.setItem(LS_UNLOCK, JSON.stringify(seen.slice(-10))); } catch (e) {}
    showUnlockModal();
  }

  function showUnlockModal() {
    let m = $("unlockModal");
    if (!m) {
      m = el("div", "modal unlock-modal");
      m.id = "unlockModal";
      m.hidden = true;
      m.innerHTML = `
        <div class="unlock-box" role="dialog" aria-modal="true" aria-label="جالك اللينكين">
          <div class="prize-burst">${GIFT_SVG}</div>
          <p class="prize-kicker">مبروك! جالك اللينكين</p>
          <p class="unlock-sub" id="unlockSub"></p>
          <div class="unlock-codes" id="unlockCodes"></div>
          <p class="prize-sub">ابعتهم لصحابك. أول ما طلب صاحبك يتسلّم، صندوق المفاجأة بيوصلك.</p>
          <div class="prize-actions">
            <button class="prize-copy" id="unlockOk" type="button">تمام</button>
          </div>
        </div>`;
      document.body.appendChild(m);
      m.addEventListener("click", (e) => { if (e.target === m) m.hidden = true; });
      $("unlockOk").addEventListener("click", () => { m.hidden = true; document.body.classList.remove("no-scroll"); });
    }
    m.hidden = false;
    document.body.classList.add("no-scroll");
    const n = (REF.codes || []).length;
    $("unlockSub").textContent = n === 2
      ? "وصلت للتارجت، ودلوقتي عندك لينكين (كل لينك لصاحب واحد بس)."
      : `وصلت للتارجت، ودلوقتي عندك ${n} لينكات (كل لينك لصاحب واحد بس).`;
    const box = $("unlockCodes");
    box.textContent = "";
    (REF.codes || []).forEach((x) => {
      const row = el("div", "unlock-row");
      const code = el("b", "ref-code", x.code);
      code.dir = "ltr";
      row.appendChild(code);
      const cp = el("button", "ref-code-copy", "نسخ");
      cp.type = "button";
      cp.addEventListener("click", () => copyText(linkFor(x.code), cp));
      row.appendChild(cp);
      box.appendChild(row);
    });
    sfx("win");
  }

  /* ---------- 5.9) تذكير العرض اللي قال "لاحقاً" ---------- */
  function giftProduct(g) {
    if (g.productId == null || typeof PRODUCTS === "undefined") return null;
    return PRODUCTS.find((p) => String(p.id) === String(g.productId)) || null;
  }

  function daysLeft(g) {
    const exp = g.expiresAt && g.expiresAt.toMillis ? g.expiresAt.toMillis() : 0;
    if (!exp) return null;
    return Math.ceil((exp - Date.now()) / 864e5);
  }

  function maybeGiftReminder() {
    for (const g of (REF.gifts || [])) {
      if (g.status !== "active" || g.opened !== true || g.later !== true) continue;
      const d = daysLeft(g);
      if (d == null || d < 0) continue;
      // مدة العرض هي الرقم الوحيد: منه بنطلع التنبيه (آخر يومين لو 7 أيام أو أكتر، آخر يوم لو 3-6، آخر يوم لو أقل)
      const N = Number(g.validDays) || 0;
      const derived = N >= 7 ? 2 : N >= 3 ? 1 : 0;
      const remind = g.remindDays != null ? Number(g.remindDays) : derived;
      if (d > remind) continue;
      const key = "kollo_rem_" + g.id + "_" + new Date().toISOString().slice(0, 10);
      try { if (localStorage.getItem(key)) continue; localStorage.setItem(key, "1"); } catch (e) {}
      showReminder(g, d);
      return;
    }
  }

  function showReminder(g, d) {
    let m = $("remindModal");
    if (!m) {
      m = el("div", "modal prize-modal");
      m.id = "remindModal";
      m.hidden = true;
      m.innerHTML = `
        <div class="prize-box" role="dialog" aria-modal="true" aria-label="خلي بالك">
          <div class="prize-burst warn">${WARN_SVG}</div>
          <p class="prize-kicker warn" id="remKicker"></p>
          <div class="gift-prod" id="remProd" hidden><img id="remImg" alt=""></div>
          <p class="prize-won" id="remWon"></p>
          <div class="prize-actions">
            <button class="prize-copy" id="remBuy" type="button">هشتريه</button>
            <button class="prize-ok" id="remOk" type="button">تمام</button>
          </div>
        </div>`;
      document.body.appendChild(m);
      m.addEventListener("click", (e) => { if (e.target === m) m.hidden = true; });
      $("remOk").addEventListener("click", () => { m.hidden = true; document.body.classList.remove("no-scroll"); });
    }
    m.hidden = false;
    document.body.classList.add("no-scroll");
    $("remKicker").textContent = "خلي بالك العرض آخره " + (d <= 0 ? "النهاردة" : d === 1 ? "بكرة" : d === 2 ? "يومين" : `${d} أيام`);
    $("remWon").textContent = giftText(g);
    const prod = giftProduct(g);
    if (prod && prod.image) {
      $("remImg").src = prod.image;
      $("remImg").alt = prod.name || "";
      $("remProd").hidden = false;
    } else {
      $("remProd").hidden = true;
    }
    $("remBuy").onclick = () => { m.hidden = true; document.body.classList.remove("no-scroll"); buyGift(g); };
    sfx("ding");
  }

  function buyGift(g) {
    const prod = giftProduct(g);
    if (prod && typeof window.openProduct === "function") { window.openProduct(prod.id); return; }
    if (typeof window.openDrawer === "function") window.openDrawer();
  }

  async function laterGift(g) {
    closeBox();
    toast("تمام، هنفكرك قبل ما العرض يخلص");
    try { await db.collection("gifts").doc(g.id).update({ later: true }); } catch (e) { console.warn("Kollo: تأجيل الهدية", e); }
    g.later = true;
  }

  /* ---------- 6) حساب الهدية على السلة ---------- */
  // بترجع { amount, discount, freeDelivery, text } أو null لو الهدية مش مناسبة للسلة الحالية
  function benefit(spec, t) {
    const kind = spec.kind || spec.type;
    const v = Number(spec.value) || 0;
    if (kind === "percent") {
      const d = Math.min(Math.round((t.subtotal * v) / 100), t.subtotal);
      return d > 0 ? { amount: d, discount: d, freeDelivery: false, text: `خصم ${v}%` } : null;
    }
    if (kind === "fixed") {
      const d = Math.min(v, t.subtotal);
      return d > 0 ? { amount: d, discount: d, freeDelivery: false, text: `خصم ${money(v)}` } : null;
    }
    if (kind === "freeDelivery") {
      const d = Number(t.delivery) || 0;
      return d > 0 ? { amount: d, discount: 0, freeDelivery: true, text: "توصيل مجاني" } : null;
    }
    if (kind === "freeProduct" || kind === "productPercent") {
      const items = typeof cart !== "undefined" ? cart : [];
      const pid = Number(spec.productId);
      if (items.length !== 1 || Number(items[0].id) !== pid || Number(items[0].qty) !== 1) return null;
      const d = kind === "freeProduct" ? t.subtotal : Math.min(Math.round((t.subtotal * v) / 100), t.subtotal);
      return d > 0 ? { amount: d, discount: d, freeDelivery: false, text: kind === "freeProduct" ? "المنتج مجاناً" : `خصم ${v}% على المنتج` } : null;
    }
    return null;
  }

  // script.js بينادي الدالة دي في آخر getTotals — فالسلة والدفع بيشوفوا نفس الأرقام
  window.REF_ADJUST = function (t) {
    try {
      if (!t || !t.subtotal) return t;
      REF.bonus = null;
      if (!active()) return t;
      // لو العميل حاطط كود خصم: الكود ليه الأولوية (ومينفعش الاتنين مع بعض في نفس الطلب)
      if (typeof appliedCoupon !== "undefined" && appliedCoupon) return t;
      // ملحوظة: هدية الترحيب القديمة (خصم تلقائي على أول طلب) اتشالت.
      // اللي دخل بكود صاحبه بياخد كود خصم على قسم معيّن بدالها (كارت "كود جايزتك").
      const cands = [];
      (REF.gifts || []).forEach((g) => {
        if (g.status !== "active" || g.opened !== true) return;   // لازم يفتح الصندوق الأول
        if (g.expiresAt && g.expiresAt.toMillis && g.expiresAt.toMillis() < Date.now()) return;
        if (g.id === REF.hiddenGift) return;
        const b = benefit(g, t);
        if (b) cands.push(Object.assign({ kind: "gift", giftId: g.id, label: g.label || "هدية" }, b));
      });
      if (!cands.length) return t;
      cands.sort((a, b) => b.amount - a.amount);
      const best = cands[0];
      const out = Object.assign({}, t);
      out.discount = t.discount + best.discount;
      if (best.freeDelivery) { out.delivery = 0; out.free = true; }
      out.total = out.subtotal - out.discount + out.delivery + (Number(out.donation) || 0);
      out.discountLabel = best.label;
      out.giftId = best.giftId;
      out.note = (t.note ? t.note + " · " : "") + best.text + " (من صندوقك)";
      REF.bonus = best;
      return out;
    } catch (e) {
      return t;
    }
  };

  /* ---------- 7) كارت الدعوة + كارت الجوايز في نافذة الحساب ---------- */
  function linkFor(code) {
    return SITE + "?ref=" + encodeURIComponent(code);
  }

  function renderCards() {
    renderInviteCard();
    renderPrizeCard();
    renderGiftsCard();
  }

  function shareRow(code, used) {
    const link = linkFor(code);
    const row = el("div", "ref-link-row" + (used ? " is-used" : ""));
    const inp = el("input", "ref-link");
    inp.type = "text";
    inp.value = used ? "لينك اتستخدم ✓" : link;
    inp.readOnly = true;
    inp.dir = "ltr";
    if (!used) inp.addEventListener("focus", () => inp.select());
    row.appendChild(inp);

    if (used) {
      row.classList.add("used-row");
      row.appendChild(el("span", "ref-used-tag", "اتستخدم"));
      return row;
    }

    const copy = el("button", "ref-btn", "نسخ");
    copy.type = "button";
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(link);
        copy.textContent = "اتنسخ ✓";
        setTimeout(() => { copy.textContent = "نسخ"; }, 1800);
      } catch (e) {
        inp.select();
        try { document.execCommand("copy"); copy.textContent = "اتنسخ ✓"; } catch (e2) {}
      }
    });
    row.appendChild(copy);

    const wa = el("a", "ref-btn ref-wa", "واتساب");
    wa.href = "https://wa.me/?text=" + encodeURIComponent(
      "أنا بطلب من كلو بحسابو 🛍️\nادخل من اللينك ده وخد هدية على أول طلب:\n" + link
    );
    wa.target = "_blank";
    wa.rel = "noopener";
    row.appendChild(wa);
    return row;
  }

  function renderInviteCard() {
    const box = $("refCard");
    if (!box) return;
    box.textContent = "";
    if (!REF.real || !active()) return;
    const c = REF.campaign;
    const codes = REF.codes || [];
    const left = codes.filter((x) => !x.used).length;

    const card = el("div", "ref-card");
    const head = el("div", "ref-head");
    const ic = el("span", "ref-emoji");
    ic.innerHTML = GIFT_SVG;
    head.appendChild(ic);
    const ht = el("div");
    ht.appendChild(el("strong", "", "اعزم صاحبك وخد صندوق مفاجأة"));
    ht.appendChild(el("p", "", c.tagline || "كل لينك بيشتغل لصاحب واحد بس. هو ياخد هدية على أول طلب، وإنت يوصلك صندوق مفاجأة أول ما طلبه يتسلّم."));
    head.appendChild(ht);
    card.appendChild(head);

    // مقفول: العميل لسه ماوصلش للتارجت — بنعرض شريط تقدّم بدل اللينكات
    if (REF.unlock && !REF.unlock.ok) {
      const u = REF.unlock;
      const prog = el("div", "ref-progress");
      const head2 = el("div", "rp-head");
      head2.appendChild(el("span", "rp-title", "خلّي طلباتك تتسلّم عشان تفتح الدعوات"));
      head2.appendChild(el("b", "rp-count", `${u.current} من ${u.target} طلب`));
      prog.appendChild(head2);
      const bar = el("div", "rp-bar");
      const fill = el("div", "rp-fill");
      fill.style.width = u.pct + "%";
      bar.appendChild(fill);
      prog.appendChild(bar);
      prog.appendChild(el("p", "rp-left", u.left === 1 ? "فاضل طلب واحد بس وتفتح لينكات الدعوة" : `فاضل ${u.left} طلبات وتفتح لينكات الدعوة`));
      card.appendChild(prog);
      card.appendChild(el("p", "ref-note", "العدّاد بيزيد لما الطلب يتعلّم \"اتسلّم\" في النظام، مش بمجرد الطلب."));
      box.appendChild(card);
      return;
    }

    if (!codes.length) {
      card.appendChild(el("p", "ref-note", "بنجهّز لينكاتك... استنى ثانية وافتح النافذة تاني."));
      box.appendChild(card);
      return;
    }

    codes.forEach((x) => {
      card.appendChild(shareRow(x.code, x.used));
      if (!x.used) {
        const codeLine = el("div", "ref-code-line");
        codeLine.appendChild(el("span", "", "أو صاحبك يكتب الكود عند التسجيل:"));
        const cb = el("b", "ref-code", x.code);
        cb.dir = "ltr";
        codeLine.appendChild(cb);
        const cc = el("button", "ref-code-copy", "نسخ");
        cc.type = "button";
        cc.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(x.code);
            cc.textContent = "اتنسخ ✓";
            setTimeout(() => { cc.textContent = "نسخ"; }, 1600);
          } catch (e) {}
        });
        codeLine.appendChild(cc);
        card.appendChild(codeLine);
      }
    });

    const meta = el("div", "ref-meta");
    meta.appendChild(el("span", "ref-left", left > 0 ? `فاضل لك ${left} من ${codes.length} دعوات` : "استخدمت كل لينكاتك"));
    if (c.endsAt && c.endsAt.toDate) meta.appendChild(el("span", "ref-end", `الحملة لحد ${dateTxt(c.endsAt)}`));
    card.appendChild(meta);

    if (REF.friends.length) {
      const list = el("div", "ref-friends");
      REF.friends.forEach((f) => {
        const row = el("div", "ref-friend");
        const dot = el("span", "rf-dot" + (f.giftGranted ? " done" : f.rewarded ? " wait" : ""));
        dot.textContent = f.giftGranted ? "✓" : "•";
        row.appendChild(dot);
        row.appendChild(el("span", "", f.giftGranted
          ? "صاحبك استلم طلبه — الصندوق وصل حسابك"
          : f.rewarded
          ? "صاحبك عمل أول طلب — الصندوق بيتفتح لما الطلب يتسلّم"
          : "صاحبك سجّل لسه — الصندوق بيتفتح بعد أول طلب"));
        list.appendChild(row);
      });
      card.appendChild(list);
    }

    card.appendChild(el("p", "ref-note", "اللينك بيتقفل أول ما صاحب واحد يسجل بيه. الهدية بتوصل لصاحبك على أول طلب، وصندوقك بيتفتح لما طلبه يتسلّم فعلاً."));
    box.appendChild(card);
  }

  function giftText(g) {
    if (g.kind === "freeDelivery") return "توصيل مجاني على طلبك الجاي";
    if (g.kind === "percent") return `خصم ${Number(g.value) || 0}% على طلبك الجاي`;
    if (g.kind === "fixed") return `خصم ${money(g.value)} على طلبك الجاي`;
    if (g.kind === "freeProduct") return `«${g.productName || "منتج"}» مجاناً لو طلبته لوحده`;
    if (g.kind === "productPercent") return `خصم ${Number(g.value) || 0}% على «${g.productName || "منتج"}» لو طلبته لوحده`;
    return "هدية";
  }

  function renderGiftsCard() {
    const box = $("giftsCard");
    if (!box) return;
    box.textContent = "";
    if (!REF.real || !REF.gifts.length) return;
    const card = el("div", "ref-card ref-gifts");
    const gt = el("strong", "ref-gtitle");
    gt.innerHTML = '<span class="ref-emoji sm">' + GIFT_SVG + "</span> جوايزك";
    card.appendChild(gt);
    REF.gifts.forEach((g) => {
      const row = el("div", "gift-row" + (g.status === "used" ? " is-used" : ""));
      row.appendChild(el("span", "gift-label", giftText(g)));
      if (g.status === "used") {
        row.appendChild(el("span", "gift-tag", "اتستخدمت"));
      } else if (g.opened !== true) {
        const open = el("button", "gift-open", "افتح الصندوق");
        open.type = "button";
        open.addEventListener("click", () => openBox(g));
        row.appendChild(open);
      } else {
        const st = el("span", "gift-tag ok", "جاهزة");
        row.appendChild(st);
        const use = el("button", "gift-use", "ضيفها للسلة");
        use.type = "button";
        use.addEventListener("click", () => {
          REF.hiddenGift = "";
          try { localStorage.removeItem(LS_HIDE); } catch (e) {}
          closeAccount();
          if (typeof window.openDrawer === "function") window.openDrawer();
          if (typeof window.renderCart === "function") window.renderCart();
        });
        row.appendChild(use);
      }
      card.appendChild(row);
    });
    box.appendChild(card);
  }

  function closeAccount() {
    const m = $("accountModal");
    if (m) { m.hidden = true; document.body.classList.remove("no-scroll"); }
  }

  /* ---------- 8) صندوق المفاجأة ---------- */
  function openBox(g) {
    let m = $("giftModal");
    if (!m) {
      m = el("div", "modal gift-modal");
      m.id = "giftModal";
      m.hidden = true;
      m.innerHTML = `
        <div class="gift-box" role="dialog" aria-modal="true" aria-label="صندوق المفاجأة">
          <button class="gift-x" id="giftX" aria-label="إغلاق">✕</button>
          <div class="gift-stage" id="giftStage">
            <div class="gift-cube" id="giftCube"><span>${GIFT_SVG}</span></div>
            <p class="gift-kicker">صندوق مفاجأة من كلو</p>
            <p class="gift-hint">دوس على الصندوق يفتح</p>
          </div>
          <div class="gift-reveal" id="giftReveal" hidden>
            <div class="gift-burst">${STAR_SVG}</div>
            <div class="gift-prod" id="giftProd" hidden><img id="giftImg" alt=""></div>
            <p class="gift-won" id="giftWon"></p>
            <p class="gift-sub" id="giftSub">الهدية بتتطبق لوحدها على طلبك الجاي</p>
            <div class="gift-actions">
              <button class="gift-buy" id="giftBuy" type="button">هشتريه</button>
              <button class="gift-ok" id="giftOk" type="button">لاحقاً</button>
            </div>
          </div>
        </div>`;
      document.body.appendChild(m);
      m.addEventListener("click", (e) => { if (e.target === m) closeBox(); });
      $("giftX").addEventListener("click", closeBox);
    }
    m.hidden = false;
    document.body.classList.add("no-scroll");
    $("giftReveal").hidden = true;
    $("giftStage").hidden = false;
    $("giftWon").textContent = giftText(g);
    const gp = giftProduct(g);
    if (gp && gp.image) {
      $("giftImg").src = gp.image;
      $("giftImg").alt = gp.name || "";
      $("giftProd").hidden = false;
    } else {
      $("giftProd").hidden = true;
    }
    const dl = daysLeft(g);
    $("giftSub").textContent = (dl == null ? "الهدية بتتطبق لوحدها على طلبك الجاي"
      : dl <= 0 ? "الهدية بتتطبق لوحدها على طلبك الجاي · آخر يوم النهاردة"
      : `الهدية بتتطبق لوحدها على طلبك الجاي · فاضل ${dl === 1 ? "يوم" : dl === 2 ? "يومين" : dl + " أيام"}`);
    $("giftBuy").onclick = () => buyGift(g);
    $("giftOk").onclick = () => laterGift(g);
    const cube = $("giftCube");
    cube.classList.remove("open");
    cube.onclick = async () => {
      if (cube.classList.contains("open")) return;
      cube.classList.add("open");
      sfx("box");
      setTimeout(() => {
        $("giftStage").hidden = true;
        $("giftReveal").hidden = false;
      }, 620);
      g.opened = true;
      try {
        await db.collection("gifts").doc(g.id).update({ opened: true });
      } catch (e) {
        console.warn("Kollo: تعليم الصندوق مفتوح", e);
      }
      renderGiftsCard();
      renderFloat();
    };
  }
  function closeBox() {
    const m = $("giftModal");
    if (m) m.hidden = true;
    document.body.classList.remove("no-scroll");
    if (typeof window.renderCart === "function") window.renderCart();
    renderGiftsCard();
    renderFloat();
  }

  /* ---------- 9) زرار الصندوق العائم ---------- */
  function renderFloat() {
    let btn = $("giftFloat");
    const unopened = (REF.gifts || []).filter((g) => g.status === "active" && g.opened !== true);
    if (!REF.real || !unopened.length) { if (btn) btn.remove(); return; }
    if (!btn) {
      btn = el("button", "gift-float");
      btn.id = "giftFloat";
      btn.type = "button";
      btn.innerHTML = `<span class="gf-ico">${GIFT_SVG}</span><b>${unopened.length}</b>`;
      btn.title = "عندك صندوق مفاجأة";
      btn.addEventListener("click", () => openBox(unopened[0]));
      document.body.appendChild(btn);
    }
  }

  /* ---------- 9.5) كود الدعوة في فورم التسجيل ---------- */
  // لو صاحبك بعتلك الكود بس (مش اللينك)، بتكتبه هنا وقت إنشاء الحساب.
  function wireSignupCode() {
    const form = $("accForm");
    if (!form || $("refCodeInput")) return;
    const wrap = el("label", "ref-code-wrap");
    wrap.id = "refCodeWrap";
    wrap.hidden = true;
    wrap.appendChild(el("span", "", "كود دعوة صاحبك (اختياري)"));
    const inp = el("input", "ref-code-input");
    inp.type = "text";
    inp.id = "refCodeInput";
    inp.dir = "ltr";
    inp.maxLength = 6;
    inp.autocomplete = "off";
    inp.placeholder = "مثلاً AMR7K2";
    wrap.appendChild(inp);
    const btn = form.querySelector('button[type="submit"]');
    form.insertBefore(wrap, btn || null);

    const signup = $("accModeSignUp");
    const login = $("accModeLogin");
    const sync = () => { wrap.hidden = !(signup && signup.checked); };
    if (signup) signup.addEventListener("change", sync);
    if (login) login.addEventListener("change", sync);

    // قبل ما الحساب يتعمل: بنحفظ الكود، وأول ما الحساب يشتغل بنسجّله (نفس طريق لينك المشاركة)
    form.addEventListener("submit", () => {
      const code = String(inp.value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (/^[A-Z0-9]{6}$/.test(code)) {
        try { localStorage.setItem(LS_REF, JSON.stringify({ code: code, at: Date.now() })); } catch (e) {}
      }
    }, true);
    sync();
  }

  /* ---------- 10) التشغيل ---------- */
  async function boot() {
    await loadCampaign();
    const u = window.KOLLO && KOLLO.user ? KOLLO.user : null;
    REF.uid = u ? u.uid : "";
    REF.real = !!u && !u.isAnonymous;
    if (REF.real) {
      await loadMineCounters();
      await ensureRefs();
      await claimIfPending();
      await loadMine();
      await ensurePrize();
    }
    REF.ready = true;
    renderCards();
    setTimeout(() => { maybeUnlockPopup(); }, 600);
    setTimeout(() => { maybeShowPrize(); }, 900);
    setTimeout(() => { maybeGiftReminder(); }, 1400);
    if (typeof window.renderCart === "function") { try { window.renderCart(); } catch (e) {} }
  }

  window.addEventListener("kollo-auth", () => { wireSignupCode(); boot(); });
  document.addEventListener("DOMContentLoaded", () => {
    wireSignupCode();
    if (window.KOLLO && KOLLO.user) boot();
    else setTimeout(() => { if (window.KOLLO && KOLLO.user) boot(); }, 1200);
  });
})();
