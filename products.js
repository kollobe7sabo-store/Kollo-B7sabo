// ============================================================
//  إعدادات الستور + قائمة المنتجات
//  ده الملف الوحيد اللي هتعدل فيه غالباً (أسعار، منتجات، رقم...)
// ============================================================

const STORE = {
  name: "كلو بحسابو",               // اسم الستور (Kollo)
  whatsapp: "201507656275",        // الرقم بالصيغة الدولية من غير + ولا صفر (وفيه نسخة مركزية في settings.js)
  city: "أسيوط",
  deliveryFee: 20,                 // رسوم التوصيل العادية بالجنيه (هي كمان رسوم اليوم الأول في سلسلة الطلبات)
  workingHours: "كل يوم من 10 الصبح لـ 12 بالليل",

  // بيانات الدفع الإلكتروني (حط أرقامك الحقيقية هنا)
  wallet: { label: "المحفظة الإلكترونية", number: "01151160642" },
  instapay: { label: "InstaPay", handle: "mhammedhaassanien@instapay" , link: "https://ipn.eg/S/mhammedhaassanien/instapay/1wn2fD" },

  // مناطق التوصيل (عدّلها زي ما تحب)
  areas: [
    "وسط البلد",
    "الوليدية",
    "الزهراء",
    "حي الجامعة",
    "المدينة الجامعية بنات",     // لازم الاسم يطابق اللي في FREE_SLOTS تحت
    "المدينة الجامعية شباب",
    "الأربعين",
    "السادات",
    "ناصر",
    "منطقة تانية في أسيوط (هنتفق على التوصيل)",
    "محافظة أخرى"
  ]
};

// ============================================================
//  سياسات المتجر (الشحن + الدفع عند الاستلام)
//  بتظهر في كارت المنتج تحت الوصف، كل واحدة في سطر العميل بيدوس عليه فيتفتح.
//  بتظهر في كل الأقسام ما عدا البقالة (grocery) — مش بتظهر فيها خالص.
//  عشان تعدّل الكلام: اكتبه بين العلامتين ` ` بتاعة text وخلاص.
//  عايز نص مختلف لقسم معين؟ استخدم byCategory زي المثال اللي جوه كل سياسة.
//  القسم اللي مش ليه نص خاص بياخد النص الافتراضي (text).
//  لو text فاضي، السياسة دي مش بتظهر في أي منتج.
// ============================================================
const POLICIES = {
  // 1) سياسة الشحن
  shipping: {
    title: "سياسة الشحن",
    text: `بنهتم إن طلبك يوصلك بأسرع وقت وبأفضل جودة.

ونظرًا لزيادة الطلب على منتجاتنا، قد تستغرق الشحنة الوقت التالي للوصول:

📍 أسيوط , اسيوط الجديدة
يصل الطلب خلال 2 إلى 3 أيام عمل.

🚚 باقي المحافظات
يصل الطلب خلال 4 إلى 7 أيام عمل كحدّ أقصى.

⚡ ليه المدة دي؟
لأننا حالياً في ذروة ضغط الطلبات، ومع ذلك بنبذل أقصى مجهود علشان نوصل لك أوردراتك في أسرع وقت.

🔒 شركات الشحن
نتعامل مع شركات الشحن المعتمدة لضمان:
سرعة التوصيل
الحفاظ على الشحنة
خدمة أكثر احترافية`,
    // لو عايز نص مختلف لقسم معين: اكتبه هنا بنفس شكل السطر اللي تحت (من غير //)
    // clothes: `نص الشحن الخاص بالملابس`,
    byCategory: {}
  },

  // 2) الدفع عند الاستلام
  cod: {
    title: "الدفع عند الاستلام",
    text: `بنوفر لك خدمة الدفع عند الاستلام علشان تكون مطمّن إنك تستلم وتعاين منتجك قبل ما تدفع أي حاجة.

💳 طريقة الدفع

بتستلم أوردرك على الباب.
لو المنتج عجبك بتدفع قيمته لعامل التوصيل.
ولو لم يتم الاستلام بيتم دفع رسوم التوصيل للمندوب.

🚫 في حالات الرفض المتكرر فقط

لو عميل كرّر رفض الاستلام بدون سبب أكتر من مرة، قد يتم إيقاف خدمة الدفع عند الاستلام عنه مستقبلاً.`,
    // مثال: clothes: `نص الدفع عند الاستلام الخاص بالملابس`,
    byCategory: {}
  }
};

// أقسام صفحة الملابس: نسائي / رجالي (زي بوابة أقسام البقالة بالظبط)
// عشان تحط منتج في قسم: زوّد csec: "women" أو csec: "men" جوه المنتج في products.js
// المنتج اللي من غير csec مش بيظهر في القسمين
const CLOTHES_SECS = [
  { id: "women", label: "نسائي", emoji: "👗" },
  { id: "men",   label: "رجالي", emoji: "👕" }
];

// لإخفاء تصنيف مؤقتاً: زوّد hidden: true جواه (والمنتجات بتاعته بتختفي كمان). عشان يرجع شيل hidden: true
// التصنيفات
const CATEGORIES = [
  { id: "all", name: "الكل", icon: "sparkle" },
  { id: "notebooks", name: "كشاكيل", icon: "notebook" },
  { id: "planners", name: "مذكرات", icon: "planner" },
  { id: "perfumes", name: "عطور", icon: "perfume" },
  { id: "bags", name: "شنط", icon: "bag" },
  { id: "watches", name: "ساعات", icon: "clock" },   // براند الساعات (Arvex) — القسم بيختفي لوحده لحد أول منتج
  { id: "clothes", name: "ملابس", icon: "shirt" },
  { id: "beauty", name: "عناية وجمال", icon: "drop" },
  { id: "cleaning", name: "المنظفات", icon: "spray" },
  { id: "fatafeet", name: "كله بالفتفوتة", icon: "candy", rowHidden: true },   // مش بيظهر في صف الأقسام، بيظهر بس في شاشة الفتافيت قبل تأكيد الطلب
  { id: "grocery", name: "منتجات البقالة", icon: "basket" },
  // قسم "حاجات حلوة": بيغذي قسم الرئيسية اللي بيتفتح من اللوحة (اقتراحاتنا > حاجات حلوة).
  // ضيف المنتجات هنا بـ category: "sweet" — ومظهرش في التصنيفات غير لما يبقى فيه منتج واحد على الأقل.
  { id: "sweet", name: "حاجات حلوة", icon: "candy" },
  // الأطعمة الجاهزة صفحة طباخين مش شبكة منتجات (page: "cooks"). البيانات في sections-data.js
  { id: "readyfood", name: "أطعمة جاهزة", icon: "pot", page: "cooks" }
];

// المنتجات
//  image:    صورة الكارت الرئيسية، مثلاً "images/notebook1.jpg" (سيبها "" ويظهر الإيموجي)
//  images:   صور صفحة التفاصيل (معرض الصور)، مثلاً ["images/n1-a.jpg", "images/n1-b.jpg"]
//            لو سيبتها [] هتتعرض image بس، ولو مفيش صور خالص يظهر الإيموجي
//  details:  وصف طويل بيظهر في صفحة التفاصيل
//  features: نقاط مميزات (قايمة نقاط)
//  specs:    مواصفات على شكل [الاسم, القيمة]
//  sizes:    (اختياري) مقاسات المنتج، مثلاً ["M", "L", "XL"]. لو سيبتها مش موجودة مفيش اختيار مقاس
//  vendor:   (اختياري) اسم المورّد اللي بتبيع منتجاته، مثلاً "العبدلله"
//  badge:    شارة اختيارية زي "جديد" أو "خصم"
//  oldPrice: السعر القديم (اختياري) لعرض الخصم
//  inStock:  false لو المنتج خلص
//  (التفاصيل والمواصفات تحت أمثلة، بدّلها ببيانات منتجاتك الحقيقية)
const PRODUCTS = [
  {
    id: 11, category: "clothes", csec: "men", vendor: "العبدلله", sizes: ["M", "L", "XL", "XXL"], name: "هودي أسود بطبعة سلوجان",
    price: 450, oldPrice: 0, emoji: "🧥", image: "images/hoodie-slogan-black.jpg", images: ["images/hoodie-slogan-black.jpg"], badge: "", inStock: true,
    desc: "هودي أسود بطبعة جريئة على الصدر وجيب كنغر أمامي.",
    details: "هودي أسود بكابوشون وطبعة سلوجان إنجليزي بألوان الأبيض والأخضر مع رسمة سيفين متقاطعين على الصدر. قصة واسعة مريحة ومناسبة لجو الشتا واللبس اليومي.",
    features: ["كابوشون بخيوط ربط", "طبعة سلوجان على الصدر", "جيب كنغر أمامي", "أساور ريب عند الأكمام والوسط"],
    specs: [["اللون", "أسود"], ["النوع", "هودي"]]
  },
  {
    id: 12, category: "clothes", csec: "men", vendor: "العبدلله", sizes: ["M", "L", "XL", "XXL"], name: "هودي رمادي فاتح بطبعة سلوجان",
    price: 450, oldPrice: 0, emoji: "🧥", image: "images/hoodie-slogan-gray.jpg", images: ["images/hoodie-slogan-gray.jpg"], badge: "", inStock: true,
    desc: "نفس تصميم السلوجان بلون رمادي فاتح هادي وعملي.",
    details: "هودي رمادي فاتح بنفس طبعة السلوجان والسيفين المتقاطعين، بس بألوان البني والأسود. لون هادي بيمشي مع أي حاجة وبيناسب الخروج والجامعة.",
    features: ["كابوشون بخيوط ربط", "طبعة سلوجان على الصدر", "جيب كنغر أمامي", "أساور ريب عند الأكمام والوسط"],
    specs: [["اللون", "رمادي فاتح"], ["النوع", "هودي"]]
  },
  {
    id: 13, category: "clothes", csec: "men", vendor: "العبدلله", sizes: ["M", "L", "XL", "XXL"], name: "هودي أسود بتطريز على الصدر",
    price: 520, oldPrice: 580, emoji: "🧥", image: "images/hoodie-embroidered-black.jpg", images: ["images/hoodie-embroidered-black.jpg"], badge: "خصم", inStock: true,
    desc: "هودي أسود كلاسيك بتطريز أبيض وأحمر على الصدر.",
    details: "هودي أسود بقصة واسعة وتطريز بارز على الصدر بالأبيض والأحمر مع شريط ملوّن صغير. بسيط وأنيق ومناسب لكل يوم.",
    features: ["تطريز على الصدر", "كابوشون بخيوط ربط بأطراف معدن", "جيب كنغر أمامي", "قصة واسعة مريحة"],
    specs: [["اللون", "أسود"], ["النوع", "هودي"]]
  },
  {
    id: 14, category: "clothes", csec: "men", vendor: "العبدلله", sizes: ["M", "L", "XL", "XXL"], name: "هودي أخضر بترولي بطبعة",
    price: 480, oldPrice: 0, emoji: "🧥", image: "images/hoodie-print-teal.jpg", images: ["images/hoodie-print-teal.jpg"], badge: "", inStock: true,
    desc: "لون أخضر بترولي مميز وطبعة بيضاء فنية في النص.",
    details: "هودي بلون أخضر بترولي غامق وطبعة بيضاء بتصميم فني (إيدين وعين) في منتصف الصدر. بطانة داخلية ناعمة في الكابوشون ولون مختلف عن الأسود المعتاد.",
    features: ["لون أخضر بترولي مميز", "طبعة بيضاء في منتصف الصدر", "جيب كنغر أمامي", "أساور ريب عند الأكمام والوسط"],
    specs: [["اللون", "أخضر بترولي"], ["النوع", "هودي"]]
  },
  {
    id: 15, category: "clothes", csec: "men", vendor: "العبدلله", sizes: ["M", "L", "XL", "XXL"], name: "هودي أحمر بطبعة",
    price: 480, oldPrice: 0, emoji: "🧥", image: "images/hoodie-print-red.jpg", images: ["images/hoodie-print-red.jpg"], badge: "جديد", inStock: true,
    desc: "هودي أحمر لافت بطبعة سودا في منتصف الصدر.",
    details: "هودي أحمر زاهي بطبعة سودا بتصميم فني (إيدين وعين) في منتصف الصدر. لون جريء للي بيحب يبان.",
    features: ["لون أحمر لافت", "طبعة سودا في منتصف الصدر", "جيب كنغر أمامي", "كابوشون بخيوط ربط سودا"],
    specs: [["اللون", "أحمر"], ["النوع", "هودي"]]
  },
  {
    id: 16, category: "clothes", csec: "men", vendor: "العبدلله", sizes: ["M", "L", "XL", "XXL"], name: "هودي زيب أسود بطبعة جرافيتي",
    price: 600, oldPrice: 0, emoji: "🧥", image: "images/zip-hoodie-graffiti-black.jpg", images: ["images/zip-hoodie-graffiti-black.jpg"], badge: "جديد", inStock: true,
    desc: "هودي بسوستة كاملة وطباعة جرافيتي بيضاء على الصدر والأكمام.",
    details: "هودي أسود بسوستة معدنية كاملة وطباعة جرافيتي بيضاء كبيرة على الصدر وعلى الكُمّين. ستايل ستريت واضح وبيلفت النظر.",
    features: ["سوستة معدنية كاملة في المقدمة", "طباعة جرافيتي على الصدر والكمين", "جيبين أمامين", "كابوشون بخيوط ربط"],
    specs: [["اللون", "أسود"], ["النوع", "هودي بسوستة"]]
  },
  {
    id: 17, category: "clothes", csec: "men", vendor: "العبدلله", sizes: ["M", "L", "XL", "XXL"], name: "هودي زيب بيج بطبعة جرافيتي",
    price: 600, oldPrice: 0, emoji: "🧥", image: "images/zip-hoodie-graffiti-beige.jpg", images: ["images/zip-hoodie-graffiti-beige.jpg"], badge: "جديد", inStock: true,
    desc: "نفس تصميم الجرافيتي بلون بيج وطباعة سودا.",
    details: "هودي بسوستة كاملة بلون بيج فاتح وطباعة جرافيتي سودا على الصدر والكمين. لون هادي بيطلّع الطباعة بوضوح.",
    features: ["سوستة معدنية كاملة في المقدمة", "طباعة جرافيتي سودا على الصدر والكمين", "جيبين أمامين", "كابوشون بخيوط ربط"],
    specs: [["اللون", "بيج"], ["النوع", "هودي بسوستة"]]
  },
  {
    id: 18, category: "clothes", csec: "men", vendor: "العبدلله", sizes: ["30", "32", "34", "36", "38"], name: "جينز أسود بحزام حبل",
    price: 550, oldPrice: 0, emoji: "👖", image: "images/jeans-rope-black.jpg", images: ["images/jeans-rope-black.jpg"], badge: "", inStock: true,
    desc: "جينز أسود غامق بغسلة خفيفة وحزام حبل ملوّن.",
    details: "جينز أسود غامق بغسلة خفيفة وقصة مريحة. الإغلاق بأزرار ظاهرة في المقدمة وحزام حبل بلونين (بيج وبني) بيدّي شكل عصري مميز.",
    features: ["إغلاق بأزرار ظاهرة", "حزام حبل بلونين بيج وبني", "خياطة بارزة بخيط فاتح", "جيوب أمامية وجيب صغير"],
    specs: [["اللون", "أسود"], ["النوع", "جينز"]]
  },
  {
    id: 19, category: "clothes", csec: "men", vendor: "العبدلله", sizes: ["30", "32", "34", "36", "38"], name: "جينز أزرق بحزام حبل بشراشيب",
    price: 550, oldPrice: 0, emoji: "👖", image: "images/jeans-rope-blue.jpg", images: ["images/jeans-rope-blue.jpg"], badge: "", inStock: true,
    desc: "جينز أزرق بغسلة كلاسيك وحزام حبل بشراشيب.",
    details: "جينز أزرق بغسلة كلاسيك وقصة مستقيمة مريحة، بأزرار ظاهرة في المقدمة وحزام حبل بيج وبني بشراشيب في الأطراف.",
    features: ["إغلاق بأزرار ظاهرة", "حزام حبل بيج وبني بشراشيب", "خياطة بخيط برتقالي", "جيوب أمامية وجيب صغير"],
    specs: [["اللون", "أزرق"], ["النوع", "جينز"]]
  },
  {
    id: 20, category: "clothes", csec: "men", vendor: "العبدلله", sizes: ["30", "32", "34", "36", "38"], name: "جينز أزرق مستقيم كلاسيك",
    price: 480, oldPrice: 0, emoji: "👖", image: "images/jeans-straight-blue.jpg", images: ["images/jeans-straight-blue.jpg"], badge: "", inStock: true,
    desc: "جينز أزرق كحلي بقصة مستقيمة مريحة للاستخدام اليومي.",
    details: "جينز أزرق كحلي بقصة مستقيمة مريحة وشكل كلاسيك بيمشي مع التيشيرتات والهوديز والقمصان. بخياطة واضحة وجيوب عملية.",
    features: ["قصة مستقيمة مريحة", "لون أزرق كحلي كلاسيك", "جيوب أمامية وجيب صغير", "مناسب للاستخدام اليومي"],
    specs: [["اللون", "أزرق كحلي"], ["النوع", "جينز"]]
  },
  {
    id: 21, category: "clothes", csec: "men", vendor: "العبدلله", sizes: ["M", "L", "XL", "XXL"], name: "بنطلون رياضي أسود بخطوط جانبية",
    price: 350, oldPrice: 0, emoji: "👖", image: "images/pants-stripes-black.jpg", images: ["images/pants-stripes-black.jpg"], badge: "", inStock: true,
    desc: "بنطلون رياضي أسود بخطين أبيض على الجنبين وخصر مطاط.",
    details: "بنطلون رياضي أسود بخطين أبيض على الجنبين وخصر مطاط بخيط ربط أبيض وجيوب جانبية. مناسب للجيم والبيت والخروج.",
    features: ["خصر مطاط بخيط ربط", "خطين أبيض على الجنبين", "جيوب جانبية", "مريح للجيم والاستخدام اليومي"],
    specs: [["اللون", "أسود × أبيض"], ["النوع", "بنطلون رياضي"]]
  },
  {
    id: 22, category: "clothes", csec: "men", vendor: "العبدلله", sizes: ["M", "L", "XL", "XXL"], name: "تيشيرت أسود بحواف بيضاء",
    price: 220, oldPrice: 0, emoji: "👕", image: "images/tshirt-ringer-black.jpg", images: ["images/tshirt-ringer-black.jpg"], badge: "", inStock: true,
    desc: "تيشيرت أسود سادة بياقة وحواف أكمام بيضاء.",
    details: "تيشيرت أسود سادة بياقة دائرية وحواف أكمام بيضاء بتدّيه شكل رياضي كلاسيك. بسيط وسهل تنسقه مع أي بنطلون.",
    features: ["ياقة دائرية بحافة بيضاء", "حواف أكمام بيضاء", "تصميم سادة بسيط", "مناسب لكل يوم"],
    specs: [["اللون", "أسود × أبيض"], ["النوع", "تيشيرت"]]
  },
  {
    id: 23, category: "perfumes", brand: "My Way", name: "برفان حنين - Hanin",
    price: 180, oldPrice: 0, emoji: "🧴", image: "images/hanin.jpg", images: ["images/hanin.jpg"], badge: "", inStock: true,
    desc: "برفان حريمي Eau de Toilette بزجاجة دائرية دهبية شيك.",
    details: "برفان حريمي من My Way بزجاجة دائرية بغطاء كريستال ولمسات دهبية، واسم حنين مكتوب بخط عربي زخرفي. مناسب للاستخدام اليومي والمناسبات.",
    features: ["زجاجة دائرية بغطاء كريستال", "خط عربي زخرفي على العبوة", "مناسب للاستخدام اليومي"],
    specs: [["العلامة", "My Way"], ["التركيز", "Eau de Toilette"], ["النوع", "حريمي"]]
  },
  {
    id: 24, category: "perfumes", brand: "My Way", name: "برفان إيموشن - Emotion",
    price: 220, oldPrice: 0, emoji: "🧴", image: "images/emotion.jpg", images: ["images/emotion.jpg"], badge: "", inStock: true,
    desc: "برفان حريمي بزجاجة حمراء وغطاء دهبي.",
    details: "برفان حريمي بزجاجة حمراء متدرجة وطرف دهبي لامع، شكلها جذاب وهدية حلوة لأي مناسبة.",
    features: ["زجاجة حمراء متدرجة", "غطاء دهبي لامع", "مناسب كهدية"],
    specs: [["العلامة", "My Way"], ["النوع", "حريمي"]]
  },
  {
    id: 25, category: "perfumes", brand: "My Way", name: "برفان أليور جولد - Allure Gold",
    price: 250, oldPrice: 0, emoji: "🧴", image: "images/allure-gold.jpg", images: ["images/allure-gold.jpg"], badge: "", inStock: true,
    desc: "برفان Eau de Parfum بزجاجة مضلّعة ولون دهبي.",
    details: "برفان من My Way بتركيز Eau de Parfum، زجاجته مضلّعة بغطاء كريستال ولون دهبي دافي. أنيق ومناسب للمناسبات.",
    features: ["تركيز Eau de Parfum", "زجاجة مضلّعة بغطاء كريستال", "لون دهبي دافي"],
    specs: [["العلامة", "My Way"], ["التركيز", "Eau de Parfum"], ["النوع", "حريمي"]]
  },
  {
    id: 26, category: "perfumes", brand: "My Way", name: "برفان سوليتير - Solitaire",
    price: 600, oldPrice: 0, emoji: "🧴", image: "images/solitaire.jpg", images: ["images/solitaire.jpg"], badge: "", inStock: true,
    desc: "برفان Eau de Parfum بزجاجة فضية بتصميم ماسي.",
    details: "برفان من My Way بتركيز Eau de Parfum، زجاجته فضية بنقشة سداسية لامعة وغطاء أسود. أفخم إصدارات التشكيلة.",
    features: ["تركيز Eau de Parfum", "زجاجة فضية بنقشة سداسية", "غطاء أسود بتصميم مميز"],
    specs: [["العلامة", "My Way"], ["التركيز", "Eau de Parfum"]]
  },
  {
    id: 27, category: "perfumes", brand: "My Way", name: "برفان برنسيس - Princess",
    price: 140, oldPrice: 0, emoji: "🧴", image: "images/princess.jpg", images: ["images/princess.jpg"], badge: "", inStock: true,
    desc: "برفان Eau de Toilette بزجاجة وردي هادية.",
    details: "برفان من My Way بزجاجة شفافة وغطاء وردي ناعم. خفيف وبسيط ومناسب للاستخدام اليومي.",
    features: ["زجاجة شفافة بغطاء وردي", "خفيف ومناسب للاستخدام اليومي", "سعر اقتصادي"],
    specs: [["العلامة", "My Way"], ["التركيز", "Eau de Toilette"], ["النوع", "حريمي"]]
  },
  {
    id: 28, category: "perfumes", brand: "My Way", name: "برفان زد - Zed (بدون كحول)",
    price: 270, oldPrice: 0, emoji: "🧴", image: "images/zed.jpg", images: ["images/zed.jpg"], badge: "", inStock: true,
    desc: "برفان بدون كحول بزجاجة بيضاء وغطاء نحاسي.",
    details: "برفان Zed من My Way بدون كحول، زجاجته بيضاء بشكل نجمي وغطاء بشعار نحاسي مميز.",
    features: ["بدون كحول", "زجاجة بتصميم نجمي", "شعار نحاسي على الغطاء"],
    specs: [["العلامة", "My Way"], ["الكحول", "بدون كحول"], ["النوع", "رجالي"]]
  },
  {
    id: 29, category: "perfumes", brand: "My Way", name: "برفان وان - One",
    price: 150, oldPrice: 0, emoji: "🧴", image: "images/one.jpg", images: ["images/one.jpg"], badge: "", inStock: true,
    desc: "برفان Eau de Toilette بزجاجة بيضاء مودرن.",
    details: "برفان ONE من My Way بتركيز Eau de Toilette، زجاجة بيضاء مسطحة وتصميم مينيمال بكتابة بورجوندي.",
    features: ["تصميم مينيمال", "زجاجة بيضاء مسطحة", "سعر اقتصادي"],
    specs: [["العلامة", "My Way"], ["التركيز", "Eau de Toilette"]]
  },
  {
    id: 30, category: "perfumes", brand: "My Way", name: "برفان بوم - Boom",
    price: 350, oldPrice: 0, emoji: "🧴", image: "images/boom.jpg", images: ["images/boom.jpg"], badge: "", inStock: true,
    desc: "برفان Eau de Toilette بزجاجة على شكل قنبلة.",
    details: "برفان Boom من My Way بزجاجة سودة على شكل قنبلة يدوية، تصميم جريء ومختلف ومناسب كهدية.",
    features: ["زجاجة بتصميم قنبلة يدوية", "لون أسود لافت", "مناسب كهدية"],
    specs: [["العلامة", "My Way"], ["التركيز", "Eau de Toilette"], ["النوع", "رجالي"]]
  },
  {
    id: 31, category: "perfumes", brand: "My Way", name: "برفان توباكو لوكس - Tobacco Luxe",
    price: 300, oldPrice: 0, emoji: "🧴", image: "images/tobacco-luxe.jpg", images: ["images/tobacco-luxe.jpg"], badge: "", inStock: true,
    desc: "برفان Eau de Parfum بزجاجة سودة مات وكتابة دهبية.",
    details: "برفان من My Way بتركيز Eau de Parfum، زجاجة سودة مات بكتابة دهبية وتصميم فخم وبسيط.",
    features: ["تركيز Eau de Parfum", "زجاجة سودة مات", "كتابة دهبية أنيقة"],
    specs: [["العلامة", "My Way"], ["التركيز", "Eau de Parfum"], ["النوع", "رجالي"]]
  },
  {
    id: 32, category: "perfumes", brand: "My Way", name: "برفان سيليكشن - Selection",
    price: 260, oldPrice: 0, emoji: "🧴", image: "images/selection.jpg", images: ["images/selection.jpg"], badge: "", inStock: true,
    desc: "برفان بزجاجة متدرجة من البيج للبني وغطاء معدني.",
    details: "برفان Selection من My Way بزجاجة متدرجة من البيج للبني وغطاء معدني منقوش، شكل كلاسيك أنيق.",
    features: ["زجاجة متدرجة بيج × بني", "غطاء معدني منقوش", "تصميم كلاسيك"],
    specs: [["العلامة", "My Way"], ["النوع", "رجالي"]]
  },
  {
    id: 33, category: "perfumes", brand: "My Way", name: "برفان سبورتي داي - Sporty Day",
    price: 170, oldPrice: 0, emoji: "🧴", image: "images/sporty-day.jpg", images: ["images/sporty-day.jpg"], badge: "", inStock: true,
    desc: "برفان Eau de Parfum بزجاجة بيضاء سبورت.",
    details: "برفان Sporty Day من My Way بتركيز Eau de Parfum، زجاجة بيضاء بتصميم سبورت وجانب منقّط، مناسب للاستخدام اليومي.",
    features: ["تركيز Eau de Parfum", "تصميم سبورت", "مناسب للاستخدام اليومي"],
    specs: [["العلامة", "My Way"], ["التركيز", "Eau de Parfum"]]
  },
  {
    id: 1156, category: "perfumes", brand: "My Way", name: "عطر Tender My Way - Eau de Parfum 55 مل",
    price: 250, oldPrice: 300, emoji: "🧴", image: "images/tender-my-way.jpg", images: ["images/tender-my-way.jpg"], badge: "خصم", inStock: true,
    desc: "عطر Tender My Way Eau de Parfum، 55 مل — من عروض ماي واي القوية: 250 بدل 300.",
    details: "عطر Tender من ماي واي بتركيز Eau de Parfum وحجم 55 مل. زجاجة مستطيلة شفافة بلون دهبي دافي، وفيونكة دهبية على الغطاء، ومعاها علبتها الأصلية بنقشة ورد. رشّة واحدة بتقعد معاك اليوم، ومناسب كهدية.",
    features: ["Eau de Parfum — تركيز عالي", "55 مل", "زجاجة دهبية بفيونكة على الغطاء", "معاه العلبة الأصلية"],
    specs: [["العلامة", "ماي واي - My Way"], ["التركيز", "Eau de Parfum"], ["الحجم", "55 مل"], ["النوع", "حريمي"]]
  },
  {
    id: 34, category: "beauty", brand: "My Way", name: "غسول لين للمناطق الحساسة - Leen Intimate Wash",
    price: 90, oldPrice: 0, emoji: "🌸", image: "images/lin-intimate.jpg", images: ["images/lin-intimate.jpg"], badge: "", inStock: true,
    desc: "غسول للعناية بالمناطق الحساسة، 200 مل.",
    details: "غسول لين للعناية بالمناطق الحساسة بتركيبة متوازنة الـ pH ومستخلصات طبيعية، عبوة بمضخة 200 مل.",
    features: ["pH متوازن", "مستخلصات طبيعية", "عبوة بمضخة سهلة الاستخدام"],
    specs: [["الحجم", "200 مل"], ["العلامة", "My Way"]]
  },
  {
    id: 35, category: "beauty", brand: "My Way", name: "زبدة الجسم Soft Skin - فانيليا وتوت",
    price: 85, oldPrice: 0, emoji: "🌸", image: "images/softskin-berries.jpg", images: ["images/softskin-berries.jpg"], badge: "", inStock: true,
    desc: "زبدة مغذية للبشرة الجافة بزيت اللوز والجوجوبا.",
    details: "زبدة جسم Soft Skin بنكهة Wild Vanilla Berries (فانيليا وتوت)، غنية بزيت اللوز والجوجوبا لترطيب وتغذية البشرة الجافة.",
    features: ["غنية بزيت اللوز والجوجوبا", "للبشرة الجافة", "رائحة فانيليا وتوت"],
    specs: [["الرائحة", "Wild Vanilla Berries"], ["العلامة", "My Way"]]
  },
  {
    id: 36, category: "beauty", brand: "My Way", name: "زبدة الجسم Soft Skin - جوز الهند",
    price: 70, oldPrice: 0, emoji: "🌸", image: "images/softskin-coconut.jpg", images: ["images/softskin-coconut.jpg"], badge: "", inStock: true,
    desc: "زبدة مغذية للبشرة الجافة بزيت اللوز والجوجوبا.",
    details: "زبدة جسم Soft Skin بنكهة Coconut & Vanilla (جوز الهند والفانيليا)، غنية بزيت اللوز والجوجوبا لترطيب وتغذية البشرة الجافة.",
    features: ["غنية بزيت اللوز والجوجوبا", "للبشرة الجافة", "رائحة جوز الهند والفانيليا"],
    specs: [["الرائحة", "Coconut & Vanilla"], ["العلامة", "My Way"]]
  },
  {
    id: 37, category: "beauty", brand: "My Way", name: "سيرم الوجه جميلة - Gamila Face Serum",
    price: 90, oldPrice: 0, emoji: "🌸", image: "images/gamila-serum.jpg", images: ["images/gamila-serum.jpg"], badge: "", inStock: true,
    desc: "سيرم بفيتامين E وزيت الأرجان لنضارة ونعومة الوجه.",
    details: "سيرم وجه من جميلة بفيتامين E وزيت الأرجان، بيدّي البشرة نضارة وتغذية ونعومة. عبوة بمضخة.",
    features: ["فيتامين E", "زيت الأرجان", "نضارة وتغذية ونعومة"],
    specs: [["العلامة", "جميلة (My Way)"]]
  },
  {
    id: 38, category: "beauty", brand: "My Way", name: "ماسك القناع الذهبي - Bride Peel Off Golden Mask",
    price: 65, oldPrice: 0, emoji: "🌸", image: "images/bride-gold-mask.jpg", images: ["images/bride-gold-mask.jpg"], badge: "", inStock: true,
    desc: "ماسك قابل للتقشير لنضارة البشرة وشد التجاعيد.",
    details: "ماسك العروسة الذهبي (Peel off) بيساعد على إعادة الحيوية والنضارة للبشرة وتفتيح اللون وشد التجاعيد.",
    features: ["ماسك قابل للتقشير", "يعيد الحيوية والنضارة", "يفتّح لون البشرة"],
    specs: [["العلامة", "العروسة (My Way)"], ["النوع", "Peel Off"]]
  },
  {
    id: 39, category: "beauty", brand: "My Way", name: "ماسك الفحم - Bride Peel Off Coal Mask",
    price: 65, oldPrice: 0, emoji: "🌸", image: "images/bride-coal-mask.jpg", images: ["images/bride-coal-mask.jpg"], badge: "", inStock: true,
    desc: "ماسك فحم قابل للتقشير لإزالة الرؤوس السوداء.",
    details: "ماسك العروسة بالفحم (Peel off) بيزيل الرؤوس السوداء ويعيد النضارة للبشرة.",
    features: ["ماسك قابل للتقشير", "يزيل الرؤوس السوداء", "يعيد النضارة للبشرة"],
    specs: [["العلامة", "العروسة (My Way)"], ["النوع", "Peel Off"]]
  },
  {
    id: 40, category: "beauty", brand: "My Way", name: "ماسك الطمي بالكركم - Gamila Mud Mask",
    price: 85, oldPrice: 0, emoji: "🌸", image: "images/gamila-mud-mask.jpg", images: ["images/gamila-mud-mask.jpg"], badge: "", inStock: true,
    desc: "ماسك طمي بالكركم لتنقية وتفتيح البشرة.",
    details: "ماسك جميلة بالطمي والكركم لتنقية البشرة وتفتيحها.",
    features: ["طمي مع الكركم", "لتنقية البشرة", "لتفتيح البشرة"],
    specs: [["العلامة", "جميلة (My Way)"], ["المكوّن", "طمي + كركم"]]
  },
  {
    id: 41, category: "beauty", brand: "My Way", name: "غسول وجه Aqua Boost - Watery Gel",
    price: 80, oldPrice: 0, emoji: "🌸", image: "images/aqua-boost.jpg", images: ["images/aqua-boost.jpg"], badge: "", inStock: true,
    desc: "غسول وجه بتركيبة جل مائية منعشة.",
    details: "غسول الوجه Aqua Boost من My Way بتركيبة Watery Gel، عبوة بمضخة بلون تركواز منعش.",
    features: ["تركيبة جل مائية", "عبوة بمضخة", "ملمس منعش"],
    specs: [["العلامة", "My Way"], ["النوع", "غسول وجه"]]
  },
  {
    id: 42, category: "beauty", brand: "My Way", name: "غسول جسم باليوريا - Simply Moist",
    price: 100, oldPrice: 0, emoji: "🌸", image: "images/simply-moist.jpg", images: ["images/simply-moist.jpg"], badge: "", inStock: true,
    desc: "غسول للجسم بتركيز 5% يوريا لترطيب مكثف.",
    details: "غسول جسم Simply Moist بتركيبة غنية بـ 5% يوريا، بيدّي ترطيب مكثف وبيحسّن مظهر جلد الوزّة.",
    features: ["5% يوريا", "ترطيب مكثف", "يحسّن مظهر جلد الوزّة"],
    specs: [["التركيز", "5% يوريا"], ["العلامة", "My Way"]]
  },
  {
    id: 46, category: "beauty", brand: "My Way", name: "بخاخ الجسم Miniz (مارشميلو - بطيخ - توت)",
    price: 50, oldPrice: 0, emoji: "🌸", image: "images/miniz.jpg", images: ["images/miniz.jpg"], badge: "", inStock: true,
    desc: "بودي سبلاش للبنات بروائح فواكه منعشة.",
    details: "Body Splash للبنات بثلاث روائح: مارشميلو وبطيخ وتوت. عبوات صغيرة ملونة سهلة تتشال في الشنطة.",
    features: ["3 روائح: مارشميلو - بطيخ - توت", "عبوة بخاخ صغيرة", "سهل يتشال في الشنطة"],
    specs: [["العلامة", "My Way"], ["النوع", "Body Splash"]]
  },
  {
    id: 47, category: "cleaning", brand: "My Way", name: "اللهلوبة بالليمون",
    price: 100, oldPrice: 0, emoji: "🧽", image: "images/lahloba.jpg", images: ["images/lahloba.jpg"], badge: "", inStock: true,
    desc: "منظف شديد القوة متعدد الأغراض برائحة الليمون.",
    details: "منظف اللهلوبة برائحة الليمون، شديد القوة ومتعدد الأغراض، يكفي 12 استخدام.",
    features: ["شديد القوة", "متعدد الأغراض", "برائحة الليمون", "12 استخدام"],
    specs: [["الرائحة", "ليمون"], ["النوع", "منظف متعدد الأغراض"]]
  },
  {
    id: 48, category: "cleaning", brand: "My Way", name: "معطر جو Air Touch - أريج الفجر",
    price: 90, oldPrice: 0, emoji: "🧴", image: "images/air-touch.jpg", images: ["images/air-touch.jpg"], badge: "", inStock: true,
    desc: "معطر جو بخاخ برائحة زهور منعشة.",
    details: "معطر الجو Air Touch بعطر أريج الفجر، عبوة بخاخ بزناد وعطر زهري ناعم يملّا المكان.",
    features: ["عطر أريج الفجر", "عبوة بخاخ بزناد", "رائحة زهرية منعشة"],
    specs: [["العلامة", "My Way"], ["النوع", "معطر جو"]]
  },
  {
    id: 49, category: "cleaning", brand: "My Way", name: "باور 7 في 1 - بخاخ منظف",
    price: 80, oldPrice: 0, emoji: "🧽", image: "images/power-7in1.jpg", images: ["images/power-7in1.jpg"], badge: "", inStock: true,
    desc: "بخاخ منظف متعدد الاستخدامات 7 في 1.",
    details: "منظف Power 7 في 1 على شكل بخاخ، لإزالة البقع وتنظيف أكتر من سطح.",
    features: ["7 استخدامات في منتج واحد", "عبوة بخاخ بزناد", "سهل الاستخدام"],
    specs: [["العلامة", "My Way"], ["النوع", "بخاخ منظف"]]
  },
  {
    id: 50, category: "cleaning", brand: "My Way", name: "باور بلس - منظف حمامات",
    price: 100, oldPrice: 0, emoji: "🚽", image: "images/power-plus.jpg", images: ["images/power-plus.jpg"], badge: "", inStock: true,
    desc: "مزيل تكلسات المراحيض بفاعلية أقوى.",
    details: "Power Plus مزيل تكلسات المراحيض، بفاعلية أقوى وعبوة منحنية توصل لتحت الحافة.",
    features: ["مزيل تكلسات", "فاعلية أقوى", "عبوة منحنية", "720 مل"],
    specs: [["العلامة", "My Way"], ["الحجم", "720 مل"]]
  },
  {
    id: 51, category: "cleaning", brand: "My Way", name: "باور جل - منظف غسيل",
    price: 140, oldPrice: 0, emoji: "🧺", image: "images/power-gel.jpg", images: ["images/power-gel.jpg"], badge: "", inStock: true,
    desc: "جل غسيل للملابس بعبوة 950 مل.",
    details: "Power Gel منظف غسيل سائل بعبوة سوداء بمقبض، بحجم 950 مل.",
    features: ["جل غسيل", "عبوة بمقبض", "950 مل"],
    specs: [["العلامة", "My Way"], ["الحجم", "950 مل"]]
  },
  {
    id: 52, category: "cleaning", brand: "My Way", name: "باور مزيل البقع الفوري",
    price: 100, oldPrice: 0, emoji: "🧽", image: "images/power-stain.jpg", images: ["images/power-stain.jpg"], badge: "", inStock: true,
    desc: "بخاخ مزيل للبقع بشكل فوري.",
    details: "Power مزيل البقع الفوري على شكل بخاخ صغير، مناسب لمعالجة البقع على الهدوم.",
    features: ["مفعول فوري", "عبوة بخاخ صغيرة", "للبقع على الملابس"],
    specs: [["العلامة", "My Way"], ["النوع", "مزيل بقع"]]
  },
  {
    id: 53, category: "beauty", brand: "My Way", name: "بيلا - بلسم شفايف (Cherry)",
    price: 50, oldPrice: 0, emoji: "💄", image: "images/bella-balm.jpg", images: ["images/bella-balm.jpg"], badge: "", inStock: true,
    desc: "بلسم شفايف بنكهة الكرز.",
    details: "Bella بلسم شفايف بعبوة برطمان صغيرة بنكهة الكرز، لترطيب الشفايف.",
    features: ["نكهة الكرز", "عبوة برطمان", "لترطيب الشفايف"],
    specs: [["العلامة", "My Way"], ["النوع", "بلسم شفايف"]]
  },
  {
    id: 54, category: "beauty", brand: "My Way", name: "بيلا - مرطب شفايف",
    price: 50, oldPrice: 0, emoji: "💄", image: "images/bella-moist.jpg", images: ["images/bella-moist.jpg"], badge: "", inStock: true,
    desc: "مرطب شفايف بأربع نكهات.",
    details: "Bella مرطب شفايف بتيوب عملي، متوفر بنكهات: علكة وشوكولاتة وفراولة وجوز الهند.",
    features: ["4 نكهات: علكة - شوكولاتة - فراولة - جوز الهند", "تيوب عملي", "لترطيب الشفايف"],
    specs: [["العلامة", "My Way"], ["النوع", "مرطب شفايف"]]
  },
  {
    id: 55, category: "cleaning", brand: "My Way", name: "جل منظف لغسالة الأطباق - Bright",
    price: 180, oldPrice: 0, emoji: "🍋", image: "images/bright-dish.jpg", images: ["images/bright-dish.jpg"], badge: "", inStock: true,
    desc: "جل منظف لغسالات الأطباق 3 في 1 برائحة الليمون.",
    details: "Bright All in 1 Max جل منظف لغسالات الأطباق، 3 في 1 برائحة الليمون، بعبوة 600 مل.",
    features: ["3 في 1", "برائحة الليمون", "600 مل", "مخصوص لغسالات الأطباق"],
    specs: [["العلامة", "My Way"], ["الحجم", "600 مل"], ["الرائحة", "ليمون"]]
  },
  {
    id: 56, category: "cleaning", brand: "My Way", name: "سوبر كلين (Clean't All)",
    price: 150, oldPrice: 0, emoji: "🧴", image: "images/super-clean.jpg", images: ["images/super-clean.jpg"], badge: "", inStock: true,
    desc: "منظف ومطهر عام مركز متعدد الأغراض.",
    details: "Super Clean't All منظف ومطهر عام مركز مضاد للبكتيريا ومتعدد الأغراض، عبوة 500 مل.",
    features: ["مركز ومتعدد الأغراض", "مضاد للبكتيريا", "500 مل"],
    specs: [["العلامة", "My Way"], ["الحجم", "500 مل"]]
  },
  {
    id: 57, category: "cleaning", brand: "My Way", name: "سيكريت جاردن - حلم السعادة",
    price: 150, oldPrice: 0, emoji: "🌸", image: "images/secret.jpg", images: ["images/secret.jpg"], badge: "", inStock: true,
    desc: "معطر منزلي متعدد الأغراض بفقاعات العطور.",
    details: "Secret Garden حلم السعادة معطر منزلي متعدد الأغراض بفقاعات العطور، لتعطير أرضيات وأسطح البيت.",
    features: ["معطر منزلي متعدد الأغراض", "بفقاعات العطور", "رائحة زهرية فاخرة"],
    specs: [["العلامة", "My Way"], ["النوع", "معطر منزلي"]]
  },
  {
    id: 58, category: "cleaning", brand: "My Way", name: "غسول الصحون بالليمون - Clean",
    price: 120, oldPrice: 0, emoji: "🍋", image: "images/clean-dish.jpg", images: ["images/clean-dish.jpg"], badge: "", inStock: true,
    desc: "سائل غسيل الصحون برائحة الليمون.",
    details: "Clean سائل غسيل الصحون بلمعة الليمون، فعال على الدهون وجميع الأواني.",
    features: ["برائحة الليمون", "يزيل الدهون", "فعال على جميع الأواني"],
    specs: [["العلامة", "My Way"], ["الرائحة", "ليمون"]]
  },
  {
    id: 59, category: "beauty", brand: "My Way", name: "كريم Aqua Boost - جل كريم مرطب للوجه",
    price: 60, oldPrice: 110, emoji: "💧", image: "images/aqua-cream.jpg", images: ["images/aqua-cream.jpg"], badge: "خصم 50 ج", inStock: true,
    desc: "جل كريم مرطب للوجه لتعزيز ترطيب البشرة. عليه خصم 50 جنيه.",
    details: "Aqua Boost Hydrating Gel Cream جل كريم مرطب للوجه بتركيبة مائية خفيفة بيعزز ترطيب البشرة. السعر الأصلي 110 جنيه وعليه خصم 50 جنيه.",
    features: ["جل كريم مرطب للوجه", "يعزز ترطيب البشرة", "ملمس خفيف", "خصم 50 جنيه"],
    specs: [["العلامة", "My Way"], ["النوع", "جل كريم للوجه"]]
  },
  {
    id: 60, category: "cleaning", brand: "My Way", name: "كلين - منظف ولمّع الإستانلس ستيل",
    price: 65, oldPrice: 0, emoji: "✨", image: "images/clean-steel.jpg", images: ["images/clean-steel.jpg"], badge: "", inStock: true,
    desc: "منظف ولمّع للأسطح المصنوعة من الإستانلس ستيل.",
    details: "Clean منظف ولمّع الإستانلس ستيل للأحواض والحلل والأسطح المعدنية، عبوة 160 مل.",
    features: ["ينظف ويلمّع", "للأحواض والحلل", "160 مل"],
    specs: [["العلامة", "My Way"], ["الحجم", "160 مل"]]
  },
  {
    id: 61, category: "cleaning", brand: "My Way", name: "كلين - سبراي منظف الثلاجات والميكروويف",
    price: 75, oldPrice: 0, emoji: "🧽", image: "images/clean-fridge.jpg", images: ["images/clean-fridge.jpg"], badge: "", inStock: true,
    desc: "سبراي منظف للثلاجات والميكروويف.",
    details: "Clean سبراي منظف للثلاجات والميكروويف بعبوة بزناد سهلة الاستخدام.",
    features: ["للثلاجات والميكروويف", "عبوة بزناد", "سهل الاستخدام"],
    specs: [["العلامة", "My Way"], ["النوع", "سبراي منظف"]]
  },
  {
    id: 62, category: "cleaning", brand: "My Way", name: "كلين - منظف ولمّع الأحذية الرياضية",
    price: 40, oldPrice: 0, emoji: "👟", image: "images/clean-shoes.jpg", images: ["images/clean-shoes.jpg"], badge: "", inStock: true,
    desc: "منظف ولمّع للأحذية الرياضية بكل الألوان.",
    details: "Clean منظف ولمّع للأحذية الرياضية لجميع الألوان، عبوة بخاخ صغيرة.",
    features: ["لجميع الألوان", "عبوة بخاخ صغيرة", "للأحذية الرياضية"],
    specs: [["العلامة", "My Way"], ["النوع", "منظف أحذية"]]
  },
  {
    id: 63, category: "cleaning", brand: "My Way", name: "كلين - منظف المفروشات والستائر",
    price: 70, oldPrice: 0, emoji: "🛋️", image: "images/clean-curtain.jpg", images: ["images/clean-curtain.jpg"], badge: "", inStock: true,
    desc: "منظف للمفروشات والستائر بدون رغوة.",
    details: "Clean منظف المفروشات والستائر بدون رغوة.",
    features: ["للمفروشات والستائر", "بدون رغوة"],
    specs: [["العلامة", "My Way"], ["النوع", "منظف مفروشات"]]
  },
  {
    id: 64, category: "cleaning", brand: "My Way", name: "كلين - شامبو منظف ومزيل بقع السجاد",
    price: 80, oldPrice: 0, emoji: "🧽", image: "images/clean-carpet.jpg", images: ["images/clean-carpet.jpg"], badge: "", inStock: true,
    desc: "شامبو لتنظيف السجاد وإزالة البقع.",
    details: "Clean شامبو منظف ومزيل لبقع السجاد، أكتر فاعلية، عبوة 550 مل.",
    features: ["ينظف السجاد", "يزيل البقع", "أكتر فاعلية", "550 مل"],
    specs: [["العلامة", "My Way"], ["الحجم", "550 مل"]]
  },
  {
    id: 65, category: "beauty", brand: "My Way", name: "ديليكيت B3 - كريم توحيد لون البشرة",
    price: 80, oldPrice: 120, emoji: "🌸", image: "images/delicate.jpg", images: ["images/delicate.jpg"], badge: "خصم 40 ج", inStock: true,
    desc: "كريم لتوحيد لون البشرة وواقي من أشعة الشمس فوق البنفسجية.",
    details: "Delicate Even Tone كريم غني بفيتامين B3 لتوحيد لون البشرة، وواقي من أشعة الشمس فوق البنفسجية.",
    features: ["غني بفيتامين B3", "يوحّد لون البشرة", "واقي من أشعة الشمس فوق البنفسجية"],
    specs: [["العلامة", "My Way"], ["المكوّن", "فيتامين B3"]]
  },
  {
    id: 66, category: "beauty", brand: "My Way", name: "دلكة - سكراب للجسم Soft Skin",
    price: 130, oldPrice: 150, emoji: "🌸", image: "images/dolka.jpg", images: ["images/dolka.jpg"], badge: "خصم 20 ج", inStock: true,
    desc: "سكراب للجسم بزبدة الشيا، عبوة 250 جم.",
    details: "Soft Skin دلكة سكراب للجسم بزبدة الشيا، عبوة 250 جم بتصميم مزخرف مميز.",
    features: ["بزبدة الشيا", "سكراب للجسم", "250 جم"],
    specs: [["العلامة", "Soft Skin (My Way)"], ["الوزن", "250 جم"]]
  },
  {
    id: 67, category: "beauty", brand: "My Way", name: "كريم اليد والجسم Soft Skin - Magic Belle",
    price: 35, oldPrice: 45, emoji: "🌸", image: "images/softskin-magic.jpg", images: ["images/softskin-magic.jpg"], badge: "خصم 10 ج", inStock: true,
    desc: "كريم يومي لليد والجسم لترطيب وتنعيم البشرة.",
    details: "Soft Skin Hand & Body Cream بعطر Magic Belle، كريم يومي لليد والجسم لترطيب وتنعيم البشرة بزبدة الشيا والكاكاو.",
    features: ["ترطيب وتنعيم البشرة", "بزبدة الشيا والكاكاو", "للاستخدام اليومي"],
    specs: [["العلامة", "Soft Skin (My Way)"], ["العطر", "Magic Belle"]]
  },
  {
    id: 68, category: "beauty", brand: "My Way", name: "كريم اليد والجسم Soft Skin - Wild Vanilla Berries",
    price: 35, oldPrice: 45, emoji: "🌸", image: "images/softskin-vanilla.jpg", images: ["images/softskin-vanilla.jpg"], badge: "خصم 10 ج", inStock: true,
    desc: "كريم يومي لليد والجسم لترطيب وتنعيم البشرة.",
    details: "Soft Skin Hand & Body Cream بعطر Wild Vanilla Berries (فانيليا وتوت)، لترطيب وتنعيم البشرة بزبدة الشيا والكاكاو.",
    features: ["ترطيب وتنعيم البشرة", "بزبدة الشيا والكاكاو", "للاستخدام اليومي"],
    specs: [["العلامة", "Soft Skin (My Way)"], ["العطر", "فانيليا وتوت"]]
  },
  {
    id: 69, category: "cleaning", brand: "My Way", name: "باور جل - مضاد للبكتيريا برائحة اللافندر",
    price: 101, oldPrice: 131, emoji: "🧺", image: "images/power-lavender.jpg", images: ["images/power-lavender.jpg"], badge: "خصم 30 ج", inStock: true,
    desc: "منظف للملابس السوداء والألوان الداكنة والجينز، مضاد للبكتيريا.",
    details: "Power Gel منظف للملابس السوداء والألوان الداكنة والجينز للغسالات الأوتوماتيك والغسيل اليدوي، مضاد للبكتيريا برائحة اللافندر.",
    features: ["للملابس السوداء والداكنة والجينز", "للغسالات الأوتوماتيك واليدوي", "مضاد للبكتيريا", "برائحة اللافندر"],
    specs: [["العلامة", "My Way"], ["الرائحة", "لافندر"]]
  },
  {
    id: 70, category: "cleaning", brand: "My Way", name: "باور - مذيب الحروق والدهون",
    price: 90, oldPrice: 110, emoji: "🔥", image: "images/burn-remover.jpg", images: ["images/burn-remover.jpg"], badge: "خصم 20 ج", inStock: true,
    desc: "بخاخ مذيب للحروق والدهون، عبوة 480 مل.",
    details: "Power مذيب الحروق والدهون بخاخ أكتر قوة، مناسب للأفران والبوتاجازات، عبوة 480 مل.",
    features: ["أكتر قوة", "عبوة بخاخ بزناد", "480 مل"],
    specs: [["العلامة", "My Way"], ["الحجم", "480 مل"]]
  },
  {
    id: 71, category: "cleaning", brand: "My Way", name: "كلين - منظف ولمّع ومعطر (برتقال)",
    price: 90, oldPrice: 110, emoji: "✨", image: "images/clean-polish.jpg", images: ["images/clean-polish.jpg"], badge: "خصم 20 ج", inStock: true,
    desc: "منظف ولمّع ومعطر للأثاث الخشبي والجلود وتابلوهات السيارات.",
    details: "Clean منظف ولمّع ومعطر برائحة البرتقال، لجميع أنواع الأثاث الخشبي والجلود وتابلوهات السيارات.",
    features: ["للأثاث الخشبي", "للجلود", "لتابلوهات السيارات", "برائحة البرتقال"],
    specs: [["العلامة", "My Way"], ["الرائحة", "برتقال"]]
  },
  {
    id: 72, category: "cleaning", brand: "My Way", name: "كلين - منظف ومطهر الخضروات والفواكه",
    price: 60, oldPrice: 80, emoji: "🥦", image: "images/clean-veg.jpg", images: ["images/clean-veg.jpg"], badge: "خصم 20 ج", inStock: true,
    desc: "مطهر ومنظف للخضروات والفواكه.",
    details: "Clean مطهر ومنظف للخضروات والفواكه بحماية فعالة من الجراثيم.",
    features: ["للخضروات والفواكه", "حماية فعالة من الجراثيم"],
    specs: [["العلامة", "My Way"], ["النوع", "مطهر ومنظف"]]
  },
  {
    id: 73, category: "cleaning", brand: "My Way", name: "برايت 5 في 1 - منظف ومطهر بالليمون",
    price: 62, oldPrice: 90, emoji: "🍋", image: "images/bright-5in1.jpg", images: ["images/bright-5in1.jpg"], badge: "خصم 28 ج", inStock: true,
    desc: "منظف ومطهر متعدد الاستخدامات برائحة الليمون، عبوة 660 مل.",
    details: "Bright 5 في 1 منظف ومطهر متعدد الاستخدامات بلمعة تدوم طويلاً وبرائحة الليمون، عبوة 660 مل.",
    features: ["5 في 1", "لمعة تدوم طويلاً", "برائحة الليمون", "660 مل"],
    specs: [["العلامة", "My Way"], ["الحجم", "660 مل"]]
  },
  // ---- منتجات البقالة ----
  // supplier: المورّد. دلوقتي كل البقالة من ملاذ ("malath"). لما ييجي مورّد تاني اكتب اسمه هنا وهيتميّز عن منتجات ملاذ.
  // صفحة البقالة في كلو وقسم "منتجات البقالة" في ملاذ بيعرضوا نفس المنتجات (اللي supplier بتاعها "malath" أو فاضي).
  // المنتجين المؤقتين (901 و902) اتشالوا. المنتجات الحقيقية بتتضاف من صور عمرو.
  {
    id: 911, category: "grocery", gsec: "pulses", supplier: "malath", brand: "الملكة", name: "مكرونة الملكة قلم (بيني)",
    price: 17.50, oldPrice: 0, emoji: "🍝", image: "images/grocery/maleka-penne-1kg.jpg", images: ["images/grocery/maleka-penne-1kg.jpg", "images/grocery/maleka-penne-400g.jpg"], badge: "", inStock: true,
    variants: [{ label: "400 جم", price: 17.50 }, { label: "1 كجم", price: 36.50 }],
    desc: "مكرونة قلم من الملكة، مابتعتجنش وبتحافظ على قوامها بعد السلق.",
    details: "مكرونة الملكة قلم (بيني) معمولة من قمح فاخر. الحبة الرفيعة المائلة بتمسك الصوص كويس، ومابتلزقش بعد السلق، ومناسبة للبشاميل والصوص الأحمر والسلطات.",
    features: ["من قمح فاخر", "مابتعتجنش بعد السلق", "تحافظ على قوامها"],
    specs: [["العلامة", "الملكة"], ["النوع", "قلم / بيني"]]
  },
  {
    id: 912, category: "grocery", gsec: "pulses", supplier: "malath", brand: "الملكة", name: "مكرونة الملكة خواتم كبيرة",
    price: 17.50, oldPrice: 0, emoji: "🍝", image: "images/grocery/maleka-bigrings-1kg.jpg", images: ["images/grocery/maleka-bigrings-1kg.jpg"], badge: "", inStock: true,
    variants: [{ label: "400 جم", price: 17.50 }, { label: "1 كجم", price: 36.50 }],
    desc: "مكرونة خواتم كبيرة من الملكة، حبة سميكة بتشيل الصوص جواها.",
    details: "مكرونة الملكة خواتم كبيرة، الحبة الواسعة بتشيل الصوص واللحمة المفرومة جواها، ومناسبة للبشاميل والفرن.",
    features: ["خواتم كبيرة", "بتشيل الصوص جواها", "مناسبة للفرن"],
    specs: [["العلامة", "الملكة"], ["النوع", "خواتم كبيرة"]]
  },
  {
    id: 913, category: "grocery", gsec: "pulses", supplier: "malath", brand: "الملكة", name: "مكرونة الملكة مرمرية (خواتم صغيرة)",
    price: 17.50, oldPrice: 0, emoji: "🍝", image: "images/grocery/maleka-smallrings-400g.jpg", images: ["images/grocery/maleka-smallrings-400g.jpg"], badge: "", inStock: true,
    variants: [{ label: "400 جم", price: 17.50 }],
    desc: "مكرونة مرمرية صغيرة من الملكة، مناسبة للشوربة والسلطات.",
    details: "مكرونة الملكة مرمرية (خواتم صغيرة) بتستوي بسرعة، ومناسبة للشوربة والسلطات وأطباق الأطفال.",
    features: ["حبة صغيرة", "بتستوي بسرعة", "مناسبة للشوربة"],
    specs: [["العلامة", "الملكة"], ["النوع", "مرمرية / خواتم صغيرة"]]
  },
  {
    id: 914, category: "grocery", gsec: "pulses", supplier: "malath", brand: "الملكة", name: "شعرية الملكة",
    price: 36.50, oldPrice: 0, emoji: "🍜", image: "images/grocery/maleka-verm-1kg.jpg", images: ["images/grocery/maleka-verm-1kg.jpg"], badge: "", inStock: true,
    variants: [{ label: "1 كجم", price: 36.50 }],
    desc: "شعرية الملكة للشوربة والأرز بالشعرية.",
    details: "شعرية الملكة الرفيعة بتتحمّر بسرعة وبتدي طعم حلو للشوربة والأرز بالشعرية.",
    features: ["شعرية رفيعة", "بتتحمّر بسرعة"],
    specs: [["العلامة", "الملكة"], ["النوع", "شعرية"]]
  },
  {
    id: 915, category: "grocery", gsec: "pulses", supplier: "malath", brand: "الملكة", name: "لسان عصفور الملكة",
    price: 17.50, oldPrice: 0, emoji: "🍚", image: "images/grocery/maleka-risoni-400g.jpg", images: ["images/grocery/maleka-risoni-400g.jpg"], badge: "", inStock: true, hideVariantWord: true,
    variants: [{ label: "400 جم", price: 17.50 }],
    desc: "لسان عصفور الملكة للشوربة والأرز.",
    details: "لسان عصفور الملكة، حبة صغيرة بتستوي بسرعة ومناسبة للشوربة والمعكرونة بالبشاميل.",
    features: ["حبة صغيرة", "مناسب للشوربة"],
    specs: [["العلامة", "الملكة"], ["النوع", "لسان عصفور"]]
  },
  {
    id: 1240, category: "grocery", gsec: "pulses", supplier: "malath", brand: "الملكة", name: "مكرونة الملكة لازانيا",
    price: 30.50, oldPrice: 0, emoji: "🍝", image: "images/grocery/maleka-lasagna-400g.jpg", images: ["images/grocery/maleka-lasagna-400g.jpg"], badge: "", inStock: true, hideVariantWord: true,
    variants: [{ label: "400 جم", price: 30.50 }],
    desc: "لازانيا الملكة للفرن والبشاميل.",
    details: "شرايح لازانيا من الملكة بتتشرب الصوص كويس وبتطلع مستوية من غير ما تلزق، ومناسبة للازانيا بالبشاميل واللحمة.",
    features: ["شرايح لازانيا", "مناسبة للفرن والبشاميل"],
    specs: [["العلامة", "الملكة"], ["النوع", "لازانيا"]]
  },
  {
    id: 916, category: "grocery", gsec: "drinks", supplier: "malath", brand: "العروسة", name: "شاي العروسة",
    price: 10, oldPrice: 0, emoji: "🍵", image: "images/grocery/arosa-tea-250g.jpg", images: ["images/grocery/arosa-tea-250g.jpg", "images/grocery/arosa-tea-100g.jpg", "images/grocery/arosa-tea-40g.jpg"], badge: "", inStock: true, hideVariantWord: true,
    variants: [{ label: "40 جم", price: 10 }, { label: "100 جم", price: 25 }, { label: "250 جم", price: 55 }],
    desc: "شاي العروسة الأسود، نكهة قوية ومحبوب في البيوت المصرية.",
    details: "شاي العروسة من أقدم أنواع الشاي المصري. نكهة قوية وغلظة مناسبة للكوبايات الكتير وللضيوف.",
    features: ["شاي مصري", "نكهة قوية", "أكتر من حجم"],
    specs: [["العلامة", "العروسة"], ["النوع", "شاي أسود"]]
  },
  {
    id: 917, category: "grocery", gsec: "pulses", supplier: "malath", brand: "الساعة", name: "أرز الساعة مصري أبيض",
    price: 38, oldPrice: 0, emoji: "🍚", image: "images/grocery/saa-rice-1kg.jpg", images: ["images/grocery/saa-rice-1kg.jpg"], badge: "", inStock: true,
    variants: [{ label: "1 كجم", price: 38 }, { label: "5 كجم", price: 175 }],
    desc: "أرز مصري أبيض من الساعة، حبة طويلة وبيتفلفل حلو.",
    details: "أرز الساعة المصري الأبيض، حبة طويلة بتستوي حبة حبة وبتطلع مفلفلة، ومناسب للكشري والمحشي والأرز باللبن.",
    features: ["أرز مصري", "حبة طويلة", "بيتفلفل"],
    specs: [["العلامة", "الساعة"], ["النوع", "أرز مصري أبيض"]]
  },
  {
    id: 918, category: "grocery", gsec: "drinks", supplier: "malath", brand: "نسكافيه", name: "نسكافيه 3 في 1 كلاسيك",
    price: 7, oldPrice: 0, emoji: "☕", image: "images/grocery/nescafe-3in1-sachet.jpg", images: ["images/grocery/nescafe-3in1-sachet.jpg"], badge: "", inStock: true,
    variants: [{ label: "ساشيت", price: 7 }, { label: "علبة 24 ساشيت", price: 145 }],
    desc: "نسكافيه 3 في 1 كلاسيك، قهوة باللبن والسكر في كيس واحد.",
    details: "نسكافيه 3 في 1 كلاسيك: قهوة سريعة الذوبان مع لبن بودرة وسكر في ساشيت واحد. كوباية في دقيقة.",
    features: ["3 في 1", "سريع التحضير"],
    specs: [["العلامة", "نسكافيه"], ["النوع", "3 في 1 كلاسيك"]]
  },
  {
    id: 919, category: "grocery", gsec: "drinks", supplier: "malath", brand: "نسكافيه", name: "نسكافيه 3 في 1 أوريجينال",
    price: 7, oldPrice: 0, emoji: "☕", image: "images/grocery/nescafe-3in1-original-sachet.jpg", images: ["images/grocery/nescafe-3in1-original-sachet.jpg"], badge: "", inStock: true,
    variants: [{ label: "ساشيت", price: 7 }, { label: "علبة 24 ساشيت", price: 145 }],
    desc: "نسكافيه 3 في 1 أوريجينال، الطعم الغني الأصلي.",
    details: "نسكافيه 3 في 1 أوريجينال بطعم غني وكريمي، ساشيت واحد بيعمل كوباية كاملة.",
    features: ["3 في 1", "طعم غني"],
    specs: [["العلامة", "نسكافيه"], ["النوع", "3 في 1 أوريجينال"]]
  },
  {
    id: 920, category: "grocery", gsec: "drinks", supplier: "malath", brand: "نسكافيه", name: "نسكافيه 3 في 1 ميلكي",
    price: 8, oldPrice: 0, emoji: "☕", image: "images/grocery/nescafe-3in1-milky-sachet.jpg", images: ["images/grocery/nescafe-3in1-milky-sachet.jpg"], badge: "", inStock: true,
    variants: [{ label: "ساشيت", price: 8 }, { label: "علبة 24 ساشيت", price: 160 }],
    desc: "نسكافيه 3 في 1 ميلكي، طعم لبن أكتر.",
    details: "نسكافيه 3 في 1 ميلكي بطعم لبن أكتر وكريمي، مناسب اللي بيحب القهوة الخفيفة.",
    features: ["3 في 1", "طعم لبن"],
    specs: [["العلامة", "نسكافيه"], ["النوع", "3 في 1 ميلكي"]]
  },
  {
    id: 921, category: "grocery", gsec: "drinks", supplier: "malath", brand: "نسكافيه", name: "نسكافيه 3 في 1 شوكولاتة",
    price: 8, oldPrice: 0, emoji: "☕", image: "images/grocery/nescafe-3in1-chocolate-sachet.jpg", images: ["images/grocery/nescafe-3in1-chocolate-sachet.jpg"], badge: "", inStock: true,
    variants: [{ label: "ساشيت", price: 8 }, { label: "علبة 24 ساشيت", price: 160 }],
    desc: "نسكافيه 3 في 1 بطعم الشوكولاتة.",
    details: "نسكافيه 3 في 1 شوكولاتة: قهوة باللبن والشوكولاتة في ساشيت واحد.",
    features: ["3 في 1", "طعم شوكولاتة"],
    specs: [["العلامة", "نسكافيه"], ["النوع", "3 في 1 شوكولاتة"]]
  },
  {
    id: 922, category: "grocery", gsec: "drinks", supplier: "malath", brand: "نسكافيه", name: "نسكافيه كابتشينو",
    price: 12, oldPrice: 0, emoji: "☕", image: "images/grocery/nescafe-cappuccino-sachet.jpg", images: ["images/grocery/nescafe-cappuccino-sachet.jpg"], badge: "", inStock: true,
    variants: [{ label: "ساشيت", price: 12 }, { label: "علبة 10 ساشيت", price: 110 }],
    desc: "نسكافيه كابتشينو برغوة على الوش.",
    details: "نسكافيه كابتشينو ساشيت واحد بيديك كوباية برغوة كريمي على الوش من غير ماكينة.",
    features: ["كابتشينو", "برغوة"],
    specs: [["العلامة", "نسكافيه"], ["النوع", "كابتشينو"]]
  },
  {
    id: 923, category: "grocery", gsec: "drinks", supplier: "malath", brand: "نسكافيه", name: "نسكافيه كلاسيك",
    price: 6, oldPrice: 0, emoji: "☕", image: "images/grocery/nescafe-classic-sachet.jpg", images: ["images/grocery/nescafe-classic-sachet.jpg"], badge: "", inStock: true,
    variants: [{ label: "ساشيت 1.8 جم", price: 6 }, { label: "برطمان 50 جم", price: 95 }, { label: "برطمان 100 جم", price: 178 }],
    desc: "نسكافيه كلاسيك، قهوة سادة من غير سكر ولا لبن.",
    details: "نسكافيه كلاسيك قهوة سريعة الذوبان بطعم قوي. تحطها في كوباية ماية سخنة أو لبن وتقلب.",
    features: ["قهوة سادة", "سريعة الذوبان"],
    specs: [["العلامة", "نسكافيه"], ["النوع", "كلاسيك"]]
  },
  {
    id: 924, category: "grocery", gsec: "drinks", supplier: "malath", brand: "بونجورنو", name: "بونجورنو كوفي ميكس",
    price: 7, oldPrice: 0, emoji: "☕", image: "images/grocery/bonjorno-coffee-mix.jpg", images: ["images/grocery/bonjorno-coffee-mix.jpg"], badge: "", inStock: true,
    variants: [{ label: "ساشيت", price: 7 }, { label: "علبة 12 ساشيت", price: 75 }],
    desc: "بونجورنو كوفي ميكس، قهوة باللبن جاهزة.",
    details: "بونجورنو كوفي ميكس: قهوة باللبن الكريمي في ساشيت، بتتحضر بكوباية ماية سخنة.",
    features: ["كوفي ميكس", "باللبن"],
    specs: [["العلامة", "بونجورنو"], ["النوع", "كوفي ميكس"]]
  },
  {
    id: 925, category: "grocery", gsec: "food", supplier: "malath", brand: "عبور لاند", name: "جبنة فيتا عبور لاند",
    price: 35, oldPrice: 0, emoji: "🧀", image: "images/grocery/obour-feta-250g.jpg", images: ["images/grocery/obour-feta-250g.jpg"], badge: "", inStock: true,
    variants: [{ label: "250 جم", price: 35 }, { label: "500 جم", price: 65 }],
    desc: "جبنة فيتا عبور لاند، مالحة وطرية وبتتقطع حلو.",
    details: "جبنة فيتا عبور لاند بيضاء طرية بطعم مالح متوازن، مناسبة للفطار والسلطات والساندوتشات.",
    features: ["جبنة فيتا", "طعم البيئة الأصلية"],
    specs: [["العلامة", "عبور لاند"], ["النوع", "جبنة فيتا"]]
  },
  // ---- بقالة الدفعة التانية (PDF كانفا، ديسمبر 2026): priceEst:true = السعر تقديري ولازم يتراجع من لوحة الطلبات (المنتجات). ID من 926 ----
  {
    id: 926, category: "grocery", gsec: "cooking", supplier: "malath", brand: "بونو", name: "ملح بونو", priceEst: true,
    price: 8, oldPrice: 0, emoji: "🧂", image: "images/grocery/bono-salt.jpg", images: ["images/grocery/bono-salt.jpg"], badge: "", inStock: true,
    desc: "ملح طعام مكرر يودي ناعم من بونو.",
    details: "ملح طعام مكرر يودي ناعم من بونو.",
    features: [],
    specs: [["العلامة", "بونو"]]
  },
  {
    id: 927, category: "grocery", gsec: "cooking", supplier: "malath", brand: "الخير", name: "ملح الخير", priceEst: true,
    price: 8, oldPrice: 0, emoji: "🧂", image: "images/grocery/alkhair-salt.jpg", images: ["images/grocery/alkhair-salt.jpg"], badge: "", inStock: true,
    desc: "ملح طعام مكرر يودي ناعم من الخير.",
    details: "ملح طعام مكرر يودي ناعم من الخير.",
    features: [],
    specs: [["العلامة", "الخير"]]
  },
  {
    id: 928, category: "grocery", gsec: "cooking", supplier: "malath", name: "زيت الممتاز", priceEst: true,
    price: 75, oldPrice: 0, emoji: "🫒", image: "images/grocery/mumtaz-oil.jpg", images: ["images/grocery/mumtaz-oil.jpg"], badge: "", inStock: true,
    desc: "زيت الممتاز للطبخ والقلي.",
    details: "زيت الممتاز للطبخ والقلي — زيت نباتي للاستخدام اليومي في المطبخ. (الشركة بتعمل المنتج ده لوحده، فمفيش براند، وكل تفاصيله هنا.)",
    features: ["مناسب للقلي والطبخ", "زيت نباتي للاستخدام اليومي"],
    specs: [["النوع", "زيت طبخ وقلي"], ["الاستخدام", "القلي والطبخ اليومي"]]
  },
  {
    id: 929, category: "grocery", gsec: "cooking", supplier: "malath", brand: "هدية", name: "زيت هدية", priceEst: true,
    price: 70, oldPrice: 0, emoji: "🫒", image: "images/grocery/hadia-oil.jpg", images: ["images/grocery/hadia-oil.jpg"], badge: "", inStock: true,
    desc: "زيت للطبخ والقلي من هدية.",
    details: "زيت للطبخ والقلي من هدية.",
    features: [],
    specs: [["العلامة", "هدية"]]
  },
  {
    id: 930, category: "grocery", gsec: "cooking", supplier: "malath", brand: "حلوة", name: "زيت حلوة", priceEst: true,
    price: 70, oldPrice: 0, emoji: "🫒", image: "images/grocery/halawa-oil.jpg", images: ["images/grocery/halawa-oil.jpg"], badge: "", inStock: true,
    desc: "زيت للقلي والطبخ من حلوة.",
    details: "زيت للقلي والطبخ من حلوة.",
    features: [],
    specs: [["العلامة", "حلوة"]]
  },
  {
    id: 931, category: "grocery", gsec: "cooking", supplier: "malath", brand: "هارفست", name: "صلصة هارفست", priceEst: true,
    price: 6, oldPrice: 0, emoji: "🍅", image: "images/grocery/harvest-tomato-paste.jpg", images: ["images/grocery/harvest-tomato-paste.jpg"], badge: "", inStock: true,
    desc: "صلصة بيوريه طماطم من هارفست، من غير مواد حافظة.",
    details: "صلصة بيوريه طماطم من هارفست، من غير مواد حافظة.",
    features: [],
    specs: [["العلامة", "هارفست"]]
  },
  {
    id: 932, category: "grocery", gsec: "cooking", supplier: "malath", brand: "هاينز", name: "صلصة هاينز", priceEst: true,
    price: 8, oldPrice: 0, emoji: "🍅", image: "images/grocery/heinz-tomato-paste.jpg", images: ["images/grocery/heinz-tomato-paste.jpg"], badge: "", inStock: true,
    desc: "صلصة طماطم من هاينز.",
    details: "صلصة طماطم من هاينز.",
    features: [],
    specs: [["العلامة", "هاينز"]]
  },
  {
    id: 933, category: "grocery", gsec: "home", supplier: "malath", brand: "فاين", name: "مناديل فاين فلافي", priceEst: true,
    price: 10, oldPrice: 0, emoji: "🧻", image: "images/grocery/fine-tissues.jpg", images: ["images/grocery/fine-tissues.jpg"], badge: "", inStock: true,
    desc: "10 مناديل معطرة ومعقمة 3 طبقات.",
    details: "10 مناديل معطرة ومعقمة 3 طبقات.",
    features: [],
    specs: [["العلامة", "فاين"]]
  },
  {
    id: 935, category: "grocery", gsec: "cooking", supplier: "malath", brand: "البوادي", name: "طحينة البوادي", priceEst: true,
    price: 12, oldPrice: 0, emoji: "🥣", image: "images/grocery/bawadi-tahina.jpg", images: ["images/grocery/bawadi-tahina.jpg"], badge: "", inStock: true,
    desc: "طحينة 100% سمسم مطحون.",
    details: "طحينة 100% سمسم مطحون.",
    features: [],
    specs: [["العلامة", "البوادي"]]
  },
  {
    id: 936, category: "grocery", gsec: "cooking", supplier: "malath", brand: "البوادي", name: "عسل أسود البوادي", priceEst: true,
    price: 45, oldPrice: 0, emoji: "🍯", image: "images/grocery/bawadi-black-honey.jpg", images: ["images/grocery/bawadi-black-honey.jpg"], badge: "", inStock: true,
    desc: "عسل أسود طبيعي من البوادي.",
    details: "عسل أسود طبيعي من البوادي.",
    features: [],
    specs: [["العلامة", "البوادي"]]
  },
  {
    id: 937, category: "grocery", gsec: "food", supplier: "malath", brand: "رودس", name: "جبنة رودس",
    price: 60, oldPrice: 0, emoji: "🧀", image: "images/grocery/rodes-feta.jpg", images: ["images/grocery/rodes-feta.jpg", "images/grocery/rodes-cheddar.jpg"], badge: "", inStock: true,
    variants: [{ label: "فيتا 1 كجم", price: 110, image: "images/grocery/rodes-feta.jpg", est: true }, { label: "شيدر 250 جم", price: 45, image: "images/grocery/rodes-cheddar.jpg", est: true }],
    variantWord: "النوع",
    desc: "جبنة نباتية الدهن من رودس.",
    details: "جبنة نباتية الدهن من رودس.",
    features: [],
    specs: [["العلامة", "رودس"]]
  },
  {
    id: 938, category: "grocery", gsec: "treats", supplier: "malath", brand: "كرانشي", name: "كرانشي سجق حار", priceEst: true,
    price: 10, oldPrice: 0, emoji: "🥔", image: "images/grocery/crunchy-sausage-chips.jpg", images: ["images/grocery/crunchy-sausage-chips.jpg"], badge: "", inStock: true,
    desc: "شيبسي كرانشي بطعم السجق الحار.",
    details: "شيبسي كرانشي بطعم السجق الحار.",
    features: [],
    specs: [["العلامة", "كرانشي"]]
  },
  {
    id: 939, category: "grocery", gsec: "treats", supplier: "malath", brand: "شيبسي", name: "شيبسي",
    price: 10, oldPrice: 0, emoji: "🥔", image: "images/grocery/chipsy-cheese.jpg", images: ["images/grocery/chipsy-cheese.jpg", "images/grocery/chipsy-chili-lime.jpg"], badge: "", inStock: true,
    variants: [{ label: "جبنة متبلة", price: 10, image: "images/grocery/chipsy-cheese.jpg", est: true }, { label: "شطة وليمون", price: 10, image: "images/grocery/chipsy-chili-lime.jpg", est: true }],
    variantWord: "النكهة",
    desc: "شيبسي بالنكهات.",
    details: "شيبسي بالنكهات.",
    features: [],
    specs: [["العلامة", "شيبسي"]]
  },
  {
    id: 940, category: "grocery", gsec: "food", supplier: "malath", brand: "تايجر", name: "تايجر",
    price: 10, oldPrice: 0, emoji: "🥔", image: "images/grocery/tiger-cheese.jpg", images: ["images/grocery/tiger-cheese.jpg", "images/grocery/tiger-chili.jpg"], badge: "", inStock: true,
    variants: [{ label: "جبنة متبلة", price: 10, image: "images/grocery/tiger-cheese.jpg", est: true }, { label: "شطة وفلفل", price: 10, image: "images/grocery/tiger-chili.jpg", est: true }],
    variantWord: "النكهة",
    desc: "شيبس تايجر بالنكهات.",
    details: "شيبس تايجر بالنكهات.",
    features: [],
    specs: [["العلامة", "تايجر"]]
  },
  {
    id: 941, category: "grocery", gsec: "treats", supplier: "malath", brand: "شيتوس", name: "شيتوس",
    price: 10, oldPrice: 0, emoji: "🧀", image: "images/grocery/cheetos-flamin-hot.jpg", images: ["images/grocery/cheetos-flamin-hot.jpg", "images/grocery/cheetos-puffs.jpg"], badge: "", inStock: true,
    variants: [{ label: "كرنشي فلامين هوت", price: 15, image: "images/grocery/cheetos-flamin-hot.jpg", est: true }, { label: "بافس", price: 5, image: "images/grocery/cheetos-puffs.jpg", est: true }],
    variantWord: "النوع",
    desc: "شيتوس بالنكهات.",
    details: "شيتوس بالنكهات.",
    features: [],
    specs: [["العلامة", "شيتوس"]]
  },
  {
    id: 942, category: "grocery", gsec: "treats", supplier: "malath", brand: "بيج شيبس", name: "بيج شيبس",
    price: 10, oldPrice: 0, emoji: "🥔", image: "images/grocery/bigchips-sweet-pepper.jpg", images: ["images/grocery/bigchips-sweet-pepper.jpg", "images/grocery/bigchips-sweet-lime.jpg"], badge: "", inStock: true,
    variants: [{ label: "بالفلفل الحلو", price: 10, image: "images/grocery/bigchips-sweet-pepper.jpg", est: true }, { label: "بالليمون الحلو", price: 10, image: "images/grocery/bigchips-sweet-lime.jpg", est: true }],
    variantWord: "النكهة",
    desc: "بيج شيبس بالنكهات.",
    details: "بيج شيبس بالنكهات.",
    features: [],
    specs: [["العلامة", "بيج شيبس"]]
  },
  {
    id: 943, category: "grocery", gsec: "treats", supplier: "malath", brand: "برينجلز", name: "برينجلز",
    price: 55, oldPrice: 0, emoji: "🥫", image: "images/grocery/pringles-original.jpg", images: ["images/grocery/pringles-original.jpg", "images/grocery/pringles-sour-cream.jpg"], badge: "", inStock: true,
    variants: [{ label: "أوريجنال 165 جم", price: 90, image: "images/grocery/pringles-original.jpg", est: true }, { label: "كريمة وبصل 40 جم", price: 35, image: "images/grocery/pringles-sour-cream.jpg", est: true }],
    variantWord: "النوع",
    desc: "برينجلز بالنكهات.",
    details: "برينجلز بالنكهات.",
    features: [],
    specs: [["العلامة", "برينجلز"]]
  },
  {
    id: 944, category: "grocery", gsec: "drinks", supplier: "malath", brand: "كوكاكولا", name: "كوكاكولا",
    price: 15, oldPrice: 0, emoji: "🥤", image: "images/grocery/coca-cola-330.jpg", images: ["images/grocery/coca-cola-330.jpg"], badge: "", inStock: true,
    variants: [{ label: "علبة 330 مل", price: 15, image: "images/grocery/coca-cola-330.jpg", est: true }],
    variantWord: "الحجم",
    desc: "كوكاكولا أوريجنال تيست.",
    details: "كوكاكولا أوريجنال تيست.",
    features: [],
    specs: [["العلامة", "كوكاكولا"]]
  },
  {
    id: 945, category: "grocery", gsec: "drinks", supplier: "malath", brand: "بيبسي", name: "بيبسي",
    price: 15, oldPrice: 0, emoji: "🥤", image: "images/grocery/pepsi-355.jpg", images: ["images/grocery/pepsi-355.jpg"], badge: "", inStock: true,
    variants: [{ label: "علبة 355 مل", price: 15, image: "images/grocery/pepsi-355.jpg", est: true }],
    variantWord: "الحجم",
    desc: "بيبسي علبة.",
    details: "بيبسي علبة.",
    features: [],
    specs: [["العلامة", "بيبسي"]]
  },
  {
    id: 946, category: "grocery", gsec: "drinks", supplier: "malath", brand: "ريد بول", name: "ريد بول", priceEst: true,
    price: 60, oldPrice: 0, emoji: "⚡", image: "images/grocery/redbull-250.jpg", images: ["images/grocery/redbull-250.jpg"], badge: "", inStock: true,
    desc: "مشروب طاقة ريد بول.",
    details: "مشروب طاقة ريد بول.",
    features: [],
    specs: [["العلامة", "ريد بول"]]
  },
  // ---- بقالة جديدة: من صور عمرو (ديسمبر 2026). الأسعار مبدئية (priceEst) لحد ما تتأكد — ID من 1144 ----
  {
    id: 1144, category: "grocery", gsec: "pulses", supplier: "kollo", brand: "أدم", name: "مكرونة أدم إسباجتي", priceEst: true,
    price: 20, oldPrice: 0, emoji: "🍝", image: "images/grocery/adm-spaghetti-350g.jpg", images: ["images/grocery/adm-spaghetti-350g.jpg"], badge: "", inStock: true,
    desc: "مكرونة إسباجتي من أدم، عبوة 350 جم.",
    details: "مكرونة إسباجتي من أدم، عبوة 350 جم. تنفع للصوص الأحمر والبشاميل والسلطات.",
    features: [],
    specs: [["العلامة", "أدم"], ["الوزن", "350 جم"]]
  },
  {
    id: 1145, category: "grocery", gsec: "home", supplier: "kollo", brand: "سافانا", name: "صابونة سافانا كلاسيك", priceEst: true,
    price: 25, oldPrice: 0, emoji: "🧼", image: "images/grocery/savannah-classic-soap-120g.jpg", images: ["images/grocery/savannah-classic-soap-120g.jpg"], badge: "", inStock: true,
    desc: "صابونة Savannah كلاسيك بيوتي سوب بريحة الزهور، 120 جم.",
    details: "صابونة Savannah كلاسيك بيوتي سوب، عبوة 120 جم (4.23 أونصة).",
    features: [],
    specs: [["العلامة", "Savannah"], ["الوزن", "120 جم"]]
  },
  {
    id: 1146, category: "grocery", gsec: "food", supplier: "kollo", brand: "دولفين", name: "دولفين تونة مفتتة بالفلفل الحار", priceEst: true,
    price: 65, oldPrice: 0, emoji: "🐟", image: "images/grocery/delfin-tuna-hot-pepper.jpg", images: ["images/grocery/delfin-tuna-hot-pepper.jpg"], badge: "", inStock: true,
    desc: "تونة مفتتة بالفلفل الحار من دولفين، في علبة معدنية.",
    details: "تونة مفتتة بالفلفل الحار من دولفين، في علبة معدنية.",
    features: [],
    specs: [["العلامة", "دولفين"], ["النوع", "مفتتة بالفلفل الحار"]]
  },
  {
    id: 1147, category: "grocery", gsec: "food", supplier: "kollo", brand: "دولفين", name: "دولفين تونة مفتتة", priceEst: true,
    price: 60, oldPrice: 0, emoji: "🐟", image: "images/grocery/delfin-tuna-flakes.jpg", images: ["images/grocery/delfin-tuna-flakes.jpg"], badge: "", inStock: true,
    desc: "تونة مفتتة من دولفين، في علبة معدنية.",
    details: "تونة مفتتة من دولفين، في علبة معدنية.",
    features: [],
    specs: [["العلامة", "دولفين"], ["النوع", "مفتتة"]]
  },
  {
    id: 1148, category: "grocery", gsec: "treats", supplier: "kollo", brand: "سنيوريتا", name: "ويندوز سناك جبنة", priceEst: true,
    price: 10, oldPrice: 0, emoji: "🧀", image: "images/grocery/senyorita-windows-cheese.jpg", images: ["images/grocery/senyorita-windows-cheese.jpg"], badge: "", inStock: true,
    desc: "سناك ويندوز بطعم الجبنة من سنيوريتا.",
    details: "سناك ويندوز بطعم الجبنة من سنيوريتا.",
    features: [],
    specs: [["العلامة", "سنيوريتا"], ["الطعم", "جبنة"]]
  },
  {
    id: 1149, category: "grocery", gsec: "food", supplier: "kollo", brand: "إندومي", name: "سوبر ميني نودلز نكهة خضار", priceEst: true,
    price: 10, oldPrice: 0, emoji: "🍜", image: "images/grocery/supermini-noodles-vegetables.jpg", images: ["images/grocery/supermini-noodles-vegetables.jpg"], badge: "", inStock: true,
    desc: "نودلز سريعة التحضير سوبر ميني بنكهة الخضار.",
    details: "نودلز سريعة التحضير سوبر ميني بنكهة الخضار.",
    features: [],
    specs: [["العلامة", "SuperMini"], ["النكهة", "خضار"]]
  },
  {
    id: 1150, category: "grocery", gsec: "food", supplier: "kollo", brand: "بريك", name: "بريك فريش بالخضروات", priceEst: true,
    price: 10, oldPrice: 0, emoji: "🍟", image: "images/grocery/break-fresh-herbs.jpg", images: ["images/grocery/break-fresh-herbs.jpg"], badge: "", inStock: true,
    desc: "شيبس بريك فريش بطعم الخضروات.",
    details: "شيبس بريك فريش بطعم الخضروات.",
    features: [],
    specs: [["العلامة", "Break"], ["الطعم", "خضروات"]]
  },
  {
    id: 1151, category: "grocery", gsec: "cooking", supplier: "kollo", brand: "فاين فودز", name: "مرقة دجاجة", priceEst: true,
    price: 5, oldPrice: 0, emoji: "🍗", image: "images/grocery/makin-chicken-stock.jpg", images: ["images/grocery/makin-chicken-stock.jpg"], badge: "", inStock: true,
    desc: "مرقة دجاجة من فاين فودز.",
    details: "مرقة دجاجة من فاين فودز.",
    features: [],
    specs: [["العلامة", "فاين فودز"], ["النوع", "مرقة دجاجة"]]
  },
  {
    id: 1152, category: "grocery", gsec: "cooking", supplier: "kollo", brand: "ماجي", name: "ماجي مرقة الدجاج", priceEst: true,
    price: 5, oldPrice: 0, emoji: "🍗", image: "images/grocery/maggi-chicken-stock.jpg", images: ["images/grocery/maggi-chicken-stock.jpg"], badge: "", inStock: true,
    desc: "مرقة الدجاج ماجي — طعم وتوفير.",
    details: "مرقة الدجاج ماجي — طعم وتوفير.",
    features: [],
    specs: [["العلامة", "ماجي"], ["النوع", "مرقة دجاج"]]
  },
  {
    id: 1153, category: "grocery", gsec: "cooking", supplier: "kollo", brand: "دريم", name: "دريم فانيليا بالسكر", priceEst: true,
    price: 10, oldPrice: 0, emoji: "🍮", image: "images/grocery/dream-vanilla-sugar.jpg", images: ["images/grocery/dream-vanilla-sugar.jpg"], badge: "", inStock: true,
    desc: "فانيليا بالسكر من دريم.",
    details: "فانيليا بالسكر من دريم، للكيك والحلويات.",
    features: [],
    specs: [["العلامة", "Dream"], ["النوع", "فانيليا بالسكر"]]
  },
  {
    id: 1154, category: "grocery", gsec: "cooking", supplier: "kollo", brand: "الملك", name: "فانيلين الملك بالسكر 1 جم", priceEst: true,
    price: 5, oldPrice: 0, emoji: "🍦", image: "images/grocery/elmelouk-vanillin-1g.jpg", images: ["images/grocery/elmelouk-vanillin-1g.jpg"], badge: "", inStock: true,
    desc: "فانيلين بالسكر من الملك، كيس 1 جم.",
    details: "فانيلين بالسكر من الملك (T&G Elmelouk)، كيس 1 جم.",
    features: [],
    specs: [["العلامة", "الملك T&G"], ["الوزن", "1 جم"]]
  },
  {
    id: 1155, category: "grocery", gsec: "cooking", supplier: "kollo", brand: "روابي", name: "روابي", priceEst: true,
    price: 10, oldPrice: 0, emoji: "🧈", image: "images/grocery/rawaby-sachet.jpg", images: ["images/grocery/rawaby-sachet.jpg"], badge: "", inStock: true,
    desc: "سمنة روابي بطعم فلاحي، 100% غير مهدرج.",
    details: "سمنة روابي — طعم فلاحي و تحدي. 100% غير مهدرج (non-hydrogenated)، الاختيار الأفضل لصحة عيلتك.",
    features: ["100% غير مهدرج"],
    specs: [["العلامة", "روابي"], ["النوع", "سمنة"], ["مهدرج؟", "لأ — 100% غير مهدرج"]]
  },
  // ---- بقالة كير زمان (ديسمبر 2026): 12 ظاهر بأسعار مؤكدة + 27 مخفي لحد ما السعر يتأكد ----
  // سعر كير زمان +1 جنيه، وأي سعر بيخلص .99 بيبقى .50 (عشان الفكة). المخفي: hidden: true.
  {
    id: 1200, category: "grocery", gsec: "food", supplier: "kollo", name: "لبن بخيره",
    price: 25.50, oldPrice: 0, emoji: "🧀", image: "images/grocery/bakhera-milk.jpg", images: ["images/grocery/bakhera-milk.jpg"], badge: "", inStock: true, hideVariantWord: true,
    sizes: [{ label: "500 مل", price: 25.50 }, { label: "1 ك", price: 44.50 }],
    desc: "لبن بخيره",
    details: "لبن بخيره",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1201, category: "grocery", gsec: "treats", supplier: "kollo", name: "اوريو",
    price: 19, oldPrice: 0, emoji: "🍫", image: "images/grocery/oreo.jpg", images: ["images/grocery/oreo.jpg"], badge: "", inStock: true, hideVariantWord: true,
    desc: "اوريو",
    details: "اوريو",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1202, category: "grocery", gsec: "home", supplier: "kollo", name: "كلوريل",
    price: 27.95, oldPrice: 0, emoji: "🧴", image: "images/grocery/clorel.jpg", images: ["images/grocery/clorel.jpg"], badge: "", inStock: true, hideVariantWord: true,
    desc: "كلوريل",
    details: "كلوريل",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1203, category: "grocery", gsec: "food", supplier: "kollo", name: "لانشون حلواني بيف 1 ك",
    price: 378.50, oldPrice: 0, emoji: "🧀", image: "images/grocery/halwany-luncheon-beef.jpg", images: ["images/grocery/halwany-luncheon-beef.jpg"], badge: "", inStock: true, hideVariantWord: true,
    desc: "لانشون حلواني بيف 1 ك",
    details: "لانشون حلواني بيف 1 ك",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1204, category: "grocery", gsec: "drinks", supplier: "kollo", name: "فانتا برتقال",
    price: 12.75, oldPrice: 0, emoji: "🥤", image: "images/grocery/fanta-orange-300.jpg", images: ["images/grocery/fanta-orange-300.jpg"], badge: "", inStock: true, hideVariantWord: true,
    sizes: [{ label: "300 مل", price: 12.75, image: "images/grocery/fanta-orange-300.jpg" }, { label: "2.45 لتر", price: 44.75, image: "images/grocery/fanta-orange-245.jpg" }],
    desc: "فانتا برتقال",
    details: "فانتا برتقال",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1205, category: "grocery", gsec: "drinks", supplier: "kollo", name: "سبرايت",
    price: 16.5, oldPrice: 0, emoji: "🥤", image: "images/grocery/sprite-300.jpg", images: ["images/grocery/sprite-300.jpg"], badge: "", inStock: true, hideVariantWord: true,
    sizes: [{ label: "300 مل", price: 16.5, image: "images/grocery/sprite-300.jpg" }],
    desc: "سبرايت",
    details: "سبرايت",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1206, category: "grocery", gsec: "drinks", supplier: "kollo", name: "تانج",
    price: 10, oldPrice: 0, emoji: "🥤", image: "images/grocery/tang-orange.jpg", images: ["images/grocery/tang-orange.jpg", "images/grocery/tang-mango.jpg"], badge: "", inStock: true, hideVariantWord: true,
    sizes: [{ label: "برتقال 25 جم", price: 10, image: "images/grocery/tang-orange.jpg" }, { label: "برتقال 450 جم", price: 91, image: "images/grocery/tang-orange.jpg" }, { label: "مانجو 25 جم", price: 10, image: "images/grocery/tang-mango.jpg" }, { label: "مانجو 450 جم", price: 91, image: "images/grocery/tang-mango.jpg" }],
    desc: "تانج",
    details: "تانج",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1207, category: "grocery", gsec: "food", supplier: "kollo", name: "جبنة دومتي",
    price: 30.50, oldPrice: 0, emoji: "🧀", image: "images/grocery/domty-istanboli.jpg", images: ["images/grocery/domty-istanboli.jpg", "images/grocery/domty-feta-olive.jpg", "images/grocery/domty-cheddar.jpg", "images/grocery/domty-mozzarella.jpg"], badge: "", inStock: true, hideVariantWord: true,
    sizes: [{ label: "اسطنبولي 250 جم", price: 30.50, image: "images/grocery/domty-istanboli.jpg" }, { label: "اسطنبولي 500 جم", price: 60.50, image: "images/grocery/domty-istanboli.jpg" }, { label: "فيتا بالزيتون 250 جم", price: 30.50, image: "images/grocery/domty-feta-olive.jpg" }, { label: "فيتا بالزيتون 500 جم", price: 60.50, image: "images/grocery/domty-feta-olive.jpg" }, { label: "كريمه شيدر 380 جم", price: 159.50, image: "images/grocery/domty-cheddar.jpg" }, { label: "موتزاريلا 300 جم", price: 150.50, image: "images/grocery/domty-mozzarella.jpg" }],
    desc: "جبنة دومتي",
    details: "جبنة دومتي",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1208, category: "grocery", gsec: "home", supplier: "kollo", name: "ريفولى صابون",
    price: 45.95, oldPrice: 0, emoji: "🧴", image: "images/grocery/rivoli-soap.jpg", images: ["images/grocery/rivoli-soap.jpg"], badge: "", inStock: true, hideVariantWord: true,
    sizes: [{ label: "120 جم 4 ق", price: 59.95 }, { label: "165 جم 2 ق", price: 45.95 }, { label: "سائل 500 مل", price: 55.95 }],
    desc: "ريفولى صابون",
    details: "ريفولى صابون",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1209, category: "grocery", gsec: "drinks", supplier: "kollo", name: "شاي ليبتون",
    price: 12.5, oldPrice: 0, emoji: "🥤", image: "images/grocery/lipton-tea-bags.jpg", images: ["images/grocery/lipton-tea-bags.jpg"], badge: "", inStock: true, hideVariantWord: true,
    sizes: [{ label: "ناعم 40 جم", price: 12.5 }, { label: "ناعم 100 جم", price: 31 }, { label: "ناعم 250 جم", price: 64 }, { label: "25 فتلة", price: 38 }, { label: "50 فتلة", price: 64 }, { label: "100 فتلة", price: 120.50 }, { label: "خرز 250 جم", price: 85 }, { label: "أخضر نعناع 25 فتلة", price: 40 }, { label: "أخضر صافي 25 فتلة", price: 40 }],
    desc: "شاي ليبتون",
    details: "شاي ليبتون",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1210, category: "grocery", gsec: "food", supplier: "kollo", name: "زبادي جهينة",
    price: 50.50, oldPrice: 0, emoji: "🧀", image: "images/grocery/juhayna-yogurt-1k.jpg", images: ["images/grocery/juhayna-yogurt-1k.jpg"], badge: "", inStock: true, hideVariantWord: true,
    sizes: [{ label: "1 ك", price: 94.50 }, { label: "5×105 جم", price: 62.50 }, { label: "يوناني خوخ 180 جم", price: 50.50 }],
    desc: "زبادي جهينة",
    details: "زبادي جهينة",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1211, category: "grocery", gsec: "home", supplier: "kollo", name: "سلك مواعين ليتو",
    price: 30.50, oldPrice: 0, emoji: "🧴", image: "images/grocery/lito-steel-wool.jpg", images: ["images/grocery/lito-steel-wool.jpg"], badge: "", inStock: true, hideVariantWord: true,
    desc: "سلك مواعين ليتو",
    details: "سلك مواعين ليتو",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1212, category: "grocery", gsec: "drinks", supplier: "kollo", name: "بن أبو عوف",
    price: 10, oldPrice: 0, emoji: "🥤", image: "images/grocery/abu-awf-dark-100g.jpg", images: ["images/grocery/abu-awf-dark-100g.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    sizes: [{ label: "فاتح 50 جم", price: 10 }, { label: "غامق 100 جم", price: 40 }],
    desc: "سعره غير مؤكد، والموقع بيبيع 200جم بس",
    details: "سعره غير مؤكد، والموقع بيبيع 200جم بس",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1213, category: "grocery", gsec: "drinks", supplier: "kollo", name: "عصير فروتي مانجا",
    price: 5, oldPrice: 0, emoji: "🥤", image: "images/grocery/fruity-mango.jpg", images: ["images/grocery/fruity-mango.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "عصير فروتي مانجا",
    details: "عصير فروتي مانجا",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1214, category: "grocery", gsec: "drinks", supplier: "kollo", name: "عصير فروتي برتقال",
    price: 5, oldPrice: 0, emoji: "🥤", image: "images/grocery/fruity-orange.jpg", images: ["images/grocery/fruity-orange.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "عصير فروتي برتقال",
    details: "عصير فروتي برتقال",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1215, category: "grocery", gsec: "home", supplier: "kollo", name: "كبريت شيتاه",
    price: 5, oldPrice: 0, emoji: "🧴", image: "images/grocery/cheetah-matches.jpg", images: ["images/grocery/cheetah-matches.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "كبريت شيتاه",
    details: "كبريت شيتاه",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1216, category: "grocery", gsec: "home", supplier: "kollo", name: "صابون دش",
    price: 15, oldPrice: 0, emoji: "🧴", image: "images/grocery/dosh-soap.jpg", images: ["images/grocery/dosh-soap.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "صابون دش",
    details: "صابون دش",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1217, category: "grocery", gsec: "treats", supplier: "kollo", name: "لبان كلوريتس",
    price: 1, oldPrice: 0, emoji: "🍫", image: "images/grocery/clorets.jpg", images: ["images/grocery/clorets.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "لبان كلوريتس",
    details: "لبان كلوريتس",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1218, category: "grocery", gsec: "cooking", supplier: "hyperone", brand: "كنور", name: "شوربة كنور فيجيتار حار 35جم", priceEst: true,
    price: 5.26, oldPrice: 0, emoji: "🍚", image: "images/grocery/knorr-vegetar-hot-35g.jpg", images: ["images/grocery/knorr-vegetar-hot-35g.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "شوربة كنور فيجيتار حار، 35 جم",
    details: "شوربة كنور فيجيتار حار 35 جم — كيسة شوربة سريعة التحضير بنكهة الفيجيتار الحار.",
    features: [],
    specs: [["العلامة", "كنور"]]
  },
  {
    id: 1219, category: "grocery", gsec: "cooking", supplier: "kollo", name: "كريم شانتيه",
    price: 15, oldPrice: 0, emoji: "🍚", image: "images/grocery/dream-whipped.jpg", images: ["images/grocery/dream-whipped.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "كريم شانتيه",
    details: "كريم شانتيه",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1220, category: "grocery", gsec: "food", supplier: "kollo", name: "زبادي دانون",
    price: 5, oldPrice: 0, emoji: "🧀", image: "images/grocery/danon-yogurt.jpg", images: ["images/grocery/danon-yogurt.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "زبادي دانون",
    details: "زبادي دانون",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1221, category: "grocery", gsec: "drinks", supplier: "hyperone", brand: "كوفي بريك", name: "كوفي بريك 2×1 11جم", priceEst: true,
    price: 5.95, oldPrice: 0, emoji: "🍫", image: "images/grocery/coffee-break-2in1-11g.jpg", images: ["images/grocery/coffee-break-2in1-11g.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "كوفي بريك 2×1، 11 جم",
    details: "كوفي بريك 2×1 — قهوة بالكريمة سريعة التحضير، كيسة 11 جم.",
    features: [],
    specs: [["العلامة", "كوفي بريك"]]
  },
  {
    id: 1222, category: "grocery", gsec: "drinks", supplier: "kollo", name: "كاكاو",
    price: 20, oldPrice: 0, emoji: "🥤", image: "images/grocery/corona-cocoa.jpg", images: ["images/grocery/corona-cocoa.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "كاكاو",
    details: "كاكاو",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1223, category: "grocery", gsec: "cooking", supplier: "kollo", name: "بيكينج باودر",
    price: 5, oldPrice: 0, emoji: "🍚", image: "images/grocery/dreemi-baking-powder.jpg", images: ["images/grocery/dreemi-baking-powder.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "بيكينج باودر",
    details: "بيكينج باودر",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1224, category: "grocery", gsec: "food", supplier: "kollo", name: "عيش فينو",
    price: 2.5, oldPrice: 0, emoji: "🧀", badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "من غير صورة",
    details: "من غير صورة",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1225, category: "grocery", gsec: "home", supplier: "kollo", name: "اوكسي",
    price: 5, oldPrice: 0, emoji: "🧴", image: "images/grocery/oxi-sachet.jpg", images: ["images/grocery/oxi-sachet.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    sizes: [{ label: "5", price: 5 }, { label: "10", price: 10 }, { label: "15", price: 15 }, { label: "20", price: 20 }, { label: "25", price: 25 }, { label: "75", price: 75 }, { label: "110", price: 110 }, { label: "140", price: 140 }],
    desc: "اوكسي",
    details: "اوكسي",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1226, category: "grocery", gsec: "treats", supplier: "hyperone", brand: "هوهوز", name: "هوهوز رول شوكولاتة بالكريمة", priceEst: true,
    price: 5, oldPrice: 0, emoji: "🍫", image: "images/grocery/hohos-chocolate-roll.jpg", images: ["images/grocery/hohos-chocolate-roll.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    sizes: [{ label: "5", price: 5 }, { label: "10", price: 10 }, { label: "15", price: 15 }],
    desc: "هوهوز رول شوكولاتة بالكريمة",
    details: "هوهوز رول — كيك شوكولاتة ملفوف بحشوة كريمة ومغطى بالشوكولاتة.",
    features: [],
    specs: [["العلامة", "هوهوز"]]
  },
  {
    id: 1229, category: "grocery", gsec: "drinks", supplier: "hyperone", brand: "عبور لاند", name: "لبن عبور لاند كامل الدسم 1 لتر", priceEst: true,
    price: 45.95, oldPrice: 0, emoji: "🧀", image: "images/grocery/obour-land-milk-full-cream-1l.jpg", images: ["images/grocery/obour-land-milk-full-cream-1l.jpg"], badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "لبن عبور لاند كامل الدسم، 1 لتر",
    details: "لبن عبور لاند كامل الدسم 1 لتر — لبن طبيعي 100% من غير مسحوق ولا مواد حافظة.",
    features: [],
    specs: [["العلامة", "عبور لاند"]]
  },
  {
    id: 1232, category: "grocery", gsec: "food", supplier: "kollo", name: "زبادي بالهنا",
    price: 5, oldPrice: 0, emoji: "🧀", badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "زبادي بالهنا",
    details: "زبادي بالهنا",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1233, category: "grocery", gsec: "treats", supplier: "kollo", name: "لبان ترايدنت",
    price: 2, oldPrice: 0, emoji: "🍫", badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "لبان ترايدنت",
    details: "لبان ترايدنت",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1234, category: "grocery", gsec: "drinks", supplier: "kollo", name: "تويست",
    price: 15, oldPrice: 0, emoji: "🥤", badge: "", inStock: true, hideVariantWord: true, hidden: true,
    sizes: [{ label: "بطيخ", price: 15 }, { label: "فراولة", price: 15 }, { label: "الأصلي", price: 15 }, { label: "جوزهند", price: 15 }, { label: "توت", price: 15 }],
    desc: "تويست",
    details: "تويست",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1235, category: "grocery", gsec: "pulses", supplier: "kollo", name: "بسيس الهلال",
    price: 30, oldPrice: 0, emoji: "🌾", badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "بسيس الهلال",
    details: "بسيس الهلال",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1236, category: "grocery", gsec: "drinks", supplier: "kollo", name: "الشاي",
    price: 10, oldPrice: 0, emoji: "🥤", badge: "", inStock: true, hideVariantWord: true, hidden: true,
    sizes: [{ label: "10", price: 10 }, { label: "25", price: 25 }, { label: "55", price: 55 }],
    desc: "قال إنها العروسة، والموقع عنده العروسة أخضر بالنعناع بس 25 فتلة 24 و100جم 93.5",
    details: "قال إنها العروسة، والموقع عنده العروسة أخضر بالنعناع بس 25 فتلة 24 و100جم 93.5",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1237, category: "grocery", gsec: "food", supplier: "kollo", name: "مربى فراولة البوادي",
    price: 22.5, oldPrice: 0, emoji: "🍓", image: "images/grocery/jam.jpg", images: ["images/grocery/jam.jpg", "images/grocery/jam-350.jpg"], badge: "", inStock: true, hideVariantWord: true,
    sizes: [
      { label: "190 جم", price: 22.5, image: "images/grocery/jam.jpg" },
      { label: "350 جم", price: 34.5, image: "images/grocery/jam-350.jpg" },
    ],
    desc: "مربى فراولة البوادي",
    details: "مربى فراولة البوادي — سعر كارفور الرسمي +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1238, category: "grocery", gsec: "cooking", supplier: "kollo", name: "دقيق",
    price: 0, oldPrice: 0, emoji: "🍚", badge: "", inStock: true, hideVariantWord: true, hidden: true,
    desc: "مفيش سعر",
    details: "مفيش سعر",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  // ---- عيش خبزة (ديسمبر 2026): كارت واحد بخيارين — رغيف 2ج، 5 أرغفة 10ج. أسعاره هو، مفيش +1 ولا تقريب ----
  {
    id: 1239, category: "grocery", gsec: "food", supplier: "kollo", brand: "خبزة", name: "عيش خبزة",
    price: 2, oldPrice: 0, emoji: "🥖", image: "images/grocery/khobza-bread.jpg", images: ["images/grocery/khobza-bread.jpg"], badge: "", inStock: true, hideVariantWord: true,
    sizes: [{ label: "رغيف", price: 2 }, { label: "5 أرغفة", price: 10 }],
    desc: "عيش خبزة طازة",
    details: "عيش خبزة طازة — رغيف بـ2 جنيه، أو 5 أرغفة بـ10 جنيه.",
    features: [],
    specs: [["العلامة", "خبزة"]]
  },
  // ---- ملابس دُرة وiCon: اتضافت ديسمبر 2026 (ID من 1001). مفيش مقاسات متسجلة لسه، أضف sizes: ["M","L"] لو عايز اختيار مقاس ----
  // قاعدة دُرة: كل منتجات دُرة بالحجز (reserve: true) — الزرار بيقول "احجز"، والطلب بيتسجل حجز
  // ودفع عند الاستلام من غير عربون (RESERVE.deposit مقفول في settings.js).
  // الاستثناء: لو منتج معيّن بيتباع عادي (شراء فوري) شيل reserve: true من سطره بس. مفيش أي كود تاني محتاج يتغير.
  {
    id: 1001, category: "clothes", csec: "women", vendor: "دُرة", reserve: true, name: "جيليه جينز أزرق",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 950, oldPrice: 0, emoji: "👗", image: "images/dorra-denim-vest-blue.jpg", images: ["images/dorra-denim-vest-blue.jpg", "images/dorra-denim-vest-blue-2.jpg"], badge: "", inStock: true,
    desc: "جيليه جينز أزرق طويل بقصة واسعة وجيوب كبيرة.",
    details: "جيليه جينز بلون أزرق فاتح بطول لحد الفخذ، من غير كمام، بياقة قميص وصف أزرار معدن قدام وجيبين كبار. قصة واسعة مريحة وبيتلبس فوق قميص أو تيشيرت.",
    features: ["ياقة قميص", "أزرار معدن فضي", "جيبين كبار قدام", "حاشية مخيطة"],
    specs: [["اللون", "أزرق فاتح"], ["النوع", "جيليه جينز"]]
  },
  {
    id: 1002, category: "clothes", csec: "women", vendor: "دُرة", reserve: true, name: "جيليه جينز أسود",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 950, oldPrice: 0, emoji: "👗", image: "images/dorra-denim-vest-black.jpg", images: ["images/dorra-denim-vest-black.jpg"], badge: "", inStock: true,
    desc: "جيليه جينز بلون أسود غسلة باهتة بنفس القصة الواسعة.",
    details: "جيليه جينز رمادي غامق قريب من الأسود بغسلة باهتة، بنفس تصميم الجيليه الأزرق: طويل وبدون كمام بياقة قميص وأزرار معدن وجيبين كبار.",
    features: ["ياقة قميص", "أزرار معدن فضي", "جيبين كبار قدام", "غسلة باهتة"],
    specs: [["اللون", "أسود"], ["النوع", "جيليه جينز"]]
  },
  {
    id: 1003, category: "clothes", csec: "women", vendor: "دُرة", reserve: true, name: "عباية سويد بأزرار",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 1290, oldPrice: 0, emoji: "👗", image: "images/dorra-abaya-buttons.jpg", images: ["images/dorra-abaya-buttons.jpg"], badge: "", inStock: true,
    desc: "عباية طويلة بقماش سويد ناعم وقصة كلوش وأزرار على الوسط.",
    details: "عباية طويلة واسعة بقماش شبه سويد ناعم، بخطوط منحنية على الصدر وصف أزرار مغطاة بنفس القماش، وحزام صغير بأزرار من فوق. فيها جيوب جنب وكم طويل بأستيك في الكف.",
    features: ["قماش سويد ناعم", "قصة كلوش واسعة", "جيوب جنب", "كم بأستيك"],
    specs: [["الألوان", "بترولي، بيج"], ["النوع", "عباية"]]
  },
  {
    id: 1004, category: "clothes", csec: "women", vendor: "دُرة", reserve: true, name: "عباية سويد بكابوشون",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 1350, oldPrice: 0, emoji: "👗", image: "images/dorra-abaya-hood-1.jpg", images: ["images/dorra-abaya-hood-1.jpg", "images/dorra-abaya-hood-2.jpg", "images/dorra-abaya-hood-3.jpg"], badge: "", inStock: true,
    desc: "عباية بيج بقماش سويد وكابوشون وصف أزرار سودا مائل.",
    details: "عباية طويلة بلون بيج فاتح بقماش شبه سويد ناعم، بكابوشون وصف أزرار سودا بشكل مائل على الصدر. الكم واسع بأستيك في الكف وزرار على الكم، وفيها فتحات جنب.",
    features: ["كابوشون", "صف أزرار مائل", "كم واسع بأستيك", "فتحات جنب"],
    specs: [["اللون", "بيج"], ["النوع", "عباية"]]
  },
  {
    id: 1005, category: "clothes", csec: "women", vendor: "دُرة", reserve: true, name: "فستان هودي طويل",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 1250, oldPrice: 0, emoji: "👗", image: "images/dorra-hoodie-dress.jpg", images: ["images/dorra-hoodie-dress.jpg"], badge: "", inStock: true,
    desc: "فستان سويت شيرت طويل بلون بترولي بكابوشون وجيب كنغر.",
    details: "فستان طويل بخامة سويت شيرت مبطنة ودافية، بكابوشون وجيب كنغر كبير قدام وفتحات جنب وحواف ضلع. قصة واسعة ومريحة.",
    features: ["كابوشون", "جيب كنغر", "فتحات جنب", "خامة دافية"],
    specs: [["اللون", "بترولي"], ["النوع", "فستان"]]
  },
  {
    id: 1006, category: "clothes", csec: "women", vendor: "دُرة", reserve: true, name: "فستان رمادي بتفاصيل جينز",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 1650, oldPrice: 0, emoji: "👗", image: "images/dorra-grey-denim-dress.jpg", images: ["images/dorra-grey-denim-dress.jpg"], badge: "", inStock: true,
    desc: "فستان طويل رمادي فاتح بياقة وأكمام جينز منفوخة.",
    details: "فستان طويل بلون رمادي فاتح بخامة ميلتون سميكة ودافية، بياقة وصدر بأزرار من الجينز الأزرق وكم جينز منفوخ بأستيك. فيه جيوب جنب وقصة واسعة كلوش.",
    features: ["ياقة وصدر جينز", "كم منفوخ بأستيك", "جيوب جنب", "قصة كلوش"],
    specs: [["اللون", "رمادي فاتح مع أزرق جينز"], ["النوع", "فستان"]]
  },
  {
    id: 1007, category: "clothes", csec: "women", vendor: "دُرة", reserve: true, name: "فستان سويت شيرت بترولي",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 1320, oldPrice: 0, emoji: "👗", image: "images/dorra-crew-dress.jpg", images: ["images/dorra-crew-dress.jpg"], badge: "", inStock: true,
    desc: "فستان طويل بلون بترولي برقبة دائرية وكم واسع.",
    details: "فستان طويل بخامة سويت شيرت ناعمة ودافية، برقبة دائرية وكم واسع بأستيك في الكف وفتحات جنب صغيرة وحاشية ضلع.",
    features: ["رقبة دائرية", "كم بأستيك", "فتحات جنب", "خامة دافية"],
    specs: [["اللون", "بترولي"], ["النوع", "فستان"]]
  },
  {
    id: 1008, category: "clothes", csec: "women", vendor: "دُرة", reserve: true, name: "فستان بيج بأزرار",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 1500, oldPrice: 0, emoji: "👗", image: "images/dorra-beige-button-dress.jpg", images: ["images/dorra-beige-button-dress.jpg"], badge: "", inStock: true,
    desc: "فستان طويل بيج بصف أزرار وكم منفوخ بطيات.",
    details: "فستان طويل بلون بيج بقماش شبه سويد، بياقة قميص وصف أزرار مغطاة بالقماش من الصدر للحاشية، ووسط مكسر وكم منفوخ بتفاصيل طيات وأستيك. قصة كلوش واسعة.",
    features: ["ياقة قميص", "صف أزرار كامل", "كم منفوخ بطيات", "قصة كلوش"],
    specs: [["اللون", "بيج"], ["النوع", "فستان"]]
  },
  {
    id: 1009, category: "clothes", csec: "women", vendor: "دُرة", name: "فستان قطيفة مضلع بحزام",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 1450, oldPrice: 0, emoji: "👗", image: "images/dorra-velvet-brown.jpg", images: ["images/dorra-velvet-brown.jpg", "images/dorra-velvet-burgundy.jpg"], badge: "", inStock: true,
    desc: "فستان طويل بقماش قطيفة مضلع ناعم وحزام على الوسط.",
    details: "فستان طويل بقماش قطيفة مضلع ناعم ودافي، برقبة عالية وكم واسع بأستيك في الكف وحزام قماش بيتربط على الوسط. فيه جيوب جنب وقصة كلوش.",
    features: ["قطيفة مضلع", "رقبة عالية", "حزام قماش", "جيوب جنب"],
    specs: [["الألوان", "أسود، بوردو"], ["النوع", "فستان"]]
  },
  // ---- منتجات دُرة الجديدة (ديسمبر 2026) — بالحجز: reserve: true ----
  //  الحجز مش بيع مباشر: الزرار بيقول "احجز"، والأوردر بيتسجل بـ type: "reserve" في اللوحة.
  {
    id: 1101, category: "clothes", csec: "women", vendor: "دُرة", name: "دينيم دريس", reserve: true,
    price: 1390, oldPrice: 0, emoji: "👗",
    image: "images/dorra/denim-dress-blue-1.jpg",
    images: ["images/dorra/denim-dress-blue-1.jpg", "images/dorra/denim-dress-blue-2.jpg", "images/dorra/denim-dress-dark-1.jpg", "images/dorra/denim-dress-dark-2.jpg"],
    sizes: ["مقاس 1", "مقاس 2"], badge: "", inStock: true,
    desc: "دينيم دريس بتصميم تركي شيك وسوسته عمليه وأعلي كواليتي وتلبيس تحفه اختيار عملي وسريع لكل خروجه.",
    details: "دينيم دريس بتصميم تركي شيك وسوسته عمليه وأعلي كواليتي وتلبيس تحفه اختيار عملي وسريع لكل خروجه. ماتريال : چينز تركي. مقاس 1 : يلبس من 50 الي 75 كيلو. مقاس 2 : يلبس من 75 الي 100 كيلو. الطول : 145 سم من الكتف",
    features: [],
    specs: [["الماتريال", "چينز تركي"], ["مقاس 1", "يلبس من 50 الي 75 كيلو"], ["مقاس 2", "يلبس من 75 الي 100 كيلو"], ["الطول", "145 سم من الكتف"]]
  },
  {
    id: 1102, category: "clothes", csec: "women", vendor: "دُرة", name: "لونج شيرت چينز", reserve: true,
    price: 1390, oldPrice: 0, emoji: "👗",
    image: "images/dorra/long-shirt-denim-1.jpg",
    images: ["images/dorra/long-shirt-denim-1.jpg"],
    sizes: ["مقاس 1", "مقاس 2"], badge: "", inStock: true,
    desc: "لونج شيرت چينز بتصميم تركي شيك وأعلي كواليتي وتلبيس تحفه اختيار عملي وسريع لكل خروجه.",
    details: "لونج شيرت چينز بتصميم تركي شيك وأعلي كواليتي وتلبيس تحفه اختيار عملي وسريع لكل خروجه. ماتريال : چينز تركي. مقاس 1 : يلبس من 50 الي 75 كيلو. مقاس 2 : يلبس من 75 الي 100 كيلو. الطول : 145 سم من الكتف",
    features: [],
    specs: [["الماتريال", "چينز تركي"], ["مقاس 1", "يلبس من 50 الي 75 كيلو"], ["مقاس 2", "يلبس من 75 الي 100 كيلو"], ["الطول", "145 سم من الكتف"]]
  },
  {
    id: 1103, category: "clothes", csec: "women", vendor: "دُرة", name: "دريس چينز", reserve: true,
    price: 1390, oldPrice: 0, emoji: "👗",
    image: "images/dorra/denim-dress-lightblue-1.jpg",
    images: ["images/dorra/denim-dress-lightblue-1.jpg", "images/dorra/denim-dress-midblue-1.jpg", "images/dorra/denim-dress-black-1.jpg", "images/dorra/denim-dress-black-2.jpg"],
    sizes: ["مقاس 1", "مقاس 2"], badge: "", inStock: true,
    desc: "دريس چينز بتصميم تركي شيك وأعلي كواليتي وتلبيس تحفه اختيار عملي وسريع لكل خروجه.",
    details: "دريس چينز بتصميم تركي شيك وأعلي كواليتي وتلبيس تحفه اختيار عملي وسريع لكل خروجه. ماتريال : چينز تركي. مقاس 1 : يلبس من 50 الي 75 كيلو. مقاس 2 : يلبس من 75 الي 100 كيلو. الطول : 145 سم من الكتف",
    features: [],
    specs: [["الماتريال", "چينز تركي"], ["مقاس 1", "يلبس من 50 الي 75 كيلو"], ["مقاس 2", "يلبس من 75 الي 100 كيلو"], ["الطول", "145 سم من الكتف"]]
  },
  {
    id: 1104, category: "clothes", csec: "men", vendor: "دُرة", doraSec: "men", name: "طقم هودي بيج بحواف سودا", reserve: true,
    price: 1250, oldPrice: 0, emoji: "👕",
    image: "images/dorra/track-suit-dior-beige-1.jpg",
    images: ["images/dorra/track-suit-dior-beige-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    badge: "", inStock: true,
    desc: "طقم رياضي بيج: هودي بحواف سودا على الكتف والكم وطبعة DIOR على الصدر، مع بنطلون جوجر أسود بطبعة DIOR على الفخد.",
    details: "طقم رجالي لونين بيج وأسود: هودي بيج بكتفين وكمين سودا، كابوشة بخيط ربط، جيب كنغر قدام، وطبعة DIOR بخطوط رأسية على الصدر. والبنطلون جوجر أسود بوسط بأستيك ورباط، وطبعة DIOR صغيرة على الفخد الشمال، وأستيك في الرجل.",
    features: ["هودي بحواف سودا على الكتف والكم", "طبعة DIOR على الصدر وعلى البنطلون", "جيب كنغر قدام", "بنطلون جوجر بأستيك في الرجل"],
    specs: [["الألوان", "بيج، أسود"], ["النوع", "طقم رجالي"]]
  },
  {
    id: 1105, category: "clothes", csec: "men", vendor: "دُرة", doraSec: "men", name: "طقم رياضي TRAX زيتي وكحلي", reserve: true,
    price: 1600, oldPrice: 0, emoji: "👕",
    image: "images/dorra/track-suit-trax-green-1.jpg",
    images: ["images/dorra/track-suit-trax-green-1.jpg"],
    sizes: ["M", "L", "XL", "XXL", "3XL"], badge: "", inStock: true,
    desc: "طقم رياضي TRAX: جاكيت بسحاب كامل وهود، زيتي بكُمين وكتفين كحلي، مع بنطلون كحلي بقطعة زيتي على الجنب.",
    details: "طقم رجالي TRAX لونين زيتي وكحلي: جاكيت بسحاب كامل من فوق لتحت، بكابوشة وخيط ربط، كُمين وكتفين كحلي، وطبعة TRAX على الصدر، وجيبين على الجنب، وحواف مضلعة في الكم والوسط. والبنطلون كحلي بقصة مريحة، بقطعة زيتي على الفخد الشمال وطبعة TRAX، وأستيك في الوسط والرجل.",
    features: ["جاكيت بسحاب كامل وهود", "كُمين وكتفين كحلي", "طبعة TRAX على الصدر وعلى البنطلون", "بنطلون بقطعة لون على الجنب"],
    specs: [["الألوان", "زيتي، كحلي"], ["المقاسات", "M · L · XL · XXL · 3XL"], ["النوع", "طقم رجالي"]]
  },
  {
    id: 1106, category: "clothes", csec: "men", vendor: "دُرة", doraSec: "men", name: "طقم TRAX تركواز", reserve: true,
    price: 1200, oldPrice: 0, emoji: "👕",
    image: "images/dorra/track-suit-trax-teal-1.jpg",
    images: ["images/dorra/track-suit-trax-teal-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    badge: "", inStock: true,
    desc: "طقم TRAX تركواز: هودي بكابوشة وطبعة على الصدر، مع بنطلون جوجر أسود بعلامة TRAX على الفخد.",
    details: "طقم رجالي تركواز وأسود: هودي تركواز بكابوشة وخيط ربط، جيب كنغر قدام، طبعة كبيرة على الصدر، وحواف مضلعة في الكم والوسط. والبنطلون جوجر أسود بوسط بأستيك وأستيك في الرجل، وعلامة TRAX على الفخد الشمال.",
    features: ["هودي بكابوشة وخيط ربط", "طبعة على الصدر", "جيب كنغر قدام", "بنطلون جوجر أسود"],
    specs: [["الألوان", "تركواز، أسود"], ["النوع", "طقم رجالي"]]
  },
  {
    id: 1107, category: "clothes", csec: "men", vendor: "دُرة", doraSec: "men", name: "طقم هودي أسود بسحاب adidas", reserve: true,
    price: 1300, oldPrice: 0, emoji: "👕",
    image: "images/dorra/track-suit-adidas-black-1.jpg",
    images: ["images/dorra/track-suit-adidas-black-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    badge: "", inStock: true,
    desc: "طقم أسود ورمادي: هودي أسود بسحاب كامل وعلامة adidas على الصدر، مع بنطلون سويت رمادي بعلامة adidas على الفخد.",
    details: "طقم رجالي أسود ورمادي: هودي أسود بسحاب كامل من فوق لتحت، كابوشة بخيط ربط، جيبين على الجنب، وحواف مضلعة، وعلامة adidas على الصدر الشمال. والبنطلون سويت رمادي بقصة مريحة وأستيك في الوسط، وعلامة adidas على الفخد الشمال.",
    features: ["هودي أسود بسحاب كامل", "علامة adidas على الصدر وعلى البنطلون", "جيبين على الجنب", "بنطلون سويت رمادي"],
    specs: [["الألوان", "أسود، رمادي"], ["النوع", "طقم رجالي"]]
  },
  {
    id: 1108, category: "clothes", csec: "women", vendor: "دُرة", name: "تريكو رافلز", reserve: true,
    price: 610, oldPrice: 0, emoji: "👕",
    image: "images/dorra/ruffles-burgundy-1.jpg",
    images: ["images/dorra/ruffles-burgundy-1.jpg", "images/dorra/ruffles-burgundy-2.jpg", "images/dorra/ruffles-white-1.jpg", "images/dorra/ruffles-yellow-1.jpg", "images/dorra/ruffles-grey-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["نبيتي", "أبيض", "أصفر", "رمادي"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "الرافلز لما يجب ان تكون والله. تريكو رافلز خطيررر.",
    details: "تريكو رافلز بأزرار قدام، بكسرات في آخر القطعة وفي الكم، وجيبين على الجنب. متوفر بأربع ألوان: نبيتي، أبيض، أصفر، رمادي.",
    features: ["أزرار قدام", "كسرات في آخر القطعة والكم", "جيبين على الجنب", "أربع ألوان"],
    specs: [["الألوان", "نبيتي، أبيض، أصفر، رمادي"], ["النوع", "تريكو نسائي"]]
  },
  {
    id: 1109, category: "clothes", csec: "women", vendor: "دُرة", name: "بلوفر ترندي مقلم", reserve: true,
    price: 650, oldPrice: 0, emoji: "👕",
    image: "images/dorra/striped-brown-1.jpg",
    images: ["images/dorra/striped-brown-1.jpg", "images/dorra/striped-black-1.jpg", "images/dorra/striped-white-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["بني", "أسود", "أبيض"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "بعد طول انتظار اخيرا. احلي من zara بشوية. بلوفر تريندي مقلم بأنعم خامة تريكو ممكن تشوفههاا.",
    details: "بلوفر تريكو مقلم بخطوط عرضية، أزرار قدام، ياقة واقفة، جيبين على الجنب، وحواف مضلعة في الكم والوسط. متوفر بتلات ألوان: بني، أسود، أبيض.",
    features: ["خطوط عرضية", "أزرار قدام", "جيبين على الجنب", "تلات ألوان"],
    specs: [["الألوان", "بني، أسود، أبيض"], ["النوع", "بلوفر نسائي"]]
  },
  {
    id: 1110, category: "clothes", csec: "women", vendor: "دُرة", name: "بالطو جبردين", reserve: true,
    price: 925, oldPrice: 0, emoji: "👕",
    image: "images/dorra/trench-beige-1.jpg",
    images: ["images/dorra/trench-beige-1.jpg", "images/dorra/trench-olive-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["بيج", "زيتي"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "بالطو جبردين اساسي كل شتاا.",
    details: "بالطو جبردين طويل بصدر مزدوج وأزرار، بياقة كبيرة وقطعة على الكتف، وجيبين على الجنب. متوفر بلونين: بيج، زيتي.",
    features: ["صدر مزدوج بأزرار", "ياقة كبيرة", "جيبين على الجنب", "لونين"],
    specs: [["الألوان", "بيج، زيتي"], ["النوع", "بالطو نسائي"]]
  },
  {
    id: 1111, category: "clothes", csec: "men", vendor: "دُرة", doraSec: "men", name: "بنطلون جوجر adidas أزرق", reserve: true,
    price: 580, oldPrice: 0, emoji: "👕",
    image: "images/dorra/pants-adidas-blue-1.jpg",
    images: ["images/dorra/pants-adidas-blue-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    badge: "", inStock: true,
    desc: "بنطلون جوجر أزرق مائل للرمادي، برباط أبيض وعلامة adidas بيضا على الفخد.",
    details: "بنطلون جوجر أزرق مائل للرمادي: وسط بأستيك ورباط أبيض، جيبين على الجنب، جيب خلفي بسوستة، وعلامة adidas بيضا على الفخد الشمال، وأستيك في الرجل.",
    features: ["وسط بأستيك ورباط", "جيب خلفي بسوستة", "علامة adidas", "أستيك في الرجل"],
    specs: [["اللون", "أزرق"], ["النوع", "بنطلون رجالي"]]
  },
  {
    id: 1112, category: "clothes", csec: "men", vendor: "دُرة", doraSec: "men", name: "بنطلون سويت كاستيو أسود", reserve: true,
    price: 600, oldPrice: 0, emoji: "👕",
    image: "images/dorra/pants-castillo-black-1.jpg",
    images: ["images/dorra/pants-castillo-black-1.jpg"],
    sizes: ["M", "L", "XL", "2XL"], badge: "", inStock: true,
    desc: "بنطلون سويت أسود واسع برباط أبيض، رجل مفتوحة من غير أستيك.",
    details: "بنطلون سويت أسود بقصة واسعة مستقيمة: وسط بأستيك ورباط أبيض، جيبين على الجنب، ورجل مفتوحة من غير أستيك.",
    features: ["قصة واسعة مستقيمة", "وسط بأستيك ورباط", "جيبين على الجنب", "رجل مفتوحة"],
    specs: [["اللون", "أسود"], ["المقاسات", "M · L · XL · 2XL"], ["النوع", "بنطلون رجالي"]]
  },
  {
    id: 1113, category: "clothes", csec: "men", vendor: "دُرة", doraSec: "men", name: "بنطلون جوجر Nike رمادي", reserve: true,
    price: 580, oldPrice: 0, emoji: "👕",
    image: "images/dorra/pants-nike-grey-1.jpg",
    images: ["images/dorra/pants-nike-grey-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    badge: "", inStock: true,
    desc: "بنطلون جوجر رمادي برباط أسود وعلامة Nike سودا على الفخد.",
    details: "بنطلون جوجر رمادي: وسط بأستيك ورباط أسود، جيبين على الجنب، جيب خلفي بسوستة، وعلامة Nike سودا على الفخد الشمال، وأستيك في الرجل.",
    features: ["وسط بأستيك ورباط", "جيب خلفي بسوستة", "علامة Nike", "أستيك في الرجل"],
    specs: [["اللون", "رمادي"], ["النوع", "بنطلون رجالي"]]
  },
  {
    id: 1114, category: "clothes", csec: "men", vendor: "دُرة", doraSec: "men", name: "سويت شيرت كاستيو رمادي غامق", reserve: true,
    price: 875, oldPrice: 0, emoji: "👕",
    image: "images/dorra/sweatshirt-castillo-grey-1.jpg",
    images: ["images/dorra/sweatshirt-castillo-grey-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    badge: "", inStock: true,
    desc: "سويت شيرت رمادي غامق بسحاب كامل وكابوشة، وعلامة صغيرة على الصدر.",
    details: "سويت شيرت رمادي غامق بكابوشة وخيط ربط، سحاب كامل من فوق لتحت، جيبين على الجنب، حواف مضلعة في الكم والوسط، وعلامة كاستيو صغيرة على الصدر الشمال.",
    features: ["سحاب كامل", "كابوشة بخيط ربط", "جيبين على الجنب", "حواف مضلعة"],
    specs: [["اللون", "رمادي غامق"], ["النوع", "سويت شيرت رجالي"]]
  },
  {
    id: 1115, category: "clothes", csec: "men", vendor: "دُرة", doraSec: "men", name: "طقم رياضي TRAX أبيض وزيتي", reserve: true,
    price: 1400, oldPrice: 0, emoji: "👕",
    image: "images/dorra/track-suit-trax-white-olive-1.jpg",
    images: ["images/dorra/track-suit-trax-white-olive-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    badge: "", inStock: true,
    desc: "طقم رياضي TRAX أبيض وزيتي: جاكيت بسحاب كامل وياقة واقفة، مع بنطلون زيتي بخط أبيض على الجنب.",
    details: "طقم رجالي TRAX لونين أبيض وزيتي: جاكيت بسحاب كامل من فوق لتحت، بياقة واقفة، وقطع زيتي على الكتف والجنب، وطبعة TRAX على الصدر، وجيب بسوستة على الجنب. والبنطلون زيتي بخط أبيض على الجنب وطبعة TRAX، وأستيك في الوسط والرجل.",
    features: ["جاكيت بسحاب كامل", "ياقة واقفة", "قطع زيتي على الكتف والجنب", "بنطلون بخط أبيض على الجنب"],
    specs: [["الألوان", "أبيض، زيتي"], ["النوع", "طقم رجالي"]]
  },
  {
    id: 1010, category: "clothes", csec: "men", vendor: "دُرة", reserve: true, doraSec: "men", name: "طقم رياضي أسود نص سوستة",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 1200, oldPrice: 0, emoji: "👗", image: "images/icon-set-black-halfzip.jpg", images: ["images/icon-set-black-halfzip.jpg"], badge: "", inStock: true,
    desc: "طقم رياضي أسود بياقة عالية ونص سوستة وخطين أبيض.",
    details: "طقم رجالي أسود: سويت شيرت بياقة عالية ونص سوستة وخطين أبيض على الكمين، وبنطلون جوجر بخطين أبيض على الجنب وأستيك في الرجل.",
    features: ["ياقة عالية بنص سوستة", "خطين أبيض على الكمين", "بنطلون جوجر", "أستيك في الرجل"],
    specs: [["اللون", "أسود"], ["النوع", "طقم رجالي"]]
  },
  {
    id: 1011, category: "clothes", csec: "men", vendor: "دُرة", reserve: true, doraSec: "men", name: "طقم رياضي زيتي",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 1200, oldPrice: 0, emoji: "👗", image: "images/icon-set-olive.jpg", images: ["images/icon-set-olive.jpg"], badge: "", inStock: true,
    desc: "طقم رياضي زيتي بقصة واسعة وحواف بيضا رفيعة.",
    details: "طقم رجالي زيتي: جاكيت نص سوستة بقصة واسعة وحواف بيضا رفيعة على الكتف والكم، وبنطلون واسع بخيط رباط وحافة بيضا على الجنب.",
    features: ["جاكيت نص سوستة", "حواف بيضا رفيعة", "بنطلون واسع بخيط رباط", "قصة واسعة"],
    specs: [["اللون", "زيتي"], ["النوع", "طقم رجالي"]]
  },
  {
    id: 1012, category: "clothes", csec: "men", vendor: "دُرة", reserve: true, doraSec: "men", name: "طقم جاكيت بأزرار أسود",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 1200, oldPrice: 0, emoji: "👗", image: "images/icon-set-black-button.jpg", images: ["images/icon-set-black-button.jpg"], badge: "", inStock: true,
    desc: "طقم أسود: جاكيت قصير بأزرار وبنطلون واسع بحواف بيضا.",
    details: "طقم رجالي أسود: جاكيت قصير بياقة وصف أزرار قدام وتطريز صغير على الصدر، وبنطلون واسع جداً بخيط رباط وحواف بيضا وتطريز على الجنب.",
    features: ["جاكيت قصير بأزرار", "بنطلون واسع جداً", "حواف بيضا", "تطريز صغير"],
    specs: [["اللون", "أسود"], ["النوع", "طقم رجالي"]]
  },
  {
    id: 1013, category: "clothes", csec: "men", vendor: "دُرة", reserve: true, doraSec: "men", name: "طقم جاكيت بأزرار رمادي",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 1200, oldPrice: 0, emoji: "👗", image: "images/icon-set-grey-button.jpg", images: ["images/icon-set-grey-button.jpg"], badge: "", inStock: true,
    desc: "طقم رمادي: جاكيت بأزرار وبنطلون واسع بحواف سودا.",
    details: "طقم رجالي رمادي ملانج بخامة ميلتون سميكة ودافية: جاكيت بياقة وأزرار قدام وخط أسود رفيع على الصدر، وبنطلون واسع جداً بحواف سودا رفيعة.",
    features: ["جاكيت بأزرار", "بنطلون واسع جداً", "حواف سودا رفيعة", "ميلتون دافي"],
    specs: [["الألوان", "رمادي، أسود"], ["النوع", "طقم رجالي"]]
  },
  {
    id: 1014, category: "clothes", csec: "men", vendor: "دُرة", reserve: true, doraSec: "men", name: "بنطلون سويت واسع رمادي",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 650, oldPrice: 0, emoji: "👗", image: "images/icon-pants-grey.jpg", images: ["images/icon-pants-grey.jpg"], badge: "", inStock: true,
    desc: "بنطلون رياضي رمادي بقصة واسعة مستقيمة.",
    details: "بنطلون رياضي رمادي ملانج بقصة واسعة مستقيمة، بخياطة بارزة على الرجل وجيوب جنب ووسط بأستيك. خامة ميلتون دافية.",
    features: ["قصة واسعة مستقيمة", "جيوب جنب", "وسط بأستيك", "ميلتون دافي"],
    specs: [["اللون", "رمادي"], ["النوع", "بنطلون رجالي"]]
  },
  {
    id: 1015, category: "clothes", csec: "men", vendor: "دُرة", reserve: true, doraSec: "men", name: "بلوفر وافل بيج",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 350, oldPrice: 0, emoji: "👗", image: "images/icon-waffle-sweater.jpg", images: ["images/icon-waffle-sweater.jpg"], badge: "", inStock: true,
    desc: "بلوفر بيج بخامة وافل ناعمة ورقبة دائرية.",
    details: "بلوفر رجالي بيج برقبة دائرية وكم طويل بأستيك، بخامة وافل محببة وناعمة وقصة واسعة مريحة.",
    features: ["خامة وافل", "رقبة دائرية", "كم طويل بأستيك", "قصة واسعة"],
    specs: [["الألوان", "بيج، أبيض"], ["النوع", "بلوفر رجالي"]]
  },
  {
    id: 1016, category: "clothes", csec: "men", name: "طقم هودي مضلع رمادي",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 840, oldPrice: 0, emoji: "👗", image: "images/set-ribbed-hoodie-grey.jpg", images: ["images/set-ribbed-hoodie-grey.jpg"], badge: "", inStock: true,
    desc: "طقم رمادي غامق بخامة مضلعة: هودي وبنطلون جوجر.",
    details: "طقم رجالي رمادي غامق بقماش مضلع ناعم: هودي بصدر أزرار وبنطلون جوجر بأستيك في الرجل.",
    features: ["هودي بصدر أزرار", "بنطلون جوجر", "قماش مضلع ناعم"],
    specs: [["اللون", "رمادي غامق"], ["النوع", "طقم رجالي"]]
  },
  {
    id: 1017, category: "clothes", csec: "men", name: "طقم هودي سوستة أسود",
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    price: 1200, oldPrice: 0, emoji: "👗", image: "images/set-zip-hoodie-black.jpg", images: ["images/set-zip-hoodie-black.jpg"], badge: "", inStock: true,
    desc: "طقم أسود: هودي بسوستة وبنطلون رياضي.",
    details: "طقم رجالي أسود: هودي بسوستة وكابوشون وخيط، وبنطلون رياضي بأستيك وخيط رباط، بطبعة شبه أديداس على الصدر والبنطلون. خامة ميلتون دافية.",
    features: ["هودي بسوستة وكابوشون", "بنطلون بخيط رباط", "ميلتون دافي"],
    specs: [["اللون", "أسود"], ["النوع", "طقم رجالي"]]
  },
  {
    id: 1116, category: "clothes", csec: "women", vendor: "دُرة", name: "جاكيت سويدي تطريز هاند ميد", reserve: true,
    price: 760, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1116-1.jpg",
    images: ["images/dorra/w1116-1.jpg", "images/dorra/w1116-2.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["أسود", "بيج", "زيتي"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "قطعة بتتكلم عن نفسها. جاكيت سويدي بتطريز هاند ميد متكلف، نفس ترند Zara بس بشغل إيد.",
    details: "جاكيت سويدي بتطريز هاند ميد على الصدر والأكمام، قفلة بأزرار قدام وياقة عادية، وينفع يتلبس لوحده أو فوق توب رقيق. متوفر بتلات ألوان: أسود، بيج، زيتي.",
    features: ["تطريز هاند ميد على الصدر والأكمام", "أزرار قدام", "ياقة عادية", "تلات ألوان"],
    specs: [["الألوان", "أسود، بيج، زيتي"], ["النوع", "جاكيت نسائي"]]
  },
  {
    id: 1117, category: "clothes", csec: "women", vendor: "دُرة", name: "بلوفر مقلم التريند", reserve: true,
    price: 580, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1117-1.jpg",
    images: ["images/dorra/w1117-1.jpg", "images/dorra/w1117-2.jpg", "images/dorra/w1117-3.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["نبيتي", "بمبي", "رمادي"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "بلوفر مقلم التريند خطير، والخطوط العرضية بتدّي شكل مختلف عن أي بلوفر عندك.",
    details: "بلوفر بخطوط عرضية عريضة، قصة واسعة شوية وياقة دائرية، وبيتنسّق في الصور مع جينز واسع. متوفر بتلات تدرجات: نبيتي، بمبي، رمادي.",
    features: ["خطوط عرضية عريضة", "قصة واسعة", "ياقة دائرية", "تلات تدرجات"],
    specs: [["الألوان", "نبيتي، بمبي، رمادي"], ["النوع", "بلوفر نسائي"]]
  },
  {
    id: 1118, category: "clothes", csec: "women", vendor: "دُرة", name: "بالطو جوخ", reserve: true,
    price: 920, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1118-1.jpg",
    images: ["images/dorra/w1118-1.jpg", "images/dorra/w1118-2.jpg", "images/dorra/w1118-3.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["أسود", "نبيتي", "جراي"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "رجع تاني زي ما طلبتوا: بالطو جوخ طويل بكل الألوان.",
    details: "بالطو جوخ طويل بيغطي لتحت الركبة، بيتلبس مفتوح أو مقفول، وياقة كلاسيك. متوفر بأسود، نبيتي، وجراي.",
    features: ["طول لتحت الركبة", "جوخ", "ياقة كلاسيك", "تلات ألوان"],
    specs: [["الألوان", "أسود، نبيتي، جراي"], ["النوع", "بالطو نسائي"]]
  },
  {
    id: 1119, category: "clothes", csec: "women", vendor: "دُرة", name: "جاكيت جلد فرو", reserve: true,
    price: 860, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1119-1.jpg",
    images: ["images/dorra/w1119-1.jpg", "images/dorra/w1119-2.jpg", "images/dorra/w1119-3.jpg", "images/dorra/w1119-4.jpg", "images/dorra/w1119-5.jpg", "images/dorra/w1119-6.jpg", "images/dorra/w1119-7.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["زيتي", "أسود", "بيج", "نبيتي", "كريمي", "بني", "كحلي"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "الأكتر طلبًا وخامته خطيرة. جاكيت جلد فرو بخامة مستوردة تحفة، وحرفيًا كل الألوان اللي نفسكم فيها.",
    details: "جاكيت جلد بفرو على الياقة والحواف، قصة كروب بتقف عند الوسط، وقفلة قدام. الألوان اللي في الكتالوج: زيتي، أسود، بيج، نبيتي، كريمي، بني، كحلي.",
    features: ["فرو على الياقة والحواف", "قصة كروب", "خامة مستوردة", "سبعة ألوان"],
    specs: [["الألوان", "زيتي، أسود، بيج، نبيتي، كريمي، بني، كحلي"], ["النوع", "جاكيت نسائي"]]
  },
  {
    id: 1120, category: "clothes", csec: "women", vendor: "دُرة", name: "جاكيت جلد برجاندي وأسود كروب", reserve: true,
    price: 610, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1120-1.jpg",
    images: ["images/dorra/w1120-1.jpg", "images/dorra/w1120-2.jpg", "images/dorra/w1120-3.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["أسود", "بني", "نبيتي"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "رجع تاني. جاكيت جلد كروب بأنضف خامة، والصور باينة.",
    details: "جاكيت جلد كروب بيقف عند الوسط، ياقة بكلبشات وسوستة قدام، وينفع مع بنطلون واسع أو جينز. متوفر بأسود، بني، ونبيتي.",
    features: ["قصة كروب", "ياقة بكلبشات", "سوستة قدام", "تلات ألوان"],
    specs: [["الألوان", "أسود، بني، نبيتي"], ["النوع", "جاكيت نسائي"]]
  },
  {
    id: 1121, category: "clothes", csec: "women", vendor: "دُرة", name: "جاكيت جينز أديداس", reserve: true,
    price: 810, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1121-1.jpg",
    images: ["images/dorra/w1121-1.jpg", "images/dorra/w1121-2.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["أزرق"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "جاكيت جينز أديداس ترندي وخطير، والجينز تقيل ودرجة اللون تحفة.",
    details: "جاكيت جينز أزرق بقصة كلاسيك، أزرار قدام، جيبين على الصدر بفلاب، وأكمام بأزرار في الآخر، وعليه شعار أديداس.",
    features: ["جينز تقيل", "أزرار قدام", "جيبين بفلاب", "شعار أديداس"],
    specs: [["الألوان", "أزرق"], ["النوع", "جاكيت نسائي"]]
  },
  {
    id: 1122, category: "clothes", csec: "women", vendor: "دُرة", name: "بلوفر بولو", reserve: true,
    price: 640, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1122-1.jpg",
    images: ["images/dorra/w1122-1.jpg", "images/dorra/w1122-2.jpg", "images/dorra/w1122-3.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["كريمي وكحلي", "كحلي وأبيض", "كريمي وأحمر"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "بلوفر بولو، حرفيًا هنكسر بيه الدنيا.",
    details: "بلوفر بياقة بولو وأزرار، بخطوط عرضية وقصة مريحة، وبيتلبس مع جينز أو بنطلون كلاسيك. في الكتالوج بتلات تدرجات: كريمي وكحلي، كحلي وأبيض، كريمي وأحمر.",
    features: ["ياقة بولو", "أزرار", "خطوط عرضية", "تلات تدرجات"],
    specs: [["الألوان", "كريمي وكحلي، كحلي وأبيض، كريمي وأحمر"], ["النوع", "بلوفر نسائي"]]
  },
  {
    id: 1123, category: "clothes", csec: "women", vendor: "دُرة", name: "بلوفر تريكو قطيفة", reserve: true,
    price: 690, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1123-1.jpg",
    images: ["images/dorra/w1123-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["نبيتي", "موف", "أخضر", "أسود", "بيج", "بني"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "بلوفر تريكو قطيفة كلنا بنعشقه، والألوان كتير تحفة كلها أحلى من بعض.",
    details: "بلوفر تريكو بخامة قطيفة، ياقة دائرية وقصة مريحة. الألوان اللي في الكتالوج: نبيتي، موف، أخضر، أسود، بيج، بني.",
    features: ["خامة تريكو قطيفة", "ياقة دائرية", "قصة مريحة", "ستة ألوان"],
    specs: [["الألوان", "نبيتي، موف، أخضر، أسود، بيج، بني"], ["النوع", "بلوفر نسائي"]]
  },
  {
    id: 1124, category: "clothes", csec: "women", vendor: "دُرة", name: "جاكيت جلد شمواه", reserve: true,
    price: 790, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1124-1.jpg",
    images: ["images/dorra/w1124-1.jpg", "images/dorra/w1124-2.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["بني", "بيج", "زيتي", "رمادي"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "جاكيت جلد شمواه بألوان خطيرة، تحفة في اللبس، ورجع تاني زي ما طلبتوا.",
    details: "جاكيت شمواه بقصة كروب، ياقة عادية وسوستة قدام، وبيتنسّق مع بنطلون واسع. الألوان: بني، بيج، زيتي، رمادي.",
    features: ["خامة شمواه", "قصة كروب", "سوستة قدام", "أربع ألوان"],
    specs: [["الألوان", "بني، بيج، زيتي، رمادي"], ["النوع", "جاكيت نسائي"]]
  },
  {
    id: 1125, category: "clothes", csec: "women", vendor: "دُرة", name: "كارد تريكو عجينة", reserve: true,
    price: 610, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1125-1.jpg",
    images: ["images/dorra/w1125-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["جراي", "كافيه", "نبيتي", "بني", "أسود"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "كارد تريكو بخامة عجينة، بألوان كتير تناسب كل ستايل.",
    details: "كارد تريكو بأزرار قدام وقصة طويلة شوية، بيتلبس مفتوح أو مقفول. الألوان: جراي، كافيه، نبيتي، بني، أسود.",
    features: ["أزرار قدام", "قصة طويلة", "يتلبس مفتوح أو مقفول", "خمس ألوان"],
    specs: [["الألوان", "جراي، كافيه، نبيتي، بني، أسود"], ["النوع", "كارد نسائي"]]
  },
  {
    id: 1126, category: "clothes", csec: "women", vendor: "دُرة", name: "جاكيت جبردين حلقات", reserve: true,
    price: 700, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1126-1.jpg",
    images: ["images/dorra/w1126-1.jpg", "images/dorra/w1126-2.jpg", "images/dorra/w1126-3.jpg", "images/dorra/w1126-4.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["أسود", "زيتي", "أحمر", "بني"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "جاكيت جبردين حلقات ترندي وخطير.",
    details: "جاكيت جبردين بقصة قصيرة عند الوسط وياقة واسعة، بيتلبس فوق بلوفر أو قميص. الألوان: أسود، زيتي، أحمر، بني.",
    features: ["جبردين", "قصة قصيرة", "ياقة واسعة", "أربع ألوان"],
    specs: [["الألوان", "أسود، زيتي، أحمر، بني"], ["النوع", "جاكيت نسائي"]]
  },
  {
    id: 1127, category: "clothes", csec: "women", vendor: "دُرة", name: "جاكيت السيزون", reserve: true,
    price: 860, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1127-1.jpg",
    images: ["images/dorra/w1127-1.jpg", "images/dorra/w1127-2.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["أزرق"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "جاكيت السيزون: جينز باستايل ترندي وزراير جولد، خطير بجد.",
    details: "جاكيت جينز أزرق بقصة كروب، أزرار جولد قدام، جيبين على الصدر بفلاب، وأكمام طويلة.",
    features: ["جينز", "زراير جولد", "قصة كروب", "جيبين بفلاب"],
    specs: [["الألوان", "أزرق"], ["النوع", "جاكيت نسائي"]]
  },
  {
    id: 1128, category: "clothes", csec: "women", vendor: "دُرة", name: "جاكيت سويدي", reserve: true,
    price: 700, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1128-1.jpg",
    images: ["images/dorra/w1128-1.jpg", "images/dorra/w1128-2.jpg", "images/dorra/w1128-3.jpg", "images/dorra/w1128-4.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["زيتي", "أسود", "بني"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "جاكيت سويدي ألوانه كلها تحفة، غني عن التعريف، ووصل تكرار بكميات.",
    details: "جاكيت سويدي بقصة كروب وياقة عادية، قفلة قدام، وبيتنسّق مع بنطلون واسع. الألوان: زيتي، أسود، بني.",
    features: ["خامة سويدي", "قصة كروب", "ياقة عادية", "تلات ألوان"],
    specs: [["الألوان", "زيتي، أسود، بني"], ["النوع", "جاكيت نسائي"]]
  },
  {
    id: 1129, category: "clothes", csec: "women", vendor: "دُرة", name: "بيزك شي إن", reserve: true,
    price: 360, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1129-1.jpg",
    images: ["images/dorra/w1129-1.jpg", "images/dorra/w1129-2.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["أبيض", "بيج", "كافيه", "جراي", "نبيتي"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "بيزك شي إن تحفة، بيزك 2 سوستة عجينة.",
    details: "بيزك بسوستتين، بيتلبس تحت جاكيت أو لوحده، وقصته مريحة. الألوان: أبيض، بيج، كافيه، جراي، نبيتي.",
    features: ["سوستتين", "قصة مريحة", "خمس ألوان", "يتلبس تحت أو لوحده"],
    specs: [["الألوان", "أبيض، بيج، كافيه، جراي، نبيتي"], ["النوع", "بيزك نسائي"]]
  },
  {
    id: 1130, category: "clothes", csec: "women", vendor: "دُرة", name: "كت تريكو زراير جولد", reserve: true,
    price: 600, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1130-1.jpg",
    images: ["images/dorra/w1130-1.jpg", "images/dorra/w1130-2.jpg", "images/dorra/w1130-3.jpg", "images/dorra/w1130-4.jpg", "images/dorra/w1130-5.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["زيتي", "نبيتي", "أبيض", "بني"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "كت تريكو بزرار جولد متكلفة، شيك ومودست وخطيرة بجد.",
    details: "كت تريكو بزرار جولد قدام وياقة V، بيتلبس فوق قميص أو بلوفر، وستايله مودست وشيك. الألوان: زيتي، نبيتي، أبيض، بني.",
    features: ["زراير جولد", "ياقة V", "ستايل مودست", "أربع ألوان"],
    specs: [["الألوان", "زيتي، نبيتي، أبيض، بني"], ["النوع", "كت نسائي"]]
  },
  {
    id: 1131, category: "clothes", csec: "women", vendor: "دُرة", name: "هودي ميلتون كباسين بيزك", reserve: true,
    price: 618, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1131-1.jpg",
    images: ["images/dorra/w1131-1.jpg", "images/dorra/w1131-2.jpg", "images/dorra/w1131-3.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["بني", "أحمر", "أصفر"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "هودي ميلتون بكباسين وبيزك، وأكتر حاجة بنحبها كلنا في الشتا.",
    details: "هودي ميلتون أوفر سايز قطن 100%، بكباسين وخيط ربط، وسوسته قدام. الألوان في الكتالوج: بني، أحمر، أصفر.",
    features: ["قطن 100%", "أوفر سايز", "كباسين وخيط ربط", "تلات ألوان"],
    specs: [["الألوان", "بني، أحمر، أصفر"], ["النوع", "هودي نسائي"]]
  },
  {
    id: 1132, category: "clothes", csec: "women", vendor: "دُرة", name: "هودي سوسته", reserve: true,
    price: 575, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1132-1.jpg",
    images: ["images/dorra/w1132-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["أسود", "بني", "نبيتي", "حديدي", "كحلي", "شانيه"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "هودي سوسته لا غني عنه، قطن 100%.",
    details: "هودي بسوسته قدام وكباسين، قطن 100%، وقصة مريحة تنفع للبيت وللخروج. الألوان: أسود، بني، نبيتي، حديدي، كحلي، شانيه.",
    features: ["قطن 100%", "سوسته قدام", "كباسين", "ستة ألوان"],
    specs: [["الألوان", "أسود، بني، نبيتي، حديدي، كحلي، شانيه"], ["النوع", "هودي نسائي"]]
  },
  {
    id: 1134, category: "clothes", csec: "women", vendor: "دُرة", name: "هودي بيزك", reserve: true,
    price: 540, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1134-1.jpg",
    images: ["images/dorra/w1134-1.jpg", "images/dorra/w1134-2.jpg", "images/dorra/w1134-3.jpg", "images/dorra/w1134-4.jpg", "images/dorra/w1134-5.jpg", "images/dorra/w1134-6.jpg", "images/dorra/w1134-7.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["كحلي", "أصفر", "بمبي", "بني", "كريمي", "نبيتي", "أحمر"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "هودي بيزك اللي كلنا هناخد منه كل ألوانه حرفيًا، ترندي وأساسي وعملي.",
    details: "هودي بيزك أوفر سايز قطن 100%، بكباسين وخيط ربط، وبيتنسّق مع جينز أو بنطلون رياضي. الألوان في الكتالوج كتير: كحلي، أصفر، بمبي، بني، كريمي، نبيتي، أحمر.",
    features: ["قطن 100%", "أوفر سايز", "كباسين", "سبعة ألوان"],
    specs: [["الألوان", "كحلي، أصفر، بمبي، بني، كريمي، نبيتي، أحمر"], ["النوع", "هودي نسائي"]]
  },
  {
    id: 1135, category: "clothes", csec: "women", vendor: "دُرة", name: "بلاوز ريب", reserve: true,
    price: 420, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1135-1.jpg",
    images: ["images/dorra/w1135-1.jpg", "images/dorra/w1135-2.jpg", "images/dorra/w1135-3.jpg", "images/dorra/w1135-4.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["أسود", "أصفر", "بني", "نبيتي", "بينك"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "بلاوز ريب خطيرة بكل الألوان، ورجعت تاني زي ما طلبتوا.",
    details: "بلاوز بخامة ريب ضيقة على الجسم، قصة طويلة شوية وياقة عالية، وبيتلبس مع بنطلون واسع. الألوان: أسود، أصفر، بني، نبيتي، بينك.",
    features: ["خامة ريب", "قصة طويلة", "ياقة عالية", "خمس ألوان"],
    specs: [["الألوان", "أسود، أصفر، بني، نبيتي، بينك"], ["النوع", "بلاوز نسائي"]]
  },
  {
    id: 1137, category: "clothes", csec: "women", vendor: "دُرة", name: "دريس شتوي ميلتون ودينيم", reserve: true,
    price: 1650, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1137-1.jpg",
    images: ["images/dorra/w1137-1.jpg", "images/dorra/w1137-2.jpg", "images/dorra/w1137-3.jpg"],
    flavours: ["كريمي ودينيم", "نبيتي"], flavourWord: "اللون",
    sizes: ["مقاس 1 من 50 لـ 80 كيلو", "مقاس 2 من 75 لـ 110 كيلو"],
    badge: "", inStock: true,
    desc: "دريس شتوي بتصميم مميز وشيك وعملي، وبيجمع ما بين الميلتون القطن والدينيم، يعني قطعة واحدة شيك وبتدفّي في نفس الوقت.",
    details: "دريس شتوي من ميلتون قطن مع دينيم، الطول 145 سم من الكتف. مقاس 1 بيلبس من 50 لـ 80 كيلو، ومقاس 2 من 75 لـ 110 كيلو.",
    features: ["ميلتون قطن ودينيم", "الطول 145 سم من الكتف", "مقاسين بالوزن", "قطعة واحدة بتدفّي"],
    specs: [["الألوان", "كريمي ودينيم، نبيتي"], ["المقاسات", "مقاس 1 من 50 لـ 80 كيلو · مقاس 2 من 75 لـ 110 كيلو"], ["النوع", "دريس شتوي"]]
  },
  {
    id: 1138, category: "clothes", csec: "women", vendor: "دُرة", name: "دريس شتوي سمبل", reserve: true,
    price: 1350, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1138-1.jpg",
    images: ["images/dorra/w1138-1.jpg", "images/dorra/w1138-2.jpg", "images/dorra/w1138-3.jpg", "images/dorra/w1138-4.jpg"],
    flavours: ["زيتي", "كحلي", "نبيتي", "زيتوني"], flavourWord: "اللون",
    sizes: ["مقاس 1 من 50 لـ 80 كيلو", "مقاس 2 من 75 لـ 110 كيلو"],
    badge: "", inStock: true,
    desc: "دريس شتوي سمبل وشيك وبدفّي جدًا، مناسب للمشاوير والخروجات اليومية والسريعة.",
    details: "دريس شتوي من ميلتون قطن، الطول 145 سم من الكتف. مقاس 1 بيلبس من 50 لـ 80 كيلو، ومقاس 2 من 75 لـ 110 كيلو. الألوان: زيتي، كحلي، نبيتي، زيتوني.",
    features: ["ميلتون قطن", "الطول 145 سم من الكتف", "مقاسين بالوزن", "مناسب للخروج اليومي"],
    specs: [["الألوان", "زيتي، كحلي، نبيتي، زيتوني"], ["المقاسات", "مقاس 1 من 50 لـ 80 كيلو · مقاس 2 من 75 لـ 110 كيلو"], ["النوع", "دريس شتوي"]]
  },
  {
    id: 1140, category: "clothes", csec: "women", vendor: "دُرة", name: "هودي دريس بسوسته", reserve: true,
    price: 1350, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1140-1.jpg",
    images: ["images/dorra/w1140-1.jpg", "images/dorra/w1140-2.jpg", "images/dorra/w1140-3.jpg"],
    flavours: ["نبيتي", "كريمي", "رمادي"], flavourWord: "اللون",
    sizes: ["مقاس 1 من 60 لـ 80 كيلو", "مقاس 2 من 80 لـ 110 كيلو"],
    badge: "", inStock: true,
    desc: "هودي دريس بسوسته، قطعة واحدة تلبسيها وتخرجي، من غير تفكير.",
    details: "هودي دريس من ميلتون قطن تركي بسوسته وكباسين، الطول 145 سم من الكتف. مقاس 1 من 60 لـ 80 كيلو، ومقاس 2 من 80 لـ 110 كيلو. الألوان: نبيتي، كريمي، رمادي.",
    features: ["ميلتون قطن تركي", "سوسته وكباسين", "الطول 145 سم من الكتف", "تلات ألوان"],
    specs: [["الألوان", "نبيتي، كريمي، رمادي"], ["المقاسات", "مقاس 1 من 60 لـ 80 كيلو · مقاس 2 من 80 لـ 110 كيلو"], ["النوع", "هودي دريس"]]
  },
  {
    id: 1133, category: "clothes", csec: "women", vendor: "دُرة", name: "سويت شيرت السيزون الأحمر", reserve: true,
    price: 675, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1133-1.jpg",
    images: ["images/dorra/w1133-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["أحمر"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "السيزون ده برعاية الأحمر. سويت شيرت أحمر أوفر سايز، طبعة كبيرة على الصدر، وقطعة واحدة تكفي عشان تلفتي النظر.",
    details: "سويت شيرت أحمر أوفر سايز برقبة دائرية، أستيك في الكم وفي آخر القطعة، وطبعة كبيرة بالأبيض على الصدر. بيتلبس مع جينز أو بنطلون رياضي.",
    features: ["أوفر سايز", "رقبة دائرية", "أستيك في الكم والآخر", "طبعة كبيرة على الصدر"],
    specs: [["الألوان", "أحمر"], ["النوع", "سويت شيرت نسائي"]]
  },
  {
    id: 1136, category: "clothes", csec: "women", vendor: "دُرة", name: "دريس شمواه مستورد", reserve: true,
    price: 1499, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1136-1.jpg",
    images: ["images/dorra/w1136-1.jpg", "images/dorra/w1136-2.jpg", "images/dorra/w1136-3.jpg", "images/dorra/w1136-4.jpg", "images/dorra/w1136-5.jpg"],
    flavours: ["كريمي", "نبيتي", "بني", "أسود", "رمادي"], flavourWord: "اللون",
    sizes: ["مقاس 1 من 60 لـ 80 كيلو", "مقاس 2 من 80 لـ 110 كيلو"],
    badge: "", inStock: true,
    desc: "دريس شمواه مستورد طويل، ياقة قميص وأزرار قدام، وكم منفوش بكسرات، شيك ومحتشم في نفس الوقت.",
    details: "دريس طويل بخامة شمواه مستوردة، بياقة قميص وأزرار قدام، وكم منفوش بكسرات، وقصته واسعة ومريحة. مقاس 1 من 60 لـ 80 كيلو، ومقاس 2 من 80 لـ 110 كيلو. الألوان: كريمي، نبيتي، بني، أسود، رمادي.",
    features: ["خامة شمواه مستوردة", "ياقة قميص وأزرار قدام", "كم منفوش بكسرات", "مقاسين بالوزن"],
    specs: [["الألوان", "كريمي، نبيتي، بني، أسود، رمادي"], ["المقاسات", "مقاس 1 من 60 لـ 80 كيلو · مقاس 2 من 80 لـ 110 كيلو"], ["النوع", "دريس شتوي"]]
  },
  {
    id: 1139, category: "clothes", csec: "women", vendor: "دُرة", name: "دريس شتوي بياقة عالية", reserve: true,
    price: 1450, oldPrice: 0, emoji: "👕",
    image: "images/dorra/w1139-1.jpg",
    images: ["images/dorra/w1139-1.jpg", "images/dorra/w1139-2.jpg", "images/dorra/w1139-3.jpg", "images/dorra/w1139-4.jpg", "images/dorra/w1139-5.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["زيتي", "رمادي", "أسود", "نبيتي"], flavourWord: "اللون",
    badge: "", inStock: true,
    desc: "دريس شتوي طويل بياقة عالية وحزام في الوسط، بيحدد القوام ويدفّي في نفس الوقت.",
    details: "دريس طويل بياقة عالية، حزام في الوسط وجيوب، وخامة مبطنة ناعمة. الألوان: زيتي، رمادي، أسود، نبيتي.",
    features: ["ياقة عالية", "حزام في الوسط", "جيوب", "خامة مبطنة"],
    specs: [["الألوان", "زيتي، رمادي، أسود، نبيتي"], ["النوع", "دريس شتوي"]]
  },
  // ---- تلات منتجات دُرة اللي عند عمرو في المخزون (شراء عادي، مش حجز) — ديسمبر 2026 ----
  {
    id: 1141, category: "clothes", csec: "women", vendor: "دُرة", name: "هودي دريس بني بنصف سحاب",
    price: 1050, oldPrice: 1200, emoji: "👗",
    image: "images/dorra/w1141-1.jpg",
    images: ["images/dorra/w1141-1.jpg", "images/dorra/w1141-2.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["بني"], flavourWord: "اللون",
    badge: "خصم 12٪", inStock: true,
    desc: "هودي دريس بني طويل، ياقة عالية بنص سحاب، وكم بكسرات بيدي شكل مرتب. بيتلبس لوحده أو فوق ليجينز، ويدفّي في الشتا من غير ما يتقل.",
    details: "هودي دريس طويل بلون بني، ياقة عالية بنص سحاب قدام، كم طويل بكسرات عند الرسغ، وجيبين على الجنب. قصته واسعة ومريحة، وبيتعمل مع بوت أو سنيكرز.",
    features: ["ياقة عالية بنص سحاب", "كم بكسرات", "جيبين على الجنب", "قصة واسعة ومريحة"],
    specs: [["اللون", "بني"], ["النوع", "هودي دريس"]]
  },
  {
    id: 1142, category: "clothes", csec: "women", vendor: "دُرة", name: "ميني دريس جينز أو لونج شيميز",
    price: 1300, oldPrice: 1500, emoji: "👗",
    image: "images/dorra/w1142-1.jpg",
    images: ["images/dorra/w1142-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["دنيم غامق"], flavourWord: "اللون",
    badge: "خصم 13٪", inStock: true,
    desc: "قطعة واحدة بطقمين: ميني دريس جينز غامق، أو لونج شيميز مفتوح فوق أي حاجة. جيوب على الصدر وأزرار قدام، وتعملي شكلين مختلفين بنفس القطعة.",
    details: "دنيم غامق بقصة طويلة، أزرار قدام وجيوب على الصدر. يتلبس مقفول كميني دريس، أو مفتوح كلونج شيميز فوق دريس أو بنطلون.",
    features: ["دنيم غامق", "أزرار قدام", "جيوب على الصدر", "يتلبس بطريقتين"],
    specs: [["اللون", "دنيم غامق"], ["النوع", "دريس / شيميز جينز"]]
  },
  {
    id: 1143, category: "clothes", csec: "women", vendor: "دُرة", name: "سوت ميلتون",
    price: 1600, oldPrice: 2100, emoji: "👕",
    image: "images/dorra/w1143-1.jpg",
    images: ["images/dorra/w1143-1.jpg"],
    sizeNote: "استفسر عن مقاسك لو متوفر عالواتساب",
    flavours: ["زيتي"], flavourWord: "اللون",
    badge: "خصم 24٪", inStock: true,
    desc: "سوت ميلتون زيتي قطعتين: تونيك طويل بشقوق على الجناب، وبنطلون واسع جداً. موديل محتشم ومريح، وشكله مرتب من أول لبسة.",
    details: "طقم ميلتون بلون زيتي: تونيك طويل بأكمام طويلة وشقوق على الجنبين، وبنطلون واسع جداً. بيتلبس مع سنيكرز أبيض أو بوت.",
    features: ["تونيك طويل بشقوق", "بنطلون واسع جداً", "لون زيتي", "موديل محتشم ومريح"],
    specs: [["اللون", "زيتي"], ["النوع", "طقم (تونيك وبنطلون)"]]
  },
  {
    id: 1241, category: "fatafeet", name: "لبان كلورتس",
    price: 1.5, oldPrice: 0, emoji: "🍬", image: "", images: [], badge: "", inStock: true,
    desc: "لبان كلورتس بالحبة.",
    details: "لبان كلورتس بنكهات متنوعة، بيضاف على الطلب بسهولة.",
    features: [],
    specs: [["العلامة", "كلورتس"]]
  },
  {
    id: 1242, category: "fatafeet", name: "لبان ترايدنت",
    price: 2.5, oldPrice: 0, emoji: "🍬", image: "", images: [], badge: "", inStock: true,
    desc: "لبان ترايدنت بالحبة.",
    details: "لبان ترايدنت بنكهات متنوعة، بيضاف على الطلب بسهولة.",
    features: [],
    specs: [["العلامة", "ترايدنت"]]
  },
  {
    id: 1243, category: "fatafeet", name: "مناديل جيب",
    price: 2.5, oldPrice: 0, emoji: "🧻", image: "", images: [], badge: "", inStock: true,
    desc: "علبة مناديل جيب.",
    details: "مناديل ورقية جيب ناعمة وخفيفة، بتتضاف على الطلب بنقرة.",
    features: [],
    specs: [["النوع", "مناديل جيب"]]
  },

  {
    id: 1244,
    category: "grocery",
    gsec: "drinks",
    supplier: "kollo",
    name: "ماكسي كولا",
    price: 10.5,
    oldPrice: 0,
    emoji: "🥤",
    image: "images/grocery/maxi-cola-250.jpg",
    images: ["images/grocery/maxi-cola-250.jpg", "images/grocery/maxi-cola-300.jpg", "images/grocery/maxi-cola-400.jpg", "images/grocery/maxi-cola-1l.jpg"],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "250 مل", price: 10.5, image: "images/grocery/maxi-cola-250.jpg" },
      { label: "300 مل", price: 15.95, image: "images/grocery/maxi-cola-300.jpg" },
      { label: "400 مل", price: 12.5, image: "images/grocery/maxi-cola-400.jpg" },
      { label: "1 لتر", price: 25.5, image: "images/grocery/maxi-cola-1l.jpg" }
    ],
    desc: "ماكسي كولا",
    details: "ماكسي كولا — كل المقاسات المتوفرة عند كارفور.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1245,
    category: "grocery",
    gsec: "drinks",
    supplier: "kollo",
    name: "في كولا",
    price: 15.5,
    oldPrice: 0,
    emoji: "🥤",
    image: "images/grocery/v-cola-300.jpg",
    images: ["images/grocery/v-cola-300.jpg", "images/grocery/v-cola-diet-300.jpg"],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "300 مل", price: 15.5, image: "images/grocery/v-cola-300.jpg" },
      { label: "دايت 300 مل", price: 15.5, image: "images/grocery/v-cola-diet-300.jpg" }
    ],
    desc: "في كولا",
    details: "في كولا — العادي والدايت 300 مل، من كارفور.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1246,
    category: "grocery",
    gsec: "drinks",
    supplier: "kollo",
    name: "بن شاهين",
    price: 88.5,
    oldPrice: 0,
    emoji: "☕",
    image: "images/grocery/coffee-shahin.jpg",
    images: ["images/grocery/coffee-shahin.jpg"],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "سادة فاتح 100 جم", price: 88.5 },
      { label: "وسط سادة 200 جم", price: 178.5 },
      { label: "توليفة شرقي فاتح 200", price: 178.5 },
      { label: "متوسط محوج 200 جم", price: 221.5 },
      { label: "شرقي سادة فاتح 200", price: 202.5 },
      { label: "شرقي سادة وسط 200", price: 202.5 },
      { label: "شرقي فاتح محوج 200", price: 256.5 },
      { label: "شرقي وسط محوج 200", price: 256.5 },
      { label: "سادة وسط محبهان 200", price: 276.5 },
    ],
    desc: "بن شاهين",
    details: "بن شاهين — أسعار كارفور الرسمية +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1247,
    category: "grocery",
    gsec: "drinks",
    supplier: "kollo",
    name: "حج عرفة",
    price: 200.5,
    oldPrice: 0,
    emoji: "☕",
    image: "images/grocery/coffee-hag-afra.jpg",
    images: ["images/grocery/coffee-hag-afra.jpg"],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "فاتح سادة 200 جم", price: 200.5 },
      { label: "فاتح وسط 200 جم", price: 200.5 },
      { label: "غامق وسط 200 جم", price: 200.5 },
      { label: "فاتح محوج 200 جم", price: 253.5 },
      { label: "غامق محوج 200 جم", price: 253.5 },
      { label: "فاتح 50 جم", price: 61.5 },
      { label: "محوج داكن 50 جم", price: 63.5 },
      { label: "محوج وسط 50 جم", price: 67.5 },
    ],
    desc: "حج عرفة",
    details: "حج عرفة — أسعار كارفور الرسمية +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1248,
    category: "grocery",
    gsec: "drinks",
    supplier: "kollo",
    name: "أبو عوف",
    price: 9.5,
    oldPrice: 0,
    emoji: "☕",
    image: "images/grocery/coffee-abou-auf.jpg",
    images: ["images/grocery/coffee-abou-auf.jpg"],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "فوري 2 في 1 — 10 جم", price: 9.5 },
      { label: "محوج بالهيل 100 جم", price: 172.5 },
      { label: "كلاسيك فوري 100 جم", price: 205.5 },
      { label: "سادة وسط 200 جم", price: 259.5 },
    ],
    desc: "قهوة أبو عوف",
    details: "قهوة أبو عوف — أسعار كارفور الرسمية +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1249,
    category: "grocery",
    gsec: "drinks",
    supplier: "kollo",
    name: "نسكافيه",
    price: 144.5,
    oldPrice: 0,
    emoji: "☕",
    image: "images/grocery/coffee-nescafe.jpg",
    images: ["images/grocery/coffee-nescafe.jpg"],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "كلاسيك 95 جم", price: 145.5 },
      { label: "كلاسيك 190 جم", price: 312.5 },
      { label: "كلاسيك 200 جم", price: 262.5 },
      { label: "3 في 1 — 24 كيس", price: 144.5 },
    ],
    desc: "نسكافيه",
    details: "نسكافيه — أسعار كارفور الرسمية +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1250,
    category: "grocery",
    gsec: "cooking",
    supplier: "kollo",
    name: "سمنة روابي",
    price: 54.5,
    oldPrice: 0,
    emoji: "🫙",
    image: "images/grocery/rawaby-ghee.jpg",
    images: ["images/grocery/rawaby-ghee.jpg"],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "نباتي 350 جم", price: 54.5 },
      { label: "نباتي 700 جم", price: 104.5 },
      { label: "بالقشطة 700 جم", price: 104.5 },
      { label: "نباتي 1.5 كجم", price: 202.5 },
      { label: "بالقشطة 1.5 كجم", price: 202.5 },
      { label: "نباتي 2.5 كجم", price: 316.5 },
    ],
    desc: "سمنة روابي",
    details: "سمنة روابي — أسعار كارفور الرسمية +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1251,
    category: "grocery",
    gsec: "cooking",
    supplier: "kollo",
    name: "زيت كريستال",
    price: 91.5,
    oldPrice: 0,
    emoji: "🫙",
    image: "images/grocery/crystal-oil.jpg",
    images: ["images/grocery/crystal-oil.jpg"],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "700 مل", price: 91.5 },
      { label: "1 لتر", price: 124.5 },
      { label: "1.6 لتر", price: 196.5 },
      { label: "5 لتر", price: 597.5 },
    ],
    desc: "زيت عباد الشمس كريستال",
    details: "زيت عباد الشمس كريستال — أسعار كارفور الرسمية +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1252,
    category: "grocery",
    gsec: "cooking",
    supplier: "kollo",
    name: "خل طبيعي ريحانة 1 لتر",
    price: 21.5,
    oldPrice: 0,
    emoji: "🧴",
    image: "images/grocery/vinegar-rehana.jpg",
    images: ["images/grocery/vinegar-rehana.jpg"],
    badge: "",
    inStock: true,
    desc: "خل طبيعي ريحانة",
    details: "خل طبيعي ريحانة — سعر كارفور الرسمي +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1253,
    category: "grocery",
    gsec: "cooking",
    supplier: "kollo",
    name: "دقيق المزاج 1 كجم",
    price: 26.5,
    oldPrice: 0,
    emoji: "🌾",
    image: "images/grocery/flour-el-mazag.jpg",
    images: ["images/grocery/flour-el-mazag.jpg"],
    badge: "",
    inStock: true,
    desc: "دقيق المزاج لجميع الاستخدامات",
    details: "دقيق المزاج لجميع الاستخدامات — سعر كارفور الرسمي +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1254,
    category: "grocery",
    gsec: "treats",
    supplier: "kollo",
    name: "لبان كلورتس",
    price: 14.5,
    oldPrice: 0,
    emoji: "🍬",
    image: "images/grocery/clorets-gum.jpg",
    images: ["images/grocery/clorets-gum.jpg"],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "16.8 جم", price: 14.5 },
      { label: "35 جم — 25 قطعة", price: 53.5 },
      { label: "67.2 جم — 4 قطع", price: 47.5 },
      { label: "84 جم — 60 قطعة", price: 127.5 },
    ],
    desc: "لبان كلورتس",
    details: "لبان كلورتس — أسعار كارفور الرسمية +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1255,
    category: "grocery",
    gsec: "treats",
    supplier: "kollo",
    name: "لبان ترايدنت",
    price: 14.5,
    oldPrice: 0,
    emoji: "🍬",
    image: "images/grocery/trident-gum.jpg",
    images: ["images/grocery/trident-gum.jpg"],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "13.5 جم", price: 14.5 },
      { label: "7 قطع ليمون وتوت", price: 18.5 },
      { label: "12 قطعة", price: 161.5 },
    ],
    desc: "لبان ترايدنت",
    details: "لبان ترايدنت — أسعار كارفور الرسمية +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1256,
    category: "grocery",
    gsec: "food",
    supplier: "kollo",
    name: "إندومي",
    price: 10.5,
    oldPrice: 0,
    emoji: "🍜",
    image: "",
    images: [],
    badge: "",
    inStock: true,
    flavours: ["لحمة", "دجاج", "خضار", "كاري"],
    desc: "شعرية إندومي سريعة التحضير",
    details: "شعرية إندومي سريعة التحضير — سعر كارفور الرسمي +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1257,
    category: "grocery",
    gsec: "food",
    supplier: "kollo",
    name: "توست بيكي بيكر",
    price: 42.5,
    oldPrice: 0,
    emoji: "🍞",
    image: "",
    images: [],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "سادة 500 جم", price: 42.5 },
      { label: "ردة 500 جم", price: 42.5 },
      { label: "حبوب متنوعة 500 جم", price: 47.5 },
    ],
    desc: "توست بيكي بيكر 500 جم",
    details: "توست بيكي بيكر 500 جم — سعر كارفور الرسمي +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1258,
    category: "grocery",
    gsec: "food",
    supplier: "kollo",
    name: "بيض",
    price: 148.5,
    oldPrice: 0,
    emoji: "🥚",
    image: "",
    images: [],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "أبيض بريميوم 30", price: 148.5 },
      { label: "أحمر 30 بيضة", price: 163.5 },
    ],
    desc: "بيض 30 بيضة",
    details: "بيض 30 بيضة — سعر كارفور الرسمي +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1259,
    category: "grocery",
    gsec: "food",
    supplier: "kollo",
    name: "سكر المزاج",
    price: 30.5,
    oldPrice: 0,
    emoji: "🧂",
    image: "",
    images: [],
    badge: "",
    inStock: true,
    desc: "سكر أبيض المزاج 1 كجم",
    details: "سكر أبيض المزاج 1 كجم — سعر كارفور الرسمي +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1260,
    category: "grocery",
    gsec: "home",
    supplier: "kollo",
    name: "مسحوق غسيل شايني",
    price: 160.5,
    oldPrice: 0,
    emoji: "🧼",
    image: "",
    images: [],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "4 كجم", price: 160.5 },
    ],
    desc: "مسحوق غسيل أوتوماتيك شايني 4 كجم",
    details: "مسحوق غسيل أوتوماتيك شايني 4 كجم — سعر كارفور الرسمي +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1261,
    category: "grocery",
    gsec: "drinks",
    supplier: "kollo",
    name: "مياه أكوا دلتا",
    price: 10.5,
    oldPrice: 0,
    emoji: "💧",
    image: "",
    images: [],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "زجاجة 1.5 لتر", price: 10.5 },
      { label: "كرتونة 1.5 لتر × 12", price: 120.5 },
      { label: "كرتونة 600 مل × 20", price: 119.5 },
      { label: "قارورة 19 لتر", price: 119.5 },
    ],
    desc: "مياه شرب طبيعية أكوا دلتا",
    details: "مياه شرب طبيعية أكوا دلتا — سعر كارفور الرسمي +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1262,
    category: "grocery",
    gsec: "drinks",
    supplier: "kollo",
    name: "مياه دساني",
    price: 11.5,
    oldPrice: 0,
    emoji: "💧",
    image: "",
    images: [],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "زجاجة 1.5 لتر", price: 11.5 },
      { label: "كرتونة 1.5 لتر × 12", price: 131.5 },
      { label: "كرتونة 600 مل × 20", price: 130.5 },
      { label: "قارورة 18.9 لتر", price: 105.5 },
    ],
    desc: "مياه شرب طبيعية دساني",
    details: "مياه شرب طبيعية دساني — سعر كارفور الرسمي +1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1263,
    category: "grocery",
    gsec: "treats",
    supplier: "kollo",
    name: "بالانس بروتين بافس",
    price: 15.5,
    oldPrice: 0,
    emoji: "🍿",
    image: "images/grocery/balance-puffs-cheese.jpg",
    images: ["images/grocery/balance-puffs-cheese.jpg", "images/grocery/balance-puffs-sweet-heat.jpg", "images/grocery/balance-puffs-sweet-corn.jpg"],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "جبنة 70 جم", price: 15.5, image: "images/grocery/balance-puffs-cheese.jpg" },
      { label: "شطة حلوة 70 جم", price: 15.5, image: "images/grocery/balance-puffs-sweet-heat.jpg" },
      { label: "ذرة حلوة 70 جم", price: 15.5, image: "images/grocery/balance-puffs-sweet-corn.jpg" },
    ],
    desc: "مقرمشات بروتين بالانس 70 جم — 15 جم بروتين في الكيس",
    details: "بالانس بروتين بافس 70 جم. سعر كارفور الرسمي 14.99 + 1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1264,
    category: "grocery",
    gsec: "treats",
    supplier: "kollo",
    name: "بالانس بروتين شوتس",
    price: 15.5,
    oldPrice: 0,
    emoji: "🍟",
    image: "images/grocery/balance-shots-sweet-cheese.jpg",
    images: ["images/grocery/balance-shots-sweet-cheese.jpg", "images/grocery/balance-shots-steak-onion.jpg"],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "بالجبنة الحلوة 35 جم", price: 15.5, image: "images/grocery/balance-shots-sweet-cheese.jpg" },
      { label: "ستيك وبصل مكرمل 35 جم", price: 15.5, image: "images/grocery/balance-shots-steak-onion.jpg" },
    ],
    desc: "مقرمشات بروتين بالانس شوتس 35 جم — 10 جم بروتين",
    details: "بالانس بروتين شوتس 35 جم. سعر كارفور الرسمي 14.99 + 1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },
  {
    id: 1265,
    category: "grocery",
    gsec: "treats",
    supplier: "kollo",
    name: "مقرمشات بروتين بالانس",
    price: 15.5,
    oldPrice: 0,
    emoji: "🍘",
    image: "images/grocery/balance-crackers-lemon.jpg",
    images: ["images/grocery/balance-crackers-lemon.jpg", "images/grocery/balance-crackers-chili.jpg"],
    badge: "",
    inStock: true,
    hideVariantWord: true,
    sizes: [
      { label: "ليمون حلو 70 جم", price: 15.5, image: "images/grocery/balance-crackers-lemon.jpg" },
      { label: "فلفل حلو 70 جم", price: 15.5, image: "images/grocery/balance-crackers-chili.jpg" },
    ],
    desc: "مقرمشات بروتين بالانس 70 جم — 15 جم بروتين في الكيس",
    details: "مقرمشات بروتين بالانس 70 جم. سعر كارفور الرسمي 14.99 + 1 جنيه.",
    features: [],
    specs: [["العلامة", "kollo"]]
  },

  // ============================================================
  //  شنط SHR الهاند ميد (ديسمبر 2026) — بالحجز: reserve: true زي دُرة
  //  الزرار بيقول "احجز" والطلب بيتسجل في اللوحة، والدفع كاش عند التسليم (مفيش عربون مقدّم).
  //  البراند "SHR" هو اللي بيخلي الشنط دي تظهر في صفحة ?page=shr لوحدها (sections-data.js).
  //  الصور: images/shr/ — والثامبنالز: images/thumbs/shr/.
  // ============================================================
  {
    id: 1301, category: "bags", brand: "SHR", vendor: "SHR", reserve: true, name: "شنطة خرز أبيض وأسود",
    variantWord: "الكمية",
    sizeNote: "اللون (أبيض أو أسود) هنتفق عليه على واتساب",
    price: 200, oldPrice: 0, emoji: "👜", image: "images/shr/white-black-beaded.jpg", images: ["images/shr/white-black-beaded.jpg"], badge: "عرض", inStock: true,
    sizes: [{ label: "قطعة واحدة", price: 200 }, { label: "قطعتين (عرض)", price: 370, oldPrice: 400 }],
    desc: "شنطة خرز مستطيلة بسلسلة ذهب — القطعة 200، واتنين بـ370 بدل 400.",
    details: "شنطة خرز مستطيلة بقفل بيطبق على بعضه، بسلسلة ذهب رفيعة وبلاطة ذهب صغيرة قدام. الخرز مضفور بالإيد واحدة واحدة، ومتاحة بلونين: أبيض (لؤلؤ) وأسود.",
    features: ["خرز مضفور بالإيد", "سلسلة ذهب رفيعة", "قفل بيطبق", "متاحة أبيض وأسود"],
    specs: [["الألوان", "أبيض، أسود"], ["السلسلة", "ذهبي"], ["العرض", "القطعة 200 · اتنين 370"]]
  },
  {
    id: 1302, category: "bags", brand: "SHR", vendor: "SHR", reserve: true, name: "شنطة قلب أحمر",
    price: 500, oldPrice: 0, emoji: "👜", image: "images/shr/red-heart.jpg", images: ["images/shr/red-heart.jpg"], badge: "", inStock: true,
    desc: "شنطة على شكل قلب، خرز أحمر مضفور بالإيد بإيد مسكة من نفس الخرز.",
    details: "شنطة على شكل قلب بخرز أحمر غامق مضفور بالإيد. المسكة اللي فوق من نفس الخرز، فبتتلبس في الإيد أو على الكتف من غير سلسلة.",
    features: ["شكل قلب", "خرز أحمر مضفور", "مسكة من نفس الخرز", "مناسبة للمناسبات"],
    specs: [["اللون", "أحمر"], ["الشكل", "قلب"], ["المسكة", "خرز"]]
  },
  {
    id: 1303, category: "bags", brand: "SHR", vendor: "SHR", reserve: true, name: "شنطة كريستال أبيض وأسود",
    sizeNote: "اللون (أبيض أو أسود) هنتفق عليه على واتساب",
    price: 675, oldPrice: 0, emoji: "👜", image: "images/shr/crystal-round.jpg", images: ["images/shr/crystal-round.jpg"], badge: "", inStock: true,
    desc: "شنطة كريستال مدورة بحلقتين ذهب، متاحة أبيض وأسود.",
    details: "شنطة مدورة كريستال بلمعة، بحلقتين ذهب مزدوجين مكان المسكة. الخرز الكريستال بيرمي نور خفيف، ومتاحة بلونين: أبيض كريستال وأسود كريستال.",
    features: ["خرز كريستال لامع", "حلقتين ذهب مزدوجين", "شكل مدور", "متاحة أبيض وأسود"],
    specs: [["الألوان", "أبيض، أسود"], ["المسكة", "حلقتين ذهب"], ["الشكل", "مدور"]]
  },
  {
    id: 1304, category: "bags", brand: "SHR", vendor: "SHR", reserve: true, name: "شنطة زرقا بسلسلة",
    price: 525, oldPrice: 0, emoji: "👜", image: "images/shr/blue-chain.jpg", images: ["images/shr/blue-chain.jpg"], badge: "", inStock: true,
    desc: "شنطة خرز أزرق ملكي بسلسلة من نفس الخرز.",
    details: "شنطة خرز أزرق ملكي بمسكة قصيرة من نفس الخرز، ومعاها سلسلة طويلة من الخرز تتحط على الكتف. فيها بلاطة معدن صغيرة قدام.",
    features: ["خرز أزرق ملكي", "سلسلة طويلة من الخرز", "مسكة قصيرة", "بلاطة معدن قدام"],
    specs: [["اللون", "أزرق ملكي"], ["السلسلة", "خرز أزرق"], ["النوع", "كتف / كروس"]]
  },
  {
    id: 1305, category: "bags", brand: "SHR", vendor: "SHR", reserve: true, name: "شنطة حمرا مستطيلة بسلسلة",
    price: 575, oldPrice: 0, emoji: "👜", image: "images/shr/red-rectangle-chain.jpg", images: ["images/shr/red-rectangle-chain.jpg"], badge: "", inStock: true,
    desc: "شنطة مستطيلة بخرز أحمر غامق، مسكة خرز وسلسلة سيلفر.",
    details: "شنطة مستطيلة بخرز أحمر غامق مضفور بإيد، بمسكة قصيرة من نفس الخرز وسلسلة سيلفر طويلة بتتشال. الخرز مدوّر وناعم في الإيد.",
    features: ["خرز أحمر غامق", "مسكة خرز + سلسلة سيلفر", "شكل مستطيل", "تتشال على الكتف"],
    specs: [["اللون", "أحمر غامق"], ["السلسلة", "سيلفر"], ["الشكل", "مستطيل"]]
  },
  {
    id: 1306, category: "bags", brand: "SHR", vendor: "SHR", reserve: true, name: "شنطة لؤلؤ بيضا بحلقتين ذهب",
    price: 525, oldPrice: 0, emoji: "👜", image: "images/shr/white-pearl-gold-ring.jpg", images: ["images/shr/white-pearl-gold-ring.jpg"], badge: "", inStock: true,
    desc: "شنطة لؤلؤ بيضا بحلقتين ذهب وسلسلة ذهب.",
    details: "شنطة لؤلؤ أبيض بخرز لؤلؤ صغير مضفور بإيد، بحلقتين ذهب مكان المسكة وسلسلة ذهب طويلة. مناسبة للفرح والمناسبات.",
    features: ["خرز لؤلؤ أبيض", "حلقتين ذهب", "سلسلة ذهب طويلة", "مناسبة للمناسبات"],
    specs: [["اللون", "أبيض لؤلؤ"], ["المسكة", "حلقتين ذهب"], ["السلسلة", "ذهبي"]]
  },
  {
    id: 1307, category: "bags", brand: "SHR", vendor: "SHR", reserve: true, name: "شنطة كريستال سودا",
    price: 675, oldPrice: 0, emoji: "👜", image: "images/shr/black-crystal.jpg", images: ["images/shr/black-crystal.jpg"], badge: "", inStock: true,
    desc: "شنطة كريستال سودا بمسكة كريستال شفافة.",
    details: "شنطة كريستال سودا لامعة بمسكة من الكريستال الشفاف، وشكلها مستطيل بقفل بيطبق. الكريستال بيرمي لمعة قوية في النور.",
    features: ["خرز كريستال أسود", "مسكة كريستال شفاف", "قفل بيطبق", "لمعة قوية"],
    specs: [["اللون", "أسود"], ["المسكة", "كريستال شفاف"], ["الشكل", "مستطيل"]]
  },
  {
    id: 1308, category: "bags", brand: "SHR", vendor: "SHR", reserve: true, name: "شنطة نبيتي بسلسلة ذهب",
    price: 525, oldPrice: 0, emoji: "👜", image: "images/shr/burgundy-chain.jpg", images: ["images/shr/burgundy-chain.jpg"], badge: "", inStock: true,
    desc: "شنطة نبيتي بخرز مدوّر وسلسلة ذهب طويلة.",
    details: "شنطة نبيتي (لون الخمري) بقفل بيطبق على بعضه، بخرز مدوّر مضفور بإيد وسلسلة ذهب طويلة تتحط على الكتف أو كروس.",
    features: ["لون نبيتي", "خرز مدوّر مضفور", "سلسلة ذهب طويلة", "قفل بيطبق"],
    specs: [["اللون", "نبيتي"], ["السلسلة", "ذهبي"], ["الشكل", "مستطيل بقفل"]]
  },

  // ---------- ساعات Arvex (صفحة البراند) ----------
  {
    id: 1266,
    category: "watches",
    vendor: "Arvex watch",
    name: "ساعة رولكس سكاي دويلر ستيل · مينا أزرق",
    price: 350,
    oldPrice: 0,
    emoji: "⌚",
    image: "images/arvex/p1-sky-blue.jpg",
    images: ["images/arvex/p1-sky-blue.jpg", "images/arvex/p1-sky-blue-side.jpg"],
    badge: "جديد",
    inStock: true,
    desc: "هاي كوبي — مش أصلية. ساعة ستيل بإطار مشرشر ومينا أزرق وسوارة مفصلية — Rolex Sky-Dweller.",
    details: "هاي كوبي — مش أصلية. حلية ستيل مستديرة بإطار مشرشر، مينا أزرق بتقسيمات واضحة، وسوارة ستيل مفصلية بتقفيل آمن. مناسبة للبس اليومي والشغل.",
    features: ["سوارة ستيل مفصلية", "إطار مشرشر", "مينا أزرق"],
    specs: [["الماركة", "Rolex Sky-Dweller"], ["النوع", "هاي كوبي — مش أصلية."], ["المادة", "ستانلس ستيل"], ["السوار", "ستيل مفصلية"], ["المينا", "أزرق"], ["الإطار", "مشرشر"]]
  },
  {
    id: 1267,
    category: "watches",
    vendor: "Arvex watch",
    name: "ساعة رولكس داي ديت ذهبي · مينا أخضر",
    price: 5000,
    oldPrice: 0,
    emoji: "⌚",
    image: "images/arvex/p2-gold-green-1.jpg",
    images: ["images/arvex/p2-gold-green-1.jpg", "images/arvex/p2-gold-green-2.jpg", "images/arvex/p2-gold-green-3.jpg", "images/arvex/p2-gold-green-4.jpg"],
    badge: "جديد",
    inStock: true,
    desc: "هاي كوبي — مش أصلية. ساعة كلاسيك بحلية ذهبية ومينا أخضر وسوارة مفصلية — Rolex Day-Date.",
    details: "هاي كوبي — مش أصلية. ساعة كلاسيك بحلية ذهبية اللون ومينا أخضر، سوارة مفصلية عريضة، وتفاصيل دقيقة على المينا. قطعة تتحط في المناسبات.",
    features: ["سوارة مفصلية", "مينا أخضر"],
    specs: [["الماركة", "Rolex Day-Date"], ["النوع", "هاي كوبي — مش أصلية."], ["اللون", "ذهبي"], ["السوار", "مفصلية"], ["المينا", "أخضر"]]
  },
  {
    id: 1268,
    category: "watches",
    vendor: "Arvex watch",
    name: "ساعة باتيك فيليب بحلية وسادة وسوار جلد",
    price: 500,
    oldPrice: 0,
    emoji: "⌚",
    image: "images/arvex/p3-cushion-silver.jpg",
    images: ["images/arvex/p3-cushion-silver.jpg"],
    badge: "جديد",
    inStock: true,
    flavourWord: "اللون",
    flavours: ["فضي وجلد نبيتي", "أسود وجلد أسود", "أسود وجلد نبيتي"],
    colourImages: {
      "فضي وجلد نبيتي": "images/arvex/p3-cushion-silver.jpg",
      "أسود وجلد أسود": "images/arvex/p3-cushion-black.jpg",
      "أسود وجلد نبيتي": "images/arvex/p3-cushion-burgundy.jpg",
    },
    desc: "هاي كوبي — مش أصلية. حلية وسادة وسوار جلد، بثلاث تركيبات ألوان — Patek Philippe.",
    details: "هاي كوبي — مش أصلية. حلية وسادة (كوشن) بتصميم كلاسيكي وسوار جلد بخياطة ظاهرة. متاحة بتلات تركيبات: مينا فضي بسوار نبيتي، مينا أسود بسوار أسود، ومينا أسود بسوار نبيتي.",
    features: [],
    specs: [["الماركة", "Patek Philippe"], ["النوع", "هاي كوبي — مش أصلية."], ["السوار", "جلد"], ["الحلية", "وسادة"], ["الألوان", "٣"]]
  },
  {
    id: 1269,
    category: "watches",
    vendor: "Arvex watch",
    name: "ساعة كارتير تانك بسوار جلد",
    price: 350,
    oldPrice: 0,
    emoji: "⌚",
    image: "images/arvex/p4-tank-rosegold.jpg",
    images: ["images/arvex/p4-tank-rosegold.jpg"],
    badge: "جديد",
    inStock: true,
    flavourWord: "اللون",
    flavours: ["روز جولد بجلد أسود", "ستيل بجلد أسود", "ستيل بجلد بني"],
    colourImages: {
      "روز جولد بجلد أسود": "images/arvex/p4-tank-rosegold.jpg",
      "ستيل بجلد أسود": "images/arvex/p4-tank-black-set.jpg",
      "ستيل بجلد بني": "images/arvex/p4-tank-brown-set.jpg",
    },
    desc: "هاي كوبي — مش أصلية. حلية مستطيلة ومينا روماني، بسوار جلد — Cartier Tank.",
    details: "هاي كوبي — مش أصلية. ساعة بحلية مستطيلة كلاسيكية ومينا بأرقام رومانية، بسوار جلد. متاحة بتلات تركيبات: روز جولد بجلد أسود، ستيل بجلد أسود، وستيل بجلد بني.",
    features: [],
    specs: [["الماركة", "Cartier Tank"], ["النوع", "هاي كوبي — مش أصلية."], ["السوار", "جلد"], ["الحلية", "مستطيلة"], ["الألوان", "٣"]]
  },
  {
    id: 1270,
    category: "watches",
    vendor: "Arvex watch",
    name: "ساعة هوبلو بحلية مسامير وسوار مطاط",
    price: 500,
    oldPrice: 0,
    emoji: "⌚",
    image: "images/arvex/p5-hublot-rose.jpg",
    images: ["images/arvex/p5-hublot-rose.jpg"],
    badge: "جديد",
    inStock: true,
    flavourWord: "اللون",
    flavours: ["ذهبي وردي", "ستيل"],
    colourImages: {
      "ذهبي وردي": "images/arvex/p5-hublot-rose.jpg",
      "ستيل": "images/arvex/p5-hublot-steel.jpg",
    },
    desc: "هاي كوبي — مش أصلية. ساعة رياضية بحلية مسامير ظاهرة وسوار مطاط، بلونين — Hublot.",
    details: "هاي كوبي — مش أصلية. ساعة رياضية بحلية فيها مسامير ظاهرة وإطار بارز، وسوار مطاط مريح. متاحة بذهبي وردي وستيل.",
    features: [],
    specs: [["الماركة", "Hublot"], ["النوع", "هاي كوبي — مش أصلية."], ["السوار", "مطاط"], ["الحلية", "مسامير ظاهرة"], ["الألوان", "٢"]]
  },
  {
    id: 1271,
    category: "watches",
    vendor: "Arvex watch",
    name: "ساعة كارتير سكلتون بسوار مطاط مثقّب",
    price: 450,
    oldPrice: 0,
    emoji: "⌚",
    image: "images/arvex/p6-skel-white.jpg",
    images: ["images/arvex/p6-skel-white.jpg"],
    badge: "جديد",
    inStock: true,
    flavourWord: "اللون",
    flavours: ["أبيض", "رمادي", "بني", "زيتي", "أزرق", "كحلي"],
    colourImages: {
      "أبيض": "images/arvex/p6-skel-white.jpg",
      "رمادي": "images/arvex/p6-skel-grey.jpg",
      "بني": "images/arvex/p6-skel-brown.jpg",
      "زيتي": "images/arvex/p6-skel-olive.jpg",
      "أزرق": "images/arvex/p6-skel-blue.jpg",
      "كحلي": "images/arvex/p6-skel-navy.jpg",
    },
    desc: "هاي كوبي — مش أصلية. حلية مكشوفة من جوه وسوار مطاط مثقّب، بست ألوان — Cartier skeleton.",
    details: "هاي كوبي — مش أصلية. حلية مكشوفة (سكلتون) بتبيّن التروس من جوه، وسوار مطاط مثقّب. متاحة بست ألوان.",
    features: [],
    specs: [["الماركة", "Cartier skeleton"], ["النوع", "هاي كوبي — مش أصلية."], ["السوار", "مطاط مثقّب"], ["المينا", "سكلتون"], ["الألوان", "٦"]]
  },
  {
    id: 1272,
    category: "watches",
    vendor: "Arvex watch",
    name: "ساعة جلوريا سكوير بحلية مسامير وسوار ستيل",
    price: 1150,
    oldPrice: 0,
    emoji: "⌚",
    image: "images/arvex/p7-square-plain.jpg",
    images: ["images/arvex/p7-square-plain.jpg"],
    badge: "جديد",
    inStock: true,
    flavourWord: "اللون",
    flavours: ["ستيل", "ذهبي", "أسود"],
    colourImages: {
      "ستيل": "images/arvex/p7-square-plain.jpg",
      "ذهبي": "images/arvex/p7-square-two-tone.jpg",
      "أسود": "images/arvex/p7-square-black.jpg",
    },
    desc: "هاي كوبي — مش أصلية. حلية مربعة كبيرة ومسامير ظاهرة على الإطار، بثلاث ألوان — Gloria.",
    details: "هاي كوبي — مش أصلية. حلية مربعة كبيرة بمسامير ظاهرة على الإطار، وسوار ستيل عريض. متاحة بستيل، ذهبي (ذهبي وستيل)، وأسود.",
    features: [],
    specs: [["الماركة", "Gloria"], ["النوع", "هاي كوبي — مش أصلية."], ["المادة", "ستانلس ستيل"], ["السوار", "ستيل مفصلي"], ["الألوان", "٣"]]
  },
  {
    id: 1273,
    category: "watches",
    vendor: "Arvex watch",
    name: "ساعة كارتير سانتوس ستيل",
    price: 350,
    oldPrice: 0,
    emoji: "⌚",
    image: "images/arvex/p8-santos-white.jpg",
    images: ["images/arvex/p8-santos-white.jpg"],
    badge: "جديد",
    inStock: true,
    flavourWord: "اللون",
    flavours: ["أبيض", "أسود", "أزرق"],
    colourImages: {
      "أبيض": "images/arvex/p8-santos-white.jpg",
      "أسود": "images/arvex/p8-santos-black.jpg",
      "أزرق": "images/arvex/p8-santos-blue.jpg",
    },
    desc: "هاي كوبي — مش أصلية. حلية مربعة بمسامير ظاهرة وسوار ستيل، بثلاث ألوان مينا — Cartier Santos.",
    details: "هاي كوبي — مش أصلية. حلية مربعة بحواف منحنية ومسامير ظاهرة على الإطار، وسوار ستيل مفصلي. المينا متاح بأبيض وأسود وأزرق.",
    features: [],
    specs: [["الماركة", "Cartier Santos"], ["النوع", "هاي كوبي — مش أصلية."], ["المادة", "ستانلس ستيل"], ["السوار", "ستيل مفصلي"], ["المينا", "أبيض / أسود / أزرق"]]
  },
  {
    id: 1274,
    category: "watches",
    vendor: "Arvex watch",
    name: "ساعة تومي هيلفيغر كرونوغراف بسوار ميش",
    price: 900,
    oldPrice: 0,
    emoji: "⌚",
    image: "images/arvex/p9-mesh-white.jpg",
    images: ["images/arvex/p9-mesh-white.jpg"],
    badge: "جديد",
    inStock: true,
    flavourWord: "اللون",
    flavours: ["أبيض", "أسود", "أزرق"],
    colourImages: {
      "أبيض": "images/arvex/p9-mesh-white.jpg",
      "أسود": "images/arvex/p9-mesh-black.jpg",
      "أزرق": "images/arvex/p9-mesh-blue.jpg",
    },
    desc: "هاي كوبي — مش أصلية. ساعة كرونوغراف بثلاث عدادات وسوار ميش ستيل، بثلاث ألوان — Tommy Hilfiger.",
    details: "هاي كوبي — مش أصلية. ساعة كرونوغراف بثلاث عدادات صغيرة وسوار ميش ستيل ناعم. المينا متاح بأبيض وأسود وأزرق.",
    features: [],
    specs: [["الماركة", "Tommy Hilfiger"], ["النوع", "هاي كوبي — مش أصلية."], ["السوار", "ميش ستيل"], ["المينا", "أبيض / أسود / أزرق"], ["الألوان", "٣"]]
  },
  // ---------- ساعات Arvex (صفحة البراند) ----------
  {
    id: 1275,
    category: "watches",
    vendor: "Arvex watch",
    name: "ساعة جلوريا أوكتاجون بسوار ستيل متكامل",
    price: 1150,
    oldPrice: 0,
    emoji: "⌚",
    image: "images/arvex/p10-gloria-black-steel.jpg",
    images: ["images/arvex/p10-gloria-black-steel.jpg"],
    badge: "جديد",
    inStock: true,
    flavourWord: "اللون",
    flavours: ["أسود · سوار ستيل", "أسود · سوار أسود", "ذهبي", "فضي"],
    colourImages: {
      "أسود · سوار ستيل": "images/arvex/p10-gloria-black-steel.jpg",
      "أسود · سوار أسود": "images/arvex/p10-gloria-black-black.jpg",
      "ذهبي": "images/arvex/p10-gloria-gold.jpg",
      "فضي": "images/arvex/p10-gloria-silver.jpg",
    },
    desc: "هاي كوبي — مش أصلية. حلية ثمانية الأضلاع وسوار ستيل متكامل، بأربع تركيبات — Gloria.",
    details: "هاي كوبي — مش أصلية. حلية ثمانية الأضلاع بحواف مشطوفة وسوار ستيل متكامل من غير وصلة منفصلة. متاحة بأربع تركيبات: مينا أسود بسوار ستيل، مينا أسود بسوار بوسط أسود، ذهبي (ذهبي وستيل) بمينا فاتح، وستيل بمينا فضي.",
    features: ["حلية ثمانية الأضلاع", "سوار ستيل متكامل", "مينا بتقسيمات"],
    specs: [["الماركة", "Gloria"], ["النوع", "هاي كوبي — مش أصلية."], ["المادة", "ستانلس ستيل"], ["السوار", "ستيل متكامل"], ["الحلية", "ثمانية الأضلاع"], ["الألوان", "٤"]]
  },
  {
    id: 1276,
    category: "watches",
    vendor: "Arvex watch",
    name: "ساعة جلوريا بإطار مشرشر وسوار جوبيلي · مينا أسود",
    price: 1150,
    oldPrice: 0,
    emoji: "⌚",
    image: "images/arvex/p11-gloria-fluted.jpg",
    images: ["images/arvex/p11-gloria-fluted.jpg"],
    badge: "جديد",
    inStock: true,
    desc: "هاي كوبي — مش أصلية. حلية مستديرة بإطار مشرشر وسوار ستيل جوبيلي — Gloria.",
    details: "هاي كوبي — مش أصلية. حلية مستديرة بإطار مشرشر ومينا أسود، وسوار ستيل جوبيلي بحلقات صغيرة. مناسبة للبس اليومي والشغل.",
    features: ["إطار مشرشر", "سوار جوبيلي", "مينا أسود"],
    specs: [["الماركة", "Gloria"], ["النوع", "هاي كوبي — مش أصلية."], ["المادة", "ستانلس ستيل"], ["السوار", "جوبيلي"], ["الإطار", "مشرشر"], ["المينا", "أسود"]]
  }
];


// ============================================================
//  أكواد الخصم
//  code:     الكود اللي العميل بيكتبه (مش فارق حروف كبيرة ولا صغيرة)
//  type:     "percent" = نسبة مئوية، "fixed" = مبلغ ثابت بالجنيه
//  value:    قيمة الخصم (10 = 10% لو percent، أو 10 جنيه لو fixed)
//  minOrder: (اختياري) أقل إجمالي منتجات عشان الكود يشتغل، 0 = من غير حد أدنى
//  expires:  (اختياري) آخر يوم للكود بالشكل "2026-12-31"
//  active:   (اختياري) اكتب false لو عايز توقف الكود من غير ما تمسحه
//  الخصم بيتحسب على إجمالي المنتجات في السلة، ومش بيشمل رسوم التوصيل.
// ============================================================
//  public: false = الكود مش بيظهر في صفحة العروض (بيفضل شغال لو العميل كتبه)
// أكواد الخصم: الكود الوحيد "OPENING" (في settings.js، وبتديره من لوحة الطلبات > المنتجات والعروض > الأكواد).
const COUPONS = [];


// ============================================================
//  سلسلة الطلبات (ستريك): كل ما العميل يطلب في يوم جديد رسوم التوصيل بتقل
//  fees:       رسوم التوصيل في اليوم 1 و2 و3... وآخر رقم هو السقف (0 = مجاني)
//  minOrder:   أقل إجمالي منتجات عشان الطلب يدخل في السلسلة ويخد خصمها
//  maxGapDays: أقصى فرق بين طلبين عشان السلسلة تكمّل (1 = لازم يطلب كل يوم ورا بعض، لو فوّت يوم واحد بس السلسلة بترجع من أول يوم. 2 = مسموح يفوّت يوم)
//  السلسلة محفوظة في متصفح العميل، وبتتأكد منها من رسالة الواتساب (فيها يوم السلسلة وتاريخ آخر طلب).
// ============================================================
const STREAK = {
  fees: [20, 15, 10, 5, 0],
  minOrder: 50,
  maxGapDays: 1
};

// ============================================================
//  توصيل مجاني في مواعيد محددة لمناطق معينة (المدينة الجامعية)
//  areas:         أسماء المناطق (لازم تطابق اللي في STORE.areas بالظبط)
//  times:         مواعيد التوصيل المجاني بنظام 24 ساعة، "16:00" = 4 مساءً
//  leadMinutes:   لازم الطلب يتبعت قبل الميعاد بالمدة دي على الأقل (بالدقايق)
//  العميل بيختار ميعاد من المواعيد دي فالتوصيل بيبقى مجاني، أو "توصيل سريع" بالرسوم العادية.
// ============================================================
const FREE_SLOTS = {
  areas: ["المدينة الجامعية بنات", "المدينة الجامعية شباب"],
  times: ["20:00"],   // ميعاد 4 مساءً اتشال بطلب عمرو. الـ 8 مساءً زي ما هو.
  leadMinutes: 60
};


// ============================================================
//  البانرز الإعلانية (بتظهر فوق في الصفحة الرئيسية وبتتحرك لوحدها)
//  title / text: الكلام اللي على البانر     cta: كلمة الزرار
//  icon:         اسم أيقونة من القايمة اللي في أول index.html (مثلاً gift, bolt, tag, perfume)
//  style:        "navy" كحلي  |  "orange" برتقالي
//  image:        صورة بانر جاهزة (اختياري)، مثلاً "images/banner1.jpg" (لو حطيتها بتظهر بدل التصميم)
//  go:           الضغط على البانر بيودّي فين:
//                  { cat: "perfumes" }  = يفتح تصنيف      { brand: "My Way" } = يفتح براند
//                  { info: "streak" } = يفتح شرح الستريك
//                  { product: 6 } = يفتح منتج              { coupon: "OPENING" } = ينسخ الكود ويطبّقه في السلة
// ============================================================
const BANNERS = [
  { title: "عطور My Way", text: "برفانات My Way بأسعار تبدأ من 140 ج", cta: "تسوق العطور", icon: "perfume", style: "navy", go: { cat: "perfumes" } },
  { title: "كل يوم توصيل أرخص (قريباً)", text: "اطلب كل يوم والتوصيل يوصل لمجاني", cta: "", icon: "bolt", style: "orange", go: {} },
];

// ============================================================
//  الأكثر مبيعاً (الصف المتحرك تحت التصنيفات): اكتب أرقام (id) المنتجات بالترتيب
// ============================================================
const BEST_SELLERS = [23, 30, 24, 31, 35, 37, 41, 12];

// ============================================================
//  تسوق بالبراند: name لازم يطابق brand في المنتج (أو vendor للملابس)
//  logo: صورة لوجو البراند (اختياري) مثلاً "images/brand-myway.png"، ولو فاضية بيظهر icon
// ============================================================
const BRANDS = [
  { name: "My Way", icon: "star", logo: "" },
  { name: "العبدلله", icon: "shirt", logo: "" },
  { name: "الملكة", icon: "pot", logo: "" },
  { name: "العروسة", icon: "drop", logo: "" },
  { name: "الساعة", icon: "basket", logo: "" },
  { name: "نسكافيه", icon: "pot", logo: "" },
  { name: "بونجورنو", icon: "pot", logo: "" },
  { name: "عبور لاند", icon: "basket", logo: "" },
  { name: "بونو", icon: "basket", logo: "", group: "grocery" },
  { name: "الخير", icon: "basket", logo: "", group: "grocery" },
  { name: "هدية", icon: "drop", logo: "", group: "grocery" },
  { name: "حلوة", icon: "drop", logo: "", group: "grocery" },
  { name: "هارفست", icon: "pot", logo: "", group: "grocery" },
  { name: "هاينز", icon: "pot", logo: "", group: "grocery" },
  { name: "فاين", icon: "basket", logo: "", group: "grocery" },
  { name: "فاين فودز", icon: "pot", logo: "", group: "grocery" },
  { name: "روابي", icon: "pot", logo: "", group: "grocery" },
  { name: "البوادي", icon: "pot", logo: "", group: "grocery" },
  { name: "رودس", icon: "basket", logo: "", group: "grocery" },
  { name: "كرانشي", icon: "basket", logo: "", group: "grocery" },
  { name: "شيبسي", icon: "basket", logo: "images/brands/chipsy.jpg", fill: true, group: "grocery" },
  { name: "تايجر", icon: "basket", logo: "images/brands/tiger.jpg", fill: true, group: "grocery" },
  { name: "شيتوس", icon: "basket", logo: "images/brands/cheetos.jpg", fill: true, group: "grocery" },
  { name: "بيج شيبس", icon: "basket", logo: "images/brands/bigchips.jpg", fill: true, group: "grocery" },
  { name: "برينجلز", icon: "basket", logo: "images/brands/pringles.jpg", fill: true, group: "grocery" },
  { name: "خبزة", icon: "basket", logo: "images/brands/khobza.jpg", fill: true, group: "grocery" },
  { name: "كوكاكولا", icon: "drop", logo: "images/brands/coca-cola.jpg", group: "grocery" },
  { name: "بيبسي", icon: "drop", logo: "images/brands/pepsi.jpg", group: "grocery" },
  { name: "ريد بول", icon: "drop", logo: "images/brands/redbull.jpg", group: "grocery" }
];

// ============================================================
//  منتجات مخبّية مؤقتاً لأنها لسه ملهاش صور (مش بتظهر في الموقع)
//  لما تجيب صورة المنتج: انقل المنتج ده جوه PRODUCTS فوق، وحط الصورة في image: و images:
//  (كل المنتجات دي موجودة هنا بالأرقام والأسعار القديمة)
// ============================================================
/*
  {
    id: 1, category: "notebooks", name: "كشكول سلك A4 - 100 ورقة",
    price: 35, oldPrice: 0, emoji: "📓", image: "", images: [], badge: "", inStock: true,
    desc: "ورق ناعم وغلاف قوي، مناسب للمذاكرة والشغل.",
    details: "كشكول سلك بحجم A4 مناسب للمحاضرات والمذاكرة اليومية. الورق ناعم على القلم والتجليد السلك بيسمح تفتحه 360 درجة وتشتغل عليه بسهولة.",
    features: ["ورق ناعم مناسب للأقلام الجاف والرصاص", "تجليد سلك بيتفتح بالكامل", "غلاف قوي مقاوم للتمزق"],
    specs: [["الحجم", "A4"], ["عدد الأوراق", "100 ورقة"], ["نوع الخطوط", "مسطر"]]
  },
  {
    id: 2, category: "notebooks", name: "Notebook هارد كفر - خطوط",
    price: 85, oldPrice: 100, emoji: "📔", image: "", images: [], badge: "خصم", inStock: true,
    desc: "Notebook بغلاف سميك، 120 ورقة بخطوط مريحة للعين.",
    details: "Notebook بغلاف هارد كفر سميك بيحمي الأوراق وبيستحمل الشنطة والاستخدام اليومي. الخطوط خفيفة ومريحة للعين، ومناسب للملاحظات والشغل.",
    features: ["غلاف هارد كفر سميك", "خطوط خفيفة مريحة للعين", "شريطة لتحديد الصفحة"],
    specs: [["الحجم", "A5"], ["عدد الأوراق", "120 ورقة"], ["الغلاف", "هارد كفر"]]
  },
  {
    id: 3, category: "notebooks", name: "Sketchbook للرسم",
    price: 120, oldPrice: 0, emoji: "🎨", image: "", images: [], badge: "جديد", inStock: true,
    desc: "ورق سميك مناسب للرصاص والألوان الخشب.",
    details: "Sketchbook بورق سميك بيستحمل الرصاص والفحم والألوان الخشب من غير ما يتشرّب أو يتخرم. مناسب للمبتدئين والمحترفين.",
    features: ["ورق سميك بدون خطوط", "مناسب للرصاص والفحم والألوان الخشب", "تجليد متين"],
    specs: [["الحجم", "A4"], ["عدد الأوراق", "60 ورقة"], ["وزن الورق", "150 جرام"]]
  },
  {
    id: 4, category: "planners", name: "Planner يومي 2027",
    price: 150, oldPrice: 0, emoji: "📒", image: "", images: [], badge: "جديد", inStock: true,
    desc: "مفكرة منظمة بالأيام والأسابيع مع صفحات للأهداف.",
    details: "Planner منظم بيساعدك تتابع يومك وأسبوعك وأهدافك. فيه صفحات للتخطيط الشهري وقوايم المهام وملاحظات في الآخر.",
    features: ["تخطيط يومي وأسبوعي وشهري", "صفحات للأهداف وقوايم المهام", "غلاف أنيق ومتين"],
    specs: [["السنة", "2027"], ["الحجم", "A5"], ["الغلاف", "هارد كفر"]]
  },
  {
    id: 5, category: "planners", name: "مذكرة جيب صغيرة",
    price: 45, oldPrice: 0, emoji: "📝", image: "", images: [], badge: "", inStock: true,
    desc: "حجم صغير تحطه في جيبك أو شنطتك بسهولة.",
    details: "مذكرة صغيرة الحجم تخليك تسجل أي فكرة أو رقم في أي وقت. خفيفة وسهل تتشال في الجيب أو الشنطة.",
    features: ["حجم جيب خفيف", "ورق مسطر", "مناسبة للملاحظات السريعة"],
    specs: [["الحجم", "A6"], ["عدد الأوراق", "80 ورقة"]]
  },
  {
    id: 6, category: "perfumes", name: "عطر رجالي - Oud Royal",
    price: 350, oldPrice: 400, emoji: "🧴", image: "", images: [], badge: "خصم", inStock: true,
    desc: "عطر شرقي ثابت، حجم 100 مل.",
    details: "عطر رجالي بطابع شرقي دافئ ورائحة عود واضحة. مناسب للمناسبات والسهرات وبيثبت لساعات طويلة.",
    features: ["رائحة شرقية دافئة", "ثبات عالي", "مناسب للمناسبات"],
    specs: [["الحجم", "100 مل"], ["النوع", "رجالي"], ["العائلة العطرية", "شرقي / عود"]]
  },
  {
    id: 7, category: "perfumes", name: "عطر حريمي - Rose Touch",
    price: 320, oldPrice: 0, emoji: "🌹", image: "", images: [], badge: "", inStock: true,
    desc: "رائحة زهرية ناعمة ومناسبة للاستخدام اليومي، حجم 100 مل.",
    details: "عطر حريمي برائحة زهرية ناعمة وخفيفة، مناسب للاستخدام اليومي والخروجات. رقيق من غير ما يكون تقيل.",
    features: ["رائحة زهرية ناعمة", "مناسب للاستخدام اليومي", "زجاجة أنيقة تنفع هدية"],
    specs: [["الحجم", "100 مل"], ["النوع", "حريمي"], ["العائلة العطرية", "زهري"]]
  },
  {
    id: 8, category: "bags", name: "شنطة ظهر Backpack للجامعة",
    price: 450, oldPrice: 0, emoji: "🎒", image: "", images: [], badge: "", inStock: true,
    desc: "مساحة واسعة وجيب للابتوب، خامة مقاومة للمية.",
    details: "Backpack عملية للجامعة والشغل، فيها أكتر من جيب لتنظيم الحاجات وجيب مبطن للابتوب. الخامة مقاومة للمية والحمالات مريحة للظهر.",
    features: ["جيب مبطن للابتوب", "خامة مقاومة للمية", "حمالات مريحة للظهر", "جيوب متعددة للتنظيم"],
    specs: [["الخامة", "قماش مقاوم للمية"], ["مناسبة للابتوب", "حتى 15.6 بوصة"], ["عدد الجيوب", "4"]]
  },
  {
    id: 9, category: "bags", name: "شنطة كتف Tote Bag",
    price: 180, oldPrice: 0, emoji: "👜", image: "", images: [], badge: "", inStock: true,
    desc: "شنطة قماش عملية للخروجات واليوم الدراسي.",
    details: "Tote Bag قماش عملية وخفيفة، بتشيل كتب وحاجات اليوم من غير ما تتعب كتفك. مناسبة للجامعة والخروجات.",
    features: ["قماش متين وخفيف", "مساحة واسعة", "سهلة الغسيل"],
    specs: [["الخامة", "قماش"], ["الاستخدام", "كتف"]]
  },
  {
    id: 10, category: "bags", name: "شنطة لاب توب Sleeve",
    price: 220, oldPrice: 0, emoji: "💼", image: "", images: [], badge: "", inStock: false,
    desc: "حماية ممتازة للابتوب حتى 15.6 بوصة.",
    details: "Sleeve مبطنة بتحمي الابتوب من الخبطات والخدوش. رفيعة وسهل تتحط جوه أي شنطة.",
    features: ["بطانة واقية من الخبطات", "رفيعة وخفيفة", "سوستة متينة"],
    specs: [["المقاس", "حتى 15.6 بوصة"], ["الخامة", "نيوبرين"]]
  },
  {
    id: 43, category: "fatafeet", name: "لبان",
    price: 5, oldPrice: 0, emoji: "🍬", image: "", images: [], badge: "", inStock: true,
    desc: "لبان بنكهات متنوعة.",
    details: "لبان بنكهات متنوعة، تضيفه على طلبك بسهولة.",
    features: [],
    specs: []
  },
  {
    id: 44, category: "fatafeet", name: "ملبس",
    price: 5, oldPrice: 0, emoji: "🍭", image: "", images: [], badge: "", inStock: true,
    desc: "ملبس حلو ومقرمش.",
    details: "ملبس بألوان ونكهات مختلفة، حلو وخفيف.",
    features: [],
    specs: []
  },
  {
    id: 45, category: "fatafeet", name: "مناديل",
    price: 10, oldPrice: 0, emoji: "🧻", image: "", images: [], badge: "", inStock: true,
    desc: "مناديل ورقية جيب.",
    details: "علبة مناديل ورقية ناعمة وخفيفة.",
    features: [],
    specs: []
  }
*/


// ============================================================
//  عروض بلاك فرايداي (أو أي عروض تانية): قسم العروض + بانر في الرئيسية
//  name:     اسم قسم العروض (غيّره في أي وقت: "عروض الشتا" / "عروض رمضان"...)
//  tagline:  الجملة الكبيرة على البانر
//  until:    آخر يوم للعروض بالشكل سنة-شهر-يوم (بيشمل اليوم ده). بعده العروض والبانر بيختفوا والأسعار ترجع لأصلها
//  items:    المنتجات المخفّضة: id المنتج + percent نسبة الخصم (الموقع بيحسب السعر الجديد لوحده)
//            [مؤقت] النسب دي تجريبية، عدّلها زي ما تحب (الحد الأقصى المعلن في tagline = 70%)
// ============================================================
const OFFER = {
  name: "العروض",
  tagline: "",
  until: "",      // فاضي = مفيش عرض ثابت. العروض بتتضاف من لوحة الطلبات (المنتجات والعروض)
  items: []
};

// ============================================================
//  المقترحات (الكلمة التانية في الهيدر): أرقام (id) المنتجات بالترتيب
// ============================================================
const SUGGESTED = [23, 25, 26, 30, 31, 33, 35, 37, 39, 41, 12, 15];
