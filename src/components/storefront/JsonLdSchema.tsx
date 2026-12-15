import React from "react";
import {
  buildWhatsAppUrl,
  cleanAddressText,
  toEgyptWhatsAppNumber,
} from "@/lib/contact";
import { DEFAULT_POSTER_SETTINGS } from "@/lib/defaults";
import type { PosterSettings } from "@/lib/types";

export function JsonLdSchema({
  posterSettings = DEFAULT_POSTER_SETTINGS,
}: {
  posterSettings?: PosterSettings;
}) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const phone1 = posterSettings.phone1 || DEFAULT_POSTER_SETTINGS.phone1;
  const phone2 = posterSettings.phone2 || DEFAULT_POSTER_SETTINGS.phone2;
  const addressText = cleanAddressText(
    posterSettings.address || DEFAULT_POSTER_SETTINGS.address
  );

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Restaurant", "SeafoodRestaurant"],
        "@id": `${siteUrl}/#restaurant`,
        name: "أسماك أبو عمار",
        alternateName: [
          "Abu Ammar Seafood",
          "اسماك ابو عمار",
          "أسماك أبو عمار الورديان",
          "محل أسماك أبو عمار",
        ],
        description:
          "أسماك طازجة يومياً صيد اليوم من مراكب الإسكندرية، وخدمات تسوية متقنة (مشوي على الفحم، مقلي، سنجاري، صواني وطواجن)، وتوصيل لجميع مناطق الإسكندرية.",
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
        ],
        menu: `${siteUrl}/#menu`,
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
              text: "يمكنكم التواصل والطلب مباشرة عبر الهاتف أو الواتساب على الأرقام: فودافون كاش / اتصال 01061777570، وأورانج كاش / اتصال 01277600045. التوصيل متوفر لجميع المناطق (حساب التوصيل حسب المكان).",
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
              text: "نوفر الدفع النقدي (كاش) عند الاستلام أو في المحل، وكذلك التحويل الإلكتروني الفوري عبر فودافون كاش على رقم 01061777570، وأورانج كاش على رقم 01277600045.",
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
