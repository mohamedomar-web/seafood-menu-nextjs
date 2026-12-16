import React from "react";
import {
  buildWhatsAppUrl,
  cleanAddressText,
  toEgyptWhatsAppNumber,
} from "@/lib/contact";
import { DEFAULT_POSTER_SETTINGS } from "@/lib/defaults";
import { getSiteUrl } from "@/lib/site";
import type { MenuItem, PosterSettings } from "@/lib/types";

export function JsonLdSchema({
  posterSettings = DEFAULT_POSTER_SETTINGS,
  items = [],
}: {
  posterSettings?: PosterSettings;
  items?: MenuItem[];
}) {
  const siteUrl = getSiteUrl();
  const availableItems = items.filter((it) => it.available);
  const menuItemsSchema = availableItems.map((item) => {
    const numericPrice = Number(String(item.price || "").replace(/[^\d.]/g, ""));
    return {
      "@type": "MenuItem",
      name: item.title,
      ...(item.desc ? { description: item.desc } : {}),
      ...(Number.isFinite(numericPrice) && numericPrice > 0
        ? {
            offers: {
              "@type": "Offer",
              price: numericPrice,
              priceCurrency: "EGP",
              availability: "https://schema.org/InStock",
            },
          }
        : {}),
    };
  });
  const phone1 = posterSettings.phone1 || DEFAULT_POSTER_SETTINGS.phone1;
  const phone2 = posterSettings.phone2 || DEFAULT_POSTER_SETTINGS.phone2;
  const addressText = cleanAddressText(
    posterSettings.address || DEFAULT_POSTER_SETTINGS.address
  );

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "أسماك أبو عمار",
        inLanguage: "ar-EG",
        description:
          "مطعم ومحل أسماك أبو عمار بالورديان الإسكندرية — أسماك طازجة يومياً، تسوية على الفحم وقلي وسنجاري وصواني وتوصيل سريع لغرب الإسكندرية.",
      },
      {
        "@type": ["Restaurant", "SeafoodRestaurant"],
        "@id": `${siteUrl}/#restaurant`,
        name: "أسماك أبو عمار",
        alternateName: [
          "Abu Ammar Seafood",
          "اسماك ابو عمار",
          "أسماك أبو عمار الورديان",
          "محل أسماك أبو عمار",
          "مطعم أسماك أبو عمار",
          "محل سمك أبو عمار الورديان",
        ],
        description:
          "مطعم ومحل أسماك أبو عمار بالورديان الإسكندرية — أسماك طازجة يومياً صيد اليوم من مراكب الإسكندرية، تسوية على الفحم، قلي، سنجاري، صواني وطواجن، وتوصيل سريع للورديان وغرب الإسكندرية والمناطق القريبة.",
        keywords:
          "محل سمك قريب، مطعم سمك قريب مني، أقرب محل سمك، مطعم سي فود قريب مني، أسماك أبو عمار، أسعار السمك اليوم في الإسكندرية، أسعار السمك اليوم بالورديان، منيو أسماك أبو عمار، سمك الورديان، سمك غرب الإسكندرية، مأكولات بحرية الإسكندرية، دليفري سمك",
        url: siteUrl,
        logo: `${siteUrl}/images/abu-ammar-logo.png`,
        image: [
          `${siteUrl}/images/og-share.jpg`,
          `${siteUrl}/images/dish-shrimp-jumbo.webp`,
          `${siteUrl}/images/dish-bouri-singari.webp`,
          `${siteUrl}/images/dish-denis-grilled.webp`,
          `${siteUrl}/images/dish-bolti-combo.webp`,
          `${siteUrl}/images/dish-calamari-tagine.webp`,
          `${siteUrl}/images/abu-ammar-logo.png`,
        ],
        telephone: [
          `+${toEgyptWhatsAppNumber(phone1)}`,
          `+${toEgyptWhatsAppNumber(phone2)}`,
        ],
        priceRange: "$$",
        servesCuisine: [
          "Seafood",
          "Egyptian",
          "مأكولات بحرية",
          "أسماك طازجة",
          "مشويات سي فود",
          "سمك مشوي",
          "سمك مقلي",
          "جمبري",
          "سنجاري",
          "صواني سمك",
        ],
        openingHours: "Mo-Su 10:00-18:00",
        areaServed: [
          {
            "@type": "GeoCircle",
            geoMidpoint: {
              "@type": "GeoCoordinates",
              latitude: 31.1647759,
              longitude: 29.8717646,
            },
            geoRadius: "15000",
          },
          { "@type": "City", name: "الإسكندرية" },
          { "@type": "Place", name: "الورديان" },
          { "@type": "Place", name: "القباري" },
          { "@type": "Place", name: "مينا البصل" },
          { "@type": "Place", name: "المكس" },
          { "@type": "Place", name: "كرموز" },
          { "@type": "Place", name: "الدخيلة" },
          { "@type": "Place", name: "العجمي" },
          { "@type": "Place", name: "غرب الإسكندرية" },
          { "@type": "Place", name: "محطة الرمل" },
          { "@type": "Place", name: "المنشية" },
        ],
        menu: `${siteUrl}/#menu`,
        ...(menuItemsSchema.length > 0
          ? {
              hasMenu: {
                "@type": "Menu",
                "@id": `${siteUrl}/#menu`,
                name: "منيو وأسعار أسماك أبو عمار اليوم",
                inLanguage: "ar-EG",
                hasMenuItem: menuItemsSchema,
              },
            }
          : {}),
        sameAs: ["https://www.facebook.com/profile.php?id=100063910899006"],
        address: {
          "@type": "PostalAddress",
          streetAddress: addressText,
          addressLocality: "الورديان",
          addressRegion: "الإسكندرية",
          postalCode: "21553",
          addressCountry: "EG",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: 31.1647759,
          longitude: 29.8717646,
        },
        hasMap: "https://maps.app.goo.gl/egyiJYxzKgPN2BZZ6",
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: [
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
              "Sunday",
            ],
            opens: "10:00",
            closes: "18:00",
          },
        ],
        paymentAccepted: "Cash, Vodafone Cash, Orange Cash",
        currenciesAccepted: "EGP",
        potentialAction: {
          "@type": "OrderAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: buildWhatsAppUrl(
              phone1,
              "مرحباً أسماك أبو عمار، أود الاستفسار والطلب الآن"
            ),
            actionPlatform: [
              "http://schema.org/DesktopWebPlatform",
              "http://schema.org/MobileWebPlatform",
            ],
          },
          deliveryMethod: "http://purl.org/goodrelations/v1#DeliveryModeOwnFleet",
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${siteUrl}/#faq`,
        mainEntity: [
          {
            "@type": "Question",
            name: "أين يقع محل أسماك أبو عمار في الإسكندرية؟",
            acceptedAnswer: {
              "@type": "Answer",
              text: "يقع محل أسماك أبو عمار في الورديان، الإسكندرية: شارع عبد الكريم، متفرع من شارع القفال، بجوار فرن السعادة وخلف بيتزا مكاني. كما يمكنكم فتح الموقع المباشر عبر خرائط جوجل بكل سهولة.",
            },
          },
          {
            "@type": "Question",
            name: "ما هي أرقام طلب الدليفري والتوصيل لأسماك أبو عمار؟",
            acceptedAnswer: {
              "@type": "Answer",
              text: `يمكنكم التواصل والطلب مباشرة عبر الهاتف أو الواتساب على الأرقام: فودافون كاش / اتصال ${phone1}، وأورانج كاش / اتصال ${phone2}. التوصيل متوفر لجميع المناطق (حساب التوصيل حسب المكان).`,
            },
          },
          {
            "@type": "Question",
            name: "ما هي مواعيد العمل واستقبال طلبات الأسماك؟",
            acceptedAnswer: {
              "@type": "Answer",
              text: "نستقبل طلباتكم يومياً طوال أيام الأسبوع من الساعة 10:00 صباحاً وحتى 6:00 مساءً للأسماك الطازجة، وتجهيز التسوية، وخدمات الدليفري.",
            },
          },
          {
            "@type": "Question",
            name: "ما هي خدمات وطرق تسوية وطهي الأسماك المتوفرة؟",
            acceptedAnswer: {
              "@type": "Answer",
              text: "نوفر جميع طرق الطهي والتسوية الاحترافية: قلي، سنجاري إسكندراني، شوي على الفحم، شوي بالردة والحشو بالخلطة، صواني صلصة مسبكة، صينية بطاطس بالسمك، وتسوية الجمبري والكابوريا بجميع صوصاتها (بترفلاي، وايت صوص بالموتزاريلا، ريد صوص).",
            },
          },
          {
            "@type": "Question",
            name: "ما هي طرق الدفع المتاحة لدى أسماك أبو عمار؟",
            acceptedAnswer: {
              "@type": "Answer",
              text: `نوفر الدفع النقدي (كاش) عند الاستلام أو في المحل، وكذلك التحويل الإلكتروني الفوري عبر فودافون كاش على رقم ${phone1}، وأورانج كاش على رقم ${phone2}.`,
            },
          },
          {
            "@type": "Question",
            name: "ما هي المناطق القريبة التي يخدمها ويوصل إليها محل أسماك أبو عمار؟",
            acceptedAnswer: {
              "@type": "Answer",
              text: "يقع محل ومطعم أسماك أبو عمار في قلب الورديان ليخدم الباحثين عن أقرب محل سمك أو مطعم أسماك قريب في غرب الإسكندرية، بما في ذلك الورديان، القباري، مينا البصل، المكس، كرموز، الدخيلة، العجمي، ومحطة الرمل، مع خدمة توصيل سريعة لجميع مناطق الإسكندرية حسب المكان.",
            },
          },
          {
            "@type": "Question",
            name: "هل أسعار السمك والجمبري في منيو أسماك أبو عمار محدثة يومياً؟",
            acceptedAnswer: {
              "@type": "Answer",
              text: "نعم، يتم تحديث منيو وأسعار أسماك أبو عمار يومياً على الموقع حسب صيد اليوم وسعر السوق في الورديان والإسكندرية، وتشمل أسعار البلطي والبوري والدنيس والجمبري والسبيط وطرق التسوية المختلفة، ويمكنك الطلب مباشرة عبر واتساب أو الهاتف.",
            },
          },
        ],
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
