import React from "react";
import Image from "next/image";
import { ArrowLeft, Clock, Flame, Phone, Tag } from "lucide-react";
import { WhatsAppIcon } from "@/components/BrandIcons";
import { buildWhatsAppUrl, stripPhoneToTel } from "@/lib/contact";
import { DEFAULT_POSTER_SETTINGS } from "@/lib/defaults";
import { resolveImageUrl } from "@/lib/arabic";
import type { MenuItem, PosterSettings } from "@/lib/types";

export function OffersSection({
  items,
  posterSettings = DEFAULT_POSTER_SETTINGS,
}: {
  items: MenuItem[];
  posterSettings?: PosterSettings;
}) {
  const phone1 = posterSettings.phone1 || DEFAULT_POSTER_SETTINGS.phone1;
  const tel1 = stripPhoneToTel(phone1);
  const offersToShow = items
    .filter((it) => it.category.includes("offers") && it.available)
    .slice(0, 6);

  return (
    <section
      id="offers"
      className="cv-auto py-12 sm:py-16 bg-slate-900 text-white border-t border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 sm:mb-10 gap-3 sm:gap-4">
          <div>
            <span className="text-orange-400 font-bold text-xs tracking-wider uppercase block mb-1">
              عروض خاصة لفترة محدودة
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              أقوى عروض أسماك أبو عمار
            </h2>
          </div>
          <p className="text-slate-400 text-xs sm:text-sm max-w-md">
            عروضنا متجددة حسب صيد اليوم.. اطلب الآن عبر الواتساب أو الاتصال قبل نفاذ الكمية!
          </p>
        </div>

        <p className="md:hidden text-xs text-amber-400/90 font-bold mb-3 flex items-center gap-1.5">
          <ArrowLeft className="w-3 h-3" />
          <span>اسحب يمين وشمال لتصفح العروض</span>
        </p>

        <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-4 -mx-4 px-4 scrollbar-none md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 lg:gap-8 md:overflow-visible md:mx-0 md:px-0 md:pb-0">
          {offersToShow.map((off) => {
            const hasOld = Boolean(off.oldPrice);
            const offUnit = off.unit || "ج.م / كيلو";
            const priceNum = parseInt(off.price, 10);
            const oldNum = parseInt(off.oldPrice, 10);
            const savings =
              hasOld && Number.isFinite(oldNum) && Number.isFinite(priceNum) && oldNum > priceNum
                ? oldNum - priceNum
                : 0;
            const discountPct =
              savings > 0 && oldNum > 0
                ? Math.round((savings / oldNum) * 100)
                : 0;

            return (
              <article
                key={off.id}
                className="w-[84vw] max-w-[330px] shrink-0 snap-center md:w-auto md:max-w-none md:shrink bg-slate-800/90 border border-amber-500/30 rounded-2xl overflow-hidden hover:border-amber-400 hover:shadow-2xl hover:shadow-amber-500/10 transition-all duration-300 group flex flex-col justify-between"
              >
                <div className="relative h-48 sm:h-52 overflow-hidden bg-slate-950">
                  <Image
                    src={resolveImageUrl(off.image)}
                    alt={off.title}
                    width={400}
                    height={208}
                    sizes="(max-width: 768px) 84vw, (max-width: 1024px) 50vw, 33vw"
                    quality={72}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/20 to-black/30" />

                  <div className="absolute top-3 right-3 z-10 max-w-[56%]">
                    <span className="inline-flex items-center gap-1.5 max-w-full bg-red-600/95 text-white text-[11px] font-black px-2.5 py-1 rounded-lg shadow-md backdrop-blur-sm">
                      <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span className="truncate">
                        {off.badge || "عرض خاص"}
                      </span>
                    </span>
                  </div>

                  <div className="absolute top-3 left-3 z-10 max-w-[40%]">
                    {savings > 0 ? (
                      <span className="inline-flex items-center gap-1 max-w-full bg-emerald-600/95 text-white text-[11px] font-black px-2.5 py-1 rounded-lg shadow-md backdrop-blur-sm">
                        <Tag className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          وفر {savings} ج.م{discountPct > 0 ? ` (-${discountPct}%)` : ""}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 max-w-full bg-amber-500/95 text-slate-950 text-[11px] font-black px-2.5 py-1 rounded-lg shadow-md backdrop-blur-sm">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span className="truncate">لفترة محدودة</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 flex flex-col flex-1 justify-between">
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-white mb-2 group-hover:text-amber-400 transition-colors">
                      {off.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed mb-4">
                      {off.desc}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-700/80 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-2xl font-black text-orange-400">
                        {off.price}{" "}
                        <span className="text-xs font-normal text-slate-400">
                          {offUnit}
                        </span>
                      </span>
                      {hasOld && (
                        <span className="text-xs text-slate-400 line-through mr-1 block">
                          {off.oldPrice} ج.م
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${tel1}`}
                        className="w-11 h-11 rounded-xl bg-slate-700/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center text-xs transition-colors shrink-0"
                        title="اتصل بنا لطلب العرض"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                      <a
                        href={buildWhatsAppUrl(
                          phone1,
                          `مرحباً أسماك أبو عمار، أود طلب عرض: ${off.title} بسعر ${off.price} ج.م`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2.5 min-h-[44px] rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-colors shadow-lg shadow-emerald-600/25"
                      >
                        <WhatsAppIcon className="w-4 h-4" />
                        <span>اطلب العرض</span>
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
