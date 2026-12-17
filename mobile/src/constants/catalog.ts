import type {
  CookingService,
  MenuCategory,
  PosterSettings,
  SmartImageCatalogItem,
} from "@/types";

export const CUSTOMER_CATEGORY_TABS = [
  { id: "all", label: "الكل" },
  { id: "favorites", label: "المفضلة" },
  { id: "fish", label: "أسماك طازجة" },
  { id: "shrimp", label: "جمبري وسيفود" },
  { id: "frozen", label: "مجمدات ورنجة" },
  { id: "offers", label: "عروض وتخفيضات" },
  { id: "sides", label: "أرز وسلطات" },
] as const;

export const ADMIN_CATEGORY_OPTIONS: Array<{
  value: MenuCategory;
  label: string;
}> = [
  { value: "fish", label: "أسماك طازجة" },
  { value: "fish offers", label: "أسماك وعروض" },
  { value: "shrimp", label: "جمبري وسيفود" },
  { value: "shrimp offers", label: "جمبري وعروض" },
  { value: "frozen", label: "مجمدات ورنجة" },
  { value: "frozen offers", label: "مجمدات وعروض" },
  { value: "sides", label: "أرز وسلطات" },
];

export const ADMIN_FILTER_PILLS = [
  { id: "all", label: "الكل" },
  { id: "available", label: "المتاح" },
  { id: "hidden", label: "المخفي" },
  { id: "fish", label: "أسماك" },
  { id: "shrimp", label: "جمبري" },
  { id: "frozen", label: "مجمدات" },
  { id: "sides", label: "أرز وسلطات" },
] as const;

export const STORE_LOCATION = {
  latitude: 31.1647759,
  longitude: 29.8717646,
  mapsUrl: "https://maps.app.goo.gl/egyiJYxzKgPN2BZZ6",
  hours: "يومياً من 10:00 صباحاً إلى 6:00 مساءً",
  deliveryAreas:
    "توصيل سريع للورديان، القباري، مينا البصل، المكس، كرموز، الدخيلة، العجمي، وجميع مناطق الإسكندرية (حساب التوصيل حسب المكان).",
};

export const FAQ_ITEMS = [
  {
    q: "أين يقع محل أسماك أبو عمار في الإسكندرية؟",
    a: "يقع محل أسماك أبو عمار في الورديان، الإسكندرية: شارع عبد الكريم، متفرع من شارع القفال، بجوار فرن السعادة وخلف بيتزا مكاني.",
  },
  {
    q: "ما هي أرقام طلب الدليفري والتوصيل لأسماك أبو عمار؟",
    a: "يمكنكم التواصل والطلب مباشرة عبر الهاتف أو الواتساب على أرقام المحل الرسمية (فودافون كاش / أورانج كاش) الموجودة في صفحة المحل.",
  },
  {
    q: "ما هي مواعيد العمل واستقبال طلبات الأسماك؟",
    a: "المحل يستقبل طلباتكم يومياً طوال أيام الأسبوع من الساعة 10:00 صباحاً وحتى 6:00 مساءً لشراء الأسماك الطازجة وتجهيز خدمات التسوية والطهي.",
  },
  {
    q: "ما هي خدمات وطرق تسوية وطهي الأسماك المتاحة؟",
    a: "نوفر قلي، سنجاري إسكندراني، شوي فحم، شوي بالردة وحشو بالخلطة، صواني صلصة مسبكة، صواني بطاطس بالسمك، وتسوية الجمبري والكابوريا (بترفلاي، وايت صوص، ريد صوص).",
  },
  {
    q: "ما هي طرق الدفع المتاحة لدى أسماك أبو عمار؟",
    a: "الدفع نقدي (كاش) عند الاستلام، أو عبر فودافون كاش وأورانج كاش.",
  },
  {
    q: "ما هي المناطق القريبة التي يخدمها ويوصل إليها المحل؟",
    a: "نخدم الورديان، القباري، مينا البصل، المكس، كرموز، الدخيلة، العجمي، ومحطة الرمل، مع توصيل سريع لجميع مناطق الإسكندرية.",
  },
  {
    q: "هل أسعار السمك والجمبري محدثة يومياً؟",
    a: "نعم، يتم تحديث منيو وأسعار أسماك أبو عمار يومياً حسب صيد اليوم وسعر السوق في الورديان والإسكندرية.",
  },
];

export const DEFAULT_COOKING_SERVICES: CookingService[] = [
  { title: "قلي / سنجاري / شوي فحم", price: "45 ج.م" },
  { title: "شوي حشو بالردة والخلطة", price: "30 ج.م" },
  { title: "صواني صلصة مسبكة", price: "50 ج.م" },
  { title: "صينية بطاطس بالسمك", price: "60 ج.م" },
  { title: "تسوية جمبري بجميع أنواعه", price: "50 ج.م" },
  { title: "تسوية كابوريا", price: "40 / 45 ج.م" },
];

export const DEFAULT_POSTER_SETTINGS: PosterSettings = {
  order_banner:
    "الطلب عبر التليفون أو الواتساب فقط • يوجد خدمة توصيل (حسب المكان)",
  phone1_label: "فودافون كاش / اتصال:",
  phone1: "0106 177 7570",
  phone2_label: "أورانج كاش / اتصال:",
  phone2: "0127 760 0045",
  address:
    "📍 الورديان، الإسكندرية — شارع عبد الكريم، متفرع من شارع القفال، بجوار فرن السعادة وخلف بيتزا مكاني.",
  footer_note:
    "ملاحظة: الأسعار غير شاملة التسوية أو السلطات • وعلى الله التساهيل",
  cooking_note:
    "✨ بترفلاي · وايت صوص بموتزاريلا · ريد صوص (من ربع كيلو لكيلو)",
};

export const SMART_IMAGE_CATALOG: SmartImageCatalogItem[] = [
  { file: "tilapia.webp", title: "بلطي بلدي طازج (نيء)", cat: "fish", cat_label: "أسماك طازجة", keywords: ["بلطي", "بلطى", "مشط", "شبار"] },
  { file: "mullet.webp", title: "بوري بلدي طازج (نيء)", cat: "fish", cat_label: "أسماك طازجة", keywords: ["بوري", "بورى", "طوبار"] },
  { file: "raw-loot.jpg", title: "لوت بحر فاخر (نيء)", cat: "fish", cat_label: "أسماك طازجة", keywords: ["لوت"] },
  { file: "raw-saraghis.jpg", title: "شراغيش بحر (نيء)", cat: "fish", cat_label: "أسماك طازجة", keywords: ["شراغيش", "شرغوش"] },
  { file: "seabream.webp", title: "دنيس بلدي طازج (نيء)", cat: "fish", cat_label: "أسماك طازجة", keywords: ["دنيس", "دنيز"] },
  { file: "red-mullet.webp", title: "مرجان بلدي أحمر (نيء)", cat: "fish", cat_label: "أسماك طازجة", keywords: ["مرجان", "بربوني"] },
  { file: "seabass.webp", title: "قاروص بلدي (نيء)", cat: "fish", cat_label: "أسماك طازجة", keywords: ["قاروص", "قاروس"] },
  { file: "grouper.webp", title: "وقار بلدي طازج (نيء)", cat: "fish", cat_label: "أسماك طازجة", keywords: ["وقار", "هامور"] },
  { file: "sole.webp", title: "سمك موسى بلدي (نيء)", cat: "fish", cat_label: "أسماك طازجة", keywords: ["موسى", "موسي"] },
  { file: "salmon.webp", title: "سلمون طازج (نيء)", cat: "fish", cat_label: "أسماك طازجة", keywords: ["سلمون"] },
  { file: "sardine.webp", title: "سردين بلدي (نيء)", cat: "fish", cat_label: "أسماك طازجة", keywords: ["سردين", "بساريا"] },
  { file: "raw-shrimp-jumbo.jpg", title: "جمبري جامبو / سوبر جامبو (نيء)", cat: "shrimp", cat_label: "جمبري وسيفود", keywords: ["جمبري جامبو", "سوبر جامبو"] },
  { file: "shrimp.webp", title: "جمبري مزارع / إماراتي كبير (نيء)", cat: "shrimp", cat_label: "جمبري وسيفود", keywords: ["جمبري", "شرمب"] },
  { file: "crab.webp", title: "كابوريا بلدي نتيات (نيئة)", cat: "shrimp", cat_label: "جمبري وسيفود", keywords: ["كابوريا"] },
  { file: "raw-cuttlefish-roe.jpg", title: "بيض سبيط طازج (نيء)", cat: "shrimp", cat_label: "جمبري وسيفود", keywords: ["بيض سبيط"] },
  { file: "calamari.webp", title: "سبيط أبيض لحم صافي (نيء)", cat: "shrimp", cat_label: "جمبري وسيفود", keywords: ["سبيط", "كاليماري"] },
  { file: "cuttlefish.webp", title: "سبيط بلدي كامل (نيء)", cat: "shrimp", cat_label: "جمبري وسيفود", keywords: ["سبيط بلدي"] },
  { file: "raw-clams.jpg", title: "جندوفلي عالفرازة (نيء)", cat: "shrimp", cat_label: "جمبري وسيفود", keywords: ["جندوفلي", "بلح بحر"] },
  { file: "mackerel.webp", title: "شاخورة / ماكريل هولندي", cat: "frozen", cat_label: "مجمدات ورنجة", keywords: ["شاخورة", "ماكريل"] },
  { file: "raw-bonito.jpg", title: "بلاميطة بحر (نيء)", cat: "frozen", cat_label: "مجمدات ورنجة", keywords: ["بلاميطة"] },
  { file: "raw-herring.jpg", title: "رنجة هولندي مبطرخة", cat: "frozen", cat_label: "مجمدات ورنجة", keywords: ["رنجة"] },
  { file: "fillet.webp", title: "فيليه أبيض مجمد", cat: "frozen", cat_label: "مجمدات ورنجة", keywords: ["فيليه"] },
  { file: "dish-rice-sayadiya.webp", title: "أرز صيادية إسكندراني", cat: "sides", cat_label: "أرز ومقبلات", keywords: ["ارز صيادية", "رز"] },
  { file: "side-mosaqaa.jpg", title: "مسقعة باذنجان بلدي", cat: "sides", cat_label: "أرز ومقبلات", keywords: ["مسقعة"] },
  { file: "side-tahina.jpg", title: "طحينة سمسم بيضاء", cat: "sides", cat_label: "أرز ومقبلات", keywords: ["طحينة"] },
  { file: "side-salad.jpg", title: "سلطة خضراء بلدي", cat: "sides", cat_label: "أرز ومقبلات", keywords: ["سلطة"] },
  { file: "side-baba-ghanoush.jpg", title: "بابا غنوج مشوي", cat: "sides", cat_label: "أرز ومقبلات", keywords: ["بابا غنوج"] },
  { file: "dish-bolti-combo.webp", title: "بلطي مقلي ومشوي (مسوي)", cat: "fish", cat_label: "أطباق جاهزة", keywords: ["بلطي مقلي"] },
  { file: "dish-bouri-singari.webp", title: "بوري سنجاري بالفرن", cat: "fish", cat_label: "أطباق جاهزة", keywords: ["بوري سنجاري"] },
  { file: "dish-denis-grilled.webp", title: "دنيس مشوي زيت وليمون", cat: "fish", cat_label: "أطباق جاهزة", keywords: ["دنيس مشوي"] },
  { file: "dish-shrimp-jumbo.webp", title: "جمبري جامبو (مسوي)", cat: "shrimp", cat_label: "أطباق جاهزة", keywords: ["جمبري مشوي"] },
  { file: "tajin-shrimp.webp", title: "طاجن جمبري إسكندراني", cat: "sides", cat_label: "طواجن وشوربة", keywords: ["طاجن جمبري"] },
  { file: "gallery-soup.webp", title: "شوربة سيفود بالكريمة", cat: "sides", cat_label: "طواجن وشوربة", keywords: ["شوربة سيفود"] },
  { file: "gallery-feast.webp", title: "صينية عروض ملوكية", cat: "fish offers", cat_label: "صواني وعروض", keywords: ["صينية ملوكية"] },
];
