import React from "react";
import Image from "next/image";
import { Award, Flame, Phone, Truck, Utensils } from "lucide-react";
import { WhatsAppIcon } from "@/components/BrandIcons";
import { resolveImageUrl } from "@/lib/arabic";
import { buildWhatsAppUrl, stripPhoneToTel } from "@/lib/contact";
import { DEFAULT_POSTER_SETTINGS } from "@/lib/defaults";
import type { MenuItem, PosterSettings } from "@/lib/types";

interface HeroSectionProps {
  totalAvailable: number;
  heroDeal: MenuItem | null;
  posterSettings?: PosterSettings;
}

export function HeroSection({
  totalAvailable,
  heroDeal,
  posterSettings = DEFAULT_POSTER_SETTINGS,
}: HeroSectionProps) {
  const phone1 = posterSettings.phone1 || DEFAULT_POSTER_SETTINGS.phone1;
  const tel1 = stripPhoneToTel(phone1);
  const waGeneralUrl = buildWhatsAppUrl(
    phone1,
    "مرحباً أسماك أبو عمار، أود الاستفسار والطلب الآن"
  );

  const dealSavings =
    heroDeal &&
    heroDeal.oldPrice &&
    parseInt(heroDeal.oldPrice, 10) > parseInt(heroDeal.price, 10)
      ? parseInt(heroDeal.oldPrice, 10) - parseInt(heroDeal.price, 10)
      : 0;

  return (
    <section
      id="hero"
      className="relative min-h-0 lg:min-h-[680px] flex items-center bg-slate-950 overflow-hidden"
    >
      <div className="absolute inset-0 z-0">
        <picture>
          <source
            media="(max-width: 768px)"
            srcSet="/images/hero-bg-mobile.webp"
            type="image/webp"
            width={480}
            height={272}
          />
          <source
            srcSet="/images/hero-bg.webp"
            type="image/webp"
            width={1440}
            height={816}
          />
          <img
            src="/images/hero-bg.webp"
            alt="أسماك أبو عمار - أفضل اختيار"
            width={1440}
            height={816}
            fetchPriority="high"
            className="w-full h-full object-cover object-center opacity-40"
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-l from-slate-950/95 via-slate-950/85 to-slate-900/60" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-16 lg:py-24 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-4 sm:space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-800/95 border border-amber-500/40 text-amber-300 text-xs sm:text-sm font-bold sm:backdrop-blur-md shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 pulse-green" />
              <span>بسم الله توكلت على الله · أسماك أبو عمار</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white leading-[1.25] tracking-tight">
              أسماك أبو عمار{" "}
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-l from-orange-400 via-amber-400 to-orange-500">
                أفضل اختيار لعشاق السمك
              </span>
            </h1>

            <p className="text-slate-300 text-sm sm:text-base lg:text-lg leading-relaxed max-w-xl font-normal">
              أسماك أبو عمار هو أفضل اختيار لعشاق السمك الطازج يومياً من مراكب الصيادين بأفضل الأسعار.. بنوفرلك كافة أنواع الأسماك والجمبري البلدي وخدمات التسوية الاحترافية (مشوي، مقلي، سنجاري، صواني) وتوصيل سريع لحد باب البيت.
            </p>

            <div className="inline-flex items-center gap-2 text-xs text-slate-300 bg-slate-900/80 border border-slate-700/80 px-3.5 py-2 rounded-xl">
              <Truck className="w-4 h-4 text-orange-400 shrink-0" />
              <span>الطلب عبر التليفون والواتساب فقط · يوجد توصيل (حسب المكان)</span>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-4 pt-1">
              <a
                href={waGeneralUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-2 sm:col-span-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 sm:px-7 py-3 sm:py-3.5 min-h-[48px] rounded-xl shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2.5 text-sm sm:text-base transition-all transform hover:-translate-y-0.5 active:scale-95"
              >
                <WhatsAppIcon className="w-5 h-5" />
                <span>اطلب عبر واتساب</span>
              </a>
              <a
                href={`tel:${tel1}`}
                className="bg-gradient-to-l from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white font-bold px-3.5 sm:px-6 py-3 sm:py-3.5 min-h-[46px] rounded-xl shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 text-xs sm:text-base transition-all"
              >
                <Phone className="w-4 h-4" />
                <span className="sm:hidden">اتصل الآن</span>
                <span className="hidden sm:inline">
                  اتصل بنا:{" "}
                  <bdi dir="ltr" className="font-mono phone-num">
                    {phone1}
                  </bdi>
                </span>
              </a>
              <a
                href="#menu"
                className="bg-slate-800/90 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700 font-bold px-3.5 sm:px-5 py-3 sm:py-3.5 min-h-[46px] rounded-xl sm:backdrop-blur-md flex items-center justify-center gap-2 text-xs sm:text-base transition-all"
              >
                <Utensils className="w-4 h-4 text-orange-400" />
                <span>قائمة الأسعار</span>
              </a>
            </div>

            <div className="pt-6 border-t border-slate-800/80 grid grid-cols-3 gap-2.5 sm:gap-6 max-w-lg">
              <div>
                <div className="text-xl sm:text-3xl font-black text-white">
                  {totalAvailable}+
                </div>
                <div className="text-[11px] sm:text-sm font-medium text-slate-400">
                  صنف طازج ومجمد
                </div>
              </div>
              <div>
                <div className="text-xl sm:text-3xl font-black text-amber-400 flex items-center gap-1">
                  <span>100%</span>
                  <Award className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="text-[11px] sm:text-sm font-medium text-slate-400">
                  ضمان البطارخ والجودة
                </div>
              </div>
              <div>
                <div className="text-xl sm:text-3xl font-black text-white">
                  متوفر
                </div>
                <div className="text-[11px] sm:text-sm font-medium text-slate-400">
                  توصيل حسب المكان
                </div>
              </div>
            </div>
          </div>

          {heroDeal && (
            <div className="lg:col-span-5 flex justify-center lg:justify-start">
              <div className="w-full max-w-md bg-slate-900/95 sm:bg-slate-900/90 sm:backdrop-blur-xl border border-amber-500/40 rounded-3xl p-4 sm:p-6 shadow-2xl relative overflow-hidden group hover:border-orange-500/60 transition-all">
                <div className="hidden sm:block absolute -top-16 -right-16 w-36 h-36 bg-orange-500/20 rounded-full blur-2xl pointer-events-none" />

                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-bold">
                    <Flame className="w-3.5 h-3.5" />
                    <span>{heroDeal.badge || "أقوى عروض المحل"}</span>
                  </span>
                  {dealSavings > 0 && (
                    <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                      وفر {dealSavings} ج.م
                    </span>
                  )}
                </div>

                <div className="relative h-44 sm:h-48 rounded-2xl overflow-hidden mb-4 bg-slate-800">
                  <Image
                    src={resolveImageUrl(heroDeal.image)}
                    alt={heroDeal.title}
                    width={400}
                    height={192}
                    sizes="(max-width: 640px) 92vw, 400px"
                    quality={72}
                    preload
                    fetchPriority="high"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-2.5 right-2.5 bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow">
                    عرض اليوم
                  </div>
                </div>

                <p className="text-xl font-bold text-white mb-1.5 group-hover:text-orange-400 transition-colors">
                  {heroDeal.title}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed mb-4">
                  {heroDeal.desc}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-orange-400">
                      {heroDeal.price}{" "}
                      <span className="text-xs font-semibold">ج.م</span>
                    </span>
                    {heroDeal.oldPrice && (
                      <span className="text-sm text-slate-500 line-through">
                        {heroDeal.oldPrice} ج.م
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`tel:${tel1}`}
                      className="w-11 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center border border-slate-700 transition-colors"
                      title="اتصل لطلب العرض"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                    <a
                      href={buildWhatsAppUrl(
                        phone1,
                        `مرحباً أسماك أبو عمار، أود طلب عرض ${heroDeal.title} بسعر ${heroDeal.price} ج.م`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/30 transition-all"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>اطلب واتساب</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
