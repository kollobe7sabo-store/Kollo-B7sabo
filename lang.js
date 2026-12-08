// ============================================================
//  سويتش اللغة AR | EN — كلو بحسابو
//  بيضيف سويتش فوق جنب زرار البحث، والموقع بيقلب إنجليزي على طول من غير ريلود.
//  الاختيار بيتخزن في localStorage (kollo_lang). العربي هو الأصل:
//  أي نص مش في القاموس بيفضل عربي زي ما هو (أسماء المنتجات والأطباق والطباخين).
//  مفيش حاجة هنا محتاجة تتعدل — لو عايز تضيف ترجمة لجملة، ضيفها في DICT تحت.
// ============================================================

(function () {
  "use strict";

  const LS_KEY = "kollo_lang";
  let lang = "ar";
  try { lang = localStorage.getItem(LS_KEY) === "en" ? "en" : "ar"; } catch (e) {}

  /* ---------- قاموس الواجهة: النص العربي بالظبط -> الإنجليزي ---------- */
  const DICT = {
    "دعم الطلبة": "Student support",
    "أضف 15 ج للدعم": "Add 15 EGP support",
    "الدعم متضاف — اضغط عشان تشيله": "Support added — tap to remove",
    "محتاج مساعدة؟": "Need help?",
    "كلّمنا على واتساب": "Chat with us on WhatsApp",
    "لو محتاج مساعدة في الطلب:": "Need help with your order?",
    // الهيدر والقائمة
    "بحث": "Search",
    "ابحث عن منتج...": "Search for a product...",
    "إغلاق البحث": "Close search",
    "القائمة": "Menu",
    "فتح السلة": "Open cart",
    "العروض": "Offers",
    "المقترحات": "For you",
    "المحفوظات": "Saved",
    "الحساب": "Account",
    "السلة": "Cart",
    "إغلاق": "Close",
    "إنستجرام": "Instagram",
    "نعم": "Yes",
    "لا": "No",
    // نافذة تعديل الطلب
    "تعديل الطلب": "Edit order",
    "تعديل الطلب (أدمن)": "Edit order (admin)",
    "الأصناف": "Items",
    "حذف": "Remove",
    "زيادة": "Increase",
    "تقليل": "Decrease",
    "دوّر على منتج تضيفه...": "Search for a product to add...",
    "بحث عن منتج": "Search for a product",
    "مفيش منتج بالاسم ده.": "No product with that name.",
    "مفيش أصناف. ضيف منتج من تحت.": "No items. Add a product below.",
    "منتج": "Product",
    "بيانات التوصيل": "Delivery details",
    "المنطقة": "Area",
    "اختار المنطقة": "Choose area",
    "ميعاد التوصيل": "Delivery time",
    "زي ما هو": "unchanged",
    "الموبايل": "Mobile",
    "ملاحظات (اختياري)": "Notes (optional)",
    "حفظ التعديل": "Save changes",
    "إلغاء": "Cancel",
    "بنحفظ...": "Saving...",
    "المجموع": "Subtotal",
    "الخصم": "Discount",
    "الإجمالي": "Total",
    "مجاني": "Free",
    "توصيل مجاني": "Free delivery",
    "اليوم": "Today",
    "بكرة": "Tomorrow",
    "الطلب لازم يبقى فيه صنف واحد على الأقل.": "The order needs at least one item.",
    "رقم الموبايل لازم يبقى 11 رقم ويبدأ بـ 01.": "The mobile number must be 11 digits and start with 01.",
    "اختار المنطقة.": "Choose the area.",
    "مقدرناش نحفظ التعديل. جرّب تاني، ولو كملت كلّمنا.": "We couldn't save the changes. Try again, and message us if it keeps happening.",
    "فيسبوك": "Facebook",
    "تيك توك": "TikTok",
    "تمت الإضافة للسلة": "Added to cart",
    "إغلاق التنبيه": "Dismiss",
    // الهيرو والرئيسية
    "كلو بحسابو - وقتك غالي... سيب علينا مشاويرك": "Kollo B7sabo — your time matters... errands on us",
    "ستور أونلاين — أسيوط": "Online store — Assiut",
    "توصيل لحد البيت": "Home delivery",
    "وقتك غالي…": "Your time is precious…",
    "سيب علينا مشاويرك": "leave the errands to us",
    "هدفنا ندعم الطلبة المغتربة وأهل أسيوط من التجار الاستغلاليين ونقدم خدمة عادلة، بس كل ده مش هيتم غير بدعمكم لينا وبحبكم.": "Our goal is to support students away from home and the people of Assiut against overpricing, with fair service — but none of it happens without your support and love.",
    "تسوق دلوقتي": "Shop now",
    "شوف العروض": "See offers",
    "يومياً 10 صباحاً — 12 بالليل": "Daily 10 AM — 12 midnight",
    "أسيوط، مصر": "Assiut, Egypt",
    "أسيوط": "Assiut",
    "اطلب من الموقع في دقيقة": "Order online in a minute",
    "كلو بحسابو ✦ وقتك غالي ✦ سيب علينا مشاويرك ✦ توصيل لحد البيت في أسيوط ✦ كاش عند الاستلام ✦": "Kollo B7sabo ✦ your time matters ✦ errands on us ✦ home delivery in Assiut ✦ cash on delivery ✦",
    "تسوق بالبراند": "Shop by brand",
    "توصيل للبيت في": "Home delivery in",
    "كل يوم تطلب فيه التوصيل بيرخص لحد ما يبقى مجاني": "Every day you order, delivery gets cheaper until it's free",
    "اعرف أكتر": "Learn more",
    "كاش عند الاستلام": "Cash on delivery",
    "محافظ + InstaPay": "Wallets + InstaPay",
    "التصنيفات": "Categories",
    "الأكثر مبيعاً": "Best sellers",
    "اقتراحاتنا": "For you",
    "حاجات حلوة": "Sweet treats",
    "→ الرئيسية": "Home",
    "→ كل الطباخين": "All cooks",
    "اسحب لتحت": "Pull down",
    "اسحب لتحت لعرض المنتجات": "Pull down to see the products",
    "أفضل العروض": "Best offers",
    "وقتك غالي... سيب علينا مشاويرك.": "Your time matters... leave the errands to us.",
    "تسوق": "Shop",
    "سياسة الاسترجاع والاستبدال": "Return & exchange policy",
    "سياسة الاسترجاع": "Return policy",
    "سياسة الخصوصية": "Privacy Policy",
    "تواصل": "Contact",
    "ساعات العمل:": "Working hours:",
    "للطلب والاستفسار:": "Orders & inquiries:",
    "واتساب": "WhatsApp",
    "كلو بحسابو © 2026": "Kollo B7sabo © 2026",
    "روابط سريعة": "Quick links",
    "توصيل": "Delivery",
    // التصنيفات
    "الكل": "All",
    "كشاكيل": "Notebooks",
    "مذكرات": "Planners",
    "عطور": "Perfumes",
    "شنط": "Bags",
    "ملابس": "Clothes",
    "عناية وجمال": "Care & beauty",
    "المنظفات": "Cleaning",
    "كله بالفتفوتة": "Bits & pieces",
    "منتجات البقالة": "Groceries",
    "أطعمة جاهزة": "Ready food",
    "الأطعمة الجاهزة": "Ready food",
    "نسائي": "Women",
    "أطفالي": "Kids",
    "رجالي": "Men",
    // كروت المنتجات والنافذة
    "أضف للسلة": "Add to cart",
    "اختار المقاس": "Choose size",
    "غير متوفر حالياً": "Out of stock",
    "متوفر": "In stock",
    "احفظ لبعدين": "Save for later",
    "شيل من المحفوظات": "Remove from saved",
    "محفوظ": "Saved",
    "المقاس": "Size",
    "اختار المقاس الأول": "Pick a size first",
    "الحجم": "Size",
    "اختار الحجم": "Choose size",
    "تغيير الحجم": "Change size",
    "تغيير المقاس": "Change size",
    "اختار الحجم الأول": "Pick a size first",
    "الحجم:": "Size:",
    "المقاس:": "Size:",
    "النكهة:": "Flavour:",
    "الحجم ده مش متوفر دلوقتي، اختار حجم تاني": "This size is out of stock, choose another",
    "الصورة السابقة": "Previous image",
    "الصورة التالية": "Next image",
    "باقي قطع قليلة": "Low stock",
    "خصم": "Sale",
    "المنتجات هتتضاف قريباً.": "Products coming soon.",
    "مفيش منتجات مطابقة للبحث.": "No products match your search.",
    "منتجات عليها خصم دلوقتي — الأسعار محدّثة": "Products on sale now — prices updated",
    "العروض خلصت، تابعنا للعروض الجاية.": "Offers ended — stay tuned for new ones.",
    "مفيش عروض شغالة دلوقتي.": "No active offers right now.",
    "المنتجات اللي حفظتها لبعدين": "Products you saved for later",
    "لسه ما حفظتش حاجة. دوس على القلب في أي منتج.": "Nothing saved yet. Tap the heart on any product.",
    "اخترناها لك": "Picked for you",
    "شوف الطباخين": "Meet the cooks",
    "صورة هنا": "Photo here",
    // السلة والدفع
    "سلة المشتريات": "Your cart",
    "السلة فاضية. ضيف منتجات من الصفحة.": "Your cart is empty. Add products from the page.",
    "عندك كود خصم؟": "Have a discount code?",
    "كود الخصم": "Discount code",
    "تطبيق": "Apply",
    "إلغاء": "Cancel",
    "المجموع": "Subtotal",
    "الخصم (": "Discount (",
    "التوصيل": "Delivery",
    "الإجمالي": "Total",
    "مجاني": "Free",
    "بيانات التوصيل": "Delivery details",
    "تعديل المكان": "Edit location",
    "الاسم": "Name",
    "سياسة الشحن": "Shipping policy",
    "الدفع عند الاستلام": "Cash on delivery",
    "رقم الواتساب": "WhatsApp number",
    "رقم الواتساب (01xxxxxxxxx)": "WhatsApp number (01xxxxxxxxx)",
    "رقم الواتساب (اختياري)": "WhatsApp number (optional)",
    "رقم الواتساب — اختياري (01xxxxxxxxx)": "WhatsApp number — optional (01xxxxxxxxx)",
    "رقم واتساب مش صحيح": "Invalid WhatsApp number",
    "اكتب اسمك": "Enter your name",
    "رقم التليفون": "Phone number",
    "رقم واتساب للتواصل": "WhatsApp number",
    "المنطقة": "Area",
    "اختار المنطقة": "Choose your area",
    "موعد التوصيل": "Delivery time",
    "اختار ميعاد التوصيل": "Choose a delivery slot",
    "اختار ميعاد من المواعيد دي وتوصيلك يبقى مجاني. لو مستعجل اختار \"توصيل سريع\".": "Pick one of these slots for free delivery. In a hurry? Choose \"express delivery\".",
    "العنوان بالتفصيل": "Full address",
    "الشارع، رقم العمارة، علامة مميزة...": "Street, building no., landmark...",
    "اكتب العنوان بالتفصيل": "Enter your full address",
    "ملاحظات (اختياري)": "Notes (optional)",
    "طريقة الدفع": "Payment method",
    "محفظة إلكترونية": "Mobile wallet",
    "رجوع": "Back",
    "متابعة": "Continue",
    "تأكيد الطلب": "Place order",
    "طلبك بيتسجل عندنا مباشرة بمجرد التأكيد، من غير واتساب ولا أي خطوة زيادة.": "Your order is registered directly once you confirm — no WhatsApp, no extra steps.",
    "بتأكيد الطلب أنت موافق على": "By placing the order you agree to the",
    "و": "and",
    ". بنستخدم بياناتك لتوصيل طلبك والتواصل معاك بخصوصه بس.": ". We only use your data to deliver your order and contact you about it.",
    "تقليل": "Decrease",
    "زيادة": "Increase",
    "اليوم": "Today",
    "بكرة": "Tomorrow",
    "صباحاً": "AM",
    "مساءً": "PM",
    "توصيل سريع": "Express delivery",
    "توصيل سريع (رسوم التوصيل العادية)": "Express delivery (normal delivery fee)",
    "رقم التليفون مش صحيح": "Invalid phone number",
    "رقم واتساب مش صحيح": "Invalid WhatsApp number",
    "اكتب كود الخصم الأول": "Enter the discount code first",
    "الكود ده مش صحيح": "This code is invalid",
    "الكود ده انتهت صلاحيته": "This code has expired",
    "بنتأكد من الكود...": "Checking the code...",
    "الكود ده استخدمته قبل كده على حسابك": "You've already used this code on this account",
    "اتنسخ، ضيف منتجات وهتلاقيه في السلة": "Copied — add products and you'll find it in the cart",
    "توصيل مجاني لأنك اخترت ميعاد من مواعيد التوصيل المجاني": "Free delivery because you picked a free-delivery slot",
    "التوصيل مجاني بسبب سلسلة طلباتك": "Free delivery thanks to your order streak",
    "توصيلك مجاني.": "Your delivery is free.",
    "لازم تطلب كل يوم عشان السلسلة تكمل.": "Order every day to keep the streak going.",
    "السلسلة اتقطعت فبدأت من الأول. ابدأ من جديد النهاردة!": "Your streak broke, so it restarted. Start again today!",
    "ضيف حاجة حلوة مع طلبك بنقرة واحدة.": "Add something nice to your order with one tap.",
    "مش عايز تجيب حاجة من الفتافيت؟": "Want to grab something from Fatafeet?",
    "كمّل الطلب": "Continue checkout",
    "لأ شكراً، كمّل الطلب": "No thanks, continue",
    // الحساب
    "حسابي": "My account",
    "سجّل دخولك عشان طلباتك تتسجل باسمك وتتابع حالتها من هنا.": "Sign in so your orders are saved under your name and you can track them here.",
    "عندي حساب": "I have an account",
    "حساب جديد": "New account",
    "الإيميل": "Email",
    "الباسورد": "Password",
    "نسيت كلمة المرور؟": "Forgot password?",
    "وعلى استخدام بياناتي لتسجيل حسابي وطلباتي.": "and to using my data to register my account and orders.",
    "تسجيل الدخول": "Sign in",
    "الدخول بحساب جوجل": "Sign in with Google",
    "بالدخول أنت موافق على": "By signing in you agree to the",
    "أهلاً": "Hi",
    "طلباتي": "My orders",
    "لوحة الطلبات (أدمن)": "Orders dashboard (admin)",
    "تسجيل خروج": "Sign out",
    "رقم حسابك:": "Your account no.:",
    // نافذة نجاح الطلب
    "طلبك اتسجل!": "Order placed!",
    "رقم الطلب:": "Order no.:",
    "هنتواصل معاك على رقم واتساب المسجل لتأكيد الطلب وترتيب التوصيل.": "We'll contact you on your WhatsApp number to confirm the order and arrange delivery.",
    "المطلوب تحويله:": "Amount to transfer:",
    "على رقم المحفظة:": "To wallet number:",
    "نسخ الرقم": "Copy number",
    "افتح تحويل فودافون كاش": "Open Vodafone Cash transfer",
    "الزرار بيفتح شاشة الاتصال بكود التحويل جاهز بالمبلغ — بيشتغل لو خطك فودافون. لو محفظة تانية، انسخ الرقم وحوّل عادي.": "The button opens the dialer with the transfer code and amount ready — works on Vodafone lines. For other wallets, copy the number and transfer normally.",
    "على عنوان InstaPay:": "To InstaPay address:",
    "نسخ العنوان": "Copy address",
    "افتح InstaPay والدفع جاهز": "Open InstaPay — payment ready",
    "ابعت المبلغ وهنتواصل معاك للتأكيد.": "Send the amount and we'll contact you to confirm.",
    "(هبعت صورة التحويل)": "(I'll send the transfer receipt)",
    "تمام": "Done",
    // صفحة قريباً
    "الافتتاح قريباً · أسيوط": "Opening soon · Assiut",
    "قريباً…": "Soon…",
    "وقتك غالي، سيب علينا مشاويرك. بنجهز الستور للافتتاح.": "Your time matters — errands on us. We're getting the store ready for opening.",
    "قرأت وموافق على": "I've read and agree to the",
    "وعلى إني أستلم رسالة بموعد الافتتاح وكود التوصيل المجاني.": "and to receiving a message with the opening date and the free delivery code.",
    "سجّل واستلم كود التوصيل المجاني": "Sign up & get the free delivery code",
    "أو سجّل بحساب جوجل": "or sign up with Google",
    "عندي حساب بالفعل": "I already have an account",
    "تواصل معانا على واتساب": "Contact us on WhatsApp",
    "عندك مفتاح؟": "Got a key?",
    "افتح": "Open",
    "لو انت براند،": "If you're a brand,",
    "شارك معانا": "partner with us",
    "ده كود التوصيل المجاني بتاعك لأول طلب بعد الافتتاح:": "Your free delivery code for your first order after opening:",
    "اضغط على الكود عشان تنسخه. الكود بيصفّر التوصيل في أول طلب بعد الافتتاح، مرة واحدة لكل حساب، ومش بيخصم من أسعار المنتجات. هنفتح الستور قريب جداً ونبلغك.": "Tap the code to copy it. The code waives the delivery fee on your first order after opening, once per account, and it does not discount any product price. We're opening very soon and we'll let you know.",
    "مش أنا، خروج": "Not me — log out",
    "اسمك": "Your name",
    "باسورد (6 حروف على الأقل)": "Password (6+ characters)",
    "اكتب المفتاح": "Enter the key",
    "انسخ الكود": "Copy the code",
    // الطباخين والتقييمات
    "لسه مفيش مبيعات لملاذ. أول ما تبدأ، أشهر منتجاتها هتظهر هنا.": "No Malaz sales yet. Once they start, their top products will show here.",
    "التالي": "Next",
    "السابق": "Previous",
    "استنى دقيقة قبل ما تبعت رأي تاني.": "Wait a minute before sending another review.",
    "وصلت الحد اليومي للآراء من الجهاز ده.": "Daily review limit reached on this device.",
    "التقييم متاح للي طلبوا من أكل الطباخ ده واستلموا طلبهم.": "Reviews are for customers who ordered from this cook and received their order.",
    "انت كتبت رأيك في الطباخ ده قبل كده.": "You've already reviewed this cook.",
    "الرأي مش مقبول (ممكن يكون فيه لينك أو بيانات غلط).": "Review rejected (it may contain a link or invalid data).",
    "حصلت مشكلة، جرب تاني.": "Something went wrong, try again.",
    "لسه مفيش تقييمات": "No reviews yet",
    "تقييمك": "Your rating",
    "اسمك (اختياري)": "Your name (optional)",
    "اكتب رأيك في الأكل...": "Write your review...",
    "زائر": "Guest",
    "الآراء هتشتغل أول ما الاتصال يرجع.": "Reviews will work once the connection is back.",
    "كن أول من يكتب رأيه.": "Be the first to write a review.",
    "اختار عدد النجوم من 1 لـ 5.": "Pick 1 to 5 stars.",
    "ممنوع اللينكات في الآراء.": "Links aren't allowed in reviews.",
    "انشر رأيك": "Post your review",
    "بنحمّل الآراء...": "Loading reviews...",
    "مقدرناش نحمّل الآراء دلوقتي.": "Couldn't load reviews right now.",
    // تقييم المنتجات (extras)
    "لسه مفيش تقييمات للمنتج ده": "No reviews for this product yet",
    "تقييمك:": "Your rating:",
    "قيّم المنتج:": "Rate it:",
    "بنراجع إمكانية التقييم...": "Checking if you can rate...",
    "التقييم متاح للي اشتروا المنتج ده، وبيظهر بعد استلام الطلب.": "Rating is for buyers of this product and unlocks after delivery.",
    "التقييم متاح بعد ما تستلم المنتج ده في طلب.": "Rating unlocks after you receive this product in an order.",
    "شكراً على تقييمك ✓": "Thanks for rating ✓",
    "معرفناش نسجّل التقييم دلوقتي، جرب تاني.": "Couldn't save your rating, try again.",
    "معرفناش نسجّل التقييم، جرب تاني.": "Couldn't save your rating, try again.",
    "تحب تقيّم المنتج ده؟": "Want to rate this product?",
    "مش دلوقتي": "Not now"
  };

  /* ---------- نصوص فيها أرقام أو أسماء متغيرة ---------- */
  const RX = [
    [/^(\d+) منتج$/, "$1 products"],
    [/^باقي (\d+) بس$/, "Only $1 left"],
    [/^خصم (\d+)%$/, "$1% off"],
    [/^خصم ([\d.,]+) ج$/, "EGP $1 off"],
    [/^([\d.,]+) ج$/, "EGP $1"],
    [/^صورة (\d+)$/, "Image $1"],
    [/^(\d+) نجوم$/, "$1 stars"],
    [/^(\d+) من 5$/, "$1 of 5"],
    [/^(.+) من 5 \((\d+) تقييم\)$/, "$1 of 5 ($2 reviews)"],
    [/^\((\d+) تقييم\)$/, "($1 reviews)"],
    [/^نتائج البحث: (.*)$/, "Search results: $1"],
    [/^البراند: (.*)$/, "Brand: $1"],
    [/^تم تطبيق الكود، وفّرت (.*)$/, "Code applied — you saved $1"],
    [/^فاضل (\d+) أيام$/, "$1 days left"],
    [/^\(المقاس: (.*)\)$/, "(Size: $1)"],
    [/^الحجم: (.*)$/, "Size: $1"],
    [/^\(الحجم: (.*)\)$/, "(Size: $1)"],
    [/^منتجات (.*)$/, "$1 products"],
    [/^كل أطباق (.*)$/, "All dishes by $1"],
    [/^أطباق (.*)$/, "Dishes by $1"],
    [/^آراء الزوار في أكل (.*)$/, "Reviews of $1's food"],
    [/^وصف الزوار لأكل \((.*)\)$/, "Visitors' take on ($1)'s food"],
    [/^التقييم والآراء متاحين للي طلبوا من أكل (.*) واستلموا طلبهم\.$/, "Reviews are for customers who ordered from $1 and received their order."]
  ];

  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE", "NOSCRIPT"]);
  let busy = false;

  function tr(text) {
    const t = text.trim();
    if (!t || !/[؀-ۿ]/.test(t)) return null;
    if (Object.prototype.hasOwnProperty.call(DICT, t)) return DICT[t];
    for (let i = 0; i < RX.length; i++) {
      const m = t.match(RX[i][0]);
      if (m) return t.replace(RX[i][0], RX[i][1]);
    }
    return null;
  }

  // ترجمة عقدة نصية واحدة (مع الاحتفاظ بالمسافات الطرفية وحفظ الأصل)
  function trTextNode(node) {
    if (!node || !node.parentElement || SKIP_TAGS.has(node.parentElement.tagName)) return;
    const v = node.nodeValue;
    const t = tr(v);
    if (t === null) return;
    if (!node.__kolOrig) node.__kolOrig = v;
    const lead = v.match(/^\s*/)[0];
    const tail = v.match(/\s*$/)[0];
    node.nodeValue = lead + t + tail;
  }

  // ترجمة خواص عنصر واحد (placeholder / aria-label / title)
  function trAttrs(el) {
    if (!el || el.nodeType !== 1 || SKIP_TAGS.has(el.tagName)) return;
    ["placeholder", "aria-label", "title"].forEach((a) => {
      const v = el.getAttribute(a);
      if (!v) return;
      const t = tr(v);
      if (t === null) return;
      if (!el.__kolOrigAttrs) el.__kolOrigAttrs = {};
      if (!(a in el.__kolOrigAttrs)) el.__kolOrigAttrs[a] = v;
      el.setAttribute(a, t);
    });
  }

  function translateRoot(root) {
    if (!root) return;
    if (root.nodeType === 3) { trTextNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) trAttrs(root);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement && !SKIP_TAGS.has(n.parentElement.tagName) && /[؀-ۿ]/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT)
    });
    const nodes = [];
    while (tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach(trTextNode);
    if (root.querySelectorAll) root.querySelectorAll("[placeholder],[aria-label],[title]").forEach(trAttrs);
  }

  function restoreRoot(root) {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach((n) => { if (n.__kolOrig) { n.nodeValue = n.__kolOrig; delete n.__kolOrig; } });
    (root.querySelectorAll ? root.querySelectorAll("*") : []).forEach((el) => {
      if (el.__kolOrigAttrs) {
        Object.keys(el.__kolOrigAttrs).forEach((a) => el.setAttribute(a, el.__kolOrigAttrs[a]));
        delete el.__kolOrigAttrs;
      }
    });
  }

  // وصف المنتج في النافذة: لو إنجليزي والمنتج ليه detailsEn بيظهره، وغير كده العربي
  function translateDetails() {
    const d = document.getElementById("pmDetails");
    const p = window.modalProduct;
    if (!d || !p) return;
    if (lang === "en" && p.detailsEn) d.textContent = p.detailsEn;
    else if (p.details || p.desc) d.textContent = p.details || p.desc;
  }

  function applyAll() {
    busy = true;
    try {
      translateRoot(document.body);
      translateDetails();
      document.documentElement.lang = "en";
      document.documentElement.dir = "ltr";
    } finally { busy = false; }
  }

  function restoreAll() {
    busy = true;
    try {
      restoreRoot(document.body);
      translateDetails();
      document.documentElement.lang = "ar-EG";
      document.documentElement.dir = "rtl";
    } finally { busy = false; }
  }

  /* ---------- متابعة المحتوى الديناميكي (القوائم والنوافذ بتترسم بالجافاسكربت) ---------- */
  let queued = false;
  const pending = new Set();
  const obs = new MutationObserver((muts) => {
    if (busy || lang !== "en") return;
    muts.forEach((m) => {
      if (m.type === "characterData") pending.add(m.target);
      else m.addedNodes && m.addedNodes.forEach((n) => pending.add(n));
    });
    if (!queued) {
      queued = true;
      setTimeout(() => {
        queued = false;
        if (busy || lang !== "en") { pending.clear(); return; }
        busy = true;
        try {
          pending.forEach((n) => { if (n && (n.isConnected || n.nodeType === 3)) translateRoot(n); });
          pending.clear();
          translateDetails();
        } finally { busy = false; }
      }, 60);
    }
  });

  /* ---------- السويتش نفسه ---------- */
  let switchEl = null;

  function paintSwitch() {
    if (!switchEl) return;
    switchEl.dataset.active = lang;
    switchEl.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.l === lang));
  }

  // ترجمة نص واحد من برّه (الموديولات اللي بتبني نافذتها بنفسها زي تعديل الطلب)
  window.KOLLO_T = (txt) => (lang === "en" ? DICT[txt] || txt : txt);
  window.KOLLO_LANG = () => lang;

  function setLang(l) {
    if (l !== "ar" && l !== "en") return;
    const changed = l !== lang;
    lang = l;
    try { localStorage.setItem(LS_KEY, l); } catch (e) {}
    paintSwitch();
    if (!changed) return;
    if (l === "en") applyAll(); else restoreAll();
    try { window.dispatchEvent(new CustomEvent("kollo-lang", { detail: { lang: l } })); } catch (e) {}
  }

  function buildSwitch() {
    const actions = document.querySelector(".head-actions");
    if (!actions || document.getElementById("langSwitch")) return;
    switchEl = document.createElement("div");
    switchEl.id = "langSwitch";
    switchEl.className = "lang-switch";
    switchEl.setAttribute("role", "group");
    switchEl.setAttribute("aria-label", "Language / اللغة");
    const slide = document.createElement("span");
    slide.className = "ls-slide";
    slide.setAttribute("aria-hidden", "true");
    switchEl.appendChild(slide);
    ["ar", "en"].forEach((l) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.l = l;
      b.textContent = l.toUpperCase();
      b.setAttribute("aria-label", l === "ar" ? "العربية" : "English");
      b.addEventListener("click", () => setLang(l));
      switchEl.appendChild(b);
    });
    actions.appendChild(switchEl);
    paintSwitch();
  }

  /* ---------- تشغيل ---------- */
  function boot() {
    buildSwitch();
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    if (lang === "en") applyAll();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.addEventListener("load", () => { if (lang === "en") applyAll(); });
})();
