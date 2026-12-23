//  بيانات الأقسام الجديدة: ملاذ، دُرة، الأطعمة الجاهزة، صوت الطلب — كلو بحسابو
//  ده الملف الوحيد اللي هتبدّل فيه الصور والأسماء والنصوص لما تجهز.

// ---------- 1) صوت إتمام الطلب ----------
//  حط ملف الصوت في فولدر sounds/ على GitHub بالاسم ده (أو غيّر الاسم هنا).
const ORDER_SOUND = "sounds/order-success.mp3";   // الملف موجود في sounds/ (لو عايز تغيّره، بدّل الملف بنفس الاسم)

// ---------- 2) ملاذ (صفحة جوه الستور بهويتها: كحلي وذهبي على خلفية سكرية) ----------
//  أيقونتها في "تسوق بالبراند" بتفتح صفحتها (وكمان ?page=malath). الهيدر (لوجو كلو، الحساب، البحث، العربة) زي ما هو.
const MALATH = {
  name: "ملاذ",
  tagline: "ثقة اليوم .. راحة تدوم",
  url: "",
  logo: "images/malath/logo-icon.jpg",       // أيقونة دايرية. الأصلية: images/malath/logo.jpg (بتظهر كبيرة في الصفحة)
  heroLogo: "images/malath/logo.jpg",
  theme: { bg: "#FBF6EA", text: "#12285A", accent: "#C9A227", navy: "#12285A" },

  // بانرات صفحة ملاذ. أول ما تضيف بانر من لوحة الطلبات، البانرات دي بتتشال ويظهر اللي في اللوحة.
  // link: "offers" / "suggest" / "malath:phones" (قسم) / لينك موقع. image: مسار صورة (بتغلب النص).
  banners: [
    { title: "التقسيط الشرعي", text: "متوفر في بعض الأقسام", cta: "شوف الأقسام", icon: "cash", link: "malath" },
    { title: "منتجات أصلية وأسعار تنافسية", text: "منتجات أصلية · أسعار تنافسية · خدمة عملاء مميزة", cta: "", icon: "check", link: "" }
  ],

  // باند العروض بتاع ملاذ: [{ id: رقم المنتج, percent: نسبة الخصم }]
  // فاضي دلوقتي لحد ما منتجات ملاذ تتحط في products.js بـ store: "malath"
  offers: [],

  // باند الأكثر مبيعاً بتاع ملاذ: أرقام المنتجات بالترتيب
  best: [],

  sections: [
    { id: "health",      name: "الأدوات الصحية",       icon: "drop", image: "" },
    { id: "electrical",  name: "الأدوات الكهربائية",   icon: "bolt", image: "" },
    { id: "home-tools",  name: "الأدوات المنزلية",     icon: "pot", image: "" },
    { id: "furniture",   name: "الأثاث المنزلي",       icon: "sofa", image: "" },
    { id: "accessories", name: "الإكسسوارات",          icon: "bag", image: "" },
    { id: "men-sports",  name: "ملابس الرجال والرياضية", icon: "shirt", image: "" },
    { id: "kids",        name: "الأطفال",              icon: "gift", image: "" },
    { id: "appliances",  name: "الأجهزة الكهربائية",   icon: "plug", image: "" },
    { id: "phones",      name: "التليفونات واللابات",  icon: "phone", image: "" },
    { id: "motorcycles", name: "موتوسيكلات",           icon: "bike", image: "" },
    { id: "cars",        name: "عربيات",               icon: "car", image: "" }
  ]
};

// ---------- 3) دُرة (صفحة جوه الستور بهويتها الخاصة) ----------
//  theme: ألوان وخط هوية دُرة (بتتطبق على صفحتها بس). غيّر الألوان لما تبعت اللوجو.
const DORRA = {
  name: "دُرة",
  logo: "images/dorra/logo.jpg",   // لوجو دُرة (نفس اللوجو بيظهر في صف البراندات وفي هيدر صفحتها)
  tagline: "",                    // نص تحت اسم دُرة — سايبه فاضي عشان مايطلعش أي كلام تجريبي
  theme: { bg: "#FBF3EE", text: "#4A2C2A", accent: "#B76E79", font: "" },
  sections: [
    { id: "women", title: "نسائي",  images: ["", "", ""] },   // مثلاً ["images/dorra/women-1.jpg", "images/dorra/women-2.jpg"]
    { id: "kids",  title: "أطفالي", images: ["", "", ""] },
    { id: "men",   title: "رجالي",  images: ["", "", ""] }
  ]
};

// ---------- 3.5) Arvex watch (صفحة جوه الستور بهويتها: كريمي وأسود قريب) ----------
//  أيقونتها في "تسوق بالبراند" بتفتح صفحتها (وكمان ?page=arvex). الهيدر (لوجو كلو، الحساب، البحث، العربة) زي ما هو.
const ARVEX = {
  name: "Arvex watch",
  aliases: ["Arvex", "ARVEX", "arvex watch", "Arvex Watch"],   // أي اسم منهم في خانة البراند/البائع بيدخل في الصفحة
  strapline: "WATCH ELEGANT PRESENCE",                            // السطر الصغير المباعد الحروف تحت اللوجو (زي اللوجو بالظبط)
  url: "",
  logo: "images/arvex/logo.jpg",          // اللوجو الكامل (أرضيته نفس أرضية الصفحة فبيدوب فيها)
  icon: "images/arvex/logo-icon.jpg",     // نسخة مربعة للدايرة في صف "تسوق بالبراند"
  theme: { bg: "#E5E4E0", ink: "#17161A", muted: "#6E6A63", line: "#D9D4CA" }
};

// ---------- 3.6) SHR — شنط خرز هاند ميد (صفحة جوه الستور) ----------
//  زي Arvex: الصفحة ملهاش منتجات مكتوبة هنا. منتجاتها هي منتجات الستور العادية اللي البراند بتاعها "SHR"
const SHR = {
  name: "SHR",
  aliases: ["SHR", "shr", "SHR bags"],          // أي اسم منهم في خانة البراند/البائع بيدخل في الصفحة
  wordmark: "SHR",                                 // الاسم التايبوجرافي مكان اللوجو
  strapline: "HANDMADE BEADED BAGS",               // السطر المباعد الحروف تحت الاسم
  tagline: "شنط خرز معمولة بالإيد، قطعة واحدة من كل موديل",
  url: "",                                         // لو بقى للبراند موقع خارجي اكتبه وهيظهر زرار "زيارة الموقع"
  logo: "",                                        // اللوجو الكامل (لسه مفيش)
  icon: "",                                        // نسخة مربعة للدايرة في صف "تسوق بالبراند" (لسه مفيش)
  theme: { bg: "#F6F2EB", ink: "#221D1B", muted: "#6F655D", line: "#DED4C6", gold: "#9A7B45" },
  // بلوك آخر الصفحة: الطلب المتفصل + واتساب
  bespoke: {
    title: "اطلب شنطة متفصلة على زوقك انت",
    text: "اختار اللون والشكل والخرز اللي بتحبه، وبنعملها لك لوحدك. كلّمنا على واتساب وهنتفق على التفاصيل والسعر والوقت.",
    msg: "أهلاً كلو بحسابو، عايز أطلب شنطة خرز متفصلة على زوقي من SHR."
  }
};

// ---------- 4) الأطعمة الجاهزة (الطباخين) ----------
//  لكل طباخ: id (إنجليزي من غير مسافات ومميز)، name، photo، bio، rating (تقييم ابتدائي من 5)، ratingCount
const COOKS = [
  {
    id: "om-younis",
    name: "ام يونس",
    photo: "",                // <-- مثلاً "images/cooks/om-younis.jpg"
    bio: "هنا نبذة عن ام يونس وأكلها. هتتبدل بالنص الحقيقي لما تبعته.",
    rating: 0, ratingCount: 0,
    dishes: [
      { name: "طبق 1 (مثال)", image: "", price: 0 },
      { name: "طبق 2 (مثال)", image: "", price: 0 },
      { name: "طبق 3 (مثال)", image: "", price: 0 },
      { name: "طبق 4 (مثال)", image: "", price: 0 }
    ]
  },
  {
    id: "cook-2",
    name: "اسم الطباخة التانية",
    photo: "",
    bio: "نبذة عن الطباخة التانية. هتتبدل بالنص الحقيقي.",
    rating: 0, ratingCount: 0,
    dishes: [
      { name: "طبق 1 (مثال)", image: "", price: 0 },
      { name: "طبق 2 (مثال)", image: "", price: 0 },
      { name: "طبق 3 (مثال)", image: "", price: 0 }
    ]
  }
];

// شارة "الأكثر طلباً": اكتب هنا id الطباخ اللي معاه أكتر طلبات (مثلاً "om-younis") وهتظهر الشارة على كارته.
// سيبها "" = مفيش شارة. (مستقبلاً ممكن تتحسب أوتوماتيك من الطلبات في Firebase)
const COOK_TOP = { id: "", label: "الأكثر طلباً" };

// ---------- 5) البراندات في الصفحة الرئيسية ----------
//  page: بيفتح صفحة جوه الستور ("malath" أو "dorra")، وبتظهر حتى من غير منتجات
BRANDS.push(
  { name: MALATH.name, icon: "store", logo: MALATH.logo, page: "malath" },
  { name: DORRA.name,  icon: "pearl", logo: DORRA.logo,  page: "dorra", fill: true },  // fill: اللوجو بيملا دايرة البراند
  { name: ARVEX.name,  icon: "clock", logo: ARVEX.icon,  page: "arvex", fill: true },  // Arvex: خلفية اللوجو كريمي فبيملا الدايرة
  { name: SHR.name,    icon: "bag",   logo: SHR.icon || "", page: "shr", text: SHR.wordmark }   // SHR: مفيش لوجو لسه، فالاسم بيتكتب تايبوجرافي في الدايرة
);

// ---------- 5) أقسام البقالة ----------
//  لما العميل يفتح قسم البقالة بيختار قسم من الأقسام دي الأول، وفيه زرار "تغيير القسم" فوق.
const GROCERY_SECS = [
  { id: "frozen",  label: "مجمدات",        emoji: "❄️", image: "" },
  { id: "drinks",  label: "مشروبات",       emoji: "🥤", image: "images/grocery/coca-cola-330.jpg" },
  { id: "pulses",  label: "بقوليات",       emoji: "🌾", image: "images/grocery/saa-rice-1kg.jpg" },
  { id: "cooking", label: "مستلزمات طبخ",  emoji: "🍳", image: "images/grocery/mumtaz-oil.jpg" },
  { id: "food",    label: "منتجات غذائية", emoji: "🧀", image: "images/grocery/obour-feta-250g.jpg" },
  { id: "treats",  label: "ترفيه وحلويات", emoji: "🍫", image: "images/grocery/pringles-original.jpg" },
  { id: "home",    label: "مستلزمات البيت", emoji: "🧼", image: "images/grocery/fine-tissues.jpg" }
];
