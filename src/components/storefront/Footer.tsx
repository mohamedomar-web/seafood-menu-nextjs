import React from "react";
import Image from "next/image";
import { Heart, MapPin, Navigation, Phone, Share2 } from "lucide-react";
import { FacebookIcon, WhatsAppIcon } from "@/components/BrandIcons";
import { CopyPhoneButton } from "@/components/storefront/CopyPhoneButton";
import { StoreStatusBadge } from "@/components/storefront/StoreStatusBadge";
import { WhatsAppQrCard } from "@/components/storefront/WhatsAppQrModal";
import {
  buildWhatsAppUrl,
  cleanAddressText,
  stripPhoneToTel,
} from "@/lib/contact";
import { DEFAULT_POSTER_SETTINGS } from "@/lib/defaults";
import { getSiteUrl } from "@/lib/site";
import type { PosterSettings } from "@/lib/types";

export function Footer({
  posterSettings = DEFAULT_POSTER_SETTINGS,
}: {
  posterSettings?: PosterSettings;
}) {
  const phone1 = posterSettings.phone1 || DEFAULT_POSTER_SETTINGS.phone1;
  const phone2 = posterSettings.phone2 || DEFAULT_POSTER_SETTINGS.phone2;
  const tel1 = stripPhoneToTel(phone1);
  const tel2 = stripPhoneToTel(phone2);
  const addressText = cleanAddressText(
    posterSettings.address || DEFAULT_POSTER_SETTINGS.address
  );

  const waUrl = buildWhatsAppUrl(
    phone1,
    "مرحباً أسماك أبو عمار، أود الاستفسار والطلب"
  );
  const waFloatUrl = buildWhatsAppUrl(
    phone1,
    "مرحباً مطعم أسماك أبو عمار، أود الاستفسار والطلب"
  );
  const waMobileBarUrl = buildWhatsAppUrl(
    phone1,
    "مرحباً أسماك أبو عمار، أود الاستفسار والطلب الآن"
  );
  const siteUrl = getSiteUrl();
  const encodedUrl = encodeURIComponent(siteUrl);
  const encodedShareTitle = encodeURIComponent(
    "أسماك أبو عمار — أفضل اختيار للأسماك الطازجة والمأكولات البحرية بالورديان الإسكندرية"
  );
  const encodedWaShareText = encodeURIComponent(
    `🐟 شوف منيو وأسعار أسماك أبو عمار اليوم (الورديان - الإسكندرية):\n${siteUrl}`
  );

  return (
    <>
      <footer
        id="footer"
        className="cv-auto bg-slate-950 text-slate-300 border-t border-slate-900 pt-14 sm:pt-16 pb-28 md:pb-12"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 pb-12 border-b border-slate-800/80">
            <div className="lg:col-span-3 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden flex items-center justify-center shrink-0 shadow-lg ring-2 ring-amber-400/40">
                  <Image
                    src="/images/abu-ammar-logo.webp"
                    alt="أسماك أبو عمار"
                    width={64}
                    height={64}
                    sizes="64px"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <span className="text-xl font-black text-white block">
                    أسماك أبو عمار
                  </span>
                  <span className="text-[11px] text-amber-400/90 font-medium">
                    أفضل اختيار · أسماك طازجة
                  </span>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-sm">
                بسم الله توكلت على الله.. أسماك طازجة ومأكولات بحرية متسوية على مزاجك بأعلى جودة وأفضل سعر.
              </p>

              <div className="flex items-center gap-3 pt-2">
                <a
                  href="https://www.facebook.com/profile.php?id=100063910899006"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3.5 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-400 hover:text-white hover:bg-blue-600 hover:border-blue-600 flex items-center justify-center gap-2 transition-all text-xs font-bold"
                  aria-label="صفحتنا على فيسبوك"
                >
                  <FacebookIcon className="w-3.5 h-3.5" />
                  <span>صفحتنا على فيسبوك</span>
                </a>
                <a
                  href={buildWhatsAppUrl(phone1)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-emerald-600/20 border border-emerald-500/40 text-emerald-400 hover:text-white hover:bg-emerald-600 hover:border-emerald-600 flex items-center justify-center transition-all"
                  aria-label="واتساب"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                </a>
              </div>

              <div className="pt-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-400 mb-2">
                  <Share2 className="w-3.5 h-3.5 text-orange-400" />
                  <span>شارك الموقع:</span>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    aria-label="مشاركة على فيسبوك"
                    className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-blue-500/50 hover:bg-blue-600/20 transition-colors"
                  >
                    فيسبوك
                  </a>
                  <a
                    href={`https://api.whatsapp.com/send?text=${encodedWaShareText}`}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    aria-label="مشاركة على واتساب"
                    className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-emerald-500/50 hover:bg-emerald-600/20 transition-colors"
                  >
                    واتساب
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedShareTitle}`}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    aria-label="مشاركة على تويتر"
                    className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-sky-500/50 hover:bg-sky-600/20 transition-colors"
                  >
                    تويتر
                  </a>
                  <a
                    href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedShareTitle}`}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    aria-label="مشاركة على تليجرام"
                    className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-cyan-500/50 hover:bg-cyan-600/20 transition-colors"
                  >
                    تليجرام
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-3 space-y-3">
              <p className="text-white font-bold text-sm tracking-wide">
                عنوان المحل
              </p>
              <div className="space-y-2 text-xs text-slate-400">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-orange-500 mt-1 shrink-0" />
                  <div>
                    <strong className="text-white text-sm block mb-1">
                      الورديان — الإسكندرية
                    </strong>
                    <p className="leading-relaxed text-slate-300">
                      {addressText}
                    </p>
                  </div>
                </div>
                <div className="pt-1 flex flex-col gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-[11px]">
                    <span>🛵 توصيل لجميع الأماكن (حسب المكان)</span>
                  </span>
                  <a
                    href="https://maps.app.goo.gl/egyiJYxzKgPN2BZZ6"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-orange-400 hover:text-orange-300 font-bold transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>عرض الموقع على خرائط Google ↗</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-3 space-y-3">
              <p className="text-white font-bold text-sm tracking-wide">
                مواعيد العمل
              </p>
              <div className="space-y-2 text-xs text-slate-400">
                <div>
                  <span className="block text-slate-300 font-medium mb-0.5">
                    يومياً:
                  </span>
                  <span className="text-white font-bold text-sm block">
                    10:00 ص — 6:00 م
                  </span>
                </div>
                <div className="pt-1">
                  <StoreStatusBadge />
                </div>
                <WhatsAppQrCard phone={phone1} />
              </div>
            </div>

            <div className="lg:col-span-3 space-y-3">
              <p className="text-white font-bold text-sm tracking-wide">
                الطلب والتوصيل والدفع
              </p>

              <div className="bg-gradient-to-l from-red-600 to-orange-600 rounded-2xl p-3.5 text-white shadow-lg shadow-red-600/20">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold text-red-100">
                    فودافون كاش / اتصال
                  </span>
                  <div className="flex items-center gap-1.5">
                    <CopyPhoneButton phone={phone1} />
                    <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-bold">
                      الرئيسي
                    </span>
                  </div>
                </div>
                <a
                  href={`tel:${tel1}`}
                  className="text-xl sm:text-2xl font-black tracking-wider block hover:opacity-90 transition-opacity font-mono"
                >
                  <bdi dir="ltr" className="phone-num">
                    {phone1}
                  </bdi>
                </a>
              </div>

              <div className="bg-gradient-to-l from-amber-600 to-orange-600 rounded-2xl p-3 text-white shadow-md shadow-orange-600/10">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold text-amber-100">
                    أورانج كاش / اتصال إضافي
                  </span>
                  <CopyPhoneButton phone={phone2} />
                </div>
                <a
                  href={`tel:${tel2}`}
                  className="text-lg sm:text-xl font-bold tracking-wider block hover:opacity-90 transition-opacity font-mono"
                >
                  <bdi dir="ltr" className="phone-num">
                    {phone2}
                  </bdi>
                </a>
              </div>

              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-gradient-to-l from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-bold py-2.5 px-3.5 rounded-xl text-xs shadow-md shadow-emerald-600/20 transition-all hover:scale-[1.02] active:scale-95 group"
              >
                <WhatsAppIcon className="w-4 h-4 text-emerald-100 group-hover:scale-110 transition-transform" />
                <span>
                  طلب سريع واتساب:{" "}
                  <bdi dir="ltr" className="font-mono phone-num">
                    {phone1}
                  </bdi>
                </span>
              </a>

              <p className="text-[11px] text-amber-400/90 font-medium pt-1">
                • الطلب عبر التليفون والواتساب فقط - يوجد توصيل (حساب التوصيل حسب المكان)
              </p>
            </div>
          </div>

          <nav
            aria-label="روابط سريعة"
            className="py-5 border-b border-slate-800/80 flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-2 text-xs text-slate-400"
          >
            <a href="#custom-cook" className="hover:text-orange-400 transition-colors">
              خدمات التسوية والطهي
            </a>
            <a href="#offers" className="hover:text-orange-400 transition-colors">
              عروض اليوم الخاصة
            </a>
            <a href="#why-us" className="hover:text-orange-400 transition-colors">
              ليه أسماك أبو عمار؟
            </a>
            <a href="#location" className="hover:text-orange-400 transition-colors">
              العنوان والخريطة
            </a>
            <a href="#faq" className="hover:text-orange-400 transition-colors">
              إجابات واستفسارات
            </a>
            <a href="#hero" className="hover:text-orange-400 transition-colors">
              العودة لأعلى الصفحة
            </a>
          </nav>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <p>
              © {new Date().getFullYear()} أسماك أبو عمار - أفضل اختيار. جميع الحقوق محفوظة.
            </p>
            <p className="flex items-center gap-1">
              <span>على الله التساهيل • صنع بكل حب</span>
              <Heart className="w-3 h-3 text-red-500 fill-red-500" />
            </p>
          </div>
        </div>
      </footer>

      <div className="hidden md:block fixed bottom-6 left-6 z-50">
        <a
          href={waFloatUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="relative w-14 h-14 rounded-full bg-gradient-to-tr from-emerald-600 to-green-500 hover:from-emerald-500 hover:to-green-400 text-white flex items-center justify-center shadow-xl shadow-emerald-600/40 transition-all hover:-translate-y-1 active:scale-95 group"
          title="تواصل معنا عبر واتساب - أسماك أبو عمار"
          aria-label="WhatsApp"
        >
          <WhatsAppIcon className="w-7 h-7 text-white relative z-10 drop-shadow" />
        </a>
      </div>

      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-slate-950/98 border-t border-slate-800/90 px-3 pt-2.5 mobile-safe-bottom shadow-[0_-6px_24px_rgba(0,0,0,0.35)]"
        aria-label="إجراءات سريعة"
      >
        <div className="flex items-center gap-2 max-w-lg mx-auto">
          <a
            href="#menu"
            className="flex-1 min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-700/80 active:scale-95 transition-transform"
          >
            <span className="text-orange-400">🍽️</span>
            <span>الأسعار</span>
          </a>
          <a
            href={`tel:${tel1}`}
            className="flex-1 min-h-[46px] rounded-xl bg-orange-600/15 hover:bg-orange-600/25 text-orange-300 font-bold text-xs flex items-center justify-center gap-1.5 border border-orange-500/40 active:scale-95 transition-transform"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>اتصال</span>
          </a>
          <a
            href={waMobileBarUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-[1.5] min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/30 active:scale-95 transition-transform"
          >
            <WhatsAppIcon className="w-4 h-4" />
            <span>اطلب واتساب</span>
          </a>
        </div>
      </nav>
    </>
  );
}
