/* تنبيه مؤقت: الطلبات اللي بتوصل في ميعاد معيّن بنأكدها بعد كذا.
   بيظهر لوحده في الفترة المكتوبة تحت بس، وبيختفي لوحده بعدها.
   مفيش أي إعداد في اللوحة ومفيش أي داتا — التاريخ مكتوب في الملف ده.
   لو حصل أي خطأ في حساب الوقت، مفيش حاجة بتظهر خالص (أحسن من تنبيه غلط). */
(function () {
  "use strict";

  // 10 ديسمبر 2026، من 1:45 لـ3:30 بتوقيت القاهرة
  var DAY = { y: 2026, m: 12, d: 10 };
  var FROM_MIN = 13 * 60 + 45;   // 13:45
  var TO_MIN = 15 * 60 + 30;     // 15:30
  var TEXT = "الطلبات اللي بتوصل من ١:٤٥ لـ٣:٣٠ بنأكدها بعد ٣:٣٠";
  var ID = "kolloNoticeWindow";

  function cairoParts(date) {
    try {
      var fmt = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Cairo",
        year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", hour12: false
      });
      var out = {};
      fmt.formatToParts(date).forEach(function (part) { out[part.type] = part.value; });
      var h = parseInt(out.hour, 10);
      var mi = parseInt(out.minute, 10);
      if (h === 24) h = 0;
      var y = parseInt(out.year, 10), mo = parseInt(out.month, 10), d = parseInt(out.day, 10);
      if (!isFinite(y) || !isFinite(mo) || !isFinite(d) || !isFinite(h) || !isFinite(mi)) return null;
      return { y: y, m: mo, d: d, min: h * 60 + mi };
    } catch (e) { return null; }
  }

  function inWindow(date) {
    var p = cairoParts(date);
    if (!p) return false;
    if (p.y !== DAY.y || p.m !== DAY.m || p.d !== DAY.d) return false;
    return p.min >= FROM_MIN && p.min <= TO_MIN;
  }

  function remove() {
    try { var el = document.getElementById(ID); if (el && el.parentNode) el.parentNode.removeChild(el); } catch (e) {}
  }

  function show() {
    try {
      if (document.getElementById(ID)) return;
      var bar = document.createElement("div");
      bar.id = ID;
      bar.setAttribute("role", "status");
      bar.dir = "rtl";
      bar.textContent = TEXT;
      bar.style.cssText = "margin:0;padding:8px 14px;background:#26352F;color:#F7F5F0;" +
        "font:600 13.5px/1.6 Cairo,system-ui,sans-serif;text-align:center;" +
        "border-top:1px solid rgba(247,245,240,.16)";
      // بيتحط جوه الهيدر نفسه، تحت اللوجو، عشان يبان من غير ما يغطي أي حاجة
      var head = document.getElementById("siteHeader");
      if (head) { head.appendChild(bar); return; }
      var main = document.getElementById("top");
      if (main) main.insertBefore(bar, main.firstChild);
    } catch (e) {}
  }

  function tick() {
    try {
      if (inWindow(new Date())) show();
      else remove();
    } catch (e) {}
  }

  // للاختبار: تقدر تسأل الملف عن أي وقت من غير ما تستنى بكرة
  window.KOLLO_NOTICE = { inWindow: inWindow, show: show, remove: remove, tick: tick };

  try {
    if (inWindow(new Date())) {
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show);
      else show();
    }
    // بتشيل نفسها لو الصفحة فضلت مفتوحة بعد 3:30
    setInterval(tick, 60000);
  } catch (e) {}
})();
